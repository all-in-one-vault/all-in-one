---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, game-ai, pathfinding]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Game AI for indies: choosing FSMs, behaviour trees, utility AI or GOAP; perception; steering; A* and engine navigation; fairness numbers (reaction times, telegraphs, aim error, attack tokens); enemy archetype design; a complete Unity 6 NavMesh enemy in C#; a Roblox PathfindingService NPC; performance and debugging; a quality bar and common AI mistakes."
use-when: ["writing enemy AI for an action, stealth or platformer game", "choosing between a state machine, behaviour tree or utility AI", "implementing A* pathfinding or using engine navigation", "making enemies see, chase, flank or flee believably", "keeping AI cheap with many agents"]
stack: [godot, unity, csharp, gdscript]
level: intermediate
verified: 2026-11-28
---

# Game AI: State Machines, Behaviour Trees, Utility AI and Pathfinding

"Game AI" means believable, fun behaviour, not machine learning. This note gives you the four tools that cover almost every indie game, in the order you should reach for them, with code. Architecture background: [[Game Programming Patterns]]; general state machine theory: [[State Machines for Apps and Games]]; collision and raycasts: [[Physics and Collision Basics]].

> [!summary] TL;DR
> - **Start with a finite state machine** (Idle → Patrol → Chase → Attack → Flee). It handles most enemies in most indie games.
> - When states multiply, use a **hierarchical FSM** or a **behaviour tree** (selectors/sequences of small tasks). For "pick the best of many options" (RTS units, sims, companions) use **utility AI** (score each action 0..1, pick the highest).
> - **Perception first**: distance check → FOV dot product → raycast for line of sight, at 5–10 Hz, not every frame.
> - Pathfinding: use the engine (**Godot `NavigationAgent2D/3D` or `AStarGrid2D`, Unity AI Navigation NavMesh**) before writing A*; write grid A* only for tile/turn-based games (code below).
> - AI should be **readable and fair**: telegraph attacks, cap how many enemies attack at once, give reaction delays. Fun beats smart.

## Use this note when
- You are writing enemies, NPCs, companions or units.
- Your enemy script has become a mess of booleans (`isChasing && !isStunned && ...`).
- Units need to find paths around walls.
- Read instead: [[Procedural Generation Recipes]] (generating levels for AI to navigate), [[Performance and Profiling in Engines]] (time slicing), [[Multiplayer Netcode]] (AI runs on the server).

## 1. Which technique

| Technique | Good for | Breaks down when |
|---|---|---|
| Finite state machine (FSM) | Most enemies, bosses with phases, doors, game flow | 10+ states with transitions between all of them |
| Hierarchical FSM | Enemies with modes (Combat contains Attack/Strafe/Reload) | Logic needs flexible re-ordering |
| Behaviour tree (BT) | Complex NPCs, designers tuning priorities, reusable tasks | Very reactive scoring decisions; deep trees get slow if ticked every frame |
| Utility AI | Choosing among many options by need (sims, RTS, companions, survival animals) | You need strict scripted sequences |
| GOAP (goal-oriented action planning) | NPCs that plan multi-step actions (F.E.A.R.-style) | Small games: overkill |
| Steering behaviours | Movement feel: seek, arrive, flee, flock, avoid | Navigating mazes (combine with pathfinding) |
| Pathfinding (A*, navmesh) | Getting from A to B around obstacles | Thousands of agents to one goal (use flow fields) |

## 2. Perception: can it see me?

Not run — check before use.

```gdscript
# perception.gd  child of an enemy (CharacterBody2D). Checks at 8 Hz, not every frame.
extends Node2D
signal spotted(target: Node2D)
signal lost(target: Node2D)

@export var view_distance := 260.0
@export var fov_degrees := 110.0
@export var hearing_radius := 90.0       # always notices very close targets
@export var world_mask := 1              # layer bits that block sight
var target: Node2D
var can_see := false
var last_seen_position := Vector2.ZERO
var _accum := 0.0

func _physics_process(delta: float) -> void:
	_accum += delta
	if _accum < 0.125 or target == null:
		return
	_accum = 0.0
	var seen := _check(target)
	if seen:
		last_seen_position = target.global_position
	if seen != can_see:
		can_see = seen
		if seen: spotted.emit(target)
		else: lost.emit(target)

func _check(t: Node2D) -> bool:
	var to := t.global_position - global_position
	var dist := to.length()
	if dist > view_distance: return false
	if dist > hearing_radius:
		var facing := Vector2.RIGHT.rotated(global_rotation)    # enemy faces +X
		if facing.dot(to / dist) < cos(deg_to_rad(fov_degrees * 0.5)):
			return false
	var q := PhysicsRayQueryParameters2D.create(global_position, t.global_position, world_mask)
	return get_world_2d().direct_space_state.intersect_ray(q).is_empty()   # nothing in the way
```

Order matters for cost: distance (cheap) → angle (cheap) → raycast (expensive). Add a **reaction delay** (0.2–0.5 s between "spotted" and attacking) and a **suspicion meter** for stealth games so players can recover from mistakes.

## 3. Finite state machine (Godot, node-per-state)

Not run — check before use.

```gdscript
# state_machine.gd
class_name StateMachine
extends Node
@export var initial: State
var current: State

func _ready() -> void:
	for child in get_children():
		if child is State:
			child.machine = self
			child.actor = owner
	current = initial
	current.enter({})

func transition(to_name: StringName, data: Dictionary = {}) -> void:
	var next := get_node_or_null(NodePath(to_name)) as State
	if next == null or next == current: return
	current.exit()
	current = next
	current.enter(data)

func _physics_process(delta: float) -> void:
	current.physics_update(delta)
```

Not run — check before use.

```gdscript
# state.gd  (base class)
class_name State
extends Node
var machine: StateMachine
var actor: Node
func enter(_data: Dictionary) -> void: pass
func exit() -> void: pass
func physics_update(_delta: float) -> void: pass
```

Not run — check before use.

