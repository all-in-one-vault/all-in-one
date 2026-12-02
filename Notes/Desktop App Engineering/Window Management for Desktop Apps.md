---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [desktop, windows, dpi, multi-monitor, overlay, wpf, winui3, avalonia, tauri, electron]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "Window handling that survives real desktops: per-monitor DPI v2, saving and restoring bounds with GetWindowPlacement so windows never open off-screen, DPI changes between monitors, close-to-tray and bringing a window to the front, always-on-top and click-through overlays that don't steal focus, tray-anchored popups, and Windows 11 snap layouts with custom title bars, in WPF and WinUI 3 C#."
use-when: ["saving and restoring window position across monitors and DPI changes", "a window opens off-screen or at the wrong size after a monitor was unplugged", "building a minimise-to-tray or close-to-tray app that must come back to the front", "making an always-on-top or click-through overlay that doesn't steal focus", "keeping Windows 11 snap layouts working with a custom title bar", "positioning a popup next to the tray icon"]
stack: [csharp, dotnet, wpf, winui3, windows-app-sdk, win32]
level: intermediate
---

# Window Management for Desktop Apps

> [!summary] TL;DR
> - **Declare Per-Monitor V2** in `app.manifest` (WPF). WinUI 3 is already per-monitor aware. WPF works in DIPs; Win32 and WinUI 3's `AppWindow` work in **physical pixels**, so convert at every boundary.
> - **Save with `GetWindowPlacement`, restore with `SetWindowPlacement`** in `SourceInitialized` (before the window is shown). Store the normal bounds, maximised or not, and the monitor. On restore, check the rectangle still lands on a monitor, and fall back to centring on the primary monitor. Never restore minimised.
> - **Bringing a window to the front** is limited by Windows' foreground rules. Restore, `Show`, `Activate`, and have the *second instance* call `AllowSetForegroundWindow` before it signals the first.
> - **Overlays:** `Topmost` + `WS_EX_TRANSPARENT | WS_EX_LAYERED` for click-through, plus `WS_EX_NOACTIVATE` and `ShowActivated="False"` so it never takes focus from a game. They don't show over exclusive-fullscreen games.
> - **Snap layouts** need the system to see a maximise button: keep `WS_MAXIMIZEBOX`, and with a custom WPF title bar return `HTMAXBUTTON` from `WM_NCHITTEST`. WinUI 3 with `ExtendsContentIntoTitleBar` keeps the system caption buttons, so snap layouts work.

## Use this note when
- A user says "the window opened off-screen" or "it's tiny on my laptop screen and huge on my monitor".
- You build a tray app that hides to the tray and must reappear in front when called.
- You need an overlay that floats above other apps without interfering with clicks or focus.
- Wrong note?
  - The basic click-through overlay window, edit mode and hide-from-capture are in [[Overlays, Widgets and Desktop Skins Build Guide]].
  - Stable monitor identity across replugs and identical twins is in [[HDR, Monitors and Multi-Monitor]].
  - Title bar styling, Mica and theming are in [[Modern Windows Look and Fluent Design]].
  - Single instance and argument hand-off are in [[Tray Startup Single Instance and Hotkeys]].

## Coordinates and DPI

| World | Unit | Examples |
|---|---|---|
| WPF | Device-independent pixels (1/96 inch) | `Window.Left`, `Width`, `ActualHeight` |
| Win32 | Physical pixels, per monitor | `GetWindowRect`, `SetWindowPos`, `MONITORINFO.rcWork`, `WINDOWPLACEMENT` |
| WinUI 3 `AppWindow` | Physical pixels | `AppWindow.Move`, `Resize`, `Position`, `Size`, `DisplayArea.WorkArea` |
| WinUI 3 XAML | Effective pixels (scaled) | Element sizes. `XamlRoot.RasterizationScale` gives the factor |

- **DPI awareness modes:** Unaware (bitmap-stretched, blurry), System (one DPI for all monitors), Per-Monitor (v1), **Per-Monitor V2** (Windows 10 1703+: non-client area, dialogs and child windows scale too). Use V2.
- In a mixed-DPI setup, a WPF window's `Left`/`Top` in DIPs is ambiguous, because a DIP means a different number of pixels on each monitor. That is why this note saves in physical pixels through Win32.
- **DPI change while running:** when a window moves to a monitor with another scale, Windows sends `WM_DPICHANGED` with a suggested rectangle. WPF with PMv2 handles it, rescales, and raises `Window.DpiChanged`. Re-render anything you draw yourself (cached bitmaps, `WriteableBitmap`, Direct3D in `HwndHost`, tray icons).
- In WinUI 3, listen for `XamlRoot.Changed` and read `RasterizationScale`.

### `app.manifest` (WPF)

Not run — check before use.
```xml
<application xmlns="urn:schemas-microsoft-com:asm.v3">
  <windowsSettings>
    <!-- Windows 10 1703+ reads dpiAwareness; older systems fall back to dpiAware -->
    <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2, PerMonitor</dpiAwareness>
    <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/PM</dpiAware>
    <longPathAware xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">true</longPathAware>
  </windowsSettings>
</application>
```

## Saving and restoring bounds safely

Why `GetWindowPlacement` and not `Left/Top/Width/Height`:
- It returns the **normal (restore) rectangle** even while the window is maximised or minimised, so a maximised window reopens maximised *and* un-maximises to the size the user chose.
- It's in physical pixels, so mixed DPI is unambiguous.
- `rcNormalPosition` is in **workspace coordinates** (relative to the work area, which differs from screen coordinates when the taskbar is on the top or left). Using the Get/Set pair together keeps that consistent. Convert only when you validate against monitors.

What to store (JSON in settings, keyed per window):

| Field | Example | Use |
|---|---|---|
| `Left, Top, Right, Bottom` | `220, 140, 1420, 940` | Normal rectangle in workspace pixels |
| `Maximised` | `true` | Restore state. Minimised is saved as normal |
| `MonitorDevice` | `\\.\DISPLAY2` | Hint only. Device names change after replugs |
| `Dpi` | `144` | Detect "same monitor, new scale" |
| `Version` | `1` | Settings migrations |

