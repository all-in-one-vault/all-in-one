---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, architecture, concurrency]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Which concurrency model fits which work in a .NET 10 desktop app or tool (async/await, Task.Run at the UI edge, Parallel.ForEachAsync, PeriodicTimer loops, dedicated threads, bounded Channels pipelines, IAsyncEnumerable streams, channel actors), the pitfalls that freeze or crash apps, how to test it, and the TypeScript, Rust and Luau equivalents."
use-when: ["a WPF/WinUI app freezes or deadlocks", "building a polling loop, hotkey hook or overlay loop", "processing a stream of work (file changes, telemetry, thumbnails) without flooding memory", "protecting shared mutable state from many threads", "writing async library code others will call"]
stack: [csharp, dotnet, wpf, winui, typescript, rust, luau, python]
level: intermediate
---

# Concurrency Models - .NET, TypeScript, Python and Luau

> [!summary] TL;DR
> - Match the model to the work: **async/await for IO**, `await Task.Run` **at the UI edge** for CPU, `Parallel.ForEachAsync` for many CPU/IO items, `PeriodicTimer` or a dedicated thread for loops, **bounded channels** for streams, a **channel actor** for contended state.
> - Never block on async in UI code (`.Result`, `.Wait()`). `async void` only for event handlers, and those must catch.
> - `ConfigureAwait(false)` in library/Core code, not in UI code. `CancellationToken` as the last parameter of every slow method, wired to window close and app shutdown.
> - Bounded channels with a deliberate `FullMode` stop runaway memory. Unbounded queues are a memory leak waiting for a burst.
> - Most concurrency bugs are *design* bugs: two owners of one piece of state. Give each piece of state exactly one owner (a thread, an actor, or a lock).

## Use this note when

- The UI freezes, deadlocks, or "Not Responding" appears.
- You are writing a background loop (game detection, sync, hotkeys, overlay rendering).
- Work arrives as a stream and you need back-pressure.
- **Read instead:** [[IPC and Background Workers]] for hosted services and moving work into other processes, [[Event-Driven Design Inside an App]] for notifications and Rx, [[Error Handling Result Types and Resilience]] for retries and timeouts, [[Profiling CPU and Memory]] for measuring.

Desktop and gaming utilities do four kinds of concurrent work:
- **waiting on IO** (HTTP, disk, pipes),
- **CPU work that must not freeze the UI** (hashing, image processing, KDF),
- **long-running loops** (polling a game process, an overlay frame loop, a hotkey hook),
- **streams of events** (file changes, telemetry, sensor readings).

Each has a natural model. Most concurrency bugs come from using the wrong one.

| Work | Model | .NET tool |
|---|---|---|
| IO-bound | async/await | `Task`, `ValueTask`, `CancellationToken` |
| CPU-bound, one-off | Offload to the thread pool | `await Task.Run(...)` from the UI, never inside libraries |
| CPU-bound, many items | Data parallel | `Parallel.ForEachAsync`, PLINQ |
| Long-running loop | Dedicated thread or async loop with a timer | `new Thread { IsBackground = true }`, `PeriodicTimer` |
| Producer to consumer | Queue with back-pressure | `System.Threading.Channels` |
| Pull-based stream | Async iterator | `IAsyncEnumerable<T>`, `await foreach` |
| Shared mutable state with many writers | Actor (single owner plus mailbox) or lock | Channel-backed actor, `Lock`, `SemaphoreSlim` |
| Time-based event streams | Reactive | System.Reactive ([[Event-Driven Design Inside an App]]) |

Hosting background work as `IHostedService` inside the app, and moving it to other processes, is covered in [[IPC and Background Workers]].

```mermaid
flowchart TD
    W[What kind of work?] --> IO{Waiting on IO?}
    IO -- yes --> AA[async/await + CancellationToken]
    IO -- no --> CPU{CPU heavy?}
    CPU -- "one item" --> TR["await Task.Run at the UI edge"]
    CPU -- "many items" --> PF[Parallel.ForEachAsync<br/>MaxDegreeOfParallelism]
    CPU -- no --> LOOP{Runs forever?}
    LOOP -- "blocks / needs message pump" --> TH[Dedicated background thread]
    LOOP -- "periodic" --> PT[PeriodicTimer in a BackgroundService]
    LOOP -- no --> STR{Stream of items?}
    STR -- yes --> CH[Bounded Channel, chosen FullMode]
    STR -- no --> SH{Shared mutable state?}
    SH -- yes --> AC[Actor / Lock / SemaphoreSlim]
```

## async/await: the pitfalls that actually bite

### 1. Sync-over-async deadlock on the UI thread

Not run — check before use.
```csharp
// ❌ Freezes forever in WPF/WinUI: .Result blocks the UI thread, the continuation needs the UI thread
var license = _api.GetLicenseAsync().Result;

// ✅ async all the way up; event handlers are the one place async void is OK
private async void OnActivateClicked(object sender, RoutedEventArgs e)
{
    try { License = await _api.GetLicenseAsync(); }
    catch (Exception ex) { ShowError(ex); }   // async void exceptions otherwise crash the app
}
```

With the MVVM Toolkit, `AsyncRelayCommand` replaces `async void` handlers ([[MVVM and Dependency Injection]]). It also exposes `IsRunning` and supports cancellation, which gives you "disable the button while running" for free.

**Startup is the classic trap.** Constructors can't be async, so people call `.Result` in `App.OnStartup` or a view model constructor. Instead, start async work from an async event (`Loaded`, `OnStartup` marked `async void` with try/catch) or an explicit `InitializeAsync()` that the composition root awaits.

### 2. `ConfigureAwait(false)` in library code

Stephen Toub's ConfigureAwait FAQ is the reference here. In **general-purpose library code** (your Core project, an SDK), use `ConfigureAwait(false)` so continuations don't hop back to the UI context. In **app or UI code**, leave it off, because you need the UI context to touch controls. It isn't a fix for deadlocks caused by `.Result`. Fix those by not blocking.

### 3. Fire-and-forget loses exceptions

Not run — check before use.
```csharp
// ❌ exception vanishes (or surfaces later as UnobservedTaskException)
_ = SyncAsync();

// ✅ a helper that observes and logs
public static class TaskExtensions
{
    public static void Forget(this Task task, ILogger log, [CallerArgumentExpression(nameof(task))] string? what = null)
    {
        task.ContinueWith(t => log.LogError(t.Exception, "Background task {What} failed", what),
            CancellationToken.None, TaskContinuationOptions.OnlyOnFaulted, TaskScheduler.Default);
    }
}
SyncAsync().Forget(_log);
```

For work that must finish (saving), don't fire-and-forget at all: queue it to a hosted service that drains on shutdown.

