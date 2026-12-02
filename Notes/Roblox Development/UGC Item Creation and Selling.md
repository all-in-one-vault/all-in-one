---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, ugc, avatar-items, marketplace, limiteds, selling]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Making and selling Roblox avatar items (UGC) under the 2026 rules: who can upload and publish (ID verification or linked parent, 2-step verification, Plus or Premium from 14 Jul 2026), upload fees and publishing advances, revenue splits for Marketplace, in-experience and Limited sales, technical pipeline (Blender, cages, Accessory Fitting Tool), content rules, and strict-Luau code for selling avatar items inside your own game."
use-when: ["planning to make and sell hats, clothing or bodies on the Roblox Marketplace", "working out whether a UGC item will pay back its fees", "selling avatar items inside your own experience for the 40% share", "releasing a UGC Limited", "checking the July 2026 UGC eligibility changes"]
stack: [roblox, luau, blender]
level: intermediate
---

# UGC Item Creation and Selling

> [!summary] TL;DR
> - Since **14 Jul 2026** (2D and 3D unified): to **upload** you need ID verification or a linked parent account; to **publish (put on sale)** you also need 2-step verification and an active **Roblox Plus or Premium** subscription. Items from accounts that didn't meet this went off-sale on **1 Aug 2026**. The old UGC Program application is being sunset.
> - Fees (Marketplace fees page, checked 2026-11-28): **upload 80 Robux** per standard avatar asset (500 with an emissive mask, 200 for backgrounds), not refunded if rejected; plus a **refundable publishing advance** that varies by category (announcement: "starting at 600 Robux") and is rebated from Roblox's commission as the item sells.
> - Splits: Marketplace sale = creator **30% at the price floor rising to 70% at 6× the floor**; in-experience sale = creator 30%, **experience owner 40%**, Roblox 30%. Limited resale = reseller 50%, original creator 10%, seller 10%, Roblox 30%. Earnings held **30 days**.
> - Selling **your own item in your own game** earns both shares (30% + 40% = 70%).
> - Most of the work is art and fit: rigid accessories are simple; layered clothing needs cages and the **Accessory Fitting Tool**; bodies/heads need full rigs and FACS. Validation runs on upload.

## Use this note when
- You want to make avatar items as a side income, or merch for your game.
- You're pricing an item or deciding Limited vs non-Limited.
- You want a shop inside your experience that sells catalog items.
- Read instead: [[Avatars, Character Customisation and Layered Clothing]] to change avatars in-game; [[3D Modelling & Blender for Roblox]] for the modelling side; [[Selling Games and Roblox Items vs Selling Apps]] for the business comparison; [[Monetisation]] for game passes and products.

## Eligibility (from 14 Jul 2026)

| Step | Requirement (DevForum announcement, Jul 2026) |
|---|---|
| Upload an avatar item (2D or 3D) | ID verification **or** a linked parent account; upload fee |
| Publish (put on sale) | ID verification or linked parent, **2-step verification**, active **Plus or Premium** subscription; publishing advance |
| Groups | Group items: the publisher (and, for 2D under the March 2026 rules, the group owner) had to meet subscription rules — check the current group requirements (**unverified** for 3D) |
| Existing items | Stay on sale only if the creator meets the updated requirements; off-sale from 1 Aug 2026 otherwise |
| Legacy UGC Program | Application process sunset; past members who meet eligibility continue |

Timeline: March 2026 — 2D items got a 10 Robux upload fee and subscription requirement, 3D upload fee cut from 750 to 300 Robux. 7 Jul 2026 — unification announced. 13 Jul 2026 — fees revised (80 Robux per item for 2D and 3D). 14 Jul 2026 — rules take effect. The announcement thread shows both 200 and 80 Robux upload figures; the Marketplace fees page (checked 2026-11-28) says **80**.

## Money: fees and splits