```gdscript
# chase.gd  (child of StateMachine, named "Chase")
extends State
@export var speed := 140.0
@export var attack_range := 36.0
@export var give_up_after := 3.0
var _lost_timer := 0.0

func enter(_data: Dictionary) -> void:
	_lost_timer = 0.0
	actor.play_anim("run")

func physics_update(delta: float) -> void:
	var p: Node = actor.perception
	var goal: Vector2 = p.target.global_position if p.can_see else p.last_seen_position
	if not p.can_see:
		_lost_timer += delta
		if _lost_timer > give_up_after:
			machine.transition("Search", {"at": p.last_seen_position})
			return
	var to := goal - actor.global_position
	if p.can_see and to.length() < attack_range:
		machine.transition("Attack")
		return
	actor.velocity = to.normalized() * speed
	actor.move_and_slide()
```

Typical enemy graph: `Idle → (timer) Patrol → (spotted) Alert → (0.3 s) Chase → (in range) Attack → (cooldown) Chase`; `any → (hp < 25%) Flee`; `Chase → (lost 3 s) Search → (timeout) Patrol`. Keep "any state" transitions (death, stun) in the machine itself, not in every state.

### Hierarchical FSM
A state can contain its own sub-machine: `Combat` (Strafe, Attack, Reload) vs `Calm` (Idle, Patrol). Transitions out of `Combat` (e.g. to `Flee`) apply whatever sub-state is active, which removes duplicated transitions.

## 4. Behaviour tree (minimal C# implementation)

A behaviour tree is ticked from the root; each node returns **Success**, **Failure** or **Running**.
- **Selector** (fallback, "?"): try children in order until one doesn't fail. Priorities: flee > attack > chase > patrol.
- **Sequence** ("→"): run children in order until one fails. Steps: "has target" → "in range" → "attack".
- **Decorators**: invert, repeat, cooldown, timeout.
- **Leaves**: conditions (instant true/false) and actions (may be Running for several ticks).

Not run — check before use.

```csharp
public enum Status { Success, Failure, Running }

public abstract class BTNode { public abstract Status Tick(Blackboard bb, float dt); }

public sealed class Blackboard                       // shared memory for one agent
{
    public Enemy Self; public Player Target; public Vector2 LastSeen; public float Time;
    public readonly Dictionary<string, float> Cooldowns = new();
}

public sealed class Selector : BTNode
{
    readonly BTNode[] kids; int running = -1;
    public Selector(params BTNode[] k) => kids = k;
    public override Status Tick(Blackboard bb, float dt)
    {
        for (int i = 0; i < kids.Length; i++)          // re-check higher priorities each tick
        {
            var s = kids[i].Tick(bb, dt);
            if (s != Status.Failure) { running = s == Status.Running ? i : -1; return s; }
        }
        running = -1; return Status.Failure;
    }
}

public sealed class Sequence : BTNode
{
    readonly BTNode[] kids; int index;
    public Sequence(params BTNode[] k) => kids = k;
    public override Status Tick(Blackboard bb, float dt)
    {
        while (index < kids.Length)
        {
            var s = kids[index].Tick(bb, dt);
            if (s == Status.Running) return s;
            if (s == Status.Failure) { index = 0; return s; }
            index++;
        }
        index = 0; return Status.Success;
    }
}

public sealed class Condition : BTNode
{
    readonly Func<Blackboard, bool> test;
    public Condition(Func<Blackboard, bool> t) => test = t;
    public override Status Tick(Blackboard bb, float dt) => test(bb) ? Status.Success : Status.Failure;
}

public sealed class ActionNode : BTNode
{
    readonly Func<Blackboard, float, Status> act;
    public ActionNode(Func<Blackboard, float, Status> a) => act = a;
    public override Status Tick(Blackboard bb, float dt) => act(bb, dt);
}

public sealed class Cooldown : BTNode
{
    readonly BTNode child; readonly string key; readonly float seconds;
    public Cooldown(string k, float s, BTNode c) { key = k; seconds = s; child = c; }
    public override Status Tick(Blackboard bb, float dt)
    {
        if (bb.Cooldowns.TryGetValue(key, out var until) && bb.Time < until) return Status.Failure;
        var s = child.Tick(bb, dt);
        if (s == Status.Success) bb.Cooldowns[key] = bb.Time + seconds;
        return s;
    }
}

// Building a tree for a melee grunt
public static class GruntBrain
{
    public static BTNode Build() => new Selector(
        new Sequence(new Condition(b => b.Self.HpFraction < 0.25f), new ActionNode((b, dt) => b.Self.FleeFrom(b.Target, dt))),
        new Sequence(new Condition(b => b.Self.CanSee(b.Target)),
                     new Condition(b => b.Self.DistanceTo(b.Target) < 1.5f),
                     new Cooldown("melee", 1.2f, new ActionNode((b, dt) => b.Self.MeleeAttack(b.Target)))),
        new Sequence(new Condition(b => b.Self.CanSee(b.Target)), new ActionNode((b, dt) => b.Self.MoveTo(b.Target.Position, dt))),
        new ActionNode((b, dt) => b.Self.Patrol(dt)));
}
```

(`Enemy`, `Player` and their methods stand for your own game classes.) Tick the tree at 5–10 Hz per agent, and run movement every physics frame. Ready-made options: Unreal's built-in Behavior Trees + Blackboards (and StateTree, a hybrid), Unity's Behavior package (**unverified** current name/status in Unity 6.5), Godot addons such as Beehave or LimboAI (**unverified** maintenance for 4.7).

## 5. Utility AI

Score every possible action with curves over inputs (0..1), multiply considerations, pick the best (or pick randomly among the top few for variety).

Not run — check before use.

