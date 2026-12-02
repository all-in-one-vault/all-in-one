---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, selling, moc]
source: claude-chat
cssclasses: [sec-selling]
type: moc
summary: "Map of the Selling Apps section (desktop apps, SaaS, Discord bot premium tiers, games and Roblox): every note on where to sell, payment providers and fees, VAT/sales tax, US sales tax, regional tax basics (UK guide included), selling to businesses, mobile companions, localised pricing, bundles and sales events, licensing, pricing models, Free vs Pro, marketing, launch, support and refunds, legal, analytics, post-launch and case studies, plus SaaS trials and dunning, pre-orders and crowdfunding, payouts and platform tax forms, selling the business, fraud and chargeback prevention, checkout conversion and cart recovery, lifecycle emails, and selling extensions and plugins, with reading paths for each kind of product."
use-when: ["starting to sell any app, tool, website product or game", "finding the right selling note fast", "planning the order to read the section in"]
level: beginner
---

# Selling Apps MOC

> [!summary] TL;DR
> - Selling indie Windows/desktop software (and games) in late 2026, with prices, tax and store rules shown for the **UK, US and EU side by side** where they differ (check your own country's rules). Goes deeper than [[Monetisation and Payments]] (mobile) and [[Indie Dev Playbook]]. Fees re-checked on official pages on 2026-11-27.
> - **Default stack for a solo dev (any region):** own site + a merchant of record (Polar, Paddle, Stripe Managed Payments, Creem or Dodo), your **own Ed25519 licence system**, a free Microsoft Store listing, and Steam for gaming tools.
> - **Not Lemon Squeezy**: closed to new stores 2026-11-16, payments stop 2027-03-31.
> - **Tax at a glance:** UK — Self Assessment once gross trading income passes **£1,000** (**£3,000 from 2027-04-06**), VAT registration over £90k; US — report on Schedule C and pay self-employment tax once net earnings reach $400, state sales tax only once you cross a state's nexus threshold; EU — VAT on digital sales to consumers in other EU countries from the first sale (or above the €10,000 cross-border threshold if you are EU-based). An MoR removes the sales-tax/VAT work in every region.
> - **Expanded 2026-12-01:** every note now has a `What great looks like` acceptance checklist, a `Common AI mistakes` table and a second worked example in a different kind of project (Discord bot, Roblox game, SaaS, mobile, browser extension), plus fee corrections (Epic 100% to $1M per product per year; Google Play 10% service + 5% billing fee; Discord Premium Apps 15% fee after 6% processing). Discord bots: start at [[Discord Bot Monetisation and Growth]]. Landing and pricing page visuals: [[Sleek Landing Page and Marketing Site References]].
> - **Not legal or tax advice** anywhere in this section — check your tax authority (HMRC, IRS, your EU country's tax office) or an accountant.
> - **Since 2026-11-28 every note has a `Worked example`** (two sample products: a cheap Windows tray tool, such as a clipboard-history or screenshot tool, at £5.99 / $6.99 / €6.99, and a subscription app, such as a notes app with cloud sync, at £24.99 / $29.99 / €27.99 a year or £59 lifetime, with fees, VAT/sales tax and payout), **a `FAQ`** and **`Real-world references`** (Reference Library notes plus tax-authority, provider and store pages). Individual notes also use other examples (Discord bots, browser extensions, habit trackers, Roblox and indie games). Worked examples share one set of assumptions: £1 = $1.27, Paddle 5% + 50¢ on the checkout total; where a regional rate is needed the maths shows UK VAT 20% and a 26% UK tax set-aside (20% Income Tax + 6% Class 4 NI), and notes give the US equivalent (no VAT; ~15.3% self-employment tax plus federal/state income tax) and EU equivalent (buyer-country VAT, 17–27%) alongside.

## Start here

1. [[Payment Providers Compared - Fees Table]] — what each option costs and who handles tax.
2. [[Where to Sell Desktop Software]] — pick channels and set them up.
3. Your own country's tax basics — [[UK Tax and Business Basics for Selling Software]] is the worked regional guide (UK); [[US Sales Tax Deep Dive for Selling Direct]] and [[VAT and Sales Tax for Software Sellers]] cover US and EU sales tax/VAT.
4. [[Licensing and Anti-Piracy]] — how Pro gets unlocked.
5. [[Pricing Models for Desktop Utilities]] + [[Free vs Pro Feature Splits]] — what to charge for.
6. [[Launch Plan Template]] — copy it and work through it.

## All notes

### Where and how to sell
- [[Payment Providers Compared - Fees Table]] — *new*: one table of Paddle, Stripe, Stripe Tax, Stripe MP, Polar, Gumroad, FastSpring, Creem, Dodo, Lemon Squeezy, Microsoft Store, Steam, itch.io, Mac App Store, Setapp, Epic, Roblox, with $20 worked maths and MoR vs processor. Also: Discord Premium Apps, Google Play 2026 and Epic rows, provider choice by project type, Paddle webhook verification code, a bot's $4.99/month on three rails.
- [[Where to Sell Desktop Software]] — fee/payout/refund table, £5/£15/£30 worked fees, step-by-step setup for each channel, Lemon Squeezy migration checklist. Also: channel map for bots, Roblox, games, mobile, SaaS and extensions.
- [[VAT and Sales Tax for Software Sellers]] — MoR vs processor, UK £90k, EU non-Union OSS from the first sale, location evidence, B2B reverse charge, US nexus, Stripe Tax, tax-inclusive Checkout code. Also: rest-of-world digital tax, seller of record for games/Roblox/Discord, VAT split + location-evidence code, a Netherlands SaaS example.
- [[UK Tax and Business Basics for Selling Software]] — *new*: one regional guide (UK sellers): trading allowance (£1,000 → £3,000 on 2027-04-06), Self Assessment deadlines, tax bands, allowable expenses, MTD dates, sole trader vs Ltd, payout-summary script. Also: UK/US/EU quick map, a tested set-aside calculator, MTD quarterly updates, a 17-year-old Roblox/Discord earner example.
- [[Selling Games and Roblox Items vs Selling Apps]] — *new*: Steam/itch.io games vs Roblox (DevEx $0.0038/Robux, 30,000 minimum) vs apps; what's forbidden on Roblox. Also: Discord bot column, platform price shapes, Roblox price-ladder code, Epic 100%-to-$1M, bot vs Roblox example.
- [[US Sales Tax Deep Dive for Selling Direct]] — *new*: economic nexus, $100k/$250k/$500k thresholds, the 17 states without the 200-transaction test, download vs SaaS taxability, registering and filing, SST, VDAs, when an MoR removes it all. Also: who collects for stores/Roblox/Discord, a nexus-tracker script, a Texas bot-seller example.
- [[Selling to Businesses]] — *new*: commercial/volume/site licences, quotes, POs, net-30 invoices (Paddle manual collection), B2B VAT and reverse charge, security questionnaires, resellers. Also: B2B SaaS tiers (SSO, audit log), EU e-invoicing, seat-overage code, a Discord bot sold to studios.
- [[Mobile Companion App Selling Tied to a Desktop Licence]] — *new*: Apple 3.1.1/3.1.3(b)/US link exemption, Google Play billing and US external links, four monetisation patterns, entitlement-sync schema and API. Also: 2026 store-fee snapshot (UK/US/EU), StoreKit storefront gate code, a B2B SaaS iPhone app example.
- [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]] — *new 2026-12-01*: payout map per channel, W-9/W-8BEN/W-8BEN-E interviews, US 1099-K (> $20,000 and > 200 since the 2025 law), EU DAC7 and UK platform reporting (goods/services, not usually store software), home-currency conversion UK/US/EU, multi-currency accounts, tested payout-ledger script with FX cost, records to keep.
- [[Pre-orders, Early Access and Crowdfunding for Software]] — *new 2026-12-01*: founder pre-orders (charge now vs save card), Steam Coming Soon vs pre-purchase (not self-serve) vs Early Access for software, Kickstarter/Indiegogo fees, tested campaign net calculator (UK VAT vs US vs EU), delivery-date and refund law, Stripe charge-at-launch code, templates for founder pages and delay emails.
- [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]] — *new 2026-12-01*: store-by-store table (Chrome $5, no native payments; JetBrains 85/15; Figma flat 15%, $2 minimum; Obsidian paid labels; WordPress.org trialware ban; Safari via App Store; Roblox Creator Store), three ways to get paid (store-native, own checkout + licence incl. ExtensionPay 5% on Stripe, account-based SaaS), seller-of-record tax table UK/US/EU, MV3 / VS Code / JetBrains entitlement code, tested payout comparison script, Chrome extension and VS Code + JetBrains examples.
- [[Localising the Store Page and Pricing]] — *new*: which languages first (Steam survey shares), store/website/screenshot localisation with caption script, PPP tiers and price script, currency formatting, MoR checkout localisation. Also: app stores, Roblox, Discord and extension localisation, localised slash-command code, a Roblox Brazil/LatAm example.

