---
created: 2026-11-28
updated: 2026-12-02
verified: 2026-11-28
tags: [roblox, luau, animation, vfx, particles]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Making and playing animations and visual effects on Roblox: Animation Editor vs Moon Animator, publishing and ownership, AnimationPriority values and blending, marker events for hit frames and footsteps, IKControl, ParticleEmitter/Beam/Trail tuning tables, a pooled client VFX player driven by the server, and performance budgets for mobile."
use-when: ["animating a character, tool, NPC or pet in Roblox", "an animation doesn't play or is overridden by walking", "syncing damage or sounds to an animation frame", "making hit sparks, auras, slashes, beams or trails", "VFX lag on phones", "deciding whether effects run on the server or the client"]
stack: [roblox, luau]
level: intermediate
---

# Animation and VFX in Roblox

> [!summary] TL;DR
> - Animate in the built-in **Animation Editor** (free, fine for most work) or **Moon Animator 2** (community plugin, better for cutscenes and props). Publish to get an asset id; the animation must be **owned by the game's owner (user or group)** or it won't load in live games.
> - Play animations through `Animator:LoadAnimation` and **cache the tracks**. Pick a priority: `Core` (1000) < `Idle` (0) < `Movement` (1) < `Action` (2) < `Action2` (3) < `Action3` (4) < `Action4` (5) — attacks are `Action` or higher so walking doesn't override them. (`Core` has the highest number but is meant for the lowest-importance default animations; Roblox treats it as lowest.)
> - Use **animation markers** (`track:GetMarkerReachedSignal("Hit")`) for sounds and VFX timing on the client. Damage timing comes from the **server**, not from a client marker.
> - Effects are **cosmetic and client-side**: the server sends "play effect X at Y" (often an `UnreliableRemoteEvent`), each client spawns it from a pool. Never create particles on the server every hit.
> - Particle budget: prefer `Emit(n)` bursts over high `Rate`, keep `Lifetime` short, use flipbooks instead of many emitters, and turn emitters off when not visible. Test on a low-end phone.

## Use this note when
- You're adding animations to characters, NPCs, tools or pets, or fixing ones that don't play.
- You're building hit effects, abilities, auras or environment VFX.
- Read instead: [[Combat, Hitboxes and Server Authority]] for damage timing and hit validation; [[Avatars, Character Customisation and Layered Clothing]] for rigs and R6/R15; [[Performance, Streaming and Mobile]] for full profiling; [[Game Feel and Juice]] for why effects matter; [[Audio and Sound Design on Roblox]] for sound sync.

## Making animations

| Tool | Cost | Strengths | Weak spots |
|---|---|---|---|
| **Animation Editor** (built in) | Free | Keyframes, easing, Curve Editor, IK in editor, events/markers, face animation, video-to-animation capture | Cutscenes with cameras and props are clunky |
| **Moon Animator 2** (plugin by a community creator) | Paid (price **unverified**) | Animating many rigs, props, cameras and lights on one timeline; easing presets | Third-party; export flow differs; check updates |
| **Blender** + export | Free | Complex rigs, mocap clean-up, shared with modelling | Export pipeline (FBX), bone naming, scale |
| **Assistant / `generate_animation`** (Studio MCP) | Included | Quick drafts from text | Quality varies; review timing and loops |
| **Animation Graphs** (full release July 2026, per [[Studio Workflow, Tooling and Testing]]) | Built in | State-machine blending without hand-written code | Newer; fewer tutorials |

Rig basics:
- R15 has 15 parts joined by `Motor6D`s; R6 has 6. Animations are rig-specific.
- Custom rigs (pets, monsters): every moving part needs a `Motor6D` (or a skinned mesh with `Bone`s), one root part, and an `AnimationController` + `Animator` instead of a `Humanoid` if it's not a character.
- Keep `HumanoidRootPart` (or the root) **unanimated** — moving the root in an animation causes desync and weird collisions. Move the character with code.

### Publishing and ownership
- Animation Editor → `…` → *Publish to Roblox* → you get an `rbxassetid://` id.
- **Publish under the same owner as the game.** For a group game, publish the animation to the group. An animation owned by someone else won't play in your live game (it may play in Studio for its owner — the classic "works for me, not for players" bug).
- Asset permissions can grant use of an asset to other experiences/creators (**unverified** whether this covers every animation case in late 2026; re-check the asset privacy docs).

## Playing animations

