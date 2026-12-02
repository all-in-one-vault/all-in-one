---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, mvvm]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How to structure a WPF, WinUI 3 or Avalonia utility with CommunityToolkit.Mvvm 8.4.2 (partial properties, async commands, validation, messenger) and the .NET 10 Generic Host for DI, plus navigation and dialog services, testable view models, and the Tauri/Electron equivalents."
use-when: ["starting the UI layer of a .NET desktop app", "wiring dependency injection into WPF or WinUI with the Generic Host", "writing view models, commands, validation or messaging with CommunityToolkit.Mvvm", "adding navigation or dialogs without referencing views from view models", "fixing CanExecute, binding, leak or DI lifetime bugs"]
stack: [csharp, dotnet, wpf, winui3, avalonia, communitytoolkit-mvvm, microsoft-extensions-hosting, tauri, electron]
level: intermediate
verified: 2026-11-27
---

# MVVM and Dependency Injection

How to structure the UI code of a WPF or WinUI utility so it stays testable after 50 features: **CommunityToolkit.Mvvm 8.4.2** for view models and commands, and the **.NET Generic Host** (`Microsoft.Extensions.Hosting`) for dependency injection, configuration, logging and background services. This plugs into the `Program.cs` from [[Desktop Starter Template]]. Background work and pipes are in [[IPC and Background Workers]]. Avalonia, Tauri and Electron equivalents are at the end.

> [!summary] TL;DR
> - Use **CommunityToolkit.Mvvm 8.4.2** (2026-03-25; no 9.x seen) with **partial properties** (`[ObservableProperty] public partial string X { get; set; }`) on **.NET 10 / C# 14**. No `LangVersion=preview` needed since 8.4.1.
> - Use the **Generic Host** as the DI container, logger, config and background-service runner. One composition root: `AddMyUtilityApp()`.
> - `CanExecute` does **not** re-query itself: add `[NotifyCanExecuteChangedFor]` or call `NotifyCanExecuteChanged()`.
> - Leaks come from events and strong messengers. Prefer `WeakReferenceMessenger` with the `(r, m) =>` lambda form; unsubscribe when a page navigates away.
> - View models never touch `Window`, `MessageBox` or `Dispatcher`: put them behind `IDialogService`, `INavigationService`, `IDispatcher`.
> - Target **.NET 10 LTS** (supported to 2028-11-14). .NET 11 (STS) shipped 2026-11-10; .NET 8 and 9 left support on 2026-11-10.

## Use this note when
- You are creating the UI project of a .NET desktop app and want a structure that survives growth.
- You need DI, `ILogger`, configuration and hosted services inside WPF, WinUI 3 or Avalonia.
- You are writing view models: properties, commands, validation, messaging, progress and cancel.
- A button stays disabled, a binding shows nothing, memory grows per page, or DI throws a lifetime error.

Read instead:
- Testing strategy and more view-model test patterns → [[Testing MVVM View Models]] and [[Unit Testing in .NET]].
- Threading, channels and hosted workers → [[IPC and Background Workers]] and [[Concurrency Models - .NET, TypeScript, Python and Luau]].
- Settings shape, `IOptions` and feature flags → [[Notifications Settings Logging and System Integration]] and [[Configuration and Feature Flags]].
- General patterns and SOLID → [[Design Patterns That Matter in Apps]], [[SOLID and Clean Code in CSharp]], [[Event-Driven Design Inside an App]].

## The architecture in one picture

```mermaid
flowchart TB
    subgraph UI["MyUtility.App (WPF)"]
        V[Views<br/>XAML + minimal code-behind] -- bindings --> VM[ViewModels<br/>ObservableObject, RelayCommand]
        VM -- INavigationService / IDialogService --> SVC[UI services<br/>Navigation, Dialog, Theme, Tray]
        VM <-- IMessenger --> VM2[Other ViewModels]
    end
    subgraph CORE["MyUtility.Core"]
        M[Models + domain services<br/>Profiles, Rules, Licence]
        ST[ISettingsStore]
    end
    subgraph PLAT["MyUtility.Platform"]
        P[IDisplayService, IStartupRegistration,<br/>IHotkeyService, INotificationService]
    end
    HOST[Generic Host<br/>DI container, ILogger, IHostedService] --> UI
    HOST --> CORE
    HOST --> PLAT
    VM --> M
    VM --> ST
    VM --> P
```

Rules that keep this honest:
1. **Views know view models. View models never know views.** No `Window`, `MessageBox` or `Dispatcher` in a view model. Use `IDialogService` or `IDispatcher` instead.
2. **View models depend on interfaces** (`ISettingsStore`, `IDisplayService`), so tests can pass fakes.
3. **Code-behind is allowed** for pure view concerns: focus, animations, drag-and-drop plumbing. Don't put business logic there.
4. **One composition root**: all registrations live in one `AddMyUtilityApp()` extension method.

Project references follow the arrows: `App → Core`, `App → Platform`, `Platform → Core`. `Core` targets plain `net10.0` (no Windows types), so it can be unit-tested anywhere and reused by a CLI or a future Avalonia/MAUI front end. More on layering: [[Modularity and Dependency Management]], [[Architecture Styles for Small Apps]].

## Decision guide

| Question | If… | Then |
|---|---|---|
| Which MVVM library? | New .NET 10 app, want minimal ceremony | **CommunityToolkit.Mvvm** (source generators, no runtime reflection) |
| | You love reactive streams (`WhenAnyValue`, throttling) or use Avalonia templates that default to it | **ReactiveUI** (heavier learning curve) |
| | Large modular enterprise app with region navigation | **Prism** (check its licence; Prism 9 moved to a commercial licence for many uses, **unverified** current terms) |
| Which DI container? | Almost always | **Microsoft.Extensions.DependencyInjection** via the Generic Host |
| | You need decorators/assembly scanning | Add **Scrutor** on top of MS.DI rather than switching containers (**unverified** package name stability) |
| Property style? | .NET 10 SDK / C# 14, toolkit 8.4.1+ | **Partial properties** |
| | Older C# or toolkit ≤ 8.3 | Field syntax |
| Navigation? | Full Windows 11 left-nav shell in WPF | **WPF-UI `NavigationView`** (view-first, Option B) |
| | Tray flyout, small windows, max testability | **View-model-first DataTemplates** (Option A) |
| | WinUI 3 | `Frame.Navigate(typeof(Page))` + page resolves VM |
| | Avalonia | `ViewLocator` + `ContentControl` (view-model-first) |
| Page VM lifetime? | Page should reset each visit | **Transient** |
| | Page keeps state (e.g. scan results) across visits | **Singleton**, but then it must not depend on transients |
| Cross-VM communication? | One-off "something happened" | `WeakReferenceMessenger` |
| | Parent owns children | Direct reference / constructor injection |
| | Shared state many pages read | A singleton state service exposing `ObservableObject` |

## 1. Packages

Not run — check before use.
```xml
<PackageReference Include="CommunityToolkit.Mvvm" />            <!-- 8.4.2 -->
<PackageReference Include="Microsoft.Extensions.Hosting" />     <!-- 10.0.x -->
<PackageReference Include="WPF-UI" />                           <!-- 4.3.0, optional -->
```
The toolkit deliberately ships **no DI container**. Microsoft's docs recommend `Microsoft.Extensions.DependencyInjection`, which the Generic Host includes. Versions are pinned centrally in `Directory.Packages.props` (see [[Desktop Starter Template]]). The toolkit is trimming- and AOT-friendly because it uses source generators instead of reflection.

## 2. View models with CommunityToolkit.Mvvm

### Observable properties: partial properties (8.4+) vs fields
Since **8.4.0** the toolkit can generate code for **partial properties**. **8.4.1** moved the generator to Roslyn 5, so this works with **C# 14 (the .NET 10 SDK) without `LangVersion=preview`**. Partial properties are the recommended style for new code. They are also friendlier to WinUI/AOT scenarios, though that claim is general knowledge, not re-verified.

Not run — check before use.
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

namespace MyUtility.App.ViewModels;

