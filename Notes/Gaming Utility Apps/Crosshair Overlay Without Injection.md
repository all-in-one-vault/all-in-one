---
created: 2026-11-28
updated: 2026-12-01
tags: [app-building, gaming-utility, overlays, crosshair]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Building a crosshair overlay as a tiny external click-through window (WinForms layered window with UpdateLayeredWindow, or WPF), centred per monitor with correct DPI, toggled by hotkey, with presets, fairness rules and the exclusive-fullscreen and latency limits — never touching the game; plus capture exclusion (WDA_EXCLUDEFROMCAPTURE) and its anti-cheat nuance, rendering-path choice and an Electron variant."
use-when: ["adding a custom crosshair feature to a gaming utility", "drawing anything small and centred over a borderless game", "making a per-pixel-alpha click-through window in WinForms", "deciding whether a crosshair feature is allowed in a given game or tournament"]
stack: [csharp, dotnet, winforms, wpf, win32, gdi]
level: intermediate
verified: 2026-11-28
---

# Crosshair Overlay Without Injection

> [!summary] TL;DR
> - A crosshair is a **small (e.g. 64×64) topmost, layered, transparent, toolwindow, no-activate window** centred on the game's monitor. Nothing is loaded into the game.
> - Best rendering for WinForms: draw into a 32-bit premultiplied ARGB bitmap and push it with **`UpdateLayeredWindow`** (true per-pixel alpha, no flicker). WPF `AllowsTransparency` works too but costs more CPU.
> - Centre on the **game window's client area** on its monitor, in physical pixels (per-monitor DPI V2).
> - Works over **borderless/windowed**, not true exclusive fullscreen. Keep the window tiny so the game can stay in independent flip.
> - **Fairness:** some games, leagues and tournaments ban external crosshairs. Ship a per-game toggle, an "off in competitive titles" default list and a clear warning.

## Use this note when
- You're building a crosshair, a centre dot, or any small static overlay.

Read instead: [[Overlays, FPS Counters and Anti-Cheat Safety]] for general overlay design and anti-cheat background; [[Overlays, Widgets and Desktop Skins Build Guide]] for desktop widgets.

## Design

```mermaid
flowchart LR
  FW[ForegroundWatcher: game in front, borderless?] --> P[Placement: game client rect centre on its monitor]
  HK[Hotkey toggle / cycle preset] --> V[Visibility]
  PR[Preset: shape, size, gap, thickness, colour, outline, opacity] --> R[Renderer: ARGB bitmap]
  R --> W[Layered window: UpdateLayeredWindow]
  P --> W
  V --> W
```

**Rules**
1. Show only when a profile enables it **and** the game is in front **and** it looks borderless/windowed. Hide on alt-tab (no crosshair on the desktop).
2. Never steal focus, never take clicks (`WS_EX_TRANSPARENT | WS_EX_NOACTIVATE`).
3. Re-centre on `EVENT_SYSTEM_MOVESIZEEND`, `WM_DISPLAYCHANGE` and DPI changes — not on a timer.
4. Redraw only when the preset changes. A static image costs nothing per frame.

## Code: WinForms layered crosshair window

