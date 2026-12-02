---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, mvvm, wpf, winui]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Make CommunityToolkit.Mvvm 8.4 view models UI-free and test CanExecute, CanExecuteChanged, async commands, cancellation, errors, validation, messenger, debounce with a fake clock and dispatcher marshalling in WPF/WinUI 3 apps."
use-when: ["writing tests for a WPF or WinUI 3 view model", "a button stays greyed out or enables at the wrong time", "testing async RelayCommands, cancellation or double clicks", "testing ObservableValidator form validation", "a view model needs the UI thread or a dialog"]
stack: [csharp, dotnet, wpf, winui, communitytoolkit-mvvm, xunit]
level: intermediate
verified: 2026-11-28
---

# Testing MVVM View Models

> [!summary] TL;DR
> - View models are the **best return on test effort** in a WPF/WinUI app. Keep them in a `net10.0` library with **constructor injection and no UI types**.
> - Test: `CanExecute` per input, **`CanExecuteChanged` actually fires**, command effects, error paths, async state (`IsRunning`, cancellation, no double execution) and validation.
> - Give each test its **own `WeakReferenceMessenger`** and **`FakeTimeProvider`**. Wrap dialogs, navigation and the dispatcher; use immediate fakes.
> - CommunityToolkit.Mvvm **8.4.x** (8.4.2 seen) supports partial properties with `[ObservableProperty]` and ships analyzers. Let them guide you.
> - Don't unit-test XAML bindings, generated code or one-line converters.

## Use this note when

- You're writing or reviewing tests for a view model.
- A command enables at the wrong time or a button never re-enables.
- You need to test async commands, debounce, cancellation or validation.
- **Read instead:** DI and app architecture in [[MVVM and Dependency Injection]]; seams for OS calls in [[Test Doubles Mocking and OS Seams]]; checking the real UI in [[UI Automation for Desktop and Web]].

View models hold the screen's behaviour (what's enabled, what's valid, what happens on click), but done right they have **no UI dependencies at all**. This note uses **CommunityToolkit.Mvvm** (8.4.2 seen on NuGet). The same tests work for Avalonia and .NET MAUI view models built with the toolkit.

## Make view models testable

| Rule | Why |
|---|---|
| View models live in `MyApp.Core` (`net10.0`), not in the WPF/WinUI project | The compiler blocks UI types. Tests run fast and anywhere |
| Constructor injection only. No `Ioc.Default.GetService<T>()` inside a view model | Hidden dependencies make tests hard to set up |
| No `MessageBox`, `ContentDialog`, `Window` or `Dispatcher` | Wrap them: `IDialogService`, `INavigationService`, `IUiDispatcher` |
| Inject `TimeProvider` for debounce, polling and timeouts | Tests control time ([[Test Doubles Mocking and OS Seams]]) |
| Inject `IMessenger`, not `WeakReferenceMessenger.Default` | Each test gets its own messenger, so tests don't leak into each other |
| Async commands return `Task`, never `async void` | Exceptions are observed and tests can `await` them |
| Expose in-flight work (`Task PendingSearch`) when the view model starts background work | Tests can await it instead of sleeping |
| No `ObservableCollection` mutation from background threads | Marshal through `IUiDispatcher` |

CommunityToolkit.Mvvm 8.4 added support for **partial properties** in its source generators, plus new analyzers that check `[ObservableProperty]` and `[RelayCommand]` usage. The examples below use partial properties. If your compiler setup rejects them, the older field form (`[ObservableProperty] private string _name;`) still works. Partial properties need C# 13 or later (preview language features were needed on .NET 8/9 SDKs per the 8.4 announcement as last read, **unverified**); on .NET 10 with `LangVersion` latest they should just work. Follow the analyzer's advice.

## Example view model

Not run — check before use.
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using CommunityToolkit.Mvvm.Messaging;

public sealed partial class ProfileEditorViewModel(
    IProfileStore store,
    IDialogService dialogs,
    IMessenger messenger) : ObservableObject
{
    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(SaveCommand))]
    public partial string Name { get; set; } = "";

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(SaveCommand))]
    public partial string ExecutableName { get; set; } = "";

    [ObservableProperty]
    public partial string? Error { get; set; }

    private bool CanSave() =>
        !string.IsNullOrWhiteSpace(Name) &&
        ExecutableName.EndsWith(".exe", StringComparison.OrdinalIgnoreCase);

    [RelayCommand(CanExecute = nameof(CanSave))]
    private async Task SaveAsync(CancellationToken ct)          // generates SaveCommand (IAsyncRelayCommand)
    {
        Error = null;
        try
        {
            await store.SaveAsync(new Profile(Name.Trim(), ExecutableName.Trim()), ct);
            messenger.Send(new ProfileSavedMessage(Name.Trim()));
        }
        catch (DuplicateProfileException)
        {
            Error = $"A profile for {ExecutableName} already exists.";
        }
    }

    [RelayCommand]
    private async Task DeleteAsync()
    {
        if (await dialogs.ConfirmAsync($"Delete {Name}?"))
            await store.DeleteAsync(Name, CancellationToken.None);
    }
}
```

## What to test

1. **Command availability** (`CanExecute`) for each input combination.
2. **`CanExecuteChanged` fires** when the inputs change. If it doesn't, the button stays greyed out in the real UI.
3. **Property change notifications** for computed properties that the UI binds to.
4. **Command effects**: the right service calls and messages, and the state afterwards.
5. **Error paths**: service throws, so the view model shows an error and doesn't crash.
6. **Async behaviour**: `IsRunning` during execution, cancellation, no double execution.
7. **Validation** for forms that use `ObservableValidator`.
8. **Lifecycle**: messenger registrations removed, timers stopped, subscriptions disposed when the view model is closed (tray apps run for days).

Not run — check before use.
```csharp
public class ProfileEditorViewModelTests
{
    private readonly FakeProfileStore _store = new();
    private readonly IDialogService _dialogs = Substitute.For<IDialogService>();
    private readonly WeakReferenceMessenger _messenger = new();   // own instance per test

