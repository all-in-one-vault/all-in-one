---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, maths]
source: claude-chat
cssclasses: [sec-gamedev]
type: reference
summary: "The maths games actually use, with GDScript and C#: vectors, dot and cross products, angles and aiming, lerp and remap, springs and frame-rate-independent smoothing, quaternions, transforms, easing, curves, camera maths, intersection tests, units per engine, plus balance maths (probability, expected value, DPS and time-to-kill, armour formulas, XP curves), a Discord levelling-bot XP curve, a quality bar and common AI mistakes."
use-when: ["writing movement, aiming or field-of-view code", "smoothing a camera or value without frame-rate dependence", "rotating things with quaternions instead of Euler angles", "adding easing, Bezier paths or screen shake", "converting between local, world and screen space"]
stack: [csharp, gdscript, luau, unity, godot]
level: beginner
verified: 2026-11-27
---

# Game Maths Essentials

The maths you actually use every week: vectors, dot and cross products, lerp and slerp, smoothing and springs, quaternions, transforms, easing, curves and camera maths. Examples in C# (Unity API), with Godot (GDScript) and Roblox (Luau) equivalents where they differ. Feel and tuning live in [[Game Feel and Juice]]; collision maths in [[Physics and Collision Basics]].

> [!summary] TL;DR
> - Subtract positions to get directions; **normalise** for direction only; compare **squared lengths** for range checks.
> - **Dot** = "how aligned" (FOV cones, slopes, wall sliding); **cross** = "perpendicular / which side" (normals, left vs right).
> - Never `lerp(a, b, 0.1)` per frame: use **`lerp(a, b, 1 - exp(-k*dt))`** or a critically damped spring for frame-rate-independent smoothing.
> - Store and blend rotations as **quaternions**; slerp, never lerp Euler angles; order of multiplication matters.
> - **Ease-out** for responses, **trauma²-scaled noise** for screen shake, **atan2** for aiming, Bezier for curved paths.

## Use this note when
- You need the formula for a movement, aim, look-at or smoothing behaviour.
- A camera jitters or smoothing behaves differently at 60 vs 144 FPS.
- You need easing or curve code without a tween library.
- Read instead: [[Physics and Collision Basics]] for collision response; [[Procedural Generation Recipes]] for noise; [[Shaders and VFX Basics]] for GPU-side maths.

## 1. Vectors

A vector is a direction plus a length. A point is a position. Both are stored as `(x, y)` or `(x, y, z)`.

| Operation | Meaning | Unity | Godot | Roblox |
|---|---|---|---|---|
| `b - a` | Vector from a to b | `b - a` | `b - a` | `b - a` |
| Length | Distance | `v.magnitude` | `v.length()` | `v.Magnitude` |
| Squared length | Cheaper compare, no sqrt | `v.sqrMagnitude` | `v.length_squared()` | (compute `v:Dot(v)`) |
| Normalise | Same direction, length 1 | `v.normalized` | `v.normalized()` | `v.Unit` |
| Scale | Change length | `v * s` | `v * s` | `v * s` |
| Clamp length | Cap speed | `Vector3.ClampMagnitude(v, max)` | `v.limit_length(max)` | (manual) |
| Distance | Between points | `Vector3.Distance(a, b)` | `a.distance_to(b)` | `(a - b).Magnitude` |

**Example: move toward a target at constant speed**

Not run — check before use.

```csharp
Vector3 toTarget = target - transform.position;
float dist = toTarget.magnitude;
if (dist > 0.01f)
    transform.position += toTarget / dist * speed * Time.deltaTime;
// or simply: Vector3.MoveTowards(transform.position, target, speed * Time.deltaTime)
```

**Example: range check without sqrt**

Not run — check before use.

```csharp
bool inRange = (enemy.position - player.position).sqrMagnitude < range * range;
```

**Diagonal movement bug:** `input = (1, 1)` has length 1.41, so diagonals are 41% faster. Normalise or clamp the input vector (Godot's `Input.get_vector()` already clamps to length 1; Unity's `Vector2` composite has a "Mode: Digital Normalized" option).

**Coordinate systems differ:** Unity is left-handed, Y up, +Z forward. Godot is right-handed, Y up, **-Z forward**. Roblox is right-handed, Y up, -Z is `LookVector` by default. Unreal is left-handed, **Z up**, +X forward, units in centimetres. In 2D, Godot and most screen spaces have **+Y pointing down**; Unity 2D has +Y up.

## 2. Dot product

`a · b = |a||b| cos θ`. With unit vectors it is just `cos θ`: 1 = same direction, 0 = perpendicular, -1 = opposite.

Uses:

Not run — check before use.

```csharp
// Is the player in front of the guard? (field of view check)
Vector3 toPlayer = (player.position - guard.position).normalized;
float facing = Vector3.Dot(guard.forward, toPlayer);
bool inFov = facing > Mathf.Cos(60f * Mathf.Deg2Rad);   // 120 degree cone

// Is the ground walkable? (slope check)
bool walkable = Vector3.Dot(hit.normal, Vector3.up) > Mathf.Cos(45f * Mathf.Deg2Rad);

// Project velocity onto a surface (slide along a wall)
Vector3 slide = velocity - Vector3.Dot(velocity, wallNormal) * wallNormal;
```

More uses: projecting onto an axis (`Vector3.Project`), "how much of my velocity is toward the target" (closing speed), backstab detection (`Dot(target.forward, attackerDir) > 0.5`), and lighting (`N · L` in shaders).

## 3. Cross product

`a × b` gives a vector perpendicular to both (3D). Its length is `|a||b| sin θ`.

