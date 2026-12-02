---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, checkout, conversion, cart-recovery, email, stripe, paddle]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How to measure and raise checkout completion for software, SaaS, bots and games, and how to recover abandoned checkouts lawfully: funnel events and a tested funnel script with confidence ranges, the main leak causes and fixes (surprise tax, forced accounts, missing payment methods, trust, mobile), hosted vs embedded vs overlay checkouts, price display and payment methods side by side for UK / US / EU, abandoned-checkout email rules (UK PECR soft opt-in, US CAN-SPAM, EU ePrivacy with national differences), Stripe Checkout recovery code (after_expiration + consent_collection), a three-email sequence, and worked examples for a SaaS annual plan and a Roblox shop purchase prompt."
use-when: ["many people start checkout but few pay", "choosing between hosted, embedded or overlay checkout", "adding payment methods or local prices to a checkout", "setting up abandoned-checkout emails without breaking email law", "instrumenting the purchase funnel for a web app, desktop app, Discord bot or game", "improving a Roblox or in-game purchase prompt's completion"]
stack: [typescript, nodejs, stripe, paddle, python, luau]
level: intermediate
verified: 2026-12-01
---

# Checkout Conversion and Abandoned-Cart Recovery

> Email-law rows are a summary, not legal advice. Germany and some other EU countries are stricter than the general EU rule.

> [!summary] TL;DR
> - **Measure the checkout as steps:** pricing view → checkout start → details entered → payment submitted → paid. Baymard's average documented cart abandonment across e-commerce studies is about **70%** (70.22%, 50 studies 2006–2025); software checkouts with one item usually do better, but the biggest leak is almost always **between starting checkout and entering details**.
> - **Top fixes, in order:** show the **final price early** (UK/EU consumer prices must include VAT; in the US show "plus tax" before checkout), **don't force account creation** before payment, offer **wallets** (Apple Pay, Google Pay, Link, PayPal) and the **local methods** your buyers use (iDEAL, Bancontact, BLIK, SEPA in the EU), cut fields, make it fast on mobile, and show trust signals (refund policy, who charges the card).
> - **Prefer a hosted or overlay checkout** from your MoR or processor (Stripe Checkout, Paddle overlay, Polar) unless you have a strong reason to build your own; they handle wallets, SCA, local methods and tax display.
> - **Abandoned-checkout emails work** (commonly reported to recover a few percent of abandoned checkouts) but are **marketing email** in most of the UK/EU: send them only with **consent** (a checkbox at checkout) or a clearly valid **soft opt-in**; in the US CAN-SPAM allows them without consent if you include an opt-out and a postal address.
> - **Stripe Checkout:** set `after_expiration.recovery.enabled = true` and `consent_collection.promotions = "auto"`, listen for `checkout.session.expired`, and email the 30-day recovery URL only to customers who opted in.
> - **Send at most three reminders** (about 1 hour, 24 hours, 72 hours), lead with help, not discounts; a discount on every abandoned cart trains people to abandon.

## Use this note when

- Your funnel shows people reaching checkout and leaving.
- You are choosing how to embed checkout in a web app, desktop app, Discord bot website or game site.
- You want to send abandoned-checkout reminders and need them to be lawful in the UK, US and EU.
- You want to measure whether a checkout change helped.

Read instead:
- The pricing page itself (anatomy, tiers, copy) → [[Pricing Models for Desktop Utilities]] and [[Landing Pages That Sell an App]].
- Upgrade prompts inside a desktop app → [[Paywalls and Upgrade Prompts in Desktop Apps]].
- Mobile in-app purchase paywalls → [[In-app Purchases and Subscriptions]].
- Price tests and sample sizes → [[Pricing Experiments and A-B Tests for a Solo Product]].
- Fraud controls on the same checkout → [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]].
- Emails after purchase (onboarding, renewal, win-back) → [[Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back]].

## 1. The funnel and its events