```csharp
public sealed class UtilityAction
{
    public string Name;
    public Func<AgentState, float>[] Considerations;   // each returns 0..1
    public Action<AgentState> Execute;
    public float Score(AgentState s)
    {
        float score = 1f;
        foreach (var c in Considerations) { score *= Mathf.Clamp01(c(s)); if (score == 0) break; }
        // compensation so actions with many considerations aren't unfairly low (Dave Mark's fix)
        float mod = 1f - 1f / Considerations.Length;
        float make = (1f - score) * mod;
        return score + make * score;
    }
}

public static class Curves
{
    public static float Linear(float x) => Mathf.Clamp01(x);
    public static float Inverse(float x) => 1f - Mathf.Clamp01(x);
    public static float Quad(float x) => Mathf.Clamp01(x) * Mathf.Clamp01(x);
    public static float Logistic(float x, float k = 10f, float mid = 0.5f) => 1f / (1f + Mathf.Exp(-k * (x - mid)));
}

// A survival deer
var actions = new[]
{
    new UtilityAction { Name = "Flee",  Considerations = new Func<AgentState,float>[] {
        s => Curves.Inverse(s.DistanceToThreat / 20f), s => Curves.Logistic(s.Fear) }, Execute = s => s.Flee() },
    new UtilityAction { Name = "Eat",   Considerations = new Func<AgentState,float>[] {
        s => Curves.Quad(s.Hunger), s => s.FoodNearby ? 1f : 0f }, Execute = s => s.Eat() },
    new UtilityAction { Name = "Rest",  Considerations = new Func<AgentState,float>[] {
        s => Curves.Linear(s.Tiredness), s => Curves.Inverse(s.Fear) }, Execute = s => s.Rest() },
    new UtilityAction { Name = "Wander", Considerations = new Func<AgentState,float>[] { s => 0.15f }, Execute = s => s.Wander() },
};
// Each decision tick: var best = actions.OrderByDescending(a => a.Score(state)).First(); best.Execute(state);
// (Use a for loop instead of LINQ in hot code.) Add a small bonus to the current action to stop flip-flopping.
```

## 6. Steering behaviours

Not run — check before use.

```csharp
public static class Steering
{
    public static Vector2 Seek(Vector2 pos, Vector2 vel, Vector2 target, float maxSpeed)
        => (target - pos).normalized * maxSpeed - vel;

    public static Vector2 Flee(Vector2 pos, Vector2 vel, Vector2 threat, float maxSpeed)
        => (pos - threat).normalized * maxSpeed - vel;

    public static Vector2 Arrive(Vector2 pos, Vector2 vel, Vector2 target, float maxSpeed, float slowRadius)
    {
        Vector2 to = target - pos; float d = to.magnitude;
        if (d < 0.01f) return -vel;
        float speed = d < slowRadius ? maxSpeed * d / slowRadius : maxSpeed;   // slow down near the goal
        return to / d * speed - vel;
    }

    public static Vector2 Separation(Vector2 pos, IEnumerable<Vector2> neighbours, float radius)
    {
        Vector2 push = Vector2.zero;
        foreach (var n in neighbours)
        {
            Vector2 away = pos - n; float d = away.magnitude;
            if (d > 0.001f && d < radius) push += away / d * (1f - d / radius);
        }
        return push;
    }
}
// Per tick: accel = Seek(...)*1.0 + Separation(...)*1.5; vel = ClampMagnitude(vel + accel*dt, maxSpeed); pos += vel*dt;
```

Separation (with the spatial hash in [[Physics and Collision Basics]]) is what stops a horde from stacking into one sprite in bullet-heaven games.

## 7. A* on a grid (C#)

Not run — check before use.

```csharp
using System.Collections.Generic;

public static class GridAStar
{
    static readonly (int dx, int dy, int cost)[] Dirs =
    {
        (1,0,10), (-1,0,10), (0,1,10), (0,-1,10),         // straight = 10
        (1,1,14), (1,-1,14), (-1,1,14), (-1,-1,14)        // diagonal ≈ 14 (10·√2)
    };

    // walkable[x, y]; returns path from start to goal inclusive, or null
    public static List<(int x, int y)> FindPath(bool[,] walkable, (int x, int y) start, (int x, int y) goal)
    {
        int w = walkable.GetLength(0), h = walkable.GetLength(1);
        var open = new PriorityQueue<(int x, int y), int>();
        var cameFrom = new Dictionary<(int, int), (int, int)>();
        var g = new Dictionary<(int, int), int> { [start] = 0 };
        open.Enqueue(start, Heuristic(start, goal));
        var closed = new HashSet<(int, int)>();

        while (open.TryDequeue(out var cur, out _))
        {
            if (cur == goal) return Rebuild(cameFrom, cur);
            if (!closed.Add(cur)) continue;                       // skip stale queue entries

            foreach (var (dx, dy, cost) in Dirs)
            {
                var nb = (x: cur.x + dx, y: cur.y + dy);
                if (nb.x < 0 || nb.y < 0 || nb.x >= w || nb.y >= h || !walkable[nb.x, nb.y]) continue;
                if (dx != 0 && dy != 0 && (!walkable[cur.x + dx, cur.y] || !walkable[cur.x, cur.y + dy]))
                    continue;                                     // no corner cutting
                int tentative = g[cur] + cost;
                if (g.TryGetValue(nb, out var old) && tentative >= old) continue;
                g[nb] = tentative;
                cameFrom[nb] = cur;
                open.Enqueue(nb, tentative + Heuristic(nb, goal));
            }
        }
        return null;
    }

    static int Heuristic((int x, int y) a, (int x, int y) b)       // octile distance
    {
        int dx = System.Math.Abs(a.x - b.x), dy = System.Math.Abs(a.y - b.y);
        return 10 * (dx + dy) + (14 - 20) * System.Math.Min(dx, dy);
    }

    static List<(int, int)> Rebuild(Dictionary<(int, int), (int, int)> from, (int, int) cur)
    {
        var path = new List<(int, int)> { cur };
        while (from.TryGetValue(cur, out var prev)) { cur = prev; path.Add(cur); }
        path.Reverse();
        return path;
    }
}
```

`PriorityQueue<TElement, TPriority>` needs .NET 6+ (Unity 6 supports it via its .NET Standard 2.1 profile only if available, **unverified**; otherwise use a binary heap). The heuristic must never overestimate, or paths stop being shortest. For weighted terrain (mud costs 3×), multiply `cost` by the tile's weight.

## 8. Engine navigation

### Godot: AStarGrid2D for tile games

Not run — check before use.