Uses:

Not run — check before use.

```csharp
// Surface normal of a triangle
Vector3 n = Vector3.Cross(b - a, c - a).normalized;

// Is the target to my left or right? (sign of the up component)
float side = Vector3.Cross(transform.forward, toTarget).y;   // >0 right, <0 left in Unity (left-handed)

// Build a "right" vector from forward and up
Vector3 right = Vector3.Cross(Vector3.up, forward);
```

2D cross (a scalar): `a.x * b.y - a.y * b.x`, sign tells clockwise vs counter-clockwise. Handedness flips signs between engines; test it once and write a comment.

## 4. Angles and aiming

Not run — check before use.

```csharp
// Aim a 2D turret at the mouse (Unity 2D, +Y up, sprite faces +X)
Vector2 d = (Vector2)(mouseWorld - turret.position);
float deg = Mathf.Atan2(d.y, d.x) * Mathf.Rad2Deg;
turret.rotation = Quaternion.Euler(0, 0, deg);

// Rotate toward a target angle at a capped turn rate (handles wrap-around)
float current = turret.eulerAngles.z;
float next = Mathf.MoveTowardsAngle(current, deg, 360f * Time.deltaTime);
```

Godot: `look_at(get_global_mouse_position())` or `rotation = (target - global_position).angle()`; `rotate_toward(from, to, delta)` for capped turning. Roblox: `CFrame.lookAt(from, to)`.

**Leading a moving target** (projectile aim): solve for time `t` where `|targetPos + targetVel*t - shooterPos| = bulletSpeed*t` (a quadratic). If no positive root, the target is too fast: aim directly.

## 5. Lerp, inverse lerp, remap

Not run — check before use.

```csharp
float Lerp(float a, float b, float t)        => a + (b - a) * t;     // t in 0..1
float InverseLerp(float a, float b, float v) => (v - a) / (b - a);   // where is v between a and b?
float Remap(float v, float inMin, float inMax, float outMin, float outMax)
    => Lerp(outMin, outMax, InverseLerp(inMin, inMax, v));

// Example: health 0..100 to bar colour red..green
Color c = Color.Lerp(Color.red, Color.green, hp / 100f);
```

**Frame-rate independent smoothing** (the common `lerp(a, b, 0.1)` every frame is frame-rate dependent):

Not run — check before use.

```csharp
// decay: higher = snappier. Roughly "halfLife"-style smoothing.
current = Vector3.Lerp(current, target, 1f - Mathf.Exp(-decay * Time.deltaTime));
```

To pick `decay` from a half-life (time to close half the gap): `decay = ln(2) / halfLife` ≈ `0.693 / halfLife`. A half-life of 0.1 s feels snappy; 0.3 s feels floaty.

Godot: `lerp()`, `inverse_lerp()`, `remap()`, `Vector2.lerp()`. Roblox: `Vector3:Lerp()`, `CFrame:Lerp()`.

## 6. Springs and SmoothDamp

A critically damped spring follows a moving target smoothly with no overshoot and keeps velocity, so it looks better than exponential smoothing for cameras and UI.

Not run — check before use.

```csharp
// Critically damped spring (same idea as Unity's Vector3.SmoothDamp)
public static float Spring(float current, float target, ref float velocity, float smoothTime, float dt)
{
    float omega = 2f / Mathf.Max(0.0001f, smoothTime);
    float x = omega * dt;
    float exp = 1f / (1f + x + 0.48f * x * x + 0.235f * x * x * x);   // approximation of e^-x
    float change = current - target;
    float temp = (velocity + omega * change) * dt;
    velocity = (velocity - omega * temp) * exp;
    return target + (change + temp) * exp;
}
// Unity: transform.position = Vector3.SmoothDamp(transform.position, goal, ref vel, 0.15f);
```

For bouncy UI (overshoot on purpose), use an under-damped spring: `accel = stiffness*(target-x) - damping*v; v += accel*dt; x += v*dt;` with stiffness ~200, damping ~15, in a fixed step (values are tuning starting points).

## 7. Rotations: Euler angles vs quaternions

- **Euler angles** (pitch, yaw, roll) are human-friendly but suffer **gimbal lock** and interpolate badly.
- **Quaternions** store a rotation as 4 numbers `(x, y, z, w)`. No gimbal lock, smooth interpolation, cheap to combine. You almost never write the numbers by hand.

Not run — check before use.

```csharp
// Build
Quaternion q = Quaternion.Euler(0, 90, 0);                     // from degrees
Quaternion look = Quaternion.LookRotation(dir, Vector3.up);    // face a direction
Quaternion axis = Quaternion.AngleAxis(45f, Vector3.right);

// Combine: apply b, then a   (order matters!)
Quaternion combined = a * b;

// Rotate a vector
Vector3 rotated = q * Vector3.forward;

// Smoothly turn toward a target
transform.rotation = Quaternion.Slerp(transform.rotation, look,
                                      1f - Mathf.Exp(-turnSpeed * Time.deltaTime));
// or constant angular speed:
transform.rotation = Quaternion.RotateTowards(transform.rotation, look, degPerSec * Time.deltaTime);
```

- **Slerp** (spherical lerp) moves at constant angular speed along the shortest arc. Use it for rotations instead of lerping Euler angles.
- In Godot: `Quaternion`, `Basis`, `Transform3D`; `basis.slerp()`, `look_at()`. In Roblox: `CFrame` holds a rotation matrix; `CFrame:Lerp` does a slerp-like blend.
- First-person camera: keep **yaw and pitch as two floats** (clamp pitch to about ±89°), then build the rotation each frame: `Quaternion.Euler(pitch, yaw, 0)`. Don't accumulate small rotations into a quaternion (roll creeps in).

