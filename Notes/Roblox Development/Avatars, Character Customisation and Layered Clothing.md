---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, avatar, character, layered-clothing, humanoid]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to change, load, save and validate player avatars on Roblox: HumanoidDescription on the server, R6 vs R15 vs custom rigs, layered clothing (WrapLayer/WrapTarget), body scales, AvatarEditorService prompts, and a strict-Luau outfit system that saves outfits in a session-locked profile."
use-when: ["adding an in-game outfit editor, uniforms or team skins", "saving and loading player outfits", "replacing the player's character with a custom rig or morph", "fixing layered clothing that clips or does not show", "prompting players to save an outfit or favourite an item"]
stack: [roblox, luau]
level: intermediate
---

# Avatars, Character Customisation and Layered Clothing

> [!summary] TL;DR
> - **Change avatars with `HumanoidDescription` on the server**: build or copy a description, edit it, then call `Humanoid:ApplyDescription(desc)` (or `ApplyDescriptionReset`). Client-side changes do not replicate.
> - Store outfits as **plain data** (asset ID lists, colours as hex, scales as numbers), never as Instances. Rebuild the description on load and **clamp every field** the client sent.
> - Layered clothing needs an **R15** character with `WrapTarget`s on the body parts; the accessory has a `WrapLayer`. R6 cannot show it.
> - Custom rigs: put a model named `StarterCharacter` in `StarterPlayer`, or swap `player.Character` on the server. Keep a `Humanoid`, `HumanoidRootPart` and `Animator` unless you fully own movement.
> - `AvatarEditorService` lets players **save outfits and favourite items to their real Roblox account** through system prompts. Nothing is charged; always check the result enum.

## Use this note when
- You want uniforms, team colours, morphs, class skins, or a full avatar editor inside your game.
- You need outfits to persist between sessions.
- Layered jackets or shirts look broken, or a custom rig won't animate.
- Read instead: [[UGC Item Creation and Selling]] to make and sell avatar items; [[3D Modelling & Blender for Roblox]] for modelling and rigging; [[DataStores, Session Locking and ProfileStore]] for the save layer used below.

## How a Roblox character is put together

| Piece | What it is | Notes |
|---|---|---|
| `Model` (the character) | `player.Character` | Created by the engine on spawn unless `Players.CharacterAutoLoads = false` |
| `Humanoid` | Health, movement, state machine, appearance applier | `RigType` is `R6` or `R15` |
| `HumanoidRootPart` | Invisible root part the physics and movement drive | Network owned by the player's client |
| Body parts | R6: 6 parts. R15: 15 `MeshPart`s (`UpperTorso`, `LeftUpperArm`…) | R15 joints are `Motor6D`s |
| `Animator` | Under `Humanoid`; plays `AnimationTrack`s | Animations played by the owner replicate |
| `Accessory` | Hat, hair, layered clothing | Has a `Handle` and attachments; layered ones carry a `WrapLayer` |
| `Shirt`, `Pants`, `ShirtGraphic` | Classic 2D clothing | Still supported; drawn on the R6/R15 body texture |
| `BodyColors` | Per-part colours | Superseded by colour fields on `HumanoidDescription` but still created |
| Dynamic head | `MeshPart` head with a `FaceControls` instance | FACS-based animated faces; camera-driven face tracking if enabled |

### R6 vs R15 vs Rthro
- **R6** — 6 parts, blocky, simple animations. Choose it for retro obbies and some fighting games because hitboxes are predictable. No layered clothing, no body scales, no dynamic heads.
- **R15** — 15 parts with scaling, layered clothing, dynamic heads and modern animation packs. Default for new places and required for most current avatar features.
- **Rthro** — not a separate rig. It is R15 with realistic proportions (`BodyTypeScale`, `ProportionScale` near 1). Rthro bodies are much taller, so doors, seats and camera offsets designed for classic proportions can break.

Set the allowed rig in **Game Settings → Avatar** (Avatar type: R6, R15, or "Player Choice"), and you can override body scales, animations, collision ("Inner box" vs "Outer box") and allowed body parts there. For per-player control in code, use `HumanoidDescription` instead.

## HumanoidDescription in depth

`HumanoidDescription` is a data object that lists everything that makes up an appearance. The engine reads it and builds the character.