| Step | Event name | Where to fire it | Notes |
|---|---|---|---|
| Pricing view | `pricing_view` | Pricing page load, upgrade dialog open | Include source (`nav`, `paywall`, `email`, `bot_command`) |
| Checkout start | `checkout_start` | Click on Buy, before redirect/overlay opens | Include plan, currency, country (from IP), price shown |
| Details entered | `details_entered` | Email entered / customer step complete (overlay events, or `checkout.session` with email) | Hosted checkouts expose fewer events; use provider events where available |
| Payment submitted | `payment_submitted` | Pay clicked (overlay events) | Captures payment-method failures |
| Paid | `paid` | **Server-side** from the webhook (`checkout.session.completed`, Paddle `transaction.completed`) | Never trust the success page alone |
| Recovered | `paid` + `recovered=true` | Webhook for a session created from a recovery link | To credit recovery emails |

Paddle's overlay emits checkout events to your page (Paddle.js `eventCallback`), Stripe's embedded Checkout and Payment Element give some client events; hosted redirects give you mostly the start and the webhook. Instrument what you can and accept coarser steps elsewhere. Privacy: these are analytics events; in the UK/EU, client-side analytics cookies need consent unless an exemption applies ([[Web Analytics, Privacy and Cookie Consent]]); server-side `paid` events from webhooks don't need cookies.

### Funnel script

Run on 2026-12-01 with Python 3.15.0 on generated sample data (4,000 pricing views); output shown. It prints step conversions with 95% Wilson ranges (small numbers are noisy), the overall checkout completion, purchases credited to recovery emails, and the value of a 10% relative improvement at the worst in-checkout step.

```python
#!/usr/bin/env python3
"""Checkout funnel report: step conversion, biggest leak, and the value of fixing it.

Usage: python checkout_funnel.py events.csv --aov 29.99 [--lift 0.10]

events.csv columns: session_id,step   (one row per session per step reached)
Steps in order: pricing_view, checkout_start, details_entered, payment_submitted, paid
Recovered purchases from reminder emails can be logged as step 'paid' with a second column value 'recovered'.
"""
import argparse
import csv
from collections import defaultdict

STEPS = ["pricing_view", "checkout_start", "details_entered", "payment_submitted", "paid"]


def wilson(k, n, z=1.96):
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    d = 1 + z * z / n
    c = p + z * z / (2 * n)
    m = z * ((p * (1 - p) / n + z * z / (4 * n * n)) ** 0.5)
    return ((c - m) / d, (c + m) / d)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--aov", type=float, required=True, help="average order value")
    ap.add_argument("--lift", type=float, default=0.10, help="relative improvement assumed for the worst step")
    a = ap.parse_args()

    reached = defaultdict(set)
    recovered = 0
    with open(a.csv, newline="", encoding="utf-8") as f:
        for row in csv.reader(f):
            if row[0] == "session_id":
                continue
            reached[row[1]].add(row[0])
            if row[1] == "paid" and len(row) > 2 and row[2] == "recovered":
                recovered += 1

    counts = [len(reached[s]) for s in STEPS]
    print(f"{'step':<20}{'sessions':>9}{'step conv':>11}{'95% range':>17}")
    worst = None
    for i, s in enumerate(STEPS):
        if i == 0:
            print(f"{s:<20}{counts[i]:>9}")
            continue
        conv = counts[i] / counts[i - 1] if counts[i - 1] else 0
        lo, hi = wilson(counts[i], counts[i - 1])
        print(f"{s:<20}{counts[i]:>9}{conv:>11.1%}{f'{lo:.1%}-{hi:.1%}':>17}")
        if i > 1 and (worst is None or conv < worst[1]):  # pricing->start is a marketing question; look inside checkout
            worst = (s, conv, i)

    overall = counts[-1] / counts[1] if counts[1] else 0
    print(f"\nCheckout completion (start -> paid): {overall:.1%}; abandonment {1 - overall:.1%}")
    print(f"Purchases from recovery emails: {recovered} ({recovered / counts[-1]:.1%} of paid)" if counts[-1] else "")
    s, conv, i = worst
    new_conv = min(conv * (1 + a.lift), 1.0)
    extra = counts[i - 1] * (new_conv - conv)
    # downstream steps keep their conversion
    for j in range(i + 1, len(STEPS)):
        extra *= counts[j] / counts[j - 1] if counts[j - 1] else 0
    print(f"Biggest in-checkout leak: '{STEPS[i-1]}' -> '{s}' at {conv:.1%}. "
          f"A {a.lift:.0%} relative lift adds ~{extra:.1f} purchases (~{extra * a.aov:.2f} revenue) per period.")


if __name__ == "__main__":
    main()
```

Output (2026-12-01, `--aov 29.99`):

