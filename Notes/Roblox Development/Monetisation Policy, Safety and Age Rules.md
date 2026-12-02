---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [roblox, policy, monetisation, safety]
source: claude-chat
cssclasses: [sec-roblox]
type: checklist
summary: "The 2025-2026 Roblox rules most likely to get a game moderated or delisted: paid random item odds disclosure (exact format rules), PolicyService checks and restricted-player alternatives, trading gates, age-checked chat bands, external links, maturity labels and publishing changes, with strict-Luau code for odds formatting and policy gating."
use-when: ["adding eggs, crates, spins, gacha or luck boosts to a Roblox game", "adding trading of paid items", "building chat, social or party features after the 2026 age checks", "filling in the maturity questionnaire or publishing a game", "auditing a game for policy compliance before launch"]
stack: [roblox, luau, policyservice, textchatservice]
level: intermediate
---

# Monetisation Policy, Safety and Age Rules

> [!summary] TL;DR
> - **Paid random items** (eggs, crates, spins, enhancement, combination, luck boosts, pity) bought **directly or indirectly** with Robux must show **every outcome and its numeric odds before purchase**, as percentages summing to exactly 100% (rounding disclaimer allowed). A bare (i) icon is not enough.
> - Check `PolicyService:GetPolicyInfoForPlayerAsync(player)` on the server; if `ArePaidRandomItemsRestricted`, offer an allowed alternative; if not `IsPaidItemTradingAllowed`, block trading of paid items. **Fail closed** when the call errors.
> - Since **7 Jan 2026** chat needs an age check (facial estimation or ID); players chat within their age band and adjacent bands. All player text goes through **TextChatService**.
> - No off-platform links in game (from 23 Feb 2026 `PolicyService:GetExternalLinkReference` returns empty). Age check needed for Team Create (March 2026).
> - Mature content needs the right maturity label; RDC 2026 simplified the questionnaire for 16+ reach.

## Use this note when
- You're about to ship anything random that money can reach, or trading.
- You're designing chat or social features.
- You're publishing or updating the maturity questionnaire.
- Read instead: [[Monetisation]] for revenue code; [[Dark Patterns and Ethical Monetization]] for design ethics beyond the rules.

## Paid random items (loot boxes, eggs, spins)

Applies to anything random bought **directly or indirectly with Robux** — including via Robux-bought currency (gems), keys, re-roll tokens or spin tickets.

Covered: capsule items (eggs, chests, prize wheels), enhancement items (upgrade with success chance), combination/synthesis, and **probability modifiers** (luck boosts, pity systems, enhanced drops, rate-up scrolls).

### Disclosure requirements (from the docs, checked 2026-11)
- Show **all possible outcomes and the actual numerical odds** before purchase (and before the paid currency/key is spent for indirect purchases).
- Odds as **probability percentages**; the final outcomes must **sum to exactly 100%**.
- Long decimals may be rounded to **four or more places past the first non-zero digit**, with a disclaimer that displayed values may not total 100%.
- Too many outcomes for the main view → a clickable pop-up labelled **"Info"** or **"Details"**. **A standalone (i) icon is not enough.**
- Outcomes with identical odds can share one header ("Odds for each item listed below: X%").
- If an outcome can only be owned once, **update the remaining odds for that player**.
- Luck boosts / modifiers: explain the **numeric effect before purchase**, and the displayed odds must **update live** while active.
- Gameplay-earned randomness (no Robux or paid currency involved) doesn't need disclosure.

The previous version of this note recorded the page as "last updated 24 Nov 2026"; the page fetched on 2026-11-28 showed no date, only a ©2026 notice.

### Is my game in scope?

| Your setup | In scope? |
|---|---|
| Eggs bought with Coins; Coins only from play | No (but showing odds is still good practice) |
| Eggs bought with Coins; **Coins also sold as a developer product** | **Yes** — indirect purchase |
| Eggs bought with Gems; Gems only from Robux | Yes |
| Free daily spin; extra spins sold for Robux | Yes for the paid spins (and simplest to disclose for all) |
| 2× Luck game pass | Yes — probability modifier: show the numeric effect and updated odds |
| Pity counter ("guaranteed legendary in 100") on a paid egg | Yes — it is a modifier; disclose how it works |
| Trading paid pets | Trading gated by `IsPaidItemTradingAllowed` |

