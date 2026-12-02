---
created: 2026-12-02
updated: 2026-12-02
tags: [roblox, luau, performance, vfx, animation, mobile]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Keeping VFX and animation fast on Roblox phones: where the cost goes (Lua, animation evaluation, particle simulation, fill rate and overdraw, draw calls, texture memory, instance churn, network), engine caps, per-tier budgets, a strict-Luau QualityManager that adapts to graphics level and measured frame time, an EffectBudget with priorities and culling, animation and procedural LOD, pooling, streaming-safe effects, Parallel Luau and native code for maths, and a repeatable VFX stress-test harness."
use-when: ["effects or animations drop FPS on phones or in crowded servers", "setting particle, beam, light, highlight and animated-character budgets per device", "adding automatic quality scaling for VFX", "profiling VFX and animation with the MicroProfiler and Developer Console", "making effects survive StreamingEnabled and big servers"]
stack: [roblox, luau]
level: advanced
verified: 2026-12-02
---

# VFX and Animation Performance in Roblox

> [!summary] TL;DR
> - The usual killers are **fill rate/overdraw** (big transparent particles, full-screen effects), **too many live particles** (high `Rate` × long `Lifetime`), **instance churn** (creating/destroying effect parts every hit), **per-frame Lua** (procedural animation for everyone, unpooled tweens) and **network spam** (one remote per effect).
> - Engine caps to design around (docs 2026-12-02): emitter `Rate` ≤ **400/s (100 on mobile)**; `Lifetime` ≤ **20 s**; flipbooks **auto-disabled under low memory**; **255** visible Highlights, first one up to **~1 ms GPU on mobile**; particles, beams and trails **scale with the player's graphics quality**.
> - Make quality **adaptive**: a `QualityManager` combines `SavedQualityLevel`, device type and measured frame time (with hysteresis) into one `quality` 0–1 that every VFX recipe and animation LOD reads.
> - Put every effect through an **EffectBudget**: priority (own > threats > others > ambient), distance and on-screen culling, a cap on concurrent effects and estimated live particles.
> - **Measure, don't guess**: `debug.profilebegin` labels around VFX and procedural code, a repeatable stress scene, and the Developer Console memory and network tabs — on a real low-end phone.

## Use this note when
- Your effects or animations look great on PC and stutter on phones, or a 30-player fight tanks FPS.
- You want effect budgets and automatic scaling before content grows.
- Read instead: [[Performance, Streaming and Mobile]] for the full profiling toolkit, general budgets, streaming and Parallel Luau basics; [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]] for authoring cheaper effects; [[Combat and Ability VFX Recipes in Roblox]] for the batched network protocol; [[Animation and VFX in Roblox]] for the basic NPC animation LOD loop.

## Where the cost goes

| Cost | Caused by | Shows up as | Fix |
|---|---|---|---|
| **Fill rate / overdraw** (GPU) | Large particles, many overlapping transparent layers, full-screen post effects, big Highlights on mobile | Render-bound frames; worse when the camera is inside the effect | Smaller particles, fewer layers, meshes for big shapes, shorter lifetimes, no full-screen effects for others' abilities |
| **Particle simulation** | Live particle count = Σ `Rate × Lifetime` + bursts | CPU and GPU both | `Emit` bursts, short lifetimes, quality-scaled counts |
| **Draw calls** | Many unique materials/textures/emitters; unique meshes that can't instance | Render-bound | Shared texture set, reuse meshes, merge static decorations |
| **Texture memory** | Unique flipbooks, 1024² textures for small effects | Memory warnings, crashes on low-end; flipbooks disabled | 256–512 px, Custom flipbook packing, shared atlases |
| **Instance churn** | `Clone`/`Destroy` per hit, new `Highlight` per hit, new `Animation` objects | Spikes, GC pauses, geometry rebuilds | Pools, toggle `Enabled`, reuse Highlights |
| **Animation evaluation** | Many animated rigs × tracks × joints | `Animation` CPU category in Creator Hub | LOD: stop/slow far tracks, fewer bones, freeze off-screen |
| **Per-frame Lua** | Procedural IK/legs/springs/tweens for everyone, `PreRender` loops per object | Script time per frame | One loop per system, LOD, round-robin, `--!native` |
| **Lighting writes** | Changing `Lighting`/`Atmosphere` every frame | Small but constant | 5–20 Hz updates ([[Weather, Day-Night and Environment Effects in Roblox]]) |
| **Network** | One remote per effect per player, server-created particles | Replicator time, ping | Batched buffer events to nearby players |

