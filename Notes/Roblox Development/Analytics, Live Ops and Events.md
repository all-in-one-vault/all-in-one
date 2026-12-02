---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [roblox, analytics, liveops, events]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Measuring and running a live Roblox game: AnalyticsService custom, economy and funnel events (exact calls and limits), which Creator Hub dashboards to watch, plus code for promo codes, server-synced timed events, update shutdowns and a weekly live-ops calendar."
use-when: ["adding analytics to a Roblox game before launch", "finding where new players drop off", "tracking a currency economy (sources and sinks)", "running weekly updates, limited-time events or promo codes", "pushing an update without kicking everyone at once"]
stack: [roblox, luau, analyticsservice]
level: intermediate
---

# Analytics, Live Ops and Events

> [!summary] TL;DR
> - All `AnalyticsService` events are **server-only and published-games-only** (nothing from the client or Studio). Data is aggregated daily — charts can take up to 24 h.
> - Log three things from day one: the **onboarding funnel** (`LogOnboardingFunnelStepEvent`), the **economy** (`LogEconomyEvent` sources and sinks), and a few **custom events** (`LogCustomEvent`, max 100 per game).
> - Discovery now ranks on 28-day retention and per-user engagement ([[Discovery and the Algorithm]]), so your funnel and D1/D7 retention are the numbers that matter.
> - Live ops = weekly updates + limited-time content + events everyone sees at the same time. Use `workspace:GetServerTimeNow()` so all servers agree on event start/end.
> - Ship updates with Creator Hub **Server management → Restart Servers** ("outdated versions only" + a 1–60 min delay; players are moved automatically) and a `BindToClose` that saves ([[Places, Teleports and Server Management]]).
> - Change live values without publishing via **Configs** (`ConfigService` + `ConfigSnapshot`) or a DataStore config key; A/B test with Creator Hub **Experiments**.

## Use this note when
- You are about to launch and want data from the first player.
- Retention or revenue dropped and you need to know where.
- You're planning events, codes, seasons or a weekly update rhythm.
- Read instead: [[Engagement Metrics and Benchmarks]] and [[Retention Mechanics That Work]] for general benchmarks and retention design; [[Monetisation]] for revenue mechanics.

## AnalyticsService: what to call

### Funnel events

| Call (parameter order from docs examples) | Use |
|---|---|
| `AnalyticsService:LogOnboardingFunnelStepEvent(player, step, stepName)` | One-time first-session funnel (joined → tutorial → first upgrade...) |
| `AnalyticsService:LogFunnelStepEvent(player, funnelName, funnelSessionId, step, stepName)` | Recurring funnels (shop visit → item viewed → purchased) |

Rules from the docs:
- Up to **10 funnels** get dashboard tabs. A step expires after **180 days** without events.
- `funnelSessionId`: not needed for one-time funnels; use `HttpService:GenerateGUID()` per shop visit; use `"<userId>-<itemId>"` for multi-session paths (upgrading one item). Only the **10 most recent** session IDs per user per funnel are tracked.
- Only the first occurrence of a step counts; repeats still count against rate limits. Skipped steps are auto-completed.
- Validate any step number that came from a client.

### Economy events

`AnalyticsService:LogEconomyEvent(player, flowType, currencyName, amount, endingBalance, transactionType, itemSku?)`

| `Enum.AnalyticsEconomyFlowType` | `Enum.AnalyticsEconomyTransactionType` |
|---|---|
| `Source` (currency in) | `IAP` (Robux purchase, source), `TimedReward` (source), `Onboarding` (source) |
| `Sink` (currency out) | `Shop` (either), `Gameplay` (either), `ContextualPurchase` (sink) |

- Pass the transaction type as `Enum.AnalyticsEconomyTransactionType.Shop.Name`; custom strings also work.
- `amount` is always positive; sinks show as negative automatically.
- Dashboards chart up to **5 currencies**. Give an `itemSku` so the sources/sinks table isn't "N/A".

### Custom events

`AnalyticsService:LogCustomEvent(player, eventName, value?)` — counters if no value. Max **100 custom events** per game; event names have tight cardinality limits (never put user IDs or random strings in names). Batch values (one call with `value = 10`) to stay under rate limits.

### Progression events (unverified signatures)
`LogProgressionStartEvent`, `LogProgressionCompleteEvent`, `LogProgressionFailEvent` (path name, level number, level name) exist for level-based games — **verify signatures** on the AnalyticsService reference before use. Custom fields (up to 3 per event via `Enum.AnalyticsCustomFieldKeys.CustomField01`…`03`) are also **unverified**.