```text
step                 sessions  step conv        95% range
pricing_view             4000
checkout_start            838      20.9%      19.7%-22.2%
details_entered           525      62.6%      59.3%-65.9%
payment_submitted         415      79.0%      75.4%-82.3%
paid                      388      93.5%      90.7%-95.5%

Checkout completion (start -> paid): 46.3%; abandonment 53.7%
Purchases from recovery emails: 30 (7.7% of paid)
Biggest in-checkout leak: 'checkout_start' -> 'details_entered' at 62.6%. A 10% relative lift adds ~38.8 purchases (~1163.61 revenue) per period.
```

The sample data is synthetic; the shape (largest drop right after the checkout opens) is the common pattern in real funnels, usually caused by a surprise (price, tax, account wall, missing payment method).

## 2. Why people leave, and what to do

| Cause | Typical sign | Fix |
|---|---|---|
| **Final price higher than expected** (tax, currency conversion, fees) | Drop at checkout open; complaints "price went up" | UK/EU: show VAT-inclusive prices everywhere for consumers. US: say "plus applicable sales tax" on the pricing page. Show prices in local currency ([[Localising the Store Page and Pricing]]) |
| **Forced account creation** | Drop before details | Pay first, create the account from the checkout email afterwards; or passwordless sign-in ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]) |
| **Missing payment method** | Drop at payment step for specific countries | Wallets + local methods (table in section 4) |
| **Not sure who is charging** | Drop when an MoR's name appears | One line: "Payments are handled by <MoR>, our reseller, who also handles tax and invoices" |
| **Trust** | Drop on unknown brands | Refund policy next to the button, real support email, reviews, security note; no dark patterns |
| **Coupon field** | People leave to hunt codes | Hide the field behind "Have a code?" or apply codes via links |
| **Too many fields** | Drop on details | Email + card only for consumers; company/VAT ID optional (B2B) |
| **Slow or broken on mobile** | Mobile completion far below desktop | Test on a mid-range phone; hosted checkouts are usually fine |
| **Plan confusion** | Back-and-forth between pricing and checkout | One recommended plan; monthly/annual toggle with the real per-month saving |
| **Payment declined** | Failures at the last step | Show a clear message, offer another method; SCA handled by the provider |
| **Just browsing** | Baymard's largest single reason (42% of US shoppers have abandoned for this) | Recovery emails with consent; not much else |

### Price display rules (UK / US / EU)

| Rule | UK | US | EU |
|---|---|---|---|
| Consumer price must include tax | Yes: prices shown to consumers must include VAT (Price Marking Order 2004; DMCC Act 2024 drip-pricing ban: mandatory fees must be in the headline price, from 2025-04-06) | No: sales tax is usually added at checkout; say so | Yes: Price Indication Directive 98/6/EC and Consumer Rights Directive: total price including taxes |
| Drip pricing (mandatory fees revealed late) | Banned (DMCC Act 2024) | FTC rule on unfair or deceptive fees (2025) covers live-event tickets and short-term lodging; general FTC Act s.5 applies to others; several states have junk-fee laws | Unfair Commercial Practices Directive; total price rule |
| Currency | Show GBP to UK buyers | USD | Local currency (EUR, PLN, SEK…) helps conversion; not always required |
| Subscription price clarity | Price, frequency, renewal and how to cancel before purchase (DMCC subscription regime expected 2027) | State auto-renewal laws (e.g. California) require clear terms and consent; FTC click-to-cancel rule was vacated 2025-07-08 | Clear pre-contract information; the EU withdrawal function (from 2026-06-19) |
| Digital content withdrawal right | Consumer must expressly agree to immediate supply and acknowledge losing the 14-day right ([[Legal and Ops for Indie Software]]) | No general right | Same as UK (Consumer Rights Directive Art. 16(m)) |

## 3. Hosted, embedded or overlay checkout

