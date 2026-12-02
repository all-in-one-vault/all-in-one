---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, overlays]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "How FPS counters and HUD overlays get data and draw (injected RTSS-style vs external click-through window), how to read frame times from PresentMon over ETW, the exact WPF window styles, and the design rules that keep an overlay compatible with Vanguard, EAC, BattlEye and VAC; plus low-overhead rendering (content-sized windows, change-only redraw, DirectComposition) and a secure local stream overlay for OBS."
use-when: ["building an FPS counter, HUD or stats overlay for games", "choosing between an injected overlay and an external window", "making a click-through, topmost, non-activating overlay in WPF or WinForms", "explaining to users why the overlay is anti-cheat friendly", "computing FPS, 1% and 0.1% lows from frame times"]
stack: [csharp, dotnet, wpf, win32, presentmon, etw]
level: intermediate
verified: 2026-11-27
---

# Overlays, FPS Counters and Anti-Cheat Safety

> [!summary] TL;DR
> - **Stay external.** Draw in your own layered + transparent + topmost + toolwindow + noactivate window; never hook `Present` inside the game. External overlays work over borderless/windowed games, not true exclusive fullscreen.
> - **Frame times without touching the game:** PresentMon (Intel, MIT) reads ETW. Current line is 2.x (v2.6.0 marked latest, 2026-09); since v2.3.1 the app can run without admin, and v2.4.0 added a headless CLI.
> - **1% low** = 1000 / 99th-percentile frame time (state which definition you use).
> - **Never** read/write game memory, inject DLLs, synthesise input or ship a kernel driver. Even AMD's Anti-Lag+ got CS2 players VAC-banned in 2023 for detouring game DLLs.
> - An overlapping window can stop a borderless game using independent flip (extra latency) — keep the overlay small and measure with PresentMon's `PresentMode`.

## Use this note when
- You are adding any on-screen element during gameplay: FPS, temps, timers, crosshair, notifications.
- You need to justify the overlay's anti-cheat posture to users or a storefront.

Read instead: [[FPS Counter and Frametime Capture with PresentMon]] for the capture pipeline in depth; [[Crosshair Overlay Without Injection]] for crosshairs; [[Anti-Cheat Compatibility Checklist]] for the release checklist; [[Overlays, Widgets and Desktop Skins Build Guide]] for desktop (non-game) widgets.

How FPS and HUD tools get their data and draw on screen, and how to build one **without injecting into games**. This note deliberately contains no anti-cheat bypass techniques. The goal is to stay on the safe side of the line. The release-time checklist, CI guard and test protocol are in [[Anti-Cheat Compatibility Checklist]].

## Two families of overlays

| | Injected overlay (RTSS, Steam, Discord, vendor overlays) | External overlay (your app) |
|---|---|---|
| How it draws | Hooks the game's graphics API (Present) inside the game process | Separate topmost, transparent, click-through window |
| Works over exclusive fullscreen | Yes | Generally no. Borderless/windowed only |
| Frame-time data | Measured in the hook | ETW via PresentMon (external) |
| Anti-cheat risk | Real. Some games block it or need special modes | Low, if you never touch the game process |
| Effort | High (D3D9–12, Vulkan, OpenGL hooks) | Low to medium |

**How RTSS works (high level):** it injects a hook engine into the target app and draws its on-screen display through the game's graphics API. By default it blocks injection into custom Direct3D runtimes outside the system folder, such as mods. Guides report that some anti-cheat games restrict the OSD or refuse server connections while RTSS runs. Per-game claims about RTSS modes and specific anti-cheats come from third-party guides and stay **unverified**. Overlays also fight each other for the same hook (Steam vs Discord vs RTSS). Community reports of Easy Anti-Cheat's "Untrusted system file" error naming GPU-vendor overlay DLLs and ReShade show the risk sits with DLLs loaded *inside* the game.

```mermaid
flowchart LR
  subgraph game["Game process (never touch)"]
    P[Present calls]
  end
  P -- ETW events --> PM[PresentMon session]
  PM -- CSV stdout --> APP[Your app: stats]
  APP --> OV[Overlay window: layered + transparent + topmost + noactivate]
  OV -. composited by DWM above .-> game
```

## Frame times without injection: PresentMon
- PresentMon (Intel GameTechDev, MIT licence) collects **ETW events** about `Present()` calls and display flips. It works for DX, OpenGL and Vulkan, desktop and UWP.
- Components:
  - **PresentData** library: low-level ETW collection.
  - **Console app**: CSV output.
  - **PresentMon Service + API**: frame data plus GPU telemetry via NVAPI and similar.
  - **Capture app**: GUI with its own overlay.