### 4. No cancellation

Every async method that can take more than about 100 ms should accept a `CancellationToken` (last parameter) and pass it down. Wire window close, "Cancel" buttons and app shutdown (`IHostApplicationLifetime.ApplicationStopping`) to tokens.

Not run — check before use.
```csharp
// Combine "user pressed Cancel" with "app is shutting down" and a hard timeout
using var linked = CancellationTokenSource.CreateLinkedTokenSource(userCancel, lifetime.ApplicationStopping);
linked.CancelAfter(TimeSpan.FromSeconds(30));
await exporter.ExportAsync(project, path, linked.Token);
```

Distinguish "cancelled" from "failed": catch `OperationCanceledException` at the top of the operation and show nothing (or "Cancelled"), never an error dialog.

### 5. Locks and await

`lock` can't contain `await`. Use `SemaphoreSlim` as an async mutex:

Not run — check before use.
```csharp
private readonly SemaphoreSlim _saveGate = new(1, 1);

public async Task SaveAsync(Project p, CancellationToken ct)
{
    await _saveGate.WaitAsync(ct);
    try { await _store.WriteAtomicAsync(p, ct); }
    finally { _saveGate.Release(); }
}
```

For short synchronous critical sections on .NET 9 and later, use the `System.Threading.Lock` type (`private readonly Lock _gate = new();`). `lock (_gate)` on a `Lock` uses its faster `EnterScope` path.

### 6. Other footguns

- **`ValueTask`:** await it once only. Don't store it or await it twice. If in doubt, return `Task`.
- **`Task.WhenAll`** rethrows only the *first* exception when awaited. Inspect `task.Exception.InnerExceptions` for all of them.
- **`Task.Run` inside library methods** hides thread-pool usage from callers. Offload at the UI edge instead.
- **Timers:** `System.Timers.Timer` and `System.Threading.Timer` callbacks can overlap if a tick takes longer than the interval. `PeriodicTimer` (async, no overlap) is usually what you want.
- **Thread affinity:** WPF objects (`DispatcherObject`) and WinUI objects (`DispatcherQueue`) must be touched on their UI thread. Marshal with `Dispatcher.InvokeAsync` or `DispatcherQueue.TryEnqueue`.
- **`ObservableCollection` from a background thread** throws in WPF. Build the list off-thread, then assign or add on the UI thread (or use `BindingOperations.EnableCollectionSynchronization`).
- **Async lazy initialisation:** `Lazy<Task<T>>` with `LazyThreadSafetyMode.ExecutionAndPublication` gives "start once, everyone awaits the same task". Remember a faulted task is cached forever; reset on failure if retry should be possible.
- **Thread-pool starvation:** many `.Result` calls on pool threads make the pool inject threads slowly (roughly one per second or so after the minimum). Symptoms: everything gets slow under load, then recovers. Fix the blocking, don't raise `SetMinThreads`.

## CPU work: one item vs many

Not run — check before use.
```csharp
// One heavy item from a view model: offload at the edge, come back on the UI thread
[RelayCommand]
private async Task HashFileAsync(string path, CancellationToken ct)
{
    Status = "Hashing…";
    var hash = await Task.Run(() => FileHasher.Sha256(path, ct), ct);  // FileHasher is synchronous and pure
    Status = Convert.ToHexString(hash);                                   // back on UI thread here
}

// Many items: bounded parallelism, cancellation, async-friendly
await Parallel.ForEachAsync(screenshots, new ParallelOptions
{
    MaxDegreeOfParallelism = Math.Max(1, Environment.ProcessorCount - 1),  // leave a core for the UI/game
    CancellationToken = ct
}, async (file, token) =>
{
    var thumb = await thumbnailer.CreateAsync(file, token);
    await cache.SaveAsync(file, thumb, token);
});
```

For a gaming utility, keep `MaxDegreeOfParallelism` low (1–2) while a game is running. Users notice a utility stealing frames far more than they notice a slow thumbnail grid.

## Long-running loops

**Polling a game process every 250 ms** (async, no overlap, cancellable):

Not run — check before use.
```csharp
public sealed class GameProcessMonitor(IGameDetector detector, IEventBus bus, ILogger<GameProcessMonitor> log)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(250));
        string? current = null;
        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                var fg = detector.ForegroundGame();                 // cheap, synchronous Win32 call
                if (fg != current)
                {
                    current = fg;
                    if (fg is not null) bus.Publish(new GameDetected(fg, 0));
                }
            }
            catch (Exception ex) { log.LogWarning(ex, "Game poll failed"); }  // keep the loop alive
        }
    }
}
```

`WaitForNextTickAsync` throws `OperationCanceledException` when the token fires; `BackgroundService` treats that as a normal stop. For testability, `PeriodicTimer` has a constructor taking a `TimeProvider` on .NET 8+ (*unverified overload; otherwise inject an interval and test the body method directly*).

**A dedicated thread** is right when the loop blocks or needs its own message pump. Examples are a low-level keyboard hook (`SetWindowsHookEx` needs a thread with a message loop), a real-time audio callback, or an overlay render loop with tight timing:

Not run — check before use.
```csharp
var thread = new Thread(() => RunHookMessageLoop(ct))
{
    IsBackground = true,           // don't keep the process alive on exit
    Name = "LowLevelKeyboardHook", // shows in the debugger
    Priority = ThreadPriority.AboveNormal
};
thread.SetApartmentState(ApartmentState.STA); // only if COM/UI APIs need it
thread.Start();
```

[[Tray Startup Single Instance and Hotkeys]] has the full hotkey and hook code. Low-level hooks have a Windows timeout (the `LowLevelHooksTimeout` registry value, a few hundred milliseconds by default, *unverified exact value*): if your callback is slow Windows silently removes the hook. Do nothing in the callback except enqueue.

## Channels: producer/consumer with back-pressure

Not run — check before use.
```csharp
// Telemetry batching: many producers (any thread), one consumer that uploads in batches
public sealed class TelemetryQueue : BackgroundService
{
    private readonly Channel<TelemetryEvent> _ch = Channel.CreateBounded<TelemetryEvent>(
        new BoundedChannelOptions(5_000)
        {
            FullMode = BoundedChannelFullMode.DropOldest,  // telemetry is lossy by design; never block the UI
            SingleReader = true,
            SingleWriter = false,
        });
    private readonly ITelemetryUploader _uploader;

    public TelemetryQueue(ITelemetryUploader uploader) => _uploader = uploader;

    public void Enqueue(TelemetryEvent e) => _ch.Writer.TryWrite(e);

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var batch = new List<TelemetryEvent>(100);
        while (await _ch.Reader.WaitToReadAsync(ct))
        {
            while (batch.Count < 100 && _ch.Reader.TryRead(out var e)) batch.Add(e);
            try { await _uploader.UploadAsync(batch, ct); }
            catch (Exception) when (!ct.IsCancellationRequested) { /* drop or persist; don't kill the loop */ }
            batch.Clear();
        }
    }
}
```

