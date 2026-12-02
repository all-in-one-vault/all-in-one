---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, architecture, events]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "In-process event-driven design for desktop apps, tools and games: commands vs events, choosing between C# events, the MVVM messenger, a typed event bus, Channels and Rx, a complete small bus with UI-thread delivery and disposable subscriptions, an append-only event log, testing, and TypeScript/Luau equivalents."
use-when: ["several features must react when something happens (focus session ended, game detected, settings changed)", "deciding between C# events, WeakReferenceMessenger, an event bus, channels or Rx", "debouncing or throttling UI input", "adding a history/audit log or a base for sync", "untangling event spaghetti"]
stack: [csharp, dotnet, wpf, winui, typescript, luau, python]
level: intermediate
---

# Event-Driven Design Inside an App

> [!summary] TL;DR
> - Inside one process, "event-driven" means components announce **past-tense facts** (`SessionEnded`, `GameDetected`) and others react, without the announcer knowing who listens.
> - **Commands** are imperative requests with exactly one handler that may refuse (`EndSession`). **Events** are facts with zero or more subscribers that can't veto. If an "event" has one subscriber that *must* run, call the method instead.
> - Pick the lightest tool: C# `event` for one component, `WeakReferenceMessenger` for view models, a **typed bus** for app-wide facts, **Channels** for streams of work, **Rx** for time-based logic.
> - A good bus isolates handler exceptions, makes subscriptions `IDisposable`, and lets each subscriber choose its delivery thread.
> - Write down who publishes and who subscribes. Undocumented events become event spaghetti.

## Use this note when

- Adding a feature means editing the code that triggers it ("also restore notifications when the focus session ends").
- Several unrelated parts (tray icon, analytics, clipboard cleaner) must react to one thing.
- You need debounce/throttle for search boxes or hotkeys.
- **Read instead:** [[IPC and Background Workers]] for events between processes, [[MVVM and Dependency Injection]] for messenger basics, [[Concurrency Models - .NET, TypeScript, Python and Luau]] for channel mechanics, [[Background Jobs and Queues]] for server-side queues and message brokers, [[Game Programming Patterns]] for game event queues.

## Pick the right tool

| Mechanism | Coupling | Threading | Best for |
|---|---|---|---|
| C# `event` | Subscriber must know the publisher | Publisher's thread, synchronous | One component's own notifications (`GameWatcher.GameStarted`) |
| `INotifyPropertyChanged` | UI binding | UI thread | View model to view |
| MVVM Toolkit `WeakReferenceMessenger` | Only the message type | Synchronous, sender's thread | View models that come and go |
| Typed in-process event bus (below) | Only the message type | Your choice | App-wide domain events, plus logging and analytics |
| `System.Threading.Channels` | Queue between producer and consumer | Async, back-pressure | Streams of work: file watcher to indexer, telemetry batching |
| Rx (`System.Reactive`) | Composable streams | Schedulers | Time-based logic: debounce search, throttle hotkeys, combine sensors |
| Append-only event log | None at runtime | Writer thread | History UI, diagnostics, sync |

```mermaid
flowchart TD
    Q{What are you sending?} --> A{A request that one handler must do?}
    A -- yes --> M[Call a method / use case<br/>NOT an event]
    A -- no --> B{Fact for subscribers you know?}
    B -- "one publisher, few known subscribers" --> E[C# event]
    B -- "view models that come and go" --> W[WeakReferenceMessenger]
    B -- "app-wide, many features" --> BUS[Typed event bus]
    Q --> C{Work items that must be processed?}
    C -- yes --> CH[Bounded Channel]
    Q --> D{Depends on timing:<br/>debounce, throttle, combine?}
    D -- yes --> RX[Rx]
```

## Commands vs events

- A **command** is a request that one handler executes, and it might be refused: `EndSession`, `ApplyProfile`. Name it as an imperative.
- An **event** is a fact that already happened, which any number of subscribers may hear and none can veto: `SessionEnded`, `ProfileApplied`. Name it in the past tense.

Mixing the two up is the most common source of event spaghetti. If an "event" has exactly one subscriber that *must* run, it's really a command, so call the method.

```mermaid
sequenceDiagram
    participant UI as EndButton (VM)
    participant S as FocusSession
    participant Bus as EventBus
    participant N as NotificationMuter
    participant T as TrayIcon
    participant A as Analytics
    UI->>S: End(EndReason.User)  (command)
    S->>S: save to history, change state
    S-->>Bus: Publish(SessionEnded)  (event)
    Bus-->>N: restore notifications
    Bus-->>T: switch icon to idle
    Bus-->>A: track "session_ended"
```

### Before and after: the same feature without and with events

Not run — check before use.
```csharp
// BEFORE: FocusSession knows every feature that cares about a session ending
public void End(EndReason reason)
{
    SaveToHistory();
    _notifications.Restore();                  // feature 1
    _tray.SetIcon(TrayIcons.Idle);             // feature 2 (and now Core references the tray!)
    _analytics.Track("session_ended");         // feature 3
    _chatStatus.Clear();                       // feature 4, added last month, forgotten in EndOnSleep()
}

// AFTER: FocusSession states the fact; features subscribe themselves
public void End(EndReason reason)
{
    SaveToHistory();
    State = TimerState.Idle;
    _bus.Publish(new SessionEnded(reason, _clock.GetUtcNow()));
}
```

The step that must not be skipped (saving the finished session to history) stays a direct call inside `End`, not an event handler. In an app with a lock screen the same applies to wiping keys. **Rule:** anything that *must* happen for correctness or safety is a direct call; side effects that are nice to have are subscribers.

### Domain events vs integration events

