---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, monetisation, pricing, devex, economy]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "How to price Roblox game passes and developer products in late 2026 — when to use each, price points that sell, starter packs and bundles, regional pricing and price optimisation (Managed Pricing), price experiments, Creator Rewards (which replaced engagement/Premium payouts), DevEx rates and eligibility as of 2026-11, and worked revenue maths from Robux price to dollars — with strict-Luau code for dynamic price labels."
use-when: ["choosing prices for game passes and developer products", "deciding between a game pass and a developer product", "estimating how much a Roblox game earns in real money", "checking DevEx eligibility, rates and timing as of 2026-11", "setting up price optimisation, regional pricing or a price experiment"]
stack: [roblox, luau]
level: intermediate
---

# Pricing Robux Products and DevEx Maths

> [!summary] TL;DR
> - **Game pass** = one-time, permanent perk (VIP, 2× coins, a house). **Developer product** = repeatable purchase (currency, boosts, revives, skips). Products must be granted in an idempotent `ProcessReceipt` ([[Monetisation]]).
> - Price points that sell are **cheap first purchases (25–99 Robux)**, mid passes (**99–399**) and a few big bundles (**499–2,499+**). Never hard-code prices in UI — show them with `MarketplaceService:GetProductInfo` so **price optimisation** and **regional pricing** can work.
> - **DevEx (checked 2026-11-28)**: 13+, at least **30,000 earned Robux**, verified email, DevEx portal account, W-9/W-8 tax form. **$0.0038 per earned Robux** standard (30,000 → $114); **$0.0054** for qualifying purchases by **US players verified 18+** in eligible games; balances earned before 5 Sep 2025 convert at **$0.0035** and cash out first. **One completed request per calendar month**.
> - Robux → dollars rough rule: of what a player pays for Robux, you keep about **20–30%** after the marketplace fee and DevEx (more with the US 18+ rate). Model with the formulas below.
> - **Creator Rewards** (from 24 Jul 2025) replaced engagement-based payouts: **5 Robux per Active Spender per day** who plays 10+ minutes as one of their first three games, plus **35%** of new users' first $100 if you bring them in. Rewards have a **60-day hold**.

## Use this note when
- You're setting or reviewing prices.
- You want to know what a game will actually pay out in money.
- You need the current DevEx rules.
- Read instead: [[Monetisation]] for revenue streams, ProcessReceipt and subscription code; [[Monetisation Policy, Safety and Age Rules]] for odds and paid random items; [[Dark Patterns and Ethical Monetization]] for ethics; [[Analytics, Live Ops and Events]] for economy tracking.

## Game pass vs developer product

| Question | Game pass | Developer product |
|---|---|---|
| Bought how often? | Once, owned forever | Any number of times |
| Typical items | VIP, 2× coins, auto-collect, extra slots, houses, characters, radio | Currency packs, boosts, revives, skip stage, spins, restocks |
| Code | Check `UserOwnsGamePassAsync` on the server (cache it); handle `PromptGamePassPurchaseFinished` | Grant only in `ProcessReceipt`, idempotent (purchase ID stored) |
| Refund/rollback risk | Low | Must be safe on retries and server crashes |
| Price optimisation | Supported | Supported |
| Regional pricing | Supported (since Apr 2025) | Supported |
| Gift/trade concerns | Usually not tradeable | If products create tradeable items, use the User Price Level API to stop regional arbitrage |
| Best for | Value that lasts, status | Repeat spending, convenience in the moment |

Rule: if it would feel unfair to make someone buy it twice, it's a pass. If its value is used up, it's a product.

Subscriptions (monthly perks) are a third option — see [[Monetisation]] for the two kinds (local-currency tiers or Robux from 49) and the rules. Price optimisation does **not** support subscriptions.

## Price points that sell

These bands are common practice across Roblox games (not official guidance); let price optimisation tune them.

