---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, avalonia, dotnet, csharp, desktop, cross-platform, mvvm, xunit]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete, build-checked cross-platform desktop app on Avalonia 12.2.1 and .NET 10: central package management, a pure Core library with atomic JSON storage, CommunityToolkit.Mvvm 8.4 view models with partial properties, compiled bindings, DI, Fluent theme, headless UI tests that type and press keys, single-file publish for Windows/macOS/Linux, CLAUDE.md and the Avalonia 12 + xUnit gotchas found while building."
use-when: ["starting a C# desktop app that must run on Windows, macOS and Linux", "an AI needs the exact Avalonia 12 project layout before adding features", "writing UI tests for an Avalonia app that run in CI without a display", "choosing between Avalonia, WPF, WinUI, Tauri and Electron for a .NET team", "publishing an Avalonia app as a self-contained executable"]
stack: [csharp, dotnet, avalonia, communitytoolkit-mvvm, xunit, microsoft-extensions-dependencyinjection]
level: intermediate
---

# Template - Avalonia App

> [!summary] TL;DR
> - **Versions (NuGet, 2026-12-01):** `Avalonia`, `Avalonia.Desktop`, `Avalonia.Themes.Fluent`, `Avalonia.Fonts.Inter`, `Avalonia.Headless.XUnit` all **12.2.1**; `CommunityToolkit.Mvvm` **8.4.2**; `Microsoft.Extensions.DependencyInjection` **10.0.0**; `xunit.v3` **3.2.2** (not 4.x, see below). .NET SDK 10.0.404, `net10.0`.
> - **Build check (2026-12-01, Windows 11):** Debug and Release builds with **0 warnings** (warnings are errors in Release), `dotnet test` **6 passed** under Microsoft.Testing.Platform — including a **headless UI test** that types into the TextBox, checks the command enables, presses Enter and asserts the habit was saved. `dotnet publish -r win-x64 --self-contained -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true` produced a **~104 MB** single exe. The window was **not opened on a desktop** and macOS/Linux builds were not run.
> - **Gotchas found:** (1) `Avalonia.Headless.XUnit` 12.2.1 is built against xUnit v3 **3.2.x**; with `xunit.v3` **4.0.3** test discovery fails with `MissingMethodException ... TestIntrospectionHelper.GetTestCaseDetails` — pin `xunit.v3` 3.2.2 in UI-test projects. (2) `TextBox.Watermark` is obsolete in Avalonia 12 (AVLN5001): use **`PlaceholderText`**. (3) `Avalonia.Diagnostics` stops at 11.3.x; Avalonia 12's dev tools ship as `AvaloniaUI.DiagnosticsSupport` (2.2.3) — not wired up here (**unverified** setup).
> - **Fixed rules:** Core library has no Avalonia reference; view models have no `Avalonia.*` types; compiled bindings everywhere (`x:DataType`); file writes are atomic; `TimeProvider` injected so dates are testable.
> - Related: [[Cross-Platform Desktop Frameworks Compared]], [[Template - .NET Solution Conventions]] (full repo conventions), [[Template - WinUI 3 App]] and [[Template - WPF Tray Utility]] (Windows-only), [[Template - Tauri 2 Desktop App]] (web UI).

## Use this note when
- You want one C# codebase for a desktop app on Windows, macOS and Linux.
- You know WPF and want the closest cross-platform equivalent.
- An AI is about to "build an Avalonia app": give it this tree, the CLAUDE.md and the rules so it doesn't mix WPF APIs, reflection bindings or Avalonia 11 snippets into a 12 project.
- Read instead: Windows-only with the native Windows 11 look → [[Template - WinUI 3 App]]; tray utility on Windows → [[Template - WPF Tray Utility]]; web-tech UI → [[Template - Tauri 2 Desktop App]] or [[Template - Electron App]]; picking a framework → [[Cross-Platform Desktop Frameworks Compared]] and [[Windows Desktop Stack Picks]].

## Decision guide

| If… | Then |
|---|---|
| Must run on Windows + macOS + Linux, team knows C#/XAML | **Avalonia** (this template) |
| Windows only, want Mica, WinUI controls, Store packaging | [[Template - WinUI 3 App]] |
| Windows only, mature tooling, tray utility | [[Template - WPF Tray Utility]] |
| Team is web-first, small binary matters | [[Template - Tauri 2 Desktop App]] |
| Needs heavy web content or Chromium features | [[Template - Electron App]] |
| Also mobile (iOS/Android) from the same code | Avalonia supports mobile targets, or .NET MAUI; evaluate separately (not covered here) |
| Existing WPF app to port | Avalonia's XAML is close to WPF but not identical (styles, triggers, bindings); budget a real port, not a recompile |

### Avalonia vs WPF: what changes

| WPF habit | Avalonia equivalent |
|---|---|
| `.xaml` | `.axaml` (with `AvaloniaResource` items) |
| `DependencyProperty` | `StyledProperty` / `DirectProperty` (`AvaloniaProperty.Register`) |
| Triggers / DataTriggers | Styles with selectors and pseudo-classes (`:pointerover`, `.classname`), or bindings |
| `Visibility="Collapsed"` | `IsVisible="False"` |
| `{Binding ElementName=x}` | `{Binding #x.Property}` |
| `RelativeSource AncestorType` | `{Binding $parent[Window].DataContext}` or a named element |
| Reflection bindings by default | Compiled bindings with `x:DataType` (on by default in this template) |
| `Dispatcher.Invoke` | `Dispatcher.UIThread.Post` / `InvokeAsync` |
| `MessageBox.Show` | No built-in; use a dialog window, a flyout, or a community package |
| `Watermark` (custom) | `PlaceholderText` (Avalonia 12) |