public partial class SettingsViewModel : ObservableObject
{
    private readonly ISettingsStore _store;
    private readonly IHotkeyService _hotkeys;
    private readonly IStartupRegistration _startup;

    public SettingsViewModel(ISettingsStore store, IHotkeyService hotkeys, IStartupRegistration startup)
    {
        _store = store; _hotkeys = hotkeys; _startup = startup;
        var s = store.Current;
        // Set defaults in the constructor. Initialisers on partial properties are a C#-version
        // detail not verified here, so this is the safe pattern.
        Hotkey = s.Hotkey;
        RunAtStartup = _startup.IsEnabled;     // read the real state back; the user may have changed it in Task Manager
        Theme = s.Theme;
    }

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(SaveCommand))]
    public partial string Hotkey { get; set; }

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(SaveCommand))]
    public partial bool RunAtStartup { get; set; }

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(IsCustomTheme))]
    public partial string Theme { get; set; }

    public bool IsCustomTheme => Theme != "System";

    [ObservableProperty]
    public partial string? HotkeyError { get; set; }

    // Generated partial hook: runs after the value changes.
    partial void OnHotkeyChanged(string value) => HotkeyError = null;

    private bool CanSave() => !string.IsNullOrWhiteSpace(Hotkey) && IsDirty();

    private bool IsDirty() =>
        Hotkey != _store.Current.Hotkey || RunAtStartup != _startup.IsEnabled || Theme != _store.Current.Theme;

    // async Task method → IAsyncRelayCommand named "SaveCommand" (the "Async" suffix is stripped)
    [RelayCommand(CanExecute = nameof(CanSave))]
    private async Task SaveAsync(CancellationToken ct)
    {
        if (!_hotkeys.TryRegister(Hotkey, out var error))
        {
            HotkeyError = error;              // e.g. "Already used by another app"
            return;
        }
        _startup.Set(RunAtStartup);
        await _store.SaveAsync(_store.Current with { Hotkey = Hotkey, Theme = Theme }, ct);
        SaveCommand.NotifyCanExecuteChanged();   // dirty state changed
    }
}
```

**Field syntax** (toolkit 8.3 and older, or an older C# version):

Not run — check before use.
```csharp
[ObservableProperty]
[NotifyCanExecuteChangedFor(nameof(SaveCommand))]
private string _hotkey = "Ctrl+Shift+F9";     // generates public string Hotkey { get; set; }
```
Don't mix both styles in one class. Pick partial properties for new projects on .NET 10. The toolkit ships an analyzer that suggests converting fields to partial properties (and flags field use in WinRT/AOT projects); IDs such as MVVMTK0045 are from memory (**unverified**).

### Quick reference: toolkit attributes and hooks

| Attribute / hook | Put it on | What it generates / does |
|---|---|---|
| `[ObservableProperty]` | partial property or `_field` | Property with `PropertyChanging`/`PropertyChanged`, equality check |
| `[NotifyPropertyChangedFor(nameof(X))]` | observable property | Also raises `PropertyChanged` for computed `X` |
| `[NotifyCanExecuteChangedFor(nameof(XCommand))]` | observable property | Calls `XCommand.NotifyCanExecuteChanged()` on change |
| `[NotifyDataErrorInfo]` | observable property in `ObservableValidator` | Validates on set |
| `[NotifyPropertyChangedRecipients]` | observable property in `ObservableRecipient` | Broadcasts `PropertyChangedMessage<T>` |
| `partial void OnXChanging(T value)` / `OnXChanged(T value)` | class | Hooks before/after a change |
| `partial void OnXChanged(T oldValue, T newValue)` | class | Hook with both values |
| `[RelayCommand]` | method | `IRelayCommand` / `IAsyncRelayCommand` property named `<Method>Command` |
| `[INotifyPropertyChanged]` / `[ObservableObject]` | class that can't inherit `ObservableObject` | Injects the INPC implementation |
| `[ObservableRecipient]` | class | Injects messenger + `IsActive` support |
| `ObservableObject.SetProperty(ref field, value)` | manual properties | When you need custom logic the generator can't express |

### Commands: what the generator gives you
| You write | You get | Notes |
|---|---|---|
| `[RelayCommand] void Open()` | `IRelayCommand OpenCommand` | The "On" prefix is stripped too: `OnOpen` → `OpenCommand` |
| `[RelayCommand] Task RefreshAsync()` | `IAsyncRelayCommand RefreshCommand` | `IsRunning` and `ExecutionTask` are available to bind a spinner |
| `[RelayCommand] Task ScanAsync(CancellationToken ct)` | The command supports `Cancel()` | Add `IncludeCancelCommand = true` to also get `ScanCancelCommand` for a Cancel button |
| `[RelayCommand(CanExecute = nameof(CanX))]` | `CanExecute` wired to the method | **It does not re-query itself.** Use `[NotifyCanExecuteChangedFor]` or call `XCommand.NotifyCanExecuteChanged()` |
| `[RelayCommand(AllowConcurrentExecutions = true)]` | Can run again while running | The default is **false**: the button disables while the task runs, which is usually what you want |
| `[RelayCommand(FlowExceptionsToTaskScheduler = true)]` | Exceptions go to `TaskScheduler.UnobservedTaskException` instead of being rethrown | Use it with your global handler. Otherwise wrap command bodies in try/catch |
| `[RelayCommand] void Delete(Profile p)` | `IRelayCommand<Profile>` | `CommandParameter="{Binding}"` in an item template |

Long-running scan with progress and cancel:

Not run — check before use.
```csharp
[ObservableProperty] public partial double Progress { get; set; }

[RelayCommand(IncludeCancelCommand = true)]
private async Task ScanAsync(CancellationToken ct)
{
    var progress = new Progress<double>(p => Progress = p);   // Progress<T> captures the UI context
    try { await _scanner.ScanAsync(progress, ct); }
    catch (OperationCanceledException) { /* user pressed Cancel */ }
}
```

Not run — check before use.
```xml
<Button Content="Scan"   Command="{Binding ScanCommand}" />
<Button Content="Cancel" Command="{Binding ScanCancelCommand}" />
<ProgressBar Value="{Binding Progress}" Maximum="1"
             Visibility="{Binding ScanCommand.IsRunning, Converter={StaticResource BoolToVis}}" />
```
`Progress<T>` captures the `SynchronizationContext` of the thread that **creates** it. Create it inside the command (UI thread), not in a background service. Give the progress bar an accessible name (`AutomationProperties.Name="Scan progress"`).

### Validation with `ObservableValidator`
`ObservableValidator` implements `INotifyDataErrorInfo`. WPF shows the red border and `Validation.Errors` for free.

Not run — check before use.
```csharp
using System.ComponentModel.DataAnnotations;

public partial class LicenceViewModel : ObservableValidator
{
    [ObservableProperty]
    [NotifyDataErrorInfo]
    [Required(ErrorMessage = "Enter your licence key")]
    [RegularExpression(@"^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$", ErrorMessage = "Format: XXXXX-XXXXX-XXXXX-XXXXX-XXXXX")]
    [NotifyCanExecuteChangedFor(nameof(ActivateCommand))]
    public partial string? Key { get; set; }

    private bool CanActivate() => !HasErrors && !string.IsNullOrEmpty(Key);

    [RelayCommand(CanExecute = nameof(CanActivate))]
    private async Task ActivateAsync()
    {
        ValidateAllProperties();
        if (HasErrors) return;
        // ... call licence server
    }
}
```
The docs also list `TrySetProperty`, `ValidateProperty`, `ClearAllErrors` and `[CustomValidation(typeof(X), nameof(X.Method))]` for rules that need other properties. The red border alone is not accessible: show the error text next to the field and bind it to `AutomationProperties.HelpText` or a live region so screen readers hear it (see [[Accessibility for Desktop Apps]]). Licence key handling: [[Licensing and Anti-Piracy]].

`ValidateAllProperties` uses reflection over data annotations, which raises trimming warnings in trimmed/AOT builds (**unverified** for 8.4.2). If you publish trimmed, keep validation rules simple or validate manually.

### Messaging between view models: `WeakReferenceMessenger`
Use it for "something changed somewhere else" events: profile applied from the tray, update downloaded, licence expired. It avoids view models holding references to each other.

Not run — check before use.
```csharp
using CommunityToolkit.Mvvm.Messaging;
using CommunityToolkit.Mvvm.Messaging.Messages;

