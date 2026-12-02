---
created: 2026-11-27
updated: 2026-12-02
verified: 2026-11-28
tags: [roblox, ui]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Building Roblox UI that works on phone, tablet, PC and console: ScreenGui settings, Scale vs Offset, constraints, safe insets, layouts and flex, a global UIScale pattern, modal manager and button juice code, gamepad selection, text/localisation, performance, simulator UI conventions and 2026 engine UI features."
use-when: ["building HUDs, shops, inventories or menus in Roblox", "UI looks wrong or is cut off on phones", "making menus work with gamepad and touch", "choosing a UI library or plain Instances", "adding tweens and juice to Roblox buttons"]
stack: [roblox, luau]
level: intermediate
---

# UI Development

> [!summary] TL;DR
> - Roblox 2D UI lives in `ScreenGui`s under `StarterGui` (cloned into each `PlayerGui`). Design for a **phone first**, then check tablet, PC and console.
> - **Scale** for size/position, small **Offset** for padding; lock shapes with `UIAspectRatioConstraint`; keep text ≥ 9 px with `UITextSizeConstraint`.
> - `ScreenGui.ScreenInsets = CoreUISafeInsets` keeps UI away from notches and the Roblox top bar. Set `ResetOnSpawn = false` on persistent UI.
> - One `UIScale` per ScreenGui driven by viewport size keeps pixel-designed menus consistent across devices.
> - UI is **display only**: it sends intent to the server and shows replicated state. Never trust UI state for purchases.
> - Paid random items need odds shown before purchase ([[Monetisation Policy, Safety and Age Rules]]).

## Use this note when
- You're building or fixing any 2D UI in a Roblox game.
- UI breaks on mobile, overlaps the top bar, or can't be used with a controller.
- Read instead: [[Roblox UI References]] for visual examples; [[Game Menus Inventory Shop and Onboarding]] and [[Game UI Types and HUD Design]] for design; [[Frameworks and Libraries]] for React-Lua/Fusion/Vide code.

## ScreenGui settings that matter

| Property | Set to | Why |
|---|---|---|
| `ResetOnSpawn` | `false` for HUD/menus | Otherwise UI is recreated (and state lost) on every respawn |
| `ScreenInsets` | `CoreUISafeInsets` (default for most) | Avoids notches **and** Roblox top-bar buttons |
| `ZIndexBehavior` | `Sibling` | Predictable layering by tree order + `ZIndex` |
| `DisplayOrder` | HUD 0, menus 10, popups 20, toasts 30 | Which ScreenGui draws on top |
| `IgnoreGuiInset` | Legacy; prefer `ScreenInsets` | |
| `Enabled` | Toggle whole screens | Cheaper than hiding each child |

`ScreenInsets` options: `CoreUISafeInsets` (avoids notches **and** Roblox top-bar buttons), `DeviceSafeInsets` (notches only), `None` (may be hidden under cutouts — only for full-bleed backgrounds).

## Sizing: Scale vs Offset

- `UDim2.new(scaleX, offsetX, scaleY, offsetY)` — **Scale** is a fraction of the parent, **Offset** is pixels. Helpers: `UDim2.fromScale(x, y)`, `UDim2.fromOffset(x, y)`.
- Rule of thumb: Scale for layout/size, small Offsets for padding/strokes. Pure Offset UI breaks on phones; pure Scale UI stretches — fix with constraints.
- `AnchorPoint = Vector2.new(0.5, 0.5)` + `Position = UDim2.fromScale(0.5, 0.5)` centres anything.

| Modifier | Purpose |
|---|---|
| `UIAspectRatioConstraint` | Lock width:height (stops buttons/icons stretching); overrides layouts |
| `UISizeConstraint` | Min/Max pixel size |
| `UITextSizeConstraint` | Min/Max text size — **don't go below 9** |
| `TextScaled` | Text fits container (respects the text constraint) |
| `UIScale` | Multiplies size of a whole subtree, including `UIStroke`/`UICorner` — great for a global scale or hover pop |
| `AutomaticSize` | Grow for localised text |
| `UIListLayout` / `UIGridLayout` / `UIPadding` / `UIFlexItem` | Layout |
| `UICorner`, `UIStroke`, `UIGradient` | Rounded corners, outlines, gradients |

