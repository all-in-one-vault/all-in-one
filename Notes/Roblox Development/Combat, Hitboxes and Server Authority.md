---
created: 2026-11-27
updated: 2026-12-02
verified: 2026-11-27
tags: [roblox, combat, physics, netcode, animation]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to build fair melee and ranged combat on Roblox: hitbox options (raycast, shapecast, spatial queries), server validation and lag compensation in strict Luau, knockback/physics ownership, animation hit frames, and the opt-in Server Authority model (BindToSimulation, prediction, rollback)."
use-when: ["adding melee, guns, abilities or PvP to a Roblox game", "fixing kill aura, reach or hit registration complaints", "deciding between client hit detection and server hitboxes", "turning on Workspace.AuthorityMode Server", "applying knockback or physics forces to players"]
stack: [roblox, luau]
level: advanced
---

# Combat, Hitboxes and Server Authority

> [!summary] TL;DR
> - **Never use `Touched` as a combat hitbox.** Use `workspace:Raycast`, `Spherecast`/`Blockcast`/`Shapecast`, or `GetPartBoundsInBox`/`GetPartBoundsInRadius` with filter params.
> - Common, solid model: **client detects the hit for instant feedback, server re-validates** (cooldown, range, angle, line of sight, target alive, rewound position) and applies damage from server config.
> - Lag compensation: keep a ~1 s position history per character on the server and check the hit against where the target was `ping` ago, with tolerance.
> - Knockback on a player's character must be applied by **its owner** (that client) or after taking ownership; server writes to client-owned velocity get overwritten.
> - For competitive movement/physics, Roblox's **Server Authority** (`Workspace.AuthorityMode = Server`, full release 9 Jul 2026) gives prediction + rollback; game logic moves into `RunService:BindToSimulation`. It costs server CPU and has real limitations.

## Use this note when
- You are adding swords, fists, guns, spells or any PvP.
- Players say "I hit him but it didn't count" or you see kill aura / reach exploits.
- You are considering Server Authority for a fighting or shooter game.
- Read instead: [[Client-Server Architecture and Remote Security]] for the general trust model; [[NPCs, Pathfinding and AI Behaviour]] for enemies; [[Physics and Collision Basics]] for engine-agnostic physics.

## Hit detection options

| Method | API | Good for | Weakness |
|---|---|---|---|
| `Touched` | `BasePart.Touched` | Pickups, triggers (non-combat) | Unreliable at speed, fires from client-owned parts, spammy |
| Raycast | `workspace:Raycast(origin, direction, params)` | Hitscan guns, line-of-sight checks | Thin line; misses near-misses |
| Shapecast | `workspace:Spherecast(pos, radius, dir, params)`, `Blockcast(cframe, size, dir, params)`, `Shapecast(part, dir, params)` | Thick projectiles, sword sweeps | Must sweep along a direction |
| Spatial query | `workspace:GetPartBoundsInBox(cframe, size, overlapParams)`, `GetPartBoundsInRadius(pos, r, params)`, `GetPartsInPart(part, params)` | Melee boxes in front of the player, AoE | Snapshot at one moment only |
| Server Authority + simulation | `RunService:BindToSimulation` | Competitive movement and physics | CPU cost, newer system |

`RaycastParams` / `OverlapParams`: `FilterType = Enum.RaycastFilterType.Exclude` (or `Include`), `FilterDescendantsInstances = { attackerCharacter }`, `CollisionGroup`, `RespectCanCollide`, `OverlapParams.MaxParts` to cap work.

## Choosing a model

| Game | Model |
|---|---|
| Casual simulator "punch the boss" | Server-only hitbox on attack; client plays animation |
| Battlegrounds / anime fighters | Client-detects + server-validates; server applies stun/knockback |
| Hitscan shooter | Client raycasts for visuals, sends `origin, direction, hitPart, timestamp`; server re-raycasts with lag compensation |
| Projectile shooter | Server simulates projectile (or deterministic client sim with same seed + server check) |
| Ranked competitive | Server Authority + `InputAction`s |