## File tree

Build-checked on 2026-12-01.

```text
HabitTracker/
├── HabitTracker.slnx
├── global.json
├── Directory.Build.props
├── Directory.Packages.props
├── CLAUDE.md                                  # agent rules (below)
├── .github/workflows/ci.yml                   # not run
├── src/
│   ├── HabitTracker.Core/                     # pure logic + storage, no UI references
│   │   ├── HabitTracker.Core.csproj
│   │   ├── Habit.cs
│   │   └── HabitStore.cs
│   └── HabitTracker.App/                      # Avalonia UI
│       ├── HabitTracker.App.csproj
│       ├── app.manifest
│       ├── Program.cs
│       ├── App.axaml / App.axaml.cs
│       ├── ViewModels/MainWindowViewModel.cs, HabitItemViewModel.cs
│       ├── Views/MainWindow.axaml / .axaml.cs
│       └── Assets/                            # icons (add your own)
└── tests/
    └── HabitTracker.Tests/
        ├── HabitTracker.Tests.csproj
        ├── HabitTests.cs                      # Core + storage
        ├── TestAppBuilder.cs                  # headless Avalonia app
        └── MainWindowTests.cs                 # UI test
```

Example app: **Habit Tracker** — add habits, tick them off for today, see streaks; data in a JSON file under the user's local app-data folder.

## Create, build, test, publish

Ran on 2026-12-01 (.NET SDK 10.0.404), except the macOS/Linux publishes and the CI file.

```bash
mkdir HabitTracker && cd HabitTracker
# write global.json, Directory.Build.props, Directory.Packages.props (below)
dotnet new sln --format slnx -n HabitTracker
# create the three projects from the files below, then:
dotnet sln add src/HabitTracker.Core/HabitTracker.Core.csproj
dotnet sln add src/HabitTracker.App/HabitTracker.App.csproj
dotnet sln add tests/HabitTracker.Tests/HabitTracker.Tests.csproj
dotnet build                                   # 0 warnings
dotnet build -c Release                        # 0 warnings (warnings are errors here)
dotnet test --solution HabitTracker.slnx       # 6 passed (MTP mode via global.json)
dotnet run --project src/HabitTracker.App      # opens the window (not run in the build check)

# Single-file, self-contained (Windows x64)
dotnet publish src/HabitTracker.App -c Release -r win-x64 --self-contained \
  -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=none -o out/win-x64
# macOS / Linux (not run): -r osx-arm64 / -r osx-x64 / -r linux-x64
```

The Avalonia project templates (`dotnet new install Avalonia.Templates` then `dotnet new avalonia.mvvm`) produce a similar app; this template was written by hand so every file is accounted for and tested.

## Files

### global.json

```json
{
  "sdk": {
    "version": "10.0.100",
    "rollForward": "latestFeature",
    "allowPrerelease": false
  },
  "test": {
    "runner": "Microsoft.Testing.Platform"
  }
}
```

Same as [[Template - .NET Solution Conventions]]: any 10.0.x SDK ≥ 10.0.100, and `dotnet test` in Microsoft.Testing.Platform mode (so the command is `dotnet test --solution X.slnx`).

### Directory.Build.props

Build-checked on 2026-12-01. A trimmed version of the conventions note's file; use the full one in real repos.

```xml
<Project>
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <LangVersion>latest</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);CS1591</NoWarn>
    <Version>0.1.0</Version>
    <Company>YourCompany</Company>
  </PropertyGroup>
  <PropertyGroup Condition="'$(CI)' == 'true' or '$(Configuration)' == 'Release'">
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  </PropertyGroup>
  <PropertyGroup>
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>
    <RestorePackagesWithLockFile>true</RestorePackagesWithLockFile>
    <RestoreLockedMode Condition="'$(CI)' == 'true'">true</RestoreLockedMode>
  </PropertyGroup>
</Project>
```

Plain `net10.0` (not `net10.0-windows`) is what makes the app cross-platform. Don't add `UseWPF` or Windows-only APIs to the App project; put OS-specific code behind interfaces with `OperatingSystem.IsWindows()` checks.

### Directory.Packages.props

Build-checked on 2026-12-01.

```xml
<Project>
  <PropertyGroup>
    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>
    <AvaloniaVersion>12.2.1</AvaloniaVersion>
  </PropertyGroup>
  <ItemGroup>
    <PackageVersion Include="Avalonia" Version="$(AvaloniaVersion)" />
    <PackageVersion Include="Avalonia.Desktop" Version="$(AvaloniaVersion)" />
    <PackageVersion Include="Avalonia.Themes.Fluent" Version="$(AvaloniaVersion)" />
    <PackageVersion Include="Avalonia.Fonts.Inter" Version="$(AvaloniaVersion)" />
    <PackageVersion Include="Avalonia.Headless.XUnit" Version="$(AvaloniaVersion)" />
    <PackageVersion Include="CommunityToolkit.Mvvm" Version="8.4.2" />
    <PackageVersion Include="Microsoft.Extensions.DependencyInjection" Version="10.0.0" />
    <!-- 3.2.2, not 4.x: Avalonia.Headless.XUnit 12.2.1 is compiled against xUnit v3 3.2.x -->
    <PackageVersion Include="xunit.v3" Version="3.2.2" />
  </ItemGroup>
</Project>
```

