---
created: 2026-11-27
updated: 2026-12-02
verified: 2026-11-28
tags: [roblox, performance, mobile, optimisation]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Making Roblox games run on low-end phones: what to measure (MicroProfiler, Developer Console, Script Profiler, Creator Hub performance), budgets, fixes by area (scripts, physics, rendering, network, memory, load time), instance streaming rules with code, Parallel Luau, and a mobile checklist."
use-when: ["the game lags, stutters or crashes on phones", "turning on or tuning StreamingEnabled", "a server's heartbeat drops with many players or NPCs", "reducing memory, draw calls or load time", "moving heavy maths to Parallel Luau or native code"]
stack: [roblox, luau]
level: intermediate
---

# Performance, Streaming and Mobile

> [!summary] TL;DR
> - Most Roblox players are on phones and low-end devices that run out of memory first. **Profile on a real low-end Android**, not in Studio — Studio runs server + client + editor and its memory numbers lie.
> - Tools: **MicroProfiler** (frame breakdown), **Developer Console** (F9: memory, network, scripts), **Script Profiler**, Creator Hub **Monitoring → Performance** (CPU time by category since July 2026).
> - Biggest wins: instance streaming with `StreamOutBehavior = Opportunistic`, reusing meshes/textures, fewer shadows/lights, client-side tweens and VFX, no per-frame server work, cleaning up connections.
> - Streaming rule: client code must assume any workspace part can be **missing** or **stream out**; wait on Atomic models, use `CollectionService` signals.
> - Rough targets on your baseline device: < ~1,000 draw calls, < ~1,000,000 triangles, UI draw calls < ~150.

## Use this note when
- Players report lag, low FPS, long loads or crashes ("out of memory").
- Server heartbeat/FPS drops with more players or NPCs.
- You're enabling streaming or building a big map.
- Read instead: [[Remotes and Networking Patterns]] for bandwidth; [[NPCs, Pathfinding and AI Behaviour]] for NPC scaling; [[Performance and Profiling in Engines]] for engine-agnostic profiling.

## Measure first

| Tool | Where | Shows |
|---|---|---|
| **MicroProfiler** | Studio and client (shortcut varies by version — commonly Ctrl+F6 / Ctrl+Alt+F6, **unverified**) | Per-frame timeline: orange bars = scripts/jobs bound, red = render bound. Pause and click a frame to see labels |
| MicroProfiler on mobile | Settings → enable; open the shown IP:port from a PC browser on the same network | Real device frames |
| **Developer Console** (F9 / `/console`) | Any client or server | Memory (`LuaHeap`, `InstanceCount`, `PlaceScriptMemory`, `GraphicsTexture`...), Network, Scripts (activity %), Server stats |
| **Script Profiler** (Developer Console / Studio) | Client or server | Which functions use CPU |
| `debug.profilebegin("Label")` / `debug.profileend()` | Your code | Custom labels in the MicroProfiler |
| **Creator Hub → Monitoring → Performance** | Live game | Client crash rate, memory, FPS, **CPU time by category** (Scripts, Networking, Physics, Animation, Misc) added July 2026 |
| Studio Assistant | Studio | Can analyse a paused MicroProfiler capture |

`debug.profilebegin` labels are the fastest way to find which of *your* systems is slow:

```lua
--!strict
local RunService = game:GetService("RunService")

RunService.Heartbeat:Connect(function()
	debug.profilebegin("NpcBrains")
	-- npc work here
	debug.profileend()
end)
```

## Budgets (rough targets)

| Metric | Target on baseline phone | Source |
|---|---|---|
| Scene draw calls | < ~1,000 | Roblox docs example |
| Triangles | < ~1,000,000 | Roblox docs example |
| UI draw calls | < ~150 | Community guidance |
| Client memory | Keep well under 1.5 GB on low-end Android (**unverified** figure; watch crash rate) | — |
| Server heartbeat | ~60 Hz; investigate below ~45 | Community practice |
| Instances in workspace | Tens of thousands fine with streaming; hundreds of thousands need care | Community practice |

## Fix list by area

