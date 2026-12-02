---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, physics]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Physics and collision for game developers: body types across Godot, Unity and Unreal, kinematic movement, layers and masks, hitboxes and hurtboxes, raycasts, platforms, a complete state-machine platformer controller in GDScript (coyote, buffer, variable jump, apex hang, corner correction, wall slide), knockback and i-frame numbers, common bugs, broad/narrow phase, Jolt/PhysX/Chaos, Roblox network ownership and server checks, a quality bar and common AI mistakes."
use-when: ["choosing between kinematic, rigid and trigger bodies", "writing a platformer or top-down character controller", "setting up collision layers, hitboxes and hurtboxes", "fixing tunnelling, jitter or sticky walls", "speeding up neighbour queries for many entities"]
stack: [godot, unity, unreal, gdscript, csharp]
level: intermediate
verified: 2026-11-27
---

# Physics and Collision Basics

How engine physics works, which body type to use, collision layers, raycasts, character controllers and the classic bugs (tunnelling, jitter, sticky walls). Maths background: [[Game Maths Essentials]]. Timing background: fixed timestep in [[Game Programming Patterns]].

> [!summary] TL;DR
> - **Kinematic bodies for player characters** (`CharacterBody2D/3D`, Unity kinematic Rigidbody or `CharacterController`), **rigid bodies for props**, **areas/triggers for zones and hitboxes**.
> - Set up **collision layers and masks on day one** (Player, Enemy, World, PlayerHitbox, EnemyHitbox, Pickup).
> - Move with **acceleration and friction**, not instant velocity, and add **coyote time + jump buffering** for platformers.
> - Tunnelling → continuous collision or raycast sweeps; jitter → move in the fixed step + interpolation + camera after physics.
> - Godot 4.6 made **Jolt the default 3D physics** for new projects; Unity uses PhysX (3D) and Box2D (2D); Unreal uses Chaos.

## Use this note when
- You are writing movement or collision code for a character, projectile or pickup.
- Something passes through walls, jitters, sticks to walls or triggers twice.
- You need hitbox/hurtbox damage or one-way platforms.
- Read instead: [[Game Maths Essentials]] for vectors and intersection maths; [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] for navigation; [[Multiplayer Netcode]] for predicted movement.

## 1. Body types across engines

| Role | Godot 4 | Unity | Unreal | Roblox |
|---|---|---|---|---|
| Never moves (walls, floors) | `StaticBody2D/3D` | Collider, no Rigidbody | Static mesh, Static mobility | Anchored Part |
| Moved by code, collides | `CharacterBody2D/3D` | Kinematic Rigidbody or `CharacterController` | Character + CharacterMovementComponent | Humanoid / anchored + CFrame |
| Moved by animation/code, pushes others | `AnimatableBody2D/3D` | Kinematic Rigidbody moved with `MovePosition` | Movable static mesh / interp | Anchored part tweened |
| Simulated (falls, bounces) | `RigidBody2D/3D` | Dynamic Rigidbody | Simulate Physics on | Unanchored Part |
| Trigger zone, no collision response | `Area2D/3D` | Collider with *Is Trigger* | Overlap events / trigger volume | `Touched` / `GetPartsInPart` |

**Rule:** player characters are almost always *kinematic* (code-driven), not rigid bodies. Rigid-body players feel floaty and are hard to tune. Use rigid bodies for crates, ragdolls, debris. Exceptions: physics-driven games (Gang Beasts-style, rolling balls, vehicles) where wobble is the point.

## 2. Kinematic character movement

Godot's `move_and_slide()` moves along `velocity`, slides along surfaces, and updates `velocity` after collisions. `move_and_collide()` stops at the first hit and returns collision info so you can write your own response (bounce, stick).

Not run — check before use.

```gdscript
# Bouncing projectile with move_and_collide
extends CharacterBody2D
var vel := Vector2(400, -200)

func _physics_process(delta: float) -> void:
	var hit := move_and_collide(vel * delta)
	if hit:
		vel = vel.bounce(hit.get_normal()) * 0.8   # lose 20% energy
```

Unity equivalent using a kinematic `Rigidbody2D` and `Cast`:

Not run — check before use.

```csharp
void FixedUpdate()
{
    Vector2 delta = velocity * Time.fixedDeltaTime;
    int hits = rb.Cast(delta.normalized, filter, results, delta.magnitude + skin);
    if (hits > 0)
    {
        var h = results[0];
        rb.MovePosition(rb.position + delta.normalized * (h.distance - skin));
        velocity = Vector2.Reflect(velocity, h.normal) * 0.8f;
    }
    else rb.MovePosition(rb.position + delta);
}
```

### Acceleration, friction and a top-down controller

Instant velocity feels robotic; acceleration curves are where "feel" lives. Separate ground and air values.

Not run — check before use.

```gdscript
# top_down.gd  CharacterBody2D, Motion Mode = Floating (Godot property motion_mode)
extends CharacterBody2D
@export var max_speed := 180.0
@export var accel := 1400.0          # px/s^2 toward input
@export var friction := 1800.0       # px/s^2 when no input
@export var knockback_decay := 900.0
var knockback := Vector2.ZERO

func _physics_process(delta: float) -> void:
	var input := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	if input != Vector2.ZERO:
		velocity = velocity.move_toward(input * max_speed, accel * delta)
	else:
		velocity = velocity.move_toward(Vector2.ZERO, friction * delta)
	knockback = knockback.move_toward(Vector2.ZERO, knockback_decay * delta)
	var saved := velocity
	velocity += knockback
	move_and_slide()
	velocity = saved                  # knockback doesn't permanently change walk speed

func hit(from: Vector2, force: float) -> void:
	knockback = (global_position - from).normalized() * force
```

