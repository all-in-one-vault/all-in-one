---
created: 2026-11-28
updated: 2026-12-01
tags: [app-building, gaming-utility, presentmon, frametime]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "How to build an FPS counter and frame-time capture without touching the game: PresentMon 2.x (ETW, MIT) versions and privileges, console/CLI and service-API integration, CSV columns and PresentMode values, correct FPS / 1% low / stutter maths, frame generation, bundling and licence; plus a minimal direct-ETW counter, the PresentMon service API flow and a community benchmark board with server-side validation."
use-when: ["adding an FPS counter, frame-time graph or benchmark mode to a utility", "choosing between bundling PresentMon console, the service API or PresentData", "computing 1% lows and stutter the same way users' other tools do", "checking whether a game is in independent flip or composed mode", "proving a tweak with A/B frame-time captures"]
stack: [csharp, dotnet, etw, presentmon]
level: intermediate
verified: 2026-11-28
---

# FPS Counter and Frametime Capture with PresentMon

> [!summary] TL;DR
> - **PresentMon** (Intel GameTechDev, MIT) reads ETW events for `Present()` calls and display flips — DirectX, OpenGL, Vulkan — with **no injection**.
> - Releases (GitHub, checked 2026-11): v2.3.1 runs **without admin**; v2.4.0 adds **headless CLI to CSV**; v2.5.x rewrites middleware/IPC; **v2.6.0 (2026-09-21) is Latest** with `presentmon-cli dump-caps`.
> - Fastest MVP: launch the console/CLI for one process, read CSV from stdout, track `MsBetweenPresents` (and `MsBetweenDisplayChange` for what reached the screen).
> - **FPS = 1000 / mean frame time** (not mean of per-frame FPS). **1% low** = 1000 / 99th-percentile frame time — say which definition you use.
> - Show "N/A" honestly when ETW sees no frames; never try to work around a game that blocks tracing.

## Use this note when
- You're adding any frame-rate or frame-time feature, a benchmark mode, or "Prove it" A/B tests.

Read instead: [[Overlays, FPS Counters and Anti-Cheat Safety]] for drawing the HUD and the anti-cheat background; [[Performance Tweaks - Real vs Placebo]] for the A/B harness.

## How it works

```mermaid
flowchart LR
  G[Game calls Present] --> K[Windows graphics kernel + DWM emit ETW events]
  K --> S[PresentMon ETW session]
  S --> C[Console/CLI: CSV rows per frame]
  S --> SV[PresentMon Service: metrics + telemetry API]
  C --> A[Your app: parse, stats, graph]
  SV --> A
```

