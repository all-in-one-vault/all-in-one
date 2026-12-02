---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, tray-apps]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "The app-type overview for Windows tray utilities: stack choice, a complete StayAwake tray app in C# with settings, start-with-Windows and power events, the core/shell architecture, packaging, auto-update and feature ideas."
use-when: ["building a Windows app that lives in the notification area", "choosing between a per-user tray app and a Windows Service", "turning a script into a background helper", "planning a keep-awake, audio, clipboard or focus-timer utility"]
stack: [csharp, dotnet, winforms, wpf, win32, tauri]
level: beginner
---

# Tray Utilities and Background Helpers Build Guide

> [!summary] TL;DR
> - A tray utility = **UI-free core** (timers, watchers, hotkeys) + **tray icon and menu** + a **settings window created on demand**. Most "cool personal utilities" are this shape: keep-awake, audio switchers, clipboard history, focus timers, screenshot tools and display tweakers.
> - Default stack: **C# WPF + a tray-icon library** for a Fluent settings window; **WinForms `NotifyIcon`** for the quickest menu-only helper.
> - Run as a **per-user process at login** (HKCU Run key, or `StartupTask` when packaged). Use a Windows Service only for work before login or as SYSTEM.
> - Idle CPU near 0%, idle RAM small, icon shows state, exit restores everything you changed.
> - Users never open tray apps, so **auto-update and code signing are mandatory**.

## Use this note when
- Your idea needs a background presence, global hotkeys, OS settings or event watching.
- Wrong note? The plumbing (single instance, hotkeys, toasts) is in depth in [[Tray Startup Single Instance and Hotkeys]] and [[Notifications Settings Logging and System Integration]]. Drawing over other apps is [[Overlays, Widgets and Desktop Skins Build Guide]]. Clipboard tools are [[Clipboard Managers Build Guide]].

Part of [[App Types Playbook MOC]].

---

## What it is
A Windows app whose main UI is an icon in the notification area: a right-click menu, maybe a small flyout, and a settings window opened now and then. The real work happens in the background: watching a folder, keeping the PC awake, switching display profiles, reacting to a hotkey or a game launch.

## Decision guide

| Choice | Use when |
|---|---|
| **C# WPF + tray library** (e.g. `H.NotifyIcon.Wpf`, from memory; the vault default is in [[Desktop Starter Template]]) | You need a real settings window with a Fluent look ([[Modern Windows Look and Fluent Design]]) |
| **C# WinForms `NotifyIcon`** | Quickest possible helper, menu-only, built into .NET |
| **WinUI 3** | You want WinUI controls; tray support needs a library or Win32 interop |
| **Tauri 2** | You prefer web UI and want a small binary ([[Windows Desktop Stack Picks]]) |
| **Windows Service + tray UI** | Work must run before login or as SYSTEM. Service and tray talk over a named pipe ([[IPC and Background Workers]]) |
| **AutoHotkey script** | Only for yourself, today ([[Automation Scripts and When to Graduate]]) |

Most utilities **don't** need a service. A per-user process started at login is simpler, needs no admin rights, and passes AV more easily.

---

## Architecture

```mermaid
flowchart LR
    Tray[Tray icon + menu] --> Core[Core service<br/>timers, watchers, hotkeys]
    Settings[Settings window<br/>created on demand] --> Core
    Core --> Store[(settings.json<br/>%APPDATA%)]
    Core --> Toast[Toasts]
    CLI[Optional CLI / pipe] --> Core
```
- **Create the settings window lazily** and dispose it on close, so idle RAM stays small.
- **Keep the core UI-free** so it can be tested and reused by a CLI ([[CLI Tools Build Guide]]) or a launcher extension ([[Raycast and PowerToys Command Palette Extensions]]).
- **Make the icon show state** (on, off, error). It's the whole UI most of the time.
- **One process, one instance.** A second launch should tell the first to open settings (named pipe), then exit.

## Folder layout
```text
StayAwake/
  src/StayAwake.Core/       # AwakeService, Settings, SettingsStore (no UI references)
  src/StayAwake.App/        # Program.cs, tray, settings window, icons/
  tests/StayAwake.Core.Tests/
  installer/                # Velopack or MSIX config
```

---

## Minimal working example: "StayAwake" (keep the PC awake from the tray)

A WinForms app with no main window. Create it with `dotnet new winforms -n StayAwake`, then replace `Program.cs`:

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

internal static class Program
{
    [DllImport("kernel32.dll")]
    private static extern uint SetThreadExecutionState(uint esFlags);
    private const uint ES_CONTINUOUS = 0x80000000;
    private const uint ES_SYSTEM_REQUIRED = 0x00000001;
    private const uint ES_DISPLAY_REQUIRED = 0x00000002;