| Category | Properties |
|---|---|
| Body parts | `Head`, `Torso`, `LeftArm`, `RightArm`, `LeftLeg`, `RightLeg` (asset IDs; 0 = default) |
| Colours | `HeadColor`, `TorsoColor`, `LeftArmColor`, `RightArmColor`, `LeftLegColor`, `RightLegColor` (`Color3`) |
| Scales | `HeightScale`, `WidthScale`, `DepthScale`, `HeadScale`, `BodyTypeScale`, `ProportionScale` |
| Classic clothing | `Shirt`, `Pants`, `GraphicTShirt`, `Face` |
| Rigid accessories (string lists) | `HatAccessory`, `HairAccessory`, `FaceAccessory`, `NeckAccessory`, `ShouldersAccessory`, `FrontAccessory`, `BackAccessory`, `WaistAccessory` — comma-separated asset IDs |
| All accessories as a table | `GetAccessories(includeRigid: boolean)` / `SetAccessories(list, includeRigid)` — each entry has `AssetId`, `AccessoryType`, `IsLayered`, `Order`, `Puffiness` |
| Animations | `IdleAnimation`, `WalkAnimation`, `RunAnimation`, `JumpAnimation`, `FallAnimation`, `ClimbAnimation`, `SwimAnimation`, `MoodAnimation` |
| Emotes | `GetEmotes`/`SetEmotes`, `GetEquippedEmotes`/`SetEquippedEmotes` |

Key functions:

| Call | Where | Use |
|---|---|---|
| `Players:GetHumanoidDescriptionFromUserId(userId)` | Server | The player's real avatar as a description (yields; wrap in `pcall`) |
| `Players:GetHumanoidDescriptionFromOutfitId(outfitId)` | Server | Load a saved Roblox outfit |
| `Humanoid:GetAppliedDescription()` | Server | What is applied right now (a copy) |
| `Humanoid:ApplyDescription(desc, assetTypeVerification?)` | **Server only** | Diff-applies: only changed parts reload |
| `Humanoid:ApplyDescriptionReset(desc)` | Server | Clears manual changes first, then applies (use after you added things by hand) |
| `Players:CreateHumanoidModelFromDescription(desc, rigType)` | Server | Build an NPC or a shop mannequin |
| `Player:LoadCharacterWithHumanoidDescription(desc)` | Server | Respawn straight into a look |

Rules that bite:
- `ApplyDescription` **yields** and can fail (asset load errors, character removed mid-call). Call it in `pcall` and make sure the character is still parented.
- It works only when the `Humanoid` is in the `Workspace` and has a parent model; calling it before the character is parented fails.
- Only one apply should run per character at a time. Queue or drop extra requests, or players can spam the remote and lag the server.
- Avatar items in descriptions must be real catalog/creator-store assets of the right type. Roblox blocks wrong types by default (`assetTypeVerification` = `Default`).

## Layered clothing

Layered clothing is 3D clothing that wraps around any R15 body shape and stacks in order (shirt under jacket).

- The **body** has a `WrapTarget` on each `MeshPart` (the cage the clothes fit to).
- The **accessory** has a `WrapLayer` inside its `Handle`, with `Order` (higher draws outside), `Puffiness`, `ShrinkFactor` and cage data.
- `HumanoidDescription:SetAccessories` with `IsLayered = true` and an `Order` per item controls stacking. Same order values give undefined stacking.
- Classic `Shirt`/`Pants` are drawn on the body texture, under all layered items.

Common faults:

| Symptom | Cause | Fix |
|---|---|---|
| Jacket invisible | Rig is R6, or a custom body part lacks `WrapTarget` | Use R15; add cages to custom bodies (Avatar Setup tool) |
| Clipping through sleeves | Two items with the same or wrong `Order` | Set explicit orders (inner shirt 1, jacket 5) |
| Clothes "float" on a morph | Morph replaced body parts but kept old cages | Rebuild via `HumanoidDescription`, not by swapping parts by hand |
| Server lag on mass outfit change | Every layered item re-wraps on each client | Throttle applies; avoid swapping 30 players' layered outfits on the same frame |

## Custom rigs and morphs

| Approach | When | How |
|---|---|---|
| `StarterCharacter` | Every player uses the same custom body | Put a rigged model named `StarterCharacter` in `StarterPlayer`. It must have `Humanoid`, `HumanoidRootPart` and joints |
| Morph via description | Same body plan, different look (class skins) | Edit a description's body parts/accessories and apply |
| Swap the character model | Totally different creature | Clone a rig on the server, set `rig.Name = player.Name`, pivot it to the old position, set `player.Character = rig`, parent to `Workspace` |
| No Humanoid (custom controller) | Vehicles-as-players, top-down units | You own movement, replication and animation yourself; heavier work |

The **Avatar Auto Setup** tool in Studio (Avatar tab) takes a single mesh and produces a rigged, caged R15 body with face controls. It speeds up custom bodies but its output still needs checking for weight painting and cage fit (**unverified** exactly what it can rig on non-humanoid meshes in 2026).

Tips: keep a rig's `HumanoidRootPart` the standard size (2, 2, 1) so `Humanoid` movement and `HipHeight` stay sane; set `HipHeight` manually on custom rigs; set `Humanoid.RequiresNeck = false` if your creature has no neck joint or it will die on spawn.