### Product, pricing and licensing
- [[Licensing and Anti-Piracy]] — Ed25519 signed licences with C# client + ASP.NET Core server, activation limits, grace periods, Polar/Keygen/Gumroad APIs, Microsoft Store and Steam entitlement checks, refund revocation. Also: entitlements for Steam, Discord, Roblox, SaaS and mobile.
- [[Pricing Models for Desktop Utilities]] — models, real price points, Steam discount rules, regional/business/student pricing, 7 experiments with a significance script. Also: price points for SaaS, bots, Roblox, mobile; pricing page anatomy with accessible HTML; Discord bot price test.
- [[Subscriptions vs One-Time vs Lifetime Deals]] — *new*: LTV maths, lifetime ≈ 2.5–3× yearly, update renewals, lifetime-deal platforms, licence fields per model, subscription law. Also: usage/credit models for AI, store subscriptions, dunning, a webhook state machine, an AI SaaS example.
- [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] — *new 2026-12-01*: pricing metric choice, trial types incl. reverse trial and emails, seat proration rules, Stripe Billing Meters usage billing, dunning sequence, cancellation law (UK DMCC regime expected 2027, FTC click-to-cancel vacated 2025, EU withdrawal function), tested dunning/proration model, Stripe subscription and webhook code.
- [[Free vs Pro Feature Splits]] — Free/Pro tables for a screenshot tray tool, a notes app with sync, a Discord bot, a habit tracker, productivity and AI apps; upgrade prompt copy; C# feature gate. Also: detailed Discord bot split with entitlement-gate code, SaaS tiers, Roblox fair items, a ticket-bot example.
- [[Indie Desktop App Case Studies]] — Lossless Scaling, Wallpaper Engine, ShareX, DisplayFusion, Process Lasso, f.lux, komorebi, Rectangle Pro, CleanShot, Raycast, Bartender, Lemon Squeezy sellers; estimating Steam sales. Also: patterns from bots, Roblox, SaaS, mobile and extensions; a case-study template; a browser-extension example.