Choosing `FullMode`:
- **`Wait`**: the writer awaits until there's space. Use it for work that must not be lost, from writers that can wait.
- **`DropOldest`**: "latest wins", for telemetry, UI state samples and sensor readings.
- **`DropNewest`**: keep the queue's older contents and discard the most recently queued item.
- **`DropWrite`**: ignore the item being written. Use it for rate-limited "best effort" input.

`TryWrite` on a bounded channel in `Wait` mode returns `false` when full, so check it.

### A multi-stage pipeline

Screenshot tool: capture → encode → upload, each stage with its own bound so a slow upload can't fill memory with raw frames.

Not run — check before use.
```csharp
public static class CapturePipeline
{
    public static async Task RunAsync(IAsyncEnumerable<RawFrame> frames, IEncoder encoder, IUploader uploader, CancellationToken ct)
    {
        var encoded = Channel.CreateBounded<EncodedImage>(new BoundedChannelOptions(8)
        {
            FullMode = BoundedChannelFullMode.Wait, SingleReader = true, SingleWriter = false
        });

        // Stage 1+2: encode with 2 workers; awaiting WriteAsync applies back-pressure to the source
        var encodeTask = Parallel.ForEachAsync(frames, new ParallelOptions { MaxDegreeOfParallelism = 2, CancellationToken = ct },
            async (frame, token) => await encoded.Writer.WriteAsync(await encoder.EncodeAsync(frame, token), token))
            .ContinueWith(t => encoded.Writer.Complete(t.Exception), TaskScheduler.Default);

        // Stage 3: single uploader
        await foreach (var img in encoded.Reader.ReadAllAsync(ct))
            await uploader.UploadAsync(img, ct);

        await encodeTask;
    }
}
```

`Writer.Complete(exception)` propagates a failure in stage 1 to the reader, so `ReadAllAsync` throws instead of hanging. Always complete the writer, even on failure.

## IAsyncEnumerable: pull-based streams

When the consumer drives the pace (paging an API, reading a large file, scanning folders), an async iterator is simpler than a channel:

Not run — check before use.
```csharp
public async IAsyncEnumerable<string> FindGameExecutablesAsync(
    string root, [EnumeratorCancellation] CancellationToken ct = default)
{
    var opts = new EnumerationOptions { RecurseSubdirectories = true, IgnoreInaccessible = true };
    foreach (var path in Directory.EnumerateFiles(root, "*.exe", opts))
    {
        ct.ThrowIfCancellationRequested();
        if (await LooksLikeGameAsync(path, ct)) yield return path;
    }
}

// Consumer
await foreach (var exe in scanner.FindGameExecutablesAsync(@"C:\Games").WithCancellation(ct))
    Profiles.Add(exe);
```

| Use | Choose |
|---|---|
| Consumer pulls at its own pace, one consumer | `IAsyncEnumerable<T>` |
| Producers push from many threads, need buffering/back-pressure | `Channel<T>` |
| Time-based operators (debounce, throttle, combine) | Rx `IObservable<T>` |

`System.Linq.AsyncEnumerable` (LINQ over `IAsyncEnumerable`) ships in the .NET 10 BCL, replacing the older `System.Linq.Async` package (*unverified: check for type conflicts if both are referenced*).

## Actors: one owner per piece of state

An **actor** owns its state privately and processes messages one at a time from a mailbox. There are no locks, because only one thread ever touches the state. A hand-rolled actor on a channel is often all a desktop app needs:

Not run — check before use.
```csharp
// A Discord music bot's per-server play queue: many commands, one owner
public sealed class QueueActor : IAsyncDisposable
{
    private abstract record Msg;
    private sealed record AddTrack(Track Track, TaskCompletionSource<Result> Reply) : Msg;
    private sealed record GetSnapshot(TaskCompletionSource<IReadOnlyList<Track>> Reply) : Msg;
    private sealed record Save(TaskCompletionSource<Result> Reply) : Msg;

    private readonly Channel<Msg> _mailbox = Channel.CreateUnbounded<Msg>(new() { SingleReader = true });
    private readonly List<Track> _tracks = [];        // ONLY touched by the loop below
    private readonly IQueueStore _store;
    private readonly Task _loop;

    public QueueActor(IQueueStore store) { _store = store; _loop = Task.Run(RunAsync); }

    public Task<Result> AddAsync(Track track) => Ask<Result>(r => new AddTrack(track, r));
    public Task<IReadOnlyList<Track>> SnapshotAsync() => Ask<IReadOnlyList<Track>>(r => new GetSnapshot(r));
    public Task<Result> SaveAsync() => Ask<Result>(r => new Save(r));

    private Task<T> Ask<T>(Func<TaskCompletionSource<T>, Msg> make)
    {
        var tcs = new TaskCompletionSource<T>(TaskCreationOptions.RunContinuationsAsynchronously);
        if (!_mailbox.Writer.TryWrite(make(tcs))) tcs.SetException(new ObjectDisposedException(nameof(QueueActor)));
        return tcs.Task;
    }

    private async Task RunAsync()
    {
        await foreach (var msg in _mailbox.Reader.ReadAllAsync())
        {
            switch (msg)
            {
                case AddTrack m:
                    if (_tracks.Any(t => t.Id == m.Track.Id)) m.Reply.SetResult(Result.Fail(new Error("track.dup", "Already in the queue")));
                    else { _tracks.Add(m.Track); m.Reply.SetResult(Result.Ok()); }
                    break;
                case GetSnapshot m:
                    m.Reply.SetResult(_tracks.ToArray());  // copy: callers never see live state
                    break;
                case Save m:
                    try { await _store.WriteAtomicAsync(new PlayQueue(_tracks.ToArray()), CancellationToken.None); m.Reply.SetResult(Result.Ok()); }
                    catch (Exception ex) { m.Reply.SetResult(Result.Fail(Error.From(ex, "queue.save", "Couldn't save the queue."))); }
                    break;
            }
        }
    }

    public async ValueTask DisposeAsync() { _mailbox.Writer.Complete(); await _loop; }
}
```

`Result` and `Error` come from [[Error Handling Result Types and Resilience]]. The mailbox is unbounded because callers await replies (natural back-pressure); add a bound if producers fire-and-forget. `RunContinuationsAsynchronously` stops a caller's continuation running *inside* the actor loop, which would otherwise block the mailbox.

