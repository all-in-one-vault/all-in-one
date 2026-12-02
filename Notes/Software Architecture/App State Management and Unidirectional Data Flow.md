---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, state-management, mvvm, redux]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Who owns app state and how changes flow: single source of truth, local vs shared vs server vs persisted state, a small immutable store with actions, reducers, selectors and effects in C# that plugs into WPF/WinUI MVVM, derived state, side effects, undo/time travel for free, the TypeScript equivalents (Redux Toolkit, Zustand, signals) and Roblox server-to-client state replication."
use-when: ["the same data is held in several view models and gets out of sync", "deciding between per-view-model state, a shared service and a central store", "building a dashboard or tray app where many panels show the same live data", "choosing state management for a Tauri/Electron/React front end", "replicating game state from a Roblox server to client UI"]
stack: [csharp, dotnet, wpf, winui, typescript, react, luau, python]
level: intermediate
---

# App State Management and Unidirectional Data Flow

> [!summary] TL;DR
> - Every piece of state needs **exactly one owner**. Duplicated state (the selected profile kept in three view models) is the root of most "UI out of sync" bugs.
> - Classify state: **local UI** (a text box's draft), **shared app** (current profile, connection status), **server/cache** (licence, remote data), **persisted** (settings, saved documents). Each has a different home.
> - Most MVVM apps need only **shared services that own state and raise change notifications**. When many panels read and change the same state, use a **store**: immutable state + actions + reducer + selectors + effects, with data flowing one way.
> - One-way flow: **UI dispatches an action → reducer produces new state → selectors derive what each view needs → views re-render**. Side effects (IO) live in **effects**, not reducers.
> - Immutable state makes **undo, time-travel debugging, snapshot tests and thread-safe reads** almost free.

## Use this note when

- Two parts of the UI disagree about the same fact.
- A tray app, overlay and settings window all show and change the same live data.
- You're choosing state management for a web/Tauri front end, or replicating state in a Roblox game.
- **Read instead:** [[MVVM and Dependency Injection]] for view model basics, [[Event-Driven Design Inside an App]] for notifications between components, [[Undo Redo and Command History]] for undo specifically, [[Offline-first and Sync]] for syncing state across devices.

## Kinds of state and where they live

| Kind | Example | Owner | Lifetime | Home |
|---|---|---|---|---|
| **Local UI** | Draft text, expanded/collapsed, hover | The view model (or view) | While the view is open | `[ObservableProperty]` on the VM |
| **Shared app** | Active profile, connection status, game detected | One service or the store | App session | Singleton service / store |
| **Server / cache** | Licence status, breach results, remote config | A client + cache | TTL | Typed client + `HybridCache` ([[Design Patterns That Matter in Apps]]) |
| **Persisted** | Settings, profiles, notes | A repository/store port | Across launches | File/SQLite via adapter ([[Local Data Storage and Encryption]]) |
| **Derived** | "3 profiles match this game", filtered list | Nobody — computed | Recomputed on change | Selectors / computed properties |
| **Ephemeral OS** | Current volume of the headset | The OS/driver | Live | Read through an adapter; don't cache blindly |

**Derived state is never stored.** If `FilteredProfiles` is a stored list that someone has to remember to update, it will be wrong one day. Compute it from the source.

## Level 1: a state-owning service (enough for most desktop apps)

Not run — check before use.
```csharp
public sealed record AppStatus(string? ActiveProfileId, ConnState Connection, string? DetectedGame);

public interface IAppStatusService
{
    AppStatus Current { get; }
    event EventHandler<AppStatus>? Changed;
    void SetActiveProfile(string? id);
}

public sealed class AppStatusService : IAppStatusService, IDisposable
{
    private readonly Lock _gate = new();
    private readonly IDisposable _sub;
    public AppStatus Current { get; private set; } = new(null, ConnState.Disconnected, null);
    public event EventHandler<AppStatus>? Changed;

    public AppStatusService(IEventBus bus) =>
        _sub = bus.Subscribe<GameDetected>(e => Update(s => s with { DetectedGame = e.ProcessName }));

    public void SetActiveProfile(string? id) => Update(s => s with { ActiveProfileId = id });

    private void Update(Func<AppStatus, AppStatus> change)
    {
        AppStatus next;
        lock (_gate) { next = change(Current); if (next == Current) return; Current = next; }   // records compare by value
        Changed?.Invoke(this, next);                                                         // raise outside the lock
    }

    public void Dispose() => _sub.Dispose();
}
```

The service is the **only** writer; the event bus feeds it facts, and everything else reads `Current`. View models read `Current`, subscribe to `Changed`, and marshal to the UI thread. This is the right size for a tray utility.

## Level 2: a small store with unidirectional flow

When several windows change the same state, or the rules for *how* state changes get complex, centralise changes in one reducer.

```mermaid
flowchart LR
    V[View / ViewModel] -- "Dispatch(action)" --> S[Store]
    S --> R["Reducer: (state, action) -> new state<br/>pure, no IO"]
    R --> S
    S -- "state changed" --> SEL[Selectors<br/>derive view data]
    SEL --> V
    S -- "action" --> E[Effects<br/>IO: save, HTTP, driver calls]
    E -- "Dispatch(result action)" --> S
```

Not run — check before use.
```csharp
// State: immutable, the single source of truth for shared app data
public sealed record AppState(
    ImmutableList<GameProfile> Profiles,
    string? SelectedProfileId,
    string? DetectedGame,
    bool Saving,
    string? LastError)
{
    public static AppState Initial { get; } = new([], null, null, false, null);
}

// Actions: what happened / what the user asked for (past tense or intent, consistently)
public abstract record AppAction;
public sealed record ProfilesLoaded(ImmutableList<GameProfile> Profiles) : AppAction;
public sealed record ProfileSelected(string Id) : AppAction;
public sealed record ProfileRenamed(string Id, string NewName) : AppAction;
public sealed record GameDetectedAction(string? ProcessName) : AppAction;
public sealed record SaveRequested : AppAction;
public sealed record SaveSucceeded : AppAction;
public sealed record SaveFailed(string Message) : AppAction;

// Reducer: pure function, trivially testable
public static class AppReducer
{
    public static AppState Reduce(AppState s, AppAction a) => a switch
    {
        ProfilesLoaded x     => s with { Profiles = x.Profiles },
        ProfileSelected x    => s with { SelectedProfileId = x.Id },
        ProfileRenamed x     => s with { Profiles = s.Profiles.Select(p => p.Id.Value == x.Id ? p with { Name = x.NewName } : p).ToImmutableList() },
        GameDetectedAction x => s with { DetectedGame = x.ProcessName },
        SaveRequested        => s with { Saving = true, LastError = null },
        SaveSucceeded        => s with { Saving = false },
        SaveFailed x         => s with { Saving = false, LastError = x.Message },
        _                    => s,
    };
}

// Store: serialises dispatches, notifies subscribers, runs effects after state changes
public sealed class Store<TState, TAction>(TState initial, Func<TState, TAction, TState> reducer, SynchronizationContext? ui)
    where TState : class
{
    private readonly Lock _gate = new();
    private readonly List<Func<TAction, TState, Store<TState, TAction>, Task>> _effects = [];
    public TState State { get; private set; } = initial;
    public event Action<TState>? Changed;

    public void AddEffect(Func<TAction, TState, Store<TState, TAction>, Task> effect) => _effects.Add(effect);

    public void Dispatch(TAction action)
    {
        TState next;
        lock (_gate) { next = reducer(State, action); State = next; }
        if (ui is not null) ui.Post(_ => Changed?.Invoke(next), null); else Changed?.Invoke(next);
        foreach (var fx in _effects) _ = RunEffect(fx, action, next);
    }

    private async Task RunEffect(Func<TAction, TState, Store<TState, TAction>, Task> fx, TAction a, TState s)
    {
        try { await fx(a, s, this); }
        catch (Exception ex) { Trace.TraceError($"Effect failed for {a}: {ex}"); }   // effects must report failures as actions
    }
}
```

An effect that saves when asked:

Not run — check before use.
```csharp
store.AddEffect(async (action, state, s) =>
{
    if (action is not SaveRequested) return;
    var result = await profileStore.SaveAsync(state.Profiles, CancellationToken.None);
    s.Dispatch(result.IsSuccess ? new SaveSucceeded() : new SaveFailed(result.Error!.Message));
});
```

### Selectors and view models

A **selector** turns the whole state into what one view needs. The view model subscribes and only raises `PropertyChanged` when its slice changes:

Not run — check before use.
```csharp
public sealed record ProfileListView(IReadOnlyList<ProfileRow> Rows, bool Saving, string? Error);
public sealed record ProfileRow(string Id, string Name, bool IsSelected, bool MatchesDetectedGame);

public static class Selectors
{
    public static ProfileListView ProfileList(AppState s) => new(
        s.Profiles.Select(p => new ProfileRow(
            p.Id.Value, p.Name, p.Id.Value == s.SelectedProfileId,
            s.DetectedGame is { } g && p.Processes.Any(x => x.Value == g))).ToList(),
        s.Saving, s.LastError);
}

public sealed partial class ProfileListViewModel : ObservableObject, IDisposable
{
    private readonly Store<AppState, AppAction> _store;
    [ObservableProperty] public partial ProfileListView View { get; set; }

    public ProfileListViewModel(Store<AppState, AppAction> store)
    {
        _store = store;
        View = Selectors.ProfileList(store.State);
        store.Changed += OnChanged;
    }

    private void OnChanged(AppState s)
    {
        var next = Selectors.ProfileList(s);
        if (!next.Rows.SequenceEqual(View.Rows) || next.Saving != View.Saving || next.Error != View.Error)
            View = next;                                   // only notify when this slice changed
    }

    [RelayCommand] private void Select(string id) => _store.Dispatch(new ProfileSelected(id));
    [RelayCommand] private void Save() => _store.Dispatch(new SaveRequested());

    public void Dispose() => _store.Changed -= OnChanged;
}
```

Record equality on `ProfileRow` makes `SequenceEqual` a cheap "did my slice change?" check. For long lists, bind to an `ObservableCollection` and apply a diff instead of replacing the whole list, so WPF keeps scroll position and selection.

**Local UI state stays local.** The text box draft for a rename lives on the view model; only the committed rename is dispatched. A store holding every keystroke is a classic over-use.

## What you get from immutable state

| Benefit | How |
|---|---|
| **Undo/redo** | Keep a list of previous `AppState` values ([[Undo Redo and Command History]]) |
| **Time-travel debugging** | Log `(action, state)` pairs; replay in tests |
| **Thread-safe reads** | Readers see a complete snapshot; no locks to read |
| **Snapshot tests** | `Verify(Selectors.ProfileList(state))` ([[Snapshot Testing with Verify]]) |
| **Cheap change detection** | Reference or record equality |
| **Crash reports with context** | Attach the last N actions (no secrets!) |

Costs: some allocation per change (fine at UI rates; don't run a store per game frame), and boilerplate (actions, reducer cases). Immutable collections (`ImmutableList<T>`) are slower to index than `List<T>`; use `ImmutableArray<T>` for small, read-mostly lists.

## Decision guide

| Situation | Choose |
|---|---|
| State used by one screen | View model properties |
| A few shared facts, simple updates | State-owning service with a `Changed` event (Level 1) |
| Many panels/windows read and change the same data; complex update rules | Store with reducer and selectors (Level 2) |
| Data that comes from a server | Typed client + cache; put only "loading/error/result" in shared state |
| Per-frame game state | Game simulation structures, not a UI store ([[Game Architecture - Loop, Systems and ECS]]) |
| React/Tauri/Electron UI | Component state → Zustand/signals → Redux Toolkit as complexity grows |
| Roblox | Server-owned state replicated to clients (attributes, remotes or a replication library) |

## TypeScript: the same flow

Not run — check before use.
```typescript
// Zustand-style store (small, common in Tauri/Electron React apps)
import { create } from "zustand";

type Profile = { id: string; name: string; processes: string[] };
type AppState = {
  profiles: Profile[];
  selectedId: string | null;
  detectedGame: string | null;
  select: (id: string) => void;
  rename: (id: string, name: string) => void;
};

export const useApp = create<AppState>((set) => ({
  profiles: [],
  selectedId: null,
  detectedGame: null,
  select: (id) => set({ selectedId: id }),
  rename: (id, name) => set((s) => ({ profiles: s.profiles.map((p) => (p.id === id ? { ...p, name } : p)) })),
}));

// Selector: component re-renders only when this slice changes
const matching = useApp((s) => s.profiles.filter((p) => s.detectedGame && p.processes.includes(s.detectedGame)));
```

Caveat: a selector that returns a **new array** every time re-renders every time; memoise derived lists or use a shallow-equality helper (*Zustand's `useShallow`, name from memory*). **Redux Toolkit** (`createSlice`, Immer inside) fits larger apps with many developers and devtools time travel. **Signals** (Solid, Preact signals, Angular) give fine-grained reactivity with computed values. Server data belongs in a query cache library (TanStack Query style), not the app store. See [[TypeScript Essentials for Apps]] and [[Web Apps and PWAs Build Guide]].

## Roblox: server state, client views

- The **server** owns authoritative state (currency, inventory, round state). Clients hold a **read-only replica** for UI.
- Replication options: **attributes** on the player or an object (simple values, auto-replicated, `GetAttributeChangedSignal`), **remotes** that push diffs, or a replication library (Reflex/Charm-style producers and atoms exist in the community; *check current status in [[Frameworks and Libraries]]*).
- Clients **request** changes with intent remotes; the server validates, updates its state, and the replica updates ([[Client-Server Architecture and Remote Security]]).

Not run — check before use.
```lua
--!strict
-- Server: authoritative coins, replicated as an attribute (cheap, automatic)
local Players = game:GetService("Players")

local Currency = {}

function Currency.add(player: Player, amount: number)
    assert(amount == math.floor(amount), "integer coins only")
    local coins = (player:GetAttribute("Coins") :: number?) or 0
    player:SetAttribute("Coins", coins + amount)          -- the save layer reads from the same source
end

Players.PlayerAdded:Connect(function(player)
    player:SetAttribute("Coins", 0)                        -- real code loads from the data service first
end)

return Currency
```

Not run — check before use.
```lua
--!strict
-- Client: the HUD derives its text from replicated state; it never changes coins itself
local Players = game:GetService("Players")
local player = Players.LocalPlayer

local function render(label: TextLabel)
    label.Text = string.format("%d coins", (player:GetAttribute("Coins") :: number?) or 0)
end

return function(label: TextLabel)
    render(label)
    return player:GetAttributeChangedSignal("Coins"):Connect(function() render(label) end)
end
```

Attributes are visible to the client (and exploiters can read them), so never replicate secrets or server-only data that way.

### Roblox: replicating a table of state with versioned diffs

Attributes only hold simple values. For an inventory or quest list, the server keeps the authoritative table and pushes **patches with a version number**; the client applies them in order and asks for a full snapshot if it misses one.

Not run — check before use.
```lua
--!strict
-- shared/StateSync.luau — patch format shared by server and client
export type Patch = { version: number, set: { [string]: any }?, remove: { string }? }

local StateSync = {}

function StateSync.apply(state: { [string]: any }, patch: Patch): { [string]: any }
	local nextState = table.clone(state)        -- treat state as immutable on the client
	if patch.set then
		for k, v in patch.set do nextState[k] = v end
	end
	if patch.remove then
		for _, k in patch.remove do nextState[k] = nil end
	end
	return nextState
end

return StateSync
```

Not run — check before use.
```lua
--!strict
-- server/Services/InventorySyncService.luau — the only sender of inventory state
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")
local Net = require(ReplicatedStorage.Shared.Net)   -- InventoryPatch (RemoteEvent), InventorySnapshot (RemoteFunction)

local versions: { [Player]: number } = {}
local InventorySyncService = {}

function InventorySyncService.push(player: Player, set: { [string]: any }?, remove: { string }?)
	local v = (versions[player] or 0) + 1
	versions[player] = v
	Net.InventoryPatch:FireClient(player, { version = v, set = set, remove = remove })
end

function InventorySyncService:Init(services)
	self.Data = services.DataService
	Net.InventorySnapshot.OnServerInvoke = function(player: Player)
		local profile = self.Data.get(player)
		if not profile then return nil end
		return { version = versions[player] or 0, items = table.clone(profile.Data.Inventory) }
	end
	Players.PlayerRemoving:Connect(function(p) versions[p] = nil end)
end

return InventorySyncService
```

Not run — check before use.
```lua
--!strict
-- client/Controllers/InventoryController.luau — read-only replica + change signal for UI
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Net = require(ReplicatedStorage.Shared.Net)
local StateSync = require(ReplicatedStorage.Shared.StateSync)
local Signal = require(ReplicatedStorage.Shared.Signal)

local InventoryController = {}
InventoryController.Changed = Signal.new("InventoryChanged")

local items: { [string]: any } = {}
local version = 0

local function resync()
	local snap = Net.InventorySnapshot:InvokeServer()
	if snap then
		items, version = snap.items, snap.version
		InventoryController.Changed:fire(items)
	end
end

function InventoryController.get(): { [string]: any }
	return items                                   -- callers must not mutate
end

function InventoryController:Start()
	Net.InventoryPatch.OnClientEvent:Connect(function(patch: StateSync.Patch)
		if patch.version ~= version + 1 then        -- missed or out-of-order patch: start over
			resync()
			return
		end
		items = StateSync.apply(items, patch)
		version = patch.version
		InventoryController.Changed:fire(items)
	end)
	resync()
end

return InventoryController
```

The client only ever **reads** this replica. Buying, equipping or deleting goes through intent remotes to the owning server service, which changes the profile and calls `InventorySyncService.push` ([[Remotes and Networking Patterns]], [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]). Patches race with the initial snapshot; the version check handles that by resyncing.

## TypeScript: a framework-free store with a React binding

Zustand covers most apps. When the rules for changing state are complex enough for a reducer, a 40-line store with `useSyncExternalStore` (React 18+) gives the full one-way flow with no dependency, and the same store works from non-React code (an Electron main-process bridge, a test, a Web Worker message handler).

Not run — check before use.
```ts
// core/store.ts
export type Reducer<S, A> = (state: S, action: A) => S;
export type Effect<S, A> = (action: A, state: S, dispatch: (a: A) => void) => void | Promise<void>;

export function createStore<S, A>(initial: S, reducer: Reducer<S, A>, effects: Effect<S, A>[] = []) {
  let state = initial;
  const listeners = new Set<() => void>();

  const dispatch = (action: A): void => {
    const next = reducer(state, action);
    if (next !== state) {
      state = next;
      listeners.forEach((l) => l());
    }
    for (const fx of effects) {
      Promise.resolve(fx(action, state, dispatch)).catch((err) => console.error("effect failed", action, err));
    }
  };

  return {
    getState: () => state,
    dispatch,
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
```

Not run — check before use.
```ts
// features/editor/state.ts — state, actions, reducer (pure), selectors
export type Shape = { id: string; x: number; y: number; w: number; h: number };
export type EditorState = {
  shapes: Record<string, Shape>;
  order: string[];
  selection: string[];
  saving: "idle" | "saving" | "error";
};

export type EditorAction =
  | { type: "shape/added"; shape: Shape }
  | { type: "shape/moved"; id: string; dx: number; dy: number }
  | { type: "selection/set"; ids: string[] }
  | { type: "save/requested" }
  | { type: "save/succeeded" }
  | { type: "save/failed" };

export const initialEditor: EditorState = { shapes: {}, order: [], selection: [], saving: "idle" };

export function editorReducer(s: EditorState, a: EditorAction): EditorState {
  switch (a.type) {
    case "shape/added":
      return { ...s, shapes: { ...s.shapes, [a.shape.id]: a.shape }, order: [...s.order, a.shape.id] };
    case "shape/moved": {
      const shape = s.shapes[a.id];
      if (!shape) return s;
      return { ...s, shapes: { ...s.shapes, [a.id]: { ...shape, x: shape.x + a.dx, y: shape.y + a.dy } } };
    }
    case "selection/set":
      return { ...s, selection: a.ids };
    case "save/requested":
      return { ...s, saving: "saving" };
    case "save/succeeded":
      return { ...s, saving: "idle" };
    case "save/failed":
      return { ...s, saving: "error" };
    default: {
      const _exhaustive: never = a;   // compile error if an action type is not handled
      return s;
    }
  }
}

// Selectors return existing objects where possible so React can skip re-renders
export const selectShapes = (s: EditorState) => s.order.map((id) => s.shapes[id]);
export const selectSelectedCount = (s: EditorState) => s.selection.length;
```

Not run — check before use.
```ts
// features/editor/useEditor.ts — React binding
import { useSyncExternalStore } from "react";
import { createStore } from "../../core/store";
import { editorReducer, initialEditor, type EditorState, type EditorAction } from "./state";
import { saveDocument } from "./api";

export const editorStore = createStore<EditorState, EditorAction>(initialEditor, editorReducer, [
  async (action, state, dispatch) => {
    if (action.type !== "save/requested") return;
    try {
      await saveDocument(state.shapes, state.order);
      dispatch({ type: "save/succeeded" });
    } catch {
      dispatch({ type: "save/failed" });
    }
  },
]);

export function useEditor<T>(selector: (s: EditorState) => T): T {
  return useSyncExternalStore(editorStore.subscribe, () => selector(editorStore.getState()));
}
```

`useSyncExternalStore` compares snapshots with `Object.is`, so a selector that builds a **new array every call** (like `selectShapes`) makes React re-render and can warn about an unstable snapshot. Memoise such selectors (cache the last input state and output) or select primitive values and stable references only. That is the same trap as Zustand selectors returning new arrays.

### Server state is not app state

Most "state management" pain in web and mobile apps comes from copying server data into a client store and keeping it fresh by hand. Split it:

| State | Tool | Why |
|---|---|---|
| Server data (invoices, profiles, leaderboards) | Query cache: TanStack Query, SWR, RTK Query, or server components | Caching, deduping, refetch on focus, invalidation after mutations |
| Client UI state (selection, open panels, wizard step) | Component state, then Zustand or a reducer store | Never leaves the device |
| URL state (filters, tab, page number) | The router's search params | Shareable, survives refresh, back button works |
| Form drafts | The form library ([[Forms and Validation with React Hook Form and Zod]]) | Validation and dirty tracking built in |
| Persisted preferences | A small persisted store (localStorage, AsyncStorage, MMKV) with a schema version | Survives restarts; migrate on version change |

Not run — check before use.
```tsx
// features/invoices/hooks.ts — server state through TanStack Query v5 (API names from memory)
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchInvoices, markInvoicePaid } from "./api";

export const invoiceKeys = {
  all: ["invoices"] as const,
  list: (status: string) => ["invoices", "list", status] as const,
};

export function useInvoices(status: string) {
  return useQuery({ queryKey: invoiceKeys.list(status), queryFn: () => fetchInvoices(status), staleTime: 30_000 });
}

export function useMarkPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => markInvoicePaid(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: invoiceKeys.all }),   // one line keeps every list fresh
  });
}
```

### Python: state in a long-running bot or service

A bot holds shared state too (per-guild settings, active games, cooldowns). The same rules apply: one owner per kind of state, changes through methods, derived values computed. In asyncio code, one owner object per kind of state also means one place to put an `asyncio.Lock` if updates await IO in the middle.

Not run — check before use.
```python
# features/trivia/state.py — one owner for active trivia rounds per channel
import asyncio
from dataclasses import dataclass, field, replace
from datetime import datetime, timezone

@dataclass(frozen=True, slots=True)
class Round:
    channel_id: int
    question_id: str
    started_at: datetime
    answered_by: frozenset[int] = frozenset()

class TriviaState:
    """Only writer of active rounds. Handlers call methods; nobody mutates rounds directly."""

    def __init__(self) -> None:
        self._rounds: dict[int, Round] = {}
        self._lock = asyncio.Lock()

    def current(self, channel_id: int) -> Round | None:
        return self._rounds.get(channel_id)

    async def start(self, channel_id: int, question_id: str) -> Round | None:
        async with self._lock:
            if channel_id in self._rounds:
                return None                      # one round per channel: rule lives here
            r = Round(channel_id, question_id, datetime.now(timezone.utc))
            self._rounds[channel_id] = r
            return r

    async def record_answer(self, channel_id: int, user_id: int) -> bool:
        async with self._lock:
            r = self._rounds.get(channel_id)
            if r is None or user_id in r.answered_by:
                return False
            self._rounds[channel_id] = replace(r, answered_by=r.answered_by | {user_id})
            return True

    async def finish(self, channel_id: int) -> Round | None:
        async with self._lock:
            return self._rounds.pop(channel_id, None)
```

Anything here that must survive a restart (a round that runs for an hour, a giveaway) belongs in the database, with this object as a cache rebuilt on start ([[Discord Bot Architecture and Scaling]]).

## Testing

- **Reducers:** pure functions — given state and action, assert new state. No mocks.
- **Selectors:** given state, assert view data; snapshot tests work well.
- **Effects:** fake the IO port, dispatch the trigger action, assert the dispatched result actions.
- **View models:** a real store with `ui: null` (synchronous), dispatch actions, assert properties ([[Testing MVVM View Models]]).

Not run — check before use.
```csharp
[Fact]
public void Rename_changes_only_the_target_profile()
{
    var a = Profiles.Make("a", "Valorant");
    var b = Profiles.Make("b", "CS2");
    var s0 = AppState.Initial with { Profiles = [a, b] };

    var s1 = AppReducer.Reduce(s0, new ProfileRenamed("a", "Valorant ranked"));

    Assert.Equal("Valorant ranked", s1.Profiles[0].Name);
    Assert.Same(s0.Profiles[1], s1.Profiles[1]);   // untouched items are the same instances
    Assert.Equal("Valorant", s0.Profiles[0].Name);  // old state unchanged
}
```

## Worked example

### Example 2FA authenticator (desktop): one owner for "is the app locked?"

**Before.** An example desktop authenticator app had three places that each kept their own `IsLocked` flag: the main window's `ShellViewModel`, the tray menu's `TrayViewModel`, and the `QuickSearchViewModel` behind the global hotkey. The auto-lock timer only knew about the shell. The bug report: "I locked the app from the tray, but quick search still showed my accounts and let me copy a code." That's the classic duplicated-state bug, and in a security app it is a real hole, not a cosmetic one.

Not run — check before use.
```csharp
// BEFORE: three copies of the same fact, updated by whoever remembers
public partial class TrayViewModel : ObservableObject
{
    [ObservableProperty] public partial bool IsLocked { get; set; }
    [RelayCommand] private void Lock() { _secrets.Lock(); IsLocked = true; }   // shell and quick search never hear about it
}

public partial class QuickSearchViewModel : ObservableObject
{
    [ObservableProperty] public partial bool IsLocked { get; set; } = true;
    public ObservableCollection<AccountRow> Results { get; } = [];           // still full after a tray lock
}
```

**After.** A single `LockStateService` owns the lock state. It is the only writer. Everything else reads `Current` and reacts to `Changed`. The state record holds **no secrets** — only what the UI needs to decide what to show — so it is safe to log, snapshot and attach to crash reports.

Not run — check before use.
```csharp
public enum LockReason { Startup, User, Idle, SessionLock, Suspend, TooManyAttempts }

// Shared app state: no keys, no seeds, no codes
public sealed record LockState(
    bool IsUnlocked,
    LockReason? LastLockReason,
    DateTimeOffset? UnlockedAt,
    int FailedAttempts,
    int AccountCount);

public interface ILockStateService
{
    LockState Current { get; }
    event EventHandler<LockState>? Changed;
    Task<Result> UnlockAsync(ReadOnlyMemory<char> pin, CancellationToken ct);
    void Lock(LockReason reason);
}

public sealed class LockStateService(ISecretStore crypto, IAccountsFile file, TimeProvider clock)
    : ILockStateService
{
    private readonly Lock _gate = new();
    public LockState Current { get; private set; } = new(false, LockReason.Startup, null, 0, 0);
    public event EventHandler<LockState>? Changed;

    public async Task<Result> UnlockAsync(ReadOnlyMemory<char> pin, CancellationToken ct)
    {
        var header = await file.ReadHeaderAsync(ct);
        var opened = await crypto.TryOpenAsync(header, pin, ct);        // key lives inside crypto, not in state
        if (!opened.IsSuccess)
        {
            Update(s => s with { FailedAttempts = s.FailedAttempts + 1 });
            return opened;
        }
        Update(s => s with { IsUnlocked = true, UnlockedAt = clock.GetUtcNow(), FailedAttempts = 0, AccountCount = opened.Value.Count });
        return Result.Ok();
    }

    public void Lock(LockReason reason)
    {
        crypto.WipeKeys();                                                // zero the key material first
        Update(s => s with { IsUnlocked = false, LastLockReason = reason, UnlockedAt = null });
    }

    private void Update(Func<LockState, LockState> change)
    {
        LockState next;
        lock (_gate) { next = change(Current); if (next == Current) return; Current = next; }
        Changed?.Invoke(this, next);
    }
}
```

Every view model now **derives** what it shows from that one record. Quick search clears its results the moment the session locks, whoever locked it — tray, idle timer, `SessionSwitch` (Windows lock), or system suspend.

Not run — check before use.
```csharp
public sealed partial class QuickSearchViewModel : ObservableObject, IDisposable
{
    private readonly ILockStateService _session;
    private readonly SynchronizationContext _ui;
    public ObservableCollection<AccountRow> Results { get; } = [];
    [ObservableProperty] public partial bool CanSearch { get; set; }

    public QuickSearchViewModel(ILockStateService session)
    {
        _session = session;
        _ui = SynchronizationContext.Current!;
        Apply(session.Current);
        session.Changed += OnChanged;
    }

    private void OnChanged(object? _, LockState s) => _ui.Post(_ => Apply(s), null);

    private void Apply(LockState s)
    {
        CanSearch = s.IsUnlocked;                 // derived, never stored separately
        if (!s.IsUnlocked) Results.Clear();       // nothing sensitive survives a lock
    }

    public void Dispose() => _session.Changed -= OnChanged;
}
```

The lock triggers all go through the same door:

Not run — check before use.
```csharp
SystemEvents.SessionSwitch += (_, e) =>
{
    if (e.Reason is SessionSwitchReason.SessionLock) session.Lock(LockReason.SessionLock);
};
SystemEvents.PowerModeChanged += (_, e) =>
{
    if (e.Mode is PowerModes.Suspend) session.Lock(LockReason.Suspend);
};
idleTimer.Elapsed += (_, _) => session.Lock(LockReason.Idle);
```

**What changed and why it is better:**

| Before | After |
|---|---|
| 3 `IsLocked` flags, one auto-lock path | 1 owner, every lock path calls `Lock(reason)` |
| Quick search kept results after a tray lock | Every view clears on the same `Changed` event |
| No record of *why* it locked | `LastLockReason` shows "Locked because Windows was locked" |
| Testing needed the whole UI | `LockStateService` tests with a fake `ISecretStore` and `FakeTimeProvider` |

**Why not a full store here?** The session has one writer and simple rules, so Level 1 is enough. If the app later grows a multi-window editor where several panels edit the same accounts (rename, reorder, bulk tag), the **account list** — not the lock state — is the candidate for a Level 2 store, and the session service stays as it is. Mixing the two is fine: a store for the complex shared editing state, a small owning service for a simple fact.

### Example audio-switcher tray tool: the same idea for live data

An example audio-switcher tray tool shows the same shape of bug: the tray flyout slider, the main window's per-device list and the in-game overlay each read the device volume at different times. After switching apps, the flyout showed 50 while the device was at 80. The fix follows the same rule — one owner — plus one twist: the **OS is the source of truth** ("Ephemeral OS" in the table above). The owner is an `AudioStateService` that writes through the Core Audio adapter and then **re-reads** the applied value, so the shared state reflects what the OS actually did, not what was requested. Views subscribe to it; none of them call the audio API directly.

### Example SaaS dashboard: moving server data out of the global store

**Before.** A React project-management dashboard kept everything in one Redux store: projects, tasks, comments (all from the API), plus UI state. Each mutation was followed by a hand-written refetch, and three screens forgot to refetch after "move task", so the board and the task list disagreed. The store file was 1,900 lines of fetch thunks and loading flags.

**After.**
1. **Server data moved to TanStack Query** with a key factory per feature (`taskKeys.byProject(id)`). Mutations invalidate by key prefix, so every view of tasks refreshes after any task change. About 1,200 lines of thunks and `isLoading` flags were deleted.
2. **Filters moved to the URL** (`?assignee=me&status=open`), so links are shareable and back/forward work.
3. **The remaining client state** (selected task IDs for bulk actions, which side panel is open, drag state) stayed in a small Zustand store, about 80 lines.
4. **Optimistic drag-and-drop** uses the mutation's `onMutate` to update the cached list and `onError` to roll back, with the server's response as the final truth.

Result: one source of truth per kind of state, and the "board and list disagree" class of bug is gone because both read the same cache entry.

## What great looks like

- [ ] Every piece of shared state has one named owner, written down (a comment at the top of the store/service or a table in the feature README).
- [ ] Server data lives in a cache keyed by query, not copied into app state; mutations invalidate by key.
- [ ] URL-worthy state (filters, tabs, page) is in the URL.
- [ ] Derived values are selectors or computed properties; nothing derived is stored.
- [ ] State changes go through one function per owner (method, reducer, server service); the reducer has an exhaustive switch.
- [ ] Persisted state has a schema version and a migration.
- [ ] Games and Roblox: the server owns state; clients hold read-only replicas with a resync path.
- [ ] No secrets in state that can be logged, snapshotted or sent to devtools.

## Telling an AI agent to keep the state design

```markdown
## State rules
- Server data: use the query layer (features/<x>/hooks.ts). Never copy API responses into the global store.
- Client UI state: component state first; shared UI state in the feature's store. Filters/tabs/pagination in the URL.
- One owner per piece of shared state. To change it, call the owner's method or dispatch an action. Do not add
  a second copy "for convenience" in another component, view model or service.
- Derived values are selectors/computed. Never store something that can be computed.
- Reducers are pure: no fetch, no Date.now(), no random, no logging. IO goes in effects/mutations.
- Roblox: the client never writes authoritative state; it sends an intent remote and waits for the replica to update.
- Do not put tokens, passwords or personal data into stores that devtools or logs can see.
```

### Common AI mistakes with state

| Mistake | Symptom | Fix |
|---|---|---|
| Adds `useState` copies of props or store values "to make it editable" | Edits do not show elsewhere; stale values after refetch | Edit a local draft explicitly, commit through the owner |
| `useEffect` that syncs one state into another | Render loops, one-frame flicker, stale data | Derive in render or a selector |
| Puts fetch results in Redux/Zustand and adds manual refetches | Screens disagree after mutations | Query cache + invalidation |
| Mutates state in place (`state.items.push(x)` outside Immer) | UI does not update; undo breaks | Return new objects; exhaustive reducer |
| Stores derived lists (`filteredTasks`) in state | Filter and source drift apart | Selector |
| Client-side coin/inventory changes in Roblox "for responsiveness" | Exploitable; desyncs | Optimistic UI only, server confirms via replica |

## Pitfalls

- **Duplicated state** across view models. One owner; others observe.
- **Storing derived state** that someone must remember to update.
- **IO in reducers.** Reducers are pure; IO goes in effects.
- **Mutating state objects** after dispatch (mutable lists inside "immutable" records).
- **Everything in the store**, including keystroke drafts and hover flags.
- **Raising change events on background threads** and touching UI from them.
- **Selectors that allocate new collections every change** and cause full re-renders.
- **Client-owned game state** in Roblox.
- **Secrets in state** that gets logged, snapshotted or attached to crash reports.
- **Server data duplicated in a client store**, refreshed by hand after mutations. Use a query cache.
- **Replica patches without version numbers** (Roblox, WebSocket sync), so a dropped or reordered patch silently corrupts the client view. Version and resync.
- **Persisted stores without a version**, so an app update reads an old shape and crashes on launch. Version + migrate.

## Checklist

- [ ] Every piece of shared state has one named owner.
- [ ] Derived data is computed, never stored.
- [ ] Shared state is immutable (records + immutable collections) or guarded by its owner.
- [ ] Changes go through one place (service method or reducer).
- [ ] IO happens in effects/services, never reducers or view getters.
- [ ] Change notifications reach the UI on the UI thread.
- [ ] Logs of actions contain no secrets.

## Quick reference

| Concept | C# | TypeScript | Luau |
|---|---|---|---|
| Immutable state | `record` + `with`, `ImmutableList<T>` | Spread / Immer | Copy tables, or treat as read-only |
| Action | `abstract record` hierarchy | Discriminated union | `{ type = "...", ... }` |
| Reducer | `static State Reduce(State, Action)` | `(s, a) => s` / `createSlice` | `function(state, action)` |
| Subscribe | `event Action<TState>` | `store.subscribe` / hook selector | `GetAttributeChangedSignal`, signals |
| Derived | Selector functions | Memoised selectors / computed signals | Functions over the replica |

## FAQ

**Do I need a store (reducers, actions) in a WPF or WinUI app?**
Usually not. A state-owning service with a `Changed` event (Level 1) covers most desktop apps. Move to a store only when several panels both read and write the same state and you keep chasing "who changed this?" bugs.

**Where does the "locked" flag live in an app with a lock screen?**
In one lock-state service that is the only writer, as in the worked example. View models read `Current` and subscribe to `Changed`; none keeps its own copy. See [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] for the rest of the lock lifecycle.

**Is `ObservableCollection<T>` "state"?**
It is a view of state, owned by one view model. Rebuild or diff it from the owner's immutable state; don't let two view models share and mutate the same collection.

**How do I keep a volume or brightness slider in sync with the OS?**
Treat the OS or driver as the source of truth: the owner writes through the adapter, re-reads the applied value and publishes that. Never show the requested value as if it were applied.

**Can immutable records hurt performance?**
Only with very large collections copied on every change. Use `ImmutableList<T>`/`ImmutableDictionary<TKey,TValue>` (structural sharing) or keep big data outside the state record and store IDs plus a version number in it.

**Where do async calls go if reducers must be pure?**
In effects (or the service method). The effect does the IO, then dispatches a result action such as `LicenceChecked(result)` that the reducer folds in. That keeps reducers testable without mocks.

**How does this map to Roblox?**
The server owns game state; clients get a replica (attributes, a replication library or remotes) and only send requests. The client never decides coins, inventory or round state. See [[Client-Server Architecture and Remote Security]].

**Which TypeScript library should a Tauri or React front end use?**
Zustand for small shared state, Redux Toolkit when you want devtools, middleware and strict actions, and TanStack Query for server data. Don't put server-cache data in the same store as UI state.

**Can I log every action for debugging?**
Yes, if actions and state never contain secrets, which is why the session record above stores counts and flags, not item contents. Pair it with [[Observability Design for Desktop Apps]].

**Should filters live in the URL or in a store?**
In the URL whenever a user might share, bookmark or go "back" to them. The router is then the owner and components read search params.

**How should a mobile app persist state across launches?**
Keep server data in the query cache (optionally persisted), and small preferences in a persisted store with a `version` field and a `migrate` function. Large or relational data goes in SQLite, not a key-value store ([[Offline-first and Sync]]).

**What state should a Discord bot keep in memory?**
Only caches and short-lived interaction state that can be rebuilt. Anything with a deadline or a user promise (giveaways, reminders, games lasting minutes) goes in the database, with in-memory objects rebuilt at start.

## Unverified / changes fast

- Zustand `useShallow`, Redux Toolkit and TanStack Query APIs (stable for years, versions not checked).
- *(Added 2026-12-01)* `useSyncExternalStore` snapshot-stability warning behaviour and TanStack Query v5 option names (`queryKey`, `staleTime`, `invalidateQueries({ queryKey })`) are from memory. Luau `table.clone` is a standard library function (confirmed in Luau docs from memory, not re-checked).
- Roblox replication library names and maintenance status.

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — Linear's local-first sync engine and Figma's multiplayer model: both are "one owner, one-way flow" at scale.
- [[Reference Repos - Roblox and Luau]] — Charm, Fusion, Vide and React-Lua: state and replication libraries to study for Roblox UI.
- [[Reference Repos - Websites and Web Apps]] — Excalidraw and tldraw keep editor state in a central store with undo.
- Redux docs, "Three Principles" and Redux Toolkit — https://redux.js.org/
- The Elm Architecture (model, update, view) — https://guide.elm-lang.org/architecture/
- Zustand repository and docs — https://github.com/pmndrs/zustand
- CommunityToolkit.Mvvm docs (observable objects, messenger) — https://learn.microsoft.com/dotnet/communitytoolkit/mvvm/

## Sources

- No web pages were opened specifically for this note. The unidirectional flow is the Flux/Redux architecture (Facebook, 2014; Redux, 2015) and the Elm architecture, from memory. CommunityToolkit.Mvvm 8.4.2 partial-property syntax per https://www.nuget.org/packages/CommunityToolkit.Mvvm, checked 2026-11-27.

## Related

- [[MVVM and Dependency Injection]] — view models and DI
- [[Event-Driven Design Inside an App]] — notifications and the event bus
- [[Undo Redo and Command History]] — undo from immutable history
- [[Domain Modelling for Apps]] — records and value equality
- [[Client-Server Architecture and Remote Security]] — Roblox authority
- [[Testing MVVM View Models]] · [[Offline-first and Sync]]
- [[Data Fetching and State on the Web]] — server state on the web in depth
- [[Remotes and Networking Patterns]] — Roblox replication transport
- [[Software Architecture MOC]]