    [STAThread]
    private static void Main()
    {
        using var mutex = new Mutex(true, @"Local\StayAwake.SingleInstance", out bool first);
        if (!first) return; // already running

        ApplicationConfiguration.Initialize();

        bool awake = false;
        var toggle = new ToolStripMenuItem("Keep awake");
        var tray = new NotifyIcon
        {
            Icon = SystemIcons.Application,
            Text = "StayAwake: off",
            Visible = true,
            ContextMenuStrip = new ContextMenuStrip(),
        };

        void Apply()
        {
            // Called on the UI thread, which lives for the whole app, so the state persists.
            SetThreadExecutionState(awake
                ? ES_CONTINUOUS | ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED
                : ES_CONTINUOUS);
            toggle.Checked = awake;
            tray.Text = awake ? "StayAwake: on" : "StayAwake: off";
        }

        toggle.Click += (_, _) => { awake = !awake; Apply(); };
        tray.DoubleClick += (_, _) => { awake = !awake; Apply(); };
        tray.ContextMenuStrip.Items.Add(toggle);
        tray.ContextMenuStrip.Items.Add(new ToolStripSeparator());
        tray.ContextMenuStrip.Items.Add("Exit", null, (_, _) => Application.Exit());

        Application.ApplicationExit += (_, _) => { awake = false; Apply(); tray.Visible = false; };
        Application.Run(); // message loop with no main form
    }
}
```
Replace `SystemIcons.Application` with your own `.ico` (16, 20, 24 and 32 px frames look sharp at every DPI). `SetThreadExecutionState` is the same API PowerToys Awake uses (from memory).

### Add-ons: settings, start with Windows, power events
Not run — check before use.
```csharp
using System.Text.Json;
using Microsoft.Win32;

public sealed record AppSettings(bool AwakeOnStart = false, bool KeepDisplayOn = true, bool StartWithWindows = false);

public static class SettingsStore
{
    private static readonly string Dir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "StayAwake");
    private static readonly string FilePath = Path.Combine(Dir, "settings.json");

    public static AppSettings Load()
    {
        try { return JsonSerializer.Deserialize<AppSettings>(File.ReadAllText(FilePath)) ?? new(); }
        catch (Exception e) when (e is FileNotFoundException or DirectoryNotFoundException or JsonException) { return new(); }
    }

    public static void Save(AppSettings s)
    {
        Directory.CreateDirectory(Dir);
        var tmp = FilePath + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(s, new JsonSerializerOptions { WriteIndented = true }));
        File.Move(tmp, FilePath, overwrite: true); // atomic-ish replace: no half-written file on crash
    }
}

public static class Startup
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";

    // Unpackaged apps only. MSIX apps use a StartupTask in Package.appxmanifest instead.
    public static void Set(bool on)
    {
        using var key = Registry.CurrentUser.OpenSubKey(RunKey, writable: true)!;
        if (on) key.SetValue("StayAwake", $"\"{Environment.ProcessPath}\" --background");
        else key.DeleteValue("StayAwake", throwOnMissingValue: false);
    }
}

