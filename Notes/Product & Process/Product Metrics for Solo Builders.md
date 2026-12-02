---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, metrics]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "The few product numbers a solo builder should track and how to define them: North Star, the AARRR funnel, activation and the aha moment, retention cohorts (D1/D7/D30, week-4), churn, NPS, the Sean Ellis PMF survey and simple revenue metrics, with formulas, a worked example and small-number caveats."
use-when: ["deciding what to measure in a new app or game", "defining activation or retention for a product", "running an NPS or product-market-fit survey", "reading metrics with only a few dozen users", "filling the monthly review's numbers table"]
level: intermediate
---

# Product Metrics for Solo Builders

> [!summary] TL;DR
> - Track **one North Star** (the number that best shows users getting value) plus **activation, retention and revenue**. Everything else is optional.
> - **Activation** = % of new users who reach the core job (the "aha moment") early. Define it as one observable event.
> - **Retention** by **cohort** (users who started in the same week): D1/D7/D30 for apps and games, week-4 for weekly-use tools. A flattening curve matters more than any single number.
> - **NPS** = % promoters (9–10) − % detractors (0–6), range −100 to +100. **PMF survey**: 40%+ "very disappointed" is the commonly cited bar.
> - With under ~100 users, read numbers as **direction, not truth**; talk to users and use the follow-up text.

## Use this note when
- You're adding analytics or a survey to a new product.
- The monthly review asks for numbers and you're not sure which.
- You're trying to tell if the product is working.

Read something else if: event tracking, crash reporting and A/B tests in code → [[Analytics Crash Reporting and Experiments]]; paid desktop app numbers (trials, licences, refunds) → [[Analytics and Metrics for a Paid Desktop App]]; game engagement benchmarks → [[Engagement Metrics and Benchmarks]]; retention mechanics to improve the numbers → [[Retention Mechanics That Work]].

## 1. North Star metric

One number that rises when users get real value and the business grows.

| Product | Good North Star | Bad North Star |
|---|---|---|
| Screenshot tool | Screenshots marked up and shared per week | Downloads |
| Habit-tracker app | Weekly users who tick ≥ 3 habits | Accounts created |
| Discord bot | Weekly active servers where the bot took ≥ 1 action | Servers invited |
| Deck tracker | Decks edited per week | Page views |
| Roblox simulator | Average playtime per daily user, or D7 retention | Visits |
| Obsidian plugin | Weekly active vaults using the command | Stars on GitHub |

Pick one, write its definition in the spec's success metric ([[One-Page Spec Template]]), and keep it for at least a quarter.

## 2. The AARRR funnel ("pirate metrics")

Dave McClure's AARRR framework splits the journey into five stages.

| Stage | Question | Solo metric | Example definition |
|---|---|---|---|
| **Acquisition** | Do people find it? | Visitors / installs per week, by source | Store page views, itch.io downloads |
| **Activation** | Do they get the core value fast? | Activation rate | % of installs that share a first capture within 24 h |
| **Retention** | Do they come back? | Week-4 retention, D7 | % of a week's new users active in week 4 |
| **Revenue** | Do they pay? | Free→paid conversion, revenue | % of active users who buy Pro within 30 days |
| **Referral** | Do they tell others? | Invites, NPS | Shares, "how did you hear about us" answers |

Fix the funnel **from the top of the first leak**: if activation is 20%, more acquisition just pours water into a leaky bucket.

## 3. Activation and the aha moment

The **aha moment** is when a new user first feels the core value. Activation is reaching it, measured as one event.

```markdown
## Activation definition — <product>
Aha moment (in words): "I pressed one key, drew an arrow and pasted it into chat."
Event: capture_shared at least once
Window: within 24 h of first launch
Activation rate = activated new users ÷ new users that week
Current: __%   Target: __%
Biggest drop-off step: __
```

Improve activation by removing steps before the aha moment: defaults that work, sample data, importing existing settings, a 3-step first-run checklist ([[First-Time User Experience]], [[Onboarding Patterns That Work]]).

## 4. Retention and cohorts

A **cohort** is the group of users who started in the same period. Retention for day N = % of the cohort active on day N.

