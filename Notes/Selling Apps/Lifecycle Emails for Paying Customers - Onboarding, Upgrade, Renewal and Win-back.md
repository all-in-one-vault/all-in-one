---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, email, lifecycle, onboarding, renewal, win-back, retention]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "The emails a small software business sends after the first sale (receipt and delivery, onboarding to activation, milestones, upgrade and add-on offers, renewal reminders, failed-payment notices, cancellation and win-back, review requests, product updates), classified as transactional, service or marketing with what each needs under UK PECR, US CAN-SPAM and state auto-renewal laws (California 15–45-day notice), and EU ePrivacy/consumer rules; timing tables per product type, deliverability set-up, an event-driven sender in TypeScript, a tested template linter for CI, and worked examples for a mobile habit tracker with web billing and a one-time-purchase desktop tool."
use-when: ["setting up emails after a customer pays", "deciding which emails need marketing consent", "writing renewal reminders that meet US state and UK/EU rules", "building an onboarding sequence to raise activation", "planning a win-back email for cancelled subscribers", "upselling a paid v2 or add-on to one-time buyers"]
stack: [typescript, nodejs, postgres, python, email]
level: intermediate
verified: 2026-12-01
---

# Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back

> Not legal advice. Email and subscription rules differ by country and US state; check your own.

> [!summary] TL;DR
> - **Sort every email into one of three buckets before writing it:** **transactional** (receipt, licence key, password reset, payment failed), **service** (onboarding help, renewal reminder, cancellation confirmation, security or legal notices), **marketing** (upgrade offers, discounts, win-back, newsletters). Transactional and service emails don't need marketing consent anywhere; marketing does in the UK/EU (consent or the **soft opt-in** for existing customers).
> - **Keep service emails clean:** a promo block inside a renewal reminder can turn it into marketing. Put offers in separate marketing emails.
> - **Existing customers are the easy case for marketing in the UK/EU:** the soft opt-in lets you email your own similar products to people who bought from you, if you offered a simple opt-out when you collected the address and in every email. US CAN-SPAM requires an opt-out, sender identity and a **postal address** in every commercial email; violations up to **$53,088 per email** (2025 level, kept for 2026).
> - **Renewal reminders are partly law now:** California requires a notice **15–45 days before** renewal for terms of one year or longer and, since **2025-07-01**, annual reminders and click-to-cancel (AB 2863); several other states have similar laws; the UK's DMCC subscription regime (expected 2027) adds reminder notices; EU countries add their own (e.g. Germany's online cancellation button). Send a reminder before every annual renewal everywhere; it also cuts disputes.
> - **Onboarding emails drive activation:** 3–5 emails over 14 days, each tied to one action, stopped as soon as the user does it. Measure activation, not opens.
> - **Win-back:** one or two emails after cancellation (about 14 and 60 days), with what changed and an easy way back; no guilt, no fake urgency.

## Use this note when

- A product has paying customers and only sends receipts.
- You want an onboarding sequence that raises activation.
- You are adding renewal reminders or cancellation emails for subscriptions.
- You want to upsell (v2 upgrade, add-on, team plan) and need to know what's allowed.

Read instead:
- Sending infrastructure, templates, bounces and provider choice → [[Transactional Email for Apps]].
- Pre-launch waitlist and launch emails → [[Building an Audience Before Launch]].
- Emails to people who abandoned checkout → [[Checkout Conversion and Abandoned-Cart Recovery]].
- Failed-payment (dunning) sequence details → [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]].
- Psychology of churn and win-back → [[Churn, Lapsed Users and Win-back Psychology]].
- In-app and push messages (not email) → [[Retention Onboarding and Push]] and [[Notification System Backend - Inbox, Preferences and Fan-out]].

## 1. The lifecycle map

