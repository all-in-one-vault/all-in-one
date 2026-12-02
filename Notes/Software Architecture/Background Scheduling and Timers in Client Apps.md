---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, scheduling, timers, background-work, power]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "How to design scheduled and periodic work inside desktop apps, browser extensions, bots and Roblox games: one scheduler that owns all timers, monotonic vs wall clocks, an explicit missed-run policy, sleep/resume and power awareness, persisted next-due times, jitter and single-flight, with C#, TypeScript, Python and Luau code."
use-when: ["an app needs to do something every N minutes, daily at a time, or after a delay", "a timer fires twice, never fires, or fires 40 times after the laptop wakes", "building update checks, backup reminders, sync polling, daily rewards or timed events", "a tray app or extension drains battery or keeps the CPU awake", "deciding between in-app timers, OS schedulers and server-side jobs"]
stack: [csharp, dotnet, typescript, electron, chrome-extension, python, luau, roblox]
level: intermediate
---

# Background Scheduling and Timers in Client Apps

> [!summary] TL;DR
> - **One scheduler owns every timer.** Features register jobs (`id`, schedule, missed-run policy, handler); they never create their own `Timer`, `setInterval` or `while true do task.wait() end` loops. That gives one place for logging, pausing, power awareness and tests.
> - **Use a monotonic clock for "how long since" and the wall clock for "what time is it".** Durations from `DateTime.Now` or `Date.now()` break when the user changes the clock, on DST jumps and after sleep. In .NET use `TimeProvider` (.NET 8+) so tests can fake time.
> - **Every job states a missed-run policy:** `Skip`, `RunOnce` (coalesce), or `RunAll` (rarely right). After sleep, a 5-minute poll that missed 96 runs should run **once**, not 96 times.
> - **Persist `nextDueUtc`, not "last ran + interval in memory".** A daily job in an app that restarts every evening otherwise never runs.
> - **Add jitter and single-flight.** Randomise network polls by about ±10–20 % so a fleet of clients does not stampede your server, and never let a slow run overlap the next tick.
> - **Pick the right home:** in-app scheduler for work that only matters while the app runs; OS scheduler (Task Scheduler, launchd, systemd timers, `chrome.alarms`) when it must run while the app is closed; a server job ([[Background Jobs and Queues]]) when it must run for every user regardless of devices.

## Use this note when

- A feature says "every", "daily", "after", "remind", "poll", "refresh", "expire" or "reset".
- A bug report says "it stopped checking for updates", "it fired a burst after I opened my laptop", "the daily reward reset twice" or "battery drain".
- You are reviewing AI-written code that scatters `Task.Delay` loops, `setInterval` calls or `while true` loops across features.
- **Read instead:** [[Background Jobs and Queues]] for server-side job queues and cron, [[Background Work on iOS and Android]] for mobile OS limits (WorkManager, BGTaskScheduler), [[IPC and Background Workers]] for running work in a separate process, [[Concurrency Models - .NET, TypeScript, Python and Luau]] for async plumbing, [[Tray Startup Single Instance and Hotkeys]] for launching at login.

## The kinds of scheduled work

Most "timer" code in client apps is one of six shapes. Naming the shape picks the clock and the missed-run policy for you.

| Shape | Example | Clock | Usual missed-run policy | Persist next due? |
|---|---|---|---|---|
| **Tick** (high frequency, UI or game) | FPS overlay refresh 4×/s, game loop, animation | Monotonic / frame time | Skip (never catch up) | No |
| **Poll** (medium frequency, network or device) | Sync every 5 min, GPU temperature every 2 s, inbox check | Monotonic + jitter | RunOnce on resume | No (start fresh) |
| **Deadline** (once, after a delay) | Auto-lock after 5 min idle, clipboard clear after 30 s, toast hide | Monotonic | Run immediately if overdue | Sometimes (security deadlines: yes) |
| **Calendar** (wall-clock time) | Daily backup at 02:00, weekly report Monday 09:00, daily reward reset at 00:00 UTC | Wall clock, explicit time zone | RunOnce (coalesce) | Yes |
| **Interval since last success** | Update check every 24 h, licence revalidation every 7 days | Wall clock (UTC) persisted | RunOnce when overdue | Yes, `lastSuccessUtc` |
| **Debounce / throttle** | Save 1 s after the last keystroke, search-as-you-type | Monotonic | n/a (latest wins) | No |

Rules of thumb:
- If the user would say "at 2 am" or "every day", it is **calendar** work. Store the time zone with the schedule.
- If the user would say "every 5 minutes while it's open", it is a **poll**. Nobody cares about the 03:15 run that the laptop slept through.
- If missing the job is a **security** problem (auto-lock, clear clipboard, wipe a temp key), treat it as a deadline that runs immediately when overdue, and also run it on suspend. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] and [[Secure Clipboard and Auto-Clear]].

## Clocks: monotonic vs wall

| Need | .NET | TypeScript / JS | Python | Luau (Roblox) |
|---|---|---|---|---|
| Elapsed time, timeouts | `TimeProvider.GetTimestamp()` / `GetElapsedTime`, `Stopwatch` | `performance.now()` | `time.monotonic()` | `os.clock()` (CPU time; for elapsed game time prefer `time()` / `workspace:GetServerTimeNow()` differences) |
| Current instant (UTC) | `TimeProvider.GetUtcNow()` | `Date.now()` | `datetime.now(timezone.utc)` | `os.time()` (UTC seconds), `DateTime.now()` |
| Local calendar maths | `TimeZoneInfo.ConvertTime` | `Temporal` where available, else a library such as `date-fns-tz` (**unverified** which runtimes ship Temporal unflagged) | `zoneinfo.ZoneInfo` | `DateTime:ToLocalTime()` on the client only |
| Fakeable in tests | `FakeTimeProvider` (Microsoft.Extensions.TimeProvider.Testing) | Vitest/Jest fake timers | `freezegun` / `time-machine`, or inject a clock | Inject a `now` function |

Facts worth remembering:
- **Wall clocks jump.** NTP corrections, the user changing the time, DST, VM snapshot restore. A duration computed as `wallEnd - wallStart` can be negative or hours long.
- **Monotonic clocks may or may not advance during sleep.** On Windows, `Stopwatch`/QPC keeps counting through sleep in practice; in browsers `performance.now()` behaviour across sleep varies by engine (**unverified**, test on target platforms). So after a resume event, **re-evaluate schedules against the wall clock**, do not trust the monotonic delta alone.
- **Timers are not precise.** Windows timer resolution defaults to about 15.6 ms; browsers clamp nested `setTimeout` to at least 4 ms and throttle background tabs to around once per second or less (intensive throttling can reach once a minute in Chrome for long-hidden tabs). Design jobs so they tolerate being late.
- See [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] for the wider list of time traps.

