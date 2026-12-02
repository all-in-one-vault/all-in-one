---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-27
tags: [roblox, npc, ai, pathfinding]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Building enemies and NPCs on Roblox: PathfindingService parameters and limits, a strict-Luau state-machine NPC manager (patrol, chase, attack, return), spawners with CollectionService, server ownership, and how to scale to hundreds of NPCs."
use-when: ["adding enemies, bosses, pets that follow, or shopkeepers to a Roblox game", "using PathfindingService and handling blocked or failed paths", "NPCs lag the server or walk into walls", "building a tower defense or wave survival game with many units"]
stack: [roblox, luau, pathfindingservice]
level: intermediate
---

# NPCs, Pathfinding and AI Behaviour

> [!summary] TL;DR
> - Run NPC logic on the **server**, own their physics on the server (`root:SetNetworkOwner(nil)`), and drive all NPCs from **one manager loop** (e.g. 5–10 Hz), not one script per NPC.
> - Model behaviour as a small **state machine**: Idle → Patrol → Chase → Attack → Return. Only Chase/Return need pathfinding; Attack uses direct `MoveTo` or none.
> - `PathfindingService:CreatePath({ AgentRadius, AgentHeight, AgentCanJump, AgentCanClimb, WaypointSpacing, Costs })` → `path:ComputeAsync(a, b)` (yields) → `path:GetWaypoints()`. Limits: **3,000 studs** straight-line, about **20,000 nodes** per computation.
> - Recompute paths on a timer (every 0.5–1 s while chasing) or on `path.Blocked`, never every frame.
> - For 100+ units (tower defense, hordes), simulate positions as **data** on the server and let clients render models; skip Humanoids.

## Use this note when
- You are adding any AI-controlled character.
- Your NPCs get stuck, jitter, or cost a lot of server time.
- Read instead: [[Combat, Hitboxes and Server Authority]] for the damage side; [[State Machines for Apps and Games]] and [[Game Programming Patterns]] for the general patterns; [[Performance, Streaming and Mobile]] for profiling.

## NPC building blocks

| Piece | Choice | Notes |
|---|---|---|
| Rig | `Humanoid` + R15/R6, or `AnimationController` + `Animator` without Humanoid | Humanoids are convenient (MoveTo, health, states) but cost CPU; skip for crowds |
| Movement | `Humanoid:MoveTo(pos)` + `MoveToFinished`, or `AlignPosition`/CFrame updates for custom rigs | `MoveTo` times out after 8 s if the goal isn't reached |
| Pathing | `PathfindingService` | Server-side for authority |
| Sensing | `GetPartBoundsInRadius`, distance to player roots, raycast for line of sight | Cheap if done at 5–10 Hz |
| Spawning | Tagged spawn parts via `CollectionService` | Map designers place tags, no code changes |
| Ownership | `SetNetworkOwner(nil)` on root | Stops client flinging/teleporting NPCs |
| Streaming | `Model.ModelStreamingMode = Atomic` for NPC models | Clients get the whole model or none |

## PathfindingService reference (from the docs)

| Agent parameter | Default | Meaning |
|---|---|---|
| `AgentRadius` | 2 | Clearance from walls |
| `AgentHeight` | 5 | Gaps lower than this are blocked |
| `AgentCanJump` | true | Path may include jumps (`Enum.PathWaypointAction.Jump`) |
| `AgentCanClimb` | false | Climb `TrussPart`s (waypoint label `Climb`) |
| `WaypointSpacing` | 4 | Distance between waypoints; `math.huge` = only corners |
| `Costs` | nil | `{ [materialOrLabel]: number }` — `math.huge` = never walk here |

- `PathfindingModifier` (on an anchored, non-collidable part) labels a region; give the label a cost in `Costs`. `PassThrough = true` lets paths go through doors.
- `PathfindingLink` (`Attachment0`, `Attachment1`, `Label`) joins unreachable points (boat, teleporter, ladder); handle the label in your follow code with a custom action.
- `path.Status`: check for `Enum.PathStatus.Success`; other statuses mean no path (e.g. `NoPath`).
- `path.Blocked:Connect(function(blockedIndex) ... end)` — recompute only if `blockedIndex >= currentIndex`.
- Failure causes: >3,000 studs straight-line, >~20,000 nodes (open worlds, mazes), parameters that can't be satisfied (jump needed but `AgentCanJump = false`, agent taller than every gap), waypoints outside ±65,536 studs vertically.
- With streaming, a **client** computing paths must target persistent models; server paths see the whole world.

