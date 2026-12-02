---
created: 2026-12-01
updated: 2026-12-01
tags: [roblox, inventory, tools, hotbar, crafting, items, walkthrough]
source: claude-chat
cssclasses: [sec-roblox]
type: walkthrough
summary: "Server-authoritative inventory for Roblox in strict Luau: item definitions vs saved item instances, stacks and UUID items, capacity, equipping through Tool objects or a custom equip system, replacing the default Backpack with a custom hotbar, atomic crafting, world drops with pickup validation, snapshot-plus-delta replication and save-safe data shapes."
use-when: ["adding a backpack, hotbar, tool or weapon inventory to a Roblox game", "deciding between Roblox Tool objects and a custom equip system", "building crafting, consumables or item drops on the server", "replacing the default Backpack UI with a custom hotbar", "auditing an inventory for duplication or exploit bugs"]
stack: [roblox, luau]
level: intermediate
verified: 2026-12-01
---

# Inventory, Tools and Hotbars in Roblox

> [!summary] TL;DR
> - **Inventory is data, not Instances.** Save a table of item IDs, counts and UUID instances in the player's profile; create `Tool` instances (or models) only to show what is equipped. Never save or trust what is in a player's `Backpack`.
> - Split **definitions** (read-only `ItemDefs` module in `ReplicatedStorage`: name, icon, stack size, category) from **instances** (per-player saved state: `{ id, count }` for stackables, `uuid → { id, level, durability }` for uniques).
> - Use Roblox **`Tool`** objects when you want default equip, character grip and `Activated` for free (swords, flashlights, food). Use a **custom equip system** (Motor6D/`RigidConstraint` + your own input) for anything with more than ~10 slots, dual wielding, abilities or mobile-first controls.
> - Every change goes through **one server module** with functions like `add`, `remove`, `move`, `craft`: validate, mutate in one place with **no yields between check and write**, then send a **delta** to the client. Crafting is "check all inputs → remove all → add outputs" in one synchronous block.
> - Replace the default backpack with `StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)` and a custom hotbar that sends **slot intent** (`equip slot 3`), never item data.

## Use this note when
- You are adding a backpack, hotbar, weapon wheel, consumables or a crafting bench.
- Items are duplicating, disappearing after a rejoin, or exploiters are equipping things they do not own.
- You are deciding whether to use `Tool` objects or roll your own equip system.
- Read first: [[DataStores, Session Locking and ProfileStore]] (the profile this inventory lives in) and [[Remotes and Networking Patterns]] (rate limits and validators).
- Read instead: [[Trading System Walkthrough]] for moving items between players; [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] for pets and eggs specifically; [[Game Menus Inventory Shop and Onboarding]] for the visual design of an inventory screen.

## The model: definitions vs instances

| Layer | Where it lives | Who can change it | Example |
|---|---|---|---|
| **Item definition** | `ReplicatedStorage/Shared/ItemDefs` (ModuleScript) | Developers only (code) | `Sword_Iron = { name = "Iron Sword", maxStack = 1, category = "Weapon", damage = 12 }` |
| **Stack** (countable) | Profile: `inventory.stacks[itemId] = count` | Server only | `Apple = 14` |
| **Unique instance** | Profile: `inventory.items[uuid] = { id, level, durability, obtainedAt }` | Server only | Enchanted sword with level 5 |
| **Hotbar layout** | Profile: `inventory.hotbar[slot] = itemRef` | Server, on client request | Slot 1 → sword UUID, slot 2 → `Apple` |
| **Equipped view** | `Tool` or model under the character | Server creates and destroys | The `Tool` named after the item |
| **Client mirror** | A table in a client module | Client (read-only copy) | Drives UI only |

Rules that fall out of this:
1. **Definitions are code.** A new item is a new entry in `ItemDefs`, reviewed like any code change. Never load item stats from client-supplied data.
2. **Stackables are counts, uniques are UUIDs.** A stack of 99 arrows is one number. A sword with its own level is a UUID entry. Do not give every arrow a UUID; do not store a sword as a count.
3. **The hotbar stores references, not copies.** `hotbar[2] = { kind = "stack", id = "Apple" }` or `{ kind = "unique", uuid = "..." }`. When the referenced item disappears, the slot shows empty.
4. **Equipped Instances are disposable.** If the character respawns, the server re-creates the equipped `Tool` from data. If an exploiter deletes it locally, nothing is lost.

### Data shape (version it)

Not run — check before use (data shape only).

```text
profile.Data.inventory = {
  version = 2,
  capacity = 30,                 -- unique slots; stacks count as 1 slot each
  stacks = { Apple = 14, Arrow = 99, Wood = 230 },
  items = {
    ["B1F0..."] = { id = "Sword_Iron", level = 3, durability = 87, obtainedAt = 1764500000 },
  },
  hotbar = { [1] = { kind = "unique", uuid = "B1F0..." }, [2] = { kind = "stack", id = "Apple" } },
  equipped = nil,               -- hotbar slot number or nil
}
```

Keep the shape flat and small. A DataStore key holds up to 4 MB, but a large inventory slows every save; cap counts and capacity so a maxed-out player stays well under 100 KB. Bump `version` and write a migration whenever you change the shape ([[DataStores, Session Locking and ProfileStore]] has the migration pattern).

## Tools vs custom equip: decision guide