| Item | Value (docs checked 2026-11-28) |
|---|---|
| Upload fee, standard avatar asset | 80 Robux (not refunded if moderation rejects) |
| Upload fee, emissive-mask item | 500 Robux |
| Upload fee, backgrounds | 200 Robux |
| Publishing advance | Varies by type, Limited or not, emissive; shown on the pricing dashboard; refundable via rebates |
| Rebate mechanic | Roblox's 30% commission on each sale is paid back to you until the advance is repaid; processed daily, not escrowed |
| Free Limiteds | No advance; per-unit fee instead (Roblox keeps it) |
| Marketplace creator share | 30% at 1× price floor → 37% (1.3×), 41% (1.5×), 50% (2×), 57% (2.5×), 62% (3×), 65% (3.5×), 67% (4×), 69% (5×), 70% (6× and above) |
| In-experience sale | Creator 30%, experience owner 40%, Roblox 30% |
| Limited original sale | Creator 30%, seller/affiliate 40%, Roblox 30% |
| Limited resale | Reseller 50%, original creator 10%, seller/affiliate 10%, Roblox 30% |
| 2D items from 14 Jul 2026 | Marketplace 30% creator (was 70%); in-game 30% creator / 40% owner (was 60/10) |
| Escrow | 30 days on commissions |
| Limited resale | Holding period up to 30 days; resellers need Plus or Premium; creator can enable/disable resale; not available for Japan-based accounts |
| Limited purchase limits | 9 purchases/min per user; 1 request per 2 s per item; max 3 purchases per user per item; in-game purchases need 60 s in the game |

### Payback maths

Example: a hat priced at 2× its floor, sold on the Marketplace, earns 50% per sale. At a price of 150 Robux that's 75 Robux per sale, so the 80 Robux upload fee pays back after 2 sales (the advance comes back through rebates). The real risk is time spent and items that never get seen. Most items sell little; discovery comes from search ranking, bundles, and being worn by many players.

## Item types

| Type | Difficulty | Notes |
|---|---|---|
| Classic 2D (shirt, pants, T-shirt) | Easy | Template images; low prices; fierce competition; new 2D split is 30% |
| Rigid accessory (hat, hair, face, neck, shoulder, front, back, waist) | Medium | One mesh + texture + attachment point |
| Layered clothing (shirt, jacket, sweater, pants, shorts, dress/skirt, shoes) | Hard | Inner and outer **cages**; must fit many bodies; Accessory Fitting Tool |
| Bodies and heads (bundles) | Very hard | Full R15 rig, cages, FACS facial poses for dynamic heads |
| Emotes / animation bundles | Varies | Creator availability limited — **unverified** for 2026 |
| Makeup / emissive items | Varies | Newer categories with their own fees — **unverified** details |

## Technical pipeline (3D)

