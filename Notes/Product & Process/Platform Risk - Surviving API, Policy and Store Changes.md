---
created: 2026-12-01
updated: 2026-12-01
tags: [product, process, platform-risk, policy, api-changes, contingency]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "A standing process for products that live on someone else's platform (app stores, Discord, Roblox, Chrome Web Store, Steam, payment providers, AI model APIs, hosting): a dependency map with a tested risk-scoring and deadline-calendar script, where to watch for changes per platform, a response playbook by change type (deadline, fee, policy ban, suspension, price rise), account-suspension preparedness, the platform-to-business rules that protect sellers in the UK / US / EU (P2B Regulation notice periods, DMA, UK SMS designations of Apple and Google, US court rulings), historical cases, and worked examples for an AI-powered SaaS and a Roblox game."
use-when: ["a product depends on a store, API, platform or AI model you don't control", "a platform just announced a change, fee or deadline", "your app or account was rejected, restricted or suspended", "planning which dependencies need a backup channel", "writing the platform section of a quarterly review"]
stack: [python, product-process]
level: intermediate
verified: 2026-12-01
---

# Platform Risk - Surviving API, Policy and Store Changes

> Law and policy rows are a summary, not legal advice. Platform terms change often; re-read the current text before acting.

> [!summary] TL;DR
> - **Every small product is built on platforms it doesn't control:** a store (Apple, Google Play, Microsoft Store, Steam, Chrome Web Store), a host platform (Discord, Roblox, Slack), a payment provider, an identity provider, hosting and, more and more, an AI model API. Each one can change fees, rules, APIs or simply close your account.
> - **Map the dependencies once, score them, and review quarterly:** criticality × likelihood × switching time × revenue share. The script below ranks them and writes known deadlines (model retirements, runtime end-of-life, API version removals) to a calendar, with a start date of at least 8 weeks or twice the switching time before each deadline.
> - **Own the relationship with your users:** email list, your own website, data export, and your own licence/entitlement table. These are what let you move when a platform turns hostile.
> - **Watch the right feeds** (developer changelogs, policy update pages, deprecation pages) on a weekly 15-minute sweep, and treat "deprecated" as a dated task, not news.
> - **The law gives sellers some protection:** EU and UK P2B rules require online platforms to give business users at least **15 days' notice** of term changes and a **statement of reasons** for restrictions or suspensions (30 days before termination); the EU DMA and the UK's **strategic market status** designations of Apple and Google (2025-10-22) add store-specific duties. In the US there is no general equivalent; protection comes from contracts and court rulings (e.g. the 2025 Epic v. Apple anti-steering injunction).
> - **When a change lands:** classify it (deadline, fee, ban, suspension, price rise, competitor clone), pick the matching play, communicate with users early, and never break a platform rule to work around it.

## Use this note when

- You are about to build on a platform and want to know what can go wrong.
- A platform announced a change and you need to decide what to do.
- An app review rejection, policy strike or account suspension arrived.
- You run a quarterly review and need the platform section ([[Running Multiple Products - Portfolio Planning for One Person]] has the obligations calendar).

Read instead:
- Scoring platform risk when choosing an idea → [[App Idea Evaluator]].
- Store fees and alternative distribution in 2026 → [[Store Fees and Alternative Distribution 2026]].
- Policy texts per platform → [[Platform Policies and Guidelines Directory]].
- Roblox-specific platform changes → [[Roblox Platform Changes and Roadmap 2025-2027]].
- Choosing and swapping AI providers → [[Choosing Models and Providers]].
- Removing a feature because a platform took away what it needed → [[Sunsetting a Single Feature - Deprecation Without Losing Users]].

## 1. Kinds of platform dependency