### Marketing and launch
- [[Building an Audience Before Launch]] — waitlist and emails, Discord, devlog, Steam wishlists, beta, building in public, Discord purchase pings, 12-week timeline. Also: waitlist page structure, double opt-in code with consent proof, channels by project type, a Discord bot pre-launch.
- [[Marketing a PC Utility]] — landing page template, 30-day calendar, Reddit, Show HN, Product Hunt, creators, email list, SEO with structured data, press kit. Also: positioning template, OG tags and UTM builder, marketing by project type, a Discord bot growth example.
- [[Affiliate and Creator Partnerships]] — free keys vs codes vs revenue share, commission on net, Steam keys/Curator Connect, disclosure rules, fraud controls, commission script. Also: per-creator discount-code script (Paddle API), partnerships for games/Roblox/bots, a bot partner-network example.
- [[Launch Plan Template]] — copyable T−12 weeks → T+4 weeks checklist, channel order, risk register, budget sheet, retrospective template. Also: go/no-go gate, launch-check script, hour-by-hour runbook, launch plans by project type, a SaaS launch example.
- [[Checkout Conversion and Abandoned-Cart Recovery]] — *new 2026-12-01*: funnel events and a tested funnel script with ranges, leak causes and fixes, price-display rules (VAT-inclusive UK/EU, "plus tax" US, DMCC drip-pricing ban), hosted vs embedded vs overlay checkout, payment methods by region, abandoned-checkout email law (UK PECR soft opt-in, US CAN-SPAM $53,088, EU ePrivacy national readings), Stripe Checkout recovery code, three-email sequence, SaaS and Roblox purchase-prompt examples.
- [[Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back]] — *new 2026-12-01*: lifecycle map with transactional/service/marketing buckets, UK/US/EU rules per bucket, renewal-reminder law (California 15–45 days and AB 2863 from 2025-07-01, UK DMCC expected 2027, EU national rules), onboarding/growth/win-back timing per product type, deliverability, event-driven sender (Postgres + Node), tested template linter, habit-tracker and paid-v2 desktop examples.
- [[Bundles and Sales Events]] — *new*: Steam sale calendar to mid-2027 and cooldowns, Steam bundles, Humble/Fanatical key bundles, AppSumo/StackSocial/BundleHunt lifetime deals, Black Friday playbook, UK/EU/US price-reduction rules, measuring a sale. Also: sales on app stores, Roblox, Discord and SaaS; a sale-impact script; a Roblox winter event example.

