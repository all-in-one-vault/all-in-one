---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, payments, fraud, chargebacks, card-testing, stripe]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How a small software seller taking card payments directly (Stripe or another processor, not a merchant of record) stops card testing, stolen-card key resellers, friendly fraud, refund and trial abuse: fraud types for software, card-network monitoring thresholds (Visa VAMP 1.5% merchant line from 2026-04-01), dispute fees (Stripe $15 + $15 countered fee since 2025-06-17), SCA/3DS and liability shift side by side for UK / US / EU, checkout hardening code (rate limit + Turnstile + Radar rules), early-fraud-warning auto-refund and licence revocation code, a tested monthly dispute-ratio monitor, evidence packs, and worked examples for a Discord bot subscription and a desktop licence-key store."
use-when: ["selling directly with Stripe or another processor instead of a merchant of record", "a sudden flood of small failed or $1 payments hits the checkout", "disputes or chargebacks are rising", "deciding whether to switch to a merchant of record to offload fraud", "writing the checkout and webhook code for a paid app", "answering a dispute and building an evidence pack"]
stack: [typescript, nodejs, stripe, cloudflare-turnstile, python]
level: intermediate
verified: 2026-12-01
---

# Fraud, Card Testing and Chargeback Prevention for Direct Sellers

> Not legal or financial advice. Network thresholds and processor fees change; check your processor's current pages and your own agreement.

> [!summary] TL;DR
> - **If you sell through a merchant of record (Paddle, Polar, Creem, Dodo, Stripe Managed Payments, FastSpring), the MoR carries most fraud and dispute work** and usually the liability; read their terms for any dispute fee they pass on. **If you sell directly (Stripe, Braintree, Adyen, PayPal as processor), fraud is your problem**: every dispute costs the order, a fee, and counts against monitoring thresholds that can end your account.
> - **Cheap digital products attract card testing:** bots run thousands of stolen cards through a low-priced checkout to see which work. Signs: many declines, many tiny orders, many cards per IP or email. Stop it with a protected checkout (bot challenge before creating a session, rate limits, minimum price, Radar rules), not by refunding after.
> - **Network thresholds:** Visa's Acquirer Monitoring Program (VAMP) counts fraud reports + disputes against settled transactions; the **merchant "excessive" line is 1.5%** (with at least 1,500 counted events a month) in the US, EU, Canada and Asia-Pacific **from 2026-04-01**. Processors often act far earlier. Aim to stay **under ~0.5%**.
> - **Dispute costs (Stripe):** US **$15** per dispute received plus a **$15 counter fee** if you respond (returned if you win) for disputes after 2025-06-17; UK £20 + £20; EU about €20. A lost $4.99 order costs about $20–35 all in.
> - **SCA/3DS:** mandatory for most customer-initiated card payments in the **UK and EEA** (with liability shift to the issuer for fraud disputes when authenticated); optional in the **US**, where you can request 3DS on risky payments for the same shift.
> - **Act on early fraud warnings:** refund the charge and revoke the licence before it becomes a dispute; a refunded charge can't be disputed for fraud and doesn't count as a dispute.

## Use this note when

- You take payments directly and want the checkout and webhooks built safely from day one.
- Payments dashboards show a spike in declines or tiny orders (card testing in progress: jump to section 5).
- Dispute emails are arriving and you need to answer them or reduce them.
- You are weighing a merchant of record mainly to offload fraud and tax.

Read instead:
- Refund policy, saved replies, support handling and the dispute lifecycle → [[Customer Support and Refunds Playbook]].
- Comparing MoR and processor fees → [[Payment Providers Compared - Fees Table]].
- Webhook plumbing and idempotency → [[Webhooks Receiving and Sending Reliably]] and [[Payments Backend Deep Dive - Stripe Paddle and Polar]].
- Licence keys and revocation → [[Licensing and Anti-Piracy]].
- API key abuse and AI-cost abuse (not card fraud) → [[Keys, Cost Control and Abuse Prevention for Paid Apps]].
- Checkout design for conversion (the other side of the same page) → [[Checkout Conversion and Abandoned-Cart Recovery]].

## 1. Who carries the fraud: MoR vs direct

