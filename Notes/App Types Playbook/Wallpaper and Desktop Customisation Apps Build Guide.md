---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, wallpaper, desktop-customisation]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build wallpaper and desktop-customisation apps for Windows: per-monitor wallpapers with IDesktopWallpaper, slideshows and scheduling, dark/light theme switching, live (animated) wallpapers behind desktop icons via the WorkerW technique, pausing for fullscreen games and battery, and selling on Steam or the Store."
use-when: ["building a wallpaper changer or scheduler", "setting a different wallpaper per monitor", "building a live or animated wallpaper app", "switching Windows dark and light mode from an app", "planning a desktop theming or customisation product"]
stack: [csharp, dotnet, wpf, win32, com, webview2]
level: intermediate
---

# Wallpaper and Desktop Customisation Apps Build Guide

> [!summary] TL;DR
> - **Static wallpapers per monitor:** the `IDesktopWallpaper` COM interface (`SetWallpaper(monitorId, path)`, `GetMonitorDevicePathAt`, `SetPosition`). `SystemParametersInfo(SPI_SETDESKWALLPAPER)` is the one-liner for "same image everywhere".
> - **Theme switching:** `AppsUseLightTheme` / `SystemUsesLightTheme` under `HKCU\...\Themes\Personalize`, then broadcast `WM_SETTINGCHANGE` with `ImmersiveColorSet`.
> - **Live wallpapers:** a borderless window (video, WebView2 or a shader) re-parented behind the desktop icons using the **WorkerW** technique. It's undocumented and changed in recent Windows 11 builds (**unverified** details) — study Lively Wallpaper's open-source code.
> - **Pause** when a fullscreen app or game runs, on battery, and when the desktop is covered. Users judge these apps on CPU/GPU cost.
> - Proven business: **Wallpaper Engine sells on Steam with Workshop content**; theme packs and a free core are the solo-dev route.

