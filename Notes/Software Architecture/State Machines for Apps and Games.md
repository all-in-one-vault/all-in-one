---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, state-machines]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Replacing boolean soup with explicit state machines in C#, TypeScript and Luau: a hand-written transition table with a side-effect driver (connection/reconnect), Stateless 5.x for licence activation with guards and substates, a pushdown State-pattern stack for game menus, C# 15 closed hierarchies for states with data, persistence, testing and diagrams."
use-when: ["an object has several bools that are only valid in some combinations", "building reconnect, licence activation, updater or lock/unlock flows", "structuring game or overlay modes (menu, playing, paused, settings)", "an async race leaves the app 'stuck' in a wrong state", "choosing between a hand-written table, the State pattern and the Stateless library"]
stack: [csharp, dotnet, typescript, luau, python, gdscript]
level: intermediate
---

# State Machines for Apps and Games

> [!summary] TL;DR
> - Several related `bool`s = a hidden state machine with bugs. Four bools give 16 combinations, of which maybe five are legal. **Make the states explicit.**
> - Keep the **transition table pure** (no IO) and put side effects in a **driver** that reacts to transitions. The table is then trivially testable.
> - An unknown (state, trigger) pair should be **ignored and logged**. That alone fixes many async races ("retry fired after the user pressed Disconnect").
> - Hand-written enum table for 3–8 states; **State pattern with a stack** for game/overlay modes; **Stateless** (5.21.0 seen, targets net8–net11) for guards, substates and generated diagrams; **C# 15 `closed` hierarchies** (.NET 11) when states carry data.
> - Log every transition as `from -> to (trigger)`. It turns "it got stuck" bug reports into one-line diagnoses.

## Use this note when

- You see `_isConnecting && !_hasError && _retrying` style code.
- A flow has steps that must happen in order (activation, onboarding, update download, unlock).
- Game or overlay modes stack (pause over gameplay, settings over pause).
- **Read instead:** [[Design Patterns That Matter in Apps]] for the other patterns, [[Game Programming Patterns]] for engine-level state and the game loop, [[Concurrency Models - .NET, TypeScript, Python and Luau]] for the async plumbing, [[Licensing and Anti-Piracy]] for what licence states unlock.

If an object has several `bool` flags that are only valid in some combinations, it already *is* a state machine, just an undocumented one with bugs. Think of `_isConnecting`, `_isConnected`, `_isRetrying`, `_hasError`. Making the states explicit fixes three things:
- illegal combinations can't happen,
- every transition has one place to live,
- you can draw the diagram, test it, and log it.

Where this shows up in typical apps and games:
- **Connection state:** sync, licence server, game API, a device over HID.
- **App or session state:** an app lock screen Locked, Unlocking, Unlocked, AutoLocking; a focus timer Idle, Focusing, OnBreak, Paused. Updater Idle, Checking, Downloading, ReadyToRestart.
- **Game state:** menu, playing, paused, game over, plus overlay modes in [[Overlays, FPS Counters and Anti-Cheat Safety]].
- **UI flows:** onboarding wizards, licence activation.

## Three ways to implement one

| Approach | Best for | Cost |
|---|---|---|
| Enum plus transition table | 3 to 8 states, simple triggers | Hand-written, tiny, no dependency |
| State pattern (one class per state) | Each state has lots of *behaviour* (game states, tools in an editor) | More classes |
| Stateless library | Guards, entry and exit actions, substates, async, diagrams generated for you | NuGet dependency (5.21.0 was the latest listing seen, targeting net8.0–net11.0) |

On .NET 11, C# 15 **`union`** and **`closed`** types add a fourth option: states that carry data, with switch exhaustiveness checked by the compiler. It's covered in Example 4.

### Vocabulary

| Term | Meaning |
|---|---|
| **State** | A named situation the object is in (`Connected`) |
| **Trigger / event** | Something that happened (`Dropped`) |
| **Transition** | (state, trigger) → new state |
| **Guard** | A condition that must be true for the transition (`PermitIf`) |
| **Entry/exit action** | Side effect when entering/leaving a state |
| **Internal transition** | Handle a trigger without changing state (no exit/entry) |
| **Re-entry** | Transition to the same state, running exit then entry |
| **Substate / hierarchical state** | `GracePeriod` *is* `Active` for "is licensed" checks |
| **Pushdown automaton** | A stack of states: push pause over play, pop back |

## Before and after: boolean soup

Not run — check before use.
```csharp
// BEFORE: which combinations are legal? Nobody knows.
private bool _isConnecting, _isConnected, _isRetrying, _hasError;

private async void OnDropped()
{
    _isConnected = false;
    _isRetrying = true;
    await Task.Delay(5000);
    if (!_isConnected) await ConnectAsync();   // bug: runs even if the user pressed Disconnect meanwhile
}
```

The "after" is Example 1. The race above disappears because `(Disconnected, RetryTimerElapsed)` has no table entry.

## Example 1: connection state with a hand-written table

```mermaid
stateDiagram-v2
    [*] --> Disconnected
    Disconnected --> Connecting: Connect
    Connecting --> Connected: Succeeded
    Connecting --> Reconnecting: Failed
    Connected --> Reconnecting: Dropped
    Reconnecting --> Connecting: RetryTimerElapsed
    Reconnecting --> Faulted: GaveUp
    Connected --> Disconnected: Disconnect
    Reconnecting --> Disconnected: Disconnect
    Connecting --> Disconnected: Disconnect
    Faulted --> Connecting: Connect
```

Not run — check before use.
```csharp
public enum ConnState { Disconnected, Connecting, Connected, Reconnecting, Faulted }
public enum ConnTrigger { Connect, Succeeded, Failed, Dropped, RetryTimerElapsed, GaveUp, Disconnect }

public sealed class ConnectionStateMachine(ConnState initial = ConnState.Disconnected)
{
    private static readonly Dictionary<(ConnState, ConnTrigger), ConnState> Table = new()
    {
        [(ConnState.Disconnected, ConnTrigger.Connect)]           = ConnState.Connecting,
        [(ConnState.Faulted,      ConnTrigger.Connect)]           = ConnState.Connecting,
        [(ConnState.Connecting,   ConnTrigger.Succeeded)]         = ConnState.Connected,
        [(ConnState.Connecting,   ConnTrigger.Failed)]            = ConnState.Reconnecting,
        [(ConnState.Connected,    ConnTrigger.Dropped)]           = ConnState.Reconnecting,
        [(ConnState.Reconnecting, ConnTrigger.RetryTimerElapsed)] = ConnState.Connecting,
        [(ConnState.Reconnecting, ConnTrigger.GaveUp)]            = ConnState.Faulted,
        [(ConnState.Connecting,   ConnTrigger.Disconnect)]        = ConnState.Disconnected,
        [(ConnState.Connected,    ConnTrigger.Disconnect)]        = ConnState.Disconnected,
        [(ConnState.Reconnecting, ConnTrigger.Disconnect)]        = ConnState.Disconnected,
    };

    // Exposed for tests and for generating the diagram above
    public static IReadOnlyDictionary<(ConnState From, ConnTrigger Trigger), ConnState> Transitions => Table;

    private readonly Lock _gate = new();   // System.Threading.Lock (.NET 9+); use 'object' on older targets
    public ConnState State { get; private set; } = initial;
    public event Action<ConnState, ConnState, ConnTrigger>? Transitioned;

    public bool Fire(ConnTrigger trigger)
    {
        ConnState from, to;
        lock (_gate)
        {
            from = State;
            if (!Table.TryGetValue((from, trigger), out to)) return false; // ignored: log at Debug
            State = to;
        }
        Transitioned?.Invoke(from, to, trigger);   // raise outside the lock
        return true;
    }
}
```

