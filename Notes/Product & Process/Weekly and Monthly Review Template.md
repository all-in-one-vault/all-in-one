---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, review]
source: claude-chat
cssclasses: [sec-product]
type: template
summary: "Copy-paste weekly (15 min), monthly (45 min), quarterly (90 min) and yearly review templates for a solo app and game builder, with Obsidian Templater and Dataview snippets, metric definitions and prompts for an AI assistant to draft reviews from the vault."
use-when: ["doing a weekly review before planning", "doing a monthly review with metrics, estimates and kill checks", "doing a quarterly or yearly reset", "setting up review templates in Obsidian", "asking an AI to draft a review from vault notes"]
level: beginner
---

# Weekly and Monthly Review Template

> [!summary] TL;DR
> - **Weekly (15 min)**: numbers, done, not-done and why, feedback, energy, one goal for next week. Then go straight into planning.
> - **Monthly (45 min)**: metrics table, estimation ratio (your fudge factor), project health and kill check, RICE top 3, idea triage, life fit.
> - **Quarterly (90 min)**: re-read promises and metrics, pick or confirm the main project, review licence/pricing/platform risks, clean up.
> - Write **facts, not judgements**; look at **trends over 4+ weeks**.
> - The whole system rests on doing these consistently — a short review every week beats a long one twice a year.

## Use this note when
- It's your weekly or monthly review slot.
- You're setting up review templates in the vault.
- You want an AI assistant to pre-fill a review from your notes.

Read something else if: you want the planning that follows the review → [[Solo Planning and Task Management]]; you want the whole week in one page → [[Solo Dev Weekly Operating System]]; you need metric definitions in depth → [[Product Metrics for Solo Builders]].

## How the reviews connect

```
Weekly review ─► Weekly plan ([[Solo Planning and Task Management]])
     │
     └─(4–5×)─► Monthly review ─► Prioritise ([[Prioritisation Frameworks]])
                     │             Estimate check ([[MVP Scoping and Estimation]])
                     │             Continue/pause/kill ([[Finishing, Shipping and Killing Projects]])
                     └─(3×)─► Quarterly review ─► Roadmap ([[Roadmaps and Release Planning]])
```

## How to use it in this vault
- Create a folder `Reviews/` (or keep them in your daily-notes folder).
- Name files `Review W48 2026` and `Review 2026-11`.
- If you use the core **Templates** or community **Templater** plugin, save the blocks below as template files and insert them with a hotkey.
- Same time each week (e.g. Sunday evening), then go straight into weekly planning.

---

## Weekly review (15 min)

```markdown
---
type: weekly-review
week: 2026-W48
project: <main project>
hours-planned: 
hours-actual: 
cards-done: 
energy: 
---
# Review W48 2026

## 1. Numbers (2 min)
- Hours: planned __ / actual __
- Cards finished: __  (target: __)
- Releases shipped: __
- Users / sales / sign-ups (if any): __  (Δ vs last week: __)

## 2. What got done (3 min)
- 
- 
(Copy the best one into this week's build-in-public post)

## 3. What didn't, and why (3 min)
- Card: __ — reason: too big / unclear / blocked / life / lost interest
- Fix: split it / write criteria / drop it

## 4. Feedback this week (2 min)
- New items logged: __ → top theme: __
- Anyone to thank or reply to? [ ]

## 5. Energy check (2 min)
- Energy (1–5): __   Enjoyment (1–5): __
- Any burnout warning signs? (dread, cynicism, nothing finishing) → see [[Focus, Time and Burnout for Part-Time Devs]]

## 6. Next week (3 min)
- One goal: "By <day>: __"
- Hours available: __ (plan to 80%)
- First card + its next step: __
```

### Templater version (dates filled automatically)

Requires the community Templater plugin; syntax as documented by the plugin (not run here).

```markdown
---
type: weekly-review
week: <% tp.date.now("GGGG-[W]WW") %>
project: 
hours-planned: 
hours-actual: 
cards-done: 
energy: 
---
# Review <% tp.date.now("[W]WW GGGG") %>
```

---

## Monthly review (45 min)