## Use this note when
- You're building a wallpaper changer, day/night scheduler, per-game desktop theme, live wallpaper, or a broader "make Windows look nice" utility.
- Wrong note? Desktop meters and skins (Rainmeter) and widgets are in [[Overlays, Widgets and Desktop Skins Build Guide]]. Display settings (resolution, HDR, colour) are in [[Windows Display Settings Cookbook]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Feature | API / approach | Risk |
|---|---|---|
| Same wallpaper on all monitors | `SystemParametersInfo(SPI_SETDESKWALLPAPER)` | Low |
| Per-monitor wallpaper, fit mode | `IDesktopWallpaper` (documented COM) | Low |
| Built-in slideshow | `IDesktopWallpaper.SetSlideshow` with a shell item array | Low |
| Your own scheduler (sunrise/sunset, per game) | Timer + `IDesktopWallpaper` | Low |
| Dark/light switching | Registry + `WM_SETTINGCHANGE` | Low |
| Accent colour | `HKCU\Software\Microsoft\Windows\DWM` values (from memory) | Medium (undocumented) |
| Lock screen image | WinRT `LockScreen.SetImageFileAsync` (from memory; may need package identity, **unverified**) | Medium |
| Live wallpaper behind icons | WorkerW re-parenting | High (undocumented, breaks on updates) |
| Taskbar/Start tweaks | Third-party mod frameworks (Windhawk, ExplorerPatcher) | High (hooks Explorer; AV and update breakage) |

Stay in the **documented** rows for a paid product; treat the rest as optional extras behind an "experimental" toggle.

## Folder layout
```text
DeskMood/
  src/DeskMood.Core/       # WallpaperService (IDesktopWallpaper), ThemeService, Scheduler, Rules (per game, time)
  src/DeskMood.App/        # WPF tray app, monitor preview, rule editor
  src/DeskMood.Live/       # optional: live wallpaper host (WebView2/video), WorkerW attach
```

---

## Minimal working example 1: per-monitor wallpaper (C#, IDesktopWallpaper)

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct RECT { public int Left, Top, Right, Bottom; }

public enum DesktopWallpaperPosition { Center = 0, Tile = 1, Stretch = 2, Fit = 3, Fill = 4, Span = 5 }

// Only the first methods are declared; COM calls go by vtable order, so the order must match the SDK header.
[ComImport, Guid("B92B56A9-8B55-4E14-9A89-0199BBB6F93B"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IDesktopWallpaper
{
    void SetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string? monitorID, [MarshalAs(UnmanagedType.LPWStr)] string wallpaper);
    [return: MarshalAs(UnmanagedType.LPWStr)] string GetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string? monitorID);
    [return: MarshalAs(UnmanagedType.LPWStr)] string GetMonitorDevicePathAt(uint monitorIndex);
    uint GetMonitorDevicePathCount();
    RECT GetMonitorRECT([MarshalAs(UnmanagedType.LPWStr)] string monitorID);
    void SetBackgroundColor(uint color);
    uint GetBackgroundColor();
    void SetPosition(DesktopWallpaperPosition position);
    DesktopWallpaperPosition GetPosition();
}

[ComImport, Guid("C2CF3110-460E-4FC1-B9D0-8A1C0C9CC4BD")]
public class DesktopWallpaperClass { }

public static class Wallpapers
{
    public static IDesktopWallpaper Create() => (IDesktopWallpaper)new DesktopWallpaperClass();

    public static void SetPerMonitor(IReadOnlyList<string> imagePaths)
    {
        var dw = Create();
        uint count = dw.GetMonitorDevicePathCount();
        for (uint i = 0; i < count; i++)
        {
            string id = dw.GetMonitorDevicePathAt(i);
            RECT r = dw.GetMonitorRECT(id);           // throws for inactive monitors in some setups; catch COMException
            string img = imagePaths[(int)(i % (uint)imagePaths.Count)];
            Console.WriteLine($"Monitor {i}: {r.Right - r.Left}x{r.Bottom - r.Top} -> {img}");
            dw.SetWallpaper(id, Path.GetFullPath(img));
        }
        dw.SetPosition(DesktopWallpaperPosition.Fill);
    }
}
```
- Call from an **STA** thread (the UI thread). Paths must be absolute.
- `GetMonitorRECT` on a disconnected monitor ID can fail; catch `COMException` and skip it.
- `SetWallpaper(null, path)` applies to all monitors.
- The GUIDs are the documented IID/CLSID for `IDesktopWallpaper`/`DesktopWallpaper` as remembered — compare with `ShObjIdl_core.h` before shipping.

### The one-liner (all monitors)
Not run — check before use.
```csharp
[DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
static extern bool SystemParametersInfo(uint uiAction, uint uiParam, string pvParam, uint fWinIni);
const uint SPI_SETDESKWALLPAPER = 0x0014, SPIF_UPDATEINIFILE = 0x01, SPIF_SENDCHANGE = 0x02;

SystemParametersInfo(SPI_SETDESKWALLPAPER, 0, @"C:\Wallpapers\night.jpg", SPIF_UPDATEINIFILE | SPIF_SENDCHANGE);
```

## Minimal working example 2: dark/light switch
Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using Microsoft.Win32;

static class ThemeSwitcher
{
    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint msg, IntPtr wParam, string lParam,
                                                    uint flags, uint timeout, out IntPtr result);
    private static readonly IntPtr HWND_BROADCAST = new(0xFFFF);
    private const uint WM_SETTINGCHANGE = 0x001A, SMTO_ABORTIFHUNG = 0x0002;

    public static void SetLight(bool light)
    {
        using var key = Registry.CurrentUser.OpenSubKey(
            @"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", writable: true)!;
        key.SetValue("AppsUseLightTheme", light ? 1 : 0, RegistryValueKind.DWord);
        key.SetValue("SystemUsesLightTheme", light ? 1 : 0, RegistryValueKind.DWord);
        SendMessageTimeout(HWND_BROADCAST, WM_SETTINGCHANGE, IntPtr.Zero, "ImmersiveColorSet",
                           SMTO_ABORTIFHUNG, 200, out _);
    }
}
```
Pair it with a wallpaper change and Night light or a warmer accent colour for a "night mode" scene ([[Windows Display Settings Cookbook]]). Some apps only re-read the theme on restart; Explorer's taskbar usually follows immediately.

---

## Live wallpapers (advanced, undocumented)

### The WorkerW technique (classic description, from memory)
1. Find the `Progman` window and send it message `0x052C`; Explorer creates a `WorkerW` window between the icons layer (`SHELLDLL_DefView`) and the wallpaper.
2. Enumerate top-level windows; the `WorkerW` that comes **after** the one hosting `SHELLDLL_DefView` is the wallpaper layer.
3. `SetParent(yourWindow, thatWorkerW)` and size your window to the monitor.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

static class DesktopLayer
{
    private delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);
    [DllImport("user32.dll")] private static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lParam);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr FindWindow(string cls, string? name);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string? name);
    [DllImport("user32.dll")] private static extern IntPtr SendMessageTimeout(IntPtr h, uint msg, IntPtr w, IntPtr l, uint flags, uint timeout, out IntPtr res);
    [DllImport("user32.dll")] private static extern IntPtr SetParent(IntPtr child, IntPtr parent);

    public static IntPtr FindWallpaperWorkerW()
    {
        IntPtr progman = FindWindow("Progman", null);
        SendMessageTimeout(progman, 0x052C, IntPtr.Zero, IntPtr.Zero, 0x0000 /* SMTO_NORMAL */, 1000, out _);

        IntPtr workerW = IntPtr.Zero;
        EnumWindows((top, _) =>
        {
            if (FindWindowEx(top, IntPtr.Zero, "SHELLDLL_DefView", null) != IntPtr.Zero)
                workerW = FindWindowEx(IntPtr.Zero, top, "WorkerW", null);
            return true;
        }, IntPtr.Zero);

        // Newer Windows 11 builds reportedly host the layer differently (e.g. under Progman). Fall back to Progman.
        return workerW != IntPtr.Zero ? workerW : progman;
    }

    public static void AttachBehindIcons(IntPtr yourWindow) => SetParent(yourWindow, FindWallpaperWorkerW());
}
```
- **Unverified on 2025–2026 Windows 11 builds.** Reports say the window layout changed around 24H2 and live-wallpaper apps had to adapt. Read **Lively Wallpaper**'s source (open source, C#) for the current approach before shipping.
- Content options: a **video** (Media Foundation / `MediaPlayerElement`), a **WebView2** page (HTML/CSS/WebGL, easy for users to make their own), or a **shader** (D3D/Win2D).
- Explorer restarts destroy the parent; re-attach on the `TaskbarCreated` registered message.

### Being a good citizen
| Situation | Do |
|---|---|
| Fullscreen game or app | Pause. `SHQueryUserNotificationState` returns `QUNS_RUNNING_D3D_FULL_SCREEN` / `QUNS_BUSY` (from memory) or check if the foreground window covers the monitor |
| Desktop fully covered by maximised windows | Pause (nobody sees it) |
| On battery / battery saver | Pause or drop to a still frame (`SystemEvents.PowerModeChanged`, `PowerManager.EnergySaverStatus`) |
| Remote desktop session | Disable |
| Audio in wallpapers | Muted by default |

Measure idle cost with the wallpaper visible and hidden ([[Profiling CPU and Memory]], [[Performance and App Size]]).

---

## Package and publish
- Tray app with a settings window and a monitor-layout preview ([[Tray Utilities and Background Helpers Build Guide]]); signed installer or MSIX ([[Packaging and Installers]]).
- **Steam** (Software category) suits wallpaper apps: Workshop gives users a content library and you a community — Wallpaper Engine is the reference. Needs Steamworks and the Steam Direct fee ([[Steam Tools Build Guide]], [[Where to Sell Desktop Software]]).
- **Microsoft Store**: Lively Wallpaper and TranslucentTB ship there; MSIX gives clean install/uninstall.
- **Content licensing:** only bundle images and videos you have rights to ([[Free Game Assets & Licences]]); user-uploaded content needs a takedown process.

## Updates
Velopack/MSIX auto-update ([[Auto-Update Options]]). Windows feature updates are when undocumented tricks break: test on Insider/Release Preview builds and ship a "safe mode" that falls back to static wallpapers.

---

## Monetise
- **One-time Pro** for scheduling rules, per-game themes, multi-monitor spanning, live wallpapers ([[Pricing Models for Desktop Utilities]]).
- **Theme packs** (wallpaper + accent colour + cursor set + Rainmeter skin) sold separately, or bundled with artists for a revenue share ([[Affiliate and Creator Partnerships]]).
- **Steam with Workshop** for a live-wallpaper engine.

---

## Feature ideas for this type
1. **Sunrise/sunset scenes**: wallpaper + dark mode + accent colour switch on local solar times.
2. **Per-game desktop**: when a game launches, switch wallpaper/theme; restore after ([[Game Detection and Per-Game Profiles]]).
3. **Per-monitor playlists** with different folders and intervals.
4. **Focus mode**: plain dark wallpaper and hidden desktop icons during work blocks.
5. **Live HTML wallpapers** with a WebView2 host and a small JS API (time, CPU, now playing).
6. **Daily wallpaper from a source you're allowed to use** (Bing image of the day, NASA APOD; check their terms).
7. **Palette-from-wallpaper**: extract colours and apply as accent colour and Rainmeter theme ([[Colour & Palette Tools]]).
8. **Stream-safe desktop**: swap to a clean wallpaper and hide icons when OBS starts recording ([[Stream Deck and OBS Plugins Build Guide]]).
9. **Wallpaper tidy-up**: duplicate and low-resolution finder for your wallpaper folder ([[File Utilities Build Guide]]).
10. **Roblox-themed packs** for your game's community, as marketing ([[Roblox Audience and Virality]]).

## Good existing examples to study
- **Wallpaper Engine** (Steam): business model, Workshop, performance settings.
- **Lively Wallpaper** (open source C#): live wallpaper hosting, pause rules, Store packaging.
- **Auto Dark Mode** (open source): theme switching and scheduling done properly.
- **TranslucentTB**, **Windhawk**, **Start11**: how far customisation goes, and the support cost of hooking Explorer.
- **Rainmeter**: desktop skins ([[Overlays, Widgets and Desktop Skins Build Guide]]).

## Pause detection (code)
The "good citizen" table above, as one helper a live-wallpaper host polls every 2 seconds. `SHQueryUserNotificationState` is documented (shellapi.h); the enum values below are from the SDK header as remembered (**unverified**, check `QUERY_USER_NOTIFICATION_STATE`).

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows.Forms;

static class PauseRules
{
    enum QUNS { NotPresent = 1, Busy = 2, RunningD3DFullScreen = 3, PresentationMode = 4, AcceptsNotifications = 5, QuietTime = 6, App = 7 }
    [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out QUNS state);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);
    [StructLayout(LayoutKind.Sequential)] struct RECT { public int Left, Top, Right, Bottom; }

    public static string? WhyPause(Screen monitor)
    {
        if (SHQueryUserNotificationState(out var s) == 0 &&
            s is QUNS.Busy or QUNS.RunningD3DFullScreen or QUNS.PresentationMode)
            return "fullscreen app";
        if (SystemInformation.PowerStatus.PowerLineStatus == PowerLineStatus.Offline) return "on battery";
        if (SystemInformation.TerminalServerSession) return "remote desktop";

        var fg = GetForegroundWindow();
        var cls = new System.Text.StringBuilder(64);
        GetClassName(fg, cls, cls.Capacity);
        if (cls.ToString() is "Progman" or "WorkerW") return null;           // the desktop itself has focus
        if (GetWindowRect(fg, out var r) && Screen.FromHandle(fg).DeviceName == monitor.DeviceName &&
            r.Left <= monitor.Bounds.Left && r.Top <= monitor.Bounds.Top &&
            r.Right >= monitor.Bounds.Right && r.Bottom >= monitor.Bounds.Bottom - 1)
            return "covered by a maximised or fullscreen window";
        return null;
    }
}
```
A maximised window usually stops at the work area (above the taskbar), so "covered" compares with the full bounds minus a pixel and may miss some cases; treat the working area as covered too if you want more aggressive pausing. Show the current reason in the tray tooltip ("Paused: on battery") so users understand why it stopped.

