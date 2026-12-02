---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, overlays-widgets]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build always-visible small UIs on Windows: click-through topmost WPF overlays (with edit mode and hide-from-capture), Rainmeter skins, and Windows 11 Widgets Board widgets (Adaptive Cards from a packaged app or PWA)."
use-when: ["building a HUD, timer or info strip over other apps", "making a Rainmeter skin", "adding a Windows 11 Widgets Board widget to an app", "hiding a streamer-only overlay from screen capture", "deciding between overlay, desktop skin and widget"]
stack: [csharp, wpf, winui3, win32, rainmeter, adaptive-cards, windows-app-sdk]
level: intermediate
---

# Overlays, Widgets and Desktop Skins Build Guide

> [!summary] TL;DR
> - **Overlay** = borderless + `AllowsTransparency` + `Topmost` + `WS_EX_TRANSPARENT | WS_EX_LAYERED` for click-through, `WS_EX_TOOLWINDOW` to hide from Alt+Tab. Add an **edit-mode hotkey** to move it.
> - Overlays only show over games in **borderless windowed** mode. Never inject into a game to draw ([[Overlays, FPS Counters and Anti-Cheat Safety]]).
> - `SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE)` hides a window from screen capture and streams (Windows 10 2004+), ideal for streamer-only notes.
> - **Rainmeter skins** are INI files of measures and meters, packaged as `.rmskin`. Cheap to make and good marketing.
> - **Windows 11 widgets** are **Adaptive Cards JSON** served by a **packaged** Win32 app (Windows App SDK `IWidgetProvider`) or a PWA. The Widgets Board is the host; you don't control when it refreshes.

## Use this note when
- You want a small, always-visible UI: a timer over a game, live captions, a now-playing strip, desktop meters, a widget card.
- Wrong note? Game FPS counters and crosshairs carry anti-cheat risk: read [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Game-Adjacent Tools Build Guide]] first. Animated wallpapers and desktop theming are in [[Wallpaper and Desktop Customisation Apps Build Guide]]. Overlays for OBS streams (browser sources) are in [[Streamer Tools Build Guide - Twitch and YouTube]].

Part of [[App Types Playbook MOC]].

---

## The three types

| Type | Where it lives | Examples |
|---|---|---|
| **Overlay / always-on-top widget** | Borderless, transparent, topmost window above other apps (often click-through) | Timer over a game, live captions, now-playing strip, notes HUD |
| **Desktop skin (Rainmeter-style)** | Pinned to the desktop, behind windows | Clock, CPU/GPU meters, launcher dock, weather |
| **Windows 11 widget** | Inside the Widgets Board (Win+W) | Task count, daily stats, server status |

## Decision guide

| If... | Then |
|---|---|
| It must be visible while you use other apps | Overlay (WPF) |
| It should sit on the wallpaper, behind windows | Rainmeter skin, or a WPF window kept at the bottom of the z-order |
| It's a glanceable summary of your app's data | Widgets Board widget |
| Your audience already runs Rainmeter | Rainmeter skin (no compiling, they install `.rmskin`) |
| You need rich animation or 3D | Overlay with WPF/WinUI or a transparent Tauri/Electron window (more RAM) |
| It's drawn on a stream only | OBS browser source, not a desktop overlay |

## Stack per type

| Type | Stack |
|---|---|
| Overlay | **WPF** (easy transparency) or **WinUI 3** (transparency needs more interop). Tauri/Electron work with transparent windows at higher RAM cost |
| Desktop skin | **Rainmeter skin** (INI, optional Lua) or a WPF window pinned to the bottom of the z-order |
| Windows widget | **Packaged Win32 app (Windows App SDK) as a widget provider**, or a **PWA**. UI is **Adaptive Cards JSON**, not XAML or HTML |

---

## Minimal working example 1: click-through overlay (WPF)

**`OverlayWindow.xaml`**

Not run — check before use.
```xml
<Window x:Class="Overlay.OverlayWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        WindowStyle="None" AllowsTransparency="True" Background="Transparent"
        Topmost="True" ShowInTaskbar="False" ResizeMode="NoResize"
        Width="260" Height="70" Left="20" Top="20">
    <Border x:Name="Card" Background="#99000000" CornerRadius="10" Padding="12">
        <TextBlock x:Name="Clock" Foreground="White" FontSize="32" FontWeight="SemiBold"/>
    </Border>
</Window>
```

**`OverlayWindow.xaml.cs`**

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Threading;

namespace Overlay;

public partial class OverlayWindow : Window
{
    private const int GWL_EXSTYLE = -20;
    private const int WS_EX_TRANSPARENT = 0x20, WS_EX_TOOLWINDOW = 0x80, WS_EX_LAYERED = 0x80000;
    private const uint WDA_NONE = 0x0, WDA_EXCLUDEFROMCAPTURE = 0x11;

