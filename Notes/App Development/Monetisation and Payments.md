---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, monetisation]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "Business models, 2026 paywall/trial/churn benchmarks (RevenueCat SOSA 2026, Adapty 2026), a paywall template, step-by-step RevenueCat setup for Expo, ads, AI credits, web checkout with Stripe, LTV maths and store fee summary for mobile apps."
use-when: ["choosing a business model for a mobile app", "designing a paywall and choosing trial length and plans", "setting up RevenueCat in an Expo app", "adding a Stripe web checkout or link-out", "estimating revenue per install or LTV", "pricing an AI-heavy app so token costs stay covered"]
stack: [revenuecat, stripe, expo, react-native, storekit2, play-billing, admob]
level: intermediate
verified: 2026-11-27
---

# Monetisation and Payments

> [!summary] TL;DR
> - **Default:** a subscription with an **onboarding paywall** after the aha moment, annual pre-selected (A/B test it), trial length tested; judge every test on **LTV, not conversion**.
> - **Hard paywalls convert about 5× better** than freemium at day 35 (10.7% vs 2.1%) and earn $3.09 vs $0.38 per install by day 60 (RevenueCat SOSA 2026; vendor data).
> - **Day 0 is everything:** 44.5% of purchases happen on day 0; 55% of 3-day-trial cancellations too.
> - **Rails:** RevenueCat over StoreKit 2 + Play Billing for in-app (free to $2,500 MTR, then 1%); Stripe (or Paddle / Stripe Managed Payments as merchant of record) for web, desktop and US link-outs.
> - **Fees:** Apple 15% in the Small Business Program; Google 10% service + 5% Play Billing fee (US/EEA/UK, from 2026-06-30). Full detail in [[Store Fees and Alternative Distribution 2026]].
> - **For gamers' tools:** test a lifetime tier; gamers resist subscriptions for small utilities.

## Use this note when
- You're deciding how the app makes money and what the paywall looks like.
- **Read instead:** [[In-app Purchases and Subscriptions]] for StoreKit 2 / Play Billing code and server verification; [[Store Fees and Alternative Distribution 2026]] for commissions and the US/EU/Japan rules; [[Pricing Models for Desktop Utilities]] and [[Selling Apps MOC]] for desktop licensing; [[Free vs Pro Feature Splits]] for what to put behind the paywall; [[Dark Patterns and Ethical Monetization]] for where persuasion becomes manipulation; [[Monetisation]] for Roblox.

The benchmarks are mostly from RevenueCat's *State of Subscription Apps 2026* (SOSA: 115K+ apps, $16B+ revenue, FY2025 data) and Adapty's *State of Paywalls 2026*. Both are vendors, so treat the numbers as directional.

## Models

| Model | Works for | Watch-outs |
|---|---|---|
| **Subscription** (weekly/monthly/annual) | Ongoing value: content, tools, AI, fitness | Churn. Must keep delivering value |
| **Freemium** (free core, paid upgrade) | Network or viral products, wide top of funnel | Converts far worse than hard paywalls |
| **Hard paywall / trial-gated** | Clear, immediate value | Fewer users, needs a strong onboarding pitch |
| **One-time purchase / lifetime** | Utilities, pro tools, desktop apps | No recurring revenue; add paid upgrades or a lifetime tier |
| **Consumables / credits** | AI generations, exports, boosts | Feels transactional; must show balance clearly |
| **Ads** (rewarded, interstitial, banner) | Casual games, high-volume free apps | Hurts UX. Start with rewarded ads only |
| **Hybrid** (subscription + IAP/ads) | Mature apps | Keep subscription at the centre. Segment who sees ads vs offers |

**By the kind of app you build:**

| App type | Suggested model |
|---|---|
| Gaming utility / companion | Freemium with a Pro unlock (subscription *or* lifetime). Gamers dislike subscriptions for small tools, so test a lifetime tier |
| Windows tray tool (desktop + phone companion) | One-time desktop licence via your website; free companion app that unlocks with the same account (see [[Cross-platform Companion Apps]]) |
| Security app (password manager, encrypted backup) | Subscription (sync and breach monitoring are ongoing costs). A generous free tier builds trust (see [[Selling a Security App]]) |
| Productivity / habit | Onboarding paywall with a trial; annual default |
| AI-heavy app | Subscription with usage caps per tier, plus optional credit packs. AI cost per user must stay well under price (see [[Building with AI]]) |
| Casual mobile game | Rewarded ads + IAP (remove ads, cosmetics); see [[Mobile Game Trends 2025-2026]] |

## Decision guide

