---
created: 2026-11-27
updated: 2026-11-30
tags: [app-building, gaming-utility, walkthrough]
source: claude-chat
cssclasses: [sec-gaming]
type: walkthrough
summary: "The full C# WinForms build of a per-game profile tray utility (power plan, default audio device, FPS overlay, optional display colour) in 13 steps, from single instance and foreground watcher to crash-safe journal, watchdog, hotkeys, auto-start and packaging."
use-when: ["writing the code for a per-game profile tray utility (power plan, audio device, overlay, display settings)", "implementing crash-safe restore with a journal and watchdog process", "wiring SetWinEventHook, RegisterHotKey and SystemEvents together in WinForms", "checking a test plan and performance budget for a tray utility"]
stack: [csharp, dotnet, winforms, win32]
level: advanced
verified: 2026-11-27
---

# Project Walkthrough: Gaming Tray Utility

> [!summary] TL;DR
> - **What it builds:** a tray app (here called `GameTray`) that, when a profiled game comes to the front, switches the **power plan**, the **default audio device** and an **FPS overlay**, plus **display colour** as one optional module, and puts everything back afterwards.
> - **Order matters:** Program (recover first) → Log → Tray → ForegroundWatcher → ProfileEngine → **profile modules** → **StateJournal** → **Watchdog** → Hotkeys → AutoStart → SystemHooks → wizard → packaging.
> - **Modules:** each per-game feature is an `IProfileModule` that journals the original *before* its first change; one module failing never blocks the others.
> - **Crash safety:** journal originals (atomic, write-through) *before* the first write; restore from Quit, the watchdog (`--watchdog <pid>`, same exe) and `RecoverIfDirty("startup")`.
> - **Everything event-driven** (WinEvent, `WM_HOTKEY`, `SystemEvents`): 0 % idle CPU, < 60 MB.
> - **Only two rights on other processes:** query-limited (exe path) and `SYNCHRONIZE` (exit wait).
> - Target **.NET 10** (`net10.0-windows`); .NET 8 left support on 2026-11-10 (**verify**).

## Use this note when
- You're building a per-game profile tray utility (power plan, audio device, overlay, display settings) and want code in build order.
- You need a reference implementation of journal + watchdog + recover-on-launch for *any* tool that changes system state (power plan, audio, resolution, colour).
- You're building the display colour utility in [[Blueprint - Build a Display Colour Utility]]: its code is the colour module here plus the shared shell.

Read instead: [[Per-Game Profile Data Model and UI]] for the model classes used here; [[Performance Tweaks - Real vs Placebo]] for power plans; [[Hotkeys, Audio, Input and RGB]] for audio endpoints; [[Overlays, FPS Counters and Anti-Cheat Safety]] for the overlay window; [[GPU Vendor Wrapper Design]] for colour backend internals; [[Tray Startup Single Instance and Hotkeys]] for general tray-app patterns.

## Quick reference

| Thing | Value |
|---|---|
| Single-instance mutex | `Local\GameTray-5b0f6a7e-instance` |
| "Show window" event | `Local\GameTray-5b0f6a7e-show` |
| Watchdog mode | `GameTray.exe --watchdog <pid>`; mutex `Local\GameTray-watchdog-<pid>` |
| Start minimised | `--tray` |
| Settings | `%APPDATA%\GameTray\settings.json` (+ `.bak`) |
| Journal | `%LOCALAPPDATA%\GameTray\journal.json` |
| Logs | `%LOCALAPPDATA%\GameTray\logs\gametray-yyyyMMdd.log`, 7 kept |
| Auto-start | `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, value `GameTray` = `"<exe>" --tray` |
| Default hotkeys | Ctrl+Alt+G toggle, Ctrl+Alt+R panic reset, Ctrl+Alt+P cycle (`MOD_NOREPEAT`) |
| Modules | `power`, `audio`, `overlay`, `colour` (optional) |
| Debounce | 200 ms default (50–2000 clamp) |
| Re-apply delays | Display change 1000 ms, resume 2500 ms |
| Watchdog grace | 300 ms after parent exit |
| Budget | 0 % idle CPU, < 60 MB tray, < 15 MB watchdog |

| Step | Class(es) | Key API |
|---|---|---|
| 1 | `Program`, `CrashGuard` | `Mutex`, `EventWaitHandle`, unhandled-exception hooks |
| 3 | `TrayApp`, `AppSettingsHolder` | `NotifyIcon`, `ApplicationContext` |
| 4 | `ForegroundWatcher` | `SetWinEventHook`, `GetMonitorInfo` |
| 5 | `ProfileEngine`, `ProfileMerge`, `ProcessExitWatcher` | `OpenProcess(SYNCHRONIZE)`, `RegisterWaitForSingleObject` |
| 6 | `IProfileModule`, `PowerPlanModule`, `AudioDeviceModule`, `OverlayModule`, `ColourModule` (+ `DisplayController`) | `PowerSetActiveScheme`, Core Audio, `IColorBackend` router |
| 7 | `StateJournal` | `FileOptions.WriteThrough`, `File.Move(overwrite)` |
| 8 | `Watchdog`, `EcoQos` | `Process.WaitForExit`, `SetProcessInformation(ProcessPowerThrottling = 4)` |
| 9 | `HotkeyManager` | `RegisterHotKey`, `HWND_MESSAGE` |
| 10 | `AutoStart` | `Registry.CurrentUser` |
| 11 | `SystemHooks` | `SystemEvents.DisplaySettingsChanged/PowerModeChanged/SessionEnding` |

A complete, build-it-in-order walkthrough of a sellable per-game profile tray utility: when a profiled game comes to the front it switches the power plan, the default audio device and an FPS overlay, and optionally display colour; tray menu, global hotkeys, start with Windows, and **crash-safe reset** (journal + watchdog + recover-on-launch). The shell (Steps 1–5 and 7–13) suits any tool that changes system state per game; swap or add modules for keybinds, RGB scenes or resolution. Supporting notes: [[Per-Game Profile Data Model and UI]] (settings model, matcher, storage), [[Performance Tweaks - Real vs Placebo]] (power plans done honestly), [[Hotkeys, Audio, Input and RGB]] (audio endpoints), [[Overlays, FPS Counters and Anti-Cheat Safety]] (overlay window), [[GPU Vendor Wrapper Design]] and [[Blueprint - Build a Display Colour Utility]] (colour module), [[Windows Display Settings Cookbook]] (display identity, resolution, HDR), [[Anti-Cheat Compatibility Checklist]] (what the app must never do).

> Status: **untested sketch**. The code is written to compile on .NET 10 (and .NET 8/9) WinForms and follows the Microsoft docs cited, but it has not been built and run as a project. Expect small fixes.

## What you'll have at the end

| Feature | Where |
|---|---|
| Tray icon + menu (Enabled, current profile, Reset, Start with Windows, Quit) | Step 3 |
| Foreground watcher with debounce, exe path, monitor, fullscreen flag | Step 4 |
| Per-game profiles with Default inheritance | Step 5 |
| Modules: power plan, default audio device, FPS overlay, display colour (NVIDIA/AMD/Intel/gamma behind one interface) | Step 6 |
| Journal of originals written **before** the first change | Step 7 |
| Watchdog process + restore-on-next-launch | Step 8 |
| Global hotkeys incl. panic reset | Step 9 |
| Start with Windows (HKCU Run) | Step 10 |
| Re-apply on display change / resume / session end | Step 11 |
| Packaging, signing, update check | Step 13 |

## Architecture

```mermaid
flowchart TB
  subgraph Tray["GameTray.exe (user mode, no admin)"]
    UI[TrayApp: NotifyIcon + SettingsForm]
    FW[ForegroundWatcher<br/>SetWinEventHook out-of-context]
    PE[ProfileEngine<br/>match + merge + revert policy]
    PP[PowerPlanModule]
    AU[AudioDeviceModule]
    OV[OverlayModule]
    CM[ColourModule<br/>optional]
    DC[DisplayController<br/>router + status]
    INV[DisplayInventory<br/>QueryDisplayConfig cache]
    J[(StateJournal<br/>journal.json)]
    HK[HotkeyManager<br/>RegisterHotKey]
    SE[SystemEvents<br/>display/power/session]
    FW --> PE
    PE --> PP & AU & OV & CM
    CM --> DC --> INV
    HK --> PE
    SE --> PE
    PP & AU & DC -->|record originals first| J
  end
  subgraph Backends
    NV[NvapiBackend] --- AMD[AdlxBackend] --- INT[IgclBackend] --- GM[GammaBackend]
  end
  DC --> Backends
  WD["GameTray.exe --watchdog &lt;pid&gt;"] -->|waits on parent exit| Tray
  WD -->|if journal dirty: restore| J
```

## Step 0: project setup

Not run — check before use.
```xml
<!-- GameTray.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net10.0-windows</TargetFramework>   <!-- .NET 10 LTS; net8.0 left support 2026-11-10 (verify) -->
    <UseWindowsForms>true</UseWindowsForms>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>          <!-- NVAPI function pointers (colour module) -->
    <ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>
    <ApplicationIcon>Assets\app.ico</ApplicationIcon>
    <RuntimeIdentifier>win-x64</RuntimeIdentifier>
    <SelfContained>true</SelfContained>
    <PublishSingleFile>true</PublishSingleFile>
    <InvariantGlobalization>true</InvariantGlobalization>
    <Version>1.0.0</Version>
  </PropertyGroup>
