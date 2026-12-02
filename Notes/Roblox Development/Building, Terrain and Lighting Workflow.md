---
created: 2026-11-28
updated: 2026-12-02
verified: 2026-11-28
tags: [roblox, building, terrain, lighting, materials, performance]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "World-building on Roblox from blockout to ship: parts vs meshes, the Terrain editor and Terrain API (Fill*, ReadVoxels/WriteVoxels), materials, MaterialVariants and SurfaceAppearance, Unified Lighting (LightingStyle + PrioritizeLightingQuality, which replaced Lighting.Technology in July 2025), Atmosphere, Sky, post-effects, and concrete performance budgets, with strict-Luau procedural terrain and a lighting preset switcher."
use-when: ["building a map, lobby or open world in Roblox Studio", "generating or editing terrain from code", "setting up lighting, atmosphere and post-processing for a mood", "making custom materials with MaterialVariant or SurfaceAppearance", "fixing a map that lags on phones"]
stack: [roblox, luau]
level: intermediate
---

# Building, Terrain and Lighting Workflow

> [!summary] TL;DR
> - Work in passes: **blockout (grey parts) → playtest → art pass (meshes, materials) → lighting → optimisation**. Don't light or detail a layout you haven't playtested.
> - `Lighting.Technology` is gone from the UI: since **23 Jul 2025 (Unified Lighting)** you set **`LightingStyle`** (`Realistic` or `Soft`) and **`PrioritizeLightingQuality`**. Old Future = Realistic + Enabled; ShadowMap = Soft + Enabled; Voxel = Soft + Disabled. Neither is scriptable.
> - Mood comes mostly from **`Atmosphere` + `Sky` + `ColorCorrectionEffect` + a little `BloomEffect`**, not from dozens of lights.
> - Custom looks: **`MaterialVariant`** in `MaterialService` (tiling PBR for parts and terrain) or **`SurfaceAppearance`** on a `MeshPart` (unique PBR texture for one mesh).
> - Performance budget for a phone-friendly map: think in **draw calls and unique assets**, not parts alone. Reuse meshes, turn off `CastShadow` on small things, use `StreamingEnabled`, keep shadow-casting local lights few.

## Use this note when
- You're building or reworking any map, from an obby to an open world.
- You want terrain generated from code (islands, caves, procedural levels).
- The game looks flat, too dark, too bright, or different on phones.
- Read instead: [[Performance, Streaming and Mobile]] for profiling and streaming code; [[3D Modelling & Blender for Roblox]] for making meshes; [[Procedural Generation Recipes]] for generation algorithms; [[Shaders and VFX Basics]] for effects concepts.

## Building pipeline

| Pass | Goal | Tools |
|---|---|---|
| 1. Blockout | Scale, routes, sightlines, timing | Plain parts, one colour per gameplay purpose, `Model` per zone |
| 2. Playtest | Is it fun to move through? | Team Test with friends; time how long routes take |
| 3. Kit build | Reusable pieces (walls, floors, props) | Blender meshes or part kits as packages ([[3D Modelling & Blender for Roblox]]) |
| 4. Art pass | Replace blockout with kit, materials, terrain | MaterialVariants, SurfaceAppearance, terrain tools |
| 5. Lighting | Mood and readability | Lighting, Atmosphere, Sky, post-effects |
| 6. Optimise | Hit device budgets | MicroProfiler, Render stats (Shift+F2), streaming |

Studio habits:
- Use **Packages** for repeated kit pieces so one edit updates every copy.
- Use **Collision groups** and `CanQuery`/`CanTouch` off for decoration.
- Set grid snap (e.g. 1 stud move, 15° rotate) and keep pieces on the grid so seams line up.
- Name and group by zone (`Map/Spawn`, `Map/Forest`) — streaming and debugging get easier.
- Unique scale reference: a default character is about 5 studs tall; doors ~8 studs high, corridors ≥ 6 studs wide for groups.

## Parts, meshes and unions

| Choice | Good | Bad |
|---|---|---|
| `Part` | Cheap, instanced well, easy to edit | Boxy looks; lots of parts = lots of instances |
| `MeshPart` | Best looks per triangle; reused meshes batch well | Needs Blender work; `CollisionFidelity` matters |
| `UnionOperation` (CSG) | Quick shapes in Studio | Can be heavy, collision quirks; convert hot ones to meshes |
| Terrain | Big organic ground, water, caves | Less control over fine shapes; voxel memory |

`MeshPart` settings: `CollisionFidelity` = `Box` for decoration you can walk past, `Hull` for simple solids, `Default`/`PreciseConvexDecomposition` only where needed. `RenderFidelity` = `Automatic` for LOD. `DoubleSided` costs extra.