// Power events: re-apply state after resume, pause work on battery if you want.
// SystemEvents needs a message loop (WinForms/WPF provide one).
// SystemEvents.PowerModeChanged += (_, e) => { if (e.Mode == PowerModes.Resume) Apply(); };
```

**From here, add** a global hotkey, a settings window and toasts using [[Tray Startup Single Instance and Hotkeys]].

---

## Key APIs

| Need | API |
|---|---|
| Tray icon (WinForms) | `System.Windows.Forms.NotifyIcon`, `ContextMenuStrip` |
| Tray icon (WPF) | A library such as H.NotifyIcon (from memory) or host a WinForms `NotifyIcon` |
| Single instance | Named `Mutex` + named pipe to signal the first instance |
| Start at login | HKCU `...\CurrentVersion\Run` (unpackaged) or `StartupTask` (MSIX) |
| Keep awake | `SetThreadExecutionState` |
| Global hotkey | `RegisterHotKey` / `UnregisterHotKey` + `WM_HOTKEY` |
| Power and session | `SystemEvents.PowerModeChanged`, `SystemEvents.SessionSwitch` (lock/unlock) |
| Process start/stop | WMI `Win32_ProcessStartTrace` (admin) or low-rate polling; see [[Game Detection and Per-Game Profiles]] |
| Folder watching | `FileSystemWatcher` with debounce |
| Toasts | Windows App SDK `AppNotificationManager` or Community Toolkit ([[Notifications Settings Logging and System Integration]]) |
| Explorer restart | Re-add icon on the `TaskbarCreated` registered message |
| Audio devices | Core Audio (NAudio / CSCore wrappers) — [[Hotkeys, Audio, Input and RGB]] |
| Display settings | [[Display Colour and Vibrance APIs]], [[Windows Display Settings Cookbook]] |

---

## Package and publish
- **Velopack** or **MSIX** ([[Packaging and Installers]], [[Auto-Update Options]]). A tray app *must* auto-update, because users never open it.
- **winget**: `wingetcreate new <installer-url>` once you have a stable installer URL.
- **Microsoft Store**: MSIX gives trusted install and updates. Start-up then uses `StartupTask` instead of the Run key, and the user can disable it in Settings > Apps > Startup.
- **Sign it.** Unsigned background apps are exactly what AV heuristics hate ([[Code Signing and SmartScreen]], [[Antivirus False Positives]]).
- Release flow: [[Desktop App Release Checklist]].

## Updates
- Velopack: check on start and every few hours, download in the background, apply on next restart, show a small "Updated to 1.3" toast.
- Never auto-restart in the middle of something the user is doing (a game, a recording).
- Secure the update channel: signed packages over HTTPS ([[Secure Auto-Update and Supply-Chain Safety]]).

---

## Monetise
- **One-time Pro licence** with a generous free core ([[Pricing Models for Desktop Utilities]]).
- Pro features that fit tray apps: profiles and schedules, multiple rules, automation triggers, settings sync.
- Sell through the stores and sites in [[Where to Sell Desktop Software]]; paywall patterns in [[Paywalls and Upgrade Prompts in Desktop Apps]].

---

## Feature ideas for this type
1. **Per-app keep-awake**: stay awake only while a chosen game, app or download is running.
2. **Audio device switcher**: a hotkey cycles outputs, with a per-game default ([[Hotkeys, Audio, Input and RGB]]).
3. **Clipboard history with a privacy filter** that skips anything a password manager or 2FA app marks as excluded ([[Clipboard Managers Build Guide]]).
4. **Night-mode scheduler**: switches theme, wallpaper and power plan at sunset ([[Wallpaper and Desktop Customisation Apps Build Guide]]).
5. **"What's using my GPU?"**: tray tooltip shows the top GPU process.
6. **Focus timer**: Pomodoro sessions from the tray, with Do Not Disturb on and a session log; per-game display colour profiles are another variant ([[Display Colour and Vibrance APIs]]).
7. **Mic mute indicator**: global hotkey mutes the default mic and the tray icon turns red.
8. **Break reminder**: gentle toast every 50 minutes, paused while a fullscreen game runs.
9. **Network watcher**: toast when ping to a game server spikes.
10. **Battery-aware profiles**: switch refresh rate and power plan when unplugged.

## Good existing examples to study
- **PowerToys** (Awake, Always On Top): open-source C# tray modules.
- **EarTrumpet**: per-app volume flyout, WPF, open source.
- **Twinkle Tray**: monitor brightness from the tray.
- **f.lux**: scheduling and a tiny UI.
- **Ditto** and **ShareX**: long-lived tray apps with lots of settings.

---

## Worked example
**Build a small real one end to end: "GameAwake".** It grows the StayAwake example above into something worth shipping: the PC stays awake *only while a chosen game or app is running*, a global hotkey (Ctrl+Alt+K) forces it on or off, the icon shows the state, and it auto-updates with Velopack. About an evening's work.

### Steps
1. **Create the solution.**
   ```text
   dotnet new sln -n GameAwake
   dotnet new classlib -n GameAwake.Core -o src/GameAwake.Core
   dotnet new winforms -n GameAwake.App -o src/GameAwake.App
   dotnet new xunit -n GameAwake.Core.Tests -o tests/GameAwake.Core.Tests
   dotnet sln add src/GameAwake.Core src/GameAwake.App tests/GameAwake.Core.Tests
   dotnet add src/GameAwake.App reference src/GameAwake.Core
   dotnet add tests/GameAwake.Core.Tests reference src/GameAwake.Core
   dotnet add src/GameAwake.App package Velopack
   ```
2. **Write the UI-free core** (`GameWatcher`): every 3 seconds it checks a set of process names and raises `ActiveChanged`. Polling a small name set every few seconds costs well under 1% CPU; WMI `Win32_ProcessStartTrace` is event-driven but needs admin, so polling is the right default for a per-user tray app.
3. **Add the hotkey window**: a hidden `NativeWindow` that calls `RegisterHotKey` and listens for `WM_HOTKEY` (`0x0312`).
4. **Wire the tray** in `Program.cs`: state = `forced ?? gameRunning`; apply with `SetThreadExecutionState`; update icon and tooltip.
5. **Store the watch list** in `%APPDATA%\GameAwake\settings.json` using the `SettingsStore` pattern above (temp file + replace).
6. **Add Velopack** first thing in `Main` and check for updates in the background on start and every 6 hours.
7. **Publish and pack**:
   ```text
   dotnet publish src/GameAwake.App -c Release -r win-x64 --self-contained -o publish
   dotnet tool install -g vpk
   vpk pack --packId GameAwake --packVersion 1.0.0 --packDir publish --mainExe GameAwake.App.exe
   ```
   Upload the `Releases/` folder output to GitHub Releases or any static host. Sign `GameAwake.App.exe` and the setup exe before upload ([[Code Signing and SmartScreen]]); `vpk pack` has signing options (**unverified** exact flag names, check `vpk pack --help`).
8. **Test the boring cases**: kill `explorer.exe` (icon must come back), sleep and resume (state must re-apply), two launches (second must exit), Exit (sleep must work again), uninstall (Run key gone).
9. **Ship**: winget manifest with `wingetcreate new <setup-url>`, a one-page site, and a Pro tier later (schedules, per-game display-off allowed).

### Core: process watcher
Not run — check before use.
```csharp
// src/GameAwake.Core/GameWatcher.cs
using System.Diagnostics;