Restore rules:
1. Restore in `SourceInitialized`. The HWND exists but the window isn't visible, so there's no jump.
2. Reject the saved rectangle if less than about 100 × 50 px of its title area would be on any monitor's work area (`MonitorFromRect` with `MONITOR_DEFAULTTONULL` returns null when it's on no monitor at all).
3. Clamp the size to the target monitor's work area. A window saved on a 4K monitor must fit a 1366 × 768 laptop.
4. Never restore to minimised. Tray apps that start hidden simply don't call `Show`.
5. Snapped windows: `GetWindowPlacement` returns the pre-snap rectangle, so the window reopens unsnapped. That's the usual behaviour for Win32 apps. Windows 11 can restore snap groups for some apps by itself.

### WPF: complete placement service

Not run — check before use.
```csharp
// Shell/WindowPlacement.cs
using System.Runtime.InteropServices;
using System.Text.Json.Serialization;
using System.Windows;
using System.Windows.Interop;

namespace MyUtility.Shell;

public sealed record SavedPlacement(int Version, int Left, int Top, int Right, int Bottom,
                                    bool Maximised, string? MonitorDevice, uint Dpi);

public static partial class WindowPlacement
{
    public static SavedPlacement? Capture(Window window)
    {
        var hwnd = new WindowInteropHelper(window).Handle;
        if (hwnd == IntPtr.Zero) return null;
        var wp = new WINDOWPLACEMENT { length = Marshal.SizeOf<WINDOWPLACEMENT>() };
        if (!GetWindowPlacement(hwnd, ref wp)) return null;

        var mon = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
        var mi = new MONITORINFOEX { cbSize = Marshal.SizeOf<MONITORINFOEX>() };
        GetMonitorInfo(mon, ref mi);

        bool maximised = wp.showCmd == SW_SHOWMAXIMIZED
                         || (wp.showCmd == SW_SHOWMINIMIZED && (wp.flags & WPF_RESTORETOMAXIMIZED) != 0);
        var r = wp.rcNormalPosition;
        return new SavedPlacement(1, r.Left, r.Top, r.Right, r.Bottom, maximised, mi.szDevice, GetDpiForWindow(hwnd));
    }

    /// Call from OnSourceInitialized, before Show() has made the window visible.
    public static void Restore(Window window, SavedPlacement? saved)
    {
        if (saved is null) return;                                   // keep WindowStartupLocation default
        var hwnd = new WindowInteropHelper(window).Handle;

        var rect = new RECT(saved.Left, saved.Top, saved.Right, saved.Bottom);
        if (!IsUsable(ref rect)) return;                             // off-screen: fall back to defaults

        var wp = new WINDOWPLACEMENT
        {
            length = Marshal.SizeOf<WINDOWPLACEMENT>(),
            flags = 0,
            showCmd = saved.Maximised ? SW_SHOWMAXIMIZED : SW_SHOWNORMAL,
            ptMinPosition = new POINT(-1, -1),
            ptMaxPosition = new POINT(-1, -1),
            rcNormalPosition = rect
        };
        // Applying twice works around a size error when the target monitor's DPI differs from the
        // monitor the HWND was created on (community workaround, unverified on current builds).
        SetWindowPlacement(hwnd, ref wp);
        SetWindowPlacement(hwnd, ref wp);
    }

    // Workspace rect → screen rect is a work-area offset; validate against each monitor's work area.
    private static bool IsUsable(ref RECT r)
    {
        var mon = MonitorFromRect(ref r, MONITOR_DEFAULTTONULL);
        if (mon == IntPtr.Zero) return false;
        var mi = new MONITORINFOEX { cbSize = Marshal.SizeOf<MONITORINFOEX>() };
        if (!GetMonitorInfo(mon, ref mi)) return false;
        var work = mi.rcWork;
        int ww = work.Right - work.Left, wh = work.Bottom - work.Top;

        // Clamp size to the monitor, then pull the title bar fully on-screen.
        int w = Math.Min(r.Right - r.Left, ww), h = Math.Min(r.Bottom - r.Top, wh);
        if (w < 200 || h < 120) return false;
        int left = Math.Clamp(r.Left, work.Left - (w - 100), work.Right - 100);
        int top = Math.Clamp(r.Top, work.Top, work.Bottom - 50);
        r = new RECT(left, top, left + w, top + h);
        return true;
    }

    // ---- interop ----
    private const int SW_SHOWNORMAL = 1, SW_SHOWMINIMIZED = 2, SW_SHOWMAXIMIZED = 3;
    private const int WPF_RESTORETOMAXIMIZED = 2;
    private const uint MONITOR_DEFAULTTONULL = 0, MONITOR_DEFAULTTONEAREST = 2;

    [StructLayout(LayoutKind.Sequential)] public record struct POINT(int X, int Y);
    [StructLayout(LayoutKind.Sequential)] public record struct RECT(int Left, int Top, int Right, int Bottom);

    [StructLayout(LayoutKind.Sequential)]
    private struct WINDOWPLACEMENT
    {
        public int length, flags, showCmd;
        public POINT ptMinPosition, ptMaxPosition;
        public RECT rcNormalPosition;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct MONITORINFOEX
    {
        public int cbSize;
        public RECT rcMonitor, rcWork;
        public uint dwFlags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string szDevice;
    }

    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool GetWindowPlacement(IntPtr hWnd, ref WINDOWPLACEMENT lpwndpl);
    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)]
    private static partial bool SetWindowPlacement(IntPtr hWnd, ref WINDOWPLACEMENT lpwndpl);
    [LibraryImport("user32.dll")] private static partial IntPtr MonitorFromWindow(IntPtr hwnd, uint flags);
    [LibraryImport("user32.dll")] private static partial IntPtr MonitorFromRect(ref RECT rc, uint flags);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern bool GetMonitorInfo(IntPtr hMon, ref MONITORINFOEX mi);
    [LibraryImport("user32.dll")] private static partial uint GetDpiForWindow(IntPtr hwnd);
}
```

