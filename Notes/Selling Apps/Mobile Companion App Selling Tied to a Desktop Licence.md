---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, mobile, app-store, google-play, licensing]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Whether and how an iOS or Android companion app can unlock features that were paid for with a desktop licence bought on your website: Apple guidelines 3.1.1, 3.1.3(b) Multiplatform Services, 3.1.3(f) and the US storefront link exemption; Google Play's billing and anti-steering rules and US external-link programme; four safe monetisation patterns; and an entitlement-sync design across licence keys, MoR webhooks, App Store and Play notifications."
use-when: ["planning a phone remote or companion for a paid Windows utility", "deciding if the iOS or Android app may unlock Pro from a desktop licence", "adding a 'buy on our website' link in a mobile app", "designing one account and entitlement table across desktop, web and mobile purchases", "writing App Review notes for a companion app"]
stack: [storekit, play-billing, revenuecat, paddle, polar, aspnetcore]
level: intermediate
---

# Mobile Companion App Selling Tied to a Desktop Licence

> **Not legal advice.** App Store and Google Play rules are contracts that change several times a year, and both stores interpret them case by case in review. The quotes below are from the pages as fetched on 2026-11-28.

> [!summary] TL;DR
> - **Apple 3.1.1** says apps "may not use their own mechanisms to unlock content or functionality, such as license keys". So **never put a licence-key field in an iOS app** to unlock features.
> - **3.1.3(b) Multiplatform Services** lets an iOS app give access to features bought on your website or another platform, **provided those items are also available as in-app purchases within the app**. That is the clean way to "unlock with the desktop licence": account sign-in + the same unlock offered as IAP.
> - **Simplest and safest pattern:** a **free companion with no paywall** that controls the desktop app. The desktop app enforces Pro; the phone app sells nothing and doesn't mention buying (outside the US).
> - **US storefront:** Apple's guidelines now exempt US apps from the ban on "buttons, external links, or other calls to action" to other purchase methods. No court-approved Apple fee on link-outs had been found as of 2026-11-27 (see [[Store Fees and Alternative Distribution 2026]]).
> - **Google Play:** apps "requiring or accepting payment for access to in-app features" must use Play billing, and may not "lead users to a payment method other than Google Play's billing system", except via alternative-billing and external-offer programmes in eligible regions, including the US, where service fees apply from 2026-10-01 (reported).
> - **One account, one `entitlements` table**, fed by your licence server, your MoR webhook, App Store Server Notifications V2 and Play RTDN (or RevenueCat as the hub). Every client asks the server "what does this account own?".

## Use this note when

- You are adding a phone app to a desktop product (audio-switcher remote, notes app on mobile, FPS stats viewer, habit-tracker desktop widget).
- You need to decide where people pay and how the phone learns they paid.

Read instead:
- Building the companion (LAN remote, QR pairing, relay) → [[Mobile Companion Apps Build Guide]] and [[Cross-platform Companion Apps]].
- Store fee percentages and the Epic timeline → [[Store Fees and Alternative Distribution 2026]].
- StoreKit 2, Play Billing and RevenueCat code → [[In-app Purchases and Subscriptions]].
- Licence file format and activation → [[Licensing and Anti-Piracy]].

## Apple's rules that matter (App Review Guidelines, fetched 2026-11-28)