### Layouts and flex
- `UIListLayout`: `FillDirection`, `Padding`, `SortOrder = LayoutOrder` (then set `LayoutOrder` on children), `HorizontalAlignment`/`VerticalAlignment`, `Wraps`, and flex options `HorizontalFlex`/`VerticalFlex` (`Fill`, `SpaceBetween`, `SpaceAround`, `SpaceEvenly`).
- `UIFlexItem` on a child: `FlexMode` (`Grow`, `Shrink`, `Fill`, `Custom` with `GrowRatio`/`ShrinkRatio`).
- `UIGridLayout`: `CellSize` (use Scale + `UIAspectRatioConstraint` on the grid for square cards), `CellPadding`, `FillDirectionMaxCells`.
- Scrolling lists: `ScrollingFrame` with `AutomaticCanvasSize = Y` and `CanvasSize = UDim2.new()`; `ScrollBarThickness` ~6–8.

### UIStroke tip
`UIStroke.ApplyStrokeMode = Contextual` outlines **text** inside a label/button; `Border` outlines the frame. Stroke thickness is pixels, so scale it with `UIScale` (which does scale strokes) for small screens.

## A common responsive pattern — one UIScale driven by viewport

Not run — check before use. (Community pattern; tune base resolution and clamps per game.)

```lua
--!strict
-- LocalScript: scale all menus relative to a 1920x1080 design
local camera = workspace.CurrentCamera
local gui = script.Parent :: ScreenGui
local uiScale = gui:FindFirstChildOfClass("UIScale")
if not uiScale then
	uiScale = Instance.new("UIScale")
	uiScale.Parent = gui
end
local scaler = uiScale :: UIScale

local function update()
	local vp = camera.ViewportSize
	scaler.Scale = math.clamp(math.min(vp.X / 1920, vp.Y / 1080) * 1.0, 0.5, 1.5)
end
camera:GetPropertyChangedSignal("ViewportSize"):Connect(update)
update()
```

Phones in landscape are ~800–900 px tall in logical pixels, so pixel-designed 1080p menus land around 0.75–0.85 scale; check touch targets stay ≥ ~44 px after scaling.

## Code: modal manager (one menu open at a time)

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/Client/Controllers/MenuController.luau
local TweenService = game:GetService("TweenService")