All Avalonia packages must share one version (the `$(AvaloniaVersion)` property enforces it). If a repo also has non-UI test projects on `xunit.v3` 4.x, keep the UI test project on 3.2.2 with a `VersionOverride` and recheck when Avalonia ships a headless package built for xUnit v3 4.

### src/HabitTracker.Core/HabitTracker.Core.csproj

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <IsAotCompatible>true</IsAotCompatible>
  </PropertyGroup>
  <ItemGroup>
    <InternalsVisibleTo Include="HabitTracker.Tests" />
  </ItemGroup>
</Project>
```

### src/HabitTracker.Core/Habit.cs

```csharp
namespace HabitTracker.Core;

/// <summary>A habit and the local dates it was done. Immutable: changes return a new instance.</summary>
public sealed record Habit(Guid Id, string Name, IReadOnlySet<DateOnly> DoneOn)
{
    public static Habit Create(string name)
    {
        var trimmed = name.Trim();
        if (trimmed.Length is 0 or > 60)
        {
            throw new ArgumentException("Name must be 1-60 characters.", nameof(name));
        }

        return new Habit(Guid.NewGuid(), trimmed, new HashSet<DateOnly>());
    }

    public bool IsDoneOn(DateOnly day) => DoneOn.Contains(day);

    public Habit Toggle(DateOnly day)
    {
        var next = new HashSet<DateOnly>(DoneOn);
        if (!next.Remove(day))
        {
            next.Add(day);
        }

        return this with { DoneOn = next };
    }

    /// <summary>Consecutive days done, counting back from <paramref name="today"/> (or yesterday if today isn't done yet).</summary>
    public int CurrentStreak(DateOnly today)
    {
        var day = IsDoneOn(today) ? today : today.AddDays(-1);
        var streak = 0;
        while (DoneOn.Contains(day))
        {
            streak++;
            day = day.AddDays(-1);
        }

        return streak;
    }
}
```

`DateOnly` for "which day" (no time-zone shifts when stored), computed from the user's **local** clock in the view model. See [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]].

### src/HabitTracker.Core/HabitStore.cs

```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

namespace HabitTracker.Core;

public interface IHabitStore
{
    Task<IReadOnlyList<Habit>> LoadAsync(CancellationToken ct = default);
    Task SaveAsync(IReadOnlyList<Habit> habits, CancellationToken ct = default);
}

/// <summary>JSON file store with atomic replace, so a crash mid-save never corrupts the data.</summary>
public sealed class JsonHabitStore(string filePath) : IHabitStore
{
    private const int SchemaVersion = 1;

    public static string DefaultPath() =>
        Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "HabitTracker",
            "habits.json");

    public async Task<IReadOnlyList<Habit>> LoadAsync(CancellationToken ct = default)
    {
        if (!File.Exists(filePath))
        {
            return [];
        }

        await using var stream = File.OpenRead(filePath);
        var doc = await JsonSerializer.DeserializeAsync(stream, StoreJson.Default.HabitFile, ct).ConfigureAwait(false);
        if (doc is null || doc.Version > SchemaVersion)
        {
            throw new InvalidDataException($"Unsupported habits file version {doc?.Version}.");
        }

        return [.. doc.Habits.Select(h => new Habit(h.Id, h.Name, h.DoneOn.ToHashSet()))];
    }

    public async Task SaveAsync(IReadOnlyList<Habit> habits, CancellationToken ct = default)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(filePath)!);
        var doc = new HabitFile(
            SchemaVersion,
            [.. habits.Select(h => new HabitDto(h.Id, h.Name, [.. h.DoneOn.Order()]))]);
        var temp = filePath + ".tmp";
        await using (var stream = File.Create(temp))
        {
            await JsonSerializer.SerializeAsync(stream, doc, StoreJson.Default.HabitFile, ct).ConfigureAwait(false);
        }

        File.Move(temp, filePath, overwrite: true);
    }
}

internal sealed record HabitFile(int Version, List<HabitDto> Habits);

internal sealed record HabitDto(Guid Id, string Name, List<DateOnly> DoneOn);

[JsonSourceGenerationOptions(WriteIndented = true, PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(HabitFile))]
internal sealed partial class StoreJson : JsonSerializerContext;
```

`LocalApplicationData` maps to `%LOCALAPPDATA%` on Windows, `~/Library/Application Support` on macOS and `~/.local/share` on Linux (per .NET's mapping; **unverified** for every .NET 10 distro). The source-generated JSON context keeps the store trim/AOT-friendly; the `Version` field allows migrations ([[Data Formats and Serialisation Cheat Sheet]]).

### src/HabitTracker.App/HabitTracker.App.csproj

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <AssemblyName>HabitTracker</AssemblyName>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <AvaloniaUseCompiledBindingsByDefault>true</AvaloniaUseCompiledBindingsByDefault>
    <BuiltInComInteropSupport>false</BuiltInComInteropSupport>
  </PropertyGroup>
  <ItemGroup>
    <AvaloniaResource Include="Assets\**" />
  </ItemGroup>
  <ItemGroup>
    <PackageReference Include="Avalonia" />
    <PackageReference Include="Avalonia.Desktop" />
    <PackageReference Include="Avalonia.Themes.Fluent" />
    <PackageReference Include="Avalonia.Fonts.Inter" />
    <PackageReference Include="CommunityToolkit.Mvvm" />
    <PackageReference Include="Microsoft.Extensions.DependencyInjection" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\HabitTracker.Core\HabitTracker.Core.csproj" />
  </ItemGroup>
  <ItemGroup>
    <InternalsVisibleTo Include="HabitTracker.Tests" />
  </ItemGroup>
</Project>
```

