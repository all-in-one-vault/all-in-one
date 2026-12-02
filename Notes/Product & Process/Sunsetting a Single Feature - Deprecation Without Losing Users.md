---
created: 2026-12-01
updated: 2026-12-01
tags: [product, process, deprecation, sunset, feature-removal, consumer-law]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "A complete process for removing one feature (not the whole product) from a live app, SaaS, Discord bot, Roblox game, extension or desktop tool: deciding with usage and cost data, a deprecation ladder (announce, hide, warn, read-only, remove, delete data), notice periods by plan type, what UK / US / EU consumer and data law says about removing paid features (EU Digital Content Directive Art. 19 30-day exit right, UK CRA 2015 unfair-terms grey list, US FTC Act s.5), message templates, a tested impact-and-timetable script, and worked examples for a SaaS integration and a desktop tool with lifetime licences."
use-when: ["a feature costs more to keep than it's worth", "deciding whether removing a feature needs refunds or notice", "planning the messages and timeline for a deprecation", "removing a Discord slash command, Roblox mode, API endpoint or integration", "a third-party API behind a feature is shutting down", "cleaning up after a failed experiment that some users came to rely on"]
stack: [python, product-process]
level: intermediate
verified: 2026-12-01
---

# Sunsetting a Single Feature - Deprecation Without Losing Users

> The law rows are a summary, not legal advice. Check with a lawyer before removing anything people paid for specifically.

> [!summary] TL;DR
> - **Remove a feature when its cost (maintenance, support, risk, focus) is higher than its value to users who rely on it**, measured with usage data, not a hunch. Low usage alone is not enough: check *who* uses it (paying, heavy, business, lifetime users).
> - **Use a deprecation ladder:** announce → hide from new users → warn on every use with an export path → read-only → remove → delete the stored data after an export window. Each step is reversible until "remove".
> - **Notice periods (defaults):** free users 30 days; paying subscribers 60–90 days and at least one billing cycle; lifetime, one-time-purchase and business customers 90–180 days plus an alternative or partial refund. API endpoints: 6–12 months with `Deprecation` and `Sunset` headers.
> - **Paid features have legal weight.** EU: under the Digital Content Directive (Art. 19) a change that negatively affects a consumer's access needs a contract clause allowing it, clear advance notice on a durable medium, and lets the consumer **terminate free of charge within 30 days**. UK: terms letting you change what was paid for at will can be unfair (CRA 2015, Schedule 2 grey list); digital content must match its description. US: removing an advertised paid feature without notice or remedy risks FTC Act s.5 "unfair or deceptive" claims and state consumer laws.
> - **Data is the part people remember:** always give an export in an open format, keep it working until removal, and delete the feature's data on a published date (GDPR/UK GDPR storage limitation).
> - **Say why, say what replaces it, say when, say what you're giving back.** One honest announcement beats a silent removal every time.

## Use this note when

- A feature is expensive to maintain, rarely used, or blocking the roadmap.
- An external dependency behind a feature is going away (an API, a platform permission, an AI model).
- You want to remove something people paid for and need to know your obligations.
- You are removing a command, game mode, endpoint, integration or setting and want a plan and messages.

Read instead:
- Shutting down the whole product → [[Finishing, Shipping and Killing Projects]] (sunset section).
- Changing prices or plan contents → [[Post-Launch Updates and Pricing Changes]].
- A platform forcing the change (API removal, policy) → [[Platform Risk - Surviving API, Policy and Store Changes]].
- Turning the feature off in a hurry because it's broken → [[Feature Flags and Kill Switches as a Release Process]] and [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]].
- Removing code after the decision → [[Technical Debt Budgeting and Refactoring Plans for Solo Products]].

## 1. Should this feature go? The decision

### Cost and value worksheet

| Line | How to measure | Example (legacy export in a notes app) |
|---|---|---|
| Users in last 90 days | Analytics or logs ([[Product Metrics for Solo Builders]]) | 44 of 917 active (4.8%) |
| Paying users among them | Join with billing | 17 (12 paid, 4 lifetime, 1 business) |
| Heavy users (10+ uses) | Event counts | 27 |
| Maintenance hours per month | Time tracking, DEBT.md interest | 3 h |
| Support tickets per month | Feedback log | 4 |
| Risk | Security, data, platform deadline | Uses an unmaintained library with an open advisory |
| Hosting/API cost per month | Bills | £0 |
| Blocks roadmap? | Roadmap | Yes: the new storage format can't support it |
| Revenue tied to it | Did anyone buy *for* it? Check sales pages and reviews | Listed as a Pro feature on the 2024 pricing page |
| Replacement | Is there an alternative path, inside or outside the product? | New export to Markdown/JSON covers 90% of uses |

