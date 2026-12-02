---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, animation, godot, unity, unreal]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Character and object animation in Godot 4.6/4.7, Unity 6 and Unreal 5: AnimationPlayer vs AnimationTree, Animator state machines, blend spaces, layers and masks, root motion, the Godot 4.6 IK framework, Unity IK and Animation Rigging, 2D skeletal and cut-out animation, attack frame data (startup/active/recovery) and cancel windows, blend-time numbers, procedural lean and squash in GDScript, a Rive state-machine example for mobile UI, a quality bar and common AI mistakes."
use-when: ["setting up a locomotion state machine with idle, walk, run, jump and attack", "deciding between root motion and code-driven movement", "adding foot IK, look-at or aim IK to a 3D character", "rigging a 2D character with bones instead of frame-by-frame sprites", "syncing hitboxes, sounds and VFX to animation frames", "porting an animation setup between Godot, Unity and Unreal"]
stack: [godot, gdscript, unity, csharp, unreal]
level: intermediate
verified: 2026-11-28
---

# Animation in Engines

How to drive character animation in the three engines this vault covers: what each node or component does, how to wire a locomotion state machine, when to use root motion, how inverse kinematics (IK) works now that Godot 4.6 brought it back, and how 2D skeletal rigs fit in. Movement code lives in [[Physics and Collision Basics]]; state machine theory in [[State Machines for Apps and Games]]; feel and timing in [[Game Feel and Juice]].

> [!summary] TL;DR
> - **Godot**: use `AnimationPlayer` for clips and simple one-shot sequences; add an `AnimationTree` (root = `AnimationNodeStateMachine` or `AnimationNodeBlendTree`) once a character has more than ~3 states or needs blending. Drive it with `parameters/...` paths and `AnimationNodeStateMachinePlayback.travel()`.
> - **Unity**: `Animator` + Animator Controller; parameters (Float/Int/Bool/Trigger), Blend Trees for locomotion, Layers + Avatar Masks for upper-body actions, `OnAnimatorMove` for root motion, `OnAnimatorIK` or the **Animation Rigging** package for IK. Cache parameter hashes with `Animator.StringToHash`.
> - **Root motion** for melee, climbing, cutscene-like moves where foot sliding is obvious; **code-driven (in-place) movement** for platformers, shooters, anything that must feel instantly responsive. Many games mix: in-place locomotion, root-motion attacks.
> - **Godot 4.6 IK**: new `IKModifier3D` family on top of `SkeletonModifier3D`: `TwoBoneIK3D` and `SplineIK3D` (deterministic), `FABRIK3D`, `CCDIK3D`, `JacobianIK3D` (iterative). Plus `LookAtModifier3D` (4.4), `SpringBoneSimulator3D` (4.5), `BoneTwistDisperser3D` and `LimitAngularVelocityModifier3D` (4.6). Docs were still "in progress" at release, so check class reference property names.
> - **2D**: frame-by-frame (`AnimatedSprite2D`/`SpriteFrames`) is simplest and reads best at small sizes; skeletal 2D (`Skeleton2D` + `Bone2D` + weighted `Polygon2D`, Unity 2D Animation, or Spine) saves art time for large, many-animation characters.
> - Put gameplay events (hitbox on/off, footstep, VFX) on the animation timeline (Godot method tracks, Unity Animation Events, Unreal Anim Notifies) so timing survives clip edits.

## Use this note when
- You are building a character that walks, runs, jumps, attacks and gets hit, and need the animation graph.
- You need foot planting on slopes, a head that looks at things, or arms that aim a weapon.
- You are deciding between sprite sheets and a bone rig for a 2D game.
- Read instead: [[Shaders and VFX Basics]] (vertex animation, dissolve, flash), [[Game UI Implementation in Engines]] (UI tweens), [[Godot 4 Crash Course]] section 10 (tweens for simple motion), [[3D Modelling & Blender for Roblox]] (rigging and exporting from Blender).

## 1. The building blocks, side by side

| Concept | Godot 4.6/4.7 | Unity 6 | Unreal 5.7/5.8 |
|---|---|---|---|
| A clip | `Animation` resource inside an `AnimationLibrary` | `AnimationClip` (`.anim` or inside FBX) | `UAnimSequence` |
| Plays clips | `AnimationPlayer` (an `AnimationMixer`) | `Animator` (or legacy `Animation`) | Skeletal Mesh Component + Anim Blueprint |
| Graph / state machine | `AnimationTree` with `AnimationNodeStateMachine`, `AnimationNodeBlendTree` | Animator Controller (states, transitions, sub-state machines) | Anim Blueprint AnimGraph + State Machines |
| Blend by a value | `AnimationNodeBlendSpace1D/2D` | Blend Tree (1D, 2D Simple/Freeform Directional, Freeform Cartesian, Direct) | Blend Space / Blend Space 1D |
| Partial-body overlay | `AnimationNodeBlend2`/`OneShot` with bone filters | Layers + Avatar Mask (Override/Additive) | Layered Blend per Bone, Slots |
| One-shot action | `AnimationNodeOneShot` | Trigger + transition, or a separate layer | Anim Montage |
| Root motion | `AnimationMixer.root_motion_track` + `get_root_motion_position()` | Apply Root Motion + `OnAnimatorMove` | Root Motion from Everything / Montages Only |
| Timed events | Method call tracks, signals | Animation Events | Anim Notifies / Notify States |
| IK | `IKModifier3D` family (4.6), `LookAtModifier3D` | `OnAnimatorIK` (Humanoid), Animation Rigging package | Control Rig, IK Rig, Full Body IK, Two Bone IK node |
| Retarget | `BoneMap` + `SkeletonProfileHumanoid` at import, `RetargetModifier3D` | Humanoid Avatar (Mecanim retarget) | IK Rig + IK Retargeter |
| Procedural secondary motion | `SpringBoneSimulator3D` (4.5) | Animation Rigging Damped Transform, or physics | AnimDynamics, Rigid Body node, Chaos cloth |

## 2. Godot: AnimationPlayer first

