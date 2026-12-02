---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, gamedev, ecs, game-loop]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "How to structure a game codebase rather than individual patterns: the frame/fixed-step loop and update order, OOP components vs ECS vs data-oriented systems, a small C# ECS with struct components, where abstraction helps and hurts in hot paths, separating simulation from presentation, server-authoritative structure for Roblox (services, controllers, shared modules), save data and testing gameplay logic."
use-when: ["starting a game or game-like overlay and choosing a code structure", "deciding between component scripts and an ECS", "a game codebase has grown into one huge update script", "laying out a Roblox game into server services and client controllers", "making gameplay logic testable outside the engine"]
stack: [csharp, unity, godot, monogame, luau, roblox, gdscript]
level: intermediate
---

# Game Architecture: Loop, Systems and ECS

> [!summary] TL;DR
> - A game is a **loop**: read input → simulate (often at a **fixed timestep**) → render with interpolation. Architecture is mostly about **what runs in what order** and **who owns which state**.
> - Split **simulation** (pure rules, deterministic, testable) from **presentation** (rendering, audio, UI, VFX). Presentation reads simulation state; it never decides outcomes.
> - Component scripts (Unity `MonoBehaviour`, Godot nodes, Roblox scripts) are fine for most indie games. Reach for **ECS / data-oriented** systems when you have thousands of similar things or need determinism.
> - In the **hot path**: no LINQ, no per-frame allocations, no DI resolution, no interface-per-entity. Put abstraction at the edges (save, network, platform).
> - **Roblox:** the server is the authoritative simulation; organise as server **services**, client **controllers** and **shared** pure modules, with a defined start order.

## Use this note when

- You're structuring a new game, a game-adjacent overlay, or a simulation-heavy tool.
- Every feature goes into one giant `Update()` or one giant server script.
- **Read instead:** [[Game Programming Patterns]] for individual patterns (fixed timestep code, pooling, event queues, save systems), [[Game Engine Picker]] for choosing an engine, [[Multiplayer Netcode]] for networking models, [[Performance and Profiling in Engines]] for measuring, [[State Machines for Apps and Games]] for game state stacks, [[Client-Server Architecture and Remote Security]] for Roblox trust boundaries.

## The loop and update order

```mermaid
flowchart LR
    I[Poll input] --> F{Accumulator ≥ fixed dt?}
    F -- yes --> S[Fixed update: physics, gameplay rules] --> F
    F -- no --> V[Variable update: camera, animation blend, UI]
    V --> R[Render with interpolation alpha] --> I
```

| Phase | Rate | What goes here | Engine name |
|---|---|---|---|
| Input | Per frame | Read devices into an input state/command buffer | Unity Input System, Godot `_input`, Roblox `UserInputService` |
| Fixed simulation | Fixed (e.g. 50–60 Hz) | Movement, collisions, damage, timers, AI decisions | Unity `FixedUpdate`, Godot `_physics_process`, Roblox `RunService.Stepped`/physics step (*naming varies*) |
| Variable update | Per frame | Camera, animation blending, interpolation, UI | Unity `Update`/`LateUpdate`, Godot `_process`, Roblox `RenderStepped`/`Heartbeat` |
| Render | Per frame | Draw using interpolated state | Engine |

The fixed-step accumulator code is in [[Game Programming Patterns]]. The architectural rule: **gameplay outcomes are decided in the fixed step**, so they don't change with frame rate, and presentation interpolates between the last two simulation states.

### Explicit system order

Implicit order ("whichever script Unity happens to run first") causes one-frame-late bugs. Make it explicit:

Not run — check before use.
```csharp
public interface ISystem { void Update(World world, float dt); }

public sealed class SimulationPipeline(IEnumerable<ISystem> systems)
{
    private readonly ISystem[] _systems = systems.ToArray();   // order = registration order, decided once

    public void Step(World world, float dt)
    {
        foreach (var s in _systems) s.Update(world, dt);      // hot loop: array, no LINQ, no allocation
    }
}

// Composition root (once, at startup): order is documented in one place
var pipeline = new SimulationPipeline([
    new InputToIntentSystem(),     // input buffer -> intents
    new MovementSystem(),          // intents -> velocity -> position
    new CollisionSystem(),         // positions -> contacts
    new DamageSystem(),            // contacts -> health changes, events
    new DeathSystem(),             // health <= 0 -> despawn requests
    new SpawnDespawnSystem(),      // apply structural changes at a safe point
]);
```

Unity offers `[DefaultExecutionOrder]` and Script Execution Order settings; Godot has process priority; Roblox has `RunService:BindToRenderStep` priorities for client render-step work. Use them, and write the order down.

## Three ways to structure game objects

| Approach | How it works | Strength | Weakness | Fits |
|---|---|---|---|---|
| **Inheritance hierarchy** | `Enemy : Character : Entity` | Simple at first | Diamond problems, god base classes | Tiny games only |
| **Component objects** (EC) | GameObject/Node + components with their own `Update` | Engine-native, designer-friendly | Logic scattered; per-object update overhead at scale | Most indie games, Roblox |
| **ECS / data-oriented** | Entities = IDs; components = plain data in arrays; systems = functions over component sets | Cache-friendly, thousands of entities, deterministic, easy to save | More upfront structure; less intuitive for designers | Bullet hells, RTS, sims, particles, large crowds |