## 8. Transforms and spaces

| Space | Meaning |
|---|---|
| Local | Relative to the parent |
| World | Relative to the scene origin |
| View / camera | Relative to the camera |
| Screen | Pixels on the window |
| UI / canvas | Pixels in the UI's reference resolution |

Not run — check before use.

```csharp
// Unity
Vector3 world = transform.TransformPoint(localOffset);        // local -> world (position)
Vector3 dirW  = transform.TransformDirection(Vector3.forward); // local -> world (direction, no scale)
Vector3 local = transform.InverseTransformPoint(worldPos);    // world -> local
Vector3 screen = Camera.main.WorldToScreenPoint(worldPos);     // world -> pixels (z = depth)
Ray ray = Camera.main.ScreenPointToRay(mousePos);              // pixels -> world ray
```

Not run — check before use.

```gdscript
# Godot
var world: Vector2 = to_global(local_offset)
var local: Vector2 = to_local(world_pos)
var mouse_world: Vector2 = get_global_mouse_position()          # 2D, accounts for Camera2D
var cam := get_viewport().get_camera_3d()
var from := cam.project_ray_origin(mouse_pos)                   # 3D picking
var dir := cam.project_ray_normal(mouse_pos)
var screen := cam.unproject_position(world_pos_3d)              # 3D -> screen for name tags
```

Under the hood each transform is a 4×4 matrix (or a 3×3 basis + origin in Godot). Composition order: `world = parent * local`. Non-uniform scale on a parent skews children's rotation: avoid it on anything with children.

## 9. Easing

Easing maps linear progress `t` (0..1) to a curve. Feed `Ease(t)` into a lerp. These are the standard formulas (as on easings.net; reproduced from memory, verify visually):

Not run — check before use.

```csharp
static float EaseOutCubic(float x)   => 1 - MathF.Pow(1 - x, 3);
static float EaseInOutQuad(float x)  => x < 0.5f ? 2 * x * x : 1 - MathF.Pow(-2 * x + 2, 2) / 2;
static float EaseOutBack(float x)
{
    const float c1 = 1.70158f, c3 = c1 + 1;
    return 1 + c3 * MathF.Pow(x - 1, 3) + c1 * MathF.Pow(x - 1, 2);   // overshoots then settles
}
static float EaseOutElastic(float x)
{
    const float c4 = (2 * MathF.PI) / 3;
    return x == 0 ? 0 : x == 1 ? 1
         : MathF.Pow(2, -10 * x) * MathF.Sin((x * 10 - 0.75f) * c4) + 1;
}

// Pop-in a reward panel over 0.35 s
IEnumerator PopIn(Transform panel)
{
    for (float t = 0; t < 1; t += Time.unscaledDeltaTime / 0.35f)
    {
        panel.localScale = Vector3.one * EaseOutBack(t);
        yield return null;
    }
    panel.localScale = Vector3.one;
}
```

Which to use: **ease-out** for things entering/responding to input (feels snappy), **ease-in** for things leaving, **ease-in-out** for camera moves, **back/elastic** sparingly for playful UI. Godot's `Tween` has `set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)`; Roblox has `TweenInfo` with `Enum.EasingStyle.Back`. Durations and motion rules: see [[Game Feel and Juice]], [[Motion and Micro-interactions]] and the UI motion notes in [[UI Design MOC]].

Typical durations (rule of thumb): button press feedback 0.08–0.12 s, panel open 0.2–0.35 s, screen transition 0.3–0.5 s.

## 10. Curves: Bezier and Catmull-Rom

Not run — check before use.

```csharp
// Quadratic Bezier: start p0, control p1, end p2 (thrown items, homing missile arcs)
static Vector3 Bezier2(Vector3 p0, Vector3 p1, Vector3 p2, float t)
{
    float u = 1 - t;
    return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

// Cubic Bezier (two control points)
static Vector3 Bezier3(Vector3 p0, Vector3 p1, Vector3 p2, Vector3 p3, float t)
{
    float u = 1 - t;
    return u*u*u*p0 + 3*u*u*t*p1 + 3*u*t*t*p2 + t*t*t*p3;
}

// Catmull-Rom: passes THROUGH p1..p2 using neighbours p0, p3 (camera rails, patrol paths)
static Vector3 CatmullRom(Vector3 p0, Vector3 p1, Vector3 p2, Vector3 p3, float t)
{
    float t2 = t * t, t3 = t2 * t;
    return 0.5f * ((2 * p1) + (-p0 + p2) * t + (2*p0 - 5*p1 + 4*p2 - p3) * t2 + (-p0 + 3*p1 - 3*p2 + p3) * t3);
}
```

Coin "fly to the HUD" effect: start at the pickup's screen position, end at the coin counter, control point above and to the side, `t` driven by `EaseInCubic`. Engines have built-ins: Godot `Curve2D`/`Path2D`, Unity Splines package, Unreal Spline Component.

## 11. Camera maths

### Follow with dead zone and look-ahead

Not run — check before use.