## Worked example
**Build a small real one end to end: "SunScenes", a tray app that switches to a "day" scene at sunrise and a "night" scene at sunset.** A scene = one wallpaper per monitor + light or dark theme. It uses only the documented rows of the decision guide (`IDesktopWallpaper`, the theme registry values) plus a sunrise calculation, so it will not break on Windows updates.

1. Start from the tray template ([[Template - WPF Tray Utility]]); reuse `Wallpapers` and `ThemeSwitcher` from the examples above.
2. Settings JSON at `%LOCALAPPDATA%\SunScenes\settings.json`: latitude and longitude (typed in by the user; no location API needed), a day folder and a night folder.
3. `SolarTimes.For(date, lat, lon)` gives sunrise and sunset in UTC (NOAA-style approximation, good to a couple of minutes).
4. A `PeriodicTimer` ticks every minute and applies the scene that should be active now, only when it differs from the last applied scene. Also re-check on resume from sleep and on `DisplaySettingsChanged` (monitors plugged in).
5. Tray menu: **Day now**, **Night now**, **Auto**, **Exit**. Manual choice holds until the next sunrise/sunset.
6. On first run, save the user's current wallpapers and theme so "Exit and restore" can put them back.

Not run — check before use.
```csharp
// SolarTimes.cs - sunrise/sunset (sun centre at -0.833 degrees), UTC. Polar day/night returns null.
public static class SolarTimes
{
    static double Rad(double d) => d * Math.PI / 180; static double Deg(double r) => r * 180 / Math.PI;

    public static (DateTime SunriseUtc, DateTime SunsetUtc)? For(DateOnly date, double lat, double lon)
    {
        int n = date.DayOfYear;
        double gamma = 2 * Math.PI / 365 * (n - 1);                                  // fractional year at noon
        double eqTime = 229.18 * (0.000075 + 0.001868 * Math.Cos(gamma) - 0.032077 * Math.Sin(gamma)
                         - 0.014615 * Math.Cos(2 * gamma) - 0.040849 * Math.Sin(2 * gamma));   // minutes
        double decl = 0.006918 - 0.399912 * Math.Cos(gamma) + 0.070257 * Math.Sin(gamma)
                    - 0.006758 * Math.Cos(2 * gamma) + 0.000907 * Math.Sin(2 * gamma)
                    - 0.002697 * Math.Cos(3 * gamma) + 0.00148 * Math.Sin(3 * gamma);           // radians
        double cosH = (Math.Cos(Rad(90.833)) / (Math.Cos(Rad(lat)) * Math.Cos(decl))) - Math.Tan(Rad(lat)) * Math.Tan(decl);
        if (cosH is < -1 or > 1) return null;                                        // sun never sets / never rises
        double ha = Deg(Math.Acos(cosH));
        double sunriseMin = 720 - 4 * (lon + ha) - eqTime;                            // minutes after 00:00 UTC
        double sunsetMin = 720 - 4 * (lon - ha) - eqTime;
        var midnight = date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        return (midnight.AddMinutes(sunriseMin), midnight.AddMinutes(sunsetMin));
    }
}
```
Sanity check: London (51.51, -0.13) on 2026-06-21 should give sunrise near 03:43 UTC and sunset near 20:21 UTC; write that as a unit test.