## Terrain

### Editor tools (Terrain Editor, Home/Model tab)
- **Create:** Generate (biomes, size, seed), Import (heightmap + colour map), Fill, Sea Level.
- **Edit:** Draw/Add, Subtract, Grow, Erode, Smooth, Flatten, Paint, Replace, Sea level.
- Brush settings: shape (sphere, cube, cylinder), size, strength, pivot, "ignore water", plane lock.
- Import heightmaps from tools like Gaea or World Machine; 16-bit greyscale PNGs give smooth slopes.

### Terrain API

| Method | Use |
|---|---|
| `Terrain:FillBlock(cframe, size, material)` | Boxes of material (floors, plateaus) |
| `Terrain:FillBall(center, radius, material)` | Hills, blobs, cave carving with `Air` |
| `Terrain:FillCylinder(cframe, height, radius, material)` | Pillars, pools |
| `Terrain:FillWedge(cframe, size, material)` | Ramps |
| `Terrain:FillRegion(region, resolution, material)` | Big aligned areas (resolution 4) |
| `Terrain:ReadVoxels(region, 4)` / `WriteVoxels(region, 4, materials, occupancies)` | Bulk generation; occupancy 0–1 per 4-stud voxel |
| `Terrain:ReadVoxelChannels` / `WriteVoxelChannels` | Also handles `LiquidOccupancy` (water + solid in one voxel) |
| `Terrain:ReplaceMaterial(region, 4, from, to)` | Snow everything, seasons |
| `Terrain:Clear()` | Wipe |
| `Terrain:CopyRegion` / `PasteRegion` | Stamp saved chunks |
| `Terrain:SetMaterialColor(material, color)` | Recolour a terrain material globally |

Terrain properties: `WaterColor`, `WaterReflectance`, `WaterTransparency`, `WaterWaveSize`, `WaterWaveSpeed`, `Decoration` (animated grass on `Grass` material). `Clouds` instances go under `Terrain`.

Regions must be aligned to the 4-stud grid: `Region3.new(min, max):ExpandToGrid(4)`. `WriteVoxels` arrays are 3D: `[x][y][z]`.

## Materials

| Tool | What | When |
|---|---|---|
| Built-in materials | ~40 (`Plastic`, `SmoothPlastic`, `Wood`, `Concrete`, `Grass`, `Brick`, `Neon`, `Glass`…) | Fast and cheap; consistent style |
| `MaterialVariant` | Your own PBR set (`ColorMap`, `NormalMap`, `MetalnessMap`, `RoughnessMap`), `BaseMaterial`, `StudsPerTile`, `Pattern` (Regular/Organic) | Custom tiling looks; works on terrain too |
| `MaterialService` overrides | Set `MaterialService.[Material]Name` to a variant name (e.g. override all `Grass`) | Restyle the whole game in one place |
| `SurfaceAppearance` | Unique PBR textures on one `MeshPart`; `AlphaMode`, `Color` tint | Hero props, characters, baked detail |
| `Texture` / `Decal` | Image on a face | Signs, posters, simple tiling |

Texture tips: 1024×1024 is the usual max per map (**unverified** for 2026 caps); reuse the same textures across many meshes; trim sheets save memory.

## Lighting (Unified Lighting)

`Lighting` properties that matter most:

| Property | Notes |
|---|---|
| `LightingStyle` | `Realistic` (Future-style per-pixel lights and shadows) or `Soft` (ShadowMap-like). Not scriptable |
| `PrioritizeLightingQuality` | `Enabled` keeps lighting quality and cuts draw distance etc. first on weak devices; `Disabled` cuts lighting first. Not scriptable |
| `ClockTime`, `GeographicLatitude` | Sun position; animate `ClockTime` for day/night |
| `Brightness`, `ExposureCompensation` | Overall light; keep `Brightness` ~2–3 and adjust exposure |
| `Ambient`, `OutdoorAmbient` | Shadow fill colours; dark values = more contrast |
| `EnvironmentDiffuseScale`, `EnvironmentSpecularScale` | How much the sky lights and reflects on PBR; raise for realistic metal |
| `ShadowSoftness`, `GlobalShadows` | Shadow look |

Children of `Lighting`:
- `Atmosphere` — `Density` (0.3–0.4 typical), `Offset`, `Color`, `Decay`, `Glare`, `Haze`. Gives distance fog and sky blending.
- `Sky` — skybox faces, `SunTextureId`, `MoonTextureId`, `StarCount`, `CelestialBodiesShown`.
- Post-effects: `ColorCorrectionEffect` (`Brightness`, `Contrast`, `Saturation`, `TintColor`), `BloomEffect` (`Intensity`, `Size`, `Threshold`), `SunRaysEffect`, `DepthOfFieldEffect`, `BlurEffect`. A newer `ColorGradingEffect` (tone-mapper choice) is **unverified** — check the class list.