## Code: server-validated melee

The client plays the swing animation and fires `Attack:FireServer()` (no target!). The server owns cooldown and the hitbox. This kills kill aura completely and is enough for most games.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/Services/MeleeService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)

local COOLDOWN = 0.45     -- seconds between swings
local HITBOX_SIZE = Vector3.new(5, 5, 6)
local HITBOX_OFFSET = CFrame.new(0, 0, -3.5) -- in front of the root
local DAMAGE = 15
local WINDUP = 0.15       -- matches the animation's hit frame

local lastSwing: { [Player]: number } = {}

local function getRoot(model: Model?): BasePart?
	if not model then
		return nil
	end
	return model:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function alive(model: Model): Humanoid?
	local hum = model:FindFirstChildOfClass("Humanoid")
	if hum and hum.Health > 0 then
		return hum
	end
	return nil
end

local MeleeService = {}

function MeleeService:Start()
	local attack = Remotes.event("MeleeAttack")
	local hitFx = Remotes.event("MeleeHitFx")

	attack.OnServerEvent:Connect(function(player: Player)
		local now = os.clock()
		if now - (lastSwing[player] or 0) < COOLDOWN then
			return
		end
		lastSwing[player] = now

		local character = player.Character
		local root = getRoot(character)
		if not character or not root or not alive(character) then
			return
		end
		-- locals with plain types so the closure below keeps the refinement
		local attacker: Model = character
		local attackerRoot: BasePart = root

		task.delay(WINDUP, function()
			local character = attacker
			local root = attackerRoot
			if not character.Parent or not alive(character) then
				return
			end
			local params = OverlapParams.new()
			params.FilterType = Enum.RaycastFilterType.Exclude
			params.FilterDescendantsInstances = { character }
			params.MaxParts = 40

			local parts = workspace:GetPartBoundsInBox(root.CFrame * HITBOX_OFFSET, HITBOX_SIZE, params)
			local hitModels: { [Model]: boolean } = {}
			for _, part in parts do
				local model = part:FindFirstAncestorOfClass("Model")
				if model and not hitModels[model] then
					local hum = alive(model)
					if hum then
						hitModels[model] = true
						hum:TakeDamage(DAMAGE) -- respects ForceField
						hitFx:FireAllClients(model, root.Position)
					end
				end
			end
		end)
	end)

	Players.PlayerRemoving:Connect(function(p: Player)
		lastSwing[p] = nil
	end)
end