Not run — check before use.
```csharp
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public sealed record CrosshairPreset(string Name, int Size = 64, int Gap = 4, int Length = 10, int Thickness = 2,
    Color? ColorOverride = null, bool Dot = true, bool Outline = true, float Opacity = 1f)
{
    public Color Color => ColorOverride ?? Color.FromArgb(255, 0, 255, 128);
}

public sealed class CrosshairWindow : Form
{
    const int WS_EX_LAYERED = 0x80000, WS_EX_TRANSPARENT = 0x20, WS_EX_TOOLWINDOW = 0x80,
              WS_EX_TOPMOST = 0x8, WS_EX_NOACTIVATE = 0x08000000;
    const int ULW_ALPHA = 0x2; const byte AC_SRC_OVER = 0, AC_SRC_ALPHA = 1;

    [StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }
    [StructLayout(LayoutKind.Sequential)] struct SIZE { public int W, H; }
    [StructLayout(LayoutKind.Sequential, Pack = 1)] struct BLENDFUNCTION { public byte Op, Flags, Alpha, Format; }

    [DllImport("user32.dll", SetLastError = true)]
    static extern bool UpdateLayeredWindow(IntPtr hwnd, IntPtr hdcDst, ref POINT ptDst, ref SIZE size, IntPtr hdcSrc,
                                           ref POINT ptSrc, int key, ref BLENDFUNCTION blend, int flags);
    [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h);
    [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h, IntPtr dc);
    [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr dc);
    [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
    [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc, IntPtr obj);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr obj);

    private CrosshairPreset _preset;

    public CrosshairWindow(CrosshairPreset preset)
    {
        _preset = preset;
        FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; StartPosition = FormStartPosition.Manual;
        TopMost = true;
    }

    protected override CreateParams CreateParams
    {
        get { var cp = base.CreateParams;
              cp.ExStyle |= WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_TOPMOST | WS_EX_NOACTIVATE;
              return cp; }
    }
    protected override bool ShowWithoutActivation => true;

    /// Centre on a point in physical screen pixels (the game's client-area centre).
    public void ShowAt(Point centre)
    {
        using var bmp = Render(_preset);
        Push(bmp, new Point(centre.X - bmp.Width / 2, centre.Y - bmp.Height / 2));
        if (!Visible) Show();
    }

    public void SetPreset(CrosshairPreset p) => _preset = p;

    private static Bitmap Render(CrosshairPreset p)
    {
        var bmp = new Bitmap(p.Size, p.Size, PixelFormat.Format32bppPArgb);
        using var g = Graphics.FromImage(bmp);
        g.SmoothingMode = SmoothingMode.None;                  // crisp pixels; antialiasing blurs thin lines
        g.Clear(Color.Transparent);
        int c = p.Size / 2, t = p.Thickness;
        var col = Color.FromArgb((int)(255 * Math.Clamp(p.Opacity, 0.1f, 1f)), p.Color);
        using var fill = new SolidBrush(col);
        using var outline = new SolidBrush(Color.FromArgb(col.A, 0, 0, 0));
        Rectangle[] arms =
        {
            new(c - t / 2, c - p.Gap - p.Length, t, p.Length),   // top
            new(c - t / 2, c + p.Gap, t, p.Length),              // bottom
            new(c - p.Gap - p.Length, c - t / 2, p.Length, t),   // left
            new(c + p.Gap, c - t / 2, p.Length, t),              // right
        };
        foreach (var r in arms)
        {
            if (p.Outline) g.FillRectangle(outline, Rectangle.Inflate(r, 1, 1));
            g.FillRectangle(fill, r);
        }
        if (p.Dot)
        {
            var d = new Rectangle(c - t / 2, c - t / 2, t, t);
            if (p.Outline) g.FillRectangle(outline, Rectangle.Inflate(d, 1, 1));
            g.FillRectangle(fill, d);
        }
        return bmp;
    }

    private void Push(Bitmap bmp, Point topLeft)
    {
        IntPtr screen = GetDC(IntPtr.Zero), mem = CreateCompatibleDC(screen);
        IntPtr hBmp = bmp.GetHbitmap(Color.FromArgb(0)), old = SelectObject(mem, hBmp);
        try
        {
            var size = new SIZE { W = bmp.Width, H = bmp.Height };
            var src = new POINT(); var dst = new POINT { X = topLeft.X, Y = topLeft.Y };
            var blend = new BLENDFUNCTION { Op = AC_SRC_OVER, Alpha = 255, Format = AC_SRC_ALPHA };
            UpdateLayeredWindow(Handle, screen, ref dst, ref size, mem, ref src, 0, ref blend, ULW_ALPHA);
        }
        finally { SelectObject(mem, old); DeleteObject(hBmp); DeleteDC(mem); ReleaseDC(IntPtr.Zero, screen); }
    }
}
```

### Finding the centre (client area, physical pixels)

Not run — check before use.
```csharp
[DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out RECT r);
[DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref POINT p);
[StructLayout(LayoutKind.Sequential)] struct RECT { public int L, T, R, B; }
[StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }

/// Requires the process to be per-monitor DPI aware (V2) so coordinates are physical pixels.
static System.Drawing.Point ClientCentre(IntPtr gameHwnd)
{
    GetClientRect(gameHwnd, out var r);
    var p = new POINT { X = (r.R - r.L) / 2, Y = (r.B - r.T) / 2 };
    ClientToScreen(gameHwnd, ref p);
    return new System.Drawing.Point(p.X, p.Y);
}
```

Use the **client** centre, not the monitor centre: windowed games with a title bar have their aim point below the screen centre. Offer a manual X/Y nudge (±20 px) for games whose aim point isn't the exact centre.

### WPF alternative

`WindowStyle=None`, `AllowsTransparency=True`, `Background=Transparent`, `Topmost=True`, `ShowInTaskbar=False`, `ShowActivated=False`, plus the extended styles from [[Overlays, FPS Counters and Anti-Cheat Safety]]. Draw with `Path`/`Rectangle` elements and `SnapsToDevicePixels=True`. Keep the window the crosshair's size. WPF's layered path is software-composited, so it uses more CPU than the GDI version (general WPF behaviour; measure).

## Preset model and UX
- Fields: shape (cross, dot, circle, T), size, gap, arm length, thickness, colour, outline, opacity, X/Y offset.
- Colour presets with high contrast against common maps: green `#00FF80`, cyan `#00FFFF`, magenta `#FF00FF`, yellow `#FFFF00`; always offer a 1 px black outline for colour-blind users and bright scenes.
- Editor: live preview over a screenshot of the user's game (captured with WGC; see [[Launchers, Capture and Integrations]]).
- Hotkeys: toggle and cycle presets (`RegisterHotKey`, [[Hotkeys, Audio, Input and RGB]]).
- Import/export presets as small JSON; many games have share codes for their *in-game* crosshair — point users there first.

## Fairness, rules and anti-cheat