The constructor now takes an initial state, which is what the tests below need (the earlier `TestMachines.StartingIn` helper was never defined). The **driver** owns the side effects and reacts to transitions. Keeping the table pure (no IO) makes it trivially testable:

Not run — check before use.
```csharp
public sealed class SyncConnection : IAsyncDisposable
{
    private readonly ConnectionStateMachine _sm = new();
    private readonly ISyncTransport _transport;
    private readonly TimeProvider _clock;
    private readonly ILogger<SyncConnection> _log;
    private readonly CancellationTokenSource _life = new();
    private int _attempt;

    public SyncConnection(ISyncTransport transport, TimeProvider clock, ILogger<SyncConnection> log)
    {
        _transport = transport; _clock = clock; _log = log;
        _sm.Transitioned += OnTransition;
        _transport.Dropped += () => _sm.Fire(ConnTrigger.Dropped);
    }

    public ConnState State => _sm.State;
    public void Connect() => _sm.Fire(ConnTrigger.Connect);
    public void Disconnect() => _sm.Fire(ConnTrigger.Disconnect);

    private void OnTransition(ConnState from, ConnState to, ConnTrigger why)
    {
        _log.LogInformation("Sync {From} -> {To} ({Trigger})", from, to, why);   // one line per transition
        switch (to)
        {
            case ConnState.Connecting:
                _ = ConnectOnceAsync();                        // fire-and-forget, but exceptions are handled inside
                break;
            case ConnState.Connected:
                _attempt = 0;
                break;
            case ConnState.Reconnecting:
                _ = ScheduleRetryAsync();
                break;
            case ConnState.Disconnected:
                _ = _transport.CloseAsync();
                break;
        }
    }

    private async Task ConnectOnceAsync()
    {
        try
        {
            await _transport.OpenAsync(_life.Token);
            _sm.Fire(ConnTrigger.Succeeded);
        }
        catch (OperationCanceledException) { }
        catch (Exception ex) { _log.LogWarning(ex, "Connect failed"); _sm.Fire(ConnTrigger.Failed); }
    }

    private async Task ScheduleRetryAsync()
    {
        _attempt++;
        if (_attempt > 8) { _sm.Fire(ConnTrigger.GaveUp); return; }
        // Exponential backoff with full jitter, capped at 60 s
        var cap = Math.Min(60, Math.Pow(2, _attempt));
        var delay = TimeSpan.FromSeconds(Random.Shared.NextDouble() * cap);
        try { await Task.Delay(delay, _clock, _life.Token); } catch (OperationCanceledException) { return; }
        _sm.Fire(ConnTrigger.RetryTimerElapsed);   // ignored if the user pressed Disconnect meanwhile
    }

    public async ValueTask DisposeAsync() { _life.Cancel(); await _transport.CloseAsync(); _life.Dispose(); }
}

public interface ISyncTransport
{
    event Action Dropped;
    Task OpenAsync(CancellationToken ct);
    Task CloseAsync();
}
```

Notice how "retry timer fires after the user disconnected" is handled for free. The table has no `(Disconnected, RetryTimerElapsed)` entry, so the trigger is ignored. That race is exactly the kind of bug the bool-flag version gets wrong.

**Subtle issue left in the sketch:** a stale `ConnectOnceAsync` from an *earlier* `Connecting` can still fire `Succeeded` after Disconnect → Connect. For full safety, tag each attempt with a generation number and ignore results from old generations (the same trick as the TypeScript `latestQuery` pattern in [[Concurrency Models - .NET, TypeScript, Python and Luau]]).

## Example 2: the same machine with Stateless

Stateless adds **guards** (`PermitIf`), **entry and exit actions**, **parameterised triggers**, **substates**, **internal transitions**, **re-entry** (`PermitReentry`), **async** (`FireAsync`, `OnEntryAsync`), external state storage (constructor with a getter and setter) and diagram export (`MermaidGraph.Format`, `UmlDotGraph.Format`).

Not run — check before use.
```csharp
using Stateless;
using Stateless.Graph;

public sealed class LicenseActivation
{
    public enum S { Unlicensed, Activating, Active, GracePeriod, Expired }
    public enum T { Activate, ServerOk, ServerRejected, Offline, Expire, Renewed }

    private readonly StateMachine<S, T> _m = new(S.Unlicensed);
    private readonly StateMachine<S, T>.TriggerWithParameters<string> _activate;

    public LicenseActivation(ILicenseVerifier verifier)
    {
        _activate = _m.SetTriggerParameters<string>(T.Activate);

        _m.Configure(S.Unlicensed)
            .Permit(T.Activate, S.Activating);

        _m.Configure(S.Activating)
            .OnEntryFromAsync(_activate, async key =>
            {
                var r = await verifier.VerifyAsync(key);
                await _m.FireAsync(r switch
                {
                    VerifyResult.Ok => T.ServerOk,
                    VerifyResult.Rejected => T.ServerRejected,
                    _ => T.Offline,
                });
            })
            .Permit(T.ServerOk, S.Active)
            .Permit(T.ServerRejected, S.Unlicensed)
            .Permit(T.Offline, S.GracePeriod);

        _m.Configure(S.Active)
            .Permit(T.Expire, S.Expired)
            .Permit(T.Offline, S.GracePeriod);

        _m.Configure(S.GracePeriod)          // offline but trusted for N days
            .SubstateOf(S.Active)            // "is licensed" checks still pass
            .Permit(T.Renewed, S.Active)
            .Permit(T.Expire, S.Expired);

        _m.Configure(S.Expired)
            .Permit(T.Activate, S.Activating);

        _m.OnUnhandledTrigger((state, trigger) => { /* log and ignore instead of throwing */ });
    }

    public bool IsLicensed => _m.IsInState(S.Active);         // true in GracePeriod too (substate)
    public Task ActivateAsync(string key) => _m.FireAsync(_activate, key);
    public string ToMermaid() => MermaidGraph.Format(_m.GetInfo()); // paste into your notes!
}

public enum VerifyResult { Ok, Rejected, Unreachable }
public interface ILicenseVerifier { Task<VerifyResult> VerifyAsync(string key); }
```