| If your game... | Use | Why |
|---|---|---|
| Has 1–10 handheld items, mostly melee/consumables, PC-first | **`Tool` objects** + custom hotbar | Grip, equip animation hooks, `Activated` work out of the box |
| Needs abilities on keys (Q/E/R) that aren't held items | **Custom actions** (Input Action System) | A Tool must be equipped to fire; abilities shouldn't be |
| Has guns with ADS, reload, recoil | Custom equip + viewmodel (or Tool used only as an equip marker) | Tool's `Activated` is too coarse for hold/release/fire-rate logic |
| Is a simulator (one main tool + upgrades) | **One `Tool`** swapped by tier | Simple, and the default jump/click behaviour fits |
| Has 30+ items, sorting, filters | Custom inventory UI + `Tool` only for the equipped one | The default backpack does not scale |
| Has mobile as the main platform | Custom hotbar buttons (big, 44+ pt) + Tool or custom | The default backpack is cramped on phones |
| Has dual wielding or back-slot weapons | Custom (attach with `RigidConstraint` or `Motor6D`) | Only one Tool can be equipped per Humanoid |

### How `Tool` objects behave (the parts that matter)

| Feature | Behaviour | Gotcha |
|---|---|---|
| `Backpack` | Each `Player` has a `Backpack`; Tools in it show in the default hotbar | Recreated on every respawn; `StarterPack` contents are copied in again |
| Equip | Moving a Tool from `Backpack` to the character equips it; `Humanoid:EquipTool(tool)` does it from code | The client can equip Tools that are in its own Backpack, so the server must check equip on the `Equipped` event if it matters |
| `RequiresHandle` | `true` needs a part named `Handle`; set `false` for handle-less tools (spells, abilities) | A missing `Handle` with `RequiresHandle = true` means the tool never equips |
| `Activated` / `Deactivated` | Fires on click/tap while equipped; fires on **both** client and server | The server version is the one to trust for damage; it can still be spammed, so rate limit |
| `ManualActivationOnly` | `true` stops mouse clicks from activating; you call `Tool:Activate()` yourself | Useful when input comes from your own action system |
| `CanBeDropped` | Backspace drops the Tool into the world when `true` | Set `false` unless dropping is a feature; dropped Tools are not removed from your data |
| `Grip` / `GripPos` | CFrame offset of the handle in the right hand | Set in Studio with a grip editor plugin, not by guessing |
| `TextureId` / `ToolTip` | Icon and hover text in the default backpack | Ignored once you hide the default backpack |

Not run — check before use. A handle-less ability tool:

```lua
--!strict
-- Server: create a handle-less Tool that activates from your own input.
local function makeAbilityTool(name: string): Tool
	local tool = Instance.new("Tool")
	tool.Name = name
	tool.RequiresHandle = false
	tool.CanBeDropped = false
	tool.ManualActivationOnly = true
	return tool
end
```

## Architecture

```text
ReplicatedStorage/
  Shared/ItemDefs           -- definitions (read-only)
  Shared/InventoryTypes     -- export types
  Remotes/Inventory         -- RemoteEvent (server -> client deltas)
  Remotes/InventoryAction   -- RemoteEvent (client -> server intent)
ServerScriptService/
  Services/InventoryService -- the only module that mutates inventory
  Services/EquipService     -- turns "equipped slot" into a Tool/model
  Services/CraftingService  -- recipes, calls InventoryService
ServerStorage/
  ItemModels/<ItemId>       -- Tool templates and world-drop models
StarterPlayerScripts/
  InventoryClient           -- mirror + hotbar UI + input
```

The client never sends item IDs it "has". It sends **intent**: `{ action = "equip", slot = 3 }`, `{ action = "move", from = 2, to = 5 }`, `{ action = "craft", recipe = "Plank" }`, `{ action = "use", slot = 4 }`. The server looks everything else up.

## Code

All code below: Not run — check before use. Strict Luau, written against Roblox APIs as documented on create.roblox.com (checked 2026-12-01).

### Shared types and definitions

```lua
--!strict
-- ReplicatedStorage/Shared/InventoryTypes
export type ItemCategory = "Weapon" | "Tool" | "Consumable" | "Material" | "Cosmetic"

export type ItemDef = {
	id: string,
	name: string,
	icon: string,           -- rbxassetid://...
	category: ItemCategory,
	maxStack: number,       -- 1 = unique (UUID); >1 = stackable count
	toolTemplate: string?,  -- name under ServerStorage/ItemModels, if equippable
	useCooldown: number?,   -- seconds, for consumables
	heal: number?,
	damage: number?,
}

export type UniqueItem = {
	id: string,
	level: number,
	durability: number,
	obtainedAt: number,
	locked: string?,        -- trade/craft lock id
}

export type SlotRef = { kind: "stack", id: string } | { kind: "unique", uuid: string }

export type InventoryData = {
	version: number,
	capacity: number,
	stacks: { [string]: number },
	items: { [string]: UniqueItem },
	hotbar: { [number]: SlotRef },
	equipped: number?,
}

return {}
```

```lua
--!strict
-- ReplicatedStorage/Shared/ItemDefs
local Types = require(script.Parent.InventoryTypes)
type ItemDef = Types.ItemDef

local defs: { [string]: ItemDef } = {
	Sword_Iron = { id = "Sword_Iron", name = "Iron Sword", icon = "rbxassetid://0", category = "Weapon", maxStack = 1, toolTemplate = "Sword_Iron", damage = 12 },
	Apple = { id = "Apple", name = "Apple", icon = "rbxassetid://0", category = "Consumable", maxStack = 50, toolTemplate = "Apple", useCooldown = 1, heal = 15 },
	Wood = { id = "Wood", name = "Wood", icon = "rbxassetid://0", category = "Material", maxStack = 999 },
	Plank = { id = "Plank", name = "Plank", icon = "rbxassetid://0", category = "Material", maxStack = 999 },
	Torch = { id = "Torch", name = "Torch", icon = "rbxassetid://0", category = "Tool", maxStack = 1, toolTemplate = "Torch" },
}

-- Freeze so no script can edit stats at runtime.
for _, def in defs do
	table.freeze(def)
end
return table.freeze(defs)
```

