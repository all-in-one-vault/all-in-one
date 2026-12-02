---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, movement, character, humanoid, parkour, abilities, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "Sprint with stamina, dash, double jump, wall jump, slide, coyote time and jump buffering for Roblox characters in strict Luau, with the client-owned physics model explained, LinearVelocity-based impulses, Humanoid state handling, server-side cooldown and speed validation with tolerances, tuning tables per genre and how this fits Server Authority."
use-when: ["adding sprint, dash, double jump, wall jump or slide to a Roblox game", "making an obby, battlegrounds or parkour game feel responsive", "stopping speed and fly exploits without kicking honest players", "tuning WalkSpeed, JumpHeight and gravity for a genre", "deciding where movement code runs (client or server)"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Character Movement Abilities in Roblox

> [!summary] TL;DR
> - **Characters are physics-owned by their player's client.** Movement abilities must run on the client to feel instant; the server **keeps the rules** (cooldowns, stamina, unlocks) and **checks the results** (distance per second, air time) with tolerances.
> - Use **`LinearVelocity`** (or `BasePart:ApplyImpulse` on the root) for dashes, not `BodyVelocity` (deprecated) and not setting `CFrame` every frame. Use `Humanoid:ChangeState(Enum.HumanoidStateType.Jumping)` for double jumps.
> - Every ability = client predicts → tells the server "I dashed" → server checks cooldown/stamina/unlock and records it → server replicates VFX to others. If the server says no, the client accepts the correction (snap back or cancel).
> - Feel numbers that work: **coyote time 0.1 s**, **jump buffer 0.12 s**, dash **0.15–0.25 s** at **60–90 studs/s**, dash cooldown **0.8–2 s**, sprint **1.5–1.8×** walk speed, stamina regen delay **0.6–1 s**.
> - Server speed check: compare horizontal distance over ~1 s windows against `maxSpeed × time + dash allowance + 4 studs`; flag after **repeated** violations, correct position, and only ban on strong evidence ([[Common Roblox Exploits and How to Stop Them]]).

## Use this note when
- You want sprint, dash, double jump, wall jump, slide or ground pound in a Roblox game.
- Your obby, battlegrounds or parkour game feels floaty or unresponsive.
- Exploiters fly or speed and you need checks that don't kick laggy players.
- Read first: [[Client-Server Architecture and Remote Security]] (network ownership) and [[Cross-Device Input with the Input Action System in Roblox]] (binding abilities to keys, gamepad and touch).
- Read instead: [[Combat, Hitboxes and Server Authority]] for the Server Authority (server-simulated) model in competitive games; [[Vehicles and Physics Constraints]] for mounts and vehicles; [[Physics and Collision Basics]] for engine-agnostic controller maths.

## How Roblox characters move

| Fact | Consequence |
|---|---|
| A player's character parts are **network-owned by that player's client** by default | Client physics is authoritative for position; the server receives replicated positions |
| `Humanoid` drives walking, jumping, climbing and falling with a state machine | Use states (`Running`, `Jumping`, `Freefall`, `Landed`, `Climbing`, `Swimming`, `Seated`, `Physics`, `Ragdoll`) instead of guessing from velocity |
| Default `WalkSpeed` is 16 studs/s; default jump is `JumpPower` 50 or `JumpHeight` 7.2 (choose via `UseJumpPower`); default `workspace.Gravity` 196.2 | Change these in `StarterPlayer` character settings or per-Humanoid |
| Server-side changes to `WalkSpeed` replicate; client-side changes don't replicate but **do** take effect for the owner | An exploiter can set their own WalkSpeed locally; the server must check positions, not properties |
| `Server Authority` (full release 9 July 2026, per [[Roblox Platform Changes and Roadmap 2025-2027]]) moves simulation to the server with client prediction | For ranked/competitive games, write movement with `BindToSimulation` and Input Actions instead of client-only code; see [[Combat, Hitboxes and Server Authority]] |

### Where each piece runs (default client-owned model)

| Piece | Runs on | Why |
|---|---|---|
| Reading input, applying impulses, animations, camera FOV kick | Client | Must respond within one frame |
| Unlocks (can this player double jump?) | Server (profile data) → replicated as attributes | Exploiters can't grant themselves abilities |
| Cooldown and stamina accounting | Both: client predicts, server verifies | Client for feel, server for truth |
| VFX for other players | Server tells other clients (or clients see the replicated character move) | Others don't need your local prediction |
| Speed/fly detection | Server | Only place that can't be edited |

## Tuning tables

### Starting numbers by genre

| Genre | WalkSpeed | Sprint | JumpHeight | Gravity | Extras |
|---|---|---|---|---|---|
| Obby (classic) | 16 | none | 7.2 | 196.2 | Keep defaults so players' muscle memory works |
| Parkour / speedrun obby | 20–24 | 1.4× | 8–9 | 196.2–230 | Wall jump, coyote time, jump buffer, slide |
| Battlegrounds | 16–20 | 1.6× with stamina | 7.2 | 196.2 | Dash (4 directions), short i-frames on dash (server-checked) |
| Horror | 12–14 | 1.5× with low stamina | 6 | 196.2 | Slow regen to create tension; crouch |
| Simulator | 16–28 (upgrades) | none | 7.2–10 | 196.2 | Speed is a progression stat; cap it for map size |
| Platformer / 2.5D | 18 | none | 9–11 | 250–300 | Higher gravity = snappier jumps |

Higher gravity with a higher jump feels snappier than default gravity with the same apex. Jump apex height ≈ `v² / (2g)`; with `JumpPower` 50 and gravity 196.2, the apex ≈ 6.4 studs (the Humanoid adds a little, giving the documented 7.2 `JumpHeight` equivalent).

### Ability feel targets

| Ability | Duration | Speed / force | Cooldown | Notes |
|---|---|---|---|---|
| Dash | 0.15–0.25 s | 60–90 studs/s | 0.8–2 s | Keep vertical velocity at 0 during an air dash so it feels "flat" |
| Double jump | — | 80–100% of first jump | Resets on landing | One extra jump per air time |
| Wall jump | — | Up 50, away 40 studs/s | 0.2 s lockout per wall | Raycast 2 studs to the side/front; require Freefall |
| Slide | 0.5–0.8 s | Start 1.5× sprint, ease to walk | 0.5 s | Lower the hip height or play a crouch animation; lower hitbox |
| Coyote time | 0.08–0.12 s | — | — | Allow a normal jump just after leaving a ledge |
| Jump buffer | 0.1–0.15 s | — | — | Remember a jump press just before landing |
| Sprint stamina | 3–6 s full drain | 1.5–1.8× | Regen after 0.6–1 s, full in 3–4 s | Show a bar only while it isn't full |

More engine-agnostic feel numbers: [[Game Feel and Juice]] and [[Physics and Collision Basics]].

## Code

All code: Not run — check before use. Strict Luau, written 2026-12-01 against documented APIs (`LinearVelocity`, `Humanoid:ChangeState`, `Humanoid.StateChanged`, `workspace:Raycast`). Input is read with `UserInputService` for brevity; in new projects bind the same functions to Input Actions.

### Shared config and unlock attributes

```lua
--!strict
-- ReplicatedStorage/Shared/MovementConfig
return table.freeze({
	walkSpeed = 16,
	sprintMultiplier = 1.6,
	staminaMax = 100,
	staminaDrainPerSec = 25,   -- 4 s of sprint
	staminaRegenPerSec = 30,
	staminaRegenDelay = 0.8,
	dashSpeed = 75,
	dashTime = 0.18,
	dashCooldown = 1.2,
	dashCost = 20,
	coyoteTime = 0.1,
	jumpBuffer = 0.12,
	wallJumpUp = 50,
	wallJumpAway = 40,
	wallCheckDistance = 2.2,
})
```

The server sets unlocks as player attributes from profile data: `player:SetAttribute("CanDoubleJump", true)`, `player:SetAttribute("CanDash", true)`. Attributes set by the server replicate to the client; attributes the client sets on its own player do **not** replicate to the server, so the server can trust its own copy.

### Client: movement controller

```lua
--!strict
-- StarterPlayer/StarterCharacterScripts/MovementController.client.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Config = require(ReplicatedStorage.Shared.MovementConfig)
local abilityRemote = ReplicatedStorage.Remotes.Ability :: RemoteEvent

local player = Players.LocalPlayer
local character = script.Parent :: Model
local humanoid = character:WaitForChild("Humanoid") :: Humanoid
local root = character:WaitForChild("HumanoidRootPart") :: BasePart

-- State
local stamina = Config.staminaMax
local lastStaminaUse = 0
local sprintHeld = false
local lastGrounded = os.clock()
local lastJumpPress = -math.huge
local usedDoubleJump = false
local lastDash = -math.huge
local lastWallJump = -math.huge
local dashing = false

-- One LinearVelocity reused for dashes.
local attachment = Instance.new("Attachment")
attachment.Name = "DashAttachment"
attachment.Parent = root
local dashVelocity = Instance.new("LinearVelocity")
dashVelocity.Attachment0 = attachment
dashVelocity.RelativeTo = Enum.ActuatorRelativeTo.World
dashVelocity.VelocityConstraintMode = Enum.VelocityConstraintMode.Vector
dashVelocity.MaxForce = math.huge
dashVelocity.Enabled = false
dashVelocity.Parent = root

local function grounded(): boolean
	return humanoid.FloorMaterial ~= Enum.Material.Air
end

local function canSprint(): boolean
	return sprintHeld and stamina > 0 and humanoid.MoveDirection.Magnitude > 0.1 and not dashing
end

-- Jumping -------------------------------------------------------------------

local function doJump(): boolean
	local now = os.clock()
	local state = humanoid:GetState()
	local inAir = state == Enum.HumanoidStateType.Freefall or state == Enum.HumanoidStateType.Jumping
	-- Normal jump (with coyote time).
	if grounded() or (now - lastGrounded <= Config.coyoteTime and state == Enum.HumanoidStateType.Freefall) then
		humanoid:ChangeState(Enum.HumanoidStateType.Jumping)
		lastGrounded = -math.huge -- consume coyote window
		return true
	end
	if not inAir then
		return false
	end
	-- Wall jump: ray left/right/forward from the root.
	if now - lastWallJump > 0.2 then
		local params = RaycastParams.new()
		params.FilterType = Enum.RaycastFilterType.Exclude
		params.FilterDescendantsInstances = { character }
		for _, dir in { root.CFrame.RightVector, -root.CFrame.RightVector, root.CFrame.LookVector } do
			local hit = workspace:Raycast(root.Position, dir * Config.wallCheckDistance, params)
			if hit and math.abs(hit.Normal.Y) < 0.3 then
				lastWallJump = now
				local away = Vector3.new(hit.Normal.X, 0, hit.Normal.Z).Unit * Config.wallJumpAway
				root.AssemblyLinearVelocity = away + Vector3.new(0, Config.wallJumpUp, 0)
				abilityRemote:FireServer("WallJump")
				return true
			end
		end
	end
	-- Double jump.
	if player:GetAttribute("CanDoubleJump") == true and not usedDoubleJump then
		usedDoubleJump = true
		humanoid:ChangeState(Enum.HumanoidStateType.Jumping)
		abilityRemote:FireServer("DoubleJump")
		return true
	end
	return false
end

humanoid.StateChanged:Connect(function(_, new)
	if new == Enum.HumanoidStateType.Landed or new == Enum.HumanoidStateType.Running then
		usedDoubleJump = false
		lastGrounded = os.clock()
		-- Jump buffer: a press shortly before landing still counts.
		if os.clock() - lastJumpPress <= Config.jumpBuffer then
			lastJumpPress = -math.huge
			doJump()
		end
	elseif new == Enum.HumanoidStateType.Freefall then
		lastGrounded = os.clock() -- start the coyote window as we leave the ground
	end
end)

-- Ground jumps use the Humanoid's default jump; JumpRequest only handles the air cases
-- (coyote, wall and double jump). JumpRequest can fire several times per press, so the
-- `usedDoubleJump` flag and wall-jump lockout stop repeats.
UserInputService.JumpRequest:Connect(function()
	lastJumpPress = os.clock()
	if not grounded() then
		doJump()
	end
end)

-- Dash ----------------------------------------------------------------------

local function dash()
	local now = os.clock()
	if player:GetAttribute("CanDash") ~= true or dashing then
		return
	end
	if now - lastDash < Config.dashCooldown or stamina < Config.dashCost then
		return
	end
	local dir = humanoid.MoveDirection
	if dir.Magnitude < 0.1 then
		dir = root.CFrame.LookVector
	end
	dir = Vector3.new(dir.X, 0, dir.Z).Unit
	lastDash = now
	stamina -= Config.dashCost
	lastStaminaUse = now
	dashing = true
	abilityRemote:FireServer("Dash", dir)
	dashVelocity.VectorVelocity = dir * Config.dashSpeed
	dashVelocity.Enabled = true
	task.delay(Config.dashTime, function()
		dashVelocity.Enabled = false
		dashing = false
		-- Bleed speed so the dash doesn't fling the player.
		local v = root.AssemblyLinearVelocity
		root.AssemblyLinearVelocity = Vector3.new(v.X * 0.3, v.Y, v.Z * 0.3)
	end)
end

-- Input (swap for Input Action System bindings) ----------------------------

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	if input.KeyCode == Enum.KeyCode.LeftShift or input.KeyCode == Enum.KeyCode.ButtonL3 then
		sprintHeld = true
	elseif input.KeyCode == Enum.KeyCode.Q or input.KeyCode == Enum.KeyCode.ButtonB then
		dash()
	end
end)
UserInputService.InputEnded:Connect(function(input)
	if input.KeyCode == Enum.KeyCode.LeftShift or input.KeyCode == Enum.KeyCode.ButtonL3 then
		sprintHeld = false
	end
end)

-- Per-frame: sprint and stamina ---------------------------------------------

RunService.Heartbeat:Connect(function(dt)
	local now = os.clock()
	if canSprint() then
		humanoid.WalkSpeed = Config.walkSpeed * Config.sprintMultiplier
		stamina = math.max(0, stamina - Config.staminaDrainPerSec * dt)
		lastStaminaUse = now
	else
		humanoid.WalkSpeed = Config.walkSpeed
		if now - lastStaminaUse >= Config.staminaRegenDelay then
			stamina = math.min(Config.staminaMax, stamina + Config.staminaRegenPerSec * dt)
		end
	end
	player:SetAttribute("StaminaLocal", stamina) -- read by the stamina bar UI (local only)
end)
```

Notes:
- `WalkSpeed` set on the client affects only this client's character, which is what we want for prediction. The server tracks the "allowed" speed separately.
- `ChangeState(Jumping)` works on the owning client; calling it from the server on a client-owned character is unreliable.
- `ButtonL3` (left stick click) for sprint and `ButtonB` for dash are common gamepad choices; on touch, add on-screen buttons that call `dash()` and toggle `sprintHeld`.
- Set `humanoid.WalkSpeed` only in one place (this loop). Other systems (slows, buffs) should change a multiplier the loop reads, or they will fight.

### Server: ability validation and movement monitor

```lua
--!strict
-- ServerScriptService/MovementServer.server.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage.Shared.MovementConfig)
local abilityRemote = ReplicatedStorage.Remotes.Ability :: RemoteEvent
local fxRemote = ReplicatedStorage.Remotes.AbilityFx :: RemoteEvent

type Track = {
	lastDash: number,
	dashesInWindow: number,
	windowStart: number,
	windowStartPos: Vector3?,
	strikes: number,
	airSince: number?,
}
local tracks: { [Player]: Track } = {}

local WINDOW = 1.0          -- seconds per speed sample
local SLACK = 4             -- studs of tolerance per window (lag, ping spikes)
local MAX_AIR = 6           -- seconds in the air before we suspect flying (tune per map)

local function track(p: Player): Track
	local t = tracks[p]
	if not t then
		t = { lastDash = -math.huge, dashesInWindow = 0, windowStart = os.clock(), windowStartPos = nil, strikes = 0, airSince = nil }
		tracks[p] = t
	end
	return t
end

abilityRemote.OnServerEvent:Connect(function(player: Player, ability: unknown, dir: unknown)
	local t = track(player)
	local now = os.clock()
	if ability == "Dash" then
		if player:GetAttribute("CanDash") ~= true then
			return
		end
		-- 0.15 s tolerance for ping jitter between the client's and server's clocks.
		if now - t.lastDash < Config.dashCooldown - 0.15 then
			t.strikes += 1
			return
		end
		if typeof(dir) ~= "Vector3" or (dir :: Vector3).Magnitude > 1.01 then
			return
		end
		t.lastDash = now
		t.dashesInWindow += 1
		-- Tell everyone else to play dash VFX on this character.
		for _, other in Players:GetPlayers() do
			if other ~= player then
				fxRemote:FireClient(other, player, "Dash")
			end
		end
	elseif ability == "DoubleJump" then
		if player:GetAttribute("CanDoubleJump") ~= true then
			t.strikes += 1
		end
	end
end)

-- Correct the player back to their last trusted position.
local lastGood: { [Player]: CFrame } = {}

RunService.Heartbeat:Connect(function()
	local now = os.clock()
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not humanoid or not root or humanoid.Health <= 0 then
			continue
		end
		local t = track(player)
		-- Air-time check (flying).
		if humanoid.FloorMaterial == Enum.Material.Air and humanoid:GetState() ~= Enum.HumanoidStateType.Swimming then
			t.airSince = t.airSince or now
			if now - (t.airSince :: number) > MAX_AIR then
				t.strikes += 1
				t.airSince = now
			end
		else
			t.airSince = nil
		end
		-- Speed window.
		if not t.windowStartPos then
			t.windowStartPos = root.Position
			t.windowStart = now
		elseif now - t.windowStart >= WINDOW then
			local elapsed = now - t.windowStart
			local delta = root.Position - (t.windowStartPos :: Vector3)
			local flat = Vector3.new(delta.X, 0, delta.Z).Magnitude
			local maxSpeed = Config.walkSpeed * Config.sprintMultiplier
			local allowed = maxSpeed * elapsed + t.dashesInWindow * Config.dashSpeed * Config.dashTime + SLACK
			if flat > allowed then
				t.strikes += 1
				if lastGood[player] then
					root:PivotTo(lastGood[player]) -- snap back; honest players rarely see this
				end
			else
				lastGood[player] = root.CFrame
				t.strikes = math.max(0, t.strikes - 0.25) -- strikes decay with good behaviour
			end
			t.windowStart = now
			t.windowStartPos = root.Position
			t.dashesInWindow = 0
		end
		if t.strikes >= 8 then
			t.strikes = 0
			-- Log for review; escalate with your strike system (see Common Roblox Exploits note).
			warn(("[movement] %s exceeded movement limits repeatedly"):format(player.Name))
		end
	end
end)

Players.PlayerRemoving:Connect(function(p)
	tracks[p] = nil
	lastGood[p] = nil
end)
```

Things the monitor must allow for, or honest players get snapped back:
- **Teleports you do yourself** (spawns, portals, `PivotTo` from server code): reset `windowStartPos` and `lastGood` whenever server code moves a player. Expose a `MovementServer.teleported(player)` function.
- **Speed upgrades** in simulators: read the player's allowed speed from data, not the constant.
- **Moving platforms, conveyors, vehicles**: skip checks while `humanoid.SeatPart` is set or the player stands on a tagged moving part; measure relative to the platform.
- **Knockback** from combat: add the impulse budget to `allowed` for that window.
- **Falling**: only horizontal distance is checked, so long falls are fine; air time ignores `Freefall` while vertical velocity is strongly negative (add that check if your map has tall drops).

### Other players' VFX (client)

```lua
--!strict
-- StarterPlayerScripts/AbilityFx.client.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local fxRemote = ReplicatedStorage.Remotes.AbilityFx :: RemoteEvent
local trailTemplate = ReplicatedStorage:WaitForChild("Fx"):WaitForChild("DashTrail") :: Trail

fxRemote.OnClientEvent:Connect(function(who: Player, kind: string)
	local root = who.Character and who.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not root or kind ~= "Dash" then
		return
	end
	local a0 = root:FindFirstChild("TrailA0") :: Attachment?
	local a1 = root:FindFirstChild("TrailA1") :: Attachment?
	if not a0 or not a1 then
		return
	end
	local trail = trailTemplate:Clone()
	trail.Attachment0 = a0
	trail.Attachment1 = a1
	trail.Parent = root
	task.delay(0.4, function()
		trail.Enabled = false
		task.delay(trail.Lifetime, function()
			trail:Destroy()
		end)
	end)
end)
```

The local player plays its own VFX instantly from `MovementController`; others get them from the server. Pool trails if dashes are frequent ([[Animation and VFX in Roblox]]).

### Slide and ground pound (client additions)

Not run — check before use. Add to `MovementController` and call `slide()` from a crouch action, `groundPound()` from crouch while airborne.

```lua
--!strict
-- Additions to MovementController (same locals: humanoid, root, dashVelocity, Config, abilityRemote).
local SLIDE_TIME = 0.6
local SLIDE_START_MULT = 1.5
local sliding = false
local defaultHip = humanoid.HipHeight

local function slide()
	if sliding or dashing or not grounded() or humanoid.MoveDirection.Magnitude < 0.1 then
		return
	end
	sliding = true
	abilityRemote:FireServer("Slide")
	local dir = Vector3.new(humanoid.MoveDirection.X, 0, humanoid.MoveDirection.Z).Unit
	local startSpeed = Config.walkSpeed * Config.sprintMultiplier * SLIDE_START_MULT
	humanoid.HipHeight = defaultHip * 0.5
	dashVelocity.VelocityConstraintMode = Enum.VelocityConstraintMode.Plane
	dashVelocity.PrimaryTangentAxis = Vector3.xAxis
	dashVelocity.SecondaryTangentAxis = Vector3.zAxis -- leave Y free so slopes and gravity still work
	dashVelocity.Enabled = true
	local started = os.clock()
	while os.clock() - started < SLIDE_TIME and grounded() do
		local t = (os.clock() - started) / SLIDE_TIME
		local speed = startSpeed + (Config.walkSpeed - startSpeed) * t -- ease down to walk speed
		dashVelocity.PlaneVelocity = Vector2.new(dir.X * speed, dir.Z * speed)
		task.wait()
	end
	dashVelocity.Enabled = false
	dashVelocity.VelocityConstraintMode = Enum.VelocityConstraintMode.Vector
	humanoid.HipHeight = defaultHip
	sliding = false
end

local function groundPound()
	if grounded() then
		return
	end
	abilityRemote:FireServer("GroundPound")
	root.AssemblyLinearVelocity = Vector3.new(0, -120, 0)
	-- Landing impact (shake, dust, server-side AoE) is triggered from StateChanged -> Landed
	-- when the previous fall speed was above ~100 studs/s.
end
```

`HipHeight` changes shorten the character for low tunnels, but the server must use its own crouch hitbox for damage. A plane-mode `LinearVelocity` drives only X/Z, so gravity and slopes still work during the slide; with `Vector` mode the character would hover off ramps. If `PlaneVelocity` mode misbehaves on your rig, fall back to setting X/Z of `AssemblyLinearVelocity` each frame.

## Checklist
- [ ] Every ability works on keyboard, gamepad and touch, and is blocked while seated, climbing, dead or in menus.
- [ ] Unlocks come from server-set attributes; cooldowns and stamina are re-checked on the server with ping tolerance.
- [ ] Speed/air monitor resets on every server-side teleport, seat and moving platform.
- [ ] Coyote time, jump buffer and variable feel numbers are in one config module, not scattered.
- [ ] Other players see dash/slide VFX via the server; the local player sees them instantly.
- [ ] Toggle-sprint and reduced-camera-effects settings exist.
- [ ] Tested with 300 ms simulated lag: no false snap-backs during honest play.

## Quick reference

| Need | API |
|---|---|
| Push the character | `LinearVelocity` on an `Attachment` in `HumanoidRootPart`, or `root:ApplyImpulse(mass × Δv)` |
| Air jump | `humanoid:ChangeState(Enum.HumanoidStateType.Jumping)` on the owning client |
| Detect landing | `humanoid.StateChanged` → `Landed` / `Running` |
| On ground? | `humanoid.FloorMaterial ~= Enum.Material.Air` |
| Block a state | `humanoid:SetStateEnabled(Enum.HumanoidStateType.X, false)` |
| Jump press (all devices) | `UserInputService.JumpRequest` (fires for keyboard, gamepad and the touch jump button) |
| Wall detection | `workspace:Raycast(root.Position, dir * 2.2, params)` with `math.abs(hit.Normal.Y) < 0.3` |
| Velocity read/write | `root.AssemblyLinearVelocity` |
| Move a player from the server | `character:PivotTo(cf)` then reset the movement monitor |

## Decision guide

| Situation | Choose |
|---|---|
| Casual obby, simulator, roleplay | Client-owned movement + server monitor (this note) |
| Battlegrounds with ranked or money on the line | Server Authority + Input Actions ([[Combat, Hitboxes and Server Authority]]), keep these feel numbers |
| Need a completely custom controller (wall-running on any surface, gravity flips) | `ControllerManager` with `GroundController`/`AirController` (see [[NPCs, Pathfinding and AI Behaviour]] for its basics) or a physics-based custom rig; budget weeks, not days |
| Players complain jumps feel floaty | Raise gravity 20–50% and raise jump to keep apex; add jump buffer |
| Exploiters speed | Keep the monitor; tighten `SLACK` only after measuring false positives in analytics |
| Mobile players can't do wall jumps | Make wall jump trigger from the normal jump button; add auto-wall-jump near walls for touch |

## What great looks like

| Area | Quality bar |
|---|---|
| Responsiveness | Abilities act on the frame the input arrives; no remote round-trip before movement |
| Rules | Unlocks, cooldowns and stamina are tracked on the server; a forged `Dash` remote spam is ignored |
| Detection | Speed/fly monitor with tolerances; false-positive rate under 0.1% of sessions (log `teleported` and snap-back events in [[Analytics, Live Ops and Events]]) |
| Feel | Coyote time and jump buffer on; dash has FOV kick (+5–8°, 0.15 s), trail, and a sound; landing has dust ([[Game Feel and Juice]]) |
| Devices | Every ability on keyboard, gamepad and touch; touch buttons ≥ 44 pt in thumb reach |
| Accessibility | Toggle-sprint option; reduced camera effects option ([[Accessibility Checklist]]) |

## Worked example: speed upgrades and a dash pet ability in the simulator

The simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] sells WalkSpeed upgrades for coins. This makes them safe and adds a dash unlocked by a legendary pet.