## Code: one manager, many NPCs

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/Services/NpcService.luau
local CollectionService = game:GetService("CollectionService")
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local ServerStorage = game:GetService("ServerStorage")

type State = "Idle" | "Patrol" | "Chase" | "Attack" | "Return"

type Npc = {
	model: Model,
	humanoid: Humanoid,
	root: BasePart,
	home: Vector3,
	state: State,
	target: Model?,
	path: Path,
	waypoints: { PathWaypoint },
	wpIndex: number,
	nextRepath: number,
	nextAttack: number,
}

local TICK = 0.15          -- ~7 Hz brain
local AGGRO_RANGE = 45
local LEASH_RANGE = 90     -- give up if this far from home
local ATTACK_RANGE = 5
local ATTACK_COOLDOWN = 1.2
local DAMAGE = 10
local REPATH_EVERY = 0.75
local MAX_NPCS = 60

local npcs: { Npc } = {}

local function nearestPlayer(pos: Vector3, range: number): Model?
	local best: Model? = nil
	local bestDist = range
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		local hum = character and character:FindFirstChildOfClass("Humanoid")
		if character and root and hum and hum.Health > 0 then
			local d = (root.Position - pos).Magnitude
			if d < bestDist then
				best, bestDist = character, d
			end
		end
	end
	return best
end

local function targetRoot(npc: Npc): BasePart?
	local t = npc.target
	return t and t:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function computePath(npc: Npc, goal: Vector3)
	local ok = pcall(function()
		npc.path:ComputeAsync(npc.root.Position, goal)
	end)
	if ok and npc.path.Status == Enum.PathStatus.Success then
		npc.waypoints = npc.path:GetWaypoints()
		npc.wpIndex = 2 -- 1 is the start position
	else
		npc.waypoints = {}
		npc.wpIndex = 1
		npc.humanoid:MoveTo(goal) -- fallback: straight line
	end
end

local function followPath(npc: Npc)
	local wp = npc.waypoints[npc.wpIndex]
	if not wp then
		return
	end
	if (npc.root.Position - wp.Position).Magnitude < 3 then
		npc.wpIndex += 1
		wp = npc.waypoints[npc.wpIndex]
		if not wp then
			return
		end
	end
	if wp.Action == Enum.PathWaypointAction.Jump then
		npc.humanoid.Jump = true
	end
	npc.humanoid:MoveTo(wp.Position)
end

local function think(npc: Npc, now: number)
	local pos = npc.root.Position
	local distHome = (pos - npc.home).Magnitude

	if npc.state == "Idle" or npc.state == "Patrol" then
		npc.target = nearestPlayer(pos, AGGRO_RANGE)
		if npc.target then
			npc.state = "Chase"
			npc.nextRepath = 0
		end
	elseif npc.state == "Chase" then
		local tr = targetRoot(npc)
		if not tr or distHome > LEASH_RANGE then
			npc.state = "Return"
			npc.target = nil
			computePath(npc, npc.home)
			return
		end
		if (tr.Position - pos).Magnitude <= ATTACK_RANGE then
			npc.state = "Attack"
			return
		end
		if now >= npc.nextRepath then
			npc.nextRepath = now + REPATH_EVERY
			task.spawn(computePath, npc, tr.Position) -- ComputeAsync yields
		end
		followPath(npc)
	elseif npc.state == "Attack" then
		local tr = targetRoot(npc)
		local hum = npc.target and npc.target:FindFirstChildOfClass("Humanoid")
		if not tr or not hum or hum.Health <= 0 then
			npc.state = "Return"
			npc.target = nil
			computePath(npc, npc.home)
			return
		end
		if (tr.Position - pos).Magnitude > ATTACK_RANGE + 1 then
			npc.state = "Chase"
			return
		end
		npc.humanoid:MoveTo(pos) -- stand still
		if now >= npc.nextAttack then
			npc.nextAttack = now + ATTACK_COOLDOWN
			hum:TakeDamage(DAMAGE)
		end
	elseif npc.state == "Return" then
		if distHome < 4 then
			npc.state = "Idle"
			return
		end
		followPath(npc)
		local seen = nearestPlayer(pos, AGGRO_RANGE * 0.5)
		if seen then
			npc.target = seen
			npc.state = "Chase"
		end
	end
