---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, ethics, monetisation]
source: claude-chat
cssclasses: [sec-psych]
type: guide
summary: "Which persuasive designs cross into dark patterns in games and apps (with the named taxonomies), what Roblox requires for paid random items, minors and media feeds in 2025-2026, what the FTC cases against Epic, HoYoverse and Amazon teach, and how to monetise a Roblox game, web app or desktop utility honestly."
use-when: ["designing a shop, egg, crate, spin or season pass", "adding a paywall, trial or subscription", "checking whether an urgency or streak mechanic is manipulative", "making a Roblox game safe for under-13 players", "reviewing monetisation before launch"]
stack: [roblox, luau, web, desktop, mobile]
level: intermediate
verified: 2026-11-28
---

# Dark Patterns and Ethical Monetization

> [!summary] TL;DR
> - A **dark pattern** is a design that gets users to do something they would not choose if they understood it (Brignull). In games the main families are **temporal, monetary, social and psychological** (Zagal, Björk & Lewis 2013).
> - On Roblox: show **numeric odds before purchase** for anything random bought directly *or indirectly* with Robux (eggs, spins, luck boosts, pity), honour `PolicyService` flags, and keep a free path to power.
> - Kids are the core risk group. Since June 2026 Roblox Kids (5–8) and Select (9–15) accounts only see experiences that pass maturity labelling; from 2026-08-25 games with autoplaying, reward-for-watching media feeds are excluded from those placements.
> - The FTC has fined **Epic ($245M refunds + $275M COPPA)**, **HoYoverse ($20M, 2025, loot boxes to kids)** and **Amazon ($2.5B, 2025, Prime sign-up/cancel)**. Confusing buttons, hidden odds, virtual currency fog and hard cancellation are the repeat themes.
> - The EU's **Digital Fairness Act** proposal (2026-11) would ban paid loot boxes for minors and force real-money prices on virtual currency. Full law tracker: [[Dark Patterns and the Law - Regulation Tracker]].
> - Ethical monetisation sells **cosmetics, convenience, content and honest subscriptions**, with real prices visible, a confirmation step and easy cancellation.

## Use this note when

- You are adding anything people pay for.
- You want to use urgency, scarcity, streaks or randomness and need to know where the line is.
- You are building for an audience that includes children (any Roblox game).
- **Read instead:** country-by-country legal detail → [[Dark Patterns and the Law - Regulation Tracker]]; Roblox policy specifics and code → [[Monetisation Policy, Safety and Age Rules]]; revenue design → [[Monetisation]] and [[Monetisation and Payments]]; desktop pricing → [[Pricing Models for Desktop Utilities]] and [[Free vs Pro Feature Splits]].

## Taxonomies of dark patterns

### General UX (Harry Brignull, deceptive.design, since 2010)

| Pattern | What it looks like | Where you see it |
|---|---|---|
| Confirmshaming | "No thanks, I don't like saving money" | Upsell modals |
| Roach motel / obstruction | Easy to join, hard to leave | Subscriptions |
| Forced continuity | Trial silently turns paid | Free trials |
| Sneaking | Extra items or fees added at checkout | Web shops |
| Hidden costs | Price grows at the last step | Checkout |
| Fake urgency | Countdown resets on refresh | Shops, offers |
| Fake scarcity | "Only 2 left!" when untrue | Shops |
| Preselection | Pre-ticked paid add-on or marketing opt-in | Sign-up |
| Trick wording | Double negatives in opt-outs | Consent forms |
| Visual interference | "Buy" big and bright, "close" tiny and grey | Popups |
| Nagging | Repeated prompts until you give in | Ratings, upgrades |
| Disguised ads | Ads styled as content or buttons | Free apps |

### Game-specific (Zagal, Björk & Lewis 2013, "Dark Patterns in the Design of Games")