### Where to play
| Rig | Play on | Why |
|---|---|---|
| A player's own character | That player's **client** (LocalScript) | Character animations played through the character's `Animator` by its owner replicate to everyone |
| NPCs, bosses, pets controlled by the server | **Server** | Server owns them; replication is automatic |
| Visual-only pets each client spawns itself | Each client | Not replicated; nothing to sync |
| Emotes requested by a player | Client plays; server validates if it matters (e.g. paid emotes) | |

### Priorities and blending

| `Enum.AnimationPriority` | Value | Use for |
|---|---|---|
| `Core` | 1000 | Lowest importance — default fallback animations (Roblox treats Core as the bottom layer despite the number) |
| `Idle` | 0 | Idle loops |
| `Movement` | 1 | Walk, run, jump, fall |
| `Action` | 2 | Attacks, tool use, emotes |
| `Action2`–`Action4` | 3–5 | Layered actions (e.g. upper-body reload over an Action pose, hit reactions over attacks) |

- Higher priority overrides lower **per joint** — an upper-body-only attack keeps the legs walking.
- Same priority → tracks blend by `Weight`. `track:AdjustWeight(w, fadeTime)`.
- `track:Play(fadeTime, weight, speed)`; `track:Stop(fadeTime)`; `track:AdjustSpeed(s)` (e.g. attack speed upgrades).
- Set `Looped` and `Priority` in the editor **or** in code before playing; code is clearer and survives re-publishes.
- An `Animator` has a cap on loaded tracks; loading a new track every attack eventually warns about the limit (commonly reported as 256 — **unverified** exact figure). Load once, reuse.

The Core/Idle ordering point above is worth testing in your own game — the enum values alone suggest otherwise. If an animation seems to vanish under walking, raise it to `Action`.

### Markers (events)
Add named markers in the editor (right-click the timeline → *Add Animation Event*). In code:

```lua
track:GetMarkerReachedSignal("Footstep"):Connect(function(param: string) ... end)
```

Use markers for **cosmetics** — sounds, dust, slash trails. For damage, the server decides the hit time (e.g. `startTime + 0.25 s` from config) and validates; a client marker is a client claim.

### Animation controller (client, own character)

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/AnimationController.client.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local VFX = require(ReplicatedStorage.Shared.VFX)

type Def = { Id: string, Priority: Enum.AnimationPriority, Looped: boolean }
local DEFS: { [string]: Def } = {
	Punch = { Id = "rbxassetid://0000000000", Priority = Enum.AnimationPriority.Action, Looped = false }, -- your id
	Cheer = { Id = "rbxassetid://0000000000", Priority = Enum.AnimationPriority.Action, Looped = false },
}

local player = Players.LocalPlayer
local tracks: { [string]: AnimationTrack } = {}

local function load(animator: Animator)
	table.clear(tracks)
	for name, def in DEFS do
		local anim = Instance.new("Animation")
		anim.AnimationId = def.Id
		local track = animator:LoadAnimation(anim)
		track.Priority = def.Priority
		track.Looped = def.Looped
		tracks[name] = track
		track:GetMarkerReachedSignal("Hit"):Connect(function()
			local char = player.Character
			local hand = char and char:FindFirstChild("RightHand") :: BasePart?
			if hand then VFX.play("HitSpark", hand.CFrame) end
		end)
	end
end

player.CharacterAdded:Connect(function(char)
	local hum = char:WaitForChild("Humanoid") :: Humanoid
	local animator = hum:WaitForChild("Animator") :: Animator
	load(animator)
end)
if player.Character then
	local hum = player.Character:FindFirstChildOfClass("Humanoid")
	local animator = hum and hum:FindFirstChildOfClass("Animator")
	if animator then load(animator) end
end

local Controller = {}
function Controller.play(name: string, speed: number?)
	local t = tracks[name]
	if t then t:Play(0.1, 1, speed or 1) end
end
return Controller
```

Replace `rbxassetid://0000000000` with your published ids. The default `Animate` script still handles walk/idle; your tracks layer on top.

## IKControl