1. **Allowed speed from data.** The server computes `allowedSpeed = 16 + 2 × speedLevel` (max level 10 → 36) and sets both `humanoid.WalkSpeed` (on spawn) and `player:SetAttribute("AllowedSpeed", allowedSpeed)`. The client controller reads `AllowedSpeed` instead of `Config.walkSpeed`; the server monitor uses the same attribute.
2. **Pet unlock.** Equipping a pet with `ability = "Dash"` sets `CanDash = true`; unequipping clears it. The server owns this attribute, so a client can't turn it on.
3. **Coin magnet interaction.** Dashing through orbs collects them; the collection server check ([[Client-Server Architecture and Remote Security]]) already measures distance from the root, so a dash doesn't create a reach exploit.
4. **Teleport zones.** The three worlds use `PivotTo` from the server; each call goes through `MovementServer.teleported(player)` to reset the monitor.
5. **Tests.** Set `CanDash` from the client command bar (no effect on the server). Run `humanoid.WalkSpeed = 200` locally → snapped back within ~1 s, strikes logged. Lag-test with Studio's network simulation (incoming replication lag 300 ms): honest sprinting is not snapped back.

## Second worked example: the same moves in a Godot 4 indie platformer

Standalone engines own the whole simulation, so the controller is simpler: no server checks unless the game is online. The tuning numbers carry over.