public sealed class ProfileAppliedMessage(string profileId) : ValueChangedMessage<string>(profileId);

public partial class ShellViewModel : ObservableRecipient, IRecipient<ProfileAppliedMessage>
{
    [ObservableProperty] public partial string ActiveProfile { get; set; } = "";

    public ShellViewModel(IMessenger messenger) : base(messenger) => IsActive = true; // registers IRecipient<> handlers

    public void Receive(ProfileAppliedMessage m) => ActiveProfile = m.Value;
}

// Sender (e.g. TrayService or a hosted service):
_messenger.Send(new ProfileAppliedMessage("gaming"));
```
Lambda registration: **use the `r` (recipient) parameter, not `this`**, so the lambda doesn't capture the instance and defeat the weak reference:

Not run — check before use.
```csharp
WeakReferenceMessenger.Default.Register<SettingsViewModel, ProfileAppliedMessage>(this, (r, m) => r.OnProfileApplied(m.Value));
```
Other tools:
- `RequestMessage<T>` / `AsyncRequestMessage<T>` with `m.Reply(...)`: ask "what is the current X?" without a direct reference.
- `StrongReferenceMessenger`: faster, but **you must unregister** (`UnregisterAll(this)`), otherwise it leaks.
- Messages are delivered **on the sender's thread**. If a background service sends, marshal to the UI thread before touching bound collections.
- **Channels (tokens):** `Register<TMessage, TToken>(recipient, token, handler)` and `Send(message, token)` scope messages, e.g. one token per open document window (**unverified** exact overload order).
- Note `ShellViewModel` above uses a property initialiser (`= ""`) on a partial property, while `SettingsViewModel` sets values in the constructor. Partial property initialisers depend on C# 14 support for them (**unverified**); if the compiler rejects it, move the value to the constructor.

## 3. Dependency injection with the Generic Host

### The composition root

Not run — check before use.
```csharp
// src/MyUtility.App/ServiceRegistration.cs
using CommunityToolkit.Mvvm.Messaging;
using Microsoft.Extensions.DependencyInjection;

namespace MyUtility.App;

public static class ServiceRegistration
{
    public static IServiceCollection AddMyUtilityApp(this IServiceCollection s)
    {
        // Messaging
        s.AddSingleton<IMessenger>(WeakReferenceMessenger.Default);

        // Platform (Win32 wrappers) – singletons, they own OS registrations
        s.AddSingleton<IHotkeyService, HotkeyService>();
        s.AddSingleton<IStartupRegistration, RunKeyStartupRegistration>();
        s.AddSingleton<IDisplayService, DisplayService>();
        s.AddSingleton<INotificationService, AppNotificationService>();

        // UI services
        s.AddSingleton<IDispatcher, WpfDispatcher>();
        s.AddSingleton<INavigationService, NavigationService>();
        s.AddSingleton<IDialogService, DialogService>();
        s.AddSingleton<ShellService>();          // tray + main window lifetime
        s.AddSingleton<MainWindow>();

        // ViewModels: shell is a singleton, pages are transient (fresh state each visit)
        s.AddSingleton<ShellViewModel>();
        s.AddTransient<HomeViewModel>();
        s.AddTransient<SettingsViewModel>();
        s.AddTransient<AboutViewModel>();

        // Background work (update checks, game detection) – see IPC and Background Workers
        s.AddHostedService<UpdateCheckWorker>();
        s.AddHostedService<FullscreenWatcher>();
        return s;
    }
}
```

### A minimal `Program.cs` for WPF with the host
The full version (single instance, crash handlers, Velopack hook) is in [[Desktop Starter Template]]. This is the DI-relevant skeleton.

Not run — check before use.
```csharp
// Program.cs — set <EnableDefaultApplicationDefinition>false</EnableDefaultApplicationDefinition>
// or remove StartupUri and make App.xaml a plain ApplicationDefinition without Main.
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        var builder = Host.CreateApplicationBuilder(args);
        builder.Services.AddMyUtilityApp();
#if DEBUG
        builder.ConfigureContainer(new DefaultServiceProviderFactory(new ServiceProviderOptions
        {
            ValidateScopes = true,
            ValidateOnBuild = true,
        }));
#endif
        using var host = builder.Build();

        var app = new App();               // create App before host.Start() so Application.Current exists
        app.InitializeComponent();
        host.Start();                      // starts hosted services (their StartAsync must be quick)

        var window = host.Services.GetRequiredService<MainWindow>();
        app.Run(window);

        // Stop off the UI thread to avoid a Dispatcher deadlock
        Task.Run(() => host.StopAsync(TimeSpan.FromSeconds(5))).GetAwaiter().GetResult();
    }
}
```
How `App.xaml` and a custom `Main` coexist depends on the project setup (`EnableDefaultApplicationDefinition` and the `App.xaml` build action); follow the template note exactly (**unverified** property name).

### Lifetimes in a desktop app
| Lifetime | Use for | Trap |
|---|---|---|
| **Singleton** | Shell, tray, hotkeys, settings store, messenger, main window | A singleton that depends on a transient keeps that transient alive forever ("captive dependency") |
| **Transient** | Page view models, dialogs | Each `GetRequiredService` gives a new one. If it registers for events, **unregister when the page unloads** |
| **Scoped** | Rare on desktop. Use one scope per window or document if you need per-document services | There is no ambient scope as in ASP.NET. You create it with `IServiceScopeFactory.CreateScope()` and must dispose it |

Turn on scope validation in Debug to catch captive dependencies early:

Not run — check before use.
```csharp
using var host = builder.Build();   // in Program.cs; for validation instead:
// builder.ConfigureContainer(new DefaultServiceProviderFactory(new ServiceProviderOptions
//     { ValidateScopes = true, ValidateOnBuild = true }));
```
`ValidateOnBuild` catches missing registrations at start-up instead of on the first click (`ConfigureContainer` on `HostApplicationBuilder` was confirmed against Microsoft Learn on 2026-11-28; by default the host only turns on `ValidateScopes`/`ValidateOnBuild` in the Development environment, so set them explicitly as above if you want them in release builds. See [[Composition Roots and Dependency Injection Design]]).

### Factories, keyed services and options
- **Factory for many instances with runtime data** (one VM per profile row): register `Func<Profile, ProfileItemViewModel>` or a small `IProfileItemFactory` that takes `IServiceProvider` and calls `ActivatorUtilities.CreateInstance<ProfileItemViewModel>(sp, profile)`. That mixes DI services with a runtime argument.
- **Keyed services** (.NET 8+): `s.AddKeyedSingleton<IDisplayService, NvidiaDisplayService>("nvidia")` and inject with `[FromKeyedServices("nvidia")] IDisplayService d`. Useful for GPU vendor wrappers ([[GPU Vendor Wrapper Design]]).
- **Options**: bind read-only config with `builder.Services.Configure<UpdateOptions>(builder.Configuration.GetSection("Update"))` and inject `IOptions<UpdateOptions>`. User-editable settings belong in your own `ISettingsStore`, not `IConfiguration` (see [[Notifications Settings Logging and System Integration]]).
- **Logging**: inject `ILogger<T>` into view models too; the host already wires it (Serilog setup in [[Notifications Settings Logging and System Integration]]; general logging practice in [[Observability Logs Metrics Traces and Uptime]]).

Not run — check before use.
```csharp
public interface IProfileItemFactory { ProfileItemViewModel Create(Profile p); }