```text
D1 retention  = users active on day 1 after first use ÷ cohort size
D7 retention  = users active on day 7 ÷ cohort size
D30 retention = users active on day 30 ÷ cohort size
Week-4 retention = users active in week 4 ÷ cohort size
```

**Cohort table (worked example, habit-tracker app, weekly cohorts):**

| Cohort (start week) | Users | Week 1 | Week 2 | Week 3 | Week 4 |
|---|---|---|---|---|---|
| 2026-W44 | 120 | 100% | 52% | 41% | 38% |
| 2026-W45 | 95 | 100% | 55% | 44% | 40% |
| 2026-W46 (after onboarding fix) | 140 | 100% | 63% | 51% | — |

Read it: the curve **flattens** around 38–40% — those users have kept it. The onboarding fix lifted week 2 from ~52% to 63%. A curve that keeps falling to zero means the product isn't sticking.

Which window to use:

| Product use pattern | Use |
|---|---|
| Daily (games, launchers) | D1, D7, D30 |
| Weekly (planners, trackers) | Week-1 to week-4 |
| Background utility (runs in tray) | "Still installed and running" weekly; uninstall rate |
| Occasional (file converter) | Repeat use within 30/90 days |

Game benchmarks vary by genre and platform; see [[Engagement Metrics and Benchmarks]] rather than trusting a single number.

### Churn
- **User churn** (subscriptions) = customers lost in the period ÷ customers at start.
- For one-time purchases, track **refund rate** and **uninstall rate** instead.
- Always pair churn numbers with reasons from the uninstall survey ([[User Feedback Loops and Building in Public]]).

## 5. NPS (Net Promoter Score)

Question: "How likely are you to recommend <product> to a friend or colleague?" (0–10).

| Score | Group |
|---|---|
| 9–10 | Promoters |
| 7–8 | Passives |
| 0–6 | Detractors |

**NPS = % promoters − % detractors**, from −100 to +100. Worked example: 40 responses — 18 promoters (45%), 14 passives, 8 detractors (20%) → NPS = 45 − 20 = **25**.

Caveats for a small product: with 40 responses, two people changing their answer moves NPS by 5 points. Always ask "What's the main reason for your score?" — the reasons are the useful part. NPS is a registered trademark of Bain & Company, Fred Reichheld and Satmetrix.

## 6. Product-market-fit survey (Sean Ellis)

Question: "How would you feel if you could no longer use <product>?" — very disappointed / somewhat disappointed / not disappointed (/ no longer use it).

- Commonly cited benchmark: **40%+ "very disappointed"** suggests product-market fit; Ellis derived it from benchmarking many startups (a correlation, not a law).
- Some practitioners treat 25–40% as "promising".
- Ask only people who've used the product recently (e.g. at least twice in the last two weeks). Sources suggest a few dozen responses (around 40+) before trusting the percentage.
- Superhuman famously used it to segment users: build for the "very disappointed" group's main benefit, and fix what holds back the "somewhat disappointed" group who share that benefit.

## 7. Revenue metrics (keep it simple)

| Model | Metrics | Formula |
|---|---|---|
| One-time purchase | Sales, conversion, refund rate | conversion = buyers ÷ trial or free users in the period |
| Subscription | MRR, churn, ARPU | MRR = sum of monthly subscription revenue; ARPU = revenue ÷ active users |
| Free + Pro | Free→paid conversion | Pro buyers ÷ active free users |
| Roblox | Robux per daily user, conversion to first purchase | See [[Monetisation]] |

**Simple LTV** (subscriptions, rough): ARPU per month ÷ monthly churn rate. Treat as a ballpark; with small numbers it swings wildly. Pricing decisions: [[Pricing Models for Desktop Utilities]], [[Free vs Pro Feature Splits]].

## 8. Collecting the numbers (privacy first)

- Count **events**, not people's content. Never log passwords, message or file contents, file names or keystrokes.
- **Opt-in** analytics for desktop apps is the safe default in the UK and EU, and builds trust everywhere (several US states, such as California, also have privacy laws) ([[GDPR and Data Protection for Small Apps]]).
- No analytics at all is a valid choice for a privacy app: use store data, licence activations, surveys and update-check counts instead ([[Accessibility and UX of Security Apps]]).
- Minimum event set: `app_started`, `first_run_completed`, `<core_job>_done`, `upgrade_clicked`, `purchase_completed`, `error_shown` (with error code only).
- Tools: [[Analytics Crash Reporting and Experiments]].

