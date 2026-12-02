---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, pricing]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Pricing models, real price points, launch-discount rules (Steam 10–40% for 7–14 days, 30-day cooldowns), regional pricing, psychology that stays within UK, EU and US consumer law, and seven pricing experiments with a small significance calculator for a paid desktop utility."
use-when: ["setting the launch price of a desktop utility or tool", "planning a Steam launch discount", "running a pricing experiment at indie traffic levels", "choosing regional prices", "deciding device counts, student or business pricing"]
stack: [steam, paddle, polar, stripe]
level: intermediate
verified: 2026-11-28
---

# Pricing Models for Desktop Utilities

> [!summary] TL;DR
> - **Local-only utilities suit one-time or lifetime pricing**; a subscription needs a real recurring cost (sync, cloud, AI) to justify it ([[Subscriptions vs One-Time vs Lifetime Deals]]).
> - **Price bands seen:** gaming utilities about $4–7 / £4.49–£5.89 on Steam; productivity/pro tools **$19–40** one-time; the middle half of small Windows utilities sits around **$9–49 (median ~$25)** per one unverified analysis.
> - **Steam launch discount: 10–40% for 7–14 days**, set **before** release; then **30-day** cooldowns after launch, after any discount and after any base-price increase.
> - Fixed MoR fees (40–50¢) make **sub-$10** prices expensive to sell direct; Steam or a higher price fixes that.
> - At indie volume, test prices in **bold, sequential steps** (e.g. £5.99 → £8.99 or $6.99 → $9.99 for 2–4 weeks each) and judge on **revenue per visitor**, not conversion alone.
> - UK, EU and US law: a "was" price must be real (the EU adds a 30-day lowest-price rule); no fake countdowns.

## Use this note when

- You're setting or changing a price.
- You're planning launch and seasonal discounts.
- You want to run a pricing test without fooling yourself.

Read instead:
- Model choice in depth (subscriptions, lifetime deals) → [[Subscriptions vs One-Time vs Lifetime Deals]].
- What you actually keep per sale → [[Payment Providers Compared - Fees Table]].
- Paywall placement and copy → [[Free vs Pro Feature Splits]] and [[Paywalls and Upgrade Prompts in Desktop Apps]].

General monetisation theory is in [[Monetisation and Payments]]; this note is specific to desktop/PC apps. Feature splits and upgrade prompts are in [[Free vs Pro Feature Splits]]. How to measure the results is in [[Analytics and Metrics for a Paid Desktop App]]. Changing prices after launch is covered in [[Post-Launch Updates and Pricing Changes]].

## Models compared

| Model | How it works | Pros | Cons | Real example (sourced) |
|---|---|---|---|---|
| **One-time + paid major upgrades** | Pay for v2; v2.x updates are free; v3 is a paid upgrade (with a discount for owners) | Feels fair, earns repeat revenue per major version | You have to ship a meaningful major version | Rectangle Pro and Alfred tie purchases to a major version (HN commenter); JetBrains-style perpetual fallback |
| **One-time + 1 year of updates, optional renewal** | Keep the version you have forever; renew to keep getting updates | Predictable renewals without "rent" | Renewal rates are modest | **CleanShot X Basic**: $35 list (shown at $24.50 on sale), 1 year of updates, optional **$19/yr** renewal |
| **Lifetime licence** | Pay once, every update forever | Simplest message; strong with gamers | Revenue only comes from new customers | **Process Lasso Pro** $39.95 lifetime per PC (sale $23.97), all updates; **DisplayFusion Pro** $39.99 Steam lifetime / $34 direct |
| **Subscription** | Monthly/yearly | Recurring revenue that pays for cloud costs | Utility buyers dislike paying rent for local software | **Raycast Pro** launched at $8/mo billed annually (cloud sync + AI); **Bitwarden Premium** $19.80/yr; komorebi commercial licences monthly/annual |
| **Freemium / Pro tier** | Free core, paid extras | Free users spread the app and leave reviews | The split has to be chosen carefully | Process Lasso (free with nag), Bitwarden, Raycast |
| **Free for personal, paid for business** | A commercial-use licence | Hobbyists spread it; companies pay | Enforcement relies on honesty | **f.lux** corporate licence; **komorebi** commercial licence ($901 in its first month, 14 customers) |
| **Pay what you want** | A minimum price, and buyers can pay more | Goodwill; native to itch.io | Low average price | itch.io supports PWYW with a minimum, $0/donate, and paid tiers |
| **Very low fixed price on Steam** | $5–7, frequent sales | Impulse buy, huge volume | Needs mass appeal | Lossless Scaling (£5.89), Wallpaper Engine (£4.49) |

