---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, physics, vehicles, constraints, network-ownership]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Building cars, karts, boats and machines on Roblox with mechanical and mover constraints (HingeConstraint motors and servos, CylindricalConstraint suspension, SpringConstraint, AlignPosition/LinearVelocity), VehicleSeat input, mass tuning, network ownership and server-side checks against vehicle exploits, with a strict-Luau car controller and spawner."
use-when: ["building a drivable car, kart, boat or tank", "choosing between HingeConstraint motors, VehicleSeat and LinearVelocity", "fixing vehicles that flip, jitter, bounce or fly", "stopping exploiters teleporting or speed-hacking vehicles", "deciding who owns vehicle physics"]
stack: [roblox, luau]
level: advanced
---

# Vehicles and Physics Constraints

> [!summary] TL;DR
> - A solid car is **chassis + 4 wheels on `HingeConstraint` motors + `CylindricalConstraint` or `SpringConstraint` suspension + servo steering**, driven from a `VehicleSeat`'s `ThrottleFloat`/`SteerFloat`.
> - **Give the driver network ownership** (`SetNetworkOwner(driver)`), or driving feels laggy. Accept that the driver's client can then move the vehicle anywhere — so **check on the server**: speed cap, teleport distance, out-of-bounds, flipped/stuck.
> - Use **constraint movers** (`LinearVelocity`, `AngularVelocity`, `AlignPosition`, `AlignOrientation`, `VectorForce`). `BodyVelocity`, `BodyGyro`, `BodyPosition` are legacy.
> - Most "it flips/jitters" bugs are **mass and torque**: make wheels heavy-ish, chassis light-ish, set `MotorMaxTorque` and `MotorMaxAcceleration`, lower the centre of mass, and turn off `CanCollide` on decoration.
> - For competitive racing, the opt-in **Server Authority** model gives server-owned physics with client prediction ([[Combat, Hitboxes and Server Authority]]); test CPU cost first.

## Use this note when
- You are adding anything drivable or any moving machine (doors, elevators, cranes, turrets).
- Vehicles feel laggy, flip, wobble or launch into the sky.
- Exploiters fly cars across the map or use them to fling players.
- Read instead: [[Physics and Collision Basics]] for engine-agnostic physics; [[Client-Server Architecture and Remote Security]] for the trust model; [[Performance, Streaming and Mobile]] if many vehicles cost too much.

## Constraint families

Constraints connect two `Attachment`s (`Attachment0`, `Attachment1`). The attachments' **axes** matter: hinges spin around the attachment's **X axis** (primary axis), prismatic/cylindrical slide along it.

### Mechanical constraints

| Constraint | Degrees of freedom | Vehicle use | Key properties |
|---|---|---|---|
| `HingeConstraint` | 1 rotation | Wheels (Motor), steering knuckle (Servo), doors | `ActuatorType` None/Motor/Servo; `AngularVelocity`, `MotorMaxTorque`, `MotorMaxAcceleration`; `TargetAngle`, `AngularSpeed`, `ServoMaxTorque`; `LimitsEnabled`, `LowerAngle`, `UpperAngle` |
| `CylindricalConstraint` | 1 slide + 1 rotation | Suspension that also spins the wheel, or steering column with travel | `ActuatorType` (linear), `AngularActuatorType` (rotation), `LimitsEnabled`, `LowerLimit`, `UpperLimit`, `InclinationAngle`, `MotorMaxForce`, `AngularVelocity`, `MotorMaxTorque` |
| `PrismaticConstraint` | 1 slide | Suspension slider, lifts, pistons | `ActuatorType`, `Velocity`, `TargetPosition`, `ServoMaxForce`, `Speed`, limits |
| `SpringConstraint` | none (adds force) | Shock absorber alongside a prismatic/cylindrical | `Stiffness`, `Damping`, `FreeLength`, `LimitsEnabled`, `MinLength`, `MaxLength`, `MaxForce` |
| `BallSocketConstraint` | 3 rotations | Trailers, ragdolls, chains | `LimitsEnabled`, `UpperAngle`, `TwistLimitsEnabled` |
| `RopeConstraint` / `RodConstraint` | distance | Towing, cranes | `Length`, `WinchEnabled`, `WinchSpeed`, `WinchForce` (rope) |
| `WeldConstraint` / `RigidConstraint` | 0 | Joining body panels | `RigidConstraint` can break with `DestructionEnabled` + force/torque thresholds |
| `PlaneConstraint`, `UniversalConstraint`, `TorsionSpringConstraint` | various | 2D games, drive shafts, self-centring | — |

### Mover constraints (replace legacy BodyMovers)