| Kind | Examples | What can change | Typical warning |
|---|---|---|---|
| **Distribution store** | Apple App Store, Google Play, Microsoft Store, Steam, Chrome Web Store, Firefox Add-ons, Epic | Review rules, fees, required SDK/API levels, listing rules, account verification | Policy updates with weeks–months notice; rejections with none |
| **Host platform** | Discord, Roblox, Slack, Twitch, Shopify, Figma, Obsidian | API versions, permissions/intents, monetisation rules, revenue share, content rules | Developer changelog; sometimes short notice |
| **Payment provider / MoR** | Stripe, Paddle, Polar, Lemon Squeezy (closing), PayPal | Fees, supported products, risk reviews, payouts held, closure | Email; risk holds are immediate |
| **Identity** | Sign in with Google/Apple/Discord, OAuth apps | Scopes, verification requirements, app review | Developer console notices |
| **AI model API** | Model versions, pricing, rate limits, usage policies | Model retirement dates, price per token, output behaviour | Deprecation pages, often 3–12 months for retirements |
| **Infrastructure** | Hosting, database, CDN, email sending, DNS | Free-tier removal, price changes, regional shutdowns | Email, blog |
| **Runtime and SDK** | Node.js, .NET, Python, Expo/Flutter SDKs, game engines | End-of-life dates, licence/fee changes | Published schedules (predictable) |
| **Data source** | Third-party APIs (game stats, social networks, maps) | Pricing, rate limits, access removal, terms | Varies; sometimes days |

## 2. The dependency map and risk register

Fill this once per product; review quarterly ([[Weekly and Monthly Review Template]]).

| Field | Meaning |
|---|---|
| Name | The specific dependency ("Discord gateway intents", not "Discord") |
| Kind | From the table above |
| Criticality 1–5 | 5 = product stops working or stops earning without it |
| Likelihood 1–5 | Chance of a damaging change in the next 12 months (history and announcements) |
| Switch weeks | Time to move to an alternative or remove the dependency |
| Revenue share % | Share of revenue that flows through it |
| Deadline | Known date (model retirement, EOL, API removal), if any |
| Mitigation | What you've done (export, abstraction, second channel, cached data) |
| Watch feed | URL or feed to check |

### Scoring and deadline-calendar script

Run on 2026-12-01 with Python 3.15.0 on the sample `deps.csv` below; output shown. Exposure = criticality × likelihood × (1 + switch weeks / 4) × (1 + revenue share / 100). It ranks dependencies, suggests an action band, flags deadlines that need work to start now, and writes an `.ics` file with each deadline and a "start migration" date (8 weeks or twice the switch time before, whichever is earlier).

```python
#!/usr/bin/env python3
"""Score platform dependencies and export known deadlines to a calendar file.

Usage: python platform_risk.py deps.csv --today 2026-12-01 --ics deadlines.ics

deps.csv columns:
name,kind,criticality(1-5),likelihood(1-5),switch_weeks,revenue_share_pct,deadline(YYYY-MM-DD or blank),note
"""
import argparse
import csv
import datetime as dt


def score(row):
    # Exposure = how bad x how likely, weighted by how long an exit takes and how much money flows through it.
    crit = int(row["criticality"])
    like = int(row["likelihood"])
    weeks = float(row["switch_weeks"])
    share = float(row["revenue_share_pct"])
    return crit * like * (1 + weeks / 4) * (1 + share / 100)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--today", default=dt.date.today().isoformat())
    ap.add_argument("--ics")
    a = ap.parse_args()
    today = dt.date.fromisoformat(a.today)

    rows = list(csv.DictReader(open(a.csv, newline="", encoding="utf-8")))
    rows.sort(key=score, reverse=True)
    print(f"{'dependency':<28}{'score':>7}  {'deadline':<12}{'days':>6}  action")
    events = []
    for r in rows:
        s = score(r)
        days = ""
        action = "watch"
        if s >= 25:
            action = "plan exit / second channel"
        elif s >= 12:
            action = "mitigate (export, abstraction, backup)"
        if r["deadline"]:
            d = dt.date.fromisoformat(r["deadline"])
            left = (d - today).days
            days = str(left)
            lead = max(56, float(r["switch_weeks"]) * 7 * 2)  # start 8 weeks or 2x the switch time before the deadline
            if left < 0:
                action = "PAST DEADLINE"
            elif left <= lead:
                action = "START NOW (" + action + ")"
            events.append((d, r["name"], r["note"]))
            start = d - dt.timedelta(days=int(lead))
            events.append((start, "Start migration: " + r["name"], r["note"]))
        print(f"{r['name']:<28}{s:>7.1f}  {r['deadline'] or '-':<12}{days:>6}  {action}")

    if a.ics and events:
        stamp = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//platform-risk//EN"]
        for i, (d, name, note) in enumerate(sorted(events)):
            lines += [
                "BEGIN:VEVENT",
                f"UID:platform-risk-{i}-{d.isoformat()}@local",
                f"DTSTAMP:{stamp}",
                f"DTSTART;VALUE=DATE:{d.strftime('%Y%m%d')}",
                f"SUMMARY:{name}",
                f"DESCRIPTION:{note}",
                "END:VEVENT",
            ]
        lines.append("END:VCALENDAR")
        with open(a.ics, "w", encoding="utf-8", newline="\r\n") as f:
            f.write("\n".join(lines) + "\n")
        print(f"\nWrote {len(events)} calendar events to {a.ics}")


if __name__ == "__main__":
    main()
```