### Full method list (AnalyticsService reference, re-checked 2026-11-28)

The progression signatures above are now **confirmed**; every current method also takes an optional trailing `customFields` dictionary.

| Method | Signature |
|---|---|
| `LogOnboardingFunnelStepEvent` | `(player, step: number, stepName: string, customFields?)` |
| `LogFunnelStepEvent` | `(player, funnelName: string, funnelSessionId: string, step: number = 1, stepName: string, customFields?)` |
| `LogEconomyEvent` | `(player, flowType: Enum.AnalyticsEconomyFlowType, currencyType: string, amount: number, endingBalance: number, transactionType: string, itemSku: string, customFields?)` |
| `LogCustomEvent` | `(player, eventName: string, value: number = 1, customFields?)` |
| `LogProgressionStartEvent` / `LogProgressionCompleteEvent` / `LogProgressionFailEvent` | `(player, progressionPathName: string, level: number, levelName: string, customFields?)` |
| `LogProgressionEvent` | `(player, progressionPathName: string, status: Enum.AnalyticsProgressionType, level: number, levelName: string, customFields?)` — one call with the status as an enum |
| `LogJourneyEvent` | `(player, journeyName: string, nodeName: string, journeySessionId: string, customFields?)` — newer; for non-linear paths (which menus players move through) |
| `GetPlayerSegmentsAsync` | `(player) -> Dictionary` — yields; returns the segments Roblox has placed the player in. The exact keys returned are **unverified** — print it on a test place before relying on it |

**Deprecated — don't use:** the `ApiKey` property, `FireCustomEvent`, `FireEvent`, `FireInGameEconomyEvent`, `FireLogEvent`, `FirePlayerProgressionEvent`. Old tutorials and free models still call these; replace them with the `Log…` methods.

**Custom fields:** the docs examples key the dictionary with `Enum.AnalyticsCustomFieldKeys.CustomField01.Name` (…`02`, `03`) — up to three breakdown dimensions such as platform or zone. The reference page fetched 2026-11-28 types it only as `Dictionary`, so the enum key names stay **unverified**. Keep custom-field values low-cardinality too (`"Mobile"`, `"Zone2"`, never a UserId).

## Code: a small Analytics wrapper

Batches click income so you don't send thousands of events, and guards against Studio.

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/Services/AnalyticsWrapper.luau
local AnalyticsService = game:GetService("AnalyticsService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")

local ENABLED = not RunService:IsStudio()
local FLUSH_EVERY = 60

type Pending = { amount: number, balance: number }
local pendingClicks: { [Player]: Pending } = {}

local Analytics = {}

function Analytics.funnel(player: Player, step: number, name: string)
	if ENABLED then
		pcall(AnalyticsService.LogOnboardingFunnelStepEvent, AnalyticsService, player, step, name)
	end
end

function Analytics.sink(player: Player, currency: string, amount: number, balance: number, sku: string)
	if ENABLED and amount > 0 then
		pcall(function()
			AnalyticsService:LogEconomyEvent(
				player,
				Enum.AnalyticsEconomyFlowType.Sink,
				currency,
				amount,
				balance,
				Enum.AnalyticsEconomyTransactionType.Shop.Name,
				sku
			)
		end)
	end
end

-- Many tiny sources are summed and logged once a minute.
function Analytics.clickIncome(player: Player, amount: number, balance: number)
	local p = pendingClicks[player]
	if p then
		p.amount += amount
		p.balance = balance
	else
		pendingClicks[player] = { amount = amount, balance = balance }
	end
end

local function flush(player: Player)
	local p = pendingClicks[player]
	pendingClicks[player] = nil
	if ENABLED and p and p.amount > 0 then
		pcall(function()
			AnalyticsService:LogEconomyEvent(
				player,
				Enum.AnalyticsEconomyFlowType.Source,
				"Coins",
				p.amount,
				p.balance,
				Enum.AnalyticsEconomyTransactionType.Gameplay.Name,
				"Click"
			)
		end)
	end
end

function Analytics:Start()
	Players.PlayerRemoving:Connect(flush)
	task.spawn(function()
		while true do
			task.wait(FLUSH_EVERY)
			for _, player in Players:GetPlayers() do
				flush(player)
			end
		end
	end)
end