`table.freeze` makes accidental edits throw. Replace `rbxassetid://0` with real uploaded icons.

### InventoryService (server, the only writer)

This assumes a `ProfileService`-like module that returns the loaded profile table for a player (see [[DataStores, Session Locking and ProfileStore]]). Swap `Profiles.get` for your own.

```lua
--!strict
-- ServerScriptService/Services/InventoryService
local HttpService = game:GetService("HttpService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Types = require(ReplicatedStorage.Shared.InventoryTypes)
local ItemDefs = require(ReplicatedStorage.Shared.ItemDefs)
local Profiles = require(script.Parent.Profiles) -- your profile loader

type InventoryData = Types.InventoryData
type SlotRef = Types.SlotRef

local deltaRemote = ReplicatedStorage.Remotes.Inventory :: RemoteEvent

local HOTBAR_SLOTS = 9
local InventoryService = {}

local function inv(player: Player): InventoryData?
	local profile = Profiles.get(player)
	return if profile then profile.Data.inventory :: InventoryData else nil
end

local function usedSlots(data: InventoryData): number
	local n = 0
	for _ in data.items do
		n += 1
	end
	for _, count in data.stacks do
		if count > 0 then
			n += 1
		end
	end
	return n
end

local function sendDelta(player: Player, delta: { [string]: any })
	deltaRemote:FireClient(player, delta)
end

-- Can the player receive `amount` of `itemId`? Pure check, no writes.
function InventoryService.canAdd(player: Player, itemId: string, amount: number): boolean
	local data = inv(player)
	local def = ItemDefs[itemId]
	if not data or not def or amount <= 0 or amount % 1 ~= 0 then
		return false
	end
	if def.maxStack > 1 then
		local current = data.stacks[itemId] or 0
		if current + amount > def.maxStack then
			return false
		end
		return current > 0 or usedSlots(data) < data.capacity
	end
	return usedSlots(data) + amount <= data.capacity
end

-- Adds items. Returns the new UUIDs for unique items. No yields.
function InventoryService.add(player: Player, itemId: string, amount: number): (boolean, { string })
	if not InventoryService.canAdd(player, itemId, amount) then
		return false, {}
	end
	local data = inv(player) :: InventoryData
	local def = ItemDefs[itemId]
	local created: { string } = {}
	if def.maxStack > 1 then
		data.stacks[itemId] = (data.stacks[itemId] or 0) + amount
		sendDelta(player, { op = "stack", id = itemId, count = data.stacks[itemId] })
	else
		for _ = 1, amount do
			local uuid = HttpService:GenerateGUID(false)
			data.items[uuid] = { id = itemId, level = 1, durability = 100, obtainedAt = os.time() }
			table.insert(created, uuid)
			sendDelta(player, { op = "unique", uuid = uuid, item = data.items[uuid] })
		end
	end
	return true, created
end

-- Removes a stack amount. Fails without changing anything if there is not enough.
function InventoryService.removeStack(player: Player, itemId: string, amount: number): boolean
	local data = inv(player)
	if not data or amount <= 0 or amount % 1 ~= 0 then
		return false
	end
	local current = data.stacks[itemId] or 0
	if current < amount then
		return false
	end
	local left = current - amount
	data.stacks[itemId] = if left > 0 then left else nil
	sendDelta(player, { op = "stack", id = itemId, count = left })
	return true
end

function InventoryService.removeUnique(player: Player, uuid: string): boolean
	local data = inv(player)
	if not data then
		return false
	end
	local item = data.items[uuid]
	if not item or item.locked then
		return false
	end
	data.items[uuid] = nil
	-- Clear hotbar references to it.
	for slot, ref in data.hotbar do
		if ref.kind == "unique" and ref.uuid == uuid then
			data.hotbar[slot] = nil
			sendDelta(player, { op = "hotbar", slot = slot, ref = nil })
		end
	end
	sendDelta(player, { op = "unique", uuid = uuid, item = nil })
	return true
end

-- Resolve a hotbar slot to something the player still owns.
function InventoryService.resolveSlot(player: Player, slot: number): SlotRef?
	local data = inv(player)
	if not data then
		return nil
	end
	local ref = data.hotbar[slot]
	if not ref then
		return nil
	end
	if ref.kind == "stack" then
		return if (data.stacks[ref.id] or 0) > 0 then ref else nil
	end
	return if data.items[ref.uuid] then ref else nil
end

function InventoryService.setHotbar(player: Player, slot: number, ref: SlotRef?): boolean
	local data = inv(player)
	if not data or slot < 1 or slot > HOTBAR_SLOTS or slot % 1 ~= 0 then
		return false
	end
	if ref then
		if ref.kind == "stack" and (data.stacks[ref.id] or 0) <= 0 then
			return false
		elseif ref.kind == "unique" and not data.items[ref.uuid] then
			return false
		end
	end
	data.hotbar[slot] = ref
	sendDelta(player, { op = "hotbar", slot = slot, ref = ref })
	return true
end

-- Full snapshot when the player joins or the client asks after a desync.
function InventoryService.snapshot(player: Player)
	local data = inv(player)
	if data then
		sendDelta(player, { op = "snapshot", data = data })
	end
end

InventoryService.HOTBAR_SLOTS = HOTBAR_SLOTS
return InventoryService
```

Why it is shaped like this:
- `canAdd` is a pure check, so the crafting and loot code can ask before committing.
- Each mutating function finishes without yielding, so two requests in the same frame cannot both pass a check and both write.
- Deltas are small tables; the full snapshot is sent once on join (see [[Remotes and Networking Patterns]] for snapshot + delta).