```gdscript
# grid_nav.gd  builds an AStarGrid2D from a TileMapLayer
extends Node
@export var tiles: TileMapLayer
var astar := AStarGrid2D.new()

func _ready() -> void:
	var rect := tiles.get_used_rect()
	astar.region = rect
	astar.cell_size = Vector2(tiles.tile_set.tile_size)
	astar.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	astar.update()
	for cell in tiles.get_used_cells():
		var data := tiles.get_cell_tile_data(cell)
		if data and data.get_custom_data("solid"):          # add a "solid" custom data layer in the TileSet
			astar.set_point_solid(cell, true)

func path_world(from_world: Vector2, to_world: Vector2) -> PackedVector2Array:
	var a := tiles.local_to_map(tiles.to_local(from_world))
	var b := tiles.local_to_map(tiles.to_local(to_world))
	var cells := astar.get_id_path(a, b)
	var out := PackedVector2Array()
	for c in cells:
		out.append(tiles.to_global(tiles.map_to_local(c)))
	return out
```

### Godot: NavigationAgent for free movement

Not run — check before use.

```gdscript
# enemy_nav.gd  CharacterBody2D with a NavigationAgent2D child; level has a NavigationRegion2D (baked)
extends CharacterBody2D
@export var speed := 120.0
@onready var agent: NavigationAgent2D = $NavigationAgent2D
var target: Node2D
var _repath := 0.0

func _ready() -> void:
	agent.path_desired_distance = 4.0
	agent.target_desired_distance = 12.0
	agent.avoidance_enabled = true                        # RVO avoidance between agents
	agent.velocity_computed.connect(func(v): velocity = v; move_and_slide())

func _physics_process(delta: float) -> void:
	_repath -= delta
	if target and _repath <= 0.0:
		agent.target_position = target.global_position    # re-path 4×/s, not every frame
		_repath = 0.25
	if agent.is_navigation_finished():
		return
	var next := agent.get_next_path_position()
	agent.velocity = (next - global_position).normalized() * speed   # avoidance adjusts it
```

The level needs a `NavigationRegion2D` with a baked navigation polygon (or TileSet navigation layers). Wait one physics frame after the scene loads before the first path query (the navigation map syncs on the physics tick).

### Unity: AI Navigation package

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.AI;

[RequireComponent(typeof(NavMeshAgent))]
public class NavChaser : MonoBehaviour
{
    [SerializeField] Transform target;
    NavMeshAgent agent; float repath;

    void Awake() => agent = GetComponent<NavMeshAgent>();

    void Update()
    {
        if ((repath -= Time.deltaTime) > 0 || target == null) return;
        repath = 0.25f;
        agent.SetDestination(target.position);
    }
}
// Add a NavMeshSurface component to the level and Bake. Off-mesh links for jumps; NavMeshObstacle (carve) for moving blockers.
```

Unreal: NavMesh Bounds Volume + `AIController::MoveToActor`, with Behavior Trees/StateTree driving decisions.

## 9. Making AI fun and fair

- **Telegraph** attacks (wind-up animation 0.3–0.8 s, flash, sound) so players can react.
- **Attack tokens**: only N enemies may attack at once; others circle or wait (classic in brawlers). A simple shared counter works.
- **Reaction delays** and **imperfect aim** (aim at where the player was 0.2 s ago, add spread that shrinks while the player stands still).
- **Leash range**: enemies return home if dragged too far; prevents trains of every enemy in the level.
- **Show state**: "?" when suspicious, "!" when spotted. Players forgive AI they understand.
- **Difficulty** through parameters (reaction time, damage, token count), not by cheating visibly.

## 10. Performance

- Tick decisions at 5–10 Hz with a random offset per agent so they don't all think on the same frame.
- Cache perception results on the blackboard; reuse for several decisions.
- Pathfind on a timer, and only when the target moved more than a threshold.
- Hundreds of agents with one goal (tower defence, horde): compute a **flow field** once (BFS/Dijkstra from the goal over the grid) and let every agent follow the arrow under it.
- Off-screen or far agents: lower tick rate or simplified simulation (LOD for AI).
- Time slicing and worker threads: [[Performance and Profiling in Engines]].

## 11. Debugging AI

- Draw it: sight cones, last-seen markers, current path, current state name above the head (`Label` / `Debug.DrawLine` / Gizmos).
- Log state transitions with timestamps for one selected agent.
- Pause and step physics frames; Godot's remote tree shows live variables.

Not run — check before use.

```gdscript
# debug draw for an enemy (toggle with a global flag)
func _draw() -> void:
	if not Debug.ai_draw: return
	var half := deg_to_rad(perception.fov_degrees * 0.5)
	draw_line(Vector2.ZERO, Vector2.RIGHT.rotated(-half) * perception.view_distance, Color.YELLOW)
	draw_line(Vector2.ZERO, Vector2.RIGHT.rotated(half) * perception.view_distance, Color.YELLOW)
	draw_string(ThemeDB.fallback_font, Vector2(-20, -40), String(state_machine.current.name))

func _process(_d: float) -> void:
	queue_redraw()
```

(`Debug` stands for your own debug autoload with an `ai_draw` flag.)

## 12. Engine AI tooling as of 2026-11

| Engine | Decision tools | Navigation | Notes |
|---|---|---|---|
| Godot 4.6/4.7 | None built in beyond scripts; add-ons LimboAI (BT + HSM, C++ module/GDExtension) and Beehave (GDScript BT) | `NavigationServer2D/3D`, `NavigationRegion2D/3D`, `NavigationAgent2D/3D` (with RVO avoidance), `NavigationObstacle2D/3D`, `AStarGrid2D`, `AStar2D/3D` | Navigation maps sync on the physics tick; first query after load needs one frame |
| Unity 6.3–6.5 | Behavior package (`com.unity.behavior`, graph-based behaviour trees edited in a node editor; **unverified** current version) | AI Navigation package (`NavMeshSurface`, `NavMeshAgent`, `NavMeshObstacle`, `NavMeshLink`) | NavMesh is baked per surface component, not the old Navigation window |
| Unreal 5.7/5.8 | Behavior Trees + Blackboard, **StateTree** (general-purpose hierarchical state machine with selectors), Smart Objects, EQS (Environment Query System), Mass AI for crowds | Recast NavMesh, `UNavigationSystemV1`, nav modifiers, nav links | StateTree is Epic's recommended direction for new logic in recent versions (**unverified** wording) |

Rule for an AI assistant: write the first version of any enemy as a plain FSM in script. Only add a BT/utility library when the FSM has more than about 8 states or designers need to edit behaviour without code.

## Worked example

**Goal:** two AI upgrades for Orb Rush ([[Build a Small Game Start to Finish in Godot]]) that matter once 30+ enemies are on screen: (1) an **AI director with attack tokens**, so only a few enemies hunt the player at full speed while the rest circle at a distance; (2) a new **"herder" enemy driven by utility scoring** that chooses between chasing, cutting off the player's path to the nearest orb, and orbiting. Both make the game feel smarter while actually being fairer.

### 1. Attack tokens (director autoload)

Not run — check before use.

```gdscript
# scripts/autoload/director.gd  -> "Director"
extends Node
@export var base_tokens := 3
var _holders: Array[Node] = []