```markdown
---
type: monthly-review
month: 2026-11
---
# Review 2026-11

## 1. Month in numbers (5 min)
| Metric | This month | Last month | Goal |
|---|---|---|---|
| Project hours | | | |
| Cards finished | | | |
| Releases | | | |
| Active users / installs | | | |
| Activation rate | | | |
| Week-4 retention | | | |
| Revenue | | | |
| Refunds | | | |
| Feedback items | | | |

## 2. Estimation check (5 min)
| Card / slice | Estimated (sessions) | Actual | Ratio |
|---|---|---|---|
| | | | |
Personal fudge factor (avg ratio, last 3 months): __  → use it next month

## 3. Wins and lessons (5 min)
- Biggest win:
- Biggest mistake / time sink:
- One thing to start / stop / continue:

## 4. Project health (10 min) — per active project
| Project | Status | Still use it? | Users/sales trend | Curious? | Decision |
|---|---|---|---|---|---|
| | building / maint. / paused | Y/N | ↑ → ↓ | Y/N | continue / pause / kill |
Kill criteria triggered? [ ] → [[Finishing, Shipping and Killing Projects]]

## 5. Prioritise next month (10 min)
- Top feedback themes: 
- RICE top 3 (from [[Prioritisation Frameworks]]):
  1. 
  2. 
  3. 
- Monthly goal (one sentence, shippable): 
- Appetite for it: __ weeks

## 6. Ideas inbox triage (5 min)
- Ideas captured this month: __
- Promote 0–1 to an idea note and score with [[App Idea Evaluator]]
- Archive the rest without guilt

## 7. Life fit (5 min)
- Upcoming busy periods (exams, deadlines, trips): __ → plan pauses now
- Weekly hour cap for next month: __
- Rest day kept every week? Y/N
```

### Metric definitions (keep them the same every month)

| Metric | Definition (pick one and never change it silently) |
|---|---|
| Active users | Distinct users who opened the app at least once in the month |
| Activation rate | % of new installs that completed the core job once in their first session/day |
| Week-4 retention | % of a month's new users still active in their 4th week |
| Revenue | Net of refunds and store/merchant fees |
| Feedback items | Distinct people, not messages |

Details: [[Product Metrics for Solo Builders]].

---

## Quarterly review (90 min, once every 3 months)

```markdown
---
type: quarterly-review
quarter: 2026-Q4
---
# Review 2026-Q4

## 1. Promises and metrics (20 min)
For each active project: re-read the spec's promise and success metric.
| Project | Promise still true? | Metric hit? | Evidence |
|---|---|---|---|

## 2. Main project (15 min)
- Is this still the right main project? Why?
- What would I start if I stopped it?

## 3. Risks (20 min)
- Licence and dependencies ([[Open Source, Closed Source and Licences]])
- Pricing and plan changes ([[Pricing Models for Desktop Utilities]])
- Platform risk: OS updates, store rules, anti-cheat, Roblox policy changes
- Security: dependencies updated? secrets rotated? ([[Secure Auto-Update and Supply-Chain Safety]])

## 4. Roadmap (20 min)
- Update Now / Next / Later ([[Roadmaps and Release Planning]])
- Pick next quarter's 1–2 bets with appetites

## 5. Clean-up (15 min)
- Archive done boards, old branches, stale ideas
- Prune CLAUDE.md and the feedback log
- Back up the vault and repos
```

## Yearly review (2 hours, once a year)
- What did I ship this year? (List every release.)
- Hours spent per project vs results (users, revenue, learning).
- Skills gained; skills to learn next year.
- Which project gets the most time next year, and which gets killed or handed over?
- One rule to add to how I work, and one to drop.

---

## Dataview: hours planned vs actual

Requires the Dataview community plugin; not run here.

````markdown
```dataview
TABLE hours-planned AS "Planned", hours-actual AS "Actual", cards-done AS "Cards", energy AS "Energy"
FROM "Reviews"
WHERE type = "weekly-review"
SORT week DESC
LIMIT 12
```
````

## Asking an AI to draft a review