## Missed-run policies

Every job definition names one. If the code cannot say which policy applies, the job is underspecified.

| Policy | Behaviour after the app was asleep, closed or busy | Use for |
|---|---|---|
| `Skip` | Drop missed runs; next run at the next normal slot | Ticks, UI refresh, telemetry samples |
| `RunOnce` (coalesce) | If one or more runs were missed, run **once** now, then resume the normal cadence | Polls, sync, update checks, daily jobs, reminders |
| `RunAll` | Run every missed occurrence in order | Rare: per-day accounting where each day must produce a record (prefer making the job compute "all days since last success" in one run instead) |
| `RunIfWithin(window)` | Run once if the miss is younger than the window, else skip | "Remind me at 09:00" (a reminder at 17:00 is noise), stand-up notifications |

`RunAll` loops are the usual source of "40 notifications after I opened my laptop". Prefer `RunOnce` with a handler that knows how to catch up (for example "back up everything changed since `lastSuccessUtc`").

## Sleep, resume and power

Client devices sleep, hibernate, go on battery, enter Modern Standby, and get their lids closed mid-download. The scheduler should hear about this once and tell every job.

| Platform | Suspend/resume signal | Power / battery signal | Notes |
|---|---|---|---|
| Windows (.NET, WPF/WinUI/tray) | `Microsoft.Win32.SystemEvents.PowerModeChanged` (`Suspend`, `Resume`, `StatusChange`); for services, `PowerRegisterSuspendResumeNotification` or `ServiceBase.OnPowerEvent` | `SystemInformation.PowerStatus` (WinForms), `Windows.System.Power.PowerManager` (WinRT: `EnergySaverStatus`, `PowerSupplyStatus`) | `SystemEvents` needs a message pump; in a pure console host use the Win32 notification API |
| Electron | `powerMonitor` events `suspend`, `resume`, `lock-screen`, `unlock-screen`, `on-ac`, `on-battery` | `powerMonitor.isOnBatteryPower()` | Only usable after `app.ready` |
| Chrome MV3 extension | No timers survive the service worker shutting down; use `chrome.alarms` | `chrome.idle.onStateChanged` (`active`, `idle`, `locked`) | Per the Chrome docs page checked 2026-12-01: alarms keep running while the device sleeps but do not wake it; a missed alarm fires once on wake and a repeating alarm then reschedules from the wake time. |
| macOS (Swift/Kotlin companions) | `NSWorkspace.willSleepNotification` / `didWakeNotification` | `ProcessInfo.isLowPowerModeEnabled` | Use `NSBackgroundActivityScheduler` for deferrable work |
| Linux desktop | logind `PrepareForSleep` D-Bus signal | UPower D-Bus | systemd timers with `Persistent=true` catch up after downtime |
| Roblox | Servers do not sleep; servers shut down (`game:BindToClose`) | n/a | Players leave mid-timer; persist deadlines in DataStores, not in `task.delay` |
| Discord bot / server process | Process restarts and deploys are the "sleep" | n/a | Persist schedules (DB) and reload on start |

Power-aware rules:
- On **battery or energy saver**, stretch poll intervals (for example ×3) and skip optional work such as thumbnail generation.
- On **suspend**, run security deadlines now (lock vault, clear clipboard), cancel in-flight network calls cleanly, and record nothing else.
- On **resume**, wait a few seconds for the network to come back (or for a connectivity change event), then evaluate every job once with `RunOnce` semantics. Do not fire them all in the same millisecond; stagger by a second or two.

## Persisted schedules

For calendar and "interval since last success" jobs, store state outside memory:

```json
{
  "schemaVersion": 1,
  "jobs": {
    "update-check":   { "lastSuccessUtc": "2026-11-30T08:12:44Z", "nextDueUtc": "2026-12-01T08:12:44Z", "failures": 0 },
    "nightly-backup": { "lastSuccessUtc": "2026-11-30T02:00:31Z", "nextDueUtc": "2026-12-01T02:00:00Z", "failures": 0 }
  }
}
```

- Write it atomically (temp file + rename), see [[Local Data Storage and Encryption]].
- Store **UTC instants** plus, for calendar jobs, the **IANA time zone ID** and local time ("02:00 Europe/London"). Recompute `nextDueUtc` from the rule each time; never add 24 h to the last instant (DST makes days 23 or 25 hours long).
- Keep a `failures` counter for backoff; reset it on success.
- When the schema changes, migrate it like any other local data ([[Local Data Migration and Versioned Formats]]).

## Jitter, backoff and single-flight

- **Jitter:** `delay = base × (1 + random(−0.15, +0.15))`. Without it, every client that installed the same release at the same minute polls together forever. For daily jobs at a fixed wall time, add a random offset of a few minutes per install (store it so it is stable).
- **Backoff after failure:** exponential with a cap, for example 1 min, 2, 4, 8 … max 1 h, plus jitter. Reset on success. The resilience mechanics are in [[Error Handling Result Types and Resilience]].
- **Single-flight:** if a run is still going when the next one is due, skip or queue one (never more than one pending). In .NET a `SemaphoreSlim(1,1)` with `WaitAsync(0)`; in TS a `running` promise guard; in Luau a `busy` flag per job.
- **Manual trigger:** "Check for updates now" should go through the scheduler (`RunNow(jobId)`) so single-flight and logging still apply.

## The scheduler design

```text
Feature modules ──register──▶ JobScheduler ◀── PowerMonitor (suspend/resume/battery)
                                 │  ▲
                     JobStateStore (nextDue, lastSuccess, failures)
                                 │
                       one timer: "wake me at the earliest nextDue"
```

- **One timer, not N.** The scheduler computes the earliest due job, sleeps until then (capped at, say, 60 s so it re-checks the wall clock regularly), runs due jobs, repeats. A wake-up every 60 s that does nothing costs microseconds; dozens of independent timers cost wake-ups and bugs.
- **Jobs are data plus a handler.** `JobDefinition { Id, Schedule, MissedRunPolicy, Jitter, RunOnBattery, Handler }`.
- **Handlers are cancellable** and receive a context (`CancellationToken`, `lastSuccessUtc`, `reason: Scheduled|Resume|Manual`).
- **Everything is logged**: `job=update-check reason=Resume late_by=7h12m duration=412ms result=ok`. That one line explains most "it didn't run" reports. See [[Observability Design for Desktop Apps]].
- **Composition:** register the scheduler once in the composition root ([[Composition Roots and Dependency Injection Design]]); features contribute `IJob` implementations.

## Code: C# scheduler with TimeProvider and power events

Not run — check before use. Targets .NET 10, `Microsoft.Extensions.Hosting`. Works in a WPF/WinUI tray app using the Generic Host.