## Engine facts that shape budgets

| Fact | Value | Source (checked 2026-12-02) |
|---|---|---|
| Max `Rate` per emitter | 400/s; 100/s on mobile | Particle emitters guide |
| Max `Lifetime` | 20 s (higher is capped) | Particle emitters guide |
| `FlipbookFramerate` | ≤ 30 fps | Particle emitters guide |
| Flipbooks under memory pressure | Clients disable them automatically | Particle emitters guide |
| Graphics quality | Changes particle/beam/trail quality; test at lowest and highest Editor Quality Level | Particles, Beams, Trails guides |
| Highlights | 255 at once; first ~1 ms GPU on mobile, extra ones cheap; mobile cost grows with screen area; add/remove can rebuild geometry | Highlighting guide |
| Avatar Joint Upgrade | "Little to no" performance effect for the base upgrade | AJU announcement |
| Minimum draw distance | Rising to 500 studs on low-end (late 2026 roadmap) | RDC 2026 post |
| Creator Hub performance | CPU time by category incl. **Animation** (added July 2026) | Recorded in [[Performance, Streaming and Mobile]] |

## Budgets per tier (starting points)

Practical targets from shipped Roblox games, not official limits. Tune with your own measurements.

| Item | Low (old phones) | Mid (recent phones, consoles) | High (PC) |
|---|---|---|---|
| Live particles in view (busy moment) | ≤ 300 | ≤ 800 | ≤ 2,000 |
| Always-on emitters active | ≤ 10 | ≤ 25 | ≤ 50 |
| Particles per hit burst | 6–12 | 12–20 | 20–35 |
| Concurrent mesh effects (rings, arcs) | ≤ 8 | ≤ 16 | ≤ 32 |
| Beams visible | ≤ 10, Segments ≤ 6 | ≤ 25, ≤ 10 | ≤ 60, ≤ 20 |
| Trails active | ≤ 6 | ≤ 15 | ≤ 30 |
| Effect PointLights at once | ≤ 2 | ≤ 4 | ≤ 8 (all shadowless) |
| Highlights visible | ≤ 3 | ≤ 10 | ≤ 30 |
| Post effects tweening | 0 for others' effects; 1 for own ultimates | 1–2 | 2–3 |
| Fully animated characters (all tracks) | ≤ 15 | ≤ 30 | ≤ 60 |
| Characters with procedural IK/look-at | ≤ 4 | ≤ 10 | ≤ 20 |
| UI tweens concurrently | ≤ 20 | ≤ 40 | ≤ 80 |
| VFX traffic per player | ≤ 2 KB/s | ≤ 4 KB/s | ≤ 6 KB/s |
| Unique VFX textures loaded | ≤ 20 (512 px) | ≤ 40 | ≤ 80 |

## Measuring VFX and animation cost