**Scripts**
- Don't do non-essential work in `Heartbeat`/`PreRender`/`PreSimulation`; move to slower loops (`task.wait(0.2)`) or events.
- Chunk big jobs across frames (`task.wait()` every N items); Parallel Luau (Actors) for work not touching the DataModel; `--!native` for maths ([[Luau Language Essentials]]).
- One manager loop for many objects instead of a script per object (coins, NPCs, doors).
- Cache `FindFirstChild` results; don't search the tree every frame.

**Physics**
- Anchor static parts; adaptive timestepping (`Workspace.PhysicsSteppingMethod = Adaptive`); fewer constraints; `CollisionFidelity` Box/Hull or invisible simple collision parts; turn off `CanCollide`/`CanTouch`/`CanQuery` where unneeded.
- Fewer `Touched` listeners: each one makes the part report contacts. Use spatial queries on a timer.
- RDC 2026: auto-generated collision with a debug overlay (late 2026) should simplify collision setup.

**Rendering**
- Upload each mesh/texture **once** and reuse (instancing); `RenderFidelity` Automatic/Performance; disable `CastShadow` on small/distant parts; few shadowed lights; avoid transparency overdraw; SLIM/LOD via `Model.LevelOfDetail`.
- Fewer unique materials/`SurfaceAppearance`s; texture atlases.
- Particles: lower `Rate`, shorter `Lifetime`, fewer emitters; disable when off-screen.

**Networking**
- Send only changed data at low frequency; tween and run VFX on the client (server tweens replicate every frame); chunk large instance creation; use `UnreliableRemoteEvent` for cosmetic spam. More in [[Remotes and Networking Patterns]].

**Memory leaks**
- Disconnect connections (especially `CharacterAdded`), `Destroy()` instances, remove players from tables on `PlayerRemoving`, enable `Workspace.PlayerCharacterDestroyBehavior`. Cleanup libs: [[Frameworks and Libraries]].
- Texture memory is pixel count, not file size; use sprite sheets (`ImageRectOffset/Size`).
- Sounds: stream long music, don't preload every track.
- Watch `LuaHeap` over a 30-minute session; steady growth = leak.

**Load times**
- Keep `ReplicatedFirst` to the loading screen; move unneeded assets to `ServerStorage`; preload only spawn-area/loading-screen assets with `ContentProvider:PreloadAsync({ ... })`.
- Fewer unique assets at spawn; stream the rest.

## Instance streaming

`Workspace.StreamingEnabled` (default on for new places; not settable from scripts).

| Property | Default / advice |
|---|---|
| `StreamingTargetRadius` | 1024 studs; lower = less server/client work |
| `StreamingMinRadius` | 64 studs; never streamed out |
| `StreamOutBehavior` | `LowMemory` default; **`Opportunistic` recommended** |
| `Model.ModelStreamingMode` | `Default`, `Atomic` (whole model in/out together), `Persistent` (always present — use sparingly), `PersistentPerPlayer` (persistent for chosen players via `Model:AddPersistentPlayer`) |
| `Player:RequestStreamAroundAsync(pos, timeout?)` | Server: stream an area to a player before teleporting them there |