| Stage | Email | Bucket | Trigger | Goal |
|---|---|---|---|---|
| Purchase | Receipt / invoice | Transactional | Payment webhook | Proof of purchase (often sent by the MoR) |
| Purchase | Delivery (licence key, download, access link) | Transactional | Payment webhook | Get the product into their hands |
| Purchase | Welcome | Service | Account created / first purchase | One next step |
| Onboarding | Setup help (2–4 emails) | Service | Missing activation event after N days | Activation |
| Use | Milestone ("100 habits logged") | Service (if no offer) | Usage event | Reinforce value |
| Use | Tips / feature education | Service or marketing (judgement; marketing if it pushes paid features) | Time or behaviour | Deeper use |
| Growth | Upgrade, add-on, team plan, paid v2 | **Marketing** | Usage signal (limit reached) or launch | Expansion revenue |
| Renewal | Renewal reminder | Service (legally required in some places) | 7–45 days before renewal | No surprises, fewer disputes |
| Renewal | Payment failed / card expiring | Transactional | Billing webhook | Recover payment |
| Renewal | Price change notice | Service (legally required) | Before the change | Consent/notice ([[Post-Launch Updates and Pricing Changes]]) |
| Exit | Cancellation confirmation | Service | Cancellation | Clarity: what they keep, until when |
| Exit | Exit survey | Service (if no offer) | 1–3 days after cancellation | Learn why ([[Customer Research After Launch - Research Ops for One Person]]) |
| Exit | Win-back | **Marketing** | 14–60 days after cancellation | Return |
| Any | Product updates / changelog digest | Marketing if promotional; service if about changes to what they use | Release | Awareness |
| Any | Review / rating request | Usually marketing in the UK/EU (it promotes the business); keep it neutral | After activation | Social proof ([[User Feedback Loops and Building in Public]]) |
| Any | Security / legal notices (breach, terms change, privacy policy) | Service | Event | Legal duty |

## 2. The rules by bucket (UK / US / EU)

| Rule | UK | US | EU |
|---|---|---|---|
| **Transactional / service email** | Not "direct marketing" under PECR if it contains no promotional content; UK GDPR lawful basis is usually contract | CAN-SPAM's "transactional or relationship" messages: exempt from most rules but must not have false headers | Not marketing under ePrivacy if purely service; GDPR contract basis |
| **Marketing to existing customers** | **Soft opt-in** (PECR reg. 22(3)): contact details obtained during a sale, marketing your own similar products, opt-out offered at collection and in every message. Extended to charities by the Data (Use and Access) Act 2025 | Allowed without consent; must have accurate headers, non-deceptive subject, ad identification, **valid postal address**, opt-out honoured within **10 business days** | Art. 13(2) ePrivacy soft opt-in: same idea; national readings vary (e.g. Germany UWG §7(3) adds conditions) |
| **Marketing to non-customers** | Consent (for individuals) | Opt-out model (CAN-SPAM) | Consent |
| **"Mixed" email (service + promo block)** | ICO treats promotional content as marketing; the whole email then needs a marketing basis | Classified by "primary purpose" (FTC rule); a mostly transactional email with a small promo can stay transactional, but don't rely on it | Generally marketing if it promotes |
| **Penalties** | Up to £17.5m or 4% of global turnover for PECR breaches (after DUAA, reported in force early 2026) | Up to $53,088 per email (2025 inflation level, unchanged in 2026) plus state laws | National ePrivacy penalties; GDPR fines for unlawful processing |
| **Children** | Age Appropriate Design Code: no nudging marketing for under-18s by default | COPPA for under-13 personal data | GDPR Art. 8 consent age 13–16 by country |

**Rule of thumb that works everywhere:** keep receipts, delivery, onboarding help, reminders and security notices free of offers; send offers in separate marketing emails that have an unsubscribe link, your company name and postal address, and go only to people with consent or a valid soft opt-in.

## 3. Subscription reminder and cancellation rules