| If… | Then |
|---|---|
| Value is obvious in the first session | Hard paywall / trial-gated onboarding |
| Value grows with use (history, sync) | Freemium with a limit (for example 3 saved items), paywall at the limit |
| You have real ongoing costs (servers, AI, sync) | Subscription; never lifetime-only |
| Your audience hates subscriptions (gamers, power users) | Lifetime tier at roughly 2–3× the annual price, alongside annual |
| Low intent, huge volume | Ads (rewarded first) + "remove ads" IAP |
| Users pay on the web already | Stripe web checkout + RevenueCat to unify entitlements |

## Benchmarks worth knowing

**Hard paywall vs freemium:**
- Day-35 trial-to-paid: **10.7% vs 2.1%** (about 5×).
- Revenue per install at day 60: **$3.09 vs $0.38**.
- Year-1 retention of yearly subscribers is about the same (27% vs 28%).

**Trials:**
- Trials of 17–32 days convert **42.5%** (median). Trials under 4 days convert 25.5%.
- Yet 46.5% of apps use trials of 4 days or less.

**Early churn:**
- **55% of 3-day-trial cancellations happen on Day 0** (84% by Day 1).
- 35% of annual cancellations happen in month 1.
- **95% of cancelled annual subscribers never come back.**

**Billing failures:**
- 31% of Google Play cancellations are billing failures, vs 14% on the App Store.
- Fixing grace periods and billing retries could recover 15–20% of lost Android revenue.

**Market spread:**
- The top 25% of apps grew MRR 80%+. The bottom 25% shrank more than 33%.
- New subscription apps launching each month: about 2K (2022) → 14.7K (2026-01).

**AI apps (SOSA 2026):** about 41% more year-1 LTV per payer ($30.16 vs $21.37 median), but monthly plans retain about 36% worse over 12 months.

## Paywall and pricing best practice (Adapty 2026 unless noted)

**Placement:**
- An **onboarding paywall** beats an in-app one (1.35% vs 0.89% conversion with a trial).
- 44.5% of all purchases happen on Day 0.
- Design onboarding and the paywall as one funnel (see [[Retention Onboarding and Push]]).

**Plans:**
- Weekly + 3-day trial had the highest 12-month LTV. Weekly plans were 55.6% of revenue in 2025.
- Annual with no trial was the worst.
- Health & Fitness skews to annual plans.

**Trials by category:**
- Help: Utilities, Health & Fitness, Education, Photo & Video.
- Often skip: Productivity, Lifestyle, Design, Entertainment.

**Default plan:**
- Pre-selection strongly steers what people buy. **A/B test which plan is pre-selected.** Sources conflict on whether annual or weekly wins.

**Price:**
- Higher-priced apps earn about 3× the LTV.
- Judge price tests on **LTV, not conversion**.
- Test a price rise at least once a year.

**Discounts:**
- About 9 in 10 subscriptions sell at full price.
- Use a 24h welcome offer only for users who close the onboarding paywall.

**Design:**
- Fit the paywall on one screen.
- Include a Free vs Pro table and social proof.
- Structural tests beat copy and colour tweaks.

**Localisation:**
- Localisation had the highest test win rate (62%).
- Set regional prices for at least Europe and APAC.

**Experimentation:**
- Top apps run about 15 experiments a year.

### Paywall screen template

```text
[Close X: visible, top corner; hiding it risks rejection and angry reviews]
Headline: the outcome, not the feature ("Plan every raid in seconds")
3 benefit rows with icons (what Pro unlocks)
Free vs Pro table (3–5 rows)
Plan picker: Annual (pre-selected, "Save 40%" vs monthly) | Monthly | [Lifetime]
Trial line: "7 days free, then $29.99/year. Cancel anytime."
Primary button: "Start free trial"
Small print: auto-renewal terms · Restore purchases · Terms · Privacy
```

Apple requires price, duration and renewal terms to be clear on the paywall, with working Terms and Privacy links and a Restore button (see [[Shipping to the App Stores]]). Don't use fake countdown timers or pre-ticked upsells (see [[Dark Patterns and Ethical Monetization]]).

### Price ladder starting points (US, adjust per test)

| App type | Monthly | Annual | Lifetime |
|---|---|---|---|
| Small utility / companion | $2.99 | $14.99–19.99 | $29.99–39.99 |
| Productivity / habit | $4.99–6.99 | $29.99–39.99 | $79.99 (optional) |
| Security app with sync | $2.99–4.99 | $24.99–39.99 | rarely |
| AI-heavy app | $9.99–19.99 | $59.99–99.99 | no (ongoing cost) |

These are common market price points (**unverified** as benchmarks); RevenueCat's report has category medians.

## Step-by-step: RevenueCat in an Expo app

1. **Stores first.**
   - App Store Connect: create a subscription group and products (for example `pro_monthly`, `pro_annual`), plus a non-consumable `pro_lifetime` if you want one. Accept the Paid Apps agreement.
   - Play Console: create subscriptions with base plans and offers. Link a service account so RevenueCat can validate purchases, and turn on Real-time Developer Notifications.