```text
Read Reviews/ for the last 4 weekly reviews, the board for <project>,
CHANGELOG.md (Unreleased + last release) and Feedback — <project>.
Draft this week's review using the weekly template. Fill only facts you
can find (cards done, releases, new feedback themes). Leave energy,
enjoyment and decisions blank for me. List anything you couldn't find.
```

Keep the judgement parts (energy, decisions, kill calls) for yourself.

## Release retrospective (20 min, after each minor release)

Do it after the 72-hour watch ([[Finishing, Shipping and Killing Projects]]).

```markdown
---
type: release-retro
version: 1.1.0
date: 
---
# Retro — <product> <version>
## Plan vs reality
- Appetite: __ weeks · Actual: __ weeks · Ratio: __
- Scope cut during the bet: __
## Release
- Bugs found in the 72-hour watch: __ (P0 __ / P1 __)
- Patch releases needed: __  · Rollback needed? Y/N
- What testers caught that I didn't: __
## Reaction
- Feedback themes after release: __
- Metric that moved (activation / retention / sales): __
## Keep / change
- Add to the ship checklist: __
- Stop doing: __
```

## Money check (monthly — 10 min)

Not tax advice; see [[Legal and Ops for Indie Software]] (UK specifics: [[UK Tax and Business Basics for Selling Software]]). Keep the lines for the country you're taxed in.

```markdown
## Money — <month>
| Item | This month | Year to date |
|---|---|---|
| Gross sales | | |
| Payment/MoR fees | | |
| Refunds | | |
| Net revenue | | |
| Costs (signing cert, domain, hosting, tools, ads) | | |
| Profit | | |
- Set aside for tax: __% of profit → moved to savings? Y/N
- UK: trading allowance (£1,000/yr gross) passed? Y/N → Self Assessment registration needed
- UK: VAT — if selling direct, rolling 12-month UK taxable turnover vs threshold (£90,000 since 2024-04-01)
- US: net self-employment earnings over $400 this year? → Schedule C / SE; quarterly estimated tax due?
- EU: cross-border sales to EU consumers over €10,000/yr? → VAT One-Stop Shop (non-EU sellers: OSS from the first sale)
- Any region: using a merchant of record? Then VAT / sales tax on sales is handled there
- Roblox DevEx cash-outs this month: __ (count as income when received)
```

## Roblox game additions to the monthly review

| Line | Source | Watch for |
|---|---|---|
| D1 / D7 retention by update | Creator Analytics | Drops right after an update = something broke the first minutes |
| Average session time | Creator Analytics | Rising with content, falling with grind |
| Payer conversion and ARPDAU | Creator Analytics | Shop UX or value problems |
| Top exit points | Custom funnel events | Tutorial or first-upgrade friction |
| Moderation / reports | Your admin logs | Exploits, toxicity, chat abuse ([[Admin, Moderation and Reporting Tools]]) |
| Policy changes this month | Roblox DevForum announcements | Monetisation, age, discovery rules ([[Roblox Platform Changes and Roadmap 2025-2027]]) |

## Question bank (rotate one extra question per review)

- What did I avoid this week, and why?
- Which card took twice as long as planned? What did I misjudge?
- What would a new user find confusing today?
- What did a user say this month that surprised me?
- If I could only work 2 hours next week, what would I do?
- What am I building that nobody asked for?
- Which recurring task could a script, template or agent do?
- What's the riskiest assumption in the current bet?
- What would make me kill this project? Is any of it true yet?

## Quality review (monthly, 10 min — add after "Project health")

Features are visible; quality decay is not, until reviews turn bad. Track the same handful of quality numbers every month.

```markdown
## Quality — <product> — <month>
| Measure | This month | Last month | Target | Source |
|---|---|---|---|---|
| Crash-free sessions (or users) | | | ≥ 99.5% | crash reporter |
| Bugs opened / closed | / | / | closed ≥ opened | issue tracker |
| Open P0 / P1 | | | 0 / ≤ 2 | issue tracker |
| Support messages per 100 active users | | | falling | inbox + Discord |
| Median reply time to users (h) | | | ≤ 24–48 | inbox |
| Store / review rating (last 30 days) | | | ≥ 4.3 | store console |
| Performance budget (startup, p95 latency, fps) | | | spec numbers | profiler / APM |
| Unreviewed agent diffs at month end | | | 0 | git |
Top quality risk next month: …
One quality card committed for next month: …
```