### Restricted players

Not run — check before use.

```lua
--!strict
local PolicyService = game:GetService("PolicyService")
local Players = game:GetService("Players")

export type Policy = {
	randomItemsRestricted: boolean,
	tradingAllowed: boolean,
}

local cache: { [Player]: Policy } = {}

local RESTRICTED: Policy = { randomItemsRestricted = true, tradingAllowed = false }

local function load(player: Player): Policy
	local ok, info = pcall(function()
		return PolicyService:GetPolicyInfoForPlayerAsync(player)
	end)
	if not ok or typeof(info) ~= "table" then
		return RESTRICTED -- fail closed
	end
	local policy: Policy = {
		randomItemsRestricted = info.ArePaidRandomItemsRestricted == true,
		tradingAllowed = info.IsPaidItemTradingAllowed == true,
	}
	return policy
end

local Policies = {}

function Policies.get(player: Player): Policy
	return cache[player] or RESTRICTED -- until loaded, treat as restricted
end

Players.PlayerAdded:Connect(function(player: Player)
	cache[player] = load(player)
end)
for _, p in Players:GetPlayers() do
	task.spawn(function()
		cache[p] = load(p)
	end)
end
Players.PlayerRemoving:Connect(function(p: Player)
	cache[p] = nil
end)

return Policies
```

Allowed alternatives when restricted (one of):
1. A **free, earnable path** to the random item.
2. Outcomes in a **fixed, predetermined order**, disclosed before purchase.
3. **Direct purchase** of specific outcomes, priced at their **expected value**.
4. **Hide or remove** the paid random item.
5. **Block the purchase** with an error message.
6. **Keep the player out of areas** that contain paid random items.

Restricted players must **not trade** outcomes of paid random items or other paid items.

### Code: odds formatting that meets the rules

Turns integer weights into display percentages; keeps 4 significant places after the first non-zero digit for tiny odds and tells you when to show the rounding disclaimer.

Not run — check before use.

```lua
--!strict
export type OddsEntry = { id: string, weight: number }
export type OddsRow = { id: string, percent: number, text: string }

local function formatPercent(p: number): string
	if p >= 1 then
		return string.format("%.2f%%", p)
	end
	-- digits needed: 4 places past the first non-zero digit
	local firstNonZero = math.floor(-math.log10(p)) + 1
	local decimals = math.clamp(firstNonZero + 3, 2, 12)
	return string.format(`%.{decimals}f%%`, p)
end

local function oddsTable(entries: { OddsEntry }): ({ OddsRow }, boolean)
	local total = 0
	for _, e in entries do
		total += e.weight
	end
	local rows: { OddsRow } = {}
	local shownSum = 0
	for _, e in entries do
		local p = e.weight / total * 100
		local text = formatPercent(p)
		shownSum += tonumber(string.match(text, "[%d%.]+")) or 0
		table.insert(rows, { id = e.id, percent = p, text = text })
	end
	local needsDisclaimer = math.abs(shownSum - 100) > 1e-9
	return rows, needsDisclaimer
end

return { oddsTable = oddsTable }
```

Show the rows next to the buy button; if `needsDisclaimer`, add "Displayed odds are rounded and may not total 100%." When a luck boost is active, recompute from boosted weights and show both base and boosted odds. For once-only outcomes, remove owned ones from `entries` before calling. `math.log10` exists in Luau's math library.

### PolicyService fields you'll meet

`GetPolicyInfoForPlayerAsync(player)` returns a table; it yields and can throw, so call it once per player on the server, in `pcall`, and cache it for the session.

| Field | Type | Use it for |
|---|---|---|
| `ArePaidRandomItemsRestricted` | boolean | Hide/block paid eggs, crates, spins, luck boosts; offer an allowed alternative |
| `IsPaidItemTradingAllowed` | boolean | Gate trading (and gifting) of anything bought, directly or indirectly, with Robux |
| `AllowedExternalLinkReferences` | array of strings | Which off-platform names you may *mention* (e.g. "Discord"); from 23 Feb 2026 treat as empty for links |
| `AreAdsAllowed` | boolean | Hide immersive ad units / ad-related UI for this player |
| `IsSubjectToChinaPolicies` | boolean | Legacy field for the old China launch; still present |
| `IsContentSharingAllowed` | boolean | Gate "share this clip / screenshot" features (**unverified** name) |

