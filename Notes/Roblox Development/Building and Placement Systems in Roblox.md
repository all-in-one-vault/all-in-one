---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, building, placement, tycoon, housing, grid, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "A server-validated grid placement system for Roblox in strict Luau: client ghost preview with snapping and rotation, plot-relative coordinates, server checks for ownership, bounds, overlap (GetPartBoundsInBox), cost and limits, compact save format, load/move/delete/undo, mobile controls and part-count budgets for tycoon, housing and base-building games."
use-when: ["adding furniture, base building or tycoon item placement to a Roblox game", "saving and loading player-built plots", "stopping players placing objects outside their plot or inside each other", "making placement controls work on phone, gamepad and PC", "keeping a building game's part count and save size under control"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Building and Placement Systems in Roblox

> [!summary] TL;DR
> - **The client previews, the server places.** The client shows a transparent ghost that snaps to a grid; it sends `{ itemId, gx, gz, level, rot }` (grid cell + rotation index). The server converts that to a CFrame relative to the player's plot, validates, charges, clones from `ServerStorage` and saves.
> - **Save plot-relative grid coordinates, never world CFrames.** Plots move between servers (plot 3 here, plot 6 there). A compact record per object (`"Chair|4|7|0|1"`) keeps saves tiny and loads identical on any plot.
> - Server validation order: **rate limit → types → item def exists → player owns the plot → cell inside plot bounds → rotation index 0–3 → overlap check with `workspace:GetPartBoundsInBox` (filtered to the plot's placed folder) → per-plot and per-item limits → can afford → place.**
> - Budget parts: a mid-size plot with 300 objects × 10 parts = 3,000 parts per player. Use `MeshPart`s, merge decorative parts, set `CanTouch/CanQuery = false` on decor, and use `Model.ModelStreamingMode` with streaming on.
> - Controls: PC (mouse + R to rotate + click), gamepad (cursor at screen centre + bumpers to rotate), touch (drag to move, on-screen Rotate/Place/Cancel buttons). Same server remote for all three.

## Use this note when
- You are building a tycoon, housing/roleplay, base-building, farm-plot or tower-defense placement system.
- Placed items appear in the wrong place after a rejoin, overlap each other, or exploiters place things outside their plot.
- You need a save format that is small, versioned and survives plot changes.
- Read first: [[Client-Server Architecture and Remote Security]] and [[DataStores, Session Locking and ProfileStore]].
- Read instead: [[Building, Terrain and Lighting Workflow]] for developer-side building in Studio (not player placement); [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] for tycoon design and tower-placement game rules; [[Common Roblox Exploits and How to Stop Them]] for the tower-defense placement validation example.

## Core concepts

### Plots and the plot origin
Each player gets a plot: a `Model` with a `Base` part (the floor) and a `Placed` folder. The plot's **origin** is `Base.CFrame * CFrame.new(-Base.Size.X/2, Base.Size.Y/2, -Base.Size.Z/2)` — the top-left corner of the floor. Everything placed is stored relative to that origin, so the same save loads correctly on any plot, even rotated plots.

| Term | Meaning |
|---|---|
| `GRID` | Cell size in studs (4 is a common default; 1 or 2 for fine furniture, 8 for tycoon droppers) |
| `gx, gz` | Integer cell coordinates from the origin, `0 .. cells-1` |
| `level` | Floor level for multi-storey builds (each level = fixed height, e.g. 12 studs) |
| `rot` | Rotation index 0–3 (× 90°). Free rotation (15° steps) is possible but makes overlap and footprints harder |
| Footprint | An item's size in cells, e.g. a sofa is 2×1; rotated 90° it becomes 1×2 |

### Grid vs free placement

| If the game is... | Use | Why |
|---|---|---|
| Tycoon, tower defense, farm plots | **Grid, 90° rotation** | Readable layouts, cheap validation, tiny saves |
| Housing / roleplay furniture | **Fine grid (1–2 studs) + 90° or 45°** with optional "free mode" behind a toggle | Players want precision; free mode needs overlap by bounding boxes |
| Base raiding / survival walls | **Grid with snap points** (wall edges, foundations) | Structural rules (walls need a foundation) are easy on a grid |
| Sandbox physics building | Free placement + welds | Hardest to validate; budget a lot of anti-exploit work |

### What the server must decide
The client is untrusted ([[Client-Server Architecture and Remote Security]]). The server owns: which plot the player has, what it costs, whether the cell is free, how many items are allowed, and the final CFrame. The client only proposes a cell.

## Data model

Not run — check before use (data shape only).

```text
profile.Data.plot = {
  version = 1,
  objects = {
    -- "itemId|gx|gz|level|rot"  (one string per placed object)
    "Chair|4|7|0|1",
    "Table_Round|5|7|0|0",
    "Lamp|9|2|1|3",
  },
  nextUndo = nil,
}
```

Why strings: 300 objects × ~16 bytes = ~5 KB. A table per object (`{ id = "Chair", x = 4, z = 7, ... }`) JSON-encodes to 3–4× that. If you need per-object state (colour, upgrade level), append fields: `"Chair|4|7|0|1|c=3"`. Keep the parser tolerant of extra fields so old servers ignore new ones.

Item definitions (code, not data):

```lua
--!strict
-- ReplicatedStorage/Shared/PlaceableDefs
export type PlaceableDef = {
	id: string,
	name: string,
	footprint: Vector2,   -- cells (x, z) at rot 0
	height: number,       -- studs, for overlap boxes
	cost: number,
	maxPerPlot: number,
	category: "Furniture" | "Wall" | "Dropper" | "Decor",
	needsFloor: boolean?,
}

local defs: { [string]: PlaceableDef } = {
	Chair = { id = "Chair", name = "Chair", footprint = Vector2.new(1, 1), height = 4, cost = 50, maxPerPlot = 40, category = "Furniture" },
	Table_Round = { id = "Table_Round", name = "Round Table", footprint = Vector2.new(2, 2), height = 4, cost = 120, maxPerPlot = 10, category = "Furniture" },
	Sofa = { id = "Sofa", name = "Sofa", footprint = Vector2.new(2, 1), height = 4, cost = 200, maxPerPlot = 6, category = "Furniture" },
	Lamp = { id = "Lamp", name = "Lamp", footprint = Vector2.new(1, 1), height = 6, cost = 30, maxPerPlot = 30, category = "Decor" },
}
for _, d in defs do
	table.freeze(d)
end
return table.freeze(defs)
```

## Code

All code: Not run — check before use. Strict Luau against documented APIs (`GetPartBoundsInBox`, `OverlapParams`, `PivotTo`, `ModelStreamingMode`), written 2026-12-01.

### Shared grid maths

```lua
--!strict
-- ReplicatedStorage/Shared/GridMath
local GridMath = {}

GridMath.GRID = 4
GridMath.LEVEL_HEIGHT = 12

-- Top-left corner of the plot floor, facing the plot's own axes.
function GridMath.origin(base: BasePart): CFrame
	return base.CFrame * CFrame.new(-base.Size.X / 2, base.Size.Y / 2, -base.Size.Z / 2)
end

function GridMath.cells(base: BasePart): (number, number)
	return math.floor(base.Size.X / GridMath.GRID), math.floor(base.Size.Z / GridMath.GRID)
end

-- Footprint after rotation (90-degree steps swap x and z).
function GridMath.rotatedFootprint(footprint: Vector2, rot: number): Vector2
	return if rot % 2 == 1 then Vector2.new(footprint.Y, footprint.X) else footprint
end

-- CFrame of the item's pivot (centre of its footprint, on the floor) in world space.
function GridMath.toWorld(base: BasePart, footprint: Vector2, gx: number, gz: number, level: number, rot: number): CFrame
	local fp = GridMath.rotatedFootprint(footprint, rot)
	local g = GridMath.GRID
	local local_ = CFrame.new((gx + fp.X / 2) * g, level * GridMath.LEVEL_HEIGHT, (gz + fp.Y / 2) * g)
		* CFrame.Angles(0, math.rad(90 * rot), 0)
	return GridMath.origin(base) * local_
end

-- World position -> nearest cell for the item's top-left corner (used by the client preview).
function GridMath.toCell(base: BasePart, footprint: Vector2, rot: number, worldPos: Vector3): (number, number)
	local fp = GridMath.rotatedFootprint(footprint, rot)
	local rel = GridMath.origin(base):PointToObjectSpace(worldPos)
	local g = GridMath.GRID
	local gx = math.floor(rel.X / g - fp.X / 2 + 0.5)
	local gz = math.floor(rel.Z / g - fp.Y / 2 + 0.5)
	return gx, gz
end

function GridMath.inBounds(base: BasePart, footprint: Vector2, gx: number, gz: number, rot: number): boolean
	local fp = GridMath.rotatedFootprint(footprint, rot)
	local cx, cz = GridMath.cells(base)
	return gx >= 0 and gz >= 0 and gx + fp.X <= cx and gz + fp.Y <= cz
end

function GridMath.encode(id: string, gx: number, gz: number, level: number, rot: number): string
	return string.format("%s|%d|%d|%d|%d", id, gx, gz, level, rot)
end

function GridMath.decode(s: string): (string?, number?, number?, number?, number?)
	local parts = string.split(s, "|")
	if #parts < 5 then
		return nil
	end
	return parts[1], tonumber(parts[2]), tonumber(parts[3]), tonumber(parts[4]), tonumber(parts[5])
end

return GridMath
```

Because the client and server share `GridMath`, the ghost and the placed object land on exactly the same CFrame.

### Server: PlacementService

```lua
--!strict
-- ServerScriptService/Services/PlacementService
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

local GridMath = require(ReplicatedStorage.Shared.GridMath)
local Defs = require(ReplicatedStorage.Shared.PlaceableDefs)
local Profiles = require(script.Parent.Profiles)  -- your profile loader
local Plots = require(script.Parent.Plots)        -- returns the plot Model a player owns
local Currency = require(script.Parent.Currency)  -- trySpend(player, amount): boolean; refund(player, amount)

local templates = ServerStorage:WaitForChild("Placeables") :: Folder
local remote = ReplicatedStorage.Remotes.Placement :: RemoteFunction

local MAX_OBJECTS = 300
local MAX_LEVEL = 2
local PlacementService = {}

-- uuid-free identity: the placed Model gets the encoded record as an attribute.
local function placedFolder(plot: Model): Folder
	return plot:FindFirstChild("Placed") :: Folder
end

local overlapParams = OverlapParams.new()
overlapParams.FilterType = Enum.RaycastFilterType.Include

local function overlaps(plot: Model, cf: CFrame, size: Vector3): boolean
	overlapParams.FilterDescendantsInstances = { placedFolder(plot) }
	-- Shrink slightly so touching neighbours don't count as overlapping.
	local parts = workspace:GetPartBoundsInBox(cf * CFrame.new(0, size.Y / 2, 0), size - Vector3.new(0.1, 0.1, 0.1), overlapParams)
	return #parts > 0
end

local function countOf(plot: Model, id: string): (number, number)
	local same, total = 0, 0
	for _, m in placedFolder(plot):GetChildren() do
		total += 1
		if m:GetAttribute("ItemId") == id then
			same += 1
		end
	end
	return same, total
end

-- Builds the object. Used by both placing and loading. No validation here.
local function spawnObject(plot: Model, record: string): Model?
	local id, gx, gz, level, rot = GridMath.decode(record)
	local def = id and Defs[id]
	local template = id and templates:FindFirstChild(id)
	if not def or not template or not template:IsA("Model") or not gx or not gz or not level or not rot then
		return nil
	end
	local base = plot:FindFirstChild("Base") :: BasePart
	local model = template:Clone()
	model:PivotTo(GridMath.toWorld(base, def.footprint, gx, gz, level, rot))
	model:SetAttribute("ItemId", id)
	model:SetAttribute("Record", record)
	model.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
	for _, d in model:GetDescendants() do
		if d:IsA("BasePart") then
			d.Anchored = true
		end
	end
	model.Parent = placedFolder(plot)
	return model
end

type PlaceResult = { ok: boolean, reason: string? }

function PlacementService.place(player: Player, id: unknown, gx: unknown, gz: unknown, level: unknown, rot: unknown): PlaceResult
	-- 1) Types and ranges.
	if typeof(id) ~= "string" or typeof(gx) ~= "number" or typeof(gz) ~= "number"
		or typeof(level) ~= "number" or typeof(rot) ~= "number" then
		return { ok = false, reason = "bad" }
	end
	if gx % 1 ~= 0 or gz % 1 ~= 0 or level % 1 ~= 0 or rot % 1 ~= 0 or rot < 0 or rot > 3
		or level < 0 or level > MAX_LEVEL then
		return { ok = false, reason = "bad" }
	end
	local def = Defs[id]
	if not def then
		return { ok = false, reason = "unknown item" }
	end
	-- 2) Ownership.
	local plot = Plots.get(player)
	local profile = Profiles.get(player)
	if not plot or not profile then
		return { ok = false, reason = "no plot" }
	end
	local base = plot:FindFirstChild("Base") :: BasePart
	-- 3) Bounds.
	if not GridMath.inBounds(base, def.footprint, gx, gz, rot) then
		return { ok = false, reason = "outside plot" }
	end
	-- 4) Limits.
	local same, total = countOf(plot, id)
	if total >= MAX_OBJECTS then
		return { ok = false, reason = "plot full" }
	end
	if same >= def.maxPerPlot then
		return { ok = false, reason = "limit reached" }
	end
	-- 5) Overlap.
	local cf = GridMath.toWorld(base, def.footprint, gx, gz, level, rot)
	local fp = GridMath.rotatedFootprint(def.footprint, rot)
	-- Box in the item's own (rotated) space: footprint was already swapped, so use axis-aligned plot space.
	local plotSpaceCf = GridMath.origin(base) * CFrame.new(
		(gx + fp.X / 2) * GridMath.GRID, level * GridMath.LEVEL_HEIGHT, (gz + fp.Y / 2) * GridMath.GRID)
	local size = Vector3.new(fp.X * GridMath.GRID, def.height, fp.Y * GridMath.GRID)
	if overlaps(plot, plotSpaceCf, size) then
		return { ok = false, reason = "blocked" }
	end
	-- 6) Pay. trySpend must not yield.
	if not Currency.trySpend(player, def.cost) then
		return { ok = false, reason = "too expensive" }
	end
	-- 7) Place and record.
	local record = GridMath.encode(id, gx, gz, level, rot)
	local model = spawnObject(plot, record)
	if not model then
		Currency.refund(player, def.cost)
		return { ok = false, reason = "error" }
	end
	table.insert(profile.Data.plot.objects, record)
	profile.Data.plot.nextUndo = record
	local _ = cf -- cf used for analytics/logging if needed
	return { ok = true }
end

function PlacementService.remove(player: Player, record: unknown): PlaceResult
	if typeof(record) ~= "string" or #record > 64 then
		return { ok = false, reason = "bad" }
	end
	local plot = Plots.get(player)
	local profile = Profiles.get(player)
	if not plot or not profile then
		return { ok = false, reason = "no plot" }
	end
	local objects = profile.Data.plot.objects
	local index = table.find(objects, record)
	if not index then
		return { ok = false, reason = "not found" }
	end
	for _, m in placedFolder(plot):GetChildren() do
		if m:GetAttribute("Record") == record then
			m:Destroy()
			break
		end
	end
	table.remove(objects, index)
	local id = GridMath.decode(record)
	local def = id and Defs[id]
	if def then
		Currency.refund(player, math.floor(def.cost * 0.5)) -- 50% sell-back
	end
	return { ok = true }
end

-- Rebuild a saved plot after the player claims it. Spread work across frames.
function PlacementService.load(player: Player)
	local plot = Plots.get(player)
	local profile = Profiles.get(player)
	if not plot or not profile then
		return
	end
	local valid: { string } = {}
	for i, record in profile.Data.plot.objects do
		if spawnObject(plot, record) then
			table.insert(valid, record)
		end
		if i % 25 == 0 then
			task.wait() -- avoid a frame spike on big plots
		end
		if player.Parent == nil then
			return
		end
	end
	profile.Data.plot.objects = valid -- drop records whose item no longer exists
end

function PlacementService.clear(player: Player)
	local plot = Plots.get(player)
	if plot then
		placedFolder(plot):ClearAllChildren()
	end
end

remote.OnServerInvoke = function(player: Player, action: unknown, ...: unknown): PlaceResult
	-- Simple per-player cooldown: 8 actions per second.
	local now = os.clock()
	local last = (player:GetAttribute("LastPlace") :: number?) or 0
	if now - last < 0.125 then
		return { ok = false, reason = "slow down" }
	end
	player:SetAttribute("LastPlace", now)
	if action == "place" then
		return PlacementService.place(player, ...)
	elseif action == "remove" then
		return PlacementService.remove(player, ...)
	end
	return { ok = false, reason = "bad" }
end

Players.PlayerRemoving:Connect(PlacementService.clear)

return PlacementService
```

Notes on the server code:
- A `RemoteFunction` is fine here because the server never invokes the client and the result is needed for the UI ("blocked", "too expensive"). Keep handlers non-yielding so they return fast.
- `load` yields every 25 objects; the overlap check is not used on load (saved data was valid when placed). Invalid IDs are dropped so a removed item doesn't break the plot forever. If you prefer, refund dropped items instead.
- `GetPartBoundsInBox` checks against **parts** in the `Placed` folder. Make sure each placeable has at least one part covering its footprint (an invisible `Hitbox` part with `Transparency = 1`, `CanCollide = false`, `CanQuery = true`). Decorative children can have `CanQuery = false` to make queries cheaper.
- Storing the player's last-action time as an attribute is simple; a token bucket (see [[Remotes and Networking Patterns]]) is better for bursts.

### Client: ghost preview, snapping, rotation

```lua
--!strict
-- StarterPlayerScripts/PlacementClient.client.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local GridMath = require(ReplicatedStorage.Shared.GridMath)
local Defs = require(ReplicatedStorage.Shared.PlaceableDefs)
local remote = ReplicatedStorage.Remotes.Placement :: RemoteFunction
local previews = ReplicatedStorage:WaitForChild("PlaceablePreviews") :: Folder -- visual-only copies

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera

local active: { id: string, ghost: Model, rot: number, level: number, gx: number, gz: number, ok: boolean }? = nil
local plotBase: BasePart? = nil

local raycastParams = RaycastParams.new()
raycastParams.FilterType = Enum.RaycastFilterType.Exclude

local function setGhostColour(ghost: Model, ok: boolean)
	for _, d in ghost:GetDescendants() do
		if d:IsA("BasePart") then
			d.Transparency = 0.5
			d.Color = if ok then Color3.fromRGB(80, 220, 120) else Color3.fromRGB(230, 70, 70)
			d.CanCollide = false
			d.CanQuery = false
			d.CanTouch = false
			d.Anchored = true
		end
	end
end

local function screenPoint(): Vector2
	-- Touch and gamepad aim from the screen centre; mouse aims from the cursor.
	if UserInputService.PreferredInput == Enum.PreferredInput.KeyboardAndMouse then
		return UserInputService:GetMouseLocation()
	end
	return camera.ViewportSize / 2
end

local function update()
	local a = active
	local base = plotBase
	if not a or not base then
		return
	end
	local p = screenPoint()
	local ray = camera:ViewportPointToRay(p.X, p.Y)
	raycastParams.FilterDescendantsInstances = { a.ghost, player.Character :: Instance }
	local hit = workspace:Raycast(ray.Origin, ray.Direction * 500, raycastParams)
	if not hit then
		return
	end
	local def = Defs[a.id]
	local gx, gz = GridMath.toCell(base, def.footprint, a.rot, hit.Position)
	a.gx, a.gz = gx, gz
	a.ok = GridMath.inBounds(base, def.footprint, gx, gz, a.rot)
	a.ghost:PivotTo(GridMath.toWorld(base, def.footprint, gx, gz, a.level, a.rot))
	setGhostColour(a.ghost, a.ok)
end

local PlacementClient = {}

function PlacementClient.start(id: string, base: BasePart)
	PlacementClient.stop()
	local template = previews:FindFirstChild(id)
	if not template or not template:IsA("Model") then
		return
	end
	local ghost = template:Clone()
	ghost.Parent = workspace
	plotBase = base
	active = { id = id, ghost = ghost, rot = 0, level = 0, gx = 0, gz = 0, ok = false }
	RunService:BindToRenderStep("PlacementPreview", Enum.RenderPriority.Camera.Value + 1, update)
end

function PlacementClient.stop()
	RunService:UnbindFromRenderStep("PlacementPreview")
	if active then
		active.ghost:Destroy()
		active = nil
	end
end

function PlacementClient.rotate(step: number)
	if active then
		active.rot = (active.rot + step) % 4
	end
end

function PlacementClient.confirm(): string?
	local a = active
	if not a or not a.ok then
		return "blocked"
	end
	local result = remote:InvokeServer("place", a.id, a.gx, a.gz, a.level, a.rot)
	if result.ok then
		return nil -- keep placing the same item (common in builders); call stop() to exit
	end
	return result.reason
end

-- PC controls. Gamepad/touch: bind the same functions to actions/buttons.
UserInputService.InputBegan:Connect(function(input, processed)
	if processed or not active then
		return
	end
	if input.KeyCode == Enum.KeyCode.R then
		PlacementClient.rotate(1)
	elseif input.KeyCode == Enum.KeyCode.Q or input.KeyCode == Enum.KeyCode.Escape then
		PlacementClient.stop()
	elseif input.UserInputType == Enum.UserInputType.MouseButton1 then
		local reason = PlacementClient.confirm()
		if reason then
			-- Show a toast with `reason` and play an error sound.
		end
	end
end)

return PlacementClient
```

The ghost only checks bounds locally; overlap and money are server checks, and the server's `reason` comes back for the toast. If you want the ghost to go red on overlap too, run the same `GetPartBoundsInBox` on the client against the replicated `Placed` folder — it's a UX hint, not security.

`PlaceablePreviews` in `ReplicatedStorage` should be stripped-down visual copies (no scripts, no hitboxes). Keep real templates in `ServerStorage` so exploiters can't spawn the server models.

## Controls per device

| Device | Move | Rotate | Place | Cancel | Notes |
|---|---|---|---|---|---|
| PC | Mouse cursor | R (Shift+R reverse) | Left click | Q / Esc | Hold click + drag to paint rows (optional) |
| Gamepad | Right stick moves camera; ghost at screen centre | LB / RB | A (`ButtonA`) | B | Show a centre reticle |
| Touch | Drag camera; ghost at centre | On-screen ↻ button | On-screen ✓ button (big, bottom-right) | ✕ button | Never place on tap-anywhere; accidental taps are common |
| All | — | — | — | — | Build mode switches camera to a higher angle and disables jump/attack actions |

Wire these through one set of actions with the Input Action System ([[Cross-Device Input with the Input Action System in Roblox]]): a `BuildContext` with higher priority and `Sink = true` takes over while build mode is open, then disables on exit.

## Performance and limits

| Item | Starting budget | Why |
|---|---|---|
| Objects per plot | 150–400 | Save size, load time, server memory |
| Parts per object | ≤ 10 (merge or use one `MeshPart`) | 8 plots × 300 objects × 10 = 24,000 parts per server |
| Load speed | ~25 objects per frame | Avoid server frame spikes when players join together |
| Streaming | `StreamingEnabled` on; plot models `Atomic` | Phones only load nearby plots ([[Performance, Streaming and Mobile]]) |
| Collisions | `CanTouch = false`, `CanQuery = false` on decor; one hitbox per object | Physics and query cost scales with parts |
| Lights | Cap `PointLight`s per plot (e.g. 20) | Lights are expensive on mobile |
| Unanchored items | None by default | Physics on hundreds of player objects lags the server |

## Decision guide

| Question | If yes | If no |
|---|---|---|
| Can players see each other's builds? | Load all plots; stream by distance | Load only the owner's plot (private servers, instanced housing) |
| Do builds need to persist? | Profile `plot.objects` as above | Clear on leave; no save cost |
| Do players share a plot (co-op base)? | Store the build under the plot owner's profile; give helpers a permission list | Owner-only placement |
| Can objects stack (shelf on table)? | Add snap points and a `parent` field to records | Ground-only with `level` floors |
| Will plots be visited when the owner is offline? | Load from DataStore read-only (`GetAsync`) into a visitor server; never write | Only live plots |
| Do you sell placeables for Robux? | Grant ownership of the *item type* (unlock) in `ProcessReceipt`; placement stays in-game | Currency only |

## What great looks like

| Area | Quality bar |
|---|---|
| Authority | Server computes every CFrame from grid coordinates; the client never sends a CFrame or Position |
| Validation | Out-of-plot, overlapping, over-limit and unaffordable placements are all rejected with a reason string; fuzzing the remote with random numbers places nothing invalid |
| Persistence | Saves are plot-relative; leaving and joining on a different plot restores an identical layout; save under 20 KB for a full plot |
| Feel | Ghost snaps within one frame, red/green feedback, rotate animates in 0.1 s, place plays a sound + small scale pop ([[Game Feel and Juice]]) |
| Devices | Full build loop works on phone, gamepad and PC; touch uses confirm buttons, never tap-to-place |
| Performance | A server with 8 full plots stays above 55 server FPS; joining spreads load over frames |
| Ops | Removal is undoable for 1 action; a "reset plot" refunds everything; admin can view a player's plot record ([[Admin, Moderation and Reporting Tools]]) |

## Worked example: decorating pets' pens in the simulator

The simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] gives each player a pen (plot) where their equipped pets wander. This adds decorations that boost pet happiness.

1. **Plot.** The existing claim system already assigns a `Pen` model per player. Add a 64×64 stud `Base` and a `Placed` folder. With `GRID = 4`, that is a 16×16 cell grid.
2. **Defs.** Six decorations (`Bed`, `Bowl`, `Toy_Ball`, `Tree`, `Fountain`, `Arch`) with costs 100–5,000 coins and `maxPerPlot` 1–8. The fountain is 3×3, so rotation doesn't matter but still uses the same code.
3. **Effect.** Each decoration has a `happiness` value. A server function sums the values of the player's `plot.objects` (decode, look up def) and caches the total; coin income is multiplied by `1 + min(total, 50) / 100` (max +50%). The cap stops "spam 300 bowls" strategies; `maxPerPlot` does too.
4. **Edit mode.** A "Decorate" button opens build mode: camera moves to a top-down angle over the pen, pets keep wandering (they use `PathfindingService` around anchored hitboxes; see [[NPCs, Pathfinding and AI Behaviour]]).
5. **Save.** `plot.objects` is part of the existing profile. A full 16×16 pen with 60 items is under 1.5 KB.
6. **Rebirth.** Decorations **survive** rebirth (they are cosmetic progress). Write this choice in the rebirth function's comment so it isn't "fixed" later.
7. **Tests.** Fire `Placement:InvokeServer("place", "Fountain", 15, 15, 0, 0)` from the command bar (out of bounds: 15 + 3 > 16 → rejected); place two bowls on the same cell (second "blocked"); rejoin on a different pen (layout identical).

## Second worked example: a web floor planner (TypeScript, canvas)

The same grid model works for a SaaS floor planner (office desks, event seating) in the browser. The server is the authority for saved layouts; the client snaps and previews.

Not run — check before use.

```ts
// grid.ts — shared by browser and Node API
export const GRID = 50; // px per cell at zoom 1
export type Rot = 0 | 1 | 2 | 3;
export interface Def { id: string; w: number; h: number; maxPerRoom: number }
export interface Placed { id: string; gx: number; gz: number; rot: Rot }

export const DEFS: Record<string, Def> = {
  desk: { id: "desk", w: 2, h: 1, maxPerRoom: 40 },
  meetingTable: { id: "meetingTable", w: 3, h: 2, maxPerRoom: 4 },
};

export function footprint(def: Def, rot: Rot) {
  return rot % 2 === 1 ? { w: def.h, h: def.w } : { w: def.w, h: def.h };
}

export function cellsOf(p: Placed): string[] {
  const def = DEFS[p.id];
  const fp = footprint(def, p.rot);
  const out: string[] = [];
  for (let x = 0; x < fp.w; x++) for (let z = 0; z < fp.h; z++) out.push(`${p.gx + x},${p.gz + z}`);
  return out;
}

// Server-side validation of a whole layout (run on save; never trust the client).
export function validateLayout(items: unknown, roomW: number, roomH: number): Placed[] {
  if (!Array.isArray(items) || items.length > 500) throw new Error("bad layout");
  const used = new Set<string>();
  const counts = new Map<string, number>();
  const clean: Placed[] = [];
  for (const raw of items) {
    const { id, gx, gz, rot } = raw as Record<string, unknown>;
    if (typeof id !== "string" || !(id in DEFS)) throw new Error("unknown item");
    if (![gx, gz].every((n) => Number.isInteger(n))) throw new Error("bad cell");
    if (![0, 1, 2, 3].includes(rot as number)) throw new Error("bad rot");
    const p: Placed = { id, gx: gx as number, gz: gz as number, rot: rot as Rot };
    const fp = footprint(DEFS[id], p.rot);
    if (p.gx < 0 || p.gz < 0 || p.gx + fp.w > roomW || p.gz + fp.h > roomH) throw new Error("out of room");
    const n = (counts.get(id) ?? 0) + 1;
    if (n > DEFS[id].maxPerRoom) throw new Error("too many " + id);
    counts.set(id, n);
    for (const c of cellsOf(p)) {
      if (used.has(c)) throw new Error("overlap at " + c);
      used.add(c);
    }
    clean.push(p);
  }
  return clean;
}
```

In the browser, the pointer position divided by `GRID * zoom` gives the cell (same rounding as `GridMath.toCell`), `R` rotates, and the ghost turns red when any of its cells is in the client's `used` set. The API route calls `validateLayout` and stores the cleaned array as JSON. Occupancy-by-cell (a `Set` of `"x,z"`) is simpler than bounding boxes and is exact on a grid; the Roblox version uses `GetPartBoundsInBox` because objects can have odd shapes and multiple levels.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Client sends `CFrame` or `Position` to place | Exploiters place anywhere, inside walls, other plots | Send grid cell + rotation index; server computes CFrame |
| Saving world CFrames | Layout breaks when the player gets a different plot | Save plot-relative grid coordinates |
| Overlap check against the whole workspace | Players, pets and terrain block placement | `OverlapParams` with `Include` on the plot's `Placed` folder |
| Cloning templates from `ReplicatedStorage` on the server | Exploiters can see and copy them; scripts inside run on clients | Real templates in `ServerStorage`; visual previews in `ReplicatedStorage` |
| Charging after placing with a yield in between | Money check races; double placement for one payment | Non-yielding `trySpend` before spawn; refund on failure |
| Loading 300 objects in one frame | Server hitch, everyone lags on join | Yield every ~25 objects |
| Tap-to-place on mobile | Accidental placements, angry players | Explicit confirm button |
| Unanchored placed parts | Physics cost and items falling through floors | Anchor everything placed unless physics is the point |
| `math.floor` vs rounding mismatch between client and server | Ghost and final object differ by one cell | Share `GridMath` between both |

## FAQ

**Q: Grid size — 1, 2, 4 or 8 studs?**
4 for most games (default avatar is ~5 studs tall, so 4-stud cells feel natural). 1–2 for interior decorating. 8 for tycoon machines. Pick once; changing grid size later needs a migration of every save.

**Q: How do I support walls on cell edges?**
Use a second grid of edges: an edge is `(gx, gz, side)` where side is 0 (north) or 1 (west). Walls store edges, furniture stores cells. Survival builders also use **snap points** (attachments named `Snap`) and validate that a new piece's snap matches an existing one.

**Q: Can I let friends build on my plot?**
Yes: keep a `builders = { [userId] = true }` list on the owner's plot. Server checks `Plots.ownerOf(plot) == player or builders[player.UserId]`. All objects still save to the owner's profile. Clear permissions when the owner leaves.

**Q: How do visitors see a plot when the owner is offline?**
A "visit" server reads the owner's profile with a plain `GetAsync` (no session lock, read-only), spawns the objects, and never writes. ProfileStore has a view-only read for this; check its docs.

**Q: How do I do undo?**
Keep the last N records the player placed in a server-side list (not saved). Undo = `remove(lastRecord)` with a full refund instead of 50%. One level of undo covers most mistakes.

**Q: My plot model is rotated 90° on some spawn points. Does the maths still work?**
Yes. `GridMath.origin` uses `base.CFrame`, so every computation is in plot space. That's the main reason to use plot-relative coordinates.

**Q: Free placement (any angle)?**
Store `x, z` as floats rounded to 0.1 studs and yaw in degrees rounded to 5°. Overlap still uses `GetPartBoundsInBox` with the rotated CFrame (a box can be rotated). Expect more exploit surface (tiny gaps, clipping through walls); add a minimum distance to walls.

## Pitfalls
- **Plot ownership not cleared on leave.** Clear the plot (destroy `Placed` children) and the owner mapping in `PlayerRemoving`; otherwise the next player inherits objects.
- **Saving during build spam.** Don't save on every placement; the profile autosave handles it. Save immediately only after Robux-related changes.
- **Deleted item types.** Removing a def from code breaks old records; the `load` above drops them. Prefer marking defs `retired = true` (not buyable, still loadable).
- **Plot size changes.** Shrinking a plot leaves objects out of bounds; on load, drop or refund out-of-bounds records.
- **Overlap epsilon.** Without shrinking the query box slightly, objects in neighbouring cells count as touching.
- **Ghost raycast hitting the ghost.** Exclude the ghost and character from the raycast.
- **Build mode and combat.** Disable attack and tool actions in build mode or players hit things while placing.

## Unverified / changes fast
- `UserInputService.PreferredInput` (values `Touch`, `Gamepad`, `KeyboardAndMouse`) confirmed on the class page 2026-12-01; behaviour with hybrid devices (tablet + keyboard) **unverified**.
- `ModelStreamingMode` values and their best use per object type — check [[Performance, Streaming and Mobile]] and the current docs.
- ProfileStore's read-only view API name — check the ProfileStore docs.
- Part budgets and objects-per-plot numbers are starting points from general Roblox performance practice, not measured for this code.

## Real-world references
- Tycoon and tower-defense placement design: [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]].
- Plot claiming and capped offline income in trend games: [[Making a Roblox Trend Game Fast]].
- Roleplay housing and moderation of player builds: [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]] and [[Admin, Moderation and Reporting Tools]].
- Tower placement validation in an exploit context: [[Common Roblox Exploits and How to Stop Them]].
- Grid and spatial algorithms: [[Algorithms for Games - Movement, Space and AI]] and [[Tilemaps and Level Design Workflow]].

## Sources
- `WorldRoot:GetPartBoundsInBox` and `OverlapParams`: https://create.roblox.com/docs/reference/engine/classes/WorldRoot (from knowledge; not re-fetched 2026-12-01)
- `PVInstance:PivotTo`: https://create.roblox.com/docs/reference/engine/classes/PVInstance (from knowledge)
- `UserInputService.PreferredInput`: https://create.roblox.com/docs/reference/engine/classes/UserInputService (checked 2026-12-01)
- Streaming and `ModelStreamingMode`: https://create.roblox.com/docs/workspace/streaming (from knowledge; see [[Performance, Streaming and Mobile]] for the checked default)

## Related
- [[Inventory, Tools and Hotbars in Roblox]] · [[Cross-Device Input with the Input Action System in Roblox]]
- [[Client-Server Architecture and Remote Security]] · [[Remotes and Networking Patterns]] · [[DataStores, Session Locking and ProfileStore]]
- [[Building, Terrain and Lighting Workflow]] · [[Performance, Streaming and Mobile]]
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] · [[Common Roblox Exploits and How to Stop Them]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] · [[Roblox Development MOC]]
