---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, case-studies]
source: claude-chat
cssclasses: [sec-selling]
type: teardown
summary: "Business teardowns of indie desktop apps (Lossless Scaling, Wallpaper Engine, ShareX, DisplayFusion, Process Lasso, f.lux, komorebi, Rectangle Pro, CleanShot X, Raycast, Bartender) plus self-reported indie revenues, the Lemon Squeezy shutdown as a platform-risk case, six patterns to copy, and a method for estimating a competitor's sales."
use-when: ["looking for proof a business model works for a desktop utility", "choosing a price by comparison", "estimating a Steam competitor's sales", "setting realistic revenue expectations for a solo app"]
stack: [windows, mac, steam]
level: beginner
verified: 2026-11-28
---

# Indie Desktop App Case Studies

> [!summary] TL;DR
> - **Steam + low price + gaming trend** is how Windows gaming utilities break out (Lossless Scaling $6.99 / £5.89, ~17k reviews 93%; Wallpaper Engine $3.99 / £4.49, ~236k reviews 97%).
> - **Free core, paid automation** (Process Lasso, Rectangle Pro) and **free personal, paid commercial** (f.lux, komorebi) are the proven non-Steam patterns.
> - **One-time app + subscription only for cloud** (CleanShot, Raycast) is the honest hybrid.
> - Realistic solo outcome from a self-selected HN thread: **$500–5k/month**; komorebi's first commercial month was **$901 from 14 customers** on top of an existing community.
> - **Trust is the product** for system utilities: Bartender's 2024 quiet sale shows the cost of undisclosed changes. **Platform risk is real**: Lemon Squeezy sellers must migrate before **2027-03-31**.
> - Steam doesn't publish sales; third-party estimates vary wildly — treat them as ranges.

## Use this note when

- You need evidence for a pricing or channel choice.
- You want to size a market before building.

Read instead:
- Product/UX teardowns of these and other apps → [[Paid Utility Teardowns]], [[Gaming Utility Teardowns]], [[Password Manager Teardowns]], [[Productivity and Launcher Teardowns]].
- Idea validation → [[Validating App Ideas]] and [[App Idea Evaluator]].

Numbers are only what sources showed. **Steam doesn't publish sales**; third-party "copies sold" figures are estimates from review counts and vary wildly, so they are marked as estimates.

## Summary table

| App | Platform | Model / price | Numbers seen | Lesson |
|---|---|---|---|---|
| **Lossless Scaling** (THS) | Windows, Steam | One-time, US $6.99 base / UK £5.89 / EU price varies by region | Released 28 Dec 2018; **93% of ~17.1k English reviews**; SteamDB all-time peak ~20.9k concurrent (15 Mar 2025). Sales: no reliable figure found | A cheap gaming utility can become huge on Steam by riding a trend (frame generation) and shipping fast updates |
| **Wallpaper Engine** | Windows, Steam | One-time, US $3.99 / UK £4.49 (**US price not re-checked**); free DLC editor; Workshop | **97% of ~236k English reviews**. Estimates disagree: GameSensor ~30.4M copies / $117M gross; VaporLens ~50M / $250M (both proxy-based, unverified) | Steam Workshop turns users into content creators; low price + network effect |
| **ShareX** | Windows, Steam + site | Free, open source | 94% of ~2.8k English Steam reviews | Free OSS sets the bar any paid screenshot tool must beat |
| **DisplayFusion** (Binary Fortress) | Windows, Steam + site | Pro lifetime $34 direct / $39.99 Steam; 30-day trial | — | Sell on Steam *and* direct; upgrade path between them |
| **Process Lasso** (Bitsum) | Windows | Free (nag, some features limited) + Pro lifetime $39.95/PC; commercial users must buy within 30 days | — | Free-forever core + paid persistence/automation; long-lived Windows utility |
| **f.lux** | Windows/Mac | Free for personal; paid corporate licence (Windows) + donations | — | "Free for people, paid for companies" |
| **komorebi** (tiling WM) | Windows | Free source under an educational licence; paid commercial-use licences (monthly/annual) | **First month (Jan 2025): $901.49, 14 customers (6 monthly, 8 annual)**, nearly half of 2024's GitHub Sponsors total | Existing community (Discord ~2k, YouTube ~4k, 10k+ GitHub stars) converts |
| **Rectangle Pro** | Mac | Paid upgrade to free Rectangle; 10-day trial; 3 devices per licence; sold via Paddle | Price not captured | Free OSS app → paid "Pro" with power features |
| **CleanShot X** | Mac | $35 one-time (1 yr updates, $19/yr renewal) or Pro $5–10/user/month (cloud, teams); also in Setapp; 30-day refund | — | Hybrid: one-time for the app, subscription for cloud |
| **Raycast** | Mac (Windows/iOS planned with funding) | Free core; Pro launched at $8/mo annual (sync, AI) | **$30M Series B (Sept 2024)**; total reported ~$45–48M | VC-backed outlier; subscription justified by cloud/AI costs |
| **Bartender** | Mac | Paid utility | Quietly sold to Applause in 2024; backlash over lack of transparency and new analytics; developer later confirmed the sale | Trust is the product for system utilities; disclose changes |