Fields come and go; read the PolicyService reference before relying on any field not in the first two rows. Treat a **missing** field as the restrictive value.

**Why fail closed?** If `GetPolicyInfoForPlayerAsync` fails and you assume "unrestricted", a player in a country where paid loot boxes are regulated (Belgium is the usual example) can buy one — that is the violation. Failing closed only costs you a sale; retry after 30–60 s to recover.

### Which countries are restricted?

Roblox does not publish a fixed list in the docs, and it can change — that's the point of `PolicyService`. Never hard-code country lists from `LocalizationService:GetCountryRegionForPlayerAsync`; the policy flag is the source of truth. For context only: Belgium's gaming commission treats paid loot boxes as gambling (2018); the Netherlands' position changed after a 2022 court ruling; the UK chose self-regulation (2022–2023 industry principles) and has no ban as of 2026-11 (**unverified** for any 2026 change).

## Age checks and chat (2026)

- **7 Jan 2026**: age check (facial age estimation via Persona, or ID for 13+) required to chat, rolled out globally over the following week.
- Age bands: **under 9, 9–12, 13–15, 16–17, 18–20, 21+**; users chat with their band and adjacent bands. Under-9s need parental consent. Trusted Connections (13+) widen this.
- All player-to-player text must go through **TextChatService**. `TextChannel:DisplaySystemMessage` still works for system messages (client side).
- If chat is core to gameplay, raise the **Text Chat signal weight in Custom Matchmaking** so players who can talk are grouped.
- **23 Feb 2026**: social links only visible to age-checked 13+; `PolicyService:GetExternalLinkReference` returns empty — no Discord/X links in-game.
- **March 2026**: age check required for Team Create collaboration in Studio.

### Designing for players who can't chat
- Quick chat / emotes / pings (RDC 2026 announced pre-set **Quick Words** for late 2026).
- Gameplay that works without text: trade windows with item slots and a confirm button, party invites via friends list, pointing/markers.
- Never build your own text system with `TextBox` + remotes that bypasses filtering. If you show custom text to other players (pet names, sign text), filter it with `TextService:FilterStringAsync(text, fromUserId)` and `GetNonChatStringForBroadcastAsync()` / `GetChatForUserAsync(toUserId)`.
- `TextChatService:CanUsersDirectChatAsync(userId, { otherIds })` tells you if users may chat privately (API name from memory — **verify**).

## Content maturity & publishing (RDC 2026)
- Maturity labels (Minimal / Mild / Moderate / Restricted) come from the **Maturity & Compliance questionnaire**; Restricted content is limited to **age-checked users 18+** (raised from 17+ in late 2025; confirmed on the Content Maturity docs and the 6 Nov 2025 DevForum update, checked 2026-11-28). Under-18s don't see Restricted experiences in search or recommendations; new Restricted experiences need an 18+ verified creator (creators of experiences previously labelled 17+ kept access); Restricted labels aren't available in some regions. Age check: facial age estimation, phone number or government ID (docs).
- Reaching players 16+ in most regions: answer **one question** instead of the full maturity questionnaire (restricted content still needs the full questionnaire).
- Content-violation changes expected to cut bans of well-intentioned creators by ~40%.
- Early testing (late 2026): invite up to 10 age-checked friends of similar age before publishing.
- **Highly Engaged Player** thresholds: lowered 250 → 100 (RDC 2026, "in November") and, for Roblox Kids/Select eligibility, 100 → 25 players over 60 days (July 2026 recap). How these two relate is *not fully clear from sources*.
- 2025 safety updates also restricted "private space" hangout experiences (bedrooms/bathrooms) and unrated experiences — details **unverified** here; check the Creator Hub policy pages.

## Other rules that bite small devs

| Rule | What to do |
|---|---|
| No off-platform links or "add me on Discord" prompts | Point to the Roblox Group / game page; remove link UIs |
| No asking for personal info (age, location, real name) | Don't build "how old are you?" prompts — use PolicyService/age-band APIs |
| Misleading thumbnails/titles | Honest, distinctive art ([[Discovery and the Algorithm]]) |
| Copyrighted IP (anime names, songs, brands) | Use original names and art; DMCA takedowns remove games |
| Real-money value / gambling-like systems | No cash-out of items, no wagering Robux on chance between players |
| Fake "free Robux" / misleading rewards | Never |
| Regional pricing + gifting/trading | Use the **User Price Level API** to limit arbitrage |