local OPEN_INFO = TweenInfo.new(0.18, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
local CLOSE_INFO = TweenInfo.new(0.12, Enum.EasingStyle.Quad, Enum.EasingDirection.In)

local current: GuiObject? = nil
local scales: { [GuiObject]: UIScale } = {}

local function scaleOf(frame: GuiObject): UIScale
	local s = scales[frame]
	if not s then
		s = frame:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
		s.Parent = frame
		scales[frame] = s
	end
	return s :: UIScale
end

local MenuController = {}

function MenuController.close()
	local frame = current
	if not frame then
		return
	end
	current = nil
	local tween = TweenService:Create(scaleOf(frame), CLOSE_INFO, { Scale = 0 })
	tween.Completed:Once(function()
		if current ~= frame then
			frame.Visible = false
		end
	end)
	tween:Play()
end

function MenuController.open(frame: GuiObject)
	if current == frame then
		MenuController.close() -- toggle
		return
	end
	MenuController.close()
	current = frame
	local s = scaleOf(frame)
	s.Scale = 0.6
	frame.Visible = true
	TweenService:Create(s, OPEN_INFO, { Scale = 1 }):Play()
end

return MenuController
```

Wire the left-rail buttons: `shopButton.Activated:Connect(function() MenuController.open(shopFrame) end)`. Close on the X button and on `Escape`/`ButtonB` via the Input Action System.

## Code: button juice

Not run — check before use.

```lua
--!strict
local TweenService = game:GetService("TweenService")
local FAST = TweenInfo.new(0.08, Enum.EasingStyle.Quad)

local function juice(button: GuiButton)
	local s = button:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	s.Parent = button
	local scale = s :: UIScale
	button.MouseEnter:Connect(function()
		TweenService:Create(scale, FAST, { Scale = 1.06 }):Play()
	end)
	button.MouseLeave:Connect(function()
		TweenService:Create(scale, FAST, { Scale = 1 }):Play()
	end)
	button.MouseButton1Down:Connect(function()
		TweenService:Create(scale, FAST, { Scale = 0.94 }):Play()
	end)
	button.MouseButton1Up:Connect(function()
		TweenService:Create(scale, FAST, { Scale = 1.06 }):Play()
	end)
end

return juice
```

Use `Activated` (not `MouseButton1Click`) for the actual action — it fires for mouse, touch and gamepad. More juice ideas: [[Game Feel and Juice]], [[Motion and Micro-interactions]].

## Gamepad and console

- Set `Selectable = true` on interactive elements; Roblox moves selection automatically, or set `NextSelectionUp/Down/Left/Right`.
- On menu open: `GuiService.SelectedObject = firstButton` (only when a gamepad is the last input type — check `UserInputService:GetLastInputType()` or `InputAction.PreferredBinding`).
- `SelectionGroup` / `GuiObject.SelectionBehavior*` keep selection inside a modal.
- Show button hints with `InputActionLabel` (Studio Beta at last check, **unverified** release state) or your own icons swapped by input type.
- Console screens: keep important UI inside ~90% of the screen (TV overscan).

## Text, fonts and localisation

- Set fonts with `FontFace = Font.fromName("BuilderSans", Enum.FontWeight.Bold)` (or `Font.fromEnum(Enum.Font.GothamBold)` for legacy enum fonts). Builder Sans is Roblox's current UI font; chunky simulator styles often use Fredoka One / Luckiest Guy style faces — check what's in the font picker (**verify** names).
- `RichText = true` for inline colour/bold: `<font color="#58CC02">+100</font>` (inside code here so it isn't read as a tag).
- `AutoLocalize` + the Localization table (Creator Hub) translates UI text; leave room with `AutomaticSize` (German/Portuguese run ~30% longer).
- Number formatting: abbreviate (1.2K, 3.4M) — see the HUD code in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]].
- Player-written text shown to others must be filtered (`TextService:FilterStringAsync`).

## Special containers

| Container | Use | Cost |
|---|---|---|
| `CanvasGroup` | Fade a whole panel (`GroupTransparency`) | Renders to a texture — memory heavy; avoid many |
| `ViewportFrame` | 3D pet/item previews in UI | Expensive; limit visible count, use images for grids |
| `BillboardGui` | Name tags, damage numbers, prompts above parts | Set `MaxDistance`; pool damage numbers |
| `SurfaceGui` | Screens/signs on parts | `PixelsPerStud` controls clarity and memory |
| `ProximityPrompt` | "Press E to open" interactions | Built-in cross-platform; server validates the action |
| `Path2D` | Vector lines/curves in UI | Newer; clipping with rotation fixed in 2026 |

## UI performance
- UI draw calls matter (community guidance: worry above ~150). Fewer unique images; use sprite sheets (`ImageRectOffset`/`ImageRectSize`).
- Hide closed menus with `Visible = false` (or disable their ScreenGui), not by moving them off screen.
- Don't rebuild lists every frame; update only changed cards. Pool item cards.
- Animate with `UIScale`/`Position` tweens; avoid tweening `Size` of layout children (forces re-layout).

## UI libraries
- **React-Lua** — most mature, Roblox-maintained, React mental model; best with Rojo.
- **Fusion 0.3** — reactive state (`Value`, `Computed`, `Observer`, scopes) building real Instances; good fit for Luau-native devs.
- **Vide** — Solid-style, concise, fully typecheckable, roblox-ts JSX.
- Plain Instances + a small tween helper is fine for many simulators.
More in [[Frameworks and Libraries]].

## Simulator / tycoon UI conventions (community practice, not official rules)
- **Left-side vertical rail** of big icon buttons (Shop, Pets/Inventory, Rebirth, Quests, Codes, Settings).
- **Currency counters** top/centre-left with animated "+N" pop-ups.
- **Modal windows** (one open at a time) with a large close button, tabs, grid of item cards showing price/odds.
- **Button states**: claim / claimed / locked / not enough currency — always visually distinct.
- **Daily rewards, timed gifts and rebirth** popups for return loops; keep them dismissable.
- For any paid random item (eggs, crates) the **odds must be visible before purchase** — see [[Monetisation Policy, Safety and Age Rules]].
- Use client-side tweens for juice; never trust UI state for purchases — the server decides ([[Client-Server Architecture and Remote Security]]).
- Show Robux prices from `MarketplaceService:GetProductInfoAsync`, not typed in the UI ([[Monetisation]]).

## New/coming UI engine features
- `StarterGui.ClipsDescendantsSupportsRotation` (opt-in July 2026; default Aug 2026; property removed Nov 2026) — clipping now works for rotated elements and Path2D.
- RDC 2026 "2D capabilities" (late 2026): **UI blur, text shadows, improved gradients**, animated image containers, sprite-sheet import, orthographic camera. Availability as of 2026-11-28: **unverified** — check release notes before depending on them.

## Accessibility
- Minimum text ~14 px on phone after scaling for body text; never below 9.
- Don't rely on colour alone for rarity/state — add icons or labels (colour-blind players).
- High contrast for text on busy backgrounds (stroke or shadow).
- Respect the player's reduced-motion expectations: keep shakes and flashes short; offer a setting.
- Full list: [[Accessibility Checklist]].

## Safe areas, insets and the top bar (detail)

- `ScreenGui.ScreenInsets` is the modern control. `CoreUISafeInsets` keeps content below the Roblox top bar buttons (menu, chat, backpack toggles) *and* inside device cutouts; `DeviceSafeInsets` only avoids notches and rounded corners; `None` is full-bleed.
- `GuiService:GetGuiInset()` returns two `Vector2` values (top-left and bottom-right inset in pixels). Use it only for maths that must line up with the inset area (for example a custom top bar). Don't hard-code `36` px; the top bar height changed with the 2023–2024 top bar redesign and differs by device.
- `GuiService.TopbarInset` (a `Rect`) describes the free space *inside* the top bar row, between Roblox's own buttons. Listen with `GuiService:GetPropertyChangedSignal("TopbarInset")` if you place a currency chip up there. Roblox's rules forbid covering or imitating the core buttons.
- `ScreenGui.SafeAreaCompatibility` and `ClipToDeviceSafeArea` are older safe-area properties; leave them at defaults when `ScreenInsets` is set.
- `ScreenGui.AbsoluteSize` is the usable size after insets. Base your `UIScale` maths on it (or on `camera.ViewportSize` if you want the whole screen).

## Input detection and selection (detail)

| API | Use |
|---|---|
| `UserInputService.PreferredInput` | `Enum.PreferredInput` (`KeyboardAndMouse`, `Gamepad`, `Touch`); fires `GetPropertyChangedSignal`. Newer than `GetLastInputType` — check it exists in your Studio build (**unverified** release date) |
| `UserInputService:GetLastInputType()` / `LastInputTypeChanged` | Fallback: map `Gamepad1..8` to gamepad, `Touch` to touch |
| `GuiService.SelectedObject` | The highlighted button for gamepad navigation; set to `nil` to leave selection mode |
| `GuiService:Select(parent)` | Selects the first selectable descendant of `parent` |
| `GuiService.AutoSelectGuiEnabled` | Lets the "select" key (ButtonSelect) enter UI selection |
| `GuiObject.SelectionGroup = true` | Keeps navigation inside that container (a modal) |
| `GuiObject.SelectionBehaviorUp/Down/Left/Right = Stop` | Stops the selection leaving the edge of a group |
| `GuiObject.SelectionImageObject` | Custom highlight (a Frame with `UIStroke`) instead of the default blue-white ring |
| `GuiObject.Interactable` | `false` makes a button ignore input without hiding it (locked state) |
| `GuiObject.SelectionOrder` | Lower numbers win when the engine picks the next selectable |

Rules that save time:
- Only set `SelectedObject` when the preferred input is a gamepad. On touch it draws a ring nobody asked for.
- When a modal closes, put selection back on the button that opened it, or `nil`.
- Give every interactive element `Selectable = true` and every decorative one `Selectable = false` (images over buttons steal selection otherwise).

## Flex layouts in practice

`UIListLayout` with flex replaced most hand-maths in 2024–2026:

| Goal | Setting |
|---|---|
| Tab bar where tabs share width | `FillDirection = Horizontal`, `HorizontalFlex = Fill` |
| Price chip that grows with text | Child `AutomaticSize = X` + `UIFlexItem.FlexMode = None` |
| Title left, close button right | `HorizontalFlex = SpaceBetween` |
| Wrap item cards onto new rows | `Wraps = true` (cards keep their own size) |
| One child takes the rest of the space | `UIFlexItem.FlexMode = Fill` on that child |
| Align items on each wrapped line | `ItemLineAlignment` on the layout (or per child on `UIFlexItem`) |

`UIGridLayout` is still the simplest for fixed square item grids; switch to `UIListLayout` + `Wraps` when cards have different widths.

## UIStroke, UICorner and UIGradient (detail)

- `UIStroke.Thickness` is in pixels; a `UIScale` above it scales it. `LineJoinMode` (`Round`, `Bevel`, `Miter`) matters on sharp corners. `Transparency` and `Color` animate fine with `TweenService`.
- Thick text strokes (3–4 px) are the "simulator look"; pair with `UIStroke.ApplyStrokeMode = Contextual` on the `TextLabel` itself.
- `UICorner.CornerRadius` takes a `UDim`; `UDim.new(0.5, 0)` gives a pill/circle for any size.
- `UIGradient` with `Rotation = 90` and a two-stop `ColorSequence` (for example `#FFD84D` to `#FF9F1C` for a gold button) is cheap; animate `Offset` for a shine sweep instead of a second image.
- Newer `UIStroke` options for stroke position (inner/centre/outer) and scale-based sizing appeared as betas in 2025 — release state **unverified**; test before relying on them.

## CanvasGroup cost (detail)

`CanvasGroup` draws its children into an off-screen texture, then draws that texture once. That makes `GroupTransparency` fades and `GroupColor3` tints look correct, but:
- The texture is roughly `AbsoluteSize.X × AbsoluteSize.Y × 4` bytes. A full-screen group on a 2,400 × 1,080 phone is about 10 MB of texture memory.
- The engine may lower the texture resolution under memory pressure, so text inside can look soft.
- Children re-render to the texture whenever anything inside changes — a ticking timer inside a `CanvasGroup` re-renders the whole group every second.
- Use one for the open/close fade of a modal, then set `GroupTransparency = 0` and keep it static. For many cards, fade each with `TextTransparency`/`ImageTransparency` tweens instead.

## Worked example

Build the **egg shop modal** for the simulator in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: it shows the Starter Egg's price and full odds before purchase, scales on every device, works with a gamepad, and sends only intent (`Hatch(eggId)`) to the server. The server side (`EggService` with `RateLimit.new(2, 3)`, `Guard.oneOf(Config.Eggs)`, `PolicyService` fail-closed) is already in that walkthrough; this adds one small server piece and the client.

### Step 1 — Tell the client whether paid random items are restricted

The server already works out `ArePaidRandomItemsRestricted`. Mirror it to a player attribute so the UI can hide the Hatch button and show the earnable alternative. The client only *displays* this; the server still blocks the hatch.

Not run — check before use.

```lua
--!strict
-- server/Services/EggService.luau  (add inside loadPolicy, after setting restricted[player])
local function publishPolicy(player: Player, isRestricted: boolean)
	-- Display hint only. EggService still checks restricted[player] on every Hatch.
	player:SetAttribute("PaidRandomRestricted", isRestricted)
end

-- in loadPolicy:
-- restricted[player] = not ok or (info :: any).ArePaidRandomItemsRestricted == true
-- publishPolicy(player, restricted[player])
```

### Step 2 — Pure odds formatting in shared code

Odds come from the same `Config.Eggs` the server rolls with, so the display can never drift from the real weights. Keep it pure so Lune/Jest can test it ([[Studio Workflow, Tooling and Testing]]).

Not run — check before use.

```lua
--!strict
-- shared/OddsDisplay.luau
local Types = require(script.Parent.Types)

export type OddsRow = { petId: string, percent: number, label: string }

local OddsDisplay = {}

local function formatPercent(p: number): string
	if p <= 0 then
		return "0%"
	elseif p < 0.01 then
		return "<0.01%"
	elseif p < 1 then
		return string.format("%.2f%%", p)
	elseif p < 10 then
		return string.format("%.1f%%", p)
	end
	return string.format("%d%%", math.floor(p + 0.5))
end

function OddsDisplay.rows(egg: Types.EggDef): { OddsRow }
	local total = 0
	for _, entry in egg.odds do
		total += entry.weight
	end
	local out: { OddsRow } = {}
	for _, entry in egg.odds do
		local percent = if total > 0 then entry.weight / total * 100 else 0
		table.insert(out, { petId = entry.petId, percent = percent, label = formatPercent(percent) })
	end
	-- rarest last, like most simulator shops
	table.sort(out, function(a: OddsRow, b: OddsRow): boolean
		return a.percent > b.percent
	end)
	return out
end

return OddsDisplay
```

### Step 3 — The modal layout

Build it once in Studio (or in code). Structure, all sizes in Scale, designed at 1920 × 1080:

```text
EggShop (ScreenGui, ResetOnSpawn=false, ScreenInsets=CoreUISafeInsets, DisplayOrder=10)
  UIScale                      -- driven by the viewport (Step 4)
  Window (Frame, AnchorPoint 0.5,0.5, Position 0.5,0.5, Size 0.42,0.62, SelectionGroup=true)
    UIAspectRatioConstraint    -- AspectRatio 1.1
    UICorner (0, 18) · UIStroke (Thickness 4, Color #1B2A33)
    Header (Frame)  UIListLayout Horizontal, HorizontalFlex=SpaceBetween
      Title (TextLabel "Starter Egg")   Close (ImageButton, Selectable)
    OddsList (ScrollingFrame, AutomaticCanvasSize=Y)  UIListLayout Vertical, Padding 0,6
      RowTemplate (Frame, Visible=false)  PetName (TextLabel)  Chance (TextLabel)
    Footer (Frame)  UIListLayout Horizontal, HorizontalFlex=Fill
      Price (TextLabel)  Hatch (TextButton, Selectable)
    RestrictedNote (TextLabel, Visible=false)
```

(The tree above is a plain outline, not code to run.)

### Step 4 — The controller: responsive scale, odds rows, gamepad selection, intent only

Not run — check before use.

```lua
--!strict
-- client/Controllers/EggShopController.luau
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local GuiService = game:GetService("GuiService")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local OddsDisplay = require(Shared.OddsDisplay)
local Remotes = require(Shared.Net.Remotes)
local MenuController = require(script.Parent.MenuController)

local player = Players.LocalPlayer
local EGG_ID = "Starter"
local CLIENT_COOLDOWN = 0.5 -- cosmetic debounce; the server's RateLimit is the real limit

local EggShopController = {}

local function usingGamepad(): boolean
	local last = UserInputService:GetLastInputType()
	return last.Name:sub(1, 7) == "Gamepad"
end

local function bindScale(gui: ScreenGui)
	local scale = gui:FindFirstChildOfClass("UIScale") :: UIScale
	local function update()
		local size = gui.AbsoluteSize
		scale.Scale = math.clamp(math.min(size.X / 1920, size.Y / 1080), 0.55, 1.4)
	end
	gui:GetPropertyChangedSignal("AbsoluteSize"):Connect(update)
	update()
end

local function fillOdds(list: ScrollingFrame, template: Frame)
	for _, child in list:GetChildren() do
		if child:IsA("Frame") and child ~= template then
			child:Destroy()
		end
	end
	for i, row in OddsDisplay.rows(Config.Eggs[EGG_ID]) do
		local item = template:Clone()
		item.Name = row.petId
		item.LayoutOrder = i
		local pet = Config.Pets[row.petId]
		;(item:FindFirstChild("PetName") :: TextLabel).Text = if pet then pet.name else row.petId
		local chance = item:FindFirstChild("Chance") :: TextLabel
		chance.Text = row.label
		chance.AutoLocalize = false -- numbers, don't send to translation
		item.Visible = true
		item.Parent = list
	end
end

function EggShopController:Start()
	local gui = player:WaitForChild("PlayerGui"):WaitForChild("EggShop") :: ScreenGui
	local window = gui:WaitForChild("Window") :: Frame
	local list = window:WaitForChild("OddsList") :: ScrollingFrame
	local template = list:WaitForChild("RowTemplate") :: Frame
	local footer = window:WaitForChild("Footer") :: Frame
	local hatchButton = footer:WaitForChild("Hatch") :: TextButton
	local priceLabel = footer:WaitForChild("Price") :: TextLabel
	local closeButton = window:WaitForChild("Header"):WaitForChild("Close") :: GuiButton
	local restrictedNote = window:WaitForChild("RestrictedNote") :: TextLabel

	local hatch = Remotes.event("Hatch")
	local hatchResult = Remotes.event("HatchResult")

	bindScale(gui)
	fillOdds(list, template)
	priceLabel.Text = string.format("%d Coins", Config.Eggs[EGG_ID].price)

	local function renderPolicy()
		-- unknown (nil) is treated as restricted, same as the server
		local restricted = player:GetAttribute("PaidRandomRestricted") ~= false
		hatchButton.Visible = not restricted
		restrictedNote.Visible = restricted
	end
	player:GetAttributeChangedSignal("PaidRandomRestricted"):Connect(renderPolicy)
	renderPolicy()

	local busyUntil = 0
	hatchButton.Activated:Connect(function()
		local now = os.clock()
		if now < busyUntil then
			return
		end
		busyUntil = now + CLIENT_COOLDOWN
		hatchButton.Interactable = false
		hatch:FireServer(EGG_ID) -- intent only: no price, no pet, no odds
		task.delay(CLIENT_COOLDOWN, function()
			hatchButton.Interactable = true
		end)
	end)

	hatchResult.OnClientEvent:Connect(function(ok: unknown, a: unknown, _b: unknown)
		if ok == true and typeof(a) == "string" then
			-- play the hatch animation for pet `a` (cosmetic)
		elseif a == "CannotAfford" then
			priceLabel.TextColor3 = Color3.fromRGB(255, 90, 90)
		end
	end)

	closeButton.Activated:Connect(function()
		MenuController.close()
		GuiService.SelectedObject = nil
	end)

	EggShopController.open = function(opener: GuiObject?)
		MenuController.open(window)
		if usingGamepad() then
			GuiService.SelectedObject = if hatchButton.Visible then hatchButton else closeButton
		end
		window:SetAttribute("Opener", if opener then opener.Name else nil)
	end
end

return EggShopController
```

`task.delay` is the `task` library version (fine); never use the old global `delay`. The `os.clock()` debounce only stops double-taps looking broken — a cheater can fire `Hatch` directly, which is why the server's `RateLimit.new(2, 3)` and `spendCoins` checks exist.

### Step 5 — Test it on every device

1. Studio → Test → Device emulator: an iPhone-sized phone in landscape, a tablet, 1080p and a 4K "TV". Odds list must scroll, not clip; text ≥ 9 px.
2. Plug in (or emulate) a gamepad: open the shop, selection lands on Hatch, can't leave the window, B closes it.
3. In a client command bar: `game.ReplicatedStorage.Remotes.Hatch:FireServer("Legendary")` and a 100-fire loop — the server must ignore the bad id and cap hatches at about 2 per second.
4. Set the `PaidRandomRestricted` attribute to `true` on yourself from the server command bar: Hatch disappears, the note shows.

## Pitfalls
- **`ResetOnSpawn = true` on menus** → menu closes and state resets when the player dies.
- **Pure Offset layouts** → tiny on tablets, cut off on phones.
- **`TextScaled` without a max size constraint** → huge text in big containers, inconsistent sizes across buttons.
- **UI behind the top bar** → `ScreenInsets = None` by mistake.
- **`MouseButton1Click` for actions** → doesn't fire for gamepad. Use `Activated`.
- **Dozens of `ViewportFrame`s** in an inventory grid → FPS drop on phones; use rendered icons.
- **Client decides price/odds shown from its own table that differs from the server's** → keep one shared config.
- **Setting `GuiService.SelectedObject` for touch players** → a stray selection ring appears; check the input type first.
- **Decorative images left `Selectable`** → the gamepad cursor lands on nothing; set `Selectable = false` on non-buttons.
- **A live timer inside a `CanvasGroup`** → the whole group re-renders every tick; move the timer outside.
- **Hard-coding a 36 px top bar** → wrong on new layouts and devices; use `ScreenInsets` or `GetGuiInset()`.
- **Treating the client debounce as security** → exploiters fire the remote directly; the server rate limit is the real guard.

## Checklist
- [ ] Tested on a phone (portrait-locked? landscape?), tablet, PC, gamepad.
- [ ] `CoreUISafeInsets`, `ResetOnSpawn = false` on persistent UI.
- [ ] One modal at a time; X button + back/escape closes it.
- [ ] Touch targets ≥ ~44 px after scaling; text ≥ 9 (body ≥ ~14).
- [ ] Odds visible before every paid random purchase.
- [ ] Prices from MarketplaceService.
- [ ] Gamepad: selection lands inside each modal, `SelectionGroup` keeps it there, B/Escape closes.
- [ ] Number labels and player names have `AutoLocalize = false`.
- [ ] No more than one or two `CanvasGroup`s alive at once on phones.

## FAQ

**Q: Scale, Offset or UIScale — which should a new menu use?**
Scale for layout and size, small Offset for padding, and one `UIScale` per `ScreenGui` if you design in pixels at 1920 × 1080. Lock shapes with `UIAspectRatioConstraint` so Scale doesn't stretch them.

**Q: Why is my UI hidden behind the Roblox buttons on phones?**
`ScreenInsets` is `None` or `DeviceSafeInsets`. Use `CoreUISafeInsets` for anything interactive; keep `None` for full-screen backgrounds only.

**Q: Can the client decide the egg price or odds it shows?**
It can *display* them from the shared `Config` module, but the server must charge and roll from its own copy. Never send a price, pet id or odds from the client ([[Client-Server Architecture and Remote Security]]).

**Q: Do I have to show odds for eggs bought with in-game Coins?**
Yes if any Robux path leads to those Coins (paid random items rules cover indirect purchase); otherwise it isn't required but still a good idea. Details in [[Monetisation Policy, Safety and Age Rules]].

**Q: How do I make a menu work with a controller?**
`Selectable = true` on buttons, `SelectionGroup = true` on the window, set `GuiService.SelectedObject` on open only for gamepad players, and close on ButtonB via the Input Action System.

**Q: React-Lua, Fusion, Vide or plain Instances?**
Plain Instances plus a modal manager is enough for most simulators. Pick React-Lua for big, data-heavy UIs with a team, Fusion or Vide for reactive solo projects; avoid archived Roact ([[Frameworks and Libraries]], [[Reference Repos - Roblox and Luau]]).

**Q: How many ViewportFrames can an inventory show?**
Keep it to the handful on screen at once (a selected-pet preview), and use pre-rendered icons for the grid. Each `ViewportFrame` renders its own little scene every frame it changes.

**Q: Why does my text look blurry after a fade?**
It's inside a `CanvasGroup`, which renders to a texture that can be downscaled. Fade with `TextTransparency` tweens instead, or keep the group small.

**Q: Can exploiters change my UI?**
Yes — the client owns its `PlayerGui` entirely. That's fine as long as every button only sends intent and the server validates it, rate-limits it and computes the result.

## Unverified / changes fast
- `UserInputService.PreferredInput` availability and release date — **unverified**; fall back to `GetLastInputType`.
- `UIStroke` stroke-position and scale-sizing options — 2025 betas, release state **unverified**.
- `GuiService.TopbarInset` behaviour after any further top bar redesign — **verify** on device.
- Late-2026 UI blur / text shadows / gradient features — release state **unverified**.
- `InputActionLabel` release state — **unverified**.
- Font names in the picker — **verify**.

## Real-world references
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — the `EggService` and `HudController` this note's example plugs into.
- [[Cookbook - Luau and Roblox Recipes]] and [[Template - Roblox Rojo Project]] — copyable controller/layout patterns and the project tree.
- [[Errors and Fixes - Roblox and Luau]] — `WaitForChild` infinite yields, UI not showing, `ResetOnSpawn` surprises.
- [[Reference Repos - Roblox and Luau]] — React-Lua, Fusion and Vide repos to read.
- Roblox Creator Docs, UI section — https://create.roblox.com/docs/ui
- Roblox Creator Docs, Input Action System — https://create.roblox.com/docs/input/input-action-system
- React-Lua (jsdotlua) — https://github.com/jsdotlua/react-lua

## Sources
- https://create.roblox.com/docs/en-us/ui/size-modifiers
- https://create.roblox.com/docs/reference/engine/enums/ScreenInsets
- https://create.roblox.com/docs/reference/engine/classes/UIAspectRatioConstraint.md
- https://create.roblox.com/docs/reference/engine/classes/ScreenGui.md
- https://create.roblox.com/docs/en-us/input/input-action-system — PreferredBinding, UIButton bindings (checked 2026-11)
- https://devforum.roblox.com/t/studio-beta-no-code-hotkey-hints-with-inputactionlabel/4779420
- https://devforum.roblox.com/t/fusion-vs-react-lua-which-one-to-use-for-long-term-development/2781328
- https://elttob.uk/Fusion/0.3/
- https://github.com/littensy/vide
- https://devforum.roblox.com/t/weekly-recap-july-13-%E2%80%93-17-animation-graphs-go-live-5%C3%97-more-data-store-storage/4743286
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880

## Related
- [[Cross-Device Input with the Input Action System in Roblox]] — InputContext/InputAction/InputBinding for keyboard, gamepad and touch
- [[Inventory, Tools and Hotbars in Roblox]] — backpacks, Tools vs custom equip, custom hotbar, crafting and drops
- [[Roblox UI References]] · [[Mobile Game UI References]] · [[Game Menus Shops and Inventory References]]
- [[Game Menus Inventory Shop and Onboarding]] · [[Game UI Types and HUD Design]] · [[Game UI Implementation in Engines]]
- [[Game Feel and Juice]] · [[Motion and Micro-interactions]] · [[Accessibility Checklist]]
- [[Frameworks and Libraries]] · [[Performance, Streaming and Mobile]]
- [[Localisation of Roblox Games]] — keys, AutoLocalize, long-language layouts · [[Audio and Sound Design on Roblox]] — UI sound buses and volume sliders
- [[UI Animation and Juice in Roblox]] — motion tokens, Styling Transitions, springs, roll-ups, coin flights, reveal sequences, transitions
- [[Roblox Development MOC]]
