---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, patterns]
source: claude-chat
cssclasses: [sec-gamedev]
type: reference
summary: "Game programming patterns with Godot, Unity and MonoGame code: the game loop, fixed timestep with interpolation, state machines and pushdown game-flow stacks, commands, pooling, event buses, service locators, components, ECS, data-driven type objects, reproducible randomness, save systems, dependency rules between layers, a manager-owned data-oriented loop, an undo/redo command stack for a desktop level editor, a quality bar and common AI mistakes."
use-when: ["structuring gameplay code in any engine", "writing a fixed-timestep loop in MonoGame or a custom engine", "adding input remapping, undo or replays with the Command pattern", "decoupling UI, audio and achievements with an event bus", "deciding whether a game needs ECS"]
stack: [csharp, gdscript, unity, godot, monogame, bevy]
level: intermediate
verified: 2026-11-27
---

# Game Programming Patterns

The handful of patterns that show up in every engine: the game loop and fixed timestep, state machines, command, object pooling, an event bus, components and ECS, data-driven design, and save systems. Code is mostly C# (Unity-flavoured but engine-agnostic) with Godot notes. Robert Nystrom's *Game Programming Patterns* (free online) covers many of these in depth (Command, Observer, State, Game Loop, Update Method, Component, Event Queue, Service Locator, Object Pool, Spatial Partition, and more).

> [!summary] TL;DR
> - **Simulate in fixed steps, render with interpolation, clamp frame time** (Fiedler's "Fix Your Timestep!"). In engines: input in the frame update, movement in the fixed update.
> - **State machines** for player/enemy/game flow: enum for ≤5 states, class/node-per-state beyond that; behaviour trees and utility AI live in [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]].
> - **Command** objects turn input into data: remapping, undo, replays and rollback all fall out of it.
> - **Pool** anything spawned many times per second and reset state on reuse; an **event bus** decouples UI/audio/analytics, but always unsubscribe.
> - **ECS is for scale** (thousands of similar things), not for your first game. **Saves**: versioned model, atomic write, backup, migration ([[Save Systems and Settings Menus]]).

## Use this note when
- You are about to write the core architecture of a game and want proven shapes.
- You own the loop (MonoGame, FNA, raylib, custom) and need a correct fixed-timestep.
- Systems are getting tangled (UI reaching into enemies, singletons everywhere).
- Read instead: [[State Machines for Apps and Games]] (general FSM theory), [[Design Patterns That Matter in Apps]] (non-game patterns), [[Event-Driven Design Inside an App]].

## 1. The game loop

Every game is this loop. Engines run it for you; frameworks such as MonoGame make you own it.

Not run — check before use.

```
while running:
    process_input()
    update(dt)
    render()
```

Problem: if `update` uses a variable frame `dt`, physics and collisions behave differently at 30 vs 144 FPS (tunnelling, different jump heights). If it uses a fixed `dt` but runs once per frame, the game speed changes with frame rate.

| Loop style | Behaviour | Use |
|---|---|---|
| Fixed dt, one update per frame | Game runs slow on slow PCs | Old consoles with fixed refresh |
| Variable dt | Same speed, but physics differs per FPS | Simple non-physics games, UI |
| **Fixed dt with accumulator** | Same speed, same physics | Anything with physics or networking |
| Fixed dt + interpolation | Above, plus smooth rendering at any refresh | The default for custom engines |

## 2. Fixed timestep with interpolation

Glenn Fiedler's "Fix Your Timestep!" is the canonical write-up. Simulate in fixed steps, render as often as you can, and blend between the last two states.

Not run — check before use.

```csharp
// MonoGame-style loop you own
const double Dt = 1.0 / 60.0;
double accumulator = 0;
State previous, current;

void Frame(double frameTime)
{
    frameTime = Math.Min(frameTime, 0.25);   // clamp: avoid the "spiral of death"
    accumulator += frameTime;

    while (accumulator >= Dt)
    {
        previous = current;
        current = Simulate(current, Dt);     // deterministic-ish, fixed dt
        accumulator -= Dt;
    }

    double alpha = accumulator / Dt;          // 0..1 between steps
    Render(State.Lerp(previous, current, alpha)); // slerp rotations
}
```

Why clamp: after a long stall (window drag, breakpoint) the loop would need hundreds of steps to catch up, each taking real time, so it falls further behind. Clamping makes the game slow down briefly instead.

### MonoGame specifics
MonoGame's `Game` class already has `IsFixedTimeStep = true` and `TargetElapsedTime = TimeSpan.FromSeconds(1.0 / 60)` by default: it calls `Update` at a fixed rate and skips `Draw` if it falls behind. For interpolation at high refresh rates, set `IsFixedTimeStep = false`, `graphics.SynchronizeWithVerticalRetrace = true`, and run the accumulator above inside `Update` using `gameTime.ElapsedGameTime.TotalSeconds`.

Not run — check before use.

```csharp
public class MyGame : Microsoft.Xna.Framework.Game
{
    const float Dt = 1f / 60f;
    float accumulator;
    World prev, curr;            // your own simulation state (struct or snapshot)
    float alpha;

    public MyGame()
    {
        var gdm = new Microsoft.Xna.Framework.GraphicsDeviceManager(this) { SynchronizeWithVerticalRetrace = true };
        IsFixedTimeStep = false;  // we do our own fixed stepping
    }

    protected override void Update(Microsoft.Xna.Framework.GameTime gt)
    {
        accumulator += MathF.Min((float)gt.ElapsedGameTime.TotalSeconds, 0.25f);
        var input = InputSnapshot.Read();                 // sample input once per frame
        while (accumulator >= Dt)
        {
            prev = curr;
            curr = curr.Step(input, Dt);
            input = input.ConsumePresses();               // "just pressed" only counts for one step
            accumulator -= Dt;
        }
        alpha = accumulator / Dt;
        base.Update(gt);
    }

    protected override void Draw(Microsoft.Xna.Framework.GameTime gt)
    {
        World.Lerp(prev, curr, alpha).Draw(/* spriteBatch */);
        base.Draw(gt);
    }
}
```