Rule: if bugs opened exceed bugs closed for two months, the next bet is a quality bet, not a feature. Measuring tools: [[Analytics Crash Reporting and Experiments]], [[Observability Logs Metrics Traces and Uptime]], [[Performance Budgets and Measurement Recipes]].

## Post-launch iteration decision (monthly, 5 min)

After launch, every monthly review ends with one of four calls per product. Write the call and the evidence.

| Signal (over 2–3 months) | Call | What next month looks like |
|---|---|---|
| Activation and retention rising; users asking for more | **Iterate** | Next bet from the top RICE items |
| Retention flat but a segment loves it (PMF survey "very disappointed" ≥ 40% in one group) | **Focus** | Narrow the promise to that segment; cut features others wanted |
| Usage steady, growth flat, little feedback | **Maintain** | Maintenance mode; capped hours ([[Finishing, Shipping and Killing Projects]]) |
| Kill criteria hit twice | **Pivot or kill** | Post-mortem; reuse code and audience |

Metric definitions: [[Product Metrics for Solo Builders]]. Small numbers: read trends, not single months.

## What great looks like (reviews)

- [ ] Weekly review done in the same slot ≥ 3 weeks out of 4.
- [ ] Each review ends with **one** goal for next week and at least one dated decision.
- [ ] Numbers are copied from sources, not remembered.
- [ ] Monthly review updates the fudge factor, the quality table and the iterate/focus/maintain/kill call.
- [ ] Anything decided is moved to where it acts: roadmap, spec Decisions, board, CLAUDE.md.
- [ ] Facts and judgements are separate sections; the AI fills only facts.

## Worked example 2 — weekly review for a Discord bot (QuestBoard, W49 2026)

```markdown
# Review W49 2026 — QuestBoard
## 1. Numbers
Servers 22 (+3) · weekly active servers 17 · command errors 0.4% (target < 1%) · hours 9 / planned 10
## 2. Done
- 0.4 "Reliable XP" on canary since Thu; no duplicate XP in 3 days of logs
- Replied to 11 support messages (median 6 h)
## 3. Not done, and why
- Leaderboard page: carried — dashboard OAuth took the whole maker block (estimate 1, actual 2 sessions)
## 4. Feedback
- 3 servers asked for weekly quests (log #31, #33, #34) → theme "quest templates" now 7 asks
## 5. Energy
3/5 — late nights on the OAuth bug
## 6. Next week
Goal: promote 0.4 from canary to the main bot and post the changelog.
First card: compare canary error log with main for 24 h, then deploy.
Decisions: 2026-12-06 — leaderboard page moves to Next; quest templates stay in Next as #1.
```

The AI pre-fill supplied sections 1, 2 and 4 from the bot's metrics export, git log and feedback log; sections 3, 5 and 6 were written by hand.

## Common AI mistakes when drafting reviews

| Mistake | Fix |
|---|---|
| Invents numbers it couldn't find | "Leave a blank and list missing sources; never estimate a number." |
| Reads meaning into tiny samples ("retention up 50%!" from 4 → 6 users) | "Show raw counts next to percentages; flag n < 30 as too small." |
| Turns the review into a feature wishlist | "Next week: one goal only, chosen by me." |
| Praises or scolds ("great week!") | "Facts only; no judgement words." |
| Copies last week's goal forward silently | "If a goal is carried, say how many weeks it has been carried." |

```text
Draft the monthly review for <product> from: Reviews/ (last 4 weeklies), metrics
export <file>, issue tracker export <file>, feedback log. Fill the Month in numbers,
Estimation check and Quality tables only. Show raw counts next to every percentage;
mark n < 30. List missing data. Do not write decisions, energy, or the iterate /
focus / maintain / kill call.
```