## Price-point reference (from sources seen)

| Product | Price | Model |
|---|---|---|
| Wallpaper Engine | £4.49 | One-time (Steam) |
| Lossless Scaling | £5.89 | One-time (Steam) |
| Alternative A2DP Driver (Windows) | $5.99 | One-time, machine-locked, small fee to move (HN) |
| Bitwarden Premium | $19.80/yr | Subscription |
| CleanShot X Basic | $35 list + $19/yr for updates | One-time + renewal |
| DisplayFusion Pro | $34 direct / $39.99 Steam | Lifetime |
| Process Lasso Pro | $39.95 per PC | Lifetime |
| Raycast Pro | $8/mo (annual), at launch | Subscription |

One analysis (Getly blog, not independently checked) put the middle half of small Windows utilities at **$9–$49, median $25**.

## Pricing psychology for utilities

- **Anchor with the list price** and show the discount. CleanShot and Process Lasso both show struck-through prices. In the UK, EU and US the "was" price must be a real price you actually charged; misleading reference prices and fake countdowns break consumer law (UK CMA guidance, the EU Omnibus 30-day rule, US FTC pricing guides and state laws).
- **Charge per major version** so you don't get just one sale per customer forever.
- **Lifetime pricing appeals to gamers and privacy-minded users.** Use a subscription only when there's an ongoing cost (sync, cloud, AI).
- **Under $10 is impulse territory**, but MoRs handle it awkwardly: Paddle wants bespoke pricing below $10, and a fixed 50¢ fee eats about 10% of a $5 sale. Worked £5/£15/£30 maths is in [[Where to Sell Desktop Software]].
- **Bundle a device count** (e.g. 3 PCs) rather than charging per PC for consumers. Use per-seat pricing for business.
- **Student and upgrade discounts** build goodwill (CleanShot gives students 30%).
- **A refund guarantee** (30 days at CleanShot and Process Lasso) reduces purchase anxiety more than a longer trial does.

## Launch discount strategy

| Channel | What's allowed | Suggested play |
|---|---|---|
| **Steam** | Launch discount **10–40% for 7–14 days**, set up **before** release. After launch, no other discount for **30 days** (and 30 days after any base-price increase). Normal discounts are 10–95% for 1–14 days, with a **30-day cooldown** between them. Seasonal sales are exempt from the cooldown, but you can't join one while still in a release or price-increase cooldown | 20–25% launch discount for 7 days. Then join the next seasonal sale more than 30 days after release |
| **Own site (MoR)** | Your rules. Paddle, Polar and Stripe all support discount codes | **Waitlist early-bird** (e.g. 30% for 72 h, code emailed to subscribers only), then a **public launch price** for 7 days, then the full price. Say in advance when it ends, and keep to it |
| **Microsoft Store** | Store commerce has sale pricing; with your own commerce it's your checkout | Keep the Store listing free/Freemium; discounts happen in your checkout |

Rules of thumb:
- Keep your **launch price = full price minus the discount**. Don't raise the list price just to show a bigger discount.
- Keep Steam and your own site **roughly in line**. Steam's key rules say Steam buyers mustn't get a worse deal than key buyers.
- **Founder pricing:** "first 500 buyers get lifetime updates" is honest scarcity. Make the counter real.
- After launch, use discounts **for events** (a major version, a Steam seasonal sale, Black Friday), not all the time.

## Pricing experiments (small-volume friendly)

At indie volumes, classic split tests are noisy. Run **big, sequential tests**, judge them on **revenue per visitor** (not conversion rate alone), and write the hypothesis down first. How to track funnels is in [[Analytics and Metrics for a Paid Desktop App]].

| # | Experiment | Variants | Measure | Notes |
|---|---|---|---|---|
| 1 | **Price level** | £5.99 vs £8.99 (2–4 weeks each, same traffic sources) | Revenue / visitor, refund rate | Make bold jumps. A 50p change won't show up at your volume |
| 2 | **Lifetime vs yearly** | Lifetime only, vs yearly + lifetime (lifetime at about 2.5–3× yearly) | Mix of plans, revenue / visitor | The yearly option often acts as an anchor that sells lifetime |
| 3 | **Device count** | 1 PC vs 3 PCs at the same price | Conversion, support tickets | More devices means fewer "moved PC" tickets |
| 4 | **Trial vs freemium** | 14-day full trial, vs a permanent free tier | Paid conversion at day 30, installs | Freemium grows reach; a trial converts faster |
| 5 | **Upgrade prompt placement** | Prompt when a free user hits a Pro limit, vs a weekly banner | Upgrades per 100 active users, uninstalls | Copy examples in [[Free vs Pro Feature Splits]] |
| 6 | **Paid upgrade price** (v2 → v3) | 50% vs 30% off for existing owners | Upgrade uptake in the first 30 days | Email owners first |
| 7 | **Willingness-to-pay survey** (pre-launch) | Van Westendorp-style questions to the waitlist: too cheap / cheap / expensive / too expensive | Acceptable price range | Cheap and quick. What people say is not what they pay, so treat it as a starting range |

