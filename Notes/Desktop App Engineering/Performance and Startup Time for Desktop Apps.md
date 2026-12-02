---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [desktop, performance, startup, readytorun, native-aot, memory, tauri, electron, responsiveness]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "How to make a .NET 10 WPF or WinUI 3 desktop app start fast and stay small: cold vs warm vs hot start, a startup timeline with EventSource markers, how to compare ReadyToRun, Native AOT and trimming on your own build, lazy loading and deferred work, splash rules, launch-at-logon behaviour, memory budgets for tray apps, and a CI startup regression gate."
use-when: ["the app feels slow to open or to show its tray icon", "deciding between ReadyToRun, Native AOT and trimming for a WPF or WinUI 3 app", "setting memory and startup budgets for a tray utility", "adding a startup-time regression check to CI", "measuring startup with dotnet-trace, PerfView or WPR"]
stack: [csharp, dotnet, wpf, winui3, readytorun, native-aot, etw, perfview, dotnet-counters]
level: intermediate
---

# Performance and Startup Time for Desktop Apps

> [!summary] TL;DR
> - **Measure three things** on every release: cold start to tray icon or first frame, warm start, and idle private working set after 10 minutes hidden. Log them at EventId 1000 and gate CI on the median of 5 runs.
> - **WPF:** self-contained + **ReadyToRun** is the default. Trimming and Native AOT are not supported for WPF. **WinUI 3:** Native AOT has been supported since Windows App SDK 1.6 (with CsWinRT's source generator), so measure it against R2R. **Helpers and CLIs:** Native AOT.
> - **Biggest wins are usually in your code, not the publish flags:** don't build every service and window at start, don't do disk or network I/O before the first frame, don't scan assemblies, use source-generated JSON and regex, and load WebView2 only when needed.
> - **Tray apps launched at logon:** show the tray icon first, defer everything else by a few seconds, and don't fight Windows' own start-up delay.
> - **Memory:** a WPF tray app idle in the tray should sit in the tens of MB. Free the main window on close instead of hiding it, and don't call `EmptyWorkingSet` to make Task Manager look good.

## Use this note when
- Users say the app is slow to open, or the tray icon appears late after logon.
- You are choosing publish options and want numbers from your own app, not blog claims.
- You want a CI check that fails when start-up gets slower.
- Wrong note?
  - Tool-by-tool profiling (dotnet-counters, dotnet-trace, PerfView, WPR/WPA, GC settings, allocation-free patterns) is in [[Profiling CPU and Memory]].
  - Mobile and web start-up is in [[Performance and App Size]].
  - BenchmarkDotNet micro-benchmarks are in [[Benchmarks and Performance Tests]].
  - Size and RAM comparisons between stacks are in [[Windows Desktop Stack Picks]].

## Kinds of start

| Kind | What's true | What dominates | How to reproduce |
|---|---|---|---|
| **Cold** | First launch after a reboot. Files are not in the OS file cache | Disk reads of the runtime and your DLLs, antivirus scanning each file, JIT | Reboot, wait for the desktop to settle (2 min), launch. Or clear the standby list with RAMMap (Sysinternals) on a test machine |
| **Warm** | Launched before since boot. Files are cached | JIT, DI construction, XAML parsing, your own init | Close and relaunch |
| **Hot** | Already running in the tray. User double-clicks the shortcut | Single-instance hand-off and window activation | Launch twice. See [[Tray Startup Single Instance and Hotkeys]] |
| **Logon** | Started by the Run key or a startup task during sign-in | Contention with every other start-up app, Windows' start-up delay | Sign out and in, check the log timestamps |

Users feel cold and logon starts most. Developers measure warm starts by accident, because they launch from Visual Studio over and over.

## Start-up phases and what slows each

| Phase | Typical culprits | Fix |
|---|---|---|
| Process create and host start | Self-contained folder with hundreds of files, antivirus scanning them | R2R composite or fewer assemblies. Sign everything ([[Antivirus False Positives]]) |
| Assembly load | Many small assemblies, big dependencies loaded for one feature | Move rarely used features into separate assemblies that load only when used |
| JIT | Lots of code run once at start | ReadyToRun, Native AOT (where supported), `ProfileOptimization` multicore JIT for framework-dependent builds |
| DI container build | Assembly scanning, `AddAll…FromAssembly`, eager singletons | Explicit registrations. `Lazy<T>` or factories for heavy services |
| Settings and data load | Synchronous JSON read, migrations, SQLite open | Read only what the first frame needs. Source-generated `JsonSerializerContext` |
| XAML parse and first layout | Huge merged resource dictionaries, all pages created up front, complex templates | Load pages on navigation. Split theme dictionaries. Virtualise lists |
| First render | Large images decoded at full size, WebView2 init, custom fonts | `DecodePixelWidth`, lazy WebView2, preloaded fonts only where needed |
| After first frame | Update check, licence refresh, telemetry, hotkey registration | Run after `ContentRendered` at background priority, with a small delay |

## Measure: a start-up timeline

Two clocks matter: process start (from the OS) and your markers. `Process.GetCurrentProcess().StartTime` gives the OS's process creation time, so you can include the host and runtime start-up that happen before `Main`.

Not run — check before use.
```csharp
// Diagnostics/StartupTimeline.cs: EventSource markers (visible in PerfView/WPA/dotnet-trace) + a log line.
using System.Diagnostics;
using System.Diagnostics.Tracing;
using Microsoft.Extensions.Logging;

namespace MyUtility.Diagnostics;

[EventSource(Name = "MyUtility-Startup")]
public sealed class StartupEvents : EventSource
{
    public static readonly StartupEvents Log = new();
    [Event(1)] public void Mark(string phase, long msSinceProcessStart) => WriteEvent(1, phase, msSinceProcessStart);
}

public static class StartupTimeline
{
    private static readonly DateTime ProcessStartUtc = Process.GetCurrentProcess().StartTime.ToUniversalTime();
    private static readonly List<(string Phase, long Ms)> Marks = new(16);

    public static long Mark(string phase)
    {
        var ms = (long)(DateTime.UtcNow - ProcessStartUtc).TotalMilliseconds;
        lock (Marks) Marks.Add((phase, ms));
        StartupEvents.Log.Mark(phase, ms);
        return ms;
    }

    public static void Report(ILogger log)
    {
        lock (Marks)
            log.LogInformation("Startup timeline {Timeline}", string.Join(" | ", Marks.Select(m => $"{m.Phase}={m.Ms}")));
    }
}
```

Mark these phases: `main`, `host-built`, `settings-loaded`, `tray-visible`, `window-rendered` (WPF `ContentRendered`, WinUI 3 first `Loaded` of the root plus one dispatcher tick), and `deferred-done`.

Not run — check before use.
```powershell
# Capture a start-up trace with the app's own markers (dotnet-trace 9+/10 syntax; check --help)
dotnet-trace collect --providers Microsoft-Windows-DotNETRuntime:0x1F000080018:5,MyUtility-Startup -- .\publish\MyUtility.exe --exit-after-startup

# Whole-system view (disk, antivirus, other start-up apps): elevated
wpr -start GeneralProfile -start CPU -start DiskIO -filemode
.\publish\MyUtility.exe --exit-after-startup
wpr -stop startup.etl "MyUtility cold start"
```
- Open `.nettrace` in PerfView or Visual Studio, and `.etl` in WPA. In WPA, look at **Disk Usage** and **CPU Usage (Sampled)** filtered to your process and to `MsMpEng.exe` (Defender scanning your files).
- The runtime keyword mask above is an example (loader + JIT + GC). **Unverified**: check the keyword values in the runtime events docs before relying on them.

### An `--exit-after-startup` switch
Add a hidden command-line switch that runs the normal start-up, waits for `window-rendered` (or `tray-visible` for tray-only apps), logs the timeline, then exits with code 0. CI and the benchmark script below use it. It also doubles as a smoke test ([[Desktop Testing Crash Reporting and CI]]).

## Publish options compared (measure on your own app)

| Option | WPF | WinUI 3 | Avalonia 12 | Effect on start-up | Effect on size | Risk |
|---|---|---|---|---|---|---|
| Framework-dependent | Yes | Yes (needs Windows App Runtime too, unless self-contained) | Yes | Shared runtime may already be in cache, which helps cold start | Smallest | User must have the .NET 10 Desktop Runtime |
| Self-contained | Yes | Yes (`WindowsAppSDKSelfContained`) | Yes | Neutral to slightly slower cold start (more files) | +60–100 MB folder (**unverified** range) | None |
| **ReadyToRun** | **Yes** | Yes | Yes | Less JIT at start-up. Often the single biggest flag win for XAML apps | Larger DLLs (R2R code plus IL) | Low. Tiered JIT still optimises hot code later |
| Composite R2R (`PublishReadyToRunComposite`) | Possible with self-contained (**unverified** for WPF) | **Unverified** | **Unverified** | Can help further by compiling framework and app together | Larger | Measure, then decide |
| Trimming (`PublishTrimmed`) | **Not supported** | Possible but fragile | Supported with care | Smaller load, small start-up gain | Much smaller | Runtime crashes from removed reflection targets |
| **Native AOT** (`PublishAot`) | **Not supported** | **Supported since Windows App SDK 1.6** with CsWinRT 2.1.1+ and the matching Windows SDK projection | Supported | No JIT at all. Fastest start-up | Smaller than self-contained | Reflection, `{Binding}` and some libraries break. Every page must be tested |
| Single-file | Works with care | Not recommended | Works | Slight extra cost if native libraries extract | Same | Antivirus flags single-file extractors more often |

How to compare fairly:
1. Publish each variant to its own folder (`out/r2r`, `out/aot`, …) from the same commit.
2. For each, run the benchmark script below with 10 warm runs, and 5 cold runs after reboots (or after clearing the standby list on a test VM).
3. Record the **median** and the **worst** run, plus folder size and installer size.
4. Keep the variant only if it wins on cold start by more than run-to-run noise (often 5–10%).

Not run — check before use.
```xml
<!-- MyUtility.App.csproj: R2R for Release; AOT switch for the WinUI 3 or helper projects only -->
<PropertyGroup Condition="'$(Configuration)' == 'Release'">
  <SelfContained>true</SelfContained>
  <PublishReadyToRun>true</PublishReadyToRun>
  <TieredPGO>true</TieredPGO>                      <!-- default on; listed so nobody turns it off -->
  <InvariantGlobalization>false</InvariantGlobalization> <!-- true saves ICU load, but breaks culture formatting -->
  <UseSystemResourceKeys>false</UseSystemResourceKeys>
</PropertyGroup>

<!-- Helper.csproj (no UI): Native AOT -->
<PropertyGroup>
  <PublishAot>true</PublishAot>
  <OptimizationPreference>Speed</OptimizationPreference>
  <StripSymbols>true</StripSymbols>
</PropertyGroup>
```

Not run — check before use.
```powershell
# tools/Measure-Startup.ps1: median of N warm launches using the app's own timeline marker.
param(
    [string]$Exe = ".\publish\MyUtility.exe",
    [int]$Runs = 10,
    [int]$BudgetMs = 900
)
$times = @()
for ($i = 0; $i -lt $Runs; $i++) {
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $p = Start-Process -FilePath $Exe -ArgumentList "--exit-after-startup","--no-telemetry","--portable-temp" -PassThru -Wait
    $sw.Stop()
    if ($p.ExitCode -ne 0) { throw "Run $i failed with exit code $($p.ExitCode)" }
    $times += $sw.ElapsedMilliseconds
    Start-Sleep -Milliseconds 500
}
$sorted = $times | Sort-Object
$median = $sorted[[int][Math]::Floor($Runs / 2)]
"Runs: $($sorted -join ', ') ms"
"Median: $median ms (budget $BudgetMs ms)"
if ($median -gt $BudgetMs) { Write-Error "Startup regression: median $median ms > $BudgetMs ms"; exit 1 }
```
- This measures wall-clock time including process exit. For the precise first-frame number, parse the `Startup timeline` log line instead.
- GitHub-hosted runners are noisy. Use a generous budget (2× your local median) in CI, and track the trend in a CSV artefact rather than failing on small changes.

## Make start-up cheap

### Order of work in `Main`/`App`
1. Single-instance check (exit early if another instance owns the mutex).
2. Bootstrap logger and the timeline `main` mark.
3. Build the host with **explicit** registrations only. Heavy services behind `Lazy<T>` or factories.
4. Load only the settings the first frame needs (theme, start minimised, language).
5. Show the tray icon (tray apps) or the main window.
6. After first render, schedule deferred work at background priority.

Not run — check before use.
```csharp
// App.xaml.cs (WPF): defer non-critical work until after the first frame.
using System.Windows;
using System.Windows.Threading;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

public partial class App : Application
{
    private readonly IServiceProvider _services;
    public App(IServiceProvider services) { _services = services; InitializeComponent(); }

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);
        var settings = _services.GetRequiredService<IStartupSettings>();   // tiny, sync, cached file
        _services.GetRequiredService<ITrayIcon>().Show();
        StartupTimeline.Mark("tray-visible");

        if (!settings.StartMinimised)
        {
            var window = _services.GetRequiredService<MainWindow>();
            window.ContentRendered += OnFirstFrame;
            window.Show();
        }
        else
        {
            Dispatcher.BeginInvoke(DispatcherPriority.ApplicationIdle, () => OnFirstFrame(null, EventArgs.Empty));
        }
    }

    private async void OnFirstFrame(object? sender, EventArgs e)
    {
        if (sender is Window w) w.ContentRendered -= OnFirstFrame;
        StartupTimeline.Mark("window-rendered");

        // Give the user's first click priority. Logon starts get a longer delay.
        await Task.Delay(Environment.GetCommandLineArgs().Contains("--autostart") ? 8000 : 1500);

        var deferred = _services.GetServices<IDeferredStartupTask>();       // update check, licence refresh, hotkeys
        foreach (var task in deferred)
        {
            try { await task.RunAsync(CancellationToken.None); }
            catch (Exception ex) { _services.GetRequiredService<ILogger<App>>().LogWarning(ex, "Deferred task {Task} failed", task.GetType().Name); }
        }
        StartupTimeline.Mark("deferred-done");
        StartupTimeline.Report(_services.GetRequiredService<ILogger<App>>());
    }
}

public interface IDeferredStartupTask { Task RunAsync(CancellationToken ct); }
```
- Register hotkeys early only if the app is useless without them (a hotkey-driven audio switcher). Otherwise defer them too.
- `Lazy<T>` registration: `services.AddSingleton(sp => new Lazy<ISearchIndex>(() => sp.GetRequiredService<SearchIndex>()))`.

### Multicore JIT for framework-dependent builds

Not run — check before use.
```csharp
// First lines of Main. Records which methods are JIT-compiled and pre-compiles them on later starts.
// Mostly useful when you can't use ReadyToRun (framework-dependent, plugins). Measure it.
System.Runtime.ProfileOptimization.SetProfileRoot(paths.CacheDir);
System.Runtime.ProfileOptimization.StartProfile("startup.jitprofile");
```

### Splash screens
- **Tray-only app:** no splash. The tray icon is the "I'm here" signal.
- **Window app that opens in under about 1 s cold:** no splash. A splash makes it feel slower.
- **App that genuinely needs 2+ seconds** (opening a big database, unlocking an encrypted file with Argon2id): show the main window shell at once with a skeleton or progress state. WPF's built-in `SplashScreen` class (an image with Build Action `SplashScreen`) appears very early, before most of your code runs, which makes it the cheapest option if you must have one.
- WinUI 3 has no built-in splash for unpackaged apps. Show a lightweight first window and swap its content.

### Launch at logon
- Windows deliberately delays Run-key and Startup-folder apps after sign-in (the exact delay behaviour is **unverified** and has changed between builds). Don't add your own long sleeps before the tray icon. Do add a delay before heavy deferred work (`--autostart` above).
- Packaged apps use a `StartupTask` extension, which the user can turn off in Settings > Apps > Startup. Respect it ([[Tray Startup Single Instance and Hotkeys]]).
- Task Manager's Startup tab shows a "Startup impact" rating. It is based on CPU and disk use during start-up, so deferring work also improves that label (**unverified** exact thresholds).

## Memory budgets for tray apps

Budgets per component (targets, set your own and track them per release):

| Component | Budget (private working set) | Notes |
|---|---|---|
| .NET runtime + WPF loaded, tray only | ~25–45 MB | WinForms `NotifyIcon` or H.NotifyIcon, no window created yet (**unverified** range) |
| Main window open (WPF-UI, a few pages) | +30–80 MB | Drops back when the window is closed and collected |
| WebView2 page | +100 MB or more, in child processes | Count `msedgewebview2.exe` children. Load only on demand |
| Native AOT helper | 5–20 MB | Elevated helper, game watcher |
| Image caches | Cap explicitly | `BitmapImage` with `DecodePixelWidth` |

Rules:
- **Close, don't hide.** When the user closes the main window of a tray app, let it close and be collected, and create a new one next time. Hidden WPF windows keep their whole visual tree, bindings and images in memory. Exception: windows that must reopen instantly (a quick-switch popup). Keep those small.
- **Stop work while hidden:** animations, `DispatcherTimer`s and live bindings ([[Profiling CPU and Memory]]).
- **GC:** Workstation GC (default). `<ConserveMemory>` (0–9) trades CPU for a smaller heap in long-running tray apps. Measure before keeping it.
- **Don't call `EmptyWorkingSet` or `SetProcessWorkingSetSize(-1, -1)`** to make Task Manager show a small number. It pages your memory out, then the next click pages it back in from disk, which feels like lag. Windows already trims idle processes under memory pressure.
- **Watch handles and GDI objects** too. Tray icon swaps leak GDI handles if the old `Icon` isn't disposed.

Not run — check before use.
```csharp
// Tray app: recreate the main window instead of keeping it hidden.
public sealed class MainWindowHost(IServiceProvider services)
{
    private MainWindow? _window;

    public void ShowOrActivate()
    {
        if (_window is null)
        {
            _window = services.GetRequiredService<MainWindow>();      // registered as Transient
            _window.Closed += (_, _) =>
            {
                (_window?.DataContext as IDisposable)?.Dispose();       // unhook events, stop timers
                _window = null;
            };
            _window.Show();
        }
        WindowActivation.BringToFront(_window);                        // see Window Management note
    }
}
```

## Budgets by stack (starting targets)

These are example budgets for a mid-range laptop (4–8 cores, SSD, Windows 11), warm start, Release build. They are targets to measure against, not Microsoft or vendor figures.

| Stack | First frame (warm) | First frame (cold) | Idle private memory (window closed / tray) | Installer size |
|---|---|---|---|---|
| WPF / WPF-UI, R2R self-contained | ≤ 700 ms | ≤ 1.5 s | 30–60 MB | 60–90 MB |
| WinUI 3, Native AOT, self-contained Windows App SDK | ≤ 600 ms | ≤ 1.5 s | 40–80 MB | 40–80 MB |
| Avalonia 12, Native AOT | ≤ 500 ms | ≤ 1.2 s | 30–60 MB | 25–50 MB |
| Tauri 2 (WebView2) | ≤ 600 ms | ≤ 1.5 s | 30–80 MB plus WebView2 processes | 3–15 MB |
| Electron | ≤ 1.0 s | ≤ 2.5 s | 120–250 MB across processes | 80–150 MB |

Count all processes for web stacks: `msedgewebview2.exe` children for Tauri and WebView2 apps, renderer/GPU/utility processes for Electron. A comparison of one main process against another is meaningless.

## Runtime responsiveness (after start-up)

Start-up is one moment; responsiveness is every click. The bar: input acknowledged within 100 ms, animations at the display refresh rate without dropped frames, and no UI-thread stall longer than 250 ms. Polish guidance on how this feels is in [[What Makes a UI Feel Sleek - Patterns and Recipes]] and [[Sleek Desktop App UI References]].

| Problem | WPF | WinUI 3 | Avalonia | Web stacks (Tauri/Electron) |
|---|---|---|---|---|
| Long lists | `VirtualizingPanel.IsVirtualizing="True"`, `VirtualizationMode="Recycling"`, no `ScrollViewer.CanContentScroll="False"` | `ListView`/`ItemsView` (virtualised by default), `x:Load` for rarely shown parts | `ItemsRepeater` or virtualising `ListBox` | Windowed lists (TanStack Virtual, react-window) |
| Binding cost | Avoid `RelativeSource FindAncestor` in item templates; freeze brushes (`Freeze()`) | `x:Bind` (compiled) over `{Binding}` | Compiled bindings (`x:CompileBindings="True"`, default on in new templates) | Memoise components; avoid re-rendering the whole list on each keystroke |
| Heavy work | `await Task.Run(...)`, then marshal results back once | Same, with `DispatcherQueue.TryEnqueue` | Same, with `Dispatcher.UIThread.Post` | Rust command (`async fn`) or a worker; never block the main process in Electron |
| Images | `DecodePixelWidth`, `BitmapCacheOption.OnLoad`, freeze | `DecodePixelWidth` on `BitmapImage` | `Bitmap.DecodeToWidth` | `loading="lazy"`, sized thumbnails |
| Search-as-you-type | Debounce 150–250 ms and cancel the previous query | Same | Same | Same |

### UI-thread hang detector (WPF, also works for Avalonia with a different dispatcher call)

A watchdog pings the UI thread from a background thread. If the ping isn't answered in time, log a warning with how long it took. This turns "it feels laggy sometimes" into data, and the log line can be attached to crash and feedback reports ([[Logging and Telemetry for Desktop Apps]]).

Not run — check before use.
```csharp
using System.Diagnostics;
using System.Windows.Threading;
using Microsoft.Extensions.Logging;

public sealed class UiHangWatchdog : IDisposable
{
    readonly Dispatcher _ui;
    readonly ILogger _log;
    readonly TimeSpan _threshold;
    readonly CancellationTokenSource _cts = new();

    public UiHangWatchdog(Dispatcher ui, ILogger<UiHangWatchdog> log, TimeSpan? threshold = null)
    {
        _ui = ui; _log = log; _threshold = threshold ?? TimeSpan.FromMilliseconds(250);
        _ = Task.Run(LoopAsync);
    }

    async Task LoopAsync()
    {
        while (!_cts.IsCancellationRequested)
        {
            var sw = Stopwatch.StartNew();
            var op = _ui.InvokeAsync(static () => { }, DispatcherPriority.Input);
            var finished = await Task.WhenAny(op.Task, Task.Delay(TimeSpan.FromSeconds(10), _cts.Token)) == op.Task;
            sw.Stop();
            if (!finished)
                _log.LogError("UI thread unresponsive for more than 10 s");
            else if (sw.Elapsed > _threshold)
                _log.LogWarning("UI thread stall {StallMs} ms", (int)sw.Elapsed.TotalMilliseconds);
            try { await Task.Delay(TimeSpan.FromSeconds(1), _cts.Token); } catch (OperationCanceledException) { }
        }
    }

    public void Dispose() => _cts.Cancel();
}
```
- Turn it off (or raise the threshold) while the app is hidden in the tray, so it does not wake the CPU every second for nothing; or run it only while a window is visible.
- To find *what* blocked, capture a dump when a stall passes several seconds (`dotnet-dump collect`) or reproduce under PerfView with the UI thread's stacks.

## Tauri 2 start-up

Tauri starts fast because there is no runtime to load, but the WebView still needs to paint. The classic flaw is a white flash before the page renders.

- Create the main window hidden (`"visible": false` in `tauri.conf.json`), set a `backgroundColor` matching the theme, and show it from the frontend once the first render is done.
- Keep the `setup` hook light: register state and spawn background tasks; never block it on network or disk.
- Optimise the release profile.

Not run — check before use.
```toml
# src-tauri/Cargo.toml
[profile.release]
codegen-units = 1   # better optimisation, slower builds
lto = true
opt-level = 3       # "s" if size matters more than speed
panic = "abort"
strip = true
```

Not run — check before use. (Tauri 2 JS API names as documented in 2026-11.)
```typescript
// src/main.tsx — show the window after the first paint, so users never see a blank white frame.
import { getCurrentWindow } from "@tauri-apps/api/window";
import { createRoot } from "react-dom/client";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
requestAnimationFrame(() => requestAnimationFrame(() => {
  getCurrentWindow().show();          // needs the core:window:allow-show capability
}));
```

Not run — check before use.
```rust
// src-tauri/src/lib.rs — keep setup fast; push slow work to a task and emit when ready.
use tauri::{Emitter, Manager};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                // e.g. open the database, scan the library folder
                let summary = load_library_index().await;
                let _ = handle.emit("library-ready", summary);
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

async fn load_library_index() -> usize { 0 /* real work here */ }
```

## Electron start-up

Electron pays for Chromium and Node start-up, so most wins come from loading less JavaScript before the first frame.

| Fix | How |
|---|---|
| No white flash | `new BrowserWindow({ show: false, backgroundColor: '#1f1f1f' })` and `win.once('ready-to-show', () => win.show())` |
| Less main-process work | Defer `require` of heavy modules until needed; don't open databases or check updates before `whenReady` work that shows the window |
| Smaller renderer bundle | Bundle and minify (Vite/esbuild), code-split routes, drop unused locales and polyfills |
| V8 code cache | Electron caches compiled code for files loaded from disk; bundling into fewer files helps it (**unverified** gain on current Electron; measure) |
| No sync IPC | `ipcRenderer.sendSync` blocks the renderer; use `invoke`/`handle` |
| Fewer processes | Don't create hidden windows "for later"; create on demand |
| Measure | `app.getAppMetrics()` for CPU and memory per process; Chrome DevTools Performance panel for the renderer; `--trace-startup` with `chrome://tracing` |

Not run — check before use.
```javascript
// main.js — show fast, defer the rest.
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

let win;
app.whenReady().then(() => {
  const t0 = performance.now();
  win = new BrowserWindow({
    width: 1100, height: 720, show: false,
    backgroundColor: '#1f1f1f',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true },
  });
  win.once('ready-to-show', () => {
    win.show();
    console.log(`first frame ${Math.round(performance.now() - t0)} ms after ready`);
    setTimeout(() => {
      require('./updater').checkInBackground();   // heavy module loaded only now
      require('./telemetry').start();
    }, 3000);
  });
  win.loadFile(path.join(__dirname, 'dist', 'index.html'));
});
```

## Decision guide

| If… | Then… |
|---|---|
| WPF app, cold start over 1 s | ReadyToRun first, then the phase table. Trim and AOT are not options |
| WinUI 3 app with few third-party dependencies | Try Native AOT on a branch. Test every page in Release. Keep it if it wins and nothing breaks |
| Elevated helper, game watcher, CLI | Native AOT ([[Native Interop - P-Invoke, C++ and Native AOT]]) |
| Start-up is slow only on cold boots | Look at disk and antivirus in WPA. Fewer files, R2R composite, signed binaries |
| Slow only at logon | Defer work, check other start-up apps in the trace, don't block on the network |
| Idle memory too high | Close-don't-hide, lazy WebView2, image decode sizes, then `ConserveMemory` |
| You need a spinner at start | Show the real window with a progress state, not a separate splash |
| Tauri app flashes white | Hidden window + `backgroundColor` + show after first paint |
| Electron app slow to open | `show: false` + `ready-to-show`, smaller bundle, defer `require`s |
| Lists stutter while scrolling | Virtualisation first, then template cost, then images |
| "Feels laggy sometimes" | Ship the UI-hang watchdog, read the stall log lines, then trace |
| Choosing .NET 10 vs .NET 11 for speed | Measure both; stay on .NET 10 LTS unless .NET 11 gives a clear win you need and you accept two-year STS support |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| R2R build no faster | Measured warm starts only, or start-up is I/O bound | Measure cold. Check WPA disk and Defender activity |
| AOT WinUI 3 build crashes on one page | Reflection-based binding or a library not AOT-safe | Use `x:Bind`, fix trim/AOT warnings (`IL2026`, `IL3050`), swap the library |
| `NETSDK1124`-style error when trimming WPF | Trimming isn't supported for WPF | Turn `PublishTrimmed` off |
| Tray icon appears 10+ s after logon | Everything runs before the icon | Show the icon first, defer the rest |
| Memory grows each time the window opens | Window kept alive by event handlers on singletons | Unsubscribe in `Dispose`, use weak events, check with a dump diff |
| CI start-up gate flaky | Runner noise | Median of 10, wider budget, trend tracking |
| First window shows white for a moment | Heavy work on the UI thread before first render | Move it after `ContentRendered` |

## Checklist
- [ ] `StartupTimeline` marks and EventSource in place. Timeline logged at Information.
- [ ] `--exit-after-startup` switch works and is used by CI.
- [ ] Cold and warm medians recorded for this release, with size and installer size.
- [ ] Publish option chosen from your own measurements, written in the release notes.
- [ ] No disk or network I/O on the UI thread before first frame.
- [ ] Update check, licence refresh and telemetry deferred.
- [ ] Main window closed and collected when a tray app hides it (or a stated exception).
- [ ] Idle working set after 10 minutes in the tray within budget. Handles and GDI objects flat over an hour.

## Quick reference

| Task | Command or API |
|---|---|
| R2R | `-p:PublishReadyToRun=true` |
| AOT | `-p:PublishAot=true` (not WPF) |
| Process start time | `Process.GetCurrentProcess().StartTime` |
| Custom ETW markers | `EventSource` with `[EventSource(Name = "…")]` |
| Start-up trace | `dotnet-trace collect --providers … -- app.exe` |
| System trace | `wpr -start GeneralProfile -start CPU -start DiskIO` / `wpr -stop file.etl` |
| Live counters | `dotnet-counters monitor -n MyUtility --counters System.Runtime` |
| Multicore JIT | `ProfileOptimization.SetProfileRoot` + `StartProfile` |
| WPF splash | Image with Build Action `SplashScreen` |
| Defer to idle | `Dispatcher.BeginInvoke(DispatcherPriority.ApplicationIdle, …)` |

## Worked example
**Goal:** a clipboard-history tray app's icon appears about 4 seconds after logon and idles at 140 MB. Target: tray icon within 1.5 s of process start (warm), idle under 60 MB private bytes after 10 minutes hidden. (Both targets are example budgets, not Microsoft figures.)

**Step 1 — measure before changing anything.** Add the `StartupTimeline` marks above and run the benchmark script five times on a Release, installed build.

Not run — check before use.
```powershell
# tools/startup-bench.ps1 : median of N runs of --exit-after-startup, fails over budget
param([string]$Exe = "$env:LOCALAPPDATA\ClipHistory\current\ClipHistory.exe", [int]$Runs = 5, [int]$BudgetMs = 1500)
$times = foreach ($i in 1..$Runs) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  $p = Start-Process $Exe -ArgumentList "--exit-after-startup" -PassThru -Wait   # GUI exe: -Wait is required
  $sw.Stop()
  if ($p.ExitCode -ne 0) { throw "Run $i exited with $($p.ExitCode)" }
  $sw.ElapsedMilliseconds
}
$sorted = @($times | Sort-Object)
$median = $sorted[([int][math]::Floor($Runs / 2))]
"Runs: $($times -join ', ') ms; median $median ms (budget $BudgetMs)"
if ($median -gt $BudgetMs) { exit 1 }
```
(Wall time includes shutdown; the logged timeline's `tray-visible` mark is the number to watch.)

**Step 2 — read the timeline.** Typical finding: `host-built=310 | settings-loaded=350 | history-db-open=2900 | tray-visible=3050`. Opening the history database, building the search index and decoding image thumbnails all run before the tray icon.

**Step 3 — reorder: tray first, data later.**

Not run — check before use.
```csharp
// App.OnStartup (tray app, no main window at start)
_tray = _services.GetRequiredService<TrayIconService>();
_tray.Show(state: TrayState.Starting);                 // grey icon, tooltip "Starting…"
StartupTimeline.Mark("tray-visible");

_ = Task.Run(async () =>
{
    await Task.Delay(TimeSpan.FromSeconds(launchedAtLogon ? 5 : 0));   // let logon settle
    await _history.OpenAsync();                         // SQLite history + search index
    await _thumbnails.WarmUpAsync();                    // only the first screenful
    await Dispatcher.InvokeAsync(() => _tray.Show(TrayState.Ready));
    StartupTimeline.Mark("deferred-done");
});
```

**Step 4 — fix the idle memory.** Close (don't hide) the settings window so its visual tree is collected, drop the cached image thumbnails when the history popup closes, and let the GC do the rest; don't call `EmptyWorkingSet`. Re-measure private bytes after 10 minutes hidden with `dotnet-counters` or Task Manager's "Memory (private working set)".

**Step 5 — gate it in CI.** Run `startup-bench.ps1` after the silent install in the release job; fail on a regression over budget. Store the medians per release so you can see drift.

**Encrypted app variant (authenticator, encrypted notes):** the slow part is usually the KDF on unlock, not start-up. Show the unlock window immediately, run Argon2id/PBKDF2 off the UI thread with a progress ring, and keep the parameters tuned so unlock stays well under a second on a slow laptop.

## Worked example 2: a Tauri 2 indie-game launcher that opened with a white flash

**Goal:** a launcher for a small indie game (news feed, patch download, "Play" button) showed a white window for about 400 ms, then the dark UI, and froze for a second while it hashed game files.

1. **Measure.** Log `performance.now()` at the first React render and at `show()`; log Rust-side timings for the `setup` hook. Finding: `setup` hashed 2 GB of game files synchronously before the window could load.
2. **Fix the flash.** Window created with `"visible": false` and `"backgroundColor": "#12141a"`, shown after two animation frames (code above). The window now appears already painted.
3. **Move hashing off the start path.** The `setup` hook spawns the integrity check as an async task that streams progress events (`emit("verify-progress", pct)`); the Play button shows "Checking files… 42%" and the news feed is usable at once.
4. **Shrink the frontend.** Route-level code splitting moved the settings and changelog pages out of the first bundle; the first JS chunk went from about 900 KB to 250 KB (example numbers).
5. **Gate it.** A CI job launches the release build with `--exit-after-first-frame` (the frontend calls a Tauri command that exits after `show()`), and the median of 10 runs is compared with the last release.

**What carries over to any stack:** paint something real first, then do slow work with visible progress, and measure before and after.

## What great looks like

| Area | Acceptance bar |
|---|---|
| First frame | Meets the stack budget above on the reference laptop, cold and warm, measured with the median of 5–10 runs and recorded per release |
| No blank frames | No white or black flash before the themed UI appears, in light and dark mode |
| Logon | Tray icon visible within 2 s of the process starting at logon; heavy work starts later and at low priority |
| Responsiveness | No UI-thread stall over 250 ms in normal use (watchdog log is empty in a 30-minute test session); scrolling a 10,000-item list stays smooth |
| Idle cost | CPU at 0% when idle in the tray (no timers ticking while hidden); memory flat over an hour; handles and GDI objects flat |
| Evidence | Timeline log line per start, startup metric in telemetry (opt-in), CI regression gate with a trend file |
| Honest choices | Publish options (R2R, AOT, trimming) chosen from measurements written in the release notes, not from blog claims |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Recommending Native AOT or trimming for WPF | Not supported; use ReadyToRun and fix start-up order |
| Doing `async void` initialisation in a constructor and calling it "fast start" | Start work after first render, with errors logged; constructors stay cheap and synchronous |
| Measuring Debug builds in the IDE | Release builds, launched outside the debugger, median of several runs |
| Calling `EmptyWorkingSet` / `GC.Collect()` on a timer to "save memory" | Close windows, drop caches, let Windows and the GC manage memory |
| Showing an Electron/Tauri window immediately | Hidden window with background colour, show after first paint |
| Comparing Electron memory by the main process only | Sum all processes (`app.getAppMetrics()`) or all `msedgewebview2.exe` children |
| Loading WebView2 at start-up "just in case" | Create it when its page is first opened |
| Polling with `DispatcherTimer` while hidden | Stop timers and animations when the window hides or the session locks |
| Adding a splash screen to hide slow start-up | Fix the order of work first; splash only for genuine 2 s+ work |

## Pitfalls
- **Measuring from Visual Studio with the debugger attached.** Debug builds and the debugger change JIT and timings. Measure Release builds launched from Explorer or the script.
- **Trusting one run.** Start-up times vary by 10–30% between runs. Use medians.
- **Chasing AOT for WPF.** It isn't supported. R2R and fixing your own start-up order give most of the gain.
- **A "fast" start-up that blocks the first click.** If deferred work runs on the UI thread right after first render, the app looks ready but doesn't respond. Run it in the background.
- **Hiding instead of closing every window.** Tray app memory creeps up and never comes down.
- **Trimming working memory with `EmptyWorkingSet`.** Looks good in Task Manager, feels worse.
- **A watchdog that keeps the CPU awake.** A once-a-second ping is fine while a window is visible; stop it when hidden.
- **Tauri `setup` doing real work.** Everything in `setup` delays the window; spawn it.
- **Electron preload scripts that import half of `node_modules`.** The preload runs before the page; keep it tiny and expose only what the renderer needs.
- **Optimising the wrong start.** Logon start, cold start and hot start have different causes; label which one a report is about.

## FAQ
**ReadyToRun or Native AOT for WPF?** ReadyToRun. Native AOT and trimming aren't supported for WPF. For WinUI 3, measure Native AOT against R2R; for small helpers and CLIs, use Native AOT.

**Why is my first start after install slow but later starts fast?** Cold start pays for disk reads and antivirus scanning of new files. Measure warm and cold separately, and check `MsMpEng.exe` in a WPA trace.

**Should I add a splash screen?** Only if the first window genuinely takes more than about a second; fix the start-up order first. Tray apps don't need one.

**How much memory should an idle tray app use?** Tens of MB for WPF. Close windows rather than hiding them, and don't keep large caches alive while hidden.

**Is the Generic Host too slow for a tray app?** Rarely the bottleneck; measure `host-built`. Constructing every service and window eagerly is the usual cost, not the host itself.

**How do I measure without the debugger skewing it?** Release build, launched from Explorer or the script, median of five runs. Never trust timings with Visual Studio attached.

**Does Windows delay Run-key apps at logon?** Windows applies its own start-up delay to logon apps; the exact behaviour is **unverified**. Don't fight it: show the tray icon fast once you start, and defer heavy work.

**Where do I learn the profiling tools?** [[Profiling CPU and Memory]] and [[Performance Budgets and Measurement Recipes]].

**Is Tauri always faster than Electron?** Usually smaller and lighter on memory; start-up depends on your frontend bundle more than on the shell. Measure both builds of your own app if it matters.

**Does .NET 11 start faster than .NET 10?** Each release brings runtime improvements, but measure your app. .NET 11 (released 2026-11-10) is STS with two years of support; .NET 10 is the LTS line until 2028-11.

**How do I find what blocks the UI thread?** Ship the watchdog to learn *when*; then reproduce with PerfView or Visual Studio's Performance Profiler and look at the UI thread's stacks during the stall.

## Unverified / changes fast
- Budget table by stack: example targets, not measurements; Electron and Tauri sizes vary widely with the frontend.
- Electron V8 code-cache behaviour for app files on current Electron (45.x in 2026-11).
- Tauri window API names (`getCurrentWindow().show()`) and the needed capability; check the Tauri 2.12 docs.
- Size and memory ranges in the tables are rough targets from general experience, not measurements on .NET 10. Measure your own app.
- Composite R2R support for WPF and WinUI 3 is **unverified**.
- Native AOT for WinUI 3 was added in Windows App SDK 1.6 (confirmed by search of the 1.6 release notes, 2026-11-28). Whether the manual CsWinRT and `WindowsSdkPackageVersion` references are still needed on Windows App SDK 2.x is **unverified**.
- Windows' start-up delay for Run-key apps and the Task Manager "Startup impact" thresholds are **unverified**.
- dotnet-trace keyword masks and provider syntax can change between tool versions. Check `dotnet-trace collect --help`.

## Real-world references
- [[Performance Budgets and Measurement Recipes]] and [[Numbers Every Developer Should Know]] — Build Kit budgets and measurement scripts that pair with this note.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — always-on hardware utilities and how they keep idle cost low.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys' runner start-up and module lazy-loading.
- [[Template - WPF Tray Utility]] — the Build Kit tray template with the deferred start-up order.
- [[Profiling CPU and Memory]] — dotnet-trace, PerfView and WPA walkthroughs.
- ReadyToRun compilation: https://learn.microsoft.com/en-us/dotnet/core/deploying/ready-to-run
- Native AOT deployment: https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/
- dotnet-counters: https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-counters

## Sources
- https://learn.microsoft.com/en-us/dotnet/core/deploying/ready-to-run — ReadyToRun (general knowledge of the page; not re-fetched 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/ — Native AOT limits (search result 2026-11-28)
- https://learn.microsoft.com/en-us/windows/apps/windows-app-sdk/release-notes/windows-app-sdk-1-6 — PublishAot supported in Windows App SDK 1.6, CsWinRT 2.1.1+ requirement (search result 2026-11-28)
- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-trace and https://learn.microsoft.com/en-us/dotnet/core/diagnostics/dotnet-counters — trace and counters tools (general knowledge)
- https://learn.microsoft.com/en-us/windows-hardware/test/wpt/ — WPR/WPA (general knowledge)
- https://www.electronjs.org/docs/latest/tutorial/performance — Electron performance checklist (general knowledge; not re-fetched 2026-12)
- https://v2.tauri.app/concept/size/ and https://v2.tauri.app/reference/config/ — release profile and window config (general knowledge; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-11/overview — .NET 11 GA 2026-11-10, STS (search result 2026-12-01)

## Related
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — perceived speed, motion and feedback
- [[Sleek Desktop App UI References]] — apps whose start-up and responsiveness set the bar
- [[Cross-Platform Desktop Frameworks Compared]] — Tauri, Electron and Avalonia trade-offs
- [[Profiling CPU and Memory]] — tools in depth, GC settings, allocation-free patterns
- [[Windows Desktop Stack Picks]] — publish options per stack, measuring size and RAM
- [[Desktop Starter Template]] — where `Program.cs` start-up order lives
- [[Tray Startup Single Instance and Hotkeys]] — logon start and single instance
- [[Logging and Telemetry for Desktop Apps]] — logging the timeline and start-up metrics
- [[Window Management for Desktop Apps]] — `WindowActivation.BringToFront`
- [[Benchmarks and Performance Tests]] · [[Performance and App Size]] · [[Desktop App Engineering MOC]]
- [[Large Lists, Virtualisation and Data Grids in Desktop Apps]] — fast lists and grids · [[WebView2 in WPF and WinUI 3 Apps]] — memory cost of embedded web views