| | Domain event | Integration event |
|---|---|---|
| Audience | Code in the same process | Other processes, devices or servers |
| Shape | Can reference domain types | Plain, versioned DTO (JSON) |
| Delivery | In-memory bus, synchronous or dispatched | Pipe, queue, HTTP, sync log |
| Versioning | Refactor freely | Additive changes only ([[Designing APIs and SDKs]]) |

Translate domain events into integration events at the boundary (an adapter that subscribes to `ProfileApplied` and writes `{ "type": "profile.applied", "v": 1, ... }` to the sync log).

## A small typed event bus

Intentionally small. It's synchronous by default and has explicit UI-thread dispatch, per-handler exception isolation, and `IDisposable` subscriptions so you can't forget to unsubscribe.

Not run — check before use.
```csharp
public interface IEvent { }   // marker: events are immutable records

public sealed record SessionEnded(EndReason Reason, DateTimeOffset At) : IEvent;
public sealed record GameDetected(string ProcessName, int Pid) : IEvent;
public sealed record SettingsChanged(string Section) : IEvent;

public enum Delivery { Synchronous, UiThread, Background }

public interface IEventBus
{
    void Publish<T>(T evt) where T : IEvent;
    IDisposable Subscribe<T>(Action<T> handler, Delivery delivery = Delivery.Synchronous) where T : IEvent;
}

public sealed class EventBus(ILogger<EventBus> log, SynchronizationContext? uiContext) : IEventBus
{
    private readonly Lock _gate = new();
    private ImmutableDictionary<Type, ImmutableArray<Subscription>> _subs =
        ImmutableDictionary<Type, ImmutableArray<Subscription>>.Empty;

    private sealed record Subscription(Delegate Handler, Delivery Delivery);

    // Explicit helper: GetValueOrDefault on ImmutableDictionary can be ambiguous between two extension methods
    private static ImmutableArray<Subscription> Get(ImmutableDictionary<Type, ImmutableArray<Subscription>> d, Type t) =>
        d.TryGetValue(t, out var arr) ? arr : ImmutableArray<Subscription>.Empty;

    public IDisposable Subscribe<T>(Action<T> handler, Delivery delivery = Delivery.Synchronous) where T : IEvent
    {
        var sub = new Subscription(handler, delivery);
        lock (_gate)
            _subs = _subs.SetItem(typeof(T), Get(_subs, typeof(T)).Add(sub));
        return new Unsubscriber(() =>
        {
            lock (_gate)
                _subs = _subs.SetItem(typeof(T), Get(_subs, typeof(T)).Remove(sub));
        });
    }

    public void Publish<T>(T evt) where T : IEvent
    {
        // Snapshot: handlers may (un)subscribe while we iterate
        var subs = Get(Volatile.Read(ref _subs), typeof(T));
        log.LogDebug("Event {Event}", evt);   // events must not contain secrets
        foreach (var s in subs)
        {
            var h = (Action<T>)s.Handler;
            switch (s.Delivery)
            {
                case Delivery.Synchronous: SafeInvoke(h, evt); break;
                case Delivery.UiThread when uiContext is not null:
                    uiContext.Post(_ => SafeInvoke(h, evt), null); break;
                case Delivery.UiThread:
                    SafeInvoke(h, evt); break;   // headless / tests
                case Delivery.Background:
                    ThreadPool.UnsafeQueueUserWorkItem(_ => SafeInvoke(h, evt), null); break;
            }
        }
    }

    private void SafeInvoke<T>(Action<T> h, T evt)
    {
        try { h(evt); }
        catch (Exception ex) { log.LogError(ex, "Handler for {Event} failed", typeof(T).Name); }
    }

    private sealed class Unsubscriber(Action a) : IDisposable
    {
        private Action? _a = a;
        public void Dispose() => Interlocked.Exchange(ref _a, null)?.Invoke();
    }
}
```

Notes on this design:
- Subscriptions are keyed by the **exact** event type. Publishing `SessionEnded` doesn't reach `Subscribe<IEvent>` handlers. Add a second lookup for base types if you want a "log everything" subscriber, or have the logger hook into `Publish` directly (as above).
- `ThreadPool.UnsafeQueueUserWorkItem` doesn't flow `ExecutionContext` (cheaper, and `AsyncLocal` values don't leak into handlers). Use `ThreadPool.QueueUserWorkItem` if a handler needs ambient context.
- Records + `LogDebug("{Event}", evt)` prints all properties via the record's `ToString`. That's exactly why events must not carry secrets.

Register it once. Grab the UI `SynchronizationContext` after WPF has started:

Not run — check before use.
```csharp
services.AddSingleton<IEventBus>(sp =>
    new EventBus(sp.GetRequiredService<ILogger<EventBus>>(), SynchronizationContext.Current));
```

This factory runs on first resolve. Make sure the first resolve happens on the UI thread (for example, resolve the bus in `App.OnStartup`), or capture `SynchronizationContext.Current` explicitly in `OnStartup` and pass it in.

A subscriber with a lifetime:

Not run — check before use.
```csharp
public sealed class TrayIconController : IDisposable
{
    private readonly CompositeDisposable _subs = new();   // or a List<IDisposable>
    public TrayIconController(IEventBus bus, ITrayIcon tray)
    {
        _subs.Add(bus.Subscribe<SessionEnded>(_ => tray.SetIcon(TrayIcons.Idle), Delivery.UiThread));
        _subs.Add(bus.Subscribe<GameDetected>(e => tray.SetTooltip($"Profile active: {e.ProcessName}"), Delivery.UiThread));
    }
    public void Dispose() => _subs.Dispose();
}
```

`CompositeDisposable` comes from System.Reactive. A `List<IDisposable>` disposed in a loop works the same.

**Async handlers:** the bus takes `Action<T>`. For async work, the handler should enqueue to a channel or hosted service rather than `async void` lambdas (exceptions in `async void` bypass `SafeInvoke`):