## AvatarEditorService (real account changes)

`AvatarEditorService` lets an experience act like a catalog: players can save outfits, buy, favourite and equip items on their **real** avatar. Each call shows a Roblox system prompt the player must accept.

| Call | What it does |
|---|---|
| `PromptAllowInventoryReadAccess()` then `GetInventory(assetTypes)` | Ask permission, then page through what the player owns |
| `PromptSaveAvatar(desc, rigType)` | Ask to make this the player's real avatar |
| `PromptCreateOutfit(desc, rigType)` | Ask to save as a new outfit in their account |
| `PromptSetFavorite(itemId, itemType, shouldFavorite)` | Favourite/unfavourite an item |
| `SearchCatalog(params)`, `GetItemDetails(id, itemType)`, `GetBatchItemDetails` | Read the catalog |
| `CheckApplyDefaultClothing(desc)` | Returns a description with default clothing added if the body would be too bare |
| Signals `PromptSaveAvatarCompleted`, `PromptCreateOutfitCompleted`, etc. | Return an `Enum.AvatarPromptResult` (`Success`, `PermissionDenied`, `Failed`) |

These prompts are **client-side** (call from a `LocalScript`). Purchases go through `MarketplaceService:PromptPurchase` / `PromptBulkPurchase`; you earn an affiliate share on avatar items sold in your experience ([[UGC Item Creation and Selling]]).

## Decision guide

| If you want… | Do this |
|---|---|
| Team uniforms over the player's own avatar | Copy `GetAppliedDescription()`, replace `Shirt`/`Pants` and layered tops, apply on spawn |
| Fully controlled class skins (fair silhouettes for PvP) | Build descriptions from a server-side catalog of your own asset IDs; ignore the player's avatar |
| Players to keep their look but you need fair hitboxes | Keep their avatar; use fixed-size invisible hitboxes ([[Combat, Hitboxes and Server Authority]]) |
| A dress-up / fashion game | R15 only, layered clothing, outfit slots saved in profile, `AvatarEditorService` for "save to my avatar" |
| A creature game | `StarterCharacter` or server-side swap; custom animations; `RequiresNeck = false` |
| Players to try on catalog items | Try-on is fine; validate asset types with `GetItemDetails` on the server before applying |

## Code

Not run — check before use.