| Band (Robux) | Role | Examples |
|---|---|---|
| 5–25 | Micro / impulse | Revive, skip stage, small boost |
| 49–99 | **First purchase** | Starter pack, trail, small currency pack, gravity coil |
| 99–199 | Core passes | 2× coins, auto-collect, extra pet slot |
| 199–399 | Premium passes | VIP, luck pass (odds rules), house, character |
| 499–999 | High value | Big currency pack, exclusive bundle |
| 1,000–2,500+ | "Whale" bundles | Everything bundle, top-tier pack |

Why these work:
- **Charm prices** (49, 99, 199, 399) are the Roblox norm; players are used to them.
- Robux are bought in packs, so many players hold a few hundred Robux at a time. Prices that fit inside a common pack (for example 400–500) see more impulse buys; prices just above a pack force a second purchase. Pack sizes change; **check the current Robux store**.
- **Price ladders**: every category should have a cheap, middle and big option. The big option makes the middle one look reasonable (anchoring) — keep it honest and deliver real value.
- **Value labels** ("+50% bonus coins", "Best value") help when true.

### Starter pack
- Shown **once** after the first meaningful moment (first upgrade or first rebirth), not at spawn.
- Cheap (49–99), clearly better value than anything else, contains something visible (a pet, a trail) and something useful (coins, a boost).
- Available for a limited time per player only if the timer is real and per-player — no fake countdowns.

### Scaling currency packs
Fixed packs ("1,000 coins") become worthless as players progress. Scale them: "**1 hour of your current income**" or "10× your best item's value", computed on the server at purchase time.

### What not to sell
- Power that ruins PvP fairness.
- Protection from other players (e.g. "can't be stolen from") — makes paying a requirement to play safely.
- The core loop itself (paywall in the first session).
- Paid random items without disclosed odds ([[Monetisation Policy, Safety and Age Rules]]).

## Regional pricing and price optimisation (Managed Pricing)

**Managed Pricing** (Creator Hub → Monetization) combines:
- **Regional pricing**: lower Robux prices in regions with lower purchasing power, so more players can buy. Live for passes (Apr 2025), avatar items (Jun 2025) and developer products.
- **Price optimisation**: Roblox splits users into test groups, shows each group a different price for the same item, measures conversion and **applies optimised prices only if they increase total revenue**.

Price optimisation facts (docs, checked 2026-11-28):
- Works for developer products and passes, **not subscriptions**.
- Needs enough sales to be meaningful — **in most cases at least 60,000 product sales over the previous 30 days**. Small games won't qualify yet.
- A test takes about **3 weeks**; you get an email; results show recommended increases/decreases per item and estimated long-term impact. You can apply them or stop (prices revert).
- Tests run automatically at least every **90 days** once enabled.
- You **can't change tested items' prices** while a test runs.
- Prices must be **scripted**: show them with `MarketplaceService:GetProductInfo()` / `GetDeveloperProductsAsync()` (passes use `Enum.InfoType.GamePass`, products `Enum.InfoType.Product`). Hard-coded "99 R$" labels can't be optimised. A **dynamic price check tool** lets you pin a fake economic location to check your UI shows regional prices.

### Your own experiments
**Creator Hub Experiments** run A/B tests on **config values** (via `ConfigService:GetConfigForPlayerAsync(player)`): pricing, starter pack contents, store visibility, onboarding.
- Up to 2 variants + control; duration **14–60 days**; release percentage and variant split.
- Default metrics: D1/D7 retention, playtime, ARPU, ARPPU, paying conversion, session time; up to 3 custom metrics from your analytics events.
- Early harm alerts at playtime −10%, ARPU −20%, paying conversion −20%.
- Use it for things price optimisation doesn't cover, e.g. "starter pack with a pet vs. with a boost".

## Creator Rewards (what replaced engagement/Premium payouts)

Engagement-Based Payouts (often called "Premium payouts") and the Creator Affiliate program were **discontinued and replaced by Creator Rewards**, live from **24 Jul 2025**. Roblox Premium itself is being replaced by **Roblox Plus** ($4.99/month, launched 30 Apr 2026).