Not run — check before use.
```csharp
// ❌ async lambda becomes async void: exceptions escape SafeInvoke
bus.Subscribe<GameDetected>(async e => await profiles.ApplyAsync(e.ProcessName));

// ✅ hand off to a queue owned by a hosted service
bus.Subscribe<GameDetected>(e => applyQueue.Writer.TryWrite(e.ProcessName));
```

### Using the MVVM Toolkit messenger instead

For view-model-to-view-model messages, `WeakReferenceMessenger` (CommunityToolkit.Mvvm 8.4.2) avoids writing a bus:

Not run — check before use.
```csharp
public sealed record ProfileRenamed(string ProfileId, string NewName);

public sealed partial class SidebarViewModel : ObservableRecipient, IRecipient<ProfileRenamed>
{
    public SidebarViewModel(IMessenger messenger) : base(messenger) => IsActive = true;   // registers IRecipient<T>
    public void Receive(ProfileRenamed m) { /* update list item */ }
}

// Sender
messenger.Send(new ProfileRenamed(id, name));
```

Weak references mean a forgotten unsubscribe doesn't leak, but handlers run synchronously on the sender's thread, so marshal to the UI thread yourself if the sender is a background service.

## Async event streams with Channels

When events are **work** (index these 500 changed files) rather than **notifications**, use a bounded channel so the producer can't flood memory:

Not run — check before use.
```csharp
var changes = Channel.CreateBounded<string>(new BoundedChannelOptions(1_000)
{
    FullMode = BoundedChannelFullMode.DropOldest,   // for "latest state wins" streams
    SingleReader = true,
});

using var watcher = new FileSystemWatcher(notesFolder) { IncludeSubdirectories = true, EnableRaisingEvents = true };
watcher.Changed += (_, e) => changes.Writer.TryWrite(e.FullPath);

// Consumer: a hosted service (see IPC and Background Workers)
await foreach (var path in changes.Reader.ReadAllAsync(ct))
    await indexer.ReindexAsync(path, ct);
```

The four `FullMode` values are `Wait`, `DropNewest`, `DropOldest` and `DropWrite`. Pick deliberately. See [[Concurrency Models - .NET, TypeScript, Python and Luau]]. `FileSystemWatcher` raises several `Changed` events per save; coalesce by path (a `HashSet` drained every 200 ms) before indexing.

## Time-based events with Rx

Debounce a search box and ignore repeated identical queries:

Not run — check before use.
```csharp
var subscription = Observable
    .FromEventPattern<TextChangedEventArgs>(searchBox, nameof(TextBox.TextChanged))
    .Select(_ => searchBox.Text.Trim())
    .Throttle(TimeSpan.FromMilliseconds(250))        // Rx's Throttle = debounce
    .DistinctUntilChanged()
    .ObserveOn(SynchronizationContext.Current!)
    .Subscribe(q => viewModel.Search(q));
```

Rx is powerful but has a learning curve. Use it for genuinely time-based or combining logic. Plain events and the bus cover the rest. Without Rx, a view-model debounce is a `CancellationTokenSource` you cancel and recreate on each keystroke plus `Task.Delay(250, clock, token)` — easy to test with `FakeTimeProvider` ([[Testing MVVM View Models]]).

| Rx operator | What it does | Use for |
|---|---|---|
| `Throttle(t)` | Emit after `t` of silence (debounce) | Search box, settings autosave |
| `Sample(t)` | Latest value every `t` | Sensor/FPS display |
| `Buffer(t)` | Batch items per window | Telemetry upload |
| `DistinctUntilChanged()` | Drop repeats | Foreground game changes |
| `CombineLatest` | Latest of several streams | "Game running AND on battery" |
| `Switch` / `Select(...).Switch()` | Cancel previous async call on new input | Search-as-you-type |

## Event log, a lightweight form of event sourcing

Writing important events to an append-only local log (JSON lines) gives you:
- a **history** UI ("Profile X applied at 21:03"),
- **bug reports** with context ([[Desktop Testing Crash Reporting and CI]]),
- a basis for **sync**, where you replay the events another device missed ([[Offline-first and Sync]]).

Not run — check before use.
```csharp
public sealed class EventLog : IDisposable
{
    private readonly Channel<string> _lines = Channel.CreateBounded<string>(new BoundedChannelOptions(1_000)
        { FullMode = BoundedChannelFullMode.DropOldest, SingleReader = true });
    private readonly List<IDisposable> _subs = [];
    private readonly Task _writer;

    public EventLog(IEventBus bus, string path, TimeProvider clock)
    {
        _subs.Add(bus.Subscribe<ProfileApplied>(e => Write("profile.applied", e, clock)));
        _subs.Add(bus.Subscribe<SessionEnded>(e => Write("session.ended", new { e.Reason }, clock)));  // pick fields: no personal data
        _writer = Task.Run(async () =>
        {
            await using var file = new StreamWriter(path, append: true) { AutoFlush = true };
            await foreach (var line in _lines.Reader.ReadAllAsync()) await file.WriteLineAsync(line);
        });
    }

    private void Write(string type, object payload, TimeProvider clock) =>
        _lines.Writer.TryWrite(JsonSerializer.Serialize(new { type, v = 1, at = clock.GetUtcNow(), data = payload }));

    public void Dispose()
    {
        foreach (var s in _subs) s.Dispose();
        _lines.Writer.Complete();
        _writer.Wait(TimeSpan.FromSeconds(2));   // best-effort flush on shutdown
    }
}
```

Rotate the file by size or date, and keep it out of synced cloud folders if it could reveal behaviour the user considers private. Full event sourcing (state rebuilt only from events) is rarely worth it in a utility. An audit log next to normal state is.

## Testing event-driven code