Not run — check before use.
```csharp
// SceneScheduler.cs
public enum Scene { Day, Night }
public sealed record SunSettings(double Lat, double Lon, string DayFolder, string NightFolder);

public sealed class SceneScheduler(SunSettings s, Action<string> log)
{
    Scene? _applied;
    Scene? _manual; DateTime _manualUntilUtc;

    public Scene Wanted(DateTime nowUtc)
    {
        if (_manual is { } m && nowUtc < _manualUntilUtc) return m;
        var t = SolarTimes.For(DateOnly.FromDateTime(nowUtc), s.Lat, s.Lon);
        if (t is null)                                       // polar day or night: guess from the season
        {
            bool northernSummer = nowUtc.Month is >= 4 and <= 9;
            return northernSummer == (s.Lat > 0) ? Scene.Day : Scene.Night;
        }
        return nowUtc >= t.Value.SunriseUtc && nowUtc < t.Value.SunsetUtc ? Scene.Day : Scene.Night;
    }

    public void Force(Scene scene, DateTime nowUtc)
    {
        _manual = scene;
        var t = SolarTimes.For(DateOnly.FromDateTime(nowUtc), s.Lat, s.Lon);
        _manualUntilUtc = t is null ? nowUtc.AddHours(12)
            : nowUtc < t.Value.SunriseUtc ? t.Value.SunriseUtc
            : nowUtc < t.Value.SunsetUtc ? t.Value.SunsetUtc : t.Value.SunriseUtc.AddDays(1);
        _applied = null;                                     // re-apply on next tick
    }

    public void Tick(bool force = false)
    {
        var want = Wanted(DateTime.UtcNow);
        if (!force && want == _applied) return;
        var folder = want == Scene.Day ? s.DayFolder : s.NightFolder;
        var images = Directory.EnumerateFiles(folder)
            .Where(f => f.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase) || f.EndsWith(".png", StringComparison.OrdinalIgnoreCase))
            .OrderBy(f => f).ToList();
        if (images.Count == 0) { log($"No images in {folder}"); return; }
        try
        {
            Wallpapers.SetPerMonitor(images);                // must run on the STA UI thread
            ThemeSwitcher.SetLight(want == Scene.Day);
            _applied = want;
            log($"Applied {want}");
        }
        catch (System.Runtime.InteropServices.COMException e) { log($"Wallpaper failed: 0x{e.HResult:X8}"); }
    }
}
```
Run `Tick` from a `DispatcherTimer` (UI thread, so the COM calls are STA-safe) every 60 s, and call `Tick(force: true)` from `SystemEvents.PowerModeChanged` (Resume) and `SystemEvents.DisplaySettingsChanged`. Solar times are computed in UTC, so daylight-saving changes need no special handling; show local times in the UI with `TimeZoneInfo.ConvertTimeFromUtc`. The polar-day fallback line is a rough guess; most users never hit it.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Cost | Static changer: ~0% CPU and under 40 MB RAM idle. Live wallpaper: paused = ~0% GPU; playing a 1080p video under 5% GPU on a mid-range card; numbers published on the store page |
| Multi-monitor | Mixed DPI, mixed orientation, monitor unplug/replug and sleep/wake all keep the right image on the right screen |
| Reversibility | First run saves the user's original wallpapers, theme and accent; "Restore original desktop" button and uninstall both put them back |
| Speed | Scene switch under 500 ms; large images pre-scaled to monitor resolution and cached (no 50 MB PNGs handed to Explorer each time) |
| Settings UI | Live monitor-layout preview (drawn to scale), drag images onto monitors, per-monitor fit mode, "Apply" is instant |
| Good citizen | Pauses for fullscreen apps, battery, remote sessions, covered desktop; tray tooltip shows why |
| Safety | Only documented APIs in the default mode; undocumented tricks behind an "Experimental" toggle with a safe fallback |
| Content | Every bundled image/video has a recorded licence; user uploads have a report/takedown path |
| Accessibility | Respects "Show animations in Windows" off and reduced motion: live wallpapers fall back to a still frame |