return Analytics
```

## Designing your onboarding funnel

Pick 6–10 steps that a successful first session passes through, in order. Example for a simulator:

| Step | Name | Healthy sign |
|---|---|---|
| 1 | Joined | 100% |
| 2 | Loaded (data + UI ready) | > 95% (lower = load time or crash problem) |
| 3 | First click / first action | > 90% |
| 4 | First upgrade bought | > 70% |
| 5 | First egg hatched | > 50% |
| 6 | Reached zone 2 | > 35% |
| 7 | First rebirth | > 15% |

These percentages are illustrative targets, not Roblox benchmarks (**unverified**). The biggest single drop is where you work next. Fix order: load time → clarity of the first goal → reward speed.

## Creator Hub dashboards to watch

| Dashboard | Question it answers |
|---|---|
| **Acquisition → Home Recommendations** | Are we getting impressions; what's play-through rate? |
| **Retention** | D1 / D7 / D30 by cohort; did the update help? |
| **Engagement** | Session length, sessions per user, playtime per user |
| **Monetization** | Revenue, paying users, ARPDAU, product breakdown |
| **Economy** | Sources vs sinks per currency (needs economy events) |
| **Funnels** | Onboarding and custom funnel drop-off |
| **Performance** | Client crash rate, memory, FPS, CPU time by category (July 2026) |
| **Data Stores Observability** | DataStore usage vs limits |

Compare **cohorts before and after an update**, not daily totals (weekend traffic is ~50% higher than weekdays per 2026 chart data in [[Trending Genres and Top Games 2025-2026]]).

## Live ops: what to run

| Cadence | Content | Example |
|---|---|---|
| Weekly | New pet/egg, zone, or item set; balance fixes | Grow a Garden's co-developer said weekly updates are standard |
| Weekend | 2× coins or luck event (server-wide, timed) | "2× Luck Saturday" |
| Monthly | Season / battle pass / limited egg | Holiday egg with exclusive pets |
| Ad hoc | **Admin abuse** event (developer joins and spawns rewards), codes on social media | Codes at like-milestones |
| Yearly | Halloween, winter, anniversary | Survival games spiked in Oct 2026 Halloween events |

Remember the 2026 rules: luck boosts that can be bought with Robux need numeric disclosure and live-updating odds ([[Monetisation Policy, Safety and Age Rules]]); off-platform links (Discord/X) can't be shown in-game, so announce codes in the game description/Group and in-game UI.

## Code: synced timed events

Every server computes the same active event from shared time, so no cross-server messaging is needed.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/EventSchedule.luau (pure; client and server can both use it)
export type GameEvent = { id: string, name: string, startsAt: number, endsAt: number, coinMultiplier: number }

local EVENTS: { GameEvent } = {
	-- Unix times (UTC). 2026-11-28 18:00 to 2026-11-29 18:00
	{ id = "luck_weekend_1", name = "2x Coins Weekend", startsAt = 1795888800, endsAt = 1795975200, coinMultiplier = 2 },
}

local EventSchedule = {}

function EventSchedule.active(now: number): GameEvent?
	for _, e in EVENTS do
		if now >= e.startsAt and now < e.endsAt then
			return e
		end
	end
	return nil
end

function EventSchedule.nextEvent(now: number): GameEvent?
	local best: GameEvent? = nil
	for _, e in EVENTS do
		if e.startsAt > now and (best == nil or e.startsAt < best.startsAt) then
			best = e
		end
	end
	return best
end

return EventSchedule
```

Use `workspace:GetServerTimeNow()` (synced between server and clients) as `now` on both sides, so the client countdown matches the server. Double-check your Unix timestamps with a converter before shipping — the example values are illustrative.

For events that must start **on command** (admin abuse), publish on MessagingService topic `"LiveEvent"` with `{ id, startsAt = GetServerTimeNow() + 10 }`, and have each server schedule it ([[MemoryStore and MessagingService]]).

## Code: promo codes

Not run — check before use.

```lua
--!strict
-- ServerScriptService/Server/Services/CodesService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Remotes = require(ReplicatedStorage.Shared.Net.Remotes)
local RateLimit = require(ReplicatedStorage.Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

type CodeDef = { coins: number, expiresAt: number? }

-- Server-only list. Keys are UPPERCASE.
local CODES: { [string]: CodeDef } = {
	RELEASE = { coins = 500 },
	THANKS10K = { coins = 2_500, expiresAt = 1798761600 }, -- 2027-01-01 00:00 UTC
}

local CodesService = {}

function CodesService:Start()
	local redeem = Remotes.event("RedeemCode")
	local reply = Remotes.event("RedeemResult")
	local limiter = RateLimit.new(0.5, 3) -- one try per 2 s, burst 3

	redeem.OnServerEvent:Connect(function(player: Player, raw: unknown)
		if not limiter.allow(player) then
			return
		end
		if typeof(raw) ~= "string" or #raw > 24 then
			return
		end
		local code = string.upper((string.gsub(raw, "%s", "")))
		local def = CODES[code]
		local data = PlayerData.get(player) :: any
		if not def or not data then
			reply:FireClient(player, false, "Invalid")
			return
		end
		if def.expiresAt and workspace:GetServerTimeNow() > def.expiresAt then
			reply:FireClient(player, false, "Expired")
			return
		end
		data.RedeemedCodes = data.RedeemedCodes or {}
		if data.RedeemedCodes[code] then
			reply:FireClient(player, false, "AlreadyUsed")
			return
		end
		data.RedeemedCodes[code] = os.time()
		PlayerData.addCoins(player, def.coins)
		reply:FireClient(player, true, def.coins)
	end)
end

return CodesService
```