| Question | Merchant of record (Paddle, Polar, Creem, Dodo, Stripe MP, FastSpring) | Direct processor (Stripe, Braintree, Adyen, Square) |
|---|---|---|
| Who is the seller to the customer? | The MoR | You |
| Who answers disputes? | The MoR (some ask you for evidence) | You |
| Who pays dispute fees and lost funds? | Usually the MoR absorbs fraud losses; some charge a dispute fee or pass on losses above a level; **check terms** | You |
| Whose monitoring ratio is at risk? | The MoR's (they may still close your account for abuse) | Yours |
| Fraud tools | Built in | Radar (Stripe) or third-party; you configure rules |
| When it fits | Most small sellers, especially low-priced products and global consumer sales | Higher volume, B2B invoices, custom flows, when the MoR fee is too high |

If your product is under about $10 and sold globally to consumers, an MoR removes both VAT/sales tax and most fraud handling ([[VAT and Sales Tax for Software Sellers]]). The rest of this note assumes direct selling, but sections 3, 6 and 7 also help with MoR accounts (MoRs close accounts that attract abuse).

## 2. Fraud types that hit software sellers

| Type | What happens | Signs | Main defence |
|---|---|---|---|
| **Card testing (enumeration)** | Bots try stolen card numbers through your checkout, usually at low amounts | Decline rate jumps from ~5–10% to 50%+; many cards per IP/email/device; odd emails; bursts at night | Bot challenge before session creation, rate limits, Radar rules, minimum price, block card-on-file updates by anonymous users |
| **Stolen card purchases for resale** | Fraudsters buy licence keys or gift subscriptions with stolen cards and resell them | Several keys bought at once, mismatched country (IP vs card), disposable emails, keys activated far from buyer | Quantity limits, delayed key delivery for risky orders, 3DS, revocation on fraud warning |
| **Friendly fraud** | Real customer disputes a real purchase ("didn't recognise it", "didn't cancel") | Customer who used the product; unclear statement descriptor; forgotten renewals | Clear descriptor, renewal reminders, easy refunds and cancellation, Visa Compelling Evidence 3.0 data |
| **Refund abuse** | Buy, use, refund, repeat | Same person or device refunding repeatedly | Refund limits per account in your policy (consumer-law minimums still apply), licence revocation on refund |
| **Trial abuse** | Many free trials with throwaway emails or cards | Same device or card fingerprint across trials | Card fingerprint checks, one trial per payment method, device limits ([[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]) |
| **Account takeover** | Stolen logins used to make purchases or steal keys | Logins from new devices/countries followed by purchases | 2FA/passkeys, new-device alerts ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]) |
| **Promo code abuse** | Leaked or stacked codes | Code use far beyond the audience it was given to | Per-customer limits, expiry, unique codes ([[Affiliate and Creator Partnerships]]) |
| **Affiliate fraud** | Affiliates buy with stolen cards to earn commission | Commission-generating orders that later dispute | Pay commission after the dispute window (60–120 days) |

## 3. Network monitoring: the numbers that close accounts

Card networks watch merchants and their acquirers. Your processor sits between you and the network and usually applies **stricter internal limits** than the network.

| Programme | Measures | Merchant thresholds (as reported 2026) | Notes |
|---|---|---|---|
| **Visa Acquirer Monitoring Program (VAMP)** | (Fraud reports TC40 + disputes TC15) ÷ settled card-not-present transactions, monthly | **Excessive ≥ 1.5%** with **≥ 1,500** counted events, in US, EU, Canada, Asia-Pacific **from 2026-04-01** (was ≥ 2.2% before); CEMEA uses a different test; a separate **enumeration (card-testing) ratio** with a reported merchant threshold of **≥ 20%** | Acquirers have their own VAMP lines (Above Standard ≥ 0.5%, Excessive ≥ 0.7%), so processors push merchants well below 1.5% |
| **Mastercard Excessive Chargeback Program** | Chargebacks ÷ previous month's transactions | Reported: Excessive Chargeback Merchant at 1.5% and 100+ chargebacks; High Excessive at 3% and 300+ (**unverified** this session) | Fines escalate monthly |
| **Processor internal limits** | Dispute rate, fraud rate, refund rate | Often around 0.75–1% disputes triggers review (**varies, unpublished**) | Can mean reserves, payout delays or closure |

A small seller rarely reaches the 1,500-event count, but **processors act on the ratio alone**. Track it monthly with the script in section 8.

### What a dispute costs (direct seller)

