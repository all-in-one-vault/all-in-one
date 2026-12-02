---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, desktop, system-integration]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Complete C# (WPF/WinUI 3), Tauri 2 and Electron code for a tray icon, opt-in run-at-startup, single instance with argument hand-off, and conflict-aware global hotkeys on Windows, plus quiet mode while gaming and brief macOS/Linux equivalents."
use-when: ["building a tray utility that lives in the notification area", "making an app start with Windows without nagging", "stopping a second copy opening and forwarding its file or myapp:// link to the first", "adding a rebindable global hotkey that survives conflicts", "suppressing prompts while a full-screen game runs"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, tauri, rust, electron, win32]
level: intermediate
verified: 2026-11-27
---

# Tray Startup Single Instance and Hotkeys

A utility feels like a utility when it does four things. It lives in the tray, it starts with Windows, it never opens twice, and it answers a global hotkey. The code here is C# first (WPF + WPF-UI 4.3.0 is the default from [[Desktop Starter Template]]), with notes for WinUI 3 on Windows App SDK 2.x, full Tauri 2 versions, Electron equivalents and short macOS/Linux notes.

> [!summary] TL;DR
> - **Tray:** `H.NotifyIcon.Wpf` (or `WPF-UI.Tray` 4.3.0 for a plain menu) with `ShutdownMode="OnExplicitShutdown"`. Hide-to-tray is opt-in, light/dark icons follow the *taskbar* theme, and **Quit disposes the icon** so no ghost icon is left.
> - **Startup:** opt-in only. Unpackaged (Velopack/Inno): an `HKCU\...\Run` value pointing at the Velopack root stub with `--minimized`. MSIX: the `windows.startupTask` extension plus `StartupTask`, and the user's "disabled" choice always wins.
> - **Single instance:** a per-user, per-session `Local\` mutex plus a `PipeOptions.CurrentUserOnly` named pipe that carries length-prefixed JSON args. The *second* instance calls `AllowSetForegroundWindow(firstPid)`. WinUI 3 uses `AppInstance.FindOrRegisterForKey` + `RedirectActivationToAsync`.
> - **Hotkeys:** `RegisterHotKey` on a message-only window with `MOD_NOREPEAT` (`0x4000`). Handle `ERROR_HOTKEY_ALREADY_REGISTERED` (1409), block F12, avoid Win-key defaults, never use low-level keyboard hooks.
> - **Quiet mode:** `SHQueryUserNotificationState` returns `QUNS_BUSY` / `QUNS_RUNNING_D3D_FULL_SCREEN` while a game is full screen. Defer toasts, update prompts and "what's new".
> - **Baseline (checked 2026-11-27):** .NET 10 LTS (supported to 2028-11-14). .NET 11 (STS) shipped 2026-11-10 but stay on 10 for a paid app. .NET 8 and 9 ended 2026-11-10. Windows App SDK 2.7.0, Tauri 2.12.7, Electron 45.5.0, Velopack 1.2.161.

## Use this note when

- You are building a tray app, a background helper, a gaming utility with a hotkey, or anything that should be "always there but out of the way".
- A second launch (double-click, file association, `myapp://` link, Start menu) must reach the running copy instead of starting a new one.
- You need to know which Win32 API, message or registry key does what (see the Quick reference).

Read something else when:
- You need toasts, settings storage, logging, UAC, services, file associations or deep-link *parsing*: [[Notifications Settings Logging and System Integration]].
- You need a richer pipe protocol, an elevated helper or background workers: [[IPC and Background Workers]].
- You are wiring these services into DI and view models: [[MVVM and Dependency Injection]].
- You want the whole thing assembled end to end: [[From Zero to Shipped Walkthrough]].
- You want the product view (what a tray utility should do, examples): [[Tray Utilities and Background Helpers Build Guide]].
- You need the full table of registry keys and known folders: [[Windows Paths Registry and Protocol Handlers Reference]].
- You are choosing between Tauri, Electron and Avalonia for cross-platform: [[Cross-Platform Desktop Frameworks Compared]].

> Target: `net10.0-windows10.0.19041.0`. .NET 10 is the current LTS (support ends 2028-11-14). **.NET 8 and .NET 9 both went out of support on 2026-11-10.** .NET 11 is an STS release (shipped 2026-11-10). All code below also compiles on 8/9 if you are stuck on an old project, but don't ship a new paid app on an unsupported runtime.

---

## 0. How the pieces fit

```mermaid
flowchart LR
    A[Program.Main] --> B{SingleInstance.TryAcquire}
    B -- second instance --> C[Send args over pipe<br/>AllowSetForegroundWindow<br/>exit 0]
    B -- first instance --> D[VelopackApp.Build().Run()]
    D --> E[Build Generic Host<br/>Serilog, settings, services]
    E --> F[App.xaml<br/>ShutdownMode=OnExplicitShutdown]
    F --> G[TrayService]
    F --> H[HotkeyService<br/>message-only window]
    F --> I[StartupService<br/>HKCU Run / StartupTask]
    B -. pipe server .-> J[ActivationListener] --> K[ShowMain + handle args]
```

The usual order inside `Main`:
1. `VelopackApp.Build().Run()` comes first, because Velopack's install, update and uninstall hooks must run before anything else. A hook run exits the process.
2. Then the single-instance check.
3. Then the host, then the UI.