public sealed class ProfileItemFactory(IServiceProvider sp) : IProfileItemFactory
{
    public ProfileItemViewModel Create(Profile p) =>
        ActivatorUtilities.CreateInstance<ProfileItemViewModel>(sp, p);   // p fills the ctor parameter DI can't
}
// s.AddSingleton<IProfileItemFactory, ProfileItemFactory>();
```

### Hosting lifetime with WPF
The full `Program.cs` is in [[Desktop Starter Template]]. The key points:
- **Create `App` before `host.Start()`** so services that touch `Application.Current` work.
- **Hosted services' `StartAsync` must return quickly.** Do the real work in `ExecuteAsync` of a `BackgroundService`, or start-up blocks the UI.
- **Stop the host after `app.Run()` returns, from `Task.Run`.** Calling `.Wait()` on the UI thread deadlocks if a service posts back to the Dispatcher.
- Don't use the service locator (`App.Current.Services.GetService`) inside view models. It's acceptable only at the **view-construction edge** (a page constructor resolving its own view model) when the framework creates the view for you.

## 4. Navigation

### Option A: view-model-first with DataTemplates (plain WPF, no library)
The shell holds a `CurrentPage` view model, and WPF picks the view through implicit `DataTemplate`s.

Not run — check before use.
```csharp
public interface INavigationService
{
    ObservableObject? Current { get; }
    event Action<ObservableObject>? Navigated;
    void NavigateTo<TViewModel>(object? parameter = null) where TViewModel : ObservableObject;
}

public interface INavigationAware { void OnNavigatedTo(object? parameter); void OnNavigatedFrom(); }

public sealed class NavigationService(IServiceProvider sp) : INavigationService
{
    public ObservableObject? Current { get; private set; }
    public event Action<ObservableObject>? Navigated;

    public void NavigateTo<TViewModel>(object? parameter = null) where TViewModel : ObservableObject
    {
        (Current as INavigationAware)?.OnNavigatedFrom();     // let the old page unsubscribe
        var vm = sp.GetRequiredService<TViewModel>();
        (vm as INavigationAware)?.OnNavigatedTo(parameter);
        Current = vm;
        Navigated?.Invoke(vm);
    }
}
```

Not run — check before use.
```xml
<!-- MainWindow.xaml -->
<Window.Resources>
  <DataTemplate DataType="{x:Type vm:HomeViewModel}">     <views:HomeView /></DataTemplate>
  <DataTemplate DataType="{x:Type vm:SettingsViewModel}"> <views:SettingsView /></DataTemplate>
  <DataTemplate DataType="{x:Type vm:AboutViewModel}">    <views:AboutView /></DataTemplate>
</Window.Resources>
<ContentControl Content="{Binding CurrentPage}" />
```

Not run — check before use.
```csharp
public partial class ShellViewModel : ObservableObject
{
    private readonly INavigationService _nav;
    [ObservableProperty] public partial ObservableObject? CurrentPage { get; set; }
    public ShellViewModel(INavigationService nav)
    {
        _nav = nav;
        _nav.Navigated += vm => CurrentPage = vm;
        _nav.NavigateTo<HomeViewModel>();
    }
    [RelayCommand] private void GoSettings() => _nav.NavigateTo<SettingsViewModel>();
}
```
It's simple, fully testable (assert `nav.Current is SettingsViewModel`), and needs no page classes. After navigating, move keyboard focus to the new page's heading or first control so keyboard and screen-reader users know the page changed (code-behind on the view's `Loaded` is fine for this).

### Option B: view-first with WPF-UI `NavigationView`
WPF-UI's `NavigationView` navigates to **page types**. Its `Wpf.Ui.INavigationService` has these members:
- `SetNavigationControl(INavigationView)`
- `Navigate(Type pageType)` / `Navigate(Type, object? dataContext)`
- `Navigate(string tag)`
- `NavigateWithHierarchy(Type)`
- `GoBack()`

Pages come from an **`INavigationViewPageProvider`** (namespace `Wpf.Ui.Abstractions`), which is how DI creates pages.

Not run — check before use.
```csharp
// Registration – helper names below are from memory (WPF-UI 4.x samples), unverified:
s.AddNavigationViewPageProvider();                        // WPF-UI.DependencyInjection package (unverified)
s.AddSingleton<Wpf.Ui.INavigationService, Wpf.Ui.NavigationService>();
s.AddTransient<SettingsPage>();  s.AddTransient<SettingsViewModel>();

// MainWindow ctor
public MainWindow(ShellViewModel vm, Wpf.Ui.INavigationService nav, INavigationViewPageProvider pages)
{
    InitializeComponent();
    DataContext = vm;
    RootNavigation.SetPageProviderService(pages);         // method name unverified
    nav.SetNavigationControl(RootNavigation);
}

// Page: constructor injection, page binds to its VM
public partial class SettingsPage : Page
{
    public SettingsViewModel ViewModel { get; }
    public SettingsPage(SettingsViewModel vm) { ViewModel = vm; DataContext = vm; InitializeComponent(); }
}
```

Not run — check before use.
```xml
<ui:NavigationView x:Name="RootNavigation">
  <ui:NavigationView.MenuItems>
    <ui:NavigationViewItem Content="Home"     TargetPageType="{x:Type pages:HomePage}"     Icon="{ui:SymbolIcon Home24}" />
    <ui:NavigationViewItem Content="Settings" TargetPageType="{x:Type pages:SettingsPage}" Icon="{ui:SymbolIcon Settings24}" />
  </ui:NavigationView.MenuItems>
</ui:NavigationView>
```
Pick **B** when you want the Windows 11 left-nav look for free, and **A** for tray flyouts and small windows. Both can live in one app. Use WPF-UI **4.3.0** (4.0.3–4.2.0 are deprecated on NuGet for critical bugs). Styling of the shell: [[Modern Windows Look and Fluent Design]].

## 5. Dialogs, files and the UI thread behind interfaces

Not run — check before use.
```csharp
public interface IDialogService
{
    Task<bool> ConfirmAsync(string title, string message, string confirmText = "OK");
    void ShowError(string title, string message);
    string? PickOpenFile(string filter);           // "Profiles (*.myprofile)|*.myprofile"
    string? PickSaveFile(string filter, string defaultName);
}

public sealed class DialogService : IDialogService
{
    public Task<bool> ConfirmAsync(string title, string message, string confirmText = "OK") =>
        Task.FromResult(Show(message, title, MessageBoxButton.OKCancel, MessageBoxImage.Question) == MessageBoxResult.OK);
    // WPF-UI also has Fluent-styled MessageBox / ContentDialog controls (API not verified here) — swap in later.

    public void ShowError(string title, string message) =>
        Show(message, title, MessageBoxButton.OK, MessageBoxImage.Error);

    // A tray app may have no visible window: only pass an owner when there is one.
    private static MessageBoxResult Show(string msg, string title, MessageBoxButton b, MessageBoxImage i) =>
        Owner() is { IsVisible: true } w ? System.Windows.MessageBox.Show(w, msg, title, b, i)
                                         : System.Windows.MessageBox.Show(msg, title, b, i);

    public string? PickOpenFile(string filter)
    {
        var dlg = new Microsoft.Win32.OpenFileDialog { Filter = filter };
        return (Owner() is { } w ? dlg.ShowDialog(w) : dlg.ShowDialog()) == true ? dlg.FileName : null;
    }
    public string? PickSaveFile(string filter, string name)
    {
        var dlg = new Microsoft.Win32.SaveFileDialog { Filter = filter, FileName = name };
        return (Owner() is { } w ? dlg.ShowDialog(w) : dlg.ShowDialog()) == true ? dlg.FileName : null;
    }
    private static Window? Owner() => Application.Current.Windows.OfType<Window>().FirstOrDefault(w => w.IsActive)
                                      ?? Application.Current.MainWindow;
}

public interface IDispatcher { void Post(Action a); Task InvokeAsync(Func<Task> f); bool HasAccess { get; } }