Guardrails:
- Don't show **two prices at the same time** to people who might compare them (Reddit, Discord). Sequential tests avoid the backlash.
- Changing price for new buyers is fine. **Honour what existing owners bought.**
- Log each test in a table: date range, variant, visitors, purchases, revenue, refunds.

## Regional pricing and currency

| Channel | How regional pricing works | Advice |
|---|---|---|
| Steam | Valve suggests regional prices from your USD base; you can accept or edit per currency | Accept the suggestions at first; very cheap regions sell more copies |
| Paddle / Polar / Stripe MP | Localised currency at checkout; most MoRs let you set per-currency prices (**check each**) | Set clean local prices (£5.99, €6.99, $6.99) rather than auto-converted £5.37 |
| Microsoft Store | Price tiers per market in Partner Center (Store commerce) | Match your site |
| Roblox | Managed Pricing / regional pricing (see [[Monetisation]]) | Don't hard-code prices in UI |

Rules:
- Keep prices **roughly in line across channels** so nobody feels cheated; Steam's key rules forbid giving key buyers a better deal than Steam buyers.
- Purchasing-power discounts (PPP) on your own site invite VPN abuse; if you do it, tie it to card country, not IP.
- Show tax-inclusive prices in the UK/EU and tax-exclusive prices ("plus applicable tax") in the US and Canada ([[VAT and Sales Tax for Software Sellers]]).
- PPP tiers, per-currency price scripts and translated store pages: [[Localising the Store Page and Pricing]].

## Business, student and bundle pricing

| Offer | Typical shape | Notes |
|---|---|---|
| Business / commercial licence | 2–4× personal price per seat, or a yearly per-seat fee | f.lux and komorebi split personal vs commercial; Process Lasso asks commercial users to buy within 30 days |
| Volume / team | 5+ seats at 10–30% off | Invoice option via MoR |
| Student / education | 30% off with proof (CleanShot does this) | Issue an MoR discount code after a manual check, or use a verification service |
| Bundle with your other apps | 20–40% off the sum | Works once you have 2–3 apps with the same buyers (audio switcher + FPS overlay) |
| Upgrade from a free OSS app | Pro as a paid add-on | Rectangle → Rectangle Pro pattern |
| Family plan (sync, notes or security apps) | 5–6 users at ~2× single price | Bitwarden-style |

Volume ladders, site licences, quotes and invoices: [[Selling to Businesses]]. Seasonal sales and bundles: [[Bundles and Sales Events]].

## Price points beyond desktop utilities

Observed ranges for orientation (not researched benchmarks; check competitors on the day you price):

| Product type | Common shapes | Anchor that works | Read |
|---|---|---|---|
| Web/SaaS for individuals | $5–$15/month; annual ≈ 10× monthly ("2 months free") | Middle tier highlighted as "most popular" | [[Subscriptions vs One-Time vs Lifetime Deals]] |
| SaaS for teams | $5–$20 per seat per month; business tier with SSO | Per-seat calculator; annual default | [[Selling to Businesses]] |
| Discord bot premium | $2.99–$9.99/month per server; per-user perks $1.99–$4.99 | "Premium for this server" vs "for you everywhere" | [[Discord Bot Monetisation and Growth]] |
| Roblox passes/products | Passes 25–1,500 R$; products 5–500 R$ | Starter pack at 50–100 R$; one premium pass around 400–800 R$ | [[Selling Games and Roblox Items vs Selling Apps]] |
| Mobile apps | $2.99–$9.99/month; $19.99–$59.99/year; lifetime 2.5–4× yearly | Annual plan with a free trial shown first | [[In-app Purchases and Subscriptions]] |
| Browser extension | $3–$8/month or $20–$60/year | Free tier with a visible usage limit | [[Free vs Pro Feature Splits]] |
| Indie game (Steam) | $5–$25 base | Genre comparables on the same tags | [[Marketing an Indie Game]] |

## Pricing page anatomy

A pricing page is a product screen. Copy the structure of well-made ones ([[Sleek Landing Page and Marketing Site References]], [[Sleek SaaS and Web App UI References]]) rather than designing from scratch.