| Topic | Guidance |
|---|---|
| Anti-cheat | An external window doesn't touch the game, so it's in the same category as any always-on-top app. No vendor guarantees this; don't claim "safe" |
| Game rules | Some games' terms or competitive rules treat external crosshairs as an unfair advantage (especially for games that hide the crosshair on purpose, e.g. snipers without scope) — check per title |
| Tournaments / leagues | Often ban any third-party overlay; default the feature **off** for titles you list as competitive |
| Marketing | Say "accessibility and comfort aid for windowed/borderless games", never "aim advantage" |
| Exclusive fullscreen | Won't show; tell users to switch to borderless rather than trying to draw inside the game |

## Pixel-exact centring

The aim point of most shooters is the centre of the render target, which is the centre of the client area. Getting a crosshair to sit on exactly the right pixel has three traps:

1. **Even vs odd sizes.** A 1920-wide client area has no single centre pixel: the centre falls between columns 959 and 960. `ClientCentre` above returns 960 (integer division of the width, plus the left edge). With `Size = 64` and `Thickness = 2`, the vertical arm covers bitmap columns 31–32 and the bitmap's column 32 lands on screen column 960, so the arm covers 959–960: centred on the true centre line. With `Thickness = 1` the arm covers only column 32 → screen 960, which is half a pixel right of the true centre. For 1-px or 3-px arms, use an **odd** window size (65) and odd thickness, and accept the half-pixel bias on even resolutions, or offer the ±1 px nudge.
2. **Stretched or letterboxed resolutions.** A game running 1280×960 stretched on a 1920×1080 borderless display still aims at the centre of the screen, but a game that letterboxes inside its window also aims at the centre of the window. Both are the client-area centre, so `ClientCentre` is still right. The arm *lengths* are in screen pixels, not game pixels, so a crosshair looks smaller in stretched 4:3 than the in-game one. Offer size presets rather than trying to match game units.
3. **Negative coordinates.** A monitor to the left of or above the primary has negative virtual-screen coordinates. `ClientToScreen` handles this; never clamp positions to `>= 0`.

DPI: the crosshair window and the game must be measured in the same units. Declare Per-Monitor V2 for the whole app (WinForms: `<ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>` in the `.csproj`, or `Application.SetHighDpiMode(HighDpiMode.PerMonitorV2)` before the first window). Then `GetClientRect`/`ClientToScreen` and `UpdateLayeredWindow` all work in physical pixels and no conversion is needed. `GetDpiForWindow(gameHwnd)` tells you the game's monitor DPI if you want to scale arm length with it (an option, off by default: most players want the same pixel size everywhere).

## More shapes

The renderer above draws a cross and a dot. Circles and T-shapes are the next most requested. Circles need antialiasing or they look jagged, which is the opposite of the crisp-arms rule, so draw them with `SmoothingMode.AntiAlias` and a 1.5–2 px pen, and keep straight arms crisp.

Not run — check before use.
```csharp
public enum CrosshairShape { Cross, Dot, Circle, T, CircleDot }

static void DrawCircle(Graphics g, int c, int radius, float penWidth, Color col, bool outline)
{
    var old = g.SmoothingMode;
    g.SmoothingMode = SmoothingMode.AntiAlias;
    var rect = new RectangleF(c - radius, c - radius, radius * 2, radius * 2);
    if (outline) using (var o = new Pen(Color.FromArgb(col.A, 0, 0, 0), penWidth + 2)) g.DrawEllipse(o, rect);
    using (var p = new Pen(col, penWidth)) g.DrawEllipse(p, rect);
    g.SmoothingMode = old;
}

// T-shape: the cross without the top arm (common in CS-style configs).
static IEnumerable<Rectangle> TArms(int c, int t, int gap, int len) => new[]
{
    new Rectangle(c - t / 2, c + gap, t, len),          // bottom
    new Rectangle(c - gap - len, c - t / 2, len, t),    // left
    new Rectangle(c + gap, c - t / 2, len, t),          // right
};
```

Keep the bitmap size at least `2 × (gap + length + outline) + 2` so nothing clips; compute it from the preset rather than trusting `Size`.

## Worked example

Goal: add a per-game crosshair to a HUD overlay app that already keeps per-game profiles (audio device, FPS readout position and so on). The crosshair lives in the same profile as those settings, shows only while that game is in front and borderless, follows the game window if it moves, and is off by default for competitive titles.

### Step 1 — store presets in the profile as plain JSON

`System.Drawing.Color` doesn't serialise nicely. Store colour as a hex string and convert at render time.

