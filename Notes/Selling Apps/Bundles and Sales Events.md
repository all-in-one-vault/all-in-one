---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, discounts, steam, bundles, marketing]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "When and how to discount a desktop utility or indie game: the Steam sale calendar to mid-2027 and its cooldown rules, Steam bundles (Complete the Set vs Must Purchase Together, 95% cap, collaborative bundles), Humble/Fanatical/itch.io key bundles, Windows giveaway sites, BundleHunt/StackSocial/AppSumo lifetime deals with honest pros and cons, a Black Friday/Cyber Monday playbook with dates and UK, EU and US price-reduction rules, and how to measure whether a sale helped."
use-when: ["planning a Black Friday, Cyber Monday or seasonal sale", "deciding whether to join a Steam seasonal sale or themed fest", "setting up a Steam bundle with your own or another developer's app", "weighing a Humble, Fanatical, StackSocial, BundleHunt or AppSumo deal", "writing sale emails and banners without breaking pricing law", "measuring whether a discount made money"]
stack: [steam, paddle, polar, humble, appsumo]
level: intermediate
---

# Bundles and Sales Events

> Price-reduction rules below are a summary, **not legal advice**. Platform terms (Steam, Humble, AppSumo) are contracts; read the current version before you sign up.

> [!summary] TL;DR
> - **Steam calendar:** Black Friday hub **2026-11-26 → 11-30** (normal discount cooldown applies, it is **not** exempt), **Winter Sale 2026-12-17 → 2027-01-04**, Desktop Companion Fest 2027-01-14 → 18, Next Fest 2027-02-22 → 03-01, **Spring Sale 2027-03-18 → 25**, **Summer Sale 2027-06-24 → 07-08**, Autumn Sale 2027 TBD. Seasonal sales need the product released **30+ days** before the start.
> - **Steam bundles** are the cheapest, safest "bundle": Complete the Set (buyers pay only for what they don't own) or Must Purchase Together; up to **95%** bundle discount; **Collaborative Bundles** with other developers' tools.
> - **Key bundles** (Humble, Fanatical, itch.io) bring reach but pay pennies per key and flood the grey market. Worth it for an older game; rarely for a $5 utility.
> - **Lifetime-deal sites** (AppSumo, StackSocial, BundleHunt): cash up front, deal-hunter buyers, support forever. AppSumo's split is **negotiated** (it disputes the "70% to AppSumo" claim). Never sell lifetime access to anything with running costs (sync, AI).
> - **Black Friday playbook:** 30–40% off for ~5 days (Fri → Cyber Monday), set up 4 weeks ahead, email the list 3 times, and use a **genuine** "was" price (UK CMA rules; in the EU the reference price is the **lowest price in the prior 30 days**; in the US the FTC and state laws such as California's expect a genuine recent price). No fake countdowns.
> - **Measure**: compare sale-week net revenue with the baseline and count the dip after. A sale that only pulls forward buyers who'd pay full price is a loss.

> [!note] Status on 2026-12-01
> Black Friday 2026 on Steam ended 2026-11-30. The next Steam dates that matter are the **Winter Sale (2026-12-17 → 2027-01-04)**, the February Next Fest and the **Spring Sale (2027-03-18 → 25)**. If you ran an own-site Black Friday discount, the EU 30-day lowest-price rule affects any "was" price you show before about 2026-12-30.

## Use this note when

- A sale season is coming and you need a plan by date.
- Someone offers you a bundle or lifetime-deal slot.

Read instead:
- Steam launch discount, discount cooldowns and base price points → [[Pricing Models for Desktop Utilities]].
- Lifetime vs subscription maths → [[Subscriptions vs One-Time vs Lifetime Deals]].
- Creator codes and affiliates during sales → [[Affiliate and Creator Partnerships]].
- Dark patterns and the law (fake urgency) → [[Dark Patterns and the Law - Regulation Tracker]] and [[Dark Patterns and Ethical Monetization]].

## The Steam calendar (from Steamworks "Upcoming Events", fetched 2026-11-28)

| Event | Dates | Notes |
|---|---|---|
| Auto-Battler RPG Fest | 2026-11-16 → 11-23 | Themed fest (past) |
| **Black Friday 2026** | 2026-11-26 10:00 PT → 11-30 10:00 PT | Not an official fest; Specials hub. **Cooldown applies** |
| **Winter Sale 2026** | 2026-12-17 → 2027-01-04 | Seasonal; exempt from the discount cooldown |
| Desktop Companion Fest | 2027-01-14 → 01-18 | Themed; check the genre criteria (desktop pets/companions — a screenshot or audio tool probably doesn't fit) |
| Shop Keeper / Sheep / Couch Co-Op Fests | 2027-01-25 → 02-15 | Games only |
| Next Fest (February) | 2027-02-22 → 03-01 | Unreleased products with a demo |
| Rhythm Fest | 2027-03-08 → 03-15 | |
| **Spring Sale 2027** | 2027-03-18 → 03-25 | Seasonal |
| Dinos vs Robots, Racing, Witch, Fighting, RTS, Mountaineering Fests | 2027-03-29 → 06-03 | Genre fests |
| Next Fest (June) | 2027-06-14 → 06-21 | |
| **Summer Sale 2027** | 2027-06-24 → 07-08 | Seasonal, biggest of the year |
| Autumn Sale 2027 | TBD | No Autumn Sale 2026 appears on the page |

Steam discount rules (summary; full rules in [[Pricing Models for Desktop Utilities]]):
- Seasonal sales: the product must be released **at least 30 days before** the event starts; submit the discount on the Discount Management page.
- Outside seasonal sales: a **30-day cooldown** between discounts, and none for 30 days after launch or a base-price rise. Black Friday is **not** exempt, so a discount ending after 2026-10-27 blocked a 2026-11-26 Black Friday discount.
- Themed fests prioritise discounted products but also accept free, coming-soon and demo titles that fit the theme.

For software on Steam, seasonal sales are the main lever. Utilities get less sale traffic than games, but a 30–50% Winter or Summer discount on a $5–8 tool is a common pattern (practitioner view).

## Steam bundles

| Type | How it works | Use it for |
|---|---|---|
| **Complete the Set** | Buyer pays only for items not already owned, minus the bundle discount; giftable | Your audio switcher + FPS overlay + crosshair app: owners of one get the rest cheaply |
| **Must Purchase Together** | Only buyable if the customer owns none of the items; giftable | Base app + one DLC/soundtrack |

Rules (Steamworks bundles doc, fetched 2026-11-28):
- Bundle discount up to **95%**. The bundle itself can't run a timed or scheduled discount; its price follows the discounts on its contents.
- Price floors: each package in Complete the Set must stay above about **$0.49** (DLC-only packages exempt) or the bundle disappears in that country; Must Purchase Together totals at least **$0.58**.
- A game page shows up to **three** bundles.
- You need "Manage pricing and discounts" permission on every item; use **Collaborative Bundles** to bundle with another developer's product.
- Bundles can mix games, software, video and DLC. Changing a bundle discount does **not** trigger wishlist emails.
- Removing items leaves past buyers unaffected; adding to Complete the Set lets owners buy just the new item.
- Whether bundle discounts count against cooldowns isn't stated on the page (**unverified**).

Collaborative idea for a gaming utility: a "Competitive FPS Toolkit" with a non-competing developer's tool (e.g. an audio EQ or mouse tool) at 15–20% bundle discount. Each developer's page shows the bundle to the other's audience.

## Key bundles and storefront bundles

| Outlet | What it is | Developer share | Pros | Cons |
|---|---|---|---|---|
| **Humble Bundle** (bundles) | Curated, time-limited, mostly games; some software bundles | Humble keeps at least **15%**, often 15–30% by bundle; rest split between publishers and charity; terms negotiated and confidential | Huge reach; looks reputable | Pays very little per key; you usually can't pitch your way in as a tiny utility; keys flood resale sites |
| **Humble Store** | Ordinary storefront selling Steam keys | Store-level split (**unverified** current rate) | Extra shop window | Small volumes for software |
| **Fanatical** | Bundles and "build your own bundle"; key-based | Negotiated (**unverified**) | Regular bundles, BF events | Same key-resale risk |
| **itch.io bundles** | Creators can make bundles with others on itch | Set by bundle creator | Easy, indie-friendly | Niche audience for Windows utilities |
| **IndieGala** | Low-price key bundles | Negotiated (**unverified**) | Volume | Very low prices; grey-market reputation |

Steam key rules: Valve allows keys sold elsewhere but expects you not to give other stores' customers a better deal than Steam customers outside short promotions, and it can decline key requests (**unverified** exact wording; read "Steam Keys rules and guidelines" in Steamworks). A bundle at 90% off is typically treated as a promotion, but key requests can be refused if they look excessive.

## Windows giveaway and deal sites

| Outlet | Model | Fit for a Windows utility |
|---|---|---|
| **Giveaway of the Day** | One free licence per day for a limited time (download within 24 h, no updates) | Exposure + reviews; zero revenue; good for a new tool with an upgrade path (**unverified** current terms) |
| **SharewareOnSale** | Free or discounted Windows software promotions | Same; deal-hunter audience (**unverified** terms) |
| **BundleHunt** | Low-price build-your-own bundles, Mac-focused, some Windows | Developer earns a small fixed amount per unit (**unverified**); brand dilution risk |
| **StackSocial / StackCommerce** | Deals syndicated to big publisher sites (tech news shops); lifetime deals common | Revenue split negotiated (**unverified**); large one-off volume; buyers expect "lifetime" |
| **AppSumo** | Lifetime deals, mainly for SaaS and business tools | Revenue share **negotiated per partner**; paid monthly on revenue actually collected, refunds reduce it; e.g. a June sale paid in the first week of September. Partner terms effective 2026-06-15 include binding arbitration and a class-action waiver. "Select" is a premium badge for top partners |

## Lifetime deals: honest pros and cons

| Pros | Cons |
|---|---|
| Cash in weeks, without building an audience first | Low price anchors your product forever ("I got it for $39 on AppSumo") |
| Hundreds of users find bugs fast | Deal hunters collect tools; many never use them, some demand features loudly |
| Reviews and social proof | Lifetime support with no future revenue from those users |
| Can validate a B2B tool | Refund windows (AppSumo has a long guarantee period, **unverified** current length) pull back revenue |
| Visibility | Running costs (sync servers, AI calls) grow with every lifetime user |

Rough maths (made-up shares for illustration; real AppSumo splits are negotiated):

```
1,000 codes × $49 = $49,000 gross
Partner share 50%          → $24,500
Refunds 15%                → −$3,675
Net to you                 ≈ $20,800 for ~1,000 users with lifetime access
If each user costs $2/year in sync hosting, 5 years = $10,000 → half the deal gone
```

Rules if you do one:
- Only for a **local-only** product, or with a fixed cloud quota written into the deal.
- Define "lifetime" as the lifetime of **this product and major version**, with a device limit.
- Mark these licences (`tier: "ltd"`) so you can track support and conversion to paid upgrades ([[Licensing and Anti-Piracy]]).
- Do it **once**, early, and never for a product with running sync or cloud costs, or for a security product (the security work never stops).

## Black Friday / Cyber Monday playbook

Dates: Black Friday 2026 was **2026-11-27**, Cyber Monday is **2026-11-30**. Next year: Black Friday **2027-11-26**, Cyber Monday **2027-11-29**.

| When | Action |
|---|---|
| T−6 weeks | Decide the offer: discount %, which products, upgrade pricing for existing users. Check Steam's cooldown — no Steam discount may end within 30 days before the Steam BF hub starts |
| T−4 weeks | Create codes or sale prices in the MoR (Paddle discounts, Polar discounts, Stripe coupons) with **start and end times**; schedule the Steam discount; prepare banner and in-app notice |
| T−2 weeks | Tell affiliates/creators the dates and their codes ([[Affiliate and Creator Partnerships]]) |
| T−3 days | Email 1 to the list: "Black Friday starts Friday, here's what's coming" |
| T0 (Fri) | Switch on; email 2 with the offer; post on Discord, Reddit (where allowed), socials |
| T+3 (Mon) | Email 3 "Last day — Cyber Monday" |
| T+4 | Switch off on time; remove banners; log results |
| T+14 | Compare with baseline; write the retrospective |

Offer guidance for utilities:
- **30–40% off** is enough for a £10–30 / $12–40 / €10–35 tool; 50%+ trains buyers to wait.
- Give **existing users** something: upgrade discount to the next major version, or the other app in your bundle at 50%.
- A "**bundle everything**" price beats a deeper single discount once you have 2–3 products.
- Keep Steam and own-site discounts roughly equal.

### Price-reduction rules (UK, EU and US)

- **UK:** CMA guidance on pricing practices and the Digital Markets, Competition and Consumers Act 2024 (CMA direct enforcement of consumer law since 2025-04-06, fines up to 10% of global turnover). The "was" price must be a **genuine** recent selling price, not one set briefly to inflate the discount. Fake scarcity or countdown timers that reset are misleading.
- **EU:** under the Price Indication Directive (Article 6a, from the Omnibus Directive), an announced price reduction must show the **lowest price applied in the 30 days before** the reduction as the reference price.
- **US:** the FTC's Guides Against Deceptive Pricing (16 CFR Part 233) say a "former price" must be one you actually offered in good faith for a reasonably substantial period; some states are stricter (California's law, for example, ties a "was" price to the prevailing price in the previous three months). No fixed 30-day rule as in the EU (**not re-checked**).
- With an MoR the MoR is the seller, but **you** write the sale copy, so these rules are yours to follow in practice.

### Email template (Black Friday, day 1)

```text
Subject: [Product] Pro is 35% off until Monday

Hi [first name],

Until 2026-11-30 18:00 UTC, [Product] Pro is [£9.74 / $11.04 / €9.74] instead of [£14.99 / $16.99 / €14.99].

- Per-game audio rules that switch automatically
- Works with any USB or Bluetooth headset, no injection, anti-cheat safe
- One payment, yours to keep, 30-day refund

[Get Pro for £9.74 / $11.04 / €9.74] → https://example.com/pro?utm_source=email&utm_campaign=bf2026

Already have Pro? [Other app] is 50% off for you with code PROOWNER.

[Your name]
You're getting this because you joined the [Product] list. Unsubscribe: [link]
```

## Other sale moments for a utility seller (any region)

| Moment | Why |
|---|---|
| Major version launch | Real news + upgrade pricing |
| Steam Spring/Summer/Winter Sales | Traffic you can't buy |
| Back to school (August–September in the UK, US and most of the EU) | Student discount push |
| Big game launches or ranked seasons (CS2, Valorant) | Audio, overlay and crosshair tools get searched |
| Hardware launches (GPUs, headsets) and Windows feature updates | Gaming- and desktop-tool interest spikes |
| Regional shopping days (US Thanksgiving week, Singles' Day 11.11 in Asia, EU summer sales) | Only if your audience is there; check analytics by country |
| Product anniversary | Honest reason for a sale |
| New Year | "Set up your PC" tone |

Don't run more than 4–6 sales a year on your own site; regular buyers learn the pattern.

## Sales outside Steam: stores, Roblox, Discord and SaaS

| Channel | Sale mechanics | Rules to watch |
|---|---|---|
| Apple App Store | Promotional offers and offer codes for subscriptions; introductory offers for new subscribers; temporary price changes for one-time purchases via a scheduled price | Introductory offers are per subscription group and one per customer; check App Store Connect for limits |
| Google Play | Offers on subscription base plans (free trial, intro price), promo codes; one-time product sale prices | Offer eligibility rules (new vs returning) |
| Microsoft Store | Sale pricing scheduled in Partner Center for Store-commerce products | Only for Store-commerce; own-commerce sales are your MoR's |
| Roblox | Limited-time developer products, event passes, temporary price changes on passes/products; holiday events with exclusive cosmetics | Paid random items need odds and age rules; never take away items bought in an event; time-limited offers must really end ([[Monetisation Policy, Safety and Age Rules]]) |
| Discord bot | Website checkout codes for first period or annual plan; Premium Apps discount support **unverified** | Discord's price-parity rule: website prices for the same perks must not undercut Premium Apps, so a website-only discount may breach it ([[Discord Bot Monetisation and Growth]]); announce in support server; don't DM users |
| SaaS / own site | Annual-plan discount ("2 months free"), first-month discount, Black Friday code | UK/EU genuine reference price rules; subscription renewal price must be shown next to the discount price |

### Code: did the sale make money?

Not run — check before use. Python 3.11+, standard library. Input is a daily CSV (`date,net_revenue,orders`) from your MoR or Steam export, already net of tax and fees. Compares the sale window with a baseline of the same length before it, and measures the post-sale dip.

```python
#!/usr/bin/env python3
"""sale_impact.py - usage: python sale_impact.py daily.csv 2026-12-17 2027-01-04"""
import csv, sys
from datetime import date, timedelta
from decimal import Decimal

path, s, e = sys.argv[1], date.fromisoformat(sys.argv[2]), date.fromisoformat(sys.argv[3])
days = (e - s).days + 1
rows = {date.fromisoformat(r["date"]): (Decimal(r["net_revenue"]), int(r["orders"]))
        for r in csv.DictReader(open(path, newline="", encoding="utf-8"))}

def window(start: date, n: int):
    rev = sum((rows.get(start + timedelta(i), (Decimal(0), 0))[0] for i in range(n)), Decimal(0))
    orders = sum(rows.get(start + timedelta(i), (Decimal(0), 0))[1] for i in range(n))
    return rev, orders

base_rev, base_orders = window(s - timedelta(days=days), days)      # same length, just before
sale_rev, sale_orders = window(s, days)
post_rev, post_orders = window(e + timedelta(days=1), days)          # same length, just after

uplift = sale_rev - base_rev
dip = base_rev - post_rev                                             # positive = buyers pulled forward
print(f"Baseline {base_rev:.2f} ({base_orders} orders)")
print(f"Sale     {sale_rev:.2f} ({sale_orders} orders)  uplift {uplift:+.2f}")
print(f"After    {post_rev:.2f} ({post_orders} orders)  dip {dip:+.2f}")
print(f"Net effect of the sale: {uplift - max(dip, Decimal(0)):+.2f}")
```

Seasonality distorts the baseline (December is busier anyway), so also compare with the same window last year if you have it.

## Measuring a sale

| Metric | How |
|---|---|
| Incremental net revenue | Sale-period net revenue − (baseline daily net × sale days) |
| Post-sale dip | Net revenue in the 14 days after vs baseline |
| New vs returning buyers | From MoR customer data |
| Refund rate during sale | Higher refunds suggest impulse buys |
| Steam wishlist conversion | Steamworks wishlist report |
| Price anchoring damage | Full-price conversion in the month after |

Net = after MoR/store fees and tax. A sale "won" only if incremental revenue minus the post-sale dip is positive. See [[Analytics and Metrics for a Paid Desktop App]] for the funnel.

## Decision guide

| Situation | Do this |
|---|---|
| Gaming utility on Steam, released 30+ days | Join Winter/Summer Sales at 30–50%; run a Complete the Set bundle if you have 2+ tools |
| Want a Black Friday discount on Steam | Make sure no discount ended within 30 days before the BF start |
| Humble/Fanatical approach you | For a game past its first year: consider. For a fresh utility: usually no |
| AppSumo/StackSocial offer | Only for a local-only tool you're happy to support forever at that price; cap tier and devices |
| Sync, subscription or security app | Discounts on the app or the first year are fine; no lifetime sync deals |
| Need reviews for a brand-new tool | Giveaway of the Day-style promo of the old version, with an upgrade offer |
| Only one product | Seasonal discounts + Black Friday; no bundles yet |

## Checklist

- [ ] Steam cooldowns checked against the next event date
- [ ] MoR discount codes with start/end times
- [ ] "Was" price genuine (UK/US) and = lowest 30-day price (EU)
- [ ] No fake or resetting countdown timers
- [ ] Banner, in-app notice and 3 emails scheduled
- [ ] Affiliates told dates and codes
- [ ] Offer for existing users
- [ ] Sale ended on time; banners removed
- [ ] Results logged (incremental revenue, dip, refunds)

## Worked example

Sale maths for the example projects. Fees as of 2026-11-28 (Paddle's % applies to the checkout total; confirm in your payout report). £1 = $1.27 is an assumption. Sales volumes are **illustrations**. Not tax advice.

**1. Audio-switcher tray tool in the Steam Winter Sale (2026-12-17 → 2027-01-04, 19 days) at 40% off**

| | Normal | Sale |
|---|---|---|
| Steam price (US buyer, no sales tax) | $6.99 | $4.19 |
| Your 70% | $4.89 ≈ £3.85 | $2.94 ≈ £2.31 |
| Sales per day (illustration) | 3 | 12 |
| Net per day | $14.67 | $35.28 |

- Incremental during the sale: ($35.28 − $14.67) × 19 days = **$391.59 ≈ £308**.
- Post-sale dip: 2 sales a day instead of 3 for 14 days = −$4.89 × 14 = **−$68.46 ≈ −£54**.
- Result: **≈ £254** ahead, plus wishlists converted and more reviews. The sale "won".
- Cooldown check: the app must have been released by 2026-11-17 (30 days before the start), and no base-price rise in the 30 days before.

**2. The same tool on your own site at 30% off for Black Friday**

| | Normal | 30% off |
|---|---|---|
| Sticker (inc. VAT) | £5.99 | £4.19 |
| UK VAT (÷ 6) | £1.00 | £0.70 |
| Paddle 5% + ≈ £0.39 | £0.69 | £0.60 |
| **You receive** | **≈ £4.30** | **≈ £2.89** |
| Fixed fee as % of sticker | 6.5% | 9.3% |

The same 30% off for other buyers: a **US** buyer at $6.99 → $4.89 pays out $6.14 → **≈ $4.15**; a **German** buyer at €6.99 → €4.89 pays out €5.06 → **≈ €3.40**. The ratio is the same everywhere: you need about 4.30 ÷ 2.89 ≈ **1.5× the normal orders** just to stand still. At this price the fixed fee bites, so a direct discount on a sub-£6 / $7 / €7 product is a weak lever. Better options: discount on Steam, where there's no fixed fee, or offer existing users something else (for example 30% off your subscription app).

**3. Notes app with sync for Black Friday (30% off, UK buyer, Paddle)**

| Offer | Sticker | VAT | Paddle | You receive | Then |
|---|---|---|---|---|---|
| First year £24.99 → £17.49 | £17.49 | £2.92 | £0.87 + £0.39 | ≈ £13.31 | Renews at £24.99 → ≈ £19.18 a year |
| Lifetime £59 → £41.30 | £41.30 | £6.88 | £2.07 + £0.39 | ≈ £31.96 | Nothing more |

- The discounted first year is the better long-run offer: at a 60% renewal rate the buyer's expected total is £13.31 + £19.18 × 1.5 ≈ **£42**, versus £31.96 for a discounted lifetime licence.
- A US buyer at $29.99 → $20.99 for the first year pays out ≈ **$19.44** (no VAT; Paddle $1.05 + $0.50), then ≈ $27.99 a year on renewal.
- Say the renewal price clearly at checkout: "£17.49 / $20.99 / €19.59 for the first year, then £24.99 / $29.99 / €27.99 a year until you cancel". US state automatic-renewal laws (e.g. California) already require that disclosure; from January 2027 (reported date; exact day **unverified**) the UK subscription regime is expected to require reminders before a discounted period ends; EU countries have their own cancellation rules. See [[Subscriptions vs One-Time vs Lifetime Deals]]. Not legal advice.
- Never offer a lifetime deal that includes sync; that's the running cost the "Lifetime deals" section warns about.

**4. The EU reference-price trap.** If the tray tool was €4.89 on your site for Black Friday (2026-11-27 → 11-30) and you run a New Year sale on 2026-12-28, the lowest price in the prior 30 days is €4.89. For EU buyers you'd have to show "was €4.89", not "was €6.99". UK and US rules don't use a fixed 30-day test, but the same habit keeps you safe there too. Easiest fix: leave at least 30 days at full price between own-site sales.

**5. Second worked example: a Roblox simulator's winter event**

A simulator runs a 14-day winter event (2026-12-19 → 2027-01-02, all times UTC) with an event pass (499 R$), a limited cosmetic developer product (149 R$) and a 2× coins weekend.

| Item | Design | Reason |
|---|---|---|
| Event pass | Unlocks the event track rewards for the rest of the event; owners keep the cosmetics afterwards | Paid items are never taken away |
| Limited cosmetic | Sold only during the event; clearly says "available until 2027-01-02 23:59 UTC" in the shop | Real deadline, shown in UTC and local time |
| 2× coins weekend | Free for everyone; packs give 2× too | Raises engagement; makes packs feel generous |
| Odds | No random paid items in the event | Avoids loot-box rules and age gating complexity |

Illustrative results: baseline 150,000 earned R$/month (~5,000/day). Event fortnight: 7,500 earned R$/day (+50%), then a 10% dip for a week after. Net extra ≈ 14 × 2,500 − 7 × 500 = **31,500 earned R$** ≈ **$120** at the standard DevEx rate ($0.0038). The bigger win is retention: track D7 for players who joined during the event against the previous fortnight.

Tax is the same shape as any month: DevEx payouts are business income (UK trading income, US Schedule C, EU national rules), recorded when received.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Planning a Steam discount without checking the 30-day cooldown | Check launch date, last discount and price changes first |
| "Was" price that was never really charged, or ignores the EU 30-day lowest price | Use a genuine prior price; in the EU, the lowest price of the last 30 days |
| Fake countdown timers | Real end dates only |
| Putting a sync/AI app in a lifetime-deal bundle | Never sell lifetime access to running costs |
| Judging a sale on gross revenue | Net revenue vs baseline, minus the post-sale dip |
| Roblox event items that disappear after the event | Bought items stay owned forever |
| Discount on a subscription without showing the renewal price | Show both the discounted first period and the renewal price |

## What great looks like

A sale plan is ready when:
- [ ] Dates are checked against the platform calendar and cooldown rules (Steam, store, own site).
- [ ] The reference price is genuine and meets the UK, EU (30-day lowest) and US rules.
- [ ] Discount depth is justified by maths (net per sale vs expected extra buyers).
- [ ] Emails and in-app notices are scheduled, with a real end date and no fake urgency.
- [ ] Bundles and lifetime deals exclude running-cost features.
- [ ] A post-sale review compares baseline, sale and dip using net figures.

## Pitfalls

- **Missing the Steam BF window** because of a discount 3 weeks earlier. Plan cooldowns backwards from event dates.
- **Raising the price before a sale** to show a bigger discount. Illegal in the UK and EU, deceptive under US FTC guidance, and Steam blocks discounts for 30 days after a price rise anyway.
- **Permanent "sale"** with a countdown that resets. Misleading and trains buyers to ignore you.
- **Lifetime deals for products with running costs.** Every LTD user costs money every year.
- **Key bundles for a fresh utility.** Pennies per key, grey-market resale and support requests from buyers who paid 10p.
- **Different deals on Steam and your site.** Upsets buyers and can breach Steam key rules.
- **Not measuring the post-sale dip.** A sale that just moves next month's buyers earlier isn't growth.

## FAQ

**Can a gaming tray tool join the Steam Winter Sale 2026?**
Yes, if it was released at least 30 days before 2026-12-17 and you submit the discount on the Discount Management page in time. Seasonal sales are exempt from the normal 30-day discount cooldown, but not from the cooldown after a base-price increase.

**What discount should a £5.99 / $6.99 utility use in a Steam sale?**
30–50% is the common range for cheap tools. Remember the bundle and price floors: each package in a Complete the Set bundle must stay above about $0.49 in every country, so very deep discounts on a cheap app can make the bundle disappear in low-price regions.

**Does a discount on my own site have to match Steam?**
Keep them roughly equal. Steam expects you not to give other stores' buyers a better deal than Steam buyers outside short promotions, and buyers notice gaps ([[Pricing Models for Desktop Utilities]]).

**Is a "was £5.99 / $6.99 / €6.99" banner legal?**
UK and US: yes if that was the genuine price for a meaningful recent period (US states such as California add their own tests). EU: the reference price must be the lowest price in the 30 days before the reduction. Not legal advice; see [[Dark Patterns and the Law - Regulation Tracker]].

**Should I put a security or sync app in a Humble or StackSocial bundle?**
No. Bundle buyers pay pennies, keys get resold, a sync app carries running costs per user, and a security product needs buyers who trust where they bought it. A first-year discount on your own site is safer.

**Are lifetime-deal sites ever worth it for the example projects?**
Not for a £5.99 tray tool (too cheap to earn much per code) or for a sync app (running costs never stop). They suit B2B tools and CLI tools with no server cost.

**Can I bundle my tray tool with another developer's tool on Steam?**
Yes, with a Collaborative Bundle: both developers need pricing permission on their own items, and the bundle shows on both store pages. A 15–20% bundle discount with a non-competing tool (mouse settings, a crosshair overlay) is a cheap way to reach a new audience.

**How do I know a sale actually helped?**
Compare sale-period net revenue with the baseline daily net, then subtract the dip in the 14 days after. See the worked example and [[Analytics and Metrics for a Paid Desktop App]].
**Can I run a Black Friday sale on a Discord bot's premium?**
Carefully. Discord's price-parity rule means website prices for the same perks can't be lower than Premium Apps, so a website-only discount on the same tier may breach it; a discount that also applies in Premium Apps (if the Developer Portal supports one; **unverified**) or a website-only bonus perk is safer. Announce in your support server, never by DM. See [[Discord Bot Monetisation and Growth]].

**Do Roblox limited-time offers have special rules?**
They must genuinely end when stated, paid random items need odds and age rules, and bought items must never be removed. See [[Monetisation Policy, Safety and Age Rules]].

## Unverified / changes fast

- Steam Autumn Sale 2027 dates; Steam BF 2027 hub dates.
- Whether Steam bundle discounts interact with cooldowns.
- Humble Store and Fanatical developer shares; Humble bundle splits are negotiated per bundle.
- AppSumo actual revenue shares and refund window; StackSocial and BundleHunt terms.
- Giveaway of the Day and SharewareOnSale current terms.
- Steam key rules exact wording on pricing parity.
- CMA pricing guidance details under the DMCC Act regime.
- UK subscription regime reported for January 2027 (exact day and secondary legislation pending, **unverified**); affects discounted first-year offers on subscriptions.
- Sales volumes in the worked example are illustrations, not measured results.
- Discord Premium Apps discount/offer support.
- App Store and Google Play offer limits (from memory, not re-checked 2026-12-01).

## Real-world references

- [[Platform Policies and Guidelines Directory]] — Steam, Humble and marketplace terms.
- [[Official Documentation Directory]] — Steamworks marketing and bundle docs.
- [[Blogs, Newsletters and Communities]] — devs sharing seasonal-sale results.
- [[Talks, Courses and Channels Worth Your Time]] — Steam marketing talks and channels.
- Steam upcoming events and seasonal sale rules: https://partner.steamgames.com/doc/marketing/upcoming_events
- Steam bundles: https://partner.steamgames.com/doc/store/application/bundles
- Steam discounting rules: https://partner.steamgames.com/doc/marketing/discounts
- CMA pricing practices guidance: https://www.gov.uk/government/publications/pricing-practices-guidance

## Sources

- https://partner.steamgames.com/doc/marketing/upcoming_events — event dates to 2027-07, 30-day release rule, Black Friday cooldown not exempt (fetched 2026-11-28)
- https://partner.steamgames.com/doc/store/application/bundles — bundle types, 95% cap, price floors, collaborative bundles (fetched 2026-11-28)
- https://appsumo.com/partner-terms/ and https://appsumo.com/partner-terms/payment-policy — terms effective 2026-06-15, payouts on collected revenue (search results, 2026-11)
- https://appsumo.com/blog/appsumo-myths — AppSumo disputes the "70%+" claim; splits negotiated (2026-11)
- https://help.appsumo.com/article/101-partner-payments — payout timing example (2026-11)
- https://www.gamedeveloper.com/business/humble-bundle-sliders-are-here-to-stay-but-now-so-are-mandatory-cuts-for-humble — Humble minimum 15%, typically 15–30% (2026-11)
- https://www.gov.uk/government/publications/pricing-practices-guidance — CMA pricing guidance (from memory, not re-fetched)
- EU Directive 98/6/EC Article 6a as amended by Directive (EU) 2019/2161 — 30-day prior price rule (from memory)
- https://www.paddle.com/pricing — 5% + 50¢, bespoke under $10 (shared fact sheet, 2026-11-28)
- DMCC subscription regime timing — reported January 2027 (Latham & Watkins, Lewis Silkin, DWF, October 2026; via the shared fact sheet, 2026-11-28)

## Related

- [[Selling Apps MOC]]
- [[Pricing Models for Desktop Utilities]]
- [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Affiliate and Creator Partnerships]]
- [[Marketing a PC Utility]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Publishing Indie Games]]
- [[Dark Patterns and the Law - Regulation Tracker]]
- [[Steam Tools Build Guide]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[Discord Bot Monetisation and Growth]]
- [[Sleek Landing Page and Marketing Site References]]