| Element | Rule | Why |
|---|---|---|
| Plan columns | 2–3 plans (Free, Pro, optionally Business); one highlighted | More than 3 choices slows decisions |
| Price line | Large price, period ("/month", "once"), tax wording per region ("incl. VAT" UK/EU; "+ tax" US/CA) | Required for UK/EU consumer total-price rules; avoids checkout surprise |
| Billing toggle | Monthly/annual toggle with the real saving ("save 17%") | Honest anchor for annual plans |
| Feature list | Outcome-first bullets; same order in every column; ✓/— marks with text labels for screen readers | Comparable at a glance; accessible |
| Renewal and refund line | "Renews yearly at £24.99 until you cancel. 30-day refund." | UK DMCC, EU and US auto-renewal rules expect it near the button |
| What stays free | One line under the free plan | Reduces "bait" feeling |
| FAQ | Licences/devices, refunds, student/business discounts, data export | Answers objections before checkout |
| Trust | Payment provider names, "sold by [MoR] as merchant of record" | Explains the card statement descriptor; reduces disputes |

### Code: accessible pricing table (HTML + CSS)

Not run — check before use. Plain HTML/CSS, no framework. Prices are placeholders; render the correct currency and tax wording per visitor server-side or from your MoR's price-preview API.

```html
<section class="pricing" aria-labelledby="pricing-title">
  <h2 id="pricing-title">Simple pricing</h2>
  <div class="plans" role="list">
    <article class="plan" role="listitem" aria-labelledby="free-name">
      <h3 id="free-name">Free</h3>
      <p class="price"><span class="amount">£0</span></p>
      <ul>
        <li>Region, window and full-screen capture</li>
        <li>1 hotkey, 2 auto-rules</li>
        <li>Export your settings any time</li>
      </ul>
      <a class="btn" href="/download">Download</a>
    </article>

    <article class="plan featured" role="listitem" aria-labelledby="pro-name">
      <p class="badge">Most popular</p>
      <h3 id="pro-name">Pro</h3>
      <p class="price"><span class="amount">£5.99</span> <span class="period">once, incl. VAT</span></p>
      <ul>
        <li>Unlimited auto-rules and hotkeys</li>
        <li>All monitors, scheduled captures</li>
        <li>3 PCs, free v1 updates</li>
      </ul>
      <a class="btn primary" href="/buy?plan=pro">Buy Pro</a>
      <p class="small">30-day refund. Sold by our merchant of record, who handles VAT and sales tax.</p>
    </article>
  </div>
</section>

<style>
  .pricing { --bg: #ffffff; --fg: #111827; --muted: #4b5563; --accent: #2563eb; --border: #e5e7eb; color: var(--fg); }
  @media (prefers-color-scheme: dark) { .pricing { --bg: #0b0f17; --fg: #f3f4f6; --muted: #9ca3af; --border: #1f2937; } }
  .plans { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)); }
  .plan { background: var(--bg); border: 1px solid var(--border); border-radius: 12px; padding: 1.5rem; }
  .plan.featured { border: 2px solid var(--accent); }
  .badge { color: var(--accent); font-weight: 600; margin: 0 0 .25rem; }
  .price .amount { font-size: 2.25rem; font-weight: 700; }
  .price .period, .small { color: var(--muted); }
  .btn { display: inline-block; padding: .75rem 1rem; border-radius: 8px; border: 1px solid var(--border); text-decoration: none; color: inherit; min-height: 44px; }
  .btn.primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  .btn:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
</style>
```

## How to run a pricing test with a merchant of record

1. Create **separate price IDs** (Paddle price, Stripe price, Polar product) for each variant, so orders are tagged automatically.
2. Run variants **sequentially** (A for 2–4 weeks, then B), same traffic sources, no big launches in between.
3. Log per period: unique visitors, checkouts started, orders, gross, net after fees, refunds.
4. Compare **revenue per visitor** and **refund rate**.
5. Decide in advance what result makes you switch; don't keep testing until you like the answer.

Rough sample-size sense: if 2% of visitors buy, spotting a 30% relative change in conversion with reasonable confidence needs on the order of **several thousand visitors per variant**. Most indie sites don't get that in two weeks, which is why bold jumps (+50%) judged by revenue per visitor work better than fine-tuning.

## Code: compare two pricing periods

Not run — check before use. Python 3, standard library. It runs a two-proportion z-test on conversion and prints revenue per visitor; treat the p-value as a rough signal at indie volumes.

