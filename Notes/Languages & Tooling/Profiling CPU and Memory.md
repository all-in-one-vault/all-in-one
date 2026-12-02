---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, profiling]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Measure-first profiling for Windows apps: dotnet-counters, dotnet-trace, dumps, Visual Studio profiler, PerfView, WPR/WPA and PresentMon, plus profilers for Node, Rust, Python and Luau, GC settings, idle budgets for tray apps and a report template."
use-when: ["a tray app or gaming utility uses CPU or memory while idle", "startup is slow", "memory keeps growing", "deciding which profiler to use for .NET, Node, Rust, Python or Luau", "checking that your app doesn't hurt game frame times", "writing up a performance investigation"]
stack: [csharp, dotnet, wpf, cpp, rust, node, typescript, python, luau, windows]
level: intermediate
verified: 2026-11-28
---

# Profiling CPU and Memory

Measure first, then fix. For tray apps and gaming utilities the key numbers are **idle CPU, wake-ups, working set and startup time**, not peak throughput. Size and startup budgets are in [[Performance and App Size]]. Which "optimisations" are real is covered in [[Performance Tweaks - Real vs Placebo]]. Benchmark discipline (repeatable runs, CI regressions) is in [[Benchmarks and Performance Tests]]. Engine-side profiling (Unity, Godot, Roblox) is in [[Performance and Profiling in Engines]].