- **Temporal**: grinding, playing by appointment (crops that wither if you don't return), daily obligations.
- **Monetary**: pay to skip, pre-delivered content, monetised rivalries, layered currencies.
- **Social**: social pyramid schemes (invite to progress), impersonation (posting as the player).
- **Psychological**: invested/value lock-in, illusion of control, complete-the-collection with paid randomness.

King, Delfabbro et al. (2019) used the term **"predatory monetisation"** for schemes that disguise or withhold long-term cost until players are already invested.

### Grey areas: persuasion vs manipulation

| Mechanic | Ethical version | Dark version |
|---|---|---|
| Timer | Restock every 5 min, free to check | "Offer ends in 00:59" that resets on rejoin |
| Streak | Freezes, grace day, soft reset | Lose everything; guilt notifications |
| Scarcity | Truly limited seasonal cosmetic, announced in advance | Fake "last chance" that returns next week |
| Random reward | Free drops; paid boxes with odds + pity | Hidden odds, near-miss animations |
| Discount | Real sale vs a real past price | Invented "was 999" anchor |
| Currency | One premium currency, Robux price shown | Robux → gems → coins → keys |
| Upsell | Shown after a success, easy dismiss | After a loss, close button hidden |
| Social | Co-op bonus | "Invite 5 friends to unlock" |

A useful test (Eyal's Manipulation Matrix + common sense): **Would I be happy if the user fully understood what I am doing? Would I use this myself? Would I be comfortable seeing it described in a news article about kids?**

## Dark patterns researchers keep finding on Roblox

A University of Sydney study (Prof. Marcus Carter, May 2026) found deceptive or misleading purchases in **14 of 15** popular Roblox experiences sampled. Tactics named:

- Fake discounts / inflated "worth" prices with no evidence they were ever real
- Hiding real-money value (layered currencies: Robux → gems → coins)
- Misrepresenting reward odds; "near-miss" visuals
- Implying upgrades are necessary; unclear consequences of not paying
- Pressure to spend right after a loss
- False urgency (countdowns, "limited" offers that keep returning)
- Pay-to-progress walls; loot-box style random rewards

A separate academic crawl found 59 of 82 Roblox worlds (71.9%) contained at least one manipulative or deceptive monetisation strategy.

## How common dark patterns are elsewhere (and how well they work)

| Study | Finding |
|---|---|
| Mathur et al., "Dark Patterns at Scale", CSCW 2019 | Crawled about 11,000 shopping sites; found 1,818 dark-pattern instances on about 11% of them, 183 sites clearly deceptive (fake countdowns, fake low-stock, fake activity messages) |
| Di Geronimo et al., "UI Dark Patterns and Where to Find Them", CHI 2020 | 95% of 240 popular Android apps had at least one dark pattern (about 7 on average); most users didn't spot them |
| European Commission behavioural study on unfair commercial practices (2022) | 97% of the most popular websites and apps used by EU consumers showed at least one dark pattern (from knowledge) |
| Luguri and Strahilevitz, *Journal of Legal Analysis* (2021), about 1,900 US adults | Mild dark patterns roughly **doubled** acceptance of a dubious paid service and aggressive ones nearly **quadrupled** it; less-educated participants were more affected; mild patterns caused little backlash, which is why they spread |
| Gray, Kou, Battles, Hoggatt and Toombs, CHI 2018 | Practitioner taxonomy: nagging, obstruction, sneaking, interface interference, forced action |

**Why this matters to a small dev:** dark patterns work in the short run, which is exactly why regulators now go after them directly instead of waiting for complaints. The Luguri result also explains the "it's only mild" excuse: mild patterns are effective **and** invisible, so they're the ones that slip into your own design. Audit for them deliberately.

*Update 2026-11-28:* the Commission adopted the Digital Fairness Act proposal on 2026-11-11 (COM(2026) 1100). It's now with Parliament and Council; check the adopted text for the final loot box and virtual currency wording ([[Dark Patterns and the Law - Regulation Tracker]]).

## Roblox policy you must follow

**Paid random items** (Creator Hub policy):
- Covers anything random bought directly *or indirectly* with Robux: eggs, crates, spins, keys, re-roll tokens, enchant/upgrade chances, luck boosts, pity systems.
- Show **all outcomes and numerical odds before purchase**, as percentages summing to 100%. A pop-up is allowed behind a labelled "Info/Details" button, not a bare (i) icon.
- Boosters must explain their effect numerically and update odds live while active.
- Check `PolicyService:GetPolicyInfoForPlayerAsync()` → `ArePaidRandomItemsRestricted`. For restricted users, offer a free path, a fixed order, a direct purchase priced at expected value, or hide/block the item. Use `IsPaidItemTradingAllowed` for trading of paid random outcomes.
- Free random rewards earned in play do not need odds disclosure.

**Roblox Kids and Select accounts (rolled out from early June 2026)**:
- **Roblox Kids** (5–8): only experiences labelled Minimal or Mild; all communication off by default.
- **Roblox Select** (9–15): experiences up to Moderate; default chat settings unchanged.
- **Standard** (16+): unchanged. Users without an age check get limited game access and no communication.
- To be eligible for Kids/Select, creators need ID verification, 2-step verification and an active **Roblox Plus** subscription. Experiences are evaluated in real time (based on 16+ players' behaviour and reports) and labelled. Sensitive-issue games, **social hangouts** and **free-form drawing** games are excluded by default. Roblox said it would move to IARC global age ratings later in 2026 (**check status**).
- Parents (through age 15) can block games, manage chat and approve otherwise unavailable games.

**Kids and Select media-feed rule (2026-08-25)**: games are excluded from these placements if they have a media feed (short videos/images/posts) that moves on its own (autoplay/infinite scroll) **and** rewards or implies rewards for continued viewing. Player-initiated, rate-limited rewarded video ads are not restricted.

**Chat and age checks (Dec 2025 to Jan 2026, continuous checks from Feb 2026)**: chat requires an age check (facial estimation, or ID for 13+). Users are bucketed <9, 9–12, 13–15, 16–17, 18–20, 21+ and chat with similar ages. Chat is off by default for under-9s without parental consent. Roblox also runs ongoing behaviour-based checks to catch wrong ages. Do not build features that push kids to move chat elsewhere.

## Legal precedent (summary)

| Case | Year | Amount | Lesson |
|---|---|---|---|
| FTC vs Epic (Fortnite) | Final March 2023 | $245M refunds + $275M COPPA | Confusing buttons caused accidental buys; charging without consent; locking accounts after chargebacks |
| FTC vs HoYoverse (Genshin Impact) | Jan 2025 (proposed order) | $20M | Loot boxes sold to kids; confusing virtual currency; misleading odds. Must stop selling loot boxes to under-16s without parental consent and let players buy boxes directly with dollars |
| FTC vs Amazon (Prime) | Sept 2025 | $2.5B ($1B penalty + $1.5B refunds to ~35M customers) | Dark patterns to enrol; hard cancellation ("Iliad" flow) |

Also: the FTC's 2024 "click-to-cancel" rule was **vacated** by the Eighth Circuit on 2025-07-08 on procedural grounds. The FTC restarted rulemaking in early 2026 and keeps enforcing ROSCA (the US online subscription law) case by case. Many US states have their own auto-renewal laws. More: [[Dark Patterns and the Law - Regulation Tracker]].

## Loot boxes and gambling risk

- Zendle & Cairns (2018, n=7,422) linked loot-box spending to problem-gambling severity more strongly than other in-game spending. A replication (n=1,172) found a similar effect. Zendle told UK Parliament the link was stronger in adolescents.
- The causal direction is unresolved (cross-sectional data), but regulators treat it as a child-safety issue.
- Rules are tightening: Belgium treats paid loot boxes as gambling (2018); Brazil's ECA Digital (Law 15.211, in force 2026-03-17) bans loot boxes in games aimed at or likely to be accessed by minors; the EU DFA proposal would ban paid "variable reward systems" for minors.

## Ethical monetisation by platform

| Platform | Good models | Avoid |
|---|---|---|
| Roblox | Cosmetics, game passes for convenience (2x speed, extra slot), free-track season pass, honest boosts with numbers, direct-buy pets alongside eggs | Paid-only power walls, hidden odds, multi-layer currencies, prompts after deaths |
| Web app | Freemium with a clear limit, monthly + annual plans, honest trial with reminder, self-serve cancel | Pre-ticked add-ons, hidden renewals, cancel-by-phone |
| Desktop utility | One-time licence or "pay what you want", free core + Pro features, perpetual fallback licence for subscriptions | Nag screens every launch, features removed after update, trial that deletes settings |
| Mobile habit or workout app | Free core tracking, Pro for history, widgets and plans; honest trial with reminder | Paywalling past data, guilt notifications, streak repair sold after a miss |
| Discord bot | Free core features, per-server premium for limits and extras, cosmetic perks | Paywalling features that were free, pay-to-win economy items, DMs pushing premium |
| Security app (password manager, 2FA app) | Free core security (never paywall basic safety), Pro for sharing/sync/extra | Fear-based upsells ("your accounts are at risk unless you upgrade") |

## Code: honour PolicyService before showing a paid egg (Luau)

Not compiled or run. Server-side check; call it before offering any Robux-bought random item.

```lua
--!strict
local PolicyService = game:GetService("PolicyService")

local function canSellPaidRandom(player: Player): boolean
	local ok, info = pcall(function()
		return PolicyService:GetPolicyInfoForPlayerAsync(player)
	end)
	if not ok or info == nil then
		return false -- fail closed: hide the paid random item if we can't check
	end
	return not info.ArePaidRandomItemsRestricted
end

-- Usage: if not canSellPaidRandom(player) then show the direct-buy or free option instead
return canSellPaidRandom
```

## UK / EU / US side by side for paid randomness, currency and kids (as of 2026-12)

Not legal advice; sources and dates in [[Dark Patterns and the Law - Regulation Tracker]].

| Practice | UK | EU | US |
|---|---|---|---|
| Paid loot boxes for adults | Allowed; industry principles (odds, parental controls) | Allowed; odds expected; DFA proposal would add an opt-out switch | Allowed; FTC acts on deception (HoYoverse 2025) |
| Paid loot boxes for minors | Industry principles: no purchase by under-18s without parental consent | DSA Art. 28 guidelines (July 2025) ask platforms to restrict them; DFA proposal (2026-11-11) would ban them | HoYoverse order: no loot boxes to under-16s without parental consent (that company only); no general ban |
| Virtual currency | CMA: real price must be clear (DMCC Act enforcement since 2025-04-06) | CPC key principles (2025-03-21): show real-money price, avoid leftover-currency bundles; DFA proposal would require it | FTC: currency fog was part of the Epic and HoYoverse cases |
| Fake urgency / scarcity / reference prices | Banned (DMCC Act Schedule 20 blacklist) | Banned (UCPD Annex I); DFA adds more | Deceptive under FTC Act Section 5; state laws |
| Direct exhortation to children to buy | Banned (UK blacklist mirrors UCPD) | Banned (UCPD Annex I point 28) | FTC Section 5; COPPA for data |
| Elsewhere | Brazil: minors must be age-verified out of paid loot boxes or given a version without them (since 2026-03-17); Belgium treats paid loot boxes as gambling; Australia classifies them M or higher | | |

## Ethical monetisation by the numbers (starting values)

| Topic | Starting value | Why |
|---|---|---|
| Premium currency layers | 0–1 | Each layer hides the real price; regulators cite currency fog |
| Currency bundle sizes | Match common item prices so no leftover is forced (e.g. items cost 100/250/500, bundles of 100/250/500/1,000) | CPC principles criticise forcing leftover currency |
| Pity limit on paid random items | Guaranteed top-tier within a stated number of pulls; expected spend to guarantee ≤ ~3–5× the price of a direct-buy equivalent | Caps worst-case spend; must be shown with odds on Roblox |
| Direct-buy alternative | Every paid random item also obtainable directly at roughly its expected-value price | HoYoverse order pattern; Roblox restricted-player path |
| Shop prompt cool-down after a loss | ≥ 30 s, and never as an auto-popup | "Pay after loss" is a named dark pattern |
| Purchase confirmation | Always a second step; buttons don't move between screens | Epic case (accidental purchases) |
| Spending limits for minors | Respect platform parental limits; never bypass them with in-game currency gifts | Child-safety expectation in all three regions |
| Subscription trial reminder | 3 days before charge (mobile stores send their own too) | UK regime from spring 2027; good practice everywhere |
| Cancel flow | ≤ 2 clicks, one optional survey question | Amazon case; DFA cancel button |

### Code: odds and pity sanity checks (TypeScript)

Not run — check before use. Run in CI against the item catalogue so a bad odds table never ships.

```ts
export interface Outcome { id: string; weight: number }  // weights, not percentages
export interface PaidBox { id: string; priceRobux: number; outcomes: Outcome[]; pityPulls?: number; pityItemId?: string }

export function oddsPercent(box: PaidBox): Record<string, number> {
  const total = box.outcomes.reduce((s, o) => s + o.weight, 0);
  if (total <= 0) throw new Error(`${box.id}: weights must sum to > 0`);
  return Object.fromEntries(box.outcomes.map((o) => [o.id, (100 * o.weight) / total]));
}

// Expected pulls to get an item with probability p, with a hard pity cap at N pulls.
export function expectedPullsWithPity(p: number, n: number): number {
  // E = sum_{k=1..n} P(not yet obtained before pull k) = (1 - (1-p)^n) / p
  return (1 - Math.pow(1 - p, n)) / p;
}

export function checkBox(box: PaidBox): string[] {
  const problems: string[] = [];
  const odds = oddsPercent(box);
  const sum = Object.values(odds).reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 100) > 1e-6) problems.push(`${box.id}: odds sum to ${sum}`);
  for (const [id, pct] of Object.entries(odds)) {
    if (pct > 0 && pct < 0.001) problems.push(`${box.id}: ${id} below 0.001% is not meaningfully displayable`);
  }
  if (box.pityItemId && box.pityPulls) {
    const p = (odds[box.pityItemId] ?? 0) / 100;
    const worstCase = box.pityPulls * box.priceRobux;
    const expected = expectedPullsWithPity(p, box.pityPulls) * box.priceRobux;
    problems.push(`${box.id}: pity item expected cost ${expected.toFixed(0)} R$, worst case ${worstCase} R$ (show both in the odds panel)`);
  }
  return problems;
}
```

Example: a 1% item with pity at 90 pulls costs about 59.5 pulls on average (`(1 − 0.99^90) / 0.01`) and at most 90. Showing "at most 90 opens" next to the odds is honest and simple.

### Code: catching fake timers and pre-ticked boxes in a web checkout (Playwright)

Not run — check before use. A regression test that fails if a countdown resets on reload or a paid add-on is pre-selected.

```ts
import { test, expect } from "@playwright/test";

test("offer countdown does not reset on reload", async ({ page }) => {
  await page.goto("/pricing");
  const timer = page.getByTestId("offer-countdown");
  if (await timer.count() === 0) return; // no timer: nothing to check
  const before = await timer.getAttribute("data-ends-at"); // server-provided ISO end time
  await page.reload();
  const after = await timer.getAttribute("data-ends-at");
  expect(after).toBe(before);
});

test("no paid add-on or marketing opt-in is pre-checked", async ({ page }) => {
  await page.goto("/checkout");
  const checked = page.locator('input[type="checkbox"][data-paid-addon], input[type="checkbox"][data-marketing]');
  for (const box of await checked.all()) {
    await expect(box).not.toBeChecked();
  }
});
```

## Second worked example: ethical premium for a Discord economy bot

**Product:** an economy and minigame bot (coins, shop, fishing, pets) used in 3,000 servers, many with teen members.

| Decision | Ethical choice | Rejected alternative |
|---|---|---|
| What premium sells | Per-server premium (more shop slots, custom currency name and emoji, analytics) and member cosmetic profile themes | Coin packs that buy leaderboard rank (pay-to-win) |
| Random rewards | Free fishing and pet drops with odds shown in `/odds` | "Mystery crates" bought with real money; under Discord's teen-default settings and Brazil/EU direction, paid randomness for teens is a liability |
| Gambling-style games | Coin flip and slots with in-game coins only, no purchase of coins with money, and owners can disable them | Selling coins that feed casino games; that resembles gambling and many servers are teen-heavy |
| Currency | One soft currency, earned only | Premium gems bought with money and converted to coins |
| Prompts | `/premium` command and a link in `/help`; no DMs | DMing members "Upgrade your server!" |
| Cancel | Through Discord's own subscription management (if sold via Discord) or the web dashboard in two clicks | Email-only cancellation |
| Old features | Everything that was free stays free; new premium features only | Moving `/daily` behind premium |

Measures: premium conversion per weekly active server, refund requests, owner complaints mentioning "pay to win" or "scam", and kick rate after the premium launch (should not rise). Platform rules for selling through Discord are in [[Discord Bot Monetisation and Growth]].

## What great looks like (monetisation acceptance checklist)

- [ ] Every price is shown in real money or the platform currency, with at most one premium layer
- [ ] Every paid random item: odds in a labelled panel, pity disclosed with expected and worst-case cost, direct-buy alternative, restricted players handled (fail closed)
- [ ] CI checks: odds sum to 100%, no pre-ticked paid boxes, timers driven by server-side end dates
- [ ] No shop prompt within 30 s of a loss; no prompt on first join
- [ ] Cancel ≤ 2 clicks; reminder before trial conversion and annual renewal
- [ ] Monetisation guardrails on the dashboard: purchase-after-loss, refund rate, spend concentration, "scam / pay to win" mentions
- [ ] A written "never do" list in the spec, reviewed before each monetisation change

## Common AI mistakes with monetisation

- **Generating "limited time" offers with client-side timers** that reset on reload. Use server end dates.
- **Writing odds as text that can drift from the real weights.** Generate the odds panel from the same data the server rolls with.
- **Adding a second premium currency** "for flexibility". It hides real prices.
- **Fail-open `PolicyService` checks** (sell when the call errors).
- **Copying mobile F2P offer cadences** (pop-ups every session) into kids' games.
- **Assuming a proposal (DFA) is law, or that it isn't coming.** Build to its direction; check the tracker for status.

## Measuring whether monetisation is healthy

- **Refund and chargeback rate** (web/desktop) and support tickets tagged "didn't mean to buy".
- **Payer retention**: do payers stay longer? If payers churn faster than non-payers, buyers feel regret.
- **Review sentiment**: "pay to win", "scam", "greedy" mentions per week ([[App User Preferences and Reviews]]).
- **Spend concentration**: if a tiny % of players (often kids) make most revenue through random items, that is a risk, not a win.
- **Purchase after loss**: % of purchases within 10 s of a death or failure. Should be low; if high, your UI is pushing it.

## Ethical design checklist

- [ ] Real-money value always visible (show Robux price, avoid >1 premium currency layer)
- [ ] Odds shown for every paid random item. Boosters explained numerically
- [ ] Confirmation step on every purchase; no purchase button where a "close" button usually sits
- [ ] No fake "was X" prices, no reset-on-rejoin countdown timers
- [ ] No pay prompts immediately after a loss or death
- [ ] Free progression path exists for everything that affects power
- [ ] Rewarded ads are opt-in and rate-limited; no reward-for-watching feeds
- [ ] Missing a day costs at most a bonus, never core progress
- [ ] Respect `PolicyService` restrictions per player
- [ ] Trials remind before charging; cancellation is as easy as sign-up
- [ ] No confirmshaming copy on decline buttons
- [ ] Marketing consent is opt-in, not pre-ticked

Celia Hodent's position: ethical design is not simple for studios under money pressure, but it is a UX responsibility. Treat it as part of quality.

## Worked example

**Auditing and rebuilding the egg shop in an example Roblox simulator.**

**Before (as first built):**

| Screen element | Problem | Pattern |
|---|---|---|
| "MEGA DEAL! ~~2,000~~ 499 Robux" pack | The 2,000 price never existed | Fake reference price |
| Countdown "Offer ends 04:59" | Resets on rejoin | Fake urgency |
| Odds behind a bare (i) icon | Policy needs a labelled button | Hidden odds |
| "x3 Luck" game pass | No numbers for the effect | Unexplained booster |
| Gems bought with Robux; eggs cost gems | Two currency layers hide the real price | Currency fog |
| Shop pops up after the player loses a boss fight | Spending prompt at a low moment | Pay after loss |
| Close button small, top-left, grey | Visual interference | Interface interference |

**After:**

| Element | Fix |
|---|---|
| Pack | Shown at its real price; a "Starter Pack" saving is stated against buying items separately, using real current prices |
| Timer | Only for real, announced events with a fixed end date shown ("Ends Sunday 18:00 UTC") |
| Odds | Labelled "Odds" button on every egg; percentages to 100%; Shiny and pity rules listed |
| Luck pass | "Legendary 0.5% → 1.0%, Mythic 0.05% → 0.1%", and the egg odds panel updates live while active |
| Currency | Eggs priced in coins (earned) or directly in Robux; no gem layer |
| Shop timing | Never within 30 s of a death or loss; never on first join |
| Close button | Large, top-right, same contrast as the buy button |
| Restricted players | `canSellPaidRandom()` fails closed; restricted players see a direct-buy pet at expected-value price instead |

**Events to track:**

| Event | Property | Healthy sign |
|---|---|---|
| `shop_opened` | source (button / prompt) | Most opens are player-initiated |
| `odds_viewed` | egg id | Rising over time (players trust it) |
| `purchase_prompt_shown` | seconds since last death | Never under 30 |
| `purchase_completed` | product, Robux | — |
| `purchase_after_loss` | product | Zero by design |
| `policy_restricted_shown_alt` | — | Restricted players still have a path |

**Business check after 4 weeks:** compare Robux per DAU, payer conversion, payer D30 retention and thumbs-up ratio with the old shop. Expect conversion to dip slightly at first; the goals are payer retention at least as good as non-payers, fewer "scam" comments, and a game that stays eligible for Select accounts.

## Pitfalls

- **"Everyone does it."** Fix: the Sydney study shows that is exactly why regulators are looking at Roblox now.
- **Odds hidden behind a bare (i) icon.** Fix: labelled "Odds" or "Details" button.
- **Luck boost without numbers.** Fix: "+25% chance of Rare (5% → 6.25%)" and live-updating odds.
- **Fail-open PolicyService check.** Fix: if the call fails, hide the paid random item.
- **Cancellation buried in settings.** Fix: one click from the account page.
- **Copying mobile F2P patterns to a kids' audience.** Fix: assume a child is playing unless you know otherwise.
- **Thinking "mild" patterns are harmless.** Fix: Luguri and Strahilevitz found mild patterns are effective and cause little backlash, which is why they're the most common; audit for them.

## FAQ

**Is a countdown timer always a dark pattern?**
No. A real event with a fixed, announced end is fine. A timer that resets, or an offer that "ends" and returns next week at the same price, is fake urgency and illegal under UK and EU consumer law.

**Can I sell eggs on Roblox?**
Yes, with numeric odds before purchase, boosters explained in numbers, `PolicyService` honoured (fail closed) and a free or direct-buy alternative for restricted players ([[Monetisation Policy, Safety and Age Rules]]).

**Is "pay to skip" OK?**
For adults, skipping a wait you could also play through is a convenience. It turns dark when the wait was added only to sell the skip, or when it's pushed at children.

**What about a "Starter Pack" deal?**
Fine if the saving is real (compared with current prices of the same items) and it isn't pushed in the first seconds of play.

**Are rewarded ads ethical in a Roblox game?**
If they're player-started, rate-limited and the reward is fair. Autoplaying feeds that reward watching exclude a game from Kids/Select placements since 2026-08-25.

**How do I monetise a security app (password manager, 2FA app) without fear?**
Keep core security free (storing secrets, autofill or codes, generator, breach check). Charge for sync, sharing, family plans and extras. Never use "you'll be hacked" copy to sell.

**Do one-time licences avoid all of this?**
Mostly. You still need a clear price including tax, an honest trial, no pre-ticked installer bundles and a fair refund policy.

**How do I know if my monetisation is hurting players?**
Watch purchases after losses, spend concentration among likely minors, payer churn vs non-payer churn, refund requests and "scam" or "pay to win" mentions in reviews.

**How should a pity system be shown?**
Next to the odds: "Guaranteed Legendary within 90 opens. Average cost about 60 opens." Compute both from the real weights (code above).

**Can a Discord bot have casino-style games?**
Only with earned, non-purchasable coins, with owners able to switch them off, and with care for teen-heavy servers. Selling the coins that feed them makes it gambling-like.

## Unverified / changes fast

- UK/EU/US side-by-side table re-checked against secondary sources on 2026-12-01; UK loot box industry principles and Australia classification details are from knowledge.
- Starting values in "Ethical monetisation by the numbers" are practitioner guidance, not legal thresholds.
- Roblox's IARC rating switch timing and Kids/Select eligibility details may change; re-check the Creator Hub.
- HoYoverse order was a proposed settlement at time of reporting; check final court approval.
- EU DFA is a proposal (2026-11), not law; years of negotiation are expected.
- Brazil's loot-box ban scope for adult-rated games is reported inconsistently. *Update 2026-11-28:* law-firm summaries of the implementing decree say games must verify age or offer a loot-box-free version to minors, tied to the age rating, so adult-rated games can still sell loot boxes to verified adults.
- Mathur et al. (2019), Di Geronimo et al. (2020), the 2022 EC study and Luguri and Strahilevitz (2021) figures are from knowledge.

## Real-world references

- [[Reading List - Books for App and Game Developers]]: the $100M Offers caveat on fake scarcity and urgency.
- [[Platform Policies and Guidelines Directory]]: Roblox, Apple, Google and CMA policy links.
- [[Monetisation Policy, Safety and Age Rules]]: Roblox's rules in implementation detail.
- Brignull, H. (2023), *Deceptive Patterns: Exposing the Tricks Tech Companies Use to Control You*, Testimonium; site: https://www.deceptive.design
- Zagal, J., Björk, S. and Lewis, C. (2013), "Dark Patterns in the Design of Games", FDG 2013.
- Mathur, A. et al. (2019), "Dark Patterns at Scale: Findings from a Crawl of 11K Shopping Websites", CSCW: https://doi.org/10.1145/3359183 (DOI from knowledge)
- Roblox Creator Hub, paid random items: https://create.roblox.com/docs/production/monetization/paid-random-items
- FTC, "Bringing Dark Patterns to Light" (2022): https://www.ftc.gov/reports/bringing-dark-patterns-light (URL from knowledge)

## Sources

- https://www.sydney.edu.au/news-opinion/news/2026/05/17/inside-the-pay-to-play-world-of-roblox-targeting-children-.html (14 of 15 experiences)
- https://yaeleiger.github.io/assets/papers/Roblox-conpro.pdf (59 of 82 worlds)
- https://create.roblox.com/docs/production/monetization/paid-random-items
- https://create.roblox.com/docs/production/monetization/randomized-virtual-items-policy
- https://devforum.roblox.com/t/roblox-kids-and-select-new-restrictions-on-reward-driven-media-feeds/4829188
- https://about.roblox.com/en-au/newsroom/2026/04/introducing-roblox-kids-and-select-accounts (account types, creator requirements; checked 2026-11)
- https://about.roblox.com/newsroom/2026/02/moving-beyond-self-reported-age (continuous age checks)
- https://about.roblox.com/newsroom/2026/01/roblox-age-checks-required-to-chat
- https://about.roblox.com/newsroom/2025/11/roblox-requires-age-checks-limits-minor-and-adult-chat
- https://techcrunch.com/2026/01/07/roblox-now-requires-all-users-globally-to-complete-age-checks-to-access-chat/
- https://www.ftc.gov/news-events/news/press-releases/2024/12/ftc-sends-refund-payments-consumers-impacted-epic-games-unlawful-billing-practices
- https://www.pbs.org/newshour/nation/fortnite-maker-epic-games-to-settle-ftc-case-pay-520-million-in-penalties-and-refunds
- https://ftc.gov/business-guidance/blog/2025/01/level-tips-businesses-ftcs-settlement-genshin-impact-developer-hoyoverse (HoYoverse $20M; checked 2026-11)
- https://www.jurist.org/news/2025/09/ftc-settles-amazon-prime-deceptive-practices-suit-for-2-5b/ (Amazon $2.5B; checked 2026-11)
- https://gibsondunn.com/ftc-restarts-negative-option-rulemaking-after-eighth-circuit-vacatur-enforcement-under-rosca-continues/ (click-to-cancel vacatur; checked 2026-11)
- https://thenextweb.com/news/eu-digital-fairness-act-loot-boxes-dark-patterns (DFA proposal; checked 2026-11)
- https://www.pcgamer.com/gaming-industry/brazils-president-has-signed-a-ban-on-selling-loot-boxes-to-minors-as-part-of-a-larger-online-child-safety-law
- https://committees.parliament.uk/writtenevidence/83/html/ (Zendle written evidence)
- https://www.open-access.bcu.ac.uk/14466/1/Spicer_Loot_Boxes_Problem_Gambling_2021.pdf (Spicer et al. 2021 review)
- https://www.deceptive.design/brands/roblox (Brignull's catalogue)
- https://gamedeveloper.com/design/former-i-fortnite-i-ux-lead-digs-into-ethical-game-design
- Zagal, Björk & Lewis (2013), "Dark Patterns in the Design of Games", FDG 2013 (from knowledge)
- https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors (DSA Art. 28 guidelines: loot boxes and virtual currencies; checked 2026-12-01)
- https://www.reedsmith.com/en/perspectives/2025/03/qas-on-the-eu-consumer-protection-authorities-joint-guidance-paper (CPC virtual currency principles)

## Related

- [[Player & User Psychology MOC]]
- [[Dark Patterns and the Law - Regulation Tracker]] · [[Monetisation Policy, Safety and Age Rules]] · [[Monetisation]]
- [[Retention Mechanics That Work]] · [[Habit and Streak Design]] · [[Player Motivation Models]]
- [[Paywalls and Upgrade Prompts in Desktop Apps]] · [[Free vs Pro Feature Splits]] · [[What to Build - Small Dev Takeaways]]
- [[Discord Bot Monetisation and Growth]] · [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]