```python
# price_test.py
from math import erf, sqrt

def compare(name_a, visitors_a, orders_a, net_a, name_b, visitors_b, orders_b, net_b):
    pa, pb = orders_a / visitors_a, orders_b / visitors_b
    pooled = (orders_a + orders_b) / (visitors_a + visitors_b)
    se = sqrt(pooled * (1 - pooled) * (1 / visitors_a + 1 / visitors_b))
    z = (pb - pa) / se if se else 0.0
    p_two_sided = 2 * (1 - 0.5 * (1 + erf(abs(z) / sqrt(2))))
    print(f"{name_a}: conv {pa:.2%}, revenue/visitor £{net_a / visitors_a:.3f}")
    print(f"{name_b}: conv {pb:.2%}, revenue/visitor £{net_b / visitors_b:.3f}")
    print(f"conversion difference z={z:.2f}, p~{p_two_sided:.3f} (small samples: treat as a hint)")

# Example: £5.99 for 3 weeks vs £8.99 for 3 weeks (net = after VAT and MoR fees)
compare("£5.99", 2400, 60, 60 * 4.10, "£8.99", 2300, 46, 46 * 6.55)
```

In the example the higher price converts worse (2.5% → 2.0%) but earns more per visitor (£0.103 → £0.131): a typical result for utilities.

## Recommendations

- **Gaming tray tool (FPS overlay, audio switcher):** $4.99–7.99 one-time on Steam and your own site. A free version on GitHub/Store with the core feature; Pro adds profiles and automation. Launch at 20% off for 7 days.
- **Notes or sync app:** free local core (unlimited notes, unlimited devices if local). Pro at about $20–40 a year for sync, or lifetime for the local Pro features. Never hold the user's data hostage.
- **Discord bot:** free core; premium per server at about $3–10 a month, priced against your hosting cost per server.
- **Browser extension:** free core; Pro at $2–5 a month or $20–40 a year, or a one-time unlock if there's no server.
- **Productivity tool:** $19–39 one-time with 1 year of updates and an optional renewal, or a lifetime option.

## Decision guide

| If… | Then |
|---|---|
| Gaming utility, mass appeal, Steam | $4.99–7.99 lifetime; 20–25% launch discount for 7 days |
| Productivity or pro tool | $19–39 one-time with 1 year of updates, optional renewal |
| Ongoing server/AI cost | Subscription for that part only |
| Businesses use it | Add a commercial licence tier |
| Price under $10 direct | Expect fixed fees to take 10–20%; consider Steam or a higher price with more value |
| Conversion low but refunds also low | Try a higher price, not a lower one |
| Refunds high | Expectations problem: fix the free tier, trial or landing page before touching price |

## Worked example

What each price point actually leaves you with, using the example products (a clipboard-history tray tool and a notes app with sync). The detailed maths uses a UK buyer; US and EU equivalents are in the channel table and notes. Fees as of 2026-11-28; Paddle's % applies to the checkout total (confirm in your payout report). Currency assumption: **£1 = $1.27** (so 50¢ ≈ £0.39). Not tax advice.

**Clipboard-history tray tool, £5.99 one-time (inc. 20% UK VAT), UK buyer, sold through Paddle**