Add `RedeemedCodes = {}` to the profile template so `Reconcile` creates it.

## Shipping updates without wrecking sessions

1. Test on a separate test universe (or a private server of the live place), then publish.
2. Creator Hub → *Configurations → Server management* → **Restart Servers** with "Restart only servers with outdated versions" and a delay (1–60 min). Matchmaking to marked servers stops; remaining players are teleported to updated servers automatically, grouped by old server; servers receive `DataModel.ServerRestartScheduled` so you can show a notice and stop new rounds (details and code in [[Places, Teleports and Server Management]], from the Server management announcement of Sep 2025).
3. In `BindToClose`: let ProfileStore save. Custom soft-shutdown scripts still work but are mostly unnecessary now. Keep shutdown work under ~30 s.
4. Watch Retention and Performance dashboards for 48 h; keep a rollback version ready (Creator Hub version history).

## Experience notifications and re-engagement
- **Experience notifications** (checked 2026-12-01): `ExperienceNotificationService:CanPromptOptInAsync()` then `PromptOptIn()` in-game; send with the `OpenCloud.V2.UserNotification` package or the Open Cloud API using a notification string (max 99 characters) and type `MOMENT`. Limits: players 13+ only, one notification per user per day per experience, 100+ visits needed, re-prompt only after 30 days, content must be personal and actionable, and opting in can't be required to play. Full rules and code in [[Building a Roblox Community - Groups, Discord and Update Cadence]].
- RDC 2026: developer push notifications for async turn-based play (late 2026) — rollout **unverified**.

## A four-week live-ops calendar (example)

A solo dev can sustain this; adjust to your content pipeline. Times in UTC. Pick slots from your own concurrency graph: European evenings fall around 17:00–21:00 UTC, US afternoons/evenings around 20:00–03:00 UTC, and Brazil/LatAm and Southeast Asia have their own peaks — check the audience-by-country data in Creator Hub.

| Week | Mon–Thu | Fri 18:00 UTC | Sat–Sun | Measure afterwards |
|---|---|---|---|---|
| 1 | Build new egg + 3 pets | Publish update; code `WEEK1` | 2× Coins weekend | D1 of Friday's new players vs last week |
| 2 | Balance fixes from economy dashboard | Small QoL update | 2× Luck Saturday (odds shown live) | Hatches per DAU; luck event lift |
| 3 | New zone | Publish update + code at like milestone | Admin abuse hour Sat 19:00 UTC (announced in-game 48 h before) | Concurrent peak vs normal Saturday |
| 4 | Limited egg (14-day window) | Publish | Normal weekend | Revenue per DAU during limited window; did retention dip after it ended? |

Rules that keep this sane: one variable per update when you can (so the dashboard tells you what worked), never ship on the same day as a big event starts, and keep a "kill switch" for every timed event (a server-side flag in config that disables it without a code change).

### A/B tests and segments

For the game page, Roblox's **thumbnail personalisation** tests 2–5 thumbnails automatically (no official icon test) — see [[Thumbnails, Icons and the Game Page]]. For in-game tests, Creator Hub **Experiments** run A/B tests on config values read with `ConfigService:GetConfigForPlayerAsync(player)`: up to 2 variants + control, 14–60 days, default metrics (D1/D7, playtime, ARPU, ARPPU, paying conversion) plus up to 3 custom metrics, and early harm alerts ([[Pricing Robux Products and DevEx Maths]]). If you build your own: assign `variant = userId % 2`, store it in the profile, pass it as a custom field, compare funnels by variant, and run for at least 7 days. `GetPlayerSegmentsAsync` may give Roblox-defined segments — return shape **unverified**.

## Worked example

Instrument the simulator from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] end to end and add a **server-synced 2× Coins weekend** that feeds into the economy maths. All logging happens on the server, through one wrapper, with one call per meaningful event.