| Requirement | UK | US | EU |
|---|---|---|---|
| **Before renewal** | DMCC Act 2024 subscription-contract regime (start expected 2027; secondary legislation pending): reminder notices before renewals and before trials/discounts end; easy exit (**unverified** detail) | **California ARL** (Bus. & Prof. Code §17600+): for initial terms of **one year or longer**, notice **15–45 days before** renewal; AB 2863 (contracts from **2025-07-01**): express consent, **annual reminder** of the terms (product, charge frequency and amount, how to cancel), notice of material price changes, and "click to cancel". Other states (e.g. New York, Colorado, Virginia, Minnesota from 2025) have their own; FTC click-to-cancel rule **vacated 2025-07-08** | National: e.g. Germany (Fair Consumer Contracts Act): after the initial term, auto-renewed contracts can be cancelled with one month's notice; online cancellation button since 2022-07-01. EU withdrawal function for distance contracts from **2026-06-19** |
| **Free trial ending** | DMCC regime: reminder before a free/discounted trial converts (expected) | California: free-to-pay conversion rules (disclosure, consent; reminder for longer trials) | National rules; clear pre-contract info |
| **Cancellation confirmation** | Good practice now; expected under DMCC | California: acknowledgement with cancellation terms; online cancellation for online sign-ups | Confirmation on a durable medium (withdrawal function) |
| **Price increase notice** | Contract terms + fairness; DMCC expectations | AB 2863: clear and conspicuous notice of material changes | National rules; often right to cancel |