namespace GameAwake.Core;

public sealed class GameWatcher : IDisposable
{
    private readonly HashSet<string> _names;          // e.g. "RobloxPlayerBeta", "cs2" (no .exe)
    private readonly System.Threading.Timer _timer;
    private bool _active;

    public event Action<bool, string?>? ActiveChanged; // (isActive, matchedName)

    public GameWatcher(IEnumerable<string> processNames, TimeSpan interval)
    {
        _names = new HashSet<string>(processNames.Select(n => n.Replace(".exe", "", StringComparison.OrdinalIgnoreCase)),
                                     StringComparer.OrdinalIgnoreCase);
        _timer = new System.Threading.Timer(_ => Tick(), null, TimeSpan.Zero, interval);
    }

    private void Tick()
    {
        string? match = null;
        foreach (var p in Process.GetProcesses())
        {
            using (p)
            {
                if (match is null && _names.Contains(p.ProcessName)) match = p.ProcessName;
            }
        }
        bool nowActive = match is not null;
        if (nowActive != _active)
        {
            _active = nowActive;
            ActiveChanged?.Invoke(nowActive, match);   // raised on a thread-pool thread
        }
    }

    public void Dispose() => _timer.Dispose();
}
```

### App: hotkey window and wiring
Not run — check before use.
```csharp
// src/GameAwake.App/HotkeyWindow.cs
using System.Runtime.InteropServices;

internal sealed class HotkeyWindow : NativeWindow, IDisposable
{
    [DllImport("user32.dll", SetLastError = true)] private static extern bool RegisterHotKey(IntPtr hWnd, int id, uint mods, uint vk);
    [DllImport("user32.dll")] private static extern bool UnregisterHotKey(IntPtr hWnd, int id);
    private const int WM_HOTKEY = 0x0312, Id = 1;
    private const uint MOD_ALT = 0x1, MOD_CONTROL = 0x2, MOD_NOREPEAT = 0x4000;

    public event Action? Pressed;
    public bool Registered { get; }

    public HotkeyWindow(Keys key)
    {
        CreateHandle(new CreateParams());              // message-only style hidden window
        Registered = RegisterHotKey(Handle, Id, MOD_CONTROL | MOD_ALT | MOD_NOREPEAT, (uint)key);
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WM_HOTKEY && m.WParam == Id) Pressed?.Invoke();
        base.WndProc(ref m);
    }

    public void Dispose() { UnregisterHotKey(Handle, Id); DestroyHandle(); }
}
```

Not run — check before use.
```csharp
// src/GameAwake.App/Program.cs
using System.Runtime.InteropServices;
using GameAwake.Core;
using Velopack;

internal static class Program
{
    [DllImport("kernel32.dll")] private static extern uint SetThreadExecutionState(uint f);
    private const uint ES_CONTINUOUS = 0x80000000, ES_SYSTEM_REQUIRED = 0x1;

    [STAThread]
    private static void Main()
    {
        VelopackApp.Build().Run();                     // must be first: handles install/uninstall hooks
        using var mutex = new Mutex(true, @"Local\GameAwake.SingleInstance", out bool first);
        if (!first) return;
        ApplicationConfiguration.Initialize();

        var ui = SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext();
        bool gameRunning = false; bool? forced = null; string? game = null;

        var tray = new NotifyIcon { Icon = SystemIcons.Application, Visible = true, ContextMenuStrip = new ContextMenuStrip() };
        void Apply()
        {
            bool on = forced ?? gameRunning;
            SetThreadExecutionState(on ? ES_CONTINUOUS | ES_SYSTEM_REQUIRED : ES_CONTINUOUS);
            tray.Text = forced is not null ? $"GameAwake: forced {(on ? "on" : "off")}"
                      : on ? $"GameAwake: on ({game})" : "GameAwake: waiting for a game";
            // Swap tray.Icon between an "on" and "off" .ico here.
        }

        var names = new[] { "RobloxPlayerBeta", "cs2", "obs64" }; // load from settings.json in the real app
        using var watcher = new GameWatcher(names, TimeSpan.FromSeconds(3));
        watcher.ActiveChanged += (active, name) => ui.Post(_ => { gameRunning = active; game = name; Apply(); }, null);

        using var hotkey = new HotkeyWindow(Keys.K);
        hotkey.Pressed += () => { forced = forced is null ? !gameRunning : null; Apply(); };
        if (!hotkey.Registered) tray.ShowBalloonTip(3000, "GameAwake", "Ctrl+Alt+K is used by another app.", ToolTipIcon.Warning);

        tray.ContextMenuStrip.Items.Add("Auto (follow games)", null, (_, _) => { forced = null; Apply(); });
        tray.ContextMenuStrip.Items.Add("Force on", null, (_, _) => { forced = true; Apply(); });
        tray.ContextMenuStrip.Items.Add("Force off", null, (_, _) => { forced = false; Apply(); });
        tray.ContextMenuStrip.Items.Add(new ToolStripSeparator());
        tray.ContextMenuStrip.Items.Add("Exit", null, (_, _) => Application.Exit());

        _ = CheckForUpdatesAsync();                    // background, never blocks the tray
        Application.ApplicationExit += (_, _) => { SetThreadExecutionState(ES_CONTINUOUS); tray.Visible = false; };
        Apply();
        Application.Run();
    }