return MeleeService
```

For team games, skip targets where `Players:GetPlayerFromCharacter(model)` is on the attacker's team.

## Code: hitscan with server validation and lag compensation

The server keeps a short history of every character's root position. When a shot claim arrives, it rewinds the target to roughly when the shooter fired.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/Services/HitscanService.luau
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local Guard = require(ReplicatedStorage.Shared.Net.Guard)

local HISTORY_SECONDS = 1
local MAX_RANGE = 300
local MAX_ORIGIN_OFFSET = 6     -- muzzle must be near the shooter's head
local HIT_TOLERANCE = 4         -- studs of slack for latency/interp
local FIRE_INTERVAL = 0.1       -- 600 RPM
local DAMAGE = 20

type Sample = { t: number, pos: Vector3 }
local history: { [Model]: { Sample } } = {}
local lastShot: { [Player]: number } = {}

-- Record positions every frame (cheap: one Vector3 per character).
RunService.Heartbeat:Connect(function()
	local now = os.clock()
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if character and root then
			local list = history[character]
			if not list then
				list = {}
				history[character] = list
			end
			table.insert(list, { t = now, pos = root.Position })
			while #list > 0 and now - list[1].t > HISTORY_SECONDS do
				table.remove(list, 1)
			end
		end
	end
end)

local function positionAt(model: Model, t: number): Vector3?
	local list = history[model]
	if not list or #list == 0 then
		return nil
	end
	local best = list[#list]
	for i = #list, 1, -1 do
		best = list[i]
		if list[i].t <= t then
			break
		end
	end
	return best.pos
end

local checkOrigin = Guard.vector3(1e5)
local checkDir = Guard.vector3(1.01) -- must be a unit vector

local HitscanService = {}

function HitscanService:Start()
	local fire = Remotes.event("Fire")

	fire.OnServerEvent:Connect(function(player: Player, rawOrigin: unknown, rawDir: unknown, rawTarget: unknown)
		local now = os.clock()
		if now - (lastShot[player] or 0) < FIRE_INTERVAL * 0.9 then
			return
		end
		lastShot[player] = now

		local okO, origin = checkOrigin(rawOrigin)
		local okD, dir = checkDir(rawDir)
		local character = player.Character
		local head = character and character:FindFirstChild("Head") :: BasePart?
		if not okO or not okD or not origin or not dir or not head or not character then
			return
		end
		if dir.Magnitude < 0.99 then
			return
		end
		if (origin - head.Position).Magnitude > MAX_ORIGIN_OFFSET then
			return
		end

		-- Re-raycast on the server against the current world (walls block shots).
		local params = RaycastParams.new()
		params.FilterType = Enum.RaycastFilterType.Exclude
		params.FilterDescendantsInstances = { character }
		local result = workspace:Raycast(origin, dir * MAX_RANGE, params)
		local wallDistance = if result then result.Distance else MAX_RANGE

		-- The client names its target; verify against rewound position.
		if typeof(rawTarget) ~= "Instance" or not rawTarget:IsA("Model") then
			return
		end
		local target = rawTarget :: Model
		local hum = target:FindFirstChildOfClass("Humanoid")
		if not hum or hum.Health <= 0 or target == character then
			return
		end
		local rewindTo = now - math.min(player:GetNetworkPing(), 0.4)
		local pastPos = positionAt(target, rewindTo)
		if not pastPos then
			return
		end
		-- Distance from the target's past position to the shot line.
		local toTarget = pastPos - origin
		local along = toTarget:Dot(dir)
		if along < 0 or along > wallDistance + HIT_TOLERANCE then
			return -- behind shooter or behind a wall
		end
		local closest = origin + dir * along
		if (pastPos - closest).Magnitude > HIT_TOLERANCE + 2 then
			return
		end
		hum:TakeDamage(DAMAGE)
	end)

	Players.PlayerRemoving:Connect(function(p: Player)
		lastShot[p] = nil
		if p.Character then
			history[p.Character] = nil
		end
	end)
end

return HitscanService
```

Also clear `history[oldCharacter]` on `CharacterRemoving`. `Player:GetNetworkPing()` returns seconds (round trip is roughly twice this — **unverified**, check the API page); cap rewind at 0.3–0.4 s so very laggy players can't shoot into the past.

## Knockback, stuns and physics ownership

- A player's character is **owned by that player's client**. Setting `AssemblyLinearVelocity` or calling `ApplyImpulse` on it from the server is overwritten by the client's next physics step.
- Options:
  1. Fire the victim a `Knockback` remote with a direction and strength; the victim's client applies `root:ApplyImpulse(dir * strength * root.AssemblyMass)`. An exploiter can ignore it (only hurts themselves visually; the server still validates their position).
  2. Temporarily `root:SetNetworkOwner(nil)`, apply on the server, give ownership back after ~0.5 s (`SetNetworkOwner(player)`). Smoother for ragdolls; has a brief hitch.
  3. Server Authority: physics is server-authoritative anyway.
- Stuns: set an attribute (`Stunned = true`) on the server, clear with `task.delay`. The client's controller reads it to block input; the server **also** rejects attacks while stunned.
- Movers to prefer: `LinearVelocity`, `AlignPosition`, `AlignOrientation`, `VectorForce` (the legacy `BodyVelocity`/`BodyPosition` are deprecated).

## Animations and hit frames