## What the best apps of this type do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Workshop with millions of user wallpapers | Wallpaper Engine | Content library is the moat, not the renderer |
| Wallpaper editor (layers, particles, audio response) | Wallpaper Engine | Creators become marketers |
| Performance presets + per-app pause rules | Wallpaper Engine, Lively | Users switch to you only if games stay smooth |
| Web wallpapers (HTML/WebGL) | Lively | Anyone can make one; easy ecosystem |
| Time-of-day dynamic wallpapers (`.heic` on macOS, `.ddw` themes) | macOS Dynamic Desktop, WinDynamicDesktop | Sun-position sync feels magical |
| Theme switching on a schedule incl. accent and cursors | Auto Dark Mode | One app owns the "look" of the desktop |
| Daily image with info card | Bing Wallpaper, Microsoft's Spotlight | Daily novelty brings users back |
| Palette sync to other apps | pywal (Linux), Material You (Android) | Wallpaper drives the whole colour scheme |
| Lock-screen and login sync | Bing Wallpaper, Android wallpaper apps | Consistency across surfaces |
| Phone wallpaper sync from desktop collection | Wallpaper Engine mobile companion | Cross-device collection |

## Live wallpaper host with WebView2 (WPF)
A borderless window per monitor, a WebView2 page, a tiny JS API, and pause/resume via `TrySuspendAsync`.