| Constraint | Replaces | Use |
|---|---|---|
| `LinearVelocity` | `BodyVelocity` | Hover cars, boats, arcade karts — set a target velocity with `MaxForce` |
| `AngularVelocity` | `BodyAngularVelocity` | Turning boats and hover vehicles |
| `AlignPosition` | `BodyPosition` | Hover height, magnet to track, smooth follow; `Mode` OneAttachment/TwoAttachment, `Responsiveness`, `MaxForce`, `RigidityEnabled` |
| `AlignOrientation` | `BodyGyro` | Keep a vehicle upright, aim turrets; `MaxTorque`, `Responsiveness`, `PrimaryAxisOnly` |
| `VectorForce` | `BodyForce` | Thrust, downforce, wind; `RelativeTo` World/Attachment0 |
| `Torque` | `BodyThrust`-ish | Spin forces |

`LinearVelocity` has `VelocityConstraintMode` (Line, Plane, Vector) — use **Plane** for a hover car so gravity still works vertically while you control XZ speed.

### Physical vehicle vs arcade vehicle

| | Physical (wheels + hinges) | Arcade (movers on one body) |
|---|---|---|
| Feel | Real suspension, can roll over, bumps | Snappy, predictable, never flips if you `AlignOrientation` it |
| Cost | More parts and constraints per car | One assembly, cheapest |
| Network | Many parts must stay owned together | Easy to own and check |
| Best for | Driving sims, off-road, car meets | Kart racers, hover bikes, boats, mobile-first games |

## VehicleSeat

`VehicleSeat` reads the occupant's input (WASD, thumbstick, touch) for you.

| Property | Meaning |
|---|---|
| `Occupant` | The `Humanoid` sitting in it (read on server; changes replicate) |
| `ThrottleFloat`, `SteerFloat` | −1 … 1 analog input (use these) |
| `Throttle`, `Steer` | −1, 0, 1 integer versions |
| `MaxSpeed`, `Torque`, `TurnSpeed` | Built-in drive for the legacy "hinge surface" method — ignore when you script constraints |
| `HeadsUpDisplay` | Shows the default speedometer |
| `Disabled` | Stops people sitting |

