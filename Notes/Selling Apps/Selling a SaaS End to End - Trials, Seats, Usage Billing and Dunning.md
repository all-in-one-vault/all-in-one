---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, saas, subscriptions, trials, dunning, usage-billing, seats]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "The commercial side of selling a SaaS or subscription web app as a solo developer: choosing the pricing metric (seat, workspace, usage, tiers), trial design (card-required, no-card, reverse trial, freemium), seat proration, usage metering with Stripe Billing Meters, trial and dunning email sequences, cancellation flows that meet UK / US / EU subscription law, the money model (involuntary churn is often the cheapest fix), a tested economics script and Stripe webhook code."
use-when: ["launching a paid SaaS, web app or bot dashboard with subscriptions", "choosing between per-seat, per-workspace and usage pricing", "designing a free trial or reverse trial", "adding seats or metered usage to an existing plan", "setting up failed-payment retries and dunning emails", "building a cancellation flow that meets subscription law"]
stack: [stripe, stripe-billing, paddle, polar, typescript, nodejs, python]
level: intermediate
verified: 2026-12-01
---

# Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning

> Not legal or tax advice. Subscription law is changing in the UK and EU in 2026–2027 and differs by US state; check the current rules before launch.

> [!summary] TL;DR
> - **Pick the pricing metric first.** It should grow with the value a customer gets: **per seat** for team tools, **per workspace / server** for community tools and Discord bots, **usage** (requests, credits, minutes) when your costs scale with use (AI, rendering, APIs), **tiers** with limits when buyers want predictability. Hybrid "base + included usage + overage" suits most AI SaaS.
> - **Trial shape decides your funnel.** Card-required trials convert a higher share of trials but start fewer; no-card trials start more but convert less; a **reverse trial** (full Pro for 14 days, then drop to Free) keeps users who don't pay. Choose one, measure trial-to-paid, then change one thing.
> - **Involuntary churn (failed cards) is usually the cheapest money to win back.** Smart retries, card-updater services, a 3–4 email dunning sequence and an in-app banner can recover around half of failed payments (heuristic; measure your own).
> - **Seats and usage need exact rules:** prorate seat additions immediately, apply seat removals at renewal, show usage live with alerts at 50/80/100%, cap or bill overage, and never surprise-bill.
> - **Cancellation must be easy everywhere:** Germany already requires a cancellation button; the EU withdrawal function applies from 2026-06-19; the UK subscription regime under the DMCC Act is expected in early 2027 (January reported, **unverified**); in the US the FTC click-to-cancel rule was vacated on 2025-07-08 but ROSCA and state auto-renewal laws (California's stricter since 2025-07-01) still apply.
> - **Tax:** an MoR (Paddle, Polar, Stripe Managed Payments) collects VAT/sales tax on subscriptions; with Stripe Billing direct you need Stripe Tax or similar, and SaaS is taxable in many US states.

## Use this note when

- You are about to charge for a web app, SaaS, bot dashboard or API.
- You are moving from one-time sales to subscriptions and need the full commercial set-up.
- Revenue is leaking through failed payments or confused trials.

Read instead:
- One-time vs subscription vs lifetime, and the LTV maths → [[Subscriptions vs One-Time vs Lifetime Deals]].
- What to put in Free vs Pro → [[Free vs Pro Feature Splits]].
- Implementing billing in the backend (webhooks, idempotency, entitlement tables) → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] and [[Webhooks Receiving and Sending Reliably]].
- Team accounts, roles and organisations → [[Multi-Tenant and Team Accounts]].
- Business buyers (invoices, POs, security questionnaires) → [[Selling to Businesses]].
- Pricing page and price points → [[Pricing Models for Desktop Utilities]] (pricing page anatomy) and [[Pricing Experiments and A-B Tests for a Solo Product]].

## 1. The SaaS money path

```
Visit → Sign up → Activation (first real value) → Trial / Free → Paid → Renew → Expand (seats, usage, tier)
                                                     │            │        │
                                              trial emails   dunning   cancellation flow + win-back
```

| Stage | Metric | What moves it |
|---|---|---|
| Visit → sign-up | Sign-up rate | Landing page clarity, social proof ([[Marketing a PC Utility]] patterns apply to SaaS) |
| Sign-up → activated | Activation rate | Onboarding to the first real result ([[Onboarding Patterns That Work]]) |
| Activated → paid | Trial-to-paid or free-to-paid | Trial design, paywall moment, trial emails |
| Paid → renewed | Logo churn (voluntary + involuntary) | Product value; dunning for failed cards |
| Renewed → expanded | Net revenue retention (NRR) | Seats, usage, upgrades |