public sealed class WpfDispatcher : IDispatcher
{
    private static System.Windows.Threading.Dispatcher D => Application.Current.Dispatcher;
    public bool HasAccess => D.CheckAccess();
    public void Post(Action a) => D.BeginInvoke(a);
    public Task InvokeAsync(Func<Task> f) => D.InvokeAsync(f).Task.Unwrap();
}
```
Tests use a `ImmediateDispatcher` that just runs the action:

Not run — check before use.
```csharp
public sealed class ImmediateDispatcher : IDispatcher
{
    public bool HasAccess => true;
    public void Post(Action a) => a();
    public Task InvokeAsync(Func<Task> f) => f();
}
```

WinUI 3 and Avalonia versions of `IDispatcher`:

Not run — check before use.
```csharp
// WinUI 3: capture on the UI thread at startup
public sealed class WinUiDispatcher(Microsoft.UI.Dispatching.DispatcherQueue q) : IDispatcher
{
    public bool HasAccess => q.HasThreadAccess;
    public void Post(Action a) => q.TryEnqueue(() => a());
    public Task InvokeAsync(Func<Task> f)
    {
        var tcs = new TaskCompletionSource();
        if (!q.TryEnqueue(async () => { try { await f(); tcs.SetResult(); } catch (Exception e) { tcs.SetException(e); } }))
            tcs.SetException(new InvalidOperationException("Dispatcher queue is shutting down"));
        return tcs.Task;
    }
}

// Avalonia: Dispatcher.UIThread (Avalonia 12 added new Dispatcher APIs; check names)
public sealed class AvaloniaDispatcher : IDispatcher
{
    public bool HasAccess => Avalonia.Threading.Dispatcher.UIThread.CheckAccess();
    public void Post(Action a) => Avalonia.Threading.Dispatcher.UIThread.Post(a);
    public Task InvokeAsync(Func<Task> f) => Avalonia.Threading.Dispatcher.UIThread.InvokeAsync(f);
}
```
The Avalonia `InvokeAsync(Func<Task>)` overload is from Avalonia 11 (**unverified** in 12).

## 6. Testing view models (xUnit)

Not run — check before use.
```csharp
public class SettingsViewModelTests
{
    private sealed class FakeStore : ISettingsStore
    {
        public AppSettings Current { get; private set; } = new() { Hotkey = "Ctrl+Shift+F9", Theme = "System" };
        public int Saves;
        public Task SaveAsync(AppSettings s, CancellationToken ct) { Current = s; Saves++; return Task.CompletedTask; }
    }
    private sealed class FakeHotkeys(bool ok) : IHotkeyService
    {
        public bool TryRegister(string combo, out string? error) { error = ok ? null : "In use"; return ok; }
    }
    private sealed class FakeStartup : IStartupRegistration
    {
        public bool IsEnabled { get; private set; }
        public void Set(bool on) => IsEnabled = on;
    }

    [Fact]
    public void Save_is_disabled_until_something_changes()
    {
        var vm = new SettingsViewModel(new FakeStore(), new FakeHotkeys(true), new FakeStartup());
        Assert.False(vm.SaveCommand.CanExecute(null));
        vm.Hotkey = "Ctrl+Alt+F10";
        Assert.True(vm.SaveCommand.CanExecute(null));
    }

    [Fact]
    public async Task Hotkey_conflict_shows_error_and_does_not_save()
    {
        var store = new FakeStore();
        var vm = new SettingsViewModel(store, new FakeHotkeys(false), new FakeStartup()) { Hotkey = "Ctrl+Alt+F10" };
        await vm.SaveCommand.ExecuteAsync(null);
        Assert.Equal("In use", vm.HotkeyError);
        Assert.Equal(0, store.Saves);
    }

    [Fact]
    public void Raises_PropertyChanged_for_dependent_property()
    {
        var vm = new SettingsViewModel(new FakeStore(), new FakeHotkeys(true), new FakeStartup());
        var raised = new List<string?>();
        vm.PropertyChanged += (_, e) => raised.Add(e.PropertyName);
        vm.Theme = "Dark";
        Assert.Contains(nameof(SettingsViewModel.IsCustomTheme), raised);
    }
}
```
View models with no WPF types run in the plain `net10.0` test host. If a view model needs `MyUtility.App` types, give the test project the same `net10.0-windows…` TFM. UI-level smoke tests (FlaUI) are in [[Desktop Testing Crash Reporting and CI]]; more patterns (messenger, cancellation, time) in [[Testing MVVM View Models]] and [[Test Doubles Mocking and OS Seams]].

A DI smoke test catches registration mistakes before users do:

Not run — check before use.
```csharp
[Fact]
public void All_registrations_resolve()
{
    var services = new ServiceCollection().AddLogging().AddMyUtilityApp();
    using var sp = services.BuildServiceProvider(new ServiceProviderOptions { ValidateOnBuild = true, ValidateScopes = true });
    // Building with ValidateOnBuild throws if any constructor dependency is missing.
    Assert.NotNull(sp.GetRequiredService<SettingsViewModel>());
}
```
Services that touch `Application.Current` or `MainWindow` at construction can't resolve in a plain test host; keep constructors side-effect free (do the work in an `InitializeAsync` or on first use).

## 7. Design-time data

Not run — check before use.
```xml
<UserControl ...
    xmlns:d="http://schemas.microsoft.com/expression/blend/2008"
    xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
    mc:Ignorable="d"
    d:DataContext="{d:DesignInstance Type=vm:SettingsViewModel, IsDesignTimeCreatable=False}"
    d:DesignWidth="800" d:DesignHeight="600">
```
`IsDesignTimeCreatable=False` gives you IntelliSense on bindings without running the constructor, which needs DI. For sample values, add a parameterless `DesignSettingsViewModel : SettingsViewModel` that passes fakes, and set `IsDesignTimeCreatable=True`. Avalonia uses `Design.DataContext` and compiled bindings with `x:DataType` instead (see section 11).

## 8. Accessibility in the MVVM layer
- Bind `AutomationProperties.Name` for icon-only buttons (`AutomationProperties.Name="{x:Static strings:Resources.Settings_Save}"`). Narrator reads it. Don't put role words like "button" in the name.
- Expose state changes that Narrator should announce, such as "Profile applied", as a `StatusText` property bound to a live region (`AutomationProperties.LiveSetting="Polite"`, WPF .NET 4.7.1+ API, unverified for your control). The view must also raise the live-region event when the text changes; the code is in [[Accessibility for Desktop Apps]].
- Commands give you keyboard support for free: add `KeyBinding`s (`<KeyBinding Key="S" Modifiers="Control" Command="{Binding SaveCommand}" />`).
- Validation errors must be text, not only a red border.
- More in [[Accessibility Checklist]], [[Accessibility for Desktop Apps]] and [[Modern Windows Look and Fluent Design]].

## 9. WinUI 3 differences

| Topic | WPF | WinUI 3 |
|---|---|---|
| UI thread | `Dispatcher.BeginInvoke` | `DispatcherQueue.TryEnqueue(() => ...)`. Capture `DispatcherQueue.GetForCurrentThread()` on the UI thread |
| Bindings | `{Binding}`, runtime, default mode depends on the property | Prefer **`{x:Bind}`** (compiled, typo-safe). **Its default mode is `OneTime`**, so write `Mode=OneWay` / `TwoWay` explicitly |
| Where the view model lives | `DataContext` | A typed `ViewModel` property on the Page (`public SettingsViewModel ViewModel { get; }`) for `x:Bind`. `Window` is not a `FrameworkElement`, so put `DataContext` on its root element |
| Implicit DataTemplates by type | Yes (`DataType`) | No implicit selection by type. Use a `DataTemplateSelector` or `Frame.Navigate(typeof(Page))` |
| Navigation | `ContentControl` or WPF-UI | `Frame.Navigate(typeof(SettingsPage), parameter)`. The page resolves its VM from `App.Services` |
| Settings UI | WPF-UI cards | `CommunityToolkit.WinUI.Controls.SettingsControls` (`SettingsCard`, `SettingsExpander`) |
| Toolkit | Same CommunityToolkit.Mvvm | Same. Partial properties are the AOT/WinRT-friendly path |
| Host start-up | Custom `Main` + `App.Run` | Build the host in `App` constructor or `OnLaunched`; Windows App SDK **2.x** (stable 2.7.0, 2026-11-17) |

WinUI page with an injected view model:

Not run — check before use.
```csharp
public sealed partial class SettingsPage : Page
{
    public SettingsViewModel ViewModel { get; } = App.Services.GetRequiredService<SettingsViewModel>(); // view-construction edge only
    public SettingsPage() => InitializeComponent();
}
// XAML: <ToggleSwitch IsOn="{x:Bind ViewModel.RunAtStartup, Mode=TwoWay}" />
```

## 10. Tauri 2 equivalent (Rust backend + web frontend)
The "view model" lives in the frontend (a Svelte/React store). The Rust side holds **managed state** and exposes **commands**. Tauri 2.12.7 (2026-11-18) is current.

Not run — check before use.
```rust
use std::sync::Mutex;
use serde::{Deserialize, Serialize};
use tauri::{Emitter, Manager, State};