```lua
--!strict
-- ServerScriptService/OutfitService.server.luau
-- Server-authoritative outfit editor: validated, rate-limited, saved in a session-locked profile.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

export type SavedOutfit = {
	accessories: { number },      -- asset IDs (rigid or layered)
	shirt: number,
	pants: number,
	skin: string,                 -- hex like "FFCC99"
	height: number,
	width: number,
}

-- Your profile layer (ProfileStore or a tested session lock). Only the parts used here.
type ProfileLike = { Data: { outfits: { [number]: SavedOutfit } } }
local ProfileManager = require(script.Parent:WaitForChild("ProfileManager")) :: {
	get: (player: Player) -> ProfileLike?,
}

local MAX_SLOTS = 5
local MAX_ACCESSORIES = 10
local COOLDOWN = 2.0 -- seconds between applies per player

-- Whitelist: only items you sell or give in-game. Key = asset ID, value = accessory type.
local ALLOWED_ACCESSORIES: { [number]: Enum.AccessoryType } = {
	[0000000001] = Enum.AccessoryType.Hat,       -- replace with real IDs
	[0000000002] = Enum.AccessoryType.Jacket,
}
local ALLOWED_CLOTHING: { [number]: true } = { [0] = true }
local LAYERED: { [Enum.AccessoryType]: true } = {
	[Enum.AccessoryType.Jacket] = true, [Enum.AccessoryType.Sweater] = true,
	[Enum.AccessoryType.TShirt] = true, [Enum.AccessoryType.Shirt] = true,
	[Enum.AccessoryType.Pants] = true, [Enum.AccessoryType.Shorts] = true,
	[Enum.AccessoryType.DressSkirt] = true, [Enum.AccessoryType.LeftShoe] = true,
	[Enum.AccessoryType.RightShoe] = true,
}

local remotes = Instance.new("Folder")
remotes.Name = "OutfitRemotes"
remotes.Parent = ReplicatedStorage
local saveOutfit = Instance.new("RemoteFunction")
saveOutfit.Name = "SaveOutfit"
saveOutfit.Parent = remotes
local wearOutfit = Instance.new("RemoteEvent")
wearOutfit.Name = "WearOutfit"
wearOutfit.Parent = remotes

local lastApply: { [Player]: number } = {}
local applying: { [Player]: boolean } = {}

local function validNumber(v: unknown, lo: number, hi: number): number?
	if typeof(v) ~= "number" or v ~= v then return nil end
	return math.clamp(v, lo, hi)
end

local function validHex(v: unknown): string?
	if typeof(v) ~= "string" or #v ~= 6 or not v:match("^%x+$") then return nil end
	return v
end

-- Turn untrusted client data into a SavedOutfit, or nil.
local function sanitise(raw: unknown): SavedOutfit?
	if typeof(raw) ~= "table" then return nil end
	local t = raw :: { [string]: unknown }
	local accRaw = t.accessories
	if typeof(accRaw) ~= "table" then return nil end
	local accessories: { number } = {}
	for _, id in accRaw :: { unknown } do
		if typeof(id) == "number" and ALLOWED_ACCESSORIES[id] and #accessories < MAX_ACCESSORIES then
			table.insert(accessories, id)
		end
	end
	local shirt = typeof(t.shirt) == "number" and ALLOWED_CLOTHING[t.shirt :: number] and t.shirt :: number or 0
	local pants = typeof(t.pants) == "number" and ALLOWED_CLOTHING[t.pants :: number] and t.pants :: number or 0
	local skin = validHex(t.skin) or "FFCC99"
	local height = validNumber(t.height, 0.9, 1.05) or 1
	local width = validNumber(t.width, 0.7, 1.0) or 1
	return { accessories = accessories, shirt = shirt, pants = pants, skin = skin, height = height, width = width }
end

local function buildDescription(outfit: SavedOutfit): HumanoidDescription
	local desc = Instance.new("HumanoidDescription")
	local list = {}
	for i, id in outfit.accessories do
		local accType = ALLOWED_ACCESSORIES[id]
		table.insert(list, {
			AssetId = id,
			AccessoryType = accType,
			IsLayered = LAYERED[accType] == true,
			Order = if LAYERED[accType] then i else nil,
		})
	end
	desc:SetAccessories(list, true)
	desc.Shirt = outfit.shirt
	desc.Pants = outfit.pants
	local colour = Color3.fromHex(outfit.skin)
	desc.HeadColor, desc.TorsoColor = colour, colour
	desc.LeftArmColor, desc.RightArmColor = colour, colour
	desc.LeftLegColor, desc.RightLegColor = colour, colour
	desc.HeightScale = outfit.height
	desc.WidthScale = outfit.width
	return desc
end

local function applyOutfit(player: Player, outfit: SavedOutfit)
	if applying[player] then return end
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 or humanoid.RigType ~= Enum.HumanoidRigType.R15 then return end
	applying[player] = true
	local ok, err = pcall(function()
		humanoid:ApplyDescriptionReset(buildDescription(outfit))
	end)
	applying[player] = nil
	if not ok then warn(`[Outfit] apply failed for {player.UserId}: {err}`) end
end

saveOutfit.OnServerInvoke = function(player: Player, slot: unknown, raw: unknown): boolean
	if typeof(slot) ~= "number" or slot % 1 ~= 0 or slot < 1 or slot > MAX_SLOTS then return false end
	local outfit = sanitise(raw)
	local profile = ProfileManager.get(player)
	if not outfit or not profile then return false end
	profile.Data.outfits[slot] = outfit -- profile autosaves; no DataStore call from a remote
	return true
end

wearOutfit.OnServerEvent:Connect(function(player: Player, slot: unknown)
	local now = os.clock()
	if now - (lastApply[player] or 0) < COOLDOWN then return end
	lastApply[player] = now
	if typeof(slot) ~= "number" then return end
	local profile = ProfileManager.get(player)
	local outfit = profile and profile.Data.outfits[slot]
	if outfit then
		task.spawn(applyOutfit, player, outfit)
	end
end)

-- Re-apply the equipped outfit (slot 1 here) on every spawn.
Players.PlayerAdded:Connect(function(player)
	player.CharacterAdded:Connect(function(character)
		local humanoid = character:WaitForChild("Humanoid", 10)
		if not humanoid then return end
		task.wait() -- let the default appearance finish
		local profile = ProfileManager.get(player)
		local outfit = profile and profile.Data.outfits[1]
		if outfit then applyOutfit(player, outfit) end
	end)
end)

Players.PlayerRemoving:Connect(function(player)
	lastApply[player] = nil
	applying[player] = nil
end)
```

Client sketch for "save to my Roblox avatar" (system prompt; nothing charged):

Not run — check before use.

```lua
--!strict
local AvatarEditorService = game:GetService("AvatarEditorService")
local Players = game:GetService("Players")

local function promptSaveCurrent()
	local character = Players.LocalPlayer.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not humanoid then return end
	local desc = humanoid:GetAppliedDescription()
	AvatarEditorService:PromptCreateOutfit(desc, humanoid.RigType)
	local result = AvatarEditorService.PromptCreateOutfitCompleted:Wait()
	if result == Enum.AvatarPromptResult.Success then
		print("Outfit saved to account")
	end
end

return promptSaveCurrent
```