### Running the business
- [[Legal and Ops for Indie Software]] — EULA/privacy/refund templates, the UK/EU 14-day withdrawal rule and consent checkbox, consumer-law traps, trademarks, business forms (UK sole trader vs Ltd, US sole proprietor vs LLC/EIN, EU equivalents). Also: legal basics for bots, Roblox and SaaS; EU withdrawal function from 2026-06-19.
- [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]] — *new 2026-12-01*: MoR vs direct liability, fraud types for software, Visa VAMP (merchant 1.5% from 2026-04-01) and processor limits, Stripe dispute fees ($15 + refundable $15 counter fee since 2025-06-17), SCA/3DS and liability shift UK/US/EU, card-testing runbook, Radar rules, Turnstile-protected checkout and early-fraud-warning refund/revoke code, tested dispute-ratio monitor, Discord bot and desktop key-store examples.
- [[Customer Support and Refunds Playbook]] — channels, saved replies, refunds and dispute fees by provider, chargeback lifecycle, fraud patterns, revoke-on-refund webhook code. Also: support by product type, Discord bot support setup, Roblox receipt-log code, a Roblox support review.
- [[Analytics and Metrics for a Paid Desktop App]] — funnel, metric formulas, opt-in C# telemetry + aggregation endpoint + SQL, attribution, unit economics. Also: metrics by project type, MRR/churn/NRR script, Roblox funnel events, a Discord bot metrics review.
- [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]] — *new 2026-12-01*: sell vs keep vs hand over, SDE/ARR valuation heuristics, due-diligence prep, Acquire.com/Flippa/brokers (fees conflicting, unverified), LOI-to-escrow process, transfer checklist (stores, payments, keys, signing certs, data), capital-gains tax UK (BADR 18% from 2026-04-06) / US / EU, tested exit calculator.
- [[Post-Launch Updates and Pricing Changes]] — cadence, changelog, roadmap, price rises, model changes, switching provider, paid v2, sunsetting. Also: price changes per platform, Stripe price-migration script, live-ops cadence, a Roblox offer-change example.

### What each note's worked example covers (added 2026-11-28)

| Note | Worked example |
|---|---|
| [[Payment Providers Compared - Fees Table]] | Both products in GBP with VAT across 10 channels, plus a year-total table (keeps the older $20 example) |
| [[Where to Sell Desktop Software]] | An example two-product channel plan; Steam's $100 fee recouped in about 21 sales; Stripe direct with EU VAT |
| [[VAT and Sales Tax for Software Sellers]] | Paddle vs Stripe direct for UK, German, French and US buyers |
| [[US Sales Tax Deep Dive for Selling Direct]] | At what sales volume a state forces you to register; California/Colorado from 2027-01-01 |
| [[UK Tax and Business Basics for Selling Software]] | (UK sellers) Payouts to Self Assessment: trading allowance test, 26% set-aside, rough Ltd vs sole trader at £20k profit |
| [[Selling to Businesses]] | 20-seat notes-app Business plan via Paddle; LAN-centre site licence; a late-payment claim |
| [[Customer Support and Refunds Playbook]] | Refund vs dispute cost, a refund budget, dispute-ratio maths |
| [[Localising the Store Page and Pricing]] | GBP/EUR/USD and PPP-tier prices for both products; translation payback |
| [[Pricing Models for Desktop Utilities]] | Payout per channel; £5.99 → £8.99 break-even; lifetime vs yearly break-even at ~58% renewal |
| [[Subscriptions vs One-Time vs Lifetime Deals]] | 3-year £24.99/yr vs £59 lifetime; what to build before the January 2027 UK subscription rules |
| [[Free vs Pro Feature Splits]] | Free-to-Pro funnels with real payouts per channel |
| [[Licensing and Anti-Piracy]] | Licensing cost per sale, Keygen 100-ALU limit, dispute costs, Lemon Squeezy migration timeline |
| [[Post-Launch Updates and Pricing Changes]] | £5.99 → £7.99 and £24.99 → £29.99 with grandfathering maths |
| [[Bundles and Sales Events]] | Steam Winter Sale incremental revenue; why a 30% own-site discount is weak (£2.89 payout) |
| [[Mobile Companion App Selling Tied to a Desktop Licence]] | Web £19.18 vs in-app £17.70 per renewal and the yearly cost of IAP parity |
| [[Affiliate and Creator Partnerships]] | 10% code + 25% commission on a £5.99 sale; flat-fee break-even; productivity-blog deal |
| [[Analytics and Metrics for a Paid Desktop App]] | 10k-visit funnel to net revenue, price-test break-even, ad CPA vs payback |
| [[Building an Audience Before Launch]] | 600-person waitlist and Steam wishlists turned into launch-week revenue |
| [[Indie Desktop App Case Studies]] | Sizing a Steam competitor from reviews; what £1,000 a month means after tax |
| [[Launch Plan Template]] | A filled-in snapshot: ~£180 three-month budget, break-even sales, launch-week revenue |
| [[Marketing a PC Utility]] | CPA and payback per channel (Reddit, creators, clips, ads) |
| [[Selling Games and Roblox Items vs Selling Apps]] | A 100 R$ game pass vs a tray-tool sale; a 150k R$ month vs app sales (DevEx incl. the US 18+ rate) |

## Reference Library pointers