end

local function spawnAt(spawnPart: BasePart)
	if #npcs >= MAX_NPCS then
		return
	end
	local template = ServerStorage.Npcs:FindFirstChild(spawnPart:GetAttribute("Npc") :: string? or "Zombie")
	if not template or not template:IsA("Model") then
		return
	end
	local model = template:Clone()
	local humanoid = model:FindFirstChildOfClass("Humanoid")
	local root = model:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not humanoid or not root then
		model:Destroy()
		return
	end
	model:PivotTo(spawnPart.CFrame + Vector3.new(0, 3, 0))
	model.Parent = workspace.Npcs
	root:SetNetworkOwner(nil)

	local npc: Npc = {
		model = model,
		humanoid = humanoid,
		root = root,
		home = spawnPart.Position,
		state = "Idle",
		target = nil,
		path = PathfindingService:CreatePath({ AgentRadius = 2, AgentHeight = 5, AgentCanJump = true }),
		waypoints = {},
		wpIndex = 1,
		nextRepath = 0,
		nextAttack = 0,
	}
	table.insert(npcs, npc)

	humanoid.Died:Connect(function()
		local i = table.find(npcs, npc)
		if i then
			table.remove(npcs, i)
		end
		task.delay(3, function()
			model:Destroy()
		end)
		task.delay(10, spawnAt, spawnPart) -- respawn
	end)
end

local NpcService = {}

function NpcService:Start()
	for _, part in CollectionService:GetTagged("NpcSpawn") do
		if part:IsA("BasePart") then
			spawnAt(part)
		end
	end
	task.spawn(function()
		while true do
			task.wait(TICK)
			local now = os.clock()
			for i = #npcs, 1, -1 do
				local npc = npcs[i]
				if npc.model.Parent then
					think(npc, now)
				end
			end
		end
	end)
end