    private ProfileEditorViewModel Create() => new(_store, _dialogs, _messenger);

    [Theory]
    [InlineData("", "app.exe", false)]
    [InlineData("Streaming", "app", false)]
    [InlineData("Streaming", "obs64.EXE", true)]
    public void Save_is_enabled_only_for_valid_input(string name, string exe, bool expected)
    {
        var vm = Create();
        vm.Name = name;
        vm.ExecutableName = exe;
        vm.SaveCommand.CanExecute(null).ShouldBe(expected);
    }

    [Fact]
    public void Changing_name_raises_CanExecuteChanged()
    {
        var vm = Create();
        var raised = 0;
        vm.SaveCommand.CanExecuteChanged += (_, _) => raised++;
        vm.Name = "Streaming";
        raised.ShouldBeGreaterThan(0);
    }

    [Fact]
    public async Task Save_stores_profile_and_broadcasts()
    {
        var vm = Create();
        string? broadcast = null;
        _messenger.Register<ProfileSavedMessage>(this, (_, m) => broadcast = m.Name);

        vm.Name = " Streaming ";
        vm.ExecutableName = "obs64.exe";
        await vm.SaveCommand.ExecuteAsync(null);

        _store.Saved.ShouldHaveSingleItem().Name.ShouldBe("Streaming");
        broadcast.ShouldBe("Streaming");
        vm.Error.ShouldBeNull();
    }

    [Fact]
    public async Task Duplicate_shows_error_instead_of_throwing()
    {
        _store.ThrowOnSave = new DuplicateProfileException();
        var vm = Create();
        vm.Name = "Streaming"; vm.ExecutableName = "obs64.exe";

        await vm.SaveCommand.ExecuteAsync(null);

        vm.Error.ShouldNotBeNull().ShouldContain("already exists");
    }

    [Fact]
    public async Task Delete_does_nothing_when_user_cancels()
    {
        _dialogs.ConfirmAsync(Arg.Any<string>()).Returns(false);
        var vm = Create(); vm.Name = "Streaming";

        await vm.DeleteCommand.ExecuteAsync(null);

        _store.Deleted.ShouldBeEmpty();
    }
}
```

### The fake store used above

Not run — check before use.
```csharp
public sealed class FakeProfileStore : IProfileStore
{
    public List<Profile> Saved { get; } = [];
    public List<string> Deleted { get; } = [];
    public Exception? ThrowOnSave { get; set; }
    public Func<Task>? OnSave { get; set; }                 // lets a test hold the save open

    public async Task SaveAsync(Profile p, CancellationToken ct)
    {
        if (OnSave is not null) await OnSave().WaitAsync(ct);
        if (ThrowOnSave is not null) throw ThrowOnSave;
        Saved.Add(p);
    }

    public Task DeleteAsync(string name, CancellationToken ct) { Deleted.Add(name); return Task.CompletedTask; }
}
```

### Recording property changes

A small helper that works for any `INotifyPropertyChanged`:

Not run — check before use.
```csharp
public static class PropertyChangedRecorder
{
    public static List<string?> Record(INotifyPropertyChanged source)
    {
        var names = new List<string?>();
        source.PropertyChanged += (_, e) => names.Add(e.PropertyName);
        return names;
    }
}