| Reward | How you earn | Amount |
|---|---|---|
| **Daily Engagement** | An **Active Spender** plays your game 10+ minutes in a day and it's one of the first three games they launch that day | **5 Robux** per qualifying user per day |
| **Audience Expansion** | A **new or reactivated** user joins via your share link (or direct link/search as their first session) and plays 10+ minutes; your game averages **100+ DAU** for the next 60 days; you're ID-verified | **35%** of that user's first **$100** of qualifying purchases on Roblox in their first 60 days |

- **Active Spender**: spent at least **$9.99** on qualifying purchases (Robux, Premium/Plus, UGC subscriptions) in the past 60 days and wasn't new/reactivated in that period.
- Rewards are paid as Earned Robux with a **60-day holding period**.
- Daily Engagement needs no sign-up. Audience Expansion needs an ID-verified account in good standing.

Design implication: being one of a spender's **first three games of the day** is worth money. Daily return hooks (timers, offline growth, daily rewards) pay twice — through ranking and through rewards.

## DevEx: rates and eligibility (as of 2026-11-28)

| Item | Value |
|---|---|
| Minimum age | 13 |
| Minimum balance | **30,000 earned Robux** |
| Account | Roblox-verified email; valid DevEx portal account; compliance with Terms and Community Standards |
| Tax | IRS **W-9** (US taxpayers) or **W-8** (non-US) on file |
| Standard rate | **$0.0038 per earned Robux** (30,000 → $114; 100,000 → $380) |
| US 18+ rate | **$0.0054** for qualifying purchases (developer products, passes, subscriptions, private servers) by **US players verified 18+** (facial age estimation or ID) in eligible games |
| Legacy rate | **$0.0035** for Robux earned before **5 Sep 2025, 10:00 PT**; cashed out first |
| Frequency | **One completed request per calendar month** |
| Review time | About **10 business days** first time, about **5** for returning (plus bank transfer time) |
| First-time | Complete DevEx portal registration within **one week** of the invitation or the request is declined and refunded |
| Balance updates | Earned Robux can take up to 24 h to update after sales |

Not listed as requirements on the DevEx page (2026-11-28): Premium/Plus membership or general ID verification (but the full DevEx Terms apply, and Audience Expansion rewards need ID verification). Roblox announced **Roblox Wallet** (daily USD payouts for eligible US creators 18+, late 2026) at RDC 2026 — see [[Monetisation]]; not mentioned on the DevEx page.

**Earned vs purchased Robux**: only Robux you **earned** (sales, rewards) can be exchanged. Robux you bought can't.

## The maths

### Per sale
```
earned_robux   = price × creator_share          (creator_share = 0.70 for in-game Robux sales, per the economics docs, 2026-12-01)
usd_standard   = earned_robux × 0.0038
usd_us18       = earned_robux × 0.0054           (only for qualifying US 18+ purchases)
player_paid    ≈ price × usd_per_robux_bought    (≈ $0.010–0.0125 per Robux, depends on pack — unverified)
```

| Price | Earned (~70%) | Standard USD | US 18+ USD | What the player roughly paid |
|---|---|---|---|---|
| 25 | 17 | $0.06 | $0.09 | ~$0.25–0.31 |
| 99 | 69 | $0.26 | $0.37 | ~$0.99–1.24 |
| 199 | 139 | $0.53 | $0.75 | ~$1.99–2.49 |
| 399 | 279 | $1.06 | $1.51 | ~$3.99–4.99 |
| 999 | 699 | $2.66 | $3.77 | ~$9.99–12.49 |

So the developer's cash is roughly **20–27%** of what the player paid at the standard rate, and up to about 30–38% at the US 18+ rate (before your own taxes and costs). These are estimates — the exact creator share and Robux pack prices should be checked.

### Sales needed to reach the DevEx minimum
- 30,000 earned Robux ÷ 69 per 99-Robux pass ≈ **435 sales**.
- ÷ 279 per 399-Robux pass ≈ **108 sales**.