## 2. Choosing the pricing metric

| Metric | Good for | Example | Risk |
|---|---|---|---|
| **Per seat** | Team tools where each person gets value | Notes app for teams, issue tracker | Customers share logins; small teams churn when one person leaves |
| **Per workspace / server / project** | Community and creator tools | Discord bot premium per server, Roblox analytics per experience | Big communities pay the same as tiny ones; add tiers by size |
| **Usage** (credits, requests, minutes, GB) | Costs scale with use | AI writing tool, rendering, transcription, API | Bill shock; revenue hard to forecast |
| **Tiers with limits** | Buyers who want predictable bills | 3 projects / 10 projects / unlimited | Limit choice drives upgrades; wrong limits drive churn |
| **Hybrid: base + included usage + overage** | AI SaaS, APIs | £15/month incl. 1,000 credits, then £1 per 100 | More to explain; needs a usage meter in the UI |
| **Flat** | Simple single-user apps | Habit tracker sync at £2.99/month | Leaves expansion revenue on the table |

Decision guide:

| If… | Then… |
|---|---|
| Each extra user costs you little and gets value | Per seat, with a minimum (e.g. 3 seats) on team plans |
| Your cost per customer varies 10× or more | Usage or hybrid, with a hard cap option |
| Buyers are communities or servers | Per workspace, tiered by member count or features |
| Buyers are individuals | Flat monthly/yearly, maybe one higher tier |
| Unsure | Tiers with limits; it is the easiest to change later |

Side by side for the same AI writing tool:

| Plan | UK | US | EU |
|---|---|---|---|
| Starter (500 credits) | £9/month incl. VAT | $10/month + sales tax where due | €10/month incl. VAT |
| Pro (3,000 credits) | £24/month | $29/month | €27/month |
| Overage | £1 per 100 credits | $1.20 per 100 | €1.10 per 100 |
| Yearly | 2 months free | 2 months free | 2 months free |

Consumer prices in the UK and EU are shown **including VAT** (required for consumer price displays). US prices are normally shown before sales tax. An MoR handles that display at checkout ([[VAT and Sales Tax for Software Sellers]]).

## 3. Trial design

| Trial type | How it works | Typical effect | Fits |
|---|---|---|---|
| **Card-required trial** | Card at sign-up; auto-converts unless cancelled | Fewer trial starts, higher share converts | Products with clear value in days; B2B |
| **No-card trial** | Full access for N days; ask for card at the end | More trial starts, lower conversion | Consumer and prosumer tools |
| **Reverse trial** | Full Pro for N days, then drop to Free (not locked out) | Keeps users; upgrade later | Products with a real Free tier |
| **Freemium** | Free forever tier, paywalled features | Big top of funnel; low conversion share | Products with network effects or low running cost |
| **Usage trial** | N free credits instead of N days | Converts on value, not calendar | AI and API products |

Rules that apply to every trial:
- **Length** matches time-to-value: 7 days for a tool that proves itself in one session, 14 for most SaaS, 30 for team tools that need a rollout.
- **Remind before charging.** Stripe sends `customer.subscription.trial_will_end` three days before the end; send your own clear email too. In the UK (expected 2027 regime), the EU and several US states, reminders before a free trial converts are required or strongly expected.
- **No dark patterns:** pre-ticked boxes, hidden auto-renew, cancellation only by email or phone. These breach UK/EU consumer law and US ROSCA/state laws ([[Legal and Ops for Indie Software]]).
- **Measure** trial-to-paid by cohort (sign-up week), not overall, so a busy week doesn't fool you ([[Product Metrics for Solo Builders]]).

### Trial email sequence (no-card, 14 days)

