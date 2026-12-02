---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, distribution]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Where a solo Windows (and Mac) developer can sell in late 2026 — Paddle, Polar, Stripe Managed Payments, Gumroad, FastSpring, Creem, Dodo, Stripe direct, Microsoft Store, Steam, itch.io, Mac App Store, Setapp, winget — with fees, payout timing, refunds, worked £5/£15/£30 maths with US and EU buyer equivalents, step-by-step setup for each, and the Lemon Squeezy shutdown (payments stop 2027-03-31)."
use-when: ["setting up checkout for a paid desktop app", "deciding between Steam, Microsoft Store and your own site", "submitting to Paddle domain review or Polar account review", "turning on Stripe Managed Payments", "migrating off Lemon Squeezy"]
stack: [windows, paddle, polar, stripe, steam, microsoft-store, itchio]
level: intermediate
---

# Where to Sell Desktop Software

> [!summary] TL;DR
> - **Lemon Squeezy is closing**: no new stores since **2026-11-16**, no payments after **2027-03-31**. Its official path is **Stripe Managed Payments**. Licence keys and affiliates don't migrate automatically.
> - **Own site + merchant of record** for most products: Polar (5% + 50¢, +1.5% non-US cards, built-in keys, fast payouts), Paddle (5% + 50¢, monthly payouts, sub-$10 needs bespoke pricing), Stripe MP (processing + 3.5%, +0.7% subs), Creem (3.9% + 40¢) or Dodo (4% + 40¢ + surcharges). Gumroad (10% + 50¢) is quickest but dearest.
> - **Steam** is the best paid channel for **gaming utilities** (Player Tools category): $100 per app, 30% cut, 14-day/2-hour refunds.
> - **Microsoft Store** is free to join and takes **0% from non-game apps that use their own commerce** → list a free/Freemium build there for trust and updates.
> - At **£30** every MoR leaves you 86–93% of the net price; at **£5** the fixed fee eats 15–21%.
> - **Own your licence system and customer list** so you can switch provider without re-keying anyone.

## Use this note when

- You're choosing channels for a desktop app and need setup steps, not just fees.
- You're about to go through an MoR's account review.
- You're on Lemon Squeezy and need a migration plan.

Read instead:
- One big fees table for every provider and store, with $20 worked maths → [[Payment Providers Compared - Fees Table]].
- Tax mechanics (MoR vs processor, OSS, US nexus) → [[VAT and Sales Tax for Software Sellers]].
- Licence keys and the activation server → [[Licensing and Anti-Piracy]].
- Mobile app store economics → [[Monetisation and Payments]].
- Refund and dispute handling → [[Customer Support and Refunds Playbook]].
- Games and Roblox → [[Selling Games and Roblox Items vs Selling Apps]].

> Fees were re-checked on official pages on 2026-11-27. They change often, so check the provider's pricing page again before you commit. **Not legal or tax advice.**

## The big news (Nov 2026): Lemon Squeezy is closing