Points to know about Stateless (verified against the README on 2026-11-27 unless marked):
- By default an unhandled trigger **throws**. Set `OnUnhandledTrigger` to log instead (README confirms).
- The README says the machine "remains single-threaded and may not be used concurrently by multiple threads" even when async. **Fire from one thread or under a lock.**
- `OnEntryFromAsync` **exists** (confirmed in `src/Stateless/StateConfiguration.Async.cs` on the `dev` branch, 2026-11-28), including `OnEntryFromAsync<TArg0>(TriggerWithParameters<TArg0>, Func<TArg0, Task>)` as used above and a variant that also receives the `Transition`. The same file has `OnExitAsync`, `OnActivateAsync`/`OnDeactivateAsync`, `PermitIfAsync` (async guards), `PermitDynamicAsync` and `InternalTransitionAsync`. Check that the overloads you use are in the NuGet version you install (latest seen: **5.21.0**, published 2026-11-22).
- Firing a trigger from inside an entry action is re-entrant. `FiringMode` **exists** with two members, `Immediate` and `Queued`, set through the constructors `StateMachine(TState initialState, FiringMode firingMode)` and `StateMachine(Func<TState> stateAccessor, Action<TState> stateMutator, FiringMode firingMode)`. In the `dev` source the constructors without the argument default to `FiringMode.Queued`, which the doc comment calls the recommended mode because it guarantees run-to-completion; `Immediate` does not (confirmed 2026-11-28). In queued mode, a `FireAsync` called while another trigger is being processed returns once the trigger is queued, not when it has run, so don't rely on the state having changed when the call returns. The safest pattern is still: the entry action starts the verify call and the result trigger is fired from outside the action.
- Licence states and what they unlock are covered in [[Licensing and Anti-Piracy]] and [[Free vs Pro Feature Splits]].

A guard example for the updater:

Not run — check before use.
```csharp
updater.Configure(U.ReadyToRestart)
    .PermitIf(U.RestartNow, U.Restarting, () => !gameDetector.IsGameRunning, "no game running")  // never restart mid-match
    .InternalTransition(U.CheckAgain, _ => log.LogDebug("Already have an update staged"));
```

## Example 3: game and overlay state with the State pattern and a stack

Game states have rich behaviour (update, draw, input) and often **stack**: pause sits *on top of* playing, and a settings menu sits on top of pause. Use a pushdown automaton, which is a stack of state objects:

```mermaid
stateDiagram-v2
    [*] --> MainMenu
    MainMenu --> Playing: Start
    Playing --> Paused: Esc (push)
    Paused --> Playing: Esc (pop)
    Paused --> Settings: Settings (push)
    Settings --> Paused: Back (pop)
    Playing --> GameOver: PlayerDied (replace)
    GameOver --> MainMenu: Continue (replace)
```

Not run — check before use.
```csharp
public interface IGameState
{
    void Enter(GameStack stack) { }
    void Exit() { }
    void Update(TimeSpan dt);
    void Draw(IRenderer r);
    /// Return true if the input was consumed.
    bool HandleInput(InputEvent e);
    /// Lets the state below keep drawing (pause menu over the frozen game).
    bool IsOverlay => false;
}

public sealed class GameStack
{
    private readonly List<IGameState> _states = [];

    public void Push(IGameState s) { _states.Add(s); s.Enter(this); }
    public void Pop() { var top = _states[^1]; _states.RemoveAt(_states.Count - 1); top.Exit(); }
    public void Replace(IGameState s) { while (_states.Count > 0) Pop(); Push(s); }

    public void Update(TimeSpan dt) { if (_states.Count > 0) _states[^1].Update(dt); }   // only the top updates

    public void Draw(IRenderer r)
    {
        // Draw from the lowest visible state upward
        int start = _states.Count - 1;
        while (start > 0 && _states[start].IsOverlay) start--;
        for (int i = start; i < _states.Count; i++) _states[i].Draw(r);
    }

    public void HandleInput(InputEvent e)
    {
        for (int i = _states.Count - 1; i >= 0; i--)
            if (_states[i].HandleInput(e)) return;
    }
}

public sealed class PausedState : IGameState
{
    private GameStack _stack = null!;
    public bool IsOverlay => true;
    public void Enter(GameStack stack) => _stack = stack;
    public void Update(TimeSpan dt) { }                    // game world frozen
    public void Draw(IRenderer r) => r.DrawDimmedPanel("Paused");
    public bool HandleInput(InputEvent e)
    {
        if (e.Key == Key.Escape) { _stack.Pop(); return true; }
        if (e.Key == Key.S) { _stack.Push(new SettingsState()); return true; }
        return true;                                       // modal: swallow everything
    }
}
```

One trap: `Pop()` called from inside `HandleInput` while `HandleInput` is iterating the list. The loop above returns immediately after a consuming handler, so it's safe; if you add "continue to the next state" logic, iterate a copy or queue stack operations until the end of the frame. Roblox and engine-specific state handling lives in the game sections of the vault ([[Game Architecture - Loop, Systems and ECS]]). This pattern is engine-agnostic.

## Example 4: states that carry data (C# 15 on .NET 11)

When each state has different data, for example `Reconnecting` needs the attempt number and `Faulted` needs the error, a closed hierarchy or a union makes illegal data unrepresentable. This needs C# 15, which ships with .NET 11 (STS, released 2026-11-10). It isn't available on .NET 10 LTS projects without moving the target framework.

Not run — check before use.
```csharp
public closed record class Conn;
public sealed record class Disconnected : Conn;
public sealed record class Connecting(int Attempt) : Conn;
public sealed record class Connected(DateTimeOffset Since, string ServerVersion) : Conn;
public sealed record class Reconnecting(int Attempt, TimeSpan Delay) : Conn;
public sealed record class Faulted(string Reason) : Conn;

static string StatusText(Conn c) => c switch
{
    Disconnected      => "Offline",
    Connecting(var n) => n == 1 ? "Connecting…" : $"Connecting (try {n})…",
    Connected(var since, _) => $"Online since {since:t}",
    Reconnecting(var n, var d) => $"Lost connection, retrying in {d.TotalSeconds:0}s",
    Faulted(var why)  => $"Couldn't connect: {why}",
    // no default arm needed: the compiler knows every case
};
```

Per the Learn page: `closed` is a contextual keyword; a closed class can only be derived from within its declaring assembly, is implicitly `abstract`, and can't be combined with `sealed`, `static` or explicit `abstract`. Exhaustiveness covers **direct** descendants only; mark intermediate classes `closed` too if they have subclasses. On .NET 10 you get the same shape with an `abstract record` plus a `_ => throw new UnreachableException()` arm, just without the compiler checking that every case is handled.

A transition function over data-carrying states stays pure:

