---
created: 2026-12-02
updated: 2026-12-02
tags: [roblox, luau, vfx, combat, abilities, networking]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Ready-to-use combat and ability VFX for Roblox with server authority: a buffer-packed, batched, distance-filtered VFX event protocol over UnreliableRemoteEvent, client prediction for the attacker, seeded randomness so every client sees the same effect, and strict-Luau recipes for hit sparks by tier, mesh slashes, anime impact frames, shockwaves, telegraphs synced with GetServerTimeNow, client-simulated projectiles, charge-ups with cancel, dash afterimages, damage numbers, hitstop and FOV punch."
use-when: ["adding hit effects, slashes, projectiles or ability VFX to a fighting, RPG, shooter or tower defense game", "making abilities feel premium without trusting the client", "syncing a telegraph or projectile visual with server timing", "effects lag the server or flood the network in big lobbies", "building a reusable VFX module an AI can extend with new recipes"]
stack: [roblox, luau]
level: advanced
verified: 2026-12-02
---

# Combat and Ability VFX Recipes in Roblox

> [!summary] TL;DR
> - **Server decides, clients draw.** The server validates the ability, computes the hit, then emits a compact VFX event (effect id, position, direction, scale, seed, server time). Clients render from a recipe table. Damage never comes from a VFX path.
> - **The attacker predicts.** The local client plays its own swing/cast effect immediately on input; the server sends the event to **everyone except the attacker** for predicted effects. Confirmed-only effects (the hit on the victim) go to everyone.
> - **Pack and batch.** ~31 bytes per event in a `buffer`, up to 30 per `UnreliableRemoteEvent` send (payloads over 1000 bytes are dropped), only to players within ~200 studs. Reliable `RemoteEvent` only for must-see moments (ultimate start, boss phase).
> - **Same randomness everywhere:** the server sends a `seed`; recipes use `Random.new(seed)` so spark directions and debris look identical on every screen (and in replays/clips).
> - **Time-sync telegraphs and projectiles** with `Workspace:GetServerTimeNow()`: the event carries the server time, clients fast-forward by the latency so a fireball is where the server thinks it is.

## Use this note when
- You have server-validated combat ([[Combat, Hitboxes and Server Authority]]) and now need it to look and feel premium.
- You want one VFX module that every ability uses, and that an AI can extend by adding a recipe function.
- Read instead: [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]] for how to author the templates; [[Animation and VFX in Roblox]] for the simple pooled VFX player, camera shake and hitstop code this note builds on; [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] for attack clips and server hit timing; [[VFX and Animation Performance in Roblox]] for budgets; [[Remotes and Networking Patterns]] for general remote security.

## Architecture

```
Client (attacker)                    Server                               Other clients
────────────────                     ──────                               ─────────────
input → play swing anim
      → VfxPlayer.playLocal("Slash")  (predicted)
      → AbilityRequest:FireServer(intent)
                                     validate: rate, cooldown, state, range
                                     task.delay(hitTime) → hitbox → damage
                                     VfxService.emit("Slash", …, except = attacker)  ──▶  recipe "Slash"
                                     VfxService.emit("HitHeavy", …)  ────────────────────▶ recipe "HitHeavy" (incl. attacker)
attacker gets HitHeavy (confirmed) ◀────────────────────────────────────────────────
```

| Effect type | Who plays it | Sent to | Channel |
|---|---|---|---|
| Swing, cast start, muzzle flash (predicted) | Attacker immediately; others via server | All nearby **except** attacker | Unreliable |
| Hit confirm on target, damage numbers | Everyone after server hit | All nearby incl. attacker | Unreliable |
| Telegraph (enemy wind-up) | Everyone | All nearby | Unreliable (resend once) or attribute |
| Projectile visual | Everyone (client-simulated) | All nearby | Unreliable + server hit event |
| Ultimate start / boss phase / KO | Everyone | All in server | **Reliable** `RemoteEvent` |
| Persistent aura/charge | Everyone | Start + end events; or an attribute on the character | Attribute preferred (late joiners see it) |

Rules:
- The client never sends "play effect X at Y for everyone". It sends intent; the server decides what effect exists.
- Effects for late joiners/streaming: anything that lasts > 2 s is state (attributes), not an event.
- Effects never affect gameplay state (no damage, no collisions).

## Protocol: compact, batched events

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/VfxNet.luau
-- One event = 31 bytes: id u8, flags u8, pos f32x3, dir i16x3, scale u8, seed u16, serverTime f64.
local VfxNet = {}

VfxNet.EVENT_SIZE = 31
VfxNet.MAX_PER_PACKET = 30 -- 930 bytes < 1000-byte unreliable limit