[Fact]
public void Setting_same_value_raises_nothing()
{
    var vm = Create(); vm.Name = "Streaming";
    var changes = PropertyChangedRecorder.Record(vm);
    vm.Name = "Streaming";
    changes.ShouldBeEmpty();
}
```

For computed properties, check the dependent name is raised. With the toolkit, `[NotifyPropertyChangedFor(nameof(DisplayTitle))]` on the source property does this; the test proves you didn't forget it:

Not run — check before use.
```csharp
[Fact]
public void Changing_name_updates_display_title()
{
    var vm = Create();
    var changes = PropertyChangedRecorder.Record(vm);
    vm.Name = "Streaming";
    changes.ShouldContain(nameof(ProfileEditorViewModel.DisplayTitle));
}
```

### Async command state and double clicks

Not run — check before use.
```csharp
[Fact]
public async Task Save_reports_running_and_blocks_concurrent_execution()
{
    var gate = new TaskCompletionSource();
    _store.OnSave = () => gate.Task;              // fake waits until we release it
    var vm = Create(); vm.Name = "Streaming"; vm.ExecutableName = "a.exe";

    var running = vm.SaveCommand.ExecuteAsync(null);
    vm.SaveCommand.IsRunning.ShouldBeTrue();
    vm.SaveCommand.CanExecute(null).ShouldBeFalse();   // default: no concurrent executions

    gate.SetResult();
    await running;
    vm.SaveCommand.IsRunning.ShouldBeFalse();
}
```

`[RelayCommand(AllowConcurrentExecutions = true)]` changes that default. If you set it, test the opposite.

### Cancellation

Async commands generated from a method with a `CancellationToken` parameter can be cancelled with `Cancel()` (and the toolkit can generate a separate cancel command with `IncludeCancelCommand = true`):

Not run — check before use.
```csharp
[Fact]
public async Task Cancelling_save_leaves_no_profile_and_no_error()
{
    var gate = new TaskCompletionSource();
    _store.OnSave = () => gate.Task;
    var vm = Create(); vm.Name = "Streaming"; vm.ExecutableName = "a.exe";

    var running = vm.SaveCommand.ExecuteAsync(null);
    vm.SaveCommand.Cancel();

    await Should.ThrowAsync<OperationCanceledException>(() => running);   // or swallow it in the VM and assert state
    _store.Saved.ShouldBeEmpty();
}
```

Decide whether your view model swallows `OperationCanceledException` or lets it surface, and test that choice. Behaviour of `ExecuteAsync` on cancel is **unverified** for 8.4: confirm by running the test.

### Exceptions in async commands

By default, an exception thrown by an `AsyncRelayCommand` is re-thrown on `ExecuteAsync` (and when executed through `ICommand.Execute` from XAML it surfaces on the synchronization context). `[RelayCommand(FlowExceptionsToTaskScheduler = true)]` instead leaves it on `ExecutionTask`. Either way, your test should prove the view model **catches the expected errors and shows them**, so nothing reaches the app's crash handler.

### Debounced search with a fake clock

Not run — check before use.
```csharp
[Fact]
public async Task Search_runs_once_after_typing_pauses()
{
    var time = new FakeTimeProvider();
    var search = new FakeSearchService();
    var vm = new NoteSearchViewModel(search, time);

    vm.Query = "g"; vm.Query = "gi"; vm.Query = "git";
    time.Advance(TimeSpan.FromMilliseconds(299));
    search.Calls.ShouldBeEmpty();

    time.Advance(TimeSpan.FromMilliseconds(1));
    await vm.PendingSearch;                        // expose the in-flight Task for tests
    search.Calls.ShouldBe(["git"]);
}
```

A matching view-model implementation using `Task.Delay(TimeSpan, TimeProvider, CancellationToken)`:

Not run — check before use.
```csharp
public sealed partial class NoteSearchViewModel(ISearchService search, TimeProvider time) : ObservableObject
{
    private CancellationTokenSource? _cts;
    public Task PendingSearch { get; private set; } = Task.CompletedTask;

    [ObservableProperty]
    public partial string Query { get; set; } = "";

    [ObservableProperty]
    public partial IReadOnlyList<NoteHit> Results { get; set; } = [];

    partial void OnQueryChanged(string value)
    {
        _cts?.Cancel();
        _cts = new CancellationTokenSource();
        PendingSearch = RunAsync(value, _cts.Token);
    }

    private async Task RunAsync(string q, CancellationToken ct)
    {
        try
        {
            await Task.Delay(TimeSpan.FromMilliseconds(300), time, ct);
            Results = await search.FindAsync(q, ct);
        }
        catch (OperationCanceledException) { /* superseded by newer typing */ }
    }
}
```

### Validation with `ObservableValidator`

Not run — check before use.
```csharp
public sealed partial class LicenceFormViewModel : ObservableValidator
{
    [ObservableProperty]
    [NotifyDataErrorInfo]
    [Required, RegularExpression(@"^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$", ErrorMessage = "Key looks wrong")]
    public partial string Key { get; set; } = "";
}

[Fact]
public void Malformed_key_has_an_error()
{
    var vm = new LicenceFormViewModel();
    vm.Key = "abc";
    vm.HasErrors.ShouldBeTrue();
    vm.GetErrors(nameof(vm.Key)).Cast<ValidationResult>()
      .ShouldContain(e => e.ErrorMessage == "Key looks wrong");
}
```

`[NotifyDataErrorInfo]` on partial properties should work in 8.4 (**unverified**). Use placeholder-shaped keys only, never real ones.

### Messenger request/reply

Not run — check before use.
```csharp
public sealed class CurrentProfileRequest : RequestMessage<Profile?>;

[Fact]
public void Editor_answers_current_profile_request()
{
    var vm = Create(); vm.Name = "Streaming"; vm.ExecutableName = "a.exe";
    vm.IsActive = true;                                    // ObservableRecipient registers here
    var reply = _messenger.Send(new CurrentProfileRequest());
    reply.Response!.Name.ShouldBe("Streaming");
}
```

This assumes the view model derives from `ObservableRecipient` and registers in `OnActivated`. Also test that `IsActive = false` unregisters, so closed windows stop receiving messages.

## UI thread marshalling

If a view model has to update collections from a background thread (sensor polling, file watchers), inject a dispatcher abstraction:

Not run — check before use.
```csharp
public interface IUiDispatcher { void Post(Action action); }