| Region (Stripe, standard pricing) | Dispute received | Countering it | Notes |
|---|---|---|---|
| US | **$15** (kept even if you win) | **$15** counter fee for disputes from 2025-06-17, **returned if you win**; waived when Smart Disputes counters for you | Third-party guides say Smart Disputes takes a share of won amounts (reported 30%, **unverified**) |
| UK | **£20** | **£20** countered fee (per vault note, 2026-11-28) | Check your Dashboard |
| EU | About **€20** (varies by country; **check**) | Similar counter fee | Check your Dashboard |

Add the lost order value, the processing fee you don't get back, the licence you already delivered, and your time. On a $4.99 product, one dispute wipes out the margin on 5–10 sales.

## 4. SCA, 3D Secure and liability shift (UK / US / EU)

| Topic | UK | US | EU |
|---|---|---|---|
| **Strong Customer Authentication** | Required for most customer-initiated online card payments (UK SCA rules from the FCA, derived from PSD2) | No SCA mandate | Required under PSD2 RTS for customer-initiated online payments within the EEA |
| **Exemptions** | Low value (under £30 / about €30, with cumulative limits), merchant-initiated transactions (renewals after an authenticated first payment), trusted beneficiaries, TRA | n/a | Same set (low value under €30 with counters, MIT, TRA by fraud rate) |
| **Liability shift with 3DS** | Fraud disputes on authenticated payments generally shift to the issuer | Same shift if you choose to request 3DS | Same |
| **Effect on conversion** | Some friction; usually small with 3DS2 | Request 3DS only when Radar flags risk | Some friction |
| **Consumer chargeback rights** | Card scheme chargebacks; plus **Section 75** Consumer Credit Act for credit-card purchases between £100 and £30,000 (rarely relevant to cheap software) | Fair Credit Billing Act for credit cards (billing errors disputed within 60 days of statement); Regulation E for debit (unauthorised transfers) | PSD2: refunds for unauthorised transactions; scheme chargebacks |
| **Typical dispute window** | Card scheme rules: commonly up to 120 days from transaction for most reason codes (varies by scheme and reason) | Same | Same |

Stripe handles SCA automatically with Payment Intents / Checkout when you let it; Radar can request 3DS for risky US payments with a rule (`Request 3D Secure if :risk_level: = 'elevated'`, check current syntax).

## 5. Card testing: detect and stop

### Signs in the dashboard

| Signal | Normal | Card testing |
|---|---|---|
| Authorisation decline rate | 5–15% | 40–90% |
| Distinct cards per customer/email/IP per hour | 1 | 5–100 |
| Order value | Your prices | Lowest price, or the smallest possible "update card" / $0 auth |
| Customer emails | Real names | Random strings, same domain, numbered patterns |
| Time pattern | Your audience's day | Bursts, often overnight |
| Endpoints hit | Checkout page then session | Session-creation endpoint directly, card-update or SetupIntent endpoints |

### Immediate response (first hour)

1. **Turn on the bot challenge** for session creation (or switch the checkout endpoint off with a kill switch: [[Feature Flags and Kill Switches as a Release Process]]).
2. **Add Radar block rules** for the attack pattern (examples below).
3. **Rate-limit** by IP, email and card fingerprint.
4. **Check card-update and SetupIntent endpoints**: attackers often use "add a payment method" flows that don't charge.
5. **Refund any successful fraudulent charges** and revoke keys or access.
6. Tell your processor if the attack is large; they may have more tools and it protects your account standing.
7. Afterwards, write a short postmortem ([[Incident Management for Solo Products - Severity, Status Updates and Postmortems]]).

### Prevention checklist

- [ ] Checkout sessions created only by your server, only after a bot challenge (Cloudflare Turnstile, hCaptcha, reCAPTCHA) or a signed-in user.
- [ ] Rate limits on session creation and payment-method endpoints.
- [ ] No public endpoint that attaches a card without a challenge and a logged-in account.
- [ ] Minimum price above the level attackers like ($1 or less); avoid $0 auth flows for anonymous users.
- [ ] Radar (or equivalent) on, with rules for velocity and risk level.
- [ ] Alerts when decline rate in the last hour > 3× normal.
- [ ] Quantity limit per order for licence keys (e.g. 5 without contact).

### Radar rules (examples)

Not run — check before use. Rule syntax and attribute names come from Stripe's Radar docs; confirm current names in your Dashboard's rule editor (Radar for Fraud Teams needed for custom rules on standard accounts).

