---
created: 2026-12-02
updated: 2026-11-30
tags: [roblox, luau, vfx, weather, lighting, environment]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Environment polish for Roblox in strict Luau: a server weather director that replicates only a few attributes, client-computed day/night from GetServerTimeNow with keyframed lighting, Atmosphere and colour grading, camera-following rain and snow with splashes and indoor occlusion, synced lightning, GlobalWind gusts, clouds, fog, water and foliage response, zone-based ambient life (fireflies, dust, leaves), ambient audio crossfades, and performance tiers."
use-when: ["adding day/night, rain, snow, storms or fog to a Roblox game", "making a map feel alive with ambient particles, wind and sound", "keeping weather and time identical for every player without replication spam", "making weather matter to gameplay safely (server state) while visuals stay client-side", "environment effects lag on phones"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-02
---

# Weather, Day-Night and Environment Effects in Roblox

> [!summary] TL;DR
> - **Server owns state, clients draw.** The server picks weather and the day clock and writes a handful of attributes (`Weather`, `Intensity`, `WeatherSince`, `DayEpoch`, `DayLength`). Each client computes the current time from `Workspace:GetServerTimeNow()` and renders everything locally — no per-frame replication.
> - **Lighting by keyframes:** define 6–8 time-of-day keys (dawn, morning, noon, golden hour, dusk, night, midnight) for `Ambient`, `OutdoorAmbient`, `Brightness`, `ExposureCompensation`, `Atmosphere` and colour grading; lerp between them and layer weather modifiers on top. Update at 10–20 Hz, not every frame.
> - **Rain and snow follow the camera:** one emitter part ~40 studs above the camera (Rate scaled by quality, `Squash` streaks or slow flakes with `WindAffectsDrag`), splash bursts at a few raycast points, and an "indoors" raycast that stops rain and muffles sound under roofs.
> - **Wind is one property:** `Workspace.GlobalWind` moves terrain grass, dynamic clouds, Fire/Smoke and any emitter with `WindAffectsDrag = true` and `Drag > 0`.
> - **Gameplay from weather** (crops grow faster in rain, fog lowers detection range) reads the **server** state, never the client's visuals.

## Use this note when
- A map looks static or "default Roblox" and needs mood, time and weather.
- You need every player to see the same sky, storm and lightning at the same moment.
- Read instead: [[Building, Terrain and Lighting Workflow]] for lighting fundamentals (LightingStyle, mood presets, Terrain API, budgets); [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]] for emitter and beam details; [[VFX and Animation Performance in Roblox]] for profiling; [[Audio and Sound Design on Roblox]] for sound buses; [[Analytics, Live Ops and Events]] for timed live events (e.g. a blood-moon night).

## Building blocks (what each engine piece does)

| Piece | Key properties | Notes |
|---|---|---|
| `Lighting` | `ClockTime`, `GeographicLatitude`, `Brightness`, `ExposureCompensation`, `Ambient`, `OutdoorAmbient`, `ColorShift_Top/Bottom`, `EnvironmentDiffuseScale/SpecularScale`, `ShadowSoftness` | `LightingStyle` and `PrioritizeLightingQuality` aren't scriptable ([[Building, Terrain and Lighting Workflow]]) |
| `Atmosphere` (in Lighting) | `Density` (docs slider 0–0.35 typical), `Offset`, `Color`, `Decay`, `Glare`, `Haze` | `Glare` needs `Haze` > 0; `Decay` needs Glare and Haze > 0; with an Atmosphere present `FogStart/FogEnd` are ignored |
| `Sky` | Skybox faces, `SunTextureId`, `MoonTextureId`, `StarCount`, `CelestialBodiesShown`, sun/moon angular size | Swap skies only at transitions (texture load) |
| `Clouds` (in `Workspace.Terrain`) | `Cover`, `Density`, `Color` | Dynamic clouds; move with `GlobalWind` |
| `Workspace.GlobalWind` | Vector3 | Grass, clouds, Fire/Smoke, emitters with `WindAffectsDrag` |
| Post effects | `ColorCorrectionEffect`, `BloomEffect`, `SunRaysEffect`, `DepthOfFieldEffect`, `BlurEffect`, `ColorGradingEffect` (`TonemapperPreset`) | Weather grading on the camera (local) or in Lighting |
| Terrain water | `WaterColor`, `WaterTransparency`, `WaterReflectance`, `WaterWaveSize`, `WaterWaveSpeed` | Storms: bigger, faster waves |
| Terrain grass | `Terrain.Decoration` + `GlobalWind` | Reduce Motion slows grass animation (docs) |