### Step 1 — Extend the wrapper with progression and recurring funnels

Not run — check before use.

```lua
--!strict
-- server/Services/AnalyticsWrapper.luau (additions to the module above)
local HttpService = game:GetService("HttpService")

local shopSessions: { [Player]: string } = {}
local onboarded: { [Player]: { [number]: true } } = {}

-- Onboarding: remember which steps this session already logged, so repeated
-- actions (every upgrade after the first) don't burn the rate limit.
function Analytics.onboardOnce(player: Player, step: number, name: string)
	local done = onboarded[player]
	if not done then
		done = {}
		onboarded[player] = done
	end
	if done[step] then
		return
	end
	done[step] = true
	Analytics.funnel(player, step, name)
end

-- Rebirths as a progression path: level = rebirth number.
function Analytics.rebirth(player: Player, newRebirths: number)
	if ENABLED then
		pcall(function()
			AnalyticsService:LogProgressionCompleteEvent(player, "Rebirth", newRebirths, `Rebirth {newRebirths}`)
		end)
	end
end

-- Recurring egg-shop funnel: one session id per shop visit.
function Analytics.shopStep(player: Player, step: number, stepName: string)
	if not ENABLED then
		return
	end
	if step == 1 or shopSessions[player] == nil then
		shopSessions[player] = HttpService:GenerateGUID(false)
	end
	local sessionId = shopSessions[player] :: string
	pcall(function()
		AnalyticsService:LogFunnelStepEvent(player, "EggShop", sessionId, step, stepName)
	end)
end

-- call from the existing Players.PlayerRemoving handler:
function Analytics.forget(player: Player)
	shopSessions[player] = nil
	onboarded[player] = nil
end
```

### Step 2 — Call it from the services (server only)

| Where | Call |
|---|---|
| `PlayerDataService` after the profile loads | `Analytics.onboardOnce(player, 1, "Joined")`, then `(player, 2, "DataLoaded")` |
| `ClickService` after `addCoins` | `Analytics.onboardOnce(player, 3, "FirstClick")` and `Analytics.clickIncome(player, value, data.Coins)` |
| `UpgradeService` after a successful buy | `Analytics.onboardOnce(player, 4, "FirstUpgrade")`, `Analytics.sink(player, "Coins", cost, data.Coins, "Upgrade_" .. id)` |
| `EggService` after a hatch | `Analytics.onboardOnce(player, 5, "FirstHatch")`, `Analytics.sink(player, "Coins", egg.price, data.Coins, "Egg_" .. eggId)`, `Analytics.shopStep(player, 3, "Hatched")` |
| `UpgradeService` rebirth | `Analytics.onboardOnce(player, 7, "FirstRebirth")`, `Analytics.rebirth(player, data.Rebirths)` |

Upgrade and egg IDs go in the **SKU**, never in an event name — there are only two upgrades and a handful of eggs, so the SKU list stays small.

### Step 3 — Shop funnel steps from the client, validated

Opening the shop UI is a client action, so the client reports it — and the server treats it as untrusted input.

Not run — check before use.

```lua
--!strict
-- server/Services/ShopFunnelService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local Analytics = require(script.Parent.AnalyticsWrapper)

-- Only steps 1 and 2 may come from the client; step 3 (Hatched) is logged by EggService.
local CLIENT_STEPS: { [number]: string } = { [1] = "OpenedShop", [2] = "ViewedEgg" }

local ShopFunnelService = {}

function ShopFunnelService:Start()
	local remote = Remotes.event("ShopFunnel")
	local limiter = RateLimit.new(1, 4)
	local checkStep = Guard.oneOf(CLIENT_STEPS)
	remote.OnServerEvent:Connect(function(player: Player, rawStep: unknown)
		if not limiter.allow(player) then
			return
		end
		local ok, step = checkStep(rawStep)
		if ok and step then
			Analytics.shopStep(player, step, CLIENT_STEPS[step])
		end
	end)
end

return ShopFunnelService
```

### Step 4 — Feed the timed event into the economy

Use the `EventSchedule` module above with server-synced time so the client countdown and the server multiplier agree. Keep `Economy` pure: pass the multiplier in.

Not run — check before use.

