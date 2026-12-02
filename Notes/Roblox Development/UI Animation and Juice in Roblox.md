---
created: 2026-12-02
updated: 2026-12-02
tags: [roblox, luau, ui, animation, juice, tweenservice]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Premium UI motion for Roblox in strict Luau: motion tokens, a conflict-free tween helper, spring-driven UI, Styling Transitions (StyleRule:SetPropertyTransitions, full release 27 Jul 2026), number roll-ups with abbreviations, world-to-HUD coin flights, a skippable crate/level-up reveal sequencer, chip-damage health bars, shine sweeps, screen wipes and teleport transitions, typewriter text, reduced-motion support and UI animation budgets."
use-when: ["Roblox menus, shops or HUDs feel flat and need motion", "animating currency counters, coin pickups, rewards, crates, level-ups or quest toasts", "adding screen transitions, loading screens or teleport transitions", "deciding between TweenService, springs and Styling Transitions for UI", "UI animations stutter, conflict or cost too much on phones"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-02
---

# UI Animation and Juice in Roblox

> [!summary] TL;DR
> - Use **one motion vocabulary**: 4 durations (0.08 / 0.15 / 0.25 / 0.45 s) and 4 easings (Quad Out for most, Back Out for pops, Quint Out for big moves, Sine InOut for loops). Put them in a `Motion` module and never hand-type `TweenInfo` elsewhere.
> - **Tweens for "go to X", springs for "follow X"**: TweenService for reveals, fades and one-shots; springs for draggable, hover-following and interrupted motion (a spring never jumps when retargeted). **Styling Transitions** (`StyleRule:SetPropertyTransitions`, full release 27 Jul 2026) give hover/press/state motion with no Luau per button.
> - **Animate `UIScale`, `Rotation`, `Position`, transparency — not `Size` inside layouts**; resizing a child of a `UIListLayout` relayouts siblings every frame.
> - Reward moments follow a **sequence**: anticipation → burst → reveal → details → claim, 1.5–3 s the first time, < 1 s on repeats, **always skippable**, with rarity scaling the celebration.
> - Respect `GuiService.ReducedMotionEnabled` (and `PreferredTransparency`): swap scale/shake/rotation for fades; keep information timing identical.

## Use this note when
- You've built the UI structure ([[UI Development]]) and now need it to feel like a top-chart game.
- You need specific animated components: counters, coin flights, reward reveals, transitions, bars.
- Read instead: [[Game Feel and Juice]] for the principles and recipe timings; [[UI Development]] for layout, scaling, modal manager and basic button juice; [[Animation and VFX in Roblox]] for the staged egg-hatch reveal; [[Motion and Micro-interactions]] for motion design outside Roblox; [[Roblox UI References]] and [[Sleek Game and Roblox UI References]] for visual targets.

## Motion tokens

| Token | Duration | Easing | Use |
|---|---|---|---|
| `instant` | 0.08 s | Quad Out | Press-down, hover tint, tick |
| `quick` | 0.15 s | Quad Out | Hover scale, small slides, toggles |
| `pop` | 0.25 s | Back Out | Item pops, badges, modal scale-in |
| `move` | 0.45 s | Quint Out | Panels sliding, page changes, flights |
| `exit` | 0.12–0.2 s | Quad In | Anything leaving (faster than entering) |
| `loop` | 1.2–2.4 s | Sine InOut (reverses) | Pulses, glows, bobbing |

Rules: enter slower than exit; one thing leads, the rest follow with 30–60 ms stagger; never animate more than ~3 properties on one element at once; avoid `Elastic` for anything the player reads (text wobble), and `Bounce` except for playful landings.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/Motion.luau
local GuiService = game:GetService("GuiService")
local TweenService = game:GetService("TweenService")

local Motion = {}

Motion.instant = TweenInfo.new(0.08, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
Motion.quick = TweenInfo.new(0.15, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
Motion.pop = TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
Motion.move = TweenInfo.new(0.45, Enum.EasingStyle.Quint, Enum.EasingDirection.Out)
Motion.exit = TweenInfo.new(0.15, Enum.EasingStyle.Quad, Enum.EasingDirection.In)
Motion.loop = TweenInfo.new(1.6, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true)

function Motion.reduced(): boolean
	return GuiService.ReducedMotionEnabled
end

-- One active tween per (instance, property-set key): starting a new one cancels the old.
local active: { [Instance]: { [string]: Tween } } = setmetatable({}, { __mode = "k" }) :: any

function Motion.tween(inst: Instance, info: TweenInfo, goals: { [string]: any }, key: string?): Tween
	local k = key or "default"
	local byKey = active[inst]
	if not byKey then
		byKey = {}
		active[inst] = byKey
	end
	local old = byKey[k]
	if old then
		old:Cancel()
	end
	local t = TweenService:Create(inst, info, goals)
	byKey[k] = t
	t.Completed:Once(function()
		if byKey[k] == t then
			byKey[k] = nil
		end
	end)
	t:Play()
	return t
end

-- Await helper for sequences (yields).
function Motion.play(inst: Instance, info: TweenInfo, goals: { [string]: any }, key: string?)
	local t = Motion.tween(inst, info, goals, key)
	if t.PlaybackState == Enum.PlaybackState.Playing then
		t.Completed:Wait()
	end
end

function Motion.scaleOf(gui: GuiObject): UIScale
	local s = gui:FindFirstChildOfClass("UIScale")
	if not s then
		s = Instance.new("UIScale")
		s.Parent = gui
	end
	return s :: UIScale
end

return Motion
```

`Motion.tween` fixes the most common UI-animation bug: two tweens fighting over the same property (hover-in and hover-out overlapping) so the element ends at the wrong size.

## Tween, spring or Styling Transition?

| Situation | Use | Why |
|---|---|---|
| Hover/press/selected visuals on many buttons | **Styling Transitions** on a StyleSheet | Declarative, native, no per-button scripts; transitions fire on style/tag/GuiState changes |
| One-shot reveal, fade, pop | TweenService via `Motion` | Exact timing; awaitable |
| Element that follows a moving target (cursor, drag, world point) | Spring | Retargets smoothly mid-motion |
| Interruptible panel open/close spam-clicked | Spring (or `Motion.tween` cancel) | No jumps |
| Looping idle pulse | Tween with `RepeatCount = -1, Reverses = true` | Cheap, one tween |
| Hundreds of small elements (inventory grid entrance) | Stagger with `task.delay` and keep ≤ ~30 live tweens | Budget |

### Styling Transitions (2026)
From the full-release post (27 Jul 2026): transitions run automatically when a styled value changes through the styling system (tag change, GuiState such as `:Hover`). Set them per property or with a `"*"` default:

Not run — check before use.

```lua
--!strict
-- Hover/press motion for every GuiButton tagged "Juicy" via a StyleSheet (no per-button scripts).
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local sheet = ReplicatedStorage:WaitForChild("UIStyles") :: StyleSheet -- linked to your ScreenGuis via StyleLink

local base = Instance.new("StyleRule")
base.Selector = ".Juicy"
base.Priority = 1
base:SetProperties({ BackgroundColor3 = Color3.fromRGB(255, 196, 0), Rotation = 0 })
base:SetPropertyTransitions({
	["*"] = TweenInfo.new(0.15, Enum.EasingStyle.Quad, Enum.EasingDirection.Out),
	BackgroundColor3 = TweenInfo.new(0.2, Enum.EasingStyle.Cubic, Enum.EasingDirection.Out),
})
base.Parent = sheet

local hover = Instance.new("StyleRule")
hover.Selector = ".Juicy:Hover"
hover.Priority = 2 -- must outrank the base rule
hover:SetProperties({ BackgroundColor3 = Color3.fromRGB(255, 216, 64), Rotation = -2 })
hover.Parent = sheet

-- Scale on hover via the UIScale pseudo-instance (selector syntax per the release post; verify in the Style Editor).
local hoverScale = Instance.new("StyleRule")
hoverScale.Selector = ".Juicy:Hover::UIScale"
hoverScale.Priority = 2
hoverScale:SetProperties({ Scale = 1.06 })
hoverScale.Parent = sheet
```

Limits: layout-driven size/position changes don't trigger transitions; a transition rule needs a higher `Priority` than the base; per-property transitions perform better than `"*"`. TweenService is not being deprecated. The exact pseudo-instance selector form (`::UIScale`) and whether a pseudo-instance's `Scale` transitions are **unverified** — test in the Style Editor.

## Spring-driven UI

Reuse the closed-form `Spring` module from [[Procedural Animation and IK in Roblox]] (frame-rate independent).

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/UISpring.luau — springs for Position/Rotation/Scale on GuiObjects.
local RunService = game:GetService("RunService")
local Spring = require(script.Parent.Parent.Spring)

export type UISpring = {
	setPosition: (self: UISpring, p: UDim2) -> (),
	setScale: (self: UISpring, s: number) -> (),
	setRotation: (self: UISpring, r: number) -> (),
	kick: (self: UISpring, scaleVel: number, rotVel: number) -> (),
	destroy: (self: UISpring) -> (),
}

local UISpring = {}
UISpring.__index = UISpring

function UISpring.new(gui: GuiObject, frequency: number?, damping: number?): UISpring
	local f, d = frequency or 5, damping or 0.6
	local scale = gui:FindFirstChildOfClass("UIScale") or Instance.new("UIScale", gui)
	local p = gui.Position
	local self = {
		_gui = gui,
		_scaleObj = scale,
		_pos = Spring.new(Vector2.new(p.X.Scale, p.Y.Scale), f, d),
		_off = Spring.new(Vector2.new(p.X.Offset, p.Y.Offset), f, d),
		_scale = Spring.new((scale :: UIScale).Scale, f * 1.4, d * 0.8),
		_rot = Spring.new(gui.Rotation, f, d),
		_conn = nil :: RBXScriptConnection?,
	}
	self._conn = RunService.PreRender:Connect(function(dt)
		local ps: Vector2 = self._pos:step(dt)
		local po: Vector2 = self._off:step(dt)
		gui.Position = UDim2.new(ps.X, po.X, ps.Y, po.Y)
		;(self._scaleObj :: UIScale).Scale = self._scale:step(dt)
		gui.Rotation = self._rot:step(dt)
	end)
	return setmetatable(self, UISpring) :: any
end

function UISpring.setPosition(self: any, p: UDim2)
	self._pos.target = Vector2.new(p.X.Scale, p.Y.Scale)
	self._off.target = Vector2.new(p.X.Offset, p.Y.Offset)
end
function UISpring.setScale(self: any, s: number)
	self._scale.target = s
end
function UISpring.setRotation(self: any, r: number)
	self._rot.target = r
end
-- A "boing": velocity impulse without moving the target.
function UISpring.kick(self: any, scaleVel: number, rotVel: number)
	self._scale:impulse(scaleVel)
	self._rot:impulse(rotVel)
end
function UISpring.destroy(self: any)
	self._conn:Disconnect()
end

return UISpring
```

Per-frame springs cost a little each; use them for a handful of hero elements (cursor-follow tooltip, dragged card, main currency icon), not every grid slot. Disconnect when hidden.

## Button feedback states

| State | Motion | Sound | Notes |
|---|---|---|---|
| Hover / gamepad select | scale 1.05, slight tilt −2°, brighten | soft tick (quiet) | Styling Transitions or `Motion.quick` |
| Press | scale 0.92 in 0.06 s | click | On `MouseButton1Down`/touch start for instant feel |
| Release (valid) | spring kick to 1.08 → settle 1.0 | — | `UISpring:kick(4, 0)` |
| Success (purchase/claim) | green flash, icon flies to destination, button "Claimed" with check pop | success chime | Server-confirmed; show pending spinner if > 150 ms |
| Invalid (can't afford/locked) | horizontal shake ±6 px × 3 in 0.3 s, price flashes red | low bonk | No shake under reduced motion — flash only |
| Hold-to-confirm (dangerous action) | radial/bar fill over 0.8–1.2 s, release cancels | rising tone | For rebirth, delete, sell-all |
| Disabled | 50 % transparency, no hover | — | Explain why in a tooltip |

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/Feedback.luau
local Motion = require(script.Parent.Motion)

local Feedback = {}

function Feedback.deny(gui: GuiObject, priceLabel: TextLabel?)
	if priceLabel then
		local original = priceLabel.TextColor3
		priceLabel.TextColor3 = Color3.fromRGB(255, 80, 80)
		Motion.tween(priceLabel, TweenInfo.new(0.4), { TextColor3 = original }, "color")
	end
	if Motion.reduced() then
		return
	end
	local start = gui.Position
	task.spawn(function()
		for _, dx in { -6, 6, -4, 4, -2, 0 } do
			Motion.play(gui, TweenInfo.new(0.05, Enum.EasingStyle.Sine), { Position = start + UDim2.fromOffset(dx, 0) }, "shake")
		end
		gui.Position = start
	end)
end

function Feedback.success(gui: GuiObject)
	local s = Motion.scaleOf(gui)
	if Motion.reduced() then
		return
	end
	s.Scale = 0.9
	Motion.tween(s, Motion.pop, { Scale = 1 }, "scale")
end

-- Hold-to-confirm: returns a function to call on release; resolves onDone if held long enough.
function Feedback.hold(fill: Frame, duration: number, onDone: () -> ()): () -> ()
	fill.Size = UDim2.fromScale(0, 1)
	local t = Motion.tween(fill, TweenInfo.new(duration, Enum.EasingStyle.Linear), { Size = UDim2.fromScale(1, 1) }, "hold")
	local finished = false
	local conn = t.Completed:Connect(function(state)
		if state == Enum.PlaybackState.Completed and not finished then
			finished = true
			onDone()
		end
	end)
	return function()
		conn:Disconnect()
		if not finished then
			Motion.tween(fill, Motion.exit, { Size = UDim2.fromScale(0, 1) }, "hold")
		end
	end
end

return Feedback
```

## Number roll-ups

Rules: ease-out over 0.3–0.8 s (longer for bigger jumps, capped), abbreviate big numbers (`1.25M`), keep width stable (fixed-width font or right-aligned), bump the label scale on arrival, rate-limit tick sounds (max ~12/s), and **snap to the server value** at the end.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/NumberRoll.luau
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Motion = require(script.Parent.Motion)

local SUFFIX = { "", "K", "M", "B", "T", "Qa", "Qi" }

local NumberRoll = {}

function NumberRoll.abbreviate(n: number): string
	if math.abs(n) < 1000 then
		return tostring(math.floor(n))
	end
	local tier = math.min(math.floor(math.log10(math.abs(n)) / 3), #SUFFIX - 1)
	local scaled = n / 10 ^ (tier * 3)
	local fmt = if scaled >= 100 then "%.0f%s" elseif scaled >= 10 then "%.1f%s" else "%.2f%s"
	local s = fmt:format(scaled, SUFFIX[tier + 1])
	if s:find(".", 1, true) then
		s = s:gsub("0+([A-Za-z]+)$", "%1") -- 1.20M -> 1.2M
		s = s:gsub("%.([A-Za-z]+)$", "%1") -- 10.K -> 10K
	end
	return s
end

export type Roller = { set: (self: Roller, value: number) -> (), destroy: (self: Roller) -> () }

function NumberRoll.new(label: TextLabel, initial: number, onTick: (() -> ())?): Roller
	local shown = initial
	local from, to = initial, initial
	local t, duration = 1, 0.5
	local lastTick = 0
	label.Text = NumberRoll.abbreviate(initial)
	local scale = Motion.scaleOf(label)
	local conn = RunService.PreRender:Connect(function(dt)
		if t >= 1 then
			return
		end
		t = math.min(1, t + dt / duration)
		local e = TweenService:GetValue(t, Enum.EasingStyle.Quart, Enum.EasingDirection.Out)
		shown = from + (to - from) * e
		label.Text = NumberRoll.abbreviate(shown)
		local now = os.clock()
		if onTick and now - lastTick > 1 / 12 then
			lastTick = now
			onTick()
		end
		if t >= 1 then
			label.Text = NumberRoll.abbreviate(to) -- exact final value
		end
	end)
	local self = {}
	function self.set(_: any, value: number)
		from, to = shown, value
		local jump = math.abs(to - from)
		duration = math.clamp(0.3 + math.log10(jump + 1) * 0.08, 0.3, 0.8)
		t = 0
		if value > from and not Motion.reduced() then
			scale.Scale = 1.15
			Motion.tween(scale, Motion.pop, { Scale = 1 }, "bump")
		end
	end
	function self.destroy(_: any)
		conn:Disconnect()
	end
	return self :: any
end

return NumberRoll
```

## Coin flight: world → HUD

The server awards currency; the client plays the flight from the pickup's screen position to the counter, and the counter rolls when coins **arrive** (cause → effect).

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/CoinFlight.luau
local TweenService = game:GetService("TweenService")
local RunService = game:GetService("RunService")
local Workspace = game:GetService("Workspace")

local CoinFlight = {}
local pool: { ImageLabel } = {}

local function take(template: ImageLabel, layer: GuiObject): ImageLabel
	local img = table.remove(pool) or template:Clone()
	img.Visible = true
	img.Parent = layer
	return img
end

local function bezier(a: Vector2, c: Vector2, b: Vector2, t: number): Vector2
	local u = 1 - t
	return a * (u * u) + c * (2 * u * t) + b * (t * t)
end

-- Fly `count` coins from a world point to `target` (a GuiObject); calls onArrive per coin.
function CoinFlight.fromWorld(worldPos: Vector3, target: GuiObject, template: ImageLabel, layer: GuiObject, count: number, onArrive: (i: number) -> ())
	local camera = Workspace.CurrentCamera
	local screen, onScreen = camera:WorldToViewportPoint(worldPos)
	local start = if onScreen then Vector2.new(screen.X, screen.Y) else camera.ViewportSize / 2
	local finish = target.AbsolutePosition + target.AbsoluteSize / 2
	local inset = layer.AbsolutePosition
	count = math.clamp(count, 1, 15)
	for i = 1, count do
		task.delay((i - 1) * 0.035, function()
			local img = take(template, layer)
			local spread = Vector2.new(math.random(-60, 60), math.random(-60, 20))
			local control = (start + finish) / 2 + Vector2.new(math.random(-120, 120), -160)
			local burstTo = start + spread
			local duration = 0.45 + math.random() * 0.2
			-- 1) small burst out
			img.Position = UDim2.fromOffset(start.X - inset.X, start.Y - inset.Y)
			local burst = TweenService:Create(img, TweenInfo.new(0.12, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), {
				Position = UDim2.fromOffset(burstTo.X - inset.X, burstTo.Y - inset.Y),
			})
			burst:Play()
			burst.Completed:Wait()
			-- 2) curved flight with ease-in (accelerates into the counter)
			local t = 0
			local conn: RBXScriptConnection
			conn = RunService.PreRender:Connect(function(dt)
				t = math.min(1, t + dt / duration)
				local e = t * t
				local p = bezier(burstTo, control, finish, e)
				img.Position = UDim2.fromOffset(p.X - inset.X, p.Y - inset.Y)
				img.Rotation = e * 180
				if t >= 1 then
					conn:Disconnect()
					img.Visible = false
					img.Parent = nil
					table.insert(pool, img)
					onArrive(i)
				end
			end)
		end)
	end
end

return CoinFlight
```

Hook-up: on the server-confirmed `CurrencyChanged(newValue, source)` event, compute `perCoin = (newValue - shown) / count`, fly coins, and in `onArrive` call `roller:set(shown + perCoin * i)`; at the last coin `roller:set(newValue)`. Bump the counter icon with `UISpring:kick(3, 10)`. Cap at 15 coins; pitch the arrival tick up by 2–3 % per coin.

## Reward reveal sequencer (crate, level-up, quest)

A data-driven sequence with skip. The **server** already decided the reward ([[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]; odds disclosure in [[Monetisation Policy, Safety and Age Rules]]).

| Phase | Crate open (Legendary) | Crate open (Common, repeat) | Level up |
|---|---|---|---|
| Anticipation | Crate shakes, growing 3 pulses (0.6 s), lid glows rarity colour | 1 pulse (0.15 s) | Bar fills to 100 %, white flash |
| Burst | Flash, rays rotate in, particles, camera shake 0.4 | Small flash | Radial burst, "LEVEL UP" Back-Out pop |
| Reveal | Item pops 0.6 → 1 (Back Out), rarity label typewriter | Item pops | New level number rolls up |
| Details | Stats slide in staggered 50 ms | Stats appear | Unlock list staggered |
| Claim | "Claim" button focused (gamepad), auto after 4 s | Auto after 1 s | "Continue" focused |
| Total | ~2.5 s | ~0.8 s | ~1.8 s |

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/RevealSequence.luau
local UserInputService = game:GetService("UserInputService")
local Motion = require(script.Parent.Motion)

export type Step = { name: string, run: (skip: () -> boolean) -> () }

local RevealSequence = {}

-- Runs steps in order; any tap/click/gamepad A sets skip, and steps should finish instantly when skip() is true.
function RevealSequence.run(steps: { Step })
	local skipped = false
	local conn = UserInputService.InputBegan:Connect(function(input, processed)
		if input.UserInputType == Enum.UserInputType.MouseButton1
			or input.UserInputType == Enum.UserInputType.Touch
			or input.KeyCode == Enum.KeyCode.ButtonA
			or input.KeyCode == Enum.KeyCode.Space then
			skipped = true
		end
	end)
	local function skip(): boolean
		return skipped
	end
	for _, step in steps do
		step.run(skip)
	end
	conn:Disconnect()
end

-- Helper: wait unless skipped.
function RevealSequence.wait(seconds: number, skip: () -> boolean)
	local t = 0
	while t < seconds and not skip() do
		t += task.wait()
	end
end

-- Example crate reveal built from steps.
export type CrateUi = {
	root: GuiObject, crate: ImageLabel, rays: ImageLabel, item: ImageLabel, rarity: TextLabel, flash: Frame,
}

function RevealSequence.crate(ui: CrateUi, itemImage: string, rarityName: string, color: Color3, firstTime: boolean)
	local pulses = if firstTime then 3 else 1
	local crateScale = Motion.scaleOf(ui.crate)
	local itemScale = Motion.scaleOf(ui.item)
	ui.root.Visible = true
	ui.item.Visible, ui.rays.Visible, ui.rarity.Visible = false, false, false
	ui.flash.BackgroundTransparency = 1
	RevealSequence.run({
		{ name = "anticipate", run = function(skip)
			for i = 1, pulses do
				if skip() then break end
				local amp = 0.06 * i
				Motion.play(crateScale, TweenInfo.new(0.1, Enum.EasingStyle.Quad), { Scale = 1 + amp }, "pulse")
				if not Motion.reduced() then
					ui.crate.Rotation = (if i % 2 == 0 then 1 else -1) * 4 * i
				end
				Motion.play(crateScale, TweenInfo.new(0.1, Enum.EasingStyle.Quad), { Scale = 1 }, "pulse")
				RevealSequence.wait(0.05, skip)
			end
			ui.crate.Rotation = 0
		end },
		{ name = "burst", run = function(_skip)
			ui.flash.BackgroundColor3 = color
			ui.flash.BackgroundTransparency = 0.2
			Motion.tween(ui.flash, TweenInfo.new(0.35, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { BackgroundTransparency = 1 }, "flash")
			ui.crate.Visible = false
			ui.rays.Visible = true
			ui.rays.ImageColor3 = color
			if not Motion.reduced() then
				Motion.tween(ui.rays, TweenInfo.new(8, Enum.EasingStyle.Linear, Enum.EasingDirection.InOut, -1), { Rotation = 360 }, "spin")
			end
		end },
		{ name = "reveal", run = function(skip)
			ui.item.Image = itemImage
			ui.item.Visible = true
			itemScale.Scale = if Motion.reduced() then 1 else 0.6
			Motion.tween(itemScale, Motion.pop, { Scale = 1 }, "pop")
			ui.rarity.Text = rarityName
			ui.rarity.TextColor3 = color
			ui.rarity.MaxVisibleGraphemes = 0
			ui.rarity.Visible = true
			for i = 1, #rarityName do
				if skip() then break end
				ui.rarity.MaxVisibleGraphemes = i
				task.wait(0.03)
			end
			ui.rarity.MaxVisibleGraphemes = -1
			RevealSequence.wait(if firstTime then 1.2 else 0.4, skip)
		end },
	})
end

return RevealSequence
```

Close with `Motion.exit` on the root, stop the ray spin (`Motion.tween` with a new goal or `Cancel`), and send focus back to the previous menu (gamepad).

## Health/progress bars with chip damage and shine

- **Chip bar:** two fills — the front snaps to the new value instantly (or in 0.08 s), a lighter "ghost" bar behind waits 0.35 s then eases down over 0.4 s. Damage reads as an amount, not just a state.
- **Heal:** ghost bar jumps up first in green, front fill eases up 0.3 s.
- **Shine sweep:** a white `UIGradient` with a narrow transparency band; tween `Offset` from (−1, 0) to (1, 0) over 0.6 s every 3–4 s on "new"/"claimable" items. One loop per visible item, max a few on screen.
- **Progress complete:** fill eases to 100 %, 1–2 frame white flash, a single pulse, then the next goal slides in.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/ChipBar.luau
local Motion = require(script.Parent.Motion)

export type ChipBar = { set: (self: ChipBar, fraction: number) -> () }

local ChipBar = {}

function ChipBar.new(front: Frame, ghost: Frame): ChipBar
	local current = 1
	local token = 0
	local self = {}
	function self.set(_: any, fraction: number)
		fraction = math.clamp(fraction, 0, 1)
		token += 1
		local my = token
		if fraction < current then
			Motion.tween(front, Motion.instant, { Size = UDim2.fromScale(fraction, 1) }, "fill")
			task.delay(0.35, function()
				if my == token then
					Motion.tween(ghost, TweenInfo.new(0.4, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = UDim2.fromScale(fraction, 1) }, "fill")
				end
			end)
		else
			ghost.Size = UDim2.fromScale(fraction, 1)
			Motion.tween(front, TweenInfo.new(0.3, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Size = UDim2.fromScale(fraction, 1) }, "fill")
		end
		current = fraction
	end
	return self :: any
end

return ChipBar
```

(Animating `Size` is fine here because the fills are not children of a layout; they sit inside a clipped container frame.)

## Screen transitions

| Transition | How | Use |
|---|---|---|
| Fade through black | Full-screen Frame, transparency 1 → 0 (0.25 s) → action → 0 → 1 (0.3 s) | Teleports within a place, respawn |
| Diagonal wipe | Full-screen Frame with a `UIGradient` (Transparency 0 / 1 hard edge, Rotation 30°); tween `Offset` X from −1 to 1 | Stylish menu → gameplay |
| Iris (circle) | Big ring image (transparent centre, opaque outside) scaled from 3 → 0 around the player's screen position | Cartoon games, level end |
| Shop slide | Panel `Position` from off-screen with `Motion.move`; background dim 0 → 0.4 | Menus ([[UI Development]] modal manager) |
| Teleport | `TeleportService:SetTeleportGui(gui)` with the same look as your fade so the destination's loading screen continues it ([[Places, Teleports and Server Management]]) | Cross-place |

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/UI/Wipe.luau — gradient wipe that covers, runs a callback, then uncovers.
local Motion = require(script.Parent.Motion)

local Wipe = {}

function Wipe.run(cover: Frame, gradient: UIGradient, during: () -> ())
	cover.Visible = true
	if Motion.reduced() then
		cover.BackgroundTransparency = 1
		Motion.play(cover, TweenInfo.new(0.25), { BackgroundTransparency = 0 }, "fade")
		during()
		Motion.play(cover, TweenInfo.new(0.3), { BackgroundTransparency = 1 }, "fade")
		cover.Visible = false
		return
	end
	cover.BackgroundTransparency = 0
	gradient.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0),
		NumberSequenceKeypoint.new(0.499, 0),
		NumberSequenceKeypoint.new(0.5, 1),
		NumberSequenceKeypoint.new(1, 1),
	})
	gradient.Rotation = 30
	gradient.Offset = Vector2.new(-1, 0)
	Motion.play(gradient, TweenInfo.new(0.35, Enum.EasingStyle.Quint, Enum.EasingDirection.InOut), { Offset = Vector2.new(0.5, 0) }, "wipe")
	during()
	Motion.play(gradient, TweenInfo.new(0.35, Enum.EasingStyle.Quint, Enum.EasingDirection.InOut), { Offset = Vector2.new(1.5, 0) }, "wipe")
	cover.Visible = false
end

return Wipe
```

## Small touches that add up

- **Typewriter text:** `TextLabel.MaxVisibleGraphemes` stepped 30–60 chars/s; tap to complete instantly. Works with RichText.
- **Toast stack:** new toasts slide in from the top-right with `Motion.pop`, older ones move down (`Motion.quick`), each leaves with `Motion.exit` after 3 s; max 3 visible; merge duplicates ("+3 Coins ×4").
- **Notification badge:** pulse with `Motion.loop` scale 1 → 1.12 only while unclaimed; stop when opened.
- **Idle hints:** after 8 s of no input on a menu, gently bob the primary button once — never loop forever.
- **Group fades:** `CanvasGroup.GroupTransparency` fades a whole panel correctly (children don't show through each other), but it renders to a texture — use only for transitions and keep it small ([[UI Development]] covers CanvasGroup cost).
- **Rotating sunbursts:** one large rays image rotated by a looped tween; ≤ 1–2 visible ([[Game Feel and Juice]] budget table).
- **2026 additions:** RDC 2026 announced UI blur, text shadows, improved gradients and animated image containers / sprite-sheet import for late 2026 — **unverified** release state as of 2026-12-02; until then, fake blur with a dim + low-res screenshot-free gradient.

## Accessibility and settings

| Setting | Source | What it changes |
|---|---|---|
| Reduce Motion | `GuiService.ReducedMotionEnabled` (read-only, platform setting) | Replace scale pops, shakes, spins and wipes with fades; keep durations similar |
| Preferred transparency | `GuiService.PreferredTransparency` | Multiply background transparencies (docs sample) |
| Preferred text size | `GuiService.PreferredTextSize` | Re-flow text; avoid animations that assume fixed text sizes |
| In-game "Effects intensity" | Your own setting | Scales celebration tier, particle counts, shake |
| Flash limit | Always | ≤ 3 full-screen flashes per second |

## Budgets

| Item | Phone budget | Why |
|---|---|---|
| Concurrent tweens | ≤ 20–30 | Each updates every frame |
| Per-frame springs | ≤ 6 | Lua work every frame |
| Coin images in flight | ≤ 15 | Instance churn (pool them) |
| Looping shines/pulses | ≤ 4 visible | Constant cost |
| CanvasGroups animating | 1 at a time | Render-to-texture |
| Rotating large images | ≤ 2 | Fill rate |

Measure: MicroProfiler (Ctrl+F6) — look for many `TweenService` / `RenderStepped` labels and layout passes ([[VFX and Animation Performance in Roblox]]).

## What great looks like
- [ ] Every interactive element reacts within 1 frame (press visual on input-down).
- [ ] All motion uses the shared tokens; nothing feels randomly timed.
- [ ] Hover-in/out spam never leaves a button at the wrong size (tween cancellation or springs).
- [ ] Currency always flies from its source and the counter rolls as coins land; the final number equals the server value.
- [ ] Reward reveals scale with rarity, last ≤ 3 s first time, ≤ 1 s on repeats, skippable by tap/click/gamepad.
- [ ] Damage reads as an amount (chip bar), progress completion has a moment.
- [ ] Transitions hide loads and teleports seamlessly; no white flash between places.
- [ ] Reduced motion replaces movement with fades; no information is lost.
- [ ] Phone budget respected: no frame drops when opening the shop with 40 items.

## Worked example 1: simulator HUD and egg shop polish pass

1. Replace all ad-hoc `TweenInfo.new` calls with `Motion` tokens; add `Motion.tween` cancellation everywhere.
2. Buttons tagged `Juicy` get Styling Transitions for hover/press; purchase buttons use `Feedback.success`/`deny`.
3. Coin counter: `NumberRoll` + `CoinFlight.fromWorld` from each collected orb; arrival ticks rate-limited.
4. Egg shop opening: background dim 0 → 0.4, panel slides with `Motion.move`, items stagger in 30 ms each (max 12 animated; the rest appear).
5. Hatch: the server result plays through `RevealSequence` (or the staged reveal in [[Animation and VFX in Roblox]]); Legendary+ adds rays and shake; repeats are fast.
6. Measure on a low-end phone: shop open < 1 frame drop; 15-coin bursts stay smooth.

## Worked example 2: horror game diegetic UI

Horror wants restraint ([[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]).

1. No bouncy pops: tokens swapped to Sine/Quad only, durations +50 %.
2. Objective text uses typewriter at 25 chars/s with a faint flicker (transparency noise ±0.1) — flicker disabled under reduced motion.
3. Sanity/health bar uses the chip bar with a dark red ghost; heartbeat pulse on the vignette when low.
4. Item pickup toast slides in quietly from the bottom; no confetti.
5. Death transition: slow fade through black (1.2 s) with a muffled sound; respawn wipe is a plain fade.

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| New `TweenInfo` literals everywhere | Inconsistent feel | `Motion` tokens |
| Overlapping tweens on the same property | Ends at wrong values | Cancel previous (`Motion.tween` keys) or springs |
| Tweening `Size` of children in a `UIListLayout` | Relayout every frame, siblings jitter | `UIScale` on the child |
| Counter jumps straight to the new value | No cause → effect | Roll-up when coins arrive |
| Unskippable 5 s reveals | Annoying at the 50th open | Skippable, faster repeats |
| `while true do ... wait()` animation loops | Deprecated wait, never stops | Looped tween or `PreRender` with disconnect |
| Shaking the whole ScreenGui | Nauseating, unreadable | Shake the specific element |
| Ignoring `ReducedMotionEnabled` | Accessibility failure | Fade alternatives |
| Celebrating every action at max | Nothing feels special | Intensity tiers by importance and rarity |
| Animating the counter from client-side predicted values only | Drifts from server | Snap to the server value at the end |

## FAQ

**Q: TweenService or Styling Transitions for hover?**
Styling Transitions if you use StyleSheets — less code and native. TweenService if your UI isn't on the styling system yet.

**Q: Do springs replace tweens?**
No. Springs are for following and interruption; tweens are for scripted, timed sequences.

**Q: How do I animate a UI element from a 3D object?**
`Camera:WorldToViewportPoint` for the start, `AbsolutePosition` for the end, minus the parent's `AbsolutePosition` (insets) — see `CoinFlight`.

**Q: Why does my UI animation stutter on phones?**
Too many simultaneous tweens, layout children resizing, or CanvasGroups animating. Check the budgets table and the MicroProfiler.

**Q: How fast should a counter roll?**
0.3–0.8 s depending on jump size, ease-out, exact at the end.

## Pitfalls
- **`IgnoreGuiInset` mismatch** → flights land offset. Use the layer's `AbsolutePosition` as the origin.
- **Pooled images keep old rotation/colour** → reset properties on take.
- **Ray spin tween never stopped** → hidden UI still costs. Cancel when closing.
- **`Completed:Wait()` on a tween that was cancelled** → `Completed` still fires with `Cancelled`; check the state.
- **Typewriter on localised text** → count graphemes, not bytes (`MaxVisibleGraphemes` handles it).

## Unverified / changes fast
- Styling Transitions: pseudo-instance selector syntax and which pseudo-instance properties transition — check the Style Editor.
- RDC 2026 UI blur, text shadows, improved gradients, animated image containers (late 2026).
- `GuiService.ReducedMotionEnabled` change signal behaviour (read-only, hidden in the class list).
- Exact cost of `TweenService` tweens vs per-frame Lua on low-end devices: budgets above are practical, not official.

## Real-world references
- Top simulators (pet and clicker games) use coin flights, roll-up counters and rarity-scaled hatch reveals as their core feedback loop.
- Mobile hits (Clash Royale chest opens, Brawl Stars Starr Drops) are the reference for anticipation → burst → reveal pacing with fast repeats.
- Apple's Human Interface Guidelines and Material motion guidance recommend shorter exits than entrances and reduced-motion fallbacks — mirrored in the tokens.

## Sources
- https://devforum.roblox.com/t/full-release-styling-transitions/4646870 — beta 21 May 2026, full release 27 Jul 2026, `SetPropertyTransitions`, limits (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/TweenService — `Create`, `GetValue`, `SmoothDamp` (checked 2026-12-02).
- https://create.roblox.com/docs/reference/engine/classes/GuiService — `ReducedMotionEnabled`, `PreferredTransparency`, `PreferredTextSize` (checked 2026-12-02).
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 — late-2026 UI features (checked 2026-12-02).

## Related
- [[UI Development]]
- [[Game Feel and Juice]]
- [[Animation and VFX in Roblox]]
- [[Motion and Micro-interactions]]
- [[Roblox UI References]]
- [[Sleek Game and Roblox UI References]]
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
- [[Procedural Animation and IK in Roblox]]
- [[VFX and Animation Performance in Roblox]]
- [[Accessibility Checklist]]
- [[Roblox Development MOC]]
