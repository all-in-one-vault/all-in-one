---
created: 2026-11-27
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, monetisation]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How Roblox games earn in late 2026: game passes, developer products, subscriptions, Creator Rewards, ads, paid access, private servers and UGC; DevEx rates ($0.0038/Robux, +42% US 18+); Managed Pricing; and strict-Luau code for idempotent ProcessReceipt, pass checks and subscriptions."
use-when: ["adding game passes, developer products or subscriptions to a Roblox game", "writing or fixing ProcessReceipt", "planning a simulator's monetisation mix and price points", "estimating DevEx cash-out", "checking which 2025-2026 payout and pricing changes apply"]
stack: [roblox, luau, marketplaceservice]
level: intermediate
---

# Monetisation

> [!summary] TL;DR
> - **Game passes** = one-time permanent perks; **developer products** = repeatable (must be granted in `ProcessReceipt`); **subscriptions** = monthly perks. Plus Creator Rewards, ads, paid access, private servers and UGC.
> - `ProcessReceipt`: set it **once** on the server, grant inside the session-locked profile, record `PurchaseId` so each receipt grants **exactly once**, return `NotProcessedYet` if you can't grant.
> - DevEx standard rate: **$0.0038 per earned Robux** ($380 per 100,000) for Robux earned from 5 Sep 2025; older balances cash out first at $0.0035. Spend by **US players 18+** in eligible games earns **+42%** (from 8 Jun 2026). Minimum cash-out 30,000 earned Robux.
> - Show prices with `GetProductInfoAsync`/Managed Pricing — **never hard-code Robux prices** in UI (regional pricing and price tests change them).
> - Discovery rewards retention and spend *days*; aggressive paywalls cost reach. Rules on odds/age/trading: [[Monetisation Policy, Safety and Age Rules]].

## Use this note when
- You are designing what to sell, or wiring the purchase code.
- Players report "I paid and got nothing" (almost always a ProcessReceipt bug).
- You want current payout and DevEx numbers.
- Read instead: [[Monetisation Policy, Safety and Age Rules]] for what is allowed; [[Dark Patterns and Ethical Monetization]] for design ethics; [[Analytics, Live Ops and Events]] for measuring revenue.

## Revenue streams