return NpcService
```

Create `workspace.Npcs` (Folder) and `ServerStorage.Npcs` (templates) in Studio. Tag spawn parts `NpcSpawn` and give them an `Npc` string attribute.

## Scaling to many NPCs

| Count | Approach |
|---|---|
| < 30 | Humanoid NPCs, the manager above |
| 30–150 | Drop Humanoids for `AnimationController`; move with `AlignPosition` or anchored CFrame stepping; cheaper sensing (one spatial query per tick for all) |
| 150+ (tower defense, hordes) | Server holds units as data (`{ id, pathProgress, hp }`) moving along a precomputed lane; replicate compact updates (unreliable, 10 Hz) and let clients spawn/animate models locally. Hit checks are maths on the data |
| Heavy maths (flocking, influence maps) | Parallel Luau: split work across `Actor`s with `task.desynchronize()`, write results back after `task.synchronize()` |

Other wins: disable `Humanoid` states you don't need (`humanoid:SetStateEnabled(Enum.HumanoidStateType.Climbing, false)` etc.), set NPC parts to a collision group that doesn't collide with other NPCs, put far-from-players NPCs to sleep (skip `think` when no player within 200 studs).

## Pathfinding in depth (as of 2026-11)

### Extra agent parameters and statuses
| Item | Notes |
|---|---|
| `SupportPartialPath` (agent parameter) | When `true`, `ComputeAsync` returns a path to the **closest reachable point** instead of failing. Status is then `ClosestNoPath` or `ClosestOutOfRange` and you still get waypoints |
| `Enum.PathStatus` | `Success`, `ClosestNoPath`, `ClosestOutOfRange`, `FailStartNotEmpty` (start inside geometry), `FailFinishNotEmpty` (goal inside geometry), `NoPath` |
| `PathWaypoint.Label` | Material name, `PathfindingModifier.Label` or `PathfindingLink.Label` for the segment — use it to trigger custom actions (open door, use boat, play swim animation) |
| `PathWaypoint.Action` | `Walk`, `Jump`, `Custom` (custom for links) |
| `PathfindingService:FindPathAsync` | Deprecated — use `CreatePath` + `ComputeAsync` |

`FailStartNotEmpty` is the most common surprise: the NPC's root is slightly inside a wall or floor. Raycast down and start from 2 studs above the ground hit, or nudge the start point.

### Costs, modifiers and links
- `Costs` keys are **material names** (`"Water"`, `"Mud"`, `"Neon"`) or **labels** from modifiers/links. Values are multipliers on distance: `Water = 20` means "water is 20× as far", `DangerZone = math.huge` means never.
- A `PathfindingModifier` is placed as a child of a part (the part's volume is the region). Make that part `Anchored`, `CanCollide = false`, `Transparency = 1`. `PassThrough = true` makes the volume ignore collisions for path purposes (doors that open, bead curtains).
- A `PathfindingLink` has `Attachment0`, `Attachment1`, `Label` and `IsBidirectional`. The path will include a waypoint at each end with `Action = Custom` and your label; your follow code must actually move the agent across (teleport, ride a boat, jump a gap).
- Modifiers and links are part of the navigation mesh, which updates when geometry changes. Heavily moving geometry (spinning platforms) makes paths stale fast — handle `Blocked`.

### Budgets and edge cases
- `ComputeAsync` yields and runs off the main thread; it costs server time anyway. A rough healthy budget is a **few dozen path computations per second per server** (**unverified** rule of thumb). Queue requests and spread them across frames.
- Long routes (> ~500 studs) are cheaper as a hand-placed **waypoint graph** (nodes tagged in Studio, A* in Luau — [[Algorithms for Games - Movement, Space and AI]]) with `PathfindingService` only for the last short leg.
- Agent radius rounds to the navmesh grid; very small agents (`AgentRadius` 0.5–1 for pets) still can't squeeze through gaps smaller than about one navmesh cell. Test tiny pets in tight spaces.
- Paths are computed on the server's world. With `StreamingEnabled`, clients computing their own paths only see streamed-in parts.
- `Humanoid:MoveTo` stops after 8 s; call it again for each waypoint (as the manager does) rather than once for a far goal.

### Humanoid vs AnimationController vs ControllerManager
| Option | Cost | Gives you | Use for |
|---|---|---|---|
| `Humanoid` | Highest (state machine, physics controller, name/health display) | `MoveTo`, `Jump`, health, `Died`, climbing, swimming, auto-animations via the `Animate` script | Bosses, shopkeepers, fewer than ~30 enemies |
| `AnimationController` + `Animator` | Low | Animation playback only | Pets, crowds, tower-defense units, creatures moved by CFrame or `AlignPosition` |
| `ControllerManager` + `GroundController`/`AirController`/`SwimController`/`ClimbController` | Medium | Physics-based custom character controller with sensors (`ControllerPartSensor`) | Custom movement (wall-running NPCs, hovering enemies) without Humanoid quirks |

Animations played on a **server-owned** `Animator` replicate to all clients automatically. For client-rendered pets, load and play on the client's own copy — nothing needs to replicate.

### Sensing and decision patterns
- **Line of sight:** `workspace:Raycast(eye, target - eye, params)` with `RaycastParams.FilterDescendantsInstances = { npc.model }`; only raycast for targets already inside range (cheap distance check first).
- **Hearing:** a list of "noise events" (gunshot at position, door opened) checked by NPCs on their next tick.
- **Group sensing:** one `workspace:GetPartBoundsInRadius` per cluster of NPCs, not per NPC, using an `OverlapParams` that only includes characters (collision group or `FilterType = Include`).
- **Beyond state machines:** behaviour trees and utility AI scale better for bosses with many abilities ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]).

## AI tools in Studio (2026)
- RDC 2026 announced **NPC Dynamic Behavior** (AI-driven NPC behaviour) for late 2026 — details and API **unverified**; check the Creator Hub before planning around it.
- The built-in Studio MCP server and Assistant can generate NPC scripts and run playtests (`character_navigation`, `start_stop_play`) — see [[Studio Workflow, Tooling and Testing]]. Review generated code against this note's rules.

## Worked example

Make the **equipped pets** in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] follow their owner, and add a "**Fetch**" ability: tap a coin pile, an equipped pet runs there along a real path (around the hatch area walls, avoiding water) and brings the coins back. The server owns the decision and the reward; clients only draw pets.

Design choice: 3 pets × 20 players = 60 pets. Server-simulated Humanoid pets would cost a lot, so pets are **client-rendered** (`AnimationController`, CFrame follow). The server computes the **path** for a fetch (it needs the timing to know when to pay) and sends the waypoints to clients to animate.

### Step 1 — Server publishes who has which pets

`PlayerDataService.changed(player, "Equipped")` already fires a delta. Also mirror the equipped pet ids onto a folder so other clients can draw everyone's pets.

Not run — check before use.

```lua
--!strict
-- server/Services/PetReplicationService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local PlayerData = require(script.Parent.PlayerDataService)