## Monthly metrics block (copy into the monthly review)

```markdown
| Metric | Definition | This month | Last month |
|---|---|---|---|
| North Star | <definition> | | |
| New users | first app_started | | |
| Activation rate | <event> within 24 h | | |
| Week-4 retention | cohort from 4 weeks ago | | |
| Free→paid | buyers ÷ active free | | |
| Revenue (net) | after fees and refunds | | |
| Refund rate | refunds ÷ sales | | |
| NPS / PMF % | last survey, n = __ | | |
```

## 9. Reading small numbers honestly

A rate from a small group has a wide uncertainty band. The 95% **Wilson interval** for a measured 20% rate shows how wide:

| Sample size (n) | Measured | 95% range (Wilson, rounded) |
|---|---|---|
| 30 | 6 of 30 = 20% | 9.5% – 37% |
| 100 | 20 of 100 = 20% | 13% – 29% |
| 400 | 80 of 400 = 20% | 16% – 24% |
| 1,000 | 200 of 1,000 = 20% | 18% – 23% |

Rules that follow:
- Under ~100 per group, only **big** changes (roughly a doubling or halving) are real signals.
- **Zero events in n tries:** the "rule of three" says the true rate is probably below **3 ÷ n** (e.g. 0 refunds in 60 sales → likely under 5%).
- Compare cohorts of similar size and season; a launch-week cohort behaves differently from a quiet week.
- When in doubt, lengthen the window (monthly cohorts instead of weekly) rather than over-reading noise.

Formula for a spreadsheet (z = 1.96 for 95%):

```text
p = successes / n
centre = (p + z^2/(2n)) / (1 + z^2/n)
half   = z * SQRT(p*(1-p)/n + z^2/(4n^2)) / (1 + z^2/n)
range  = centre ± half
```

For tests between two versions, see [[Pricing Experiments and A-B Tests for a Solo Product]].

## 10. Metrics without telemetry

Privacy-first products (security apps especially) can still measure the basics without tracking users.

| Need | Privacy-friendly source | Caveat |
|---|---|---|
| Active installs | Count of daily update checks (no ID, just version + OS) | Counts machines, not people; double-counts restarts unless deduped by day |
| Activation | Licence activations ÷ downloads; first-run survey "Did it work?" | Only paying or answering users |
| Retention | Update checks by version over time; licence re-activations on new PCs | Coarse, but trend-readable |
| Satisfaction | In-app NPS/PMF prompt after 14 days, opt-in | Small samples |
| Churn reasons | Uninstall survey page opened by the uninstaller | 5–15% answer rate is typical (**unverified**) |
| Revenue | Payment provider dashboard | Exact |

Write what you collect into the privacy policy in plain words, and never attach IDs that let you link checks to a person unless the user opted in ([[GDPR and Data Protection for Small Apps]]).

## 11. Roblox game metrics

Roblox's Creator Analytics dashboard gives most of what you need; names and charts change, so check the dashboard itself (**unverified** for late 2026).

| Metric | Why it matters | Rough use |
|---|---|---|
| **D1 / D7 / D30 retention** | Main signal of a fun loop and the algorithm's interest | Compare with your own past games and genre benchmarks ([[Engagement Metrics and Benchmarks]]) |
| **Average session time / playtime per DAU** | Engagement; feeds discovery | Rising after an update = good |
| **Conversion to first purchase (payer rate)** | Monetisation health | Low = shop UX or value problem |
| **ARPDAU / revenue per visit** | Revenue per player per day | Compare updates, not games |
| **Funnel events** (custom) | Where new players drop in the first 5 minutes | Log tutorial steps with the analytics service's funnel events |
| **Thumbnail/icon click-through** | Discovery conversion | A/B test thumbnails where the platform allows |

See [[Analytics, Live Ops and Events]] for event logging and [[Discovery and the Algorithm]] for which numbers feed recommendations.

