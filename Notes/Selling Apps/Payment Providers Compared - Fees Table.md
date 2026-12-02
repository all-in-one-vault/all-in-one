---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, selling, payments, fees]
source: claude-chat
cssclasses: [sec-selling]
type: reference
summary: "One table of every realistic way to take money for an indie app or game in late 2026 (Paddle, Stripe, Stripe Tax, Stripe Managed Payments, Polar, Gumroad, FastSpring, Creem, Dodo Payments, Lemon Squeezy, Microsoft Store, Steam, itch.io, Mac App Store, Setapp, Epic), with exact fees, who is merchant of record, and worked maths on a $20 sale."
use-when: ["choosing a payment provider or store for a new app", "comparing merchant-of-record fees", "working out what you keep from a sale", "migrating off Lemon Squeezy", "explaining merchant of record vs payment processor"]
stack: [paddle, stripe, polar, gumroad, steam, microsoft-store]
level: beginner
---

# Payment Providers Compared - Fees Table

> [!summary] TL;DR
> - **Merchant of record (MoR)** = the provider is the legal seller and handles VAT/sales tax worldwide. **Processor** = you are the seller and you handle tax. For a solo dev selling worldwide (UK, US or EU based), start with an MoR.
> - MoR headline rates in Nov 2026: **Creem 3.9% + 40¢**, **Dodo 4% + 40¢** (+1.5% non-US cards, +0.5% subs), **Polar 5% + 50¢** free plan (+1.5% non-US cards), **Paddle 5% + 50¢**, **Stripe Managed Payments = processing + 3.5%** (+0.7% subs), **Gumroad 10% + 50¢**. FastSpring is quote-only.
> - **Lemon Squeezy is closing**: no new sign-ups since **2026-11-16**, payments stop **2027-03-31**. Don't start on it.
> - Stores: **Steam 30%** ($100 per app), **Microsoft Store 15% apps / 12% games** with its commerce or **0% for non-game apps using your own commerce**, **itch.io you choose (default 10%)**, **Mac App Store 15%** under the Small Business Program (30% standard).
> - On a $20 US sale you keep roughly **$18.2–18.8** with a cheap MoR, **$17.50** on Gumroad, **$14** on Steam. The cheapest MoR is not always best: payout speed, licence keys and support quality matter as much.

## Use this note when

- You are picking where checkout lives for a new app, tool, website product or game.
- You need exact numbers for a pricing decision ([[Pricing Models for Desktop Utilities]]) or a fee line in a budget ([[Launch Plan Template]]).
- You need to explain MoR vs processor to someone (or to yourself before talking to an accountant).

Read instead:
- Setup steps for each provider and store → [[Where to Sell Desktop Software]].
- What VAT and US sales tax actually require → [[VAT and Sales Tax for Software Sellers]].
- Income tax on what you earn → your own country's rules; the UK guide is [[UK Tax and Business Basics for Selling Software]], and [[Legal and Ops for Indie Software]] covers US and EU business forms.
- Roblox, Steam games and itch.io games → [[Selling Games and Roblox Items vs Selling Apps]].
- Mobile app stores in depth → [[Monetisation and Payments]].

> **Not legal or tax advice.** Fees change often. Re-check each provider's own pricing page before you commit, and ask your tax authority (HMRC, the IRS, your EU tax office) or an accountant about your own tax position.

## Merchant of record vs payment processor

| | Merchant of record (MoR) | Payment processor |
|---|---|---|
| Who the buyer legally buys from | The MoR (Paddle, Polar, Gumroad, Creem, Dodo, FastSpring, Stripe Managed Payments via Onelink) | You |
| VAT / GST / US sales tax | MoR registers, calculates, collects, files, remits | You (tools like Stripe Tax help calculate; you still register and file) |
| EU VAT for a UK or US seller | Not your problem | You must register for non-Union OSS (or each EU country) **from the first EU consumer sale** |
| EU VAT for an EU seller | Not your problem | Your own VAT at home; other EU countries' VAT through Union OSS once cross-border consumer sales pass **€10,000** a year |
| US sales tax | Not your problem | You register in each state where you pass its economic-nexus threshold ([[US Sales Tax Deep Dive for Selling Direct]]) |
| Chargebacks and billing support | Mostly the MoR | You |
| Your bookkeeping | One payout statement a month (in effect you sell to the MoR) | Every customer invoice |
| Typical cost | Processing + about 2–5 points | Processing only (Stripe: UK 1.5% + 20p domestic; US 2.9% + 30¢; EU from about 1.5% + €0.25) plus your time or an accountant |
| Account risk | MoR can review, hold or close your account; your product must fit its acceptable-use policy | Processor can also hold funds, but you control the tax side |
| Best for | Small, global, frequent sales; solo devs | High volume, mostly domestic buyers, or B2B with invoices |

Stores (Steam, Microsoft Store with Microsoft commerce, Mac App Store, itch.io in "collected by itch.io" mode, Roblox) also act as the seller for consumer tax.

## The master fee table (checked 2026-11-27)

### Merchants of record for your own website