```gdscript
# camera_follow.gd  on a Camera2D that is NOT a child of the player
extends Camera2D
@export var target: Node2D
@export var half_life: float = 0.12
@export var look_ahead: float = 60.0        # pixels in the facing direction
@export var dead_zone := Vector2(24, 16)
var _vel_dir := 0.0

func _physics_process(delta: float) -> void:
	if target == null: return
	var desired := target.global_position
	if "velocity" in target and absf(target.velocity.x) > 10.0:
		_vel_dir = signf(target.velocity.x)
	desired.x += _vel_dir * look_ahead
	var diff := desired - global_position
	# ignore small movements inside the dead zone
	diff.x = signf(diff.x) * maxf(absf(diff.x) - dead_zone.x, 0.0)
	diff.y = signf(diff.y) * maxf(absf(diff.y) - dead_zone.y, 0.0)
	var k := 1.0 - exp(-0.693 / half_life * delta)
	global_position += diff * k
```

(Camera2D also has built-in position smoothing and drag margins; the code shows the maths if you want custom behaviour.)

### Screen shake with trauma (Squirrel Eiserloh's GDC approach)

Add "trauma" (0..1) on hits; shake amount = trauma² (or ³) so small hits are subtle and big ones punchy; trauma decays linearly; offset uses smooth noise instead of pure random so it doesn't look like static.

Not run — check before use.

```gdscript
# shake.gd  on Camera2D
extends Camera2D
@export var max_offset := Vector2(16, 12)
@export var max_roll := 0.05                # radians
@export var decay := 1.5                    # trauma per second
var trauma := 0.0
var _noise := FastNoiseLite.new()
var _t := 0.0

func add_trauma(amount: float) -> void:
	trauma = minf(trauma + amount, 1.0)

func _process(delta: float) -> void:
	_t += delta * 60.0
	trauma = maxf(trauma - decay * delta, 0.0)
	var s := trauma * trauma
	offset = Vector2(max_offset.x * s * _noise.get_noise_2d(_t, 0.0),
					 max_offset.y * s * _noise.get_noise_2d(0.0, _t))
	rotation = max_roll * s * _noise.get_noise_2d(_t, _t)
```

Always provide a "screen shake" slider in settings ([[Accessibility Checklist]]).

## 12. Quick intersection tests

Not run — check before use.

```csharp
// Circle vs circle
bool CirclesHit(Vector2 a, float ra, Vector2 b, float rb) => (a - b).sqrMagnitude <= (ra + rb) * (ra + rb);

// AABB vs AABB (min/max corners)
bool BoxesHit(Vector2 aMin, Vector2 aMax, Vector2 bMin, Vector2 bMax) =>
    aMin.x <= bMax.x && aMax.x >= bMin.x && aMin.y <= bMax.y && aMax.y >= bMin.y;

// Ray vs plane: returns distance along the ray, or -1
float RayPlane(Vector3 origin, Vector3 dir, Vector3 planePoint, Vector3 planeNormal)
{
    float denom = Vector3.Dot(planeNormal, dir);
    if (Mathf.Abs(denom) < 1e-6f) return -1f;               // parallel
    float t = Vector3.Dot(planePoint - origin, planeNormal) / denom;
    return t >= 0 ? t : -1f;
}

// Closest point on a segment (melee sweeps, lasers)
Vector3 ClosestOnSegment(Vector3 a, Vector3 b, Vector3 p)
{
    Vector3 ab = b - a;
    float t = Mathf.Clamp01(Vector3.Dot(p - a, ab) / ab.sqrMagnitude);
    return a + ab * t;
}
```

Mouse-on-ground picking in a top-down 3D game = ray from camera through mouse vs the ground plane.

## 13. Handy snippets

Not run — check before use.

```csharp
// Angle between two directions (degrees)
float angle = Vector3.Angle(a, b);             // 0..180
float signed = Vector2.SignedAngle(a2, b2);    // -180..180 (2D)

// Direction from an angle (2D)
Vector2 dir = new(Mathf.Cos(rad), Mathf.Sin(rad));

// Wrap an angle to -180..180
float Wrap(float deg) => Mathf.Repeat(deg + 180f, 360f) - 180f;

// Reflect a bouncing ball
velocity = Vector3.Reflect(velocity, hit.normal);

// Random point in a circle (uniform)
Vector2 p = Random.insideUnitCircle * radius;

// Sine bob for pickups
transform.position = basePos + Vector3.up * Mathf.Sin(Time.time * 3f) * 0.15f;
```

Random-distribution tips: uniform point in a circle needs `sqrt(random)` for the radius (`r = R * sqrt(u)`), otherwise points cluster in the centre. For "random but fair" drops, use a shuffle bag (deck) rather than independent rolls. Weighted picks: sum weights, roll `0..sum`, walk the list.

## 14. Number sense: units and magnitudes per engine

| Thing | Godot 2D | Unity 2D (100 PPU) | Unreal | Roblox |
|---|---|---|---|---|
| 1 "unit" | 1 pixel | 1 m = 100 px | 1 cm | 1 stud ≈ 0.28 m |
| Typical walk speed | 150–320 px/s | 1.5–3.2 u/s | 600 cm/s (CMC default `MaxWalkSpeed`) | 16 studs/s (`Humanoid.WalkSpeed`) |
| Gravity | 980 px/s² default 2D | -9.81 u/s² | -980 cm/s² | 196.2 studs/s² |
| Float precision trouble starts | ~100,000 px from origin | ~100,000 u (visible jitter in 3D at ~10 km) | Large World Coordinates (doubles) since UE 5.0 | ~10,000+ studs (**unverified** exact) |

A 32-bit float has about 7 significant digits. At 100,000 units from the origin, the smallest step is roughly 0.008 units, so slow movement and physics contacts start to jitter. Keep worlds near the origin, shift the origin for huge worlds (floating origin), or use an engine with double-precision builds (Godot can be compiled with `precision=double`; Unreal 5 uses Large World Coordinates by default).

