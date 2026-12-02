---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, performance, benchmarkdotnet]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Micro-benchmark .NET hot paths with BenchmarkDotNet 0.15.8, calibrate passphrase KDF cost, and keep deterministic performance checks in CI (allocation budgets, complexity ratios, leak tests, startup trends) plus soak tests, profiling tools and the Rust, TypeScript and Roblox equivalents."
use-when: ["an overlay, FPS counter or polling loop might cost frames or allocate", "choosing Argon2id or PBKDF2 parameters for a target unlock time", "proving an optimisation is real before merging it", "adding performance regression checks to CI without flaky timing asserts", "a tray app's memory grows over days"]
stack: [csharp, dotnet, benchmarkdotnet, rust, criterion, typescript, vitest, luau]
level: advanced
verified: 2026-11-27
---

# Benchmarks and Performance Tests

> [!summary] TL;DR
> - Use **BenchmarkDotNet 0.15.8** (.NET 10 support since 0.15.0, usage analyzers since 0.15.7). Run in **Release, no debugger, quiet machine**. Never trust a `Stopwatch` loop.
> - Always add `[MemoryDiagnoser]`. For per-frame and polling code, **0 B allocated** is the target: allocations cause GC pauses, and GC pauses cause stutter.
> - In CI, assert **deterministic** things only: allocation budgets, complexity ratios, leak checks, and large startup regressions. Never raw nanoseconds.
> - Calibrate KDF parameters on your **slowest** supported PC (target roughly 300–700 ms unlock), then lock the minimums with a unit test.
> - Soak-test long-running tray and overlay apps for 8–24 hours with `dotnet-counters` before releases.

## Use this note when

- You're writing per-frame, per-tick or input-hook code.
- You want to prove an optimisation before merging it.
- You're choosing KDF parameters for an app that encrypts data with a passphrase.
- You need performance checks in CI that don't flake.
- **Read instead:** app size and startup → [[Performance and App Size]]; profiling workflow → [[Profiling CPU and Memory]]; what helps games → [[Performance Tweaks - Real vs Placebo]]; long-running tray memory checks → [[Desktop Testing Crash Reporting and CI]]; engine profiling → [[Performance and Profiling in Engines]].

Performance matters a lot for your products. A gaming utility that costs frames or stutters gets uninstalled. A tray app that leaks memory over days gets bad reviews. A file encryptor or 2FA authenticator that takes 4 seconds to unlock feels broken, and one that takes 40 ms is probably using weak KDF settings. A Discord bot whose command handler allocates per message falls over on a busy server.

## BenchmarkDotNet (version 0.15.8)

- NuGet shows **0.15.8**. The changelog for **0.15.0** lists ".NET 10 support". **0.15.7** (12 Nov 2025) added **Roslyn analyzers** that flag incorrect BenchmarkDotNet usage (`BenchmarkDotNet.Analyzers`). Whether a newer release than 0.15.8 exists in 2026-11 was not re-checked (**unverified**).
- It handles warm-up, JIT effects (tiered compilation, OSR), outliers and statistics for you. A `Stopwatch` loop doesn't.

### Project setup

`bench/MyApp.Benchmarks/MyApp.Benchmarks.csproj`:

Not run — check before use.
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <Optimize>true</Optimize>
    <Nullable>enable</Nullable>
    <!-- benchmarks are not tests: keep them out of dotnet test -->
    <IsTestProject>false</IsTestProject>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="BenchmarkDotNet" Version="0.15.8" />
    <ProjectReference Include="..\..\src\MyApp.Core\MyApp.Core.csproj" />
  </ItemGroup>
</Project>
```

Not run — check before use.
```csharp
using BenchmarkDotNet.Attributes;
using BenchmarkDotNet.Running;

BenchmarkSwitcher.FromAssembly(typeof(Program).Assembly).Run(args);

[MemoryDiagnoser]                 // adds Gen0/Gen1/Allocated columns
public class FrameStatsBenchmarks
{
    private float[] _frameTimes = [];

    [Params(120, 1_000, 10_000)]
    public int Samples;

    [GlobalSetup]
    public void Setup()
    {
        var rng = new Random(42);
        _frameTimes = Enumerable.Range(0, Samples).Select(_ => 6f + (float)rng.NextDouble() * 10).ToArray();
    }

    [Benchmark(Baseline = true)]
    public float OnePercentLow_Linq() =>
        _frameTimes.OrderByDescending(x => x).Take(Math.Max(1, Samples / 100)).Average();

