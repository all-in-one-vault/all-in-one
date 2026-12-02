---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, game-detection]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Injection-free ways to know which game is running and in front (SetWinEventHook out-of-context, process polling, WMI Win32_ProcessStartTrace, ETW Kernel-Process), how to tell exclusive fullscreen from borderless, and how a profile engine should debounce, match and revert; plus auto-detecting unprofiled games (library folders, GPU Engine counters), what protected processes allow, and presence-based detection in a Discord bot."
use-when: ["detecting when a game starts, exits or gains focus", "deciding between polling, WMI and ETW for process events", "detecting fullscreen or borderless games to pause notifications or apply profiles", "handling UWP/Xbox apps, launchers and protected anti-cheat processes", "designing apply/revert rules for per-game profiles"]
stack: [csharp, dotnet, win32, wmi, etw]
level: intermediate
verified: 2026-11-27
---

# Game Detection and Per-Game Profiles

> [!summary] TL;DR
> - Foreground: `SetWinEventHook(EVENT_SYSTEM_FOREGROUND, …, WINEVENT_OUTOFCONTEXT)` on a thread with a message loop. Zero injection, near-zero cost. Keep the delegate alive.
> - Start/stop: poll `Process.GetProcesses()` every 1–2 s (no admin). WMI `Win32_ProcessStartTrace` and ETW `Microsoft-Windows-Kernel-Process` are instant but need elevation in practice.
> - Exit of the active game: wait on a handle opened with **`SYNCHRONIZE` only**.
> - Identify by **full exe path** via `QueryFullProcessImageName` with `PROCESS_QUERY_LIMITED_INFORMATION`; fall back to the name. Never `MainModule`.
> - Fullscreen is a heuristic: window rect ≥ monitor rect, no caption, plus `SHQueryUserNotificationState`. Debounce 150–300 ms; make apply/revert idempotent.

## Use this note when
- You are writing the "watcher" half of a per-game tool (audio scene, power plan, overlay on/off, keybind set, display colour, playtime tracking).
- Profiles fire on the wrong window (launchers, overlays, Store apps) or flicker during alt-tab.

Read instead: [[Per-Game Profile Data Model and UI]] for rule scoring and storage; [[Anti-Cheat Compatibility Checklist]] for the process-access rules; [[Project Walkthrough - Gaming Tray Utility]] Step 4 for the wired-up class.

Knowing which game is running and in front, then applying the right profile. This is the core loop of Process Lasso, Lossless Scaling's game profiles, Wallpaper Engine's pause-on-fullscreen, playtime trackers and per-game colour tools such as vibranceGUI. The profile *data model*, scoring and UI are in [[Per-Game Profile Data Model and UI]]; a complete wired-up watcher is Step 4 of [[Project Walkthrough - Gaming Tray Utility]].

## Three questions, three mechanisms