Notes outside this section that the selling notes lean on:

| Need | Reference Library note |
|---|---|
| Store and platform rules (Microsoft Store 10.8 payments, Steam onboarding, Apple/Google, Roblox, regulators such as the UK ICO/CMA, US FTC and EU DPAs) | [[Platform Policies and Guidelines Directory]] |
| Official docs for Stripe, Paddle, Steamworks and the rest | [[Official Documentation Directory]] |
| Where to launch and how to behave there (HN, Reddit) | [[Blogs, Newsletters and Communities]] |
| Indie business and selling books | [[Reading List - Books for App and Game Developers]] |
| Talks and channels (GDC postmortems, marketing) | [[Talks, Courses and Channels Worth Your Time]] |
| Trust failures to learn from before selling any security app | [[Postmortems - Security Breaches in Password Managers and Auth]] |
| Update and supply-chain failures (licence servers, auto-updaters) | [[Postmortems - Supply Chain and Update Failures]] |
| How comparable desktop and security apps are built | [[Architecture Case Studies - Desktop, Editors and Security Apps]] |
| Open-source competitors and references for desktop tools and security apps | [[Reference Repos - Gaming Utilities and Hardware Tools]], [[Reference Repos - Security and Password Apps]] |
| Checkout, pricing and account screens | [[Screen Blueprints - Common App and Web Screens]] |
| Section map | [[Reference Library MOC]] |

Primary sources used across the section: GOV.UK (Self Assessment, trading allowance, VAT, MTD, late commercial payments) and the ICO for UK rules, the IRS and state revenue departments for US rules, the European Commission (VAT OSS, consumer rights) for EU rules, and each provider's own pricing page. Each note's `Real-world references` lists the URLs it relies on.

## Reading paths: "If you are selling X, read A → B → C"

