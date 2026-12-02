---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, performance, budgets, profiling, ci]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Numeric performance budgets per app type (desktop startup, tray idle RAM/CPU, game frame time, web bundle size, LCP/INP/CLS, API p95, Roblox server heartbeat and memory) with the exact tool and command to measure each and how to fail CI on a regression."
use-when: ["setting performance targets before building an app", "checking whether a tray app is too heavy at idle", "adding a performance regression check to CI", "a web page feels slow and you need numbers", "a Roblox server lags and you need to find out why", "an AI assistant needs a concrete 'fast enough' target"]
stack: [csharp, dotnet, wpf, typescript, nextjs, aspnetcore, nodejs, luau, roblox, unity, godot]
level: intermediate
---

# Performance Budgets and Measurement Recipes

A budget is a number you agree to before you build, plus a way to measure it, plus a check that fails when you go over. Without all three, performance only gets worse. This note gives starting numbers per app type and the exact recipe for each. Tune the numbers to your app; the habit matters more than the exact figure.

> [!summary] TL;DR
> - **Desktop (WPF/.NET):** cold start to usable window under 1.5 s on a mid-range PC (warm under 0.7 s); tray app idle under 60 MB private working set and under 0.1% CPU with zero wake-ups you didn't schedule. Measure with a `Stopwatch` from `Main` to `ContentRendered`, `dotnet-counters`, Task Manager "Memory (private working set)", and WPR/WPA for detail.
> - **Games:** 16.67 ms frame time at 60 FPS (8.33 ms at 120); budget the 1% low, not the average. Measure with PresentMon/CapFrameX and the engine profiler.
> - **Web:** LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile (confirmed on web.dev 2026-11-28); first-load JS under ~170 KB compressed for a marketing page. Lab with Lighthouse CI, field with the `web-vitals` library.
> - **APIs:** p95 under 200 ms and p99 under 500 ms for simple reads at expected load, error rate under 0.1%. k6 thresholds fail CI.
> - **Roblox:** server heartbeat at ~60 Hz (frame under ~16.7 ms; investigate if it drops under ~50 Hz), server memory flat over a 1-hour soak, remote traffic under a few KB/s per player. Measure with the Developer Console (F9), MicroProfiler and `Stats` (`HeartbeatTime`, `GetTotalMemoryUsageMb()`).
> - **CI:** compare against a stored baseline with a tolerance (e.g. fail at +10% startup or +5 KB bundle) rather than an absolute number on noisy shared runners.

## Use this note when

- You're writing the spec for a new app and need "fast enough" in numbers.
- Something feels slow and you want a measurement before a guess.
- You want CI to catch the regression before users do.

Read something else when:
- You need to fix a slow WPF/.NET startup in depth: [[Performance and Startup Time for Desktop Apps]].
- You need to fix web vitals in depth: [[Web Performance and Core Web Vitals]].
- You need profiler walkthroughs: [[Profiling CPU and Memory]].
- You need micro-benchmarks: [[Benchmarks and Performance Tests]].
- You need backend load testing in depth: [[Load and Soak Testing for Backends]].
- You need Roblox streaming and mobile tuning: [[Performance, Streaming and Mobile]].
- You need engine profilers (Unity/Godot/Unreal): [[Performance and Profiling in Engines]].
- You need mobile app size and startup: [[Performance and App Size]].

## 1. Budget table (starting numbers)

Reference machine for desktop numbers: 4–6 core CPU from ~2020, 16 GB RAM, SSD, Windows 11. Test on a slower machine too (a cheap laptop is the most useful perf tool you can own).

| App type | Metric | Budget (good) | Investigate at | Measure with |
|---|---|---|---|---|
| WPF/WinUI desktop app | Cold start to first usable frame | ≤ 1.5 s | > 2.5 s | Stopwatch log, WPR/WPA, `dotnet-trace` |
| WPF/WinUI desktop app | Warm start | ≤ 0.7 s | > 1.2 s | Same |
| Any desktop app | Main-thread stall (UI freeze) | none > 100 ms | any > 250 ms | UI-thread watchdog, PerfView |
| Tray / background utility | Idle private working set | ≤ 60 MB (.NET), ≤ 25 MB (native/AOT) | > 120 MB | Task Manager details, `dotnet-counters` |
| Tray / background utility | Idle CPU | ≤ 0.1% average, no polling < 1 s | > 0.5% | Process Explorer, `dotnet-counters` |
| Tray / background utility | Memory growth over 24 h | flat (± 10%) | steady climb | `dotnet-counters` logged to CSV |
| Installer | Download size | ≤ 80 MB self-contained .NET, ≤ 15 MB framework-dependent/AOT | — | file size in CI |
| Game (PC) | Frame time | 16.67 ms (60 FPS), 1% low ≥ 45 FPS | 1% low < 30 FPS | PresentMon / CapFrameX, engine profiler |
| Game (mobile) | Frame time | 33.3 ms (30 FPS) stable, no thermal drop in 20 min | — | Device profiler, engine profiler |
| Game overlay / gaming utility | Added frame time while running | ≤ 0.2 ms, no extra stutter | measurable 1% low drop | CapFrameX A/B runs |
| Website (marketing/landing) | LCP p75 | ≤ 2.5 s | > 4.0 s | CrUX / `web-vitals` / Lighthouse |
| Website | INP p75 | ≤ 200 ms | > 500 ms | `web-vitals` (field only) |
| Website | CLS p75 | ≤ 0.1 | > 0.25 | `web-vitals` / Lighthouse |
| Website | First-load JS (compressed) | ≤ 170 KB landing, ≤ 300 KB app shell | +10% per release | `size-limit`, Next build output |
| Website | Total page weight | ≤ 1 MB landing | > 2 MB | Lighthouse, WebPageTest |
| Web app | TTFB p75 | ≤ 800 ms | > 1.8 s | `web-vitals` `onTTFB` |
| API (read) | p95 latency at expected RPS | ≤ 200 ms | > 400 ms | k6, server metrics |
| API (write) | p95 latency | ≤ 400 ms | > 800 ms | k6 |
| API | Error rate under load | < 0.1% | > 1% | k6 `http_req_failed` |
| Browser extension | Content-script cost per page | ≤ 5 ms scripting, no layout thrash | > 20 ms | DevTools Performance panel |
| Roblox server | Heartbeat rate | ~60 Hz | < 50 Hz sustained | Dev Console Server stats, `RunService.Heartbeat` dt |
| Roblox server | Memory | flat over 1 h soak with full server | steady climb | Dev Console Memory (Server), `Stats:GetTotalMemoryUsageMb()` |
| Roblox client (mobile) | Frame rate | 60 FPS on a mid phone, 30 FPS floor on low-end | < 30 FPS | MicroProfiler on device, Dev Console |
| Roblox network | Remote traffic | ≤ 2–5 KB/s per player steady state | > 20 KB/s | Dev Console Network, `Stats.DataSendKbps` |

