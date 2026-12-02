---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, input, input-action-system, gamepad, mobile, accessibility, rebinding]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to build keyboard, gamepad and touch controls in Roblox with the Input Action System (InputContext, InputAction, InputBinding): the confirmed API surface, context priority and sinking for menus and build modes, on-screen touch buttons via UIButton, analog and 2D bindings, player rebinding saved to data, device-aware button prompts with PreferredBinding and PreferredInput, migration from ContextActionService and a test matrix."
use-when: ["adding controls that must work on PC, phone, tablet, console and gamepad", "switching controls between gameplay, menus and build mode", "letting players rebind keys and saving their choice", "showing the right button prompt for the player's device", "migrating old UserInputService or ContextActionService input code"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Cross-Device Input with the Input Action System in Roblox

> [!summary] TL;DR
> - Write input as **actions, not keys**: one `InputAction` ("Sprint", "Dash", "Interact") with several `InputBinding` children (keyboard `KeyCode`, gamepad `KeyCode`, touch `UIButton`). Game code listens to `Pressed`, `Released` or `StateChanged` and never asks which device it was.
> - Group actions in **`InputContext`s** (`Gameplay`, `Menu`, `Build`). Turn contexts on and off with `Enabled`; give overlays a higher `Priority` and `Sink = true` so their keys don't also trigger gameplay.
> - Confirmed API (Creator Docs, 2026-12-01): `InputAction.Type` is `Bool`, `Direction1D`, `Direction2D`, `Direction3D` or `ViewportPosition`; `GetState()` returns the current value; `InputAction:Fire()` is **deprecated** (use `InputBinding:Fire(state)` to simulate input). `PreferredBinding` gives the binding matching the current device.
> - **Every action needs a keyboard, gamepad and touch binding.** The Input Action Manager warns (yellow) when one is missing and errors (red) on duplicate bindings in a context.
> - Rebinding: change a binding's `KeyCode` at runtime, save `{ actionName = keyCodeName }` to player data, re-apply on join. Show prompts with `InputActionLabel` (Beta at last check) or your own icons from `UserInputService:GetImageForKeyCode()`.

## Use this note when
- You are adding or reworking controls and want them to work on every device Roblox supports.
- You need gameplay keys to stop working while a menu, chat-like overlay or build mode is open.
- Players ask for rebindable keys or the game shows keyboard prompts to gamepad players.
- Read first: [[UI Development]] (gamepad selection in menus, `GuiService.SelectedObject`).
- Read instead: [[Combat, Hitboxes and Server Authority]] if you use Server Authority, where actions are also read on the server during simulation; [[Game Input and Readability]] for the design side of input (feedback, readability, timing windows).

## The three objects

| Object | What it is | Key members (confirmed on the class pages 2026-12-01) |
|---|---|---|
| `InputContext` | A set of actions that is on or off together | `Enabled: boolean`, `Priority: number`, `Sink: boolean` |
| `InputAction` | One thing the player can do | `Type: Enum.InputActionType`, `Enabled`, `DisplayName`, `PreferredBinding` (read-only), `GetState()`, events `Pressed`, `Released`, `StateChanged(value)`; `Fire(state)` deprecated |
| `InputBinding` | One way to trigger the action | `KeyCode`, `PrimaryModifier`, `SecondaryModifier`, `Up`/`Down`/`Left`/`Right`/`Forward`/`Backward` (composite keys), `Scale`, `Vector2Scale`, `Vector3Scale`, `ResponseCurve`, `PressedThreshold`, `ReleasedThreshold`, `ClampMagnitudeToOne`, `UIButton`, `UIModifier`, `PointerIndex`, `DisplayImage`, `DisplayName`, `Type`; method `Fire(state)` |

Hierarchy:

```text
ReplicatedStorage/
  Inputs/                      -- folder recommended by the official guide
    Gameplay (InputContext)    Priority 1000, Sink false
      Sprint (InputAction, Bool)
        KB (InputBinding)      KeyCode = LeftControl
        Pad (InputBinding)     KeyCode = ButtonL3
        Touch (InputBinding)   UIButton = PlayerGui.TouchControls.Sprint
      Move2 (InputAction, Direction2D)
        WASD (InputBinding)    Up = W, Down = S, Left = A, Right = D
        Stick (InputBinding)   KeyCode = Thumbstick1
      Interact (InputAction, Bool)
      Dash (InputAction, Bool)
    Menu (InputContext)        Priority 2000, Sink true, Enabled false
      Back (InputAction, Bool)  Escape / ButtonB / touch close button
      TabLeft / TabRight
    Build (InputContext)       Priority 1500, Sink true, Enabled false
      Rotate / Place / Cancel
```

### How Type maps to state

| `InputActionType` | `GetState()` / `StateChanged` value | Typical bindings | Events |
|---|---|---|---|
| `Bool` | `true` / `false` | Keys, buttons, triggers past `PressedThreshold`, a `UIButton` | `Pressed`, `Released`, `StateChanged` |
| `Direction1D` | number (−1..1, or 0..1) | Trigger (`ButtonR2`), two keys as Up/Down | `StateChanged` |
| `Direction2D` | `Vector2` | `Thumbstick1`, WASD as Up/Down/Left/Right, `MouseDelta` × `Scale` | `StateChanged` |
| `Direction3D` | `Vector3` | Fly controls (WASD + Space/Ctrl via Forward/Backward/Up/Down) | `StateChanged` |
| `ViewportPosition` | `Vector2` (screen position) | Mouse position, touch position (`PointerIndex`) | `StateChanged` |

From the official guide (checked 2026-12-01): composite keys on `Up`/`Down`/`Left`/`Right` return unit vectors `(0,1)`, `(0,−1)`, `(−1,0)`, `(1,0)` when pressed and `(0,0)` when released; for camera rotation the guide uses `MouseDelta`/`TouchDelta` with `Scale = 0.01` because deltas are in pixels; a "sinking" context consumes its bound KeyCodes at its priority so lower-priority contexts never see them; the example `PlayContext` uses `Priority = 2000` with `Sink` on.

### Where to put contexts
- The official guide recommends a folder named `Inputs` in `ReplicatedStorage`, and the **Input Action Manager** (full release 29 Oct 2026; see [[Studio Workflow, Tooling and Testing]]) creates new instances there.
- Under **Server Authority**, [[Combat, Hitboxes and Server Authority]] says contexts must be descendants of the `Player` (cloned per player) so the server sees action state during simulation; a DevForum report also says actions only sync to the server when inside an `InputContext`. Treat the Player-parent rule as **unverified** but follow it if you use Server Authority.
- Scripts: a `LocalScript` does not run in `ReplicatedStorage`. Put input scripts in `StarterPlayerScripts` (or use a `Script` with `RunContext = Client`) and reference the `Inputs` folder.

## Decision guide

| If you... | Do |
|---|---|
| Are starting a new project (2026+) | Use the Input Action System for all gameplay input |
| Have a working `ContextActionService` game | Keep it; migrate one feature at a time when you touch it (CAS still works) |
| Need text input | Use `TextBox` as normal; open a sinking context so typing W doesn't walk |
| Need raw mouse position for a placement ghost | `ViewportPosition` action, or `UserInputService:GetMouseLocation()` |
| Need "hold for 1 s" | Track time between `Pressed` and `Released` in your code |
| Need double-tap | Track the time between two `Pressed` events (≤ 0.3 s) |
| Have menus with gamepad navigation | Leave Roblox's GUI selection on; use a `Menu` context only for Back/tab switching |
| Use Server Authority | Read action state in `BindToSimulation`; clone contexts under the Player ([[Combat, Hitboxes and Server Authority]]) |

## Code

All code: Not run — check before use. Strict Luau against the members listed above (confirmed 2026-12-01). The official guide builds contexts in the Input Action Manager; the code below builds them from a table so they are reviewable in Git (Rojo) — pick one approach, not both.

### Build contexts from a declarative table

```lua
--!strict
-- ReplicatedStorage/Shared/InputMap
-- One source of truth for every action and its default bindings.
export type BindingSpec = {
	name: string,
	keyCode: Enum.KeyCode?,
	modifier: Enum.KeyCode?,
	up: Enum.KeyCode?, down: Enum.KeyCode?, left: Enum.KeyCode?, right: Enum.KeyCode?,
	touchButton: string?,        -- name of a GuiButton under PlayerGui.TouchControls
	scale: number?,
	rebindable: boolean?,
}
export type ActionSpec = {
	name: string,
	type: Enum.InputActionType,
	displayName: string,
	bindings: { BindingSpec },
}
export type ContextSpec = { name: string, priority: number, sink: boolean, enabled: boolean, actions: { ActionSpec } }

local K = Enum.KeyCode
local map: { ContextSpec } = {
	{
		name = "Gameplay", priority = 1000, sink = false, enabled = true,
		actions = {
			{ name = "Sprint", type = Enum.InputActionType.Bool, displayName = "Sprint", bindings = {
				{ name = "KB", keyCode = K.LeftControl, rebindable = true },
				{ name = "Pad", keyCode = K.ButtonL3 },
				{ name = "Touch", touchButton = "Sprint" },
			} },
			{ name = "Dash", type = Enum.InputActionType.Bool, displayName = "Dash", bindings = {
				{ name = "KB", keyCode = K.Q, rebindable = true },
				{ name = "Pad", keyCode = K.ButtonB },
				{ name = "Touch", touchButton = "Dash" },
			} },
			{ name = "Interact", type = Enum.InputActionType.Bool, displayName = "Interact", bindings = {
				{ name = "KB", keyCode = K.E, rebindable = true },
				{ name = "Pad", keyCode = K.ButtonX },
				{ name = "Touch", touchButton = "Interact" },
			} },
			{ name = "OpenInventory", type = Enum.InputActionType.Bool, displayName = "Inventory", bindings = {
				{ name = "KB", keyCode = K.Tab, rebindable = true },
				{ name = "Pad", keyCode = K.ButtonY },
				{ name = "Touch", touchButton = "Bag" },
			} },
			{ name = "HotbarNext", type = Enum.InputActionType.Bool, displayName = "Next item", bindings = {
				{ name = "Pad", keyCode = K.ButtonR1 },
			} },
			{ name = "HotbarPrev", type = Enum.InputActionType.Bool, displayName = "Previous item", bindings = {
				{ name = "Pad", keyCode = K.ButtonL1 },
			} },
		},
	},
	{
		name = "Menu", priority = 2000, sink = true, enabled = false,
		actions = {
			{ name = "Back", type = Enum.InputActionType.Bool, displayName = "Back", bindings = {
				{ name = "KB", keyCode = K.Escape },
				{ name = "Pad", keyCode = K.ButtonB },
			} },
			{ name = "TabNext", type = Enum.InputActionType.Bool, displayName = "Next tab", bindings = {
				{ name = "KB", keyCode = K.E },
				{ name = "Pad", keyCode = K.ButtonR1 },
			} },
			{ name = "TabPrev", type = Enum.InputActionType.Bool, displayName = "Previous tab", bindings = {
				{ name = "KB", keyCode = K.Q },
				{ name = "Pad", keyCode = K.ButtonL1 },
			} },
		},
	},
	{
		name = "Build", priority = 1500, sink = true, enabled = false,
		actions = {
			{ name = "Rotate", type = Enum.InputActionType.Bool, displayName = "Rotate", bindings = {
				{ name = "KB", keyCode = K.R, rebindable = true },
				{ name = "Pad", keyCode = K.ButtonR1 },
				{ name = "Touch", touchButton = "Rotate" },
			} },
			{ name = "Place", type = Enum.InputActionType.Bool, displayName = "Place", bindings = {
				{ name = "Mouse", keyCode = K.Unknown }, -- see note: mouse buttons via UserInputService
				{ name = "Pad", keyCode = K.ButtonA },
				{ name = "Touch", touchButton = "Place" },
			} },
			{ name = "Cancel", type = Enum.InputActionType.Bool, displayName = "Cancel", bindings = {
				{ name = "KB", keyCode = K.X, rebindable = true },
				{ name = "Pad", keyCode = K.ButtonB },
				{ name = "Touch", touchButton = "Cancel" },
			} },
		},
	},
}
return table.freeze(map)
```

Mouse buttons: the guide's examples bind keys and gamepad buttons through `KeyCode`. Whether mouse buttons bind through `KeyCode` (e.g. `Enum.KeyCode.MouseLeftButton`) was **not confirmed** on 2026-12-01; until you confirm it in the Input Action Manager, handle left-click placement with `UserInputService.InputBegan` and keep the action for gamepad/touch.

```lua
--!strict
-- StarterPlayerScripts/InputSetup (ModuleScript) - builds contexts on the client.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local InputMap = require(ReplicatedStorage.Shared.InputMap)

local InputSetup = {}
local contexts: { [string]: InputContext } = {}
local actions: { [string]: InputAction } = {}

local function touchButton(name: string): GuiButton?
	local gui = Players.LocalPlayer:WaitForChild("PlayerGui"):WaitForChild("TouchControls", 10)
	local b = gui and gui:FindFirstChild(name)
	return if b and b:IsA("GuiButton") then b else nil
end

function InputSetup.build(parent: Instance)
	for _, cspec in InputMap do
		local ctx = Instance.new("InputContext")
		ctx.Name = cspec.name
		ctx.Priority = cspec.priority
		ctx.Sink = cspec.sink
		ctx.Enabled = cspec.enabled
		for _, aspec in cspec.actions do
			local action = Instance.new("InputAction")
			action.Name = aspec.name
			action.Type = aspec.type
			action.DisplayName = aspec.displayName
			for _, bspec in aspec.bindings do
				local b = Instance.new("InputBinding")
				b.Name = bspec.name
				if bspec.keyCode and bspec.keyCode ~= Enum.KeyCode.Unknown then
					b.KeyCode = bspec.keyCode
				end
				if bspec.modifier then
					b.PrimaryModifier = bspec.modifier
				end
				if bspec.up then b.Up = bspec.up end
				if bspec.down then b.Down = bspec.down end
				if bspec.left then b.Left = bspec.left end
				if bspec.right then b.Right = bspec.right end
				if bspec.scale then b.Scale = bspec.scale end
				if bspec.touchButton then
					local btn = touchButton(bspec.touchButton)
					if btn then
						b.UIButton = btn
					end
				end
				b:SetAttribute("Rebindable", bspec.rebindable == true)
				b.Parent = action
			end
			action.Parent = ctx
			actions[cspec.name .. "/" .. aspec.name] = action
		end
		ctx.Parent = parent
		contexts[cspec.name] = ctx
	end
end

function InputSetup.action(contextName: string, actionName: string): InputAction
	local a = actions[contextName .. "/" .. actionName]
	assert(a, "unknown action " .. contextName .. "/" .. actionName)
	return a
end

function InputSetup.context(name: string): InputContext
	return assert(contexts[name], "unknown context " .. name)
end

return InputSetup
```

Parent choice: `InputSetup.build(ReplicatedStorage.Inputs)` matches the guide for client-only input (create the folder per client, or build into a client-only folder). If you use Server Authority, build on the server per player into the `Player` instead (see "Where to put contexts").

### Mode switching: gameplay, menu, build

```lua
--!strict
-- StarterPlayerScripts/InputModes (ModuleScript)
local InputSetup = require(script.Parent.InputSetup)

export type Mode = "Gameplay" | "Menu" | "Build"
local InputModes = {}
local stack: { Mode } = { "Gameplay" }

local function apply()
	local top = stack[#stack]
	-- Gameplay stays enabled under Build so the camera still works; Menu sinks everything it binds.
	InputSetup.context("Gameplay").Enabled = top ~= "Menu"
	InputSetup.context("Build").Enabled = top == "Build"
	InputSetup.context("Menu").Enabled = top == "Menu"
end

function InputModes.push(mode: Mode)
	table.insert(stack, mode)
	apply()
end

function InputModes.pop(mode: Mode)
	for i = #stack, 2, -1 do
		if stack[i] == mode then
			table.remove(stack, i)
			break
		end
	end
	apply()
end

function InputModes.current(): Mode
	return stack[#stack]
end

return InputModes
```

A stack (not a single flag) means a menu opened from build mode returns to build mode on close. Pair it with the screen stack from [[UI Development]].

### Using actions in gameplay code

```lua
--!strict
-- StarterPlayerScripts/Controls.client.lua
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local InputSetup = require(script.Parent.InputSetup)
local InputModes = require(script.Parent.InputModes)

InputSetup.build(ReplicatedStorage:WaitForChild("Inputs"))

local sprint = InputSetup.action("Gameplay", "Sprint")
local dash = InputSetup.action("Gameplay", "Dash")
local openInv = InputSetup.action("Gameplay", "OpenInventory")
local back = InputSetup.action("Menu", "Back")

local Movement = require(script.Parent.MovementApi) -- exposes setSprint(bool), dash()
local Menus = require(script.Parent.MenuController) -- open(name), closeTop()

sprint.StateChanged:Connect(function(value: any)
	Movement.setSprint(value == true)
end)

dash.Pressed:Connect(function()
	Movement.dash()
end)

openInv.Pressed:Connect(function()
	Menus.open("Inventory")
	InputModes.push("Menu")
end)

back.Pressed:Connect(function()
	Menus.closeTop()
	InputModes.pop("Menu")
end)

-- Hold-to-interact (0.6 s) built from Pressed/Released.
local interact = InputSetup.action("Gameplay", "Interact")
local holdToken = 0
interact.Pressed:Connect(function()
	holdToken += 1
	local my = holdToken
	task.delay(0.6, function()
		if my == holdToken and interact:GetState() == true then
			-- fire the interaction remote here
		end
	end)
end)
interact.Released:Connect(function()
	holdToken += 1
end)
```

Sprint uses `StateChanged` (it's a hold); dash uses `Pressed` (it's a tap). Hold-to-interact uses a token so a release cancels the pending timer. Never call the server inside `StateChanged` for analog actions every frame; send intent on meaningful changes only ([[Remotes and Networking Patterns]]).

### Player rebinding saved to data

```lua
--!strict
-- StarterPlayerScripts/Rebind (ModuleScript)
local UserInputService = game:GetService("UserInputService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local InputSetup = require(script.Parent.InputSetup)
local saveRemote = ReplicatedStorage.Remotes.SaveKeybinds :: RemoteEvent

local Rebind = {}

-- Keys players may not take, because Roblox or the game reserves them.
local BLOCKED: { [Enum.KeyCode]: boolean } = {
	[Enum.KeyCode.Escape] = true,
	[Enum.KeyCode.Slash] = true,     -- chat
	[Enum.KeyCode.Backquote] = true, -- console in some setups
	[Enum.KeyCode.W] = true, [Enum.KeyCode.A] = true, [Enum.KeyCode.S] = true, [Enum.KeyCode.D] = true,
	[Enum.KeyCode.Space] = true,
}

local function kbBinding(contextName: string, actionName: string): InputBinding?
	local b = InputSetup.action(contextName, actionName):FindFirstChild("KB")
	return if b and b:IsA("InputBinding") and b:GetAttribute("Rebindable") == true then b else nil
end

-- Waits for the next keyboard key and assigns it. Returns the conflict, if any.
function Rebind.capture(contextName: string, actionName: string): (boolean, string?)
	local binding = kbBinding(contextName, actionName)
	if not binding then
		return false, "not rebindable"
	end
	local input: InputObject? = nil
	local conn = UserInputService.InputBegan:Connect(function(i, _)
		if i.UserInputType == Enum.UserInputType.Keyboard then
			input = i
		end
	end)
	local started = os.clock()
	while not input and os.clock() - started < 5 do
		task.wait()
	end
	conn:Disconnect()
	if not input then
		return false, "timed out"
	end
	local key = (input :: InputObject).KeyCode
	if BLOCKED[key] then
		return false, "reserved key"
	end
	-- Conflict check inside the same context.
	for _, action in InputSetup.context(contextName):GetChildren() do
		local other = action:FindFirstChild("KB")
		if other and other ~= binding and other:IsA("InputBinding") and other.KeyCode == key then
			return false, "already used by " .. (action :: InputAction).DisplayName
		end
	end
	binding.KeyCode = key
	saveRemote:FireServer(contextName .. "/" .. actionName, key.Name)
	return true, nil
end

-- Apply saved binds on join: { ["Gameplay/Dash"] = "F" }
function Rebind.apply(saved: { [string]: string })
	for path, keyName in saved do
		local parts = string.split(path, "/")
		local binding = parts[2] and kbBinding(parts[1], parts[2])
		local ok, key = pcall(function()
			return (Enum.KeyCode :: any)[keyName] :: Enum.KeyCode
		end)
		if binding and ok and key and not BLOCKED[key] then
			binding.KeyCode = key
		end
	end
end

return Rebind
```

Server side: validate `SaveKeybinds` (path is a known rebindable action, key name is a real `Enum.KeyCode` name, max 30 entries, rate limit) and store it in the profile under `settings.keybinds`. Send it to the client on join so `Rebind.apply` runs before gameplay starts. Settings are low-value data; still validate them, because they are written to your DataStore.

### Device-aware button prompts

```lua
--!strict
-- StarterPlayerScripts/Prompts (ModuleScript)
local UserInputService = game:GetService("UserInputService")
local Prompts = {}

-- Returns an image (or text) for the binding the player is most likely using.
function Prompts.forAction(action: InputAction): (string?, string?)
	local binding = action.PreferredBinding
	if not binding then
		return nil, action.DisplayName
	end
	if binding.UIButton then
		return nil, nil -- touch: the on-screen button is the prompt
	end
	local image = UserInputService:GetImageForKeyCode(binding.KeyCode)
	if image and image ~= "" then
		return image, nil
	end
	return nil, UserInputService:GetStringForKeyCode(binding.KeyCode)
end

-- Re-run whenever the device changes.
function Prompts.onDeviceChanged(callback: () -> ())
	UserInputService:GetPropertyChangedSignal("PreferredInput"):Connect(callback)
end

return Prompts
```

`PreferredInput` values confirmed 2026-12-01: `Touch`, `Gamepad`, `KeyboardAndMouse`. The simplest route is `InputActionLabel` (no code; set its `InputAction` property), which picks custom `DisplayImage`, then platform key images, then `DisplayName`, then key strings — it was a Studio Beta feature in the official guide on 2026-12-01, so check its release state before shipping with it.

### Touch controls that don't fight the default UI

| Rule | Detail |
|---|---|
| Size | 56–72 px buttons on phones (≥ 44 pt); main action biggest |
| Placement | Right-thumb arc above the jump button; never under the default thumbstick area (bottom-left) |
| Visibility | Show `TouchControls` only when `PreferredInput == Touch`; hide on other devices |
| Feedback | Press scale 0.92 + haptic where supported ([[Game Feel and Juice]]) |
| Safe area | `ScreenGui.ScreenInsets = CoreUISafeInsets` so buttons avoid notches |
| Count | ≤ 5 gameplay buttons; put the rest in a radial or menu |

## Test matrix

| Device | Test | Pass when |
|---|---|---|
| PC keyboard + mouse | Every action, menu open/close, rebind a key, rejoin | Rebind persists; Esc closes menus, not the game action |
| Xbox/PlayStation controller on PC | Studio Controller Emulator, then a real pad | All actions reachable; prompts show pad glyphs |
| Phone (Studio device emulator, then real phone) | Each touch button, thumbstick + buttons together | No overlap with thumbstick/jump; buttons hidden on PC |
| Tablet with keyboard | Switch between touch and keys | Prompts switch with `PreferredInput` |
| Console (if published) | Full loop, no keyboard-only paths | Nothing requires a keyboard |
| Menu overlap | Open inventory while sprinting | Sprint stops (or keeps) by design; Menu context sinks bound keys |

## What great looks like

| Area | Quality bar |
|---|---|
| Coverage | Every gameplay action has keyboard, gamepad and touch bindings; the Input Action Manager shows no warnings |
| Modes | Opening any menu disables gameplay actions it shares keys with; closing restores the previous mode |
| Prompts | Prompts match the device within one frame of switching |
| Rebinding | Rebindable keyboard keys with conflict checks, reserved-key blocking, save and restore |
| Accessibility | Toggle vs hold option for sprint/aim; no action requires simultaneous 3+ buttons; touch buttons ≥ 44 pt ([[Accessibility Checklist]]) |
| Code | Game code never reads `KeyCode` directly except inside the input layer |

## Worked example: inputs for the simulator

The simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] adds three inputs on top of clicking: Collect (hold to auto-collect), OpenPets, and Rebirth confirm.

