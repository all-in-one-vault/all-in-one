---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, csharp, win32, pinvoke, cookbook]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "52 copy-paste LibraryImport (source-generated P/Invoke) recipes for Windows desktop apps in C# 14 / .NET 10: windows and processes, foreground and process-start watching, hotkeys, monitors, display modes, CCD names, gamma ramps, DPI, power plans, session and power events, secure clipboard, Run key, known folders, file associations, toasts, taskbar progress, window styles, DWM dark mode and Mica, elevation, single instance and named pipes, plus display-change events, HDR state, restart registration, taskbar flashing and efficiency mode."
use-when: ["a WPF, WinUI or WinForms app needs a Win32 call the framework doesn't wrap", "building a gaming utility that reacts to the foreground game, displays or hotkeys", "building an app that handles secrets (passwords, 2FA codes) and keeps them out of clipboard history and screen capture", "making a tray app start with Windows, run once, and accept arguments from a second launch", "an AI assistant needs a correct struct layout or constant instead of guessing"]
stack: [csharp, dotnet, dotnet-10, win32, libraryimport, wpf, winui]
level: advanced
---

# Cookbook - Win32 and P-Invoke for Desktop Apps

> [!summary] TL;DR
> - All signatures use **`[LibraryImport]`** in one `internal static partial class Native`, with `<AllowUnsafeBlocks>true</AllowUnsafeBlocks>`. They're trim- and AOT-friendly. Shared types (`RECT`, `POINT`, error helper) live in [[#Shared structs and error helper]]; every other recipe adds to the same partial class.
> - `bool` returns need `[return: MarshalAs(UnmanagedType.Bool)]`; strings need `StringMarshalling = StringMarshalling.Utf16` and the `W` entry point; callbacks use **`[UnmanagedCallersOnly]` + function pointers**, so nothing gets garbage-collected under Windows.
> - Messages (hotkeys, session lock, power) need a window: in WPF use an **`HwndSource` message-only window** ([[#Global hotkey with RegisterHotKey]]).
> - Apps that handle secrets: write clipboard data **with `ExcludeClipboardContentFromMonitorProcessing`**, clear it only if the sequence number is unchanged, and use **`SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)`** on secret windows.
> - Gaming utilities: watch the foreground with **`SetWinEventHook(EVENT_SYSTEM_FOREGROUND)`**, not polling; never inject or hook games. See [[Anti-Cheat Compatibility Checklist]].
> - **5 recipes added later on 2026-11-28 are not build-checked:** display/DPI/theme change events, HDR state, `RegisterApplicationRestart`, `FlashWindowEx` and EcoQoS efficiency mode ([[#More recipes (added 2026-11-28, not build-checked)]]).
> - All 47 recipes compile with .NET SDK 10.0.404 and 27 were run with read-only or own-window calls (2026-11-28); struct sizes were asserted at runtime. See [[#Build check (2026-11-28)]]. Constants are from Windows SDK headers via knowledge, with DWM and clipboard items checked on learn.microsoft.com.

## Use this note when

- You need the exact signature, struct and constants for a Win32 call in a .NET desktop app.
- You want a known-good pattern for message windows, callbacks, handles and COM in modern .NET.

Read instead: [[Native Interop - P-Invoke, C++ and Native AOT]] for marshalling theory and AOT, [[Windows Display Settings Cookbook]] for changing resolution, refresh and HDR, [[Display Colour and Vibrance APIs]] for vendor GPU colour APIs, [[Tray Startup Single Instance and Hotkeys]] and [[Window Management for Desktop Apps]] for design, [[Game Detection and Per-Game Profiles]] for the profile logic, [[Secure Clipboard and Auto-Clear]] and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] for secret-handling policy, [[Cookbook - CSharp Everyday Tasks]] for non-OS code.

## Recipes in this note

- **Setup:** [[#Project setup for LibraryImport]] · [[#Shared structs and error helper]] · [[#CsWin32 as an alternative]]
- **Windows and processes:** [[#Foreground window title and class]] · [[#Enumerate visible top-level windows]] · [[#Process path from a window]] · [[#Foreground change events]] · [[#Detect fullscreen or presentation mode]] · [[#Watch process starts with WMI]] · [[#Process events with ETW]] · [[#Watch one process exit]] · [[#User idle time]]
- **Input:** [[#Global hotkey with RegisterHotKey]] · [[#Low-level keyboard hook (read the warning)]]
- **Displays:** [[#Enumerate monitors and work areas]] · [[#Monitor for a window]] · [[#Enumerate display adapters and monitors]] · [[#List display modes]] · [[#Monitor friendly names with QueryDisplayConfig]] · [[#Read, set and restore a gamma ramp]] · [[#Per-monitor DPI awareness manifest]] · [[#Read DPI for a window or monitor]]
- **Power and session:** [[#Get and set the power plan]] · [[#Keep the PC awake]] · [[#Session lock and unlock (managed)]] · [[#Session lock and unlock with WTS]] · [[#Sleep, resume and display on-off]]
- **Clipboard:** [[#Write clipboard text excluded from history]] · [[#Read clipboard text]] · [[#Clear the clipboard only if it's still ours]]
- **Shell and registry:** [[#Run at sign-in with the Run key]] · [[#Known folder paths]] · [[#Per-user file association]] · [[#URL protocol handler]] · [[#Toast notifications]] · [[#Taskbar progress and overlay in WPF]] · [[#Taskbar progress with ITaskbarList3]]
- **Window styles and DWM:** [[#Topmost without stealing focus]] · [[#Click-through overlay]] · [[#Hide from Alt+Tab and the taskbar]] · [[#Exclude a window from screen capture]] · [[#Dark title bar]] · [[#Mica backdrop, corners and caption colour]]
- **Elevation and instances:** [[#Am I elevated]] · [[#Relaunch as administrator]] · [[#Single instance with a mutex]] · [[#Named pipe to forward arguments]]
- **More (not build-checked):** [[#React to display, DPI and theme changes]] · [[#Is HDR (advanced colour) on for a monitor]] · [[#Restart after a crash or update with RegisterApplicationRestart]] · [[#Flash the taskbar button]] · [[#Run the tray app on efficiency mode (EcoQoS)]]

## Setup

### Project setup for LibraryImport
Use when starting any project that calls Win32.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```xml
<PropertyGroup>
  <TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>
  <UseWPF>true</UseWPF>                       <!-- or UseWinUI / UseWindowsForms -->
  <Nullable>enable</Nullable>
  <AllowUnsafeBlocks>true</AllowUnsafeBlocks> <!-- LibraryImport generates unsafe code -->
  <Platforms>x64;ARM64</Platforms>            <!-- GetWindowLongPtr etc. are 64-bit exports only -->
  <ApplicationManifest>app.manifest</ApplicationManifest>
  <ImplicitUsings>enable</ImplicitUsings>     <!-- recipes use List<T>, Span<T>, Task without usings -->
</PropertyGroup>
<ItemGroup>
  <Using Include="System.Runtime.InteropServices" />  <!-- several recipes use [LibraryImport] with no using -->
</ItemGroup>
```
- The `windows10.0.19041.0` TFM unlocks WinRT projections (toasts, `Windows.*` APIs) and the `SupportedOSPlatform` analyser.
- If you must ship x86, `GetWindowLongPtrW`/`SetWindowLongPtrW` don't exist there; call `GetWindowLongW`/`SetWindowLongW` instead.

### Shared structs and error helper
Use when pasting any other recipe; they all rely on these.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.ComponentModel;
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct RECT { public int Left, Top, Right, Bottom; public readonly int Width => Right - Left; public readonly int Height => Bottom - Top; }

[StructLayout(LayoutKind.Sequential)]
public struct POINT { public int X, Y; }

internal static partial class Native
{
    [LibraryImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool CloseHandle(nint handle);

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool GetWindowRect(nint hWnd, out RECT rect);

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool IsWindowVisible(nint hWnd);

    // Throw a readable exception from the last Win32 error (call straight after the failing API).
    internal static Win32Exception LastError(string api)
    {
        int code = Marshal.GetLastPInvokeError();
        return new Win32Exception(code, $"{api} failed: {Marshal.GetPInvokeErrorMessage(code)} ({code})");
    }

    internal static void ThrowIfFailed(int hresult) => Marshal.ThrowExceptionForHR(hresult);
}
```
- `SetLastError = true` is needed for `GetLastPInvokeError` to mean anything; read it before any other call.
- Window handles are `nint` here. Never store an `HWND` across app runs; windows come and go.

### CsWin32 as an alternative
Use when you'd rather generate signatures than hand-write them.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```xml
<PackageReference Include="Microsoft.Windows.CsWin32" Version="0.3.*" PrivateAssets="all" />
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```text
// NativeMethods.txt (one API or constant per line)
GetForegroundWindow
GetWindowThreadProcessId
RegisterHotKey
SetWinEventHook
DwmSetWindowAttribute
DWMWINDOWATTRIBUTE
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Windows.Win32;
var hwnd = PInvoke.GetForegroundWindow();
```
- CsWin32 generates `SafeHandle`s and friendly overloads from Microsoft's metadata, so layouts are right by construction. Its types (`HWND`, `BOOL`) differ from the hand-written ones below; don't mix both styles for the same API.
- `0.3.*` resolved to 0.3.371 on 2026-11-28 and these blocks built; check NuGet for newer.

## Windows and processes

### Foreground window title and class
Use when you need to know what the user is looking at right now.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

internal static unsafe partial class Native
{
    [LibraryImport("user32.dll")] internal static partial nint GetForegroundWindow();

    [LibraryImport("user32.dll", EntryPoint = "GetWindowTextLengthW", SetLastError = true)]
    internal static partial int GetWindowTextLength(nint hWnd);

    [LibraryImport("user32.dll", EntryPoint = "GetWindowTextW", SetLastError = true)]
    internal static partial int GetWindowText(nint hWnd, char* buffer, int maxCount);

    [LibraryImport("user32.dll", EntryPoint = "GetClassNameW", SetLastError = true)]
    internal static partial int GetClassName(nint hWnd, char* buffer, int maxCount);

    internal static string WindowTitle(nint hwnd)
    {
        int len = GetWindowTextLength(hwnd);
        if (len <= 0) return "";
        Span<char> buf = len < 512 ? stackalloc char[len + 1] : new char[len + 1];
        fixed (char* p = buf) { int n = GetWindowText(hwnd, p, buf.Length); return new string(buf[..n]); }
    }

    internal static string WindowClass(nint hwnd)
    {
        Span<char> buf = stackalloc char[256];
        fixed (char* p = buf) { int n = GetClassName(hwnd, p, buf.Length); return new string(buf[..n]); }
    }
}
```
- `GetForegroundWindow` can return `0` while focus is changing or on the secure desktop (UAC, lock screen).
- Titles are user data (browser tab titles, document names). Don't log them by default.

### Enumerate visible top-level windows
Use when building a window picker or finding a game's main window.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

internal static unsafe partial class Native
{
    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool EnumWindows(delegate* unmanaged<nint, nint, int> callback, nint lParam);

    [LibraryImport("dwmapi.dll")]
    private static partial int DwmGetWindowAttribute(nint hwnd, int attribute, out int value, int size);
    private const int DWMWA_CLOAKED = 14;

    [UnmanagedCallersOnly]
    private static int CollectWindow(nint hwnd, nint state)
    {
        var list = (List<nint>)GCHandle.FromIntPtr(state).Target!;
        if (IsWindowVisible(hwnd)
            && GetWindowTextLength(hwnd) > 0
            && (DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, out int cloaked, sizeof(int)) != 0 || cloaked == 0))
            list.Add(hwnd);
        return 1;   // TRUE = keep enumerating
    }

    internal static List<nint> VisibleTopLevelWindows()
    {
        var list = new List<nint>();
        GCHandle handle = GCHandle.Alloc(list);
        try { EnumWindows(&CollectWindow, GCHandle.ToIntPtr(handle)); }
        finally { handle.Free(); }
        return list;
    }
}
```
- Skipping **cloaked** windows removes invisible UWP/Store app frames and windows on other virtual desktops.
- An exception thrown inside an `[UnmanagedCallersOnly]` method kills the process. Keep the callback trivial and do real work after enumeration.

### Process path from a window
Use when mapping a window to its exe for per-game profiles.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

internal static unsafe partial class Native
{
    [LibraryImport("user32.dll", SetLastError = true)]
    internal static partial uint GetWindowThreadProcessId(nint hWnd, out uint processId);

    private const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;

    [LibraryImport("kernel32.dll", SetLastError = true)]
    private static partial SafeProcessHandle OpenProcess(uint access, [MarshalAs(UnmanagedType.Bool)] bool inherit, uint pid);

    [LibraryImport("kernel32.dll", EntryPoint = "QueryFullProcessImageNameW", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool QueryFullProcessImageName(SafeProcessHandle process, uint flags, char* buffer, ref uint size);

    internal static (uint Pid, string? ExePath) ProcessOfWindow(nint hwnd)
    {
        GetWindowThreadProcessId(hwnd, out uint pid);
        if (pid == 0) return (0, null);
        using SafeProcessHandle h = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (h.IsInvalid) return (pid, null);              // e.g. protected anti-cheat service
        Span<char> buf = stackalloc char[1024];
        uint size = (uint)buf.Length;
        fixed (char* p = buf)
            return QueryFullProcessImageName(h, 0, p, ref size) ? (pid, new string(buf[..(int)size])) : (pid, null);
    }
}
```
- `PROCESS_QUERY_LIMITED_INFORMATION` works on elevated processes from a non-elevated app; `Process.MainModule` doesn't (access denied).
- PIDs are reused. Pair PID with process start time if you cache by PID.

### Foreground change events
Use when a gaming utility should switch profiles as soon as a game takes focus, without polling.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;

internal static unsafe partial class Native
{
    internal const uint EVENT_SYSTEM_FOREGROUND = 0x0003;
    internal const uint WINEVENT_OUTOFCONTEXT = 0x0000;
    internal const uint WINEVENT_SKIPOWNPROCESS = 0x0002;

    [LibraryImport("user32.dll")]
    internal static partial nint SetWinEventHook(uint eventMin, uint eventMax, nint hmodWinEventProc,
        delegate* unmanaged<nint, uint, nint, int, int, uint, uint, void> callback,
        uint idProcess, uint idThread, uint flags);

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool UnhookWinEvent(nint hook);
}

public static unsafe class ForegroundWatcher
{
    private static nint _hook;
    public static event Action<nint>? Changed;   // raised on the thread that called Start (the UI thread)

    public static void Start() => _hook = Native.SetWinEventHook(
        Native.EVENT_SYSTEM_FOREGROUND, Native.EVENT_SYSTEM_FOREGROUND, 0, &OnEvent, 0, 0,
        Native.WINEVENT_OUTOFCONTEXT | Native.WINEVENT_SKIPOWNPROCESS);

    public static void Stop() { if (_hook != 0) Native.UnhookWinEvent(_hook); _hook = 0; }

    [UnmanagedCallersOnly]
    private static void OnEvent(nint hook, uint evt, nint hwnd, int idObject, int idChild, uint thread, uint time)
    {
        try { Changed?.Invoke(hwnd); } catch { /* never let exceptions cross into Windows */ }
    }
}
```
- Call `Start` on a thread with a **message loop** (the WPF/WinUI UI thread). Out-of-context events are delivered through that thread's messages.
- Debounce (100–300 ms) before applying a profile; Alt+Tab fires several events. Queue the work via [[Cookbook - CSharp Everyday Tasks]] channels.
- This is an accessibility hook, not injection, and is anti-cheat safe. See [[Overlays, FPS Counters and Anti-Cheat Safety]].

### Detect fullscreen or presentation mode
Use when pausing notifications or overlays while a game or slideshow runs.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

internal static partial class Native
{
    internal enum QUERY_USER_NOTIFICATION_STATE
    { NotPresent = 1, Busy = 2, RunningD3DFullScreen = 3, PresentationMode = 4, AcceptsNotifications = 5, QuietTime = 6, App = 7 }

    [LibraryImport("shell32.dll")]
    internal static partial int SHQueryUserNotificationState(out QUERY_USER_NOTIFICATION_STATE state);

    internal static bool IsBorderlessFullscreen(nint hwnd)
    {
        if (!GetWindowRect(hwnd, out RECT w)) return false;
        nint mon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);   // see "Monitor for a window"
        var mi = new MONITORINFOEXW { cbSize = (uint)Marshal.SizeOf<MONITORINFOEXW>() };
        return GetMonitorInfo(mon, ref mi)
            && w.Left <= mi.rcMonitor.Left && w.Top <= mi.rcMonitor.Top
            && w.Right >= mi.rcMonitor.Right && w.Bottom >= mi.rcMonitor.Bottom;
    }
}

// bool quiet = Native.SHQueryUserNotificationState(out var s) == 0 && s is not Native.QUERY_USER_NOTIFICATION_STATE.AcceptsNotifications;
```
- Borderless-windowed games report `AcceptsNotifications`; combine with the rectangle check on the foreground window.
- Exclude the desktop (`Progman`/`WorkerW` classes), which also covers the monitor.

### Watch process starts with WMI
Use when you want "game launched" events and can accept a second or two of delay.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Management;   // package: System.Management (Windows only)

public sealed class ProcessStartWatcher : IDisposable
{
    private readonly ManagementEventWatcher _watcher;
    public event Action<string, uint>? Started;   // name, pid

    public ProcessStartWatcher(bool isAdmin)
    {
        // Admin: instant trace events. Non-admin: poll WMI every 2 s for new Win32_Process instances.
        string wql = isAdmin
            ? "SELECT ProcessName, ProcessID FROM Win32_ProcessStartTrace"
            : "SELECT * FROM __InstanceCreationEvent WITHIN 2 WHERE TargetInstance ISA 'Win32_Process'";
        _watcher = new ManagementEventWatcher(new WqlEventQuery(wql));
        _watcher.EventArrived += (_, e) =>
        {
            ManagementBaseObject ev = e.NewEvent;
            if (isAdmin) Started?.Invoke((string)ev["ProcessName"], (uint)ev["ProcessID"]);
            else if (ev["TargetInstance"] is ManagementBaseObject p) Started?.Invoke((string)p["Name"], (uint)p["ProcessId"]);
        };
        _watcher.Start();
    }

    public void Dispose() { _watcher.Stop(); _watcher.Dispose(); }
}
```
- `Win32_ProcessStartTrace` needs admin. The `WITHIN 2` query works for normal users but costs some CPU in the WMI service; don't go below 1 s.
- `WITHIN 2` is polling, so a process that starts and exits between polls is missed: in testing a sub-second `whoami.exe` was missed and a 5 s `ping.exe` was caught with the right PID.
- Events arrive on a WMI thread; marshal to the UI thread. For most utilities [[#Foreground change events]] is cheaper and enough.

### Process events with ETW
Use when an elevated helper or service needs instant, complete process start/stop data.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Diagnostics.Tracing.Parsers;      // package: Microsoft.Diagnostics.Tracing.TraceEvent
using Microsoft.Diagnostics.Tracing.Session;

using var session = new TraceEventSession("YourApp-ProcessWatch");   // requires admin
session.EnableKernelProvider(KernelTraceEventParser.Keywords.Process);
session.Source.Kernel.ProcessStart += d => Console.WriteLine($"start {d.ProcessID} {d.ImageFileName}");
session.Source.Kernel.ProcessStop  += d => Console.WriteLine($"stop  {d.ProcessID} exit {d.ExitStatus}");
Console.CancelKeyPress += (_, _) => session.Dispose();
session.Source.Process();   // blocks; run on a dedicated thread
```
- Admin only, and a named session survives a crash. Reuse the same name so a restart replaces the stale session.
- TraceEvent is large (~10 MB with native bits). Put it in an elevated helper process, not the UI app ([[IPC and Background Workers]]). Compiles against TraceEvent 4.0.2 (and 3.2.8); not run, as it needs admin.

### Watch one process exit
Use when restoring display settings or a power plan after a game closes.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Diagnostics;

public static async Task WaitForExitThenAsync(int pid, Func<Task> restore, CancellationToken ct)
{
    try
    {
        using Process p = Process.GetProcessById(pid);
        await p.WaitForExitAsync(ct);
    }
    catch (ArgumentException) { /* already gone */ }
    catch (System.ComponentModel.Win32Exception) { /* access denied: fall back to polling */ 
        while (!ct.IsCancellationRequested && Process.GetProcesses().Any(x => x.Id == pid))
            await Task.Delay(2000, ct);
    }
    await restore();
}
```
- Waiting needs `SYNCHRONIZE` access; some protected or elevated processes refuse it, hence the polling fallback.
- Always also restore on your own app's exit and on next start ("crash-safe revert"), as in [[Windows Display Settings Cookbook]].

### User idle time
Use when dimming, locking an app after inactivity, or pausing polling while the user is away.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

internal static partial class Native
{
    [StructLayout(LayoutKind.Sequential)]
    private struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool GetLastInputInfo(ref LASTINPUTINFO info);

    internal static TimeSpan IdleTime()
    {
        var lii = new LASTINPUTINFO { cbSize = (uint)Marshal.SizeOf<LASTINPUTINFO>() };
        if (!GetLastInputInfo(ref lii)) return TimeSpan.Zero;
        uint now = unchecked((uint)Environment.TickCount);
        return TimeSpan.FromMilliseconds(unchecked(now - lii.dwTime));   // wrap-safe 32-bit subtraction
    }
}
```
- Counts input in the current session only, and games using raw input or a controller may not update it. Don't auto-lock during a game based on this alone.

## Input

### Global hotkey with RegisterHotKey
Use when the app needs system-wide shortcuts (start a focus timer, open clipboard history) in WPF.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;
using System.Windows.Interop;

internal static partial class Native
{
    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool RegisterHotKey(nint hWnd, int id, uint modifiers, uint vk);

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool UnregisterHotKey(nint hWnd, int id);

    internal const uint MOD_ALT = 0x1, MOD_CONTROL = 0x2, MOD_SHIFT = 0x4, MOD_WIN = 0x8, MOD_NOREPEAT = 0x4000;
    internal const int WM_HOTKEY = 0x0312;
}

public sealed class HotkeyManager : IDisposable
{
    private readonly HwndSource _sink;            // message-only window, never shown
    private readonly Dictionary<int, Action> _actions = [];
    private int _nextId = 1;

    public HotkeyManager()
    {
        _sink = new HwndSource(new HwndSourceParameters("YourApp.HotkeySink")
        { ParentWindow = new nint(-3) /* HWND_MESSAGE */, Width = 0, Height = 0, WindowStyle = 0 });
        _sink.AddHook(WndProc);
    }

    public nint Handle => _sink.Handle;   // reuse this window for other messages too

    /// <returns>false if another app already owns the combination.</returns>
    public bool TryRegister(uint modifiers, System.Windows.Input.Key key, Action action)
    {
        int id = _nextId++;
        uint vk = (uint)System.Windows.Input.KeyInterop.VirtualKeyFromKey(key);
        if (!Native.RegisterHotKey(_sink.Handle, id, modifiers | Native.MOD_NOREPEAT, vk)) return false;
        _actions[id] = action;
        return true;
    }

    private nint WndProc(nint hwnd, int msg, nint wParam, nint lParam, ref bool handled)
    {
        if (msg == Native.WM_HOTKEY && _actions.TryGetValue((int)wParam, out Action? a)) { a(); handled = true; }
        return 0;
    }

    public void Dispose()
    {
        foreach (int id in _actions.Keys) Native.UnregisterHotKey(_sink.Handle, id);
        _sink.Dispose();
    }
}

// var hk = new HotkeyManager();
// if (!hk.TryRegister(Native.MOD_CONTROL | Native.MOD_ALT, Key.V, ShowClipboardHistory)) ShowConflict("Ctrl+Alt+V");
```
- Registration fails (`ERROR_HOTKEY_ALREADY_REGISTERED`, 1409) if another app has the combo. Show the conflict and let the user rebind; never fail silently.
- Hotkeys don't fire while an elevated window has focus and your app isn't elevated (UIPI). Win+key combos are mostly reserved by Windows.
- Create it on the UI thread. Deeper design: [[Tray Startup Single Instance and Hotkeys]], [[Hotkeys, Audio, Input and RGB]].

### Low-level keyboard hook (read the warning)
Use when you truly need key-up events, single-key hotkeys or remapping; prefer `RegisterHotKey` for everything else.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;

internal static unsafe partial class Native
{
    internal const int WH_KEYBOARD_LL = 13, WM_KEYDOWN = 0x0100, WM_SYSKEYDOWN = 0x0104;

    [StructLayout(LayoutKind.Sequential)]
    internal struct KBDLLHOOKSTRUCT { public uint vkCode, scanCode, flags, time; public nuint dwExtraInfo; }

    [LibraryImport("user32.dll", EntryPoint = "SetWindowsHookExW", SetLastError = true)]
    internal static partial nint SetWindowsHookEx(int idHook, delegate* unmanaged<int, nint, nint, nint> proc, nint hMod, uint threadId);

    [LibraryImport("user32.dll")]
    internal static partial nint CallNextHookEx(nint hhk, int code, nint wParam, nint lParam);

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool UnhookWindowsHookEx(nint hhk);

    [LibraryImport("kernel32.dll", EntryPoint = "GetModuleHandleW", StringMarshalling = StringMarshalling.Utf16)]
    internal static partial nint GetModuleHandle(string? name);
}

public static unsafe class KeyboardHook
{
    private static nint _hook;
    public static event Action<uint>? KeyDown;   // keep handlers FAST: post work elsewhere

    public static void Install() =>
        _hook = Native.SetWindowsHookEx(Native.WH_KEYBOARD_LL, &Proc, Native.GetModuleHandle(null), 0);

    public static void Uninstall() { if (_hook != 0) Native.UnhookWindowsHookEx(_hook); _hook = 0; }

    [UnmanagedCallersOnly]
    private static nint Proc(int code, nint wParam, nint lParam)
    {
        if (code >= 0 && (wParam == Native.WM_KEYDOWN || wParam == Native.WM_SYSKEYDOWN))
        {
            var k = (Native.KBDLLHOOKSTRUCT*)lParam;
            try { KeyDown?.Invoke(k->vkCode); } catch { }
        }
        return Native.CallNextHookEx(_hook, code, wParam, lParam);
    }
}
```
- **Warning:** every keystroke on the PC passes through your process. If the callback is slow (over the `LowLevelHooksTimeout`, around 1 s on recent Windows), Windows silently removes the hook. Antivirus treats LL keyboard hooks as keylogger behaviour; some anti-cheat systems flag them. Apps that handle secrets should never install one.
- Needs a message loop on the installing thread. Never do I/O or `Dispatcher.Invoke` (blocking) inside the callback; use `BeginInvoke` or a channel.

## Displays

### Enumerate monitors and work areas
Use when placing windows, flyouts or overlays on a specific monitor.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
public unsafe struct MONITORINFOEXW
{
    public uint cbSize;
    public RECT rcMonitor;      // full monitor, virtual-screen pixels
    public RECT rcWork;         // minus taskbar and app bars
    public uint dwFlags;        // 1 = MONITORINFOF_PRIMARY
    public fixed char szDevice[32];   // e.g. \\.\DISPLAY1
    public string DeviceName { get { fixed (char* p = szDevice) return new string(p); } }
}

internal static unsafe partial class Native
{
    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool EnumDisplayMonitors(nint hdc, nint clip, delegate* unmanaged<nint, nint, RECT*, nint, int> cb, nint data);

    [LibraryImport("user32.dll", EntryPoint = "GetMonitorInfoW")]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool GetMonitorInfo(nint hMonitor, ref MONITORINFOEXW info);

    [UnmanagedCallersOnly]
    private static int OnMonitor(nint hMon, nint hdc, RECT* rect, nint state)
    {
        ((List<nint>)GCHandle.FromIntPtr(state).Target!).Add(hMon);
        return 1;
    }

    internal static List<(nint Handle, MONITORINFOEXW Info)> Monitors()
    {
        var handles = new List<nint>();
        GCHandle gc = GCHandle.Alloc(handles);
        try { EnumDisplayMonitors(0, 0, &OnMonitor, GCHandle.ToIntPtr(gc)); } finally { gc.Free(); }

        var result = new List<(nint, MONITORINFOEXW)>();
        foreach (nint h in handles)
        {
            var mi = new MONITORINFOEXW { cbSize = (uint)sizeof(MONITORINFOEXW) };
            if (GetMonitorInfo(h, ref mi)) result.Add((h, mi));
        }
        return result;
    }
}
```
- Coordinates are physical pixels only if your process is per-monitor DPI aware ([[#Per-monitor DPI awareness manifest]]); otherwise Windows scales them.
- Monitor handles change when displays are plugged or unplugged; re-enumerate on `WM_DISPLAYCHANGE` / `SystemEvents.DisplaySettingsChanged`.

### Monitor for a window
Use when you need "the monitor this window is on".

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
internal static partial class Native
{
    internal const uint MONITOR_DEFAULTTONULL = 0, MONITOR_DEFAULTTOPRIMARY = 1, MONITOR_DEFAULTTONEAREST = 2;

    [LibraryImport("user32.dll")]
    internal static partial nint MonitorFromWindow(nint hwnd, uint flags);

    [LibraryImport("user32.dll")]
    internal static partial nint MonitorFromPoint(POINT pt, uint flags);
}
// nint mon = Native.MonitorFromWindow(Native.GetForegroundWindow(), Native.MONITOR_DEFAULTTONEAREST);
```
- Use `MonitorFromPoint` with the cursor position (`GetCursorPos`) for tray flyouts, since the tray window may span monitors.

### Enumerate display adapters and monitors
Use when listing GPUs and which monitor hangs off which output.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
public unsafe struct DISPLAY_DEVICEW
{
    public uint cb;
    public fixed char DeviceName[32];
    public fixed char DeviceString[128];
    public uint StateFlags;           // 0x1 attached to desktop, 0x4 primary
    public fixed char DeviceID[128];
    public fixed char DeviceKey[128];
    public string Name   { get { fixed (char* p = DeviceName) return new string(p); } }
    public string String { get { fixed (char* p = DeviceString) return new string(p); } }
    public string Id     { get { fixed (char* p = DeviceID) return new string(p); } }
}

internal static unsafe partial class Native
{
    internal const uint DISPLAY_DEVICE_ATTACHED_TO_DESKTOP = 0x1, DISPLAY_DEVICE_PRIMARY_DEVICE = 0x4;
    internal const uint EDD_GET_DEVICE_INTERFACE_NAME = 0x1;

    [LibraryImport("user32.dll", EntryPoint = "EnumDisplayDevicesW", StringMarshalling = StringMarshalling.Utf16)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool EnumDisplayDevices(string? device, uint index, ref DISPLAY_DEVICEW dd, uint flags);

    internal static IEnumerable<(DISPLAY_DEVICEW Adapter, List<DISPLAY_DEVICEW> Monitors)> DisplayDevices()
    {
        for (uint i = 0; ; i++)
        {
            var adapter = new DISPLAY_DEVICEW { cb = (uint)Marshal.SizeOf<DISPLAY_DEVICEW>() };   // not sizeof: iterators are a safe context
            if (!EnumDisplayDevices(null, i, ref adapter, 0)) yield break;
            var monitors = new List<DISPLAY_DEVICEW>();
            for (uint j = 0; ; j++)
            {
                var mon = new DISPLAY_DEVICEW { cb = (uint)Marshal.SizeOf<DISPLAY_DEVICEW>() };
                if (!EnumDisplayDevices(adapter.Name, j, ref mon, EDD_GET_DEVICE_INTERFACE_NAME)) break;
                monitors.Add(mon);
            }
            yield return (adapter, monitors);
        }
    }
}
```
- Adapter `DeviceString` is the GPU name ("NVIDIA GeForce RTX 4070"); the monitor `DeviceString` is usually just "Generic PnP Monitor". Get real names from [[#Monitor friendly names with QueryDisplayConfig]].
- With `EDD_GET_DEVICE_INTERFACE_NAME`, the monitor `DeviceID` is a device path that stays stable across reboots; good for saved settings.

### List display modes
Use when showing supported resolutions and refresh rates for a monitor.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
public unsafe struct DEVMODEW            // display variant, 220 bytes
{
    public fixed char dmDeviceName[32];
    public ushort dmSpecVersion, dmDriverVersion, dmSize, dmDriverExtra;
    public uint dmFields;
    public POINT dmPosition;             // union start (display fields)
    public uint dmDisplayOrientation, dmDisplayFixedOutput;
    public short dmColor, dmDuplex, dmYResolution, dmTTOption, dmCollate;
    public fixed char dmFormName[32];
    public ushort dmLogPixels;
    public uint dmBitsPerPel, dmPelsWidth, dmPelsHeight, dmDisplayFlags, dmDisplayFrequency;
    public uint dmICMMethod, dmICMIntent, dmMediaType, dmDitherType, dmReserved1, dmReserved2, dmPanningWidth, dmPanningHeight;
}

internal static partial class Native
{
    internal const int ENUM_CURRENT_SETTINGS = -1;

    [LibraryImport("user32.dll", EntryPoint = "EnumDisplaySettingsW", StringMarshalling = StringMarshalling.Utf16)]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool EnumDisplaySettings(string? deviceName, int modeNum, ref DEVMODEW mode);

    internal static unsafe IEnumerable<(uint W, uint H, uint Hz, uint Bpp)> Modes(string deviceName)
    {
        var seen = new HashSet<(uint, uint, uint, uint)>();
        for (int i = 0; ; i++)
        {
            var dm = new DEVMODEW { dmSize = (ushort)Marshal.SizeOf<DEVMODEW>() };   // not sizeof: iterators are a safe context
            if (!EnumDisplaySettings(deviceName, i, ref dm)) yield break;
            var key = (dm.dmPelsWidth, dm.dmPelsHeight, dm.dmDisplayFrequency, dm.dmBitsPerPel);
            if (seen.Add(key)) yield return key;
        }
    }
}
// var current = new DEVMODEW { dmSize = (ushort)sizeof(DEVMODEW) };
// Native.EnumDisplaySettings(@"\\.\DISPLAY1", Native.ENUM_CURRENT_SETTINGS, ref current);
```
- Set `dmSize` or the call fails. `dmDisplayFrequency` is an integer (a 59.94 Hz mode shows as 59 or 60); exact rates need CCD.
- Changing modes (`ChangeDisplaySettingsEx`, `CDS_TEST`, safe revert) is in [[Windows Display Settings Cookbook]]; don't duplicate it here.

### Monitor friendly names with QueryDisplayConfig
Use when you need the real monitor name ("DELL S2721DGF") and a stable target ID.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)] public struct LUID { public uint LowPart; public int HighPart; }

[StructLayout(LayoutKind.Sequential)]
public struct DISPLAYCONFIG_PATH_SOURCE_INFO { public LUID adapterId; public uint id, modeInfoIdx, statusFlags; }   // 20 bytes

[StructLayout(LayoutKind.Sequential)]
public struct DISPLAYCONFIG_PATH_TARGET_INFO                                                                          // 48 bytes
{
    public LUID adapterId; public uint id, modeInfoIdx, outputTechnology, rotation, scaling;
    public uint refreshNumerator, refreshDenominator;   // DISPLAYCONFIG_RATIONAL
    public uint scanLineOrdering; public int targetAvailable; public uint statusFlags;
}

[StructLayout(LayoutKind.Sequential)]
public struct DISPLAYCONFIG_PATH_INFO { public DISPLAYCONFIG_PATH_SOURCE_INFO sourceInfo; public DISPLAYCONFIG_PATH_TARGET_INFO targetInfo; public uint flags; } // 72

[StructLayout(LayoutKind.Sequential, Size = 64)]
public struct DISPLAYCONFIG_MODE_INFO { public uint infoType, id; public LUID adapterId; /* 48-byte union not needed here */ }

[StructLayout(LayoutKind.Sequential)]
public struct DISPLAYCONFIG_DEVICE_INFO_HEADER { public uint type, size; public LUID adapterId; public uint id; }

[StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
public unsafe struct DISPLAYCONFIG_TARGET_DEVICE_NAME                                                                 // 420 bytes
{
    public DISPLAYCONFIG_DEVICE_INFO_HEADER header;
    public uint flags, outputTechnology;
    public ushort edidManufactureId, edidProductCodeId;
    public uint connectorInstance;
    public fixed char monitorFriendlyDeviceName[64];
    public fixed char monitorDevicePath[128];
}

internal static unsafe partial class Native
{
    internal const uint QDC_ONLY_ACTIVE_PATHS = 0x2;
    internal const uint DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME = 2;
    private const int ERROR_SUCCESS = 0, ERROR_INSUFFICIENT_BUFFER = 122;

    [LibraryImport("user32.dll")] private static partial int GetDisplayConfigBufferSizes(uint flags, out uint numPaths, out uint numModes);
    [LibraryImport("user32.dll")] private static partial int QueryDisplayConfig(uint flags, ref uint numPaths, DISPLAYCONFIG_PATH_INFO* paths,
                                                                              ref uint numModes, DISPLAYCONFIG_MODE_INFO* modes, nint topology);
    [LibraryImport("user32.dll")] private static partial int DisplayConfigGetDeviceInfo(ref DISPLAYCONFIG_TARGET_DEVICE_NAME request);

    internal static List<(string FriendlyName, string DevicePath, double RefreshHz)> ActiveMonitorNames()
    {
        int rc; DISPLAYCONFIG_PATH_INFO[] paths; uint np, nm;
        do
        {
            rc = GetDisplayConfigBufferSizes(QDC_ONLY_ACTIVE_PATHS, out np, out nm);
            if (rc != ERROR_SUCCESS) throw new System.ComponentModel.Win32Exception(rc);
            paths = new DISPLAYCONFIG_PATH_INFO[np];
            var modes = new DISPLAYCONFIG_MODE_INFO[nm];
            fixed (DISPLAYCONFIG_PATH_INFO* pp = paths) fixed (DISPLAYCONFIG_MODE_INFO* pm = modes)
                rc = QueryDisplayConfig(QDC_ONLY_ACTIVE_PATHS, ref np, pp, ref nm, pm, 0);
        } while (rc == ERROR_INSUFFICIENT_BUFFER);   // topology changed between the two calls
        if (rc != ERROR_SUCCESS) throw new System.ComponentModel.Win32Exception(rc);

        var result = new List<(string, string, double)>();
        foreach (DISPLAYCONFIG_PATH_INFO path in paths.AsSpan(0, (int)np))
        {
            var name = new DISPLAYCONFIG_TARGET_DEVICE_NAME();
            name.header.type = DISPLAYCONFIG_DEVICE_INFO_GET_TARGET_NAME;
            name.header.size = (uint)sizeof(DISPLAYCONFIG_TARGET_DEVICE_NAME);
            name.header.adapterId = path.targetInfo.adapterId;
            name.header.id = path.targetInfo.id;
            if (DisplayConfigGetDeviceInfo(ref name) != ERROR_SUCCESS) continue;
            var t = path.targetInfo;
            double hz = t.refreshDenominator == 0 ? 0 : (double)t.refreshNumerator / t.refreshDenominator;
            result.Add((new string(name.monitorFriendlyDeviceName), new string(name.monitorDevicePath), hz));
        }
        return result;
    }
}
```
- The struct sizes in the comments must match exactly (72, 64, 420); add a startup `Debug.Assert(sizeof(...) == 72)` style check.
- Internal laptop panels often return an empty friendly name; fall back to "Built-in display" when `outputTechnology` is internal (`0x80000000`).
- For switching modes, HDR and full mode structs see [[Windows Display Settings Cookbook]] and [[HDR, Monitors and Multi-Monitor]].

### Read, set and restore a gamma ramp
Use when doing a software brightness/contrast/gamma tweak where vendor APIs aren't available.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;

internal static unsafe partial class Native
{
    [LibraryImport("gdi32.dll", EntryPoint = "CreateDCW", StringMarshalling = StringMarshalling.Utf16, SetLastError = true)]
    internal static partial nint CreateDC(string driver, string? device, string? port, nint devMode);

    [LibraryImport("gdi32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool DeleteDC(nint hdc);

    [LibraryImport("gdi32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool GetDeviceGammaRamp(nint hdc, ushort* ramp);   // 3 x 256 WORDs: R, G, B

    [LibraryImport("gdi32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    internal static partial bool SetDeviceGammaRamp(nint hdc, ushort* ramp);
}

public static unsafe class GammaRamp
{
    public static ushort[] Read(string deviceName)        // @"\\.\DISPLAY1"
    {
        nint dc = Native.CreateDC(deviceName, null, null, 0);
        if (dc == 0) throw Native.LastError("CreateDC");
        try
        {
            var ramp = new ushort[768];
            fixed (ushort* p = ramp) if (!Native.GetDeviceGammaRamp(dc, p)) throw new InvalidOperationException("GetDeviceGammaRamp failed");
            return ramp;
        }
        finally { Native.DeleteDC(dc); }
    }

    public static bool Apply(string deviceName, double gamma, double brightness = 1.0)
    {
        var ramp = new ushort[768];
        for (int i = 0; i < 256; i++)
        {
            double v = Math.Pow(i / 255.0, 1.0 / gamma) * brightness;
            ushort w = (ushort)Math.Clamp(v * 65535.0, 0, 65535);
            ramp[i] = ramp[256 + i] = ramp[512 + i] = w;
        }
        return Write(deviceName, ramp);
    }

    public static bool Write(string deviceName, ushort[] ramp)
    {
        nint dc = Native.CreateDC(deviceName, null, null, 0);
        if (dc == 0) return false;
        try { fixed (ushort* p = ramp) return Native.SetDeviceGammaRamp(dc, p); }
        finally { Native.DeleteDC(dc); }
    }
}
// Startup: var original = GammaRamp.Read(dev); save to disk. Exit/crash recovery: GammaRamp.Write(dev, original).
```
- Windows rejects ramps that stray too far from identity (the call returns `false`); keep gamma roughly 0.5–2.0. Don't tell users to edit the `GdiIcmGammaRange` registry value.
- Gamma ramps don't apply (or behave oddly) with HDR on, Night light, and some vendor colour settings; they're also reset by driver updates and display changes. Save the original and re-apply on `DisplaySettingsChanged`. Context: [[Display Colour and Vibrance APIs]].

### Per-monitor DPI awareness manifest
Use in every desktop app so coordinates and rendering are sharp across mixed-DPI monitors.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```xml
<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <assemblyIdentity version="1.0.0.0" name="YourCompany.YourApp" />
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2, PerMonitor</dpiAwareness>
      <longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware>
    </windowsSettings>
  </application>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}" /> <!-- Windows 10 and 11 -->
    </application>
  </compatibility>
</assembly>
```
- WPF on .NET is per-monitor aware with this manifest; WinUI 3 is per-monitor V2 by default. WinForms uses `<ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>` in the csproj instead.
- Set awareness in the manifest, not with `SetProcessDpiAwarenessContext` at runtime; once any window exists the call fails.

### Read DPI for a window or monitor
Use when converting between physical pixels (Win32) and DIPs (WPF/WinUI).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
internal static partial class Native
{
    [LibraryImport("user32.dll")] internal static partial uint GetDpiForWindow(nint hwnd);

    internal const int MDT_EFFECTIVE_DPI = 0;
    [LibraryImport("shcore.dll")] internal static partial int GetDpiForMonitor(nint hmonitor, int dpiType, out uint dpiX, out uint dpiY);

    internal static double ScaleForWindow(nint hwnd) => GetDpiForWindow(hwnd) / 96.0;   // 1.25 = 125%
}
// WPF: DpiScale s = VisualTreeHelper.GetDpi(window); double physicalX = dipX * s.DpiScaleX;
```
- `GetDpiForWindow` returns 96 for DPI-unaware windows regardless of the monitor. Your own windows must be aware for this to be meaningful.
- In WPF handle `Window.DpiChanged` to re-layout per-monitor content.

## Power and session

### Get and set the power plan
Use when a gaming utility switches to High performance during a game and back afterwards.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;

internal static partial class Native
{
    [LibraryImport("powrprof.dll")] internal static partial uint PowerGetActiveScheme(nint userRootPowerKey, out nint activePolicyGuid);
    [LibraryImport("powrprof.dll")] internal static partial uint PowerSetActiveScheme(nint userRootPowerKey, in Guid schemeGuid);
    [LibraryImport("kernel32.dll")] internal static partial nint LocalFree(nint mem);

    internal static Guid GetActivePowerPlan()
    {
        uint rc = PowerGetActiveScheme(0, out nint p);
        if (rc != 0) throw new System.ComponentModel.Win32Exception((int)rc);
        try { return Marshal.PtrToStructure<Guid>(p); }
        finally { LocalFree(p); }
    }
}

public static class PowerPlans
{
    public static readonly Guid PowerSaver      = new("a1841308-3541-4fab-bc81-f71556f20b4a");
    public static readonly Guid Balanced        = new("381b4222-f694-41f0-9685-ff5bb260df2e");
    public static readonly Guid HighPerformance = new("8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c");
}
// var before = Native.GetActivePowerPlan(); Native.PowerSetActiveScheme(0, PowerPlans.HighPerformance); ... restore `before`.
```
- Many laptops and Windows 11 Modern Standby PCs only expose Balanced; setting a missing plan returns an error. List plans first (`powercfg /list` via [[Cookbook - CSharp Everyday Tasks]] process recipe).
- The Windows 11 Settings "Power mode" slider is a separate overlay on top of the plan, not covered here. Benefit is often small: [[Performance Tweaks - Real vs Placebo]].

### Keep the PC awake
Use when a long export, download or presentation must not let the PC sleep.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
internal static partial class Native
{
    [Flags] internal enum EXECUTION_STATE : uint
    { ES_SYSTEM_REQUIRED = 0x1, ES_DISPLAY_REQUIRED = 0x2, ES_AWAYMODE_REQUIRED = 0x40, ES_CONTINUOUS = 0x80000000 }

    [LibraryImport("kernel32.dll")] internal static partial EXECUTION_STATE SetThreadExecutionState(EXECUTION_STATE flags);
}

public sealed class StayAwake : IDisposable
{
    public StayAwake(bool keepDisplayOn) =>
        Native.SetThreadExecutionState(Native.EXECUTION_STATE.ES_CONTINUOUS | Native.EXECUTION_STATE.ES_SYSTEM_REQUIRED
            | (keepDisplayOn ? Native.EXECUTION_STATE.ES_DISPLAY_REQUIRED : 0));
    public void Dispose() => Native.SetThreadExecutionState(Native.EXECUTION_STATE.ES_CONTINUOUS);
}
```
- The state is per **thread**. Create and dispose it on the same long-lived thread (the UI thread), not inside `Task.Run`.
- It doesn't stop the user choosing Sleep or closing the lid.

### Session lock and unlock (managed)
Use when an app that holds secrets (a password vault, a 2FA authenticator, an encrypted notes app) should lock when Windows locks.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Win32;   // Microsoft.Win32.SystemEvents (included with the Windows Desktop SDK)

SystemEvents.SessionSwitch += OnSessionSwitch;
SystemEvents.PowerModeChanged += (_, e) => { if (e.Mode == PowerModes.Suspend) vault.Lock(); };

void OnSessionSwitch(object? sender, SessionSwitchEventArgs e)
{
    switch (e.Reason)
    {
        case SessionSwitchReason.SessionLock:
        case SessionSwitchReason.ConsoleDisconnect:
        case SessionSwitchReason.RemoteDisconnect:
            vault.Lock(); break;
        case SessionSwitchReason.SessionUnlock:
            ui.ShowUnlockPrompt(); break;
    }
}
// On exit: SystemEvents.SessionSwitch -= OnSessionSwitch;  (static event: unsubscribe or leak)
```
- `SystemEvents` needs a message pump; WPF and WinForms provide one. In a console app it creates a hidden thread, which works but is easy to misuse.
- Handlers run on the `SystemEvents` thread; marshal UI work through the Dispatcher. Policy: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

### Session lock and unlock with WTS
Use when you already have a message window (the hotkey sink) and want the raw messages.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
internal static partial class Native
{
    internal const int WM_WTSSESSION_CHANGE = 0x02B1, WTS_SESSION_LOCK = 0x7, WTS_SESSION_UNLOCK = 0x8;
    internal const uint NOTIFY_FOR_THIS_SESSION = 0;

    [LibraryImport("wtsapi32.dll", SetLastError = true)]
    [return: MarshalAs(System.Runtime.InteropServices.UnmanagedType.Bool)]
    internal static partial bool WTSRegisterSessionNotification(nint hwnd, uint flags);

    [LibraryImport("wtsapi32.dll")]
    [return: MarshalAs(System.Runtime.InteropServices.UnmanagedType.Bool)]
    internal static partial bool WTSUnRegisterSessionNotification(nint hwnd);
}

// After creating HotkeyManager: Native.WTSRegisterSessionNotification(hotkeys.Handle, Native.NOTIFY_FOR_THIS_SESSION);
// In the WndProc hook:
// if (msg == Native.WM_WTSSESSION_CHANGE && (int)wParam == Native.WTS_SESSION_LOCK) vault.Lock();
```
- Message-only windows (`HWND_MESSAGE`) don't receive broadcast messages like `WM_POWERBROADCAST` or `WM_DISPLAYCHANGE`, but they do receive messages you register for directly (WTS, power-setting). Use a hidden top-level window if you need broadcasts. **Unverified** for every message type; test on your target build.
- Call `WTSUnRegisterSessionNotification` before the window is destroyed.

### Sleep, resume and display on-off
Use when re-applying display settings after resume or pausing work while the screen is off.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
internal static partial class Native
{
    internal const int WM_POWERBROADCAST = 0x0218;
    internal const int PBT_APMSUSPEND = 0x4, PBT_APMRESUMEAUTOMATIC = 0x12, PBT_POWERSETTINGCHANGE = 0x8013;
    internal static readonly Guid GUID_CONSOLE_DISPLAY_STATE = new("6fe69556-704a-47a0-8f24-c28d936fda47");  // 0 off, 1 on, 2 dimmed

    [LibraryImport("user32.dll", SetLastError = true)]
    internal static partial nint RegisterPowerSettingNotification(nint hRecipient, in Guid powerSettingGuid, uint flags);  // flags 0 = window handle

    [LibraryImport("user32.dll")]
    [return: MarshalAs(System.Runtime.InteropServices.UnmanagedType.Bool)]
    internal static partial bool UnregisterPowerSettingNotification(nint handle);

    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
    internal struct POWERBROADCAST_SETTING { public Guid PowerSetting; public uint DataLength; public uint Data; }  // Data: first DWORD
}

// In WndProc (top-level hidden window):
// if (msg == Native.WM_POWERBROADCAST && (int)wParam == Native.PBT_POWERSETTINGCHANGE)
// {
//     var s = Marshal.PtrToStructure<Native.POWERBROADCAST_SETTING>(lParam);
//     if (s.PowerSetting == Native.GUID_CONSOLE_DISPLAY_STATE) displayOn = s.Data != 0;
// }
// if (msg == Native.WM_POWERBROADCAST && (int)wParam == Native.PBT_APMRESUMEAUTOMATIC) ReapplyProfiles();
```
- `SystemEvents.PowerModeChanged` (Resume/Suspend) is the managed alternative; use it unless you need display state.
- After resume, drivers may need a second or two; delay re-applying gamma or other display tweaks by ~2 s and retry once.

## Clipboard

### Write clipboard text excluded from history
Use when an app copies a secret (a password, a 2FA code, a recovery key): keep it out of Win+V history and cloud sync.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;

internal static partial class Native
{
    internal const uint CF_UNICODETEXT = 13, GMEM_MOVEABLE = 0x0002;

    [LibraryImport("user32.dll", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool OpenClipboard(nint owner);
    [LibraryImport("user32.dll", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool CloseClipboard();
    [LibraryImport("user32.dll", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool EmptyClipboard();
    [LibraryImport("user32.dll", SetLastError = true)] internal static partial nint SetClipboardData(uint format, nint hMem);
    [LibraryImport("user32.dll", SetLastError = true)] internal static partial nint GetClipboardData(uint format);
    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool IsClipboardFormatAvailable(uint format);
    [LibraryImport("user32.dll")] internal static partial uint GetClipboardSequenceNumber();
    [LibraryImport("user32.dll", EntryPoint = "RegisterClipboardFormatW", StringMarshalling = StringMarshalling.Utf16, SetLastError = true)]
    internal static partial uint RegisterClipboardFormat(string name);

    [LibraryImport("kernel32.dll", SetLastError = true)] internal static partial nint GlobalAlloc(uint flags, nuint bytes);
    [LibraryImport("kernel32.dll", SetLastError = true)] internal static partial nint GlobalLock(nint hMem);
    [LibraryImport("kernel32.dll", SetLastError = true)] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool GlobalUnlock(nint hMem);
    [LibraryImport("kernel32.dll", SetLastError = true)] internal static partial nint GlobalFree(nint hMem);
    [LibraryImport("kernel32.dll")] internal static partial nuint GlobalSize(nint hMem);
}

public static unsafe class SecureClipboard
{
    private static readonly uint ExcludeAll  = Native.RegisterClipboardFormat("ExcludeClipboardContentFromMonitorProcessing");
    private static readonly uint NoHistory   = Native.RegisterClipboardFormat("CanIncludeInClipboardHistory");
    private static readonly uint NoCloud     = Native.RegisterClipboardFormat("CanUploadToCloudClipboard");

    /// <returns>The clipboard sequence number after writing, for safe clearing later.</returns>
    public static uint SetSecretText(nint ownerHwnd, ReadOnlySpan<char> secret)
    {
        if (!OpenWithRetry(ownerHwnd)) throw Native.LastError("OpenClipboard");
        try
        {
            Native.EmptyClipboard();
            SetBytes(Native.CF_UNICODETEXT, MemoryMarshal.AsBytes(secret), addNullChar: true);
            SetBytes(ExcludeAll, [0, 0, 0, 0], addNullChar: false);                   // any data works
            SetBytes(NoHistory, BitConverter.GetBytes(0u), addNullChar: false);       // DWORD 0
            SetBytes(NoCloud, BitConverter.GetBytes(0u), addNullChar: false);         // DWORD 0
        }
        finally { Native.CloseClipboard(); }
        return Native.GetClipboardSequenceNumber();
    }

    private static void SetBytes(uint format, ReadOnlySpan<byte> data, bool addNullChar)
    {
        nuint size = (nuint)(data.Length + (addNullChar ? 2 : 0));
        nint h = Native.GlobalAlloc(Native.GMEM_MOVEABLE, size);
        if (h == 0) throw Native.LastError("GlobalAlloc");
        byte* p = (byte*)Native.GlobalLock(h);
        data.CopyTo(new Span<byte>(p, data.Length));
        if (addNullChar) { p[data.Length] = 0; p[data.Length + 1] = 0; }
        Native.GlobalUnlock(h);
        if (Native.SetClipboardData(format, h) == 0) { Native.GlobalFree(h); throw Native.LastError("SetClipboardData"); }
        // success: the system owns h now; never free it
    }

    internal static bool OpenWithRetry(nint owner)
    {
        for (int i = 0; i < 10; i++) { if (Native.OpenClipboard(owner)) return true; Thread.Sleep(20); }
        return false;   // another app (clipboard manager, RDP) is holding it
    }
}
```
- These three registered formats are documented by Microsoft; well-behaved clipboard managers honour `ExcludeClipboardContentFromMonitorProcessing`, but **any app can still read the clipboard while the secret is on it**. Keep the window short (10–30 s) and prefer auto-type where possible.
- The managed copy of the secret should be a `char[]` you zero after use, not a `string`. Full policy: [[Secure Clipboard and Auto-Clear]], [[Clipboard Managers Build Guide]].

### Read clipboard text
Use when reading plain text without WPF/WinForms clipboard classes (or off the UI thread).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
public static unsafe string? GetClipboardText(nint owner)
{
    if (!Native.IsClipboardFormatAvailable(Native.CF_UNICODETEXT)) return null;
    if (!SecureClipboard.OpenWithRetry(owner)) return null;
    try
    {
        nint h = Native.GetClipboardData(Native.CF_UNICODETEXT);
        if (h == 0) return null;
        char* p = (char*)Native.GlobalLock(h);
        if (p == null) return null;
        try
        {
            int maxChars = (int)(Native.GlobalSize(h) / 2);
            int len = new ReadOnlySpan<char>(p, maxChars).IndexOf('\0');
            return new string(p, 0, len < 0 ? maxChars : len);
        }
        finally { Native.GlobalUnlock(h); }
    }
    finally { Native.CloseClipboard(); }
}
```
- Don't free the handle from `GetClipboardData`; the clipboard owns it.
- WPF's `Clipboard.GetText()` needs an STA thread and throws `COMException` (`CLIPBRD_E_CANT_OPEN`) when another app holds the clipboard; this version retries instead.

### Clear the clipboard only if it's still ours
Use when auto-clearing a copied password after N seconds without wiping something the user copied since.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
public static async Task ClearAfterAsync(nint owner, uint sequenceAfterWrite, TimeSpan delay, CancellationToken ct)
{
    await Task.Delay(delay, ct);
    if (Native.GetClipboardSequenceNumber() != sequenceAfterWrite) return;   // user copied something else: leave it
    if (!SecureClipboard.OpenWithRetry(owner)) return;
    try { Native.EmptyClipboard(); }
    finally { Native.CloseClipboard(); }
}
// uint seq = SecureClipboard.SetSecretText(hwnd, secret); _ = ClearAfterAsync(hwnd, seq, TimeSpan.FromSeconds(20), appToken);
```
- The sequence number changes on every clipboard write by anyone, so equality means nothing else was copied.
- Also clear when the app locks and on app exit (if still ours).

## Shell and registry

### Run at sign-in with the Run key
Use when an unpackaged tray app offers "Start with Windows".

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Win32;

public static class Startup
{
    private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    private const string ValueName = "YourApp";

    public static void Enable(bool startMinimised = true)
    {
        string exe = Environment.ProcessPath ?? throw new InvalidOperationException("No process path");
        using RegistryKey key = Registry.CurrentUser.CreateSubKey(RunKey, writable: true);
        key.SetValue(ValueName, $"\"{exe}\"" + (startMinimised ? " --tray" : ""), RegistryValueKind.String);
    }

    public static void Disable()
    {
        using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKey, writable: true);
        key?.DeleteValue(ValueName, throwOnMissingValue: false);
    }

    public static bool IsEnabled()
    {
        using RegistryKey? key = Registry.CurrentUser.OpenSubKey(RunKey);
        if (key?.GetValue(ValueName) is not string) return false;
        // Task Manager / Settings "disabled" is stored separately: first byte 0x03 = disabled
        using RegistryKey? approved = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run");
        return approved?.GetValue(ValueName) is not byte[] b || b.Length == 0 || (b[0] & 1) == 0;
    }
}
```
- Quote the exe path; paths with spaces break otherwise. Re-write the value on each start if the exe moved (portable apps, updates to a versioned folder).
- Respect the user's Task Manager choice; don't silently re-enable. MSIX apps must use a `StartupTask` extension instead. The `StartupApproved` byte meaning is **unverified** (undocumented). More: [[Tray Startup Single Instance and Hotkeys]].

### Known folder paths
Use when you need Downloads, Saved Games or other folders not in `Environment.SpecialFolder`.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Runtime.InteropServices;

internal static partial class Native
{
    [LibraryImport("shell32.dll")]
    internal static partial int SHGetKnownFolderPath(in Guid folderId, uint flags, nint token, out nint path);

    internal static string KnownFolder(Guid id)
    {
        ThrowIfFailed(SHGetKnownFolderPath(in id, 0, 0, out nint p));
        try { return Marshal.PtrToStringUni(p)!; }
        finally { Marshal.FreeCoTaskMem(p); }
    }
}

public static class KnownFolders
{
    public static readonly Guid Downloads  = new("374DE290-123F-4565-9164-39C4925E467B");
    public static readonly Guid SavedGames = new("4C5C32FF-BB9D-43b0-B5B4-2D72E54EAAA4");
    public static readonly Guid Screenshots = new("b7bede81-df94-4682-a7d8-57a52620b86f");
}
// string downloads = Native.KnownFolder(KnownFolders.Downloads);
```
- Never build `C:\Users\<name>\Downloads` by hand; users move these folders (often to OneDrive or another drive).
- Free the returned string with `CoTaskMemFree` (`Marshal.FreeCoTaskMem`) even on some failure paths. Reference list: [[Windows Paths Registry and Protocol Handlers Reference]].

### Per-user file association
Use when double-clicking your own file type (`.yapf` profile export) should open your app, without admin.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Win32;
using System.Runtime.InteropServices;

internal static partial class Native
{
    internal const int SHCNE_ASSOCCHANGED = 0x08000000; internal const uint SHCNF_IDLIST = 0;
    [LibraryImport("shell32.dll")] internal static partial void SHChangeNotify(int eventId, uint flags, nint item1, nint item2);
}

public static void RegisterFileType(string ext = ".yapf", string progId = "YourApp.Profile", string description = "YourApp profile")
{
    string exe = Environment.ProcessPath!;
    using (var k = Registry.CurrentUser.CreateSubKey($@"Software\Classes\{ext}"))
    {
        k.SetValue("", progId);                                              // default for a brand-new extension
        using var owp = k.CreateSubKey("OpenWithProgids");
        owp.SetValue(progId, Array.Empty<byte>(), RegistryValueKind.None);   // appear in "Open with"
    }
    using (var k = Registry.CurrentUser.CreateSubKey($@"Software\Classes\{progId}"))
    {
        k.SetValue("", description);
        using (var icon = k.CreateSubKey("DefaultIcon")) icon.SetValue("", $"\"{exe}\",0");
        using var cmd = k.CreateSubKey(@"shell\open\command");
        cmd.SetValue("", $"\"{exe}\" \"%1\"");
    }
    Native.SHChangeNotify(Native.SHCNE_ASSOCCHANGED, Native.SHCNF_IDLIST, 0, 0);
}
```
- Windows 10/11 protect the user's choice with a hashed `UserChoice` key: you **can't** silently take over common extensions (`.json`, `.png`). For those, register under `OpenWithProgids` and let the user pick.
- Remove these keys in your uninstaller. MSIX declares associations in the manifest instead.

### URL protocol handler
Use when a website or another app should launch yours with `yourapp://...` links (licence activation, OAuth callback).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using Microsoft.Win32;

public static void RegisterProtocol(string scheme = "yourapp")
{
    string exe = Environment.ProcessPath!;
    using var root = Registry.CurrentUser.CreateSubKey($@"Software\Classes\{scheme}");
    root.SetValue("", $"URL:{scheme} Protocol");
    root.SetValue("URL Protocol", "");
    using (var icon = root.CreateSubKey("DefaultIcon")) icon.SetValue("", $"\"{exe}\",0");
    using var cmd = root.CreateSubKey(@"shell\open\command");
    cmd.SetValue("", $"\"{exe}\" --url \"%1\"");
}
```
- Treat every incoming URL as hostile input: parse with `Uri`, whitelist actions, never pass parts to a shell. Forward it to the running instance with [[#Named pipe to forward arguments]].
- Browsers show a "Open YourApp?" prompt; that's expected.

### Toast notifications
Use when showing a native Windows notification (profile applied, update ready) from an unpackaged WPF or WinUI app.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
// Option A: Windows App SDK (package Microsoft.WindowsAppSDK; unpackaged needs the App SDK runtime installed
// and <WindowsPackageType>None</WindowsPackageType> so the bootstrapper auto-initialises)
using Microsoft.Windows.AppNotifications;
using Microsoft.Windows.AppNotifications.Builder;

public static class Toasts
{
    public static void Init(Action<IDictionary<string, string>> onClick)
    {
        AppNotificationManager.Default.NotificationInvoked += (_, e) => onClick(e.Arguments);   // subscribe BEFORE Register
        AppNotificationManager.Default.Register();
    }

    public static void Show(string title, string body) =>
        AppNotificationManager.Default.Show(new AppNotificationBuilder()
            .AddArgument("action", "open")
            .AddText(title)
            .AddText(body)
            .AddButton(new AppNotificationButton("Undo").AddArgument("action", "undo"))
            .BuildNotification());

    public static void Shutdown() => AppNotificationManager.Default.Unregister();
}
```
- Clicking a toast after your app has closed relaunches it with activation arguments; handle that path at startup (`AppInstance.GetCurrent().GetActivatedEventArgs()`).
- Option B, no App SDK: the older `CommunityToolkit.WinUI.Notifications` `ToastContentBuilder().AddText(..).Show()` works from WPF with a `net10.0-windows10.0.19041.0` TFM, but the package is in maintenance mode (**unverified** status). Option C: `System.Windows.Forms.NotifyIcon.ShowBalloonTip` from your tray icon, which Windows shows as a toast. Design: [[Notifications Settings Logging and System Integration]].

### Taskbar progress and overlay in WPF
Use when showing download/export progress on the taskbar button in WPF.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```xml
<Window.TaskbarItemInfo>
  <TaskbarItemInfo ProgressState="{Binding TaskbarState}"
                   ProgressValue="{Binding Progress}"
                   Overlay="{Binding OverlayIcon}"
                   Description="YourApp" />
</Window.TaskbarItemInfo>
```
Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.Windows.Shell;
// ViewModel
public TaskbarItemProgressState TaskbarState { get; set; } = TaskbarItemProgressState.None;  // Normal, Paused, Error, Indeterminate
public double Progress { get; set; }   // 0.0 .. 1.0, not 0..100
public System.Windows.Media.ImageSource? OverlayIcon { get; set; }   // 16x16 badge, e.g. a red dot
```
- `ProgressValue` is 0–1. Setting `ProgressState` back to `None` hides the bar.
- Raise `PropertyChanged` for these (the snippet omits it); see [[Cookbook - WPF and WinUI UI Recipes]].

### Taskbar progress with ITaskbarList3
Use when there's no WPF `TaskbarItemInfo` (WinUI 3, WinForms, raw Win32).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.Runtime.InteropServices;

[ComImport, Guid("ea1afb91-9e28-4b86-90e9-9e9f8a5eefaf"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
internal interface ITaskbarList3
{
    // ITaskbarList
    void HrInit();
    void AddTab(nint hwnd);
    void DeleteTab(nint hwnd);
    void ActivateTab(nint hwnd);
    void SetActiveAlt(nint hwnd);
    // ITaskbarList2
    void MarkFullscreenWindow(nint hwnd, [MarshalAs(UnmanagedType.Bool)] bool fullscreen);
    // ITaskbarList3 (order matters: this is the vtable)
    void SetProgressValue(nint hwnd, ulong completed, ulong total);
    void SetProgressState(nint hwnd, TBPFLAG state);
    void RegisterTab(nint hwndTab, nint hwndMdi);
    void UnregisterTab(nint hwndTab);
    void SetTabOrder(nint hwndTab, nint hwndInsertBefore);
    void SetTabActive(nint hwndTab, nint hwndMdi, uint reserved);
    void ThumbBarAddButtons(nint hwnd, uint count, nint buttons);
    void ThumbBarUpdateButtons(nint hwnd, uint count, nint buttons);
    void ThumbBarSetImageList(nint hwnd, nint himl);
    void SetOverlayIcon(nint hwnd, nint hIcon, [MarshalAs(UnmanagedType.LPWStr)] string? description);
    void SetThumbnailTooltip(nint hwnd, [MarshalAs(UnmanagedType.LPWStr)] string? tip);
    void SetThumbnailClip(nint hwnd, nint rect);
}

internal enum TBPFLAG { NoProgress = 0, Indeterminate = 0x1, Normal = 0x2, Error = 0x4, Paused = 0x8 }

public static class Taskbar
{
    private static readonly Lazy<ITaskbarList3> List = new(() =>
    {
        var t = (ITaskbarList3)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("56FDF344-FD6D-11d0-958A-006097C9A090"))!)!;
        t.HrInit();
        return t;
    });

    public static void SetProgress(nint hwnd, double fraction)
    {
        List.Value.SetProgressState(hwnd, TBPFLAG.Normal);
        List.Value.SetProgressValue(hwnd, (ulong)(Math.Clamp(fraction, 0, 1) * 1000), 1000);
    }
    public static void Clear(nint hwnd) => List.Value.SetProgressState(hwnd, TBPFLAG.NoProgress);
}
// WinUI 3: nint hwnd = WinRT.Interop.WindowNative.GetWindowHandle(window);
```
- Built-in `[ComImport]` COM isn't available under native AOT; for AOT convert this to `[GeneratedComInterface]` + `StrategyBasedComWrappers` ([[Native Interop - P-Invoke, C++ and Native AOT]]).
- Call it on the UI (STA) thread, and only after the taskbar button exists (after the window is shown).

## Window styles and DWM

### Topmost without stealing focus
Use when an overlay or mini window should stay above others.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
internal static partial class Native
{
    internal static readonly nint HWND_TOPMOST = -1, HWND_NOTOPMOST = -2;
    internal const uint SWP_NOSIZE = 0x1, SWP_NOMOVE = 0x2, SWP_NOACTIVATE = 0x10, SWP_FRAMECHANGED = 0x20, SWP_SHOWWINDOW = 0x40;

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(System.Runtime.InteropServices.UnmanagedType.Bool)]
    internal static partial bool SetWindowPos(nint hWnd, nint insertAfter, int x, int y, int cx, int cy, uint flags);

    internal static void SetTopmost(nint hwnd, bool on) =>
        SetWindowPos(hwnd, on ? HWND_TOPMOST : HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
}
```
- In WPF, `Window.Topmost = true` does the same; use the P/Invoke for WinUI 3 or foreign windows.
- Topmost windows still go behind exclusive-fullscreen games. Use borderless games or the Game Bar for in-game overlays ([[Xbox Game Bar Widget Build Guide]]).

### Click-through overlay
Use when an overlay (crosshair, FPS) must let mouse clicks pass to the game underneath.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
internal static partial class Native
{
    internal const int GWL_STYLE = -16, GWL_EXSTYLE = -20;
    internal const long WS_EX_TRANSPARENT = 0x20, WS_EX_TOOLWINDOW = 0x80, WS_EX_APPWINDOW = 0x40000,
                        WS_EX_LAYERED = 0x80000, WS_EX_NOACTIVATE = 0x08000000;

    [LibraryImport("user32.dll", EntryPoint = "GetWindowLongPtrW", SetLastError = true)]
    internal static partial nint GetWindowLongPtr(nint hWnd, int index);

    [LibraryImport("user32.dll", EntryPoint = "SetWindowLongPtrW", SetLastError = true)]
    internal static partial nint SetWindowLongPtr(nint hWnd, int index, nint value);

    internal static void AddExStyle(nint hwnd, long add, long remove = 0)
    {
        long ex = GetWindowLongPtr(hwnd, GWL_EXSTYLE);
        SetWindowLongPtr(hwnd, GWL_EXSTYLE, (nint)((ex | add) & ~remove));
        SetWindowPos(hwnd, 0, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_FRAMECHANGED | 0x4 /* SWP_NOZORDER */);
    }
}

// WPF window: WindowStyle="None" AllowsTransparency="True" Background="Transparent" Topmost="True" ShowActivated="False"
// protected override void OnSourceInitialized(EventArgs e)
// {
//     base.OnSourceInitialized(e);
//     var hwnd = new System.Windows.Interop.WindowInteropHelper(this).Handle;
//     Native.AddExStyle(hwnd, Native.WS_EX_TRANSPARENT | Native.WS_EX_LAYERED | Native.WS_EX_NOACTIVATE | Native.WS_EX_TOOLWINDOW);
// }
```
- `WS_EX_TRANSPARENT` only passes clicks through on a **layered** window; WPF's `AllowsTransparency="True"` makes it layered (with a software-rendering cost).
- Give users a hotkey to toggle click-through off, or they can never interact with the overlay. Anti-cheat notes: [[Crosshair Overlay Without Injection]].

### Hide from Alt+Tab and the taskbar
Use when a tray flyout or overlay shouldn't appear as an app.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
// After the window handle exists (OnSourceInitialized in WPF):
Native.AddExStyle(hwnd, add: Native.WS_EX_TOOLWINDOW, remove: Native.WS_EX_APPWINDOW);
// WPF shortcut for the taskbar only: ShowInTaskbar="False" (still shows in Alt+Tab without WS_EX_TOOLWINDOW)
```
- Tool windows get a thin caption if they have one; use with `WindowStyle="None"`.
- An owned window (WPF `Owner` set) also stays off the taskbar.

### Exclude a window from screen capture
Use when a secret-reveal window (passwords, 2FA codes, recovery keys) must not appear in screenshots, recordings or screen sharing.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
internal static partial class Native
{
    internal const uint WDA_NONE = 0x0, WDA_MONITOR = 0x1, WDA_EXCLUDEFROMCAPTURE = 0x11;   // 0x11 needs Windows 10 2004+

    [LibraryImport("user32.dll", SetLastError = true)]
    [return: MarshalAs(System.Runtime.InteropServices.UnmanagedType.Bool)]
    internal static partial bool SetWindowDisplayAffinity(nint hWnd, uint affinity);
}

// if (!Native.SetWindowDisplayAffinity(hwnd, Native.WDA_EXCLUDEFROMCAPTURE)) Native.SetWindowDisplayAffinity(hwnd, Native.WDA_MONITOR);
```
- `WDA_EXCLUDEFROMCAPTURE` makes the window vanish from captures; `WDA_MONITOR` shows it as black. It doesn't stop a phone camera or a kernel-level tool.
- Give users an off switch: it also hides your window from their own support screenshots and Teams calls. Policy: [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

### Dark title bar
Use when your app is dark-themed and the system title bar stays white.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
internal static partial class Native
{
    internal const int DWMWA_USE_IMMERSIVE_DARK_MODE = 20;

    [LibraryImport("dwmapi.dll")]
    internal static partial int DwmSetWindowAttribute(nint hwnd, int attribute, ref int value, int size);

    internal static void SetDarkTitleBar(nint hwnd, bool dark)
    {
        int v = dark ? 1 : 0;
        DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, ref v, sizeof(int));   // HRESULT ignored on old builds
    }
}
```
- Documented from Windows 11 build 22000; Windows 10 20H1+ accepts the same value 20 undocumented (older 10 builds used 19). Ignore failures.
- Call it before the window is first shown to avoid a white flash, and again when the theme changes ([[Cookbook - WPF and WinUI UI Recipes]] theming).

### Mica backdrop, corners and caption colour
Use when giving a WPF or Win32 window the Windows 11 look.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
internal static partial class Native
{
    internal const int DWMWA_WINDOW_CORNER_PREFERENCE = 33, DWMWA_BORDER_COLOR = 34, DWMWA_CAPTION_COLOR = 35,
                       DWMWA_TEXT_COLOR = 36, DWMWA_SYSTEMBACKDROP_TYPE = 38;
    internal const int DWMWCP_DEFAULT = 0, DWMWCP_DONOTROUND = 1, DWMWCP_ROUND = 2, DWMWCP_ROUNDSMALL = 3;
    internal const int DWMSBT_AUTO = 0, DWMSBT_NONE = 1, DWMSBT_MAINWINDOW = 2 /* Mica */, DWMSBT_TRANSIENTWINDOW = 3 /* Acrylic */, DWMSBT_TABBEDWINDOW = 4 /* Mica Alt */;

    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)]
    internal struct MARGINS { public int Left, Right, Top, Bottom; }

    [LibraryImport("dwmapi.dll")] internal static partial int DwmExtendFrameIntoClientArea(nint hwnd, in MARGINS margins);

    internal static int ToColorRef(byte r, byte g, byte b) => r | (g << 8) | (b << 16);   // COLORREF is 0x00BBGGRR

    internal static void ApplyMica(nint hwnd)
    {
        int corner = DWMWCP_ROUND; DwmSetWindowAttribute(hwnd, DWMWA_WINDOW_CORNER_PREFERENCE, ref corner, sizeof(int));
        var m = new MARGINS { Left = -1, Right = -1, Top = -1, Bottom = -1 };
        DwmExtendFrameIntoClientArea(hwnd, in m);
        int backdrop = DWMSBT_MAINWINDOW; DwmSetWindowAttribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, ref backdrop, sizeof(int));
    }
}

// WPF: Background="Transparent" on the Window, then in OnSourceInitialized:
// var src = HwndSource.FromHwnd(hwnd); src.CompositionTarget.BackgroundColor = Colors.Transparent; Native.ApplyMica(hwnd);
// int caption = Native.ToColorRef(0x20, 0x20, 0x28); Native.DwmSetWindowAttribute(hwnd, Native.DWMWA_CAPTION_COLOR, ref caption, 4);
```
- `DWMWA_SYSTEMBACKDROP_TYPE` needs Windows 11 build 22621+; corner/caption/border colours need 22000+. On Windows 10 these calls fail harmlessly, so keep a solid-colour fallback.
- `DWMWA_COLOR_DEFAULT` (`0xFFFFFFFF`) resets a colour; `DWMWA_COLOR_NONE` (`0xFFFFFFFE`) removes the border. In C# pass them as `unchecked((int)0xFFFFFFFF)`.
- WinUI 3 has this built in (`SystemBackdrop = new MicaBackdrop()`), and WPF's Fluent theme (`ThemeMode`) may apply it for you. Design: [[Modern Windows Look and Fluent Design]].

## Elevation and instances

### Am I elevated
Use when showing an "admin features need elevation" banner or choosing the WMI query.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
bool elevated = Environment.IsPrivilegedProcess;   // .NET 8+: admin token on Windows

// Older targets:
// using var id = System.Security.Principal.WindowsIdentity.GetCurrent();
// bool elevated = new System.Security.Principal.WindowsPrincipal(id).IsInRole(System.Security.Principal.WindowsBuiltInRole.Administrator);
```
- With UAC on, an admin user's normal process is **not** elevated; this correctly returns `false`.
- Don't run the whole UI elevated: drag-and-drop from Explorer, hotkeys and some toasts break. Put admin work in a helper ([[Multi-Process Desktop Architecture]]).

### Relaunch as administrator
Use when the user asks for an admin-only action (ETW, HKLM writes, services).

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built, not run).
```csharp
using System.ComponentModel;
using System.Diagnostics;

public static bool TryRunElevated(string arguments, bool waitForExit = false)
{
    var psi = new ProcessStartInfo(Environment.ProcessPath!)
    {
        UseShellExecute = true,   // required for the "runas" verb
        Verb = "runas",
        Arguments = arguments     // build from fixed strings, never raw user input
    };
    try
    {
        using Process? p = Process.Start(psi);
        if (waitForExit) p?.WaitForExit();
        return p is not null;
    }
    catch (Win32Exception ex) when (ex.NativeErrorCode == 1223)   // ERROR_CANCELLED: user said No to UAC
    {
        return false;
    }
}
// TryRunElevated("--helper apply-power-plan");  then exit or keep the non-elevated UI running
```
- `UseShellExecute = true` means no output redirection; pass results back through a named pipe or a file in a user-writable place.
- The elevated helper must validate its arguments: anything that can start it can ask it to do things.

### Single instance with a mutex
Use when launching the app twice should focus the first copy instead.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
public sealed class SingleInstance : IDisposable
{
    private readonly Mutex _mutex;
    public bool IsFirst { get; }

    public SingleInstance(string appId = "YourCompany.YourApp.7c1f2b9e")
    {
        // Local\ = per user session; Global\ = whole machine (needs care with permissions)
        _mutex = new Mutex(initiallyOwned: true, $@"Local\{appId}", out bool createdNew);
        IsFirst = createdNew;
        if (!createdNew)
        {
            try { IsFirst = _mutex.WaitOne(0); }               // previous owner crashed?
            catch (AbandonedMutexException) { IsFirst = true; } // yes: we own it now
        }
    }

    public void Dispose()
    {
        if (IsFirst) _mutex.ReleaseMutex();
        _mutex.Dispose();
    }
}

// App.OnStartup:
// _single = new SingleInstance();   // keep in a field so the GC doesn't collect it
// if (!_single.IsFirst) { await PipeClient.SendAsync(e.Args); Shutdown(); return; }
```
- Store the instance in a field for the app lifetime; a local can be collected and released early in Release builds.
- Release the mutex on the thread that created it (WPF UI thread at exit).

### Named pipe to forward arguments
Use when the second instance must pass its args (file path, `yourapp://` URL) to the first and bring it to the front.

Compiled with .NET SDK 10.0.404 on 2026-11-28 (built and run).
```csharp
using System.IO;          // WPF projects leave System.IO out of implicit usings
using System.IO.Pipes;
using System.Text;
using System.Runtime.InteropServices;

internal static partial class Native
{
    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool AllowSetForegroundWindow(uint processId);
    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] internal static partial bool SetForegroundWindow(nint hwnd);
}

public static class InstancePipe
{
    private static readonly string Name = $"YourApp.{Environment.UserName}.v1";

    // First instance: listen forever.
    public static async Task ListenAsync(Func<string[], Task> onArgs, CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            await using var server = new NamedPipeServerStream(Name, PipeDirection.InOut, 1,
                PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            await server.WaitForConnectionAsync(ct);
            using var reader = new StreamReader(server, Encoding.UTF8, leaveOpen: true);
            var args = new List<string>();
            while (await reader.ReadLineAsync(ct) is { Length: > 0 } line && args.Count < 32) args.Add(line);
            try { await onArgs([.. args]); } catch { /* log */ }
        }
    }

    // Second instance: send and exit.
    public static async Task<bool> SendAsync(string[] args, uint firstInstancePid = 0)
    {
        try
        {
            await using var client = new NamedPipeClientStream(".", Name, PipeDirection.InOut, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            await client.ConnectAsync(timeout: 2000);   // milliseconds
            if (firstInstancePid != 0) Native.AllowSetForegroundWindow(firstInstancePid);  // let it take focus
            await using var writer = new StreamWriter(client, new UTF8Encoding(false));
            foreach (string a in args) await writer.WriteLineAsync(a.ReplaceLineEndings(" "));
            await writer.WriteLineAsync("");   // end marker
            return true;
        }
        catch (TimeoutException) { return false; }
    }
}
// First instance onArgs: Dispatcher.Invoke(() => { mainWindow.Show(); mainWindow.Activate(); HandleArgs(args); });
```
- `PipeOptions.CurrentUserOnly` stops other users' processes connecting. Still validate the arguments; another program running as the same user can send anything.
- Windows blocks background apps stealing focus. The second instance (which has focus) can call `AllowSetForegroundWindow` with the first instance's PID, or just use `ASFW_ANY` (`unchecked((uint)-1)`) if you don't know it. Sending the PID needs the first instance to publish it (e.g. in a small file); **unverified** whether `Activate()` alone is reliable on every build. More: [[IPC and Background Workers]], [[Tray Startup Single Instance and Hotkeys]].

## More recipes (added 2026-11-28, not build-checked)

Added after the build check below; same conventions (one `Native` partial class, `LibraryImport`), but **not compiled or run**.

### React to display, DPI and theme changes
Use when a display or colour utility must re-apply settings after a monitor is plugged in, the resolution or refresh changes, or the user switches light/dark mode.

Not run — check before use.
```csharp
using System.Windows.Interop;
using Microsoft.Win32;

public sealed class DisplayChangeWatcher : IDisposable
{
    private const int WM_DISPLAYCHANGE = 0x007E;
    private const int WM_SETTINGCHANGE = 0x001A;
    private const int WM_DPICHANGED = 0x02E0;

    private readonly HwndSource _sink;
    public event Action? DisplaysChanged;
    public event Action? ThemeChanged;

    public DisplayChangeWatcher()
    {
        // A hidden TOP-LEVEL window: message-only windows (HWND_MESSAGE) do NOT get broadcast messages
        // like WM_DISPLAYCHANGE and WM_SETTINGCHANGE.
        _sink = new HwndSource(new HwndSourceParameters("YourApp.DisplaySink") { Width = 0, Height = 0, WindowStyle = 0 });
        _sink.AddHook(WndProc);
        SystemEvents.DisplaySettingsChanged += OnManagedDisplayChange;   // managed fallback, raised on a system thread
    }

    private nint WndProc(nint hwnd, int msg, nint wParam, nint lParam, ref bool handled)
    {
        switch (msg)
        {
            case WM_DISPLAYCHANGE:   // wParam = bits per pixel, LOWORD/HIWORD(lParam) = new width/height of the primary
            case WM_DPICHANGED:
                DisplaysChanged?.Invoke();
                break;
            case WM_SETTINGCHANGE when lParam != 0 && System.Runtime.InteropServices.Marshal.PtrToStringUni(lParam) == "ImmersiveColorSet":
                ThemeChanged?.Invoke();
                break;
        }
        return 0;
    }

    private void OnManagedDisplayChange(object? sender, EventArgs e) => DisplaysChanged?.Invoke();

    public void Dispose()
    {
        SystemEvents.DisplaySettingsChanged -= OnManagedDisplayChange;   // SystemEvents leak handlers if you forget
        _sink.RemoveHook(WndProc);
        _sink.Dispose();
    }
}
```
- Changes arrive in bursts (one per monitor, plus a second when the driver settles). Debounce by ~500 ms before re-reading [[#Monitor friendly names with QueryDisplayConfig]] and re-applying gamma or other colour settings.
- `SystemEvents` events fire on a dedicated thread; marshal to the UI with `Dispatcher.InvokeAsync`. Pick one source (hook or `SystemEvents`) in production to avoid double events.
- Monitor plug/unplug with no mode change can arrive only as `WM_DEVICECHANGE` (0x0219) with `DBT_DEVNODES_CHANGED` (0x0007); add it if you see missed hot-plugs.

### Is HDR (advanced colour) on for a monitor
Use when a colour or gamma tweak should be skipped or adjusted because Windows HDR is on (gamma ramps are ignored in HDR mode).

Not run — check before use. Reuses `LUID` and `DISPLAYCONFIG_DEVICE_INFO_HEADER` from [[#Monitor friendly names with QueryDisplayConfig]].
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO        // 32 bytes
{
    public DISPLAYCONFIG_DEVICE_INFO_HEADER header;
    public uint value;                 // bit 0 supported, bit 1 enabled, bit 2 wide colour enforced, bit 3 force-disabled
    public uint colorEncoding;         // 0 RGB, 1 YCbCr444, 2 YCbCr422, 3 YCbCr420, 4 intensity
    public uint bitsPerColorChannel;
    public readonly bool Supported => (value & 0x1) != 0;
    public readonly bool Enabled => (value & 0x2) != 0;
}

internal static unsafe partial class Native
{
    internal const uint DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO = 9;

    [LibraryImport("user32.dll", EntryPoint = "DisplayConfigGetDeviceInfo")]
    private static partial int DisplayConfigGetAdvancedColor(ref DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO request);

    // adapterId and targetId come from DISPLAYCONFIG_PATH_INFO.targetInfo of an active path.
    internal static (bool Supported, bool Enabled, uint Bits) AdvancedColour(LUID adapterId, uint targetId)
    {
        var info = new DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO();
        info.header.type = DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO;
        info.header.size = (uint)sizeof(DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO);
        info.header.adapterId = adapterId;
        info.header.id = targetId;
        int rc = DisplayConfigGetAdvancedColor(ref info);
        if (rc != 0) throw new System.ComponentModel.Win32Exception(rc);
        return (info.Supported, info.Enabled, info.bitsPerColorChannel);
    }
}
```
- Assert `sizeof(DISPLAYCONFIG_GET_ADVANCED_COLOR_INFO) == 32` at start-up like the other CCD structs.
- Windows 11 24H2 added `DISPLAYCONFIG_DEVICE_INFO_GET_ADVANCED_COLOR_INFO_2` (separates HDR from "auto colour management"/WCG); type value and layout **unverified** here, see [[Windows Display Settings Cookbook]] and [[HDR, Monitors and Multi-Monitor]].
- `Enabled` can be true for wide-colour-gamut SDR panels too; treat "HDR on" as `Enabled` on a display whose `bitsPerColorChannel` ≥ 10 and re-check with the newer API on 24H2+.

### Restart after a crash or update with RegisterApplicationRestart
Use when the tray app should come back automatically after Windows Update restarts the PC or after a crash (Windows Error Reporting restarts it).

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

internal static partial class Native
{
    internal const uint RESTART_NO_CRASH = 0x1, RESTART_NO_HANG = 0x2, RESTART_NO_PATCH = 0x4, RESTART_NO_REBOOT = 0x8;

    [LibraryImport("kernel32.dll", StringMarshalling = StringMarshalling.Utf16)]
    internal static partial int RegisterApplicationRestart(string? commandLine, uint flags);   // HRESULT

    [LibraryImport("kernel32.dll")]
    internal static partial int UnregisterApplicationRestart();
}

// At start-up (after single-instance check):
// Native.ThrowIfFailed(Native.RegisterApplicationRestart("--restarted", 0));
// On a deliberate "Exit" from the tray menu:
// Native.UnregisterApplicationRestart();
```
- Windows only restarts a crashed app that had been running for **at least 60 seconds**, which stops crash loops.
- The command line is limited to `RESTART_MAX_CMD_LINE` (1024) characters and must not include the exe path.
- Restart after reboot also needs the user's "Use my sign-in info to automatically finish setting up after an update" setting; it complements, not replaces, [[#Run at sign-in with the Run key]].
- Pair with `RegisterApplicationRecoveryCallback` only if you have unsaved state worth flushing; a tray utility usually doesn't.

### Flash the taskbar button
Use when a background window needs attention (e.g. a locked notes app wants the passphrase after auto-lock) without stealing focus.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct FLASHWINFO { public uint cbSize; public nint hwnd; public uint dwFlags; public uint uCount; public uint dwTimeout; }

internal static unsafe partial class Native
{
    internal const uint FLASHW_STOP = 0, FLASHW_CAPTION = 1, FLASHW_TRAY = 2, FLASHW_ALL = 3, FLASHW_TIMER = 4, FLASHW_TIMERNOFG = 12;

    [LibraryImport("user32.dll")]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool FlashWindowEx(ref FLASHWINFO info);

    // Flash until the window comes to the foreground.
    internal static void FlashUntilFocused(nint hwnd)
    {
        var info = new FLASHWINFO
        {
            cbSize = (uint)sizeof(FLASHWINFO), hwnd = hwnd,
            dwFlags = FLASHW_ALL | FLASHW_TIMERNOFG, uCount = uint.MaxValue, dwTimeout = 0,
        };
        FlashWindowEx(ref info);
    }

    internal static void StopFlashing(nint hwnd)
    {
        var info = new FLASHWINFO { cbSize = (uint)sizeof(FLASHWINFO), hwnd = hwnd, dwFlags = FLASHW_STOP };
        FlashWindowEx(ref info);
    }
}
```
- The return value is the previous flash state, not success; don't throw on `false`.
- Use this instead of `SetForegroundWindow` tricks: Windows blocks focus stealing on purpose (see [[#Topmost without stealing focus]]).

### Run the tray app on efficiency mode (EcoQoS)
Use when a background utility should use as little power and CPU priority as possible while idle (Task Manager shows the leaf "Efficiency mode" icon).

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct PROCESS_POWER_THROTTLING_STATE { public uint Version; public uint ControlMask; public uint StateMask; }

internal static unsafe partial class Native
{
    private const int ProcessPowerThrottling = 4;                     // PROCESS_INFORMATION_CLASS
    private const uint PROCESS_POWER_THROTTLING_CURRENT_VERSION = 1;
    private const uint PROCESS_POWER_THROTTLING_EXECUTION_SPEED = 0x1;

    [LibraryImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool SetProcessInformation(nint process, int infoClass, void* info, uint size);

    [LibraryImport("kernel32.dll")]
    private static partial nint GetCurrentProcess();

    // on = true: EcoQoS (throttled). on = false: opt out (always full speed). Call with null state to let Windows decide.
    internal static void SetEfficiencyMode(bool on)
    {
        var state = new PROCESS_POWER_THROTTLING_STATE
        {
            Version = PROCESS_POWER_THROTTLING_CURRENT_VERSION,
            ControlMask = PROCESS_POWER_THROTTLING_EXECUTION_SPEED,
            StateMask = on ? PROCESS_POWER_THROTTLING_EXECUTION_SPEED : 0,
        };
        if (!SetProcessInformation(GetCurrentProcess(), ProcessPowerThrottling, &state, (uint)sizeof(PROCESS_POWER_THROTTLING_STATE)))
            throw LastError(nameof(SetProcessInformation));
    }
}
```
- Turn it **off** briefly while applying a profile on game launch (latency matters), then back on.
- Task Manager's Efficiency mode also lowers base priority to Idle; this call only sets the EcoQoS throttling. Add `Process.GetCurrentProcess().PriorityClass = ProcessPriorityClass.BelowNormal` if you want both.
- Supported from Windows 10 1709 for execution speed; EcoQoS scheduling on hybrid CPUs needs Windows 11.

## Build check (2026-11-28)

- **How:** every code block was copied verbatim into its own file in a `net10.0-windows10.0.19041.0` WPF class library set up as in [[#Project setup for LibraryImport]] (after the fix below), with `LangVersion` latest, System.Management 10.* and Microsoft.Diagnostics.Tracing.TraceEvent 4.0.2 (3.2.8 also builds), and built with .NET SDK 10.0.404. CsWin32 (`0.3.*` → 0.3.371) and the Windows App SDK toast code (Microsoft.WindowsAppSDK 2.7.0, `WindowsPackageType` None) went in a second library so CsWin32's types don't mix with the hand-written ones. Fragments were wrapped in a static class or method; the XAML block compiled as a `Window`. A WPF console runner, using the [[#Per-monitor DPI awareness manifest]] block verbatim as its `app.manifest`, then made read-only and own-window calls on Windows 11 build 26200, x64, two monitors.
- **Result:** 47 of 47 recipes compile (50 blocks), with no warnings. 27 were also run and worked; the other 20 were built only because they change system state or need a message loop, admin or the Windows App SDK runtime. [[#Read, set and restore a gamma ramp]], [[#Get and set the power plan]] and [[#Run at sign-in with the Run key]] are marked built only, but their read halves (`GammaRamp.Read`, `GetActivePowerPlan`, `Startup.IsEnabled`) were run.
- **Layouts and constants:** no `LibraryImport` signature, struct layout or constant needed correcting. At runtime `sizeof` gave `MONITORINFOEXW` 104, `DISPLAY_DEVICEW` 840, `DEVMODEW` 220, `DISPLAYCONFIG_PATH_SOURCE_INFO` 20, `DISPLAYCONFIG_PATH_TARGET_INFO` 48, `DISPLAYCONFIG_PATH_INFO` 72, `DISPLAYCONFIG_MODE_INFO` 64 and `DISPLAYCONFIG_TARGET_DEVICE_NAME` 420, matching the comments, and the APIs that validate those sizes (`GetMonitorInfo`, `EnumDisplayDevices`, `EnumDisplaySettings`, `QueryDisplayConfig`, `DisplayConfigGetDeviceInfo`) succeeded. `LibraryImport` passes the `fixed char` structs by pinning, with no marshalling. The process ran as PerMonitorV2 with the manifest.
- **Fixes made:**

| Recipe | Change | Why |
|---|---|---|
| [[#Project setup for LibraryImport]] | Added `<ImplicitUsings>enable</ImplicitUsings>` and `<Using Include="System.Runtime.InteropServices" />` | 10 recipes (Monitor for a window, Read DPI, Keep the PC awake, both WTS/power-message recipes, Topmost, Click-through, Exclude from capture, Dark title bar, Mica) use `[LibraryImport]` with no `using` (CS0246), and every recipe uses `List<T>`, `Span<T>` and `Task` without one |
| [[#Enumerate display adapters and monitors]] | `sizeof(DISPLAY_DEVICEW)` → `Marshal.SizeOf<DISPLAY_DEVICEW>()` (twice) | CS0233: an iterator body is a safe context even inside an `unsafe` class; the value is the same 840 (checked at runtime) |
| [[#List display modes]] | `sizeof(DEVMODEW)` → `Marshal.SizeOf<DEVMODEW>()` in `Modes` | Same CS0233 in the iterator; same 220 |
| [[#Named pipe to forward arguments]] | Added `using System.IO;` | WPF projects leave `System.IO` out of implicit usings, so `StreamReader`/`StreamWriter` weren't found (CS0246) |

- **Behaviour found:** the WMI `WITHIN 2` watcher misses processes shorter than the poll (bullet added to [[#Watch process starts with WMI]]).
- **Still unverified:** the 20 built-only recipes (hooks, hotkeys, `HwndSource` messages, WTS and power notifications, clipboard read/write/clear, Run-key, file-association and protocol writes, gamma and power-plan writes, keep-awake, elevation, toasts, `ITaskbarList3`, ETW, CsWin32 at runtime); ARM64, x86 and Windows 10.

## Worked example

**Goal:** an example focus-timer tray app dims the monitor a listed distracting app (a game, a social app) is on while a focus session runs, restores it when that app loses focus or exits or the session ends, survives monitor changes, and never touches the other process.

1. **Start-up.** [[#Single instance with a mutex]] plus [[#Named pipe to forward arguments]] (a second launch with `--settings` opens the window in the first instance). Register [[#Restart after a crash or update with RegisterApplicationRestart]] and turn on [[#Run the tray app on efficiency mode (EcoQoS)]] while idle.
2. **Know the displays.** [[#Monitor friendly names with QueryDisplayConfig]] gives a stable device path per monitor; store per-monitor state against that path, not the `\\.\DISPLAY1` name, which can swap after a reboot or driver update. Check [[#Is HDR (advanced colour) on for a monitor]] and skip gamma-ramp fallbacks on HDR monitors.
3. **Save the original.** Before any change, read and persist the ramp ([[#Read, set and restore a gamma ramp]]) to disk, so a crash-restart can restore it.
4. **Watch the foreground.** [[#Foreground change events]] → [[#Process path from a window]] → match the exe name against the block list. Ignore your own windows and the shell (`explorer.exe`, `ShellExperienceHost.exe`).
5. **Dim only the monitor the app is on.** [[#Monitor for a window]] maps the app's HWND to a monitor; apply only there.
6. **Restore.** On foreground loss or [[#Watch one process exit]], restore that monitor. On [[#React to display, DPI and theme changes]], debounce 500 ms, re-enumerate and re-apply. On [[#Sleep, resume and display on-off]] resume, re-apply (drivers often reset ramps after sleep).
7. **Hotkey.** [[#Global hotkey with RegisterHotKey]] starts and stops the focus session; never use [[#Low-level keyboard hook (read the warning)]] for this (it looks like a keylogger to antivirus and anti-cheat).

Glue for steps 4–6 (Not run — check before use.):
```csharp
public sealed class DistractionDimmer(IBlockList blockList, IFocusSession session, IGammaBackend gamma, ILogger<DistractionDimmer> log)
{
    private string? _dimmedDevicePath;

    // Called from the foreground hook (already marshalled to the UI thread, debounced 150 ms).
    public void OnForegroundChanged(nint hwnd)
    {
        string? exe = Native.ProcessPathFromWindow(hwnd) is { } path ? Path.GetFileName(path) : null;
        bool distracting = session.IsRunning && exe is not null && blockList.Contains(exe);
        string devicePath = Native.DevicePathForWindow(hwnd);   // your wrapper over MonitorFromWindow + QueryDisplayConfig

        if (_dimmedDevicePath is not null && (!distracting || _dimmedDevicePath != devicePath))
        {
            gamma.Restore(_dimmedDevicePath);
            _dimmedDevicePath = null;
        }
        if (!distracting) return;

        gamma.SaveOriginalIfNeeded(devicePath);
        gamma.Dim(devicePath, session.DimPercent);
        _dimmedDevicePath = devicePath;
        log.LogInformation("Dimmed {Device} to {Percent}% while {Exe} is in front", devicePath, session.DimPercent, exe);
    }
}
```
`ProcessPathFromWindow` and `DevicePathForWindow` are thin wrappers you write around the recipes above. Test the restore path by killing the app from Task Manager mid-session: on the next start it must find the saved original and restore it.

## What great looks like
Added 2026-12-01. Interop code built from these recipes is ready when:

- [ ] Signatures come from CsWin32 or `LibraryImport` with `SetLastError = true` where the API uses it; no hand-guessed struct layouts.
- [ ] Every handle is wrapped (`SafeHandle`) and released on every path; hooks and hotkeys are unregistered on exit.
- [ ] Errors use `Marshal.GetLastPInvokeError()` and become typed exceptions or results with the Win32 code in the message.
- [ ] Callbacks (hooks, `WndProc`) are kept alive (field reference) and never throw across the native boundary.
- [ ] Works for both x64 and ARM64 builds; no `IntPtr` size assumptions ([[Windows on ARM64 for Desktop Apps]]).
- [ ] DPI-aware (per-monitor v2) for any coordinate math.
- [ ] Elevation only where needed, via a separate elevated process, never the whole app.
- [ ] Behaviour tested on Windows 10 and 11 where the API differs.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `DllImport` with `CharSet.Auto` and `string` for out buffers | Corrupted text, buffer overruns | Explicit `W` APIs, `char*`/spans or CsWin32 |
| `Marshal.GetLastWin32Error()` after other calls | Wrong error code | Read the last error immediately after the call |
| Delegates passed to native code without keeping a reference | GC collects them; random crashes | Store the delegate in a field |
| Low-level keyboard hooks doing work inside the callback | System-wide input lag; Windows removes slow hooks | Queue work; return quickly |
| Hard-coded struct sizes | Breaks on x64/ARM64 | `Marshal.SizeOf<T>()` / `sizeof` in unsafe code |
| `SendKeys` / simulated input for automation | Fragile, blocked by UIPI | UI Automation or proper APIs |
| Running the whole app as administrator to make one call work | Security and UX cost | Small elevated helper process |

## Pitfalls

| Mistake | Fix |
|---|---|
| `bool` return without `[return: MarshalAs(UnmanagedType.Bool)]` | LibraryImport rejects it (SYSLIB1051); add the attribute |
| A delegate passed to `SetWinEventHook`/`SetWindowsHookEx` gets collected and the app crashes later | Use `[UnmanagedCallersOnly]` static methods + `&Method` function pointers |
| Exceptions thrown inside native callbacks | Wrap the callback body in `try/catch`; do work later on your own thread |
| Hooks or `RegisterHotKey` called from a thread with no message loop | Call them on the UI thread or a thread running `Dispatcher.Run()` |
| Wrong struct size (`DEVMODEW`, CCD structs) | Assert `sizeof` at startup; set `cb`/`dmSize`/`header.size` |
| Treating DIPs as pixels | Make the app PerMonitorV2 and convert with the window's DPI |
| `GetWindowLongPtrW` on x86 | Ship x64/ARM64, or use `GetWindowLongW` on x86 |
| Freeing memory after a successful `SetClipboardData` | The system owns it now; free only when the call fails |
| Clearing the clipboard blindly after 30 s | Compare `GetClipboardSequenceNumber` first |
| Silently overwriting the user's default apps or startup choice | Use `OpenWithProgids`; respect `StartupApproved` |
| Running the whole UI elevated | Elevate a small helper on demand |
| Changing gamma/power/display without saving the original | Save first; restore on exit, crash recovery and next start |
| Listening for `WM_DISPLAYCHANGE` on a message-only window | Use a hidden top-level window or `SystemEvents.DisplaySettingsChanged` ([[#React to display, DPI and theme changes]]) |
| Expecting gamma ramps to work with HDR on | Check [[#Is HDR (advanced colour) on for a monitor]]; use vendor APIs or skip |

## FAQ

**`DllImport` or `LibraryImport`?** `LibraryImport` for new code: the marshalling is generated at compile time, so it's trim/AOT-safe and you can step into it. `DllImport` still works and is fine for COM-heavy legacy code.

**Should I hand-write signatures or use CsWin32?** CsWin32 (`Microsoft.Windows.CsWin32`, list APIs in `NativeMethods.txt`) generates structs and constants from Windows metadata, which removes struct-size bugs. Hand-written is fine for the few calls a tray app needs; don't mix both for the same types ([[#CsWin32 as an alternative]]).

**Will these calls trigger anti-cheat?** Reading the foreground window, process path, gamma ramps and display config are normal desktop-app calls. Injecting into, hooking or reading the memory of a game process is what anti-cheat flags, and none of these recipes do that. See [[Anti-Cheat Compatibility Checklist]].

**How do I get an HWND from WPF or WinUI?** WPF: `new WindowInteropHelper(window).Handle` after `SourceInitialized` (it's 0 before). WinUI 3: `WinRT.Interop.WindowNative.GetWindowHandle(window)`.

**Why does `GetLastPInvokeError()` return 0 or nonsense?** The import needs `SetLastError = true`, and you must read it straight after the failing call, before any other P/Invoke or logging.

**Does my app need admin for any of this?** No for everything except writing HKLM, some machine-wide power settings and [[#Relaunch as administrator]] itself. Keep the main app at `asInvoker`.

**How do I test P/Invoke code?** Put each OS call behind a small interface (`IColourBackend`, `IForegroundSource`), unit-test the logic with fakes, and keep a manual smoke-test list for the real calls (two monitors, sleep/resume, HDR on/off). See [[Test Doubles Mocking and OS Seams]].

**ARM64 — anything to change?** Signatures with `nint` and correct structs work unchanged. Vendor DLLs (NVAPI, ADL) may not exist for ARM64; check at runtime and fall back. See [[Windows on ARM64 for Desktop Apps]].

## Unverified / changes fast

- 20 recipes were built but not run ([[#Build check (2026-11-28)]]): hooks, hotkeys, window messages, clipboard, registry writes, gamma and power-plan writes, elevation, toasts and `ITaskbarList3`. Only x64 on Windows 11 build 26200 was tested; ARM64, x86 and Windows 10 weren't.
- DWM attribute values (20, 33–38) and `DWM_SYSTEMBACKDROP_TYPE` build requirements were confirmed on learn.microsoft.com 2026-11, and the calls returned `S_OK` on build 26200; the Windows 10 behaviour of value 20 is undocumented.
- Clipboard history/cloud format names and values were confirmed on learn.microsoft.com 2026-11. Whether every third-party clipboard manager honours them is **unverified**.
- `StartupApproved` byte meaning, the low-level hook timeout value, message-only window delivery for power/WTS messages, and focus-stealing rules are undocumented or vary by build: **unverified**.
- The Windows App SDK notification code compiles against Microsoft.WindowsAppSDK 2.7.0 but wasn't run; the status of `CommunityToolkit.WinUI.Notifications` is **unverified**.
- The TraceEvent (4.0.2) and CsWin32 (0.3.371) recipes compile; neither was run.
- The five recipes in [[#More recipes (added 2026-11-28, not build-checked)]] are **unverified** (not compiled). The 60-second crash-restart rule, the `ADVANCED_COLOR_INFO` bit layout and `ProcessPowerThrottling = 4` are from Windows SDK headers and docs as remembered; check `wingdi.h`/`processthreadsapi.h` or CsWin32 output before relying on them.

## Real-world references

- [[Reference Repos - Gaming Utilities and Hardware Tools]] — open-source display, overlay and hardware utilities using these APIs.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and other apps with production Win32 interop.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how tray apps and security apps structure OS calls.
- microsoft/CsWin32 — https://github.com/microsoft/CsWin32
- microsoft/PowerToys (FancyZones, Awake and Color Picker use many of these calls) — https://github.com/microsoft/PowerToys
- Win32 API reference root — https://learn.microsoft.com/en-us/windows/win32/api/
- RegisterApplicationRestart — https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-registerapplicationrestart
- SetProcessInformation — https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-setprocessinformation

## Sources

- DWMWINDOWATTRIBUTE — https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/ne-dwmapi-dwmwindowattribute — attribute values and minimum builds (checked 2026-11).
- Clipboard Formats, "Cloud Clipboard and Clipboard History Formats" — https://learn.microsoft.com/en-us/windows/win32/dataxchg/clipboard-formats — the three registered format names and DWORD semantics (checked 2026-11).
- P/Invoke source generation (LibraryImport) — https://learn.microsoft.com/en-us/dotnet/standard/native-interop/pinvoke-source-generation (from knowledge, 2026-11).
- RegisterHotKey — https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey (from knowledge, 2026-11).
- SetWinEventHook — https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook (from knowledge, 2026-11).
- QueryDisplayConfig / DisplayConfigGetDeviceInfo — https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-querydisplayconfig (from knowledge, 2026-11).
- SetWindowDisplayAffinity — https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity (from knowledge, 2026-11).
- App notifications quickstart (Windows App SDK) — https://learn.microsoft.com/en-us/windows/apps/develop/notifications/app-notifications/app-notifications-quickstart (from knowledge, 2026-11).

## Related

- [[Native Interop - P-Invoke, C++ and Native AOT]] — marshalling rules, SafeHandle, COM and AOT
- [[Windows Display Settings Cookbook]] — mode switching, exact refresh, HDR, safe revert
- [[Display Colour and Vibrance APIs]] · [[GPU Vendor Wrapper Design]] — vendor colour APIs
- [[Tray Startup Single Instance and Hotkeys]] · [[Window Management for Desktop Apps]] — design for the recipes above
- [[Game Detection and Per-Game Profiles]] — using foreground and process events
- [[Secure Clipboard and Auto-Clear]] · [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] — password-manager policy
- [[Cookbook - CSharp Everyday Tasks]] · [[Cookbook - WPF and WinUI UI Recipes]] — the other Build Kit cookbooks