## Smaller indie data points (HN thread, self-reported)

| Product type | Revenue | Model |
|---|---|---|
| Break-reminder Mac app | ~$5k/month | Perpetual; paid updates after year one |
| Niche Java/SWT desktop software | ~$40k/year | Perpetual, free support |
| 16x Prompt (desktop GUI) | ~$1k/month | Lifetime licence |
| Several macOS apps | $1–2k/month after 3–4 years | No subscriptions |
| Windows tiling WM (komorebi) | ~$800 first month | Commercial-use subscription |
| Desktop app (unnamed) | ~$600/month, then shut down | — |
| Open-source music player | ~60 sales at $10; ~40% platform fees | Paid priority requests |

Takeaway: in this (self-selected, self-reported) thread most solo desktop apps sat roughly in a **$500–5k/month** band; the breakouts (Lossless Scaling, Wallpaper Engine) are Steam-native, cheap, and ride a gaming trend.

## Case notes in more depth

### Lossless Scaling — riding a trend on Steam
- Sold only on Steam at a low one-time price; the store page is careful about online-game compatibility (it can't guarantee anti-cheat behaviour).
- Grew as frame generation became a hot topic and the developer shipped updates quickly; "Game Profiles" are a selling point.
- Lesson for any gaming tray tool (FPS overlay, audio switcher, capture tool): be in the Player Tools category, price as an impulse buy, ship visible updates often, and be honest about anti-cheat.

### Wallpaper Engine — users make the content
- Steam Workshop lets users upload wallpapers, so every buyer can become a creator and the catalogue grows for free.
- Lesson: shareable presets/profiles are a mini-Workshop; let users export and share them (a Pro feature in [[Free vs Pro Feature Splits]]).

### DisplayFusion — two storefronts, one product
- Sold direct and on Steam (Pro lifetime $34 direct vs $39.99 on Steam), with a 30-day trial.
- Lesson: Steam can carry a slightly higher price for convenience; keep the gap small and the licence terms equivalent.

### Process Lasso — the long-lived Windows utility
- Free with a nag; Pro removes the reminder, adds persistent rules, auto-updates and support; commercial users must buy within 30 days; 30-day money-back.
- Lesson: "remembered automation" is what people pay for; a commercial-use rule creates B2B revenue without enforcement tech.

### komorebi — community first
- Source available under an educational licence; individual commercial-use licences sold monthly/annually; purchase pings in Discord as social proof.
- First month (January 2025): **$901.49, 14 customers** — nearly half of the previous year's GitHub Sponsors total.
- Lesson: build the audience before the paywall ([[Building an Audience Before Launch]]).

### CleanShot X and Raycast — hybrid pricing
- CleanShot: $35 one-time with a year of updates and $19/yr renewal; cloud features by subscription; also in Setapp; 30-day refunds.
- Raycast: free core, Pro subscription for sync and AI; venture-funded ($30M Series B in Sept 2024), which is an outlier, not a model for a solo dev.
- Lesson: charge rent only for the parts that cost rent ([[Subscriptions vs One-Time vs Lifetime Deals]]).

### Bartender — trust as the product
- Sold quietly to a new owner in 2024; users noticed through an updater change and a new analytics framework; the backlash was about secrecy.
- Lesson: disclose ownership, telemetry and signing changes in the changelog first ([[Post-Launch Updates and Pricing Changes]]).

### Lemon Squeezy sellers — platform risk (2026)
- Lemon Squeezy (owned by Stripe) closed new sign-ups on **2026-11-16** and stops payments on **2027-03-31**. Products, customers and most subscriptions can move to Stripe Managed Payments; **licence keys and affiliates don't** (per third-party guides).
- Lesson: keep your own licence database and customer export; the payment provider should be swappable ([[Licensing and Anti-Piracy]]).

### Sync and security apps — cheap personal plans, business pays, trust is everything
Figures here are from memory, not re-checked in this pass, so all prices are **unverified**. Check each vendor's pricing page before you quote them.
- **Obsidian**: free app with local Markdown files; Sync and Publish sold as optional subscriptions. A free local core sets user expectations: you pay for the service that costs money to run, never for access to your own notes.
- **Bitwarden** (security): open-source core, cheap Premium (historically around $10 a year; any later price change **unverified**), paid business tiers. The pattern is cheap individual plans with B2B paying the bills, which matches a £3 / $3.80 / €3.50 per user per month Business tier.
- **Enpass and Strongbox** (security): local or own-cloud storage with a **lifetime** option alongside a subscription, proof that "£59 lifetime or £24.99 a year" is a pattern buyers recognise.
- **LastPass (2022 breach)**: encrypted backups were stolen, and the reputational damage outlasted the technical fix. For any app that holds secrets or private content, trust *is* the product; see [[Postmortems - Security Breaches in Password Managers and Auth]].
- Lesson: keep the local core free or cheap, charge for sync and teams, explain your data and security model in public (devlogs, a whitepaper, an audit plan for security products), and use a business tier for revenue ([[Selling a Security App]], [[Selling to Businesses]]).

## Beyond desktop: patterns from other product types

The desktop cases above generalise. These shorter notes show the same patterns in SaaS, bots, Roblox, mobile and browser extensions. Figures marked **unverified** come from memory or secondary reports and must be re-checked before you quote them.

| Product type | Example(s) | Model | What the numbers suggest | Pattern it confirms |
|---|---|---|---|---|
| Discord bot | MEE6, Dyno, Carl-bot, Ticket Tool (see [[Discord Bot Teardowns - What the Top Bots Do Right]]) | Free bot, paid per-server premium (monthly/annual), some via Discord Premium Apps | Big bots monetise a small fraction of servers; per-server pricing around $3–$12/month is common (**unverified** ranges) | Free core, paid automation; charge the server owner, not every member |
| Roblox experience | Top experiences vs the median creator | Passes, developer products, subscriptions, DevEx | A 2026 report put the top creators at around **$65M a year** while most paid creators took home about **$1,500** (TechSpot, via search summary, **figures unverified**) | Extreme power law; plan for the median, not the hit |
| Bootstrapped SaaS | Privacy-first analytics tools (Plausible, Fathom), uptime monitors | Monthly/annual subscription, usage tiers | Public revenue dashboards have shown low-millions ARR built over years with tiny teams (**exact figures unverified**) | Subscription where there's a running cost; open-metrics marketing builds trust |
| Mobile app | Habit trackers, utility apps | Freemium + subscription with a free trial; lifetime option | Google Play subscriptions now cost a 10% service fee plus 5% if Play billing is used (US/UK/EEA from 2026-06-30); Apple Small Business Program is 15% | Trials and annual plans carry mobile; paywall placement matters more than price |
| Browser extension | Grammar, tab-manager and screenshot extensions | Freemium with web checkout (Chrome Web Store payments ended in 2021) | Most paying users convert from a web account page, not the store | You must own checkout and licence; the store is discovery only |
| Indie game on Steam | Small premium games | One-time + launch discount + seasonal sales | Long tail: most games earn little; wishlists before launch predict first-week sales | Visibility first; audience before the paywall |

Use this table to pick an analogue for a new idea, then read the matching playbook: [[Discord Bot Monetisation and Growth]], [[Selling Games and Roblox Items vs Selling Apps]], [[Mobile Companion App Selling Tied to a Desktop Licence]], [[Selling to Businesses]].

## Writing your own case study (template)

An AI asked to "find comparable apps" should fill this table for 3–5 competitors, not quote one success story.

| Field | How to find it | Example entry |
|---|---|---|
| Product and platform | Store page / website | "Tray audio switcher, Windows, Steam + site" |
| Price and model | Pricing page, Steam page in 3 regions | "$4.99 one-time; regional £3.99 / €4.49" |
| Free alternative? | GitHub, winget, Microsoft Store | "Yes: open-source tool with 4k stars" |
| Signal of demand | Reviews, ratings count, Discord size, GitHub stars, subreddit size | "1,200 Steam reviews, 91% positive" |
| Estimated scale | Reviews × 30–60 (Steam, **unverified rule**); SimilarWeb visits; Chrome users count | "36k–72k copies, lifetime" |
| What buyers praise | Top positive reviews | "Hotkeys, no bloat" |
| What buyers hate | Top negative reviews, refund reasons | "Breaks after Windows updates" |
| Gap you can fill | Your judgement from the two rows above | "Per-game profiles, faster fixes" |
| Date captured | Today | 2026-12-01 |

Write the date on every number: prices and review counts drift within months.

## Estimating a Steam competitor's sales

1. Note the **review count** (all languages) and release date on the store page; check concurrent players on SteamDB.
2. A widely used rule of thumb multiplies reviews by roughly **30–60** to estimate copies sold (the "Boxleiter" method) — **unverified**, and it varies by genre, price and era; utilities may differ from games.
3. Multiply by an average realised price (well under list, because of sales and regional pricing) and subtract Valve's 30% and VAT/sales tax (UK/EU prices include VAT; US prices don't include sales tax) to get a very rough net.
4. Cross-check with tools like GameSensor or VaporLens, which disagree with each other (Wallpaper Engine: ~30M vs ~50M copies).
5. Use the result only to decide "is there a market at all?", never as a forecast.