### 3D character (Godot) with slopes and camera-relative input

Not run — check before use.

```gdscript
# player_3d.gd  CharacterBody3D with a child "CamPivot/SpringArm3D/Camera3D"
extends CharacterBody3D
@export var speed := 6.0
@export var jump := 5.5
@export var accel := 12.0
@onready var pivot: Node3D = $CamPivot

func _ready() -> void:
	floor_max_angle = deg_to_rad(46)   # walkable slope limit
	floor_snap_length = 0.3            # stick to ramps going down

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity += get_gravity() * delta
	elif Input.is_action_just_pressed("jump"):
		velocity.y = jump
	var in2 := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var basis := pivot.global_transform.basis
	var dir := (basis.x * in2.x + basis.z * in2.y)
	dir.y = 0
	dir = dir.normalized()
	var target := dir * speed
	var k := 1.0 - exp(-accel * delta)
	velocity.x = lerpf(velocity.x, target.x, k)
	velocity.z = lerpf(velocity.z, target.z, k)
	move_and_slide()
```

Unity 3D: `CharacterController.Move(velocity * Time.deltaTime)` handles slopes (`slopeLimit`) and steps (`stepOffset`) but ignores physics forces; apply gravity yourself and check `isGrounded`. Unreal's CharacterMovementComponent has walkable floor angle, step height, air control and network prediction built in.

## 3. Collision layers and masks

- **Layer** = "what I am". **Mask** = "what I look for / collide with".
- Set up early: `Player`, `Enemy`, `World`, `PlayerProjectile`, `EnemyProjectile`, `Pickup`, `Trigger`.
- Player bullets: layer `PlayerProjectile`, mask `World + Enemy`. They will ignore the player and each other for free, which is faster than checking in code.
- Unity: Layer Collision Matrix in Project Settings → Physics / Physics 2D. Godot: per-object `collision_layer` / `collision_mask` bits (name them in Project Settings → Layer Names).

Example layer plan (Godot bits):

| Bit | Name | Typical mask |
|---|---|---|
| 1 | World | — |
| 2 | Player | World, Enemy, Pickup |
| 3 | Enemy | World, Player |
| 4 | PlayerHitbox | EnemyHurtbox |
| 5 | EnemyHitbox | PlayerHurtbox |
| 6 | PlayerHurtbox | — |
| 7 | EnemyHurtbox | — |
| 8 | Pickup | — |

Not run — check before use.

```gdscript
# set from code: layer 4, mask 7  (bits are 1-based in the editor, 0-based in code)
hitbox.collision_layer = 1 << 3
hitbox.collision_mask = 1 << 6
# or by layer number: hitbox.set_collision_mask_value(7, true)
```

## 4. Hitboxes and hurtboxes

Separate "where I deal damage" (hitbox, active only during the attack frames) from "where I can be hit" (hurtbox, usually the body). Both are `Area2D/3D` (Godot) or trigger colliders (Unity).

Not run — check before use.

```gdscript
# hitbox.gd  (Area2D on the sword, enabled by the attack animation)
class_name Hitbox
extends Area2D
@export var damage := 10
@export var knockback := 250.0
var _already_hit: Array[Node] = []

func activate() -> void:
	_already_hit.clear()
	monitoring = true

func deactivate() -> void:
	set_deferred("monitoring", false)

func _ready() -> void:
	monitoring = false
	area_entered.connect(_on_area_entered)

func _on_area_entered(area: Area2D) -> void:
	if area is Hurtbox and not _already_hit.has(area.owner):
		_already_hit.append(area.owner)          # one hit per swing per target
		area.take_hit(damage, global_position, knockback)
```

Not run — check before use.

```gdscript
# hurtbox.gd  (Area2D on the body)
class_name Hurtbox
extends Area2D
signal hit(damage: int, from: Vector2, knockback: float)
@export var invuln_time := 0.4
var _invuln := false

func take_hit(damage: int, from: Vector2, kb: float) -> void:
	if _invuln: return
	hit.emit(damage, from, kb)
	_invuln = true
	await get_tree().create_timer(invuln_time).timeout
	_invuln = false
```

Drive `activate()`/`deactivate()` from `AnimationPlayer` method tracks so the hitbox matches the swing frames. Pair every hit with hit-stop, flash and sound ([[Game Feel and Juice]], [[Shaders and VFX Basics]]).

## 5. Raycasts and shape casts

Not run — check before use.

```csharp
// Unity 3D: ground check + hit info
if (Physics.Raycast(origin, Vector3.down, out RaycastHit hit, 1.1f, groundMask))
{
    Debug.DrawLine(origin, hit.point, Color.green);
    float slope = Vector3.Angle(hit.normal, Vector3.up);
}

// Sphere cast for a forgiving "is there an enemy in front?"
bool hitSomething = Physics.SphereCast(origin, 0.5f, transform.forward, out hit, 3f, enemyMask);
```

Not run — check before use.

```gdscript
# Godot 4: one-off ray query from code
func ray(from: Vector3, to: Vector3) -> Dictionary:
	var q := PhysicsRayQueryParameters3D.create(from, to)
	q.collision_mask = 1 << 0   # layer 1 only
	return get_world_3d().direct_space_state.intersect_ray(q)   # {} if nothing hit
# Or add a RayCast2D/RayCast3D node and read is_colliding() each physics frame.
```