`WinExe` hides the console window on Windows and is ignored elsewhere. `AvaloniaUseCompiledBindingsByDefault` makes every `{Binding}` compiled (needs `x:DataType`), which catches typos at build time and is required for trimming/AOT.

### src/HabitTracker.App/app.manifest

```xml
<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.0.0.0" name="HabitTracker.Desktop"/>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <!-- Windows 10 and 11 -->
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}" />
    </application>
  </compatibility>
</assembly>
```

### src/HabitTracker.App/Program.cs

```csharp
using Avalonia;

namespace HabitTracker.App;

internal static class Program
{
    // Don't use Avalonia, third-party APIs or SynchronizationContext before AppMain is called.
    [STAThread]
    public static void Main(string[] args) =>
        BuildAvaloniaApp().StartWithClassicDesktopLifetime(args);

    // Also used by the visual designer and by headless tests.
    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<App>()
            .UsePlatformDetect()
            .WithInterFont()
            .LogToTrace();
}
```

### src/HabitTracker.App/App.axaml and App.axaml.cs

```xml
<Application xmlns="https://github.com/avaloniaui"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             x:Class="HabitTracker.App.App"
             RequestedThemeVariant="Default">
  <Application.Styles>
    <FluentTheme />
  </Application.Styles>
</Application>
```

```csharp
using Avalonia;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.Markup.Xaml;
using HabitTracker.App.ViewModels;
using HabitTracker.App.Views;
using HabitTracker.Core;
using Microsoft.Extensions.DependencyInjection;

namespace HabitTracker.App;

public partial class App : Application
{
    public IServiceProvider Services { get; private set; } = default!;

    public override void Initialize() => AvaloniaXamlLoader.Load(this);

    public override void OnFrameworkInitializationCompleted()
    {
        Services = ConfigureServices(new ServiceCollection()).BuildServiceProvider();

        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            var vm = Services.GetRequiredService<MainWindowViewModel>();
            desktop.MainWindow = new MainWindow { DataContext = vm };
            _ = vm.LoadAsync();
        }

        base.OnFrameworkInitializationCompleted();
    }

    internal static IServiceCollection ConfigureServices(IServiceCollection services) =>
        services
            .AddSingleton<IHabitStore>(_ => new JsonHabitStore(JsonHabitStore.DefaultPath()))
            .AddSingleton(TimeProvider.System)
            .AddTransient<MainWindowViewModel>();
}
```

`RequestedThemeVariant="Default"` follows the OS light/dark setting. In headless tests the lifetime isn't a classic desktop, so no window is created from `App`; tests create the window themselves.

### src/HabitTracker.App/ViewModels/HabitItemViewModel.cs

```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using HabitTracker.Core;

namespace HabitTracker.App.ViewModels;

public sealed partial class HabitItemViewModel(Habit habit, DateOnly today) : ObservableObject
{
    [ObservableProperty]
    public partial Habit Habit { get; set; } = habit;

    public string Name => Habit.Name;

    public bool DoneToday => Habit.IsDoneOn(today);

    public string StreakText => Habit.CurrentStreak(today) switch
    {
        0 => "No streak yet",
        1 => "1 day",
        var n => $"{n} days",
    };

    partial void OnHabitChanged(Habit value)
    {
        OnPropertyChanged(nameof(DoneToday));
        OnPropertyChanged(nameof(StreakText));
    }
}
```

CommunityToolkit.Mvvm 8.4 supports **partial properties** (`[ObservableProperty] public partial T X { get; set; }`) on C# 14 — preferred over the older private-field form, and trim/AOT-safe.

### src/HabitTracker.App/ViewModels/MainWindowViewModel.cs

```csharp
using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using HabitTracker.Core;

namespace HabitTracker.App.ViewModels;

public sealed partial class MainWindowViewModel(IHabitStore store, TimeProvider clock) : ObservableObject
{
    public ObservableCollection<HabitItemViewModel> Habits { get; } = [];

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(AddCommand))]
    public partial string NewName { get; set; } = "";

    [ObservableProperty]
    public partial string? Error { get; set; }

    private DateOnly Today => DateOnly.FromDateTime(clock.GetLocalNow().DateTime);

    public async Task LoadAsync()
    {
        try
        {
            Habits.Clear();
            foreach (var h in await store.LoadAsync())
            {
                Habits.Add(new HabitItemViewModel(h, Today));
            }
        }
        catch (Exception ex) when (ex is IOException or InvalidDataException or System.Text.Json.JsonException)
        {
            Error = $"Couldn't load habits: {ex.Message}";
        }
    }

    private bool CanAdd() => NewName.Trim().Length is > 0 and <= 60;

    [RelayCommand(CanExecute = nameof(CanAdd))]
    private async Task AddAsync()
    {
        Habits.Add(new HabitItemViewModel(Habit.Create(NewName), Today));
        NewName = "";
        await SaveAsync();
    }

    [RelayCommand]
    private async Task ToggleAsync(HabitItemViewModel item)
    {
        item.Habit = item.Habit.Toggle(Today);
        await SaveAsync();
    }

    [RelayCommand]
    private async Task RemoveAsync(HabitItemViewModel item)
    {
        Habits.Remove(item);
        await SaveAsync();
    }

    private async Task SaveAsync()
    {
        try
        {
            await store.SaveAsync([.. Habits.Select(h => h.Habit)]);
            Error = null;
        }
        catch (IOException ex)
        {
            Error = $"Couldn't save: {ex.Message}";
        }
    }
}
```