    private static async Task CheckForUpdatesAsync()
    {
        try
        {
            var mgr = new UpdateManager("https://example.com/gameawake/releases"); // your static host or GitHub source
            if (!mgr.IsInstalled) return;              // running from a dev build
            var update = await mgr.CheckForUpdatesAsync();
            if (update is null) return;
            await mgr.DownloadUpdatesAsync(update);
            mgr.WaitExitThenApplyUpdates(update);      // applies when the user next exits, never mid-game
        }
        catch { /* log and move on: a failed update check must never crash a tray app */ }
    }
}
```
Velopack API names (`VelopackApp.Build().Run()`, `UpdateManager`, `CheckForUpdatesAsync`, `DownloadUpdatesAsync`, `WaitExitThenApplyUpdates`, `IsInstalled`) are from memory of Velopack 0.0.x docs — **unverified**, check the current docs before use. The real app also needs the TaskbarCreated re-add (most libraries handle it; plain `NotifyIcon` re-adds itself in recent .NET versions, **unverified**) and a settings window for the watch list.

### What it proves
- The core is testable without UI: fake the process list behind an interface and unit-test `ActiveChanged` edges.
- Every background helper in the feature list (audio switcher, mic mute, battery profiles) is the same three parts: watcher, hotkey, tray state.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Idle cost | Under 0.1% CPU and under ~40 MB RAM (WinForms/WPF, trimmed) when nothing is happening; no timers faster than needed; zero disk writes while idle |
| Icon | Crisp at 100–200% scaling (multi-size `.ico` with 16, 20, 24, 32, 40, 48 px); light and dark variants following the taskbar theme; state visible in the icon (on/off/error) and tooltip |
| Interaction | Left-click does the primary thing or opens a flyout; right-click shows a short menu (5–8 items) with the current state ticked; double-click never required |
| Flyout | Opens next to the tray on the correct monitor, closes on focus loss or Esc, matches Windows 11 styling (rounded corners, Mica/Acrylic, accent colour) |
| Settings | Created on demand and released on close (no hidden window kept alive); changes apply live; "Start with Windows" toggle that actually reflects the OS setting |
| Robustness | Survives Explorer restarts (`TaskbarCreated`), sleep/resume, monitor and DPI changes, RDP sessions, fast user switching |
| Exit | Restores every system change it made (execution state, audio device, display settings) and removes the icon immediately |
| Updates | Silent background check, applied on next start or at an idle moment, small "Updated to x.y" toast with release notes link |
| Discoverability | First-run toast or window explaining where the icon is and how to pin it out of the overflow area |

## What the best tray and menu-bar apps do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| A rich flyout instead of a long menu | EarTrumpet, Twinkle Tray, Bluetooth/volume flyouts | Flyouts feel native and show state |
| Scroll-on-icon to adjust a value | EarTrumpet (volume), Twinkle Tray (brightness) | Micro-interactions make tray apps beloved |
| Profiles and schedules | f.lux, Auto Dark Mode | Set once, forget forever |
| Per-app rules | EarTrumpet default devices, PowerToys Awake (keep awake while a process runs) | Context-aware automation |
| Menu-bar live stats | Stats (macOS), iStat Menus | Ambient numbers are a product category |
| Icon overflow management | Bartender, Ice (macOS) | Users fight icon clutter; keep yours useful or hidden |
| Global hotkeys with a visual OSD | PowerToys, Twinkle Tray | Feedback for invisible actions |
| "Pause for 1 hour" | Amphetamine (macOS), f.lux | Temporary overrides beat toggles users forget |

## Theme-aware tray icons
Not run — check before use.
```csharp
using Microsoft.Win32;