Not run — check before use. Godot 4.7, typed GDScript.

```gdscript
extends CharacterBody2D

@export var run_speed := 220.0
@export var jump_velocity := -420.0
@export var gravity := 1300.0
@export var coyote_time := 0.1
@export var jump_buffer := 0.12
@export var dash_speed := 700.0
@export var dash_time := 0.16
@export var dash_cooldown := 0.6

var _coyote := 0.0
var _buffer := 0.0
var _dash_left := 0.0
var _dash_cd := 0.0
var _used_double := false
var _dash_dir := Vector2.ZERO

func _physics_process(delta: float) -> void:
	var on_floor := is_on_floor()
	_coyote = coyote_time if on_floor else maxf(_coyote - delta, 0.0)
	_buffer = jump_buffer if Input.is_action_just_pressed("jump") else maxf(_buffer - delta, 0.0)
	_dash_cd = maxf(_dash_cd - delta, 0.0)
	if on_floor:
		_used_double = false

	if _dash_left > 0.0:
		_dash_left -= delta
		velocity = _dash_dir * dash_speed
		move_and_slide()
		return

	var input_x := Input.get_axis("move_left", "move_right")
	velocity.x = move_toward(velocity.x, input_x * run_speed, 2400.0 * delta)
	velocity.y += gravity * delta

	if _buffer > 0.0 and _coyote > 0.0:
		velocity.y = jump_velocity
		_buffer = 0.0
		_coyote = 0.0
	elif Input.is_action_just_pressed("jump") and not on_floor and not _used_double:
		velocity.y = jump_velocity * 0.9
		_used_double = true
	# Variable jump height: release early to cut the jump.
	if Input.is_action_just_released("jump") and velocity.y < 0.0:
		velocity.y *= 0.5

	if Input.is_action_just_pressed("dash") and _dash_cd == 0.0:
		_dash_dir = Vector2(signf(input_x) if input_x != 0.0 else (-1.0 if $Sprite2D.flip_h else 1.0), 0.0)
		_dash_left = dash_time
		_dash_cd = dash_cooldown

	move_and_slide()
```