When someone sits in a `VehicleSeat`, Roblox **automatically gives network ownership of the assembly to that player** (it is part of the seat's assembly). You can still set it explicitly to be sure.

## Network ownership

The physics of an unanchored assembly is simulated by **one machine**: the server or one client. That machine is the network owner and its result replicates to everyone.

| Call | Where | Effect |
|---|---|---|
| `part:SetNetworkOwner(player)` | Server | That client simulates the assembly |
| `part:SetNetworkOwner(nil)` | Server | Server simulates (laggy for the driver, but safe) |
| `part:SetNetworkOwnershipAuto()` | Server | Engine picks the nearest player |
| `part:GetNetworkOwner()` | Server | Who owns it now |
| `part:CanSetNetworkOwnership()` | Server | False for anchored parts or parts welded to anchored ones |

Rules: ownership is per **assembly** (call it on any part, usually `PrimaryPart`); anchored parts can't be owned; welding a part to a player's character makes the player own it.

**What a client-owned vehicle can do if exploited:** move it at any speed, teleport it, fling other players by ramming, pass through walls (it controls `CFrame` and velocity of its assembly). It **cannot** change `Anchored`, change another assembly's physics directly, or change server-side values.

### Ownership choices

| Approach | Driver feel | Security | Use when |
|---|---|---|---|
| Driver owns, server checks | Best | Medium (detect and punish/reset) | Most games |
| Server owns | Input delay = ping | High | Slow vehicles: trains on rails, boats in a sim, elevators |
| Server Authority mode (prediction + rollback) | Good | High | Competitive racing/combat; check limits and CPU |
| Anchored + scripted `CFrame` (tweened or `PivotTo` each frame on server) | Smooth for viewers, input delay for driver | High | Rails, trams, rides (see [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] for a train-centred game) |

## Mass, torque and stability

- `part.AssemblyMass` shows the whole vehicle mass. Use `CustomPhysicalProperties` (`Density`, `Friction`, `Elasticity`, `FrictionWeight`, `ElasticityWeight`) to tune.
- Set decoration parts `Massless = true` and `CanCollide = false`, `CanTouch = false`, `CanQuery = false`.
- Lower the centre of mass with a dense, small, non-colliding "ballast" part low in the chassis.
- Wheels: `Cylinder` parts or `MeshPart`s with `CollisionFidelity = Hull`; a friction of about 1–2 on wheels and low friction on the chassis.
- `MotorMaxTorque` too high = wheelies and flips; too low = can't climb. Start around `AssemblyMass * workspace.Gravity * wheelRadius` and tune.
- `MotorMaxAcceleration` caps how fast the motor reaches target speed; use it for smooth starts.
- Springs: `Stiffness` ≈ `(mass per wheel) * gravity / compression`; `Damping` around 5–10% of stiffness as a start. Too little damping = bouncing forever.
- `AlignOrientation` with `PrimaryAxisOnly = true` on the up axis and modest torque stops roll-overs without killing the physics feel.
- Physics runs at 240 Hz; very light parts joined to very heavy ones (ratio over ~100:1) jitter.

## Server checks for client-owned vehicles

Run on the server on `Heartbeat` (or every 0.25 s per vehicle):
1. **Speed:** `AssemblyLinearVelocity.Magnitude` over your top speed + margin → reset or slow (set ownership to server for 2 s and damp velocity).
2. **Teleport:** distance between two samples greater than `maxSpeed * dt * 1.5 + slack` → snap back to the last valid position.
3. **Bounds:** below the kill floor, above a height cap, or outside the map region → respawn.
4. **Flip/stuck:** up vector dot world up < 0.2 for 3 s → offer an auto-flip.
5. **Ramming/fling:** clamp `AssemblyAngularVelocity`; on characters hit at absurd speeds, ignore damage.
6. **Strikes:** count violations; kick or flag after repeated ones. Never ban on one sample (lag spikes produce false positives).

## Code

Not run — check before use.

```lua
--!strict
-- ServerScriptService/VehicleService.server.luau
-- Spawns cars, gives the driver ownership, drives hinges from VehicleSeat input,
-- and checks for speed/teleport exploits. Server-authoritative spawn and checks.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")

local CAR_TEMPLATE = ServerStorage:WaitForChild("Car") :: Model
local MAX_SPEED = 80          -- studs/s, gameplay top speed
local SPEED_SLACK = 1.35      -- allowance for downhill and lag
local WHEEL_SPEED = 40        -- rad/s at full throttle
local MAX_STEER = 30          -- degrees
local CHECK_INTERVAL = 0.25
local MAP_MIN_Y, MAP_MAX_Y = -50, 400
local SPAWN_COOLDOWN = 10

type Car = {
	model: Model,
	root: BasePart,
	seat: VehicleSeat,
	drive: { HingeConstraint },
	steer: { HingeConstraint },
	owner: Player,
	lastPos: Vector3,
	lastCheck: number,
	strikes: number,
}

local cars: { [Player]: Car } = {}
local lastSpawn: { [Player]: number } = {}

local spawnRemote = Instance.new("RemoteEvent")
spawnRemote.Name = "SpawnCar"
spawnRemote.Parent = ReplicatedStorage

local function collect(model: Model, tag: string): { HingeConstraint }
	local out = {}
	for _, d in model:GetDescendants() do
		if d:IsA("HingeConstraint") and d:GetAttribute("Role") == tag then
			table.insert(out, d)
		end
	end
	return out
end

local function despawn(player: Player)
	local car = cars[player]
	if car then
		cars[player] = nil
		car.model:Destroy()
	end
end

local function resetCar(car: Car, toPos: Vector3)
	car.root:SetNetworkOwner(nil) -- take control for a moment
	car.root.AssemblyLinearVelocity = Vector3.zero
	car.root.AssemblyAngularVelocity = Vector3.zero
	car.model:PivotTo(CFrame.new(toPos + Vector3.new(0, 4, 0)))
	task.delay(2, function()
		if cars[car.owner] == car and car.seat.Occupant then
			car.root:SetNetworkOwner(car.owner)
		end
	end)
end

local function onOccupantChanged(car: Car)
	local humanoid = car.seat.Occupant
	if not humanoid then
		car.root:SetNetworkOwner(nil)
		return
	end
	local rider = Players:GetPlayerFromCharacter(humanoid.Parent)
	if rider ~= car.owner then
		-- Only the owner may drive; eject others.
		humanoid.Sit = false
		humanoid.Jump = true
		return
	end
	car.root:SetNetworkOwner(rider)
end

spawnRemote.OnServerEvent:Connect(function(player: Player)
	local now = os.clock()
	if now - (lastSpawn[player] or 0) < SPAWN_COOLDOWN then return end
	lastSpawn[player] = now
	local character = player.Character
	local hrp = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not hrp then return end

	despawn(player)
	local model = CAR_TEMPLATE:Clone()
	local root = model.PrimaryPart
	local seat = model:FindFirstChildWhichIsA("VehicleSeat", true)
	if not root or not seat then model:Destroy() return end
	model:PivotTo(hrp.CFrame * CFrame.new(0, 2, -12))
	model.Parent = workspace

	local car: Car = {
		model = model, root = root, seat = seat,
		drive = collect(model, "Drive"), steer = collect(model, "Steer"),
		owner = player, lastPos = root.Position, lastCheck = now, strikes = 0,
	}
	cars[player] = car
	seat:GetPropertyChangedSignal("Occupant"):Connect(function() onOccupantChanged(car) end)
end)

-- Drive: the owner's client simulates physics, but motor targets are set by the server
-- from replicated seat input, so a client can't set wheel speed beyond WHEEL_SPEED.
RunService.Heartbeat:Connect(function()
	local now = os.clock()
	for player, car in cars do
		if not car.model.Parent then cars[player] = nil continue end
		local throttle = math.clamp(car.seat.ThrottleFloat, -1, 1)
		local steer = math.clamp(car.seat.SteerFloat, -1, 1)
		for _, hinge in car.drive do
			hinge.AngularVelocity = throttle * WHEEL_SPEED
		end
		for _, hinge in car.steer do
			hinge.TargetAngle = steer * MAX_STEER
		end

		local dt = now - car.lastCheck
		if dt >= CHECK_INTERVAL then
			local pos = car.root.Position
			local moved = (pos - car.lastPos).Magnitude
			local speed = car.root.AssemblyLinearVelocity.Magnitude
			local allowed = MAX_SPEED * SPEED_SLACK * dt + 5
			if speed > MAX_SPEED * SPEED_SLACK or moved > allowed or pos.Y < MAP_MIN_Y or pos.Y > MAP_MAX_Y then
				car.strikes += 1
				resetCar(car, car.lastPos)
				if car.strikes >= 5 then
					warn(`[Vehicle] {player.UserId} repeated violations`)
					despawn(player) -- or log to your moderation system
				end
			else
				car.lastPos = pos
				car.strikes = math.max(0, car.strikes - 0.05)
			end
			car.lastCheck = now
		end
	end
end)

Players.PlayerRemoving:Connect(function(player)
	despawn(player)
	lastSpawn[player] = nil
end)
```

Car template setup (in Studio): `PrimaryPart` = chassis; four wheels attached with `HingeConstraint`s tagged attribute `Role = "Drive"` (`ActuatorType = Motor`, `MotorMaxTorque` tuned); front wheels mounted on steering knuckles with `HingeConstraint`s tagged `Role = "Steer"` (`ActuatorType = Servo`, `ServoMaxTorque` high, `AngularSpeed` ~ 5); `SpringConstraint` + `PrismaticConstraint` (or one `CylindricalConstraint`) per corner for suspension; a `VehicleSeat` welded to the chassis.

## Decision guide

| If… | Then |
|---|---|
| Mobile-first kart or hover game | Arcade: one body, `LinearVelocity` (Plane) + `AngularVelocity` + `AlignOrientation` |
| Realistic off-road or car meet | Physical: hinges, cylindrical suspension, springs |
| Train, tram or ride on a fixed track | Anchored, server-moved `PivotTo` along a path, or `AlignPosition` to track points |
| Boats | Arcade movers plus a buoyancy `VectorForce` per float point; terrain water gives buoyancy for low-density parts |
| Competitive racing with prizes | Driver ownership + strict checks, or Server Authority; record lap times on the server only |
| Many vehicles (> 30) in a server | Arcade bodies, despawn idle cars, stream out far ones, fewer constraints |

## Checklist
- [ ] Vehicles spawned only by the server, with a cooldown and one-per-player limit.
- [ ] Ownership given to the driver on sit, returned to server on exit.
- [ ] Only the owner (or allowed passengers) can take the driver seat.
- [ ] Speed, teleport, bounds and flip checks on the server; strikes, not instant bans.
- [ ] Decoration `Massless`, `CanCollide`/`CanTouch`/`CanQuery` off.
- [ ] Legacy BodyMovers replaced by constraint movers.
- [ ] Lap times, race wins and rewards computed on the server from checkpoints.
- [ ] Idle vehicles despawn; tested with 10+ cars on a mid-range phone.

## Deeper details (as of 2026-11)

### Mover constraint properties people miss
| Constraint | Property | Why it matters |
|---|---|---|
| `LinearVelocity` | `VelocityConstraintMode` = `Line` / `Plane` / `Vector` | `Plane` + `PlaneVelocity` (a `Vector2`) controls ground speed and leaves gravity alone |
| `LinearVelocity` | `RelativeTo` = `World` / `Attachment0` / `Attachment1` | `Attachment0` makes "forward" follow the vehicle — no per-frame maths |
| `LinearVelocity` | `ForceLimitsEnabled`, `ForceLimitMode` (`Magnitude` / `PerAxis`), `MaxForce`, `MaxAxesForce` | `PerAxis` lets you cap sideways force low (drift) and forward force high |
| `AlignPosition` | `MaxVelocity`, `Responsiveness` (5–200), `ApplyAtCenterOfMass`, `ReactionForceEnabled` | `ApplyAtCenterOfMass = true` stops hover cars tipping; `ReactionForceEnabled` pushes the other part back |
| `AlignOrientation` | `AlignType` (`AllAxes`, `PrimaryAxisParallel`, `PrimaryAxisPerpendicular`, `PrimaryAxisLookAt`), `MaxAngularVelocity`, `CFrame`, `LookAtPosition` | `PrimaryAxisParallel` on the up axis = "stay upright, free yaw" |
| `AngularVelocity` | `RelativeTo`, `MaxTorque`, `ReactionTorqueEnabled` | Yaw a hover vehicle around its own up axis |
| `VectorForce` | `ApplyAtCenterOfMass`, `RelativeTo` | Downforce/buoyancy; off-centre forces add torque |
| Any constraint | `Enabled`, `Visible` | Disable instead of destroying when a mount is dismissed and pooled |

One-attachment mode: `AlignPosition`, `AlignOrientation` and `LinearVelocity` work with only `Attachment0` set (`Mode = OneAttachment` for the Align movers), so you don't need an invisible anchored target part.

### Engine physics settings
- `Workspace.PhysicsSteppingMethod`: `Default`, `Fixed` (always 240 Hz) or `Adaptive` (engine may step some assemblies at 60/120 Hz to save CPU). Fast vehicles and stiff springs behave best on `Fixed`; huge servers with many idle props benefit from `Adaptive`.
- `BasePart.EnableFluidForces` plus `Workspace.AirDensity` and `Workspace.GlobalWind` give aerodynamic drag and lift from the part shape (released 2024). Off by default; turn it **off** on vehicle decoration or the drag makes cars veer.
- `BasePart:ApplyImpulse(v)` / `ApplyAngularImpulse(v)` only take effect on the machine that owns the assembly. Calling them on the server for a client-owned car does nothing visible — use them on the owner, or take ownership first.
- Sleeping: assemblies at rest go to sleep and stop simulating. A sleeping car wakes when something touches it or a constraint target changes; setting `AngularVelocity` on a motor wakes it.
- `Workspace.Gravity` default is 196.2 studs/s². Lower gravity (e.g. 120) makes karts floaty and forgiving; change it per experience, not per vehicle (use `VectorForce` for per-vehicle gravity).

### Network ownership edge cases
- `SetNetworkOwner` **errors** on anchored parts and on parts welded to anchored parts. Check `CanSetNetworkOwnership()` first — it returns `(boolean, string?)` with the reason.
- Ownership changes take a moment to replicate. During handover the vehicle can stutter once; that's normal.
- Two players touching the same unowned assembly: with automatic ownership the nearest player usually wins, and ownership can flip back and forth (jitter). Set it explicitly for anything players fight over.
- A character's own assembly is always owned by that player. Anything **welded** to the character (a held box, a mount welded instead of seated) joins that assembly and becomes client-controlled.
- `Seat`/`VehicleSeat` create a `SeatWeld` joining the character to the vehicle. That means the vehicle and character become one assembly and the rider owns it — exactly why server checks matter.

## Worked example

Add a **pet mount** to the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: players buy a "Cloud Pup" mount with coins, summon it from a menu, ride it around the island (arcade movers, so it never flips on phones), and the server checks speed and teleport distance. The pattern also works for a pet-delivery cart.

### Step 1 — Config and saved data

Add a public mount table to `shared/Config.luau` and a `Mounts` set to the saved data (bump `Version`, `Reconcile()` fills the new field for old profiles).

Not run — check before use.

```lua
--!strict
-- shared/Config.luau (additions)
export type MountDef = {
	id: string,
	name: string,
	price: number,     -- coins
	maxSpeed: number,  -- studs/s
	turnRate: number,  -- rad/s at full steer
	hoverHeight: number,
}

Config.Mounts = {
	CloudPup = { id = "CloudPup", name = "Cloud Pup", price = 25_000, maxSpeed = 48, turnRate = 2.2, hoverHeight = 3 },
	RocketCart = { id = "RocketCart", name = "Rocket Cart", price = 250_000, maxSpeed = 70, turnRate = 1.6, hoverHeight = 2 },
} :: { [string]: MountDef }

Config.MountSummonCooldown = 8 -- seconds
Config.MountSpeedSlack = 1.3

-- shared/Types.luau: add to Data
--   Mounts: { [string]: boolean },
-- server TEMPLATE: Mounts = {}, Version = 2
```

### Step 2 — Buying a mount

Same pattern as upgrades: the client sends an id, the server checks it, the price comes from server config, coins are spent through `PlayerDataService` only.

Not run — check before use.

```lua
--!strict
-- server/Services/MountShopService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local MountShopService = {}

function MountShopService:Start()
	local buy = Remotes.event("BuyMount")
	local limiter = RateLimit.new(2, 4)
	local checkMount = Guard.oneOf(Config.Mounts)

	buy.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, id = checkMount(rawId)
		local data = PlayerData.get(player)
		if not ok or id == nil or not data then
			return
		end
		local mountId = id :: string
		local mounts = (data :: any).Mounts :: { [string]: boolean }
		if mounts[mountId] then
			return -- already owned
		end
		if PlayerData.spendCoins(player, Config.Mounts[mountId].price) then
			mounts[mountId] = true
			PlayerData.changed(player, "Mounts")
		end
	end)
end

return MountShopService
```

### Step 3 — Summoning: server builds the arcade body

The mount template is a single `Model` in `ServerStorage.Mounts` with a `PrimaryPart` ("Body"), a `VehicleSeat` welded to it, and decoration set `Massless`. The server adds movers so the template stays simple.

Not run — check before use.

```lua
--!strict
-- server/Services/MountService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local ServerStorage = game:GetService("ServerStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

type Mount = {
	def: Config.MountDef,
	model: Model,
	body: BasePart,
	seat: VehicleSeat,
	velocity: LinearVelocity,
	yaw: AngularVelocity,
	owner: Player,
	lastPos: Vector3,
	lastCheck: number,
	strikes: number,
	idleSince: number,
}

local active: { [Player]: Mount } = {}
local lastSummon: { [Player]: number } = {}

local function addMovers(body: BasePart, def: Config.MountDef): (LinearVelocity, AngularVelocity)
	local att = Instance.new("Attachment")
	att.Name = "MoverAttachment"
	att.Parent = body

	local lv = Instance.new("LinearVelocity")
	lv.Attachment0 = att
	lv.RelativeTo = Enum.ActuatorRelativeTo.Attachment0
	lv.VelocityConstraintMode = Enum.VelocityConstraintMode.Plane
	lv.PrimaryTangentAxis = Vector3.new(1, 0, 0)
	lv.SecondaryTangentAxis = Vector3.new(0, 0, 1)
	lv.PlaneVelocity = Vector2.zero
	lv.MaxForce = body.AssemblyMass * workspace.Gravity * 4
	lv.Parent = body

	local av = Instance.new("AngularVelocity")
	av.Attachment0 = att
	av.RelativeTo = Enum.ActuatorRelativeTo.Attachment0
	av.MaxTorque = body.AssemblyMass * 400
	av.AngularVelocity = Vector3.zero
	av.Parent = body

	local upright = Instance.new("AlignOrientation")
	upright.Mode = Enum.OrientationAlignmentMode.OneAttachment
	upright.Attachment0 = att
	upright.AlignType = Enum.AlignType.PrimaryAxisParallel
	upright.PrimaryAxis = Vector3.yAxis
	upright.Responsiveness = 30
	upright.MaxTorque = body.AssemblyMass * 2000
	upright.Parent = body

	local hover = Instance.new("VectorForce")
	hover.Attachment0 = att
	hover.RelativeTo = Enum.ActuatorRelativeTo.World
	hover.ApplyAtCenterOfMass = true
	hover.Force = Vector3.new(0, body.AssemblyMass * workspace.Gravity * 0.98, 0) -- near-weightless, still falls slowly
	hover.Parent = body

	return lv, av
end

local function despawn(player: Player)
	local m = active[player]
	if m then
		active[player] = nil
		m.model:Destroy()
	end
end

local function onOccupant(m: Mount)
	local hum = m.seat.Occupant
	if not hum then
		m.body:SetNetworkOwner(nil)
		m.idleSince = os.clock()
		return
	end
	if Players:GetPlayerFromCharacter(hum.Parent) ~= m.owner then
		hum.Sit = false -- only the owner rides
		return
	end
	local ok = m.body:CanSetNetworkOwnership()
	if ok then
		m.body:SetNetworkOwner(m.owner) -- smooth riding for the owner
	end
end

local MountService = {}

function MountService:Start()
	local summon = Remotes.event("SummonMount")
	local dismiss = Remotes.event("DismissMount")
	local limiter = RateLimit.new(1, 2)
	local checkMount = Guard.oneOf(Config.Mounts)

	summon.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local now = os.clock()
		if now - (lastSummon[player] or 0) < Config.MountSummonCooldown then
			return
		end
		local ok, id = checkMount(rawId)
		local data = PlayerData.get(player)
		if not ok or id == nil or not data then
			return
		end
		local mountId = id :: string
		if not ((data :: any).Mounts :: { [string]: boolean })[mountId] then
			return -- not owned
		end
		local template = ServerStorage.Mounts:FindFirstChild(mountId)
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		if not template or not template:IsA("Model") or not root or not root:IsA("BasePart") then
			return
		end
		lastSummon[player] = now
		despawn(player)

		local model = template:Clone()
		local body = model.PrimaryPart
		local seat = model:FindFirstChildWhichIsA("VehicleSeat", true)
		if not body or not seat then
			model:Destroy()
			return
		end
		local def = Config.Mounts[mountId]
		model:PivotTo(root.CFrame * CFrame.new(0, def.hoverHeight, -6))
		model.Parent = workspace
		local lv, av = addMovers(body, def)
		local m: Mount = {
			def = def, model = model, body = body, seat = seat, velocity = lv, yaw = av,
			owner = player, lastPos = body.Position, lastCheck = now, strikes = 0, idleSince = now,
		}
		active[player] = m
		seat:GetPropertyChangedSignal("Occupant"):Connect(function()
			onOccupant(m)
		end)
	end)

	dismiss.OnServerEvent:Connect(function(player: Player)
		if limiter.allow(player) then
			despawn(player)
		end
	end)

	RunService.Heartbeat:Connect(function()
		local now = os.clock()
		for player, m in active do
			if not m.model.Parent then
				active[player] = nil
				continue
			end
			-- Step 4: drive from replicated seat input, numbers from server config
			local throttle = math.clamp(m.seat.ThrottleFloat, -1, 1)
			local steer = math.clamp(m.seat.SteerFloat, -1, 1)
			m.velocity.PlaneVelocity = Vector2.new(0, -throttle * m.def.maxSpeed) -- -Z is forward
			m.yaw.AngularVelocity = Vector3.new(0, -steer * m.def.turnRate, 0)

			-- Step 5: server checks every 0.25 s
			local dt = now - m.lastCheck
			if dt >= 0.25 then
				local pos = m.body.Position
				local speed = m.body.AssemblyLinearVelocity.Magnitude
				local moved = ((pos - m.lastPos) * Vector3.new(1, 0, 1)).Magnitude
				local cap = m.def.maxSpeed * Config.MountSpeedSlack
				if speed > cap or moved > cap * dt + 4 or pos.Y < -40 then
					m.strikes += 1
					m.body:SetNetworkOwner(nil)
					m.body.AssemblyLinearVelocity = Vector3.zero
					m.model:PivotTo(CFrame.new(m.lastPos + Vector3.new(0, 3, 0)))
					task.delay(1.5, function()
						if active[player] == m and m.seat.Occupant then
							m.body:SetNetworkOwner(player)
						end
					end)
					if m.strikes >= 5 then
						warn(`[Mount] {player.UserId} repeated movement violations`)
						despawn(player)
					end
				else
					m.lastPos = pos
					m.strikes = math.max(0, m.strikes - 0.05)
				end
				m.lastCheck = now
			end
			-- Step 6: idle cleanup after 60 s without a rider
			if not m.seat.Occupant and now - m.idleSince > 60 then
				despawn(player)
			end
		end
	end)

	Players.PlayerRemoving:Connect(function(player: Player)
		despawn(player)
		lastSummon[player] = nil
	end)
end

return MountService
```

### Step 4 — Driving
Handled in the Heartbeat loop above: the server reads `ThrottleFloat`/`SteerFloat` (replicated from the rider's seat input) and sets `PlaneVelocity` and yaw from **server** config. The rider's client simulates the physics, so it feels instant, but the target speed is never a client number. A speed-boost game pass would change `def.maxSpeed` on the server only (store a per-mount multiplier on the `Mount` record).

### Step 5 — Movement checks
Also in the loop: speed over cap × slack, horizontal distance over what the cap allows, or falling below the map → strike, take ownership, snap back. Five strikes despawns and logs. Never ban from these numbers alone — lag spikes create false positives ([[Admin, Moderation and Reporting Tools]]).

### Step 6 — Coins collected while riding
If coins on the ground are picked up while mounted, award them on the server by checking the **server's** view of the character position (`HumanoidRootPart.Position` within ~8 studs of the coin) when the pickup is claimed, not from a client-sent position. Rate-limit the pickup remote the same way as `Click`.

### Step 7 — Test
Team Test with 2 players: try sitting in someone else's mount (should be thrown off), summon twice quickly (second ignored), and, from a temporary LocalScript in Studio, set `AssemblyLinearVelocity` very high on your own mount while riding (should snap back). Then test 10 mounts on a phone.

## Pitfalls
- **Attachment axes wrong.** Wheels spin sideways or steering rotates the wrong way. Show constraint details (Model tab → Constraints → Show details) and rotate the attachments.
- **Setting motor targets on the client.** Fine for feel, but a client can set infinite speed. Set targets on the server from seat input, or clamp on the server check.
- **Using `Touched` for race checkpoints with a client-owned car.** Touch events from client-owned parts can be faked. Check checkpoint order and distances on the server.
- **Anchoring a vehicle part to "freeze" it.** Anchored parts break ownership and constraints; damp velocities or set ownership to server instead.
- **Welding the vehicle to a player's character.** Ownership follows the character; unexpected fling bugs.
- **Huge `MaxForce` on movers.** Cars launch players or other cars; cap forces relative to mass.
- **Server-owned fast cars.** Input lag equals ping; players think the game is broken.
- **Calling `ApplyImpulse` on the server for a client-owned car.** Nothing happens because the owner simulates it. Take ownership first or apply it on the owner's client.
- **Fluid forces left on.** `EnableFluidForces` on a car body's fins or decoration adds drag and lift that make it pull to one side.
- **Mount models welded to the character instead of seated.** The rider gets full control of the mount with no seat input to read; use a `VehicleSeat` (or `Seat` + your own input remote with validation).

## FAQ

**Q: Should the driver or the server own a vehicle's physics?**
The driver, for anything fast — otherwise input lag equals ping. Then treat the vehicle's position as untrusted and run speed, teleport and bounds checks on the server ([[Client-Server Architecture and Remote Security]]).

**Q: Can an exploiter fling other players with a car they own?**
Yes, a client-owned assembly can be given huge velocity and rammed into others. Clamp `AssemblyAngularVelocity`/linear speed in server checks, and consider collision groups so mounts don't collide with other players' characters at all.

**Q: How many vehicles can a server handle?**
There's no fixed limit; it depends on parts and constraints per vehicle. Arcade bodies (one part + 3–4 movers) scale to dozens; physical cars with 4 hinges, 4 springs and 20+ parts get expensive above ~20–30 on phones. Despawn idle ones and test with the MicroProfiler ([[Performance, Streaming and Mobile]]).

**Q: Is selling a faster mount or car a "pay to win" policy problem?**
Not by itself — speed boosts and vehicles are common game passes. It becomes a problem in competitive modes with prizes; keep ranked races on equal stats and follow [[Monetisation Policy, Safety and Age Rules]].

**Q: Why does my car slowly drift or spin when nobody is driving?**
Motor targets left non-zero, uneven wheel friction, or an off-centre `VectorForce`. Zero motor `AngularVelocity` when `Occupant` is nil and set `ApplyAtCenterOfMass = true` on forces.

**Q: Hinges and springs, or LinearVelocity movers for a mobile game?**
Movers. They are cheaper, never flip with an upright `AlignOrientation`, and touch controls map cleanly to `ThrottleFloat`/`SteerFloat`. Use physical wheels only when bumps and roll-overs are the fun.

**Q: Can I record race times from the client's checkpoint touches?**
No. Track checkpoint order on the server using the server's view of the vehicle position, with minimum time per sector to catch teleports ([[Combat, Hitboxes and Server Authority]]).

**Q: Do BodyVelocity and BodyGyro still work?**
They still run in old games but are deprecated and missing from the insert menu; new work should use `LinearVelocity`, `AngularVelocity`, `AlignPosition` and `AlignOrientation`.

## Unverified / changes fast
- Server Authority mode limits for vehicles (constraint support, CPU per server) — read the Server Authority docs before committing.
- Exact physics step rate (240 Hz) and the safe mass-ratio figure are long-standing community guidance — **unverified** for 2026 engine changes.
- Whether `VehicleSeat` still auto-assigns ownership in Server Authority mode — **unverified**.
- `PhysicsSteppingMethod` adaptive rates (60/120/240 Hz) and fluid-force behaviour on fast vehicles — from knowledge, **unverified** for 2026.
- The "20–30 physical cars on phones" scaling figure is a rule of thumb, **unverified**.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — network ownership, streaming, and the Rocket League physics/prediction model.
- [[Algorithms for Games - Movement, Space and AI]] — steering, interpolation and spatial checks used by vehicle anti-cheat.
- [[Cookbook - Luau and Roblox Recipes]] and [[Errors and Fixes - Roblox and Luau]] — ownership errors ("Can only call SetNetworkOwner on unanchored parts"), mover recipes.
- [[Reference Repos - Roblox and Luau]] — open-source chassis and character controllers to study.
- https://create.roblox.com/docs/physics/constraints — constraint overview and properties.
- https://create.roblox.com/docs/physics/network-ownership — ownership rules.

## Sources
- https://create.roblox.com/docs/physics/mechanical-constraints — constraint list and properties (from knowledge; not fetched 2026-11-28)
- https://create.roblox.com/docs/physics/mover-constraints — LinearVelocity, AlignPosition etc. (not fetched 2026-11-28)
- https://create.roblox.com/docs/physics/network-ownership — ownership rules and API (not fetched 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/VehicleSeat — seat input properties (not fetched 2026-11-28)

## Related
- [[Combat, Hitboxes and Server Authority]]
- [[Client-Server Architecture and Remote Security]]
- [[Physics and Collision Basics]]
- [[Performance, Streaming and Mobile]]
- [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]
- [[Roblox Development MOC]]