func max_tokens() -> int:
	# more hunters as the run goes on: 3 at the start, up to 8 after 2 minutes
	return base_tokens + mini(int(Game.survived / 24.0), 5)

func request(agent: Node) -> bool:
	_holders = _holders.filter(func(n): return is_instance_valid(n))   # drop freed enemies
	if agent in _holders: return true
	if _holders.size() < max_tokens():
		_holders.append(agent)
		return true
	return false

func release(agent: Node) -> void:
	_holders.erase(agent)

func reset() -> void:
	_holders.clear()
```

Call `Director.reset()` from `Game.start_run()`. In `enemy.gd`, ask for a token every 0.5 s (not every frame) and behave differently without one:

Not run — check before use.

```gdscript
# additions to enemy.gd (chaser)
var _has_token := false
var _think := randf() * 0.5          # random offset so enemies don't all think on one frame
@export var orbit_radius := 260.0

func _physics_process(delta: float) -> void:
	if target == null or Game.state != Game.State.PLAYING: return
	_think -= delta
	if _think <= 0.0:
		_think = 0.5
		_has_token = Director.request(self)
	var desired: Vector2
	if _has_token:
		desired = global_position.direction_to(target.global_position)
	else:
		# circle the player at a distance: tangent plus a pull toward the orbit ring
		var to := global_position - target.global_position
		var tangent := to.orthogonal().normalized()
		var radial := -to.normalized() * clampf((to.length() - orbit_radius) / 100.0, -1.0, 1.0)
		desired = (tangent + radial).normalized()
	_dir = Vector2.from_angle(rotate_toward(_dir.angle(), desired.angle(), turn_rate * delta))
	velocity = _dir * speed * (1.0 if _has_token else 0.7)
	move_and_slide()
	$Visual.rotation = _dir.angle()
	$Visual.modulate = Color.WHITE if _has_token else Color(1, 1, 1, 0.75)   # readable: hunters are brighter

func _exit_tree() -> void:
	Director.release(self)
```

Result: the arena still fills up, but only 3–8 enemies are actually closing in, the rest form a moving ring the player must thread through. That ring is also a natural difficulty knob.

### 2. The "herder": utility AI with three actions

Each action is scored 0..1 from a few considerations; the highest wins, with a small bonus for the current action (**hysteresis**) so it doesn't flicker between two close scores.

Not run — check before use.

```gdscript
# scripts/herder.gd  (CharacterBody2D, group "enemies", layer 3 mask 1, colour #FFB86B)
extends CharacterBody2D
enum Act { CHASE, CUT_OFF, ORBIT }
@export var speed := 150.0
@export var turn_rate := 3.5
var target: CharacterBody2D
var _act := Act.ORBIT
var _dir := Vector2.RIGHT
var _think := 0.0
var _aim := Vector2.ZERO

func _ready() -> void:
	add_to_group("enemies")
	target = get_tree().get_first_node_in_group("player") as CharacterBody2D

func _physics_process(delta: float) -> void:
	if target == null or Game.state != Game.State.PLAYING: return
	_think -= delta
	if _think <= 0.0:
		_think = 0.25                         # decide at 4 Hz; steer every tick
		_decide()
	var desired := global_position.direction_to(_aim)
	_dir = Vector2.from_angle(rotate_toward(_dir.angle(), desired.angle(), turn_rate * delta))
	velocity = _dir * speed
	move_and_slide()

func _decide() -> void:
	var dist := global_position.distance_to(target.global_position)
	var orb := _nearest_orb()
	var scores := {
		Act.CHASE: _curve_close(dist, 120.0, 500.0) * (1.0 if Director.request(self) else 0.3),
		Act.CUT_OFF: 0.0,
		Act.ORBIT: 0.35,                      # fallback: always a little attractive
	}
	if orb:
		# good when the player is heading toward an orb and the herder is closer to that orb
		var heading := target.velocity.normalized().dot(target.global_position.direction_to(orb.global_position))
		var i_am_closer := global_position.distance_to(orb.global_position) < target.global_position.distance_to(orb.global_position)
		scores[Act.CUT_OFF] = clampf(heading, 0.0, 1.0) * (0.9 if i_am_closer else 0.3)
	scores[_act] += 0.1                       # hysteresis
	var best := _act
	for a in scores:
		if scores[a] > scores[best]: best = a
	_act = best
	match _act:
		Act.CHASE: _aim = target.global_position
		Act.CUT_OFF: _aim = orb.global_position.lerp(target.global_position, 0.35)   # stand between player and orb
		Act.ORBIT: _aim = target.global_position + (global_position - target.global_position).normalized().rotated(0.6) * 240.0

func _curve_close(d: float, near: float, far: float) -> float:
	return clampf(1.0 - (d - near) / (far - near), 0.0, 1.0)   # 1 when close, 0 when far

func _nearest_orb() -> Node2D:
	var best: Node2D = null
	var bd := INF
	for o in get_tree().get_nodes_in_group("orbs"):
		var d := global_position.distance_squared_to(o.global_position)
		if d < bd: bd = d; best = o
	return best

func _exit_tree() -> void:
	Director.release(self)