local PetReplicationService = {}

local root = Instance.new("Folder")
root.Name = "EquippedPets"
root.Parent = ReplicatedStorage

-- One StringValue per equipped pet: Name = uuid, Value = petId
function PetReplicationService.refresh(player: Player)
	local data = PlayerData.get(player)
	local folder = root:FindFirstChild(tostring(player.UserId)) or Instance.new("Folder")
	folder.Name = tostring(player.UserId)
	folder:ClearAllChildren()
	if data then
		for _, uuid in data.Equipped do
			local pet = data.Pets[uuid]
			if pet then
				local v = Instance.new("StringValue")
				v.Name = uuid
				v.Value = pet.id
				v.Parent = folder
			end
		end
	end
	folder.Parent = root
end

function PetReplicationService:Start()
	Players.PlayerRemoving:Connect(function(player: Player)
		local f = root:FindFirstChild(tostring(player.UserId))
		if f then
			f:Destroy()
		end
	end)
end

return PetReplicationService
```

Call `PetReplicationService.refresh(player)` after load and after any equip/unequip.

### Step 2 — Client follow controller (cheap, no physics)

Each client draws every player's pets in a small arc behind the owner and smooths them with a lerp. No Humanoids, no pathfinding for normal following — just a ground raycast so pets sit on the floor.

Not run — check before use.

```lua
--!strict
-- client/Controllers/PetFollowController.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Models = ReplicatedStorage:WaitForChild("PetModels") :: Folder
local Equipped = ReplicatedStorage:WaitForChild("EquippedPets") :: Folder

type Drawn = { model: Model, ownerId: number, slot: number, busy: boolean }
local drawn: { [string]: Drawn } = {} -- uuid -> drawn pet

local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude

local function sync()
	local alive: { [string]: boolean } = {}
	for _, ownerFolder in Equipped:GetChildren() do
		local ownerId = tonumber(ownerFolder.Name) or 0
		for slot, value in ownerFolder:GetChildren() do
			if value:IsA("StringValue") then
				alive[value.Name] = true
				if not drawn[value.Name] then
					local template = Models:FindFirstChild(value.Value)
					if template and template:IsA("Model") then
						local m = template:Clone()
						m.Parent = workspace
						drawn[value.Name] = { model = m, ownerId = ownerId, slot = slot, busy = false }
					end
				end
			end
		end
	end
	for uuid, d in drawn do
		if not alive[uuid] then
			d.model:Destroy()
			drawn[uuid] = nil
		end
	end
end

Equipped.DescendantAdded:Connect(sync)
Equipped.DescendantRemoving:Connect(function()
	task.defer(sync)
end)
sync()