```lua
--!strict
-- server/Services/EventService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local EventSchedule = require(ReplicatedStorage.Shared.EventSchedule)

local KILL_SWITCH = false -- flip to true and publish to stop an event early

local EventService = {}

function EventService.coinMultiplier(): number
	if KILL_SWITCH then
		return 1
	end
	local e = EventSchedule.active(workspace:GetServerTimeNow())
	return if e then e.coinMultiplier else 1
end

function EventService:Start()
	-- Publish the active event id for UI (client computes its own countdown from the same schedule).
	task.spawn(function()
		while true do
			local e = if KILL_SWITCH then nil else EventSchedule.active(workspace:GetServerTimeNow())
			workspace:SetAttribute("ActiveEvent", if e then e.id else "")
			task.wait(5)
		end
	end)
end

return EventService
```

In `ClickService`, award `math.floor(Economy.clickValue(data) * EventService.coinMultiplier())`. Log event-time income with a custom field or SKU (`"Click_Event"`) so the economy dashboard shows how much the weekend inflated the coin supply.

### Step 5 — Read the results after 7 days

1. **Funnels → Onboarding:** find the biggest drop between adjacent steps; that's next week's work.
2. **Funnels → EggShop:** OpenedShop → ViewedEgg → Hatched conversion. A drop at ViewedEgg usually means prices are too high for where players are.
3. **Economy:** sources vs sinks for Coins. If sources outgrow sinks week over week, add a sink (new egg tier, rebirth cost) rather than cutting income.
4. **Progression → Rebirth:** time-to-first-rebirth; the walkthrough's target is 10–20 minutes.
5. Compare the event weekend's D1 retention cohort with the previous weekend's.

## What great looks like (a live game's ops)

| Area | Quality bar |
|---|---|
| Instrumentation | Onboarding funnel, economy sources/sinks per currency, shop funnel and a handful of custom events live on day 0; all server-side; build id logged |
| Review rhythm | Daily during launch week, weekly after: funnel drop, D1/D7 by cohort, sources vs sinks, revenue per DAU, crash rate |
| Cadence | Same update slot every week; every update has a dated log, an in-game "What's new", and one measurable goal |
| Events | Every timed event: schedule from shared time, a kill switch (Configs or flag), announced 24–48 h ahead in-game, a post-event metric check |
| Releases | Test universe first; publish all places together; restart outdated servers with a delay; rollback version noted; 48 h watch |
| Economy health | Sources/sinks ratio tracked weekly; inflation answered with new sinks, not by cutting income |
| Ethics | No fake timers; luck events with paid boosts show live odds; codes give small, non-paid rewards |

## Code: live config with ConfigService (no publish)

`ConfigService` and `ConfigSnapshot` exist in the engine reference (checked 2026-12-01). Values are set in Creator Hub (Configs) and can be A/B tested with Experiments. This module keeps one snapshot, refreshes when Roblox says an update is available, and falls back to defaults.

Not run — check before use. Member names from the reference; behaviour of `UpdateAvailable`/`Refresh` inferred from their names.

```lua
--!strict
-- ServerScriptService/Services/LiveConfig.luau
local ConfigService = game:GetService("ConfigService")

export type Values = {
	CoinEventMultiplier: number,
	WinterEventEnabled: boolean,
	StarterPackPrice: number, -- display/experiment only; real prices come from MarketplaceService
}

local DEFAULTS: Values = { CoinEventMultiplier = 1, WinterEventEnabled = false, StarterPackPrice = 99 }
local snapshot: ConfigSnapshot? = nil

local LiveConfig = {}

function LiveConfig.number(key: string, fallback: number, lo: number, hi: number): number
	if not snapshot then
		return fallback
	end
	local ok, v = pcall(function()
		return (snapshot :: ConfigSnapshot):GetValue(key)
	end)
	if ok and typeof(v) == "number" and v == v then
		return math.clamp(v, lo, hi) -- caps: a typo can't hand out 1000x coins
	end
	return fallback
end

function LiveConfig.bool(key: string, fallback: boolean): boolean
	if not snapshot then
		return fallback
	end
	local ok, v = pcall(function()
		return (snapshot :: ConfigSnapshot):GetValue(key)
	end)
	return if ok and typeof(v) == "boolean" then v else fallback
end

function LiveConfig.values(): Values
	return {
		CoinEventMultiplier = LiveConfig.number("CoinEventMultiplier", DEFAULTS.CoinEventMultiplier, 1, 5),
		WinterEventEnabled = LiveConfig.bool("WinterEventEnabled", DEFAULTS.WinterEventEnabled),
		StarterPackPrice = LiveConfig.number("StarterPackPrice", DEFAULTS.StarterPackPrice, 25, 499),
	}
end

function LiveConfig:Start()
	task.spawn(function()
		local ok, snap = pcall(function()
			return ConfigService:GetConfigAsync()
		end)
		if not ok then
			warn("[LiveConfig] using defaults:", snap)
			return
		end
		snapshot = snap
		snap.UpdateAvailable:Connect(function()
			pcall(function()
				snap:Refresh()
			end)
			workspace:SetAttribute("WinterEventEnabled", LiveConfig.bool("WinterEventEnabled", false))
		end)
		workspace:SetAttribute("WinterEventEnabled", LiveConfig.bool("WinterEventEnabled", false))
	end)
end

return LiveConfig
```