Not run — check before use.
```csharp
// MainWindow.xaml.cs: wire it up.
public partial class MainWindow : Window
{
    private readonly ISettingsStore _settings;
    public MainWindow(ISettingsStore settings) { _settings = settings; InitializeComponent(); }

    protected override void OnSourceInitialized(EventArgs e)
    {
        base.OnSourceInitialized(e);
        WindowPlacement.Restore(this, _settings.Current.MainWindowPlacement);
    }

    protected override void OnClosing(System.ComponentModel.CancelEventArgs e)
    {
        _settings.Update(s => s with { MainWindowPlacement = WindowPlacement.Capture(this) });
        base.OnClosing(e);
    }

    protected override void OnDpiChanged(DpiScale oldDpi, DpiScale newDpi)
    {
        base.OnDpiChanged(oldDpi, newDpi);
        // Re-render anything cached at the old scale (preview bitmaps, custom-drawn charts).
        PreviewRenderer.Invalidate(newDpi.PixelsPerDip);
    }
}
```
- Set `WindowStartupLocation="CenterScreen"` in XAML as the fallback.
- Save in `Closing` *and* when the session ends (`Application.SessionEnding`), because sign-out may not run `Closing` normally.

### WinUI 3: AppWindow version

`AppWindow` has no restore-bounds API, so use the same Win32 placement calls through the HWND for maximised windows, and `AppWindow` for everything else.

Not run — check before use.
```csharp
// WinUI 3 (Windows App SDK 2.x), MainWindow.xaml.cs
using Microsoft.UI;
using Microsoft.UI.Windowing;
using Windows.Graphics;

public sealed partial class MainWindow : Window
{
    private readonly ISettingsStore _settings;

    public MainWindow(ISettingsStore settings)
    {
        _settings = settings;
        InitializeComponent();
        ExtendsContentIntoTitleBar = true;                       // system caption buttons stay → snap layouts work
        SetTitleBar(AppTitleBar);
        RestorePlacement();
        AppWindow.Closing += (_, _) => SavePlacement();
    }

    private void RestorePlacement()
    {
        var saved = _settings.Current.MainWindowPlacement;
        if (saved is null) { CenterOnPrimary(new SizeInt32(1100, 760)); return; }

        var rect = new RectInt32(saved.Left, saved.Top, saved.Right - saved.Left, saved.Bottom - saved.Top);
        var area = DisplayArea.GetFromRect(rect, DisplayAreaFallback.None);   // null when off every display
        if (area is null) { CenterOnPrimary(new SizeInt32(rect.Width, rect.Height)); return; }

        var work = area.WorkArea;
        int w = Math.Min(rect.Width, work.Width), h = Math.Min(rect.Height, work.Height);
        int x = Math.Clamp(rect.X, work.X, work.X + work.Width - w);
        int y = Math.Clamp(rect.Y, work.Y, work.Y + work.Height - h);
        AppWindow.MoveAndResize(new RectInt32(x, y, w, h));
        if (saved.Maximised && AppWindow.Presenter is OverlappedPresenter p) p.Maximize();
    }

    private void SavePlacement()
    {
        var maximised = AppWindow.Presenter is OverlappedPresenter { State: OverlappedPresenterState.Maximized };
        // When maximised, Position/Size are the maximised bounds: read the normal rect via Win32 instead.
        var hwnd = Win32Interop.GetWindowFromWindowId(AppWindow.Id);
        var normal = maximised ? Win32Placement.GetNormalRectScreen(hwnd)
                               : new RectInt32(AppWindow.Position.X, AppWindow.Position.Y, AppWindow.Size.Width, AppWindow.Size.Height);
        _settings.Update(s => s with { MainWindowPlacement = new SavedPlacement(1, normal.X, normal.Y,
            normal.X + normal.Width, normal.Y + normal.Height, maximised, null, 0) });
    }

    private void CenterOnPrimary(SizeInt32 size)
    {
        var work = DisplayArea.Primary.WorkArea;
        AppWindow.MoveAndResize(new RectInt32(work.X + (work.Width - size.Width) / 2,
                                              work.Y + (work.Height - size.Height) / 2, size.Width, size.Height));
    }
}
```
- `Win32Placement.GetNormalRectScreen` is the `GetWindowPlacement` call from the WPF service, converted from workspace to screen coordinates by adding `rcWork.Left - rcMonitor.Left` (and the same for top).
- `AppWindow` sizes are physical pixels, so no DPI maths is needed for persistence. XAML content sizes are effective pixels.

## Minimise to tray and coming back

| Behaviour | Implementation | Note |
|---|---|---|
| Close button hides to tray | Handle `Closing`: if not a real exit, `e.Cancel = true`, then close-and-recreate or `Hide()` | Show a one-time toast: "Still running in the tray" |
| Minimise hides to tray | `StateChanged`: if `WindowState == Minimized` → `Hide()` | Make it a setting. Many users expect minimise to go to the taskbar |
| Real exit | Tray menu > Exit sets `_exiting = true` then `Application.Shutdown()` | Dispose the tray icon first to avoid a ghost icon |
| Free memory when hidden | Close and recreate the window rather than `Hide()` | See [[Performance and Startup Time for Desktop Apps]] |

### Bringing a window to the front

Windows only lets a process take the foreground in limited cases (it received the last input, the foreground process allowed it, and so on). Otherwise the taskbar button flashes instead.