| Question | Best mechanism | Cost | Needs admin? |
|---|---|---|---|
| Which window is in front **right now**? | `SetWinEventHook(EVENT_SYSTEM_FOREGROUND)` (out-of-context) | Event-driven, near zero | No |
| Has a game **process started or stopped**? | WMI `Win32_ProcessStartTrace` / `Win32_ProcessStopTrace`, ETW kernel-process events, or polling | Events are cheap. Polling every 1–2 s is fine | Trace classes usually need admin in practice (per a Microsoft Scripting blog post; Microsoft's class page lists no privilege requirement, so this stays unverified). Polling doesn't |
| Is it **fullscreen** / should I stay quiet? | Window rect vs monitor rect, plus `SHQueryUserNotificationState` | Cheap | No |
| When does **this** game exit? | Wait on a `SYNCHRONIZE`-only process handle | Zero (kernel wait) | No |

```mermaid
sequenceDiagram
  participant OS as Windows
  participant W as ForegroundWatcher
  participant D as Debounce (200 ms)
  participant E as ProfileEngine
  participant X as ExitWatcher
  OS->>W: EVENT_SYSTEM_FOREGROUND(hwnd)
  W->>D: restart timer
  OS->>W: EVENT_SYSTEM_FOREGROUND(hwnd2) (alt-tab storm)
  W->>D: restart timer
  D->>W: settled on hwnd2
  W->>W: pid -> exe path (query-limited), monitor, fullscreen?
  W->>E: ForegroundInfo
  E->>E: match profile (score, priority)
  E->>X: watch game pid (SYNCHRONIZE)
  X-->>E: exited -> restore defaults
```

## Foreground hook (the standard approach; vibranceGUI's open source is one public example)
- Hook **only** `EVENT_SYSTEM_FOREGROUND` (0x0003), passing it as both min and max, with `WINEVENT_OUTOFCONTEXT` and process/thread = 0 (all).
- Out-of-context means **no DLL gets injected into other processes**. Events are queued to your thread, in order. Your thread **must run a message loop**.
- In the callback: `GetWindowThreadProcessId(hwnd)` → `Process.GetProcessById` → `ProcessName`. Catch the exceptions thrown when the process has already exited.
- Keep the callback delegate in a field (or a GCHandle), or the garbage collector will collect it and crash you. Microsoft's docs call this out for managed code.

Not run — check before use.
```csharp
delegate void WinEventProc(IntPtr hook, uint ev, IntPtr hwnd, int idObj, int idChild, uint thread, uint time);
[DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint min, uint max, IntPtr hmod, WinEventProc proc, uint pid, uint tid, uint flags);
[DllImport("user32.dll")] static extern bool UnhookWinEvent(IntPtr h);
[DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd, out uint pid);
const uint EVENT_SYSTEM_FOREGROUND = 3, WINEVENT_OUTOFCONTEXT = 0, WINEVENT_SKIPOWNPROCESS = 2;

static WinEventProc _keepAlive;           // MUST stay referenced
static IntPtr _hook;

static void Start(Action<IntPtr, string> onForeground) {
  _keepAlive = (h, e, hwnd, o, c, t, tm) => {
    GetWindowThreadProcessId(hwnd, out var pid);
    try { onForeground(hwnd, Process.GetProcessById((int)pid).ProcessName); }
    catch (ArgumentException) { } catch (InvalidOperationException) { }
  };
  _hook = SetWinEventHook(EVENT_SYSTEM_FOREGROUND, EVENT_SYSTEM_FOREGROUND, IntPtr.Zero,
                          _keepAlive, 0, 0, WINEVENT_OUTOFCONTEXT | WINEVENT_SKIPOWNPROCESS);
}  // call from the UI thread (it has a message loop). UnhookWinEvent(_hook) on exit.
```

**Match on the full path, not just the name.** Many games ship `game.exe` or `launcher.exe`. Use `QueryFullProcessImageName` with `PROCESS_QUERY_LIMITED_INFORMATION`, which works on most non-protected processes without admin. Fall back to the name.

Not run — check before use.
```csharp
// The only way this app should ever open another process (see Anti-Cheat Compatibility Checklist).
[DllImport("kernel32.dll", SetLastError = true)] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
[DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
static extern bool QueryFullProcessImageName(IntPtr h, uint flags, StringBuilder buf, ref uint size);
[DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;

static string? ExePath(uint pid)
{
    IntPtr h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
    if (h == IntPtr.Zero) return null;               // exited, protected or elevated: treat as "not a game we handle"
    try { var sb = new StringBuilder(1024); uint n = (uint)sb.Capacity;
          return QueryFullProcessImageName(h, 0, sb, ref n) ? sb.ToString(0, (int)n) : null; }
    finally { CloseHandle(h); }
}
```

Prefer this over `Process.MainModule.FileName`, which needs more access rights, fails across 32/64-bit boundaries, and enumerates the target's modules.

### UWP / Xbox app gotcha
Store/Xbox (UWP-container) apps often show their top-level window under **`ApplicationFrameHost.exe`**, with the real app in a child `Windows.UI.Core.CoreWindow`. If the foreground exe is ApplicationFrameHost, enumerate child windows (`EnumChildWindows`), find one whose process differs from the frame host, and use that PID. Many Xbox PC games are now plain Win32 (GDK), so this mostly affects older Store titles (inference; test with the titles your users play).

Not run — check before use.
```csharp
delegate bool EnumProc(IntPtr hwnd, IntPtr lParam);
[DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, EnumProc cb, IntPtr lParam);

static uint ResolveUwpPid(IntPtr frameHwnd, uint framePid)
{
    uint found = framePid;
    EnumChildWindows(frameHwnd, (child, _) =>
    {
        GetWindowThreadProcessId(child, out var pid);
        if (pid != framePid) { found = pid; return false; }   // stop enumerating
        return true;
    }, IntPtr.Zero);
    return found;
}
```

## Process start/stop watching
- **WMI events:** `Register-WmiEvent -Class Win32_ProcessStartTrace` is Microsoft's own PowerShell example. In .NET use `ManagementEventWatcher` (NuGet `System.Management`). The events carry ProcessName, ProcessID, ParentProcessID, SessionID and Sid (confirmed on the class page, which also lists TIME_CREATED and SECURITY_DESCRIPTOR). Expect to need elevation.
- **WMI without admin:** `__InstanceCreationEvent WITHIN 2 WHERE TargetInstance ISA 'Win32_Process'` polls internally. It is heavier on the WMI service.
- **ETW:** the Microsoft-Windows-Kernel-Process provider, read in .NET with the TraceEvent library. It is the most accurate but needs admin or the Performance Log Users group (unverified for every provider). PresentMon uses ETW for frame data and offers `--restart_as_admin`.
- **Polling:** `Process.GetProcesses()` every 1–2 s and diff the PID sets. It is simple, needs no admin, and is usually good enough for profile switching.

Not run — check before use.
```csharp
// Polling watcher: no admin, ~0.1 ms CPU per tick on a typical desktop (estimate, measure on yours).
public sealed class ProcessPoller : IDisposable
{
    private readonly PeriodicTimer _timer = new(TimeSpan.FromSeconds(2));
    private HashSet<int> _known = new();
    public event Action<int, string>? Started;   // pid, process name
    public event Action<int>? Stopped;

    public async Task RunAsync(CancellationToken ct)
    {
        _known = Snapshot().Keys.ToHashSet();
        while (await _timer.WaitForNextTickAsync(ct))
        {
            var now = Snapshot();
            foreach (var (pid, name) in now) if (!_known.Contains(pid)) Started?.Invoke(pid, name);
            foreach (var pid in _known) if (!now.ContainsKey(pid)) Stopped?.Invoke(pid);
            _known = now.Keys.ToHashSet();
        }
    }

    private static Dictionary<int, string> Snapshot()
    {
        var d = new Dictionary<int, string>();
        foreach (var p in Process.GetProcesses())
            using (p) { try { d[p.Id] = p.ProcessName; } catch (InvalidOperationException) { } }  // exited mid-enumeration
        return d;
    }
    public void Dispose() => _timer.Dispose();
}
```

`Process.GetProcesses()` reads the system process list (no per-process handles to games), so it stays within the anti-cheat rules.

Not run — check before use.
```csharp
// WMI event watcher (needs System.Management; typically elevated). Untested sketch.
using System.Management;
var w = new ManagementEventWatcher(new WqlEventQuery("SELECT ProcessID, ProcessName FROM Win32_ProcessStartTrace"));
w.EventArrived += (_, e) =>
    Console.WriteLine($"{e.NewEvent["ProcessName"]} started ({e.NewEvent["ProcessID"]})");
try { w.Start(); } catch (ManagementException ex) when (ex.ErrorCode == ManagementStatus.AccessDenied)
{ /* not elevated: fall back to ProcessPoller */ }
```

### ETW: Microsoft-Windows-Kernel-Process (elevated helper only)

- Provider **Microsoft-Windows-Kernel-Process**, GUID `22FB2CD6-0E7B-422B-A0C7-2FAD1FD0E716`, keyword `WINEVENT_KEYWORD_PROCESS` = `0x10`. Event ID 1 = ProcessStart, 2 = ProcessStop (values from memory of the provider manifest; confirm with `logman query providers Microsoft-Windows-Kernel-Process`).
- Creating a real-time session needs Administrators or the **Performance Log Users** group.
- Library: NuGet `Microsoft.Diagnostics.Tracing.TraceEvent` (MIT).

Not run — check before use.
```csharp
using Microsoft.Diagnostics.Tracing;
using Microsoft.Diagnostics.Tracing.Session;

// Run in an opt-in elevated helper, not the main tray app.
static void WatchProcessesEtw(CancellationToken ct, Action<int, string> started, Action<int> stopped)
{
    using var session = new TraceEventSession("GameProfiles-ProcWatch");      // unique name; stops on Dispose
    session.EnableProvider("Microsoft-Windows-Kernel-Process", TraceEventLevel.Informational, matchAnyKeywords: 0x10);
    session.Source.Dynamic.All += e =>
    {
        if (e.ID == (TraceEventID)1) started((int)e.PayloadByName("ProcessID"), e.PayloadByName("ImageName") as string ?? "");
        else if (e.ID == (TraceEventID)2) stopped((int)e.PayloadByName("ProcessID"));
    };
    using var reg = ct.Register(() => session.Stop());
    session.Source.Process();                                          // blocks until Stop()
}
```

Payload field names (`ProcessID`, `ImageName`) are from memory of the Kernel-Process manifest; verify with a test capture.

### Comparison of start/stop mechanisms

| Mechanism | Latency | Admin | CPU when idle | Gives exe path | Gotchas |
|---|---|---|---|---|---|
| Poll `Process.GetProcesses()` 2 s | ≤ 2 s | No | Tiny spike per tick | Name only (use query-limited for path) | Allocates many `Process` objects; dispose |
| WMI `__InstanceCreationEvent WITHIN 2` | ≤ 2 s | No | WMI service polls for you | `TargetInstance.ExecutablePath` (may be null for protected) | Heavier on `WmiPrvSE.exe` |
| WMI `Win32_ProcessStartTrace` | ~Instant | Usually yes | Event-driven | Name only | Access denied if not elevated |
| ETW Kernel-Process | ~Instant | Admin / Perf Log Users | Event-driven | Image name | Session names are global; clean up on crash |
| Foreground hook | Instant on focus | No | None | Via query-limited | Only fires on focus changes |

### Decision guide

| You need | Use |
|---|---|
| Apply on alt-tab | Foreground hook only |
| Apply as soon as a game launches (before it's in front) | Polling (2 s) or WMI if elevated |
| Revert exactly when the game exits | `SYNCHRONIZE` wait on its PID |
| Frame data or exact start times | ETW (admin) |

## Fullscreen and "game mode" detection
1. `GetForegroundWindow` → `GetWindowRect`, compared with `MonitorFromWindow` → `GetMonitorInfo().rcMonitor`. Equal or larger, with no caption, means borderless or exclusive fullscreen.
2. `SHQueryUserNotificationState`: values like `QUNS_RUNNING_D3D_FULL_SCREEN` and `QUNS_BUSY` say "don't show notifications." Microsoft notes **no event fires** when a fullscreen app starts or stops, so poll it or combine it with the foreground hook.
3. Skip the shell (`explorer.exe` desktop/taskbar class names), your own process and lock-screen hosts.

Not run — check before use.
```csharp
[DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out QUNS state);
enum QUNS { NotPresent = 1, Busy = 2, RunningD3DFullScreen = 3, PresentationMode = 4, AcceptsNotifications = 5, QuietTime = 6, App = 7 }

[StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
[StructLayout(LayoutKind.Sequential)] struct MONITORINFO { public int cbSize; public RECT rcMonitor, rcWork; public uint dwFlags; }
[DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
[DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint flags);
[DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr hmon, ref MONITORINFO mi);

static bool LooksFullscreen(IntPtr hwnd)
{
    if (SHQueryUserNotificationState(out var s) == 0 && s is QUNS.RunningD3DFullScreen or QUNS.PresentationMode) return true;
    if (!GetWindowRect(hwnd, out var r)) return false;
    var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
    if (!GetMonitorInfo(MonitorFromWindow(hwnd, 2 /*NEAREST*/), ref mi)) return false;
    return r.L <= mi.rcMonitor.L && r.T <= mi.rcMonitor.T && r.R >= mi.rcMonitor.R && r.B >= mi.rcMonitor.B;
}
```

The rect test needs your process to be **per-monitor DPI aware**, or a DPI-virtualised rect won't match the monitor rect on scaled displays.

### Exclusive fullscreen vs borderless vs windowed (what changes for your app)

| Mode | How it works | Overlay on top? | Gamma / mode changes | Detect |
|---|---|---|---|---|
| **Exclusive fullscreen** (legacy) | The game owns the output; DWM composition bypassed; the game can set its own display mode and gamma ramp | External windows usually invisible | Game can override your gamma; mode changes cause a re-sync | `QUNS_RUNNING_D3D_FULL_SCREEN`; window = monitor size |
| **"Fullscreen optimizations"** (Windows 10+) | Exclusive-fullscreen games are quietly run as a borderless flip-model window that still behaves like fullscreen | Often works, not guaranteed | Behaves mostly like borderless | Same rect test; QUNS may still report D3D fullscreen |
| **Borderless (flip model)** | Window covers the monitor; DWM can promote it to **independent flip** (no composition cost) | Yes — but an overlapping window can force composition unless the GPU has a spare overlay plane (MPO) | Driver colour/gamma settings stay in effect | Rect test, no `WS_CAPTION` |
| **Windowed** | Normal composited window | Yes | Unaffected | Rect smaller than monitor |

- Windows 11 also has **"Optimizations for windowed games"** (Settings → System → Display → Graphics), which upgrades old DX10/11 blt-model windowed games to flip model. It improves latency and makes VRR/Auto HDR work in windowed mode (Microsoft feature description, **unverified** details).
- You can check which mode a game is really in with PresentMon's `PresentMode` column ("Hardware: Independent Flip", "Composed: Flip", "Hardware: Legacy Flip"…). See [[FPS Counter and Frametime Capture with PresentMon]].
- Use extra WinEvents to catch fullscreen transitions without polling: `EVENT_SYSTEM_MINIMIZESTART` (`0x0016`), `EVENT_SYSTEM_MINIMIZEEND` (`0x0017`), `EVENT_SYSTEM_MOVESIZEEND` (`0x000B`), and `EVENT_OBJECT_LOCATIONCHANGE` (`0x800B`, filter to the foreground hwnd and `OBJID_WINDOW` — it fires a lot).
- Skip **cloaked** windows (`DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED = 14, …)` non-zero): suspended Store apps and windows on other virtual desktops are cloaked but can still report as foreground briefly.

Not run — check before use.
```csharp
[DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);
[DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int idx);
const int DWMWA_CLOAKED = 14, GWL_STYLE = -16;
const long WS_CAPTION = 0x00C00000, WS_THICKFRAME = 0x00040000;

static bool IsCloaked(IntPtr hwnd) => DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, out int c, sizeof(int)) == 0 && c != 0;

/// "Borderless" = covers the monitor and has no caption or sizing frame.
static bool LooksBorderless(IntPtr hwnd)
{
    long style = GetWindowLongPtr(hwnd, GWL_STYLE).ToInt64();
    return (style & WS_CAPTION) != WS_CAPTION && (style & WS_THICKFRAME) == 0 && LooksFullscreen(hwnd);
}
```

## Profile engine design

```text
ForegroundChanged(hwnd, exePath)
  └─ debounce 150–300 ms (alt-tab storms, launchers that flash windows)
  └─ profile = rules.FirstMatch(exePath, windowTitle, monitor)
       ├─ match  → apply(profile) on profile.monitor (or the game's monitor)
       └─ none   → apply(defaultProfile)  [only if the last applied != default]
```

- **Rule keys:** exe path (exact), exe name, optional window-title regex, optional "only when fullscreen." Scoring and tie-breaks: [[Per-Game Profile Data Model and UI]].
- **Per-profile settings:** power plan, default audio device and volume scene, overlay or crosshair on/off, keybind/macro set, RGB scene, resolution or refresh rate (recipes in [[Windows Display Settings Cookbook]]), HDR on/off, colour/saturation.
- **Idempotence:** compare current with target before writing (don't re-set an audio device or power plan that is already active; vibranceGUI's `equalsDVCLevel` check does the same for colour).
- **Revert policy:** revert on alt-tab, on process exit, or both. Audio and overlay changes usually follow focus; power plan and resolution usually follow process start/exit. For per-monitor settings, only revert when the newly active window is on the game's screen.
- **Add-game UX:** a "pick from running processes" list and drag-and-drop of an `.exe`. Import from Steam/Epic libraries too ([[Launchers, Capture and Integrations]]).

## Edge cases and failure modes

| Case | What goes wrong | Fix |
|---|---|---|
| Launcher → game handoff | Launcher window matches, then game exe takes over | Match the game exe, not the launcher; `FullscreenOnly` for launchers |
| Anti-cheat protected game process | `OpenProcess` fails even with query-limited | Fall back to the window's process name via the process list snapshot; never escalate rights |
| Elevated game (run as admin) | Query from a non-elevated app may fail | Same fallback; tell users not to run games as admin unless needed |
| Splash/loading windows | Flash in front for 100 ms | Debounce |
| Overlays (Steam, Discord, GeForce) | Their windows briefly take foreground | Ignore known overlay process names in the matcher |
| Alt-tab to a second monitor while game keeps running | Revert may be unwanted | "Game monitor only" scope + OnExitOnly policy |
| Same exe name for many games (Unity `UnityPlayer`, emulators) | Wrong profile | Full path or title regex |
| PID reuse | Watching a PID that's reused after exit | Wait on a handle, not by polling the PID number |

## Testing
- Script a fake "game": a tiny WinForms exe that goes borderless fullscreen; use it for automated focus tests.
- Alt-tab storm: AutoHotkey or a manual 20× alt-tab; count applies in the activity log (should be about one per settle).
- Test a UWP/Store app, a Steam game, an Epic game, a game with EAC and one with BattlEye (see [[Anti-Cheat Compatibility Checklist]]).
- Run with two monitors at different DPI scales to validate the fullscreen test.

## Performance notes
- The WinEvent hook costs nothing while idle; work happens only on focus changes.
- Polling `Process.GetProcesses()` allocates a `Process` per process: dispose them, and keep the interval ≥ 1 s.
- Avoid `GetWindowText` on every event if you don't use title rules (it sends a message to the target window and can block briefly on hung windows; use `InternalGetWindowText` or skip it).

## Worked example

**Goal:** a per-game profile switcher (audio device, power plan, overlay) needs one `GameSessionTracker` that answers three questions for the profile engine: *is a profiled game running* (for start-only actions like power plan and resolution), *is it in front* (for audio device and overlay on/off with alt-tab), and *has it exited* (for revert). No admin, no handle rights beyond `PROCESS_QUERY_LIMITED_INFORMATION` and `SYNCHRONIZE`, no injection.

**Step 1 — start detection by polling names only.** `Process.GetProcesses()` gives names and IDs without opening anything. Compare against the set of exe *names* that appear in any profile; only when a name matches, open the process with query-limited rights to get the full path and confirm the rule.

**Step 2 — exit detection by kernel wait.** Open the confirmed game with `SYNCHRONIZE` only and register a thread-pool wait; the callback fires once when the process ends, even if the PID is reused later.

**Step 3 — foreground from the WinEvent hook**, debounced 200 ms, combined with the running set so "in front" is only reported for sessions the tracker already knows.

Not run — check before use.
```csharp
using System.Diagnostics;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

public sealed record GameSession(int Pid, string ExePath, string ProfileId, DateTime StartedUtc);

public sealed class GameSessionTracker : IDisposable
{
    private const uint SYNCHRONIZE = 0x00100000;
    [DllImport("kernel32.dll", SetLastError = true)] private static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);

    private sealed class ProcessWaitHandle : WaitHandle
    {
        public ProcessWaitHandle(IntPtr h) => SafeWaitHandle = new SafeWaitHandle(h, ownsHandle: true);
    }

    private readonly Func<int, string?> _exePathOf;               // ExePath(pid) from this note (query-limited)
    private readonly Func<string, string?> _matchProfile;          // exe path -> profile id, from the matcher
    private readonly Func<IReadOnlySet<string>> _profiledNames;    // lower-case "cs2.exe", "r5apex.exe", ...
    private readonly Dictionary<int, (GameSession S, RegisteredWaitHandle W, ProcessWaitHandle H)> _live = new();
    private readonly System.Threading.Timer _poll;
    private readonly object _gate = new();

    public event Action<GameSession>? Started;
    public event Action<GameSession>? Exited;

    public GameSessionTracker(Func<int, string?> exePathOf, Func<string, string?> matchProfile, Func<IReadOnlySet<string>> names)
    {
        (_exePathOf, _matchProfile, _profiledNames) = (exePathOf, matchProfile, names);
        _poll = new System.Threading.Timer(_ => Poll(), null, TimeSpan.Zero, TimeSpan.FromSeconds(2));   // ≥ 1 s keeps CPU ~0
    }

    private void Poll()
    {
        var names = _profiledNames();
        foreach (var p in Process.GetProcesses())
        {
            using (p)
            {
                string name;
                try { name = p.ProcessName + ".exe"; } catch (InvalidOperationException) { continue; }   // already gone
                if (!names.Contains(name.ToLowerInvariant())) continue;
                lock (_gate) if (_live.ContainsKey(p.Id)) continue;
                TryTrack(p.Id);
            }
        }
    }

    private void TryTrack(int pid)
    {
        string? path = _exePathOf(pid);              // null for protected/elevated: fall back below
        string key = path ?? "";
        string? profile = path is null ? null : _matchProfile(path);
        if (path is not null && profile is null) return;          // name matched but path rule didn't (e.g. other game.exe)

        IntPtr h = OpenProcess(SYNCHRONIZE, false, (uint)pid);    // SYNCHRONIZE only — nothing else, ever
        if (h == IntPtr.Zero) return;                             // exited or protected: polling will notice it's gone
        var wh = new ProcessWaitHandle(h);
        var session = new GameSession(pid, key, profile ?? "by-name", DateTime.UtcNow);
        var reg = ThreadPool.RegisterWaitForSingleObject(wh, (_, _) => OnExit(pid), null, Timeout.Infinite, executeOnlyOnce: true);
        lock (_gate) _live[pid] = (session, reg, wh);
        Started?.Invoke(session);
    }

    private void OnExit(int pid)
    {
        (GameSession S, RegisteredWaitHandle W, ProcessWaitHandle H) entry;
        lock (_gate) { if (!_live.Remove(pid, out entry)) return; }
        entry.W.Unregister(null); entry.H.Dispose();
        Exited?.Invoke(entry.S);
    }

    public bool IsTracked(int pid) { lock (_gate) return _live.ContainsKey(pid); }

    public void Dispose()
    {
        _poll.Dispose();
        lock (_gate) { foreach (var e in _live.Values) { e.W.Unregister(null); e.H.Dispose(); } _live.Clear(); }
    }
}
```

**Step 4 — wire it to the engine.**

| Event | Engine action |
|---|---|
| `Started(session)` | Start-only settings: power plan ([[Performance Tweaks - Real vs Placebo]]), resolution ([[Windows Display Settings Cookbook]]), HDR ([[HDR, Monitors and Multi-Monitor]]) |
| Foreground settled on a tracked PID | Apply that profile's audio device and overlay (and any per-monitor setting on the game's monitor) |
| Foreground settled elsewhere | `OnFocusLossAndExit` → restore previous audio device, hide overlay; `OnExitOnly` → keep |
| `Exited(session)` | Restore everything in reverse order; clear journal entries for that session |

**Step 5 — protected games.** When `ExePath` returns null (some anti-cheat-protected or elevated processes), the session is matched by name only and labelled "by-name" in the activity log. Never retry with broader rights; that is the line in [[Anti-Cheat Compatibility Checklist]].

**Step 6 — test.** Launch the fake borderless game exe from the Testing section twice in a row (PID reuse check), kill it from Task Manager (exit must fire), and run a game launched through Steam (launcher name not in the set, so only the game exe starts a session).

## Auto-detecting games the user hasn't profiled

Profiles cover games the user named. Features like "pause my tray polling while any game runs", playtime tracking or "suggest a profile" need to recognise **unknown** games. No single signal is reliable; combine cheap ones into a score.

| Signal | How to read it (no game access) | Strength | False positives |
|---|---|---|---|
| Exe lives under a known library folder | Parse Steam `libraryfolders.vdf` + `appmanifest_*.acf`, Epic `*.item` manifests, GOG and Xbox (`XboxGames`) folders once at start (see [[Launchers, Capture and Integrations]]) | Strong | Tools shipped inside game folders (crash reporters, launchers) |
| Process uses the GPU's 3D engine | PDH counter `\GPU Engine(pid_<pid>_*engtype_3D)\Utilization Percentage` | Medium-strong | Browsers with WebGL, video editors, Electron apps |
| It presents frames through DXGI/D3D/Vulkan | PresentMon or the ETW counter from [[FPS Counter and Frametime Capture with PresentMon]] | Strong | Any 3D app (Blender, CAD) |
| Foreground window covers its monitor, no caption | `GetWindowRect` vs `GetMonitorInfo`, `GetWindowLongPtr(GWL_STYLE)` | Medium | Full-screen video players, presentations |
| `SHQueryUserNotificationState` = `QUNS_RUNNING_D3D_FULL_SCREEN` or `QUNS_BUSY` | Shell API | Weak-medium | Presentations, video |
| Windows already thinks it's a game | Game Bar's "Remember this is a game" list (stored per user; location and format **unverified**) | Medium | User-marked non-games |
| User feedback | "Is this a game?" toast with Yes/No, remembered | Strongest | None |

Scoring rule that works in practice: library folder **or** (3D engine > 20 % for 10 s **and** foreground full-monitor) → "probably a game". Ask once, remember the answer per exe path, never ask again for that path.

Not run — check before use.
```csharp
// Reads per-process 3D engine utilisation from the "GPU Engine" PDH category (Windows 10 1709+). No admin, no game handle.
using System.Diagnostics;

public sealed class GpuEngineSampler : IDisposable
{
    private readonly PerformanceCounterCategory _cat = new("GPU Engine");
    private readonly Dictionary<string, PerformanceCounter> _counters = new();

    /// Returns 3D utilisation % summed over all GPUs/engines for each pid. Call at most once per second.
    public Dictionary<int, float> Sample()
    {
        var result = new Dictionary<int, float>();
        foreach (var instance in _cat.GetInstanceNames())                  // e.g. "pid_1234_luid_0x..._phys_0_eng_0_engtype_3D"
        {
            if (!instance.EndsWith("engtype_3D", StringComparison.OrdinalIgnoreCase)) continue;
            int pid = ParsePid(instance);
            if (pid <= 0) continue;
            if (!_counters.TryGetValue(instance, out var c))
            {
                c = new PerformanceCounter("GPU Engine", "Utilization Percentage", instance, readOnly: true);
                _counters[instance] = c;
                c.NextValue();                                               // first read primes the counter
                continue;
            }
            float v;
            try { v = c.NextValue(); } catch (InvalidOperationException) { _counters.Remove(instance); c.Dispose(); continue; }
            result[pid] = result.GetValueOrDefault(pid) + v;
        }
        return result;
    }

    static int ParsePid(string inst)
    {
        // "pid_1234_..." → 1234
        var span = inst.AsSpan();
        if (!span.StartsWith("pid_")) return -1;
        span = span[4..];
        int end = span.IndexOf('_');
        return end > 0 && int.TryParse(span[..end], out int pid) ? pid : -1;
    }

    public void Dispose() { foreach (var c in _counters.Values) c.Dispose(); }
}
```

Cost notes: `GetInstanceNames` on "GPU Engine" can return hundreds of instances and takes tens of milliseconds on busy systems. Run it on a background thread at 0.5–1 Hz, and prune counters for exited pids. The counter names are the ones Task Manager's GPU column is built on; exact instance-name format is **unverified** per driver, so parse defensively.

## Anti-cheat-protected processes: what you will and won't get

| Call from a normal (non-elevated) app | Typical result on a kernel anti-cheat title | What to do |
|---|---|---|
| `Process.GetProcesses()` (name, pid) | Works | Use it |
| `OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION)` + `QueryFullProcessImageName` | Often works; may fail on some titles or when the game runs elevated | Fall back to the name, label "by-name" |
| `OpenProcess(SYNCHRONIZE)` + wait for exit | Usually works | Use it for exit detection |
| `Process.MainModule`, `Modules`, `EnumProcessModules` | Opens with `PROCESS_QUERY_INFORMATION | PROCESS_VM_READ` — may fail, may be logged | **Never** |
| `GetWindowThreadProcessId`, `GetWindowRect`, `GetClassName` on the game window | Works (window manager data, not process access) | Use it |
| WinEvent out-of-context hooks | Work | Use them |
| `SetWindowsHookEx` with a DLL (in-context) | Injects your DLL into the game | **Never** |

The practical rule: anything that goes through the window manager or the system process list is fine; anything that opens the game process with read or write rights is off-limits. [[Anti-Cheat Compatibility Checklist]] has the single gate that enforces this in code.

## What great looks like

- [ ] Profile applies within 300 ms of the game's window coming to the front and reverts within 300 ms of leaving; no flicker during a 10× alt-tab storm.
- [ ] Launchers, splash screens, crash reporters and anti-cheat bootstrap processes never trigger a game profile.
- [ ] Exit detection fires even if the game is killed from Task Manager, crashes, or its pid is reused.
- [ ] Watcher idle cost: no measurable CPU (< 0.1 %) on the desktop; no handle growth over 24 h (check Handles in Task Manager).
- [ ] Works non-elevated; with an elevated game it degrades to name matching and says so.
- [ ] An activity log shows "why" for each decision: matched rule, match type (path/name), foreground/fullscreen state.
- [ ] Unknown-game detection asks at most once per exe path and never guesses silently for features that change settings.

## Second worked example: game-night tracking in a Discord bot

Context: a community bot wants to post "5 members are playing Deep Rock Galactic — join voice?" and keep a weekly "most played" board. The bot can't see anyone's PC. Detection comes from **Discord presence**, which users already control.

Requirements and limits:
- Presence data needs the **Presence** privileged gateway intent (`GatewayIntentBits.GuildPresences`), enabled in the Developer Portal; bots in 100+ servers need verification and approval for privileged intents.
- Users only appear as "Playing X" if their Discord client shows activity and they haven't hidden it. Respect that: no tracking beyond what they share, and an opt-out command that deletes stored history.
- Store aggregates (counts per game per day), not timelines per person, unless users opt in.

Not run — check before use.
```js
// discord.js v14
const { Client, GatewayIntentBits, ActivityType, Events } = require('discord.js');

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildPresences] });
const playing = new Map(); // guildId -> Map<gameName, Set<userId>>

client.on(Events.PresenceUpdate, (oldP, newP) => {
  if (!newP?.guild || newP.user?.bot) return;
  if (optedOut.has(newP.userId)) return;                       // your own opt-out store
  const before = gameOf(oldP), after = gameOf(newP);
  if (before === after) return;
  const g = playing.get(newP.guild.id) ?? new Map();
  if (before) g.get(before)?.delete(newP.userId);
  if (after) { if (!g.has(after)) g.set(after, new Set()); g.get(after).add(newP.userId); }
  playing.set(newP.guild.id, g);
  maybeAnnounce(newP.guild, after, g.get(after));              // debounce: once per game per 2 h per guild
});

function gameOf(presence) {
  const a = presence?.activities?.find(x => x.type === ActivityType.Playing);
  return a?.name ?? null;                                      // name as the game/RPC app reports it
}

const optedOut = new Set();
function maybeAnnounce(guild, game, users) { /* threshold (e.g. 4+), cooldown, post in a configured channel */ }

client.login(process.env.DISCORD_TOKEN);                      // token from the environment, never in code
```

Lessons that carry back to the desktop watcher:
- **Debounce state changes** (presence flips when people alt-tab between games too).
- **Normalise names**: the same game can report slightly different names (`"Counter-Strike 2"` vs a Rich Presence app name); keep an alias table, just like exe-path rules.
- **Ask, don't assume**: an opt-in per member mirrors "ask once per exe" on the desktop.
- See [[Discord Bot Features That Make a Great Bot]], [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Architecture and Scaling]] for intents, privacy and scaling.