    [Benchmark]
    public float OnePercentLow_Span() => FrameStats.OnePercentLow(_frameTimes);   // your optimised version
}
```

`Program` here is the compiler-generated top-level-statements class. If the analyzer complains, move the attribute classes into their own file.

Run it **in Release, without a debugger, on a quiet machine** (close games, browsers and RGB software, plug in the laptop, set the power plan to Best performance):

Not run — check before use.
```powershell
dotnet run -c Release --project bench/MyApp.Benchmarks -- --filter "*FrameStats*"
dotnet run -c Release --project bench/MyApp.Benchmarks -- --list flat          # list benchmarks
dotnet run -c Release --project bench/MyApp.Benchmarks -- --filter "*" --job short   # quick sanity run
```

Results land in `BenchmarkDotNet.Artifacts/results/` as Markdown, CSV and HTML. Commit the Markdown for important benchmarks next to the code so future you can compare.

### Reading the results

| Column | Meaning |
|---|---|
| Mean | Average time per call |
| Error / StdDev | Noise. If Error is large compared with the difference between methods, the difference isn't real |
| Ratio | Compared with the `Baseline = true` method |
| Allocated | Bytes allocated per call. For overlay and polling code, **0 B is the goal** |
| Gen0 | GC collections per 1,000 operations |
| Median, P95 (add with columns) | Better than Mean when there are outliers |

For code that runs every frame or every polling tick, **allocations matter more than nanoseconds**. Allocations cause GC pauses, and GC pauses cause visible stutter.

### Useful attributes and diagnosers

| Attribute | Use |
|---|---|
| `[MemoryDiagnoser]` | Allocations per op (always on) |
| `[DisassemblyDiagnoser]` | See the JIT output when you think bounds checks or boxing matter |
| `[ThreadingDiagnoser]` | Lock contention and work items (background workers) |
| `[SimpleJob(RuntimeMoniker.Net10_0)]` + `[SimpleJob(RuntimeMoniker.Net90)]` | Compare runtimes before upgrading (moniker names **unverified**) |
| `[Params]` / `[ParamsSource]` | Input sizes; always include a realistic size |
| `[Arguments]` | Per-method arguments |
| `[IterationSetup]` | Avoid unless needed: it adds noise for very fast methods |
| `[BenchmarkCategory]` + `--anyCategories` | Group and filter |

### What to benchmark in your products

| Product | Hot path |
|---|---|
| Gaming overlay or FPS counter | Per-frame stats, text formatting (`string.Create` / `ISpanFormattable` vs interpolation), sensor polling loop |
| Per-app tray tool (audio switcher, focus timer) | Foreground-app poll (process snapshot cost every N ms), rule lookup by exe name |
| Hotkey or macro tool | Input hook callback. It must return fast, or Windows can silently drop low-level hooks that take too long (the `LowLevelHooksTimeout` behaviour; exact limit **unverified**) |
| Encrypted-data app (file encryptor, 2FA authenticator) | Search across entries as you type. **KDF calibration**: Argon2/PBKDF2 parameters that give your target unlock time (for example 300–700 ms on a mid-range PC) |
| Productivity tool | Document load and save, undo-stack operations, search indexing |
| Web API | JSON serialisation of hot endpoints; use load testing (k6 2.x or NBomber, see [[Load and Soak Testing for Backends]]) for whole-request numbers |

### Formatting without allocations: an example worth benchmarking

Not run — check before use.
```csharp
[MemoryDiagnoser]
public class FpsLabelBenchmarks
{
    private readonly char[] _buffer = new char[32];
    private double _fps = 143.7;

    [Benchmark(Baseline = true)]
    public string Interpolated() => $"{_fps:0} FPS";             // allocates a string each frame

    [Benchmark]
    public int TryFormat()                                       // writes into a reusable buffer
    {
        _fps.TryFormat(_buffer, out var written, "0", CultureInfo.InvariantCulture);
        " FPS".AsSpan().CopyTo(_buffer.AsSpan(written));
        return written + 4;
    }
}
```

The UI still needs a string at some point; cache it and only rebuild when the rounded value changes. Benchmarks tell you whether the extra code is worth it.

### KDF calibration benchmark

Not run — check before use.
```csharp
[SimpleJob(warmupCount: 1, iterationCount: 5)]
public class KdfCalibration
{
    [Params(64 * 1024, 256 * 1024)] public int MemoryKiB;
    [Params(2, 3, 4)] public int Iterations;