## 15. Picking the right interpolation tool

| You want | Use | Not |
|---|---|---|
| Fixed duration A → B with a shape | Tween / `Lerp(a, b, Ease(t))` with `t = elapsed / duration` | Per-frame `lerp(x, target, 0.1)` |
| Chase a moving target, no overshoot | Exponential decay (`1 - exp(-k*dt)`) or critically damped spring | Linear `MoveTowards` (stops abruptly) |
| Chase with momentum and a little overshoot | Under-damped spring | Elastic easing (fixed duration, ignores target movement) |
| Constant speed | `MoveTowards` / `move_toward` | Lerp (slows down as it approaches) |
| Rotation | Slerp / `RotateTowards` / `rotate_toward` | Lerping Euler angles |
| Colour | Lerp in linear space, or OKLab for UI gradients | Lerping sRGB values for large hue shifts (muddy midpoints) |

## Worked example

**Goal:** three small maths features for Orb Rush ([[Build a Small Game Start to Finish in Godot]]) that use most of this note: an **orb magnet** (frame-rate-independent smoothing and squared distances), **score popups that fly to the HUD** (world-to-screen conversion plus a Bezier arc with easing), and a **dasher that leads its target** (solving the intercept quadratic).

### 1. Orb magnet (GDScript)

Orbs within 90 px drift toward the player, faster the closer they are. Squared distance avoids a square root for every orb every tick; the exponential factor makes it behave the same at 60 and 240 Hz.

Not run — check before use.

```gdscript
# additions to orb.gd
@export var magnet_radius := 90.0
@export var magnet_half_life := 0.18      # seconds to close half the gap at full pull
var _player: Node2D

func _physics_process(delta: float) -> void:
	if _player == null:
		_player = get_tree().get_first_node_in_group("player") as Node2D
		if _player == null: return
	var to_player := _player.global_position - global_position
	var d2 := to_player.length_squared()
	if d2 > magnet_radius * magnet_radius or d2 < 1.0:
		return
	var pull := 1.0 - sqrt(d2) / magnet_radius            # 0 at the edge, 1 at the player
	var k := 1.0 - exp(-0.693 / magnet_half_life * delta * pull)
	global_position += to_player * k
```

### 2. "+30" popups that arc to the score label (GDScript)

The orb lives in world space (moved by `Camera2D` and shake); the score label lives on a `CanvasLayer` in screen space. Convert once at spawn with `get_global_transform_with_canvas()`, then animate entirely in screen space so camera shake does not drag the popup around.

Not run — check before use.

```gdscript
# scripts/score_popup.gd  (Label on the HUD CanvasLayer; HUD spawns one per orb_collected signal)
extends Label
var _p0: Vector2
var _p1: Vector2
var _p2: Vector2
var _t := 0.0
const DURATION := 0.55

func launch(world_node_pos: Vector2, world_ref: CanvasItem, target: Control, points: int) -> void:
	text = "+%d" % points
	# world -> screen: apply the canvas (camera) transform of any world CanvasItem
	_p0 = world_ref.get_global_transform_with_canvas() * world_ref.to_local(world_node_pos)
	_p2 = target.global_position + target.size * 0.5
	var mid := (_p0 + _p2) * 0.5
	var side := (_p2 - _p0).orthogonal().normalized() * 120.0     # bend the arc sideways
	_p1 = mid + side + Vector2(0, -80)
	global_position = _p0

func _process(delta: float) -> void:
	_t += delta / DURATION
	var e := _ease_in_cubic(clampf(_t, 0.0, 1.0))                  # slow start, fast arrival
	var u := 1.0 - e
	global_position = u * u * _p0 + 2.0 * u * e * _p1 + e * e * _p2 - size * 0.5
	scale = Vector2.ONE * lerpf(1.3, 0.7, e)
	if _t >= 1.0:
		queue_free()

func _ease_in_cubic(x: float) -> float:
	return x * x * x
```

`orthogonal()` returns the vector rotated 90°, so the arc bends to one side; flip the sign at random for variety. For many popups at once, pool the labels ([[Game Programming Patterns]]).

### 3. Dasher that leads the player (C#, then GDScript)

The intercept problem: the target is at relative position `D` moving with velocity `V`; the dasher charges at speed `s`. Find the smallest `t > 0` with `|D + V t| = s t`. Squaring gives `(V·V − s²) t² + 2 (D·V) t + D·D = 0`.

Not run — check before use.

```csharp
// Intercept.cs - shared helper (Unity or Godot C#)
public static class Intercept
{
    // Returns the time to intercept, or -1 if the target cannot be caught.
    public static float Time(System.Numerics.Vector2 d, System.Numerics.Vector2 v, float speed)
    {
        float a = System.Numerics.Vector2.Dot(v, v) - speed * speed;
        float b = 2f * System.Numerics.Vector2.Dot(d, v);
        float c = System.Numerics.Vector2.Dot(d, d);
        if (System.MathF.Abs(a) < 1e-6f)                 // same speed: linear equation
            return b < 0f ? -c / b : -1f;
        float disc = b * b - 4f * a * c;
        if (disc < 0f) return -1f;
        float sq = System.MathF.Sqrt(disc);
        float t1 = (-b - sq) / (2f * a), t2 = (-b + sq) / (2f * a);
        float t = (t1 > 0f && t2 > 0f) ? System.MathF.Min(t1, t2) : System.MathF.Max(t1, t2);
        return t > 0f ? t : -1f;
    }
}
```

Not run — check before use.