## Common AI mistakes in game detection

| Mistake | Fix |
|---|---|
| `Process.GetProcessesByName(x)[0].MainModule.FileName` | `QueryFullProcessImageName` with `PROCESS_QUERY_LIMITED_INFORMATION`; never `MainModule` |
| Polling `GetForegroundWindow()` every 100 ms | `SetWinEventHook(EVENT_SYSTEM_FOREGROUND)` |
| Letting the WinEvent delegate be garbage-collected | Keep it in a field for the hook's lifetime |
| Calling `SetWinEventHook` on a thread without a message loop | Hook on the UI thread or a dedicated thread running a message pump |
| WMI `__InstanceCreationEvent WITHIN 1` on `Win32_Process` | Polls every second inside WMI and costs more than your own 2 s poll; use `Process.GetProcesses()` |
| Treating `ApplicationFrameHost.exe` as the game | Resolve the child core window's process |
| Revert logic that isn't idempotent | Applying the same profile twice or reverting twice must be harmless |
| Matching on window title | Titles change with language and game state; match on exe path |

## Pitfalls
- **Collected WinEvent delegate.** A lambda passed straight to `SetWinEventHook` gets garbage-collected and the app crashes minutes later. Fix: store it in a field.
- **Hooking from a thread without a message loop.** Out-of-context events are posted to the hooking thread. Fix: install on the UI thread (or a dedicated thread that runs `Application.Run`/`GetMessage`).
- **`Process.MainModule` / `Modules`.** Opens the game with broad rights and enumerates its DLLs — exactly what anti-cheats watch. Fix: `QueryFullProcessImageName` with query-limited rights.
- **Matching on exe name only.** `game.exe`, `UnityPlayer`, emulators. Fix: full path or title rule.
- **Reacting to every foreground event.** Alt-tab storms and splash windows cause flicker and dozens of driver calls. Fix: debounce 150–300 ms, compare before writing.
- **Polling the game PID to detect exit.** PIDs are reused. Fix: wait on a `SYNCHRONIZE` handle.
- **`GetWindowText` on hung windows.** It sends `WM_GETTEXT` and can block. Fix: skip titles unless a rule needs them; use `InternalGetWindowText`.
- **Elevating the whole app for WMI/ETW.** Elevated tray apps break drag-and-drop and look suspicious. Fix: polling by default; optional elevated helper.
- **Leaking ETW sessions.** A crashed process leaves a named real-time session running. Fix: on start, stop any existing session with your name.