Local lights: `PointLight`, `SpotLight`, `SurfaceLight` with `Brightness`, `Range`, `Shadows`. Under `Realistic`, only a limited number of shadow-casting lights render at once near the camera; keep `Shadows` on only for key lights.

### Mood presets (starting values)

| Mood | ClockTime | Atmosphere | ColorCorrection | Notes |
|---|---|---|---|---|
| Bright simulator | 14 | Density 0.25, Haze 0 | Saturation 0.15, Contrast 0.05 | Light `OutdoorAmbient`, small bloom |
| Cosy evening | 17.6 | Density 0.35, Color warm orange, Glare 0.5 | TintColor slightly warm | Sun low; warm point lights |
| Horror forest | 0–1 | Density 0.55, Haze 2, dark Color | Saturation −0.3, Brightness −0.05 | Low `Ambient`, flashlight `SpotLight` with shadows |
| Underwater / toxic | 12 | Density 0.6, tinted Color | Strong TintColor | Fog hides draw distance — good for phones |

## Performance budgets

Guide numbers for a map that runs well on a mid-range phone (community rules of thumb, **unverified** as official limits):

| Item | Target |
|---|---|
| Visible draw calls | Under ~1,500 (check Render stats) |
| Unique meshes in view | Keep low; reuse meshes so they instance |
| Triangles per mesh prop | Hundreds to a few thousand; heroes up to ~10k |
| Shadow-casting local lights near the player | A handful |
| Client memory | Aim under ~1.5 GB on phones; watch the Developer Console Memory tab |
| Physics parts unanchored | Only what moves; anchor everything else |

Fixes: `CastShadow = false` on small props, `StreamingEnabled` with `ModelStreamingMode` per model ([[Performance, Streaming and Mobile]]), merge tiny decorative parts into meshes, lower `Atmosphere` density only if you also add view distance budget, avoid transparent overlapping parts (overdraw), limit `ParticleEmitter` `Rate`.

## Code

Procedural island with the Terrain API (server, run once at startup or from the command bar).

Not run — check before use.

```lua
--!strict
-- ServerScriptService/IslandGenerator.luau
local Terrain = workspace.Terrain

export type IslandConfig = {
	seed: number,
	radius: number,        -- studs
	maxHeight: number,     -- studs
	seaLevel: number,      -- studs (Y)
}

local VOXEL = 4

local function heightAt(x: number, z: number, cfg: IslandConfig): number
	local dist = math.sqrt(x * x + z * z) / cfg.radius
	local falloff = math.clamp(1 - dist * dist, 0, 1)
	local n = math.noise(x / 120, z / 120, cfg.seed) * 0.6
		+ math.noise(x / 40, z / 40, cfg.seed + 1) * 0.25
	return cfg.seaLevel - 8 + (falloff * (0.6 + n)) * cfg.maxHeight
end

local function generate(cfg: IslandConfig)
	local r = cfg.radius
	local minY = cfg.seaLevel - 24
	local maxY = cfg.seaLevel + cfg.maxHeight + 8
	local region = Region3.new(Vector3.new(-r, minY, -r), Vector3.new(r, maxY, r)):ExpandToGrid(VOXEL)
	local size = region.Size / VOXEL
	local sx, sy, sz = math.round(size.X), math.round(size.Y), math.round(size.Z)
	local origin = region.CFrame.Position - region.Size / 2

	local materials: { { { Enum.Material } } } = table.create(sx)
	local occupancy: { { { number } } } = table.create(sx)

	for ix = 1, sx do
		local matX: { { Enum.Material } } = table.create(sy)
		local occX: { { number } } = table.create(sy)
		for iy = 1, sy do
			matX[iy] = table.create(sz, Enum.Material.Air)
			occX[iy] = table.create(sz, 0)
		end
		materials[ix], occupancy[ix] = matX, occX

		for iz = 1, sz do
			local wx = origin.X + (ix - 0.5) * VOXEL
			local wz = origin.Z + (iz - 0.5) * VOXEL
			local h = heightAt(wx, wz, cfg)
			for iy = 1, sy do
				local wy = origin.Y + (iy - 0.5) * VOXEL
				if wy <= h then
					local depth = h - wy
					matX[iy][iz] = if h < cfg.seaLevel + 2 then Enum.Material.Sand
						elseif depth > 10 then Enum.Material.Rock
						elseif h > cfg.seaLevel + cfg.maxHeight * 0.75 then Enum.Material.Snow
						else Enum.Material.Grass
					occX[iy][iz] = math.clamp((h - wy) / VOXEL + 0.5, 0, 1)
				elseif wy <= cfg.seaLevel then
					matX[iy][iz] = Enum.Material.Water
					occX[iy][iz] = 1
				end
			end
		end
		if ix % 16 == 0 then task.wait() end -- yield so the server doesn't freeze
	end

	Terrain:WriteVoxels(region, VOXEL, materials, occupancy)
end

return { generate = generate }
```