### UK and EU law in one paragraph (for a solo dev (UK figures as the worked example))

Roblox is the platform operator, so most child-safety duties under the UK **Online Safety Act 2023** (Ofcom codes phasing in through 2025–2026) and the ICO **Age Appropriate Design Code** fall on Roblox — that is why age checks, chat bands and link restrictions exist. Your job is not to undermine them: don't collect personal data (age, school, location, real name, photos), don't build unfiltered text or image sharing, don't push off-platform contact. For selling, UK consumer law (Consumer Protection from Unfair Trading Regulations / the Digital Markets, Competition and Consumers Act 2024 regime from April 2025) and the EU CPC Network's **key principles on in-game virtual currencies** (published 2025-03-21; an earlier version of this note said 2024) both target misleading prices, fake urgency and direct exhortation of children to buy ("Buy now!" aimed at kids). Practical effect: honest timers, no fake "only 2 left", show what the player gets. Details: [[Dark Patterns and the Law - Regulation Tracker]] and [[Legal and Ops for Indie Software]]. Not legal advice.

### Minors, loot boxes and age signals: UK / EU / US side by side (added 2026-12-01)

Roblox's own rules (PolicyService, Kids/Select, age-banded chat) are what gets enforced on you first, but they exist because of these laws. Not legal advice; full detail in [[Dark Patterns and the Law - Regulation Tracker]]. Items marked † come from law-firm or press summaries, not the official texts.

| Topic | UK | EU | US |
|---|---|---|---|
| Paid loot boxes and minors | No ban; industry principles: no purchase by under-18s without parental consent | Commission **DSA Article 28 guidelines on minors** (final July 2025)†: platforms should restrict features exploiting minors' commercial inexperience, including **loot boxes and certain intermediate virtual currencies**, and switch streaks, autoplay and push notifications **off by default** for minors. Voluntary, but used by the Commission to assess compliance. The Digital Fairness Act proposal (2026-11-11) would ban paid loot boxes for minors (not law yet) | No general ban; the FTC's HoYoverse order (2025) bars that company from selling loot boxes to under-16s without parental consent and requires direct-dollar purchase options and odds |
| Virtual currency | CMA: real price must be clear (DMCC Act enforcement since 2025-04-06) | CPC key principles (2025-03-21): show the real-money price, avoid forced leftover currency | FTC: currency confusion was part of the Epic and HoYoverse cases |
| Age assurance | Ofcom Protection of Children Codes in force since **2025-07-25** (platform duty) | DSA Art. 28 guidelines ask for proportionate age assurance† | **State app-store age laws**†: Texas App Store Accountability Act in effect while litigation continues (injunction stayed by the Fifth Circuit, mid-2026); Utah's compliance date moved to **2027-05-06**; Alabama's law starts **2027-01-01**; Louisiana amended its law in 2026 (status unconfirmed). Stores verify age and pass age categories to developers |
| Children's data | ICO Children's Code (under-18s) | GDPR Art. 8 (consent age 13–16 by country) | COPPA; amended rule compliance date **2026-04-22** |
| Elsewhere | Brazil (ECA Digital, in force 2026-03-17): verify age or ship a loot-box-free version for minors | | |

**What this means on Roblox:** the platform carries the age-assurance and platform duties, so your job is to make sure `ArePaidRandomItemsRestricted` really hides every paid random item and luck boost, that no second premium currency hides real prices, and that nothing nudges children to spend (no "Buy now!" aimed at kids, no fake timers). Expect `PolicyService` restrictions to widen as these rules take effect; design every paid random item with a ready-made alternative (worked example below).

### Roblox Community Standards: the parts that hit games

| Area | Typical violation in a simulator/tycoon | Safe version |
|---|---|---|
| Scams / misleading | "Free pet if you buy" that doesn't deliver; fake admin panels | Deliver exactly what the button says |
| Off-platform | "Join our Discord for codes" sign in the lobby | Codes in the game description, Roblox Group |
| Romance / dating | "Find a girlfriend" hangout features | Not allowed — don't build |
| Personal info | "Enter your age" / "Where are you from?" prompts | Use policy/age APIs, never ask |
| Gambling | Players wagering paid items on coin flips against each other | No player-vs-player wagering of paid items or Robux |
| Real money | Selling accounts or items for PayPal; "cash prize" tournaments | Not allowed in or around the game |
| IP | Pokémon-like names, anime character art, licensed songs | Original names, licensed audio from the Creator Store |