### Decision guide

| If… | Then |
|---|---|
| Low use, no paying users, no data stored | Remove with 30-day notice (or less for experiments) |
| Low use, some paying users, a good replacement exists | Deprecate with full ladder; migration help |
| Low use but heavy use by a few paying/business users | Talk to them first (interviews, [[Customer Research After Launch - Research Ops for One Person]]); consider keeping it as-is in maintenance mode, moving it to a plugin, or a paid custom arrangement |
| Feature was advertised as a reason to buy (pricing page, store listing) | Long notice, alternative or partial refund; get legal advice for large numbers |
| External dependency is being removed (API shut down) | You have no choice on the date; start the ladder as soon as you know, and pass on the provider's timeline |
| Security risk that you can't fix | Disable now with a kill switch, explain, then follow the ladder for data export |
| The feature is the reason a vocal community uses the product | Weigh churn risk; maybe find a community maintainer or open-source it |
| Experiment that never left beta | Remove; a short note to the beta group is enough |

**Alternatives to removal:** freeze (maintenance only, no new work), move behind a "legacy" toggle in settings, extract into a plugin or a separate small tool, open-source it, or hand it to a community maintainer. Each still costs something; write the cost down.

## 2. The deprecation ladder

| Step | What changes | Reversible? | Typical timing (paid feature, 90-day notice) |
|---|---|---|---|
| 0. Decide | Decision record with numbers ([[One-Page Spec Template]] decision log) | Yes | Day −14 |
| 1. Announce | Changelog, email to affected users, in-app notice, docs banner | Yes | Day 0 |
| 2. Hide from new users | New signups and new installs don't see it; existing users keep it | Yes | Day 0 |
| 3. Warn on use | Banner/modal each time it's used, with the date and the export or replacement link | Yes | Day 14 |
| 4. Remind | Email to users who still used it in the last 30 days | Yes | Day 60 |
| 5. Read-only | Can view and export, can't create or edit | Yes | Day 83 |
| 6. Remove | Feature gone; clear message where it used to be; export still available via support or a self-serve page | Hard | Day 90 |
| 7. Delete data | Stored data for the feature deleted; backups age out on their normal schedule | No | Day 120 |
| 8. Clean up code | Remove code, flags, docs, tests, store listing claims | — | Next release |

Use a feature flag for steps 2, 5 and 6 so each can be reversed quickly ([[Feature Flags and Kill Switches as a Release Process]]).

### Notice periods by audience

| Audience | Default notice | Extra |
|---|---|---|
| Free users | 30 days | Export path |
| Monthly subscribers | 60 days and at least one full billing cycle | Offer cancellation without penalty if the feature mattered to them |
| Annual subscribers | 90 days | Pro-rata refund on request if they bought for this feature |
| Lifetime / one-time purchasers | 90–180 days | Alternative, partial refund, or keep the last version that has it working offline |
| Business / B2B contracts | Per contract (often 90–180 days) | Check the order form and DPA; tell their admin directly ([[Selling to Businesses]]) |
| Public API consumers | 6–12 months | `Deprecation` and `Sunset` HTTP headers, changelog, email to key owners ([[Designing APIs and SDKs]]) |
| Discord server admins (bot) | 30–60 days | Message in the support server, a deprecation notice on the command response, and the bot's status/website |
| Roblox players | 2–4 weeks for a mode or item; longer for paid items | Never remove paid items' value; convert or refund in Robux-equivalent items |

## 3. The law on removing features (UK / US / EU)

Not legal advice. These are the points that most often matter for a small seller removing a feature from software sold to consumers.