- **Publishers:** inject a `RecordingBus` and assert the published events.
- **Subscribers:** call the handler method directly; don't go through a real bus.
- **Wiring:** one integration test per important flow (lock → clipboard cleared, icon changed) with the real bus and `Delivery.Synchronous` (pass `uiContext: null`).

Not run — check before use.
```csharp
public sealed class RecordingBus : IEventBus
{
    public List<IEvent> Published { get; } = [];
    public void Publish<T>(T evt) where T : IEvent => Published.Add(evt);
    public IDisposable Subscribe<T>(Action<T> handler, Delivery delivery = Delivery.Synchronous) where T : IEvent => EmptyDisposable.Instance;
    private sealed class EmptyDisposable : IDisposable { public static readonly EmptyDisposable Instance = new(); public void Dispose() { } }
}

[Fact]
public void End_publishes_SessionEnded_with_reason()
{
    var bus = new RecordingBus();
    var session = TestSessions.Running(bus);
    session.End(EndReason.Idle);
    var e = Assert.IsType<SessionEnded>(Assert.Single(bus.Published));
    Assert.Equal(EndReason.Idle, e.Reason);
}
```

## Other stacks

Not run — check before use.
```typescript
// TypeScript: a typed emitter on top of EventTarget (works in browsers, Node 15+, Tauri webviews)
type Events = { sessionEnded: { reason: string }; gameDetected: { exe: string } };

export class TypedBus {
  private target = new EventTarget();
  on<K extends keyof Events>(type: K, fn: (detail: Events[K]) => void): () => void {
    const listener = (e: Event) => fn((e as CustomEvent<Events[K]>).detail);
    this.target.addEventListener(type, listener);
    return () => this.target.removeEventListener(type, listener);   // disposer
  }
  emit<K extends keyof Events>(type: K, detail: Events[K]) {
    this.target.dispatchEvent(new CustomEvent(type, { detail }));
  }
}
```

**Luau (Roblox):** a module of `BindableEvent`s or a signal library is the in-process bus; `RemoteEvent`s are the *integration* events between client and server and must be validated on the server ([[Client-Server Architecture and Remote Security]]). Disconnect connections on `Destroying` or `PlayerRemoving`.

**Godot:** signals are the built-in event mechanism. Local signals (child to parent) cover most needs; an `Events` autoload holding a few global signals is the app-wide bus. Keep it small (see [[Game Architecture - Loop, Systems and ECS]]).

**Unity:** plain C# events on services built by the bootstrap, or ScriptableObject "event channel" assets when designers need to wire events in the Inspector.

### TypeScript: a production-grade typed bus

The `EventTarget` sketch above is fine for UI glue. For app-wide domain events (web app, Electron, Node service, Discord bot), the bus also needs error isolation, async handlers that are awaited or tracked, and a way to list subscribers.

Not run — check before use.
```ts
// core/events.ts — framework-free; works in Node 18+, browsers, Bun, Deno
export type EventMap = {
  "invoice.paid": { invoiceId: string; amountMinor: number; at: string };
  "member.joined": { guildId: string; userId: string };
  "level.up": { guildId: string; userId: string; from: number; to: number };
};

type Handler<T> = (payload: T) => void | Promise<void>;
type ErrorReporter = (event: string, error: unknown) => void;

export class EventBus<M extends Record<string, unknown>> {
  private handlers = new Map<keyof M, Set<{ name: string; fn: Handler<any> }>>();

  constructor(private readonly onError: ErrorReporter = (e, err) => console.error(`[bus] ${e}`, err)) {}

  /** Returns an unsubscribe function. `name` shows up in errors and in describe(). */
  on<K extends keyof M>(event: K, name: string, fn: Handler<M[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) this.handlers.set(event, (set = new Set()));
    const entry = { name, fn };
    set.add(entry);
    return () => set!.delete(entry);
  }

  /**
   * Runs every handler; one failure never stops the others.
   * Resolves when all handlers have settled, so callers (and tests) can await side effects.
   */
  async emit<K extends keyof M>(event: K, payload: M[K]): Promise<void> {
    const set = this.handlers.get(event);
    if (!set || set.size === 0) return;
    const frozen = Object.freeze({ ...payload });
    const entries = [...set];   // snapshot: handlers may unsubscribe while running
    const results = await Promise.allSettled(entries.map(async ({ fn }) => fn(frozen)));
    results.forEach((r, i) => {
      if (r.status === "rejected") this.onError(`${String(event)} -> ${entries[i].name}`, r.reason);
    });
  }

  /** The publisher/subscriber table, generated instead of hand-maintained. */
  describe(): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const [event, set] of this.handlers) out[String(event)] = [...set].map((h) => h.name);
    return out;
  }
}

export const bus = new EventBus<EventMap>();
```

Usage in a feature, and a test that asserts the published fact:

Not run — check before use.
```ts
// features/levels/service.ts
import type { EventBus, EventMap } from "../../core/events.js";

export class LevelService {
  constructor(private readonly repo: LevelRepo, private readonly bus: EventBus<EventMap>) {}

  async addXp(guildId: string, userId: string, amount: number): Promise<void> {
    const before = await this.repo.get(guildId, userId);
    const after = applyXp(before, amount);              // pure rule
    await this.repo.save(guildId, userId, after);        // must happen: direct call
    if (after.level > before.level) {
      await this.bus.emit("level.up", { guildId, userId, from: before.level, to: after.level });
    }
  }
}

// features/levels/service.test.ts (Vitest)
import { describe, it, expect } from "vitest";
import { EventBus, type EventMap } from "../../core/events.js";

describe("LevelService", () => {
  it("emits level.up once when crossing two levels", async () => {
    const bus = new EventBus<EventMap>();
    const seen: EventMap["level.up"][] = [];
    bus.on("level.up", "test", (p) => { seen.push(p); });
    const svc = new LevelService(new InMemoryLevelRepo({ level: 1, xp: 0 }), bus);
    await svc.addXp("g1", "u1", 10_000);
    expect(seen).toHaveLength(1);
    expect(seen[0].from).toBe(1);
  });
});
```