// Real (WPF):   Application.Current.Dispatcher.BeginInvoke(action)
// Real (WinUI): DispatcherQueue.TryEnqueue(() => action())
public sealed class ImmediateDispatcher : IUiDispatcher { public void Post(Action a) => a(); }

// For ordering bugs: queue actions and run them when the test says so
public sealed class QueuedDispatcher : IUiDispatcher
{
    private readonly Queue<Action> _q = new();
    public void Post(Action a) => _q.Enqueue(a);
    public void RunAll() { while (_q.TryDequeue(out var a)) a(); }
    public int Pending => _q.Count;
}
```

Tests use `ImmediateDispatcher` by default. Use `QueuedDispatcher` to prove that background updates don't touch the collection until they're marshalled. One integration or UI smoke test checks that the real dispatcher is wired in.

## What not to unit test

- That a XAML binding path is spelled right. Catch that with a UI smoke test or with binding-error logging during manual QA (WPF writes binding errors to the debug output; turn on `PresentationTraceSources` when hunting).
- Generated toolkit code itself. Test *your* `CanSave`, not `ObservableProperty`.
- Converters that are one line long. Test converters that contain logic.
- DI registrations. One startup smoke test that resolves the root view model covers them.

## Snapshotting view-model state

When a screen has many properties, snapshot a projection rather than writing 15 asserts:

Not run — check before use.
```csharp
[Fact]
public Task Editor_state_after_loading_sample() =>
    Verify(new { vm.Name, vm.ExecutableName, vm.Error, CanSave = vm.SaveCommand.CanExecute(null) });
```

See [[Snapshot Testing with Verify]].

## The same idea in other stacks

"Keep screen logic out of the view and test it without a UI" isn't specific to WPF. Every stack in this vault has an equivalent seam:

| Stack | Where screen logic lives | Test it with |
|---|---|---|
| WPF / WinUI 3 / MAUI / Avalonia | View model (CommunityToolkit.Mvvm) | xUnit + `FakeTimeProvider` (this note) |
| React / Next.js / Expo | Custom hook (`useSomething`) or a store (Zustand, Redux slice) | Vitest + `renderHook` from `@testing-library/react` + fake timers (worked example below) |
| Flutter | `ChangeNotifier`, Riverpod `Notifier`, or Bloc/Cubit | `flutter test` with `fake_async` or `bloc_test` |
| Godot | A plain `RefCounted` script the scene calls into | GUT/gdUnit4 without loading the scene ([[Testing in Game Engines]]) |
| Unity | Plain C# presenter class, MonoBehaviour only forwards events | Edit-mode NUnit tests |
| Roblox | ModuleScript that turns state into UI props (works with React-Lua or plain Instances) | Jest-Lua ([[Testing Roblox Games]]) |
| Discord bot | A function from interaction input to a reply object (content, components, ephemeral flag) | Vitest or pytest, no Discord client ([[Solo Developer Testing Strategy]]) |

The test list is the same everywhere: enabled/disabled states per input, effects of each action, error paths, async state (loading, cancel, stale responses), and timing (debounce, throttle) with a fake clock.

## Decision guide

| You want to check… | Test it with |
|---|---|
| Button enabled/disabled | `CanExecute` theory + `CanExecuteChanged` fact |
| What happens on click | `ExecuteAsync` + fake service state |
| Confirmation dialogs | NSubstitute `IDialogService` returning true/false |
| Debounce, polling, timeouts | `FakeTimeProvider` + exposed `Task` |
| Background-thread updates | `QueuedDispatcher` |
| Many properties at once | Verify snapshot of a projection |
| Bindings and layout | UI smoke test / manual QA, not unit tests |

## Test project setup (as run 2026-11-28)

The worked example below was built and run with this setup. It follows [[Template - .NET Solution Conventions]] (MTP mode in `global.json`, `xunit.v3` 4.0.3).

Ran with .NET SDK 10.0.404 on 2026-11-28 (built and tests passed).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <OutputType>Exe</OutputType>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <LangVersion>latest</LangVersion>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);CS1591</NoWarn>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="xunit.v3" Version="4.0.3" />
    <PackageReference Include="CommunityToolkit.Mvvm" Version="8.4.2" />
    <PackageReference Include="Microsoft.Extensions.TimeProvider.Testing" Version="10.0.0" />
    <Using Include="Xunit" />
  </ItemGroup>
</Project>
```

- `CommunityToolkit.Mvvm` `Version="*"` resolved to **8.4.2** on 2026-11-28, so no 8.5/9.0 was on NuGet's stable feed.
- Partial properties (`public partial int Level { get; set; }`) compiled with no extra flags on .NET SDK 10.0.404 and `LangVersion` latest.
- In a real solution the view models live in `ExampleAudioSwitcher.Core` and the test project references it; here they shared one project to keep the check small.
- Keep `GenerateDocumentationFile=true`: with IDE0005 as a warning, turning it off gives the `EnableGenerateDocumentationFile` build error.

## Worked example