1. **Model** in Blender at Roblox scale (1 stud ≈ 0.28 m; work with the Roblox mannequin/references). Clean topology, applied transforms, no n-gons.
2. **Budget**: rigid accessories and layered clothing are commonly cited at **4,000 triangles** max, textures up to 1024×1024 — **unverified** for 2026; the upload validator is the final word.
3. **UV + texture**: one material, PBR via `SurfaceAppearance` maps if supported for the type.
4. **Layered clothing**: build the **inner cage** (matches the body cage, don't change vertex count/order) and **outer cage** (around your clothing). Skin to the R15 rig.
5. **Import** with the 3D Importer; use the **Accessory Fitting Tool** (Avatar tab) to set the type, attachment and test on many bodies (Rthro, slim, blocky).
6. **Validate**: fix every validator warning (size bounds per type, triangle and texture limits, cage issues).
7. **Upload** through Studio or Creator Hub; pay the fee; wait for moderation.
8. **Publish**: set name, description, price (≥ floor), Limited settings; pay the advance.

## Content and listing rules (common rejections)

- No IP you don't own (brands, anime, games, logos, real people). Repeated IP takedowns can end UGC access.
- No misleading items: fake "free Robux", items pretending to be official Roblox items, or keyword-stuffed names/descriptions.
- Sizing and bounds: items must sit within the type's bounding box; no hats that cover the whole avatar or block other players' view.
- No sexual, violent or hateful content; no items that make an avatar look naked or offensive.
- Thumbnails must show the item honestly.
- Free Limited "giveaway in my game" schemes have their own rules — read the Limiteds guidelines before linking items to games.

## Selling inside your experience

Any avatar item can be sold inside your game with `MarketplaceService:PromptPurchase(player, assetId)` (or `PromptBulkPurchase` for outfits). You get the **40% seller share** on items made by anyone, and 70% when you sell your own. Ownership: `MarketplaceService:PlayerOwnsAsset(player, assetId)` (yields; wrap in `pcall`). You don't use `ProcessReceipt` for avatar items — Roblox delivers the item.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/AvatarShop.server.luau
-- Server-validated catalog shop: whitelisted asset IDs, rate-limited prompts,
-- ownership check with retries, and a try-on that uses the server outfit system.
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

type ShopItem = { assetId: number, name: string, featured: boolean }
local SHOP: { [number]: ShopItem } = {
	[0000000101] = { assetId = 0000000101, name = "Logo Cap", featured = true }, -- your own items
	[0000000102] = { assetId = 0000000102, name = "Team Jacket", featured = false },
}

local PROMPT_COOLDOWN = 3
local lastPrompt: { [Player]: number } = {}
local owned: { [Player]: { [number]: boolean } } = {}

local folder = Instance.new("Folder")
folder.Name = "AvatarShopRemotes"
folder.Parent = ReplicatedStorage
local buyRemote = Instance.new("RemoteEvent")
buyRemote.Name = "BuyAvatarItem"
buyRemote.Parent = folder
local ownedRemote = Instance.new("RemoteFunction")
ownedRemote.Name = "GetOwned"
ownedRemote.Parent = folder

local function ownsAsset(player: Player, assetId: number): boolean?
	for attempt = 1, 3 do
		local ok, result = pcall(function()
			return MarketplaceService:PlayerOwnsAsset(player, assetId)
		end)
		if ok then return result end
		task.wait(attempt)
	end
	return nil -- unknown
end

buyRemote.OnServerEvent:Connect(function(player: Player, assetId: unknown)
	if typeof(assetId) ~= "number" or not SHOP[assetId] then return end
	local now = os.clock()
	if now - (lastPrompt[player] or 0) < PROMPT_COOLDOWN then return end
	lastPrompt[player] = now
	local cache = owned[player]
	if cache and cache[assetId] then return end
	MarketplaceService:PromptPurchase(player, assetId)
end)

MarketplaceService.PromptPurchaseFinished:Connect(function(player: Player, assetId: number, purchased: boolean)
	if not purchased or not SHOP[assetId] then return end
	-- Confirm with the platform rather than trusting the event alone.
	task.spawn(function()
		local result = ownsAsset(player, assetId)
		if result then
			local cache = owned[player] or {}
			cache[assetId] = true
			owned[player] = cache
			-- e.g. award a badge or cosmetic "Supporter" tag in your own data here
		end
	end)
end)

ownedRemote.OnServerInvoke = function(player: Player): { number }
	local cache = owned[player]
	if not cache then
		cache = {}
		owned[player] = cache
		for id in SHOP do
			local result = ownsAsset(player, id)
			if result ~= nil then cache[id] = result end
		end
	end
	local list = {}
	for id, has in cache do if has then table.insert(list, id) end end
	return list
end

Players.PlayerRemoving:Connect(function(player)
	lastPrompt[player] = nil
	owned[player] = nil
end)
```

Design ideas for game merch: a "Supporter" tag or small in-game perk for owners (cosmetic only — don't sell gameplay power through avatar items), a try-on mirror using the outfit system in [[Avatars, Character Customisation and Layered Clothing]], and limited-time items tied to live events ([[Analytics, Live Ops and Events]]).

### In-experience selling: APIs and behaviour

| API / event | Notes |
|---|---|
| `MarketplaceService:PromptPurchase(player, assetId)` | One avatar item; Roblox shows price and handles delivery; works from server or client |
| `MarketplaceService:PromptBulkPurchase(player, lineItems, options)` | Several items at once (an outfit); line items like `{ Type = Enum.MarketplaceProductType.AvatarAsset, Id = "123" }` — signature and `Id` type **unverified**, check the reference |
| `MarketplaceService:PromptBundlePurchase(player, bundleId)` | Bodies, heads, animation bundles |
| `MarketplaceService.PromptPurchaseFinished` | `(player, assetId, isPurchased)`; good signal, not proof — confirm with `PlayerOwnsAsset` |
| `MarketplaceService:PlayerOwnsAsset(player, assetId)` | Yields; may lag a few seconds after purchase — retry with backoff |
| `MarketplaceService:GetProductInfoAsync(assetId, Enum.InfoType.Asset)` | Name, `PriceInRobux`, `IsForSale`, `IsLimited`, creator; cache for minutes |
| `AvatarEditorService:PromptSaveAvatar(description, rigType)` | Lets the player save a try-on outfit to their avatar (client; player confirms) |
| `Humanoid:ApplyDescription(desc)` (server) | Try-on in game: copy the player's `HumanoidDescription`, add the accessory ID, apply on the server |

Commission: you earn the experience-owner share only when the sale happens **inside your experience** through these prompts. Off-sale or deleted items make `PromptPurchase` fail silently (the dialog says not for sale) — check `IsForSale` before showing a Buy button.

### Price floors and pricing strategy

- Each category has a **price floor** set by Roblox and shown when you publish; you cannot price below it. Floors have changed several times (they rose with the 2024 avatar-economy changes) — exact 2026 values are **unverified**; read them off the publish dialog.
- Your Marketplace share scales with the price ÷ floor ratio (table above), so pricing at 2× floor (50%) or 3× (62%) is often a better earn-per-sale than the floor — but higher prices sell fewer copies. Test, don't guess.
- Limiteds: fixed quantity creates scarcity; resale gives you a 10% royalty for the item's life. A Limited that sells out instantly was underpriced.
- Earned Robux from UGC sales are **earned Robux** and count toward DevEx after the holding period ([[Monetisation]]).

### Getting items seen

Marketplace search ranks by relevance, sales and recency; you can't buy placement directly beyond **Marketplace sponsored items** (ads) — current availability **unverified**. What works for small creators: items that match a current trend's theme ([[Trending Genres and Top Games 2025-2026]]), honest keywords in the name, a clean thumbnail on a neutral background, and — best of all — selling the item **inside a game you own**, where players see it on other avatars.

## Decision guide

| If… | Then |
|---|---|
| You're new to 3D | Start with rigid accessories; skip layered clothing until you can model and skin |
| You have a popular game | Make merch of your game's own IP and sell it in-game (70%) |
| You want hype | A Limited with a small quantity and resale enabled; announce dates; watch purchase limits |
| You want steady income | Non-Limited items priced at 2–3× floor for a 50–62% share; bundles |
| You're under 18 | Upload needs ID verification or a linked parent account; publishing needs 2FA and Plus/Premium |
| An item is IP-adjacent | Don't. Takedowns can cost you your marketplace access |

## Checklist
- [ ] Account: ID verified (or linked parent), 2FA on, Plus or Premium active.
- [ ] Item fits validator limits; tested on several body types and with other layered items.
- [ ] Name/description honest, no keyword stuffing, no IP.
- [ ] Price chosen against the floor multiple for your desired share.
- [ ] Budget for upload fee (non-refundable) and the advance (rebated).
- [ ] In-game shop sells only whitelisted IDs; prompts rate-limited; ownership verified.
- [ ] No gameplay power tied to avatar item ownership.

## Worked example

Adds a **merch stand** to the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]: a "Golden Clicker Cap" you made yourself (so you earn creator 30% + owner 40%), sold via `PromptPurchase`, with a server ownership check that unlocks a **cosmetic** "Supporter" nameplate and a gold click-particle colour. No Coins or multipliers — avatar items must not sell gameplay power. Uses the walkthrough's `Remotes`, `Guard`, `RateLimit` and `PlayerDataService`.

### Step 1 — Config: whitelist of sellable assets

Not run — check before use.

```lua
--!strict
-- shared/Config.luau (append)
Config.Merch = {
	GoldenCap = { assetId = 0, perk = "SupporterTag" }, -- YOUR_ASSET_ID (your own item)
	ClickerHoodie = { assetId = 0, perk = "GoldParticles" }, -- YOUR_ASSET_ID
} :: { [string]: { assetId: number, perk: string } }
```

Clients send the **key** (`"GoldenCap"`), never an asset ID — so a modified client can't make your game prompt arbitrary catalog items (and earn you commission on scam items, or show inappropriate items).

### Step 2 — MerchService: ownership with retry, cached per session

Not run — check before use.

```lua
--!strict
-- server/Services/MerchService.luau
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)