Per-player experiment values use `ConfigService:GetConfigForPlayerAsync(player)` instead; cache the snapshot per player for the session. Clients see only what you replicate (attributes), never the raw config.

## Release-day runbook

| When | Step |
|---|---|
| T−48 h | Announce the update and any event in-game (and on the game page/community) |
| T−24 h | Freeze features; run the exploit test plan ([[Common Roblox Exploits and How to Stop Them]]) and the migration on a copy of real profiles in the test universe |
| T−1 h | Bump `BUILD`; write the update log; note the current version number for rollback |
| T | Publish all places; Server management → Restart outdated servers with a 10–15 min delay |
| T+15 min | Join a new server on phone and desktop; check Output for errors, purchases, data load |
| T+2 h | Funnels and crash rate vs last week's same hour; error logs |
| T+48 h | D1 of players who joined on the new build vs previous build; economy sources/sinks; decide fix-forward or rollback |
| Rollback | Creator Hub version history → restore previous version → publish → restart servers; data migrations must be backward compatible for this to be safe |

## Second worked example: a Halloween event in a horror co-op game

1. **Goal (one metric):** lift D7 of players who join during the event week by 20% vs the previous month.
2. **Content:** a "Haunted Night" map variant, an event currency (Candy) earned only by playing, a limited cosmetic shop that sells Candy-priced lanterns and skins.
3. **Currency rules:** Candy converts to regular coins at a fixed rate after the event (no wasted grind, no FOMO trap); paid Candy packs are **not** sold, so the event can't feel pay-to-win.
4. **Schedule:** `EventSchedule` entry with UTC start/end; kill switch via `LiveConfig.bool("HalloweenEnabled")`; a countdown on the lobby board 48 h ahead; opt-in notification "Haunted Night starts in 10 minutes" to players who opted in ([[Building a Roblox Community - Groups, Discord and Update Cadence]]).
5. **Analytics:** Candy as a second economy currency (sources/sinks), an `EventShop` funnel, a custom event `EventRunCompleted` with the map as a custom field.
6. **After:** compare D7 for the event cohort, Candy sink rate (if Candy piles up, the shop is too expensive or boring), and whether retention dipped after the event ended.

## Common AI mistakes
- **Calling `AnalyticsService` from a LocalScript** or testing it in Studio and concluding it's broken.
- **Using deprecated `Fire…` methods** from old tutorials.
- **Item IDs or UserIds in event names** — hits the 100 custom events cap.
- **Client clocks for event timing** — use `workspace:GetServerTimeNow()`.
- **Promo codes in a ModuleScript in ReplicatedStorage** — exploiters read them.
- **Telling users to "migrate to latest update"** — the 2025+ flow is Server management → Restart Servers.
- **Live config without caps** — a typo in a multiplier breaks the economy; clamp every value.

## Pitfalls
- **Logging from the client** — it silently does nothing. Fire a remote to the server and validate.
- **Testing analytics in Studio** — nothing records. Use a published test place.
- **High-cardinality event names** (`"Bought_" .. itemId` for 500 items) → hits the 100 custom events cap. Put the item in `itemSku` or a custom field.
- **Logging every click** → rate limits and noise. Batch.
- **Events using `os.time()` on the client** — clocks are wrong on many phones. Use `GetServerTimeNow()`.
- **Codes in a client module** — exploiters read them. Server-only.
- **Shipping on Friday night without monitoring** → a broken update over the busiest days.

## Checklist
- [ ] Onboarding funnel 6–10 steps logged from server.
- [ ] Economy sources/sinks for each currency, batched.
- [ ] ≤ 100 custom events, low-cardinality names.
- [ ] Timed events use `GetServerTimeNow()`.
- [ ] Codes server-side, one use per player, rate-limited.
- [ ] Update plan: test place → publish → restart servers → monitor 48 h.
- [ ] No deprecated `Fire…` AnalyticsService calls left in the place (search free models too).
- [ ] Every timed event has a server-side kill switch.

## FAQ

**Q: Why are my analytics charts empty?**
Events only record from server scripts in a published game — not Studio, not the client — and dashboards aggregate daily, so allow up to 24 h. Check you aren't still calling a deprecated `Fire…` method.