</Project>
```

Folder layout:

```text
GameTray/
  Program.cs              entry, single instance, crash hooks, watchdog mode
  TrayApp.cs              ApplicationContext: tray icon, menu, wiring
  Core/ForegroundWatcher.cs  Core/ProfileEngine.cs  Core/DisplayController.cs
  Core/DisplayInventory.cs   Core/StateJournal.cs   Core/Watchdog.cs
  Core/HotkeyManager.cs      Core/AutoStart.cs      Core/ProcessExitWatcher.cs  Core/Log.cs
  Modules/   (IProfileModule, PowerPlanModule, AudioDeviceModule, AudioEndpoints, OverlayModule, ColourModule, SettingRestore)
  Backends/  (IColorBackend, BackendRouter, NvapiBackend, AdlxBackend, IgclBackend, GammaBackend)  <- colour module only
  Model/     (AppSettings, Profile, ProfileMatcher, SettingsStore)  <- from Per-Game Profile Data Model and UI
  Interop/   (Gdi, Ccd)                                             <- from Windows Display Settings Cookbook
tests/GameTray.Tests/  (matcher, journal, merge, modules with fakes, struct sizes, FakeBackend)
```

WinForms is chosen for the fewest moving parts: `NotifyIcon` is built in and P/Invoke is trivial. A WinUI 3 front-end can come later (tray then needs a library such as H.NotifyIcon, MIT, which supports WinUI and WPF). See [[Choosing an App Stack]].

## Step 1: Program.cs (single instance, crash hooks, recovery first)

Not run — check before use.
```csharp
internal static class Program
{
    private const string MutexName = @"Local\GameTray-5b0f6a7e-instance";
    internal const string ShowEventName = @"Local\GameTray-5b0f6a7e-show";

    [STAThread]
    private static int Main(string[] args)
    {
        if (args.Length >= 2 && args[0] == "--watchdog")
            return Watchdog.Run(int.Parse(args[1]));                  // Step 8

        using var mutex = new Mutex(initiallyOwned: true, MutexName, out bool isFirst);
        if (!isFirst)
        {
            // Second launch (e.g. user double-clicked again): ask the running copy to show its window.
            try { using var ev = EventWaitHandle.OpenExisting(ShowEventName); ev.Set(); } catch { }
            return 0;
        }

        Log.Init();
        Log.Info($"GameTray {Application.ProductVersion} starting, args={string.Join(' ', args)}");

        // 1) Before anything else: if the last run died with changed settings, put them back.
        StateJournal.RecoverIfDirty("startup");

        ApplicationConfiguration.Initialize();
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
        Application.ThreadException += (_, e) => CrashGuard.Handle(e.Exception, "UI thread");
        AppDomain.CurrentDomain.UnhandledException += (_, e) => CrashGuard.Handle(e.ExceptionObject as Exception, "AppDomain");
        TaskScheduler.UnobservedTaskException += (_, e) => { Log.Error(e.Exception, "unobserved task"); e.SetObserved(); };
        AppDomain.CurrentDomain.ProcessExit += (_, _) => StateJournal.RecoverIfDirty("process exit");

        Watchdog.Spawn();                                               // Step 8
        Application.Run(new TrayApp(startHidden: args.Contains("--tray")));
        return 0;
    }
}