The view model references no Avalonia type, so it's testable with plain xUnit and reusable if the UI framework changes. `[RelayCommand]` on `AddAsync` generates `AddCommand` (the `Async` suffix is dropped).

### src/HabitTracker.App/Views/MainWindow.axaml

```xml
<Window xmlns="https://github.com/avaloniaui"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        xmlns:vm="using:HabitTracker.App.ViewModels"
        x:Class="HabitTracker.App.Views.MainWindow"
        x:DataType="vm:MainWindowViewModel"
        x:Name="Root"
        Title="Habit Tracker"
        Width="420" Height="560" MinWidth="320" MinHeight="400">
  <DockPanel Margin="16">
    <TextBlock DockPanel.Dock="Top" Text="Today" FontSize="24" FontWeight="SemiBold" Margin="0,0,0,12" />

    <Grid DockPanel.Dock="Top" ColumnDefinitions="*,Auto" Margin="0,0,0,8">
      <TextBox x:Name="NewHabitBox" Text="{Binding NewName}" PlaceholderText="New habit, e.g. Read 20 pages" MaxLength="60" />
      <Button x:Name="AddButton" Grid.Column="1" Content="Add" Margin="8,0,0,0"
              Command="{Binding AddCommand}" IsDefault="True" />
    </Grid>

    <TextBlock DockPanel.Dock="Top" Text="{Binding Error}" Foreground="{DynamicResource SystemFillColorCriticalBrush}"
               IsVisible="{Binding Error, Converter={x:Static ObjectConverters.IsNotNull}}" TextWrapping="Wrap" />

    <Panel>
      <TextBlock Text="No habits yet. Add one above." Opacity="0.6" HorizontalAlignment="Center" VerticalAlignment="Center"
                 IsVisible="{Binding !Habits.Count}" />
      <ListBox x:Name="HabitList" ItemsSource="{Binding Habits}">
        <ListBox.ItemTemplate>
          <DataTemplate x:DataType="vm:HabitItemViewModel">
            <Grid ColumnDefinitions="Auto,*,Auto">
              <CheckBox IsChecked="{Binding DoneToday, Mode=OneWay}"
                        Command="{Binding #Root.((vm:MainWindowViewModel)DataContext).ToggleCommand}"
                        CommandParameter="{Binding}"
                        AutomationProperties.Name="{Binding Name}" />
              <StackPanel Grid.Column="1" Margin="8,0" VerticalAlignment="Center">
                <TextBlock Text="{Binding Name}" FontWeight="SemiBold" />
                <TextBlock Text="{Binding StreakText}" Opacity="0.7" FontSize="12" />
              </StackPanel>
              <Button Grid.Column="2" Content="Remove" Classes="subtle"
                      Command="{Binding #Root.((vm:MainWindowViewModel)DataContext).RemoveCommand}"
                      CommandParameter="{Binding}" />
            </Grid>
          </DataTemplate>
        </ListBox.ItemTemplate>
      </ListBox>
    </Panel>
  </DockPanel>
</Window>
```

Binding notes (all compiled and exercised by the headless test where reachable):
- `{Binding #Root.((vm:MainWindowViewModel)DataContext).ToggleCommand}` reaches the window's view model from inside an item template — the compiled-binding way to do WPF's `RelativeSource AncestorType`.
- `{Binding !Habits.Count}` negates (0 → true) to show the empty state.
- `ObjectConverters.IsNotNull` is built in.
- `AutomationProperties.Name` gives screen readers a label for the checkbox ([[Accessibility for Desktop Apps]]).

### src/HabitTracker.App/Views/MainWindow.axaml.cs

```csharp
using Avalonia.Controls;

namespace HabitTracker.App.Views;

public partial class MainWindow : Window
{
    public MainWindow() => InitializeComponent();
}
```

### tests/HabitTracker.Tests/HabitTracker.Tests.csproj

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <IsPackable>false</IsPackable>
    <IsTestProject>true</IsTestProject>
    <NoWarn>$(NoWarn);CA1707;CA1515;CA2007</NoWarn>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="xunit.v3" />
    <PackageReference Include="Avalonia.Headless.XUnit" />
    <Using Include="Xunit" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\HabitTracker.App\HabitTracker.App.csproj" />
  </ItemGroup>
</Project>
```

### tests/HabitTracker.Tests/HabitTests.cs

Ran on 2026-12-01 (5 of the 6 tests).

```csharp
using HabitTracker.Core;

namespace HabitTracker.Tests;