### Per-day model
```
gross_robux_per_day  = DAU × daily_payer_rate × avg_robux_per_payer
earned_per_day       = gross_robux_per_day × 0.70
rewards_per_day      = DAU × share_of_DAU_that_are_qualifying_active_spenders × 5
monthly_usd          ≈ (earned_per_day + rewards_per_day) × 30 × 0.0038
```

Benchmarks to sanity-check inputs: the GameAnalytics figures cited in [[Engagement Metrics and Benchmarks]] put the Roblox payer share around **3.8% of players per year**; daily payer rates are far lower than that. Use your own Creator Hub numbers as soon as you have them.

## Worked example

### Part 1 — Revenue estimate for a mid-sized simulator

Inputs (assumptions — replace with your data):
- **3,000 DAU**.
- **0.8%** of DAU buy something on a given day → 24 buyers/day.
- Average **180 Robux** per buyer per day.
- **4%** of DAU are Active Spenders who play 10+ minutes as one of their first three games → 120 qualifying users/day.
- 10% of sales qualify for the US 18+ rate.

Calculation:
1. Gross: 24 × 180 = **4,320 Robux/day** (ARPDAU ≈ 1.44 Robux).
2. Earned (70%): 4,320 × 0.70 = **3,024 Robux/day** → × 30 = **90,720 Robux/month**.
3. Standard DevEx: 90,720 × 0.0038 = **$344.74/month**.
4. With 10% at the US 18+ rate: 9,072 × 0.0054 = $48.99, plus 81,648 × 0.0038 = $310.26 → **$359.25/month**.
5. Creator Rewards Daily Engagement: 120 × 5 = 600 Robux/day → 18,000/month → **$68.40** (paid after the 60-day hold).
6. Total at standard rate: (90,720 + 18,000) × 0.0038 = 108,720 × 0.0038 ≈ **$413/month**, before taxes.

What moves the number most:
- Doubling the **daily payer rate** (better starter pack, better shop placement) doubles sales revenue.
- Raising **retention** raises DAU *and* the number of Active Spenders whose first three games include yours.
- A 20% price change usually matters less than either — let price optimisation handle it once you have the volume.

### Part 2 — Dynamic price labels (needed for price optimisation and regional pricing)

A client ModuleScript that fetches prices for passes and products once, caches them, and fills `TextLabel`s. The **grant** still happens on the server (pass check / ProcessReceipt); this only displays prices. No remotes involved — the client asks Roblox directly for public product info.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/PriceLabels (ModuleScript, used by client UI)
local MarketplaceService = game:GetService("MarketplaceService")

export type Kind = "GamePass" | "Product"

local PriceLabels = {}

local cache: { [string]: number? } = {}
local inFlight: { [string]: boolean } = {}

local function key(kind: Kind, id: number): string
	return `{kind}:{id}`
end

local function fetchPrice(kind: Kind, id: number): number?
	local infoType = if kind == "GamePass" then Enum.InfoType.GamePass else Enum.InfoType.Product
	for attempt = 1, 3 do
		local ok, info = pcall(function()
			-- Roblox has been adding *Async names for yielding calls; if Studio
			-- flags GetProductInfo as deprecated, switch to the suggested name.
			return MarketplaceService:GetProductInfo(id, infoType)
		end)
		if ok and typeof(info) == "table" then
			local price = (info :: { [string]: unknown }).PriceInRobux
			if typeof(price) == "number" then
				return price :: number
			end
			return nil -- not for sale
		end
		task.wait(attempt) -- 1 s, 2 s, 3 s
	end
	return nil
end

-- Returns the current price for this player (regional/optimised), or nil.
function PriceLabels.getPrice(kind: Kind, id: number): number?
	local k = key(kind, id)
	if cache[k] ~= nil then
		return cache[k]
	end
	while inFlight[k] do
		task.wait(0.1)
	end
	if cache[k] ~= nil then
		return cache[k]
	end
	inFlight[k] = true
	local price = fetchPrice(kind, id)
	cache[k] = price
	inFlight[k] = nil
	return price
