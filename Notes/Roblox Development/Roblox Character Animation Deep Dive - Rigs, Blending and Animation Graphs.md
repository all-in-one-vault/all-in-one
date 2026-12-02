---
created: 2026-12-02
updated: 2026-12-02
tags: [roblox, luau, animation, rigs, animation-graphs]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Deep guide to character animation on Roblox in 2026: R6/R15/custom/skinned rigs and the Avatar Joint Upgrade, Animation Editor vs Moon Animator vs Blender export, game-animation timing tables, priority layering, weights and fades, looping and speed sync, markers, replication rules, Animation Graphs with SetParameter, reading clip markers on the server with AnimationClipProvider, preloading, and a strict-Luau AnimationSet controller."
use-when: ["setting up animations for a player character, NPC, boss, pet or custom creature rig", "attacks pop, slide, get overridden or look stiff", "choosing between code-driven animation and Animation Graphs", "making server hit timing match the animation's marker", "importing animations from Blender into Roblox", "migrating code that touches Motor6D to the Avatar Joint Upgrade"]
stack: [roblox, luau, blender]
level: intermediate
verified: 2026-12-02
---

# Roblox Character Animation Deep Dive — Rigs, Blending and Animation Graphs

> [!summary] TL;DR
> - Pipeline: `Animation` asset → `Animator:LoadAnimation()` → `AnimationTrack` → the engine writes joint transforms (`Motor6D`, `AnimationConstraint` under the **Avatar Joint Upgrade**, or skinned-mesh `Bone`s) every frame. Load each track **once per rig**, keep it in a table, and destroy it when the rig goes away.
> - "Premium" animation is mostly **timing and layering**, not more keyframes: fast anticipation (3–8 frames), snappy strike (2–4 frames), held contact pose (2–4 frames), readable recovery, 0.1–0.2 s crossfades, upper-body attacks at `Action` over `Movement` legs, hit reactions at `Action2`+.
> - Your own character's tracks are played by **your client** and replicate; NPC/boss tracks are played by the **server**. Markers are for cosmetics on the client; the server gets hit timing from config **or** from the clip's markers read with `AnimationClipProvider:GetAnimationClipAsync()`.
> - **Animation Graphs** (full release 15 Jul 2026) do locomotion blends and state switching in a visual graph; drive them from Luau with `AnimationTrack:SetParameter(name, value)`. Parameters replicate automatically. Use code-driven tracks for one-shot attacks and emotes; use a graph for locomotion and stance blending.
> - The **Avatar Joint Upgrade** (`StarterPlayer.AvatarJointUpgrade`, live 26 Jan 2026) swaps R15 `Motor6D`s for `AnimationConstraint`s. Code that does `IsA("Motor6D")` or writes `C0`/`C1` breaks — write rig code that handles both.

## Use this note when
- You are building the animation layer for a player character, NPC, boss, mount or pet, and want it to look and feel like a top game.
- Something is wrong: an attack is overridden by walking, a pose pops, a loop hitches, an animation plays in Studio but not live, the server's damage lands before the swing.
- You are bringing animations in from Blender or deciding whether to use Animation Graphs.
- Read instead: [[Animation and VFX in Roblox]] for the short overview, VFX pool and hitstop; [[Procedural Animation and IK in Roblox]] for IK, springs, look-at and procedural creatures; [[Combat and Ability VFX Recipes in Roblox]] for the effects that ride on these animations; [[Avatars, Character Customisation and Layered Clothing]] for HumanoidDescription and avatar items; [[3D Modelling & Blender for Roblox]] for modelling and rigging in Blender.

## How Roblox animation works

```
Animation (Instance, AnimationId = rbxassetid://…)          ← an asset: KeyframeSequence, CurveAnimation or AnimationGraphDefinition
        │  Animator:LoadAnimation(animation)
        ▼
AnimationTrack (Priority, Looped, Speed, Weight, TimePosition)
        │  every frame the Animator evaluates all playing tracks,
        │  blends them per joint by priority then weight
        ▼
Joint transforms: Motor6D.Transform | AnimationConstraint (AJU) | Bone.Transform (skinned meshes)
```

