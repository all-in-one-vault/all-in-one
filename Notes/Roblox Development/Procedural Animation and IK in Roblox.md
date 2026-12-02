---
created: 2026-12-02
updated: 2026-11-30
tags: [roblox, luau, animation, ik, procedural, springs]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Procedural animation on Roblox in strict Luau: frame order and where to write joint transforms, a typed spring library, IKControl types and properties, head look-at, foot planting with hip drop, lean and tilt, first-person viewmodel sway/bob/recoil, procedural legged creatures and tails, secondary motion, ragdolls with the Avatar Joint Upgrade, replication and LOD."
use-when: ["characters look stiff and need look-at, foot planting or lean", "building a first-person viewmodel with sway and recoil", "making a spider, centipede, tail or tentacle move procedurally", "using IKControl for hands on objects or feet on slopes", "adding spring-based secondary motion to capes, ears, antennas or UI-like 3D props", "deciding what procedural animation to run on which client"]
stack: [roblox, luau]
level: advanced
verified: 2026-12-02
---

# Procedural Animation and IK in Roblox

> [!summary] TL;DR
> - Procedural animation = code that changes poses every frame on top of (or instead of) authored clips: look-at, foot planting, lean, recoil, sway, tails, legged creatures. It is what separates "animated" from "alive".
> - Write joint offsets **after the Animator has evaluated**: modify `Motor6D.Transform` (or `Bone.Transform`) in `RunService.PreSimulation` (`Stepped`), and camera-attached viewmodels in `BindToRenderStep` after the camera. Otherwise the Animator overwrites you.
> - Use **`IKControl`** (types `Transform`, `Position`, `Rotation`, `LookAt`) for reach, look-at and foot planting; blend with `Weight`, smooth with `SmoothTime`, aim knees/elbows with `Pole`. Use **springs** for everything that should overshoot and settle.
> - Run it on **each client for every nearby character**; replicate only the **inputs** (look target, aim direction) at low rate via attributes. Never replicate poses per frame.
> - Budget it: full procedural rig within ~40 studs, cheap version to ~120, nothing beyond; skip when `Animator.EvaluationThrottled` is true.

## Use this note when
- You want heads to track targets, feet to sit on stairs and slopes, bodies to lean into turns, or weapons to sway and kick.
- You are animating a creature whose legs or tail can't be hand-keyed for every terrain.
- Read instead: [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] for authored clips, priorities and graphs; [[Animation and VFX in Roblox]] for the IK basics; [[Character Movement Abilities in Roblox]] for movement code; [[Vehicles and Physics Constraints]] for physics-driven motion; [[Algorithms for Games - Movement, Space and AI]] for the maths behind steering and springs.

## Where procedural code runs in a frame

Roblox exposes these `RunService` events (none deprecated as of 2026-12-02): `PreRender` (≈ `RenderStepped`), `PreAnimation`, `PreSimulation` (≈ `Stepped`), `PostSimulation` (≈ `Heartbeat`). Order per frame, from the task scheduler docs: input → `PreRender`/render-step bindings → render; simulation steps run `PreAnimation` → animation evaluation → `PreSimulation` → physics → `PostSimulation`.

| You want to… | Hook | Why |
|---|---|---|
| Add an offset on top of the animated pose (lean, look, recoil on the body) | `PreSimulation` writing `Motor6D.Transform` / `Bone.Transform` | Animator has just written `Transform`; your change is applied this frame |
| Replace a joint completely (procedural creature) | Same, and don't animate that joint in any clip | No fight with the Animator |
| Move the camera or a camera-attached viewmodel | `RunService:BindToRenderStep(name, Enum.RenderPriority.Camera.Value + 1, fn)` | After the camera script, before render |
| Drive `IKControl` targets (Attachments) | `PreSimulation` or `PreRender` | IK solves after targets move |
| Gameplay physics (forces) | `PreSimulation` / `PostSimulation` | Physics step |

The Motor6D/AJU caveat: with the **Avatar Joint Upgrade** on, R15 joints are `AnimationConstraint`s. Their `Transform` is driven the same way for kinematic joints, but code that searches for `Motor6D`s finds nothing — use the `RigJoints` helper in [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]]. Writing `AnimationConstraint.Transform` from code is **unverified** — test on an upgraded rig.

## Springs: the core tool

A damped spring gives overshoot-and-settle with two numbers: **frequency** (how fast, Hz) and **damping ratio** (1 = no overshoot, 0.3–0.6 = bouncy). It is frame-rate independent if integrated correctly.