internal static class CrashGuard
{
    private static int _handling;
    public static void Handle(Exception? ex, string where)
    {
        if (Interlocked.Exchange(ref _handling, 1) == 1) return;        // avoid re-entrancy loops
        Log.Error(ex, $"fatal in {where}");
        try { StateJournal.RecoverIfDirty("crash"); } catch (Exception e) { Log.Error(e, "restore during crash failed"); }
        try
        {
            MessageBox.Show("GameTray hit an error and restored your normal settings.\nDetails are in the log.",
                            "GameTray", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
        catch { }
        Environment.Exit(1);
    }
}
```

## Step 2: logging (you will need it for support)

Not run — check before use.
```csharp
internal static class Log
{
    private static readonly object Gate = new();
    private static string _path = "";
    public static string Folder { get; } = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GameTray", "logs");

    public static void Init()
    {
        Directory.CreateDirectory(Folder);
        _path = Path.Combine(Folder, $"gametray-{DateTime.Now:yyyyMMdd}.log");
        foreach (var old in new DirectoryInfo(Folder).GetFiles("*.log").OrderByDescending(f => f.Name).Skip(7))
            try { old.Delete(); } catch { }                              // keep a week
    }
    public static void Info(string m) => Write("INFO", m);
    public static void Error(Exception? e, string m) => Write("ERROR", $"{m}: {e}");
    private static void Write(string level, string m)
    {
        lock (Gate) { try { File.AppendAllText(_path, $"{DateTime.Now:HH:mm:ss.fff} {level} {m}{Environment.NewLine}"); } catch { } }
    }
}
```

Never log window titles by default (they can contain private document names). Log exe names only.

## Step 3: TrayApp (ApplicationContext)

Not run — check before use.
```csharp
internal sealed class TrayApp : ApplicationContext
{
    private readonly NotifyIcon _icon;
    private readonly ToolStripMenuItem _enabledItem, _profileItem, _autoStartItem;
    private readonly AppSettingsHolder _settings = new(SettingsStore.Load());
    private readonly DisplayInventory _inventory = new();
    private readonly DisplayController _displays;
    private readonly IProfileModule[] _modules;
    private readonly ProfileEngine _engine;
    private readonly ForegroundWatcher _foreground;
    private readonly HotkeyManager _hotkeys = new();
    private readonly EventWaitHandle _showEvent = new(false, EventResetMode.AutoReset, Program.ShowEventName);
    private readonly SynchronizationContext _ui;
    private SettingsForm? _form;

    public TrayApp(bool startHidden)
    {
        _ui = SynchronizationContext.Current ?? new WindowsFormsSynchronizationContext();
        var router = BackendFactory.CreateRouter();
        _displays = new DisplayController(_inventory, router);
        _modules = new IProfileModule[]
        {
            new PowerPlanModule(),
            new AudioDeviceModule(new AudioEndpoints()),
            new OverlayModule(),
            new ColourModule(_displays, _inventory, _settings),       // optional: unavailable on unsupported GPUs
        };
        _engine = new ProfileEngine(_settings, _modules, router, _inventory);
        _engine.Activity += msg => _ui.Post(_ => UpdateStatus(msg), null);

        _enabledItem   = new ToolStripMenuItem("Enabled", null, (_, _) => ToggleEnabled()) { Checked = _settings.Value.Enabled };
        _profileItem   = new ToolStripMenuItem("Profile: Desktop") { Enabled = false };
        _autoStartItem = new ToolStripMenuItem("Start with Windows", null, (_, _) => ToggleAutoStart()) { Checked = AutoStart.IsEnabled() };

        var menu = new ContextMenuStrip();
        menu.Items.AddRange(new ToolStripItem[] {
            _enabledItem, _profileItem, new ToolStripSeparator(),
            new ToolStripMenuItem("Open GameTray…", null, (_, _) => ShowSettings()),
            new ToolStripMenuItem("Restore normal settings now", null, (_, _) => _engine.PanicReset()),
            _autoStartItem, new ToolStripSeparator(),
            new ToolStripMenuItem("Quit", null, (_, _) => Quit()) });

        _icon = new NotifyIcon
        {
            Icon = new Icon(typeof(TrayApp), "Assets.app.ico"),   // embedded resource; or SystemIcons.Application while prototyping
            Text = "GameTray",
            ContextMenuStrip = menu,
            Visible = true
        };
        _icon.DoubleClick += (_, _) => ShowSettings();

        _foreground = new ForegroundWatcher(_settings.Value.DebounceMs, _inventory);
        _foreground.Changed += _engine.OnForeground;

        RegisterHotkeys();
        SystemHooks.Attach(_engine, _inventory);                      // Step 11

        // Second-instance "show me" signal, marshalled to the UI thread.
        ThreadPool.RegisterWaitForSingleObject(_showEvent, (_, _) => _ui.Post(_ => ShowSettings(), null), null, -1, false);

        _foreground.EmitCurrent();                                    // apply for whatever is in front right now
        if (!startHidden) ShowSettings();
    }

    private void RegisterHotkeys()
    {
        foreach (var hk in _settings.Value.Hotkeys)
        {
            bool ok = _hotkeys.Register(hk.Action, hk.Modifiers, hk.VirtualKey, () => _engine.OnHotkey(hk.Action));
            if (!ok) _icon.ShowBalloonTip(4000, "GameTray", $"Hotkey for '{hk.Action}' is already used by another app. Pick another in Settings.", ToolTipIcon.Warning);
        }
    }

    private void UpdateStatus(string msg) { _profileItem.Text = "Profile: " + _engine.CurrentProfileName; _icon.Text = Truncate("GameTray – " + _engine.CurrentProfileName, 127); }
    private static string Truncate(string s, int n) => s.Length <= n ? s : s[..n];

    private void ToggleEnabled()
    {
        _settings.Update(s => s with { Enabled = !s.Enabled });
        _enabledItem.Checked = _settings.Value.Enabled;
        if (!_settings.Value.Enabled) _engine.RestoreDefaults("disabled"); else _foreground.EmitCurrent();
    }

    private void ToggleAutoStart() { AutoStart.Set(!AutoStart.IsEnabled()); _autoStartItem.Checked = AutoStart.IsEnabled(); }

    private void ShowSettings()
    {
        if (_form is { IsDisposed: false }) { _form.Activate(); return; }
        _form = new SettingsForm(_settings, _engine, _inventory, _displays);
        _form.Show();
    }

    private void Quit()
    {
        Log.Info("quit requested");
        _engine.RestoreDefaults("quit");          // put every changed setting back (power, audio, colour)
        StateJournal.MarkClean();                  // watchdog sees a clean journal and exits quietly
        _foreground.Dispose(); _hotkeys.Dispose(); SystemHooks.Detach();
        foreach (var m in _modules.OfType<IDisposable>()) m.Dispose();   // closes the overlay window
        _displays.Dispose();
        _icon.Visible = false; _icon.Dispose();
        ExitThread();
    }
}

/// Tiny thread-safe holder so every component sees the latest settings and saves are debounced.
internal sealed class AppSettingsHolder
{
    private AppSettings _value;
    private readonly System.Threading.Timer _saveTimer;
    public AppSettingsHolder(AppSettings initial) { _value = initial; _saveTimer = new(_ => SettingsStore.Save(Value)); }
    public AppSettings Value => Volatile.Read(ref _value);
    public void Update(Func<AppSettings, AppSettings> f)
    {
        AppSettings old, next;
        do { old = Value; next = f(old); } while (Interlocked.CompareExchange(ref _value, next, old) != old);
        _saveTimer.Change(500, Timeout.Infinite);                     // debounce disk writes
    }
}
```

`SettingsForm` is ordinary WinForms UI: a "now" panel on the left, profiles list on the right with one section per module (audio, power plan, overlay, display), the layout sketched in [[Per-Game Profile Data Model and UI]]. Keep it out of this note.

## Step 4: ForegroundWatcher

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Text;

internal sealed class ForegroundWatcher : IDisposable
{
    private delegate void WinEventProc(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time);

    [DllImport("user32.dll")] private static extern IntPtr SetWinEventHook(uint min, uint max, IntPtr hmod, WinEventProc proc, uint pid, uint tid, uint flags);
    [DllImport("user32.dll")] private static extern bool UnhookWinEvent(IntPtr hook);
    [DllImport("user32.dll")] private static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(IntPtr hwnd, StringBuilder sb, int max);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(IntPtr hwnd, StringBuilder sb, int max);
    [DllImport("user32.dll")] private static extern bool GetWindowRect(IntPtr hwnd, out RECT r);
    [DllImport("user32.dll")] private static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint flags);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern bool GetMonitorInfo(IntPtr hmon, ref MONITORINFOEX mi);

    [StructLayout(LayoutKind.Sequential)] private struct RECT { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct MONITORINFOEX
    {
        public int cbSize; public RECT rcMonitor, rcWork; public uint dwFlags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string szDevice;   // \\.\DISPLAY1
    }

    private const uint EVENT_SYSTEM_FOREGROUND = 0x0003, WINEVENT_OUTOFCONTEXT = 0x0000,
                       WINEVENT_SKIPOWNPROCESS = 0x0002, MONITOR_DEFAULTTONEAREST = 2;
    private static readonly HashSet<string> ShellClasses = new(StringComparer.Ordinal)
        { "Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "Windows.UI.Core.CoreWindow" };

    private readonly WinEventProc _proc;        // MUST stay referenced, or the GC collects it and the hook crashes
    private readonly IntPtr _hook;
    private readonly System.Windows.Forms.Timer _debounce;
    private readonly DisplayInventory _inventory;
    private IntPtr _pendingHwnd;

    public event Action<ForegroundInfo, uint>? Changed;     // (info, pid)

    public ForegroundWatcher(int debounceMs, DisplayInventory inventory)
    {
        _inventory = inventory;
        _proc = OnWinEvent;
        _hook = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, IntPtr.Zero, _proc, 0, 0,
                                WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS);
        if (_hook == IntPtr.Zero) throw new InvalidOperationException("SetWinEventHook failed");
        _debounce = new System.Windows.Forms.Timer { Interval = Math.Clamp(debounceMs, 50, 2000) };
        _debounce.Tick += (_, _) => { _debounce.Stop(); Emit(_pendingHwnd); };
    }

    // Called on the UI thread (the one that installed the hook), because it pumps messages.
    private void OnWinEvent(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time)
    {
        if (ev != EVENT_SYSTEM_FOREGROUND || hwnd == IntPtr.Zero) return;
        _pendingHwnd = hwnd;
        _debounce.Stop(); _debounce.Start();                          // restart: alt-tab storms collapse to one event
    }

    public void EmitCurrent() => Emit(GetForegroundWindow());

    private void Emit(IntPtr hwnd)
    {
        if (hwnd == IntPtr.Zero) return;
        var cls = new StringBuilder(256); GetClassName(hwnd, cls, cls.Capacity);
        GetWindowThreadProcessId(hwnd, out uint pid);
        if (pid == 0 || pid == Environment.ProcessId) return;
        bool isShell = ShellClasses.Contains(cls.ToString());

        string? exe = SafeProcessQuery.TryGetExePath(pid);             // query-limited access only
        if (exe is null) return;                                       // protected/elevated process: ignore

        var title = new StringBuilder(512); GetWindowText(hwnd, title, title.Capacity);
        var mon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
        var mi = new MONITORINFOEX { cbSize = Marshal.SizeOf<MONITORINFOEX>() };
        string? gdiName = GetMonitorInfo(mon, ref mi) ? mi.szDevice : null;
        bool fullscreen = !isShell && GetWindowRect(hwnd, out var r) &&
                          r.Left <= mi.rcMonitor.Left && r.Top <= mi.rcMonitor.Top &&
                          r.Right >= mi.rcMonitor.Right && r.Bottom >= mi.rcMonitor.Bottom;

        var devicePath = gdiName is null ? null : _inventory.DevicePathForGdi(gdiName);
        var info = new ForegroundInfo(exe, title.ToString(), devicePath, fullscreen,
                                      SteamAppIndex.TryGetAppId(exe));   // from the Steam library scan; may be null
        Changed?.Invoke(info, pid);
    }

    public void Dispose() { _debounce.Dispose(); if (_hook != IntPtr.Zero) UnhookWinEvent(_hook); }
}
```

`SafeProcessQuery` is defined in [[Anti-Cheat Compatibility Checklist]]. `SteamAppIndex` is a dictionary built from the library scan in [[Launchers, Capture and Integrations]]; return null until you build it.

## Step 5: ProfileEngine

Not run — check before use.
```csharp
internal sealed class ProfileEngine
{
    private readonly AppSettingsHolder _settings;
    private readonly IReadOnlyList<IProfileModule> _modules;
    private readonly BackendRouter _router;                  // only for the shared restore path
    private readonly DisplayInventory _inventory;
    private readonly ProcessExitWatcher _exitWatcher = new();
    private Guid _lastAppliedId = Guid.Empty;
    private uint _activeGamePid;
    private ForegroundInfo? _lastForeground;

    public event Action<string>? Activity;
    public string CurrentProfileName { get; private set; } = "Desktop";

    public ProfileEngine(AppSettingsHolder s, IReadOnlyList<IProfileModule> modules, BackendRouter router, DisplayInventory inv)
    { _settings = s; _modules = modules; _router = router; _inventory = inv; _exitWatcher.Exited += OnGameExited; }

    public void OnForeground(ForegroundInfo fg, uint pid)
    {
        _lastForeground = fg;
        var s = _settings.Value;
        if (!s.Enabled) return;

        var match = ProfileMatcher.Find(s.Games, fg);
        if (match is not null)
        {
            ApplyProfile(match.Profile, fg);
            if (_activeGamePid != pid) { _activeGamePid = pid; _exitWatcher.Watch(pid); }
            return;
        }
        // Not a game. Under OnExitOnly we keep the game profile until the game process ends.
        if (s.Revert == RevertPolicy.OnExitOnly && _activeGamePid != 0) return;
        RestoreDefaults("non-game in front");
    }

    private void OnGameExited(uint pid)
    {
        if (pid != _activeGamePid) return;
        _activeGamePid = 0;
        RestoreDefaults("game exited");
    }

    private void ApplyProfile(Profile p, ForegroundInfo fg)
    {
        if (_lastAppliedId == p.Id) { foreach (var m in _modules) m.VerifyAndReapply(); return; }   // idempotent
        var merged = ProfileMerge.MergeModules(_settings.Value.Default, p);   // Default inheritance per module
        foreach (var m in _modules)
        {
            if (!m.IsAvailable) continue;                                     // e.g. colour on an unsupported GPU
            try { m.Apply(merged, fg); }
            catch (Exception e) { Log.Error(e, $"module '{m.Name}' failed for '{p.Name}'"); }  // never blocks the others
        }
        _lastAppliedId = p.Id; CurrentProfileName = p.Name;
        Activity?.Invoke($"Applied {p.Name}");
        Log.Info($"applied profile '{p.Name}' for {Path.GetFileName(fg.ExePath)}");
    }

    public void RestoreDefaults(string why)
    {
        if (_lastAppliedId == Guid.Empty && !StateJournal.IsDirty) return;
        RestoreEverything();                          // uses the journal, so "Default" = what the user had
        _lastAppliedId = Guid.Empty; CurrentProfileName = "Desktop";
        Activity?.Invoke($"Restored ({why})");
        Log.Info($"restored defaults: {why}");
    }

    public void PanicReset()
    {
        RestoreEverything();
        _lastAppliedId = Guid.Empty; CurrentProfileName = "Desktop";
        Activity?.Invoke("Panic reset");
    }

    private void RestoreEverything()
    {
        StateJournal.RestoreAll(_router, _inventory);  // one restore path for every module: the same one the watchdog uses
        foreach (var m in _modules) m.OnRestored();    // clear in-memory state: hide the overlay, reset statuses
    }

    public void OnHotkey(string action)
    {
        switch (action)
        {
            case "panic-reset": PanicReset(); break;
            case "toggle":
                _settings.Update(s => s with { Enabled = !s.Enabled });
                if (!_settings.Value.Enabled) RestoreDefaults("hotkey off");
                else if (_lastForeground is { } fg) OnForeground(fg, _activeGamePid);
                break;
            case "cycle": /* step through Games for the current exe; omitted */ break;
        }
    }

    /// After display/power events the driver or OS may have reset colours or switched plans: force a re-apply.
    public void Reapply(string why)
    {
        _lastAppliedId = Guid.NewGuid();              // invalidate the idempotence shortcut
        if (_lastForeground is { } fg) OnForeground(fg, _activeGamePid);
        Log.Info($"re-apply: {why}");
    }
}

internal static class ProfileMerge
{
    /// Module-level inheritance: game value ?? Default value (same rules as Per-Game Profile Data Model and UI).
    public static Profile MergeModules(Profile d, Profile g) => g with
    {
        Audio     = g.Audio is null ? d.Audio
                  : new AudioOverride(g.Audio.DeviceId ?? (g.Audio.DeviceName is null ? d.Audio?.DeviceId : null),
                                      g.Audio.DeviceName ?? d.Audio?.DeviceName,
                                      g.Audio.VolumePercent ?? d.Audio?.VolumePercent),
        PowerPlan = g.PowerPlan ?? d.PowerPlan,
        Overlay   = new OverlayOverride(g.Overlay?.FpsCounter ?? d.Overlay?.FpsCounter,
                                        g.Overlay?.Crosshair  ?? d.Overlay?.Crosshair,
                                        g.Overlay?.Corner     ?? d.Overlay?.Corner),
    };

    /// Per-display inheritance for the colour module.
    public static DisplayOverride Merge(DisplayOverride d, DisplayOverride? g) => g is null ? d : d with
    {
        SaturationPercent = g.NativeSaturation is null ? g.SaturationPercent ?? d.SaturationPercent : null,
        NativeSaturation  = g.NativeSaturation ?? (g.SaturationPercent is null ? d.NativeSaturation : null),
        Gamma = g.Gamma ?? d.Gamma, Mode = g.Mode ?? d.Mode, Hdr = g.Hdr ?? d.Hdr,
    };
}
```

### Watching the game's exit without touching the game

Not run — check before use.
```csharp
using Microsoft.Win32.SafeHandles;

/// Waits on a process handle opened with SYNCHRONIZE only (wait rights, no read/write).
internal sealed class ProcessExitWatcher
{
    private const uint SYNCHRONIZE = 0x00100000;
    [System.Runtime.InteropServices.DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);

    public event Action<uint>? Exited;
    private RegisteredWaitHandle? _reg; private ManualResetEvent? _evt;

    public void Watch(uint pid)
    {
        Stop();
        IntPtr h = OpenProcess(SYNCHRONIZE, false, pid);
        if (h == IntPtr.Zero) return;                                 // can't wait: fall back to focus-based revert
        _evt = new ManualResetEvent(false) { SafeWaitHandle = new SafeWaitHandle(h, ownsHandle: true) };
        var ctx = SynchronizationContext.Current;
        _reg = ThreadPool.RegisterWaitForSingleObject(_evt, (_, _) =>
            { if (ctx is null) Exited?.Invoke(pid); else ctx.Post(_ => Exited?.Invoke(pid), null); },
            null, Timeout.Infinite, executeOnlyOnce: true);
    }
    public void Stop() { _reg?.Unregister(null); _reg = null; _evt?.Dispose(); _evt = null; }
}
```

`SYNCHRONIZE` lets you wait for the process to end and nothing else. It's the one right besides query-limited that this app uses on other processes; the checklist allows it.

## Step 6: profile modules (power plan, audio device, FPS overlay, display colour)

Every per-game feature is a module with the same contract: check it is available, compare current with wanted, **journal the original before the first change**, then write. Restoring is not the module's job: `StateJournal.RestoreAll` restores every module from the journal, so Quit, the watchdog and next-launch recovery share one code path. Add more modules (keybind sets, RGB scenes, resolution) the same way.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

/// One per-game feature. Apply must journal the original BEFORE its first change.
internal interface IProfileModule
{
    string Name { get; }                       // "power", "audio", "overlay", "colour"
    bool IsAvailable { get; }                  // false = shown greyed out in the UI with a reason
    void Apply(Profile merged, ForegroundInfo fg);
    void VerifyAndReapply() { }                // optional: detect "someone else changed it"
    void OnRestored() { }                      // clear in-memory state after StateJournal.RestoreAll
}

/// Power plan per game. Only offer it on desktops or plugged-in laptops (see Performance Tweaks - Real vs Placebo).
internal sealed class PowerPlanModule : IProfileModule
{
    [DllImport("powrprof.dll")] private static extern uint PowerGetActiveScheme(IntPtr userRootPowerKey, out IntPtr activePolicyGuid);
    [DllImport("powrprof.dll")] private static extern uint PowerSetActiveScheme(IntPtr userRootPowerKey, ref Guid schemeGuid);
    [DllImport("kernel32.dll")] private static extern IntPtr LocalFree(IntPtr mem);

    public string Name => "power";
    public bool IsAvailable => true;

    public void Apply(Profile p, ForegroundInfo fg)
    {
        if (p.PowerPlan is not Guid wanted || GetActive() is not Guid current || current == wanted) return;
        StateJournal.RecordSettingIfMissing(Name, current.ToString());      // BEFORE the change
        if (!SetActive(wanted)) Log.Info($"power plan {wanted} not applied (plan missing or blocked by policy)");
    }

    public static Guid? GetActive()
    {
        if (PowerGetActiveScheme(IntPtr.Zero, out var ptr) != 0) return null;
        try { return Marshal.PtrToStructure<Guid>(ptr); } finally { LocalFree(ptr); }
    }
    public static bool SetActive(Guid g) => PowerSetActiveScheme(IntPtr.Zero, ref g) == 0;   // 0 = ERROR_SUCCESS
}

/// Wraps Core Audio: MMDeviceEnumerator to list and read the default render endpoint, and the
/// undocumented IPolicyConfig to set it (the EarTrumpet approach; see Hotkeys, Audio, Input and RGB).
internal interface IAudioEndpoints
{
    string? GetDefaultId();
    bool Exists(string id);
    string? FindIdByName(string friendlyName);
    bool TrySetDefault(string id);             // false if the device is gone or the call failed
}

internal sealed class AudioDeviceModule(IAudioEndpoints endpoints) : IProfileModule
{
    public string Name => "audio";
    public bool IsAvailable => true;
    public string? LastProblem { get; private set; }

    public void Apply(Profile p, ForegroundInfo fg)
    {
        LastProblem = null;
        if (p.Audio is null) return;
        string? wanted = p.Audio.DeviceId is { } id && endpoints.Exists(id) ? id
                       : p.Audio.DeviceName is { } name ? endpoints.FindIdByName(name) : null;
        if (wanted is null) { LastProblem = "Device not found"; return; }   // headset unplugged: skip, other modules still apply
        string? current = endpoints.GetDefaultId();
        if (current is null || current == wanted) return;
        StateJournal.RecordSettingIfMissing(Name, current);                 // BEFORE the change
        if (!endpoints.TrySetDefault(wanted)) LastProblem = "Couldn't switch device";
        // Per-profile volume works the same way through IAudioEndpointVolume; omitted here.
    }
}

/// Shows the external click-through FPS overlay for profiled games. It changes no system setting,
/// so it journals nothing: if the app dies, the window dies with it.
internal sealed class OverlayModule : IProfileModule, IDisposable
{
    private readonly FpsOverlay _overlay = new();   // your wrapper around OverlayWindow + PresentMonReader (Overlays note)
    public string Name => "overlay";
    public bool IsAvailable => File.Exists(FpsOverlay.PresentMonPath);

    public void Apply(Profile p, ForegroundInfo fg)
    {
        if (p.Overlay?.FpsCounter == true)
            _overlay.ShowFor(fg.ExePath, fg.MonitorDevicePath, p.Overlay.Corner ?? OverlayCorner.TopRight);
        else _overlay.Hide();
    }
    public void OnRestored() => _overlay.Hide();
    public void Dispose() => _overlay.Dispose();
}

/// Optional display colour (vibrance/saturation) per display, through the GPU backend router.
internal sealed class ColourModule(DisplayController displays, DisplayInventory inventory, AppSettingsHolder settings) : IProfileModule
{
    public string Name => "colour";
    public bool IsAvailable => inventory.Current.Any(displays.Supports);

    public void Apply(Profile p, ForegroundInfo fg)
    {
        var s = settings.Value;
        foreach (var display in inventory.Current)
        {
            bool inScope = p.Scope switch
            {
                DisplayScope.AllMonitors => true,
                DisplayScope.GameMonitor => display.DevicePath == fg.MonitorDevicePath,
                DisplayScope.Listed      => p.Displays.Any(o => o.Display?.DevicePath == display.DevicePath),
                _ => false
            };
            var defaults = s.Default.Displays.FirstOrDefault(o => o.Display?.DevicePath == display.DevicePath) ?? new DisplayOverride();
            var game = inScope ? (p.Displays.FirstOrDefault(o => o.Display?.DevicePath == display.DevicePath)
                                  ?? p.Displays.FirstOrDefault(o => o.Display is null)) : null;
            displays.Apply(display, ProfileMerge.Merge(defaults, game));
        }
    }
    public void VerifyAndReapply() => displays.VerifyAndReapply();
    public void OnRestored() => displays.OnRestored();
}
```

- The power plan and audio modules journal **strings** (a plan GUID, an endpoint ID) through `RecordSettingIfMissing`; the colour module journals per display through `RecordOriginalIfMissing` (Step 7).
- `AudioEndpoints` (the concrete `IAudioEndpoints`) is the Core Audio code from [[Hotkeys, Audio, Input and RGB]]; `FpsOverlay` combines `OverlayWindow` and `PresentMonReader` from [[Overlays, FPS Counters and Anti-Cheat Safety]]. Pause the overlay in anti-cheat titles mode ([[Anti-Cheat Compatibility Checklist]]).
- Resolution, refresh rate and HDR fit the same shape as a "display mode" module ([[Windows Display Settings Cookbook]]); apply them on game **start/exit** only, not on alt-tab.

### The colour module's DisplayController

Not run — check before use.
```csharp
internal enum DisplayStatusKind { Default, Applied, Overwritten, Unsupported, Error }
internal sealed record DisplayStatus(DisplayStatusKind Kind, string Detail);

internal sealed class DisplayController : IDisposable
{
    private readonly DisplayInventory _inventory;
    private readonly BackendRouter _router;
    private readonly Dictionary<string, int> _appliedSaturation = new();   // devicePath -> native value we set
    public Dictionary<string, DisplayStatus> Status { get; } = new();
    public bool AnyChanged => _appliedSaturation.Count > 0;

    public DisplayController(DisplayInventory inv, BackendRouter router) { _inventory = inv; _router = router; }

    public bool Supports(DisplayIdentity d) { var (b, _) = _router.Resolve(d); return b.GetCaps(d).Supports(ColorFeature.Saturation); }

    public void Apply(DisplayIdentity d, DisplayOverride target)
    {
        var (backend, why) = _router.Resolve(d);
        var caps = backend.GetCaps(d);
        if (!caps.Supports(ColorFeature.Saturation)) { Status[d.DevicePath] = new(DisplayStatusKind.Unsupported, why); return; }

        var range = caps.Ranges[ColorFeature.Saturation];
        var current = backend.Read(d).Saturation ?? range.Default;
        int wanted = target.NativeSaturation ?? (target.SaturationPercent is { } pct ? range.FromPercent(pct)
                                                 : StateJournal.OriginalSaturation(d.DevicePath) ?? range.Default);
        wanted = range.Clamp(wanted);
        if (current == wanted) { Status[d.DevicePath] = new(DisplayStatusKind.Applied, $"{wanted}"); return; }

        // CRASH-SAFETY CORE: persist the original before the first write to this display.
        StateJournal.RecordOriginalIfMissing(d, backend.Name, current);
        try
        {
            backend.Write(d, new ColorState(Saturation: wanted));
            _appliedSaturation[d.DevicePath] = wanted;
            Status[d.DevicePath] = new(DisplayStatusKind.Applied, $"{wanted}");
        }
        catch (Exception e) { Status[d.DevicePath] = new(DisplayStatusKind.Error, e.Message); Log.Error(e, $"apply {d.FriendlyName}"); }
    }

    /// Detect "someone else changed it" (NVIDIA App, Adrenalin, a game) and re-apply our value.
    public void VerifyAndReapply()
    {
        foreach (var d in _inventory.Current)
        {
            if (!_appliedSaturation.TryGetValue(d.DevicePath, out var ours)) continue;
            var (b, _) = _router.Resolve(d);
            var now = b.Read(d).Saturation;
            if (now is not null && now != ours)
            {
                Status[d.DevicePath] = new(DisplayStatusKind.Overwritten, $"expected {ours}, found {now}");
                b.Write(d, new ColorState(Saturation: ours));
            }
        }
    }

    /// Called after StateJournal.RestoreAll (the same code path the watchdog uses) put the originals back.
    public void OnRestored()
    {
        _appliedSaturation.Clear();
        foreach (var d in _inventory.Current) Status[d.DevicePath] = new(DisplayStatusKind.Default, "");
    }

    public void Dispose() => _router.Dispose();
}

internal static class BackendFactory
{
    public static BackendRouter CreateRouter() =>
        new(new NvapiBackend(), new AdlxBackend(), new IgclBackend(), new GammaBackend());
}
```

`DisplayInventory` wraps `ListIdentities()` from the cookbook's Recipe 5, caches the list, exposes `Current` and `DevicePathForGdi(...)`, and refreshes on `Refresh()` (Step 11). `NvapiBackend` adapts the `NvapiDvc` class in [[GPU Vendor Wrapper Design]] to `IColorBackend` (resolve the handle with `TryGetHandle(d.GdiName, ...)`, map `GetRange`/`SetLevel`).

## Step 7: StateJournal (the crash-safety core)

Not run — check before use.
```csharp
using System.Text.Json;

internal sealed record JournalEntry(string DevicePath, string GdiNameAtCapture, string Backend,
                                    int? OriginalSaturation, ushort[]? OriginalGammaRamp);
internal sealed record SettingEntry(string Module, string OriginalValue);   // ("power", "<plan guid>"), ("audio", "<endpoint id>")
internal sealed record JournalFile(bool Dirty, int OwnerPid, DateTimeOffset Since, List<JournalEntry> Entries,
                                   List<SettingEntry>? Settings = null);   // nullable: older journals still load

internal static class StateJournal
{
    private static readonly object Gate = new();
    private static readonly string PathJ = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GameTray", "journal.json");
    private static JournalFile? _cache;

    public static JournalFile? Load()
    {
        lock (Gate)
        {
            try { return File.Exists(PathJ) ? JsonSerializer.Deserialize<JournalFile>(File.ReadAllText(PathJ)) : null; }
            catch (Exception e) { Log.Error(e, "journal unreadable"); return null; }
        }
    }

    public static bool IsDirty => (_cache ?? Load())?.Dirty == true;

    public static int? OriginalSaturation(string devicePath) =>
        (_cache ?? Load())?.Entries.FirstOrDefault(e => e.DevicePath == devicePath)?.OriginalSaturation;

    /// Power plan, audio device and other non-display settings. Same rules: BEFORE the change, FIRST original wins.
    public static void RecordSettingIfMissing(string module, string originalValue)
    {
        lock (Gate)
        {
            var j = _cache ?? Load();
            if (j is null || !j.Dirty) j = new JournalFile(true, Environment.ProcessId, DateTimeOffset.Now, new());
            var settings = j.Settings ?? new List<SettingEntry>();
            if (settings.Any(e => e.Module == module)) { _cache = j; return; }
            settings.Add(new SettingEntry(module, originalValue));
            WriteAtomic(j with { Dirty = true, OwnerPid = Environment.ProcessId, Settings = settings });
        }
    }

    /// Called BEFORE the first write to a display. Writes atomically and flushes to disk.
    public static void RecordOriginalIfMissing(DisplayIdentity d, string backend, int originalSaturation, ushort[]? ramp = null)
    {
        lock (Gate)
        {
            var j = _cache ?? Load();
            if (j is null || !j.Dirty) j = new JournalFile(true, Environment.ProcessId, DateTimeOffset.Now, new());
            if (j.Entries.Any(e => e.DevicePath == d.DevicePath)) { _cache = j; return; }   // keep the FIRST original
            j.Entries.Add(new JournalEntry(d.DevicePath, d.GdiName, backend, originalSaturation, ramp));
            WriteAtomic(j with { Dirty = true, OwnerPid = Environment.ProcessId });
        }
    }

    public static void MarkClean()
    {
        lock (Gate) { WriteAtomic(new JournalFile(false, Environment.ProcessId, DateTimeOffset.Now, new())); }
    }

    /// Restore every journaled display and setting. Safe to call many times, from the app, the watchdog or startup.
    public static void RestoreAll(BackendRouter router, DisplayInventory inventory)
    {
        var j = _cache ?? Load();
        if (j is null || !j.Dirty) return;
        bool allOk = true;
        foreach (var e in j.Entries)
        {
            var d = inventory.Current.FirstOrDefault(x => x.DevicePath == e.DevicePath);
            if (d is null) { Log.Info($"journal: {e.DevicePath} not connected, keeping entry"); allOk = false; continue; }
            try
            {
                var (b, _) = router.Resolve(d);
                if (e.OriginalSaturation is { } sat) b.Write(d, new ColorState(Saturation: sat));
                if (e.OriginalGammaRamp is { } ramp && b is GammaBackend g) g.WriteRamp(d, ramp);
            }
            catch (Exception ex) { allOk = false; Log.Error(ex, $"journal restore {e.DevicePath}"); }
        }
        foreach (var s in j.Settings ?? new List<SettingEntry>())
        {
            try { if (!SettingRestore.Apply(s)) allOk = false; }
            catch (Exception ex) { allOk = false; Log.Error(ex, $"journal restore {s.Module}"); }
        }
        if (allOk) MarkClean();   // if a monitor or headset is unplugged, stay dirty and retry next time it appears
    }

    /// Startup/crash entry point: build a throwaway router + inventory and restore.
    public static void RecoverIfDirty(string reason)
    {
        var j = Load();
        if (j is null || !j.Dirty) return;
        if (j.OwnerPid != Environment.ProcessId && IsAlive(j.OwnerPid) && reason == "startup") return; // another live owner
        Log.Info($"journal dirty ({reason}), restoring originals");
        using var router = BackendFactory.CreateRouter();
        RestoreAll(router, new DisplayInventory());
    }

    private static bool IsAlive(int pid)
    { try { using var p = System.Diagnostics.Process.GetProcessById(pid); return !p.HasExited; } catch { return false; } }

    private static void WriteAtomic(JournalFile j)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(PathJ)!);
        var tmp = PathJ + ".tmp";
        var bytes = JsonSerializer.SerializeToUtf8Bytes(j);
        using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
        { fs.Write(bytes); fs.Flush(true); }
        File.Move(tmp, PathJ, overwrite: true);
        _cache = j;
    }
}
```

Not run — check before use.
```csharp
/// Restore actions that need no UI or engine, so the watchdog and startup recovery can run them.
internal static class SettingRestore
{
    public static bool Apply(SettingEntry s) => s.Module switch
    {
        "power" => Guid.TryParse(s.OriginalValue, out var g) && PowerPlanModule.SetActive(g),
        "audio" => new AudioEndpoints().TrySetDefault(s.OriginalValue),   // false if that device is gone: stay dirty
        _       => true                                                  // module from a newer build: ignore
    };
}
```

Design notes:
- **First original wins.** If the app applies CS2 (High performance, headset) then Valorant (Ultimate Performance, headset), the journal still holds the user's real desktop plan and device from before CS2.
- **Unplugged monitor or headset** stays dirty and is restored when it reappears (call `RestoreAll` from the display-change handler, or an `IMMNotificationClient` device-added callback, while the journal is dirty and no game is active).
- `IsAlive` uses `Process.GetProcessById` on *your own* old PID only; it never touches games.

## Step 8: Watchdog (same exe, different mode)

Not run — check before use.
```csharp
internal static class Watchdog
{
    public static void Spawn()
    {
        try
        {
            var psi = new System.Diagnostics.ProcessStartInfo(Environment.ProcessPath!, $"--watchdog {Environment.ProcessId}")
            { UseShellExecute = false, CreateNoWindow = true };
            System.Diagnostics.Process.Start(psi);
        }
        catch (Exception e) { Log.Error(e, "watchdog spawn failed (restore-on-next-launch still protects you)"); }
    }