Awaiting `emit` keeps ordering predictable and makes tests deterministic. If a slow subscriber (sending an email, calling a webhook) must not delay the publisher, that subscriber should push to a queue or the outbox below rather than the bus becoming fire-and-forget for everyone.

### Python: an asyncio bus for bots and services

Not run — check before use.
```python
# core/events.py — typed events as frozen dataclasses; handler isolation; Python 3.11+
from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from dataclasses import dataclass
from typing import Awaitable, Callable, TypeVar

log = logging.getLogger(__name__)

@dataclass(frozen=True, slots=True)
class MemberJoined:
    guild_id: int
    user_id: int

@dataclass(frozen=True, slots=True)
class LevelUp:
    guild_id: int
    user_id: int
    old: int
    new: int

E = TypeVar("E")
Handler = Callable[[E], Awaitable[None]]

class EventBus:
    def __init__(self) -> None:
        self._handlers: dict[type, list[tuple[str, Handler]]] = defaultdict(list)

    def subscribe(self, event_type: type[E], name: str, handler: Handler[E]) -> Callable[[], None]:
        entry = (name, handler)
        self._handlers[event_type].append(entry)
        return lambda: self._handlers[event_type].remove(entry)

    async def publish(self, event: object) -> None:
        entries = list(self._handlers.get(type(event), ()))
        if not entries:
            return
        results = await asyncio.gather(*(h(event) for _, h in entries), return_exceptions=True)
        for (name, _), result in zip(entries, results):
            if isinstance(result, BaseException):
                log.error("handler %s failed for %s", name, type(event).__name__, exc_info=result)

    def describe(self) -> dict[str, list[str]]:
        return {t.__name__: [n for n, _ in hs] for t, hs in self._handlers.items()}
```

`return_exceptions=True` is what isolates handlers: without it the first exception propagates and the remaining results are lost. `asyncio.CancelledError` is a `BaseException`, so a cancelled handler is logged rather than cancelling the publisher; if shutdown should cancel everything, cancel the publisher's task instead.

## Events that must not be lost: the outbox