| Use | Frequency (Hz) | Damping |
|---|---|---|
| Weapon sway | 4–6 | 0.6–0.8 |
| Recoil kick return | 8–12 | 0.5–0.7 |
| Head look follow | 3–5 | 0.9–1.0 |
| Body lean | 2–4 | 0.8–1.0 |
| Ears, antennas, ponytail | 3–6 | 0.2–0.4 |
| Camera land dip | 5–7 | 0.5 |
| Floating pet bob follow | 1.5–3 | 0.7 |

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Spring.luau
-- Critically/under-damped spring, stable at any dt (closed-form step for damping < 1, = 1 and > 1).
export type Spring<T> = {
	target: T,
	position: T,
	velocity: T,
	frequency: number, -- Hz
	damping: number,   -- ratio
	step: (self: Spring<T>, dt: number) -> T,
	impulse: (self: Spring<T>, v: T) -> (),
	snap: (self: Spring<T>, value: T) -> (),
}

type Vectorish = number | Vector3 | Vector2

local Spring = {}
Spring.__index = Spring

local function zeroLike(v: any): any
	if typeof(v) == "Vector3" then
		return Vector3.zero
	elseif typeof(v) == "Vector2" then
		return Vector2.zero
	end
	return 0
end

function Spring.new<T>(initial: T, frequency: number, damping: number): Spring<T>
	local self = {
		target = initial,
		position = initial,
		velocity = zeroLike(initial),
		frequency = frequency,
		damping = damping,
	}
	return setmetatable(self, Spring) :: any
end

function Spring.step(self: any, dt: number)
	local w = self.frequency * 2 * math.pi
	local z = self.damping
	local x0 = self.position - self.target
	local v0 = self.velocity
	local x, v
	if z < 1 then
		local wd = w * math.sqrt(1 - z * z)
		local e = math.exp(-z * w * dt)
		local c, s = math.cos(wd * dt), math.sin(wd * dt)
		local b = (v0 + x0 * (z * w)) / wd
		x = (x0 * c + b * s) * e
		v = ((b * c - x0 * s) * wd - (x0 * c + b * s) * (z * w)) * e
	elseif z == 1 then
		local e = math.exp(-w * dt)
		local b = v0 + x0 * w
		x = (x0 + b * dt) * e
		v = (b - (x0 + b * dt) * w) * e
	else
		local r = math.sqrt(z * z - 1)
		local s1, s2 = -w * (z - r), -w * (z + r)
		local c2 = (v0 - x0 * s1) / (s2 - s1)
		local c1 = x0 - c2
		local e1, e2 = math.exp(s1 * dt), math.exp(s2 * dt)
		x = c1 * e1 + c2 * e2
		v = c1 * s1 * e1 + c2 * s2 * e2
	end
	self.position = self.target + x
	self.velocity = v
	return self.position
end

function Spring.impulse(self: any, v: Vectorish)
	self.velocity += v
end

function Spring.snap(self: any, value: Vectorish)
	self.position = value
	self.target = value
	self.velocity = zeroLike(value)
end