## Practical compliance checklist
- [ ] Every egg/crate/spin UI shows full odds table (summing to 100%) before the buy button.
- [ ] Long lists behind a labelled "Info"/"Details" button, not just an (i) icon.
- [ ] Luck boosts show "+X%" and odds update live; once-only outcomes removed from odds per player.
- [ ] PolicyService checked server-side on join; fail closed; restricted UX implemented.
- [ ] Trading gated by `IsPaidItemTradingAllowed`.
- [ ] No off-platform links in-game; chat via TextChatService; custom text filtered.
- [ ] Prices fetched from MarketplaceService, not hard-coded.
- [ ] Maturity questionnaire answered honestly and updated with content changes.

## Worked example

Makes the simulator's eggs compliant once Coins are sold for Robux ([[Monetisation]] worked example adds the coin packs). Builds on `EggService.luau` from [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] and the `Policies` module + `oddsTable` formatter above. Goals: (1) the client shows server-computed odds **before** the buy button, including a 2× Luck boost and once-only pets; (2) restricted players get an allowed alternative — a **free, earnable Hatch Ticket** path; (3) trading checks `IsPaidItemTradingAllowed`.

### Step 1 — Extend config with luck and once-only flags

Not run — check before use.

```lua
--!strict
-- shared/Config.luau (append)
Config.LuckBoost = { multiplier = 2, affects = { Dragon = true } } -- 2x weight on rare pets only
Config.OnceOnly = { Dragon = false } -- set true for a pet a player may own only once
Config.TicketsPerHourPlayed = 1 -- free, earnable path for restricted players
```