Not run — check before use.
```csharp
// Shell/WindowActivation.cs
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;

public static partial class WindowActivation
{
    public static void BringToFront(Window w)
    {
        if (!w.IsVisible) w.Show();
        if (w.WindowState == WindowState.Minimized) w.WindowState = WindowState.Normal;
        w.Activate();
        var hwnd = new WindowInteropHelper(w).Handle;
        SetForegroundWindow(hwnd);                    // allowed if the caller was granted foreground rights
        // Last resort for a tray click: briefly topmost so the window is at least visible above others.
        if (GetForegroundWindow() != hwnd) { w.Topmost = true; w.Topmost = false; w.Focus(); }
    }

    /// Call in the SECOND instance (it owns the user's click) before signalling the first instance.
    public static void AllowOtherInstanceToTakeForeground(int firstInstancePid) => AllowSetForegroundWindow(firstInstancePid);

    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] private static partial bool SetForegroundWindow(IntPtr hWnd);
    [LibraryImport("user32.dll")] private static partial IntPtr GetForegroundWindow();
    [LibraryImport("user32.dll")] [return: MarshalAs(UnmanagedType.Bool)] private static partial bool AllowSetForegroundWindow(int dwProcessId);
}
```
- The first instance's PID can be written into the single-instance pipe or a small file ([[Tray Startup Single Instance and Hotkeys]]). `ASFW_ANY` (-1) also works, but grants it to any process.
- A tray icon click counts as user input for your process, so `SetForegroundWindow` normally succeeds from the tray click handler. Call it in the handler, not after an `await`.
- Don't use `AttachThreadInput` tricks to force focus. They can hang if the other thread is stuck, and they work against a rule that exists for good reason.

## Always-on-top and overlays

| Need | WPF | WinUI 3 | Win32 detail |
|---|---|---|---|
| Always on top | `Topmost="True"` | `((OverlappedPresenter)AppWindow.Presenter).IsAlwaysOnTop = true` | `SetWindowPos(HWND_TOPMOST, …, SWP_NOMOVE \| SWP_NOSIZE \| SWP_NOACTIVATE)` |
| Click-through | `WS_EX_TRANSPARENT \| WS_EX_LAYERED` | Same via HWND | Mouse passes to the window below |
| Never takes focus | `ShowActivated="False"` + `WS_EX_NOACTIVATE` | `WS_EX_NOACTIVATE` | Keyboard focus stays in the game |
| Hidden from Alt+Tab and taskbar | `ShowInTaskbar="False"` + `WS_EX_TOOLWINDOW` | `AppWindow.IsShownInSwitchers = false` | |
| Hidden from screen capture | `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` | Same | Windows 10 2004+ |

Not run — check before use.
```csharp
// Add to the overlay in the Overlays build guide: no activation, ever.
protected override void OnSourceInitialized(EventArgs e)
{
    base.OnSourceInitialized(e);
    var hwnd = new WindowInteropHelper(this).Handle;
    const int GWL_EXSTYLE = -20;
    const long WS_EX_TRANSPARENT = 0x20, WS_EX_TOOLWINDOW = 0x80, WS_EX_LAYERED = 0x80000, WS_EX_NOACTIVATE = 0x08000000;
    var ex = GetWindowLongPtr(hwnd, GWL_EXSTYLE).ToInt64();
    SetWindowLongPtr(hwnd, GWL_EXSTYLE, new IntPtr(ex | WS_EX_TRANSPARENT | WS_EX_LAYERED | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE));
}

[DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
[DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);
```
- **Partly clickable overlays** (a button on an otherwise click-through HUD): `WM_NCHITTEST` returning `HTTRANSPARENT` only passes clicks to windows of the *same thread*, not to a game. Use two windows: a click-through one for the HUD and a small normal one for the button, or toggle click-through with a hotkey (edit mode).
- **Exclusive fullscreen games** cover all topmost windows. Overlays only show over borderless or windowed games. Tell users that in the UI. Injected overlays are a different, riskier thing ([[Overlays, FPS Counters and Anti-Cheat Safety]], [[Crosshair Overlay Without Injection]]).
- **Topmost fights:** two topmost apps can't both be "on top". Don't re-assert `HWND_TOPMOST` on a timer. It burns CPU and annoys users.
- Store overlay positions **per monitor as an anchor + offset** (top-right, 20 px), not as absolute pixels, so they survive resolution changes.

## Popups next to the tray icon

Not run — check before use.
```csharp
// Position a flyout above (or beside) the tray icon, inside the work area. Physical pixels.
[StructLayout(LayoutKind.Sequential)] struct NOTIFYICONIDENTIFIER { public int cbSize; public IntPtr hWnd; public uint uID; public Guid guidItem; }
[DllImport("shell32.dll")] static extern int Shell_NotifyIconGetRect(ref NOTIFYICONIDENTIFIER id, out WindowPlacement.RECT rect);

public static WindowPlacement.RECT? TrayIconRect(IntPtr trayHwnd, uint iconId, Guid iconGuid)
{
    var id = new NOTIFYICONIDENTIFIER { cbSize = Marshal.SizeOf<NOTIFYICONIDENTIFIER>(), hWnd = trayHwnd, uID = iconId, guidItem = iconGuid };
    return Shell_NotifyIconGetRect(ref id, out var r) == 0 ? r : null;   // S_OK == 0
}
// Then: pick the monitor with MonitorFromRect, place the popup's bottom edge at the work area's bottom
// (taskbar at bottom) or beside it (taskbar left/right/top: compare rcWork with rcMonitor), and clamp.
```
- If the icon is in the overflow area, `Shell_NotifyIconGetRect` returns the overflow button or fails. Fall back to the cursor position (`GetCursorPos`) at the click.
- Close the popup on `Deactivated`, like Windows' own flyouts. Layout ideas: [[App Layout Patterns - Dashboards, Settings and Tray Popups]].

## Snap layouts and custom title bars

- Windows 11 shows the **snap layouts flyout** when the pointer hovers the maximise button, and on `Win+Z`. The system must recognise the button: the window needs `WS_MAXIMIZEBOX` (WPF `ResizeMode="CanResize"`), and a custom title bar must answer `WM_NCHITTEST` with `HTMAXBUTTON` over your maximise button.
- **WPF-UI's `TitleBar`** handles this for you (**unverified** for every WPF-UI 4.x release: hover the button and check).
- **WinUI 3:** `ExtendsContentIntoTitleBar = true` keeps the system caption buttons, so snap layouts work. If you hide them (`SetBorderAndTitleBar(false, false)`), you lose snap layouts.
- **Raw WPF custom chrome** (`WindowChrome`): hook `WM_NCHITTEST`.