2. **RevenueCat dashboard.**
   - Create a project with an iOS app and an Android app. Each app gets its own **public SDK key**.
   - Add the products, then create an **entitlement** `pro` and attach every product that unlocks Pro.
   - Create an **offering** `default` with packages (`$rc_monthly`, `$rc_annual`, `$rc_lifetime`).
   - Optional: design the paywall in RevenueCat Paywalls so you can change it without an app update.
3. **Install** (Expo needs a development build, not Expo Go):

Not run — check before use.
```sh
npx expo install react-native-purchases react-native-purchases-ui expo-dev-client
```

4. **Configure once at startup**, and log in with your backend's user ID so webhooks map to real users:

Not run — check before use.
```tsx
// src/lib/purchases.ts
import { Platform } from "react-native";
import Purchases, { LOG_LEVEL, type PurchasesPackage } from "react-native-purchases";

export async function initPurchases(userId?: string) {
  if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.VERBOSE);
  Purchases.configure({
    apiKey: Platform.OS === "ios"
      ? process.env.EXPO_PUBLIC_RC_IOS_KEY!       // public SDK keys are designed to ship in apps
      : process.env.EXPO_PUBLIC_RC_ANDROID_KEY!,
  });
  if (userId) await Purchases.logIn(userId);      // e.g. the Supabase user id
}

export async function isPro() {
  const info = await Purchases.getCustomerInfo();
  return typeof info.entitlements.active["pro"] !== "undefined";
}

export async function buy(pkg: PurchasesPackage) {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return typeof customerInfo.entitlements.active["pro"] !== "undefined";
  } catch (e: any) {
    if (!e.userCancelled) throw e;                 // a cancel is not an error
    return false;
  }
}

export const restore = () => Purchases.restorePurchases();
export const loadOffering = async () => (await Purchases.getOfferings()).current;
```

5. **Gate features on the entitlement**, never on product IDs. The UI checks `isPro()` (or the `useIsPro()` hook in [[In-app Purchases and Subscriptions]]). The server checks its own `entitlements` table, filled by the RevenueCat webhook (see [[Backend Services and Auth]]).
6. **Test.**
   - iOS: a StoreKit configuration file for local runs, then sandbox testers on TestFlight.
   - Android: license testers on the internal track.
   - Check RevenueCat's sandbox data toggle, and that webhooks arrive with `environment: SANDBOX`.
7. **Experiments:** once you have traffic, run RevenueCat Experiments (2–4 offering variants) and judge on LTV.

RevenueCat's docs note that Expo Go has a Preview API mode that mocks native calls, so the app runs but real purchases don't. Do a full native rebuild after installing, or you'll see `NativeEventEmitter` invariant errors.

A simple paywall screen using the offering:

Not run — check before use.
```tsx
// app/paywall.tsx
import { useEffect, useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Linking } from "react-native";
import { router } from "expo-router";
import type { PurchasesPackage } from "react-native-purchases";
import { loadOffering, buy, restore } from "@/lib/purchases";

export default function Paywall() {
  const [pkgs, setPkgs] = useState<PurchasesPackage[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    loadOffering().then((o) => {
      const list = o?.availablePackages ?? [];
      setPkgs(list);
      setSelected(list.find((p) => p.packageType === "ANNUAL")?.identifier ?? list[0]?.identifier ?? null);
    });
  }, []);
  if (!pkgs) return <ActivityIndicator />;
  const chosen = pkgs.find((p) => p.identifier === selected);
  return (
    <View style={{ padding: 24, gap: 12 }}>
      <Pressable accessibilityLabel="Close" onPress={() => router.back()}><Text>✕</Text></Pressable>
      <Text style={{ fontSize: 28, fontWeight: "700" }}>Plan every raid in seconds</Text>
      {pkgs.map((p) => (
        <Pressable key={p.identifier} onPress={() => setSelected(p.identifier)}
          accessibilityState={{ selected: p.identifier === selected }}>
          <Text>{p.product.title}: {p.product.priceString}</Text>
        </Pressable>
      ))}
      <Pressable disabled={!chosen} onPress={async () => { if (chosen && await buy(chosen)) router.back(); }}>
        <Text>Continue</Text>
      </Pressable>
      <Text style={{ fontSize: 12 }}>Auto-renews until cancelled. Cancel anytime in Settings.</Text>
      <Pressable onPress={restore}><Text>Restore purchases</Text></Pressable>
      <Pressable onPress={() => Linking.openURL("https://yourdomain.app/terms")}><Text>Terms</Text></Pressable>
      <Pressable onPress={() => Linking.openURL("https://yourdomain.app/privacy")}><Text>Privacy</Text></Pressable>
    </View>
  );
}
```

## Payment rails