**What engines do:** Unity runs `FixedUpdate` at a fixed step (default 0.02 s) and offers Rigidbody interpolation. Godot runs `_physics_process` at 60 Hz by default and has physics interpolation settings. Unreal ticks physics with optional sub-stepping. Your job: **read input in the frame update, apply movement/physics in the fixed update**, and make sure "just pressed" input is not lost when zero fixed steps run in a frame (buffer it).

## 3. State machines

Use for player states (Idle/Run/Jump/Fall/Attack), enemy AI, menus, and game flow (Title → Playing → Paused → GameOver).

Simple enum version (fine for up to ~5 states):

Not run — check before use.

```csharp
enum PlayerState { Idle, Run, Jump, Fall }
PlayerState state;

void Tick(float dt)
{
    switch (state)
    {
        case PlayerState.Idle:
            if (input.x != 0) Change(PlayerState.Run);
            if (jumpPressed) Change(PlayerState.Jump);
            break;
        case PlayerState.Jump:
            if (velocity.y < 0) Change(PlayerState.Fall);
            break;
        // ...
    }
}

void Change(PlayerState next)
{
    OnExit(state);
    state = next;
    OnEnter(state);   // play animation, sound, reset timers
}
```

Class-per-state version (scales better):

Not run — check before use.

```csharp
public interface IState { void Enter(); void Tick(float dt); void Exit(); }

public sealed class StateMachine
{
    public IState Current { get; private set; }
    public void Change(IState next)
    {
        Current?.Exit();
        Current = next;
        Current.Enter();
    }
    public void Tick(float dt) => Current?.Tick(dt);
}
```

Godot tip: make each state a child `Node` with its own script under a `StateMachine` node; it shows in the scene tree and is easy to debug. For complex AI, use hierarchical state machines, behaviour trees or utility AI: full code in [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]].

### Game-flow stack (pushdown automaton)
Menus and pause screens are a **stack** of states: push Pause on top of Playing; pop returns to exactly where you were. Same idea as the UI screen stack in [[Game UI Implementation in Engines]].

## 4. Command pattern

Wrap each action as an object. Input handling produces commands; the game executes them. This gives you key remapping (map keys to commands), AI reuse (AI emits the same commands), undo/redo (store and reverse), replays and rollback netcode (record commands per tick).

Not run — check before use.

```csharp
public interface ICommand { void Execute(Unit u); void Undo(Unit u); }

public sealed class MoveCommand : ICommand
{
    readonly Vector2Int delta;
    public MoveCommand(Vector2Int d) => delta = d;
    public void Execute(Unit u) => u.GridPos += delta;
    public void Undo(Unit u)    => u.GridPos -= delta;
}

public sealed class CommandHistory
{
    readonly Stack<(ICommand cmd, Unit unit)> undo = new(), redo = new();
    public void Run(ICommand c, Unit u) { c.Execute(u); undo.Push((c, u)); redo.Clear(); }
    public void Undo() { if (undo.TryPop(out var e)) { e.cmd.Undo(e.unit); redo.Push(e); } }
    public void Redo() { if (redo.TryPop(out var e)) { e.cmd.Execute(e.unit); undo.Push(e); } }
}
// Puzzle games (Sokoban-likes, Baba Is You-style) get unlimited undo almost for free.
```

For replays, record `(tick, playerId, command)` tuples plus the RNG seed; play them back through the same fixed-step simulation.

## 5. Object pooling