Not run — check before use.
```csharp
static Conn Next(Conn state, ConnTrigger t) => (state, t) switch
{
    (Disconnected or Faulted, ConnTrigger.Connect)      => new Connecting(1),
    (Connecting c, ConnTrigger.Failed)                  => new Reconnecting(c.Attempt, Backoff(c.Attempt)),
    (Reconnecting r, ConnTrigger.RetryTimerElapsed)     => r.Attempt >= 8 ? new Faulted("Gave up after 8 tries") : new Connecting(r.Attempt + 1),
    (Connected, ConnTrigger.Dropped)                    => new Reconnecting(1, Backoff(1)),
    (_, ConnTrigger.Disconnect)                         => new Disconnected(),
    _                                                   => state,          // ignore unknown pairs
};
```

## Other stacks

**TypeScript:** a discriminated union plus a reducer is the idiomatic hand-written machine; XState is the library option with statecharts, actors and a visual inspector (*current major version not checked*).

Not run — check before use.
```typescript
type Conn =
  | { kind: "disconnected" }
  | { kind: "connecting"; attempt: number }
  | { kind: "connected"; since: number }
  | { kind: "reconnecting"; attempt: number; delayMs: number }
  | { kind: "faulted"; reason: string };

type Trigger = "connect" | "succeeded" | "failed" | "dropped" | "retry" | "disconnect";

export function next(s: Conn, t: Trigger): Conn {
  switch (s.kind) {
    case "disconnected":
    case "faulted":
      return t === "connect" ? { kind: "connecting", attempt: 1 } : s;
    case "connecting":
      if (t === "succeeded") return { kind: "connected", since: Date.now() };
      if (t === "failed") return { kind: "reconnecting", attempt: s.attempt, delayMs: 1000 * 2 ** s.attempt };
      return t === "disconnect" ? { kind: "disconnected" } : s;
    case "connected":
      if (t === "dropped") return { kind: "reconnecting", attempt: 1, delayMs: 1000 };
      return t === "disconnect" ? { kind: "disconnected" } : s;
    case "reconnecting":
      if (t === "retry") return s.attempt >= 8 ? { kind: "faulted", reason: "gave up" } : { kind: "connecting", attempt: s.attempt + 1 };
      return t === "disconnect" ? { kind: "disconnected" } : s;
  }
}
```

With `strict` on, TypeScript errors if a `case` is missing and the function's return type isn't satisfied.

**Luau (Roblox round system):**

Not run — check before use.
```lua
--!strict
export type RoundState = "Intermission" | "Starting" | "InRound" | "Ending"

local Transitions: { [RoundState]: { [string]: RoundState } } = {
    Intermission = { EnoughPlayers = "Starting" },
    Starting     = { CountdownDone = "InRound", NotEnoughPlayers = "Intermission" },
    InRound      = { TimeUp = "Ending", OneTeamLeft = "Ending" },
    Ending       = { ResultsShown = "Intermission" },
}

local RoundMachine = {}
RoundMachine.__index = RoundMachine

function RoundMachine.new(onTransition: (RoundState, RoundState, string) -> ())
    return setmetatable({ state = "Intermission" :: RoundState, onTransition = onTransition }, RoundMachine)
end

function RoundMachine:Fire(trigger: string): boolean
    local nextState = Transitions[self.state][trigger]
    if not nextState then return false end          -- ignore unknown pairs (e.g. TimeUp during Ending)
    local from = self.state
    self.state = nextState
    self.onTransition(from, nextState, trigger)
    return true
end

return RoundMachine
```

Keep the round machine on the **server**; replicate the current state to clients via an attribute or a remote, never let clients fire triggers directly ([[Client-Server Architecture and Remote Security]]).

## Persisting state

- Persist the **state name plus its data**, not the history (unless you need it).
- Some states must **not** survive a restart: `Unlocked` (app lock), `Connecting`, `Downloading`. Map them to a safe state on load (`Locked`, `Disconnected`, `Idle` with "resume download?").
- Version the persisted shape like any settings file ([[Configuration and Feature Flags]]).

| Persisted state | On next launch |
|---|---|
| App lock `Unlocked` | `Locked` (always) |
| Licence `GracePeriod(startedAt)` | Keep, recompute remaining days with `TimeProvider` |
| Updater `ReadyToRestart(version)` | Keep, offer restart |
| Connection `Reconnecting` | `Disconnected`, then auto-connect if the setting says so |

## Testing state machines

Test the table, not the side effects:

Not run — check before use.
```csharp
[Theory]
[InlineData(ConnState.Disconnected, ConnTrigger.Connect, ConnState.Connecting)]
[InlineData(ConnState.Connected, ConnTrigger.Dropped, ConnState.Reconnecting)]
[InlineData(ConnState.Reconnecting, ConnTrigger.Disconnect, ConnState.Disconnected)]
public void Legal_transitions(ConnState from, ConnTrigger t, ConnState expected)
{
    var sm = new ConnectionStateMachine(from);
    Assert.True(sm.Fire(t));
    Assert.Equal(expected, sm.State);
}

[Fact]
public void Retry_after_disconnect_is_ignored()
{
    var sm = new ConnectionStateMachine(ConnState.Disconnected);
    Assert.False(sm.Fire(ConnTrigger.RetryTimerElapsed));
    Assert.Equal(ConnState.Disconnected, sm.State);
}

[Fact]
public void Every_state_can_reach_Disconnected()   // a structural property, checked over the whole table
{
    foreach (var s in Enum.GetValues<ConnState>().Where(s => s is not (ConnState.Disconnected or ConnState.Faulted)))
        Assert.True(ConnectionStateMachine.Transitions.ContainsKey((s, ConnTrigger.Disconnect)), $"{s} can't disconnect");
}
```

Also:
- **Driver tests** with a fake transport and `FakeTimeProvider`: drop the connection, advance time, assert a reconnect attempt; press Disconnect during the delay, advance time, assert *no* reconnect.
- **Property-based tests** fire random trigger sequences and assert invariants ("never Connected without a successful Open") — see [[Property-Based Testing and Fuzzing]].
- **Snapshot the generated Mermaid** (`MermaidGraph.Format`) with Verify so an accidental transition change shows up in review ([[Snapshot Testing with Verify]]).

Also log every transition as `from -> to (trigger)`. A one-line log per transition makes most "it got stuck" bug reports easy to diagnose ([[Notifications Settings Logging and System Integration]]).

## Decision guide

| Situation | Choose |
|---|---|
| 3–8 states, triggers are simple, no data per state | Enum + dictionary table |
| States carry different data, on .NET 11 | `closed` record hierarchy + pure `Next` function |
| States carry data, on .NET 10 | `abstract record` hierarchy + `UnreachableException` default arm |
| Guards, substates, entry/exit actions, diagrams | Stateless |
| Rich per-state behaviour (update/draw/input) | State pattern classes |
| Modes stack (pause over play) | Pushdown stack of states |
| TypeScript UI flow | Discriminated union + reducer, or XState for complex statecharts |
| Roblox rounds/matches | Server-side Luau table machine |

## Worked example

The four examples above cover a connection, Stateless, a game-state stack, data-carrying states and (under Other stacks) a Roblox round. This one is the state machine that matters most in any app with a lock screen (an encrypted journal here; a 2FA app or file encryptor has the same shape): **the lock lifecycle**, including the async race that a boolean `IsUnlocked` can't express.