```text
Block if :card_count_for_ip_address_hourly: > 3
Block if :card_count_for_email_daily: > 3
Block if :declined_charges_per_ip_address_hourly: > 5
Block if :risk_level: = 'highest'
Request 3D Secure if :risk_level: = 'elevated'
Review if :amount_in_usd: > 100 and :is_new_customer:
Block if :email_domain: in @disposable_domains
Review if :ip_country: != :card_country: and :amount_in_usd: > 20
```

`@disposable_domains` is a list you maintain in Radar. Start with rules in **review** mode for a week where you can, check false positives, then block.

### Protected checkout endpoint (Node.js + Express, Stripe Checkout, Turnstile)

Not run — check before use. Package versions and API shapes change; `stripe` Node SDK and Turnstile's `siteverify` endpoint are as documented in 2025–2026.

```ts
// server/checkout.ts
import express from "express";
import Stripe from "stripe";
import rateLimit from "express-rate-limit";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);   // secret from env, never in code
const router = express.Router();

// 5 session attempts per IP per 10 minutes; tune to your traffic.
const limiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });

async function verifyTurnstile(token: string, ip: string): Promise<boolean> {
  const body = new URLSearchParams({
    secret: process.env.TURNSTILE_SECRET_KEY!,
    response: token,
    remoteip: ip,
  });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await res.json()) as { success: boolean };
  return data.success === true;
}

const PRICES: Record<string, string> = {
  pro_yearly: "price_YOUR_YEARLY_ID",
  pro_monthly: "price_YOUR_MONTHLY_ID",
};

router.post("/api/checkout", limiter, express.json(), async (req, res) => {
  const { plan, turnstileToken, email } = req.body ?? {};
  if (!PRICES[plan]) return res.status(400).json({ error: "Unknown plan" });
  if (typeof turnstileToken !== "string" || !(await verifyTurnstile(turnstileToken, req.ip ?? ""))) {
    return res.status(403).json({ error: "Please complete the check and try again." });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: PRICES[plan], quantity: 1 }],   // quantity fixed server-side
    customer_email: typeof email === "string" ? email.slice(0, 254) : undefined,
    success_url: "https://example.com/thanks?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: "https://example.com/pricing",
    allow_promotion_codes: true,
    metadata: { plan, ip: req.ip ?? "" },                 // helps evidence later; disclose in privacy policy
  });
  res.json({ url: session.url });
});

export default router;
```

Behind a proxy (Cloudflare, a load balancer), set Express `trust proxy` correctly so `req.ip` is the client, not the proxy.

## 6. Early fraud warnings, refunds and revocation

Issuers send **early fraud warnings (EFWs)** (Visa TC40 / Mastercard SAFE reports) when a cardholder reports fraud. Not every EFW becomes a dispute, but many do. For low-priced digital products, **refunding on an EFW** is usually cheaper than waiting: a refunded charge can't then be disputed for fraud, and you avoid the dispute fee. The EFW itself still counts in VAMP's fraud side, so prevention matters more than reaction.

### Webhook: refund on early fraud warning and revoke access

Not run — check before use. Event names `radar.early_fraud_warning.created` and `charge.dispute.created` are from Stripe's docs; verify against your API version.

```ts
// server/stripe-webhook.ts
import express from "express";
import Stripe from "stripe";
import { revokeLicenceByCharge, recordFraudEvent, alreadyProcessed, markProcessed } from "./licences";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const router = express.Router();

router.post("/webhooks/stripe", express.raw({ type: "application/json" }), async (req, res) => {
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"] as string, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return res.status(400).send("Bad signature");
  }
  if (await alreadyProcessed(event.id)) return res.sendStatus(200);   // idempotency

  switch (event.type) {
    case "radar.early_fraud_warning.created": {
      const efw = event.data.object as Stripe.Radar.EarlyFraudWarning;
      const chargeId = typeof efw.charge === "string" ? efw.charge : efw.charge.id;
      const charge = await stripe.charges.retrieve(chargeId);
      if (!charge.refunded && !charge.disputed && efw.actionable) {
        await stripe.refunds.create({ charge: chargeId, reason: "fraudulent" });
      }
      await revokeLicenceByCharge(chargeId, "early_fraud_warning");
      await recordFraudEvent({ chargeId, type: "efw", fraudType: efw.fraud_type });
      break;
    }
    case "charge.dispute.created": {
      const dispute = event.data.object as Stripe.Dispute;
      const chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge.id;
      await revokeLicenceByCharge(chargeId, `dispute:${dispute.reason}`);
      await recordFraudEvent({ chargeId, type: "dispute", fraudType: dispute.reason });
      break;
    }
    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      await revokeLicenceByCharge(charge.id, "refund");
      break;
    }
  }
  await markProcessed(event.id);
  res.sendStatus(200);
});

export default router;
```