### Intent remote with validation and rate limit

```lua
--!strict
-- ServerScriptService/InventoryRemote.server.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local InventoryService = require(script.Parent.Services.InventoryService)
local EquipService = require(script.Parent.Services.EquipService)
local CraftingService = require(script.Parent.Services.CraftingService)

local actionRemote = ReplicatedStorage.Remotes.InventoryAction :: RemoteEvent

-- Token bucket: 10 actions/second burst, refills 6 per second.
local buckets: { [Player]: { tokens: number, last: number } } = {}
local function allow(player: Player): boolean
	local now = os.clock()
	local b = buckets[player]
	if not b then
		b = { tokens = 10, last = now }
		buckets[player] = b
	end
	b.tokens = math.min(10, b.tokens + (now - b.last) * 6)
	b.last = now
	if b.tokens < 1 then
		return false
	end
	b.tokens -= 1
	return true
end
Players.PlayerRemoving:Connect(function(p)
	buckets[p] = nil
end)

local function isSlot(v: unknown): boolean
	return typeof(v) == "number" and v % 1 == 0 and v >= 1 and v <= InventoryService.HOTBAR_SLOTS
end

actionRemote.OnServerEvent:Connect(function(player: Player, payload: unknown)
	if not allow(player) or typeof(payload) ~= "table" then
		return
	end
	local p = payload :: { [string]: unknown }
	local action = p.action
	if action == "equip" then
		if p.slot == nil then
			EquipService.unequip(player)
		elseif isSlot(p.slot) then
			EquipService.equipSlot(player, p.slot :: number)
		end
	elseif action == "assign" then
		-- Assign an owned stack id or uuid to a slot.
		if not isSlot(p.slot) then
			return
		end
		if typeof(p.id) == "string" and #(p.id :: string) <= 40 then
			InventoryService.setHotbar(player, p.slot :: number, { kind = "stack", id = p.id :: string })
		elseif typeof(p.uuid) == "string" and #(p.uuid :: string) <= 40 then
			InventoryService.setHotbar(player, p.slot :: number, { kind = "unique", uuid = p.uuid :: string })
		elseif p.id == nil and p.uuid == nil then
			InventoryService.setHotbar(player, p.slot :: number, nil)
		end
	elseif action == "use" then
		if isSlot(p.slot) then
			EquipService.useSlot(player, p.slot :: number)
		end
	elseif action == "craft" then
		if typeof(p.recipe) == "string" and typeof(p.times) == "number" then
			CraftingService.craft(player, p.recipe :: string, p.times :: number)
		end
	elseif action == "resync" then
		InventoryService.snapshot(player)
	end
end)
```

### EquipService: data → Tool

```lua
--!strict
-- ServerScriptService/Services/EquipService
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local ServerStorage = game:GetService("ServerStorage")

local ItemDefs = require(ReplicatedStorage.Shared.ItemDefs)
local InventoryService = require(script.Parent.InventoryService)
local Profiles = require(script.Parent.Profiles)

local templates = ServerStorage:WaitForChild("ItemModels") :: Folder
local EquipService = {}

local current: { [Player]: Tool } = {}
local lastUse: { [Player]: number } = {}

local function itemIdFor(player: Player, slot: number): string?
	local ref = InventoryService.resolveSlot(player, slot)
	if not ref then
		return nil
	end
	if ref.kind == "stack" then
		return ref.id
	end
	local profile = Profiles.get(player)
	local item = profile and profile.Data.inventory.items[ref.uuid]
	return item and item.id
end

function EquipService.unequip(player: Player)
	local tool = current[player]
	if tool then
		tool:Destroy()
		current[player] = nil
	end
	local profile = Profiles.get(player)
	if profile then
		profile.Data.inventory.equipped = nil
	end
end

function EquipService.equipSlot(player: Player, slot: number)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return
	end
	local itemId = itemIdFor(player, slot)
	local def = itemId and ItemDefs[itemId]
	if not def or not def.toolTemplate then
		return
	end
	local template = templates:FindFirstChild(def.toolTemplate)
	if not template or not template:IsA("Tool") then
		warn("Missing tool template", def.toolTemplate)
		return
	end
	EquipService.unequip(player)
	local tool = template:Clone()
	tool:SetAttribute("Slot", slot)
	tool:SetAttribute("ItemId", def.id)
	tool.CanBeDropped = false
	tool.Parent = player:FindFirstChildOfClass("Backpack")
	humanoid:EquipTool(tool)
	current[player] = tool
	local profile = Profiles.get(player)
	if profile then
		profile.Data.inventory.equipped = slot
	end
	-- If the client unequips locally (presses the same key), clean up on the server.
	tool.Unequipped:Connect(function()
		if current[player] == tool then
			EquipService.unequip(player)
		end
	end)
end

function EquipService.useSlot(player: Player, slot: number)
	local itemId = itemIdFor(player, slot)
	local def = itemId and ItemDefs[itemId]
	if not def or def.category ~= "Consumable" then
		return
	end
	local now = os.clock()
	if now - (lastUse[player] or 0) < (def.useCooldown or 1) then
		return
	end
	local humanoid = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return
	end
	if InventoryService.removeStack(player, def.id, 1) then
		lastUse[player] = now
		humanoid.Health = math.min(humanoid.MaxHealth, humanoid.Health + (def.heal or 0))
	end
end

game:GetService("Players").PlayerRemoving:Connect(function(p)
	current[p] = nil
	lastUse[p] = nil
end)

return EquipService
```