Not run — check before use.
```csharp
// LiveWindow.xaml.cs  — NuGet: Microsoft.Web.WebView2
using System.Windows;
using System.Windows.Interop;
using Microsoft.Web.WebView2.Wpf;

public partial class LiveWindow : Window
{
    readonly WebView2 _web = new();
    readonly System.Windows.Forms.Screen _screen;

    public LiveWindow(System.Windows.Forms.Screen screen, string pageFolder)
    {
        _screen = screen;
        WindowStyle = WindowStyle.None; ResizeMode = ResizeMode.NoResize; ShowInTaskbar = false;
        Content = _web;
        Loaded += async (_, _) =>
        {
            var env = await Microsoft.Web.WebView2.Core.CoreWebView2Environment.CreateAsync(
                userDataFolder: Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "DeskMood", "wv2"));
            await _web.EnsureCoreWebView2Async(env);
            var core = _web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("wall.local", pageFolder,
                Microsoft.Web.WebView2.Core.CoreWebView2HostResourceAccessKind.DenyCors);
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.IsMuted = true;                                 // audio off by default
            core.NewWindowRequested += (_, e) => e.Handled = true; // wallpapers cannot open windows
            core.Navigate("https://wall.local/index.html");

            var hwnd = new WindowInteropHelper(this).Handle;
            DesktopLayer.AttachBehindIcons(hwnd);
            PlaceOnScreen(hwnd);
        };
    }

    void PlaceOnScreen(IntPtr hwnd)
    {
        var b = _screen.Bounds;   // physical pixels; parent is the desktop layer, so use SetWindowPos in its coordinates
        NativeMethods.SetWindowPos(hwnd, IntPtr.Zero, b.Left - System.Windows.Forms.SystemInformation.VirtualScreen.Left,
            b.Top - System.Windows.Forms.SystemInformation.VirtualScreen.Top, b.Width, b.Height, 0x0010 /* SWP_NOACTIVATE */);
    }

    public async Task PauseAsync(string reason)
    {
        await _web.CoreWebView2.ExecuteScriptAsync("window.dispatchEvent(new Event('wallpaper-pause'))");
        // Visibility must be hidden before TrySuspendAsync is allowed (WebView2 rule, from memory)
        _web.Visibility = Visibility.Hidden;
        await _web.CoreWebView2.TrySuspendAsync();
    }

    public void Resume()
    {
        _web.CoreWebView2.Resume();
        _web.Visibility = Visibility.Visible;
    }

    public void SendStats(object stats) => _web.CoreWebView2.PostWebMessageAsJson(System.Text.Json.JsonSerializer.Serialize(stats));
}

static class NativeMethods
{
    [System.Runtime.InteropServices.DllImport("user32.dll")]
    public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
}
```
Page side (what wallpaper authors write):
```js
// index.html script — receives { time, cpu, nowPlaying } once a second
window.chrome.webview.addEventListener("message", (e) => render(e.data));
window.addEventListener("wallpaper-pause", () => cancelAnimationFrame(frame));
```
- One shared `CoreWebView2Environment` (same user data folder) for all monitors keeps memory down.
- Cap the frame rate in your page (`requestAnimationFrame` with a 30 fps limiter) and offer a "Max FPS" setting.
- Virtual host mapping keeps wallpapers off the network; deny remote navigation in `NavigationStarting` if pages are user-supplied.

## A content package format (so users and creators can share)
Copy the proven shape: one folder per wallpaper with a manifest.

```json
{
  "schema": 1,
  "id": "aurora-night",
  "title": "Aurora Night",
  "type": "web",              // "image" | "video" | "web" | "dynamic"
  "entry": "index.html",
  "preview": "preview.webp",
  "author": "Creator Name",
  "licence": "CC-BY-4.0",
  "tags": ["night", "calm"],
  "properties": {
    "speed": { "type": "slider", "min": 0.1, "max": 3, "default": 1 },
    "tint":  { "type": "color", "default": "#4FD1C5" }
  }
}
```
Properties become a generated settings panel and are pushed to the page with `PostWebMessageAsJson`. Validate the manifest strictly, size-limit packages, and never execute anything except the sandboxed web page.

## Setting wallpapers on macOS and Linux (cross-platform builds)
Not run — check before use.
```swift
// macOS (Swift): per screen
import AppKit
let url = URL(fileURLWithPath: "/Users/me/Pictures/night.jpg")
for screen in NSScreen.screens {
    try NSWorkspace.shared.setDesktopImageURL(url, for: screen,
        options: [.imageScaling: NSImageScaling.scaleProportionallyUpOrDown.rawValue, .allowClipping: true])
}
```
```bash
# GNOME (light and dark variants)
gsettings set org.gnome.desktop.background picture-uri      "file:///home/me/Pictures/day.jpg"
gsettings set org.gnome.desktop.background picture-uri-dark "file:///home/me/Pictures/night.jpg"
gsettings set org.gnome.desktop.interface color-scheme 'prefer-dark'
# KDE Plasma 6: plasma-apply-wallpaperimage /home/me/Pictures/night.jpg
```
macOS spaces: `setDesktopImageURL` applies to the current Space only (from memory). See [[Mac and Linux Versions of Desktop Tools]].

## Second worked example: Android live wallpaper (mobile, Kotlin)
A different platform with an official live-wallpaper API: `WallpaperService`. This example draws a slowly drifting gradient that follows battery-friendly rules: it stops drawing when not visible and caps at 30 fps.