Spawning and destroying bullets, particles, or damage numbers every frame causes garbage-collector spikes (C#) and allocation cost. Reuse instead.

Unity has a built-in pool (`UnityEngine.Pool`, not thread-safe):

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.Pool;

public class BulletSpawner : MonoBehaviour
{
    [SerializeField] Bullet prefab;
    ObjectPool<Bullet> pool;

    void Awake()
    {
        pool = new ObjectPool<Bullet>(
            createFunc: () => { var b = Instantiate(prefab); b.Pool = pool; return b; },
            actionOnGet: b => b.gameObject.SetActive(true),
            actionOnRelease: b => b.gameObject.SetActive(false),
            actionOnDestroy: b => Destroy(b.gameObject),
            collectionCheck: true,      // catches double-release bugs in development
            defaultCapacity: 32,
            maxSize: 256);              // beyond this, released items are destroyed
    }

    public void Fire(Vector3 pos, Vector3 dir)
    {
        var b = pool.Get();
        b.transform.SetPositionAndRotation(pos, Quaternion.LookRotation(Vector3.forward, dir));
        b.Launch(dir);
    }
}

public class Bullet : MonoBehaviour
{
    public IObjectPool<Bullet> Pool;
    float life;
    public void Launch(Vector3 dir) { life = 2f; /* set velocity */ }
    void Update() { if ((life -= Time.deltaTime) <= 0) Pool.Release(this); }
}
```

Godot equivalent: keep an `Array` of hidden instances; on "spawn" pop one, set `visible = true`, enable processing (`process_mode`), and push it back instead of `queue_free()`.

Not run — check before use.

```gdscript
# pool.gd  generic node pool
class_name NodePool
extends Node

@export var scene: PackedScene
@export var prewarm: int = 32
var _free: Array[Node] = []

func _ready() -> void:
	for i in prewarm:
		_free.append(_make())

func _make() -> Node:
	var n := scene.instantiate()
	n.process_mode = Node.PROCESS_MODE_DISABLED
	n.visible = false
	add_child(n)
	return n

func take() -> Node:
	var n: Node = _free.pop_back() if not _free.is_empty() else _make()
	n.process_mode = Node.PROCESS_MODE_INHERIT
	n.visible = true
	if n.has_method("reset"):
		n.reset()                 # clear velocity, timers, flags
	return n

func give_back(n: Node) -> void:
	n.process_mode = Node.PROCESS_MODE_DISABLED
	n.visible = false
	_free.append(n)
```

**Reset state on Get.** Most pooling bugs are leftover velocity, timers, or event subscriptions. Godot's GDScript is reference-counted (no GC pauses), so pooling there is about instantiate/add_child cost, which matters at hundreds per second.

## 6. Event bus (decoupled messaging)

When the UI, audio, achievements, and analytics all care about "enemy died", don't wire them to the enemy directly. A static event bus is the simplest form of Nystrom's Observer/Event Queue ideas.

Not run — check before use.

```csharp
public static class GameEvents
{
    public static event Action<int> CoinsChanged;
    public static event Action<Vector3, int> EnemyKilled;

    public static void RaiseCoinsChanged(int total) => CoinsChanged?.Invoke(total);
    public static void RaiseEnemyKilled(Vector3 pos, int xp) => EnemyKilled?.Invoke(pos, xp);
}

// Listener
void OnEnable()  => GameEvents.EnemyKilled += SpawnXpOrbs;
void OnDisable() => GameEvents.EnemyKilled -= SpawnXpOrbs;
```

Godot: create an autoload `Events.gd` with only `signal` declarations; anyone can `Events.enemy_killed.emit(pos, xp)` or connect to it.

Not run — check before use.

```gdscript
# events.gd  (Project Settings → Globals → Autoload, name "Events")
extends Node
signal coins_changed(total: int)
signal enemy_killed(position: Vector2, xp: int)
signal player_died
signal level_completed(level_id: StringName, time_seconds: float)
```

Guardrails: keep events few and named in past tense ("EnemyKilled"); always unsubscribe (static events keep dead objects alive); don't use the bus for things that need a return value; avoid emitting events from inside other handlers of the same event (re-entrancy loops). An **event queue** (store events, process next frame) helps when order matters or handlers are expensive.

## 7. Service locator (instead of singletons everywhere)

Not run — check before use.

```csharp
public static class Services
{
    static readonly Dictionary<Type, object> map = new();
    public static void Register<T>(T service) where T : class => map[typeof(T)] = service;
    public static T Get<T>() where T : class => (T)map[typeof(T)];
}

public interface IAudio { void Play(string id); }
public sealed class NullAudio : IAudio { public void Play(string id) { } }   // safe default for tests

// Bootstrap scene:  Services.Register<IAudio>(new FmodAudio());
// Anywhere:         Services.Get<IAudio>().Play("coin");
```

Benefits over hard singletons: you can swap a `NullAudio` in tests or a mute mode. Keep the list short (audio, save, analytics, input).

## 8. Components and the update method

"Favour composition over inheritance": instead of `FlyingShootingEnemy : ShootingEnemy : Enemy`, attach `Health`, `Shooter`, `Flyer` components. Unity components and Godot child nodes both do this. Rules:
- Each component does one job and exposes events (`Died`, `Fired`).
- Components find siblings once (`GetComponent` in `Awake`, `@onready` in Godot).
- Too many tiny `Update` methods cost CPU in Unity (each is a native → managed call); for hundreds of objects, have one manager loop over plain C# objects (the **update method** pattern done centrally).

## 9. ECS (Entity Component System)

- **Entity** = just an ID. **Component** = plain data (Position, Velocity, Health). **System** = a function that runs over every entity with a given set of components.
- Benefits: data stored contiguously (cache friendly), easy to parallelise, handles tens of thousands of entities.
- Engines: **Bevy** is ECS-native (0.19 as of 2026-06); **Unity Entities (DOTS)** is optional; Godot and Unreal are object/component based (Unreal has Mass for crowds). C# libraries: Arch, DefaultEcs, Friflo (**unverified** maintenance status).

Bevy example (from its quick start, adapted):

Not run — check before use.

```rust
use bevy::prelude::*;

#[derive(Component)] struct Velocity(Vec2);

fn movement(time: Res<Time>, mut q: Query<(&mut Transform, &Velocity)>) {
    for (mut t, v) in &mut q {
        t.translation += (v.0 * time.delta_secs()).extend(0.0);
    }
}

fn main() {
    App::new()
        .add_plugins(DefaultPlugins)
        .add_systems(Update, movement)
        .run();
}
```

For a solo dev's first game, **you don't need ECS**. The GameObject/Node model is easier. Reach for ECS when you have thousands of similar things (bullet hell, RTS units, Vampire Survivors-likes) and profiling shows it matters. (Exact Bevy API names change between versions; check docs.rs and the migration guide for the version you use. In Bevy 0.19, resources are stored as components internally and the scene system was rebuilt.)

Middle ground without ECS: **structure of arrays** in a manager (`Vector2[] positions; Vector2[] velocities; bool[] alive;`) updated in one loop, rendered with instancing (`Graphics.RenderMeshInstanced` in Unity, `MultiMeshInstance2D` in Godot).

## 10. Data-driven design (type object, flyweight)

Put numbers and content in data, not code. Designers (future you) tune without recompiling.
- **Type object**: one `EnemyType` asset (ScriptableObject / Godot `Resource` / JSON) holds speed, HP, sprite, drops; many enemy instances point at it.
- **Flyweight**: share the heavy, identical part (mesh, texture, stats) across instances; store only per-instance state (position, current HP).
- Load from CSV/JSON for big tables (items, dialogue) and validate on load (missing IDs, negative prices).

## 11. Randomness you can reproduce

Not run — check before use.

```csharp
// One seeded RNG per system, so adding a particle doesn't change the loot
public sealed class Rng
{
    ulong s;
    public Rng(ulong seed) => s = seed == 0 ? 0x9E3779B97F4A7C15UL : seed;
    public ulong Next() { s ^= s << 13; s ^= s >> 7; s ^= s << 17; return s; } // xorshift64
    public float Value() => (Next() >> 40) / (float)(1UL << 24);              // 0..1
    public int Range(int min, int maxExclusive) => min + (int)(Next() % (ulong)(maxExclusive - min));
}
var lootRng  = new Rng(runSeed ^ 0x1);
var worldRng = new Rng(runSeed ^ 0x2);
```

Separate streams (world gen, loot, combat, cosmetic) keep daily-seed runs and replays stable. More in [[Procedural Generation Recipes]].

## 12. Save systems

Rules learned the hard way (same lessons as [[DataStores, Session Locking and ProfileStore]], minus the network):

1. **One serialisable save model**, separate from live game objects.
2. **Version field** from day one, and a migration step.
3. **Atomic write**: write to a temp file, then replace. A crash mid-write must not destroy the save.
4. **Keep a backup** of the last good save.
5. Save to the platform's user data folder, never the install folder.
6. Steam Cloud can sync that folder ([[Publishing Indie Games]]).

Not run — check before use.

```csharp
using System.IO;
using System.Text.Json;

public record SaveData(int Version, int Coins, int Level, string[] Unlocks);

public static class SaveSystem
{
    const int CurrentVersion = 2;
    static string Dir  => Path.Combine(Environment.GetFolderPath(
                              Environment.SpecialFolder.ApplicationData), "MyGame");
    static string FilePath => Path.Combine(Dir, "save.json");

    public static void Save(SaveData data)
    {
        Directory.CreateDirectory(Dir);
        string tmp = FilePath + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(data with { Version = CurrentVersion }));
        if (File.Exists(FilePath))
            File.Replace(tmp, FilePath, FilePath + ".bak");   // atomic swap + backup
        else
            File.Move(tmp, FilePath);
    }

    public static SaveData Load()
    {
        foreach (var path in new[] { FilePath, FilePath + ".bak" })
        {
            try
            {
                if (!File.Exists(path)) continue;
                var data = JsonSerializer.Deserialize<SaveData>(File.ReadAllText(path));
                if (data != null) return Migrate(data);
            }
            catch (JsonException) { /* corrupt: try backup */ }
        }
        return new SaveData(CurrentVersion, 0, 1, Array.Empty<string>());
    }

    static SaveData Migrate(SaveData d) => d.Version switch
    {
        1 => d with { Version = 2, Unlocks = d.Unlocks ?? Array.Empty<string>() },
        _ => d
    };
}
```

In Unity use `Application.persistentDataPath` instead of `AppData`; in Godot use `user://` ([[Godot 4 Crash Course]]). Don't use .NET `BinaryFormatter` (insecure and obsolete). Settings menus, slots, autosave and Godot/Unity versions: [[Save Systems and Settings Menus]].