| Option | Examples | Pros | Cons | Use when |
|---|---|---|---|---|
| **Hosted redirect** | Stripe Checkout (hosted), Polar checkout links, Gumroad | Fastest to ship; wallets, SCA, local methods, tax display handled | Leaves your site; less control over look | Default for most small sellers |
| **Embedded** | Stripe embedded Checkout, Stripe Payment Element, Polar embedded | Stays on your page | More code; still provider-styled | Web apps where leaving the page hurts |
| **Overlay** | Paddle overlay checkout, Paddle inline | Feels native, MoR handles tax | Script on your page; ad blockers occasionally interfere | MoR sellers who want an in-page experience |
| **Custom form with Payment Element / Elements** | Stripe Elements | Full control | You own UX, errors, edge cases, more PCI scope (still SAQ A-EP or similar) | Only with a clear reason |
| **In-app (desktop)** | Open a browser to hosted checkout; licence delivered by email and deep link | Simple; secure | Context switch | Desktop tools ([[Licensing and Anti-Piracy]]) |
| **In-client platform purchase** | Discord Premium Apps, Roblox MarketplaceService, Steam, app stores | Highest trust and lowest friction for that audience | Platform fee and rules | Where your users already are ([[Selling Games and Roblox Items vs Selling Apps]]) |

## 4. Payment methods by region

Offer wallets everywhere and the top local methods where you sell; hosted checkouts switch them on per country. Availability depends on provider and account country; check your Dashboard.

| Region | Must-have | Worth adding | Notes |
|---|---|---|---|
| **UK** | Cards, Apple Pay, Google Pay | PayPal, Link, pay-by-bank (Open Banking) | Buy-now-pay-later is rarely relevant for small software prices |
| **US** | Cards, Apple Pay, Google Pay | PayPal, Link, Cash App Pay, Amazon Pay | Many buyers expect PayPal for small purchases |
| **EU** | Cards, Apple Pay, Google Pay | **iDEAL** (Netherlands; moving to Wero), **Bancontact** (Belgium), **BLIK** and Przelewy24 (Poland), **SEPA Direct Debit** (subscriptions), Klarna, EPS (Austria), MB Way (Portugal) | Local methods can lift conversion noticeably in their countries; SEPA Debit has slower confirmation and its own dispute rules |
| **Rest of world** | Cards, wallets | Pix (Brazil), UPI (India) where supported, Alipay/WeChat Pay | Check provider support and payout rules |

For subscriptions, check that each method supports recurring charges (some local methods are one-time only).

## 5. Abandoned-checkout emails: the law (UK / US / EU)

An abandoned-checkout reminder ("You left something in your basket") is generally treated as **direct marketing** in the UK and EU, not a transactional message, because it encourages a purchase. Not legal advice.