The Velopack docs only require the first step; the rest of the order is a recommendation. (The flowchart above draws the single-instance check first for readability; in code, Velopack's `Run()` is the first line, as in `Program.cs` below.)

---

## 1. System tray app (WPF)

### Behaviour checklist
- Closing the window (X) **hides to tray only if the user opted in**. The first time, show a toast: "My Utility is still running in the notification area."
- Left-click toggles the main window or a flyout. Right-click opens a menu: Open, two or three quick actions, Settings, **Quit**.
- The icon must look right on **light and dark taskbars** and at 100–200% scaling.
- The tooltip shows state ("Profile: Gaming, 144 Hz"). Keep it short. Windows truncates long tooltips (the exact limit is in `NOTIFYICONDATA`, 128 chars for `szTip`, from memory).
- New icons land in the **overflow** area by default, and only the user can promote them to the visible taskbar (Microsoft's notification-area docs). Tell users how in onboarding. Never nag.
- **Quit really quits**: dispose the tray icon (or a ghost icon lingers until hover), unregister hotkeys, flush logs, stop the host.

### Library choice

| Library | Package | Notes |
|---|---|---|
| **H.NotifyIcon** | `H.NotifyIcon.Wpf` (also `.WinUI`, `.Uno`) | Fork of the classic Hardcodet NotifyIcon. XAML `TaskbarIcon`, popups, and an **Efficiency Mode** API. Used below |
| **WPF-UI tray** | `WPF-UI.Tray` 4.3.0 (net8.0-windows / net462, runs on net10.0-windows) | `Wpf.Ui.Tray.Controls.NotifyIcon` with `TooltipText`, `Icon`, `Menu`, `FocusOnLeftClick`, `MenuOnRightClick`, click events. Fine if you already use WPF-UI and need only a menu |
| WinForms `NotifyIcon` | built in (`<UseWindowsForms>true</UseWindowsForms>`) | Works, but pulls in WinForms and gives a non-Fluent menu. Fallback only |
| Raw `Shell_NotifyIconW` | P/Invoke | Full control (`NOTIFYICON_VERSION_4`, `NIN_KEYSELECT`, balloon flags). Only if you are writing your own wrapper or using C++ |

WPF-UI.Tray in one block, for comparison:

Not run — check before use.
```xml
<!-- xmlns:tray="clr-namespace:Wpf.Ui.Tray.Controls;assembly=Wpf.Ui.Tray" -->
<tray:NotifyIcon TooltipText="My Utility" Icon="pack://application:,,,/Assets/tray-dark.png"
                 FocusOnLeftClick="True" MenuOnRightClick="True">
  <tray:NotifyIcon.Menu>
    <ContextMenu>
      <MenuItem Header="Open" Click="Open_Click"/>
      <MenuItem Header="Quit" Click="Quit_Click"/>
    </ContextMenu>
  </tray:NotifyIcon.Menu>
</tray:NotifyIcon>
```
The `clr-namespace` string is built from the documented namespace and assembly name. Check it against the WPF-UI samples.

### Full skeleton: H.NotifyIcon.Wpf

**MyUtility.App.csproj (relevant bits)**

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
    <UseWPF>true</UseWPF>
    <Nullable>enable</Nullable>
    <ApplicationManifest>app.manifest</ApplicationManifest>
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>
    <StartupObject>MyUtility.App.Program</StartupObject>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="H.NotifyIcon.Wpf" Version="*" />        <!-- pin a real version -->
    <PackageReference Include="WPF-UI" Version="4.3.0" />
    <PackageReference Include="Velopack" Version="1.2.161" />
    <PackageReference Include="Microsoft.Extensions.Hosting" Version="10.*" />
    <Resource Include="Assets\tray-light.ico;Assets\tray-dark.ico" />
  </ItemGroup>
</Project>
```
With central package management ([[Desktop Starter Template]]) the versions move to `Directory.Packages.props`. Never ship `Version="*"`: pin the H.NotifyIcon version you tested.

**App.xaml** sets `ShutdownMode="OnExplicitShutdown"`. Without it, WPF exits when the last window closes, and a hidden-to-tray app has no open windows.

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
        <MenuItem Header="_Open My Utility" Click="TrayOpen_Click" FontWeight="SemiBold"/>
        <Separator/>
        <MenuItem Header="Profile: _Gaming" Click="TrayProfileGaming_Click"/>
        <MenuItem Header="Profile: _Desktop" Click="TrayProfileDesktop_Click"/>
        <Separator/>
        <MenuItem Header="_Settings" Click="TraySettings_Click"/>
        <MenuItem Header="_Quit" Click="TrayQuit_Click"/>
      </ContextMenu>

      <tb:TaskbarIcon x:Key="TrayIcon"
                      ToolTipText="My Utility"
                      IconSource="/Assets/tray-dark.ico"
                      ContextMenu="{StaticResource TrayMenu}"
                      MenuActivation="RightClick" />
    </ResourceDictionary>
  </Application.Resources>
</Application>
```
`MenuActivation` and `IconSource` come from the H.NotifyIcon README. The underscores give each menu item an access key for keyboard users (see section 6).

**App.xaml.cs**

Not run — check before use.
```csharp
using System.Windows;
using H.NotifyIcon;
using H.NotifyIcon.EfficiencyMode;          // namespace for EfficiencyModeUtilities (check package)
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace MyUtility.App;

public partial class App : Application
{
    private readonly IHost _host;
    private TaskbarIcon? _tray;
    private MainWindow? _main;
    private bool _quitting;

    public App(IHost host) { _host = host; InitializeComponent(); }

    protected override async void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        await _host.StartAsync();

        _tray = (TaskbarIcon)FindResource("TrayIcon");
        _tray.ForceCreate(enablesEfficiencyMode: false);   // create the icon even with no window
        _tray.TrayLeftMouseUp += (_, _) => ToggleMain();   // event name from the Hardcodet API (unverified for H.NotifyIcon)
        TrayIconTheme.Apply(_tray);                        // light/dark icon, below
        TrayIconTheme.WatchForChanges(_tray);

        var settings = _host.Services.GetRequiredService<ISettingsStore>().Current;
        bool minimized = e.Args.Contains("--minimized");
        if (!minimized) ShowMain();
    }

    public void ShowMain()
    {
        _main ??= CreateMainWindow();
        if (_main.WindowState == WindowState.Minimized) _main.WindowState = WindowState.Normal;
        _main.Show(disableEfficiencyMode: true);           // H.NotifyIcon extension
        _main.Activate();
        Foreground.Bring(_main);                           // section 3
    }

    private void ToggleMain()
    {
        if (_main is { IsVisible: true, IsActive: true }) HideMain();
        else ShowMain();
    }

    private void HideMain() => _main?.Hide(enableEfficiencyMode: true);

    private MainWindow CreateMainWindow()
    {
        var w = _host.Services.GetRequiredService<MainWindow>();
        w.Closing += (_, args) =>
        {
            var s = _host.Services.GetRequiredService<ISettingsStore>().Current;
            if (_quitting || !s.CloseToTray) return;      // let it close
            args.Cancel = true;
            HideMain();
            _host.Services.GetRequiredService<INotificationService>().ShowOnce(
                "still-in-tray", "My Utility is still running", "Find it in the notification area. Change this in Settings.");
        };
        w.Closed += (_, _) => _main = null;                // allow re-create (saves RAM, see section 7)
        return w;
    }

    private void TrayOpen_Click(object s, RoutedEventArgs e) => ShowMain();
    private void TraySettings_Click(object s, RoutedEventArgs e) { ShowMain(); _main!.Navigate("settings"); }
    private void TrayProfileGaming_Click(object s, RoutedEventArgs e) => _host.Services.GetRequiredService<IProfileService>().Apply("gaming");
    private void TrayProfileDesktop_Click(object s, RoutedEventArgs e) => _host.Services.GetRequiredService<IProfileService>().Apply("desktop");
    private void TrayQuit_Click(object s, RoutedEventArgs e) => _ = QuitAsync();

    public async Task QuitAsync()
    {
        _quitting = true;
        _main?.Close();
        _tray?.Dispose();                                  // removes the icon immediately
        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        await _host.StopAsync(cts.Token);                  // hotkeys, pipe server, workers stop here
        _host.Dispose();
        Shutdown();
    }
}
```
Two things this skeleton assumes from other notes: `HandleArgs(string[])` (route a file path, `--show-settings` or a validated deep link; parser in [[Notifications Settings Logging and System Integration]]) and `DisposeTrayIcon()` for the crash handler. Add both to `App`.

**Program.cs** (custom `Main`, so set `<StartupObject>` and remove `StartupUri` from App.xaml)

Not run — check before use.
```csharp
namespace MyUtility.App;

public static class Program
{
    [STAThread]
    public static int Main(string[] args)
    {
        Velopack.VelopackApp.Build()
            .OnBeforeUninstallFastCallback(_ => StartupService.RemoveRunKeyStatic())   // clean the Run key on uninstall
            .Run();

        using var single = new SingleInstance("YourCompany.MyUtility");
        if (!single.TryAcquire())
        {
            single.SendToFirstInstance(args);               // also grants foreground rights
            return 0;
        }

        var host = HostFactory.Build(args);                 // Serilog, settings, services: see the Notifications note
        var app = new App(host);
        single.StartListening(a => app.Dispatcher.InvokeAsync(() => { app.ShowMain(); app.HandleArgs(a); }));
        return app.Run();
    }
}
```
The Velopack hook names (`OnBeforeUninstallFastCallback`, `OnFirstRun`, `OnAfterUpdateFastCallback`) come from the Velopack C# reference. The fast callbacks are Windows-only and have time limits of about 15–30 s, so keep them tiny.

### Light/dark tray icons
The **taskbar** theme can differ from the **app** theme. Windows lets users choose "Dark Windows mode, light app mode".
- `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize\SystemUsesLightTheme` covers the taskbar and Start. It is 0 for a dark taskbar, so pick the white glyph.
- `AppsUseLightTheme` covers apps.

Both registry value names are long-standing but undocumented (from memory). A theme switch also broadcasts `WM_SETTINGCHANGE` with `lParam` pointing at the string `ImmersiveColorSet` (from memory); WPF surfaces it through `SystemEvents.UserPreferenceChanged`.

Not run — check before use.
```csharp
using Microsoft.Win32;

public static class TrayIconTheme
{
    const string Key = @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";

    public static bool TaskbarIsLight()
    {
        using var k = Registry.CurrentUser.OpenSubKey(Key);
        return k?.GetValue("SystemUsesLightTheme") is int v && v == 1;
    }

    public static void Apply(TaskbarIcon tray)
    {
        var uri = TaskbarIsLight() ? "pack://application:,,,/Assets/tray-dark.ico"   // dark glyph on light taskbar
                                   : "pack://application:,,,/Assets/tray-light.ico";
        tray.IconSource = new System.Windows.Media.Imaging.BitmapImage(new Uri(uri));
    }

    public static void WatchForChanges(TaskbarIcon tray) =>
        SystemEvents.UserPreferenceChanged += (_, e) =>
        {
            if (e.Category == UserPreferenceCategory.General)            // theme flips arrive as General
                tray.Dispatcher.Invoke(() => Apply(tray));
        };
}
```
Also handle high contrast: use a plain monochrome glyph that follows the contrast theme, or keep the dark/light pair but make sure it has a solid outline. `SystemParameters.HighContrast` tells you when contrast themes are on. More in [[Modern Windows Look and Fluent Design]] and [[Accessibility for Desktop Apps]].

`SystemEvents.UserPreferenceChanged` is a **static** event: unsubscribe on Quit or it keeps the tray object alive (see section 7).

**Icon sizes:**
- Microsoft's old Win7-era UX guide asks for 16, 20 and 24 px versions.
- The current `NOTIFYICONDATA` docs say to provide 16 and 32 px and load with `LoadIconMetric`.
- Ship one `.ico` containing 16, 20, 24, 32, 40 and 48 px, drawn pixel-snapped at 16 and 24.

### Tray icon state design

| State | Glyph | Tooltip example |
|---|---|---|
| Idle | Plain monochrome glyph | "My Utility" |
| Active (profile applied) | Glyph + small dot | "My Utility, Gaming profile active" |
| Needs attention (update ready, error) | Glyph + amber badge | "My Utility, update ready. Click to restart" |
| Paused / quiet mode | Hollow or dimmed glyph | "My Utility, paused while gaming" |

Colour alone is not enough: the tooltip must say the state too, because Narrator reads the tooltip and colour-blind users can't rely on a dot colour.

### Efficiency mode
H.NotifyIcon exposes three calls:
- `TaskbarIcon.ForceCreate(enablesEfficiencyMode: true)`
- `EfficiencyModeUtilities.SetEfficiencyMode(bool)`
- `Window.Hide(enableEfficiencyMode: true)` / `Show(disableEfficiencyMode: true)`

Efficiency mode lowers the process priority and asks the OS to schedule it on efficient cores. Task Manager shows the leaf icon. Under the hood this is EcoQoS via `SetProcessInformation(ProcessPowerThrottling)` plus a lower priority class (from memory).
- **Use it** for a tray app that sits idle.
- **Turn it off** while the app does real work, such as applying a profile or a gaming overlay that must react instantly. A throttled tray app can feel laggy on hotkeys.

### WinUI 3 variant
- Use `H.NotifyIcon.WinUI` (`xmlns:tb="using:H.NotifyIcon"`). The `TaskbarIcon` API is the same.
- WinUI has no `ShutdownMode`. The process stays alive while a window exists, so for hide-to-tray, **hide** the window with `AppWindow.Hide()` rather than closing it.
- Intercept closing with `AppWindow.Closing` and set `args.Cancel = true`.
- Shut down explicitly with `Application.Current.Exit()` after disposing the tray icon.
- Whether `ContextFlyout` (WinUI-style menu) is supported on the tray icon wasn't confirmed in the README. Test it, or fall back to `ContextMenu`.
- Windows App SDK 2.x is the current line: 2.0 went GA on 2026-04-29 and moved to Semantic Versioning, and the current stable patch is **2.7.0** (2026-11-17), serviced until 2027-04-29. 1.8 left servicing on 2026-09-24, so move 1.x projects to 2.x.

### Tauri 2 tray (complete)
`Cargo.toml`: `tauri = { version = "2", features = ["tray-icon"] }` (current crate: 2.12.7, 2026-11-18).

Not run — check before use.
```rust
use tauri::{
    menu::{Menu, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager, WindowEvent,
};

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let open = MenuItem::with_id(app, "open", "Open My Utility", true, None::<&str>)?;
            let settings = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let sep = PredefinedMenuItem::separator(app)?;
            let menu = Menu::with_items(app, &[&open, &sep, &settings, &quit])?;

            TrayIconBuilder::with_id("main-tray")
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("My Utility")                     // tooltip builder method not on the docs page (unverified)
                .menu(&menu)
                .show_menu_on_left_click(false)            // left click toggles the window instead
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "open" => show_main(app),
                    "settings" => { show_main(app); let _ = app.emit("navigate", "settings"); }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        show_main(tray.app_handle());
                    }
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                // hide to tray (check the user's setting first in a real app)
                let _ = window.hide();
                api.prevent_close();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running app");
}

fn show_main(app: &tauri::AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}
```
- `app.emit` needs `use tauri::Emitter;`.
- Tray **events are not emitted on Linux** (the docs say so), which doesn't matter for a Windows-first app.
- `PredefinedMenuItem::separator` and `on_window_event` / `prevent_close` are standard Tauri 2 APIs but aren't shown on the tray page (unverified there).
- Older tutorials call `show_menu_on_left_click` `menu_on_left_click`; the rename happened during 2.x (unverified which minor). Use whichever your installed version compiles.

### Electron tray (for comparison)
Electron 45.5.0 (2026-11-24) is the current stable line.

Not run — check before use.
```js
// main.js
const { app, Tray, Menu, nativeTheme, BrowserWindow } = require('electron');
let tray, win;

app.whenReady().then(() => {
  tray = new Tray(nativeTheme.shouldUseDarkColors ? 'assets/tray-light.ico' : 'assets/tray-dark.ico');
  tray.setToolTip('My Utility');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open My Utility', click: () => showMain() },
    { type: 'separator' },
    { label: 'Settings', click: () => { showMain(); win.webContents.send('navigate', 'settings'); } },
    { label: 'Quit', click: () => { app.isQuitting = true; app.quit(); } },
  ]));
  tray.on('click', () => showMain());
});

function showMain() {
  if (!win) {
    win = new BrowserWindow({ width: 900, height: 600, show: false });
    win.loadFile('index.html');
    win.on('close', e => { if (!app.isQuitting) { e.preventDefault(); win.hide(); } });
  }
  win.show(); win.focus();
}
app.on('window-all-closed', e => e.preventDefault());   // stay alive in the tray
```
- Keep a module-level reference to `tray`, or the garbage collector removes the icon.
- `nativeTheme.shouldUseDarkColors` follows the *app* theme, not the taskbar. For the taskbar theme on Windows you still read `SystemUsesLightTheme` (for example with a small native module or `reg query`).

---

## 2. Run at startup

**Make it opt-in.** Put a checkbox in onboarding and Settings, unchecked by default in the installer. Start minimised to the tray with `--minimized`.

| Install type | Mechanism | Who controls it |
|---|---|---|
| Velopack / Inno / NSIS (unpackaged) | `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` value | Your app writes it. The user can also disable it in Task Manager > Startup apps, which leaves your value in place but marks it disabled elsewhere |
| Velopack, always-on | `vpk pack --shortcuts Desktop,StartMenuRoot,Startup` puts a shortcut in the Startup folder | Created at install and removed on uninstall. It is **not opt-in**, so don't use it for a paid utility unless it's the core feature |
| MSIX / Store | `windows.startupTask` manifest extension + `StartupTask` API | The user can disable it in Settings or Task Manager. Read the state back |
| Unpackaged + Windows App SDK | `ActivationRegistrationManager.RegisterForStartupActivation(taskId, exePath)` (from memory, check the signature) | Same Task Manager / Settings controls. Lets you detect `ExtendedActivationKind.StartupTask` |
| Needs admin at boot | **Don't.** Use a service or a scheduled task "at logon, highest privileges" for the privileged part only | — |

### Unpackaged (Velopack) StartupService
Velopack installs to this layout:
```
%LocalAppData%\YourCompany.MyUtility\
  MyUtility.exe          <- stub
  Update.exe
  current\MyUtility.exe  <- real exe, replaced on every update
```
The docs describe the root `MyUtility.exe` as a small stub that launches the real exe, so that launchers can point at a path that survives updates. **Pointing the Run key at the stub is my inference** from that stated purpose. Velopack's docs don't mention Run keys. (Velopack 1.3 prereleases add a `--noStub` option that omits the stub; if you use it, point the Run key at `current\MyUtility.exe` and rewrite it after every update.)

Not run — check before use.
```csharp
using Microsoft.Win32;

public sealed class StartupService
{
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    const string ValueName = "YourCompany.MyUtility";

    // Velopack: %LocalAppData%\{packId}\MyUtility.exe (stub). Fallback: the running exe (portable/dev).
    public static string LauncherPath()
    {
        var exeDir = AppContext.BaseDirectory.TrimEnd('\\');            // ...\current
        var parent = Directory.GetParent(exeDir)?.FullName;
        var stub = parent is null ? null : Path.Combine(parent, "MyUtility.exe");
        return stub is not null && File.Exists(stub) && Path.GetFileName(exeDir) == "current"
            ? stub
            : Environment.ProcessPath!;
    }

    public bool IsEnabled()
    {
        using var k = Registry.CurrentUser.OpenSubKey(RunKey);
        return k?.GetValue(ValueName) is string s && s.Contains(LauncherPath(), StringComparison.OrdinalIgnoreCase);
    }

    public void SetEnabled(bool on)
    {
        using var k = Registry.CurrentUser.CreateSubKey(RunKey, writable: true);
        if (on) k.SetValue(ValueName, $"\"{LauncherPath()}\" --minimized");
        else k.DeleteValue(ValueName, throwOnMissingValue: false);
    }

    public static void RemoveRunKeyStatic()
    {
        using var k = Registry.CurrentUser.OpenSubKey(RunKey, writable: true);
        k?.DeleteValue(ValueName, throwOnMissingValue: false);
    }
}
```
- Call `SetEnabled(true)` again after each update (in `OnAfterUpdateFastCallback` or on first launch of a new version) **only if the user had it on**. That repairs the path if it ever changed, and is cheap.
- **Portable builds:** never write the Run key automatically. A USB-stick path will break.
- Task Manager's "Disabled" state for Run entries is stored separately under `...\Explorer\StartupApproved\Run` (from memory, unverified). Don't fight it. If the user disabled you there, show "Disabled in Task Manager" in Settings rather than re-enabling.
- Always quote the path in the Run value. An unquoted path with spaces is a classic hijack vector and also simply fails to launch.

### MSIX / Store: StartupTask
Manifest (packaged desktop app):

Not run — check before use.
```xml
<Package xmlns:uap5="http://schemas.microsoft.com/appx/manifest/uap/windows10/5" ...>
  <Applications>
    <Application ...>
      <Extensions>
        <uap5:Extension Category="windows.startupTask" Executable="MyUtility.exe" EntryPoint="Windows.FullTrustApplication">
          <uap5:StartupTask TaskId="MyUtilityStartup" Enabled="false" DisplayName="My Utility" />
        </uap5:Extension>
      </Extensions>
    </Application>
  </Applications>
</Package>
```

Not run — check before use.
```csharp
using Windows.ApplicationModel;

public async Task<string> SetStartupAsync(bool on)
{
    var task = await StartupTask.GetAsync("MyUtilityStartup");
    if (!on) { task.Disable(); return "Off"; }
    return task.State switch
    {
        StartupTaskState.Enabled => "On",
        StartupTaskState.Disabled => (await task.RequestEnableAsync()) == StartupTaskState.Enabled ? "On" : "Off",
        StartupTaskState.DisabledByUser => "Turned off in Task Manager or Settings > Startup. Turn it on there.",
        StartupTaskState.DisabledByPolicy => "Blocked by your organisation's policy.",
        _ => "Unknown"
    };
}
```
Microsoft's docs make these points:
- For packaged *desktop* apps, `RequestEnableAsync` shows **no consent dialog**.
- `Enabled="true"` in the manifest pre-enables the task, but the user must still launch the app once.
- If the user disabled the task, your call **cannot override** that.

The app is not passed `--minimized` this way. Detect a startup launch through the activation kind instead, using `AppInstance.GetActivatedEventArgs()` and `ExtendedActivationKind.StartupTask` in the Windows App SDK (enum name from memory, unverified). Treat a startup activation exactly like `--minimized`: tray only, no window.

### Tauri autostart

Not run — check before use.
```bash
npm run tauri add autostart     # adds tauri-plugin-autostart + @tauri-apps/plugin-autostart
```

Not run — check before use.
```rust
#[cfg(desktop)]
{
    use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
    app.handle().plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec!["--minimized"])))?;
    // Only when the user ticks the box:
    // app.autolaunch().enable()?;  app.autolaunch().is_enabled()?;  app.autolaunch().disable()?;
}
```
Capabilities: `autostart:allow-enable`, `autostart:allow-disable`, `autostart:allow-is-enabled`. On Windows the plugin writes a Run-key style entry (it wraps the `auto-launch` crate, from memory), so the Task Manager rules above apply.

### Electron login item

Not run — check before use.
```js
// Only after the user opts in
app.setLoginItemSettings({ openAtLogin: true, args: ['--minimized'] });
const { openAtLogin } = app.getLoginItemSettings({ args: ['--minimized'] });
```
On Windows, pass the same `args` to `getLoginItemSettings` or it reports the wrong state (from memory). Squirrel-installed Electron apps launch through `Update.exe`, so check the `path` option in the Electron docs if you use Squirrel.

### macOS and Linux in brief
- **macOS:** use `SMAppService.mainApp.register()` (macOS 13+) for "Open at Login"; the user sees and controls it in System Settings > General > Login Items. Older `LaunchAgent` plists in `~/Library/LaunchAgents` still work and are what Tauri's `MacosLauncher::LaunchAgent` uses. Tray-only apps set `LSUIElement` to `true` in `Info.plist` so they have no Dock icon.
- **Linux:** the XDG Autostart spec. Write `~/.config/autostart/myutility.desktop` with `Exec=/path/to/myutility --minimized` and `X-GNOME-Autostart-enabled=true`. Delete the file to disable it. Flatpak apps should use the Background portal instead (unverified details).
- Packaging for both is in [[macOS and Linux Packaging Basics]].

---

## 3. Single instance (with argument hand-off)

A second launch should **bring the first window forward and hand over its arguments**. Typical arguments are a file path, a `myapp://` link, or `--show-settings`. Without this, file associations and deep links open a second copy that fights over the settings file and the hotkeys.

```mermaid
sequenceDiagram
    participant U as User / Explorer
    participant B as Instance B (new)
    participant A as Instance A (running)
    U->>B: launch MyUtility.exe "myapp://open?profile=gaming"
    B->>B: Mutex Local\YourCompany.MyUtility-{sid} exists?
    alt mutex acquired
        B->>B: become first instance, start pipe server
    else already owned
        B->>A: connect pipe (timeout 2 s)
        B->>B: AllowSetForegroundWindow(A.pid)
        B->>A: [len][{"args":[...],"cwd":"..."}]
        A-->>B: [len][{"ok":true}]
        B->>B: exit 0
        A->>A: Dispatcher: ShowMain(), SetForegroundWindow, HandleArgs()
    end
```

### Which single-instance mechanism

| Stack | Mechanism | Arg hand-off | Notes |
|---|---|---|---|
| WPF / WinForms / console (.NET) | Named mutex + named pipe (below) | Your JSON over the pipe | Works packaged or not, no extra dependency |
| WinUI 3 / any app using Windows App SDK | `AppInstance.FindOrRegisterForKey` + `RedirectActivationToAsync` | `AppActivationArguments` (launch, file, protocol, toast, startup) | Microsoft's pattern; trimming can break it |
| Tauri 2 | `tauri-plugin-single-instance` (register first) | `argv` + `cwd` in the callback | Add the `deep-link` feature for `myapp://` |
| Electron | `app.requestSingleInstanceLock()` + `second-instance` event | `commandLine`, `workingDirectory`, `additionalData` | Quit immediately when the lock fails |
| Avalonia / cross-platform .NET | Mutex + pipe on Windows; Unix domain socket or a lock file + socket elsewhere | Your protocol | .NET named pipes on Unix are Unix domain sockets |

### Complete `SingleInstance` class (WPF / any .NET)

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.IO.Pipes;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Text.Json;

public sealed class SingleInstance : IDisposable
{
    private readonly string _mutexName;
    private readonly string _pipeName;
    private Mutex? _mutex;
    private bool _owns;
    private CancellationTokenSource? _cts;

    public SingleInstance(string appId)
    {
        // Per user AND per session. Local\ scopes the mutex to the session; pipes are machine-wide,
        // so the pipe name must include the user SID + session id or a second logged-in user collides.
        var sid = WindowsIdentity.GetCurrent().User!.Value;
        var session = System.Diagnostics.Process.GetCurrentProcess().SessionId;
        var suffix = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(
                        System.Text.Encoding.UTF8.GetBytes($"{sid}|{session}")))[..16];
        _mutexName = $@"Local\{appId}-{suffix}";
        _pipeName = $"{appId}-{suffix}";
    }

    public bool TryAcquire()
    {
        _mutex = new Mutex(initiallyOwned: false, _mutexName);
        try
        {
            _owns = _mutex.WaitOne(0);
        }
        catch (AbandonedMutexException)
        {
            // The previous owner died while holding it (crash, kill). We now own it.
            _owns = true;
        }
        return _owns;
    }

    // ---------- second instance ----------
    public bool SendToFirstInstance(string[] args)
    {
        try
        {
            using var client = new NamedPipeClientStream(".", _pipeName, PipeDirection.InOut,
                PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            client.Connect(timeout: 2000);

            // Let the first instance take focus. We are the foreground process (the user just launched us),
            // so we are allowed to grant this.
            if (Native.GetNamedPipeServerProcessId(client.SafePipeHandle, out uint pid))
                Native.AllowSetForegroundWindow(pid);
            else
                Native.AllowSetForegroundWindow(Native.ASFW_ANY);

            var payload = JsonSerializer.SerializeToUtf8Bytes(new ActivationMessage(args, Environment.CurrentDirectory));
            Frame.Write(client, payload);
            var reply = Frame.Read(client, maxBytes: 1024);
            return reply is not null;
        }
        catch (TimeoutException)
        {
            // First instance is hung or still starting. Tell the user rather than silently doing nothing.
            Native.MessageBox(IntPtr.Zero, "My Utility is already running but not responding.", "My Utility", 0x30);
            return false;
        }
        catch (IOException) { return false; }
        catch (UnauthorizedAccessException) { return false; }   // e.g. first instance runs elevated (see gotchas)
    }

    // ---------- first instance ----------
    public void StartListening(Action<string[]> onActivated)
    {
        _cts = new CancellationTokenSource();
        var ct = _cts.Token;
        _ = Task.Run(async () =>
        {
            while (!ct.IsCancellationRequested)
            {
                try
                {
                    await using var server = new NamedPipeServerStream(_pipeName, PipeDirection.InOut,
                        maxNumberOfServerInstances: 1, PipeTransmissionMode.Byte,
                        PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
                    await server.WaitForConnectionAsync(ct);

                    using var readCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
                    readCts.CancelAfter(TimeSpan.FromSeconds(2));         // a stuck client can't block us
                    var bytes = await Frame.ReadAsync(server, maxBytes: 32 * 1024, readCts.Token);
                    if (bytes is null) continue;

                    var msg = JsonSerializer.Deserialize<ActivationMessage>(bytes);
                    if (msg?.Args is { Length: <= 64 } a)                  // validate size before use
                        onActivated(a);
                    await Frame.WriteAsync(server, """{"ok":true}"""u8.ToArray(), ct);
                }
                catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
                catch (Exception ex) { Serilog.Log.Warning(ex, "Activation pipe error"); await Task.Delay(250, ct); }
            }
        }, ct);
    }

    public void Dispose()
    {
        _cts?.Cancel();
        if (_owns) { try { _mutex?.ReleaseMutex(); } catch (ApplicationException) { } }
        _mutex?.Dispose();
    }

    private sealed record ActivationMessage(string[] Args, string Cwd);
}

static class Frame   // 4-byte little-endian length prefix + payload. Full version in [[IPC and Background Workers]]
{
    public static void Write(Stream s, byte[] data)
    {
        Span<byte> len = stackalloc byte[4];
        BinaryPrimitives.WriteInt32LittleEndian(len, data.Length);
        s.Write(len); s.Write(data); s.Flush();
    }
    public static byte[]? Read(Stream s, int maxBytes)
    {
        Span<byte> len = stackalloc byte[4];
        s.ReadExactly(len);
        int n = BinaryPrimitives.ReadInt32LittleEndian(len);
        if (n < 0 || n > maxBytes) return null;
        var buf = new byte[n]; s.ReadExactly(buf); return buf;
    }
    public static async Task WriteAsync(Stream s, byte[] data, CancellationToken ct)
    {
        var len = new byte[4]; BinaryPrimitives.WriteInt32LittleEndian(len, data.Length);
        await s.WriteAsync(len, ct); await s.WriteAsync(data, ct); await s.FlushAsync(ct);
    }
    public static async Task<byte[]?> ReadAsync(Stream s, int maxBytes, CancellationToken ct)
    {
        var len = new byte[4]; await s.ReadExactlyAsync(len, ct);
        int n = BinaryPrimitives.ReadInt32LittleEndian(len);
        if (n < 0 || n > maxBytes) return null;
        var buf = new byte[n]; await s.ReadExactlyAsync(buf, ct); return buf;
    }
}

static partial class Native
{
    public const uint ASFW_ANY = unchecked((uint)-1);   // (DWORD)-1 in winuser.h (value not printed on the docs page)

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static partial bool AllowSetForegroundWindow(uint dwProcessId);

    [LibraryImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static partial bool GetNamedPipeServerProcessId(Microsoft.Win32.SafeHandles.SafePipeHandle pipe, out uint serverProcessId);

    [LibraryImport("user32.dll", EntryPoint = "MessageBoxW", StringMarshalling = StringMarshalling.Utf16)]
    public static partial int MessageBox(IntPtr hWnd, string text, string caption, uint type);

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    public static partial bool SetForegroundWindow(IntPtr hWnd);
}
```
`GetNamedPipeServerProcessId` is a Vista+ kernel32 API (from memory). `ASFW_ANY` is the documented fallback.

**Why the pipe also needs a timeout on the first instance:** a second instance that crashes after connecting would otherwise block the single-slot server forever. The 2 s `readCts` above fixes that. **Why `maxNumberOfServerInstances: 1`:** a second `NamedPipeServerStream` with the same name from a squatting process fails with `UnauthorizedAccessException`/`IOException`, which tells you someone else created the pipe first; `CurrentUserOnly` also rejects a server owned by another user. More on pipe security in [[IPC and Background Workers]].

### Bringing the window forward: the rules
Microsoft documents when `SetForegroundWindow` is allowed. Three things must all hold: the caller is a desktop app, no foreground lock is in effect, and no menu is open. On top of that, **at least one** of these must be true:
- The caller is the foreground process.
- The caller was started by the foreground process.
- The caller received the last input event.
- There is no foreground window.
- The foreground lock timeout has expired.
- The caller or the foreground process is being debugged.

The tray app in the background meets none of these. So the **second instance**, which *is* foreground because the user just launched it, calls `AllowSetForegroundWindow(firstInstancePid)`. The grant expires on the next user input that isn't directed at that process. Even when allowed, Windows may refuse and flash the taskbar button instead.

Not run — check before use.
```csharp
public static class Foreground
{
    public static void Bring(System.Windows.Window w)
    {
        var hwnd = new System.Windows.Interop.WindowInteropHelper(w).EnsureHandle();
        if (!w.IsVisible) w.Show();
        if (w.WindowState == System.Windows.WindowState.Minimized) w.WindowState = System.Windows.WindowState.Normal;
        w.Activate();
        if (!Native.SetForegroundWindow(hwnd))
        {
            // Last resort: briefly topmost. Do NOT use AttachThreadInput hacks; they cause hangs.
            w.Topmost = true; w.Topmost = false; w.Focus();
        }
    }
}
```
A tray icon click is user input aimed at your process, so `ShowMain()` from a tray click normally gets foreground rights without any grant.

### WinUI 3: `AppInstance` (Microsoft's pattern), full Program.cs
Add `<DefineConstants>$(DefineConstants);DISABLE_XAML_GENERATED_MAIN</DefineConstants>` to the csproj.

Not run — check before use.
```csharp
using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;

public static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        WinRT.ComWrappersSupport.InitializeComWrappers();
        if (DecideRedirection()) return 0;

        Application.Start(p =>
        {
            var ctx = new DispatcherQueueSynchronizationContext(DispatcherQueue.GetForCurrentThread());
            SynchronizationContext.SetSynchronizationContext(ctx);
            _ = new App();
        });
        return 0;
    }

    private static bool DecideRedirection()
    {
        var activation = AppInstance.GetCurrent().GetActivatedEventArgs();
        var key = AppInstance.FindOrRegisterForKey("YourCompany.MyUtility");
        if (key.IsCurrent)
        {
            key.Activated += OnActivated;      // fires on a background thread in the FIRST instance
            return false;
        }
        // Redirect on a worker thread and wait without blocking the STA message pump forever.
        var done = new ManualResetEventSlim();
        Task.Run(async () => { await key.RedirectActivationToAsync(activation); done.Set(); });
        done.Wait(TimeSpan.FromSeconds(5));
        return true;
    }

    private static void OnActivated(object? sender, AppActivationArguments e)
    {
        App.MainDispatcher?.TryEnqueue(() => App.Current.ShowAndHandle(e));   // marshal to UI thread
    }
}
```
- Microsoft's sample uses `CoWaitForMultipleObjects` to wait while pumping COM. The `ManualResetEventSlim` wait above is a simplification that has worked in practice (unverified for all cases). If redirect hangs, copy the doc's exact helper.
- The same doc warns that **trimming can break this**, so set `PublishTrimmed=false` if release builds crash on second launch.
- `RedirectActivationToAsync` handles foreground rights for you (it is designed to let the target take focus, from memory). If it doesn't, call `AllowSetForegroundWindow(key.ProcessId)` before redirecting.
- `AppInstance` works for WPF too if you already reference Windows App SDK for toasts; the mutex + pipe approach is lighter if you don't.

**What arrives in `AppActivationArguments`** (`e.Kind` → `e.Data`), names from the Windows App SDK lifecycle docs (from memory, check the enum):

| `ExtendedActivationKind` | `Data` type | When |
|---|---|---|
| `Launch` | `Windows.ApplicationModel.Activation.ILaunchActivatedEventArgs` | Normal start; `Arguments` holds the command line |
| `File` | `IFileActivatedEventArgs` | Double-clicked a registered file type |
| `Protocol` | `IProtocolActivatedEventArgs` | `myapp://` link |
| `StartupTask` | `IStartupTaskActivatedEventArgs` | Started at logon |
| `AppNotification` | `AppNotificationActivatedEventArgs` | Toast clicked while the app was closed |

Unpackaged apps get `File`, `Protocol` and `StartupTask` activations only after calling the matching `ActivationRegistrationManager.RegisterFor...Activation` method once (for example from the installer hook), and `UnregisterFor...` on uninstall (from memory, unverified signatures).

### Tauri: single-instance (+ deep links)

Not run — check before use.
```toml
# Cargo.toml (desktop only)
[target.'cfg(any(target_os = "macos", windows, target_os = "linux"))'.dependencies]
tauri-plugin-single-instance = { version = "2", features = ["deep-link"] }
tauri-plugin-deep-link = "2"
```

Not run — check before use.
```rust
let mut builder = tauri::Builder::default();
#[cfg(desktop)]
{
    // MUST be the first plugin registered
    builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, _cwd| {
        if let Some(w) = app.get_webview_window("main") { let _ = w.unminimize(); let _ = w.show(); let _ = w.set_focus(); }
        // argv[1..] holds file paths or the myapp:// URL; with the "deep-link" feature the deep-link plugin
        // also receives it through on_open_url.
    }));
}
builder = builder.plugin(tauri_plugin_deep_link::init());
```
On Windows, a deep link starts a **new process** with the URL as a command-line argument. The `deep-link` feature of the single-instance plugin is what routes it to the running instance. Schemes go in `plugins.deep-link.desktop.schemes`, and at runtime you call `app.deep_link().register("myapp")?` for unpackaged dev builds.

### Electron: single-instance lock

Not run — check before use.
```js
const { app } = require('electron');
if (!app.requestSingleInstanceLock({ cwd: process.cwd() })) {
  app.quit();                           // second instance: hand off and exit
} else {
  app.on('second-instance', (_event, commandLine, workingDirectory, additionalData) => {
    showMain();
    const link = commandLine.find(a => a.startsWith('myapp://'));
    if (link) handleDeepLink(link);     // validate first, see the Notifications note
  });
}
app.setAsDefaultProtocolClient('myapp'); // Windows/Linux: arrives via second-instance; macOS: 'open-url' event
```
Electron handles the foreground grant for you on Windows (from memory). On macOS, files and links arrive through `open-file` / `open-url` events on the *running* app instead.

### macOS and Linux in brief
- **macOS:** LaunchServices already keeps one instance per app bundle; a second "open" activates the running app and delivers `application(_:open:)` URLs/files. You only need your own lock for command-line launches of the binary inside the bundle.
- **Linux:** no OS-level single instance. Use a D-Bus well-known name (`org.example.MyUtility`; GTK and Qt apps get this from `GApplication` / `QDBus`) or a Unix domain socket in `$XDG_RUNTIME_DIR`.

---

## 4. Global hotkeys

### Rules
- Use **`RegisterHotKey`**, the documented OS mechanism. Avoid **low-level keyboard hooks** (`WH_KEYBOARD_LL`). They look like keylogger behaviour to antivirus ([[Antivirus False Positives]]) and add input latency in games. Anti-cheat may also flag them ([[Anti-Cheat Compatibility Checklist]]).
- Microsoft's docs set some limits:
  - **F12 is reserved for the debugger.** Never offer it.
  - **`MOD_WIN` combinations are reserved for the OS.** Don't default to them, and warn if a user picks one.
  - Registration "typically" fails if another app holds the combination. The error is **`ERROR_HOTKEY_ALREADY_REGISTERED` (1409)**.
  - Hotkeys are tied to the **thread** that owns the window (or to the calling thread if `hWnd` is null). You cannot register on a window that belongs to another thread.
- Always include **`MOD_NOREPEAT` (0x4000)** so holding the key doesn't fire 30 times a second.
- Give the user a recorder control to rebind, save the binding in settings, and show conflicts clearly.
- Games running elevated, or with anti-cheat, may swallow hotkeys. Document this and don't try to bypass it.

Modifier values from the docs: `MOD_ALT 0x1`, `MOD_CONTROL 0x2`, `MOD_SHIFT 0x4`, `MOD_WIN 0x8`, `MOD_NOREPEAT 0x4000`. Use IDs in `0x0000–0xBFFF` for an application (`0xC000+` is for DLLs via `GlobalAddAtom`).

`WM_HOTKEY` (`0x0312`) carries the hotkey ID in `wParam`; `lParam` packs the modifiers (low word) and virtual key (high word).

### Good default bindings

| Purpose | Suggested default | Why |
|---|---|---|
| Toggle overlay / main window | `Ctrl+Shift+F9` (or another F-key) | Rarely used by games or browsers |
| Cycle profile | `Ctrl+Shift+F10` | Adjacent, easy to remember |
| Macro-pad users | F13–F24 alone | No modifier needed, nothing else uses them |
| Avoid | F12, any `Win+` combo, `Ctrl+Alt+Del`-like chords, `Alt+Tab`, bare letters, `Ctrl+C/V/X/Z` | Reserved, OS-owned, or hijack typing |

### Complete `HotkeyService` (WPF, message-only window)
Use a **message-only window** (`HWND_MESSAGE` parent) so hotkeys work even when the main window has never been created or has been closed to save memory.

Not run — check before use.
```csharp
using System.ComponentModel;
using System.Runtime.InteropServices;
using System.Windows.Input;
using System.Windows.Interop;

public readonly record struct Hotkey(ModifierKeys Modifiers, Key Key)
{
    public override string ToString() =>
        string.Join("+", new[]
        {
            Modifiers.HasFlag(ModifierKeys.Control) ? "Ctrl" : null,
            Modifiers.HasFlag(ModifierKeys.Alt) ? "Alt" : null,
            Modifiers.HasFlag(ModifierKeys.Shift) ? "Shift" : null,
            Modifiers.HasFlag(ModifierKeys.Windows) ? "Win" : null,
            Key.ToString()
        }.Where(s => s is not null));

    public static bool TryParse(string s, out Hotkey hk)
    {
        hk = default;
        var mods = ModifierKeys.None; Key key = Key.None;
        foreach (var part in s.Split('+', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
        {
            switch (part.ToLowerInvariant())
            {
                case "ctrl": case "control": mods |= ModifierKeys.Control; break;
                case "alt": mods |= ModifierKeys.Alt; break;
                case "shift": mods |= ModifierKeys.Shift; break;
                case "win": mods |= ModifierKeys.Windows; break;
                default: if (!Enum.TryParse(part, true, out key)) return false; break;
            }
        }
        if (key == Key.None) return false;
        hk = new Hotkey(mods, key); return true;
    }
}

public enum HotkeyResult { Ok, AlreadyInUse, Reserved, Invalid, Failed }

public sealed partial class HotkeyService : IDisposable
{
    private const int WM_HOTKEY = 0x0312;
    private const uint MOD_ALT = 0x1, MOD_CONTROL = 0x2, MOD_SHIFT = 0x4, MOD_WIN = 0x8, MOD_NOREPEAT = 0x4000;
    private const int ERROR_HOTKEY_ALREADY_REGISTERED = 1409;

    private readonly HwndSource _source;
    private readonly Dictionary<int, (Hotkey Hotkey, Action Callback)> _registered = new();
    private int _nextId = 1;

    public HotkeyService()
    {
        // Message-only window: never visible, receives WM_HOTKEY. Must be created on the UI thread.
        var p = new HwndSourceParameters("MyUtility.Hotkeys")
        {
            ParentWindow = new IntPtr(-3),   // HWND_MESSAGE
            WindowStyle = 0, Width = 0, Height = 0
        };
        _source = new HwndSource(p);
        _source.AddHook(WndProc);
    }

    public HotkeyResult Register(Hotkey hk, Action callback, out int id)
    {
        id = 0;
        if (hk.Key == Key.F12) return HotkeyResult.Reserved;                       // debugger-reserved
        if (hk.Modifiers == ModifierKeys.None && !(hk.Key >= Key.F13 && hk.Key <= Key.F24))
            return HotkeyResult.Invalid;                                            // bare letters would hijack typing

        uint mods = MOD_NOREPEAT;
        if (hk.Modifiers.HasFlag(ModifierKeys.Alt)) mods |= MOD_ALT;
        if (hk.Modifiers.HasFlag(ModifierKeys.Control)) mods |= MOD_CONTROL;
        if (hk.Modifiers.HasFlag(ModifierKeys.Shift)) mods |= MOD_SHIFT;
        if (hk.Modifiers.HasFlag(ModifierKeys.Windows)) mods |= MOD_WIN;            // allowed, but warn in UI
        uint vk = (uint)KeyInterop.VirtualKeyFromKey(hk.Key);

        id = _nextId++;
        if (RegisterHotKey(_source.Handle, id, mods, vk))
        {
            _registered[id] = (hk, callback);
            return HotkeyResult.Ok;
        }
        int err = Marshal.GetLastPInvokeError();
        Serilog.Log.Information("RegisterHotKey {Hotkey} failed: {Error} {Message}", hk, err, new Win32Exception(err).Message);
        id = 0;
        return err == ERROR_HOTKEY_ALREADY_REGISTERED ? HotkeyResult.AlreadyInUse : HotkeyResult.Failed;
    }

    public void Unregister(int id)
    {
        if (_registered.Remove(id)) UnregisterHotKey(_source.Handle, id);
    }

    /// Re-register after a rebind: release the old one first, roll back on failure.
    public HotkeyResult Rebind(int oldId, Hotkey newHk, Action callback, out int newId)
    {
        var old = _registered.GetValueOrDefault(oldId);
        Unregister(oldId);
        var r = Register(newHk, callback, out newId);
        if (r != HotkeyResult.Ok && old.Callback is not null) Register(old.Hotkey, old.Callback, out _);
        return r;
    }

    private IntPtr WndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
    {
        if (msg == WM_HOTKEY && _registered.TryGetValue(wParam.ToInt32(), out var entry))
        {
            handled = true;
            try { entry.Callback(); }
            catch (Exception ex) { Serilog.Log.Error(ex, "Hotkey handler failed"); }
        }
        return IntPtr.Zero;
    }

    public void Dispose()
    {
        foreach (var id in _registered.Keys.ToList()) UnregisterHotKey(_source.Handle, id);
        _registered.Clear();
        _source.RemoveHook(WndProc);
        _source.Dispose();
    }

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool UnregisterHotKey(IntPtr hWnd, int id);
}
```
- `SetLastError = true` plus `Marshal.GetLastPInvokeError()` (the .NET 6+ name; `GetLastWin32Error` also works) is the only reliable way to tell "already used" from other failures.
- Register the defaults **after** the host starts, and show conflicts in a non-modal way: a Settings badge plus one toast. A modal at boot is hostile.
- Microsoft's docs note that some OS default hotkeys (for example PrintScreen) can be overridden while your app is foreground. Don't rely on that.
- Keep callbacks short. `WM_HOTKEY` runs on the UI thread; hand slow work (applying a display profile) to a background queue ([[IPC and Background Workers]]).
- Store bindings as strings (`"Ctrl+Shift+F9"`) in settings and parse with `Hotkey.TryParse`; the settings record in [[Notifications Settings Logging and System Integration]] stores modifiers and key separately.

### Recorder control (rebind UI) sketch

Not run — check before use.
```xml
<StackPanel Orientation="Horizontal">
  <TextBox x:Name="HotkeyBox" Width="200" IsReadOnly="True"
           AutomationProperties.Name="Toggle overlay shortcut"
           AutomationProperties.HelpText="Press the new key combination, or Escape to cancel"
           PreviewKeyDown="HotkeyBox_PreviewKeyDown" GotKeyboardFocus="HotkeyBox_GotFocus"/>
  <Button Content="Reset" Click="Reset_Click" Margin="8,0,0,0"/>
  <TextBlock x:Name="HotkeyError" Foreground="{DynamicResource SystemFillColorCriticalBrush}" Margin="8,0,0,0"/>
</StackPanel>
```

Not run — check before use.
```csharp
private void HotkeyBox_PreviewKeyDown(object sender, KeyEventArgs e)
{
    e.Handled = true;
    var key = e.Key == Key.System ? e.SystemKey : e.Key;       // Alt combos arrive as Key.System
    if (key is Key.Escape) { Keyboard.ClearFocus(); return; }   // cancel
    if (key is Key.Tab) { e.Handled = false; return; }          // keep Tab for keyboard users
    if (key is Key.LeftCtrl or Key.RightCtrl or Key.LeftAlt or Key.RightAlt or Key.LeftShift or Key.RightShift or Key.LWin or Key.RWin)
    {
        HotkeyBox.Text = $"{Keyboard.Modifiers}+...";            // live preview while holding modifiers
        return;
    }
    var hk = new Hotkey(Keyboard.Modifiers, key);
    var result = _vm.TryRebind(hk);                              // calls HotkeyService.Rebind
    HotkeyBox.Text = hk.ToString();
    HotkeyError.Text = result switch
    {
        HotkeyResult.Ok => "",
        HotkeyResult.AlreadyInUse => $"{hk} is used by another app. Pick another or close that app.",
        HotkeyResult.Reserved => "F12 is reserved by Windows.",
        HotkeyResult.Invalid => "Add Ctrl, Alt or Shift.",
        _ => "Couldn't register this shortcut."
    };
}
```
- While the recorder has focus, **temporarily unregister** the current hotkey. Otherwise pressing it fires the action instead of recording it.
- Windows does not tell you *which* app owns a conflicting hotkey. Don't promise to name it.
- Make the error text a live region (`AutomationProperties.LiveSetting="Assertive"`) so screen readers announce conflicts. See [[Accessibility for Desktop Apps]].

### Tauri: Rust-side global shortcut

Not run — check before use.
```rust
#[cfg(desktop)]
{
    use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
    let toggle = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::F9);
    app.handle().plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_handler(move |app, shortcut, event| {
                if shortcut == &toggle && event.state() == ShortcutState::Pressed {
                    let _ = app.emit("toggle-overlay", ());
                }
            })
            .build(),
    )?;
    if let Err(e) = app.global_shortcut().register(toggle) {
        log::warn!("shortcut in use: {e}");          // show the conflict UI in the webview
    }
}
```
- JS-side registration needs `global-shortcut:allow-register` (and `allow-unregister`, `allow-is-registered`). **None are enabled by default.**
- Whether the event exposes `state()` as a method or a field may differ between plugin versions (unverified). Match the docs for your version.
- On Windows the plugin uses `RegisterHotKey` under the hood (via the `global-hotkey` crate, from memory), so the 1409 and F12 rules apply.

### Electron: globalShortcut

Not run — check before use.
```js
const { app, globalShortcut } = require('electron');
app.whenReady().then(() => {
  const ok = globalShortcut.register('CommandOrControl+Shift+F9', () => toggleOverlay());
  if (!ok) notifyConflict('Ctrl+Shift+F9');    // false = another app owns it (no reason given)
});
app.on('will-quit', () => globalShortcut.unregisterAll());
```

### macOS and Linux in brief
- **macOS:** Carbon `RegisterEventHotKey` still works and needs no permission; `NSEvent` global monitors need Accessibility permission and only observe. Use `Cmd`-based chords and avoid system shortcuts (Spotlight, Mission Control).
- **Linux X11:** `XGrabKey` (what most libraries use). **Wayland:** apps cannot grab global keys directly; the `org.freedesktop.portal.GlobalShortcuts` portal lets the user approve bindings in the compositor, and support varies by desktop (KDE first, GNOME later, unverified status as of 2026-11). Always offer a tray/menu path too.

---

## 5. Quiet mode while gaming

`SHQueryUserNotificationState` tells you whether it's polite to interrupt. The enum values are from the docs:

| Value | Name | Meaning for you |
|---|---|---|
| 1 | `QUNS_NOT_PRESENT` | Screen saver, locked, or fast user switching. Don't show UI |
| 2 | `QUNS_BUSY` | A full-screen app is running (e.g. borderless game, video). Suppress |
| 3 | `QUNS_RUNNING_D3D_FULL_SCREEN` | Exclusive full-screen D3D game. Suppress everything |
| 4 | `QUNS_PRESENTATION_MODE` | Presentation settings on. Suppress |
| 5 | `QUNS_ACCEPTS_NOTIFICATIONS` | OK to notify |
| 6 | `QUNS_QUIET_TIME` | First hour after a new user's first sign-in (Win7+). Be gentle |
| 7 | `QUNS_APP` | A Store app is full-screen (Win8+) |

Not run — check before use.
```csharp
public static partial class QuietMode
{
    [LibraryImport("shell32.dll")]
    private static partial int SHQueryUserNotificationState(out int state);

    public static bool ShouldStayQuiet()
    {
        if (SHQueryUserNotificationState(out int s) != 0) return false;   // HRESULT failure: assume OK
        return s is 1 or 2 or 3 or 4 or 7;
    }
}
```
Use it to defer: update prompts, "what's new", non-critical toasts, and "restart to update". Poll it cheaply (for example when you are about to show something), not on a tight timer.

Combine it with your own signal when you know better: a per-game profile that is active ([[Game Detection and Per-Game Profiles]]) is a stronger "the user is gaming" signal than full-screen detection, because many games run borderless-windowed on a second monitor. Queue deferred items and flush them when quiet mode ends (check again when the game process exits).

---

## 6. Accessibility

- **Everything in the tray menu must also exist in the main window.** The tray is hard to reach for screen-reader and switch users.
- Keyboard path to the tray:
  - **Win+B** focuses the notification area. The arrow keys move between icons, Enter activates, and Shift+F10 or the Menu key opens the context menu (long-standing Windows behaviour, from memory).
  - Make sure your icon responds to keyboard selection as well as mouse clicks. With `NOTIFYICON_VERSION_4`, keyboard selection arrives as `NIN_KEYSELECT` (from memory).
- Give menu items **access keys** (`_Open`, `_Quit`). Use text, not icon-only items.
- The tooltip is what Narrator reads for the icon, so make it meaningful ("My Utility, Gaming profile active"), not just "My Utility".
- The hotkey recorder needs `AutomationProperties.Name` and `HelpText`, and keyboard users must be able to Tab out (handled above).
- Never make a hotkey the *only* way to reach a feature. Some users can't press three-key chords. Allow single-modifier or F13–F24 bindings for macro-pad users.
- In high contrast, the tray icon must remain visible. Test it with each contrast theme.
- Full checklist and UIA testing: [[Accessibility for Desktop Apps]] and [[Accessibility Testing for Windows Apps]].

## 7. Performance and memory for always-on tray apps

- **Close, don't hide, heavy windows** when the user goes to tray, and re-create them on demand (the skeleton sets `_main = null` on `Closed`). A WPF window with a few pages can hold tens of MB of visuals. Measure your own app.
- **No timers while idle.**
  - Replace polling with events (`SystemEvents`, `WM_DISPLAYCHANGE`, `PowerModeChanged`, WMI events).
  - If you must poll, use a `PeriodicTimer` of minutes, not seconds, and pause it while the screen is off or the session is locked ([[IPC and Background Workers]]).
- **Efficiency mode** while hidden (section 1).
- Workstation GC is already the default for WPF apps. For lower steady-state RAM, consider `<ConcurrentGarbageCollection>false</ConcurrentGarbageCollection>` (one fewer background GC thread) and the GC "conserve memory" setting (`System.GC.ConserveMemory`, unverified for your scenario). Measure before and after.
- **Startup time:** ReadyToRun (`<PublishReadyToRun>true</PublishReadyToRun>`) helps the cold start at logon. Don't start the main window at boot (`--minimized`). Defer non-critical work (update check, licence refresh) by 30–60 s after logon.
- Don't call `EmptyWorkingSet` / `SetProcessWorkingSetSize` to make Task Manager numbers look small. It just causes page faults later.
- Leak check: run the app for 48 h with Task Manager's "Memory (active private working set)" column, or `dotnet-counters`. Open and close the main window 50 times and confirm memory returns to baseline. Event handlers on static events (`SystemEvents.*`) are the classic leak, so unsubscribe them. Profiling how-to: [[Profiling CPU and Memory]].

**Rough idle budgets to aim for** (my targets, not measured benchmarks): under 1% CPU averaged over a minute, no wake-ups faster than once a minute, and a private working set that stays flat over 48 h. Tauri apps idle lighter than Electron because there is no bundled Chromium; WPF with the window closed is usually in between.

---

## Decision guide

| If… | Then… |
|---|---|
| WPF app, need a rich menu or popup flyout | `H.NotifyIcon.Wpf` |
| WPF app already on WPF-UI, menu only | `WPF-UI.Tray` 4.3.0 |
| WinUI 3 app | `H.NotifyIcon.WinUI`, hide with `AppWindow.Hide()` |
| Installed with Velopack/Inno/NSIS | Run key → Velopack root stub, `--minimized`, opt-in |
| Store/MSIX | `windows.startupTask` + `StartupTask.RequestEnableAsync` |
| Startup is the whole point of the product (e.g. a display fixer) | Still opt-in, but pre-tick it in onboarding with clear text |
| Need privileged work at boot | Scheduled task "at logon, highest privileges" or a tiny service; the UI stays `asInvoker` |
| Plain .NET single instance | Mutex + `CurrentUserOnly` pipe (this note) |
| Already using Windows App SDK (toasts, WinUI) | `AppInstance` redirection |
| Global hotkey on Windows | `RegisterHotKey` + `MOD_NOREPEAT`; never `WH_KEYBOARD_LL` |
| Hotkey must work inside an elevated or anti-cheat game | You can't reliably; document it and offer a tray/overlay alternative |
| Cross-platform from day one | Tauri 2 plugins (tray, autostart, single-instance, deep-link, global-shortcut); see [[Cross-Platform Desktop Frameworks Compared]] |

## Checklist

- [ ] `ShutdownMode="OnExplicitShutdown"` (WPF) and an explicit Quit path that disposes the tray icon, unregisters hotkeys, stops the host and flushes logs.
- [ ] Hide-to-tray, run-at-startup and hotkeys are **opt-in** and reversible in Settings.
- [ ] Tray icon `.ico` has 16/20/24/32/40/48 px frames, light and dark variants, high-contrast tested.
- [ ] Tooltip states the current mode in words.
- [ ] Every tray menu action also exists in the main window; menu items have access keys.
- [ ] Run key points at the Velopack root stub, is quoted, is rewritten after updates and removed on uninstall.
- [ ] Settings shows "Disabled in Task Manager" when `StartupApproved` / `DisabledByUser` says so.
- [ ] Mutex and pipe names are a fixed app ID + user SID + session hash; never version or path.
- [ ] Second instance forwards args and calls `AllowSetForegroundWindow`; first instance validates arg count/size.
- [ ] Hotkeys: `MOD_NOREPEAT`, F12 blocked, 1409 shown as a conflict, rebind with rollback, recorder unregisters while focused.
- [ ] Quiet mode suppresses toasts and update prompts while `QUNS_BUSY` / `QUNS_RUNNING_D3D_FULL_SCREEN`.
- [ ] Explorer restart, double-click storm, two signed-in users and kill-then-relaunch all tested (section 9).

## Quick reference

### Win32 APIs used here

| API | DLL | Purpose | Key gotcha |
|---|---|---|---|
| `Shell_NotifyIconW` | shell32 | Add/modify/delete tray icon | Re-add on `TaskbarCreated`; `NIM_SETVERSION` with `NOTIFYICON_VERSION_4` for modern messages |
| `RegisterWindowMessage("TaskbarCreated")` | user32 | Learn when Explorer restarts | Broadcast to top-level windows (from memory) |
| `RegisterHotKey` / `UnregisterHotKey` | user32 | Global hotkey | Thread-affine; 1409 on conflict |
| `AllowSetForegroundWindow` | user32 | Grant focus to another process | Only works when the caller may set foreground itself |
| `SetForegroundWindow` | user32 | Bring a window to front | Often refused; taskbar flashes instead |
| `GetNamedPipeServerProcessId` | kernel32 | PID of the pipe server | Use it to target `AllowSetForegroundWindow` |
| `CreateMutexW` (via `System.Threading.Mutex`) | kernel32 | Single-instance lock | `Local\` = per session; catch `AbandonedMutexException` |
| `SHQueryUserNotificationState` | shell32 | Full-screen / presentation detection | Returns HRESULT; state in out param |
| `SetProcessInformation(ProcessPowerThrottling)` | kernel32 | EcoQoS (efficiency mode) | H.NotifyIcon wraps it |

### Window messages

| Message | Value | Meaning |
|---|---|---|
| `WM_HOTKEY` | `0x0312` | Registered hotkey pressed; `wParam` = ID |
| `WM_SETTINGCHANGE` | `0x001A` | Settings changed; `lParam` = `"ImmersiveColorSet"` on theme change (from memory) |
| `WM_DISPLAYCHANGE` | `0x007E` | Resolution or display layout changed |
| `WM_POWERBROADCAST` | `0x0218` | Sleep/resume, power source |
| `WM_WTSSESSION_CHANGE` | `0x02B1` | Lock/unlock, remote connect (needs `WTSRegisterSessionNotification`) |
| `TaskbarCreated` | registered at runtime | Explorer restarted; re-add tray icon |
| `NIN_SELECT` / `NIN_KEYSELECT` | `WM_USER+0` / `WM_USER+1` (from memory) | Tray icon chosen by mouse / keyboard (version 4) |

### Registry keys (HKCU unless noted)

| Key / value | Use |
|---|---|
| `Software\Microsoft\Windows\CurrentVersion\Run` → `YourCompany.MyUtility` | Run at logon (unpackaged) |
| `Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run` | Task Manager enable/disable state (from memory; read-only for you) |
| `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize` → `SystemUsesLightTheme`, `AppsUseLightTheme` | Taskbar vs app theme |
| `Software\Classes\myapp`, `Software\Classes\.myprofile` | Deep links and file associations ([[Notifications Settings Logging and System Integration]]) |

Full list of paths, keys and known folders: [[Windows Paths Registry and Protocol Handlers Reference]].

### Error codes

| Code | Name | Where you see it | Fix |
|---|---|---|---|
| 1409 | `ERROR_HOTKEY_ALREADY_REGISTERED` | `RegisterHotKey` | Conflict UI + rebind |
| 1419 | `ERROR_HOTKEY_NOT_REGISTERED` (from memory) | `UnregisterHotKey` | Harmless; you already released it |
| 1223 | `ERROR_CANCELLED` | `Verb = "runas"` start | User said No to UAC; not an error |
| 5 | `ERROR_ACCESS_DENIED` / `UnauthorizedAccessException` | Pipe connect | Elevation or user mismatch with `CurrentUserOnly` |
| 231 | `ERROR_PIPE_BUSY` (from memory) | Pipe connect while the single slot is in use | Retry; the 2 s `Connect` timeout covers it |
| — | `AbandonedMutexException` | `Mutex.WaitOne` | Previous owner crashed; you own it now |
| — | `TimeoutException` | `NamedPipeClientStream.Connect` | First instance hung or still starting |

### Command-line switches to support

| Switch | Effect |
|---|---|
| `--minimized` | Start in the tray, no window (used by the Run key) |
| `--show` | Bring the main window forward |
| `--quit` | Ask the running instance to quit (for installers and tests) |
| `--profile <name>` | Apply a profile (Stream Deck / macro pad) |
| `--smoke-test` | CI smoke run ([[Desktop Testing Crash Reporting and CI]]) |

### Cross-stack equivalents

| Feature | WPF / .NET | Windows App SDK 2.x | Tauri 2 plugin / API | Electron 45 |
|---|---|---|---|---|
| Tray | H.NotifyIcon / WPF-UI.Tray | H.NotifyIcon.WinUI | `TrayIconBuilder` (`tray-icon` feature) | `new Tray()` |
| Run at startup | HKCU Run | `StartupTask` / `ActivationRegistrationManager` | `tauri-plugin-autostart` | `app.setLoginItemSettings` |
| Single instance | Mutex + pipe | `AppInstance.FindOrRegisterForKey` | `tauri-plugin-single-instance` | `app.requestSingleInstanceLock` |
| Deep link | HKCU `Software\Classes` | `RegisterForProtocolActivation` | `tauri-plugin-deep-link` | `app.setAsDefaultProtocolClient` |
| Global hotkey | `RegisterHotKey` | same | `tauri-plugin-global-shortcut` | `globalShortcut.register` |
| Toasts | Windows App SDK `AppNotificationManager` | same | `tauri-plugin-notification` | `new Notification()` |

---

## 8. Troubleshooting (errors and fixes)

| Symptom | Likely cause | Fix |
|---|---|---|
| App exits when the window is closed | `ShutdownMode` still `OnLastWindowClose` | `ShutdownMode="OnExplicitShutdown"`, call `Shutdown()` from Quit |
| Ghost tray icon stays after quit/crash until hover | Icon not disposed | `Dispose()` the `TaskbarIcon` in Quit and in the unhandled-exception handler |
| Tray icon vanishes after Explorer restarts | Icon not re-added on `TaskbarCreated` | H.NotifyIcon handles this (from memory). With raw `Shell_NotifyIcon`, listen for `RegisterWindowMessage("TaskbarCreated")` (unverified on a current page) |
| Icon blurry at 150% | `.ico` lacks 24/32 px frames | Multi-size `.ico`, pixel-snapped |
| Icon invisible on light taskbar | White glyph only | Light/dark swap via `SystemUsesLightTheme` |
| Icon always in overflow (^) | Windows default for new icons | Normal. Tell users how to pin it; don't nag |
| Second instance starts a second copy | Mutex name differs between builds or per-exe path, or a `Global\` vs `Local\` mismatch | Fixed app ID string forever. Never include the version or path |
| Second launch does nothing for 2 s, then a message | First instance hung or pipe server crashed | Log pipe errors. Restart the listener loop (done above) |
| `UnauthorizedAccessException` on pipe connect | One instance elevated, the other not: `CurrentUserOnly` also checks **elevation level** | Never run the UI elevated ([[Notifications Settings Logging and System Integration]]) |
| WinUI second launch crashes only in Release | Trimming broke `AppInstance` redirection | `PublishTrimmed=false` or root the WinRT types |
| Window flashes in the taskbar instead of coming forward | Foreground rules | `AllowSetForegroundWindow` from the sender. Accept the flash as the OS's decision |
| `RegisterHotKey` fails with 1409 | Another app owns the combo | Conflict UI + rebind |
| `RegisterHotKey` fails with another code right after rebind | Old ID not released, or called from a non-UI thread | Unregister first; register on the thread that owns the message-only window |
| Hotkey works on desktop, not in a game | Game elevated, or anti-cheat/exclusive input | Document it. Don't escalate or hook |
| Hotkey fires repeatedly when held | Missing `MOD_NOREPEAT` | Add `0x4000` |
| Hotkey lag of a second or more | Process in efficiency mode, or slow work in the handler | Leave efficiency mode while active; move work off the UI thread |
| Run key works once, breaks after update | Points at the `current\` exe or an old versioned path | Point at the Velopack root stub. Rewrite after each update |
| App starts at logon even after the user unticked it | Velopack `Startup` shortcut, or a stale Run value from an old version | Don't use the `Startup` shortcut; delete the Run value on untick |
| MSIX startup toggle won't turn on | `DisabledByUser` or policy | Show where to enable it. You can't override |
| Tauri shortcuts silently fail from JS | Missing capability permissions | Add `global-shortcut:allow-register` etc. to `capabilities/*.json` |
| Tauri deep link opens a second window | Single-instance plugin not first, or missing `deep-link` feature | Register it first; enable the feature |
| Electron tray icon disappears after a while | `Tray` object garbage-collected | Keep a module-level reference |

## 9. Testing

- **Clean-VM matrix.** Windows 11 Home has no Windows Sandbox and no Hyper-V, so use one of:
  - **VMware Workstation Pro**, free for commercial, educational and personal use since Nov 2024 (Broadcom).
  - **VirtualBox 7+**, which has a virtual TPM 2.0 and Secure Boot.
  - The **Windows 11 Enterprise 90-day evaluation** ISO as the guest OS.
  - Microsoft's old free dev VM images are no longer offered.
  - Details are in [[Desktop Testing Crash Reporting and CI]].
- Test cases:
  - Launch twice quickly from a double-click storm (10 launches in 1 s): exactly one instance, all args delivered.
  - Kill the first instance in Task Manager, then launch. The abandoned-mutex path must recover.
  - Two Windows user accounts signed in at the same time (fast user switching): each gets its own instance.
  - Run key on, update the app through Velopack, then reboot. The app should start from the stub.
  - Hotkey conflict: start another app that registers Ctrl+Shift+F9 first (a 10-line test app), then launch yours. You should see the conflict badge, and the rebind should work.
  - Fullscreen game running: no toasts or prompts (`QuietMode`).
  - Explorer restart (`taskkill /f /im explorer.exe`, then start it again): the tray icon comes back.
  - Narrator on: Win+B, reach your icon, and open the menu with the keyboard.
  - Taskbar theme flip (Settings > Personalisation > Colours, "Choose your mode: Custom") while running: the icon swaps.
  - Sleep and resume, lock and unlock: hotkeys still fire and the tray icon is still there.
- **Automation:**
  - FlaUI (v5) can drive the main window but not the tray reliably. Expose `--show`, `--quit` and `--smoke-test` switches through the single-instance pipe so tests can control a running instance.
  - Unit-test `Hotkey.TryParse` and the settings migration. Keep P/Invoke behind interfaces (`IHotkeyService`) so view models are testable ([[MVVM and Dependency Injection]], [[Test Doubles Mocking and OS Seams]]).

## Worked example
**Goal:** wire an audio-switcher tray app's three always-on behaviours together using the classes above: a "next output profile" hotkey (Speakers → Headset → TV) that survives conflicts, a tray menu that shows the active profile, and quiet mode so nothing pops up mid-game.

**Step 1 — register the saved hotkey at start-up, with a fallback chain.** If the user's choice is taken (1409), try the default, and if that fails too, start without a hotkey and say so once in the tray menu, not with a modal.

Not run — check before use.
```csharp
// Shell/HotkeyBootstrap.cs — uses HotkeyService, Hotkey.TryParse and HotkeyResult from section 4
public sealed class HotkeyBootstrap(HotkeyService hotkeys, ISettingsStore settings, ProfileCycler cycler, ILogger<HotkeyBootstrap> log)
{
    static readonly Hotkey Default = new(ModifierKeys.Control | ModifierKeys.Alt, Key.F9);
    public int? ActiveId { get; private set; }
    public string? Problem { get; private set; }          // shown as a disabled tray-menu line

    public void Start()
    {
        var wanted = Hotkey.TryParse(settings.Current.NextProfileHotkey ?? "", out var hk) ? hk : Default;
        foreach (var candidate in wanted == Default ? new[] { Default } : new[] { wanted, Default })
        {
            var result = hotkeys.Register(candidate, cycler.Next, out var id);
            if (result == HotkeyResult.Ok)
            {
                ActiveId = id;
                if (candidate != wanted) Problem = $"{wanted} is used by another app, using {candidate}";
                return;
            }
            log.LogWarning("Hotkey {Hotkey} not registered: {Result}", candidate, result);
        }
        Problem = "Hotkey unavailable. Choose another in Settings";
    }
}
```

**Step 2 — build the tray menu from state, not once.** Rebuild (or update item headers) when the active profile, the licence state or `HotkeyBootstrap.Problem` changes.

Not run — check before use.
```csharp
void RefreshTrayMenu()
{
    _activeItem.Header = $"Active: {_profiles.Active?.Name ?? "Default"}";
    _hotkeyItem.Header = _hotkeys.Problem ?? $"Next profile: {_settings.Current.NextProfileHotkey ?? "Ctrl+Alt+F9"}";
    _hotkeyItem.IsEnabled = false;                       // information line
    _tray.ToolTipText = $"Audio Switcher · {_profiles.Active?.Name ?? "Default"}";
}
```

**Step 3 — respect quiet mode in the hotkey callback.** The profile still switches instantly (that's what the user pressed the key for), but the confirmation toast is skipped when `QuietMode.ShouldStayQuiet()` is true; the tray tooltip and icon state carry the feedback instead.

**Step 4 — start at logon only if the user ticked the box.** `StartupService.SetEnabled(true)` writes the Run value pointing at the Velopack root stub with `--minimized`; if Task Manager shows it disabled, show "Disabled in Task Manager" next to the checkbox instead of re-enabling it.

**Step 5 — test the awkward cases:** start a second copy (it must forward `--profile Headset` and exit), take the hotkey with another app first, switch taskbar theme light ↔ dark, kill the process from Task Manager (no ghost icon after the next hover), and sign in as a second Windows user at the same time (both copies run).

**Clipboard-history tool variant:** the global hotkey opens the history popup at the caret. Items that other apps marked with the clipboard exclusion formats (copied passwords, 2FA codes) are never stored, and clip contents never appear in the tray menu or tooltip, only a count ("42 items").

## What great looks like

| Area | Acceptance bar |
|---|---|
| Tray | Crisp icon on light/dark taskbars at 100–200% DPI; tooltip names the app and state; left-click does the main action, right-click opens a keyboard-accessible menu; icon survives Explorer restarts (`TaskbarCreated`) |
| Start-up | Start-with-Windows is opt-in, respects the user's Task Manager/Settings choice, and starts minimised to the tray with heavy work deferred |
| Single instance | A second launch forwards its arguments (files, deep links) to the first and brings it to the front within ~200 ms; per-user, per-session scope |
| Hotkeys | `RegisterHotKey`-based (no low-level hooks for simple shortcuts), configurable, conflicts reported with a clear message, defaults avoid screen-reader modifiers |
| Exit | "Exit" really exits: hotkeys unregistered, tray icon removed, workers stopped, logs flushed |
| Resource use | Idle tray app at 0% CPU and tens of MB; main window closed (not hidden) when dismissed |
| Look | Tray flyouts and menus match Windows 11 styling ([[Sleek Desktop App UI References]], [[What Makes a UI Feel Sleek - Patterns and Recipes]]) |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `SetWindowsHookEx(WH_KEYBOARD_LL)` for a fixed shortcut | `RegisterHotKey`; hooks are an AV and performance risk |
| A global mutex name without `Local\` or a per-user suffix | Per-user/per-session name (e.g. `Local\YourCompany.MyUtility`) |
| Second instance just exits without forwarding arguments | Forward args over a named pipe and activate the first instance |
| Writing the Run key on every start | Only when the user enables it; read `StartupApproved` and respect "disabled" |
| Forgetting to dispose the tray icon on exit | Ghost icons remain until hover; dispose before shutdown |
| Recreating the tray icon on a timer to "keep it alive" | Handle `TaskbarCreated` to re-add after Explorer restarts |
| Defaulting to Ctrl+Alt+Del-like or Win-key combos | Choose uncommon defaults and let users rebind |

## Pitfalls

- **Elevating the UI "to make it work".** It breaks toasts, drag-drop, the pipe and per-user paths. Elevate a helper for one action instead.
- **Version or path in the mutex/pipe name.** Two builds then run side by side and fight over settings and hotkeys.
- **`Global\` mutex for a per-user app.** Blocks a second signed-in user; use `Local\` plus the SID hash.
- **Hiding instead of closing big windows.** RAM stays high all day; close and re-create.
- **Low-level keyboard hooks for hotkeys.** Antivirus and anti-cheat treat them as suspicious, and they add latency.
- **Re-enabling startup the user disabled in Task Manager.** Feels like malware and earns uninstalls.
- **Using the Velopack `Startup` shortcut for an opt-in feature.** It's created at install for everyone.
- **Static event handlers never removed.** `SystemEvents.UserPreferenceChanged` keeps objects alive forever.
- **Trusting forwarded args.** A second instance can be launched by any same-user process; validate count, size and content like a deep link.
- **Forgetting Quit in the crash path.** Without disposing the icon in the unhandled-exception handler you leave a ghost icon on every crash.

## FAQ
**Which tray library for WPF?** `H.NotifyIcon.Wpf` for full control (context menu, popups, efficiency mode), or `WPF-UI.Tray` 4.3.0 for a plain menu. WinUI 3 has no built-in tray icon; use H.NotifyIcon's WinUI package or Win32.

**How do I stop the app opening twice?** A `Local\` mutex keyed per user and session, plus a `CurrentUserOnly` named pipe that forwards the second instance's arguments. Full class in section 3.

**Why does `RegisterHotKey` fail with 1409?** Another app already holds that combination. Tell the user which one is taken and offer a rebind; never fall back to a keyboard hook.

**Should "Start with Windows" be on by default?** No. Make it an opt-in checkbox, and if the user disables it in Task Manager, respect that.

**Why doesn't my window come to the front from the second instance?** Windows' foreground rules. The second instance must call `AllowSetForegroundWindow(firstPid)` before signalling; details in [[Window Management for Desktop Apps]].

**How do I avoid interrupting games?** Check `SHQueryUserNotificationState` before toasts, update prompts and "what's new", and treat an active per-game profile as "gaming" too.

**Do hotkeys work when the app has no window?** Yes, with the message-only window used by `HotkeyService`; it doesn't depend on the main window existing.

**Will anti-cheat flag my hotkeys?** `RegisterHotKey` is a normal documented API; low-level keyboard hooks are what get flagged. See [[Anti-Cheat Compatibility Checklist]].

## Unverified / changes fast

- H.NotifyIcon event names (`TrayLeftMouseUp`), `EfficiencyMode` namespace and whether it re-adds the icon on `TaskbarCreated` automatically: from the Hardcodet heritage, not re-checked on 2026-11-27. Pin a version and test.
- `ActivationRegistrationManager.RegisterForStartupActivation` / `RegisterForProtocolActivation` signatures and the `ExtendedActivationKind` member names: from memory.
- `StartupApproved\Run` storage of Task Manager's disabled state, `SystemUsesLightTheme` / `AppsUseLightTheme` and `ImmersiveColorSet`: long-standing but undocumented.
- Tauri: `tooltip()` builder method, `show_menu_on_left_click` naming, and `ShortcutState` access (`state()` vs field) vary across 2.x minors. Current crate 2.12.7 (2026-11-18).
- Electron: `getLoginItemSettings` needing matching `args` on Windows, and automatic foreground handling in `second-instance`. Current stable 45.5.0 (2026-11-24); a new major ships roughly every 8 weeks.
- Wayland `GlobalShortcuts` portal support per desktop environment.
- Velopack 1.3 (`--noStub`, cross-platform signing) is prerelease as of 2026-11-27; stable is 1.2.161.
- Windows App SDK: stable 2.7.0 on 2026-11-17; minor versions ship roughly monthly, so check the release-channels page before pinning.

## Key takeaways
- Tray, startup and hotkeys are **opt-in and reversible** from Settings, and Quit really quits.
- Single instance: a per-user/per-session **mutex** plus a **`CurrentUserOnly` named pipe** with a length-prefixed message. The sender grants foreground rights.
- `RegisterHotKey` with `MOD_NOREPEAT` on a message-only window. Handle **1409**, block F12, and avoid Win-key defaults.
- Velopack: point Run at the root stub (inference), clean up in `OnBeforeUninstallFastCallback`. MSIX: `StartupTask`, and the user's choice wins.
- Use quiet mode (`SHQueryUserNotificationState`) for anything that would interrupt a game.

## Feature ideas to reuse
- "Quiet mode while gaming" using `QUNS_BUSY` / `QUNS_RUNNING_D3D_FULL_SCREEN`: suppress toasts, update prompts and what's-new.
- Hotkey cheat-sheet overlay (hold the modifier for a second to see all bindings).
- Tray icon state colours (green = profile active, amber = update ready) with a matching tooltip, because colour alone isn't accessible.
- `--show`, `--quit`, `--profile <name>` CLI verbs routed through the single-instance pipe. They give you Stream Deck and macro-pad support for free ([[Stream Deck and OBS Plugins Build Guide]]).
- Per-game automatic profiles: watch for a game exe with WMI process-start events instead of polling ([[Game Detection and Per-Game Profiles]]).
- A "Startup impact" note in Settings showing how long your app takes at logon.
- An F13–F24 friendly hotkey recorder for macro keyboards.
- Middle-click on the tray icon for the most common quick action (e.g. toggle profile), with the same action in the menu.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — EarTrumpet (tray-first WPF), PowerToys (hotkeys, run at startup) and ShareX (tray + hotkeys) are real versions of this note.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — tray utilities that live next to games and how they stay quiet.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `RegisterHotKey`, message-only windows and foreground helpers in the Build Kit.
- [[Template - WPF Tray Utility]] — the Build Kit tray template built on these classes.
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — what a gaming utility must not do while a game runs.
- `RegisterHotKey`: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey
- `SHQueryUserNotificationState`: https://learn.microsoft.com/en-us/windows/win32/api/shellapi/nf-shellapi-shqueryusernotificationstate
- App instancing with the Windows App SDK: https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/applifecycle/app-instancing

## Sources
All checked 2026-11 unless noted.
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/applifecycle/applifecycle-single-instance — `AppInstance` redirection pattern, trimming warning, `CoWaitForMultipleObjects` helper.
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-channels — Windows App SDK 2.0 GA 2026-04-29, SemVer, 2.7.0 on 2026-11-17, 2.0 serviced to 2027-04-29, 1.8 out of servicing 2026-09-24.
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey — modifiers, `MOD_NOREPEAT`, F12 reservation, thread affinity, ID ranges.
- https://learn.microsoft.com/en-us/windows/win32/debug/system-error-codes--1300-1699- — 1409 `ERROR_HOTKEY_ALREADY_REGISTERED`.
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setforegroundwindow — foreground rules.
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-allowsetforegroundwindow — `ASFW_ANY`, grant expiry.
- https://learn.microsoft.com/en-us/windows/win32/api/shellapi/ne-shellapi-query_user_notification_state — `QUNS_*` values.
- https://learn.microsoft.com/en-us/windows/win32/uxguide/winenv-notification — legacy tray UX, icon sizes.
- https://learn.microsoft.com/en-us/windows/win32/shell/notification-area — overflow behaviour, promotion by user.
- https://learn.microsoft.com/en-us/windows/win32/api/shellapi/ns-shellapi-notifyicondataw — `szTip`, 16/32 px, `LoadIconMetric`.
- https://learn.microsoft.com/en-us/uwp/api/windows.applicationmodel.startuptask — `StartupTask` states and consent behaviour.
- https://learn.microsoft.com/en-us/dotnet/api/system.io.pipes.pipeoptions — `CurrentUserOnly` (user and elevation check).
- https://github.com/HavenDV/H.NotifyIcon — `TaskbarIcon`, `MenuActivation`, Efficiency Mode API.
- https://www.nuget.org/packages/WPF-UI.Tray — 4.3.0, target frameworks.
- https://wpfui.lepo.co/api/Wpf.Ui.Tray.Controls.NotifyIcon.html — NotifyIcon properties.
- https://github.com/lepoco/wpfui — WPF-UI 4.3.0 (2026-05-04).
- https://docs.velopack.io/packaging/operating-systems/windows — install layout and stub.
- https://docs.velopack.io/integrating/shortcuts — `--shortcuts` values incl. `Startup`.
- https://docs.velopack.io/reference/cs/Velopack/VelopackApp — hook names and time limits.
- https://github.com/velopack/velopack/releases — stable 1.2.161, 1.3 prerelease with `--noStub`.
- https://v2.tauri.app/learn/system-tray/ — tray builder, Linux event caveat.
- https://v2.tauri.app/plugin/single-instance/ — register first, `deep-link` feature.
- https://v2.tauri.app/plugin/deep-linking/ — Windows new-process behaviour, `register()`.
- https://v2.tauri.app/plugin/autostart/ — `MacosLauncher`, permissions.
- https://v2.tauri.app/plugin/global-shortcut/ — permissions not enabled by default.
- https://v2.tauri.app/release/ — tauri 2.12.7 (2026-11-18).
- https://releases.electronjs.org/ — Electron 45.5.0 (2026-11-24).
- https://www.electronjs.org/docs/latest/api/app — `requestSingleInstanceLock`, `setLoginItemSettings`, `setAsDefaultProtocolClient` (not re-fetched 2026-11; API names long-standing).
- https://www.electronjs.org/docs/latest/api/global-shortcut — `register` returns false on conflict (not re-fetched 2026-11).
- https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core — .NET 10 LTS to 2028-11-14, .NET 11 STS released 2026-11-10, .NET 8/9 end 2026-11-10.

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — visual quality bar for desktop apps
- [[Window Management for Desktop Apps]] — close-to-tray, bringing the window to the front after a hand-off, tray-anchored popups, saving window placement.
- [[Notifications Settings Logging and System Integration]] — toasts, settings, logging, UAC, associations, deep-link parsing.
- [[IPC and Background Workers]] — full pipe framing, elevated helper protocol, work queues.
- [[MVVM and Dependency Injection]] — registering these services in the Generic Host.
- [[Desktop Starter Template]] · [[From Zero to Shipped Walkthrough]]
- [[Windows Paths Registry and Protocol Handlers Reference]] · [[Accessibility for Desktop Apps]] · [[Cross-Platform Desktop Frameworks Compared]] · [[macOS and Linux Packaging Basics]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[Clipboard Managers Build Guide]] · [[Hotkeys, Audio, Input and RGB]]
- [[Antivirus False Positives]] · [[Anti-Cheat Compatibility Checklist]] · [[Desktop Testing Crash Reporting and CI]]