**Actor frameworks**, when you need supervision, many actors, or distribution:
- **Akka.NET** is the most feature-complete, with clustering, persistence, streams and a test kit.
- **Proto.Actor** comes from one of Akka.NET's original authors. It aims for simplicity and performance and uses gRPC for remoting.
- **Microsoft Orleans** provides "virtual actors" (grains) for distributed back ends.

For a desktop app, all three are usually overkill. Consider them for a back end ([[Backend Services and Auth]]).

## Choosing a synchronisation primitive

| Need | Use | Avoid |
|---|---|---|
| Short sync critical section | `Lock` (.NET 9+) / `lock(obj)` | `Monitor` by hand, `Mutex` (cross-process, slow) |
| Critical section containing `await` | `SemaphoreSlim(1,1)` | `lock` + `.Result` |
| Limit concurrency to N | `SemaphoreSlim(N)` or `Parallel.ForEachAsync` | Manual counters |
| Read-mostly snapshot | Immutable object swapped with `Volatile.Write` / `Interlocked.Exchange` | `ReaderWriterLockSlim` unless measured |
| Counters | `Interlocked.Increment` | `lock` for one int |
| One-time async init | `Lazy<Task<T>>` | Double-checked locking by hand |
| Cross-process single instance | Named `Mutex` ([[Tray Startup Single Instance and Hotkeys]]) | File locks |

## Testing concurrent code

- **Inject time.** `TimeProvider` everywhere (`Task.Delay(delay, clock, ct)`), `FakeTimeProvider.Advance()` in tests. No `Thread.Sleep` in tests.
- **Test the loop body, not the loop.** Make the per-tick work a method (`PollOnce()`) and unit-test it; keep the `while` trivially small.
- **Channels in tests:** write items, `Complete()` the writer, then await the consumer. A test that never completes the writer hangs forever, so add a timeout (`[Fact(Timeout = 5000)]` works for async tests in xUnit).
- **Stress tests** for actors and locks: 10,000 concurrent `AddAsync` calls, then assert count and no duplicates.
- **Deadlock diagnosis:** pause in the debugger and open the Parallel Stacks window, or capture a dump with `dotnet-dump` and run `clrstack -all` ([[Debugging Techniques]], [[Bug Triage Repro and Crash Dumps]]).

Not run — check before use.
```csharp
[Fact]
public async Task Concurrent_adds_never_duplicate()
{
    await using var actor = new QueueActor(new InMemoryQueueStore());
    var track = new Track(TrackId.New(), "Lo-fi beats");

    var results = await Task.WhenAll(Enumerable.Range(0, 100).Select(_ => Task.Run(() => actor.AddAsync(track))));

    Assert.Equal(1, results.Count(r => r.IsSuccess));
    Assert.Single(await actor.SnapshotAsync());
}
```

## Other languages, briefly

- **TypeScript (Tauri/Electron front ends, Raycast-style extensions):** one event loop, so `await` never runs in parallel. CPU work goes to Web Workers or Node worker threads. Races come from interleaved awaits, not threads. Use `AbortController` as the cancellation token.
- **Rust (Tauri back end):** the compiler enforces `Send`/`Sync`. Async uses an executor (Tauri bundles Tokio). Channels (`tokio::sync::mpsc`) and an actor-per-task design are idiomatic. Don't block an async executor thread, and use `spawn_blocking` for CPU or blocking IO. See [[Rust for App Developers]].
- **Luau (Roblox):** single-threaded scheduler with coroutines. `task.spawn`, `task.defer`, `task.delay`, `task.wait`. Yielding functions (DataStore calls, `WaitForChild`) are where interleaving happens, so re-check state after every yield. Parallel Luau (Actors with `task.desynchronize`) exists for CPU work but can't touch most of the DataModel while desynchronised.

Not run — check before use.
```typescript
// TS: the interleaved-await race and the fix
let latestQuery = 0;
async function search(q: string, signal: AbortSignal) {
  const id = ++latestQuery;
  const results = await api.search(q, { signal });
  if (id !== latestQuery) return;          // a newer search started while we awaited: drop stale result
  render(results);
}
```

Not run — check before use.
```lua
-- Luau: state can change across a yield
local function grantReward(player: Player)
    local profile = Profiles[player]
    if not profile then return end
    local ok, bonus = pcall(fetchBonusAsync, player.UserId)   -- yields
    if Profiles[player] ~= profile then return end            -- player left while we waited
    profile.Data.Coins += if ok then bonus else 0
end
```

## Worked example

### Example notes app: search-as-you-type without freezes or stale results

**The bug report.** "Typing in search lags, and sometimes the results are for what I typed a moment ago." The v0.5 code ran a full parse-and-filter over every note on every keystroke, on the UI thread for short queries and on `Task.Run` for long ones, with no cancellation. Two searches could finish out of order, and the slower, older one overwrote the newer results.

**Before.**

Not run — check before use.
```csharp
// BEFORE: every keystroke starts a search; nothing cancels; last-to-finish wins
partial void OnQueryChanged(string value)
{
    _ = SearchAsync(value);                                       // fire-and-forget: exceptions vanish
}

private async Task SearchAsync(string q)
{
    var hits = await Task.Run(() => _notebook.Notes.Where(n => n.Matches(q)).ToList()); // races with itself
    Results.Clear();
    foreach (var h in hits) Results.Add(h);                       // stale results can land last
}
```

**Design.** Three rules from this note fix it: **one owner** (a single search pipeline, not one task per keystroke), **cancellation** (a new query cancels the old one), and **CPU work off the UI thread at the edge**. A bounded channel of capacity 1 with `DropOldest` gives "latest query wins" for free, and a short debounce avoids work while the user is still typing.

Not run — check before use.
```csharp
public sealed partial class SearchViewModel : ObservableObject, IAsyncDisposable
{
    private readonly Channel<string> _queries = Channel.CreateBounded<string>(
        new BoundedChannelOptions(1) { FullMode = BoundedChannelFullMode.DropOldest, SingleReader = true });
    private readonly CancellationTokenSource _life = new();
    private readonly Task _loop;
    private readonly ISearchIndex _index;                          // scoped to the open notebook

    public ObservableCollection<NoteRow> Results { get; } = [];
    [ObservableProperty] public partial string Query { get; set; } = "";

    public SearchViewModel(ISearchIndex index)
    {
        _index = index;
        _loop = RunAsync(_life.Token);                             // started once; owned by this VM
    }

    partial void OnQueryChanged(string value) => _queries.Writer.TryWrite(value); // never blocks

    private async Task RunAsync(CancellationToken life)
    {
        CancellationTokenSource? current = null;
        await foreach (var q in _queries.Reader.ReadAllAsync(life))
        {
            current?.Cancel();
            current = CancellationTokenSource.CreateLinkedTokenSource(life);
            var ct = current.Token;
            try
            {
                await Task.Delay(120, ct);                         // debounce
                var hits = await Task.Run(() => _index.Search(q, maxResults: 200, ct), ct); // CPU off UI
                ct.ThrowIfCancellationRequested();                 // a newer query arrived: drop these
                Results.Clear();                                   // back on the UI thread (captured context)
                foreach (var h in hits) Results.Add(h);
            }
            catch (OperationCanceledException) when (!life.IsCancellationRequested) { /* superseded */ }
        }
    }

    public async ValueTask DisposeAsync()
    {
        _queries.Writer.TryComplete();
        await _life.CancelAsync();
        try { await _loop; } catch (OperationCanceledException) { }
        _life.Dispose();
    }
}
```

