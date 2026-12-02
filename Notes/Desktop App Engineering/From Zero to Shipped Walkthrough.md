---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, walkthrough]
source: claude-chat
cssclasses: [sec-desktop]
type: walkthrough
summary: "Build one small WPF tray utility (break reminder with a global hotkey, toast, single instance, settings, logs) from dotnet new to a signed Velopack installer on GitHub Releases that auto-updates, then list it on winget and the Store."
use-when: ["starting a new Windows desktop app and wanting the whole path in order", "shipping your first signed installer with auto-update", "checking which step of a release pipeline you are missing", "estimating how long and how much the first release will take", "debugging a step of the tray-app-to-release path"]
stack: [csharp, dotnet, wpf, wpf-ui, velopack, windows-app-sdk, github-actions, artifact-signing, winget]
level: beginner
verified: 2026-11-27
---

# From Zero to Shipped Walkthrough

> [!summary] TL;DR
> - One weekend-sized app (*My Utility*, a tray break reminder) touches every part of a real product: tray, hotkey, single instance, toast, settings, logging, installer, signing, CI and auto-update. Do it once, then copy [[Desktop Starter Template]].
> - Stack (checked 2026-11): **.NET 10 LTS** (supported to 2028-11-14; .NET 8 and 9 ended 2026-11-10; .NET 11 STS shipped 2026-11-10 but stay on the LTS), **WPF + WPF-UI 4.3.0**, H.NotifyIcon.Wpf, **Windows App SDK 2.x** (2.7.0 current) for toasts, **Velopack 1.2.161**, GitHub Actions.
> - Fix the permanent identifiers (packId, exe name, instance key, winget id, signing publisher) **before v1**. `Program.Main` order is always: Velopack → single instance → logging → UI.
> - **Start the signing identity on day one.** Artifact Signing ($9.99/month Basic) takes 1–30 business days to validate; individuals must be in the **US or Canada**, organisations in the US, Canada, EU, UK, Australia, NZ, Japan, South Korea, Singapore, Switzerland, Norway or Israel. Everyone else: an OV certificate with cloud signing, plus the Store.
> - Test install, upgrade and uninstall as a **standard user on a clean VM**, downloading through Edge. Prove **v1.0.0 → v1.0.1 auto-update** before announcing anything.

## Use this note when
- You are starting a new Windows desktop app and want the whole route in order, with working code for each step.
- You are about to ship your first signed installer and want to know what you are missing.
- You need a realistic time and money estimate for a first release.
- Something in the tray → installer → CI → update path broke and you want the per-step fix table.

Read something else when: you are still choosing a stack → [[Windows Desktop Stack Picks]] and [[Cross-Platform Desktop Frameworks Compared]]; you want the production template (DI, MVVM, migrations, Sentry) → [[Desktop Starter Template]]; you are building a specific kind of tray tool → [[Tray Utilities and Background Helpers Build Guide]] or [[Clipboard Managers Build Guide]]; you are shipping on macOS or Linux too → [[macOS and Linux Packaging Basics]].

**The app:** *My Utility*, a break reminder that lives in the tray.
- **Ctrl+Alt+B** starts or stops a 25-minute timer. You can change the shortcut.
- A toast tells you when the time is up.
- The tooltip shows the time left.
- It can start with Windows, never runs twice, and updates from GitHub Releases.

It is small enough to finish in a weekend, but it touches every part of a real product: tray, hotkey, single instance, toast, settings, logging, installer, signing, CI and auto-update.

> Versions used (checked 2026-11-27): .NET 10 SDK (LTS, supported until 14 Nov 2028; latest patch 10.0.15 on 10 Nov 2026), WPF + WPF-UI 4.3.0, H.NotifyIcon.Wpf, Windows App SDK 2.x for toasts (2.0 GA 29 Apr 2026, current stable 2.7.0 on 17 Nov 2026), Velopack 1.2.161, GitHub Actions. **.NET 8 and .NET 9 both went out of support on 10 Nov 2026.** The code below also compiles on them, but don't ship a new paid app on an unsupported runtime. **.NET 11** (STS, released 10 Nov 2026) also works; prefer the LTS for a product you will maintain for years.

## The route

```mermaid
flowchart LR
    A[dotnet new] --> B[Tray + timer<br/>runs from VS]
    B --> C[Hotkey, single instance,<br/>toast, settings, logs]
    C --> D[vpk pack locally<br/>unsigned]
    D --> E[Clean VM test<br/>standard user]
    E --> F[Signing identity<br/>Artifact Signing or OV]
    F --> G[GitHub Actions<br/>tag v1.0.0]
    G --> H[Signed Setup.exe +<br/>portable zip on Releases]
    H --> I[v1.0.1 tag:<br/>auto-update works]
    I --> J[winget + Store]
```

| Stage | Realistic time (first app) | Money |
|---|---|---|
| Build the app (steps 1–8) | 1–2 days | 0 |
| Local packaging and VM test (steps 9–10) | 2–4 hours (VM setup once) | 0 (VMware Workstation Pro is free, eval ISO is free for 90 days) |
| Signing identity (step 11) | 1 hour of work, then **1–30 business days** of validation (longer if more documents are requested) | Artifact Signing from **$9.99/month**, or an OV cert (about $129–$300/yr in Nov 2026, see [[Code Signing and SmartScreen]]) |
| CI release and update test (steps 12–14) | Half a day | 0 for public repos |
| winget and Store (step 15) | 1–2 hours, then review time | 0 (Store registration is free) |

**Start the signing identity on day one.** Validation is the only step you can't speed up.

### Timeline at a glance (calendar view)

| Day | You do | Waiting on |
|---|---|---|
| Day 1 morning | Pick identifiers; create the Azure subscription and start Artifact Signing identity validation (or order the OV cert) | — |
| Day 1–2 | Steps 1–8: app runs from Visual Studio with tray, hotkey, toast, settings, updates | Identity validation (1–30 business days) |
| Day 2 evening | Steps 9–10: unsigned `vpk pack`, clean-VM test | — |
| Day 3 | Step 12 dry run: unsigned `v0.1.0` tag through CI | — |
| When validation completes | Step 11 rest: certificate profile, Entra app + federated credential, Signer role | — |
| Same day | Steps 13–14: signed `v1.0.0`, then `v1.0.1` update test | — |
| Next day | Step 15: winget PR and Store submission | winget review (automated + moderator), Store certification |
| Weeks after | SmartScreen reputation builds from downloads | Organic; no way to submit for consumer reputation |

## Before you start

- **Windows 11 with the .NET 10 SDK.** Check with `dotnet --list-sdks`.
- **An editor:** Visual Studio 2026 (the ".NET desktop development" workload) or VS Code with the C# Dev Kit. Setup tips: [[Editors and IDE Setup]].
- **Git, and a GitHub account.** The repo can be private, but then updates need a token, so a public releases repo is simpler. See [[Git and GitHub Workflow for a Solo Dev]].
- **A test VM.** Windows 11 Home has no Sandbox and no Hyper-V. Use VMware Workstation Pro (free for any use since Nov 2024) or VirtualBox 7 with TPM 2.0 turned on, plus the 90-day Windows 11 Enterprise evaluation ISO. The VM recipe is in [[Desktop Testing Crash Reporting and CI]].
- **A paid Azure subscription** if you will use Artifact Signing. Free, trial and sponsored subscriptions are refused.
- **Decide the permanent identifiers now.** They can never change after v1:

| Identifier | Value used here | Where it's used |
|---|---|---|
| Velopack `packId` | `YourCompany.MyUtility` | Install folder, update feed, Add/Remove Programs |
| Exe name | `MyUtility.exe` | Run key, shortcuts, `--mainExe` |
| Single-instance key | `YourCompany.MyUtility` | Mutex and pipe names |
| winget id | `YourCompany.MyUtility` | `winget install` |
| Signing publisher | `CN=YourCompany` | SmartScreen reputation, update trust |
| URL scheme (if any) | `myutility://` | Deep links; see [[Windows Paths Registry and Protocol Handlers Reference]] |

With Artifact Signing the publisher name is **not your choice**: the CN is your validated legal name (person or organisation). Custom CN/O values are not supported. Decide whether you sign as yourself or as a company *before* v1, because changing the publisher later resets SmartScreen reputation and can break update trust.

## Step 1: scaffold

Not run — check before use.
```powershell
mkdir MyUtility; cd MyUtility
git init
dotnet new globaljson --sdk-version 10.0.100 --roll-forward latestFeature
dotnet new gitignore
dotnet new sln -n MyUtility
dotnet new wpf      -n MyUtility.App        -o src/MyUtility.App
dotnet new classlib -n MyUtility.Core       -o src/MyUtility.Core
dotnet new xunit    -n MyUtility.Core.Tests -o tests/MyUtility.Core.Tests
dotnet sln add src/MyUtility.App src/MyUtility.Core tests/MyUtility.Core.Tests
dotnet add src/MyUtility.App reference src/MyUtility.Core
dotnet add tests/MyUtility.Core.Tests reference src/MyUtility.Core
dotnet add tests/MyUtility.Core.Tests package Microsoft.Extensions.TimeProvider.Testing
```

Delete `MainWindow.xaml` for now. A tray app has no window at start-up, and we add a settings window in step 7.

The full template adds `MyUtility.Platform` (P/Invoke) and `MyUtility.Elevated` (an admin helper). This app needs neither. Keep the Core project anyway: it is where the testable logic lives.

Notes:
- On .NET 10 SDKs, `dotnet new sln` may create the newer `.slnx` format by default (**unverified** which SDK band flipped the default). Both work with `dotnet sln add`; Visual Studio 2026 opens either.
- Make the Core project target plain `net10.0` (no `-windows`) so it stays testable and portable if you later move the UI to Avalonia or Tauri.