`IKControl` (procedural inverse kinematics, not baked into the animation) moves a chain so an end part reaches a target:
- **Required:** `Type` (`Enum.IKControlType`, e.g. Position or Transform), `EndEffector` (e.g. `RightHand`), `Target` (anything with a world position — an `Attachment` is easiest), `ChainRoot` (e.g. `RightUpperArm` for the whole arm, `RightLowerArm` for below the elbow).
- Also used: `Weight` (0–1 blend with the animation), `SmoothTime`, `Pole` (elbow/knee direction), `Priority` — not documented on the IK guide page, check the class reference.
- **Uses:** hands on a steering wheel or door handle, feet planted on slopes, head looking at a target, holding a two-handed weapon.
- Limit joints with `HingeConstraint` (elbow, one axis) and `BallSocketConstraint` with `LimitsEnabled` (wrist). Attachments must sit on the Motor6D's parts and match its `C0`/`C1`; constraints must share a parent Model with the IKControl.
- Where to run it: for a player's own character, client-side IK looks smoothest; whether IK poses replicate the same way as animation tracks is **unverified** — test with two clients. For "look at" on other players, each client can run IK on everyone it sees.

## VFX building blocks

### ParticleEmitter — the properties that matter

| Property | What it does | Starting value for a hit spark |
|---|---|---|
| `Rate` | Particles per second while `Enabled` | 0 (use `Emit` instead) |
| `Emit(n)` | One-off burst of n particles | 12–20 |
| `Lifetime` | `NumberRange` seconds each particle lives | 0.15–0.35 |
| `Speed` | `NumberRange` initial speed | 15–30 |
| `SpreadAngle` | `Vector2` cone in degrees | (180, 180) for all directions |
| `Size` | `NumberSequence` over life | 0.4 → 0 |
| `Transparency` | `NumberSequence` over life | 0 → 1 |
| `Color` | `ColorSequence` | white → `#FFB347` |
| `LightEmission` | 0–1, additive glow | 1 |
| `LightInfluence` | 0–1, how scene lighting affects it | 0 for glowing effects |
| `Brightness` | Multiplier for HDR glow | 2–5 |
| `Drag` | Slows particles | 5 |
| `Acceleration` | Gravity-like force | (0, -30, 0) for sparks |
| `Squash` | `NumberSequence`, stretches along velocity | 1–2 for streaks |
| `Orientation` | `VelocityParallel` for streaks | |
| `FlipbookLayout` / `FlipbookMode` | Sprite-sheet animation in one texture (2×2, 4×4, 8×8) | 4×4 OneShot for explosions |
| `LockedToPart` | Particles move with the part | true for auras |
| `ZOffset` | Render order nudge toward camera | 1 for effects that must sit on top |
| `TimeScale` | Slow-motion/speed-up | 1 |

### Beam
Connects `Attachment0` and `Attachment1` with a textured strip. Key: `Width0`/`Width1`, `CurveSize0`/`CurveSize1` (bends), `Segments` (smoothness — lower is cheaper), `TextureSpeed` (scroll), `TextureMode` (Wrap/Stretch/Static), `FaceCamera`, `LightEmission`. Uses: lasers, lightning, tethers, quest arrows, waterfalls.

### Trail
Leaves a ribbon behind two attachments while moving. Key: `Lifetime` (0.1–0.3 s for slashes), `MinLength`, `WidthScale` (`NumberSequence`), `FaceCamera`, `Transparency`. Enable only during the swing (`trail.Enabled = true` on the "SwingStart" marker, false on "SwingEnd").

### Other pieces
- **Highlight** (outline/fill on a model) — up to 255 display at once (Highlighting guide, checked 2026-12-02; the older "31" figure is outdated); the first one costs the most (up to ~1 ms GPU on mobile), so reuse and toggle one rather than creating one per hit.
- **Mesh effects** (shockwave rings, slashes): a `MeshPart` tweened in size and transparency. Cheap and readable.
- **PointLight/SpotLight**: a brief light flash sells an explosion; keep `Range` small and `Shadows` off.
- **Post-processing** (Bloom, ColorCorrection, DepthOfField): short tweens for ultimates; don't leave heavy settings on.

## Client VFX player with pooling

Server says what and where; clients render. Effects live as templates in `ReplicatedStorage.VFX` (an `Attachment` or `Part` holding emitters, beams, sounds).

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/VFX.luau  (require from LocalScripts)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local Players = game:GetService("Players")

local TEMPLATES = ReplicatedStorage:WaitForChild("VFX") :: Folder
local MAX_DISTANCE = 250           -- don't render effects far from the camera
local POOL_SIZE = 8                -- per effect

local container = Instance.new("Folder")
container.Name = "ClientVFX"
container.Parent = Workspace

local pools: { [string]: { BasePart } } = {}