### Example encrypted journal app: lock/unlock with a slow KDF in the middle

**Before.** `IsUnlocked` plus `IsUnlocking` plus `FailedAttempts`. The bug: the user starts unlocking (Argon2id takes ~0.5–1 s with strong parameters), then Windows locks the session. `SessionSwitch` called `Lock()`, which did nothing because the journal wasn't unlocked yet. Then the KDF finished and **unlocked the journal behind a locked Windows session**.

Not run — check before use.
```csharp
// BEFORE: the race
public async Task UnlockAsync(string passphrase)
{
    IsUnlocking = true;
    var key = await _kdf.DeriveAsync(passphrase);   // ~1 s; Windows locks meanwhile
    _journal = Open(key);                          // ...and we unlock anyway
    IsUnlocked = true; IsUnlocking = false;
}
public void Lock() { if (!IsUnlocked) return; /* wipe */ IsUnlocked = false; }   // no-op during Unlocking
```

**States and triggers.**

| State \ Trigger | `UnlockRequested` | `KeyDerived` | `KeyRejected` | `LockRequested` | `LockoutExpired` |
|---|---|---|---|---|---|
| `Locked` | → `Unlocking` | ignore (stale) | ignore (stale) | stay | — |
| `Unlocking` | ignore (already) | → `Unlocked` | → `Locked` or `LockedOut` | → `Locked` (**cancel**) | — |
| `Unlocked` | ignore | ignore | ignore | → `Locked` | — |
| `LockedOut` | ignore (show timer) | ignore | ignore | stay | → `Locked` |

The two cells that fix the bug: `LockRequested` while `Unlocking` goes to `Locked` and cancels the derivation, and a `KeyDerived` that arrives in any state other than `Unlocking` is **stale and ignored**. A generation number makes "stale" precise.

Not run — check before use.
```csharp
public enum JournalState { Locked, Unlocking, Unlocked, LockedOut }

public abstract record JournalTrigger
{
    public sealed record UnlockRequested(ReadOnlyMemory<char> Passphrase) : JournalTrigger;
    public sealed record KeyDerived(int Generation, JournalKey Key) : JournalTrigger;
    public sealed record KeyRejected(int Generation) : JournalTrigger;
    public sealed record LockRequested(LockReason Reason) : JournalTrigger;
    public sealed record LockoutExpired : JournalTrigger;
}

// Pure table: (state, trigger, context) -> (next state, effect). No IO.
public static class JournalTransitions
{
    public const int MaxAttempts = 5;

    public static (JournalState Next, JournalEffect Effect) Next(JournalState s, JournalTrigger t, int generation, int failures) =>
        (s, t) switch
        {
            (JournalState.Locked, JournalTrigger.UnlockRequested u)                      => (JournalState.Unlocking, new JournalEffect.StartDerive(generation + 1, u.Passphrase)),
            (JournalState.Unlocking, JournalTrigger.KeyDerived k) when k.Generation == generation
                                                                                     => (JournalState.Unlocked, new JournalEffect.OpenJournal(k.Key)),
            (JournalState.Unlocking, JournalTrigger.KeyRejected r) when r.Generation == generation
                                                                                     => failures + 1 >= MaxAttempts
                                                                                        ? (JournalState.LockedOut, JournalEffect.StartLockoutTimer.Instance)
                                                                                        : (JournalState.Locked, JournalEffect.CountFailure.Instance),
            (JournalState.Unlocking, JournalTrigger.LockRequested)                      => (JournalState.Locked, JournalEffect.CancelDerive.Instance),
            (JournalState.Unlocked, JournalTrigger.LockRequested l)                     => (JournalState.Locked, new JournalEffect.WipeAndClose(l.Reason)),
            (JournalState.LockedOut, JournalTrigger.LockoutExpired)                     => (JournalState.Locked, JournalEffect.ResetFailures.Instance),
            _                                                                        => (s, JournalEffect.Ignore.Instance),   // stale or not allowed: log it
        };
}
```

The **driver** owns the state, the generation counter and the `CancellationTokenSource`, runs effects, and serialises triggers through a single-reader channel so two triggers never interleave ([[Concurrency Models - .NET, TypeScript, Python and Luau]]):

Not run — check before use.
```csharp
public sealed class JournalMachine(IKeyDerivation kdf, IJournalOpener opener, ILogger<JournalMachine> log)
{
    private readonly Channel<JournalTrigger> _inbox = Channel.CreateUnbounded<JournalTrigger>(new() { SingleReader = true });
    private JournalState _state = JournalState.Locked;
    private int _generation, _failures;
    private CancellationTokenSource? _derive;

    public void Fire(JournalTrigger t) => _inbox.Writer.TryWrite(t);

    public async Task RunAsync(CancellationToken ct)
    {
        await foreach (var t in _inbox.Reader.ReadAllAsync(ct))
        {
            var (next, effect) = JournalTransitions.Next(_state, t, _generation, _failures);
            if (effect is JournalEffect.Ignore)
            {
                log.LogDebug("Ignored {Trigger} in {State}", t.GetType().Name, _state);   // never log the passphrase
                continue;
            }
            log.LogInformation("Journal {From} -> {To} ({Trigger})", _state, next, t.GetType().Name);
            _state = next;
            await RunEffectAsync(effect);
        }
    }

    private async Task RunEffectAsync(JournalEffect e)
    {
        switch (e)
        {
            case JournalEffect.StartDerive s:
                _generation = s.Generation;
                _derive = new CancellationTokenSource();
                _ = DeriveAsync(s.Generation, s.Passphrase, _derive.Token);   // result comes back as a trigger
                break;
            case JournalEffect.CancelDerive:
                _derive?.Cancel();
                _generation++;                                             // any late KeyDerived is now stale
                break;
            case JournalEffect.OpenJournal o:
                await opener.OpenAsync(o.Key);
                break;
            case JournalEffect.WipeAndClose w:
                await opener.CloseAndWipeAsync(w.Reason);
                break;
            case JournalEffect.CountFailure: _failures++; break;
            case JournalEffect.ResetFailures: _failures = 0; break;
            case JournalEffect.StartLockoutTimer: /* schedule LockoutExpired via TimeProvider */ break;
        }
    }

    private async Task DeriveAsync(int generation, ReadOnlyMemory<char> passphrase, CancellationToken ct)
    {
        try
        {
            var key = await kdf.DeriveAsync(passphrase, ct);
            Fire(new JournalTrigger.KeyDerived(generation, key));
        }
        catch (OperationCanceledException) { /* superseded by LockRequested */ }
        catch (InvalidJournalKeyException) { Fire(new JournalTrigger.KeyRejected(generation)); }
    }
}
```

(`JournalEffect` is a small record hierarchy with `Ignore`, `StartDerive`, `CancelDerive`, `OpenJournal`, `WipeAndClose`, `CountFailure`, `ResetFailures`, `StartLockoutTimer`; omitted for length.)

