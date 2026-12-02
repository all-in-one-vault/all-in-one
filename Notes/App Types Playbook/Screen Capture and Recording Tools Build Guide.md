---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, screen-capture]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build Windows screenshot, OCR and recording tools: Windows.Graphics.Capture (picker, frame pool, yellow border, IsBorderRequired), a GDI region screenshot with a WPF region picker, Windows OCR to clipboard, ffmpeg recording (gdigrab/ddagrab) and its GPL traps, packaging and feature ideas."
use-when: ["building a screenshot or snipping tool", "recording the screen or a window", "adding OCR of a screen region", "choosing between WGC, Desktop Duplication and GDI", "bundling ffmpeg in a paid app"]
stack: [csharp, dotnet, wpf, winui3, windows-graphics-capture, gdi, ffmpeg, windows-ocr, rust]
level: intermediate
---

# Screen Capture and Recording Tools Build Guide

> [!summary] TL;DR
> - Win on **one sharp workflow** (fastest annotate-and-share, OCR-to-clipboard, auto-named game clips); Snipping Tool, ShareX, OBS and Game Bar cover the basics.
> - **Windows.Graphics.Capture (WGC)** is the modern API: GPU frames, window or monitor, system picker, HDR-aware formats, and a **yellow border** while capturing. `IsBorderRequired = false` is a **request**, not a guarantee.
> - For a working tool tonight, **GDI `CopyFromScreen`** + a **region picker** + **PerMonitorV2 DPI awareness** is enough for SDR screenshots.
> - **Windows OCR** (`Windows.Media.Ocr.OcrEngine`) turns a region into text with no cloud and no extra licence.
> - Record with **Media Foundation** or **ffmpeg** as a child process. ffmpeg with x264/x265 is **GPL**: a problem for closed-source bundling.
> - Sign the app. Hotkey + screen reading + uploads looks like spyware to AV. Never inject into games.