RunService.RenderStepped:Connect(function(dt: number)
	local alpha = 1 - math.exp(-10 * dt) -- frame-rate independent smoothing
	for _, d in drawn do
		if d.busy then
			continue -- Step 4 animates fetches
		end
		local owner = Players:GetPlayerByUserId(d.ownerId)
		local character = owner and owner.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		if root and root:IsA("BasePart") then
			local angle = math.rad(-40 + (d.slot - 1) * 40)
			local offset = CFrame.Angles(0, angle, 0) * Vector3.new(0, 0, 6)
			local goal = root.CFrame * CFrame.new(offset)
			rayParams.FilterDescendantsInstances = { character, d.model }
			local hit = workspace:Raycast(goal.Position + Vector3.new(0, 5, 0), Vector3.new(0, -20, 0), rayParams)
			local y = if hit then hit.Position.Y + 1 else goal.Position.Y
			local target = CFrame.lookAt(Vector3.new(goal.X, y, goal.Z), Vector3.new(root.Position.X, y, root.Position.Z))
			d.model:PivotTo(d.model:GetPivot():Lerp(target, alpha))
		end
	end
end)

return {}
```

### Step 3 — Server: validated fetch request with a real path

The client sends `FetchCoins(petUuid, pileName)`. The server checks the pet is the player's and equipped, the pile exists and is close enough, the pet isn't already busy, and the player is within range. It computes the path on the server with small-agent parameters and costs that avoid water and the hatch machine.

Not run — check before use.

```lua
--!strict
-- server/Services/PetFetchService.luau
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local Economy = require(Shared.Economy)
local PlayerData = require(script.Parent.PlayerDataService)

local PET_SPEED = 20        -- studs/s, must match the client animation
local MAX_FETCH_RANGE = 120 -- studs from the player
local MAX_PATH_LENGTH = 300

local piles = workspace:WaitForChild("CoinPiles") :: Folder
local busy: { [string]: boolean } = {} -- pet uuid -> on a job
local claimed: { [Instance]: boolean } = {}

local AGENT = {
	AgentRadius = 1,
	AgentHeight = 3,
	AgentCanJump = false,
	WaypointSpacing = 6,
	SupportPartialPath = false,
	Costs = { Water = math.huge, NoPets = math.huge, Mud = 4 },
}

local function pathLength(waypoints: { PathWaypoint }): number
	local total = 0
	for i = 2, #waypoints do
		total += (waypoints[i].Position - waypoints[i - 1].Position).Magnitude
	end
	return total
end

local PetFetchService = {}