Differences from Roblox worth knowing: Godot has no Humanoid state machine, so coyote time and buffering are timers you own; "variable jump height" (cut velocity on release) is trivial here but needs `AssemblyLinearVelocity` edits in Roblox; and an offline game needs no speed monitor. For a full platformer controller with a state machine, see [[Physics and Collision Basics]].

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Dash implemented on the server with `BodyVelocity` | Deprecated mover; server-applied force on a client-owned part stutters and lags | Client `LinearVelocity` (or `ApplyImpulse`) + server validation |
| `while true do wait() end` loops for stamina | Deprecated `wait`, drifts, no `dt` | `RunService.Heartbeat` with `dt` |
| Server sets `WalkSpeed` and trusts it | Client overrides it locally; server never sees | Check positions over time, not the property |
| Kicking on a single speed violation | Laggy players get kicked; bad reviews | Strikes with decay, snap back, log; ban only on strong patterns |
| Double jump via `Humanoid.Jump = true` mid-air | Ignored while in Freefall | `Humanoid:ChangeState(Enum.HumanoidStateType.Jumping)` on the client |
| Teleporting players without resetting the monitor | Every teleport counts as a speed violation | `teleported(player)` resets windows |
| Multiple scripts setting `WalkSpeed` | Buffs and sprint overwrite each other | One controller sets it from multipliers |
| Abilities only on keyboard | Most Roblox players are on phones | Touch buttons and gamepad bindings for every ability |