- Console options (verified on the console README): targeting `--process_name`, `--process_id`, `--exclude`, `--etl_file`; output `--output_file`, `--output_stdout`, `--no_csv`, `--multi_csv`, `--exclude_dropped`; timing `--delay`, `--timed`, `--terminate_after_timed`; sessions `--session_name`, `--stop_existing_session`, `--terminate_existing_session`; metric sets `--v1_metrics` / `--v2_metrics`; and `--restart_as_admin` when not elevated (the README doesn't state the exact privilege needed).
- Default CSV columns include `Application`, `ProcessID`, `PresentMode`, `FrameType`, `MsBetweenPresents`, `MsBetweenDisplayChange`, `MsUntilDisplayed`, `MsInPresentAPI`, `MsRenderPresentLatency`, `MsCPUBusy`, `MsCPUWait`, `MsGPULatency`, `MsGPUTime`, `MsGPUBusy`, `MsGPUWait`, `DisplayLatency`, `DisplayedTime`, `MsAnimationError`, `MsClickToPhotonLatency` and more. (Earlier versions of this note said "CPU/GPU busy"; the real names carry the `Ms` prefix.)
- Accuracy is lower for some OpenGL/Vulkan paths and with Hardware-Accelerated GPU Scheduling.
- **Integration options:**
  1. Bundle or launch PresentMon's console app and read its CSV from stdout.
  2. Use the PresentMon Service API.
  3. Link PresentData yourself (MIT). Option 1 is the fastest MVP.
- **Licence:** MIT is permissive, but keep the copyright notice. See [[Monetisation and Payments]] for licence hygiene when selling.
- **Release timeline (from the GitHub releases page, checked 2026-11):** v2.3.1 re-engineered the multi-process design so PresentMon can run **without Administrator** and ships `PresentMonAPI.dll` side by side with the service (dynamic loading); v2.4.0 added **headless CLI capture to CSV** and commands to list metrics/devices; v2.5.0 (April 2026, pulled and replaced by v2.5.1 on 29 June) rewrote the middleware/IPC and changed ETW session handling so some titles that block tracing can be measured; **v2.6.0 (21 September, marked Latest)** added D3D12 PSO compilation metrics, `presentmon-cli dump-caps`, and cut service CPU ~78% under load. Older console flags in this note come from the console README; re-check them against the version you bundle.
- Whether a given anti-cheat title lets ETW see its presents is up to that title. PresentMon's own changes are Intel's business; your app should just show "N/A" when no frames arrive, never try to work around it.

### Reading PresentMon from C#

Not run — check before use.
```csharp
// Launch PresentMon console for one process and stream frame times. Untested sketch.
public sealed class PresentMonReader : IDisposable
{
    private readonly System.Diagnostics.Process _p;
    public event Action<double>? FrameMs;        // MsBetweenPresents per frame

    public PresentMonReader(string presentMonExe, string processName, int seconds = 0)
    {
        var args = $"--process_name {processName} --output_stdout --stop_existing_session --session_name FpsOverlayPM";
        if (seconds > 0) args += $" --timed {seconds} --terminate_after_timed";
        _p = new System.Diagnostics.Process { StartInfo = new(presentMonExe, args)
        { UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true, CreateNoWindow = true } };
        int col = -1;
        _p.OutputDataReceived += (_, e) =>
        {
            if (string.IsNullOrEmpty(e.Data)) return;
            var cells = e.Data.Split(',');
            if (col < 0) { col = Array.IndexOf(cells, "MsBetweenPresents"); return; }   // header row
            if (col < cells.Length && double.TryParse(cells[col], System.Globalization.NumberStyles.Float,
                                                       System.Globalization.CultureInfo.InvariantCulture, out var ms))
                FrameMs?.Invoke(ms);
        };
        _p.Start(); _p.BeginOutputReadLine(); _p.BeginErrorReadLine();
    }

    public void Dispose()
    {
        try { if (!_p.HasExited) _p.Kill(); } catch { }
        _p.Dispose();
    }
}
```

If PresentMon reports an access error, offer a one-time "Run frame capture as admin" button that starts it with `--restart_as_admin`, rather than elevating your whole app.

**Compute what users care about:**
- FPS = 1000 / mean(frame ms).
- **1% low** = FPS at the 99th-percentile frame time. That is one common definition; some tools average the slowest 1% instead, so document which one you use.
- Frame-time graph = a rolling 2–5 s window.
- Show "N/A" honestly when ETW can't see the app.

Not run — check before use.
```csharp
public sealed class FrameStats
{
    private readonly Queue<double> _window = new();
    private readonly int _maxFrames;
    public FrameStats(int maxFrames = 5000) => _maxFrames = maxFrames;

    public void Add(double ms) { if (ms <= 0 || ms > 1000) return; _window.Enqueue(ms); while (_window.Count > _maxFrames) _window.Dequeue(); }

    public (double Avg, double Low1Pct, double Low01Pct, double StdDevMs) Compute()
    {
        if (_window.Count < 30) return (double.NaN, double.NaN, double.NaN, double.NaN);
        var a = _window.ToArray(); Array.Sort(a);
        double mean = a.Average();
        double P(double q) => a[Math.Min(a.Length - 1, (int)Math.Ceiling(q * a.Length) - 1)];
        double sd = Math.Sqrt(a.Sum(x => (x - mean) * (x - mean)) / a.Length);
        return (1000 / mean, 1000 / P(0.99), 1000 / P(0.999), sd);   // "percentile" definition of lows
    }
}
```

## Building an external click-through overlay
**Window styles:**
- `WS_EX_LAYERED | WS_EX_TRANSPARENT`: a layered window with the transparent flag passes mouse input through to whatever is underneath.
- `WS_EX_TOPMOST`: stays above normal windows (set it via `SetWindowPos`).
- `WS_EX_TOOLWINDOW`: keeps it out of the taskbar and Alt+Tab.
- `WS_EX_NOACTIVATE`: clicking it never steals focus from the game.

**WPF recipe:** `WindowStyle=None`, `AllowsTransparency=True`, `Background=Transparent`, `Topmost=True`, `ShowInTaskbar=False`. Then OR in the extended styles above with `SetWindowLongPtr(GWL_EXSTYLE)` after `SourceInitialized`.

Not run — check before use.
```csharp
// WPF overlay window code-behind. Untested sketch.
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;

public partial class OverlayWindow : Window
{
    const int GWL_EXSTYLE = -20;
    const long WS_EX_TRANSPARENT = 0x20, WS_EX_TOOLWINDOW = 0x80, WS_EX_LAYERED = 0x80000, WS_EX_NOACTIVATE = 0x08000000;
    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
    [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);

    private IntPtr _hwnd;
    public OverlayWindow()
    {
        WindowStyle = WindowStyle.None; AllowsTransparency = true; Background = System.Windows.Media.Brushes.Transparent;
        Topmost = true; ShowInTaskbar = false; ShowActivated = false; ResizeMode = ResizeMode.NoResize;
        SourceInitialized += (_, _) => { _hwnd = new WindowInteropHelper(this).Handle; SetClickThrough(true); };
    }

    /// true = HUD mode (clicks pass through); false = edit mode (drag elements).
    public void SetClickThrough(bool on)
    {
        long ex = GetWindowLongPtr(_hwnd, GWL_EXSTYLE).ToInt64() | WS_EX_LAYERED | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE;
        ex = on ? ex | WS_EX_TRANSPARENT : ex & ~WS_EX_TRANSPARENT;
        SetWindowLongPtr(_hwnd, GWL_EXSTYLE, new IntPtr(ex));
    }

    /// Cover exactly one monitor (physical pixels -> WPF DIPs via the window's DPI).
    public void PlaceOn(System.Drawing.Rectangle monitorBounds)
    {
        var dpi = System.Windows.Media.VisualTreeHelper.GetDpi(this);
        Left = monitorBounds.Left / dpi.DpiScaleX; Top = monitorBounds.Top / dpi.DpiScaleY;
        Width = monitorBounds.Width / dpi.DpiScaleX; Height = monitorBounds.Height / dpi.DpiScaleY;
    }
}
```

**Toggle interactivity:** remove `WS_EX_TRANSPARENT` while a hotkey is held, to let users drag or edit the HUD, then add it back.

**Performance:**
- Redraw at most at 10–30 Hz for text HUDs.
- Prefer a lightweight renderer (Direct2D or Win2D) over a heavy WebView.
- Never render at the game's frame rate.
- `AllowsTransparency=True` in WPF uses a software-composited layered window path that can cost CPU on large windows (general WPF behaviour; measure). Keep the overlay window as small as its content instead of full-screen when possible.

**Crosshair overlays:** a tiny centred layered window (an image or vector). Re-centre on resolution or monitor change. Some competitive communities consider external crosshairs an unfair advantage. Check each game's rules and add a warning. Full build: [[Crosshair Overlay Without Injection]].

**Overlays and presentation latency:** a borderless flip-model game can be promoted by DWM to *independent flip* (the game's frames go straight to the screen). Any other window overlapping it — your overlay included — can force DWM back to *composed* presentation unless the GPU can put the overlay on a spare hardware plane (multiplane overlay, MPO). That costs roughly a frame of latency on some setups (**unverified** magnitude). Mitigations:
1. Make the overlay window only as big as its content (a 200×60 FPS box, not a full-screen transparent window).
2. Offer "hide overlay in competitive mode" per profile.
3. Verify with PresentMon: the game's `PresentMode` should stay `Hardware: Independent Flip` (or `Hardware Composed: Independent Flip` with MPO) with your overlay visible.

**Platform alternative:** the **Xbox Game Bar widget SDK**. Widgets are UWP XAML apps rendered inside Game Bar's UI and distributed via the Microsoft Store. You get Game Bar's hotkey and pinning model without writing an overlay. The SDK is still maintained (latest 7.3.2607010, July 2026, per the changelog re-checked 2026-12-01; the 2020 landing page is just old). Full build: [[Xbox Game Bar Widget Build Guide]].

## Why injection gets people banned, and how to stay safe
- **Case study:** in October 2023 Valve warned that AMD's **Anti-Lag+** feature caused VAC bans in Counter-Strike 2. The feature detoured functions in the game's engine DLLs, and Valve treats any tampering with CS code as cheating. AMD pulled the driver, and Valve later reversed the bans and added a driver check. Even a GPU vendor's feature got banned for touching game code. A small indie tool gets no benefit of the doubt.
- **Drivers count too:** Riot Vanguard blocked FanControl's optional `inpoutx64.sys` driver (a known vulnerable driver), producing warnings for users of an unrelated app. Ship no drivers.
- Lossless Scaling's Steam page says the community has found it safe with anti-cheat games but that this "cannot be guaranteed." Copy that honesty in your own marketing.

### The anti-cheat families your users will run

Public, high-level facts only. Behaviour changes without notice; none of these vendors publishes an allow-list.

| Anti-cheat | Used by (examples) | Runs as | What its owner says publicly | What it means for your utility |
|---|---|---|---|---|
| **Riot Vanguard** | VALORANT, League of Legends | Kernel driver, usually from boot; tray icon VGTray | Can block files from loading and tells the user with a Windows/tray notification naming the file; enables Secure-Boot-like standards while on (Riot support page, checked 2026-11) | Never ship a driver; expect any vulnerable driver on the PC to be blocked; a blocked-file notification naming your exe is a support emergency |
| **Easy Anti-Cheat** (Epic) | Fortnite, Apex Legends, Elden Ring, many others | Kernel driver + service while the game runs | "Untrusted system file" errors point at DLLs loaded into the game (often overlays, ReShade) | Your exe must never be loaded into the game; keep overlays external |
| **BattlEye** | PUBG, Rainbow Six Siege, DayZ, Escape from Tarkov | Kernel driver + service while the game runs | Per-game; blocks known-bad drivers and modules (general public description, **unverified** details) | Same rules; no handles with VM/write rights to the game |
| **VAC** (Valve) | Counter-Strike 2, Dota 2 | User-mode, server-side bans | Valve treats any modification of game code as cheating (Anti-Lag+ case) | Never detour or patch; external tools are fine |
| **FACEIT Anti-Cheat** | CS2 and other titles on the FACEIT platform | Kernel driver | FACEIT support (checked 2026-12-01): TPM 2.0 and Secure Boot mandatory from 2025-11-25; IOMMU and VBS rolled out from 2025-04 and mandatory above 3,000 Elo from 2025-08, with further waves; aims to shut out vulnerable drivers, EFI cheats and DMA devices | Never ship a driver; never suggest disabling VBS, Secure Boot or TPM for performance |
| **Ricochet** (Activision) and other platform clients | Call of Duty | Kernel driver | Stricter for competitive play (**unverified** specifics) | Offer a "competitive mode" that disables overlay and optional tweaks |

**Safe-by-design rules for your app:**
1. **Never** inject DLLs, hook APIs or call `WriteProcessMemory` / `CreateRemoteThread` on a game process.
2. **Never read game memory** either. Read-only access is still detected and is the basis of ESP cheats.
3. Use only OS- or driver-level public APIs: the foreground hook out-of-context, ETW, DXGI/WGC capture, vendor SDKs.
4. Don't automate input inside games (macros, turbo, recoil scripts). That breaks most games' terms.
5. Open game processes only with `PROCESS_QUERY_LIMITED_INFORMATION` (and `SYNCHRONIZE` to wait for exit) if at all.
6. Sign your binaries (see [[Choosing an App Stack]]). Unsigned helper processes look suspicious to users and to some anti-cheats (unverified as a ban factor).
7. Publish a plain-English "What we do and don't touch" page.
8. Bundle no kernel drivers.

## Low-overhead overlay techniques

An overlay is judged by two numbers: how much it costs the game (frame time, presentation mode) and how much it costs the PC when idle. Techniques in order of impact:

| Technique | Effect | How |
|---|---|---|
| **Content-sized windows** | Keeps independent flip / MPO possible; less composition work | One small window per HUD element (FPS box, temps box), not one full-screen canvas |
| **Update at human rates** | Most CPU cost is redraw, not data | Text 4–10 Hz, graphs ≤ 30 Hz, static elements only on change |
| **Redraw only on change** | Zero cost when values are steady | Compare the formatted string before redrawing ("143 FPS" → "143 FPS" = no redraw) |
| **GPU-composited surface for animated content** | Avoids WPF software path for transparent windows | DirectComposition visual + D3D11 swap chain for composition (`CreateSwapChainForComposition`, `DXGI_ALPHA_MODE_PREMULTIPLIED`, `DXGI_SWAP_EFFECT_FLIP_SEQUENTIAL`) and Direct2D/DirectWrite for text |
| **Glyph caching** | Text rendering dominates small overlays | Cache rendered digit glyphs or use DirectWrite text layouts reused between frames |
| **No per-frame allocations** | GC pauses in .NET show up as overlay hitches | Pre-allocate strings/buffers; use `string.Create` or cached `"0".."999"` strings |
| **Background priority for your process** | Your work yields to the game | EcoQoS (`PROCESS_POWER_THROTTLING_EXECUTION_SPEED`) for the tray process, normal priority for the render thread only if animated |
| **Sleep when hidden** | Idle cost → ~0 | Stop timers when the game leaves the foreground or the overlay is toggled off |
| **One data hub** | One PresentMon session, one telemetry poll, many consumers | A `TelemetryHub` publishes snapshots; overlay, widget and logger subscribe |

DirectComposition outline (C++/WinRT or raw COM; the same calls work from C# through Vortice.Windows or similar wrappers):

Not run — check before use.
```cpp
// 1. Window ex-styles: WS_EX_NOREDIRECTIONBITMAP | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_TOPMOST | WS_EX_NOACTIVATE.
//    No WS_EX_LAYERED: DirectComposition supplies the per-pixel alpha.
// 2. Devices
D3D11CreateDevice(nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, D3D11_CREATE_DEVICE_BGRA_SUPPORT,
                  nullptr, 0, D3D11_SDK_VERSION, &d3d, nullptr, nullptr);
d3d.As(&dxgiDevice);
CreateDXGIFactory2(0, IID_PPV_ARGS(&factory));
DXGI_SWAP_CHAIN_DESC1 sc{};
sc.Width = w; sc.Height = h; sc.Format = DXGI_FORMAT_B8G8R8A8_UNORM; sc.SampleDesc.Count = 1;
sc.BufferUsage = DXGI_USAGE_RENDER_TARGET_OUTPUT; sc.BufferCount = 2;
sc.SwapEffect = DXGI_SWAP_EFFECT_FLIP_SEQUENTIAL; sc.AlphaMode = DXGI_ALPHA_MODE_PREMULTIPLIED;
factory->CreateSwapChainForComposition(dxgiDevice.Get(), &sc, nullptr, &swapChain);
// 3. Composition tree
DCompositionCreateDevice(dxgiDevice.Get(), IID_PPV_ARGS(&dcomp));
dcomp->CreateTargetForHwnd(hwnd, TRUE /*topmost*/, &target);
dcomp->CreateVisual(&visual);
visual->SetContent(swapChain.Get());
target->SetRoot(visual.Get());
dcomp->Commit();
// 4. Draw with Direct2D into the back buffer (premultiplied alpha, clear to transparent), then swapChain->Present(1, 0)
//    ONLY when content changed. Never run a render loop for static text.
```

The comment in step 1 matters: with DirectComposition use `WS_EX_NOREDIRECTIONBITMAP` and skip `WS_EX_LAYERED`; mixing the two is a common reason for black or invisible windows. Click-through still needs `WS_EX_TRANSPARENT`. Verify hit-testing on your Windows build.

## What great looks like

| Check | Target |
|---|---|
| Game presentation | `PresentMode` unchanged with overlay on vs off (PresentMon, 30 s each) on a GPU with MPO; if it changes, the UI warns and offers "compact overlay" |
| Frame-time impact | Avg FPS and P1 low within run-to-run noise (ABAB) with the overlay on |
| Overlay CPU | < 0.5 % of one core at 10 Hz text updates; 0 % when hidden |
| Memory | Stable over a 2-hour session (no growth in private bytes or GDI/USER objects) |
| Focus | Never takes focus; never shows on the desktop when the game isn't in front |
| Readability | Legible over bright and dark scenes (outline or backplate), scales with DPI, respects HDR (SDR white level) |
| Placement | Snaps to corners with safe margins; remembers per-monitor positions; works on monitors with negative coordinates |
| Honesty | Every number labelled; "N/A" instead of zero when data is missing |
| Anti-cheat | No handle to the game beyond query-limited/synchronize; no DLL in the game; competitive-mode toggle per profile |

## Second worked example: a stream overlay served to OBS as a browser source

Context: streamers want their FPS, GPU temperature and current game shown **on stream**, but don't want anything drawn over their own screen. The best overlay for them is not a window at all: the tray app serves a small web page that OBS shows as a **Browser Source**. The game's presentation is untouched, and OBS composites the page into the stream.

Architecture:
- The tray app runs a tiny HTTP + WebSocket server bound to **127.0.0.1 only** (never `0.0.0.0`).
- `/overlay?token=<random>` serves static HTML/CSS/JS; the page opens `ws://127.0.0.1:<port>/live?token=<random>` and receives one JSON snapshot per second from the same `TelemetryHub` the on-screen overlay uses.
- The user copies the URL from the app's settings into OBS (Add → Browser Source). Themes are just CSS.

Not run — check before use.
```csharp
// ASP.NET Core minimal API (.NET 9/10) hosted inside the tray app.
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text.Json;

var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));   // persist per install; let the user regenerate it
var builder = WebApplication.CreateSlimBuilder();
builder.WebHost.ConfigureKestrel(o => o.ListenLocalhost(48731));       // loopback only
var app = builder.Build();
app.UseWebSockets();

// Reject requests with an unexpected Host header (DNS-rebinding defence) or a wrong token.
app.Use(async (ctx, next) =>
{
    var host = ctx.Request.Host.Host;
    if (host is not ("127.0.0.1" or "localhost")) { ctx.Response.StatusCode = 421; return; }
    if (ctx.Request.Query["token"] != token) { ctx.Response.StatusCode = 403; return; }
    await next();
});

app.MapGet("/overlay", () => Results.Content(OverlayHtml.Page, "text/html; charset=utf-8"));

app.Map("/live", async (HttpContext ctx, TelemetryHub hub) =>
{
    if (!ctx.WebSockets.IsWebSocketRequest) { ctx.Response.StatusCode = 400; return; }
    using var ws = await ctx.WebSockets.AcceptWebSocketAsync();
    using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
    while (ws.State == WebSocketState.Open && await timer.WaitForNextTickAsync(ctx.RequestAborted))
    {
        var s = hub.Latest;                                              // immutable snapshot
        var json = JsonSerializer.SerializeToUtf8Bytes(new { fps = s.Fps, p1 = s.P1Low, gpuC = s.GpuTempC, game = s.GameName });
        await ws.SendAsync(json, WebSocketMessageType.Text, true, ctx.RequestAborted);
    }
});

await app.RunAsync();
```

`TelemetryHub` (registered in DI) and `OverlayHtml.Page` are your own types. ASP.NET Core in a tray app adds noticeable size; a raw `HttpListener` or a small embedded server works too if size matters.

Rules:
- **Security:** loopback binding, an unguessable token, a Host-header check against DNS rebinding, no endpoints that change settings (read-only), and no CORS headers. Any web page the user visits can try to reach `127.0.0.1`; the token and Host check are what stop it. See [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- **Privacy:** the stream audience sees whatever the page shows. Default to FPS and game name only; temperatures, hardware names and profile names are opt-in.
- **Cost:** OBS's browser source runs Chromium; keep the page free of animation loops (CSS transitions on change only) so OBS's own CPU use stays low.
- **Same data, three surfaces:** on-screen overlay, Game Bar widget ([[Xbox Game Bar Widget Build Guide]]) and stream overlay all read `TelemetryHub`. That is the architecture to aim for.
- Related: [[Stream Deck and OBS Plugins Build Guide]].

## Common AI mistakes with overlays

| Mistake | Fix |
|---|---|
| Recommending a DirectX `Present` hook "for performance" | That is injection; never in an anti-cheat-safe tool |
| A full-screen transparent WPF window with a `Canvas` | Content-sized windows |
| `DispatcherTimer` at 16 ms "for smoothness" | 4–10 Hz text, change-only redraw |
| Re-asserting `HWND_TOPMOST` on a timer | Only on foreground change |
| Showing FPS as 0 when PresentMon isn't running | "N/A" with a reason |
| Mixing `WS_EX_LAYERED` with DirectComposition | `WS_EX_NOREDIRECTIONBITMAP` for DComp windows |
| Serving a stream overlay on `0.0.0.0` | Loopback only, token, Host-header check |
| Claiming "100 % anti-cheat safe" | "Doesn't touch the game; no vendor guarantees third-party tools" |

## Edge cases and failure modes

| Case | Symptom | Handling |
|---|---|---|
| Exclusive fullscreen game | Overlay invisible | Detect via `SHQueryUserNotificationState` and show "switch to borderless" tip |
| Game with its own "always on top" | Overlay flickers behind | Re-assert `HWND_TOPMOST` on foreground change only (not in a loop) |
| Multi-monitor with different DPI | Overlay misplaced/scaled | Per-monitor DPI awareness; place per monitor |
| Several overlays at once | Conflicting hotkeys, stacked HUDs | Detect RTSS/Steam/Discord overlays by process name and offer to hide yours |
| PresentMon can't see the app | No frames | Show "N/A", suggest the admin capture option |
| HAGS enabled | Some frame metrics less accurate | Show a footnote |

## Testing
- Click-through test: overlay on top of a borderless game; mouse clicks and drags must reach the game.
- Focus test: toggling HUD edit mode must not take focus from the game until the user clicks the overlay.
- Benchmark sanity: compare your FPS/1% low with PresentMon's own capture app on the same 60 s run.
- Run the [[Anti-Cheat Compatibility Checklist]] test protocol with the overlay enabled.

## Decision guide

| You want | Do this | Avoid |
|---|---|---|
| FPS / frame-time numbers | PresentMon console or service API | Hooking `Present`, reading game counters from memory |
| Temps, clocks, GPU load | Vendor SDKs (NVAPI, ADLX, IGCL telemetry), PresentMon service telemetry, or read from HWiNFO's shared memory with the user's consent (**unverified** licence terms) | Shipping your own sensor driver |
| Text HUD over the game | External layered window, 10–30 Hz redraw | Full-screen transparent WPF window redrawing at 144 Hz |
| Overlay in exclusive fullscreen | Tell users to use borderless, or integrate as an Xbox Game Bar widget | Injecting to draw inside the game |
| Hotkey to show/edit HUD | `RegisterHotKey` | Low-level keyboard hooks |
| Stats shown in Discord/OBS | Push data out (OBS websocket text source, Discord presence) | Reading other apps' memory |

## Worked example

Goal: when a per-game audio-switcher tray app (here `AudioSwitch`) switches profile because a game came to the foreground, show a small "CS2 profile · Headset · 143 FPS" badge for three seconds in the top-right corner of **the monitor the game is on**, then fade. It must never take focus, never appear over exclusive fullscreen (where it can't), and pause entirely in anti-cheat titles mode ([[Anti-Cheat Compatibility Checklist]]).

### Step 1 — find the game's monitor and fullscreen state

The foreground watcher already gives you an `hwnd` (from `SetWinEventHook(EVENT_SYSTEM_FOREGROUND = 0x0003, …, WINEVENT_OUTOFCONTEXT)`). Ask Windows which monitor it is on and whether the shell thinks a D3D fullscreen app is running.

`SHQueryUserNotificationState` returns a `QUERY_USER_NOTIFICATION_STATE`: `QUNS_NOT_PRESENT = 1`, `QUNS_BUSY = 2` (fullscreen app, or presentation), `QUNS_RUNNING_D3D_FULL_SCREEN = 3`, `QUNS_PRESENTATION_MODE = 4`, `QUNS_ACCEPTS_NOTIFICATIONS = 5`, `QUNS_QUIET_TIME = 6`, `QUNS_APP = 7` (Windows Store app fullscreen). Borderless games usually report `QUNS_BUSY`, true exclusive fullscreen reports `3`. Treat `3` as "overlay will be invisible".

Not run — check before use.
```csharp
// src/AudioSwitch.Overlay/GameScreen.cs
using System.Runtime.InteropServices;

public static partial class GameScreen
{
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct MONITORINFOEX
    {
        public int cbSize;          // must be Marshal.SizeOf<MONITORINFOEX>() = 104
        public RECT rcMonitor;      // full monitor, physical pixels (virtual-screen coordinates)
        public RECT rcWork;         // minus taskbar
        public uint dwFlags;        // MONITORINFOF_PRIMARY = 1
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string szDevice; // "\\.\DISPLAY1"
    }

    private const uint MONITOR_DEFAULTTONEAREST = 2;
    [LibraryImport("user32.dll")] private static partial IntPtr MonitorFromWindow(IntPtr hwnd, uint flags);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern bool GetMonitorInfo(IntPtr hMon, ref MONITORINFOEX mi);
    [DllImport("shell32.dll")] private static extern int SHQueryUserNotificationState(out int state);

    public sealed record Info(RECT Monitor, RECT Work, string Device, bool ExclusiveFullscreen);

    public static Info? For(IntPtr gameHwnd)
    {
        IntPtr mon = MonitorFromWindow(gameHwnd, MONITOR_DEFAULTTONEAREST);
        var mi = new MONITORINFOEX { cbSize = Marshal.SizeOf<MONITORINFOEX>() };
        if (!GetMonitorInfo(mon, ref mi)) return null;
        bool exclusive = SHQueryUserNotificationState(out int s) == 0 && s == 3; // QUNS_RUNNING_D3D_FULL_SCREEN
        return new Info(mi.rcMonitor, mi.rcWork, mi.szDevice, exclusive);
    }
}
```

`szDevice` (`\\.\DISPLAY2`) is the same GDI device name the display-configuration APIs use (see [[Windows Display Settings Cookbook]]), so if the app also changes a per-monitor setting, the badge and that change always agree on "which monitor".

### Step 2 — a content-sized badge window

Reuse `OverlayWindow` above but size it to its text (about 320 × 48 DIPs), not the whole monitor. That keeps the WPF layered-window cost low and reduces the chance of knocking the game out of independent flip.

Not run — check before use.
```csharp
// src/AudioSwitch.Overlay/ProfileBadge.cs
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;

public sealed class ProfileBadge : OverlayWindow
{
    private readonly TextBlock _text = new()
    {
        Foreground = Brushes.White, FontSize = 15, FontWeight = FontWeights.SemiBold,
        Margin = new Thickness(12, 8, 12, 8)
    };
    private readonly DispatcherTimer _hide = new() { Interval = TimeSpan.FromSeconds(3) };

    public ProfileBadge()
    {
        SizeToContent = SizeToContent.WidthAndHeight;
        Content = new Border
        {
            Background = new SolidColorBrush(Color.FromArgb(0xCC, 0x11, 0x11, 0x18)), // `#CC111118`
            CornerRadius = new CornerRadius(8), Child = _text
        };
        _hide.Tick += (_, _) => { _hide.Stop(); FadeOut(); };
    }

    public void Show(GameScreen.Info screen, string message)
    {
        if (screen.ExclusiveFullscreen) return;           // invisible anyway: use a tray balloon instead
        _text.Text = message;
        Opacity = 1;
        if (!IsVisible) Show();                           // ShowActivated = false in the base class
        UpdateLayout();
        var dpi = VisualTreeHelper.GetDpi(this);
        // top-right of the work area, 16 DIP margin
        Left = screen.Work.Right / dpi.DpiScaleX - ActualWidth - 16;
        Top  = screen.Work.Top   / dpi.DpiScaleY + 16;
        _hide.Stop(); _hide.Start();
    }

    private void FadeOut()
    {
        var a = new DoubleAnimation(1, 0, TimeSpan.FromMilliseconds(250));
        a.Completed += (_, _) => Hide();
        BeginAnimation(OpacityProperty, a);
    }
}
```

Mixed-DPI trap: `VisualTreeHelper.GetDpi(this)` returns the DPI of the monitor the window is *currently* on. On first show it may still be on the primary monitor, so the maths is off by the scale ratio. Fix: set the app to Per-Monitor V2 in `app.manifest` (`<dpiAwareness>PerMonitorV2</dpiAwareness>`), position once, handle `DpiChanged`, and position again. Or position with `SetWindowPos` in physical pixels and skip the DIP conversion.

### Step 3 — wire it to the profile engine and the policy

Not run — check before use.
```csharp
// in the tray app's composition root
profileEngine.ProfileApplied += (hwnd, exePath, profile) =>
{
    var features = featurePolicy.For(exePath);             // anti-cheat titles mode (see checklist note)
    if (!features.Overlay) return;                          // paused: say so in the tray tooltip instead
    var screen = GameScreen.For(hwnd);
    if (screen is null) return;
    string fps = frameStats.Compute() is var s && !double.IsNaN(s.Avg) ? $" · {s.Avg:0} FPS" : "";
    dispatcher.Invoke(() => badge.Show(screen, $"{profile.Name} · {profile.AudioDeviceName}{fps}"));
};
```

FPS only appears when PresentMon is already running for that game; the badge never starts a capture by itself.

### Step 4 — re-assert topmost only on foreground change

Some borderless games set themselves `HWND_TOPMOST`. Re-assert once per `EVENT_SYSTEM_FOREGROUND`, never in a timer:

Not run — check before use.
```csharp
[DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
const uint SWP_NOSIZE = 0x0001, SWP_NOMOVE = 0x0002, SWP_NOACTIVATE = 0x0010, SWP_SHOWWINDOW = 0x0040;
static readonly IntPtr HWND_TOPMOST = new(-1);

void ReassertTopmost(IntPtr overlayHwnd) =>
    SetWindowPos(overlayHwnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
```

### Step 5 — verify you didn't break independent flip

Run the game borderless, start PresentMon for it, and trigger the badge. Compare the `PresentMode` column before and during the badge. If it drops from `Hardware: Independent Flip` to `Composed: Flip` and stays there while the badge is visible, either shrink it further, move it off the game's monitor, or turn the badge off in that game's profile. Record the result in the per-game test table.

## Pitfalls
- **Full-screen transparent window.** Costs CPU (WPF software layered path) and can break independent flip. Fix: size the window to the content.
- **Stealing focus.** A click on the overlay alt-tabs a fullscreen game out. Fix: `WS_EX_NOACTIVATE`, `ShowActivated = false`.
- **Re-asserting topmost in a timer.** Causes flicker and fights other overlays. Fix: re-assert only on foreground change.
- **Wrong DPI placement.** Overlay lands off-centre on a 150 % monitor. Fix: per-monitor V2 awareness and per-monitor placement.
- **Mixing 1% low definitions.** Users compare your number with CapFrameX/NVIDIA overlay and file bugs. Fix: document the definition and offer both.
- **Elevating the whole app for PresentMon.** Fix: rely on non-admin PresentMon 2.3.1+; offer a one-off elevated capture only if needed.
- **Marketing "undetectable".** Signals cheating intent. Fix: "external only, never touches games".

## Quick reference

| Window style | Value | Why |
|---|---|---|
| `WS_EX_TRANSPARENT` | `0x00000020` | Mouse passes through (with layered) |
| `WS_EX_TOOLWINDOW` | `0x00000080` | Hidden from taskbar and Alt+Tab |
| `WS_EX_TOPMOST` | `0x00000008` | Above normal windows (set via `SetWindowPos(HWND_TOPMOST)`) |
| `WS_EX_LAYERED` | `0x00080000` | Per-pixel alpha / colour key |
| `WS_EX_NOACTIVATE` | `0x08000000` | Never takes focus |
| `GWL_EXSTYLE` | `-20` | Index for `SetWindowLongPtr` |
| `HWND_TOPMOST` | `(IntPtr)(-1)` | `SetWindowPos` insert-after |
| PresentMon frame column | `MsBetweenPresents` | Frame time |
| PresentMon display column | `MsBetweenDisplayChange` | What actually reached the screen |
| PresentMon mode column | `PresentMode` | Independent flip vs composed |
| `EVENT_SYSTEM_FOREGROUND` | `0x0003` | WinEvent for foreground change |
| `WINEVENT_OUTOFCONTEXT` | `0x0000` | Callback runs in your process, no DLL injection |
| `QUNS_RUNNING_D3D_FULL_SCREEN` | `3` | Exclusive fullscreen: overlay won't show |
| `SWP_NOACTIVATE` | `0x0010` | Reposition without taking focus |

## FAQ

**Why can't my overlay show over some games?**
True exclusive fullscreen gives the game the display directly, so DWM can't composite your window over it. Detect it with `SHQueryUserNotificationState` returning `3` and suggest borderless, or offer a Game Bar widget ([[Xbox Game Bar Widget Build Guide]]).

**Is an external overlay "anti-cheat safe"?**
It stays outside the game process, which is the line every anti-cheat vendor draws, but no vendor guarantees it. Make it optional and paused in anti-cheat titles mode; see [[Anti-Cheat Compatibility Checklist]].

**Does PresentMon need admin?**
Since v2.3.1 the PresentMon app and service can run without Administrator. The standalone console capture may still ask for elevation on some setups; offer a one-off elevated capture rather than elevating the tray app. Details in [[FPS Counter and Frametime Capture with PresentMon]].

**Why does my FPS number differ from the NVIDIA or RTSS overlay?**
Different tools measure at different points (`MsBetweenPresents` vs `MsBetweenDisplayChange`) and define 1% low differently. State your definition in the UI and offer both.

**Can the overlay hurt latency?**
It can, if it overlaps the game and the GPU can't put it on a spare overlay plane: DWM then composes the game instead of letting it use independent flip. Keep the window tiny and check `PresentMode` with PresentMon.

**How do I put the overlay on the right monitor with mixed DPI?**
Use `MonitorFromWindow` on the game's `hwnd`, Per-Monitor V2 DPI awareness, and position after the window has moved to that monitor (handle `DpiChanged`). See [[HDR, Monitors and Multi-Monitor]].

**Does an overlay look different in HDR?**
Yes: WPF renders in SDR and DWM maps it into the HDR desktop at the "SDR content brightness" level, so white text can look dim or grey next to an HDR game. Use bold, high-contrast text and avoid pure white backgrounds.

**Can I sell a feature that shows GPU temperature on the overlay?**
Yes, using vendor user-mode SDKs (NVML, ADLX, IGCL), never a bundled driver. See [[GPU Telemetry - Temps, Clocks and Power]].

**How do I show my stats on stream without drawing over my game?**
Serve a small local web page and add it to OBS as a Browser Source. Bind to 127.0.0.1, protect it with a token and a Host-header check, and keep it read-only.

**Is DirectComposition worth it over WPF for an FPS box?**
For a text box that changes a few times a second, WPF or a GDI layered window is fine. Use DirectComposition when the overlay animates (graphs at 30 Hz, transitions) or is large, because WPF renders transparent windows in software.

**Do FACEIT or Vanguard care about my overlay window?**
Neither publishes rules for external windows. Both enforce boot and driver integrity (FACEIT requires TPM 2.0 and Secure Boot from 2025-11-25), which matters if your app ships a driver; an external window that never opens the game isn't in that category. Still offer a competitive mode that hides it.

## Unverified / changes fast
- PresentMon CLI flag names and column sets change between 2.x releases; v2.6.0 adds `presentmon-cli dump-caps` (re-check before bundling).
- Latency cost of losing independent flip because of an overlay (setup-dependent).
- Per-title RTSS and overlay restrictions (third-party guides).
- BattlEye and Ricochet specifics (no first-party page checked); FACEIT's VBS/IOMMU rollout waves below 3,000 Elo.
- Xbox Game Bar widget SDK maintenance status (landing page dates from 2020).

- Hit-testing behaviour of click-through `WS_EX_NOREDIRECTIONBITMAP` + DirectComposition windows across Windows 11 builds.

## Key takeaways
- RTSS-style injected overlays are powerful but carry anti-cheat risk. Staying external is the right default for a solo seller.
- PresentMon (ETW, MIT) gives you frame times and 1% lows without touching the game. Its column names are `Ms`-prefixed (`MsBetweenPresents`, `MsCPUBusy`, `MsGPUBusy`).
- A click-through overlay is layered + transparent + topmost + toolwindow + noactivate. It works over borderless, not exclusive fullscreen.
- Even AMD got CS2 players banned by detouring game DLLs, so never modify or read game processes.

## Feature ideas to reuse
- An "Anti-cheat safe: external only" badge and an explainer page.
- A frame-time graph with 1% and 0.1% lows plus a CSV export. Benchmark runs sell well.
- A hotkey to toggle HUD edit mode (drag elements, then lock them as click-through).
- A crosshair editor with presets and per-game enable, plus a fairness warning.
- An "Overlay conflict" detector that warns if RTSS, Steam or Discord overlays are active (by process names).
- An optional Game Bar widget version of the HUD.
- "Latency view" using PresentMon's `MsClickToPhotonLatency`/`DisplayLatency` columns where available.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — PresentMon, CapFrameX and MangoHud (Group 3) for frame data; OBS (read only) for capture; Special K and ReShade (Group 5) as the injected designs to avoid.
- [[Reference Repos - Windows Desktop Apps]] — ModernFlyouts and Twinkle Tray for small, non-activating, topmost flyout windows in .NET/Electron.
- [[Template - WPF Tray Utility]] — the project shape the overlay window plugs into.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `SetWindowLongPtr`, `SetWindowPos`, monitor and DPI recipes.
- [[Cookbook - WPF and WinUI UI Recipes]] — transparent windows, animations and per-monitor DPI in WPF.
- PresentMon source and releases: https://github.com/GameTechDev/PresentMon
- Extended window styles: https://learn.microsoft.com/en-us/windows/win32/winmsg/extended-window-styles
- SHQueryUserNotificationState: https://learn.microsoft.com/en-us/windows/win32/api/shellapi/nf-shellapi-shqueryusernotificationstate

- [[Xbox Game Bar Widget Build Guide]] — the widget alternative, now confirmed maintained.
- [[Stream Deck and OBS Plugins Build Guide]] — OBS integration patterns.
- [[Web Security - OWASP Top 10 2025, CSP and Headers]] — securing a local web server.
- DirectComposition: https://learn.microsoft.com/en-us/windows/win32/directcomp/directcomposition-portal

## Sources
Checked 2026-11:
- https://github.com/GameTechDev/PresentMon/releases — v2.3.1 non-admin, v2.4.0 headless CLI, v2.5.x ETW/IPC rewrite, v2.6.0 latest
- https://support.riotgames.com/riot/performance/what-is-vanguard — kernel driver, boot start, blocked-file notifications
Earlier research (2026-11, first pass):
- https://github.com/GameTechDev/PresentMon
- https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md
- https://raw.githubusercontent.com/GameTechDev/PresentMon/main/README-ConsoleApplication.md
- https://www.guru3d.com/download/rtss-rivatuner-statistics-server-download
- https://learn.microsoft.com/en-us/windows/win32/winmsg/extended-window-styles
- https://learn.microsoft.com/en-us/gaming/game-bar/
- https://www.pcgamer.com/valve-warns-counter-strike-2-players-use-amds-anti-lag-feature-get-banned
- https://www.tomshardware.com/news/counter-strike-2-check-amd-drivers-anti-lag-plus-prevent-bans
- https://store.steampowered.com/app/993090/Lossless_Scaling/
- https://github.com/Rem0o/FanControl.Releases/issues/1694
- https://learn.microsoft.com/en-us/answers/questions/5840101/easy-anti-cheat-untrusted-system-file-globalrootde

- https://support.faceit.com/hc/en-us/articles/23117181142556 — FACEIT Windows Security Requirements FAQ (search result, 2026-12-01)
- https://learn.microsoft.com/en-us/gaming/game-bar/changelog — Game Bar SDK 7.3.2607010 (July 2026) newest (re-checked 2026-12-01)

## Related
- [[FPS Counter and Frametime Capture with PresentMon]] — capture pipeline, metrics, bundling
- [[Crosshair Overlay Without Injection]] — crosshair build
- [[Anti-Cheat Compatibility Checklist]] — release checklist and CI guard
- [[Game Detection and Per-Game Profiles]] — fullscreen modes and when to show the overlay
- [[Performance Tweaks - Real vs Placebo]] — A/B harness that reuses `FrameStats`
- [[Overlays, Widgets and Desktop Skins Build Guide]] — desktop widgets
- [[Game UI Types and HUD Design]] — HUD layout and readability
- [[Xbox Game Bar Widget Build Guide]] — putting a panel in Win+G instead of your own window
- [[GPU Telemetry - Temps, Clocks and Power]] — temps, clocks and power for the HUD
- [[Network Ping, Jitter and Packet Loss Monitor for Games]] — ping/jitter/loss badge for the overlay