| Stream | What | Notes |
|---|---|---|
| **Game passes** | One-time permanent perks (VIP, 2× coins, extra slots) | Check with `UserOwnsGamePassAsync`; no ProcessReceipt needed |
| **Developer products** | Repeatable purchases (currency packs, boosts, revives) | Must be granted in `ProcessReceipt` |
| **Subscriptions** | Auto-renewing monthly perks | Local currency (5 fixed price tiers, can't edit — delete/recreate) or Robux (from 49 R$, price change every 60 days, players warned 30 days before increases); revenue paid in Robux |
| **Creator Rewards** | Platform pays for engagement/spenders | **Replaced Premium/Engagement-Based Payouts on 24 Jul 2025**; includes an "Active Spender" ($9.99 threshold) component. Some devs reported lower income — official impact data unverified |
| **Ads** | Rewarded video (up to 30 s, player opts in for reward), immersive ads; **pre-roll video ads during load "coming soon"** (no code, not shown to Roblox Plus subscribers) | Roblox expects rewarded video ≈ up to 3% of earnings early, long-term goal +5–10% revenue; Studio drag-and-drop ad plugin planned Q4 2026 |
| **Paid access** | Pay to enter | Higher rev share for $9.99+ paid-access experiences (2024 post) |
| **Private servers** | Per-month server rental | Roblox Plus members get one free private server per game from 24 Sep 2026 |
| **Avatar items / UGC** | Sell items | Upload fee 80 R$ per item from 14 Jul 2026 |

Creator share on passes/products is commonly cited as **70%** of the Robux price after the marketplace fee (**unverified** for 2026 — check the Creator Hub "earnings" page).

## Payout & cash-out changes
- **DevEx** rate up 8.5% (RDC 2025): **100,000 Robux → $380** (was $350). Docs: standard rate $0.0038 per earned Robux; Robux earned before **5 Sep 2025** convert at $0.0035 and that legacy balance is cashed out first. Example from docs: 30,000 earned Robux → $114.
- **+42% DevEx** on spend by **US players 18+** in eligible games (R15 avatars, from 8 Jun 2026) — covers passes, Robux subscriptions, select items, private servers. Third-party calculators put it at ~$0.0054/Robux (0.0038 × 1.42); the qualifying share is shown at cash-out.
- **Roblox Wallet** (late 2026, eligible US independent creators 18+): daily USD payouts on business days. **Roblox Card** in 2027. A claim that DevEx ends in the US in mid-2027 appeared only in a forum reply — *unverified*.
- **Cross-game developer product sales disabled from 30 May 2026** (use Robux transfers if you relied on it).

### Quick DevEx maths

| Earned Robux | Standard ($0.0038) | All US 18+ qualifying (~$0.0054, unverified) |
|---|---|---|
| 30,000 (minimum) | $114 | ~$162 |
| 100,000 | $380 | ~$540 |
| 1,000,000 | $3,800 | ~$5,400 |

## Pricing tools
- **Managed Pricing** (Monetization → Managed Pricing) merges price optimisation + regional pricing in one opt-in. Show prices with `GetProductInfoAsync` / `GetDeveloperProductsAsync` — **don't hard-code prices in UI**.
- Regional pricing launched for passes (Apr 2025), avatar items (Jun 2025) and developer products. If you allow **gifting or trading**, use the User Price Level API to stop price arbitrage.

## Code: game pass check (cached, server-side)

Not run — check before use.

```lua
--!strict
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")

local PASSES = {
	DoubleCoins = 0, -- YOUR_PASS_ID
	VIP = 0,         -- YOUR_PASS_ID
}

local owned: { [Player]: { [number]: boolean } } = {}

local function owns(player: Player, passId: number): boolean
	local cache = owned[player]
	if not cache then
		cache = {}
		owned[player] = cache
	end
	if cache[passId] ~= nil then
		return cache[passId]
	end
	local ok, result = pcall(function()
		return MarketplaceService:UserOwnsGamePassAsync(player.UserId, passId)
	end)
	local value = ok and result == true
	if ok then
		cache[passId] = value -- don't cache failures
	end
	return value
end

-- Bought during this session: update cache immediately.
MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player: Player, passId: number, purchased: boolean)
	if purchased then
		local cache = owned[player] or {}
		cache[passId] = true
		owned[player] = cache
		-- apply the perk now (e.g. set an attribute the economy reads)
	end
end)

Players.PlayerRemoving:Connect(function(p: Player)
	owned[p] = nil
end)

return { owns = owns, PASSES = PASSES }
```

`PromptGamePassPurchaseFinished` is fine for passes because ownership is then real; still re-check with `UserOwnsGamePassAsync` on next join.

## Code: ProcessReceipt done right

Not run — check before use. (Original vault handler, extended.)

```lua
--!strict
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local PlayerData = require(script.Parent.PlayerDataService) -- ProfileStore-backed

type Handler = (player: Player, data: any) -> boolean

local handlers: { [number]: Handler } = {
	[123456789] = function(_player, data) -- 1,000 Coins (YOUR_PRODUCT_ID)
		data.Coins += 1000
		return true
	end,
	[987654321] = function(player, data) -- Revive
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if not hum then
			return false -- can't grant right now: Roblox retries later
		end
		hum.Health = hum.MaxHealth
		return true
	end,
}

local MAX_RECEIPTS = 50

local function prune(receipts: { [string]: number })
	local list = {}
	for id, t in receipts do
		table.insert(list, { id = id, t = t })
	end
	if #list <= MAX_RECEIPTS then
		return
	end
	table.sort(list, function(a, b)
		return a.t < b.t
	end)
	for i = 1, #list - MAX_RECEIPTS do
		receipts[list[i].id] = nil
	end
end

MarketplaceService.ProcessReceipt = function(receipt): Enum.ProductPurchaseDecision
	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	local data = player and PlayerData.get(player)
	if not player or not data then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end

	data.Receipts = data.Receipts or {}
	if data.Receipts[receipt.PurchaseId] then -- already granted (idempotent)
		return Enum.ProductPurchaseDecision.PurchaseGranted
	end

	local handler = handlers[receipt.ProductId]
	if not handler then
		warn("No handler for product", receipt.ProductId)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local ok, granted = pcall(handler, player, data)
	if not ok or not granted then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	data.Receipts[receipt.PurchaseId] = os.time()
	prune(data.Receipts)
	-- Optional: ask ProfileStore to save soon (profile:Save()) so a crash can't lose it
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
```

- Set `ProcessReceipt` **once, in one server Script**. Return `NotProcessedYet` if you can't grant — Roblox retries next join.
- Never grant from `PromptProductPurchaseFinished` (doesn't prove payment).
- Store receipt IDs in the player's profile (prune old ones) and save soon after.
- Listed products with broken ProcessReceipt get flagged and hidden from off-game surfaces until fixed.
- Handlers must be fast and **must not yield** for long; ProcessReceipt has a time budget (exact figure **unverified**).

### ProcessReceipt edge cases (what actually goes wrong)

| Situation | What happens | Correct handling |
|---|---|---|
| Player buys, then leaves before the grant | Callback fires, `GetPlayerByUserId` returns nil | Return `NotProcessedYet`; Roblox re-sends the receipt when they next join a server of this experience |
| Profile still loading (first seconds after join) | `PlayerData.get` is nil | Wait briefly (a few seconds, `task.wait`) then return `NotProcessedYet` if still nil |
| Same receipt delivered twice (retry after a slow save, or two servers) | Double grant if you don't record `PurchaseId` | `PurchaseId` check inside the **session-locked** profile; ProfileStore's lock means only one server can hold the data |
| Handler errors (bug, nil field) | Without `pcall` the callback throws and the receipt stays pending | `pcall` the handler, `warn` with `ProductId`, return `NotProcessedYet` |
| You delete or rename a product but old receipts are pending | Handler not found | Keep handlers for retired IDs (grant an equivalent) until no pending receipts remain |
| Server shuts down mid-grant | Data in memory not yet saved | ProfileStore saves on `EndSession`/`BindToClose`; record the `PurchaseId` in the **same** table write as the grant so both save or neither does |
| Purchase made in Studio | Test prompt, no Robux charged | Same code path; good for testing the whole flow |
| Purchase while the place is a **reserved/private server** | Normal receipts | Nothing special; but don't route grants through `MessagingService` |

Receipt fields you can rely on: `PlayerId`, `ProductId`, `PurchaseId` (unique string), `CurrencySpent`, `CurrencyType`, `PlaceIdWherePurchased`. `CurrencySpent` reflects the price actually paid (regional pricing / price tests can make it differ from your list price), so log it for revenue analytics rather than assuming the list price.

### MarketplaceService quick reference

| API | Side | Notes |
|---|---|---|
| `PromptGamePassPurchase(player, passId)` | client or server | Shows the pass dialog |
| `PromptProductPurchase(player, productId)` | client or server | Shows the developer product dialog; grant only in `ProcessReceipt` |
| `PromptPurchase(player, assetId)` | client or server | Avatar items / UGC ([[UGC Item Creation and Selling]]) |
| `PromptSubscriptionPurchase(player, subscriptionId)` | client or server | Subscriptions |
| `UserOwnsGamePassAsync(userId, passId)` | server | Yields; `pcall`; cache successes only |
| `GetProductInfoAsync(id, Enum.InfoType.X)` | either | Name, `PriceInRobux`, icon; cache for minutes, not forever (price tests) |
| `GetDeveloperProductsAsync()` | server | Pages of all products in the universe |
| `ProcessReceipt` (callback) | server | One assignment per server |
| `PromptGamePassPurchaseFinished` | server event | Safe to apply a pass perk (ownership is real) |
| `PromptProductPurchaseFinished` | event | **UI only** — never grant here |

`GetProductInfo` (no `Async`) is the older name still seen in tutorials; prefer the `Async` form where your Studio version has it (**unverified** whether the old name is formally deprecated as of 2026-11).

## Subscriptions

| API | Use |
|---|---|
| `MarketplaceService:PromptSubscriptionPurchase(player, subscriptionId)` | Show the buy dialog (client or server) |
| `MarketplaceService:GetUserSubscriptionStatusAsync(player, subscriptionId)` | Returns `{ IsSubscribed, IsRenewing }` (server) |
| `Players.UserSubscriptionStatusChanged` | Re-check status when it changes |

Subscription IDs are strings like `"EXP-..."`. Check status on join and on the change event; grant perks only while `IsSubscribed`. Daily-perk subscriptions (e.g. "daily 500 gems + 2× luck") pair well with a daily login loop. API names per the subscriptions docs — re-check before use.

## Ads

- **Rewarded video** (confirmed on the "Rewarded video ads" guide 2026-11-28): player chooses to watch for a reward (revive, 2× for 10 minutes).
  - **Publisher eligibility:** 13+, account in good standing, 2-step verification and ID verified. **Game:** public and unrestricted, approved Maturity & Compliance questionnaire, **≥ 2,000 unique visitors/month** on average.
  - **Setup:** Creator Hub → Monetization → Ads → Settings → turn on *Serving enabled* under Rewarded Video and pick a reward **developer product** in the same universe.
  - **Client:** `AdService:GetAdAvailabilityNowAsync(Enum.AdFormat.RewardedVideo)` just before showing the button (e.g. when the shop opens); show it only if the result is `Enum.AdAvailabilityResult.IsAvailable`; on press, fire a remote. Optional `AdService:RegisterAdOpportunityAsync(button, placementId)` to measure opportunities.
  - **Server:** `local reward = AdService:CreateAdRewardFromDevProductId(DEV_PRODUCT_ID)` → `AdService:ShowRewardedVideoAdAsync(player, reward, placementId?)` (both in `pcall`); grant in `ProcessReceipt` and return `PurchaseGranted` only after the full video. The guide's text also says `ShowRewardedVideoAsync` — the sample and reference use `ShowRewardedVideoAdAsync`. Legacy `ShowVideoAd()`/`VideoAdClosed` are deprecated.
  - **Reward rules:** a dev product normally sold for Robux; not randomised; no free Robux/money; must not inflate the economy; describe it before the ad; player must press a clear button; never a forced progress gate. No frequency cap is stated.
  - **Join with Reward** (closed beta, mobile only): rewards on the experience details page, granted via `ProcessReceipt` on join.
- **Immersive ads**: billboard/portal units placed in your world, paid per impression.
- **Pre-roll ads** (coming): no code, shown during load, not to Roblox Plus subscribers.
- Ad-acquired *users* (you running ads) don't hurt RFY ([[Discovery and the Algorithm]]).

## Designing the mix

Typical simulator mix: VIP/2× pass, auto-collect pass, currency packs, luck/boost products (odds rules apply), starter pack, subscription for daily perks, rewarded video for revives/boosts.

| Price (Robux) | Typical item | Notes |
|---|---|---|
| 25–49 | Small boost, revive, small currency pack | Impulse tier |
| 75–149 | 2× coins pass, auto-collect, extra pet slot | Most-bought passes |
| 199–399 | VIP, luck pass, starter bundle | Show value clearly |
| 499–999 | Big currency packs, exclusive pet bundle | Whale tier; check Active Spender threshold |
| 1,000+ | "Everything" bundles | Few buyers, high share of revenue |

These bands are common community practice (**unverified** as Roblox guidance). Let Managed Pricing / price optimisation adjust.

### Rules of thumb
- First purchase should be cheap and obviously good (starter pack within the first 10 minutes, shown once).
- Passes should **multiply** fun (speed, convenience, cosmetics), not unlock the core loop.
- Never sell something that ruins other players' fun in PvP (pay-to-win damage) — it kills retention.
- Retention first: discovery rewards D1–D28 retention and spend days ([[Discovery and the Algorithm]]).

## Worked example

Adds a **2× Coins game pass** and a **5,000 Coins developer product** to the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] (same Rojo layout: `src/shared/Net/{Remotes,Guard,RateLimit}.luau`, `Config.luau`, `Economy.luau`, `Services/PlayerDataService.luau` on ProfileStore). Because Coins become buyable with Robux, the Starter Egg is now a **paid random item** — the walkthrough's `COINS_SOLD_FOR_ROBUX = true` and the odds rules in [[Monetisation Policy, Safety and Age Rules]] apply.

### Step 1 — Put IDs in config, not in scripts

IDs are public (the client needs them to show buttons), prices are not stored at all — they come from `GetProductInfoAsync`.

Not run — check before use.

```lua
--!strict
-- shared/Config.luau  (append to the existing Config table, before `return Config`)
Config.Passes = {
	DoubleCoins = { id = 0, multiplier = 2 }, -- YOUR_PASS_ID
} :: { [string]: { id: number, multiplier: number } }

Config.Products = {
	Coins5k = { id = 0, coins = 5_000 }, -- YOUR_PRODUCT_ID
	Coins50k = { id = 0, coins = 50_000 }, -- YOUR_PRODUCT_ID
} :: { [string]: { id: number, coins: number } }
```

### Step 2 — PassService: server-side ownership with retry

Not run — check before use.

```lua
--!strict
-- server/Services/PassService.luau
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)

local owned: { [Player]: { [number]: boolean } } = {}

local function checkWithRetry(userId: number, passId: number): boolean?
	for attempt = 1, 3 do
		local ok, result = pcall(function()
			return MarketplaceService:UserOwnsGamePassAsync(userId, passId)
		end)
		if ok then
			return result == true
		end
		task.wait(attempt) -- 1 s, 2 s, 3 s backoff
	end
	return nil -- unknown: don't cache
end

local PassService = {}

function PassService.owns(player: Player, passKey: string): boolean
	local def = Config.Passes[passKey]
	local cache = owned[player]
	return def ~= nil and cache ~= nil and cache[def.id] == true
end

-- Multiplier for income/clicks; ClickService multiplies Economy output by this.
function PassService.coinMultiplier(player: Player): number
	return if PassService.owns(player, "DoubleCoins") then Config.Passes.DoubleCoins.multiplier else 1
end

local function load(player: Player)
	local cache: { [number]: boolean } = {}
	owned[player] = cache
	for key, def in Config.Passes do
		local result = checkWithRetry(player.UserId, def.id)
		if result ~= nil then
			cache[def.id] = result
		end
		player:SetAttribute(`Pass_{key}`, cache[def.id] == true) -- HUD shows "2x" badge
	end
end

function PassService:Start()
	for _, p in Players:GetPlayers() do
		task.spawn(load, p)
	end
	Players.PlayerAdded:Connect(load)
	Players.PlayerRemoving:Connect(function(p: Player)
		owned[p] = nil
	end)
	MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player: Player, passId: number, purchased: boolean)
		if not purchased then
			return
		end
		local cache = owned[player]
		if not cache then
			return
		end
		for key, def in Config.Passes do
			if def.id == passId then
				cache[passId] = true
				player:SetAttribute(`Pass_{key}`, true)
			end
		end
	end)
end

return PassService
```

In `ClickService`, change the two grant lines to `PlayerData.addCoins(player, Economy.clickValue(data) * PassService.coinMultiplier(player))` (and the same for `incomePerSecond`). `Economy` stays pure — the pass is a server fact passed in at the edge, so your unit tests don't need MarketplaceService.

### Step 3 — Expose a save hook in PlayerDataService

The receipt must reach the DataStore soon. Add this to `PlayerDataService.luau` (it already keeps `profiles[player]`):

Not run — check before use.

```lua
--!strict
-- server/Services/PlayerDataService.luau (add)
function PlayerDataService.isLoaded(player: Player): boolean
	return profiles[player] ~= nil
end

-- Ask ProfileStore to write soon; it batches, so this is cheap to call after purchases.
function PlayerDataService.saveSoon(player: Player)
	local profile = profiles[player]
	if profile then
		profile:Save()
	end
end
```

### Step 4 — ReceiptService: idempotent grant inside the session-locked profile

Not run — check before use.

```lua
--!strict
-- server/Services/ReceiptService.luau  (the ONLY place ProcessReceipt is assigned)
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local Types = require(ReplicatedStorage.Shared.Types)
local PlayerData = require(script.Parent.PlayerDataService)

type Receipt = {
	PlayerId: number,
	ProductId: number,
	PurchaseId: string,
	CurrencySpent: number,
	PlaceIdWherePurchased: number,
}

local MAX_RECEIPTS = 100
local LOAD_WAIT = 5 -- seconds to wait for a just-joined profile

-- productId -> grant function. Grants must not yield and must only touch `data`.
local grants: { [number]: (Types.Data) -> () } = {}
for _, def in Config.Products do
	grants[def.id] = function(data: Types.Data)
		data.Coins += def.coins -- bought Coins: don't add to TotalCoins (keeps leaderboards earned-only)
	end
end

local function prune(receipts: { [string]: number })
	local n = 0
	local oldestId, oldestT = nil :: string?, math.huge
	for id, t in receipts do
		n += 1
		if t < oldestT then
			oldestId, oldestT = id, t
		end
	end
	if n > MAX_RECEIPTS and oldestId then
		receipts[oldestId] = nil -- one per call is enough: we add one per call
	end
end

local function waitForData(player: Player): Types.Data?
	local deadline = os.clock() + LOAD_WAIT
	while os.clock() < deadline and player.Parent == Players do
		local data = PlayerData.get(player)
		if data then
			return data
		end
		task.wait(0.25)
	end
	return PlayerData.get(player)
end

local function processReceipt(receipt: Receipt): Enum.ProductPurchaseDecision
	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	if not player then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local data = waitForData(player)
	if not data then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	if data.Receipts[receipt.PurchaseId] then
		return Enum.ProductPurchaseDecision.PurchaseGranted -- already done: idempotent
	end
	local grant = grants[receipt.ProductId]
	if not grant then
		warn(`[Receipt] no grant for product {receipt.ProductId}`)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	local ok, err = pcall(grant, data)
	if not ok then
		warn(`[Receipt] grant failed {receipt.ProductId}: {err}`)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	-- Grant and record in the same synchronous block: both save together or not at all.
	data.Receipts[receipt.PurchaseId] = os.time()
	prune(data.Receipts)
	PlayerData.changed(player, "Coins")
	PlayerData.saveSoon(player)
	return Enum.ProductPurchaseDecision.PurchaseGranted
end

local ReceiptService = {}

function ReceiptService:Start()
	MarketplaceService.ProcessReceipt = processReceipt :: any
end

return ReceiptService
```

### Step 5 — Validated, rate-limited purchase requests and server-fetched prices

The client could call `PromptProductPurchase` itself, but routing through a remote lets you validate the key, rate-limit spam, and log the shop funnel.

Not run — check before use.

```lua
--!strict
-- server/Services/ShopService.luau
local MarketplaceService = game:GetService("MarketplaceService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)

local PRICE_TTL = 300 -- refresh prices every 5 minutes (price tests / Managed Pricing)
local priceCache: { [string]: { price: number?, at: number } } = {}

local function getPrice(key: string, id: number, infoType: Enum.InfoType): number?
	local cached = priceCache[key]
	if cached and os.clock() - cached.at < PRICE_TTL then
		return cached.price
	end
	for attempt = 1, 3 do
		local ok, info = pcall(function()
			return MarketplaceService:GetProductInfoAsync(id, infoType)
		end)
		if ok and typeof(info) == "table" then
			local price = (info :: any).PriceInRobux
			priceCache[key] = { price = if typeof(price) == "number" then price else nil, at = os.clock() }
			return priceCache[key].price
		end
		task.wait(attempt)
	end
	return nil
end

local ShopService = {}

function ShopService:Start()
	local buyProduct = Remotes.event("BuyProduct")
	local buyPass = Remotes.event("BuyPass")
	local getPrices = Remotes.func("GetPrices")
	local limiter = RateLimit.new(1, 3) -- 1 prompt/s, burst 3
	local checkProduct = Guard.oneOf(Config.Products)
	local checkPass = Guard.oneOf(Config.Passes)

	buyProduct.OnServerEvent:Connect(function(player: Player, raw: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, key = checkProduct(raw)
		if ok and key then
			MarketplaceService:PromptProductPurchase(player, Config.Products[key].id)
		end
	end)

	buyPass.OnServerEvent:Connect(function(player: Player, raw: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, key = checkPass(raw)
		if ok and key then
			MarketplaceService:PromptGamePassPurchase(player, Config.Passes[key].id)
		end
	end)

	-- Client shows "…" when a price is nil; never a hard-coded number.
	getPrices.OnServerInvoke = function(_player: Player): { [string]: number? }
		local out: { [string]: number? } = {}
		for key, def in Config.Products do
			out[key] = getPrice(key, def.id, Enum.InfoType.Product)
		end
		for key, def in Config.Passes do
			out[key] = getPrice(key, def.id, Enum.InfoType.GamePass)
		end
		return out
	end
end

return ShopService
```

Note: with **regional pricing** the price a given player sees can differ from `PriceInRobux`; the purchase dialog always shows the real price. Label shop buttons with the fetched value and let the prompt be the source of truth (**unverified** whether `GetProductInfoAsync` returns the player's regional price when called from the server).

### Step 6 — Test the money paths

1. Studio → *Test → Start* (Studio purchases are free test prompts). Buy the 5k pack: Coins +5,000, `Receipts` gains one key.
2. Add `task.wait(10)` temporarily at the top of the grant, buy, then stop the test mid-wait: on next run the receipt must arrive again and grant once.
3. From the client command bar: `game.ReplicatedStorage.Remotes.BuyProduct:FireServer("Nope")`, `...:FireServer({})`, and a loop of 50 fires — at most 3 prompts appear.
4. Publish to a **test place**, buy the pass with a real alt account (costs real Robux — or use a group-owned test universe) and confirm the 2× multiplier applies immediately and after rejoin.
5. Log each grant as an economy `Source` event with `Enum.AnalyticsEconomyTransactionType.IAP` ([[Analytics, Live Ops and Events]]) — enum name **unverified**; check the economy events docs.

## Pitfalls
- **Granting in `PromptProductPurchaseFinished`** → free items when purchases fail, double grants.
- **Two scripts setting ProcessReceipt** → only the last works; the other products never grant.
- **Granting before data loads** → returns `PurchaseGranted` but the coins went to `nil`. Return `NotProcessedYet` until the profile exists.
- **Hard-coded prices in UI** → wrong price shown with regional pricing; possible policy issue.
- **Caching a failed `UserOwnsGamePassAsync`** as false → paying players lose their pass for the session.
- **Selling Robux-bought currency that buys eggs without odds disclosure** → policy violation ([[Monetisation Policy, Safety and Age Rules]]).

## Checklist
- [ ] One `ProcessReceipt`, idempotent by `PurchaseId`, stored in profile, pruned.
- [ ] Every product ID has a handler; unknown IDs return `NotProcessedYet`.
- [ ] Pass ownership checked on server, cached only on success.
- [ ] Prices fetched from MarketplaceService.
- [ ] Odds shown for anything random reachable with Robux.
- [ ] Test purchases in Studio (they're free test prompts) and on a test place.

## FAQ

**Q: Game pass or developer product for "2× Coins forever"?**
A game pass: it is owned permanently and checked with `UserOwnsGamePassAsync`, with no receipt code. Use developer products for anything repeatable or consumable (coin packs, 30-minute boosts, revives). A timed boost bought as a product must store its expiry (`os.time() + 1800`) in the profile so it survives rejoin.

**Q: What does a player have to do before I can cash out via DevEx?**
As of 2026-11 the DevEx page lists: 13+, a verified email, at least **30,000 earned Robux** (bought Robux don't count), an account in good standing, and acceptance of the DevEx terms through the Creator Hub, with tax/ID details collected by Roblox's payment partner. Whether Premium is still required is **unverified** — read the DevEx page before applying. The standard rate is $0.0038 per earned Robux.

**Q: I'm in the UK — how is DevEx income taxed?**
DevEx pays in USD to you as an individual (or business); for UK residents it is normally self-employment or trading income to report via Self Assessment, with the £1,000 trading allowance and VAT thresholds applying as for any seller. This is general information, not tax advice — see [[UK Tax and Business Basics for Selling Software]] and ask an accountant once income is regular.

**Q: Can I give players Robux, sell items for real money, or run giveaways for Robux?**
No. Robux can't be given out by games, off-platform sales of in-game items break the Terms of Use, and "free Robux" rewards are banned ([[Monetisation Policy, Safety and Age Rules]]). Reward players with in-game currency, items or the rewarded-video ad flow above.

**Q: A player says they paid and got nothing — what do I check first?**
(1) Is `ProcessReceipt` assigned exactly once? (2) Does every live `ProductId` have a handler? (3) Did the handler return `PurchaseGranted` before the profile loaded? (4) Is the `PurchaseId` in their `Receipts` table? Search server logs for the `warn` lines from the worked example; Roblox re-delivers pending receipts on next join, so a fixed handler usually self-heals.

**Q: What happens to Robux from a refunded or charged-back purchase?**
Robux earned from purchases sit in **pending** for a holding period before they become available, and Roblox can reverse Robux tied to fraud or chargebacks (exact current holding days **unverified** — check *Creator Hub → Analytics → Pending Robux*). Don't spend pending Robux on ads you can't afford to lose.

**Q: Are paid luck boosts and egg packs legal in the UK and EU?**
Loot boxes are not banned in the UK (the government chose industry self-regulation in 2022 and 2023), but Belgium treats some as gambling and other countries have rules; Roblox handles this with `PolicyService.ArePaidRandomItemsRestricted`, so you must gate on it. EU consumer authorities' 2024 principles on virtual currencies push for clear real-money prices and no pressure selling to children — see [[Dark Patterns and the Law - Regulation Tracker]].

**Q: Should I change prices often?**
Use **Managed Pricing / price optimisation** rather than manual guesses, and leave tests running long enough to cover weekends (weekend traffic is ~50% higher per [[Trending Genres and Top Games 2025-2026]]). Never hard-code the number in UI. Big price increases on a subscription require advance notice (30 days for Robux subscriptions).

**Q: Do developer products bought in my game count toward Creator Rewards?**
Creator Rewards pays for engagement and for bringing in "active spenders"; your own product revenue is separate earned Robux. The exact formula isn't public — treat Creator Rewards as a bonus, not something to design around (**unverified** detail).

## Real-world references
- [[Platform Policies and Guidelines Directory]] — where Roblox's monetisation, DevEx and Terms pages live
- [[Official Documentation Directory]] — Creator Hub docs index
- [[Cookbook - Luau and Roblox Recipes]] — receipt, pass-check and retry recipes in the house style
- [[Errors and Fixes - Roblox and Luau]] — "ProcessReceipt not firing", "UserOwnsGamePassAsync failed" fixes
- [[Reference Repos - Roblox and Luau]] — ProfileStore and open-source shop code to compare against
- https://create.roblox.com/docs/production/monetization — monetisation overview (Creator Hub)
- https://create.roblox.com/docs/production/monetization/developer-products — products and `ProcessReceipt`
- https://en.help.roblox.com/ — DevEx help articles, Terms of Use, refunds and pending Robux

## Unverified / changes fast
- 70% creator share on passes/products in 2026 — **unverified**.
- US 18+ rate (~$0.0054) is third-party maths on the +42% announcement.
- ProcessReceipt time budget — **unverified**. (AdService rewarded-video API confirmed 2026-11-28; check the method name if `ShowRewardedVideoAdAsync` errors.)
- DevEx ending in the US in 2027 — rumour only.
- A web search on 2026-11-28 found **no DevEx rate change after the 8 Jun 2026 +42% US 18+ boost**; the standard $0.0038 rate still stands as far as could be checked.
- DevEx eligibility details (Premium requirement, ID steps), pending-Robux holding days — **unverified**.
- Whether `GetProductInfoAsync` returns regional prices server-side, and the economy-event enum name for IAP — **unverified**.

## Sources
- https://create.roblox.com/docs/en-us/production/monetization/developer-exchange — $0.0038 rate, legacy $0.0035, 30,000 example (checked 2026-11)
- https://create.roblox.com/docs/production/monetization/18-plus-devex-rate — US 18+ rate (checked 2026-11)
- https://create.roblox.com/docs/production/monetization/developer-products
- https://create.roblox.com/docs/production/monetization/subscriptions
- https://devforum.roblox.com/t/let-your-players-pay-for-subscriptions-within-experiences-in-robux/4552995
- https://create.roblox.com/docs/production/monetization/engagement-based-payouts.md
- https://devforum.roblox.com/t/introducing-creator-rewards-earn-more-by-growing-the-community/3777628
- https://devforum.roblox.com/t/creator-rewards-is-live/3838257
- https://about.roblox.com/newsroom/2025/09/roblox-rdc-2025
- https://about.roblox.com/newsroom/2026/04/roblox-fuels-high-fidelity-games-over-18-players-increases-qualifying-devex-rate-42
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880
- https://about.roblox.com/newsroom/2026/01/roblox-expands-advertising-platform
- https://create.roblox.com/docs/production/promotion/rewarded-video-ads — eligibility, setup, AdService flow, reward rules (checked 2026-11-28)
- https://devforum.roblox.com/t/more-creators-can-now-use-rewarded-video-ads/3838678
- https://devforum.roblox.com/t/ads-manager-rdc-recap-earnings-roas-reporting-incrementality/4909790
- https://create.roblox.com/docs/production/monetization/managed-pricing
- https://create.roblox.com/docs/production/monetization/regional-pricing
- https://devforum.roblox.com/t/introducing-regional-pricing-for-passes/3621382
- https://devforum.roblox.com/t/earn-a-higher-revenue-share-for-999-paid-access-experiences/3294010
- https://devforum.roblox.com/t/weekly-recap-july-13-%E2%80%93-17-animation-graphs-go-live-5%C3%97-more-data-store-storage/4743286

## Related
- [[Monetisation Policy, Safety and Age Rules]] · [[DataStores, Session Locking and ProfileStore]]
- [[Analytics, Live Ops and Events]] · [[Discovery and the Algorithm]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]
- [[Dark Patterns and Ethical Monetization]] · [[Roblox Audience and Virality]]
- [[UGC Item Creation and Selling]] — avatar item fees, splits and in-experience sales
- [[Roblox Development MOC]]