Revocation details per product type (desktop keys, Discord entitlements, SaaS seats, Roblox receipts) are in [[Licensing and Anti-Piracy]] and [[Customer Support and Refunds Playbook]].

**Refund-first is a choice:** for a $200 B2B licence with strong evidence of a legitimate buyer, contact the customer first. For a $5 consumer product with an EFW, refund automatically.

## 7. Friendly fraud and winning disputes

### Prevent

| Cause | Prevention |
|---|---|
| Unrecognised charge | Statement descriptor that matches your product name (`EXAMPLEAPP* PRO YEARLY`), support URL in the descriptor where allowed, receipt emails |
| Forgotten renewal | Renewal reminder 7 days before annual renewals (required or expected in several places; see UK DMCC regime expected 2027, EU and US state auto-renewal laws), one-click cancel |
| "Didn't get it" | Instant delivery email with key and download link; account page showing purchases |
| Refund refused | Generous refund window (30 days is common); a refund costs less than a dispute |
| Family member used the card | Clear receipts; parental-purchase guidance for games and Roblox-adjacent products |

### Respond (evidence pack)

| Reason code family | Evidence that helps |
|---|---|
| Fraudulent / unauthorised | 3DS authentication result; IP and device matching earlier undisputed purchases; account login history; licence activations from the customer's usual location; **Visa Compelling Evidence 3.0** (two or more prior undisputed transactions 120–365 days old with matching IP/device/account data) |
| Product not received | Delivery email log, download/activation logs with timestamps, account usage |
| Not as described | Product page snapshot at purchase time, release notes, support conversation |
| Subscription cancelled | Terms accepted at checkout, cancellation policy shown, proof no cancellation was requested, renewal reminder sent |
| Duplicate / incorrect amount | Order records showing separate purchases |

Keep the logs that make these possible (with a lawful basis and a retention period in the privacy policy: [[GDPR and Data Protection for Small Apps]]). Answer before the deadline; respond only when the evidence is strong, since a lost counter costs the counter fee on top.

**Alerts and rapid resolution services:** Visa's Rapid Dispute Resolution (Verifi RDR) and Ethoca/Verifi pre-dispute alerts let you refund before a dispute is filed; some processors offer them as add-ons. Useful above a few disputes a month; check pricing.

## 8. Monthly dispute-ratio monitor

Run on 2026-12-01 with Python 3.15.0 on the sample `months.csv` below (a $4.99 subscription bot); output shown. It computes a VAMP-shaped ratio ((fraud reports + disputes) ÷ settled transactions), the authorisation decline rate, a rough cost, and flags internal warnings and likely card-testing months.

```python
#!/usr/bin/env python3
"""Monthly fraud and dispute health check for a direct seller.

Usage: python dispute_monitor.py months.csv

months.csv columns:
month,settled_card_tx,disputes,fraud_reports_tc40,auth_attempts,auth_declines,refunds,avg_order,dispute_fee
Ratios follow the shape of Visa's VAMP (fraud reports + disputes) / settled card transactions.
Thresholds are configurable defaults, not your acquirer's contract.
"""
import csv
import sys

VAMP_MERCHANT_EXCESSIVE = 0.015    # 1.5% (Visa merchant threshold from 2026-04-01 in US/EU/AP/Canada, with a count minimum)
VAMP_MIN_COUNT = 1500              # Visa counts minimum for the merchant programme
INTERNAL_WARN = 0.0065             # your own early-warning line (many processors act well below network thresholds)
DECLINE_SPIKE = 0.30               # auth decline rate that suggests card testing


def main(path):
    print(f"{'month':<8}{'ratio':>8}{'count':>7}{'decl%':>7}{'cost':>10}  status")
    for r in csv.DictReader(open(path, newline="", encoding="utf-8")):
        tx = int(r["settled_card_tx"])
        disputes = int(r["disputes"])
        tc40 = int(r["fraud_reports_tc40"])
        count = disputes + tc40
        ratio = count / tx if tx else 0
        decl = int(r["auth_declines"]) / int(r["auth_attempts"]) if int(r["auth_attempts"]) else 0
        # Cost of disputes: lost order value + fee (assume lost) ; refunds counted at order value
        cost = disputes * (float(r["avg_order"]) + float(r["dispute_fee"])) + int(r["refunds"]) * float(r["avg_order"])
        status = []
        if ratio >= VAMP_MERCHANT_EXCESSIVE and count >= VAMP_MIN_COUNT:
            status.append("NETWORK EXCESSIVE")
        elif ratio >= VAMP_MERCHANT_EXCESSIVE:
            status.append("ratio over 1.5% (below count minimum; processor may still act)")
        elif ratio >= INTERNAL_WARN:
            status.append("internal warning")
        if decl >= DECLINE_SPIKE:
            status.append("possible card testing")
        print(f"{r['month']:<8}{ratio:>8.2%}{count:>7}{decl:>7.0%}{cost:>10.2f}  {'; '.join(status) or 'ok'}")


if __name__ == "__main__":
    main(sys.argv[1])
```