Day/night and zone mood switcher (server sets `ClockTime`; clients tween post-effects for their own zone).

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/ZoneLighting.client.luau
local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")

type Preset = { density: number, haze: number, color: Color3, saturation: number, tint: Color3 }
local PRESETS: { [string]: Preset } = {
	Meadow = { density = 0.25, haze = 0, color = Color3.fromHex("C7D7E6"), saturation = 0.15, tint = Color3.new(1, 1, 1) },
	Forest = { density = 0.55, haze = 2, color = Color3.fromHex("2B3A33"), saturation = -0.3, tint = Color3.fromHex("CFE3D6") },
}

local atmosphere = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere")
atmosphere.Parent = Lighting
local cc = Lighting:FindFirstChildOfClass("ColorCorrectionEffect") or Instance.new("ColorCorrectionEffect")
cc.Parent = Lighting

local function apply(name: string)
	local p = PRESETS[name]
	if not p then return end
	local info = TweenInfo.new(2, Enum.EasingStyle.Sine)
	TweenService:Create(atmosphere, info, { Density = p.density, Haze = p.haze, Color = p.color }):Play()
	TweenService:Create(cc, info, { Saturation = p.saturation, TintColor = p.tint }):Play()
end

-- Zones are parts tagged "LightingZone" with a string attribute "Preset".
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local current = ""
task.spawn(function()
	while true do
		task.wait(0.5)
		local character = Players.LocalPlayer.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then
			for _, zone in CollectionService:GetTagged("LightingZone") do
				if zone:IsA("BasePart") then
					local rel = zone.CFrame:PointToObjectSpace(root.Position)
					local half = zone.Size / 2
					if math.abs(rel.X) <= half.X and math.abs(rel.Y) <= half.Y and math.abs(rel.Z) <= half.Z then
						local preset = zone:GetAttribute("Preset")
						if typeof(preset) == "string" and preset ~= current then
							current = preset
							apply(preset)
						end
						break
					end
				end
			end
		end
	end
end)
```

## Decision guide

| If… | Then |
|---|---|
| Stylised simulator or obby | `LightingStyle = Soft`, built-in materials, bright Atmosphere, low shadows |
| Horror, realistic or showcase | `Realistic` + `PrioritizeLightingQuality = Enabled`, PBR, few strong lights |
| Big open world for phones | `Soft`, fog via Atmosphere, streaming, mesh reuse |
| Organic ground, caves, water | Terrain |
| Precise platforms, buildings | Parts and meshes |
| Same look in many places | MaterialVariant or MaterialService override |
| One unique hero object | SurfaceAppearance |

## Checklist
- [ ] Layout playtested before art pass.
- [ ] Kit pieces are packages; meshes reused.
- [ ] Decoration: `CanCollide`, `CanTouch`, `CanQuery` off where possible; `CastShadow` off on small props.
- [ ] Collision fidelity set per mesh.
- [ ] `LightingStyle` and `PrioritizeLightingQuality` chosen on purpose.
- [ ] Atmosphere + Sky + ColorCorrection tuned; bloom subtle.
- [ ] Draw calls and memory checked on a real phone.
- [ ] Streaming on for large maps; spawn area loads fast.

## Deeper details (as of 2026-11)

### Streaming settings that shape how you build
`Workspace.StreamingEnabled` is on by default for new places. The properties that change how you lay out a map:

| Property | Default (new places) | What it means for building |
|---|---|---|
| `StreamingMinRadius` | 64 studs | Always loaded around the player. Keep spawn, the hatch area and shops inside this when the player is at them |
| `StreamingTargetRadius` | 1024 studs | Where the client tries to keep content loaded if memory allows |
| `StreamOutBehavior` | `Default` / `LowMemory` / `Opportunistic` | `Opportunistic` streams out distant parts even when memory is fine — cuts memory on phones |
| `StreamingIntegrityMode` | `Default` / `PauseOutsideLoadedArea` / `MinimumRadiusPause` | Pause the player at the edge of loaded content so they don't fall through ungenerated floor |
| `Model.ModelStreamingMode` | `Default` | `Atomic` (whole model or nothing), `Persistent` (always loaded, use sparingly), `PersistentPerPlayer` (persistent for chosen players via `AddPersistentPlayer`), `Nonatomic` |
| `Model.LevelOfDetail` | `Automatic`/`Disabled` | `StreamingMesh` renders a low-poly imposter of the model when it is streamed out — good for landmarks you see from far away |

Build rules that follow from this: group a building into one `Model` (so it streams as a unit); never put a remote-critical part (a plot sign the client must click) in a model that can stream out without the client code handling `nil`; use `WaitForChild` with a timeout or `Player:RequestStreamAroundAsync(position, timeout)` before teleporting a player into a new area.

### Mesh and asset limits
- Mesh upload limit: **20,000 triangles per mesh** (raised from 10,000 in 2022). Split anything bigger. Avatar items have separate, stricter budgets ([[Avatars, Character Customisation and Layered Clothing]]).
- Place-wide there is no hard part limit, but every `BasePart` costs memory and replication. Rough guide: under ~10,000 parts in view on phones (**unverified** rule of thumb).
- Images: 1024×1024 is the long-standing max for decals/textures in places; avatar items gained 2048×2048 maps in 2026 (DevForum post on higher texture resolutions). Whether place textures also got 2k — **unverified**.
- `MeshPart.RenderFidelity`: `Automatic` lets the engine swap LODs by distance; `Precise` forces full detail always (only for hero props near the camera); `Performance` uses lower LODs earlier.
- `Part`s with identical size/material/colour batch better than many different ones; `MeshPart`s that share one `MeshId` and `TextureID` instance best.

### Terrain limits and edge cases
- Voxels are 4×4×4 studs. `ReadVoxels`/`WriteVoxels` regions must be grid-aligned and have a voxel-count cap per call (about 4 million voxels — **unverified** exact number); chunk big generations into 64×64×64-voxel blocks.
- `WriteVoxels` is server-side for replicated terrain; client-side terrain edits are local only.
- `Terrain:FillBall` etc. round to voxels, so very small shapes (< 4 studs) look blobby or vanish.
- Water is a material, not a separate object. `Terrain.WaterWaveSize = 0` stops the "moving water" look for stylised games.
- Terrain grass `Decoration` costs GPU on phones; turn it off for wide flat areas or simulator lobbies.
- `Terrain:SmoothRegion` does not exist — smoothing is an editor tool only. In code, smoothing means writing fractional occupancy values.

### Lighting edge cases
- `Lighting.Technology` still exists as a property in the API dump but is **deprecated** — it is mapped to `LightingStyle`/`PrioritizeLightingQuality` and scripts that set it do nothing useful. Read-only scripts that check it may still work.
- `ClockTime` is replicated from the server. If the client sets it, only that client sees it — fine for a cut-scene, wrong for a shared day/night cycle.
- `Lighting.FogEnd`/`FogStart` are ignored while an `Atmosphere` exists in `Lighting`. Use one system, not both.
- Post-effects can also go under `Camera` (`workspace.CurrentCamera`); effects there are local to that client. Put zone effects under the camera so you don't fight the server over `Lighting` children.
- `SurfaceLight` and `SpotLight` with `Shadows = true` are the expensive ones. A neon part does **not** light its surroundings — add a `PointLight` if you need actual light.
- `GlobalShadows = false` removes sun shadows entirely and is the single biggest lighting saving for low-end simulator maps.

## Worked example

Build the **hatch area and player plots** for the simulator in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: a terrain island pad generated at startup, a hatch area kit cloned from `ServerStorage`, a validated `ClaimPlot` remote, a server-run day/night cycle with a "night event" lighting preset, and a budget audit you can run before shipping.

### Step 1 — Config for plots and lighting

Add to `shared/Config.luau` (public, so the client can show plot names and presets).

Not run — check before use.

```lua
--!strict
-- shared/Config.luau (additions)
export type PlotDef = { id: string, position: Vector3, size: Vector3 }