#[derive(Clone, Serialize, Deserialize, Default)]
struct Settings { hotkey: String, run_at_startup: bool, theme: String }

struct AppState { settings: Mutex<Settings> }

#[tauri::command]
fn get_settings(state: State<'_, AppState>) -> Settings {
    state.settings.lock().unwrap().clone()
}

// Async commands that borrow State must return Result (Tauri rule, from memory — unverified)
#[tauri::command]
async fn save_settings(app: tauri::AppHandle, state: State<'_, AppState>, new: Settings) -> Result<(), String> {
    {
        let mut s = state.settings.lock().map_err(|e| e.to_string())?;
        *s = new.clone();
    } // drop the lock before any .await
    persist(&app, &new).map_err(|e| e.to_string())?;
    app.emit("settings-changed", &new).map_err(|e| e.to_string())?;   // other windows update
    Ok(())
}

pub fn run() {
    tauri::Builder::default()
        .manage(AppState { settings: Mutex::new(Settings::default()) })
        .invoke_handler(tauri::generate_handler![get_settings, save_settings])
        .run(tauri::generate_context!())
        .expect("error while running app");
}
```

Not run — check before use.
```ts
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
const settings = await invoke<Settings>('get_settings');
await invoke('save_settings', { new: { ...settings, theme: 'Dark' } });
await listen<Settings>('settings-changed', e => store.set(e.payload));
```
- Never hold a `std::sync::Mutex` guard across `.await`. Use `tokio::sync::Mutex` if you must.
- Persistence can use `tauri-plugin-store` ([[Local Data Storage and Encryption]]).
- Commands must also be allowed by the window's **capabilities** file (`src-tauri/capabilities/*.json`) in Tauri 2, or `invoke` fails with a "not allowed" error.
- `persist` above is your own function (not shown).

### Electron equivalent
Main process holds state and services; the renderer gets a narrow API through a preload script with `contextBridge`, never `nodeIntegration`.

Not run — check before use.
```js
// preload.js
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (s) => ipcRenderer.invoke('settings:save', s),
  onSettingsChanged: (cb) => ipcRenderer.on('settings:changed', (_e, s) => cb(s)),
});

// main.js
const { ipcMain, BrowserWindow } = require('electron');
let settings = { hotkey: 'Ctrl+Shift+F9', theme: 'system' };
ipcMain.handle('settings:get', () => settings);
ipcMain.handle('settings:save', (_e, s) => {
  settings = s;                                     // validate s here: the renderer is untrusted
  for (const w of BrowserWindow.getAllWindows()) w.webContents.send('settings:changed', s);
});
```
Electron 45.5.0 (2026-11-24) is current. Security rules: [[Secure Auto-Update and Supply-Chain Safety]] and [[App Security Basics]].

## 11. Avalonia 12 differences
Avalonia 12.0 shipped 2026-04-07 and targets .NET 10. CommunityToolkit.Mvvm works unchanged.

| Topic | Avalonia 12 |
|---|---|
| Bindings | Use **compiled bindings**: `x:DataType="vm:SettingsViewModel"` on the root, `{Binding Hotkey}` is then checked at build time |
| View lookup | Templates ship a `ViewLocator` (`IDataTemplate`) mapping `XViewModel` → `XView` by name; reflection-based by default, replace with a switch for trimming |
| UI thread | `Dispatcher.UIThread`; 12.0 added new Dispatcher APIs (check the breaking-changes page) |
| Validation | **Data validation handling moved to the base `Control` class** in 12.0; `INotifyDataErrorInfo` from `ObservableValidator` still drives it |
| Navigation | `ContentControl Content="{Binding CurrentPage}"` (Option A above), or 12.0's new page controls (`ContentPage`, `TabbedPage`, `DrawerPage`) |
| DI | Build the host in `App.OnFrameworkInitializationCompleted` and set `desktop.MainWindow = sp.GetRequiredService<MainWindow>()` |
| Design data | `Design.DataContext` attached property |
| Removed | `BinaryFormatter` use, Direct2D1 backend, netstandard2.0 in most packages |

Not run — check before use.
```csharp
public override void OnFrameworkInitializationCompleted()
{
    var builder = Host.CreateApplicationBuilder();
    builder.Services.AddMyUtilityApp();          // swap WpfDispatcher for AvaloniaDispatcher
    _host = builder.Build();
    _host.Start();

    if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
    {
        desktop.MainWindow = _host.Services.GetRequiredService<MainWindow>();
        desktop.ShutdownRequested += (_, _) => _host.StopAsync().GetAwaiter().GetResult();
    }
    base.OnFrameworkInitializationCompleted();
}
```
Blocking on `StopAsync` in `ShutdownRequested` can deadlock if a hosted service posts to the UI thread; same rule as WPF (**unverified** whether Avalonia's shutdown path tolerates it). Cross-platform comparison: [[Cross-Platform Desktop Frameworks Compared]].

## Gotchas and troubleshooting (symptom → cause → fix)

| Symptom | Likely cause | Fix |
|---|---|---|
| Memory grows every time a page is opened | A transient VM subscribed to a singleton's event (`_hotkeys.Pressed += ...`) and never unsubscribed | Unsubscribe in `OnNavigatedFrom`/`Unloaded`, use the messenger (weak), or make the page VM a singleton |
| VM never garbage-collected with `StrongReferenceMessenger` | Not unregistered | Use `WeakReferenceMessenger`, or call `UnregisterAll(this)` |
| Messenger lambda keeps the VM alive | The lambda captured `this` | Use the `(r, m) => r.Method(m)` form |
| Button stays disabled after the input changes | `CanExecute` isn't re-queried | Add `[NotifyCanExecuteChangedFor(nameof(XCommand))]` or call `NotifyCanExecuteChanged()` |
| Button disabled while a previous run is still going | `AllowConcurrentExecutions` defaults to false | Intended; show `IsRunning`, or set it true if overlap is safe |
| Exception in a command vanishes, or crashes later | `async void` handler or an unobserved task | Use `[RelayCommand]` on `async Task`. Never use `async void` except true event handlers. Wrap the body in try/catch and log |
| `NotSupportedException: This type of CollectionView does not support changes...` | `ObservableCollection` modified from a background thread | Marshal through `IDispatcher`, or `BindingOperations.EnableCollectionSynchronization(collection, lockObj)` |
| `InvalidOperationException: The calling thread cannot access this object because a different thread owns it.` | Touching a WPF object or bound property from a worker thread | Marshal through `IDispatcher`; keep services UI-agnostic |
| `RPC_E_WRONG_THREAD` / `0x8001010E` (WinUI) | Same, in WinUI | `DispatcherQueue.TryEnqueue` |
| Binding silently shows nothing | A typo in the path, or the wrong `DataContext` | Watch the Output window for `System.Windows.Data Error: 40`. Raise the trace level with `PresentationTraceSources.TraceLevel=High` on the binding. Use VS **XAML Binding Failures** and Live Visual Tree |
| `x:Bind` value never updates (WinUI) | The default mode is `OneTime` | `Mode=OneWay` |
| Avalonia build error "Unable to resolve property or method" in a binding | Compiled bindings with wrong `x:DataType` or typo | Fix the path or `x:DataType`; that is the point of compiled bindings |
| Generated property not found / CS0103 | Class not `partial`, or the property is not `partial` | Mark both the class and the property `partial`. Rebuild |
| CS9248 / "partial property must have an implementation part" | Generator not running (old toolkit, old SDK) | CommunityToolkit.Mvvm 8.4.1+ and .NET 10 SDK; clean and rebuild (error number **unverified**) |
| `InvalidOperationException: Cannot consume scoped service from singleton` | Lifetime mismatch | Fix the lifetimes. Turn on `ValidateScopes` in Debug |
| `InvalidOperationException: Unable to resolve service for type 'X' while attempting to activate 'Y'` | Missing registration | Register `X`; `ValidateOnBuild` surfaces it at start-up |
| `A circular dependency was detected for the service of type ...` | Two services inject each other | Break with the messenger, an event, or `Lazy<T>`/factory |
| App freezes at start-up | A hosted service's `StartAsync` does slow I/O | Move the work into `BackgroundService.ExecuteAsync`, or `await Task.Yield()` first |
| Hang on exit | `host.StopAsync().Wait()` on the UI thread | Stop from `Task.Run` after `app.Run()` |
| Two `App` instances / "Cannot create more than one System.Windows.Application instance" | `StartupUri` plus a custom `Main` that also creates `App` | Remove `StartupUri`, use one entry point |
| Tauri `invoke` rejected: "command not allowed" | Missing capability permission | Add the command to `src-tauri/capabilities/*.json` |

## Checklist
- [ ] `Core` project has no WPF/WinUI references and targets plain `net10.0`.
- [ ] All registrations in one `AddMyUtilityApp()`; `ValidateOnBuild` and `ValidateScopes` on in Debug.
- [ ] A DI smoke test resolves every view model.
- [ ] No `Window`, `MessageBox`, `Dispatcher` or `Application.Current` in view models.
- [ ] Every command is `[RelayCommand]` on `Task`; no `async void` outside event handlers.
- [ ] Every `CanExecute` has a matching `[NotifyCanExecuteChangedFor]` or explicit notify.
- [ ] Transient VMs unsubscribe from singleton events on navigate-away; messenger lambdas use `(r, m)`.
- [ ] Background services marshal to the UI thread before touching bound collections.
- [ ] Validation errors shown as text and exposed to screen readers.
- [ ] Packages: CommunityToolkit.Mvvm 8.4.2, Microsoft.Extensions.Hosting 10.0.x, WPF-UI 4.3.0+.

## Key takeaways
- **CommunityToolkit.Mvvm 8.4.2** with **partial properties** on .NET 10 / C# 14 removes almost all MVVM boilerplate. Commands are generated, async-aware and cancellable.
- The **Generic Host** is your DI container, logger and background-service runner. Register everything in one place and keep view models on interfaces.
- `CanExecute` is not automatic: wire `[NotifyCanExecuteChangedFor]`.
- Leaks come from events and strong messengers. Prefer `WeakReferenceMessenger` with the `(r, m)` pattern, and unsubscribe on navigate-away.
- Choose view-model-first (DataTemplates) for small windows and WPF-UI `NavigationView` for the full Windows 11 shell.

## Feature ideas to reuse
- A shared `YourCompany.Desktop.Mvvm` package: `INavigationService`, `IDialogService`, `IDispatcher`, `INavigationAware` and test fakes.
- A "dirty tracking" base class for settings pages that enables Save/Revert and warns on navigate-away.
- A debug-only "Binding errors" counter in the status bar that listens to `PresentationTraceSources.DataBindingSource` and shows the number of failures.
- Command palette (Ctrl+K) built from all `[RelayCommand]`s tagged with a custom `[PaletteCommand("Apply gaming profile")]` attribute (see [[Raycast and PowerToys Command Palette Extensions]] for palette UX).
- Undo for settings changes: wrap setters in a small command stack so "Revert" and Ctrl+Z work across pages.

## Worked example
**Goal:** build a focus-timer tray app's "Presets" page as a testable view model: list timer presets, edit the selected one's length, save with a command that is only enabled when something changed, and react when the background app watcher starts a preset (for example when a writing app opens).

**Step 1 — the view model** with partial properties, a guarded save command and a messenger subscription.

Not run — check before use.
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using CommunityToolkit.Mvvm.Messaging;
using System.Collections.ObjectModel;

public sealed record ActivePresetChanged(string PresetName);

public sealed partial class PresetsViewModel : ObservableRecipient, IRecipient<ActivePresetChanged>
{
    private readonly IPresetStore _store;
    private readonly IDialogService _dialogs;

    public PresetsViewModel(IPresetStore store, IDialogService dialogs, IMessenger messenger) : base(messenger)
    {
        _store = store; _dialogs = dialogs;
        IsActive = true;                                    // registers IRecipient<T> handlers (weak messenger)
    }

    public ObservableCollection<PresetItemViewModel> Presets { get; } = [];

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(SaveCommand))]
    public partial PresetItemViewModel? Selected { get; set; }

    [ObservableProperty]
    public partial string? ActivePreset { get; set; }

    [RelayCommand]
    private async Task LoadAsync()
    {
        Presets.Clear();
        foreach (var p in await _store.LoadAllAsync())
        {
            var item = new PresetItemViewModel(p);
            item.PropertyChanged += (_, _) => SaveCommand.NotifyCanExecuteChanged();
            Presets.Add(item);
        }
        Selected = Presets.FirstOrDefault();
    }

    private bool CanSave() => Selected is { IsDirty: true };

    [RelayCommand(CanExecute = nameof(CanSave))]
    private async Task SaveAsync()
    {
        try { await _store.SaveAsync(Selected!.ToModel()); Selected.MarkClean(); }
        catch (IOException ex) { await _dialogs.ShowErrorAsync("Couldn't save the preset", ex.Message); }
        SaveCommand.NotifyCanExecuteChanged();
    }

    public void Receive(ActivePresetChanged message) => ActivePreset = message.PresetName;  // arrives via IDispatcher-marshalled send
}
```

**Step 2 — register it** in the composition root with the right lifetime: the page VM is transient, the store and messenger are singletons.

Not run — check before use.
```csharp
public static IServiceCollection AddFocusTimerApp(this IServiceCollection s) => s
    .AddSingleton<IMessenger>(WeakReferenceMessenger.Default)
    .AddSingleton<IPresetStore, JsonPresetStore>()
    .AddSingleton<IDialogService, WpfUiDialogService>()
    .AddTransient<PresetsViewModel>()
    .AddHostedService<AppWatcher>();      // sends ActivePresetChanged through IDispatcher
```

**Step 3 — test it without WPF.**

Not run — check before use.
```csharp
[Fact]
public async Task Save_is_disabled_until_a_preset_changes()
{
    var store = new FakePresetStore([new Preset("Deep work", 50)]);
    var vm = new PresetsViewModel(store, new FakeDialogs(), new WeakReferenceMessenger());
    await vm.LoadCommand.ExecuteAsync(null);

    Assert.False(vm.SaveCommand.CanExecute(null));
    vm.Selected!.Minutes = 45;
    Assert.True(vm.SaveCommand.CanExecute(null));
}

[Fact]
public void Active_preset_updates_from_the_watcher_message()
{
    var messenger = new WeakReferenceMessenger();
    var vm = new PresetsViewModel(new FakePresetStore([]), new FakeDialogs(), messenger);
    messenger.Send(new ActivePresetChanged("Writing"));
    Assert.Equal("Writing", vm.ActivePreset);
}
```
(`PresetItemViewModel`, `FakePresetStore` and `FakeDialogs` are small classes you write; `IsDirty` is set from each partial property's `On…Changed` hook.)

**Step 4 — unsubscribe on navigation.** Set `IsActive = false` when the page is left (navigation service `OnNavigatedFrom`) so a transient VM doesn't keep receiving messages.

**Security app variant (2FA authenticator):** the "add account" VM never holds the secret key as a bound `string` longer than needed: bind a `PasswordBox` through a behaviour that hands the value to the encrypted store on save, then clears it.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Separation | View models have no references to WPF/WinUI/Avalonia types (no `Window`, `Brush`, `Dispatcher`); they compile in a plain .NET 10 class library and run in unit tests |
| Generated boilerplate | CommunityToolkit.Mvvm source generators (`[ObservableProperty]`, `[RelayCommand]`) instead of hand-written `INotifyPropertyChanged` plumbing |
| Async | Commands are async with cancellation, disabled while running, and surface errors to the user; no `async void` except event handlers |
| Composition | One composition root (Generic Host); explicit registrations; correct lifetimes (singleton services, transient windows/view models); no service locator calls in view models |
| Threading | UI-thread marshalling happens in one place (an `IUiDispatcher` abstraction), not scattered `Dispatcher.Invoke` calls |
| Memory | Windows and view models that subscribe to singleton events unsubscribe on close (or use weak messengers); a dump after opening/closing a window 20 times shows no growth |
| Tests | Each view model has tests for its commands and state transitions using fakes and `FakeTimeProvider` |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `App.Current.Services.GetService<T>()` inside view models | Constructor injection; the composition root wires everything |
| Registering windows or view models as singletons by default | Transient (or scoped per window); singletons only for shared services |
| `async void` command handlers that swallow exceptions | `[RelayCommand]` on `async Task` methods; handle and show errors |
| Putting navigation, dialogs and file pickers directly in view models | `INavigationService`, `IDialogService`, `IFilePicker` interfaces with UI-layer implementations |
| Using an old `ViewModelBase` from a blog | CommunityToolkit.Mvvm `ObservableObject`/`ObservableRecipient` |
| `Dispatcher.Invoke` (blocking) from background code | `InvokeAsync`/`DispatcherQueue.TryEnqueue` via an abstraction |
| Reflection-based assembly scanning for registrations | Explicit registrations: faster start-up and AOT-friendly |

## Pitfalls
- **Service locator creep.** `App.Services.GetService` spreads into view models and kills testability. Fix: constructor injection; locator only at the view-construction edge.
- **Captive dependencies.** Singleton shell holding a transient page VM forever. Fix: lifetimes table + `ValidateScopes`.
- **Fat code-behind.** Business rules in `Button_Click`. Fix: commands on the VM; code-behind only for focus/animation.
- **Forgetting the UI thread.** Hosted services raising messages that update `ObservableCollection`. Fix: `IDispatcher`.
- **One giant ShellViewModel.** Fix: page VMs + messenger + small state services.
- **Blocking on async.** `.Result`/`.Wait()` on the UI thread deadlocks. Fix: `await` all the way; stop the host from `Task.Run`.
- **Mixing field and partial property styles.** Confusing diffs and analyzer noise. Fix: partial properties everywhere on .NET 10.

## FAQ
**Do I need a full MVVM framework (Prism, ReactiveUI)?** Not for a utility. CommunityToolkit.Mvvm plus the Generic Host covers properties, commands, messaging and DI with less code.

**Partial properties or `[ObservableProperty]` fields?** Partial properties on .NET 10 / C# 14 (toolkit 8.4+). Pick one style per project.

**Why doesn't my button enable when the property changes?** `CanExecute` doesn't re-query itself. Add `[NotifyCanExecuteChangedFor]` or call `NotifyCanExecuteChanged()`.

**How do hosted services update the UI?** Through `IDispatcher` (or a messenger send marshalled to the UI thread). Workers never touch `ObservableCollection` directly; see [[IPC and Background Workers]].

**Which lifetime for a page view model?** Transient for pages, singleton for the shell and app-wide state services. Turn on scope validation in Debug to catch captive dependencies.

**How do I show a dialog from a view model?** Through `IDialogService`, so tests can fake it. Never call `MessageBox` from a VM.

**Is `WeakReferenceMessenger` slower than `StrongReferenceMessenger`?** Slightly, but it prevents leaks from forgotten unsubscriptions. Use weak unless profiling shows a hot path.

**How do I test view models?** As plain classes with fakes for services and `FakeTimeProvider` for time; see [[Testing MVVM View Models]].

## Unverified / changes fast
- WPF-UI navigation helper names (`AddNavigationViewPageProvider`, `SetPageProviderService`, `WPF-UI.DependencyInjection` package).
- `ConfigureContainer` on `HostApplicationBuilder` for `ValidateScopes`/`ValidateOnBuild`; `EnableDefaultApplicationDefinition` property name for custom `Main`.
- Partial property initialisers in C# 14; analyzer IDs (MVVMTK0045) and compiler error numbers quoted.
- Trimming warnings from `ObservableValidator.ValidateAllProperties` in 8.4.2.
- Messenger token overload order; Tauri "async commands with State must return Result" rule.
- Avalonia 12 Dispatcher API names and `InvokeAsync(Func<Task>)`; shutdown deadlock behaviour.
- Prism licensing terms and Scrutor status.
- Versions: CommunityToolkit.Mvvm 8.4.2 (2026-03-25), WPF-UI 4.3.0 (2026-05-04), Windows App SDK 2.7.0 (2026-11-17), .NET 10.0.15 / .NET 11.0.0 (2026-11-10), Tauri 2.12.7, Electron 45.5.0.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — PowerToys' settings UI and Files use CommunityToolkit.Mvvm-style view models and DI.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — layering decisions in shipped desktop apps.
- [[Testing MVVM View Models]] and [[SOLID and Clean Code in CSharp]] — how to keep view models small and testable.
- [[Template - .NET Solution Conventions]] and [[Template - WPF Tray Utility]] — Build Kit layout with the composition root in place.
- [[Coding Conventions - CSharp, TypeScript and Luau]] — naming and style rules used in the samples.
- MVVM Toolkit introduction: https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/
- .NET Generic Host: https://learn.microsoft.com/en-us/dotnet/core/extensions/generic-host
- Dependency injection in .NET: https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection

## Sources
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — 8.4.2 on 2026-03-25, 8.4.1 on 2026-03-18, no 9.x listed (checked 2026-11)
- https://github.com/CommunityToolkit/dotnet/releases — 8.4.1 Roslyn 5 / C# 14 change
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/generators/observableproperty — partial properties, notify attributes, hooks
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/generators/relaycommand — command options (`IncludeCancelCommand`, `AllowConcurrentExecutions`, `FlowExceptionsToTaskScheduler`)
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/observablevalidator — validation API
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/messenger — weak/strong messengers, `(r, m)` pattern
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/mvvm/ioc — toolkit ships no container, recommends MS.DI
- https://wpfui.lepo.co/api/Wpf.Ui.INavigationService.html — WPF-UI navigation members
- https://wpfui.lepo.co/documentation/getting-started.html
- https://www.nuget.org/packages/WPF-UI — 4.3.0, deprecated 4.0.3–4.2.0 (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/communitytoolkit/windows/settingscontrols/settingscard
- https://learn.microsoft.com/en-us/windows/apps/design/accessibility/basic-accessibility-information
- https://github.com/serilog/serilog-extensions-hosting
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 2028-11-14; .NET 11 STS released 2026-11-10; .NET 8/9 end 2026-11-10 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.7.0 (checked 2026-11)
- https://avaloniaui.net/blog/avalonia-12 — Avalonia 12 release, validation moved to Control, Dispatcher APIs (checked 2026-11)
- https://docs.avaloniaui.net/docs/avalonia12-breaking-changes
- https://v2.tauri.app/release/ — Tauri 2.12.7 (checked 2026-11)
- https://releases.electronjs.org/ — Electron 45.5.0 (checked 2026-11)

## Related
- [[Desktop App Engineering MOC]]
- [[Desktop Starter Template]] — the full `Program.cs` and project layout
- [[IPC and Background Workers]] — hosted services, channels, pipes
- [[Modern Windows Look and Fluent Design]] — the views these VMs drive
- [[Accessibility for Desktop Apps]] — live regions, validation errors, focus after navigation
- [[Testing MVVM View Models]] · [[Unit Testing in .NET]] · [[Test Doubles Mocking and OS Seams]]
- [[Notifications Settings Logging and System Integration]] — settings store and logging
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] · [[Event-Driven Design Inside an App]] · [[Design Patterns That Matter in Apps]] · [[SOLID and Clean Code in CSharp]]
- [[Cross-Platform Desktop Frameworks Compared]] · [[Windows Desktop Stack Picks]]