    [DllImport("user32.dll")] private static extern int GetWindowLong(IntPtr hWnd, int nIndex);
    [DllImport("user32.dll")] private static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
    [DllImport("user32.dll")] private static extern bool SetWindowDisplayAffinity(IntPtr hWnd, uint dwAffinity);

    private IntPtr _hwnd;
    public bool EditMode { get; private set; }

    public OverlayWindow()
    {
        InitializeComponent();
        var timer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
        timer.Tick += (_, _) => Clock.Text = DateTime.Now.ToString("HH:mm:ss");
        timer.Start();
        MouseLeftButtonDown += (_, e) => { if (EditMode && e.ButtonState == MouseButtonState.Pressed) DragMove(); };
    }

    protected override void OnSourceInitialized(EventArgs e)
    {
        base.OnSourceInitialized(e);
        _hwnd = new WindowInteropHelper(this).Handle;
        int ex = GetWindowLong(_hwnd, GWL_EXSTYLE);
        // Clicks pass through to whatever is underneath, and the window is hidden from Alt+Tab.
        SetWindowLong(_hwnd, GWL_EXSTYLE, ex | WS_EX_TRANSPARENT | WS_EX_LAYERED | WS_EX_TOOLWINDOW);
    }

    // Call from a global hotkey (see Tray Startup Single Instance and Hotkeys).
    public void ToggleEditMode()
    {
        EditMode = !EditMode;
        int ex = GetWindowLong(_hwnd, GWL_EXSTYLE);
        ex = EditMode ? ex & ~WS_EX_TRANSPARENT : ex | WS_EX_TRANSPARENT;
        SetWindowLong(_hwnd, GWL_EXSTYLE, ex);
        Card.BorderBrush = EditMode ? Brushes.DeepSkyBlue : null;
        Card.BorderThickness = new Thickness(EditMode ? 2 : 0);
        if (!EditMode) SavePosition();
    }

    // Hide from OBS, Discord screen share and screenshots (the user still sees it).
    public void SetHiddenFromCapture(bool hidden) =>
        SetWindowDisplayAffinity(_hwnd, hidden ? WDA_EXCLUDEFROMCAPTURE : WDA_NONE);

    private void SavePosition()
    {
        // Persist Left/Top plus the monitor's device name so it reopens on the same screen.
    }
}
```
- A click-through window can't be dragged, hence the edit-mode toggle.
- `WDA_EXCLUDEFROMCAPTURE` needs Windows 10 version 2004 or later; older builds only support `WDA_MONITOR` (shows black). It doesn't protect against a phone camera, so don't sell it as security.
- On 64-bit, `GetWindowLongPtr`/`SetWindowLongPtr` are the strictly correct functions; the 32-bit versions work for extended styles because they fit in 32 bits.

### Overlay positioning and DPI
- Store position **per monitor** (device name + relative offset), not absolute pixels.
- Declare **PerMonitorV2** DPI awareness in `app.manifest` and handle `DpiChanged` ([[HDR, Monitors and Multi-Monitor]]).
- Offer anchors (top-left, top-right...) instead of free placement only; it survives resolution changes.

---

## Minimal working example 2: Rainmeter clock and CPU skin

Save as `Documents\Rainmeter\Skins\MyClock\MyClock.ini`, then refresh Rainmeter and load it.

Not run — check before use.
```ini
[Rainmeter]
Update=1000

[Metadata]
Name=MyClock
Author=you
Version=1.0

[MeasureTime]
Measure=Time
Format=%H:%M

[MeasureCPU]
Measure=CPU

[MeterTime]
Meter=String
MeasureName=MeasureTime
FontSize=36
FontColor=255,255,255,230
AntiAlias=1

[MeterCPU]
Meter=String
MeasureName=MeasureCPU
Y=6R
FontSize=12
FontColor=200,200,200,200
Text=CPU %1%
AntiAlias=1
```
`DynamicVariables=1` is needed on a section whose options reference other measures' values at runtime (`[MeasureName]` syntax). See the Rainmeter manual.

### Rainmeter building blocks
| Piece | What it does |
|---|---|
| `[Variables]` | Shared values (`#FontColor#` style references inside the INI) |
| `@Resources\` folder | Fonts, images, include files shared by the skin's variants |
| Measures | `Time`, `CPU`, `PhysicalMemory`, `FreeDiskSpace`, `NetIn/NetOut`, `WebParser`, `Plugin`, `Script` (Lua) |
| Meters | `String`, `Image`, `Bar`, `Line`, `Roundline`, `Histogram`, `Shape` |
| Mouse actions | `LeftMouseUpAction=["https://example.com"]` or `[!SetVariable ...]` bangs |
| Plugins | C/C++ or C# DLLs that add measures (e.g. reading data your app exposes) |

**Feeding your app's data to Rainmeter:** the simplest bridge is your app writing a small JSON or text file (or serving `http://localhost:<port>/stats`) that a `WebParser` measure reads every few seconds.