static class TrayTheme
{
    // Taskbar uses SystemUsesLightTheme (not AppsUseLightTheme)
    public static bool TaskbarIsLight() =>
        Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize",
                          "SystemUsesLightTheme", 0) is int v && v == 1;

    public static System.Drawing.Icon Load(string state)   // "on", "off", "error"
    {
        var variant = TaskbarIsLight() ? "dark" : "light";   // dark glyph on a light taskbar
        var path = Path.Combine(AppContext.BaseDirectory, "Assets", $"tray-{state}-{variant}.ico");
        // Ask for the size the shell wants at the current DPI (SM_CXSMICON scales with DPI in a PMv2 app)
        int size = System.Windows.Forms.SystemInformation.SmallIconSize.Width;
        return new System.Drawing.Icon(path, size, size);
    }
}
// Re-load on SystemEvents.UserPreferenceChanged (Category == General) and on DPI changes.
```
Design glyphs as simple monochrome shapes with one accent for state (for example a red dot for error). Windows 11 shows tray icons at 16 px at 100% scaling and 32 px at 200%.

## Flyout window next to the tray icon
Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows;

static class FlyoutPlacement
{
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] struct NOTIFYICONIDENTIFIER { public int cbSize; public IntPtr hWnd; public uint uID; public Guid guidItem; }
    [DllImport("shell32.dll")] static extern int Shell_NotifyIconGetRect(ref NOTIFYICONIDENTIFIER id, out RECT rect);

    // hwnd/uID of your NotifyIcon's hidden window (H.NotifyIcon and similar libraries expose them; WinForms needs reflection)
    public static void PlaceNear(Window flyout, IntPtr trayHwnd, uint trayId)
    {
        var id = new NOTIFYICONIDENTIFIER { cbSize = Marshal.SizeOf<NOTIFYICONIDENTIFIER>(), hWnd = trayHwnd, uID = trayId };
        var screen = System.Windows.Forms.Screen.FromPoint(System.Windows.Forms.Cursor.Position);
        var wa = screen.WorkingArea;                     // physical pixels
        int x = wa.Right, y = wa.Bottom;
        if (Shell_NotifyIconGetRect(ref id, out var r) == 0) { x = (r.L + r.R) / 2; y = r.T; }
        var dpi = PresentationSource.FromVisual(flyout)?.CompositionTarget.TransformToDevice.M11 ?? 1.0;
        double w = flyout.ActualWidth * dpi, h = flyout.ActualHeight * dpi;
        double left = Math.Clamp(x - w / 2, wa.Left + 12, wa.Right - w - 12);
        double top = y > wa.Bottom - 4 ? wa.Bottom - h - 12 : Math.Max(wa.Top + 12, y - h - 12);   // taskbar at bottom vs other edges
        flyout.Left = left / dpi; flyout.Top = top / dpi;
    }
}
// Show: flyout.Show(); PlaceNear(...); flyout.Activate(); Close on Deactivated and on Esc.
```
If the icon is in the overflow area the rect points there; fall back to the bottom-right of the working area. For Windows 11 styling, a WinUI 3 window with `MicaBackdrop` or a WPF window with `DwmSetWindowAttribute(DWMWA_SYSTEMBACKDROP_TYPE)` and rounded corners works ([[Modern Windows Look and Fluent Design]]).

## Toast with action buttons (Windows App SDK)
Not run — check before use.
```csharp
using Microsoft.Windows.AppNotifications;
using Microsoft.Windows.AppNotifications.Builder;

AppNotificationManager.Default.NotificationInvoked += (_, args) =>
{
    if (args.Arguments.TryGetValue("action", out var a) && a == "snooze") Snooze(TimeSpan.FromMinutes(10));
};
AppNotificationManager.Default.Register();      // unpackaged apps: call early; Unregister on exit

var toast = new AppNotificationBuilder()
    .AddArgument("action", "open")
    .AddText("Break time")
    .AddText("You've been focused for 50 minutes.")
    .AddButton(new AppNotificationButton("Snooze 10 min").AddArgument("action", "snooze"))
    .AddButton(new AppNotificationButton("Start break").AddArgument("action", "break"))
    .BuildNotification();
AppNotificationManager.Default.Show(toast);
static void Snooze(TimeSpan t) { }
```
Respect Focus/Do Not Disturb (Windows suppresses banners; do not try to bypass it) and keep toast frequency low.

## Second worked example: cross-platform tray app with Tauri 2 (Windows, macOS, Linux)
A different shape: one codebase for a tray/menu-bar utility on all three desktops, with a web UI for settings. Example: "Hydrate", a reminder app with a tray menu, pause option and settings window.

Not run — check before use.
```rust
// src-tauri/src/lib.rs — Cargo features: tauri = { version = "2", features = ["tray-icon"] }
use tauri::{
    menu::{Menu, MenuItem, CheckMenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager,
};

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, None))
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);   // menu-bar only, no Dock icon

            let pause = CheckMenuItem::with_id(app, "pause", "Pause reminders", true, false, None::<&str>)?;
            let settings = MenuItem::with_id(app, "settings", "Settings…", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&pause, &settings, &PredefinedMenuItem::separator(app)?, &quit])?;

            TrayIconBuilder::with_id("main")
                .icon(app.default_window_icon().unwrap().clone())
                .icon_as_template(true)                       // macOS: monochrome icon that adapts to the menu bar
                .tooltip("Hydrate")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, e| match e.id.as_ref() {
                    "settings" => { if let Some(w) = app.get_webview_window("settings") { let _ = w.show(); let _ = w.set_focus(); } }
                    "quit" => app.exit(0),
                    "pause" => { /* toggle state in managed state, update tooltip */ }
                    _ => {}
                })
                .on_tray_icon_event(|tray, e| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                        if let Some(w) = tray.app_handle().get_webview_window("settings") { let _ = w.show(); let _ = w.set_focus(); }
                    }
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|w, e| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = e { api.prevent_close(); let _ = w.hide(); } // close = hide
        })
        .run(tauri::generate_context!())
        .expect("error while running app");
}
```
Notes: the settings window is declared in `tauri.conf.json` with `"visible": false`; the autostart plugin handles the Run key (Windows), LaunchAgent (macOS) and `.desktop` autostart (Linux). Linux tray support depends on the desktop (GNOME needs the AppIndicator extension), so always provide a way to open settings without the tray. Builder method names are from Tauri 2 as remembered (**unverified**; `show_menu_on_left_click` was renamed in some 2.x versions). RAM is higher than a WinForms tray app (WebView2 loads only when the window opens if you create it lazily). See [[Mac and Linux Versions of Desktop Tools]] and [[Template - Tauri 2 Desktop App]].