Config.Plots = {
	Plot1 = { id = "Plot1", position = Vector3.new(-120, 8, 0), size = Vector3.new(60, 1, 60) },
	Plot2 = { id = "Plot2", position = Vector3.new(-40, 8, 0), size = Vector3.new(60, 1, 60) },
	Plot3 = { id = "Plot3", position = Vector3.new(40, 8, 0), size = Vector3.new(60, 1, 60) },
	Plot4 = { id = "Plot4", position = Vector3.new(120, 8, 0), size = Vector3.new(60, 1, 60) },
} :: { [string]: PlotDef }

Config.PlotClaimDistance = 30 -- studs from the plot centre
Config.DayLengthSeconds = 600 -- one full day/night every 10 minutes

-- Budgets checked by the audit script (Step 5)
Config.LightingBudget = {
	maxShadowLights = 6,
	maxParts = 8000,
	maxEmitterRate = 200, -- sum of ParticleEmitter.Rate
}
```

### Step 2 — Generate the ground and place the hatch area

Run once at server start. Terrain gives the island (reuse `IslandGenerator` from the Code section); parts give exact, flat plot pads. The hatch kit lives in `ServerStorage.Kits.HatchArea` so it is never replicated before it is placed.

Not run — check before use.

```lua
--!strict
-- server/Services/WorldBuildService.luau
local ServerStorage = game:GetService("ServerStorage")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerScriptService = game:GetService("ServerScriptService")