Not run — check before use.
```csharp
// src/HudOverlay.Core/Profiles/CrosshairSettings.cs
using System.Drawing;
using System.Globalization;

public sealed record CrosshairSettings
{
    public bool Enabled { get; init; } = false;            // off unless the user turns it on for this game
    public CrosshairShape Shape { get; init; } = CrosshairShape.Cross;
    public int Gap { get; init; } = 4;
    public int Length { get; init; } = 10;
    public int Thickness { get; init; } = 2;
    public string ColorHex { get; init; } = "#00FF80";     // `#00FF80`
    public bool Outline { get; init; } = true;
    public float Opacity { get; init; } = 1f;
    public int OffsetX { get; init; }                        // manual nudge, -20..20
    public int OffsetY { get; init; }

    public Color ToColor() =>
        ColorHex.Length == 7 && ColorHex[0] == '#' &&
        int.TryParse(ColorHex.AsSpan(1), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int rgb)
            ? Color.FromArgb(255, (rgb >> 16) & 0xFF, (rgb >> 8) & 0xFF, rgb & 0xFF)
            : Color.FromArgb(255, 0, 255, 128);

    public CrosshairPreset ToPreset()
    {
        int size = 2 * (Gap + Length + 2) + 1;                // odd, never clips
        return new CrosshairPreset("profile", size, Gap, Length, Thickness, ToColor(),
                                   Dot: Shape is CrosshairShape.Dot or CrosshairShape.CircleDot,
                                   Outline: Outline, Opacity: Opacity);
    }
}
```

The profile record (see [[Per-Game Profile Data Model and UI]]) gains one property: `public CrosshairSettings Crosshair { get; init; } = new();`. Old profile files without the property load with the default (off), so no migration is needed.

### Step 2 — a controller that owns visibility and placement

The controller listens to three WinEvents, all out-of-context: `EVENT_SYSTEM_FOREGROUND` (`0x0003`), `EVENT_SYSTEM_MOVESIZEEND` (`0x000B`) and `EVENT_OBJECT_LOCATIONCHANGE` (`0x800B`, filtered to the game's `hwnd` and `OBJID_WINDOW = 0`, because some games resize themselves without a move/size loop).

Not run — check before use.
```csharp
// src/HudOverlay.Overlay/CrosshairController.cs
public sealed class CrosshairController : IDisposable
{
    private readonly CrosshairWindow _window = new(new CrosshairPreset("init"));
    private readonly FeaturePolicy _policy;
    private IntPtr _gameHwnd;
    private CrosshairSettings? _current;

    public CrosshairController(FeaturePolicy policy) => _policy = policy;

    /// Called by the foreground watcher after the profile engine picked a profile.
    public void OnForeground(IntPtr hwnd, string exePath, CrosshairSettings settings, bool looksBorderless)
    {
        bool allowed = _policy.For(exePath).Crosshair;      // false in anti-cheat titles mode / competitive list
        if (!settings.Enabled || !allowed || !looksBorderless) { Hide(); return; }
        _gameHwnd = hwnd;
        if (!Equals(_current, settings)) { _window.SetPreset(settings.ToPreset()); _current = settings; }
        Place();
    }

    /// Called for EVENT_SYSTEM_MOVESIZEEND / EVENT_OBJECT_LOCATIONCHANGE on _gameHwnd, WM_DISPLAYCHANGE, WM_DPICHANGED.
    public void OnGameMoved(IntPtr hwnd) { if (hwnd == _gameHwnd && _current is not null) Place(); }

    public void OnBackground() => Hide();                   // any other window came to the front

    public void Toggle() { if (_window.Visible) Hide(); else if (_current is not null) Place(); }

    private void Place()
    {
        var c = WindowGeometry.ClientCentre(_gameHwnd);
        _window.ShowAt(new System.Drawing.Point(c.X + _current!.OffsetX, c.Y + _current.OffsetY));
    }

    private void Hide() { if (_window.Visible) _window.Hide(); }