## Step 2: project file and manifest

`src/MyUtility.App/MyUtility.App.csproj`:

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AssemblyName>MyUtility</AssemblyName>              <!-- exe = MyUtility.exe, forever -->
    <RootNamespace>MyUtility.App</RootNamespace>
    <StartupObject>MyUtility.App.Program</StartupObject> <!-- our Main, not the XAML-generated one -->
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>true</SelfContained>
    <PublishTrimmed>false</PublishTrimmed>               <!-- WPF does not support trimming -->

    <!-- Windows App SDK used only for toasts, unpackaged + self-contained -->
    <WindowsPackageType>None</WindowsPackageType>
    <WindowsAppSDKSelfContained>true</WindowsAppSDKSelfContained>

    <!-- Metadata: blank version info looks suspicious to antivirus -->
    <Version>0.1.0</Version>
    <Company>YourCompany</Company>
    <Product>My Utility</Product>
    <FileDescription>My Utility</FileDescription>
    <Copyright>© 2026 YourCompany</Copyright>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Velopack" Version="1.2.161" />
    <PackageReference Include="WPF-UI" Version="4.3.0" />
    <PackageReference Include="H.NotifyIcon.Wpf" Version="2.*" />        <!-- pin the exact version you test -->
    <PackageReference Include="Microsoft.WindowsAppSDK" Version="2.*" />  <!-- pin a real 2.x version -->
    <PackageReference Include="Serilog" Version="4.4.0" />
    <PackageReference Include="Serilog.Sinks.File" Version="7.0.0" />
  </ItemGroup>

  <ItemGroup>
    <Resource Include="Assets\tray.ico" />
    <Content Include="Assets\app-256.png" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
```
- The `2.*` floating versions are placeholders. Pin exact versions before your first release, or put them in `Directory.Packages.props` as the template does. For the Windows App SDK, 2.0 moved to **semantic versioning**, so a pin looks like `2.7.0` (the 1.x line used long build numbers such as `1.8.260921001`). 1.8 left servicing on 24 Sep 2026; use 2.x.
- WPF-UI: use **4.3.0** or later. NuGet marks 4.0.3, 4.1.0 and 4.2.0 as deprecated for critical bugs.
- The two Windows App SDK property names are the usual ones, but they weren't re-checked on a fetched page (unverified). If the build complains, check the Windows App SDK deployment docs for unpackaged apps.
- Assets: make `app.ico` with 16, 20, 24, 32, 48 and 256 px frames, and `tray.ico` with crisp 16, 20 and 24 px frames. Light/dark tray variants are in [[Tray Startup Single Instance and Hotkeys]]. Icon sources: [[Icon Libraries]].

`src/MyUtility.App/app.manifest`: start from the full file in [[Desktop Starter Template]]. The two lines that matter here are `requestedExecutionLevel level="asInvoker"` (never run the UI as admin, or toasts silently stop working) and Per-Monitor V2 DPI awareness.

## Step 3: the core logic, with a test

Logic that can be tested without a UI goes in Core. `TimeProvider` (built into .NET 8 and later) lets the test move the clock forward instead of waiting 25 minutes.

`src/MyUtility.Core/BreakTimer.cs`:

Not run — check before use.
```csharp
namespace MyUtility.Core;

public sealed class BreakTimer(TimeProvider clock)
{
    private DateTimeOffset? _endsAt;

    public TimeSpan Length { get; set; } = TimeSpan.FromMinutes(25);
    public bool IsRunning => _endsAt is not null;

    public TimeSpan Remaining
    {
        get
        {
            if (_endsAt is not { } end) return Length;
            var left = end - clock.GetUtcNow();
            return left > TimeSpan.Zero ? left : TimeSpan.Zero;
        }
    }

    public void Toggle() => _endsAt = IsRunning ? null : clock.GetUtcNow() + Length;

    /// <summary>Call about once a second. Returns true exactly once, when the timer finishes.</summary>
    public bool Tick()
    {
        if (_endsAt is { } end && clock.GetUtcNow() >= end)
        {
            _endsAt = null;
            return true;
        }
        return false;
    }
}
```

`tests/MyUtility.Core.Tests/BreakTimerTests.cs`:

Not run — check before use.
```csharp
using Microsoft.Extensions.Time.Testing;
using MyUtility.Core;

public class BreakTimerTests
{
    [Fact]
    public void Finishes_once_after_length()
    {
        var clock = new FakeTimeProvider();
        var t = new BreakTimer(clock) { Length = TimeSpan.FromMinutes(25) };

        t.Toggle();
        clock.Advance(TimeSpan.FromMinutes(24));
        Assert.False(t.Tick());
        Assert.Equal(TimeSpan.FromMinutes(1), t.Remaining);

        clock.Advance(TimeSpan.FromMinutes(1));
        Assert.True(t.Tick());
        Assert.False(t.Tick());      // not twice
        Assert.False(t.IsRunning);
    }

    [Fact]
    public void Toggle_twice_stops() 
    {
        var t = new BreakTimer(new FakeTimeProvider());
        t.Toggle(); t.Toggle();
        Assert.False(t.IsRunning);
    }
}
```
Run `dotnet test`. This test also goes into CI in step 12.

Why `DateTimeOffset` and UTC: the timer must survive a daylight-saving change and a time-zone change while it runs. Using wall-clock local time would make a 25-minute break last 85 minutes or none at all on the night the clocks change.

## Step 4: Program.cs (the start-up order)

The order matters, and it is the same in every app:
1. **Velopack first.** During install, update and uninstall, Velopack starts your exe with special arguments. `Run()` handles them and exits. On a normal launch it simply returns.
2. **Single instance** next, so a second copy exits before it builds any UI.
3. **Logging**, then the WPF app.

`src/MyUtility.App/Program.cs`:

Not run — check before use.
```csharp
using System.IO;
using System.IO.Pipes;
using Serilog;
using Velopack;

namespace MyUtility.App;

public static class Program
{
    public const string InstanceKey = "YourCompany.MyUtility";
    private static string PipeName => InstanceKey + ".pipe";

    [STAThread]
    public static int Main(string[] args)
    {
        VelopackApp.Build()
            .OnBeforeUninstallFastCallback(_ =>
            {
                try { StartupRegistration.Set(false); } catch { /* never block uninstall */ }
            })
            .Run();

        // Local\ = per sign-in session. Global\ would block a second user on the same PC.
        using var mutex = new Mutex(initiallyOwned: true, $@"Local\{InstanceKey}", out bool isFirst);
        if (!isFirst)
        {
            SignalFirstInstance();
            return 0;
        }

        Directory.CreateDirectory(AppPaths.Logs);
        Log.Logger = new LoggerConfiguration()
            .MinimumLevel.Information()
            .WriteTo.File(Path.Combine(AppPaths.Logs, "app-.log"),
                          rollingInterval: RollingInterval.Day,
                          retainedFileCountLimit: 7,
                          fileSizeLimitBytes: 5 * 1024 * 1024,
                          rollOnFileSizeLimit: true)
            .CreateLogger();

        try
        {
            Log.Information("Starting {Version}", typeof(Program).Assembly.GetName().Version);
            var app = new App();
            app.InitializeComponent();
            ListenForSecondInstances(app);
            return app.Run();
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Fatal error");
            return 1;
        }
        finally
        {
            Log.CloseAndFlush();
        }
    }

    // Second copy: tell the first one to show itself, then exit.
    private static void SignalFirstInstance()
    {
        try
        {
            using var client = new NamedPipeClientStream(".", PipeName, PipeDirection.Out,
                                                         PipeOptions.CurrentUserOnly);
            client.Connect(timeout: 1000);
            using var writer = new StreamWriter(client);
            writer.Write("show");
        }
        catch (Exception) { /* first instance busy or closing: nothing useful to do */ }
    }