Add `HatchTickets: number` and `LuckUntil: number` to `Types.Data` and the profile template (ProfileStore's `Reconcile` fills them for existing players).

### Step 2 — OddsService: one function computes what the player will actually roll

The same weights must drive both the display and the roll, or the displayed odds are false. So the roll uses the weights this function returns.

Not run — check before use.

```lua
--!strict
-- shared/Odds.luau  (pure: used by server for rolls, by client for preview text)
local Config = require(script.Parent.Config)
local Types = require(script.Parent.Types)

export type Weighted = { petId: string, weight: number }

local Odds = {}

-- ownedOnce: set of once-only pet ids this player already owns
function Odds.effectiveWeights(egg: Types.EggDef, luckActive: boolean, ownedOnce: { [string]: boolean }): { Weighted }
	local out: { Weighted } = {}
	for _, entry in egg.odds do
		if not ownedOnce[entry.petId] then
			local w = entry.weight
			if luckActive and Config.LuckBoost.affects[entry.petId] then
				w *= Config.LuckBoost.multiplier
			end
			table.insert(out, { petId = entry.petId, weight = w })
		end
	end
	return out
end

function Odds.roll(weights: { Weighted }, rng: Random): string?
	local total = 0
	for _, e in weights do
		total += e.weight
	end
	if total <= 0 then
		return nil
	end
	local r = rng:NextNumber() * total
	local acc = 0
	for _, e in weights do
		acc += e.weight
		if r < acc then
			return e.petId
		end
	end
	return weights[#weights].petId
end

return Odds
```

### Step 3 — Server sends the player's live odds (base and boosted)

Not run — check before use.

```lua
--!strict
-- server/Services/OddsService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage.Shared
local Config = require(Shared.Config)
local Odds = require(Shared.Odds)
local OddsFormat = require(Shared.OddsFormat) -- the oddsTable module from this note
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local OddsService = {}

function OddsService.ownedOnce(data: any): { [string]: boolean }
	local set: { [string]: boolean } = {}
	for _, pet in data.Pets do
		if Config.OnceOnly[pet.id] then
			set[pet.id] = true
		end
	end
	return set
end

function OddsService.luckActive(data: any): boolean
	return (data.LuckUntil or 0) > os.time()
end

function OddsService:Start()
	local getOdds = Remotes.func("GetEggOdds")
	local limiter = RateLimit.new(2, 5)
	local checkEgg = Guard.oneOf(Config.Eggs)

	getOdds.OnServerInvoke = function(player: Player, rawEgg: unknown)
		if not limiter.allow(player) then
			return nil
		end
		local ok, eggId = checkEgg(rawEgg)
		local data = PlayerData.get(player)
		if not ok or not eggId or not data then
			return nil
		end
		local egg = Config.Eggs[eggId]
		local once = OddsService.ownedOnce(data)
		local function rows(luck: boolean)
			local entries = {}
			for _, w in Odds.effectiveWeights(egg, luck, once) do
				table.insert(entries, { id = w.petId, weight = w.weight })
			end
			return OddsFormat.oddsTable(entries)
		end
		local baseRows, baseDisclaimer = rows(false)
		local boostRows, boostDisclaimer = rows(true)
		return {
			base = baseRows,
			boosted = boostRows,
			luckActive = OddsService.luckActive(data),
			disclaimer = baseDisclaimer or boostDisclaimer,
			luckText = `2x Luck doubles the chance weight of Dragon (shown in "With 2x Luck").`,
		}
	end
end

return OddsService
```

The client calls `GetEggOdds` when the egg panel opens and again when `LuckUntil` changes, and renders every row (pet name + `text`) **above** the Hatch button. If the list doesn't fit, a button labelled **"Details"** opens the full table.

### Step 4 — Gate hatching on policy, with an allowed alternative

Replace the walkthrough's `restricted` check with the `Policies` module and add the ticket path. Restricted players can still hatch — but only with **Hatch Tickets earned by playtime**, never with Coins (which are Robux-buyable).

Not run — check before use.

```lua
--!strict
-- server/Services/EggService.luau (hatch handler body, replacing the walkthrough version)
local Policies = require(script.Parent.Policies)
local OddsService = require(script.Parent.OddsService)
local Odds = require(Shared.Odds)

hatch.OnServerEvent:Connect(function(player: Player, rawEgg: unknown, rawUseTicket: unknown)
	if not limiter.allow(player) then
		return
	end
	local ok, eggId = checkEgg(rawEgg)
	local okT, useTicket = Guard.boolean()(rawUseTicket)
	local data = PlayerData.get(player)
	if not ok or not eggId or not okT or not data then
		return
	end
	local egg = Config.Eggs[eggId]
	local restricted = Policies.get(player).randomItemsRestricted

	if restricted and not useTicket then
		result:FireClient(player, false, "UseTicket") -- UI offers the free ticket path
		return
	end
	if count(data.Pets) >= MAX_PETS then
		result:FireClient(player, false, "InventoryFull")
		return
	end

	if useTicket then
		if (data.HatchTickets or 0) < 1 then
			result:FireClient(player, false, "NoTickets")
			return
		end
		data.HatchTickets -= 1
		PlayerData.changed(player, "HatchTickets")
	elseif not PlayerData.spendCoins(player, egg.price) then
		result:FireClient(player, false, "CannotAfford")
		return
	end

	-- Restricted players never get the paid luck boost applied.
	local luck = (not restricted) and OddsService.luckActive(data)
	local weights = Odds.effectiveWeights(egg, luck, OddsService.ownedOnce(data))
	local petId = Odds.roll(weights, rng)
	if not petId then
		result:FireClient(player, false, "NothingLeft")
		return
	end
	local uuid = HttpService:GenerateGUID(false)
	data.Pets[uuid] = { id = petId, paid = not useTicket } -- remember origin for trading rules
	PlayerData.changed(player, "Pets")
	result:FireClient(player, true, petId, uuid)
end)
```

Tickets are granted by a server loop: every 60 s add playtime seconds to `data.PlaytimeAcc`; each 3,600 s converts to one ticket (`Config.TicketsPerHourPlayed`). Tickets themselves must **never** be sold for Robux, or the alternative stops being free.

Also hide the 2× Luck product and the luck pass button for restricted players (server refuses `BuyProduct("Luck…")` when `randomItemsRestricted`), since a probability modifier is itself in scope.

### Step 5 — Trading gate

In [[Trading System Walkthrough]]'s offer handler, add before the swap:

Not run — check before use.

```lua
--!strict
local function canTradePet(player: Player, pet: { id: string, paid: boolean? }): boolean
	local policy = Policies.get(player)
	-- Restricted players must not trade outcomes of paid random items or other paid items.
	if pet.paid ~= false and not policy.tradingAllowed then
		return false
	end
	return true
end
-- Check BOTH sides: if either player's policy forbids it, reject the whole trade.
```

Pets with unknown origin (`paid == nil`, from before this change) are treated as paid — fail closed again.

### Step 6 — Verify

1. Unit-test `Odds.effectiveWeights` + `oddsTable`: shown percentages sum to 100 (or the disclaimer flag is true); owning a once-only Dragon removes it and renormalises.
2. Distribution test: `Odds.roll` with `Random.new(42)` over 100,000 rolls, with and without luck, within ±0.5% of the displayed values.
3. Force `Policies.get` to return the restricted table (temporary test flag on a test place) and confirm: Coins hatch blocked, ticket hatch works, luck shop hidden, trades with paid pets rejected. Studio's Player emulator may also offer policy toggles (**unverified** for 2026 Studio).
4. Screenshot the egg UI with the odds visible next to the price for your own records — useful if a moderation appeal ever asks.

## Pitfalls
- **"Coins are free currency" while also selling Coins** → your eggs are in scope.
- **Showing odds only after the purchase** (in the hatch animation) → not compliant.
- **Odds in a dictionary** → random display order and harder to sum. Use arrays.
- **Policy check on the client** → exploitable and unreliable; server decides.
- **Defaulting to unrestricted when PolicyService errors** → fail closed.
- **Custom chat bubbles from a TextBox** → unfiltered text = moderation action.
- **Different weights for display and roll** (e.g. luck applied in the roll but the UI shows base odds) → the displayed odds are false. Compute both from one function (worked example Step 2).
- **Selling the "free alternative"** (Hatch Tickets for Robux) → the alternative becomes a paid random item too.
- **Hard-coding a country list** instead of reading `PolicyService` → wrong the day Roblox changes a region.
- **Pity counters reset silently** or not shown → disclose how pity works and show progress ("23/100").

## FAQ

**Q: My eggs only cost Coins — do I need odds disclosure?**
Only if Coins (or anything that leads to the eggs) can be bought with Robux, directly or indirectly; if you sell any coin pack, yes. Showing odds anyway is cheap and future-proof. See the "Is my game in scope?" table above.

**Q: Does a 2× Luck game pass count as a paid random item?**
Yes — it's a probability modifier. Explain the numeric effect before purchase, show boosted odds live while it's active, and hide it from `ArePaidRandomItemsRestricted` players.

**Q: How should I show odds for 0.0123456% outcomes?**
Round to four or more places past the first non-zero digit (0.01235%), and add the "may not total 100%" disclaimer if the shown values don't sum exactly. The `oddsTable` code above does this.

**Q: What if `GetPolicyInfoForPlayerAsync` fails?**
Treat the player as restricted (fail closed), retry later in the session, and update the cache when it succeeds. Never call it on the client to decide anything.

**Q: Can restricted players trade pets they hatched with free tickets?**
The rule restricts trading outcomes of **paid** random items and other paid items; tickets earned only by play produce unpaid outcomes, so trading those is allowed if `IsPaidItemTradingAllowed` is false — store each pet's origin to tell them apart. When in doubt, block.

**Q: Can I link my Discord or YouTube in the game?**
No — since 23 Feb 2026 off-platform links are hidden in experiences; social links appear only on the game page for age-checked 13+ viewers. Use the Roblox Group and the game description.

**Q: Players under 13 can't chat — will that hurt my trading game?**
Design trades as item slots plus confirm buttons with no text needed; use quick chat/emotes. Chat is age-banded for everyone since 7 Jan 2026, so all games face this ([[Trading System Walkthrough]]).

**Q: Do I, as a UK developer, have Online Safety Act duties?**
Roblox is the regulated service; your duties are mainly contractual (Roblox Terms and Community Standards). Don't collect personal data or bypass Roblox's safety systems. Not legal advice — see [[Legal and Ops for Indie Software]].

**Q: What gets games delisted most often?**
Misleading thumbnails or rewards, undisclosed paid random items, off-platform links, IP infringement and wrong maturity labels. Fix these before launch; the questionnaire must be updated when content changes.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — links to Roblox Terms, Community Standards, paid random items and maturity pages
- [[Official Documentation Directory]] — Creator Hub docs index
- [[Cookbook - Luau and Roblox Recipes]] — PolicyService caching and text-filter recipes
- [[Errors and Fixes - Roblox and Luau]] — common PolicyService/TextChatService errors
- [[Architecture Case Studies - Games and Roblox]] — how big games structure eggs, trading and policy gating
- https://create.roblox.com/docs/reference/engine/classes/PolicyService — field list and call rules
- https://create.roblox.com/docs/production/monetization/paid-random-items — disclosure and restricted-player rules
- https://en.help.roblox.com/ — Roblox Community Standards and Terms of Use (help centre)

## Unverified / changes fast
- Restricted maturity threshold: 18+ age-checked (confirmed 2026-11-28). Private-space hangout rules (a 2025 policy limited social hangouts with private spaces such as bedrooms/bathrooms to ID-verified 17+ per search summaries) — **unverified** for current detail.
- `CanUsersDirectChatAsync` exact name/signature — **unverified**.
- Highly Engaged Player thresholds interplay — unclear.
- Policy pages change without dated notices; re-check before each major release.
- PolicyService fields beyond `ArePaidRandomItemsRestricted` / `IsPaidItemTradingAllowed` / `AllowedExternalLinkReferences` / `AreAdsAllowed` (e.g. `IsContentSharingAllowed`) — **unverified** names.
- Whether trading free-ticket outcomes is fine for restricted players is this note's reading of the rule — **unverified** with Roblox.
- Studio Player emulator policy toggles in 2026 Studio — **unverified**.
- UK/EU loot box law status as of 2026-11 (no UK ban) — **unverified** for 2026 changes.
- Side-by-side table (added 2026-12-01): DSA Art. 28 guideline contents and US state app-store law dates come from law-firm and press summaries (checked 2026-12-01), not the official texts; Louisiana's status is unknown.
- A secondary report (GameBusiness.jp, 2026-10-23) says a 2026-10-22 DevForum post makes a new "platform-integrated" TextChatService model mandatory from **May 2027**, with games no longer reading chat content directly — **unverified**; see [[Roblox Platform Changes and Roadmap 2025-2027]].

## Sources
- https://create.roblox.com/docs/production/monetization/paid-random-items — scope, 100% rule, rounding, Info/Details, PolicyService, alternatives (checked 2026-11)
- https://create.roblox.com/docs/production/monetization/paid-random-items.md
- https://devforum.roblox.com/t/age-check-requirement-to-chat-now-live-globally/4226101
- https://create.roblox.com/docs/production/promotion/content-maturity — Restricted = age-checked 18+ (checked 2026-11-28)
- https://devforum.roblox.com/t/updating-age-requirements-for-experiences-with-%E2%80%98restricted%E2%80%99-content-maturity-label/3905863 — 17+ to 18+ change, search/recommendation removal for under-18s (6 Nov 2025; search summary 2026-11-28)
- https://about.roblox.com/newsroom/2026/01/roblox-age-checks-required-to-chat
- https://about.roblox.com/newsroom/2025/11/roblox-requires-age-checks-limits-minor-and-adult-chat
- https://techcrunch.com/2026/01/07/roblox-now-requires-all-users-globally-to-complete-age-checks-to-access-chat/
- https://devforum.roblox.com/t/rdc26-what-we-announced/4865880
- https://devforum.roblox.com/t/weekly-recap-july-13-%E2%80%93-17-animation-graphs-go-live-5%C3%97-more-data-store-storage/4743286
- https://create.roblox.com/docs/production/monetization/regional-pricing
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors and https://www.hunton.com/privacy-and-information-security-law/european-commission-issues-guidelines-on-the-protection-of-minors (DSA Art. 28 guidelines; checked 2026-12-01)
- https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/ · https://ccianet.org/litigation/ccia-v-paxton/ · https://npr.org/2026/07/06/nx-s1-5883978/supreme-court-texas-app-store-minors (US app-store age laws; checked 2026-12-01)
- https://www.whitecase.com/insight-alert/uk-online-safety-act-protection-children-codes-come-force (Ofcom children's codes, 2025-07-25)

## Related
- [[Monetisation]] · [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] (egg service with policy gating)
- [[Discovery and the Algorithm]] · [[Roblox Platform Changes and Roadmap 2025-2027]]
- [[Dark Patterns and Ethical Monetization]] · [[Roblox Audience and Virality]]
- [[Admin, Moderation and Reporting Tools]] — text filtering, bans and report flows
- [[Roblox Development MOC]]