- ETW providers used include DXGI, D3D9, DxgKrnl and Win32k/DWM (provider list from PresentMon's docs as remembered; **unverified** exact set).
- Because it only *observes* system events, it doesn't load anything into the game — that's why it's the safe source of truth for a utility.
- Accuracy notes from the README: some OpenGL/Vulkan paths and Hardware-Accelerated GPU Scheduling reduce the accuracy of some metrics.

## Versions and what changed (GitHub releases page, checked 2026-11)

| Version | Date | Relevant changes |
|---|---|---|
| 2.1.0 | 13 Jun (2024, **unverified** year) | Animation Error metric, Intel-PresentMon provider |
| 2.2.0 | 1 Oct | ETW backend overhaul (event latency ~1000 ms → ~30 ms), mouse click-to-photon |
| 2.3.0 | 17 Dec | Frame generation tracking (XeSS XeFG, AMD Fluid Motion Frames), `FrameType`, XeLL latency, Animation Time |
| 2.3.1 | 10 Jun | **Runs without Administrator**; `PresentMonAPI.dll` side-by-side with the service, dynamic loading; Battlemage telemetry |
| 2.4.0 | 11 Nov | **Headless CLI capture to CSV**; list stats/metrics/devices; `MsBetweenSimulationStart`, `MsPCLatency` (beta) |
| 2.4.1 | 16 Jan 2026 | Bug fixes (leaks, RPC hangs) |
| 2.5.0 / 2.5.1 | Apr / 29 Jun 2026 | Middleware + IPC rewrite, new query framework, system device for CPU metrics (ID 65536); ETW lifecycle changes let some tracing-blocking titles be measured; 2.5.0 pulled, use 2.5.1 |
| **2.6.0** | **21 Sep 2026 (Latest)** | D3D12 PSO compilation metrics, OS DDI flip events, display metadata, source/layer IDs in CSV, `presentmon-cli dump-caps`, service CPU −78% |

Pin the version you bundle, test it, and re-test column names on every upgrade.

## Integration options

| Option | Effort | Pros | Cons |
|---|---|---|---|
| **A. Launch console/CLI, read CSV from stdout** | Low | Simple, isolated process, easy to kill | Parse text; flags/columns change between versions |
| **B. PresentMon Service + API (`PresentMonAPI.dll`)** | Medium | Live metrics, telemetry (GPU power/clock), multi-client | Service install; API surface evolves |
| **C. Link PresentData (C++)** | High | Full control | You own ETW session handling and updates |

Start with A; move to B when you need telemetry or multiple consumers.

### Console flags you'll use (from the console README; re-check for your version)

| Purpose | Flags |
|---|---|
| Target | `--process_name <exe>`, `--process_id <pid>`, `--exclude <exe>` |
| Output | `--output_stdout`, `--output_file <path>`, `--no_csv`, `--multi_csv`, `--exclude_dropped` |
| Timing | `--delay <s>`, `--timed <s>`, `--terminate_after_timed` |
| Session | `--session_name <name>`, `--stop_existing_session`, `--terminate_existing_session` |
| Metrics | `--v1_metrics` / `--v2_metrics` |
| Elevation | `--restart_as_admin` (older builds; 2.3.1+ shouldn't need it) |

### Reading frames (reuse from the overlays note)

`PresentMonReader` (launch + parse `MsBetweenPresents`) and `FrameStats` (avg, 1% low, 0.1% low, SD) are in [[Overlays, FPS Counters and Anti-Cheat Safety]]. A more complete row parser that keeps several columns:

Not run — check before use.
```csharp
public sealed record FrameRow(double MsBetweenPresents, double? MsBetweenDisplayChange, string PresentMode,
                              string? FrameType, bool Dropped);

public sealed class PresentMonCsvParser
{
    private Dictionary<string, int>? _cols;
    private static readonly System.Globalization.CultureInfo Inv = System.Globalization.CultureInfo.InvariantCulture;

    /// Feed every stdout line. Returns a row for frame lines, null for header/empty/unparseable lines.
    public FrameRow? Parse(string line)
    {
        if (string.IsNullOrWhiteSpace(line)) return null;
        var cells = line.Split(',');
        if (_cols is null)                                   // first line is the header
        {
            _cols = cells.Select((c, i) => (c.Trim(), i)).ToDictionary(t => t.Item1, t => t.i, StringComparer.OrdinalIgnoreCase);
            return null;
        }
        string? Get(string name) => _cols.TryGetValue(name, out var i) && i < cells.Length ? cells[i] : null;
        double? Num(string name) => double.TryParse(Get(name), System.Globalization.NumberStyles.Float, Inv, out var v) ? v : null;

        var ms = Num("MsBetweenPresents");
        if (ms is null) return null;
        return new FrameRow(ms.Value, Num("MsBetweenDisplayChange"), Get("PresentMode") ?? "",
                            Get("FrameType"), Get("Dropped") == "1");
    }
}
```

## Metrics: definitions users will compare against

| Metric | Definition | Notes |
|---|---|---|
| Frame time | `MsBetweenPresents` (app cadence) | What the game produced |
| Displayed frame time | `MsBetweenDisplayChange` | What reached the screen; better for "smoothness" |
| Average FPS | `1000 / mean(frame ms)` over the window | Not the mean of per-frame FPS (that overweights fast frames) |
| 1% low (percentile) | `1000 / P99(frame ms)` | PresentMon/CapFrameX-style "P1" |
| 1% low (average) | `1000 / mean(slowest 1% of frame ms)` | Some tools use this; lower number |
| 0.1% low | Same with P99.9 / slowest 0.1% | Needs ≥ 10,000 frames to mean anything |
| Frame-time SD | Standard deviation of frame ms | Jitter |
| Stutter count | Frames > 2× the rolling median (or > 50 ms) | A heuristic; document it |
| Latency | `MsPCLatency`, `MsClickToPhotonLatency`, `DisplayLatency` where available | Depends on version and vendor support |

**Frame generation:** with DLSS FG / FSR FG / AFMF / XeFG, newer versions tag rows with `FrameType` (application vs generated). Show both "rendered FPS" and "displayed FPS", and say which the counter shows.

### PresentMode values (what the column tells you)

| Value (as printed) | Meaning | Implication |
|---|---|---|
| `Hardware: Legacy Flip` | Exclusive fullscreen | External overlays won't show |
| `Hardware: Independent Flip` | Borderless/fullscreen promoted to direct scan-out | Lowest latency; your overlay may break this |
| `Hardware Composed: Independent Flip` | Independent flip with an overlay plane (MPO) | Overlay coexisting well |
| `Composed: Flip` | DWM composes the frame | Extra latency vs independent flip |
| `Composed: Copy with GPU GDI` / `CPU GDI` | Old blt-model windowed | Candidate for "Optimizations for windowed games" |

(Strings as printed by PresentMon 1.x/2.x from memory — **verify** with a capture.)

**Re-checked 2026-11-28 against the console README:** the exact list is `Hardware: Legacy Flip`, `Hardware: Legacy Copy to front buffer`, `Hardware: Independent Flip`, `Composed: Flip`, `Hardware Composed: Independent Flip`, `Composed: Copy with GPU GDI`, `Composed: Copy with CPU GDI`. The one missing from the table above, `Hardware: Legacy Copy to front buffer`, is an old blt-model exclusive-fullscreen path; treat it like Legacy Flip (overlay won't show). Anything else (including `Unknown`) → show "unknown mode".

### CSV details that trip parsers (README, re-checked 2026-11-28)

- **There is no `Dropped` column in the default output.** A frame that never reached the screen has `DisplayedTime` = `NA` (and its display-based columns are `NA` too). The `FrameRow` parser above reads `Dropped` and will always see `false`; treat `DisplayedTime == "NA"` as dropped instead (see the worked example). `--exclude_dropped` removes those rows entirely.
- **`FrameType` only appears with `--track_frame_type`** (marked Beta). Without it you can't separate generated frames.
- **The time column changes name** with flags: `CPUStartTime` by default, `CPUStartQPC` with `--qpc_time`, `CPUStartQPCTime` with `--qpc_time_ms`, `CPUStartDateTime` with `--date_time`. Look columns up by header, never by position.
- **Columns can disappear:** `--no_track_gpu` drops the GPU latency/busy/wait columns and `VideoBusy`; `--no_track_input` drops `MsClickToPhotonLatency`; `--no_track_display` (needs the other two) drops `AllowsTearing`, `PresentMode`, `DisplayLatency` and `DisplayedTime`. `--v1_metrics` / `--v2_metrics` replace most defaults.
- **Extra default columns** beyond the quick-reference list: `SwapChainAddress`, `PresentRuntime`, `SyncInterval`, `PresentFlags`, `AllowsTearing`, `MsCPUWait`, `MsGPUTime`, `MsGPUWait`, `VideoBusy`, `DisplayedTime`, `AnimationTime`, `MsAllInputToPhotonLatency`, `InstrumentedLatency`, `MsInPresentAPI`, `MsRenderPresentLatency`, `MsBetweenSimulationStart`, `MsPCLatency`, `MsBetweenAppStart`. `VidPnSourceId`, `LayerIndex` and `PresentId` need `--write_display_metadata`.
- **`AllowsTearing`** is `1` when partial frames may be shown (VRR off/tearing allowed) — useful to explain "why does it tear" support tickets.
- **Multiple swap chains:** one game can present from more than one swap chain (launcher, menu, main). Group rows by `SwapChainAddress` and pick the busiest one for the counter, or FPS will look doubled.
- The README doesn't say which privilege the console needs; `--restart_as_admin` exists. Whether membership of the **Performance Log Users** group is enough is **unverified**.

## Building the counter UX
- Update text at 4–10 Hz; graph at 30 Hz max; compute stats on a 2–5 s rolling window (live) and the whole run (benchmark).
- Benchmark mode: hotkey start/stop, optional `--timed 60`, save CSV + a summary JSON (avg, P1, P0.1, SD, stutters, game, GPU, driver, resolution, app version).
- Comparison card: A vs B with the delta and "no significant difference" when |Δ| < 2 % (see [[Performance Tweaks - Real vs Placebo]]).
- Show an honest status line: "Measuring CS2 via ETW", "No frames seen (game may block tracing or isn't presenting)".

## Bundling and licence
- MIT: include PresentMon's copyright and licence text in your third-party notices.
- Ship the exact console/CLI build you tested next to your exe; verify its Authenticode signature (Intel signs releases, **unverified** for every artifact) or its SHA-256 before launching it.
- Run it as a child process with `CreateNoWindow`, kill it on exit, and use a unique `--session_name` so a crash doesn't leave your session blocking the next run (`--stop_existing_session`).

## Worked example

Goal: give an FPS/benchmark tool (here `FrameBench`) a "Prove it" A/B mode that answers the question users keep asking about "boost" settings — *does switching to the High Performance power plan actually raise FPS?* On most desktops the honest answer is "no measurable difference"; on some laptops it is real. The benchmark lets users see that for themselves instead of trusting marketing. The same flow works for any setting the app can switch itself (an overlay on/off, a per-game profile on/off).

Plan: 60 s capture with setting A (the user's normal power plan), 60 s with setting B (High Performance), same scene, compare average FPS, P1 low and stutter count, and report "no significant difference" when the delta is under 2 %.

### Step 1 — launch PresentMon for the game's pid

Use the pid from the foreground watcher, not the process name (two `cs2.exe` processes, or a launcher with the same name, would mix rows).

Not run — check before use.
```csharp
// src/FrameBench.Bench/PresentMonCapture.cs
using System.Diagnostics;
using System.Threading.Channels;

public sealed class PresentMonCapture : IAsyncDisposable
{
    private readonly Process _p;
    private readonly Channel<string> _lines = Channel.CreateUnbounded<string>();

    public PresentMonCapture(string presentMonExe, int pid, int seconds)
    {
        string args = string.Join(' ',
            $"--process_id {pid}", "--output_stdout", "--no_track_input",   // we don't need click-to-photon
            "--session_name FrameBenchCapture", "--stop_existing_session",
            $"--timed {seconds}", "--terminate_after_timed");
        _p = new Process
        {
            StartInfo = new ProcessStartInfo(presentMonExe, args)
            {
                UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardOutput = true, RedirectStandardError = true
            },
            EnableRaisingEvents = true
        };
        _p.OutputDataReceived += (_, e) => { if (e.Data is null) _lines.Writer.TryComplete(); else _lines.Writer.TryWrite(e.Data); };
        _p.ErrorDataReceived += (_, e) => { if (e.Data is not null) Trace.WriteLine("[PresentMon] " + e.Data); };
        _p.Start(); _p.BeginOutputReadLine(); _p.BeginErrorReadLine();
    }

    public IAsyncEnumerable<string> Lines(CancellationToken ct) => _lines.Reader.ReadAllAsync(ct);

    public async ValueTask DisposeAsync()
    {
        try { if (!_p.HasExited) { _p.Kill(entireProcessTree: true); await _p.WaitForExitAsync(); } } catch { }
        _p.Dispose();
    }
}
```

`_p` is *your* child process, so `HasExited` and `Kill` on it are fine. Never call them on the game.

### Step 2 — parse rows with the dropped-frame fix and swap-chain grouping

Not run — check before use.
```csharp
// src/FrameBench.Bench/FrameRowParser.cs
public sealed record BenchFrame(string SwapChain, double FrameMs, double? DisplayMs, bool Displayed, string Mode);

public sealed class FrameRowParser
{
    private Dictionary<string, int>? _c;
    private static readonly IFormatProvider Inv = System.Globalization.CultureInfo.InvariantCulture;

    public BenchFrame? Parse(string line)
    {
        if (string.IsNullOrWhiteSpace(line)) return null;
        var cells = line.Split(',');
        if (_c is null) { _c = cells.Select((h, i) => (h.Trim(), i)).ToDictionary(t => t.Item1, t => t.i, StringComparer.OrdinalIgnoreCase); return null; }
        string? Get(string n) => _c.TryGetValue(n, out var i) && i < cells.Length ? cells[i] : null;
        double? Num(string n) => double.TryParse(Get(n), System.Globalization.NumberStyles.Float, Inv, out var v) ? v : null;

        if (Num("MsBetweenPresents") is not double ms || ms <= 0 || ms > 1000) return null;
        string displayed = Get("DisplayedTime") ?? "";
        return new BenchFrame(Get("SwapChainAddress") ?? "", ms, Num("MsBetweenDisplayChange"),
                              Displayed: !displayed.Equals("NA", StringComparison.OrdinalIgnoreCase),
                              Mode: Get("PresentMode") ?? "");
    }
}
```

After the run, keep only the swap chain with the most rows: `frames.GroupBy(f => f.SwapChain).MaxBy(g => g.Count())`.

### Step 3 — summarise one run

Not run — check before use.
```csharp
public sealed record RunSummary(int Frames, double AvgFps, double P1LowFps, double P01LowFps,
                                int Stutters, double DroppedPct, string DominantMode);

public static class Summariser
{
    public static RunSummary Summarise(IReadOnlyList<BenchFrame> f)
    {
        var ms = f.Select(x => x.FrameMs).OrderBy(x => x).ToArray();
        double Pct(double q) => ms[Math.Clamp((int)Math.Ceiling(q * ms.Length) - 1, 0, ms.Length - 1)];
        double median = Pct(0.5);
        // stutter: frame > 2x rolling median. A whole-run median is a fine first approximation.
        int stutters = f.Count(x => x.FrameMs > 2 * median && x.FrameMs > 8);
        return new RunSummary(
            ms.Length,
            1000 / ms.Average(),
            1000 / Pct(0.99),
            ms.Length >= 10_000 ? 1000 / Pct(0.999) : double.NaN,   // hide 0.1% lows on short runs
            stutters,
            100.0 * f.Count(x => !x.Displayed) / f.Count,
            f.GroupBy(x => x.Mode).MaxBy(g => g.Count())!.Key);
    }
}
```

A 60 s run at 144 FPS gives about 8,640 frames, which is under the 10,000 needed for a meaningful 0.1% low, so the UI shows "—" for it. Suggest 90 s runs for high-refresh users who want 0.1% lows.

### Step 4 — the A/B flow

1. User picks a repeatable scene (a benchmark mode, a training map, standing still in a menu-free area) and presses the benchmark hotkey.
2. App applies **setting A** (the user's normal power plan), waits 3 s (the plan applies immediately, the wait is for the user to settle), captures 60 s.
3. Tray notification: "Run A done. Return to the same spot, press the hotkey again."
4. App applies **setting B** (High Performance), captures 60 s.
5. Restore the user's original setting, whatever happens (in a `finally`, journalled first as in [[Performance Tweaks - Real vs Placebo]]).
6. Compare: `delta = (B.AvgFps - A.AvgFps) / A.AvgFps`. If `|delta| < 0.02` and the P1 lows are within 3 %, show "No measurable difference". Also check `DominantMode` matched in both runs; if it changed (say, your overlay forced `Composed: Flip` in one run), the comparison is invalid and the card says so.

Better still, do ABAB (four runs) and compare the A pair with the B pair; the run-to-run noise between the two A runs tells you how big a difference has to be before it means anything. The general method is in [[Performance Tweaks - Real vs Placebo]] and [[Benchmarks and Performance Tests]].

### Step 5 — save the evidence

Write `bench-YYYY-MM-DD-HHmm.json` with both summaries, game exe, GPU name and driver version (from the vendor SDK), resolution, refresh rate, HDR on/off, PresentMon version, and app version. Keep the raw CSVs next to it so a user can attach them to a support ticket or open them in CapFrameX.

## What great looks like

A frame-time feature is good enough to ship when it agrees with the tools users already trust and never lies about what it measured.

- [ ] **Agreement:** on the same 60 s capture, average FPS within 1 % and P1 low within 3 % of Intel's PresentMon app or CapFrameX (same metric definition).
- [ ] **Labels:** every number says what it is: "Avg FPS (presented)", "1% low (P99 frame time)", "Displayed FPS". A definitions page is one click away.
- [ ] **Honest empty states:** "Waiting for frames", "No frames seen — this game may block tracing", "Exclusive fullscreen: overlay hidden, capture still running". Never a zero shown as if it were a measurement.
- [ ] **Overhead:** the capture pipeline (PresentMon child + parser + stats) adds under 1 % CPU on a 6-core CPU at 240 FPS, and the UI thread is never blocked by parsing.
- [ ] **Robustness:** the app survives PresentMon crashing, the game restarting with a new pid, two swap chains, a column missing because of a flag, and a locale that uses `,` as decimal separator.
- [ ] **Reproducibility:** a saved run contains raw CSV + summary JSON + system info + PresentMon version, and re-summarising the CSV gives the same numbers.
- [ ] **Frame generation:** rendered and displayed rates are separate when `FrameType` is available; when it is not, the UI says "frame generation not detected/separated".
- [ ] **Licence:** PresentMon's MIT notice is in About/third-party notices; the bundled binary's hash is checked before launch.

## Option D: a minimal counter straight from ETW (no PresentMon binary)

For a tiny "FPS only" counter you can subscribe to the DXGI and DxgKrnl ETW providers yourself with `Microsoft.Diagnostics.Tracing.TraceEvent` (MIT, NuGet). You give up display-side metrics (`MsBetweenDisplayChange`, `PresentMode`, latency), frame-generation tagging and every fix Intel has made, so treat this as a fallback or a learning exercise, not a replacement.

| Provider | GUID (verify against the provider manifest on your build) | Useful events |
|---|---|---|
| Microsoft-Windows-DXGI | `CA11C036-0102-4A2D-A6AD-F03CFED5D3C9` | `Present` start/stop per process (D3D10+ apps) |
| Microsoft-Windows-DxgKrnl | `802EC45A-1E99-4B83-9920-87C98277BA9D` | Flip/present history, VSync, queue events (what PresentMon uses for display timing) |
| Microsoft-Windows-D3D9 | `783ACA0A-790E-4D7F-8451-AA850511C6B9` | D3D9 present (old games) |

GUIDs are as remembered from PresentMon's `ETW/` headers — **unverified**; check with `logman query providers | findstr /i dxg` before relying on them.

Not run — check before use.
```csharp
// Counts DXGI Present calls per process per second. Needs admin or membership of "Performance Log Users".
using Microsoft.Diagnostics.Tracing;
using Microsoft.Diagnostics.Tracing.Session;
using System.Collections.Concurrent;

public sealed class EtwPresentCounter : IDisposable
{
    static readonly Guid Dxgi = new("CA11C036-0102-4A2D-A6AD-F03CFED5D3C9");
    readonly TraceEventSession _session;
    readonly ConcurrentDictionary<int, int> _counts = new();
    readonly Thread _pump;

    public EtwPresentCounter(string sessionName = "MyAppPresentCounter")
    {
        _session = new TraceEventSession(sessionName) { StopOnDispose = true };   // real-time session
        _session.EnableProvider(Dxgi, TraceEventLevel.Informational);
        _session.Source.Dynamic.All += e =>
        {
            // Present_Start is the event to count; match by name so a changed event ID doesn't silently break counting.
            if (e.ProviderGuid == Dxgi && e.EventName.StartsWith("Present/Start", StringComparison.OrdinalIgnoreCase))
                _counts.AddOrUpdate(e.ProcessID, 1, (_, c) => c + 1);
        };
        _pump = new Thread(() => _session.Source.Process()) { IsBackground = true, Name = "etw-pump" };
        _pump.Start();
    }

    /// Call once per second from a timer: returns presents in the last interval for that pid and resets it.
    public int TakeCount(int pid) => _counts.TryRemove(pid, out var c) ? c : 0;

    public void Dispose() => _session.Dispose();
}
```

Notes for this path:
- **Privileges.** Real-time ETW sessions need Administrator or the **Performance Log Users** group (Microsoft's ETW docs). That is why PresentMon 2.3.1+ moved to a service: the service holds the privilege so the UI doesn't need it.
- **Session leaks.** ETW sessions survive a crashed process. Always use a fixed session name and stop an existing session with that name at startup (`TraceEventSession.GetActiveSession(name)?.Stop()`), or you hit the system limit of 64 sessions.
- **Presents ≠ displayed frames.** A game can present faster than the display shows (tearing off, or frames dropped). Label the number "presents per second".
- **Event names.** TraceEvent's dynamic parser names events from the manifest; print `e.EventName` once in a debug build to confirm the exact string on your Windows build.

## Option B in practice: the PresentMon service API

When you need live metrics without parsing text, or GPU telemetry alongside frame times, use `PresentMonAPI2` from the service install. The shape (from the 2.x SDK headers as remembered — **verify every name against the header you ship with**, the API moved in 2.5):

1. `pmOpenSession(&session)` — connects to the PresentMon service over its IPC.
2. `pmStartTrackingProcess(session, pid)` — begins tracking one game.
3. Build an array of `PM_QUERY_ELEMENT { metric, stat, deviceId, arrayIndex }` (for example `PM_METRIC_PRESENTED_FPS` with `PM_STAT_AVG`, `PM_METRIC_FRAME_TIME` with `PM_STAT_PERCENTILE_99`, `PM_METRIC_GPU_POWER` with the GPU's device id).
4. `pmRegisterDynamicQuery(session, &query, elements, count, windowSizeMs, metricOffsetMs)` — the service fills in each element's `dataOffset`/`dataSize`.
5. Poll on a timer: `pmPollDynamicQuery(query, pid, blob, &swapChainCount)` and read each value at its `dataOffset`.
6. Tear down in reverse: `pmFreeDynamicQuery`, `pmStopTrackingProcess`, `pmCloseSession`.

Design consequences:
- The **service is a separate install** (Intel's installer or your own MSI that installs it). Your app must handle "service not installed", "service stopped" and "service version older than the API DLL" with clear messages and a fallback to the console/CLI path.
- Use `presentmon-cli dump-caps` (2.6.0+) during support to see which metrics a user's GPU and driver expose.
- Wrap the C API in a small C++/CLI-free layer: either a C# P/Invoke wrapper over the flat C functions, or a tiny native sidecar that prints JSON. P/Invoke works because the API is plain C (`extern "C"`, handles and structs).

## Second worked example: a community benchmark board (web + Discord)

Context: a game community wants players to share benchmark runs ("my 7800X3D + 4070 gets X in this map") on a website and in a Discord channel. The desktop tool produces the summary JSON from Step 5 above; the server never sees raw frames unless the user attaches the CSV.

The hard part is trust: the client can lie. Design the board so that cheating is pointless rather than impossible.

Not run — check before use.
```ts
// server/schema.ts — validate every upload (zod 3.x)
import { z } from "zod";

export const RunSummary = z.object({
  frames: z.number().int().min(600).max(2_000_000),          // at least ~10 s at 60 FPS
  avgFps: z.number().positive().max(2000),
  p1LowFps: z.number().positive().max(2000),
  p01LowFps: z.number().positive().max(2000).nullable(),
  stutters: z.number().int().min(0),
  droppedPct: z.number().min(0).max(100),
  dominantMode: z.string().max(64),
}).refine(r => r.p1LowFps <= r.avgFps * 1.001, "1% low cannot exceed average")
  .refine(r => r.p01LowFps === null || r.p01LowFps <= r.p1LowFps * 1.001, "0.1% low cannot exceed 1% low");

export const Upload = z.object({
  schemaVersion: z.literal(1),
  appVersion: z.string().max(32),
  presentMonVersion: z.string().max(32),
  game: z.object({ exe: z.string().max(128), build: z.string().max(64).optional() }),
  system: z.object({
    gpu: z.string().max(128), driver: z.string().max(64), cpu: z.string().max(128),
    resolution: z.string().regex(/^\d{3,5}x\d{3,5}$/), refreshHz: z.number().int().min(24).max(1000),
    hdr: z.boolean(), frameGen: z.enum(["off", "dlss", "fsr", "afmf", "xefg", "unknown"]),
  }),
  run: RunSummary,
  csvSha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),  // lets moderators match an attached CSV
});
```

Rules that make the board useful:
- **Re-derive, don't trust.** If the user attaches the CSV, the server recomputes the summary with the same maths (port `Summariser` to TypeScript and share test vectors with the C# version) and marks the run "verified from CSV". Runs without a CSV are "self-reported".
- **Group like with like.** Only compare runs with the same game build, resolution, frame-generation setting and `dominantMode`. Mixing frame-gen and native runs is the most common way such boards mislead people.
- **Show spread, not just a top score.** Median and interquartile range per GPU, with the count of runs, beat a leaderboard of the single highest average (which rewards whoever lied best).
- **Discord side.** A bot posts a compact embed for each verified run and offers a "compare with mine" button; see [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Security, Permissions and Abuse Prevention]] for rate limits and upload validation. Never let the bot download arbitrary attachments without size and type limits.
- **Privacy.** Hardware strings and game lists are low-risk but still personal data under UK/EU GDPR and several US state laws when tied to an account; publish runs under a display name and let users delete them.

## Common AI mistakes with frame-time code

| Mistake | Consequence | Fix |
|---|---|---|
| `avgFps = frames.Average(f => 1000 / f.ms)` | Overstates FPS, badly in stuttery runs | `1000 / frames.Average(f => f.ms)` |
| Hard-coding column indices from one sample CSV | Breaks on the next PresentMon release or when a flag changes | Header lookup by name |
| Parsing with `double.Parse(s)` | Fails or misreads in locales using `,` | `CultureInfo.InvariantCulture` |
| Reading stdout synchronously on the UI thread | UI freezes at high FPS | Async reader + `Channel<T>` + batched UI updates |
| Updating a chart point per frame | Chart library eats more CPU than the game | Aggregate to 30 Hz; ring buffer of the last N frames |
| Targeting `--process_name` | Mixes launcher/second instance frames | `--process_id` from the foreground watcher |
| Elevating the whole app "because ETW needs admin" | Every bug becomes an elevated bug; UAC prompt on login | PresentMon 2.3.1+ service, or a one-off elevated helper |
| Treating generated frames as rendered | Doubles the number users compare with others | `--track_frame_type` and two separate figures |
| Computing 0.1% lows on 2,000 frames | Meaningless number that swings wildly | Hide below 10,000 frames |
| Starting a new ETW session name per run | Leaked sessions hit the 64-session limit | One fixed name; stop existing on start |

## Pitfalls
- **Averaging FPS instead of frame time.** Inflated averages. Fix: `1000 / mean(ms)`.
- **Mixed 1% low definitions.** Fix: pick one, label it, optionally show both.
- **Too few frames for 0.1% lows.** Fix: hide 0.1% until ≥ 10,000 frames.
- **Parsing with the current culture.** `12,5` in some locales. Fix: invariant culture (as above).
- **Column positions hard-coded.** They move between versions. Fix: index by header name.
- **Leaving the child process running.** Fix: kill on dispose and on app exit; Job object with kill-on-close for the child is fine (it's *your* child, not the game).
- **Measuring with your overlay changing.** It affects presentation. Fix: constant overlay during A/B.
- **Treating "no frames" as an error dialog.** Fix: quiet status line.
- **Reading a `Dropped` column that isn't there.** Fix: dropped = `DisplayedTime` is `NA`.
- **Counting two swap chains as one.** FPS doubles in games with a separate launcher or UI swap chain. Fix: group by `SwapChainAddress`.
- **Targeting by process name.** Mixes rows from launchers or a second instance. Fix: `--process_id` from the foreground watcher.
- **Comparing runs with different `PresentMode`.** Fix: refuse the comparison and explain why.

## Checklist
- [ ] Bundled PresentMon version pinned and its notice in About.
- [ ] Header-based CSV parsing, invariant culture.
- [ ] Unique session name; stale session cleanup.
- [ ] Definitions page for FPS / 1% low / stutter.
- [ ] Frame generation shown separately when `FrameType` exists.
- [ ] Compared against Intel's PresentMon app or CapFrameX on the same 60 s run (within ~1 %).

## Quick reference

| Item | Value |
|---|---|
| Repo | `github.com/GameTechDev/PresentMon` (MIT) |
| Latest (2026-11) | v2.6.0 (2026-09-21) |
| Non-admin since | v2.3.1 |
| Headless CLI since | v2.4.0 |
| Key columns | `Application`, `ProcessID`, `PresentMode`, `FrameType`, `MsBetweenPresents`, `MsBetweenDisplayChange`, `MsUntilDisplayed`, `MsCPUBusy`, `MsGPUBusy`, `MsGPULatency`, `DisplayLatency`, `MsClickToPhotonLatency`, `MsAnimationError` |
| FPS | `1000 / mean(MsBetweenPresents)` |
| 1% low (P1) | `1000 / P99(MsBetweenPresents)` |
| Dropped frame | `DisplayedTime` = `NA` |
| Frame generation column | `FrameType`, needs `--track_frame_type` (Beta) |
| Group rows by | `SwapChainAddress` |

## FAQ

**Does a "boost" setting (power plan, overlay off, colour setting) change FPS?**
Often not measurably: power plans matter mostly on laptops, and driver colour adjustments run in the display pipeline, not in the game's rendering. The worked example's A/B benchmark lets users check on their own PC; report "no measurable difference" when the delta is under ~2 %.

**Is using PresentMon safe with anti-cheat?**
It observes ETW events from Windows and never opens or injects into the game. Some titles block tracing; then you just show "N/A" and never try to work around it. See [[Anti-Cheat Compatibility Checklist]].

**Does an FPS tool need admin to show FPS?**
PresentMon 2.3.1+ was re-engineered to run without Administrator. If the console build you bundle still reports an access error, offer a one-off elevated capture for that run rather than elevating the tray app.

**Why is my FPS different from the NVIDIA overlay or RTSS?**
They measure at different points (present vs display change) and often average over different windows. Label which column you use and offer "displayed FPS" from `MsBetweenDisplayChange`.

**How do I show FPS with DLSS or FSR frame generation on?**
Capture with `--track_frame_type` and show rendered FPS (application frames only) and displayed FPS (all frames) separately. Never present the generated number as the game's real render rate.

**Can I show FPS on a second monitor rather than over the game?**
Yes, and it avoids any presentation impact. A small always-on-top window on the other monitor, or the tray tooltip, is enough; see [[HDR, Monitors and Multi-Monitor]].

**Does HDR change the numbers?**
Not the maths; frame times are frame times. HDR games may present through a different path, so check `PresentMode` before comparing an HDR run with an SDR run.

**Can I ship PresentMon inside a paid app?**
Yes, it's MIT: keep Intel's copyright and licence text in your third-party notices, pin the version and check the binary's hash before launching it.

**Does VRR (G-SYNC/FreeSync) change what I should show?**
With VRR on and the game under the refresh cap, presented and displayed frame times are close. Above the cap, frames queue or tear depending on settings; `AllowsTearing` and `MsBetweenDisplayChange` explain the difference. Show displayed FPS when VRR is on and the user asks "how smooth is it".

**Why does the frame-time graph look like a comb with frame generation on?**
Generated frames alternate with rendered ones and have very different pacing. Plot application frames and displayed frames as two series (or offer a toggle) rather than one zig-zag line.

**Does it work for Vulkan and OpenGL games?**
PresentMon tracks Vulkan and OpenGL presents through the DXGI/DxgKrnl paths that those drivers use on Windows, with lower accuracy for some metrics (README). Show the `PresentRuntime` column so users know which API was measured.

**Does PresentMon run on Windows on ARM?**
Not confirmed. Check the release assets for an ARM64 build before promising it; see [[Windows on ARM64 for Desktop Apps]].

**Can I run my own ETW session alongside PresentMon or another overlay?**
Yes, ETW supports many sessions, but each consumer adds a little CPU and the system has a session limit. Reuse one capture for all features in your app rather than starting several.

## Unverified / changes fast
- CLI flag names for 2.4+ `presentmon-cli` (the console README flags may differ from the new CLI's).
- Year of pre-2026 release dates (the releases page shows day/month only).
- `PresentMode` strings and ETW provider list.
- Whether every Intel release binary is Authenticode-signed.
- Which anti-cheat titles block ETW presents (per title, changes without notice).
- Whether the Performance Log Users group is enough to run the console without elevation.
- `FrameType` value strings (the README doesn't list them; read them from a capture).

- ETW provider GUIDs and `Present` event names used in Option D (as remembered; check with `logman query providers`).
- `PresentMonAPI2` function and enum names for 2.5+/2.6 (the API was reworked in 2.5).
- ARM64 availability of PresentMon binaries.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — PresentMon itself (Group 3), CapFrameX (a C# front end over PresentMon worth studying for stats and UX) and MangoHud (Linux equivalent).
- [[Performance Budgets and Measurement Recipes]] — percentile maths, run-to-run noise and how to report a difference honestly.
- [[Cookbook - CSharp Everyday Tasks]] — `Process` redirection, `Channel<T>` and async streams used in the worked example.
- [[Template - WPF Tray Utility]] — where the benchmark hotkey and notifications live.
- PresentMon repo and releases: https://github.com/GameTechDev/PresentMon
- Console README (flags, columns, PresentMode list): https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md
- CapFrameX: https://github.com/CXWorld/CapFrameX

- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — posting benchmark runs as embeds with buttons.
- [[Discord Bot Security, Permissions and Abuse Prevention]] — validating user uploads and rate limits.
- TraceEvent library: https://github.com/microsoft/perfview/blob/main/documentation/TraceEvent/TraceEventLibrary.md

## Sources
- https://github.com/GameTechDev/PresentMon/releases — release notes v2.1.0–v2.6.0 (checked 2026-11)
- https://github.com/GameTechDev/PresentMon/blob/main/README-ConsoleApplication.md — console flags and columns (first pass 2026-11; re-fetched 2026-11-28 for PresentMode list, NA/dropped behaviour, `--track_frame_type`, time-column flags)
- https://game.intel.com/intel-presentmon/ — Intel PresentMon download page (seen in search 2026-11)
- https://newreleases.io/project/github/GameTechDev/PresentMon/release/v2.4.1 — mirror of 2.4.1 notes (search result 2026-11)

- https://github.com/GameTechDev/PresentMon/releases — re-checked 2026-12-01: v2.6.0 (21 Sep) still Latest; 2.6.0 also adds finer-grained telemetry providers, optional CPU temperature via UCI socwatch, removes the Flash Injector; 2.5.1 fixes FPS percentile ordering and an API backward-compatibility regression.
- https://learn.microsoft.com/en-us/windows/win32/etw/configuring-and-starting-an-event-tracing-session — who may start ETW sessions (Administrators, Performance Log Users) (from memory; not re-fetched 2026-12)

## Related
- [[Overlays, FPS Counters and Anti-Cheat Safety]] — `PresentMonReader`, `FrameStats`, HUD window
- [[Performance Tweaks - Real vs Placebo]] — A/B "Prove it" harness
- [[Game Detection and Per-Game Profiles]] — fullscreen modes explained
- [[Crosshair Overlay Without Injection]] — checking an overlay doesn't break independent flip
- [[Benchmarks and Performance Tests]] — statistics discipline
- [[Gaming Utility Teardowns]] — CapFrameX, Intel PresentMon app
- [[GPU Telemetry - Temps, Clocks and Power]] — GPU/CPU telemetry from the same service plus vendor SDKs