| Line | Amount |
|---|---|
| Sticker price | £5.99 |
| UK VAT (5.99 ÷ 6) | £1.00 |
| Net of VAT | £4.99 |
| Paddle 5% of £5.99 | £0.30 |
| Paddle fixed 50¢ | ≈ £0.39 |
| **You receive** | **≈ £4.30 (71.8% of sticker)** |
| Put aside for tax (example: 26% for a UK basic-rate sole trader in England; use your own region's rate — roughly 25–30% for a US sole proprietor) | ≈ £1.12 |
| Left after tax, before your own costs | ≈ £3.18 |

Flag: the Paddle pricing page says to **contact them for bespoke pricing on products under $10**. £5.99 is about $7.61, so expect Paddle to quote a different fee or decline the standard plan. Get that answer in writing before launch.

**Same app, other channels (one sale each)**

| Channel | Buyer pays | You receive | Share of sticker |
|---|---|---|---|
| Own site, Paddle (UK buyer) | £5.99 | ≈ £4.30 | 71.8% |
| Own site, Paddle (German buyer, 19% VAT) | €6.99 | ≈ €5.06 ≈ £4.32 | 72.4% |
| Own site, Paddle (US buyer, sales tax added on top where due) | $6.99 | ≈ $6.14 ≈ £4.83 | 87.8% |
| Steam, US buyer (no sales tax in that state) | $6.99 | $4.89 ≈ £3.85 | 70% |
| Polar Starter, US buyer | $6.99 | $6.14 ≈ £4.83 (non-US card +1.5%) | 87.8% |
| Microsoft Store listing, Pro unlocked through your own MoR | same as own site | same as own site (0% to Microsoft) | 71.8% |

**The bold price test from experiment 1.** Move the tray tool from £5.99 to £8.99 (or $6.99 to $9.99 for US buyers):

- £8.99: VAT £1.50, net £7.49; Paddle 5% £0.45 + £0.39 = £0.84 → **≈ £6.65** per sale.
- Breakeven: £5.99 earns £4.30 per sale, £8.99 earns £6.65. The higher price wins on revenue as long as it keeps more than 4.30 ÷ 6.65 = **65% of the old order count**. If 60 orders a month at £5.99 drops to 40 at £8.99, revenue goes from £258 to £266: a small win, plus fewer support tickets per pound earned.
- The code block above uses £4.10 and £6.55 as net figures; those are slightly more conservative than the fact-sheet maths here and give the same conclusion.

**Notes app with sync, subscription vs lifetime (UK buyer, Paddle; a US buyer at $29.99 yields ≈ $27.99 a renewal)**

| Plan | Sticker | VAT | Net | Paddle fee | You receive |
|---|---|---|---|---|---|
| Pro yearly | £24.99 | £4.17 | £20.82 | £1.25 + £0.39 = £1.64 | ≈ £19.18 per renewal |
| Lifetime | £59.00 | £9.83 | £49.17 | £2.95 + £0.39 = £3.34 | ≈ £45.83 once |

Lifetime is **2.36×** the yearly sticker. In payout terms, a lifetime buyer equals 45.83 ÷ 19.18 ≈ **2.4 years** of renewals. With a steady renewal rate r, the average yearly buyer pays for 1 ÷ (1 − r) years. That equals 2.4 years at r ≈ **58%**. If your renewal rate is below about 58%, a lifetime sale earns more than the average subscriber; above that, the subscription wins (ignoring the cash-up-front benefit of lifetime and the cost of support over the years). Track it before you change the lifetime price ([[Subscriptions vs One-Time vs Lifetime Deals]], [[Analytics and Metrics for a Paid Desktop App]]).

**Business tier:** £3 per user per month ex VAT. A 10-seat team on annual billing = £360 a year ex VAT. For a UK VAT-registered business buyer the MoR adds VAT and the buyer reclaims it; your payout after Paddle's 5% + 50¢ on the £432 VAT-inclusive total (if UK) is about £360 − £21.99 ≈ **£338**. Paddle may charge the % on the ex-VAT amount for B2B reverse-charge sales outside the UK — check the payout report. Volume ladders and invoices: [[Selling to Businesses]].

**When the tax office needs to hear from you** (not tax advice): 300 tray-tool sales × £4.30 = £1,290 received in 2026/27. **UK:** that is over the £1,000 trading allowance (an accountant may treat the gross before fees as the figure), so register for Self Assessment by 5 October 2027; from 2027-04-06 the allowance rises to £3,000 ([[UK Tax and Business Basics for Selling Software]]). **US:** anything over $400 of net self-employment earnings means Schedule C/SE on your return. **EU:** most countries expect the business to be registered before the first sale.

**Second worked example: pricing a Discord bot's premium tier**

A levelling-and-economy bot in 2,500 servers. Hosting costs about $0.02 per active server per month at the free tier's limits; premium servers use about 5× more.

| Step | Decision | Reason |
|---|---|---|
| Unit | Per server (guild subscription), plus a small per-user cosmetic pack | Server owners buy features for the community; members buy cosmetics |
| Competitor scan | Similar bots charge roughly $3–$10/month per server (**unverified** range; check the bots' own premium pages) | Anchor |
| Cost floor | Premium server ~$0.10/month in hosting; support time is the real cost | Any price above ~$1 covers servers |
| First price | **$4.99/month** per server via Premium Apps; **$59.99/year** on the website through an MoR (annual isn't available in Premium Apps per Discord's article) | Discord's price-parity rule requires off-Discord prices for the same perks to be the same or higher, so no "2 months free" discount on the website annual plan; add a website-only perk instead (e.g. priority support) |
| Test | Sequential: $4.99 for 4 weeks, then $6.99 for 4 weeks for new subscribers only; same announcement cadence | Bold step; existing subscribers keep their price |
| Measure | Revenue per active server (not per installed server), premium churn, refunds | Comparable across periods |

Illustrative result: 1,200 active servers. Period A: 36 subscribe at $4.99 → $179.64 MRR → $0.150 per active server. Period B: 30 subscribe at $6.99 → $209.70 → $0.175 per active server. B wins by about 17% if churn is equal; check churn after 60 days before deciding.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Picking a price from "what feels fair" | Start from competitors, cost floor and value; then test |
| A/B testing two prices at the same time to small audiences | Sequential, bold tests; avoid showing two prices to people who compare |
| Judging by conversion rate | Revenue per visitor (or per active server/user) and refunds |
| Showing ex-VAT prices to UK/EU consumers | Tax-inclusive for UK/EU consumers, "+ tax" for US/CA |
| Inflated "was" prices or fake timers | Genuine prior prices; EU 30-day lowest-price rule |
| Sub-$10 prices on an MoR without checking the fixed fee | Model the fixed fee; consider Steam or a higher price |
| Copying a VC-backed competitor's free tier | Price for your own costs and support capacity |
| Pricing pages without renewal/refund wording | Put renewal terms and refund policy next to the button |

## What great looks like

A price recommendation is good enough when:
- [ ] It names the model, the price per channel and currency, and the tax wording per region.
- [ ] It shows net per sale after tax and fees for UK, US and EU buyers.
- [ ] It lists 3+ comparable products with prices and dates.
- [ ] It defines one test (variants, duration, metric) and the decision rule.
- [ ] The pricing page has renewal/refund wording, honest anchors and accessible markup.
- [ ] Existing buyers' terms are protected in any change.

## Pitfalls

| Mistake | Fix |
|---|---|
| Inflating the list price to show a bigger discount | Launch price = full price minus the discount; reference prices must be genuine |
| Tiny price tests (£5.99 vs £6.49) | Bold jumps; judge on revenue per visitor |
| Running a Steam discount right after a price rise | 30-day cooldown after increases; plan around seasonal sales |
| Showing two prices to the same community at once | Sequential tests |
| Cheaper on your site than on Steam via keys | Breaks Steam key rules |
| Per-PC pricing for consumers | Bundle 3 devices |
| Never raising the price | Announce a rise in advance; existing owners keep theirs ([[Post-Launch Updates and Pricing Changes]]) |

## Checklist

- [ ] Model chosen and written in the EULA
- [ ] Price set per currency (clean endings), tax-inclusive for UK/EU
- [ ] Steam launch discount configured before release
- [ ] Waitlist early-bird code created with a real end date
- [ ] Separate price IDs for any test variants
- [ ] Revenue-per-visitor log started on day one

## Key takeaways

- Local-only utilities suit one-time or lifetime pricing. A subscription needs a recurring cost to justify it.
- Use major-version upgrades or update renewals for repeat revenue.
- Low prices favour Steam; higher prices favour your own site + MoR.
- Steam launch discounts are capped at 40% and followed by a 30-day cooldown, so plan them.
- Test prices in bold sequential steps and judge on revenue per visitor.

## FAQ

**Is £5.99 too cheap for a Windows gaming utility?**
No for Steam, where £4.49–£5.89 is normal for this category (Wallpaper Engine, Lossless Scaling). Selling direct, the fixed 50¢ fee takes about 6.5% of a £5.99 sale and Paddle wants bespoke pricing under $10, so either sell mainly on Steam or test £7.99–£8.99 on your own site. See the worked example above and [[Where to Sell Desktop Software]].

**Should the Steam price and my own-site price be the same?**
Roughly, yes. Steam's key rules say Steam customers must not get a worse deal than key buyers, and a big gap makes people feel cheated. Use clean local endings on each (£5.99 direct, $6.99 on Steam) rather than exact conversions.

**Do my prices have to include tax?**
UK and EU: prices shown to consumers must be the total price including VAT. US and Canada: prices are normally shown before sales tax, which is added at checkout. Your MoR collects and pays the tax either way, but you advertise the figure buyers in each region expect. Details in [[VAT and Sales Tax for Software Sellers]]. Not tax advice.

**How long should a launch discount run?**
On Steam, 7–14 days at 10–40%, set before release. On your own site, a 72-hour waitlist early-bird and a 7-day public launch price is a common pattern. Say the end date up front and keep to it, because UK, EU and US consumer law all treat fake urgency as misleading.

**Can I show a "was £9.99" price at launch?**
Only if you genuinely sold at £9.99 for a real period first (in the EU, it must be your lowest price in the previous 30 days). A made-up reference price is misleading under UK, EU and US consumer law. Show "launch price" wording instead ([[Dark Patterns and Ethical Monetization]]).

**When should I raise the price?**
When conversion holds after a big feature release, or refunds are low and support load is high. Announce it a week or two ahead (that announcement is itself a sales event) and keep existing owners on what they bought ([[Post-Launch Updates and Pricing Changes]]).

**Should a notes or sync app be a subscription?**
Only for the parts with ongoing cost (sync servers, cloud storage, support for teams). A local-first app can sell as lifetime too; offering both lets the yearly price anchor the lifetime one. Never lock users out of reading their own data when a subscription lapses ([[Subscriptions vs One-Time vs Lifetime Deals]]).

**How many visitors do I need for a price test?**
Several thousand per variant to detect a 30% conversion change at a 2% base rate. Most indie sites don't have that, so test bold steps sequentially and compare revenue per visitor and refund rate.

**Do I need regional (PPP) pricing on my own site?**
Not at launch. Steam's suggested regional prices cover cheaper markets for you. If you add PPP direct, tie it to card country, not IP, to limit VPN abuse ([[Localising the Store Page and Pricing]]).
**How should I price a Discord bot or SaaS compared with a desktop tool?**
Recurring cost and ongoing service justify monthly or yearly plans; set annual at about 10× monthly. Desktop tools with no running cost suit one-time prices. See the "Price points beyond desktop utilities" table.

**Do I need a pricing page if I sell on Steam?**
Steam's store page is the pricing page there. For own-site sales you need one, with tax wording per region and the refund policy linked.

## Unverified / changes fast

- The Getly "$9–49, median $25" analysis was not independently checked.
- Per-currency price setting on each MoR (check the dashboard).
- Steam regional-pricing suggestion details were not re-read this pass.
- Sample-size figures are rough rules of thumb.
- What Paddle actually charges on a sub-$10 product after the bespoke-pricing conversation is **unverified** until they quote you.
- Polar's handling of UK VAT on a $6.99 price (inclusive or added on top) is **unverified**; check the checkout preview.
- GBP/USD of £1 = $1.27 is an assumption for the worked example, not a live rate.
- Price ranges in "Price points beyond desktop utilities" are observed orientation ranges, not researched benchmarks (2026-12-01).
- Discord bot competitor price range in the second worked example.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — Steam, Microsoft Store and MoR policy pages in one place.
- [[Official Documentation Directory]] — Steamworks and Partner Center docs.
- [[Blogs, Newsletters and Communities]] — where indie devs share real pricing results.
- [[Reading List - Books for App and Game Developers]] — pricing and product books.
- Steam discounting rules (launch discount, cooldowns): https://partner.steamgames.com/doc/marketing/discounts
- Paddle pricing (5% + 50¢, bespoke under $10): https://www.paddle.com/pricing
- Polar merchant-of-record fees: https://polar.sh/docs/merchant-of-record/fees
- GOV.UK trading allowance rise to £3,000 from 2027-04-06: https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance

## Sources

- https://cleanshot.com/pricing
- https://rectangleapp.com/pro
- https://bitsum.com/?p=4708
- https://www.displayfusion.com/Purchase/Steam/
- https://raycast.com/blog/introducing-raycast-pro
- https://bitwarden.com/pricing/
- https://justgetflux.com/faq.html
- https://lgug2z.com/articles/my-first-month-selling-commercial-use-software-licenses/
- https://news.ycombinator.com/item?id=42764185
- https://www.indiehackers.com/post/why-im-charging-49-once-instead-of-a-subscription-for-my-desktop-app-aabcd91ddb
- https://www.getly.store/blog/windows-desktop-utilities-buy-safely-2026
- https://itch.io/docs/creators/pricing
- https://store.steampowered.com/app/993090/
- https://store.steampowered.com/app/431960/
- https://partner.steamgames.com/doc/marketing/discounts
- https://partner.steamgames.com/doc/features/keys
- https://www.paddle.com/pricing
- https://polar.sh/docs/merchant-of-record/fees
- https://gumroad.com/pricing
- https://www.paddle.com/pricing — re-checked 2026-11-27 (5% + 50¢; bespoke under $10)
- https://polar.sh/docs/merchant-of-record/fees — re-checked 2026-11-27
- https://www.paddle.com/pricing — re-checked 2026-11-28 via the shared fact sheet (5% + 50¢, no monthly fee, contact for bespoke pricing under $10)
- https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance — checked 2026-11-28 (trading allowance £3,000 from 2027-04-06)

## Related

- [[Selling Apps MOC]]
- [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Free vs Pro Feature Splits]]
- [[Payment Providers Compared - Fees Table]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Post-Launch Updates and Pricing Changes]]
- [[Paywalls and Upgrade Prompts in Desktop Apps]]
- [[Dark Patterns and Ethical Monetization]]
- [[Monetisation and Payments]]
- [[Sleek Landing Page and Marketing Site References]]
- [[Sleek SaaS and Web App UI References]]
- [[Discord Bot Monetisation and Growth]]
- [[In-app Purchases and Subscriptions]]