```

Add the herder to the spawner after 45 s with a 20% chance per spawn. It is the enemy players will talk about ("the orange one camps my orbs"), because its intent is readable: you can see it move to the orb before you do.

**Debug it:** draw `_aim` and the current action name above each enemy with `_draw()` behind a debug flag (section 11). If herders flicker between CUT_OFF and CHASE, raise the hysteresis bonus to 0.15 or lower the decision rate.

**Check it works:** with 40 enemies alive, count bright (token-holding) enemies: never more than `max_tokens()`. Run toward an orb with a herder nearby: it should move to sit between you and the orb within half a second.


## What great looks like (enemy AI acceptance checklist)

- [ ] **Readable intent**: every attack has a telegraph (animation, sound, flash or ground marker) the player can learn; players can say *why* they got hit.
- [ ] **Fair reaction times**: enemies don't react faster than the numbers below; first shots after spotting the player are aimed imperfectly.
- [ ] **Pressure is managed**: attack tokens or a director limit how many enemies attack at once.
- [ ] **No pathing embarrassments**: in a 10-minute test, no enemy gets stuck on corners, jitters between two states, or walks into walls; stuck detection teleports or re-plans.
- [ ] **Distinct archetypes**: each enemy type has one clear role (rusher, ranged, tank, support) recognisable by silhouette and behaviour within seconds.
- [ ] **Scales with count**: AI cost per agent measured; thinking is time-sliced (5–10 Hz decisions) and movement runs every physics tick.
- [ ] **Debug view exists**: a toggle that draws state names, perception cones, paths and targets over every agent.

## Fairness numbers (rules of thumb)

| Behaviour | Starting value | Notes |
|---|---|---|
| Reaction time after spotting the player | 0.2–0.4 s (easy: 0.5–0.8 s) | Human reaction is ~0.2–0.25 s; faster feels like cheating |
| Attack telegraph (melee) | 0.3–0.6 s wind-up | Longer for big hits; shorter only for weak, frequent attacks |
| Attack telegraph (ranged/area) | 0.5–1.0 s | Ground markers for area attacks |
| First-shot aim error | 2–6° spread, tightening over 1–2 s of tracking | Players need a window to get to cover |
| Simultaneous attackers on the player | 1–2 melee, 2–3 ranged | Attack tokens (section 9 worked example) |
| Lose-track time after breaking line of sight | 2–5 s then search last known position | Search 5–10 s before returning to patrol |
| Hearing radius for footsteps / gunfire | ~10 m / ~40 m (3D) | Tune per level size |
| Off-screen attacks | Avoid; or warn with an indicator | Off-screen damage feels unfair |

## Enemy archetypes (design template)

| Archetype | Job in an encounter | Behaviour | Counterplay |
|---|---|---|---|
| Rusher | Forces movement | Closes distance fast, short telegraphed lunge | Sidestep, kite |
| Ranged | Punishes standing still | Keeps distance band (6–12 m), strafes | Close the gap, use cover |
| Tank | Blocks space | Slow, high HP, area attack | Out-manoeuvre, focus later |
| Support | Changes priorities | Heals/buffs others from behind | Prioritise it |
| Swarm | Tests area damage | Weak individually, many | Area attacks, chokepoints |

Encounters combine 2–3 archetypes so players make priority decisions. Introduce each archetype alone first ([[Tilemaps and Level Design Workflow]] teach → test → twist).

## Complete Unity 6 enemy: perception + states + NavMesh

Uses the AI Navigation package (`NavMeshSurface` baked in the scene). States: Patrol → Chase → Attack → Search.

Not run — check before use (Unity 6.3+, AI Navigation package).

```csharp
using UnityEngine;
using UnityEngine.AI;

[RequireComponent(typeof(NavMeshAgent))]
public class EnemyBrain : MonoBehaviour
{
    enum State { Patrol, Chase, Attack, Search }

    [SerializeField] Transform[] patrolPoints;
    [SerializeField] float viewDistance = 15f, viewAngle = 110f, attackRange = 2f;
    [SerializeField] float reactionTime = 0.3f, attackWindup = 0.45f, attackCooldown = 1.2f;
    [SerializeField] float loseTrackTime = 3f, searchTime = 6f, thinkInterval = 0.15f;
    [SerializeField] LayerMask sightBlockers;

    NavMeshAgent agent; Transform player;
    State state = State.Patrol;
    int patrolIndex; float seenFor, unseenFor, stateTime, thinkTimer, nextAttackTime;
    Vector3 lastKnownPos;

    void Awake()
    {
        agent = GetComponent<NavMeshAgent>();
        player = GameObject.FindWithTag("Player").transform;    // cache once; or inject
        thinkTimer = Random.Range(0f, thinkInterval);           // stagger agents across frames
    }

    void Update()
    {
        stateTime += Time.deltaTime;
        thinkTimer -= Time.deltaTime;
        if (thinkTimer > 0f) return;                            // decisions at ~6–7 Hz
        float dt = thinkInterval - thinkTimer;
        thinkTimer = thinkInterval;

        bool sees = CanSeePlayer();
        if (sees) { seenFor += dt; unseenFor = 0f; lastKnownPos = player.position; }
        else { seenFor = 0f; unseenFor += dt; }

        switch (state)
        {
            case State.Patrol:
                if (seenFor >= reactionTime) Enter(State.Chase);
                else if (!agent.pathPending && agent.remainingDistance < 0.5f && patrolPoints.Length > 0)
                {
                    patrolIndex = (patrolIndex + 1) % patrolPoints.Length;
                    agent.SetDestination(patrolPoints[patrolIndex].position);
                }
                break;
            case State.Chase:
                agent.SetDestination(lastKnownPos);
                if (sees && Vector3.Distance(transform.position, player.position) <= attackRange
                    && Time.time >= nextAttackTime && AttackTokens.TryTake(this)) Enter(State.Attack);
                else if (unseenFor >= loseTrackTime) Enter(State.Search);
                break;
            case State.Attack:
                agent.isStopped = true;
                transform.rotation = Quaternion.Slerp(transform.rotation,
                    Quaternion.LookRotation(Flat(player.position - transform.position)), 0.5f);
                if (stateTime >= attackWindup)
                {
                    if (Vector3.Distance(transform.position, player.position) <= attackRange + 0.3f)
                        player.GetComponent<Health>()?.Damage(10);   // telegraph played on Enter
                    nextAttackTime = Time.time + attackCooldown;
                    AttackTokens.Release(this);
                    Enter(State.Chase);
                }
                break;
            case State.Search:
                if (seenFor >= reactionTime * 0.5f) Enter(State.Chase);         // re-acquire faster
                else if (stateTime >= searchTime) Enter(State.Patrol);
                else if (!agent.pathPending && agent.remainingDistance < 0.5f)
                    agent.SetDestination(lastKnownPos + Random.insideUnitSphere.WithY(0) * 4f);
                break;
        }
    }