```gdscript
# in enemy.gd, when the telegraph ends: aim where the player WILL be, but only partly
func _lead_dir(dash_speed: float, lead_amount: float = 0.6) -> Vector2:
	var p := target as CharacterBody2D
	var d := p.global_position - global_position
	var v := p.velocity
	var a := v.dot(v) - dash_speed * dash_speed
	var b := 2.0 * d.dot(v)
	var c := d.dot(d)
	var t := -1.0
	var disc := b * b - 4.0 * a * c
	if absf(a) > 0.000001 and disc >= 0.0:
		var sq := sqrt(disc)
		var t1 := (-b - sq) / (2.0 * a)
		var t2 := (-b + sq) / (2.0 * a)
		t = minf(t1, t2) if t1 > 0.0 and t2 > 0.0 else maxf(t1, t2)
	if t <= 0.0:
		return d.normalized()                              # cannot intercept: aim straight
	var aim := p.global_position + v * t * lead_amount     # lead_amount < 1 keeps it dodgeable
	return (aim - global_position).normalized()
```

Design note: perfect leading feels unfair, exactly like perfect homing. `lead_amount = 0.6` aims 60% of the way to the true intercept, so a player who keeps moving in a straight line gets caught, but one who changes direction during the telegraph escapes. That is the skill test you want.

**Check it works:** draw a debug line from the dasher to its aim point (`draw_line` in a `_draw()` on a debug node). Standing still, the line points at the player; running sideways, it points ahead of the player; at `lead_amount = 0` it always points straight at them.


## What great looks like (maths correctness checklist)

- [ ] **Frame-rate independent**: every smoothing, acceleration and timer behaves the same at 30, 60 and 144 fps (test by forcing `Engine.max_fps` / `Application.targetFrameRate`).
- [ ] **Units consistent**: one documented unit per quantity (px or m, seconds, radians internally, degrees only in UI and inspector).
- [ ] **No normalising zero vectors** (guard `length() > epsilon`); no `acos` of values outside −1..1 (clamp first).
- [ ] **Diagonal movement normalised** so it isn't 41% faster.
- [ ] **Balance numbers come from formulas** in one place (a Resource/ScriptableObject or spreadsheet export), not scattered literals.
- [ ] **Probabilities checked by simulation**: drop rates and crit chances verified over 100,000 simulated rolls in a test.
- [ ] **Progression curves plotted** before shipping (XP per level, time per level), and the late game doesn't need absurd grind.

## Balance maths

### Probability you'll actually use

| Question | Formula | Example |
|---|---|---|
| Chance of at least one success in *n* tries at chance *p* | `1 - (1 - p)^n` | 5% drop, 20 kills → 1 − 0.95²⁰ ≈ **64%** |
| Tries needed for a given confidence | `n = ln(1 - c) / ln(1 - p)` | 90% confidence of a 5% drop → ≈ **45** kills |
| Expected tries until first success | `1 / p` | 5% → 20 kills on average (but 36% of players need more than 20) |
| Expected damage with crits | `base × (1 + critChance × (critMult − 1))` | 100 dmg, 25% crit, ×2 → **125** average |
| Two independent events | `p1 × p2` | 30% proc × 50% hit = 15% |

The gap between "expected 20" and "36% of players need more than 20" is why pity timers and shuffle bags exist ([[Procedural Generation Recipes]] section 8).

### DPS and time-to-kill

```
DPS = damage_per_hit × hits_per_second × hit_chance × crit_factor
TTK (seconds) = ceil(target_HP / damage_after_armour) / hits_per_second
```

Design from TTK backwards: decide how long a basic enemy should survive (0.5–1.5 s in action games, 2–5 s for elites, 30–120 s for bosses), then pick HP from the player's expected DPS at that point in the game.

### Armour and damage reduction formulas

| Formula | Behaviour | Use |
|---|---|---|
| `dmg - armour` (flat) | Small hits can do 0 damage; huge swings | Simple games; clamp to a minimum of 1 |
| `dmg × 100 / (100 + armour)` | Diminishing returns; 100 armour = 50% reduction, 300 = 75%, never 100% | RPGs and ARPGs; easy to reason about ("each 100 armour = +100% effective HP") |
| `dmg × (1 - reduction%)` with a cap | Direct percent, capped (e.g. 75%) | Buffs and resistances |

Effective HP with the second formula: `EHP = HP × (1 + armour / 100)`. It grows linearly, which keeps armour stacking predictable.

### XP curves

| Curve | XP to reach level *L* (from *L−1*) | Feels like |
|---|---|---|
| Linear | `a × L` | Levels come steadily slower; good for short games |
| Polynomial | `a × L^b` (b = 1.5–2.5) | The common RPG/levelling choice; tune *b* |
| Exponential | `a × r^L` (r = 1.1–1.2) | Very steep late game; use for prestige/idle games with multipliers |

Pair the curve with income: if XP per minute also rises with level, time per level is what matters. Target time per level (rule of thumb): first levels 1–3 minutes, mid-game 10–20 minutes, near cap 30–60+ minutes in long games.

Not run — check before use (GDScript): print a table to tune in the console.

```gdscript
# xp_curve.gd - tool script or test
static func xp_for_level(level: int, a: float = 50.0, b: float = 1.8) -> int:
	return int(round(a * pow(level, b)))

static func print_table(max_level: int, xp_per_minute_at: Callable) -> void:
	var total := 0
	for lv in range(2, max_level + 1):
		var need := xp_for_level(lv)
		total += need
		var minutes := need / maxf(float(xp_per_minute_at.call(lv)), 0.001)
		print("L%2d need %6d total %8d  ~%.1f min" % [lv, need, total, minutes])

# Example: income grows 15% per level from 40 XP/min
# print_table(30, func(lv: int) -> float: return 40.0 * pow(1.15, lv - 1))
```