Re-equip on respawn: in `CharacterAdded`, wait for the `Humanoid`, then call `EquipService.equipSlot(player, data.equipped)` if a slot was equipped. Because the Tool is created from data, death never costs the player an item unless your design says so.

### CraftingService: atomic recipes

```lua
--!strict
-- ServerScriptService/Services/CraftingService
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local InventoryService = require(script.Parent.InventoryService)
local Profiles = require(script.Parent.Profiles)

type Recipe = {
	inputs: { [string]: number },  -- stack item -> amount
	output: string,
	outputAmount: number,
	station: string?,              -- tag of a bench part the player must be near
	seconds: number?,
}

local RECIPES: { [string]: Recipe } = table.freeze({
	Plank = { inputs = { Wood = 2 }, output = "Plank", outputAmount = 4 },
	Torch = { inputs = { Plank = 1, Wood = 1 }, output = "Torch", outputAmount = 1, station = "Workbench" },
})

local MAX_TIMES = 50
local CraftingService = {}

local function nearStation(player: Player, tag: string): boolean
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	if not root then
		return false
	end
	for _, bench in game:GetService("CollectionService"):GetTagged(tag) do
		if bench:IsA("BasePart") and (bench.Position - root.Position).Magnitude <= 12 then
			return true
		end
	end
	return false
end

function CraftingService.craft(player: Player, recipeId: string, times: number): boolean
	local recipe = RECIPES[recipeId]
	if not recipe or times % 1 ~= 0 or times < 1 or times > MAX_TIMES then
		return false
	end
	if recipe.station and not nearStation(player, recipe.station) then
		return false
	end
	local profile = Profiles.get(player)
	if not profile then
		return false
	end
	local stacks = profile.Data.inventory.stacks
	-- 1) Check every input first.
	for itemId, amount in recipe.inputs do
		if (stacks[itemId] or 0) < amount * times then
			return false
		end
	end
	-- 2) Check the output fits (assume inputs free their slots only if they hit 0: be conservative).
	if not InventoryService.canAdd(player, recipe.output, recipe.outputAmount * times) then
		return false
	end
	-- 3) Remove inputs, add output. No yields in between.
	for itemId, amount in recipe.inputs do
		local ok = InventoryService.removeStack(player, itemId, amount * times)
		assert(ok, "input vanished between check and remove") -- cannot happen without a yield
	end
	local added = InventoryService.add(player, recipe.output, recipe.outputAmount * times)
	assert(added, "output check passed but add failed")
	return true
end

return CraftingService
```

For timed crafting (a furnace that takes 30 s), remove inputs at start, store `{ recipe, finishAt = os.time() + seconds }` in the profile, and let the player collect after `finishAt`. Storing the finish time (not a running timer) survives server restarts and rejoins.

### World drops with pickup validation

```lua
--!strict
-- ServerScriptService/Services/DropService
local ServerStorage = game:GetService("ServerStorage")
local InventoryService = require(script.Parent.InventoryService)

local DropService = {}
local PICKUP_RANGE = 10
local DESPAWN_SECONDS = 120

type Drop = { itemId: string, amount: number, owner: Player?, ownerUntil: number, part: BasePart }
local drops: { [BasePart]: Drop } = {}

function DropService.spawn(itemId: string, amount: number, at: Vector3, owner: Player?)
	local template = ServerStorage.ItemModels:FindFirstChild(itemId .. "_Drop")
	local part = if template and template:IsA("BasePart") then template:Clone() else Instance.new("Part")
	part.Size = Vector3.new(1, 1, 1)
	part.Position = at + Vector3.new(0, 2, 0)
	part.CanCollide = true
	part.Parent = workspace
	part:SetNetworkOwner(nil) -- server owns physics; clients can't teleport it
	local drop: Drop = { itemId = itemId, amount = amount, owner = owner, ownerUntil = os.clock() + 15, part = part }
	drops[part] = drop

	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Pick up"
	prompt.MaxActivationDistance = PICKUP_RANGE
	prompt.Parent = part
	prompt.Triggered:Connect(function(player: Player)
		local d = drops[part]
		if not d then
			return
		end
		if d.owner and d.owner ~= player and os.clock() < d.ownerUntil then
			return -- loot protection window
		end
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root or (root.Position - part.Position).Magnitude > PICKUP_RANGE + 2 then
			return
		end
		if InventoryService.add(player, d.itemId, d.amount) then
			drops[part] = nil
			part:Destroy()
		end
	end)

	task.delay(DESPAWN_SECONDS, function()
		if drops[part] then
			drops[part] = nil
			part:Destroy()
		end
	end)
end

return DropService
```

`ProximityPrompt.Triggered` fires on the server with the player who triggered it, but the server should still check distance (exploiters can fire prompts from far away). The drop table entry is cleared **before** `Destroy`, and `add` happens before the clear, so two players triggering in the same frame cannot both receive the item: the second finds `drops[part] == nil`.

### Client: custom hotbar with number keys and touch

