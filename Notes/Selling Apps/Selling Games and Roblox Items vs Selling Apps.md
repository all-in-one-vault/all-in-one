---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, selling, games, roblox, steam]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How earning from a PC game (Steam, itch.io, Microsoft Store, Epic) or a Roblox experience (game passes, developer products, UGC items, DevEx at $0.0038/Robux) differs from selling a desktop app: who the seller is, fees, payouts, refunds, discovery, tax, and what is forbidden."
use-when: ["deciding whether a project should be an app, a PC game or a Roblox experience", "pricing a Steam game vs a utility", "planning Roblox monetisation and cash-out", "explaining DevEx income for tax", "checking what you may and may not sell around Roblox"]
stack: [steam, itchio, roblox, luau]
level: beginner
---

# Selling Games and Roblox Items vs Selling Apps

> [!summary] TL;DR
> - **Apps** sell on usefulness, search and trust: own site + MoR, plus stores. You set the licence rules.
> - **PC games** sell on visibility: Steam (30%, $100 per app, wishlists, 2-hour refunds) dominates; itch.io (default 10%, you choose) is for jams, demos, pay-what-you-want.
> - **Roblox** is a closed economy: players buy Robux from Roblox, spend them in your experience (game passes, developer products, subscriptions, private servers, UGC items), and you cash out **earned Robux via DevEx at $0.0038 each** (100,000 R$ = $380) once you hold **30,000+ earned Robux**. US 18+ spend in eligible games pays a higher rate.
> - On Roblox you **may not** sell in-game items, accounts or Robux for real money outside Roblox. Everything goes through Roblox's own purchase APIs.
> - All three are normally **business income** wherever you live: UK trading income ([[UK Tax and Business Basics for Selling Software]]), US self-employment income on Schedule C, or business income under your EU country's rules. Record the amount in your home currency when it reaches your bank.

> [!tip] What changed on 2026-12-01
> - **Epic Games Store terms confirmed** from Epic's own pages: developers keep **100% of the first $1M net revenue per product per calendar year** on Epic-processed payments (from 2025-06-01, resets 1 January), then **88/12**. In-game purchases through your own payment system pay Epic nothing.
> - **Roblox pass/product share confirmed**: you earn **70%** of Robux spent on your own passes and developer products. Selling someone else's pass in your experience earns you a **10%** affiliate fee. From 2026-07-14 avatar items (2D and 3D) pay **30% creator / 40% game owner** for in-game sales and **30%** creator on the Marketplace.
> - **Discord bots** added as a fourth model: Premium Apps takes a 6% processing fee then a **15%** platform fee (Growth Tier, until $1M in total payments; 30% after), so developers keep about 80% of the sticker price.

## Use this note when

- You're choosing what to build next and want to know how each type earns.
- You're moving from Roblox to Steam (or the other way) and need the business differences.
- You need to explain Roblox earnings to an accountant.

Read instead:
- Roblox monetisation design (passes, products, Managed Pricing) → [[Monetisation]] and [[Monetisation Policy, Safety and Age Rules]].
- Steam release process for games → [[Publishing Indie Games]], marketing → [[Marketing an Indie Game]].
- Steam for software tools → [[Where to Sell Desktop Software]] and [[Steam Tools Build Guide]].

## Side-by-side

| | Desktop app (own site + MoR) | Steam game | itch.io game | Roblox experience |
|---|---|---|---|---|
| Who the buyer pays | MoR (Paddle/Polar/Stripe MP…) | Valve | itch.io (collected mode) or you | Roblox (for Robux) |
| Your cut of a sale | ~91–94% after MoR fees | 70% (75% above $10M, 80% above $50M) | 90% by default, minus processing | 70% of Robux on your own passes/products (confirmed 2026-12-01), then DevEx conversion |
| Entry cost | Domain, signing cert | $100 per app (recouped at $1,000 AGR) | Free | Free (UGC item upload fee 80 R$ from 2026-07-14) |
| Payout | Monthly (Paddle) / on request (Polar) | Monthly, ~30 days after month end, if > $100 | On request, min $5, 7-day hold, 10–14 day review | DevEx request, min 30,000 earned R$ |
| Refunds | Your policy + MoR + UK/EU 14-day rule | 14 days / under 2 hours played | itch.io issues refunds | Robux purchases are Roblox's matter; no refund mechanism for passes by you (**not re-checked**) |
| Discovery | SEO, Reddit, creators | Store algorithm, wishlists, Next Fest, sales | Browse, jams, bundles | Roblox discovery algorithm, engagement metrics, sponsored ads |
| Pricing control | Full | Valve pricing tools + discount rules | Full, incl. PWYW | Robux prices; Managed Pricing / regional pricing |
| Licensing/DRM | Yours ([[Licensing and Anti-Piracy]]) | Steam DRM optional | DRM-free downloads | Server-side ownership checks (`UserOwnsGamePassAsync`, `ProcessReceipt`) |
| Tax on consumers | MoR | Valve | itch.io (collected mode) | Roblox |
| Your income for tax (HMRC / IRS / EU authority) | Payouts in home currency | Payouts in home currency | Payouts in home currency | Home-currency value of each DevEx payment |