    void Enter(State next)
    {
        if (state == State.Attack && next != State.Attack) AttackTokens.Release(this);
        state = next; stateTime = 0f;
        agent.isStopped = next == State.Attack;
        if (next == State.Attack) SendMessage("PlayTelegraph", SendMessageOptions.DontRequireReceiver);
        if (next == State.Search) agent.SetDestination(lastKnownPos);
    }

    bool CanSeePlayer()
    {
        Vector3 eye = transform.position + Vector3.up * 1.6f, target = player.position + Vector3.up * 1.2f;
        Vector3 to = target - eye;
        if (to.sqrMagnitude > viewDistance * viewDistance) return false;
        if (Vector3.Angle(transform.forward, Flat(to)) > viewAngle * 0.5f) return false;
        return !Physics.Raycast(eye, to.normalized, to.magnitude, sightBlockers);
    }

    static Vector3 Flat(Vector3 v) { v.y = 0; return v.sqrMagnitude > 0.0001f ? v : Vector3.forward; }
    void OnDisable() => AttackTokens.Release(this);
}

public static class VecExt { public static Vector3 WithY(this Vector3 v, float y) { v.y = y; return v; } }

public static class AttackTokens
{
    const int Max = 2;
    static readonly System.Collections.Generic.HashSet<EnemyBrain> holders = new();
    public static bool TryTake(EnemyBrain e) => holders.Contains(e) || (holders.Count < Max && holders.Add(e));
    public static void Release(EnemyBrain e) => holders.Remove(e);
    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)] static void Reset() => holders.Clear();
}
```

`Health` is the component from [[Unity 6 Crash Course]] section 6. Movement stays on the NavMeshAgent every frame; only decisions are throttled.

## Second worked example: a Roblox NPC with PathfindingService

**Goal:** a Roblox zombie that follows the nearest player around obstacles, re-plans when blocked, and stays cheap with 30 NPCs on a server. Roblox NPC AI runs on the **server** (players can't tamper with it); `PathfindingService` computes waypoints; `Humanoid:MoveTo` walks them. Performance context: [[Performance, Streaming and Mobile]].

Not run — check before use (Luau, `--!strict`, server Script inside the NPC model).

```lua
--!strict
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")

local npc = script.Parent :: Model
local humanoid = npc:WaitForChild("Humanoid") :: Humanoid
local root = npc:WaitForChild("HumanoidRootPart") :: BasePart
root:SetNetworkOwner(nil)                         -- server simulates the NPC (no client ownership)

local AGGRO_RANGE, ATTACK_RANGE, REPATH_EVERY = 80, 4, 0.5
local path = PathfindingService:CreatePath({ AgentRadius = 2, AgentHeight = 5, AgentCanJump = true })

local function nearestPlayer(): (BasePart?, number)
	local best: BasePart?, bestDist = nil, AGGRO_RANGE
	for _, p in Players:GetPlayers() do
		local hrp = p.Character and p.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		local hum = p.Character and p.Character:FindFirstChildOfClass("Humanoid")
		if hrp and hum and hum.Health > 0 then
			local d = (hrp.Position - root.Position).Magnitude
			if d < bestDist then best, bestDist = hrp, d end
		end
	end
	return best, bestDist
end