```lua
--!strict
-- StarterPlayerScripts/InventoryClient.client.lua
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")

local ItemDefs = require(ReplicatedStorage.Shared.ItemDefs)
local deltaRemote = ReplicatedStorage.Remotes.Inventory :: RemoteEvent
local actionRemote = ReplicatedStorage.Remotes.InventoryAction :: RemoteEvent

local player = Players.LocalPlayer

-- Hide the default backpack. SetCore-style calls can fail very early; retry.
task.spawn(function()
	for _ = 1, 10 do
		local ok = pcall(function()
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
		end)
		if ok then
			return
		end
		task.wait(0.5)
	end
end)

local mirror = { stacks = {} :: { [string]: number }, items = {} :: { [string]: any }, hotbar = {} :: { [number]: any } }
local equippedSlot: number? = nil

local gui = player:WaitForChild("PlayerGui"):WaitForChild("HotbarGui") :: ScreenGui
local bar = gui:WaitForChild("Bar") :: Frame
local slotTemplate = bar:WaitForChild("SlotTemplate") :: ImageButton
slotTemplate.Visible = false

local buttons: { [number]: ImageButton } = {}
for i = 1, 9 do
	local b = slotTemplate:Clone()
	b.Name = "Slot" .. i
	b.LayoutOrder = i
	b.Visible = true
	b.Parent = bar
	buttons[i] = b
	b.Activated:Connect(function()
		local nextSlot = if equippedSlot == i then nil else i
		actionRemote:FireServer({ action = "equip", slot = nextSlot })
	end)
end

local function refresh()
	for i, b in buttons do
		local ref = mirror.hotbar[i]
		local itemId: string? = nil
		local count: number? = nil
		if ref and ref.kind == "stack" then
			itemId = ref.id
			count = mirror.stacks[ref.id]
		elseif ref and ref.kind == "unique" then
			local item = mirror.items[ref.uuid]
			itemId = item and item.id
		end
		local def = itemId and ItemDefs[itemId]
		local icon = b:FindFirstChild("Icon") :: ImageLabel
		local countLabel = b:FindFirstChild("Count") :: TextLabel
		icon.Image = if def then def.icon else ""
		countLabel.Text = if count and count > 1 then tostring(count) else ""
		b:SetAttribute("Equipped", equippedSlot == i)
	end
end

deltaRemote.OnClientEvent:Connect(function(delta: any)
	if delta.op == "snapshot" then
		mirror.stacks = delta.data.stacks
		mirror.items = delta.data.items
		mirror.hotbar = delta.data.hotbar
		equippedSlot = delta.data.equipped
	elseif delta.op == "stack" then
		mirror.stacks[delta.id] = if delta.count > 0 then delta.count else nil
	elseif delta.op == "unique" then
		mirror.items[delta.uuid] = delta.item
	elseif delta.op == "hotbar" then
		mirror.hotbar[delta.slot] = delta.ref
	end
	refresh()
end)

-- Number keys 1-9. Swap for Input Action System bindings in new projects.
local keyToSlot: { [Enum.KeyCode]: number } = {
	[Enum.KeyCode.One] = 1, [Enum.KeyCode.Two] = 2, [Enum.KeyCode.Three] = 3,
	[Enum.KeyCode.Four] = 4, [Enum.KeyCode.Five] = 5, [Enum.KeyCode.Six] = 6,
	[Enum.KeyCode.Seven] = 7, [Enum.KeyCode.Eight] = 8, [Enum.KeyCode.Nine] = 9,
}
UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	local slot = keyToSlot[input.KeyCode]
	if slot then
		local nextSlot = if equippedSlot == slot then nil else slot
		actionRemote:FireServer({ action = "equip", slot = nextSlot })
	end
end)

actionRemote:FireServer({ action = "resync" })
```

The client mirror is display-only; if a delta is missed (it won't be with a reliable `RemoteEvent`, but code changes can desync it), the `resync` action rebuilds it. For gamepad shoulder buttons and touch, bind the same "equip next/previous" actions through the Input Action System ([[Cross-Device Input with the Input Action System in Roblox]]).

`equippedSlot` above only changes on snapshot. Add an `op = "equipped"` delta from `EquipService` when you want the highlight to follow server-confirmed equips (recommended), rather than predicting it on the client.

## Inventory UX rules that keep players

| Rule | Number or detail |
|---|---|
| Hotbar size | 5–9 slots on PC; 3–5 visible on phones with a "more" button |
| Touch target | 44×44 pt minimum ([[Accessibility Checklist]]) |
| Feedback on pickup | Icon flies to the bag + count tick-up within 150 ms ([[Game Feel and Juice]]) |
| Full inventory | Say so *before* the player tries (bag icon turns red at 90%), and offer "drop / sell / upgrade bag" |
| Sorting | Default by category, then rarity, then newest; remember the player's choice |
| Rarity | Colour + text label + border shape, not colour alone ([[Game Input and Readability]]) |
| Destructive actions | Delete/sell of rare items asks for confirmation; bulk sell excludes locked/favourited items |
| Lost items | Keep a 7–30 day server-side log of removals (item, reason, time) so support can restore |

See [[Game Menus Inventory Shop and Onboarding]] for full screen anatomy and [[Game Menus Shops and Inventory References]] for visual references.

## What great looks like

| Area | Quality bar |
|---|---|
| Authority | Client sends only slot numbers, recipe IDs and counts; every lookup of what the player owns happens on the server |
| Integrity | No yield between check and write in `add`/`remove`/`craft`; a duplicate-UUID scan over test profiles finds zero hits |
| Persistence | Inventory lives in the session-locked profile; equipped Tools are rebuilt from data on respawn; nothing reads `Backpack` to decide ownership |
| Replication | One snapshot on join, then deltas under ~200 bytes each; a `resync` path exists |
| Limits | Capacity, max stack, max craft batch and rate limit are all enforced on the server and shown in the UI |
| UX | Hotbar works with keys, gamepad and touch; full-bag warning; icons and counts update within one frame of the delta |
| Ops | Removal log for support; analytics on item sources/sinks ([[Analytics, Live Ops and Events]]) |

## Worked example: consumables and a tool hotbar for the simulator

The shared simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] has one collecting tool and coins. This adds a 5-slot hotbar with boosts.