### Fifth column: Discord bot premium tiers

A paid Discord bot sits between an app and a Roblox game: the platform owns the audience, but you own the product and can sell either inside Discord or on your own site.

| | Discord Premium Apps (in Discord) | Own site + MoR, linked from the bot |
|---|---|---|
| Who the buyer pays | Discord | Your MoR (Paddle, Polar, Stripe MP, Creem, Dodo) |
| Your cut | 85% after a 6% processing fee (about 80% of the sticker) until $1M in total payments, then 70% (Monetization Terms; see [[Discord Bot Monetisation and Growth]]) | ~91–95% after MoR fees |
| What you can sell | Monthly subscriptions (user or guild), one-time durable or consumable SKUs; annual plans not supported (per Discord's article) | Anything: annual plans, lifetime, team seats |
| Who can sell | Developers based in supported countries (the US, UK and EU at the time of the article) with a verified team | Anyone the MoR accepts |
| Discovery | App Directory, the "Upgrade" button in the app, Discord's store page | Your own funnel |
| Policy | Discord's Monetization Requirements include price parity: the same perks sold off-Discord must cost the same or more (see [[Discord Bot Monetisation and Growth]]) | Check the policy before linking out from the bot |

Full playbook: [[Discord Bot Monetisation and Growth]]. Feature fences that work for bots: [[Free vs Pro Feature Splits]].

## PC games: what's different from apps

1. **Wishlists are the currency.** A Steam Coming Soon page must be live **at least 2 weeks**; most games want months. Steam emails wishlisters at launch and on discounts. Apps rarely get this kind of pull.
2. **Price is set by genre norms.** Small indie games cluster around low single digits to ~$20; utilities can charge more because they solve a problem.
3. **Refunds are tighter for short games.** Steam refunds within 14 days if played under 2 hours. A 90-minute game can be finished and refunded; make the first two hours a reason to keep playing.
4. **Launch discount rules** are the same as for software: 10–40% for 7–14 days, set before release, then cooldowns ([[Pricing Models for Desktop Utilities]]).
5. **Demos and festivals** (Steam Next Fest) matter more than for tools.
6. **No licence server needed.** Steam handles ownership. Selling direct DRM-free on itch.io is normal and accepted.
7. **Engine royalties.** Unreal takes a royalty above a revenue threshold; Unity and Godot don't charge per-sale royalties (see [[Game Engine Picker]], **terms not re-checked here**).
8. **Other stores:** Epic Games Store (100% to the developer on the first $1M net revenue per product per calendar year from 2025-06-01, then 88/12 — confirmed 2026-12-01), GOG (curated), Microsoft Store (12% for games with Microsoft commerce).

## Roblox: how money flows

Not compiled — diagram, not code.

```text
Player buys Robux from Roblox (real money, Roblox is the seller)
        ↓
Player spends Robux in your experience
   (game pass, developer product, subscription, private server, UGC item)
        ↓
Roblox keeps its share; you receive earned Robux (pending period applies)
        ↓
You request DevEx: earned Robux → USD at $0.0038 per Robux
   (min 30,000 earned R$ ≈ $114; Robux earned before 2025-09-05 cash out first at $0.0035)
        ↓
USD paid to you → record GBP received → Self Assessment
```

Key facts (from the vault's Roblox notes and Roblox docs, 2026-11):
- **DevEx standard rate: $0.0038 per earned Robux** (100,000 R$ → $380, up from $350).
- **Minimum cash-out: 30,000 earned Robux.** Purchased Robux can't be cashed out.
- **US 18+ rate:** spend by age-verified US players 18+ in eligible experiences pays about **+42%** DevEx (from 2026-06-08). A secondary source quotes **$0.0054** per Robux — **unverified**.
  - Update (checked 2026-11-28 on Roblox's 18+ rate doc page): the rate is **0.0054 per earned Robux** from **2026-06-08**. It covers Robux from developer products, passes, subscriptions and private servers bought by **US players verified 18+** (facial age estimation or government ID). The experience must use **R15-only** avatars (any possible R6 spawn or swap disqualifies it) or qualifying custom characters, and Roblox runs ongoing checks. UK players' spend earns the standard $0.0038.
- **Creator Rewards** replaced Premium Payouts in July 2025.
- **Roblox Wallet** with daily USD payouts for eligible US creators 18+ (late 2026) — not available to UK or EU creators as far as the notes show.
- **Managed Pricing** combines price optimisation and regional pricing; read prices with `GetProductInfoAsync` rather than hard-coding them.
- **UGC avatar items:** upload fee 80 R$ per item from 2026-07-14. Revenue split on UGC items: **not re-checked here** (see [[Monetisation]]).
- **DevEx eligibility** needs a verified account in good standing, age and identity requirements, and acceptance of the DevEx terms (**details not re-checked**).

What you **must not** do on Roblox:
- Sell game items, accounts, Robux or "boosts" for real money outside Roblox (PayPal, Discord shops, websites). It breaks Roblox's Terms of Use and risks termination.
- Run paid random items without the odds disclosure and age rules described in [[Monetisation Policy, Safety and Age Rules]].
- Use off-platform links to push purchases.

What you **can** sell off-platform:
- Your **services** (scripting, building, UI) as a freelancer, e.g. through Roblox's Talent Hub or your own site. That's ordinary trading income.
- **Your own tools for Roblox developers** (a Studio plugin, an asset pack, a UI kit) on the Creator Store where paid sales are supported, or on your own site via an MoR — check the Creator Store's current paid-asset terms and region availability (**not re-checked**).
- Courses, templates and assets that you fully own (no Roblox IP, no other creators' assets).

## Pricing in each economy

Prices that feel normal differ by an order of magnitude between these channels. Copy the shape that already works on the platform.

| Channel | Typical price shapes | Anchors that work | What breaks trust |
|---|---|---|---|
| Desktop utility | $5–$30 one-time; $2–$6/month subscription; optional lifetime | "Pay once, free updates for v1" | Subscriptions for an offline tool with no running cost |
| Steam game | $5–$25 base; launch discount 10–20%; deeper discounts after 6–12 months | Genre comparables on the same tags | Big discount on day 2; DLC that should have been in the game |
| itch.io | Pay-what-you-want with minimum; bundles | Suggested price above minimum | Hidden DRM |
| Roblox | Passes 25–1,500 R$; developer products 5–500 R$; subscriptions in USD-equivalent tiers | A "starter pack" around 50–100 R$; one premium pass around 400–800 R$ | Pay-to-win against other players; loot boxes without odds |
| Discord bot | $2.99–$9.99/month per user or per server; one-time unlocks | "Premium for this server" vs "Premium for you everywhere" | Paywalling moderation safety features; nagging in every reply |

These are observed ranges from popular titles and bots, not researched benchmarks: test your own prices ([[Pricing Models for Desktop Utilities]]).

### Roblox price ladder (copy and adapt)

Not run — check before use. A ladder of developer products and passes for a simulator. Read prices at runtime: Managed Pricing can change them by region.

```lua
-- ServerScriptService/ShopCatalog.lua
-- Catalogue of products the shop UI shows. Ids are placeholders.
local MarketplaceService = game:GetService("MarketplaceService")

local Catalog = {
	passes = {
		{ id = 0, key = "VIP",         note = "permanent perk, cosmetic + small QoL" },
		{ id = 0, key = "AutoCollect", note = "time saver, not power over others" },
	},
	products = {
		{ id = 0, key = "Coins_S", grant = 1_000 },
		{ id = 0, key = "Coins_M", grant = 6_000 },  -- better value per Robux than S
		{ id = 0, key = "Coins_L", grant = 15_000 },
	},
}

-- Fetch live prices once per server (prices can change; never hard-code them in UI).
function Catalog.loadPrices()
	for _, list in { Catalog.passes, Catalog.products } do
		for _, item in list do
			local infoType = (list == Catalog.passes) and Enum.InfoType.GamePass or Enum.InfoType.Product
			local ok, info = pcall(MarketplaceService.GetProductInfoAsync, MarketplaceService, item.id, infoType)
			item.price = ok and info and info.PriceInRobux or nil
		end
	end
end

return Catalog
```

Grant developer products only inside a `ProcessReceipt` handler that saves first and returns `PurchaseGranted` last. See [[Monetisation]].

## Choosing what to build for money

| You want… | Best fit | Why |
|---|---|---|
| Steady small income with low support | A focused desktop utility (one-time) | Pays from search and word of mouth for years |
| A shot at a big hit, fast iteration, young audience | Roblox experience | Free to publish, huge audience, trend cycles of weeks ([[Roblox Audience and Virality]]) |
| Creative project with a premium price | Steam game | Wishlists + sales events; but slower and riskier |
| Cheap experiments and feedback | itch.io (jams, demos, PWYW) | No fee, instant publish |
| B2B or pro users | App with commercial licence or subscription | Businesses pay for time saved |

## Worked example: same $1,000 of player spend

Illustrative only; ignores taxes and refunds.

| Channel | You receive (approx.) |
|---|---|
| Own site, Polar Starter, $10 product × 100, US cards | 100 × (10 − 0.50 − 0.50) = **$900** |
| Steam, $10 × 100 | **$700** (paid ~30 days after month end) |
| itch.io at 10%, $10 × 100, processing ~2.9% + 30¢ | 1,000 − 100 − 59 = **~$841** |
| Roblox: players spend Robux worth ~$1,000 at retail | Retail Robux price is roughly $0.0125/R$ at common pack sizes (**not re-checked**) → ~80,000 R$; × 70% = ~56,000 earned R$; × $0.0038 = **~$213** |

The Roblox number shocks people, but Roblox gives you hosting, servers, payments, moderation and an audience of tens of millions for free. Compare **per hour of your work**, not per dollar of player spend.

### Applied to example projects: a tray-tool app vs a Roblox simulator

Assumptions: £1 = $1.27; the 70% creator share on in-experience passes and products is long-standing but **not re-checked**; game volumes are illustrations. Paddle's % applies to the checkout total; confirm in your payout report.

**One unit of each:**

| Item | Buyer pays | You end up with |
|---|---|---|
| Screenshot tray tool Pro, own site, UK buyer | £5.99 | ≈ **£4.30** (VAT £1.00, Paddle ≈ £0.69) |
| Same tool, own site, US buyer | $6.99 | ≈ **$6.14 ≈ £4.83** (no VAT) |
| Same tool, Steam, US buyer | $6.99 | $4.89 ≈ **£3.85** |
| Notes app Pro with sync, UK buyer, per year | £24.99 | ≈ **£19.18** |
| Roblox game pass at 100 R$ (standard rate) | ≈ $1.25 of Robux (retail price per R$ **not re-checked**) | 70 earned R$ × $0.0038 = $0.266 ≈ **£0.21** |
| Same pass bought by a verified US 18+ player in an eligible R15 game | same | 70 × $0.0054 = $0.378 ≈ **£0.30** |

**A month of each:**

- Roblox simulator earning **150,000 earned R$** a month. If all of it is at the standard rate: 150,000 × $0.0038 = **$570 ≈ £449**. If 20% comes from verified US 18+ players in an R15-only game: 30,000 × $0.0054 + 120,000 × $0.0038 = $162 + $456 = **$618 ≈ £487**, about £38 more a month for making the avatar settings R15-only.
- To match £449 with the tray tool you need about **104 own-site UK sales** (£449 ÷ £4.30; about 93 if buyers are American) or **117 Steam sales** (£449 ÷ £3.85) a month, or about **23 new notes-app subscribers** (£449 ÷ £19.18).
- Cash-out: 150,000 is well above the 30,000 earned-R$ DevEx minimum, so a monthly request works. DevEx pays in USD; for UK and EU creators the FX conversion and any payout-provider fee come out before the GBP or EUR reaches your bank (provider and fee **unverified**), so record the amount actually received.

**Tax** (not tax advice). **US creators:** DevEx, Steam and MoR payouts are self-employment income (Schedule C/SE once net earnings pass $400); Roblox and Steam may send a 1099; set aside roughly 25–30%. **EU creators:** business income under your country's rules; register the activity and ask a local accountant. **UK creators** (sole trader, England, basic-rate band): Roblox DevEx, Steam payouts and MoR payouts are all trading income. Whether they're one trade or several, the £1,000 trading allowance (£3,000 from 2027-04-06) is a single allowance across all your trades, not one per platform. On £449 + £449 of monthly profit, put about 26% aside (20% income tax + 6% Class 4). If total income moves into the higher-rate band (above £50,270), the extra is taxed at 40% + 2%. For all non-US creators (UK, EU and others), US tax forms (W-8BEN) for Roblox, Steam and itch.io stop the 30% withholding; the treaty rate applying to each payment type is **unverified**. UK detail: [[UK Tax and Business Basics for Selling Software]].

**Time per £ is the real comparison.** A simulator needs weekly updates and events to keep the algorithm interested ([[Roblox Audience and Virality]]); a tray tool needs a Windows-compatibility patch every few months and support email. Log your hours for a month on each before deciding where to spend the next one.

## Second worked example: a Discord bot vs a Roblox game from the same developer

A solo developer has two projects: a moderation-and-levels Discord bot in 4,000 servers and a Roblox tycoon with 2,000 daily players. Illustrative numbers only.

| | Discord bot | Roblox tycoon |
|---|---|---|
| Paying base | 120 servers on a $4.99/month guild subscription | Players spending 300,000 R$ a month on passes and products |
| Gross | 120 × $4.99 = **$598.80** | Players spent about $3,750 at retail (retail R$ price **unverified**) |
| Platform cut | Premium Apps: $598.80 − 6% processing = $562.87; × 85% ≈ **$478** | 70% → 210,000 earned R$ |
| Cash | Paid out by Discord (threshold and schedule: see [[Discord Bot Monetisation and Growth]]) | DevEx 210,000 × $0.0038 = **$798** |
| Running cost | Hosting $20–60/month, database, sharding work at scale | Zero hosting |
| Support load | Server admins open tickets; outages cost renewals | Players report bugs in groups; exploits cost revenue |

Lessons:
1. **The bot earns less gross but keeps more of every dollar**, and subscribers renew without new content. The tycoon needs updates to keep spend flowing.
2. **Moving the bot to an own-site MoR** would add annual plans (Premium Apps lacks them per Discord's article) but loses in-client checkout. Many bots do both: Premium Apps for impulse buyers, website for annual and multi-server plans, both feeding one entitlement table.
3. **Tax is identical in shape** in every region: business income, recorded in home currency when received (UK trading income, US Schedule C, EU business income).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Treating Robux earned as dollars ("100k Robux = $1,250") | Use DevEx: 100,000 earned R$ × $0.0038 = $380 |
| Applying the US 18+ DevEx rate to everyone | Only verified US 18+ spend in R15-only eligible experiences |
| Suggesting a Discord shop or PayPal link for Roblox items | Forbidden by Roblox terms; use `MarketplaceService` only |
| Quoting Epic as "12% always" | 100% to the developer on the first $1M per product per year, then 88/12 |
| Copying app prices into Steam or Roblox | Use the platform's own price shapes (table above) |
| Building a licence server for a Steam or Roblox product | Use Steamworks ownership APIs or `UserOwnsGamePassAsync` / `ProcessReceipt` |
| Selling Discord bot premium only through Stripe links when the policy requires Premium Apps | Read Discord's current monetisation policy first; see [[Discord Bot Monetisation and Growth]] |
| Ignoring age rules | Roblox and Discord audiences include minors: no pressure selling, disclose odds, follow [[Monetisation Policy, Safety and Age Rules]] |

## What great looks like

An AI's channel-and-pricing recommendation for a game, Roblox experience or bot is good enough when:
- [ ] It names **who the seller of record is** on each channel and therefore who handles VAT/sales tax.
- [ ] Every money figure states the rate used and the date (DevEx $0.0038, Steam 70/30, Epic 100% to $1M, Premium Apps 15% after 6% processing).
- [ ] It compares **net cash per month and hours of work**, not gross player spend.
- [ ] Roblox purchases are server-validated; nothing is sold off-platform.
- [ ] Prices follow the platform's normal shapes and are read live where the platform supports regional pricing.
- [ ] Tax advice is side by side for UK, US and EU and points to an accountant for anything specific.

## Pitfalls

| Mistake | Fix |
|---|---|
| Treating Robux as money | It isn't until DevEx; plan around the conversion rate and minimum |
| Selling Roblox items for real money on Discord | Forbidden; risk of account termination |
| Pricing a short game above $10 without a demo | Expect 2-hour refunds; add a demo or make it longer |
| Launching a Steam game with a 2-week Coming Soon page | Legal minimum, commercially too short; aim for months of wishlists |
| Using a licence server for a Steam game | Unneeded; use Steamworks ownership APIs |
| Forgetting DevEx income in Self Assessment | It's trading income in GBP; keep each DevEx statement |
| Not doing the US tax interview on Steam/Roblox/itch.io | 30% withholding |

## Checklist

- [ ] Picked the channel that matches the project type
- [ ] Read the platform's monetisation rules (Steam discounts; Roblox paid random items and age rules)
- [ ] Payout account and US tax interview done
- [ ] Income spreadsheet records each payout in GBP
- [ ] For Roblox: all purchases go through `MarketplaceService` with a safe `ProcessReceipt` (see [[Monetisation]])
- [ ] For the US 18+ DevEx rate: avatar settings set to R15 Only, and no R6 spawn or swap anywhere in the experience

## FAQ

**Is Roblox income taxed differently from app sales?**
Usually not. In the UK both are normally trading income, recorded in GBP when the money reaches you, and the single £1,000 trading allowance covers all your trades together ([[UK Tax and Business Basics for Selling Software]]). In the US both are self-employment income on Schedule C. In the EU both are normally business income under your country's rules. Not tax advice.

**Do UK or EU players' purchases get the higher 18+ DevEx rate?**
No. The 0.0054 rate applies only to qualifying spend by **US** players verified as 18+, in eligible R15 experiences, from 2026-06-08. Everything else converts at $0.0038.

**Can I sell Pro keys for my desktop app inside a Roblox game?**
No. You can't use Roblox purchases to sell off-platform goods, or push players to off-platform payment links. Keep the two businesses separate; see [[Monetisation Policy, Safety and Age Rules]].

**Can I advertise my Roblox game on TikTok the same way as the app?**
Yes, with the same disclosure rules: label your own promotional posts and creator posts as ads. Roblox's audience is young, so rules on ads aimed at children apply too: the UK CAP Code, US COPPA and FTC guidance, and the EU's Unfair Commercial Practices Directive all ban direct pressure on children to buy. Not legal advice; see [[Roblox Audience and Virality]].

**Can I give creators free game passes like free app keys?**
You can grant items in-game to a creator's account through your own code, and the same "payment in kind" labelling rule applies if they post about it. See [[Affiliate and Creator Partnerships]].

**Why does the same $1,000 of player spend pay so little on Roblox?**
Robux retail markup, Roblox's share and the DevEx conversion all come out. Roblox also provides servers, payments, moderation and the audience, so compare earnings per hour of work rather than per dollar spent.

**When can I cash out?**
Once you hold 30,000 earned Robux (about $114 at the standard rate) and meet DevEx eligibility, which needs a verified account in good standing (details **not re-checked**). Robux earned before 2025-09-05 cash out first at $0.0035.

**Should my next project be a Roblox game, a Steam game or another utility?**
Use the "Choosing what to build for money" table above. For steady income with low support, a utility; for a fast shot at a hit, Roblox; for a premium creative project, Steam. See [[Indie Desktop App Case Studies]] for realistic utility revenue.
**Does Epic really take nothing on small games?**
Per Epic's revenue-share page: developers keep 100% of the first $1M net revenue per product each calendar year on Epic-processed payments, then 88%. Purchases through your own in-game payment system pay Epic 0%. Read the current terms before release.

**Can my Discord bot take payments through my own website?**
Often yes for annual plans or web dashboards, but Discord's monetisation policy expects paid in-app capabilities to be offered through Premium Apps where available. Read the current policy, and see [[Discord Bot Monetisation and Growth]].

**Did Roblox cut the creator share on passes in 2026?**
No. The July 2026 change unified avatar-item splits (30% creator / 40% game owner in-game). Passes and developer products still pay 70% of Robux spent per the Creator Hub.

## Unverified / changes fast

- Roblox creator share on game passes/developer products (70% is long-standing, not re-checked), UGC splits, US 18+ exact rate, DevEx eligibility details, Creator Store paid-asset regions, retail Robux price per pack.
  - Update 2026-11-28: the US 18+ rate (0.0054 from 2026-06-08, R15 requirement) is now confirmed from Roblox's doc page.
- Epic Games Store terms (confirmed 2026-12-01; recheck yearly).
- Engine royalty terms.
- DevEx payout provider, FX handling and fees; US treaty withholding rate on each platform's payments.
- Update 2026-12-01: Epic's 100%-of-first-$1M programme **confirmed** on Epic's revenue-share page; Roblox 70% on passes/products **confirmed** on the Creator Hub monetisation page; avatar-item 30/40 split from 2026-07-14 per a Roblox DevForum post (read via search summary).
- Discord Premium Apps: fees per the Monetization Terms as captured in [[Discord Bot Monetisation and Growth]] (checked 2026-11-30): 6% processing, 15% Growth Tier until $1M, then 30%; first payout at $100.

## Real-world references

- [[Platform Policies and Guidelines Directory]]: Roblox Terms of Use, Community Standards and Steam rules in one place.
- [[Official Documentation Directory]]: Roblox Creator Hub and Steamworks docs.
- [[Architecture Case Studies - Games and Roblox]]: how successful Roblox and indie games are structured.
- [[Talks, Courses and Channels Worth Your Time]]: Roblox developer talks and indie game business channels.
- Roblox DevEx documentation: https://create.roblox.com/docs/production/monetization/developer-exchange
- Roblox US 18+ DevEx rate: https://create.roblox.com/docs/production/monetization/18-plus-devex-rate
- Roblox newsroom, 42% DevEx increase for US 18+: https://about.roblox.com/newsroom/2026/04/roblox-fuels-high-fidelity-games-over-18-players-increases-qualifying-devex-rate-42
- Steam refunds: https://store.steampowered.com/steam_refunds/

## Sources

- https://create.roblox.com/docs/production/monetization/developer-exchange — $0.0038/Robux, 30,000 minimum, older balances at $0.0035 (search summary, 2026-11).
- https://create.roblox.com/docs/en-us/production/monetization/18-plus-devex-rate — 18+ rate exists, figure not shown (search summary, 2026-11).
  - Re-checked 2026-11-28 (page fetched): 0.0054 per earned Robux from 2026-06-08; US players verified 18+; R15-only requirement.
- https://about.roblox.com/newsroom/2026/04/roblox-fuels-high-fidelity-games-over-18-players-increases-qualifying-devex-rate-42 — +42% DevEx for US 18+ (via [[Monetisation]], 2026-11).
- https://partner.steamgames.com/doc/gettingstarted/appfee — $100 per app (2026-11, earlier pass).
- https://partner.steamgames.com/doc/store/coming_soon — 2-week Coming Soon minimum (2026-11, earlier pass).
- https://store.steampowered.com/steam_refunds/ — 14 days / 2 hours (2026-11, earlier pass).
- https://itch.io/docs/creators/payments — payouts, default 10% (2026-11, earlier pass).
- https://polar.sh/docs/merchant-of-record/fees — fee maths (2026-11).
- https://store.epicgames.com/distribution/revenue-programs/revenue-share — 100% of first $1M per product per calendar year, then 88/12; own payment systems 0% (search summary, 2026-12-01).
- https://create.roblox.com/docs/monetize-experiences — 70% on own passes; 10% affiliate fee for others' passes sold in your experience (search summary, 2026-12-01).
- https://devforum.roblox.com/t/building-stronger-protections-and-a-more-consistent-marketplace-unifying-2d-and-3d-avatar-item-publishing/4722717 — avatar items 30% creator / 40% game owner from 2026-07-14 (search summary, 2026-12-01).
- https://support-dev.discord.com/hc/da/articles/17299902720919 — Premium Apps 85% to developers, US/UK/EU developers (search summary, 2026-12-01).

## Related

- [[Selling Apps MOC]]
- [[Monetisation]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[Publishing Indie Games]]
- [[Marketing an Indie Game]]
- [[Payment Providers Compared - Fees Table]]
- [[UK Tax and Business Basics for Selling Software]]
- [[Roblox Audience and Virality]]
- [[Discord Bot Monetisation and Growth]]
- [[Free vs Pro Feature Splits]]
- [[Pricing Models for Desktop Utilities]]