## Patterns worth copying

1. **Steam + low price + gaming trend** (Lossless Scaling, Wallpaper Engine).
2. **Free core, paid automation** (Process Lasso, Rectangle Pro).
3. **Free personal, paid commercial** (f.lux, komorebi).
4. **One-time app + subscription only for cloud** (CleanShot, Raycast).
5. **Community first, then monetise** (komorebi).
6. **Transparency protects the brand** (Bartender as the counter-example).

## How each pattern maps to the notes

| Pattern | Apply it with |
|---|---|
| Steam + low price + trend | [[Where to Sell Desktop Software]] (Steam setup), [[Pricing Models for Desktop Utilities]] (launch discounts) |
| Free core, paid automation | [[Free vs Pro Feature Splits]] (tables + upgrade prompt copy) |
| Free personal, paid commercial | [[Legal and Ops for Indie Software]] (commercial-use terms) |
| Community first | [[Building an Audience Before Launch]] (waitlist, Discord, devlog) |
| Transparency | [[Post-Launch Updates and Pricing Changes]] (changelog disclosure), [[Analytics and Metrics for a Paid Desktop App]] (opt-in telemetry) |

## Worked example

Turning case-study numbers into a plan for three example products: a gaming tray tool on Steam, a notes app with sync, and a solo seller's after-tax income. The Steam method uses the **unverified** reviews × 30–60 rule; all funnel and share numbers are assumptions. £1 = $1.27 is an assumption. Paddle's % applies to the checkout total; confirm in your payout report.

