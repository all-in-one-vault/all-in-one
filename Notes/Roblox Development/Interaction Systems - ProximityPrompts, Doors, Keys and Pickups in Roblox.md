---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, interaction, proximityprompt, doors, pickups, collectionservice, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "A tag-driven, server-validated interaction framework for Roblox in strict Luau: choosing between ProximityPrompt, ClickDetector and look-at raycast interaction, ProximityPrompt properties and events (hold, exclusivity, line of sight, custom style), one InteractionService that dispatches by CollectionService tag and attributes, server-side distance/hold/cooldown checks against fired-prompt exploits, doors (shared, locked, keyed, team and per-player), chests, levers, pickups and NPC talk, custom prompt UI, and mobile/gamepad behaviour."
use-when: ["adding press-E / hold-to-interact objects to a Roblox game", "building doors, keys, chests, levers or pickups that exploiters can't trigger from across the map", "replacing default ProximityPrompt visuals with a custom style", "deciding between ProximityPrompt, ClickDetector and a look-at raycast", "making interactions work on phone, gamepad and PC"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Interaction Systems - ProximityPrompts, Doors, Keys and Pickups in Roblox

> [!summary] TL;DR
> - **Use ProximityPrompt for almost everything** (doors, chests, NPCs, shops, levers). It handles keyboard (`KeyboardKeyCode`, default E), gamepad (`GamepadKeyCode`, default ButtonX) and touch (tap the prompt) for free. Use **ClickDetector** only for mouse-style "click the object" puzzles; use a **look-at raycast** only in first-person games with many small interactables.
> - **Tag, don't script each object.** Put a CollectionService tag (`Interactable`) and attributes (`Kind = "Door"`, `KeyId = "RedKey"`, `HoldTime = 1`) on parts; one server `InteractionService` creates prompts and dispatches `Triggered` to a handler per `Kind`. 300 doors = 0 extra scripts.
> - **`Triggered` is not proof.** Exploit tools can fire prompts from anywhere and skip `HoldDuration`. On the server, re-check: distance from the character's root to the prompt's parent (≤ `MaxActivationDistance` + ~4 studs), character alive, hold time via `PromptButtonHoldBegan` timestamps, per-player cooldown, and game state (has key, not in combat, owns the plot).
> - **Doors:** shared doors open on the server (`CanCollide` off + tween), **per-player doors** (VIP, quest-gated) use a server-owned collision group per access level or a client-only visual with server-side teleport validation. Never rely on client-side `CanCollide` changes for access control.
> - **Pickups** (coins, keys, ammo) use touch or prompt on the server with an "available" flag set before granting, so two players can't both take one item.
> - Custom prompt look: set `Style = Enum.ProximityPromptStyle.Custom` and build the UI on the client from `ProximityPromptService.PromptShown`.

## Use this note when
- You need press-to-interact objects: doors, chests, levers, buttons, shops, NPC dialogue, vehicles to enter, loot to pick up.
- Exploiters open locked doors or loot chests from across the map.
- Prompts overlap, flicker, show through walls or are too small on phones.
- Read first: [[Client-Server Architecture and Remote Security]].
- Read instead: [[Inventory, Tools and Hotbars in Roblox]] for what happens to picked-up items; [[NPCs, Pathfinding and AI Behaviour]] for NPC movement; [[Cross-Device Input with the Input Action System in Roblox]] for custom action bindings; [[UI Development]] for general UI.

## Pick the interaction method

| Method | Best for | Devices | Security |
|---|---|---|---|
| `ProximityPrompt` | Doors, chests, NPCs, shops, vehicles, anything "go near and press" | Keyboard, gamepad, touch built in | `Triggered` fires on server with the player; re-check distance and hold |
| `ClickDetector` | Point-and-click puzzles, buttons on panels, tycoon buy buttons (classic) | Mouse and touch tap; gamepad poor | `MouseClick` fires on server; check distance (`MaxActivationDistance` is client-enforced) |
| Touch (`Touched` / zones) | Pickups, checkpoints, pads, kill bricks | All | Server sees touches from client-owned characters; validate position |
| Look-at raycast + action key | First-person horror/immersive sims with many small objects | Keyboard, gamepad; touch needs a button | Client raycast proposes; server re-raycasts or checks distance + angle |
| Custom UI button | Contextual "Open shop" when standing in a zone | All | Server checks zone membership |

Default choice: ProximityPrompt. It is accessible, works on every device, auto-localises its text, and players recognise it.

## ProximityPrompt reference

Properties (from knowledge of the API; the core set has been stable for years — confirm new members on the class page):

| Property | Default | Use |
|---|---|---|
| `ActionText` | "Interact" | Verb: "Open", "Talk", "Pick up" |
| `ObjectText` | "" | Noun: "Chest", "Old Door" |
| `HoldDuration` | 0 | Seconds to hold; 0 = press. Use 0.5–1.5 for chests and doors that matter |
| `MaxActivationDistance` | 10 | Studs from the prompt's parent position |
| `RequiresLineOfSight` | true | Hides prompts behind walls; keep on unless the parent is inside a model that blocks rays |
| `KeyboardKeyCode` | E | Change per prompt only if two kinds compete |
| `GamepadKeyCode` | ButtonX | |
| `Exclusivity` | `OnePerButton` | `OneGlobally` shows only one prompt at a time (good for clutter); `AlwaysShow` for important ones |
| `Style` | `Default` | `Custom` = you draw it (see below) |
| `UIOffset` | (0, 0) | Pixel offset of the default UI |
| `ClickablePrompt` | true | Allows clicking/tapping the prompt |
| `AutoLocalize` | true | Uses the game's translation tables ([[Localisation of Roblox Games]]) |
| `Enabled` | true | Toggle per state (chest opened → disable) |

Events: `Triggered(player)`, `TriggerEnded(player)`, `PromptButtonHoldBegan(player)`, `PromptButtonHoldEnded(player)` (server and client), `PromptShown(inputType)` / `PromptHidden()` (client). `ProximityPromptService` has `Enabled`, `MaxPromptsVisible` and service-wide events (`PromptTriggered`, `PromptShown`, etc.), useful for custom UI and analytics.

Where to parent: a prompt goes under a `BasePart`, `Attachment` or `Model` (uses the model's primary part / pivot). Put it on an **Attachment** at the handle of a door so the prompt appears at hand height, not the door's centre.

## Architecture

```text
Workspace part (tag "Interactable", attributes Kind/HoldTime/KeyId/...)
     │  (InteractionService on server: creates ProximityPrompt, listens)
     ▼
Triggered(player) ──► generic checks (alive, distance, hold, cooldown, enabled)
     ▼
handlers[Kind](player, part, prompt)  ──► game state change (door opens, loot granted)
     ▼
attributes replicate (Open = true) ──► client visuals / sounds
```

Attributes used:

| Attribute | Type | Meaning |
|---|---|---|
| `Kind` | string | `Door`, `Chest`, `Lever`, `Pickup`, `Talk`, `Shop` |
| `Action` / `Object` | string | Prompt texts |
| `HoldTime` | number | Hold seconds |
| `Range` | number | Activation distance (default 10) |
| `KeyId` | string | Item needed (doors, chests) |
| `Consume` | boolean | Key is used up |
| `Team` | string | Team name allowed |
| `Cooldown` | number | Seconds between uses per player |
| `Open` | boolean | Server-set state (doors, chests) |
| `LootTable` | string | Chest loot table id |

## Code

### Shared config validation

Not run — check before use.

```lua
--!strict
-- shared/InteractTypes.luau
export type Kind = "Door" | "Chest" | "Lever" | "Pickup" | "Talk" | "Shop"

export type Config = {
	kind: Kind,
	action: string,
	object: string,
	holdTime: number,
	range: number,
	keyId: string?,
	consume: boolean,
	team: string?,
	cooldown: number,
}

local KINDS: { [string]: boolean } = { Door = true, Chest = true, Lever = true, Pickup = true, Talk = true, Shop = true }
local DEFAULT_ACTION: { [string]: string } = { Door = "Open", Chest = "Open", Lever = "Pull", Pickup = "Pick up", Talk = "Talk", Shop = "Shop" }

local function num(v: any, default: number, min: number, max: number): number
	if typeof(v) ~= "number" or v ~= v then
		return default
	end
	return math.clamp(v, min, max)
end

local function str(v: any): string?
	return if typeof(v) == "string" and #v > 0 and #v <= 40 then v else nil
end

local M = {}

function M.read(inst: Instance): Config?
	local kind = inst:GetAttribute("Kind")
	if typeof(kind) ~= "string" or not KINDS[kind] then
		warn("Interactable without valid Kind:", inst:GetFullName())
		return nil
	end
	return {
		kind = kind :: Kind,
		action = str(inst:GetAttribute("Action")) or DEFAULT_ACTION[kind],
		object = str(inst:GetAttribute("Object")) or "",
		holdTime = num(inst:GetAttribute("HoldTime"), 0, 0, 10),
		range = num(inst:GetAttribute("Range"), 10, 4, 30),
		keyId = str(inst:GetAttribute("KeyId")),
		consume = inst:GetAttribute("Consume") == true,
		team = str(inst:GetAttribute("Team")),
		cooldown = num(inst:GetAttribute("Cooldown"), 0.5, 0, 3600),
	}
end

return M
```

### InteractionService (server)

Not run — check before use.

```lua
--!strict
-- server/Services/InteractionService.luau
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local InteractTypes = require(ReplicatedStorage.Shared.InteractTypes)

export type Handler = (player: Player, inst: Instance, cfg: InteractTypes.Config, prompt: ProximityPrompt) -> ()

local TAG = "Interactable"
local DISTANCE_SLACK = 4      -- studs of tolerance for latency
local HOLD_SLACK = 0.25       -- seconds of tolerance for hold timing

local InteractionService = {}
local handlers: { [string]: Handler } = {}
local holdStarted: { [Player]: { [ProximityPrompt]: number } } = {}
local lastUse: { [Player]: { [Instance]: number } } = {}
local connections: { [Instance]: { RBXScriptConnection } } = {}

function InteractionService.register(kind: InteractTypes.Kind, handler: Handler)
	handlers[kind] = handler
end

local function rootOf(player: Player): BasePart?
	local character = player.Character
	if not character then
		return nil
	end
	local humanoid = character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return nil
	end
	local root = character:FindFirstChild("HumanoidRootPart")
	return if root and root:IsA("BasePart") then root else nil
end

local function positionOf(inst: Instance): Vector3?
	if inst:IsA("BasePart") then
		return inst.Position
	elseif inst:IsA("Attachment") then
		return inst.WorldPosition
	elseif inst:IsA("Model") then
		return inst:GetPivot().Position
	end
	return nil
end

-- Generic checks every interaction passes before its handler runs.
function InteractionService.canUse(player: Player, inst: Instance, cfg: InteractTypes.Config, prompt: ProximityPrompt): (boolean, string?)
	local root = rootOf(player)
	local pos = positionOf(inst)
	if not root or not pos then
		return false, "no character"
	end
	if (root.Position - pos).Magnitude > cfg.range + DISTANCE_SLACK then
		return false, "too far"
	end
	if not prompt.Enabled then
		return false, "disabled"
	end
	if cfg.holdTime > 0 then
		local started = holdStarted[player] and holdStarted[player][prompt]
		if not started or os.clock() - started < cfg.holdTime - HOLD_SLACK then
			return false, "hold skipped"
		end
	end
	local uses = lastUse[player]
	if uses and uses[inst] and os.clock() - uses[inst] < cfg.cooldown then
		return false, "cooldown"
	end
	if cfg.team and (player.Team == nil or player.Team.Name ~= cfg.team) then
		return false, "wrong team"
	end
	return true, nil
end

local function attach(inst: Instance)
	if connections[inst] then
		return
	end
	local cfg = InteractTypes.read(inst)
	if not cfg then
		return
	end
	local prompt = Instance.new("ProximityPrompt")
	prompt.Name = "InteractPrompt"
	prompt.ActionText = cfg.action
	prompt.ObjectText = cfg.object
	prompt.HoldDuration = cfg.holdTime
	prompt.MaxActivationDistance = cfg.range
	prompt.RequiresLineOfSight = true
	prompt.Exclusivity = Enum.ProximityPromptExclusivity.OneGlobally
	prompt.Style = Enum.ProximityPromptStyle.Custom -- client draws it; use Default if you have no custom UI
	prompt.Parent = inst

	local conns = {}
	table.insert(conns, prompt.PromptButtonHoldBegan:Connect(function(player)
		holdStarted[player] = holdStarted[player] or {}
		holdStarted[player][prompt] = os.clock()
	end))
	table.insert(conns, prompt.PromptButtonHoldEnded:Connect(function(player)
		local map = holdStarted[player]
		if map then
			-- keep the timestamp briefly; Triggered can arrive after HoldEnded
			task.delay(0.5, function()
				if holdStarted[player] == map then
					map[prompt] = nil
				end
			end)
		end
	end))
	table.insert(conns, prompt.Triggered:Connect(function(player)
		local current = InteractTypes.read(inst) or cfg -- attributes can change at runtime
		local ok, reason = InteractionService.canUse(player, inst, current, prompt)
		if not ok then
			if reason == "too far" or reason == "hold skipped" then
				player:SetAttribute("InteractFlags", (tonumber(player:GetAttribute("InteractFlags")) or 0) + 1)
			end
			return
		end
		lastUse[player] = lastUse[player] or {}
		lastUse[player][inst] = os.clock()
		local handler = handlers[current.kind]
		if handler then
			handler(player, inst, current, prompt)
		end
	end))
	connections[inst] = conns
end

local function detach(inst: Instance)
	local conns = connections[inst]
	if conns then
		for _, c in conns do
			c:Disconnect()
		end
		connections[inst] = nil
	end
	local prompt = inst:FindFirstChild("InteractPrompt")
	if prompt then
		prompt:Destroy()
	end
end

function InteractionService.start()
	for _, inst in CollectionService:GetTagged(TAG) do
		attach(inst)
	end
	CollectionService:GetInstanceAddedSignal(TAG):Connect(attach)
	CollectionService:GetInstanceRemovedSignal(TAG):Connect(detach)
	Players.PlayerRemoving:Connect(function(player)
		holdStarted[player] = nil
		lastUse[player] = nil
	end)
end

return InteractionService
```

`InteractFlags` is a soft signal for the strike system in [[Common Roblox Exploits and How to Stop Them]]; lag can cause occasional "too far", so act only on repeated flags.

### Handlers: doors, keys, chests, levers, pickups

Not run — check before use. `Inventory.has/remove/add` stand for the API in [[Inventory, Tools and Hotbars in Roblox]]; `Loot.roll` stands for a weighted loot table ([[Procedural Generation Recipes]] has the maths).

```lua
--!strict
-- server/Services/InteractionHandlers.luau
local TweenService = game:GetService("TweenService")
local ServerScriptService = game:GetService("ServerScriptService")

local InteractionService = require(ServerScriptService.Server.Services.InteractionService)
local Inventory = require(ServerScriptService.Server.Services.InventoryService)
local Loot = require(ServerScriptService.Server.Services.LootService)

local DOOR_OPEN_TIME = 4
local CHEST_RESPAWN = 120

-- Doors are Models: "Panel" (moving part) and "Hinge" (anchored pivot part).
local function setDoor(door: Instance, open: boolean)
	if not door:IsA("Model") then
		return
	end
	local panel = door:FindFirstChild("Panel")
	local hinge = door:FindFirstChild("Hinge")
	if not (panel and panel:IsA("BasePart") and hinge and hinge:IsA("BasePart")) then
		return
	end
	door:SetAttribute("Open", open)
	panel.CanCollide = not open
	local closedCFrame = door:GetAttribute("ClosedCFrame")
	if typeof(closedCFrame) ~= "CFrame" then
		closedCFrame = panel.CFrame
		door:SetAttribute("ClosedCFrame", closedCFrame)
	end
	local target = if open
		then hinge.CFrame * CFrame.Angles(0, math.rad(90), 0) * hinge.CFrame:ToObjectSpace(closedCFrame :: CFrame)
		else closedCFrame :: CFrame
	TweenService:Create(panel, TweenInfo.new(0.4, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { CFrame = target }):Play()
end

InteractionService.register("Door", function(player, inst, cfg, prompt)
	if inst:GetAttribute("Open") == true then
		return
	end
	if cfg.keyId then
		if not Inventory.has(player, cfg.keyId, 1) then
			inst:SetAttribute("DeniedAt", os.clock()) -- client plays "locked" rattle
			return
		end
		if cfg.consume then
			Inventory.remove(player, cfg.keyId, 1)
			inst:SetAttribute("KeyId", nil) -- unlocked for everyone from now on
		end
	end
	setDoor(inst, true)
	prompt.Enabled = false
	task.delay(DOOR_OPEN_TIME, function()
		setDoor(inst, false)
		prompt.Enabled = true
	end)
end)

InteractionService.register("Chest", function(player, inst, cfg, prompt)
	if inst:GetAttribute("Open") == true then
		return
	end
	if cfg.keyId and not Inventory.remove(player, cfg.keyId, 1) then
		return
	end
	-- Claim first, no yield before this line: two players can't both loot.
	inst:SetAttribute("Open", true)
	prompt.Enabled = false
	local tableId = inst:GetAttribute("LootTable")
	local drops = Loot.roll(if typeof(tableId) == "string" then tableId else "chest_common")
	for _, drop in drops do
		Inventory.add(player, drop.id, drop.count)
	end
	task.delay(CHEST_RESPAWN, function()
		inst:SetAttribute("Open", false)
		prompt.Enabled = true
	end)
end)

InteractionService.register("Lever", function(_player, inst, _cfg, _prompt)
	local on = not (inst:GetAttribute("On") == true)
	inst:SetAttribute("On", on)
	-- Levers drive linked objects by a shared "Circuit" attribute.
	local circuit = inst:GetAttribute("Circuit")
	if typeof(circuit) ~= "string" then
		return
	end
	for _, target in game:GetService("CollectionService"):GetTagged("Circuit_" .. circuit) do
		if target:GetAttribute("Kind") == "Door" then
			setDoor(target, on)
		else
			target:SetAttribute("Powered", on)
		end
	end
end)

InteractionService.register("Pickup", function(player, inst, _cfg, prompt)
	if inst:GetAttribute("Taken") == true then
		return
	end
	inst:SetAttribute("Taken", true) -- claim before granting
	local itemId = inst:GetAttribute("ItemId")
	local count = inst:GetAttribute("Count")
	if typeof(itemId) == "string" then
		Inventory.add(player, itemId, if typeof(count) == "number" then math.clamp(math.floor(count), 1, 999) else 1)
	end
	prompt.Enabled = false
	if inst:GetAttribute("Respawn") == true then
		task.delay(60, function()
			inst:SetAttribute("Taken", false)
			prompt.Enabled = true
		end)
	else
		inst:Destroy()
	end
end)

return {}
```

### Per-player access doors (VIP, quest-gated)
A shared door that opens for one player opens for everyone near it. For **access** doors (VIP room, quest area), use collision groups:

| Approach | How | Notes |
|---|---|---|
| Collision groups (recommended) | Door part in group `VIPDoor`; VIP players' characters in group `VIPPlayers`; `PhysicsService:CollisionGroupSetCollidable("VIPDoor", "VIPPlayers", false)` | Server-owned; works with physics; set the group on every character part on `CharacterAdded` and for parts added later |
| Server teleport through | Prompt "Enter VIP" → server checks access → `PivotTo` the character inside | Simple and exploit-proof; less smooth |
| Client-only `CanCollide = false` | Local change on the client | Exploiters do this themselves; **never** as the only check. Add a server zone check that teleports out unauthorised players |

Whatever you pick, the **inside** of an access area must also be checked on the server (a zone check every second that moves out players without access), because exploiters can noclip through any door.

### Custom prompt UI (client)

Not run — check before use.

```lua
--!strict
-- client/Controllers/PromptController.luau
local ProximityPromptService = game:GetService("ProximityPromptService")
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local template = script:WaitForChild("PromptTemplate") :: BillboardGui -- Frame "Card" with "Action", "Object", "Key", "Fill"

local active: { [ProximityPrompt]: BillboardGui } = {}

local function keyLabel(prompt: ProximityPrompt, inputType: Enum.ProximityPromptInputType): string
	if inputType == Enum.ProximityPromptInputType.Gamepad then
		return "X" -- swap for a controller glyph image per platform
	elseif inputType == Enum.ProximityPromptInputType.Touch then
		return "Tap"
	end
	return UserInputService:GetStringForKeyCode(prompt.KeyboardKeyCode)
end

ProximityPromptService.PromptShown:Connect(function(prompt: ProximityPrompt, inputType: Enum.ProximityPromptInputType)
	if prompt.Style ~= Enum.ProximityPromptStyle.Custom then
		return
	end
	local gui = template:Clone()
	local card = gui:WaitForChild("Card") :: Frame
	(card:WaitForChild("Action") :: TextLabel).Text = prompt.ActionText;
	(card:WaitForChild("Object") :: TextLabel).Text = prompt.ObjectText;
	(card:WaitForChild("Key") :: TextLabel).Text = keyLabel(prompt, inputType)
	local fill = card:WaitForChild("Fill") :: Frame
	fill.Size = UDim2.fromScale(0, 1)
	gui.Adornee = prompt.Parent :: any
	gui.AlwaysOnTop = true
	gui.Parent = player:WaitForChild("PlayerGui")

	-- Touch: the whole card is a button that triggers the prompt.
	if inputType == Enum.ProximityPromptInputType.Touch or prompt.ClickablePrompt then
		local button = card:FindFirstChild("Hit") :: TextButton?
		if button then
			button.InputBegan:Connect(function(input)
				if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
					prompt:InputHoldBegin()
				end
			end)
			button.InputEnded:Connect(function(input)
				if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
					prompt:InputHoldEnd()
				end
			end)
		end
	end

	local holdTween: Tween? = nil
	local c1 = prompt.PromptButtonHoldBegan:Connect(function()
		if prompt.HoldDuration > 0 then
			holdTween = TweenService:Create(fill, TweenInfo.new(prompt.HoldDuration, Enum.EasingStyle.Linear), { Size = UDim2.fromScale(1, 1) })
			holdTween:Play()
		end
	end)
	local c2 = prompt.PromptButtonHoldEnded:Connect(function()
		if holdTween then
			holdTween:Cancel()
		end
		fill.Size = UDim2.fromScale(0, 1)
	end)
	local c3: RBXScriptConnection
	c3 = prompt.PromptHidden:Connect(function()
		c1:Disconnect(); c2:Disconnect(); c3:Disconnect()
		gui:Destroy()
		active[prompt] = nil
	end)
	active[prompt] = gui
end)

return {}
```

`InputHoldBegin`/`InputHoldEnd` are the ProximityPrompt methods for custom input (from knowledge; confirm on the class page). Keep the text big enough on phones (at least 18 px after UIScale; see [[UI Development]]).

## Look-at interaction for first-person games
For first-person horror or immersive sims, prompts on every drawer and note get noisy. Alternative:
1. Client raycasts from the camera centre every frame (max 8 studs), filtered to tagged interactables.
2. If it hits one, show a small crosshair label ("E: Read note").
3. On the action key (bind with the Input Action System), the client sends `Interact(inst)` through a rate-limited remote.
4. Server checks: `inst` is tagged, is a descendant of `workspace`, distance ≤ 10 studs, and the angle between the character's look vector (or head) and the direction to the object is under ~60°. Then it runs the same handler table as prompts.

This shares the handler code with `InteractionService`: expose `InteractionService.tryUse(player, inst)` that reads the config and calls `canUse` + the handler, with a fake prompt reference or a nil-safe prompt parameter.

## Performance

| Concern | Guideline |
|---|---|
| Number of prompts | Hundreds are fine; only nearby ones are evaluated for display. With streaming on, prompts in unstreamed areas don't exist on the client |
| Line-of-sight | `RequiresLineOfSight` raycasts per visible prompt; fine for tens nearby, but turn it off for prompts in open areas if you have 50+ in view |
| Tweens on server | Door tweens on the server replicate CFrame each frame; fine for a few doors. For 50+ moving parts, set the state attribute on the server and tween on clients |
| Attribute churn | Avoid setting attributes every frame; set on state change only |
| Loot claims | Use the "claim then grant" pattern; no `task.wait` between check and claim |

## Decision guide

| If... | Then |
|---|---|
| Interaction matters for progress (chest, key door) | `HoldDuration` 0.5–1.5 s, server hold check |
| Many interactables close together | `Exclusivity = OneGlobally`, smaller `MaxActivationDistance` (6–8) |
| Players stand in crowds near a shop | Use a zone-based "Shop" button instead of a prompt everyone sees |
| Door is for access control | Collision groups + server zone check, not a shared open door |
| Object should only be usable once per player | Store a per-player flag in the profile (`OpenedChests[id] = true`) and show it disabled locally |
| Object should be usable once per server | Server attribute (`Taken`, `Open`) as above |
| First-person game with lots of small items | Look-at raycast + one action key |
| Puzzle with clicking specific spots | ClickDetector with server distance checks |

## What great looks like

| Area | Quality bar |
|---|---|
| Authority | Firing any prompt from across the map, or with hold skipped, changes nothing; chests and pickups can't be double-claimed under two simultaneous triggers |
| Data-driven | New interactables need only a tag and attributes; no per-object scripts in Workspace |
| Feedback | Prompt appears within ~0.2 s at a readable size; hold shows a fill; denied actions give a sound + shake + reason ("Needs Red Key") |
| Devices | Works with E, gamepad X and touch tap; custom prompts show the right key per input type |
| Clutter | Never more than one prompt visible in dense areas; prompts don't show through walls |
| Recovery | Doors always close again; chests respawn or stay opened per design; server restart resets world state cleanly |
| Logs | Rejected interactions counted per player for the exploit strike system |

## Worked example: treasure chests and a key door in the simulator

The simulator ([[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]) adds a hidden cave:

1. **Key drop.** Rare orbs (1 in 400) drop a `CaveKey` world pickup tagged `Interactable` with `Kind = "Pickup"`, `ItemId = "CaveKey"`. The `Pickup` handler adds it to the inventory.
2. **Cave door.** A door model tagged `Interactable`, `Kind = "Door"`, `KeyId = "CaveKey"`, `Consume = true`, `HoldTime = 1`, `Action = "Unlock"`, `Object = "Cave Door"`. When unlocked it stays unlocked **for this server** (key consumed, `KeyId` cleared); everyone can follow, which makes it a social moment.
3. **Chests inside.** Five chests with `Kind = "Chest"`, `LootTable = "cave"`, 120 s respawn. The loot table gives coins and a small chance of a cave-exclusive pet egg ticket (free, no Robux, so no odds rules triggered; if you ever sell tickets, show odds — [[Monetisation Policy, Safety and Age Rules]]).
4. **Per-player "once ever" chest.** A golden chest uses a profile flag `OpenedChests["cave_gold"]`; the client hides its prompt if the flag is set (via replicated data), and the server handler refuses if set.
5. **Achievements.** The door handler calls `AchievementService.increment(player, "CavesUnlocked", 1)` ([[Badges, Achievements and Collection Logs in Roblox]]).
6. **Tests.** From an exploit-simulating test script on the server, call the handler path with a player 200 studs away → rejected ("too far"); trigger the chest from two test clients in the same frame → only one gets loot; hold for 0.3 s on the door → rejected.

## Second worked example: the same interaction framework in Godot 4

A standalone 3D game in Godot 4.7 can use the same pattern: tagged objects (groups), data on the node (exported properties), one interactor on the player, handlers per kind. There is no server here, so "validation" is game-logic checks, but the structure carries over and supports multiplayer later ([[Multiplayer Netcode]]).

Not run — check before use.

```gdscript
# interactable.gd — attach to any StaticBody3D/Area3D that can be used
class_name Interactable
extends Node3D

signal used(by: Node)

@export_enum("Door", "Chest", "Lever", "Pickup", "Talk") var kind: String = "Door"
@export var action_text := "Open"
@export var object_text := ""
@export var hold_time := 0.0
@export var key_id := ""
@export var consume_key := false
@export var enabled := true

func _ready() -> void:
	add_to_group("interactable")
```

```gdscript
# interactor.gd — child of the player camera; RayCast3D-based look-at interaction
extends RayCast3D

signal focus_changed(target: Interactable)

@export var inventory: Node            # must provide has(id, n) / remove(id, n)
var _focus: Interactable
var _hold := 0.0

func _ready() -> void:
	target_position = Vector3(0, 0, -2.5)  # 2.5 m reach
	collide_with_areas = true

func _physics_process(delta: float) -> void:
	var hit := get_collider()
	var target: Interactable = null
	if hit:
		target = hit as Interactable if hit is Interactable else hit.get_parent() as Interactable
	if target != _focus:
		_focus = target
		_hold = 0.0
		focus_changed.emit(_focus)
	if _focus == null or not _focus.enabled:
		return
	if Input.is_action_pressed("interact"):
		_hold += delta
		if _hold >= _focus.hold_time:
			_use(_focus)
			_hold = -INF  # require release before next use
	else:
		_hold = 0.0

func _use(t: Interactable) -> void:
	if t.key_id != "":
		if not inventory.has(t.key_id, 1):
			UiToast.show("Needs %s" % t.key_id)   # autoload toast, see Game UI note
			return
		if t.consume_key:
			inventory.remove(t.key_id, 1)
			t.key_id = ""
	t.used.emit(get_owner())
```

Each object script connects to its own `used` signal (`door.gd` animates the hinge with a `Tween`, `chest.gd` rolls loot). The prompt label (`"[E] Open Chest"`, with the device glyph from [[Game UI Implementation in Engines]]) listens to `focus_changed`. Mapping to Roblox: groups = CollectionService tags, exported properties = attributes, `Interactor` = the look-at variant above, signals = handlers.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Trusting `Triggered` without a distance check | Exploit tools fire prompts from anywhere | Re-check distance on the server with slack |
| Assuming `HoldDuration` is enforced | Tools trigger instantly | Track `PromptButtonHoldBegan` time on the server |
| One Script inside every door/chest | Hundreds of scripts, inconsistent fixes | Tags + attributes + one service |
| Opening a VIP door with client `CanCollide = false` | Exploiters noclip anyway; no server check | Collision groups + server zone check |
| `task.wait()` between "is the chest open?" and "set open" | Two players both loot | Claim (set attribute) before any yield or grant |
| Prompt parented to a big Model's centre | Prompt floats inside the object or behind walls | Parent to an Attachment at the handle |
| `RequiresLineOfSight = false` everywhere | Prompts show through walls | Keep it on; turn off only where needed |
| Building custom prompt UI but leaving `Style = Default` | Two prompts drawn | Set `Style = Custom` when you draw your own |
| Forgetting touch for custom prompts | Phone players can't interact | Make the card tappable and call `InputHoldBegin/End` |
| Tweening 100 doors on the server | Replication cost | State attribute on server, tween on client |
| Hard-coded English in `ActionText` with `AutoLocalize = false` | Untranslated prompts | Leave `AutoLocalize` on and add strings to tables |

## FAQ

**Q: ProximityPrompt or ClickDetector for a tycoon buy button?**
Modern tycoons use touch pads (walk on to buy) or ProximityPrompts. ClickDetectors work but are awkward on gamepad. Whatever you choose, the purchase is a server action with full validation ([[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]).

**Q: Can I show a prompt only to some players?**
Prompts are per-instance; to show one to only some players, create it on the **client** for those players (visual only) and keep the action behind a server check, or toggle `Enabled` locally. The server must still validate access in the handler.

**Q: How do I stop prompts while in a menu or cutscene?**
Set `ProximityPromptService.Enabled = false` on the client while a modal is open or a cutscene plays ([[Cutscenes and Camera Scripting in Roblox]]), and back to true after.

**Q: Why does `Triggered` fire on the server even though the client is far away (lag)?**
The client decides when the prompt is in range; with high ping the server's copy of the character can be a few studs behind. That is why the distance check has slack (4 studs). Raise it for fast-moving characters.

**Q: Do prompts work with StreamingEnabled?**
Yes; prompts exist on the client only for streamed-in parts. Server-side tagged objects always exist on the server.

## Pitfalls
- **Prompts inside parts with `CanQuery = false` ancestors** may fail line-of-sight unexpectedly; test in place.
- **`Exclusivity = OneGlobally`** can hide an important prompt behind a nearer unimportant one; use `AlwaysShow` for critical prompts.
- **Destroying the prompt's parent while held** leaves hold UI behind if you forget `PromptHidden` cleanup.
- **Changing attributes at runtime** (KeyId cleared) must update the prompt text too; read config fresh on trigger, as the service does.
- **Respawning pickups at the same frame as a claim** can double-grant if respawn sets `Taken = false` while a claim is in progress; respawn only through the delay path.
- **Key consumption before door open fails** (door missing parts) → key lost. Check the door model is valid at attach time.

## Unverified / changes fast
- ProximityPrompt property defaults and `InputHoldBegin`/`InputHoldEnd` methods are from knowledge (stable API); not re-fetched 2026-12-01.
- Whether ProximityPrompt key bindings integrate with the Input Action System's rebinding (see the open question in [[Cross-Device Input with the Input Action System in Roblox]]).
- Exact `Enum.ProximityPromptInputType` names for gamepad/touch — confirm in the enum reference.
- Distance and hold slack values (4 studs, 0.25 s) are starting points, not measured.

## Real-world references
- Horror games use hold-to-open doors and look-at interactions to build tension ([[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]).
- Survival journeys (scavenging buildings, opening crates) are interaction-heavy ([[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]).
- Exploit patterns around fired prompts and touch interests: [[Common Roblox Exploits and How to Stop Them]].

## Sources
- ProximityPrompt class: https://create.roblox.com/docs/reference/engine/classes/ProximityPrompt (from knowledge; not re-fetched 2026-12-01)
- ProximityPromptService: https://create.roblox.com/docs/reference/engine/classes/ProximityPromptService (from knowledge)
- Proximity prompts guide: https://create.roblox.com/docs/ui/proximity-prompts (from knowledge)
- CollectionService tags: https://create.roblox.com/docs/reference/engine/classes/CollectionService (from knowledge)
- Collision groups (`PhysicsService:CollisionGroupSetCollidable`, `BasePart.CollisionGroup`): https://create.roblox.com/docs/workspace/collisions (from knowledge)

## Related
- [[Client-Server Architecture and Remote Security]] · [[Common Roblox Exploits and How to Stop Them]] · [[Remotes and Networking Patterns]]
- [[Inventory, Tools and Hotbars in Roblox]] · [[Building and Placement Systems in Roblox]] · [[Cross-Device Input with the Input Action System in Roblox]]
- [[UI Development]] · [[Animation and VFX in Roblox]] · [[Cutscenes and Camera Scripting in Roblox]]
- [[Game UI Implementation in Engines]] · [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] · [[Roblox Development MOC]]