```csharp
// Scheduling/JobDefinitions.cs
namespace MyApp.Scheduling;

public enum MissedRunPolicy { Skip, RunOnce, RunIfWithin }
public enum RunReason { Scheduled, Resume, Manual, Startup }

public abstract record Schedule
{
    public abstract DateTimeOffset NextAfter(DateTimeOffset utcNow, DateTimeOffset? lastSuccessUtc);

    public sealed record Every(TimeSpan Interval) : Schedule
    {
        public override DateTimeOffset NextAfter(DateTimeOffset utcNow, DateTimeOffset? last) =>
            last is null ? utcNow : last.Value + Interval;
    }

    public sealed record DailyAt(TimeOnly LocalTime, string TimeZoneId) : Schedule
    {
        public override DateTimeOffset NextAfter(DateTimeOffset utcNow, DateTimeOffset? last)
        {
            var tz = TimeZoneInfo.FindSystemTimeZoneById(TimeZoneId);
            var localNow = TimeZoneInfo.ConvertTime(utcNow, tz);
            var candidateDate = DateOnly.FromDateTime(localNow.DateTime);
            for (var i = 0; i < 3; i++)
            {
                var local = candidateDate.AddDays(i).ToDateTime(LocalTime);
                // Skip invalid local times (DST gap) by nudging forward one hour.
                if (tz.IsInvalidTime(local)) local = local.AddHours(1);
                var utc = TimeZoneInfo.ConvertTimeToUtc(local, tz);
                var candidate = new DateTimeOffset(utc, TimeSpan.Zero);
                if (candidate > (last ?? DateTimeOffset.MinValue) && candidate > utcNow.AddMinutes(-1))
                    return candidate;
            }
            throw new InvalidOperationException("No next occurrence found.");
        }
    }
}

public interface IJob
{
    string Id { get; }
    Schedule Schedule { get; }
    MissedRunPolicy MissedRun { get; }
    TimeSpan? MissedRunWindow => null;      // for RunIfWithin
    double JitterFraction => 0.0;           // 0.15 = ±15 %
    bool RunOnBattery => true;
    Task RunAsync(JobContext context, CancellationToken ct);
}

public sealed record JobContext(RunReason Reason, DateTimeOffset? LastSuccessUtc, TimeSpan LateBy);

public sealed record JobState(DateTimeOffset? LastSuccessUtc, DateTimeOffset NextDueUtc, int Failures);
```

```csharp
// Scheduling/JobScheduler.cs
using System.Collections.Concurrent;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace MyApp.Scheduling;

public interface IJobStateStore
{
    Task<IReadOnlyDictionary<string, JobState>> LoadAsync(CancellationToken ct);
    Task SaveAsync(string jobId, JobState state, CancellationToken ct);
}

public interface IPowerStatus { bool OnBattery { get; } }

public sealed class JobScheduler(
    IEnumerable<IJob> jobs,
    IJobStateStore store,
    IPowerStatus power,
    TimeProvider time,
    ILogger<JobScheduler> log) : BackgroundService
{
    private static readonly TimeSpan MaxSleep = TimeSpan.FromSeconds(60);
    private readonly Dictionary<string, IJob> _jobs = jobs.ToDictionary(j => j.Id);
    private readonly ConcurrentDictionary<string, JobState> _state = new();
    private readonly ConcurrentDictionary<string, SemaphoreSlim> _gates = new();
    private CancellationTokenSource _wakeCts = new();
    private volatile bool _resumePending;

    public void RunNow(string jobId) { _manual.Enqueue(jobId); Wake(); }
    public void NotifyResume() { _resumePending = true; Wake(); }
    private void Wake() => Volatile.Read(ref _wakeCts).Cancel();   // interrupts the current sleep
    private readonly ConcurrentQueue<string> _manual = new();

    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        var loaded = await store.LoadAsync(stop);
        var now = time.GetUtcNow();
        foreach (var job in _jobs.Values)
        {
            _state[job.Id] = loaded.TryGetValue(job.Id, out var s)
                ? s
                : new JobState(null, job.Schedule.NextAfter(now, null), 0);
        }

        while (!stop.IsCancellationRequested)
        {
            now = time.GetUtcNow();
            var reason = _resumePending ? RunReason.Resume : RunReason.Scheduled;
            _resumePending = false;

            while (_manual.TryDequeue(out var id) && _jobs.TryGetValue(id, out var manualJob))
                _ = RunJobAsync(manualJob, RunReason.Manual, TimeSpan.Zero, stop);

            var stagger = TimeSpan.Zero;
            foreach (var job in _jobs.Values)
            {
                var st = _state[job.Id];
                if (st.NextDueUtc > now) continue;

                var lateBy = now - st.NextDueUtc;
                if (!ShouldRun(job, lateBy))
                {
                    log.LogInformation("job={Job} skipped late_by={Late}", job.Id, lateBy);
                    await AdvanceAsync(job, st, success: false, skipped: true, stop);
                    continue;
                }
                if (!job.RunOnBattery && power.OnBattery) continue;

                // Stagger resume bursts so 10 jobs do not hit the network in the same ms.
                if (reason == RunReason.Resume) stagger += TimeSpan.FromSeconds(2);
                _ = RunJobAsync(job, reason, lateBy, stop, stagger);
            }

            var next = _state.Values.Select(s => s.NextDueUtc).DefaultIfEmpty(now + MaxSleep).Min();
            var sleep = next - time.GetUtcNow();
            if (sleep < TimeSpan.Zero) sleep = TimeSpan.FromMilliseconds(250);
            if (sleep > MaxSleep) sleep = MaxSleep;       // re-check the wall clock regularly
            var wake = new CancellationTokenSource();
            Interlocked.Exchange(ref _wakeCts, wake).Dispose();
            using var linked = CancellationTokenSource.CreateLinkedTokenSource(stop, wake.Token);
            try { await Task.Delay(sleep, time, linked.Token); }
            catch (OperationCanceledException) when (!stop.IsCancellationRequested) { /* woken early */ }
        }
    }

    private static bool ShouldRun(IJob job, TimeSpan lateBy) => job.MissedRun switch
    {
        MissedRunPolicy.Skip => lateBy < TimeSpan.FromSeconds(30),
        MissedRunPolicy.RunOnce => true,
        MissedRunPolicy.RunIfWithin => lateBy <= (job.MissedRunWindow ?? TimeSpan.FromMinutes(30)),
        _ => true,
    };

    private async Task RunJobAsync(IJob job, RunReason reason, TimeSpan lateBy, CancellationToken stop,
        TimeSpan delay = default)
    {
        var gate = _gates.GetOrAdd(job.Id, _ => new SemaphoreSlim(1, 1));
        if (!await gate.WaitAsync(0, stop)) { log.LogDebug("job={Job} still running, skip", job.Id); return; }
        try
        {
            if (delay > TimeSpan.Zero) await Task.Delay(delay, time, stop);
            var st = _state[job.Id];
            var started = time.GetTimestamp();
            var ok = false;
            try
            {
                await job.RunAsync(new JobContext(reason, st.LastSuccessUtc, lateBy), stop);
                ok = true;
            }
            catch (OperationCanceledException) when (stop.IsCancellationRequested) { return; }
            catch (Exception ex) { log.LogWarning(ex, "job={Job} failed", job.Id); }
            log.LogInformation("job={Job} reason={Reason} late_by={Late} duration={Dur}ms ok={Ok}",
                job.Id, reason, lateBy, time.GetElapsedTime(started).TotalMilliseconds, ok);
            await AdvanceAsync(job, st, ok, skipped: false, stop);
        }
        finally { gate.Release(); Wake(); }
    }

    private async Task AdvanceAsync(IJob job, JobState st, bool success, bool skipped, CancellationToken ct)
    {
        var now = time.GetUtcNow();
        JobState next;
        if (success || skipped)
        {
            var last = success ? now : st.LastSuccessUtc;
            var due = job.Schedule.NextAfter(now, success ? now : null);
            if (due <= now) due = now + TimeSpan.FromMinutes(1);
            next = new JobState(last, AddJitter(due, now, job.JitterFraction), 0);
        }
        else
        {
            var failures = st.Failures + 1;
            var backoff = TimeSpan.FromMinutes(Math.Min(60, Math.Pow(2, failures - 1)));
            next = st with { NextDueUtc = AddJitter(now + backoff, now, 0.2), Failures = failures };
        }
        _state[job.Id] = next;
        await store.SaveAsync(job.Id, next, ct);
    }

    private static DateTimeOffset AddJitter(DateTimeOffset due, DateTimeOffset now, double fraction)
    {
        if (fraction <= 0) return due;
        var span = due - now;
        var factor = 1 + (Random.Shared.NextDouble() * 2 - 1) * fraction;
        return now + TimeSpan.FromTicks((long)(span.Ticks * factor));
    }
}
```