## 12. Metrics by product type

The North Star and activation event differ per product. Starting points:

| Product | North Star (example) | Activation event | Retention unit | Quality guardrail |
|---|---|---|---|---|
| Desktop utility | Weekly active users who triggered the core action | First successful core action (e.g. first profile applied) | Week-4 active | Crash-free sessions |
| Mobile app | Weekly users completing the core job | Core job done in first session | D1 / D7 / D30 | Crash-free users, store rating |
| Web app / SaaS | Weekly active accounts doing the core job | Aha event within 24 h of sign-up | Week-4 / month-2 accounts | Error rate, p95 latency |
| Discord bot | Weekly active servers (≥ N commands/week) | First command used by someone other than the inviter | Servers still active after 4 weeks | Command error rate, uptime |
| Browser extension | Weekly active users | First time the core feature runs | Week-4 active; uninstall rate | Errors in the service worker |
| CLI / dev tool | Weekly successful runs (if opt-in telemetry) or downloads per release | First successful run | Repeat downloads, issues from repeat users | Failed-run rate |
| Roblox game | Daily active users × average playtime | Reaches the first reward / finishes tutorial | D1 / D7 | Server errors, data-loss reports, fps on mobile |
| Indie game (premium) | Players who finish the first hour | Finishes tutorial/first level | Sessions per owner in week 1 | Crash rate, refund rate |

For a Discord bot, "servers joined" is a vanity number: count servers where members other than the inviter use commands. For a Roblox game, visits are a vanity number: retention and playtime decide discovery ([[Discovery and the Algorithm]]).

## 13. Tracking plan (the spec for analytics)

Write a tracking plan before adding any analytics code. It doubles as a brief an AI agent can implement and test.

```markdown
## Tracking plan — <product> — v1 (2026-12-01)
Principles: opt-in where required; no personal data in event properties; IDs are random install IDs.
| Event | When it fires (exact) | Properties (type) | Answers which question |
|---|---|---|---|
| app_started | Process start, once | version (str), os (str) | Active users, version spread |
| core_action_done | After the core action succeeds | duration_ms (int) | Activation, North Star |
| onboarding_step | Each onboarding screen shown | step (int 1–4) | Where new users drop |
| error_shown | An error message is displayed | code (str) | Top user-visible errors |
| upgrade_clicked | Paywall button pressed | placement (str) | Paywall placement test |
Naming: object_action, snake_case, past tense. Max 15 events in v1.
Retention: computed from app_started per install ID per day.
Verification: unit test asserts each event fires once with the listed properties; no other properties.
```

Rules that keep it honest:
- **Every event answers a written question.** If no decision would change, don't track it.
- **No free text properties** — they collect personal data by accident.
- **Version every plan**; rename events only with a migration note, or charts break silently.
- Privacy and consent rules by region: [[Web Analytics, Privacy and Cookie Consent]], [[GDPR and Data Protection for Small Apps]].

## 14. Cohort retention from a raw event export (script)

When a dashboard doesn't give cohorts (or you run your own events table), this script builds a weekly cohort table from a CSV of `user_id,date` rows (one row per active day).

```python
# cohorts.py — weekly cohort retention table from a CSV of activity events.
# Input CSV columns: user_id,date   (one row per active day; date = YYYY-MM-DD)
# Usage: python cohorts.py events.csv
import csv
import sys
from collections import defaultdict
from datetime import date

def week_index(d: date, origin: date) -> int:
    return (d - origin).days // 7

def main(path: str) -> None:
    days_by_user: dict[str, set[date]] = defaultdict(set)
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            days_by_user[row["user_id"]].add(date.fromisoformat(row["date"]))
    if not days_by_user:
        sys.exit("no rows")
    origin = min(min(ds) for ds in days_by_user.values())
    as_of = max(max(ds) for ds in days_by_user.values())  # last day with data
    cohorts: dict[int, list[tuple[date, set[int]]]] = defaultdict(list)
    for ds in days_by_user.values():
        first = min(ds)
        start_week = week_index(first, origin)
        active_weeks = {(d - first).days // 7 for d in ds}  # weeks since the user's own start
        cohorts[start_week].append((first, active_weeks))
    max_w = max(max(w) for c in cohorts.values() for _, w in c)
    print("cohort  users  " + "  ".join(f"W{w:<3}" for w in range(max_w + 1)))
    for cw in sorted(cohorts):
        users = cohorts[cw]
        n = len(users)
        cells = []
        for w in range(max_w + 1):
            # only count users whose week w has fully elapsed, so recent cohorts aren't understated
            eligible = [aw for first, aw in users if (as_of - first).days >= 7 * w + 6]
            if not eligible:
                cells.append("   - ")
                continue
            k = sum(1 for aw in eligible if w in aw)
            cells.append(f"{100 * k / len(eligible):4.0f}%")
        print(f"W{cw:<5} {n:5}  " + " ".join(cells))

if __name__ == "__main__":
    main(sys.argv[1])
```