    // First copy: wait for messages forever on a background task.
    private static void ListenForSecondInstances(App app) => Task.Run(async () =>
    {
        while (true)
        {
            try
            {
                await using var server = new NamedPipeServerStream(PipeName, PipeDirection.In, 1,
                    PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                await server.WaitForConnectionAsync();
                using var reader = new StreamReader(server);
                var message = await reader.ReadToEndAsync();
                if (message == "show")                         // whitelist: ignore anything else
                    await app.Dispatcher.InvokeAsync(app.ShowSettings);
            }
            catch (Exception ex) { Log.Warning(ex, "Pipe listener error"); await Task.Delay(1000); }
        }
    });
}
```
- `PipeOptions.CurrentUserOnly` only lets a process of the **same user** (and, on Windows, the same elevation level) connect. Other users on the PC can't talk to your app.
- This is the compact version. The full one forwards arguments as JSON (file paths, `myapp://` links) and handles focus rules. It's in [[Tray Startup Single Instance and Hotkeys]], and the general IPC patterns are in [[IPC and Background Workers]].
- The `using var mutex` keeps the mutex alive until `Main` returns. Don't move it into a helper method that returns early, or the GC can release it and a second copy will start.

`src/MyUtility.App/AppPaths.cs`:

Not run — check before use.
```csharp
using System.IO;
namespace MyUtility.App;

public static class AppPaths
{
    public static string Root { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "YourCompany", "MyUtility");
    public static string Logs => Path.Combine(Root, "logs");
    public static string SettingsFile => Path.Combine(Root, "settings.json");
}
```
Don't keep data in the Velopack install folder. Its `current\` folder is **replaced completely** on every update. Which folder to use for what (LocalAppData vs RoamingAppData vs registry) is in [[Windows Paths Registry and Protocol Handlers Reference]].

## Step 5: App.xaml and the tray

`src/MyUtility.App/App.xaml`:

Not run — check before use.
```xml
<Application x:Class="MyUtility.App.App"
             xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
             xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
             xmlns:ui="http://schemas.lepo.co/wpfui/2022/xaml"
             xmlns:tb="clr-namespace:H.NotifyIcon;assembly=H.NotifyIcon.Wpf"
             ShutdownMode="OnExplicitShutdown">
  <Application.Resources>
    <ResourceDictionary>
      <ResourceDictionary.MergedDictionaries>
        <ui:ThemesDictionary Theme="Dark" />
        <ui:ControlsDictionary />
      </ResourceDictionary.MergedDictionaries>

      <ContextMenu x:Key="TrayMenu">
        <MenuItem Header="_Start or stop timer" Click="OnToggleTimer" />
        <MenuItem Header="S_ettings..." Click="OnOpenSettings" />
        <MenuItem Header="Check for _updates" Click="OnCheckUpdates" />
        <Separator />
        <MenuItem Header="_Quit" Click="OnQuit" />
      </ContextMenu>

      <tb:TaskbarIcon x:Key="TrayIcon"
                      ToolTipText="My Utility"
                      IconSource="/Assets/tray.ico"
                      ContextMenu="{StaticResource TrayMenu}"
                      MenuActivation="LeftOrRightClick" />
    </ResourceDictionary>
  </Application.Resources>
</Application>
```
- `ShutdownMode="OnExplicitShutdown"`: closing the last window must not quit a tray app. Only **Quit** does.
- `Theme="Dark"` is a fixed starting point. Following the system theme, with a System/Light/Dark override, is covered in [[Modern Windows Look and Fluent Design]].
- The menu items have access keys (`_S`, `_Q`), so keyboard users can drive the menu. Narrator reads the header text, so keep it plain. More in [[Accessibility for Desktop Apps]].

`src/MyUtility.App/App.xaml.cs`:

Not run — check before use.
```csharp
using System.Windows;
using System.Windows.Input;
using System.Windows.Threading;
using H.NotifyIcon;
using MyUtility.Core;
using Serilog;

namespace MyUtility.App;

public partial class App : Application
{
    private TaskbarIcon? _tray;
    private HotkeyService? _hotkeys;
    private SettingsWindow? _settingsWindow;
    private readonly DispatcherTimer _ticker = new() { Interval = TimeSpan.FromSeconds(1) };

    internal Settings Settings { get; private set; } = new();
    internal BreakTimer Timer { get; } = new(TimeProvider.System);

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        Settings = SettingsStore.Load();
        Timer.Length = TimeSpan.FromMinutes(Settings.BreakMinutes);

        _tray = (TaskbarIcon)FindResource("TrayIcon");
        _tray.ForceCreate();               // icons declared as resources are created on demand

        Toasts.Init(onClick: () => Dispatcher.InvokeAsync(ShowSettings));

        _hotkeys = new HotkeyService();
        RegisterHotkey();

        _ticker.Tick += (_, _) => OnTick();
        _ticker.Start();

        _ = Updates.CheckInBackgroundAsync();   // delayed, quiet, never blocks start-up
    }

    internal void RegisterHotkey()
    {
        _hotkeys!.UnregisterAll();
        if (!Hotkey.TryParse(Settings.Hotkey, out var mods, out var key) ||
            !_hotkeys.TryRegister(mods, key, ToggleTimer, out var error))
        {
            Log.Warning("Hotkey {Hotkey} not registered", Settings.Hotkey);
            Toasts.Show("Shortcut not available",
                        $"{Settings.Hotkey} is used by another app. Pick a different one in Settings.");
        }
    }

    private void ToggleTimer()
    {
        Timer.Toggle();
        OnTick();
    }

    private void OnTick()
    {
        if (Timer.Tick())
            Toasts.Show("Time for a break", "Stand up, look away from the screen for a minute.");

        _tray!.ToolTipText = Timer.IsRunning
            ? $"My Utility: break in {Timer.Remaining:mm\\:ss}"
            : "My Utility: timer off";
    }

    internal void ShowSettings()
    {
        if (_settingsWindow is null)
        {
            _settingsWindow = new SettingsWindow();
            _settingsWindow.Closed += (_, _) => _settingsWindow = null;   // attach once, on creation
        }
        _settingsWindow.Show();
        _settingsWindow.Activate();
    }

    private void OnToggleTimer(object sender, RoutedEventArgs e) => ToggleTimer();
    private void OnOpenSettings(object sender, RoutedEventArgs e) => ShowSettings();
    private async void OnCheckUpdates(object sender, RoutedEventArgs e) => await Updates.CheckNowAsync();
    private void OnQuit(object sender, RoutedEventArgs e) => Shutdown();

    protected override void OnExit(ExitEventArgs e)
    {
        _ticker.Stop();
        _hotkeys?.Dispose();
        Toasts.Shutdown();
        _tray?.Dispose();                  // otherwise a "ghost" icon stays until you hover it
        base.OnExit(e);
    }
}
```
- `async void` is acceptable only for event handlers like `OnCheckUpdates`. Everything else returns `Task` (see [[MVVM and Dependency Injection]]).
- A one-second `DispatcherTimer` is cheap. A real app with more state moves this into a view model and a hosted service.
- The tooltip is limited in length by the shell (classic `NOTIFYICONDATA` tooltips are 128 characters including the terminator). Keep it short.

## Step 6: the global hotkey

Use `RegisterHotKey`, not a low-level keyboard hook. Hooks look like keylogger behaviour to antivirus (see [[Antivirus False Positives]]). The values below come from the Win32 docs: `MOD_ALT` 0x1, `MOD_CONTROL` 0x2, `MOD_SHIFT` 0x4, `MOD_WIN` 0x8, `MOD_NOREPEAT` 0x4000. "Already registered" is error **1409**. **F12 is reserved for the debugger**, so don't offer it.

`src/MyUtility.App/HotkeyService.cs`:

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows.Input;
using System.Windows.Interop;

namespace MyUtility.App;

public sealed class HotkeyService : IDisposable
{
    private const int WM_HOTKEY = 0x0312;
    private const int ERROR_HOTKEY_ALREADY_REGISTERED = 1409;
    private const uint MOD_ALT = 0x1, MOD_CONTROL = 0x2, MOD_SHIFT = 0x4, MOD_WIN = 0x8, MOD_NOREPEAT = 0x4000;

    private readonly HwndSource _window;
    private readonly Dictionary<int, Action> _handlers = new();
    private int _nextId = 1;

    public HotkeyService()
    {
        // A message-only window (parent HWND_MESSAGE = -3): invisible, never in Alt+Tab.
        _window = new HwndSource(new HwndSourceParameters("MyUtility.Hotkeys")
        {
            HwndParent = new IntPtr(-3),
            WindowStyle = 0,
        });
        _window.AddHook(WndProc);
    }

    public bool TryRegister(ModifierKeys mods, Key key, Action onPressed, out string? error)
    {
        uint flags = MOD_NOREPEAT;                          // holding the keys fires once
        if (mods.HasFlag(ModifierKeys.Alt)) flags |= MOD_ALT;
        if (mods.HasFlag(ModifierKeys.Control)) flags |= MOD_CONTROL;
        if (mods.HasFlag(ModifierKeys.Shift)) flags |= MOD_SHIFT;
        if (mods.HasFlag(ModifierKeys.Windows)) flags |= MOD_WIN; // Win combos are mostly taken by the OS

        int id = _nextId++;
        uint vk = (uint)KeyInterop.VirtualKeyFromKey(key);
        if (RegisterHotKey(_window.Handle, id, flags, vk))
        {
            _handlers[id] = onPressed;
            error = null;
            return true;
        }

        int code = Marshal.GetLastWin32Error();
        error = code == ERROR_HOTKEY_ALREADY_REGISTERED
            ? "Another app already uses this shortcut."
            : $"Windows refused the shortcut (error {code}).";
        return false;
    }

    public void UnregisterAll()
    {
        foreach (var id in _handlers.Keys) UnregisterHotKey(_window.Handle, id);
        _handlers.Clear();
    }

    private IntPtr WndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
    {
        if (msg == WM_HOTKEY && _handlers.TryGetValue(wParam.ToInt32(), out var action))
        {
            action();
            handled = true;
        }
        return IntPtr.Zero;
    }

    public void Dispose()
    {
        UnregisterAll();
        _window.Dispose();
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);
    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool UnregisterHotKey(IntPtr hWnd, int id);
}

public static class Hotkey
{
    // "Ctrl+Alt+B" -> (Control|Alt, B). Uses WPF's own parser.
    public static bool TryParse(string text, out ModifierKeys mods, out Key key)
    {
        mods = ModifierKeys.None; key = Key.None;
        try
        {
            if (new KeyGestureConverter().ConvertFromInvariantString(text) is not KeyGesture g) return false;
            (mods, key) = (g.Modifiers, g.Key);
            return key != Key.F12;
        }
        catch (Exception) { return false; }
    }
}
```
- The hotkey window is created on the UI thread, so `WM_HOTKEY` arrives on the UI thread. That is why `ToggleTimer` can touch the tray directly.
- `KeyGestureConverter` rejects some combinations, such as a letter without a modifier. That's fine for a global hotkey, which should always have a modifier.
- The full service, with a recorder control for rebinding and per-action IDs, is in [[Tray Startup Single Instance and Hotkeys]]. Gaming-specific hotkey concerns (games that swallow keys, anti-cheat) are in [[Hotkeys, Audio, Input and RGB]].
- `[DllImport]` is fine here. A larger app would use `[LibraryImport]` source-generated interop; see [[Native Interop - P-Invoke, C++ and Native AOT]].

## Step 7: toast, settings and the settings window

`src/MyUtility.App/Toasts.cs` (Windows App SDK app notifications, which work in unpackaged WPF):

Not run — check before use.
```csharp
using System.IO;
using Microsoft.Windows.AppNotifications;
using Microsoft.Windows.AppNotifications.Builder;
using Serilog;

namespace MyUtility.App;

public static class Toasts
{
    private static bool _ready;