## Quick reference

| Constant / API | Value | Use |
|---|---|---|
| `EVENT_SYSTEM_FOREGROUND` | `0x0003` | Foreground changed |
| `EVENT_SYSTEM_MOVESIZEEND` | `0x000B` | Window resized/moved (fullscreen toggle) |
| `EVENT_SYSTEM_MINIMIZESTART` / `END` | `0x0016` / `0x0017` | Game minimised/restored |
| `EVENT_OBJECT_LOCATIONCHANGE` | `0x800B` | Position change (noisy) |
| `WINEVENT_OUTOFCONTEXT` / `SKIPOWNPROCESS` | `0x0000` / `0x0002` | No DLL injection / ignore own windows |
| `PROCESS_QUERY_LIMITED_INFORMATION` | `0x1000` | Exe path query |
| `SYNCHRONIZE` | `0x00100000` | Wait for exit |
| `QUNS_BUSY` / `RUNNING_D3D_FULL_SCREEN` / `PRESENTATION_MODE` | 2 / 3 / 4 | "Don't disturb" states |
| `DWMWA_CLOAKED` | 14 | Skip cloaked windows |
| WMI class | `Win32_ProcessStartTrace`, `Win32_ProcessStopTrace` | Process events (elevated) |
| ETW provider | `Microsoft-Windows-Kernel-Process` `22FB2CD6-0E7B-422B-A0C7-2FAD1FD0E716` | Process events (admin) |