## Tips
- **Keep it short.** A 15-minute review done every week beats a 2-hour review done twice a year.
- **Write facts, not judgements.** "Shipped 2 of 5 cards; 3 were too big" is useful; "bad week" isn't.
- **Look for trends over 4+ weeks**, not single bad weeks.
- **Link, don't copy:** link cards, releases and feedback rows rather than retyping them.
- **Missed a week?** Do the next one normally. Don't backfill.

## Pitfalls
- **Skipping the review when the week went badly** — those are the weeks it helps most.
- **Changing metric definitions** month to month, so trends mean nothing.
- **Reviews with no decision.** Each one ends with one goal or one decision.
- **Over-templating.** If a section is always empty, delete it.
- **Checking numbers daily instead.** Daily sales and stats checks swing mood; keep them for the review.

- **Quality never reviewed.** Feature counts look fine while bug inflow climbs. Keep the quality table monthly.
- **AI-filled reviews accepted unread.** Check every number against its source the first few times.

## Worked example

**Monthly review — 2026-11 (filled, written 2026-12-06 in 45 minutes).**

```markdown
---
type: monthly-review
month: 2026-11
---
# Review 2026-11

## 1. Month in numbers
| Metric | This month | Last month | Goal |
|---|---|---|---|
| Project hours | 37 | 31 | 40 |
| Cards finished | 11 | 8 | 10 |
| Releases | 1.0.1, 1.0.2 | 1.0.0 | — |
| Active users / installs | 1,400 new installs; ~2,900 active (update checks) | 1,150 / 2,200 | — |
| Activation rate | 51% (opted-in) | 47% | 60% |
| Week-4 retention | 44% (W44 cohort) | 41% | 45% |
| Revenue (net) | $630 | $510 | $630 |
| Refunds | 2 (3%) | 2 (4%) | < 5% |
| Feedback items | 41 distinct people | 29 | — |

## 2. Estimation check
| Slice | Est. | Actual | Ratio |
|---|---|---|---|
| Print Screen key-conflict warning | 1 | 1 | 1.0 |
| Monitor-disconnect crash | 1 | 2 | 2.0 |
| Scrolling-capture spike | 1 | 1.5 | 1.5 |
Fudge factor (last 3 months): 1.6 → keep 1.6

## 3. Wins and lessons
- Biggest win: the key-conflict warning cut the #2 support topic in half within a week.
- Biggest time sink: Friday-night Roblox sessions that ran to midnight.
- Start: hard stop on fun-budget sessions. Stop: checking sales daily. Continue: FAQ-from-tickets habit.

## 4. Project health
| Project | Status | Still use it? | Trend | Curious? | Decision |
|---|---|---|---|---|---|
| InkShot (screenshot tool) | active | Y | ↑ | Y | continue |
| Steal a Fish (Roblox) | fun budget | Y | — (private) | Y | continue, 2 h/week cap |
| Habit-tracker app | paused | Y (personally) | — | Some | pause until 2027-Q2 review |
| Merge Mine Tycoon | — | N | ↓ | N | killed 2026-11-23, post-mortem done |
Kill criteria triggered? Merge Mine only (D1 11% after two updates).

## 5. Prioritise next month
- Top themes: scrolling capture (18), Print Screen conflict (9, fixed), setup (7), pen pressure (4)
- RICE top 3: 1. key-conflict warning (done) 2. scrolling capture 3. first-run capture prompt
- Monthly goal: "1.1 scrolling capture in beta by 2026-12-13, released by 2026-12-27."
- Appetite: 4 weeks (2 paused for exams; maintenance only those weeks)

## 6. Ideas inbox triage
- Captured: 6 → promoted AudioHop (per-app audio routing) to an idea note (passed the 5-minute filter);
  archived 5 (two were PowerToys features already)

## 7. Life fit
- Busy: 2026-12-07 to 2026-12-21 → declared pause posted
- Weekly hour cap: 10 · Rest days: Tue + Thu kept 4 of 4 weeks
```