local function take(name: string): BasePart?
	local pool = pools[name]
	if not pool then
		pool = {}
		pools[name] = pool
	end
	local part = table.remove(pool)
	if part then return part end
	local template = TEMPLATES:FindFirstChild(name)
	if not template or not template:IsA("BasePart") then return nil end
	local clone = template:Clone()
	clone.Anchored = true
	clone.CanCollide = false
	clone.CanQuery = false
	clone.CanTouch = false
	clone.Transparency = 1
	return clone
end

local function give(name: string, part: BasePart)
	local pool = pools[name]
	if pool and #pool < POOL_SIZE then
		part.Parent = nil
		table.insert(pool, part)
	else
		part:Destroy()
	end
end

local VFX = {}

function VFX.play(name: string, at: CFrame, scale: number?)
	local camera = Workspace.CurrentCamera
	if camera and (camera.CFrame.Position - at.Position).Magnitude > MAX_DISTANCE then return end
	local part = take(name)
	if not part then return end
	part.CFrame = at
	part.Parent = container
	local longest = 0
	for _, d in part:GetDescendants() do
		if d:IsA("ParticleEmitter") then
			local count = (d:GetAttribute("EmitCount") :: number?) or 10
			d:Emit(math.floor(count * (scale or 1)))
			longest = math.max(longest, d.Lifetime.Max)
		elseif d:IsA("Sound") then
			d:Play()
			longest = math.max(longest, d.TimeLength)
		end
	end
	task.delay(longest + 0.1, give, name, part)
end

-- Listen for server-requested effects.
local remote = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("PlayVFX") :: UnreliableRemoteEvent
remote.OnClientEvent:Connect(function(name: unknown, at: unknown, scale: unknown)
	if typeof(name) ~= "string" or typeof(at) ~= "CFrame" then return end
	VFX.play(name :: string, at :: CFrame, if typeof(scale) == "number" then scale :: number else nil)
end)