Notes on the code:
- The loop sleeps with `Task.Delay(TimeSpan, TimeProvider, CancellationToken)` (.NET 8+) so `FakeTimeProvider` controls it, and `RunNow`/`NotifyResume` cancel a per-iteration `CancellationTokenSource` to wake it early. A wake that lands between the swap and the delay is caught on the next 60 s pass at worst.
- Jobs started with `_ = RunJobAsync(...)` are fire-and-forget by design; the gate stops overlap, and `ExecuteAsync` cancellation flows into each handler.
- `DailyAt` uses the **local time rule**, so DST changes keep the job at 02:00 local.

Wiring power events in a WPF/WinUI tray app:

```csharp
// Not run — check before use.
using Microsoft.Win32;

public sealed class WindowsPowerMonitor : IPowerStatus, IDisposable
{
    private readonly JobScheduler _scheduler;
    private readonly ISecurityDeadlines _security;   // lock vault, clear clipboard

    public WindowsPowerMonitor(JobScheduler scheduler, ISecurityDeadlines security)
    {
        _scheduler = scheduler; _security = security;
        SystemEvents.PowerModeChanged += OnPowerModeChanged;
    }

    public bool OnBattery =>
        System.Windows.Forms.SystemInformation.PowerStatus.PowerLineStatus == System.Windows.Forms.PowerLineStatus.Offline;

    private void OnPowerModeChanged(object? sender, PowerModeChangedEventArgs e)
    {
        switch (e.Mode)
        {
            case PowerModes.Suspend: _security.RunNow(); break;     // lock before sleep
            case PowerModes.Resume:  _scheduler.NotifyResume(); break;
        }
    }

    public void Dispose() => SystemEvents.PowerModeChanged -= OnPowerModeChanged;
}
```

Unit test with fake time (xUnit v3, `Microsoft.Extensions.TimeProvider.Testing`):

```csharp
// Not run — check before use.
[Fact]
public async Task Poll_that_missed_many_runs_runs_once_after_resume()
{
    var time = new FakeTimeProvider(DateTimeOffset.Parse("2026-12-01T08:00:00Z"));
    var job = new CountingJob("sync", new Schedule.Every(TimeSpan.FromMinutes(5)), MissedRunPolicy.RunOnce);
    var sut = SchedulerFactory.Create(time, job);
    await sut.StartAsync(CancellationToken.None);

    time.Advance(TimeSpan.FromHours(8));   // "laptop slept 8 hours"
    sut.NotifyResume();
    await job.WaitForRunsAsync(1, TimeSpan.FromSeconds(5));
    time.Advance(TimeSpan.FromSeconds(10));

    Assert.Equal(1, job.Runs);             // not 96
}
```

## Code: TypeScript (Electron main process)

Not run — check before use. Electron 3x+, Node 24+.

```ts
// scheduler.ts
import { powerMonitor } from "electron";

type MissedRunPolicy = "skip" | "runOnce";
export interface Job {
  id: string;
  everyMs: number;
  missed: MissedRunPolicy;
  jitter?: number;            // 0.15 = ±15 %
  runOnBattery?: boolean;
  run(ctx: { reason: "scheduled" | "resume" | "manual"; signal: AbortSignal }): Promise<void>;
}

interface JobState { nextDue: number; running?: Promise<void>; failures: number }

export class Scheduler {
  private state = new Map<string, JobState>();
  private timer: NodeJS.Timeout | undefined;
  private abort = new AbortController();

  constructor(private jobs: Job[], private now = () => Date.now()) {
    for (const j of jobs) this.state.set(j.id, { nextDue: this.now() + this.withJitter(j.everyMs, j), failures: 0 });
    powerMonitor.on("suspend", () => this.onSuspend());
    powerMonitor.on("resume", () => setTimeout(() => this.tick("resume"), 3000)); // let the network return
  }

  start() { this.tick("scheduled"); }
  stop() { clearTimeout(this.timer); this.abort.abort(); }
  runNow(id: string) { const j = this.jobs.find(x => x.id === id); if (j) void this.runJob(j, "manual"); }

  private onSuspend() {
    clearTimeout(this.timer);   // do not let a stale timer fire mid-suspend
  }

  private tick(reason: "scheduled" | "resume") {
    const now = this.now();
    let stagger = 0;
    for (const job of this.jobs) {
      const s = this.state.get(job.id)!;
      if (s.nextDue > now) continue;
      const lateBy = now - s.nextDue;
      if (job.missed === "skip" && lateBy > 30_000) { s.nextDue = now + this.withJitter(job.everyMs, job); continue; }
      if (job.runOnBattery === false && powerMonitor.isOnBatteryPower()) continue;
      const delay = reason === "resume" ? (stagger += 2000) : 0;
      setTimeout(() => void this.runJob(job, reason), delay);
      s.nextDue = now + job.everyMs;        // provisional, corrected after the run
    }
    const nextDue = Math.min(...[...this.state.values()].map(s => s.nextDue));
    const sleep = Math.max(250, Math.min(nextDue - this.now(), 60_000));
    this.timer = setTimeout(() => this.tick("scheduled"), sleep);
  }

  private async runJob(job: Job, reason: "scheduled" | "resume" | "manual") {
    const s = this.state.get(job.id)!;
    if (s.running) return;                  // single-flight
    const started = performance.now();
    s.running = job.run({ reason, signal: this.abort.signal });
    try {
      await s.running;
      s.failures = 0;
      s.nextDue = this.now() + this.withJitter(job.everyMs, job);
      console.info(`job=${job.id} reason=${reason} ok duration=${Math.round(performance.now() - started)}ms`);
    } catch (err) {
      s.failures++;
      const backoff = Math.min(60 * 60_000, 60_000 * 2 ** (s.failures - 1));
      s.nextDue = this.now() + this.withJitter(backoff, { ...job, jitter: 0.2 });
      console.warn(`job=${job.id} failed attempt=${s.failures}`, err);
    } finally {
      s.running = undefined;
    }
  }

  private withJitter(ms: number, job: Pick<Job, "jitter">) {
    const f = job.jitter ?? 0;
    return Math.round(ms * (1 + (Math.random() * 2 - 1) * f));
  }
}
```