## FAQ

**Q: Should I use JumpPower or JumpHeight?**
Either; `JumpHeight` is easier to reason about (studs). Set `UseJumpPower` to match. Keep one across the game, because changing it changes every jump in every obby section.

**Q: Why not move the character with `CFrame` each frame for dashes?**
It ignores collisions (you dash through walls), fights the Humanoid, and looks jittery to other players. Velocity-based movement lets physics handle collisions.

**Q: Are dash i-frames safe?**
Only if the server decides them: when the server accepts a `Dash`, it marks `invulnerableUntil = now + 0.15` for hit checks. A client claiming i-frames is ignored.

**Q: How do I add crouch/slide hitboxes?**
Reduce `Humanoid.HipHeight` and play an animation; for hit detection, use your own hitbox part sized by state on the server, not the visual pose ([[Combat, Hitboxes and Server Authority]]).

**Q: How strict should the speed check be?**
Start loose (`SLACK` 4–8 studs per second window), measure snap-backs per 1,000 sessions in analytics, then tighten. Real exploit speeds are usually far above sprint speed, so loose checks still catch them.

**Q: What about flying exploits that keep `FloorMaterial` as non-air?**
Add a raycast down from the root on the server every second for players in the air for more than ~2 s; if nothing is below within jump height and vertical velocity is near zero, add a strike.