## 13. Other patterns worth a look

| Pattern | Use |
|---|---|
| Command | Input remapping, undo in level editors, replays, rollback netcode (section 4) |
| Service Locator | Global access to audio/save services without hard singletons (section 7) |
| Dirty Flag | Recompute UI/layout/pathfinding only when data changes |
| Spatial Partition (grid, quadtree) | Fast "who is near me?" queries ([[Physics and Collision Basics]]) |
| Flyweight | Share mesh/sprite/config data across many instances |
| Double buffer | Read last tick's state while writing this tick's (cellular automata, simultaneous AI) |
| Bytecode / scripting | Mod support, designer scripting (Lua, Wren) |
| Prototype | Clone a configured object (Godot `duplicate()`, Unity `Instantiate`) |

### Engine timing settings that implement these patterns (2026-11)

| Setting | Godot 4.6/4.7 | Unity 6.x | Unreal 5.7/5.8 |
|---|---|---|---|
| Fixed step rate | `physics/common/physics_ticks_per_second` (default 60) | `Time.fixedDeltaTime` (default 0.02 s = 50 Hz) | Physics sub-stepping in Project Settings → Physics (off by default) |
| Catch-up cap (spiral-of-death guard) | `physics/common/max_physics_steps_per_frame` (default 8) | `Time.maximumDeltaTime` (default 0.3333 s) | `Max Substeps` (default 6) |
| Render interpolation | `physics/common/physics_interpolation` (2D since 4.3, 3D since 4.4) | `Rigidbody.interpolation = RigidbodyInterpolation.Interpolate` | Built in for skeletal/physics bodies via async physics tick options **unverified** |
| Pooling API | none built in (write `NodePool`) | `UnityEngine.Pool.ObjectPool<T>`, `ListPool<T>`, `GenericPool<T>` | none built in for actors; Niagara pools particle systems itself |
| Event bus | autoload with `signal`s | C# `event`/`Action`, or ScriptableObject event channels | Delegates (`DECLARE_DYNAMIC_MULTICAST_DELEGATE`), Gameplay Message Subsystem (Lyra sample) |
| Type object | custom `Resource` (`class_name EnemyType extends Resource`) | `ScriptableObject` | `UDataAsset` / `UPrimaryDataAsset`, Data Tables |

The defaults matter: Unity's 50 Hz fixed step and Godot's 60 Hz differ, so a port that copies per-tick numbers (for example "add 5 to speed per physics tick") runs 20% faster in Godot. Always express rates per second and multiply by `delta`.

## Worked example