| Provider | Per-transaction fee | Extra % | Monthly | Disputes | Refunds | Payouts | Licence keys built in? |
|---|---|---|---|---|---|---|---|
| **Paddle** (Billing) | **5% + 50¢** per checkout transaction | None listed | None | Not listed on pricing page (**unverified**); re-checked 2026-11-28: the pricing page lists chargeback handling as included and states no separate fee | Paddle handles buyer refunds | **Monthly**; threshold min $100/£100/€100; sent between the 2nd and 15th | **No** (issue your own from the `transaction.completed` webhook) |
| **Polar** Starter | **5% + 50¢** | **+1.5%** non-US cards | Free | **$15** per dispute, win or lose | Fees not returned; Polar may refund itself within 60 days to stop a dispute | Manual withdrawal to Stripe Connect Express; 4–7 business days; new sales held 7 days; min £15 / $10; Stripe payout fees passed on | **Yes** (activation limits, expiry) |
| **Polar** Pro / Growth / Scale | 3.8% + 40¢ / 3.6% + 35¢ / 3.4% + 30¢ | +1.5% non-US cards | $20 / $100 / $400 | $15 | Same | Same | Yes |
| **Polar** Early Member (orgs created before 2026-05-27) | 4% + 40¢ | +0.5% subscriptions, +1.5% non-US cards | None | $15 | Same | Same | Yes |
| **Stripe Managed Payments** | Your normal Stripe processing **+ 3.5%** of the tax-inclusive amount | **+0.7%** on subscription payments (Billing) | None | $15 per dispute received (FAQ) | You or Stripe; Stripe may refund within 60 days, or on its own if you don't answer an escalation within 48 h | Your normal Stripe schedule | No (use your own or Keygen) |
| **Creem** | **3.9% + 40¢** | Pricing page says "no international card fees" | None | Not stated | Not stated | Payout fee reported by a third party as 1% (min $7) — **unverified** | Not on the pricing page (**unverified**) |
| **Dodo Payments** | **4% + 40¢** US domestic (India domestic 4% + 15¢) | **+1.5%** non-US cards/APMs; **+0.5%** subscriptions; ACH/SEPA 1.5% capped at $15/€15 (one-time only) | None | **$30** (Visa RDR $18; Ethoca alert $27; deflection $15) | **$1 per refund** | Table says free; FAQ says **$5 under $1,000**; **$25** USD SWIFT for non-US businesses | **Yes** ("included") |
| **Gumroad** | **10% + 50¢** direct; **30%** via Discover | — | None | Not listed | Help pages conflict on fee refunds (**unverified**) | Min $100 balance; PayPal 2%, instant 3% | Yes (verify API) |
| **FastSpring** | **Quote only** ("varies depending on transaction volume") | — | — | — | — | — | Has its own licence integrations (**not researched**) |
| **Lemon Squeezy** | Was 5% + 50¢ | — | — | — | — | — | Had a licence API. **Closing: payments stop 2027-03-31** |

### Processors (you are the seller)

| Provider | Fee | Disputes | Tax help |
|---|---|---|---|
| **Stripe** (UK account) | **1.5% + 20p** standard UK cards; **2.5% + 20p** EEA; **3.15% + 20p** international; **+2%** if currency conversion | **£20** per dispute, plus a further **£20 "countered" fee** if you respond (the counter fee is refunded if you win; confirmed 2026-11-28) | **Stripe Tax** (below) |
| **Stripe Billing** (subscriptions, UK page) | **0.7%** of billing volume, pay-as-you-go, on top of card fees (confirmed 2026-11-28) | As above | Works with Stripe Tax |
| **Stripe** (US account) | 2.9% + 30¢ domestic cards (**not re-checked** this pass) | $15 (**not re-checked**) | Stripe Tax |
| **Stripe** (EU account, e.g. Germany) | From about 1.5% + €0.25 for standard EEA cards; more for premium and international cards (**not re-checked**) | Around €20 (**not re-checked**) | Stripe Tax |
| **PayPal** | Not researched this pass | — | None built in |

### Stripe Tax (for selling direct through Stripe)

| Plan | Price (UK page) | Includes |
|---|---|---|
| Tax Basic, no-code (Checkout, Billing, Invoicing, Payment Links) | **0.5% per transaction** where you're registered | Monitoring, calculation on 700+ product types, collection in 100+ countries. **No registrations or filings** |
| Tax Basic, API | **40p per transaction** (10 calculation calls included, then 4p each) | Same |
| Tax Complete | **£70 / £340 / £800 / £1,200 a month** (1-year contract) for 2/4/6/10 registrations a year, 200/1,000/2,500/5,000 transactions a month, 4/12/20/32 filings a year | Adds registrations and filing in Canada, EU non-Union OSS and the US (partners elsewhere, extra cost) |

Stripe Tax is a calculator plus filing service, **not** an MoR. You are still the seller, still liable, still answer HMRC and EU tax offices.

### App and game stores