Why it works: the loop is the **only** writer to `Results`; the channel drops queries the user typed past; cancellation stops the old CPU work (the index checks `ct` every few hundred notes); and disposal when the notebook closes ends the loop, so no search can complete after it is closed. Testing uses a fake index and `FakeTimeProvider` if the debounce is moved to `TimeProvider` ([[Testing MVVM View Models]]).

### Roblox game: the same race with `task.spawn`

Luau is single-threaded, but yielding calls (`DataStore:GetAsync`, `task.wait`, `InvokeServer`) create the same "older request finishes last" race. A per-player request counter is the Luau equivalent of cancelling the previous token.

Not run — check before use.
```lua
--!strict
local latest: { [Player]: number } = {}

local function loadLeaderboardFor(player: Player, page: number)
	local id = (latest[player] or 0) + 1
	latest[player] = id                                   -- newer request supersedes older ones
	local ok, data = pcall(fetchPage, page)               -- yields
	if latest[player] ~= id or not player.Parent then return end   -- superseded or player left
	if ok then Remotes.LeaderboardPage:FireClient(player, page, data) end
end

game:GetService("Players").PlayerRemoving:Connect(function(p) latest[p] = nil end)
```

The rule is the same in both languages: after any await or yield, re-check that the work is still wanted before touching shared state.

### Also applies to: a CLI that downloads many files

A command-line tool fetching 500 files is the "many IO items" row of the model table. `Parallel.ForEachAsync` with a bounded degree of parallelism, one shared `HttpClient`, and Ctrl+C wired to cancellation covers it.

Not run — check before use.
```csharp
using var cts = new CancellationTokenSource();
Console.CancelKeyPress += (_, e) => { e.Cancel = true; cts.Cancel(); };   // Ctrl+C = cooperative stop

using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(30) };
var failures = new ConcurrentBag<(Uri Url, string Error)>();
var done = 0;

try
{
    await Parallel.ForEachAsync(urls, new ParallelOptions { MaxDegreeOfParallelism = 8, CancellationToken = cts.Token },
        async (url, ct) =>
        {
            try
            {
                var target = Path.Combine(outDir, Path.GetFileName(url.LocalPath));
                await using (var src = await http.GetStreamAsync(url, ct))
                await using (var dst = File.Create(target + ".part"))
                    await src.CopyToAsync(dst, ct);
                File.Move(target + ".part", target, overwrite: true);             // no half-written files
            }
            catch (Exception e) when (e is HttpRequestException or IOException)
            {
                failures.Add((url, e.Message));                                   // keep going; report at the end
            }
            Console.Error.Write($"\r{Interlocked.Increment(ref done)}/{urls.Count}");
        });
}
catch (OperationCanceledException) { Console.Error.WriteLine("\nCancelled."); return 130; }

return failures.IsEmpty ? 0 : 2;   // exit code tells scripts whether anything failed
```

Eight concurrent requests is a polite default for someone else's server; expose it as `--parallel`. Progress goes to stderr so stdout stays clean for piping ([[CLI Tools Build Guide]], [[Template - .NET CLI Tool]]).

## The same models in TypeScript, Python and Luau

The work types and the "one owner per piece of state" rule are the same in every language; only the tools change.

| Work | C# / .NET | TypeScript (Node, browser) | Python (asyncio) | Luau (Roblox) |
|---|---|---|---|---|
| Wait on IO | `async`/`await` | `async`/`await` (single event loop) | `async`/`await` | Yielding calls (`GetAsync`, `HttpService`, `task.wait`) |
| CPU work off the main thread | `await Task.Run` at the UI edge | `worker_threads` / Web Workers | `asyncio.to_thread` (blocking IO), `ProcessPoolExecutor` (CPU, the GIL limits threads) | Parallel Luau Actors + `task.desynchronize` |
| Many IO items, bounded | `Parallel.ForEachAsync` | A concurrency limiter (below) | `asyncio.Semaphore` + `TaskGroup` | A worker count over a queue table |
| Periodic loop | `PeriodicTimer` | `setInterval` guarded against overlap, or a `while` + `await sleep` loop | `while True: ... await asyncio.sleep()` | `while ... do task.wait(n) end` in one owned thread, or `Heartbeat` accumulator |
| Stream with back-pressure | Bounded `Channel<T>` | Async iterator over a bounded queue | `asyncio.Queue(maxsize=n)` | A queue table with a max length and a drop policy |
| Cancellation | `CancellationToken` | `AbortController` / `AbortSignal` | Task cancellation, `asyncio.timeout()` | A generation counter or a `cancelled` flag checked after each yield |
| Contended state | Channel actor / `SemaphoreSlim` | Serialize per key with a promise chain | `asyncio.Lock` per key | Per-key queue (below); state re-checked after yields |
| Timeout | `CancelAfter`, `WaitAsync` | `AbortSignal.timeout(ms)` | `asyncio.timeout(s)` (3.11+) | `task.delay` + flag, or a timed `Promise` library |

The big difference: **TypeScript, Python asyncio and Luau run your code on one thread**, so two pieces of code never run at the same instant. The races are **interleavings at `await` or yield points**: state read before an `await` may be stale after it. The fix is the same everywhere: re-check after the await, serialize per key, or give the state one owner.

### TypeScript: bounded concurrency, timeouts and per-key serialization