**Target: per-app microphone boost in an example audio-switcher tray tool.** A foreground-window watcher tells the view model which `.exe` is in front. The view model waits 250 ms (so alt-tabbing doesn't make the mic level jump), looks up the app's profile, sets the boost level (0–63 hardware steps) through a driver wrapper, and shows a status line in the tray menu. Unknown windows restore the default level. Bugs here are noticeable (a call suddenly too loud or too quiet, a meeting stuck at the wrong boost) but intermittent, which is why they need tests with a controlled clock.

**Step 1 — put the OS behind an interface.** `IMicBoostDriver` wraps the Core Audio calls (see [[Test Doubles Mocking and OS Seams]] for the seam pattern and contract test). The view model only sees `SetLevelAsync`.

**Step 2 — inject `TimeProvider`** and use `Task.Delay(TimeSpan, TimeProvider, CancellationToken)` for the debounce. Expose the in-flight `Task` as `PendingSwitch` so tests await it rather than sleep.

**Step 3 — write the view model and tests.**

Ran with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built and tests passed: 6 of 6, CommunityToolkit.Mvvm 8.4.2, xunit.v3 4.0.3, Microsoft.Extensions.TimeProvider.Testing 10.0.0); only names changed since — re-run before use.
```csharp
using System.ComponentModel.DataAnnotations;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Microsoft.Extensions.Time.Testing;

namespace ExampleAudioSwitcher.Core;

public interface IMicBoostDriver
{
    Task SetLevelAsync(int level, CancellationToken ct);
    int CurrentLevel { get; }
}

public sealed record AppProfile(string Exe, int Level);

public sealed partial class ProfileSwitcherViewModel(IMicBoostDriver driver, TimeProvider time) : ObservableObject
{
    public const int DefaultLevel = 0;
    private CancellationTokenSource? _pending;
    public Task PendingSwitch { get; private set; } = Task.CompletedTask;
    public IReadOnlyList<AppProfile> Profiles { get; init; } = [];

    [ObservableProperty]
    [NotifyPropertyChangedFor(nameof(StatusText))]
    public partial AppProfile? ActiveProfile { get; set; }

    public string StatusText => ActiveProfile is null ? "Default" : $"{ActiveProfile.Exe} ({ActiveProfile.Level})";

    // Called by the foreground-window watcher. Debounced so alt-tabbing doesn't make the mic level jump.
    public void OnForegroundChanged(string exe)
    {
        _pending?.Cancel();
        _pending = new CancellationTokenSource();
        PendingSwitch = SwitchAfterDelayAsync(exe, _pending.Token);
    }

    private async Task SwitchAfterDelayAsync(string exe, CancellationToken ct)
    {
        try
        {
            await Task.Delay(TimeSpan.FromMilliseconds(250), time, ct);
            var match = Profiles.FirstOrDefault(p => string.Equals(p.Exe, exe, StringComparison.OrdinalIgnoreCase));
            await driver.SetLevelAsync(match?.Level ?? DefaultLevel, ct);
            ActiveProfile = match;
        }
        catch (OperationCanceledException) { }
    }

    [RelayCommand]
    private async Task ApplyAsync(CancellationToken ct)
    {
        await driver.SetLevelAsync(ActiveProfile?.Level ?? DefaultLevel, ct);
    }
}

public sealed partial class LevelFormViewModel : ObservableValidator
{
    [ObservableProperty]
    [NotifyDataErrorInfo]
    [Range(0, 63, ErrorMessage = "Level must be 0-63")]
    public partial int Level { get; set; }
}

public sealed class FakeMicBoostDriver : IMicBoostDriver
{
    public List<int> Calls { get; } = [];
    public int CurrentLevel => Calls.Count == 0 ? 0 : Calls[^1];
    public Func<CancellationToken, Task>? OnSet { get; set; }
    public async Task SetLevelAsync(int level, CancellationToken ct)
    {
        if (OnSet is not null) await OnSet(ct);
        Calls.Add(level);
    }
}

public class ProfileSwitcherViewModelTests
{
    private static CancellationToken Ct => TestContext.Current.CancellationToken;
    private readonly FakeMicBoostDriver _driver = new();
    private readonly FakeTimeProvider _time = new();

    private ProfileSwitcherViewModel Create() => new(_driver, _time)
    {
        Profiles = [new("discord.exe", 50), new("zoom.exe", 63)],
    };

    [Fact]
    public async Task Switches_to_matching_profile_after_debounce()
    {
        var vm = Create();
        vm.OnForegroundChanged("DISCORD.EXE");
        _time.Advance(TimeSpan.FromMilliseconds(249));
        Assert.Empty(_driver.Calls);

        _time.Advance(TimeSpan.FromMilliseconds(1));
        await vm.PendingSwitch.WaitAsync(Ct);
        Assert.Equal([50], _driver.Calls);
        Assert.Equal("discord.exe (50)", vm.StatusText);
    }

    [Fact]
    public async Task Rapid_alt_tab_applies_only_the_last_window()
    {
        var vm = Create();
        vm.OnForegroundChanged("discord.exe");
        _time.Advance(TimeSpan.FromMilliseconds(100));
        vm.OnForegroundChanged("explorer.exe");
        _time.Advance(TimeSpan.FromMilliseconds(100));
        vm.OnForegroundChanged("zoom.exe");
        _time.Advance(TimeSpan.FromMilliseconds(250));
        await vm.PendingSwitch.WaitAsync(Ct);
        Assert.Equal([63], _driver.Calls);
    }

    [Fact]
    public async Task Unknown_app_restores_default_level()
    {
        var vm = Create();
        vm.OnForegroundChanged("discord.exe"); _time.Advance(TimeSpan.FromMilliseconds(250)); await vm.PendingSwitch.WaitAsync(Ct);
        vm.OnForegroundChanged("notepad.exe"); _time.Advance(TimeSpan.FromMilliseconds(250)); await vm.PendingSwitch.WaitAsync(Ct);
        Assert.Equal([50, ProfileSwitcherViewModel.DefaultLevel], _driver.Calls);
        Assert.Null(vm.ActiveProfile);
        Assert.Equal("Default", vm.StatusText);
    }

    [Fact]
    public void ActiveProfile_change_raises_StatusText()
    {
        var vm = Create();
        var names = new List<string?>();
        vm.PropertyChanged += (_, e) => names.Add(e.PropertyName);
        vm.ActiveProfile = vm.Profiles[0];
        Assert.Contains(nameof(vm.StatusText), names);
    }

    [Fact]
    public async Task Cancelling_apply_surfaces_OperationCanceledException()
    {
        var gate = new TaskCompletionSource();
        _driver.OnSet = ct => gate.Task.WaitAsync(ct);
        var vm = Create();
        var running = vm.ApplyCommand.ExecuteAsync(null);
        Assert.True(vm.ApplyCommand.IsRunning);
        vm.ApplyCommand.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => running);
        Assert.False(vm.ApplyCommand.IsRunning);
        Assert.Empty(_driver.Calls);
    }

    [Fact]
    public void Level_out_of_range_has_error_on_partial_property()
    {
        var vm = new LevelFormViewModel { Level = 70 };
        Assert.True(vm.HasErrors);
        Assert.Contains(vm.GetErrors(nameof(vm.Level)).Cast<ValidationResult>(), e => e.ErrorMessage == "Level must be 0-63");
    }
}
```