public class HabitTests
{
    private static readonly DateOnly Today = new(2026, 12, 1);

    [Fact]
    public void Streak_counts_back_from_yesterday_when_today_not_done()
    {
        var h = Habit.Create("Read")
            .Toggle(Today.AddDays(-1))
            .Toggle(Today.AddDays(-2))
            .Toggle(Today.AddDays(-4));
        Assert.Equal(2, h.CurrentStreak(Today));
        Assert.Equal(3, h.Toggle(Today).CurrentStreak(Today));
    }

    [Fact]
    public void Toggle_twice_undoes()
    {
        var h = Habit.Create("Walk");
        Assert.False(h.Toggle(Today).Toggle(Today).IsDoneOn(Today));
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_rejects_blank_names(string name) =>
        Assert.Throws<ArgumentException>(() => Habit.Create(name));

    [Fact]
    public async Task Store_round_trips_and_writes_atomically()
    {
        var dir = Directory.CreateTempSubdirectory();
        try
        {
            var path = Path.Combine(dir.FullName, "habits.json");
            var store = new JsonHabitStore(path);
            var ct = TestContext.Current.CancellationToken;
            await store.SaveAsync([Habit.Create("Stretch").Toggle(Today)], ct);
            var loaded = await store.LoadAsync(ct);
            Assert.Single(loaded);
            Assert.True(loaded[0].IsDoneOn(Today));
            Assert.False(File.Exists(path + ".tmp"));
        }
        finally
        {
            dir.Delete(recursive: true);
        }
    }
}
```

### tests/HabitTracker.Tests/TestAppBuilder.cs

```csharp
using Avalonia;
using Avalonia.Headless;

[assembly: AvaloniaTestApplication(typeof(HabitTracker.Tests.TestAppBuilder))]

namespace HabitTracker.Tests;

public static class TestAppBuilder
{
    // Same App as production, but on the headless platform (no window server needed, works in CI).
    public static AppBuilder BuildAvaloniaApp() =>
        AppBuilder.Configure<HabitTracker.App.App>().UseHeadless(new AvaloniaHeadlessPlatformOptions());
}
```

### tests/HabitTracker.Tests/MainWindowTests.cs

Ran on 2026-12-01: passed (with `xunit.v3` 3.2.2; failed discovery with 4.0.3).

```csharp
using Avalonia.Controls;
using Avalonia.Headless;
using Avalonia.Headless.XUnit;
using Avalonia.Input;
using HabitTracker.App.ViewModels;
using HabitTracker.App.Views;
using HabitTracker.Core;

namespace HabitTracker.Tests;

public class MainWindowTests
{
    private sealed class MemoryStore : IHabitStore
    {
        public List<Habit> Saved { get; } = [];

        public Task<IReadOnlyList<Habit>> LoadAsync(CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<Habit>>(Saved.ToList());

        public Task SaveAsync(IReadOnlyList<Habit> habits, CancellationToken ct = default)
        {
            Saved.Clear();
            Saved.AddRange(habits);
            return Task.CompletedTask;
        }
    }