## Checklist
- [ ] Every appearance change happens on the server with `ApplyDescription`/`ApplyDescriptionReset` in `pcall`.
- [ ] Outfits saved as plain numbers/strings in a session-locked profile; schema has a version.
- [ ] Every client field is type-checked, clamped and whitelisted (asset IDs, scales, colours, slot index).
- [ ] One apply in flight per player plus a cooldown.
- [ ] R15 enforced where layered clothing or scales are used; R6 games skip layered items.
- [ ] Custom rigs keep `Humanoid`, `HumanoidRootPart`, `Animator`; `RequiresNeck` set correctly.
- [ ] Doors, seats, cameras and hitboxes tested with tiny, default and tall Rthro bodies.
- [ ] `AvatarEditorService` results checked; prompts never spammed.

## Avatar API updates 2024–2026

### Upgraded HumanoidDescription (AccessoryDescription / BodyPartDescription)
Roblox upgraded `HumanoidDescription` (DevForum "Upgraded HumanoidDescription API") so a description can hold **child instances** instead of only asset-ID strings:
- **`AccessoryDescription`** children — one per accessory, with `AssetId`, `AccessoryType`, `IsLayered`, `Order`, `Puffiness`, and adjustment fields (`Position`, `Rotation`, `Scale`) for rigid accessories. It can also reference an `Instance` (an `Accessory` you built in the experience) instead of a catalog id.
- **`BodyPartDescription`** children — one per body part (`BodyPart` enum, `AssetId`, `Color`, optional `Instance`), so heads and limbs can come from in-experience instances too.
- The old string properties (`HatAccessory`, `Head`, …) still work and stay in sync with the children. Prefer the children in new code: they carry order and adjustments explicitly.
Exact property names should be checked against the class pages — names above are from the announcement and memory (**unverified** in detail).

### Accessory adjustment
Experiences can move, rotate and scale rigid accessories within Roblox-set limits (first hats/hair/face, then extended to neck, shoulder, front and back). Values outside the limits are clamped by the engine, but **clamp them yourself too** so saved outfits don't change meaning if limits move.

### In-experience creation (AvatarCreationService)
- **Client beta (late 2025):** players can create accessories and layered clothing inside an experience and publish them through `AvatarCreationService` prompts.
- **Client beta (2026-03-13): In-Experience Accessory Auto-Setup** converts a 3D model into layered clothing (shirts, pants) or rigid accessories (shoulder, hats) in-experience, returning a `HumanoidDescription` with the new accessories so you can try it on before publishing.
- Publishing from an experience still goes through Roblox moderation and fees; you can't skip them. Status of both betas as of 2026-11 — **unverified** (they may be fully released).

### Texture resolution and rendering
- Avatar bodies, layered clothing and rigid accessories can now be uploaded with **up to 2048×2048** texture maps (DevForum "Higher Texture Resolutions…", 2026). Lower-end devices get downsampled versions.
- Roblox has been moving layered-clothing wrapping to run **asynchronously** so outfit changes don't hitch the frame (DevForum "Making Avatar Rendering More Performant"; full async release planned for early 2026 — **unverified** whether shipped).
- Heads: Roblox updated Marketplace policy for heads in 2026 (DevForum "Updating Marketplace Policy for Heads"); details **unverified** — read the post before selling or forcing custom heads.

## Layered clothing cage rules (creators)

If you make your own layered items (or a custom body that must accept them):
- Each layered item has an **inner cage** (fits the body it goes over) and an **outer cage** (the surface the next layer wraps to). Bodies have a single cage (the `WrapTarget`).
- Start from Roblox's **template cages**. Keep the vertex count, vertex order and UVs of the cage unchanged — move vertices only. Changing topology breaks wrapping on every body.
- Inner cage sits on or slightly inside the body surface; outer cage just outside the clothing mesh. Overlapping or inverted cages cause sticky or exploding verts.
- Keep the clothing mesh inside the outer cage, especially at cuffs, collars and hems; that's where clipping with the next layer shows first.
- Mesh budgets for avatar items are much lower than world props (on the order of a few thousand triangles per item — check the current specification page, **unverified** exact numbers for 2026).
- Test on the Studio **Accessory Fitting Tool** with at least: classic blocky body, a slim body, a large Rthro body, and with a jacket layered over your item.
- Layered shoes are separate `LeftShoe`/`RightShoe` items, each with its own cage.

Selling these is covered in [[UGC Item Creation and Selling]].

## Worked example