## Use this note when
- You're building screenshots, region capture, GIF/clip recording, scrolling capture, OCR grabbers or instant replay.
- Wrong note? Game capture specifics (replay buffers, anti-cheat-safe capture) are in [[Launchers, Capture and Integrations]]. Streaming with OBS is in [[Stream Deck and OBS Plugins Build Guide]]. HDR details are in [[HDR, Monitors and Multi-Monitor]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| Layer | Pick | When |
|---|---|---|
| Capture API | **WGC** | Windows or monitors, GPU path, HDR, user picker, Windows 10 1903+ |
| | **DXGI Desktop Duplication** | Whole monitors at high fps, dirty rects (older but fast) |
| | **GDI `CopyFromScreen` / `BitBlt`** | Simple SDR screenshots; slow, no HDR, misses some GPU windows |
| App | C# WPF or WinUI 3 + tray + global hotkey | [[Tray Utilities and Background Helpers Build Guide]] |
| Encoding | **Media Foundation** (built in; `MediaTranscoder`/sink writer) | No licence worries, hardware encoders |
| | **ffmpeg** child process | Flexible formats, GIF, quick to build; mind GPL builds |
| Audio | **WASAPI loopback** (e.g. NAudio `WasapiLoopbackCapture`, from memory) | Record what the PC plays |
| OCR | **Windows.Media.Ocr** | On-device, many languages via Windows language packs |
| Rust alternative | `windows` crate (WGC bindings in windows-docs-rs) | Tiny native binary |

## Folder layout
```text
SnapKit/
  src/SnapKit.Core/        # Capture (GDI/WGC), Ocr, Encoders, FileNaming
  src/SnapKit.App/         # WPF tray, hotkeys, RegionPicker, annotation editor
  tools/ffmpeg/            # only if you ship it: LGPL build + licence files
```
Target framework for WinRT APIs: `net10.0-windows10.0.19041.0` (or newer) with `<UseWPF>true</UseWPF>`.

---

## WGC essentials
- Check `GraphicsCaptureSession.IsSupported()` first.
- Get a `GraphicsCaptureItem` from `GraphicsCapturePicker` (the user picks), or create one for a specific `HWND` or monitor through interop (`IGraphicsCaptureItemInterop.CreateForWindow` / `CreateForMonitor`).
- Create a `Direct3D11CaptureFramePool`, a session from it, handle `FrameArrived`, call `StartCapture()`.
- **Yellow border:** Windows draws it around whatever is captured. `GraphicsCaptureSession.IsBorderRequired` (Windows 10 build 20348 / "2104" and later) lets you ask for no border, but if **another** app captures the same target with a border, it still shows. Turning it off may also need a borderless-capture access request (`GraphicsCaptureAccess.RequestAccessAsync(GraphicsCaptureAccessKind.Borderless)`). Confirmed 2026-11-28 on Microsoft Learn: `GraphicsCaptureAccessKind` has two values, `Borderless` (0) and `Programmatic` (1); the call returns an `AppCapabilityAccessStatus`; a packaged app must declare `<uap11:Capability Name="graphicsCaptureWithoutBorder"/>` (the other value is `graphicsCaptureProgrammatic`) in its manifest. Unpackaged apps reportedly get borderless without the request (forum reports only, **unverified**).
- In native C/C++, `IsBorderRequired` lives on `IGraphicsCaptureSession3`; C# projections expose a plain `bool`.
- `IsCursorCaptureEnabled` toggles the mouse cursor.

### Sketch: WGC session (C#, Windows App SDK / CsWinRT)
Not run — check before use.
```csharp
using Windows.Graphics.Capture;
using Windows.Graphics.DirectX;

if (!GraphicsCaptureSession.IsSupported()) return;

var picker = new GraphicsCapturePicker();
WinRT.Interop.InitializeWithWindow.Initialize(picker, hwnd);        // hwnd of your window
GraphicsCaptureItem? item = await picker.PickSingleItemAsync();
if (item is null) return;

// IDirect3DDevice from a D3D11 device; Microsoft's capture samples include a Direct3D11Helper for this.
var device = Direct3D11Helper.CreateDevice();
using var pool = Direct3D11CaptureFramePool.CreateFreeThreaded(
    device, DirectXPixelFormat.B8G8R8A8UIntNormalized, 2, item.Size);
using var session = pool.CreateCaptureSession(item);
session.IsCursorCaptureEnabled = false;
session.IsBorderRequired = false; // a request; Windows may still draw it

pool.FrameArrived += async (p, _) =>
{
    using var frame = p.TryGetNextFrame();
    // Simplest save path: copy the GPU surface into a SoftwareBitmap, then encode PNG.
    // var bmp = await Windows.Graphics.Imaging.SoftwareBitmap.CreateCopyFromSurfaceAsync(frame.Surface);
    // Handle frame.ContentSize changes (window resized) by calling p.Recreate(...).
};
session.StartCapture();
```
`Direct3D11Helper` is **not** part of the SDK; it's a helper from Microsoft's samples. This is the fiddly part of WGC. For HDR, use `DirectXPixelFormat.R16G16B16A16Float` and tone-map before saving SDR PNGs.

---

## Minimal working example: region screenshot to clipboard + PNG (WPF + GDI)

### 1. Region picker window
Not run — check before use.
```csharp
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Shapes;

public sealed class RegionPicker : Window
{
    private readonly Canvas _canvas = new();
    private readonly Rectangle _box = new()
    {
        Stroke = Brushes.DeepSkyBlue, StrokeThickness = 2,
        Fill = new SolidColorBrush(Color.FromArgb(40, 0, 160, 255)),
    };
    private Point _start;
    public System.Drawing.Rectangle? Result { get; private set; } // physical pixels

    public RegionPicker()
    {
        WindowStyle = WindowStyle.None; AllowsTransparency = true; Topmost = true; ShowInTaskbar = false;
        Background = new SolidColorBrush(Color.FromArgb(80, 0, 0, 0));
        Cursor = Cursors.Cross;
        Left = SystemParameters.VirtualScreenLeft; Top = SystemParameters.VirtualScreenTop;
        Width = SystemParameters.VirtualScreenWidth; Height = SystemParameters.VirtualScreenHeight;
        _canvas.Children.Add(_box);
        Content = _canvas;

        MouseLeftButtonDown += (_, e) => { _start = e.GetPosition(_canvas); CaptureMouse(); };
        MouseMove += (_, e) =>
        {
            if (!IsMouseCaptured) return;
            var r = new Rect(_start, e.GetPosition(_canvas));
            Canvas.SetLeft(_box, r.X); Canvas.SetTop(_box, r.Y);
            _box.Width = r.Width; _box.Height = r.Height;
        };
        MouseLeftButtonUp += (_, e) =>
        {
            ReleaseMouseCapture();
            var r = new Rect(_start, e.GetPosition(_canvas));
            var tl = PointToScreen(r.TopLeft);      // device pixels
            var br = PointToScreen(r.BottomRight);
            Result = System.Drawing.Rectangle.FromLTRB((int)tl.X, (int)tl.Y, (int)br.X, (int)br.Y);
            DialogResult = r.Width > 2 && r.Height > 2;
        };
        KeyDown += (_, e) => { if (e.Key == Key.Escape) DialogResult = false; };
    }
}
```
With mixed-DPI monitors a single window spanning them can scale oddly; one picker window per monitor is the robust version. ShareX's source is a good reference here.

### 2. Capture the region
Not run — check before use.
```csharp
// WinForms or WPF project (System.Drawing.Common on Windows). Needs a PerMonitorV2 DPI-aware app.
using System.Drawing;
using System.Drawing.Imaging;

static Bitmap CaptureRegion(Rectangle bounds)
{
    var bmp = new Bitmap(bounds.Width, bounds.Height, PixelFormat.Format32bppArgb);
    using (var g = Graphics.FromImage(bmp))
        g.CopyFromScreen(bounds.Location, Point.Empty, bounds.Size);
    return bmp;
}

// Original single-screen helper, kept for the quickest path:
static void CaptureScreenToClipboard(string? savePath = null)
{
    Rectangle bounds = System.Windows.Forms.Screen.PrimaryScreen!.Bounds;
    using var bmp = CaptureRegion(bounds);
    System.Windows.Forms.Clipboard.SetImage(bmp);              // must be called on an STA thread
    if (savePath is not null) bmp.Save(savePath, ImageFormat.Png);
}
```
Usage: on hotkey, `var picker = new RegionPicker(); if (picker.ShowDialog() == true) { using var bmp = CaptureRegion(picker.Result!.Value); ... }`. Hide the picker before capturing (it already closes on `DialogResult`) or its tint ends up in the shot. Mark the app **PerMonitorV2 DPI-aware** in `app.manifest`, or coordinates are wrong on scaled displays.

### 3. OCR the capture (Windows OCR)
Not run — check before use.
```csharp
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;
using Windows.Storage.Streams;

static async Task<string> OcrPngAsync(byte[] png)
{
    var engine = OcrEngine.TryCreateFromUserProfileLanguages()
                 ?? throw new InvalidOperationException("No OCR language pack installed");
    using var stream = new InMemoryRandomAccessStream();
    using (var writer = new DataWriter(stream))
    {
        writer.WriteBytes(png);
        await writer.StoreAsync();
        writer.DetachStream();
    }
    stream.Seek(0);
    var decoder = await BitmapDecoder.CreateAsync(stream);
    using var bitmap = await decoder.GetSoftwareBitmapAsync();
    var result = await engine.RecognizeAsync(bitmap);   // images larger than OcrEngine.MaxImageDimension must be scaled
    return result.Text;
}
```
Get `png` by saving the `Bitmap` to a `MemoryStream`. Put the text on the clipboard and show a toast with the first line.

---

## Recording with ffmpeg (external process)
Not run — check before use.
```powershell
# Whole desktop at 30 fps (GDI grab, simple and widely compatible)
ffmpeg -f gdigrab -framerate 30 -i desktop -c:v libx264 -preset veryfast -pix_fmt yuv420p out.mp4

# One window by title (GDI)
ffmpeg -f gdigrab -framerate 30 -i title="Untitled - Notepad" out.mp4

# Desktop Duplication grabber, GPU path (newer builds; from memory, check your build)
ffmpeg -f lavfi -i ddagrab=output_idx=0:framerate=60 -c:v h264_nvenc -cq 23 out.mkv

# Short clip to GIF with a palette (good quality)
ffmpeg -i clip.mp4 -vf "fps=15,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse" clip.gif
```
Run ffmpeg as a child process with redirected stdin, and stop it by writing `q` to stdin so the MP4 is finalised (killing it corrupts MP4; MKV survives better). Hardware encoders: `h264_nvenc` (NVIDIA), `h264_amf` (AMD), `h264_qsv` (Intel).

Not run — check before use.
```csharp
var psi = new ProcessStartInfo("ffmpeg", "-y -f gdigrab -framerate 30 -i desktop -c:v h264_nvenc out.mp4")
{
    RedirectStandardInput = true, RedirectStandardError = true, UseShellExecute = false, CreateNoWindow = true,
};
using var ff = Process.Start(psi)!;
_ = Task.Run(async () => { while (await ff.StandardError.ReadLineAsync() is { } line) Log(line); }); // drain stderr or it blocks
// ... later, to stop:
await ff.StandardInput.WriteAsync('q');
await ff.StandardInput.FlushAsync();
await ff.WaitForExitAsync();
```

---

## Package and publish
- Desktop installer or MSIX ([[Packaging and Installers]]). **Must be signed** ([[Code Signing and SmartScreen]], [[Antivirus False Positives]]).
- **ffmpeg licensing:** ffmpeg is LGPL, but builds with x264 or x265 are **GPL**. Bundling a GPL build affects how you can distribute a closed-source app. Use an LGPL build with hardware encoders, or Media Foundation, ship the licence files, and get advice for commercial use ([[Open Source, Closed Source and Licences]]).
- Distribute via winget, the Microsoft Store and your site ([[Where to Sell Desktop Software]]).
- **Privacy:** a short privacy statement saying nothing leaves the PC unless the user uploads ([[GDPR and Data Protection for Small Apps]]).

## Updates
Velopack/MSIX auto-update ([[Auto-Update Options]]). Don't update while recording. Keep the bundled ffmpeg version visible in About for support.

---

## Monetise
- **Free core capture, Pro workflow:** annotation, scrolling capture, OCR, cloud upload with short links, GIF export, custom upload targets.
- **Subscription only if you host uploads** (storage and bandwidth cost real money; [[File Storage and CDNs]]).
- **Gaming angle:** auto-named clips per game and Discord sharing as Pro features.

---

## Feature ideas for this type
1. **OCR snip**: select a region, Windows OCR, text on the clipboard (example above).
2. **Clip namer**: recordings saved as `Game_2026-11-27_21-14_win.mp4` via game detection ([[Game Detection and Per-Game Profiles]]).
3. **Redact-before-share**: auto-blur emails, usernames and the Discord sidebar before copying.
4. **Pixel-perfect bug reports**: capture + system info + log tail, zipped for your own apps' support ([[Customer Support and Refunds Playbook]]).
5. **Second-monitor GIF recorder** with a click-through region frame ([[Overlays, Widgets and Desktop Skins Build Guide]]).
6. **Colour picker + magnifier** that copies `#RRGGBB` ([[Colour & Palette Tools]]).
7. **Scrolling capture** of long pages via repeated captures + stitching (or Edge's built-in web capture for web pages).
8. **Screenshot-to-UI-reference**: saves into a notes vault folder (for example `Attachments/UI References/`) with tags.
9. **Timed captures** for documentation (every N seconds during a walkthrough).
10. **Translate snip**: OCR then translate with an on-device or API model ([[Voice and Vision Features]]).

## Good existing examples to study
- **ShareX** (open-source C#): every capture mode, upload targets, region picker.
- **ScreenToGif** (open-source WPF): recorder + editor.
- **Greenshot**: annotation UX.
- **PowerToys Text Extractor**: Windows OCR in a utility.
- **OBS**: recording pipeline and encoders.

---

## Capture API details worth knowing
- **Window vs monitor items:** a window item follows the window when it moves, and `frame.ContentSize` changes when it is resized. Call `framePool.Recreate(device, format, 2, newSize)` when the size changes, or frames get stretched or cropped.
- **Minimised windows** stop producing frames. Show "window is minimised" instead of a black preview.
- **Excluding your own UI:** call `SetWindowDisplayAffinity(hwnd, WDA_EXCLUDEFROMCAPTURE)` (Windows 10 2004+) on your toolbar or region frame so it never appears in your own recordings. It hides from *all* capturers, including Teams screen share, so say so in settings.
- **Protected windows:** apps (password managers included) can use the same flag to hide from screenshots. Any app that shows secrets (a 2FA authenticator, a password manager) should set it on those windows; your capture tool must respect it in others.
- **Cursor:** WGC draws the cursor if `IsCursorCaptureEnabled = true`. GDI `CopyFromScreen` never includes it; draw it yourself with `GetCursorInfo` + `DrawIconEx` if wanted.
- **Desktop Duplication (`IDXGIOutputDuplication`)** gives dirty rects and move rects per frame, which is why remote desktop tools like it. It fails with `DXGI_ERROR_ACCESS_LOST` on mode changes, UAC prompts and fullscreen switches: recreate the duplication when that happens.
- **Secure desktop:** neither API captures the UAC prompt or the lock screen. That is expected.

## Audio for recordings
- **System audio:** WASAPI loopback on the default render device (`IAudioClient` with `AUDCLNT_STREAMFLAGS_LOOPBACK`). NAudio wraps this as `WasapiLoopbackCapture`.
- **Per-app audio:** Windows 10 2004+ has process loopback (`ActivateAudioInterfaceAsync` with `AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK`), which lets you record only one game's sound. Fiddly but valuable for clip tools (**unverified** details; check the ApplicationLoopback sample).
- **Mic:** a normal WASAPI capture client. Mix and keep the two tracks separate in MKV so the user can fix levels later.
- **Sync:** stamp audio and video with the same QPC clock (`QueryPerformanceCounter`); WGC frames carry `SystemRelativeTime` for this.

## Worked example
**Build a small real one end to end: "SnipText", a tray helper that turns Ctrl+Shift+T into region → OCR → clipboard.** It reuses the region picker, `CaptureRegion` and `OcrPngAsync` from the minimal example above and adds the missing glue: the hotkey, the tray icon, DPI awareness and the toast.

1. `dotnet new wpf -n SnipText` and set `<TargetFramework>net10.0-windows10.0.19041.0</TargetFramework>`, `<UseWindowsForms>true</UseWindowsForms>` (for `NotifyIcon` and `Clipboard.SetImage`).
2. Add `app.manifest` with PerMonitorV2 DPI awareness (below) and point `<ApplicationManifest>` at it.
3. Copy `RegionPicker`, `CaptureRegion` and `OcrPngAsync` into the project.
4. Register a global hotkey on a hidden message window with `RegisterHotKey`.
5. On hotkey: show the picker, capture, OCR, put text on the clipboard, show a balloon with the first line.
6. Install the Windows OCR language you need (Settings → Time & language → Language → your language → Optional features → OCR is included with most language packs).
7. Test at 100%, 150% and on a second monitor at a different scale. Then sign and package ([[Code Signing and SmartScreen]]).

`app.manifest` (DPI part):

Not run — check before use.
```xml
<?xml version="1.0" encoding="utf-8"?>
<assembly manifestVersion="1.0" xmlns="urn:schemas-microsoft-com:asm.v1">
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2</dpiAwareness>
    </windowsSettings>
  </application>
</assembly>
```

`HotkeyWindow.cs` and `App.xaml.cs` glue:

Not run — check before use.
```csharp
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using Forms = System.Windows.Forms;

public sealed class HotkeyWindow : IDisposable
{
    [DllImport("user32.dll", SetLastError = true)] static extern bool RegisterHotKey(IntPtr hWnd, int id, uint mods, uint vk);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr hWnd, int id);
    const int WM_HOTKEY = 0x0312, Id = 1;
    const uint MOD_CONTROL = 0x2, MOD_SHIFT = 0x4, MOD_NOREPEAT = 0x4000, VK_T = 0x54;

    private readonly HwndSource _src;
    public event Action? Pressed;

    public HotkeyWindow()
    {
        _src = new HwndSource(new HwndSourceParameters("SnipTextHotkey") { Width = 0, Height = 0, WindowStyle = 0 });
        _src.AddHook(WndProc);
        if (!RegisterHotKey(_src.Handle, Id, MOD_CONTROL | MOD_SHIFT | MOD_NOREPEAT, VK_T))
            throw new InvalidOperationException($"Hotkey in use (Win32 error {Marshal.GetLastWin32Error()})");
    }

    private IntPtr WndProc(IntPtr h, int msg, IntPtr w, IntPtr l, ref bool handled)
    {
        if (msg == WM_HOTKEY && w.ToInt32() == Id) { Pressed?.Invoke(); handled = true; }
        return IntPtr.Zero;
    }

    public void Dispose() { UnregisterHotKey(_src.Handle, Id); _src.Dispose(); }
}

public partial class App : Application
{
    private HotkeyWindow? _hotkey;
    private Forms.NotifyIcon? _tray;

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        ShutdownMode = ShutdownMode.OnExplicitShutdown;
        _tray = new Forms.NotifyIcon { Icon = System.Drawing.SystemIcons.Application, Visible = true, Text = "SnipText (Ctrl+Shift+T)" };
        _tray.ContextMenuStrip = new Forms.ContextMenuStrip();
        _tray.ContextMenuStrip.Items.Add("Snip text", null, async (_, _) => await SnipAsync());
        _tray.ContextMenuStrip.Items.Add("Quit", null, (_, _) => Shutdown());
        _hotkey = new HotkeyWindow();
        _hotkey.Pressed += async () => await SnipAsync();
    }

    private async Task SnipAsync()
    {
        var picker = new RegionPicker();
        if (picker.ShowDialog() != true || picker.Result is not { } rect) return;
        await Task.Delay(120);                        // let the tinted picker vanish before grabbing
        using var bmp = CaptureRegion(rect);
        using var ms = new MemoryStream();
        bmp.Save(ms, ImageFormat.Png);
        string text;
        try { text = (await OcrPngAsync(ms.ToArray())).Trim(); }
        catch (InvalidOperationException ex) { _tray!.ShowBalloonTip(3000, "SnipText", ex.Message, Forms.ToolTipIcon.Warning); return; }
        if (text.Length == 0) { _tray!.ShowBalloonTip(2000, "SnipText", "No text found", Forms.ToolTipIcon.Info); return; }
        Clipboard.SetText(text);                       // we are on the UI (STA) thread here
        _tray!.ShowBalloonTip(2000, "Copied", text.Split('\n')[0], Forms.ToolTipIcon.None);
    }

    protected override void OnExit(ExitEventArgs e) { _hotkey?.Dispose(); _tray?.Dispose(); base.OnExit(e); }
}
```
What to check after it runs: the hotkey fails cleanly if another app owns Ctrl+Shift+T; text from a 150% monitor matches what you selected; the picker tint is not in the captured image. Next steps: let the user change the hotkey, add a language dropdown (`OcrEngine.AvailableRecognizerLanguages`), and keep the last 20 snips in a history list ([[Clipboard Managers Build Guide]]).

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Speed | Hotkey to region overlay under 150 ms (pre-create the overlay window hidden); capture-to-clipboard under 300 ms for a 4K region |
| Accuracy | Pixel-exact at 100/125/150/200% and on mixed-DPI multi-monitor setups; magnifier loupe with pixel grid and colour readout while selecting |
| Selection | Drag region, click window (with window highlight), full monitor, last region; arrow keys nudge by 1 px, Shift+arrows resize |
| After capture | Small floating preview (like macOS) with Copy, Save, Annotate, Pin, OCR, Share; auto-dismiss after a few seconds |
| Annotation | Arrow, rectangle, text, highlighter, numbered steps, blur/pixelate (destructive on export), crop; undo/redo; Ctrl+C copies the annotated image |
| Recording | Start/stop from hotkey with countdown; visible recording indicator excluded from capture; MP4 finalised even if the app crashes (fragmented MP4 or MKV then remux) |
| Files | Configurable naming pattern (`{app}_{yyyy-MM-dd_HH-mm-ss}`), folder, format (PNG/JPEG/WebP/AVIF), quality |
| Privacy | Nothing uploaded without an explicit action; upload history with delete links; redaction tools; `WDA_EXCLUDEFROMCAPTURE` respected |
| Trust | Signed, no admin, no injection into games; hotkey conflicts reported clearly |

## What the best capture tools do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Post-capture floating thumbnail with quick actions | CleanShot X, macOS screenshot UI | The moment after capture is where the product lives |
| "After capture" workflow chains (copy, save, upload, OCR) | ShareX | Configurable pipelines win power users |
| Scrolling capture | Snagit, ShareX, CleanShot X | Hard to build, highly valued |
| Text actions on screenshots (OCR, copy, redact) | Windows Snipping Tool, PowerToys Text Extractor | OCR is now expected |
| Pin screenshot as always-on-top reference | Snipaste, CleanShot X | Tiny feature, loved by designers |
| Webcam bubble + instant share link | Loom | Async video is a product category of its own |
| Instant replay ("save last 30 s") | Xbox Game Bar, NVIDIA ShadowPlay, Medal.tv, Outplayed | Gamers want the moment that already happened |
| Auto-redaction of emails and faces | Some enterprise recorders, Snagit (smart) | Trust for sharing at work |
| Cloud history with expiring links | CleanShot Cloud, ShareX custom uploaders | Sharing is the monetisable part |

## Pixelate/blur that cannot be undone
Blur with a small radius can sometimes be reversed or read; pixelation with large blocks and **re-encoding the flattened image** is the safe default. Never export a layered file with the original pixels under a blur layer.

Not run — check before use.
```csharp
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

static void Pixelate(Bitmap bmp, Rectangle area, int block = 16)
{
    area.Intersect(new Rectangle(0, 0, bmp.Width, bmp.Height));
    var data = bmp.LockBits(area, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
    try
    {
        int stride = data.Stride;
        var buf = new byte[stride * area.Height];
        Marshal.Copy(data.Scan0, buf, 0, buf.Length);
        for (int by = 0; by < area.Height; by += block)
        for (int bx = 0; bx < area.Width; bx += block)
        {
            long b = 0, g = 0, r = 0, n = 0;
            int maxY = Math.Min(by + block, area.Height), maxX = Math.Min(bx + block, area.Width);
            for (int y = by; y < maxY; y++)
            for (int x = bx; x < maxX; x++) { int i = y * stride + x * 4; b += buf[i]; g += buf[i + 1]; r += buf[i + 2]; n++; }
            byte ab = (byte)(b / n), ag = (byte)(g / n), ar = (byte)(r / n);
            for (int y = by; y < maxY; y++)
            for (int x = bx; x < maxX; x++) { int i = y * stride + x * 4; buf[i] = ab; buf[i + 1] = ag; buf[i + 2] = ar; buf[i + 3] = 255; }
        }
        Marshal.Copy(buf, 0, data.Scan0, buf.Length);
    }
    finally { bmp.UnlockBits(data); }
}
```
Use a block size of at least 12–16 px for text at 100% scaling, and scale it with DPI.

## Uploading to your own storage (S3-compatible, presigned URL)
The desktop app never holds storage credentials: it asks your backend for a short-lived presigned PUT URL, uploads directly, then shares the public or signed GET link.

Not run — check before use.
```ts
// backend (Node 22): npm i @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.S3_ENDPOINT,                     // e.g. Cloudflare R2 or any S3-compatible host
  credentials: { accessKeyId: process.env.S3_KEY!, secretAccessKey: process.env.S3_SECRET! },
});

export async function presignUpload(userId: string, contentType: "image/png" | "video/mp4", bytes: number) {
  if (bytes > 200 * 1024 * 1024) throw new Error("too large");          // enforce plan limits server-side
  const key = `${userId}/${new Date().toISOString().slice(0, 10)}/${randomUUID()}${contentType === "image/png" ? ".png" : ".mp4"}`;
  const url = await getSignedUrl(s3, new PutObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key, ContentType: contentType, ContentLength: bytes }), { expiresIn: 300 });
  return { url, key, share: `https://i.example.com/${key}` };
}
```
Desktop side: `PUT` the bytes with the same `Content-Type` and `Content-Length`, show progress, then copy the share link. Add delete links and expiry; see [[File Storage and CDNs]].

## Instant replay with ffmpeg segments
Record continuously into short segments, keep only the last N, and stitch on demand.

Not run — check before use.
```powershell
# Rolling 10-second segments, keep the newest 6 (= ~60 s). Hardware encoder, keyframe every 2 s.
ffmpeg -f lavfi -i ddagrab=output_idx=0:framerate=60 -c:v h264_nvenc -g 120 -cq 23 `
  -f segment -segment_time 10 -segment_wrap 6 -reset_timestamps 1 "replay_%02d.mkv"
```
On "save replay": copy the current segment files in order of modification time to a list file and run `ffmpeg -f concat -safe 0 -i list.txt -c copy clip.mp4`. Audio needs its own loopback capture muxed in (or a dshow/WASAPI input). Sizing: 60 s at 20 Mbps is about 150 MB on disk; use a fast drive and say so in settings. Game-capture safety rules are in [[Launchers, Capture and Integrations]].

## Second worked example: browser screen recorder with share links (web/SaaS, Loom-style)
A web app records the screen, optional microphone and a webcam bubble entirely in the browser, uploads in chunks while recording, and gives a share link the moment recording stops. No install, works on Windows, macOS, Linux and ChromeOS.

Not run — check before use.
```ts
// recorder.ts — Chromium/Firefox/Safari 17+ (codec support varies; feature-detect)
export async function startRecording(onChunk: (blob: Blob, index: number) => Promise<void>) {
  const screen = await navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: 30, width: { ideal: 1920 } },
    audio: true,                                   // tab/system audio where the browser allows it
    // Chromium hints (ignored elsewhere): prefer the whole screen, show "Stop sharing" in-page
  } as DisplayMediaStreamOptions);
  let mic: MediaStream | null = null;
  try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { /* user declined: record without mic */ }

  const tracks = [...screen.getVideoTracks()];
  const audio = mixAudio([screen, mic].filter(Boolean) as MediaStream[]);
  if (audio) tracks.push(audio);
  const stream = new MediaStream(tracks);

  const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
  let index = 0;
  rec.ondataavailable = (e) => { if (e.data.size) void onChunk(e.data, index++); };   // upload as you go
  screen.getVideoTracks()[0].addEventListener("ended", () => rec.state !== "inactive" && rec.stop()); // user clicked "Stop sharing"
  rec.start(5000);                                 // a chunk every 5 s
  return { stop: () => new Promise<void>((r) => { rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); mic?.getTracks().forEach((t) => t.stop()); r(); }; rec.stop(); }) };
}

function mixAudio(streams: MediaStream[]): MediaStreamTrack | null {
  const withAudio = streams.filter((s) => s.getAudioTracks().length);
  if (!withAudio.length) return null;
  const ctx = new AudioContext();
  const dest = ctx.createMediaStreamDestination();
  for (const s of withAudio) ctx.createMediaStreamSource(s).connect(dest);
  return dest.stream.getAudioTracks()[0];
}
```
Server side: accept chunks with a recording ID and index (S3 multipart upload maps well: one part per chunk, minimum part size 5 MB except the last, from S3 rules), complete the upload on stop, then transcode WebM to MP4/HLS in a background job ([[Background Jobs and Queues]]) for broad playback. Webcam bubble: draw screen and webcam onto a `<canvas>` and record `canvas.captureStream(30)` instead of the raw screen track, at a CPU cost. Product polish: trim start/end before sharing, view notifications, password-protected links, transcripts.

## macOS note: ScreenCaptureKit
On macOS 12.3+ the modern API is **ScreenCaptureKit** (`SCShareableContent`, `SCStream`, `SCContentFilter`), with `SCScreenshotManager` for stills (macOS 14+) and the system content picker (`SCContentSharingPicker`, macOS 14+) that avoids the broad Screen Recording permission prompt for one-off picks (from memory, **unverified** details). macOS 15 shows periodic "still recording your screen" reminders for apps with persistent screen-recording permission (reported 2024, **unverified** current behaviour). See [[Mac and Linux Versions of Desktop Tools]].

## Common AI mistakes on capture tools
1. **Forgetting PerMonitorV2 DPI awareness**, so captures are offset or scaled on 150% displays.
2. **Capturing before the region overlay has disappeared**, leaving a tint in the image.
3. **Killing ffmpeg** instead of sending `q`, producing unplayable MP4s.
4. **Not draining ffmpeg stderr**, which deadlocks the child process when its buffer fills.
5. **Bundling a GPL ffmpeg build** in a closed-source paid app without considering the licence.
6. **Gaussian blur with a tiny radius** for redaction, or keeping original pixels in an exported layer.
7. **Uploading by default** or embedding storage keys in the desktop app.
8. **Using GDI for HDR or GPU-composed windows** and shipping washed-out or black captures.
9. **Hooking games** for capture instead of WGC/Desktop Duplication or Game Bar.
10. **No hotkey-conflict handling**: `RegisterHotKey` fails silently and users think the app is broken.

---

## Pitfalls
- **Protected content shows black** (DRM video, some secure windows). By design; don't bypass it.
- **HDR displays:** GDI captures look washed out. WGC with a float format plus tone mapping ([[HDR, Monitors and Multi-Monitor]]).
- **DPI:** a non-DPI-aware app captures the wrong area at 125–150%.
- **Exclusive fullscreen games:** WGC window capture may be black or stale; monitor capture or borderless mode is more reliable. Never inject into games ([[Overlays, FPS Counters and Anti-Cheat Safety]]).
- **Privacy:** make recording obvious; never upload without explicit action.
- **Clipboard on a non-STA thread** throws; marshal to the UI thread.
- **Undrained ffmpeg stderr** fills the pipe and freezes ffmpeg.
- **Killing ffmpeg** leaves a broken MP4.
- **Redaction that leaks**: weak blur or layered exports; pixelate with large blocks and flatten.
- **Presigned upload limits**: enforce size and content type server-side, not only in the client.
- **Replay buffers on slow disks** drop frames; check disk speed and space before enabling.
- **Browser recording codecs** differ (WebM vs MP4); transcode server-side for universal playback.

## Checklist
- [ ] PerMonitorV2 DPI awareness; tested at 100/150/200% and mixed monitors
- [ ] Hotkeys configurable; conflicts with PrintScreen/Snipping Tool explained
- [ ] Recording indicator visible; stop finalises files cleanly
- [ ] HDR monitor tested
- [ ] ffmpeg build licence checked and shipped licence files
- [ ] Signed installer; uploads opt-in only
- [ ] Post-capture preview with Copy/Save/Annotate/OCR; pixel loupe while selecting
- [ ] Redaction flattens and re-encodes; tested by zooming exported images
- [ ] Uploads use short-lived presigned URLs; delete links work
- [ ] Recording survives an app crash (MKV/fragmented MP4 + remux)

## Quick reference
| Thing | Value |
|---|---|
| WGC support check | `GraphicsCaptureSession.IsSupported()` |
| No-border request | `session.IsBorderRequired = false` (build 20348+) |
| OCR engine | `OcrEngine.TryCreateFromUserProfileLanguages()` |
| GDI grab | `Graphics.CopyFromScreen` |
| ffmpeg desktop | `-f gdigrab -i desktop` |
| Stop ffmpeg | write `q` to stdin |

## FAQ
**Do I need any permission or manifest capability to capture the screen on Windows?**
A plain Win32/WPF desktop app needs none for GDI or Windows Graphics Capture (WGC). A packaged (MSIX) app that wants borderless capture or capture without the picker declares the `graphicsCaptureProgrammatic` / `graphicsCaptureWithoutBorder` restricted capabilities (**unverified** names, check the capability list); the user can also turn screen capture off for apps in Settings > Privacy.

**Why is the yellow border showing and can I hide it?**
WGC draws it so the user knows capture is live. On Windows 10 build 20348+ / Windows 11 you can request `IsBorderRequired = false`, which may prompt the user once via `GraphicsCaptureAccess.RequestAccessAsync` (**unverified**). Do not try to paint over it.

**Can I record games?**
Monitor capture of a borderless-window game is fine. Never inject a DLL or hook a game's swap chain; that is how anti-cheat bans happen ([[Overlays, FPS Counters and Anti-Cheat Safety]]).

**Can I ship ffmpeg inside a paid app?**
Yes with an LGPL build (dynamic libraries or the separate `ffmpeg.exe`), shipping its licence text and saying where the source is. A GPL build (with x264/x265) forces your app's licence terms too if you link it; calling the separate exe is the usual safe route, but read [[Open Source, Closed Source and Licences]].

**Is Windows OCR free and offline?**
Yes. `Windows.Media.Ocr.OcrEngine` runs locally with the language packs the user has installed; no key, no cost. Accuracy is fine for UI text and weak for handwriting.

**How do I sell a screenshot tool against the free Snipping Tool and ShareX?**
Pick a niche the free tools do badly: game screenshots with metadata, privacy redaction, OCR-to-table, or team uploads. Price around US$10–20 / €10–20 / £10–20 one-off; see [[Selling Apps MOC]].

**Will antivirus flag my app?**
Screen capture plus global hotkeys plus an unsigned exe looks like spyware to heuristics. Sign the installer ([[Code Signing and SmartScreen]]) and avoid hidden-window capture.

**Where do uploads go?**
Nowhere by default. Uploads must be a clear user action, with the destination shown, and the link copied only after success.
**Can a web app record the screen?**
Yes: `getDisplayMedia` + `MediaRecorder` work in modern browsers with a user prompt every session. System audio capture support varies by browser and OS.

**How do I build "save the last 30 seconds"?**
A rolling segment recorder (ffmpeg `-f segment -segment_wrap`) or an in-memory ring buffer of encoded packets, then concatenate on demand. Keep keyframes frequent (every 1–2 s) so clips start cleanly.

**What about macOS?**
Use ScreenCaptureKit; plan for the Screen Recording permission and macOS's periodic reminders, and prefer the system picker where it fits.

---

## Unverified / changes fast
- `GraphicsCaptureAccess` borderless request API name and OS version.
- ffmpeg `ddagrab` syntax in your build; NAudio class names.
- Search budget ran out before re-checking WGC docs in 2026-11; facts above come from the earlier fetched pages.
- ScreenCaptureKit picker and reminder behaviour on current macOS; S3 multipart minimum part size.
- ffmpeg `segment_wrap` + `ddagrab` combination behaviour on current builds; browser system-audio support.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — ShareX, Greenshot and similar desktop capture codebases to study.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — OBS and game-capture related repos.
- [[Template - WPF Tray Utility]] — the starter for a tray-resident capture tool with hotkeys.
- [[Official Documentation Directory]] — where the Windows App SDK and WinRT docs live.
- Windows Graphics Capture docs: https://learn.microsoft.com/windows/uwp/audio-video-camera/screen-capture
- ShareX source (GPL-3.0): https://github.com/ShareX/ShareX
- FFmpeg licence and legal notes: https://ffmpeg.org/legal.html

## Sources
- https://learn.microsoft.com/en-us/uwp/api/windows.graphics.capture.graphicscapturesession.isborderrequired — `IsBorderRequired`, build requirement.
- https://learn.microsoft.com/en-us/uwp/api/windows.graphics.capture.graphicscapturesession — session API.
- https://learn.microsoft.com/windows/uwp/audio-video-camera/screen-capture — WGC overview, picker, frame pool.
- https://learn.microsoft.com/nl-be/windows/uwp/audio-video-camera/screen-capture-video — capture to video.
- https://microsoft.github.io/windows-docs-rs/doc/windows/Graphics/Capture/struct.GraphicsCaptureSession.html — Rust bindings.
- https://learn.microsoft.com/en-us/answers/questions/591417/about-window-graphics-capture-yellow-border — yellow border behaviour with other capturers.
- https://developer.mozilla.org/docs/Web/API/Screen_Capture_API — `getDisplayMedia` (from memory, not re-fetched 2026-12-01).
- https://developer.mozilla.org/docs/Web/API/MediaRecorder — `MediaRecorder` and `isTypeSupported` (from memory).
- https://developer.apple.com/documentation/screencapturekit — ScreenCaptureKit (from memory).
- https://ffmpeg.org/ffmpeg-formats.html#segment — segment muxer options (from memory).

## Related
- [[Launchers, Capture and Integrations]] · [[HDR, Monitors and Multi-Monitor]] · [[Overlays, FPS Counters and Anti-Cheat Safety]]
- [[Tray Utilities and Background Helpers Build Guide]] · [[Clipboard Managers Build Guide]]
- [[Open Source, Closed Source and Licences]] · [[Code Signing and SmartScreen]]
- [[Voice and Vision Features]] · [[Native Interop - P-Invoke, C++ and Native AOT]]
- [[App Types Playbook MOC]]