1. **Definitions.** Add `Vacuum_T1`…`Vacuum_T5` (`category = "Tool"`, `maxStack = 1`, `toolTemplate` per tier) and two consumables: `CoinPotion` (2× coins for 5 minutes) and `SpeedPotion` (+20% walk speed for 3 minutes), `maxStack = 20`.
2. **Data.** Migration v1 → v2 adds `inventory = { version = 2, capacity = 20, stacks = {}, items = {}, hotbar = {}, equipped = nil }` and grants the player's current vacuum tier as a unique item in slot 1.
3. **Boost effects.** `useSlot` for potions writes `profile.Data.boosts.coin2xUntil = math.max(now, existing) + 300`. The collect handler multiplies by 2 while `os.time() < coin2xUntil`. Storing an end time means boosts survive rejoining and stack by extending.
4. **Rebirth.** Rebirth clears `stacks.CoinPotion`? Decide explicitly: here potions **survive** rebirth (they were often bought), tools reset to tier 1. The rebirth function calls `InventoryService.removeUnique` for each vacuum and `add("Vacuum_T1", 1)` in one synchronous block.
5. **Paid potions.** If potions are sold for Robux, grant them inside `ProcessReceipt` via `InventoryService.add` and return `PurchaseGranted` only after `add` succeeds and the profile is saved ([[Monetisation]]). If the bag is full, grant anyway into an overflow "mailbox" stack: never refuse a paid grant because of capacity.
6. **UI.** Slot 1 shows the vacuum; slots 2–5 auto-fill with potions when picked up; a timer ring shows the remaining boost time from the server's `coin2xUntil` (sent as an attribute on the player).

Test: rejoin mid-boost (timer continues), die with the vacuum equipped (re-equipped on respawn), spam-click a potion with 1 left (only one consumed), and fire `InventoryAction` with `{ action = "assign", slot = 99 }` from the command bar (rejected).

## Second worked example: a Discord bot RPG inventory (TypeScript + SQLite)

The same rules apply outside Roblox: definitions in code, instances in storage, one writer, transactions instead of "no yields". A discord.js bot with `/craft` and `/use` commands:

Not run — check before use. Assumes `better-sqlite3` and discord.js v14 ([[Template - Discord Bot]]).

```ts
// inventory.ts
import Database from "better-sqlite3";

export const ITEM_DEFS = {
  wood: { name: "Wood", maxStack: 999 },
  plank: { name: "Plank", maxStack: 999 },
  torch: { name: "Torch", maxStack: 10 },
} as const;
export type ItemId = keyof typeof ITEM_DEFS;

const RECIPES: Record<string, { inputs: Partial<Record<ItemId, number>>; output: ItemId; amount: number }> = {
  plank: { inputs: { wood: 2 }, output: "plank", amount: 4 },
  torch: { inputs: { plank: 1, wood: 1 }, output: "torch", amount: 1 },
};

const db = new Database("inventory.db");
db.pragma("journal_mode = WAL");
db.exec(`CREATE TABLE IF NOT EXISTS stacks (
  user_id TEXT NOT NULL, item_id TEXT NOT NULL, count INTEGER NOT NULL CHECK (count >= 0),
  PRIMARY KEY (user_id, item_id))`);

const getCount = db.prepare("SELECT count FROM stacks WHERE user_id = ? AND item_id = ?");
const upsert = db.prepare(`INSERT INTO stacks (user_id, item_id, count) VALUES (?, ?, ?)
  ON CONFLICT(user_id, item_id) DO UPDATE SET count = stacks.count + excluded.count`);

function count(userId: string, itemId: ItemId): number {
  const row = getCount.get(userId, itemId) as { count: number } | undefined;
  return row?.count ?? 0;
}

// Synchronous transaction: the SQLite equivalent of "no yields between check and write".
export const craft = db.transaction((userId: string, recipeId: string, times: number): string => {
  const recipe = RECIPES[recipeId];
  if (!recipe || !Number.isInteger(times) || times < 1 || times > 50) return "Unknown recipe or bad amount.";
  for (const [id, amt] of Object.entries(recipe.inputs) as [ItemId, number][]) {
    if (count(userId, id) < amt * times) return `Not enough ${ITEM_DEFS[id].name}.`;
  }
  const outTotal = count(userId, recipe.output) + recipe.amount * times;
  if (outTotal > ITEM_DEFS[recipe.output].maxStack) return "That would overflow your stack.";
  for (const [id, amt] of Object.entries(recipe.inputs) as [ItemId, number][]) {
    upsert.run(userId, id, -amt * times);
  }
  upsert.run(userId, recipe.output, recipe.amount * times);
  return `Crafted ${recipe.amount * times} × ${ITEM_DEFS[recipe.output].name}.`;
});
```

In the command handler: `await interaction.reply({ content: craft(interaction.user.id, recipe, times), ephemeral: true })`. Validate `recipe` with a slash-command choice list (the Discord equivalent of an enum validator) and rate-limit per user. The `CHECK (count >= 0)` constraint is the database's last line of defence, like the `assert`s in the Luau version.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Saving the contents of `player.Backpack` | Backpack is client-modifiable and rebuilt on respawn | Save profile data; build Tools from it |
| `RemoteEvent:FireServer("give", "Sword")` style remotes | Anyone can give themselves anything | Client sends intent (slot, recipe); server decides grants |
| Putting Tools in `StarterPack` for paid items | Everyone gets them; ownership is never checked | Clone from `ServerStorage` on the server after checking ownership |
| Crafting with `task.wait` between "has items" and "remove items" | Two requests pass the check, one set of inputs pays twice | One synchronous block; timed crafts store `finishAt` |
| Trusting `Tool.Activated` on the client for damage | Exploiters fire it at any rate | Use the server `Activated` or your own validated remote, rate-limited ([[Combat, Hitboxes and Server Authority]]) |
| Giving every stackable item a UUID | Huge profiles, slow saves, sorting pain | Counts for stackables, UUIDs only for items with unique state |
| Refusing a Robux grant because the bag is full | Player paid and got nothing | Overflow mailbox; never fail `ProcessReceipt` for capacity |
| Using `wait()`/`spawn()` and `game.Players.LocalPlayer` on the server | Deprecated; LocalPlayer is nil on the server | `task.*`; the player argument from the event |
| Forgetting `CanBeDropped = false` | Backspace drops the item; data still says owned → visual dupe | Set it on every template |