Run 2026-12-01 with Python 3.15 on 60 synthetic users:

```text
cohort  users  W0    W1    W2    W3
W0        19   100%   68%   53%   69%
W1        25   100%   76%   55%    -
W2        16   100%   69%    -     -
```

Two lessons from that output. The first version of the script divided by the whole cohort even when some users hadn't reached week 3 yet, which made the newest cohorts look far worse — always exclude users whose week hasn't finished. And the W0 cohort's week-3 value went *up* (53% → 69%) because only a few users had reached week 3: with small cohorts, read the curve's shape, not single cells.

## 15. What great looks like (metrics set-up)

- [ ] One North Star, one activation event, one retention measure, written down with exact definitions.
- [ ] A tracking plan with ≤ 15 events, each tied to a question.
- [ ] Consent and privacy handled per region before the first event ships.
- [ ] Quality guardrails (crash-free, error rate) tracked next to growth numbers.
- [ ] Raw counts shown beside every percentage; n < 30 flagged.
- [ ] Monthly metrics block filled from sources, not memory.
- [ ] Each metric has a decision attached ("if activation < 40%, next bet is onboarding").

## 16. Common AI mistakes with metrics

| Mistake | Fix |
|---|---|
| Adds an analytics SDK with 50 auto-captured events | Tracking plan first; only listed events; auto-capture off |
| Puts emails, usernames or file paths in event properties | "No personal data or free text in properties"; a test that checks property keys |
| Reports percentages on tiny samples as findings | "Raw counts + interval; flag n < 30" (section 9) |
| Counts installs or server joins as success | Use activation and retention definitions from section 12 |
| Changes an event name during a refactor | Event names are a public contract; rename only with a plan update |
| Computes retention including users who haven't reached that week | Use the eligibility rule in section 14 |

## Decision guide

| You see | Likely problem | Look at |
|---|---|---|
| Many installs, low activation | Setup too hard, unclear value | First run, empty states |
| Good activation, retention falls to 0 | Core job not valuable enough, or one-off need | Interviews; PMF survey |
| Good retention, few buyers | Pricing, paywall, value split | [[Paywalls and Upgrade Prompts in Desktop Apps]] |
| Buyers, many refunds | Expectations vs reality | Store page honesty, bugs |
| Everything flat | Not enough users to read | Acquisition first; talk to users |
| A metric moved 5 points with n < 100 | Probably noise | Section 9; wait a month |
| Roblox D1 low but session time fine | First minutes confusing | Tutorial funnel events |

## Worked example

**InkShot (a hypothetical paid screenshot-and-annotate tool for Windows) — metrics set-up and November 2026 read-out.**

**Event schema (opt-in analytics; about 38% of users opted in):**

```text
app_started            {version, os_build}
first_run_completed    {seconds_to_complete}
first_capture_taken    {source: hotkey | tray | onboarding}
capture_shared         {target: clipboard | file | link}    ← activation + North Star
upgrade_clicked        {placement: settings | limit_dialog}
purchase_completed     {plan: lifetime}                     (from payment webhook, not the app)
error_shown            {code}                               (code only, no text)
```

No image contents, window titles, file paths or hardware IDs are sent; display scaling is sent as one of `100 | 125 | 150 | 175 | 200+`.