Coding rules with streaming:
- Client code must assume parts may be **missing** and may stream out (they're parented to `nil`, not destroyed).
- `WaitForChild` on the Atomic model, not its descendant parts; wait for `Workspace.PersistentLoaded` for Persistent models.
- Use `CollectionService` tags + `GetInstanceAddedSignal` to react to things streaming in (and `GetInstanceRemovedSignal` for out).
- Server code sees everything; streaming only affects clients.
- Before teleporting a player across the map, `RequestStreamAroundAsync` so they don't land in the void.

### Code: tag-driven client setup that survives streaming

Not run — check before use.

```lua
--!strict
-- Client: spin every coin that streams in; clean up when it streams out.
local CollectionService = game:GetService("CollectionService")
local RunService = game:GetService("RunService")

local spinning: { [BasePart]: boolean } = {}

local function onAdded(inst: Instance)
	if inst:IsA("BasePart") then
		spinning[inst] = true
	end
end

local function onRemoved(inst: Instance)
	if inst:IsA("BasePart") then
		spinning[inst] = nil
	end
end

for _, inst in CollectionService:GetTagged("Coin") do
	onAdded(inst)
end
CollectionService:GetInstanceAddedSignal("Coin"):Connect(onAdded)
CollectionService:GetInstanceRemovedSignal("Coin"):Connect(onRemoved)

-- One loop for all coins (client-side, cosmetic). Coins must be Anchored.
RunService.RenderStepped:Connect(function(dt: number)
	local turn = CFrame.Angles(0, dt * 2, 0)
	for part in spinning do
		part.CFrame *= turn
	end
end)
```

## Parallel Luau (Actors)

Put a script under an `Actor` instance; code after `task.desynchronize()` runs in parallel and may read (not write) most of the DataModel; call `task.synchronize()` before writing. Use `Actor:SendMessage` / `BindToMessage` / `SharedTable` to pass data.

Not run — check before use.

```lua
--!strict
-- Script inside an Actor: heavy maths in parallel, apply results serially.
local actor = script:GetActor()
assert(actor, "must be inside an Actor")

actor:BindToMessage("Compute", function(seed: number, count: number)
	task.desynchronize()
	local results = table.create(count, 0)
	for i = 1, count do
		results[i] = math.noise(seed, i * 0.1) -- pure maths: safe in parallel
	end
	task.synchronize()
	-- write to instances/attributes here if needed
	actor:SetAttribute("LastSum", #results)
end)
```

Good fits: terrain/procedural generation, pathing maths on data, flocking, big raycast batches (`workspace:Raycast` is parallel-safe; check "Thread safety" labels on APIs). Bad fits: code that mostly creates or changes instances.

## Mobile checklist
- Big touch targets (≥ 44 px), respect safe areas ([[UI Development]]).
- Test on a low-end Android; set graphics level 1.
- RDC 2026: minimum draw distance raised to **500 studs** (from 200) even at quality level 1 (late 2026) — budget for more visible geometry.
- Input: the **Input Action System** (`InputContext`, `InputAction`, `InputBinding`) reached full release (June 2026 post) and the **Input Action Manager** editor reached full release on **29 Oct 2026** (DevForum announcement, confirmed 2026-11-28). One action, bindings for keyboard, gamepad and touch (`InputBinding.UIButton`).
- Keep the first 60 seconds light: small spawn area, few unique assets, UI loads before world detail.
- Check thermal throttling: a 20-minute session on a phone often drops FPS after a few minutes.

## Streaming: extra properties and a correction (docs checked 2026-11-28)

The streaming docs page, re-read on 2026-11-28, says:
- **Correction:** the default `Model.ModelStreamingMode` is **`Nonatomic`**, not `Default` as the table above says. Options: `Nonatomic`, `Atomic`, `Persistent`, `PersistentPerPlayer`. (The older table row is kept for history; trust this line.)
- `PersistentPerPlayer` is real: it acts as `Persistent` for players added with `Model:AddPersistentPlayer(player)` (undo with `Model:RemovePersistentPlayer(player)`) and as `Atomic` for everyone else. Good for a player's own plot in a tycoon.
- `Workspace.ModelStreamingBehavior`: `Legacy` (default) or **`Improved`** (recommended). With `Improved`, non-atomic models stream more sensibly (the model container arrives with its parts rather than being sent at join).
- `Workspace.StreamingIntegrityMode`: the docs recommend **`PauseOutsideLoadedArea`**, which pauses the player's character if they walk outside what has streamed in, instead of letting them fall through a missing floor.
- `Workspace.PredictiveStreamingMode`: opt-in; `Enabled` lets the engine pre-stream along the camera/character's path.
- Distant detail without streaming the parts: set `Model.LevelOfDetail = SLIM` (`Enum.ModelLevelOfDetail`), and `Workspace.EnableSLIMAvatars` for avatars. Distant models stay visible as low-cost stand-ins.
- `StreamingMinRadius` default 64 and `StreamingTargetRadius` default 1024 are confirmed; target must be larger than min.

Recommended starting set for a simulator: `StreamingEnabled = true`, `StreamOutBehavior = Opportunistic`, `ModelStreamingBehavior = Improved`, `StreamingIntegrityMode = PauseOutsideLoadedArea`, target radius 512–1024, egg stands and shops `Atomic`, the lobby/spawn `Persistent` only if it is small.

## Developer Console memory categories (what to watch)

Open with F9 (or `/console`), pick **Client** or **Server**, then *Memory*. The useful lines:

| Category | What it is | Red flag |
|---|---|---|
| `PlaceMemory` / `PlaceScriptMemory` | Memory used by your place's instances / your scripts | Grows steadily over a session |
| `LuaHeap` | Luau tables, closures, strings | Climbs and never drops after a GC = leak (tables keyed by players, uncleared caches) |
| `InstanceCount` (under Place) | Number of instances | Rises every time a round or wave runs |
| `GraphicsTexture` / `GraphicsMeshParts` / `GraphicsParts` | GPU memory for textures and meshes | Big jumps when a new area loads; many unique textures |
| `PhysicsParts` / `PhysicsCollision` | Physics data | High with unanchored debris or complex collision |
| `Sounds` | Loaded audio | Every track preloaded |
| `Signals` / `Script` threads | Connections and running threads | Thousands of threads from per-object loops |
| `Animation` | Loaded animation tracks | Tracks loaded per character and never released |
| `GuiComposition` / `Gui` | UI textures (CanvasGroup, large images) | Several full-screen `CanvasGroup`s |

Exact category names shift slightly between Roblox versions (**verify** in your build). The *Scripts* tab shows each script's activity %; anything above ~3–5% constantly is worth a look.

## Reading a MicroProfiler capture

1. Press the pause button (or the shortcut) during the slow moment; you get the last few seconds of frames as bars.
2. Click a tall bar. The timeline shows threads: the **main/render thread** and **worker threads**.
3. Look for wide blocks. Common labels: `Heartbeat`/`RunService` (your per-frame scripts), `Physics`/`stepContacts` (physics), `Render`/`Perform`/`updateInvalidatedFastClusters` (rendering and mesh rebuilds), `Replicator`/`ProcessPackets` (network), `luau` (script time), and your own `debug.profilebegin` labels.
4. Compare to the frame budget: **16.7 ms** for 60 FPS, **33.3 ms** for 30 FPS. Many phones are capped at 30 FPS or throttle to it.
5. Use *Dump* to save an HTML capture you can open later or attach to a bug report.

Label rules: `debug.profilebegin` takes a short constant string (don't build a new string per call — that allocates and the label list gets huge), always pair it with `debug.profileend()` in the same function, and don't yield between them.

## Native code generation (`--!native` and `@native`)

- Put `--!native` at the top of a script, or `@native` before a single function, to compile Luau to machine code on the server and on supported clients.
- Helps maths-heavy, type-annotated code (noise, vector maths, loops over number arrays) — 1.5–3× is common for those; it does little for code that mostly calls Roblox APIs.
- Annotate types (`v: Vector3`, `n: number`): native code generates faster paths when it knows types.
- Native code uses more memory; there is a per-place code-size limit, after which functions silently stay interpreted (**unverified** exact limit). Use it on hot modules only, not every script.
- Check the effect with the Script Profiler before and after; keep it only if it helps.

## Mobile budgets (practical starting points)

| Item | Low-end phone target | Notes |
|---|---|---|
| Frame time | ≤ 33 ms (30 FPS floor) | Aim for 60 FPS on mid-range |
| Client memory | Stay well under ~1.5 GB total (**unverified** ceiling; low-end iOS/Android kill apps sooner) | Watch Creator Hub crash rate by device |
| Script time per frame | ≤ ~4 ms client | Leaves room for render and physics |
| Server heartbeat | ≥ ~55 Hz with full server | Below 45 Hz players feel lag |
| Unique textures near spawn | Tens, not hundreds | Each unique 1024² texture is ~4 MB uncompressed |
| Particle emitters on screen | < ~30 active | Lower `Rate`, shorter `Lifetime` |
| `ViewportFrame`s on screen | 1–4 | Use icons in grids |
| Remote traffic per player | Low single-digit KB/s steady | Check the Network tab |

These are community-practice numbers, not Roblox rules — your Creator Hub dashboards are the final judge.

## Worked example

Fix the two worst hot spots in the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: **equipped pets that follow the player** (a script per pet, moved by the server) and **coin drops** (a server-spawned part per coin with a `Touched` handler). The fixed version keeps the server authoritative over money while moving all cosmetic work to clients.

### Step 1 — Measure the baseline

1. Publish to a test place; join with 10+ players (or Studio *Clients and Servers* with 4 clients and a script that equips 3 pets each).
2. On a low-end Android, open the MicroProfiler and pause in the busiest area. Write down frame time, `Heartbeat` width and the server's heartbeat from the Developer Console *Server Stats*.
3. In the server's *Scripts* tab, note activity for `PetFollow` and `CoinDrop` scripts.
4. Add labels so the next capture shows your systems by name:

Not run — check before use.

```lua
--!strict
-- Wrap each system's per-frame work so it appears in the MicroProfiler.
local RunService = game:GetService("RunService")

local function profiled(label: string, fn: (dt: number) -> ())
	return function(dt: number)
		debug.profilebegin(label)
		fn(dt)
		debug.profileend()
	end
end

RunService.Heartbeat:Connect(profiled("PetFollow", function(_dt: number)
	-- existing per-frame pet work goes here while you measure
end))
```

Typical finding: the server spends several ms per frame on `PetFollow` (one `Heartbeat` per pet, each setting `CFrame`, each change replicating to every client) and coin `Touched` events fire constantly.

### Step 2 — Move pet following to one client loop

Pets are cosmetic: the *multiplier* is server data (`data.Equipped`), the *model* following you is not. The server only replicates which pets each player has equipped (an attribute), and each client animates every visible player's pets in **one** loop with `workspace:BulkMoveTo`.

Not run — check before use.

```lua
--!native
--!strict
-- client/Controllers/PetFollowController.luau
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local PetModels = ReplicatedStorage:WaitForChild("PetModels") :: Folder
local MAX_DRAW_DISTANCE = 150 -- don't animate pets far from the camera
local FOLLOW_SPEED = 8

type PetVisual = { part: BasePart, slot: number }
local visuals: { [Player]: { PetVisual } } = {}

local function clear(owner: Player)
	local list = visuals[owner]
	if list then
		for _, v in list do
			v.part:Destroy()
		end
	end
	visuals[owner] = nil
end

local function rebuild(owner: Player)
	clear(owner)
	local raw = owner:GetAttribute("EquippedPets") -- e.g. "Cat,Dog,Dragon", set by the server
	if typeof(raw) ~= "string" then
		return
	end
	local list: { PetVisual } = {}
	for slot, petId in string.split(raw, ",") do
		local template = PetModels:FindFirstChild(petId)
		if template and template:IsA("BasePart") and slot <= 3 then
			local part = template:Clone()
			part.Anchored = true
			part.CanCollide = false
			part.CanTouch = false
			part.CanQuery = false
			part.CastShadow = false
			part.Parent = workspace
			table.insert(list, { part = part, slot = slot })
		end
	end
	visuals[owner] = list
end

local function watch(owner: Player)
	owner:GetAttributeChangedSignal("EquippedPets"):Connect(function()
		rebuild(owner)
	end)
	rebuild(owner)
end

for _, p in Players:GetPlayers() do
	watch(p)
end
Players.PlayerAdded:Connect(watch)
Players.PlayerRemoving:Connect(clear)

local parts: { BasePart } = {}
local cframes: { CFrame } = {}

RunService.PreRender:Connect(function(dt: number)
	debug.profilebegin("PetFollowClient")
	table.clear(parts)
	table.clear(cframes)
	local camPos = workspace.CurrentCamera.CFrame.Position
	local alpha = math.min(1, dt * FOLLOW_SPEED)
	for owner, list in visuals do
		local character = owner.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root and (root.Position - camPos).Magnitude < MAX_DRAW_DISTANCE then
			for _, v in list do
				local angle = (v.slot - 2) * 0.9
				local offset = CFrame.new(math.sin(angle) * 4, 0, 4 + math.cos(angle) * 2)
				local target = root.CFrame * offset
				table.insert(parts, v.part)
				table.insert(cframes, v.part.CFrame:Lerp(target, alpha))
			end
		end
	end
	workspace:BulkMoveTo(parts, cframes, Enum.BulkMoveMode.FireCFrameChanged)
	debug.profileend()
end)
```

On the server, delete the per-pet scripts and set `player:SetAttribute("EquippedPets", "Cat,Dog")` whenever `data.Equipped` changes (inside the existing validated, rate-limited `Equip` handler). `PreRender` is the current name for the old `RenderStepped` timing.

### Step 3 — Make coin drops server-authoritative but client-rendered

The server decides *where* drops are and *how much* they're worth, remembers them per player, and pays out only when a validated, rate-limited `CollectDrop` arrives from a player standing near the drop. Clients draw the coins from a pool and never create money.

Not run — check before use.

```lua
--!strict
-- server/Services/CoinDropService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)
local Economy = require(Shared.Economy)

type Drop = { position: Vector3, value: number, expires: number }

local DROPS_PER_WAVE = 6
local WAVE_EVERY = 5 -- seconds
local DROP_LIFETIME = 20
local PICKUP_RANGE = 14 -- studs, a little lenient for latency
local MAX_LIVE_DROPS = 30

local drops: { [Player]: { [number]: Drop } } = {}
local nextId: { [Player]: number } = {}

local CoinDropService = {}

function CoinDropService:Start()
	local spawnDrops = Remotes.event("CoinDrops")    -- server -> client: { [id]: Vector3 }
	local collect = Remotes.event("CollectDrop")     -- client -> server: id
	local collected = Remotes.event("DropCollected") -- server -> client: id
	local limiter = RateLimit.new(10, 15)
	local checkId = Guard.int(1, 2 ^ 31)

	Players.PlayerAdded:Connect(function(p: Player)
		drops[p] = {}
		nextId[p] = 0
	end)
	Players.PlayerRemoving:Connect(function(p: Player)
		drops[p] = nil
		nextId[p] = nil
	end)

	collect.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, id = checkId(rawId)
		local mine = drops[player]
		if not ok or not id or not mine then
			return
		end
		local drop = mine[id]
		if not drop then
			return -- unknown, already collected or someone else's
		end
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root or (root.Position - drop.position).Magnitude > PICKUP_RANGE then
			return
		end
		mine[id] = nil
		if os.clock() > drop.expires then
			return
		end
		PlayerData.addCoins(player, drop.value) -- value set by the server, never by the client
		collected:FireClient(player, id)
	end)

	task.spawn(function()
		while true do
			task.wait(WAVE_EVERY)
			local now = os.clock()
			for player, mine in drops do
				local data = PlayerData.get(player)
				local character = player.Character
				local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
				if data and root then
					local live = 0
					for id, d in mine do
						if now > d.expires then
							mine[id] = nil
						else
							live += 1
						end
					end
					local batch: { [number]: Vector3 } = {}
					for _ = 1, math.min(DROPS_PER_WAVE, MAX_LIVE_DROPS - live) do
						local id = (nextId[player] :: number) + 1
						nextId[player] = id
						local pos = root.Position + Vector3.new(math.random(-20, 20), -2, math.random(-20, 20))
						mine[id] = { position = pos, value = math.max(1, Economy.clickValue(data)), expires = now + DROP_LIFETIME }
						batch[id] = pos
					end
					if next(batch) then
						spawnDrops:FireClient(player, batch) -- one remote per wave, not one per coin
					end
				end
			end
		end
	end)
end

return CoinDropService
```

What changed for performance: no server parts, no `Touched` listeners, one small remote per player every 5 s, and nothing replicates per frame. What stays secure: ids are integers checked by `Guard.int`, the player can only collect their own unexpired drops, distance is checked against the server's view of the character, the `RateLimit` caps collect spam, and the coin value comes from `Economy` on the server.

### Step 4 — Pooled client coins

The client keeps a pool of ~30 anchored, non-colliding coin parts tagged `Coin` (so the existing spinning loop above animates them), places one per `CoinDrops` entry, and when the character is within ~10 studs sends `CollectDrop:FireServer(id)` once and hides the coin locally. On `DropCollected` it plays the "+N" pop. Check distance in a single `task.wait(0.1)` loop rather than with `Touched`.

### Step 5 — Push maths off the main thread only if it still shows up

If a later feature (say, 200 roaming pets in a pet park) makes the follow maths heavy, move the target-CFrame maths into an `Actor` (`task.desynchronize()`, compute into a plain array, `task.synchronize()`, then one `BulkMoveTo`). For the 3-pets-per-player case above, one native loop is usually cheaper than the Actor messaging overhead.

### Step 6 — Re-measure and record

Repeat Step 1 on the same device and area. Record before/after frame time, server heartbeat, `LuaHeap` after 30 minutes and Network KB/s in the project note. Keep the `debug.profilebegin` labels in — they cost almost nothing and make the next regression obvious.

## Pitfalls
- **Profiling only in Studio** → memory and FPS look fine, phones crash.
- **Huge `StreamingMinRadius`** to "fix" missing parts → defeats streaming; fix the client code instead.
- **Making everything `Persistent`** → same as no streaming.
- **Server `TweenService`** on many parts → network every frame.
- **`while true do task.wait() end` loops per object** → thousands of threads.
- **Unique MeshParts for every copy** (exported separately) → no instancing; reuse one asset ID.
- **Moving cosmetic followers (pets, orbiting coins) from the server** → bandwidth per viewer and jitter; animate on clients.
- **Building `debug.profilebegin` labels with string concatenation** → allocations every frame and a flooded label list; use constant strings.
- **`--!native` on every script** → more memory, may hit the code-size budget, little gain; use it on hot maths modules.
- **Trusting `ModelStreamingMode = Default`** from old tutorials → the enum's default is `Nonatomic`; set `Atomic` explicitly where you need whole models.
- **Loading-screen scripts that `PreloadAsync` the whole game** → 60-second loads, high bounce ([[Discovery and the Algorithm]]).

## Checklist
- [ ] MicroProfiler capture on a low-end phone in the busiest area.
- [ ] Draw calls / triangles within budget at spawn.
- [ ] Streaming on, Opportunistic, client code tag-driven.
- [ ] No per-frame server loops except essential ones (labelled with `debug.profilebegin`).
- [ ] `LuaHeap` stable over 30 minutes.
- [ ] Creator Hub performance dashboard checked after each update.

## Quick reference

| Property / API | Note |
|---|---|
| `Workspace.StreamingEnabled` | Studio-only setting |
| `Workspace.StreamOutBehavior = Opportunistic` | Recommended |
| `Model.ModelStreamingMode` | `Atomic` for gameplay models |
| `Player:RequestStreamAroundAsync(pos)` | Before teleports |
| `ContentProvider:PreloadAsync(list)` | Only for loading screen / spawn assets |
| `BasePart.CastShadow`, `CanTouch`, `CanQuery` | Turn off where not needed |
| `Workspace.PhysicsSteppingMethod` | `Adaptive` |
| `debug.profilebegin/end` | MicroProfiler labels |
| `Workspace.ModelStreamingBehavior = Improved` | Recommended by the streaming docs (2026-11-28) |
| `Workspace.StreamingIntegrityMode = PauseOutsideLoadedArea` | Stops players walking into unloaded space |
| `Model:AddPersistentPlayer(player)` | With `PersistentPerPlayer` mode |
| `Model.LevelOfDetail = SLIM` | Cheap distant stand-ins |
| `workspace:BulkMoveTo(parts, cframes, mode)` | Move many anchored parts in one call |
| `--!native` / `@native` | Native codegen for hot maths |

## FAQ

**Q: Is StreamingEnabled worth turning on for a small simulator map?**
Yes for anything bigger than a lobby: it cuts join time and memory on phones. The real cost is client code that must tolerate missing parts — use tags and `WaitForChild` on `Atomic` models.

**Q: Why do my pets jitter or teleport when the server moves them?**
Server `CFrame` writes replicate at the network rate, not the client's frame rate, and cost bandwidth for every viewer. Animate cosmetic followers on each client, as in the worked example.

**Q: Will `--!native` speed up my whole game?**
No. It helps tight, typed maths loops; code that mostly calls Roblox APIs or creates instances barely changes. Measure with the Script Profiler.

**Q: When should I use Actors (Parallel Luau)?**
When you have a large amount of pure computation (procedural generation, big raycast batches, hundreds of agents' maths) that doesn't write to instances. For small workloads the message overhead outweighs the gain.

**Q: Can exploiters abuse client-rendered coin drops?**
They can fake the visuals, but not the money: the server only pays for drop ids it created, for that player, within range and time, under a rate limit ([[Client-Server Architecture and Remote Security]]).

**Q: What memory figure should I aim for on phones?**
There's no published hard limit; keep total client memory well below ~1.5 GB on low-end devices and watch the Creator Hub crash-rate and memory charts by device after every update.

**Q: Is `Touched` bad for performance?**
Each part with a `Touched` connection reports contacts every physics step. A few are fine; hundreds of coins or hitboxes are not — use a timed distance check or `workspace:GetPartBoundsInRadius`.

**Q: How do I stop players falling through the map before it streams in?**
Use `StreamingIntegrityMode = PauseOutsideLoadedArea`, keep spawn inside `StreamingMinRadius`, and call `player:RequestStreamAroundAsync(position)` on the server before teleporting.

## Unverified / changes fast
- Developer Console memory category names — they shift between versions; **verify** in your build.
- Native codegen per-place code-size limit — **unverified**.
- Mobile budget table — community practice, not official.
- `ModelStreamingBehavior`, `StreamingIntegrityMode`, `PredictiveStreamingMode` and SLIM details re-read on the streaming page 2026-11-28; `Improved` may become the default later.
- MicroProfiler shortcut — **unverified** for 2026 builds.
- Memory ceiling figure for low-end devices — **unverified**.
- Input Action Manager full release: 29 Oct 2026 (confirmed 2026-11-28 on the DevForum post).
- `PersistentPerPlayer` mode and `AddPersistentPlayer` are from the streaming docs as remembered — check the page.

## Real-world references
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — the simulator the worked example profiles.
- [[Performance Budgets and Measurement Recipes]] and [[Profiling CPU and Memory]] — general budgets and profiling method.
- [[Cookbook - Luau and Roblox Recipes]] and [[Errors and Fixes - Roblox and Luau]] — streaming-safe `WaitForChild`, leaks and common errors.
- [[Architecture Case Studies - Games and Roblox]] — how bigger Roblox games split client/server work.
- Roblox Creator Docs, Instance streaming — https://create.roblox.com/docs/workspace/streaming (re-read 2026-11-28)
- Roblox Creator Docs, Performance optimization — https://create.roblox.com/docs/performance-optimization
- Roblox Creator Docs, Parallel Luau — https://create.roblox.com/docs/scripting/multithreading

## Sources
- https://create.roblox.com/docs/performance-optimization/improve.md
- https://create.roblox.com/docs/performance-optimization/design
- https://create.roblox.com/docs/en-us/performance-optimization/microprofiler
- https://create.roblox.com/docs/workspace/streaming — re-read 2026-11-28: `Nonatomic` default, `PersistentPerPlayer`, `ModelStreamingBehavior Improved`, `PauseOutsideLoadedArea`, SLIM
- https://create.roblox.com/docs/scripting/multithreading — Parallel Luau
- https://create.roblox.com/docs/en-us/input/input-action-system — IAS (checked 2026-11)
- https://devforum.roblox.com/t/full-release-input-action-manager/4965021/1 — Input Action Manager full release
- https://devforum.roblox.com/t/real-world-building-and-scripting-optimization-for-roblox/3127146
- https://devforum.roblox.com/t/weekly-recap-july-13-%E2%80%93-17-animation-graphs-go-live-5%C3%97-more-data-store-storage/4743286
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880

## Related
- [[Remotes and Networking Patterns]] · [[NPCs, Pathfinding and AI Behaviour]] · [[UI Development]]
- [[Luau Language Essentials]] (native codegen) · [[Frameworks and Libraries]] (cleanup)
- [[Performance and Profiling in Engines]] · [[3D Modelling & Blender for Roblox]]
- [[Building, Terrain and Lighting Workflow]] — Unified Lighting, terrain, materials and map budgets
- [[VFX and Animation Performance in Roblox]] — VFX/animation budgets per tier, adaptive QualityManager, EffectBudget, stress harness
- [[Roblox Development MOC]]