- Play your own character's animations on the **client** via `Humanoid.Animator:LoadAnimation(anim)`; they replicate to others automatically.
- Mark the impact frame with an animation event (KeyframeMarker) and listen with `track:GetMarkerReachedSignal("Hit")` for client VFX. The server should use a fixed windup time (like `WINDUP` above) rather than trusting the client's marker.
- **Animation Graphs** went live in July 2026 (state machines with Luau expressions planned for mid-2027 per RDC 2026). Under Server Authority, look tracks up each frame with `Animator:GetTrackByAnimationId()` instead of caching them, and expect an **8 actively-playing tracks** limit.

## Server Authority (opt-in, full release 9 Jul 2026)

The server is the single source of truth; clients send inputs, predict locally, and roll back when the server disagrees.

### Setup
Set **`Workspace.AuthorityMode = Server`**. That automatically sets:
- `Workspace.NextGenerationReplication` = on
- `Workspace.PlayerScriptsUseInputActionSystem` = on (Input Action System required)
- `Workspace.SignalBehavior` = `Deferred`
- `Workspace.UseFixedSimulation` = on
- `Workspace.StreamingEnabled` = on

### How code changes
- Core gameplay goes in functions bound with **`RunService:BindToSimulation(fn)`** in a ModuleScript that runs on **both** client and server. These re-run during resimulation, so they must be deterministic and side-effect free outside the simulation.
- Read inputs from **`InputAction`** objects (not `UserInputService.InputBegan`). `InputContext`s must be descendants of the `Player`, so clone them per player from `ReplicatedStorage`.
- Sync custom state (health, ammo, stamina) through **attributes** written only inside bound functions. A mismatch triggers rollback.
- Use **`time()`** for simulation timing — not `tick()`, `os.time()` or `os.clock()`.
- Don't `Destroy()` or re-parent existing instances inside bound functions; set a "remove me" attribute and destroy in `RunService.PostSimulation` on the server.
- VFX and sounds go in a `RenderStepped` function, designed to be undone if mispredicted.
- `RunService:SetPredictionMode(instance, ...)` / `GetPredictionStatus(instance)` control what the client predicts (whole assemblies).
- `Player:GetCameraState()` returns `CFrame`, `FieldOfView`, `ViewportSize` (replaced the old CameraAction — breaking change at full release).
- `RemoteEvent`s still work for discrete events but are **not** ordered relative to the simulation timeline.

Not run — check before use. Skeleton from the docs, extended with a stamina sprint:

```lua
--!strict
-- ReplicatedStorage/Shared/Simulation.luau (required by server AND client)
local RunService = game:GetService("RunService")
local Players = game:GetService("Players")

local SPRINT_COST = 20 -- stamina per second
local REGEN = 10

local Simulation = {}

function Simulation.Initialize()
	RunService:BindToSimulation(function(dt: number)
		for _, player in Players:GetPlayers() do
			local character = player.Character
			local hum = character and character:FindFirstChildOfClass("Humanoid")
			local context = player:FindFirstChild("PlayContext")
			local sprint = context and context:FindFirstChild("Sprint") :: InputAction?
			if character and hum and sprint then
				local stamina = (character:GetAttribute("Stamina") :: number?) or 100
				local wantsSprint = sprint:GetState() == true
				if wantsSprint and stamina > 0 then
					stamina = math.max(0, stamina - SPRINT_COST * dt)
					hum.WalkSpeed = 24
				else
					stamina = math.min(100, stamina + REGEN * dt)
					hum.WalkSpeed = 16
				end
				character:SetAttribute("Stamina", stamina)
			end
		end
	end)
end

return Simulation
```

`InputAction:GetState()` and whether `Humanoid.WalkSpeed` has Simulation Access are **unverified** — check the API pages for the "Simulation Access" label before relying on them.