| Question | UK | US | EU |
|---|---|---|---|
| **Main law** | Consumer Rights Act 2015 (digital content, ss. 33–47; unfair terms, Part 2); DMCC Act 2024 (unfair commercial practices from 2025-04-06; subscription rules expected 2027) | FTC Act s.5 (unfair or deceptive acts); state UDAP laws; contract law; Magnuson-Moss only for written warranties on consumer products (usually not software services) | Digital Content Directive (EU) 2019/770 (as implemented nationally); Unfair Contract Terms Directive 93/13; Unfair Commercial Practices Directive 2005/29 |
| **Can you change a paid digital product after sale?** | Only if the contract allows it and the term is fair. Terms letting the trader change the characteristics of what was supplied at will are on the CRA "grey list" (Schedule 2) of terms that may be unfair. Content must still match its description (s.36) | Generally yes if your terms allow modification and you don't misrepresent what was sold; removing a feature you advertised as included can be deceptive | Art. 19 DCD: allowed only if (a) the contract permits it with a valid reason, (b) at no extra cost, (c) the consumer is informed clearly; and where the change negatively affects access or use (more than minor), (d) reasonable advance notice on a durable medium |
| **Consumer's remedy** | Repair/replacement, price reduction or refund for non-conforming digital content (ss. 42–45); unfair term not binding | Refund demands, chargebacks, FTC or state AG action for deceptive practices, class actions for widely sold products | Art. 19(2): the consumer can **terminate free of charge within 30 days** of the notice or the change (whichever is later), with a pro-rata refund for the unused period; this right does not apply if you let them keep the unmodified version at no extra cost (Art. 19(4)) |
| **What "durable medium" means for notice** | Email or PDF the user can keep, not just a website banner | Not a legal term here; email plus in-app notice is good evidence | Email or another medium the consumer can store and reproduce unchanged; a banner alone is not enough |
| **Lifetime deals** | "Lifetime" claims are judged against what an average consumer would understand; changing core features of a "lifetime" purchase is high risk under CRA and DMCC unfair practices | Advertised "lifetime" access removed early has drawn refund demands and state AG interest (e.g. hardware/service shutdowns) | Same Art. 19 rules; plus UCPD misleading actions if "lifetime" was a headline claim |
| **Business customers** | Contract terms govern; Unfair Contract Terms Act 1977 for exclusion clauses | Contract terms govern | Contract terms govern; national B2B rules |
| **Data from the feature** | UK GDPR storage limitation: delete when no longer needed; give access/portability on request | State privacy laws (e.g. CCPA deletion rights); your privacy policy promises | GDPR Art. 5(1)(e) storage limitation, Art. 20 portability |

Practical rules that satisfy all three in most cases:

1. Have a modification clause in your terms that names valid reasons (security, legal compliance, third-party service ending, technical change) and promises notice. Template wording is in [[Legal and Ops for Indie Software]].
2. For paying consumers, give notice by **email** plus in-app, with the date, the reason and what they can do.
3. Offer a **free cancellation with a pro-rata refund** to anyone who says the removal matters to them, for at least 30 days after notice. This is required in the EU in many cases and is cheap goodwill elsewhere.
4. For one-time and lifetime buyers, let them **keep using the last version** that has the feature where technically possible (desktop tools, offline features), or offer a partial refund.
5. Remove the feature from **every sales claim** (pricing page, store listing, screenshots, comparison pages) on the announcement day, so new buyers aren't misled.
6. Keep **records**: the announcement, emails sent (with dates), refund requests and outcomes.

Store-specific notes: app stores require listings and screenshots to match the current app (update them at removal); for in-app purchases tied to the feature, refunds go through the store's own process; Roblox items bought with Robux can't be refunded by you in cash, so replace with equivalent value ([[Monetisation Policy, Safety and Age Rules]]); Discord Premium App SKUs that included the feature may need a SKU description update and support-led refunds via Discord ([[Discord Bot Monetisation and Growth]]).

## 4. Data, exports and deletion

| Task | Detail |
|---|---|
| **Export format** | Open, documented format (JSON, CSV, Markdown, standard file types). Include everything the feature stored, with timestamps |
| **Self-serve export** | A button or command that works from announcement until removal, and via support for at least 30 days after |
| **Migration tool** | If a replacement exists, one-click migration plus a dry-run preview |
| **Deletion date** | Published in the announcement; actually run it (scheduled job), then log it |
| **Backups** | Feature data in backups expires on the normal rotation; say so in the privacy policy ([[Backups and Disaster Recovery]]) |
| **Third-party processors** | If the feature used a processor (e.g. an AI provider, an email service), remove the integration, close the account or data, and update the sub-processor list ([[GDPR and Data Protection for Small Apps]]) |
| **Privacy policy** | Remove the feature's processing purposes and data categories |

## 5. Messages: templates

### Announcement (email + changelog)