```csv
month,settled_card_tx,disputes,fraud_reports_tc40,auth_attempts,auth_declines,refunds,avg_order,dispute_fee
2026-08,1840,3,4,1990,150,22,4.99,15
2026-09,1910,4,6,2075,165,25,4.99,15
2026-10,2050,9,21,9800,7630,31,4.99,15
2026-11,2120,5,8,2300,180,27,4.99,15
```

Output (2026-12-01):

```text
month      ratio  count  decl%      cost  status
2026-08    0.38%      7     8%    169.75  ok
2026-09    0.52%     10     8%    204.71  ok
2026-10    1.46%     30    78%    334.60  internal warning; possible card testing
2026-11    0.61%     13     8%    234.68  ok
```

Fraud report counts come from your processor (Stripe shows early fraud warnings; exact TC40 counts may not be exposed, so EFWs are a fair proxy). The cost column assumes every dispute is lost and ignores processing fees; it's for trend-watching.

## 9. By product type

| Product | Fraud pattern to expect | Specific defence |
|---|---|---|
| **Discord bot premium (direct Stripe on your site)** | Card testing on cheap monthly tiers; friendly fraud from server admins whose co-admin bought | Turnstile + rate limits; Discord OAuth before checkout; descriptor with bot name; receipt to buyer and server owner. Premium Apps sold inside Discord are handled by Discord ([[Discord Bot Monetisation and Growth]]) |
| **Desktop licence keys** | Stolen-card bulk purchases for grey-market resale | Quantity limits, delay key delivery for flagged orders, activation caps, revocation on EFW ([[Licensing and Anti-Piracy]]) |
| **SaaS subscriptions** | Trial abuse; card testing on signup; friendly fraud on annual renewals | Card fingerprint per trial, renewal reminders, easy cancel |
| **Mobile apps (store billing)** | Store handles payments; you see refunds via store notifications | Revoke on refund notifications (App Store Server Notifications, Play voided purchases) ([[In-app Purchases and Subscriptions]]) |
| **Roblox games** | Robux purchases handled by Roblox; "chargeback" shows as Robux reversals for some cases | Use receipt processing correctly; don't grant items twice ([[Customer Support and Refunds Playbook]] Roblox receipt log) |
| **Browser extensions (own checkout)** | Card testing through a payment page linked from the extension | Same as web; never put secret keys in the extension |
| **Games on your own site (itch.io / own store)** | Key resale | Prefer platform stores (Steam, itch.io) that handle fraud |

## What great looks like

- [ ] You know, in writing, whether your provider is an MoR or processor and who pays for disputes.
- [ ] Checkout sessions are created server-side only, behind a bot challenge or login, with rate limits and server-set prices and quantities.
- [ ] Radar (or equivalent) is on with velocity rules; rules were tested in review mode first.
- [ ] SCA is handled automatically for UK/EEA buyers; US risky payments request 3DS.
- [ ] Early fraud warnings trigger an automatic refund (for low-value orders) and licence revocation.
- [ ] Disputes and refunds revoke access through one idempotent webhook handler.
- [ ] The statement descriptor names the product; receipts and renewal reminders go out.
- [ ] A monthly ratio check exists with an internal warning line well under 1.5%.
- [ ] An evidence pack can be assembled in 15 minutes (logs retained with a privacy-policy basis).
- [ ] A card-testing runbook exists and the checkout has a kill switch.

## Worked example 1: card testing against a Discord bot's $4.99 subscription

**Context.** A Discord moderation bot sells a $4.99 / £3.99 / €4.49 monthly premium tier on its website via Stripe Checkout (direct, not an MoR), alongside Discord Premium Apps for in-client buyers. About 2,000 card transactions a month.