1. **Map.** `Collect` (Bool): `MouseButton1` handled by the tool's `Activated`, gamepad `ButtonR2` with `PressedThreshold = 0.5`, touch `Collect` button. `OpenPets`: `P` / `ButtonY` / touch bag. `Confirm` in the Menu context: `Enter` / `ButtonA`.
2. **Hold-to-collect.** `Collect.StateChanged` sends `{ collecting = true/false }` to the server only on change; the server's collect loop runs at its own rate while the flag is true and still checks distance and rate per orb ([[Client-Server Architecture and Remote Security]]).
3. **Menus.** Opening the pet index pushes `Menu`; `ButtonB` closes it. Gamepad users get `GuiService.SelectedObject` set to the first pet card ([[UI Development]]).
4. **Prompts.** The "Hatch" prompt shows `E`, `X` glyph or nothing on touch (the button itself is the prompt).
5. **Rebinding.** Settings has a "Controls" tab listing rebindable actions with their current key; clicking one calls `Rebind.capture`. Saved under `settings.keybinds`.

## Second worked example: the same pattern in a browser game (TypeScript)

Web games have the same problem (keyboard, gamepad, touch) and the same answer: actions with bindings, contexts with priority. A minimal version using the standard Gamepad API:

Not run — check before use.

```ts
// input.ts
type Binding = { key?: string; padButton?: number; touchId?: string };
type ActionName = "jump" | "dash" | "pause";
interface Context { name: string; priority: number; sink: boolean; enabled: boolean; actions: Partial<Record<ActionName, Binding[]>> }

const contexts: Context[] = [
  { name: "gameplay", priority: 1000, sink: false, enabled: true, actions: {
    jump: [{ key: "Space" }, { padButton: 0 }, { touchId: "btn-jump" }],
    dash: [{ key: "KeyQ" }, { padButton: 1 }, { touchId: "btn-dash" }],
    pause: [{ key: "Escape" }, { padButton: 9 }],
  } },
  { name: "menu", priority: 2000, sink: true, enabled: false, actions: {
    pause: [{ key: "Escape" }, { padButton: 1 }],
  } },
];

const listeners = new Map<ActionName, Set<() => void>>();
export function onPressed(a: ActionName, fn: () => void) {
  if (!listeners.has(a)) listeners.set(a, new Set());
  listeners.get(a)!.add(fn);
}

function dispatch(match: (b: Binding) => boolean) {
  const sorted = contexts.filter((c) => c.enabled).sort((x, y) => y.priority - x.priority);
  for (const ctx of sorted) {
    let handled = false;
    for (const [name, binds] of Object.entries(ctx.actions) as [ActionName, Binding[]][]) {
      if (binds.some(match)) {
        listeners.get(name)?.forEach((fn) => fn());
        handled = true;
      }
    }
    if (handled && ctx.sink) return; // higher-priority context swallows the input
  }
}

window.addEventListener("keydown", (e) => { if (!e.repeat) dispatch((b) => b.key === e.code); });
document.addEventListener("pointerdown", (e) => {
  const id = (e.target as HTMLElement | null)?.id;
  if (id) dispatch((b) => b.touchId === id);
});

// Gamepads must be polled; detect "just pressed" edges per frame.
const prev = new Map<number, boolean[]>();
function pollPads() {
  for (const pad of navigator.getGamepads()) {
    if (!pad) continue;
    const last = prev.get(pad.index) ?? [];
    pad.buttons.forEach((btn, i) => { if (btn.pressed && !last[i]) dispatch((b) => b.padButton === i); });
    prev.set(pad.index, pad.buttons.map((b) => b.pressed));
  }
  requestAnimationFrame(pollPads);
}
requestAnimationFrame(pollPads);

export function setContext(name: string, enabled: boolean) {
  const c = contexts.find((x) => x.name === name);
  if (c) c.enabled = enabled;
}
```