### A. Sizing a gaming-tool competitor on Steam

Say a competing FPS-overlay or audio-switcher tool in Player Tools has **2,000 reviews** (all languages) after 3 years.

| Step | Low | High |
|---|---|---|
| Copies sold (reviews × 30 / × 60) | 60,000 | 120,000 |
| Average realised price (list $6.99, less sales and regional pricing; assumed $4.50) | $4.50 | $4.50 |
| Gross | $270,000 | $540,000 |
| Less Valve 30% | $189,000 | $378,000 |
| Per year (3 years), before tax and refunds | ≈ $63,000 (≈ £49,600) | ≈ $126,000 (≈ £99,200) |

What that tells you: there's a market. It doesn't tell you what **you** will make. A newcomer taking 5% of that competitor's yearly volume would sell 1,000–2,000 copies a year: at ≈ $4.89 a full-price sale (≈ £3.85), call it **£3,000–£6,000 a year** after discounts. That sits inside the HN thread's $500–5k a month band, near the bottom.

### B. komorebi-style maths for an example notes app with sync

komorebi made $901.49 from 14 customers in month one, on top of thousands of followers. Scale it to a hypothetical newcomer's numbers:
- A 400-person waitlist plus 1,000 Discord and YouTube followers → assume 25 first-month buyers: 15 annual (£24.99 → ≈ £19.18 each from UK buyers), 10 lifetime (£59 → ≈ £45.83 each). US buyers at $29.99 pay out more per sale (≈ $27.99), because no VAT comes out.
- Month one (all-UK, the cautious case): 15 × £19.18 + 10 × £45.83 = £287.70 + £458.30 = **£746.00** in receipts (≈ $947), close to komorebi's first month.
- One small business on the Business tier (8 users × £3 × 12 months = **£288 a year** ex VAT, before MoR fees) is worth about 15 personal annual plans in year one. That's the "free personal, paid commercial" lesson from f.lux and komorebi.