    public static void Init(Action onClick)
    {
        try
        {
            var mgr = AppNotificationManager.Default;
            mgr.NotificationInvoked += (_, _) => onClick();   // subscribe BEFORE Register; background thread
            var icon = new Uri(Path.Combine(AppContext.BaseDirectory, "Assets", "app-256.png"));
            mgr.Register("My Utility", icon);                  // unpackaged: our process is the COM server
            _ready = true;
        }
        catch (Exception ex) { Log.Warning(ex, "Toasts unavailable"); }  // fall back to tray tooltip only
    }

    public static void Show(string title, string body)
    {
        if (!_ready) return;
        var n = new AppNotificationBuilder().AddText(title).AddText(body).BuildNotification();
        AppNotificationManager.Default.Show(n);
    }

    public static void Shutdown()
    {
        if (_ready) AppNotificationManager.Default.Unregister();
    }
}
```
- Toasts fail **silently** for elevated processes. That is one more reason the UI is `asInvoker`.
- Microsoft notes that `AppNotificationManager` relies on the Windows App SDK Singleton package. **Test toasts from the installed build on the clean VM** (step 10), not just from Visual Studio. If they don't appear there, see the troubleshooting table at the end.
- Focus Assist / Do Not Disturb hides toasts without an error. That is the user's choice; don't work around it. Keep the tooltip as the fallback.
- The full service, with buttons, tags, quiet mode during fullscreen games, and click routing, is in [[Notifications Settings Logging and System Integration]].

`src/MyUtility.App/Settings.cs` (small, versioned, written atomically):

Not run — check before use.
```csharp
using System.IO;
using System.Text.Json;
using Serilog;

namespace MyUtility.App;

public sealed record Settings
{
    public int Version { get; init; } = 1;
    public string Hotkey { get; init; } = "Ctrl+Alt+B";
    public int BreakMinutes { get; init; } = 25;
    public bool StartWithWindows { get; init; }          // opt-in, off by default
}

public static class SettingsStore
{
    private static readonly JsonSerializerOptions Json = new() { WriteIndented = true };

    public static Settings Load()
    {
        try
        {
            if (!File.Exists(AppPaths.SettingsFile)) return new();
            return JsonSerializer.Deserialize<Settings>(File.ReadAllText(AppPaths.SettingsFile), Json) ?? new();
        }
        catch (Exception ex)
        {
            Log.Warning(ex, "Settings unreadable, keeping a copy and using defaults");
            File.Copy(AppPaths.SettingsFile, AppPaths.SettingsFile + ".bad", overwrite: true);
            return new();
        }
    }

    public static void Save(Settings s)
    {
        Directory.CreateDirectory(AppPaths.Root);
        var tmp = AppPaths.SettingsFile + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(s, Json));
        File.Move(tmp, AppPaths.SettingsFile, overwrite: true);   // no half-written file after a crash
    }
}
```
When you add a field in v1.1, defaults cover it. When you rename or reshape one, bump `Version` and write a migration. The full `JsonNode`-based migration chain, with tests, is in [[Notifications Settings Logging and System Integration]] and [[Desktop Testing Crash Reporting and CI]]. Bigger data (history, profiles, a vault) belongs in [[Local Data Storage and Encryption]].

Validate on load too: a hand-edited `BreakMinutes: 0` or `-5` should clamp to a sane range (say 1–240) rather than produce a timer that fires every second.

`src/MyUtility.App/StartupRegistration.cs`:

Not run — check before use.
```csharp
using System.IO;
using Microsoft.Win32;

namespace MyUtility.App;

public static class StartupRegistration
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string ValueName = "MyUtility";

    public static void Set(bool on)
    {
        using var key = Registry.CurrentUser.OpenSubKey(RunKey, writable: true);
        if (key is null) return;
        if (on) key.SetValue(ValueName, $"\"{StableExePath()}\" --minimized");
        else key.DeleteValue(ValueName, throwOnMissingValue: false);
    }

    // Velopack runs us from %LocalAppData%\{packId}\current\, which is replaced on update.
    // The stub one level up launches whatever is in current\, so point the Run key there.
    private static string StableExePath()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory.TrimEnd(Path.DirectorySeparatorChar));
        var stub = dir.Name.Equals("current", StringComparison.OrdinalIgnoreCase) && dir.Parent is not null
            ? Path.Combine(dir.Parent.FullName, "MyUtility.exe")
            : Environment.ProcessPath!;
        return File.Exists(stub) ? stub : Environment.ProcessPath!;
    }
}
```
Velopack's docs describe the root stub as a stable path for shortcuts that survives updates. Using it for the Run key follows from that, but the docs don't mention Run keys by name, so treat it as an inference and test it in step 14. The alternative is `vpk pack --shortcuts Desktop,StartMenuRoot,Startup`, which puts a shortcut in the Startup folder. That isn't opt-in, though, so the Run key with a checkbox is the better default.

Users can also disable your Run entry from **Settings > Apps > Startup** or Task Manager's Startup tab. That writes a separate "disabled" flag (under `StartupApproved`), so your checkbox can say "on" while Windows says "off". Read the real state before showing the toggle; details in [[Tray Startup Single Instance and Hotkeys]].

**Settings window.** A `ui:FluentWindow` with Mica and a `ui:TitleBar`, holding three controls:
- a hotkey text box, saved through `Hotkey.TryParse` and then `RegisterHotkey()`;
- a "Break length (minutes)" number box;
- a "Start with Windows" toggle that calls `StartupRegistration.Set`.

Give every input a visible label and either `AutomationProperties.Name` or `LabeledBy`, so Narrator reads "Break length, 25" and not "edit". Make sure Tab reaches every control in order, and Esc closes the window. The XAML for a Fluent settings page is in [[Modern Windows Look and Fluent Design]]. For anything bigger than three fields, move to view models: [[MVVM and Dependency Injection]].

## Step 8: updates in the app

`src/MyUtility.App/Updates.cs`:

Not run — check before use.
```csharp
using Serilog;
using Velopack;
using Velopack.Sources;

namespace MyUtility.App;

public static class Updates
{
    private static readonly UpdateManager Mgr = new(
        new GithubSource("https://github.com/YourCompany/MyUtility", accessToken: null, prerelease: false));

    public static async Task CheckInBackgroundAsync()
    {
        await Task.Delay(TimeSpan.FromSeconds(30));                    // don't compete with start-up
        using var timer = new PeriodicTimer(TimeSpan.FromHours(6));
        do { await TryDownloadAsync(); } while (await timer.WaitForNextTickAsync());
    }

    public static async Task CheckNowAsync()
    {
        if (await TryDownloadAsync() && Mgr.UpdatePendingRestart is { } pending)
            Mgr.ApplyUpdatesAndRestart(pending);                       // user asked, so restart now
        else
            Toasts.Show("My Utility is up to date", $"Version {Mgr.CurrentVersion?.ToString() ?? "dev"}");
    }

    private static async Task<bool> TryDownloadAsync()
    {
        if (!Mgr.IsInstalled) return false;                            // running from bin\Debug
        try
        {
            var info = await Mgr.CheckForUpdatesAsync();
            if (info is null) return false;
            await Mgr.DownloadUpdatesAsync(info);                       // progress callback is optional (0-100)
            Log.Information("Update downloaded, applies on next start");
            return true;
        }
        catch (Exception ex)
        {
            Log.Warning(ex, "Update check failed");                    // offline, rate-limited, ...
            return false;
        }
    }
}
```
- `SetAutoApplyOnStartup` is on by default, so a downloaded update installs the next time the app starts. A tray app that runs for weeks should also offer "Restart to update" (a tray menu item or toast button) once `UpdatePendingRestart` is set.
- **GitHub rate limit:** without a token, GitHub allows 60 API requests per hour per IP address. A 6-hour interval is far below that, but a shared office IP with many users can hit it.
- Defer restarts while a fullscreen game runs. The full `UpdateService`, with channels, a kill switch and quiet mode, is in [[Auto-Update Options]]. Update security (signed feeds, HTTPS only, rollback) is in [[Secure Auto-Update and Supply-Chain Safety]].
- Velopack 1.3 (prerelease in Nov 2026) adds release notes on `UpdateManager` and restores the previous version if an update fails on Windows. Don't depend on either until 1.3 is stable.

Press F5. You should see the tray icon, the hotkey should toggle the timer, and the tooltip should count down. Set `BreakMinutes` to 1 in `settings.json` to see the toast without waiting.

## Step 9: package locally (unsigned dry run)

Not run — check before use.
```powershell
dotnet tool install -g vpk --version 1.2.161       # same version as the Velopack NuGet package
dotnet publish src/MyUtility.App -c Release -r win-x64 --self-contained -p:Version=0.1.0 -o publish
vpk pack --packId YourCompany.MyUtility --packVersion 0.1.0 --packDir publish `
         --mainExe MyUtility.exe --packTitle "My Utility" --packAuthors "YourCompany" `
         --icon src/MyUtility.App/Assets/app.ico