Not run — check before use.
```csharp
// WPF with WindowChrome: report the custom maximise button to the system so snap layouts appear.
protected override void OnSourceInitialized(EventArgs e)
{
    base.OnSourceInitialized(e);
    HwndSource.FromHwnd(new WindowInteropHelper(this).Handle)!.AddHook(WndProc);
}

private IntPtr WndProc(IntPtr hwnd, int msg, IntPtr wParam, IntPtr lParam, ref bool handled)
{
    const int WM_NCHITTEST = 0x0084, HTMAXBUTTON = 9;
    if (msg != WM_NCHITTEST) return IntPtr.Zero;

    int x = unchecked((short)(long)lParam), y = unchecked((short)((long)lParam >> 16));   // screen pixels
    var p = MaximiseButton.PointFromScreen(new Point(x, y));                             // handles DPI
    if (p.X >= 0 && p.Y >= 0 && p.X < MaximiseButton.ActualWidth && p.Y < MaximiseButton.ActualHeight)
    {
        handled = true;
        return HTMAXBUTTON;
    }
    return IntPtr.Zero;
}
```
- Returning `HTMAXBUTTON` means the system now owns hover and click on that button. Your WPF button won't receive normal mouse events, so handle `WM_NCLBUTTONUP` with `HTMAXBUTTON` to maximise or restore, and draw the hover state from `WM_NCMOUSEMOVE` (**unverified** detail: test the hover visuals).
- `IsWindowArranged(hwnd)` (user32) reports whether a window is snapped. Use it if you need to treat snapped windows differently when saving (**unverified** minimum Windows build).

## Multi-monitor quick facts
- Enumerate with `EnumDisplayMonitors` + `GetMonitorInfo` (Win32), `DisplayArea.FindAll()` (WinUI 3), or `System.Windows.Forms.Screen.AllScreens` if you already reference WinForms.
- `\\.\DISPLAYn` names change after replugs, dock changes and driver updates. Use them only as hints. Stable identity: [[HDR, Monitors and Multi-Monitor]].
- Listen for display changes: `SystemEvents.DisplaySettingsChanged` (WPF/WinForms) or `WM_DISPLAYCHANGE`, then re-validate every open window's position.
- Virtual desktops: `IVirtualDesktopManager.IsWindowOnCurrentVirtualDesktop` tells you whether your window is on the active desktop, so a hot start can move the window to the user rather than switching desktops.

## Other stacks: Avalonia, Tauri 2, Electron

| Need | Avalonia 12 | Tauri 2 | Electron |
|---|---|---|---|
| Save/restore bounds | `Window.Position` (physical pixels, `PixelPoint`), `Width`/`Height` (DIPs), `WindowState`; validate with `Screens.ScreenFromPoint` | `tauri-plugin-window-state` (saves size, position, maximised, visibility) | `screen.getDisplayMatching(bounds)` to validate; store `win.getNormalBounds()` and `isMaximized()` |
| Always on top | `Topmost = true` | `window.setAlwaysOnTop(true)` | `win.setAlwaysOnTop(true, 'screen-saver')` levels on macOS |
| Click-through | Platform-specific (Win32 ex-styles via `TryGetPlatformHandle`) | `window.setIgnoreCursorEvents(true)` | `win.setIgnoreMouseEvents(true, { forward: true })` |
| No focus steal | `ShowActivated = false` | `focus: false` in window config (**unverified** on all platforms) | `win.showInactive()`, `focusable: false` |
| Hidden from capture | Win32 `SetWindowDisplayAffinity` via handle | `window.setContentProtected(true)` | `win.setContentProtection(true)` |
| Custom title bar with snap layouts | `ExtendClientAreaToDecorationsHint` keeps system buttons on Windows | `decorations: false` loses snap layouts; prefer keeping decorations or using `titleBarStyle` overlay on macOS | `titleBarStyle: 'hidden'` + `titleBarOverlay` keeps native caption buttons on Windows, so snap layouts work |
| Minimum size | `MinWidth`/`MinHeight` | `minWidth`/`minHeight` in config | `minWidth`/`minHeight` |

### Electron: bounds persistence that survives monitor changes

Not run — check before use.
```javascript
// window-state.js — save normal bounds + maximised; validate against current displays on restore.
const { screen } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

function loadState(file, defaults) {
  try {
    const s = JSON.parse(fs.readFileSync(file, 'utf8'));
    const display = screen.getDisplayMatching(s.bounds);
    const wa = display.workArea;
    // Require the title area to be on the matched display's work area.
    const visible = s.bounds.x + 100 > wa.x && s.bounds.x < wa.x + wa.width - 100 &&
                    s.bounds.y >= wa.y - 10 && s.bounds.y < wa.y + wa.height - 50;
    if (!visible) return defaults;
    s.bounds.width = Math.min(s.bounds.width, wa.width);
    s.bounds.height = Math.min(s.bounds.height, wa.height);
    return s;
  } catch { return defaults; }
}

function track(win, file) {
  let timer;
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const state = { bounds: win.getNormalBounds(), maximized: win.isMaximized() };
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file + '.tmp', JSON.stringify(state));
      fs.renameSync(file + '.tmp', file);                // atomic-ish replace
    }, 500);
  };
  ['resize', 'move', 'maximize', 'unmaximize'].forEach((e) => win.on(e, save));
  win.on('close', () => { clearTimeout(timer); save(); });
}

module.exports = { loadState, track };
```
Use it with `const s = loadState(file, { bounds: { width: 1100, height: 720 } }); const win = new BrowserWindow({ ...s.bounds, show: false }); if (s.maximized) win.maximize();`. Electron bounds are in DIPs per display, which Electron maps for you (**unverified** across mixed-DPI moves; test with two scales).

### Tauri 2: window-state plugin

Not run — check before use.
```rust
// src-tauri/src/lib.rs
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```
Add `window-state:default` to the capability file. The plugin restores on window creation; check after a monitor is unplugged that the window still lands on screen, since validation behaviour varies by plugin version (**unverified**).

## Minimum sizes and responsive layout