**Attack.** On 2026-10-14 at 02:10 UTC, the session-creation endpoint receives 7,800 requests in three hours from rotating IPs. Decline rate goes from 8% to 78%; 140 charges succeed with stolen cards before the founder wakes up (the October row in the monitor output).

**Response.**
1. 07:30 — kill switch on web checkout ("Checkout is paused for maintenance; buy in Discord instead"), Radar rules from section 5 added in block mode.
2. 08:00 — Turnstile added to the checkout button and verified server-side (code above); `express-rate-limit` at 5 per 10 minutes per IP; checkout re-enabled at 09:15.
3. 09:30 — all 140 successful fraudulent charges refunded with reason `fraudulent`, premium removed from the affected guilds; 21 had already produced EFWs.
4. Day 2 — alert added: decline rate in the last hour > 25% → message to the ops Discord channel.

**Cost.** 9 disputes arrived anyway (cards whose owners reported before the refunds landed): 9 × ($4.99 + $15) ≈ $180 plus EFWs counting toward the month's ratio (1.46%, internal warning). November returns to 0.61%.

**Regional note.** UK and EEA cardholders' charges went through SCA, so most of the fraud came from US-issued cards where 3DS wasn't requested. A Radar rule now requests 3DS for elevated-risk US payments. The founder (EU-based) also checked that refunded customers' data (IPs, emails) is kept only for the fraud-prevention period stated in the privacy policy (GDPR legitimate interest).

## Worked example 2: a desktop tool's key store and grey-market resellers

**Context.** A Windows audio utility sells licence keys at $24 / £19 / €22 through Stripe directly (the developer moved off an MoR to cut fees on B2B volume deals). Keys start appearing on grey-market key sites at $9.

**Investigation.** Orders behind the resold keys share patterns: 5–10 keys per order, gmail addresses with numeric suffixes, IP country different from card country, activations within hours in a third country. Twelve such orders in a month, eight of which ended in disputes ("fraudulent") 3–6 weeks later.

**Changes.**
- Quantity above 2 per order requires a business checkout with invoice ([[Selling to Businesses]]).
- Radar: `Review if :ip_country: != :card_country: and :amount_in_usd: > 20`; reviewed orders get keys after manual approval (usually within 12 hours; the delivery email says so).
- EFW webhook refunds and revokes the key; the licence server rejects revoked keys on the next online check, with a 7-day offline grace for honest users ([[Licensing and Anti-Piracy]]).
- Statement descriptor changed from the company name to `AUDIOTOOL* LICENCE`.

**Result over three months.** Disputes from 8/month to 1/month; grey-market listings disappear as keys stop working; review queue averages 3 orders a week. False positives: 2 legitimate buyers delayed, both approved the same day.

**Consideration.** At this volume, the MoR fee (about 5% + 50¢ on $24 ≈ $1.70) versus direct Stripe plus Radar plus dispute costs plus VAT/sales-tax work is close; the developer stays direct because of B2B invoices, but the comparison is worth re-running yearly ([[Payment Providers Compared - Fees Table]]).

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Creating Checkout sessions from client-side code or with client-supplied prices | Attackers change amounts and hit the endpoint directly | Server creates sessions with server-side price IDs |
| No bot protection on the checkout API | Card testing target | Turnstile/hCaptcha + rate limits |
| Waiting for disputes instead of acting on early fraud warnings | Extra fees and higher ratios | Refund and revoke on EFW for low-value orders |
| Not revoking licences on refunds/disputes | Fraudsters keep the product | One webhook path for refund, dispute, EFW |
| Fighting every dispute | Counter fees and time on weak cases | Counter only with strong evidence |
| Confusing MoR and processor responsibilities | Wrong expectations about who pays | Read the provider's dispute terms |
| Logging full card details or storing CVC | PCI DSS violation | Never touch raw card data; use hosted checkout |
| Blocking whole countries by default | Loses real customers; can breach EU geo-blocking rules for some sales | Target patterns, not countries |
| Assuming US buyers get SCA | No mandate in the US | Request 3DS on risky US payments |
| Treating the 1.5% network line as safe | Processors act much earlier | Internal warning around 0.5–0.65% |

## FAQ

**Is Radar free?**
Basic Radar is included with Stripe's standard pricing on card payments; custom rules need Radar for Fraud Teams, listed at **$0.02 / €0.02 per screened transaction** on standard pricing ($0.07 on custom pricing). Stripe announced new Radar tiers (Lite, Standard, Plus, Pro) with new pricing from **2027-01-22**; check your Dashboard.