---

## Minimal working example 3: Windows widget card (Adaptive Card template)

The widget provider returns a **template** plus **data** JSON to the Widgets host:

Not run — check before use.
```json
{
  "type": "AdaptiveCard",
  "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
  "version": "1.5",
  "body": [
    { "type": "TextBlock", "text": "${title}", "weight": "Bolder" },
    { "type": "TextBlock", "text": "${count} tasks left today", "size": "ExtraLarge" }
  ],
  "actions": [ { "type": "Action.Execute", "title": "Refresh", "verb": "refresh" } ]
}
```
Data: `{ "title": "Today", "count": 4 }`. Design and preview cards in the Adaptive Cards Designer.

### Provider sketch (C#, Windows App SDK)
The provider is a **packaged** app that implements `IWidgetProvider` (namespace `Microsoft.Windows.Widgets.Providers`, names from memory — check the SDK reference) and is registered as an out-of-process COM server in `Package.appxmanifest`.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using Microsoft.Windows.Widgets.Providers;

[ComVisible(true)]
[Guid("00000000-0000-0000-0000-000000000000")] // YOUR unique CLSID, same as in the manifest
internal sealed class TasksWidgetProvider : IWidgetProvider
{
    private const string Template = """{ "type": "AdaptiveCard", "version": "1.5", "body": [ { "type": "TextBlock", "text": "${count} tasks left" } ], "actions": [ { "type": "Action.Execute", "title": "Refresh", "verb": "refresh" } ] }""";

    public void CreateWidget(WidgetContext widgetContext) => Push(widgetContext.Id);
    public void DeleteWidget(string widgetId, string customState) { /* forget stored state */ }
    public void OnActionInvoked(WidgetActionInvokedArgs args)
    {
        if (args.Verb == "refresh") Push(args.WidgetContext.Id);
    }
    public void OnWidgetContextChanged(WidgetContextChangedArgs args) => Push(args.WidgetContext.Id); // size changed
    public void Activate(WidgetContext widgetContext) => Push(widgetContext.Id);   // board is visible
    public void Deactivate(string widgetId) { /* stop timers */ }

    private static void Push(string widgetId)
    {
        int count = 4; // read from your app's core
        var options = new WidgetUpdateRequestOptions(widgetId)
        {
            Template = Template,
            Data = $$"""{ "count": {{count}} }""",
        };
        WidgetManager.GetDefault().UpdateWidget(options);
    }
}
```
You also need: a COM class factory registered with `CoRegisterClassObject` at startup, and manifest entries for a `com:ComServer` and a `uap3:AppExtension` named `com.microsoft.windows.widgets` listing the widget definitions (sizes, icons, display name). Copy those from Microsoft's widget provider sample rather than writing them by hand. A **web widget provider** (PWA) declares widgets in the web app manifest and must also implement `IWidgetResourceProvider` for resource requests (packaged route). Today the **Widgets Board is the only widget host**.

---

## Package and publish
- **Overlay app:** normal installer or MSIX ([[Packaging and Installers]]), usually with a tray icon ([[Tray Utilities and Background Helpers Build Guide]]).
- **Rainmeter skin:** bundle as `.rmskin` with Rainmeter's built-in "Create .rmskin package" tool (from memory). Share on DeviantArt, the Rainmeter forums, r/Rainmeter or your site.
- **Windows widget:** ships *inside* your packaged app (MSIX), so publish via the Microsoft Store or sideloaded MSIX. A PWA widget is declared in the web app manifest ([[Web Apps and PWAs Build Guide]]).

## Updates
- Overlay and widget: they update with the app (Velopack/MSIX, [[Auto-Update Options]]).
- Rainmeter: no built-in auto-update for skins; post a new `.rmskin` and note the version in `[Metadata]`.

---

## Monetise
- **Overlays:** sell the app (one-time Pro), with themes and layouts as Pro features.
- **Rainmeter skins:** almost always free. Donations and Patreon-style skin packs are realistic, and skins market a paid app.
- **Widgets:** a free widget is a retention feature of a paid app, not a product on its own.

---

## Feature ideas for this type
1. **Focus HUD**: click-through strip with the current task and a Pomodoro countdown, hidden from capture during screen sharing.
2. **Hardware meter skin**: CPU/GPU temps from your app exposed to Rainmeter, or a WPF desktop widget.
3. **Live captions overlay**: speech-to-text of game or party audio ([[Voice and Vision Features]]).
4. **Stream-safe notes**: teleprompter overlay with `WDA_EXCLUDEFROMCAPTURE`, visible to you only.
5. **Widgets Board card**: "Focus: 2 sessions today, 50 min left, 6-day streak."
6. **Now-playing strip**: reads Windows media session (`GlobalSystemMediaTransportControlsSessionManager`) and shows the track.
7. **Meeting timer**: a small countdown pinned to a monitor corner.
8. **Daily goals skin**: Rainmeter meter fed from your Obsidian daily note's tasks.
9. **Ping and packet-loss HUD** for online games (reads only your own network, nothing from the game).
10. **Calendar glance widget**: next event and travel time.

## Good existing examples to study
- **Rainmeter** skins on DeviantArt (Mond, Elegance 2) for layout ideas.
- **PowerToys "Always On Top"** and **Crop And Lock** for window-style tricks.
- **Discord overlay / Xbox Game Bar** widgets for in-game UX (but they use sanctioned hooks you shouldn't copy).
- **Microsoft widget provider samples** (Windows App SDK samples repo).

## Worked example
**Build a small real one end to end: "NowPlaying HUD", a click-through strip that shows the current track from any media app (Spotify, browser, Windows Media Player) in a corner of a chosen monitor.** It fills in the empty `SavePosition` from example 1 with anchor-based, per-monitor placement, and adds a tray toggle for hide-from-capture so streamers can keep it off stream.

1. Start from example 1 (WPF overlay). Set the TFM to `net10.0-windows10.0.19041.0` so the WinRT media APIs are available, plus `<UseWindowsForms>true</UseWindowsForms>` for `Screen` and `NotifyIcon`.
2. Read the media session with `GlobalSystemMediaTransportControlsSessionManager` (no permission needed).
3. Place the window by **anchor + monitor device name + margin**, recomputed on display changes and DPI changes.
4. Tray menu: Edit position (toggles edit mode), Anchor (four corners), Hide from capture, Exit.
5. Test: play a song in Spotify and in a YouTube tab; unplug the second monitor; switch scaling from 100% to 150%; share the screen in Discord with "Hide from capture" on.

Not run — check before use.
```csharp
// MediaWatcher.cs
using Windows.Media.Control;