Sample `deps.csv` (an AI-powered web app with a companion Chrome extension; the model deadline is hypothetical, Node.js 22's end of life is the published 2027-04-30 date):

```csv
name,kind,criticality,likelihood,switch_weeks,revenue_share_pct,deadline,note
AI model (vendor A),api,5,4,1,0,2027-03-31,Model version retired; test successor
Stripe checkout,payments,5,1,3,100,,Keep export of customers and prices
Google OAuth sign-in,identity,4,1,2,0,,Add email magic-link fallback
Chrome Web Store listing,store,4,2,6,35,,Companion extension
Hosting provider,infra,4,2,2,0,,Terraform + backups elsewhere
Email provider,messaging,3,2,1,0,,DNS records documented
Node.js 22 runtime,runtime,3,5,1,0,2027-04-30,Node 22 end of life
```

Output (2026-12-01):

```text
dependency                    score  deadline      days  action
Chrome Web Store listing       27.0  -                   plan exit / second channel
AI model (vendor A)            25.0  2027-03-31     120  plan exit / second channel
Node.js 22 runtime             18.8  2027-04-30     150  mitigate (export, abstraction, backup)
Stripe checkout                17.5  -                   mitigate (export, abstraction, backup)
Hosting provider               12.0  -                   mitigate (export, abstraction, backup)
Email provider                  7.5  -                   watch
Google OAuth sign-in            6.0  -                   watch

Wrote 4 calendar events to deadlines.ics
```

Import the `.ics` into your calendar. The bands (25 / 12) are starting points; the point is to rank, not to be precise. A low score with a near deadline still needs action on the start date.

## 3. Watch list: where changes are announced

Check these in a 15-minute weekly sweep (add RSS where offered); link the exact pages in your register. URLs move, so verify them when you set up the sweep.

| Platform | Watch | What to look for |
|---|---|---|
| Apple | Developer News, App Review Guidelines change log, Upcoming requirements | Required SDK/Xcode versions, guideline changes, privacy manifests, regional rules (EU, Japan, US) |
| Google Play | Policy announcements, Play Console inbox, target API level page | Target API deadlines (yearly), new declarations, payments policy |
| Microsoft Store | Partner Center announcements, Store policies change history | Policy version changes, account requirements |
| Steam | Steamworks announcements, Steamworks partner emails | Store rules, discount and event rules, SDK updates |
| Chrome Web Store | Chrome for Developers blog, Web Store policy updates | Manifest changes, policy (permissions, data use), review timing |
| Discord | Developer changelog, Developer Policy, API versioning page | API version deprecations, intents, monetisation rules, verification thresholds |
| Roblox | DevForum announcements, Creator Hub, Creator Roadmap | Deprecations, monetisation and age rules, DevEx rate changes |
| Stripe / Paddle / Polar | API changelog and upgrade guides, account emails | API version changes, fee changes, restricted business lists |
| AI model providers | Model deprecation pages, pricing pages, usage policies | Retirement dates, price changes, new rate limits |
| Runtimes | Node.js release schedule, .NET support policy, Python release status, Expo/Flutter release notes | End-of-life dates |
| Regulators | UK CMA mobile platforms programme, EU DMA site, US court rulings via news | New rights (steering, alternative stores, fees) |

Rule: anything with a date goes into the register and the calendar the same day. "Deprecated" without a date still gets a review date.

## 4. Response playbook by change type

| Change type | First 48 hours | Within 2–4 weeks | Longer term |
|---|---|---|---|
| **Dated deprecation** (API version, model, SDK level) | Add to calendar; estimate effort; read migration guide | Migrate on a branch; test against the new version (canary) | Remove old path; update docs |
| **Fee or revenue-share change** | Model the impact on margin ([[Payment Providers Compared - Fees Table]]) | Decide: absorb, raise price, steer to own checkout where allowed | Second channel if exposure is high |
| **Policy change that bans a feature** | Identify affected features; read the exact text and FAQ | Change or remove the feature before the effective date; tell users ([[Sunsetting a Single Feature - Deprecation Without Losing Users]]) | Consider other distribution for that feature (own site, desktop app) |
| **App rejection** | Read the cited guideline; reply via the official resolution channel with facts and screenshots | Fix or appeal; don't resubmit unchanged repeatedly | Add the rule to the release checklist |
| **Account restriction / suspension** | Don't open new accounts to evade it; collect the notice, your records and timeline; appeal through the official route | Use your owned channels to tell users; switch payments/distribution if possible | Diversify; keep records ready for future reviews |
| **Payment provider risk hold** | Answer the review fast with business details, refund policy, delivery proof | Move new sales to a backup provider if the hold persists (only if your terms allow) | Keep a pre-approved backup provider account |
| **Price rise of an API or infra** | Measure your actual usage and cost | Optimise (caching, batching), switch tier, or switch vendor | Abstraction layer for that dependency |
| **Platform clones your feature** | Don't panic; check what they didn't build | Lean into what you do better (niche, cross-platform, power features) ([[Competitor Research and Positioning for a New Product]]) | Reduce dependence on that platform's discovery |
| **Data source access removed** | Check the terms of what you may keep (cached data) | Replace source or remove features | Prefer official, contracted APIs |

### Communicating platform-driven changes to users

```markdown
**Why <feature> is changing on <date>**
<Platform> is <retiring X / changing its rules for Y> on <date> (<link to their announcement>).
What this means for you: <one or two sentences>.
What we're doing: <replacement / workaround / timeline>.
What you need to do: <nothing / update to version N / reconnect your account>.
```

Keep it factual. Blaming the platform in public rarely helps and can breach some platforms' developer terms on disparagement or misrepresentation; link to their announcement instead.

## 5. Account suspension preparedness

| Prepare | Why |
|---|---|
| 2FA with recovery codes stored offline for every platform account | Takeovers cause many "suspensions" |
| Accounts in a business name where the platform supports it, with up-to-date tax and identity details | Verification failures freeze payouts ([[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]]) |
| A copy of everything you'd need to rebuild: store listing text, screenshots, IAP/SKU catalogue, customer list from your own database, licence table | Recovery or migration without the platform's console |
| Your own entitlement table (who paid for what), even when the platform sells | Honour purchases if you must move ([[Licensing and Anti-Piracy]]) |
| A record of compliance decisions (why your app meets rule X) | Fast, factual appeals |
| A second channel ready (own site download, web version, alternative store) | Somewhere to send users |
| An email list or owned community with consent | Platforms can't take it away ([[Building an Audience Before Launch]]) |

## 6. Rules that protect sellers (UK / US / EU)

Not legal advice.

| Topic | UK | US | EU |
|---|---|---|---|
| **Notice of term changes by platforms** | Platform-to-Business Regulation retained in UK law (assimilated law): online intermediation services (app stores, marketplaces) must give business users at least **15 days'** notice of changes to terms | No general rule; contract terms govern | **P2B Regulation (EU) 2019/1150** Art. 3: at least **15 days'** notice of term changes (longer if changes need significant technical work) |
| **Suspension and termination** | Same retained P2B rules: statement of reasons for restriction or suspension; **30 days'** notice before termination, with exceptions (illegal content, repeated breaches, legal obligations) | No general rule; due-process only by contract | P2B Art. 4: statement of reasons when restricting/suspending; 30 days before termination (with exceptions); internal complaint handling (Art. 11) and mediation (Art. 12) |
| **Gatekeeper / dominant platform rules** | DMCC Act 2024 digital markets regime: CMA designated **Apple and Google with strategic market status** in mobile platforms on **2025-10-22** (five years); commitments on app review, ranking, data use and interoperability published **2026-04-01**; a steering conduct requirement for Apple was consulted on from **2026-06-30** (final decision not confirmed as of 2026-12-01) | Court rulings and settlements: the 2025-04-30 Epic v. Apple injunction barred Apple from restricting or charging commission on US link-outs (Apple appealed; check status) | **Digital Markets Act**: gatekeepers (Apple, Google, Microsoft, Meta, Amazon, ByteDance, Booking) must allow alternative app distribution/payments in many cases and give fair access; disputes over Apple's EU fee structure continue |
| **Store fees** | Set by stores; CMA scrutiny of up to 30% commissions | Set by stores; US link-out rules after Epic | DMA-driven alternative terms (fees vary by store and option) |
| **Data you can take with you** | UK GDPR portability for personal data; P2B requires platforms to describe what data business users can access | Contract | GDPR; P2B Art. 9 transparency on data access; DMA data-portability duties for gatekeepers |

Practical use: when a platform suspends or changes terms, ask (in writing, via the official route) for the **statement of reasons** and cite the P2B Regulation if you are an EU or UK business user. Keep the reply for any later complaint or mediation.

## 7. History: platform changes that hurt small developers

Dates from general knowledge unless marked; check before quoting publicly.

| When | Change | Effect on small developers | Lesson |
|---|---|---|---|
| 2022-09-01 | Discord made message content a privileged intent for verified bots | Prefix-command bots had to move to slash commands or justify access | Build on the platform's preferred interaction model |
| 2022-11-28 | Heroku removed free dynos | Hobby apps went offline unless migrated | Free tiers are not a plan; know your exit |
| 2023-02 to 2023-03 | Twitter (X) ended free API access and introduced paid tiers | Many bots and third-party clients shut down | Single-API products are fragile |
| 2023-06-30 | Reddit API pricing took effect; Apollo and other third-party apps closed | Whole app category gone in weeks | Pricing changes can be existential |
| 2023-09-12 → 2024-09-12 | Unity announced a per-install runtime fee, then cancelled it a year later | Studios paused projects and evaluated other engines | Engine and SDK licence risk is real; keep options open |
| 2024–2025 | Chrome phased out Manifest V2 extensions | Extensions needing blocking webRequest had to redesign | Deprecations with long timelines still arrive |
| 2025-04-30 | US court ruling against Apple's anti-steering rules (Epic v. Apple) | US apps could link to web checkout without Apple commission | Rules can also change in your favour; watch both ways |
| 2025-10-22 | UK CMA designated Apple and Google with strategic market status | New UK duties on app review fairness and ranking | Regulators are an extra watch feed |
| 2026-11-16 | Lemon Squeezy closed to new stores (payments stop 2027-03-31, per [[Where to Sell Desktop Software]]) | Sellers had to migrate payment provider and keys | Own your licence keys and customer data |

More cases: [[Postmortems - Supply Chain and Update Failures]] and [[Postmortems - Game Launches, Live Ops and Economy Failures]].

## 8. Design choices that reduce platform risk

| Choice | Reduces | Cost |
|---|---|---|
| Thin adapter around each platform API (one module per platform) | Migration time when an API changes | A little extra code |
| Your own user and entitlement tables, platform IDs as foreign keys | Lock-in to a store's account system | Sync work ([[Mobile Companion App Selling Tied to a Desktop Licence]]) |
| Provider-neutral AI layer with a model registry and evaluation set | Model retirement and price shocks | Prompt testing per model ([[Choosing Models and Providers]]) |
| Infrastructure as code + backups in a second provider | Host shutdown or price rise | Setup time ([[Backups and Disaster Recovery]]) |
| Owned channels (site, email, community) | Discovery loss on a store | Ongoing effort |
| Web version alongside a store app | Store rejection or fee changes | Second client |
| Following platform rules strictly (no grey areas) | Suspension risk | Some features impossible |

Don't over-engineer: a product with 50 users doesn't need multi-cloud. Use the score to decide where an abstraction pays.

## What great looks like

- [ ] A dependency register per product with criticality, likelihood, switch time, revenue share, deadline and watch feed.
- [ ] All known deadlines are in a calendar with a start date well before them.
- [ ] A weekly 15-minute platform sweep and a quarterly register review are scheduled.
- [ ] The highest-exposure dependencies have a written exit or mitigation (export, adapter, second channel).
- [ ] You own your customer list, entitlements and licence keys, independent of any one store or provider.
- [ ] 2FA and recovery codes are in place for every platform account; business details are current.
- [ ] A user-facing message template for platform-driven changes exists.
- [ ] You know where to ask for a statement of reasons and how to appeal on each platform.
- [ ] Workarounds never break platform rules.

## Worked example 1: an AI-powered writing SaaS and a model retirement

**Context.** A web SaaS that rewrites product descriptions for small online shops (~600 paying customers) using one model version from one AI provider, plus a Chrome extension that adds a "rewrite" button in shop admin pages. The provider announces that the model version will be retired on 2027-03-31 (hypothetical date for the example).

**Register (top rows).** The script output above is this product: the Chrome listing (35% of signups come through it) and the AI model are the top two exposures.

**Plan for the model.**
- Day 1: calendar entry for 2027-03-31 and a start date of 2027-02-03 (8 weeks before); in practice the work starts at once because the evaluation set doesn't exist yet.
- Weeks 1–2: build an evaluation set of 200 real (consented, anonymised) inputs with expected-quality rubrics; run current and successor models; compare quality, length, cost, latency.
- Week 3: the successor writes 15% longer outputs → adjust the prompt and max tokens; cost per rewrite falls 10%.
- Week 4: ship behind a release flag at 10% → 100% over a week ([[Feature Flags and Kill Switches as a Release Process]]); keep a second provider's model configured as a fallback behind a kill switch.
- Users: a short changelog note ("Rewrites now use a newer model; tell us if anything looks off").

**Plan for the extension.** Exposure is high because the extension is a main acquisition channel. Mitigation: a bookmarklet and a web-app paste flow as second channels; permissions trimmed to the minimum; a quarterly re-read of Chrome Web Store policies.

**Law check.** The SaaS is a business user of the Chrome Web Store; if it were ever suspended, the founder (UK/EU-based) would request a statement of reasons under P2B. A US-based founder would rely on Google's own appeal route and the developer agreement.

## Worked example 2: a Roblox simulator facing a monetisation-rule change

**Context.** A Roblox simulator earns most of its Robux from a paid random "egg" item and timed boosts. Roblox announces stricter rules on paid random items and new age-based restrictions (an illustrative change; check [[Roblox Platform Changes and Roadmap 2025-2027]] and [[Monetisation Policy, Safety and Age Rules]] for the real current rules).

**Register.** Roblox itself has criticality 5 and revenue share 100%; there is no second channel for a Roblox game. The mitigation is not "leave Roblox" but "never depend on one monetisation mechanic" and "be early to comply".

**Response (playbook rows: policy change that bans or restricts a feature).**
- First 48 hours: read the announcement and the DevForum FAQ; list every product affected; note the effective date in the calendar.
- Weeks 1–3: show odds on every paid random item, add a deterministic alternative (a direct-purchase pet shop) so revenue isn't tied to randomness; restrict the item for affected age groups per the rule; test in a private server.
- Communication: an in-game notice and Discord announcement: what changed, that existing purchases are kept, and the new direct-buy option.
- Revenue check two weeks later with Roblox analytics ([[Analytics, Live Ops and Events]]): direct purchases replaced about 70% of egg revenue in the example; boosts unaffected.

**Regional note.** Roblox's rules apply worldwide, but the drivers differ: UK Online Safety Act duties and the ICO children's code, US state laws on minors and loot boxes debates, and EU consumer-protection guidance on in-game currencies (CPC network principles, 2024). Following the platform rule plus showing odds and real-money equivalents keeps the game safe across all three ([[Dark Patterns and the Law - Regulation Tracker]]).

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Suggesting a workaround that breaks a platform rule (e.g. hidden external checkout links in an iOS app outside the US exemption) | Rejection or suspension risk far outweighs the fee saved | Follow the current rule for the user's storefront; use allowed link-outs only |
| Treating "deprecated" as "still works, so fine" | Removal dates arrive during busy weeks | Calendar the date; migrate early |
| Building on one model version without an evaluation set | Retirement or behaviour change breaks quality silently | Keep an eval set and a fallback model |
| Advising a new account after a suspension | Usually violates terms and leads to permanent bans | Appeal through the official route |
| Ignoring P2B rights for EU/UK sellers | Missed chance to get reasons and mediation | Request a statement of reasons in writing |
| Assuming US rules (link-outs) apply everywhere | Storefront-specific rules differ | Check per storefront (US, EU, UK, Japan, rest of world) |
| Multi-cloud for a tiny product | Cost and complexity without benefit | Backups + IaC + documented exit |
| Hard-coding platform IDs as primary user keys | Can't move users between platforms | Own user table with platform IDs as links |

## FAQ

**How often should the register be reviewed?**
Quarterly, plus whenever a watch-feed item mentions one of your dependencies. The weekly sweep keeps the calendar current.

**Is it worth building a web version "just in case"?**
Only if the score says so and the product works on the web. For a Roblox game, no; for a mobile utility with a store-fee problem, maybe.

**What if my whole product is a Discord bot or a Roblox game?**
Then the platform is the product's home. Reduce risk inside it: follow rules strictly, keep an owned community and email list, diversify revenue mechanics, keep data you're allowed to keep, and track deprecations early.

**Can I sue a platform for a sudden ban?**
Rarely practical for a small developer. In the EU and UK, use the internal complaint system and mediation under P2B first. Contracts usually limit liability; get legal advice for large losses.

**How do I keep up with AI model deprecations?**
Subscribe to each provider's deprecation page or changelog, record every model ID you use in one config file, and run your eval set monthly.

**Do runtime EOL dates really matter for a small app?**
Yes: hosts drop support, security fixes stop, and libraries require newer versions. They're the most predictable deadlines you have, so they're the cheapest to plan.

## Pitfalls

- **No owned channel**: if the platform goes, so do the users. Fix: email list and website from day one.
- **Single model, single provider** for an AI feature. Fix: eval set and fallback.
- **Ignoring platform emails** (they go to an old address). Fix: a monitored shared inbox for all developer accounts.
- **Panic migrations** after a rumour. Fix: act on official announcements and dates.
- **Breaking rules to save fees.** Fix: model the fee; raise prices or use allowed alternatives.
- **Keys and customer data only in the platform's console.** Fix: export regularly.

## Unverified / changes fast

- UK CMA steering conduct requirement for Apple: consultation opened 2026-06-30 and responses published 2026-08-14; **no final decision found** as of 2026-12-01.
- Status of Apple's appeal of the 2025-04-30 Epic v. Apple injunction and any court-approved US link-out fee: not re-checked this session (see [[Selling Apps MOC]] "Still unverified").
- Historical dates in section 7 (Discord intent, Heroku, Twitter, Reddit, Unity, MV2): from general knowledge, not re-checked this session.
- P2B notice periods (15 days for changes, 30 days before termination): from general knowledge of Regulation (EU) 2019/1150 and its UK retained version; check the current text, especially after any UK reform.
- Node.js 22 end of life (2027-04-30): from the Node.js release schedule as known; re-check.

## Real-world references

- Regulation (EU) 2019/1150 (platform-to-business fairness and transparency).
- Regulation (EU) 2022/1925 (Digital Markets Act) and the Commission's DMA gatekeeper list.
- GOV.UK: "CMA confirms Apple and Google have strategic market status in mobile platforms" (2025-10-22) and the CMA mobile platforms programme page.
- Platform policy texts: [[Platform Policies and Guidelines Directory]]; fees: [[Store Fees and Alternative Distribution 2026]].
- Node.js release schedule (nodejs.org) and .NET support policy (dotnet.microsoft.com).

## Sources

- gov.uk/cma-cases/apples-mobile-platform, gov.uk/cma-cases/googles-mobile-platform and the CMA press release on SMS designation — designation 2025-10-22 for five years; commitments 2026-04-01; steering consultation 2026-06-30 and responses 2026-08-14; checked 2026-12-01 via search summaries.
- Scoring script: run locally 2026-12-01 (Python 3.15.0) on the sample data shown.
- P2B Regulation, DMA, Epic v. Apple and historical cases: general knowledge, not re-fetched this session (see Unverified).

## Related

- [[App Idea Evaluator]] · [[Store Fees and Alternative Distribution 2026]] · [[Platform Policies and Guidelines Directory]] · [[Roblox Platform Changes and Roadmap 2025-2027]]
- [[Running Multiple Products - Portfolio Planning for One Person]] · [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] · [[Competitor Research and Positioning for a New Product]]
- [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] · [[Feature Flags and Kill Switches as a Release Process]] · [[Sunsetting a Single Feature - Deprecation Without Losing Users]]
- [[Choosing Models and Providers]] · [[Backups and Disaster Recovery]] · [[Licensing and Anti-Piracy]] · [[Building an Audience Before Launch]]
- [[Product & Process MOC]]