## Common AI mistakes on tray apps
1. **Keeping the settings window alive hidden** (hundreds of MB for WPF/WebView) instead of creating it on demand.
2. **A 100 ms polling timer** "to check state" that keeps the CPU awake.
3. **Single 32 px icon** scaled by Windows into a blurry 16 px glyph; or a dark icon on a dark taskbar.
4. **No `TaskbarCreated` handling**, so the icon vanishes after Explorer restarts.
5. **Closing the app when the settings window closes** (`ShutdownMode` left at `OnLastWindowClose` in WPF).
6. **Writing to the Run key on every start** or ignoring the user's choice in Task Manager's Startup tab.
7. **Not restoring system changes on exit** (keep-awake still on, audio device switched).
8. **Showing a toast on every start.**
9. **Assuming the tray exists on Linux GNOME.**
10. **Elevating the whole tray app** for one admin feature instead of a helper or service ([[Windows Services Build Guide]]).

---

## Pitfalls
- **Windows 11 hides new tray icons** in the overflow. Tell users to pin the icon in Settings > Personalisation > Taskbar > Other system tray icons.
- **Explorer restarts** wipe tray icons. Libraries usually re-add on `TaskbarCreated`; test by killing `explorer.exe`.
- **Never block the UI thread.** A frozen tray menu feels like a crash.
- **Idle CPU should be near 0%.** Use event-driven APIs (FileSystemWatcher, power events) over polling loops.
- **Exit cleanly.** Restore execution state, display settings, hooks.
- **Don't run elevated by default.** A UAC prompt at every login is a top uninstall reason.
- **Run-key path with spaces** must be quoted.
- **Settings file corruption** on crash: write to a temp file, then replace.
- **Taskbar theme vs app theme**: tray icons follow `SystemUsesLightTheme`, not `AppsUseLightTheme`.
- **Flyouts on the wrong monitor** with multi-monitor taskbars; place relative to the icon rect or cursor.
- **Toast registration for unpackaged apps** needs `AppNotificationManager.Register()` early and an AUMID; test after install, not only from Visual Studio.
- **Linux trays** vary by desktop; never make the tray the only entry point.