**Definitions written in the spec:**
- North Star: screenshots marked up and shared per week (`capture_shared`).
- Activation: ≥ 1 `capture_shared` within 24 h of first launch.
- Retention: weekly cohort, "app_started in week N".

**Funnel, November (opted-in users only, n = 532 new):**

| Step | Users | Rate | Note |
|---|---|---|---|
| Installed (first app_started) | 532 | 100% | |
| First run completed | 470 | 88% | |
| First capture taken | 351 | 66% | Biggest drop: 119 people never take a capture |
| Capture shared in 24 h (activated) | 271 | **51%** | Wilson range ~47–55% |
| Upgrade clicked (30 days) | 98 | 18% | |
| Purchase (payment provider, all users) | 61 of 1,400 new installs | 4.4% | |

**Retention (weekly cohorts, opted-in):**

| Cohort | Users | W1 | W2 | W3 | W4 |
|---|---|---|---|---|---|
| 2026-W44 | 118 | 100% | 58% | 47% | 44% |
| 2026-W45 | 131 | 100% | 61% | 49% | 46% |
| 2026-W46 | 140 | 100% | 64% | 52% | — |

**PMF survey (in-app, after 14 days, n = 47):** very disappointed 45%, somewhat 34%, not 21%. Main benefit named by the "very disappointed": "don't have to open an editor". Holding back "somewhat": scrolling capture.

**Monthly block:**

| Metric | Definition | Nov | Oct |
|---|---|---|---|
| North Star | captures shared / week (opted-in) | 3,920 | 3,100 |
| New users | first app_started (all, from update checks) | 1,400 | 1,150 |
| Activation rate | capture shared within 24 h | 51% | 47% |
| Week-4 retention | W44 cohort | 44% | 41% |
| Free→paid | purchases ÷ new installs | 4.4% | 4.0% |
| Revenue (net) | after fees, VAT/sales tax and refunds | $630 | $510 |
| Refund rate | refunds ÷ sales | 3% (2 of 61) | 4% |
| PMF % | very disappointed, n = 47 | 45% | — |

**Reading:** activation's change (47% → 51%) is inside the noise band, so don't celebrate yet. The real leak is "never takes a capture" (34% of installs) → next month's onboarding card: a first-run "Press Print Screen now" prompt. Scrolling capture (top "somewhat disappointed" blocker) is already on the board ([[Prioritisation Frameworks]]).

### Worked example 2 — Discord bot metrics (QuestBoard)

Definitions written 2026-12-01:
- **North Star:** weekly active servers = servers where ≥ 3 different members ran a command in the last 7 days.
- **Activation:** within 48 h of install, a member other than the inviter completes a quest.
- **Retention:** % of servers active in week 4 after install.
- **Guardrails:** command error rate < 1%; uptime ≥ 99.5% monthly.

Data comes from the bot's own database (one row per command: server id, hashed member id, command, success, timestamp), not from message content — no privileged intents needed ([[Discord Bot Security, Permissions and Abuse Prevention]]). The cohort script above runs on an export where `user_id` is the server id.

Month one: 22 servers installed, 9 activated (41%), 6 active in week 4. The raw counts were what got reported in the monthly review — "6 of 22" — and the next bet (quest templates) was chosen because 5 of the 6 retained servers had created custom quests by hand.

## Pitfalls
- **Vanity metrics**: downloads, followers, stars. They don't show value.
- **Changing definitions** mid-quarter; trends become meaningless.
- **Precision theatre with 30 users.** One person = 3%.
- **Tracking everything** "in case". It costs privacy and attention.
- **Averages hiding cohorts**: a new marketing push can make retention look worse just by adding new users.
- **No qualitative pair**: numbers say what, users say why.

- **No tracking plan.** Events added ad hoc can't answer questions later. Write the plan first.
- **Incomplete-cohort maths.** Recent cohorts look terrible if you divide by users who haven't reached that week yet.