**Should I block prepaid cards?**
Not by default; many real buyers (teens, people without credit cards) use them. Add a review rule for prepaid cards only if your fraud data shows a pattern.

**Can I charge a fee to people who dispute?**
No. Card scheme rules and consumer law don't allow penalising cardholders for disputes.

**Will 3DS hurt conversion?**
A little in some markets; 3DS2 frictionless flows reduce it. In the UK/EEA it's mostly required anyway; in the US, use it only on elevated risk.

**Do I need to report fraud to the police?**
For card fraud against you, the card issuer and processor handle it; large organised attacks can be reported (UK: Action Fraud / Report Fraud; US: FBI IC3; EU: national police cybercrime units). Keep your logs.

**Does an MoR ever close accounts for fraud?**
Yes. MoRs close accounts whose products attract abuse or whose descriptions don't match. The prevention steps still matter.

**What about crypto or alternative payment methods to avoid chargebacks?**
They add their own risks and regulatory issues and lose most buyers. Fix fraud at checkout instead.

## Pitfalls

- **Ignoring the decline-rate spike** at night. Fix: an alert on decline rate.
- **Card-update endpoints left open** (SetupIntents for anonymous users). Fix: require login + challenge.
- **Keys delivered instantly for bulk orders.** Fix: quantity limits and review.
- **Unclear descriptor.** Fix: product name in the descriptor.
- **Affiliate commission paid immediately.** Fix: pay after the dispute window.
- **No retention policy for fraud logs.** Fix: document purpose and retention.

## Unverified / changes fast

- Visa VAMP thresholds: merchant Excessive ≥ 1.5% with ≥ 1,500 counts from 2026-04-01 (Visa fact sheet and Checkout.com support pages via search summary, 2026-12-01). Earlier plans mentioned 0.9% for 2026; some acquirers still use 0.9% contractually. Enumeration ratio threshold ≥ 20% reported by Solidgate, **not confirmed on Visa's own page**.
- Mastercard ECM thresholds: **not re-checked**.
- Stripe US dispute and counter fees ($15 + $15 refundable on win, from 2025-06-17) confirmed on Stripe support; UK/EU amounts from the vault's 2026-11-28 pass; Smart Disputes pricing **unverified**.
- Stripe Radar for Fraud Teams $0.02 per screened transaction (standard) and tier changes on 2027-01-22: from Stripe pages via search summary; check your account.
- Visa Compelling Evidence 3.0 details and Radar rule attribute names: from general knowledge; check current docs.
- SCA exemption thresholds (about €30 / £30 low-value limit with cumulative counters): general knowledge.

## Real-world references

- Stripe docs: Radar rules, early fraud warnings, disputes and evidence, card testing prevention guide.
- Visa: VAMP fact sheet (2025, updated 2026); Visa Compelling Evidence 3.0 (2023).
- UK FCA SCA rules; EU PSD2 RTS on SCA (Delegated Regulation (EU) 2018/389).
- PCI DSS v4.0 (hosted checkout keeps you in the simplest self-assessment, SAQ A).
- Breach and payment failures to learn from: [[Postmortems - Security Breaches in Password Managers and Auth]].

## Sources

- corporate.visa.com VAMP fact sheet 2025; support.checkout.com VAMP articles; Merchant Risk Council 2026 blog; Solidgate docs — VAMP thresholds and dates, checked 2026-12-01 via search summaries.
- support.stripe.com "June 2025 pricing updates for disputes" — US $15 counter fee, returned on win, waived with Smart Disputes; checked 2026-12-01.
- stripe.com/radar/pricing and support.stripe.com "Updates to Radar pricing (January 2027)" — Fraud Teams rates and new tiers; checked 2026-12-01 via search summary.
- Monitor script: run locally 2026-12-01 (Python 3.15.0) on the sample data shown.

## Related

- [[Customer Support and Refunds Playbook]] · [[Payment Providers Compared - Fees Table]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Webhooks Receiving and Sending Reliably]]
- [[Licensing and Anti-Piracy]] · [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] · [[Affiliate and Creator Partnerships]] · [[Selling to Businesses]]
- [[Checkout Conversion and Abandoned-Cart Recovery]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[VAT and Sales Tax for Software Sellers]]
- [[Selling Apps MOC]]