## Pitfalls
- **Stamina only on the client.** Exploiters sprint forever. The server monitor already allows only sprint speed; for strict stamina, also track sprint time server-side from position deltas.
- **Animations not matching state.** Play dash/slide animations at `Action` priority so walk animations don't override them ([[Animation and VFX in Roblox]]).
- **Seats and ladders.** Abilities firing while seated or climbing launch players oddly; block abilities in `Seated` and `Climbing` states.
- **Respawn resets.** `StarterCharacterScripts` re-run on respawn, so state resets naturally; server tracks must also reset on `CharacterAdded`.
- **Shift-lock conflict.** LeftShift toggles shift-lock by default on PC; pick another sprint key or disable `EnableMouseLockOption` if sprint must be Shift.

## Unverified / changes fast
- Server Authority details (`BindToSimulation`, which Humanoid properties have Simulation Access) — follow [[Combat, Hitboxes and Server Authority]] and the current docs; several items there are marked **unverified**.
- Default jump values (JumpPower 50 / JumpHeight 7.2) and gravity 196.2 are long-standing defaults from knowledge, not re-checked 2026-12-01.
- The apex-height approximation above ignores Humanoid internals; measure in Studio.
- All tuning numbers are design starting points.

## Real-world references
- Battlegrounds movement and dash design: [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]].
- Obby feel and checkpoints: [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] and [[Your First Roblox Game in a Weekend]].
- Exploit patterns and the strike system: [[Common Roblox Exploits and How to Stop Them]].
- Platformer feel talks and Celeste's movement: [[Architecture Case Studies - Games and Roblox]] and [[Talks, Courses and Channels Worth Your Time]].

## Sources
- `LinearVelocity`: https://create.roblox.com/docs/reference/engine/classes/LinearVelocity (from knowledge; not re-fetched 2026-12-01)
- `Humanoid` (states, `ChangeState`, `FloorMaterial`, `UseJumpPower`): https://create.roblox.com/docs/reference/engine/classes/Humanoid (from knowledge)
- Input Action System sprint sample (Pressed doubles WalkSpeed, Released restores): https://create.roblox.com/docs/input/input-action-system (checked 2026-12-01)
- Godot `CharacterBody2D`: https://docs.godotengine.org/en/stable/classes/class_characterbody2d.html (from knowledge)

## Related
- [[Cross-Device Input with the Input Action System in Roblox]] · [[Combat, Hitboxes and Server Authority]] · [[Common Roblox Exploits and How to Stop Them]]
- [[Client-Server Architecture and Remote Security]] · [[Vehicles and Physics Constraints]] · [[Animation and VFX in Roblox]]
- [[Physics and Collision Basics]] · [[Game Feel and Juice]] · [[Game Feel Implementation in Godot, Unity and Unreal]]
- [[Inventory, Tools and Hotbars in Roblox]] · [[Roblox Development MOC]]