- The `Animator` lives under the `Humanoid` (characters) or under an `AnimationController` (anything without a Humanoid: pets, doors, creatures, machines).
- Tracks blend **per joint**. A track that only keys the arms leaves the legs to whatever lower-priority track is playing. This is how "attack while running" works without any masks.
- The default `Animate` script (or an Animation Graph's generated `Animate` module) plays idle/walk/run/jump/fall/climb/swim. Your tracks layer on top.
- `Animator.EvaluationThrottled` (read-only) tells you when the engine is evaluating this Animator less often (LOD). Procedural code that writes joint transforms should skip work when it is true — see [[VFX and Animation Performance in Roblox]].

## Rigs

| Rig | Joints | Use for | Watch out |
|---|---|---|---|
| **R6** | 6 parts, `Motor6D`s in `Torso` | Retro combat, obbies, horror with blocky feel | Only one bend per limb; R6 animations don't play on R15 |
| **R15** | 15 parts, `Motor6D`s (or `AnimationConstraint`s with AJU) | Most games, avatar items, emotes, catalog animation packs | Proportions vary (Rthro, Classic); test on several bodies |
| **Custom Motor6D rig** | Any `Model` of parts with `Motor6D`s from one root | Bosses, mechs, pets, doors, vehicles' moving parts | One unanimated root; joint names must match what the animation was authored on |
| **Skinned mesh** (`Bone`s inside a `MeshPart`) | Bones from an FBX/glTF armature | Smooth creatures, tails, capes, faces, organic monsters | Bone count and influences cost CPU; import scale; keep the root bone still |
| **AnimationController + Animator** | Either of the above without a `Humanoid` | Pets, NPCs that don't need Humanoid physics, props | No Humanoid states; you move the root yourself |

Rules that save hours:
- **Keep the root unanimated.** Animate `LowerTorso`/hips for bobs and lunges, not `HumanoidRootPart`. Moving the root inside the clip makes the collider and the visible body disagree, so the character snaps when the clip ends. Move the character with code (`LinearVelocity`, `CFrame` on custom rigs) and match the clip to it.
- **Names are the contract.** A clip stores joint/part names. Renaming `RightHand` to `Hand_R` silently breaks every clip on that rig.
- **Author on the same proportions you ship.** A punch authored on a Classic body misses its contact pose on a tall Rthro body. Either force a body type in game settings or keep contact poses readable at all sizes.

### Avatar Joint Upgrade (AJU)
From the 26 Jan 2026 announcement:
- `StarterPlayer.AvatarJointUpgrade = Enabled` replaces R15 `Motor6D`s with force- and torque-limited `AnimationConstraint`s and adds `BallSocketConstraint`s. Joints default to `IsKinematic = true`, so animation behaves as before.
- Set `IsKinematic = false` (with `MaxForce`/`MaxTorque`) for physically reactive limbs and cheap ragdolls.
- Breaks: `IsA("Motor6D")` no longer matches, and setting `C0`/`C1`/`Part0`/`Part1` errors — use the constraint's Attachments.
- Applies only to characters spawned through the player/`HumanoidDescription` flows; existing NPC models are unchanged; R6 unaffected.
- Phase 2 (upgrade on by default) was targeted for H2 2026; whether it has happened is **unverified** as of 2026-12-02. Write rig code that works on both:

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/RigJoints.luau
-- Find the joint that drives a part, whether the rig uses Motor6D or AnimationConstraint (AJU).
local RigJoints = {}

export type Joint = Motor6D | AnimationConstraint

function RigJoints.find(character: Model, partName: string): Joint?
	local part = character:FindFirstChild(partName, true)
	if not part or not part:IsA("BasePart") then
		return nil
	end
	for _, d in part:GetChildren() do
		if d:IsA("Motor6D") then
			return d
		end
	end
	-- AJU joints live in the character; match by the attachment on this part.
	for _, d in character:GetDescendants() do
		if d:IsA("AnimationConstraint") then
			local a1 = d.Attachment1
			if a1 and a1.Parent == part then
				return d
			end
		end
	end
	return nil
end

function RigJoints.isUpgraded(character: Model): boolean
	return character:FindFirstChildWhichIsA("AnimationConstraint", true) ~= nil
end

return RigJoints
```

## Authoring tools

| Tool | Best for | Premium tips |
|---|---|---|
| **Animation Editor** (built in) | Character moves, emotes, NPC sets | Use the **Curve Editor** for easing (most "stiff" animation is linear keys); key IK handles for planted feet/hands; add events (markers) as you go; face animation for dynamic heads |
| **Moon Animator 2** (community plugin) | Cutscenes, many rigs + props + camera on one timeline | Export clips per rig for gameplay; keep cameras in [[Cutscenes and Camera Scripting in Roblox]] |
| **Blender** | Complex rigs, skinned creatures, mocap clean-up, NLA libraries | See the export checklist below |
| **Animation capture** (video → animation, in the editor) | Fast drafts of emotes and idles | Clean up feet sliding and hand contacts by hand |
| **AI generation** (Assistant, Studio MCP `generate_animation`) | Rough blocking | Treat as a draft: retime, add holds, fix loops ([[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]]) |
| **Animation Graph editor** (Avatar tab) | Locomotion blend spaces, stance switching, upper-body masks | See the Animation Graphs section |

### Blender → Roblox checklist
1. Armature bone names match the target: part names for R15/Motor6D rigs (`UpperTorso`, `LeftUpperArm`…), or your skinned mesh's bone names.
2. Apply scale/rotation on the armature before animating; animate at **30 or 60 fps** and keep it consistent across a set.
3. Root bone/`HumanoidRootPart` stays still; put locomotion in code.
4. Bake actions (NLA or "Bake Action") so constraints/IK in Blender become plain keys.
5. Export FBX with only the armature (and mesh if needed), "Only Deform Bones" when helper bones would add noise.
6. In Studio, import into the Animation Editor via its import-from-FBX option on the matching rig, check contact frames, add markers, publish. (Exact menu labels change between Studio versions — **unverified** wording.)
7. Publish under the experience's owner (user or group). Owner mismatch is the #1 "works in Studio, not live" bug ([[Animation and VFX in Roblox]]).

## Timing: what premium animation looks like in numbers

Numbers at 60 fps (frames ÷ 60 = seconds). Starting values from common action-game practice, not Roblox rules.

| Move | Anticipation | Strike / action | Hold (contact) | Recovery | Total | Notes |
|---|---|---|---|---|---|---|
| Light punch / jab | 3–5 f | 2–3 f | 2–3 f | 8–12 f | 0.25–0.35 s | Fast enough to chain; cancel window in recovery |
| Heavy swing | 10–18 f | 3–4 f | 4–6 f | 15–24 f | 0.6–0.9 s | Big wind-up reads as power; pair with hitstop |
| Ground slam | 15–25 f | 3 f | 6–8 f | 20–30 f | 0.8–1.1 s | Telegraph the wind-up for PvP fairness |
| Dash | 2–4 f | 6–10 f | — | 6–10 f | 0.25–0.4 s | Lean into direction; arms trail |
| Jump take-off | 3–4 f crouch | — | — | — | — | Skip anticipation if input latency matters (platformers) |
| Hit reaction (light) | 0 | 2 f snap | 2–4 f | 8–14 f | 0.2–0.3 s | Play at `Action2`+; direction-aware variants |
| Idle breathing loop | — | — | — | — | 2–4 s | Chest/shoulders ±1–2°, hips tiny; never static |
| Walk cycle | — | — | — | — | 0.8–1.1 s per 2 steps | Match stride to `WalkSpeed` (see speed sync) |

Principles that make the difference:
- **Ease the keys.** Ease-out into contacts, ease-in out of holds. Linear interpolation between every key is what makes amateur animation look robotic.
- **Overlap and follow-through.** Head, hands and accessories settle 2–4 frames after the body. Offset keys instead of keying everything on the same frame.
- **Arcs.** Fists and swords travel on arcs, not straight lines; the trail VFX exposes bad arcs instantly.
- **Silhouette.** The contact frame must read from behind and from the side at phone size.
- **Variants.** Two or three idle, hit-react and attack variants picked at random avoid the "copy-paste" look.

## Priorities and layering patterns

Priorities (from the enum docs): `Core` 1000 (treated as the lowest layer), `Idle` 0, `Movement` 1, `Action` 2, `Action2` 3, `Action3` 4, `Action4` 5. Higher priority wins **per joint**; same priority blends by weight.

| Layer | Priority | Examples | Rule |
|---|---|---|---|
| Base pose / fallback | `Core` | Default stance on custom rigs | Never stops |
| Idle | `Idle` | Breathing, idle fidgets | Loop; random variant every 8–15 s |
| Locomotion | `Movement` | Walk, run, crouch walk, swim | Driven by speed; full body |
| Actions | `Action` | Attacks, tool use, emotes, interact | Upper body only when the player can still move |
| Overlay actions | `Action2` | Reload over an aim pose, block over walk | Key only the joints you need |
| Reactions | `Action3` | Hit flinch, stagger | Short; may interrupt actions |
| Overrides | `Action4` | Stun, grab, finisher, cutscene pose | Full body; locks input |

- **Partial-body clips:** delete keys on legs/hips for "upper-body" versions of attacks. Keep two versions of moves that are used both standing and running.
- **Masks in graphs:** the Animation Graph `Mask` node isolates joints, so one full-body clip can be reused as upper-body only.
- **Never fight priority with weight.** If walking overrides an attack, raise the attack's priority; don't push its weight above 1.

## Weights, fades and blending

`track:Play(fadeTime, weight, speed)`; `track:Stop(fadeTime)`; `track:AdjustWeight(weight, fadeTime)`; defaults are fadeTime 0.1, weight 1, speed 1. `WeightCurrent`/`WeightTarget` are read-only for checks.

| Transition | Fade in | Fade out | Why |
|---|---|---|---|
| Idle ↔ walk | 0.2–0.3 s | 0.2–0.3 s | Soft; nobody watches this frame |
| Into an attack | 0.03–0.08 s | — | Responsiveness beats smoothness |
| Attack → next combo hit | 0.05 s | 0.05 s | Crisp chains |
| Attack ending into locomotion | — | 0.15–0.25 s | Hides the pose change |
| Hit reaction | 0–0.05 s | 0.1–0.2 s | Must look like an impact |
| Emote start/stop | 0.2–0.3 s | 0.3 s | Gentle |
| Stun/override | 0.05 s | 0.2 s | — |

- **Crossfade by slot.** Give each track a "slot" (`Upper`, `Full`, `React`). Playing into a slot stops the previous track in that slot with the new track's fade. This removes most pops and "two attacks at once" bugs.
- **Blend locomotion by weight.** For custom rigs without a graph: play walk and run together at `Movement` and drive their weights from speed (walk weight `1 - a`, run weight `a`) with matched cycle lengths. Animation Graphs do this better with `Blend1D`.

## Looping and speed sync

- Set `Looped` in code before playing. `DidLoop` fires each loop; `Ended` fires when a track has fully stopped and finished fading (`Stopped` and `KeyframeReached` are deprecated).
- **Speed sync:** a walk clip authored for 16 studs/s should play at `speed / 16`. Clamp to 0.5–1.6× and swap to the run clip above ~1.4× so feet don't skate.
- **Attack-speed upgrades:** `track:AdjustSpeed(1.25)` on the client **and** divide the server's hit delay by the same factor read from server data.
- **Sync two rigs** (grab, duo emote): start both tracks in the same frame, then set `TimePosition` on the follower to the leader's each time `DidLoop` fires.
- **Loops that hitch:** first and last frame must match exactly, and tangents should be smooth across the seam (copy the first key to the end, flatten tangents).

## Markers and hit timing

- Add markers in the editor (Animation Events). Listen with `track:GetMarkerReachedSignal("Hit")`, which passes the marker's string value. `GetTimeOfKeyframe(name)` reads **named keyframes**, which is not the same as markers.
- Markers are **cosmetic triggers** on the client: footstep sounds, trail on/off, dust, hit-spark prediction.
- The **server** decides when a hit happens. Two good sources:
  1. A config table: `{ HitTime = 0.22 }` — simple, but drifts when the animator retimes the clip.
  2. The clip itself: read markers once on the server with `AnimationClipProvider:GetAnimationClipAsync(id)` and cache `Hit` times. The animator can retime freely and the server follows.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/ClipTiming.luau
-- Reads marker times from published KeyframeSequence clips so server hit windows match the animation.
local AnimationClipProvider = game:GetService("AnimationClipProvider")

export type Timing = { length: number, markers: { [string]: { number } } }

local cache: { [string]: Timing } = {}
local loading: { [string]: boolean } = {}

local ClipTiming = {}

local function readKeyframeSequence(seq: KeyframeSequence): Timing
	local markers: { [string]: { number } } = {}
	local length = 0
	for _, kf in seq:GetKeyframes() do
		local keyframe = kf :: Keyframe
		length = math.max(length, keyframe.Time)
		for _, m in keyframe:GetMarkers() do
			local marker = m :: KeyframeMarker
			local list = markers[marker.Name]
			if not list then
				list = {}
				markers[marker.Name] = list
			end
			table.insert(list, keyframe.Time)
		end
	end
	for _, list in markers do
		table.sort(list)
	end
	return { length = length, markers = markers }
end

-- Call at server start for every combat clip; yields.
function ClipTiming.preload(animationId: string)
	if cache[animationId] or loading[animationId] then
		return
	end
	loading[animationId] = true
	local ok, clip = pcall(function()
		return AnimationClipProvider:GetAnimationClipAsync(animationId)
	end)
	loading[animationId] = nil
	if ok and clip and clip:IsA("KeyframeSequence") then
		cache[animationId] = readKeyframeSequence(clip)
	elseif ok and clip then
		-- CurveAnimation clips store markers differently (MarkerCurve); fall back to config.
		warn(("ClipTiming: %s is a %s; use config timing"):format(animationId, clip.ClassName))
	else
		warn("ClipTiming: failed to load " .. animationId)
	end
end

-- Seconds from track start to the first marker `name`, scaled by playback speed.
function ClipTiming.markerTime(animationId: string, name: string, speed: number, fallback: number): number
	local timing = cache[animationId]
	local list = timing and timing.markers[name]
	local t = if list and list[1] then list[1] else fallback
	return t / math.max(speed, 0.05)
end

return ClipTiming
```

Reading clips on the server needs the asset to be accessible to the experience (same owner). `CurveAnimation` marker reading is **unverified** — keep a config fallback.

## Replication rules

| What | Who plays it | What others see |
|---|---|---|
| Your own character's tracks via its `Animator` | Your client | Replicated to everyone (the classic rule for character Animators) |
| Server-owned NPCs, bosses | Server | Replicated to all clients |
| Client-only visuals (local pets, UI rigs, viewmodels) | Each client | Nothing; each client runs its own |
| Animation Graph parameters | Owning client for players, server for NPCs (Automatic mode) | Replicated automatically, coalesced per frame, small delay |
| Animation Graph under `AuthorityMode = Server` | Server simulates; owning client predicts | Server state (selections, transition progress, seeds) replicates |
| Marker signals | Fire where the track is evaluated | Don't rely on another player's markers reaching your client at a precise time — **unverified**; trigger shared cosmetics from the server's VFX event instead |
| `AdjustSpeed`, `TimePosition` on replicated tracks | Owner | Usually replicate; exact propagation **unverified** — test with two clients |

Practical consequences:
- Don't play the local player's attack on the server "so others see it" — it already replicates, and doing both doubles tracks.
- Server-played tracks on players fight the client's tracks. Only do it for scripted moments (grabs, cutscenes) and stop the client's tracks first.
- For other players' effects, the server's VFX event is the source of truth ([[Combat and Ability VFX Recipes in Roblox]]).

## Animation Graphs (2026)

Full release on **15 Jul 2026** (DevForum). The editor lives in the Avatar tab → Graph Editor; select a rig and create a graph. Saved graphs are `AnimationGraphDefinition` assets you load with `Animator:LoadAnimation()` like any clip.

| Node | Use |
|---|---|
| `Clip` | Plays one clip (trim start/end) |
| `Sequence`, `Random Sequence` | Ordered or random chains (idle variants); loop count 0 = infinite |
| `Blend1D` | Speed-based locomotion (idle → walk → run), phase sync keeps feet matched |
| `Blend2D` | Strafe sets (forward/back/left/right) from a 2D input |
| `Select`, `Priority Select` | Stance/state switching by parameter (unarmed, sword, bow) |
| `Mask` | Limit an input to some joints (upper-body reuse) |
| `Over`, `Add`, `Subtract` | Layering and additive offsets (lean, breathing) with weights |

Driving it from Luau:

Not run — check before use.

```lua
--!strict
-- StarterCharacterScripts/GraphDriver.client.luau (Automatic mode: the owning client sets parameters)
local RunService = game:GetService("RunService")

local character = script.Parent :: Model
local humanoid = character:WaitForChild("Humanoid") :: Humanoid
local animator = humanoid:WaitForChild("Animator") :: Animator
local root = character:WaitForChild("HumanoidRootPart") :: BasePart

local graph = Instance.new("Animation")
graph.AnimationId = "rbxassetid://0000000000" -- your published graph
local track = animator:LoadAnimation(graph)
track:Play(0.2)

local lastSpeed = -1
RunService.Heartbeat:Connect(function()
	local v = root.AssemblyLinearVelocity
	local planar = Vector3.new(v.X, 0, v.Z).Magnitude
	-- Quantise so we don't replicate tiny changes every frame.
	local speed = math.floor(planar * 2 + 0.5) / 2
	if speed ~= lastSpeed then
		lastSpeed = speed
		track:SetParameter("Speed", speed)
	end
end)

humanoid.StateChanged:Connect(function(_, new)
	track:SetParameter("Airborne", new == Enum.HumanoidStateType.Freefall or new == Enum.HumanoidStateType.Jumping)
end)

-- Stance from server data (attribute set by the server when a weapon is equipped).
local function syncStance()
	local stance = character:GetAttribute("Stance")
	track:SetParameter("Stance", if typeof(stance) == "string" then stance else "Unarmed")
end
character:GetAttributeChangedSignal("Stance"):Connect(syncStance)
syncStance()
```

Graph facts and limits (docs checked 2026-12-02):
- `SetParameter` values from the same frame are coalesced (last wins). Parameters set in the editor pane create attributes on the graph instance.
- Generated `Animate` module + `RunClient`/`RunServer` scripts; which run depends on `Workspace.AuthorityMode` when created (NPC: `RunServer`; player + Automatic: `RunClient`; player + Server: both).
- Transition curves support only `Linear` and `CubicV2`. `PreviewInStudio` doesn't work under Server authority.
- Marker events bubble up the graph weighted by influence; `GetMarkerReachedSignal` on the graph track sees them.
- Missing (requested on the forum, not announced): nested graphs, inertialization, mirroring, markers driving graph logic. State Machine Nodes and Luau Expressions are on the RDC 2026 roadmap for mid 2027.

**Use graphs for** locomotion, strafing, stance sets and idle variety. **Keep code-driven tracks for** attacks, combos, emotes and scripted moments where you need exact start/stop control and markers you handle yourself.

## Preloading and memory

- Preload combat and UI-reveal animations during the loading screen so the first attack doesn't stall: `ContentProvider:PreloadAsync({ animA, animB })` with `Animation` instances.
- One `Animation` instance per id, shared; one `AnimationTrack` per rig per id. Store them in a table keyed by name.
- On `CharacterRemoving`/rig destroy: stop and `Destroy()` tracks, disconnect marker connections. Tracks reference the rig; leaked connections keep it alive.
- Load-on-demand for rarely used sets (100 emotes): load when the emote wheel opens, destroy after 60 s unused.

## Code: AnimationSet controller (client or server)

A per-rig controller with slots, crossfades, speed scaling, marker handlers and cleanup. Use it for the local character (client), for NPCs (server) and for pets (client, AnimationController).

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/AnimationSet.luau
export type Slot = "Full" | "Upper" | "React" | "Override" | "Loop"

export type ClipDef = {
	id: string,
	priority: Enum.AnimationPriority,
	looped: boolean,
	slot: Slot,
	fadeIn: number?,
	fadeOut: number?,
	speed: number?,
}

export type AnimationSet = {
	play: (self: AnimationSet, name: string, speedMul: number?) -> AnimationTrack?,
	stop: (self: AnimationSet, name: string, fade: number?) -> (),
	stopSlot: (self: AnimationSet, slot: Slot, fade: number?) -> (),
	onMarker: (self: AnimationSet, name: string, marker: string, fn: (string) -> ()) -> (),
	track: (self: AnimationSet, name: string) -> AnimationTrack?,
	setGlobalSpeed: (self: AnimationSet, mul: number) -> (),
	destroy: (self: AnimationSet) -> (),
}

type Internal = AnimationSet & {
	_animator: Animator,
	_defs: { [string]: ClipDef },
	_tracks: { [string]: AnimationTrack },
	_slotOwner: { [Slot]: string },
	_conns: { RBXScriptConnection },
	_globalSpeed: number,
}

local animationCache: { [string]: Animation } = {}
local function animationFor(id: string): Animation
	local a = animationCache[id]
	if not a then
		a = Instance.new("Animation")
		a.AnimationId = id
		animationCache[id] = a
	end
	return a
end

local AnimationSet = {}
AnimationSet.__index = AnimationSet

function AnimationSet.new(animator: Animator, defs: { [string]: ClipDef }): AnimationSet
	local self = setmetatable({
		_animator = animator,
		_defs = defs,
		_tracks = {},
		_slotOwner = {},
		_conns = {},
		_globalSpeed = 1,
	}, AnimationSet) :: any
	for name, def in defs do
		local track = animator:LoadAnimation(animationFor(def.id))
		track.Priority = def.priority
		track.Looped = def.looped
		self._tracks[name] = track
	end
	table.insert(self._conns, animator.AncestryChanged:Connect(function(_, parent)
		if parent == nil then
			self:destroy()
		end
	end))
	return self :: AnimationSet
end

function AnimationSet.track(self: Internal, name: string): AnimationTrack?
	return self._tracks[name]
end

function AnimationSet.stopSlot(self: Internal, slot: Slot, fade: number?)
	local owner = self._slotOwner[slot]
	if owner then
		local t = self._tracks[owner]
		local def = self._defs[owner]
		if t and t.IsPlaying then
			t:Stop(fade or (def and def.fadeOut) or 0.15)
		end
		self._slotOwner[slot] = nil
	end
end

function AnimationSet.play(self: Internal, name: string, speedMul: number?): AnimationTrack?
	local def = self._defs[name]
	local track = self._tracks[name]
	if not def or not track then
		warn("AnimationSet: unknown clip " .. name)
		return nil
	end
	local fadeIn = def.fadeIn or 0.08
	-- Crossfade: the new clip's fade-in is the old clip's fade-out, so the pose never pops.
	local owner = self._slotOwner[def.slot]
	if owner and owner ~= name then
		local old = self._tracks[owner]
		if old and old.IsPlaying then
			old:Stop(fadeIn)
		end
	end
	self._slotOwner[def.slot] = name
	local speed = (def.speed or 1) * (speedMul or 1) * self._globalSpeed
	if track.IsPlaying then
		track.TimePosition = 0
		track:AdjustSpeed(speed)
	else
		track:Play(fadeIn, 1, speed)
	end
	return track
end

function AnimationSet.stop(self: Internal, name: string, fade: number?)
	local track = self._tracks[name]
	local def = self._defs[name]
	if track and track.IsPlaying then
		track:Stop(fade or (def and def.fadeOut) or 0.15)
	end
	if def and self._slotOwner[def.slot] == name then
		self._slotOwner[def.slot] = nil
	end
end

function AnimationSet.onMarker(self: Internal, name: string, marker: string, fn: (string) -> ())
	local track = self._tracks[name]
	if track then
		table.insert(self._conns, track:GetMarkerReachedSignal(marker):Connect(fn))
	end
end

-- For slow-motion, hitstop or attack-speed buffs on everything at once.
function AnimationSet.setGlobalSpeed(self: Internal, mul: number)
	self._globalSpeed = mul
	for name, track in self._tracks do
		if track.IsPlaying then
			local def = self._defs[name]
			track:AdjustSpeed((def and def.speed or 1) * mul)
		end
	end
end

function AnimationSet.destroy(self: Internal)
	for _, c in self._conns do
		c:Disconnect()
	end
	table.clear(self._conns)
	for _, t in self._tracks do
		t:Stop(0)
		t:Destroy()
	end
	table.clear(self._tracks)
end

return AnimationSet
```

Notes:
- Replaying a looping track that is already playing just resets it; one-shots restart cleanly.
- `setGlobalSpeed(0)` gives full-body hitstop; restore with `setGlobalSpeed(1)` after 40–80 ms.
- On the server, use the same module for NPCs so animator logic is shared.

### Code: locomotion speed sync for custom rigs without a graph

Not run — check before use.

```lua
--!strict
-- Blend walk/run by speed for an AnimationController rig (pet, mount, creature). Client or server.
local RunService = game:GetService("RunService")
local AnimationSet = require(script.Parent.AnimationSet)

local WALK_AUTHORED = 8   -- studs/s the walk clip was animated for
local RUN_AUTHORED = 20
local BLEND_START, BLEND_END = 10, 16

return function(set: AnimationSet.AnimationSet, root: BasePart): RBXScriptConnection
	local walk = set:track("Walk")
	local run = set:track("Run")
	local idle = set:track("Idle")
	assert(walk and run and idle, "needs Walk, Run, Idle")
	for _, t in { idle, walk, run } do
		t.Looped = true
		t:Play(0, 0.001, 1)
	end
	local smoothed = 0
	return RunService.Heartbeat:Connect(function(dt)
		local v = root.AssemblyLinearVelocity
		local speed = Vector3.new(v.X, 0, v.Z).Magnitude
		smoothed += (speed - smoothed) * math.min(1, dt * 10)
		local moving = math.clamp(smoothed / 2, 0, 1)
		local a = math.clamp((smoothed - BLEND_START) / (BLEND_END - BLEND_START), 0, 1)
		idle:AdjustWeight(math.max(0.001, 1 - moving), 0.1)
		walk:AdjustWeight(math.max(0.001, moving * (1 - a)), 0.1)
		run:AdjustWeight(math.max(0.001, moving * a), 0.1)
		walk:AdjustSpeed(math.clamp(smoothed / WALK_AUTHORED, 0.5, 1.6))
		run:AdjustSpeed(math.clamp(smoothed / RUN_AUTHORED, 0.6, 1.5))
	end)
end
```

Tiny non-zero weights keep tracks "alive" so phases stay aligned; Animation Graph `Blend1D` with phase sync is the cleaner option for player characters.

## Decision guide

| If… | Then… |
|---|---|
| Player locomotion with strafing or stances | Animation Graph (`Blend1D`/`Blend2D` + `Select`), `SetParameter` from the client |
| Attacks, combos, emotes, abilities | Code-driven tracks via `AnimationSet`, slots and markers |
| Pet, mount, creature, machine | `AnimationController` + `Animator`; custom Motor6D rig or skinned Bones |
| Organic creature with tail/tentacles | Skinned mesh with Bones + procedural chain ([[Procedural Animation and IK in Roblox]]) |
| Cutscene with cameras and many rigs | Moon Animator or the cutscene player in [[Cutscenes and Camera Scripting in Roblox]] |
| Physically reactive limbs, ragdoll | Avatar Joint Upgrade with `IsKinematic = false` on chosen joints |
| Server must know when a swing lands | Marker times via `ClipTiming` (or config fallback) |
| Lots of emotes | Load on demand, destroy unused tracks |

## What great looks like
- [ ] Every move has anticipation → strike → hold → recovery with eased curves; nothing is linear-interpolated end to end.
- [ ] Own attack starts within one frame of input (≤ 0.08 s fade), even before the server replies.
- [ ] No pops: every transition goes through a slot crossfade; nothing snaps when a track ends.
- [ ] Feet don't skate: walk/run speed-synced or graph-blended; turning in place has a step or shuffle.
- [ ] Upper-body attacks while running keep legs running; hit reactions layer on top without cancelling the run.
- [ ] Idles breathe and have 2–3 variants; NPCs don't idle in lockstep (random start `TimePosition`).
- [ ] Server hit timing matches the marker within one frame at every attack speed.
- [ ] Works on R15 Classic and Rthro proportions, and with the Avatar Joint Upgrade both on and off.
- [ ] No warnings about track limits after 30 minutes of play; tracks destroyed on respawn.
- [ ] All animations owned by the experience owner; none fail live.

## Worked example 1: battlegrounds three-hit combo with cancel windows

A PvP fighting game ([[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]).

1. **Clips** (R15, 60 fps): `M1_1` 0.30 s (marker `Hit` at 0.10), `M1_2` 0.32 s (`Hit` 0.11), `M1_3` heavy 0.55 s (`Hit` 0.24, `Launch` 0.25). Slot `Upper` for 1–2 so players can move, `Full` for 3 (commit). Priority `Action`; `HitReact_L/R/Back` at `Action3`; `Stunned` loop at `Action4`.
2. **Client input:** pressing M1 calls `set:play("M1_" .. comboIndex)`, sends `AttackRequest(comboIndex)` to the server. A buffered press during the last 40 % of a clip queues the next hit; after `Ended` + 0.35 s with no press, the combo resets to 1.
3. **Cosmetics:** `onMarker("M1_3", "Hit")` triggers the local hit-spark prediction and 60 ms `setGlobalSpeed(0)` hitstop.
4. **Server:** on start, `ClipTiming.preload` for the three ids. On request: rate-limit, check combo order and cooldown from server state, then `task.delay(ClipTiming.markerTime(id, "Hit", attackSpeed, 0.1), resolveHit)`. Hitbox and damage per [[Combat, Hitboxes and Server Authority]]; the server fires the VFX event and sets `Stunned` on the victim.
5. **Victim client:** sees the `Stunned` attribute → `set:play("HitReact_" .. dir)` then the stun loop; inputs locked until the attribute clears.
6. **Test:** two clients at 150 ms simulated latency — the attacker's swing feels instant; the victim's flinch arrives with the server event; the hit lands on the visible contact frame for the attacker.

## Worked example 2: simulator pet on a custom rig (client-only)

Each client spawns its own visual pets ([[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]], [[Performance, Streaming and Mobile]]).

1. **Rig:** a `MeshPart` body as root, `Motor6D`s to head, ears and four feet; an `AnimationController` + `Animator` in the model.
2. **Clips:** `Idle` (2.4 s loop, ear flicks at 1.2 s), `Walk` (0.5 s loop, authored for 12 studs/s), `Hop` (0.35 s one-shot used as a run substitute), `Celebrate` (0.9 s; plays when the server confirms a pickup).
3. **Controller:** `AnimationSet.new(animator, defs)`; the locomotion blender above with `WALK_AUTHORED = 12`; random `TimePosition` on `Idle` so ten pets never breathe together.
4. **LOD:** pets more than 80 studs from the camera stop `Walk` and freeze `Idle` (`AdjustSpeed(0)`); off-screen pets skip blending updates.
5. **Juice:** `Celebrate` with a squash-stretch via a `UIScale`-like model scale tween is optional; keep scale changes on the client only.
6. **Check:** 6 pets × 12 players nearby on a low-end phone stays above 30 FPS; pets look alive (no lockstep, no foot skate).

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| `Humanoid:LoadAnimation()` | Deprecated path from old tutorials | `Animator:LoadAnimation()` |
| Loading a track inside the attack function | Track count grows every attack | Load once per rig into a table |
| Animating `HumanoidRootPart` for lunges | Collider and body desync, snap at the end | Animate hips; move the root with physics/code |
| Raising `Weight` to beat walking | Priority wins per joint, weight only blends equals | Use `Action`+ priority or upper-body clips |
| `Stopped`/`KeyframeReached` events | Deprecated | `Ended`, `GetMarkerReachedSignal` |
| Damage on a client marker | Exploitable, latency-dependent | Server timer from config or `ClipTiming` |
| Playing the local player's attack on the server too | Double tracks, jitter | Client plays; it replicates |
| `IsA("Motor6D")` everywhere | Breaks under the Avatar Joint Upgrade | `RigJoints.find` handles both |
| Linear keys, no holds | Looks robotic | Eased curves, 2–4 frame contact holds |
| Same idle start time for every NPC | Lockstep crowd | Random `TimePosition` and variants |
| `SetParameter` every Heartbeat with raw floats | Replication noise | Quantise and only send changes |

## FAQ

**Q: Graph or code for locomotion?**
Graph for players and humanoid NPCs (phase-synced blends, replicated parameters). Code blend for simple pets or when you need to support rigs without a graph.

**Q: Can an Animation Graph play my attack combos?**
It can with `Select`/`Sequence` nodes and triggers, but exact cancel windows and marker-driven gameplay are easier in code today. Keep attacks as separate tracks layered over the graph.

**Q: Why does my animation look fine in the editor but stiff in game?**
Usually fade times of 0 or 0.1 everywhere, missing holds, or the clip is overridden per-joint by walking. Check priority, add eased holds, and tune fades from the table.

**Q: How do I make two players' animations sync for a grab?**
Server decides the grab, plays both tracks on the server (or tells both clients the start time via `GetServerTimeNow`), and sets the follower's `TimePosition` from the leader.

**Q: Should NPC animations run on the server?**
Yes for gameplay NPCs (server owns them). Purely decorative crowds can be client-spawned and animated locally.

**Q: How many tracks can one Animator hold?**
A cap exists and warns when exceeded (commonly reported as 256 — **unverified**). Load once and destroy unused tracks and it never matters.

**Q: R6 or R15 for a new game?**
R15 unless the style demands R6; catalog animation packs, emotes, IK and layered clothing all assume R15.

**Q: Does the Avatar Joint Upgrade change how my animations look?**
Not with kinematic joints (the default). It changes code that touches joints and lets you opt in to physical limbs.

## Pitfalls
- **Owner mismatch** → clip fails live. Publish to the group/user that owns the experience.
- **Clip authored on a different rig** → twisted limbs. Author on the exact rig (including AJU vs Motor6D if you write joints in code).
- **Root motion in the clip** → character snaps back. Keep the root still.
- **Unquantised graph parameters** → constant replication. Quantise and send on change.
- **Forgetting `Looped` in code** → idle plays once. Set it before `Play`.
- **Not cleaning up on respawn** → marker handlers fire on dead rigs. `destroy()` on `CharacterRemoving`.
- **`TimePosition` writes every frame** → stutter. Only on sync events.
- **Attack speed changed on the client only** → server hit lands late. Scale both from server data.

## Unverified / changes fast
- Avatar Joint Upgrade Phase 2 (default Enabled) date: targeted H2 2026; not confirmed as of 2026-12-02. Phase 3 removes the property; Motor6D deprecation planned.
- Exact replication of `AdjustSpeed`, `TimePosition` and markers for other clients: test with two clients.
- Animator track cap (commonly 256): **unverified**.
- Reading markers from `CurveAnimation` via `AnimationClipProvider`: **unverified**; KeyframeSequence path uses `Keyframe:GetMarkers()`.
- Blender import menu wording in the Animation Editor: **unverified** for the current Studio build.
- Animation Graph roadmap (State Machine Nodes, Luau Expressions, mid 2027; New Default Movement with motion matching and root motion, early 2027) — RDC 2026, dates may slip.

## Real-world references
- Battlegrounds-style fighters (e.g. the genre led by The Strongest Battlegrounds) are built on short `Action`-priority M1 chains with marker-timed VFX and server stuns.
- Catalog animation packs show the default `Animate` state names (`run`, `walk`, `idle` with weighted variants) that custom packs replace.
- The Animation Graphs launch post includes community-built locomotion graphs (Blend2D strafe sets) worth studying.

## Sources
- https://create.roblox.com/docs/reference/engine/classes/AnimationTrack — members, defaults, `SetParameter`/`GetParameter`, deprecated `Stopped`/`KeyframeReached` (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/Animator — `LoadAnimation`, `GetPlayingAnimationTracks`, `EvaluationThrottled`, `PreferLodEnabled` (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/AnimationClipProvider — `GetAnimationClipAsync`, deprecated sync variants (checked 2026-12-02).
- https://create.roblox.com/docs/animation/using — Animator/AnimationController setup, Animate script ids and weights (checked 2026-12-02).
- https://create.roblox.com/docs/animation/graph-editor — nodes, `SetParameter`, replication modes, generated scripts, curve limits (checked 2026-12-02).
- https://devforum.roblox.com/t/full-release-animation-graphs-create-complex-character-motion-visually/4739840 — full release 15 Jul 2026, node list, parameters, known issues (checked 2026-12-02).
- https://devforum.roblox.com/t/avatar-joint-upgrade-for-physically-simulated-character-movement-is-now-live/4298561 — AJU live 26 Jan 2026, breaking changes, phases (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/enums/AnimationPriority — priority values (checked 2026-11-28 in [[Animation and VFX in Roblox]]).
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — animation roadmap items (checked 2026-12-02).

## Related
- [[Animation and VFX in Roblox]]
- [[Procedural Animation and IK in Roblox]]
- [[Combat and Ability VFX Recipes in Roblox]]
- [[VFX and Animation Performance in Roblox]]
- [[Combat, Hitboxes and Server Authority]]
- [[Cutscenes and Camera Scripting in Roblox]]
- [[Avatars, Character Customisation and Layered Clothing]]
- [[Character Movement Abilities in Roblox]]
- [[3D Modelling & Blender for Roblox]]
- [[Game Feel and Juice]]
- [[Roblox Development MOC]]