## FAQ

**Q: Should I use the default Backpack at all?**
For a jam game or obby with two tools, yes, it is free. Once you need counts, more than ~10 items, gamepad-friendly selection or a branded look, hide it and build a hotbar. You still use `Tool` objects for the equipped item if you like.

**Q: Where do I keep Tool templates?**
`ServerStorage/ItemModels`. Clients cannot see `ServerStorage`, so exploiters cannot clone a template they don't own. Client-side visuals (icons, viewmodels) go in `ReplicatedStorage`.

**Q: How do I stop players equipping a Tool by dragging it in the default backpack?**
Hide the default backpack and keep only the equipped Tool in the character. If you keep the default backpack, check `tool.Equipped` on the server against data (is this item in the player's inventory and allowed now?) and unequip if not.

**Q: How big can an inventory be?**
Technically, thousands of entries; practically, design for a few hundred and cap it. A 500-item profile with short field names is a few tens of KB. Long string keys and nested tables are what bloat profiles.

**Q: Should items have durability?**
Only if repairing or replacing is fun in your loop (survival, crafting). Durability in simulators reads as a tax. If you add it, store it on the UUID item and lower it on the server per validated use.

**Q: How do I do cross-server item IDs, e.g. for a global market?**
UUIDs generated by `HttpService:GenerateGUID(false)` are unique enough. A global market needs an external or MemoryStore-backed ledger; read [[Trading System Walkthrough]] and [[MemoryStore and MessagingService]] first and consider whether same-server trading is enough.

**Q: Can I let players drop items for friends?**
Yes, but every drop path is a dupe and scam path. Remove from data before spawning the world drop, give the dropper a short ownership window, and log both ends. Many games allow only gifting through trade UI instead.

## Pitfalls
- **Equip on the client, check never.** If equipping only happens on the client, damage handlers can't know what the player holds. Equip on the server, or validate the Tool's `ItemId` attribute against data on every use.
- **Hotbar pointing at deleted items.** Always resolve slots through `resolveSlot`; clear references when items are removed or traded.
- **Respawn loses the equipped tool.** Re-equip from `equipped` in `CharacterAdded`.
- **`SetCoreGuiEnabled` errors during startup.** Retry with `pcall` as above; call it from a client script.
- **Item definitions changed under live data.** Renaming `Sword_Iron` orphans saved items. Keep IDs forever; change `name` instead, or migrate.
- **Loot pickup races.** Clear the drop record before or in the same synchronous block as granting.
- **Paid items in random loot.** If a paid item can drop from a paid random source, odds must be shown ([[Monetisation Policy, Safety and Age Rules]]).

## Unverified / changes fast
- `Tool` property behaviour (`ManualActivationOnly`, `CanBeDropped`, `RequiresHandle`) is long-standing; it was not re-read against the class page on 2026-12-01. Check the `Tool` reference before relying on edge cases.
- The default backpack's exact slot count and touch layout change with Roblox CoreGui updates — **unverified** for late 2026.
- DataStore value size limit (4 MB per key) is from [[DataStores, Session Locking and ProfileStore]]; check the current limits page.
- Suggested numbers (capacity, rate limits, pickup ranges, loot protection 15 s) are design defaults, not Roblox rules.

## Real-world references
- Survival and crafting loops: [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] (bag limits and item pressure as a design tool).
- Tycoon and tower defense item flows: [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]].
- Battlegrounds and horror item use: [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]].
- Library options for state and signals: [[Frameworks and Libraries]] and [[Reference Repos - Roblox and Luau]].
- Duplication incident patterns: [[Postmortems - Outages, Data Loss and Bad Deploys]].

## Sources
- Roblox Creator Docs, `Tool` class: https://create.roblox.com/docs/reference/engine/classes/Tool (API from knowledge; not re-fetched 2026-12-01)
- Roblox Creator Docs, `StarterGui:SetCoreGuiEnabled` and `CoreGuiType`: https://create.roblox.com/docs/reference/engine/classes/StarterGui (not re-fetched)
- Roblox Creator Docs, `ProximityPrompt`: https://create.roblox.com/docs/reference/engine/classes/ProximityPrompt (not re-fetched)
- Roblox Creator Docs, `UserInputService.PreferredInput` (checked 2026-12-01: values Touch, Gamepad, KeyboardAndMouse): https://create.roblox.com/docs/reference/engine/classes/UserInputService
- better-sqlite3 transactions: https://github.com/WiseLibs/better-sqlite3 (from knowledge)

## Related
- [[Interaction Systems - ProximityPrompts, Doors, Keys and Pickups in Roblox]]
- [[DataStores, Session Locking and ProfileStore]] · [[Remotes and Networking Patterns]] · [[Client-Server Architecture and Remote Security]]
- [[Trading System Walkthrough]] · [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
- [[Combat, Hitboxes and Server Authority]] · [[Cross-Device Input with the Input Action System in Roblox]] · [[Building and Placement Systems in Roblox]]
- [[UI Development]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game Feel and Juice]]
- [[Inventory, Items and Crafting Systems in Godot and Unity]] (the same design in standalone engines)
- [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]] · [[Roblox Development MOC]]