**Q: How many custom events can I have?**
100 distinct custom event names per experience. Put variable parts (item, zone) into `itemSku` or custom fields, never the event name.

**Q: Should I log every coin earned?**
No. Sum small, frequent sources per player and log one `Source` event per minute (the wrapper above does this); log each purchase or upgrade as its own `Sink` with a SKU.

**Q: Funnel or progression event for rebirths?**
Use the onboarding funnel for "first rebirth" (a one-time milestone) and a progression path for every rebirth level, so you can see how long rebirth 5 or 10 takes.

**Q: Can a 2× luck event be sold for Robux?**
Yes, but a luck boost purchasable with Robux must show numeric odds and how the boost changes them, live, before purchase, and respect `PolicyService` paid random item restrictions. See [[Monetisation Policy, Safety and Age Rules]].

**Q: Can I post promo codes on Discord or X and link them from the game?**
You can publish codes anywhere, but in-game you can't direct players to off-platform links; announce codes in the experience description, your Roblox group and in-game UI ([[Platform Policies and Guidelines Directory]]).

**Q: What's the cheapest way to make all servers start an event at once?**
A shared schedule in a module plus `workspace:GetServerTimeNow()` — no messaging needed. Use MessagingService only for events started on command ([[MemoryStore and MessagingService]]).

**Q: How do I stop promo codes being brute-forced?**
Server-side code list, one redemption per player stored in the profile, a rate limit (one try per 2 s), and codes long enough not to guess (8+ characters for valuable ones).

## Unverified / changes fast
- Progression signatures were **re-checked and confirmed** 2026-11-28 (see the full method list); custom-field enum key names remain unverified.
- `GetPlayerSegmentsAsync` return shape — **unverified**.
- Custom field enum key names (`Enum.AnalyticsCustomFieldKeys.CustomField01.Name`) — used in docs examples; not shown on the reference page (re-checked 2026-12-01).
- Creator Hub dashboard names — check the current Analytics menu. Server restart flow and Experience Notifications rules confirmed (see linked notes).
- `ConfigSnapshot.UpdateAvailable` / `Refresh` behaviour — inferred from member names (reference lists no descriptions, 2026-12-01).
- Funnel percentages above are illustrative, not official benchmarks.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — how big Roblox games run live ops and staged updates.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — bad-deploy patterns to avoid on update day.
- [[Platform Policies and Guidelines Directory]] — official policy pages for codes, links, luck boosts and notifications.
- [[Official Documentation Directory]] — Creator Hub analytics docs entry points.
- [[Cookbook - Luau and Roblox Recipes]] — server-time countdown and formatting snippets for event UI.
- AnalyticsService reference: https://create.roblox.com/docs/reference/engine/classes/AnalyticsService
- Funnel events guide: https://create.roblox.com/docs/production/analytics/funnel-events

## Sources
- https://create.roblox.com/docs/reference/engine/classes/AnalyticsService — full method signatures incl. `LogProgressionEvent`, `LogJourneyEvent`, `GetPlayerSegmentsAsync`, deprecated `Fire…` list (re-checked 2026-11-28)
- https://create.roblox.com/docs/production/analytics/custom-events — server-only, 100 events, daily aggregation (checked 2026-11)
- https://create.roblox.com/docs/production/analytics/economy-events — signature, enums, 5 currencies (checked 2026-11)
- https://create.roblox.com/docs/production/analytics/funnel-events — funnels, session IDs, 10/180-day limits (checked 2026-11)
- https://about.roblox.com/newsroom/2026/06/optimizing-discovery-great-games-reach-millions-players-roblox — retention-based discovery
- https://gamesbeat.com/janzen-madsen-interview/ — weekly update cadence
- https://create.roblox.com/docs/reference/engine/classes/ConfigService and .../ConfigSnapshot — Configs API members (checked 2026-12-01)
- https://create.roblox.com/docs/cloud-services/experience-notifications — notification rules and limits (checked 2026-12-01)
- https://devforum.roblox.com/t/introducing-server-management/3941907 — restart flow (via [[Places, Teleports and Server Management]])

## Related
- [[Discovery and the Algorithm]] · [[Monetisation]] · [[MemoryStore and MessagingService]]
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — where these calls go
- [[Engagement Metrics and Benchmarks]] · [[Retention Mechanics That Work]] · [[First-Time User Experience]]
- [[Places, Teleports and Server Management]] · [[Building a Roblox Community - Groups, Discord and Update Cadence]] · [[Pricing Robux Products and DevEx Maths]]
- [[Roblox Development MOC]]
