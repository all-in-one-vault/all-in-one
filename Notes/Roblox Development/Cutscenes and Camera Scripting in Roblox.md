---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, camera, cutscenes, cinematics, onboarding, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "Script cameras and cutscenes in Roblox with strict Luau: how the client camera works (CurrentCamera, CameraType Scriptable, CameraSubject, BindToRenderStep priorities), custom gameplay cameras (top-down, side-scroller, fixed-angle rooms), a data-driven cutscene player with shot lists, Catmull-Rom spline paths, letterbox, subtitles, skip and safe restore, server-synced cutscenes with GetServerTimeNow for every player at once, camera shake with reduced-motion settings, and testing on phone aspect ratios."
use-when: ["adding an intro cutscene, boss reveal or area fly-through to a Roblox game", "writing a top-down, side-scrolling or fixed-angle camera in Roblox", "making every player in a server see the same cutscene at the same moment", "restoring the default camera and controls after a scripted camera", "adding a skippable cinematic without breaking onboarding"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Cutscenes and Camera Scripting in Roblox

> [!summary] TL;DR
> - **The camera is client-only.** `workspace.CurrentCamera` exists per client; the server can't move anyone's camera. The server sends *what* to show (cutscene id + start time); each client plays it.
> - To take control: `camera.CameraType = Enum.CameraType.Scriptable`, then set `camera.CFrame` every frame inside `RunService:BindToRenderStep(name, Enum.RenderPriority.Camera.Value + 1, fn)`. To give it back: `CameraType = Custom`, `CameraSubject = humanoid`, unbind, re-enable controls. Wrap this in one **CameraController** with a stack so two systems never fight.
> - **Cutscenes are data**: a list of shots (`from`/`to` CFrames or a spline of points, duration, easing, FOV, subtitle, events). One player module plays any shot list; designers place `Part` markers in a folder and the shot list references them by name.
> - Sync multi-player cutscenes with `workspace:GetServerTimeNow()`: the server broadcasts `startAt = now + 0.5`; clients compute `elapsed = GetServerTimeNow() - startAt` and seek, so late joiners and slow loaders land on the right frame.
> - Every cutscene must be **skippable** (after first view at least), **short** (intro ≤ 15 s, boss reveal ≤ 6 s), freeze player input safely, hide HUD, and **always restore** — including when the player dies, resets or the character respawns mid-scene.
> - Camera shake and fast cuts respect a **reduced motion** setting; test letterbox and subtitles at phone aspect ratios (19.5:9 and 4:3 tablets).

## Use this note when
- You want an intro, a boss reveal, an "area unlocked" fly-through, a round-start overview or an ending scene.
- You need a non-default gameplay camera: top-down, 2.5D side view, fixed room angles, isometric.
- The camera gets stuck after a cutscene, or the player can walk during one.
- Read first: [[Client-Server Architecture and Remote Security]] (server decides, client presents).
- Read instead: [[Camera Systems]] for camera design theory and engine-agnostic rigs (it includes a Roblox over-the-shoulder camera); [[Animation and VFX in Roblox]] for character animation and shake/hitstop basics; [[Game Feel and Juice]] for feel.

## How the Roblox camera works

| Thing | What it does |
|---|---|
| `workspace.CurrentCamera` | The local camera. Client-only in practice; server changes don't affect players' views |
| `Camera.CameraType` | `Custom` (default follow), `Scriptable` (you set CFrame), `Fixed`, `Attach`, `Watch`, `Track`, `Follow`, `Orbital` |
| `Camera.CameraSubject` | What `Custom` follows (usually the Humanoid) |
| `Camera.CFrame` / `Camera.Focus` | Position + orientation; `Focus` hints where detail/streaming should load |
| `Camera.FieldOfView` | Vertical FOV in degrees (default 70) |
| `PlayerModule` | Roblox's default camera and control scripts in `PlayerScripts`; `require(...PlayerModule):GetControls()` gives `:Disable()` / `:Enable()` |
| `Player.CameraMode` | `Classic` or `LockFirstPerson` |
| `Player.CameraMinZoomDistance` / `CameraMaxZoomDistance` | Zoom limits (set on the server or client) |
| `RunService:BindToRenderStep` | Run code at a priority each frame; camera code goes right after `Enum.RenderPriority.Camera` |
| `Player:RequestStreamAroundAsync(position)` | With streaming, load the area a cutscene will show before it plays |

**Order of updates:** default camera scripts run at `RenderPriority.Camera` (200). Bind your camera at `Camera.Value + 1` so your CFrame is final for the frame. Character input runs at `Input` (100).

## CameraController: one owner at a time

Two systems setting the camera (a cutscene and a shop zoom) is the most common camera bug. Use a stack: whoever is on top owns the camera; popping restores the one below.

Not run — check before use.

```lua
--!strict
-- client/Controllers/CameraController.luau
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local ProximityPromptService = game:GetService("ProximityPromptService")

local player = Players.LocalPlayer
local camera = workspace.CurrentCamera

export type Mode = {
	name: string,
	update: (dt: number, camera: Camera) -> (), -- set camera.CFrame / FieldOfView
	freezeControls: boolean?,
	hideHud: boolean?,
	onEnter: (() -> ())?,
	onExit: (() -> ())?,
}

local CameraController = {}
local stack: { Mode } = {}
local BIND = "CustomCamera"
local defaultFov = 70

local function controls()
	local module = player:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule")
	return (require(module :: ModuleScript) :: any):GetControls()
end

local function applyTop()
	RunService:UnbindFromRenderStep(BIND)
	local top = stack[#stack]
	if not top then
		-- Back to default gameplay camera.
		camera.CameraType = Enum.CameraType.Custom
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		if humanoid then
			camera.CameraSubject = humanoid
		end
		camera.FieldOfView = defaultFov
		controls():Enable()
		pcall(function()
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, true)
		end)
		ProximityPromptService.Enabled = true
		player:SetAttribute("HudHidden", false)
		return
	end
	camera.CameraType = Enum.CameraType.Scriptable
	if top.freezeControls then
		controls():Disable()
		ProximityPromptService.Enabled = false
	else
		controls():Enable()
		ProximityPromptService.Enabled = true
	end
	pcall(function()
		StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, not top.hideHud)
	end)
	player:SetAttribute("HudHidden", top.hideHud == true) -- your own HUD listens to this
	RunService:BindToRenderStep(BIND, Enum.RenderPriority.Camera.Value + 1, function(dt)
		top.update(dt, camera)
	end)
end

function CameraController.push(mode: Mode)
	table.insert(stack, mode)
	if mode.onEnter then
		mode.onEnter()
	end
	applyTop()
end

function CameraController.pop(name: string)
	for i = #stack, 1, -1 do
		if stack[i].name == name then
			local mode = table.remove(stack, i) :: Mode
			if mode.onExit then
				mode.onExit()
			end
			break
		end
	end
	applyTop()
end

function CameraController.clear()
	for i = #stack, 1, -1 do
		local mode = stack[i]
		if mode.onExit then
			mode.onExit()
		end
		stack[i] = nil
	end
	applyTop()
end

function CameraController.isActive(name: string): boolean
	for _, m in stack do
		if m.name == name then
			return true
		end
	end
	return false
end

-- Safety: a new character always gets a working camera unless a mode is active.
player.CharacterAdded:Connect(function()
	task.defer(applyTop)
end)

return CameraController
```

Note: `SetCoreGuiEnabled(All, false)` also hides chat and the player list; some games prefer hiding only `Backpack` and `PlayerList` during cutscenes. Never leave CoreGui hidden after a scene.

## Gameplay cameras

### Top-down / isometric

Not run — check before use.

```lua
--!strict
-- client/Cameras/TopDown.luau
local Players = game:GetService("Players")
local player = Players.LocalPlayer

local HEIGHT = 48
local BACK = 28          -- 0 = straight down; 28 at 48 height ≈ 60° pitch
local SMOOTH = 12        -- higher = snappier

local target = Vector3.zero
return {
	name = "TopDown",
	update = function(dt: number, camera: Camera)
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root then
			return
		end
		local goal = root.Position
		-- frame-rate independent smoothing: 1 - e^(-k dt)
		target = target:Lerp(goal, 1 - math.exp(-SMOOTH * dt))
		local eye = target + Vector3.new(0, HEIGHT, BACK)
		camera.CFrame = CFrame.lookAt(eye, target)
		camera.FieldOfView = 50
	end,
	freezeControls = false,
}
```

Movement must be camera-relative: the default control script already moves relative to the camera's facing, so WASD feels right. For click-to-move, raycast from `camera:ViewportPointToRay` to the ground.

### Side-scroller (2.5D)
Same shape: lock the camera on the X axis (`eye = Vector3.new(root.X, root.Y + 4, 40)` looking along -Z), and constrain the character to a plane with an `AlignPosition` or by zeroing Z velocity on the server-owned character's controller (see [[Character Movement Abilities in Roblox]]). Add **look-ahead**: shift the target by `velocity.X * 0.25` clamped to ±8 studs so players see where they're running ([[Camera Systems]] has the maths).

### Fixed room angles (horror, puzzle)
Tag `Part`s as `CameraZone` with an `ObjectValue` pointing at a `CameraPoint` part. On the client, check each frame (or with `GetPartsInPart` at 10 Hz) which zone the character is in and cut to that zone's camera point. Cuts, not blends, between rooms; keep controls camera-relative only if players won't get confused (classic fixed-camera games often use "tank" or world-relative controls).

## Cutscene data

Not run — check before use.

```lua
--!strict
-- shared/CutsceneTypes.luau
export type Ease = "Linear" | "InOut" | "Out" | "In"

export type Shot = {
	points: { string },      -- names of CameraPoint parts in workspace.Cutscenes[<id>]; 1 = hold, 2 = move, 3+ = spline
	duration: number,        -- seconds
	ease: Ease?,
	fovFrom: number?,
	fovTo: number?,
	lookAt: string?,         -- optional part name to keep the camera aimed at (overrides point rotation)
	subtitle: string?,       -- localisation key or text
	event: string?,          -- fired when the shot starts ("BossRoar", "DoorOpen")
	shake: number?,          -- 0..1 trauma
}

export type Cutscene = {
	id: string,
	shots: { Shot },
	skippableAfterSeconds: number, -- 0 = always skippable
	letterbox: boolean,
	streamAround: string?,         -- part name to pre-stream
}

return {}
```

```lua
--!strict
-- shared/Cutscenes.luau — designer-editable list
local T = require(script.Parent.CutsceneTypes)

local list: { [string]: T.Cutscene } = {
	Intro = {
		id = "Intro",
		letterbox = true,
		skippableAfterSeconds = 0, -- intro: always skippable
		streamAround = "A",
		shots = {
			{ points = { "A", "B", "C", "D" }, duration = 6, ease = "InOut", subtitle = "CUT_INTRO_1" },
			{ points = { "E", "F" }, duration = 3, ease = "Out", lookAt = "Fountain", subtitle = "CUT_INTRO_2" },
			{ points = { "G" }, duration = 2, fovFrom = 70, fovTo = 55, event = "ShowLogo" },
		},
	},
	BossReveal = {
		id = "BossReveal",
		letterbox = true,
		skippableAfterSeconds = 2,
		shots = {
			{ points = { "Cam1", "Cam2" }, duration = 2.5, ease = "InOut", lookAt = "BossHead" },
			{ points = { "Cam3" }, duration = 1.5, event = "BossRoar", shake = 0.6, fovFrom = 70, fovTo = 60 },
		},
	},
}

return list
```

Designers build each cutscene as a folder `workspace.Cutscenes.Intro` with anchored, invisible, `CanCollide/CanQuery/CanTouch = false` parts named `A`, `B`, ... whose front faces point where the camera should look. Moving a part changes the shot; no code edits.

## Cutscene player

### Spline maths
A centripetal-style Catmull-Rom through points gives a smooth path that passes through every marker. Uniform Catmull-Rom (below) is fine when markers are roughly evenly spaced. Rotation is interpolated between neighbouring markers with `CFrame:Lerp` (which slerps rotation).

Not run — check before use.

```lua
--!strict
-- client/Cutscene/Path.luau
local Path = {}

local function catmull(p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, t: number): Vector3
	local t2, t3 = t * t, t * t * t
	return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
end

-- cframes: 1..n markers; alpha: 0..1 along the whole path
function Path.sample(cframes: { CFrame }, alpha: number): CFrame
	local n = #cframes
	if n == 1 then
		return cframes[1]
	end
	if n == 2 then
		return cframes[1]:Lerp(cframes[2], alpha)
	end
	local segments = n - 1
	local scaled = math.clamp(alpha, 0, 1) * segments
	local i = math.min(math.floor(scaled), segments - 1) -- 0-based segment
	local t = scaled - i
	local p1 = cframes[i + 1]
	local p2 = cframes[i + 2]
	local p0 = cframes[math.max(i, 1)]
	local p3 = cframes[math.min(i + 3, n)]
	local pos = catmull(p0.Position, p1.Position, p2.Position, p3.Position, t)
	local rot = p1:Lerp(p2, t).Rotation
	return CFrame.new(pos) * rot
end

function Path.ease(kind: string?, t: number): number
	if kind == "InOut" then
		return t * t * (3 - 2 * t)
	elseif kind == "Out" then
		return 1 - (1 - t) * (1 - t)
	elseif kind == "In" then
		return t * t
	end
	return t
end

return Path
```

### CutscenePlayer

Not run — check before use.

```lua
--!strict
-- client/Cutscene/CutscenePlayer.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local UserInputService = game:GetService("UserInputService")

local Cutscenes = require(ReplicatedStorage.Shared.Cutscenes)
local CameraController = require(script.Parent.Parent.Controllers.CameraController)
local Path = require(script.Parent.Path)
local Overlay = require(script.Parent.Overlay) -- letterbox, subtitles, skip button (UI module)
local Settings = require(script.Parent.Parent.Controllers.SettingsController) -- reducedMotion: boolean

local player = Players.LocalPlayer

local CutscenePlayer = {}
local playing: string? = nil
local skipRequested = false
local events: { [string]: () -> () } = {}

function CutscenePlayer.on(eventName: string, fn: () -> ())
	events[eventName] = fn
end

local function resolve(folder: Instance, names: { string }): { CFrame }?
	local out = {}
	for _, name in names do
		local part = folder:FindFirstChild(name)
		if not (part and part:IsA("BasePart")) then
			warn("Cutscene marker missing:", folder:GetFullName(), name)
			return nil
		end
		table.insert(out, part.CFrame)
	end
	return out
end

-- startOffset: seconds already elapsed (for synced/late starts). Returns when done or skipped.
function CutscenePlayer.play(id: string, startOffset: number?): boolean
	if playing then
		return false
	end
	local scene = Cutscenes[id]
	local folder = workspace:FindFirstChild("Cutscenes")
	folder = folder and folder:FindFirstChild(id)
	if not scene or not folder then
		return false
	end
	if scene.streamAround then
		local marker = folder:FindFirstChild(scene.streamAround)
		if marker and marker:IsA("BasePart") then
			pcall(function()
				player:RequestStreamAroundAsync(marker.Position, 5)
			end)
		end
	end

	-- Resolve all shots first; abort cleanly if markers are missing.
	local resolved = {}
	local total = 0
	for _, shot in scene.shots do
		local cfs = resolve(folder, shot.points)
		if not cfs then
			return false
		end
		local look: BasePart? = nil
		if shot.lookAt then
			local p = folder:FindFirstChild(shot.lookAt) or workspace:FindFirstChild(shot.lookAt, true)
			look = if p and p:IsA("BasePart") then p else nil
		end
		table.insert(resolved, { shot = shot, cfs = cfs, look = look, startsAt = total })
		total += shot.duration
	end

	playing = id
	skipRequested = false
	local elapsed = math.max(startOffset or 0, 0)
	local lastShot = 0
	local trauma = 0
	local done = false

	if scene.letterbox then
		Overlay.letterbox(true)
	end
	Overlay.skipButton(true, scene.skippableAfterSeconds, function()
		skipRequested = true
	end)
	local skipKey = UserInputService.InputBegan:Connect(function(input, processed)
		if not processed and (input.KeyCode == Enum.KeyCode.Space or input.KeyCode == Enum.KeyCode.ButtonB) then
			if elapsed >= scene.skippableAfterSeconds then
				skipRequested = true
			end
		end
	end)

	local camera = workspace.CurrentCamera
	CameraController.push({
		name = "Cutscene",
		freezeControls = true,
		hideHud = true,
		update = function(dt: number, cam: Camera)
			elapsed += dt
			if skipRequested or elapsed >= total then
				done = true
				return
			end
			-- Find current shot.
			local index = #resolved
			for i, r in resolved do
				if elapsed < r.startsAt + r.shot.duration then
					index = i
					break
				end
			end
			local r = resolved[index]
			if index ~= lastShot then
				lastShot = index
				Overlay.subtitle(r.shot.subtitle)
				if r.shot.shake and not Settings.reducedMotion then
					trauma = math.max(trauma, r.shot.shake)
				end
				local ev = r.shot.event
				if ev and events[ev] then
					task.spawn(events[ev])
				end
			end
			local t = Path.ease(r.shot.ease, (elapsed - r.startsAt) / r.shot.duration)
			local cf = Path.sample(r.cfs, t)
			if r.look then
				cf = CFrame.lookAt(cf.Position, r.look.Position)
			end
			-- Trauma shake (squared falloff), small rotation only.
			if trauma > 0 then
				local s = trauma * trauma
				local now = os.clock()
				cf *= CFrame.Angles(
					math.rad(2 * s * math.noise(now * 20, 0)),
					math.rad(2 * s * math.noise(0, now * 20)),
					math.rad(1 * s * math.noise(now * 20, now * 20))
				)
				trauma = math.max(trauma - dt * 1.5, 0)
			end
			cam.CFrame = cf
			local fovFrom = r.shot.fovFrom or 70
			local fovTo = r.shot.fovTo or fovFrom
			cam.FieldOfView = fovFrom + (fovTo - fovFrom) * t
		end,
	})

	while not done do
		task.wait()
	end

	skipKey:Disconnect()
	Overlay.subtitle(nil)
	Overlay.skipButton(false, 0, function() end)
	Overlay.letterbox(false)
	CameraController.pop("Cutscene")
	playing = nil
	return not skipRequested
end

function CutscenePlayer.isPlaying(): boolean
	return playing ~= nil
end

return CutscenePlayer
```

`Overlay` is a small UI module: two black `Frame` bars that tween to 10% of screen height (use `Scale`, not pixels), a subtitle `TextLabel` that reads translations ([[Localisation of Roblox Games]]), and a Skip button that appears after `skippableAfterSeconds`. Keep the skip button in the safe area ([[UI Development]]).

### Restore on death and respawn
If the character dies mid-cutscene, the stack still restores to `Custom` when the cutscene pops. `CharacterAdded` → `applyTop()` handles a respawn while a mode is active (it keeps Scriptable until the mode pops). If a cutscene must stop when the player dies, call `CameraController.clear()` from `Humanoid.Died`.

## Server-synced cutscenes

For round starts, boss reveals or world events that every player should see together.

Not run — check before use.

```lua
--!strict
-- server/Services/CutsceneService.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local Cutscenes = require(ReplicatedStorage.Shared.Cutscenes)

local playRemote = Remotes.event("PlayCutscene") -- server -> client(s): (id, startAt)
local CutsceneService = {}

local current: { id: string, startAt: number, length: number }? = nil

local function length(id: string): number
	local scene = Cutscenes[id]
	local total = 0
	for _, s in scene.shots do
		total += s.duration
	end
	return total
end

-- Plays for everyone. Returns the server time when the scene ends (for gameplay timing).
function CutsceneService.playForAll(id: string, leadIn: number?): number
	assert(Cutscenes[id], "unknown cutscene " .. id)
	local startAt = workspace:GetServerTimeNow() + (leadIn or 0.5)
	local len = length(id)
	current = { id = id, startAt = startAt, length = len }
	playRemote:FireAllClients(id, startAt)
	-- Freeze gameplay on the server for the duration (no damage, no spawns) — your game decides.
	task.delay(startAt - workspace:GetServerTimeNow() + len, function()
		if current and current.id == id and current.startAt == startAt then
			current = nil
		end
	end)
	return startAt + len
end

-- Late joiners: send the scene in progress so they join mid-way (or skip it if nearly done).
Players.PlayerAdded:Connect(function(player)
	local c = current
	if c and workspace:GetServerTimeNow() < c.startAt + c.length - 1 then
		playRemote:FireClient(player, c.id, c.startAt)
	end
end)

return CutsceneService
```

Client side:

```lua
-- Not run — check before use.
Remotes.event("PlayCutscene").OnClientEvent:Connect(function(id: unknown, startAt: unknown)
	if typeof(id) ~= "string" or typeof(startAt) ~= "number" then return end
	local wait = startAt - workspace:GetServerTimeNow()
	if wait > 0 then task.wait(math.min(wait, 3)) end
	CutscenePlayer.play(id, math.max(workspace:GetServerTimeNow() - startAt, 0))
end)
```

Because each client seeks by server time, a player who loads 0.8 s late skips the first 0.8 s instead of seeing the scene out of sync. If players can skip a synced cutscene, they see a "Waiting for the scene to finish" view (keep the camera on a wide shot), because gameplay is paused on the server anyway.

## Characters in cutscenes

| Need | How |
|---|---|
| Player can't move | Controls disabled on the client (above) **and** server ignores gameplay remotes during the scene (round state) |
| Player's character appears in the shot | Server `PivotTo` the character to a mark before the scene; anchor the root part on the server for the duration if you need it still |
| NPC acting | Server plays animations on NPCs at `startAt` (both sides use the same timeline), or client-only NPC clones for single-player scenes |
| Hide other players | Client sets `LocalTransparencyModifier = 1` on their parts during the scene (visual only) |
| Dialogue | Subtitle per shot + voice line `Sound` started on the shot event; keep subtitles on by default ([[Audio and Sound Design on Roblox]]) |

## Design rules

| Rule | Number |
|---|---|
| First-time intro | ≤ 15 s, skippable immediately; or none — many top games skip intros and use a first-minute guide ([[Discovery and the Algorithm]]) |
| Boss reveal | 3–6 s, skippable after 2 s |
| Area unlocked fly-through | 3–5 s, skippable |
| Shot length | 1.5–4 s per shot; cuts between shots, smooth inside shots |
| Letterbox bars | 8–12% of screen height each |
| FOV | 50–70 for cinematic shots; avoid > 90 (distortion) |
| Show once | Store `SeenCutscenes[id] = true` in the profile; offer "Replay" in settings |
| Reduced motion | Disable shake, replace fast pans with cuts or fades |

## Decision guide

| If... | Then |
|---|---|
| Only this player should see it (unlock, first join) | Client-triggered via a server event to that player; store "seen" in profile |
| Everyone sees it together (round start, world boss) | `CutsceneService.playForAll` with server time sync |
| The shot follows a moving object | `lookAt` a part, or a mode that follows the object's CFrame each frame |
| You need complex, hand-animated camera moves | Animate a camera part in an animation rig (Animation Editor or Moon Animator), play the animation on a client clone and copy that part's CFrame to the camera each frame |
| Players often skip it | Shorten it or remove it; check skip rate in analytics |
| You need a different gameplay camera | A permanent mode pushed at spawn (top-down, side view) instead of the default |

## What great looks like

| Area | Quality bar |
|---|---|
| Control | One camera owner at a time; after any scene, death, reset or teleport the default camera and controls work 100% of the time |
| Data | New shots made by moving marker parts; no code edits for reframing |
| Sync | Players in a synced scene are within ~0.1 s of each other; late joiners seek correctly |
| UX | Skippable (with a visible hint), short, letterboxed, subtitles readable on a phone, HUD hidden and restored |
| Accessibility | Reduced-motion setting removes shake and fast pans; subtitles default on |
| Streaming | No grey, unloaded areas during fly-throughs (`RequestStreamAroundAsync` before playing) |
| Analytics | `CutsceneStarted/Skipped/Completed` events with time watched |

## Worked example: "Area unlocked" fly-through in the simulator

When a player buys access to World 2 in the simulator ([[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]):

1. **Markers.** In `workspace.Cutscenes.World2Unlock`, place five marker parts: gate close-up → over the gate → sweeping past the new eggs → the big tree → a high wide shot. Set them invisible, anchored, non-colliding.
2. **Data.** `World2Unlock = { letterbox = true, skippableAfterSeconds = 0, streamAround = "B", shots = { { points = {"A","B","C","D"}, duration = 4, ease = "InOut", subtitle = "CUT_W2_1" }, { points = {"E"}, duration = 1.5, fovFrom = 70, fovTo = 60, event = "GateOpen" } } }`.
3. **Trigger.** The server's `WorldService` validates the purchase (coins, rebirths), sets `UnlockedWorlds.World2 = true`, then fires `PlayCutscene` to that one player with `startAt = now + 0.2`. The gate opens on the server at the same time (the `GateOpen` event on the client only plays sound/particles).
4. **Seen flag.** `SeenCutscenes.World2Unlock = true`; the settings menu has "Replay intro scenes".
5. **Safety.** The player can't move during the 5.5 s; if they reset, `CharacterAdded` keeps the scene running and the restore still happens. Pets keep following (server-side).
6. **Test.** Run on a phone emulator at 19.5:9 and a 4:3 tablet: subtitles inside safe area, letterbox bars correct. Skip with the button, Space and gamepad B. Check analytics events fire.

## Second worked example: a scroll-driven 3D intro on a web landing page (Three.js)

Product landing pages often use a short 3D fly-through tied to scroll. Same model: markers (an array of positions/targets), Catmull-Rom path, easing, reduced-motion fallback, and "skip" (scroll past or a button).

Not run — check before use. Three.js r170+ ES modules.

```ts
// intro.ts
import * as THREE from "three";

const renderer = new THREE.WebGLRenderer({ antialias: true, canvas: document.querySelector("#hero")! });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 200);

// Markers (like the Roblox marker parts): positions and look targets.
const positions = [new THREE.Vector3(0, 2, 12), new THREE.Vector3(6, 3, 6), new THREE.Vector3(4, 5, -4), new THREE.Vector3(-3, 8, -8)];
const targets = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 2, -6), new THREE.Vector3(0, 0, -12)];
const path = new THREE.CatmullRomCurve3(positions, false, "centripetal");
const lookPath = new THREE.CatmullRomCurve3(targets, false, "centripetal");

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const smoothstep = (t: number) => t * t * (3 - 2 * t);
let progress = 0; // 0..1 from scroll
let shown = 0;    // smoothed

function onScroll() {
  const section = document.querySelector<HTMLElement>("#intro")!;
  const rect = section.getBoundingClientRect();
  const span = rect.height - innerHeight;
  progress = Math.min(Math.max(-rect.top / Math.max(span, 1), 0), 1);
}
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

document.querySelector("#skip-intro")?.addEventListener("click", () =>
  document.querySelector("#features")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" }),
);

const clock = new THREE.Clock();
function frame() {
  const dt = clock.getDelta();
  // Reduced motion: jump between 4 fixed shots (cuts) instead of a continuous fly-through.
  const goal = reduceMotion ? Math.round(progress * 3) / 3 : progress;
  shown += (goal - shown) * (1 - Math.exp(-8 * dt)); // frame-rate independent smoothing
  const t = smoothstep(shown);
  camera.position.copy(path.getPointAt(t));
  camera.lookAt(lookPath.getPointAt(t));
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
onScroll();
frame();
```

Mapping: `positions`/`targets` = marker parts; `getPointAt` = `Path.sample`; scroll = server time (an external clock that drives the timeline); the reduced-motion branch is the same rule as the Roblox setting. Keep the 3D scene light for phones ([[Shaders and VFX Basics]] has the web shader budget notes).

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Setting the camera from a server Script | Server can't control client cameras | Server sends id + start time; client plays |
| `RenderStepped:Connect` that sets CFrame without priority | Default camera overwrites it, causing jitter | `BindToRenderStep` at `Camera.Value + 1` |
| Forgetting to restore `CameraType`/`CameraSubject` | Camera stuck after the scene | One controller with a stack; restore on pop |
| Not disabling controls | Player walks off a cliff during the scene | `PlayerModule:GetControls():Disable()` + server pauses gameplay |
| Tween chains for long cutscenes | Hard to skip, seek or sync; fragile | Timeline with elapsed time, seekable |
| `wait()` / `delay()` | Deprecated timing | `task.wait`, `task.delay` |
| Lerp without delta time | Camera speed depends on frame rate | `1 - math.exp(-k * dt)` |
| Unskippable intro | Players leave in the first minute | Skippable; show once; short |
| Hiding all CoreGui and never restoring | Chat and leaderboard gone for the session | Restore in the controller's default branch |
| Assuming markers are streamed in | Nil parts with StreamingEnabled | Markers in a non-streamed (Atomic/Persistent) model or `RequestStreamAroundAsync` |

## FAQ

**Q: Can I record a camera path in Studio?**
Place marker parts by flying the Studio camera and using a small plugin or command-bar snippet that creates a part at `workspace.CurrentCamera.CFrame` (`local p = Instance.new("Part"); p.Anchored = true; p.CFrame = workspace.CurrentCamera.CFrame; p.Parent = workspace.Cutscenes.Intro`). Rename them A, B, C.

**Q: Moon Animator or the Animation Editor for cameras?**
Animators who want hand-keyed cameras often animate a "camera" part in a rig, then the client copies that part's CFrame each frame. It works well for one-off cinematics; the marker approach is easier to maintain and sync.

**Q: Why does my cutscene look jittery on high-refresh screens?**
Usually a second system is writing the camera (default camera, another mode) or you update in `Heartbeat` instead of the render step. Use the bind priority and a single owner.

**Q: Do I need cutscenes at all?**
For most Roblox games, short, functional camera moves (area unlocked, boss reveal) work better than story intros. Players arrive from discovery feeds and want to play within seconds.

**Q: How do I make the camera shake from gameplay (explosions)?**
Push a non-freezing mode or add trauma to the default camera via a small offset applied after the default camera runs (`BindToRenderStep` at `Camera.Value + 1` multiplying `camera.CFrame` by a small rotation). Honour reduced motion. See [[Animation and VFX in Roblox]].

## Pitfalls
- **Two cutscenes requested at once**: `play` returns false when one is playing; queue them if both matter.
- **Streaming out mid-scene**: very long fly-throughs can pass areas outside the stream radius; pre-stream several points or keep flights short.
- **Letterbox in `Offset`** pixels breaks on tablets; use `Scale`.
- **Phone notch**: subtitles under the notch; use `ScreenGui.ScreenInsets = DeviceSafeInsets`.
- **Synced scenes with long lead-in**: clients clamp waits to 3 s; send `startAt` close to now.
- **First-person mode** (`LockFirstPerson`) fights Scriptable cameras on some setups; switch `CameraMode` to Classic during the scene and back after (behaviour **unverified** across platforms).

## Unverified / changes fast
- `Player:RequestStreamAroundAsync` timeout parameter usage — from knowledge; check the class page.
- `PlayerModule:GetControls()` remains the supported way to disable default controls; Roblox has been changing default player scripts (check after Studio updates).
- Whether the Input Action System interacts with `GetControls():Disable()` for custom actions (custom actions must be disabled through their own `InputContext`; see [[Cross-Device Input with the Input Action System in Roblox]]).
- Interaction of `LockFirstPerson` with Scriptable cameras.
- Camera API facts here are from knowledge (stable for years) and were not re-fetched 2026-12-01.

## Real-world references
- Boss reveals and round-start overviews in battlegrounds and horror games ([[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]).
- Area unlock fly-throughs in simulators: standard "new world" moment.
- Camera design principles and engine rigs: [[Camera Systems]]; screen shake theory: [[Game Feel and Juice]].

## Sources
- Camera class and CameraType: https://create.roblox.com/docs/reference/engine/classes/Camera (from knowledge; not re-fetched 2026-12-01)
- Customizing the camera guide: https://create.roblox.com/docs/workspace/camera (from knowledge)
- RunService:BindToRenderStep and RenderPriority: https://create.roblox.com/docs/reference/engine/classes/RunService (from knowledge)
- `Workspace:GetServerTimeNow`: https://create.roblox.com/docs/reference/engine/classes/Workspace (from knowledge)
- Three.js `CatmullRomCurve3`: https://threejs.org/docs/#api/en/extras/curves/CatmullRomCurve3 (from knowledge)

## Related
- [[Camera Systems]] · [[Animation and VFX in Roblox]] · [[Game Feel and Juice]]
- [[UI Development]] · [[Localisation of Roblox Games]] · [[Audio and Sound Design on Roblox]]
- [[Interaction Systems - ProximityPrompts, Doors, Keys and Pickups in Roblox]] · [[Character Movement Abilities in Roblox]] · [[Performance, Streaming and Mobile]]
- [[Places, Teleports and Server Management]] · [[Discovery and the Algorithm]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] · [[Roblox Development MOC]]