### C. What "$500–5k a month" means after fees and tax

Take about **$1,270 / £1,000 / €1,170 a month** of net receipts (after VAT/sales tax and MoR or Steam fees), about $15,240 / £12,000 / €14,000 a year, for someone with a day job who sells as a side business. Rough picture by region (**not tax advice**; rates simplified):

| | UK sole trader (England, basic rate) | US sole proprietor | EU sole trader |
|---|---|---|---|
| Main taxes on the profit | 20% income tax + 6% Class 4 NI ≈ **26%** → ≈ £3,120, leaving ≈ £8,880 | Self-employment tax ≈ 14.1% (15.3% on 92.35% of profit) + federal income tax at your bracket (e.g. 12%) + any state income tax → often **25–30%** | Income tax at your marginal rate + social contributions; varies widely (often 25–40% combined) |
| Must you file? | Yes: Self Assessment, since that's well over the £1,000 trading allowance; MTD only once qualifying income passes £50k (2026-04-06), £30k (2027-04-06) or £20k (2028-04-06) | Yes: Schedule C + SE once net self-employment earnings reach $400; quarterly estimated tax payments if you'll owe $1,000+ | Yes, in your country's annual return; many countries also require business registration first |
| Sales-tax/VAT side | With an MoR, none for you; whether your supplies to the MoR count towards the £90,000 VAT threshold depends on the MoR's structure (ask an accountant) | With an MoR, none; selling direct, watch state nexus ([[US Sales Tax Deep Dive for Selling Direct]]) | With an MoR, none; selling direct, OSS for cross-border consumer sales |
| Typical small costs | Code signing, domain, hosting, ICO fee (£52) | Code signing, domain, hosting | Code signing, domain, hosting, possibly a chamber or trade fee |

More: [[VAT and Sales Tax for Software Sellers]] and, for UK sellers, [[UK Tax and Business Basics for Selling Software]].

### D. Second worked example: a browser extension using the case-study method

A developer plans a tab-saving extension for Chrome and Firefox with a $3/month or $24/year "Pro" (sync across devices, unlimited saved sessions).

1. **Analogues.** Three competing extensions with 100k–1M "users" listed on the Chrome Web Store, one open-source alternative, and one with a lifetime option. User counts on the store are weekly-active-style figures and are rounded, so treat them as ranges.
2. **Conversion assumption.** Freemium extensions commonly convert a low single-digit percentage of active users (**unverified rule of thumb**; use 1% as the cautious case).
3. **Market share.** A newcomer reaching 20,000 users in year one at 1% = 200 subscribers. On a mix of 60% annual ($24) and 40% monthly ($3 × an assumed 8-month average life), year-one gross ≈ 120 × $24 + 80 × $24 = **$4,800**.
4. **Fees.** Through an MoR at ~5% + 50¢ per charge: annual plans lose ~$1.70 each, monthly ~$0.65 per charge. Net ≈ **$4,200** before income tax.
5. **Costs.** Sync backend ~$20/month = $240/year. A subscription is honest here because sync has a running cost (the CleanShot/Raycast pattern).
6. **Decision.** The case-study band says this is a side income, not a salary. Ship the free version first, measure weekly active users for 8 weeks, then decide whether Pro is worth building ([[Validating App Ideas]]).