| Selling… | Read in this order |
|---|---|
| **A gaming utility (FPS overlay, audio switcher, game-launcher tool)** | [[Where to Sell Desktop Software]] (Steam + Store) → [[Pricing Models for Desktop Utilities]] → [[Free vs Pro Feature Splits]] → [[Licensing and Anti-Piracy]] (Steam entitlement + own keys) → [[Building an Audience Before Launch]] → [[Marketing a PC Utility]] → [[Launch Plan Template]] |
| **A security app (2FA authenticator, file encryptor)** | [[Payment Providers Compared - Fees Table]] → [[Free vs Pro Feature Splits]] (never gate export) → [[Subscriptions vs One-Time vs Lifetime Deals]] (sync as subscription) → [[Licensing and Anti-Piracy]] → [[Legal and Ops for Indie Software]] → [[Selling a Security App]] → [[Marketing a PC Utility]] (Show HN) |
| **A productivity tool** | [[Payment Providers Compared - Fees Table]] → [[Pricing Models for Desktop Utilities]] → [[Subscriptions vs One-Time vs Lifetime Deals]] → [[Licensing and Anti-Piracy]] → [[Marketing a PC Utility]] (Product Hunt, SEO) → [[Launch Plan Template]] |
| **An app with AI features** | [[Subscriptions vs One-Time vs Lifetime Deals]] → [[Free vs Pro Feature Splits]] (AI quota) → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] → [[Payment Providers Compared - Fees Table]] |
| **A PC game** | [[Selling Games and Roblox Items vs Selling Apps]] → [[Publishing Indie Games]] → [[Marketing an Indie Game]] → your country's tax basics (UK example: [[UK Tax and Business Basics for Selling Software]]) |
| **A Roblox experience** | [[Selling Games and Roblox Items vs Selling Apps]] → [[Monetisation]] → [[Monetisation Policy, Safety and Age Rules]] → your country's tax basics for DevEx income (UK example: [[UK Tax and Business Basics for Selling Software]]) |
| **A Mac app** | [[Payment Providers Compared - Fees Table]] (Mac App Store 15%, Setapp) → [[Where to Sell Desktop Software]] → [[Licensing and Anti-Piracy]] |
| **A Discord bot premium tier** | [[Discord Bot Monetisation and Growth]] → [[Free vs Pro Feature Splits]] (per-server split, entitlement gate) → [[Payment Providers Compared - Fees Table]] (Premium Apps vs MoR) → [[Subscriptions vs One-Time vs Lifetime Deals]] → [[Launch Plan Template]] (bot launch plan) → [[Customer Support and Refunds Playbook]] |
| **A website/SaaS product** | [[Payment Providers Compared - Fees Table]] → [[VAT and Sales Tax for Software Sellers]] → [[Subscriptions vs One-Time vs Lifetime Deals]] (dunning, credits) → [[Pricing Models for Desktop Utilities]] (pricing page anatomy) → [[Sleek SaaS and Web App UI References]] → [[Web Apps and PWAs Build Guide]] |
| **Migrating off Lemon Squeezy** | [[Where to Sell Desktop Software]] (migration checklist) → [[Licensing and Anti-Piracy]] (import keys unchanged) → [[Post-Launch Updates and Pricing Changes]] (switching provider) |
| **Team, café or school licences** | [[Selling to Businesses]] → [[Licensing and Anti-Piracy]] (org payload) → [[VAT and Sales Tax for Software Sellers]] (B2B reverse charge) → [[Legal and Ops for Indie Software]] |
| **A desktop app with a phone companion** | [[Mobile Companion App Selling Tied to a Desktop Licence]] → [[Store Fees and Alternative Distribution 2026]] → [[Mobile Companion Apps Build Guide]] → [[In-app Purchases and Subscriptions]] |
| **Selling direct with Stripe (no MoR)** | [[VAT and Sales Tax for Software Sellers]] → [[US Sales Tax Deep Dive for Selling Direct]] → [[Payment Providers Compared - Fees Table]] (is an MoR cheaper?) |
| **Going beyond English** | [[Localising the Store Page and Pricing]] → [[Localisation for Desktop Apps]] → [[Pricing Models for Desktop Utilities]] |
| **A sale season is coming** | [[Bundles and Sales Events]] → [[Pricing Models for Desktop Utilities]] (Steam discount rules) → [[Affiliate and Creator Partnerships]] |
| **A SaaS or subscription web app** | [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] → [[Subscriptions vs One-Time vs Lifetime Deals]] → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] → [[Selling to Businesses]] |
| **Before 1.0 (pre-orders, Early Access, crowdfunding)** | [[Building an Audience Before Launch]] → [[Pre-orders, Early Access and Crowdfunding for Software]] → [[Launch Plan Template]] |
| **Payouts in several currencies / tax forms from platforms** | [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]] → your country's tax basics (UK: [[UK Tax and Business Basics for Selling Software]]) |
| **Selling the product or business** | [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]] → [[Licensing and Anti-Piracy]] → [[Legal and Ops for Indie Software]] |
| **A browser extension or editor/design plugin** | [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]] → [[Licensing and Anti-Piracy]] → [[Free vs Pro Feature Splits]] → [[Browser Extensions Build Guide]] or [[VS Code and Obsidian Plugins Build Guide]] |
| **Selling direct and seeing fraud or disputes** | [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]] → [[Customer Support and Refunds Playbook]] → [[Payment Providers Compared - Fees Table]] (is an MoR cheaper overall?) |
| **Visitors start checkout but don't pay** | [[Checkout Conversion and Abandoned-Cart Recovery]] → [[Localising the Store Page and Pricing]] → [[Pricing Experiments and A-B Tests for a Solo Product]] |
| **Emails after the sale (onboarding, renewals, win-back)** | [[Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back]] → [[Transactional Email for Apps]] → [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] |
| **First money just arrived** | Your country's tax basics (UK: [[UK Tax and Business Basics for Selling Software]]; US: Schedule C + [[US Sales Tax Deep Dive for Selling Direct]]) → [[VAT and Sales Tax for Software Sellers]] → [[Legal and Ops for Indie Software]] |

## Quick decisions