    public static int Run(int parentPid)
    {
        Log.Init();
        using var single = new Mutex(true, $@"Local\GameTray-watchdog-{parentPid}", out bool first);
        if (!first) return 0;
        EcoQos.EnableForCurrentProcess();                        // background helper: let Windows run it efficiently
        try
        {
            using var parent = System.Diagnostics.Process.GetProcessById(parentPid);
            parent.WaitForExit();                                // returns on clean exit, crash, or Task Manager kill
        }
        catch (ArgumentException) { /* parent already gone */ }
        Thread.Sleep(300);                                       // let a clean Quit finish writing the journal
        var j = StateJournal.Load();
        if (j is { Dirty: true } && j.OwnerPid == parentPid)
        {
            Log.Info("watchdog: parent died with dirty journal, restoring");
            using var router = BackendFactory.CreateRouter();
            StateJournal.RestoreAll(router, new DisplayInventory());
        }
        return 0;
    }
}

internal static class EcoQos
{
    [StructLayout(LayoutKind.Sequential)] private struct PROCESS_POWER_THROTTLING_STATE { public uint Version, ControlMask, StateMask; }
    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetProcessInformation(IntPtr hProcess, int infoClass, ref PROCESS_POWER_THROTTLING_STATE info, int size);
    private const int ProcessPowerThrottling = 4;               // PROCESS_INFORMATION_CLASS value (from processthreadsapi.h; verify)
    private const uint PROCESS_POWER_THROTTLING_EXECUTION_SPEED = 0x1;