Not run — check before use. (Node 20+ for `AbortSignal.any`; `AbortSignal.timeout` since Node 17.3.)
```ts
// core/concurrency.ts — no dependencies

/** Run `fn` over items with at most `limit` in flight. Preserves result order. Stops early if aborted. */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, signal: AbortSignal) => Promise<R>,
  signal?: AbortSignal,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let next = 0;
  const controller = new AbortController();
  const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;

  async function worker(): Promise<void> {
    while (next < items.length && !combined.aborted) {
      const index = next++;                       // safe: single-threaded, no await between read and write
      try {
        results[index] = { status: "fulfilled", value: await fn(items[index], combined) };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/** Serialize async work per key (per guild, per user, per document); different keys still run in parallel. */
export class KeyedQueue {
  private tails = new Map<string, Promise<unknown>>();

  run<T>(key: string, task: () => Promise<T>): Promise<T> {
    const prev = this.tails.get(key) ?? Promise.resolve();
    const result = prev.then(task, task);                     // run after the previous task, even if it failed
    const tail = result.catch(() => undefined);
    this.tails.set(key, tail);
    void tail.finally(() => { if (this.tails.get(key) === tail) this.tails.delete(key); });
    return result;
  }
}

/** fetch with a per-call timeout that also respects an outer cancel signal. */
export function fetchWithTimeout(url: string, ms: number, outer?: AbortSignal, init: RequestInit = {}) {
  const signals = [AbortSignal.timeout(ms), ...(outer ? [outer] : [])];
  return fetch(url, { ...init, signal: AbortSignal.any(signals) });
}
```

`KeyedQueue` fixes the classic bot race: two "claim daily reward" button clicks from the same user arrive together, both read "not claimed yet" before either writes, and the user is paid twice. Wrap the handler body in `queue.run(userId, ...)` (or, better, make the database do it with a conditional update; see below). With several shards or processes, an in-memory queue is not enough; use a database constraint or row lock.

**CPU work** (image resizing, parsing a 200 MB file, hashing) blocks the event loop and freezes every other request or interaction. Move it to a worker:

Not run — check before use.
```ts
// infra/hashWorker.ts — run CPU work in a worker thread (Node)
import { Worker } from "node:worker_threads";

export function sha256InWorker(path: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      `const { parentPort, workerData } = require("node:worker_threads");
       const { createHash } = require("node:crypto");
       const { createReadStream } = require("node:fs");
       const h = createHash("sha256");
       createReadStream(workerData).on("data", c => h.update(c))
         .on("end", () => parentPort.postMessage(h.digest("hex")))
         .on("error", e => { throw e; });`,
      { eval: true, workerData: path },
    );
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", (code) => code !== 0 && reject(new Error(`worker exited ${code}`)));
  });
}
```

For many such jobs, keep a small pool of long-lived workers rather than one per call (a library such as Piscina does this; check maintenance before adopting).

### Python asyncio: TaskGroup, Semaphore, bounded queues

Not run — check before use. (Python 3.11+ for `TaskGroup` and `asyncio.timeout`; `httpx` for async HTTP.)
```python
# downloads.py — bounded concurrent downloads with timeouts and clean cancellation
import asyncio
from pathlib import Path

import httpx

async def download_all(urls: list[str], out_dir: Path, parallel: int = 8) -> list[tuple[str, str]]:
    out_dir.mkdir(parents=True, exist_ok=True)
    limit = asyncio.Semaphore(parallel)
    failures: list[tuple[str, str]] = []

    async with httpx.AsyncClient(timeout=httpx.Timeout(30.0), follow_redirects=True) as client:

        async def one(url: str) -> None:
            async with limit:
                target = out_dir / url.rsplit("/", 1)[-1]
                part = target.with_suffix(target.suffix + ".part")
                try:
                    async with asyncio.timeout(120):                 # whole-file deadline
                        async with client.stream("GET", url) as resp:
                            resp.raise_for_status()
                            with part.open("wb") as fh:           # small blocking writes are fine here
                                async for chunk in resp.aiter_bytes(1 << 16):
                                    fh.write(chunk)
                    part.replace(target)                          # atomic: no half-written files
                except (httpx.HTTPError, TimeoutError, OSError) as e:
                    part.unlink(missing_ok=True)
                    failures.append((url, f"{type(e).__name__}: {e}"))

        async with asyncio.TaskGroup() as tg:     # if this task is cancelled (Ctrl+C), all children are cancelled
            for url in urls:
                tg.create_task(one(url))
    return failures
```

`TaskGroup` cancels the remaining tasks if one raises an unexpected exception and re-raises it as an `ExceptionGroup`; expected per-item failures are caught inside `one()` so one bad URL does not stop the batch. With `asyncio.gather`, a failure leaves the other tasks running unless `return_exceptions=True` is used; prefer `TaskGroup` in new code.

A bounded producer/consumer with graceful shutdown:

Not run — check before use.
```python
# pipeline.py — asyncio.Queue with maxsize gives back-pressure: put() waits when consumers fall behind
import asyncio

SENTINEL = object()

async def producer(queue: asyncio.Queue, items) -> None:
    for item in items:
        await queue.put(item)                   # waits when the queue is full
    await queue.put(SENTINEL)

async def consumer(queue: asyncio.Queue, handle, workers_left: list[int]) -> None:
    while True:
        item = await queue.get()
        try:
            if item is SENTINEL:
                workers_left[0] -= 1
                if workers_left[0] > 0:
                    await queue.put(SENTINEL)   # pass the stop signal to the next worker
                return
            await handle(item)
        finally:
            queue.task_done()

async def run(items, handle, workers: int = 4, maxsize: int = 100) -> None:
    queue: asyncio.Queue = asyncio.Queue(maxsize=maxsize)
    left = [workers]
    async with asyncio.TaskGroup() as tg:
        tg.create_task(producer(queue, items))
        for _ in range(workers):
            tg.create_task(consumer(queue, handle, left))
```

Python 3.13 added `Queue.shutdown()`, which replaces the sentinel dance; use it when the minimum Python version allows (**check** the 3.13 docs for the exact semantics).

**Blocking calls in async code** are the most common Python bot bug: `requests.get`, `time.sleep`, synchronous database drivers or heavy CPU inside an `async def` freeze the whole event loop, so the bot stops responding to every server for that duration. Use async libraries, or `await asyncio.to_thread(blocking_fn, ...)` for blocking IO, and a process pool for CPU-heavy work.

### Luau: one owner per key across yields

Roblox servers run Luau on one thread, but any yield (DataStore, HTTP, `task.wait`, `InvokeClient`) lets other code run. Two remote calls from the same player can interleave around a yield and both pass a check. Serialize work per player with a tiny queue:

Not run — check before use.
```lua
--!strict
-- shared/KeyedQueue.luau — run functions one at a time per key; different keys interleave freely
local KeyedQueue = {}
KeyedQueue.__index = KeyedQueue

export type KeyedQueue = typeof(setmetatable({} :: { _queues: { [any]: { () -> () } }, _running: { [any]: boolean } }, KeyedQueue))

function KeyedQueue.new(): KeyedQueue
	return setmetatable({ _queues = {}, _running = {} }, KeyedQueue)
end

function KeyedQueue.run(self: KeyedQueue, key: any, fn: () -> ())
	local q = self._queues[key]
	if not q then
		q = {}
		self._queues[key] = q
	end
	table.insert(q, fn)
	if self._running[key] then return end      -- the active runner will pick it up
	self._running[key] = true
	task.spawn(function()
		while #q > 0 do
			local job = table.remove(q, 1) :: () -> ()
			local ok, err = pcall(job)
			if not ok then warn(`[KeyedQueue] job for {tostring(key)} failed: {err}`) end
		end
		self._running[key] = nil
		self._queues[key] = nil
	end)
end

return KeyedQueue
```

Not run — check before use.
```lua
-- server/Services/ShopService.luau — purchases for one player never interleave
local queue = KeyedQueue.new()

Net.BuyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown)
	if typeof(itemId) ~= "string" then return end
	queue:run(player, function()
		local profile = DataService.get(player)
		if not profile then return end
		local price = ShopConfig.prices[itemId]
		if not price or profile.Data.Coins < price then return end
		profile.Data.Coins -= price                    -- check and spend with no yield in between
		table.insert(profile.Data.Inventory, itemId)
		InventorySyncService.push(player, { [itemId] = true }, nil)
	end)
end)
```

Inside each job, keep the check and the write **without a yield between them**; the queue protects across jobs, not inside a job that yields halfway. Clear per-player queues on `PlayerRemoving` if jobs can be long-lived. **Parallel Luau** (Actors, `task.desynchronize`, `task.synchronize`) is for CPU-heavy work such as pathfinding grids or procedural generation; most DataModel writes must happen in the synchronized phase ([[Performance, Streaming and Mobile]]).

### Let the database settle races when it can

In-process locks only protect one process. For anything that runs on several shards, servers or instances, make the **storage** reject the second writer:

Not run — check before use.
```sql
-- Daily reward: the UPDATE only succeeds once per day per user, no matter how many processes race
UPDATE users
SET coins = coins + 100, last_daily = now()
WHERE id = $1 AND (last_daily IS NULL OR last_daily < now() - interval '24 hours')
RETURNING coins;
-- 0 rows returned = already claimed; tell the user, do not retry
```

Roblox's equivalent is `UpdateAsync` (the transform function sees the current value) plus session locking ([[DataStores, Session Locking and ProfileStore]]). Unique constraints, conditional updates and idempotency keys beat locks for correctness across processes ([[Webhooks Receiving and Sending Reliably]]).

## What great looks like

- [ ] Every long-running loop, queue and background task has one named owner that starts it, stops it and handles its errors.
- [ ] Every queue is bounded with a deliberate full-behaviour (wait, drop oldest, drop newest), written next to it.
- [ ] Every slow operation accepts cancellation and has a timeout; shutdown finishes within a few seconds.
- [ ] No blocking calls on UI threads or event loops (checked by analyzers or lint rules where available).
- [ ] Concurrency limits are explicit numbers with a comment on why (API rate limit, CPU count, politeness).
- [ ] Races that matter across processes are settled by storage (conditional updates, unique keys, session locks), not by in-memory locks.
- [ ] Tests cover the interleaving that matters (two concurrent claims, stale result after a newer request) with fake time, not sleeps.

## Telling an AI agent to keep concurrency safe

```markdown
## Concurrency rules
- Never block: no .Result/.Wait() (C#), no requests/time.sleep/sync DB calls inside async def (Python),
  no CPU-heavy loops on the Node event loop or Roblox Heartbeat. Use async APIs, to_thread, workers or Actors.
- Every new loop or background task needs: an owner, a cancellation path, per-iteration error handling, and a
  shutdown test or note.
- Every new queue is bounded. State the limit and what happens when full.
- Parallelism limits are named constants with a reason (e.g. MAX_PARALLEL_DOWNLOADS = 8 // polite to the host).
- After any await/yield, re-check that the state you read is still valid before writing.
- Double-click / double-submit / two shards: make the write idempotent or conditional in storage.
- Fire-and-forget is not allowed without an error handler that logs.
```

### Common AI mistakes with concurrency

| Mistake | Symptom | Fix |
|---|---|---|
| `Promise.all(urls.map(fetch))` over 5,000 URLs | Socket exhaustion, rate-limit bans, memory spike | `mapLimit` with a named limit |
| `asyncio.gather(*tasks)` without error handling | One failure cancels nothing and loses others' errors, or crashes the batch | `TaskGroup` with per-item handling |
| `time.sleep` / `requests` inside discord.py handlers | Bot freezes for everyone | `asyncio.sleep`, `httpx.AsyncClient`, `to_thread` |
| `setInterval(async () => ...)` with slow bodies | Overlapping runs, double processing | `while` loop with `await sleep` after each run |
| Check-then-act across an `await` (`if (!claimed) { await save(); }`) | Double rewards, duplicate rows | Per-key serialization or a conditional write |
| `task.spawn` per item with no limit in Roblox | Thousands of threads, budget exhaustion | Worker count over a queue |
| Swallowing cancellation (`catch { }` around awaited work) | Shutdown hangs; cancelled work keeps running | Re-raise cancellation; catch specific errors only |

## Pitfalls

- **`.Result` / `.Wait()` on the UI thread.** Fix: async all the way up.
- **`async void` methods that aren't event handlers.** Fix: return `Task`; use `AsyncRelayCommand`.
- **Unbounded channels or `ConcurrentQueue` fed by a fast producer.** Fix: bounded channel with explicit `FullMode`.
- **Touching UI objects from a pool thread.** Fix: marshal via the dispatcher, or move the data, not the control.
- **Lock held across IO or a callback into unknown code.** Fix: copy what you need inside the lock, act outside it.
- **Forgetting `Writer.Complete()`**, so consumers wait forever.
- **`Task.Run` wrapping async IO** (`Task.Run(async () => await http...)`) — wastes a thread hop for nothing.
- **Shared `Random` across threads** on old code. Use `Random.Shared` (thread-safe) or `RandomNumberGenerator` for secrets.
- **In-memory locks in a multi-process deployment** (sharded bot, several web instances, many Roblox servers). Fix: conditional writes, unique constraints, session locks.
- **CPU work on a single-threaded loop** (Node event loop, Python asyncio loop, Roblox Heartbeat). Fix: workers, process pools, Parallel Luau or spreading work over frames.
- **Unbounded `Promise.all` / `gather` / `task.spawn` fan-out.** Fix: explicit limits.

## Checklist