type OwnState = { [string]: boolean } -- merch key -> owned

local owned: { [Player]: OwnState } = {}
local forSale: { [string]: boolean } = {}

local function ownsWithRetry(player: Player, assetId: number, tries: number): boolean?
	for attempt = 1, tries do
		local ok, result = pcall(function()
			return MarketplaceService:PlayerOwnsAsset(player, assetId)
		end)
		if ok then
			return result == true
		end
		task.wait(attempt)
	end
	return nil
end

local function applyPerks(player: Player)
	local state = owned[player]
	if not state then
		return
	end
	for key, def in Config.Merch do
		-- Attributes replicate; nameplate and particle scripts read them. Cosmetic only.
		player:SetAttribute(`Perk_{def.perk}`, state[key] == true)
	end
end

local function refreshForSale()
	for key, def in Config.Merch do
		local ok, info = pcall(function()
			return MarketplaceService:GetProductInfoAsync(def.assetId, Enum.InfoType.Asset)
		end)
		if ok and typeof(info) == "table" then
			forSale[key] = (info :: any).IsForSale == true
		end
	end
end

local MerchService = {}

function MerchService:Start()
	local buy = Remotes.event("BuyMerch")
	local status = Remotes.event("MerchStatus")
	local limiter = RateLimit.new(0.5, 2) -- one prompt per 2 s, burst 2
	local checkKey = Guard.oneOf(Config.Merch)

	task.spawn(function()
		while true do
			refreshForSale()
			task.wait(600) -- every 10 min: catches items going off-sale
		end
	end)

	local function load(player: Player)
		local state: OwnState = {}
		owned[player] = state
		for key, def in Config.Merch do
			state[key] = ownsWithRetry(player, def.assetId, 3) == true
		end
		applyPerks(player)
		status:FireClient(player, state, forSale)
	end
	for _, p in Players:GetPlayers() do
		task.spawn(load, p)
	end
	Players.PlayerAdded:Connect(load)
	Players.PlayerRemoving:Connect(function(p: Player)
		owned[p] = nil
	end)

	buy.OnServerEvent:Connect(function(player: Player, raw: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, key = checkKey(raw)
		local state = owned[player]
		if not ok or not key or not state then
			return
		end
		if state[key] or forSale[key] == false then
			return -- already owned, or off-sale: don't open a failing dialog
		end
		MarketplaceService:PromptPurchase(player, Config.Merch[key].assetId)
	end)

	MarketplaceService.PromptPurchaseFinished:Connect(function(player: Player, assetId: number, purchased: boolean)
		if not purchased then
			return
		end
		for key, def in Config.Merch do
			if def.assetId == assetId then
				task.spawn(function()
					-- Ownership can lag; give it up to ~15 s across 5 tries.
					if ownsWithRetry(player, assetId, 5) then
						local state = owned[player]
						if state then
							state[key] = true
							applyPerks(player)
							status:FireClient(player, state, forSale)
						end
					end
				end)
			end
		end
	end)
end

return MerchService
```

`ownsWithRetry` returns `true` from `PlayerOwnsAsset` only after the platform confirms — so a spoofed `PromptPurchaseFinished` (it can't be fired by clients on the server, but bugs happen) still grants nothing. Ownership is re-checked every join; nothing about avatar-item ownership is stored in the profile, because the player can sell or (for Limiteds) trade the item away.

### Step 3 — Try-on mirror (server-applied)

Not run — check before use.

```lua
--!strict
-- server/Services/MerchService.luau (add inside Start)
local tryOn = Remotes.event("TryOnMerch")
local tryLimiter = RateLimit.new(0.5, 1)
tryOn.OnServerEvent:Connect(function(player: Player, raw: unknown)
	if not tryLimiter.allow(player) then
		return
	end
	local ok, key = checkKey(raw)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not ok or not key or not humanoid then
		return
	end
	local success, desc = pcall(function()
		return humanoid:GetAppliedDescription()
	end)
	if not success then
		return
	end
	local current = desc.HatAccessory
	local id = tostring(Config.Merch[key].assetId)
	desc.HatAccessory = if current == "" then id else `{current},{id}`
	pcall(function()
		humanoid:ApplyDescription(desc) -- server-side, so everyone sees it; resets on respawn
	end)
end)
```

Adjust the property for the item type (`HatAccessory`, `HairAccessory`, `FrontAccessory`…; layered clothing uses `HumanoidDescription:SetAccessories`). Details: [[Avatars, Character Customisation and Layered Clothing]].

### Step 4 — Client stand

The client listens to `MerchStatus`, shows **Owned ✓** or the Buy button (label from `GetProductInfoAsync` price fetched on the server, as in [[Monetisation]]'s ShopService), hides off-sale items, and fires `BuyMerch("GoldenCap")` on press. No asset IDs or prices travel client → server.

### Step 5 — Test

1. In Studio, `PromptPurchase` shows a test dialog; ownership checks hit the live API, so test ownership with an account that really owns the item (publish to a test place).
2. Fire `BuyMerch(12345)` and `BuyMerch("Nope")` from the client command bar — nothing must happen.
3. Put the item off-sale in Creator Hub; within 10 minutes the stand hides it.
4. Check *Creator Hub → Analytics → Avatar items / Sales* after a week: in-experience sales should show the owner share.

## Pitfalls
- **Assuming 70% on Marketplace.** It's 30% at the floor; 70% only at 6× floor or when selling your own item in your own game (30% + 40%).
- **Trusting `PromptPurchaseFinished` alone.** Verify with `PlayerOwnsAsset`.
- **Gameplay perks for avatar items.** Can upset players and may conflict with marketplace rules; keep perks cosmetic.
- **Ignoring the off-sale date.** If your subscription lapses, items can go off-sale.
- **Copying trends with IP.** Fast takedowns and strikes.
- **No testing on Rthro and slim bodies.** Layered clothing that only fits the default body gets bad reviews.
- **Letting the client send asset IDs to `PromptPurchase`.** Whitelist keys on the server (worked example Step 1).
- **Storing avatar-item ownership in the profile.** Players can sell or trade items; re-check with `PlayerOwnsAsset` each session.
- **Showing a Buy button for off-sale items.** Check `IsForSale` from `GetProductInfoAsync` and refresh it periodically.

## FAQ

**Q: Can I upload UGC if I'm under 18?**
Uploading needs ID verification or a linked parent account; publishing also needs 2-step verification and an active Plus or Premium subscription (since 14 Jul 2026). DevEx itself needs 13+.

**Q: How much do I actually keep from a 100 Robux hat?**
On the Marketplace at the price floor, 30 Robux; at 2× floor, 50%; at 6× floor or more, 70%. Sold inside your own game, 30% + 40% = 70 Robux. Earnings are held 30 days before they're usable, and the publishing advance is repaid first from Roblox's commission, not yours.

**Q: Is the upload fee refunded if moderation rejects my item?**
No — the 80 Robux (500 emissive, 200 background) upload fee is not refunded. The publishing advance is only paid when you publish and is rebated as the item sells.

**Q: Can my game give players a free UGC item?**
Free Limiteds exist and carry a per-unit fee; distribution through games has its own Limiteds guidelines (no "watch ads / buy pass to get the free item" gating that misleads). Read the current Marketplace policy before running a giveaway.

**Q: Can owning my game's UGC hat give a 2× coin boost?**
Don't. Keep perks cosmetic (nameplates, particles, emotes); tying gameplay power to catalog items invites rule trouble and makes the hat a disguised pay-to-win pass. Sell power as game passes ([[Monetisation]]).

**Q: How do I make Roblox-legal art fast?**
Original models in Blender to the validator's limits ([[3D Modelling & Blender for Roblox]]); licensed textures only ([[Free Game Assets & Licences]]). Never trace brand logos or anime characters — IP strikes can remove your marketplace access.

**Q: Do UGC earnings count for DevEx and for UK tax?**
Yes — they are earned Robux, eligible for DevEx after the holding period, and for a UK resident the cash is normally trading income ([[UK Tax and Business Basics for Selling Software]]; not tax advice).

**Q: What if my Plus/Premium subscription lapses?**
Your items can be taken off-sale until you meet the requirements again (the 1 Aug 2026 off-sale wave hit accounts that didn't qualify). Keep the subscription active while you have items on sale.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — Marketplace policy, Community Standards and Terms links
- [[Official Documentation Directory]] — Creator Hub Marketplace docs
- [[Cookbook - Luau and Roblox Recipes]] — MarketplaceService retry patterns
- [[Errors and Fixes - Roblox and Luau]] — `PromptPurchase` and `PlayerOwnsAsset` errors
- [[Reference Repos - Roblox and Luau]] — open-source avatar shop and try-on code
- https://create.roblox.com/docs/marketplace/marketplace-fees-and-commissions — fees, splits, limits
- https://create.roblox.com/docs/production/monetization — where avatar items fit among revenue streams
- https://en.help.roblox.com/ — Marketplace rules, account verification and 2-step verification help

## Unverified / changes fast
- Publishing advance amounts per category (pricing dashboard only) — check before each launch.
- Triangle/texture limits and bounding boxes per type in 2026 — **unverified**; the validator decides.
- Group publishing requirements for 3D items after July 2026 — **unverified**.
- Whether emotes and makeup are open to all eligible creators — **unverified**.
- Fees and splits change several times a year (they changed in March and July 2026).
- `PromptBulkPurchase` line-item format, price-floor values per category, and Marketplace sponsored-item availability — **unverified** as of 2026-11-28.
- How long `PlayerOwnsAsset` lags after a purchase — community-reported "a few seconds"; **unverified**.

## Sources
- https://create.roblox.com/docs/marketplace/marketplace-fees-and-commissions — upload fees (80/500/200), advance and rebate mechanic, progressive split table, in-experience 30/40/30, Limited splits, holding period, escrow, purchase limits (checked 2026-11-28)
- https://devforum.roblox.com/t/building-stronger-protections-and-a-more-consistent-marketplace-unifying-2d-and-3d-avatar-item-publishing/4722717 — 14 Jul 2026 unified requirements, Plus or Premium, 2FA, off-sale 1 Aug 2026, 2D split changes (checked 2026-11-28)
- https://devforum.roblox.com/t/building-a-safer-marketplace-updates-to-2d-avatar-items-uploading-and-publishing-requirements/4474667 — March 2026 2D changes (search snippet, 2026-11-28)
- https://create.roblox.com/docs/marketplace/frequently-asked-questions — UGC Program application sunset (search snippet, 2026-11-28)

## Related
- [[Avatars, Character Customisation and Layered Clothing]]
- [[3D Modelling & Blender for Roblox]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Monetisation]]
- [[Free Game Assets & Licences]]
- [[Roblox Development MOC]]