Using `KeyboardEvent.code` (physical key, `"KeyQ"`) instead of `key` (`"q"`/`"a"`) keeps bindings stable on AZERTY and other layouts; show the label with `navigator.keyboard.getLayoutMap()` where supported. Button indices follow the "standard" gamepad mapping (0 = bottom face button, 9 = start). Save rebinds in `localStorage` (a per-device convenience) or your account backend.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Binding only keyboard keys | Phone and console players can't play | Keyboard + gamepad + touch per action |
| Checking `UserInputService.TouchEnabled` to decide the device | Touch laptops and tablets with keyboards report touch | `UserInputService.PreferredInput` + `PreferredBinding` |
| Calling `InputAction:Fire()` to simulate input | Deprecated on the class page (2026-12-01) | `InputBinding:Fire(state)` or call your game function directly |
| Putting LocalScripts inside `ReplicatedStorage/Inputs` | LocalScripts don't run there | `StarterPlayerScripts`, or `Script` with `RunContext = Client` |
| One huge always-on context | Menu keys trigger gameplay | Separate contexts with priority and `Sink` |
| Sending a remote on every analog `StateChanged` | Floods the network at 60 Hz | Send intent on edges or throttle |
| Rebinding Escape, W/A/S/D or chat keys | Breaks Roblox core controls | Block reserved keys |
| Mixing CAS and Input Actions for the same key | Double-firing or eaten input | One system per action |