-- Effect ids: append only; never reorder (old clients in the same server don't exist, but logs/replays may).
VfxNet.Ids = {
	HitLight = 1,
	HitHeavy = 2,
	Slash = 3,
	ImpactFrame = 4,
	Shockwave = 5,
	Telegraph = 6,
	Projectile = 7,
	ProjectileHit = 8,
	ChargeStart = 9,
	ChargeEnd = 10,
	DashTrail = 11,
	DamageNumber = 12,
	KO = 13,
} :: { [string]: number }
VfxNet.Names = {} :: { [number]: string }
for name, id in VfxNet.Ids do
	VfxNet.Names[id] = name
end

VfxNet.Flags = {
	Crit = 1,
	Enemy = 2,     -- hostile to the local player (danger colour)
	Cancel = 4,
	Big = 8,
}

export type Event = {
	id: number,
	flags: number,
	pos: Vector3,
	dir: Vector3,   -- unit vector (or zero)
	scale: number,  -- 0..12.75 in steps of 0.05
	seed: number,   -- 0..65535; also used as an instance key for charge start/end
	t: number,      -- Workspace:GetServerTimeNow() at the server
}

function VfxNet.write(buf: buffer, offset: number, e: Event)
	buffer.writeu8(buf, offset, e.id)
	buffer.writeu8(buf, offset + 1, e.flags)
	buffer.writef32(buf, offset + 2, e.pos.X)
	buffer.writef32(buf, offset + 6, e.pos.Y)
	buffer.writef32(buf, offset + 10, e.pos.Z)
	local d = if e.dir.Magnitude > 1e-4 then e.dir.Unit else Vector3.zero
	buffer.writei16(buf, offset + 14, math.round(d.X * 32767))
	buffer.writei16(buf, offset + 16, math.round(d.Y * 32767))
	buffer.writei16(buf, offset + 18, math.round(d.Z * 32767))
	buffer.writeu8(buf, offset + 20, math.clamp(math.round(e.scale / 0.05), 0, 255))
	buffer.writeu16(buf, offset + 21, e.seed % 65536)
	buffer.writef64(buf, offset + 23, e.t)
end

function VfxNet.read(buf: buffer, offset: number): Event
	return {
		id = buffer.readu8(buf, offset),
		flags = buffer.readu8(buf, offset + 1),
		pos = Vector3.new(buffer.readf32(buf, offset + 2), buffer.readf32(buf, offset + 6), buffer.readf32(buf, offset + 10)),
		dir = Vector3.new(buffer.readi16(buf, offset + 14), buffer.readi16(buf, offset + 16), buffer.readi16(buf, offset + 18)) / 32767,
		scale = buffer.readu8(buf, offset + 20) * 0.05,
		seed = buffer.readu16(buf, offset + 21),
		t = buffer.readf64(buf, offset + 23),
	}
end

function VfxNet.hasFlag(flags: number, flag: number): boolean
	return bit32.band(flags, flag) ~= 0
end

return VfxNet
```

## Server: VfxService

Not run — check before use.

```lua
--!strict
-- ServerScriptService/VfxService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local VfxNet = require(ReplicatedStorage.Shared.VfxNet)

local remotes = ReplicatedStorage:WaitForChild("Remotes")
local unreliable = remotes:WaitForChild("VfxBatch") :: UnreliableRemoteEvent
local reliable = remotes:WaitForChild("VfxReliable") :: RemoteEvent

export type EmitOptions = {
	flags: number?,
	dir: Vector3?,
	scale: number?,
	seed: number?,
	radius: number?,       -- default 200 studs
	except: Player?,       -- the predicting attacker
	only: Player?,         -- private effects (e.g. your own damage numbers)
	reliable: boolean?,    -- must-see moments
	t: number?,            -- override server time (telegraph impact time, projectile start)
}

local DEFAULT_RADIUS = 200
local queues: { [Player]: { VfxNet.Event } } = {}
local rng = Random.new()

local VfxService = {}

local function playerPos(p: Player): Vector3?
	local char = p.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	return root and root.Position
end

function VfxService.emit(name: string, pos: Vector3, opts: EmitOptions?): number
	local o: EmitOptions = opts or {}
	local id = VfxNet.Ids[name]
	assert(id, "VfxService: unknown effect " .. name)
	local seed = o.seed or rng:NextInteger(0, 65535)
	local event: VfxNet.Event = {
		id = id,
		flags = o.flags or 0,
		pos = pos,
		dir = o.dir or Vector3.zero,
		scale = o.scale or 1,
		seed = seed,
		t = o.t or Workspace:GetServerTimeNow(),
	}
	local radius = o.radius or DEFAULT_RADIUS
	local targets: { Player } = {}
	if o.only then
		targets = { o.only }
	else
		for _, p in Players:GetPlayers() do
			if p ~= o.except then
				local pp = playerPos(p)
				-- Players without a character (menus, respawning) still get reliable must-see events.
				if (pp and (pp - pos).Magnitude <= radius) or (o.reliable and not pp) then
					table.insert(targets, p)
				end
			end
		end
	end
	if o.reliable then
		local buf = buffer.create(VfxNet.EVENT_SIZE)
		VfxNet.write(buf, 0, event)
		for _, p in targets do
			reliable:FireClient(p, buf)
		end
	else
		for _, p in targets do
			local q = queues[p]
			if not q then
				q = {}
				queues[p] = q
			end
			if #q < VfxNet.MAX_PER_PACKET * 3 then -- hard cap per frame per player
				table.insert(q, event)
			end
		end
	end
	return seed
end

-- Flush once per frame: one or a few packets per player.
RunService.Heartbeat:Connect(function()
	for player, q in queues do
		if #q > 0 then
			local i = 1
			while i <= #q do
				local count = math.min(VfxNet.MAX_PER_PACKET, #q - i + 1)
				local buf = buffer.create(count * VfxNet.EVENT_SIZE)
				for k = 0, count - 1 do
					VfxNet.write(buf, k * VfxNet.EVENT_SIZE, q[i + k])
				end
				unreliable:FireClient(player, buf)
				i += count
			end
			table.clear(q)
		end
	end
end)

Players.PlayerRemoving:Connect(function(p)
	queues[p] = nil
end)

return VfxService
```

Usage inside your server combat code (after validation and the hit query):

```lua
-- Not run — check before use.
VfxService.emit("Slash", attackerRoot.Position, { dir = attackerRoot.CFrame.LookVector, except = attacker })
VfxService.emit(if heavy then "HitHeavy" else "HitLight", hitPos, { dir = hitDir, flags = if crit then VfxNet.Flags.Crit else 0 })
VfxService.emit("DamageNumber", hitPos + Vector3.new(0, 2, 0), { scale = math.min(damage / 20, 12), only = attacker })
```

`DamageNumber` packs the number into `scale` (×20 here) for compactness; send the exact value in a separate small remote if you need precision.

## Client: VfxPlayer and recipes

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/VfxPlayer.luau (require once from a LocalScript)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")
local GuiService = game:GetService("GuiService")

local VfxNet = require(script.Parent.VfxNet)

export type Context = {
	event: VfxNet.Event,
	cframe: CFrame,          -- at pos, facing dir
	rng: Random,             -- seeded: same on every client
	isLocal: boolean,        -- predicted by this client
	quality: number,         -- 0..1 (from the quality manager)
	reduceMotion: boolean,
	latency: number,         -- seconds since the server emitted it
}
export type Recipe = (ctx: Context) -> ()

local recipes: { [string]: Recipe } = {}
local MAX_DISTANCE = 220

local VfxPlayer = {}
VfxPlayer.quality = 1

function VfxPlayer.register(name: string, recipe: Recipe)
	recipes[name] = recipe
end

local function cframeFor(pos: Vector3, dir: Vector3): CFrame
	if dir.Magnitude < 1e-3 then
		return CFrame.new(pos)
	end
	local up = if math.abs(dir.Y) > 0.98 then Vector3.xAxis else Vector3.yAxis
	return CFrame.lookAt(pos, pos + dir, up)
end

local function run(event: VfxNet.Event, isLocal: boolean)
	local name = VfxNet.Names[event.id]
	local recipe = name and recipes[name]
	if not recipe then
		return
	end
	local camera = Workspace.CurrentCamera
	if camera and (camera.CFrame.Position - event.pos).Magnitude > MAX_DISTANCE then
		return
	end
	local ctx: Context = {
		event = event,
		cframe = cframeFor(event.pos, event.dir),
		rng = Random.new(event.seed),
		isLocal = isLocal,
		quality = VfxPlayer.quality,
		reduceMotion = GuiService.ReducedMotionEnabled,
		latency = math.max(0, Workspace:GetServerTimeNow() - event.t),
	}
	local ok, err = pcall(recipe, ctx)
	if not ok then
		warn("VFX recipe " .. tostring(name) .. " failed: " .. tostring(err))
	end
end

-- Prediction: the attacker plays immediately with a local seed.
function VfxPlayer.playLocal(name: string, pos: Vector3, dir: Vector3?, scale: number?, flags: number?, seed: number?)
	run({
		id = VfxNet.Ids[name],
		flags = flags or 0,
		pos = pos,
		dir = dir or Vector3.zero,
		scale = scale or 1,
		seed = seed or math.random(0, 65535),
		t = Workspace:GetServerTimeNow(),
	}, true)
end

local remotes = ReplicatedStorage:WaitForChild("Remotes")
local unreliable = remotes:WaitForChild("VfxBatch") :: UnreliableRemoteEvent
local reliable = remotes:WaitForChild("VfxReliable") :: RemoteEvent

local function onPacket(payload: unknown)
	if typeof(payload) ~= "buffer" then
		return
	end
	local buf = payload :: buffer
	local len = buffer.len(buf)
	if len % VfxNet.EVENT_SIZE ~= 0 or len > VfxNet.EVENT_SIZE * VfxNet.MAX_PER_PACKET then
		return
	end
	for offset = 0, len - VfxNet.EVENT_SIZE, VfxNet.EVENT_SIZE do
		run(VfxNet.read(buf, offset), false)
	end
end
unreliable.OnClientEvent:Connect(onPacket)
reliable.OnClientEvent:Connect(onPacket)

return VfxPlayer
```

The recipes below use three helpers you already have or can copy: `Pool` (take/give of template clones — the `VFX.luau` pool in [[Animation and VFX in Roblox]] works), `Juice` (`shake`, `hitstop` from the same note) and templates built with `VfxFactory` from [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]].

### Shared helpers for recipes

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/VfxKit.luau
local TweenService = game:GetService("TweenService")
local Workspace = game:GetService("Workspace")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local TEMPLATES = ReplicatedStorage:WaitForChild("VFX") :: Folder
local container = Workspace:FindFirstChild("ClientVFX") or Instance.new("Folder")
container.Name = "ClientVFX"
container.Parent = Workspace

local pools: { [string]: { Instance } } = {}

local VfxKit = {}

function VfxKit.take(name: string): Instance?
	local pool = pools[name]
	local inst = pool and table.remove(pool)
	if inst then
		return inst
	end
	local template = TEMPLATES:FindFirstChild(name)
	return template and template:Clone()
end

function VfxKit.give(name: string, inst: Instance, after: number)
	task.delay(after, function()
		inst.Parent = nil
		local pool = pools[name]
		if not pool then
			pool = {}
			pools[name] = pool
		end
		if #pool < 12 then
			table.insert(pool, inst)
		else
			inst:Destroy()
		end
	end)
end

-- Place a template part, emit all its emitters scaled by quality, return it.
function VfxKit.burst(name: string, cf: CFrame, quality: number, countScale: number?): BasePart?
	local inst = VfxKit.take(name)
	if not inst or not inst:IsA("BasePart") then
		return nil
	end
	inst.CFrame = cf
	inst.Parent = container
	local longest = 0
	for _, d in inst:GetDescendants() do
		if d:IsA("ParticleEmitter") then
			local base = (d:GetAttribute("EmitCount") :: number?) or 10
			local n = math.max(1, math.floor(base * quality * (countScale or 1)))
			d:Emit(n)
			longest = math.max(longest, d.Lifetime.Max)
		elseif d:IsA("PointLight") then
			d.Brightness = 6
			TweenService:Create(d, TweenInfo.new(0.15, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Brightness = 0 }):Play()
		elseif d:IsA("Sound") then
			d.PlaybackSpeed = 0.92 + math.random() * 0.16
			d:Play()
			longest = math.max(longest, d.TimeLength)
		end
	end
	VfxKit.give(name, inst, longest + 0.2)
	return inst
end

-- Tween a mesh template (ring, arc, dome) from start size to end size while fading out.
function VfxKit.meshPop(name: string, cf: CFrame, fromSize: Vector3, toSize: Vector3, duration: number, color: Color3?)
	local inst = VfxKit.take(name)
	if not inst or not inst:IsA("BasePart") then
		return
	end
	inst.CFrame = cf
	inst.Size = fromSize
	inst.Transparency = 0.05
	if color then
		inst.Color = color
	end
	inst.Parent = container
	local info = TweenInfo.new(duration, Enum.EasingStyle.Quint, Enum.EasingDirection.Out)
	TweenService:Create(inst, info, { Size = toSize, Transparency = 1 }):Play()
	VfxKit.give(name, inst, duration + 0.05)
end

VfxKit.container = container
return VfxKit
```

### Recipes

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/VfxRecipes.client.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")
local Workspace = game:GetService("Workspace")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local VfxPlayer = require(Shared.VfxPlayer)
local VfxNet = require(Shared.VfxNet)
local VfxKit = require(Shared.VfxKit)
local Juice = require(Shared.Juice) -- shake(amount), hitstop(tracks, duration) from the Animation and VFX note

local player = Players.LocalPlayer
local camera = Workspace.CurrentCamera
local DANGER = Color3.fromRGB(255, 70, 70)
local CRIT = Color3.fromRGB(255, 220, 80)

local function nearLocal(pos: Vector3, radius: number): boolean
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	return root ~= nil and (root.Position - pos).Magnitude < radius
end

-- 1) Hit sparks by tier --------------------------------------------------------
VfxPlayer.register("HitLight", function(ctx)
	VfxKit.burst("HitSpark", ctx.cframe, ctx.quality, 0.7)
	if nearLocal(ctx.event.pos, 12) then
		Juice.shake(0.12)
	end
end)

VfxPlayer.register("HitHeavy", function(ctx)
	local crit = VfxNet.hasFlag(ctx.event.flags, VfxNet.Flags.Crit)
	VfxKit.burst("HitSpark", ctx.cframe, ctx.quality, 1.4)
	VfxKit.meshPop("Ring", ctx.cframe * CFrame.Angles(math.rad(90), 0, 0), Vector3.new(1, 1, 0.2), Vector3.new(9, 9, 0.05), 0.3, if crit then CRIT else nil)
	if nearLocal(ctx.event.pos, 20) then
		Juice.shake(if crit then 0.45 else 0.3)
	end
end)

-- 2) Mesh slash arc ---------------------------------------------------------------
VfxPlayer.register("Slash", function(ctx)
	-- Random roll per swing, identical on all clients thanks to the seed.
	local roll = ctx.rng:NextNumber(-0.5, 0.5)
	local cf = ctx.cframe * CFrame.new(0, 0, -3) * CFrame.Angles(0, 0, roll)
	local arc = VfxKit.take("SlashArc") -- crescent MeshPart, Neon or textured
	if not arc or not arc:IsA("BasePart") then
		return
	end
	arc.CFrame = cf
	arc.Size = Vector3.new(5, 0.1, 3)
	arc.Transparency = 0
	arc.Parent = VfxKit.container
	local info = TweenInfo.new(0.16, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
	TweenService:Create(arc, info, { Size = Vector3.new(8, 0.1, 4.5), Transparency = 1, CFrame = cf * CFrame.new(0, 0, -1.5) }):Play()
	VfxKit.give("SlashArc", arc, 0.2)
end)

-- 3) Anime impact frame (2-4 frames of inverted contrast + silhouettes) ------------
local impactCC = Instance.new("ColorCorrectionEffect")
impactCC.Enabled = false
impactCC.Parent = camera
local impactHighlight = Instance.new("Highlight")
impactHighlight.Enabled = false
impactHighlight.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
impactHighlight.Parent = VfxKit.container
local lastImpact = 0

VfxPlayer.register("ImpactFrame", function(ctx)
	-- Photosensitivity: at most one impact frame per 0.4 s, never with reduced motion.
	if ctx.reduceMotion or os.clock() - lastImpact < 0.4 or not nearLocal(ctx.event.pos, 60) then
		return
	end
	lastImpact = os.clock()
	local target: Model? = nil
	local parts = Workspace:GetPartBoundsInRadius(ctx.event.pos, 3)
	for _, p in parts do
		local m = p:FindFirstAncestorWhichIsA("Model")
		if m and m:FindFirstChildOfClass("Humanoid") then
			target = m
			break
		end
	end
	impactCC.Enabled = true
	impactCC.Saturation = -1
	impactCC.Contrast = 1
	impactCC.Brightness = 0.2
	if target then
		impactHighlight.Adornee = target
		impactHighlight.FillColor = Color3.new(0, 0, 0)
		impactHighlight.FillTransparency = 0
		impactHighlight.OutlineColor = Color3.new(1, 1, 1)
		impactHighlight.Enabled = true
	end
	task.delay(0.05, function()
		impactHighlight.FillColor = Color3.new(1, 1, 1)
		impactCC.Brightness = -0.15
	end)
	task.delay(0.1, function()
		impactCC.Enabled = false
		impactHighlight.Enabled = false
		impactHighlight.Adornee = nil
	end)
end)

-- 4) Shockwave ring + dust ---------------------------------------------------------
VfxPlayer.register("Shockwave", function(ctx)
	local radius = 4 + ctx.event.scale * 4
	local ground = CFrame.new(ctx.event.pos) * CFrame.Angles(math.rad(90), 0, 0)
	VfxKit.meshPop("Ring", ground, Vector3.new(1, 1, 0.3), Vector3.new(radius * 2, radius * 2, 0.05), 0.35)
	VfxKit.burst("DustRing", CFrame.new(ctx.event.pos), ctx.quality)
	if nearLocal(ctx.event.pos, radius * 2) then
		Juice.shake(0.35)
	end
end)

-- 5) Telegraph: ground circle that fills exactly at the server's impact time --------
VfxPlayer.register("Telegraph", function(ctx)
	local impactAt = ctx.event.t -- server sends the impact time, not "now"
	local remaining = impactAt - Workspace:GetServerTimeNow()
	if remaining <= 0.05 then
		return
	end
	local radius = ctx.event.scale * 2
	local outline = VfxKit.take("TelegraphRing")
	local fill = VfxKit.take("TelegraphFill")
	if not (outline and fill and outline:IsA("BasePart") and fill:IsA("BasePart")) then
		return
	end
	local cf = CFrame.new(ctx.event.pos + Vector3.new(0, 0.05, 0))
	outline.CFrame, fill.CFrame = cf, cf
	outline.Size = Vector3.new(0.1, radius * 2, radius * 2)
	fill.Size = Vector3.new(0.1, 0.2, 0.2)
	outline.Color, fill.Color = DANGER, DANGER
	outline.Transparency, fill.Transparency = 0.2, 0.55
	outline.Parent, fill.Parent = VfxKit.container, VfxKit.container
	TweenService:Create(fill, TweenInfo.new(remaining, Enum.EasingStyle.Linear), { Size = Vector3.new(0.1, radius * 2, radius * 2) }):Play()
	VfxKit.give("TelegraphRing", outline, remaining)
	VfxKit.give("TelegraphFill", fill, remaining)
end)

-- 6) Projectile: client-simulated from server start time and seed --------------------
VfxPlayer.register("Projectile", function(ctx)
	local SPEED = 90 -- studs/s, must match the server's simulation
	local LIFE = 2.5
	local orb = VfxKit.take("Fireball") -- part with trail + emitters
	if not orb or not orb:IsA("BasePart") then
		return
	end
	local dir = ctx.event.dir
	local start = ctx.event.pos
	orb.Parent = VfxKit.container
	local trail = orb:FindFirstChildWhichIsA("Trail", true)
	if trail then
		trail:Clear()
	end
	local t0 = ctx.event.t
	local alive = true
	-- The server sends ProjectileHit with the same seed; we stop there.
	orb:SetAttribute("Seed", ctx.event.seed)
	task.spawn(function()
		while alive do
			local age = Workspace:GetServerTimeNow() - t0 -- includes latency: catch up to the server
			if age > LIFE or orb:GetAttribute("Dead") then
				break
			end
			orb.CFrame = CFrame.lookAt(start + dir * SPEED * age, start + dir * SPEED * (age + 0.1))
			task.wait()
		end
		alive = false
		orb:SetAttribute("Dead", nil)
		orb:SetAttribute("Seed", nil)
		VfxKit.give("Fireball", orb, 0.25) -- let the trail fade
	end)
end)

VfxPlayer.register("ProjectileHit", function(ctx)
	for _, orb in VfxKit.container:GetChildren() do
		if orb:GetAttribute("Seed") == ctx.event.seed then
			orb:SetAttribute("Dead", true)
		end
	end
	VfxKit.burst("FireExplosion", ctx.cframe, ctx.quality)
	VfxKit.meshPop("Dome", ctx.cframe, Vector3.one * 2, Vector3.one * 10, 0.3)
end)

-- 7) Charge-up with cancel ----------------------------------------------------------------
local charges: { [number]: BasePart } = {}
VfxPlayer.register("ChargeStart", function(ctx)
	local orb = VfxKit.take("ChargeOrb") -- emitters with Rate > 0 + ring mesh
	if not orb or not orb:IsA("BasePart") then
		return
	end
	orb.CFrame = ctx.cframe
	orb.Size = Vector3.one * 0.5
	orb.Parent = VfxKit.container
	for _, d in orb:GetDescendants() do
		if d:IsA("ParticleEmitter") then
			d.Enabled = true
		end
	end
	TweenService:Create(orb, TweenInfo.new(ctx.event.scale, Enum.EasingStyle.Sine, Enum.EasingDirection.In), { Size = Vector3.one * 3 }):Play()
	charges[ctx.event.seed] = orb
end)

VfxPlayer.register("ChargeEnd", function(ctx)
	local orb = charges[ctx.event.seed]
	charges[ctx.event.seed] = nil
	if not orb then
		return
	end
	for _, d in orb:GetDescendants() do
		if d:IsA("ParticleEmitter") then
			d.Enabled = false
		end
	end
	if VfxNet.hasFlag(ctx.event.flags, VfxNet.Flags.Cancel) then
		TweenService:Create(orb, TweenInfo.new(0.15), { Size = Vector3.one * 0.1, Transparency = 1 }):Play() -- fizzle
	else
		VfxKit.burst("HitSpark", orb.CFrame, ctx.quality, 2)
		orb.Transparency = 1
	end
	VfxKit.give("ChargeOrb", orb, 0.6)
end)

-- 8) Dash afterimages --------------------------------------------------------------------
VfxPlayer.register("DashTrail", function(ctx)
	if ctx.quality < 0.5 then
		return
	end
	local pos = ctx.event.pos
	local char: Model? = nil
	for _, p in Players:GetPlayers() do
		local c = p.Character
		local root = c and c:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root and (root.Position - pos).Magnitude < 6 then
			char = c
			break
		end
	end
	if not char then
		return
	end
	local found: Model = char
	for i = 0, 2 do
		task.delay(i * 0.05, function()
			if not found.Parent then
				return
			end
			for _, part in found:GetChildren() do
				if part:IsA("BasePart") and part.Name ~= "HumanoidRootPart" and part.Transparency < 1 then
					local ghost = Instance.new("Part")
					ghost.Size = part.Size
					ghost.CFrame = part.CFrame
					ghost.Anchored, ghost.CanCollide, ghost.CanQuery, ghost.CanTouch = true, false, false, false
					ghost.CastShadow = false
					ghost.Material = Enum.Material.Neon
					ghost.Color = Color3.fromRGB(140, 200, 255)
					ghost.Transparency = 0.55
					ghost.Parent = VfxKit.container
					TweenService:Create(ghost, TweenInfo.new(0.25), { Transparency = 1 }):Play()
					task.delay(0.3, ghost.Destroy, ghost)
				end
			end
		end)
	end
end)

-- 9) Damage numbers (pooled BillboardGuis, aggregated) ------------------------------------
local numberTemplate = ReplicatedStorage:WaitForChild("VFX"):WaitForChild("DamageNumber") :: BillboardGui -- TextLabel "Label" inside
local active: { BillboardGui } = {}
VfxPlayer.register("DamageNumber", function(ctx)
	local value = math.floor(ctx.event.scale * 20 + 0.5)
	local gui = numberTemplate:Clone()
	local label = gui:WaitForChild("Label") :: TextLabel
	local crit = VfxNet.hasFlag(ctx.event.flags, VfxNet.Flags.Crit)
	local anchor = Instance.new("Attachment")
	anchor.WorldPosition = ctx.event.pos + Vector3.new(ctx.rng:NextNumber(-1, 1), 0, ctx.rng:NextNumber(-1, 1))
	anchor.Parent = Workspace.Terrain
	gui.Adornee = anchor
	gui.AlwaysOnTop = true
	label.Text = tostring(value)
	label.TextColor3 = if crit then CRIT else Color3.new(1, 1, 1)
	local scale = Instance.new("UIScale")
	scale.Scale = if crit then 1.8 else 1.3
	scale.Parent = label
	gui.Parent = player:WaitForChild("PlayerGui")
	table.insert(active, gui)
	if #active > 12 then
		local old = table.remove(active, 1)
		if old then
			old:Destroy()
		end
	end
	TweenService:Create(scale, TweenInfo.new(0.18, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = if crit then 1.2 else 1 }):Play()
	TweenService:Create(anchor, TweenInfo.new(0.7, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { WorldPosition = anchor.WorldPosition + Vector3.new(0, 2.5, 0) }):Play()
	TweenService:Create(label, TweenInfo.new(0.3, Enum.EasingStyle.Quad, Enum.EasingDirection.In, 0, false, 0.45), { TextTransparency = 1 }):Play()
	task.delay(0.8, function()
		local i = table.find(active, gui)
		if i then
			table.remove(active, i)
		end
		gui:Destroy()
		anchor:Destroy()
	end)
end)

-- 10) KO burst (reliable) --------------------------------------------------------------
VfxPlayer.register("KO", function(ctx)
	VfxKit.burst("KOBurst", ctx.cframe, ctx.quality, 1.5)
	VfxKit.meshPop("Pillar", ctx.cframe, Vector3.new(2, 0.2, 2), Vector3.new(0.5, 30, 0.5), 0.5)
end)
```

## Hitstop, FOV punch and camera

Use the `Juice` module in [[Animation and VFX in Roblox]] for trauma shake and track-level hitstop. Two additions that make hits feel heavy:

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/CameraPunch.luau (client)
local TweenService = game:GetService("TweenService")
local Workspace = game:GetService("Workspace")
local GuiService = game:GetService("GuiService")

local CameraPunch = {}
local baseFov = 70
local busy = false

-- Quick FOV squeeze for heavy hits / ultimates: 70 → 64 in 0.04 s → back in 0.25 s.
function CameraPunch.fov(amount: number)
	if GuiService.ReducedMotionEnabled or busy then
		return
	end
	local camera = Workspace.CurrentCamera
	if not camera then
		return
	end
	busy = true
	baseFov = camera.FieldOfView
	local inTween = TweenService:Create(camera, TweenInfo.new(0.04, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { FieldOfView = baseFov - amount })
	inTween:Play()
	inTween.Completed:Wait()
	local outTween = TweenService:Create(camera, TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { FieldOfView = baseFov })
	outTween:Play()
	outTween.Completed:Wait()
	busy = false
end

return CameraPunch
```

| Moment | Hitstop | Shake (trauma) | FOV punch | Impact frame |
|---|---|---|---|---|
| Light hit (attacker) | 0–30 ms | 0.1 | — | — |
| Heavy hit | 60–90 ms | 0.3 | 3–4° | — |
| Crit / finisher | 90–120 ms | 0.45 | 5–6° | optional |
| Ultimate landing | 120–200 ms | 0.6 | 6–8° | yes (rate-limited) |
| Getting hit (victim) | 0 (don't freeze the victim's input) | 0.2 | — | — |

Hitstop on the **attacker's** tracks only (and optionally the victim's visual tracks on the attacker's screen). Never stop server simulation.

## Telegraph and projectile timing with server time

- **Telegraph:** the server picks `impactAt = GetServerTimeNow() + windup` and emits `Telegraph` with `t = impactAt`. Each client fills the circle over `impactAt - now`, so a player with 200 ms ping sees a slightly shorter fill that still completes at the true impact moment. The server applies damage at `impactAt`.
- **Projectiles:** the server simulates the projectile (raycast steps each `Heartbeat`) and emits `Projectile` with `t = startTime`. Clients position the visual at `start + dir × speed × (now − t)` — they catch up instead of lagging behind. On hit, the server emits `ProjectileHit` with the same seed.
- **Gravity/arc projectiles:** send the launch velocity in `dir × scale` and integrate `p = p0 + v t + ½ g t²` on both sides with the same constants.
- For the attacker, play the projectile locally immediately (predicted) and skip the server's `Projectile` for their own shot (`except = attacker`); still accept `ProjectileHit`.

## Readability and fairness

| Rule | Why |
|---|---|
| Enemy danger effects use one colour family (red/orange) everywhere | Players learn "red = move" |
| Telegraph ≥ 0.5 s for avoidable attacks in PvE; ≥ 0.3 s visible wind-up in PvP | Fair reaction window |
| Your own effects at full strength; other players' at 50–70 % emit count and no post effects | Clarity in crowds |
| No full-screen flashes for other players' abilities | Accessibility, readability |
| Impact frames ≤ 1 per 0.4 s and off with reduced motion | Photosensitivity (≤ 3 flashes/s) |
| Effects never hide hit-boxes larger than they are | Visual honesty: if it looks like it hit, it should have |

## What great looks like
- [ ] Own swing/cast VFX appear on the same frame as input; confirmed hits within one round trip.
- [ ] Every client sees the same spark directions and debris (seeded), so clips look identical from any angle.
- [ ] Telegraphs finish filling exactly when damage happens, for 30 ms and 250 ms ping players.
- [ ] Projectiles are where the server thinks they are (no "it hit me before it reached me").
- [ ] Heavy hits have flash + mesh + sparks + sound + hitstop + shake; light hits are much smaller.
- [ ] 30 players fighting: VFX traffic stays under a few KB/s per player; no packet over 1000 bytes.
- [ ] Reduced motion removes impact frames, FOV punch and shake; effects still communicate.
- [ ] Adding a new ability's effect = add one id + one recipe function + one template.

## Worked example 1: battlegrounds "Thunder Clap" ultimate

1. **Input (client):** play `Ult_ThunderClap` clip; `VfxPlayer.playLocal("ChargeStart", rootPos, look, 0.8, 0, localSeed)`; fire `AbilityRequest("ThunderClap")`.
2. **Server:** validate cooldown and stun state; emit `ChargeStart` with `scale = 0.8` (charge seconds) to others and `reliable = true` (ultimate start is must-see); set `Casting` attribute.
3. **At 0.8 s:** if the caster was stunned → `ChargeEnd` with `Cancel` flag. Otherwise `ChargeEnd`, then `Telegraph` ring (radius 14, impact in 0.25 s), then at impact: hitbox query, damage, `Shockwave` (scale 2.5), `ImpactFrame` at the centre, `HitHeavy` per victim with `Crit` on the first, `DamageNumber` to the caster only.
4. **Clients:** lightning beams from the caster to each victim for 0.2 s (a `Lightning` recipe using 3 beams with seeded `CurveSize`); caster gets FOV punch 6° and 150 ms hitstop.
5. **Check:** two players at 50 and 250 ms ping record clips — the telegraph completes at the same moment as the hit flinch on both.

## Worked example 2: tower defense projectile towers at scale

1. **Server:** towers fire at 2–5 shots/s; 40 towers × 3 shots = 120 shots/s. The server simulates hits; it emits `Projectile` for slow visible shots (cannons) only. For instant hitscan towers it emits nothing for the shot and only `HitLight` on the enemy.
2. **Batching:** per-frame events per player stay ≤ 30 (one packet). Towers far from a player's camera never send to that player (radius 200).
3. **Clients:** muzzle flashes for towers within 80 studs; beyond that only hits. Quality tier 0.5 on phones halves emit counts ([[VFX and Animation Performance in Roblox]]).
4. **Boss wave:** boss slam uses `Telegraph` + `Shockwave`; boss death uses reliable `KO`.
5. **Measure:** network stats show < 5 KB/s VFX traffic per player at 120 shots/s.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Creating particles on the server for hits | Replicates instances, no pooling, server cost | Server emits an event; clients render |
| Client sends "show this VFX to everyone" | Exploiters spam effects | Server decides effects from validated intent |
| Firing one remote per effect per player | Packet spam | Batch per frame in a buffer |
| Sending effect names as strings and CFrames as tables | Bloats past the 1000-byte unreliable limit | u8 ids, packed floats and normals |
| `math.random` in recipes | Different on every client | `Random.new(seed)` from the event |
| Projectile visual started from "now" on each client | Lags the server by ping | Fast-forward with `GetServerTimeNow() - t` |
| Damage applied when the client's effect touches | Client-authoritative hits | Server hitbox at server time |
| Attacker waits for the server to see their own swing | Feels laggy | Predict locally; `except = attacker` |
| Full-screen flashes for everyone on every hit | Unreadable, photosensitivity risk | Local-only, rate-limited, reduced-motion aware |
| Persistent auras sent as one-off events | Late joiners don't see them | Attributes for state |

## FAQ

**Q: Unreliable or reliable remotes for VFX?**
Unreliable for almost everything — a dropped spark is fine. Reliable for ultimates, phase changes and KO moments everyone must see.

**Q: How do I stop players spamming effects?**
They can't: effects come from the server after validation. Rate-limit the ability request itself ([[Remotes and Networking Patterns]]).

**Q: Should victims see hitstop?**
Not on their own input — freezing the victim's controls feels unfair. A short flinch animation and a red edge flash are enough.

**Q: What about Server Authority mode?**
The same pattern works: simulation and hits on the server ([[Combat, Hitboxes and Server Authority]]), VFX still client-side from events. Predicted local effects play in the client's prediction step.

**Q: How do I make effects feel consistent between PC and phone?**
Keep the dominant shape (mesh rings/arcs) the same and scale only secondary particle counts with quality.

**Q: Where do sounds go?**
In the same templates (pitch-randomised in `VfxKit.burst`), or a parallel audio recipe ([[Audio and Sound Design on Roblox]]).

## Pitfalls
- **Changing id numbers** → old recipes play the wrong effect. Append only.
- **Unbounded per-frame queues** → a bug floods the client. Cap per player per frame (done above).
- **Recipes that yield** (`WaitForChild` mid-hit) → late effects. Resolve templates at load time.
- **Afterimages cloning accessories and particles** → huge spikes. Clone only body parts, cap ghosts.
- **Telegraph sent with "now" instead of impact time** → ring fills too late on high ping.
- **Same seed for every event** → all effects identical. Server picks a new seed per emit.

## Unverified / changes fast
- `UnreliableRemoteEvent` 1000-byte payload drop is recorded in [[Roblox Development MOC]] (confirmed 2026-11-28); whether buffer overhead counts exactly as `buffer.len` is **unverified** — stay under ~900 bytes.
- Remote bandwidth limits per player per second: not documented as a hard number; measure in the network stats.
- `GuiService.ReducedMotionEnabled` is read-only and hidden in the class list (2026-12-02); change events may require polling or `GetPropertyChangedSignal` (**unverified**).

## Real-world references
- Fighting games on Roblox popularised anime-style impact frames (black/white inversion for 2–4 frames) and heavy hitstop on finishers.
- Fortnite, Valorant and Overwatch dev talks describe the same split: predicted local cosmetic effects, server-confirmed hit markers.
- Tower defense games on Roblox commonly skip shot visuals for distant towers and show only hits — the LOD rule above.

## Sources
- https://create.roblox.com/docs/reference/engine/classes/Workspace — `GetServerTimeNow` (used for time sync; checked via [[Cutscenes and Camera Scripting in Roblox]] 2026-12-01).
- https://create.roblox.com/docs/effects/highlighting — Highlight cost and 255 cap (checked 2026-12-02).
- https://create.roblox.com/docs/effects/particle-emitters — emitter caps (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/GuiService — `ReducedMotionEnabled` (checked 2026-12-02).
- https://luau.org/library — `buffer` read/write functions (standard library; checked from memory of the library reference — **verify** names if the build fails).

## Related
- [[Combat, Hitboxes and Server Authority]]
- [[Animation and VFX in Roblox]]
- [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]]
- [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]]
- [[Procedural Animation and IK in Roblox]]
- [[VFX and Animation Performance in Roblox]]
- [[Remotes and Networking Patterns]]
- [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]
- [[Game Feel and Juice]]
- [[Roblox Development MOC]]