### Limits and costs (from the docs and release post)
- Only the first **64 attributes** per instance replicate; attribute names and string values max **50 characters**.
- Only members labelled **Simulation Access** may be used inside bound functions.
- Tools not fully supported (`Humanoid:EquipTool` lacks simulation access).
- Animator: **8** actively playing tracks; Animate script lacks custom emotes and strafing.
- Higher server CPU; Roblox suggests **Extended Services for Compute** if you hit limits. A developer estimated ~6× simulation load for a player at 100 ms latency (community figure, **unverified**).
- Mobile/console clients may lag desktop engine updates by a few days.

## Projectiles (non-hitscan)

Bullets that travel (arrows, fireballs, grenades) need a different model from hitscan.

| Approach | How | Use when |
|---|---|---|
| Server-simulated, client-rendered | Server steps the projectile with raycasts each `Heartbeat` (`origin → origin + velocity * dt`), clients draw a visual copy from a "spawned" event | Few projectiles, fairness matters |
| Deterministic both sides | Server sends `(origin, velocity, gravity, seed, startTime)`; both sides compute the same path from `workspace:GetServerTimeNow()`; only the server applies hits | Many projectiles (bullet hell, spells) |
| Client-detected, server-checked | Client says "my projectile hit X at time t"; server re-traces the path with lag compensation | Fast-paced shooters where feel wins |

Server stepping code shape: each step, `workspace:Raycast(pos, vel * dt, params)` (or `Spherecast` for thick projectiles); on hit, apply damage from server config and destroy; cap lifetime (e.g. 3 s) and max live projectiles per player (e.g. 20) so spam can't eat server CPU. Never create a physical, unanchored `Part` per bullet and rely on `Touched` — it is client-owned near players and unreliable at speed.

## Tolerance numbers that work

Starting points; tune with Studio network simulation at 150–250 ms and real playtests.

| Check | Starting value | Why |
|---|---|---|
| Melee reach | Hitbox length + 2–4 studs | Covers 100–200 ms of target movement at WalkSpeed 16 |
| Melee cooldown slack | Accept at 90 % of the real cooldown | Remote jitter bunches calls together |
| Hitscan rewind cap | 0.3–0.4 s | Beyond that, laggy players shoot into the past |
| Hit-line tolerance | 4–6 studs | Interpolation delay on the shooter's screen |
| Muzzle origin offset | ≤ 6 studs from `Head` | Allows third-person/over-shoulder cameras |
| Fire-rate slack | 90 % of `FIRE_INTERVAL` | Same as cooldown slack |
| Strikes before kick | 10–20 impossible claims per minute | Single anomalies are usually lag |

Avatar scale changes hitbox size: with player-chosen body scales, a tiny avatar is harder to hit. Many competitive games force fixed proportions (Game Settings → Avatar) or use a fixed-size invisible hitbox part welded to the root ([[Avatars, Character Customisation and Layered Clothing]]).

## Worked example

A "punch the boss" event for the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: a shared boss every player hits, damage = the player's server-computed click value (`Economy.clickValue`), a coin reward split by damage share, and a ground slam that knocks nearby players back. Server-only hitbox, so the client sends **no arguments** at all.

### Step 1 — Boss config and spawning (server-owned)

The boss is an **anchored** model cloned from `ServerStorage/Bosses/Golem`, so no client ever owns its physics. HP lives on the server and is mirrored to attributes for the health bar.

Not run — check before use.

```lua
--!strict
-- server/Services/BossService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

local Shared = ReplicatedStorage.Shared
local Economy = require(Shared.Economy)
local Remotes = require(Shared.Net.Remotes)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local MAX_HP = 5_000
local REWARD_POOL = 2_000    -- coins split by damage share
local PUNCH_COOLDOWN = 0.25  -- seconds; matches the client's punch animation
local REACH = 14             -- studs from boss pivot (boss radius + arm + slack)
local RESPAWN_AFTER = 30
local SLAM_EVERY = 6
local SLAM_RADIUS = 20
local SLAM_DAMAGE = 10
local SPAWN_CFRAME = CFrame.new(0, 5, -60)

local bossFolder = ServerStorage:FindFirstChild("Bosses")
local template = bossFolder and bossFolder:FindFirstChild("Golem")
assert(template and template:IsA("Model"), "ServerStorage.Bosses.Golem missing")

local boss: Model? = nil
local hp = 0
local damageBy: { [Player]: number } = {}
local lastPunch: { [Player]: number } = {}

local function spawnBoss()
	local model = (template :: Model):Clone()
	model:PivotTo(SPAWN_CFRAME)
	model:SetAttribute("MaxHealth", MAX_HP)
	model:SetAttribute("Health", MAX_HP)
	model.Parent = workspace
	hp = MAX_HP
	boss = model
end
```