**Goal:** refactor Orb Rush (from [[Build a Small Game Start to Finish in Godot]]) to use four patterns from this note at once: a **pool** for orbs (spawned constantly), a **node-per-state machine** for a new "dasher" enemy, a **type object** (`Resource`) for enemy stats, and a **command log** so a daily-seed run can be replayed for a ghost or a bug report. Godot 4.6/4.7, typed GDScript. The existing `Events` and `Game` autoloads stay as they are.

### Step 1: type object for enemy stats

Not run — check before use.

```gdscript
# scripts/data/enemy_type.gd
class_name EnemyType
extends Resource
@export var display_name := "Hunter"
@export var speed := 140.0
@export var turn_rate := 3.0          # rad/s
@export var dash_speed := 0.0         # 0 = this type never dashes
@export var telegraph_time := 0.5     # seconds of warning before a dash
@export var colour := Color("#FF5A5F")
```

Create `hunter.tres` and `dasher.tres` in the inspector (Create New → Resource → EnemyType). Every enemy instance points at one of these; tuning one file changes every dasher. That is the type-object/flyweight split: shared stats in the `.tres`, per-instance state (position, current state, timers) on the node.

### Step 2: node-per-state machine for the dasher

Scene: `Dasher (CharacterBody2D)` → `Visual`, `CollisionShape2D`, `StateMachine (Node)` → `Chase`, `Telegraph`, `Dash`, `Recover` (each a `Node` with a script extending `EnemyState`).

Not run — check before use.

```gdscript
# scripts/ai/enemy_state.gd
class_name EnemyState
extends Node
var enemy: CharacterBody2D          # set by the machine
var machine: EnemyStateMachine
func enter() -> void: pass
func exit() -> void: pass
func physics_tick(_delta: float) -> void: pass
```

Not run — check before use.

```gdscript
# scripts/ai/enemy_state_machine.gd
class_name EnemyStateMachine
extends Node
@export var initial: EnemyState
var current: EnemyState
var _states: Dictionary = {}          # StringName -> EnemyState

func _ready() -> void:
	for child in get_children():
		if child is EnemyState:
			child.enemy = owner as CharacterBody2D
			child.machine = self
			_states[child.name] = child
	current = initial
	current.enter()

func change(to: StringName) -> void:
	if current.name == to: return
	current.exit()
	current = _states[to]
	current.enter()

func _physics_process(delta: float) -> void:
	if Game.state != Game.State.PLAYING: return
	current.physics_tick(delta)
```

Not run — check before use.

```gdscript
# scripts/ai/states/chase.gd
extends EnemyState
var _dir := Vector2.RIGHT
func physics_tick(delta: float) -> void:
	var t: EnemyType = enemy.type
	var player := enemy.get_tree().get_first_node_in_group("player") as Node2D
	if player == null: return
	var to_player := player.global_position - enemy.global_position
	_dir = Vector2.from_angle(rotate_toward(_dir.angle(), to_player.angle(), t.turn_rate * delta))
	enemy.velocity = _dir * t.speed
	enemy.move_and_slide()
	if t.dash_speed > 0.0 and to_player.length() < 260.0:
		machine.change(&"Telegraph")

# scripts/ai/states/telegraph.gd
extends EnemyState
var _left := 0.0
func enter() -> void:
	_left = enemy.type.telegraph_time
	enemy.velocity = Vector2.ZERO
	enemy.get_node("Visual").modulate = Color.WHITE      # flash = the warning
func exit() -> void:
	enemy.get_node("Visual").modulate = enemy.type.colour
func physics_tick(delta: float) -> void:
	_left -= delta
	if _left <= 0.0: machine.change(&"Dash")

# scripts/ai/states/dash.gd
extends EnemyState
var _left := 0.0
func enter() -> void:
	var player := enemy.get_tree().get_first_node_in_group("player") as Node2D
	var dir := (player.global_position - enemy.global_position).normalized() if player else Vector2.RIGHT
	enemy.velocity = dir * enemy.type.dash_speed
	_left = 0.35
func physics_tick(delta: float) -> void:
	enemy.move_and_slide()
	_left -= delta
	if _left <= 0.0 or enemy.get_slide_collision_count() > 0:
		machine.change(&"Recover")

# scripts/ai/states/recover.gd
extends EnemyState
var _left := 0.0
func enter() -> void: _left = 0.8; enemy.velocity = Vector2.ZERO
func physics_tick(delta: float) -> void:
	_left -= delta
	if _left <= 0.0: machine.change(&"Chase")
```

The dasher script itself only holds `@export var type: EnemyType` and applies `type.colour` in `_ready()`. The recover state is the part players notice: it is the punish window after a dash, and it is what makes the enemy fair ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]).

### Step 3: pool the orbs

Orb Rush keeps 3 orbs alive and replaces each one the moment it is collected, so a 3-minute run creates and frees hundreds of orbs. Swap `ORB.instantiate()` / `queue_free()` for the `NodePool` from section 5.

Not run — check before use.

```gdscript
# in spawner.gd: add a NodePool child named OrbPool with scene = orb.tscn, prewarm = 6
@onready var orb_pool: NodePool = $OrbPool
var _live_orbs := 0

func _spawn_orb() -> void:
	var o := orb_pool.take() as Area2D
	o.global_position = _random_point(120.0)
	o.collected.connect(_on_orb_collected.bind(o), CONNECT_ONE_SHOT)
	_live_orbs += 1

func _on_orb_collected(o: Area2D) -> void:
	_live_orbs -= 1
	orb_pool.give_back(o)

# in orb.gd: emit `collected` instead of queue_free(), and implement reset()
signal collected
func reset() -> void:
	monitoring = true
	$Visual.visible = true
	_t = randf() * TAU
```