Add a **cosmetic shop** to the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: players spend coins on hats and capes (your own UGC or free-to-use catalog items), plus a "VIP Crown" from a game pass. Owned cosmetics save in the ProfileStore profile; equipping applies through `HumanoidDescription` on the server, on top of the player's own avatar.

### Step 1 — Public cosmetic catalog

Not run — check before use.

```lua
--!strict
-- shared/Config.luau (additions)
export type CosmeticDef = {
	id: string,
	name: string,
	assetId: number,          -- catalog/creator-store asset id (placeholder below)
	accessoryType: Enum.AccessoryType,
	price: number?,           -- coins; nil = not sold for coins
	gamePassId: number?,      -- owned via game pass instead
}

Config.Cosmetics = {
	PartyHat = { id = "PartyHat", name = "Party Hat", assetId = 0, accessoryType = Enum.AccessoryType.Hat, price = 5_000 },
	HeroCape = { id = "HeroCape", name = "Hero Cape", assetId = 0, accessoryType = Enum.AccessoryType.Back, price = 40_000 },
	VipCrown = { id = "VipCrown", name = "VIP Crown", assetId = 0, accessoryType = Enum.AccessoryType.Hat, gamePassId = 0 },
} :: { [string]: CosmeticDef }

Config.MaxEquippedCosmetics = 2

-- shared/Types.luau Data additions:
--   Cosmetics: { [string]: boolean }, EquippedCosmetics: { string }
```

Replace the `0` ids with real asset and game pass ids. Only list items you made or that are free to wear; you can't "resell" someone else's catalog item for coins — the player would only be wearing it inside your game (that's allowed for in-experience appearance, but don't present it as giving them the real item).

### Step 2 — Buying with coins (validated, rate-limited)

Not run — check before use.

```lua
--!strict
-- server/Services/CosmeticService.luau
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local CosmeticService = {}

type CosmeticData = { Cosmetics: { [string]: boolean }, EquippedCosmetics: { string } }

local passCache: { [Player]: { [number]: boolean } } = {}
local applying: { [Player]: boolean } = {}
local pending: { [Player]: boolean } = {}

local function ownsPass(player: Player, passId: number): boolean
	local cache = passCache[player]
	if not cache then
		cache = {}
		passCache[player] = cache
	end
	if cache[passId] ~= nil then
		return cache[passId]
	end
	local ok, owned = pcall(MarketplaceService.UserOwnsGamePassAsync, MarketplaceService, player.UserId, passId)
	if ok then
		cache[passId] = owned == true
		return owned == true
	end
	return false -- don't cache failures
end

local function owns(player: Player, data: CosmeticData, id: string): boolean
	local def = Config.Cosmetics[id]
	if def.gamePassId then
		return ownsPass(player, def.gamePassId)
	end
	return data.Cosmetics[id] == true
end
```

### Step 3 — Applying on top of the player's own avatar

Start from the player's **real** avatar (cached once per join), add the equipped cosmetics, and apply. Re-applying from the base each time means unequipping just works.

Not run — check before use.

```lua
--!strict
-- CosmeticService.luau (continued)
local baseDescriptions: { [Player]: HumanoidDescription } = {}

local function baseFor(player: Player): HumanoidDescription?
	local cached = baseDescriptions[player]
	if cached then
		return cached:Clone()
	end
	local ok, desc = pcall(Players.GetHumanoidDescriptionFromUserId, Players, player.UserId)
	if ok and desc then
		baseDescriptions[player] = desc
		return desc:Clone()
	end
	return nil
end

local function applyCosmetics(player: Player)
	if applying[player] then
		pending[player] = true -- coalesce spam into one more apply
		return
	end
	applying[player] = true
	repeat
		pending[player] = nil
		local data = PlayerData.get(player) :: any
		local character = player.Character
		local humanoid = character and character:FindFirstChildOfClass("Humanoid")
		local desc = baseFor(player)
		if data and humanoid and humanoid.Health > 0 and character.Parent == workspace and desc then
			local list = desc:GetAccessories(true)
			for _, id in (data :: CosmeticData).EquippedCosmetics do
				local def = Config.Cosmetics[id]
				if def and def.assetId > 0 and owns(player, data, id) then
					table.insert(list, { AssetId = def.assetId, AccessoryType = def.accessoryType, IsLayered = false })
				end
			end
			desc:SetAccessories(list, true)
			local ok, err = pcall(function()
				humanoid:ApplyDescription(desc)
			end)
			if not ok then
				warn(`[Cosmetic] apply failed for {player.UserId}: {err}`)
			end
		end
	until not pending[player]
	applying[player] = nil
end
```

### Step 4 — Remotes: buy, equip, unequip

Not run — check before use.