public sealed class MediaWatcher
{
    GlobalSystemMediaTransportControlsSessionManager? _mgr;
    public event Action<string?>? Changed;   // "Artist – Title", or null when nothing plays

    public async Task StartAsync()
    {
        _mgr = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
        _mgr.CurrentSessionChanged += (_, _) => _ = PushAsync();
        _mgr.SessionsChanged += (_, _) => _ = PushAsync();
        await PushAsync();
    }

    GlobalSystemMediaTransportControlsSession? _hooked;
    async Task PushAsync()
    {
        var s = _mgr?.GetCurrentSession();
        if (s != _hooked)
        {
            if (_hooked is not null) { _hooked.MediaPropertiesChanged -= OnProps; _hooked.PlaybackInfoChanged -= OnPlayback; }
            _hooked = s;
            if (s is not null) { s.MediaPropertiesChanged += OnProps; s.PlaybackInfoChanged += OnPlayback; }
        }
        if (s is null) { Changed?.Invoke(null); return; }
        var playing = s.GetPlaybackInfo().PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
        if (!playing) { Changed?.Invoke(null); return; }
        var p = await s.TryGetMediaPropertiesAsync();
        Changed?.Invoke(string.IsNullOrWhiteSpace(p.Artist) ? p.Title : $"{p.Artist} – {p.Title}");
    }

    void OnProps(GlobalSystemMediaTransportControlsSession s, MediaPropertiesChangedEventArgs e) => _ = PushAsync();
    void OnPlayback(GlobalSystemMediaTransportControlsSession s, PlaybackInfoChangedEventArgs e) => _ = PushAsync();
}
```
Events arrive on a thread-pool thread: marshal with `Dispatcher.Invoke` before touching WPF controls.

Not run — check before use.
```csharp
// Placement.cs - anchor + monitor, survives resolution, DPI and monitor changes
using System.Windows;
using Forms = System.Windows.Forms;

public enum Anchor { TopLeft, TopRight, BottomLeft, BottomRight }
public sealed record Placement(string MonitorDevice, Anchor Anchor, double MarginDip);

public static class PlacementHelper
{
    public static void Apply(Window w, Placement p)
    {
        var screen = Forms.Screen.AllScreens.FirstOrDefault(s => s.DeviceName == p.MonitorDevice) ?? Forms.Screen.PrimaryScreen!;
        var src = PresentationSource.FromVisual(w);
        double sx = src?.CompositionTarget.TransformToDevice.M11 ?? 1, sy = src?.CompositionTarget.TransformToDevice.M22 ?? 1;
        // WorkingArea is in device pixels; WPF Left/Top are DIPs. Mixed-DPI setups need the target monitor's scale
        // (GetDpiForMonitor); using the window's current scale is a simplification (unverified for all layouts).
        var wa = screen.WorkingArea;
        double left = wa.Left / sx, top = wa.Top / sy, right = wa.Right / sx, bottom = wa.Bottom / sy;
        w.Left = p.Anchor is Anchor.TopLeft or Anchor.BottomLeft ? left + p.MarginDip : right - w.ActualWidth - p.MarginDip;
        w.Top  = p.Anchor is Anchor.TopLeft or Anchor.TopRight   ? top + p.MarginDip  : bottom - w.ActualHeight - p.MarginDip;
    }

