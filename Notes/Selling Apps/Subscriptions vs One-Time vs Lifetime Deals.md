---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, pricing, subscriptions]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How to choose between subscription, one-time, one-time plus update renewals, lifetime and lifetime-deal-platform pricing for a desktop app, tool or game, with LTV maths, break-even formulas, licence-file fields for each model, subscription law notes (UK/EU/US) and a small calculator."
use-when: ["deciding between a subscription and a one-time price", "pricing a lifetime option next to a yearly plan", "considering an AppSumo-style lifetime deal", "switching an existing app from one-time to subscription", "designing licence fields for renewals"]
stack: [pricing, licensing]
level: intermediate
---

# Subscriptions vs One-Time vs Lifetime Deals

> [!summary] TL;DR
> - **Local-only utilities → one-time or lifetime.** Gamers and privacy-minded buyers dislike paying rent for software that costs you nothing to run.
> - **Ongoing cost (sync, cloud, AI, servers) → subscription** for that part. Hybrid works best: one-time app + optional subscription for the cloud bit (CleanShot, Raycast pattern).
> - **"One-time + 1 year of updates, optional renewal"** is the fairest middle ground: the version you bought works forever; renewing gets new versions (CleanShot X: $35 + $19/yr).
> - A **lifetime price ≈ 2.5–3× the yearly price** roughly matches the lifetime value of a yearly subscriber at 60–67% renewal.
> - **Lifetime-deal platforms** (AppSumo-style) buy cash and reviews at the price of a support burden from customers who never pay again. Only use them with a capped feature set and a clear end to "lifetime" obligations.
> - Subscriptions carry extra legal duties in every region: clear renewal terms, easy cancellation, reminders. **US:** state automatic-renewal laws (California's is the strictest common one) plus the federal ROSCA baseline. **EU:** national cancellation-button rules (Germany since 2022) and an EU-wide withdrawal button. **UK:** a new subscription regime (DMCC Act 2024) is coming in; check its start date. As of 2026-11-28 it is reported for **January 2027** (brought forward from spring 2027); the exact day and final secondary legislation are still pending, so treat the day as **unverified**.

## Use this note when

- You're setting the business model before launch.
- You're adding a yearly option next to a lifetime one, or moving to subscriptions.
- Someone offers you a lifetime-deal campaign.

Read instead:
- Price points and experiments → [[Pricing Models for Desktop Utilities]].
- Which features go in Pro → [[Free vs Pro Feature Splits]].
- Raising prices or moving existing customers → [[Post-Launch Updates and Pricing Changes]].
- Fees per provider (subscription surcharges) → [[Payment Providers Compared - Fees Table]].

## The models

| Model | What the buyer gets | Your revenue shape | Fits | Watch out |
|---|---|---|---|---|
| **One-time, major-version upgrades** | v1.x forever; v2 is a paid upgrade (discount for owners) | Spike at launch, spike at each major | Utilities with a roadmap of big releases | You must ship a v2 worth paying for |
| **One-time + 1 year of updates, optional renewal** | Keeps the last version released in their update window forever; renew to keep updating | Launch spike + modest renewals | Productivity tools, pro tools | Explain it clearly: "your app never stops working" |
| **Lifetime** | Every update forever | Only new customers pay | Gaming utilities, low-price tools, Steam | Your cost of support grows with users while revenue doesn't |
| **Subscription (monthly/yearly)** | Access while paying | Recurring; churn eats it | Cloud sync, AI, hosted features, B2B | Rent-for-local backlash; extra law; payment failure handling |
| **Hybrid** | One-time app; subscription only for cloud/AI/team | Both | Notes-app sync, screenshot cloud, AI features | Two products to explain |
| **Free + commercial licence** | Free for personal; businesses pay | B2B recurring | Window managers, dev tools (f.lux, komorebi) | Enforcement by honesty |
| **Lifetime deal platform** (one campaign) | Lifetime access, very cheap, via a marketplace | Big one-off cash, then nothing | Early validation, B2B SaaS | Thousands of non-paying users to support for years |
| **Pay what you want** | Pay ≥ minimum | Low average, goodwill | itch.io, open-source | Not a business on its own |

Real price points (from [[Pricing Models for Desktop Utilities]] and [[Indie Desktop App Case Studies]]):
- CleanShot X Basic: **$35** one-time, 1 year of updates, **$19/yr** renewal; Pro cloud $5–10/user/month.
- Process Lasso Pro: **$39.95** lifetime per PC.
- DisplayFusion Pro: **$34** direct / **$39.99** Steam, lifetime.
- Bitwarden Premium: **$19.80/yr**.
- Raycast Pro: launched at **$8/mo** billed annually (cloud sync + AI).
- Lossless Scaling **£5.89** and Wallpaper Engine **£4.49** one-time on Steam.

## The maths

### Lifetime value (LTV) of a subscriber

- **Yearly plan:** with price `Y` and yearly renewal rate `r`, expected revenue ≈ `Y / (1 − r)`.
  - r = 50% → 2.0 × Y; r = 60% → 2.5 × Y; r = 67% → 3.0 × Y; r = 75% → 4.0 × Y.
- **Monthly plan:** price `M`, monthly churn `c` → LTV ≈ `M / c`.
  - $4/month with 8% monthly churn → **$50**. With 4% churn → $100.
- Subtract provider fees: subscriptions often cost more (Stripe MP +0.7%; Dodo +0.5%; Polar Early Member +0.5%).

### Pricing a lifetime option next to a yearly one

- Set **lifetime ≈ 2.5–3 × yearly** so a lifetime buyer is worth about the same as an average yearly subscriber.
- Example: £12/year → **£30–36 lifetime**. That's why the password-manager prompt in [[Free vs Pro Feature Splits]] uses £12/yr or £30 lifetime.
- The yearly plan often works as an **anchor** that makes the lifetime look good. Test it (experiment 2 in [[Pricing Models for Desktop Utilities]]).

### Update-renewal pricing

- Renewal at **50–60% of the full price** is common (CleanShot $19 of $35 ≈ 54%).
- Revenue per customer over 3 years ≈ `P + P_renew × (r1 + r1·r2)`. With P = $35, renewal $19, r = 35% each year: 35 + 19 × (0.35 + 0.12) ≈ **$44**.

### Break-even for a cloud feature

If sync costs you `S` per user per month (storage, bandwidth, server share), a subscription must be at least `S / (1 − fee%)` plus support time. For a password-manager sync at £0.10/user/month, even £1/month is comfortable; for AI features costs scale with use — see [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

## Code: quick model comparison

Not run — check before use. Python 3, no dependencies. Change the numbers to your own estimates.

```python
# model_compare.py — compare 3-year revenue per 100 buyers under different models
FEE_PCT, FEE_FIXED = 0.05, 0.50          # e.g. Paddle/Polar Starter: 5% + 50c
SUB_EXTRA = 0.007                         # e.g. Stripe MP Billing +0.7% on subscriptions

def net(amount, subscription=False):
    pct = FEE_PCT + (SUB_EXTRA if subscription else 0)
    return amount - amount * pct - FEE_FIXED

def one_time(price):                      # lifetime: one payment
    return 100 * net(price)

def renewal(price, renew_price, rate, years=3):
    total, alive = 100 * net(price), 100.0
    for _ in range(years - 1):
        alive *= rate
        total += alive * net(renew_price)
    return total

def yearly(price, rate, years=3):
    total, alive = 0.0, 100.0
    for _ in range(years):
        total += alive * net(price, subscription=True)
        alive *= rate
    return total

def monthly(price, churn, months=36):
    total, alive = 0.0, 100.0
    for _ in range(months):
        total += alive * net(price, subscription=True)
        alive *= (1 - churn)
    return total

print(f"Lifetime £30:            £{one_time(30):8.0f}")
print(f"£35 + £19 renewal @35%:  £{renewal(35, 19, 0.35):8.0f}")
print(f"Yearly £12 @60%:         £{yearly(12, 0.60):8.0f}")
print(f"Monthly £1.50 @6% churn: £{monthly(1.5, 0.06):8.0f}")
```

Note how the fixed 50p fee punishes small monthly payments: on £1.50 a month the fixed fee alone is a third of the price. Prefer **yearly** billing for cheap subscriptions.

## Licence fields per model

These map to the signed licence payload in [[Licensing and Anti-Piracy]].

| Model | `expires` | `updatesUntil` | `tier` | Refresh behaviour |
|---|---|---|---|---|
| Lifetime | `null` | `null` | `pro` | Optional; never required |
| One-time + 1 yr updates | `null` | purchase + 1 year (extended on renewal) | `pro` | App compares `updatesUntil` with its **build date** |
| Major-version | `null` | `null`, but `product` = `cliphistory-v1` | `pro` | v2 checks for `cliphistory-v2` or an upgrade flag |
| Subscription | period end + buffer | `null` | `pro` | Refresh weekly; 14-day offline grace past `expires` |
| Hybrid | `null` for the app; separate `cloud` entitlement with `expires` | — | `pro` + `cloud` | Cloud server checks its own entitlement online |

## Usage-based and credit models (AI, APIs, rendering)

When each use costs you money (LLM calls, GPU minutes, SMS, storage), a flat subscription can lose money on heavy users. Options:

| Model | How it works | Good for | Risk |
|---|---|---|---|
| Subscription with fair-use cap | $X/month includes N actions; soft limit then slow-down | Most AI features in consumer apps | Must state the cap clearly |
| Credits (prepaid packs) | Buy 500 credits; each action costs 1–10 | Spiky use, pay-as-you-go buyers | Unused-credit expiry rules (consumer law; state them up front) |
| Subscription + top-ups | Monthly allowance plus extra credit packs | Power users | Two things to explain |
| Bring your own key (BYOK) | User pastes their own API key; you charge for the app only | Developer tools, privacy-minded users | Support for key errors; never log the key |
| Metered billing | Charge per unit at month end (Stripe metered prices, MoR usage billing where supported) | B2B APIs | Bill shock; needs usage alerts |

Rule: price so the **95th-percentile user** is still profitable, not the average. Track cost per active user weekly ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

## Subscriptions on stores and platforms

| Platform | What subscriptions look like | Platform fee | Notes |
|---|---|---|---|
| Apple App Store | Auto-renewable subscriptions with groups, intro offers, offer codes | 30% in the first year of a subscriber, 15% after; 15% for Small Business Program members (long-standing rates; EU and US link-out rules differ, see [[Mobile Companion App Selling Tied to a Desktop Licence]]) | Apple handles renewal emails and cancellation in Settings |
| Google Play | Base plans and offers | From 2026-06-30 in the US/UK/EEA: **10% service fee** on auto-renewing subscriptions plus a **5% billing fee** only if Google Play billing is used (so 15% via Play billing, 10% via alternative billing or a web link), per the Android Developers Blog (2026-06-24) | Grace periods and account hold are built in |
| Discord Premium Apps | Monthly user or guild subscriptions; one-time SKUs | 6% processing fee, then 15% platform fee until $1M in total payments (30% after), per the Monetization Terms ([[Discord Bot Monetisation and Growth]]) | No annual subscriptions per Discord's article; see [[Discord Bot Monetisation and Growth]] |
| Roblox | Experience subscriptions (monthly perks), priced by Roblox in local currency | Payout terms for subscriptions **unverified** here; see [[Monetisation]] | Players cancel through Roblox; perks must stop cleanly when lapsed |
| Steam | No subscription for normal apps or games (MMO-style subscriptions are a special case) | — | Use DLC or a separate product instead |
| Own site + MoR | Anything: monthly, yearly, seats, usage | 3.9–5% + fixed fee, some with a subscription surcharge ([[Payment Providers Compared - Fees Table]]) | You own the customer relationship |

## Failed payments and dunning

Involuntary churn (expired or declined cards) is often a large share of subscription churn for small apps (exact share **unverified**; measure yours).

| Step | Timing | What to do |
|---|---|---|
| Card fails | Day 0 | MoR/Stripe retries automatically (smart retries); keep access on |
| Email 1 | Day 0–1 | "Your payment didn't go through" with a one-click update link |
| Email 2 | Day 3–5 | Reminder; show what stays free |
| Grace period ends | Day 7–14 | Downgrade to Free; keep data; show a banner in-app |
| Win-back | Day 30 | Optional discount to resubscribe (honest, one email) |

### Code: subscription state machine from webhooks

Not run — check before use. TypeScript (Node 20+). Provider-neutral: map your MoR's webhook event names (Paddle `subscription.*`, Polar `subscription.*`, Stripe `customer.subscription.*` and `invoice.payment_failed`) onto these transitions. Store `last_event_at` so out-of-order webhooks never move a subscription backwards.

```ts
// entitlements.ts
export type SubStatus = "trialing" | "active" | "past_due" | "canceled_pending" | "expired";

export interface Entitlement {
  customerId: string;
  plan: "pro_monthly" | "pro_yearly";
  status: SubStatus;
  periodEnd: Date;          // access paid until
  graceUntil?: Date;        // access kept while retrying a failed card
  lastEventAt: Date;        // provider's event timestamp, for ordering
}

export type BillingEvent =
  | { kind: "started" | "renewed"; at: Date; periodEnd: Date; trial?: boolean }
  | { kind: "payment_failed"; at: Date }
  | { kind: "cancel_scheduled"; at: Date }          // user cancelled; access until periodEnd
  | { kind: "resumed"; at: Date }
  | { kind: "ended" | "refunded"; at: Date };

const GRACE_DAYS = 10;

export function apply(e: Entitlement, ev: BillingEvent): Entitlement {
  if (ev.at <= e.lastEventAt) return e;             // stale or duplicate webhook: ignore
  const next = { ...e, lastEventAt: ev.at };
  switch (ev.kind) {
    case "started":
    case "renewed":
      return { ...next, status: ev.kind === "started" && ev.trial ? "trialing" : "active", periodEnd: ev.periodEnd, graceUntil: undefined };
    case "payment_failed":
      return { ...next, status: "past_due", graceUntil: new Date(ev.at.getTime() + GRACE_DAYS * 86_400_000) };
    case "cancel_scheduled":
      return { ...next, status: "canceled_pending" };
    case "resumed":
      return { ...next, status: "active" };
    case "ended":
    case "refunded":
      return { ...next, status: "expired", graceUntil: undefined };
  }
}

export function hasPro(e: Entitlement, now = new Date()): boolean {
  if (e.status === "expired") return false;
  if (e.status === "past_due") return !!e.graceUntil && now < e.graceUntil;
  return now < e.periodEnd;                          // active, trialing, canceled_pending
}
```

Verify the webhook signature before calling `apply`, and make the handler idempotent (store processed event ids). Licence-file refresh for desktop apps: [[Licensing and Anti-Piracy]].

## Lifetime-deal platforms

| Pros | Cons |
|---|---|
| Cash up front, often in a week | Platform cut is large and buyers pay very little (rates **not researched**; check the current partner terms) |
| Hundreds of reviews and bug reports | Deal hunters, not your target audience |
| Validates demand for B2B tools | "Lifetime" support with no new revenue |
| Visibility | Can anchor your price low forever |

If you do one:
- Cap it: specific tier, device count, and "lifetime of the product" wording, not unlimited future features.
- Exclude cloud/AI costs or give a fixed quota.
- Run it once, early, and make sure your licence system can mark these buyers (`tier: "ltd"`).
- Platform-by-platform pros and cons (AppSumo, StackSocial, BundleHunt) and worked LTD maths: [[Bundles and Sales Events]].

## Subscription law (orientation, not advice)

| Region | What to know |
|---|---|
| UK | The **Digital Markets, Competition and Consumers Act 2024** brings a subscription contracts regime: clear pre-contract information, reminder notices before renewals and the end of free trials, easy cancellation, and extra cooling-off rights. Commencement date **not re-checked** (it was expected no earlier than 2026). **Update 2026-11-28:** the government's consultation response (2026-04-02) said spring 2027; on 2026-08-10 the Prime Minister announced it would be brought forward to **January 2027** (reported by Latham & Watkins, Lewis Silkin and DWF, October 2026). Secondary legislation and DBT guidance were still pending in 2026-10, so the exact day is **unverified**. Stripe MP already sends renewal reminders to UK customers before the 6- and 12-month anniversaries. Build list: see "UK subscription regime: what to build before January 2027" below |
| UK/EU | 14-day cancellation right for digital content unless the buyer expressly consents to immediate supply and acknowledges losing it ([[Legal and Ops for Indie Software]]) |
| EU | Germany has required a "cancel contracts here" button on websites selling consumer subscriptions since 2022-07-01; an EU-wide online withdrawal function under the amended Consumer Rights Directive (Directive (EU) 2023/2673) applies from **2026-06-19** in member states that have transposed it (confirmed via law-firm commentary 2026-12-01). Other countries have their own renewal-notice rules |
| US | No single federal "click to cancel" rule is in force as of this note (**unverified**: the FTC rule was challenged in court in 2025); many states (e.g. California) have automatic-renewal laws requiring clear terms and online cancellation (**not researched**) |
| Everywhere | MoRs handle billing emails and cancellations for you; another reason to use one for subscriptions |

Further US detail (from knowledge, **unverified** this pass): the FTC's 2024 "click-to-cancel" amendments to the Negative Option Rule were vacated by the US Court of Appeals for the Eighth Circuit in July 2025, so the older Restore Online Shoppers' Confidence Act (ROSCA) baseline still applies federally. California amended its Automatic Renewal Law with effect from 2025-07-01 (express consent to the renewal, cancellation in the same medium the buyer signed up in, and a yearly reminder for annual plans). Treat these as orientation and check current law before selling subscriptions in the US. Not legal advice.

### UK subscription regime: what to build before January 2027

Orientation only, not legal advice. Based on the Act and the government's 2026 consultation response as reported; final secondary legislation and DBT guidance were pending at 2026-10, so check the final text before relying on any detail.

| Duty (as expected) | What it means for an example £24.99/yr Pro plan | Who does it if you use an MoR |
|---|---|---|
| **Key pre-contract information** shown before purchase, with a separate summary of the essentials | Checkout shows: price per year, that it renews automatically, renewal date, how to cancel, and any price after a discount ends | Mostly the MoR checkout; your pricing page must match it |
| **Reminder notices** before a renewal and before a free or discounted trial turns into full price | An email a set time before each annual renewal, saying the price, the date and how to cancel | Paddle and Stripe MP send renewal emails; confirm the timing and wording meet the final rules (**unverified**) |
| **Easy exit**: cancel online, in one go, without being made to call or jump through retention screens | A "Cancel subscription" link in the account page and in every renewal email | MoR customer portal; don't hide it behind support tickets |
| **Cooling-off** at the start, and again after a trial converts or a longer contract renews (details pending) | Refund on request in that window; for digital content the buyer may lose part of the right once they use it (**unverified** how this interacts) | MoR refund tools; your refund policy page must say it |
| **Records and confirmations** | Confirm the contract terms and the cancellation in writing (email) | MoR receipts and cancellation emails |

Practical steps for a seller of a yearly plan, in order (they also cover US state automatic-renewal laws and EU cancellation-button rules):
1. Turn on the MoR's renewal reminder emails for all customers (not only UK ones) and read the template text.
2. Put "Renews every year at £24.99 / $29.99 / €27.99 until you cancel. Cancel any time in Account → Billing." under the buy button.
3. Make lapsed Pro fall back to Free (the user's data still opens, exports still work). This matters for both the law and trust.
4. Write a one-paragraph cancellation and refund policy and link it from checkout ([[Customer Support and Refunds Playbook]]).
5. Re-check the final regulations once published, then set `verified:` on this note.

## Decision guide

| Situation | Choose |
|---|---|
| Local Windows utility, no server cost, $5–15 | **Lifetime**, sold on Steam + own site |
| Productivity tool, $20–40, you plan years of updates | **One-time + 1 year of updates, optional renewal** |
| Notes app: local notes free, sync paid | **Hybrid**: free app, Pro lifetime or yearly; sync as yearly |
| Discord bot with hosting costs | **Monthly or yearly per server**; no lifetime |
| Habit-tracker or workout mobile app | **Store subscription** (yearly with a monthly option) or a one-time unlock if there's no cloud ([[In-app Purchases and Subscriptions]]) |
| Anything with AI features | **Subscription or credits** for the AI part; local part one-time |
| Dev tool loved by hobbyists, used by companies | **Free personal + commercial licence** (yearly per seat) |
| Game | **One-time** (premium) or free + in-game purchases; see [[Selling Games and Roblox Items vs Selling Apps]] |
| You need cash fast for a B2B tool and can handle support | A capped **lifetime deal campaign**, once |

## Worked example

Example projects, using fees as of 2026-11-28. Paddle's % applies to the checkout total; confirm in your payout report. £1 = $1.27 is an assumption. Not tax advice.

**Clipboard-history tray tool: why lifetime, not subscription.** The app runs locally and costs nothing per user to serve. Lifetime at £5.99 (inc. VAT) leaves ≈ **£4.30** per UK sale via Paddle (VAT £1.00, Paddle £0.30 + £0.39); at $6.99 a US sale leaves ≈ $6.14. A subscription at, say, £0.99 / $0.99 a month would lose (UK) about £0.17 to VAT and then £0.05 + £0.39 = £0.44 to Paddle every month, leaving ≈ **£0.38** (38% of the sticker); even a US buyer with no VAT leaves only ≈ $0.44. The fixed fee makes small monthly plans nearly pointless, and buyers of small utilities dislike them. On Steam the same app at $6.99 leaves $4.89 ≈ £3.85, and Steam has no subscription option for a normal app anyway.

**Notes app with sync: yearly vs lifetime per 100 UK buyers over 3 years** (US buyers at $29.99 pay out ≈ $27.99 a renewal, so the same table in dollars is about 15% higher per buyer)

Per-sale payouts: £24.99/yr → VAT £4.17, net £20.82, Paddle £1.25 + £0.39 → **≈ £19.18** per renewal. £59 lifetime → VAT £9.83, net £49.17, Paddle £2.95 + £0.39 → **≈ £45.83** once.

| Year | Yearly subscribers left (60% renewal) | Yearly revenue | Lifetime revenue (100 buyers) |
|---|---|---|---|
| 1 | 100 | £1,918 | £4,583 |
| 2 | 60 | £1,151 | £0 |
| 3 | 36 | £690 | £0 |
| **3-year total** | | **£3,759** | **£4,583** |
| All years (Y ÷ (1 − r)) | | ≈ £4,795 | £4,583 |

Reading it:
- £59 is **2.36×** £24.99, a little under the 2.5–3× rule of thumb. At 60% renewal the long-run values are within 5% of each other, so the pair is balanced. If renewal turns out above 60%, nudge lifetime towards £64.99–£69.99; if it is below 55%, lifetime is already the better deal for you.
- Lifetime brings all the cash up front, which pays for launch marketing. Subscription brings predictable income but you must serve those users with sync and support.
- Cost check for sync: at £0.10 per user per month (£1.20 a year), a yearly subscriber still leaves about £18 a year. A lifetime buyer using sync for 5 years costs £6 of the £45.83, so cap "lifetime" to the local app plus a defined sync allowance, or sell sync as a separate yearly add-on (the hybrid row above).

**Business tier:** £3 per user per month ex VAT. Bill yearly (£36 per seat) to keep the fixed fee per payment small: on a 5-seat team (£180 ex VAT) the 50¢ fee is 0.2%; on monthly billing (£15 a month) it is 2.6% each month.

**Set money aside:** on £19.18 per renewal, keep about £5 aside if you're a UK basic-rate sole trader in England (about 26%: 20% income tax + 6% Class 4; [[UK Tax and Business Basics for Selling Software]]); a US sole proprietor should plan for roughly 25–30% (self-employment tax plus income tax); EU sellers use their own country's rates. Not tax advice.

**Second worked example: an AI writing assistant (web app) choosing between subscription and credits**

Costs: each AI action costs about $0.004 in model fees (assumed). Usage per active user per month: median 150 actions, 95th percentile 2,500 actions.

| Option | Price | Cost at median | Cost at p95 | Margin at p95 after MoR fee (5% + 50¢) |
|---|---|---|---|---|
| Unlimited subscription | $8/month | $0.60 | $10.00 | $8 − $0.90 − $10 = **−$2.90** (loses money) |
| Subscription with 1,000 actions, then slow mode | $8/month | $0.60 | $4.00 (capped) | $8 − $0.90 − $4 = **$3.10** |
| Credits only | $10 for 2,000 actions | — | — | $10 − $1.00 − $8 = **$1.00** per pack at full use |
| Subscription + top-up packs | $8 + $5 per extra 1,000 | $0.60 | $4 + top-ups ($5 − $0.75 fee − $4 cost = $0.25 each) | Positive at every level |

Decision: subscription with a stated 1,000-action allowance plus top-ups. Pricing page wording: "Pro: 1,000 AI actions a month, then top up from $5. Unused actions don't roll over." Consumer-law notes: say the allowance and expiry before purchase (UK/EU pre-contract information; US state auto-renewal disclosures), and keep the annual plan's allowance monthly so heavy users can't burn a year's allowance in a week.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Recommending a subscription for an offline tool | One-time or lifetime unless there's an ongoing cost |
| Pricing lifetime at 1–1.5× yearly | 2.5–3× yearly, based on your renewal rate |
| "Unlimited" AI on a flat subscription | Fair-use cap or credits; price for the 95th-percentile user |
| Treating a cancelled subscription as instantly expired | Access continues to the period end (`canceled_pending`) |
| Downgrading on the first failed payment | Grace period with retries and reminders |
| Assuming Discord Premium Apps supports annual plans | Not per Discord's article; sell annual through your website if needed |
| Ignoring store fee differences | Apple 30%→15% after year one; Google Play subs 10% service + 5% Play billing (US/UK/EEA from 2026-06-30); MoR ~4–5% + fixed fee |
| Locking data after lapse | Fall back to Free with read and export |

## What great looks like

A business-model decision is good enough when:
- [ ] The model follows the cost structure (no server cost → no forced subscription).
- [ ] Three-year revenue per 100 buyers is modelled for at least two options, with fees per renewal.
- [ ] Lifetime/yearly ratio and any usage caps are justified by numbers.
- [ ] The licence or entitlement fields and webhook state machine match the model.
- [ ] Renewal terms, reminders, cancellation and refunds meet UK, EU and US rules side by side.
- [ ] Failed-payment handling (retries, grace, emails) is in place before launch.

## Pitfalls

| Mistake | Fix |
|---|---|
| Subscription for a local-only tool | Lifetime or update renewals; save subscriptions for real ongoing costs |
| Monthly plan at £1–2 | Fixed fees eat it; offer yearly only |
| Lifetime priced at 1× yearly | Price at 2.5–3× yearly |
| "Lifetime" with unlimited future cloud/AI | Define what lifetime covers in the EULA |
| Switching existing one-time buyers to subscription | Grandfather them: what they bought keeps working ([[Post-Launch Updates and Pricing Changes]]) |
| Locking data when a subscription lapses | Fall back to Free; never hold data hostage (critical for notes, journals and anything security-related) |
| Hidden auto-renewal | State price and renewal date at checkout; send reminders; one-click cancel |
| Ignoring failed payments | MoRs retry cards (dunning); give a grace period before downgrading |

## Checklist

- [ ] The model matches your costs (no server = no subscription needed)
- [ ] Lifetime/yearly ratio set at 2.5–3×
- [ ] EULA says what "lifetime" and "updates" mean
- [ ] Licence payload fields set for the model
- [ ] Renewal emails and cancellation path tested
- [ ] Lapsed state = Free, never locked
- [ ] Revenue per visitor measured after launch ([[Analytics and Metrics for a Paid Desktop App]])
- [ ] Renewal reminders and one-step online cancellation in place for every region (UK DMCC regime before January 2027; US state laws and EU cancellation buttons already apply)

## FAQ

**When does the UK subscription regime start?**
It is reported for January 2027, after the Prime Minister announced on 2026-08-10 that it would be brought forward from spring 2027. The exact day and the secondary legislation were still pending in 2026-10, so check GOV.UK before relying on a date. Not legal advice.

**Does the DMCC regime apply to a lifetime licence?**
It is aimed at contracts that renew or continue automatically and need payments over time, so a single lifetime payment should fall outside it (**unverified** until the final guidance). A one-time purchase with an *optional, manual* update renewal is also unlikely to count, but an auto-renewing update plan probably would.

**Is £59 lifetime vs £24.99 a year a sensible pair for a notes app with sync?**
Yes. It is 2.36× the yearly price, and at a 60% renewal rate the long-run payout per buyer is £45.83 lifetime vs about £47.95 yearly. See the worked example above.

**Should I offer monthly billing?**
Only above about £4 a month. Below that the 50¢ fixed fee takes more than 10% of each payment; for a £24.99 / $29.99 a year plan offer yearly only and put the monthly figure (£2.08 / $2.50 equivalent) in small print as a comparison.

**What happens to a user's data when their subscription ends?**
They should drop to Free and keep full access to read and export their data. For a notes app or anything that stores the user's work, locking it is a trust disaster and may breach consumer law in the UK, EU and US; see [[Free vs Pro Feature Splits]] and [[Licensing and Anti-Piracy]] for the licence fields that make the fallback clean.

**Can I move existing one-time buyers onto a subscription?**
Not without consent. Keep what they bought working (grandfather them) and offer the subscription as an optional upgrade with a loyalty discount ([[Post-Launch Updates and Pricing Changes]]).

**Is a lifetime-deal platform worth it for a gaming utility?**
Rarely. Those platforms suit B2B SaaS buyers; a £5.99 consumer app gets little cash and a lot of support requests. Steam seasonal sales and bundles reach gamers better ([[Bundles and Sales Events]]).

**I sell subscriptions through Lemon Squeezy. What now?**
Lemon Squeezy stopped new sign-ups on 2026-11-16 and payments stop on 2027-03-31; Stripe Managed Payments is the official path, and licence keys and affiliates do not migrate automatically (per third-party guides). Plan the move well before March 2027 so renewals don't fail ([[Payment Providers Compared - Fees Table]]).

**Do subscriptions cost more in fees?**
Often. Stripe MP adds 0.7% for subscriptions, Dodo and Polar Early Member add 0.5%; Paddle's page shows a flat 5% + 50¢. Always model the fee on each renewal, not just the first sale.
**Should a Discord bot offer lifetime premium?**
Usually no: hosting costs continue, so per-server monthly or yearly plans fit. If you sell a one-time unlock, limit it to features with no running cost. See [[Discord Bot Monetisation and Growth]].

**How do I price AI features?**
Model the cost per action, look at the 95th-percentile user, and use a capped allowance plus top-ups or credits. State the allowance and expiry before purchase.

## Unverified / changes fast

- UK DMCC subscription regime commencement date and final rules.
- Update 2026-11-28: start reported as January 2027 (exact day and secondary legislation pending, **unverified**).
- FTC click-to-cancel vacatur (July 2025) and California ARL amendments (2025-07-01) are from knowledge, not re-checked this pass.
- Whether MoR reminder email timing meets the final UK rules (**unverified**).
- US federal and state auto-renewal rules after 2025 court challenges.
- Lifetime-deal platform revenue splits.
- Renewal-rate assumptions (35–75%) are illustrations, not measured benchmarks.
- Google Play subscription fee (10% service + 5% Play billing, US/UK/EEA from 2026-06-30) confirmed from the Android Developers Blog via search summary; other regions roll out later. Apple first-year/after-year rates are long-standing but not re-checked this pass.
- Roblox experience subscription payout terms.
- Share of churn from failed payments (no benchmark researched).
- Update 2026-12-01: the EU online withdrawal function applies from **2026-06-19** where transposed (law-firm commentary via search).

## Real-world references

- [[Platform Policies and Guidelines Directory]] — MoR and store subscription policies.
- [[Official Documentation Directory]] — Paddle, Stripe and Polar billing docs.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — why trust matters more than squeezing renewals for any app that holds users' data.
- [[Blogs, Newsletters and Communities]] — indie founders sharing renewal and churn numbers.
- Paddle pricing: https://www.paddle.com/pricing
- Stripe Managed Payments, how it works (renewal reminders): https://docs.stripe.com/payments/managed-payments/how-it-works
- Lemon Squeezy 2026 update (shutdown dates): https://www.lemonsqueezy.com/blog/2026-update

## Sources

- https://cleanshot.com/pricing — $35 one-time + $19/yr renewal, Pro cloud (2026-11, earlier pass).
- https://bitsum.com/?p=4708 — Process Lasso lifetime pricing (2026-11, earlier pass).
- https://bitwarden.com/pricing/ — $19.80/yr (2026-11, earlier pass).
- https://raycast.com/blog/introducing-raycast-pro — $8/mo launch price (2026-11, earlier pass).
- https://lgug2z.com/articles/my-first-month-selling-commercial-use-software-licenses/ — commercial-use subscription case (2026-11, earlier pass).
- https://docs.stripe.com/payments/managed-payments/how-it-works — renewal reminders for UK customers (2026-11, earlier pass).
- https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=17602.&lawCode=BPC — California Automatic Renewal Law (US; not re-checked this pass).
- https://support.stripe.com/questions/managed-payments-pricing — +0.7% on subscriptions (2026-11, earlier pass).
- https://dodopayments.com/pricing — +0.5% subscriptions (2026-11).
- https://polar.sh/docs/merchant-of-record/fees — Early Member +0.5% subscriptions (2026-11).
- DMCC subscription regime timing — government consultation response 2026-04-02 (spring 2027) and PM announcement 2026-08-10 (January 2027), as reported by Latham & Watkins, Lewis Silkin and DWF, October 2026 (via the shared fact sheet, 2026-11-28).
- https://www.lemonsqueezy.com/blog/2026-update — no new sign-ups from 2026-11-16, payments stop 2027-03-31 (fact sheet, 2026-11-28).
- https://www.paddle.com/pricing — 5% + 50¢, no separate subscription surcharge shown (fact sheet, 2026-11-28).
- https://android-developers.googleblog.com/2026/06/play-expanded-billing.html — 10% service fee (subscriptions and first $1M), 5% billing fee only with Play billing, US/UK/EEA from 2026-06-30 (search summary, 2026-12-01).
- https://support-dev.discord.com/hc/da/articles/23810643331735 — Premium Apps: monthly subscriptions and one-time purchases, no annual (search summary, 2026-12-01).
- https://www.hoganlovells.com/en/publications/eu-consumer-protection-law-update-new-mandatory-withdrawal-button-what-online-traders-need-to-know — EU withdrawal function from 2026-06-19 (search summary, 2026-12-01).

## Related

- [[Selling Apps MOC]]
- [[Pricing Models for Desktop Utilities]]
- [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] — trials, seats, metering and dunning in depth
- [[Free vs Pro Feature Splits]]
- [[Licensing and Anti-Piracy]]
- [[Post-Launch Updates and Pricing Changes]]
- [[Payment Providers Compared - Fees Table]]
- [[Dark Patterns and Ethical Monetization]]
- [[Discord Bot Monetisation and Growth]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
- [[In-app Purchases and Subscriptions]]