## FAQ

**Q: Is `ContextActionService` deprecated?**
Not deprecated at last check; it still works. New input should use the Input Action System, which is the direction of Roblox's tooling (Input Action Manager, InputActionLabel, Server Authority) ([[Roblox Platform Changes and Roadmap 2025-2027]]).

**Q: Does the default character movement use Input Actions?**
The Input Action System full release (29 June 2026) came with converted player scripts, per [[Roblox Platform Changes and Roadmap 2025-2027]]. If you fork `PlayerModule`, check which input path your version uses before mixing systems.

**Q: How do I make a toggle (press once to sprint, again to stop)?**
Listen to `Pressed` and flip a boolean. Offer it as a setting next to hold-to-sprint; toggles matter for players with limited hand mobility.

**Q: Can players rebind gamepad buttons?**
The same code works for gamepad bindings (capture `UserInputType.Gamepad1` input). Many games only allow keyboard rebinding and offer two or three gamepad presets instead; presets are easier to support.

**Q: How do I show the Xbox vs PlayStation glyphs?**
`UserInputService:GetImageForKeyCode` returns the platform's image for a key code; it is what `InputActionLabel` uses after custom images. Check on both controllers.

**Q: How do actions interact with `GuiService` gamepad selection?**
When a GUI object is selected, gamepad A/B/D-pad drive selection. Put menu-only actions (Back, tabs) in the Menu context; don't bind `ButtonA` to gameplay actions while menus are open.