return Spring
```

`TweenService:SmoothDamp(current, target, velocity, smoothTime, maxSpeed?, dt?)` exists on the engine API (signature from the class page, 2026-12-02). Its return order and supported types aren't documented on the page — **unverified**; the module above is predictable and testable.

## IKControl reference

| Property | Type | Use |
|---|---|---|
| `Type` | `Enum.IKControlType` | `Transform` (0, position + rotation), `Position` (1), `Rotation` (2), `LookAt` (3) |
| `EndEffector` | BasePart / Bone / Attachment | The part that reaches (hand, foot, head) |
| `ChainRoot` | Instance | Top of the chain (UpperArm = whole arm, LowerArm = below elbow) |
| `Target` | Instance with a world position | An `Attachment` you move from code is easiest |
| `Pole` | Instance | Which way the knee/elbow points |
| `Weight` | number 0–1 | Blend with the animated pose; tween it, never pop |
| `SmoothTime` | number | Engine-side smoothing of the target |
| `Priority` | number | Order when several IKControls affect the same joints |
| `Offset`, `EndEffectorOffset` | CFrame | Offset the target or the effector point (palm vs wrist) |
| `Enabled` | boolean | Off without destroying |
| Methods | `GetChainCount`, `GetChainLength`, `GetNodeLocalCFrame(i)`, `GetNodeWorldCFrame(i)`, `GetRawFinalTarget`, `GetSmoothedFinalTarget` | Debug and reach checks |

From the IK guide: limit elbows with a `HingeConstraint` and wrists with a `BallSocketConstraint` (`LimitsEnabled`, `UpperAngle` 80°). Constraint attachments must sit on the same parts as the joint and match its `C0`/`C1`, and constraints must share the IKControl's parent Model.

*(Screenshot `procedural-animation-and-ik-in-roblox-01-roblox-ik-elbow-bending-the-wrong-way-without-a-co.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/animation/inverse-kinematics/elbow-unnatural-pose.png -->
> [!example]- Spec: Roblox docs — IK elbow without a constraint
> **What:** R15 arm solved by IKControl with no joint limit; the elbow folds the wrong way.
> **Layout:** Studio viewport, single rig, target attachment visible.
> **Palette:** default Studio grey/blue (est.).
> **Type:** n/a.
> **Components:** IKControl, Attachment target, R15 arm chain.
> **Why it works:** Shows why every IK chain on a humanoid needs hinge/ball-socket limits.
> **Rebuild:** Add `HingeConstraint` at the elbow (attachments matching the Motor6D C0/C1) and parent it in the same Model as the IKControl.
Source: [Roblox Creator Docs: Inverse kinematics](https://create.roblox.com/docs/animation/inverse-kinematics)

*(Screenshot `procedural-animation-and-ik-in-roblox-02-roblox-ik-elbow-bending-naturally-with-a-hingecons.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/animation/inverse-kinematics/elbow-natural-pose.png -->
> [!example]- Spec: Roblox docs — IK elbow with a HingeConstraint
> **What:** The same solve after adding an elbow hinge; the arm bends naturally.
> **Layout:** Same viewport framing as the previous image for comparison.
> **Palette:** default Studio (est.).
> **Type:** n/a.
> **Components:** IKControl + HingeConstraint.
> **Why it works:** One constraint turns a broken pose into a believable one.
> **Rebuild:** Hinge axis = the elbow's bend axis; wrist uses a `BallSocketConstraint` with `UpperAngle = 80`.
Source: [Roblox Creator Docs: Inverse kinematics](https://create.roblox.com/docs/animation/inverse-kinematics)

Known issue: a DevForum bug report (2026) says the Avatar Joint Upgrade's generated `BallSocketConstraint` limits can over-restrict IK limbs. If IK reaches look clamped on upgraded avatars, check those generated constraints first (**unverified** whether fixed).

## Recipe: head and torso look-at

Weight-blended, angle-limited, smooth, and cheap enough to run on every nearby player.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/LookAt.luau  (client; one per character within range)
local Spring = require(script.Parent.Spring)

export type LookAt = {
	setTarget: (self: LookAt, worldPos: Vector3?) -> (),
	update: (self: LookAt, dt: number) -> (),
	destroy: (self: LookAt) -> (),
}

local MAX_YAW = math.rad(70)
local MAX_PITCH = math.rad(40)

local LookAt = {}
LookAt.__index = LookAt

function LookAt.new(character: Model): LookAt?
	local head = character:FindFirstChild("Head") :: BasePart?
	local upper = character:FindFirstChild("UpperTorso") :: BasePart?
	local root = character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	if not (head and upper and root and humanoid) then
		return nil
	end
	local target = Instance.new("Attachment")
	target.Name = "LookTarget"
	target.Parent = root

	local ik = Instance.new("IKControl")
	ik.Name = "HeadLook"
	ik.Type = Enum.IKControlType.LookAt
	ik.EndEffector = head
	ik.ChainRoot = upper -- head + neck + a little torso
	ik.Target = target
	ik.Weight = 0
	ik.SmoothTime = 0.08
	ik.Parent = humanoid

	local self = {
		_root = root,
		_target = target,
		_ik = ik,
		_aim = Spring.new(root.Position + root.CFrame.LookVector * 10, 4, 1),
		_weight = Spring.new(0, 3, 1),
		_want = nil :: Vector3?,
	}
	return setmetatable(self, LookAt) :: any
end

function LookAt.setTarget(self: any, worldPos: Vector3?)
	self._want = worldPos
end

function LookAt.update(self: any, dt: number)
	local root: BasePart = self._root
	local want: Vector3? = self._want
	local weightGoal = 0
	if want then
		local localDir = root.CFrame:PointToObjectSpace(want)
		local yaw = math.atan2(-localDir.X, -localDir.Z)
		local pitch = math.atan2(localDir.Y, Vector3.new(localDir.X, 0, localDir.Z).Magnitude)
		-- Fade out when the target is behind; clamp what remains.
		local behind = math.abs(yaw) > MAX_YAW * 1.4
		if not behind then
			weightGoal = 0.85
			yaw = math.clamp(yaw, -MAX_YAW, MAX_YAW)
			pitch = math.clamp(pitch, -MAX_PITCH, MAX_PITCH)
			local dir = (CFrame.Angles(0, yaw, 0) * CFrame.Angles(pitch, 0, 0)).LookVector
			self._aim.target = root.Position + root.CFrame:VectorToWorldSpace(dir) * 10 + Vector3.new(0, 1.5, 0)
		end
	end
	self._weight.target = weightGoal
	local aim: Vector3 = self._aim:step(dt)
	local w: number = self._weight:step(dt)
	self._target.WorldPosition = aim
	self._ik.Weight = math.clamp(w, 0, 1)
end

function LookAt.destroy(self: any)
	self._ik:Destroy()
	self._target:Destroy()
end

return LookAt
```

Driving it:
- **Local player:** target = mouse hit / camera focus point (`camera.CFrame.Position + camera.CFrame.LookVector * 50`) — sells "I'm aiming there".
- **Other players:** the server (or the owning client through a rate-limited remote) sets an attribute `LookYaw`/`LookPitch` quantised to 2° at ≤ 10 Hz; each client converts it to a target. Validate and clamp on the server.
- **NPCs:** the server sets an attribute `LookTargetUserId`; clients resolve it to that player's head.

## Recipe: foot planting with hip drop (R15)

Feet sit on stairs and slopes; the hips drop so the lower foot can reach.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/FootPlant.luau (client; run for characters within ~40 studs)
local Workspace = game:GetService("Workspace")

export type FootPlant = { update: (self: FootPlant, dt: number) -> (), destroy: (self: FootPlant) -> () }

local RAY_UP, RAY_DOWN = 1.5, 3.5
local MAX_DROP = 1.2

local FootPlant = {}
FootPlant.__index = FootPlant

local function makeLeg(character: Model, side: string, humanoid: Humanoid)
	local foot = character:FindFirstChild(side .. "Foot") :: BasePart
	local upper = character:FindFirstChild(side .. "UpperLeg") :: BasePart
	local target = Instance.new("Attachment")
	target.Name = side .. "FootTarget"
	target.Parent = Workspace.Terrain -- world-space attachment
	local ik = Instance.new("IKControl")
	ik.Name = side .. "FootIK"
	ik.Type = Enum.IKControlType.Position
	ik.EndEffector = foot
	ik.ChainRoot = upper
	ik.Target = target
	ik.Weight = 0
	ik.SmoothTime = 0.05
	ik.Parent = humanoid
	return { foot = foot, target = target, ik = ik }
end

function FootPlant.new(character: Model): FootPlant?
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	local root = character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local lower = character:FindFirstChild("LowerTorso") :: BasePart?
	local rootJoint = lower and lower:FindFirstChild("Root") :: Motor6D?
	if not (humanoid and root and rootJoint) then
		return nil -- AJU rigs: adapt with RigJoints (Root joint is an AnimationConstraint)
	end
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = { character }
	local self = {
		_humanoid = humanoid,
		_root = root,
		_rootJoint = rootJoint,
		_params = params,
		_legs = { makeLeg(character, "Left", humanoid), makeLeg(character, "Right", humanoid) },
		_drop = 0,
	}
	return setmetatable(self, FootPlant) :: any
end

-- Call from RunService.PreSimulation so the hip offset lands after the Animator.
function FootPlant.update(self: any, dt: number)
	local humanoid: Humanoid = self._humanoid
	local grounded = humanoid.FloorMaterial ~= Enum.Material.Air
	local moving = humanoid.MoveDirection.Magnitude > 0.1
	local lowest = 0
	for _, leg in self._legs do
		local footPos = leg.foot.Position
		local result = Workspace:Raycast(footPos + Vector3.new(0, RAY_UP, 0), Vector3.new(0, -(RAY_UP + RAY_DOWN), 0), self._params)
		local weightGoal = 0
		if result and grounded then
			-- How far below the animated foot the ground is (negative = ground is higher).
			local gap = footPos.Y - (result.Position.Y + leg.foot.Size.Y / 2)
			lowest = math.max(lowest, math.clamp(gap, 0, MAX_DROP))
			leg.target.WorldPosition = result.Position + Vector3.new(0, leg.foot.Size.Y / 2, 0)
			weightGoal = if moving then 0.35 else 1 -- let the walk cycle lift feet while moving
		end
		leg.ik.Weight += (weightGoal - leg.ik.Weight) * math.min(1, dt * 12)
	end
	-- Drop the hips so the lower foot can reach.
	self._drop += (lowest - self._drop) * math.min(1, dt * 10)
	local joint: Motor6D = self._rootJoint
	joint.Transform = CFrame.new(0, -self._drop, 0) * joint.Transform
end

function FootPlant.destroy(self: any)
	for _, leg in self._legs do
		leg.ik:Destroy()
		leg.target:Destroy()
	end
end

return FootPlant
```

Tuning: weight 1 while standing, 0.2–0.4 while walking (the clip should lift the feet), 0 in the air. Add a `Pole` attachment in front of each knee if knees twist.

## Recipe: lean, tilt and landing dip

- **Lean into acceleration:** `lean = Spring(0, 3, 0.9)`; target = local sideways acceleration × 0.02 rad, clamped to ±10°. Apply to `Root` joint `Transform` as `CFrame.Angles(0, 0, -lean)`.
- **Bank in turns (mounts, hoverboards):** angular velocity Y × 0.15 → roll, clamped ±20°.
- **Landing dip:** on `Landed` state, `dip:impulse(-fallSpeed * 0.04)`; apply as a downward offset on the Root joint and as a camera dip of half the amount.
- **Breathing additive:** sine on `UpperTorso` waist joint ±0.6° at 0.25 Hz when idle — cheap life for NPC crowds without extra clips.

## Recipe: first-person viewmodel sway, bob and recoil

Client-only. The viewmodel is a client-made model (arms + weapon) positioned from the camera each render step.

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/Viewmodel.client.luau
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local Spring = require(ReplicatedStorage.Shared.Spring)

local player = Players.LocalPlayer
local camera = Workspace.CurrentCamera
local template = ReplicatedStorage:WaitForChild("Viewmodels"):WaitForChild("Rifle") :: Model
local viewmodel = template:Clone()
viewmodel.Parent = camera -- parts: CanCollide/CanQuery/CanTouch false, CastShadow false

local sway = Spring.new(Vector2.zero, 5, 0.7)
local recoilRot = Spring.new(Vector3.zero, 10, 0.55)  -- pitch, yaw, roll (radians)
local recoilPos = Spring.new(Vector3.zero, 12, 0.6)   -- kick back
local bobPhase = 0
local aimBlend = Spring.new(0, 8, 1)

local HIP = CFrame.new(0.6, -0.6, -1.2)
local ADS = CFrame.new(0, -0.35, -0.8)

local Viewmodel = {}

function Viewmodel.fire(strength: number)
	recoilRot:impulse(Vector3.new(math.rad(6) * strength, math.rad((math.random() - 0.5) * 4) * strength, math.rad((math.random() - 0.5) * 6)))
	recoilPos:impulse(Vector3.new(0, 0, 2.2 * strength))
end

function Viewmodel.setAiming(on: boolean)
	aimBlend.target = if on then 1 else 0
end

RunService:BindToRenderStep("Viewmodel", Enum.RenderPriority.Camera.Value + 1, function(dt)
	local delta = UserInputService:GetMouseDelta()
	sway.target = Vector2.new(math.clamp(-delta.X * 0.004, -0.12, 0.12), math.clamp(-delta.Y * 0.004, -0.1, 0.1))
	local s: Vector2 = sway:step(dt)
	local r: Vector3 = recoilRot:step(dt)
	local p: Vector3 = recoilPos:step(dt)
	local a: number = aimBlend:step(dt)

	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local speed = if humanoid then humanoid.MoveDirection.Magnitude * humanoid.WalkSpeed else 0
	bobPhase += dt * speed * 0.55
	local bobAmount = (1 - a * 0.8) * math.min(speed / 16, 1)
	local bob = CFrame.new(math.sin(bobPhase) * 0.04 * bobAmount, math.abs(math.cos(bobPhase)) * 0.05 * bobAmount, 0)

	local base = HIP:Lerp(ADS, a)
	local swayCf = CFrame.Angles(s.Y, s.X, s.X * 0.5)
	local recoilCf = CFrame.new(0, 0, p.Z * 0.1) * CFrame.Angles(r.X, r.Y, r.Z)
	viewmodel:PivotTo(camera.CFrame * base * bob * swayCf * recoilCf)
end)

return Viewmodel
```

- Camera recoil (the view itself kicking) is a separate, smaller spring added to the camera CFrame in the same render step; recover to the original aim (or not) per weapon design.
- Other players see your third-person character and a server-replicated muzzle flash — never the viewmodel.
- Respect reduced motion (`GuiService.ReducedMotionEnabled`): halve bob and disable camera recoil roll.

## Recipe: procedural legged creature (spider, crab, mech)

Each leg has a resting point relative to the body. When the foot is too far from it, the leg steps: lift on an arc and land on a raycast point ahead. Alternate leg groups so the body is always supported.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/LegStepper.luau (client-side visual for a server-moved body)
local Workspace = game:GetService("Workspace")

export type Leg = {
	ik: IKControl,
	target: Attachment,
	rest: Vector3,         -- offset in body space
	group: number,         -- 0 or 1, alternating gait
	planted: Vector3,
	stepping: boolean,
	from: Vector3,
	to: Vector3,
	t: number,
}

export type Stepper = { update: (self: Stepper, dt: number) -> () }

local STEP_DISTANCE = 2.2
local STEP_TIME = 0.18
local STEP_HEIGHT = 1.1
local LOOKAHEAD = 0.35 -- seconds of velocity to lead the landing point

local LegStepper = {}
LegStepper.__index = LegStepper

function LegStepper.new(body: BasePart, legs: { Leg }, ignore: { Instance }): Stepper
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = ignore
	for _, leg in legs do
		leg.planted = body.CFrame:PointToWorldSpace(leg.rest)
		leg.target.WorldPosition = leg.planted
	end
	local self = { _body = body, _legs = legs, _params = params, _lastPos = body.Position }
	return setmetatable(self, LegStepper) :: any
end

local function ground(self: any, point: Vector3): Vector3
	local hit = Workspace:Raycast(point + Vector3.new(0, 4, 0), Vector3.new(0, -10, 0), self._params)
	return if hit then hit.Position else point
end

function LegStepper.update(self: any, dt: number)
	local body: BasePart = self._body
	local velocity = (body.Position - self._lastPos) / math.max(dt, 1e-3)
	self._lastPos = body.Position
	local groupBusy = { [0] = false, [1] = false }
	for _, leg: Leg in self._legs do
		if leg.stepping then
			groupBusy[leg.group] = true
		end
	end
	for _, leg: Leg in self._legs do
		if leg.stepping then
			leg.t = math.min(1, leg.t + dt / STEP_TIME)
			local e = 1 - (1 - leg.t) ^ 3 -- ease out
			local pos = leg.from:Lerp(leg.to, e) + Vector3.new(0, math.sin(leg.t * math.pi) * STEP_HEIGHT, 0)
			leg.target.WorldPosition = pos
			if leg.t >= 1 then
				leg.stepping = false
				leg.planted = leg.to
				-- hook: footstep dust + sound here (client cosmetic)
			end
		else
			local restWorld = body.CFrame:PointToWorldSpace(leg.rest)
			local other = 1 - leg.group
			if (restWorld - leg.planted).Magnitude > STEP_DISTANCE and not groupBusy[other] then
				leg.stepping = true
				leg.t = 0
				leg.from = leg.planted
				leg.to = ground(self, restWorld + velocity * LOOKAHEAD)
				groupBusy[leg.group] = true
			else
				leg.target.WorldPosition = leg.planted
			end
		end
	end
end

return LegStepper
```

Set-up per leg: an `IKControl` (`Position`) from the hip part (`ChainRoot`) to the foot (`EndEffector`), a `Pole` attachment above the knee, and hinge limits on knees. The **server** moves only the body (pathfinding, `AlignPosition`); each client runs the stepper. Add a body bob: lower the body 0.2 studs while any leg is mid-step.

### Tails, tentacles and chains (verlet follow)

For a chain of `Bone`s or Motor6D parts, simulate points that follow the previous point at fixed lengths, with gravity and damping, then aim each joint at the next point.

| Parameter | Tail | Tentacle | Rope bridge decoration |
|---|---|---|---|
| Segments | 5–8 | 8–12 | 10–20 |
| Damping (velocity kept per step) | 0.85 | 0.9 | 0.95 |
| Gravity (studs/s²) | 20 | 5 (underwater) | 40 |
| Stiffness toward rest pose | 0.15 | 0.05 | 0 |
| Idle sway | sine 0.4 Hz, ±10° at root | noise, ±20° | wind via `Workspace.GlobalWind` |

Run 2 constraint iterations per frame for short chains; 4 for long ones. Only within ~60 studs.

## Secondary motion with springs (capes, ears, antennas, hats)

- Store each accessory's rest rotation; each frame feed the body's angular and linear acceleration into a spring as an impulse; apply the spring's value as a rotation on the accessory weld/joint.
- Frequencies 3–6 Hz with damping 0.2–0.4 give "floppy"; 6–10 Hz with 0.6 give "stiff but alive".
- Layered clothing and avatar accessories from the catalog are welded; don't rewrite their welds on other players' avatars — apply only to your own game's accessories.

## Ragdolls

- With the **Avatar Joint Upgrade**: on death (`Humanoid.BreakJointsOnDeath = false`), set the character's `AnimationConstraint`s to `IsKinematic = false` with low `MaxTorque` for a floppy body, or disable them for a full ragdoll. The upgrade adds `BallSocketConstraint`s that keep limbs together.
- Without AJU: for each `Motor6D`, create Attachments at `C0`/`C1`, a `BallSocketConstraint` with limits (`UpperAngle` 45–90°, `TwistLimitsEnabled`), then disable the Motor6D.
- Ragdoll physics should be owned by the client that sees it most (the dying player's client for their own body) or done client-side per viewer for cosmetic corpses; server-simulated ragdolls for 30 players cost the server.
- Hit reactions with "partial ragdoll": a short `IsKinematic = false` on the spine/arms for 0.2–0.4 s, then back to kinematic — very convincing with AJU (**unverified** how smoothly it replicates; the AJU post warns simulated parts can look choppy to other clients).

## Replication pattern: replicate inputs, not poses

| Data | Who sets | Rate | Carrier |
|---|---|---|---|
| Look yaw/pitch (players) | Owning client → server (validated) → attribute | ≤ 10 Hz, quantised 2° | Attribute on character |
| Aim direction (shooters) | Same | 10–20 Hz | `UnreliableRemoteEvent` batch |
| NPC look target | Server | On change | Attribute (target UserId) |
| Creature body position | Server (physics) | Engine replication | Body part |
| Leg/tail/IK poses | Nobody — each client computes | — | — |
| Ragdoll start | Server | Once | Attribute / state |

## LOD and budget

| Distance to camera | Look-at | Foot plant | Lean/breath | Creature legs | Tails |
|---|---|---|---|---|---|
| < 40 studs | Full | Full | Full | Full stepping | Full chain |
| 40–120 | 15 Hz updates | Off | Lean only | Stepping without raycasts (flat ground) | 3 segments |
| > 120 / off-screen | Off | Off | Off | Body bob only | Off |

- Check `Animator.EvaluationThrottled` and skip writes when true.
- Round-robin raycasts: each frame update one third of the legs' ground checks.
- Profile with `debug.profilebegin("FootPlant")`/`profileend()` and the MicroProfiler — see [[VFX and Animation Performance in Roblox]].

## What great looks like
- [ ] Heads glance toward the camera target and other players, with smooth weight fades — never snapping or turning 180°.
- [ ] Feet sit on stairs and slopes when standing; no floating toes; hips drop to match.
- [ ] Bodies lean into acceleration and turns; landing has a dip.
- [ ] First-person weapons sway with the mouse, bob with steps, kick and settle on fire; ADS tightens it all.
- [ ] Creatures' legs plant and step in alternating groups with arcs; no foot sliding at walking speed.
- [ ] Secondary motion (tails, ears, capes) overshoots and settles; never jitters at high frame rates.
- [ ] Each client computes its own poses; only inputs replicate, quantised and rate-limited.
- [ ] LOD tiers in place; 20 characters on screen cost < 1 ms of procedural work on a mid phone.
- [ ] Reduced motion halves bob/sway and removes camera roll.

## Worked example 1: arena shooter viewmodel and third-person aim

1. **Viewmodel** as above; `Viewmodel.fire(1)` on input with the client's predicted shot; ADS on right mouse / left trigger via the Input Action System ([[Cross-Device Input with the Input Action System in Roblox]]).
2. **Third-person body:** upper-body aim offsets on the waist joint from replicated pitch; `LookAt` head IK on every nearby player.
3. **Replication:** owning client sends aim pitch/yaw at 15 Hz with each shot request; the server clamps and stores them as attributes; others' clients read the attributes.
4. **Hit validation** stays on the server ([[Combat, Hitboxes and Server Authority]]); the muzzle flash and tracer are client VFX ([[Combat and Ability VFX Recipes in Roblox]]).
5. **Test:** 120 Hz monitor and 30 FPS phone — spring motion looks the same at both (closed-form step).

## Worked example 2: cave spider boss in an adventure game

1. **Rig:** body `MeshPart` + 8 legs × 3 parts with Motor6Ds; `AnimationController` + `Animator` for authored clips (rear-up roar, bite) on the body and front legs only.
2. **Server:** moves the body with `AlignPosition`/`AlignOrientation` along a path ([[NPCs, Pathfinding and AI Behaviour]]); sets `Attacking` and `LookTargetUserId` attributes.
3. **Clients:** `LegStepper` for the 6 rear legs (groups 0/1 alternate), front legs step too unless `Attacking` (then the clip owns them — set those IKControls' `Weight` to 0). Footstep dust + low thud on each plant, louder when the camera is close.
4. **Telegraph:** before a lunge, the body crouches (procedural −0.6 stud drop over 0.5 s) and the head IK locks onto the target — players read the threat ([[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]).
5. **LOD:** beyond 120 studs only the body bob runs.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Writing `Motor6D.C0` every frame for procedural offsets | Fights rig setup, replicates, breaks AJU | Write `Transform` in `PreSimulation` |
| Doing procedural work in `Heartbeat` and wondering why it's overwritten | Animator writes later in some orders | Hook `PreSimulation` for joints, render step for camera |
| `lerp(a, b, 0.1)` per frame as a "spring" | Frame-rate dependent | Closed-form spring or `1 - exp(-k*dt)` factors |
| Running IK and procedural legs on the server | Server cost, jittery replication | Each client computes; server replicates inputs |
| Setting IK `Weight` to 0/1 instantly | Pops | Tween or spring the weight |
| No joint limits on IK chains | Elbows/knees bend backwards | Hinge and ball-socket constraints |
| Viewmodel parented to the character | Seen by others, collides | Parent to `CurrentCamera`, client-only |
| Replicating aim every frame on a reliable remote | Bandwidth, queueing | 10–20 Hz quantised on unreliable or attributes |
| Raycasting from every foot of every NPC each frame | CPU spikes | Round-robin and distance LOD |
| Ignoring reduced motion | Nausea | `GuiService.ReducedMotionEnabled` scales bob/sway/roll |

## FAQ

**Q: IKControl or my own two-bone solver?**
IKControl first — it's native, smoothed and handles constraints. Write your own only for custom chains it can't express or for a math-only preview.

**Q: Do IKControls replicate?**
IK is computed where it runs; if you create IKControls on the client, others don't see them. Create them on every client for every relevant character (what this note recommends), driven by replicated inputs.

**Q: Can IK and Animation Graphs work together?**
Yes; IK solves on top of whatever pose the graph outputs. Graph-native IK nodes were requested but not announced as of 2026-12-02.

**Q: Why does my spring explode at low FPS?**
Euler integration with high frequency. Use the closed-form step above or sub-step at a fixed 1/120 s.

**Q: How do I stop foot planting from fighting the walk cycle?**
Lower IK weight while moving (0.2–0.4) and only fully plant while standing.

**Q: Bones or Motor6Ds for a tail?**
Bones in a skinned mesh look smoother (no gaps). Motor6D chains are fine for blocky/stud styles.

## Pitfalls
- **AJU rigs ignore your Motor6D code** → detect and branch with `RigJoints`.
- **World-space attachments parented to a moving part** → target moves with the body. Parent IK targets to `Workspace.Terrain` for world space.
- **Pole not set** → knees flip when targets cross the body. Add a pole in front of each knee.
- **Look-at on the local player in first person** → head blocks the camera. Disable when `CameraMinZoomDistance` is first-person or the head is local-transparent.
- **Creature legs step all at once** → alternate groups and never let a group step while the other is mid-step.
- **High-frequency raycasts on phones** → round-robin.

## Unverified / changes fast
- Writing `AnimationConstraint.Transform` under the Avatar Joint Upgrade from scripts: **unverified** — test.
- `TweenService:SmoothDamp` return values and supported types: signature confirmed on the class page (2026-12-02); behaviour **unverified**.
- IKControl property semantics (`SmoothTime`, `Priority`, `Pole`) are not described on the class page; behaviour here comes from the IK guide and practice.
- AJU + IKControl over-restriction bug status: reported on the DevForum in 2026; fix status **unverified**.
- Replication smoothness of partially simulated (non-kinematic) joints: AJU post says simulated parts can look choppy to others.

## Real-world references
- Wolfire's "Procedural animation" talk (GDC, Overgrowth) and David Rosen's work popularised spring-and-IK driven characters — the same ideas map onto IKControl + springs.
- Rain World and many indie spiders/creatures use the "step when too far from rest point" leg rule shown here.
- Roblox shooters commonly use spring-based viewmodel sway and recoil (open-source spring modules are a staple of the community).

## Sources
- https://create.roblox.com/docs/animation/inverse-kinematics — required properties, constraint rules, images (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/IKControl — properties and methods (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/enums/IKControlType — Transform 0, Position 1, Rotation 2, LookAt 3 (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/RunService — event list, none deprecated (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/TweenService — `SmoothDamp` signature (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/GuiService — `ReducedMotionEnabled` (checked 2026-12-02).
- https://devforum.roblox.com/t/avatar-joint-upgrade-for-physically-simulated-character-movement-is-now-live/4298561 — AJU behaviour (checked 2026-12-02).
- https://devforum.roblox.com/t/avatar-joint-upgrade-causes-ikcontrol-limbs-to-become-incorrectly-restricted-by-generated-ballsocketconstraint-limits/4817993 — AJU + IK bug report (title only, checked 2026-12-02).

## Related
- [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]]
- [[Animation and VFX in Roblox]]
- [[Combat and Ability VFX Recipes in Roblox]]
- [[VFX and Animation Performance in Roblox]]
- [[Character Movement Abilities in Roblox]]
- [[NPCs, Pathfinding and AI Behaviour]]
- [[Vehicles and Physics Constraints]]
- [[Cutscenes and Camera Scripting in Roblox]]
- [[Game Feel Implementation in Godot, Unity and Unreal]]
- [[Roblox Development MOC]]