**Test for the original bug**, using only the pure table:

Not run — check before use.
```csharp
[Fact]
public void Key_that_arrives_after_lock_is_ignored()
{
    var (s1, e1) = JournalTransitions.Next(JournalState.Locked, new JournalTrigger.UnlockRequested("pw".AsMemory()), 0, 0);
    var gen = ((JournalEffect.StartDerive)e1).Generation;                       // 1
    var (s2, _) = JournalTransitions.Next(s1, new JournalTrigger.LockRequested(LockReason.SessionLock), gen, 0);
    var (s3, e3) = JournalTransitions.Next(s2, new JournalTrigger.KeyDerived(gen, JournalKey.ForTests()), gen + 1, 0);

    Assert.Equal(JournalState.Locked, s3);
    Assert.IsType<JournalEffect.Ignore>(e3);
}
```

Persisted state follows the table in "Persisting state" above: `Unlocked` and `Unlocking` always load as `Locked`; `LockedOut` is persisted with its expiry so restarting the app doesn't reset the attempt limit ([[Desktop Hardening - Memory, Clipboard, Lock and Unlock]]).

### Example focus-timer tray app: when the enum outgrows `if` statements

The `FocusMode` enum from [[Architecture Anti-Patterns Checklist]] (Idle, Focusing, Paused, Restoring) moved to a table once two more triggers appeared: `DefaultDeviceChanged` and `AudioServiceRestarted`. Both are ignored in `Idle` and `Paused`, but in `Focusing` they re-apply the lowered volumes to the new device, which is exactly the kind of rule that hides in scattered `if`s and is obvious in a table row.

### Also applies to: a website checkout flow

A checkout page hides the same machine: `isLoading`, `error`, `paymentIntentId` and `isComplete` give 16 combinations, and double-clicked "Pay" buttons or back-button returns land in the illegal ones. A discriminated union makes each state carry only its own data.

Not run — check before use.
```typescript
type Checkout =
  | { kind: "editing"; cart: Cart }
  | { kind: "submitting"; cart: Cart; attemptId: string }
  | { kind: "awaitingConfirmation"; cart: Cart; paymentIntentId: string }   // e.g. 3-D Secure
  | { kind: "paid"; orderId: string }
  | { kind: "failed"; cart: Cart; reason: string };

type CheckoutEvent =
  | { type: "PAY"; attemptId: string }
  | { type: "NEEDS_CONFIRMATION"; paymentIntentId: string }
  | { type: "SUCCEEDED"; orderId: string }
  | { type: "DECLINED"; reason: string };

export function next(s: Checkout, e: CheckoutEvent): Checkout {
  switch (s.kind) {
    case "editing":
    case "failed":
      return e.type === "PAY" ? { kind: "submitting", cart: s.cart, attemptId: e.attemptId } : s;
    case "submitting":
      if (e.type === "NEEDS_CONFIRMATION") return { kind: "awaitingConfirmation", cart: s.cart, paymentIntentId: e.paymentIntentId };
      if (e.type === "SUCCEEDED") return { kind: "paid", orderId: e.orderId };
      if (e.type === "DECLINED") return { kind: "failed", cart: s.cart, reason: e.reason };
      return s;                                    // second PAY while submitting: ignored, no double charge
    case "awaitingConfirmation":
      if (e.type === "SUCCEEDED") return { kind: "paid", orderId: e.orderId };
      if (e.type === "DECLINED") return { kind: "failed", cart: s.cart, reason: e.reason };
      return s;
    case "paid":
      return s;                                    // terminal: the back button can't reopen payment
  }
}
```

The `attemptId` doubles as the payment provider's idempotency key, so a network retry can't charge twice either ([[Designing APIs and SDKs]], [[Template - Next.js SaaS App]]).

### Discord bot (Python): a game lobby that survives restarts and double clicks

**Before.** A trivia-night bot tracked each lobby with `is_open`, `is_running`, `is_finished` and a `players` list in a dict. Two people pressing **Start** at the same moment started two games in one channel; a deploy during a game left the lobby "running" forever because the in-memory dict was gone but the "Join" message buttons still worked.

**After.** A pure transition function, a driver that runs effects, the state persisted with a version number so two processes (or two clicks) cannot both win, and a restart rule that maps transient states to safe ones.

Run 2026-12-01 with CPython 3.x: join two players, start, a second Start is ignored, countdown to running, `on_restart` cancels. Not tested with a real database or Discord.
```python
# features/trivia/lobby_machine.py — pure: no Discord, no database, no clock calls
from __future__ import annotations

from dataclasses import dataclass, replace
from enum import Enum

class S(Enum):
    OPEN = "open"
    COUNTDOWN = "countdown"
    RUNNING = "running"
    FINISHED = "finished"
    CANCELLED = "cancelled"

@dataclass(frozen=True, slots=True)
class Lobby:
    state: S
    host_id: int
    players: frozenset[int] = frozenset()
    round: int = 0
    version: int = 0                     # bumped on every accepted transition (optimistic concurrency)

# Triggers are small frozen dataclasses
@dataclass(frozen=True)
class Join: user_id: int
@dataclass(frozen=True)
class Leave: user_id: int
@dataclass(frozen=True)
class Start: user_id: int
@dataclass(frozen=True)
class CountdownDone: pass
@dataclass(frozen=True)
class RoundDone: last: bool
@dataclass(frozen=True)
class Cancel: user_id: int

# Effects describe IO for the driver to perform
@dataclass(frozen=True)
class Effect:
    kind: str                            # "reply", "schedule_countdown", "ask_question", "post_results"
    detail: str = ""

MIN_PLAYERS = 2

def next_state(l: Lobby, t: object) -> tuple[Lobby, list[Effect]]:
    """Return the new lobby and effects. Unknown (state, trigger) pairs return the lobby unchanged."""
    match l.state, t:
        case S.OPEN, Join(user_id=u):
            if u in l.players:
                return l, [Effect("reply", "You're already in.")]
            return _bump(replace(l, players=l.players | {u})), []
        case S.OPEN, Leave(user_id=u) if u in l.players:
            return _bump(replace(l, players=l.players - {u})), []
        case S.OPEN, Start(user_id=u):
            if u != l.host_id:
                return l, [Effect("reply", "Only the host can start.")]
            if len(l.players) < MIN_PLAYERS:
                return l, [Effect("reply", f"Need at least {MIN_PLAYERS} players.")]
            return _bump(replace(l, state=S.COUNTDOWN)), [Effect("schedule_countdown", "10")]
        case S.COUNTDOWN, CountdownDone():
            return _bump(replace(l, state=S.RUNNING, round=1)), [Effect("ask_question", "1")]
        case S.RUNNING, RoundDone(last=False):
            return _bump(replace(l, round=l.round + 1)), [Effect("ask_question", str(l.round + 1))]
        case S.RUNNING, RoundDone(last=True):
            return _bump(replace(l, state=S.FINISHED)), [Effect("post_results")]
        case (S.OPEN | S.COUNTDOWN | S.RUNNING), Cancel(user_id=u) if u == l.host_id:
            return _bump(replace(l, state=S.CANCELLED)), [Effect("reply", "Game cancelled.")]
        case _:
            return l, []                 # e.g. a second Start during COUNTDOWN: ignored, no second game

def _bump(l: Lobby) -> Lobby:
    return replace(l, version=l.version + 1)

def on_restart(l: Lobby) -> Lobby:
    """Transient states are not resumed blindly after a deploy."""
    if l.state in (S.COUNTDOWN, S.RUNNING):
        return replace(l, state=S.CANCELLED, version=l.version + 1)
    return l
```