return VFX
```

Server side, after a validated hit:

```lua
--!strict
-- in your server combat code
local PlayVFX = game:GetService("ReplicatedStorage").Remotes.PlayVFX :: UnreliableRemoteEvent
PlayVFX:FireAllClients("HitSpark", hitCFrame, 1)
```

`UnreliableRemoteEvent` suits effects: occasional drops don't matter, and payloads over 1000 bytes are dropped (recorded in [[Roblox Development MOC]]). Fire only to nearby players (`FireClient` in a loop with a distance check) in big servers.

The attacker's own client should play its effect **immediately** on input (prediction) and ignore the server echo for its own hits, so it feels instant.

## Performance budgets

| Item | Guideline (phone-safe starting points) |
|---|---|
| Live particles on screen | Keep a few hundred at most in a busy moment; bursts of 10–30 per hit |
| Emitters with `Rate > 0` always on | A handful per area; disable when far away or off screen |
| Particle texture size | 256×256 or 512×512 flipbooks; avoid 1024 for small effects |
| Beam `Segments` | 10 or fewer for straight beams |
| Trails | Only during the action; `Lifetime` ≤ 0.3 s |
| Lights per effect | 0–1, `Shadows = false`, short duration |
| Highlights | A few at once |
| Animation tracks per character | Load once; < 20 cached |
| Animated NPCs | Use LOD: stop non-essential animations beyond ~100 studs |

Roblox scales particle counts down at lower graphics quality automatically, so the same effect looks thinner on phones — design effects that still read with fewer particles (strong silhouette, one mesh shock ring, one flash). Measure with the MicroProfiler and the Render stats; see [[Performance, Streaming and Mobile]]. The specific numbers above are practical starting points, not documented limits.

## Worked example

Add a punch with a hit spark and screen shake to the simulator's boss fight.

1. **Animate** the punch in the Animation Editor on an R15 dummy: 0.45 s, markers `SwingStart` at 0.10, `Hit` at 0.22, `SwingEnd` at 0.30. Priority `Action`. Publish to the **group** that owns the game.
2. **Client:** `Controller.play("Punch")` on input; on `SwingStart` enable a `Trail` on the fist; on `Hit` call `VFX.play("HitSpark", fist.CFrame)` and a small camera shake; on `SwingEnd` disable the trail. Send `PunchRequest()` to the server at input time (no hit info).
3. **Server:** rate-limit (one punch per 0.4 s), after `0.22 s` run the hitbox query in front of the player's server-side position ([[Combat, Hitboxes and Server Authority]]), apply damage to the boss, then `PlayVFX:FireAllClients("HitSpark", hitCFrame)` to everyone except the puncher.
4. **Template:** `ReplicatedStorage.VFX.HitSpark` = an invisible 1×1×1 anchored part with two emitters: sparks (`EmitCount` 16, streaks with `Squash`) and a flash (`EmitCount` 1, flipbook 4×4, `Lifetime` 0.2, `LightEmission` 1).
5. **Boss** (server-controlled NPC): its attack animations are played on the server via its `Animator`; telegraph VFX (a red ring decal growing on the floor) fired to clients 0.8 s before the server applies damage.
6. **Test** on a low-end phone profile: 20 players punching the boss. Check FPS and that sparks still read with fewer particles.

## What great looks like

A "feels great" bar an AI can check against a recorded clip or a playtest:

| Area | Quality bar |
|---|---|
| Responsiveness | Own action starts animating within 1 frame of input (client plays first, server confirms); no visible wait for the server |
| Anticipation → action → recovery | Attacks have a short wind-up (0.05–0.15 s), a fast strike, and a readable recovery; enemy attacks are telegraphed 0.5–1 s before damage |
| Impact | Every hit has 3 layers: a flash or spark, a sound with pitch variation, and a tiny camera response (shake or 30–60 ms hitstop) for the attacker |
| Readability | Your own effects bright and full; other players' effects dimmer; enemy danger zones in one consistent colour |
| Reward moments | Rare drops and hatches get a staged reveal (build-up, burst, rarity colour, sound sting) of 1.5–3 s, skippable after the first time |
| Performance | No FPS drop below 30 on a low-end phone in the worst scene; particle count, beam segments and lights within the budget table |
| Accessibility | "Reduce motion" turns off camera shake, screen flashes and big post-processing; "Reduce effects" lowers particle counts for others' effects |
| Ownership | Every animation and VFX texture owned by the game's user/group; none fail to load in a live server |

## Code: camera shake and hitstop (client)

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Juice.luau (require from LocalScripts)
local RunService = game:GetService("RunService")
local Players = game:GetService("Players")

local Juice = {}
local trauma = 0              -- 0..1, decays over time
local MAX_ANGLE = math.rad(2)
local MAX_OFFSET = 0.35
local reduceMotion = false

function Juice.setReduceMotion(on: boolean)
	reduceMotion = on
end

-- Add shake; amount 0.2 for a light hit, 0.6 for an explosion.
function Juice.shake(amount: number)
	if reduceMotion then
		return
	end
	trauma = math.clamp(trauma + amount, 0, 1)
end

-- Freeze the local character's animations briefly so hits feel heavy.
function Juice.hitstop(tracks: { AnimationTrack }, duration: number)
	if reduceMotion then
		return
	end
	local speeds = {}
	for i, t in tracks do
		speeds[i] = t.Speed
		t:AdjustSpeed(0)
	end
	task.delay(duration, function()
		for i, t in tracks do
			if t.IsPlaying then
				t:AdjustSpeed(speeds[i])
			end
		end
	end)
end

local seed = math.random() * 1000
RunService:BindToRenderStep("JuiceShake", Enum.RenderPriority.Camera.Value + 1, function(dt)
	if trauma <= 0 then
		return
	end
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end
	local shake = trauma * trauma -- squared feels better
	local t = os.clock() * 25
	local rx = math.noise(seed, t) * MAX_ANGLE * shake
	local ry = math.noise(seed + 1, t) * MAX_ANGLE * shake
	local ox = math.noise(seed + 2, t) * MAX_OFFSET * shake
	camera.CFrame = camera.CFrame * CFrame.new(ox, 0, 0) * CFrame.Angles(rx, ry, 0)
	trauma = math.max(0, trauma - dt * 1.8)
end)

return Juice
```

Binding just after the camera's render step adds the offset on top of the default camera each frame, so it never fights the camera script. Hitstop pauses only the **local** player's tracks; other players see normal timing.

## Code: tweened mesh shockwave