Tax shape is the same in every region: UK trading income through Self Assessment, US Schedule C, EU business income under national rules. With an MoR, the MoR handles VAT/sales tax on each sale.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Quoting one breakout (Wallpaper Engine) as the expected outcome | Present the median band ($500–5k/month self-reported) and the long tail |
| Presenting third-party Steam estimates as facts | Give a range from two tools and label it an estimate |
| Inventing revenue numbers for named companies | Use only figures with a source and date; otherwise say "not public" |
| Copying a VC-funded app's pricing to a solo project | Price for your cost base and support capacity |
| Ignoring the free/open-source competitor | Always list the best free alternative and what Pro adds over it |
| Using Mac buyer behaviour to price a Windows gaming tool | Windows gaming buyers expect Steam and impulse prices |
| Forgetting platform risk | Note how each analogue would survive its payment provider or store closing (Lemon Squeezy, 2027-03-31) |

## What great looks like

A case-study-based recommendation is good enough when:
- [ ] It compares at least three analogues, including one failure or modest outcome and one free alternative.
- [ ] Every number has a source and a capture date; estimates are labelled as ranges.
- [ ] It names the pattern being copied (from "Patterns worth copying") and the note that explains how to apply it.
- [ ] It converts gross figures to net after platform fees and gives tax side by side (UK / US / EU) or points to the tax notes.
- [ ] It ends with a test the builder can run in weeks (waitlist, free version, price test), not a forecast.

## Pitfalls when using case studies

| Mistake | Fix |
|---|---|
| Copying a VC-backed app's pricing (Raycast) | Price for a solo cost base |
| Treating Steam estimates as facts | Ranges only; triangulate |
| Learning only from winners | Read the failures too (the shut-down app, the music player losing ~40% to platform fees) |
| Ignoring community size behind a launch | komorebi had thousands of followers first |
| Assuming Mac patterns transfer to Windows | Mac buyers pay more for polish; Windows gamers buy on Steam |

## Key takeaways

- Steam is where Windows gaming utilities break out.
- Realistic solo outcome: hundreds to a few thousand per month; plan costs accordingly.
- Treat third-party Steam sales estimates as rough ranges.

## FAQ

**Which case study is closest to a cheap gaming tray tool?**
Lossless Scaling: a cheap one-time Windows gaming utility on Steam that grew by riding a trend and shipping often. Copy its honesty about anti-cheat and its fast updates; see [[Gaming Utility Teardowns]].

**Which is closest to a sync or subscription app?**
A mix of the Obsidian and Bitwarden pattern (free or cheap local core, paid sync and teams) and CleanShot (one-time app, subscription only for cloud). For security products, the extra lessons are in [[Selling a Security App]].

**Which is closest to a Windows productivity utility?**
Process Lasso (free core, paid remembered automation, commercial-use rule) and komorebi (community first, then commercial licences).

**How much can a solo desktop app realistically make?**
In the self-reported HN thread most sat at about $500–5k a month. Breakouts are Steam-native and ride a trend. Plan your costs so the low end is fine.

**Can I trust SteamDB, GameSensor or VaporLens sales numbers?**
Only as ranges. Wallpaper Engine estimates differ by about 20M copies between two tools. Use them to answer "is there a market?", never to forecast.

**Should I copy Raycast's subscription?**
No. Raycast is venture-funded and its subscription pays for cloud and AI costs. Charge rent only for features that cost you rent; see [[Subscriptions vs One-Time vs Lifetime Deals]].

**What's the biggest non-technical risk these cases show?**
Trust (Bartender's quiet sale, LastPass's breach) and platform dependence (the Lemon Squeezy shutdown). Keep your own customer and licence database and disclose changes in the changelog.

**Is it worth selling on Steam and direct at the same time?**
DisplayFusion does it with a small price gap and equivalent licences. For a cheap tray tool that means $6.99 on Steam and £5.99 / $6.99 / €6.99 direct; see [[Where to Sell Desktop Software]].

**Where can I find more case studies?**
Indie founder communities and revenue write-ups listed in [[Blogs, Newsletters and Communities]], and product teardowns in [[Paid Utility Teardowns]].
**Is there a case study for a Discord bot or a Roblox game?**
Yes in outline: see "Beyond desktop" above, [[Discord Bot Teardowns - What the Top Bots Do Right]] for bot business models and [[Selling Games and Roblox Items vs Selling Apps]] for Roblox earnings maths.