### Step 2 — The punch handler: rate limit, cooldown, reach, server damage

Not run — check before use.

```lua
--!strict
-- BossService.luau (continued)
local function defeat(model: Model)
	local total = 0
	for _, dmg in damageBy do
		total += dmg
	end
	for player, dmg in damageBy do
		if player.Parent == Players and total > 0 then
			PlayerData.addCoins(player, math.floor(REWARD_POOL * dmg / total))
		end
	end
	table.clear(damageBy)
	boss = nil
	model:Destroy()
	task.delay(RESPAWN_AFTER, spawnBoss)
end

local BossService = {}

function BossService:Start()
	local punch = Remotes.event("PunchBoss")
	local hitFx = Remotes.unreliable("BossHitFx") -- cosmetic, droppable
	local limiter = RateLimit.new(6, 8)            -- hard cap above the cooldown

	punch.OnServerEvent:Connect(function(player: Player)
		if not limiter.allow(player) then
			return
		end
		local now = os.clock()
		if now - (lastPunch[player] or 0) < PUNCH_COOLDOWN * 0.9 then
			return
		end
		lastPunch[player] = now

		local model = boss
		local data = PlayerData.get(player)
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		local hum = character and character:FindFirstChildOfClass("Humanoid")
		if not model or hp <= 0 or not data or not root or not hum or hum.Health <= 0 then
			return
		end
		local bossPos = model:GetPivot().Position
		if (root.Position - bossPos).Magnitude > REACH then
			return
		end

		-- Damage comes from the server's own maths, never from the client.
		local dmg = math.min(hp, Economy.clickValue(data))
		if dmg <= 0 then
			return
		end
		hp -= dmg
		damageBy[player] = (damageBy[player] or 0) + dmg
		model:SetAttribute("Health", hp)
		hitFx:FireAllClients(bossPos, dmg)

		if hp <= 0 then
			defeat(model)
		end
	end)

	Players.PlayerRemoving:Connect(function(p: Player)
		lastPunch[p] = nil
		damageBy[p] = nil -- leavers forfeit their share
	end)

	spawnBoss()
end
```

No yield happens between reading `hp` and writing it, so two punches in the same frame can't both land the killing blow and pay twice.

### Step 3 — Ground slam with owner-applied knockback

The server decides who is hit and how hard; each victim's own client applies the impulse, because it owns its character's physics.

Not run — check before use.

```lua
--!strict
-- BossService.luau (continued, inside BossService:Start before spawnBoss())
local knockback = Remotes.event("Knockback")

task.spawn(function()
	while true do
		task.wait(SLAM_EVERY)
		local model = boss
		if model and hp > 0 then
			local center = model:GetPivot().Position
			for _, player in Players:GetPlayers() do
				local character = player.Character
				local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
				local hum = character and character:FindFirstChildOfClass("Humanoid")
				if root and hum and hum.Health > 0 then
					local offset = root.Position - center
					if offset.Magnitude <= SLAM_RADIUS then
						hum:TakeDamage(SLAM_DAMAGE)
						local flat = Vector3.new(offset.X, 0, offset.Z)
						local dir = if flat.Magnitude > 0.01 then flat.Unit else Vector3.zAxis
						knockback:FireClient(player, dir + Vector3.new(0, 0.6, 0), 60)
					end
				end
			end
		end
	end
end)
```