```mermaid
flowchart TB
    subgraph EC["Component objects"]
        GO[GameObject] --> C1[Health + Update]
        GO --> C2[Mover + Update]
    end
    subgraph ECS["ECS"]
        E[Entity 42 = just an ID]
        P[(Position[])]
        Vel[(Velocity[])]
        H[(Health[])]
        MS[MovementSystem] --> P
        MS --> Vel
        DS[DamageSystem] --> H
    end
```

Engine options: **Unity DOTS/Entities** (ECS with Burst and jobs), **Bevy** (Rust, ECS-first), **Flecs** (C/C++ with bindings), **Arch** and **DefaultEcs** (C# libraries for MonoGame/custom engines) (*library status not checked; verify maintenance*). Godot is node-based and doesn't ship an ECS; use servers/low-level APIs for performance-critical bulk work.

### A small C# ECS (to understand the idea)

Not run — check before use.
```csharp
public readonly record struct Entity(int Id);

public struct Position { public float X, Y; }
public struct Velocity { public float X, Y; }
public struct Health { public int Value; }

/// Dense component storage: a sparse index from entity id -> slot, packed data for fast iteration.
public sealed class ComponentStore<T> where T : struct
{
    private T[] _data = new T[256];
    private int[] _entityOfSlot = new int[256];
    private readonly Dictionary<int, int> _slotOfEntity = new();
    public int Count { get; private set; }

    public void Add(Entity e, in T value)
    {
        if (Count == _data.Length) { Array.Resize(ref _data, Count * 2); Array.Resize(ref _entityOfSlot, Count * 2); }
        _data[Count] = value;
        _entityOfSlot[Count] = e.Id;
        _slotOfEntity[e.Id] = Count++;
    }

    public bool Has(Entity e) => _slotOfEntity.ContainsKey(e.Id);
    public ref T Get(Entity e) => ref _data[_slotOfEntity[e.Id]];

    public void Remove(Entity e)
    {
        if (!_slotOfEntity.Remove(e.Id, out var slot)) return;
        var last = --Count;
        if (slot != last)                                // swap-remove keeps data packed
        {
            _data[slot] = _data[last];
            _entityOfSlot[slot] = _entityOfSlot[last];
            _slotOfEntity[_entityOfSlot[slot]] = slot;
        }
    }

    public Span<T> Span => _data.AsSpan(0, Count);
    public ReadOnlySpan<int> Entities => _entityOfSlot.AsSpan(0, Count);
}

public sealed class World
{
    private int _next;
    public readonly ComponentStore<Position> Positions = new();
    public readonly ComponentStore<Velocity> Velocities = new();
    public readonly ComponentStore<Health> Healths = new();
    public readonly List<Entity> PendingDestroy = [];   // structural changes deferred to a safe point

    public Entity Create() => new(_next++);
}

public sealed class MovementSystem : ISystem
{
    public void Update(World w, float dt)
    {
        var vels = w.Velocities.Span;
        var ids = w.Velocities.Entities;
        for (int i = 0; i < vels.Length; i++)
        {
            var e = new Entity(ids[i]);
            if (!w.Positions.Has(e)) continue;
            ref var p = ref w.Positions.Get(e);
            p.X += vels[i].X * dt;
            p.Y += vels[i].Y * dt;
        }
    }
}
```

This is a teaching sketch: real ECS libraries use archetypes or sparse sets to avoid the dictionary lookup per entity, and handle queries over several components efficiently. The ideas that matter carry over:
- **Components are plain structs**; no behaviour.
- **Systems are the behaviour**; each does one job over arrays.
- **Structural changes** (create/destroy/add component) are **deferred** to a known point in the frame, never done mid-iteration.
- Saving is trivial: serialize the component arrays.

## Simulation vs presentation

Not run — check before use.
```csharp
// Simulation: pure, deterministic, no engine types, unit-testable
public sealed class CombatRules
{
    public static int Damage(int attack, int armor, bool crit) => Math.Max(1, (attack - armor) * (crit ? 2 : 1));
}

// Presentation (Unity): reads results, plays effects; never decides outcomes
public sealed class HitFeedback : MonoBehaviour
{
    [SerializeField] private ParticleSystem _sparks = null!;
    public void OnDamaged(int amount, bool crit)
    {
        _sparks.Play();
        if (crit) CameraShake.Instance.Shake(0.15f);   // juice lives here ([[Game Feel and Juice]])
    }
}
```

| Lives in simulation | Lives in presentation |
|---|---|
| Health, damage, cooldowns, currency, inventory, quest progress | Health bar animation, damage numbers, screen shake |
| Hit detection that affects outcomes | Particles, sounds, decals |
| AI decisions | Animation selection and blending |
| Random rolls (seeded) | Cosmetic randomness |

Benefits: deterministic replays, testable rules, server-authoritative multiplayer (the server runs simulation only), and the ability to tune game feel without touching rules. Game feel techniques: [[Game Feel and Juice]].

## Where abstraction helps and hurts

| Place | Abstraction? | Why |
|---|---|---|
| Per-entity update in hot loops | No interfaces/virtuals per entity; arrays of structs | Cache misses and dispatch cost × thousands per frame |
| Systems list | One interface per system is fine | Called ~10 times per frame, not per entity |
| Save/load, platform services, networking, analytics | Yes: ports and adapters | Swappable, testable ([[Architecture Styles for Small Apps]]) |
| Game rules | Pure static functions or plain classes | Testable without the engine |
| DI container | Composition at startup only, never `Resolve` per frame | Allocation and lookup cost |
| Events | Queued, processed at a fixed point | Avoid re-entrancy mid-system ([[Event-Driven Design Inside an App]]) |

Per-frame allocation is the most common performance bug in C# games: LINQ, closures capturing locals, `string` concatenation for UI text every frame, boxing structs into interfaces. Profile with the engine profiler ([[Performance and Profiling in Engines]], [[Profiling CPU and Memory]]).

## Roblox: structure for a server-authoritative game

Roblox already splits client and server. A structure that scales:

```
src/
  server/
    init.server.luau          # bootstraps services in a defined order
    services/
      DataService.luau        # ProfileStore/session locking; the only DataStore user
      CurrencyService.luau    # authoritative coins; validates every change
      ShopService.luau        # purchases via MarketplaceService, receipts
      RoundService.luau       # round state machine
  client/
    init.client.luau          # bootstraps controllers
    controllers/
      HudController.luau      # reads replicated state, renders UI
      InputController.luau    # turns input into intent remotes
  shared/
    Config/                   # item defs, prices, tunables (read-only tables)
    Net.luau                  # remote definitions (one place)
    Rules/                    # pure functions: damage, pricing, stacking
```

Not run — check before use.
```lua
--!strict
-- server/init.server.luau: explicit two-phase start so services can reference each other safely
local ServerScriptService = game:GetService("ServerScriptService")
local servicesFolder = ServerScriptService:WaitForChild("services")

local order = { "DataService", "CurrencyService", "ShopService", "RoundService" }
local services = {}

for _, name in order do
    services[name] = require(servicesFolder:WaitForChild(name)) :: any
end
for _, name in order do                       -- phase 1: Init (no yielding, wire references)
    local s = services[name]
    if s.Init then s:Init(services) end
end
for _, name in order do                       -- phase 2: Start (may yield, connect events)
    local s = services[name]
    if s.Start then task.spawn(s.Start, s) end
end
```

Rules for Roblox architecture:
- **Remotes carry intents** ("I want to buy item X"), never results ("give me 500 coins"). The server validates and decides ([[Client-Server Architecture and Remote Security]], [[Roblox Development MOC]]).
- **One owner per kind of data**: only `DataService` touches DataStores; only `CurrencyService` changes coins.
- **Pure rules in `shared/Rules`** so client prediction and server authority use the same math, and so they can be unit tested.
- **Clean up per player**: every connection made for a player is disconnected on `PlayerRemoving`.
- Frameworks (Knit-style service/controller frameworks, ECS libraries like Jecs or Matter) exist; see [[Frameworks and Libraries]] before adopting one (*maintenance status changes; check*).

## Save data architecture

- Save **simulation state only**, versioned, with IDs for definitions ([[Domain Modelling for Apps]]).
- **Autosave** on a timer and on important events, plus on quit; write atomically (desktop) or with session locking (Roblox, [[DataStores, Session Locking and ProfileStore]]).
- Keep a **migration chain** for every old version; test loading saves from each released version.
- Never trust client-supplied save data in multiplayer.

## Testing gameplay logic

- Pure rules (`CombatRules.Damage`, Luau `Rules` modules): ordinary unit tests.
- Systems: build a tiny `World`, run N fixed steps, assert positions/health. Deterministic because the timestep is fixed and randomness is seeded.
- **Replay tests**: record input commands for a level, replay them headless, assert the final state hash. Catches unintended rule changes.
- Engine-level tests: Unity Test Framework play mode tests, Godot GUT, Roblox test runners ([[Studio Workflow, Tooling and Testing]]); keep these few and slow-path only.

Not run — check before use.
```csharp
[Fact]
public void Entity_moves_by_velocity_times_dt_over_fixed_steps()
{
    var w = new World();
    var e = w.Create();
    w.Positions.Add(e, new Position { X = 0, Y = 0 });
    w.Velocities.Add(e, new Velocity { X = 2, Y = 0 });
    var movement = new MovementSystem();

    for (int i = 0; i < 60; i++) movement.Update(w, 1f / 60f);   // one simulated second

    Assert.Equal(2f, w.Positions.Get(e).X, precision: 3);
}
```

## Decision guide

| Your game | Structure |
|---|---|
| Small 2D/3D indie game in Unity/Godot | Engine components + pure rules classes + explicit order |
| Thousands of similar entities (bullets, units, boids) | ECS for those entities, components for the rest |
| Deterministic multiplayer / replays | Fixed-step simulation with no engine types, seeded RNG |
| Roblox simulator/tycoon/obby | Server services + client controllers + shared rules |
| Game-adjacent overlay (FPS counter, crosshair) | Tiny render loop on its own thread, no DI in the loop ([[Overlays, FPS Counters and Anti-Cheat Safety]]) |
| Custom engine / MonoGame | Explicit loop + systems list; consider an ECS library |

## Worked example

### Roblox tower defence: from one Script per enemy to one server system

**Before.** Each enemy model was cloned from `ServerStorage` with its own `Script` inside. At wave 20 the server had ~300 enemies, each running its own loop, moving its own parts and handling its own `Touched` damage. Server heartbeat dropped, enemies stuttered on clients, and balancing meant editing a script copied into 12 enemy models.

Not run — check before use.
```lua
-- BEFORE: Script inside every enemy model (300 copies at wave 20)
local enemy = script.Parent
local hum = enemy:WaitForChild("Humanoid")
local waypoints = workspace.Path:GetChildren()           -- re-read per enemy, unordered!
for _, wp in waypoints do
	hum:MoveTo(wp.Position)
	hum.MoveToFinished:Wait()
end
workspace.Base.Health.Value -= 10                          -- magic number, per copy
enemy:Destroy()
```

Problems in architecture terms: no single owner of enemy state, simulation tied to physics `Humanoid`s (expensive at scale), no update order, and rules duplicated per instance.

**After.** Split **simulation** from **presentation**:
- The **server** owns a plain-data list of enemies (`id`, `defId`, `distance` along the path, `hp`) and advances them in one system on a fixed step. No Humanoids, no per-enemy scripts.
- Positions are derived from `distance` along a precomputed path, so the server only replicates small state, and clients **render** models that follow it, with interpolation.
- Towers, damage and the base are separate systems that read and write the same data in a **defined order** each step.

Not run — check before use.
```lua
--!strict
-- shared/Rules/Path.lua — pure: distance along a polyline → position
local Path = {}
export type PathData = { points: { Vector3 }, cumulative: { number }, total: number }

function Path.build(points: { Vector3 }): PathData
	local cumulative, total = { 0 }, 0
	for i = 2, #points do
		total += (points[i] - points[i - 1]).Magnitude
		cumulative[i] = total
	end
	return { points = points, cumulative = cumulative, total = total }
end

function Path.positionAt(p: PathData, d: number): Vector3
	for i = 2, #p.points do
		if d <= p.cumulative[i] then
			local segStart, segLen = p.cumulative[i - 1], p.cumulative[i] - p.cumulative[i - 1]
			return p.points[i - 1]:Lerp(p.points[i], (d - segStart) / segLen)
		end
	end
	return p.points[#p.points]
end

return Path
```

```lua
--!strict
-- server/services/WaveService.lua — the simulation: one loop, fixed step, explicit order
local RunService = game:GetService("RunService")
local EnemyDefs = require(game.ReplicatedStorage.Shared.Config.EnemyDefs)  -- { speed, hp, baseDamage }
local Path = require(game.ReplicatedStorage.Shared.Rules.Path)

type Enemy = { id: number, defId: string, distance: number, hp: number }

local STEP = 1 / 20                          -- 20 Hz simulation is plenty for TD
local enemies: { [number]: Enemy } = {}
local nextId = 0
local accumulator = 0
local path: Path.PathData

local WaveService = {}

function WaveService:Init(services)
	self.Towers = services.TowerService      -- reads enemies, applies damage
	self.Base = services.BaseService
	self.Replication = services.EnemyReplication
	path = Path.build(require(game.ReplicatedStorage.Shared.Config.PathPoints))
end

function WaveService.spawn(defId: string)
	nextId += 1
	enemies[nextId] = { id = nextId, defId = defId, distance = 0, hp = EnemyDefs[defId].hp }
end

local function step(dt: number)
	-- 1. Movement
	for _, e in enemies do e.distance += EnemyDefs[e.defId].speed * dt end
	-- 2. Towers target and damage (reads positions via Path.positionAt)
	WaveService.Towers:step(enemies, path, dt)
	-- 3. Resolve deaths and leaks
	for id, e in enemies do
		if e.hp <= 0 then
			enemies[id] = nil
		elseif e.distance >= path.total then
			WaveService.Base:damage(EnemyDefs[e.defId].baseDamage)
			enemies[id] = nil
		end
	end
	-- 4. Publish a compact snapshot for clients to render
	WaveService.Replication:send(enemies)
end

function WaveService:Start()
	RunService.Heartbeat:Connect(function(dt)
		accumulator += dt
		while accumulator >= STEP do       -- fixed timestep: same rules regardless of frame rate
			step(STEP)
			accumulator -= STEP
		end
	end)
end

return WaveService
```

On the client, an `EnemyRenderController` keeps one model per enemy ID (pooled), sets its position from `Path.positionAt` with the replicated `distance`, and interpolates between snapshots; it never decides damage. Replication uses an unreliable remote or a buffer-packing library at 10–20 Hz ([[Reference Repos - Roblox and Luau]] lists Zap, Blink and ByteNet). Measured improvements depend on the place, so profile before and after with the MicroProfiler ([[Performance, Streaming and Mobile]]).

**Why not a full ECS library?** With four kinds of data (enemies, towers, projectiles, the base), plain tables per system are enough. Jecs becomes worth it when many entity types share components (status effects on enemies, towers and players alike) and you want queries instead of hand-written loops ([[Game Programming Patterns]]).

### The same split in a C# overlay

A desktop FPS-counter overlay (a small Windows tool that sits over any game) uses the same idea at small scale: a **sampling loop** (simulation) reads PresentMon/ETW frame data into a ring buffer at a fixed rate, and the **renderer** draws whatever the buffer holds at the display's refresh rate. The renderer never blocks on the sampler, and the sampler never touches UI objects ([[Concurrency Models - .NET, TypeScript, Python and Luau]]).

## What great looks like

A game codebase that will survive 12 months of content updates passes these checks:

- [ ] **A new enemy, item or level is data, not code.** Adding one means a new definition file (ScriptableObject, Godot `Resource`, Luau config table) and maybe art, with no new `if (type == ...)` branch.
- [ ] **There is one place that lists start-up order** (bootstrap scene, autoload list, `init.server.luau`) and one place that lists per-frame system order.
- [ ] **Rules run without the engine.** Damage, economy, loot rolls, level-up curves and save migrations have unit tests that run in under a second.
- [ ] **Presentation can be deleted without breaking rules.** Turning off particles, audio and UI does not change any number in a replay.
- [ ] **Nothing reaches across the scene by path or singleton chain** (`GameManager.Instance.Player.Inventory.Items[0]`, `get_node("/root/Main/World/Player")`, `workspace.Map.Shop.Prices`). Dependencies are passed in or found through one registry.
- [ ] **Every spawned thing has an owner that despawns it** (pool, wave system, level). Leaving a level leaves zero orphans (check the node or instance count).
- [ ] **Saves are versioned and loaded through migrations;** an old fixture save loads in CI.
- [ ] **Multiplayer: the server or host decides outcomes;** clients send intents.

## Project layouts per engine

### Godot 4 (GDScript, works the same in C#)

```text
res://
├── autoload/                 # keep to 3–5 singletons, listed in Project Settings > Autoload
│   ├── events.gd             # global signal bus: only cross-scene events (game_over, level_loaded)
│   ├── save_service.gd       # the only code that touches user:// save files
│   └── settings.gd           # audio/video/input settings, persisted separately from saves
├── core/                     # pure rules: extends RefCounted or Resource, no Node, no get_tree()
│   ├── combat_rules.gd
│   ├── loot_table.gd
│   └── save_migrations.gd
├── data/                     # definitions as .tres Resources (items, enemies, waves)
│   ├── enemies/slime.tres
│   └── items/
├── features/                 # one folder per feature: scene + its scripts together
│   ├── player/               # player.tscn, player.gd, player_input.gd
│   ├── enemies/              # enemy.tscn, enemy.gd (presentation + calls into core rules)
│   ├── hud/
│   └── shop/
├── levels/                   # level scenes; they wire features together
├── main.tscn                 # composition root scene: loads level, owns systems
└── tests/                    # GUT or gdUnit4 tests, mostly against core/
```

Not run — check before use.
```gdscript
# core/combat_rules.gd — pure rules, no scene tree access, unit-testable
class_name CombatRules
extends RefCounted

static func damage(attack: int, armor: int, crit: bool) -> int:
	var base := maxi(1, attack - armor)
	return base * (2 if crit else 1)

static func roll_crit(rng: RandomNumberGenerator, chance: float) -> bool:
	return rng.randf() < chance
```

Not run — check before use.
```gdscript
# data/enemy_def.gd — a definition type; each enemy is a .tres instance edited in the Inspector
class_name EnemyDef
extends Resource

@export var id: StringName
@export var max_hp: int = 10
@export var armor: int = 0
@export var speed: float = 80.0
@export var scene: PackedScene
```

Not run — check before use.
```gdscript
# features/enemies/enemy.gd — presentation + local state; decisions go through CombatRules
class_name Enemy
extends CharacterBody2D

signal died(enemy: Enemy)

@export var def: EnemyDef
var hp: int
var target: Node2D        # set by the spawner (WaveSystem), never looked up by path

func setup(enemy_def: EnemyDef, chase: Node2D) -> void:
	def = enemy_def
	target = chase

func _ready() -> void:
	hp = def.max_hp

func take_hit(attack: int, crit: bool) -> void:
	var amount := CombatRules.damage(attack, def.armor, crit)
	hp -= amount
	$HitFlash.play()                      # presentation only
	if hp <= 0:
		died.emit(self)                   # the owner (wave system) despawns; the enemy does not free itself

func _physics_process(_delta: float) -> void:
	if not is_instance_valid(target):
		return
	velocity = global_position.direction_to(target.global_position) * def.speed
	move_and_slide()
```

Not run — check before use.
```gdscript
# autoload/events.gd — global bus ONLY for things many unrelated scenes care about
extends Node

signal level_loaded(level_id: StringName)
signal game_over(score: int)
signal currency_changed(new_total: int)
```

Rules that keep a Godot project clean: **signals go up, calls go down** (a parent calls methods on children; children emit signals the parent connects to), the global `Events` bus is for cross-scene facts only, and `core/` scripts never call `get_node`, `get_tree` or autoloads. Full engine background: [[Godot 4 Crash Course]], [[Template - Godot 4 Project]], [[Build a Small Game Start to Finish in Godot]].

### Unity 6 (C#)

```text
Assets/_Project/
├── Scripts/
│   ├── Core/                 # Game.Core.asmdef, noEngineReferences: true — rules, save model, migrations
│   ├── Data/                 # ScriptableObject definitions (EnemyDef, ItemDef, WaveDef)
│   ├── Gameplay/             # MonoBehaviours that present and feed Core (Game.Gameplay.asmdef)
│   ├── UI/                   # UI Toolkit or uGUI views; read state, raise intents
│   ├── Infrastructure/       # save files, analytics, platform SDKs behind interfaces
│   └── Bootstrap/            # GameBootstrap.cs: composition root, runs first
├── Content/                  # .asset definitions, prefabs, scenes
└── Tests/EditMode, Tests/PlayMode
```

Not run — check before use.
```csharp
// Data/EnemyDef.cs — definitions as data assets
using UnityEngine;

[CreateAssetMenu(menuName = "Game/Enemy Definition")]
public sealed class EnemyDef : ScriptableObject
{
    [field: SerializeField] public string Id { get; private set; } = "";
    [field: SerializeField] public int MaxHp { get; private set; } = 10;
    [field: SerializeField] public int Armor { get; private set; }
    [field: SerializeField] public float Speed { get; private set; } = 3f;
    [field: SerializeField] public GameObject Prefab { get; private set; } = null!;
}
```

Not run — check before use.
```csharp
// Bootstrap/GameBootstrap.cs — the composition root: builds services once, hands them to scene objects
using UnityEngine;

[DefaultExecutionOrder(-1000)]   // runs before gameplay scripts
public sealed class GameBootstrap : MonoBehaviour
{
    [SerializeField] private WaveDirector _waves = null!;
    [SerializeField] private HudView _hud = null!;

    private void Awake()
    {
        var save = new JsonSaveStore(Application.persistentDataPath);   // Infrastructure
        var economy = new Economy(save.LoadOrDefault().Coins);          // Core: pure C#
        var events = new GameEvents();                                   // plain C# event hub

        _waves.Construct(economy, events);
        _hud.Construct(economy, events);

        Application.quitting += () => save.Save(economy.ToSaveData());
    }
}
```

Not run — check before use.
```csharp
// Core/Economy.cs — no UnityEngine; tested in EditMode tests in milliseconds
public sealed class Economy
{
    public int Coins { get; private set; }
    public event System.Action<int>? CoinsChanged;

    public Economy(int startingCoins) => Coins = startingCoins;

    public bool TrySpend(int amount)
    {
        if (amount <= 0 || amount > Coins) return false;
        Coins -= amount;
        CoinsChanged?.Invoke(Coins);
        return true;
    }

    public void Earn(int amount)
    {
        if (amount <= 0) return;
        Coins += amount;
        CoinsChanged?.Invoke(Coins);
    }

    public SaveData ToSaveData() => new(Version: 2, Coins: Coins);
}

public sealed record SaveData(int Version, int Coins);
```

`Construct(...)` methods instead of `FindObjectOfType` or static `Instance` properties make dependencies visible and let PlayMode tests build a scene with fakes. A DI framework (VContainer, Zenject/Extenject) is optional; a bootstrap like this covers most indie games. Background: [[Unity 6 Crash Course]], [[Template - Unity 6 Project]].

### Roblox (Rojo) — full tree

```text
src/
├── server/                    # -> ServerScriptService
│   ├── init.server.luau       # bootstrap: require services in order, Init all, then Start all
│   └── Services/
│       ├── DataService.luau       # ProfileStore wrapper; only owner of player data
│       ├── CurrencyService.luau   # authoritative coins
│       ├── ShopService.luau       # validates purchase intents, ProcessReceipt
│       └── RoundService.luau      # round state machine
├── client/                    # -> StarterPlayer.StarterPlayerScripts
│   ├── init.client.luau
│   └── Controllers/
│       ├── HudController.luau
│       └── InputController.luau
└── shared/                    # -> ReplicatedStorage.Shared
    ├── Config/                # item defs, prices, tunables (frozen tables)
    ├── Rules/                 # pure functions used by server and client prediction
    ├── Net.luau               # every RemoteEvent/RemoteFunction declared once
    └── Types.luau             # exported types shared by both sides
```

The `default.project.json` mapping and tooling are in [[Template - Roblox Rojo Project]]; remote validation in [[Remotes and Networking Patterns]].

## Telling an AI agent to keep a game's architecture

Paste into the game repo's agent file ([[CLAUDE.md and AGENTS.md Templates per Project Type]]):

```markdown
## Game architecture rules
- Rules (damage, economy, loot, progression, save migrations) live in core/ (Godot), Scripts/Core (Unity,
  no UnityEngine) or shared/Rules (Roblox). They take values in and return values; no scene, node,
  Instance or MonoBehaviour access. Add a unit test for every rule you add or change.
- New content (enemy, item, wave, level) is a new definition asset/config entry. Do not add type switches.
- Gameplay outcomes run in the fixed step (FixedUpdate / _physics_process / our fixed-step loop),
  presentation (VFX, sound, UI, camera) in the per-frame update. Presentation never changes game state.
- No new singletons or autoloads without asking. Pass dependencies in (Construct/setup methods, @export, Init(services)).
- Whoever spawns something despawns it. Never free/Destroy yourself from inside an iteration.
- Roblox: the server decides; remotes carry intents and are validated in the owning service. Only DataService
  touches player data.
- Hot paths (per-frame, per-entity): no allocations, no LINQ, no string building, no table creation in loops.
```

### Common AI mistakes in game code

| Mistake | Why it hurts | Fix to ask for |
|---|---|---|
| Puts all logic in one `GameManager` / `Main.gd` / server `Script` | Every feature edits one file; nothing is testable | One system per responsibility, wired in the bootstrap |
| Uses `FindObjectOfType`, `get_node("/root/...")`, `workspace:FindFirstChild` chains | Breaks when the scene changes; hidden coupling | Pass references in; one registry |
| Applies damage in `Update` with variable `dt` or in a particle callback | Outcomes depend on frame rate or visuals | Move to fixed step and the rules module |
| Trusts client values in Roblox remotes ("client says it dealt 50 damage") | Exploitable | Client sends "attack target X"; server computes damage |
| Creates new tables/lists/strings every frame | GC spikes, stutter on mobile | Reuse buffers; pool objects |
| Hard-codes stats in scripts | Balancing needs code changes | Definitions in data assets/config |
| Saves by serialising whole nodes or Instances | Saves break on refactor; unsafe to load | Versioned plain data via a save service |

## Worked example: Godot roguelite — from one main script to systems

**Before.** `main.gd` (1,100 lines) spawned waves, tracked gold, handled the shop, saved the run to `user://run.tres` with `ResourceSaver`, and updated the HUD every frame via `$HUD/Gold.text = str(gold)`. Enemies called `get_node("/root/Main").gold += 5` when they died. Adding a second currency (gems) touched 14 places; renaming the HUD node broke gold display silently.

**After.**

1. **Economy rules moved to `core/economy.gd`** (`RefCounted`, signals `changed(currency, total)`), tested with GUT: spend fails when short, rewards scale with floor.
2. **`WaveSystem` node** owns enemy spawning and despawning. Enemies emit `died(enemy)`; `WaveSystem` connects to it, calls `economy.earn(&"gold", enemy.def.gold_reward)` and frees the enemy after the physics step.
3. **HUD listens** to `economy.changed` and updates labels only when values change, instead of polling every frame.
4. **SaveService autoload** writes versioned JSON from `economy.to_save_data()` and `run_state.to_save_data()`; `save_migrations.gd` upgrades v1 saves (single `gold` int) to v2 (`currencies` dictionary).
5. **Adding gems** became: one `EnemyDef` field (`gem_reward`), one line in `WaveSystem`, one HUD label bound to the same signal. No change to enemies or the shop.

Not run — check before use.
```gdscript
# core/economy.gd
class_name Economy
extends RefCounted

signal changed(currency: StringName, total: int)

var _balances: Dictionary = {}   # StringName -> int

func balance(currency: StringName) -> int:
	return _balances.get(currency, 0)

func earn(currency: StringName, amount: int) -> void:
	if amount <= 0:
		return
	_balances[currency] = balance(currency) + amount
	changed.emit(currency, _balances[currency])

func try_spend(currency: StringName, amount: int) -> bool:
	if amount <= 0 or balance(currency) < amount:
		return false
	_balances[currency] = balance(currency) - amount
	changed.emit(currency, _balances[currency])
	return true

func to_save_data() -> Dictionary:
	return {"currencies": _balances.duplicate()}

static func from_save_data(data: Dictionary) -> Economy:
	var e := Economy.new()
	e._balances = data.get("currencies", {}).duplicate()
	return e
```

Not run — check before use.
```gdscript
# core/save_migrations.gd
class_name SaveMigrations
extends RefCounted

const CURRENT_VERSION := 2

static func migrate(data: Dictionary) -> Dictionary:
	var version: int = data.get("version", 1)
	if version < 2:
		# v1 stored a single gold int at the top level
		data["economy"] = {"currencies": {&"gold": data.get("gold", 0)}}
		data.erase("gold")
		version = 2
	data["version"] = version
	return data
```

JSON turns `StringName` keys into plain strings on a round trip, so code that reads saved dictionaries should look keys up with `StringName(key)` or store plain `String` keys consistently (check the behaviour in the Godot version in use).

## Pitfalls

- **Gameplay outcomes in variable-rate `Update`**, so behaviour changes with frame rate.
- **Implicit script execution order** causing one-frame-late bugs.
- **Destroying entities mid-iteration.** Defer structural changes.
- **Presentation deciding outcomes** (the particle system's collision applies damage).
- **Per-frame allocations and LINQ** in hot paths.
- **Singletons everywhere** (`GameManager.Instance.Player.Inventory...`). Pass references or use a small service registry set up once.
- **Client-authoritative Roblox logic.**
- **ECS for a puzzle game with 40 objects** — overhead without benefit.
- **A global signal bus for everything** (Godot `Events` with 60 signals). Fix: bus only for cross-scene facts; local signals for parent-child.
- **Enemies freeing themselves** inside a loop the wave system is iterating. Fix: emit `died`, let the owner despawn at a safe point.
- **Unity scripts in `Assembly-CSharp` only**, so a tiny change recompiles everything and Core can call `UnityEngine`. Fix: asmdefs ([[Modularity and Dependency Management]]).
- **HUD polling state every frame** (`label.text = str(gold)` in `_process`). Fix: update on change events.

## Checklist

- [ ] Fixed-step simulation for gameplay outcomes; render interpolates.
- [ ] System/script order is explicit and documented.
- [ ] Rules are pure and unit-tested without the engine.
- [ ] Structural changes happen at one point per frame.
- [ ] No allocations in the hot path (profiled).
- [ ] Save data is versioned and stores IDs.
- [ ] Roblox: server owns state; remotes are validated intents; per-player cleanup.

## Quick reference

| Engine | Fixed step | Per frame | Order control |
|---|---|---|---|
| Unity | `FixedUpdate` | `Update`, `LateUpdate` | `[DefaultExecutionOrder]`, Script Execution Order |
| Godot 4 | `_physics_process` | `_process` | `process_priority` |
| Roblox | Physics step (`RunService` events) | `Heartbeat`, `RenderStepped` (client) | `BindToRenderStep` priority, your own bootstrap order |
| MonoGame | Your accumulator in `Update` | `Draw` | Your systems list |

## FAQ

**Do I need a fixed timestep?**
For physics, networking, replays or anything that must behave the same at 30 and 144 FPS, yes. For pure UI animation, variable `dt` is fine. Engines give you a fixed step (`FixedUpdate`, `_physics_process`); in Roblox, accumulate `Heartbeat` time as in the worked example.

**ECS or components for an indie game?**
Components (MonoBehaviours, Godot nodes, Roblox modules) for most games. ECS when you have thousands of similar entities, need determinism, or the profiler shows object overhead dominating.

**Should Roblox enemies use Humanoids?**
For a few NPCs that need animation and pathfinding, yes. For hundreds of path-followers, simulate plain data on the server and render cheap models on clients, as above.

**How do I make gameplay logic testable?**
Put rules in pure modules (`shared/Rules`, plain C# classes) that take state in and return results, with no engine calls. Test them with Jest Lua or Lune for Luau and xUnit for C# ([[Studio Workflow, Tooling and Testing]]).

**Where should game state live in Roblox?**
On the server, owned by one service per kind of data. Clients get replicated views (attributes, values or remotes) and send intents ([[Client-Server Architecture and Remote Security]]).

**Do I need a framework like Knit?**
No. Knit is archived; a 20-line bootstrap with an explicit Init/Start order (shown above and in [[Composition Roots and Dependency Injection Design]]) gives the same structure.

**How do I control update order between systems?**
Write it down in one place: an ordered list of systems called from one loop, not separate `Heartbeat` connections per script whose order you can't see.

**What should be in save data?**
Simulation state only, versioned, with definition IDs rather than copies of definitions ([[Domain Modelling for Apps]]).

**Do I need a DI framework in Unity (VContainer, Zenject)?**
Not for most indie games. A bootstrap MonoBehaviour that builds plain C# services and passes them into scene objects through `Construct` methods gives the same testability with nothing to learn. Consider a framework when several scenes need different service sets and the bootstrap grows past a screen.

**How many autoloads should a Godot project have?**
Three to five: an events bus, saves, settings, maybe audio and scene transitions. Gameplay state in autoloads makes levels impossible to test in isolation.

**ScriptableObjects or JSON for item definitions?**
ScriptableObjects (Unity) and `Resource` files (Godot) for designer-edited content; JSON or CSV when non-engine tools (spreadsheets, a web admin) produce the data. Either way, code reads definitions by ID.

## Unverified / changes fast

- Roblox `RunService` event names/semantics (`Stepped`, `PreSimulation`/`PostSimulation` newer events) — check the Creator Hub.
- C# ECS library maintenance (Arch, DefaultEcs) and Roblox ECS/framework libraries.
- Godot process priority property name.
- *(Added 2026-12-01, from memory, not re-checked)* GDScript helpers used in the new code (`maxi`, `StringName` literals `&"gold"`, typed `Dictionary` behaviour on JSON round trips); Unity `[field: SerializeField]` on auto-properties and `[DefaultExecutionOrder]` on the bootstrap; whether VContainer and Extenject are still maintained.

## Real-world references

- [[Architecture Case Studies - Games and Roblox]] — Overwatch ECS (GDC 2017), Factorio's deterministic lockstep, Roblox network ownership and streaming, Godot nodes over servers.
- [[Algorithms for Games - Movement, Space and AI]] — fixed timestep with interpolation, spatial hashing for tower targeting, flow fields.
- [[Reference Repos - Godot, Unity and Indie Games]] — Unity DOTS samples, Bevy, Chop Chop and Godot demo projects.
- [[Reference Repos - Roblox and Luau]] — jecs (ECS), Zap/Blink/ByteNet (replication), Jest Lua for testing.
- [[Talks, Courses and Channels Worth Your Time]] — GDC networking and architecture talks.
- Glenn Fiedler, "Fix Your Timestep!" — https://gafferongames.com/post/fix_your_timestep/
- Robert Nystrom, *Game Programming Patterns*, "Game Loop" chapter — https://gameprogrammingpatterns.com/game-loop.html
- Roblox Creator Docs, "Task scheduler" — https://create.roblox.com/docs/studio/microprofiler/task-scheduler

## Sources

- No web pages were opened specifically for this note (search budget spent elsewhere). Background: Robert Nystrom, *Game Programming Patterns* (game loop, update method, component); Glenn Fiedler, "Fix Your Timestep!" (fixed step + interpolation), from memory.

## Related

- [[Game Programming Patterns]] — loop code, pooling, event queues, save systems
- [[Game Engine Picker]] · [[Unity 6 Crash Course]] · [[Godot 4 Crash Course]]
- [[Multiplayer Netcode]] — authority and prediction
- [[Client-Server Architecture and Remote Security]] · [[DataStores, Session Locking and ProfileStore]]
- [[State Machines for Apps and Games]] — game state stacks
- [[Performance and Profiling in Engines]] · [[Game Feel and Juice]]
- [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]] · [[Template - Roblox Rojo Project]] — starter layouts
- [[Save Systems and Settings Menus]] · [[Testing in Game Engines]]
- [[Software Architecture MOC]]