### Simulate before you trust

Not run — check before use (C#, works in a unit test or a console app).

```csharp
// Verify a 5% drop with a pity timer of 30 kills: distribution of kills needed
var rng = new Random(1234);
var counts = new int[31];
for (int player = 0; player < 100_000; player++)
{
    int kills = 0;
    while (true)
    {
        kills++;
        if (kills == 30 || rng.NextDouble() < 0.05) break;   // pity: guaranteed on kill 30
    }
    counts[kills]++;
}
double avg = Enumerable.Range(1, 30).Sum(k => (double)k * counts[k]) / 100_000;
Console.WriteLine($"average kills {avg:F2}, hit pity {100.0 * counts[30] / 100_000:F1}%");
// Expect ~15.7 average and ~22.6% reaching the pity timer (0.95^29 ≈ 0.226; values computed in Python 2026-12-01)
```

## Second worked example: the XP curve for a Discord levelling bot

**Goal:** a community Discord bot that gives XP for chatting with a cooldown, shows levels, and assigns role rewards — the same curve maths applied outside a game. Feature and abuse context: [[Discord Bot Features That Make a Great Bot]], [[Discord Bot Security, Permissions and Abuse Prevention]].

**Design numbers:** 15–25 XP per message (random, so spamming identical messages isn't rewarded more), one award per user per 60 s, curve `need(L) = 5L² + 50L + 100` (a widely used shape for chat-levelling bots; gentle at first, roughly quadratic later). At ~1 award/minute of active chat (avg 20 XP): level 5 after ≈ 1 hour of active chatting, level 20 after ≈ 20 hours, level 50 after ≈ 220 hours (about 9 days of non-stop active chat; checked with a quick Python sum on 2026-12-01).

Not run — check before use (TypeScript, Node.js 20+, discord.js 14; storage abstracted).

```typescript
// levels.ts
export const xpToNext = (level: number) => 5 * level * level + 50 * level + 100;

export function levelFromTotal(totalXp: number): { level: number; into: number; next: number } {
  let level = 0, remaining = totalXp;
  while (remaining >= xpToNext(level)) { remaining -= xpToNext(level); level++; }
  return { level, into: remaining, next: xpToNext(level) };
}

const COOLDOWN_MS = 60_000;
const lastAward = new Map<string, number>();            // `${guildId}:${userId}` -> timestamp

export async function onMessage(guildId: string, userId: string, content: string,
                                store: { addXp(g: string, u: string, xp: number): Promise<number> }) {
  if (content.trim().length < 3) return null;            // ignore "k", emojis-only spam
  const key = `${guildId}:${userId}`, now = Date.now();
  if (now - (lastAward.get(key) ?? 0) < COOLDOWN_MS) return null;
  lastAward.set(key, now);

  const gained = 15 + Math.floor(Math.random() * 11);    // 15–25
  const total = await store.addXp(guildId, userId, gained);   // atomic increment in the database
  const before = levelFromTotal(total - gained).level;
  const after = levelFromTotal(total).level;
  return after > before ? after : null;                  // caller announces level-up / grants role
}
```

**Edge cases:** the in-memory cooldown map resets on restart and isn't shared across shards (store the last award time in Redis or the database for multi-process bots: [[Discord Bot Architecture and Scaling]]); XP must be incremented atomically to avoid lost updates; role rewards need the bot's role above the reward roles; let server admins tune XP per message and the curve constants. **Check it works:** unit-test `levelFromTotal` at the boundaries (exactly `xpToNext(0)` XP → level 1 with 0 into the next), and simulate 10,000 messages from one user in an hour to confirm the cooldown caps XP at 60 awards.

## Common AI mistakes with game maths

| Mistake | Fix |
|---|---|
| `lerp(a, b, 0.1)` per frame for smoothing | `1 - exp(-k * delta)` or a spring |
| Mixing degrees and radians | Radians internally; convert at the inspector/UI edge |
| Euler-angle interpolation in 3D (gimbal flips) | Quaternion slerp / `Basis.slerp` / `Quaternion.Slerp` |
| `normalized()` on a zero vector | Check length first or use the engine's safe helpers |
| Unnormalised diagonal input | `Input.get_vector` (Godot) or clamp magnitude |
| Assumes "5% chance = guaranteed in 20 tries" | Use `1 - (1 - p)^n`; add pity timers for important drops |
| Balance constants scattered in scripts | One data asset with formulas; tables plotted |
| `acos(dot)` without clamping | `acos(clamp(dot, -1, 1))` |
| Floats compared with `==` | `is_equal_approx` / `Mathf.Approximately` or an epsilon |

## Pitfalls
- **Frame-rate-dependent lerp** (`lerp(a, b, 0.1)` each frame). Use the exp form or SmoothDamp.
- **Normalising a zero vector** → NaN (Unity returns zero; Godot returns zero with a warning in some cases). Check length first.
- **Comparing floats with `==`**. Use `Mathf.Approximately` / `is_equal_approx`.
- **Mixing degrees and radians.** Unity `Mathf.Sin` takes radians; `Quaternion.Euler` takes degrees. Godot's `rotation` is radians; `rotation_degrees` exists.
- **Forgetting handedness/Y-down** when porting code between engines.
- **Lerping Euler angles** across 359° → 0° spins the long way. Use `LerpAngle`/slerp.
- **Accumulating rotation error** by multiplying small quaternions every frame for cameras. Rebuild from yaw/pitch.
- **Screen shake that moves the HUD**. Shake the camera's offset, not the UI layer.

## Quick reference

| Need | Formula / API |
|---|---|
| Direction to target | `(b - a).normalized` |
| In FOV | `dot(forward, dirTo) > cos(halfAngle)` |
| Left/right | sign of `cross(forward, dirTo).y` (check handedness) |
| Smooth follow | `lerp(x, target, 1 - exp(-k*dt))`, `k = 0.693/halfLife` |
| Aim angle 2D | `atan2(dy, dx)` |
| Bounce | `v - 2*dot(v, n)*n` (`Reflect`) |
| Slide | `v - dot(v, n)*n` |
| Ease out | `1 - (1 - t)^3` |
| Shake amount | `trauma^2 * maxOffset * noise(t)` |
| Uniform disc point | `R * sqrt(u)` radius, `2π v` angle |

## FAQ

**Why does my smoothing feel different on a 144 Hz monitor?** You are using `lerp(a, b, constant)` per frame. Replace the constant with `1 - exp(-k * delta)`, where `k = 0.693 / half_life` (section 5).

**When do I need quaternions directly?** In 3D whenever you blend, interpolate or compose rotations. In 2D a single angle in radians is enough; Godot's `rotate_toward()` and Unity's `Mathf.MoveTowardsAngle` handle wrap-around.

**Should I compare distances with `length()` or `length_squared()`?** Squared for range checks and sorting (no square root); plain length when you need the actual distance for maths like the magnet's falloff.

**How do I convert between world and UI positions in Godot 2D?** World to screen: `node.get_global_transform_with_canvas().origin`; screen to world: `get_canvas_transform().affine_inverse() * screen_pos`. In 3D use `Camera3D.unproject_position()` and `project_ray_origin()/project_ray_normal()`.

**Why does Godot 2D use +Y down?** Screen and texture coordinates start top-left. Remember it when porting Unity 2D code: flip the sign of vertical velocities and jump impulses.

**Is the trauma shake from section 11 the same as in Orb Rush?** Yes, the walkthrough's `shake_camera.gd` is that pattern with the shake slider multiplier ([[Camera Systems]] covers other rigs).

**How do I make random spawn points feel fairer?** Use Poisson-disc sampling or "best of N candidates farthest from the player" instead of pure uniform random ([[Procedural Generation Recipes]], [[Algorithms for Games - Movement, Space and AI]]).

**Which C# vector type should shared code use?** `System.Numerics.Vector2/3` for engine-independent helpers (it is SIMD-friendly in .NET), then convert at the boundary to `UnityEngine.Vector2` or `Godot.Vector2`.

**How do I pick an XP curve?** Decide time per level at the start, middle and end of the game, then fit a polynomial `a × L^b` (b around 1.5–2.5) against your XP income and print the table (balance maths section).

**What armour formula should I use?** `damage × 100 / (100 + armour)` for most RPG-like games: diminishing returns, no immunity, and effective HP grows linearly with armour.

**How do I check a drop rate feels fair?** Simulate 100,000 players and look at the worst 10% (not the average); if they wait more than ~2–3× the average, add a pity timer.

## Unverified / changes fast
- Easing formulas are from memory of easings.net (the page did not render for my fetch); check visually.
- The SmoothDamp polynomial approximation constants follow the widely published Game Programming Gems version; Unity's internal code may differ slightly.

- The Discord levelling curve constants follow a common community pattern; time-to-level estimates assume one award per active minute.

## Real-world references
- [[Algorithms for Games - Movement, Space and AI]] — easing and springs, steering, collision tests, noise and seeded random, with code.
- [[Reading List - Books for App and Game Developers]] — "Real-Time Collision Detection" (Ericson) for intersection maths and "Game Feel" (Swink) for why the smoothing numbers matter.
- [[Talks, Courses and Channels Worth Your Time]] — GDC game feel talks, including the camera and juice talks that motivate the trauma shake.
- Red Blob Games — interactive explanations of grids, lines, curves and probability — https://www.redblobgames.com/
- Freya Holmér's math and spline material — https://www.youtube.com/@acegikmo
- Godot vector maths tutorial — https://docs.godotengine.org/en/stable/tutorials/math/vector_math.html
- Gaffer On Games, "Fix Your Timestep!" — https://gafferongames.com/post/fix_your_timestep/

- [[Discord Bot Features That Make a Great Bot]] — levelling features and expectations for the second worked example.

## Sources
- https://gafferongames.com/post/fix_your_timestep/ (slerp for orientations in interpolation)
- https://easings.net/ (curve names; formulas there were not readable by my fetch, so the formulas above are from memory: verify)
- Squirrel Eiserloh, "Juicing Your Cameras With Math", GDC 2016 (trauma-based shake; talk title from memory, **unverified** URL)
- https://docs.godotengine.org/en/stable/tutorials/math/vector_math.html (Godot vector maths, checked 2026-11 by memory of docs structure, **unverified** page content)

- Probability and expected-value formulas are standard results; armour formula `100/(100+armour)` is the widely used diminishing-returns form found in many RPGs and MOBAs (game-specific constants vary).

## Related
- [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]]
- [[Physics and Collision Basics]] · [[Game Programming Patterns]] · [[Procedural Generation Recipes]]
- [[Game Feel and Juice]] · [[Motion and Micro-interactions]]
- [[Camera Systems]] (full 2D/3D camera rigs, Cinemachine 3, split screen)
- [[Shaders and VFX Basics]] · [[Game Engines & Gamedev MOC]]
