---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, camera, godot, unity, unreal]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Game cameras in depth: 2D follow with camera windows, platform snapping, look-ahead and room limits; 3D third-person rigs with SpringArm3D, collision and lock-on; multi-target framing; starting numbers per genre; a priority-based camera director in GDScript; screen shake and kicks; split screen; Cinemachine 3 component map and C#; Godot Phantom Camera; Unreal spring arm; a Roblox over-the-shoulder camera; accessibility options, a quality bar and common AI mistakes."
use-when: ["building a 2D platformer or top-down camera that doesn't feel nauseating", "making a third-person orbit camera that doesn't clip through walls", "setting up Cinemachine 3 in Unity 6 or migrating from Cinemachine 2", "adding local co-op with a shared or split-screen camera", "adding screen shake, camera kicks and zoom punches", "switching cameras for cutscenes, rooms or lock-on"]
stack: [godot, gdscript, unity, csharp, cinemachine, unreal]
level: intermediate
verified: 2026-11-28
---

# Camera Systems

The camera decides what the player can see, so it decides how fair and how good the game feels. This note goes past the basic follow and trauma shake in [[Game Maths Essentials]] (section 11) into full camera rigs for 2D and 3D, Unity's Cinemachine 3, Godot's options, split screen, and the accessibility settings players expect. Juice context: [[Game Feel and Juice]].

> [!summary] TL;DR
> - **2D**: don't hard-lock the camera to the player. Use a **camera window** (deadzone), **look-ahead** in the facing/moving direction, **platform snapping** (vertical moves only when the player lands), smoothing with a half-life, and **limits per room**. Godot `Camera2D` has drag margins, smoothing and limits built in.
> - **3D third-person**: yaw node → pitch node → `SpringArm3D` (Godot) / `CinemachineOrbitalFollow` or `CinemachineThirdPersonFollow` + `CinemachineDeoccluder` (Unity) / `USpringArmComponent` (Unreal). Clamp pitch, smooth only the follow (never the mouse look), recentre gently.
> - **Unity**: use **Cinemachine 3** (`com.unity.cinemachine` 3.x, namespace `Unity.Cinemachine`): `CinemachineBrain` on the real camera, one `CinemachineCamera` per shot, switch by **priority**, shake with `CinemachineImpulseSource` + `CinemachineImpulseListener`. 2.x names (`CinemachineVirtualCamera`, `FreeLook`, `Transposer`, `Composer`, `Collider`) are gone.
> - **Godot**: `Camera2D`/`Camera3D` + your own scripts are enough for most games; the **Phantom Camera** add-on gives Cinemachine-style priority switching, follow modes and tweened blends.
> - **Shake**: trauma-based, noise not random, rotation more than position in 3D, and always a **shake slider** (plus FOV, head-bob and motion-blur toggles) ([[Accessibility Checklist]]).
> - **Split screen**: Godot `SubViewportContainer` + `SubViewport` per player (share `world_2d` for 2D); Unity `Camera.rect` or `PlayerInputManager` split-screen, with Cinemachine **output channels** per player.

## Use this note when
- Your camera feels jerky, sickening, or shows the wrong things.
- You need a third-person camera that handles walls, lock-on and controller input.
- You are setting up co-op (shared or split) cameras.
- Read instead: [[Game Maths Essentials]] (the smoothing and shake maths), [[Physics and Collision Basics]] (jitter from physics/render mismatch), [[Shaders and VFX Basics]] (post effects like vignette and chromatic aberration).

## 1. What a good camera does

| Goal | Technique |
|---|---|
| Show where the player is going | Look-ahead / forward focus, bias the frame toward movement |
| Show threats | Frame enemies, zoom out in fights, lock-on framing |
| Show landing spots | Lower the vertical bias when falling, look-down zones |
| Stay calm | Deadzone, smoothing, platform snapping, no rotation in 2D |
| Communicate impact | Shake, kick, zoom punch, hit-stop |
| Never clip or hide the player | Collision probe, fade occluders, push in |
| Respect comfort | Shake slider, FOV slider, no forced head-bob, steady horizon |

Itay Keren's GDC 2015 talk "Scroll Back: The Theory and Practice of Cameras in Side-Scrollers" catalogues the 2D techniques: position-locking, camera windows, platform snapping, forward focus, dual forward focus, cue/zone cameras, and region-based limits. It's the single best reference for 2D cameras.

## 2. Render timing and jitter