| Question | Short answer |
|---|---|
| Payment provider? | An MoR: Polar (built-in keys, fast payouts), Paddle (monthly payouts, sub-$10 needs custom pricing), Stripe MP (processing + 3.5%), Creem/Dodo (cheaper headline, check terms). Not Lemon Squeezy |
| Gaming utility channel? | Steam (Player Tools category) + own site + free MS Store listing |
| Productivity or security app channel? | Own site + MoR, MS Store for trust (Steam's software categories fit gaming tools better) |
| Licensing? | Ed25519-signed offline licence + light activation (3 PCs), independent of the processor |
| Price? | $5–8 on Steam for gaming tools; $19–40 one-time for productivity/pro tools |
| Subscription? | Only for real ongoing costs (sync, cloud, AI); lifetime ≈ 2.5–3× yearly |
| Launch discount? | Steam 10–40% for 7–14 days (set before release); own-site early-bird for the waitlist |
| Business form? | UK: start as a sole trader, register for Self Assessment once gross trading income passes £1,000 (£3,000 from 2027-04-06). US: sole proprietor on Schedule C; an LLC is optional. EU: the local sole-trader form (e.g. Germany's Einzelunternehmen, France's micro-entrepreneur) |
| Microsoft Store account? | Company account if selling commercially (free since May 2026) |
| Refund policy? | 30 days, no questions; cheaper than disputes ($15–30 / £20 / ~€20 each) |
| Company wants an invoice? | Invoice through the MoR (Paddle manual collection with PO number and net 30); only above ~£250 / $300 / €300 |
| Unlock Pro in the iOS companion with the desktop key? | No licence-key field (3.1.1). Free remote with no paywall, or account sign-in + the same unlock as IAP (3.1.3(b)) |
| Black Friday on Steam? | Allowed but **not** cooldown-exempt; seasonal sales are |
| Discord bot premium? | Premium Apps (6% processing then 15% fee until $1M, 30% after; monthly + one-time, no annual; price parity off-Discord) in-client, plus an MoR on your website for annual and multi-server plans; one entitlement table |
| Roblox monetisation? | Passes/products/subscriptions through Roblox only; 70% of Robux to you; DevEx $0.0038 per earned Robux |
| Epic Games Store? | 100% to the developer on the first $1M net per product per calendar year, then 88/12 |

## Still unverified (as of 2026-12-01)

Consolidated on 2026-12-01: items confirmed since 2026-11-28 (UK 2026/27 tax bands and NI, ICO fee tiers, the California/Colorado 2027 SaaS change, Epic's revenue share, Google Play 2026 fees) moved to the resolved list below. What is still open:

**Fees and providers**
- **Keygen** Std/Ent tier prices (only the free Dev tier of 100 ALUs captured).
- **Lemon Squeezy migration** details (tool opening 2026-12-02, 8-week migration, 1.5% Stripe MP promo until 2027-12-01): consistent across third-party sources, not on Stripe's own pages.
- **Gumroad** refund-fee handling and affiliate settings.
- **Creem** payout fee; **Dodo** payout fee (table vs FAQ conflict); **Paddle** chargeback fee.
- **Setapp** single-app share.
- **Discord Premium Apps**: payment-fee deduction, payout threshold, discount and price-change behaviour, refund process.
- **AppSumo / StackSocial / BundleHunt / Humble** developer shares (negotiated, unpublished).
- Invoice/PO/net-terms support at **Polar, Stripe MP, FastSpring** (only Paddle's API confirmed). FastSpring rates are quote-only; that is the verified answer, not a gap.
- **Acquire.com and Flippa** seller fees (sources conflict); **Kickstarter** per-pledge fixed fee ($0.20 vs $0.30).
- **Stripe Smart Disputes** pricing (reported 30% of won amounts) and UK/EU dispute counter-fee amounts beyond the US $15.
- **Mastercard Excessive Chargeback Program** thresholds (not re-checked).

**Stores and platforms**
- **Steam** wait between paying the app fee and release (21 vs 30 days reported).
- **Apple US link-out fee** (Apple proposed 15% in 2026-08; no court-approved fee found).
- **Chrome Web Store Payments** shutdown date; **Raycast** paid-extension policy; whether **Figma** is approving new plugin sellers; **Roblox Creator Store** plugin fee split.

**Tax and law**
- **US sales tax**: per-state thresholds and taxability summarised in [[US Sales Tax Deep Dive for Selling Direct]] still need confirming on state DOR sites; the ~15 states still using a transaction test weren't named by the source; California/Colorado agency guidance for the 2027 SaaS change was pending.
- **UK DMCC subscription regime** start (January vs spring 2027) and exact reminder timings.
- **UK Data (Use and Access) Act 2025** PECR commencement (fines up to £17.5m/4%, reported in force early 2026 by law firms; not confirmed on legislation.gov.uk).
- **California AB 2863** details (law-firm summaries, not the statute); other US state auto-renewal laws.
- US self-employment and EU country tax rates are not tracked in detail here.

## Resolved this pass (2026-11-27/28, 2026-12-01)

- 2026-12-01 (second pass): Visa VAMP merchant Excessive ≥ 1.5% with ≥ 1,500 counts from 2026-04-01 (Visa fact sheet, Checkout.com); Stripe US dispute counter fee $15 refundable on win (from 2025-06-17); Stripe Radar for Fraud Teams $0.02/€0.02 per screened transaction with new tiers from 2027-01-22; Baymard cart abandonment 70.22%; Stripe Checkout recovery URLs valid 30 days; CAN-SPAM $53,088 per email kept for 2026; UK DUAA PECR fines up to £17.5m/4% (law-firm reports, in force early 2026); California AB 2863 from 2025-07-01; JetBrains 85/15; Figma flat 15% and $2 minimum; ExtensionPay 5% on Stripe; WordPress.org trialware ban. Still open: Mastercard ECM thresholds, Chrome Web Store Payments shutdown date, Raycast paid-extension policy, Figma plugin-seller approvals.
- 2026-12-01 (new notes): US 1099-K federal threshold back to > $20,000 and > 200 (IRS FAQ 2025-10-23); UK platform-reporting exclusion (< 30 sales of goods and ≤ €2,000); UK BADR 18% from 2026-04-06 with a proposed £500k limit from 2027-04-06; Stripe Billing 0.7%; FTC click-to-cancel vacated 2025-07-08; Steam pre-purchase not self-serve; Kickstarter/Indiegogo 5% platform fees. Still conflicting: Acquire.com and Flippa seller fees, Kickstarter per-pledge fixed fee ($0.20 vs $0.30), UK DMCC subscription start (January vs spring 2027).
- 2026-12-01: **Epic Games Store** 100% of first $1M net revenue per product per calendar year, then 88/12 (Epic's revenue-share page); **Google Play** 10% service fee + 5% billing fee only with Play billing, US/UK/EEA from 2026-06-30 (Android Developers Blog); **Discord Premium Apps** monthly subs and one-time SKUs, no annual (Discord help centre); fees per [[Discord Bot Monetisation and Growth]] (15% to $1M, then 30%, after 6% processing); **Roblox** 70% on own passes/products, 10% affiliate fee on others' passes, avatar items 30%/40% from 2026-07-14; **EU withdrawal function** from 2026-06-19; UK DMCC subscription regime reported for January 2027 with secondary legislation pending (2026-10); Lemon Squeezy dates and Stripe MP 3.5% re-confirmed. All via search summaries of the official or law-firm pages.

- 2026-11-28 (expansion pass): UK 2026/27 bands, Class 4 NI 6%/2% and thresholds frozen to 2031 (GOV.UK); dividend rates 10.75%/35.75% from 2026-04-06; Self Assessment penalty amounts (GOV.UK); ICO fee £52/£78/£3,763; late commercial payment interest (base + 8%, £40/£70/£100); Stripe UK £20 dispute + £20 countered fee; Paddle 5% + 50¢ with bespoke pricing under $10; **California and Colorado tax SaaS and downloaded software from 2027-01-01** (several advisory firms, agency guidance pending); Roblox US 18+ DevEx rate; ASA/CAP/CMA influencer guide (2026-10); UK subscription rules reported for **January 2027** (exact day still unverified).

- 2026-11-28: Steam event calendar to 2027-07 and bundle rules (Steamworks); Apple App Review 3.1.x text incl. US storefront exemption; Google Play Payments policy sections; Paddle invoice fields; Avalara's 17-state list of dropped transaction tests.
- Trading allowance and Self Assessment reporting threshold rise to **£3,000 from 2027-04-06** (GOV.UK).
- Polar fees re-confirmed, including the Early Member plan (4% + 40¢, orgs before 2026-05-27).
- Creem **3.9% + 40¢**, Dodo **4% + 40¢** (+1.5% international, +0.5% subscriptions, $30 disputes, $1 refunds) captured from their own pricing pages.
- Stripe Tax prices re-confirmed (0.5% / 40p; Complete £70–£1,200 a month).
- Apple Small Business Program: 15% for ≤ $1M proceeds.
- Show HN rules captured from HN's own page.
- itch.io default cut 10%; UK 14-day rule (CCR reg. 37); Stripe MP 3.5% + 0.7% subs; Paddle has no native licence keys (from the earlier pass).

## Remaining gaps (notes worth writing next)

- ~~Selling a SaaS end to end~~ — filled 2026-12-01: [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]].
- **Roblox monetisation analytics** (payer conversion, ARPPU by offer) beyond the summary in [[Analytics and Metrics for a Paid Desktop App]].

- **Selling in China** (Steam China, WeChat/Alipay, ICP rules) — Simplified Chinese is ~22% of Steam survey responses.
- ~~Pre-orders, early access and crowdfunding~~ — filled 2026-12-01: [[Pre-orders, Early Access and Crowdfunding for Software]]. Also new: [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]] and [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]].
- Possible next: **fraud, card testing and chargeback prevention for direct sellers**; **checkout conversion and abandoned-cart recovery**.
- 2026-12-01 (second pass): filled — [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]], [[Checkout Conversion and Abandoned-Cart Recovery]], plus two new gaps closed: [[Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back]] and [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]]. Still open: Roblox monetisation analytics, selling in China, Steam store page optimisation for software (partly in [[Store Listing and Screenshots for a Gaming Utility]]). Possible next: **education, student and non-profit pricing programmes**, **resellers and distributors abroad**.
- **Steam store page and capsule art optimisation** for software (partly in [[Marketing a PC Utility]]).

## Related

- [[Home]]
- [[App Building Hub]]
- [[Monetisation and Payments]]
- [[Indie Dev Playbook]]
- [[Selling a Security App]]
- [[Publishing Indie Games]]
- [[Monetisation]]
- [[Discord Bot Monetisation and Growth]]
- [[Sleek Landing Page and Marketing Site References]]