function PetFetchService:Start()
	local fetch = Remotes.event("FetchCoins")
	local fetchPath = Remotes.event("FetchPath") -- server -> all clients
	local limiter = RateLimit.new(1, 3)
	local checkUuid = Guard.string(64, "^[%w%-]+$")
	local checkPile = Guard.instance("BasePart", piles)

	fetch.OnServerEvent:Connect(function(player: Player, rawUuid: unknown, rawPile: unknown)
		if not limiter.allow(player) then
			return
		end
		local okU, uuid = checkUuid(rawUuid)
		local okP, pileInst = checkPile(rawPile)
		local data = PlayerData.get(player)
		if not okU or not okP or uuid == nil or pileInst == nil or not data then
			return
		end
		local petId = uuid :: string
		local pile = pileInst :: BasePart
		-- Ownership: must be one of THIS player's equipped pets
		if not data.Pets[petId] or not table.find(data.Equipped, petId) then
			return
		end
		if busy[petId] or claimed[pile] then
			return
		end
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		if not root or not root:IsA("BasePart") then
			return
		end
		if (pile.Position - root.Position).Magnitude > MAX_FETCH_RANGE then
			return
		end

		busy[petId] = true
		claimed[pile] = true
		local start = root.Position - Vector3.new(0, 2, 0)
		local path = PathfindingService:CreatePath(AGENT) -- one Path per request: no shared state between yields
		local ok = pcall(function()
			path:ComputeAsync(start, pile.Position)
		end)
		if not ok or path.Status ~= Enum.PathStatus.Success then
			busy[petId], claimed[pile] = nil, nil
			return
		end
		local waypoints = path:GetWaypoints()
		local length = pathLength(waypoints)
		if length > MAX_PATH_LENGTH then
			busy[petId], claimed[pile] = nil, nil
			return
		end
		local positions = table.create(#waypoints)
		for i, wp in waypoints do
			positions[i] = wp.Position
		end
		-- Every client animates the pet along the same path (there and back)
		fetchPath:FireAllClients(player.UserId, petId, positions, PET_SPEED)

		task.delay(length * 2 / PET_SPEED, function()
			busy[petId] = nil
			claimed[pile] = nil
			if player.Parent ~= Players then
				return
			end
			local current = PlayerData.get(player)
			if current and table.find(current.Equipped, petId) then
				-- Reward from server data only: 10 clicks' worth
				PlayerData.addCoins(player, Economy.clickValue(current) * 10)
			end
		end)
	end)
end

return PetFetchService
```

Notes: `ComputeAsync` yields inside the handler — that's fine because each event handler runs in its own thread. Each request gets its own `Path` object, because a shared one could be overwritten by a second request while the first is still yielding. In busy servers also queue requests (see Step 5).

### Step 4 — Client animates the fetch

On `FetchPath`, mark the drawn pet `busy`, tween it waypoint-to-waypoint at `PET_SPEED`, then back in reverse, then clear `busy`. The visual and the server timer agree because both use the same path length and speed. If the client drops frames, the reward still arrives on time; the pet just catches up.

### Step 5 — Keep the server healthy
- Queue fetch path computations: at most ~5 per second per server through a small job queue (`task.spawn` worker that pops requests and `task.wait(0.2)` between them).
- Mark no-go areas with a `PathfindingModifier` labelled `NoPets` inside the egg machine and the shop counter.
- Coin piles come from the server (`CoinPiles` folder), so clients can't invent targets; `Guard.instance("BasePart", piles)` rejects anything else.
- Add `FetchCoins` to the analytics funnel ([[Analytics, Live Ops and Events]]) to see if players actually use it.

### Step 6 — A wandering shop NPC (server-owned)
The egg merchant uses the NPC manager above with a "Patrol" state between tagged points and no Chase state. It's server-owned (`SetNetworkOwner(nil)`), uses a `Humanoid` so it can use `MoveTo`, and has `Costs = { NoPets = 1 }` so it can walk behind its own counter.

## Pitfalls
- **One `while true` script per NPC** → hundreds of threads, hard to profile. Use one manager.
- **`ComputeAsync` every frame** → server spikes. Repath on a timer or on `Blocked`.
- **Waiting on `MoveToFinished` forever** → it fires after 8 s timeout too; check `reached` and recompute.
- **Client-owned NPC physics** (auto ownership hands NPCs to nearby players) → exploiters fling them. `SetNetworkOwner(nil)`.
- **NPC hits via `Touched`** → spam damage. Use the attack cooldown pattern.
- **Respawn loops without caps** → NPC count grows after errors. Keep `MAX_NPCS`.
- **Pathing in huge open maps** → hits the ~20,000-node cap. Add `PathfindingLink`s or waypoint graphs for long routes.

## Checklist
- [ ] Server-owned NPC physics.
- [ ] One manager loop, ≤ 10 Hz brain.
- [ ] Path recompute throttled; fallback when no path.
- [ ] Leash/return so NPCs can't be kited across the map.
- [ ] NPC count cap; despawn bodies.
- [ ] Profiled with 20+ NPCs and 10 players on a live server (MicroProfiler).

## Quick reference

| API | Note |
|---|---|
| `PathfindingService:CreatePath(params)` | Reuse one `Path` per NPC |
| `Path:ComputeAsync(start, goal)` | Yields; wrap in `pcall` |
| `Path:GetWaypoints()` | `{ PathWaypoint }` with `Position`, `Action`, `Label` |
| `Path.Blocked` | Index of blocked waypoint |
| `Humanoid:MoveTo(pos, part?)` | 8 s timeout |
| `CollectionService:GetTagged(tag)` / `GetInstanceAddedSignal(tag)` | Spawners |
| `BasePart:SetNetworkOwner(nil)` | Server physics |
| `PathfindingModifier` (`Label`, `PassThrough`) | Child of a region part; label gets a cost |
| `PathfindingLink` (`Attachment0/1`, `Label`, `IsBidirectional`) | Custom-action waypoint pair |
| `AgentParameters.SupportPartialPath` | Return closest reachable path instead of failing |

## FAQ

**Q: How many NPCs can one server run?**
With Humanoids and the manager above, roughly 30–60 before the server heartbeat suffers; with `AnimationController` and data-driven movement, hundreds. It depends on pathing frequency and player count — profile with the MicroProfiler on a live server ([[Performance, Streaming and Mobile]]).

**Q: Should pets be server-simulated or client-rendered?**
Client-rendered for followers (cheap, smooth, nothing to exploit because they don't do anything). Anything that gives a reward — fetching, attacking, collecting — is decided and timed on the server (Worked example).

**Q: Can exploiters move or kill my NPCs?**
Only if a client owns their physics or the server trusts client hit claims. Set `SetNetworkOwner(nil)` on NPC roots and validate damage on the server ([[Combat, Hitboxes and Server Authority]]).

**Q: Why does `ComputeAsync` return `NoPath` when there clearly is a way?**
Usually the start or goal is inside geometry (`FailStartNotEmpty`/`FailFinishNotEmpty`), the agent is too big for a gap, the route needs a jump with `AgentCanJump = false`, or it is over 3,000 studs. Turn on `SupportPartialPath` while debugging to see how far it gets.

**Q: Can I use AI-generated NPC dialogue (LLMs) in a Roblox game?**
Only through Roblox-approved paths: any player-visible generated text must go through `TextService` filtering, and external HTTP calls need `HttpService` and must follow the Terms of Use. Check the current NPC Dynamic Behavior features first — they may cover it with built-in safety (**unverified**).

**Q: How often should an NPC re-path while chasing?**
Every 0.5–1 s, or when `Blocked` fires for a waypoint ahead of it. Between repaths, if the target is in line of sight and close, `MoveTo` it directly.

**Q: Do NPCs work with StreamingEnabled?**
Yes. Server-side NPCs always see the full world; clients see them only when streamed in. Set NPC models to `Atomic` streaming so clients never get half a rig.

**Q: Is it worth using Parallel Luau for NPCs?**
Only for heavy maths (flocking, influence maps, many raycasts). Instance changes must happen after `task.synchronize()`, so simple state machines gain little.

## Unverified / changes fast
- NPC Dynamic Behavior feature scope and API — **unverified**.
- `MoveTo` 8-second timeout is long-standing behaviour; not re-checked in 2026 docs.
- "A few dozen path computations per second" and the 30–60 Humanoid NPC guide are rules of thumb — **unverified**.
- `ControllerManager` feature set may have changed since its 2023 release — check the class reference.

## Real-world references
- [[Algorithms for Games - Movement, Space and AI]] — A*, steering, flocking and spatial hashing for crowds.
- [[Architecture Case Studies - Games and Roblox]] — how big Roblox games split server simulation and client rendering.
- [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] — engine-agnostic AI patterns.
- [[Cookbook - Luau and Roblox Recipes]] and [[Errors and Fixes - Roblox and Luau]] — raycast/overlap recipes, `FailStartNotEmpty` fixes.
- [[Reference Repos - Roblox and Luau]] — open-source NPC and pet systems to study.
- https://create.roblox.com/docs/characters/pathfinding — official pathfinding guide (modifiers, links, partial paths).
- https://create.roblox.com/docs/reference/engine/classes/PathfindingService — API reference.

## Sources
- https://create.roblox.com/docs/characters/pathfinding — agent params, modifiers, links, limits (checked 2026-11)
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — NPC Dynamic Behavior announcement
- https://create.roblox.com/docs/scripting/multithreading — Parallel Luau

## Related
- [[Combat, Hitboxes and Server Authority]] · [[Performance, Streaming and Mobile]]
- [[State Machines for Apps and Games]] · [[Game Programming Patterns]] · [[Game Maths Essentials]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]
- [[Roblox Development MOC]]