| Store | Cut | Entry cost | Seller of record | Notes |
|---|---|---|---|---|
| **Steam** | **30%**; 25% above $10M; 20% above $50M | **$100 per app**, recouped after $1,000 adjusted gross revenue | Valve | Non-game software only in set categories (e.g. Player Tools). Paid monthly ~30 days after month end if over $100 |
| **Microsoft Store** | **15% apps / 12% games** with Microsoft commerce; **0% for non-game apps using your own commerce** | Free for individuals (since Sept 2025) and companies (since May 2026) | Microsoft (when using its commerce) | List free/freemium, unlock Pro through your own MoR = 0% to Microsoft |
| **itch.io** | **You choose, default 10%** (0–100%) + PayPal/Stripe processing | Free | itch.io in "collected by itch.io, paid later" mode; you in direct mode | $5 min payout; funds available 7 days after purchase; one-off $3 tax-identity check |
| **Mac App Store** | **15%** under the App Store Small Business Program (≤ $1M proceeds a year, must enrol); 30% standard | Apple Developer Program (about $99/yr, **not re-checked**) | Apple | Apple's page also lists **10%** for small-business developers on EU alternative terms and for subscriptions after their first year |
| **Setapp** (Mac/iOS subscription bundle) | Developer pool = **70%** of membership revenue, split by usage; **+20%** partner fee if you brought the user (up to 90%) | Application/review | Setapp | Single-app distribution terms conflict across Setapp pages (75–85% quoted) — **unverified** |
| **Epic Games Store** | **100% to the developer on the first $1M net revenue per product per calendar year**, then 88/12 (from 2025-06-01; confirmed 2026-12-01 via Epic's revenue-share page) | Reported $100 submission fee — **unverified** | Epic | Accepts apps as well as games (**unverified**) |
| **Roblox** | Not a % fee in the same sense: earned Robux → DevEx at **$0.0038 per Robux** (100,000 R$ = $380), min 30,000 earned R$ | Free | Roblox | See [[Selling Games and Roblox Items vs Selling Apps]] |

### Platform marketplaces for bots, mobile and games (added 2026-12-01)

| Platform | Developer share / fee | Seller of record | Notes |
|---|---|---|---|
| **Discord Premium Apps** | 15% platform fee (Growth Tier) until a team's Premium Apps reach $1M in total payments, then 30%, plus a 6% payment processing fee on desktop/browser purchases (Monetization Terms as summarised in [[Discord Bot Monetisation and Growth]], checked 2026-11-30); so the developer keeps **85% of the amount after processing** (about 80% of the sticker) below $1M | Discord (collects and remits sales tax/VAT) | Developers in supported countries (US, UK, EU); monthly subscriptions and one-time SKUs; **no annual** plans per Discord's help article; first payout at $100. Price-parity rule: off-Discord prices for the same perks must be the same or higher. Playbook: [[Discord Bot Monetisation and Growth]] |
| **Google Play** (US/UK/EEA from 2026-06-30) | **10% service fee** on subscriptions and on the first $1M of annual earnings, plus **5% billing fee** only when Play billing is used | Google | Alternative billing and web links pay the service fee only; non-subscription rates for existing installs follow a separate table (not confirmed); other regions roll out later |
| **Apple App Store (iOS)** | 15% Small Business Program / 30% standard (15% after a subscriber's first year) | Apple | US link-outs allowed; Apple proposed 15% on link-out sales in 2026-08 (court decision pending in sources found). EU terms differ ([[Store Fees and Alternative Distribution 2026]]) |
| **Epic Games Store** (corrected 2026-12-01) | **100% to the developer on the first $1M net revenue per product per calendar year**, then **88/12**; 0% on purchases through your own in-game payment system | Epic (for Epic-processed payments) | Confirmed on Epic's revenue-share page via search summary; effective 2025-06-01, resets 1 January |

### Lemon Squeezy → Stripe Managed Payments: what's known (2026-12-01)

- Lemon Squeezy closed new store sign-ups on **2026-11-16**; payments, including renewals, stop on **2027-03-31** (Lemon Squeezy's 2026 update).
- Migration tooling to Stripe Managed Payments was announced for **2026-12-02** (third-party guides).
- Managed Payments is available in fewer countries than Lemon Squeezy served (one guide says 37; **unverified**) and lacks storefronts, file delivery, licence keys and affiliates (third-party guides).
- One competitor blog quotes a temporary migration rate and a later standard rate for migrated stores; treat as **unverified** until read on Stripe's own pricing page. Stripe's own support page confirms the standard model: processing fee + **3.5%** of the tax-inclusive amount.

## Worked example: what you keep from a $20 sale

Assumptions: a **US buyer in a state that doesn't tax this download** (so no tax in the price), one-time purchase, card payment, ignore payout and FX fees. For a UK/EU buyer, take VAT out first (see the £5/£15/£30 table in [[Where to Sell Desktop Software]]).

| Channel | Fee maths | Fee | **You keep** | % kept |
|---|---|---|---|---|
| Stripe direct (US account, 2.9% + 30¢) | 0.58 + 0.30 | $0.88 | **$19.12** | 95.6% (but you own all tax work) |
| Stripe direct + Stripe Tax no-code 0.5% | 0.88 + 0.10 | $0.98 | **$19.02** | 95.1% (still you file) |
| Creem 3.9% + 40¢ | 0.78 + 0.40 | $1.18 | **$18.82** | 94.1% |
| Dodo 4% + 40¢ (US card) | 0.80 + 0.40 | $1.20 | **$18.80** | 94.0% |
| Dodo, non-US card (+1.5%) | 1.20 + 0.30 | $1.50 | **$18.50** | 92.5% |
| Paddle 5% + 50¢ | 1.00 + 0.50 | $1.50 | **$18.50** | 92.5% |
| Polar Starter (US card) | 1.00 + 0.50 | $1.50 | **$18.50** | 92.5% |
| Polar Starter, non-US card | 1.50 + 0.30 | $1.80 | **$18.20** | 91.0% |
| Stripe Managed Payments (US processing assumed 2.9% + 30¢) | 0.88 + 0.70 | $1.58 | **$18.42** | 92.1% |
| Gumroad direct 10% + 50¢ | 2.00 + 0.50 | $2.50 | **$17.50** | 87.5% |
| itch.io at 10% + ~2.9% + 30¢ processing | 2.00 + 0.88 | $2.88 | **$17.12** | 85.6% |
| Microsoft Store, Microsoft commerce 15% | 3.00 | $3.00 | **$17.00** | 85.0% |
| Mac App Store, Small Business 15% | 3.00 | $3.00 | **$17.00** | 85.0% |
| Steam 30% | 6.00 | $6.00 | **$14.00** | 70.0% |
| Gumroad via Discover 30% | 6.00 | $6.00 | **$14.00** | 70.0% |

What the table hides:
- **Stores bring buyers.** Steam's 30% buys you a storefront, wishlists, the client, Workshop, sales events. An MoR brings nobody.
- **Fixed fees hurt cheap products.** At $5, a 40–50¢ fixed fee is 8–10% on its own. Paddle wants bespoke pricing under $10.
- **Tax-inclusive base.** Polar and Stripe MP charge their % on the total including VAT, so on a UK sale the effective rate on your net is higher than the headline.
- **Disputes and refunds.** One $30 Dodo dispute wipes out the profit on two $20 sales. Refund early (see [[Customer Support and Refunds Playbook]]).

## Choosing: decision guide

| If you are… | Then pick | Why |
|---|---|---|
| A solo seller (UK, US or EU) selling a $5–40 Windows utility worldwide | **Polar** or **Paddle** (or Creem/Dodo if you've checked their terms) | MoR removes EU VAT and US sales tax; Polar has licence keys and faster payouts |
| Already on Stripe, want one dashboard | **Stripe Managed Payments** | Same account; Onelink is the seller; works for digital, fully automated products |
| Selling under $10 | **Steam** (for gaming tools) or **itch.io**, or an MoR whose fixed fee you accept | Paddle wants custom pricing below $10; fixed fees eat margin |
| Moving off Lemon Squeezy | Stripe MP (official path, migration tool from 2026-12-02 per third parties) or any MoR above | Keys and affiliates don't move automatically; own your licence system |
| Selling a gaming utility | **Steam + your own site via MoR + free Microsoft Store listing** | Audience on Steam, margin on your site, trust from the Store |
| Selling a notes, sync or security app | **Own site via MoR + Microsoft Store** | Steam's software categories don't fit |
| Selling a Discord bot premium tier or a browser extension Pro plan | **Own site via MoR** (subscription) | No store takes a cut; you need the MoR's tax handling for worldwide card payments |
| Selling to businesses with invoices and POs | Paddle or FastSpring (quote), or Stripe direct with Stripe Tax and an accountant | Invoicing, B2B VAT reverse charge |
| Mostly domestic buyers (UK or one EU country), high volume, VAT-registered anyway | Stripe direct + Stripe Tax | Cheapest per sale once you already file VAT |
| US seller, mostly US buyers, below every state's nexus threshold | Stripe direct can work for now | Watch thresholds monthly; EU and UK consumer sales still need VAT from the first sale |
| Mac app | Own site via Paddle (common for Mac indies), plus Mac App Store and/or Setapp | Mac App Store sandboxing limits some utilities |

Checklist before signing up:
- [ ] Your product type is allowed (acceptable-use policy). Gaming "boosters", cheats, crypto and adult content are often refused.
- [ ] Your country is supported for payouts (check each MoR's list; the UK, US and most EU countries are widely supported, but not every MoR covers every country).
- [ ] Payout schedule fits your cash flow (Paddle monthly vs Polar on request).
- [ ] You can export customers and orders (CSV/API) so you can leave later.
- [ ] Webhooks are signed and documented (needed for [[Licensing and Anti-Piracy]]).
- [ ] You know what happens to fees on refunds and disputes.
- [ ] Prices can be shown tax-inclusive for UK/EU buyers and tax-exclusive for US buyers.

## Worked example

**The example products, UK buyer, in GBP with VAT**, then a short US and EU comparison. This applies the $20 table above to real price points: a clipboard-history tray tool at £5.99 / $6.99 / €6.99 and a notes app with sync at £24.99 / $29.99 / €27.99 a year.

> **Not tax advice.** Fees as confirmed 2026-11-28 (Paddle, Stripe UK) or as in the master table above (Polar, Creem, Dodo, Gumroad, Stripe MP). £1 = $1.27 is an **assumption**, so 50¢ ≈ £0.39 and 40¢ ≈ £0.31. Paddle's % applies to the checkout total; confirm in your payout report. The same is assumed for the other MoRs (Polar and Stripe MP state it; Creem, Dodo and Gumroad **unverified**). UK VAT is 20%, so VAT = price ÷ 6.

**Tray tool Pro, £5.99 one-time, UK buyer (VAT £1.00, net £4.99)**

| Channel | Fee maths | Fee | **You receive** | % of sticker |
|---|---|---|---|---|
| Paddle 5% + 50¢ | £0.30 + £0.39 | £0.69 | **≈ £4.30** | 71.8% |
| Polar Starter, non-US card (+1.5%) | 6.5% £0.39 + £0.39 | £0.78 | **≈ £4.21** | 70.3% |
| Creem 3.9% + 40¢ | £0.23 + £0.31 | £0.54 | **≈ £4.45** | 74.3% |
| Dodo 4% + 40¢, non-US card (+1.5%) | 5.5% £0.33 + £0.31 | £0.64 | **≈ £4.35** | 72.6% |
| Stripe MP (UK card 1.5% + 20p, + 3.5%) | 5% £0.30 + £0.20 | £0.50 | **≈ £4.49** | 75.0% |
| Gumroad 10% + 50¢ | £0.60 + £0.39 | £0.99 | **≈ £4.00** | 66.8% |
| Microsoft Store, own commerce (0%) → Paddle | as Paddle | £0.69 | **≈ £4.30** | 71.8% |
| Microsoft Store, Microsoft commerce 15% (assumed on the ex-VAT price, **unverified**) | 15% of £4.99 | £0.75 | **≈ £4.24** | 70.8% |
| Steam, US buyer $6.99, no state tax | 30% $2.10 | $2.10 | **$4.89 ≈ £3.85** | 70.0% of $ |
| Stripe direct, you **not** VAT-registered, UK card, + Stripe Tax 0.5% | 1.5% £0.09 + 20p + £0.03 | £0.32 | **≈ £5.67** (no UK VAT charged) | 94.7% — but you file EU OSS yourself |

Paddle also says it wants **bespoke pricing for products under $10**, and £5.99 ≈ $7.61 is under that. Contact Paddle before launch, or pick an MoR with a lower fixed fee (Creem, Dodo) for a sub-$10 tool.

**The same tool for US and German buyers** (US: $6.99, no VAT, sales tax added on top where due; Germany: €6.99 incl. 19% VAT = €1.12, 50¢ ≈ €0.46, 40¢ ≈ €0.37):

| Channel | US buyer, $6.99 | German buyer, €6.99 |
|---|---|---|
| Paddle 5% + 50¢ | **≈ $6.14** | **≈ €5.06** |
| Polar Starter (+1.5% only on non-US cards) | **≈ $6.14** | **≈ €4.96** |
| Creem 3.9% + 40¢ | **≈ $6.32** | **≈ €5.23** |
| Gumroad 10% + 50¢ | **≈ $5.79** | **≈ €4.71** |
| Steam 30% | **$4.89** | ≈ €4.11 (30% of the ex-VAT price) |

**Notes app Pro, £24.99 a year, UK buyer (VAT £4.17, net £20.82)** — a US buyer at $29.99 through Paddle pays out ≈ $27.99; a German buyer at €27.99 ≈ €21.66.

| Channel | Fee maths | Fee | **You receive per renewal** |
|---|---|---|---|
| Paddle | 5% £1.25 + £0.39 | £1.64 | **≈ £19.18** |
| Polar Starter, non-US card | 6.5% £1.62 + £0.39 | £2.01 | **≈ £18.81** |
| Creem | 3.9% £0.97 + £0.31 | £1.28 | **≈ £19.54** |
| Stripe MP, subscription (1.5% + 3.5% + 0.7% = 5.7%) | £1.42 + £0.20 | £1.62 | **≈ £19.20** |
| Stripe direct + Billing 0.7% + Tax 0.5%, not VAT-registered | 2.7% £0.67 + £0.20 | £0.87 | **≈ £24.12** (EU sales still need OSS) |

**Notes app lifetime, £59, UK buyer (VAT £9.83, net £49.17):** Paddle £2.95 + £0.39 = £3.34 → **≈ £45.83**; Stripe MP 5% £2.95 + 20p → **≈ £46.02**.

**A year of sales (illustrative mix).** 300 tray-tool sales, 60 notes-app renewals, 20 lifetime licences, all UK buyers (the cautious case; US buyers pay out more per sale):

| | Paddle | Stripe MP |
|---|---|---|
| Tray tool 300 × | £4.30 = £1,290.00 | £4.49 = £1,347.00 |
| Renewals 60 × | £19.18 = £1,150.80 | £19.20 = £1,152.00 |
| Lifetime 20 × | £45.83 = £916.60 | £46.02 = £920.40 |
| **Total received** | **£3,357.40** | **£3,419.40** |
| Tax set-aside at 26% (UK basic-rate example, before costs; US ~25–30%; EU varies) | ≈ £873 | ≈ £889 |

The difference is about **£62 a year** — smaller than one solicitor hour. Choose on payout timing, licence-key support, account-review risk and support quality, not on 10p a sale. Paddle pays monthly with a £100 minimum; Polar is on request after a 7-day hold.

**Disputes.** On Stripe direct, a lost contested dispute on a £24.99 renewal costs £24.99 + £20 + £20 = **£64.99**; through Paddle, chargeback handling is included. That single number is why a 30-day refund policy pays for itself ([[Customer Support and Refunds Playbook]]).

## Provider choice by project type

| Project | First choice | Why | Second choice |
|---|---|---|---|
| Desktop utility under $10 | Steam + an MoR with a low fixed fee (Creem, Dodo, Polar) | Fixed fee matters most at low prices; Paddle wants bespoke pricing under $10 | Paddle (bespoke) |
| Desktop app $10–$60 with licence keys | Polar or Dodo (keys built in) or Paddle + own licence server | Built-in keys save weeks | Stripe MP + Keygen |
| SaaS subscription | Paddle or Stripe MP (mature billing, dunning) | Subscription tooling, tax handled | Polar |
| Discord bot premium | Discord Premium Apps for monthly in-client purchases + MoR on the website for annual plans | In-client purchase converts; annual not supported in Premium Apps | MoR only |
| Roblox | Roblox's own purchase APIs only | Off-platform sales are forbidden | — |
| Mobile app | App Store / Play billing (required for in-app digital goods), with web checkout where allowed | Store rules | RevenueCat as entitlement hub |
| Indie game | Steam (+ itch.io for demos/PWYW, Epic for 0% up to $1M) | Audience | GOG |
| B2B with invoices | Paddle or FastSpring (invoicing, quotes) | Purchase orders and invoices | Stripe Invoicing direct if VAT-registered and ready to handle tax |

### Code: verify a Paddle Billing webhook signature

Not run — check before use. TypeScript, Node 20+, Express 4/5. Paddle Billing signs webhooks with a `Paddle-Signature` header of the form `ts=<unix>;h1=<hex HMAC-SHA256>` over `"<ts>:<raw body>"` using your endpoint's secret key (format as documented in 2025; check the current docs). Other MoRs use similar HMAC schemes (Polar follows the Standard Webhooks spec; Stripe uses `Stripe-Signature`), so the shape transfers.

```ts
import express from "express";
import crypto from "node:crypto";

const app = express();
const SECRET = process.env.PADDLE_WEBHOOK_SECRET!;   // from Paddle's notification settings
const MAX_AGE_S = 300;

function verifyPaddle(raw: Buffer, header: string | undefined): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(";").map((p) => p.split("=") as [string, string]));
  const ts = Number(parts.ts);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > MAX_AGE_S) return false;      // replay window
  const expected = crypto.createHmac("sha256", SECRET).update(`${ts}:`).update(raw).digest("hex");
  const given = Buffer.from(parts.h1 ?? "", "hex");
  const want = Buffer.from(expected, "hex");
  return given.length === want.length && crypto.timingSafeEqual(given, want);
}

app.post("/webhooks/paddle", express.raw({ type: "application/json" }), async (req, res) => {
  if (!verifyPaddle(req.body as Buffer, req.header("Paddle-Signature"))) return res.sendStatus(401);
  const event = JSON.parse((req.body as Buffer).toString("utf8"));
  // Idempotency: skip if event.event_id was already processed (store ids in your DB).
  // switch (event.event_type) { case "transaction.completed": ... issue licence ... }
  res.sendStatus(200);                                    // reply fast; do slow work in a queue
});

app.listen(3000);
```

### Second worked example: a Discord bot's $4.99/month premium on three rails

US buyer, no sales tax in the price, one monthly charge. Fees per the tables above; Discord deducts a 6% processing fee (desktop/browser) before its 15% Growth Tier platform fee.

| Rail | Fee maths | You keep per month | Notes |
|---|---|---|---|
| Discord Premium Apps | $4.99 − 6% processing ($0.30) = $4.69; × 85% | **≈ $3.99** | In-client button; no annual plans; 30% platform fee above $1M |
| Polar Starter | 5% ($0.25) + 50¢ | **$4.24** | Plus 1.5% on non-US cards; keys/benefits built in |
| Stripe Managed Payments (US account) | 2.9% + 30¢ ($0.44) + 3.5% ($0.17) + 0.7% Billing ($0.03) | **≈ $4.35** | Processing fee varies by account country |
| Creem | 3.9% ($0.19) + 40¢ | **$4.40** | Payout fees reported by third parties (**unverified**) |

At $4.99/month the rails differ by up to about 40¢ a month per subscriber. Discord's parity rule means a website price for the same perks can't undercut Premium Apps. Conversion matters far more: an in-Discord purchase button may convert better than a website link (no benchmark researched). Many bots use both, with one entitlement table.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Recommending Lemon Squeezy | Closed to new stores; payments stop 2027-03-31 |
| Quoting one MoR fee without the extras | Include non-US card surcharges, subscription surcharges, dispute and payout fees |
| Comparing fees on a $100 sale for a $5 product | Model at your real price; fixed fees dominate small prices |
| Calling Stripe Tax a merchant of record | It's a calculator/filer; you stay the seller |
| Epic "12% always" | 100% to $1M per product per year, then 88/12 |
| Selling Roblox items through an MoR | Forbidden; Roblox purchase APIs only |
| Skipping webhook signature checks | Verify signatures, enforce a replay window, make handlers idempotent |
| Treating competitor blogs as fee sources | Use the provider's own pricing page; label secondary figures |

## What great looks like

A provider recommendation is good enough when:
- [ ] It states MoR vs processor and what that means for tax in the UK, EU and US.
- [ ] Fees are modelled at the product's real price, including surcharges, for at least two buyer locations.
- [ ] It covers payouts (schedule, minimums, FX), disputes and refunds, and licence/entitlement support.
- [ ] Every figure has a source and a date; secondary figures are marked.
- [ ] It names the migration path if the provider closes (own licence DB, customer export).

## Pitfalls

| Mistake | Fix |
|---|---|
| Picking the lowest % and ignoring the fixed fee | Compute at your real price; at $5 the fixed part dominates |
| Building on a provider's licence keys, then needing to switch | Keep keys in your own system or Keygen; treat provider keys as a convenience |
| Starting a new store on Lemon Squeezy in late 2026 | It's closed to new stores; payments stop 2027-03-31 |
| Selling direct with Stripe and ignoring EU VAT "until you're bigger" | There's no EU threshold for non-EU sellers of digital services; register for non-Union OSS or use an MoR |
| Believing competitor comparison blogs | Most fee comparisons are written by competing MoRs; read the provider's own page |
| Forgetting payout minimums and FX | Polar £15 min; Paddle $100 min; USD payouts converted to GBP cost spread |
| Not reading the account review rules | Paddle domain review needs Terms, Refund Policy and Privacy Policy in the site nav; Polar runs an automated acceptable-use check |
| Treating Stripe Tax as an MoR | It only calculates (Basic) or files (Complete); you remain liable |
| Forgetting Stripe's second dispute fee | Stripe UK charges £20 per dispute **and** £20 more if you counter it (refunded if you win); refund early instead |

## FAQ

**Which provider should a £5.99 / $6.99 tool start on?**
An MoR with a low fixed fee, or Paddle after agreeing bespoke pricing, since £5.99 is under Paddle's $10 line. Add Steam for reach and a free Microsoft Store listing that unlocks Pro through your own MoR (0% to Microsoft). See [[Where to Sell Desktop Software]].

**Which suits a £24.99 / $29.99 yearly subscription?**
Paddle, Polar or Stripe MP all land within about 40p of each other per renewal. Pick the one whose subscription tools (renewal reminders, dunning, cancel page) best match subscription rules in your buyers' regions: US state automatic-renewal laws, EU cancellation buttons and the coming UK regime ([[Legal and Ops for Indie Software]]).

**Why does an MoR take more from a UK sale than a US one?**
Because the % is charged on the VAT-inclusive total, and the VAT itself (£1.00 of £5.99) never reaches you. A US buyer in an untaxed state pays no tax, so more of the price is yours.

**Is Stripe direct really 95% kept?**
Only for a UK seller who isn't VAT-registered, selling to UK buyers. For EU consumers you owe VAT through OSS (from the first sale for UK and US sellers; above €10,000 cross-border for EU sellers), for US buyers you must watch state nexus, and disputes cost £20 + £20 on a UK account ($15 on a US account). A US seller keeps about 91% on a $6.99 sale (2.9% + 30¢) before any of that. See [[VAT and Sales Tax for Software Sellers]].

**I'm on Lemon Squeezy. What now?**
Move before payments stop on 2027-03-31. Stripe Managed Payments is the official path; licence keys and affiliates don't migrate, so issue keys from your own system ([[Licensing and Anti-Piracy]]).

**Does Paddle charge a chargeback fee?**
Its pricing page lists chargeback handling as part of the 5% + 50¢ and states no separate fee (checked 2026-11-28). Check your contract in case that changes.

**How much should I set aside for tax from each payout?**
It depends where you live. **UK:** about **26%** of profit if your job already uses your personal allowance and you're a basic-rate taxpayer (20% Income Tax + 6% Class 4 NI); round to 30% for safety ([[UK Tax and Business Basics for Selling Software]]). **US:** roughly 25–30% (15.3% self-employment tax on 92.35% of profit plus federal and state income tax). **EU:** income tax plus social contributions at your country's rates; ask a local accountant.

**When does Steam's 30% beat my own site?**
When Steam brings buyers you wouldn't otherwise reach. Per sale you keep ≈ £3.85 on Steam vs ≈ £4.30 via Paddle, so Steam only needs to add about 12% more buyers to break even.
**Is Discord Premium Apps cheaper than an MoR for a bot?**
Somewhat dearer per charge (6% processing, then 15% Growth Tier fee: about $3.99 kept from $4.99 vs $4.24–$4.40 on an MoR), and it can't sell annual plans (per Discord's article) and the in-client button may convert better. Many bots use both. See [[Discord Bot Monetisation and Growth]].

**What does Google Play take now?**
In the US, UK and EEA from 2026-06-30: a 10% service fee on subscriptions (and on the first $1M of annual earnings), plus 5% if you use Play billing. Other transactions and regions follow Google's rate tables.

## Unverified / changes fast

- Paddle chargeback fee (not on its pricing page). **Update 2026-11-28:** pricing page re-checked; chargeback handling is listed as included with no separate fee.
- Microsoft Store's 15% base (ex-VAT or VAT-inclusive) in the GBP Worked example.
- Creem, Dodo and Gumroad charging their % on the tax-inclusive total (assumed in the GBP Worked example).
- Creem payout fee (1%, min $7) and whether Creem has built-in licence keys.
- Dodo payout fee: the pricing table says free, the FAQ says $5 under $1,000.
- Stripe Managed Payments promo of **1.5% until 2027-12-01** for migrated Lemon Squeezy stores: consistent across third-party sources, not found on a Stripe page.
- Epic Games Store terms (88/12, 0% on first $1M per app per year, submission fee, app acceptance): not checked this pass.
- Setapp single-app distribution share (pages disagree).
- Stripe US and PayPal rates were not re-checked on 2026-11-27.
- Search budget ran out during this pass; anything marked unverified here should be re-checked on the provider's own page.
- Update 2026-12-01: Epic's 100%-of-first-$1M programme **confirmed** (row corrected); Google Play 2026 structure confirmed from the Android Developers Blog; Discord Premium Apps fees per the Monetization Terms (15% Growth Tier to $1M, then 30%; 6% processing) as captured in [[Discord Bot Monetisation and Growth]]; an earlier draft of this update called the 30% tier unverified, which was wrong.
- Stripe Managed Payments country list and any Lemon Squeezy migration rate.
- Paddle webhook signature format in the code block (from 2025 docs as remembered).
- Polar: third-party sources say new organisations moved to 5% + 50¢ on 2026-05-27 with Early Member orgs keeping 4% + 40¢ — consistent with the table above.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — store and MoR acceptable-use and payout rules.
- [[Official Documentation Directory]] — Paddle, Stripe and Polar developer docs.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — how other gaming utilities sell (Steam, own site, free tiers).
- [[Reference Repos - Security and Password Apps]] — how password apps structure free, Pro and business plans.
- https://www.paddle.com/pricing — Paddle fee and inclusions.
- https://stripe.com/gb/pricing — Stripe UK card, Billing and dispute fees.
- https://www.lemonsqueezy.com/blog/2026-update — Lemon Squeezy shutdown.

## Sources

- https://www.paddle.com/pricing — 5% + 50¢, no monthly fee, bespoke under $10 (checked 2026-11).
- https://www.paddle.com/help/manage/get-paid/when-and-how-do-i-get-paid — monthly payouts and thresholds (2026-11, earlier pass).
- https://polar.sh/docs/merchant-of-record/fees — plan tiers, Early Member rate, +1.5% non-US cards, $15 disputes, fees on tax-inclusive total (2026-11).
- https://polar.sh/docs/features/finance/payouts — payout timing and minimums (2026-11, earlier pass).
- https://support.stripe.com/questions/managed-payments-pricing — processing + 3.5%, +0.7% subscriptions, $15 disputes (2026-11, earlier pass).
- https://stripe.com/gb/pricing — UK card rates and £20 disputes (2026-11, earlier pass).
- https://stripe.com/tax/pricing — Tax Basic 0.5% / 40p; Tax Complete £70–£1,200 (2026-11).
- https://creem.io/pricing — 3.9% + 40¢, no monthly fee (2026-11).
- https://dodopayments.com/pricing — 4% + 40¢, +1.5% international, +0.5% subscriptions, $30 disputes, $1 refunds, payout fees (2026-11).
- https://gumroad.com/pricing — 10% + 50¢ direct, 30% Discover, MoR since 2025-01-01 (2026-11).
- https://fastspring.com/pricing/ — quote only (2026-11, earlier pass).
- https://www.lemonsqueezy.com/blog/2026-update — shutdown on 2027-03-31, no new sign-ups (2026-11).
- https://checkoutpage.com/blog/lemon-squeezy-shutting-down — 2026-11-16 announcement, migration tool 2026-12-02, 8-week migration, 1.5% promo (third party, 2026-11).
- https://techstartups.com/?p=140481 — same dates (third party, 2026-11).
- https://developer.apple.com/app-store/small-business-program/ — 15% for ≤ $1M proceeds; 10% cases (2026-11).
- https://docs.setapp.com/ and https://setapp.com/developers — 70% membership share, +20% partner fee (via search summary, 2026-11).
- https://partner.steamgames.com/doc/gettingstarted/appfee — $100 fee, recouped at $1,000 (2026-11, earlier pass).
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started — Store fees and free registration (2026-11, earlier pass).
- https://itch.io/docs/creators/payments — open revenue share, payouts (2026-11, earlier pass).
- https://create.roblox.com/docs/production/monetization/developer-exchange — $0.0038 per earned Robux, 30,000 minimum (via search summary, 2026-11).
- https://stripe.com/gb/pricing — re-checked 2026-11-28: 1.5% + 20p UK, 2.5% + 20p EEA, 3.15% + 20p international, +2% FX, disputes £20 + £20 countered (refunded if won), Billing 0.7% pay-as-you-go.
- https://www.paddle.com/pricing — re-checked 2026-11-28: 5% + 50¢, includes tax, fraud, chargeback handling and buyer support; no monthly fee; bespoke pricing under $10; no separate chargeback fee stated.
- https://store.epicgames.com/distribution/revenue-programs/revenue-share — Epic 100% of first $1M per product per year (search summary, 2026-12-01).
- https://android-developers.googleblog.com/2026/06/play-expanded-billing.html — Google Play 10% service + 5% billing fee (search summary, 2026-12-01).
- https://support-dev.discord.com/hc/da/articles/17299902720919 — Premium Apps 85% share (search summary, 2026-12-01).
- https://support.stripe.com/questions/managed-payments-pricing — Managed Payments = processing + 3.5% (search summary, 2026-12-01).
- https://www.paddle.com/pricing — 5% + 50¢ per checkout transaction (search summary, 2026-12-01).
- https://www.creem.io/pricing — 3.9% + 40¢ (via search summaries citing the page, 2026-12-01).
- https://developer.paddle.com/webhooks/signature-verification — webhook signature format (not fetched this pass).

## Related

- [[Selling Apps MOC]]
- [[Where to Sell Desktop Software]] — setup steps per channel, £5/£15/£30 worked fees
- [[VAT and Sales Tax for Software Sellers]]
- [[UK Tax and Business Basics for Selling Software]]
- [[Licensing and Anti-Piracy]]
- [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Customer Support and Refunds Playbook]]
- [[Monetisation and Payments]]
- [[Discord Bot Monetisation and Growth]]
- [[Store Fees and Alternative Distribution 2026]]