## Code: Chrome MV3 extension with `chrome.alarms`

Not run — check before use. In MV3, the service worker is shut down when idle, so `setInterval` in the worker is not a schedule. Alarms are.

```ts
// background.ts (service worker)
const SYNC_ALARM = "sync";

chrome.runtime.onInstalled.addListener(async () => {
  // Create idempotently; re-creating with the same name replaces the alarm.
  await chrome.alarms.create(SYNC_ALARM, { periodInMinutes: 15, delayInMinutes: 1 });
});

chrome.runtime.onStartup.addListener(async () => {
  // Defensive: make sure the alarm exists after a browser restart.
  const existing = await chrome.alarms.get(SYNC_ALARM);
  if (!existing) await chrome.alarms.create(SYNC_ALARM, { periodInMinutes: 15 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== SYNC_ALARM) return;
  const { lastSyncUtc = 0 } = await chrome.storage.local.get("lastSyncUtc");
  // RunOnce semantics come free: Chrome fires a missed repeating alarm once on wake.
  try {
    await syncSince(lastSyncUtc);
    await chrome.storage.local.set({ lastSyncUtc: Date.now() });
  } catch (e) {
    console.warn("sync failed", e);   // next alarm retries; add a one-shot backoff alarm if needed
  }
});

declare function syncSince(sinceMs: number): Promise<void>;
```

As of the Chrome docs page checked 2026-12-01: alarms fire at most once per second, a missed alarm fires when the device wakes and a repeating alarm then reschedules from the wake time, and `persistAcrossSessions` (Chrome 150+) controls survival across browser restarts, defaulting to `true` in Chrome. Older guidance (a 30-second minimum from Chrome 120, 1 minute before that) appears in many tutorials; **re-check the page** for the browser versions you support, and for Firefox and Safari which differ. See [[Browser Extensions Build Guide]] and [[Template - Chrome MV3 Extension]].

## Code: Python (asyncio, for a Discord bot or CLI daemon)

Not run — check before use. Python 3.13+.

```python
# scheduler.py
from __future__ import annotations
import asyncio, json, logging, os, random, tempfile, time
from dataclasses import dataclass, field
from datetime import datetime, time as dtime, timedelta, timezone
from pathlib import Path
from typing import Awaitable, Callable, Literal
from zoneinfo import ZoneInfo

log = logging.getLogger("scheduler")
Policy = Literal["skip", "run_once"]

@dataclass
class Job:
    id: str
    run: Callable[[str], Awaitable[None]]           # receives the reason
    every: timedelta | None = None
    daily_at: tuple[dtime, str] | None = None       # (local time, IANA zone)
    missed: Policy = "run_once"
    jitter: float = 0.0
    _running: bool = field(default=False, repr=False)

    def next_after(self, now: datetime) -> datetime:
        if self.every:
            delta = self.every.total_seconds() * (1 + random.uniform(-self.jitter, self.jitter))
            return now + timedelta(seconds=delta)
        assert self.daily_at
        local_time, zone = self.daily_at
        tz = ZoneInfo(zone)
        local_now = now.astimezone(tz)
        candidate = datetime.combine(local_now.date(), local_time, tzinfo=tz)
        if candidate <= local_now:
            candidate = datetime.combine(local_now.date() + timedelta(days=1), local_time, tzinfo=tz)
        return candidate.astimezone(timezone.utc)

class Scheduler:
    def __init__(self, jobs: list[Job], state_file: Path):
        self.jobs = {j.id: j for j in jobs}
        self.state_file = state_file
        self.next_due: dict[str, datetime] = {}

    def _load(self) -> None:
        now = datetime.now(timezone.utc)
        data = json.loads(self.state_file.read_text()) if self.state_file.exists() else {}
        for jid, job in self.jobs.items():
            raw = data.get(jid)
            self.next_due[jid] = datetime.fromisoformat(raw) if raw else job.next_after(now)

    def _save(self) -> None:
        payload = json.dumps({k: v.isoformat() for k, v in self.next_due.items()}, indent=2)
        fd, tmp = tempfile.mkstemp(dir=self.state_file.parent)
        with os.fdopen(fd, "w") as f:
            f.write(payload)
        os.replace(tmp, self.state_file)          # atomic on the same volume

    async def run_forever(self) -> None:
        self._load()
        reason = "startup"
        while True:
            now = datetime.now(timezone.utc)
            for jid, job in self.jobs.items():
                due = self.next_due[jid]
                if due > now:
                    continue
                late = now - due
                if job.missed == "skip" and late > timedelta(seconds=30):
                    log.info("job=%s skipped late_by=%s", jid, late)
                elif not job._running:
                    asyncio.create_task(self._run(job, reason if late < timedelta(minutes=5) else "catch_up"))
                self.next_due[jid] = job.next_after(now)
            self._save()
            reason = "scheduled"
            soonest = min(self.next_due.values())
            sleep_s = max(0.25, min((soonest - datetime.now(timezone.utc)).total_seconds(), 60))
            await asyncio.sleep(sleep_s)      # capped so wall-clock jumps are noticed within 60 s

    async def _run(self, job: Job, reason: str) -> None:
        job._running = True
        started = time.monotonic()
        try:
            await job.run(reason)
            log.info("job=%s reason=%s ok %.0fms", job.id, reason, (time.monotonic() - started) * 1000)
        except Exception:
            log.exception("job=%s failed", job.id)
        finally:
            job._running = False
```