**Step 4 — what the run settled** (previously marked unverified in this note):
- `IAsyncRelayCommand.ExecuteAsync` **throws `OperationCanceledException`** when `Cancel()` is called on a command whose method takes a `CancellationToken`, and `IsRunning` is false afterwards (8.4.2).
- `[NotifyDataErrorInfo]` with validation attributes **works on partial properties** in 8.4.2.
- `FakeTimeProvider.Advance` completes `Task.Delay(..., time, ct)` synchronously enough that awaiting the exposed task right after is reliable; no sleeps needed.
- Assertions use plain xUnit `Assert` so the example has no extra packages; Shouldly works the same way.

**Step 5 — add the cases a tray app needs next:** the app exits while an app profile is active (restore the default level in `Dispose`/shutdown, see the tray template in [[Template - WPF Tray Utility]]), the driver throws because the USB microphone was unplugged (show an error status, don't crash), and two input devices with different profiles.

### Second worked example: a React hook as the view model (ran 2026-12-01)

**Target:** the search box of a habit-tracker web or Expo app. Same risks as the WPF example: debounce, too-short queries, API errors, and a slow old response overwriting a newer one. The hook is the view model; the component only renders it.

Ran on 2026-12-01 with Vitest 5.1.2, React 19.3.1, @testing-library/react 16.3.3 and jsdom 31.0.1: 5 tests passed. Removing the `id === latest.current` guard on the success path made "drops a slow earlier response" fail, then it was restored.

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";
export default defineConfig({ test: { environment: "jsdom" } });
```

```ts
// src/useHabitSearch.ts — the "view model" of a search screen, as a React hook
import { useEffect, useRef, useState } from "react";

export interface HabitApi {
  search(query: string, signal: AbortSignal): Promise<string[]>;
}

export function useHabitSearch(api: HabitApi, delayMs = 300) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const latest = useRef(0);

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); setStatus("idle"); return; }
    const ctrl = new AbortController();
    const id = ++latest.current;
    const timer = setTimeout(async () => {
      setStatus("loading");
      try {
        const r = await api.search(query.trim(), ctrl.signal);
        if (id === latest.current) { setResults(r); setStatus("idle"); }
      } catch (e) {
        if (!ctrl.signal.aborted && id === latest.current) setStatus("error");
      }
    }, delayMs);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [query, api, delayMs]);

  return { query, setQuery, results, status };
}
```

```ts
// src/useHabitSearch.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useHabitSearch, type HabitApi } from "./useHabitSearch";