**Money check (same session):** net $630, costs $40 (domain, code-signing certificate share, Discord bot hosting), profit $590; 25% moved to the tax pot. Self-employment income passed the local reporting threshold in September, so registration is done (for example UK Self Assessment after the £1,000 trading allowance, or US Schedule C / SE over $400). Sales go through a merchant of record, so VAT and sales tax are handled there.

**Decision recorded in `Projects/InkShot.md`:** "2026-12-06 — December bet = scrolling capture; AudioHop gets a fake-door test, no build until the 2026-12-22 decision."

## Checklist
- [ ] Weekly slot in the calendar, followed by planning
- [ ] Monthly slot on the first weekend of the month
- [ ] Templates saved in the vault's templates folder
- [ ] Metric definitions written down
- [ ] Quarterly review dates set for the year
- [ ] Release retro after each minor release
- [ ] Monthly money check with a tax set-aside

## FAQ

**What if I only have 5 minutes for the weekly review?**
Do numbers, one line on what didn't get done and why, and next week's one goal. A 5-minute review beats skipping it.

**Weekly reviews in Obsidian or a paper notebook?**
The vault, so Dataview can chart hours and energy over time and an AI can pre-fill facts. Paper works if you copy the goal and decisions into the project note.

**Should the review happen on the same day every week?**
Yes — a fixed slot (Sunday evening is common) turns it into a habit, and planning follows straight after while it's fresh.

**What do I do with a terrible week?**
Write the facts and the reason without judgement, pick a smaller goal, and look at the 4-week trend instead of the single week. Bad weeks are when the review helps most.

**How much tax should I set aside from app sales?**
It depends on your total income and allowances; many sole traders set aside 20–30% of profit as a rough buffer. Check your country's tax guidance (UK: [[UK Tax and Business Basics for Selling Software]]) or an accountant — this isn't tax advice.

**Can an AI do my monthly review?**
It can gather numbers, list cards done, group feedback and calculate the fudge factor. Project health, kill calls and next month's goal are yours.

**Do I need quarterly and yearly reviews too?**
Quarterly, yes — that's where you re-check the main project and risks. Yearly is optional but useful for deciding what to stop.

**Which quality number matters most for a small product?**
Crash-free sessions (or for bots and web apps, error rate) plus the oldest unanswered user message. Together they catch most "this product is dying" problems early.

**My numbers are too small to mean anything. Still worth tracking?**
Yes, as raw counts. Ten months of small counts show a trend; percentages on n < 30 mislead ([[Product Metrics for Solo Builders]]).

## Unverified / changes fast
- Templater and Dataview syntax can change between plugin versions; check plugin docs.
- Figures in the money check (UK trading allowance £1,000 and VAT threshold £90,000 from 2024-04-01; US $400 self-employment threshold; EU €10,000 OSS threshold) are as known on 2026-11-30 from general knowledge; check GOV.UK, IRS.gov or your national tax site for the current year.

## Real-world references
- [[Reading List - Books for App and Game Developers]] — books on reflection, habits and sustainable work.
- [[Indie Desktop App Case Studies]] — what other solo devs review and track.
- [[UK Tax and Business Basics for Selling Software]] — the money-check background for UK sellers.
- [[Numbers Every Developer Should Know]] — Build Kit: reference figures for metrics sanity checks.
- [[Release Readiness Checklist - Any App]] — Build Kit: feeds the release retro.
- GOV.UK, VAT registration thresholds — https://www.gov.uk/vat-registration/when-to-register
- GOV.UK, trading allowance — https://www.gov.uk/guidance/tax-free-allowances-on-property-and-trading-income
- Templater docs — https://silentvoid13.github.io/Templater/

## Sources
- No web sources used; templates written for this vault. Metric definitions align with [[Product Metrics for Solo Builders]].

## Related
- [[Solo Dev Weekly Operating System]]
- [[Solo Planning and Task Management]]
- [[Prioritisation Frameworks]]
- [[Focus, Time and Burnout for Part-Time Devs]]
- [[Finishing, Shipping and Killing Projects]]
- [[Product & Process MOC]]

- [[Product Metrics for Solo Builders]] — definitions for the numbers
- [[Analytics Crash Reporting and Experiments]] — where quality numbers come from