while humanoid.Health > 0 do
	local target, dist = nearestPlayer()
	if not target then
		humanoid:MoveTo(root.Position)            -- idle
	elseif dist <= ATTACK_RANGE then
		-- attack with a telegraph: play wind-up animation, wait, then re-check range on the server
		task.wait(0.4)
		if target.Parent and (target.Position - root.Position).Magnitude <= ATTACK_RANGE + 1 then
			local hum = target.Parent:FindFirstChildOfClass("Humanoid")
			if hum then hum:TakeDamage(15) end
		end
		task.wait(0.8)                            -- cooldown
	elseif dist < 20 then
		humanoid:MoveTo(target.Position)          -- close: direct chase, no path needed
	else
		local ok = pcall(function() path:ComputeAsync(root.Position, target.Position) end)
		if ok and path.Status == Enum.PathStatus.Success then
			local waypoints = path:GetWaypoints()
			-- walk only the first few waypoints, then re-plan (target keeps moving)
			for i = 2, math.min(#waypoints, 4) do
				local wp = waypoints[i]
				if wp.Action == Enum.PathWaypointAction.Jump then humanoid.Jump = true end
				humanoid:MoveTo(wp.Position)
				humanoid.MoveToFinished:Wait()
			end
		else
			humanoid:MoveTo(target.Position)      -- fallback: straight line
		end
	end
	task.wait(REPATH_EVERY + math.random() * 0.2) -- jitter so 30 NPCs don't re-plan on the same frame
end
```

**Edge cases:** `MoveToFinished:Wait()` can stall for 8 s if the NPC gets stuck (Roblox times out `MoveTo` after about 8 s, **unverified** exact value), so a production version races it against a short timeout and re-plans; `ComputeAsync` can error, hence `pcall`; for 50+ NPCs, run all NPC logic from one server script that loops over them, instead of one script per NPC. **Check it works:** place obstacles and a ramp between spawn and players; the zombie goes around/over them; with 30 zombies, the server's script activity stays low in the Developer Console.

## Common AI mistakes with game AI

| Mistake | Fix |
|---|---|
| Enemies with perfect instant aim | Reaction time, aim error that tightens, telegraphs |
| Every enemy attacks at once | Attack tokens / director |
| Behaviour trees for a two-state enemy | FSM; BT/utility only when behaviour grows |
| Pathfinding every frame for every agent | Re-plan at 2–5 Hz, staggered; steer between waypoints every frame |
| State flicker at boundaries (chase/attack at exactly range) | Hysteresis: enter at 2.0 m, leave at 2.5 m |
| AI reads player input or position through walls | Perception with line of sight and memory (last known position) |
| Roblox NPCs simulated by a nearby client | `SetNetworkOwner(nil)` and server logic |
| Uses the old Unity Navigation window | AI Navigation package (`NavMeshSurface`) |
| No debug drawing | State labels, cones and paths toggled by a key |

## Pitfalls
- Perception raycasts every frame for every enemy.
- Re-pathing every frame (spikes and jittery movement).
- Booleans instead of states (`is_chasing`, `is_attacking`, `is_fleeing` all true at once).
- Behaviour trees rebuilt or allocated every tick (GC); build once per agent.
- Perfect aim and instant reactions (feels unfair, not smart).
- All enemies attacking at once with no tokens.
- Forgetting that navigation maps need a frame to sync after load (Godot) or a bake (Unity).

## Quick reference

| Need | Tool |
|---|---|
| Simple enemy | FSM (enum or node-per-state) |
| Complex priorities | Behaviour tree |
| Needs-driven choice | Utility AI |
| Tile path | A* / `AStarGrid2D` |
| Free 2D/3D path | `NavigationAgent2D/3D`, Unity `NavMeshAgent`, Unreal NavMesh |
| Crowds to one goal | Flow field |
| Stop stacking | Separation steering |
| Line of sight | Distance → dot product → raycast |

## FAQ

**FSM, behaviour tree or utility AI for my first game?** FSM. Move to a behaviour tree when priorities get complicated, or utility AI when an agent must pick the best of several options by context (section 1).

**How often should enemies think?** Decisions at 4–10 Hz with a random offset per agent; movement and steering every physics tick. That alone removes most AI CPU spikes.

**Should I write A* myself?** Only for tile or turn-based games where you need custom costs. Otherwise use `AStarGrid2D`/`NavigationAgent2D` in Godot or NavMesh in Unity and Unreal (section 8).

**Is `PriorityQueue<TElement, TPriority>` available in Unity?** It is a .NET 6 type and Unity 6 uses a .NET Standard 2.1 / .NET Framework profile, so assume it is not available and use a small binary heap (**unverified** for future CoreCLR-based Unity versions).

**How do I make AI feel fair?** Telegraph attacks, cap attackers with tokens, add reaction delays and imperfect aim, and show state with "?" and "!" (section 9 and the worked example).

**Where should AI run in multiplayer?** On the server or host only; clients receive positions and states ([[Multiplayer Netcode]]).

**How do hundreds of enemies path to the player cheaply?** A flow field: one BFS/Dijkstra from the player's cell per update, then every enemy follows the arrow in its cell ([[Algorithms for Games - Movement, Space and AI]]).

**Can I use an LLM for NPC behaviour?** For dialogue flavour, maybe; for moment-to-moment combat decisions, no: latency, cost and unpredictability make classic AI the right tool ([[Dialogue and Narrative Tools]]).

**How fast should enemies react?** 0.2–0.4 s on normal difficulty, slower on easy. Instant reactions feel like cheating even when technically fair.

**How many enemies should attack at once?** One or two melee attackers and two or three ranged at most for a single player; the others circle, reposition or wait for a token.

**Should Roblox NPC logic run on the client?** No; run it on the server and set network ownership to the server, so exploiters can't move or kill NPCs from their client.

## Unverified / changes fast
- Unity Behavior package naming/status in 6.5; Godot BT addons (Beehave, LimboAI) support for 4.7.
- `PriorityQueue` availability in Unity's .NET profile.

- Roblox `MoveTo` timeout value and PathfindingService agent parameter names (check the Creator Hub).
- Reaction and telegraph timings are design rules of thumb.

## Real-world references
- [[Algorithms for Games - Movement, Space and AI]] — steering, BFS/flood fill, A* and heuristics, jump point search, flow fields and navmesh concepts with code.
- [[Reference Repos - Godot, Unity and Indie Games]] — GDQuest Steering AI Framework (Godot) and OpenTTD's pathfinding for a large real codebase.
- [[Architecture Case Studies - Games and Roblox]] — server-side AI and authority patterns in shipped multiplayer games.
- [[Reading List - Books for App and Game Developers]] — "Game Programming Patterns" (state, update method) and "Game Engine Architecture" for where AI sits in the frame.
- Red Blob Games, "Introduction to the A* Algorithm" — https://www.redblobgames.com/pathfinding/a-star/introduction.html
- Craig Reynolds, steering behaviours — https://www.red3d.com/cwr/steer/
- Game Programming Patterns, "State" — https://gameprogrammingpatterns.com/state.html
- Godot navigation docs — https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_introduction_2d.html

- Roblox Creator Hub, Character pathfinding — https://create.roblox.com/docs/characters/pathfinding

## Sources
- https://gameprogrammingpatterns.com/state.html (state pattern)
- https://docs.godotengine.org/en/stable/classes/class_astargrid2d.html and https://docs.godotengine.org/en/stable/tutorials/navigation/navigation_introduction_2d.html (Godot navigation; from docs structure, **unverified** page text as of 2026-11)
- Dave Mark, *Behavioral Mathematics for Game AI* and GDC talks on utility AI (compensation factor; from memory, **unverified**)
- Craig Reynolds, "Steering Behaviors For Autonomous Characters" (1999) (from memory)
- (No pages were fetched for this note because the session's search budget was used up; code is from engine knowledge.)

- Unity AI Navigation package manual (`NavMeshAgent`, `NavMeshSurface`) — https://docs.unity3d.com/Packages/com.unity.ai.navigation@latest (not re-fetched 2026-12-01)

## Related
- [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]]
- [[Game Programming Patterns]] · [[State Machines for Apps and Games]] · [[Physics and Collision Basics]]
- [[Procedural Generation Recipes]] · [[Performance and Profiling in Engines]]
- [[Build a Small Game Start to Finish in Godot]] · [[Game Engines & Gamedev MOC]]