    // After the user drags in edit mode: snap to the nearest corner of the monitor the window is on.
    public static Placement FromCurrent(Window w, double margin = 16)
    {
        var hwnd = new System.Windows.Interop.WindowInteropHelper(w).Handle;
        var screen = Forms.Screen.FromHandle(hwnd);
        var src = PresentationSource.FromVisual(w);
        double sx = src?.CompositionTarget.TransformToDevice.M11 ?? 1;
        var centreX = (w.Left + w.ActualWidth / 2) * sx; var centreY = (w.Top + w.ActualHeight / 2) * sx;
        bool rightHalf = centreX > screen.WorkingArea.Left + screen.WorkingArea.Width / 2.0;
        bool bottomHalf = centreY > screen.WorkingArea.Top + screen.WorkingArea.Height / 2.0;
        var anchor = (rightHalf, bottomHalf) switch
        { (false, false) => Anchor.TopLeft, (true, false) => Anchor.TopRight, (false, true) => Anchor.BottomLeft, _ => Anchor.BottomRight };
        return new Placement(screen.DeviceName, anchor, margin);
    }
}
```

Wiring in the overlay window:

Not run — check before use.
```csharp
// in OverlayWindow constructor (after InitializeComponent) - Not run, check before use
var media = new MediaWatcher();
media.Changed += text => Dispatcher.Invoke(() =>
{
    Clock.Text = text ?? "";
    Visibility = text is null ? Visibility.Hidden : Visibility.Visible;   // hide when nothing plays
});
Loaded += async (_, _) => { await media.StartAsync(); PlacementHelper.Apply(this, Settings.Placement); };
Microsoft.Win32.SystemEvents.DisplaySettingsChanged += (_, _) => Dispatcher.Invoke(() => PlacementHelper.Apply(this, Settings.Placement));
DpiChanged += (_, _) => PlacementHelper.Apply(this, Settings.Placement);
// SavePosition(): Settings.Placement = PlacementHelper.FromCurrent(this); Settings.Save();
```
Give the `TextBlock` `TextTrimming="CharacterEllipsis"` and a `MaxWidth`, because track titles get long. Unhook `SystemEvents.DisplaySettingsChanged` on close; static events leak windows otherwise. The card background `#99000000` (60% black) keeps white text readable over bright games.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Cost | Overlay updating once a second: under 0.5% CPU, under 80 MB RAM (WPF) and no measurable FPS drop in a game at 144 Hz; animated overlays capped at 30–60 fps |
| Interaction | Click-through by default; edit mode via hotkey **and** tray menu (hotkeys get forgotten); snapping to corners and edges; reset-position command for off-screen recovery |
| Placement | Anchor + monitor + margin survives resolution, DPI, monitor unplug and taskbar moves; never opens off-screen |
| Legibility | Text readable over both bright snow maps and dark caves: semi-opaque plate or shadow, 4.5:1 contrast, user-adjustable opacity and scale |
| Privacy | Hide-from-capture toggle on anything personal; no data leaves the PC without opt-in |
| Game safety | No injection; competitive-mode kill switch; onboarding says "use borderless windowed" |
| Widgets | Adaptive Card templates tested at small/medium/large in light and dark Widgets Board themes; data refresh only when the board is active |
| Skins | `.rmskin` installs cleanly; variables in `@Resources\Variables.inc` so users can re-theme without editing meters |
| Accessibility | Respects Windows "Show animations" and text scaling; works with high-contrast themes or offers a high-contrast style |

## What the best apps of this type do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Widget gallery in one overlay host | Xbox Game Bar, NVIDIA app overlay | One hotkey reveals everything, then disappears |
| Pinned mini-widgets that stay after the host closes | Xbox Game Bar (pin), Discord overlay (pinned chat) | Let users choose what stays visible |
| Per-game layouts | MSI Afterburner/RTSS, Discord overlay | Overlays are context-specific |
| Drag-and-drop layout editor | Rainmeter skins with config tools, Game Bar | Users want control without editing INI files |
| Suites with a consistent theme | Rainmeter "Mond", "Elegance 2" | Visual cohesion sells skins |
| Glanceable data with tap-through | iOS/macOS WidgetKit, Windows widgets | Widgets show, the app does |
| Interactive widgets (buttons, toggles) | iOS 17+ WidgetKit, Windows widgets `Action.Execute` | Small actions without opening the app |
| Hide from capture / streamer mode | Discord streamer mode, OBS-aware tools | Streamers are a large overlay audience |
| Live captions / translation overlay | Windows Live Captions, third-party caption apps | Accessibility overlays have broad, loyal audiences |