```markdown
Subject: [Product] is retiring <feature> on <date>

Hi <first name or "there">,

You're getting this because you used <feature> in the last 90 days.

**What's changing:** On <removal date> we're removing <feature> from <product>.
**Why:** <one honest sentence: e.g. "It depends on a library that no longer gets security fixes, and keeping it would block the new sync engine.">
**What you can use instead:** <replacement, with a link to a 2-minute guide>, or <outside alternative> if that suits you better.
**Your data:** Export everything from Settings → <path> any time before <removal date>. After <deletion date> we'll delete the data this feature stored.
**If this changes things for you:** <Paid users> Reply to this email and we'll cancel your plan and refund the unused part, no questions asked, until <date ≥ 30 days from now>. <Lifetime users> You can keep using version <x.y> (download link), or reply for a partial refund.

Timeline:
- <date>: hidden for new users (you keep access)
- <date>: read-only
- <date>: removed
- <date>: stored data deleted

Thanks for using <feature>. Questions: reply to this email.
<name>, <product>
```

### In-app warning (on each use)

```text
<Feature> is being retired on <date>. Export your data or try <replacement>. [Export] [Try <replacement>] [Why?]
```

### Where the feature used to be (after removal)

```text
<Feature> was retired on <date>. Your exported data works with <replacement>. Need an export? Contact support by <date>.
```

### Discord command deprecation notice (ephemeral reply)

```text
⚠️ /legacy-stats is being retired on 2027-02-01. Use /stats instead (same data, faster). Details: https://example.com/changelog#legacy-stats
```

Keep removed commands registered for a short period as stubs that explain the change, then unregister them; a command that simply disappears looks like a broken bot.

### API deprecation headers

`Deprecation` is defined in RFC 9745 (2025) and `Sunset` in RFC 8594. Not run — check the RFCs for exact syntax before use.

```http
HTTP/1.1 200 OK
Deprecation: @1767225600
Sunset: Wed, 30 Jun 2027 00:00:00 GMT
Link: <https://example.com/docs/migrate-v2>; rel="deprecation"; type="text/html"
```

## 6. Impact and timetable script

Run on 2026-12-01 with Python 3.15.0 on generated sample data (1,200 users, 6% feature use); output shown. It counts recent users of the feature by plan, flags heavy users, raises the notice period when lifetime or business customers are affected, and prints a dated ladder.

```python
#!/usr/bin/env python3
"""Size the impact of removing one feature and print a deprecation timetable.

Usage:
  python sunset_plan.py usage.csv --feature legacy-export --announce 2027-01-05 --paid-notice-days 90

usage.csv columns: user_id,plan,feature,last_used (YYYY-MM-DD),uses_90d
plan is free | paid | lifetime | business
"""
import argparse
import csv
import datetime as dt
from collections import defaultdict


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--feature", required=True)
    ap.add_argument("--announce", required=True, help="announcement date YYYY-MM-DD")
    ap.add_argument("--paid-notice-days", type=int, default=90)
    ap.add_argument("--free-notice-days", type=int, default=30)
    ap.add_argument("--today", default=None)
    a = ap.parse_args()
    today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()

    active_users = set()
    feature_users = defaultdict(lambda: {"plan": None, "uses": 0, "last": None})
    with open(a.csv, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            last = dt.date.fromisoformat(r["last_used"])
            if (today - last).days <= 90:
                active_users.add(r["user_id"])
            if r["feature"] == a.feature and (today - last).days <= 90:
                u = feature_users[r["user_id"]]
                u["plan"] = r["plan"]
                u["uses"] += int(r["uses_90d"])
                u["last"] = max(u["last"] or last, last)

    by_plan = defaultdict(int)
    heavy = 0
    for u in feature_users.values():
        by_plan[u["plan"]] += 1
        if u["uses"] >= 10:
            heavy += 1

    n_active = len(active_users) or 1
    n_feat = len(feature_users)
    paying = sum(v for k, v in by_plan.items() if k != "free")
    print(f"Active users (90 d): {len(active_users)}")
    print(f"Used '{a.feature}' in 90 d: {n_feat} ({n_feat / n_active:.1%}); heavy (10+ uses): {heavy}")
    for plan in sorted(by_plan):
        print(f"  {plan:<9} {by_plan[plan]}")

    notice = a.paid_notice_days if paying else a.free_notice_days
    if by_plan.get("lifetime") or by_plan.get("business"):
        notice = max(notice, 180)
        print("Lifetime or business users affected: notice raised to 180 days; offer an alternative or partial refund.")

    ann = dt.date.fromisoformat(a.announce)
    steps = [
        ("Announce (changelog, email to affected users, in-app notice)", 0),
        ("Hide from new users / new signups", 0),
        ("In-app warning on every use + export prompt", 14),
        ("Reminder email to remaining users", notice - 30),
        ("Read-only / final reminder", notice - 7),
        ("Remove feature", notice),
        ("Delete stored data for the feature (after export window)", notice + 30),
    ]
    print(f"\nTimetable (notice {notice} days):")
    for label, offset in steps:
        if offset >= 0:
            print(f"  {ann + dt.timedelta(days=offset)}  {label}")


if __name__ == "__main__":
    main()
```