```lua
--!strict
-- client/Controllers/KnockbackController.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)

local KnockbackController = {}

function KnockbackController:Start()
	Remotes.event("Knockback").OnClientEvent:Connect(function(dir: Vector3, strength: number)
		local character = Players.LocalPlayer.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then
			root:ApplyImpulse(dir.Unit * strength * root.AssemblyMass)
		end
	end)
end

return KnockbackController
```

An exploiter can ignore the knockback; that only helps them stand still, and the server still applies the damage.

### Step 4 — Client feel and the test pass

- Client: on click, play the punch animation and a local "whoosh" immediately, fire `PunchBoss`, and show damage numbers from `BossHitFx` (server-sent, so they are true). The health bar listens to `boss:GetAttributeChangedSignal("Health")`.
- Test (Studio → *Clients and Servers*, 3 players): a command-bar loop of 1,000 `PunchBoss` fires deals at most ~4 punches per second of damage; firing from 100 studs away does nothing; the player who dealt 60 % of the damage gets ~1,200 coins; leaving mid-fight pays nothing; the slam pushes everyone in 20 studs.

## Pitfalls
- **Trusting `hitPart` from the client without range/LoS** → kill aura across the map.
- **Damage numbers in the remote** → one-shot exploits. Damage comes from server config.
- **Using the attacker's current position for lag comp** — rewind the *target*, not the shooter.
- **Hitbox runs the same frame as the click** → hits land before the swing visually connects. Add a windup matching the animation.
- **Debounce per weapon instead of per player** → swapping weapons resets cooldown.
- **Forgetting dead/ForceField checks** → spawn kills, damage after death.
- **`Humanoid.Health -= x`** bypasses ForceField; `TakeDamage` respects it.
- **Server Authority switched on in a big existing game in one step** → breaks tools, custom movement and animation code. Migrate on a branch/test place.

## Checklist
- [ ] Hitbox uses spatial queries/raycasts, never `Touched`.
- [ ] Per-player cooldown on server; damage from server config.
- [ ] Range, angle/LoS and alive checks on every hit.
- [ ] Lag compensation with capped rewind (shooters).
- [ ] Knockback applied by owner or after ownership change.
- [ ] Combat tested with Studio network emulation (*Test → Network Simulator*, add 150–250 ms latency — menu location **unverified**).

## Quick reference

| API | Note |
|---|---|
| `workspace:Raycast(o, d, RaycastParams)` | Returns `RaycastResult?` (`Instance`, `Position`, `Normal`, `Distance`, `Material`) |
| `workspace:Spherecast(pos, r, d, params)` | Thick ray |
| `workspace:Blockcast(cf, size, d, params)` | Box sweep |
| `workspace:GetPartBoundsInBox(cf, size, OverlapParams)` | Melee box |
| `workspace:GetPartBoundsInRadius(pos, r, OverlapParams)` | AoE |
| `Humanoid:TakeDamage(n)` | Respects ForceField |
| `Player:GetNetworkPing()` | Latency estimate (seconds) |
| `BasePart:ApplyImpulse(v)` | Owner applies |
| `RunService:BindToSimulation(fn)` | Server Authority gameplay |
| `RunService.PostSimulation` | Destroy queued instances |
| `Model:GetPivot()` / `PivotTo(cf)` | Boss/NPC position without a root part |
| `UnreliableRemoteEvent` | Cosmetic hit FX, ≤ 1000-byte payloads |

## FAQ

**Q: Why not just use `Touched` on the sword?**
It fires late or not at all at speed, fires many times per swing, and for a player's tool it is driven by client-owned physics, so an exploiter can trigger it anywhere. Use `GetPartBoundsInBox` or shapecasts on the server.

**Q: Client hit detection or server hitboxes?**
Server-only hitboxes (the melee and boss examples) are simplest and exploit-proof; they feel fine for simulators and PvE. For PvP where players complain about missed hits, detect on the client for feel and re-validate on the server with lag compensation.