## Cross-platform overlay with Tauri 2 (transparent, click-through)
When the overlay must also run on macOS/Linux, or the UI is web-based. RAM is higher than WPF (WebView), CPU is fine if the page is light.

Not run — check before use.
```json
// src-tauri/tauri.conf.json (excerpt)
{
  "app": {
    "macOSPrivateApi": true,
    "windows": [{
      "label": "overlay", "url": "overlay.html",
      "width": 320, "height": 80, "x": 24, "y": 24,
      "decorations": false, "transparent": true, "alwaysOnTop": true,
      "skipTaskbar": true, "resizable": false, "shadow": false, "focus": false
    }]
  }
}
```
```rust
// src-tauri/src/lib.rs
use tauri::Manager;

#[tauri::command]
fn set_edit_mode(window: tauri::WebviewWindow, edit: bool) -> Result<(), String> {
    window.set_ignore_cursor_events(!edit).map_err(|e| e.to_string())   // click-through when not editing
}

pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![set_edit_mode])
        .setup(|app| {
            let w = app.get_webview_window("overlay").unwrap();
            w.set_ignore_cursor_events(true)?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```
```css
/* overlay.html */
html, body { background: transparent; margin: 0; }
.card { background: rgba(0,0,0,.6); color: #fff; border-radius: 10px; padding: 12px; font: 600 28px system-ui; }
body.edit .card { outline: 2px solid #38BDF8; cursor: move; }
```
Dragging in edit mode: call `getCurrentWindow().startDragging()` on `mousedown`. Transparent windows on macOS need `macOSPrivateApi: true` (blocks Mac App Store submission, from memory) and on Linux depend on the compositor. See [[Mac and Linux Versions of Desktop Tools]].

## Feeding Rainmeter from your app (WebParser)
Your app serves `http://127.0.0.1:7781/stats.json` (`{"cpu":12,"gpuTemp":61}`); the skin reads it with a regex:

Not run — check before use.
```ini
[MeasureStats]
Measure=WebParser
URL=http://127.0.0.1:7781/stats.json
UpdateRate=5
RegExp=(?siU)"cpu":(\d+).*"gpuTemp":(\d+)
OnConnectErrorAction=[!SetOption MeterCPU Text "App not running"][!UpdateMeter MeterCPU][!Redraw]

[MeasureCPU]
Measure=WebParser
URL=[MeasureStats]
StringIndex=1

[MeasureGPU]
Measure=WebParser
URL=[MeasureStats]
StringIndex=2

[MeterCPU]
Meter=String
MeasureName=MeasureCPU
MeasureName2=MeasureGPU
Text=CPU %1%  GPU %2°C
FontColor=#FontColor#
DynamicVariables=1
AntiAlias=1
```
`UpdateRate=5` with `Update=1000` means one request every 5 seconds. Keep the JSON key order fixed because the regex depends on it, or expose plain text lines.

## Second worked example: iPhone home-screen widget with WidgetKit (mobile)
A different platform and project: an iOS app (for example a habit tracker or a companion to a Discord bot) shows "3 of 5 habits done" on the home screen and lock screen, with an interactive "Done" button (iOS 17+). WidgetKit is the iOS/macOS equivalent of Windows widgets: a timeline of snapshots, rendered by the system.

Not run — check before use.
```swift
// HabitWidget.swift — Widget extension target; App Group "group.com.example.habits" shared with the app
import WidgetKit
import SwiftUI
import AppIntents

struct HabitEntry: TimelineEntry { let date: Date; let done: Int; let total: Int }

struct Provider: TimelineProvider {
    let store = UserDefaults(suiteName: "group.com.example.habits")!
    func placeholder(in context: Context) -> HabitEntry { .init(date: .now, done: 2, total: 5) }
    func getSnapshot(in context: Context, completion: @escaping (HabitEntry) -> Void) { completion(current()) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<HabitEntry>) -> Void) {
        let midnight = Calendar.current.startOfDay(for: .now.addingTimeInterval(86_400))
        completion(Timeline(entries: [current()], policy: .after(midnight)))   // reset at midnight; app calls reloadAllTimelines() on change
    }
    func current() -> HabitEntry { .init(date: .now, done: store.integer(forKey: "done"), total: max(store.integer(forKey: "total"), 1)) }
}

struct MarkDoneIntent: AppIntent {
    static var title: LocalizedStringResource = "Mark next habit done"
    func perform() async throws -> some IntentResult {
        let s = UserDefaults(suiteName: "group.com.example.habits")!
        s.set(min(s.integer(forKey: "done") + 1, s.integer(forKey: "total")), forKey: "done")
        return .result()                                  // WidgetKit reloads the widget after the intent
    }
}

struct HabitView: View {
    let entry: HabitEntry
    @Environment(\.widgetFamily) var family
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Habits").font(.caption).foregroundStyle(.secondary)
            Text("\(entry.done)/\(entry.total)").font(.system(size: 34, weight: .bold, design: .rounded))
            ProgressView(value: Double(entry.done), total: Double(entry.total))
            if family != .accessoryRectangular {
                Button(intent: MarkDoneIntent()) { Label("Done", systemImage: "checkmark") }
                    .disabled(entry.done >= entry.total)
            }
        }
        .containerBackground(.fill.tertiary, for: .widget)
    }
}

@main
struct HabitWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HabitWidget", provider: Provider()) { HabitView(entry: $0) }
            .configurationDisplayName("Habits")
            .description("Today's progress.")
            .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular])
    }
}
```
Rules that transfer to every widget platform: widgets show a snapshot, not live UI; refresh budgets are limited (the system decides); keep data in a shared store the app writes; deep-link taps into the app (`widgetURL`). Android's equivalent is Jetpack Glance (`GlanceAppWidget`).