```lua
--!strict
-- CosmeticService.luau (continued)
function CosmeticService:Start()
	local buy = Remotes.event("BuyCosmetic")
	local equip = Remotes.event("EquipCosmetic")
	local unequip = Remotes.event("UnequipCosmetic")
	local limiter = RateLimit.new(2, 4)
	local checkId = Guard.oneOf(Config.Cosmetics)

	buy.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, id = checkId(rawId)
		local data = PlayerData.get(player) :: any
		if not ok or id == nil or not data then
			return
		end
		local def = Config.Cosmetics[id :: string]
		if def.price == nil or data.Cosmetics[def.id] then
			return -- not sold for coins, or already owned
		end
		if PlayerData.spendCoins(player, def.price) then
			data.Cosmetics[def.id] = true
			PlayerData.changed(player, "Cosmetics")
		end
	end)

	equip.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, id = checkId(rawId)
		local data = PlayerData.get(player) :: any
		if not ok or id == nil or not data then
			return
		end
		local cid = id :: string
		local list = (data :: CosmeticData).EquippedCosmetics
		if table.find(list, cid) or #list >= Config.MaxEquippedCosmetics or not owns(player, data, cid) then
			return
		end
		table.insert(list, cid)
		PlayerData.changed(player, "EquippedCosmetics")
		task.spawn(applyCosmetics, player)
	end)

	unequip.OnServerEvent:Connect(function(player: Player, rawId: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, id = checkId(rawId)
		local data = PlayerData.get(player) :: any
		if not ok or id == nil or not data then
			return
		end
		local list = (data :: CosmeticData).EquippedCosmetics
		local i = table.find(list, id :: string)
		if i then
			table.remove(list, i)
			PlayerData.changed(player, "EquippedCosmetics")
			task.spawn(applyCosmetics, player)
		end
	end)

	-- Game pass bought mid-session: refresh the cache and re-apply
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player: Player, passId: number, purchased: boolean)
		if purchased and passCache[player] then
			passCache[player][passId] = true
			task.spawn(applyCosmetics, player)
		end
	end)

	Players.PlayerAdded:Connect(function(player: Player)
		player.CharacterAdded:Connect(function(character: Model)
			if character:WaitForChild("Humanoid", 10) then
				task.wait() -- one frame so the default appearance finishes
				applyCosmetics(player)
			end
		end)
	end)

	Players.PlayerRemoving:Connect(function(player: Player)
		passCache[player] = nil
		baseDescriptions[player] = nil
		applying[player] = nil
		pending[player] = nil
	end)
end

return CosmeticService
```

### Step 5 — Client shop
The shop UI reads `Config.Cosmetics` for names and prices and the `Cosmetics` delta for owned state. Buttons only fire `BuyCosmetic(id)` / `EquipCosmetic(id)`. For the VIP Crown, call `MarketplaceService:PromptGamePassPurchase(player, passId)` on the client; ownership is still checked on the server. Show a 3D preview with a `ViewportFrame` and `Players:CreateHumanoidModelFromDescription` built on the client from `GetAppliedDescription` — preview only, nothing replicates ([[UI Development]]).

### Step 6 — Test cases
- Equip spam (20 clicks a second) → one apply plus at most one follow-up.
- Equip a cosmetic you don't own, or a made-up id → ignored.
- Rejoin → equipped cosmetics re-applied on spawn; R6 players (if allowed) get rigid hats only.
- Buy the game pass mid-session → crown equips without rejoining.

## Pitfalls
- **Applying on the client.** It looks right locally and nobody else sees it. Apply on the server.
- **Trusting asset IDs from the client.** Exploiters will send any ID, including inappropriate items. Whitelist or check type with `GetItemDetails` server-side.
- **Saving Instances or `Color3` to DataStores.** They don't serialise. Save hex strings and numbers.
- **Calling `ApplyDescription` in `CharacterAdded` before the character is parented.** Wait for the `Humanoid` and one frame.
- **Hitboxes from body parts.** Avatar scales change part sizes; giant or tiny players gain an edge. Use fixed hitboxes.
- **Overwriting the player's avatar without consent in social games.** Players dislike losing their look; give an "own avatar" toggle unless uniforms are core to the game.
- **Stacking orders left blank.** Layered items clip unpredictably; always set `Order`.
- **Fetching the player's avatar on every apply.** `GetHumanoidDescriptionFromUserId` is a web call; cache it once per join (Worked example, Step 3).
- **Caching failed game-pass checks as "not owned".** A temporary web error then locks the player out for the whole session.
- **Editing cage topology.** Adding or deleting cage vertices breaks wrapping everywhere; only move them.

## FAQ

**Q: Can I sell catalog items I didn't make for in-game coins?**
You can let players wear catalog assets inside your experience, but you aren't selling them the real item, and pretending to is misleading. For real items, use `MarketplaceService:PromptPurchase` and earn the affiliate share ([[UGC Item Creation and Selling]], [[Monetisation Policy, Safety and Age Rules]]).