1. **Label your code:** wrap each system's per-frame work in `debug.profilebegin("VFX.Recipes")` … `debug.profileend()`, `"Anim.FootPlant"`, `"Anim.LookAt"`, `"UI.Tweens"`. Constant strings only.
2. **Build a stress scene** (harness below): spawn the worst realistic case (20 heavy hits/s, 30 characters, storm on) and record frame time for 20 s.
3. **MicroProfiler** during the stress: is the frame CPU-bound (script/animation labels wide) or render-bound (render labels wide, scripts short)? Render-bound + effects on screen = fill rate/overdraw; fix sizes and layers, not Lua.
4. **Developer Console → Memory:** watch `GraphicsTexture` (VFX textures), `Animation` (tracks), `InstanceCount` (churn), `LuaHeap` (leaks) before/after 10 minutes of fighting.
5. **Network tab:** VFX remote KB/s per player.
6. **Quality sweep:** run at the lowest and highest graphics settings; effects must still read at the lowest.
7. **Creator Hub → Performance** after release: Animation CPU category, crash rate and FPS by device.

### Code: VFX stress harness (client, Studio or a test place)

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/VfxStress.client.luau — enable only in a test place (attribute on the script).
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

if not script:GetAttribute("Enabled") then
	return
end

local VfxPlayer = require(ReplicatedStorage.Shared.VfxPlayer)
local player = Players.LocalPlayer
local EFFECTS = { "HitLight", "HitHeavy", "Slash", "Shockwave" }
local PER_SECOND = 20
local DURATION = 20

local frames: { number } = {}
local conn = RunService.PreRender:Connect(function(dt)
	table.insert(frames, dt * 1000)
end)