    public static void EnableForCurrentProcess()
    {
        var s = new PROCESS_POWER_THROTTLING_STATE { Version = 1, ControlMask = PROCESS_POWER_THROTTLING_EXECUTION_SPEED,
                                                     StateMask = PROCESS_POWER_THROTTLING_EXECUTION_SPEED };
        SetProcessInformation(System.Diagnostics.Process.GetCurrentProcess().Handle, ProcessPowerThrottling, ref s, Marshal.SizeOf(s));
    }
}
```

- Microsoft says EcoQoS suits work that doesn't contribute to the foreground experience, so use it for the watchdog only; the main app's apply-on-alt-tab path should stay at normal QoS.
- The child is **not** killed when the parent is killed, because it isn't in a kill-on-close job. Exception: when you run under the Visual Studio debugger, VS may place processes in a job, so test the watchdog with a published build.
- Power loss or a BSOD kills both processes. That's what `RecoverIfDirty("startup")` in Step 1 is for.

```mermaid
sequenceDiagram
  participant U as User
  participant A as GameTray
  participant J as journal.json
  participant W as Watchdog
  participant S as Windows power and audio
  A->>W: spawn --watchdog pid
  U->>A: alt-tab into CS2
  A->>S: read current (Balanced, Speakers)
  A->>J: write {dirty:true, originals} (flush)
  A->>S: set High performance, Headset
  Note over A: crash / End task
  W->>W: WaitForExit returns
  W->>J: load, dirty && owner==pid
  W->>S: set Balanced, Speakers
  W->>J: mark clean
  Note over U,A: if the watchdog also died (power loss), next launch runs RecoverIfDirty first
