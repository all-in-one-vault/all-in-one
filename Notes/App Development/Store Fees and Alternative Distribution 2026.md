---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, monetisation, app-stores, policy]
source: claude-chat
cssclasses: [sec-appdev]
type: reference
summary: "Apple and Google commission rates, the US link-out ruling, EU DMA terms, Japan's MSCA terms and Play's 2026 fee split, as of 2026-11, with a decision table for which payment route to use."
use-when: ["pricing a mobile app and working out what the store keeps", "deciding between in-app purchase and a web checkout link", "planning EU or Japan distribution outside the App Store", "checking whether the US Apple link-out fee has been set", "explaining store fees to a client or in a business plan"]
stack: [ios, android, app-store, google-play, stripe]
level: intermediate
verified: 2026-11-28
---

# Store Fees and Alternative Distribution 2026

> [!summary] TL;DR
> - **Apple default:** 30% on paid apps and in-app purchases; **15% in the Small Business Program** (proceeds ≤ $1M last calendar year, enrolment required) and 15% for subscriptions after year one.
> - **Google Play (new model from 2026-06-30 in the US, EEA and UK):** a **10% service fee** on the first $1M of yearly earnings and on all auto-renewing subscriptions, plus a **5% billing fee** only if you use Play Billing. Alternative billing and external web links skip the billing fee.
> - **US Apple link-outs:** allowed since the 2025 Epic injunction. The Ninth Circuit (2025-12) said Apple may charge *some* fee, but **none can be charged until the district court sets one**. Apple proposed 15% in 2026-08. Re-checked 2026-12-01 (news search): the district court was still evaluating Apple's proposal and Epic's response; no court-approved rate found, and Apple has also petitioned the Supreme Court (**unverified** whether a fee has been set since).
> - **EU (DMA):** Apple's 2026-08 terms replaced the per-install Core Technology Fee with a **5% Core Technology Commission** on digital sales in apps distributed outside the App Store, on one business model for all EU developers. Other EU tiers are reported differently by different outlets (**unverified**).
> - **Japan (MSCA, announced 2025-12-17):** App Store commission cut to 10% for most developers, +5% if you use Apple IAP, 15% on linked web sales, 5% Core Technology Commission outside the App Store.
> - **For a solo dev in 2026:** use store billing through RevenueCat by default; add a web checkout link (Stripe) for US iOS users and Android users once you have volume, because the saving only matters at scale and costs conversion.

## Use this note when
- You need the actual percentages before setting a price or writing a business plan.
- You are deciding whether a "Buy on our website" button is worth building.
- You want to distribute outside the App Store in the EU or Japan.
- **Read instead:** [[In-app Purchases and Subscriptions]] for code (StoreKit 2, Play Billing, RevenueCat), [[Monetisation and Payments]] for models and paywall benchmarks, [[Pricing Models for Desktop Utilities]] and [[Where to Sell Desktop Software]] for desktop apps, [[VAT and Sales Tax for Software Sellers]] for tax.

## Apple App Store

### Standard and reduced rates