    public void Dispose() => _window.Dispose();
}
```

`ShowAt` re-renders the bitmap each time. That's fine for move events (a few per second at most); if you add a slider in the editor, cache the rendered `Bitmap` per preset and only call `UpdateLayeredWindow` with the new position.

### Step 3 — "looks borderless" without touching the game

Use only window metadata: the window has no `WS_CAPTION` (`0x00C00000`) and its window rect equals its monitor rect from `GetMonitorInfo`. Combine with `SHQueryUserNotificationState`: if it returns `QUNS_RUNNING_D3D_FULL_SCREEN` (`3`), the crosshair won't be visible, so show a one-time tip ("Switch to borderless to use the crosshair") instead. Windowed games (with a caption) are allowed too; the client-centre maths handles the title bar.

### Step 4 — hotkeys

Register two hotkeys with `RegisterHotKey` on the tray app's message window: toggle (default `Ctrl+Alt+X`) and next preset (`Ctrl+Alt+C`). Use `MOD_NOREPEAT` (`0x4000`) so holding the keys doesn't spam toggles. If registration fails with `ERROR_HOTKEY_ALREADY_REGISTERED` (`1409`), show which combo clashed and let the user pick another; see [[Hotkeys, Audio, Input and RGB]].

### Step 5 — the competitive default list

Ship `competitive-titles.json` (same format as the anti-cheat titles list). When a game on that list gets a new profile, `Crosshair.Enabled` stays false and the editor shows: "This game's competitive rules may not allow third-party crosshairs. Turning this on is your choice." The user can still enable it for casual play; you never decide for them, but you never enable it for them either.

### Step 6 — leak and placement tests

- Loop `SetPreset` + `ShowAt` 1,000 times and read `GetGuiResources(GetCurrentProcess(), GR_GDIOBJECTS = 0)` before and after; the count must return to the starting value (±2).
- Snapshot tests for `Render`: render each preset to a PNG and compare with a stored golden image, so a refactor can't move arms by a pixel without you noticing.
- Manual: 1920×1080 at 100 %, 2560×1440 at 150 % on a second monitor placed to the *left* of the primary (negative X), and a windowed 1280×720 game with a title bar.

## What great looks like

An AI-built crosshair feature is done when every line below can be ticked by a person or a test, not just "it draws a cross".

| Area | Acceptance bar | How to check |
|---|---|---|
| Isolation | No handle to the game process is ever opened; no DLL, hook or driver involved | Process Explorer handle list for your exe while the game runs; the CI forbidden-API scan from [[Anti-Cheat Compatibility Checklist]] |
| Placement | Within ±1 px of the client-area centre at 100 %, 125 %, 150 % and 175 % scaling, on primary and on a monitor with negative coordinates | Screenshot the game with WGC and measure; golden-image tests |
| Presentation | The game stays in `Hardware: Independent Flip` or `Hardware Composed: Independent Flip` with the crosshair visible (on GPUs that support MPO) | PresentMon `PresentMode` column, 30 s capture with and without the crosshair |
| CPU / memory | ~0 % CPU when idle (no timers); under ~25 MB private bytes for the overlay part; GDI object count flat | Task Manager details, `GetGuiResources` loop test |
| Input | Clicks, scroll and raw mouse input reach the game; the game never loses focus when the crosshair shows, hides or changes preset | Hold a key in game while toggling 50 times; nothing stutters or alt-tabs |
| Lifecycle | Hidden within one foreground event of alt-tab, game exit, lock screen, UAC prompt or sleep; restored on return | Manual script below |
| Rules | Off by default for titles on the competitive list; warning text visible in the editor; never auto-enabled | Unit test on the profile defaults |
| Accessibility | Colour presets readable for the three common colour-vision types; outline option; size presets for 1080p, 1440p and 4K; keyboard-only editor | Simulate with a colour-blindness filter; tab through the editor |
| Recording | The user chooses whether the crosshair appears in clips and streams (see below), and the default is stated in the UI | Record with Game Bar and OBS display capture |

Manual lifecycle script (2 minutes): start game borderless → toggle on → alt-tab to desktop (gone) → back (back) → Win+L and unlock (back, centred) → move the window to the other monitor in windowed mode (follows) → change DPI scaling of that monitor while running (re-centres) → quit game (gone, not left on the desktop).

## Keeping the crosshair in or out of recordings

Windows 10 version 2004 and later let a window exclude itself from screen capture with `SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE)` (`0x00000011`). The window stays visible on the monitor but is left out of captures that go through the normal capture paths (Windows Graphics Capture, Desktop Duplication, `BitBlt` of the screen). Older builds only support `WDA_MONITOR` (`0x1`), which draws the window as black in captures.

Not run — check before use.
```csharp
[DllImport("user32.dll", SetLastError = true)]
static extern bool SetWindowDisplayAffinity(IntPtr hWnd, uint affinity);
const uint WDA_NONE = 0x0, WDA_EXCLUDEFROMCAPTURE = 0x11;

/// Call after the window handle exists (e.g. in OnHandleCreated). Returns false on builds older than 2004.
public bool SetHiddenFromCapture(bool hide)
{
    if (!OperatingSystem.IsWindowsVersionAtLeast(10, 0, 19041)) return false;
    return SetWindowDisplayAffinity(Handle, hide ? WDA_EXCLUDEFROMCAPTURE : WDA_NONE);
}
```

Decision guide:

| User wants | Setting | Note |
|---|---|---|
| Clips that look like the real game | Hidden from capture **on** | Viewers don't see a crosshair the game didn't draw |
| A tutorial or coaching video that shows the crosshair | Hidden from capture **off** (default) | Simplest; what the user sees is recorded |
| A streamer who wants the crosshair visible to viewers only via OBS | Off, and let OBS capture the display | Game capture (hooked) never sees external windows anyway |

**Anti-cheat nuance.** Hiding windows from capture is also a technique cheats use to keep wallhack overlays out of anti-cheat screenshots. Some anti-cheats take screenshots for review. A crosshair that is invisible to those screenshots but visible to the player is exactly the pattern a reviewer distrusts. Keep the default **off**, never turn it on automatically in titles with anti-cheat, and say in the settings text what it does. This is a judgement call, not a published rule from any vendor — **unverified** how any specific anti-cheat treats `WDA_EXCLUDEFROMCAPTURE` windows.

## Choosing a rendering path

| Path | Best for | Idle cost | Notes |
|---|---|---|---|
| GDI+ bitmap + `UpdateLayeredWindow` (this note) | Static crosshair, any .NET app | Near zero (redraw only on change) | Simplest; exact per-pixel alpha |
| WPF `AllowsTransparency` window | App already WPF, simple shapes | Low, but software composited | Fine for a 65×65 window; avoid for large or animated overlays |
| DirectComposition + D3D11 swap chain for composition (`CreateSwapChainForComposition`, `DXGI_ALPHA_MODE_PREMULTIPLIED`) | Animated reticles, hit markers, high-refresh effects | Low; GPU composited | More code; the right path when the overlay must update every frame |
| WinUI 3 window with transparent backdrop | New WinUI apps | Unverified | Transparent, click-through WinUI windows need Win32 interop; **verify** on the current Windows App SDK |
| Electron/Chromium transparent window | App already Electron | High (a Chromium renderer, often 80–150 MB) | Works (second example below), but heavy for a static image |

Rule of thumb: a crosshair that only changes when the user edits it should never run a render loop. If a design calls for animation (a dynamic reticle that reacts to firing), that needs the game's state, which an external tool cannot know without reading input or memory, so the feature is out of scope for an anti-cheat-safe tool.

## Second worked example: crosshair in an Electron desktop app

Context: a cross-platform game companion built with Electron (stats, settings, Discord status) wants a simple crosshair on Windows. It already ships Chromium, so a second transparent `BrowserWindow` is acceptable. The same rules apply: tiny window, click-through, never focus, hidden when the game is not in front.

Not run — check before use.
```js
// main/crosshair.js  (Electron main process)
const { BrowserWindow, screen } = require('electron');