Not run — check before use.
```kotlin
// GradientWallpaperService.kt
class GradientWallpaperService : WallpaperService() {
    override fun onCreateEngine(): Engine = GradientEngine()

    inner class GradientEngine : Engine() {
        private val handler = Handler(Looper.getMainLooper())
        private var visible = false
        private var t = 0f
        private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        private val drawRunnable = Runnable { drawFrame() }

        override fun onVisibilityChanged(v: Boolean) {
            visible = v
            if (v) drawFrame() else handler.removeCallbacks(drawRunnable)   // no work when hidden
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            visible = false; handler.removeCallbacks(drawRunnable)
        }

        private fun drawFrame() {
            val holder = surfaceHolder
            var canvas: Canvas? = null
            try {
                canvas = holder.lockCanvas() ?: return
                val w = canvas.width.toFloat(); val h = canvas.height.toFloat()
                t += 0.004f
                paint.shader = LinearGradient(0f, 0f, w, h,
                    Color.HSVToColor(floatArrayOf((t * 40) % 360, 0.6f, 0.35f)),
                    Color.HSVToColor(floatArrayOf((t * 40 + 120) % 360, 0.6f, 0.15f)),
                    Shader.TileMode.CLAMP)
                canvas.drawRect(0f, 0f, w, h, paint)
            } finally {
                canvas?.let { holder.unlockCanvasAndPost(it) }
            }
            handler.removeCallbacks(drawRunnable)
            if (visible) handler.postDelayed(drawRunnable, 33)   // ~30 fps
        }
    }
}
```
```xml
<!-- AndroidManifest.xml (inside <application>) -->
<service android:name=".GradientWallpaperService"
         android:label="Drift"
         android:permission="android.permission.BIND_WALLPAPER"
         android:exported="true">
  <intent-filter><action android:name="android.service.wallpaper.WallpaperService" /></intent-filter>
  <meta-data android:name="android.service.wallpaper" android:resource="@xml/wallpaper" />
</service>
<uses-feature android:name="android.software.live_wallpaper" android:required="true" />
<!-- res/xml/wallpaper.xml: <wallpaper xmlns:android="http://schemas.android.com/apk/res/android" android:thumbnail="@drawable/thumb" android:description="@string/desc" /> -->
```
Open the picker for the user with `Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, ComponentName(this, GradientWallpaperService::class.java))`. iOS has no third-party live-wallpaper API; iOS wallpaper apps sell static or Live Photo images the user sets manually ([[Mobile Companion Apps Build Guide]]).

## Image handling that keeps Explorer fast
- Pre-scale each image to the monitor's physical resolution and save as high-quality JPEG in a cache folder; hand Explorer the cached file. Huge PNGs slow every wallpaper refresh and logon.
- Respect EXIF orientation when scaling (phones store rotated images).
- Windows may re-encode wallpapers as JPEG at reduced quality; the registry value `HKCU\Control Panel\Desktop\JPEGImportQuality` (from memory, 0–100) controls it. Mention it in a help page rather than setting it silently.
- HDR monitors: SDR wallpapers can look washed out with HDR on; Windows 11 supports JXR HDR wallpapers (from memory, **unverified** format details).

## Common AI mistakes on wallpaper apps
1. **Calling `IDesktopWallpaper` from a background thread** (MTA): `InvalidCastException` or silent failure.
2. **Declaring the COM interface with methods out of vtable order**; the wrong method gets called.
3. **Live wallpapers that never pause** and burn GPU behind a game.
4. **Hard-coding the WorkerW trick** as if documented, with no fallback or Explorer-restart handling.
5. **Setting the wallpaper every timer tick** even when unchanged, causing flicker and disk writes.
6. **Using DPI-scaled WPF coordinates** to size windows in the desktop layer, which is in physical pixels.
7. **Bundling scraped images** with unclear licences.
8. **Forgetting to restore** the user's original wallpaper and theme on uninstall.
9. **Running WebView2 with remote navigation** allowed for user-supplied wallpapers.
10. **Ignoring reduced-motion and battery-saver** settings.

---

## Pitfalls
- **Relative paths** passed to `SetWallpaper` fail silently or pick the wrong file.
- **MTA thread** COM calls fail; use the UI thread.
- **Monitor IDs change** when monitors are reconnected; match by device path and resolution, fall back gracefully.
- **Undocumented tricks break** on Windows updates (WorkerW, DWM accent values); ship fallbacks.
- **GPU/CPU cost** of live wallpapers: the #1 uninstall reason. Pause aggressively.
- **Hooking Explorer** (taskbar/Start mods) triggers AV and crashes Explorer for everyone if wrong; keep it out of a paid core.
- **Copyrighted wallpapers** in your bundle or "daily" feeds.
- **DPI mismatch**: desktop-layer child windows use physical pixels; compute bounds from `Screen.Bounds`, not WPF units.
- **WebView2 memory** per monitor adds up; share one environment and suspend when hidden.
- **Huge source images** slow logon and Explorer; pre-scale and cache.
- **User-supplied web wallpapers** can phone home; block remote navigation and network by default.

## Checklist
- [ ] Per-monitor wallpaper set and restored; disconnect/reconnect tested
- [ ] Theme switch updates apps and taskbar; restores user's original on uninstall
- [ ] Live wallpaper pauses on fullscreen, battery, covered desktop; re-attaches after Explorer restart
- [ ] Idle CPU/GPU measured and stated on the store page
- [ ] Content rights documented
- [ ] Original desktop saved on first run; "Restore original" and uninstall restore it
- [ ] Images pre-scaled and cached per monitor resolution
- [ ] Live wallpaper: frame cap, suspend when hidden, reduced-motion fallback
- [ ] Content package manifest validated; packages size-limited and sandboxed