```

## Step 9: HotkeyManager

Not run — check before use.
```csharp
internal sealed class HotkeyManager : NativeWindow, IDisposable
{
    [DllImport("user32.dll", SetLastError = true)] private static extern bool RegisterHotKey(IntPtr hWnd, int id, uint mods, uint vk);
    [DllImport("user32.dll")] private static extern bool UnregisterHotKey(IntPtr hWnd, int id);
    private const int WM_HOTKEY = 0x0312; private const uint MOD_NOREPEAT = 0x4000; private const uint VK_F12 = 0x7B;
    private readonly Dictionary<int, Action> _actions = new();
    private int _nextId = 1;                                         // app range is 0x0000-0xBFFF

    public HotkeyManager() => CreateHandle(new CreateParams { Parent = new IntPtr(-3) });   // HWND_MESSAGE: message-only window

    public bool Register(string name, uint modifiers, uint vk, Action action)
    {
        if (vk == VK_F12) return false;                              // reserved for debuggers (per docs)
        int id = _nextId++;
        if (!RegisterHotKey(Handle, id, modifiers | MOD_NOREPEAT, vk))
        {
            Log.Info($"hotkey '{name}' failed: Win32 error {Marshal.GetLastWin32Error()} (usually already registered elsewhere)");
            return false;
        }
        _actions[id] = action; return true;
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WM_HOTKEY && _actions.TryGetValue((int)m.WParam, out var a))
            try { a(); } catch (Exception e) { Log.Error(e, "hotkey action"); }
        base.WndProc(ref m);
    }

    public void Dispose()
    {
        foreach (var id in _actions.Keys) UnregisterHotKey(Handle, id);
        _actions.Clear(); DestroyHandle();
    }
}
```

Defaults: Ctrl+Alt+G toggle, Ctrl+Alt+R panic reset, Ctrl+Alt+P cycle. Avoid `MOD_WIN` (reserved for the OS) and F12.

## Step 10: Start with Windows

Not run — check before use.
```csharp
using Microsoft.Win32;

internal static class AutoStart
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string ValueName = "GameTray";

    public static bool IsEnabled()
    {
        using var k = Registry.CurrentUser.OpenSubKey(RunKey);
        return k?.GetValue(ValueName) is string s && s.Contains(Environment.ProcessPath!, StringComparison.OrdinalIgnoreCase);
    }

    public static void Set(bool enabled)
    {
        using var k = Registry.CurrentUser.CreateSubKey(RunKey, writable: true);
        if (enabled) k.SetValue(ValueName, $"\"{Environment.ProcessPath}\" --tray");   // quote: paths have spaces
        else k.DeleteValue(ValueName, throwOnMissingValue: false);
    }
}
```

- HKCU `Run` needs no admin and is what most small tray utilities use. Opt-in only, off by default.
- If the exe moves (portable zip unpacked elsewhere), `IsEnabled` returns false and the menu shows unchecked. Re-write the value on startup if the user had it on.
- Users can disable startup entries in Task Manager; Windows records that separately (reportedly under `...\Explorer\StartupApproved\Run`; **unverified**). Don't fight it: if your Run value exists but the app didn't start, assume the user disabled it.
- MSIX builds can't use `Run`; declare a `windows.startupTask` extension in the package manifest instead.

## Step 11: re-apply on system events

Not run — check before use.
```csharp
internal static class SystemHooks
{
    private static ProfileEngine? _engine; private static DisplayInventory? _inv;
    private static SynchronizationContext? _ui;
    private static DateTime _ignoreUntil;

    /// Call from the UI thread (TrayApp constructor) so _ui captures the WinForms context.
    public static void Attach(ProfileEngine engine, DisplayInventory inv)
    {
        _engine = engine; _inv = inv; _ui = SynchronizationContext.Current;
        SystemEvents.DisplaySettingsChanged += OnDisplayChanged;
        SystemEvents.PowerModeChanged += OnPower;
        SystemEvents.SessionEnding += OnSessionEnding;
    }
    public static void Detach()
    {
        SystemEvents.DisplaySettingsChanged -= OnDisplayChanged;
        SystemEvents.PowerModeChanged -= OnPower;
        SystemEvents.SessionEnding -= OnSessionEnding;
    }
    /// Call before your own mode/HDR changes so you don't react to yourself.
    public static void SuppressFor(TimeSpan t) => _ignoreUntil = DateTime.UtcNow + t;