| Day | Email | Goal |
|---|---|---|
| 0 | Welcome: one next step to the first result | Activation |
| 2 | "Here's what people do next" (one feature) | Depth |
| 7 | Progress recap (what they did, what's left) | Value shown in their data |
| 11 | Trial ends in 3 days; plans and prices; what happens if they don't pay (drop to Free, data kept) | Decision |
| 14 | Trial ended; one-click upgrade; how long data is kept | Conversion |
| 21 | Short survey: "What stopped you?" | Learning |

Write them as plain text, from a person, with one link each. Send with a transactional provider ([[Transactional Email for Apps]]).

## 4. Seats and plan changes

| Change | Charge when | Why |
|---|---|---|
| Add seats mid-period | **Now, prorated** for the remaining days | Customer gets value now; fair |
| Remove seats | **At renewal** (credit or no refund mid-period) | Prevents add/remove gaming |
| Upgrade tier | Now, prorated | Matches value |
| Downgrade tier | At renewal | Keeps paid features until the period ends |
| Monthly → yearly | Now; credit unused monthly time | Encourages yearly |
| Yearly → monthly | At renewal | Avoids refunds |

Seat hygiene:
- A **seat** is an active member with access, not an invited email. Count on invite acceptance.
- Show the cost before adding: "Adding 3 seats: £16.26 today, then £24/month more from 1 January."
- Allow an admin to remove inactive members easily; hidden seat costs drive cancellations.
- Set a team minimum (e.g. 3 seats) if per-seat prices are low.

## 5. Usage billing

How metered billing works with Stripe Billing (summary):
1. Create a **Meter** (e.g. `ai_credits`) with an aggregation (sum).
2. Create a **Price** linked to that meter (e.g. per unit or in packages, with tiers if needed).
3. Your app sends **meter events** with the customer ID and value as usage happens.
4. Stripe totals usage per billing period and adds it to the invoice.

Product rules that make usage billing fair:
- **Live meter in the UI** (credits used, credits left, reset date).
- **Alerts** by email and in-app at 50%, 80% and 100%.
- **Hard cap option** per account ("stop at my plan limit") and a spend limit for overage.
- **Pre-paid credits** for consumers who fear bills; **post-paid overage** for business buyers.
- **Idempotency:** each usage event has a unique identifier so retries don't double-bill.
- Record usage in your own database too, so you can show it and reconcile with the invoice.

MoRs: Polar and Paddle both support recurring billing; their usage/metered options differ and changed during 2025–2026 (**check current docs**). If usage billing is core, confirm support before choosing a provider ([[Payment Providers Compared - Fees Table]]).

## 6. Failed payments and dunning

Why it matters: a share of renewals fails every month because cards expire, are replaced or hit limits. Without retries and emails those customers churn even though they meant to stay.

| Layer | What it does | Where |
|---|---|---|
| **Smart retries** | Retries the charge at times likely to succeed | Stripe Billing (Smart Retries included in Billing); MoRs retry automatically |
| **Card updater** | Networks update expired/replaced card numbers | Stripe and most MoRs (availability by card network and country) |
| **Dunning emails** | Ask the customer to update payment details | Built into Stripe/MoRs; or send your own |
| **In-app banner** | "Your payment failed. Update card" on every page | Your app, driven by subscription status `past_due` |
| **Grace period** | Keep access for N days while retrying | Your entitlement logic |
| **Final notice** | Clear date when access drops to Free | Email + in-app |

A sequence that works for most products:

| Day after failure | Action |
|---|---|
| 0 | Automatic retry; email 1: "Payment didn't go through; nothing changes yet; update card" |
| 3 | Retry; in-app banner on |
| 7 | Retry; email 2 with the date access will change |
| 14 | Final retry; email 3: "Last chance; your data is safe" |
| 15–21 | Downgrade to Free or read-only; keep data; win-back email at day 30 |

Do not delete data on payment failure. Read-only or Free keeps the door open.

## 7. Cancellation, renewals and the law (UK / US / EU)

| Rule | UK | US | EU |
|---|---|---|---|
| Easy online cancellation | DMCC Act subscription regime: easy exit, reminders, cooling-off. Expected to start **early 2027**; January 2027 reported by several law firms in autumn 2026, secondary legislation still pending (**unverified** exact date) | FTC click-to-cancel rule **vacated** by the Eighth Circuit on 2025-07-08; ROSCA still requires clear terms, express consent and a simple cancellation method; many state auto-renewal laws (e.g. California's, tightened from 2025-07-01) require online cancellation and reminders | Germany: cancellation button required since 2022-07-01 (§312k BGB). EU-wide: a **withdrawal function** for online contracts applies from **2026-06-19** (Consumer Rights Directive amendment) |
| Reminders before renewal | Expected under the regime (before free/discounted trials end and before renewals) | Required by several states, especially for trials and annual renewals | Some national rules; good practice everywhere |
| Cooling-off / withdrawal | 14 days for distance contracts (digital content: can be lost with express consent and acknowledgement when supply starts) | No general federal right; state rules vary | 14 days; same digital-content rule with consent |
| Price rises | Clear notice; right to cancel | Clear notice per ROSCA and state laws | Clear notice; right to terminate under national law |

What to build regardless of region:
1. A **Cancel subscription** button in account settings, two clicks maximum.
2. An optional, skippable **cancel survey** ("Why are you leaving?"), never a maze.
3. An optional **pause** or **downgrade** offer shown once.
4. A confirmation email with the end date.
5. **Reminder emails** before trials convert and before annual renewals (7–30 days ahead for annual).
6. A record of consent at checkout (time, terms version, price shown).

## 8. Tax and invoices for subscriptions

| | UK seller | US seller | EU seller |
|---|---|---|---|
| With an MoR | MoR charges VAT/sales tax worldwide and pays you net | Same | Same |
| With Stripe Billing direct | Register for UK VAT above £90k UK taxable turnover; non-UK consumer VAT rules apply from the first sale in many countries (EU OSS non-Union scheme) | SaaS is taxable in many states once you have nexus ([[US Sales Tax Deep Dive for Selling Direct]]); California and Colorado reported to tax SaaS from 2027-01-01 (**unverified**) | VAT on B2C digital services in the buyer's country; OSS for cross-border; reverse charge for B2B with a valid VAT number |
| Invoices | Business customers expect VAT invoices; MoRs issue them | Receipts with sales tax lines | VAT invoices with buyer VAT number for reverse charge; e-invoicing rollouts by country |

Stripe Tax pricing and Stripe Billing pricing are in [[Payment Providers Compared - Fees Table]]; Stripe Billing pay-as-you-go is 0.7% of billing volume on top of processing (confirmed on Stripe's pricing pages via search, 2026-12-01).

## 9. Code

### 9.1 Stripe: subscription with trial, seats and a metered credit price (TypeScript)

Not run — check before use. Uses the official `stripe` Node SDK; set `STRIPE_SECRET_KEY` in the environment, never in code. Price IDs are placeholders.

```ts
// billing.ts
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

const PRICE_SEAT = "price_SEAT_MONTHLY";      // licensed price, quantity = seats
const PRICE_CREDITS = "price_CREDITS_METERED"; // price linked to the "ai_credits" meter

export async function startTeamTrial(customerId: string, seats: number) {
  return stripe.subscriptions.create({
    customer: customerId,
    items: [
      { price: PRICE_SEAT, quantity: Math.max(seats, 3) }, // team minimum
      { price: PRICE_CREDITS },                             // metered: no quantity
    ],
    trial_period_days: 14,
    trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
    payment_settings: { save_default_payment_method: "on_subscription" },
    metadata: { plan: "team" },
  });
}

// Add seats now with proration; removing seats should wait for renewal (handled elsewhere).
export async function addSeats(subscriptionId: string, add: number) {
  const sub = await stripe.subscriptions.retrieve(subscriptionId);
  const seatItem = sub.items.data.find((i) => i.price.id === PRICE_SEAT);
  if (!seatItem) throw new Error("No seat item on subscription");
  return stripe.subscriptions.update(subscriptionId, {
    items: [{ id: seatItem.id, quantity: (seatItem.quantity ?? 0) + add }],
    proration_behavior: "always_invoice", // charge the prorated amount immediately
  });
}

// Report usage. identifier makes retries safe (same id = same event).
export async function reportCredits(stripeCustomerId: string, credits: number, usageId: string) {
  return stripe.billing.meterEvents.create({
    event_name: "ai_credits",
    payload: { stripe_customer_id: stripeCustomerId, value: String(credits) },
    identifier: usageId,
  });
}
```

### 9.2 Webhook: trial reminders, dunning state and access (TypeScript, Express)

Not run — check before use. Verifies the signature, is idempotent on event ID, and keeps one entitlement row per account. Persistence functions are placeholders for your database.

```ts
// webhook.ts
import express from "express";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET!;
const app = express();

type Access = "trial" | "active" | "past_due" | "free";

// --- replace with real persistence ---
const seen = new Set<string>();
async function alreadyProcessed(id: string) { return seen.has(id); }
async function markProcessed(id: string) { seen.add(id); }
async function setAccess(customerId: string, access: Access, until?: number) {
  console.log("access", customerId, access, until);
}
async function sendEmail(customerId: string, template: string, data: Record<string, unknown>) {
  console.log("email", customerId, template, data);
}
// -------------------------------------

app.post("/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res) => {
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"] as string, endpointSecret);
  } catch {
    return res.status(400).send("Bad signature");
  }
  if (await alreadyProcessed(event.id)) return res.sendStatus(200);

  switch (event.type) {
    case "customer.subscription.trial_will_end": {
      const sub = event.data.object as Stripe.Subscription;
      await sendEmail(sub.customer as string, "trial-ends-in-3-days", { trialEnd: sub.trial_end });
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;
      const map: Record<string, Access> = { trialing: "trial", active: "active", past_due: "past_due" };
      await setAccess(sub.customer as string, map[sub.status] ?? "free");
      break;
    }
    case "invoice.payment_failed": {
      const inv = event.data.object as Stripe.Invoice;
      await sendEmail(inv.customer as string, "payment-failed", {
        attempt: inv.attempt_count,
        nextAttempt: inv.next_payment_attempt, // null when Stripe has stopped retrying
      });
      break;
    }
    case "invoice.paid": {
      const inv = event.data.object as Stripe.Invoice;
      await setAccess(inv.customer as string, "active");
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await setAccess(sub.customer as string, "free"); // keep data; drop to Free
      await sendEmail(sub.customer as string, "subscription-ended", {});
      break;
    }
  }
  await markProcessed(event.id);
  res.sendStatus(200);
});

app.listen(3000);
```

### 9.3 Money model: dunning recovery and seat proration (Python)

Run on 2026-12-01 with Python 3.15.0; actual output below.

```python
"""SaaS money model for a solo product: trial funnel -> MRR, churn split into
voluntary and involuntary, dunning recovery, and seat proration.
Python 3.10+, standard library only.
"""
from dataclasses import dataclass
from datetime import date

@dataclass
class Funnel:
    signups_month: int
    trial_start_rate: float     # share of signups that start a trial (1.0 if trial is automatic)
    trial_to_paid: float        # share of trials that pay
    arpa: float                 # average revenue per account per month (net of tax)
    voluntary_churn: float      # monthly, customers who choose to leave
    failed_payment_rate: float  # monthly share of renewals that fail first time
    dunning_recovery: float     # share of failed payments recovered by retries + emails

def project(f: Funnel, months: int = 12):
    customers, rows = 0.0, []
    involuntary = f.failed_payment_rate * (1 - f.dunning_recovery)
    for m in range(1, months + 1):
        new = f.signups_month * f.trial_start_rate * f.trial_to_paid
        lost_vol = customers * f.voluntary_churn
        lost_inv = customers * involuntary
        customers = customers + new - lost_vol - lost_inv
        rows.append((m, new, lost_vol, lost_inv, customers, customers * f.arpa))
    return rows, involuntary

def prorate(seat_price_month: float, seats_added: int, period_start: date, period_end: date, change_day: date):
    """Charge for seats added mid-period, by remaining days (how Stripe-style proration works)."""
    total = (period_end - period_start).days
    left = (period_end - change_day).days
    return round(seat_price_month * seats_added * left / total, 2), left, total

if __name__ == "__main__":
    base = Funnel(signups_month=400, trial_start_rate=1.0, trial_to_paid=0.08, arpa=18.0,
                  voluntary_churn=0.035, failed_payment_rate=0.06, dunning_recovery=0.0)
    better = Funnel(**{**base.__dict__, "dunning_recovery": 0.55})
    for label, f in (("No dunning", base), ("Retries + emails (55% recovered)", better)):
        rows, inv = project(f)
        m, new, lv, li, c, mrr = rows[-1]
        print(f"{label}: involuntary churn {inv:.1%}/month; month 12 customers {c:,.0f}, MRR {mrr:,.0f}")
    charge, left, total = prorate(8.0, 3, date(2026, 12, 1), date(2027, 1, 1), date(2026, 12, 11))
    print(f"3 seats added on day 11: charge {charge} now ({left}/{total} days of the period)")
```

```text
No dunning: involuntary churn 6.0%/month; month 12 customers 235, MRR 4,233
Retries + emails (55% recovered): involuntary churn 2.7%/month; month 12 customers 277, MRR 4,980
3 seats added on day 11: charge 16.26 now (21/31 days of the period)
```

With made-up but plausible inputs, recovering 55% of failed payments lifts month-12 MRR by about 18% with no new customers. The inputs are assumptions; replace them with your own numbers after three months of data.

## 10. Metrics to watch monthly

| Metric | Formula | Healthy direction |
|---|---|---|
| MRR | Sum of monthly-normalised subscription revenue | Up |
| Trial-to-paid | Paid ÷ trials started (by cohort) | Up; compare like-for-like trial types |
| Voluntary churn | Cancellations ÷ customers at start of month | Down |
| Involuntary churn | Lost to failed payments ÷ customers at start | Down; dunning target |
| Dunning recovery | Recovered ÷ failed | Up |
| NRR | (Start MRR + expansion − contraction − churn) ÷ start MRR, over 12 months | Above 100% means expansion beats churn |
| ARPA | MRR ÷ paying accounts | Watch after price/tier changes |

Scripts for MRR, churn and NRR are in [[Analytics and Metrics for a Paid Desktop App]].

## What great looks like

- [ ] One pricing metric, written down with the reason it tracks customer value.
- [ ] A trial type chosen, with length matched to time-to-value, and a 5–6 email sequence.
- [ ] Prices shown tax-inclusive for UK/EU consumers; US prices before tax; MoR or Stripe Tax set up.
- [ ] Seat rules (add now prorated, remove at renewal) shown in the UI before confirming.
- [ ] Usage meter visible in-app; alerts at 50/80/100%; spend cap available.
- [ ] Smart retries and card updater on; 3–4 dunning emails; in-app banner; grace period; data kept on downgrade.
- [ ] Cancel button in settings; reminders before trial end and annual renewal; consent recorded.
- [ ] Webhooks verified and idempotent; one entitlement source of truth.
- [ ] Monthly MRR, churn split, dunning recovery and NRR reviewed.

## Worked example 1: a notes app with team sync (web + desktop)

- Plans: Personal £3.99/month or £39/year (sync for one user); Team £6/seat/month, 3-seat minimum, yearly £60/seat.
- Trial: no-card 14 days of Team for anyone who creates a shared workspace; Personal has a reverse trial (Pro sync for 14 days, then local-only Free).
- Checkout: Paddle as MoR, so UK VAT, EU VAT and US sales tax are handled; prices on the pricing page shown in GBP/EUR incl. VAT and USD before tax ($4.99, €4.49 incl. VAT per month for Personal).
- Seats: adding 3 seats on 11 December on a monthly plan costs the prorated 21/31 of the month now (the script's £16.26 at £8/seat for comparison) and then the full amount from renewal.
- Dunning: Paddle retries; the app shows a banner on `past_due`; access drops to read-only after 14 days.
- Law: settings has a Cancel button; annual renewal reminder sent 14 days before; UK/EU 14-day withdrawal handled via consent at checkout for immediate access.

## Worked example 2: a Discord bot with per-server premium and an AI add-on

- Metric: **per server** (Premium £4.99 / $4.99 / €4.99 per month) because value belongs to the community, not a seat; AI summaries as **credits** (500 per month included, packs of 1,000 for £2 / $2.50 / €2.30).
- Channels: Discord Premium Apps for monthly in-client purchases; website checkout via an MoR for yearly and multi-server plans; one entitlement table keyed by server ID ([[Discord Bot Monetisation and Growth]]).
- Trial: 7-day server trial started by a server admin with no card; the bot posts a usage summary on day 5 in the admin channel.
- Usage: credits metered in the bot's database; website plan uses Stripe meter events if sold direct, or the MoR's equivalent; `/premium status` shows credits left and reset date.
- Dunning: Discord handles its own renewals; website subscriptions use MoR retries; on failure the bot DMs the purchaser (if allowed) and posts in the admin channel, never in public channels.
- Cancellation: website account page has a Cancel button; Discord subscriptions are cancelled in Discord's own settings, which the `/premium` command links to.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Building billing before choosing the metric | Rework when the metric changes | Decide metric and plans first, then code |
| Locking users out on trial end | Loses users who would pay later | Drop to Free or read-only; keep data |
| Charging seat removals mid-period as refunds | Invites gaming; messy invoices | Removals at renewal |
| Sending usage events without idempotency keys | Retries double-bill | Unique identifier per event |
| Treating `past_due` as cancelled | Kills recoverable customers | Grace period and banner |
| Hiding cancellation | Illegal in many places; drives chargebacks | Button in settings, plus reminders |
| Quoting the FTC click-to-cancel rule as in force | Vacated 2025-07-08 | Cite ROSCA and state auto-renewal laws |
| Showing UK/EU consumer prices ex-VAT | Breaks price display rules | Show VAT-inclusive prices to consumers |

## FAQ

**Card-required or no-card trial?**
If buyers already know they need the tool (B2B, a specific job), card-required works. If they need to discover value, no-card or reverse trial. Test one change at a time ([[Pricing Experiments and A-B Tests for a Solo Product]]).

**Monthly or yearly by default?**
Show both with yearly highlighted and a clear saving (often two months free). Yearly reduces churn and fixed per-payment fees.

**Should I offer a lifetime plan?**
Not for products with running costs (sync, AI). See [[Subscriptions vs One-Time vs Lifetime Deals]].

**How do I price overage?**
Above your cost per unit with margin for spikes, and cheaper per unit than buying the next tier only if you want people to stay on the lower tier.

**Paddle/Polar or Stripe Billing?**
An MoR removes VAT/sales tax work; Stripe Billing gives the most control over metering and proration. Many solo sellers start with an MoR.

**What is a normal trial-to-paid rate?**
It depends on trial type and audience; published benchmarks vary widely. Track your own by cohort and compare like with like.

**Do I need to email before every monthly renewal?**
Generally no for monthly; yes before trials convert and before annual renewals in many jurisdictions. Check the current rules for your buyers' countries.

## Pitfalls

- **Too many plans:** three is plenty at launch.
- **Per-seat pricing for a single-user product:** feels like a tax.
- **Usage pricing without a UI meter:** bill shock, chargebacks.
- **Prorations nobody understands:** show the maths before the click.
- **Forgetting tax on the overage invoice** when selling direct.
- **No win-back:** a day-30 email with what's new recovers some cancellations at zero cost.
- **Testing billing only in happy paths:** test failed cards, 3-D Secure, card updates, refunds and cancellations with Stripe test clocks or your MoR's sandbox.

## Unverified / changes fast

- UK DMCC subscription regime start date: reported as January 2027 by law firms in September–October 2026; earlier reports said spring 2027; secondary legislation pending (**unverified**).
- US: FTC click-to-cancel rule vacated 2025-07-08 (law-firm summaries); no 2026 replacement rule found (**unverified**). California auto-renewal amendments from 2025-07-01 not re-checked in detail.
- EU withdrawal function from 2026-06-19: as recorded elsewhere in this section, not re-checked here.
- Stripe Billing: 0.7% pay-as-you-go confirmed; monthly plan tiers ($620 and up) from a third-party summary (**unverified**); Smart Retries included.
- Polar and Paddle usage-billing features (**check current docs**).
- Dunning recovery and trial conversion figures are heuristics, not benchmarks.

## Real-world references

- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — backend design for subscriptions and webhooks.
- [[Template - Next.js SaaS App]] — starter app with billing hooks.
- [[Sleek SaaS and Web App UI References]] — pricing and billing screens.
- Stripe docs: Billing Meters, subscriptions and proration, Smart Retries; Paddle and Polar billing docs ([[Official Documentation Directory]]).

## Sources

- Stripe Billing pricing pages (US and regional) — 0.7% of Billing volume, Smart Retries included; checked 2026-12-01 via search summary.
- Stripe support "July 2024 changes to Stripe Billing" — what counts as Billing volume; checked 2026-12-01 via search summary.
- DLA Piper, WilmerHale and Greenberg Traurig briefings (July–August 2025) — Eighth Circuit vacated the FTC click-to-cancel rule on 2025-07-08; ROSCA and state laws remain; checked 2026-12-01 via search summary.
- CMS, Latham & Watkins, Lewis Silkin, DWF (April–October 2026) — UK subscription regime timing; checked 2026-12-01 via search summary.

## Related

- [[Selling Apps MOC]]
- [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Free vs Pro Feature Splits]]
- [[Selling to Businesses]]
- [[Payment Providers Compared - Fees Table]]
- [[VAT and Sales Tax for Software Sellers]]
- [[Customer Support and Refunds Playbook]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]]
- [[Multi-Tenant and Team Accounts]]
- [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]]