`AnimationPlayer` animates **any property of any node** (position, modulate, a shader uniform, a `CollisionShape2D`'s `disabled`), plus method call tracks, audio tracks and Bezier curves. That makes it the tool for doors, UI intros, boss patterns and cutscenes, not only characters.

Key facts:
- Animations live in `AnimationLibrary` resources; the default library has the empty name, so a clip is `"run"`, while a clip in library `combat` is `"combat/slash"`.
- `play("run", custom_blend := 0.15)` cross-fades; `queue("idle")` chains; `animation_finished(name)` signals when a non-looping clip ends.
- Set **Callback Mode Process** to *Physics* when the animation moves collision shapes or must line up with `_physics_process` gameplay.
- Imported 3D models: open the import dock (Advanced Import Settings) to set loop modes, split clips, and save animations to external `.res` files so re-import does not wipe your method tracks. **Tip:** keep gameplay tracks (method calls, hitbox toggles) in a separate library or use the "Keep Custom Tracks" import option (exact option name **unverified** for 4.7).

## 3. Godot: AnimationTree state machine

Add `AnimationTree` as a sibling of `AnimationPlayer`, set `anim_player` to it, set `tree_root` to a new `AnimationNodeStateMachine`, and tick `active`.

Typical graph for a 3D action character:

Not run — check before use (graph layout, not code).

```text
StateMachine (root)
├── Locomotion   (BlendSpace1D: 0 idle, 0.5 walk, 1.0 run)  [or BlendSpace2D for strafing]
├── Jump         (Animation "jump_start" -> auto-advance -> Fall)
├── Fall         (Animation "fall", loop)
├── Land         (Animation "land", auto-advance -> Locomotion)
├── Attack1/2/3  (Animations, combo chain)
└── Hit, Death
```

Transitions (`AnimationNodeStateMachineTransition`) have:
- `switch_mode`: Immediate, Sync, or At End.
- `advance_mode`: Disabled, Enabled (only via `travel()`), or Auto (fires when its condition or expression is true).
- `advance_condition`: a bool exposed as `parameters/conditions/<name>`.
- `advance_expression`: a GDScript expression evaluated against `advance_expression_base_node` (for example `is_on_floor() and velocity.y >= 0`).
- `xfade_time` and an optional `xfade_curve`.

Driving it from code uses string paths; get them exactly right (the inspector shows the path when you hover a parameter).

Not run — check before use.

```gdscript
# character_animator.gd  — attach to the CharacterBody3D that owns AnimationTree
extends CharacterBody3D

@onready var tree: AnimationTree = $AnimationTree
@onready var playback: AnimationNodeStateMachinePlayback = tree.get("parameters/playback")

@export var walk_speed := 2.5
@export var run_speed := 6.0
var _was_on_floor := true
var _combo_step := 0
var _combo_window := false     # opened/closed by method tracks in the attack clips

func _physics_process(delta: float) -> void:
	# ... your movement code sets velocity and calls move_and_slide() ...
	_update_animation()

func _update_animation() -> void:
	var planar := Vector2(velocity.x, velocity.z).length()
	# 0 = idle, 0.5 = walk, 1 = run
	var blend := 0.0
	if planar > 0.1:
		blend = remap(clampf(planar, 0.0, run_speed), 0.0, run_speed, 0.0, 1.0)
	# smooth the blend so stopping doesn't snap
	var current: float = tree.get("parameters/Locomotion/blend_position")
	tree.set("parameters/Locomotion/blend_position", lerpf(current, blend, 0.2))

	var on_floor := is_on_floor()
	if not on_floor and velocity.y > 0.5 and playback.get_current_node() != "Jump":
		playback.travel("Jump")
	elif not on_floor and velocity.y <= 0.0 and playback.get_current_node() == "Locomotion":
		playback.travel("Fall")
	elif on_floor and not _was_on_floor:
		playback.travel("Land")
	_was_on_floor = on_floor

func attack() -> void:
	var node := playback.get_current_node()
	if node.begins_with("Attack") and not _combo_window:
		return                                   # mid-swing, not cancellable yet
	_combo_step = (_combo_step % 3) + 1 if node.begins_with("Attack") else 1
	playback.travel("Attack%d" % _combo_step)

# Called by method call tracks inside the attack animations
func open_combo_window() -> void: _combo_window = true
func close_combo_window() -> void: _combo_window = false
func hitbox_on() -> void: $Hitbox/CollisionShape3D.disabled = false
func hitbox_off() -> void: $Hitbox/CollisionShape3D.disabled = true
```

Notes:
- `travel()` path-finds through the graph using allowed transitions; `start("State")` jumps directly (use for Death/Hit that must interrupt everything).
- For a one-shot overlay (reload while running), use a `BlendTree` root containing the state machine plus an `AnimationNodeOneShot`; fire it with `tree.set("parameters/Reload/request", AnimationNodeOneShot.ONE_SHOT_REQUEST_FIRE)`. Enable **filters** on the OneShot and tick only upper-body bones.
- Animation-driven state (hitbox windows) belongs on the clip timeline, not in timers, so editing the clip keeps everything in sync.

## 4. Root motion

Root motion means the animation, not your code, decides how far the character moves each frame. Feet never slide, but the character is less responsive and harder to tune.

| Use root motion | Use code-driven (in-place) |
|---|---|
| Melee lunges, dodges, vaults, climbing, finishing moves | Platformers, shooters, twitchy arcade movement |
| Mocap-heavy realistic characters | Stylised characters with snappy acceleration |
| NPCs with motion matching | Anything networked with client prediction ([[Multiplayer Netcode]]) |

**Godot**: set `AnimationTree.root_motion_track` to the root bone track (for example `Skeleton3D:Root`), then read deltas each physics frame. The official pattern (from the root motion docs; **unverified** for exact 4.7 API names) is:

Not run — check before use.

```gdscript
# root_motion_character.gd
extends CharacterBody3D
@onready var tree: AnimationTree = $AnimationTree

func _physics_process(delta: float) -> void:
	# rotate by the animation's root rotation this frame
	quaternion = quaternion * tree.get_root_motion_rotation()
	# convert the root translation into world-space velocity
	var rm_pos: Vector3 = tree.get_root_motion_position()
	var basis_q := tree.get_root_motion_rotation_accumulator().inverse() * quaternion
	velocity = (basis_q * rm_pos) / delta
	if not is_on_floor():
		velocity.y -= 9.8 * delta * 10.0      # keep gravity under your control
	move_and_slide()
```

**Unity**: tick *Apply Root Motion* on the Animator, or implement `OnAnimatorMove()` to take control (then Unity stops applying it automatically):

Not run — check before use.

```csharp
using UnityEngine;

[RequireComponent(typeof(Animator), typeof(CharacterController))]
public class RootMotionMover : MonoBehaviour
{
    [SerializeField] float gravity = -20f;
    Animator _anim;
    CharacterController _cc;
    float _vy;

    void Awake() { _anim = GetComponent<Animator>(); _cc = GetComponent<CharacterController>(); }

    // Called every frame the Animator evaluates, instead of auto-applying root motion
    void OnAnimatorMove()
    {
        Vector3 delta = _anim.deltaPosition;        // world-space this frame
        _vy = _cc.isGrounded ? -1f : _vy + gravity * Time.deltaTime;
        delta.y = _vy * Time.deltaTime;             // gravity from code, horizontal from animation
        _cc.Move(delta);
        transform.rotation *= _anim.deltaRotation;
    }
}
```

**Unreal**: in the Anim Sequence set *Enable Root Motion*; in the Anim Blueprint class defaults choose *Root Motion Mode* (Root Motion from Montages Only is the common default for in-place locomotion plus root-motion attacks). `CharacterMovementComponent` consumes it and replicates montage root motion.

## 5. Unity Animator: locomotion, layers and events

Setup checklist:
1. Import the FBX → Rig tab → **Humanoid** (for retargeting and built-in IK) or Generic (non-human, faster).
2. Create an Animator Controller; parameters `Speed` (Float), `Grounded` (Bool), `Jump` (Trigger), `Attack` (Trigger).
3. Base Layer: Blend Tree "Locomotion" (1D on `Speed`: idle 0, walk 2, run 6). Add Jump/Fall/Land states.
4. Untick **Has Exit Time** on transitions that must react instantly (idle → jump); keep it for "play to the end" transitions (land → locomotion).
5. Add an "UpperBody" layer with an **Avatar Mask** (arms, spine, head), weight 1, blending Override, for shooting or waving while running. Tick **IK Pass** on any layer that should call `OnAnimatorIK`.

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

public class PlayerAnimator : MonoBehaviour
{
    static readonly int SpeedHash    = Animator.StringToHash("Speed");
    static readonly int GroundedHash = Animator.StringToHash("Grounded");
    static readonly int JumpHash     = Animator.StringToHash("Jump");
    static readonly int AttackHash   = Animator.StringToHash("Attack");

    [SerializeField] Animator animator;
    [SerializeField] CharacterController controller;
    [SerializeField] Collider swordHitbox;
    [SerializeField] AudioSource footstepSource;
    [SerializeField] AudioClip[] footsteps;

    void Update()
    {
        Vector3 v = controller.velocity; v.y = 0f;
        // the damped overload smooths the value over ~0.1 s
        animator.SetFloat(SpeedHash, v.magnitude, 0.1f, Time.deltaTime);
        animator.SetBool(GroundedHash, controller.isGrounded);

        if (Keyboard.current.spaceKey.wasPressedThisFrame && controller.isGrounded)
            animator.SetTrigger(JumpHash);
        if (Mouse.current.leftButton.wasPressedThisFrame)
            animator.SetTrigger(AttackHash);
    }

    // ---- Animation Events (add on the clip timeline, function name must match) ----
    public void HitboxOn()  => swordHitbox.enabled = true;
    public void HitboxOff() => swordHitbox.enabled = false;
    public void Footstep()
    {
        if (footsteps.Length == 0) return;
        footstepSource.pitch = Random.Range(0.95f, 1.05f);
        footstepSource.PlayOneShot(footsteps[Random.Range(0, footsteps.Length)]);
    }
}
```

Pitfall: triggers stay set until consumed. If the attack can't happen right now, call `animator.ResetTrigger(AttackHash)` or you get a surprise attack later. For combos, consider an input buffer in code plus `animator.CrossFadeInFixedTime("Attack2", 0.1f)`, which is more predictable than trigger chains.

## 6. Inverse kinematics

Forward kinematics: rotate bones, the hand ends up somewhere. **IK**: say where the hand (or foot) must be, the solver rotates the chain. Common game uses:

| Use | Solver type | Godot 4.6 | Unity |
|---|---|---|---|
| Foot planting on slopes/stairs | Two-bone (thigh, shin) | `TwoBoneIK3D` | `OnAnimatorIK` foot goals, or Animation Rigging Two Bone IK Constraint |
| Head/eyes look at target | Single bone aim | `LookAtModifier3D` | `SetLookAtPosition`, Multi-Aim Constraint |
| Hand on weapon/door handle | Two-bone | `TwoBoneIK3D` | Two Bone IK Constraint |
| Tails, tentacles, spines | Chain | `FABRIK3D`, `CCDIK3D`, `SplineIK3D` | Chain IK Constraint |
| Robot arm reaching | Chain with limits | `JacobianIK3D` or `FABRIK3D` | Chain IK + custom |
| Hair, ears, antennae jiggle | Spring | `SpringBoneSimulator3D` | Damped Transform |

### Godot 4.6 IK framework (what is confirmed)
From the official 4.6 IK article (2026-01): `IKModifier3D` is the base, with `TwoBoneIK3D`, and `ChainIK3D` → `SplineIK3D` and `IterateIK3D` → `FABRIK3D`, `CCDIK3D`, `JacobianIK3D`. `TwoBoneIK3D` and `SplineIK3D` are always deterministic; `IterateIK3D` solvers have an option: non-deterministic mode carries state across frames and converges over time; deterministic mode may fall short with low iteration counts but gives the same answer for the same target, which matters for networking (only the target position needs syncing). `BoneConstraint3D` can now reference any `Node3D` as a target. `LimitAngularVelocityModifier3D` smooths the big jumps deterministic IK can produce.

How modifiers work: add them as **children of `Skeleton3D`**. They run in child order after the animation is applied, each modifying the pose, with an `influence` (0–1) and `active` flag inherited from `SkeletonModifier3D`. So order is: animation → twist/constraints → IK → angular velocity limit → spring bones.

Foot-plant recipe (Godot): a `RayCast3D` under each foot finds the ground; a `Marker3D` per foot is moved to the hit point; a `TwoBoneIK3D` per leg targets its marker with a knee pole/marker in front; lower the hips by the bigger of the two foot offsets so the higher foot can reach. Fade `influence` to 0 while airborne.

Not run — check before use. (Property names for targets on the IK nodes are **unverified**; set them in the inspector and keep this script for influence and markers.)

```gdscript
# foot_ik_driver.gd — attach to the character root. Skeleton3D has two TwoBoneIK3D children
# (LeftLegIK, RightLegIK) whose targets are set in the inspector to the two Marker3D nodes below.
extends Node3D

@export var skeleton: Skeleton3D
@export var left_ik: SkeletonModifier3D
@export var right_ik: SkeletonModifier3D
@export var left_ray: RayCast3D        # placed under the left foot, pointing down
@export var right_ray: RayCast3D
@export var left_target: Marker3D
@export var right_target: Marker3D
@export var hips_bone := "Hips"
@export var foot_height := 0.08        # ankle height above the sole
@export var blend_speed := 8.0

var _weight := 0.0
var _hip_offset := 0.0

func _physics_process(delta: float) -> void:
	var body := get_parent() as CharacterBody3D
	var grounded := body != null and body.is_on_floor()
	var moving := body != null and Vector2(body.velocity.x, body.velocity.z).length() > 0.3
	# plant feet when standing; let the animation run when moving fast or airborne
	var want := 1.0 if grounded and not moving else 0.0
	_weight = move_toward(_weight, want, blend_speed * delta)

	var drop_l := _place(left_ray, left_target)
	var drop_r := _place(right_ray, right_target)
	left_ik.influence = _weight
	right_ik.influence = _weight

	# lower the hips so the lower foot can reach the ground
	var target_offset := -maxf(drop_l, drop_r) * _weight
	_hip_offset = lerpf(_hip_offset, target_offset, 1.0 - exp(-12.0 * delta))
	var idx := skeleton.find_bone(hips_bone)
	if idx >= 0:
		var pose := skeleton.get_bone_pose_position(idx)
		skeleton.set_bone_pose_position(idx, pose + Vector3(0, _hip_offset, 0))

func _place(ray: RayCast3D, target: Marker3D) -> float:
	if not ray.is_colliding():
		return 0.0
	var hit := ray.get_collision_point()
	target.global_position = hit + Vector3.UP * foot_height
	# how far below the ray origin's rest height the ground is
	return maxf(ray.global_position.y - foot_height - hit.y - 0.5, 0.0)
```

(The `0.5` assumes the ray starts half a metre above the sole; adjust to your rig. Setting the hips pose every frame overrides the animation's hip height, so apply it after the AnimationTree updates, or do it with a `BoneConstraint3D`/custom `SkeletonModifier3D` instead.)

### Unity built-in Humanoid IK

Not run — check before use.

```csharp
using UnityEngine;

[RequireComponent(typeof(Animator))]
public class FootAndLookIK : MonoBehaviour
{
    [SerializeField] LayerMask ground;
    [SerializeField] float footOffset = 0.08f;
    [SerializeField] Transform lookTarget;
    [Range(0, 1)] public float ikWeight = 1f;
    Animator _anim;

    void Awake() => _anim = GetComponent<Animator>();

    // Needs "IK Pass" ticked on the layer
    void OnAnimatorIK(int layerIndex)
    {
        PlantFoot(AvatarIKGoal.LeftFoot);
        PlantFoot(AvatarIKGoal.RightFoot);

        if (lookTarget != null)
        {
            _anim.SetLookAtWeight(ikWeight, 0.2f, 0.8f, 1f, 0.5f); // weight, body, head, eyes, clamp
            _anim.SetLookAtPosition(lookTarget.position);
        }
    }

    void PlantFoot(AvatarIKGoal goal)
    {
        Vector3 footPos = _anim.GetIKPosition(goal);
        if (Physics.Raycast(footPos + Vector3.up * 0.5f, Vector3.down, out RaycastHit hit, 1.2f, ground))
        {
            _anim.SetIKPositionWeight(goal, ikWeight);
            _anim.SetIKRotationWeight(goal, ikWeight);
            _anim.SetIKPosition(goal, hit.point + Vector3.up * footOffset);
            Quaternion rot = Quaternion.FromToRotation(Vector3.up, hit.normal) * transform.rotation;
            _anim.SetIKRotation(goal, rot);
        }
        else
        {
            _anim.SetIKPositionWeight(goal, 0f);
            _anim.SetIKRotationWeight(goal, 0f);
        }
    }
}
```

For Generic rigs (creatures, robots) use the **Animation Rigging** package (`com.unity.animation.rigging`): a `Rig Builder` on the Animator, a `Rig` child, and constraints like `TwoBoneIKConstraint`, `MultiAimConstraint`, `ChainIKConstraint`, `DampedTransform`. Weights animate like any property.

**Unreal**: IK Rig asset defines goals and solvers (Full Body IK, Limb); use the Two Bone IK or Leg IK nodes in the AnimGraph, or Control Rig for procedural foot planting. Motion Matching (Pose Search plugin, production-ready around 5.4+, **unverified** status per version) is the high-end alternative to hand-built locomotion graphs.

## 7. 2D animation

| Approach | Tools | Good for | Watch out |
|---|---|---|---|
| Frame-by-frame | Aseprite → `AnimatedSprite2D`/`SpriteFrames` (Godot), Sprite animation clips (Unity) | Pixel art, small characters, maximum readability | Art cost grows per animation × direction |
| Cut-out (pieces + transforms) | `AnimationPlayer` on child `Sprite2D`s, Unity Animator on child sprites | Paper-doll, puppet look, many outfits | Joints show gaps unless you overlap pieces |
| Skeletal + mesh deform | Godot `Skeleton2D` + `Bone2D` + `Polygon2D` with weights; Unity 2D Animation (`SpriteSkin`, Skinning Editor) | Smooth, large hand-drawn characters | Rigging time; stiff look if under-animated |
| Spine / third-party | Spine runtimes (spine-godot, spine-unity) | Professional 2D studios, mesh FFD, skins | Spine editor licence required to use runtimes commercially (check current Spine licence terms) |

Godot 2D rig steps: draw parts in one texture → `Polygon2D` per part with UV and internal vertices → `Skeleton2D` with `Bone2D` chain → in each Polygon2D set *Skeleton* and paint weights in the UV editor → set rest pose → animate bone rotations in `AnimationPlayer`. Godot 2D IK uses `SkeletonModificationStack2D` (CCDIK, FABRIK, TwoBoneIK, LookAt); it has been marked experimental for a long time (**unverified** state in 4.7). Aseprite importers for Godot ("Aseprite Wizard" plugin) and Unity (built-in Aseprite Importer package in 2D tools) turn tags into clips automatically.

Pixel art tip: animate at a low frame rate (8–12 FPS) with held frames and use **anticipation → action → recovery** timing; smear frames sell speed better than more frames ([[Game Feel and Juice]]).

## Decision guide

| If | Then |
|---|---|
| Fewer than 4 states, no blending | `AnimationPlayer.play()` / `AnimatedSprite2D` from a code state machine |
| Locomotion with speed blending | Godot `BlendSpace1D` in an `AnimationTree`; Unity 1D Blend Tree |
| Strafing (8-way) | `BlendSpace2D` / 2D Freeform Directional |
| Shoot while running | Godot OneShot/Blend2 with bone filter; Unity layer + Avatar Mask; Unreal Layered Blend per Bone |
| Big melee moves look floaty | Root motion for those clips only |
| Networked game | In-place animation, code movement; animation follows replicated state |
| Feet float on slopes | Two-bone foot IK + hip drop |
| Large 2D characters, lots of moves | Skeletal 2D or Spine |
| Small pixel-art sprites | Frame-by-frame |

## Worked example

**Goal:** replace Orb Rush's shape-based player ([[Build a Small Game Start to Finish in Godot]] section 4) with an animated sprite character, and use the animation timeline for gameplay timing: a dash with **invulnerability frames** controlled by an `AnimationPlayer` track, a footstep-style "whoosh" via a method track, and a death animation that tells the game when it has finished. This is the "fewer than 4 states, no blending" row of the decision guide, so it uses `AnimatedSprite2D` + `AnimationPlayer` with a code state machine, not an `AnimationTree`.

### Scene

Not run — check before use (scene layout, not code).

```text
Player (CharacterBody2D, script player.gd)
├── Visual (Node2D)                  <- squash/stretch scales this, never the body
│   └── Sprite (AnimatedSprite2D)    <- SpriteFrames: idle (6 fps loop), move (10 fps loop), dash (1 frame), death (8 frames, 12 fps, no loop)
├── CollisionShape2D (circle r=12)
├── Hurtbox (Area2D, mask Enemy)
│   └── CollisionShape2D (circle r=10)
├── DashTrail (GPUParticles2D, emitting off)
└── Anim (AnimationPlayer)           <- clips "dash" (0.12 s) and "die" (0.7 s)
```

The `AnimationPlayer` clips do the timing-critical work:

| Clip | Track | Keys |
|---|---|---|
| `dash` (0.12 s) | `Hurtbox/CollisionShape2D:disabled` (discrete) | `true` at 0.00, `false` at 0.12 |
| `dash` | `DashTrail:emitting` | `true` at 0.00, `false` at 0.10 |
| `dash` | Method track on `Player` | `_on_dash_whoosh()` at 0.00 |
| `dash` | `Visual/Sprite:animation` | `"dash"` at 0.00 |
| `die` (0.7 s) | `Visual/Sprite:animation` | `"death"` at 0.00 |
| `die` | `Visual:modulate` | white at 0.0 → `#FF5A5F` at 0.1 → transparent at 0.7 |

Set the AnimationPlayer's **Callback Mode Process** to *Physics*, because the dash clip toggles a collision shape that must agree with `_physics_process` (section 2).

Not run — check before use.

```gdscript
# scripts/player.gd  (animated version; movement maths unchanged from the walkthrough)
extends CharacterBody2D

enum Look { IDLE, MOVE, DASH, DEAD }
@export var max_speed := 320.0
@export var accel := 2600.0
@export var friction := 2200.0
@export var dash_speed := 750.0
@export var dash_cooldown := 0.8

@onready var sprite: AnimatedSprite2D = $Visual/Sprite
@onready var anim: AnimationPlayer = $Anim
var _look := Look.IDLE
var _dash_cd := 0.0
var _alive := true

func _ready() -> void:
	$Hurtbox.body_entered.connect(_on_hurt)
	anim.animation_finished.connect(_on_anim_finished)
	sprite.play("idle")

func _physics_process(delta: float) -> void:
	if not _alive: return
	var input := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	_dash_cd = maxf(_dash_cd - delta, 0.0)
	var dashing := anim.current_animation == "dash"
	if Input.is_action_just_pressed("dash") and _dash_cd == 0.0 and input != Vector2.ZERO and not dashing:
		_dash_cd = dash_cooldown
		velocity = input.normalized() * dash_speed
		anim.play("dash")                       # the clip owns i-frames, trail and sound timing
		_set_look(Look.DASH)
	elif not dashing:
		var goal := input * max_speed
		var rate := accel if input != Vector2.ZERO else friction
		velocity = velocity.move_toward(goal, rate * delta)
		_set_look(Look.MOVE if velocity.length() > 30.0 else Look.IDLE)
	move_and_slide()
	if velocity.x != 0.0:
		sprite.flip_h = velocity.x < 0.0          # face movement; keep art facing right
	# animation speed follows movement speed so feet don't slide
	if _look == Look.MOVE:
		sprite.speed_scale = clampf(velocity.length() / max_speed, 0.5, 1.3)

func _set_look(l: Look) -> void:
	if l == _look: return
	_look = l
	match l:
		Look.IDLE: sprite.speed_scale = 1.0; sprite.play("idle")
		Look.MOVE: sprite.play("move")
		Look.DASH: pass                          # set by the "dash" clip's track
		Look.DEAD: pass

func _on_anim_finished(clip: StringName) -> void:
	if clip == &"dash":
		_set_look(Look.IDLE)                     # resume normal states next tick
	elif clip == &"die":
		Events.player_died.emit(global_position) # game over only AFTER the death reads

func _on_dash_whoosh() -> void:
	Audio.play("dash", randf_range(0.95, 1.1), -4.0)

func _on_hurt(body: Node2D) -> void:
	if not _alive or not body.is_in_group("enemies"): return
	_alive = false
	_set_look(Look.DEAD)
	velocity = Vector2.ZERO
	anim.play("die")
```

Design decisions worth copying:
- **I-frames live in the clip**, so tuning the dash length means dragging one key, and the invulnerable window can never drift from the visual.
- **`Events.player_died` fires when the death clip ends**, not on contact. Move the hit-stop and camera kick to the contact moment if you want instant feedback, and keep the game-over UI for the end of the clip. Watch out: `Game` currently stops spawning on `player_died`; enemies keep chasing for 0.7 s, which looks fine and reads as "caught".
- **`speed_scale` tied to velocity** is the 2D version of matching blend-space thresholds to clip speed (pitfall: foot sliding).
- If you add an `add_animation_library` for gameplay clips, keep `dash` and `die` in the default library so the names above stay unprefixed.

### Same idea in Unity (Animator + Animation Event)

Not run — check before use.

```csharp
// PlayerAnim.cs - Animator with states Idle, Move, Dash, Die; parameters Speed (float), Dash (trigger), Dead (bool)
using UnityEngine;

public class PlayerAnim : MonoBehaviour
{
    static readonly int SpeedHash = Animator.StringToHash("Speed");
    static readonly int DashHash  = Animator.StringToHash("Dash");
    static readonly int DeadHash  = Animator.StringToHash("Dead");
    [SerializeField] Animator animator;
    [SerializeField] Collider2D hurtbox;

    public void Tick(Vector2 velocity, float maxSpeed)
        => animator.SetFloat(SpeedHash, velocity.magnitude / maxSpeed, 0.05f, Time.deltaTime);

    public void PlayDash() => animator.SetTrigger(DashHash);
    public void PlayDeath() => animator.SetBool(DeadHash, true);

    // Called by Animation Events placed on the Dash clip's first and last frames
    public void IFramesOn()  => hurtbox.enabled = false;
    public void IFramesOff() => hurtbox.enabled = true;
    // Called by an Animation Event on the Die clip's last frame
    public void DeathFinished() => GameEvents.RaisePlayerDied(transform.position);
}
```

Set the Dash transition to **no exit time, duration 0**, and Any State → Die with *Can Transition To Self* off so death can't restart itself every frame. `GameEvents.RaisePlayerDied` stands in for whatever the event hub in [[Orb Rush in Unity 6 and Unreal 5]] exposes.

**Check it works:** dash through an enemy: no death. Dash and stop just short of the end of the clip touching an enemy: death once the 0.12 s window closes. Slow the AnimationPlayer with `anim.speed_scale = 0.1` in the remote inspector to watch the hurtbox toggle with Debug → Visible Collision Shapes.


## What great looks like (animation acceptance checklist)

- [ ] **Input beats animation**: the player's action starts on the frame after input; long wind-ups exist only where the design wants commitment (heavy attacks), never on movement.
- [ ] **Blend times feel right**: locomotion transitions 0.1–0.2 s, into attacks 0–0.05 s (snappy), out of attacks 0.1–0.25 s, into hit reactions 0–0.05 s.
- [ ] **No foot sliding** in normal locomotion: blend-space speeds match the animation's authored speeds (or root motion is used), checked at walk, jog and run.
- [ ] **Hit windows driven by animation data** (events/notifies or frame data), not by guessed timers.
- [ ] **Readable silhouettes**: every enemy attack has a distinct anticipation pose visible at gameplay camera distance.
- [ ] **Cancel windows defined**: which actions can interrupt which, and from which frame (table below).
- [ ] **Idle has life**: breathing/idle variations, and procedural touches (lean, look-at, squash) on top of keyframes.
- [ ] **Performance**: animation cost measured with many characters; off-screen characters update at reduced rates (Unity *Culling Mode*, Unreal URO, Godot `AnimationTree` disabled when not visible).

## Attack frame data and cancel windows

Borrowed from fighting games, frame data makes melee combat feel deliberate and fair. Numbers at 60 fps.

| Attack | Startup (wind-up) | Active (hitbox on) | Recovery | Cancel into |
|---|---|---|---|---|
| Light attack | 4–8 f (67–133 ms) | 2–4 f | 8–14 f | Next light from recovery frame 4+, dodge anytime in recovery |
| Heavy attack | 14–24 f (230–400 ms) | 3–6 f | 18–30 f | Dodge only after active frames |
| Enemy basic swing | 18–30 f telegraph | 3–5 f | 20–40 f (player's punish window) | — |
| Dodge roll | 2–3 f startup | i-frames 8–14 f | 6–10 f | Attack from the last 4 f |

Implementation: add method-call tracks (Godot), Animation Events (Unity) or Anim Notifies (Unreal) at the start and end of the active frames to enable/disable the hitbox, and a "cancel allowed" flag at the cancel frame. Combine with hit-stop and knockback numbers from [[Physics and Collision Basics]].

Not run — check before use (Godot 4.7, called from AnimationPlayer method tracks).

```gdscript
# combat_animator_bridge.gd - child of the character; AnimationPlayer method tracks call these
extends Node

@export var hitbox: Area2D
var can_cancel := false
var _hit_this_swing: Array[Node] = []

func hitbox_on() -> void:
	_hit_this_swing.clear()
	hitbox.monitoring = true

func hitbox_off() -> void:
	hitbox.set_deferred("monitoring", false)

func allow_cancel() -> void:
	can_cancel = true

func attack_finished() -> void:
	can_cancel = false

func _ready() -> void:
	hitbox.monitoring = false
	hitbox.area_entered.connect(func(hurtbox: Area2D) -> void:
		if hurtbox.owner in _hit_this_swing: return      # one hit per target per swing
		_hit_this_swing.append(hurtbox.owner)
		hurtbox.owner.take_hit(10, hitbox.global_position))
```

## Procedural touches on top of keyframes (Godot 4.7)

Small procedural motion makes simple sprite animation feel alive. Apply to a visual child (`%Visual`), never to the physics body.

Not run — check before use.

```gdscript
# procedural_pose.gd - on the character; %Visual is a Node2D holding the sprite
extends Node

@export var body: CharacterBody2D
@export var max_lean_deg := 8.0
@export var lean_speed_ref := 300.0
@onready var visual: Node2D = %Visual
var _squash := 0.0
var _was_on_floor := true

func _physics_process(delta: float) -> void:
	# lean into horizontal movement
	var target_lean := deg_to_rad(max_lean_deg) * clampf(body.velocity.x / lean_speed_ref, -1.0, 1.0)
	visual.rotation = lerp_angle(visual.rotation, target_lean, 1.0 - exp(-12.0 * delta))

	# landing squash and take-off stretch
	if body.is_on_floor() and not _was_on_floor:
		_squash = clampf(abs(body.get_real_velocity().y) / 900.0, 0.1, 0.35)   # harder landings squash more
	elif not body.is_on_floor() and _was_on_floor and body.velocity.y < 0.0:
		_squash = -0.2                                                          # stretch on jump
	_was_on_floor = body.is_on_floor()
	_squash = move_toward(_squash, 0.0, delta * 2.5)
	visual.scale = Vector2(1.0 + _squash, 1.0 - _squash)
```

Note: `get_real_velocity()` after `move_and_slide()` reports the velocity before the floor stopped it on some versions; if landings never squash, cache `velocity.y` before `move_and_slide()` instead (**unverified** per version).

## Second worked example: a Rive state machine for a mobile app's mascot

**Goal:** an animated mascot in a mobile app (or a game's menu) that idles, reacts to taps, celebrates on success and looks sad on errors — driven by a **state machine with inputs**, the same idea as `AnimationTree`/Animator, but in Rive, which runs in Flutter, React Native, iOS, Android, web and (via community or official runtimes) some game engines (**unverified** engine support). Lottie is the alternative for linear animations without state. Mobile UI context: [[Motion and Micro-interactions]], [[Sleek Mobile App UI References]].

**Rive file design (in the Rive editor):** a state machine named `Mascot` with inputs `isHappy` (boolean), `tap` (trigger) and `mood` (number 0–2); states Idle → Wave (on `tap`) → Idle; Idle ↔ Celebrate (`isHappy`); `mood` blends between neutral, worried and sad poses with a blend state. Transition durations 150–250 ms; Wave returns automatically at the end.

Not run — check before use (Flutter, `rive` package 0.13.x API; newer major versions may rename classes).

```dart
import 'package:flutter/material.dart';
import 'package:rive/rive.dart';

class Mascot extends StatefulWidget {
  const Mascot({super.key, required this.happy, required this.mood});
  final bool happy;
  final double mood; // 0 neutral, 1 worried, 2 sad
  @override
  State<Mascot> createState() => _MascotState();
}

class _MascotState extends State<Mascot> {
  SMIBool? _isHappy;
  SMITrigger? _tap;
  SMINumber? _mood;

  void _onInit(Artboard artboard) {
    final controller = StateMachineController.fromArtboard(artboard, 'Mascot');
    if (controller == null) return;
    artboard.addController(controller);
    _isHappy = controller.findInput<bool>('isHappy') as SMIBool?;
    _tap = controller.findInput<bool>('tap') as SMITrigger?;
    _mood = controller.findInput<double>('mood') as SMINumber?;
    _apply();
  }

  void _apply() {
    _isHappy?.value = widget.happy;
    _mood?.value = widget.mood;
  }

  @override
  void didUpdateWidget(covariant Mascot old) {
    super.didUpdateWidget(old);
    _apply();                                     // app state drives the animation inputs
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.of(context).disableAnimations;
    return Semantics(
      label: widget.happy ? 'Mascot celebrating' : 'Mascot',
      child: GestureDetector(
        onTap: () => _tap?.fire(),
        child: SizedBox(
          width: 160, height: 160,
          child: reduceMotion
              ? Image.asset('assets/mascot_still.png')        // static fallback
              : RiveAnimation.asset('assets/mascot.riv', onInit: _onInit, fit: BoxFit.contain),
        ),
      ),
    );
  }
}
```

**Edge cases:** input names are strings shared between designer and developer (keep a table in the repo); respect the platform's reduce-motion setting; keep the `.riv` small (vector, few bones) so it loads instantly; pause off-screen animations to save battery. **Check it works:** toggle `happy` from app state and the mascot transitions within ~250 ms; tapping rapidly doesn't break the Wave state; with reduce motion on, a static image shows.

## Common AI mistakes with animation

| Mistake | Fix |
|---|---|
| Hit detection on a timer guessed from the animation length | Animation events/method tracks at the active frames |
| Long blend times into attacks (feels laggy) | 0–0.05 s into attacks; blend on the way out |
| Playing the run animation at a fixed speed regardless of velocity | Blend space by speed or scale playback rate with speed |
| Root motion and code-driven movement fighting each other | Pick one per character; if root motion, feed it into the controller |
| `AnimationPlayer.play()` every frame | Call on state change only, or use `AnimationTree` travel |
| Squash/stretch on the physics body | Apply to a visual child node |
| Godot 3 `AnimationTree` paths (`parameters/playback` usage differs) | Check the 4.x docs: `anim_tree.get("parameters/playback").travel("Run")` |
| Animator with 40 transitions from Any State | Sub-state machines and layers; fewer, clearer transitions |
| Lottie for interactive state-driven UI | Rive (state machines) or engine animation trees |

## Pitfalls
- **Animation drives gameplay timing by accident**: a 0.9 s attack clip means a 0.9 s lockout. Decide cancel windows (method tracks/events) on purpose.
- **Foot sliding** with in-place clips: match blend-space thresholds to the clip's real speed (measure distance per cycle ÷ cycle time).
- **Re-import wipes custom tracks** in Godot: save animations externally or keep gameplay tracks in a separate library.
- **Typos in parameter paths** fail silently in Godot (`tree.set` on a wrong path does nothing). Print `tree.get_property_list()` once to see valid names.
- **Unity triggers queue up**: reset them or use bools/CrossFade.
- **Has Exit Time left on** makes input feel laggy.
- **IK fighting the animation**: blend IK influence in and out; never leave it at 1 during jumps.
- **Unity Humanoid on non-human rigs** distorts them; use Generic + Animation Rigging.
- **Animating in `_process` but moving in `_physics_process`** causes jitter; use physics callback mode or physics interpolation ([[Godot 4 Crash Course]] section 12).
- **Scaling the root node** to squash a character also scales its collider; animate a `Visual` child instead (as in [[Build a Small Game Start to Finish in Godot]]).

## Checklist
- [ ] Every looping clip has loop mode set and matching first/last pose.
- [ ] Locomotion thresholds match measured clip speeds.
- [ ] Hitbox on/off, footsteps, VFX and SFX are on the clip timeline.
- [ ] Hit and Death interrupt everything (`start()` / Any State transition).
- [ ] IK weights fade with grounded state.
- [ ] Animation LOD or culling for crowds (Godot `AnimationMixer` callback mode manual + visibility notifier; Unity *Culling Mode: Cull Update Transforms*) ([[Performance and Profiling in Engines]]).

## Quick reference

| Task | Godot | Unity |
|---|---|---|
| Play with blend | `$AnimationPlayer.play("run", 0.15)` | `animator.CrossFade("Run", 0.15f)` |
| Set blend value | `tree.set("parameters/Locomotion/blend_position", v)` | `animator.SetFloat(SpeedHash, v, 0.1f, dt)` |
| Go to state | `playback.travel("Jump")` | `animator.SetTrigger(JumpHash)` / `Play("Jump")` |
| Current state | `playback.get_current_node()` | `animator.GetCurrentAnimatorStateInfo(0).IsName("Jump")` |
| Clip finished | `animation_finished` signal | `stateInfo.normalizedTime >= 1f` or an event |
| Speed up | `tree.set("parameters/TimeScale/scale", 1.5)` (TimeScale node) | `animator.speed = 1.5f` |

## FAQ

**`AnimationPlayer` or `AnimationTree` for my character?** `AnimationPlayer` (or `AnimatedSprite2D`) driven by a code state machine up to about three states; `AnimationTree` once you need blending, layered upper-body actions or more states.

**Root motion or code movement?** Code movement for responsive games (platformers, shooters, Orb Rush); root motion for weighty melee, climbing and set-piece moves. Mixing per clip is normal (section 4).

**Why do my Godot method tracks disappear after re-importing a model?** Re-import regenerates imported animations. Save animations to external files or keep gameplay tracks in a separate library (section 2).

**Unity triggers fire twice or late — why?** Triggers stay set until consumed. Reset them when the action is cancelled, or use a bool or `CrossFade` for state you control from code.

**Is Godot IK production-ready in 4.6/4.7?** The `IKModifier3D` family shipped in 4.6 and is usable, but docs were incomplete at release; check property names in the class reference for your exact version.

**Frame-by-frame or skeletal for a small pixel-art game?** Frame-by-frame. Skeletal pays off for large characters with many animations or outfits (section 7).

**How many frames per second should pixel animations use?** 8–12 FPS with held frames is typical; drive the speed with `speed_scale` from movement rather than adding frames.

**Can I network animations?** Replicate the state (moving, dashing, dead) and let each client play the animation locally; never replicate bone transforms for gameplay ([[Multiplayer Netcode]]).

**How long should animation blends be?** Locomotion 0.1–0.2 s, into attacks almost none, out of attacks 0.1–0.25 s. Snappy inputs need short or zero blend-in.

**What is frame data and do I need it outside fighting games?** Startup, active and recovery frames for each attack. Any melee combat benefits: it defines hit windows, punish windows and cancels, which is where "feels fair" comes from.

**Rive or Lottie for app and menu animation?** Rive when the animation reacts to state and input (state machines); Lottie for linear, designer-made animations exported from After Effects.

## Unverified / changes fast
- Exact property names on Godot 4.6/4.7 IK nodes (target, pole, iteration count); the 4.6 docs were still being written at release.
- The current state of Godot 2D skeleton modifications (still experimental?).
- Godot import option names for keeping custom tracks.
- Unreal Motion Matching production status per version; Unreal Gameplay Animation tooling changes in 5.7/5.8.
- Unity's announced next-generation animation system timeline (not covered here).
- Spine runtime licensing terms.

- Rive runtime API names for the current Flutter package major version, and engine runtime support.
- `get_real_velocity()` behaviour on landing frames across Godot 4.x versions.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — the Godot TPS demo and GDQuest third-person controller use `AnimationTree` locomotion; Celeste's player code shows code-driven animation states.
- [[Talks, Courses and Channels Worth Your Time]] — GDC game feel talks (juice, anticipation and hit timing) that explain why animation timing decides how combat feels.
- [[Architecture Case Studies - Games and Roblox]] — how big games separate simulation state from presentation, the same split as "replicate state, animate locally".
- Godot: "Inverse kinematics returns to Godot 4.6" — https://godotengine.org/article/inverse-kinematics-returns-to-godot-4-6/
- Godot `AnimationTree` tutorial — https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html
- Unity Animation Rigging package — https://docs.unity3d.com/Packages/com.unity.animation.rigging@latest
- Unreal Animation Blueprints — https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprints-in-unreal-engine

- Rive docs, State machines — https://rive.app/docs (not re-fetched 2026-12-01)
- [[Motion and Micro-interactions]] — UI motion principles used in the Rive example.

## Sources
- https://godotengine.org/article/inverse-kinematics-returns-to-godot-4-6/ (IK class hierarchy, deterministic options, BoneConstraint3D targets, new 4.6 modifiers; checked 2026-11)
- https://godotengine.org/releases/4.6/ (4.6 release page: IK framework summary; checked 2026-11 via search results)
- https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html (AnimationTree, state machine, root motion pattern; from memory of the docs, **unverified** current text)
- https://docs.unity3d.com/Manual/AnimationOverview.html and https://docs.unity3d.com/Packages/com.unity.animation.rigging@latest (Unity Animator, IK, Animation Rigging; from memory, **unverified**)
- https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprints-in-unreal-engine (Unreal Anim Blueprints; from memory, **unverified**)

- Fighting-game frame-data conventions (startup/active/recovery) as widely documented by the fighting-game community; values here are indie-friendly starting points.

## Related
- [[Game Feel Implementation in Godot, Unity and Unreal]] — feedback director with hit-stop, shake, flash and rumble code per engine
- [[Physics and Collision Basics]] · [[State Machines for Apps and Games]] · [[Game Programming Patterns]]
- [[Game Feel and Juice]] · [[Shaders and VFX Basics]] · [[Audio in Games]]
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Unreal Engine 5 Overview]]
- [[Camera Systems]] · [[Game Engines & Gamedev MOC]]