local Config = require(ReplicatedStorage.Shared.Config)
local IslandGenerator = require(ServerScriptService.Server.IslandGenerator)

local WorldBuildService = {}

local function makeDecorCheap(root: Instance)
	for _, d in root:GetDescendants() do
		if d:IsA("BasePart") then
			d.Anchored = true
			-- Small props: no shadow, no touch, no query
			if d.Size.Magnitude < 6 then
				d.CastShadow = false
				d.CanTouch = false
				d.CanQuery = false
			end
		end
	end
end

function WorldBuildService:Start()
	IslandGenerator.generate({ seed = 42, radius = 260, maxHeight = 30, seaLevel = 0 })

	local mapFolder = Instance.new("Folder")
	mapFolder.Name = "Map"
	mapFolder.Parent = workspace

	-- Flat pads for plots, carved into the terrain so the edges blend
	for id, plot in Config.Plots do
		workspace.Terrain:FillBlock(CFrame.new(plot.position - Vector3.new(0, 2, 0)), plot.size + Vector3.new(8, 4, 8), Enum.Material.Ground)
		local pad = Instance.new("Part")
		pad.Name = id
		pad.Anchored = true
		pad.Size = plot.size
		pad.Position = plot.position
		pad.Material = Enum.Material.SmoothPlastic
		pad.Color = Color3.fromHex("8BC34A")
		pad:SetAttribute("OwnerUserId", 0)
		pad.Parent = mapFolder
	end

	-- Hatch area kit: one Model so it streams as a unit
	local kit = ServerStorage:FindFirstChild("Kits") and ServerStorage.Kits:FindFirstChild("HatchArea")
	if kit and kit:IsA("Model") then
		local hatch = kit:Clone()
		hatch.ModelStreamingMode = Enum.ModelStreamingMode.Atomic
		hatch:PivotTo(CFrame.new(0, 9, -90))
		makeDecorCheap(hatch)
		hatch.Parent = mapFolder
	else
		warn("[WorldBuild] ServerStorage.Kits.HatchArea missing")
	end
end

return WorldBuildService
```

### Step 3 — Validated plot claiming

The client only says "I want Plot2". The server checks the id exists, the plot is free, the player has no other plot, and the player is actually standing near it.

Not run — check before use.

```lua
--!strict
-- server/Services/PlotService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)

local PlotService = {}
local owners: { [string]: Player } = {} -- plotId -> player
local plotOf: { [Player]: string } = {}

local function setOwner(plotId: string, player: Player?)
	local pad = workspace:FindFirstChild("Map") and workspace.Map:FindFirstChild(plotId)
	if pad and pad:IsA("BasePart") then
		pad:SetAttribute("OwnerUserId", if player then player.UserId else 0)
	end
end

function PlotService.getPlot(player: Player): string?
	return plotOf[player]
end

function PlotService:Start()
	local claim = Remotes.event("ClaimPlot")
	local limiter = RateLimit.new(1, 3)
	local checkPlot = Guard.oneOf(Config.Plots)

	claim.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, plotId = checkPlot(rawId)
		if not ok or plotId == nil then
			return
		end
		local id = plotId :: string
		if owners[id] ~= nil or plotOf[player] ~= nil then
			return -- taken, or player already has one
		end
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		if not root or not root:IsA("BasePart") then
			return
		end
		local plot = Config.Plots[id]
		local flat = (root.Position - plot.position) * Vector3.new(1, 0, 1)
		if flat.Magnitude > Config.PlotClaimDistance + plot.size.X / 2 then
			return -- too far: client lied or is lagging
		end
		owners[id] = player
		plotOf[player] = id
		setOwner(id, player)
	end)

	Players.PlayerRemoving:Connect(function(player: Player)
		local id = plotOf[player]
		if id then
			owners[id] = nil
			plotOf[player] = nil
			setOwner(id, nil)
		end
	end)
end