## Checklist
- [ ] Single instance; second launch opens settings
- [ ] Icon shows state; tooltip under 128 characters
- [ ] Settings window created lazily, disposed on close
- [ ] Start-with-Windows toggle (off by default unless the app's purpose needs it)
- [ ] Idle CPU about 0%, idle RAM measured ([[Profiling CPU and Memory]])
- [ ] Explorer-restart and sleep/resume tested
- [ ] Signed, auto-updating installer; clean uninstall removes Run key
- [ ] Multi-size `.ico` with light and dark variants; state shown in icon and tooltip
- [ ] Flyout or settings window created on demand and disposed on close
- [ ] Explorer restart, sleep/resume and DPI change tested
- [ ] Exit restores every system change
- [ ] Cross-platform build (if any): macOS template icon, Linux fallback without tray

## Quick reference
| Task | Code / place |
|---|---|
| Run key | `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` |
| Settings folder | `%APPDATA%\YourApp\` (roaming) or `%LOCALAPPDATA%\YourApp\` (machine-specific, caches) |
| Keep awake | `SetThreadExecutionState(ES_CONTINUOUS \| ES_SYSTEM_REQUIRED)` |
| Allow sleep again | `SetThreadExecutionState(ES_CONTINUOUS)` |
| Check startup apps | Settings > Apps > Startup |
| Hotkey message | `WM_HOTKEY = 0x0312`; modifiers `MOD_ALT 0x1`, `MOD_CONTROL 0x2`, `MOD_SHIFT 0x4`, `MOD_WIN 0x8`, `MOD_NOREPEAT 0x4000` |
| Explorer restarted | `RegisterWindowMessage("TaskbarCreated")` then re-add the icon |
| Velopack pack | `vpk pack --packId X --packVersion 1.0.0 --packDir publish --mainExe X.exe` |

---

## FAQ
**Do I need admin rights or a service for a tray app?**
No. A per-user process started from the HKCU Run key (or an MSIX `StartupTask`) runs at login without UAC. Add a service only for pre-login or SYSTEM work, see [[Windows Services Build Guide]].

**Why does my icon not appear after install?**
Windows 11 puts new icons in the overflow flyout. Show a first-run toast or tooltip telling the user to pin it; there is no supported API to force-pin an icon.

**Will antivirus flag it?**
Unsigned background apps that start at login, watch processes and register hotkeys look like malware to heuristics. Sign every release, avoid packers, and submit false positives early ([[Antivirus False Positives]]).

**Polling or WMI for "game started"?**
Poll `Process.GetProcesses()` every 2–5 seconds for a per-user app; it is cheap and needs no admin. `Win32_ProcessStartTrace` is event-driven but needs elevation. Details in [[Game Detection and Per-Game Profiles]].

**How do updates work if users never open it?**
Check silently on start and every few hours, download in the background, and apply on next exit or restart (Velopack `WaitExitThenApplyUpdates`). Never restart while a game or recording runs. See [[Auto-Update Options]].

**Can I put it on the Microsoft Store?**
Yes, as MSIX (or as an MSI/EXE listing). Packaged apps use `StartupTask` in the manifest, and the user can switch it off in Settings > Apps > Startup; your toggle must read that state. Individual developer accounts have been free since 2024–2025 (**unverified** for 2026-11, check Partner Center). See [[Packaging and Installers]].

**What idle cost is acceptable?**
Aim for about 0% CPU and a working set under roughly 30–50 MB for WinForms, a bit more for WPF. Create the settings window only when opened and dispose it on close ([[Profiling CPU and Memory]]).

**How do I stop two copies running?**
A named `Mutex` in the `Local\` namespace for per-session single instance; signal the first copy over a named pipe to open settings. Full code in [[Tray Startup Single Instance and Hotkeys]].

**My hotkey does nothing. Why?**
`RegisterHotKey` fails (returns false) if another app owns the combination. Check the return value, tell the user, and let them rebind it in settings.
**WinForms, WPF, WinUI 3 or Tauri for a tray app?**
WinForms `NotifyIcon` for menu-only helpers (smallest), WPF with a tray library for rich Fluent-styled flyouts, WinUI 3 for the most native Windows 11 look (more packaging work), Tauri when the same app must run on macOS and Linux.

**How do I make the icon stay visible instead of in the overflow?**
Only the user can pin it (Settings > Personalisation > Taskbar > Other system tray icons). Show a first-run hint with a screenshot; never try to force it.

**Can a tray app have a global hotkey without admin?**
Yes: `RegisterHotKey` works per user without elevation. It fails if another app already registered the same combination, so let users change it.

---

## Unverified / changes fast
- Tray-icon library names and their current maintenance (H.NotifyIcon).
- That PowerToys Awake uses `SetThreadExecutionState`.
- Exact Windows 11 Settings path for pinning tray icons (it has moved between builds).
- Velopack API and `vpk` flag names in the worked example (the project moves quickly).
- Microsoft Store individual developer registration being free in 2026-11.
- Tauri 2 tray builder method names across 2.x releases; GNOME AppIndicator requirements.
- `Shell_NotifyIconGetRect` behaviour for icons in the Windows 11 overflow flyout.

## Real-world references
- [[Template - WPF Tray Utility]] — the AI Build Kit starting point for this app type (solution layout, tray, settings, packaging).
- [[Reference Repos - Windows Desktop Apps]] and [[Reference Repos - Gaming Utilities and Hardware Tools]] — PowerToys, EarTrumpet, Twinkle Tray and similar repos to read.
- [[Official Documentation Directory]] — where the Win32, .NET and Windows App SDK docs live.
- [[Platform Policies and Guidelines Directory]] — Microsoft Store policies for packaged tray apps.
- PowerToys source (Awake module): https://github.com/microsoft/PowerToys
- EarTrumpet source: https://github.com/File-New-Project/EarTrumpet
- Velopack docs: https://docs.velopack.io
- `SetThreadExecutionState` reference: https://learn.microsoft.com/windows/win32/api/winbase/nf-winbase-setthreadexecutionstate

## Sources
- No new web pages were read for this note (search budget went to fast-changing platform notes). It is built on the [[Desktop App Engineering MOC]] notes and Win32/.NET API knowledge.
- https://learn.microsoft.com/windows/package-manager/package/repository — winget submission, shared with [[CLI Tools Build Guide]].
- https://learn.microsoft.com/windows/win32/api/shellapi/nf-shellapi-shell_notifyicongetrect — icon rectangle (from memory, not re-fetched 2026-12-01).
- https://learn.microsoft.com/windows/apps/windows-app-sdk/notifications/app-notifications/app-notifications-quickstart — app notifications (from memory).
- https://v2.tauri.app/learn/system-tray/ — Tauri 2 tray (from memory).
- https://github.com/File-New-Project/EarTrumpet — tray flyout reference implementation.

## Related
- [[Windows Services Build Guide]] — when the tray app needs an elevated or pre-login half
- [[Mac and Linux Versions of Desktop Tools]] — porting the tray app to macOS and Linux
- [[Tray Startup Single Instance and Hotkeys]] · [[Notifications Settings Logging and System Integration]] · [[IPC and Background Workers]]
- [[Hotkeys, Audio, Input and RGB]] · [[Display Colour and Vibrance APIs]] · [[Game Detection and Per-Game Profiles]]
- [[Desktop Starter Template]] · [[Windows Desktop Stack Picks]] · [[Packaging and Installers]] · [[Auto-Update Options]]
- [[Clipboard Managers Build Guide]] · [[Automation Scripts and When to Graduate]]
- [[App Types Playbook MOC]]