Output (2026-12-01, `--announce 2027-01-05 --today 2026-12-01`):

```text
Active users (90 d): 917
Used 'legacy-export' in 90 d: 44 (4.8%); heavy (10+ uses): 27
  business  1
  free      27
  lifetime  4
  paid      12
Lifetime or business users affected: notice raised to 180 days; offer an alternative or partial refund.

Timetable (notice 180 days):
  2027-01-05  Announce (changelog, email to affected users, in-app notice)
  2027-01-05  Hide from new users / new signups
  2027-01-19  In-app warning on every use + export prompt
  2027-06-04  Reminder email to remaining users
  2027-06-27  Read-only / final reminder
  2027-07-04  Remove feature
  2027-08-03  Delete stored data for the feature (after export window)
```

"Active" here means any event in the last 90 days; adapt the definition to your activation metric. The 180-day rule for lifetime/business users is a cautious default, not a legal minimum.

## 7. Sunsetting by product type

| Product | Special steps |
|---|---|
| **SaaS / web app** | Remove from pricing page and plan comparison on day 0; update the API, webhooks and docs; check Zapier/Make integrations that call it |
| **Discord bot** | Stub command with a notice, then unregister with the next global command sync; update the help command, website and top.gg listing; tell server admins in the support server; for Premium SKUs, update the description |
| **Roblox game** | Announce in-game and in the community (group shout, Discord); never delete owned paid items, convert them; for game passes tied to the removed mode, give an equivalent perk; update the game page and thumbnails ([[Thumbnails, Icons and the Game Page]]) |
| **Desktop tool** | Older versions keep working offline; say which last version contains the feature; update the store listing; if the feature called your server, keep a minimal endpoint returning a clear "retired" response so old versions don't crash |
| **Mobile app** | Update store screenshots and description; old app versions may call removed endpoints for months, so return a graceful error, and consider a minimum-version prompt |
| **Browser extension** | Remove permissions the feature needed in the same release (users see fewer permission warnings); update listing and privacy disclosures |
| **CLI / library** | Deprecation warning on use for at least one minor release, removal in the next major (SemVer; [[Versioning, Changelogs and Release Notes]]) |

## 8. Measuring the outcome

| Metric | Window | Healthy result |
|---|---|---|
| Churn among affected users vs others | 60 days after removal | Within a few points of baseline |
| Refund/cancellation requests citing the change | Notice period | Small, handled within 2 days |
| Support tickets about the feature | Before vs after | Fall to near zero after removal |
| Maintenance hours saved | 3 months | Matches the worksheet estimate |
| Adoption of the replacement | 30–90 days | Most affected users migrated |
| Public reaction | Announcement week | Questions, not outrage; answer every one |

Record the result in the decision log and in the monthly review ([[Weekly and Monthly Review Template]]).

## What great looks like

- [ ] A decision record with usage, paying-user counts, costs and alternatives considered.
- [ ] Affected heavy and paying users were contacted (or interviewed) before the public announcement.
- [ ] The announcement says what, why, when, the replacement, data handling and remedies, and goes by email to affected users.
- [ ] Notice periods match the audience (free, subscriber, lifetime, business, API).
- [ ] An export in an open format works from day 0 until after removal.
- [ ] Sales pages, listings and screenshots stopped claiming the feature on day 0.
- [ ] Paying consumers could cancel free with a pro-rata refund for at least 30 days after notice.
- [ ] Each ladder step is behind a flag and dated in the roadmap.
- [ ] Stored data is deleted on the published date, and processors/privacy policy are updated.
- [ ] Code, flags, docs, tests and permissions for the feature are removed in the next release.
- [ ] Churn and support were measured after removal and logged.