- [ ] No `.Result`, `.Wait()` or `GetAwaiter().GetResult()` in UI or view model code.
- [ ] Every long async method takes a `CancellationToken` and passes it down.
- [ ] Every queue is bounded or has a documented reason not to be.
- [ ] Background loops catch per-iteration exceptions and log them.
- [ ] Each piece of shared mutable state has one named owner (thread, actor or lock).
- [ ] Core library code uses `ConfigureAwait(false)`.
- [ ] Shutdown drains or cancels background work within a few seconds.

## Quick reference

| API | Since | Note |
|---|---|---|
| `PeriodicTimer` | .NET 6 | No overlapping ticks |
| `Parallel.ForEachAsync` | .NET 6 | Bounded async parallelism |
| `TimeProvider`, `Task.Delay(TimeSpan, TimeProvider, CancellationToken)` | .NET 8 | Testable time |
| `System.Threading.Lock` | .NET 9 | Faster `lock` |
| `Channel.CreateBounded` / `BoundedChannelFullMode` | .NET Core 3.0 | `Wait`, `DropNewest`, `DropOldest`, `DropWrite` |
| `IAsyncEnumerable<T>` + `[EnumeratorCancellation]` | C# 8 | Pull streams |
| `CancellationTokenSource.CreateLinkedTokenSource`, `CancelAfter` | – | Combine user cancel + shutdown + timeout |

## FAQ

**When should I use `Task.Run`?**
At the UI edge, to move CPU-bound work off the UI thread. Not inside library or Core code, and never to "make IO async"; IO is already async with the right APIs.

**Should Core code use `ConfigureAwait(false)`?**
Yes in library/Core code that never touches UI. In view models and code-behind, leave it out so you return to the UI thread.

**Is `async void` ever OK?**
Only for event handlers (WPF/WinUI events, `RelayCommand` handlers are already `Task`-based). Wrap the body in try/catch, because an exception in `async void` goes to the dispatcher and can crash the app.

**`lock` or `SemaphoreSlim`?**
`lock` (or the .NET 9+ `System.Threading.Lock` type) for short synchronous sections; `SemaphoreSlim(1,1)` when you must await inside. If many callers contend, switch to a channel actor that owns the state.

**Which `BoundedChannelFullMode` should I pick?**
`Wait` when every item matters (file changes to sync), `DropOldest` when only the latest matters (search queries, sensor readings), `DropWrite` when new work is optional. Decide per channel and write it in a comment.

**How do I run a polling loop for game detection?**
`BackgroundService` plus `PeriodicTimer`, with the token from host shutdown. Better: event-driven detection with a slow poll as backup ([[Game Detection and Per-Game Profiles]]).

**How do I test async code with delays?**
Inject `TimeProvider` and use `FakeTimeProvider` from `Microsoft.Extensions.TimeProvider.Testing` to advance time in the test instead of sleeping.

**Does Roblox have threads?**
Scripts run on one thread by default; `task.spawn` creates coroutines that interleave at yields. Parallel Luau (Actors) adds real parallelism for specific workloads, with restrictions on what can be touched in parallel phases. See [[Performance, Streaming and Mobile]] and [[Luau Language Essentials]].

**If Node and Python asyncio are single-threaded, why do they have races?**
Because code interleaves at every `await`. A check before an `await` and a write after it can be separated by any number of other handlers. Re-check after awaits, serialize per key, or push the check into a conditional write.

**How many concurrent requests should a bot or CLI make?**
Start at 4–8 per remote host, respect documented rate limits and `Retry-After`, and make the number configurable. Discord's libraries handle Discord's own rate limits; your outgoing calls to other APIs are your responsibility ([[Error Handling Result Types and Resilience]]).

## Unverified / changes fast

- `PeriodicTimer(TimeSpan, TimeProvider)` overload and `System.Linq.AsyncEnumerable` in the .NET 10 BCL are from memory.
- Low-level hook timeout value.
- Thread-pool injection rate is an implementation detail that changes between runtime versions.
- *(Added 2026-12-01, from memory, not run)* `AbortSignal.any` availability (Node 20+, modern browsers); Python `asyncio.Queue.shutdown()` (3.13); `TaskGroup`/`asyncio.timeout` semantics (3.11+); httpx streaming API; Roblox Parallel Luau restrictions.

## Real-world references

- [[Reading List - Books for App and Game Developers]] — *Concurrency in C# Cookbook* (Stephen Cleary), the companion to this note.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — debounce/throttle, token buckets, timer wheels and backoff with jitter.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — Zed and VS Code: keeping the UI thread free by moving work to other threads and processes.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — retry storms and unbounded queues feature in several of the outages listed.
- Stephen Toub, "ConfigureAwait FAQ" — https://devblogs.microsoft.com/dotnet/configureawait-faq/
- Stephen Toub, "An Introduction to System.Threading.Channels" — https://devblogs.microsoft.com/dotnet/an-introduction-to-system-threading-channels/
- Microsoft Learn, "Asynchronous programming with async and await" — https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/
- Python docs, "Coroutines and Tasks" (TaskGroup, timeouts) — https://docs.python.org/3/library/asyncio-task.html
- Node.js docs, `worker_threads` and `AbortSignal` — https://nodejs.org/api/worker_threads.html
- Roblox Creator Docs, "Parallel Luau" — https://create.roblox.com/docs/scripting/multithreading

## Sources

- https://devblogs.microsoft.com/dotnet/configureawait-faq/ — ConfigureAwait guidance, checked 2026-11.
- https://learn.microsoft.com/zh-cn/dotnet/api/system.threading.channels.boundedchanneloptions.fullmode — FullMode behaviour.
- https://source.dot.net/System.Threading.Channels/System/Threading/Channels/BoundedChannelFullMode.cs.html — the four enum values.
- https://www.etteplan.com/stories/comparing-net-virtual-actor-frameworks — listed in search results, not opened.
- https://best-of-web.builder.io/library/asynkron/protoactor-dotnet — secondary summary of Proto.Actor.

## Related

- [[IPC and Background Workers]] — hosted services and other processes
- [[Event-Driven Design Inside an App]] — notifications, channels as event streams, Rx
- [[Error Handling Result Types and Resilience]] — timeouts, retries, cancellation vs failure
- [[State Machines for Apps and Games]] — async races solved by explicit states
- [[Testing MVVM View Models]] · [[Profiling CPU and Memory]] · [[Debugging Techniques]]
- [[JavaScript Runtimes - Node, Bun and Deno]] · [[Python for Tools and Automation]] — runtime details for the TS/Python sections
- [[DataStores, Session Locking and ProfileStore]] — cross-server races in Roblox
- [[Software Architecture MOC]]
- [[Background Scheduling and Timers in Client Apps]] — one scheduler, missed-run policies, sleep/resume
- [[Pipelines and Middleware Architecture]] — bounded staged pipelines and middleware chains