Replace the group count (`get_nodes_in_group("orbs").size()`) with `_live_orbs`: pooled orbs stay in the tree while hidden, so the group count would be wrong. `CONNECT_ONE_SHOT` stops a reused orb from calling the handler twice (the classic "leftover subscription" pooling bug).

### Step 4: a command log for replays

Orb Rush input is just a movement vector and a dash flag per physics tick. Record it, plus the run seed, and the same run can be replayed through the same simulation.

Not run — check before use.

```gdscript
# scripts/autoload/replay.gd -> "Replay"
extends Node
var seed := 0
var frames: PackedVector2Array = []   # movement per physics tick
var dashes: PackedInt32Array = []     # tick numbers where dash was pressed
var playing_back := false
var tick := 0

func begin_record(run_seed: int) -> void:
	seed = run_seed; frames.clear(); dashes.clear(); tick = 0; playing_back = false

func sample(move: Vector2, dash: bool) -> Array:
	# called once per _physics_process by the player; returns the input to use
	if playing_back:
		var m := frames[tick] if tick < frames.size() else Vector2.ZERO
		var d := dashes.has(tick)
		tick += 1
		return [m, d]
	frames.append(move)
	if dash: dashes.append(tick)
	tick += 1
	return [move, dash]
```

For the replay to match, every random draw that affects gameplay must come from `RandomNumberGenerator` objects seeded from `Replay.seed` (spawner positions, enemy types), never from global `randf()`. Cosmetic randomness (particle jitter, the audio pitch wobble) can stay global because it doesn't change the simulation. This is section 11 in practice. Floating-point results can still drift between machines and engine versions, so treat replays as "same build, same platform" unless you go deterministic ([[Multiplayer Netcode]]).

**Done when:** a dasher telegraphs (white flash), dashes, recovers; orbs never allocate after the prewarm (check the Monitor tab: *Object → Nodes* stays flat); and pressing a debug key after a death replays the run identically.


## What great looks like (architecture acceptance checklist)

- [ ] **Dependency direction is one-way**: gameplay objects don't reference UI; UI reads state and sends intents; core rules don't depend on the engine where it's cheap to avoid (testable in plain unit tests).
- [ ] **One owner per piece of state** (score, health, inventory, game flow); others subscribe to changes.
- [ ] **Globals are few and named**: game flow, save, settings, audio, event bus. Everything else is passed in or found through them.
- [ ] **Hot paths are data-oriented**: anything with hundreds of instances is updated by one manager loop over arrays, not hundreds of per-object callbacks.
- [ ] **No allocation in steady-state gameplay** (pools for projectiles, enemies, VFX, audio voices, damage numbers).
- [ ] **Data lives in assets** (Resources / ScriptableObjects / Data Assets) with stable IDs, not in code literals.
- [ ] **Randomness is seeded per system** and reproducible from a run seed.
- [ ] **Events are unsubscribed** when objects die; no handler leaks (orphan/leak counters flat in a soak test).

## Dependency rules between layers

| Layer | May depend on | Must not depend on | Examples |
|---|---|---|---|
| Core rules (pure code) | Nothing engine-specific where practical | Nodes, GameObjects, UI | Damage formula, combo scoring, inventory stacking, save migration |
| Gameplay objects | Core rules, event bus, services | UI screens | Player, Enemy, Spawner |
| Services / autoloads | Core rules | Specific gameplay objects | Save, Audio, Settings, GameFlow |
| UI | Services, events, read-only state | Gameplay internals (no `player.health -= 1` from UI) | HUD, menus |
| Platform layer | Everything above through interfaces | — | Steam, console, mobile services ([[Console Porting Deep Dive]] section 8) |

If a lower layer needs to tell a higher one something, it emits an event; it never calls up.

## Manager-owned, data-oriented updates (Godot 4.7)

When hundreds of simple entities each run `_physics_process`, per-node overhead dominates. A manager that stores state in packed arrays and draws with a `MultiMeshInstance2D` scales to thousands. Use it for bullets, particles-with-gameplay, simple swarms.

Not run — check before use.

```gdscript
# bullet_manager.gd - Node2D with a MultiMeshInstance2D child "%Bullets" (QuadMesh, texture set)
extends Node2D

const MAX := 4000
var pos := PackedVector2Array()
var vel := PackedVector2Array()
var life := PackedFloat32Array()
var count := 0
@onready var mm: MultiMesh = %Bullets.multimesh

func _ready() -> void:
	pos.resize(MAX); vel.resize(MAX); life.resize(MAX)
	mm.instance_count = MAX
	mm.visible_instance_count = 0

func fire(p: Vector2, v: Vector2, seconds: float = 2.0) -> void:
	if count >= MAX:
		return                                  # drop rather than allocate
	pos[count] = p; vel[count] = v; life[count] = seconds
	count += 1

func _physics_process(delta: float) -> void:
	var i := 0
	while i < count:
		life[i] -= delta
		pos[i] += vel[i] * delta
		if life[i] <= 0.0 or _hits_something(pos[i]):
			count -= 1                          # swap-remove: O(1), order doesn't matter
			pos[i] = pos[count]; vel[i] = vel[count]; life[i] = life[count]
			continue
		mm.set_instance_transform_2d(i, Transform2D(vel[i].angle(), pos[i]))
		i += 1
	mm.visible_instance_count = count

func _hits_something(p: Vector2) -> bool:
	# Replace with a spatial-hash query against enemies (see the Physics and Collision Basics worked example),
	# or PhysicsServer2D / direct_space_state queries batched per frame.
	return false
```

Measured gains depend on the game; profile before and after ([[Performance and Profiling in Engines]]). In Unity the equivalent is a manager with `NativeArray`s and Burst jobs, or `Graphics.RenderMeshInstanced`; in Unreal, Niagara with data interfaces or Mass Entity.