Desktop windows get resized to half a laptop screen by snap layouts (a 1366 px wide screen at 125% gives a snapped window around 540 effective pixels wide). Design for that.

| Window width (effective px) | Layout |
|---|---|
| < 640 | Single column; navigation collapses to a hamburger or top tabs; secondary panes become pages |
| 640–1007 | Navigation compact (icons only); one content pane; detail pane as overlay |
| ≥ 1008 | Full navigation; list + detail side by side |

- WinUI 3 `NavigationView` switches modes at 641 and 1008 px by default (`CompactModeThresholdWidth`, `ExpandedModeThresholdWidth`); WPF-UI's `NavigationView` has similar properties (**unverified** names in WPF-UI 4.x).
- Set `MinWidth`/`MinHeight` so the window can't be shrunk below a usable layout (e.g. 480 × 400), but not so large that it can't be snapped into a quarter.
- Test: snap into each half and quarter at 100% and 150%; nothing clips, nothing overlaps. Visual references for responsive desktop shells: [[Sleek Desktop App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]].

## Avoiding flicker when showing windows

- Create the window hidden, restore placement, apply the theme (dark title bar, backdrop), *then* show. Showing first and adjusting after causes a visible jump or a white-then-dark flash.
- WPF: set the dark title bar in `SourceInitialized` with `DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE /*20*/, ref 1, 4)` (WPF-UI does this for you).
- Win32 trick for complex windows: `DwmSetWindowAttribute(hwnd, DWMWA_CLOAK /*13*/, ...)` cloaks the window while you lay it out, then uncloak; useful for WinUI 3 windows that resize after first layout (**unverified** side effects on animations).
- Web stacks: hidden window + matching `backgroundColor` + show after first paint ([[Performance and Startup Time for Desktop Apps]]).

## Decision guide

| If… | Then… |
|---|---|
| Normal resizable main window | PMv2 manifest + placement service + `CenterScreen` fallback |
| Tray app with a main window | Close-and-recreate, placement saved on close, `BringToFront` from the tray click |
| Quick-switch popup | Tray-anchored position, `Deactivated` closes it, no placement saving |
| Overlay over games | Click-through, no-activate, toolwindow, anchors per monitor, edit-mode hotkey |
| Custom title bar | WPF-UI `TitleBar`, or WinUI 3 `ExtendsContentIntoTitleBar`. Hand-rolled only with the `HTMAXBUTTON` hook |
| Multi-window app | One placement record per window type, plus per document if needed |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Window opens off-screen | Monitor unplugged, saved pixels on a missing display | `MonitorFromRect(…, MONITOR_DEFAULTTONULL)` check, fall back to centre |
| Window jumps on start | Placement applied after `Show` | Apply in `SourceInitialized` |
| Wrong size on a different-DPI monitor | Placement applied before the DPI change resize | Apply twice, or apply after the first `DpiChanged` |
| Maximised window restores to full-screen size | Saved `ActualWidth` while maximised | Save `rcNormalPosition` from `GetWindowPlacement` |
| Blurry on a 150% monitor | Manifest missing PMv2 | Add `dpiAwareness` PerMonitorV2 |
| Window flashes in the taskbar instead of coming forward | Foreground lock | `AllowSetForegroundWindow` in the second instance; call from the tray click handler |
| Overlay steals focus from the game | Missing `WS_EX_NOACTIVATE` or `ShowActivated` | Add both |
| Overlay invisible in a game | Exclusive fullscreen | Ask users to use borderless mode |
| No snap layouts flyout | No maximise box, or custom title bar without `HTMAXBUTTON` | Keep `CanResize`; add the hit-test hook |
| Tray popup appears behind the taskbar | Used the monitor rect, not the work area | Position within `rcWork` |

## Checklist
- [ ] PMv2 in the manifest. Tested at 100%, 150% and 200% on two monitors with different scales.
- [ ] Placement saved on close and session end, restored in `SourceInitialized`, validated against monitors.
- [ ] Tested: unplug the second monitor, then start the app. It opens on the primary.
- [ ] Tested: maximise, close, reopen, un-maximise. It returns to the user's size.
- [ ] Tray app: close-to-tray toast shown once. Real exit disposes the tray icon.
- [ ] Hot start brings the window to the front (not just flashing).
- [ ] Overlay: click-through, no focus steal, per-monitor anchors, edit mode.
- [ ] Snap layouts flyout appears on maximise hover.

## Worked example
**Goal:** a "quick device" popup for an audio-switcher tray app (pick Speakers, Headset or TV): left-click the tray icon and a small window appears next to the tray, on the monitor that holds the taskbar, correctly sized at any DPI, closes when it loses focus, and never steals focus from a game when it's shown by the hotkey.

**Step 1 — position it from the work area and the cursor.** The taskbar can be on any edge, and the click point tells you which monitor. Use physical pixels from Win32, then convert to DIPs for WPF.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;   // VisualTreeHelper

public static class TrayPopupPlacement
{
    [StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }
    [StructLayout(LayoutKind.Sequential)] struct MONITORINFO { public int cbSize; public RECT rcMonitor, rcWork; public uint dwFlags; }

    [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);
    [DllImport("user32.dll")] static extern nint MonitorFromPoint(POINT p, uint flags);
    [DllImport("user32.dll")] static extern bool GetMonitorInfo(nint hMon, ref MONITORINFO mi);
    const uint MONITOR_DEFAULTTONEAREST = 2;