function fakeApi(impl?: (q: string) => Promise<string[]>) {
  const calls: string[] = [];
  const api: HabitApi = {
    search: (q) => { calls.push(q); return impl ? impl(q) : Promise.resolve([`${q} result`]); },
  };
  return { api, calls };
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("useHabitSearch", () => {
  it("waits for the debounce before searching", async () => {
    const { api, calls } = fakeApi();
    const { result } = renderHook(() => useHabitSearch(api));
    act(() => result.current.setQuery("run"));
    await act(async () => { await vi.advanceTimersByTimeAsync(299); });
    expect(calls).toEqual([]);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(calls).toEqual(["run"]);
    expect(result.current.results).toEqual(["run result"]);
  });

  it("only searches for the last of several quick keystrokes", async () => {
    const { api, calls } = fakeApi();
    const { result } = renderHook(() => useHabitSearch(api));
    for (const q of ["ru", "run", "runn", "running"]) {
      act(() => result.current.setQuery(q));
      await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    }
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(calls).toEqual(["running"]);
  });

  it("ignores queries shorter than two characters", async () => {
    const { api, calls } = fakeApi();
    const { result } = renderHook(() => useHabitSearch(api));
    act(() => result.current.setQuery("r"));
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(calls).toEqual([]);
    expect(result.current.status).toBe("idle");
  });

  it("shows an error state when the API fails", async () => {
    const { api } = fakeApi(() => Promise.reject(new Error("503")));
    const { result } = renderHook(() => useHabitSearch(api));
    act(() => result.current.setQuery("walk"));
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(result.current.status).toBe("error");
  });

  it("drops a slow earlier response that arrives after a newer one", async () => {
    let resolveSlow!: (r: string[]) => void;
    const { api } = fakeApi((q) => q === "re"
      ? new Promise(r => { resolveSlow = r; })
      : Promise.resolve(["read result"]));
    const { result } = renderHook(() => useHabitSearch(api));
    act(() => result.current.setQuery("re"));
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });   // slow request in flight
    act(() => result.current.setQuery("read"));
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    await act(async () => { resolveSlow(["stale"]); });
    expect(result.current.results).toEqual(["read result"]);
  });
});
```

What the run showed: the `AbortController` alone did **not** protect against the stale response, because the fake API (like many real clients and caches) resolves even after `abort()`. The request-ID guard is what makes the last test pass. Use `vi.advanceTimersByTimeAsync` inside `act(async ...)` so React state updates and promise callbacks flush; the synchronous `advanceTimersByTime` can leave the awaited promise unresolved (not re-tested here).

## Pitfalls

- **Using `WeakReferenceMessenger.Default` in the view model.** Messages leak between tests. Fix: inject `IMessenger`.
- **`async void` handlers inside the view model.** Exceptions crash the app and tests can't await them. Fix: `async Task` commands.
- **Forgetting `[NotifyCanExecuteChangedFor]`.** The button never re-enables in the real app, but a `CanExecute` test still passes. Fix: always add the `CanExecuteChanged` test.
- **Sleeping in tests to wait for debounce.** Slow and flaky. Fix: `FakeTimeProvider` and an exposed `Task`.
- **Service locator calls** (`Ioc.Default`) inside view models. Fix: constructor injection.
- **Testing the toolkit.** Waste. Fix: test your logic only.
- **Weak-reference messenger recipients collected mid-test.** If a lambda recipient is captured only weakly, registrations can disappear. Fix: register with the test class (`this`) as recipient, as above.

- **Trusting cancellation to prevent stale results.** Many APIs resolve after `abort()` or cancellation. Fix: compare a request ID or version before applying results, and test it with a deliberately slow fake.
- **Advancing fake time without flushing async work.** Fix: the async advance APIs (`advanceTimersByTimeAsync` in Vitest, awaiting the exposed task after `FakeTimeProvider.Advance` in .NET).

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Testing that `[ObservableProperty]` raises `PropertyChanged` | Generated code; test your logic instead |
| `await Task.Delay(500)` in a debounce test | `FakeTimeProvider` / fake timers |
| Mocking the view model's own collaborators with strict mocks for every call | Hand-written fakes with state; assert on outcomes |
| Only the happy path per command | A `CanExecute` theory, a `CanExecuteChanged` fact, and an error-path test per command |
| Rendering the whole screen component to test a hook's logic | `renderHook` for the hook, a component test only for wiring |

## Checklist

- [ ] View models compile in a `net10.0` project with no UI references
- [ ] Each command has `CanExecute`, `CanExecuteChanged` and effect tests
- [ ] Error paths show a message instead of throwing
- [ ] Async commands tested for running state, cancellation and double execution
- [ ] Per-test messenger and fake clock
- [ ] Dispatcher behind `IUiDispatcher`

- [ ] Every async search/load has a stale-response test with a deliberately slow fake
- [ ] Web/mobile screens: logic in hooks or stores with `renderHook`-style tests, not in components

### What great looks like

- Each view model (or hook, notifier, presenter) has 8–20 fast tests covering states, effects, errors, async and timing.
- No test sleeps, no test needs a window, and the whole view-model suite runs in under a few seconds.
- Every bug found in a screen produced a view-model test, not a UI test.

## Quick reference

| Toolkit attribute / API | What to test |
|---|---|
| `[ObservableProperty]` | Your `partial void OnXChanged` logic, not the property itself |
| `[NotifyCanExecuteChangedFor]` | `CanExecuteChanged` fires |
| `[NotifyPropertyChangedFor]` | Dependent property name raised |
| `[RelayCommand(CanExecute = ...)]` | `CanExecute` truth table |
| `IAsyncRelayCommand.IsRunning` | True while running, false after |
| `AllowConcurrentExecutions` | Double-click behaviour |
| `IncludeCancelCommand` / `Cancel()` | Work stops, state is clean |
| `ObservableValidator` + `[NotifyDataErrorInfo]` | `HasErrors`, `GetErrors` |
| `ObservableRecipient.IsActive` | Registers and unregisters messages |

## FAQ

**Do I need a WPF or WinUI test host to test view models?** No. Put them in a `net10.0` library with no UI references and test them with plain xUnit; only UI smoke tests need the real app ([[UI Automation for Desktop and Web]]).

**How do I test a debounce without `Thread.Sleep`?** Inject `TimeProvider`, use `Task.Delay(delay, time, ct)`, advance a `FakeTimeProvider` in the test and await the exposed task — as in the worked example.

**What happens when an async command is cancelled?** With 8.4.2, `ExecuteAsync` throws `OperationCanceledException` and `IsRunning` goes back to false (ran 2026-11-28). Decide whether your view model swallows it and test that choice.

**Does `[NotifyDataErrorInfo]` work on partial properties?** Yes, in 8.4.2 (ran 2026-11-28).

**Should I mock the messenger?** No. Give each test a new `WeakReferenceMessenger` and register real handlers; it's fast and catches registration bugs.

**How many tests per view model?** One `CanExecute` theory and one `CanExecuteChanged` fact per command, one per effect and error path, plus async/cancel cases for long commands. Usually 8–20.

**Can I test the dispatcher code?** Test against `ImmediateDispatcher` or `QueuedDispatcher`; one UI smoke test proves the real dispatcher is wired.

**Is there a newer CommunityToolkit.Mvvm than 8.4.2?** Not on NuGet's stable feed as of 2026-11-28 (a floating `*` restore gave 8.4.2).

**Should AI write my view-model tests?** It's good at the truth-table tests; check it added the `CanExecuteChanged` and error-path tests, and that it didn't test generated code ([[Reviewing AI-Generated Code Checklist]]).

**What's the React equivalent of testing a view model?** Put the screen logic in a custom hook and test it with `renderHook` and fake timers (worked example, ran 2026-12-01 with React 19.3.1).

**Why does my cancelled search still overwrite results?** The client resolved after cancellation. Guard with a request ID or version check, and keep the test that proves it.

## Unverified / changes fast

- Language-version requirements for partial-property generators (worked with `LangVersion` latest on SDK 10.0.404, 2026-11-28; older SDKs unverified).
- `ExecuteAsync` behaviour on cancellation and `[NotifyDataErrorInfo]` on partial properties in 8.4.x (both confirmed for 8.4.2 on 2026-11-28; recheck on upgrade).
- Whether a CommunityToolkit.Mvvm 8.5/9.0 has shipped after 8.4.2 (not checked 2026-11-27; a floating restore on 2026-11-28 still gave 8.4.2).

- React 19.3.1, @testing-library/react 16.3.3 and jsdom 31.0.1 were the versions npm installed on 2026-12-01.

## Real-world references

- [[Template - WPF Tray Utility]] — the tray-app shell the profile-switcher view model sits in.
- [[Template - WinUI 3 App]] — the same view-model test layout for WinUI 3.
- [[Cookbook - WPF and WinUI UI Recipes]] — UI recipes whose view models these tests cover.
- [[Errors and Fixes - WPF and WinUI]] — binding and dispatcher errors you see once the view model is wired into XAML.
- [[Reference Repos - Windows Desktop Apps]] — open-source WPF/WinUI apps with view-model test suites.
- CommunityToolkit.Mvvm docs — https://learn.microsoft.com/dotnet/communitytoolkit/mvvm/
- `FakeTimeProvider` API — https://learn.microsoft.com/dotnet/api/microsoft.extensions.time.testing.faketimeprovider

## Sources

- Local run 2026-11-28 (.NET SDK 10.0.404): worked-example tests, 6/6 passed; CommunityToolkit.Mvvm floating restore resolved 8.4.2.
- https://nuget.org/packages/CommunityToolkit.Mvvm/absoluteLatest — 8.4.2 seen
- https://learn.microsoft.com/dotnet/communitytoolkit/mvvm/generators/relaycommand — RelayCommand options (concurrency, cancel, exceptions)
- https://learn.microsoft.com/dotnet/communitytoolkit/mvvm/generators/overview
- https://www.infoq.com/news/2024/12/dotnet-community-toolkit-84 — 8.4 partial properties and analyzers
- https://learn.microsoft.com/en-us/dotnet/architecture/maui/mvvm-community-toolkit-features
- https://docs.avaloniaui.net/docs/how-to/mvvm-how-to
- https://awesome-copilot.github.com/instruction/mvvm-toolkit/

- React hook example — run locally with Vitest 5.1.2, React 19.3.1, @testing-library/react 16.3.3, jsdom 31.0.1 on Node 26.13.1, 2026-12-01
- https://testing-library.com/docs/react-testing-library/api#renderhook — `renderHook` (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[MVVM and Dependency Injection]]
- [[Test Doubles Mocking and OS Seams]] · [[Unit Testing in .NET]] · [[Snapshot Testing with Verify]]
- [[UI Automation for Desktop and Web]] · [[Concurrency Models - .NET, TypeScript, Python and Luau]]

- [[Cookbook - React and Frontend Recipes]] · [[Template - Expo Mobile App]] · [[Testing Mobile Companion Apps]]