**Q: Is forcing a uniform on players allowed?**
Yes, changing in-experience appearance is normal. Keep it to what the game needs and avoid making players look inappropriate; never change their real account avatar without an `AvatarEditorService` prompt they accept.

**Q: How many accessories can a character wear?**
Roblox enforces per-type limits for the website avatar, but in-experience `ApplyDescription` accepts more. Cap it yourself (the example uses 10 accessories, 2 cosmetics) to keep loading and wrapping cheap.

**Q: Why does layered clothing not show on my game's characters?**
The rig is R6, a custom body has no `WrapTarget`, or Game Settings restrict layered clothing. Check Avatar settings first, then the rig.

**Q: Can exploiters equip items they don't own through my remotes?**
Only if the server trusts the id. Validate against a server whitelist and the player's saved ownership (or `UserOwnsGamePassAsync`) every time.

**Q: Does applying descriptions lag the server?**
Each apply loads assets and re-wraps layered items on every client. One apply per player at a time and a short cooldown keeps it fine; mass changes (team swap for 30 players at round start) should be staggered over a second or two.

**Q: Can I give players animation packs or emotes from my game?**
Yes, set the animation fields or `SetEmotes`/`SetEquippedEmotes` on the description, using animation assets your experience is allowed to use (owned by you or your group).

**Q: Does avatar scale affect gameplay fairness?**
Yes — tall Rthro bodies see further and get bigger hitboxes. Use fixed hitboxes and, for competitive games, set scale limits in Game Settings → Avatar.

## Unverified / changes fast
- Exact list of layered `AccessoryType` values in 2026 and whether new types were added — check the `Enum.AccessoryType` page.
- What Avatar Auto Setup supports for non-humanoid meshes — **unverified**.
- Body scale limits allowed by Game Settings (min/max for height, width, proportion) — check Game Settings; the clamp values in the code are examples, not Roblox limits.
- `PromptSaveAvatar`/`PromptCreateOutfit` rate limits — **unverified**.
- `AccessoryDescription`/`BodyPartDescription` exact property names, and whether the in-experience creation and Auto-Setup betas are fully released — **unverified** as of 2026-11-28.
- Asynchronous layered-clothing rendering (planned early 2026) — **unverified** whether shipped.
- 2026 head marketplace policy details — **unverified**.
- Avatar item triangle budgets for 2026 — **unverified**; check the Creator Hub specification.

## Real-world references
- [[UGC Item Creation and Selling]] — making, pricing and selling avatar items.
- [[Architecture Case Studies - Games and Roblox]] — how big games handle cosmetics and appearance replication.
- [[Cookbook - Luau and Roblox Recipes]] and [[Errors and Fixes - Roblox and Luau]] — `ApplyDescription` failures, character-loading order bugs.
- [[Official Documentation Directory]] — Creator Hub avatar section links.
- https://create.roblox.com/docs/art/accessories/layered-clothing — layered clothing and cages.
- https://create.roblox.com/docs/avatar/layered-accessories — layered accessories overview.
- https://devforum.roblox.com/t/upgraded-humanoiddescription-api/3105706 — AccessoryDescription and BodyPartDescription.
- https://devforum.roblox.com/t/client-beta-in-experience-accessory-auto-setup/4358192 — in-experience Auto-Setup beta (2026-03-13).

## Sources
- https://create.roblox.com/docs/characters/appearance — HumanoidDescription workflow (from knowledge; not fetched 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/HumanoidDescription — properties and accessory table format (not fetched 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/AvatarEditorService — prompts and catalog search (not fetched 2026-11-28)
- https://create.roblox.com/docs/art/accessories/layered-clothing — WrapLayer/WrapTarget concepts (not fetched 2026-11-28)
- Web search 2026-11-28 (result titles/snippets only, pages not fetched): DevForum "Upgraded HumanoidDescription API" (3105706), "[Client Beta] In-Experience Accessory Auto-Setup" (4358192, 2026-03-13), "Higher Texture Resolutions for Platform Avatars, Layered Clothing, and Rigid Accessories" (4358444, 2k maps), "Making Avatar Rendering More Performant" (4147160), "Accessory Adjustment APIs for Neck, Shoulder, Front, and Back" (3569059), "Updating Marketplace Policy for Heads" (4301330)

## Related
- [[UGC Item Creation and Selling]]
- [[DataStores, Session Locking and ProfileStore]]
- [[Client-Server Architecture and Remote Security]]
- [[Combat, Hitboxes and Server Authority]]
- [[3D Modelling & Blender for Roblox]]
- [[Roblox Development MOC]]