end

-- Fills a label like "99" or "Offsale"; shows "..." while loading.
function PriceLabels.bind(label: TextLabel, kind: Kind, id: number)
	label.Text = "..."
	task.spawn(function()
		local price = PriceLabels.getPrice(kind, id)
		if label.Parent == nil then
			return
		end
		label.Text = if price then `{price}` else "Offsale"
	end)
end

return PriceLabels
```

Use it from a LocalScript:

```lua
--!strict
-- StarterPlayerScripts/ShopUI (LocalScript) — display only
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local PriceLabels = require(ReplicatedStorage.Shared.PriceLabels)

local gui = Players.LocalPlayer:WaitForChild("PlayerGui"):WaitForChild("Shop") :: ScreenGui
local vipPrice = gui:FindFirstChild("VIPPrice", true)
if vipPrice and vipPrice:IsA("TextLabel") then
	PriceLabels.bind(vipPrice, "GamePass", 0) -- YOUR_GAMEPASS_ID
end
```

Not run — check before use.

Then check with the **dynamic price check tool** that labels change when you pin another economic location.

## What great looks like

| Area | Quality bar |
|---|---|
| Catalogue | Every category has a cheap/mid/big option; every item says what it does in 3–5 words ("2× Coins forever"); no item a player would regret within a day |
| Display | All prices fetched with `GetProductInfo` (client-side so players see their regional/optimised price); "..." while loading; offsale items hidden |
| Timing | First offer appears after the first meaningful success, not at spawn; offers appear at the moment of need (out of lives → revive) and never more than once per moment |
| Grants | Passes checked on the server and cached; products granted only in an idempotent `ProcessReceipt`; purchase feedback (sound, VFX, toast) within a second |
| Fairness | No PvP power for money; paid random items show odds and respect `PolicyService`; no fake timers |
| Measurement | Funnel events for shop open → item view → prompt → purchase; economy events for every Robux-backed grant; reviewed weekly |
| Money model | A revenue sheet with your own DAU, payer rate and ARPPU, updated monthly; taxes and team payouts subtracted before "profit" |

## Code: server-computed scaling pack

The pack size is computed on the server at grant time, so it always matches the player's progress and can't be spoofed. The UI shows an estimate from a server-pushed attribute.

Not run — check before use. Plug `grant` into your `ProcessReceipt` handler ([[Monetisation]]).

```lua
--!strict
-- ServerScriptService/Economy/ScalingPacks.luau
local ScalingPacks = {}

export type Profile = { Coins: number, IncomePerSecond: number, ClaimedReceipts: { [string]: boolean } }

-- product id -> minutes of current income
local PACKS: { [number]: number } = {
	[0] = 10,    -- YOUR_SMALL_PACK_ID: 10 minutes of income
	[1] = 60,    -- YOUR_MEDIUM_PACK_ID: 1 hour
	[2] = 360,   -- YOUR_BIG_PACK_ID: 6 hours
}
local MIN_GRANT = 1_000 -- new players still get something worthwhile

function ScalingPacks.amountFor(productId: number, profile: Profile): number?
	local minutes = PACKS[productId]
	if not minutes then
		return nil
	end
	local income = math.max(0, profile.IncomePerSecond)
	return math.max(MIN_GRANT, math.floor(income * 60 * minutes))
end

-- Called from ProcessReceipt AFTER the receipt id was checked for idempotency.
function ScalingPacks.grant(productId: number, profile: Profile): boolean
	local amount = ScalingPacks.amountFor(productId, profile)
	if not amount then
		return false
	end
	profile.Coins += amount
	return true
end

-- Push estimates so the shop can show "≈ 1.2M coins".
function ScalingPacks.publishEstimates(player: Player, profile: Profile)
	for productId in PACKS do
		player:SetAttribute("PackEstimate_" .. productId, ScalingPacks.amountFor(productId, profile))
	end
end