Thresholds for LCP/INP/CLS "good" are Google's (confirmed 2026-11-28); the "investigate" column for them is Google's "poor" boundary (from knowledge). All other numbers are this vault's suggested starting budgets, not standards.

Why these numbers:
- ~100 ms is where users stop feeling an action as instant; ~1 s keeps flow; ~10 s loses attention (Nielsen's response-time limits). Startup under 1.5 s keeps a tray utility feeling "light", which reviewers mention.
- Tray apps live next to games. Gamers watch Task Manager. A 300 MB idle tray app gets uninstalled; see [[Tray Startup Single Instance and Hotkeys]].

## 2. Desktop (.NET / WPF) recipes

### 2.1 Startup time

Measure in-app from process start, not from `Main`, because runtime startup counts.

Not run — check before use.
```csharp
// App.xaml.cs
public partial class App : Application
{
    private static readonly long ProcessStartTicks =
        System.Diagnostics.Process.GetCurrentProcess().StartTime.ToUniversalTime().Ticks;

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var window = new MainWindow();
        window.ContentRendered += (_, _) =>
        {
            var ms = (DateTime.UtcNow.Ticks - ProcessStartTicks) / TimeSpan.TicksPerMillisecond;
            Log.Information("startup.first_frame_ms {Ms}", ms);   // also write to a perf file for CI
            if (Environment.GetEnvironmentVariable("MYAPP_PERF_EXIT") == "1")
            {
                File.WriteAllText("startup.txt", ms.ToString());
                Shutdown();
            }
        };
        window.Show();
    }
}
```

Run cold vs warm:
- **Cold:** reboot (or use RAMMap "Empty Standby List"), then launch. Real cold starts are what users see after boot.
- **Warm:** launch, close, launch again. Take the median of 5–10 runs.

Tools for "why":
- `dotnet-trace collect --name MyApp --providers Microsoft-Windows-DotNETRuntime` and open in PerfView or Visual Studio.
- Windows Performance Recorder: `wpr -start GeneralProfile -start CPU` ... `wpr -stop startup.etl`, then open in WPA (look at CPU Usage (Sampled) by thread, Disk I/O, and image loads).
- Visual Studio Performance Profiler (Alt+F2) "CPU Usage" + ".NET Object Allocation".

Usual wins (detail in [[Performance and Startup Time for Desktop Apps]]): ReadyToRun (`<PublishReadyToRun>true</PublishReadyToRun>`), trimming unused DI registrations, lazy-load heavy views, move I/O off the UI thread, fewer assemblies, avoid reflection-heavy startup, Native AOT for console/tray helpers that don't need WPF.

### 2.2 Idle RAM and CPU (tray apps)

Not run — check before use.
```powershell
# Install once
dotnet tool install --global dotnet-counters
dotnet tool install --global dotnet-trace

# Live view: GC heap, working set, CPU, thread pool, exceptions
dotnet-counters monitor --name MyApp --counters System.Runtime

# Log for a soak test (24 h), then chart the CSV
dotnet-counters collect --name MyApp --counters System.Runtime --format csv --output idle-soak.csv

# Quick snapshot without .NET tools (private bytes, working set, CPU seconds)
Get-Process MyApp | Select-Object Name, @{n='PrivateMB';e={[math]::Round($_.PrivateMemorySize64/1MB,1)}},
  @{n='WorkingSetMB';e={[math]::Round($_.WorkingSet64/1MB,1)}}, CPU
```

Counter names in `System.Runtime` changed between .NET 8 and 9 (.NET 9 added `System.Runtime` meter names like `dotnet.gc.heap.total_allocated`); **unverified** exact names on .NET 10, so start with `monitor` and read what it lists.

Idle rules:
- No timers under 1 s at idle. Use events (WMI/ETW/`SystemEvents`, file watchers) instead of polling.
- Stop sensors and UI timers when the window is hidden. A hidden WPF window with a running animation still uses GPU/CPU.
- `GCSettings.LatencyMode` defaults are fine; for tray apps consider `<ServerGarbageCollector>false</ServerGarbageCollector>` (default for desktop) and `<ConcurrentGarbageCollection>false</ConcurrentGarbageCollection>` to save a thread, and test `<TieredPGO>`. Don't call `GC.Collect()` on a timer to "fix" RAM; trim caches instead.
- Working set after minimising drops because Windows trims it; report **private bytes** to compare honestly.

### 2.3 UI freezes

Not run — check before use.
```csharp
// Debug-build UI-thread watchdog: logs when the dispatcher can't run a no-op within 250 ms.
public static class UiWatchdog
{
    public static void Start(Dispatcher dispatcher, ILogger log)
    {
        var thread = new Thread(() =>
        {
            while (true)
            {
                var sw = System.Diagnostics.Stopwatch.StartNew();
                var op = dispatcher.BeginInvoke(DispatcherPriority.Send, () => { });
                if (op.Wait(TimeSpan.FromSeconds(5)) != DispatcherOperationStatus.Completed || sw.ElapsedMilliseconds > 250)
                    log.LogWarning("UI thread blocked for {Ms} ms", sw.ElapsedMilliseconds);
                Thread.Sleep(1000);
            }
        }) { IsBackground = true, Name = "UiWatchdog" };
        thread.Start();
    }
}
```

### 2.4 Micro-benchmarks

BenchmarkDotNet for hot paths (parsers, crypto, sensor polling loops). Keep a `benchmarks/` project; run in Release; compare with `--filter` and the exported JSON. Detail: [[Benchmarks and Performance Tests]].

Not run — check before use.
```csharp
[MemoryDiagnoser]
public class ParserBench
{
    private readonly string _input = File.ReadAllText("sample.json");
    [Benchmark] public object Parse() => MyParser.Parse(_input);
}
// dotnet run -c Release --project benchmarks -- --filter *ParserBench* --exporters json
```

## 3. Game frame time recipes

- **Measure frame time, not FPS.** 60 FPS average with 80 ms spikes feels worse than a steady 50.
- **Report:** average, 1% low, 0.1% low, max frame time, over a fixed 60–120 s route or replay.
- **Tools:**
  - PresentMon (Intel, open source) CLI for capture; CapFrameX on top for charts and A/B comparison.
  - Unity Profiler + Frame Debugger; `ProfilerRecorder` for in-game counters.
  - Godot: Debugger > Profiler and Monitors; `Performance.get_monitor(Performance.TIME_PROCESS)`.
  - Unreal: `stat unit`, `stat fps`, Unreal Insights.
- **Gaming utility overlays:** run the same benchmark scene three times with your app off and three times on; difference in 1% low must be inside run-to-run noise. Report it on the store page ("no measurable FPS impact" only if you measured). See [[Performance Tweaks - Real vs Placebo]].

Frame budget split for a 60 FPS indie game (starting point): game logic 4 ms, physics 2 ms, rendering CPU 5 ms, UI 1 ms, headroom 4.67 ms.

PresentMon CLI flags changed in v2 (`--process_name`, `--output_file`, `--timed`); **unverified** exact v2 flags. Example shape:

Not run — check before use.
```powershell
PresentMon.exe --process_name MyGame.exe --timed 60 --output_file run1.csv --terminate_after_timed
```

## 4. Web recipes

### 4.1 Lab: Lighthouse CI

Not run — check before use.
```json
// lighthouserc.json
{
  "ci": {
    "collect": {
      "startServerCommand": "npm run start",
      "url": ["http://localhost:3000/", "http://localhost:3000/pricing"],
      "numberOfRuns": 3,
      "settings": { "preset": "desktop" }
    },
    "assert": {
      "preset": "lighthouse:recommended",
      "assertions": {
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-blocking-time": ["warn", { "maxNumericValue": 200 }],
        "resource-summary:script:size": ["error", { "maxNumericValue": 175000 }],
        "categories:performance": ["error", { "minScore": 0.9 }]
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```

Run: `npx @lhci/cli@0.14.x autorun` (pin a version; **unverified** current minor). Lighthouse is lab data: it can't measure INP (it reports TBT as a proxy). The `resource-summary:*` assertion names and keys are from knowledge, **unverified** (docs fetch failed with 503 on 2026-11-28). Don't use `temporary-public-storage` for private sites.

### 4.2 Field: `web-vitals`

Not run — check before use.
```ts
// app/vitals.ts (client component or plain script)
import { onLCP, onINP, onCLS, onTTFB, type Metric } from "web-vitals";

function send(metric: Metric) {
  const body = JSON.stringify({
    name: metric.name, value: metric.value, rating: metric.rating,
    id: metric.id, page: location.pathname, nav: metric.navigationType,
  });
  navigator.sendBeacon?.("/api/vitals", body) || fetch("/api/vitals", { body, method: "POST", keepalive: true });
}

onLCP(send); onINP(send); onCLS(send); onTTFB(send);
```

Aggregate p75 per page per device class weekly. Respect consent if the endpoint is third-party; first-party anonymous perf metrics are usually fine but check [[Web Analytics, Privacy and Cookie Consent]]. Next.js also offers `useReportWebVitals` from `next/web-vitals`.

Check the real-user picture for free: PageSpeed Insights (CrUX data) once you have enough traffic, and Search Console's Core Web Vitals report.

### 4.3 Bundle size

Not run — check before use.
```json
// package.json
{
  "scripts": { "size": "size-limit", "analyze": "ANALYZE=true next build" },
  "size-limit": [
    { "name": "landing first load", "path": ".next/static/chunks/**/*.js", "limit": "170 KB", "gzip": true }
  ]
}
```

- Next.js: `next build` prints per-route first-load JS; `@next/bundle-analyzer` shows what's inside. Vite: `rollup-plugin-visualizer` or `vite-bundle-visualizer`.
- `size-limit` fails CI when over the limit, and its GitHub Action comments the diff on PRs (**unverified**: path glob for Next chunks; many teams point it at specific entry files).
- Biggest usual offenders: icon libraries imported whole, date libraries, chart libraries on pages that don't chart, client components that could be server components, analytics scripts.

### 4.4 INP debugging

DevTools Performance panel > record an interaction > look for long tasks over 50 ms on the main thread. Fixes: break up work with `scheduler.yield()` (where supported) or `setTimeout`, debounce input handlers, move heavy work to a Web Worker, use `useTransition` / `useDeferredValue` in React. Detail: [[Web Performance and Core Web Vitals]].

## 5. API recipes

### 5.1 k6 load test with thresholds

Not run — check before use.
```js
// load/smoke.js   run: k6 run load/smoke.js
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  scenarios: {
    steady: { executor: "constant-arrival-rate", rate: 50, timeUnit: "1s", duration: "2m",
              preAllocatedVUs: 50, maxVUs: 200 },
  },
  thresholds: {
    http_req_failed: ["rate<0.001"],                      // < 0.1% errors
    "http_req_duration{endpoint:licence}": ["p(95)<200", "p(99)<500"],
  },
};

export default function () {
  const res = http.get(`${__ENV.BASE_URL}/v1/licence/status?key=TEST-KEY`, { tags: { endpoint: "licence" } });
  check(res, { "200": (r) => r.status === 200 });
  sleep(0.1);
}
```

k6 exits non-zero when a threshold fails, so CI fails. Run against staging, never production, and never against a third-party API. Detail: [[Load and Soak Testing for Backends]].

### 5.2 Production numbers

- ASP.NET Core: built-in metrics (`Microsoft.AspNetCore.Hosting` meter, `http.server.request.duration`) exported with OpenTelemetry to your backend (Grafana Cloud, Honeycomb, Azure Monitor). `dotnet-counters monitor --name MyApi --counters Microsoft.AspNetCore.Hosting` for a quick look.
- Node: `prom-client` histograms or OpenTelemetry auto-instrumentation.
- Alert on p95 over budget for 10 minutes and error rate over 1% for 5 minutes. See [[Observability Logs Metrics Traces and Uptime]].

Budget guidance for a solo licence/sync API: expected load is tiny (activation calls, update checks). The real risk is a cold start on serverless hosting (1–3 s). If you use scale-to-zero, either accept it for non-interactive calls or keep one instance warm.

## 6. Roblox recipes

### 6.1 Developer Console and MicroProfiler

- **F9** (or `/console` in chat) opens the Developer Console in a live server. Tabs: Log, Memory (Client/Server), Network, Scripts (per-script activity %), Server Stats, Server Jobs, MicroProfiler.
- **MicroProfiler:** Ctrl+F6 on PC (**unverified** in 2026; some docs list Ctrl+Alt+F6) shows per-frame timing labels; pause it and look for wide bars. Add your own labels with `debug.profilebegin("Label")` / `debug.profileend()`.
- **Script Profiler** in the Developer Console records CPU time by function on client or server.
- Test with a **full server** (Studio's Test > Clients and Servers with several players, or a private server with friends/alt accounts). One-player tests hide per-player costs.

### 6.2 Server heartbeat logger

Not run — check before use.
```lua
--!strict
-- ServerScriptService/PerfMonitor.server.luau
local RunService = game:GetService("RunService")
local Stats = game:GetService("Stats")
local Players = game:GetService("Players")

local frames, worst, elapsed = 0, 0, 0

RunService.Heartbeat:Connect(function(dt: number)
	frames += 1
	elapsed += dt
	worst = math.max(worst, dt)
	if elapsed >= 30 then
		local hz = frames / elapsed
		local mem = Stats:GetTotalMemoryUsageMb()
		print(string.format(
			"[perf] players=%d heartbeat=%.1fHz worst=%.1fms mem=%.0fMB instances=%d sendKbps=%.1f",
			#Players:GetPlayers(), hz, worst * 1000, mem, Stats.InstanceCount, Stats.DataSendKbps))
		if hz < 50 then warn("[perf] heartbeat below budget") end
		frames, worst, elapsed = 0, 0, 0
	end
end)
```

`Stats.HeartbeatTimeMs` and `Stats.PhysicsStepTimeMs` are deprecated; use `HeartbeatTime` and `PhysicsStepTime` (confirmed on Roblox Creator Docs 2026-11-28; check units before comparing). `GetTotalMemoryUsageMb()`, `GetMemoryUsageMbForTag(Enum.DeveloperMemoryTag.X)`, `InstanceCount`, `DataSendKbps`/`DataReceiveKbps` are current.

For live games, send the numbers to your analytics (custom events) or a webhook sparingly; see [[Analytics, Live Ops and Events]].

### 6.3 Memory soak

1. Start a server with a realistic player count.
2. Play the core loop for 60 minutes (rounds, deaths, respawns, shop opens).
3. Note server memory every 5 minutes (Dev Console > Memory > Server or the logger above).
4. A flat line with sawtooth is fine. A steady climb means leaks: connections not disconnected on `PlayerRemoving`, tables keyed by `Player` never cleared, instances parented to `nil` but still referenced, `task.spawn` loops never ending.

Server memory limit per Roblox server: commonly cited as about 6.25 GB, scaling with max players (**unverified** in 2026). Don't aim near it; aim for flat.

### 6.4 Network

- Fire remotes on change, not every frame. Batch updates (send a table every 0.1–0.2 s instead of 30 events).
- Use `UnreliableRemoteEvent` for cosmetic, high-frequency data (positions of effects); it drops instead of queueing.
- Check Dev Console > Network for per-remote counts. More detail: [[Remotes and Networking Patterns]].

### 6.5 Client (mobile first)

- Test on a real low-end Android phone. Studio's device emulator does not emulate CPU/GPU speed.
- Turn on `Workspace.StreamingEnabled` for bigger maps; keep part counts and unions sensible; limit `ParticleEmitter` rates; avoid `while true do ... wait()` loops on the client.
- Detail: [[Performance, Streaming and Mobile]].

## 6b. Mobile recipes (Expo / React Native, Flutter)

Starting budgets (this vault's suggestions): cold start to first useful screen < 2 s on a mid-range Android in a **release** build; 0 dropped frames while scrolling a 200-item list at 60/120 Hz; JS bundle (Expo) or app download size tracked per release with a +5% alert.

| Measure | Expo / React Native | Flutter |
|---|---|---|
| Startup | Release build on a real device; `adb shell am start -W <pkg>/<activity>` reports `TotalTime` (Android) | `flutter run --profile --trace-startup` writes `start_up_info.json` |
| Frame jank | Perf Monitor in the dev menu (dev only, indicative); Android "Profile GPU rendering" bars | DevTools Performance view in profile mode; look for frames over budget |
| JS thread work | React DevTools Profiler; Hermes sampling profiler | n/a |
| Memory | Android Studio profiler; Xcode Instruments | DevTools Memory view |
| App size | `npx expo export` bundle size, store-reported download size | `flutter build appbundle --analyze-size` |

Rules: never judge performance in debug/dev builds; test on the slowest device you support; images sized to their display size.

## 6c. Event-loop recipes for bots and async servers (Node, Python)

A Discord bot or async API that "randomly" lags is usually blocking its event loop. Budget: event-loop delay p99 < 50 ms; interaction acknowledgement < 1 s (Discord's hard limit is 3 s).

Node — not run, check before use:

```ts
import { monitorEventLoopDelay } from "node:perf_hooks";

const h = monitorEventLoopDelay({ resolution: 20 });
h.enable();
setInterval(() => {
  const p99ms = h.percentile(99) / 1e6;
  if (p99ms > 50) console.warn(JSON.stringify({ msg: "event loop lag", p99ms }));
  h.reset();
}, 30_000).unref();
```

Python asyncio — not run, check before use:

```python
import asyncio
import logging
import time

log = logging.getLogger("perf")


async def watch_loop_lag(interval: float = 1.0, warn_ms: float = 50.0) -> None:
    """Start with asyncio.create_task(watch_loop_lag()) in setup_hook or lifespan."""
    while True:
        start = time.perf_counter()
        await asyncio.sleep(interval)
        lag_ms = (time.perf_counter() - start - interval) * 1000
        if lag_ms > warn_ms:
            log.warning("event loop lag %.0f ms", lag_ms)
```

Find the blocker: run with `PYTHONASYNCIODEBUG=1` (logs callbacks slower than 100 ms) or sample with `py-spy dump --pid <pid>`; in Node use `node --cpu-prof` and open the profile in Chrome DevTools.

## 6d. Desktop web-tech apps and extensions

| App | Budget (starting point) | Measure |
|---|---|---|
| Electron | Window visible < 2 s; idle RAM recorded per release (expect 150–300 MB for a simple app) | `process.getProcessMemoryInfo()` per process; Chrome DevTools Performance for the renderer |
| Tauri 2 | Window visible < 1 s; idle RAM well under Electron's | OS task manager per process (WebView2 processes count) |
| Browser extension popup | Content visible < 100 ms after click | `performance.now()` at script start vs first render, logged in dev |
| Extension service worker | No work on every tab update unless needed; wakes recorded | `chrome://serviceworker-internals`, extension DevTools |

## 6e. Godot and Unity quick recipes

- **Godot:** Debugger → Monitors (FPS, process/physics time, objects, draw calls); `Performance.get_monitor(Performance.TIME_PROCESS)` to log in builds; profile on the export target, not in the editor.
- **Unity:** Profiler connected to a development build on the target device; check "GC Alloc" column for per-frame allocations; Frame Debugger for draw calls; Memory Profiler package for leaks.

## 7. CI regression checks

Shared CI runners are noisy (10–30% run-to-run variance for timing). Use these rules:

| What | How in CI | Fail when |
|---|---|---|
| Bundle size | `size-limit` / parse `next build` output | over absolute limit, or +5 KB vs main |
| Lighthouse | `lhci autorun` on a preview build | assertion fails (median of 3 runs) |
| Installer/exe size | `Get-Item out\MyApp-Setup.exe` in a PowerShell step | +10% vs last release |
| .NET startup | Launch with `MYAPP_PERF_EXIT=1` five times on the Windows runner, take the median | +20% vs stored baseline (noisy, so wide tolerance) |
| Micro-benchmarks | BenchmarkDotNet JSON vs baseline (or a comparer tool) | +10% mean on stable benchmarks; run on a dedicated machine if possible |
| API latency | k6 smoke with thresholds against staging | threshold fails |
| Roblox | Run-in-Roblox / Lune test that times a pure function; manual soak before major updates | +20% vs baseline |

Not run — check before use.
```powershell
# ci/startup-check.ps1 : median of 5 cold-ish launches vs baseline file
$runs = 1..5 | ForEach-Object {
    Remove-Item startup.txt -ErrorAction SilentlyContinue
    $env:MYAPP_PERF_EXIT = "1"
    Start-Process -FilePath ".\out\MyApp.exe" -Wait
    [int](Get-Content startup.txt)
}
$median = ($runs | Sort-Object)[2]
$baseline = [int](Get-Content ci\startup-baseline.txt)
Write-Host "startup median $median ms (baseline $baseline ms)"
if ($median -gt $baseline * 1.2) { Write-Error "Startup regression"; exit 1 }
```

GitHub-hosted Windows runners have no real GPU and run in a VM, so WPF render timing is not representative; track the trend, and confirm on your own PC before release.

## Decision guide

| Symptom | First measurement | Likely tool |
|---|---|---|
| "App takes ages to open" | Startup timestamp log, cold vs warm | WPR/WPA, `dotnet-trace` |
| "Tray app uses too much RAM" | Private bytes over 24 h | `dotnet-counters collect`, dotMemory / VS memory snapshot |
| "UI freezes when I click X" | UI watchdog log | VS CPU profiler, PerfView |
| "Game stutters" | Frame time graph, 1% lows | PresentMon/CapFrameX + engine profiler |
| "Site feels slow on phones" | Field LCP/INP p75 | `web-vitals`, PageSpeed Insights, DevTools throttled |
| "Page jumps while loading" | CLS and its sources | Lighthouse, DevTools Layout Shift regions |
| "API is slow sometimes" | p95/p99, not average | k6, OpenTelemetry traces |
| "Roblox server lags with many players" | Heartbeat Hz + Script Profiler | Dev Console, MicroProfiler |
| "Roblox server crashes after an hour" | Memory over time | Dev Console Memory, logger |

## Quick reference

| Job | Command |
|---|---|
| Live .NET counters | `dotnet-counters monitor --name TrayApp System.Runtime` |
| Log counters to CSV for a soak | `dotnet-counters collect --name TrayApp --format csv -o idle.csv --refresh-interval 60` |
| CPU trace of startup | `dotnet-trace collect --name TrayApp --duration 00:00:30` (open the `.nettrace` in PerfView or VS) |
| Whole-system trace | `wpr -start GeneralProfile -start CPU` … `wpr -stop trace.etl` → open in WPA |
| Memory dump for a leak | `dotnet-gcdump collect --name TrayApp` (compare two dumps in VS or PerfView) |
| Install the tools | `dotnet tool install -g dotnet-counters dotnet-trace dotnet-gcdump` |
| Micro-benchmark | `dotnet run -c Release --project benchmarks -- --filter "*Parser*"` |
| Lighthouse locally | `npx lighthouse https://localhost:4321 --preset=desktop --view` |
| Bundle size check | `npx size-limit` |
| API load smoke | `k6 run --vus 20 --duration 1m smoke.js` |
| Game frame capture | PresentMon/CapFrameX capture of a fixed 60–120 s route |
| Roblox in-game | F9 Developer Console; MicroProfiler; `debug.profilebegin("Label")` |

## Worked example

**Goal:** prove an example always-running WPF tray utility (a clipboard manager, hotkey tool or display helper) meets its budgets — idle ≤ 60 MB private bytes, ≤ 0.1% CPU, flat memory over 24 h, cold start ≤ 1.5 s, and no measurable FPS impact — before the store page says "lightweight".

1. **Write the budgets** into the spec: the rows for "Tray / background utility", "WPF/WinUI desktop app" and "Game overlay / gaming utility" from the table in §1.
2. **Build what users get:** `dotnet publish -c Release -r win-x64 --self-contained -p:PublishReadyToRun=true`, and run the published exe (not from Visual Studio).
3. **Startup:** add the §2.1 timestamp log; reboot, launch, read the log; repeat 5 times for cold, 10 for warm, take medians. Result example: cold 1.1 s, warm 0.45 s → pass.
4. **Idle soak (24 h):**
   Not run — check before use.
   ```powershell
   # Start the app, leave it in the tray, then:
   dotnet-counters collect --name TrayApp --format csv -o "$env:TEMP\trayapp-idle.csv" --refresh-interval 60 --duration 1.00:00:00
   # Every 10 minutes, also log private bytes and CPU time from the OS view:
   while ($true) {
     $p = Get-Process TrayApp -ErrorAction Stop
     "{0:o},{1:N1},{2:N1}" -f (Get-Date), ($p.PrivateMemorySize64 / 1MB), $p.TotalProcessorTime.TotalSeconds |
       Add-Content "$env:TEMP\trayapp-os.csv"
     Start-Sleep -Seconds 600
   }
   ```
   Pass if private MB stays within ±10% after the first hour, and `TotalProcessorTime` grows by less than ~86 s over 24 h (0.1% of 86,400 s).
5. **Find the culprit if it fails.** CPU too high → `dotnet-trace` for 60 s at idle; look for timers (a `DispatcherTimer` at 100 ms polling the foreground window is the classic one — replace with `SetWinEventHook`, see [[Cookbook - Win32 and P-Invoke for Desktop Apps]]). Memory climbing → two `dotnet-gcdump`s an hour apart, compare, look for growing event-handler lists or caches.
6. **FPS impact.** Pick one game benchmark scene; CapFrameX three runs app-off, three app-on. Compare 1% lows: the difference must be inside the off-vs-off spread. Keep the screenshots for the store page claim.
7. **Lock it in.** Add the §7 startup-median check and an installer-size check to CI; note the numbers in the release notes.

## Second worked example: discord.py bot that "times out" under load

**Situation:** a bot built from [[Template - discord.py Bot]] shows "The application did not respond" for some `/stats` commands in large servers.

1. **Budget:** acknowledge every interaction within 1 s; event-loop lag p99 < 50 ms.
2. **Measure:** add the `watch_loop_lag` task; logs show 800–1,500 ms lag spikes at the same time as `/stats` calls.
3. **Profile:** `py-spy dump` during a spike shows the command building a chart with a CPU-heavy plotting library in the event loop.
4. **Fix:** `await interaction.response.defer(thinking=True)` first, then `await asyncio.to_thread(render_chart, data)`, then `followup.send(file=...)`. The SQL query behind it also gets an index on `(guild_id, created_at)`.
5. **Verify:** lag p99 drops under 20 ms; 50 concurrent `/stats` calls from a test script all acknowledged within 300 ms.
6. **Guard:** the lag watcher stays in production with a warning log; an alert fires if it logs more than 5 warnings in 10 minutes.

## What great looks like
- [ ] Each app has written budgets for its type (startup, idle RAM/CPU, frame time, vitals, p95, loop lag) agreed before building.
- [ ] Each budget has a repeatable measurement recipe and a recorded baseline.
- [ ] CI fails on regressions beyond a tolerance (bundle size, startup trend, k6 thresholds, Lighthouse CI).
- [ ] Measurements come from release/profile builds on representative or low-end hardware, not debug builds on a fast dev machine.
- [ ] Production has field data (web-vitals, crash and performance telemetry with consent, server metrics).
- [ ] Every performance fix is verified with before/after numbers in the PR.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| "Optimising" without measuring | Wrong bottleneck, more complex code | Measure, find the top cost, fix that |
| Measuring in debug builds or the editor | Numbers 2–10× off | Release/profile builds on target hardware |
| Reporting average frame time | Hides stutter | 1% lows and frame-time graphs |
| Adding caching everywhere | Staleness bugs, memory growth | Cache the measured hot path with an invalidation rule |
| Micro-benchmarks on shared CI runners | Noise treated as regression | Trends with tolerance; dedicated machine for benchmarks |
| Moving work to `Task.Run`/threads to "fix" UI freezes without checking the cause | Races, still slow | Profile; fix the algorithm or I/O first |
| CPU-heavy work in async handlers (bots, APIs) | Event loop stalls, timeouts | `to_thread`/worker threads, or a job queue |
| Ignoring mobile low-end devices | Most users have slower phones | Test on the slowest supported device |

## Checklist

- [ ] Budgets written in the spec (see [[One-Page Spec Template]]) with numbers from the table above.
- [ ] One measurement path per budget that anyone (or an AI agent) can run with one command.
- [ ] CI checks for size and at least one timing budget, compared to a baseline.
- [ ] Tested on a slow device (cheap laptop / low-end Android) before release.
- [ ] Tray apps: 24-hour idle soak with RAM and CPU logged.
- [ ] Web: field vitals collected after launch, reviewed monthly.
- [ ] Roblox: full-server 1-hour soak before each major update.
- [ ] Perf numbers noted in the changelog when they change noticeably ("Startup 30% faster").

## Pitfalls

- **Measuring Debug builds.** JIT, no optimisations, debugger attached. Fix: Release, no debugger (Ctrl+F5), published output.
- **Average instead of percentiles.** Averages hide the stutter users notice. Fix: p95/p99 for latency, 1%/0.1% lows for frames.
- **Working set vs private bytes.** Working set drops when Windows trims it, so it "looks" better after minimising. Fix: compare private bytes.
- **Lighthouse on a dev server.** Unminified bundles, HMR scripts. Fix: production build (`next build && next start`).
- **Trusting Lighthouse for INP.** Lab can't measure it. Fix: field data with `web-vitals`.
- **Absolute timing budgets on shared CI.** Flaky failures train you to ignore CI. Fix: baseline comparison with tolerance, medians of several runs.
- **One-player Roblox tests.** Per-player costs scale. Fix: multi-client Studio tests and a full private server.
- **Polling sensors every 100 ms "to be responsive".** Kills idle CPU and battery. Fix: event-driven, or poll only while the window is visible.
- **Load-testing someone else's API** (payment provider, Roblox Open Cloud). Breaks their terms. Fix: mock them; test only your own staging.
- **Claiming "no FPS impact" without A/B runs.** Reviewers test it. Fix: three off/on runs with CapFrameX and keep the data.

## FAQ

**Where do the budget numbers come from?** Core Web Vitals thresholds are Google's; everything else in §1 is this vault's starting point based on what users notice (100 ms feels instant, 1 s keeps flow). Tighten them for your app; don't loosen them without a reason written down.

**Private bytes or working set for a tray app?** Private bytes (Task Manager's "Memory (private working set)" is close). Working set drops when Windows trims it, which makes a leak look fixed.

**How do I get a .NET tray app under 60 MB?** Avoid loading WPF windows until needed, lazy-load heavy services, drop unused DI registrations, and consider a Native AOT helper for the always-running part. See [[Performance and Startup Time for Desktop Apps]].

**Can GitHub Actions measure startup reliably?** Only as a trend: shared VMs vary 10–30%. Compare medians to a baseline with a wide tolerance (+20%) and confirm on your own PC.

**Lighthouse says 98 but users say it's slow — why?** Lighthouse is one lab run on one simulated device; INP and real networks only show in field data. Collect `web-vitals` from real visitors and look at p75 by device.

**What frame time does a 144 Hz monitor need?** 1000 / 144 ≈ 6.94 ms. For 240 Hz it's ≈ 4.17 ms. Budget the 1% low, not the average.

**How do I check Roblox server performance without players?** Studio Test → Clients and Servers with 4–8 clients gives a rough idea; a real private server with friends or a small playtest is the honest test. Watch heartbeat and server memory in the F9 console.

**Should micro-benchmarks run in CI?** Only on a dedicated, quiet machine; on shared runners they're noise. Run BenchmarkDotNet locally before and after a change and paste the table into the PR.
**My bot or async API lags randomly; where do I start?** Add the event-loop lag watcher (section 6c); spikes point to blocking code, which a sampler (`py-spy`, `--cpu-prof`) will name.

**How do I measure a mobile app's startup fairly?** Release build, real mid-range device, cold start several times, median (section 6b).

## Unverified / changes fast

- Core Web Vitals "good" thresholds (LCP 2.5 s, INP 200 ms, CLS 0.1, 75th percentile) confirmed on web.dev 2026-11-28; Google says stable metrics change at most once a year.
- Lighthouse CI assertion key names for `resource-summary` and current `@lhci/cli` version **unverified** (docs returned 503 on 2026-11-28).
- `dotnet-counters` counter names on .NET 10 **unverified**.
- PresentMon v2 CLI flags **unverified**.
- Roblox MicroProfiler shortcut and per-server memory limit **unverified**. `Stats` property deprecations confirmed 2026-11-28.
- All budgets not attributed to Google are this vault's suggested starting points, not industry standards.
- `dotnet-counters collect --duration` format (`dd.hh:mm:ss`) and `--format csv` are from knowledge, **unverified** for the .NET 10 tool version.
- Flutter `--trace-startup` output file name, Expo bundle-size commands and Electron/Tauri RAM ranges are from knowledge, not re-checked 2026-12-01.
- `PYTHONASYNCIODEBUG` slow-callback threshold (100 ms default) is from knowledge.

## Real-world references

- [[Numbers Every Developer Should Know]] — latency and size numbers behind these budgets.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — performance regressions that became outages.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — utilities that publish their idle cost and frame-time impact.
- [[Talks, Courses and Channels Worth Your Time]] — profiling talks for .NET, web and engines.
- PerfView (Microsoft) — https://github.com/microsoft/perfview
- BenchmarkDotNet — https://benchmarkdotnet.org/
- CapFrameX — https://www.capframex.com/
- Roblox MicroProfiler docs — https://create.roblox.com/docs/performance-optimization/microprofiler

## Sources

- web.dev, Web Vitals (thresholds, 75th percentile): https://web.dev/articles/vitals (checked 2026-11)
- Roblox Creator Docs, `Stats` class: https://create.roblox.com/docs/reference/engine/classes/Stats (checked 2026-11)
- Lighthouse CI configuration: https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md (fetch failed 2026-11; from knowledge)
- Microsoft Learn, dotnet-counters and dotnet-trace: https://learn.microsoft.com/dotnet/core/diagnostics/dotnet-counters (from knowledge)
- Microsoft Learn, Windows Performance Recorder: https://learn.microsoft.com/windows-hardware/test/wpt/ (from knowledge)
- Grafana k6 thresholds: https://grafana.com/docs/k6/latest/using-k6/thresholds/ (from knowledge)
- GoogleChrome web-vitals library: https://github.com/GoogleChrome/web-vitals (from knowledge)
- Nielsen Norman Group, response time limits: https://www.nngroup.com/articles/response-times-3-important-limits/ (from knowledge)
- Intel PresentMon: https://github.com/GameTechDev/PresentMon (from knowledge)
- Node.js docs: `perf_hooks.monitorEventLoopDelay` (knowledge, not fetched 2026-12).
- Python docs: asyncio debug mode; py-spy README (knowledge).
- Flutter DevTools and `flutter build --analyze-size` docs (knowledge).

## Related

- [[Secure Coding Quick Checks by Stack]] · [[Dependency and Supply-Chain Hygiene]] · [[Release Readiness Checklist - Any App]] · [[Reusable Feature Blueprints]]
- [[Performance and Startup Time for Desktop Apps]] · [[Web Performance and Core Web Vitals]] · [[Profiling CPU and Memory]] · [[Benchmarks and Performance Tests]]
- [[Load and Soak Testing for Backends]] · [[Performance, Streaming and Mobile]] · [[Performance and Profiling in Engines]] · [[Performance Tweaks - Real vs Placebo]]
- [[Tray Startup Single Instance and Hotkeys]] · [[Observability Logs Metrics Traces and Uptime]]