**Q: How expensive are spatial queries?**
One `GetPartBoundsInBox` with `MaxParts = 40` per swing is trivial. Cost becomes real with hundreds per frame (projectiles, AoE every tick) — filter with `CollisionGroup` or `FilterDescendantsInstances` and profile in the MicroProfiler ([[Performance, Streaming and Mobile]]).

**Q: Can an autoclicker or exploit spam attacks?**
Yes, so every attack remote has a per-player cooldown plus a `RateLimit` cap. The exploiter then gets at most what a perfect human gets.

**Q: Does lag compensation let laggy players shoot me behind a wall?**
A little — that's the trade-off every shooter makes. Capping rewind at 0.3–0.4 s and re-raycasting walls against the current world limits it.

**Q: Should a simulator turn on Server Authority?**
Usually not. It costs server CPU and changes how you write movement and input. Use it for competitive movement (fighters, shooters, racing) where speed hacks ruin matches.

**Q: Why does server knockback not move the player?**
The player's client owns its character, so the next client physics step overwrites the server's velocity. Send the impulse to that client (Worked example, Step 3) or briefly take network ownership.

**Q: Where should damage numbers come from?**
Always server config or server maths (`Economy.clickValue`). Show the number the server sends back; never let the client tell the server how much damage it did.

## Unverified / changes fast
- Server Authority known issues were listed on 9 Jul 2026; check the DevForum thread for fixes since.
- `InputAction:GetState()` signature and Simulation Access on common Humanoid properties — **unverified**.
- Network Simulator location in Studio — **unverified**.
- The tolerance values in "Tolerance numbers that work" are community starting points, not Roblox guidance — tune per game.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — Valve and Overwatch netcode (lag compensation, favour-the-shooter), Roblox network ownership
- [[Reference Repos - Roblox and Luau]] — open-source Roblox combat and hitbox modules to study
- [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]] — raycast/overlap recipes and common errors
- [[Template - Roblox Rojo Project]] — where `Services/` combat modules sit
- https://create.roblox.com/docs/workspace/raycasting — official raycasting and shapecast guide
- https://create.roblox.com/docs/projects/server-authority — official Server Authority guide
- https://create.roblox.com/docs/scripting/security/security-tactics — official validation guidance

## Sources
- https://create.roblox.com/docs/projects/server-authority — setup, BindToSimulation, attributes, limits (checked 2026-11)
- https://devforum.roblox.com/t/full-release-ship-fair-and-competitive-games-with-server-authority/4727993 — full release 9 Jul 2026, known issues (checked 2026-11)
- https://devforum.roblox.com/t/server-authority-tech-deep-dive-engineering-insights/4624565 — rollback/resim details
- https://about.roblox.com/newsroom/2026/07/creating-responsive-cheat-resistant-games-roblox-server-authority
- https://create.roblox.com/docs/en-us/input/input-action-system — InputAction/Context/Binding (checked 2026-11)
- https://create.roblox.com/docs/workspace/raycasting — raycasts and shapecasts

## Related
- [[Character Movement Abilities in Roblox]] — sprint, dash, double/wall jump with server checks
- [[Cross-Device Input with the Input Action System in Roblox]] — InputContext/InputAction/InputBinding for keyboard, gamepad and touch
- [[Client-Server Architecture and Remote Security]] · [[Remotes and Networking Patterns]]
- [[NPCs, Pathfinding and AI Behaviour]] — enemies that use these hitboxes
- [[Performance, Streaming and Mobile]] — cost of per-frame history and queries
- [[Multiplayer Netcode]] · [[Physics and Collision Basics]] · [[Game Feel and Juice]]
- [[Vehicles and Physics Constraints]] — vehicle ownership and physics checks · [[Avatars, Character Customisation and Layered Clothing]] — why avatar scales need fixed hitboxes
- [[Combat and Ability VFX Recipes in Roblox]] — batched, predicted, seeded VFX events for hits, telegraphs and projectiles · [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] — server hit timing from clip markers
- [[Roblox Development MOC]]