const SIZE = 65; // odd, so a 1-px or 3-px arm has a true centre column

function createCrosshairWindow() {
  const win = new BrowserWindow({
    width: SIZE, height: SIZE,
    frame: false, transparent: true, resizable: false, movable: false,
    focusable: false,          // never takes focus from the game
    skipTaskbar: true, show: false, hasShadow: false,
    alwaysOnTop: true,
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false }
  });
  win.setAlwaysOnTop(true, 'screen-saver');     // highest z-level Electron offers
  win.setIgnoreMouseEvents(true);              // click-through
  win.setContentProtection(false);             // true = hidden from capture (WDA_EXCLUDEFROMCAPTURE on Windows 10 2004+)
  win.loadFile('crosshair.html');              // a static SVG; no scripts needed
  return win;
}

/** centre is the game's client-area centre in physical pixels (from a native helper or the foreground watcher). */
function showAt(win, centrePx) {
  // Electron positions windows in DIPs. Convert from physical pixels using the display under that point.
  const dip = screen.screenToDipPoint(centrePx);           // Windows-only API
  const half = Math.floor(SIZE / 2);
  win.setBounds({ x: Math.round(dip.x) - half, y: Math.round(dip.y) - half, width: SIZE, height: SIZE });
  if (!win.isVisible()) win.showInactive();                // show without activating
}

module.exports = { createCrosshairWindow, showAt };
```

`crosshair.html` is one inline SVG with `shape-rendering="crispEdges"` for the arms and a 1 px black outline, and a `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">` so the window can load nothing else.

Where this differs from the WinForms version:
- **Coordinates.** Electron uses DIPs; the game's client rect from Win32 is in physical pixels. Convert with `screen.screenToDipPoint` and expect ±1 px rounding at 125 % and 175 % scaling. Offer the nudge control.
- **Foreground detection.** Electron has no WinEvent hooks. Use a small native module or a helper process (for example a .NET or Rust sidecar that runs the foreground watcher from [[Game Detection and Per-Game Profiles]] and prints JSON lines) rather than polling `GetForegroundWindow` from JavaScript.
- **Cost.** Measure private bytes with the crosshair visible; if it adds more than the rest of the app is willing to spend, move the crosshair into the native sidecar as a layered window and keep Electron for the settings UI.
- **macOS and Linux.** A transparent always-on-top window works on macOS over windowed games; full-screen spaces hide it. On Linux, Wayland compositors decide stacking and many forbid a client from staying on top of a full-screen surface; under gamescope (Steam Deck) it does not show. Ship the feature as Windows-only unless tested.

## Common AI mistakes with crosshair overlays

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Making a full-screen transparent window and drawing the cross in the middle | Breaks independent flip, costs CPU, can swallow clicks if one style is missed | A window the size of the crosshair |
| Centring on `Screen.PrimaryScreen.Bounds` | Wrong for windowed games, second monitors and title bars | Game client-area centre via `GetClientRect` + `ClientToScreen` |
| Re-centring on a 16 ms timer | Wastes CPU and battery; jitters | WinEvent `MOVESIZEEND` / `LOCATIONCHANGE` on the game hwnd |
| Calling `SetForegroundWindow` or `Activate()` to "bring the overlay to front" | Steals focus from the game, can drop the game out of fullscreen | `ShowWithoutActivation`, `WS_EX_NOACTIVATE`, `SWP_NOACTIVATE` |
| Using `GetWindowThreadProcessId` → `OpenProcess(PROCESS_ALL_ACCESS)` to read the exe path | Opens a full-access handle to a protected game | `PROCESS_QUERY_LIMITED_INFORMATION` only, and only through the single gate in [[Anti-Cheat Compatibility Checklist]] |
| "Smart" crosshair that changes colour from the pixels under it | Needs frame-rate screen capture; drifts towards an aim aid | Per-game colour preset |
| Reading the game's scope/ADS state to hide the crosshair | Needs input hooks or memory reads | A hotkey to hide. A "hide while right mouse is held" option needs a global low-level mouse hook, which is input monitoring: leave it out, or keep it off by default and document it |
| Marketing copy like "never miss a shot" | Invites game and store takedowns | "Comfort and accessibility aid for borderless games" |
| Forgetting `DeleteObject` on `GetHbitmap` | Leaks a GDI object per redraw until the 10,000 limit | `try/finally` as in `Push` |