    [Benchmark]
    public byte[] Argon2id() => Kdf.Argon2id("correct horse battery staple"u8, TestSalt.Fixed, MemoryKiB, Iterations, parallelism: 1);
}
```

Pick the parameters that land in your target range on your *slowest* supported test PC, then lock them in with a unit test that asserts the production minimums. See [[Property-Based Testing and Fuzzing]] for the "fast KDF in tests" guard and [[Crypto Libraries - Don't Roll Your Own]] for which Argon2 library to use. Re-run the calibration every year or two; hardware gets faster and the minimums should rise.

### Comparing before and after

1. Run the benchmark on `main`, keep `results/*-report-full.json` (enable with the JSON exporter).
2. Switch branch, run again.
3. Compare the two. The dotnet/performance repo has a `ResultsComparer` tool for this (**unverified** current location), or compare the Markdown tables by eye when there are only a few.

Only claim a win if the difference is bigger than the Error columns of both runs, and it repeats.

## Performance tests you can keep in CI

Timing benchmarks on shared CI runners are noisy, so don't fail builds on nanoseconds. Assert things that are **deterministic**:

### 1. Allocation budgets

Not run — check before use.
```csharp
[Fact]
public void Frame_stats_update_does_not_allocate()
{
    var stats = new FrameStats(capacity: 1000);
    stats.Add(16.6f);                                   // warm up (JIT, first-time paths)

    var before = GC.GetAllocatedBytesForCurrentThread();
    for (var i = 0; i < 10_000; i++) stats.Add(16.6f);
    var allocated = GC.GetAllocatedBytesForCurrentThread() - before;

    allocated.ShouldBe(0);
}
```

Run this kind of test in a non-parallel collection: other tests on the same thread can't add bytes (the counter is per thread), but the test framework itself might allocate on that thread between your two reads if you do anything else in the loop. Keep the loop body to the code under test.

### 2. Complexity checks

Assert that work grows linearly. For example, search over 10× more entries shouldn't take 100× longer. Use generous ratios (such as < 30× for 10× data) so noise can't fail the test.

Not run — check before use.
```csharp
[Fact, Trait("Category", "Perf")]
public void Search_scales_roughly_linearly()
{
    var small = TestNotes.Generate(1_000);
    var large = TestNotes.Generate(10_000);
    var index = new NoteSearch();

    static long Ticks(Action a) { a(); var sw = Stopwatch.StartNew(); for (var i = 0; i < 20; i++) a(); return sw.ElapsedTicks; }

    var tSmall = Ticks(() => index.Find(small, "git"));
    var tLarge = Ticks(() => index.Find(large, "git"));

    ((double)tLarge / tSmall).ShouldBeLessThan(30);   // 10× data, linear ≈ 10×, quadratic ≈ 100×
}
```

### 3. Leak checks

Not run — check before use.
```csharp
[Fact]
public void Closed_overlay_view_model_is_collectable()
{
    var weak = CreateAndClose();
    GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();
    weak.IsAlive.ShouldBeFalse();   // still alive = an event handler or timer still holds it
}

[MethodImpl(MethodImplOptions.NoInlining)]                // keep the strong reference out of this frame
private static WeakReference CreateAndClose()
{
    var vm = new OverlayViewModel(new FakeSensorHub(), TimeProvider.System, new WeakReferenceMessenger());
    vm.Activate();
    vm.Close();
    return new WeakReference(vm);
}
```

This catches the classic tray-app leak: a long-lived service holding an event subscription to a short-lived view model. It can be flaky in Debug builds where the JIT extends lifetimes; run it in Release, or mark it `Perf`.

### 4. Startup time as a tracked metric, not a hard gate

Have the `--smoke-test` mode print `startup_ms=…`, record it in the CI log or an artefact, and look at the trend. Only fail on large regressions (for example 2× the rolling median).

Not run — check before use.
```powershell
# scripts/startup.ps1 — runs the published app's smoke mode 5 times, prints the median
$times = 1..5 | ForEach-Object {
    $out = & .\out\app\MyApp.exe --smoke-test | Select-String 'startup_ms=(\d+)'
    [int]$out.Matches[0].Groups[1].Value
}
$median = ($times | Sort-Object)[2]
"startup_median_ms=$median"
if ($median -gt 2 * [int]$env:STARTUP_BASELINE_MS) { Write-Error "Startup regressed: $median ms"; exit 1 }
```

### 5. Soak tests before release

Run the tray app or overlay for 8–24 hours on your own PC with `dotnet-counters` watching memory, and compare against the last release.

Not run — check before use.
```powershell
dotnet tool install -g dotnet-counters
dotnet-counters monitor -n MyApp --counters System.Runtime
# record to a file for comparison
dotnet-counters collect -n MyApp --format csv -o soak-2026-11-27.csv --refresh-interval 60
```

Look at: working set and GC heap size (should plateau), Gen2 collections (shouldn't climb steadily), handle count (Task Manager > Details > Handles column; a steady climb is a handle leak), thread count.

### 6. Frame-time impact (gaming utilities)

The real question for an overlay is "does the game lose frames?". Measure the game, not your app: capture frame times with PresentMon (or a tool built on it) with your overlay off, then on, same scene, three runs each. Compare average FPS and 1% lows. Keep this as a manual pre-release check; see [[Overlays, FPS Counters and Anti-Cheat Safety]].

## Profiling when a benchmark shows a problem

| Tool | Use for |
|---|---|
| Visual Studio profiler (CPU, .NET allocation) | First stop for most problems |
| `dotnet-trace` + PerfView / Speedscope | CPU sampling and GC events, scriptable |
| `dotnet-counters` | Live GC, heap, thread pool and exception rate |
| `dotnet-gcdump` | Heap snapshot of a running process (leaks) |
| Windows Performance Recorder / Analyzer (WPR/WPA) | Whole-system issues: frame pacing, GPU, disk, other processes |
| PresentMon | Game frame times with/without your overlay |

More on the workflow in [[Profiling CPU and Memory]].

## Other stacks

- **Rust (Tauri backend):** `criterion` for benchmarks (`cargo bench`). Divan is a newer alternative (**unverified** status).
- **TypeScript:** Vitest's `bench` for micro-benchmarks. Use the browser devtools Performance panel (in WebView2 too) for rendering.
- **Roblox:** the MicroProfiler (Ctrl+F6 in Studio/client) and the Script Profiler in the Developer Console; benchmark Luau functions with `os.clock()` loops inside Studio, with many iterations. See [[Performance, Streaming and Mobile]].

Not run — check before use.
```rust
// benches/frame_stats.rs — needs criterion in [dev-dependencies] and [[bench]] harness = false
use criterion::{criterion_group, criterion_main, Criterion};

fn bench_one_percent_low(c: &mut Criterion) {
    let data: Vec<f32> = (0..10_000).map(|i| 6.0 + (i % 100) as f32 / 10.0).collect();
    c.bench_function("one_percent_low", |b| b.iter(|| my_crate::stats::one_percent_low(&data)));
}

criterion_group!(benches, bench_one_percent_low);
criterion_main!(benches);
```

Not run — check before use.
```ts
// search.bench.ts — run with `npx vitest bench`
import { bench, describe } from "vitest";
import { naiveSearch, indexedSearch, buildIndex } from "./search";

const items = Array.from({ length: 10_000 }, (_, i) => `entry-${i}`);
const index = buildIndex(items);

describe("search", () => {
  bench("naive", () => { naiveSearch(items, "entry-99"); });
  bench("indexed", () => { indexedSearch(index, "entry-99"); });
});
```

Not run — check before use.
```lua
-- Roblox Studio command bar or a test script: rough timing, many iterations
local N = 100000
local t0 = os.clock()
for i = 1, N do
	local _ = Economy.priceFor(i % 50)
end
print(("priceFor: %.3f us/op"):format((os.clock() - t0) / N * 1e6))
```

## Performance checks per product type

Microbenchmarks answer "is A faster than B". Most products also need one or two **budget checks** that run often and fail loudly. Pick deterministic measures where you can; where you must use time, compare against a generous budget, not a tight one.

| Product | Budget worth checking | How |
|---|---|---|
| Windows tray / overlay tool | 0 B allocated per poll; idle CPU under ~0.5%; working set flat over 8 h | Allocation test in CI, `dotnet-counters` soak (sections above) |
| Web app | LCP ≤ 2.5 s and CLS ≤ 0.1 on key pages (lab); main JS chunk size | Lighthouse CI and a bundle-size budget ([[End-to-End Web Testing with Playwright]]) |
| Discord bot (Node) | No event-loop stall over ~100 ms during big jobs (role syncs, leaderboard rebuilds), because a blocked loop delays gateway heartbeats and interaction replies (3-second limit to respond or defer) | Heartbeat-probe script (worked example below) |
| Discord bot (Python) | Same idea: no blocking calls inside `async def` handlers | `asyncio` debug mode (`PYTHONASYNCIODEBUG=1`) logs callbacks slower than `loop.slow_callback_duration` (default 0.1 s) |
| Mobile app | Cold start time, scroll jank (frames over 16 ms) | Android Macrobenchmark / Flutter `integration_test` with `traceAction` on a real mid-range device; track, don't gate |
| Unity game | Frame time median and 95th percentile in a fixed scene; GC allocations per frame | Unity Performance Testing package (`com.unity.test-framework.performance`) in play-mode tests |
| Godot game | Frame time and object/node counts after a long wave | `Performance.get_monitor(Performance.TIME_PROCESS)` and `OBJECT_NODE_COUNT` sampled in a GUT/gdUnit4 scene test |
| Roblox game | Server heartbeat stays near 60 Hz with N players; instance count and remote calls per second under budget | MicroProfiler and Developer Console in a multi-client test; unit-test that systems clean up instances (count before/after) |
| CLI tool | Runtime on a large fixture (for example 10,000 files) and peak memory | `hyperfine` locally for comparisons; a CI test with a generous wall-clock budget |

### Unity: a frame-time test with the Performance Testing package

Not run — check before use.
```csharp
// Assets/Tests/PlayMode/WaveSpawnPerformanceTests.cs
// Needs com.unity.test-framework.performance and an asmdef referencing Unity.PerformanceTesting
using System.Collections;
using NUnit.Framework;
using Unity.PerformanceTesting;
using UnityEngine.SceneManagement;
using UnityEngine.TestTools;

public class WaveSpawnPerformanceTests
{
    [UnityTest, Performance]
    public IEnumerator Wave_10_frame_times_are_recorded()
    {
        yield return SceneManager.LoadSceneAsync("PerfArena");
        GameSession.Instance.StartWave(10, seed: 1234);          // deterministic spawn

        yield return Measure.Frames()
            .WarmupCount(30)
            .MeasurementCount(300)
            .Run();
        // Results land in the test report (PerformanceTestResults.json). Compare runs on the
        // same machine; gate only on large regressions, e.g. median > 1.5x the stored baseline.
    }

    [Test, Performance]
    public void Pathfinding_allocates_nothing_per_query()
    {
        var grid = TestGrids.Open(64, 64);
        Measure.Method(() => grid.FindPath((0, 0), (63, 63)))
            .WarmupCount(10)
            .MeasurementCount(50)
            .GC()                                                  // records GC.Alloc count
            .Run();
    }
}
```

Method names (`Measure.Frames`, `Measure.Method`, `.GC()`) are from the package docs as last read (**unverified** for the newest package version; check it in the Package Manager).

### Gating on relative speed in CI

Raw times on shared runners are noise, but **two implementations measured back to back in the same job** are comparable. If a PR replaces an algorithm, benchmark old and new in one run and fail only on a big ratio (for example new / old > 1.3). BenchmarkDotNet's `[Benchmark(Baseline = true)]` prints the ratio column you need; parse the exported JSON or CSV (`--exporters json`) in a small script. Treat it as a guard against accidental 2× regressions, not as a precise measurement.

## Decision guide

| Question | Tool |
|---|---|
| Is version B faster than A? | BenchmarkDotNet with `Baseline` |
| Does this allocate per frame? | `[MemoryDiagnoser]` + allocation-budget test |
| Did a change make it quadratic? | Complexity-ratio test |
| Does the app leak over days? | Soak test + `dotnet-counters`; leak unit tests for view models |
| Is the game losing frames? | PresentMon on/off comparison |
| Where is the time going? | Profiler, not benchmarks |
| Is unlock fast enough but strong enough? | KDF calibration benchmark + minimums test |

### Vitest 5 bench API change (2026-11)

Vitest **5** (5.1.2 is what `npm i -D vitest` installed on 2026-11-28) rewrote the bench API: per third-party summaries of the 5.0 release, `bench` is no longer a top-level import; you get it from the test context inside a normal `test()` in a benchmark file. The `*.bench.ts` example above is the Vitest 4 form. Check the official migration guide (https://main.vitest.dev/guide/migration) before porting; the exact new shape is **unverified** here. See [[Testing TypeScript, Python and Rust Code]] for the other Vitest 5 changes.

### CsCheck `Faster` as a speed oracle

CsCheck 5.0.1 (checked 2026-11-28 against its XML docs) includes `Check.Faster(...)`, which runs two implementations on generated input and reports whether the new one is faster with statistical confidence. It's handy inside a `[Fact]` for "the span version must not be slower than the LINQ version", but it still measures time, so keep such tests under a `Perf` trait and out of the default CI run ([[Property-Based Testing and Fuzzing]]).

## Worked example

**Target: the foreground-app poll in an example focus-timer tray tool.** During a focus session, every 500 ms the tool takes a process snapshot, finds the foreground process and looks up whether it is on the "distracting apps" list. It runs all day, every day, often while the user is also gaming or on calls — so allocations per tick become GC work, and a slow snapshot shows up as CPU in Task Manager, which users screenshot in reviews.

**Step 1 — split the tick into measurable parts:** (a) the OS snapshot (`IProcessSource.Snapshot()`), (b) the rule lookup by exe name, (c) the "did anything change?" comparison. Only (b) and (c) are your code; (a) you can only call less often.

**Step 2 — benchmark the lookup choices** with realistic sizes (most users have 5–40 rules; a snapshot has 150–400 processes).

Not run — check before use.
```csharp
using BenchmarkDotNet.Attributes;

[MemoryDiagnoser]
public class RuleLookupBenchmarks
{
    private AppRule[] _list = [];
    private Dictionary<string, AppRule> _dict = new(StringComparer.OrdinalIgnoreCase);
    private Dictionary<string, AppRule>.AlternateLookup<ReadOnlySpan<char>> _spanLookup;
    private string _foregroundPath = @"C:\Program Files\Mozilla Firefox\firefox.exe";

    [Params(5, 40)] public int Rules;

    [GlobalSetup]
    public void Setup()
    {
        _list = Enumerable.Range(0, Rules).Select(i => new AppRule($"app{i}.exe", 40)).Append(new("firefox.exe", 50)).ToArray();
        _dict = _list.ToDictionary(p => p.Exe, StringComparer.OrdinalIgnoreCase);
        _spanLookup = _dict.GetAlternateLookup<ReadOnlySpan<char>>();
    }

    [Benchmark(Baseline = true)]
    public AppRule? Linq_over_list() =>
        _list.FirstOrDefault(p => string.Equals(p.Exe, Path.GetFileName(_foregroundPath), StringComparison.OrdinalIgnoreCase));

    [Benchmark]
    public AppRule? Dictionary_with_GetFileName() =>
        _dict.GetValueOrDefault(Path.GetFileName(_foregroundPath));          // allocates the file-name string

    [Benchmark]
    public AppRule? Span_alternate_lookup() =>
        _spanLookup.TryGetValue(Path.GetFileName(_foregroundPath.AsSpan()), out var p) ? p : null;   // no string allocated
}
```

`Dictionary.GetAlternateLookup<ReadOnlySpan<char>>()` needs .NET 9+ and a comparer that supports span lookups (`StringComparer.OrdinalIgnoreCase` should — **unverified**; the benchmark will throw at setup if not).

What to expect (shape, not numbers — run it yourself): the LINQ version allocates a closure and the file-name string per call; the dictionary version allocates only the file-name string; the span version should show **0 B** in the Allocated column. At 2 ticks a second that's tiny either way, which is the honest conclusion for many micro-optimisations: pick the span version only if it's no harder to read.

**Step 3 — lock the important result with an allocation test** (deterministic, CI-safe):

Not run — check before use.
```csharp
[Fact, Trait("Category", "Perf")]
public void Poll_tick_does_not_allocate_when_nothing_changed()
{
    var procs = new FakeProcessSource();
    procs.Processes.Add(new("firefox.exe", 4242, @"C:\Program Files\Mozilla Firefox\firefox.exe", IsForeground: true));
    var watcher = new ForegroundWatcher(procs, new FakeProfileApplier(), ProfileSet.With("firefox.exe", "Distracting"));
    watcher.Poll();                                             // first tick: applies the rule (allocates)
    watcher.Poll();                                             // warm second path

    var before = GC.GetAllocatedBytesForCurrentThread();
    for (var i = 0; i < 1_000; i++) watcher.Poll();
    var allocated = GC.GetAllocatedBytesForCurrentThread() - before;

    Assert.True(allocated < 1_000, $"Allocated {allocated} bytes over 1,000 unchanged ticks");
}
```

The fake snapshot returns a new `List` each call (`ToList()`), so a strict `0` would test the fake, not your code; either make the fake reuse a list for this test or use a small budget as here and say why.

**Step 4 — the OS snapshot cost.** `Process.GetProcesses()` allocates a `Process` object per process and is the real cost. Measure it once in a benchmark on your PC, then decide on the design: switch to a foreground-window hook (`SetWinEventHook` with `EVENT_SYSTEM_FOREGROUND`) so you only look up the process when focus changes, and keep the poll as a slow fallback (every 5 s). That design change beats any micro-optimisation.

**Step 5 — prove it on the real thing:** an 8-hour soak with `dotnet-counters collect --refresh-interval 60` during a normal working day, comparing GC heap size and Gen0 count per hour between the old poll and the hook version; and, because users also game with tray tools running, a PresentMon on/off run in one game to show zero frame-time impact. Record both in the release notes for the build ([[Beta Testing and Manual QA]]).

### Second worked example: keeping a Discord bot responsive during a big job (ran 2026-12-01)

**Target:** a Node.js Discord bot that recalculates levels for every member of a large server (here 1,000,000 synthetic members). A synchronous loop blocks the event loop; while it's blocked, gateway heartbeats are late and interaction replies miss Discord's 3-second window. The fix is to process in chunks and yield between them. The check is a heartbeat probe: a 10 ms `setInterval` whose longest gap between ticks is the worst stall.

Ran on 2026-12-01 with Node 26.13.1 on Windows, three runs each: the blocking version stalled the loop for **613, 615 and 675 ms**; the chunked version's worst stall was **29, 29 and 21 ms**, under the 100 ms budget, so the script printed `OK` each time.

```js
// scripts/loop-lag.mjs — does a big job starve the bot's event loop? Run: node scripts/loop-lag.mjs
import { setImmediate as yieldToLoop, setTimeout as sleep } from "node:timers/promises";

const members = Array.from({ length: 1_000_000 }, (_, i) => ({ id: String(i), xp: (i * 7919) % 100_000 }));
const levelFor = (xp) => Math.floor(Math.sqrt(xp / 100));

function recalcBlocking(list) {                       // one synchronous pass
  const out = new Map();
  for (let k = 0; k < 5; k++) for (const m of list) out.set(m.id, levelFor(m.xp + k));
  return out;
}

async function recalcChunked(list, chunk = 5_000) {   // yields every 5,000 members
  const out = new Map();
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < list.length; i += chunk) {
      for (let j = i; j < Math.min(i + chunk, list.length); j++) out.set(list[j].id, levelFor(list[j].xp + k));
      await yieldToLoop();
    }
  }
  return out;
}

// A 10 ms heartbeat timer, like a gateway heartbeat: the longest gap between ticks is the worst stall.
async function measure(name, job) {
  let last = performance.now(), maxGap = 0;
  const probe = setInterval(() => {
    const t = performance.now();
    maxGap = Math.max(maxGap, t - last);
    last = t;
  }, 10);
  await sleep(30);
  maxGap = 0; last = performance.now();
  const t0 = performance.now();
  await job();
  const took = performance.now() - t0;
  await sleep(30);                                     // let the probe tick once after the job
  clearInterval(probe);
  return { name, tookMs: Math.round(took), maxStallMs: Math.round(maxGap) };
}

const BUDGET_MS = 100;
const results = [
  await measure("blocking", async () => recalcBlocking(members)),
  await measure("chunked", () => recalcChunked(members)),
];
console.table(results);
const chunked = results.find(r => r.name === "chunked");
if (chunked.maxStallMs > BUDGET_MS) { console.error(`FAIL: chunked max stall ${chunked.maxStallMs} ms > ${BUDGET_MS} ms`); process.exit(1); }
console.log(`OK: chunked max stall ${chunked.maxStallMs} ms <= ${BUDGET_MS} ms`);
```

**Two lessons from running it:**

1. **`perf_hooks.monitorEventLoopDelay` under-reported the stall in this setup.** A first version used it and reported a maximum of 15–24 ms for the same ~600 ms synchronous block, both inside Vitest and in plain Node. A standalone check where the block ran inside a timer callback did report ~215 ms, so the histogram works in some shapes and not others. The cause wasn't investigated; the lesson is to verify a measuring tool against a known stall before trusting it. The heartbeat probe is simple enough to reason about.
2. **Chunking was also faster overall** in these runs (≈360–400 ms vs ≈610–675 ms), most likely because the chunked loop uses index access instead of `for...of` over a million objects. Don't generalise that; measure your own code.

For production, the same probe can run continuously and export the worst stall per minute as a metric (Prometheus gauge or log line), so a slow command shows up on the dashboard before users complain ([[Discord Bot Architecture and Scaling]]). Heavy work that can't be chunked belongs in a worker thread or a separate job process.

## Pitfalls

- **Debug builds or a debugger attached.** Numbers are meaningless. Fix: `-c Release`, run from a terminal.
- **Benchmarking on a busy machine.** Fix: close games, browsers, RGB software; plug in.
- **Dead-code elimination.** The JIT removes work whose result is unused. Fix: return the result from the benchmark method.
- **Microbenchmark wins that don't matter.** Saving 20 ns in code that runs once per click. Fix: benchmark hot paths only.
- **Timing asserts in CI.** Flaky. Fix: allocations, ratios, trends.
- **Comparing runs from different days/machines.** Fix: run baseline and candidate back to back.
- **Calibrating KDF on your fast dev PC.** Users on old laptops wait seconds. Fix: slowest supported PC.

- **Trusting a measurement tool you haven't calibrated.** `monitorEventLoopDelay` missed a 600 ms stall in the run above. Fix: test the tool against a known, deliberate stall first.
- **Gating on game frame times measured on CI VMs.** No GPU, different CPU. Fix: record frame times on target hardware; gate only on allocation counts and large ratios.
- **Benchmarking the dev build of a web app.** Dev servers skip minification and add overlays. Fix: production build only.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| A `Stopwatch` loop with no warm-up, run once, reported as a result | BenchmarkDotNet (or `hyperfine`, `criterion`, Vitest bench) with warm-up and statistics |
| Claiming "X% faster" from one run on a laptop on battery | Several runs, same machine, plugged in, report median and spread |
| Optimising code that isn't on the hot path | Profile first; benchmark what the profiler points at |
| Writing a CI test with a tight time limit (`< 50 ms`) | Deterministic measures (allocations, operation counts) or generous budgets |
| Removing work the benchmark depends on (result unused, JIT eliminates it) | Return or consume the result |

## Checklist

- [ ] Hot paths have BenchmarkDotNet benchmarks with `[MemoryDiagnoser]`
- [ ] Per-frame/polling code has a zero-allocation test
- [ ] View models and services that subscribe to events have a leak test
- [ ] KDF parameters calibrated on the slowest PC; minimums asserted by a test
- [ ] Startup median tracked per release
- [ ] 8–24 h soak test before releasing tray/overlay apps
- [ ] Overlay frame-time comparison done for releases that touch rendering

- [ ] Each product has one or two budget checks from the per-product table, recorded with numbers in the QA log
- [ ] Measuring tools checked against a known deliberate slowdown before their numbers are trusted

### What great looks like

- Every performance claim in a PR has before/after numbers from the same machine, with the command used.
- CI fails on deterministic regressions (allocations, complexity, leaks, bundle size, event-loop stall budget) and never on raw nanoseconds.
- Long-running apps and bots have a soak run before each release with counters saved for comparison.

## Quick reference

| Command | Purpose |
|---|---|
| `dotnet run -c Release --project bench/X -- --filter "*Name*"` | Run selected benchmarks |
| `-- --job short` | Quick, less accurate run |
| `-- --memory` | Force memory diagnoser (**unverified** flag) |
| `dotnet-counters monitor -n App` | Live runtime counters |
| `dotnet-trace collect -n App` | CPU/GC trace |
| `dotnet-gcdump collect -n App` | Heap snapshot |
| `cargo bench` | Rust criterion benchmarks |
| `npx vitest bench` | Vitest benchmarks |

## FAQ

**Can I fail CI when a benchmark gets slower?** Not on raw times from shared runners — they're too noisy. Fail on allocations, complexity ratios and leak tests; track timings as a trend and compare benchmarks locally, back to back.

**Why does my benchmark say 0 ns?** The JIT removed work whose result wasn't used. Return the result from the benchmark method.

**Should benchmarks live in the test project?** No. Put them in `bench/X.Benchmarks` with `IsTestProject=false` so `dotnet test` never runs them.

**How do I measure whether my overlay costs frames?** Measure the game, not your app: PresentMon with the overlay off and on, same scene, three runs each, compare average FPS and 1% lows ([[Overlays, FPS Counters and Anti-Cheat Safety]]).

**What unlock time should an app with a passphrase-derived key target?** Roughly 300–700 ms on the slowest supported PC, with a unit test that guards the production KDF minimums.

**Is a `Stopwatch` loop ever fine?** For rough complexity-ratio tests with generous limits, yes. For "is A faster than B", use BenchmarkDotNet.

**How long should a soak test run?** 8–24 hours for tray and overlay apps, with counters recorded to CSV so you can compare releases.

**Did Vitest's bench API change?** Yes, in Vitest 5 (see the section above); the `bench` import form is Vitest 4.

**Where do whole-request backend numbers come from?** Load tests, not microbenchmarks ([[Load and Soak Testing for Backends]]).

**How do I check a Discord bot isn't blocking its event loop?** Run the big job next to a 10 ms `setInterval` probe and record the longest gap (worked example, ran 2026-12-01). Keep the worst stall under ~100 ms; chunk with `setImmediate` or move work to a worker thread.

**How do I performance-test a Unity game in CI?** Use the Performance Testing package to record frame times and GC allocations in play-mode tests; gate on allocations and large ratios against a baseline from the same machine, not on absolute milliseconds.

**What's the Python equivalent of BenchmarkDotNet?** `pytest-benchmark` for micro-benchmarks inside pytest, or `pyperf` for careful standalone runs (**unverified** current versions).

## Unverified / changes fast

- Whether BenchmarkDotNet has a release newer than 0.15.8; runtime moniker names; `--memory` flag.
- The exact low-level hook timeout behaviour.
- ResultsComparer location, Divan and k6 status.
- Vitest 5 bench API shape (from third-party summaries); `Dictionary.GetAlternateLookup` support for `StringComparer.OrdinalIgnoreCase`.

- BenchmarkDotNet: 0.15.8 is still the newest stable on NuGet on 2026-12-01; 0.16.0 previews (0.16.0-preview.2) exist and may change APIs.
- Unity Performance Testing package API names; `asyncio` `slow_callback_duration` default; pytest-benchmark/pyperf versions.
- Why `monitorEventLoopDelay` under-reported in the 2026-12-01 run (Node 26.13.1, Windows).

## Real-world references

- [[Performance Budgets and Measurement Recipes]] — budgets (startup, memory, frame time) to measure against.
- [[Numbers Every Developer Should Know]] — sanity-check orders of magnitude before optimising.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — overlays and monitors that publish their own performance work.
- [[Template - WPF Tray Utility]] — where a `bench/` project and Perf-trait tests slot into the tray app.
- BenchmarkDotNet docs — https://benchmarkdotnet.org/articles/overview.html
- PresentMon — https://github.com/GameTechDev/PresentMon
- `dotnet-counters` — https://learn.microsoft.com/dotnet/core/diagnostics/dotnet-counters

## Sources

- https://www.nuget.org/packages/BenchmarkDotNet — 0.15.8
- https://benchmarkdotnet.org/changelog/v0.15.0.html — .NET 10 support
- https://benchmarkdotnet.org/changelog/v0.15.3.html
- https://benchmarkdotnet.org/changelog/v0.15.7.html — analyzers, 12 Nov 2025
- https://benchmarkdotnet.org/changelog/v0.15.8.html
- https://learn.microsoft.com/dotnet/core/diagnostics/dotnet-counters — counters tool (from memory, not re-fetched 2026-11)

- Discord event-loop example — run locally with Node 26.13.1 on Windows, three runs, 2026-12-01
- https://api.nuget.org/v3-flatcontainer/benchmarkdotnet/index.json — 0.15.8 newest stable, 0.16.0-preview.2 newest preview (checked 2026-12-01)
- https://docs.unity3d.com/Packages/com.unity.test-framework.performance@latest — Performance Testing package (from memory, not re-fetched 2026-12-01)
- https://docs.python.org/3/library/asyncio-dev.html — debug mode and slow callback logging (from memory, not re-fetched 2026-12-01)
- https://discord.com/developers/docs/interactions/receiving-and-responding — 3-second initial response window (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Profiling CPU and Memory]] · [[Performance and App Size]]
- [[Performance Tweaks - Real vs Placebo]] · [[Overlays, FPS Counters and Anti-Cheat Safety]]
- [[Property-Based Testing and Fuzzing]] · [[Crypto Libraries - Don't Roll Your Own]]
- [[Performance and Profiling in Engines]] · [[Performance, Streaming and Mobile]]

- [[Discord Bot Architecture and Scaling]] · [[Performance Budgets and Measurement Recipes]] · [[Numbers Every Developer Should Know]] · [[Template - Unity 6 Project]]