## Second worked example: undo/redo for a desktop level editor (command pattern)

**Goal:** a small level editor (built as a desktop tool in Godot, or in-game as an editor mode) where every edit can be undone and redone, including grouped edits like "paint a stroke of 40 tiles". This is the command pattern from section 4 in its most common non-gameplay use. Godot has `UndoRedo` built in; the plain version below shows the mechanics and ports to C# unchanged.

Not run — check before use.

```gdscript
# edit_command.gd
class_name EditCommand
extends RefCounted
func do_it() -> void: pass
func undo_it() -> void: pass
func merge(_other: EditCommand) -> bool: return false   # true if absorbed into this command

# set_tiles_command.gd
class_name SetTilesCommand
extends EditCommand

var layer: TileMapLayer
var changes: Dictionary = {}        # Vector2i -> [old_atlas: Vector2i, new_atlas: Vector2i]
var stroke_id := 0

func _init(l: TileMapLayer, cells: Array[Vector2i], new_atlas: Vector2i, stroke: int) -> void:
	layer = l; stroke_id = stroke
	for c in cells:
		changes[c] = [l.get_cell_atlas_coords(c), new_atlas]

func do_it() -> void:
	for c in changes: layer.set_cell(c, 0, changes[c][1])

func undo_it() -> void:
	for c in changes:
		var old: Vector2i = changes[c][0]
		if old == Vector2i(-1, -1): layer.erase_cell(c)
		else: layer.set_cell(c, 0, old)

func merge(other: EditCommand) -> bool:
	# Merge consecutive commands from the same brush stroke into one undo step.
	var o := other as SetTilesCommand
	if o == null or o.stroke_id != stroke_id or o.layer != layer:
		return false
	for c in o.changes:
		if changes.has(c): changes[c][1] = o.changes[c][1]   # keep the original "old" value
		else: changes[c] = o.changes[c]
	return true
```

```gdscript
# history.gd - autoload "History"
extends Node
signal changed(can_undo: bool, can_redo: bool)

const LIMIT := 200
var _undo: Array[EditCommand] = []
var _redo: Array[EditCommand] = []

func run(cmd: EditCommand) -> void:
	cmd.do_it()
	if not _undo.is_empty() and _undo[-1].merge(cmd):
		pass                                    # absorbed into the previous step
	else:
		_undo.append(cmd)
		if _undo.size() > LIMIT: _undo.pop_front()
	_redo.clear()                               # a new edit invalidates the redo branch
	changed.emit(true, false)

func undo() -> void:
	if _undo.is_empty(): return
	var c: EditCommand = _undo.pop_back()
	c.undo_it(); _redo.append(c)
	changed.emit(not _undo.is_empty(), true)

func redo() -> void:
	if _redo.is_empty(): return
	var c: EditCommand = _redo.pop_back()
	c.do_it(); _undo.append(c)
	changed.emit(true, not _redo.is_empty())

func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed(&"ui_undo"): undo()
	elif e.is_action_pressed(&"ui_redo"): redo()
```

**Edge cases:** commands must capture the *old* value when created, not when undone; merging must keep the first old value (shown above); saving the level should mark a "clean" index so the title bar can show unsaved changes; very large edits (fill tool over 100k tiles) may need a snapshot-based command instead of per-cell entries. **Check it works:** paint a stroke, undo (whole stroke disappears in one step), redo, paint something else, and confirm redo is now unavailable.

## Common AI mistakes with game architecture

| Mistake | Fix |
|---|---|
| Singletons for everything ("EnemyManager", "BulletManager", "UIManager" all global) | A few services; pass references; events for decoupling |
| Event bus for direct parent–child calls | Call down directly, signal up; bus for cross-cutting events only |
| ECS adopted for a 50-entity game | Components/nodes are fine; data-oriented managers for hot paths only |
| Deep inheritance (`Enemy → FlyingEnemy → FlyingShootingEnemy`) | Composition: components or child nodes with single jobs |
| Gameplay logic in UI callbacks | UI sends intents; gameplay owns rules |
| Variable timestep physics in custom loops | Fixed timestep with accumulator and interpolation (section 2) |
| Pools that never reset state | Reset every field on reuse; test by reusing 1,000 times |
| Commands that store references to deleted objects | Store IDs or data; resolve at execution |
| `Update()` polling for changes | Events/signals on change |

## Pitfalls
- **Variable `dt` physics** → different jump heights per machine. Fix your timestep.
- **Lost "just pressed" input** when a frame runs zero fixed steps. Buffer presses until consumed.
- **Singleton spaghetti**: every script calls `GameManager.Instance`. Use events and a short service list.
- **God objects** (`GameManager` with 3,000 lines). Split by responsibility.
- **Static events not unsubscribed** → leaks and calls on destroyed objects.
- **Pooling without reset** → bullets spawn with old velocity.
- **One global `Random`** → replays and seeds break when unrelated code draws numbers.
- **ECS for a 20-entity game** → weeks of plumbing for nothing.
- **Saving live objects directly** (serialising MonoBehaviours/Nodes). Save a plain data model.

## Quick reference

| Problem | Pattern |
|---|---|
| Physics differs by FPS | Fixed timestep + interpolation |
| Character has many modes | State machine |
| Undo / replay / rebinding | Command |
| GC spikes from spawning | Object pool |
| UI knows too much about gameplay | Event bus / observer |
| Need swappable global services | Service locator |
| Thousands of similar entities | ECS or structure of arrays |
| Many enemies share stats | Type object / flyweight |
| Reproducible runs | Seeded RNG streams |
| Crash-safe progress | Versioned save + atomic write |

## FAQ