## Worked example 1: a B2B SaaS removes its Trello integration

**Context.** A web-based project-reporting SaaS (~400 paying workspaces, monthly and annual plans) has a Trello import. A planned move to a new data model would need the import rewritten; it's used by 11 workspaces in the last 90 days, 9 of them paying, 2 on annual plans, and 1 business customer on a signed order form.

**Decision.** Rewrite cost ~30 hours plus ~2 hours/month upkeep; replacement exists (CSV import, plus Trello's own CSV export). Decision: deprecate with 90 days' notice; 180 days for the business customer per their order form, which promises "material changes with 6 months' notice".

**Before announcing.** Calls with three heaviest workspaces: two use the import only once at onboarding (fine with CSV), one syncs weekly (needs a workaround). For that one, a small script using the public API is offered as a free migration aid.

**Ladder.**
- Day 0 (2027-01-11): changelog, email to admins of the 11 workspaces, banner in the integration settings; integration hidden for new workspaces; removed from the pricing page's feature list.
- Day 14: modal on each import with CSV guide.
- Day 60: reminder to the 6 workspaces still using it.
- Day 83: read-only (past imports viewable).
- Day 90 (2027-04-11): removed for all except the business customer (flag on by org id until day 180).
- Day 120: imported raw Trello payloads deleted; sub-processor list unchanged (Trello was a source, not a processor; OAuth tokens revoked and deleted).

**Law check.** UK and EU workspaces include some sole traders (consumers in some countries' eyes): annual-plan users got the pro-rata refund offer; one EU user took it. US: removed from all marketing claims on day 0; terms already contained a modification clause.

**Outcome.** One cancellation, two support threads, 30 hours of rewrite avoided, the new data model shipped a month earlier.

## Worked example 2: a Windows tray tool drops a legacy capture mode for lifetime-licence holders

**Context.** A screenshot tray tool sold at £19 / $24 / €22 one-time with "lifetime updates", plus a yearly plan. A GDI-based legacy capture mode exists for very old graphics drivers; it's 1,200 lines of fragile code, blocks the move to Windows.Graphics.Capture-only, and causes 30% of crash reports. Telemetry (opt-in, so an undercount) shows 2.1% of active installs use it, mostly on old hardware.

**Decision.** Remove in version 4.0, keep version 3.9 available permanently for download with the feature, signed and working offline, and say so.

**Ladder.**
- 3.8 (announcement release): settings page shows "Legacy capture will be removed in 4.0 (expected 2027-06). Version 3.9 will stay available for download." Changelog and email to customers who opted in to product emails; a notice on the download page.
- 3.9: warning on each use; diagnostic tool that tells users whether their system can use the modern capture method.
- 4.0: feature removed; installs that relied on it see a one-time dialog: "Your PC needs legacy capture. Version 3.9 keeps it; download it here. Your licence works with both."

**Law check.**
- UK: the product was sold with "lifetime updates", not "lifetime support for legacy capture"; keeping 3.9 available and working means the content bought still matches its description. Terms already said future updates may change or remove features.
- EU: version 3.9 stays available at no extra cost, which is the Art. 19(4) route (no termination right arises when the consumer can keep the unmodified content at no extra cost).
- US: the pricing page never advertised legacy capture; no sales claims to change. A partial refund offered on request anyway (two people asked; both refunded £8 / $10 / €9).

**Outcome.** Crash reports fell by 28% after 4.0; three support emails; zero chargebacks. The removal is noted in [[Post-Launch Updates and Pricing Changes]] style in the 4.0 release notes.

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Deciding by total usage percentage only | Misses paying, heavy and business users | Break down by plan and intensity |
| Removing the feature and the sales claims on different days | New buyers buy something that's going away | Remove claims on announcement day |
| In-app banner as the only notice to paying users | Not a durable medium (EU); weak evidence elsewhere | Email plus in-app |
| No export, or export only after complaints | Data lock-in; GDPR portability issues | Export from day 0 |
| Deleting data on removal day | Users who noticed late lose data | Separate deletion date after an export window |
| Unregistering a Discord command instantly | Looks like a broken bot | Stub with notice, then unregister |
| Breaking old desktop/mobile versions by deleting endpoints | Crashes for users who never updated | Graceful "retired" responses |
| Writing "due to low demand" when the real reason is cost | Users see through it | One honest reason |
| Promising "no changes ever" in a lifetime deal | Impossible to keep | Promise updates and a notice process, not frozen features |
| Forgetting permissions and privacy disclosures | Stale data-use claims | Remove permissions and update disclosures in the same release |

## FAQ

**Do I need to refund everyone?**
No. Offer remedies to those who say the change matters, with an easy route. In the EU, consumers whose access is negatively affected (more than minor) can terminate free within 30 days and get a pro-rata refund for the unused period, unless they can keep the unmodified version at no extra cost.

**How do I tell users without an email address (anonymous desktop or extension users)?**
In-app notices on each launch and on each use, the changelog, the download page and the store listing. Keep the old version available.

**Can I remove a feature from the free tier only?**
Yes; that's usually low risk legally. Give 30 days and avoid making it feel like a bait-and-switch ([[Free vs Pro Feature Splits]]).

**What if the feature is broken and I can't wait 90 days?**
Disable it now (kill switch), tell users why, give the export immediately, and offer remedies. Notice periods assume you have a choice.

**Should I let users vote on the removal?**
No vote, but do ask affected heavy users before deciding. Votes create the expectation that the result is binding.

**Roblox players paid Robux for a game pass tied to a mode I'm removing. What now?**
Convert it into an equivalent perk in the remaining game and say so. Keep the pass ownership check so their purchase is still recognised.

**How long should an API deprecation run?**
6–12 months for public APIs, longer for paying B2B integrations; follow any period promised in your API terms ([[Designing APIs and SDKs]]).

## Pitfalls

- **Silent removal.** Fix: always announce, even for small features; trust is cheaper to keep than to rebuild.
- **Long ladders that never end.** Fix: dated steps in the roadmap; remove on the date unless something new comes up.
- **Removing then re-adding.** Fix: interview heavy users first; the decision record shows why.
- **Leaving the feature in marketing.** Fix: a "claims sweep" checklist (site, listings, screenshots, comparison pages, docs, videos).
- **Old clients crashing.** Fix: graceful endpoints, minimum-version checks.
- **Forgetting B2B contract terms.** Fix: check order forms and MSAs before announcing.

## Unverified / changes fast

- UK DMCC Act subscription-contract regime start date (reported January to spring 2027; still conflicting as of 2026-12-01).
- RFC 9745 (`Deprecation` header) publication details: from general knowledge (published 2025); check the RFC before relying on header syntax.
- The 180-day default for lifetime/business users is a cautious convention, not a legal requirement in any of the three regions.
- National implementations of Art. 19 DCD vary slightly; check the buyer's country for large customer bases.

## Real-world references

- Directive (EU) 2019/770, Article 19 (modification of digital content or service) — conditions, 30-day termination right and the keep-unmodified exception.
- Consumer Rights Act 2015 (UK), ss. 33–47 and Schedule 2 (indicative list of terms that may be unfair).
- FTC Act s.5 and FTC guidance on deceptive claims.
- Google's long history of product and feature retirements (e.g. Stadia closure with refunds, 2023-01-18) and Spotify's Car Thing shutdown (2024-12-09, refunds offered after complaints) — examples of how removals of paid features land with customers.
- RFC 8594 (`Sunset` header) and RFC 9745 (`Deprecation` header).
- More cases: [[Postmortems - Game Launches, Live Ops and Economy Failures]].

## Sources

- legislation.gov.uk/eudr/2019/770/article/19 — text of Art. 19 DCD (conditions, durable-medium notice, 30-day termination, Art. 19(4) exception); checked 2026-12-01 via search summary.
- Consumer Rights Act 2015 and Schedule 2 — general knowledge, not re-fetched this session.
- Impact script: run 2026-12-01 (Python 3.15.0) on generated sample data.
- Stadia and Car Thing dates — general knowledge, not re-checked this session.

## Related

- [[Finishing, Shipping and Killing Projects]] · [[Post-Launch Updates and Pricing Changes]] · [[Legal and Ops for Indie Software]]
- [[Feature Flags and Kill Switches as a Release Process]] · [[Technical Debt Budgeting and Refactoring Plans for Solo Products]] · [[Platform Risk - Surviving API, Policy and Store Changes]]
- [[Customer Research After Launch - Research Ops for One Person]] · [[Product Metrics for Solo Builders]] · [[Versioning, Changelogs and Release Notes]]
- [[GDPR and Data Protection for Small Apps]] · [[Designing APIs and SDKs]] · [[Free vs Pro Feature Splits]]
- [[Product & Process MOC]]