## Pitfalls
- **Full-screen transparent window.** Breaks independent flip and costs CPU. Fix: crosshair-sized window.
- **DPI-virtualised coordinates.** Off-centre on 125–175 % scaling. Fix: PerMonitorV2 manifest (`<ApplicationHighDpiMode>PerMonitorV2</ApplicationHighDpiMode>`).
- **Antialiased thin lines.** Blurry 1–2 px arms. Fix: `SmoothingMode.None`, even sizes.
- **Shown on the desktop.** Annoying. Fix: hide when the game isn't foreground.
- **Topmost fights.** Re-asserting topmost in a loop flickers. Fix: re-assert on foreground change only.
- **Taking focus on show.** Alt-tabs the game. Fix: `ShowWithoutActivation`, `WS_EX_NOACTIVATE`.
- **GDI leaks from `GetHbitmap`.** Fix: `DeleteObject` every time (as in `Push`).
- **Half-pixel off-centre.** 1 px or 3 px arms in an even-sized bitmap sit half a pixel right/down of the true centre. Fix: odd bitmap size, odd thickness, ±1 px nudge.
- **Clipped arms.** A large gap plus long arms in a fixed 64 px bitmap gets cut off. Fix: compute the bitmap size from the preset (`2 × (gap + length + outline) + 1`).
- **Crosshair stays after the game closes.** The foreground event goes to the desktop, but if you only hide on "another game" it lingers. Fix: hide on *any* foreground change that isn't the game's `hwnd`, and on the exit watcher firing.
- **Hiding behind HDR dimming.** In HDR desktop mode the SDR crosshair is mapped at the "SDR content brightness" level and can look dull next to HDR highlights. Fix: offer a brighter colour preset and the black outline.

## Checklist
- [ ] Click-through and no focus steal verified over a borderless game.
- [ ] Centre correct at 100 %, 150 % and on a second monitor.
- [ ] PresentMon shows the game still in independent flip with the crosshair visible.
- [ ] Off by default for the competitive list; per-game toggle; warning text.
- [ ] GDI object count stable after 1,000 preset changes.

## Quick reference

| Item | Value |
|---|---|
| Extended styles | `WS_EX_LAYERED 0x80000`, `WS_EX_TRANSPARENT 0x20`, `WS_EX_TOOLWINDOW 0x80`, `WS_EX_TOPMOST 0x8`, `WS_EX_NOACTIVATE 0x08000000` |
| Per-pixel alpha | `UpdateLayeredWindow(..., ULW_ALPHA = 0x2)` with `BLENDFUNCTION{AC_SRC_OVER, 0, 255, AC_SRC_ALPHA}` |
| Bitmap format | `Format32bppPArgb` (premultiplied) |
| Centre | `GetClientRect` + `ClientToScreen` on the game hwnd |
| Re-centre triggers | `EVENT_SYSTEM_MOVESIZEEND`, `WM_DISPLAYCHANGE`, `WM_DPICHANGED` |
| WinEvent IDs | `EVENT_SYSTEM_FOREGROUND 0x0003`, `EVENT_SYSTEM_MOVESIZEEND 0x000B`, `EVENT_OBJECT_LOCATIONCHANGE 0x800B` |
| Message values | `WM_DISPLAYCHANGE 0x007E`, `WM_DPICHANGED 0x02E0`, `WM_HOTKEY 0x0312` |
| Hotkey flag | `MOD_NOREPEAT 0x4000`; clash error `1409` |
| GDI count check | `GetGuiResources(hProcess, GR_GDIOBJECTS = 0)` |

## FAQ

**Will a crosshair overlay get me banned?**
It's an external window that never touches the game, the same category as any always-on-top app, but no anti-cheat vendor guarantees that and some games' rules ban third-party crosshairs. Keep it off by default for competitive titles and paused in anti-cheat titles mode ([[Anti-Cheat Compatibility Checklist]]).

**Why doesn't it appear in my game?**
The game is probably in exclusive fullscreen, where DWM can't draw other windows on top. Switch the game to borderless windowed.

**Which monitor does it go on?**
The one the game's window is on: the crosshair is centred on the game's client area, so it follows the game across monitors, including ones with negative coordinates.

**Does it add input lag?**
The crosshair never reads input. A tiny window rarely changes presentation, but on some GPUs any overlapping window can force composed presentation; check the game's `PresentMode` with PresentMon ([[FPS Counter and Frametime Capture with PresentMon]]).

**Can it change colour automatically per game?**
Yes, the crosshair lives in the per-game profile, so a game with a green-heavy map can pair with a magenta `#FF00FF` crosshair while another uses cyan. Don't sample the game's pixels to "auto-contrast" live; that needs screen capture at frame rate and edges towards an aim aid.