dir Releases
```
`Releases\` now holds a `Setup.exe`, a portable zip, the full `.nupkg` and the feed files. Double-click `Setup.exe` on your own PC:
- There is no UAC prompt, because the install is per-user.
- The app installs to `%LocalAppData%\YourCompany.MyUtility\` with `current\`, `Update.exe` and the root stub `MyUtility.exe`.
- Shortcuts go to the Desktop and Start menu (the default `--shortcuts Desktop,StartMenuRoot`).
- Velopack's own log is `%LocalAppData%\velopack\velopack_YourCompany.MyUtility.log` (Setup writes `velopack.log`). That's the first place to look when an install or update goes wrong.

The full flag list, MSI output, the `--framework` bootstrapper and channels are in [[Packaging and Installers]].

Size check: a self-contained WPF app is typically tens of MB before compression. If `Setup.exe` is far larger than you expect, look for an accidental `win-x86` + `win-x64` publish, debug symbols in `publish\`, or a large asset folder.

## Step 10: clean-VM test as a standard user

On the VM (snapshot "clean", signed in as a **non-admin** user), download `Setup.exe` **through Edge** so it carries Mark-of-the-Web, just as a customer's would. Then check:

- [ ] SmartScreen shows "Windows protected your PC". That's expected while unsigned. Note it, then use *More info → Run anyway*.
- [ ] It installs without admin and the tray icon appears.
- [ ] The toast shows. This is the real test of the Windows App SDK dependency.
- [ ] The hotkey works. With another app holding Ctrl+Alt+B, you get the "already used" toast.
- [ ] Launching from the Start menu again doesn't start a second copy; it opens Settings.
- [ ] "Start with Windows" survives a sign-out and sign-in.
- [ ] Narrator (Ctrl+Win+Enter) reads every control in Settings. Tab order makes sense. High contrast (Left Alt+Left Shift+Print Screen) leaves everything readable.
- [ ] Uninstall from Settings > Apps removes the app, the shortcuts and the Run value. Logs and settings in `%LocalAppData%\YourCompany\MyUtility` remain; decide whether that's what you want and say so in your FAQ.
- [ ] With **Smart App Control** on (if the VM has it), note whether the unsigned build is blocked outright. Smart App Control blocks unsigned files that have no positive reputation, on every launch, not only downloads. This is one more reason to sign before release.

Also upload `Setup.exe` and `MyUtility.exe` to VirusTotal through the web UI and note any detections ([[Antivirus False Positives]]).

## Step 11: get a signing identity

| Your situation | Route |
|---|---|
| Individual in the **US or Canada** | **Azure Artifact Signing**, Basic from $9.99/month (5,000 signatures/month, 1 certificate profile of each type). Keys live in Microsoft's HSM, and CI signs over OIDC with no secrets |
| Registered organisation in the **US, Canada, EU, UK, Australia, New Zealand, Japan, South Korea, Singapore, Switzerland, Norway or Israel** | **Azure Artifact Signing** with organisation validation (needs a domain email, business identifier and up-to-date public records) |
| Individual elsewhere (e.g. a UK, EU or Australian sole trader without a company), or no paid Azure subscription | **OV certificate with cloud signing**, e.g. SSL.com OV ($129/yr) plus its eSigner subscription, or Certum's cloud options. Prices seen Nov 2026 are in [[Code Signing and SmartScreen]] |
| Want zero SmartScreen friction | Also publish to the **Microsoft Store** (step 15) |

Eligibility as stated in Microsoft's Artifact Signing quickstart (checked 2026-11): Public Trust certificates are available to organisations in the twelve regions above; individual developers must be in the US or Canada. Artifact Signing refuses free, trial and sponsored Azure subscriptions; billing starts when the account is created and is not pro-rated. Validation takes **1–30 business days**, longer if extra documents are requested (three upload attempts).

For Artifact Signing, in order:
1. Paid Azure subscription (pay-as-you-go is fine).
2. Register `Microsoft.CodeSigning` (`az provider register --namespace "Microsoft.CodeSigning"`).
3. Artifact Signing account in East US (`https://eus.codesigning.azure.net`), or another supported region whose endpoint you then use everywhere. CLI: `az extension add --name artifact-signing`, then `az artifact-signing create -n MyAccount -l eastus -g MyResourceGroup --sku Basic`.
4. Identity validation (portal only; needs the **Artifact Signing Identity Verifier** role). Individuals verify through Microsoft Entra Verified ID with a government ID and Microsoft Authenticator; the legal name and sold-to address on the Azure billing account (Account Type: Individual) must match the ID.
5. Public Trust certificate profile (`az artifact-signing certificate-profile create ... --profile-type PublicTrust --identity-validation-id <id>`).
6. Entra app registration with a **federated credential** whose subject is `repo:YourCompany/MyUtility:environment:release`. Wildcards are not supported, which is why the release job runs in a GitHub environment.
7. Give it the "Artifact Signing Certificate Profile Signer" role.

Every command is in [[Code Signing and SmartScreen]]. Commit `signing/metadata.json` (endpoint, account, profile). It holds no secrets:

Not run — check before use.
```json
{
  "Endpoint": "https://eus.codesigning.azure.net",
  "CodeSigningAccountName": "YOUR_ACCOUNT_NAME",
  "CertificateProfileName": "YOUR_PROFILE_NAME"
}
```

EV certificates no longer skip SmartScreen, so don't pay extra for one (Microsoft's SmartScreen page says this directly). Signed or not, reputation still has to build over weeks, often hundreds of clean installs. Signing makes it carry over from one release to the next. Also from 1 Mar 2026, publicly trusted code-signing certificates (OV and EV) are capped at **460 days** (CA/B Forum ballot CSC-31; some CAs issue 458–459 days), so put the renewal in your calendar.

## Step 12: CI that builds, signs and publishes

1. Create the GitHub repo and push.
2. In repo settings, add an **environment** called `release`, optionally with yourself as required reviewer. Put the secrets `AZURE_CLIENT_ID`, `AZURE_TENANT_ID` and `AZURE_SUBSCRIPTION_ID` on it.
3. Copy two workflows from [[Desktop Testing Crash Reporting and CI]]:
   - `ci.yml` builds and tests every PR.
   - `release.yml` runs on tag `v*.*.*`. It tests, publishes, smoke-tests, logs in to Azure over OIDC, runs `vpk download github` (needed for deltas), then `vpk pack` with signing. It checks every signature and timestamp, writes `SHA256SUMS.txt`, runs `vpk upload github --publish`, then updates winget.

The shape, so you know what you're copying:

```mermaid
sequenceDiagram
    participant You
    participant GH as GitHub Actions (windows-latest)
    participant AZ as Azure (OIDC + Artifact Signing)
    participant REL as GitHub Releases
    You->>GH: git tag v1.0.0 && git push --tags
    GH->>GH: dotnet test, dotnet publish, --smoke-test
    GH->>AZ: azure/login@v3 (federated token, no secret)
    GH->>REL: vpk download github (previous release, for deltas)
    GH->>AZ: vpk pack ... sign every exe/dll + Setup.exe (timestamped)
    GH->>GH: Get-AuthenticodeSignature + signtool verify /pa /all /tw
    GH->>REL: vpk upload github --publish + SHA256SUMS.txt
    GH->>GH: wingetcreate update (stable only)
```

For a **first dry run before signing is ready**, delete the Azure login and signing steps and the verification step, and push a `v0.1.0` tag. You get an unsigned release on GitHub, which proves that packing and uploading work. Turn signing on before anyone pays you.

Two Velopack version notes (corrected 2026-11-27):
- **1.2.161 (stable)** supports `--signParams`, `--signTemplate` and `--azureTrustedSignFile`, all on Windows. The workflow uses `--signTemplate` with signtool and the Artifact Signing dlib because it makes every path explicit.
- **1.3 (prerelease in Nov 2026)** makes `--azureTrustedSignFile signing/metadata.json` work on Windows, Linux and macOS. Switch once 1.3 is stable, and keep the `vpk` tool and the NuGet package on the same version.

`windows-latest` is Windows Server 2025 with Visual Studio 2026 as of 2026-11. Pin `runs-on: windows-2025` in the release workflow so a future image migration can't break a release day.

## Step 13: ship v1.0.0

Not run — check before use.
```powershell
# bump <Version> or rely on -p:Version from the tag in CI; write the notes first
New-Item docs/release-notes/1.0.0.md -Value "First release: break reminder with a global shortcut."
git add -A; git commit -m "Release 1.0.0"
git tag v1.0.0
git push origin main --tags
```
Approve the `release` environment if you added a reviewer. When the run finishes, the GitHub release has these files:
- `YourCompany.MyUtility-win-Setup.exe`, the usual Velopack name; check your `Releases/` folder;
- the portable zip;
- the full package and the feed files;
- `SHA256SUMS.txt`.

Right-click `Setup.exe` > Properties > Digital Signatures. It should show your publisher, a SHA256 digest and a timestamp. With Artifact Signing the certificate itself is short-lived (days), so the **timestamp is what keeps the signature valid** after the certificate expires. A missing timestamp is a release blocker.

Version numbering and changelog conventions: [[Versioning, Changelogs and Release Notes]].

## Step 14: prove auto-update works

This is the test people skip, and then v1.0.1 strands everyone on v1.0.0.