return ScalingPacks
```

Compute `IncomePerSecond` from server state (owned upgrades), never from a client report, and cap it if boosts are active so a 2× boost doesn't make a 6-hour pack worth 12 hours.

## Code: shop funnel analytics

Not run — check before use. Uses `AnalyticsService` funnel and economy events (server side).

```lua
--!strict
-- ServerScriptService/Analytics/ShopFunnel.luau
local AnalyticsService = game:GetService("AnalyticsService")

local ShopFunnel = {}
local FUNNEL = "ShopPurchase"

-- step 1 shop opened, 2 item viewed, 3 prompt shown, 4 purchased
function ShopFunnel.step(player: Player, sessionId: string, step: number, stepName: string, itemSku: string?)
	pcall(function()
		AnalyticsService:LogFunnelStepEvent(player, FUNNEL, sessionId, step, stepName, {
			[Enum.AnalyticsCustomFieldKeys.CustomField01.Name] = itemSku or "none",
		})
	end)
end

-- After a Robux purchase grants soft currency
function ShopFunnel.economy(player: Player, currency: string, amount: number, balanceAfter: number, sku: string)
	pcall(function()
		AnalyticsService:LogEconomyEvent(player, Enum.AnalyticsEconomyFlowType.Source, currency,
			amount, balanceAfter, Enum.AnalyticsEconomyTransactionType.IAP.Name, sku)
	end)
end

return ShopFunnel
```

Steps 1–3 arrive from the client as "intent" remotes (rate-limited, validated: `step` must be 1–3, `sessionId` a short string); step 4 is logged only from `ProcessReceipt`/the pass-purchase handler. Check custom-field usage against the AnalyticsService reference; see [[Analytics, Live Ops and Events]].

## Code: revenue model calculator (CLI)

A small Python script so the model is a file you can version and rerun with real Creator Hub numbers.

Not run — check before use. Python 3.10+, standard library.

```python
#!/usr/bin/env python3
"""robux_model.py — monthly revenue estimate for a Roblox game (estimates, not advice)."""
import argparse

p = argparse.ArgumentParser()
p.add_argument("--dau", type=float, required=True)
p.add_argument("--payer-rate", type=float, default=0.008, help="share of DAU buying per day")
p.add_argument("--arppu", type=float, default=180, help="Robux per paying user per day")
p.add_argument("--active-spender-share", type=float, default=0.04)
p.add_argument("--us18-share", type=float, default=0.10, help="share of sales at the US 18+ rate")
p.add_argument("--creator-share", type=float, default=0.70)
p.add_argument("--rate", type=float, default=0.0038)
p.add_argument("--rate-us18", type=float, default=0.0054)
a = p.parse_args()