For a discord.py bot, `discord.ext.tasks.loop(time=...)` accepts `datetime.time` objects with `tzinfo` for daily runs; it does **not** persist across restarts, so combine it with a stored `last_success` check on startup. See [[Template - discord.py Bot]] and [[Discord Bot Architecture and Scaling]].

## Code: Luau (Roblox server)

Not run — check before use. Uses `--!strict`.

```lua
--!strict
-- ServerScriptService/Scheduling/Scheduler.luau
-- One Heartbeat-driven scheduler for server timers. Persisted deadlines (daily resets,
-- timed boosts) live in player data as UTC seconds, never in task.delay.
local RunService = game:GetService("RunService")

export type Job = {
	id: string,
	intervalSeconds: number,
	run: () -> (),
	missed: "skip" | "runOnce",
}

type JobState = { nextDue: number, running: boolean }

local Scheduler = {}
local jobs: { [string]: Job } = {}
local states: { [string]: JobState } = {}

function Scheduler.register(job: Job)
	assert(jobs[job.id] == nil, `duplicate job {job.id}`)
	jobs[job.id] = job
	states[job.id] = { nextDue = os.clock() + job.intervalSeconds, running = false }
end

local accumulator = 0
RunService.Heartbeat:Connect(function(dt: number)
	accumulator += dt
	if accumulator < 0.25 then return end   -- evaluate 4x per second, not every frame
	accumulator = 0
	local now = os.clock()
	for id, job in jobs do
		local st = states[id]
		if st.nextDue > now or st.running then continue end
		st.running = true
		st.nextDue = now + job.intervalSeconds
		task.spawn(function()
			local ok, err = pcall(job.run)
			if not ok then warn(`[Scheduler] job={id} failed: {err}`) end
			st.running = false
		end)
	end
end)

return Scheduler
```

Daily reward reset done right (server, persisted, UTC):

```lua
--!strict
-- Not run — check before use.
local SECONDS_PER_DAY = 86400

local function utcDayIndex(t: number): number
	return t // SECONDS_PER_DAY            -- integer day number since epoch, UTC
end

-- profile.Data.lastClaimDay: number? stored with ProfileStore / DataStore
local function canClaimDaily(lastClaimDay: number?): (boolean, number)
	local today = utcDayIndex(os.time())
	if lastClaimDay == nil or today > lastClaimDay then
		return true, today
	end
	local secondsUntilReset = (today + 1) * SECONDS_PER_DAY - os.time()
	return false, secondsUntilReset
end
```

Roblox-specific rules:
- **Never trust the client clock.** Clients send nothing time-related that grants rewards; the server decides with `os.time()`.
- **`os.time()` across servers** is UTC from each server's clock; small skew between servers is possible, so daily boundaries should tolerate a minute either way (**unverified** typical skew).
- **Timed boosts** ("2× coins for 15 min"): store `boostEndsAt = os.time() + 900` in data; check `os.time() < boostEndsAt` when awarding. A `task.delay(900, removeBoost)` is lost if the player rejoins another server.
- Server-wide events at fixed UTC times: compute from `os.time()` in every server; use [[MemoryStore and MessagingService]] only to announce, not as the clock.
- See [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] and [[DataStores, Session Locking and ProfileStore]].

## In-app scheduler vs OS scheduler vs server

| Requirement | In-app scheduler | OS scheduler | Server job |
|---|---|---|---|
| Runs while the app is closed | No | Yes | Yes |
| Needs UI or in-memory state | Yes | No (launch the app/CLI with an argument) | No |
| Must run for every user even if offline | No | No | **Yes** (renewal emails, subscription expiry) |
| Wakes a sleeping machine | No | Task Scheduler "Wake the computer to run this task" (needs a user-visible reason) | n/a |
| Cost to implement | Low | Medium: installer registers and unregisters it | Medium–high |
| Examples | Sync poll, auto-lock, UI refresh | Nightly backup of a closed app, cleanup of temp files | Trial expiry, streak-loss reminder emails |

OS scheduler options:
- **Windows:** Task Scheduler. Register with `schtasks /Create` or the `Microsoft.Win32.TaskScheduler` NuGet wrapper (**unverified** current maintenance status). Use "Run task as soon as possible after a scheduled start is missed" for `RunOnce` semantics. MSIX apps cannot freely register arbitrary tasks; use a background task or a startup task instead (see [[Packaging and Installers]]).
- **macOS:** `launchd` agents (`StartCalendarInterval` runs a missed job once on wake).
- **Linux:** systemd user timers with `Persistent=true`.
- Always **unregister** on uninstall and expose the schedule in settings.

## Decision guide

| Situation | Do this |
|---|---|
| Something must happen N seconds after an event, while the app is open | Deadline job in the in-app scheduler; cancel on the reverse event |
| Poll a server or device | Poll job, monotonic, jitter ±15 %, `RunOnce`, stretch on battery |
| "Every day at HH:MM" | Calendar job with IANA zone, persisted `nextDueUtc`, `RunOnce` or `RunIfWithin` |
| "At most every 24 h" (update check, licence check) | Interval-since-last-success, persisted `lastSuccessUtc` |
| Must run with the app closed | OS scheduler launching your CLI/headless entry point |
| Must run per user regardless of devices | Server job; client only displays the result |
| Browser extension (MV3) | `chrome.alarms`; state in `chrome.storage` |
| Roblox time-limited reward or boost | Store UTC end time in player data; check on use |
| Game loop, animation, overlay refresh | Tick on frame/Heartbeat with `Skip`; not a scheduler job |
| User types and you want to save | Debounce (not a scheduler job) |

## What great looks like

- [ ] There is exactly one scheduler; `grep` finds no stray `new Timer`, `setInterval`, `PeriodicTimer` or `while true do task.wait` outside it (ticks in the game loop excepted).
- [ ] Every job declares its schedule, missed-run policy, jitter and battery behaviour in its definition.
- [ ] Durations use the monotonic clock; calendar jobs store an IANA time zone and recompute from the rule.
- [ ] Calendar and since-last-success jobs persist `nextDueUtc`/`lastSuccessUtc` atomically.
- [ ] Suspend runs security deadlines; resume re-evaluates all jobs once, staggered.
- [ ] Runs are single-flight; failures back off exponentially with a cap and jitter.
- [ ] Each run logs `job`, `reason`, `late_by`, `duration`, `ok`.
- [ ] Tests advance fake time across sleep, DST change and clock-set-back and assert run counts.

## Worked example

### Windows tray backup tool: "it backed up 30 times when I opened my laptop"