> [!summary] TL;DR
> - Order: **dotnet-counters** (free, live triage) → **dotnet-trace** (where the time goes) → **dumps** (what's on the heap) → **PerfView** (deep .NET) → **WPR/WPA** (whole system, native, disk, other processes).
> - For tray utilities, optimise **idle**: ≈0% CPU, flat allocations, few wake-ups. Replace polling with event hooks.
> - Always profile **Release** builds **without** the debugger attached. Keep the original `.nettrace`; converted formats lose data.
> - Frame-time impact on games is measured with **PresentMon** (or a tool built on it) with and without your app running.
> - Other languages: Node `--cpu-prof` + DevTools, Rust `samply`/`cargo flamegraph`/WPA, Python `py-spy` or the 3.15 `profiling` sampler (Tachyon), Roblox MicroProfiler.

## Use this note when

- Something is slow, heavy or wakes the CPU too often.
- You want numbers before and after a change.
- You need to prove your utility doesn't cost frames in games.
- **Read instead:** [[Debugging Techniques]] if it's wrong or hung (a hang with 0% CPU is a deadlock, not a perf problem); [[Performance and App Size]] for download size and startup budgets; [[Performance and Profiling in Engines]] for in-engine tools.

## Which tool, in which order

| Step | Tool | Answers | Cost |
|---|---|---|---|
| 1. Triage | **dotnet-counters** | Is CPU, GC, allocation rate, thread pool or working set abnormal? | Near zero, live |
| 2. CPU / wall time | **dotnet-trace** → Visual Studio / PerfView / speedscope | Which methods take the time? | Low |
| 3. Memory | **dotnet-dump** (`dumpheap -stat`, `gcroot`) or VS memory snapshots | What's on the heap and who holds it? | One snapshot |
| 4. Deep .NET analysis | **PerfView** | GC pauses, allocation stacks, JIT, ETW from all .NET processes | Free, steep learning curve |
| 5. Whole system | **WPR + WPA** | Native code, disk, GPU, context switches, other processes (antivirus, overlays) | Admin, big traces |
| Frame impact | **PresentMon** | Does a game's frame time change when your app runs? | Low |
| Micro-benchmarks | **BenchmarkDotNet** | Is version A of this function faster than B? | Dev-time only |

## dotnet-counters (verified)

Not run — check before use.
```powershell
dnx dotnet-counters monitor --process-id 1234          # .NET 10: run without installing
dotnet tool install --global dotnet-counters            # or install it
dotnet-counters ps
dotnet-counters monitor -n MyApp --refresh-interval 2 --counters System.Runtime
dotnet-counters monitor -p 1234 --counters "System.Runtime[dotnet.gc.collections,dotnet.gc.heap.total_allocated,dotnet.process.memory.working_set]"
dotnet-counters collect -p 1234 --format csv -o idle.csv   # record for later (csv/json)
dotnet-counters monitor --counters System.Runtime -- .\MyApp.exe   # from startup
```

Counters to watch (.NET 9+ names in the `System.Runtime` meter):

| Counter | Healthy idle tray app | Red flag |
|---|---|---|
| `dotnet.process.cpu.time` (rate) | ≈ 0 when idle | Rising steadily with nothing happening means a polling loop |
| `dotnet.gc.heap.total_allocated` | Flat when idle | Climbing when idle means allocations in a timer |
| `dotnet.gc.collections` gen2 | Rare | Frequent gen2 means large or long-lived garbage |
| `dotnet.gc.last_collection.heap.size` | Stable | Grows forever, which is a leak (go to dumps) |
| `dotnet.process.memory.working_set` | Stable | Grows forever |
| `dotnet.thread_pool.queue.length` | 0 | > 0 for long periods means thread pool starvation (sync-over-async) |
| `dotnet.monitor.lock_contentions` | Low | High means lock contention |

On .NET 8 and older, the tool falls back to the old EventCounter names. Your own metrics (`System.Diagnostics.Metrics.Meter`) show up in the same tool: `--counters MyApp` if you create a meter named `MyApp`.

## dotnet-trace (verified)

Not run — check before use.
```powershell
dotnet tool install --global dotnet-trace
dotnet-trace ps
dotnet-trace collect -p 1234                       # default: dotnet-common + dotnet-sampled-thread-time
dotnet-trace collect -p 1234 --duration 00:00:00:30 -o scan.nettrace
dotnet-trace collect --profile gc-verbose -p 1234  # GC + allocation sampling
dotnet-trace collect -- .\MyApp.exe --scan         # trace from startup (input/output is redirected; --show-child-io to interact)
dotnet-trace list-profiles
dotnet-trace convert scan.nettrace --format Speedscope   # open at speedscope.app
dotnet-trace report scan.nettrace topN -n 20 --inclusive # quick text summary
```

| Profile | Use |
|---|---|
| `dotnet-common` | Lightweight runtime events (GC, loader, JIT, exceptions, threading) |
| `dotnet-sampled-thread-time` | Samples thread stacks at about 1 kHz to estimate wall-clock time. It replaces the old misleadingly named `cpu-sampling` profile |
| `gc-verbose` | GC + sampled object allocations |
| `gc-collect` | GC only, very low overhead |
| `database` | ADO.NET / EF commands |

Open `.nettrace` files in **Visual Studio** (File → Open) or **PerfView** on Windows. Converting to speedscope or Chromium format loses information, but the original file is kept. When a trace is truncated by a crash, open it in PerfView with `/ContinueOnError`.

### Reading a CPU trace

1. Sort by **inclusive** time to find the expensive subtree, then by **exclusive** time to find the actual hot function.
2. Ignore `Thread.Sleep`, `WaitHandle.Wait` and idle threads in wall-clock samples; they are waiting, not working.
3. Look for your own namespace (`MyApp.*`) first; framework time is usually caused by how you call it (for example LINQ in a timer, JSON parsing every tick).
4. Compare two traces (before and after) instead of reading one in isolation.

## Startup profiling

| Step | How |
|---|---|
| Timestamps | `Stopwatch` from `Main` to "tray icon visible" / "window rendered", logged at `Information` |
| Trace from launch | `dotnet-trace collect -- .\MyApp.exe` |
| Cold vs warm | Cold = after reboot (disk cache empty). Measure both; users feel cold start |
| Common culprits | DI container scanning assemblies, eager loading of all view models, synchronous file or network I/O on the UI thread, big XAML resource dictionaries, JIT of a lot of code |
| Fixes | Lazy-create services and windows, move I/O after first paint, **ReadyToRun** (`<PublishReadyToRun>true</PublishReadyToRun>`) to cut JIT time, native AOT for CLIs/helpers ([[Native Interop - P-Invoke, C++ and Native AOT]]) |

## Visual Studio profiler

**Debug → Performance Profiler (Alt+F2)**, run **without** the debugger attached, on a **Release** build:

- **CPU Usage**: hot paths and flame graph.
- **.NET Object Allocation Tracking**: which call stacks allocate what. Ideal for killing allocations in timers.
- **Memory Usage**: take snapshots before and after an action, then diff by type, as with a leak hunt.
- **Events Viewer / File IO / Database**: extra tools depending on your VS edition. Not all were checked here.

Tool names are from general knowledge of VS 2022/2026 and weren't re-checked for this note. Rider has dotTrace and dotMemory built in for the same jobs (commercial licence needed for paid apps, see [[Editors and IDE Setup]]).

## PerfView

A free Microsoft tool for **CPU and memory investigations**, built on TraceEvent (ETW + EventPipe). It requires **.NET Framework 4.7.2+** and **Windows 10 / Server 2016+**, and has no native ARM64 build. Get it from the download page linked in the GitHub README. Start with Help → User's Guide inside the app.

Typical uses: Collect → Run your app → **CPU Stacks** (group by module, fold small frames), **GC Stats** (pause times per GC), **GC Heap Alloc Stacks**, and heap snapshots from dumps.

## WPR + WPA (Windows Performance Toolkit)

For when the problem isn't only in .NET: native DLLs, GPU drivers, disk I/O, antivirus scanning your files, or an overlay stealing frames. Run from an **elevated** terminal:

Not run — check before use.
```powershell
wpr -start CPU                 # same as CPU.verbose; CPU.light for lower overhead
wpr -start CPU -start DiskIO -start FileIO   # combine profiles
wpr -start CPU -filemode       # log to a file instead of memory (long recordings)
wpr -status
# …reproduce the problem…
wpr -stop slow-start.etl "app takes 6s to show tray icon"
```

Open the `.etl` in **Windows Performance Analyzer**. Use CPU Usage (Sampled) by process/module/stack, CPU Usage (Precise) for wake-ups and context switches, and Disk/File I/O. Load symbols (Trace → Configure Symbol Paths, add your PDB folder and the Microsoft symbol server) or stacks show only addresses.

## Frame-time impact on games (PresentMon)

Gaming utilities must not cost frames. **PresentMon** (Intel's open-source tool, used inside many overlay and benchmarking apps) records every present call with frame time and latency.

1. Pick a repeatable scene (benchmark mode or a fixed spot in the game).
2. Record 60 seconds **without** your app, then 60 seconds **with** it, three times each.
3. Compare average FPS, **1% low** and frame-time spikes. A difference inside the run-to-run noise is fine.
4. If there is a difference, take a WPR trace during the game with your app running and look at your process's CPU and context switches.

Command-line flags change between PresentMon versions (**unverified** syntax), so check its README. See [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Performance Tweaks - Real vs Placebo]].

## GC settings that matter for desktop apps

| Setting | Default for desktop | When to change | How |
|---|---|---|---|
| Workstation vs Server GC | Workstation | Server GC is for multi-core servers; it uses much more memory. Keep Workstation for tray apps | `<ServerGarbageCollector>false</ServerGarbageCollector>` |
| Concurrent (background) GC | On | Turn off only for tiny memory-critical helpers where you've measured it helps | `<ConcurrentGarbageCollection>false</ConcurrentGarbageCollection>` |
| DATAS (dynamic adaptation) | On by default with Server GC since .NET 9 (general knowledge) | Matters for services, less for desktop | `<GarbageCollectionAdaptationMode>` |
| Heap hard limit | None | Cap a background helper | `DOTNET_GCHeapHardLimit` env var or runtimeconfig |
| Conserve memory | 0 | Trade CPU for smaller heap in long-running tray apps | `<ConserveMemory>` / `GCConserveMemory` (0–9) |
| Tiered PGO / tiered compilation | On | Leave on; it speeds steady state | - |

DATAS defaults and the exact property names other than the first two are from general knowledge (**unverified**). Measure working set with dotnet-counters before and after any change.

## Allocation-free patterns for timers and hot paths

| Instead of | Use |
|---|---|
| `string.Split`, `Substring` in parsers | `ReadOnlySpan<char>`, `MemoryExtensions.Split`, `IndexOf` on spans |
| `new byte[n]` per call | `ArrayPool<byte>.Shared.Rent/Return`, or `stackalloc` for small buffers |
| LINQ in a 100 ms timer | A plain `for` loop over a cached list |
| `string.Format` / interpolation in logs that are usually off | Structured logging with `[LoggerMessage]` source generator, or check `IsEnabled` first |
| Boxing value types into `object` | Generic methods, `EqualityComparer<T>.Default` |
| `Regex` built at runtime | `[GeneratedRegex]` ([[Regex and Text Processing Cheat Sheet]]) |
| Reflection-based JSON | Source-generated `JsonSerializerContext` |
| `Task.Delay` polling loops | `PeriodicTimer`, or event-driven hooks (`SetWinEventHook`, WMI events, `FileSystemWatcher`) |
| Capturing lambdas in hot paths | `static` lambdas with explicit state arguments |

Use `[MemoryDiagnoser]` in BenchmarkDotNet to confirm "0 B allocated".

## Memory budgets

These are targets, not measurements. Set your own and track them per release.

| App type | Idle working set target | Idle CPU target |
|---|---|---|
| Tray utility (clipboard history, audio switcher, hotkeys) | Under ~60 MB for WPF, lower for AOT helpers | ≈ 0%, wake-ups only on events |
| Security app desktop, unlocked (authenticator, file encryptor) | Under ~150 MB | ≈ 0% |
| Electron app (for comparison) | Usually several hundred MB | Low but non-zero |
| Background helper / service (AOT) | Under ~20 MB | ≈ 0% |

## Tray app and gaming utility checklist

| Check | How | Target |
|---|---|---|
| Idle CPU | dotnet-counters / Task Manager over 5 minutes | ≈ 0% |
| Wake-ups | WPA CPU Usage (Precise), count of context switches into your process | As few as possible: event-driven, not polling |
| Timers | Search the code for `Timer`, `Task.Delay` loops | Event hooks (`SetWinEventHook`, WMI events) instead of 100 ms polling |
| Working set after an hour | counters CSV | Flat |
| Startup to tray icon | `Stopwatch` logs + `dotnet-trace collect -- app.exe` | Under 1 s cold is a good aim (a target, not a measured figure) |
| Impact on games | Frame-time tool with and without your app | No measurable difference. See [[Overlays, FPS Counters and Anti-Cheat Safety]] |

### WPF memory leak suspects

Event handlers on long-lived objects (static events, `SystemEvents`), timers that are never stopped, bindings to objects that don't implement `INotifyPropertyChanged`, `BitmapImage` not frozen or never released, and closed windows still referenced from a view model. Confirm with dumps + `gcroot`, don't guess.

## Micro-benchmarks

Not run — check before use.
```csharp
[MemoryDiagnoser]
public class ParseBench
{
    private readonly string _line = "volume=65;app=spotify.exe";
    [Benchmark(Baseline = true)] public Profile Split() => ParseWithSplit(_line);
    [Benchmark] public Profile Span() => ParseWithSpan(_line);
}
// dotnet run -c Release  (with BenchmarkSwitcher / BenchmarkRunner.Run<ParseBench>())
```

Rules: always `-c Release`, close other heavy apps, trust the error columns (if two results overlap within error, there's no difference), and benchmark realistic inputs.

## Other languages

### Python

- `python -m cProfile -o out.prof script.py`, then view with `snakeviz out.prof` or `python -m pstats out.prof`. cProfile is deterministic and adds overhead to every call.
- **py-spy** (sampling, attaches to a running process, no code changes): `py-spy top --pid <pid>`, `py-spy record -o profile.svg --pid <pid>` for a flame graph, `py-spy dump --pid <pid>` for current stacks. Install with `uv tool install py-spy`.
- **Python 3.15** (released 2026-10-09) adds a `profiling` package (PEP 799) with **Tachyon**, a statistical sampling profiler that can attach to running processes without restarting them. 3.15 also enables frame pointers by default, which helps native profilers such as WPA and `perf`. Exact command line (`python -m profiling.sampling …`) is **unverified**.
- **Confirmed locally on 2026-11-28 with Python 3.15.0:** `python -m profiling.sampling --help` lists the subcommands `run`, `attach`, `dump` and `replay`. Examples from the help: `python -m profiling.sampling run script.py`, `python -m profiling.sampling attach 1234`, `python -m profiling.sampling dump 1234`, plus `--live` for an interactive view (`run --live script.py`, `attach --live 1234`). Run `python -m profiling.sampling <command> --help` for output-format flags.
- Memory: `tracemalloc` (stdlib) snapshots and diffs; `memray` for native + Python allocations (Linux/macOS focus, Windows support **unverified**).

### Node / TypeScript

- `node --cpu-prof app.js` writes a `.cpuprofile` on exit; open it in Chrome DevTools (Performance or the JavaScript Profiler panel) or VS Code.
- `node --heap-prof` for allocation sampling; `node --inspect` and DevTools Memory tab for heap snapshots (compare two to find leaks).
- `node --prof` + `node --prof-process` for V8's own tick profiler.
- **Clinic.js** (`clinic doctor`, `clinic flame`) gives guided diagnosis for Node servers; maintenance status in 2026 is **unverified**.
- Browser UIs (extension popups, Tauri/Electron front ends): DevTools **Performance** panel, record an interaction, look for long tasks (over 50 ms) and layout thrashing. See [[JavaScript Runtimes - Node, Bun and Deno]].

### Rust and C++

- WPR/WPA work directly on native code (ship the PDBs to yourself). Visual Studio's CPU profiler also works for native code.
- **samply** (`cargo install samply`, `samply record target\release\app.exe`) records and opens the Firefox Profiler UI; Windows support is newer (**unverified** maturity).
- **cargo flamegraph** (`cargo install flamegraph`) produces an SVG flame graph; on Windows it uses ETW via blondie/dtrace backends (**unverified**).
- **Superluminal** is a commercial Windows sampling profiler popular for games and native code (**unverified** pricing).
- For meaningful stacks, build release with debug info: `[profile.release] debug = true` (Rust) or `/Zi` + `/DEBUG` (MSVC). See [[C++ for Apps - CMake, vcpkg and When to Use It]].

### Luau / Roblox

- **MicroProfiler** (`Ctrl+F6` in a client, or the Studio View menu) shows per-frame timings; label your own code with `debug.profilebegin("Name")` / `debug.profileend()`.
- Script Profiler in Studio shows script CPU per function; the Developer Console (`F9`) shows memory by category and server stats.
- Details and budgets are in [[Performance and Profiling in Engines]] and [[Performance, Streaming and Mobile]].

### Go

- Built in: `go test -bench . -benchmem -cpuprofile cpu.out -memprofile mem.out`, then `go tool pprof -http=:8080 cpu.out` for a flame graph in the browser.
- Long-running services: import `net/http/pprof` on a **separate, localhost-only** listener and fetch `http://127.0.0.1:6060/debug/pprof/profile?seconds=30` (CPU) or `/debug/pprof/heap`. Never expose these on the public port.
- `go tool trace` for scheduler, GC and goroutine blocking; `GODEBUG=gctrace=1` prints a line per GC cycle.
- Profile-guided optimisation: drop a representative CPU profile as `default.pgo` in the main package and `go build` uses it (Go 1.21+). See [[Go for Tools and CLIs]].

Not run — check before use.

```go
// Debug listener for a Go service: separate port, loopback only
import (
    "log"
    "net/http"
    _ "net/http/pprof" // registers /debug/pprof/* on http.DefaultServeMux
)

func startDebugServer() {
    go func() {
        // The app's real API uses its own mux; only DefaultServeMux has pprof.
        log.Println(http.ListenAndServe("127.0.0.1:6060", nil))
    }()
}
```

### Kotlin / Android and Swift / iOS

- **Android Studio Profiler** (CPU, memory, energy) on a **release-like build** (`profileable` in the manifest, not `debuggable`); system-wide traces with **Perfetto** (`ui.perfetto.dev`). Startup: Macrobenchmark + Baseline Profiles.
- **Xcode Instruments**: Time Profiler, Allocations, Leaks, Hangs and the SwiftUI template. Profile on a real device; the simulator runs on the Mac's CPU.
- See [[Kotlin and Swift for Companion Apps]].

### Godot / GDScript

- Debugger → **Profiler** tab (function times per frame) and **Monitors** tab (FPS, draw calls, objects, memory). Start the profiler before reproducing the slow moment.
- Typed GDScript (`var speed: float`) runs faster than untyped in Godot 4 because the VM can use typed instructions; static typing is also checked at edit time.
- Visual profiler for GPU frame time; RenderDoc for a single frame. See [[Performance and Profiling in Engines]].

## Decision guide

| Symptom | First tool | Then |
|---|---|---|
| CPU high while idle | dotnet-counters (cpu.time, allocations) | dotnet-trace sampled thread time |
| Slow action (button takes 3 s) | dotnet-trace around the action | VS CPU Usage flame graph |
| Memory grows | dotnet-counters (heap size) | Two heap dumps + `gcroot` |
| Many GCs / GC pauses | dotnet-counters gen2 count | PerfView GC Stats, `gc-verbose` trace |
| Slow startup | Stopwatch logs | `dotnet-trace collect -- app.exe`, ReadyToRun |
| Slow but CPU is low | WPR with DiskIO/FileIO | Process Monitor for file access |
| Games stutter with app open | PresentMon A/B | WPR trace during gameplay |
| Native DLL hot | WPR/WPA with PDBs | samply / VS native profiler |

## Profiling report template

Not run — check before use.
```markdown
# Perf: <short title> (2026-11-27)
- Build: MyApp 1.4.0 Release, commit abc1234, .NET 10.0.x, win-x64
- Machine: <CPU>, <RAM>, Windows 11 build <n>, power plan Balanced, on AC power
- Scenario: <exact steps, duration, repeat count>
- Baseline numbers: idle CPU 0.4%, working set 92 MB, allocations 1.2 MB/min, startup 1.8 s cold
- Tool + file: dotnet-trace sampled-thread-time, traces/2026-11-27-idle.nettrace
- Finding: 70% of idle samples in ProfileWatcher.Poll (100 ms timer) -> JSON parse each tick
- Change: replaced polling with SetWinEventHook; cache parsed profiles
- After numbers (3 runs): idle CPU 0.0%, working set 71 MB, allocations ~0, startup 1.7 s
- Side effects / risks: hook must be unhooked on exit; tested with 3 apps switching focus
```

## Quick reference

| Command | Does |
|---|---|
| `dnx dotnet-counters monitor -n MyApp` | Live counters without installing |
| `dotnet-trace collect -p <pid> --duration 00:00:00:30` | 30-second trace |
| `dotnet-trace collect --profile gc-verbose -p <pid>` | Allocation sampling |
| `dotnet-dump collect -p <pid> --type Heap` | Heap snapshot |
| `wpr -start CPU -start DiskIO` / `wpr -stop out.etl` | System trace (admin) |
| `node --cpu-prof app.js` | Node CPU profile |
| `py-spy record -o p.svg --pid <pid>` | Python flame graph |
| `samply record app.exe` | Native sampling (Rust/C++) |
| `python -m profiling.sampling attach <pid>` | Python 3.15 sampling profiler on a running process (confirmed 2026-11-28) |
| `GC.GetTotalAllocatedBytes(precise: true)` | In-process allocation counter for quick A/B checks and tests |
| `dotnet-counters collect -p <pid> --format csv -o idle.csv` + `--duration` | Record an hour of idle for the release report (`--duration` flag **unverified**; stop with Ctrl+C otherwise) |

## Worked example

**Question:** a tray audio switcher checks "which app is in front?" every 100 ms and looks up that app's volume profile. Does that loop break the idle budget ("≈ 0% CPU, flat allocations"), and how much does each fix buy? Measure it before changing anything.

**Step 1 — a tiny in-process harness.** `GC.GetTotalAllocatedBytes` and `Process.TotalProcessorTime` give allocation and CPU deltas without any external tool. That's good enough to compare three designs for the same 3-second window.

Ran with .NET SDK 10.0.404 (`dotnet run idle.cs -p:PublishAot=false`) on 2026-11-28, on a desktop with an RTX 3070 Ti, plugged in, one run, with earlier example names; only names changed since, so re-run before use:

```csharp
using System.Diagnostics;
using System.Text.Json;

// Idle-budget harness: what does a "check every 100 ms" loop cost while nothing changes?
const string json = """[{"Exe":"spotify.exe","Volume":80},{"Exe":"discord.exe","Volume":70}]""";
var duration = TimeSpan.FromSeconds(3);

await Measure("A: re-parse JSON every tick", async ct =>
{
    using var t = new PeriodicTimer(TimeSpan.FromMilliseconds(100));
    while (await t.WaitForNextTickAsync(ct))
    {
        var list = JsonSerializer.Deserialize<List<Profile>>(json)!;       // reflection JSON, allocates
        _ = list.FirstOrDefault(p => p.Exe == "spotify.exe");                   // LINQ + closure
    }
});

var cache = JsonSerializer.Deserialize<List<Profile>>(json)!.ToDictionary(p => p.Exe, StringComparer.OrdinalIgnoreCase);
await Measure("B: cached dictionary, same tick", async ct =>
{
    using var t = new PeriodicTimer(TimeSpan.FromMilliseconds(100));
    while (await t.WaitForNextTickAsync(ct))
        _ = cache.TryGetValue("spotify.exe", out _);
});

await Measure("C: no timer (event-driven, nothing happened)", ct => Task.Delay(Timeout.Infinite, ct));

async Task Measure(string name, Func<CancellationToken, Task> work)
{
    using var cts = new CancellationTokenSource(duration);
    GC.Collect(); GC.WaitForPendingFinalizers();
    var proc = Process.GetCurrentProcess();
    var cpu0 = proc.TotalProcessorTime;
    var alloc0 = GC.GetTotalAllocatedBytes(precise: true);
    try { await work(cts.Token); } catch (OperationCanceledException) { }
    proc.Refresh();
    var allocKb = (GC.GetTotalAllocatedBytes(precise: true) - alloc0) / 1024.0;
    var cpuMs = (proc.TotalProcessorTime - cpu0).TotalMilliseconds;
    Console.WriteLine($"{name,-46} alloc {allocKb,8:N1} KB   cpu {cpuMs,6:N0} ms   over {duration.TotalSeconds}s");
}

public sealed record Profile(string Exe, int Volume);
```

Measured output on 2026-11-28 with earlier example names (only names changed since; re-run before use):

| Variant | Allocated in 3 s | CPU in 3 s |
|---|---|---|
| A: re-parse JSON every tick | 183.5 KB | 203 ms |
| B: cached dictionary, same 100 ms tick | 2.9 KB | 62 ms |
| C: no timer (event-driven, idle) | 1.0 KB | 16 ms |

**Step 2 — read it honestly.** A's CPU figure includes the one-off cost of warming up reflection-based JSON (the JIT and building metadata), so it overstates the steady state. The allocation rate is the real signal: about 60 KB/s, or roughly 5 GB per day of uptime, all of it garbage. B removes almost all the allocation, but it still wakes the CPU 10 times a second. C is the target. One run isn't a conclusion (see Pitfalls), so repeat it three times and use `dotnet-counters` on the real app to confirm.

**Step 3 — fix in the real app.** Load profiles once and cache them (B). Then replace the timer with `SetWinEventHook(EVENT_SYSTEM_FOREGROUND)` (C, code in [[Native Interop - P-Invoke, C++ and Native AOT]]). Reload the cache from a `FileSystemWatcher` on `profiles.json` only when the file changes.

**Step 4 — confirm on the real process** with the commands from this note:

Not run — check before use.

```powershell
$id = (Get-Process AudioSwitcher).Id
dnx dotnet-counters monitor -p $id --counters "System.Runtime[dotnet.process.cpu.time,dotnet.gc.heap.total_allocated,dotnet.process.memory.working_set]"
# leave it idle for 5 minutes: total_allocated should stay flat, cpu.time should barely move
dotnet-trace collect -p $id --duration 00:00:01:00 -o idle-after.nettrace   # keep for the report
```

**Step 5 — lock it in.** Put the result in the report template above. Then add a cheap regression test using the same counter, so a future "quick fix" that reintroduces polling fails CI:

Not run — check before use.

```csharp
[Fact]
public async Task Idle_profile_lookup_allocates_almost_nothing()
{
    var store = TestProfiles.Loaded();                       // cached once
    var before = GC.GetTotalAllocatedBytes(precise: true);
    for (int i = 0; i < 1_000; i++) _ = store.Find("spotify.exe");
    var after = GC.GetTotalAllocatedBytes(precise: true);
    Assert.True(after - before < 1_024, $"allocated {after - before} bytes");
}
```

## What great looks like

A performance investigation is done properly when:

- [ ] There's a **written baseline**: the metric (p95 latency, idle CPU %, working set, frame time, cold start), the build (Release, version, commit), the machine and power plan, and at least three runs.
- [ ] The bottleneck was **found with a profiler**, not guessed, and the report names the top frames or allocation sites with their share.
- [ ] **One change at a time**, re-measured the same way, with before/after numbers in the PR or commit message.
- [ ] A **regression guard** exists for anything that matters: a BenchmarkDotNet/criterion/`go test -bench` job, a startup-time check, or an idle-CPU assertion in a smoke test ([[Benchmarks and Performance Tests]]).
- [ ] Original trace files are kept (`.nettrace`, `.etl`, `.cpuprofile`, `pprof`) next to the report until the fix ships.
- [ ] The fix didn't trade correctness for speed (tests still pass, no new caching bugs, no unbounded memory).

## Common AI mistakes with performance work

| Mistake | Why it's wrong | Instead |
|---|---|---|
| Suggesting micro-optimisations (`for` vs `foreach`, `StringBuilder` everywhere) before any measurement | Usually not the bottleneck | Ask for or produce a profile first |
| Timing with `DateTime.Now` / `Date.now()` | Low resolution, affected by clock changes | `Stopwatch.GetTimestamp()`, `performance.now()`, `time.perf_counter()`, `time.Since` |
| Benchmarking in Debug or with a debugger attached | JIT optimisations off; numbers meaningless | Release build, no debugger, BenchmarkDotNet/criterion |
| Single-iteration timings including JIT warm-up | Measures compilation, not the code | Warm up, many iterations, report mean and spread |
| Adding a cache with no size limit or expiry | Turns a CPU problem into a memory leak | Bounded LRU with TTL, and a metric for its size |
| `GC.Collect()` / `global.gc()` "to free memory" | Hides leaks, costs CPU | Find the root holding the objects |
| Parallelising I/O-bound code with CPU threads | More threads, same disk/network | Async I/O with a concurrency limit |
| Recommending `Server GC` for a tray app | Higher memory, no benefit | Workstation concurrent GC (default) plus DATAS where relevant |
| Claiming "X is 10x faster" from a blog | Workload-dependent | Measure on your workload |

## Second worked example - a memory leak in a Node web API

**Goal:** a TypeScript SaaS API (Node 26) grows from 150 MB to 1.5 GB over two days and gets OOM-killed by the host. Find the leak with heap snapshots and fix it. This rotates away from the .NET tray app above.

Step 1 — confirm it's a leak, not just a big heap. Log `process.memoryUsage()` every minute (`heapUsed`, `rss`, `external`). A leak shows `heapUsed` rising after every GC with flat traffic; a high but stable number is just sizing.

Step 2 — take two heap snapshots under load, some minutes apart. On a server you can't attach DevTools to, write snapshots on a signal:

Not run — check before use.

```ts
// src/diagnostics.ts — only enable on hosts where you can retrieve files safely
import { writeHeapSnapshot } from "node:v8";

export function enableHeapSnapshotOnSignal() {
  process.on("SIGUSR2", () => {
    const file = writeHeapSnapshot(); // blocks the event loop; file size ~ heap size
    console.error(`heap snapshot written: ${file}`);
  });
}
```

```bash
kill -USR2 <pid>      # snapshot 1
# ...drive traffic for 10 minutes...
kill -USR2 <pid>      # snapshot 2
```

(On Windows there's no `SIGUSR2`; use `node --inspect` locally and the DevTools Memory tab, or `--heapsnapshot-signal=SIGUSR2` on Linux hosts.)

Step 3 — compare in Chrome DevTools → Memory → load both → **Comparison** view, sort by **# Delta**. In this scenario the top entry is thousands of `Object` instances retained by a `Map` in `rateLimiter.ts`:

```ts
// The leak: one entry per client IP, never removed
const hits = new Map<string, { count: number; windowStart: number }>();

export function allow(ip: string, limit = 100, windowMs = 60_000): boolean {
  const now = Date.now();
  const h = hits.get(ip) ?? { count: 0, windowStart: now };
  if (now - h.windowStart > windowMs) { h.count = 0; h.windowStart = now; }
  h.count++;
  hits.set(ip, h);
  return h.count <= limit;
}
```

Step 4 — fix by bounding the structure and expiring old entries:

```ts
const hits = new Map<string, { count: number; windowStart: number }>();
const MAX_KEYS = 50_000;

export function allow(ip: string, limit = 100, windowMs = 60_000): boolean {
  const now = Date.now();
  let h = hits.get(ip);
  if (!h || now - h.windowStart > windowMs) {
    h = { count: 0, windowStart: now };
    hits.delete(ip);                         // re-insert so Map order = recency
    if (hits.size >= MAX_KEYS) {
      const oldest = hits.keys().next().value; // Map iterates in insertion order
      if (oldest !== undefined) hits.delete(oldest);
    }
    hits.set(ip, h);
  }
  return ++h.count <= limit;
}

// Sweep expired windows once a minute; unref so it never keeps the process alive
setInterval(() => {
  const cutoff = Date.now() - 60_000;
  for (const [ip, h] of hits) if (h.windowStart < cutoff) hits.delete(ip);
}, 60_000).unref();
```

Step 5 — verify: run the same load for an hour and graph `heapUsed`; it should saw-tooth around a flat line. Add a gauge metric for `hits.size`. With more than one API instance, move rate limiting to Valkey/Redis or the edge so limits are shared (see [[Node and TypeScript APIs with Hono and Fastify]]).

Typical Node leak sources to check in the Comparison view: unbounded `Map`/object caches, event listeners added per request (`MaxListenersExceededWarning` is the hint), closures captured by timers that are never cleared, and promises that never settle holding request objects.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Profiling a Debug build or with the debugger attached | Release build, start without debugging |
| Optimising what you guess is slow | Trace first; fix the top item only, then re-measure |
| One run, then conclusions | Three runs minimum, compare ranges |
| Laptop on battery / power saver | Plug in, fixed power plan, note it in the report |
| Throwing away the `.nettrace` after converting | Keep the original |
| Missing symbols in WPA | Configure symbol paths with your PDB folder |
| "Fixing" GC by calling `GC.Collect()` | Find the allocation source instead |
| Comparing cold start with warm start | Label and measure both |
| Counting first-call JIT/reflection warm-up as steady-state cost | Warm up once, then measure; or compare allocation rates rather than total CPU |
| A "100 ms timer is cheap" assumption | Measure wake-ups; ten wake-ups a second keep a CPU out of deep idle states on laptops |
| Measuring only on your fast desktop | Re-check idle and startup on a low-end laptop or VM before release |
| Exposing `/debug/pprof` or a Node inspector on a public port | Loopback-only listener or SSH tunnel; these endpoints leak data and can run code (inspector) |
| Taking heap snapshots on a busy production instance without warning | Snapshots pause the process and write files the size of the heap; take them on one instance drained from the load balancer |
| Unbounded in-memory caches added as a "performance fix" | Bound size and age, and export the size as a metric |

## FAQ

**What's the first thing to run when a user says "your app uses CPU"?**
`dnx dotnet-counters monitor -n YourApp` for a few minutes while the app is idle. If `cpu.time` and `total_allocated` climb with nothing happening, it's a timer or polling loop. Take a `dotnet-trace` to find which one.

**Is Task Manager good enough?**
For a first look, yes. Its CPU column rounds small values to 0 and the memory column shows private working set. For numbers that go in a release report, use dotnet-counters or WPA.

**Visual Studio profiler, PerfView or dotTrace?**
VS profiler for everyday CPU and allocation work, because it's free with VS. PerfView for GC deep dives and anything ETW. dotTrace/dotMemory if you already pay for Rider. They all read the same underlying events.

**How do I prove my utility doesn't cost FPS?**
PresentMon A/B runs: 3 × 60 s without the app and 3 × 60 s with it, in the same scene, comparing average FPS and 1% lows. Publish the method alongside the claim on your store page. See [[Store Listing and Screenshots for a Gaming Utility]].

**Should I call `GC.Collect()` after closing the settings window?**
No. Find out what keeps the window alive with a dump and `gcroot`. Forced collections hide leaks and cost CPU.

**ReadyToRun or native AOT for faster startup?**
ReadyToRun for WPF apps, because AOT can't publish WPF. Native AOT for CLIs and helper processes. Measure cold start after a reboot both ways.

**How do I profile a Python build script that's slow?**
On Python 3.15, run `python -m profiling.sampling run build.py`. On older versions, use `py-spy record -o p.svg -- python build.py`. Usually it's I/O or a subprocess, not Python code.

**What about Roblox server performance?**
Use the MicroProfiler with `debug.profilebegin` labels and the Developer Console's server stats. Details in [[Performance and Profiling in Engines]].
**How do I profile a Go service?**
`net/http/pprof` on a loopback-only port, then `go tool pprof -http=:8080 http://127.0.0.1:6060/debug/pprof/profile?seconds=30`. For benchmarks, `go test -bench . -cpuprofile cpu.out`. See the Go section.

**How do I find a memory leak in a Node server?**
Two heap snapshots under the same load some minutes apart, then DevTools' Comparison view sorted by delta. The second worked example walks through it.

**Is GDScript slow enough to need C# or C++?**
Profile first with Godot's Profiler. Add static types to the hot GDScript functions before rewriting; move to C# or a GDExtension only for code the profiler proves is hot (pathfinding over large grids, procedural generation).

## Unverified / changes fast

- Visual Studio profiler tool names, and Rider dotTrace/dotMemory licence terms.
- GC property names beyond Server/Concurrent, and DATAS defaults.
- Python 3.15 Tachyon command-line syntax; memray on Windows.
- samply and cargo-flamegraph Windows maturity; Superluminal pricing; Clinic.js maintenance status.
- PresentMon command-line flags.
- Memory budget numbers are targets, not measurements.
- The worked-example numbers come from one run on one machine (2026-11-28). They show relative size, not a benchmark.
- The Python 3.15 Tachyon subcommands were confirmed locally on 2026-11-28 (`run`, `attach`, `dump`, `replay`). Output-format flags weren't checked.
- Added 2026-12-01: Node's `--heapsnapshot-signal` flag, Android `profileable` manifest flag behaviour, and the typed-GDScript speed-up are from memory (**unverified** for current versions). Go's `net/http/pprof`, `default.pgo` PGO (Go 1.21+) and `v8.writeHeapSnapshot` are long-standing.

## Real-world references

- [[Performance Budgets and Measurement Recipes]]: budget tables and measurement recipes that match this note's idle targets.
- [[Numbers Every Developer Should Know]]: latency and size intuition for reading traces.
- [[FPS Counter and Frametime Capture with PresentMon]]: PresentMon used as a feature, which also helps with A/B frame-time tests.
- [[Reference Repos - Windows Desktop Apps]]: EarTrumpet and Twinkle Tray are small tray apps whose idle behaviour you can compare against.
- [[Talks, Courses and Channels Worth Your Time]]: .NET performance talks and channels.
- dotnet diagnostics tools overview: https://learn.microsoft.com/en-us/dotnet/core/diagnostics/
- PerfView repo: https://github.com/microsoft/perfview
- Python 3.15 what's new (the `profiling` package): https://docs.python.org/3/whatsnew/3.15.html

## Sources

- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-counters — commands and System.Runtime counter names (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-trace — profiles, collect/convert/report (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-dump — heap analysis (checked 2026-11)
- https://github.com/microsoft/perfview — requirements and download (checked 2026-11)
- https://learn.microsoft.com/windows-hardware/test/wpt/wpr-command-line-options — WPR options (checked 2026-11)
- https://devblogs.microsoft.com/performance-diagnostics/wpr-start-and-stop-commands/ — start/stop usage (checked 2026-11)
- https://python.org/downloads/release/python-3150/ — Python 3.15.0 release, 2026-10-09 (checked 2026-11)
- https://docs.python.org/3/whatsnew/3.15.html — PEP 799 `profiling` package with Tachyon (search result 2026-11, page not fully read)
- Local runs on 2026-11-28: `python -m profiling.sampling --help` on Python 3.15.0, and the idle harness on .NET SDK 10.0.404 (checked 2026-11-28)
- https://pkg.go.dev/net/http/pprof — pprof HTTP endpoints (doc home, not re-fetched 2026-12-01)
- https://go.dev/doc/pgo — profile-guided optimisation with `default.pgo` (doc home, not re-fetched 2026-12-01)
- https://nodejs.org/api/v8.html#v8writeheapsnapshotfilename-options — `writeHeapSnapshot` (doc home, not re-fetched 2026-12-01)
- https://developer.chrome.com/docs/devtools/memory-problems/heap-snapshots — heap snapshot Comparison view (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Debugging Techniques]]
- [[Benchmarks and Performance Tests]]
- [[Performance and App Size]]
- [[Performance Tweaks - Real vs Placebo]]
- [[Performance and Profiling in Engines]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]]
- [[Modern CSharp Cheat Sheet]]
- [[Python for Tools and Automation]]
- [[Rust for App Developers]]
- [[JavaScript Runtimes - Node, Bun and Deno]]
- [[Go for Tools and CLIs]]
- [[Kotlin and Swift for Companion Apps]]
- [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]] — moving a proven hot loop to the GPU