## FAQ

**Can a foreground hook or process polling get flagged by anti-cheat?** `SetWinEventHook` out-of-context injects nothing, and `Process.GetProcesses()` only reads the system process list. The risky things are opening the game with more than query-limited/synchronize rights, enumerating its modules, or reading its memory, none of which this design does ([[Anti-Cheat Compatibility Checklist]]).

**Why does my profile apply to the launcher instead of the game?** The launcher's window was in front first. Add only the game exe to the profile, or mark launcher rules "fullscreen only", and debounce 150–300 ms.

**Which monitor is the game on?** `MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST)` on the foreground window, mapped to a device path. Re-check on `EVENT_SYSTEM_MOVESIZEEND` if the user moves it.

**How fast should focus-following settings (audio device, overlay, colour) switch on alt-tab?** About 200 ms after focus settles feels instant and avoids flicker during alt-tab storms. Resolution and HDR changes should wait for process start/exit only.

**Do I need admin for instant start events?** Only for WMI trace classes or ETW (in practice). Polling every 2 s is fine for profiles, so keep the app non-elevated and make an elevated helper optional.

**Why can't I read the path of some games?** Protected (anti-cheat) or elevated processes refuse even query-limited access from a normal app. Fall back to the name from the process list and label it; never escalate.

**What about Xbox app / Game Pass games?** Most are Win32 (GDK) now and behave normally; older UWP titles appear under `ApplicationFrameHost.exe`, so resolve the child window's process.