**Before.** A tray app for scheduled folder backups had three independent timers: a `System.Timers.Timer` for "backup every hour", a `DispatcherTimer` to refresh the tray tooltip every second, and a `Task.Delay` loop checking for updates every 24 h. Bugs:
1. After a 30-hour sleep, `System.Timers.Timer` with `AutoReset = true` fired its elapsed handler once on wake, but the handler also had a "catch up missed backups" loop computed from `DateTime.Now - lastBackup`, producing 30 backups in a row.
2. The update check never ran for users who quit the app every evening: the 24 h `Task.Delay` restarted from zero each launch.
3. The tooltip timer kept the CPU waking 1×/s even when the tray menu was closed.
4. Daily "02:00" backups drifted to 03:00 after the DST change because the code added `TimeSpan.FromHours(24)`.

**After.**
- One `JobScheduler` (code above) registered in the composition root.
- `hourly-backup`: `Schedule.Every(1h)`, `RunOnce`. The handler copies **all files changed since `lastSuccessUtc`**, so one run catches up.
- `nightly-backup` (optional mode): `Schedule.DailyAt(02:00, user's zone)`, `RunIfWithin(6h)`: if the laptop was off all night, run within 6 h of 02:00, otherwise wait for the next night and show "Last backup: 2 days ago" in the tray.
- `update-check`: `Schedule.Every(24h)` from persisted `lastSuccessUtc`, jitter 0.15, `RunOnBattery = false`.
- Tooltip text is computed **when the tray menu opens**, not on a timer.
- Suspend handler: cancel in-flight backup copies cleanly (write to temp, rename only when complete), so resume never sees half files.

**Result.** Logs after a weekend away:

```text
job=hourly-backup reason=Resume late_by=61:12:03 duration=8412ms ok=True files=213
job=update-check  reason=Resume late_by=37:40:10 duration=611ms ok=True
job=nightly-backup skipped late_by=13:01:44   (outside 6h window; next 2026-12-02T02:00 local)
```

Tests cover: an 8-hour fake-time advance produces one run; DST spring-forward keeps 02:00 local (the 02:00 that does not exist runs at 03:00); setting the clock back one day does not run the job twice.

### Roblox simulator: timed events and daily rewards across servers

**Before.** A simulator ran a "Golden Hour" event with `while true do task.wait(3600) startEvent() task.wait(600) endEvent() end` in each server, and a daily reward that reset 24 h after the player's last claim using `tick()`.
- Every server started its hour at a different moment, so players hopping servers saw the event twice or never.
- `tick()` is local-time-zone dependent and deprecated for this use; resets drifted.
- A player who claimed at 23:59 waited 24 h instead of one minute, which generated support complaints.

**After.**
- **Event schedule as data:** `GoldenHour = { everySeconds = 4 * 3600, durationSeconds = 600, offsetSeconds = 0 }`. Every server computes `phase = (os.time() - offset) % every` and the event is active when `phase < duration`. All servers agree within clock skew, without messaging.
- The `Scheduler` above evaluates 4×/s and fires `EventStarted`/`EventEnded` signals on edges; UI shows a countdown computed from the same formula with `workspace:GetServerTimeNow()` on the client (display only).
- **Daily reward** uses the UTC day index (`canClaimDaily`), resetting at 00:00 UTC for everyone. The countdown shows hours until reset.
- Timed boosts store `boostEndsAt` in the profile.
- A `MessagingService` broadcast is used only for one-off admin events ("double XP now"), and those also write `eventEndsAt` to a MemoryStore key so late-joining servers pick them up.

**Result.** Event timing became identical across servers; support tickets about the daily reward stopped; no exploit surface was added because all decisions stay on the server ([[Client-Server Architecture and Remote Security]]).

### Also applies to: a Discord bot's reminders

A `/remind me in 3 days` command must survive bot restarts and deploys. Store reminders in the database (`due_at_utc`, `channel_id`, `user_id`, `sent_at` nullable). On start and every 30 s, select `WHERE sent_at IS NULL AND due_at_utc <= now() LIMIT 50`, send, then set `sent_at` in the same transaction as a claim (`UPDATE … WHERE sent_at IS NULL RETURNING`) so two shards never send the same reminder. Reminders older than 24 h when the bot comes back are sent with "(late: the bot was offline)". This is a server job pattern in miniature; see [[Background Jobs and Queues]].

## Telling an AI agent