    [AvaloniaFact]
    public void Typing_a_name_and_pressing_Add_creates_and_saves_a_habit()
    {
        var store = new MemoryStore();
        var vm = new MainWindowViewModel(store, TimeProvider.System);
        var window = new MainWindow { DataContext = vm };
        window.Show();

        var box = window.FindControl<TextBox>("NewHabitBox")!;
        var add = window.FindControl<Button>("AddButton")!;
        Assert.False(add.IsEffectivelyEnabled); // empty name: command disabled

        box.Focus();
        window.KeyTextInput("Drink water");
        Assert.True(add.IsEffectivelyEnabled);

        window.KeyPressQwerty(PhysicalKey.Enter, RawInputModifiers.None); // IsDefault button
        Assert.Single(vm.Habits);
        Assert.Equal("Drink water", store.Saved.Single().Name);
        Assert.Equal("", box.Text);
    }
}
```

This one test proves a lot: the XAML loads, compiled bindings resolve, the TextBox → `NewName` → `CanExecute` chain works, `IsDefault` routes Enter to the command, and the save path runs. Headless tests also support rendering frames to bitmaps for screenshot tests (`CaptureRenderedFrame`, needs Skia in headless options; **not run** here).

### CLAUDE.md

Not run — check before use. Adapt from [[CLAUDE.md and AGENTS.md Templates per Project Type]].

```markdown
# HabitTracker — Avalonia 12 desktop app (.NET 10)

## Commands
- Build: `dotnet build` (Release: `dotnet build -c Release`, warnings are errors)
- Test: `dotnet test --solution HabitTracker.slnx`
- Run: `dotnet run --project src/HabitTracker.App`
- Publish: `dotnet publish src/HabitTracker.App -c Release -r <rid> --self-contained -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true`

## Rules
- Avalonia 12 only. Do not paste WPF or Avalonia 11 APIs (e.g. Watermark -> PlaceholderText, Visibility -> IsVisible).
- Package versions only in Directory.Packages.props; all Avalonia packages share $(AvaloniaVersion).
- HabitTracker.Core has no UI references. ViewModels use no Avalonia types.
- Every view and DataTemplate sets x:DataType; bindings are compiled. No ReflectionBinding.
- CommunityToolkit.Mvvm partial properties ([ObservableProperty] public partial T X { get; set; }) and [RelayCommand].
- File writes are atomic (temp file + File.Move overwrite). Dates via injected TimeProvider.
- UI tests use Avalonia.Headless.XUnit with xunit.v3 3.2.x (4.x breaks discovery until Avalonia updates).
- No Windows-only APIs in shared code; guard with OperatingSystem.IsWindows() behind an interface.
```

### .github/workflows/ci.yml

Not run — check before use.

```yaml
name: ci
on: [push, pull_request]
permissions:
  contents: read
jobs:
  build:
    strategy:
      matrix:
        os: [windows-latest, macos-latest, ubuntu-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v5
        with:
          global-json-file: global.json
      - run: dotnet restore --locked-mode
      - run: dotnet build -c Release --no-restore
      - run: dotnet test --solution HabitTracker.slnx -c Release --no-build
```

Headless tests need no display server, so they run on Linux runners without `xvfb`.

## Shipping per platform

| Platform | Publish | Package | Notes |
|---|---|---|---|
| Windows | `-r win-x64` (and `win-arm64`) single-file | Installer (Inno Setup, WiX), MSIX, winget | Sign it ([[Code Signing and SmartScreen]]); updates via Velopack ([[Auto-Update Options]]) |
| macOS | `-r osx-arm64` and `osx-x64` | `.app` bundle with `Info.plist`, signed + notarised `.dmg` | Needs an Apple Developer ID; see [[macOS and Linux Packaging Basics]] |
| Linux | `-r linux-x64` | AppImage, Flatpak, `.deb` | Test on Wayland and X11 |

Single-file sizes from the 2026-12-01 Windows publish: ~104 MB untrimmed with native libraries embedded. Without `IncludeNativeLibrariesForSelfExtract`, SkiaSharp/HarfBuzz/ANGLE DLLs sit next to the exe (plus large native `.pdb` files from the packages — delete them from the release folder or exclude them; exclusion setting **unverified**). Trimming (`PublishTrimmed`) and Native AOT (`PublishAot`) can shrink this a lot and Avalonia supports both with compiled bindings, but they weren't tested here: run the full UI test suite against the trimmed build before shipping.

## What great looks like
- [ ] Builds with 0 warnings in Release on Windows, macOS and Linux CI runners.
- [ ] Core and view-model logic covered by fast unit tests; at least one headless UI test per main screen.
- [ ] Every binding compiled (`x:DataType` everywhere; no runtime binding errors in the log).
- [ ] Follows OS light/dark; text readable in both; keyboard-only use works (Tab order, Enter, Escape).
- [ ] Screen readers announce controls (AutomationProperties on icon-only buttons and unlabeled inputs).
- [ ] Data saved atomically to the right per-OS folder; a corrupt file shows a recoverable error, not a crash.
- [ ] Startup under ~1 s on a mid-range laptop for a cold start of the published app (measure: [[Performance Budgets and Measurement Recipes]]).
- [ ] Signed, packaged builds for each target OS, installed and launched on a clean machine.
- [ ] Passed [[Premium UI Polish Pass - Checklist per Platform]] for desktop.

## Worked example 1: a cross-platform log viewer for game servers

**App:** a dev tool that tails server logs (Minecraft, Roblox-adjacent tooling, custom game servers), filters by level and search text, and highlights errors — needed on Windows desktops and Linux boxes.

1. Core: a `LogTailer` using `FileStream` with `FileShare.ReadWrite` and polling (cross-platform; `FileSystemWatcher` is unreliable on network shares), and a pure `LogParser` (regex per format) — both unit-tested with sample logs.
2. View model: `ObservableCollection` capped at 50,000 lines with batched adds on the UI thread (`Dispatcher.UIThread.Post` once per 100 ms, not per line).
3. View: a virtualised `ListBox` (default `VirtualizingStackPanel`) with a monospace font, level colours from styles (`Classes="error"`), and a search box with a 250 ms debounce ([[Large Lists, Virtualisation and Data Grids in Desktop Apps]]).
4. Headless test: load a 10,000-line sample, type "ERROR" in search, assert the filtered count.
5. **Done when:** a 200 MB log opens without freezing, filtering stays under 100 ms, and the app works identically on Windows and Ubuntu.

## Worked example 2: a companion settings app for a Discord bot or SaaS

**App:** a small desktop app that lets a community owner edit their Discord bot's settings offline and push them to the bot's HTTPS API ([[Template - Python FastAPI Service]] or [[Template - ASP.NET Core API]]).

1. Core: typed settings model with validation (shared DTOs if the backend is .NET), plus an `ISettingsClient` using `HttpClient` with timeouts and retries.
2. Auth: device-code or browser OAuth flow; the access token stored with the OS keychain via a cross-platform library (Windows Credential Manager, macOS Keychain, libsecret) — never in the JSON settings file ([[Local Data Storage and Encryption]]).
3. UI: a two-pane layout (sections list + form), unsaved-changes indicator, "Push to bot" button with a progress state and a clear error for 401/429/5xx.
4. Offline: edits saved locally (atomic JSON) and pushed later; conflict check with an ETag from the API.
5. **Done when:** editing works offline, pushing shows exactly what changed (a diff dialog), and a revoked token leads to a clean re-login prompt.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| WPF XAML pasted into `.axaml` (`Visibility`, `Triggers`, `RelativeSource AncestorType`) | Build errors or silent no-ops | `IsVisible`, styles/selectors, `#Name` / `$parent` bindings |
| Avalonia 11 snippets in a 12 project (`Watermark`, `Avalonia.Diagnostics` `AttachDevTools`) | Obsolete warnings (errors in Release) or missing packages | `PlaceholderText`; check the 12 dev-tools package |
| Reflection bindings without `x:DataType` | Typos found only at runtime; breaks trimming | Compiled bindings by default |
| `xunit.v3` 4.x with `Avalonia.Headless.XUnit` 12.2.1 | Test discovery `MissingMethodException` | `xunit.v3` 3.2.2 for UI tests |
| Mixed Avalonia package versions | Runtime type-load errors | One `$(AvaloniaVersion)` |
| `net10.0-windows` target in a cross-platform app | Won't build or run on macOS/Linux | `net10.0`, OS checks behind interfaces |
| Writing the data file in place | Crash mid-write corrupts it | Temp file + `File.Move(..., overwrite: true)` |
| Using `DateTime.Now` in view models | Untestable, DST bugs | Inject `TimeProvider`, use `DateOnly` for days |
| Updating `ObservableCollection` from a background thread | Cross-thread exceptions | `Dispatcher.UIThread.Post` / `InvokeAsync` |
| Single-file publish without `IncludeNativeLibrariesForSelfExtract` | "Single file" still ships loose native DLLs | Add the property (or ship the folder) |

## Pitfalls
- **Fonts:** without `WithInterFont()` (or your own font), Linux machines may fall back to an ugly default; embed the font you design with.
- **HiDPI and scaling** differ per OS; test at 100%, 150% and 200% scaling, and on a macOS Retina screen.
- **File dialogs** use `TopLevel.GetTopLevel(control).StorageProvider` (async, sandbox-friendly), not WPF's `OpenFileDialog`.
- **Clipboard** is reached through `TopLevel.Clipboard` and is async.
- **macOS menus:** the app menu lives in the global menu bar (`NativeMenu`); Windows-style in-window menus look out of place there.
- **Linux tray icons** depend on the desktop environment; don't make the tray the only way to reach the app.

## FAQ
**Is Avalonia free for commercial apps?** The core framework is MIT-licensed. Some extras (e.g. Avalonia's paid XPF for running WPF apps, and certain commercial tools) are separate products; check their licences ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] covers licence-checking habits).

**Visual designer?** The IDE previewers (Rider, VS, VS Code extension) use `BuildAvaloniaApp()`; keep it side-effect-free. Hot reload support varies by IDE.

**Can I share view models with a web or mobile front end?** Yes if they stay free of Avalonia types (as here). Avalonia also targets iOS/Android/browser; evaluate per platform before promising it.

**ReactiveUI or CommunityToolkit.Mvvm?** Either works with Avalonia. This template uses CommunityToolkit.Mvvm because it's source-generated, simple, and matches the vault's WPF/WinUI templates ([[MVVM and Dependency Injection]]).

## Unverified / changes fast
- Avalonia 12.x minor-release changes; the 12 developer-tools setup (`AvaloniaUI.DiagnosticsSupport` 2.2.3) — not wired up here.
- When `Avalonia.Headless.XUnit` moves to xUnit v3 4.x.
- Trimmed/AOT publish behaviour for this app; macOS and Linux publishes; per-OS `LocalApplicationData` paths.
- GitHub Action majors (`checkout@v7`, `setup-dotnet@v5`).

## Real-world references
- `AvaloniaUI/Avalonia` repo and its samples (ControlCatalog), and open-source Avalonia apps for real-world structure — see [[Reference Repos - Developer Tools, Editors and AI Apps]].
- Avalonia docs (porting from WPF, compiled bindings, headless testing) — see [[Official Documentation Directory]].
- Framework trade-offs: [[Cross-Platform Desktop Frameworks Compared]].

## Sources
- Build check 2026-12-01 (Windows 11, .NET SDK 10.0.404): restore from nuget.org, Debug + Release builds with 0 warnings, 6 tests passed under MTP, single-file publish sizes recorded; AVLN5001 `Watermark` warning and the xUnit 4 `MissingMethodException` reproduced and fixed.
- NuGet flat-container API on 2026-12-01: Avalonia 12.2.1 packages, `Avalonia.Diagnostics` latest 11.3.23, `AvaloniaUI.DiagnosticsSupport` 2.2.3, `CommunityToolkit.Mvvm` 8.4.2, `xunit.v3` 4.0.3; `Avalonia.Headless.XUnit` 12.2.1 nuspec depends on `xunit.v3.extensibility.core` 3.2.2.
- [[Template - .NET Solution Conventions]] for global.json, MTP and central package management choices.

## Related
- [[Cross-Platform Desktop Frameworks Compared]] · [[Template - .NET Solution Conventions]] · [[Template - WinUI 3 App]] · [[Template - WPF Tray Utility]] · [[AI Build Kit MOC]]
- [[MVVM and Dependency Injection]] · [[Cookbook - WPF and WinUI UI Recipes]] · [[Errors and Fixes - .NET Build and Runtime]]
- [[macOS and Linux Packaging Basics]] · [[Code Signing and SmartScreen]] · [[Auto-Update Options]] · [[Release Readiness Checklist - Any App]]