## Quick reference
| Thing | Value |
|---|---|
| Per-monitor API | `IDesktopWallpaper` (CLSID `C2CF3110-460E-4FC1-B9D0-8A1C0C9CC4BD`) |
| All-monitor one-liner | `SystemParametersInfo(SPI_SETDESKWALLPAPER = 0x14, ...)` |
| Theme keys | `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize` → `AppsUseLightTheme`, `SystemUsesLightTheme` |
| Theme broadcast | `WM_SETTINGCHANGE` + `"ImmersiveColorSet"` |
| Spawn wallpaper WorkerW | `SendMessageTimeout(Progman, 0x052C, ...)` (undocumented) |

## FAQ
**Which wallpaper APIs are safe to rely on?**
`IDesktopWallpaper`, `SystemParametersInfo(SPI_SETDESKWALLPAPER)` and the Personalize theme registry values are documented and stable. WorkerW, DWM accent values and Explorer hooks are undocumented and break on updates.

**Do I need admin rights?**
No. Wallpapers and theme values are per-user (`HKCU`). Avoid anything that needs admin in a customisation app.

**Can I sell a live-wallpaper app on Steam?**
Yes, Wallpaper Engine does, with Workshop for content. You need Steamworks and the Steam Direct fee ([[Steam Tools Build Guide]]), plus a takedown process for user uploads.

**Why does my live wallpaper vanish after Explorer restarts?**
Its parent window was destroyed. Listen for the registered `TaskbarCreated` message and re-attach.

**How much CPU or GPU is acceptable?**
Near zero when paused and a few percent when visible; publish measured numbers on the store page. Cost is the top uninstall reason.

**Can I use Bing or NASA daily images?**
Only within their terms; many daily-image sources restrict commercial redistribution. Link and attribute, and let users choose sources.

**Does changing the theme affect all apps instantly?**
Explorer and modern apps follow the `WM_SETTINGCHANGE` broadcast; some Win32 apps only re-read the theme on restart.

**Can I change the lock screen too?**
`LockScreen.SetImageFileAsync` exists but may need package identity (**unverified**); treat it as an optional extra.
**Can a live wallpaper react to music or CPU load?**
Yes: the host reads the data (audio loopback via WASAPI, CPU via performance counters) and pushes it to the page with `PostWebMessageAsJson` once or twice a second. Never give the page direct system access.

**Do live wallpapers work on Android and macOS?**
Android has an official `WallpaperService` API. macOS has no public live-wallpaper API; apps place a borderless window at desktop level, which is fragile in a similar way to WorkerW. iOS allows no third-party live wallpapers.

**How do I make dynamic (time-of-day) wallpapers like macOS?**
Store several images with sun-elevation or time tags and switch with the `SolarTimes` scheduler above. WinDynamicDesktop's `.ddw` theme format is a good open reference.

---

## Unverified / changes fast
- WorkerW window structure on Windows 11 24H2/25H2; Lively's current method.
- `LockScreen.SetImageFileAsync` identity requirements; DWM accent registry values; `SHQueryUserNotificationState` values.
- IDesktopWallpaper GUIDs and method order (from memory; check `ShObjIdl_core.h`).
- Search budget ran out before any page for this note could be fetched; all facts are from Win32 knowledge and should be checked.
- WebView2 `TrySuspendAsync` visibility requirement; `JPEGImportQuality` registry value; JXR HDR wallpaper support.
- macOS `setDesktopImageURL` per-Space behaviour; KDE Plasma 6 command name.

## Real-world references
- [[Template - WPF Tray Utility]] — the starter SunScenes is built on.
- [[Reference Repos - Windows Desktop Apps]] — Lively Wallpaper, Auto Dark Mode and TranslucentTB to study.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — COM and window-message interop.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — tray app structure that survives Windows updates.
- `IDesktopWallpaper` interface: https://learn.microsoft.com/windows/win32/api/shobjidl_core/nn-shobjidl_core-idesktopwallpaper
- Lively Wallpaper (open source): https://github.com/lively-community/lively
- NOAA solar calculation details: https://gml.noaa.gov/grad/solcalc/calcdetails.html

## Sources
- No web pages were fetched for this note (the session's search budget was used up). Check Microsoft Learn for `IDesktopWallpaper` and `SystemParametersInfo`, and the Lively Wallpaper and Auto Dark Mode GitHub repositories, before relying on the undocumented parts.
- https://learn.microsoft.com/microsoft-edge/webview2/ — WebView2 host, virtual host mapping, suspend/resume (from memory, not re-fetched).
- https://developer.android.com/reference/android/service/wallpaper/WallpaperService — Android live wallpaper API (from memory).
- https://developer.apple.com/documentation/appkit/nsworkspace/setdesktopimageurl(_:for:options:) — macOS wallpaper API (from memory).
- https://github.com/t1m0thyj/WinDynamicDesktop — time-of-day wallpaper app and `.ddw` format to study.

## Related
- [[Overlays, Widgets and Desktop Skins Build Guide]] · [[Windows Display Settings Cookbook]]
- [[Tray Utilities and Background Helpers Build Guide]]
- [[Modern Windows Look and Fluent Design]] · [[Colour & Palette Tools]]
- [[App Types Playbook MOC]]