- Lemon Squeezy **closed new store sign-ups (2026-11-16)** and **stops processing payments, including subscription renewals, on 2027-03-31**, with no extensions. Its own blog and pricing page carry the shutdown banner and point to Stripe.
- Stripe is moving sellers to **Stripe Managed Payments** (Stripe's own merchant of record). Lemon Squeezy's post says Managed Payments supports merchants in 35+ countries and runs a waitlist for early access.
- Third-party sources (checkoutpage.com, Dodo Payments, techstartups, mjtsai) agree that:
  - a migration tool opens **2026-12-02**;
  - it copies products, customers and most card subscriptions;
  - migration can take **up to 8 weeks**, so start **by mid-January 2027**;
  - migrated sellers get a **1.5% promo rate (plus processing) until 2027-12-01**, then the normal 3.5%.
  *These four points are not on Stripe's or Lemon Squeezy's own pages that I could read: treat as **unverified**.*
- **Licence keys and affiliates do not move automatically**, and Managed Payments has no affiliate features. The community fix: export keys through the LS API, import the same keys into a new licensing service (your own server or Keygen), link subscriptions, and ship an app update that validates against the new service **before** the cutoff.
- Lesson: **own your licence system and customer list**, so you can change payment provider without re-keying anyone.

### Lemon Squeezy migration checklist

- [ ] Export customers, orders, subscriptions and licence keys (CSV + API) now
- [ ] Choose the new MoR (Stripe MP for the official tool, or Polar/Paddle/Creem/Dodo)
- [ ] Stand up your own licence validation (see [[Licensing and Anti-Piracy]]) and import existing keys **unchanged**
- [ ] Ship an app update that accepts both old LS validation and the new service
- [ ] Recreate discount codes and affiliate tracking elsewhere
- [ ] Email customers: what changes on their statement, how to manage subscriptions
- [ ] Finish before mid-January 2027 to leave the 8-week buffer before 2027-03-31

## Channel overview (verified 2026-11-27)

| Channel | Seller of record (tax) | Fee | Payout | Refunds |
|---|---|---|---|---|
| Own site + **Paddle** | Paddle (MoR) | **5% + 50¢ per checkout transaction**, no monthly fee. Under-$10 products: "contact us for bespoke pricing" | **Monthly.** Balance above your threshold (min **$100 / £100 / €100**, you can set it up to $100k) is converted on the 1st and sent between the 2nd and 15th. Wire or Payoneer. No Paddle payout fee in most countries; some countries pay a $15 SWIFT fee | Paddle handles buyer refunds. Its consumer terms give EU/UK buyers a 14-day withdrawal right, lost once they start downloading or using the product after agreeing to immediate supply |
| Own site + **Stripe Managed Payments** | Stripe; the buyer sees **Onelink** as merchant of record | Normal Stripe processing for your country **+ 3.5%** on the full amount **including VAT/sales tax**. **+0.7%** Billing fee on subscription payments only. No currency-conversion fee (Adaptive Pricing is always on). Disputes: $15 per dispute received (per the FAQ); Stripe covers the evidence fee when it fights the dispute | Your normal Stripe payout schedule (rolling, weekly or monthly) | You or Stripe can refund. Stripe may refund within **60 days** to head off chargebacks, and may refund on its own if you don't answer a support escalation within **48 hours**. In some places the tax portion of a refund still comes out of your balance |
| Own site + **Polar** | Polar (MoR) | Starter free, **5% + 50¢**; Pro $20/mo, 3.8% + 40¢; Growth $100/mo, 3.6% + 35¢; Scale $400/mo, 3.4% + 30¢. Early Member orgs (created before 2026-05-27): 4% + 40¢ + 0.5% on subscriptions. **+1.5% for non-US cards.** **$15 per dispute**, win or lose. All fees are on the tax-inclusive total | Manual withdrawal (once per 24 h) to a Stripe Connect Express account, then **4–7 business days** to your bank. New sales held **7 days** (orgs created from 2026-05-12). Minimum **£15** for GBP accounts, $10 for USD. Payout fee 0.25% + 25¢; cross-border 0.25% for UK/euro accounts; $2 "active account" fee if you haven't been paid in 30 days | You refund from the dashboard or API, and **fees are not returned**. Polar may refund some orders itself within 60 days to stop chargebacks, even if your policy is "no refunds". For one-time purchases you choose whether a refund revokes the licence (`revoke_benefits`) |
| Own site + **Creem** | Creem (MoR) | **3.9% + 40¢**, no monthly or setup fee; page says "no international card fees" | Payout fee reported by a third party as 1% (min $7) — **unverified** | Creem says it handles refunds and chargebacks; fees not stated |
| Own site + **Dodo Payments** | Dodo (MoR) | **4% + 40¢** US domestic; **+1.5%** non-US cards; **+0.5%** subscriptions; **$30** per dispute; **$1** per refund | Standard payouts free per table, FAQ says $5 under $1,000; $25 SWIFT for non-US businesses | Licence keys included |
| Own site + **Gumroad** | Gumroad (MoR since 2025-01-01) | **10% + 50¢** on sales through your profile or direct links; **30%** for sales via the Discover marketplace | Help centre: **$100 minimum balance**; you choose daily, weekly, monthly or quarterly; Friday for PayPal / own Stripe, Thursday for US banks. PayPal payouts 2%, instant payouts 3% | Help pages conflict on whether processor fees come back on a refund. *Partly unverified* |
| Own site + **FastSpring** | FastSpring (MoR) | **No published rate.** Quote only; fees "vary depending on the transaction volume"; no minimum volume | Not published | Not published |
| Own site + **Stripe direct** | **You** | Depends on your Stripe account's country. **UK:** **1.5% + 20p** standard UK cards, 2.5% + 20p EEA, 3.15% + 20p international, **+2%** if currency conversion is needed, **£20 per dispute**. **US:** 2.9% + 30¢ domestic cards, +1.5% international, +1% conversion, $15 per dispute. **EU (e.g. Germany):** from 1.5% + €0.25 standard EEA cards, higher for international (US/EU rates **not re-checked**). Original fees not returned on refunds | Rolling, weekly or monthly | You handle all of it. You also register for, collect and file VAT/sales tax yourself (see tax note) |
| **Microsoft Store** | Microsoft, when you use its commerce | Registration free (individuals since Sept 2025, companies since May 2026). **15% apps / 12% games** on Microsoft commerce; **you keep 100% for non-game apps using your own commerce** | Not captured | Microsoft handles transaction support when you use its commerce |
| **Steam** | Valve | **$100 per app**, not refundable, paid back once the app reaches $1,000 adjusted gross revenue. 30% cut (25% above $10M, 20% above $50M) | Monthly by EFT, about **30 days after month end** (February sales paid end of March), and only if the month's sales passed **$100** | Steam refunds within **14 days** if used **under 2 hours**; this covers software |
| **itch.io** | itch.io in "Collected by itch.io, paid later" mode (it handles EU VAT); you in "Direct to you" mode | **Open revenue sharing: the default is 10%**, and you can set anything from 0% to 100%. Plus PayPal/Stripe processing of 2.9% + 30¢ | You request payouts; funds available 7 days after purchase; $5 minimum; staff review usually takes 10–14 days; one-off $3 tax-identity check | itch.io issues refunds for you in both modes; already-paid refunds come off a later payout |
| **Mac App Store** | Apple | **15%** under the Small Business Program (≤ $1M proceeds/yr, must enrol); 30% standard | Apple's schedule (**not researched**) | Apple handles refunds |
| **Setapp** (Mac) | Setapp | Developer pool = **70%** of membership revenue split by usage; **+20%** partner fee if you bring the user | Monthly (**not researched**) | Setapp |
| **winget** manifest | n/a (discovery only) | Free | n/a | n/a |

## Worked fee examples at £5 / £15 / £30

Assumptions (change them to your own):
- A **UK buyer**, price shown **including 20% UK VAT**, so VAT is 1/6 of the price.
- **$1 = £0.75** for the fixed US-dollar fees (50¢ ≈ 38p; 40¢ ≈ 30p). Use the real rate on the day.
- Fees are taken on the **tax-inclusive** amount. Polar and Stripe MP say so outright. For Paddle, Gumroad, Creem, Dodo and Steam the exact base isn't stated, so this is an assumption here. For Steam and Microsoft I assume the % cut is taken after VAT.
- Stripe MP assumes UK standard card processing (1.5% + 20p), because Stripe only says processing "varies by merchant country".
- Polar and Dodo add 1.5% because a UK card is non-US.
- Ignores payout/FX fees, which are small.

| You set the price at | £5.00 | £15.00 | £30.00 |
|---|---|---|---|
| VAT inside it (to the MoR/store) | £0.83 | £2.50 | £5.00 |
| Net of VAT | £4.17 | £12.50 | £25.00 |
| **Paddle** 5% + 38p | fee £0.63, **you keep ~£3.54** (and sub-$10 needs custom pricing) | fee £1.13, **~£11.38** | fee £1.88, **~£23.13** |
| **Polar Starter** 5% + 38p + 1.5% non-US card | fee £0.70, **~£3.47** | fee £1.35, **~£11.15** | fee £2.33, **~£22.68** |
| **Creem** 3.9% + 30p | fee £0.50, **~£3.67** | fee £0.89, **~£11.61** | fee £1.47, **~£23.53** |
| **Dodo** 4% + 30p + 1.5% non-US card | fee £0.58, **~£3.59** | fee £1.13, **~£11.37** | fee £1.95, **~£23.05** |
| **Stripe MP** 1.5% + 20p + 3.5% | fee £0.45, **~£3.72** | fee £0.95, **~£11.55** | fee £1.70, **~£23.30** |
| **Gumroad** direct 10% + 38p | fee £0.88, **~£3.29** | fee £1.88, **~£10.63** | fee £3.38, **~£21.63** |
| **Steam** 30% of net | **~£2.92** | **~£8.75** | **~£17.50** |
| **MS Store**, MS commerce 15% of net | **~£3.54** | **~£10.63** | **~£21.25** |
| **Stripe direct** + Stripe Tax 0.5% (you file VAT) | fee £0.30, **~£3.87** | fee £0.50, **~£12.00** | fee £0.80, **~£24.20** |

How to read it:
- At **£5**, the fixed 30–50¢ part is the problem: Paddle/Polar/Gumroad take 15–21% of the net. Steam takes more, but it brings the buyers.
- At **£30**, every MoR leaves you roughly 86–94% of the net, and the gap to Steam is about £4–6 a sale.
- A **US buyer** usually pays no tax at checkout on many digital goods (it depends on the state), and Polar/Dodo add no 1.5% surcharge for US cards, so you keep more per sale in USD.
- Stripe direct looks cheapest, but you carry EU VAT registration from the first EU sale (and US state sales tax once you cross a state's threshold), plus filing time. If you're **not VAT-registered at home** (UK under £90k; EU under your country's threshold) you don't add domestic VAT to home sales at all, which changes the maths. Ask an accountant.

The same three price points for buyers elsewhere, through **Paddle** (5% + 50¢ ≈ €0.46), as a quick comparison:

| Buyer | Low | Mid | High |
|---|---|---|---|
| **US** (sticker excludes sales tax) | $6 → **~$5.20** | $19 → **~$17.55** | $38 → **~$35.60** |
| **Germany** (19% VAT inside the sticker) | €6 → **~€4.28** | €17 → **~€12.98** | €35 → **~€27.20** |
| **UK** (20% VAT inside, from the table above) | £5 → **~£3.54** | £15 → **~£11.38** | £30 → **~£23.13** |

## Setup guides

### Paddle (Billing)

1. Sign up at paddle.com and make a **sandbox** account at the same time. Sandbox domains are approved automatically; live domains are not.
2. Get the **website ready for domain review**. Paddle wants a live HTTPS site with a clear product description, a pricing page (a screenshot is fine before launch), and **Terms and Conditions, Refund Policy and Privacy Policy** linked from the navigation, with the Terms naming you or your company. Submit only domains for the product you sell through Paddle.
3. Submit the domain under **My account → Settings → Website approval**. Live checkout won't run until it's approved. Paddle may ask for proof that you own the product, or a 3-month processing statement (new businesses are allowed for).
4. Under **Catalog**, create a Product and a Price. If you sell **under $10**, ask about bespoke pricing first.
5. Add **Paddle.js** to your site and open the overlay or inline checkout with your client-side token and price ID.
6. **Notifications:** add a webhook destination for `transaction.completed` (the event that carries everything you need to grant access). Add subscription events if you sell subscriptions.
7. **Verify every webhook.** The `Paddle-Signature` header looks like `ts=…;h1=…`. Compute HMAC-SHA256 over `ts + ":" + raw body` with that destination's secret, compare it with `h1` in constant time, and reject anything older than the tolerance (5 seconds by default; the SDKs check this for you). C# code is in [[Licensing and Anti-Piracy]].
8. **Paddle Billing has no built-in licence keys**, so issue your own on `transaction.completed` (self-hosted signed licence or Keygen). Third parties such as Cryptlex sell Paddle integrations.
9. Set the **payout threshold** and bank details (wire or Payoneer). Remember payouts are monthly.

### Polar

1. Create an organisation at polar.sh. Build in the **sandbox** first; Polar says not to test with real cards in live mode.
2. Create a **Product** (one-time or subscription) and attach a **License Keys benefit**. Options: prefix, expiry (`ttl` + `day|month|year`, only for one-time purchases), **activation limit**, usage limit, and whether customers can deactivate devices themselves in the portal.
3. Choose checkout: **Checkout Links** (no code) or the API plus webhooks.
4. Webhooks you'll want: `order.paid`, `order.refunded`, `refund.created`, `subscription.canceled`, `subscription.revoked`, `benefit_grant.created`, `benefit_grant.revoked`. Polar follows **Standard Webhooks** (`webhook-id`, `webhook-timestamp`, `webhook-signature` = `v1,` + base64 HMAC-SHA256 of `id.timestamp.body`). Your endpoint must return 2xx within **10 s**. Failed deliveries are retried up to 10 times, and the endpoint is disabled after 10 consecutive failures.
5. Fill in everything under **Finance → Account**: at least one product, a checkout setup, owner identity verification, a payout account, a product description, a reachable website and a verified support email. Then **Submit for review**. An automated Acceptable Use check takes about 1–2 minutes; a manual review may follow, and human appeals take 1–2 business days.
6. Keep your chargeback rate under Polar's **0.4%** target, and reply within **48 h** to support threads Polar adds you to.
7. In the app, call the public **activate / validate** endpoints (see [[Licensing and Anti-Piracy]]).

### Stripe Managed Payments

1. Check you're eligible. Supported business locations include **GB and US** (plus CA, most of the EU/EEA, CH, NO, AU, HK, JP, SG), and Stripe runs an eligibility review. It covers **direct integrations only**: no Connect platforms or Express accounts.
2. The product must be **digital and fully automated**: software, games, digital media or courses. Human-delivered services (consulting, tech support) don't qualify. You must hold the rights to it and sell directly, not through a marketplace.
3. Turn on Managed Payments under **Dashboard → Settings → Managed Payments**. Use API version `2025-03-31.basil` or later.
4. Create the Product with an **eligible tax code**. For a downloadable Windows utility that's likely `txcd_10202000` (Downloadable Software, personal use) or `txcd_10202003` (business use). For a game-adjacent product it's one of the `txcd_10201…` video-game codes. Pick carefully, because it drives US tax.
5. Create a Checkout Session with `managed_payments[enabled]=true` (`mode=payment` for one-time, `mode=subscription` for subscriptions), or use a **Payment Link**. You can't use Elements, custom domains, or subscriptions created outside Checkout/Payment Links.
6. Fulfil on the `checkout.session.completed` webhook. Don't rely on the success page.
7. What the buyer sees: receipts come from Onelink, the card statement reads `LINK.COM* <your descriptor>`, and they manage orders at link.com. Keep your **support email** in the Dashboard up to date, because that's where escalations go.
8. Customers can buy from 195+ countries. Exceptions include China, Russia, Iran, Cuba, North Korea and Syria.
9. Managed Payments has **no licence keys and no affiliate features**: bring your own.

### Creem and Dodo Payments (newer MoRs)

1. Both market themselves as cheaper Paddle/Lemon Squeezy alternatives. Most comparison articles about them are written by them or by competitors, so read their own pricing and terms pages.
2. Check the acceptable-use policy covers Windows utilities (and that "gaming tools" aren't lumped in with cheats).
3. Build in test mode, wire webhooks to your licence server exactly as for Polar/Paddle (verify signatures, handle refunds and disputes).
4. Dodo includes licence keys; still keep your own licence records so you can switch later.
5. Check payout fees and minimums for a UK bank account before going live.

### Gumroad

1. Create an account and a **Digital product**. Upload the installer, or link to it from the receipt.
2. Turn on **license keys** for the product. The verify API is `POST https://api.gumroad.com/v2/licenses/verify` with `product_id` and `license_key`. It **counts a use on every call** unless you pass `increment_uses_count=false`, so count once on activation and use `false` for later checks (this is from third-party mirrors of Gumroad's docs, so check the official docs).
3. Set payout method and frequency (minimum $100).
4. Turn Discover on only if you're happy paying 30% on those sales.

### Microsoft Store

1. **Choose the right account type.** Microsoft's guidance: an **individual** account is for people whose Store distribution is *not* part of a business, trade or profession (hobbyists, personal projects). If you're selling commercially, Microsoft points you to a **company** account, which has been free since May 2026. Individuals register at storedeveloper.microsoft.com (ID + selfie check). Your country can't be changed later.
2. **Reserve the name** (Partner Center → Apps and games → New product → MSIX, or EXE/MSI). A reservation lasts up to 3 months before you publish.
3. Pick a **package type**:
   - **MSIX**: Microsoft hosts and signs it for free, delivers updates, and you can use Store commerce.
   - **MSI/EXE**: you host a versioned HTTPS installer that doesn't change, it must **install silently** and be **offline**, and you must Authenticode-sign it yourself with a CA-trusted cert.
4. Fill in the submission: **Availability** (markets, discoverability, pricing Free/Paid/Freemium/Subscription), **Properties** (category; a privacy policy URL if the app touches personal data), **Age ratings** (IARC questionnaire), **Packages** (URL, architecture, silent-install switch, language), **Store listing** (description up to 10,000 chars, 1–10 screenshots, 1:1 box art, up to 7 keywords, licence terms).
5. Certification can take **up to 3 business days**. Once published, the listing usually appears within about 15 minutes.
6. Practical play: list the **free/Freemium build** and unlock Pro with your own licence bought through your MoR. That's 0% to Microsoft for a non-game app, and you get Store trust, no SmartScreen friction (MSIX), and automatic updates.

### Steam (software)

1. **Check the category.** Steam takes non-game software only if it fits one of: Animation & Modeling, Audio/Video Production, Design & Illustration, Photo Editing, Educational & Tutorials, Finance & Accounting, **Player Tools**, or SteamVR Tools. It doesn't take ad-funded apps or crypto/NFT apps. Gaming tray tools (**FPS overlays, audio switchers, capture tools, crosshair tools**) fit Player Tools. Notes apps, security apps and most general productivity tools don't obviously fit.
2. Join Steamworks: sign the agreements, then complete **bank, tax and identity** verification. Pay the **$100 Steam Direct fee** for the app.
3. Download the SDK, set up depots, and upload a build with SteamPipe.
4. Build the store page (capsules, screenshots, trailer, description). Submit it for review at least **7 business days** before you want it live.
5. A **Coming Soon page must be live for at least 2 weeks** before release. Collect wishlists during that time.
6. Valve reviews the store page, pricing and build before release.
7. Set any **launch discount** in advance (10–40%, 7–14 days; see [[Pricing Models for Desktop Utilities]]).
8. **Steam keys** for selling elsewhere: Steam buyers must not get a worse deal than key buyers. New developers wait 3 weeks after creating an AppID before they can request keys. Up to 5,000 release keys at launch, more case by case. Giveaways of 100+ keys need Valve's OK.
9. A wait between paying the fee and releasing is widely reported (30 days in some sources, 21 days in the vault's [[Publishing Indie Games]] note). *Unverified: not on the fee or review pages I read.*

### itch.io

1. In Seller settings, pick **"Collected by itch.io, paid later"** so itch handles EU VAT, set your revenue share (default 10%), and complete the tax interview ($3 identity check).
2. Upload the build (the `butler` CLI pushes from CI). Use pay-what-you-want with a minimum, or a fixed price.
3. Request payouts about monthly (no more than 3 in progress at once).

### Mac App Store and Setapp (if you build for Mac)

1. Mac App Store: join the Apple Developer Program, enrol in the **Small Business Program** (15% instead of 30% while proceeds stay ≤ $1M/yr), and expect sandboxing rules that block some system utilities.
2. Many Mac indies sell direct via Paddle alongside the Store (Rectangle Pro is sold via Paddle).
3. Setapp pays from a shared pool (70% of membership revenue, split by usage, +20% if you referred the user). CleanShot X is in Setapp as well as sold direct.

### winget

1. Fork `microsoft/winget-pkgs`, add a manifest for your signed installer (or use `wingetcreate`), open a PR.
2. Free discovery for power users: `winget install YourPublisher.YourApp`.

## Steam for software: why it matters for gaming utilities

- The buyers are already in the Steam client, Workshop and overlay features exist, and the "Utilities" genre is browsable.
- Examples: Lossless Scaling (£5.89, about 17k English reviews, 93% positive); Wallpaper Engine (£4.49, about 236k English reviews, 97%); DisplayFusion Pro ($39.99 lifetime Steam licence); ShareX (free, about 2.8k English reviews). See [[Indie Desktop App Case Studies]].

## Decision guide

| Product | Channels | Why |
|---|---|---|
| **Gaming utility (FPS overlay, audio switcher)** | Steam first (audience) + own site via MoR + free Microsoft Store listing | Price low, $5–10, like Lossless Scaling and Wallpaper Engine |
| **Notes, sync or security app** | Own site + MoR (Paddle/Polar/Stripe MP) + free tier in the Microsoft Store | Steam is a poor fit; trust matters most (security products: [[Selling a Security App]]) |
| **Browser extension** | Chrome Web Store / Firefox Add-ons listing (free) + own site + MoR for Pro | The stores no longer process payments for extensions; sell the upgrade yourself |
| **Discord bot** | Own site + MoR or Discord's own premium apps (where available) | Bill per server; uptime costs money every month |
| **Productivity tool** | Own site + MoR, a Store listing, winget | Higher price, search-driven |
| **Mac utility** | Own site via Paddle + Mac App Store (Small Business 15%) and/or Setapp | Sandbox limits; Setapp for steady usage-based income |
| **Game** | Steam + itch.io | See [[Selling Games and Roblox Items vs Selling Apps]] |

MoR choice for a solo dev (any region; all of these accept UK, US and EU sellers, but check your country's eligibility):
- **Polar** suits developers who want built-in licence keys and fast payouts.
- **Paddle** suits higher-priced products where monthly payouts are fine; long track record.
- **Stripe MP** suits you if you already use Stripe or are migrating from Lemon Squeezy.
- **Creem / Dodo** are cheaper on paper; check terms, payouts and support first.
- **Gumroad** is the fastest to set up but the most expensive.

Small and selling worldwide? An MoR is nearly always worth its 3–5 points. UK and non-EU sellers owe EU digital VAT from the first EU consumer sale; EU sellers owe other countries' VAT once cross-border sales pass €10,000; US sellers face state sales tax thresholds; and the MoR takes all of that off you.

## Worked example

An example channel plan for two sample products, using the shared fact-sheet figures checked 2026-11-28. This uses **£1 = $1.27** (so 50¢ ≈ £0.39), a slightly different assumption from the £5/£15/£30 table above ($1 = £0.75 ≈ £1 = $1.33); the differences are a penny or two. Paddle's % applies to the checkout total; confirm in your payout report. Not tax advice.

**FPS-overlay tray tool: Free + Pro £5.99 / $6.99 / €6.99 one-time (own site) / $6.99 (Steam, Player Tools)**

| Channel | Buyer | Buyer pays | Fees and tax | You receive | Share of sticker |
|---|---|---|---|---|---|
| Own site, **Paddle** | UK | £5.99 | VAT £1.00; Paddle 5% £0.30 + 50¢ ≈ £0.39 | **≈ £4.30** | 71.8% |
| Own site, **Paddle** | Germany | €6.99 | VAT €1.12 (19%); Paddle 5% €0.35 + ≈ €0.46 | **≈ €5.06 ≈ £4.32** | 72.4% |
| Own site, **Polar Starter** | US | $6.99 | 5% $0.35 + $0.50 (non-US card would add 1.5%) | **$6.14 ≈ £4.83** | 87.8% |
| **Steam** | US (no sales tax in that state) | $6.99 | 30% $2.10 | **$4.89 ≈ £3.85** | 70% |
| **Microsoft Store** free listing, Pro via your MoR | UK | £5.99 at your checkout | Microsoft 0% (own commerce, non-game app) + Paddle as above | **≈ £4.30** | 71.8% |

Notes:
- Paddle's page says to **contact them for bespoke pricing under $10**; £5.99 ≈ $7.61, so get Paddle's quote in writing before launch. If the quote is poor, Polar is the obvious fallback for the direct channel.
- The Steam app fee is $100 (≈ £79), recouped once the app reaches $1,000 adjusted gross. At $4.89 per sale that's about **21 sales** to earn back the fee in payout terms.
- Steam pays monthly, about 30 days after month end, only once the month passes $100. Paddle pays monthly (minimum £100 threshold). Polar lets you withdraw daily once sales clear the 7-day hold.

**Notes app with cloud sync: Pro £24.99 / $29.99 / €27.99 a year or £59 lifetime; Business £3 per user per month ex VAT (own site only, plus a free Microsoft Store listing)**

| Plan | VAT / sales tax | Paddle fee | You receive |
|---|---|---|---|
| Pro yearly £24.99 (UK) | £4.17 | £1.25 + £0.39 = £1.64 | **≈ £19.18 per renewal** |
| Pro yearly $29.99 (US) | Sales tax added on top where due | $1.50 + $0.50 = $2.00 | **≈ $27.99 ≈ £22.04** |
| Pro yearly €27.99 (Germany) | €4.47 | €1.40 + €0.46 = €1.86 | **≈ €21.66 ≈ £18.51** |
| Lifetime £59 (UK) | £9.83 | £2.95 + £0.39 = £3.34 | **≈ £45.83** |
| Business, 10 seats yearly (£360 ex VAT, £432 inc. UK VAT) | £72 | 5% of £432 = £21.60 + £0.39 | **≈ £338** |

Steam doesn't fit a notes app (no matching software category), so the Store listing and your own site carry it.

**If you used Stripe directly instead of an MoR (UK seller, UK buyer, £24.99):** 1.5% + 20p = £0.57, leaving £24.42 before VAT. If you're not VAT-registered (under £90,000 rolling 12 months) you don't add UK VAT, but **every EU consumer sale needs EU VAT from the first sale** (non-Union OSS), and from **2027-01-01 California and Colorado tax downloaded software and SaaS**, so selling direct worldwide means tax registrations you don't have with an MoR. A dispute costs £20, plus another £20 if you respond (refunded if you win). A US seller on Stripe direct (2.9% + 30¢ on $29.99 ≈ $1.17) avoids VAT at home but has the same EU VAT duty and state sales-tax thresholds; an EU seller charges its own VAT at home and OSS VAT elsewhere in the EU. See [[VAT and Sales Tax for Software Sellers]] and [[US Sales Tax Deep Dive for Selling Direct]].

**What to put aside** (not tax advice): it depends on where you live. **UK:** a basic-rate sole trader in England pays about 26% of profit (20% income tax + 6% Class 4); if 300 tray-tool sales at ≈ £4.30 bring in £1,290 in 2026/27, that's over the £1,000 trading allowance (your accountant may count the gross before fees), so register for Self Assessment by 5 October 2027; the allowance rises to £3,000 from 2027-04-06 ([[UK Tax and Business Basics for Selling Software]]). **US:** the same ≈ $1,640 means filing Schedule C/SE (over $400 of net earnings) and setting aside roughly 25–30%. **EU:** register the business under your country's rules and ask a local accountant about income tax and social contributions.

## Channel map for non-desktop products (added 2026-12-01)

The rest of this note is about desktop software. If the product is something else, the channel answer changes:

| Product | Primary channel | Fee (2026-12-01) | Secondary channel | Read |
|---|---|---|---|---|
| Discord bot premium | Discord Premium Apps (in-client) | 6% processing, then 15% platform fee (30% above $1M) | Website + MoR for annual and multi-server plans | [[Discord Bot Monetisation and Growth]] |
| Roblox experience | Roblox passes, developer products, subscriptions | 70% of Robux to you on passes/products; DevEx $0.0038 per earned Robux | None for in-game items (off-platform sales forbidden) | [[Selling Games and Roblox Items vs Selling Apps]] |
| Indie PC game | Steam | 30% (lower above $10M/$50M) | Epic (100% to $1M per product per year, then 88/12), itch.io, GOG | [[Publishing Indie Games]] |
| Mobile app | App Store / Google Play | Apple 15% SBP; Google Play subs 10% service + 5% Play billing (US/UK/EEA) | Web checkout where allowed | [[Mobile Companion App Selling Tied to a Desktop Licence]] |
| Web/SaaS | Own site + MoR | ~3.9–5% + fixed fee | Marketplaces (e.g. integrations directories) | [[Payment Providers Compared - Fees Table]] |
| Browser extension | Own site + MoR (stores don't take payments) | MoR fee | — | [[Free vs Pro Feature Splits]] |

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Recommending Lemon Squeezy | Closed to new stores 2026-11-16; payments stop 2027-03-31 |
| Ignoring Steam for gaming utilities | Player Tools on Steam is often the biggest channel for gaming tools |
| Listing on the Microsoft Store with Store commerce for a non-game app | Own commerce = 0% to Microsoft for non-game apps |
| Charging Steam buyers more than direct buyers with a big gap | Keep prices roughly aligned; Steam key rules require it |
| Assuming one channel for every product type | Use the channel map above |
| Picking an MoR only on headline % | Compare at your real price, including fixed fees, surcharges, payouts and keys |

## What great looks like

A channel decision is good enough when:
- [ ] It names the seller of record per channel and what that means for tax (UK/EU/US).
- [ ] Fees are modelled at the product's real prices (e.g. £5 / £15 / £30) per channel.
- [ ] Licensing works across channels (one licence format, Steam ownership checks where relevant).
- [ ] It includes a fallback if a provider closes (own licence DB, customer export).
- [ ] Platform rules (Steam category fit, Store commerce, Discord policy, Roblox terms) are checked.

## Pitfalls

| Mistake | Fix |
|---|---|
| Starting on Lemon Squeezy now | It's closed to new stores; pick another MoR |
| Licence keys only inside the MoR | Keep your own licence DB; import keys unchanged when you switch |
| Submitting to Paddle before legal pages exist | Terms, Refund Policy, Privacy Policy in the nav, naming you |
| Testing with real cards in live mode | Use each provider's sandbox |
| Fulfilling on the success page | Fulfil on the signed webhook only |
| Ignoring MoR escalations | Reply within 48 h; Stripe MP may refund without you |
| Individual Microsoft Store account for a business | Company account is free since May 2026 |
| Listing a non-gaming app (notes, security, general productivity) on Steam | Doesn't fit Steam's software categories |
| Unsigned MSI/EXE on the Store | Store requires Authenticode signing with a CA-trusted cert for MSI/EXE |
| Choosing on headline % alone | Check fixed fee, payout speed, refunds, disputes, licence features |

## Checklist

- [ ] MoR chosen and account review passed
- [ ] Legal pages live and linked ([[Legal and Ops for Indie Software]])
- [ ] Webhooks verified, idempotent, wired to licences
- [ ] Refund and dispute events revoke licences
- [ ] Microsoft Store listing reserved (company account if commercial)
- [ ] Steam: category fits, fee paid, Coming Soon page live 2+ weeks, launch discount set
- [ ] winget manifest submitted
- [ ] Customer and key export tested (exit plan)

## FAQ

**Which merchant of record should a £5.99 / $6.99 tool use?**
Ask Paddle for its sub-$10 quote first; if it isn't close to 5% + 50¢, use Polar (5% + 50¢, +1.5% non-US cards, built-in licence keys). Either way keep your own licence records so you can switch ([[Licensing and Anti-Piracy]]).

**Is Lemon Squeezy still an option?**
No. It stopped new sign-ups on 2026-11-16 and stops all payments on 2027-03-31. Existing sellers should migrate now; licence keys and affiliates don't move automatically.

**Steam or my own site for a gaming tray tool?**
Both. Steam brings the gaming audience (Player Tools category) at a 30% cut; your own site keeps about 72% via Paddle and owns the customer email. A free Microsoft Store listing adds trust and automatic updates at 0% to Microsoft.

**Can I list a notes or security app on Steam?**
It doesn't fit Steam's non-game software categories, so expect rejection. Sell it on your own site with an MoR, list a free build on the Microsoft Store and add a winget manifest.

**Do I need a company Microsoft Store account?**
If selling software is a business for you, Microsoft points you to a company account, which has been free since May 2026. Individual accounts are for non-commercial publishing.

**When do I get paid?**
Paddle monthly (threshold from £100), Steam about 30 days after month end (once the month passes $100), Polar on request after a 7-day hold, Stripe on your rolling schedule. Plan cash flow around the slowest one.

**Do I have to register for VAT if I use an MoR?**
Not for the MoR's sales: the MoR is the seller and accounts for VAT and sales tax. You only look at home VAT registration if your own taxable supplies pass your country's threshold (UK £90,000 in a rolling 12 months; EU thresholds vary; the US has no VAT), and an accountant should confirm how MoR income counts. Not tax advice; see [[VAT and Sales Tax for Software Sellers]].

**Does the payment provider cover data-protection registration for me?**
No. In the UK the ICO fee is yours, not the provider's: most UK businesses processing personal data (customer emails, licence records) pay it; tier 1 is £52 a year for turnover up to £632,000 or up to 10 staff. The US and most EU countries have no equivalent fee, though GDPR (EU) and state privacy laws (US) still apply. Not legal advice; see [[Legal and Ops for Indie Software]].
**Where should a Discord bot sell premium?**
Discord Premium Apps for in-client monthly purchases, plus a website MoR checkout for annual and multi-server plans, both feeding one entitlement table. See [[Discord Bot Monetisation and Growth]].

## Unverified / changes fast

- Lemon Squeezy migration tool date, 8-week duration, 1.5% promo for migrated stores (third-party only).
- Steam wait between fee payment and release (21 or 30 days).
- Gumroad refund-fee handling; Gumroad verify-API details (third-party mirror).
- Creem payout fee; Dodo payout fee contradiction.
- Microsoft Store payout timing; Mac App Store and Setapp payout timing.
- FastSpring rates are genuinely unpublished (quote only) — that is the verified answer.
- Paddle's actual fee on a sub-$10 product after the bespoke-pricing conversation (**unverified** until quoted).
- Exchange rates: the £5/£15/£30 table uses $1 = £0.75; the worked example uses £1 = $1.27. Both are assumptions.
- Update 2026-12-01: Epic's revenue share (100% to $1M per product per year) and Google Play's 2026 fee structure confirmed via search summaries of the official pages; Discord Premium Apps fees per the Monetization Terms in [[Discord Bot Monetisation and Growth]].

## Real-world references

- [[Platform Policies and Guidelines Directory]] — Steam, Microsoft Store and MoR acceptable-use policies.
- [[Official Documentation Directory]] — Steamworks, Partner Center, Paddle, Polar and Stripe docs.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — how other display tools are distributed (GitHub, winget, Store).
- [[Blogs, Newsletters and Communities]] — indie sellers comparing MoRs.
- Paddle pricing: https://www.paddle.com/pricing
- Polar fees: https://polar.sh/docs/merchant-of-record/fees
- Steam Direct fee: https://partner.steamgames.com/doc/gettingstarted/appfee
- GOV.UK VAT registration: https://www.gov.uk/register-for-vat

## Sources

- https://www.lemonsqueezy.com/pricing — shutdown banner (2026-11, earlier pass)
- https://www.lemonsqueezy.com/blog/2026-update — no new sign-ups, shuts down 2027-03-31 (2026-11)
- https://mjtsai.com/blog/2026/11/19/lemon-squeezy-shutting-down/
- https://checkoutpage.com/blog/lemon-squeezy-shutting-down — dates, migration tool, promo (third party)
- https://techstartups.com/?p=140481 — dates and promo (third party)
- https://dodopayments.com/blogs/lemon-squeezy-shutting-down-migrate-to-dodo-payments (competitor)
- https://www.paddle.com/pricing — 5% + 50¢, bespoke under $10 (2026-11)
- https://www.paddle.com/help/manage/get-paid/when-and-how-do-i-get-paid
- https://www.paddle.com/help/start/account-verification/what-is-domain-verification
- https://www.paddle.com/legal/invoiced-consumer-terms
- https://developer.paddle.com/webhooks/signature-verification
- https://developer.paddle.com/webhooks/transactions/transaction-completed
- https://support.stripe.com/questions/managed-payments-pricing
- https://docs.stripe.com/payments/managed-payments
- https://docs.stripe.com/payments/managed-payments/eligibility
- https://docs.stripe.com/payments/managed-payments/set-up
- https://docs.stripe.com/payments/managed-payments/how-it-works
- https://stripe.com/gb/pricing
- https://polar.sh/docs/merchant-of-record/fees — tiers, Early Member, surcharges (2026-11)
- https://polar.sh/docs/features/finance/payouts
- https://polar.sh/docs/features/refunds
- https://polar.sh/docs/merchant-of-record/account-reviews
- https://polar.sh/docs/integrate/webhooks/events
- https://polar.sh/docs/integrate/webhooks/delivery
- https://creem.io/pricing — 3.9% + 40¢ (2026-11)
- https://dodopayments.com/pricing — 4% + 40¢ and surcharges (2026-11)
- https://gumroad.com/pricing — 10% + 50¢, 30% Discover (2026-11)
- https://gumroad.com/help/article/13-getting-paid
- https://www.mintlify.com/antiwork/gumroad/api/licenses/verify
- https://fastspring.com/pricing/
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started
- https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/create-app-submission
- https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer
- https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/
- https://blogs.windows.com/windowsdeveloper/2026/05/07/publish-to-microsoft-store-as-a-company-now-with-free-registration-and-faster-onboarding/
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/choose-distribution-path
- https://partner.steamgames.com/doc/gettingstarted
- https://partner.steamgames.com/doc/gettingstarted/appfee
- https://partner.steamgames.com/doc/gettingstarted/onboarding
- https://partner.steamgames.com/doc/store/review_process
- https://partner.steamgames.com/doc/store/coming_soon
- https://partner.steamgames.com/doc/features/keys
- https://partner.steamgames.com/doc/finance/payments_salesreporting
- https://store.steampowered.com/steam_refunds/
- https://itch.io/docs/creators/faq
- https://itch.io/docs/creators/payments
- https://itch.io/updates/introducing-open-revenue-sharing
- https://developer.apple.com/app-store/small-business-program/ — 15% ≤ $1M (2026-11)
- https://setapp.com/developers — 70% + 20% partner fee (search summary, 2026-11)
- Shared fact sheet, 2026-11-28 — Paddle 5% + 50¢ and bespoke under $10; Stripe UK 1.5% + 20p and £20 + £20 disputes; Lemon Squeezy dates; UK VAT threshold £90,000; ICO tier 1 £52; CA/CO software tax from 2027-01-01 (https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027)

## Related

- [[Selling Apps MOC]]
- [[Payment Providers Compared - Fees Table]]
- [[VAT and Sales Tax for Software Sellers]]
- [[Licensing and Anti-Piracy]]
- [[Pricing Models for Desktop Utilities]]
- [[Customer Support and Refunds Playbook]]
- [[Code Signing and SmartScreen]]
- [[Packaging and Installers]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]] — channels for extensions and plugins
- [[Discord Bot Monetisation and Growth]]
- [[Sleek Landing Page and Marketing Site References]]