| Question | UK | US | EU |
|---|---|---|---|
| **Main law** | PECR reg. 22 (electronic marketing) + UK GDPR; Data (Use and Access) Act 2025 raised PECR fines to the GDPR level (up to £17.5m or 4% of turnover; reported in force from early 2026) | CAN-SPAM Act (commercial email); state laws (e.g. California) mostly about deceptive content | ePrivacy Directive Art. 13 as implemented nationally + GDPR |
| **Consent needed?** | Yes for individuals, unless the **soft opt-in** applies: you got the email "in the course of a sale or negotiations for a sale", you market your own similar products, and the person was given a simple way to opt out when you collected the address and in every message. An abandoned checkout is arguably "negotiations for a sale"; ICO guidance supports this reading in some contexts, but it is **not certain** | No consent needed for commercial email; must not be deceptive; must offer opt-out | Art. 13(2) soft opt-in covers contact details obtained "in the context of the sale"; several countries read this as requiring a **completed** sale (Germany's UWG §7(3) is the usual example), so an abandoned checkout may need **consent** |
| **Safest route for all three** | Consent checkbox at checkout ("Email me about my order and offers"), unticked | Opt-out link and postal address in every email | Consent checkbox, unticked, recorded with timestamp |
| **Every message must have** | Sender identity, a free and simple opt-out | Accurate headers and subject, "advertisement" identification where applicable, **valid physical postal address**, opt-out honoured within **10 business days** | Sender identity, opt-out |
| **Penalties** | Up to £17.5m or 4% of turnover (PECR after DUAA) | Up to **$53,088 per email** (2025 inflation-adjusted figure, carried into 2026 when the FTC skipped the 2026 adjustment) | Set nationally; GDPR fines where personal data processing is unlawful |
| **Business buyers (B2B)** | Corporate subscribers (company addresses) can be emailed without consent under PECR, with opt-out; sole traders count as individuals | Same CAN-SPAM rules | Varies by country |

Practical rule: **add an unticked marketing-consent checkbox at checkout** and send reminders only to people who ticked it, in every region. It costs some recovery volume and removes most of the legal risk. US-only sellers can rely on CAN-SPAM's opt-out model, but the checkbox still helps deliverability and trust.

Bulk-sender rules (Gmail and Yahoo since 2024-02, Microsoft Outlook for consumer domains since 2025-05): authenticate with SPF, DKIM and DMARC, include one-click unsubscribe (RFC 8058) in marketing mail, and keep spam complaints under 0.3% (aim for < 0.1%). Details: [[Transactional Email for Apps]].

## 6. Stripe Checkout recovery: code

Not run — check before use. Field names follow Stripe's "Recover abandoned carts" docs as summarised on 2026-12-01: `after_expiration.recovery.enabled`, `after_expiration.recovery.allow_promotion_codes`, `consent_collection.promotions = "auto"`, recovery URL in `after_expiration.recovery.url` on the expired session, valid for 30 days; sessions expire after 24 hours by default (minimum 30 minutes via `expires_at`).

### Create the session with recovery and consent

```ts
// server/create-checkout.ts
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function createCheckout(plan: "pro_yearly" | "pro_monthly", email?: string) {
  const price = plan === "pro_yearly" ? "price_YOUR_YEARLY_ID" : "price_YOUR_MONTHLY_ID";
  return stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price, quantity: 1 }],
    customer_email: email,
    automatic_tax: { enabled: true },                    // if you use Stripe Tax (direct seller)
    allow_promotion_codes: true,
    consent_collection: { promotions: "auto" },          // shows a marketing-consent checkbox where required
    after_expiration: { recovery: { enabled: true, allow_promotion_codes: true } },
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // expire after 1 hour so the first reminder can go out
    success_url: "https://example.com/welcome?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: "https://example.com/pricing",
    metadata: { plan },
  });
}
```

### Handle `checkout.session.expired` and schedule reminders

```ts
// server/webhooks/checkout-expired.ts
import Stripe from "stripe";
import { scheduleEmail, hasPurchasedSince, isSuppressed } from "../email";

export async function onCheckoutExpired(session: Stripe.Checkout.Session) {
  const email = session.customer_details?.email ?? session.customer_email;
  const url = session.after_expiration?.recovery?.url;
  const consented = session.consent?.promotions === "opt_in";
  if (!email || !url || !consented) return;               // no consent -> no reminder (UK/EU-safe default)
  if (await isSuppressed(email)) return;                  // unsubscribed or bounced

  const base = { to: email, recoveryUrl: url, plan: session.metadata?.plan ?? "pro" };
  // The scheduler must check hasPurchasedSince(email, session.created) before each send.
  await scheduleEmail({ ...base, template: "cart_1_help", sendAt: inMinutes(0) });      // session already lasted 1 h
  await scheduleEmail({ ...base, template: "cart_2_reminder", sendAt: inHours(23) });
  await scheduleEmail({ ...base, template: "cart_3_last", sendAt: inHours(71) });
}

const inMinutes = (m: number) => new Date(Date.now() + m * 60_000);
const inHours = (h: number) => new Date(Date.now() + h * 3_600_000);
export { hasPurchasedSince };
```

Mark sessions created from a recovery URL (Stripe sets `recovered_from` on the new session; check the field name) so `paid` events can carry `recovered=true` for the funnel.

**Paddle and other MoRs:** Paddle Billing customers can build the same flow from checkout events and `transaction` webhooks; check whether your MoR offers built-in abandoned-checkout emails and how it collects consent (several MoRs send these themselves as the seller of record, which shifts the email-law duty to them; read their terms) (**unverified** per provider).

## 7. The reminder sequence

| Email | Timing | Content | Discount? |
|---|---|---|---|
| 1. Help | ~1 hour after abandon | "Anything we can help with?" Plan summary, price incl. tax, recovery link, answer to the top objection (refund policy, what happens after purchase), reply-to a real person | No |
| 2. Reminder | ~24 hours | Short benefit recap, one testimonial or screenshot, link | No |
| 3. Last note | ~72 hours | "Your checkout link expires in X days." Optionally a small, time-limited code for first-time buyers only | Optional, small, rare |

Template (email 1):

```markdown
Subject: Your <Product> checkout is saved

Hi,

You started checking out <Product> <Plan> (<price incl. VAT / plus tax>) but didn't finish.
Here's your saved checkout: <recovery link> (works for 30 days).

Two things people often ask:
- Refunds: 30 days, no questions.
- After you pay: you get your licence key by email straight away and can activate it on up to 3 PCs.

If something went wrong with payment, just reply and I'll help.

<Name>, <Product>
<Company name, postal address>  ·  Unsubscribe: <one-click link>
```

Measure each email's recovered purchases and unsubscribes; stop the sequence the moment the person buys.

## 8. Checkout by product type

| Product | Where checkout happens | Specific tips |
|---|---|---|
| **SaaS / web app** | Hosted or embedded checkout from pricing page and in-app upgrade | Pre-fill email for signed-in users; one-click upgrade for existing customers (saved method) with confirmation |
| **Desktop tool** | Browser opens hosted checkout from the app; key emailed and deep-linked back | Pass an install id in metadata so the app can pick up the licence automatically; handle "bought on another PC" |
| **Discord bot** | Premium Apps purchase in Discord, or website checkout after Discord OAuth | Link from the bot's upsell message straight to checkout with the guild id pre-filled; show which server gets premium |
| **Browser extension** | Website checkout opened from the extension | Pass install id; poll or push entitlement back ([[Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma]]) |
| **Mobile app** | Store purchase sheet (IAP), or web checkout where allowed (US link-outs) | Paywall clarity; restore purchases button ([[Mobile Companion App Selling Tied to a Desktop Licence]]) |
| **Roblox game** | `MarketplaceService` purchase prompt | No emails (no contact data); improve the moment of the prompt (worked example 2) |
| **Indie game on own site** | Key store or itch.io | Usually better to sell on Steam/itch.io and let them handle checkout |

## What great looks like

- [ ] Funnel events exist for each step, with `paid` recorded server-side from webhooks.
- [ ] Step conversions are reported with ranges, not single noisy percentages.
- [ ] UK/EU consumers see VAT-inclusive prices before checkout; US buyers see "plus tax" if tax is added.
- [ ] No account wall before payment; email + payment only for consumers.
- [ ] Wallets and the main local payment methods for your top countries are on.
- [ ] The checkout says who charges the card (MoR) and shows the refund policy.
- [ ] Recovery emails go only to consenting buyers (or US buyers under CAN-SPAM opt-out rules), include identity, postal address (US) and one-click unsubscribe.
- [ ] Reminders stop on purchase, number at most three, and lead with help, not discounts.
- [ ] Recovered purchases are attributed and the sequence's unsubscribe rate is tracked.
- [ ] Checkout changes are tested with enough volume or judged qualitatively when volume is small.

## Worked example 1: a SaaS annual plan with a leaky checkout

**Context.** A web-based invoicing SaaS for freelancers, $12/month or $120/year (£10/£100, €11/€110). 4,000 pricing-page views a month; Stripe Checkout (direct seller with Stripe Tax). The funnel looks like the sample output: 21% start checkout, but only 63% of those enter details.

**Diagnosis.**
- Session recordings (with consent) and five short calls with people who abandoned ([[Customer Research After Launch - Research Ops for One Person]]) show two causes: EU and UK visitors saw prices without VAT on the pricing page and a higher total in checkout; and the "Create account" step came before checkout.
- Payment methods: Dutch and Belgian visitors were 9% of traffic with below-average completion; iDEAL and Bancontact weren't enabled.

**Changes.**
1. Pricing page shows VAT-inclusive prices for UK/EU visitors (Stripe Tax price-inclusive settings per currency) and "plus tax" for US visitors.
2. Checkout first, account after: the success page sets a password or sends a magic link.
3. iDEAL and Bancontact enabled (one-time payments for annual plans; cards and SEPA Debit for monthly).
4. Recovery: consent checkbox + three-email sequence above.

**Result after six weeks (illustrative).** Start → details rose from 63% to 74% (range 71–77% at that volume); Benelux completion matched the average; recovery emails produced 6–8% of paid checkouts from about 35% of abandoners who had consented. About 45% of abandoners ticked the box in the UK/EU; US consent was higher.

**Legal check.** UK/EU: reminders only to consenting buyers; consent stored with timestamp and wording. US: CAN-SPAM footer with postal address and one-click unsubscribe. All regions: unsubscribe honoured immediately.

## Worked example 2: a Roblox simulator's shop purchase prompt

**Context.** A Roblox simulator sells a 2× coins game pass (199 R$) and coin packs (developer products). Analytics show 1,900 prompts a day but only 11% completed. There's no email or contact data, so "recovery" means improving the prompt moment and showing the offer again later.

**Instrumentation.** Log each prompt and its result from `MarketplaceService.PromptGamePassPurchaseFinished` (pass) and the `ProcessReceipt` callback (products), with where the prompt came from (shop button, auto-popup after a loss, NPC). Use Roblox's own analytics events or your own aggregated logging ([[Analytics, Live Ops and Events]]).

Not run — check before use. Logs prompt outcomes by source on the server.

```lua
-- ServerScriptService/PurchaseFunnel.server.luau
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local RequestPrompt = ReplicatedStorage:WaitForChild("RequestPassPrompt") :: RemoteEvent
local PASS_ID = 0 -- your game pass id
local VALID_SOURCES = { shop = true, npc = true, after_loss = true }

local pendingSource: { [number]: string } = {}
local stats = { shown = {}, bought = {} } :: { shown: { [string]: number }, bought: { [string]: number } }

RequestPrompt.OnServerEvent:Connect(function(player: Player, source: unknown)
	if type(source) ~= "string" or not VALID_SOURCES[source] then return end -- never trust client strings
	pendingSource[player.UserId] = source
	stats.shown[source] = (stats.shown[source] or 0) + 1
	MarketplaceService:PromptGamePassPurchase(player, PASS_ID)
end)

MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, purchased)
	if passId ~= PASS_ID then return end
	local source = pendingSource[player.UserId] or "unknown"
	pendingSource[player.UserId] = nil
	if purchased then
		stats.bought[source] = (stats.bought[source] or 0) + 1
		-- grant the perk via your ownership check, not this event alone
	end
end)

Players.PlayerRemoving:Connect(function(player)
	pendingSource[player.UserId] = nil
end)
-- Periodically flush `stats` to your analytics (aggregated counts only).
```

**Findings.** Auto-popups after a loss: 1,300 prompts/day at 4% completion and a spike in leaving the game; shop button: 450 prompts/day at 28%; NPC offer after the first rebirth: 150 prompts/day at 31%.

**Changes.** Remove the after-loss popup (it also leans towards a dark pattern, [[Dark Patterns and Ethical Monetization]]); show a non-blocking "2× coins" badge in the HUD that opens the shop; keep the NPC offer at the first rebirth; show the item's effect in a 10-second preview before the prompt.

**Result (illustrative).** Prompts fell to 700 a day, completion rose to 24%, daily pass sales rose by about 20%, and session length recovered. Roblox handles payment methods, tax and refunds; the levers are timing, clarity and fairness ([[Monetisation]], [[Monetisation Policy, Safety and Age Rules]]).

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Treating abandoned-cart emails as transactional | In UK/EU they're usually marketing | Consent checkbox; soft opt-in only where clearly valid |
| Pre-ticked consent boxes | Not valid consent under UK/EU GDPR | Unticked, recorded |
| Showing ex-VAT prices to UK/EU consumers | Breaks price rules; causes surprise at checkout | VAT-inclusive for consumers |
| Recording "paid" from the success page | Misses async payments, counts refreshes | Webhook-based `paid` |
| Discount in the first reminder | Trains abandonment; cuts margin | Help first; rare, small, first-time-only codes |
| Account creation before payment | Large drop | Pay first, account after |
| Building a custom card form "for branding" | More scope, worse wallets/SCA | Hosted, embedded or overlay checkout |
| Declaring a winner on small numbers | Noise looks like signal | Ranges; sample-size checks |
| Repeated auto-popup purchase prompts in games | Annoys players; can breach platform norms | Player-initiated prompts at natural moments |
| Forgetting the US postal address in emails | CAN-SPAM requirement | Footer with valid address |

## FAQ

**What's a "good" checkout completion rate for software?**
For one-item software checkouts, completion from checkout start to paid of 50–70% is common in published SaaS benchmarks; treat your own trend as the real benchmark (**unverified** general range).

**Can I email people who abandoned without giving an email?**
No: there's nothing to send to, and identifying them by other means for marketing is not lawful in the UK/EU.

**Does Stripe send abandoned-cart emails for me?**
Stripe has a no-code Cart Recovery Emails feature in invite-only beta for US businesses (as of the docs checked 2026-12-01); otherwise you send them via the API flow above.

**Should the checkout be in the user's language?**
Yes; hosted checkouts localise automatically from the browser language. Match your pricing page ([[Localising the Store Page and Pricing]]).

**Is PayPal worth the extra fees?**
For consumer software under about $30, often yes: some buyers only pay with PayPal. Measure share and completion after enabling it.

**How do I test checkout changes with low traffic?**
Change one thing at a time, compare 2–4 week periods with ranges, and back it with qualitative evidence (calls, recordings) ([[Pricing Experiments and A-B Tests for a Solo Product]]).

**Do MoR checkouts send reminders themselves?**
Some do or offer it; check whether they do so as seller of record and how they collect consent; don't double up with your own sequence.

## Pitfalls

- **Surprise totals.** Fix: tax-inclusive or clearly "plus tax" prices before checkout.
- **Recovery emails to people who already bought** (another device/session). Fix: check purchases before every send.
- **Coupon hunting.** Fix: hide the code field; use links.
- **Ignoring mobile.** Fix: test on a phone every release.
- **Too many reminders.** Fix: three, then stop.
- **No consent record.** Fix: store timestamp, wording and source.
- **Tracking without consent** in UK/EU. Fix: server-side events and a consent-aware client.

## Unverified / changes fast

- Baymard average cart abandonment: 70.22% on Baymard's list page vs 70.19% in its 2025 checkout report (both checked via search summary 2026-12-01). The "unexpected costs 39%" figure seen in secondary sources was **not confirmed** on Baymard's site.
- Whether an abandoned checkout counts as "negotiations for a sale" under the UK soft opt-in, and national EU readings (Germany stricter): **not settled**; consent is the safe route.
- CAN-SPAM maximum penalty $53,088 per email: 2025 figure carried into 2026 (FTC notice that 2026 adjustments were not made); confirmed via secondary sources and the Federal Register notice summary.
- Stripe field names (`consent.promotions`, `recovered_from`) and Cart Recovery Emails beta status: from Stripe docs summaries on 2026-12-01; check the API reference.
- Gmail/Yahoo/Outlook bulk-sender thresholds: from 2024–2025 announcements; check current rules.
- UK DMCC subscription regime start (reported January to spring 2027).
- iDEAL migration to Wero timing: **unverified**.

## Real-world references

- Baymard Institute: cart abandonment statistics and checkout usability benchmark.
- Stripe docs: "Recover abandoned carts" (docs.stripe.com/payments/checkout/abandoned-carts) and Checkout Session API.
- ICO guidance on electronic mail marketing and the soft opt-in; FTC "CAN-SPAM Act: A Compliance Guide for Business".
- Paddle Billing docs: checkout events and overlay checkout.
- Checkout screen patterns: [[Screen Blueprints - Common App and Web Screens]] and [[Sleek Landing Page and Marketing Site References]].

## Sources

- baymard.com/lists/cart-abandonment-rate and baymard.com checkout benchmark — 70.22% / 70.19%, "just browsing" 42%; checked 2026-12-01 via search summary.
- docs.stripe.com/payments/checkout/abandoned-carts — recovery parameters, 30-day URL, 24-hour default expiry, 30-minute minimum; checked 2026-12-01 via search summary.
- Federal Register 2026 FTC notice (no 2026 civil-penalty adjustment) and secondary sources for $53,088 — checked 2026-12-01.
- Law-firm summaries of the UK Data (Use and Access) Act 2025 (PECR fines, soft opt-in extended to charities) — checked 2026-12-01.
- Funnel script: run locally 2026-12-01 (Python 3.15.0) on synthetic data.

## Related

- [[Pricing Models for Desktop Utilities]] · [[Landing Pages That Sell an App]] · [[Localising the Store Page and Pricing]] · [[Payment Providers Compared - Fees Table]]
- [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]] · [[Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back]] · [[Transactional Email for Apps]]
- [[Analytics and Metrics for a Paid Desktop App]] · [[Pricing Experiments and A-B Tests for a Solo Product]] · [[Web Analytics, Privacy and Cookie Consent]]
- [[Legal and Ops for Indie Software]] · [[Dark Patterns and Ethical Monetization]] · [[Selling Apps MOC]]