| Guideline | What it says (short) | Effect on a desktop-licence companion |
|---|---|---|
| **3.1.1 In-App Purchase** | Unlocking features or a full version **must** use IAP; apps "may not use their own mechanisms to unlock content or functionality, such as license keys … QR codes" | No licence-key box, no "scan the QR from your PC to unlock Pro". QR codes for **pairing** a remote are fine; QR codes that unlock paid features are not |
| **3.1.1(a) Link to Other Purchase Methods** | External Purchase Link entitlements in specific storefronts; **not required** for buttons/links in **US** storefront apps; elsewhere no buttons, links or calls to action to non-IAP purchase | US: you may add "Buy on our website". Other countries: only with an entitlement where offered (EU, Japan and others, with commission) |
| **3.1.3 intro** | Apps under 3.1.3 can't encourage non-IAP purchasing in the app, **except US storefront** and 3.1.1(a)/3.1.3(a). You may email your users about other purchase methods **outside the app** | Your newsletter and website can say "cheaper on our site" anywhere |
| **3.1.3(a) Reader apps** | Previously purchased magazines, newspapers, books, audio, music, video | **Not** for utilities. Don't claim reader status |
| **3.1.3(b) Multiplatform Services** | Users may access "content, subscriptions, or features they have acquired in your app on other platforms or your web site … provided those items are also available as in-app purchases within the app" | Sign in → desktop-bought Pro works on iOS, **if** the same Pro can also be bought via IAP in the app |
| **3.1.3(c) Enterprise Services** | Sold directly to organisations for employees/students can unlock without IAP; consumer and single-user sales must use IAP | Fits a genuine business-only product (see [[Selling to Businesses]]) |
| **3.1.3(f) Free Stand-alone Apps** | Free companion to a paid **web-based** tool for VoIP, cloud storage, email or web hosting; no purchasing in app, no calls to action | Narrow list. A desktop utility doesn't fit; a notes app's **sync service** is borderline (cloud storage is on the list, note-taking isn't; **unverified** how reviewers treat it) |
| **3.1.4 Hardware-Specific Content** | Features that depend on specific hardware may unlock without IAP in limited cases | Not a loophole for a PC licence |

Also required if you add accounts:
- **Sign in with Apple** must be offered if you offer other third-party social logins (guideline 4.8; check the current wording). Email + password or magic link alone does not trigger it.
- **Account deletion** must be possible in the app if the app lets users create an account (5.1.1(v)).

### What "free companion, no paywall" means in practice

The companion is a remote or viewer. Every feature in the phone app works for everyone, and the paid features live in the **desktop app**:

- The phone sends "switch to the CS2 profile"; the desktop app decides whether that profile is a Pro feature.
- If the desktop is on Free, the phone can say neutrally "Per-game profiles are off on this PC". **Outside the US, don't add "Upgrade at example.com"** or a button.
- This is common for PC companion apps, but whether a phone UI that greys out features based on the desktop's licence counts as "unlocking functionality" is a **grey area** (**unverified**; no explicit guideline). Keep the phone app genuinely useful on Free.

## Google Play's rules (Payments policy, fetched 2026-11-28)

| Policy point | Text (short) | Effect |
|---|---|---|
| Section 2 | "Play-distributed apps requiring or accepting payment for access to in-app features or services" must use Play billing | Same idea as Apple 3.1.1 |
| Section 3 exceptions | Physical goods and services, peer-to-peer payments, auctions, tax-exempt donations, gambling (where permitted) | Software features are not exempt |
| Section 4 anti-steering | Apps "may not lead users to a payment method other than Google Play's billing system", including webviews, buttons, links, messaging, ads | No "buy on our site" button, except under the programmes below |
| Sections 8–9 | Alternative billing in-app and leading users outside the app are allowed **in eligible countries/regions** | Enrol in the programme for that region |
| US after Epic v. Google | Google's external content link and alternative billing programmes are live in the US; Google told US enrollees (2026-07-22) they must report transactions and pay service fees, reported from **2026-10-01** | US Android users can be linked to your checkout, with a Google service fee on those sales |

"Consumption-only" access (a free Android app that lets a signed-in user use something bought elsewhere, with no purchase flow and no steering) has historically been accepted on Play; the fetched policy text didn't mention it, so treat it as **unverified** and read the policy's Help Center FAQ before relying on it. The fee model from 2026-06-30 (10% service fee on all routes, +5% only if using Play billing) is in [[Store Fees and Alternative Distribution 2026]].

## 2026 store fee snapshot (UK / US / EU side by side)

Fees below are what each store takes on sales **through its own rails** or on linked-out sales where a programme applies. Detail and history: [[Store Fees and Alternative Distribution 2026]].

| | UK | US | EU (EEA) |
|---|---|---|---|
| Apple IAP, Small Business Program | 15% | 15% | Under the EU terms announced in 2026: reduced IAP rate 15% for qualifying developers (standard 26%), per press reports (**unverified** detail) |
| Apple link-out to your website | Not allowed without an entitlement | Allowed in the US storefront; Apple proposed a **15%** commission (half the standard rate) in 2026-08; court decision pending as of the reports found (**unverified**) | Allowed under the EU addendum; reported rate 15% (10% reduced) for qualifying out-of-app purchases (**unverified**) |
| Google Play subscription via Play billing | 10% service + 5% billing = **15%** (from 2026-06-30) | Same | Same |
| Google Play subscription via alternative billing or a web link | **10%** service fee | Same | Same |
| Google Play one-time purchases | Rate depends on whether the install is new or existing relative to the roll-out date (table not confirmed) | Same | Same |

Practical rule: model your price at the **worst** rate you might pay on each rail, and put any link-out behind remote config per storefront so you can switch it off if a fee changes.

### Code: decide per storefront whether a web purchase link may be shown (iOS)

Not run — check before use. Swift 5.10+, StoreKit 2. Uses the App Store storefront, not IP or device region. The allowed list comes from your own remote config so it can change without an app update.

```swift
import StoreKit

struct PurchaseLinkPolicy: Decodable {
    let allowedStorefronts: Set<String>   // e.g. ["USA"] (ISO 3166-1 alpha-3 codes)
    let url: URL
}

@MainActor
final class PurchaseLinkGate: ObservableObject {
    @Published private(set) var showWebLink = false
    @Published private(set) var webURL: URL?

    func refresh(policy: PurchaseLinkPolicy) async {
        guard let storefront = await Storefront.current else { showWebLink = false; return }
        showWebLink = policy.allowedStorefronts.contains(storefront.countryCode)
        webURL = showWebLink ? policy.url : nil
    }
}

// In a SwiftUI view:
// if gate.showWebLink, let url = gate.webURL {
//     Link("Buy on our website", destination: url)   // US storefront only, per Apple 3.1.1(a) exemption
// }
// Always also offer the IAP (3.1.3(b) parity) when Pro features are reachable in the app.
```

Listen for `Storefront.updates` to react if the user changes App Store country while the app is running.

## Four monetisation patterns

| Pattern | How it works | Store risk | Store fees | Best for |
|---|---|---|---|---|
| **A. Free remote, desktop enforces Pro** | Phone app free for all; Pro lives in the desktop app and its licence | Lowest (grey area only if the phone UI gates features) | None | Audio-switcher remote, FPS stats, macro pad |
| **B. Multiplatform with IAP parity** | Account sign-in; desktop/web purchases recognised; same unlock also sold as IAP/Play billing | Low if parity is real | 15% (Apple SBP) / 10–15% (Play) on mobile-bought unlocks only | Notes or habit-tracker app on mobile, apps where mobile is a real product |
| **C. B + US link-out** | As B, plus a "Buy on our website" button for US storefront users | Low in the US; banned elsewhere unless entitled | Processor/MoR fee on web sales; Apple fee pending court; Google service fee from 2026-10 (reported) | Apps with many US iOS users and annual plans |
| **D. Separate mobile product** | Mobile app sold on its own via IAP; no cross-unlock | None | Full store fees | When mobile and desktop users barely overlap |

Avoid: a licence-key field on iOS (3.1.1), "unlock by scanning a QR on your PC", or a paywall that only says "buy on our website" outside the US.

### Pricing parity for pattern B

- If desktop Pro is **£12.99** on your site, set the iOS/Android IAP for "Pro on all devices" at **£12.99–£14.99**. Apple takes 15% under the Small Business Program; you still net more than a lost sale.
- Make the IAP unlock **everything** the web purchase unlocks, including the desktop app. That's the "multiplatform" promise in both directions, and it makes refunds and support simpler.
- Subscriptions: offer the same plan (monthly/yearly) in both places; the entitlement has one `expires` value whichever rail renewed it.

## Entitlement sync design

```
 Desktop app ──(licence key / Ed25519 file)──┐
 Website checkout (Paddle/Polar webhook) ────┤
 iOS IAP (App Store Server Notifications V2) ┼──► Licence/entitlement server ──► entitlements table
 Android (Play RTDN via Pub/Sub) ────────────┘         (or RevenueCat as hub)          │
                                                                                         ▼
                     Every client: GET /v1/me/entitlements (account token) → { pro: true, cloud: { expires } }
```

Key rules:
1. **One account** (email + magic link, Sign in with Apple, Google). A desktop licence is **linked** to an account once, from the desktop app or the website, never typed into the iOS app.
2. **Purchases are sources, entitlements are results.** Store every purchase with its source; compute entitlements from all active sources.
3. **Revocation follows the source**: a Paddle refund revokes the Paddle source; an App Store `REFUND` notification revokes the Apple source. The entitlement stays if another active source remains.
4. The desktop app keeps working **offline** from its signed licence file; mobile clients cache entitlements with a short TTL (e.g. 24 h) plus a grace period.

Schema (PostgreSQL; not run here):

```sql
CREATE TABLE accounts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         text UNIQUE NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE purchases (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id    uuid REFERENCES accounts(id),
  source        text NOT NULL CHECK (source IN ('licence_key','paddle','polar','app_store','google_play','steam')),
  external_id   text NOT NULL,              -- licence id, Paddle txn id, Apple originalTransactionId, Play purchaseToken
  product       text NOT NULL,              -- 'pro', 'cloud'
  status        text NOT NULL,              -- 'active','refunded','expired','revoked'
  expires_at    timestamptz NULL,           -- NULL = perpetual
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, external_id)
);

-- Effective entitlements: any active, unexpired purchase grants the product
CREATE VIEW entitlements AS
SELECT account_id, product,
       bool_or(true) AS granted,
       max(expires_at) FILTER (WHERE expires_at IS NOT NULL) AS expires_at,
       bool_or(expires_at IS NULL) AS perpetual
FROM purchases
WHERE status = 'active' AND (expires_at IS NULL OR expires_at > now())
GROUP BY account_id, product;
```

ASP.NET Core endpoint (.NET 8 minimal API; not compiled here; `Db` is your data access helper):

```csharp
app.MapGet("/v1/me/entitlements", async (ClaimsPrincipal user, Db db) =>
{
    var accountId = Guid.Parse(user.FindFirstValue("sub")!);
    var rows = await db.QueryAsync<(string Product, bool Perpetual, DateTimeOffset? ExpiresAt)>(
        "SELECT product, perpetual, expires_at FROM entitlements WHERE account_id = @accountId",
        new { accountId });

    return Results.Ok(rows.ToDictionary(
        r => r.Product,
        r => new { granted = true, perpetual = r.Perpetual, expires = r.ExpiresAt }));
}).RequireAuthorization();
```

Linking a desktop licence to an account (desktop side): the app shows a **device code** ("Go to example.com/link and enter K7Q-4PZ"), the user signs in on the website, the server attaches the licence's `purchases` row to the account. No key is ever entered on the phone.

RevenueCat alternative: RevenueCat can be the entitlement hub for App Store, Play and web purchases (Stripe, and its own Web Billing; Paddle integration **unverified**). Your desktop licence server then posts desktop purchases to RevenueCat or reads RevenueCat's customer info. Simpler for mobile-heavy apps; an extra dependency for a desktop-first one.

## App Review notes template

```text
This app is a free companion remote for [Product] for Windows (https://example.com).
- The app contains no purchases and no links to purchase.            [pattern A]
- Pairing uses a QR code shown by the desktop app; it does not unlock paid features.
- Features that depend on the desktop app's own settings are controlled by the desktop app.
Demo: a recorded video of pairing and use is at [unlisted video URL]. A demo desktop
build can be provided on request. Test account (if sign-in exists): YOUR_TEST_EMAIL / provided in App Store Connect.
```

For pattern B add: "Users who bought [Product] Pro on our website or on Windows can sign in to access it (guideline 3.1.3(b)). The same Pro unlock is available as an in-app purchase ([product id])."

## Decision guide

| Situation | Choose |
|---|---|
| Phone app is a remote/viewer for the desktop app | **A**: free, no paywall, no purchase mentions outside the US |
| Phone app is useful on its own (notes on the go, stats history) | **B**: account + IAP parity |
| Many US iOS users, annual or lifetime plans | **C**: add the US-only web link; re-check Apple's fee once the court sets it |
| You want zero store involvement | Ship a **PWA** companion (no store, no IAP rules) — see [[Web Apps and PWAs Build Guide]] |
| Business-only product sold to organisations | Apple 3.1.3(c) Enterprise Services may apply; confirm before relying on it |
| Android-only companion | Pattern A or B; US external links possible through Google's programme with its service fee |

## Checklist

- [ ] No licence-key field or unlock-QR in the iOS app
- [ ] Pairing QR clearly only pairs (says so in review notes)
- [ ] If any paid feature is reachable on mobile: same unlock available as IAP/Play billing
- [ ] Purchase or "buy on website" copy shown only to US storefront users (check storefront with StoreKit `Storefront.current`) unless you hold a regional entitlement
- [ ] Account deletion in app; Sign in with Apple if other social logins exist
- [ ] Server ingests Paddle/Polar webhooks, App Store Server Notifications V2 and Play RTDN
- [ ] Refund on one rail revokes only that source
- [ ] Desktop app still works offline from its licence file
- [ ] Review notes and demo video ready

## Worked example

How the example projects would handle a phone companion. Fees as of 2026-11-28 where confirmed (Paddle 5% + 50¢; £1 = $1.27 assumed). **Apple and Google rates below were not re-checked this pass**: Apple's Small Business Program 15% is the long-standing rate; Google Play subscriptions via Play billing are 10% service + 5% billing = 15% in the US/UK/EEA from 2026-06-30 (confirmed 2026-12-01); the US link-out fees are **unverified**. Not legal or tax advice.

**1. Audio-switcher tray tool: free phone remote (pattern A)**

| Item | Choice |
|---|---|
| What the phone does | Switch the PC's output device, nudge per-app volume, show which rule is active |
| Price on iOS / Android | Free, no purchases, no "buy" links outside the US |
| Where Pro is sold | Desktop only: £5.99 / $6.99 / €6.99 on your site (≈ £4.30 / $6.14 / €5.06 payout via Paddle; Paddle wants bespoke pricing under $10) or $6.99 on Steam ($4.89 ≈ £3.85) |
| Store fees | None, because the phone app sells nothing |
| What a Free desktop shows on the phone | "Per-app rules are off on this PC" (neutral, no upsell) |
| Review note | Pattern A template above |

Why: a £5.99 one-time unlock is too small to be worth an IAP setup, account system and store review risk. The remote is marketing for the desktop app.

**2. Notes app with sync: mobile app with IAP parity (pattern B)**

The phone app is a real product (reading and writing notes on the go), so Pro must be buyable inside it. Same price everywhere: **£24.99 / $29.99 / €27.99 a year** or **£59 lifetime** (UK and EU prices include VAT; US prices exclude sales tax).

| Rail | UK buyer, £24.99 (VAT £4.17) | US buyer, $29.99 (no VAT) | German buyer, €27.99 (VAT €4.47) |
|---|---|---|---|
| Your website (Paddle 5% + 50¢) | fee £1.64 → **≈ £19.18** | fee $2.00 → **≈ $27.99** | fee €1.86 → **≈ €21.66** |
| iOS IAP (Small Business Program, 15% of the ex-tax price) | 15% × £20.82 = £3.12 → **≈ £17.70** | 15% × $29.99 = $4.50 → **≈ $25.49** | 15% × €23.52 = €3.53 → **≈ €19.99** |
| Google Play subscription (15%, ex-tax) | **≈ £17.70** | **≈ $25.49** | **≈ €19.99** |

Lifetime £59 on iOS (UK): VAT £9.83, net £49.17, 15% = £7.38 → **≈ £41.79**, versus ≈ £45.83 through Paddle. Check that £24.99 / $29.99 / €27.99 and £59 are available as Apple and Google price points in each storefront (**unverified**; both stores use fixed price tiers).

Mix for 1,000 yearly Pro subscribers (illustration, UK prices for simplicity): 700 bought on the web, 200 on iOS, 100 on Android.
- Web: 700 × £19.18 = £13,426
- iOS: 200 × £17.70 = £3,540
- Android: 100 × £17.70 = £1,770
- **Total ≈ £18,736 a year**, against £19,180 if all 1,000 had bought on the web. IAP parity costs about **£444 a year (2.3%)**, far less than losing the mobile buyers.

**3. US iOS link-out (pattern C), illustration only**

A US buyer taps "Buy on our website" (allowed in the US storefront) and pays $29.99 through Paddle: 5% $1.50 + $0.50 = $2.00 → **$27.99**, plus any US sales tax the MoR adds (California and Colorado start taxing downloaded software and SaaS from 2027-01-01). Through IAP the same $29.99 at 15% leaves ≈ **$25.49**. Whether Apple can charge a commission on link-out sales was still before the court as of 2026-11-27 (**unverified**), so put the link behind remote config per storefront.

**4. Entitlement sources for one notes-app user**

| Source row | Status | Effect |
|---|---|---|
| `paddle`, yearly, expires 2027-11-28 | active | Pro on desktop and phone |
| `app_store`, lifetime bought later | active | Pro stays even if the Paddle plan is cancelled |
| Paddle refund of the yearly plan | refunded | Only that row changes; the lifetime row keeps Pro |

Tax: Apple and Google act as the seller for VAT and US sales tax on their sales, like an MoR ([[VAT and Sales Tax for Software Sellers]]). Your income tax depends on where you live, whichever rail sells it: UK about 26% of profit for a basic-rate sole trader in England ([[UK Tax and Business Basics for Selling Software]]); US self-employment tax plus income tax, often 25–30%; EU per your country. Not tax advice.

**5. Second worked example: a B2B SaaS (team timesheets) adding an iPhone app**

The web app sells team plans (£6 / $7 / €7 per user per month, billed to companies through an MoR). Customers want a phone app for clocking in.

| Question | Answer |
|---|---|
| Can the iOS app unlock features for teams who pay on the web? | If the product is sold to organisations for their staff and not to individual consumers, Apple 3.1.3(c) **Enterprise Services** may let it work without IAP. Confirm with App Review before relying on it |
| What if individuals (freelancers) can also buy? | Then single-user plans fall under 3.1.1 / 3.1.3(b): offer an IAP for the individual plan in the app, or don't let individuals sign up in the app at all |
| What does the app show a user with no team? | "Ask your admin to invite you" — no price, no link outside the US |
| Android | Play's payments policy has no direct equivalent of 3.1.3(c) in the fetched text (**unverified**); use the same "no purchase flow in the app" design, or Play billing for individuals |
| Fees | Company plans paid on the web: MoR fee only (~5% + fixed). Individual IAP: 15% (Apple SBP) or 15% via Play billing |

Design: the company admin buys and manages seats on the web; the phone app is a client that signs in with the work account and reads `GET /v1/me/entitlements`. Account deletion and Sign in with Apple rules still apply if you add social logins.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Adding a licence-key field to the iOS app | Banned by 3.1.1; link licences to accounts on desktop/web |
| "Cheaper on our website" button for every country | Only where allowed (US storefront, or with a regional entitlement); decide by storefront |
| Using IP geolocation for link-out rules | Use `Storefront.current` (iOS) and Play's programme enrolment per country |
| Quoting Google Play as "15% on subs" with no detail | 10% service fee + 5% billing fee with Play billing (US/UK/EEA from 2026-06-30) |
| Assuming Apple's US link-out fee is zero forever | Remote-config the link; a court-set fee may apply |
| Separate entitlement checks in each client | One server-side entitlement API fed by all purchase sources |
| Revoking Pro on any refund | Revoke only the refunded source row |
| Forgetting account deletion in an app with sign-up | Required by Apple 5.1.1(v) |

## What great looks like

A mobile companion monetisation plan is ready when:
- [ ] The pattern (A–D) is chosen and written into the App Review notes.
- [ ] No key entry or unlock-QR exists on iOS; pairing QR only pairs.
- [ ] If Pro features are reachable on mobile, the same unlock is sold as IAP/Play billing.
- [ ] Link-outs are shown only for allowed storefronts, controlled by remote config.
- [ ] One entitlement API handles web, desktop, App Store and Play sources with per-source revocation.
- [ ] Prices are modelled per rail with UK/US/EU tax treatment (store = seller of record for its own sales).

## Pitfalls

- **Licence key entry on iOS.** Named in 3.1.1 as forbidden. Link licences to accounts on desktop or web instead.
- **Selling only on the web, unlocking on iOS.** Fails 3.1.3(b) parity. Add the IAP or don't unlock anything on iOS.
- **"Cheaper on our website" in the app outside the US.** Steering. Say it in emails and on your site instead.
- **Geo-checking by IP for the US link.** Apple's rule is about the **storefront**, not the user's location. Use `Storefront.current` (StoreKit 2) to decide.
- **Assuming 0% Apple fee forever.** The court may set a fee; build the link so it can be switched off per storefront by remote config.
- **Two sources of truth.** Desktop checks its own licence, phone checks RevenueCat, website checks Paddle: they drift. One entitlement API.
- **Refund loops.** A user refunds the Apple IAP but keeps a web purchase, or the reverse; revoke per source, not per account.
- **Free companion that's useless on Free.** Reviewers and users treat that as a disguised paywall. Give Free users real value.

## FAQ

**Can an iPhone companion accept the desktop app's licence key?**
No. Guideline 3.1.1 names licence keys (and unlock QR codes) as forbidden unlock mechanisms. Keep the phone app free and let the desktop app enforce Pro.

**Can a notes app's iOS version unlock Pro for someone who paid on the website?**
Yes, under 3.1.3(b) Multiplatform Services, provided the same Pro is also sold as an in-app purchase in the app. The user signs in to an account; the server says what they own.

**Do I have to charge the same price in the app as on my site?**
Apple and Google don't require equal prices, but parity (£24.99 / $29.99 / €27.99 a year everywhere) keeps support simple and avoids "why is it cheaper over there" complaints. Remember you can't tell iOS users outside the US that the web is cheaper.

**Can I add a "Buy on our website" button?**
In the US storefront, yes (Apple's guidelines exempt US apps; Google has a US external-link programme with service fees reported from 2026-10-01). Elsewhere only with a regional entitlement, such as the EU or Japan programmes. Decide by `Storefront.current`, not IP.

**Does a free phone remote need Sign in with Apple?**
Not if it has no accounts. It's only required when you offer other third-party social logins; email or magic-link sign-in alone doesn't trigger it (re-read guideline 4.8 before submitting).

**What about a PWA instead of a store app?**
A PWA avoids store rules and fees entirely, which suits a simple LAN remote. Mobile browsers limit background work and push on iOS, so test what you need ([[Web Apps and PWAs Build Guide]]).

**Who handles VAT on App Store and Play sales?**
Apple and Google act as the seller and handle VAT on their sales, much like an MoR. Your own-site sales still go through your MoR. Not tax advice; see [[VAT and Sales Tax for Software Sellers]].

**What if someone refunds through Apple but also bought on the web?**
Revoke only the Apple source row. If the web purchase is still active, the account keeps Pro. That's why purchases and entitlements are separate tables.
**Can a Discord bot or web SaaS skip the app stores entirely?**
Yes. A PWA or the web app itself needs no store; only native store apps are bound by IAP rules. A Discord bot's premium is governed by Discord's monetisation terms instead ([[Discord Bot Monetisation and Growth]]).

**Does Apple's Enterprise Services rule cover my B2B app?**
Only if it's sold to organisations for their employees or students, not to individuals. Ask App Review if unsure.

## Unverified / changes fast

- Apple's fee on US link-out purchases (proposed 15% in 2026-08; none court-approved as of 2026-11-27).
- How App Review treats a free remote whose UI reflects desktop Pro status (no explicit guideline).
- Google's US service-fee rate on external links/alternative billing from 2026-10-01 and the injunction's end date (sources give 2027-11-01 or 2032-06-30).
- Google Play "consumption-only" access to content bought elsewhere (not in the fetched policy text).
- Sign in with Apple trigger wording (guideline 4.8) and account deletion details: re-read before submission.
- RevenueCat's Paddle/Polar integrations.
- Apple Small Business Program and Google Play 15% rates were not re-checked on 2026-11-28; neither were the UK price points for £24.99 and £59.
- Subscriber mix (700 web / 200 iOS / 100 Android) in the worked example is an illustration.
- Update 2026-12-01: Google Play's 2026 structure confirmed from the Android Developers Blog (via search summary): **10% service fee** (all routes, subscriptions and first $1M of annual earnings) plus **5% billing fee** only with Play billing in the US/UK/EEA, from 2026-06-30. The worked example's 15% for a Play-billed subscription is therefore still correct for these regions; non-subscription rates depend on install cohort.
- Apple EU fee terms (26% / 20% / 15% with reduced rates) are from press reports of the 2026 changes, not Apple's own pages.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — App Store Review Guidelines, Play policies and their change logs.
- [[Official Documentation Directory]] — StoreKit 2, App Store Server Notifications, Play Billing docs.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how desktop-first apps share accounts with mobile.
- [[Reference Repos - Security and Password Apps]] — open-source security apps with mobile clients and account sync.
- Apple App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Google Play Payments policy: https://support.google.com/googleplay/android-developer/answer/9858738
- Paddle pricing: https://www.paddle.com/pricing

## Sources

- https://developer.apple.com/app-store/review/guidelines/ — 3.1.1, 3.1.1(a), 3.1.3(a)–(g), 3.1.4, US storefront exemption (fetched 2026-11-28; no last-updated date shown on the page)
- https://support.google.com/googleplay/android-developer/answer/9858738 — Payments policy sections 1–4, 8–9 (fetched 2026-11-28)
- https://support.google.com/googleplay/android-developer/answer/15582165 — US external content links / alternative billing programme notice (search result, 2026-11)
- https://technologylaw.fkks.com/post/102mp7y/update-your-app-external-purchase-developments-for-apple-google — US Google fees from 2026-10-01 (law-firm summary, 2026-11)
- https://www.macrumors.com/2025/11/05/google-epic-games-antitrust-settlement — settlement fee structure (2026-11)
- https://www.paddle.com/pricing — 5% + 50¢, bespoke under $10 (shared fact sheet, 2026-11-28)
- https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027 — CA/CO software tax from 2027-01-01 (fact sheet, 2026-11-28)
- https://android-developers.googleblog.com/2026/06/play-expanded-billing.html — Play service fee 10%, billing fee 5%, from 2026-06-30 in US/UK/EEA (search summary, 2026-12-01).
- https://www.macrumors.com/2026/08/13/app-store-fees-apple-link-outs/ — Apple's proposed 15% US link-out commission (search summary, 2026-12-01).
- https://thenextweb.com/news/apple-eu-app-store-fees-dma-core-technology-commission — EU fee changes reported 2026-08 (search summary, 2026-12-01).

## Related

- [[Selling Apps MOC]]
- [[Store Fees and Alternative Distribution 2026]]
- [[In-app Purchases and Subscriptions]]
- [[Mobile Companion Apps Build Guide]]
- [[Cross-platform Companion Apps]]
- [[Licensing and Anti-Piracy]]
- [[Licence Server and Activation Backend]]
- [[Monetisation and Payments]]
- [[Selling to Businesses]]
- [[Discord Bot Monetisation and Growth]]
- [[Sleek Mobile App UI References]]