A single mesh ring reads better on phones than 200 particles.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Shockwave.luau (client)
local TweenService = game:GetService("TweenService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local RING = ReplicatedStorage:WaitForChild("VFX"):WaitForChild("Ring") :: MeshPart -- flat torus mesh, Neon, anchored

return function(at: CFrame, radius: number, color: Color3)
	local ring = RING:Clone()
	ring.CFrame = at
	ring.Size = Vector3.new(1, 0.2, 1)
	ring.Color = color
	ring.Transparency = 0.1
	ring.CanCollide, ring.CanQuery, ring.CanTouch = false, false, false
	ring.Parent = workspace
	local info = TweenInfo.new(0.35, Enum.EasingStyle.Quint, Enum.EasingDirection.Out)
	TweenService:Create(ring, info, { Size = Vector3.new(radius * 2, 0.05, radius * 2), Transparency = 1 }):Play()
	task.delay(0.4, ring.Destroy, ring)
end
```

## Code: egg-hatch reveal (staged reward moment)

The server decides the result first; the client stages the reveal. Rarity colours and timing make the moment; the odds come from the server ([[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]).

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/HatchReveal.client.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local SoundService = game:GetService("SoundService")
local Juice = require(ReplicatedStorage.Shared.Juice)

local HatchResult = ReplicatedStorage:WaitForChild("Remotes"):WaitForChild("HatchResult") :: RemoteEvent
local gui = script.Parent:WaitForChild("HatchGui") :: ScreenGui -- Frame "Stage" with ImageLabel "Egg", TextLabel "Name"

local RARITY_COLOR: { [string]: Color3 } = {
	Common = Color3.fromRGB(200, 200, 200), Rare = Color3.fromRGB(80, 160, 255),
	Epic = Color3.fromRGB(180, 90, 255), Legendary = Color3.fromRGB(255, 190, 40),
	Mythic = Color3.fromRGB(255, 70, 120),
}
local seenOnce: { [string]: boolean } = {}

local function wobble(egg: GuiObject, times: number, strength: number)
	for _ = 1, times do
		TweenService:Create(egg, TweenInfo.new(0.07), { Rotation = strength }):Play()
		task.wait(0.07)
		TweenService:Create(egg, TweenInfo.new(0.07), { Rotation = -strength }):Play()
		task.wait(0.07)
	end
	egg.Rotation = 0
end

HatchResult.OnClientEvent:Connect(function(petName: unknown, rarity: unknown, image: unknown)
	if typeof(petName) ~= "string" or typeof(rarity) ~= "string" or typeof(image) ~= "string" then
		return
	end
	local stage = gui:WaitForChild("Stage") :: Frame
	local egg = stage:WaitForChild("Egg") :: ImageLabel
	local label = stage:WaitForChild("Name") :: TextLabel
	local color = RARITY_COLOR[rarity] or RARITY_COLOR.Common
	local fast = seenOnce[rarity] == true
	seenOnce[rarity] = true

	gui.Enabled = true
	label.Visible = false
	egg.ImageColor3 = Color3.new(1, 1, 1)
	wobble(egg, if fast then 1 else 3, 8)
	wobble(egg, if fast then 1 else 2, 16) -- build-up: stronger wobble

	-- Burst: flash to rarity colour, pop scale, sound, shake scaled by rarity
	egg.Image = image
	egg.ImageColor3 = color
	local scale = egg:FindFirstChildOfClass("UIScale") or Instance.new("UIScale", egg)
	;(scale :: UIScale).Scale = 0.6
	TweenService:Create(scale, TweenInfo.new(0.35, Enum.EasingStyle.Back), { Scale = 1 }):Play()
	local sting = SoundService:FindFirstChild("Hatch_" .. rarity) :: Sound?
	if sting then
		SoundService:PlayLocalSound(sting)
	end
	Juice.shake(if rarity == "Legendary" or rarity == "Mythic" then 0.5 else 0.15)

	label.Text = ("%s (%s)"):format(petName, rarity)
	label.TextColor3 = color
	label.Visible = true
	task.wait(if fast then 0.8 else 1.6)
	gui.Enabled = false
end)
```

## Code: animation LOD for many NPCs (server or client)

Not run — check before use.

```lua
--!strict
-- Pause idle/ambient tracks of NPCs far from every player (server-owned NPCs).
local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")

local FAR = 150
task.spawn(function()
	while true do
		task.wait(1)
		local positions = {}
		for _, p in Players:GetPlayers() do
			local root = p.Character and p.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
			if root then
				table.insert(positions, root.Position)
			end
		end
		for _, npc in CollectionService:GetTagged("AmbientNPC") do
			local root = (npc :: Model).PrimaryPart
			local animator = npc:FindFirstChildWhichIsA("Animator", true)
			if root and animator then
				local near = false
				for _, pos in positions do
					if (pos - root.Position).Magnitude < FAR then
						near = true
						break
					end
				end
				for _, track in (animator :: Animator):GetPlayingAnimationTracks() do
					track:AdjustSpeed(if near then 1 else 0)
				end
			end
		end
	end
end)
```

For client-spawned pets, run the same check against the camera position on each client instead.

## Decision guide

| Want | Use |
|---|---|
| Character attack, emote, tool use | Animation Editor, `Action` priority, markers for cosmetics |
| Cutscene with camera, props and several rigs | Moon Animator or a scripted camera with `TweenService` on `CurrentCamera` (`CameraType = Scriptable`) |
| Hand on a door, feet on slopes, head look-at | `IKControl` on the client |
| Complex locomotion blending | Animation Graphs (built in); RDC 2026 roadmap adds State Machine Nodes and Luau expressions (mid 2027) |
| Big impact | Mesh ring + one flash emitter + shake, not hundreds of particles |
| Glow on items | Neon material or emissive textures (emissives for UGC items announced for late 2026) |
| Glow on UI | `UIStroke` + `UIGradient` tweens ([[UI Development]]) |

## Second worked example: horror ambience and a jumpscare

A co-op horror game ([[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]) needs tension, not particles everywhere.

1. **Ambient layer (client):** fog via `Atmosphere.Density` tween as players go deeper; a slow `ParticleEmitter` of dust motes (Rate 3, Lifetime 6–8 s, `LightInfluence = 1`) only in the current room (enable per room by streaming/zone).
2. **Monster animation (server):** walk/run tracks at `Movement`, attack at `Action`; marker `Scream` drives a 3D sound on clients.
3. **Telegraph:** the server sets `Monster:SetAttribute("Hunting", true)` 2 s before chasing; clients fade in a heartbeat sound and a vignette `ImageLabel`.
4. **Jumpscare (client):** when the server reports a catch, the caught player's camera switches to `Scriptable`, tweens to face the monster's head over 0.15 s, plays the scare sound, shake 0.7, then fades to black. Respect "Reduce motion": skip the camera snap, keep the sound and fade.
5. **Others see** a short, dimmer version from their own viewpoint — no camera takeover for them.
6. **Maturity:** intense scares can push the content maturity label; answer the questionnaire honestly ([[Monetisation Policy, Safety and Age Rules]]).

## Common AI mistakes
- **`Humanoid:LoadAnimation`** from old tutorials — use the `Animator`.
- **Creating `Animation` objects and loading tracks inside the attack function** every time — load once per character.
- **Running VFX on the server** "so everyone sees it" — fire a remote; clients render.
- **Damage on `GetMarkerReachedSignal`** in a LocalScript — the server owns hit timing.
- **Using `wait()` loops for animation timing** — use markers, `task.delay`, or tweens.
- **Camera shake by moving the `HumanoidRootPart`** — shake the camera only.
- **Forgetting to publish animations under the group** — they fail silently for players.
- **No reduced-motion option** — screen shake and flashes can make some players unwell.

## Checklist
- [ ] Animations published under the game's owner (user or group).
- [ ] Root part unanimated; rig joints are Motor6D or Bones.
- [ ] Tracks loaded once and cached; priorities set in code.
- [ ] Markers drive cosmetics only; server owns damage timing.
- [ ] VFX templates in `ReplicatedStorage.VFX`; played from a client pool; far effects skipped.
- [ ] Effects fired with `UnreliableRemoteEvent`, small payloads, nearby players only in big servers.
- [ ] Emitters use `Emit` bursts; always-on emitters disabled when far.
- [ ] Tested on a low-end phone with many players.

## Pitfalls
- **"Animation plays in Studio but not in game"** → wrong owner. Re-publish under the game's user/group.
- **Walk overrides the attack** → priority too low. Use `Action`.
- **`Humanoid:LoadAnimation`** (deprecated) in old tutorials → use `Animator:LoadAnimation`.
- **Loading a new track per attack** → track limit warnings and memory growth. Cache.
- **Creating particles on the server** every hit → replication cost for every client, no pooling. Client-side.
- **Damage on client marker** → exploiters fire hits instantly. Server timing.
- **Animating the root part** → character slides or desyncs. Move with code or root motion handled manually.
- **High `Rate` emitters everywhere** → mobile FPS drops. Bursts and distance culling.
- **Huge textures for tiny sparks** → memory on phones. 256 px is enough.
- **Effects firing to all 50 players across the map** → wasted bandwidth. Distance filter.

## FAQ

**Q: Animation Editor or Moon Animator?**
Animation Editor for character moves and most game animation. Moon Animator if you do cutscenes with cameras, props and several rigs together.

**Q: Why does my R6 animation do nothing on R15?**
Animations are rig-specific. Make one per rig type, or force a single rig type in game settings.

**Q: How do I sync a sound exactly to a footstep?**
Marker on the frame, `Sound:Play()` in the marker handler on the client.

**Q: Can I change animation speed for attack-speed upgrades?**
`track:AdjustSpeed(1.3)` — and scale the server's hit timing by the same factor from server data.

**Q: Should pets' follow animations run on the server?**
If each client spawns its own visual pets, animate them locally — cheaper and smoother. See [[NPCs, Pathfinding and AI Behaviour]].

**Q: How do I make an aura that follows the player?**
Emitters on an attachment inside the character with `LockedToPart = true`, toggled by the client when the server sets an attribute.

**Q: How do I stop VFX making the game unreadable?**
Lower brightness for other players' effects, show your own effects at full strength, and add a "reduce effects" setting.

**Q: Are AI-generated animations usable?**
As drafts. Fix contact points, loops and timing by hand; check they're published under your owner.

**Q: How long should a reward reveal last?**
1.5–3 s the first time for a rarity, under 1 s after that, and always skippable. Long reveals with no skip get annoying at the 50th hatch.

**Q: How do I make hits feel heavy without lag?**
Hitstop (30–60 ms pause of the attacker's tracks), a small shake, a pitch-varied sound and one flash — all client-side and instant.

**Q: Will the new default movement change my animations?**
RDC 2026 lists a new default movement with motion matching and root motion for early 2027. Custom `Action` animations should still layer on top, but retest walk/run overrides when it ships.

## Unverified / changes fast
- Roadmap items (checked 2026-12-01 in the RDC 2026 recap): New Default Movement (early 2027), Animation Graph State Machine Nodes and Luau Expressions (mid 2027), emissives for UGC items (late 2026), prompt-driven NPC behaviour (late 2026) — delivery dates can slip.
- Highlight cap: the Highlighting guide (checked 2026-12-02) states 255 visible at once; the class page doesn't repeat it.
- Moon Animator 2 price and maintenance status: **unverified**.
- Animator track cap (commonly reported as 256): **unverified** exact figure.
- IK replication behaviour across clients: **unverified** — test.
- Asset permission sharing for animations across experiences: **unverified** current scope.
- Animation Graphs feature set after full release: check the docs.
- The Core/Idle ordering described above (Core treated as lowest importance despite value 1000): matches common usage, but test in your game.

## Real-world references
- Battlegrounds games (fighting genre) rely on Action-priority attack animations with markers for VFX, and server-timed hitboxes.
- Simulator pets commonly use simple bob/hop animations played client-side on locally spawned pet models.
- Many popular effects packs are built from flipbook emitters plus one tweened mesh ring — cheap and readable.

## Sources
- https://create.roblox.com/docs/reference/engine/enums/AnimationPriority — enum names and values: Idle 0, Movement 1, Action 2, Action2 3, Action3 4, Action4 5, Core 1000 (checked 2026-11-28).
- https://create.roblox.com/docs/animation/inverse-kinematics — IKControl required properties, ChainRoot examples, constraint rules (checked 2026-11-28).
- https://create.roblox.com/docs/reference/engine/classes/ParticleEmitter — property list.
- https://create.roblox.com/docs/reference/engine/classes/Beam and https://create.roblox.com/docs/reference/engine/classes/Trail — properties.
- https://create.roblox.com/docs/reference/engine/classes/Animator — `LoadAnimation`.
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — New Default Movement, Animation Graph improvements, emissives, NPC Dynamic Behavior (checked 2026-12-01).
- https://create.roblox.com/docs/reference/engine/classes/Highlight — no render cap stated (checked 2026-12-01).

## Related
- [[Cutscenes and Camera Scripting in Roblox]]
- [[Combat, Hitboxes and Server Authority]]
- [[Performance, Streaming and Mobile]]
- [[Avatars, Character Customisation and Layered Clothing]]
- [[NPCs, Pathfinding and AI Behaviour]]
- [[Audio and Sound Design on Roblox]]
- [[Remotes and Networking Patterns]]
- [[Game Feel and Juice]]
- [[Studio Workflow, Tooling and Testing]]
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
- [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]
- [[UI Development]]
- Deeper notes (2026-12-02): [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] · [[Procedural Animation and IK in Roblox]] · [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]] · [[Combat and Ability VFX Recipes in Roblox]]
- [[Weather, Day-Night and Environment Effects in Roblox]] · [[UI Animation and Juice in Roblox]] · [[VFX and Animation Performance in Roblox]]
- [[Roblox Development MOC]]