Use casts for: ground checks, line of sight, hitscan weapons, interaction prompts, camera collision (Godot `SpringArm3D` does this for you), ledge detection (two rays: one at chest height hits wall, one at head height misses → ledge).

Non-allocating queries in Unity: `Physics.RaycastNonAlloc`, `Physics.OverlapSphereNonAlloc` with a reused array to avoid GC.

## 6. Platforms

**One-way platforms**: Godot `CollisionShape2D.one_way_collision = true` (drop through by temporarily disabling the player's mask bit for that layer). Unity 2D: `PlatformEffector2D` with *Use One Way*. 

**Moving platforms**: Godot `AnimatableBody2D/3D` with *Sync to Physics*; `CharacterBody` carries the player automatically (`platform_on_leave` controls velocity on jump-off). Unity: move the platform with `Rigidbody.MovePosition` in `FixedUpdate` and either parent the player while grounded or add the platform's delta to the player.

## 7. Common bugs and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Fast bullet passes through thin wall (**tunnelling**) | Moves further than wall thickness in one step | Continuous collision detection (Unity: *Collision Detection = Continuous*; Godot RigidBody `continuous_cd`), or raycast from old to new position each step |
| Jittery movement | Moving physics objects in `Update`/`_process`, or camera updates out of sync | Move in the fixed step, enable interpolation, update camera in `LateUpdate` |
| Player sticks to walls mid-air | Friction against the wall | Zero-friction physics material on the player |
| Player catches on tile seams | Many box colliders side by side | Composite / merged colliders (Unity `CompositeCollider2D`, Godot TileMap physics merges by default in recent versions, **unverified** for all cases) |
| Objects explode apart | Spawning overlapping rigid bodies, huge mass ratios | Spawn apart, keep mass ratios under ~10:1 (rule of thumb) |
| Different results at different FPS | Variable timestep logic | Fixed step ([[Game Programming Patterns]]) |
| Triggers fire twice | Two colliders on one object, or enter/exit flicker | One trigger collider; debounce like Roblox `Touched` |
| Rigid bodies never sleep, CPU high | Constant tiny forces | Let them sleep; don't set velocity every frame |
| Character slides down gentle slopes | Gravity applied while grounded | Zero vertical velocity on floor; use floor snap / `stop_on_slope` |
| Small objects fall through floor at high speed | Thin floor colliders | Thicker colliders, CCD, smaller timestep |
| Physics "explodes" after a lag spike | Huge `dt` | Clamp `dt`; engines cap max physics steps per frame |

## 8. Platformer feel helpers (not physics, but always needed)

Not run — check before use.

```csharp
// Coyote time + jump buffering: two of the biggest feel wins for platformers
const float CoyoteTime = 0.1f, JumpBuffer = 0.12f;
float sinceGrounded, sinceJumpPressed = 99f;

void Update()
{
    sinceGrounded    = IsGrounded() ? 0 : sinceGrounded + Time.deltaTime;
    sinceJumpPressed = jumpPressedThisFrame ? 0 : sinceJumpPressed + Time.deltaTime;

    if (sinceJumpPressed <= JumpBuffer && sinceGrounded <= CoyoteTime)
    {
        Jump();
        sinceJumpPressed = sinceGrounded = 99f;
    }
    // Variable jump height: cut upward velocity when the button is released early
    if (jumpReleasedThisFrame && velocity.y > 0) velocity.y *= 0.5f;
}
```

Also: higher gravity when falling than rising, clamp max fall speed. More in [[Game Feel and Juice]].

**Designing a jump from height and time** (instead of guessing gravity): for a jump of height `h` reaching the apex in time `t`, `gravity = 2h / t²` and `jumpVelocity = 2h / t`. Example: 3 tiles (48 px) in 0.35 s → gravity ≈ 784 px/s², jump ≈ 274 px/s. Use a separate, larger gravity for falling (e.g. 1.5–2× rule of thumb).

Not run — check before use.

```gdscript
@export var jump_height := 48.0
@export var time_to_apex := 0.35
@export var time_to_land := 0.25
@onready var jump_velocity := -2.0 * jump_height / time_to_apex     # negative = up in Godot 2D
@onready var rise_gravity := 2.0 * jump_height / (time_to_apex * time_to_apex)
@onready var fall_gravity := 2.0 * jump_height / (time_to_land * time_to_land)

func current_gravity() -> float:
	return rise_gravity if velocity.y < 0.0 else fall_gravity
```

## 9. Rigid body tips

- Apply forces in the fixed step: `AddForce` (continuous), `AddForce(..., ForceMode.Impulse)` (instant kick). Godot: `apply_central_impulse()`, or override `_integrate_forces(state)` for direct control.
- Don't set `transform.position` on a dynamic rigid body every frame (it teleports and breaks contacts); use `MovePosition` or forces.
- Physics materials: friction 0 on players, bounciness for balls. Godot `PhysicsMaterial`, Unity `PhysicsMaterial`/`PhysicsMaterial2D` (renamed from `PhysicMaterial` in Unity 6).
- Joints (hinge, spring, pin) for doors, chains, ragdolls: keep chains short and masses similar.
- Physics is **not deterministic across machines** in general (floating point, solver order). Rollback netcode needs a deterministic engine or fixed-point maths ([[Multiplayer Netcode]]).

## 10. Broad phase vs narrow phase (why physics is fast)

Engines first find *candidate* pairs cheaply (broad phase: grids, bounding volume trees), then do exact shape tests (narrow phase). For your own queries (e.g. 5,000 enemies checking distance to the player) do the same: a **uniform grid** or spatial hash.

Not run — check before use.

```csharp
// Minimal spatial hash for 2D neighbour queries
public class SpatialHash<T>
{
    readonly float cell;
    readonly Dictionary<(int,int), List<T>> buckets = new();
    public SpatialHash(float cellSize) => cell = cellSize;

    (int,int) Key(Vector2 p) => ((int)MathF.Floor(p.x / cell), (int)MathF.Floor(p.y / cell));

    public void Clear() { foreach (var b in buckets.Values) b.Clear(); }
    public void Insert(Vector2 p, T item)
    {
        var k = Key(p);
        if (!buckets.TryGetValue(k, out var list)) buckets[k] = list = new List<T>();
        list.Add(item);
    }
    public IEnumerable<T> Near(Vector2 p)
    {
        var (cx, cy) = Key(p);
        for (int x = -1; x <= 1; x++)
        for (int y = -1; y <= 1; y++)
            if (buckets.TryGetValue((cx + x, cy + y), out var list))
                foreach (var t in list) yield return t;
    }
}
```

Pick the cell size about equal to the query radius. Rebuild (Clear + Insert) once per tick. For bullet-heaven games, enemies separating from each other ("boids-lite" push apart) is the usual hot spot; a spatial hash turns O(n²) into roughly O(n).

## 11. Physics engines under the hood

| Engine | 2D | 3D | Notes |
|---|---|---|---|
| Godot 4.6+ | Godot Physics 2D | **Jolt** (default for new projects from 4.6; existing projects keep their setting) | Switch in Project Settings → Physics → 3D → Physics Engine; Jolt has better stability and performance for stacks and many bodies |
| Unity 6 | Box2D-based | PhysX | Havok no longer bundled with Pro from 6.3 (paid add-on); Unity Physics (DOTS) for ECS |
| Unreal 5 | (no dedicated 2D) | Chaos | Chaos also does destruction and vehicles |
| Roblox | — | Roblox's own solver | |
| Bevy | Avian or Rapier (third-party crates) | Avian / Rapier | Pick a crate that matches your Bevy version |

You rarely need to care until you hit stability or performance limits. Fixed tick defaults: Godot 60 Hz, Unity 50 Hz, Roblox 240 Hz internal (**unverified**), Unreal variable with optional sub-stepping.

## 12. Physics settings worth knowing by name

| Setting | Godot 4.6/4.7 | Unity 6.x | Unreal 5.7/5.8 |
|---|---|---|---|
| Fixed tick rate | Project Settings → Physics → Common → *Physics Ticks per Second* (60) | Project Settings → Time → *Fixed Timestep* (0.02 = 50 Hz) | Project Settings → Physics → *Substepping* (off by default; *Max Substep Delta Time* 0.0166) |
| Max catch-up steps per frame | *Max Physics Steps per Frame* (8) | *Maximum Allowed Timestep* (0.333 s) | *Max Substeps* (6) |
| Interpolation | *Physics Interpolation* (project-wide, 4.4+) | per Rigidbody *Interpolate* | Physics replication smoothing; character mesh smoothing in CMC |
| Continuous collision | `RigidBody2D.continuous_cd` (cast ray / cast shape) | Rigidbody *Collision Detection*: Discrete, Continuous, Continuous Dynamic, Continuous Speculative | *Use CCD* on the body instance |
| Sleep | `can_sleep`, project sleep thresholds | *Sleep Threshold* (Physics settings) | *Sleep Family* / thresholds per body |
| 3D solver iterations | Jolt: *Velocity Steps* / *Position Steps* in Physics → Jolt Physics 3D | *Default Solver Iterations* (6) and *Velocity Iterations* (1) | Chaos: *Position/Velocity Iteration Count* per body |
| Manual stepping | `PhysicsServer2D` / `PhysicsServer3D` direct access | `Physics.simulationMode = SimulationMode.Script` then `Physics.Simulate(dt)` | Async physics tick (experimental) |

Defaults quoted are the long-standing ones; check your exact version's Project Settings before relying on them (**unverified** for every 2026 point release). Unity 6.5 also introduced new 2D physics work ("Physics Core 2D" with transform writing, per the 6.5 announcement); the classic `Rigidbody2D` API in this note still applies.

**Rule for raising the tick rate:** going from 60 to 120 Hz halves tunnelling distance and makes fast characters crisper, but doubles physics CPU cost. Try CCD or a raycast sweep first; raise the tick only for fast-paced action games with few bodies.

## Worked example

**Goal:** fix two physics problems that appear in Orb Rush ([[Build a Small Game Start to Finish in Godot]]) once the arena fills up at 90 seconds: (1) enemies stack on top of each other into one blob, which looks wrong and makes them harder to read; (2) the player's 750 px/s dash can pass through a thin enemy or skip an orb at higher dash speeds. Both are solved without changing the engine's solver.

### Part 1: enemy separation with a spatial grid (GDScript)

Making enemies collide with each other (`CharacterBody2D` mask including the Enemy layer) works for 20 enemies but makes them jam and jitter at 150. A cheap soft push-apart looks better and costs less. One `Separation` node rebuilds a grid every physics tick and gives each enemy a push vector.

Not run — check before use.

```gdscript
# scripts/separation.gd  (Node child of Main; add BEFORE Spawner so it runs first in the tree)
extends Node
@export var radius := 26.0          # about two enemy radii (11 px each) plus a gap
@export var strength := 220.0       # px/s of push at full overlap
var _cell := 26.0
var _grid: Dictionary = {}          # Vector2i -> Array[Node2D]

func _physics_process(_delta: float) -> void:
	_cell = radius
	_grid.clear()
	var enemies := get_tree().get_nodes_in_group("enemies")
	for e in enemies:
		var k := Vector2i(floori(e.global_position.x / _cell), floori(e.global_position.y / _cell))
		if not _grid.has(k):
			_grid[k] = []
		_grid[k].append(e)
	for e in enemies:
		e.separation = _push_for(e)

func _push_for(e: Node2D) -> Vector2:
	var p := e.global_position
	var k := Vector2i(floori(p.x / _cell), floori(p.y / _cell))
	var push := Vector2.ZERO
	for dx in range(-1, 2):
		for dy in range(-1, 2):
			for other in _grid.get(k + Vector2i(dx, dy), []):
				if other == e: continue
				var d := p - other.global_position
				var dist := d.length()
				if dist > 0.001 and dist < radius:
					push += d / dist * (1.0 - dist / radius)    # stronger when closer
	return push.limit_length(1.0) * strength
```

In `enemy.gd` add `var separation := Vector2.ZERO` and change the movement line to `velocity = _dir * speed + separation`. Keep the Enemy layer **out** of the enemy's own mask, so the solver never sees enemy–enemy contacts.

Cost check: with 200 enemies, a naive all-pairs loop is 200 × 199 ≈ 39,800 distance checks per tick; with a cell size equal to the radius, each enemy only checks its 9 neighbouring cells, typically under 10 others, so roughly 2,000 checks. Dictionary allocation per tick is the remaining cost; if the profiler shows it, reuse arrays instead of clearing the dictionary ([[Performance and Profiling in Engines]]).

### Part 2: a dash that cannot tunnel (GDScript)

`move_and_slide()` on a `CharacterBody2D` is already a swept motion against bodies in its mask, so the player will not pass through walls. The risk is the **Hurtbox `Area2D`** and **orb `Area2D`s**: areas are checked by overlap at each tick position, so a dash step of `750 / 60 = 12.5 px` against a 10 px orb radius can, at faster dash speeds, jump from one side of an orb to the other without ever overlapping it. Sweep the dash yourself with a shape cast:

Not run — check before use.

```gdscript
# additions to player.gd
@onready var _sweep := ShapeCast2D.new()

func _ready() -> void:
	$Hurtbox.body_entered.connect(_on_hurt)
	var circle := CircleShape2D.new()
	circle.radius = 12.0
	_sweep.shape = circle
	_sweep.collision_mask = (1 << 2) | (1 << 3)     # Enemy (layer 3) + Pickup (layer 4), 0-based bits
	_sweep.collide_with_areas = true
	_sweep.enabled = false                         # we force updates manually
	add_child(_sweep)

func _sweep_dash(motion: Vector2) -> void:
	_sweep.target_position = motion
	_sweep.force_shapecast_update()
	for i in _sweep.get_collision_count():
		var hit := _sweep.get_collider(i)
		if hit is Area2D and hit.has_method("collect_by"):
			hit.collect_by(self)                   # orb: same as its body_entered path
		elif hit is Node and hit.is_in_group("enemies"):
			_on_hurt(hit)
```

Call `_sweep_dash(velocity * delta)` just **before** `move_and_slide()` while `_dash_left > 0.0`. Give the orb a `collect_by(body)` method that runs the same code as `_on_body`, guarded so it cannot be collected twice in one tick (`if not monitoring: return`).

**Check it works:** set `dash_speed = 3000` temporarily (50 px per tick, more than an orb's diameter) and dash through a line of orbs: all should be collected. Turn on Debug → Visible Collision Shapes to see the sweep. Then set the speed back.

### Unity note
The same separation code ports directly to C# with the `SpatialHash<T>` from section 10. For the dash, use `Physics2D.CircleCast` (or `Rigidbody2D.Cast` with a `ContactFilter2D` that includes triggers via `useTriggers = true`) over the dash motion each `FixedUpdate`.


## What great looks like (movement and collision acceptance checklist)

- [ ] **Responsive**: input to visible movement in ≤ 1 frame after the physics tick; full speed reached in 0.05–0.15 s (arcade) or 0.2–0.4 s (weighty).
- [ ] **Forgiving**: coyote time, jump buffer and corner correction on; hazard hitboxes smaller than sprites (70–85%).
- [ ] **Consistent at any frame rate**: movement in `_physics_process`/`FixedUpdate`, physics interpolation on, results identical at 30, 60 and 144 fps.
- [ ] **No tunnelling** at max speeds (dash, knockback, projectiles) — checked with the speed/size rule or continuous collision.
- [ ] **No stuck states**: player can't get wedged in corners, slopes or moving platforms in a 10-minute "break the level" session.
- [ ] **Layers documented** in a table in the repo; every body and area has deliberate layer/mask bits.
- [ ] **Hit feedback**: knockback, i-frames with visible blinking, hit-stop, sound ([[Game Feel and Juice]]).
- [ ] **Multiplayer**: server validates anything a client claims about position or hits (Roblox example below, [[Multiplayer Netcode]]).

## Complete platformer controller with states (Godot 4.7)

Brings the helpers from section 8 together with a small enum state machine. Units are pixels and seconds; tune with the table after the code.

Not run — check before use.

```gdscript
# platformer_player.gd
class_name PlatformerPlayer
extends CharacterBody2D

enum State { IDLE, RUN, JUMP, FALL, WALL_SLIDE }

@export_group("Run")
@export var max_speed := 220.0
@export var ground_accel := 2400.0
@export var ground_decel := 2800.0
@export var air_accel := 1600.0
@export var air_decel := 900.0
@export_group("Jump")
@export var jump_height := 56.0            # px (3.5 tiles of 16 px)
@export var time_to_apex := 0.38
@export var time_to_land := 0.28
@export var jump_cut := 0.45               # velocity kept when jump is released early
@export var coyote_time := 0.10
@export var jump_buffer := 0.12
@export var apex_threshold := 40.0         # |vy| below this = "near apex"
@export var apex_gravity_scale := 0.5      # floatier apex for control
@export var max_fall_speed := 520.0
@export var corner_nudge := 6.0            # px
@export_group("Wall")
@export var wall_slide_speed := 90.0
@export var wall_jump_push := 260.0

var state: State = State.IDLE
var _coyote := 0.0
var _buffer := 0.0
var _wall_dir := 0

@onready var _jump_v := -2.0 * jump_height / time_to_apex
@onready var _rise_g := 2.0 * jump_height / (time_to_apex * time_to_apex)
@onready var _fall_g := 2.0 * jump_height / (time_to_land * time_to_land)

func _physics_process(delta: float) -> void:
	var dir := Input.get_axis(&"move_left", &"move_right")
	_update_timers(delta)
	_apply_gravity(delta)
	_apply_horizontal(dir, delta)
	_try_jump()
	if Input.is_action_just_released(&"jump") and velocity.y < 0.0:
		velocity.y *= jump_cut
	var pre_velocity := velocity
	move_and_slide()
	_corner_correction(pre_velocity, delta)
	_update_state(dir)

func _update_timers(delta: float) -> void:
	_coyote = coyote_time if is_on_floor() else maxf(_coyote - delta, 0.0)
	_buffer = jump_buffer if Input.is_action_just_pressed(&"jump") else maxf(_buffer - delta, 0.0)
	_wall_dir = 0
	if is_on_wall_only():
		_wall_dir = -int(signf(get_wall_normal().x))   # +1 wall on the right

func _apply_gravity(delta: float) -> void:
	if is_on_floor():
		return
	var g := _rise_g if velocity.y < 0.0 else _fall_g
	if absf(velocity.y) < apex_threshold and Input.is_action_pressed(&"jump"):
		g *= apex_gravity_scale
	velocity.y = minf(velocity.y + g * delta, max_fall_speed)
	if state == State.WALL_SLIDE:
		velocity.y = minf(velocity.y, wall_slide_speed)

func _apply_horizontal(dir: float, delta: float) -> void:
	var target := dir * max_speed
	var rate: float
	if is_on_floor():
		rate = ground_accel if dir != 0.0 else ground_decel
	else:
		rate = air_accel if dir != 0.0 else air_decel
	velocity.x = move_toward(velocity.x, target, rate * delta)

func _try_jump() -> void:
	if _buffer <= 0.0:
		return
	if _coyote > 0.0:
		velocity.y = _jump_v
		_buffer = 0.0
		_coyote = 0.0
	elif state == State.WALL_SLIDE and _wall_dir != 0:
		velocity = Vector2(-_wall_dir * wall_jump_push, _jump_v * 0.9)
		_buffer = 0.0

func _corner_correction(pre: Vector2, delta: float) -> void:
	# Bumped a ceiling corner while rising: nudge sideways if a few px would clear it.
	if pre.y >= 0.0 or not is_on_ceiling():
		return
	for side in [-1, 1]:
		for px in range(1, int(corner_nudge) + 1):
			var offset := Vector2(side * px, 0)
			if not test_move(global_transform.translated(offset), Vector2(0, pre.y * delta)):
				global_position += offset
				velocity.y = pre.y
				return

func _update_state(dir: float) -> void:
	var next := state
	if is_on_floor():
		next = State.RUN if absf(velocity.x) > 10.0 else State.IDLE
	elif _wall_dir != 0 and velocity.y > 0.0 and signf(dir) == _wall_dir:
		next = State.WALL_SLIDE
	else:
		next = State.JUMP if velocity.y < 0.0 else State.FALL
	if next != state:
		state = next
		# play animation / dust / sounds on transitions here, e.g. landing puff when FALL -> IDLE/RUN
```

### Feel tuning table (platformer, 16 px tiles, 60 Hz physics)

| Knob | Snappy (Celeste-like) | Floaty (Mario-like) | Heavy |
|---|---|---|---|
| `max_speed` | 200–240 px/s | 160–220 | 120–160 |
| Time to full speed | 0.05–0.1 s | 0.15–0.3 s | 0.3–0.5 s |
| Jump height | 3–4 tiles | 4–5 tiles | 2–3 tiles |
| Time to apex | 0.3–0.4 s | 0.4–0.5 s | 0.35–0.45 s |
| Fall gravity ÷ rise gravity | 1.5–2.0 | 1.2–1.5 | 2.0–2.5 |
| Coyote / buffer | 0.08–0.12 s each | 0.1–0.15 s | 0.06–0.1 s |
| Air control (air accel ÷ ground accel) | 0.6–0.8 | 0.4–0.6 | 0.2–0.4 |

## Knockback and invulnerability frames

| Value | Typical | Notes |
|---|---|---|
| Knockback speed | 250–450 px/s away from the source, slight upward component in platformers | Decays over 0.15–0.3 s with high friction |
| Input lock after hit | 0.1–0.25 s | Longer feels unfair; zero feels weightless |
| I-frames after hit | 0.6–1.5 s | Blink sprite at 10–15 Hz; disable the hurtbox, not the whole collision |
| Hit-stop | 40–100 ms | Applied before knockback starts |

Implement i-frames by turning off the hurtbox `Area2D`'s `monitorable` (or switching its layer), not by ignoring damage in code, so enemies' hitboxes don't even register.

## Second worked example: Roblox physics, network ownership and server checks

**Goal:** a Roblox combat game where hits knock players back, and exploiters can't fling or teleport themselves. Roblox physics differs from single-player engines: parts are simulated by whoever has **network ownership** (the server or a nearby client), and each player's character is owned by that player's client, so the client's movement is trusted by default. Background: [[Client-Server Architecture and Remote Security]], [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]].

| Problem | Roblox fact | Approach |
|---|---|---|
| Knockback on another player | The victim's client owns their character, so server-set velocity can be overridden | Apply knockback on the victim's client via a RemoteEvent the server fires, or use a `LinearVelocity`/impulse the client applies; verify outcome on the server |
| Projectiles | Server-owned parts lag; client-owned can be spoofed | Server raycasts (or validates client hit claims with distance/time checks); visuals on clients |
| Speed/teleport exploits | Character position comes from the client | Server samples positions and rejects impossible movement |
| Unanchored props flung by clients | Nearby clients may own them | `part:SetNetworkOwner(nil)` for gameplay-critical parts |

Not run — check before use (Luau, `--!strict`, a server Script).

```lua
--!strict
-- MovementGuard.server.lua: flag impossible horizontal speed (teleports, speed hacks)
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local MAX_SPEED = 32          -- studs/s: WalkSpeed 16 plus dash/knockback headroom; tune to your game
local GRACE = 1.5             -- multiplier for lag spikes
local CHECK_EVERY = 0.5       -- seconds

local last: { [Player]: { pos: Vector3, t: number, strikes: number } } = {}
local acc = 0

RunService.Heartbeat:Connect(function(dt)
	acc += dt
	if acc < CHECK_EVERY then return end
	acc = 0
	local now = os.clock()
	for _, player in Players:GetPlayers() do
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root then last[player] = nil; continue end
		local prev = last[player]
		local pos = root.Position
		if prev then
			local flat = Vector3.new(pos.X - prev.pos.X, 0, pos.Z - prev.pos.Z)
			local speed = flat.Magnitude / (now - prev.t)
			if speed > MAX_SPEED * GRACE then
				prev.strikes += 1
				if prev.strikes >= 3 then
					root.CFrame = CFrame.new(prev.pos)      -- rubber-band back; log, don't auto-ban
					prev.strikes = 0
					warn(("[MovementGuard] %s moved at %.0f studs/s"):format(player.Name, speed))
				end
				continue                                  -- keep the old position as the reference
			end
			prev.strikes = math.max(prev.strikes - 1, 0)
		end
		last[player] = { pos = pos, t = now, strikes = prev and prev.strikes or 0 }
	end
end)

Players.PlayerRemoving:Connect(function(p) last[p] = nil end)
```

**Edge cases:** legitimate teleports (respawn, portals) must update `last[player]` first or they trigger strikes; vehicles and moving platforms need a larger limit or exemption; never kick on one sample, because lag produces spikes. **Check it works:** in Studio, a test LocalScript that sets the root CFrame 100 studs away three times gets rubber-banded and logged; normal running and dashing produce no warnings.

## Common AI mistakes with physics

| Mistake | Fix |
|---|---|
| Moves `CharacterBody2D` by setting `position` | Set `velocity`, call `move_and_slide()` |
| Multiplies `velocity` by `delta` before `move_and_slide()` in Godot 4 | `move_and_slide` already applies delta; only accelerations use delta |
| Physics in `_process`/`Update` | `_physics_process`/`FixedUpdate`, with interpolation |
| Rigidbody player for a precise platformer | Kinematic controller; rigid bodies for props |
| Everything on layer 1 with mask "all" | A layer table: Player, Enemy, World, hitboxes, pickups |
| Gravity as a guessed number | Derive from jump height and time to apex |
| Fast projectiles as tiny colliders | Raycast/shape-cast sweeps or continuous collision |
| Trusts client positions or hit claims in multiplayer | Server validation (Roblox example, [[Multiplayer Netcode]]) |
| Scales physics bodies non-uniformly | Change the shape's size, not the node's scale |
| Uses Unity's old `rb.velocity` | `rb.linearVelocity` in Unity 6 |

## Pitfalls
- Using a rigid body for the player, then fighting the solver for months.
- Leaving every layer colliding with every layer (slow, and bullets hit the shooter).
- Disabling a collider inside its own collision callback in Godot: use `set_deferred("disabled", true)`.
- Scaling colliders non-uniformly or negatively; use proper shape sizes instead.
- Expecting `is_on_floor()` to be correct before `move_and_slide()` has run this tick.
- Hitboxes that stay active between attacks (enemies take damage by walking into a sword).
- Forgetting invulnerability frames after damage (multi-hits drain HP instantly).

## Quick reference

| Task | Godot | Unity |
|---|---|---|
| Move character | `velocity = ...; move_and_slide()` | `rb.linearVelocity = ...` / `cc.Move()` |
| On floor | `is_on_floor()` | raycast / `cc.isGrounded` |
| Gravity | `get_gravity()` | `Physics.gravity` / `Physics2D.gravity` |
| Ray | `RayCast2D` node / `intersect_ray` | `Physics.Raycast` / `Physics2D.Raycast` |
| Overlap | `Area2D.get_overlapping_bodies()` | `Physics2D.OverlapCircleAll` |
| Trigger enter | `body_entered` signal | `OnTriggerEnter2D` |
| Collision enter | `get_slide_collision(i)` | `OnCollisionEnter2D` |
| Impulse | `apply_central_impulse()` | `AddForce(v, ForceMode2D.Impulse)` |
| Ignore pair | layers/masks, `add_collision_exception_with()` | `Physics.IgnoreCollision` |

## FAQ

**Should Orb Rush enemies be rigid bodies?** No. They are code-steered `CharacterBody2D`s; rigid bodies would need forces to steer and would bounce off each other unpredictably. Use the separation push in the worked example for crowd spacing.

**Jolt or Godot Physics for a new 3D Godot project?** Jolt, the default for new projects since 4.6. Existing projects keep their engine until you switch it in Project Settings → Physics → 3D; test stacks, joints and ray results after switching.

**Why does `is_on_floor()` flicker on slopes?** Gravity pushes the body into the slope each tick and the slide can leave it a fraction above. Set `floor_snap_length` (3D) or `floor_snap_length` on `CharacterBody2D`, and don't zero velocity before calling `move_and_slide()`.

**How big should collision shapes be compared with the sprite?** Slightly smaller than the art for hurtboxes (players forgive near misses, not unfair hits), slightly larger for pickups. In Orb Rush the hurtbox radius is 10 px against a 12 px body.

**Can I make the physics deterministic for replays?** Not reliably with stock engine physics across machines. For Orb Rush replays, record inputs plus the seed and accept small drift, or record positions; true determinism needs fixed-point or a deterministic engine ([[Multiplayer Netcode]]).

**When do I need a spatial hash?** When you do your own neighbour queries for more than about 100 entities per tick (separation, auras, magnet pickups). Engine queries like `Area2D` already use the engine's broad phase.

**Unity `CharacterController` or kinematic `Rigidbody`?** `CharacterController` for quick 3D walkers with slopes and steps; kinematic `Rigidbody` + casts when you need full control or 2D. Unity's 2D has no `CharacterController`.

**What breaks when I change the physics tick rate?** Anything tuned per tick: impulses applied every tick, frame-counted timers, and animation hitbox windows. Express everything in seconds and units per second.

**What values make a platformer feel good?** Start from the feel tuning table (snappy column for precision games), derive gravity from jump height and time to apex, and always add coyote time, jump buffer and variable jump height.

**How long should invulnerability last after a hit?** 0.6–1.5 s with visible blinking; shorter in fast action games, longer when many enemies overlap.

**Can I trust the client's position in a Roblox game?** No. The client owns its character's physics; the server should sample and sanity-check movement, and validate every hit claim.

## Unverified / changes fast
- TileMap collider merging behaviour across Godot 4.x `TileMapLayer` versions.
- Roblox internal physics rate; Bevy physics crate versions.
- Whether Godot 4.7 changed Jolt to default for existing projects (a proposal deferred that to 4.7; not confirmed).

- Roblox network ownership details for characters and `SetNetworkOwner` limits can change with engine updates; check the Creator Hub docs.
- Feel tuning ranges are practitioner starting points, not measured from the named games.

## Real-world references
- [[Algorithms for Games - Movement, Space and AI]] — fixed timestep, spatial hashing, quadtrees, BVH, sweep and prune, and AABB/SAT/raycast tests with code.
- [[Architecture Case Studies - Games and Roblox]] — Celeste and TowerFall's tiny custom platformer physics (section 11) and Rocket League's networked physics (section 8).
- [[Reference Repos - Godot, Unity and Indie Games]] — Celeste's open source `Player.cs` for a production kinematic controller.
- Gaffer On Games, "Fix Your Timestep!" — https://gafferongames.com/post/fix_your_timestep/
- Godot: using Jolt Physics — https://docs.godotengine.org/en/stable/tutorials/physics/using_jolt_physics.html
- Unity Manual: continuous collision detection — https://docs.unity3d.com/Manual/ContinuousCollisionDetection.html
- Red Blob Games, hexagonal grids and grid articles (useful for spatial grids) — https://www.redblobgames.com/

- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — server-authoritative Roblox loop that pairs with the movement guard.

## Sources
- https://docs.godotengine.org/en/stable/tutorials/physics/using_character_body_2d.html (move_and_slide, move_and_collide)
- https://docs.godotengine.org/en/stable/tutorials/physics/using_jolt_physics.html and https://godotengine.org/releases/4.6/ (Jolt default for new 3D projects in 4.6, checked 2026-11)
- https://github.com/godotengine/godot-proposals/issues/12289 (plan to default existing projects later)
- https://unity.com/products/pricing-updates (Havok bundling change)
- https://gafferongames.com/post/fix_your_timestep/

- Roblox Creator Hub, Network ownership — https://create.roblox.com/docs/physics/network-ownership (not re-fetched 2026-12-01)
- Godot docs, CharacterBody2D (`move_and_slide`, `is_on_wall_only`, `test_move`) — https://docs.godotengine.org/en/stable/classes/class_characterbody2d.html

## Related
- [[Game Maths Essentials]] · [[Game Programming Patterns]] · [[Game Feel and Juice]]
- [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]
- [[Build a Small Game Start to Finish in Godot]] · [[Multiplayer Netcode]]
- [[Game Engines & Gamedev MOC]]