    private static void OnDisplayChanged(object? s, EventArgs e)
    {
        if (DateTime.UtcNow < _ignoreUntil) return;
        Delay(1000, () => { _inv?.Refresh();                       // DISPLAYn may have renumbered
                            _engine?.Reapply("display settings changed"); });
    }
    private static void OnPower(object? s, PowerModeChangedEventArgs e)
    {
        if (e.Mode == PowerModes.Resume) Delay(2500, () => { _inv?.Refresh(); _engine?.Reapply("resume"); });
    }
    private static void OnSessionEnding(object? s, SessionEndingEventArgs e)
    {
        // Logoff/shutdown: restore fast. Don't block; Windows gives only a short window.
        try { _engine?.RestoreDefaults("session ending"); StateJournal.MarkClean(); } catch { }
    }
    // Always hop to the UI thread first: SystemEvents may raise on its own thread, and WinForms
    // timers only tick on a thread with a message loop. Engine/WinEvent state lives on the UI thread.
    private static void Delay(int ms, Action a)
    {
        void Start()
        {
            var t = new System.Windows.Forms.Timer { Interval = ms };
            t.Tick += (_, _) => { t.Stop(); t.Dispose(); try { a(); } catch (Exception ex) { Log.Error(ex, "delayed action"); } };
            t.Start();
        }
        if (_ui is null) Start(); else _ui.Post(_ => Start(), null);
    }
}
```

Which thread `SystemEvents` uses depends on whether the subscribing thread has a message loop; don't rely on it. Everything above marshals through `_ui`. `OnSessionEnding` is the exception: it restores synchronously because the session may end before a posted message runs (the restore path doesn't touch WinForms objects).

## Step 12: first-run wizard (sells the app)
1. Detect what each module can do on this PC: power plans (`PowerEnumerate` or `powercfg /list`), audio output devices, PresentMon for the overlay, and per display the colour backend + status ("NVIDIA: supported", "Laptop panel: Intel experimental").
2. "Pick your gaming defaults": headset for games, power plan for games (desktop or plugged-in only), FPS overlay on/off. Leave the colour module off unless the user turns it on, with a "Test 10 s" preview.
3. Import games (Steam/Epic) and pre-tick the top 10 competitive titles.
4. Pick hotkeys (show conflicts live).
5. Opt-in Start with Windows.

## Step 13: packaging, signing, updates
- `dotnet publish -c Release` → single self-contained exe (~60–80 MB uncompressed; trimming WinForms is not supported, so don't enable it).
- Code-sign the exe (and any shim DLLs) with `signtool sign /fd SHA256 /tr <timestamp-url> /td SHA256 GameTray.exe`. Unsigned tray apps trigger SmartScreen and worry anti-cheat-conscious users. See [[Choosing an App Stack]].
- Ship a portable zip and an installer (Inno Setup or WiX); store settings in `%APPDATA%`, logs and journal in `%LOCALAPPDATA%`.
- Update check: fetch a small JSON (`{"version":"1.2.0","url":...,"sha256":...}`) from your site at most once a day; verify the hash before offering the download.
- Licensing and storefronts: [[Monetisation and Payments]]. Third-party notices (PresentMon: MIT; NvAPIWrapper if used: LGPL; ADLX/IGCL SDK licences; H.NotifyIcon: MIT) go in About.

## Test plan

| Area | Test | Expected |
|---|---|---|
| Crash safety | Apply a profile, End task GameTray | Watchdog restores power plan, audio device and colour within ~1 s |
| Crash safety | Apply, End task GameTray **and** the watchdog, relaunch | Restored before the tray icon appears |
| Crash safety | Apply, unplug the headset (or monitor), quit, replug, relaunch | Restored on relaunch (journal stayed dirty) |
| Modules | Unplug the profile's headset, start the game | Audio skipped with "Device not found"; power plan and overlay still apply |
| Modules | Exclusive-fullscreen game with the overlay on | Overlay can't draw; no error, other modules apply |
| Modules | Laptop on battery with a power-plan profile | Power module skips (desktop/plugged-in only) |
| Focus | Alt-tab 20× quickly between game and desktop | One apply per settle, no flicker storms |
| Exit policy | OnExitOnly: alt-tab to desktop, then close game | Stays applied until the game process ends |
| Overwrite | Colour module on: change vibrance in NVIDIA Control Panel while in game | Status shows Overwritten, value re-applied |
| Hotkeys | Register a combo another app owns | Balloon warns, app keeps running |
| Session | Sign out with a profile active | Power plan, audio device and colours restored at next sign-in |
| Multi-GPU | Colour module on a laptop iGPU panel + NVIDIA external | Per-display backends; panel "unsupported" or Intel |
| Anti-cheat | Run the [[Anti-Cheat Compatibility Checklist]] protocol | No warnings |

Automate what you can: matcher, merge, journal (write/kill/recover with a `FakeBackend` and a fake `IAudioEndpoints`), struct sizes.

## Performance budget
- Idle: 0 % CPU (event-driven; no polling except an optional 5 s "overwritten" check while a game profile is active).
- Memory: aim under 60 MB working set for the tray process; the watchdog under 15 MB.
- Apply latency after the debounce: one call per module (one or two driver calls per display for colour).

## Worked example

**Scenario:** two weeks after launch a buyer emails: "After Valorant crashed, my PC stayed on High performance and the sound was stuck on my headset, and now the colour profile doesn't apply on my second monitor." This walks through the support case using the pieces built in Steps 1–11, and adds the one feature that makes such cases solvable in minutes: **Diagnostics export** (tray → Help → "Copy diagnostics").

**Step 1 — what the export must contain (and must not).**

| Include | Exclude |
|---|---|
| App version, .NET runtime, Windows build (`Environment.OSVersion`, `RuntimeInformation.FrameworkDescription`) | User name, machine name |
| Per module: available?, last problem ("Device not found"); active power plan name | Audio endpoint IDs (show device names only) |
| Per display: friendly name, EDID vendor/product, backend chosen, router reasons, HDR state, current vs target value | Full device paths (hash them) |
| Journal state (dirty, owner PID alive?, entry count, age) | Exe paths with `C:\Users\<name>` (replace with `%USERPROFILE%`) |
| Last 200 log lines (already path-scrubbed) | Window titles (may contain chat, file names) |
| Settings summary: profile count, match rule kinds, revert policy | Full settings file |

**Step 2 — the exporter.**

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;

internal static class Diagnostics
{
    public static string Build(DisplayInventory inv, BackendRouter router, AppSettings settings, IReadOnlyList<IProfileModule> modules)
    {
        var sb = new StringBuilder();
        sb.AppendLine($"GameTray {typeof(Diagnostics).Assembly.GetName().Version} · {RuntimeInformation.FrameworkDescription}");
        sb.AppendLine($"Windows {Environment.OSVersion.Version} · {RuntimeInformation.ProcessArchitecture}");
        sb.AppendLine($"Generated {DateTimeOffset.UtcNow:yyyy-MM-dd HH:mm} UTC");
        sb.AppendLine();

        sb.AppendLine("Modules:");
        foreach (var m in modules)
            sb.AppendLine($"  - {m.Name}: available={m.IsAvailable}" +
                          (m is AudioDeviceModule a && a.LastProblem is { } prob ? $" problem={prob}" : ""));
        sb.AppendLine();

        sb.AppendLine("Displays:");
        foreach (var d in inv.Current)
        {
            var (b, why) = router.Resolve(d);
            string state;
            try { state = b.Read(d).Saturation?.ToString() ?? "n/a"; } catch (Exception e) { state = "read failed: " + e.GetType().Name; }
            sb.AppendLine($"  - {d.FriendlyName} [EDID {d.EdidVendor:X4}:{d.EdidProduct:X4}] id={ShortHash(d.DevicePath)}");
            sb.AppendLine($"    backend={b.Name} current={state} reasons={Scrub(why)}");
        }

        var j = StateJournal.Load();
        sb.AppendLine();
        sb.AppendLine(j is null ? "Journal: none" :
            $"Journal: dirty={j.Dirty} displays={j.Entries.Count} settings={string.Join(",", (j.Settings ?? new()).Select(x => x.Module))} " +
            $"ownerAlive={IsAlive(j.OwnerPid)} since={j.Since:yyyy-MM-dd HH:mm}");

        sb.AppendLine($"Profiles: {settings.Games.Count} · revert={settings.Revert} · rules=" +
            string.Join(",", settings.Games.SelectMany(g => g.Match).GroupBy(r => r.Kind).Select(g => $"{g.Key}x{g.Count()}")));

        sb.AppendLine();
        sb.AppendLine("Log (last 200 lines):");
        foreach (var line in Log.Tail(200)) sb.AppendLine(Scrub(line));
        return sb.ToString();
    }

    private static string ShortHash(string s) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s)))[..10];      // stable per display, not reversible

    private static string Scrub(string s)
    {
        string profile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        return s.Replace(profile, "%USERPROFILE%", StringComparison.OrdinalIgnoreCase)
                .Replace(Environment.UserName, "<user>", StringComparison.OrdinalIgnoreCase)
                .Replace(Environment.MachineName, "<pc>", StringComparison.OrdinalIgnoreCase);
    }

    private static bool IsAlive(int pid)
    { try { using var p = System.Diagnostics.Process.GetProcessById(pid); return !p.HasExited; } catch { return false; } }
}
// Tray menu: Clipboard.SetText(Diagnostics.Build(...)); show "Diagnostics copied — paste it into your email".
```

`Process.GetProcessById` here only ever checks the app's *own* old PID from the journal, never a game.

**Step 3 — read the buyer's export.** Typical findings and what they mean:

| Export says | Meaning | Fix |
|---|---|---|
| `Journal: dirty=True settings=power,audio ownerAlive=False since=<two days ago>` | Restore never completed: the watchdog didn't run (debug build or AV blocked the child) and the headset was unplugged at next launch, so the audio restore failed and the journal stayed dirty | Ask them to press Ctrl+Alt+R; ship a fix that retries restore on every display or audio-device change while dirty |
| Second monitor `backend=Null reasons=NVIDIA (NVAPI DVC): NVIDIA can't control this display` | That monitor is on the iGPU or a DisplayLink dock | Explain; route to IGCL if `VEN_8086` |
| Second monitor shows a different `id=` than last week | Moved to another port, so a new device path | Profile scope was `Listed`; switch to "the game's monitor" or re-pick the monitor |
| Log line `hotkey 'panic-reset' failed: Win32 error 1409` | Another app owns Ctrl+Alt+R | Suggest a different combo in the hotkey screen |