## Pitfalls
- **Touch buttons created after `InputSetup.build`.** `UIButton` needs the button to exist; build touch UI first or set `UIButton` when it appears.
- **`ResetOnSpawn` touch GUIs.** If `TouchControls` resets on respawn, bindings point at destroyed buttons. Set `ResetOnSpawn = false` on input GUIs.
- **Priority ties.** Two enabled contexts at the same priority binding the same key behave unclearly; keep priorities distinct.
- **Forgetting to disable Build/Menu on death or teleport.** Reset the mode stack on `CharacterAdded`.
- **Shift-lock and Shift keys.** Shift toggles mouse lock by default on PC; avoid Shift for core actions or disable the option.

## Unverified / changes fast
- Parenting rule for contexts under Server Authority (Player descendant) — from [[Combat, Hitboxes and Server Authority]] and a DevForum report; **unverified** in the official guide, which uses `ReplicatedStorage/Inputs`.
- Binding mouse buttons through `InputBinding.KeyCode` — **unverified**.
- `InputActionLabel` release state (Beta in the guide on 2026-12-01).
- Default values of `InputContext.Priority`, `PressedThreshold`, `ReleasedThreshold`, `ResponseCurve` — not listed on the class pages fetched 2026-12-01.
- Whether binding properties can be changed at runtime in every context (the class pages show no read-only tag) — test the rebind code in Studio.