1. On the VM, revert to "clean" and install **v1.0.0** from the GitHub release (through Edge).
2. Take a snapshot: **"N-1 installed"**.
3. Make a visible change, e.g. the tooltip text, then tag and push **v1.0.1**.
4. On the VM, click **Check for updates** in the tray. The update downloads, the app restarts, and the tooltip shows the new text.
5. Check that `settings.json` kept your hotkey, the Run value still points at the root stub, and sign-out/sign-in still starts the app.
6. The release log should show a **delta** package for 1.0.1. If only full packages appear, the "Download previous release" step didn't find v1.0.0.
7. Revert to "N-1 installed" and test the other path: quit the app, start it again, and confirm the update applies on start-up (auto-apply).
8. Check the Digital Signatures tab on the updated `current\MyUtility.exe`: same publisher as v1.0.0. A publisher change between versions is the most common way to break future update trust.

## Step 15: winget and the Store

- **winget:** create the first manifest once by hand with `wingetcreate new <Setup.exe URL>`. After that, the release workflow's `wingetcreate update YourCompany.MyUtility --urls <url> --version <v> --submit --token <PAT>` opens the PR for every stable release. The installer must support a silent install.
- **Microsoft Store:** registration is free for individuals and companies. Submit the EXE with a **versioned HTTPS URL** whose file never changes (e.g. the GitHub release asset URL for that tag), plus the silent-install switch. Store installs skip SmartScreen entirely, which is the best fix for new-publisher friction. Details and requirements are in [[Packaging and Installers]].
- Selling it (licence keys or Store commerce, refunds, pricing): [[Monetisation and Payments]] and [[Indie Dev Playbook]]. Store vs direct sales vs other stores: [[Where to Sell Desktop Software]].