return PlotService
```

### Step 4 — Server-owned day/night and a night-event preset

The server owns `ClockTime` (replicated) and a `LightingPreset` attribute on `Lighting`. Clients read the attribute and tween their own post-effects (extend the `ZoneLighting` client script above to also listen to `Lighting:GetAttributeChangedSignal("LightingPreset")`). The night preset is what the "night survival" event mode uses ([[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]).

Not run — check before use.

```lua
--!strict
-- server/Services/DayNightService.luau
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage.Shared.Config)

local DayNightService = {}

local forcedNight = false

function DayNightService.setNightEvent(active: boolean)
	forcedNight = active
	Lighting:SetAttribute("LightingPreset", if active then "NightEvent" else "Meadow")
end

function DayNightService:Start()
	Lighting:SetAttribute("LightingPreset", "Meadow")
	local start = os.clock()
	task.spawn(function()
		while true do
			task.wait(1)
			if forcedNight then
				Lighting.ClockTime = 0.5
			else
				local t = ((os.clock() - start) % Config.DayLengthSeconds) / Config.DayLengthSeconds
				Lighting.ClockTime = t * 24
			end
		end
	end)
end

return DayNightService
```

Updating `ClockTime` once a second is enough; the sky moves smoothly because the steps are tiny (0.04 hours per second for a 10-minute day).

### Step 5 — Budget audit before shipping

Run from the Studio command bar or a test script. It counts what actually costs frame time on phones and prints anything over the `Config.LightingBudget`.

Not run — check before use.

```lua
--!strict
-- tools/AuditWorld.luau (run in Studio, not shipped)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Config = require(ReplicatedStorage.Shared.Config)

type Report = { parts: number, shadowLights: number, emitterRate: number, unanchored: number, preciseCollision: number }

local function audit(root: Instance): Report
	local r: Report = { parts = 0, shadowLights = 0, emitterRate = 0, unanchored = 0, preciseCollision = 0 }
	for _, d in root:GetDescendants() do
		if d:IsA("BasePart") then
			r.parts += 1
			if not d.Anchored then
				r.unanchored += 1
			end
			if d:IsA("MeshPart") and d.CollisionFidelity == Enum.CollisionFidelity.PreciseConvexDecomposition then
				r.preciseCollision += 1
			end
		elseif d:IsA("Light") and d.Shadows and d.Enabled then
			r.shadowLights += 1
		elseif d:IsA("ParticleEmitter") and d.Enabled then
			r.emitterRate += d.Rate
		end
	end
	return r
end

local r = audit(workspace)
local b = Config.LightingBudget
print(("[Audit] parts=%d shadowLights=%d emitterRate=%d unanchored=%d precise=%d"):format(
	r.parts, r.shadowLights, r.emitterRate, r.unanchored, r.preciseCollision))