### Store billing fees (summary)
- **Apple Small Business Program (checked on Apple's page, 2026-11):**
  - **15%** commission on paid apps and IAP if your proceeds were **≤ $1M** in the previous calendar year (new developers qualify too);
  - proceeds count across all your *associated* developer accounts;
  - if you pass $1M during the year, the standard rate applies to later sales; you can re-qualify the year after you drop back under;
  - Apple's page also lists a further reduced 10% rate for developers on the EU alternative terms and for subscriptions after their first year;
  - you must **enrol** (it isn't automatic). Changes apply 15 days after the end of the fiscal month in which you're approved;
  - new in 2026: enrolled developers with fewer than 2M first-time downloads can use Apple Foundation Models on Private Cloud Compute at no cloud API cost (see [[Building with AI]]).
- **Google Play (new model, from 2026-06-30 in EEA/UK/US):**
  - service fee **10%** on the first $1M of annual earnings and on all auto-renewing subscriptions, whatever the payment route;
  - IAP on new installs (above the $1M tier): 20%;
  - 15% on new installs in the Apps Experience / Play Games Level Up programmes (rate cards from 2026-09-30);
  - **+5% billing fee** only if you use Play Billing in the EEA, UK and US; alternative billing and external links have no billing fee (Google's 2026-06 "Play expanded billing" post);
  - rollout: Australia by 2026-09-30, Korea and Japan by 2026-12-31, the rest of the world by 2027-09-30;
  - older Help Center pages still say 15%, so check your Play Console.
- **Apple US external links:**
  - after the 2025-12 Ninth Circuit ruling, US apps can link to web checkout (Stripe, Paddle);
  - Apple can't charge a commission on these purchases **until the district court sets a fee**. Apple proposed 15% (half its commission) in 2026-08; no approved rate found as of 2026-11-27 (**unverified**);
  - Apple may require the link to be no more prominent than IAP;
  - the 3.1.1(a) entitlement text was rewritten in 2026-10.
- **EU and Japan:** see [[Store Fees and Alternative Distribution 2026]].

### RevenueCat
- **What it does:** wraps StoreKit and Play Billing behind one SDK, with receipt validation, entitlements, webhooks and analytics.
- **Pricing (2026-11):** free up to $2,500 monthly tracked revenue, then 1% of tracked revenue (an older plans page still shows $1,000).
- **Experiments:** A/B tests 2–4 paywall configurations (price, trial, durations) without an app update. Available on Pro and Enterprise plans.
- **With Superwall:** pick **one** tool to own each price split. Overlapping experiments on the same paywall are the main risk.
- **Alternatives:** Adapty, Qonversion, Glassfy; raw StoreKit 2 + Play Billing (see [[In-app Purchases and Subscriptions]]).

### Stripe (web, SaaS, desktop, US link-outs)
- **Stripe Managed Payments** = Stripe as **merchant of record**, so it handles global sales tax/VAT for digital products.
  - Generally available in the API from 2026-04 (Checkout Sessions, Payment Links).
  - **+3.5%** per transaction on top of standard processing fees.
- Paddle (a competitor) argues Stripe's MoR is only partial.
- **Alternatives:** Paddle, Lemon Squeezy, or a plain Stripe account where you handle tax yourself (see [[VAT and Sales Tax for Software Sellers]]).
- **One user, two rails:** if someone pays on the web (Stripe) and on iOS (IAP), RevenueCat can import Stripe purchases so one entitlement covers both.

A minimal Stripe Checkout session for a web purchase (server side):

Not run — check before use.
```ts
// app/api/checkout/route.ts (Next.js)
import Stripe from "stripe";
import { getUserFromBearer } from "@/lib/auth";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const user = await getUserFromBearer(req);
  if (!user) return new Response("Unauthorised", { status: 401 });
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: process.env.STRIPE_PRICE_PRO_ANNUAL!, quantity: 1 }],
    client_reference_id: user.id,                       // map the webhook back to your user
    customer_email: user.email ?? undefined,
    success_url: "https://yourdomain.app/thanks?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: "https://yourdomain.app/pricing",
    automatic_tax: { enabled: true },                   // needs Stripe Tax set up, or use Managed Payments
  });
  return Response.json({ url: session.url });
}
```

The `checkout.session.completed` and `customer.subscription.*` webhooks then write the same `entitlements` table as RevenueCat (verify with `stripe.webhooks.constructEvent` on the raw body; see [[Backend Services and Auth]]).

### Ads (if you must)
- **AdMob** (Google) with mediation (AppLovin MAX, ironSource/Unity LevelPlay) is the common stack. In Expo, `react-native-google-mobile-ads` needs a development build.
- **Rewarded ads first** ("watch to unlock one extra export"). Interstitials hurt retention; banners earn little.
- Ads mean **tracking disclosures**: ATT prompt on iOS for personalised ads, consent (UMP) in the EEA/UK, privacy label and Data safety entries.
- Offer "Remove ads" as a non-consumable IAP.
- Full guide with consent order, mediation, eCPM ranges and Expo/Flutter code: [[Mobile Ad Monetisation]].

### AI credits
For AI-heavy apps, combine a subscription allowance with consumable top-ups:

| Plan | Monthly allowance | Your AI cost cap | Price |
|---|---|---|---|
| Free | 20 requests | ≤ $0.05/day per user | $0 |
| Pro | 1,000 requests | ≤ $0.50/day per user | $9.99/mo |
| Credit pack | +500 requests | per use | $4.99 consumable |

Grant consumable credits **server-side once per transaction ID** (idempotent) and decrement on the server before each AI call (see [[Building with AI]] and [[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

## LTV maths (quick)

```text
LTV per install ≈ install→trial rate × trial→paid rate × average revenue per payer over 12 months × (1 − store fee)
Example: 0.10 × 0.40 × $30 × 0.85 ≈ $1.02 per install
Max sustainable cost per install (paid ads) ≈ LTV × 0.5 to 0.7 (leave margin for refunds, tax, AI costs)
```

Track these in PostHog or RevenueCat charts (see [[Analytics Crash Reporting and Experiments]]).

## Regional pricing and tax (UK, US and EU examples)

- **Shelf prices and tax differ by region.** UK and EU store prices *include* VAT (a £2.99 UK price is £2.49 ex VAT at 20%; EU rates vary by country, roughly 17–27%). US prices are shown *without* sales tax, which is added at checkout where it applies. In every case the store takes its commission from the ex-tax amount and remits the tax itself.
- **Set local prices deliberately** rather than letting the store convert from USD: $2.99 / £2.99 / €2.99 and $14.99 / £14.99 / €14.99 read better than £2.79 / €13.49.
- **Your own web checkout** (desktop licences, web subscriptions): you are responsible for VAT / sales tax yourself unless a merchant of record handles it, for example UK VAT over the registration threshold, EU VAT on digital sales to EU consumers from the first sale (via OSS), and US state sales tax once you pass a state's economic-nexus threshold. See [[VAT and Sales Tax for Software Sellers]].
- **Linking out to a web checkout from iOS** depends on the storefront: allowed in the US under the link-out ruling, under Apple's alternative terms in the EU, and not yet in the UK under the standard rules (the CMA's steering decision is pending as of 2026-11-28). See [[Store Fees and Alternative Distribution 2026]].

## Worked example

**App:** an example workout logger (Expo) with no server in v1 (everything stored on the device), Sentry free tier, Apple and Google developer fees. Question: subscription, lifetime or freemium, and at what price?

**Step 1 — what's free vs paid.** Free must be genuinely useful or nobody keeps logging: unlimited workouts, rest timer, CSV export. Pro: unlimited saved routines, full progress-chart history, home-screen widgets, Apple Health / Health Connect sync. See [[Free vs Pro Feature Splits]].

**Step 2 — model.** No ongoing per-user cost in v1 → a **lifetime unlock is safe**. Add an annual option only when cloud backup or coached programmes (real ongoing costs) ship. The decision-table row "Your audience hates subscriptions" applies to many gym-goers who already pay for a membership.

**Step 3 — numbers (illustrative).**

| Plan | US price | UK price (incl. 20% VAT) | Net after ~15% store fee | Notes |
|---|---|---|---|---|
| Lifetime Pro | $9.99 | £7.99 (£6.66 ex VAT) | ~$8.49 / ~£5.66 | Main offer |
| Annual Pro (later, with cloud backup) | $11.99/yr | £9.99/yr (£8.33 ex VAT) | ~$10.19 / ~£7.08 per year | Lifetime price moves to ~2.5× annual ($29.99 / £24.99) when backup ships |

At 2% install → Pro conversion and 10,000 installs a year: 200 × roughly $8 ≈ $1,600/year. That's a side income, so the business case leans on **the annual tier once cloud backup and programmes ship**, not on the lifetime unlock alone.

**Step 4 — paywall placement.** No onboarding paywall in v1: an app that asks for money before you've logged one workout loses people who haven't seen value yet. Show Pro when the user taps a Pro feature (a fourth routine, the full chart history) and once in Settings. Judge by revenue per install over 60 days, not conversion; test an onboarding paywall later as an experiment.

**Step 5 — RevenueCat setup.** One entitlement `pro`, one non-consumable `pro_lifetime`, offering `default`. Use the paywall screen above with one package and no trial line.

**A contrasting example: a web SaaS.** A small invoicing SaaS with real server costs sells only on the web, so there's no store fee: Stripe Checkout (or a merchant of record for VAT) with monthly and annual plans, a 14-day trial without a card, and pricing tests judged on revenue per signup. Lifetime deals are risky here because hosting costs never stop.

**Step 6 — what would change the plan.** If cloud backup ships → add annual, keep lifetime for early buyers (grandfather them, never take features away). If conversion is under 1% after 3 months → test a lower price ($6.99 / £4.99) **and** a higher one ($14.99 / £12.99) one at a time, judged on revenue.

## What great looks like (monetisation acceptance bar)

- [ ] **The model is written down with the reason** (costs per user, audience attitude, value timing) and the free tier is genuinely useful.
- [ ] **One paywall component** serves every placement, receives a `placement` parameter, and is tracked per placement.
- [ ] **The paywall passes the polish bar:** outcome headline, 3 benefits, plan cards with store-localised prices and per-month equivalents, a recommended plan highlighted (not hidden-preselected), trial terms in plain words, visible close, Restore, Terms, Privacy; looks at home next to [[Sleek Mobile App UI References]] in light and dark mode.
- [ ] **Entitlement truth lives on the server** and every rail (App Store, Play, Stripe) writes the same table.
- [ ] **Unit economics hold at worst-case fees** and, for AI/sync apps, cost per active user is tracked against plan price.
- [ ] **An experiment backlog exists** with the first test scheduled, each with hypothesis, metric (revenue per install or LTV), sample size and end date.
- [ ] **Cancellation and refunds are handled kindly:** manage-subscription link, grace periods on, a downgrade/pause path, data kept after lapse.
- [ ] **No dark patterns:** no fake timers, no confirm-shaming, no hidden auto-renew, no blocking the close button ([[Dark Patterns and Ethical Monetization]]).

## Experiment plan template (copy per test)

```text
Test name:        paywall-annual-vs-weekly-preselect-2027-01
Hypothesis:       Pre-selecting annual (vs weekly) raises 60-day revenue per install
                  because fewer users churn after week 1.
Owner tool:       RevenueCat Experiments (only tool touching this paywall)
Audience:         New installs, iOS + Android, all regions, onboarding placement only
Variants:         A = weekly pre-selected (control), B = annual pre-selected
Primary metric:   Revenue per install at day 60 (realised + projected renewals)
Guardrails:       Refund rate, D7 retention, 1-star reviews mentioning price
Sample size:      ~8,000 paywall views per variant (see calculator in Analytics note)
Duration:         Until sample reached AND at least 2 full weeks; no peeking-based stop
Decision rule:    Ship B if revenue/install ≥ +5% with guardrails within ±1 pt
Result + note:    (filled in after; link the dashboard)
```

See [[Analytics Crash Reporting and Experiments]] for the sample-size calculator.

## Pricing across countries

- **Use the stores' local price tools.** Apple sets prices per storefront from a base price with automatic equalisation for currency and tax, which you can override per country; Play lets you set local prices or apply pricing templates. Review the generated prices for psychological endings (`£4.99`, `€5,49`, `R$ 24,90`, `¥800`).
- **Purchasing-power adjustments:** lower prices in lower-income markets often raise total revenue (more buyers) without hurting high-income markets; test region by region, starting with your top 5 markets by installs.
- **Never hard-code currency text** in the paywall; display the store's formatted price string ([[In-app Purchases and Subscriptions]]).
- **Annual "save X%" claims** must be computed from the actual local prices, per storefront.

## Second worked example — an AI chat companion app (subscription with usage caps)

**App:** an example Expo app with an AI study tutor. Each message costs real money (model API), so pricing must cover variable costs and stop abuse.

**Step 1 — cost model.** Average 40 messages per active day per heavy user; blended cost per message (input + output tokens, cached system prompt) estimated from a week of beta logs, e.g. $0.002. Heavy user cost ≈ $0.08/day ≈ $2.40/month.

**Step 2 — plans.**

| Plan | Allowance | Price (US example; local tiers elsewhere) | Max cost at full use | Gross margin at full use (after ~15% store fee) |
|---|---|---|---|---|
| Free | 15 messages/day, smaller model | $0 | ~$0.45/month | Negative, capped |
| Weekly | Fair-use 150 messages/day | $4.99/week | ~$9/month at cap | Healthy for typical use; watch heavy users |
| Annual | Same allowance | $59.99/year | ~$9/month at cap | Thin for the heaviest users; fine on average |
| Credit pack | +300 messages | $4.99 consumable | $0.60 | High |

**Step 3 — enforcement on the server.** Per-user daily counters, model routing (smaller model for free tier), hard cap with a friendly "You've reached today's limit" sheet that offers upgrade or credits; consumables via the ledger in [[In-app Purchases and Subscriptions]]; abuse controls from [[Building with AI]].

**Step 4 — paywall.** After the first answered question (the aha moment), show the onboarding paywall with weekly and annual; test pre-selection (template above). Disclose the AI provider and get consent before sending personal data (Apple 5.1.2(i)).

**Step 5 — watch.** Cost per paying user per month, share of users hitting caps, refund rate, and SOSA's warning that AI apps' monthly plans retain worse — so annual plans and real study progress features carry retention.

## Common AI mistakes on monetisation

| Mistake | Fix |
|---|---|
| Recommends lifetime-only for an app with AI or sync costs | Subscription (lifetime only where per-user cost is ~0) |
| Designs a paywall with no close button or a delayed close | Visible close from the first frame |
| Hard-codes "$4.99" and "Save 50%" | Store-localised prices; computed savings per storefront |
| Judges a price test on conversion rate | Revenue per install / LTV |
| Runs RevenueCat Experiments and Superwall on the same paywall | One owner per paywall |
| Shows the paywall before any value in every app | Onboarding paywall only when value is clear in the first session |
| Ignores grace periods and billing retry | Turn them on; message users in-app |
| Treats client purchase events as revenue | Webhook-driven server revenue |

## Pitfalls
- **Don't unlock on the client from a purchase callback alone.** Re-check entitlements after app start and on the server.
- **Restore purchases** must be visible. Reviewers test it.
- **Price changes on existing subscribers** need store consent flows in some regions. RevenueCat emits `PRICE_INCREASE_CONSENT_*` events.
- **Family Sharing / refunds** can remove access. Handle `EXPIRATION` and refunds gracefully, and don't delete user data.
- **Sandbox renewals are accelerated** (minutes, not months). Don't judge churn from sandbox.
- **Lifetime-only with ongoing server costs** eventually loses money. Keep a subscription for anything with AI or sync costs.
- **Discounting too early.** Nine in ten subscriptions sell at full price; discounts train users to wait.
- **Running two experiment tools on one paywall.** Results become meaningless.
- **Advertising a cheaper web price in screenshots.** Guideline 2.3.14.

## Checklist
- [ ] Model chosen and written down with the reason.
- [ ] Small Business Program enrolled; Play payments profile checked.
- [ ] Paywall has outcome headline, plans, trial terms, Restore, Terms, Privacy, close button.
- [ ] Entitlement checked at launch and on the server.
- [ ] Grace periods on both stores.
- [ ] Funnel events from onboarding to purchase in analytics.
- [ ] First experiment planned (pre-selected plan or trial length).
- [ ] AI cost per user per day capped below plan price.
- [ ] Local prices (USD, GBP, EUR…) set deliberately; VAT / sales tax handled on any web checkout.

## FAQ

**Subscription or one-time price for a small utility?**
One-time or lifetime when there's no ongoing cost per user; subscription when you run servers, sync or AI. Many apps offer both, with lifetime at about 2–3× the annual price.

**Hard paywall or freemium?**
Vendor data says hard paywalls earn far more per install (about $3.09 vs $0.38 by day 60), but for trust-sensitive apps (security, privacy) a useful free tier usually matters more. Test, judged on revenue per install.

**How long should a free trial be?**
Longer trials (17–32 days) convert better in RevenueCat's data, but short trials on weekly plans can win on LTV. Test 7 vs 14 days first.

**Do I need RevenueCat if I only sell one lifetime unlock?**
Not strictly; StoreKit 2 and Play Billing can do it. RevenueCat saves cross-platform work and is free until $2,500 monthly tracked revenue.

**Can I sell the desktop licence inside the phone app?**
Not through a web link on iOS outside the US link-out rules; you can recognise a licence bought elsewhere and offer the same unlock via IAP. See [[Mobile Companion App Selling Tied to a Desktop Licence]].

**What's a reasonable starting price?**
For a small utility, 2.99/month, 14.99/year or 29.99 lifetime in the local currency ($, £ or €) are common starting points (market convention, not a benchmark). Test upward before downward.

**Should I add ads?**
Only for high-volume, low-intent apps, and rewarded first. For utilities and security apps ads cost trust; see [[Mobile Ad Monetisation]].

**How do I handle a price rise for existing subscribers?**
Use the stores' price-increase flows (some regions need consent) or keep existing subscribers on their price. Announce it in the app first; see [[Post-Launch Updates and Pricing Changes]].

**Weekly plans feel aggressive. Should I offer them?**
They earn well in some categories (vendor data), but they suit apps with immediate, repeated value. For utilities and tools, monthly/annual/lifetime is usually fairer and earns better reviews. Test, and judge on LTV and refund rate.

**How do I make the paywall look premium?**
Use the app's own design tokens, real product imagery (a screenshot of the Pro feature in use), generous spacing, one accent colour for the primary button, and native sheets. Compare with [[Sleek Mobile App UI References]]; the system `SubscriptionStoreView` or RevenueCat Paywalls are good baselines.

## Unverified / changes fast
- The US link-out fee (Apple proposed 15%; court decision pending as of 2026-11-27).
- Google rate-card numbers above $1M and for programmes (images in the announcement).
- Price ladder starting points (market convention, not a benchmark).
- RevenueCat Experiments plan availability.
- Stripe US card rate and Managed Payments +3.5% (check pricing pages).
- UK VAT registration threshold, EU OSS details and US state sales-tax nexus thresholds (check HMRC, the EU OSS pages and state revenue sites before relying on them).
- Worked-example prices and conversion rates are illustrative; the AI tutor example's per-message cost is a placeholder to replace with measured costs.
- US link-out fee status re-checked 2026-12-01 via news search: still with the district court, no final rate found.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — App Review 3.1.x and Play payments policies.
- [[Reference Repos - Mobile Apps]] — open-source apps with paywalls to compare.
- [[Blogs, Newsletters and Communities]] — RevenueCat blog, Sub Club and indie revenue communities.
- RevenueCat State of Subscription Apps 2026: https://www.revenuecat.com/state-of-subscription-apps-2026/
- Apple App Store Small Business Program: https://developer.apple.com/app-store/small-business-program/
- Stripe Checkout docs: https://docs.stripe.com/payments/checkout
- Android Developers Blog, "A new era for choice and openness": https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html

## Sources
- https://www.revenuecat.com/state-of-subscription-apps-2026/ — SOSA 2026 (checked 2026-11)
- https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026 (2026-11)
- https://9to5mac.com/2026/03/04/new-report-looks-into-the-sustainability-of-the-subscription-app-market-for-2026/ (2026-11)
- https://heise.de/-11310636 (2026-11)
- https://adapty.io/blog/high-performing-paywall-2026/ (2026-11)
- https://adapty.io/blog/paywall-optimization-tests/ (2026-11)
- https://www.revenuecat.com/blog/growth/paywall-placement/ (2026-11)
- https://www.revenuecat.com/blog/growth/hybrid-monetization-techniques (2026-11)
- https://unity.com/blog/iap-to-hybrid-monetization (2026-11)
- https://adapty.io/blog/markdown/hybrid-monetization-for-subscription-apps.md (2026-11)
- https://www.revenuecat.com/docs/getting-started/installation/expo (2026-11)
- https://www.revenuecat.com/docs/getting-started/making-purchases (2026-11)
- https://www.revenuecat.com/docs/integrations/webhooks (2026-11)
- https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields (2026-11)
- https://www.revenuecat.com/pricing — $2,500 MTR free, then 1% (2026-11)
- https://developer.apple.com/app-store/small-business-program/ (2026-11)
- https://developer.apple.com/private-cloud-compute (2026-11)
- https://android-developers.googleblog.com/2026/03/a-new-era-for-choice-and-openness.html (2026-11)
- https://android-developers.googleblog.com/2026/06/play-expanded-billing.html — 10% service + 5% billing fee (2026-11)
- https://support.google.com/googleplay/android-developer/answer/112622?hl=en (2026-11)
- https://www.macrumors.com/2021/10/21/google-lowers-play-store-subscription-fee/ (historical)
- https://www.macrumors.com/2025/12/11/apple-app-store-fees-external-payment-links/ (2026-11)
- https://www.macrumors.com/2026/08/13/app-store-fees-apple-link-outs/ — Apple's 15% proposal (2026-11)
- https://techcrunch.com/2025/05/02/apple-changes-us-app-store-rules-to-let-apps-redirect-users-to-their-own-websites-for-payments (2026-11)
- https://ppc.land/apples-rule-2-3-14-bans-discount-prices-in-app-store-creative-assets/ (2026-11)
- https://www.revenuecat.com/docs/tools/experiments-v1/experiments-overview-v1 (2026-11)
- https://community.revenuecat.com/third-party-integrations-53/how-to-run-pricing-experiments-with-superwall-6700 (2026-11)
- https://superwall.com/features/ab-testing (2026-11)
- https://stripe.com/managed-payments (2026-11)
- https://docs.stripe.com/payments/managed-payments (2026-11)
- https://docs.stripe.com/changelog/dahlia/2026-04-22/managed-payments (2026-11)
- https://www.paddle.com/resources/stripe-managed-payments (2026-11)

## Related
- [[Sleek Mobile App UI References]] · [[Building with AI]] · [[Discord Bot Monetisation and Growth]]
- [[In-app Purchases and Subscriptions]] · [[Mobile Ad Monetisation]] · [[Store Fees and Alternative Distribution 2026]] · [[Retention Onboarding and Push]] · [[Analytics Crash Reporting and Experiments]] · [[Backend Services and Auth]] · [[Shipping to the App Stores]] · [[Indie Dev Playbook]] · [[Free vs Pro Feature Splits]] · [[Dark Patterns and Ethical Monetization]] · [[Selling Apps MOC]] · [[App Development MOC]]