## Common AI mistakes on overlays and widgets
1. **Re-asserting `Topmost` in a fast timer**, causing focus stealing and flicker.
2. **Using `WS_EX_TRANSPARENT` without `WS_EX_LAYERED`**, so clicks do not pass through.
3. **Forgetting an edit mode**, leaving a click-through window the user can never move.
4. **Absolute pixel positions** that put the overlay off-screen after a monitor change.
5. **Hooking DirectX/Vulkan** to draw "properly" over exclusive fullscreen.
6. **Writing widget UI in XAML or HTML** for the Windows Widgets Board instead of Adaptive Cards.
7. **Refreshing widgets on a tight timer** while the board is closed (`Deactivate` means stop).
8. **Large animated transparent WPF windows**, which are expensive layered windows.
9. **Rainmeter skins with `Update=16`** for smooth meters, burning CPU for every user.
10. **Treating hide-from-capture as a security feature.**

---

## Pitfalls
- **Exclusive fullscreen games draw over your overlay.** Overlays show reliably only in **borderless windowed**. Say so in onboarding.
- **Anti-cheat:** a separate topmost window is the safest technique; injecting into a game's renderer is not ([[Anti-Cheat Compatibility Checklist]]).
- **DPI and multi-monitor:** save positions per monitor and handle DPI changes ([[HDR, Monitors and Multi-Monitor]]).
- **Transparency costs.** WPF `AllowsTransparency` uses slower layered rendering. Keep overlays small; avoid animations at 144 Hz.
- **Topmost wars:** other topmost windows can cover yours. Don't re-assert topmost every 100 ms.
- **Rainmeter update rate:** `Update=1000` is plenty; faster wastes CPU.
- **Widgets can't run arbitrary UI.** Only what Adaptive Cards express, and the host decides when to ask for updates.
- **Widget provider must be packaged.** An unpackaged exe can't register as a provider (sparse packages may work, **unverified**).
- **No reset-position command**: users with changed monitor layouts lose the overlay off-screen.
- **Tauri/Electron transparency** varies by OS and compositor; test on each target.
- **Widget data races**: the app and widget write shared storage at once; use one writer or atomic replace.
- **Mac App Store** rejects private-API transparency flags (from memory, **unverified**).

## Checklist
- [ ] Click-through by default, edit mode via hotkey, position saved per monitor
- [ ] Hide-from-capture option for anything personal
- [ ] "Use borderless windowed" note in onboarding for games
- [ ] CPU/GPU cost measured with the overlay visible
- [ ] Competitive-mode kill switch closes all overlays ([[Game-Adjacent Tools Build Guide]])
- [ ] Rainmeter `.rmskin` tested on a clean install
- [ ] Widget templates checked in the Adaptive Cards Designer at each size
- [ ] Reset-position and opacity/scale settings
- [ ] Overlay FPS impact measured in a real game at high refresh rate
- [ ] Widget refresh stops on `Deactivate`; templates checked in light and dark board themes
- [ ] Rainmeter skin variables in an include file for easy re-theming