Practical defaults for any seller:
- **Annual plans:** reminder email **30 days** before renewal (inside California's 15–45-day window), with price, date, what's included and a one-click "manage or cancel" link.
- **Monthly plans:** annual reminder of the terms (California) plus a reminder before any price change.
- **Trials over 7 days:** reminder 3 days before conversion.
- **Cancellation:** confirmation email stating access end date and how to export data.

If you sell through an MoR (Paddle, Polar, Stripe Managed Payments), check which of these emails they send as the seller of record; don't duplicate, but make sure each one exists ([[Payment Providers Compared - Fees Table]]).

## 4. Sequences and timing by product type

### Onboarding (activation-focused)

| Product | Activation event | Email 1 | Email 2 | Email 3 | Stop when |
|---|---|---|---|---|---|
| SaaS / web app | First real project created and shared | Day 0: welcome + one action | Day 2: "Here's a 2-minute setup" (if not activated) | Day 5: common blocker + reply-to-a-human | Activated |
| Desktop tool | Licence activated + core feature used once | Day 0: key + install link | Day 2: "Haven't activated?" troubleshooting | Day 7: power-feature tip | Activated |
| Mobile app (with account) | Core loop done 3 times | Day 0: welcome | Day 3: tip for streaks | Day 7: progress summary | Activated (and push opt-in present) |
| Discord bot premium | Premium feature configured in a server | Day 0: "Premium is active in <server>" + setup command | Day 2: configuration guide | Day 7: advanced feature | Configured |
| Browser extension (paid) | Feature used on 3 sites | Day 0: pin the extension | Day 3: shortcut tip | Day 10: settings tour | Used |

Each onboarding email: one goal, one link, plain text-like design, from a person's name, reply-to monitored.

### Growth (marketing; needs basis)

| Trigger | Message | Product example |
|---|---|---|
| Hit a free/plan limit | "You've used 3 of 3 projects. Pro removes the limit." | SaaS, notes app |
| Team signals (shared with colleagues) | Team plan offer | SaaS |
| Paid v2 launch | Upgrade price for v1 owners | Desktop one-time tool ([[Post-Launch Updates and Pricing Changes]]) |
| Annual saving | Switch monthly → annual | Subscriptions |
| Add-on relevant to usage | Add-on offer | AI credits, extra seats |

### Exit and win-back

| Email | Timing | Content |
|---|---|---|
| Cancellation confirmation | Immediately | What happens, access end date, data export, how to resubscribe |
| Exit survey | Day 1–3 | One question with 5 options + free text; no offer |
| Win-back 1 (marketing) | Day 14–30 | What changed since they left (relevant to their reason if known) |
| Win-back 2 (marketing) | Day 60–90 | Last note; optional returning-customer offer |
| Stop | After 2 | Suppress from win-back; keep only if they re-engage |

## 5. Deliverability set-up (short)

| Item | Why |
|---|---|
| SPF, DKIM and DMARC on the sending domain | Required by Gmail/Yahoo bulk-sender rules (2024) and Microsoft consumer mail (2025) |
| Separate subdomains or streams for transactional and marketing (`mail.` vs `news.`) | A marketing complaint spike won't hurt receipts |
| One-click unsubscribe (RFC 8058 `List-Unsubscribe-Post`) in marketing mail | Bulk-sender requirement; fewer spam reports |
| Spam complaint rate < 0.1% (hard limit 0.3%) | Above it, inbox placement drops |
| Suppression list shared across tools | Unsubscribed people never get marketing from any system |
| Preference centre (product updates, offers, tips) | People pick categories instead of unsubscribing from everything |
| Plain, small HTML; text version | Fewer filters; accessible |

Provider set-up and code: [[Transactional Email for Apps]].

## 6. Event-driven sender: code

Not run — check before use. A minimal pattern: product events go into a table; a job decides which lifecycle emails are due, checks the bucket's rules (consent/soft opt-in for marketing, suppression, stop conditions), and sends through your email provider. Postgres + Node.js; the `sendEmail` function wraps your provider (Resend, Postmark, SES and so on).

```sql
-- schema.sql
create table email_consent (
  user_id      uuid primary key,
  basis        text not null check (basis in ('consent','soft_opt_in','none')),
  source       text not null,            -- 'checkout_checkbox', 'purchase', 'settings'
  recorded_at  timestamptz not null default now(),
  opted_out_at timestamptz
);

create table lifecycle_sent (
  user_id   uuid not null,
  template  text not null,
  sent_at   timestamptz not null default now(),
  primary key (user_id, template)
);

create table product_events (
  user_id   uuid not null,
  name      text not null,               -- 'purchased', 'activated', 'limit_reached', 'cancelled'
  at        timestamptz not null default now()
);
```

```ts
// jobs/lifecycle.ts
import { db } from "../db";
import { sendEmail } from "../email";

type Bucket = "transactional" | "service" | "marketing";
interface Rule {
  template: string;
  bucket: Bucket;
  // SQL that returns user_ids due for this email now
  dueQuery: string;
}

const RULES: Rule[] = [
  {
    template: "onboarding_day2",
    bucket: "service",
    dueQuery: `
      select e.user_id from product_events e
      where e.name = 'purchased' and e.at < now() - interval '2 days' and e.at > now() - interval '14 days'
        and not exists (select 1 from product_events a where a.user_id = e.user_id and a.name = 'activated')`,
  },
  {
    template: "renewal_reminder_30d",
    bucket: "service",
    dueQuery: `
      select s.user_id from subscriptions s
      where s.interval = 'year' and s.status = 'active' and s.cancel_at_period_end = false
        and s.current_period_end::date = (now() + interval '30 days')::date`,
  },
  {
    template: "winback_30d",
    bucket: "marketing",
    dueQuery: `
      select e.user_id from product_events e
      where e.name = 'cancelled' and e.at::date = (now() - interval '30 days')::date
        and not exists (select 1 from subscriptions s where s.user_id = e.user_id and s.status = 'active')`,
  },
];

async function allowed(userId: string, bucket: Bucket): Promise<boolean> {
  if (bucket !== "marketing") return true;   // service/transactional: contract basis
  const { rows } = await db.query(
    `select basis, opted_out_at from email_consent where user_id = $1`, [userId]);
  const c = rows[0];
  return !!c && c.opted_out_at === null && (c.basis === "consent" || c.basis === "soft_opt_in");
}

export async function runLifecycle() {
  for (const rule of RULES) {
    const { rows } = await db.query(rule.dueQuery);
    for (const { user_id } of rows) {
      if (!(await allowed(user_id, rule.bucket))) continue;
      // idempotent: unique (user_id, template) stops duplicates if the job runs twice
      const ins = await db.query(
        `insert into lifecycle_sent (user_id, template) values ($1, $2) on conflict do nothing returning user_id`,
        [user_id, rule.template]);
      if (ins.rowCount === 0) continue;
      await sendEmail({ userId: user_id, template: rule.template, stream: rule.bucket === "marketing" ? "marketing" : "transactional" });
    }
  }
}
```

Run `runLifecycle()` every 15–60 minutes from a scheduler ([[Background Jobs and Queues]]). For repeating emails (annual reminders every year), include the period in the template key (`renewal_reminder_30d:2027`).

## 7. Template linter for CI

Run on 2026-12-01 with Python 3.15.0 on four sample templates; output shown. It enforces the bucket rules from section 2 in a simplified way: marketing templates must include an unsubscribe link and postal address and declare a basis; service and transactional templates must not contain offers; all need a sender name and a sane subject.

```python
#!/usr/bin/env python3
"""Lint lifecycle email templates for basic UK/US/EU compliance and hygiene.

Usage: python email_lint.py templates/

Each template is a Markdown/HTML file starting with a front block:
---
id: winback_30d
category: marketing        # transactional | service | marketing
audience: customers        # customers | prospects
---
Rules checked (simplified; not legal advice):
- marketing: needs {{unsubscribe_url}} and {{postal_address}} (CAN-SPAM) and must be sent only with
  consent or soft opt-in (we check the template declares `basis:`), subject must not start with RE:/FW:
- transactional/service: must NOT contain discount codes or upsell blocks (keeps them out of marketing rules)
- all: {{sender_name}} present; subject under 70 chars; no ALL CAPS subject
"""
import pathlib
import re
import sys

FRONT = re.compile(r"^---\n(.*?)\n---\n(.*)$", re.S)
PROMO = re.compile(r"(\b\d{1,2}% off\b|\bcoupon\b|\bpromo code\b|\bdiscount\b|\bupgrade now\b)", re.I)


def parse(path):
    m = FRONT.match(path.read_text(encoding="utf-8"))
    if not m:
        return None, None
    meta = dict(line.split(":", 1) for line in m.group(1).splitlines() if ":" in line)
    meta = {k.strip(): v.split("#")[0].strip() for k, v in meta.items()}
    return meta, m.group(2)


def lint(path):
    meta, body = parse(path)
    if meta is None:
        return [f"{path.name}: missing front block"]
    issues = []
    cat = meta.get("category")
    subj = meta.get("subject", "")
    if cat not in {"transactional", "service", "marketing"}:
        issues.append("category must be transactional, service or marketing")
    if "{{sender_name}}" not in body:
        issues.append("no {{sender_name}}")
    if len(subj) > 70:
        issues.append(f"subject {len(subj)} chars (>70)")
    if subj and subj.upper() == subj and any(c.isalpha() for c in subj):
        issues.append("subject is ALL CAPS")
    if cat == "marketing":
        for token in ("{{unsubscribe_url}}", "{{postal_address}}"):
            if token not in body:
                issues.append(f"marketing email missing {token}")
        if meta.get("basis") not in {"consent", "soft_opt_in"}:
            issues.append("marketing email needs basis: consent or soft_opt_in")
        if re.match(r"^(re|fw|fwd):", subj, re.I):
            issues.append("deceptive RE:/FW: subject")
    else:
        if PROMO.search(body):
            issues.append(f"{cat} email contains promotional content -> treat as marketing or remove it")
    return [f"{path.name}: {i}" for i in issues]


def main(folder):
    all_issues = []
    files = sorted(pathlib.Path(folder).glob("*.md"))
    for p in files:
        all_issues += lint(p)
    for i in all_issues:
        print(i)
    print(f"\n{len(files)} templates, {len(all_issues)} issues")
    sys.exit(1 if all_issues else 0)


if __name__ == "__main__":
    main(sys.argv[1])
```

Sample templates: a receipt (transactional, clean), an onboarding tip (service, clean), a renewal reminder (service) that ends with "Upgrade now to Team and get 20% off!", and a win-back (marketing, soft opt-in) with subject "RE: we miss you" and no postal address. Output (2026-12-01):

```text
renewal_reminder.md: service email contains promotional content -> treat as marketing or remove it
winback.md: marketing email missing {{postal_address}}
winback.md: deceptive RE:/FW: subject

4 templates, 3 issues
exit=1
```

The promo regex is deliberately simple; extend it with your own offer words. The linter checks templates, not sending logic: the consent check at send time (section 6) is what actually protects you.

## 8. Templates

### Delivery (transactional)

```markdown
Subject: Your <Product> licence key

Thanks for buying <Product> <Plan>.

Licence key: <KEY>
Download: <link>  ·  Activate: open <Product> → Settings → Licence → paste the key.
It works on up to 3 PCs. Lost it? It's always in your account: <link>.

Receipt: <link> (sent by <MoR name>, our reseller, who handles payment and tax).
Problems? Reply to this email.
<sender name>, <Product>
```

### Renewal reminder (service, 30 days before)

```markdown
Subject: Your <Product> yearly plan renews on <date>

Your <Plan> renews on <date> for <price incl. tax where applicable>, charged to <card brand> ending <last4>.

What you get for the next year: <2–3 bullets of what they actually used>.
Change or cancel any time before <date>: <manage link> (one click, no call needed).

<sender name>, <Product>
```

### Win-back (marketing)

```markdown
Subject: What's changed in <Product> since you left

Hi <first name or "there">,

You cancelled <Product> in <month>. <If reason known: "You told us sync was unreliable on Android.">
Since then: <1–3 concrete changes, ideally addressing their reason>.

If you'd like to try again, your data is still here until <date>: <link>.
No reply needed if not; this is the only follow-up besides one more in <month>.

<sender name>, <Product>
<Company name>, <postal address>  ·  <unsubscribe link>  ·  <preferences link>
```

## What great looks like

- [ ] Every email template is labelled transactional, service or marketing, and service/transactional templates contain no offers.
- [ ] Marketing sends check consent or soft opt-in at send time and respect a shared suppression list.
- [ ] Every marketing email has sender identity, a postal address and one-click unsubscribe.
- [ ] Annual subscribers get a renewal reminder 15–45 days before renewal (30 days is a safe default); trials over 7 days get a pre-conversion reminder.
- [ ] Cancellation sends a confirmation with access end date and data export.
- [ ] Onboarding emails stop when the activation event happens; activation is measured.
- [ ] Win-back is limited to two emails and stops on return or unsubscribe.
- [ ] SPF, DKIM, DMARC are set; transactional and marketing streams are separated; complaint rate tracked.
- [ ] The MoR's own emails are known and not duplicated.
- [ ] Templates pass the linter in CI.

## Worked example 1: a habit-tracker mobile app with web billing

**Context.** An Expo habit tracker with accounts. Subscriptions are sold in-app (App Store and Google Play billing) and, for US iOS users, through a web checkout link where allowed ([[Mobile Companion App Selling Tied to a Desktop Licence]]). 25,000 accounts; 1,800 paying, 60% yearly.

**Who sends what.**
- Store purchases: Apple and Google send receipts and their own renewal notices; the app's own emails must not contradict them (and can't manage store subscriptions; link to the store's subscription settings).
- Web purchases (via an MoR): the MoR sends receipts; the app sends delivery (Pro unlocked), onboarding and its own renewal reminder unless the MoR does.

**Sequences.**
- Onboarding (service): day 0 welcome with "add your first 3 habits"; day 2 if fewer than 3 habits; day 6 "streak tips". Stops at activation (3 habits logged on 3 days). Activation rose from 31% to 38% over two months (illustrative), measured against the month before.
- Renewal (service): yearly web subscribers get a reminder 30 days before renewal with a one-click cancel link; store subscribers get an email pointing to the store's manage-subscription page 30 days before (the store also notifies them).
- Growth (marketing): free users who hit the 3-habit free limit get one email about Pro, only if they have marketing consent (an unticked checkbox at sign-up; UK/EU) or are US users (CAN-SPAM opt-out model, but the same checkbox is used everywhere for simplicity).
- Win-back (marketing): cancelled web subscribers with a valid basis get two emails (day 21, day 75).

**Legal check.** UK/EU: soft opt-in applies to paying customers for similar products (Pro features, a new journal add-on), not to free users, who need consent. California: yearly web subscribers get the 15–45-day notice; the reminder includes product, amount, frequency and how to cancel. Children: the app is 13+; marketing emails go only to accounts with an adult date of birth for UK users (Age Appropriate Design Code).

## Worked example 2: a one-time-purchase desktop tool launches a paid v2

**Context.** A Windows file-renaming tool sold at £15 / $19 / €17 one-time with one year of updates, 9,000 buyers over four years, sold through an MoR. Version 2 adds a scripting engine; v1 owners get 40% off for 60 days.

**List hygiene first.**
- Buyers from the last 4 years: the MoR collected emails at purchase with a "Send me product news" checkbox for UK/EU buyers since 2023 (consent); before 2023, only a purchase email with an opt-out link in the receipt (soft opt-in basis for similar products, valid if the opt-out was offered at collection; checked against old receipt templates).
- US buyers: CAN-SPAM allows the email with opt-out and postal address.
- Anyone who opted out or bounced: suppressed.

**Emails.**
1. Launch email (marketing) to eligible v1 owners: what v2 adds, upgrade price, deadline (a real one, not a fake countdown, [[Dark Patterns and Ethical Monetization]]), licence-key upgrade instructions.
2. Reminder (marketing) 7 days before the offer ends, only to those who haven't upgraded.
3. In-app notice in v1 (not email) for buyers without a marketing basis.

**Result (illustrative).** 22% of emailed owners upgraded within 60 days vs 6% of owners reached only in-app; unsubscribe rate 0.8% on the launch email, complaint rate 0.04%. The v2 release and upgrade pricing are recorded in [[Post-Launch Updates and Pricing Changes]].

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Putting upsells in receipts or renewal reminders | Turns service mail into marketing (UK/EU) | Separate marketing email with a valid basis |
| Emailing all signups about Pro without consent in the UK/EU | Free users aren't covered by soft opt-in (no sale) | Consent checkbox for non-buyers |
| No postal address in US marketing emails | CAN-SPAM requirement | Company address in the footer |
| Endless win-back sequences | Spam complaints, deliverability damage | Two emails, then stop |
| Onboarding emails that keep coming after the user activated | Annoying, looks automated | Stop conditions on events |
| Renewal reminders without a cancel link | Breaks California rules and causes disputes | One-click manage/cancel link |
| Duplicating the MoR's or store's emails | Confusion, mismatched numbers | Map who sends what |
| Fake urgency ("only 2 hours left!" when it isn't) | Misleading under UK DMCC, EU UCPD, US FTC Act | Real deadlines only |
| Measuring opens as success | Apple Mail Privacy Protection inflates opens | Measure activation, upgrades, returns |
| Using a no-reply address | Customers can't answer; worse deliverability signals | Reply-to a monitored inbox |

## FAQ

**Is an onboarding email marketing?**
Not if it only helps the customer use what they bought. If it pushes paid upgrades, treat it as marketing.

**Are product-update newsletters marketing?**
Usually yes when they promote features or offers. A notice about a change that affects the customer's existing use (feature removal, terms change) is service ([[Sunsetting a Single Feature - Deprecation Without Losing Users]]).

**Can I ask for a review by email?**
Review requests are generally treated as marketing in the UK/EU. Also: never offer incentives for positive reviews, and on app stores use the platform's in-app review prompts ([[App Store Optimisation]]).

**How many emails is too many?**
For onboarding, 3–5 in two weeks. For marketing to customers, about one or two a month at most for a small product. Watch unsubscribes and complaints.

**Do I need double opt-in?**
Not legally required in the UK, US or most of the EU; it is strongly recommended in Germany and improves list quality everywhere ([[Building an Audience Before Launch]] has the code).

**Who sends renewal reminders when I use Paddle or Polar?**
Check your MoR's settings and docs; some send renewal and trial reminders as the seller of record. Make sure one exists; don't send two.

**What about Discord bots: can I email server owners?**
Only if they gave you an email (e.g. at checkout on your site) and the basis rules above are met. Discord user IDs are not an email list; use the bot's support server for announcements ([[Discord Bot Monetisation and Growth]]).

## Pitfalls

- **One stream for everything.** Fix: separate transactional and marketing streams.
- **Consent not recorded.** Fix: store basis, source, timestamp, wording.
- **Old lists emailed after years of silence.** Fix: re-permission or skip; old soft opt-ins are weak.
- **Templates drift into promotions.** Fix: the linter in CI.
- **Timezones** sending reminders at 3 a.m. Fix: send in the user's local daytime.
- **No plain-text version.** Fix: send multipart.

## Unverified / changes fast

- UK DMCC subscription regime: start date (January vs spring 2027) and exact reminder timings still not confirmed as of 2026-12-01.
- UK DUAA PECR changes (fines; charity soft opt-in) reported in force from early February 2026 by law firms; exact commencement not confirmed on legislation.gov.uk.
- California AB 2863 details: from law-firm summaries (Kilpatrick Townsend, Barnes & Thornburg, Cooley), not the statute text.
- Other US state auto-renewal laws (New York, Colorado, Virginia, Minnesota) and their dates: from general knowledge, **not re-checked**.
- Gmail/Yahoo (2024) and Microsoft (2025) bulk-sender requirements: from announcements known before this session.
- CAN-SPAM $53,088: 2025 figure kept for 2026 per FTC notice summary.

## Real-world references

- ICO: "Electronic mail marketing" and soft opt-in guidance; PECR regulation 22.
- FTC: "CAN-SPAM Act: A Compliance Guide for Business"; 16 CFR 316 (primary-purpose rule).
- California Business and Professions Code §17600–17606 (Automatic Renewal Law) as amended by AB 2863 (2024).
- Directive 2002/58/EC Art. 13 (ePrivacy); German UWG §7.
- Google and Yahoo sender guidelines (2024); RFC 8058 (one-click unsubscribe).

## Sources

- Law-firm summaries of California AB 2863 (Kilpatrick Townsend 2024-10, Barnes & Thornburg 2025, Cooley 2025-06-04, Davis Wright Tremaine 2024-10) — effective 2025-07-01, 15–45-day notice for terms ≥ 1 year, annual reminder contents; checked 2026-12-01 via search summary.
- Federal Register 2026 FTC notice and secondary CAN-SPAM sources — $53,088 per email; checked 2026-12-01.
- Law-firm summaries of the UK Data (Use and Access) Act 2025 PECR changes — checked 2026-12-01.
- Linter: run locally 2026-12-01 (Python 3.15.0) on sample templates.

## Related

- [[Transactional Email for Apps]] · [[Building an Audience Before Launch]] · [[Checkout Conversion and Abandoned-Cart Recovery]]
- [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] · [[Subscriptions vs One-Time vs Lifetime Deals]] · [[Post-Launch Updates and Pricing Changes]]
- [[Churn, Lapsed Users and Win-back Psychology]] · [[Retention Onboarding and Push]] · [[Customer Support and Refunds Playbook]]
- [[Legal and Ops for Indie Software]] · [[GDPR and Data Protection for Small Apps]] · [[Selling Apps MOC]]