local start = os.clock()
while os.clock() - start < DURATION do
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if root then
		for _ = 1, PER_SECOND // 10 do
			local name = EFFECTS[math.random(1, #EFFECTS)]
			local pos = root.Position + Vector3.new(math.random(-20, 20), 2, math.random(-20, 20))
			VfxPlayer.playLocal(name, pos, Vector3.new(math.random() - 0.5, 0, math.random() - 0.5), 1)
		end
	end
	task.wait(0.1)
end
conn:Disconnect()

table.sort(frames)
local function pct(p: number): number
	return frames[math.max(1, math.floor(#frames * p))]
end
local sum = 0
for _, f in frames do
	sum += f
end
print(("[VfxStress] frames=%d avg=%.2fms p50=%.2f p95=%.2f p99=%.2f quality=%.2f"):format(
	#frames, sum / #frames, pct(0.5), pct(0.95), pct(0.99), VfxPlayer.quality))
```

Record p95 and p99 per build in a table; a change that adds > 2 ms at p95 on the low-end device needs a reason.

## Code: QualityManager (adaptive)

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/QualityManager.luau (client)
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

export type Tier = "Low" | "Mid" | "High"

local QualityManager = {}
QualityManager.tier = "Mid" :: Tier
QualityManager.quality = 0.7         -- 0..1 multiplier for emit counts etc.
QualityManager.userEffects = 1       -- in-game "Effects" setting 0..1
QualityManager.changed = Instance.new("BindableEvent")

local TIER_QUALITY: { [Tier]: number } = { Low = 0.4, Mid = 0.7, High = 1 }
local TIER_ORDER: { Tier } = { "Low", "Mid", "High" }

local gameSettings = UserSettings():GetService("UserGameSettings")

local function savedLevel(): number?
	local s = gameSettings.SavedQualityLevel
	if s == Enum.SavedQualitySetting.Automatic then
		return nil -- the engine picks; rely on measured frame time
	end
	return s.Value -- QualityLevel1..10 -> 1..10
end

local function deviceBaseline(): Tier
	local touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
	local level = savedLevel()
	if level then
		return if level <= 3 then "Low" elseif level <= 7 then "Mid" else "High"
	end
	return if touch then "Low" else "Mid"
end

local function setTier(t: Tier)
	if t == QualityManager.tier then
		return
	end
	QualityManager.tier = t
	QualityManager.quality = TIER_QUALITY[t] * QualityManager.userEffects
	QualityManager.changed:Fire(t)
end

function QualityManager.setUserEffects(v: number)
	QualityManager.userEffects = math.clamp(v, 0, 1)
	QualityManager.quality = TIER_QUALITY[QualityManager.tier] * QualityManager.userEffects
	QualityManager.changed:Fire(QualityManager.tier)
end

-- Frame-time EMA with hysteresis: drop fast, climb slowly.
local ema = 16.7
local lowSince = 0
local highSince = 0
local ceiling: Tier = "High"

RunService.PreRender:Connect(function(dt)
	ema += (dt * 1000 - ema) * 0.05
end)

task.spawn(function()
	setTier(deviceBaseline())
	ceiling = if deviceBaseline() == "Low" then "Mid" else "High"
	while true do
		task.wait(1)
		local idx = table.find(TIER_ORDER, QualityManager.tier) or 2
		if ema > 30 then -- below ~33 FPS
			lowSince += 1
			highSince = 0
			if lowSince >= 3 and idx > 1 then
				setTier(TIER_ORDER[idx - 1])
				lowSince = 0
			end
		elseif ema < 18 then -- comfortably ~55+ FPS
			highSince += 1
			lowSince = 0
			local ceilIdx = table.find(TIER_ORDER, ceiling) or 3
			if highSince >= 20 and idx < ceilIdx then
				setTier(TIER_ORDER[idx + 1])
				highSince = 0
			end
		else
			lowSince, highSince = 0, 0
		end
	end
end)

-- Distance multiplier: far effects get fewer particles.
function QualityManager.distanceScale(pos: Vector3): number
	local camera = Workspace.CurrentCamera
	local d = (camera.CFrame.Position - pos).Magnitude
	if d < 40 then
		return 1
	elseif d < 120 then
		return 0.6
	end
	return 0.3
end

return QualityManager
```

Wire it: `QualityManager.changed.Event:Connect(function() VfxPlayer.quality = QualityManager.quality end)`; ambient systems (weather, zones) and animation LOD read `QualityManager.tier`.

Many phones cap at 30 FPS; with `ema` ~33 ms on such devices the manager would keep dropping. If the device is locked at 30, treat 30 as the target: check whether frame times cluster tightly at 33.3 ms (a cap) before dropping tiers (**unverified** how reliably caps can be detected; a simple approach is to require ema > 36 on touch devices).

## Code: EffectBudget (priorities and culling)

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/EffectBudget.luau (client) — ask before playing any effect.
local Workspace = game:GetService("Workspace")
local QualityManager = require(script.Parent.QualityManager)

export type Priority = "Own" | "Threat" | "Other" | "Ambient"

local PRIORITY_RANK: { [Priority]: number } = { Own = 4, Threat = 3, Other = 2, Ambient = 1 }
local MAX_ACTIVE = { Low = 12, Mid = 24, High = 48 }
local MAX_PARTICLES = { Low = 300, Mid = 800, High = 2000 }

type Entry = { rank: number, particles: number, expires: number }
local active: { Entry } = {}

local EffectBudget = {}

local function prune(now: number)
	for i = #active, 1, -1 do
		if active[i].expires <= now then
			table.remove(active, i)
		end
	end
end

local function onScreen(pos: Vector3, radius: number): boolean
	local camera = Workspace.CurrentCamera
	local p, visible = camera:WorldToViewportPoint(pos)
	if visible then
		return true
	end
	-- Allow effects just off-screen whose radius reaches in, and anything behind but very close.
	local size = camera.ViewportSize
	local margin = radius * 20
	return p.Z > 0 and p.X > -margin and p.Y > -margin and p.X < size.X + margin and p.Y < size.Y + margin
		or (camera.CFrame.Position - pos).Magnitude < radius + 8
end

-- Returns a particle scale (0 = skip). Call with the effect's estimated particles and duration.
function EffectBudget.request(priority: Priority, pos: Vector3, radius: number, particles: number, duration: number): number
	local now = os.clock()
	prune(now)
	local rank = PRIORITY_RANK[priority]
	if priority ~= "Own" and not onScreen(pos, radius) then
		return 0
	end
	local tier = QualityManager.tier
	local scale = QualityManager.quality * (if priority == "Own" then 1 else QualityManager.distanceScale(pos))
	if priority == "Other" then
		scale *= 0.7 -- others' effects quieter for clarity and cost
	end
	local live = 0
	for _, e in active do
		live += e.particles
	end
	local wanted = particles * scale
	if #active >= MAX_ACTIVE[tier] or live + wanted > MAX_PARTICLES[tier] then
		if rank <= PRIORITY_RANK.Other then
			return 0 -- drop low-priority effects when full
		end
		scale *= 0.5 -- squeeze important ones instead of dropping
		wanted *= 0.5
	end
	table.insert(active, { rank = rank, particles = wanted, expires = now + duration })
	return scale
end

return EffectBudget
```

In recipes: `local s = EffectBudget.request(if ctx.isLocal then "Own" else "Other", pos, 6, 30, 0.6)`; `if s == 0 then return end`; pass `s` as the count scale to `VfxKit.burst`. The **dominant shape** (mesh ring/arc) should still play when particles are squeezed — only secondary layers shrink.

## Pooling rules

| Do | Don't |
|---|---|
| Pool effect parts per template (8–16 each) | `Clone()` + `Destroy()` per hit |
| Park pooled parts with `Parent = nil` (or far away and disabled) | Leave them in Workspace with emitters enabled |
| Reset state on take (Transparency, Size, Color, Trail `Clear()`) | Assume a pooled item is clean |
| One shared Highlight per purpose, change `Adornee` | New Highlight per hit (geometry rebuilds) |
| Pool BillboardGuis for damage numbers (cap 12–20) | Unlimited billboards |
| Keep `Animation` instances and tracks cached per rig | Create `Animation` objects per play |

## Animation LOD

| Distance / state | Player characters | NPCs | Pets (client) |
|---|---|---|---|
| < 40 studs, on screen | All tracks + procedural (IK, look-at) | All tracks + procedural | Full |
| 40–120 studs | Tracks; procedural off except lean | Tracks only; no procedural | Walk/idle only |
| > 120 studs or off-screen | Engine handles; skip your procedural | Pause ambient tracks (`AdjustSpeed(0)`), keep gameplay-relevant ones | Freeze or hide |
| `Animator.EvaluationThrottled == true` | Skip procedural writes | Same | Same |

- The engine already throttles evaluation for some animators (`EvaluationThrottled`, read-only; `PreferLodEnabled` exists but its behaviour isn't documented on the class page — **unverified**).
- **Bones:** skinned meshes with many bones cost per bone per frame. Keep creature rigs lean (e.g. ≤ 30–50 bones for common enemies; hero bosses more) — figures are practical guidance, **unverified** as limits.
- **Crowds:** for 50+ background NPCs, use 2–3 shared clips with random start times and pause them beyond 120 studs; consider static poses for the far ring.
- **Animation Graphs** evaluate a graph per rig; keep graphs small for NPC crowds and drive parameters only on change.
- Procedural systems: one `PreSimulation` connection per system iterating a list, not one connection per character; round-robin raycasts ([[Procedural Animation and IK in Roblox]]).

## Streaming-safe effects

- Effect **templates** live in `ReplicatedStorage`, never in streamed Workspace areas.
- Effects spawned by clients go under a client folder (`Workspace.ClientVFX` or the camera) so they don't depend on streamed parts.
- Effects **attached to streamed models** (auras on NPCs) are set up by the client when the model streams in (CollectionService tag + `GetInstanceAddedSignal`) and torn down when it streams out ([[Performance, Streaming and Mobile]] has the tag-driven pattern).
- The server's VFX events should use positions, not instance references, so they work even when the target hasn't streamed in.

## Network rules (summary)

- Batch effect events per frame per player into a `buffer` (≈ 31 bytes/event, ≤ 30 per packet under the 1000-byte unreliable limit) — full code in [[Combat and Ability VFX Recipes in Roblox]].
- Distance-filter on the server (≈ 200 studs) and drop low-priority events when a player's per-frame queue is full.
- Persistent visuals are attributes (cheap, late-join safe), not repeated events.
- Never create effect instances on the server for cosmetic purposes.

## Parallel Luau and native code for animation maths

- **`--!native`** on maths-heavy modules (`Spring`, leg steppers, verlet chains) can help when code is typed and loop-heavy; measure before keeping it.
- **Parallel Luau:** compute targets in parallel (`task.desynchronize()` inside an `Actor`), then `task.synchronize()` to write instance properties. Most instance writes (CFrames, IK targets) must happen in serial; only properties the API reference tags "Write Parallel" may be written from parallel code (check each property's tags). Parallelism pays off only for many creatures (30+ legged NPCs) or heavy raycasting — see [[Performance, Streaming and Mobile]].

Not run — check before use.

```lua
--!strict
--!native
-- Inside an Actor: compute verlet chain points in parallel, apply in serial.
local RunService = game:GetService("RunService")

local actor = script:GetActor()
assert(actor, "place this script under an Actor")

type Chain = { points: { Vector3 }, prev: { Vector3 }, lengths: { number }, bones: { Bone }, anchor: BasePart }
local chains: { Chain } = {}

local GRAVITY = Vector3.new(0, -20, 0)
local DAMPING = 0.9

RunService.PreSimulation:ConnectParallel(function(dt: number)
	for _, c in chains do
		local pts, prev = c.points, c.prev
		pts[1] = c.anchor.Position -- read is safe in parallel
		for i = 2, #pts do
			local p = pts[i]
			local v = (p - prev[i]) * DAMPING
			prev[i] = p
			pts[i] = p + v + GRAVITY * dt * dt
		end
		for _ = 1, 2 do
			for i = 2, #pts do
				local a, b = pts[i - 1], pts[i]
				local d = b - a
				local len = d.Magnitude
				if len > 1e-4 then
					pts[i] = a + d / len * c.lengths[i - 1]
				end
			end
		end
	end
	task.synchronize()
	for _, c in chains do
		for i = 1, #c.bones do
			local a, b = c.points[i], c.points[i + 1]
			if b then
				c.bones[i].WorldCFrame = CFrame.lookAt(a, b) -- serial write
			end
		end
	end
end)
```

Writing `Bone.WorldCFrame` directly is shown for brevity; if your rig is also animated, write `Bone.Transform` instead so clips and procedural motion combine (**unverified** that `WorldCFrame` writes behave identically on all bone setups).

## Accessibility doubles as performance

Reduced motion (`GuiService.ReducedMotionEnabled`) and an in-game "Effects: Low/Medium/High" setting both remove shakes, flashes and post effects — the most expensive full-screen layers. Expose the setting in your menu; save it with player data so it follows them across devices.

## Quick reference: symptom → likely cause → fix

| Symptom | Likely cause | First fix |
|---|---|---|
| FPS drops only when the camera is inside an effect | Overdraw from large transparent particles | Smaller particles, fewer layers, `ZOffset` tweaks don't help — reduce size |
| Hitch on the first use of an ability | Texture/animation load on demand | `ContentProvider:PreloadAsync` the templates, textures and animations at load |
| Hitch on every hit | Clone/Destroy churn, new Highlight | Pool; reuse Highlights |
| Slow creep in memory over a session | Leaked tracks, connections, pooled items never capped | Destroy tracks on respawn; cap pools; disconnect marker handlers |
| Effects missing on some phones | Flipbooks disabled under memory pressure; mobile Rate cap | Smaller/shared flipbooks; design a fallback silhouette |
| Lag spikes when many players fight | Network bursts of VFX events | Batch, distance-filter, drop low-priority when the queue is full |
| CPU high with many NPCs standing still | Idle tracks and procedural code still running | Pause far tracks; skip procedural when off-screen or throttled |
| UI stutters when opening the shop | Many concurrent tweens, layout resizing, CanvasGroups | Stagger, `UIScale`, one CanvasGroup at a time |
| Storm weather tanks FPS | Rain rate and large splash particles | Tier the Rate, fewer splashes, smaller streaks |

## Ship checklist
- [ ] Every VFX template uses shared textures ≤ 512 px unless it's a hero flipbook.
- [ ] Every recipe asks `EffectBudget` and scales secondary layers by quality.
- [ ] Pools for all repeated effects; Highlights reused.
- [ ] Stress harness numbers recorded for this build on a low-end phone.
- [ ] Animation tracks cached per rig and destroyed on removal; far tracks paused.
- [ ] Procedural systems have distance LOD and `EvaluationThrottled` checks.
- [ ] VFX events batched, under 1000 bytes per packet, distance-filtered.
- [ ] Effects setting (Low/Medium/High) and reduced motion both honoured.

## What great looks like
- [ ] Stress scene p95 frame time ≤ 33 ms on the target low-end phone, ≤ 16.7 ms on mid devices.
- [ ] Quality adapts within ~3 s of sustained slowdown and recovers slowly; no oscillation.
- [ ] Own effects always play; others' and ambient effects drop first under load; dominant shapes survive.
- [ ] No instance growth after 10 minutes of combat (`InstanceCount` flat); `LuaHeap` stable.
- [ ] `GraphicsTexture` for VFX stays within the unique-texture budget.
- [ ] VFX network traffic within the tier budget in a full server.
- [ ] Animation CPU category on Creator Hub doesn't grow with player count beyond expectations; far NPCs paused.
- [ ] Every system has a `debug.profilebegin` label; the team can say which costs what.

## Worked example 1: 30-player battlegrounds server drops to 25 FPS on phones

1. **Measure:** stress harness + MicroProfiler on a low-end Android: render-bound during team fights; `GraphicsTexture` high; VFX traffic 9 KB/s.
2. **Findings:** every hit spawned a 1024² 8×8 flipbook explosion with 60 particles at `Rate` 200 for 0.2 s; each player's aura used 3 emitters at `Rate` 40; Highlights created per hit.
3. **Fixes:** flipbooks re-exported at 512² with a Custom 4×8 layout; hits use `Emit(12–20)` × quality; auras show only for the local player and players within 40 studs, at `Rate` 10; one pooled Highlight per victim toggled; VFX events batched and distance-filtered (200 studs).
4. **Budget:** `EffectBudget` caps at 12 effects/300 particles on Low; others' effects at 70 %.
5. **Result targets:** p95 ≤ 33 ms on low-end; traffic ≤ 2 KB/s; no instance growth. Record before/after numbers in the build log.

## Worked example 2: simulator with 1,000 orbs and 12 players' pets

1. **Orbs:** server-authoritative but client-rendered (see [[Performance, Streaming and Mobile]] worked example); each orb's sparkle emitter replaced by a shared bob tween on a Neon sphere + one ambient emitter per zone.
2. **Pets:** 12 players × 6 pets client-spawned; `AnimationSet` + LOD: full within 40 studs, idle-only to 120, frozen beyond; random idle start times.
3. **Pickups:** flash + 8 sparks for own pickups; others' pickups show nothing beyond 30 studs.
4. **UI:** coin flights capped at 15 coins per pickup and merged when pickups stack within 0.2 s ([[UI Animation and Juice in Roblox]]).
5. **Check:** `InstanceCount` flat after 15 minutes of farming; Animation CPU low; phones hold 30+ FPS in the busiest zone.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| `Rate = 1000` for "more particles" | Capped (400/100 mobile) and wasteful | Bursts, bigger shapes, flipbooks |
| Huge soft particles for "volume" | Fill rate on phones | Fewer, smaller; mesh or Atmosphere for volume |
| Clone/Destroy per effect | Churn, spikes | Pools |
| Same effect quality for others as for self | Clutter and cost | Others at 50–70 %, culled off-screen |
| One `RenderStepped` connection per object | Script overhead | One loop per system |
| Procedural IK on every character in the server | CPU | Distance LOD, nearest N only |
| Ignoring graphics quality | Effects vanish or lag on low-end | Design for the lowest setting first |
| No measurement, "optimising" by guess | Wrong fixes | Labels, harness, Developer Console |
| Server-created VFX for visibility | Replication and server cost | Client-rendered from events |
| `task.wait()` loops to animate each effect | Many threads | Tweens or one shared stepper |

## FAQ

**Q: What's the single biggest VFX win on phones?**
Replace big particle clouds with a mesh shape plus a few particles, and stop rendering other players' secondary layers off-screen.

**Q: Does Roblox reduce particles automatically?**
Quality settings change particle, beam and trail quality, and flipbooks can be disabled under memory pressure — but your counts, sizes and lifetimes still matter most.

**Q: Should quality scaling be per effect or global?**
Global multiplier (QualityManager) plus per-call priority (EffectBudget). Recipes stay simple.

**Q: How many animated NPCs can I have?**
Depends on rig complexity; start with the tier table, then measure the Animation CPU category. Pause far tracks first.

**Q: Is `--!native` worth it for VFX code?**
Only for maths loops (springs, chains, many raycast computations). Most VFX code is API calls where native code helps little.

## Pitfalls
- **Profiling in Studio on a fast PC only** → test on a real low-end phone (MicroProfiler over the network).
- **Quality tier oscillating** → hysteresis: drop after 3 s bad, climb after 20 s good.
- **Effects behind the camera still simulated** → culled by EffectBudget unless "Own".
- **Leaving disabled emitters with long-lived particles in pools** → call `Clear()` when reusing.
- **Counting only particles** → fill rate depends on size × layers; check render-bound frames.
- **Phones capped at 30 FPS misread as slow** → adjust thresholds for touch devices.

## Unverified / changes fast
- Tier budgets in this note are practical targets, not Roblox limits.
- `Animator.PreferLodEnabled` behaviour (undocumented on the class page, 2026-12-02).
- Bone count guidance for skinned meshes.
- Detecting 30 FPS caps reliably from frame times.
- `Bone.WorldCFrame` writes vs `Bone.Transform` when combined with clips.
- Late-2026 minimum draw distance change (roadmap).

## Real-world references
- Large Roblox fighting games commonly ship an in-game "VFX quality" or "Low graphics mode" toggle that removes auras and others' effects — the same design as EffectBudget priorities.
- Mobile-first engines' VFX guides (Unity mobile particle guidance, Unreal Niagara scalability) use the same levers: significance (priority), distance culling, and per-platform caps.

## Sources
- https://create.roblox.com/docs/effects/particle-emitters — Rate caps, Lifetime cap, flipbook memory behaviour, quality testing advice (checked 2026-12-02).
- https://create.roblox.com/docs/effects/highlighting — 255 cap, cost model (checked 2026-12-02).
- https://create.roblox.com/docs/effects/beams and https://create.roblox.com/docs/effects/trails — quality varies with graphics settings (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/Animator — `EvaluationThrottled`, `PreferLodEnabled` (checked 2026-12-02).
- https://devforum.roblox.com/t/avatar-joint-upgrade-for-physically-simulated-character-movement-is-now-live/4298561 — AJU performance note (checked 2026-12-02).
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — draw distance roadmap (checked 2026-12-02).
- [[Performance, Streaming and Mobile]] — MicroProfiler, Developer Console categories, Creator Hub Animation CPU category (checked there 2026-11-28).

## Related
- [[Performance, Streaming and Mobile]]
- [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]]
- [[Combat and Ability VFX Recipes in Roblox]]
- [[Procedural Animation and IK in Roblox]]
- [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]]
- [[Weather, Day-Night and Environment Effects in Roblox]]
- [[UI Animation and Juice in Roblox]]
- [[Animation and VFX in Roblox]]
- [[Remotes and Networking Patterns]]
- [[Roblox Development MOC]]