**Do browser extensions still sell through the Chrome Web Store?**
No. Chrome Web Store payments ended in 2021; extensions sell Pro through their own website checkout and check a licence or account in the extension.

## Unverified / changes fast

- Wallpaper Engine sales estimates (GameSensor vs VaporLens disagree).
- The reviews × 30–60 rule of thumb.
- Raycast's total funding (~$45–48M reported) and Windows release status.
- HN revenue figures are self-reported.
- Review counts and prices change; these were captured in the 2026-11 pass.
- Obsidian, Bitwarden, Enpass and Strongbox prices and history are from memory, not re-checked; Wallpaper Engine's US price was not re-checked.
- The US and EU tax rows in Worked example C are simplified orientation figures, not re-checked.
- Worked-example market share, realised price and buyer counts are assumptions.
- Roblox creator earnings distribution ($65M top vs ~$1,500 typical) is from a TechSpot headline read through a search summary, not checked against Roblox's own report.
- Discord bot premium price ranges, freemium extension conversion rates and bootstrapped SaaS revenue figures in "Beyond desktop" are orientation only (**unverified**).
- Google Play's 2026 fee structure (10% service fee, +5% billing fee with Play billing) started 2026-06-30 in the US/UK/EEA and rolls out elsewhere later; non-subscription rates depend on install cohort (table not confirmed).

## Real-world references

- [[Architecture Case Studies - Desktop, Editors and Security Apps]]: how these apps are built, alongside how they're sold here.
- [[Postmortems - Security Breaches in Password Managers and Auth]]: the trust cost of a breach.
- [[Postmortems - Supply Chain and Update Failures]]: the update and ownership-change risks behind the Bartender story.
- [[Reference Repos - Gaming Utilities and Hardware Tools]]: open-source gaming utilities to compare against.
- [[Reference Repos - Security and Password Apps]]: KeePassXC, Bitwarden and other open-source vaults.
- [[Blogs, Newsletters and Communities]]: indie revenue write-ups and founder threads.
- Steam refund policy (affects utility refund rates): https://store.steampowered.com/steam_refunds/
- Lemon Squeezy 2026 update: https://www.lemonsqueezy.com/blog/2026-update

## Sources

- https://store.steampowered.com/app/993090/
- https://steamdb.info/app/993090/charts/
- https://store.steampowered.com/app/431960/
- https://gamesensor.info/app/431960
- https://vaporlens.app/app/431960/wallpaper_engine/stats/details
- https://store.steampowered.com/app/400040/
- https://www.displayfusion.com/Purchase/Steam/
- https://bitsum.com/?p=4708
- https://justgetflux.com/faq.html
- https://lgug2z.com/articles/my-first-month-selling-commercial-use-software-licenses/
- https://rectangleapp.com/pro
- https://cleanshot.com/pricing
- https://techcrunch.com/2024/09/25/raycast-raises-30m-to-bring-its-mac-productivity-app-to-windows-and-ios
- https://raycast.com/blog/introducing-raycast-pro
- https://www.macrumors.com/2024/06/04/bartender-mac-app-new-owner/
- https://9to5mac.com/2024/06/06/bartenders-developer-confirms-apps-acquisition/
- https://news.ycombinator.com/item?id=42764185
- https://www.lemonsqueezy.com/blog/2026-update — shutdown 2027-03-31 (checked 2026-11-27)
- https://checkoutpage.com/blog/lemon-squeezy-shutting-down — what migrates and what doesn't (third party, 2026-11)
- https://www.techspot.com/news/113855-roblox-top-creators-making-65-million-year-while.html — top vs typical Roblox creator earnings (headline via search summary, 2026-12-01).
- https://android-developers.googleblog.com/2026/06/play-expanded-billing.html — Google Play service fee 10% / billing fee 5%, from 2026-06-30 (search summary, 2026-12-01).

## Related

- [[Selling Apps MOC]]
- [[Paid Utility Teardowns]]
- [[Gaming Utility Teardowns]]
- [[Productivity and Launcher Teardowns]]
- [[Pricing Models for Desktop Utilities]]
- [[Where to Sell Desktop Software]]
- [[Validating App Ideas]]
- [[Discord Bot Teardowns - What the Top Bots Do Right]]
- [[Discord Bot Monetisation and Growth]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Sleek Landing Page and Marketing Site References]]