*(Screenshot `weather-day-night-and-environment-effects-in-roblo-01-roblox-docs-atmosphere-sunset-with-haze-and-glare.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/lighting-and-effects/atmosphere/Sahara-Sunset.jpg -->
> [!example]- Spec: Roblox docs — Atmosphere desert sunset
> **What:** Desert scene with a warm sunset produced by Atmosphere `Haze`, `Glare`, `Color` and `Decay`.
> **Layout:** Low sun near the horizon, distant dunes fading into haze.
> **Palette:** sky `#F6B26B` (est.), haze `#E8A87C` (est.), shadows `#5A3A2E` (est.).
> **Type:** n/a.
> **Components:** Lighting `ClockTime` ~17.5, Atmosphere with Haze and Glare, warm Decay.
> **Why it works:** Aerial perspective (distant things lighter and warmer) gives depth and mood with zero extra parts.
> **Rebuild:** `ClockTime = 17.6`, Atmosphere `Density 0.3`, `Haze 2`, `Glare 0.6`, `Color` warm, `Decay` deeper orange; bloom low.
Source: [Roblox Creator Docs: Atmosphere](https://create.roblox.com/docs/environment/atmosphere)

*(Screenshot `weather-day-night-and-environment-effects-in-roblo-02-roblox-docs-atmosphere-haze-comparison.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://prod.docsiteassets.roblox.com/assets/lighting-and-effects/atmosphere/Haze-A.jpg -->
> [!example]- Spec: Roblox docs — Atmosphere Haze
> **What:** The effect of the `Haze` property on the horizon and distance.
> **Layout:** Landscape view with the horizon centred.
> **Palette:** neutral daylight (est.).
> **Type:** n/a.
> **Components:** Atmosphere `Haze`.
> **Why it works:** Haze is the quickest "mood" dial: low = crisp alpine air, high = humid, dusty or polluted.
> **Rebuild:** Storm: `Haze` 3–5 with grey `Color`; desert noon: `Haze` 1.5 with warm `Color`; clear morning: `Haze` 0.5.
Source: [Roblox Creator Docs: Atmosphere](https://create.roblox.com/docs/environment/atmosphere)

## Architecture

```
Server WeatherDirector                       Clients (EnvironmentController)
──────────────────────                      ────────────────────────────────
picks weather by biome/schedule/event       reads attributes on ReplicatedStorage.Environment
writes attributes (on change only):          every 0.05–0.1 s:
  Weather = "Rain"                             time = (GetServerTimeNow() - DayEpoch) / DayLength
  Intensity = 0.8                              lighting = lerp(time keys) ⊕ weather modifiers
  WeatherSince = serverTime                    blend weather in over 20–40 s from WeatherSince
  DayEpoch, DayLength                        rain/snow/fog/clouds/wind/audio on the client
sets Workspace.GlobalWind (gusts, ~1 Hz)     lightning strikes from server events (seeded)
gameplay effects read server state only
```

Why compute the clock on the client: setting `Lighting.ClockTime` on the server every frame replicates a property change constantly; computing from server time costs nothing and stays in sync to within the clock-sync error. (Setting `ClockTime` on a client affects only that client — exactly what we want here.)

## Server: WeatherDirector

Not run — check before use.

```lua
--!strict
-- ServerScriptService/WeatherDirector.luau (ModuleScript; require it once from your server bootstrap)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

export type WeatherName = "Clear" | "Cloudy" | "Rain" | "Storm" | "Snow" | "Fog"

local DAY_LENGTH = 20 * 60 -- seconds per full day
local env = Instance.new("Folder")
env.Name = "Environment"
env.Parent = ReplicatedStorage
local strikeRemote = Instance.new("UnreliableRemoteEvent")
strikeRemote.Name = "LightningStrike"
strikeRemote.Parent = env

-- Weighted table per biome; a live event can override (see Analytics, Live Ops and Events).
local WEIGHTS: { [WeatherName]: number } = { Clear = 45, Cloudy = 20, Rain = 18, Storm = 7, Fog = 10, Snow = 0 }
local DURATION = { min = 180, max = 420 }
local rng = Random.new()

env:SetAttribute("DayLength", DAY_LENGTH)
-- Start mid-morning: epoch chosen so that time-of-day = 0.35 now.
env:SetAttribute("DayEpoch", Workspace:GetServerTimeNow() - 0.35 * DAY_LENGTH)

local WeatherDirector = {}
local current: WeatherName = "Clear"

local function pick(): WeatherName
	local total = 0
	for _, w in WEIGHTS do
		total += w
	end
	local roll = rng:NextNumber(0, total)
	for name, w in WEIGHTS do
		roll -= w
		if roll <= 0 then
			return name
		end
	end
	return "Clear"
end

function WeatherDirector.set(name: WeatherName, intensity: number)
	current = name
	env:SetAttribute("Weather", name)
	env:SetAttribute("Intensity", math.clamp(intensity, 0, 1))
	env:SetAttribute("WeatherSince", Workspace:GetServerTimeNow())
end

function WeatherDirector.get(): (WeatherName, number)
	return current, (env:GetAttribute("Intensity") :: number?) or 0
end

-- Gameplay hook: other server systems read this, never the client.
function WeatherDirector.isRaining(): boolean
	return current == "Rain" or current == "Storm"
end

WeatherDirector.set("Clear", 0)

-- Weather schedule
task.spawn(function()
	while true do
		task.wait(rng:NextNumber(DURATION.min, DURATION.max))
		local nextWeather = pick()
		WeatherDirector.set(nextWeather, rng:NextNumber(0.5, 1))
	end
end)

-- Wind gusts (low frequency; GlobalWind replicates).
task.spawn(function()
	local base = Vector3.new(6, 0, 2)
	while true do
		local stormy = current == "Storm"
		local gust = Vector3.new(rng:NextNumber(-1, 1), 0, rng:NextNumber(-1, 1)).Unit * (if stormy then 30 else 10)
		local steps = 20
		for i = 1, steps do
			local w = math.sin(i / steps * math.pi)
			Workspace.GlobalWind = (if stormy then base * 2.5 else base) + gust * w
			task.wait(0.15)
		end
		task.wait(rng:NextNumber(2, if stormy then 4 else 10))
	end
end)

-- Lightning: server picks strikes so everyone sees the same bolt (seeded).
task.spawn(function()
	while true do
		task.wait(rng:NextNumber(4, 12))
		if current == "Storm" then
			local center = Vector3.new(rng:NextNumber(-800, 800), 0, rng:NextNumber(-800, 800))
			strikeRemote:FireAllClients(center, rng:NextInteger(0, 65535), Workspace:GetServerTimeNow())
		end
	end
end)

return WeatherDirector
```

Because it is a `ModuleScript`, the loops start the first time it is required; other server systems require the same module to call `WeatherDirector.isRaining()`.

## Client: day/night with lighting keys

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/LightingKeys.luau
export type Key = {
	t: number,                 -- 0..1 of the day (0 = midnight, 0.5 = noon)
	ambient: Color3,
	outdoor: Color3,
	brightness: number,
	exposure: number,
	atmoColor: Color3,
	atmoDecay: Color3,
	density: number,
	haze: number,
	glare: number,
	tint: Color3,
	saturation: number,
	contrast: number,
}

local rgb = Color3.fromRGB
return {
	{ t = 0.00, ambient = rgb(20, 24, 40), outdoor = rgb(40, 48, 80), brightness = 0.4, exposure = -0.4, atmoColor = rgb(60, 70, 110), atmoDecay = rgb(30, 30, 60), density = 0.32, haze = 1.2, glare = 0, tint = rgb(170, 185, 255), saturation = -0.15, contrast = 0.1 },
	{ t = 0.23, ambient = rgb(60, 50, 70), outdoor = rgb(120, 90, 110), brightness = 1.2, exposure = -0.1, atmoColor = rgb(255, 170, 150), atmoDecay = rgb(120, 80, 120), density = 0.34, haze = 2.2, glare = 0.4, tint = rgb(255, 225, 215), saturation = 0, contrast = 0.05 },
	{ t = 0.30, ambient = rgb(90, 90, 100), outdoor = rgb(150, 150, 160), brightness = 2.2, exposure = 0, atmoColor = rgb(220, 225, 240), atmoDecay = rgb(150, 160, 190), density = 0.28, haze = 1.0, glare = 0.2, tint = rgb(255, 245, 235), saturation = 0.05, contrast = 0.05 },
	{ t = 0.50, ambient = rgb(110, 110, 115), outdoor = rgb(140, 140, 145), brightness = 3, exposure = 0, atmoColor = rgb(200, 215, 235), atmoDecay = rgb(140, 160, 190), density = 0.25, haze = 0.6, glare = 0, tint = rgb(255, 255, 255), saturation = 0.1, contrast = 0.05 },
	{ t = 0.70, ambient = rgb(110, 90, 80), outdoor = rgb(170, 130, 110), brightness = 2.4, exposure = 0, atmoColor = rgb(255, 190, 140), atmoDecay = rgb(200, 110, 90), density = 0.3, haze = 2.0, glare = 0.6, tint = rgb(255, 230, 205), saturation = 0.12, contrast = 0.08 },
	{ t = 0.77, ambient = rgb(70, 50, 70), outdoor = rgb(120, 80, 110), brightness = 1.1, exposure = -0.15, atmoColor = rgb(220, 120, 130), atmoDecay = rgb(90, 60, 120), density = 0.33, haze = 2.4, glare = 0.5, tint = rgb(255, 210, 220), saturation = 0.05, contrast = 0.08 },
	{ t = 0.85, ambient = rgb(30, 32, 55), outdoor = rgb(55, 60, 95), brightness = 0.5, exposure = -0.35, atmoColor = rgb(70, 80, 130), atmoDecay = rgb(35, 35, 70), density = 0.32, haze = 1.4, glare = 0, tint = rgb(180, 195, 255), saturation = -0.1, contrast = 0.1 },
	{ t = 1.00, ambient = rgb(20, 24, 40), outdoor = rgb(40, 48, 80), brightness = 0.4, exposure = -0.4, atmoColor = rgb(60, 70, 110), atmoDecay = rgb(30, 30, 60), density = 0.32, haze = 1.2, glare = 0, tint = rgb(170, 185, 255), saturation = -0.15, contrast = 0.1 },
} :: { Key }
```

Night is **blue and readable**, not black: players must still navigate. Pure-black nights are the most common environment mistake (except in horror, where a flashlight is the mechanic).

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/EnvironmentController.client.luau
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local KEYS = require(ReplicatedStorage.Shared.LightingKeys)
local Precip = require(ReplicatedStorage.Shared.Precipitation)

local env = ReplicatedStorage:WaitForChild("Environment") :: Folder
local atmosphere = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere", Lighting)
local camera = Workspace.CurrentCamera
local grade = Instance.new("ColorCorrectionEffect")
grade.Name = "EnvGrade"
grade.Parent = camera
local clouds = Workspace.Terrain:FindFirstChildOfClass("Clouds") or Instance.new("Clouds", Workspace.Terrain)

type Mod = { dim: number, density: number, haze: number, desat: number, cover: number, cloudDensity: number, cloudColor: Color3 }
local WEATHER: { [string]: Mod } = {
	Clear  = { dim = 0,    density = 0,    haze = 0,   desat = 0,    cover = 0.35, cloudDensity = 0.3, cloudColor = Color3.new(1, 1, 1) },
	Cloudy = { dim = 0.25, density = 0.03, haze = 0.8, desat = 0.1,  cover = 0.75, cloudDensity = 0.6, cloudColor = Color3.fromRGB(220, 220, 225) },
	Rain   = { dim = 0.45, density = 0.06, haze = 2,   desat = 0.25, cover = 0.9,  cloudDensity = 0.8, cloudColor = Color3.fromRGB(150, 155, 165) },
	Storm  = { dim = 0.65, density = 0.08, haze = 3.5, desat = 0.35, cover = 1,    cloudDensity = 1,   cloudColor = Color3.fromRGB(90, 95, 105) },
	Snow   = { dim = 0.3,  density = 0.07, haze = 2.5, desat = 0.3,  cover = 0.85, cloudDensity = 0.7, cloudColor = Color3.fromRGB(235, 238, 245) },
	Fog    = { dim = 0.2,  density = 0.15, haze = 4,   desat = 0.2,  cover = 0.6,  cloudDensity = 0.5, cloudColor = Color3.fromRGB(210, 210, 215) },
}

local function lerpN(a: number, b: number, t: number): number
	return a + (b - a) * t
end

local function sample(t: number)
	for i = 1, #KEYS - 1 do
		local a, b = KEYS[i], KEYS[i + 1]
		if t >= a.t and t <= b.t then
			local f = (t - a.t) / (b.t - a.t)
			f = f * f * (3 - 2 * f) -- smoothstep between keys
			return a, b, f
		end
	end
	return KEYS[1], KEYS[1], 0
end

-- Smoothly blended weather modifier (blends over 30 s from WeatherSince).
local fromMod: Mod = WEATHER.Clear
local toMod: Mod = WEATHER.Clear
local lastWeather = ""
local function currentMod(now: number): (Mod, number)
	local name = (env:GetAttribute("Weather") :: string?) or "Clear"
	local since = (env:GetAttribute("WeatherSince") :: number?) or 0
	local intensity = (env:GetAttribute("Intensity") :: number?) or 0
	if name ~= lastWeather then
		fromMod = toMod
		toMod = WEATHER[name] or WEATHER.Clear
		lastWeather = name
	end
	local blend = math.clamp((now - since) / 30, 0, 1)
	local m: Mod = {
		dim = lerpN(fromMod.dim, toMod.dim * intensity, blend),
		density = lerpN(fromMod.density, toMod.density * intensity, blend),
		haze = lerpN(fromMod.haze, toMod.haze * intensity, blend),
		desat = lerpN(fromMod.desat, toMod.desat * intensity, blend),
		cover = lerpN(fromMod.cover, toMod.cover, blend),
		cloudDensity = lerpN(fromMod.cloudDensity, toMod.cloudDensity, blend),
		cloudColor = fromMod.cloudColor:Lerp(toMod.cloudColor, blend),
	}
	return m, blend * intensity
end

local accumulator = 0
RunService.PreRender:Connect(function(dt)
	accumulator += dt
	if accumulator < 0.1 then -- 10 Hz lighting updates
		return
	end
	accumulator = 0
	local now = Workspace:GetServerTimeNow()
	local dayLength = (env:GetAttribute("DayLength") :: number?) or 1200
	local epoch = (env:GetAttribute("DayEpoch") :: number?) or 0
	local t = ((now - epoch) / dayLength) % 1
	local a, b, f = sample(t)
	local m, weatherAmount = currentMod(now)

	Lighting.ClockTime = t * 24
	Lighting.Ambient = a.ambient:Lerp(b.ambient, f)
	Lighting.OutdoorAmbient = a.outdoor:Lerp(b.outdoor, f)
	Lighting.Brightness = lerpN(a.brightness, b.brightness, f) * (1 - m.dim)
	Lighting.ExposureCompensation = lerpN(a.exposure, b.exposure, f) - m.dim * 0.3
	atmosphere.Color = a.atmoColor:Lerp(b.atmoColor, f):Lerp(Color3.fromRGB(150, 155, 165), m.dim)
	atmosphere.Decay = a.atmoDecay:Lerp(b.atmoDecay, f)
	atmosphere.Density = lerpN(a.density, b.density, f) + m.density
	atmosphere.Haze = lerpN(a.haze, b.haze, f) + m.haze
	atmosphere.Glare = lerpN(a.glare, b.glare, f) * (1 - m.dim)
	grade.TintColor = a.tint:Lerp(b.tint, f)
	grade.Saturation = lerpN(a.saturation, b.saturation, f) - m.desat
	grade.Contrast = lerpN(a.contrast, b.contrast, f)
	clouds.Cover = m.cover
	clouds.Density = m.cloudDensity
	clouds.Color = m.cloudColor

	Precip.setWeather(lastWeather, weatherAmount)
end)
```

## Rain and snow (Precipitation module)

Design:
- One anchored, invisible **rain box** part (60×1×60 studs) kept ~35 studs above the camera, emitting downward from its volume. Particles don't follow it once emitted (`LockedToPart = false`), so walking feels natural.
- Rain: `Orientation = FacingCameraWorldUp` or `VelocityParallel`, `Squash` 3 for streaks (docs example), `Speed` 60–80, `Lifetime` 0.6–0.8, `Size` 0.08–0.12, `Transparency` 0.4–0.6, `LightInfluence` 1 so it darkens at night.
- Snow: `Speed` 3–6, `Lifetime` 6–8, `Drag` 1 + `WindAffectsDrag`, `RotSpeed` ±40, soft round texture.
- **Indoors:** raycast up from the camera every 0.25 s; if a roof is within 40 studs, fade rain to 0 and muffle the rain sound with an `EqualizerSoundEffect` (high cut).
- **Splashes:** every frame, 2–6 random points around the camera: raycast down, `Emit(2)` a splash flipbook there. Never one emitter per surface.
- **Rate by quality:** Rate cap is 400/s per emitter (100 on mobile), so heavy storms use 2 boxes on PC and rely on streak size on phones.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/Precipitation.luau (client)
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local UserInputService = game:GetService("UserInputService")
local Workspace = game:GetService("Workspace")

local VFX = ReplicatedStorage:WaitForChild("VFX") :: Folder
local camera = Workspace.CurrentCamera

local box = (VFX:WaitForChild("RainBox") :: BasePart):Clone() -- emitters "Rain", "Snow"
box.Anchored, box.CanCollide, box.CanQuery, box.CanTouch, box.Transparency = true, false, false, false, 1
box.Parent = camera
local rain = box:WaitForChild("Rain") :: ParticleEmitter
local snow = box:WaitForChild("Snow") :: ParticleEmitter
local splash = (VFX:WaitForChild("Splash") :: BasePart):Clone() -- one emitter "Drops", Rate 0
splash.Anchored, splash.CanCollide, splash.CanQuery, splash.CanTouch, splash.Transparency = true, false, false, false, 1
splash.Parent = camera
local splashEmitter = splash:WaitForChild("Drops") :: ParticleEmitter

local rainSound = SoundService:WaitForChild("Ambience"):WaitForChild("Rain") :: Sound
local muffle = rainSound:FindFirstChildOfClass("EqualizerSoundEffect") or Instance.new("EqualizerSoundEffect", rainSound)

local isMobile = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
local MAX_RAIN = if isMobile then 100 else 400
local MAX_SNOW = if isMobile then 60 else 200

local params = RaycastParams.new()
params.FilterType = Enum.RaycastFilterType.Exclude
params.FilterDescendantsInstances = { camera }

local weather = "Clear"
local amount = 0
local indoorFade = 1
local lastRoofCheck = 0

local Precipitation = {}

function Precipitation.setWeather(name: string, a: number)
	weather = name
	amount = a
end

RunService.PreRender:Connect(function(dt)
	local camPos = camera.CFrame.Position
	box.CFrame = CFrame.new(camPos + Vector3.new(0, 35, 0) + camera.CFrame.LookVector * 15)

	local now = os.clock()
	if now - lastRoofCheck > 0.25 then
		lastRoofCheck = now
		local roof = Workspace:Raycast(camPos, Vector3.new(0, 40, 0), params)
		local target = if roof then 0 else 1
		indoorFade = target -- smoothed below
	end
	local fade = indoorFade
	local wet = (weather == "Rain" or weather == "Storm")
	local cold = weather == "Snow"

	rain.Rate = if wet then MAX_RAIN * amount * fade else 0
	rain.Enabled = rain.Rate > 1
	snow.Rate = if cold then MAX_SNOW * amount * fade else 0
	snow.Enabled = snow.Rate > 1

	rainSound.Volume += ((if wet then 0.6 * amount else 0) - rainSound.Volume) * math.min(1, dt * 2)
	if wet and not rainSound.IsPlaying then
		rainSound:Play()
	end
	muffle.HighGain = if fade < 0.5 then -25 else 0
	muffle.MidGain = if fade < 0.5 then -8 else 0

	-- Splashes near the camera
	if wet and fade > 0.5 then
		local count = if isMobile then 2 else math.floor(2 + 4 * amount)
		for _ = 1, count do
			local offset = Vector3.new(math.random(-25, 25), 20, math.random(-25, 25))
			local hit = Workspace:Raycast(camPos + offset, Vector3.new(0, -60, 0), params)
			if hit and hit.Material ~= Enum.Material.Water then
				splash.CFrame = CFrame.new(hit.Position)
				splashEmitter:Emit(2)
			end
		end
	end
end)

return Precipitation
```

Rain and snow particles follow `Workspace.GlobalWind` only when `WindAffectsDrag = true` and `Drag > 0` — set Drag ~0.5 on rain so storms slant.

## Lightning (synced)

The server fires `(center, seed, serverTime)` to everyone. Each client builds the **same** bolt from the seed:
1. **Flash:** `Lighting.ExposureCompensation` +1.5 for 0.06 s, back, a second weaker flash after 0.12 s (two-stroke lightning reads real). Skip or soften under reduced motion; never more than 3 flashes per second.
2. **Bolt:** 6–10 Attachments from the sky to the ground at `center`, jittered by `Random.new(seed)`, chained with Beams (`Width0` 1.2 → `Width1` 0.2, white-blue, `LightEmission 1`), visible 0.15 s.
3. **Thunder:** delay = distance (studs) × 0.28 m/stud ÷ 343 m/s ≈ distance ÷ 1225 s. A strike 2,000 studs away rumbles ~1.6 s later. Volume and low-pass by distance.

Gameplay strikes (lightning that damages) are decided and applied by the server; the visual uses the same event.

## Fog, wind, water, foliage

| Effect | How | Gameplay pairing (server-side) |
|---|---|---|
| Rolling fog | Atmosphere `Density` +0.1–0.15, `Haze` 3–4, grey `Color`; optional low ground-fog emitter in valleys (large soft particles, `Rate` 2, `Lifetime` 10, `LightInfluence 1`) | NPC detection range −40 % |
| Wind | `GlobalWind` base + gusts (server) | Projectile drift (server physics) |
| Storm water | `WaterWaveSize` 0.15 → 0.4, `WaterWaveSpeed` 10 → 25, darker `WaterColor` | Boats slower |
| Wet look | Raise `EnvironmentSpecularScale` slightly; puddle decals fading in on flat roads over 60 s | — |
| Grass | `Terrain.Decoration = true` + `GlobalWind` | Hide-in-grass checks are server-side |
| Hero plants sway | Skinned foliage with Bones swayed by a sine + wind (client, within 50 studs) | — |
| Leaves falling | Zone emitters under trees, `Rate` 1–2, `Lifetime` 6, `WindAffectsDrag` | — |

## Ambient life by zone and time

Tag zone parts `AmbientZone` with attributes: `Effect` (template name), `ActiveFrom`, `ActiveTo` (hours), `Weather` (optional filter). A client loop every second enables the emitter only if the camera is within the zone's radius **and** the hour/weather matches.

| Effect | Settings (start) | When |
|---|---|---|
| Fireflies | `Rate` 3, `Lifetime` 4–6, `Speed` 0.5, `Size` 0.15, yellow-green, `LightEmission 1`, transparency flicker curve | 19:00–05:00, clear |
| Dust motes in light shafts | `Rate` 2, `Lifetime` 8, `LightInfluence 1`, tiny | Interiors, day |
| Butterflies | Flipbook 2×2 wing flap, `Speed` 1–2, `RotSpeed` | Day, clear, meadows |
| Snow sparkle on ground | `Rate` 2 short glints | Snow, sun up |
| Steam/vents | `Rate` 4, upward, `LightInfluence 1` | Always, caves/factories |
| Birds | 3–6 client-only boids circling | Day; scatter on loud events |

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/AmbientZones.client.luau
local CollectionService = game:GetService("CollectionService")
local Lighting = game:GetService("Lighting")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Workspace = game:GetService("Workspace")

local VFX = ReplicatedStorage:WaitForChild("VFX") :: Folder
local env = ReplicatedStorage:WaitForChild("Environment") :: Folder
local spawned: { [Instance]: Instance } = {}

local function inHours(h: number, from: number, to: number): boolean
	if from <= to then
		return h >= from and h < to
	end
	return h >= from or h < to -- wraps midnight
end

local function setEnabled(inst: Instance, on: boolean)
	for _, d in inst:GetDescendants() do
		if d:IsA("ParticleEmitter") then
			d.Enabled = on
		end
	end
end

while true do
	task.wait(1)
	local camPos = Workspace.CurrentCamera.CFrame.Position
	local hour = Lighting.ClockTime
	local weather = (env:GetAttribute("Weather") :: string?) or "Clear"
	for _, zone in CollectionService:GetTagged("AmbientZone") do
		if zone:IsA("BasePart") then
			local radius = math.max(zone.Size.X, zone.Size.Z) / 2 + 30
			local near = (zone.Position - camPos).Magnitude < radius
			local from = (zone:GetAttribute("ActiveFrom") :: number?) or 0
			local to = (zone:GetAttribute("ActiveTo") :: number?) or 24
			local needWeather = zone:GetAttribute("Weather") :: string?
			local active = near and inHours(hour, from, to) and (needWeather == nil or needWeather == weather)
			local inst = spawned[zone]
			if active and not inst then
				local name = (zone:GetAttribute("Effect") :: string?) or ""
				local template = VFX:FindFirstChild(name)
				if template then
					local clone = template:Clone()
					if clone:IsA("BasePart") then
						clone.CFrame = zone.CFrame
						clone.Size = zone.Size
					end
					clone.Parent = Workspace.CurrentCamera
					spawned[zone] = clone
				end
			elseif inst then
				setEnabled(inst, active)
				if not near then
					inst:Destroy()
					spawned[zone] = nil
				end
			end
		end
	end
end
```

Zone parts are invisible, anchored, `CanCollide/CanQuery/CanTouch` false; with streaming on, they may stream out — the loop handles missing zones because tags are removed with them ([[Performance, Streaming and Mobile]]).

## Ambient audio crossfades

| Layer | Day | Night | Rain | Storm | Indoors |
|---|---|---|---|---|---|
| Base bed (wind/room tone) | 0.3 | 0.35 | 0.3 | 0.5 | room tone 0.25 |
| Birds | 0.4 | 0 | 0.05 | 0 | 0 |
| Crickets | 0 | 0.4 | 0.1 | 0 | 0 |
| Rain | 0 | 0 | 0.6 | 0.8 | muffled 0.3 |
| Thunder one-shots | — | — | — | per strike | muffled |

Crossfade over 3–5 s using the same 10 Hz loop; group under an `Ambience` SoundGroup so a settings slider controls it ([[Audio and Sound Design on Roblox]]).

## Performance tiers

| Tier | Rain/snow | Splashes | Clouds | Ambient zones | Lightning | Lighting updates |
|---|---|---|---|---|---|---|
| Low (phones, quality ≤ 3) | 1 box, ≤ 100/s | 2/frame | On (cheap) | Nearest 2 zones | Flash only, no beams | 5 Hz |
| Medium | 1 box, ≤ 250/s | 4/frame | On | Nearest 4 | Beams | 10 Hz |
| High | 2 boxes, 400/s each | 6/frame | On | All within range | Beams + light | 20 Hz |

Measure with the MicroProfiler and Render stats; particle fill-rate (large, overlapping, transparent particles) is the usual weather cost ([[VFX and Animation Performance in Roblox]]). RDC 2026 announced a raised minimum draw distance (500 studs even at quality 1 on low-end Android, late 2026) — fog still helps phones by hiding far detail, but no longer needs to hide a 200-stud wall.

## What great looks like
- [ ] Every player sees the same time of day, weather and lightning bolts at the same moment.
- [ ] Day → night takes ≥ 60 s of visible transition; weather blends over 20–40 s; nothing snaps (except lightning).
- [ ] Nights are dark blue and navigable; dawn and dusk have warm haze and glare.
- [ ] Rain stops under roofs and sounds muffled indoors; splashes appear on the ground near you.
- [ ] Wind visibly moves grass, clouds, rain and embers in the same direction.
- [ ] Ambient life appears only where it makes sense (fireflies at night in meadows) and costs nothing off-screen.
- [ ] Weather that affects gameplay is decided by the server and explained in UI ("Rain: crops grow 20 % faster").
- [ ] Phones keep 30+ FPS in the heaviest storm; reduced motion softens lightning flashes.

## Worked example 1: survival game "storm night"

A co-op survival game in the style of night-survival hits ([[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]).

1. **Schedule:** day 8 min, night 6 min; every third night the director forces `Storm` at 0.9.
2. **Night grading:** night key with heavier blue tint and `Exposure −0.5`; campfire `PointLight` with flicker (client noise on `Brightness`), the safe zone reads warm against cold surroundings.
3. **Storm:** rain box + splashes, lightning every 4–12 s, thunder delayed by distance, wind gusts that lean the campfire flames (Fire instances follow wind by default).
4. **Gameplay (server):** during `Storm`, the campfire burns fuel 1.5× faster and monster detection uses fog range; the HUD shows a storm icon with the effect.
5. **Phones:** low tier — 100/s rain, no bolt beams; the storm still reads through grading, sound and flashes.

## Worked example 2: cosy farming game with seasons

1. **Seasons** change every real day (server live config): spring rain weight 30, summer clear 60, autumn fog/leaves, winter snow.
2. **Rain bonus:** `WeatherDirector.isRaining()` → crop growth ×1.2 on the server; clients show droplet particles on planted plots only within 40 studs.
3. **Autumn:** ambient zone leaves under trees (`WindAffectsDrag`), warmer grading keys (saturation +0.1, orange tint), terrain grass colour via `Terrain:SetMaterialColor` (client-side cosmetic; or server once per season).
4. **Winter:** snow precipitation, `Clouds.Color` bright, ground snow via `MaterialVariant` swap at season change (server, once) — not per frame.
5. **Event:** a "meteor shower" live event uses the lightning event path with a different recipe (streak beams across the sky) ([[Analytics, Live Ops and Events]]).

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Server sets `ClockTime` every frame | Constant replication | Clients compute from `GetServerTimeNow` and a server epoch |
| One giant emitter covering the whole map | Rate caps, fill-rate, invisible on phones | Camera-following box |
| Rain falling inside buildings | Breaks immersion | Roof raycast + fade + muffle |
| `FogEnd` with an Atmosphere present | Ignored | Atmosphere `Density`/`Haze` |
| Pure black nights | Unplayable | Blue, readable nights; light sources for contrast |
| Random lightning per client | Players see different storms | Server event with a seed |
| Changing Sky textures often | Texture loads and pops | Swap at transitions only; use grading and clouds |
| Weather gameplay from client visuals | Exploitable, inconsistent | Server state drives gameplay |
| Lighting changes every frame on phones | Unneeded cost | 5–20 Hz updates |
| Lightning flashes with no limit | Photosensitivity | ≤ 3 flashes/s, softened under reduced motion |

## FAQ

**Q: Can I just tween `ClockTime` on the server?**
For a static or rarely changing time, yes. For a continuous cycle, client-computed time is smoother and cheaper.

**Q: How do late joiners get the right weather?**
Attributes replicate on join; the client reads them on start. Only lightning (momentary) uses events.

**Q: Why does my rain not slant in the wind?**
Set `WindAffectsDrag = true` and `Drag > 0` on the emitter.

**Q: Do terrain grass and clouds need scripts?**
No — they follow `GlobalWind` automatically.

**Q: How do I do a different sky at night?**
Use one Sky with good stars and moon, and let lighting keys do the work. If you must swap, preload both and swap during dusk when contrast is low.

**Q: Will heavy fog help performance?**
It hides far detail visually but the engine still renders within draw distance; streaming and LOD are the real levers ([[Performance, Streaming and Mobile]]).

## Pitfalls
- **Rain box parented to the character** → rotates with the player; parent to the camera and set CFrame each frame.
- **Splash raycasts hitting the rain box** → exclude the camera folder.
- **Lightning flash via `Lighting.Brightness` only** → barely visible in bright scenes; exposure compensation is stronger.
- **Weather blend restarting on every attribute change** → only restart when `Weather` changes, not `Intensity`.
- **Clouds instance missing** → create one under `Workspace.Terrain`.
- **Time keys not looping** → duplicate key 0 at t = 1.

## Unverified / changes fast
- Exact Atmosphere property ranges (docs sliders suggest Density 0–0.35 typical, Haze 0–12.8 shown in the guide); scripts may accept wider values.
- `Terrain.Decoration` and other terrain grass properties (e.g. grass length) — check the Terrain class page for 2026 additions.
- Cost of frequent `Lighting` property writes on mobile: no official figure; 10 Hz is a practical choice.
- RDC 2026 minimum draw distance increase (late 2026) — roadmap item, may slip.
- `Clouds` property ranges and wind response details beyond "clouds respond to global wind" (docs).

## Real-world references
- Night-survival and open-world Roblox hits use strong day/night contrast and storms as pacing beats.
- Farming and life-sim games across platforms (Stardew Valley, Animal Crossing) tie weather to gentle gameplay bonuses and seasons.
- The Roblox docs' Global Wind sample uses sine-eased gusts, the same approach as the director here.

## Sources
- https://create.roblox.com/docs/environment/atmosphere — properties, interactions, images (checked 2026-12-02).
- https://create.roblox.com/docs/environment/global-wind — what wind affects, gust sample, `WindAffectsDrag` + `Drag` (checked 2026-12-02).
- https://create.roblox.com/docs/effects/particle-emitters — Rate caps, Squash for rain, orientation modes (checked 2026-12-02).
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — minimum draw distance roadmap (checked 2026-12-02).
- [[Building, Terrain and Lighting Workflow]] — Lighting edge cases (FogEnd ignored with Atmosphere; ClockTime client-local), checked there 2026-11-28.

## Related
- [[Building, Terrain and Lighting Workflow]]
- [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]]
- [[VFX and Animation Performance in Roblox]]
- [[Audio and Sound Design on Roblox]]
- [[Analytics, Live Ops and Events]]
- [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]
- [[Performance, Streaming and Mobile]]
- [[Cutscenes and Camera Scripting in Roblox]]
- [[Roblox Development MOC]]