**Step 4 — turn the case into a regression test.** Add to the test plan: "Apply, End task app **and** watchdog, unplug the monitor, relaunch, replug → restored within 2 s of replug". In code, a `FakeBackend` + fake `DisplayInventory` that starts with the display missing and adds it after one `Refresh()`.

**Step 5 — close the loop publicly.** Add the case to the compatibility page ("DisplayLink docks: colour module not available") and the FAQ; that page is also a selling asset ([[Store Listing and Screenshots for a Gaming Utility]]).

## Pitfalls
- The WinEvent callback delegate must live in a field. A local lambda gets garbage-collected and the app crashes randomly minutes later.
- `NotifyIcon.Text` is limited to 127 characters; longer strings throw.
- `Process.GetProcessById(pid).ProcessName` on a protected anti-cheat process can throw; always use the query-limited path.
- Don't restore on *every* foreground change to a non-game: under `OnFocusLossAndExit` that's the point, but skip it when nothing was changed (`StateJournal.IsDirty`).
- **One module failing blocks the rest.** A missing headset or an unsupported GPU throws inside `Apply`. Fix: try/catch per module (as in `ApplyProfile`) and show the problem on that module only.
- **Switching power plans on battery.** Users notice the drain. Fix: only apply the power module on desktops or plugged-in laptops ([[Performance Tweaks - Real vs Placebo]]).
- SessionEnding handlers get little time. Keep the restore path free of UI and network calls.
- **Testing the watchdog under the debugger.** Visual Studio may put child processes in a kill-on-close job, so the watchdog dies with the app. Fix: test with a published build.
- **Using `PublishTrimmed` with WinForms.** Not supported; the build breaks or reflection fails. Fix: self-contained without trimming (~60–80 MB), or framework-dependent with the .NET 10 Desktop Runtime prerequisite.
- **Journal on a roaming path.** `%APPDATA%` roams; a journal restored on another PC would write wrong values. Fix: journal in `%LOCALAPPDATA%` (as here).
- **Debounce timer on a non-UI thread.** `System.Windows.Forms.Timer` only ticks with a message loop. Fix: create it on the UI thread (the hook thread).
- **`EmitCurrent` before hotkeys/hooks are ready.** First apply races initialisation. Fix: call it last in the constructor (as shown).
- **Watchdog restoring after a clean quit.** If `MarkClean` hasn't flushed yet. Fix: the 300 ms grace plus `OwnerPid` check.

## Decision guide

| Question | Choose | Because |
|---|---|---|
| Revert on alt-tab or only on exit? | Default `OnFocusLossAndExit`; offer `OnExitOnly` | Desktop looks normal on alt-tab; streamers/dual-monitor users prefer exit-only |
| Watchdog as separate exe or same exe? | Same exe, `--watchdog` mode | One signed binary, same backends |
| Self-contained or framework-dependent? | Self-contained for the portable zip; framework-dependent for an installer that checks the runtime | Download size vs zero-prereq |
| Store settings as JSON or registry? | JSON (source-generated) | Shareable, diffable, migratable |
| Poll for overwrites? | Only while a game profile is active: colour every 5 s on NVIDIA, ADLX events on AMD; audio via `IMMNotificationClient` events | Zero idle cost |
| Which modules ship in v1? | Audio + overlay + power plan; colour as an optional module | Audio and overlay work on every PC; colour depends on the GPU |

## FAQ

**Will GameTray get players banned?** The code only uses the foreground WinEvent hook, a query-limited exe-path lookup and a `SYNCHRONIZE` exit wait on other processes, plus Windows power/audio APIs, ETW (PresentMon) and GPU driver APIs; it never opens a game for reading or writing. Still run the release protocol in [[Anti-Cheat Compatibility Checklist]] and publish a dated compatibility table.

**Why WinForms and not WPF for this walkthrough?** Fewer moving parts for a tray-first app: `NotifyIcon` and `NativeWindow` are built in. The engine, journal and backends are UI-agnostic, so a WPF settings window can replace `SettingsForm` later ([[Template - WPF Tray Utility]]).

**Can I add another module (keybind sets, RGB scenes, resolution)?** Yes: implement `IProfileModule`, journal the original with `RecordSettingIfMissing` before changing anything, and add a case to `SettingRestore`. Resolution and refresh: [[Windows Display Settings Cookbook]]; RGB: [[Hotkeys, Audio, Input and RGB]].

**What if the user has two monitors on different GPUs?** The colour module's `DisplayController` resolves a backend per display through the router, so each monitor gets NVAPI, ADLX, IGCL or "unsupported with reason" independently ([[GPU Vendor Wrapper Design]]).

**How does it behave with HDR?** The colour module holds separate HDR values; with none set, it leaves HDR displays alone and never uses gamma ramps there ([[HDR, Monitors and Multi-Monitor]]).

**Why does the watchdog not work when I debug?** Visual Studio may put child processes in a kill-on-close job. Test crash recovery with a published build.

**Self-contained or framework-dependent?** Self-contained for the portable zip (no prerequisites, ~60–80 MB unverified); framework-dependent for an installer that checks for the .NET 10 Desktop Runtime.

**How do I take payments and licence keys?** See [[Monetisation and Payments]] and [[Where to Sell Desktop Software]]; keep crash safety and the panic hotkey in the free tier.

**What's the fastest way to handle support emails?** The diagnostics export in the worked example: it shows module status, backend choice, reasons and journal state without personal data.

## Unverified / changes fast
- The whole code is an **untested sketch** (not compiled as a project).
- `.NET 10` as the recommended target and .NET 8/9 end-of-support date 2026-11-10 (check the .NET support policy).
- `ProcessPowerThrottling = 4` value (from `processthreadsapi.h` memory; verify).
- Setting the default audio device relies on the undocumented `IPolicyConfig` interface, which can break with a Windows update.
- Task Manager startup-disable location (`...\Explorer\StartupApproved\Run`).
- Self-contained size estimate (~60–80 MB).

## Key takeaways
- Write the original value to disk *before* the first change, and make restore idempotent and callable from three places: Quit, watchdog, next launch.
- Keep everything event-driven (WinEvent, WM_HOTKEY, SystemEvents) and the app costs nothing while idle.
- One process-access gate, one module interface and one backend router keep the app anti-cheat-friendly, multi-vendor and easy to extend.

## Feature ideas to reuse
- Activity log panel ("12:03 applied CS2: High performance, Headset, FPS overlay").
- "Test 10 s" button per profile.
- A tray tooltip that shows the current profile and per-module status.
- Diagnostics export (log + backend report + settings without paths) for support emails.

## Real-world references
- [[Template - WPF Tray Utility]] — the AI Build Kit skeleton for the same app shape (single instance, tray, auto-start, settings, logging).
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — WinEvent hooks, `RegisterHotKey`, message-only windows, `SetProcessInformation`.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — signed builds and release artefacts for Step 13.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys, Twinkle Tray and EarTrumpet (tray utilities in production), H.NotifyIcon, Velopack (updates).
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — PresentMon (overlay data), vibranceGUI (no licence: study only) and NVIDIA/nvapi for the colour module.
- [[Postmortems - Supply Chain and Update Failures]] — why the update check verifies a hash and why signing matters.
- Microsoft Learn, `NotifyIcon` (WinForms): https://learn.microsoft.com/en-us/dotnet/api/system.windows.forms.notifyicon
- .NET support policy: https://dotnet.microsoft.com/platform/support/policy/dotnet-core

## Sources
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey
- https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-setprocessinformation
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-querydisplayconfig
- https://learn.microsoft.com/en-us/windows/win32/api/powersetting/nf-powersetting-powersetactivescheme
- https://learn.microsoft.com/en-us/windows/win32/coreaudio/mmdevice-api
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/common/RegistryController.cs
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs
- https://github.com/HavenDV/H.NotifyIcon
- https://dotnet.microsoft.com/platform/support/policy/dotnet-core — .NET lifecycle (not re-fetched 2026-11; **verify**)

## Related
- [[Blueprint - Build a Display Colour Utility]] — the plan and requirements for the colour module
- [[Performance Tweaks - Real vs Placebo]] — the power plan module done honestly
- [[Overlays, FPS Counters and Anti-Cheat Safety]], [[FPS Counter and Frametime Capture with PresentMon]] — the overlay module
- [[GPU Vendor Wrapper Design]] — `NvapiBackend`, `AdlxBackend`, `IgclBackend`, router
- [[Per-Game Profile Data Model and UI]] — `AppSettings`, `Profile`, `ProfileMatcher`, `SettingsStore`
- [[Windows Display Settings Cookbook]] — `Gdi`, `Ccd`, `DisplayIdentity`
- [[Game Detection and Per-Game Profiles]] — detection background
- [[Anti-Cheat Compatibility Checklist]] — `SafeProcessQuery`, release test protocol
- [[Hotkeys, Audio, Input and RGB]] — hotkey capture box, audio endpoints for the audio module
- [[Tray Startup Single Instance and Hotkeys]] — general tray patterns
- [[Desktop Testing Crash Reporting and CI]] — automating the test plan
- [[Packaging and Installers]], [[Code Signing and SmartScreen]], [[Auto-Update Options]]