## Quick reference
| Thing | Value |
|---|---|
| Click-through styles | `WS_EX_TRANSPARENT (0x20) \| WS_EX_LAYERED (0x80000)` |
| Hide from Alt+Tab | `WS_EX_TOOLWINDOW (0x80)` |
| Hide from capture | `SetWindowDisplayAffinity(hwnd, 0x11)` |
| Rainmeter skins folder | `Documents\Rainmeter\Skins\` |
| Widgets Board | Win+W |
| Widget card format | Adaptive Cards 1.5 template + data JSON |

## FAQ
**Will an overlay get me banned in games?**
A separate topmost window that never touches the game process is the safest technique, but some competitive games and tournaments ban any overlay. Offer a competitive-mode kill switch and never inject ([[Anti-Cheat Compatibility Checklist]]).

**Why can't I see my overlay over a game?**
The game is in exclusive fullscreen. Ask users to switch to borderless windowed; do not hook the renderer to force it.

**Does `WDA_EXCLUDEFROMCAPTURE` hide it from every recorder?**
From Windows capture APIs used by OBS (window and display capture), Discord, Teams and Snipping Tool on Windows 10 2004+, yes. It does not stop hardware capture cards or phone cameras.

**How much CPU does a WPF overlay use?**
Very little if it updates once a second; layered transparent windows get expensive with animations or large sizes. Measure with Task Manager while a game runs ([[Performance Budgets and Measurement Recipes]]).

**Can I sell Rainmeter skins?**
You can ask for donations or sell packs, but the community expects free skins; skins work best as marketing for a paid app. Respect font and image licences inside `@Resources`.

**Do Windows 11 widgets need the Microsoft Store?**
They must ship in a packaged app (MSIX), which can be Store or sideloaded. A PWA can also declare widgets through its manifest.

**Can I put a widget on the desktop instead of the Widgets Board?**
Not with the Widgets API; the board is the only host. For desktop placement use Rainmeter or a WPF window at the bottom of the z-order.

**Is reading "now playing" private data?**
It is local and needs no permission, but it reveals what the user listens to; never send it anywhere without an explicit option.
**Can I use the Xbox Game Bar instead of my own overlay?**
Yes: Game Bar widgets are UWP/WinUI apps that appear in the Game Bar overlay with a sanctioned in-game presence. See [[Xbox Game Bar Widget Build Guide]].

**What is the cross-platform option?**
Tauri 2 or Electron transparent, always-on-top windows with click-through (`set_ignore_cursor_events` / `setIgnoreMouseEvents`). More RAM than WPF; behaviour varies on Linux compositors.

**Do Windows widgets support buttons?**
Yes, through Adaptive Card `Action.Execute` with a `verb` your provider handles in `OnActionInvoked`. Inputs (toggles, text) exist in Adaptive Cards 1.5 but check which elements the Widgets Board renders.

---

## Unverified / changes fast
- Widgets Board changes in 2025–2026 (redesigns, lock-screen widgets) were not checked this session; the "only host" statement comes from the widget docs.
- Exact `IWidgetProvider` member names and manifest element names (from memory; copy from the official sample).
- Rainmeter's `.rmskin` packager location and the current Rainmeter version.
- Whether sparse-package apps can be widget providers.
- Tauri 2 window option names (`macOSPrivateApi`, `focus`) and Mac App Store implications.
- WidgetKit interactive intents details (iOS 17+), refresh budget behaviour.
- Rainmeter WebParser options (`OnConnectErrorAction`) and current Rainmeter version.

## Real-world references
- [[Template - WPF Tray Utility]] — the host process for most overlays.
- [[Cookbook - WPF and WinUI UI Recipes]] — transparent windows, styles and DPI handling.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — window style and display affinity signatures.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — overlay and HUD projects to study.
- `SetWindowDisplayAffinity`: https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity
- Rainmeter manual: https://docs.rainmeter.net/manual/
- Widget providers (Windows App SDK): https://learn.microsoft.com/windows/apps/develop/widgets/widget-providers

## Sources
- https://learn.microsoft.com/windows/apps/design/widgets — widget design, Adaptive Cards.
- https://learn.microsoft.com/windows/apps/develop/widgets/widget-providers — packaged widget providers.
- https://learn.microsoft.com/windows/apps/develop/widgets/web-widget-providers — PWA widgets, `IWidgetResourceProvider`.
- https://learn.microsoft.com/en-gb/microsoft-edge/progressive-web-apps-chromium/how-to/widgets — PWA widget manifest.
- https://forum.rainmeter.net/viewtopic.php?p=222102 — Rainmeter forum (DynamicVariables usage).
- https://en.wikipedia.org/wiki/Rainmeter — background.
- No new pages were fetched this session for `SetWindowDisplayAffinity`; values are from Win32 knowledge (**check** the Win32 docs).
- https://v2.tauri.app/reference/javascript/api/namespacewindow/ — Tauri window API incl. ignore cursor events (from memory, not re-fetched).
- https://developer.apple.com/documentation/widgetkit — WidgetKit timelines and App Intents buttons (from memory).
- https://docs.rainmeter.net/manual/measures/webparser/ — WebParser measure (from memory).

## Related
- [[System Monitors and Hardware Tools Build Guide]] — sensor data for HUDs and widgets (PDH, LibreHardwareMonitor, no WinRing0)
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Anti-Cheat Compatibility Checklist]] · [[Game-Adjacent Tools Build Guide]]
- [[Wallpaper and Desktop Customisation Apps Build Guide]] — wallpapers and desktop theming
- [[Tray Utilities and Background Helpers Build Guide]] · [[HDR, Monitors and Multi-Monitor]]
- [[Web Apps and PWAs Build Guide]] — PWA widgets
- [[App Types Playbook MOC]]