| Case | Commission | Notes |
|---|---|---|
| Paid app or IAP, standard | 30% | Default for developers over $1M proceeds |
| **Small Business Program** | **15%** | Proceeds ≤ $1M in the previous calendar year, counted across all associated accounts. Must enrol. New developers qualify |
| Auto-renewing subscription after the subscriber's first paid year | 15% | Applies per subscriber, after 1 year of paid service |
| Subscriptions after year one / EU alternative terms (as listed on Apple's SBP page) | 10% | Apple's SBP page lists a further reduced 10% rate for these cases |
| Reader apps (Netflix-style) external account link | 0% | Reader app entitlement; no in-app purchase of the content |
| Physical goods and services (rides, food, merch) | 0% | Must *not* use IAP; use Apple Pay / Stripe |

Small Business Program mechanics (Apple's page, checked 2026-11):
- If you pass $1M during the year, the standard rate applies to later sales that year; you can re-qualify the year after you drop back under.
- Changes take effect 15 days after the end of the fiscal month in which you are approved.
- New in 2026: enrolled developers with fewer than 2M first-time downloads can use Apple's Foundation Models on Private Cloud Compute at no cloud API cost (see [[Building with AI]]).

### US: external purchase links and the Epic case

Timeline:
1. **2025-04-30:** The district court found Apple in contempt of the 2021 anti-steering injunction. Apple had to let US apps link to web checkout with no commission and no scare screens. Apple updated guideline 3.1.1(a) in 2025-05.
2. **2025-12-11:** The Ninth Circuit upheld the contempt finding but said a permanent zero-commission ban went too far. Apple may charge a fee that covers its necessary costs and intellectual property, **but only once the district court approves a rate**.
3. **2026-04:** Apple asked to pause the fee fight while it petitioned the Supreme Court. The Ninth Circuit reversed an earlier stay.
4. **2026-08-13:** Apple proposed charging **half its normal commission** on linked purchases: 15% where IAP would be 30%, and correspondingly less in reduced-rate programmes. It argued this is below Google's link-out rates from Epic v. Google. The district court refused to pause proceedings.
5. **2026-10-16:** Apple rewrote the 3.1.1(a) link entitlement text in the App Review Guidelines.
6. **As of 2026-12-01 (re-checked via news search):** no court-approved fee found; the most recent filings found were Apple's 2026-08-13 proposal and Epic's response. Until one is set, US link-out purchases carry **no Apple commission**. Watch developer.apple.com/news.

What a link-out costs you even at 0%:
- Stripe or another processor: roughly 2.9% + 30¢ per card payment in the US (check Stripe's pricing), or about 3.5% extra for Stripe Managed Payments as merchant of record (see [[Monetisation and Payments]]).
- Conversion: users must leave the app, type card details, and come back. Apple Pay inside Stripe Checkout narrows the gap.
- Engineering: entitlements must sync across both rails (RevenueCat can import Stripe purchases).
- Refunds and support become yours, not Apple's.

### EU: Digital Markets Act terms

- **2024-03:** Apple introduced alternative app marketplaces, web distribution and alternative payment processing in the EU, with a €0.50 per-install Core Technology Fee (CTF) above 1M installs.
- **2025-06-26:** Apple announced a move to a single business model, replacing the CTF with a **Core Technology Commission (CTC)** on digital goods and services, applying across the App Store, web distribution and alternative marketplaces.
- **2026-08 (announced) / 2026-10-01 (reported effective):** the CTC is **5%** on digital transactions in apps distributed outside the App Store, and the initial acquisition fee and store services fee were removed. Apple widened who may run a marketplace or distribute from the web: public companies, qualifying venture funding, an approved financial audit, a $1M standby letter of credit, or more than 1M first annual installs.
- **Reported rates that conflict** (all **unverified**): Apple's newsroom is reported to list 26% for App Store apps using Apple IAP; eWEEK reports 20% for alternative in-app payment processing and 15% for qualifying link-out purchases. Read the Alternative Terms Addendum before relying on any of them.
- **Update 2026-11-28:** locale copies of Apple's newsroom post "Apple announces changes for apps in the European Union" (2026-08) list these EU App Store rates:

| EU App Store route | Standard | Small Business Program, Mini Apps, Video Partner, subs after year one |
|---|---|---|
| Apple In-App Purchase | 26% | 15% |
| Alternative payment processing inside the app | 20% | 10% |
| Link out to complete the purchase on the web | 15% | 10% |
| Distributed outside the App Store | 5% Core Technology Commission | 5% |

  Some locale copies leave out the alternative-payment and link-out lines, and only one copy gives the 2026-10-01 start date. So treat the table as **probably right** but confirm it in the Alternative Terms Addendum before you rely on it.

### UK: CMA strategic market status (DMCC Act)

- The CMA designated Apple and Google with **strategic market status** for mobile platforms in 2025 under the Digital Markets, Competition and Consumers Act 2024 (general knowledge).
- **2026-04-01:** **commitments** from Apple and Google on app review fairness, ranking transparency and iOS interoperability took effect. The CMA can't enforce commitments directly the way it can Conduct Requirements.
- **Steering (link-outs) is not covered by the commitments.** The CMA consulted on a proposed **steering Conduct Requirement** that would let UK developers tell users about cheaper off-store payment, and expects any steering fee to be lower than current commissions. The consultation closed **2026-07-28**. As of 2026-11-28, no final decision was found (**unverified**; check the CMA's Apple and Google case pages).
- **What this means now for a UK developer:** UK storefront rules are still the standard App Store and Play rules, plus Play's new 10% + 5% model in the UK since 2026-06-30. The US link-out rules don't apply to UK users.
- Civil-society groups (Article 19 open letter, 2026-09) argue the economics barely changed. The European Commission said it will monitor implementation.
- Every alternatively distributed iOS app still goes through **Notarization** (a lighter baseline review: malware, functionality, privacy basics).

### Japan: Mobile Software Competition Act

From Apple's announcement of 2025-12-17 (Apple's own description, not independent reporting):

| Route | Fee |
|---|---|
| App Store app, Apple IAP | 10% commission for most developers (rates vary by programme and subscription age) **+ 5% Apple payment processing** |
| App Store app, purchase on a linked website | 15% store services commission |
| App distributed outside the App Store | 5% Core Technology Commission, including paid apps |

Alternative marketplaces in Japan must be authorised by Apple, and all apps go through Notarization. Apple says developers will pay "the same or less" than before.

## Google Play

### The 2026 fee split

Google announced in 2026-03 and detailed in 2026-06 ("Play expanded billing") that it is separating the **service fee** from the **billing fee**:

| Item | Rate | Where / when |
|---|---|---|
| Service fee, first $1M of annual earnings | **10%** | All payment routes (Play Billing, alternative billing, external web links). From 2026-06-30 in the US, EEA, UK |
| Service fee, auto-renewing subscriptions | **10%** | All earnings, all routes |
| Service fee, other transactions (IAP above $1M) | Rate card. The March post gave **20% on new installs** | "New install" = first install or first update on or after the regional launch date |
| Apps Experience / Play Games Level Up programmes | Reduced rate card, reported **15%** on new installs | Rate cards available 2026-09-30 |
| **Billing fee** (only if you use Play Billing) | **5%** | US, UK, EEA. Other markets "soon" |
| Alternative billing or external web link | No billing fee | You pay your own processor instead |

Regional rollout of the new model (from the 2026-03 announcement): US/EEA/UK 2026-06-30, Australia by 2026-09-30, Korea and Japan by 2026-12-31, rest of the world by 2027-09-30.

Worked example for a $4.99/month subscription sold through Play Billing in the US: 10% service + 5% billing = **15%** (about $0.75), same as the old 15% subscription rate. Through an external web link: 10% service fee to Google (about $0.50) + your processor fee (about $0.45 with Stripe at 2.9% + 30¢) = about **19%** all-in. The web route only wins on larger purchases where the fixed 30¢ matters less.

Older Help Center pages still say 15%. Check the Play Console's payments profile for the rates applied to your account.

### Other Google Play costs and rules
- Developer registration: one-time fee (historically $25; **unverified** for 2026).
- New personal accounts need a 12-tester, 14-day closed test before production (see [[Shipping to the App Stores]]).
- Play Billing Library: apps must use **version 8 or later** to publish updates after 2026-08-31 (extension window closed 2026-11-01). Version 9 is current (see [[In-app Purchases and Subscriptions]]).
- Android developer verification for sideloaded apps is live in Brazil, Indonesia, Singapore and Thailand from 2026-09-30, with global rollout from 2027.

## Decision guide

| Your situation | Do this |
|---|---|
| New app, under $1M/yr, iOS + Android | Store billing via RevenueCat. Enrol in Apple's Small Business Program before the first sale. Effective rate about 15% on both stores |
| Mostly subscriptions | Store billing. Apple drops to 15% after a subscriber's first year anyway; Play is 10% + 5% |
| US iOS users buying large one-off packs or annual plans | Add a web checkout link (Stripe) as an *option* next to IAP while Apple's link-out fee is 0%. Re-check when the court sets a fee |
| Android, big annual plans, over $1M/yr | Consider alternative billing or external links to save the 5% billing fee; compare with your processor's cost |
| EU only, want to skip App Review | Only if you can meet marketplace/web-distribution eligibility. For most solo devs, the App Store is still simpler |
| Desktop app with a phone companion | Sell the licence on your website (Stripe / Paddle). Unlocking it inside the iOS app follows Apple's rules; see [[Cross-platform Companion Apps]] |
| Physical goods, real-world services | Never IAP. Use Apple Pay / Google Pay via Stripe |
| Roblox game | Different system entirely; see [[Monetisation]] |

## Quick reference: effective take on a $9.99 purchase

| Route | Store fee | Processor | You keep (approx.) |
|---|---|---|---|
| Apple IAP, Small Business Program | $1.50 (15%) | included | $8.49 |
| Apple IAP, standard | $3.00 (30%) | included | $6.99 |
| Apple US link-out, before a fee is set | $0 | ~$0.59 (Stripe 2.9% + 30¢) | ~$9.40 |
| Apple US link-out at Apple's proposed 15% (if approved) | $1.50 | ~$0.59 | ~$7.90 |
| Play Billing, new model, under $1M, US | $1.50 (10% + 5%) | included | $8.49 |
| Play external link, under $1M, US | $1.00 (10%) | ~$0.59 | ~$8.40 |

Tax (VAT, US sales tax) comes off before these numbers on the stores, which act as merchant of record. On your own web checkout, *you* owe the tax unless you use a merchant of record (see [[VAT and Sales Tax for Software Sellers]]).

## Other costs a solo dev pays

| Cost | Amount | Notes |
|---|---|---|
| Apple Developer Program | $99/year (charged in local currency in some countries, e.g. historically £79 in the UK) | **Unverified** for 2026; fee waivers exist for some non-profits |
| Google Play registration | One-time, historically $25 | **Unverified** for 2026 |
| Android developer verification (outside Play) | No fee announced for the standard account; limited-distribution accounts for students/hobbyists | Only matters if you distribute APKs outside Play |
| RevenueCat | Free to $2,500 monthly tracked revenue, then 1% | Web revenue excluded from fees per its plans page |
| Stripe (UK cards) | Varies; check stripe.com/gb/pricing | Higher for non-UK and non-EEA cards |
| Merchant of record (Paddle, Lemon Squeezy, Stripe Managed Payments) | Roughly 5% + fixed fee, varies | Handles VAT/sales tax for you |

## Worked example

**Question (UK, US and EU side by side):** a developer launches a "Remote Pro" unlock for a desktop tool's phone companion as a 1.99 one-off purchase in each storefront's currency (£1.99 in the UK incl. 20% VAT, $1.99 in the US with sales tax added on top, €1.99 in Germany incl. 19% VAT) on Android first, iOS later, and also sells the desktop Pro licence at 9.99 on the website. What does each route actually pay, and which should ship first? The UK is worked in full; the other two regions use the same calculator.

**Step 1 — strip VAT.** UK VAT is 20%: £1.99 ÷ 1.2 = £1.66 ex VAT. £9.99 ÷ 1.2 = £8.33. German VAT is 19%: €1.99 ÷ 1.19 = €1.67. US prices exclude sales tax, so $1.99 is already the ex-tax amount. The stores remit VAT / sales tax for in-app sales; on the website the merchant of record (or you) does.

**Step 2 — work out each route.**

Not run — check before use.

```csharp
// Quick fee calculator (C# top-level program). Rates are inputs, not facts: update them from this note.
decimal Net(decimal grossIncVat, decimal vatRate, decimal storePct, decimal fixedFee = 0m, decimal processorPct = 0m)
{
    var exVat = grossIncVat / (1 + vatRate);
    var afterStore = exVat * (1 - storePct);
    return Math.Round(afterStore - exVat * processorPct - fixedFee, 2);
}

Console.WriteLine($"Play Billing (10% + 5%):        £{Net(1.99m, 0.20m, 0.15m)}");
Console.WriteLine($"Apple IAP, Small Business 15%:  £{Net(1.99m, 0.20m, 0.15m)}");
Console.WriteLine($"Apple IAP, standard 30%:        £{Net(1.99m, 0.20m, 0.30m)}");
Console.WriteLine($"Web licence via MoR (~5% + 50p): £{Net(9.99m, 0.20m, 0.00m, 0.50m, 0.05m)}");
Console.WriteLine($"US store, Small Business 15%:   ${Net(1.99m, 0.00m, 0.15m)}");
Console.WriteLine($"Germany store, Small Business 15%: €{Net(1.99m, 0.19m, 0.15m)}");
```

Approximate output: Play £1.41, Apple SBP £1.41, Apple standard £1.16, web licence £7.41 per sale; US $1.69 and Germany €1.42 per store sale at 15%.

**Step 3 — decide.**
- The phone unlock is tiny, so a web checkout makes no sense for it in any region: fixed processor fees would eat a big share. The rules differ anyway: US iOS users may be shown a link-out under the current ruling, EU users can be offered Apple's alternative terms, and UK users can't be steered off-store yet (CMA decision pending).
- Store billing via RevenueCat for the 1.99 unlock in every region; enrol in the Small Business Program before the iOS launch.
- The desktop licence stays on the website. The phone app may *recognise* a desktop Pro licence (checked over the paired LAN connection) but must not show a "buy on our website" link to iOS users outside the storefronts where current rules allow it (today: the US link-out ruling and EU alternative terms). Follow guideline 3.1.1 and 3.1.3 for cross-platform unlocks; see [[Mobile Companion App Selling Tied to a Desktop Licence]].

**Step 4 — set reminders.** Re-check this note when (a) the CMA publishes a steering decision, (b) the US court sets Apple's link-out fee, or (c) Play's above-$1M rate card changes. None affect a 1.99 unlock at small scale, but they would matter for subscriptions.

## What great looks like (payments compliance and pricing bar)

- [ ] Every digital item unlocked inside the iOS/Android app is sold through store billing, **or** through a route the current rules allow in that storefront (US link-out, EU alternative terms, Play alternative billing / external offers), and the code enforces the route per storefront (`Storefront.current` on iOS, Play's billing country), not per device locale.
- [ ] Physical goods and real-world services never use IAP.
- [ ] Prices are set per storefront with the store's price tools (Apple's price points with automatic equalisation; Play's local prices / pricing templates), rounded to local norms (`£4.99`, `€5,49`, `¥800`).
- [ ] The paywall shows the store-provided localised price string, never a hard-coded "$4.99".
- [ ] Subscription terms (price, period, trial, auto-renewal, cancellation) are shown before purchase, and a Restore button is visible.
- [ ] Small Business Program enrolment confirmed in App Store Connect; Play payments profile shows the current rate card.
- [ ] Unit economics checked at worst-case fees (30% Apple standard, 15% possible US link-out fee).
- [ ] Refund, chargeback and tax responsibilities written down per route (table below).

## Which Apple guideline section governs what (summary)

| Section | Covers | One-line rule (paraphrased; read the current text) |
|---|---|---|
| 3.1.1 | In-app purchase | Unlocking features or content in the app uses IAP unless another rule applies |
| 3.1.1(a) | Link to other purchase methods | Storefront-specific entitlements (US ruling, EU, others) allow linking out under conditions; text rewritten 2026-10-16 |
| 3.1.2 | Subscriptions | Ongoing value, clear terms, no taking away paid features |
| 3.1.3(a) | Reader apps | May link to an account-management site with the entitlement |
| 3.1.3(b) | Multiplatform services | Content bought elsewhere may be used in the app if it's also available via IAP |
| 3.1.3(e) | Goods and services outside the app | Physical goods/services must not use IAP |
| 3.1.4 | Hardware-specific content | Unlocking features of a physical product may skip IAP in some cases |
| 3.1.5 | Cryptocurrencies | Special rules for wallets, mining and exchanges |
| 2.3.14 | Creative assets | No prices or discounts in screenshots/promo art (added 2026) |

## Who handles refunds, chargebacks and tax

| Route | Refunds | Chargebacks / fraud | VAT / sales tax | Customer data you get |
|---|---|---|---|---|
| Apple IAP | Apple decides (you can send consumption info for consumables) | Apple | Apple remits | Transaction IDs, no card or email |
| Google Play Billing | Google (you can also refund in Play Console) | Google | Google remits | Order IDs, no card |
| Play alternative billing / external offers | You (your processor) | You | You or your merchant of record | Full customer record |
| Apple US/EU link-out | You | You | You or your MoR | Full customer record |
| Your own web checkout (desktop licence) | You | You | You or your MoR | Full customer record |

Plan support time accordingly: going off-store moves refunds and fraud disputes onto you ([[Customer Support and Refunds Playbook]]).

## Second worked example — a free-to-play mobile game selling gems

**Game:** an example casual mobile game selling consumable gem packs (`gems_100` at 0.99, `gems_550` at 4.99, `gems_1200` at 9.99) and a monthly VIP pass at 4.99, in the US, UK, EU and Japan.

| Question | Answer |
|---|---|
| Must gems use IAP? | Yes in the App Store and Play by default: they're digital goods consumed in the app |
| Can the game link US iOS players to a web shop? | Allowed under the US ruling; Apple's possible future fee (it proposed 15%) and Stripe's ~2.9% + 30¢ apply. On a 0.99 pack the fixed fee alone is ~30%, so only offer web purchase for the larger packs, if at all |
| EU? | App Store terms: 26% IAP (15% Small Business Program), 20% alternative processing, 15% link-out (**probably right**, confirm in the addendum) |
| Japan (MSCA)? | 10% + 5% for Apple IAP for most developers; 15% on linked web sales |
| Play in the US/UK/EEA? | 10% service + 5% billing = 15% for a small developer; external offers save the 5% but add processor fees |
| Loot boxes? | If gems buy random rewards, disclose odds before purchase (Apple 3.1.1; Play policy) and check country rules |
| Children? | If the audience includes children, follow Apple Kids category and Play Families rules: parental gates before purchases and links, no manipulative offers |

**Decision:** store billing everywhere for v1 (via RevenueCat or the engine's IAP plugin with server receipt validation). Revisit a US web shop only for the 9.99 pack once monthly revenue justifies the engineering and support load, and after the court decides Apple's fee.

## Common AI mistakes on store fees and payment routes

| Mistake | Fix |
|---|---|
| Quotes "Apple takes 30%" for every developer | 15% with the Small Business Program; 15% subscriptions after year one |
| Quotes Google's old 15% subscription / 30% IAP model | 2026 model: 10% service (+5% billing with Play Billing) for small developers in US/EEA/UK |
| Adds a "Buy cheaper on our website" button for all iOS users | Only in storefronts whose rules allow it, styled no more prominently than IAP |
| Uses Stripe inside the app for digital unlocks "because it's cheaper" | Rejection risk; use store billing unless a rule allows otherwise |
| Hard-codes USD prices in the paywall | Use the store's localised price strings |
| Assumes a link-out fee will stay at 0% | Model 15% as a planning case |
| Treats EU web distribution as fee-free | 5% Core Technology Commission plus notarisation |

## Pitfalls
- **Assuming the link-out is free forever.** Apple can start charging once the court sets a rate. Build the price so it still works at 15%.
- **Making the web button more prominent than IAP.** Apple may require parity of prominence; a reviewer can reject a link that looks like the primary path.
- **Mixing up service fee and billing fee on Play.** The 5% billing fee disappears with alternative billing, but the 10% service fee does not.
- **Quoting old Help Center rates** (15%) in a business plan. Use the Play Console's current rate card.
- **Forgetting to enrol in the Small Business Program.** It isn't automatic; you pay 30% until approved.
- **Putting prices or "50% off" in App Store screenshots** to advertise a cheaper web price. Guideline 2.3.14 (2026-10) bans prices in creative assets.
- **Treating EU alternative distribution as "no rules".** Notarization, the CTC and marketplace eligibility still apply.

## Checklist
- [ ] Small Business Program enrolment approved (Apple) before launch.
- [ ] Play payments profile checked for the new 2026 rate card.
- [ ] Price tested against a worst case of 30% (Apple standard) and 15% (link-out fee if approved).
- [ ] If adding a web checkout: entitlement sync across rails, refund policy, tax handled, link styled no more prominently than IAP.
- [ ] Re-check this note's "Unverified" items before any pricing change.
- [ ] UK users: no steering links in iOS builds until the CMA's steering decision says otherwise.

## FAQ

**What percentage will Apple take from my first app?**
15% if you enrol in the Small Business Program before your first sale and earned under $1M in the previous calendar year; otherwise 30%. In the EU App Store, Apple's 2026-08 terms list 15% for Small Business Program members using IAP.

**What does Google Play take now?**
In the US, EEA and UK since 2026-06-30: a 10% service fee on your first $1M a year and on all subscriptions, plus 5% if you use Play Billing. So about 15% for a typical small developer.

**Can I link UK iPhone users to my website to pay?**
Not yet under the standard rules; the US link-out ruling applies only to the US storefront. The CMA has consulted on allowing steering in the UK, but no final decision was found as of 2026-11-28.

**Is a web checkout cheaper?**
Only for larger purchases. Stripe's fixed per-payment fee makes small purchases more expensive than store billing, and conversion drops when users leave the app.

**Does RevenueCat add to the fees?**
Free until $2,500 in monthly tracked revenue, then 1%. It doesn't take a cut of store fees; it's a separate charge.

**Who pays VAT on in-app purchases?**
The stores act as merchant of record and handle VAT on in-app sales. On your own website you handle it, or use a merchant of record; see [[VAT and Sales Tax for Software Sellers]].

**Should a solo dev distribute outside the App Store in the EU?**
Rarely. Eligibility rules, notarization and the 5% Core Technology Commission still apply, and you lose App Store discovery.

**Does Android developer verification cost anything?**
No fee was found for standard accounts. It matters only if you distribute outside Play; enforcement started in Brazil, Indonesia, Singapore and Thailand on 2026-09-30 and goes global in 2027.

**How do I detect the user's storefront to decide whether a link-out is allowed?**
On iOS use StoreKit's `Storefront.current` (country code of the App Store account), not the device region. On Android, Play's billing APIs report the billing country (for example via `BillingConfig`). RevenueCat exposes storefront information too (check its docs).

**Can a Discord bot or website sell perks that also unlock things in my mobile app?**
Selling on the web or in Discord is fine, but unlocking that digital content inside the iOS app falls under 3.1.1/3.1.3: generally the same item must also be purchasable via IAP in the app, and you can't steer iOS users to the outside purchase except where storefront rules allow. See [[Discord Bot Monetisation and Growth]].

**Do price changes for existing subscribers need consent?**
Price increases on both stores trigger notifications and, in many cases, user consent; subscribers who don't agree are cancelled at renewal. Plan increases carefully and consider grandfathering (see [[In-app Purchases and Subscriptions]]).

## Unverified / changes fast
- Whether the district court has set Apple's US link-out commission after 2026-08 (Apple proposed 15%).
- Apple EU rates other than the 5% CTC (26% / 20% / 15% figures come from press reports).
- The exact effective date of Apple's 2026-08 EU terms (reported 2026-10-01).
- Google's non-subscription rate card above $1M (20% new installs) and programme rates (15%): the 2026-06 post shows them only as images.
- Play billing-fee rates outside the US, UK and EEA ("to be announced").
- Google Play registration fee and Apple Developer Program fee for 2026 (historically $25 one-time and $99/year).
- Stripe's standard US card rate (historically 2.9% + 30¢).
- CMA steering decision: pending as of the last check (consultation closed 2026-07-28).
- Merchant-of-record fee figures (~5% + fixed fee) are approximate.
- The guideline section summary table paraphrases sections from general knowledge; read the current guideline text (revised 2026-06-08 and 2026-10-16) before relying on it.
- Re-checked 2026-12-01 via search: the Ninth Circuit allowed a reasonable link-out fee (2025-12) and the fee question is back with the district court; no final rate found.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — App Review Guidelines, Play payments policy and DMA/CMA pages.
- [[Official Documentation Directory]] — StoreKit, Play Billing and RevenueCat docs.
- Apple newsroom, EU changes (2026-08): https://www.apple.com/newsroom/2026/08/apple-announces-changes-for-apps-in-the-european-union/
- Android Developers Blog, "A new era for choice and openness" (2026-03): https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html
- CMA case page, Apple's mobile platform: https://www.gov.uk/cma-cases/apples-mobile-platform
- CMA press release on Apple and Google commitments: https://www.gov.uk/government/news/cma-secures-commitments-from-apple-and-google-to-improve-fairness-in-app-store-processes-and-enhance-ios-interoperability
- RevenueCat pricing: https://www.revenuecat.com/pricing

## Sources
- https://www.macrumors.com/2026/04/29/epic-games-wins-reversal-app-store-fee-battle/ and https://www.macrumors.com/2026/08/13/app-store-fees-apple-link-outs/ — case back with the district court; Apple's 15% proposal; no ruling found (news search, 2026-12-01)
- https://developer.apple.com/app-store/small-business-program/ — SBP thresholds, 10% rates, PCC perk (checked 2026-11)
- https://www.macrumors.com/2025/12/11/apple-app-store-fees-external-payment-links/ — Ninth Circuit ruling, fee only after district court approval (2026-11)
- https://www.macrumors.com/2026/04/29/epic-games-wins-reversal-app-store-fee-battle/ — stay reversed (2026-11)
- https://www.macrumors.com/2026/08/13/app-store-fees-apple-link-outs/ — Apple proposes up to 15% (2026-11)
- https://mjtsai.com/blog/2026/08/17/apple-proposes-15-external-purchase-fee/ — proposal detail, stay refused (2026-11)
- https://www.courthousenews.com/apples-fight-over-commissions-for-linked-out-app-store-purchases-continues-in-district-court/ — case status (2026-11)
- https://developer.apple.com/news/?id=awedznci — 2025-06 EU single business model and CTC plan (2026-11)
- https://thenextweb.com/news/apple-eu-app-store-fees-dma-core-technology-commission — 2026-08 EU terms, 5% CTC (2026-11)
- https://www.eweek.com/news/apple-app-store-fees-emea-eu/ — reported 20% / 15% EU tiers (2026-11)
- https://www.article19.org/wp-content/uploads/2026/09/Open-letter-Apples-new-EU-business-terms-FINAL.pdf — criticism (2026-11)
- https://www.apple.com/newsroom/2025/12/apple-announces-changes-to-ios-in-japan/ — Japan MSCA rates (2026-11)
- https://android-developers.googleblog.com/2026/06/play-expanded-billing.html — 10% service fee, 5% billing fee, new installs, rate cards 2026-09-30 (2026-11)
- https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html — 2026 model, regional rollout, 20%/15% figures (2026-11)
- https://support.google.com/googleplay/android-developer/answer/17161464 — Play billing choice help page (2026-11)
- https://developer.android.com/google/play/billing/deprecation-faq — Billing Library deadlines (2026-11)
- https://www.apple.com/newsroom/2026/08/apple-announces-changes-for-apps-in-the-european-union/ — EU 26%/15%, 20%/10%, 15%/10%, 5% CTC (locale copies, checked 2026-11-28)
- https://www.gov.uk/cma-cases/apples-mobile-platform — commitments from 2026-04-01; steering consultation (2026-11-28)
- https://competitionandmarkets.blog.gov.uk/2026/02/10/improving-the-way-apple-and-google-deliver-app-store-services-and-enhancing-ios-interoperability-in-the-uk — what the commitments cover (2026-11-28)
- https://www.revenuecat.com/pricing — free to $2,500 MTR, then 1% (2026-11-28)

- https://developer.apple.com/news/?id=ey6d8onl — App Review Guidelines update notice (headline, 2026-12-01)

## Related
- [[Customer Support and Refunds Playbook]] · [[Discord Bot Monetisation and Growth]] · [[Mobile Ad Monetisation]]
- [[In-app Purchases and Subscriptions]] · [[Monetisation and Payments]] · [[Shipping to the App Stores]] · [[Cross-platform Companion Apps]] · [[VAT and Sales Tax for Software Sellers]] · [[Where to Sell Desktop Software]] · [[Selling Apps MOC]] · [[App Development MOC]]