**Can I detect "exclusive fullscreen" reliably?** Not perfectly. Combine `SHQueryUserNotificationState`, the rect test and, if needed, PresentMon's `PresentMode` ([[FPS Counter and Frametime Capture with PresentMon]]).

**How do I detect games the user hasn't set up a profile for?**
Score cheap signals: exe in a known library folder, 3D engine use from the "GPU Engine" performance counters, full-monitor foreground window. Then ask the user once per exe and remember the answer.

**Can a Discord bot tell what game members are playing?**
Only through Discord presence, with the privileged Presence intent, and only for members who share their activity. Store aggregates, offer opt-out, and never combine it with other data to profile people.

**Does reading GPU performance counters touch the game?**
No. PDH counters come from the OS and the graphics kernel; the game process isn't opened.

## Unverified / changes fast
- Whether `Win32_ProcessStartTrace` strictly requires admin (Microsoft's class page lists no privilege; community says yes in practice).
- ETW event IDs/payload names above (from memory; verify with a capture).
- "Optimizations for windowed games" exact scope (which APIs/games it applies to).
- UWP ApplicationFrameHost behaviour for current Xbox PC titles (most are now GDK Win32).

- "GPU Engine" counter instance-name format across drivers and Windows builds.
- Location and format of Game Bar's "remember this is a game" list.
- Discord privileged-intent approval thresholds (check the Developer Portal).

## Key takeaways
- `SetWinEventHook` out-of-context is the safe, injection-free, event-driven way to follow the foreground window.
- Polling processes every 1–2 s is fine for start/stop. Reach for WMI/ETW only if you need instant or exact events.
- Debounce, match on full path, and make apply/revert idempotent.
- Fullscreen detection is heuristic. Combine the rect comparison with `SHQueryUserNotificationState`.
- Wait for game exit with a `SYNCHRONIZE`-only handle rather than polling.

## Feature ideas to reuse
- "Detected: Valorant, apply profile?" first-run toast when an unknown game goes fullscreen.
- A profile import from a Steam library scan with icons.
- "Only on the game's monitor" vs "all monitors" per profile.
- A "Do not disturb while fullscreen" switch that suppresses the app's own toasts.
- Profile sharing as small JSON files, an easy community growth loop.
- An activity log ("12:03 Applied CS2 profile on DISPLAY1") to help debug user reports.
- "Why didn't my profile apply?" diagnostic: shows the last foreground exe, its path and the rules tested.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Playnite (game library and process tracking), PresentMon (ETW consumer), vibranceGUI's `WinEventHook.cs` (no licence: study only).
- [[Reference Repos - Windows Desktop Apps]] — PowerToys (FancyZones/Always On Top use WinEvent hooks at scale), EarTrumpet (per-app process handling).
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — WinEvent hooks, `OpenProcess`, `QueryFullProcessImageName`.
- [[Template - WPF Tray Utility]] — where the tracker and watcher live.
- Microsoft Learn, `SetWinEventHook`: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook
- Microsoft Learn, process security and access rights: https://learn.microsoft.com/en-us/windows/win32/procthread/process-security-and-access-rights
- Microsoft Learn, `ThreadPool.RegisterWaitForSingleObject`: https://learn.microsoft.com/en-us/dotnet/api/system.threading.threadpool.registerwaitforsingleobject

- [[Discord Bot Features That Make a Great Bot]] — presence-driven community features.
- [[Discord Bot Security, Permissions and Abuse Prevention]] — privileged intents and privacy.
- [[System Monitors and Hardware Tools Build Guide]] — PDH counters and sampling cadence.

## Sources
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/common/WinEventHook.cs
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs
- https://learn.microsoft.com/en-us/windows/win32/api/shellapi/nf-shellapi-shqueryusernotificationstate
- https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/register-wmievent
- https://learn.microsoft.com/en-us/previous-versions/windows/desktop/krnlprov/win32-processstarttrace
- https://devblogs.microsoft.com/scripting/use-powershell-to-monitor-for-process-startup/
- https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md
- https://github.com/microsoft/perfview/blob/main/documentation/TraceEvent/TraceEventLibrary.md — TraceEvent library (not re-checked 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/ne-dwmapi-dwmwindowattribute — `DWMWA_CLOAKED` (not re-checked 2026-11)

- https://learn.microsoft.com/en-us/windows/win32/perfctrs/performance-counters-portal — PDH/performance counters (not re-fetched 2026-12)
- https://discord.com/developers/docs/events/gateway#privileged-intents — Presence intent (from memory; not re-fetched 2026-12)

## Related
- [[Per-Game Profile Data Model and UI]] — rules, scoring, storage
- [[Project Walkthrough - Gaming Tray Utility]] — ForegroundWatcher and ProcessExitWatcher in context
- [[Anti-Cheat Compatibility Checklist]] — allowed process access
- [[FPS Counter and Frametime Capture with PresentMon]] — confirm presentation mode
- [[Launchers, Capture and Integrations]] — Steam/Epic library import for rules
- [[Performance Tweaks - Real vs Placebo]] — what to switch when a game starts
- [[State Machines for Apps and Games]] — modelling the engine states