```markdown
## Scheduling rules
- All periodic, delayed and calendar work goes through the app's single scheduler (Scheduling/). Do not add
  Timer, PeriodicTimer, setInterval, Task.Delay loops or `while true do task.wait()` loops in features.
- Every job declares: schedule, missed-run policy (skip | runOnce | runIfWithin), jitter, runOnBattery.
- Durations use the monotonic clock (TimeProvider/Stopwatch, performance.now, time.monotonic).
  Calendar times store an IANA time zone and are recomputed from the rule; never add 24h.
- Persist nextDueUtc / lastSuccessUtc for calendar and since-last-success jobs (atomic write).
- On resume, evaluate each job once; never replay missed runs in a loop.
- Roblox: reward and boost timing uses os.time() on the server and persisted end times; never client time.
- Tests use fake time and cover: long sleep, DST change, clock set backwards.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| `while (true) { await Task.Delay(TimeSpan.FromHours(24)); Check(); }` | Never runs if the app restarts daily | Persist `lastSuccessUtc`; compute due on start |
| `elapsed = DateTime.Now - start` | Negative or huge after clock changes and DST | `Stopwatch` / `TimeProvider.GetTimestamp` |
| Catch-up loop over every missed interval | Burst of runs and notifications after sleep | `RunOnce` with a handler that catches up in one pass |
| `setInterval` in an MV3 service worker | Stops when the worker is killed | `chrome.alarms` |
| `nextRun = lastRun.AddDays(1)` for "02:00 daily" | Drifts by an hour at DST | Recompute from local rule + time zone |
| No overlap guard | Two syncs at once, duplicate uploads | Single-flight per job |
| Fixed 5-minute poll, no jitter | Thundering herd against your API | ±15 % jitter, backoff on failure |
| `task.delay(900, removeBoost)` for paid boosts in Roblox | Boost lost or kept forever on server hop | Persist `boostEndsAt` |
| A timer per UI element to refresh text | Constant wake-ups, battery drain | Compute on open or on change events |

## FAQ

**Is `System.Threading.PeriodicTimer` enough for a scheduler?**
It is a good primitive for a single fixed-interval loop (`while (await timer.WaitForNextTickAsync(ct))`), and it never overlaps ticks. It does not know about sleep, persistence, calendar rules or missed-run policy, so wrap it or use the one-timer design above. It accepts a `TimeProvider` from .NET 8.

**Should a desktop app use Quartz.NET or Hangfire?**
Usually not. They are built for servers: persistent stores, clustering, dashboards. A tray app needs 100–200 lines of scheduler plus tests. Quartz.NET does have misfire policies and cron expressions, which can be worth it if the app is itself a scheduling product (**unverified** current Quartz.NET 3.x API details).

**Cron expressions in a client app?**
Fine for power users ("custom schedule") if you validate and show "next 5 runs" in the UI. Use a library such as Cronos (.NET) or croner (JS) that supports time zones (**unverified** versions). For normal users, offer presets.

**How do I test "daily at 02:00" without waiting a day?**
Inject the clock (`TimeProvider`, fake timers, a `now` function). Test the rule (`NextAfter`) as a pure function with fixed instants around DST transitions in two zones (for example `Europe/London` and `America/New_York`, whose DST dates differ by weeks).

**What about mobile?**
iOS and Android decide when background work runs. Use WorkManager / BGTaskScheduler and treat every schedule as "no earlier than". In-app timers only run while the app is foreground. See [[Background Work on iOS and Android]].

**How often should a tray app poll by default?**
As rarely as the feature allows. Event sources beat polling (file system watchers, WMI events, device notifications). When polling hardware, 1–2 s for visible gauges, 10–60 s when hidden. [[Profiling CPU and Memory]] covers idle budgets.

**Does a Windows timer wake the machine from sleep?**
No. Only waitable timers set with the resume flag or Task Scheduler "wake to run" do, and both need a strong reason; users dislike laptops waking in bags.

## Pitfalls

- **Many timers, no owner.** Each feature's timer has its own bugs; one scheduler fixes them once.
- **Trusting `DateTime.Now`.** Use UTC for storage and monotonic time for durations.
- **Catch-up storms after resume.** Always coalesce.
- **No persisted state** for long intervals; app restarts reset the countdown.
- **Overlapping runs** when a run takes longer than the interval.
- **Forgetting suspend** for security deadlines; the vault stays unlocked across sleep.
- **Firing everything at once on resume** before the network is back; stagger and wait a few seconds.
- **Waking the CPU for nothing** (1 s refresh timers on hidden UI).
- **OS tasks left behind after uninstall.**
- **Client-side clocks in multiplayer games deciding rewards.**

## Checklist

- [ ] Scheduler registered once; features register jobs.
- [ ] Each job: schedule, missed-run policy, jitter, battery flag, cancellable handler.
- [ ] Monotonic clock for durations; UTC + IANA zone for calendar jobs.
- [ ] Persisted job state written atomically.
- [ ] Suspend/resume wired; security deadlines run on suspend.
- [ ] Single-flight and capped exponential backoff.
- [ ] Logs per run with reason and lateness.
- [ ] Fake-time tests: long sleep, DST, clock moved back.
- [ ] OS-scheduled tasks unregistered on uninstall.

## Quick reference

| Task | .NET | JS/TS | Python | Luau |
|---|---|---|---|---|
| Fixed-interval loop | `PeriodicTimer` | `setTimeout` chain (not `setInterval` for async work) | `asyncio.sleep` loop | Heartbeat accumulator |
| Delay with fake time | `Task.Delay(t, timeProvider, ct)` | fake timers | inject `sleep` | inject `wait` |
| Elapsed | `TimeProvider.GetElapsedTime(ts)` | `performance.now()` | `time.monotonic()` | `os.clock()` |
| UTC now | `TimeProvider.GetUtcNow()` | `Date.now()` | `datetime.now(timezone.utc)` | `os.time()` |
| Suspend/resume | `SystemEvents.PowerModeChanged` | Electron `powerMonitor` | platform-specific | n/a (`BindToClose` for shutdown) |
| Extension schedule | n/a | `chrome.alarms` | n/a | n/a |
| Test clock | `FakeTimeProvider` | `vi.useFakeTimers()` | `time-machine` | injected `now` |

## Unverified / changes fast

- Chrome alarms limits and `persistAcrossSessions` (Chrome 150+) are from the Chrome docs page fetched 2026-12-01; older pages and tutorials state a 30-second minimum from Chrome 120. Check the browser versions you support, and Firefox/Safari separately.
- Whether `performance.now()` advances during system sleep differs by browser and OS; test on targets.
- Background tab throttling numbers for Chrome (1 s, intensive throttling to 1 min) are from memory.
- `Microsoft.Win32.TaskScheduler` NuGet maintenance status, Cronos/croner versions, Quartz.NET misfire API details: not checked.
- Typical Roblox server clock skew is not documented; treat daily boundaries as approximate to a minute.
- None of the code blocks were compiled or run; the C# scheduler in particular should get the fake-time tests shown before it ships.

## Real-world references

- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]]: timer wheels, backoff with jitter, token buckets.
- [[Reference Repos - Windows Desktop Apps]]: open-source tray utilities with update checks and polling loops to compare.
- [[Postmortems - Outages, Data Loss and Bad Deploys]]: incidents caused by synchronized clients and retry storms.
- AWS Architecture Blog, "Exponential Backoff And Jitter": https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/
- systemd.timer `Persistent=` documentation: https://www.freedesktop.org/software/systemd/man/latest/systemd.timer.html

## Sources

- https://developer.chrome.com/docs/extensions/reference/api/alarms: once-per-second limit, sleep and wake behaviour, `persistAcrossSessions` (Chrome 150+, default true in Chrome), checked 2026-12-01.
- https://learn.microsoft.com/en-us/dotnet/standard/datetime/timeprovider-overview: `TimeProvider` abstraction and `FakeTimeProvider` (.NET 8+), from memory of the page, not re-fetched 2026-12-01.
- https://learn.microsoft.com/en-us/dotnet/api/microsoft.win32.systemevents.powermodechanged: `PowerModes.Suspend/Resume/StatusChange`, from memory.
- https://www.electronjs.org/docs/latest/api/power-monitor: `suspend`, `resume`, `on-ac`, `on-battery`, `isOnBatteryPower()`, from memory.
- https://create.roblox.com/docs/reference/engine/globals/LuaGlobals and `os.time` reference: UTC seconds, from memory.

## Related

- [[Background Jobs and Queues]]: server-side equivalents
- [[Background Work on iOS and Android]]: mobile OS scheduling
- [[Concurrency Models - .NET, TypeScript, Python and Luau]]: async, cancellation, single-flight
- [[State Machines for Apps and Games]]: jobs with multi-step lifecycles
- [[Error Handling Result Types and Resilience]]: backoff and retries
- [[Configuration and Feature Flags]]: making intervals configurable
- [[Local Data Migration and Versioned Formats]]: migrating the persisted job state
- [[Tray Utilities and Background Helpers Build Guide]] · [[Browser Extensions Build Guide]]
- [[Software Architecture MOC]]