Not run — check before use.
```python
# features/trivia/lobby_driver.py — the only place that touches storage and Discord
import logging

from features.trivia.lobby_machine import Effect, Lobby, next_state

log = logging.getLogger(__name__)

class LobbyDriver:
    def __init__(self, repo, discord_port, scheduler) -> None:
        self.repo, self.discord, self.scheduler = repo, discord_port, scheduler

    async def fire(self, channel_id: int, trigger: object) -> None:
        for _attempt in range(3):                        # optimistic concurrency: retry on a lost race
            lobby: Lobby | None = await self.repo.get(channel_id)
            if lobby is None:
                return
            new, effects = next_state(lobby, trigger)
            if new is lobby:                             # ignored or a reply-only outcome
                await self._run(channel_id, new, effects)
                return
            # UPDATE lobbies SET ... , version = :new WHERE channel_id = :c AND version = :old
            if await self.repo.save_if_version(channel_id, new, expected_version=lobby.version):
                log.info("lobby %s: %s -> %s (%s)", channel_id, lobby.state.value, new.state.value,
                         type(trigger).__name__)
                await self._run(channel_id, new, effects)
                return
        log.warning("lobby %s: gave up after 3 version conflicts", channel_id)

    async def _run(self, channel_id: int, lobby: Lobby, effects: list[Effect]) -> None:
        for e in effects:
            if e.kind == "reply":
                await self.discord.reply(channel_id, e.detail)
            elif e.kind == "schedule_countdown":
                self.scheduler.after(int(e.detail), channel_id, "countdown_done")
            elif e.kind == "ask_question":
                await self.discord.post_question(channel_id, int(e.detail))
            elif e.kind == "post_results":
                await self.discord.post_results(channel_id, lobby.players)
```

The double-click bug is now impossible twice over: the second `Start` finds the lobby in `COUNTDOWN` and is ignored by the table, and if two processes race on the same `OPEN` lobby, only one `save_if_version` succeeds. On start-up the bot loads every lobby and applies `on_restart`, so no game is stuck "running" with nobody driving it ([[Discord Bot Architecture and Scaling]], [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

### Godot: enemy AI as an enum machine

Not run — check before use.
```gdscript
# features/enemies/enemy_brain.gd — states as an enum, transitions in one function, effects in the node
extends CharacterBody2D

enum State { IDLE, CHASE, ATTACK, STUNNED, DEAD }

@export var sight_range := 220.0
@export var attack_range := 32.0
@export var speed := 90.0

var state: State = State.IDLE
var target: Node2D
var _stun_left := 0.0

func _physics_process(delta: float) -> void:
	var next := _next_state(delta)
	if next != state:
		_exit(state)
		_enter(next)
		print_debug("enemy %s: %s -> %s" % [name, State.keys()[state], State.keys()[next]])
		state = next
	_act(delta)

func _next_state(delta: float) -> State:
	if state == State.DEAD:
		return State.DEAD
	if state == State.STUNNED:
		_stun_left -= delta
		return State.STUNNED if _stun_left > 0.0 else State.IDLE
	if not is_instance_valid(target):
		return State.IDLE
	var d := global_position.distance_to(target.global_position)
	if d <= attack_range:
		return State.ATTACK
	if d <= sight_range:
		return State.CHASE
	return State.IDLE

func stun(seconds: float) -> void:            # external triggers go through the same machine
	if state != State.DEAD:
		_stun_left = seconds
		_exit(state)
		state = State.STUNNED
		_enter(state)

func _enter(s: State) -> void:
	match s:
		State.ATTACK: $Anim.play("attack")
		State.STUNNED: $Anim.play("stunned")
		State.DEAD: $Anim.play("die"); set_physics_process(false)
		_: $Anim.play("walk" if s == State.CHASE else "idle")

func _exit(_s: State) -> void:
	velocity = Vector2.ZERO

func _act(_delta: float) -> void:
	if state == State.CHASE:
		velocity = global_position.direction_to(target.global_position) * speed
		move_and_slide()
```

For enemies with many behaviours, move to state nodes (one child node per state with `enter/exit/physics_update`) or a behaviour tree ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]).

## What great looks like

- [ ] No group of related booleans remains where an enum or union would do; each machine's states and triggers are listed in one place.
- [ ] The transition function is pure and covered by a table-driven test (legal transitions, ignored triggers, at least one race).
- [ ] Side effects run in one driver, after the transition is accepted (and persisted, when persisted).
- [ ] Unknown (state, trigger) pairs are ignored and logged, never thrown in async paths.
- [ ] Late async results carry a generation or attempt ID and are dropped when stale.
- [ ] Persisted machines use a version number for compare-and-set, and transient states map to safe states on load.
- [ ] Every transition is logged as `from -> to (trigger)`; a diagram exists and matches the code.

## Telling an AI agent to keep state machines explicit

```markdown
## State machine rules
- Do not add boolean flags for modes (isLoading/isDone/isError, isOpen/isRunning). Add or extend the state enum/union
  and the transition function instead.
- Transition functions are pure: (state, trigger) -> (state, effects). No IO, no clock, no random inside.
- Unknown (state, trigger) pairs return the state unchanged and log at debug/info. Never throw for them.
- Async work started by a transition carries an attempt/generation ID; ignore results whose ID is stale.
- Persisted machines: save with `WHERE version = expected` and bump the version; map transient states to safe
  ones on load (Unlocked -> Locked, Running -> Cancelled/Resumable).
- Add a test row for every new transition and every intentionally ignored trigger.
```

### Common AI mistakes with state

| Mistake | Effect | Fix |
|---|---|---|
| Adds `isSubmitting` next to existing `isLoading` and `error` | Illegal combinations, double submits | One union of states |
| Does IO inside the transition function | Untestable, retries repeat side effects | Return effects; driver runs them |
| Throws on an unexpected trigger in a timer callback | Crash on a harmless race | Ignore and log |
| Persists `Running`/`Unlocked` and resumes it after restart | Stuck games, security holes | Safe-state mapping on load |
| Uses a state machine library for a two-state toggle | Ceremony | A boolean |
| Lets clients fire round/match triggers in Roblox | Exploiters skip rounds | Server-only triggers |

## Pitfalls