An in-memory bus forgets everything on crash or restart. When a fact must reach a subscriber eventually (send the receipt email, post the "level up" message, push to a sync server, call a customer's webhook), write it to an **outbox table in the same transaction as the state change**, then let a worker drain it.

```mermaid
sequenceDiagram
    participant UC as Use case
    participant DB as Database (one transaction)
    participant W as Outbox worker
    participant X as Email / Discord / webhook
    UC->>DB: UPDATE invoice SET status='paid'
    UC->>DB: INSERT outbox(type='invoice.paid', payload)
    DB-->>UC: COMMIT
    loop every second
        W->>DB: SELECT unsent rows ORDER BY id LIMIT 50
        W->>X: deliver (idempotency key = outbox id)
        W->>DB: mark sent / bump attempts + next_try
    end
```

Smoke-tested 2026-12-01 with CPython 3.x and an in-memory SQLite database (enqueue two rows, one delivery fails: one sent, the failed row gets `attempts = 1` and stays pending). Not tested under load or with concurrent workers.
```python
# infra/outbox.py — SQLite outbox for a single-process bot or desktop app (Python 3.11+, stdlib only)
import json
import sqlite3
import time
from typing import Callable

SCHEMA = """
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at REAL NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_try REAL NOT NULL DEFAULT 0,
  sent_at REAL
);
CREATE INDEX IF NOT EXISTS outbox_pending ON outbox(sent_at, next_try);
"""

def init(conn: sqlite3.Connection) -> None:
    conn.executescript(SCHEMA)

def enqueue(conn: sqlite3.Connection, event_type: str, payload: dict) -> None:
    """Call inside the same transaction as the state change."""
    conn.execute(
        "INSERT INTO outbox(type, payload, created_at) VALUES (?, ?, ?)",
        (event_type, json.dumps(payload, separators=(",", ":")), time.time()),
    )

def drain(conn: sqlite3.Connection, deliver: Callable[[int, str, dict], None],
          batch: int = 50, max_attempts: int = 10) -> int:
    """Deliver pending rows. `deliver` must be idempotent per id. Returns rows sent."""
    now = time.time()
    rows = conn.execute(
        "SELECT id, type, payload, attempts FROM outbox "
        "WHERE sent_at IS NULL AND next_try <= ? AND attempts < ? ORDER BY id LIMIT ?",
        (now, max_attempts, batch),
    ).fetchall()
    sent = 0
    for row_id, event_type, payload, attempts in rows:
        try:
            deliver(row_id, event_type, json.loads(payload))
        except Exception:
            backoff = min(3600, 2 ** attempts)      # 1 s, 2 s, 4 s ... capped at 1 h
            with conn:
                conn.execute("UPDATE outbox SET attempts = attempts + 1, next_try = ? WHERE id = ?",
                             (now + backoff, row_id))
            continue
        with conn:
            conn.execute("UPDATE outbox SET sent_at = ? WHERE id = ?", (time.time(), row_id))
        sent += 1
    return sent

# Usage inside a use case:
#   with conn:                                  # one transaction
#       conn.execute("UPDATE members SET level = ? WHERE ...", ...)
#       enqueue(conn, "level.up", {"guild": g, "user": u, "to": new_level})
```

Delivery is **at least once**: the worker can crash after delivering and before marking sent. Receivers must deduplicate by the outbox `id` (or an idempotency key derived from it). Rows that hit `max_attempts` need a visible "dead letter" view, not silent abandonment. Server-side queues and brokers: [[Background Jobs and Queues]], [[Webhooks Receiving and Sending Reliably]].

## Versioning events

In-process domain events can be refactored freely. Anything **persisted or sent** (outbox rows, event logs, sync messages, webhooks, Roblox `MessagingService` payloads) is a contract:

- Put `type` and `v` in every payload (`{"type":"level.up","v":2,...}`).
- Only add optional fields within a version. Renaming or removing a field means a new `v` and a reader that understands both until old rows drain.
- Upcast old versions at read time (a function `upgrade(event) -> latest shape`) so handlers only see the current shape.
- Never put secrets or full personal data in persisted events; store an ID and look the rest up.

## What great looks like

- [ ] Every event is a past-tense fact with an immutable payload, and every command is a direct call with one handler.
- [ ] The publisher/subscriber table is generated (`describe()`, a grep, or a test that snapshots it), not hand-maintained.
- [ ] One failing or slow subscriber cannot stop or delay the others or the publisher.
- [ ] Facts that must survive a crash go through an outbox in the same transaction as the state change; receivers are idempotent.
- [ ] Persisted or remote events carry `type` and `v`; old versions are upcast in one place.
- [ ] Subscriptions are disposed with their owner (window, scope, player, guild), and a leak test or memory check exists for long-running apps.
- [ ] Tests assert published events with a recording or real bus, and wiring for each important flow has one integration test.

## Telling an AI agent to keep the event design

```markdown
## Events (core/events.*)
- Use the bus only for past-tense facts other features react to. If exactly one thing must happen, call it directly.
- Correctness or safety steps (saving, charging, wiping secrets, permission checks) are never event subscribers.
- New event: add it to the EventMap / events module with a past-tense name, an immutable payload of IDs and values
  (no secrets, no live objects), and list publisher + subscribers in the PR description.
- Anything that must not be lost on restart goes through the outbox (infra/outbox.*), not the in-memory bus.
- Persisted/remote events need `type` and `v`. Never change an existing version's shape.
- Every subscription must be disposed by its owner. No async void / unawaited handlers.
```

### Common AI mistakes with events

| Mistake | Consequence | Correct move |
|---|---|---|
| Uses the bus for request/response (emit `getUser`, wait for `userLoaded`) | Hidden coupling, race conditions | Call the function |
| Emits an event per item in a loop (500 `item.added` events) | Subscribers do 500× the work | Emit one batched fact |
| Publishes before the state change is committed | Subscribers read stale or rolled-back data | Publish after commit; use the outbox for durability |
| Adds a global bus where a local signal or callback was enough | Everything becomes "spooky action at a distance" | Local event/signal first; bus for app-wide facts only |
| Puts the whole entity (with tokens or emails) in the payload | Secrets end up in logs and persisted events | IDs and the fields subscribers need |
| `setTimeout(() => bus.emit(...))` / `task.spawn` to "fix" ordering | Ordering bugs move instead of disappearing | Make the dependency explicit: direct call or a defined pipeline |

## Worked example: Discord bot — level-up announcements that survive restarts

**Before.** A Python (discord.py) bot posted "Level up!" messages directly inside the `on_message` handler after computing XP. When Discord rate-limited the channel, the handler waited, message processing backed up, and XP for later messages was counted late. During deploys, level-ups computed in the last seconds before shutdown were never announced.

**After.**

1. `LevelService.add_xp` updates the member row **and** enqueues a `level.up` outbox row in one SQLite transaction.
2. The in-process bus publishes `LevelUp` for instant, nice-to-have reactions (a reaction emoji on the triggering message).
3. An `OutboxWorker` task drains the table every 2 seconds and posts announcements, using the outbox `id` as a dedupe key stored in a `sent_announcements` table, so a crash between "posted" and "marked sent" does not post twice.
4. On start-up the worker resumes from whatever rows are unsent, so a deploy no longer loses announcements.

Not run — check before use.
```python
# features/levels/worker.py — runs as a background task started in setup_hook
import asyncio
import sqlite3

import discord

from infra import outbox

class OutboxWorker:
    def __init__(self, client: discord.Client, conn: sqlite3.Connection) -> None:
        self.client = client
        self.conn = conn
        self._task: asyncio.Task | None = None

    def start(self) -> None:
        self._task = asyncio.create_task(self._run(), name="outbox-worker")

    async def stop(self) -> None:
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass

    async def _run(self) -> None:
        while True:
            # sqlite3 is blocking: run the drain in a thread, deliver via the event loop
            await asyncio.to_thread(outbox.drain, self.conn, self._deliver_sync)
            await asyncio.sleep(2)

    def _deliver_sync(self, row_id: int, event_type: str, payload: dict) -> None:
        if event_type != "level.up":
            return
        future = asyncio.run_coroutine_threadsafe(self._announce(row_id, payload), self.client.loop)
        future.result(timeout=30)      # raises on failure -> outbox backs off and retries

    async def _announce(self, row_id: int, payload: dict) -> None:
        channel = self.client.get_channel(payload["channel_id"])
        if channel is None or not isinstance(channel, discord.abc.Messageable):
            return                       # channel deleted: treat as delivered (nothing to do)
        await channel.send(f"<@{payload['user_id']}> reached level {payload['to']}!",
                           allowed_mentions=discord.AllowedMentions(users=True))
```

The SQLite connection here is shared between the event loop thread and the worker thread; open it with `check_same_thread=False` and keep all writes inside short transactions, or give the worker its own connection (simpler and safer). The dedupe table is omitted for brevity. Bot structure and scaling: [[Discord Bot Architecture and Scaling]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Worked example

### Roblox simulator: one "level up" fact, five features, no god function

**Before.** `LevelService.addXp` grew a list of direct calls each time a feature wanted to react to levelling up. Every new system meant editing the levelling code, and the order of calls mattered in ways nobody wrote down (the quest check ran before the save, so a crash between them lost quest progress).

Not run — check before use.
```lua
-- BEFORE: LevelService knows every feature
function LevelService.addXp(player: Player, amount: number)
	local data = DataService.get(player)
	data.xp += amount
	while data.xp >= xpForLevel(data.level) do
		data.xp -= xpForLevel(data.level)
		data.level += 1
		QuestService.onLevel(player, data.level)          -- feature 1
		BadgeService.checkLevelBadges(player, data.level) -- feature 2 (yields: web call!)
		Remotes.LevelUp:FireClient(player, data.level)    -- feature 3
		UnlockService.unlockZones(player, data.level)     -- feature 4
		AnalyticsService.level(player, data.level)        -- feature 5, added last week
	end
end
```

Problems: a yielding badge call in the middle of a loop delays later features; an error in analytics stops zone unlocks; the levelling module requires five others, so requiring order gets fragile.

**After.** `LevelService` owns XP and level (the state) and announces a past-tense fact. Anything that **must** happen for correctness stays a direct call (saving the level is part of the state change). Everything else subscribes. A small typed signal isolates handler errors and runs each handler in its own thread, so a yield or error in one doesn't affect the others.

Not run — check before use.
```lua
--!strict
-- shared/Signal.lua — minimal typed signal: isolated handlers, disposable connections
export type Connection = { disconnect: (self: Connection) -> () }
export type Signal<T...> = {
	connect: (self: Signal<T...>, fn: (T...) -> ()) -> Connection,
	fire: (self: Signal<T...>, T...) -> (),
}

local Signal = {}

function Signal.new<T...>(name: string): Signal<T...>
	local handlers: { [number]: (T...) -> () } = {}
	local nextId = 0
	local self = {} :: any

	function self:connect(fn)
		nextId += 1
		local id = nextId
		handlers[id] = fn
		return { disconnect = function() handlers[id] = nil end }
	end

	function self:fire(...)
		for _, fn in handlers do
			task.spawn(function(...)                 -- each handler in its own thread
				local ok, err = pcall(fn, ...)
				if not ok then warn(`[{name}] handler failed: {err}`) end
			end, ...)
		end
	end

	return self
end

return Signal
```

```lua
--!strict
-- server/services/LevelService.lua — owns the state, announces facts
local Signal = require(game:GetService("ReplicatedStorage").Shared.Signal)

local LevelService = {}
LevelService.LevelledUp = Signal.new("LevelledUp") :: Signal.Signal<Player, number, number> -- player, old, new

function LevelService.addXp(player: Player, amount: number)
	local data = DataService.get(player)
	if not data then return end
	local old = data.level
	data.xp += amount
	while data.xp >= xpForLevel(data.level) do
		data.xp -= xpForLevel(data.level)
		data.level += 1
	end
	if data.level > old then
		LevelService.LevelledUp:fire(player, old, data.level)   -- one fact, after the state is consistent
	end
end

return LevelService
```

```lua
-- Each feature subscribes in its own Init(); LevelService requires none of them
LevelService.LevelledUp:connect(function(player, old, new)
	for level = old + 1, new do UnlockService.unlockZonesFor(player, level) end
end)
LevelService.LevelledUp:connect(function(player, _, new)
	Remotes.LevelUp:FireClient(player, new)                     -- integration event to the client
end)
LevelService.LevelledUp:connect(function(player, _, new)
	BadgeService.checkLevelBadges(player, new)                  -- may yield; doesn't block anyone
end)
```

Notes on the design:
- The event fires **once per addXp call** with old and new levels, not once per level, so a big XP grant doesn't fire 20 remote events.
- Handlers that need each intermediate level (zone unlocks) loop themselves.
- A **written subscriber list** goes at the top of `LevelService`: "LevelledUp → Unlocks, Quests, Badges, Client UI, Analytics". That's the documentation rule from the TL;DR.
- Signal libraries in the community (for example in Nevermore or RbxUtil) do the same with more features ([[Reference Repos - Roblox and Luau]]).

### C#: the same move in an example audio-switcher tray tool

`GameWatcher` used to call `AudioProfileController.Apply`, `OverlayService.Show`, `Telemetry.Track` and `TrayIcon.SetBusy` directly. Now it publishes `GameDetected(ProcessName, DeviceId)` on the typed bus from this note. Switching to the game's audio profile stays a **direct call through the use case** because the user paid for it to happen reliably; the overlay badge, tray icon and telemetry are subscribers, each with its own error isolation and dispatcher choice (UI subscribers marshal to the UI thread; telemetry stays on the pool).

## Pitfalls

- **Invisible control flow.** Keep a table in the feature's README of who publishes and who subscribes to each event, or generate it by searching for `Subscribe<`.
- **Re-entrancy.** A handler that publishes another event, which triggers the first one again. Avoid publishing from inside handlers, or queue the events.
- **Ordering assumptions.** Subscribers run in subscription order with the synchronous bus and in no defined order with background delivery. Never depend on it.
- **Leaks.** Long-lived bus plus short-lived subscriber that never disposes means the view model stays alive forever. Use `IDisposable` subscriptions or weak messengers.
- **Fat events.** Events carrying whole mutable objects. Send IDs and immutable snapshots, and **never secrets**.
- **Using events for request/response.** If you need an answer, call a method or use a command.
- **Safety-critical work in subscribers.** Wiping keys, restoring a system setting on exit: direct calls, not "hopefully someone subscribed".
- **`async void` handlers** whose exceptions bypass the bus's isolation.
- **Publishing inside an open transaction** and letting subscribers write to the same database, so a rollback leaves their side effects behind. Publish after commit, or use the outbox.
- **`asyncio.gather` without `return_exceptions=True`** in a Python bus: the first failing handler hides the rest.
- **Treating the outbox as exactly-once.** It is at-least-once; receivers deduplicate.

## Checklist

- [ ] Every event name is past tense; every command name is imperative.
- [ ] Safety-critical steps are direct calls, not subscribers.
- [ ] Every subscription is disposed with its owner.
- [ ] Each subscriber states its delivery thread.
- [ ] Event payloads are immutable records with no secrets.
- [ ] There's a publisher/subscriber table for the app (or a generated one).
- [ ] Streams of work use bounded channels, not the bus.

## Quick reference

| Event | Publisher | Subscribers (example app) |
|---|---|---|
| `SessionEnded` | `FocusSession` | NotificationMuter, TrayIconController, Analytics, ChatStatusSync |
| `GameDetected` | `GameProcessMonitor` | ProfileApplier (via queue), TrayIconController, EventLog |
| `SettingsChanged` | `SettingsService` | HotkeyRegistrar, ThemeService |
| `ProfileApplied` | `ApplyProfile` | EventLog, OverlayController |

## FAQ

**Event or direct call?**
Direct call when the step must happen for correctness or safety (wipe keys, save data, apply the paid feature). Event when the announcer shouldn't care who reacts, and a missing reaction is a bug in that feature, not in the announcer.

**Do I need MediatR notifications for an in-app bus?**
No. The small typed bus in this note, or `WeakReferenceMessenger`, covers in-process events without a dependency.

**Should handlers run synchronously or asynchronously?**
Synchronously for cheap UI updates that need ordering; asynchronously (channel or `Task.Run` per subscriber) for slow work. Never let one handler's exception stop the others.

**How do I avoid memory leaks with events?**
Make subscriptions `IDisposable` and dispose them with the window or scope, or use `WeakReferenceMessenger`. In Roblox, disconnect on `Destroying`/`PlayerRemoving` and clear per-player tables.

**What's the difference between an event bus and a store?**
A bus carries facts; a store holds state and derives views from it. If subscribers keep rebuilding the same state from events, you probably want a store ([[App State Management and Unidirectional Data Flow]]).

**How do I test code that publishes events?**
Inject a recording bus in tests and assert the published facts, or subscribe a test handler to the real bus. Test each subscriber by calling its handler with a constructed event.

**Are Roblox RemoteEvents the same thing?**
They're integration events across a trust boundary. The client can send anything, so treat every `OnServerEvent` as an untrusted request and validate it ([[Client-Server Architecture and Remote Security]]).

**Should I keep an event log?**
When you need history, audit or a sync base, yes; see the event log section above. Keep secrets out of event payloads, because logs outlive sessions.

**In-memory bus or outbox?**
In-memory for reactions that can be lost without harm (UI refresh, analytics, a reaction emoji). Outbox for facts with a user-visible or money consequence (emails, receipts, announcements, webhooks, sync pushes).

**Do I need Kafka, RabbitMQ or Redis streams?**
Not inside one app. A broker is for events between services or many workers; a single bot, desktop app or small SaaS is well served by an in-process bus plus a database outbox ([[Background Jobs and Queues]]).

**Should `emit` be awaited in TypeScript?**
Yes, by default. It makes order and errors visible and tests deterministic. Subscribers that are slow should hand work to a queue themselves.

## Unverified / changes fast

- `ObservableRecipient` constructor taking `IMessenger` and `IsActive` registration semantics are from memory of CommunityToolkit.Mvvm 8.x.
- Rx `Throttle` naming (debounce semantics) has been stable for years; System.Reactive version not checked.
- *(Added 2026-12-01, not run)* The discord.py worker uses `client.loop` and `asyncio.run_coroutine_threadsafe`; check against the discord.py version in use (2.x). SQLite threading defaults (`check_same_thread`) are from memory of the Python 3.11–3.13 standard library.

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — VS Code's event emitters and disposables; Linear's sync engine built on a stream of changes.
- [[Reference Repos - Roblox and Luau]] — Nevermore and RbxUtil signal implementations.
- [[Reference Repos - Godot, Unity and Indie Games]] — Chop Chop (Unity open project) uses ScriptableObject event channels; Godot signals are built in.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — debounce and throttle for event streams.
- Martin Fowler, "What do you mean by 'Event-Driven'?" — https://martinfowler.com/articles/201701-event-driven.html
- CommunityToolkit.Mvvm Messenger docs — https://learn.microsoft.com/dotnet/communitytoolkit/mvvm/messenger
- ReactiveX (Rx) operator reference — https://reactivex.io/documentation/operators.html
- Chris Richardson, "Transactional outbox" pattern — https://microservices.io/patterns/data/transactional-outbox.html
- Python docs, `asyncio.gather` (`return_exceptions`) — https://docs.python.org/3/library/asyncio-task.html

## Sources

- https://learn.microsoft.com/zh-cn/dotnet/api/system.threading.channels.boundedchanneloptions.fullmode — FullMode behaviour.
- https://source.dot.net/System.Threading.Channels/System/Threading/Channels/BoundedChannelFullMode.cs.html — enum values.
- https://www.nuget.org/packages/CommunityToolkit.Mvvm — 8.4.2 latest seen, checked 2026-11.
- Everything else (event bus, Rx operators, EventTarget pattern) is from general knowledge.

## Related

- [[Concurrency Models - .NET, TypeScript, Python and Luau]] — channels and background loops
- [[MVVM and Dependency Injection]] — messenger and DI
- [[App State Management and Unidirectional Data Flow]] — when events become a central store
- [[State Machines for Apps and Games]] — transitions as events
- [[IPC and Background Workers]] — events across processes
- [[Offline-first and Sync]] — event logs as a sync base
- [[Background Jobs and Queues]] · [[Webhooks Receiving and Sending Reliably]] — durable delivery beyond one process
- [[Discord Bot Architecture and Scaling]] — the bot worked example in context
- [[Software Architecture MOC]]
- [[Pipelines and Middleware Architecture]] — when the job is a pipeline or a middleware chain, not events