**Do I need a fixed timestep if I'm using Godot or Unity?**
The engine already runs one: `_physics_process` (60 Hz default) in Godot, `FixedUpdate` (50 Hz default) in Unity. Your job is to put movement and physics there, read input in `_process`/`Update`, and turn on physics interpolation so it looks smooth on 144 Hz screens.

**Enum state machine or node-per-state?**
Enum and `match` until about 5 states or until one state needs its own timers and enter/exit logic; then switch to node-per-state (Godot) or class-per-state (C#). The worked example above shows the jump point: the dasher needed per-state timers.

**Is a global `Events` autoload an anti-pattern?**
No, if it stays small (10–30 signals, past-tense names) and carries facts, not requests. It becomes a problem when you use it for things that need a reply or an order of execution; call a method directly for those.

**When is object pooling worth it in Godot?**
When you spawn more than roughly 50–100 nodes per second, or when instancing shows up in the profiler as spikes. GDScript has no garbage-collector pauses, so for a handful of spawns per second `instantiate()` plus `queue_free()` is fine. In Unity C#, pool earlier because `Instantiate`/`Destroy` create GC pressure.

**Should my first game use ECS?**
No. Use nodes or GameObjects. Consider Unity Entities or a structure-of-arrays manager only when profiling shows thousands of similar entities costing frame time ([[Game Architecture - Loop, Systems and ECS]], [[Performance and Profiling in Engines]]).

**Singleton, autoload or service locator?**
In Godot, autoloads are the idiomatic singleton and are fine for 3–6 services (Events, Game, Saves, Audio). In Unity, a service locator with interface types (`IAudio`) lets tests swap in a `NullAudio`; plain `static Instance` singletons are fine for a jam game.

**How do replays stay in sync?**
Record input per fixed tick plus the seed, use separate seeded RNG streams for gameplay, and replay through the same build. Physics engines are not guaranteed deterministic across machines, so for cross-machine replays you need a deterministic simulation ([[Multiplayer Netcode]]).

**Where do numbers like enemy speed belong?**
In a type object: a Godot `Resource` (`.tres`) or a Unity `ScriptableObject`. Code reads them; designers tune them without touching scripts ([[Save Systems and Settings Menus]] covers what belongs in saves instead).

**When should I switch from nodes/GameObjects to a data-oriented manager?** When a profile shows per-object update overhead dominating with hundreds or thousands of similar entities (bullets, swarms). Keep complex, few entities (player, bosses) as normal objects.

**Does Godot have undo/redo built in?** Yes, `UndoRedo` (and `EditorUndoRedoManager` in editor plugins). Writing the small command stack yourself is still useful in games with in-game editors or when you need merging rules you control.

**How do I keep core rules testable?** Put formulas and rules in plain classes with no engine types (or minimal ones), test them with GUT/gdUnit4/NUnit, and let nodes call them ([[Game Testing and QA]]).

## Unverified / changes fast
- Bevy API details per version (0.19 changed scenes and resources).
- Maintenance state of C# ECS libraries (Arch, DefaultEcs, Friflo).
- MonoGame default timing behaviour in 3.8.5+ (based on long-standing XNA behaviour).
- The Unreal row of the engine timing table (async physics and interpolation options move between 5.x releases).

- Performance gains from `MultiMesh`-based managers vary; measure per project.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Chop Chop (Unity open project) for ScriptableObject event channels and type objects; GDQuest Open RPG for Godot state and event patterns.
- [[Architecture Case Studies - Games and Roblox]] — Overwatch ECS (GDC 2017) and Godot's nodes-over-servers design, for when ECS is and isn't worth it.
- [[Algorithms for Games - Movement, Space and AI]] — fixed timestep and interpolation, seeded RNG (PCG) and shuffles.
- [[Reading List - Books for App and Game Developers]] — *Game Programming Patterns* and other architecture books.
- Robert Nystrom, *Game Programming Patterns* (free online): https://gameprogrammingpatterns.com/contents.html
- Glenn Fiedler, "Fix Your Timestep!": https://gafferongames.com/post/fix_your_timestep/
- Godot docs, physics interpolation: https://docs.godotengine.org/en/stable/tutorials/physics/interpolation/index.html
- Unity Manual, object pooling (`UnityEngine.Pool`): https://docs.unity3d.com/Manual/performance-reusable-code.html (path **unverified**; search "object pooling" in the Unity 6 manual if it moves)

- Godot docs, `UndoRedo` and `MultiMesh` — https://docs.godotengine.org/en/stable/classes/class_undoredo.html

## Sources
- https://gafferongames.com/post/fix_your_timestep/ (accumulator, clamp, interpolation)
- https://gameprogrammingpatterns.com/contents.html (pattern catalogue)
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/pool/objectpool1 (ObjectPool API)
- https://bevy.org/learn/quick-start/getting-started/ecs/ (Bevy ECS basics)
- https://bevy.org/news/bevy-0-19/ (0.19 changes, 2026-06-19)

- Robert Nystrom, *Game Programming Patterns* (command, observer, object pool, data locality chapters) — https://gameprogrammingpatterns.com/ (free online edition)

## Related
- [[Modding Support and Steam Workshop in Your Own Game]] — mod levels, manifests, packs and Steam Workshop upload/install
- [[Inventory, Items and Crafting Systems in Godot and Unity]] — item defs, inventory logic, equipment and crafting with tests
- [[Game Engines & Gamedev MOC]]
- [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] · [[Procedural Generation Recipes]] · [[Save Systems and Settings Menus]]
- [[Physics and Collision Basics]] · [[Multiplayer Netcode]] · [[Performance and Profiling in Engines]]
- [[State Machines for Apps and Games]] · [[Design Patterns That Matter in Apps]] · [[Event-Driven Design Inside an App]]