- **Side effects inside the transition table.** Keep the table pure; run IO in the driver.
- **Throwing on unknown triggers** in async code where late events are normal. Ignore and log.
- **Firing from several threads** without a lock (Stateless is explicitly not thread-safe).
- **Re-entrant firing** from entry actions, causing nested transitions. Queue triggers or fire from outside.
- **Persisting transient states** (`Unlocked`, `Connecting`) and restoring them blindly.
- **Stale async results** from an earlier attempt arriving in a later state. Use attempt/generation IDs.
- **A state machine for two states.** A `bool` is fine for on/off.

## Checklist

- [ ] All states and triggers are enumerated in one place.
- [ ] The diagram in the docs is generated from (or checked against) the code.
- [ ] Unknown (state, trigger) pairs are ignored and logged.
- [ ] Side effects live in a driver, not the table.
- [ ] Every transition is logged at Information level.
- [ ] Transient states are mapped to safe states on load.
- [ ] Tests cover legal transitions, ignored triggers and at least one race.

## Quick reference

| Stateless API | Use |
|---|---|
| `new StateMachine<S,T>(initial)` / `(getter, setter)` | Create, optionally with external storage |
| `Configure(s).Permit(t, s2)` | Basic transition |
| `PermitIf(t, s2, guard)` | Guarded transition |
| `PermitReentry(t)` | Exit + re-enter same state |
| `InternalTransition(t, action)` | Handle without leaving the state |
| `SubstateOf(parent)` | Hierarchical states; `IsInState(parent)` is true |
| `OnEntry` / `OnEntryAsync` / `OnEntryFrom` / `OnEntryFromAsync` / `OnExit` / `OnExitAsync` | Actions |
| `SetTriggerParameters<T>(t)` | Parameterised triggers |
| `FireAsync(t)` | Async firing |
| `PermitIfAsync(t, s2, asyncGuard)` | Async guard |
| `new StateMachine<S, T>(initial, FiringMode.Queued)` | Run-to-completion firing (default in `dev` source); `FiringMode.Immediate` opts out |
| `OnUnhandledTrigger(...)` | Don't throw on unknown pairs |
| `MermaidGraph.Format(sm.GetInfo())`, `UmlDotGraph.Format(...)` | Diagrams |

## FAQ

**When is an enum and a `switch` enough?**
For 3–8 states with simple triggers and no nesting. Move to Stateless when you need guards, substates, entry/exit actions or generated diagrams, and to a stack when modes overlay each other (pause over gameplay).

**Is Stateless thread-safe?**
No; its README says machines are single-threaded. Serialise triggers through one channel or the UI thread, as the driver in the worked example does.

**What should happen on an unexpected trigger?**
Ignore it and log at Debug or Information with the state and trigger. Throwing turns harmless async races into crashes; silently accepting them causes wrong states.

**How do I handle async work that finishes after the state changed?**
Tag the work with a generation number or cancellation token when it starts, and drop its result if the generation no longer matches. That's the core of the encrypted journal example.

**Should side effects be inside the transition table?**
No. The table returns the next state and an effect description; a driver runs the effect. The table stays pure and testable without mocks.

**How do I persist a state machine?**
Save only states that are safe after a restart and map the rest to a safe state on load (app lock always `Locked`, downloads back to `Idle`). See "Persisting state" above.

**Can I generate a diagram from the machine?**
Stateless can export DOT and Mermaid graphs. For hand-written tables, keep the Markdown table in the code comment or an ADR; it's the diagram.

**How do Roblox rounds fit this?**
The `RoundMachine` under Other stacks: server-owned, triggers only from server code, current state replicated to clients via an attribute.

## Unverified / changes fast

- Stateless `OnEntryFromAsync`, `PermitIfAsync` and the `FiringMode` default were confirmed in the `dev` branch source on 2026-11-28, not in a release changelog. Check that the NuGet version you install has the same overloads and default.
- Stateless latest version: **5.21.0**, published 2026-11-22 (NuGet API, checked 2026-11-28).
- XState current version and API.
- *(Added 2026-12-01, not run)* The Python lobby machine (structural pattern matching on dataclasses, Python 3.10+) and the GDScript enemy brain; `print_debug` and `State.keys()` usage in Godot 4 are from memory.

## Real-world references

- [[Architecture Case Studies - Games and Roblox]] — Roblox's 2021 outage write-up shows a cluster stuck in a bad state; Godot's scene states; Overwatch's ECS state handling.
- [[Reference Repos - Godot, Unity and Indie Games]] — GDQuest Open RPG and Chop Chop for game state machines; Celeste's player state machine.
- [[Reference Repos - Security and Password Apps]] — KeePassXC and Bitwarden clients as real, open-source lock/unlock lifecycles.
- [[Algorithms for Games - Movement, Space and AI]] — AI behaviours that are state machines underneath.
- Stateless — https://github.com/dotnet-state-machine/stateless
- Robert Nystrom, *Game Programming Patterns*, "State" chapter — https://gameprogrammingpatterns.com/state.html
- David Harel, "Statecharts: A Visual Formalism for Complex Systems" (1987) — https://doi.org/10.1016/0167-6423(87)90035-9
- XState docs (TypeScript statecharts) — https://stately.ai/docs

## Sources

- https://raw.githubusercontent.com/dotnet-state-machine/stateless/dev/README.md — `OnUnhandledTrigger`, `FireAsync`, `PermitIf`, `PermitReentry`, `InternalTransition`, external state storage, `MermaidGraph`, `UmlDotGraph`, single-threaded note, checked 2026-11.
- https://packages.nuget.org/packages/Stateless/ — 5.21.0 targeting net8.0–net11.0, checked 2026-11.
- https://raw.githubusercontent.com/dotnet-state-machine/stateless/dev/src/Stateless/StateConfiguration.Async.cs — `OnEntryFromAsync` (8 overloads), `OnExitAsync`, `OnActivateAsync`, `PermitIfAsync`, `PermitDynamicAsync`, `InternalTransitionAsync`, checked 2026-11-28.
- https://raw.githubusercontent.com/dotnet-state-machine/stateless/dev/src/Stateless/StateMachine.cs — `FiringMode { Immediate, Queued }`, constructors with `FiringMode`, `Queued` default and "recommended" doc comment, checked 2026-11-28.
- https://api.nuget.org/v3/registration5-gz-semver2/stateless/5.21.0.json — 5.21.0 published 2026-11-22, checked 2026-11-28.
- https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-15 — `closed` modifier rules and exhaustiveness, checked 2026-11.
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 release.

## Related
- [[Long-Running Workflows, Sagas and Durable Execution]]: persisted, multi-step state machines with compensation
- [[Design Patterns That Matter in Apps]] — State among the core patterns
- [[Game Architecture - Loop, Systems and ECS]] · [[Game Programming Patterns]] — game state in context
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] — async races and cancellation
- [[Error Handling Result Types and Resilience]] — backoff, grace periods
- [[Licensing and Anti-Piracy]] — licence states
- [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] — beyond enum machines for AI
- [[Discord Bot Architecture and Scaling]] — persisting bot state across restarts
- [[Software Architecture MOC]]