gross = a.dau * a.payer_rate * a.arppu * 30
earned = gross * a.creator_share
usd_sales = earned * (1 - a.us18_share) * a.rate + earned * a.us18_share * a.rate_us18
rewards = a.dau * a.active_spender_share * 5 * 30
usd_rewards = rewards * a.rate
print(f"Gross Robux/month:  {gross:,.0f}")
print(f"Earned Robux/month: {earned:,.0f} (+{rewards:,.0f} Creator Rewards, paid after 60 days)")
print(f"USD/month before tax: ${usd_sales + usd_rewards:,.2f}  (sales ${usd_sales:,.2f}, rewards ${usd_rewards:,.2f})")
```

`python robux_model.py --dau 3000` reproduces Part 1 of the worked example (about $428 with the 10% US 18+ share and rewards).

## Tax and paperwork (not advice)

DevEx money is income. Rules differ; check with a qualified adviser.

| Region | What usually applies |
|---|---|
| US | W-9 on file with DevEx; earnings reported on a 1099 form when thresholds are met; self-employment tax may apply |
| UK | W-8BEN with DevEx; income declared via Self Assessment if above the £1,000 trading allowance (check current HMRC figures) |
| EU | W-8BEN with DevEx; national rules on self-employed or hobby income; VAT normally not charged by the creator because Roblox sells to players |
| Under 18 | A parent/guardian usually handles accounts and filings |

Keep a record of each DevEx payout, the rate it was paid at, and any payments to team members (group payouts or outside payments).

## Second worked example: a small obby

"Lava Steps" has **400 DAU**, mostly under-13 players, 60 stages.

1. **Catalogue:** Skip Stage product (15 Robux, shown only after 3 deaths on a stage), Gravity Coil pass (79), Speed Coil pass (79), Rainbow Trail pass (49), VIP pass (199: chat tag, trail colour, 2× checkpoints saved per slot), small "support the dev" product (25) with a thank-you badge.
2. **No paid random items**, so no odds rules to manage.
3. **Estimate:** 400 DAU × 1.2% payers × 40 Robux ≈ 192 Robux/day gross → 134 earned → ~4,000/month → **$15/month** standard rate. Creator Rewards are small (few Active Spenders in this audience).
4. **Lesson:** at this size money comes from **growth**, not prices. Spend effort on retention and thumbnails ([[Thumbnails, Icons and the Game Page]]) before tweaking the shop; reaching DevEx's 30,000 earned Robux takes about 7–8 months at this rate.
5. **When DAU reaches ~5,000**, add a seasonal trail pack and a 2× checkpoints pass, then run an Experiment on Skip Stage price (15 vs 25).

## Common AI mistakes
- **Hard-coding "99 R$" in UI.** Breaks regional pricing and price optimisation.
- **Calling `GetProductInfo` on the server for display.** The server sees its own price context; fetch on the client so each player sees their personalised price.
- **Granting product rewards in `PromptProductPurchaseFinished`.** Only `ProcessReceipt` is authoritative.
- **Treating 1 Robux = $0.01 for creators.** Creators get about 70% of the Robux and $0.0038 per earned Robux.
- **Fixed currency packs** that become worthless after an hour. Scale with progress.
- **Fake "limited time" countdowns** that reset every session. Dark pattern; also risks policy trouble.
- **Pricing PvP power.** Damages retention and fairness.

## Checklist
- [ ] Each item is the right type (pass for permanent, product for repeatable)
- [ ] Every category has a cheap, middle and big option
- [ ] First purchase option at 49–99 Robux, shown after the first meaningful moment
- [ ] Currency packs scale with progress
- [ ] No hard-coded prices in UI; `GetProductInfo` used everywhere
- [ ] Managed Pricing (regional + optimisation) considered; User Price Level API if gifting/trading
- [ ] ProcessReceipt idempotent ([[Monetisation]])
- [ ] Odds shown for any paid random item; PolicyService gating
- [ ] Revenue model filled with your own DAU, payer rate and spend
- [ ] DevEx prerequisites ready: verified email, tax form, 30,000 earned Robux

## Pitfalls

| Pitfall | Fix |
|---|---|
| "99 R$" typed into a TextLabel | Fetch prices with `GetProductInfo` |
| Selling permanent perks as products | Use passes; players hate re-buying |
| Granting products outside ProcessReceipt | Grant only in ProcessReceipt, idempotently |
| Expecting DevEx from bought Robux | Only earned Robux can be exchanged |
| Planning cash flow on immediate payouts | Creator Rewards hold 60 days; DevEx once per month with review time |
| Prices that sit just above common Robux packs | Check current pack sizes |
| Pay-to-win in PvP | Cosmetics and convenience |
| Raising prices without data | Use price optimisation or Experiments |
| Forgetting legacy-rate Robux cash out first | Expect $0.0035 on pre-5 Sep 2025 balances |
| Treating estimates as income | Model ranges; taxes and team payouts come after |

## FAQ

**How much is 1 Robux worth in dollars for developers?**
$0.0038 per earned Robux at the standard DevEx rate (as of 2026-11-28); $0.0054 for qualifying US 18+ purchases; $0.0035 for Robux earned before 5 Sep 2025.

**How much do I keep from a 100 Robux sale?**
About 70 Robux — Roblox's economics page (checked 2026-12-01) says creators generally earn 70% of what they sell for Robux in their own game — which is about $0.27 at the standard rate.

**What do I need to cash out?**
Age 13+, 30,000 earned Robux, verified email, DevEx portal account, a W-9 or W-8 tax form, and compliance with the Terms. One completed request per month.

**Do I need Premium or Plus for DevEx?**
The DevEx page (2026-11-28) doesn't list it. Plus/Premium (or a fee) is needed for publishing to all ages, which is a different requirement.

**Game pass or developer product for "2× coins for 30 minutes"?**
Developer product (it's used up). Permanent 2× is a pass.

**Can I change prices whenever I want?**
Yes, except items in an active price optimisation test. Subscription prices have their own rules ([[Monetisation]]).

**Is my game big enough for price optimisation?**
The docs say most tests need at least 60,000 product sales in the previous 30 days. Smaller games can use Experiments with configs.

**What happened to Premium Payouts?**
Engagement-based payouts were replaced by Creator Rewards on 24 Jul 2025: 5 Robux per qualifying Active Spender per day, plus Audience Expansion for bringing new users.

**What are good first prices for a new game?**
A 49–99 starter pack, 99–199 core passes, a 399 VIP, and currency packs at 25 / 99 / 499 / 999. Adjust with data.

## Unverified / changes fast
- 70% creator share for in-game Robux sales — confirmed on the economics page (2026-12-01); Avatar Marketplace items use a different split (30% to the game where sold).
- Promoted on-sale passes must be priced above 49 and below 801 Robux (game passes page, 2026-12-01); no general min/max stated.
- UK trading allowance and US 1099 thresholds — check current figures with HMRC / IRS.
- **USD per bought Robux** ($0.010–0.0125) depends on pack size, platform and Plus discounts — **unverified**; check the Robux store.
- Whether Plus member discounts (10–20%) reduce the creator's earned Robux — **unverified**.
- Price bands are community practice.
- Roblox Wallet details and any change to DevEx in 2027 — see [[Monetisation]].
- Whether `GetProductInfo` has an `Async` replacement in late 2026 — check the API reference.

## Real-world references
- [[Monetisation]] — revenue streams, ProcessReceipt, pass checks, subscriptions, ads
- [[Monetisation Policy, Safety and Age Rules]] — odds rules and PolicyService
- [[Engagement Metrics and Benchmarks]] — payer share and retention benchmarks
- [[Dark Patterns and Ethical Monetization]] — what not to do
- Study the shop tabs of the current top 10 games: count items per band and note the cheapest first offer.

## Sources
- https://create.roblox.com/docs/production/monetization/developer-exchange — eligibility, $0.0038 / $0.0054 / $0.0035, monthly limit, review times (checked 2026-11)
- https://create.roblox.com/docs/production/monetization/price-optimization — 60,000 sales, ~3 weeks, 90 days, scripted prices, no subscriptions (checked 2026-11)
- https://create.roblox.com/docs/th-th/production/experiments — Experiments, ConfigService, metrics, 14–60 days, harm thresholds (checked 2026-11)
- https://create.roblox.com/docs/creator-rewards — Daily Engagement 5 Robux, Active Spender $9.99, Audience Expansion 35%, 60-day hold (checked 2026-11)
- https://create.roblox.com/docs/production/monetization/game-passes — pass icon spec; client-side `GetProductInfo` for personalised prices; promoted pass price range 50–800 (checked 2026-12-01)
- https://create.roblox.com/docs/production/monetization/economics — creators generally earn 70% of in-game Robux sales (search summary, checked 2026-12-01)
- https://devforum.roblox.com/t/introducing-roblox-plus/4567894 — Roblox Plus $4.99/month, replacing Premium (search result, 2026-11)
- Regional pricing dates and Managed Pricing: [[Monetisation]] (its sources, checked 2026-11-28)

## Related
- [[Roblox Development MOC]]
- [[Monetisation]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]
- [[Analytics, Live Ops and Events]]
- [[Thumbnails, Icons and the Game Page]]
- [[Dark Patterns and Ethical Monetization]]