### The first winget submission, step by step
What the winget-pkgs repo expects (Microsoft Learn, checked 2026-11):
1. Install `wingetcreate` (`winget install wingetcreate`), then run `wingetcreate new https://github.com/YourCompany/MyUtility/releases/download/v1.0.0/YourCompany.MyUtility-win-Setup.exe`. It downloads the installer, computes `InstallerSha256` and asks for publisher, name, licence and so on.
2. Make the `PackageIdentifier` `YourCompany.MyUtility`; the folder path in the repo becomes `manifests/y/YourCompany/MyUtility/1.0.0/`, and the identifier and version must match the path.
3. Set the silent-install switches for Velopack's Setup (Velopack's Setup.exe accepts a silent flag; the exact switch to put under `InstallerSwitches` is **unverified** here, so check `Setup.exe --help` and Velopack's docs).
4. Validate locally: `winget validate <manifest folder>`. On Windows 11 Pro you can also run `.\Tools\SandboxTest.ps1 <manifest folder>` from a clone of winget-pkgs; on Home, install from the manifest on your VM with `winget install --manifest <folder>`.
5. Submit (wingetcreate's `--submit` forks winget-pkgs and opens the PR). **One package version per PR.**
6. Watch the labels. Automated validation runs antivirus scans, a silent install as admin **and** non-admin, and an uninstall check, then a moderator approves.

Requirements that trip first-timers: the `InstallerUrl` must be **HTTPS**, come **directly from your release location** (no redirector or URL shortener), and the file behind it must **never change** (overwrite a release asset and the hash check fails). The installer must install and uninstall cleanly for admin and non-admin users and support non-interactive mode. If the bot adds `Needs-Author-Feedback` and you don't respond within **10 days**, the PR is closed. Microsoft may refuse any submission.

From here on, every release follows [[Desktop App Release Checklist]].

## Sidebar: the same app on Tauri 2

If you want macOS and Linux later, or you already know web UI, the same break reminder maps cleanly onto **Tauri 2** (2.12.7 on 2026-11-18). Full comparison: [[Cross-Platform Desktop Frameworks Compared]].

| Walkthrough step | WPF + Velopack (this note) | Tauri 2 equivalent |
|---|---|---|
| Scaffold | `dotnet new wpf` | `npm create tauri-app@latest` |
| Core logic + tests | `BreakTimer` in Core, xUnit + `FakeTimeProvider` | Rust struct in `src-tauri`, `cargo test` (inject a clock trait) |
| Tray | H.NotifyIcon.Wpf | Tauri `tray-icon` feature (`TrayIconBuilder`) |
| Global hotkey | `RegisterHotKey` | `tauri-plugin-global-shortcut` |
| Single instance | Mutex + named pipe | `tauri-plugin-single-instance` (register it first) |
| Toast | Windows App SDK `AppNotificationManager` | `tauri-plugin-notification` |
| Settings file | JSON in `%LocalAppData%\YourCompany\MyUtility` | `tauri-plugin-store` or JSON in the app data dir |
| Start with Windows | Run key | `tauri-plugin-autostart` |
| Installer | `vpk pack` (Setup.exe, per-user) | `tauri build` (NSIS or MSI bundle) |
| Signing | signtool + Artifact Signing dlib / `--azureTrustedSignFile` | `bundle.windows.signCommand` with `artifact-signing-cli` |
| Auto-update | Velopack `UpdateManager` + GitHub source | `tauri-plugin-updater` + `latest.json` signed with the updater key |
| CI | `release.yml` in [[Desktop Testing Crash Reporting and CI]] | `tauri-apps/tauri-action@v1` workflow in the same note |

Trade-offs in one line each: Tauri gives a much smaller download and real cross-platform builds, but you write Rust plus a web frontend and rely on WebView2 on Windows; WPF gives the native Windows feel, simplest Win32 interop (hotkeys, display APIs) and one language. Plugin names above are from the Tauri 2 plugin list as last read (**unverified** this pass).

## Decision guide

| If… | Then… |
|---|---|
| You are in the US/Canada as an individual, or an org in one of the 12 regions | Artifact Signing Basic; start validation on day one |
| You are an individual anywhere else | OV cert with cloud signing + Microsoft Store listing |
| You need the app on macOS/Linux too | Keep Core portable now; see the Tauri sidebar and [[macOS and Linux Packaging Basics]] |
| Toasts don't work from the installed build | Ship tray-tooltip fallback now, fix the Windows App SDK deployment later |
| You will sell it | Add licensing before v1 ([[Licensing and Anti-Piracy]]), and test the upgrade path from a free version |
| You expect corporate users | Offer an MSI (`vpk` can build one on Windows) and a `--no-telemetry` switch |
| The app grows past three settings | Move to view models and DI ([[MVVM and Dependency Injection]]) before adding features |

## Where things go wrong, step by step

| Step | What usually breaks | Symptom | Fix |
|---|---|---|---|
| 1 Scaffold | SDK roll-forward picks a preview SDK | Odd build errors after installing a preview | `global.json` with `rollForward: latestFeature` and a released SDK band |
| 2 Project file | Two entry points | `CS0017: more than one entry point` | `<StartupObject>MyUtility.App.Program</StartupObject>` |
| 2 Project file | Floating `2.*` versions | Build differs between your PC and CI | Pin exact versions in `Directory.Packages.props` |
| 3 Core | Tests depend on real time | Flaky timer tests | Inject `TimeProvider`; use `FakeTimeProvider` |
| 4 Program.cs | Velopack hook not first | Install/uninstall hangs or the app opens during setup | `VelopackApp.Build().Run()` as the first line of `Main` |
| 4 Program.cs | Mutex released early | Two copies run | Keep `using var mutex` in `Main` |
| 5 Tray | Icon never created / ghost icon | No tray icon, or one that stays after quit | `ForceCreate()` after `FindResource`; `Dispose()` in `OnExit` |
| 6 Hotkey | Conflict with another app | Error 1409 | Show the conflict message; let the user rebind |
| 7 Toasts | Windows App SDK runtime missing, or UI elevated | Toasts work in VS but not on the VM | `asInvoker`; check self-contained properties; tray fallback |
| 7 Settings | Corrupt or hand-edited file | App resets to defaults | Atomic write; `.bad` copy; clamp values |
| 8 Updates | Running from `bin\Debug` | Updates do nothing | Expected (`IsInstalled` is false); test on the VM |
| 9 Pack | `vpk` and NuGet versions differ | Odd update or packaging errors | Same version for both (1.2.161) |
| 10 VM test | Copied file instead of Edge download | No SmartScreen prompt seen | Always download through Edge once per release |
| 11 Signing | Wrong region or eligibility | Validation refused; 403 on sign | Check the eligibility table; use the account's exact endpoint |
| 12 CI | OIDC subject mismatch | `AADSTS700213` from `azure/login` | Credential subject `repo:OWNER/REPO:environment:release`, job `environment: release` |
| 13 Ship | No timestamp | Signature invalid after a few days | `/tr http://timestamp.acs.microsoft.com /td SHA256`; verify step fails the build |
| 14 Update | No previous release at pack time | Only full packages | `vpk download github` before `vpk pack`, same channel |
| 15 winget | Installer not silent, or asset replaced | `Validation-Unattended-Failed`, `Error-Hash-Mismatch` | Silent switch in the manifest; never overwrite assets |

## Troubleshooting the walkthrough

| Symptom | Likely cause | Fix |
|---|---|---|
| `CS0017: more than one entry point` | `StartupObject` missing | Add `<StartupObject>MyUtility.App.Program</StartupObject>` |
| App exits right after start | `ShutdownMode` left at default, or an exception before `Run()` | Set `OnExplicitShutdown`; read `%LocalAppData%\YourCompany\MyUtility\logs` |
| No tray icon | Resource-declared `TaskbarIcon` never created | Call `ForceCreate()` after `FindResource` |
| Ghost tray icon after quit | Icon not disposed | `_tray.Dispose()` in `OnExit` |
| Tray icon hidden in the overflow (^) area | Windows hides new tray icons by default | Expected; tell users how to pin it (Settings > Personalization > Taskbar > Other system tray icons) in first-run |
| Hotkey never fires | Registered on another thread, or another app owns it (1409) | Create `HotkeyService` on the UI thread; show the conflict message; try another combo |
| Hotkey doesn't fire inside one game | The game or its anti-cheat captures input, or it runs elevated | Expected for elevated games (UIPI); see [[Anti-Cheat Compatibility Checklist]] |
| Toasts work in VS, not on the VM | Windows App SDK runtime/Singleton dependency missing, or the process is elevated | Confirm `asInvoker`; check the self-contained properties; install the Windows App SDK runtime in your setup (unverified how with Velopack) or fall back to tray-only alerts |
| Toast click starts a second copy | `NotificationInvoked` subscribed after `Register()` | Subscribe first |
| Second launch does nothing | Pipe listener not started, or the first copy is elevated and the second isn't (`CurrentUserOnly` also checks elevation) | Start the listener before `Run()`; never elevate the UI |
| `Updates` does nothing in Debug | `IsInstalled` is false outside a Velopack install | Expected. Test updates on the VM |
| Update found but no delta | No previous release in `Releases/` at pack time | Keep `vpk download github` before `vpk pack` |
| Update checks fail with 403 from GitHub | Unauthenticated rate limit (60/h per IP) | Check less often; host the feed on your own static storage |
| Run key starts the old version after update | Run value points inside `current\` or an old folder | Point at the root stub, as above |
| "Start with Windows" is on but the app doesn't start | User disabled it in Settings > Apps > Startup (`StartupApproved`) | Read the approved state; show "Disabled in Windows settings" |
| Signing step fails with 403 | Endpoint region doesn't match the account, or Signer role missing | Fix `Endpoint` in `metadata.json`; assign the role on the profile |
| Azure login fails in CI with a subject error | Federated credential subject mismatch | Use the environment subject and `environment: release` |
| Identity validation stuck at "Action Required" | Verified ID step not finished, or email link expired (7 days) | Finish the Authenticator flow; create a new request if the link expired |
| Defender flags the build | New hash, unsigned, or a packer | Sign it, don't use single-file self-extractors, submit to WDSI ([[Antivirus False Positives]]) |
| Smart App Control blocks the app on the VM | Unsigned (or new signed build with no reputation yet) | Sign every release; SAC trusts signed files more than unsigned ones |

## Quick reference

| Thing | Value / command |
|---|---|
| Runtime | .NET 10 LTS, `net10.0-windows10.0.19041.0`, self-contained `win-x64` |
| Install folder | `%LocalAppData%\YourCompany.MyUtility\` (`current\`, `Update.exe`, root stub) |
| User data | `%LocalAppData%\YourCompany\MyUtility\` (`settings.json`, `logs\`) |
| Velopack log | `%LocalAppData%\velopack\velopack_YourCompany.MyUtility.log` |
| Run key | `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, value `MyUtility` |
| Mutex / pipe | `Local\YourCompany.MyUtility` / `YourCompany.MyUtility.pipe` |
| Pack locally | `vpk pack --packId YourCompany.MyUtility --packVersion 0.1.0 --packDir publish --mainExe MyUtility.exe` |
| Timestamp URL | `http://timestamp.acs.microsoft.com` |
| Artifact Signing CLI | `az extension add --name artifact-signing`; `az artifact-signing ...` |
| OIDC subject | `repo:YourCompany/MyUtility:environment:release` |
| Signer role | Artifact Signing Certificate Profile Signer |
| Verify a signature | `signtool verify /pa /all /tw Setup.exe` |
| Release | `git tag v1.0.0; git push origin main --tags` |
| winget | `wingetcreate new <url>` once, then `wingetcreate update <id> --urls <url> --version <v> --submit --token <PAT>` |
| Validate winget manifest | `winget validate <folder>` |

## Checklist
- [ ] Permanent identifiers written down (packId, exe, instance key, winget id, publisher, URL scheme).
- [ ] Signing identity validation started on day one (or OV cert ordered).
- [ ] `BreakTimer` tests pass in CI.
- [ ] `Program.Main` order: Velopack → mutex → logging → UI.
- [ ] Tray icon created and disposed; hotkey conflict handled; toast fallback in place.
- [ ] Settings written atomically and versioned; bad files kept as `.bad`.
- [ ] Unsigned `vpk pack` tested on the clean VM as a standard user (Edge download).
- [ ] Signed `v1.0.0` released; Digital Signatures tab shows publisher + timestamp.
- [ ] `v1.0.1` update proven (manual check and auto-apply on start), delta present.
- [ ] winget PR merged; Store submission sent with a versioned URL.

## Worked example
**Goal:** run the same 15 steps for a **2FA authenticator** (TOTP codes, desktop app) instead of the break reminder, and see which steps change. Use this as a diff, not a second walkthrough.

| Step | Break reminder (above) | 2FA authenticator |
|---|---|---|
| 1 Scaffold | WPF + WPF-UI tray app | WinUI 3 (Windows App SDK 2.x, unpackaged) or WPF; window-first, tray optional |
| 3 Core logic + test | Timer logic with `FakeTimeProvider` | Encrypted secrets file v1 (TOTP seeds), Argon2id KDF, AES-256-GCM, plus RFC 6238 test vectors for the code generator ([[Local Data Storage and Encryption]], [[TOTP Authenticator Build Guide]]) |
| 4 `Program.cs` | Velopack → single instance → logging → UI | Same order, plus logging that can never see seeds or account names, and no crash-report attachments |
| 6 Hotkey | Pause reminders | Quick-search window to copy a code; must not show anything while the app is locked |
| 7 Toast/settings | Break toast | No account names or codes in toasts (they appear in Action Center and screenshots) |
| 8 Updates | Apply on quit | Apply only while locked and idle; re-prompt for the master password after restart |
| 10 Clean VM | Install/upgrade/uninstall | Plus: old secrets file opens after upgrade, backup created, auto-lock, copied codes clear from the clipboard |
| 11 Signing | OV cert or Artifact Signing | Same, and a Store listing matters more: people hesitate to install security software that warns |
| 15 Store/winget | Optional | Strongly recommended |

**The one new piece of code: unlock with Windows Hello** as a convenience after the first master-password unlock. Hello only gates access to a key you stored yourself (for example a DPAPI-wrapped data key, see [[Local Data Storage and Encryption]]); it never replaces the master password.

Not run — check before use.
```csharp
// Requires TargetFramework net10.0-windows10.0.19041.0 or later.
using Windows.Security.Credentials.UI;

public sealed class HelloGate
{
    public async Task<bool> IsAvailableAsync()
        => await UserConsentVerifier.CheckAvailabilityAsync() == UserConsentVerifierAvailability.Available;

    public async Task<bool> VerifyAsync(string reason)
    {
        // In a desktop (non-UWP) app the prompt may need the window handle;
        // see UserConsentVerifierInterop.RequestVerificationForWindowAsync (unverified for .NET 10 projections).
        var result = await UserConsentVerifier.RequestVerificationAsync(reason);
        return result == UserConsentVerificationResult.Verified;
    }
}

// Unlock flow (view model):
// 1. If "Unlock with Windows Hello" is on and IsAvailableAsync() → VerifyAsync("Unlock Authenticator")
// 2. On success, unwrap the stored DPAPI-protected data key and open the secrets file
// 3. On failure, cancel or "not available" → fall back to the master password box
// 4. After N days or a failed Hello attempt, require the master password again
```

**Order of work for a weekend:** steps 1–5 on day one with the encrypted core, the code generator and their tests; steps 6–10 on day two; start step 11 (signing identity) on day one, because validation or certificate issuance is the slowest part.

**First patch release (any app):** after v1.0.0, ship v1.0.1 within a week even if the fix is tiny. It proves the update path on real users' machines while the user count is still small; see [[Auto-Update Options]].

## What great looks like

The walkthrough is done when a stranger can download the app from the website on a clean Windows 11 PC and have this experience:

| Moment | Acceptance bar |
|---|---|
| Download | Signed installer from a stable URL (and winget/Store); hashes published; publisher name shown in any SmartScreen prompt |
| Install | Per-user, no UAC, under 30 seconds, Start-menu entry with the right icon |
| First run | Window appears themed and placed in under ~1.5 s; short onboarding; privacy choices off by default; looks at home on Windows 11 ([[Sleek Desktop App UI References]], [[What Makes a UI Feel Sleek - Patterns and Recipes]]) |
| Daily use | Tray, hotkeys and start-with-Windows behave; keyboard and Narrator work on main flows; idle CPU 0% |
| Update | Next release arrives silently and applies on restart; settings kept; "What's new" shown once |
| Support | Help menu offers diagnostics bundle, log folder, version info and a contact link |
| Uninstall | Clean removal; data kept unless the user chooses otherwise |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Skipping identifiers and signing setup until "later" | Fix identifiers and the signing identity before v1; changing them later strands users |
| Building on .NET 8/9 or an old Windows App SDK | .NET 10 LTS and a serviced Windows App SDK 2.x release |
| Shipping the first release without an updater | The updater must be in v1; otherwise v1 users never get v2 |
| Testing only from Visual Studio | Release build, installed from a browser download on a clean VM |
| Turning on telemetry/crash reporting by default | Opt-in with clear copy |
| Leaving accessibility and high contrast for "polish later" | Built-in controls, names and focus from the first screen |
| Treating the walkthrough as one-off | Copy recurring steps into the release checklist ([[Desktop App Release Checklist]]) |

## Pitfalls
- **Changing the packId, exe name or publisher after v1.** Users end up with two installs, broken shortcuts, or updates that refuse to apply. Decide once.
- **Waiting to start signing until the app is "done".** Validation can take a month; you'll ship unsigned or late.
- **Assuming Artifact Signing is available to you.** Individuals outside the US/Canada can't use it; plan for an OV cert instead.
- **Running the UI elevated** "to make things work". Toasts silently fail, pipes refuse the second instance, and drag-drop from Explorer breaks.
- **Storing data next to the exe.** Velopack replaces `current\` on every update.
- **Testing updates only from Visual Studio.** `IsInstalled` is false there, so nothing happens and you think it works.
- **Overwriting a release asset to fix a typo.** Hashes in winget, SHA256SUMS and the Store listing break. Ship a new version.
- **Opt-out startup.** Making "Start with Windows" default-on (or a Startup-folder shortcut) annoys users and reviewers; keep it an opt-in checkbox.

## What the full template adds on top

When this works end to end, move to [[Desktop Starter Template]]:
- Generic Host with DI, and view models with CommunityToolkit.Mvvm 8.4.2 ([[MVVM and Dependency Injection]]).
- Settings migrations, a privacy scrubber for logs, "Copy diagnostics" ([[Notifications Settings Logging and System Integration]]).
- Opt-in Sentry crash reporting and a FlaUI smoke test ([[Desktop Testing Crash Reporting and CI]]).
- Theme override, Mica, high contrast, a NavigationView shell ([[Modern Windows Look and Fluent Design]]).
- Translations ([[Localisation for Desktop Apps]]) and background workers ([[IPC and Background Workers]]).
- Accessibility beyond names and tab order ([[Accessibility for Desktop Apps]]).

## Key takeaways
- Fix the permanent identifiers (packId, exe name, instance key, publisher) **before** v1.
- Start the signing identity validation on day one; it's the only slow step.
- Program.cs order: Velopack, then single instance, then logging, then UI.
- Test installs and updates as a **standard user on a clean VM**, downloading through Edge.
- Prove v1.0.0 → v1.0.1 auto-update works before you announce anything.

## Feature ideas to reuse
- A `--minimized` start argument, so the Run key starts the app silently in the tray.
- A "Check for updates" tray item that also shows the current version: free support info.
- A fake `TimeProvider` in every timer-based feature, so tests run in milliseconds.
- A one-line `docs/release-notes/<version>.md` per release, fed to `vpk pack --releaseNotes` and shown in a What's-new dialog.
- A "dry-run" release workflow input that skips signing and uploading, for testing CI changes.
- A first-run tip showing how to pin the tray icon out of the overflow area.

## FAQ
**How long does this walkthrough take?** About a weekend for the code, plus however long the signing identity takes (days for an OV certificate, 1–30 business days for Artifact Signing validation). Start signing first.

**Can I skip the clean VM for v1.0.0?** No. It is where per-user installs, Mark-of-the-Web and SmartScreen show their real behaviour. See [[Desktop Testing Crash Reporting and CI]].

**Do I need the Store and winget on day one?** No, but plan the identifiers so you can add them without changing anything. The Store listing removes the SmartScreen warning for Store installs.

**Which signing route for an individual outside the US/Canada (UK, EU, Australia and so on)?** An OV certificate with cloud signing, or register a company and use Artifact Signing as an organisation. Details in [[Code Signing and SmartScreen]].

**Should I start on .NET 11 because it's newer?** No. .NET 11 is STS; stay on .NET 10 LTS (supported to 2028-11-14). .NET 8 and 9 left support on 2026-11-10.

**WPF or WinUI 3 for my first app?** WPF + WPF-UI for a tray utility like this one; WinUI 3 when the app is window-first and should look exactly like Windows 11. See [[Windows Desktop Stack Picks]].

**What if the hotkey I picked is taken?** `RegisterHotKey` fails with error 1409; show a message and let the user rebind. Code in [[Tray Startup Single Instance and Hotkeys]].

**After this walkthrough, what next?** Copy [[Desktop Starter Template]] for the next app and run [[Desktop App Release Checklist]] for every release.

## Unverified / changes fast
- The two Windows App SDK unpackaged property names (`WindowsPackageType`, `WindowsAppSDKSelfContained`) were not re-checked on a fetched page; how to ship the Windows App SDK runtime/Singleton with a Velopack install is **unverified**.
- Using the Velopack root stub in the Run key is an inference from the docs, not a documented feature.
- Velopack Setup.exe's exact silent switch for the winget manifest; default `.slnx` vs `.sln` in .NET 10 SDKs.
- Tauri 2 plugin names in the sidebar (from the plugin list as last read).
- Artifact Signing price ($9.99/month Basic is from Microsoft's SmartScreen page; the pricing page itself showed no figures when fetched); eligibility regions can expand.
- OV certificate prices ($129–$300/yr) and the SSL.com/Certum offers change often.
- Velopack 1.3 features (cross-platform `--azureTrustedSignFile`, release notes on `UpdateManager`, failed-update rollback) are prerelease as of 2026-11.
- GitHub's unauthenticated rate limit (60 requests/hour/IP) and runner image labels.

## Real-world references
- [[Template - WPF Tray Utility]] — the AI Build Kit version of this app's skeleton, written for coding agents.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — the CI used in Step 12, as a template.
- [[Definition of Done Checklists per App Type]] and [[Release Readiness Checklist - Any App]] — what "shipped" means for each app type.
- [[Reference Repos - Windows Desktop Apps]] — open-source tray utilities to compare your result with.
- [[Postmortems - Supply Chain and Update Failures]] — why Steps 11–14 (signing, CI, proving updates) are not optional.
- [[TOTP Authenticator Build Guide]] — the full build guide for the worked example's app type.
- Create a WPF app with .NET: https://learn.microsoft.com/en-us/dotnet/desktop/wpf/get-started/create-app-visual-studio
- Windows Hello `UserConsentVerifier`: https://learn.microsoft.com/en-us/uwp/api/windows.security.credentials.ui.userconsentverifier

## Sources
- https://docs.velopack.io/getting-started/csharp — `VelopackApp.Build().Run()` first in Main
- https://docs.velopack.io/reference/cli/content/vpk-windows — `vpk pack` flags, `--shortcuts`
- https://docs.velopack.io/reference/cs/Velopack/VelopackApp
- https://docs.velopack.io/reference/cs/Velopack/UpdateManager — `IsInstalled`, `UpdatePendingRestart`, `ApplyUpdatesAndRestart`
- https://docs.velopack.io/reference/cs/Velopack.Sources/GithubSource
- https://docs.velopack.io/packaging/operating-systems/windows — install layout, root stub
- https://docs.velopack.io/packaging/deltas — why the previous release is needed
- https://docs.velopack.io/packaging/signing — signing flags; `--azureTrustedSignFile` cross-platform from 1.3 (checked 2026-11)
- https://github.com/velopack/velopack/releases — 1.2.161 stable, 1.3 prerelease (checked 2026-11)
- https://docs.velopack.io/troubleshooting/debugging — log locations
- https://docs.velopack.io/distributing/github-actions
- https://github.com/HavenDV/H.NotifyIcon
- https://wpfui.lepo.co/documentation/getting-started.html
- https://www.nuget.org/packages/WPF-UI — 4.3.0 latest; 4.0.3–4.2.0 deprecated (checked 2026-11)
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — 8.4.2 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey — modifier values, error 1409, F12
- https://learn.microsoft.com/en-us/windows/apps/develop/notifications/app-notifications/app-notifications-dotnet?pivots=wpf
- https://learn.microsoft.com/en-us/windows/windows-app-sdk/api/winrt/microsoft.windows.appnotifications.appnotificationmanager.register
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — 2.0 GA 2026-04-29, 2.7.0 current, 1.8 end of servicing 2026-09-24 (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/api/system.io.pipes.pipeoptions
- https://github.com/serilog/serilog-sinks-file
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 2028-11-14, 10.0.15; .NET 11 STS 2026-11-10; .NET 8/9 ended 2026-11-10 (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/
- https://knowledge.broadcom.com/external/article?articleNumber=368667
- https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart — eligibility regions, individuals US/Canada only, 1–30 business days, `az artifact-signing` commands, endpoints (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/artifact-signing/faq — paid subscription required, no custom CN/O, timestamp health check, no EV (checked 2026-11)
- https://azure.microsoft.com/en-us/pricing/details/artifact-signing/ — Basic 5,000 / Premium 100,000 signatures, profiles per tier (checked 2026-11)
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation — EV no longer bypasses SmartScreen, $9.99/month, Smart App Control note (checked 2026-11)
- https://cabforum.org/2025/11/17/ballot-csc-31-maximum-validity-reduction — 460-day code-signing cap from 2026-03-01
- https://learn.microsoft.com/en-us/windows/package-manager/package/repository — winget submission, validation labels, 10-day rule (checked 2026-11)
- https://github.com/actions/runner-images — `windows-latest` = Windows Server 2025 (checked 2026-11)
- https://v2.tauri.app/release/ — Tauri 2.12.7 (checked 2026-11)
- https://www.ssl.com/certificates/code-signing/buy/

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — visual quality bar for desktop apps
- [[Desktop Starter Template]] — the production version of this app
- [[Desktop Testing Crash Reporting and CI]] — the full workflows and VM recipe
- [[Code Signing and SmartScreen]] · [[Packaging and Installers]] · [[Auto-Update Options]] · [[Antivirus False Positives]]
- [[Tray Startup Single Instance and Hotkeys]] · [[Notifications Settings Logging and System Integration]] · [[IPC and Background Workers]]
- [[Windows Desktop Stack Picks]] · [[Cross-Platform Desktop Frameworks Compared]] · [[macOS and Linux Packaging Basics]]
- [[Windows Paths Registry and Protocol Handlers Reference]] · [[Accessibility for Desktop Apps]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[TOTP Authenticator Build Guide]]
- [[Desktop App Release Checklist]] · [[Desktop App Engineering MOC]]