    public static void PlaceNearTray(Window popup)
    {
        GetCursorPos(out var cursor);
        var mi = new MONITORINFO { cbSize = Marshal.SizeOf<MONITORINFO>() };
        GetMonitorInfo(MonitorFromPoint(cursor, MONITOR_DEFAULTTONEAREST), ref mi);
        RECT mon = mi.rcMonitor, work = mi.rcWork;

        // DPI of that monitor: the popup must already have an HWND (call after SourceInitialized)
        var dpi = VisualTreeHelper.GetDpi(popup);
        double w = popup.ActualWidth * dpi.DpiScaleX, h = popup.ActualHeight * dpi.DpiScaleY;
        const int gap = 12;

        double x, y;
        if (work.Bottom < mon.Bottom)      { x = cursor.X - w / 2; y = work.Bottom - h - gap; } // taskbar bottom
        else if (work.Top > mon.Top)       { x = cursor.X - w / 2; y = work.Top + gap; }        // top
        else if (work.Left > mon.Left)     { x = work.Left + gap;  y = cursor.Y - h / 2; }      // left
        else                               { x = work.Right - w - gap; y = cursor.Y - h / 2; }  // right or auto-hide

        x = Math.Clamp(x, work.Left + gap, work.Right - w - gap);
        y = Math.Clamp(y, work.Top + gap, work.Bottom - h - gap);
        popup.Left = x / dpi.DpiScaleX;   // back to DIPs
        popup.Top  = y / dpi.DpiScaleY;
    }
}
```
(Converting with the popup's current DPI is an approximation when it moves between monitors with different scales; so handle `DpiChanged` and re-run the placement. **Unverified** on every mixed-DPI layout, so test two monitors at 100 % and 150 %.)

**Step 2 — window settings for a popup:** `WindowStyle="None"`, `ResizeMode="NoResize"`, `ShowInTaskbar="False"`, `Topmost="True"`, `SizeToContent="WidthAndHeight"`. Close it on `Deactivated` and on `Esc`.

**Step 3 — two ways to show it.** From a tray click, show and `Activate()` (the user clicked, so taking focus is expected). From the hotkey while a game is focused, show it with `ShowActivated="False"` plus `WS_EX_NOACTIVATE` (section on overlays) so the game keeps input, and auto-close after 2 seconds.

**Step 4 — the settings window remembers where it was.** Use the placement service above: save on `Closing`, restore in `SourceInitialized`, and if the saved monitor is gone, centre on the primary monitor.

**Step 5 — test:** taskbar on each edge, auto-hide taskbar, two monitors at different scales, unplug the second monitor while the settings window is on it, and a borderless game focused when pressing the hotkey.

**Clipboard-history tool variant:** the history popup follows the same placement (or opens at the text caret) but always activates, because the user types to filter it; it closes and clears its search box when it loses focus, then pastes the chosen item into the window that had focus before.

## Worked example 2: a multi-window markdown editor in Electron

**Goal:** each document opens in its own window; windows reopen where they were after restart; new windows cascade instead of stacking exactly on top of each other; snapping works with a custom title bar.

1. **Per-document state.** Store `{ docId, bounds, maximized }` for each open window in one `windows.json` (debounced writes, atomic rename). On start, reopen the last session's documents and validate each window's bounds with `screen.getDisplayMatching` as in the code above.
2. **Cascade new windows.** New window = focused window's normal bounds offset by `+28, +28` px; if that runs off the work area, wrap to the work area's top-left. Never open two windows at the identical position.
3. **Title bar.** `titleBarStyle: 'hidden'` and `titleBarOverlay: { color: '#00000000', symbolColor: '#e6e6e6', height: 36 }` on Windows keeps the system caption buttons (snap layouts on maximise hover); the page draws the tabs and drag region (`-webkit-app-region: drag`, with buttons marked `no-drag`). On macOS use `titleBarStyle: 'hiddenInset'` and leave 78 px for the traffic lights.
4. **Theme sync.** Update `symbolColor` with `win.setTitleBarOverlay()` when the theme changes, so caption buttons stay readable.
5. **Tests:** reopen with the second monitor unplugged; snap two windows side by side at 150%; close all windows (the app quits on Windows/Linux, stays in the Dock on macOS).

## What great looks like

| Area | Acceptance bar |
|---|---|
| Placement | Every resizable window reopens on the same monitor with the user's size; maximised windows reopen maximised and restore to the user's normal size; nothing ever opens off-screen or minimised |
| DPI | Crisp at 100/125/150/200%; moving a window between monitors with different scales re-renders custom content and keeps a sensible size |
| Snap | Hovering the maximise button shows snap layouts, including with custom title bars; snapped halves and quarters lay out without clipping |
| Focus | Hot start and tray clicks bring the window to the front (no taskbar flashing); overlays and hotkey popups never take focus from a game |
| No flicker | Windows appear already themed and placed; no white flash in dark mode |
| Multi-monitor | Display changes (unplug, dock, resolution change) re-validate open windows within a second |
| Overlays | Click-through by default, edit mode on a hotkey, positions stored as anchor + offset per monitor |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Saving `Window.Left/Top/Width/Height` and restoring them blindly | `GetWindowPlacement`/`SetWindowPlacement` (or the stack's equivalent) plus monitor validation |
| Restoring placement after `Show()` | Restore in `SourceInitialized` (WPF) or before activation (WinUI 3), or create hidden first |
| Mixing DIPs and physical pixels | WPF layout = DIPs; Win32 and `AppWindow` = pixels; convert with the window's DPI |
| `SetForegroundWindow` in a loop or `AttachThreadInput` hacks | Respect foreground rules; `AllowSetForegroundWindow` from the instance that got the input |
| `WindowStyle="None"` with no hit-testing | Use WPF-UI `TitleBar`, WinUI 3 `ExtendsContentIntoTitleBar`, Electron `titleBarOverlay`; hand-rolled needs `HTMAXBUTTON` |
| Re-asserting `Topmost` on a timer | Set once; accept that another topmost app may sit above |
| `decorations: false` in Tauri for "a modern look" on Windows | Loses snap layouts and native caption behaviour; keep decorations unless a full custom implementation is planned |
| Fixed `Width="1200" Height="800"` with no minimum or responsive layout | Responsive breakpoints and `MinWidth`/`MinHeight` |

## Pitfalls
- **Saving `Left/Top` in DIPs.** Breaks with mixed DPI. Save physical pixels from Win32.
- **Restoring minimised.** The app "doesn't open" and users report a bug.
- **Forcing focus with `AttachThreadInput` or simulated keypresses.** Fragile and can hang. Use the foreground rules.
- **Assuming `\\.\DISPLAY1` is the same monitor tomorrow.** Treat device names as hints.
- **Topmost overlay re-asserted every 100 ms.** CPU wake-ups and topmost wars.
- **Hiding system caption buttons** in WinUI 3. You lose snap layouts and accessibility of the standard buttons ([[Accessibility for Desktop Apps]]).
- **Writing window state on every `move` event.** Hundreds of disk writes per drag; debounce to 500 ms and write on close.
- **Opening every new window at the same spot.** Users think nothing happened; cascade.
- **Forgetting macOS window conventions** in cross-platform apps: closing the last window doesn't quit, traffic lights on the left ([[macOS and Linux Packaging Basics]]).

## FAQ
**Why does my window open off-screen?** The saved position was on a monitor that's gone or changed resolution. Restore with `SetWindowPlacement` and check the rectangle against current monitors first; fall back to centring.

**DIPs or pixels?** WPF layout uses DIPs; Win32, `GetWindowPlacement` and WinUI 3's `AppWindow` use physical pixels. Save physical pixels and convert at every boundary.

**Do I need Per-Monitor V2 in the manifest?** For WPF, yes, declare it in `app.manifest`. WinUI 3 is per-monitor aware already.

**How do I bring my window to the front from another process?** You can't force it; the second instance calls `AllowSetForegroundWindow(firstPid)` before signalling, and the first restores, shows and activates. See [[Tray Startup Single Instance and Hotkeys]].

**Can an overlay show over a fullscreen game?** Over borderless-windowed games, yes; over exclusive fullscreen, generally no. Make overlays click-through and non-activating. Anti-cheat rules are in [[Overlays, FPS Counters and Anti-Cheat Safety]].

**Why don't Snap Layouts appear on my custom title bar?** The system needs to see a maximise button: keep `WS_MAXIMIZEBOX` and return `HTMAXBUTTON` from `WM_NCHITTEST` over your button, or use the framework's title bar control.

**Close or hide on the X button?** For tray apps, close to tray is fine if it's clear (first-time hint) and the window is actually closed and re-created, not just hidden, to keep memory low.

**Should I restore maximised windows maximised?** Yes, on the monitor they were on if it still exists, but never restore minimised.

**How small should a window be allowed to get?** Small enough to snap into a quarter of a 1080p screen at 150% (about 640 × 360 effective px) if the content can adapt; otherwise a fixed minimum with a responsive single-column layout.

**Does the Tauri window-state plugin handle unplugged monitors?** Test it; if a window can land off-screen, validate with `availableMonitors()` on start and re-centre.

## Unverified / changes fast
- Tauri `focus: false`, window-state plugin off-screen validation; Electron DIP mapping across mixed-DPI moves.
- WPF-UI `NavigationView` threshold property names; `DWMWA_CLOAK` side effects.
- The "call `SetWindowPlacement` twice" mixed-DPI workaround is a community fix, **unverified** on current Windows 11 builds. Test it on a two-monitor, two-scale setup.
- Whether newer Windows App SDK 2.x releases add a built-in window placement persistence API is **unverified**. The Win32 approach here works regardless.
- `WM_NCLBUTTONUP`/`WM_NCMOUSEMOVE` handling for a custom `HTMAXBUTTON` is described from memory (**unverified**).
- `IsWindowArranged` minimum build and WPF-UI 4.x snap layout support are **unverified**.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — EarTrumpet's tray flyout and PowerToys' popups for tray-anchored positioning; Files for a custom title bar with snap layouts.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — focus, dismissal and placement rules for popups and flyouts.
- [[Overlays, Widgets and Desktop Skins Build Guide]] — overlay windows in more depth.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] and [[Cookbook - WPF and WinUI UI Recipes]] — Build Kit recipes for monitor, DPI and window-style calls.
- [[Errors and Fixes - WPF and WinUI]] — DPI and placement errors.
- High DPI desktop development: https://learn.microsoft.com/en-us/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows
- Snap layouts for desktop apps: https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-snap-layout-menu
- `GetMonitorInfo`: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getmonitorinfow

## Sources
- https://learn.microsoft.com/en-us/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows — DPI awareness modes, `WM_DPICHANGED` (general knowledge; not re-fetched 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-getwindowplacement — `WINDOWPLACEMENT`, workspace coordinates (general knowledge)
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setforegroundwindow — foreground rules and `AllowSetForegroundWindow` (general knowledge)
- https://learn.microsoft.com/en-us/windows/apps/desktop/modernize/ui/apply-snap-layout-menu — snap layouts and `HTMAXBUTTON` (general knowledge)
- https://learn.microsoft.com/en-us/windows/windows-app-sdk/api/winrt/microsoft.ui.windowing.appwindow — `AppWindow`, `DisplayArea`, `OverlappedPresenter` (general knowledge)
- https://www.electronjs.org/docs/latest/api/browser-window and https://www.electronjs.org/docs/latest/tutorial/custom-title-bar — bounds, `titleBarOverlay` (general knowledge; not re-fetched 2026-12)
- https://v2.tauri.app/plugin/window-state/ — Tauri window-state plugin (not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/windows/apps/design/controls/navigationview — NavigationView adaptive thresholds (general knowledge)

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — window chrome and responsive shells in polished apps
- [[Cross-Platform Desktop Frameworks Compared]]
- [[Overlays, Widgets and Desktop Skins Build Guide]] — the base overlay window
- [[HDR, Monitors and Multi-Monitor]] — stable monitor identity
- [[Tray Startup Single Instance and Hotkeys]] — tray skeleton, single-instance hand-off
- [[Modern Windows Look and Fluent Design]] — title bars and Mica
- [[Performance and Startup Time for Desktop Apps]] — close-don't-hide for memory
- [[Desktop and Tray App UI References]] · [[App Layout Patterns - Dashboards, Settings and Tray Popups]] · [[Accessibility for Desktop Apps]]
- [[Desktop App Engineering MOC]]
- [[Tabs, Multiple Windows and Docking Layouts in Desktop Apps]] — tab tear-out, floating panes and session restore