Most "camera jitter" is a timing mismatch: the player moves in physics ticks (60 Hz) while the screen refreshes at 144 Hz.
- **Godot**: enable *Physics → Common → Physics Interpolation* (4.3+ for 2D and 3D), move bodies in `_physics_process`, and let the camera follow the interpolated transform. `Camera2D.process_callback` should usually stay *Idle* (process) when interpolation is on.
- **Unity**: set `Rigidbody.interpolation = Interpolate`; update the camera in `LateUpdate` (Cinemachine's Brain does this; *Update Method: Smart Update* by default).
- **Unreal**: camera updates after movement in the tick group order; the spring arm has lag settings.
- **Pixel art**: snap the final camera position to whole pixels (Godot *Rendering → 2D → Snap 2D Transforms to Pixel*), or render at low resolution to a `SubViewport` and scale up.

## 3. 2D camera rig (Godot)

Built-in `Camera2D` features: `position_smoothing_enabled` + `position_smoothing_speed`, drag margins (`drag_horizontal_enabled`, `drag_left_margin`, etc.), `limit_left/top/right/bottom` + `limit_smoothed`, `zoom`, `offset`. Use them for simple games. For a platformer with platform snapping and look-ahead, a custom script gives more control.

Not run — check before use.

```gdscript
# platformer_camera.gd — Camera2D that is NOT a child of the player (put it in the level)
extends Camera2D

@export var target: CharacterBody2D
@export var window_size := Vector2(48, 32)       # half-extents of the deadzone, pixels
@export var look_ahead := 72.0                   # pixels toward facing direction
@export var look_ahead_half_life := 0.35
@export var follow_half_life := 0.10
@export var fall_look_down := 48.0               # extra framing below while falling fast
@export var fall_speed_threshold := 500.0

var _focus := Vector2.ZERO        # the point the camera wants to centre
var _ahead := 0.0
var _ground_y := 0.0              # last landed height (platform snapping)

func _ready() -> void:
	if target:
		_focus = target.global_position
		_ground_y = target.global_position.y
		global_position = _focus

func _process(delta: float) -> void:
	if target == null: return
	var p := target.global_position

	# 1. Horizontal camera window: only move when the player pushes the edge
	if p.x > _focus.x + window_size.x: _focus.x = p.x - window_size.x
	elif p.x < _focus.x - window_size.x: _focus.x = p.x + window_size.x

	# 2. Platform snapping: track vertical position only when grounded,
	#    or when the player leaves the vertical window (big falls/climbs)
	if target.is_on_floor():
		_ground_y = p.y
	var desired_y := _ground_y
	if absf(p.y - _ground_y) > window_size.y * 3.0:
		desired_y = p.y
	if target.velocity.y > fall_speed_threshold:
		desired_y = p.y + fall_look_down
	_focus.y = desired_y

	# 3. Look-ahead toward velocity (eased so turning around doesn't whip)
	var dir := signf(target.velocity.x) if absf(target.velocity.x) > 20.0 else signf(_ahead)
	_ahead = lerpf(_ahead, dir * look_ahead, _k(look_ahead_half_life, delta))

	# 4. Smooth follow with a half-life (frame-rate independent)
	var goal := _focus + Vector2(_ahead, 0)
	global_position = global_position.lerp(goal, _k(follow_half_life, delta))

func _k(half_life: float, delta: float) -> float:
	return 1.0 - exp(-0.693147 / maxf(half_life, 0.0001) * delta)

# Called by RoomZone areas when the player enters a room
func set_room(rect: Rect2) -> void:
	limit_left = int(rect.position.x)
	limit_top = int(rect.position.y)
	limit_right = int(rect.end.x)
	limit_bottom = int(rect.end.y)
	limit_smoothed = true
```

Room zones (Celeste/Hollow Knight style): an `Area2D` per room with a `CollisionShape2D` rectangle; on `body_entered` call `camera.set_room(rect)`. For a "flick-screen" transition, briefly pause the player, tween the camera to the new room, then resume.

### Top-down and multi-target framing
Top-down: smaller deadzone, look-ahead toward the **aim** direction (mouse or right stick) rather than velocity, capped at ~25% of screen width. Co-op on one screen: centre on the bounds of all players and zoom to fit.

Not run — check before use.

```gdscript
# group_camera.gd — keeps several targets on screen (local co-op, boss fights)
extends Camera2D

@export var margin := Vector2(160, 120)    # pixels of padding around the group
@export var min_zoom := 0.5                # most zoomed out
@export var max_zoom := 1.5                # most zoomed in
@export var half_life := 0.25

func _process(delta: float) -> void:
	var targets := get_tree().get_nodes_in_group("camera_targets")
	if targets.is_empty(): return
	var r := Rect2((targets[0] as Node2D).global_position, Vector2.ZERO)
	for t in targets:
		r = r.expand((t as Node2D).global_position)
	r = r.grow_individual(margin.x, margin.y, margin.x, margin.y)
	var view := get_viewport_rect().size
	var z := minf(view.x / r.size.x, view.y / r.size.y)
	z = clampf(z, min_zoom, max_zoom)
	var k := 1.0 - exp(-0.693147 / half_life * delta)
	global_position = global_position.lerp(r.get_center(), k)
	zoom = zoom.lerp(Vector2(z, z), k)
```

When players drift too far apart even at `min_zoom`, either tether them (invisible walls at the screen edge), teleport stragglers, or switch to split screen (section 7).

## 4. 3D third-person rig (Godot)

Node layout:

Not run — check before use (scene layout, not code).

```text
Player (CharacterBody3D)
CameraRig (Node3D, top level, follows player)      <- yaw
└── Pitch (Node3D)                                  <- pitch
    └── SpringArm3D (spring_length 4, margin 0.2, collision_mask = World)
        └── Camera3D
```

`SpringArm3D` casts its shape (or a ray) from its origin backward and shortens to avoid walls; exclude the player with `add_excluded_object(player.get_rid())`. Give it a small `SphereShape3D` (radius ~0.3) so the camera doesn't peek through thin walls.

Not run — check before use.

```gdscript
# third_person_rig.gd — on CameraRig (set as top_level so it doesn't inherit player rotation)
extends Node3D

@export var player: CharacterBody3D
@export var height := 1.6
@export var mouse_sensitivity := 0.0025        # radians per pixel
@export var stick_speed := 3.0                 # radians per second at full tilt
@export var pitch_min := deg_to_rad(-60.0)
@export var pitch_max := deg_to_rad(35.0)
@export var follow_half_life := 0.06
@export var recentre_delay := 2.5              # seconds without camera input
@export var recentre_speed := 1.5
@export var shoulder_offset := 0.6
var invert_y := false                          # expose in settings
var lock_target: Node3D = null

@onready var pitch_node: Node3D = $Pitch
@onready var arm: SpringArm3D = $Pitch/SpringArm3D
@onready var cam: Camera3D = $Pitch/SpringArm3D/Camera3D
var _idle := 0.0

func _ready() -> void:
	top_level = true
	arm.add_excluded_object(player.get_rid())
	arm.position.x = shoulder_offset
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		_look(-event.relative.x * mouse_sensitivity, -event.relative.y * mouse_sensitivity)
	if event.is_action_pressed("swap_shoulder"):
		create_tween().tween_property(arm, "position:x", -arm.position.x, 0.2)

func _process(delta: float) -> void:
	# controller look (raw, no smoothing: smoothing look input feels laggy)
	var stick := Input.get_vector("look_left", "look_right", "look_up", "look_down")
	if stick.length() > 0.0:
		var curved := stick * stick.length()           # response curve: fine aim near centre
		_look(-curved.x * stick_speed * delta, -curved.y * stick_speed * delta)

	# follow the player smoothly (position only)
	var goal := player.global_position + Vector3.UP * height
	global_position = global_position.lerp(goal, 1.0 - exp(-0.693147 / follow_half_life * delta))

	if lock_target:
		_face_lock_target(delta)
	else:
		_idle += delta
		var moving := Vector2(player.velocity.x, player.velocity.z).length() > 1.0
		if _idle > recentre_delay and moving:
			var behind := atan2(-player.velocity.x, -player.velocity.z)
			rotation.y = rotate_toward(rotation.y, behind, recentre_speed * delta)

func _look(yaw: float, pitch: float) -> void:
	_idle = 0.0
	if invert_y: pitch = -pitch
	rotation.y += yaw
	pitch_node.rotation.x = clampf(pitch_node.rotation.x + pitch, pitch_min, pitch_max)

func _face_lock_target(delta: float) -> void:
	# frame the midpoint between player and target
	var to := lock_target.global_position - global_position
	var yaw := atan2(-to.x, -to.z)
	rotation.y = rotate_toward(rotation.y, yaw, 6.0 * delta)
	var flat := Vector2(to.x, to.z).length()
	var want_pitch := clampf(-atan2(to.y, flat) * 0.5, pitch_min, pitch_max)
	pitch_node.rotation.x = lerp_angle(pitch_node.rotation.x, want_pitch, 1.0 - exp(-8.0 * delta))

# Player movement should be relative to the camera's yaw:
func camera_basis_flat() -> Basis:
	return Basis(Vector3.UP, rotation.y)
```

In the player: `var dir := rig.camera_basis_flat() * Vector3(input.x, 0, input.y)`.

Extras worth adding: **FOV kick** on sprint (tween `cam.fov` +8°), **occluder fade** (raycast player→camera, set a dither/transparency uniform on hit meshes), **camera-relative input lock** during transitions so "forward" doesn't flip when the camera swings.

### Phantom Camera (Godot add-on)
Phantom Camera (by ramokz, MIT, Asset Library) adds `PhantomCamera2D`/`PhantomCamera3D` nodes and a `PhantomCameraHost` under your real camera. Each phantom camera has a **priority**; the highest becomes active and the host tweens between them (duration, transition and ease per camera). Follow modes include Glued, Simple, Group, Path, Framed (deadzone) and Third Person (spring arm), plus look-at modes. Good for cutscenes and room-based switching without writing a camera manager. Version and API names change between releases (**unverified** current version; check the GitHub README).

## 5. Unity Cinemachine 3

Install `com.unity.cinemachine` (3.x for Unity 6; 3.1 docs current when checked). The real `Camera` gets a `CinemachineBrain`; you create `CinemachineCamera` objects (GameObject → Cinemachine menu) and the brain renders whichever is live, blending between them.

### Component map (Cinemachine 3 names, 2.x name in brackets)

| Slot | Components |
|---|---|
| Camera | `CinemachineCamera` (`CinemachineVirtualCamera`, `CinemachineFreeLook`) |
| Position Control | `CinemachineFollow` (Transposer), `CinemachineOrbitalFollow` (Orbital Transposer / FreeLook orbits), `CinemachinePositionComposer` (Framing Transposer), `CinemachineThirdPersonFollow` (3rd Person Follow), `CinemachineHardLockToTarget`, `CinemachineSplineDolly` (Tracked Dolly) |
| Rotation Control | `CinemachineRotationComposer` (Composer), `CinemachineHardLookAt`, `CinemachinePanTilt` (POV), `CinemachineRotateWithFollowTarget` |
| Noise | `CinemachineBasicMultiChannelPerlin` (handheld wobble) |
| Extensions | `CinemachineDeoccluder` (Collider), `CinemachineDecollider`, `CinemachineConfiner2D`, `CinemachineConfiner3D`, `CinemachineFollowZoom`, `CinemachineGroupFraming`, `CinemachineThirdPersonAim`, `CinemachineImpulseListener` |
| Input | `CinemachineInputAxisController` (reads Input System actions for orbit axes) |
| Managers | `CinemachineStateDrivenCamera`, `CinemachineClearShot`, `CinemachineSequencerCamera` (Blend List), `CinemachineMixingCamera` |
| Targets | `CinemachineTargetGroup` (multi-target), Tracking Target + optional Look At Target on the camera |
| Shake | `CinemachineImpulseSource` / `CinemachineCollisionImpulseSource` + listener |

Recipes:
- **2D platformer**: CinemachineCamera (orthographic lens) + `CinemachinePositionComposer` (dead zone, lookahead time, damping) + `CinemachineConfiner2D` (bounding `PolygonCollider2D` per room).
- **Third-person orbit**: `CinemachineOrbitalFollow` (Three Ring orbit) + `CinemachineRotationComposer` + `CinemachineInputAxisController` + `CinemachineDeoccluder`.
- **Over-the-shoulder shooter**: `CinemachineThirdPersonFollow` (shoulder offset, camera side, built-in collision) + `CinemachineThirdPersonAim`; rotate the follow target from code.
- **Co-op**: `CinemachineTargetGroup` + `CinemachineGroupFraming`.

Not run — check before use. (Cinemachine 3 API names from the 3.x docs/upgrade guide; the `Priority` and impulse member names are **unverified** in detail.)

```csharp
using Unity.Cinemachine;
using UnityEngine;

public class CameraDirector : MonoBehaviour
{
    [SerializeField] CinemachineCamera gameplayCam;
    [SerializeField] CinemachineCamera aimCam;       // tighter shoulder cam
    [SerializeField] CinemachineCamera bossIntroCam;
    [SerializeField] CinemachineImpulseSource impulse;
    [SerializeField] float baseFov = 60f;

    void Start() => SetLive(gameplayCam);

    public void SetAiming(bool aiming) => SetLive(aiming ? aimCam : gameplayCam);

    public void PlayBossIntro(float seconds)
    {
        SetLive(bossIntroCam);
        Invoke(nameof(BackToGameplay), seconds);
    }
    void BackToGameplay() => SetLive(gameplayCam);

    void SetLive(CinemachineCamera cam)
    {
        // Highest priority wins; the Brain blends using its Default Blend or a Custom Blends asset
        gameplayCam.Priority = 0; aimCam.Priority = 0; bossIntroCam.Priority = 0;
        cam.Priority = 10;
        // Alternative in CM3: cam.Prioritize();
    }

    // Call on hits/explosions. Add a CinemachineImpulseListener to each CinemachineCamera.
    public void Shake(float force)
    {
        float scaled = force * Settings.ShakeScale;      // accessibility slider 0..1
        if (scaled > 0f) impulse.GenerateImpulseWithForce(scaled);
    }

    public void SprintFov(bool sprinting)
    {
        var lens = gameplayCam.Lens;
        lens.FieldOfView = Mathf.Lerp(lens.FieldOfView, baseFov + (sprinting ? 8f : 0f), 0.15f);
        gameplayCam.Lens = lens;
    }
}

public static class Settings { public static float ShakeScale = 1f; }
```

Migration from 2.x: the package includes an upgrader (Cinemachine → Upgrade Project to CM3, wording **unverified**), but scripts that reference old types need manual edits; the namespace changed from `Cinemachine` to `Unity.Cinemachine`.

## 6. Unreal

- `USpringArmComponent` (TargetArmLength, bDoCollisionTest, ProbeSize, bEnableCameraLag/CameraLagSpeed, bUsePawnControlRotation) + `UCameraComponent` on the Character; the third-person template is a working example.
- `APlayerCameraManager` owns view targets; `APlayerController::SetViewTargetWithBlend()` switches cameras with a blend time.
- Shakes: subclass `UCameraShakeBase` with a pattern (Perlin noise, wave oscillator) and call `PlayerController->ClientStartCameraShake(ShakeClass, Scale)`.
- The **Gameplay Cameras** plugin (camera rigs as assets) appeared as experimental in 5.5+ (**unverified** status in 5.7/5.8).

Not run — check before use.

```cpp
// In your ACharacter subclass constructor (UE5)
#include "GameFramework/SpringArmComponent.h"
#include "Camera/CameraComponent.h"

AMyCharacter::AMyCharacter()
{
    CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
    CameraBoom->SetupAttachment(RootComponent);
    CameraBoom->TargetArmLength = 400.f;
    CameraBoom->SocketOffset = FVector(0.f, 60.f, 60.f);   // shoulder offset
    CameraBoom->bUsePawnControlRotation = true;            // orbit with controller
    CameraBoom->bDoCollisionTest = true;
    CameraBoom->ProbeSize = 12.f;
    CameraBoom->bEnableCameraLag = true;
    CameraBoom->CameraLagSpeed = 12.f;

    FollowCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("FollowCamera"));
    FollowCamera->SetupAttachment(CameraBoom, USpringArmComponent::SocketName);
    FollowCamera->bUsePawnControlRotation = false;

    bUseControllerRotationYaw = false;  // character turns toward movement instead
}
```

## 7. Screen shake, kicks and punches

Trauma shake maths is in [[Game Maths Essentials]]; the Orb Rush camera in [[Build a Small Game Start to Finish in Godot]] is a working 2D example. Extra rules:
- **3D**: rotational shake (small pitch/yaw/roll) reads as impact; positional shake in 3D mostly looks like the camera is broken. Keep roll tiny (under 2°).
- **Directional kick**: push the camera 4–10 px away from the hit direction and spring back; more informative than random shake.
- **Zoom punch**: zoom in 3–5% for 0.1 s on big hits or kills.
- **Hit-stop** (freeze 40–100 ms) often does more than shake.
- Shake the **camera offset**, never the camera's follow target or the world.
- Budget: a big explosion is about 0.6–0.8 trauma; pickups 0.05–0.15; constant shake is noise.

## 8. Split screen

**Godot 2D**: each player gets a `SubViewportContainer` (stretch on) → `SubViewport` → `Camera2D`. 2D cameras in sub-viewports only see the world if you share it: `sub_viewport.world_2d = get_viewport().world_2d`. Put the level in the main scene tree once.

**Godot 3D**: a `SubViewport` without `own_world_3d` renders the same `World3D` as its parent, so a `Camera3D` inside each sub-viewport just works (**unverified** for all 4.x versions; set `world_3d` explicitly if not).

Not run — check before use.

```gdscript
# split_screen.gd — root Control (full rect) with an HBoxContainer of two SubViewportContainers
extends Control

@export var players: Array[Node2D] = []
@onready var views: Array[SubViewport] = [$H/Left/SubViewport, $H/Right/SubViewport]

func _ready() -> void:
	var world := get_tree().root.world_2d
	for i in views.size():
		views[i].world_2d = world                  # share the one 2D world
		views[i].handle_input_locally = false
		var cam := views[i].get_node("Camera2D") as Camera2D
		cam.enabled = true
		cam.set_meta("target", players[i])

func _process(_delta: float) -> void:
	for v in views:
		var cam := v.get_node("Camera2D") as Camera2D
		var t := cam.get_meta("target") as Node2D
		if t: cam.global_position = t.global_position
```

**Unity**: set each player camera's `Camera.rect` (for example `(0,0,0.5,1)` and `(0.5,0,0.5,1)`), or use `PlayerInputManager` with *Split-Screen* enabled to do it automatically as players join. With Cinemachine 3, give each player's brain and cameras a different **Output Channel** so each brain only listens to its own cameras. Separate `AudioListener`: keep only one.

Performance: every viewport renders the scene again; halve shadow distance and resolution scale in split mode ([[Performance and Profiling in Engines]]).

Dynamic (Voronoi) split screen, which merges when players are close (LEGO games style), is a shader trick on top of two viewports; only worth it for a co-op-first game.

## 9. Camera accessibility and settings

Offer in settings ([[Save Systems and Settings Menus]]):
- Screen shake slider (0–100%), with 0 meaning none at all.
- Field of view slider (3D): 60–110 horizontal for PC; default 70–80.
- Separate invert X and invert Y; separate mouse and stick sensitivity; stick response curve.
- Camera bob, motion blur, chromatic aberration and film grain toggles.
- Auto-recentre on/off; lock-on toggle vs hold.
- Reduce flashing (pairs with hit flashes in [[Shaders and VFX Basics]]).

## Decision guide

| If | Then |
|---|---|
| Simple 2D game | `Camera2D` with smoothing, drag margins and limits |
| Precision platformer | Custom script: window + platform snapping + look-ahead + room limits |
| Top-down shooter | Aim-biased look-ahead, small deadzone, kicks on firing |
| Local co-op, one screen | Group framing with zoom limits; tether players |
| Local co-op, big levels | Split screen |
| Unity, any 3D | Cinemachine 3 rather than custom code |
| Godot, many cutscenes or camera switches | Phantom Camera add-on |
| Third-person action | Yaw/pitch rig + spring arm + lock-on + recentre |
| First-person | Camera on the head pivot, no smoothing on look, optional head bob off by default |

## Worked example

**Goal:** upgrade the Orb Rush camera ([[Build a Small Game Start to Finish in Godot]] section 8) for a "big arena" mode where the arena is 2560×1440 (four screens) instead of one. The camera must follow the player with a small deadzone, bias toward the **nearest orb** so players can see where to go, respect arena **limits**, and add a **directional kick** on death and a **zoom punch** at combo milestones, all scaled by the existing shake slider. It keeps the trauma shake from the original by composing everything into `offset` and `zoom`.

Not run — check before use.

```gdscript
# scripts/arena_camera.gd  (replaces shake_camera.gd on the Camera2D; NOT a child of the player)
extends Camera2D

@export var target: Node2D
@export var arena := Rect2(0, 0, 2560, 1440)
@export var deadzone := Vector2(40, 30)            # half-extents, px
@export var follow_half_life := 0.12
@export var orb_bias := 0.25                       # 0 = ignore orbs, 0.5 = halfway to nearest orb
@export var orb_bias_max := 220.0                  # px cap so the player never leaves the screen
@export var bias_half_life := 0.4

var trauma := 0.0
var _focus := Vector2.ZERO
var _bias := Vector2.ZERO
var _kick := Vector2.ZERO
var _kick_vel := Vector2.ZERO
var _zoom_punch := 0.0
var _noise := FastNoiseLite.new()
var _t := 0.0

func _ready() -> void:
	limit_left = int(arena.position.x); limit_top = int(arena.position.y)
	limit_right = int(arena.end.x);     limit_bottom = int(arena.end.y)
	position_smoothing_enabled = false             # we smooth ourselves
	if target: _focus = target.global_position; global_position = _focus
	Events.orb_collected.connect(_on_orb)
	Events.player_died.connect(_on_died)

func _shake_scale() -> float:
	return float(Saves.get_setting("shake", 1.0))

func _on_orb(_p: Vector2, _pts: int, combo: int) -> void:
	add_trauma(0.08 + minf(combo, 10) * 0.01)
	if combo > 0 and combo % 5 == 0:
		_zoom_punch = 0.05 * _shake_scale()        # 5% zoom-in at combo 5, 10, 15...

func _on_died(pos: Vector2) -> void:
	add_trauma(0.7)
	var nearest := _nearest_enemy(pos)
	if nearest:                                    # kick AWAY from what killed you
		_kick_vel = (pos - nearest.global_position).normalized() * 900.0 * _shake_scale()

func add_trauma(a: float) -> void:
	trauma = minf(trauma + a * _shake_scale(), 1.0)

func _process(delta: float) -> void:
	if target == null: return
	var p := target.global_position
	# 1. deadzone (camera window)
	if p.x > _focus.x + deadzone.x: _focus.x = p.x - deadzone.x
	elif p.x < _focus.x - deadzone.x: _focus.x = p.x + deadzone.x
	if p.y > _focus.y + deadzone.y: _focus.y = p.y - deadzone.y
	elif p.y < _focus.y - deadzone.y: _focus.y = p.y + deadzone.y
	# 2. bias toward nearest orb, smoothed slowly so it never whips
	var want_bias := Vector2.ZERO
	var orb := _nearest_in_group("orbs", p)
	if orb:
		want_bias = ((orb.global_position - p) * orb_bias).limit_length(orb_bias_max)
	_bias = _bias.lerp(want_bias, _k(bias_half_life, delta))
	# 3. smooth follow
	global_position = global_position.lerp(_focus + _bias, _k(follow_half_life, delta))
	# 4. directional kick: under-damped spring back to zero
	var accel := -260.0 * _kick - 22.0 * _kick_vel
	_kick_vel += accel * delta
	_kick += _kick_vel * delta
	# 5. trauma shake (noise), composed with the kick
	_t += delta * 80.0
	trauma = maxf(trauma - 1.6 * delta, 0.0)
	var s := trauma * trauma
	offset = _kick + Vector2(_noise.get_noise_2d(_t, 0), _noise.get_noise_2d(0, _t)) * 18.0 * s
	# 6. zoom punch decays back to 1.0
	_zoom_punch = move_toward(_zoom_punch, 0.0, 0.25 * delta)
	zoom = Vector2.ONE * (1.0 + _zoom_punch)

func _k(half_life: float, delta: float) -> float:
	return 1.0 - exp(-0.693147 / maxf(half_life, 0.0001) * delta)

func _nearest_in_group(group: String, from: Vector2) -> Node2D:
	var best: Node2D = null
	var best_d := INF
	for n in get_tree().get_nodes_in_group(group):
		var d := from.distance_squared_to((n as Node2D).global_position)
		if d < best_d: best_d = d; best = n
	return best

func _nearest_enemy(from: Vector2) -> Node2D:
	return _nearest_in_group("enemies", from)
```

Why each piece:
- **Deadzone 40×30 px** stops micro-movements from scrolling the screen, which matters more in a top-down game where the player constantly jinks.
- **Orb bias** is the top-down version of look-ahead: frame where the player wants to go. Capped at 220 px so a far orb never pushes the player off-screen on a 1280×720 view (half-height is 360 px).
- **Limits** keep the walls on screen edges instead of showing void; Godot's `limit_*` clamps after `offset`, so shake near a wall is reduced automatically (**unverified** exact order in 4.7; if shake pushes past limits, clamp `offset` yourself).
- **Kick** uses an under-damped spring (stiffness 260, damping 22) from [[Game Maths Essentials]] section 6 for a single readable bounce.
- **Zoom punch** respects the same slider; with shake at 0 the camera is fully calm.

**Check it works:** with shake at 100%, a death produces one strong push away from the killer plus noise; at 0% the camera only follows. Collect five orbs within the combo window and the view zooms in slightly and eases back over ~0.2 s. Stand next to a wall: no area outside the arena should be visible.


## What great looks like (camera acceptance checklist)

- [ ] **Player never loses sight of what matters**: upcoming hazards in the movement direction are on screen at least 0.5–1 s before contact.
- [ ] **No nausea triggers by default**: no constant small jitter, smoothing doesn't overshoot, shake is bounded and adjustable, head-bob/motion blur off or optional.
- [ ] **Never inside walls**: 3D cameras collide or fade occluders; no frame shows the inside of geometry.
- [ ] **Stable when idle**: with no input the camera settles completely (no drifting or micro-oscillation).
- [ ] **Smooth at any frame rate**: camera updates after physics with interpolation; no stutter at 144 Hz or when the frame rate dips.
- [ ] **Transitions are readable**: room/cutscene blends 0.3–1.0 s with ease in-out; hard cuts only on purpose.
- [ ] **Settings**: shake amount, FOV (3D), camera speed/sensitivity separately for mouse and stick, invert X/Y, head-bob toggle.

## Starting numbers by genre

| Parameter | 2D platformer | Top-down action | 3D third-person action | First-person |
|---|---|---|---|---|
| Dead zone / window | 10–20% of screen width, 15–25% height (vertical snaps on landing) | 5–10% around the player | n/a (orbit) | none |
| Look-ahead | 15–25% of screen width in move/facing direction, eased over 0.3–0.5 s | 10–20% towards aim or movement | small offset to the side (over-the-shoulder 0.3–0.6 m) | none |
| Follow smoothing half-life | 0.08–0.15 s horizontal, 0.15–0.3 s vertical | 0.05–0.12 s | 0.05–0.1 s position, **no smoothing on look input** | none |
| Distance / zoom | Show 8–12 tiles ahead | Show ~1.5–2× enemy sight range | 3–5 m boom, shorter in tight spaces | — |
| FOV | — | — | 60–75° vertical, slider 60–100 | 70–90° (horizontal 90–110° on PC), slider |
| Pitch clamp | — | — | −40° to +70° | −89° to +89° |
| Shake max | 6–12 px translation | 6–12 px | 1–3° rotation + small translation | 0.5–2° rotation |
| Transition between rooms/shots | 0.3–0.5 s | 0.3 s | 0.5–1.0 s | — |

## A priority-based camera director (Godot 4.7, no add-on)

For rooms, cutscenes and lock-on you want several "virtual cameras" and one real camera that blends to whichever has the highest priority, like Cinemachine or Phantom Camera, in about 60 lines.

Not run — check before use.

```gdscript
# virtual_cam_2d.gd - place Marker2D-like nodes; the director reads them
class_name VirtualCam2D
extends Node2D

@export var priority := 0
@export var zoom := Vector2.ONE
@export var follow: Node2D                    # optional: track a node instead of this position
@export var blend_time := 0.5

func _enter_tree() -> void:
	add_to_group(&"virtual_cams")

func target_position() -> Vector2:
	return follow.global_position if is_instance_valid(follow) else global_position
```

```gdscript
# camera_director.gd - on the real Camera2D
extends Camera2D

var _active: VirtualCam2D
var _blend_from_pos := Vector2.ZERO
var _blend_from_zoom := Vector2.ONE
var _blend_t := 1.0
var _blend_time := 0.5

func _ready() -> void:
	process_callback = Camera2D.CAMERA2D_PROCESS_PHYSICS   # update in step with physics + interpolation

func _physics_process(delta: float) -> void:
	var best := _highest_priority()
	if best != _active and best != null:
		_blend_from_pos = global_position
		_blend_from_zoom = zoom
		_blend_t = 0.0
		_blend_time = maxf(best.blend_time, 0.001)
		_active = best
	if _active == null:
		return
	_blend_t = minf(_blend_t + delta / _blend_time, 1.0)
	var k := _ease_in_out(_blend_t)
	global_position = _blend_from_pos.lerp(_active.target_position(), k)
	zoom = _blend_from_zoom.lerp(_active.zoom, k)

func _highest_priority() -> VirtualCam2D:
	var best: VirtualCam2D = null
	for n in get_tree().get_nodes_in_group(&"virtual_cams"):
		var v := n as VirtualCam2D
		if v and v.is_visible_in_tree() and (best == null or v.priority > best.priority):
			best = v
	return best

static func _ease_in_out(t: float) -> float:
	return t * t * (3.0 - 2.0 * t)                       # smoothstep
```

Usage: a gameplay `VirtualCam2D` follows the player at priority 10; a room trigger shows a fixed room camera at 20 while the player is inside; a cutscene enables a camera at 100, then hides it to return. Once blending finishes, `target_position()` still updates each frame, so following continues. Add your follow script's dead zone and look-ahead to the gameplay camera's `target_position()` rather than to the director. (With many cameras, cache the group list on change instead of reading it every physics frame.)

## Second worked example: an over-the-shoulder camera in a Roblox game

**Goal:** a third-person shooter-style camera for a Roblox experience: shoulder offset, mouse-locked aim, shoulder swap, and collision so the camera never goes inside walls, while keeping Roblox's mobile controls usable. Roblox camera basics: the default `PlayerModule` camera works for most games; custom cameras set `Camera.CameraType = Scriptable` and update every frame on `RenderStepped` (client only). Visual/UI context: [[Roblox UI References]].

Not run — check before use (Luau, `--!strict`, LocalScript in `StarterPlayerScripts`).

```lua
--!strict
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ContextActionService = game:GetService("ContextActionService")

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera

local DISTANCE = 9            -- studs behind
local SHOULDER = 2.5          -- studs to the side
local HEIGHT = 2              -- studs above root
local SENS = 0.25             -- degrees per mouse pixel (expose as a setting)
local PITCH_MIN, PITCH_MAX = -60, 70

local yaw, pitch, side = 0, 0, 1
local params = RaycastParams.new()
params.FilterType = Enum.RaycastFilterType.Exclude

local function onCharacter(char: Model)
	params.FilterDescendantsInstances = { char }
	camera.CameraType = Enum.CameraType.Scriptable
	UserInputService.MouseBehavior = Enum.MouseBehavior.LockCenter
	local humanoid = char:WaitForChild("Humanoid") :: Humanoid
	humanoid.AutoRotate = false                      -- we face the camera direction ourselves
end
player.CharacterAdded:Connect(onCharacter)
if player.Character then onCharacter(player.Character) end

UserInputService.InputChanged:Connect(function(input, processed)
	if processed then return end
	if input.UserInputType == Enum.UserInputType.MouseMovement then
		yaw -= input.Delta.X * SENS
		pitch = math.clamp(pitch - input.Delta.Y * SENS, PITCH_MIN, PITCH_MAX)
	end
end)

ContextActionService:BindAction("SwapShoulder", function(_, state)
	if state == Enum.UserInputState.Begin then side = -side end
	return Enum.ContextActionResult.Sink
end, true, Enum.KeyCode.Q, Enum.KeyCode.ButtonL3)

RunService:BindToRenderStep("ShoulderCam", Enum.RenderPriority.Camera.Value + 1, function()
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not root then return end

	local rot = CFrame.Angles(0, math.rad(yaw), 0) * CFrame.Angles(math.rad(pitch), 0, 0)
	local pivot = root.Position + Vector3.new(0, HEIGHT, 0)
	local desired = pivot + rot:VectorToWorldSpace(Vector3.new(SHOULDER * side, 0, DISTANCE))

	-- collision: pull the camera in front of whatever is between pivot and desired position
	local hit = workspace:Raycast(pivot, desired - pivot, params)
	local camPos = if hit then hit.Position + hit.Normal * 0.3 else desired

	camera.CFrame = CFrame.lookAt(camPos, camPos + rot.LookVector)   -- look forward (-Z) along the aim
	-- face the character towards the camera's yaw
	root.CFrame = CFrame.new(root.Position) * CFrame.Angles(0, math.rad(yaw), 0)
end)
```

**Edge cases:** on touch devices `MouseBehavior.LockCenter` doesn't apply, so read `TouchPan`/thumbstick input for yaw and pitch, and keep the right side of the screen free for aiming; gamepad needs `Thumbstick2` handling with a dead zone; setting the root CFrame every frame fights Roblox physics on slopes, so a production version should use an `AlignOrientation` constraint instead; restore `CameraType = Custom` and unlock the mouse when menus open. **Check it works:** walk into a corner with the camera behind a wall (camera stays in front of the wall), swap shoulders with Q, and open a menu (cursor appears, camera stops reading mouse movement).

## Common AI mistakes with cameras

| Mistake | Fix |
|---|---|
| Camera hard-parented to the player with no smoothing or window | Dead zone + look-ahead + smoothing (2D); spring arm (3D) |
| Smooths mouse look | Never smooth look input; smooth the follow position only |
| Updates the camera in `_process` while the player moves in `_physics_process` | Same update phase + physics interpolation |
| `lerp(a, b, 0.1)` every frame for smoothing | Frame-rate dependent; use `lerp(a, b, 1 - exp(-k * delta))` or a half-life ([[Game Maths Essentials]] section 6) |
| Random shake offsets each frame | Noise-based trauma shake with decay and a settings multiplier |
| Cinemachine 2 class names in Unity 6 projects | Cinemachine 3: `CinemachineCamera`, `CinemachineFollow`, `CinemachineRotationComposer`, `CinemachineDeoccluder` |
| No collision on a 3D camera | Spring arm / deoccluder / raycast pull-in |
| FOV fixed at 60° on PC | FOV slider; wider defaults for first-person PC |

## Pitfalls
- **Camera as a child of the player**: inherits every jitter and rotation; use a separate node that follows.
- **Smoothing mouse look**: feels like input lag. Smooth position, not rotation input.
- **Lerp with a constant factor** (`lerp(a, b, 0.1)`) is frame-rate dependent; use `1 - exp(-k * delta)`.
- **No limits**: the camera shows outside the level.
- **Vertical camera following every jump**: nauseating; use platform snapping.
- **Spring arm hitting the player's own collider**: exclude the player.
- **Shake with no off switch**: accessibility fail and a common review complaint.
- **Cinemachine 2 tutorials in Unity 6**: class names differ; check the 3.x docs.
- **Two AudioListeners** in split screen: Unity warns every frame.

## Checklist
- [ ] Camera follows interpolated positions (no stutter at 144 Hz).
- [ ] Deadzone/look-ahead tuned with real players.
- [ ] Limits or confiners per room.
- [ ] 3D camera never clips through walls; player never hidden.
- [ ] Lock-on and recentre tested with a controller.
- [ ] Shake slider, FOV slider, invert and sensitivity in settings.
- [ ] Split screen tested at 1280×800 (Steam Deck) for text size.

## FAQ

**Should the camera be a child of the player?** No. Make it a sibling that follows, so you control smoothing, limits and shake separately (pitfalls above).

**Built-in `Camera2D` smoothing or my own?** Built-in (`position_smoothing_enabled`, drag margins, limits) for simple games; your own script when you need platform snapping, target bias or kicks. Don't use both at once.

**How strong should screen shake be by default?** Small: pickups 0.05–0.15 trauma, big hits 0.6–0.8, with a 0–100% slider where 0 means none (section 7, [[Accessibility Checklist]]).

**Cinemachine 2 or 3 in Unity 6?** Cinemachine 3 (`Unity.Cinemachine` namespace). 2.x class names such as `CinemachineVirtualCamera` and `FreeLook` are replaced (section 5).

**Why does my camera stutter at 144 Hz but not 60 Hz?** Physics/render mismatch. Enable physics interpolation (Godot) or Rigidbody interpolation (Unity) and update the camera after movement (section 2).

**How do I stop a 3D camera going through walls?** `SpringArm3D` (Godot), `CinemachineDeoccluder` or `CinemachineThirdPersonFollow`'s collision (Unity), `USpringArmComponent` with `bDoCollisionTest` (Unreal), each with a small probe radius and the player excluded.

**When is split screen better than one shared camera?** When players regularly need to be more than one screen apart even at the most zoomed-out level that keeps text readable. Otherwise shared framing is cheaper and more social (section 8).

**Does the camera need to change for web builds?** Not the logic, but test zoom levels at the itch.io embed size, which is often smaller than fullscreen.

**What FOV should a PC game use?** Third-person: about 60–75° vertical by default; first-person: about 90–110° horizontal on PC with a slider. Narrow FOVs on large monitors cause motion sickness for some players.

**How do I switch cameras for rooms and cutscenes without an add-on?** A priority-based director: several virtual cameras, the real camera blends to the highest priority (section above). Phantom Camera (Godot) and Cinemachine (Unity) do the same with more options.

**Can I make a custom camera in Roblox?** Yes: set the camera to `Scriptable` and update it in `BindToRenderStep` on the client; keep the default camera for games that don't need a special view, because it already handles mobile and gamepad well.

## Unverified / changes fast
- Cinemachine 3 member names for `Priority`, `Prioritize()`, `GenerateImpulseWithForce`, and the upgrader menu wording.
- Phantom Camera version, follow mode names and API.
- Godot 3D `SubViewport` world sharing default across 4.x.
- Unreal Gameplay Cameras plugin status.
- Unity `PlayerInputManager` split-screen options in the current Input System version.

- Genre starting numbers are practitioner ranges; tune per game and test with players prone to motion sickness.
- Roblox camera/mouse-lock behaviour on new input systems and devices.

## Real-world references
- [[Talks, Courses and Channels Worth Your Time]] — GDC game feel talks; Itay Keren's "Scroll Back" (GDC 2015) and Squirrel Eiserloh's camera maths talk are the two classic camera references.
- [[Algorithms for Games - Movement, Space and AI]] — fixed timestep with interpolation and spring/easing code used by every rig above.
- [[Reference Repos - Godot, Unity and Indie Games]] — the Godot TPS demo and GDQuest third-person controller have production-style 3D camera rigs.
- Cinemachine 3 manual — https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/index.html
- Godot `Camera2D` class reference — https://docs.godotengine.org/en/stable/classes/class_camera2d.html
- Phantom Camera add-on — https://github.com/ramokz/phantom-camera

- Roblox Creator Hub, Camera scripting — https://create.roblox.com/docs/workspace/cameras

## Sources
- https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/whats-new.html (Cinemachine 3 changes; checked 2026-11 via search)
- https://docs.unity3d.com/Packages/com.unity.cinemachine@3.0/manual/CinemachineUpgradeFrom2.html (2.x → 3.x name mapping, e.g. Transposer → CinemachineFollow, Orbital Transposer → CinemachineOrbitalFollow; checked 2026-11 via search)
- https://unity.com/blog/engine-platform/see-whats-new-with-cinemachine-3 (Unity blog, CM3 redesign with Unity 6; checked 2026-11 via search)
- Itay Keren, "Scroll Back: The Theory and Practice of Cameras in Side-Scrollers", GDC 2015 (2D camera taxonomy; from memory, **unverified** URL)
- https://docs.godotengine.org/en/stable/classes/class_springarm3d.html and class_camera2d.html (Godot camera APIs; from memory, **unverified**)
- https://github.com/ramokz/phantom-camera (Phantom Camera; from memory, **unverified**)

- Roblox Creator Hub, `Camera`, `RunService:BindToRenderStep`, `UserInputService.MouseBehavior` (API names from documentation knowledge; not re-fetched 2026-12-01)

## Related
- [[Cutscenes and Camera Scripting in Roblox]]
- [[Game Feel Implementation in Godot, Unity and Unreal]] — feedback director with hit-stop, shake, flash and rumble code per engine
- [[Game Maths Essentials]] · [[Game Feel and Juice]] · [[Physics and Collision Basics]]
- [[Tilemaps and Level Design Workflow]] · [[Animation in Engines]] · [[Multiplayer Netcode]]
- [[Accessibility Checklist]] · [[Save Systems and Settings Menus]] · [[Performance and Profiling in Engines]]
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Unreal Engine 5 Overview]] · [[Game Engines & Gamedev MOC]]