## Real-world references
- Menu navigation and gamepad selection: [[UI Development]] and [[Game UI Implementation in Engines]] (controller glyphs, screen stack).
- Input design and timing windows: [[Game Input and Readability]].
- Accessibility guidance (remapping, toggles, target sizes): [[Accessibility Checklist]].
- Rebinding UX in standalone engines: [[Save Systems and Settings Menus]] (input remapping manager and conflict-aware rebinding).

## Sources
- Input Action System guide: https://create.roblox.com/docs/input/input-action-system — contexts in `ReplicatedStorage/Inputs`, Priority 2000 + Sink example, `InputActionType` values, composite direction values, `Scale = 0.01` for deltas, Input Action Manager warnings, InputActionLabel Beta and display priority (checked 2026-12-01)
- `InputAction` class: https://create.roblox.com/docs/reference/engine/classes/InputAction — members, `Fire` deprecated, `GetState` (checked 2026-12-01)
- `InputBinding` class: https://create.roblox.com/docs/reference/engine/classes/InputBinding — full property list, `Fire(state)` (checked 2026-12-01)
- `InputContext` class: https://create.roblox.com/docs/reference/engine/classes/InputContext — `Enabled`, `Priority`, `Sink` (checked 2026-12-01)
- `UserInputService.PreferredInput`: https://create.roblox.com/docs/reference/engine/classes/UserInputService (checked 2026-12-01)
- DevForum, "InputAction state is not synchronized unless it is a descendant of InputContext": https://devforum.roblox.com/t/inputaction-state-is-not-synchronized-unless-it-is-a-descendant-of-inputcontext/4741296 (user report, search result 2026-12-01)
- MDN Gamepad API: https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API (from knowledge)

## Related
- [[Character Movement Abilities in Roblox]] · [[Building and Placement Systems in Roblox]] · [[Inventory, Tools and Hotbars in Roblox]]
- [[UI Development]] · [[Combat, Hitboxes and Server Authority]] · [[Performance, Streaming and Mobile]]
- [[Game Input and Readability]] · [[Accessibility Checklist]] · [[Save Systems and Settings Menus]]
- [[Roblox Platform Changes and Roadmap 2025-2027]] · [[Roblox Development MOC]]