if r.parts > b.maxParts then warn("[Audit] too many parts") end
if r.shadowLights > b.maxShadowLights then warn("[Audit] too many shadow-casting lights") end
if r.emitterRate > b.maxEmitterRate then warn("[Audit] particle rate too high") end
```

### Step 6 — Test on a phone
Publish to a private test place, join on a mid-range phone, open the Developer Console (F9 on PC, or the in-game menu) and check Memory and the frame rate at the hatch area with 4+ players and pets out. If it drops below ~45 FPS, cut shadows and particles first, then mesh variety ([[Performance, Streaming and Mobile]]).

## Pitfalls
- **Detailing before playtesting.** You'll rebuild it. Blockout first.
- **Too many lights with shadows.** Big GPU cost under `Realistic`; most won't cast shadows anyway beyond the limit.
- **Neon everywhere + high bloom.** Glows into mush on phones. Keep bloom `Intensity` low and `Threshold` high.
- **Unaligned terrain regions.** `WriteVoxels` errors if the region isn't on the 4-stud grid or arrays don't match sizes.
- **Huge single unions.** Slow to load, bad collisions. Convert to meshes.
- **Scripts setting `Lighting.Technology`.** Use Studio properties now; `LightingStyle`/`PrioritizeLightingQuality` are not scriptable.
- **Testing only on a PC.** Lighting quality scales down on phones; check real devices.
- **Client-owned plot state.** Letting the client tell the server which plot it owns, or where to build, lets exploiters steal plots. The server decides ownership and checks distance (Worked example, Step 3).
- **Both `FogEnd` and `Atmosphere`.** Fog properties are ignored while an `Atmosphere` exists — people tweak fog for an hour and see no change.
- **Gameplay parts inside streamed-out models.** Client code that indexes `workspace.Map.Plot2.Sign` without `WaitForChild` errors when that part isn't streamed in yet.

## FAQ

**Q: Can I switch between Realistic and Soft lighting from a script, for example for a horror night?**
No. `LightingStyle` and `PrioritizeLightingQuality` are set in Studio only. Fake the mood change with `ClockTime`, `Atmosphere`, `ColorCorrectionEffect` and a few local lights instead (Worked example, Step 4).

**Q: How many parts can a map have before phones lag?**
There's no official cap. Draw calls, unique meshes, shadow-casting lights, transparency and particles matter more than raw part count; as a rule of thumb stay under ~1,500 draw calls and a few thousand parts in view. Measure with Render stats and the MicroProfiler ([[Performance, Streaming and Mobile]]).

**Q: Should terrain or parts be the floor of a simulator?**
Use parts or meshes for anything gameplay depends on (plots, pads, buttons) because they are exact and cheap to query. Use terrain around them for the organic look and water.

**Q: Can free-model kits be used safely?**
Only after you check every script inside them — free models are a common source of backdoors (`require(assetId)` calls). Prefer your own kits or trusted creators ([[Free Game Assets & Licences]], [[Client-Server Architecture and Remote Security]]).

**Q: Is it allowed to generate terrain on the client?**
Yes, but only that client sees it. Shared terrain must be written on the server, or every client must generate the same thing from the same seed.

**Q: Why does my map look brighter in Studio than on a phone?**
Phones lower lighting quality and draw distance automatically, and `PrioritizeLightingQuality` decides which is cut first. Studio also uses your PC's quality level; set Studio's graphics quality low and use the Device Emulator to preview.

**Q: Do MaterialVariants cost more than built-in materials?**
Each variant adds texture memory (up to four maps). A few shared variants are fine; dozens of one-off variants on a phone game are not.

**Q: How do I stop players walking off the edge of streamed content?**
Set `Workspace.StreamingIntegrityMode` to `PauseOutsideLoadedArea` or `MinimumRadiusPause`, and call `Player:RequestStreamAroundAsync` before teleporting.

## Unverified / changes fast
- Phone performance budget numbers above are community guidance, not Roblox limits.
- `ColorGradingEffect` exists (class page and `TonemapperPreset` enum: `Default` or `Retro`; it only applies when parented to `Lighting`), seen via search summaries of the Creator Hub pages on 2026-12-02. Exact properties beyond that — **unverified**.
- Max texture resolution for uploads in 2026 — **unverified**.
- Whether more `LightingStyle` values were added after July 2025 — the post said more may come.
- Exact `WriteVoxels` per-call voxel cap and the ~10,000 parts-in-view guide — **unverified**.
- Whether place textures (not just avatar items) can now be 2048×2048 — **unverified**.
- Streaming property defaults (64 / 1024 studs) can change for new places — check the Workspace reference.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — streaming and network ownership in shipped games.
- [[Algorithms for Games - Movement, Space and AI]] — noise, spatial partitioning and LOD ideas behind terrain and streaming.
- [[Template - Roblox Rojo Project]] and [[Cookbook - Luau and Roblox Recipes]] — where `WorldBuildService` and `PlotService` fit in a Rojo layout.
- [[Errors and Fixes - Roblox and Luau]] — `WriteVoxels` size mismatches, streaming `nil` errors.
- [[Official Documentation Directory]] — links to the Creator Hub sections.
- https://create.roblox.com/docs/environment/lighting — Lighting, Atmosphere and post-effects.
- https://create.roblox.com/docs/workspace/streaming — instance streaming properties and behaviour.
- https://devforum.roblox.com/t/higher-texture-resolutions-for-platform-avatars-layered-clothing-and-rigid-accessories/4358444 — 2k textures for avatar items (2026).

## Sources
- https://devforum.roblox.com/t/let-there-be-unified-light-unified-lighting-is-fully-live/3401512 — Unified Lighting full release 23 Jul 2025, `LightingStyle`/`PrioritizeLightingQuality`, Technology mapping (checked 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/Terrain — Terrain API (from knowledge; not fetched)
- https://create.roblox.com/docs/environment/lighting — lighting, atmosphere, post-effects (not fetched)
- https://create.roblox.com/docs/art/modeling/materials — MaterialVariant and MaterialService (not fetched)

## Related
- [[Building and Placement Systems in Roblox]] — server-validated grid placement and plot saves
- [[Performance, Streaming and Mobile]]
- [[3D Modelling & Blender for Roblox]]
- [[Procedural Generation Recipes]]
- [[Shaders and VFX Basics]]
- [[Free Game Assets & Licences]]
- [[Weather, Day-Night and Environment Effects in Roblox]] — client-computed day/night keys, rain/snow, lightning, wind and ambient zones
- [[Roblox Development MOC]]