**Does it work with HDR on?**
Yes, but it's SDR content mapped into the HDR desktop, so it may look dimmer than expected. Use the outline and a bright preset; see [[HDR, Monitors and Multi-Monitor]].

**Why WinForms and not WPF for this?**
`UpdateLayeredWindow` with a premultiplied bitmap gives exact per-pixel alpha with very little CPU. WPF works but its transparent-window path is software composited. The rest of the app can still be WPF; one WinForms `Form` lives fine alongside it.

**Can I sell the crosshair as a paid feature?**
Yes, as a comfort and accessibility aid; market it that way and never as an aim advantage. Check store rules in [[Store Listing and Screenshots for a Gaming Utility]].

**Can the crosshair be hidden from my recordings but still visible to me?**
On Windows 10 version 2004 and later, yes, with `WDA_EXCLUDEFROMCAPTURE`. Leave it off by default and don't enable it in anti-cheat titles; a window hidden from screenshots looks like a cheat overlay to anyone reviewing them.

**Is a centre dot useful for motion sickness?**
Many players report that a fixed centre dot reduces motion sickness in first-person games, and some games ship one in their accessibility menus for that reason. Offer a "comfort dot" preset (small dot, low opacity, outline) and point to the game's own option first if it has one. Don't make medical claims in the store listing.

**Does it work on the Steam Deck or Linux?**
Not with this code. Under gamescope, external windows aren't drawn over the game; use the game's own crosshair or a Steam Input/Decky plugin route. See [[Linux and Steam Deck Display and Colour Control]].

**Does a crosshair overlay need admin rights?**
No. A layered topmost window needs no elevation, and reading another window's position (`GetClientRect`, `ClientToScreen`) and receiving out-of-context WinEvents work even when the game runs elevated (as far as known; **verify** with an elevated test app). If placement ever fails over an elevated game, show a hint rather than elevating your whole app.

**Should the crosshair follow the mouse in menus?**
No. A crosshair belongs at the aim point; hide it when the game shows a cursor if the user asks (a "hide while cursor visible" option using `GetCursorInfo` and `CURSOR_SHOWING` from your own process is fine and needs no game access).

## Unverified / changes fast
- Per-game and per-tournament rules on external crosshairs (check each title's current terms).
- CPU cost comparison WPF vs `UpdateLayeredWindow` (general behaviour; measure).
- Whether a small topmost window always preserves independent flip (depends on GPU MPO support).
- How `SHQueryUserNotificationState` reports modern borderless "fullscreen optimisations" games on current Windows 11 builds (usually `QUNS_BUSY`; **unverified** for every title).

- How each anti-cheat treats windows marked `WDA_EXCLUDEFROMCAPTURE` (no vendor statement found, 2026-12).
- Whether `WDA_EXCLUDEFROMCAPTURE` also hides the window from every vendor capture tool (NVIDIA ShadowPlay/App, AMD ReLive); WGC and Desktop Duplication respect it per Microsoft docs.
- Electron `setContentProtection` mapping to `WDA_EXCLUDEFROMCAPTURE` on Windows 10 2004+ (from Electron docs as remembered; **verify** on the Electron version you ship).
- WinUI 3 support for click-through transparent windows without Win32 interop.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Borderless-Gaming (read only) for window-style detection; Magpie (read only) for an external topmost window over a game.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys (Crosshairs mouse utility and Always On Top) is a large MIT-licensed example of external, click-through topmost windows.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — WinEvent hooks, `RegisterHotKey`, layered windows.
- [[Template - WPF Tray Utility]] — the host app; the WinForms crosshair form sits beside the WPF UI.
- UpdateLayeredWindow: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-updatelayeredwindow
- SetWinEventHook and event constants: https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwineventhook
- PowerToys source: https://github.com/microsoft/PowerToys

- [[Sleek Game and Roblox UI References]] — crosshair editor and HUD layout patterns worth copying.
- [[Sleek Desktop App UI References]] — compact settings panels for the editor window.
- [[Template - Electron App]] — host for the Electron variant.

## Sources
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-updatelayeredwindow — UpdateLayeredWindow (not re-checked 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/winmsg/extended-window-styles — extended styles (first pass 2026-11)
- https://learn.microsoft.com/en-us/windows/win32/hidpi/high-dpi-desktop-application-development-on-windows — per-monitor DPI (not re-checked 2026-11)

- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity — `WDA_EXCLUDEFROMCAPTURE` (Windows 10 2004+) (from memory of the page; not re-fetched 2026-12)
- https://www.electronjs.org/docs/latest/api/browser-window — `setIgnoreMouseEvents`, `setContentProtection`, `showInactive`, `focusable` (from memory; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/windows/win32/directcomp/directcomposition-portal — DirectComposition (not re-fetched 2026-12)

## Related
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — overlay families, anti-cheat background
- [[Anti-Cheat Compatibility Checklist]] — release rules
- [[FPS Counter and Frametime Capture with PresentMon]] — checking `PresentMode`
- [[Game Detection and Per-Game Profiles]] — foreground and fullscreen detection
- [[Hotkeys, Audio, Input and RGB]] — toggle/cycle hotkeys
- [[Game Input and Readability]] — crosshair visibility and contrast principles