## Checklist
- [ ] North Star defined in the spec
- [ ] Activation event defined and tracked
- [ ] Retention by weekly cohort
- [ ] Uninstall/cancel survey live
- [ ] NPS or PMF survey scheduled (quarterly)
- [ ] Analytics opt-in and privacy policy updated
- [ ] Small-number ranges checked before acting on a change
- [ ] Event schema written down (names, properties, what's never sent)

## FAQ

**Which three numbers should I track first?**
Activation rate, week-4 (or D7) retention by cohort, and net revenue. Add a North Star once you know which user action best shows value.

**Do I need analytics in a paid desktop app at all?**
Not strictly — update-check counts, licence activations, payment data and surveys get you far. Opt-in event analytics helps find onboarding leaks; if you add it, keep it minimal and documented.

**What's a good retention number for a utility?**
There's no universal benchmark; the shape matters more. A curve that flattens (for example around 35–45% by week 4 for a tray utility) means a kept core; one that keeps falling means the product isn't sticking. Compare with your own previous cohorts ([[Measuring Retention for Desktop Utilities]]).

**How many survey responses do I need for NPS or the PMF survey?**
Around 40 before trusting the headline percentage, and even then the range is wide. With fewer, read the free-text reasons and treat the number as a direction.

**Is NPS worth asking?**
It's a cheap trend signal and the "why" answers are useful. Don't treat small changes as meaningful, and don't interrupt users with it more than quarterly.

**How do I measure a Roblox game?**
Use Creator Analytics for retention, playtime and revenue, and add custom funnel events for the first five minutes. Judge updates by D1/D7 and playtime changes, not visits.

**Can I compare my numbers with other apps' published benchmarks?**
Loosely. Benchmarks mix genres, platforms and years, and many are vendor marketing. Your own cohort-over-cohort trend is the comparison that counts.

## Unverified / changes fast
- PMF thresholds (40%, 25–40% band) and sample-size guidance come from secondary sources.
- Retention benchmarks vary by genre, platform and year; don't copy a single number.
- Roblox Creator Analytics metric names and dashboards change; check the live dashboard.
- Uninstall-survey answer rate (5–15%) is a rough impression, not a measured figure.

- The North Star and activation examples per product type are suggestions, not industry standards.

## Real-world references
- [[Engagement Metrics and Benchmarks]] — game and app benchmark ranges with caveats.
- [[Indie Desktop App Case Studies]] — real revenue and conversion numbers shared by small app makers.
- [[Analytics and Metrics for a Paid Desktop App]] — the selling-side metric set (trials, licences, refunds).
- [[Numbers Every Developer Should Know]] — Build Kit: reference numbers, including rates and sizes.
- [[Performance Budgets and Measurement Recipes]] — Build Kit: measuring crash-free and performance numbers.
- Superhuman PMF engine (First Round Review) — https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/
- Evan Miller, "How Not To Run an A/B Test" — https://www.evanmiller.org/how-not-to-run-an-ab-test.html (small-sample and peeking traps).
- Roblox Creator Docs, analytics — https://create.roblox.com/docs/production/analytics

## Sources
- https://nps.bain.com/about/measuring-your-net-promoter-score/ — NPS groups and formula (checked 2026-11)
- https://www.bain.com/insights/introducing-the-net-promoter-system-loyalty-insights — NPS system
- https://www.surveymonkey.com/mp/net-promoter-score-definition-formula/ — NPS range −100 to +100, trademark note
- https://review.firstround.com/how-superhuman-built-an-engine-to-find-product-market-fit/ — Sean Ellis question and segmentation (checked 2026-11)
- https://www.crv.com/content/product-market-fit-survey — PMF survey and 40% benchmark
- AARRR attributed to Dave McClure (2007) from general knowledge; not re-fetched.
- Wilson score interval values in section 9 calculated for this note (standard formula, z = 1.96).

- `cohorts.py` in section 14 was written and run for this note on 2026-12-01 (Python 3.15, synthetic data); the output shown is from that run.

## Related
- [[Pricing Experiments and A-B Tests for a Solo Product]] — reading price tests at small numbers
- [[Analytics Crash Reporting and Experiments]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Engagement Metrics and Benchmarks]]
- [[User Feedback Loops and Building in Public]] — surveys
- [[Weekly and Monthly Review Template]]
- [[Product & Process MOC]]

- [[Web Analytics, Privacy and Cookie Consent]] — consent before tracking
- [[Discord Bot Monetisation and Growth]] — growth numbers for bots

