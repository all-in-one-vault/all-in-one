---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, prioritisation]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "RICE, ICE, Kano, value-vs-effort, MoSCoW and bug-severity triage explained for one person, each with a worked example, plus a monthly scoring routine and copyable scoring tables."
use-when: ["ranking a backlog of features or feedback themes", "choosing which growth experiments to run", "deciding which kind of value a feature gives users", "triaging bugs against features", "explaining to users why something isn't planned"]
level: intermediate
---

# Prioritisation Frameworks

> [!summary] TL;DR
> - **RICE** = (Reach × Impact × Confidence) ÷ Effort. Intercom's scales: impact 3 / 2 / 1 / 0.5 / 0.25, confidence 100 / 80 / 50%. Best for a backlog of 5–30 features.
> - **ICE** = Impact, Confidence, Ease (1–10 each). Fast triage for small experiments; sources differ on multiplying vs averaging — pick one.
> - **Kano** sorts features into must-be, performance, attractive, indifferent and reverse using paired questions. It tells you *what kind* of value; RICE tells you *when*.
> - **Value vs effort** 2×2 is the 5-minute version; **MoSCoW** is for scoping one release ([[MVP Scoping and Estimation]]).
> - Frameworks expose assumptions. When a score feels wrong, find the number you don't believe and get evidence for it.

## Use this note when
- Your backlog or feedback log has more items than you have sessions.
- You're choosing between features, bug fixes and marketing experiments.
- You want a repeatable monthly routine for "what next".

Read something else if: you're cutting one release → [[MVP Scoping and Estimation]]; you're scoring whole *ideas* → [[App Idea Evaluator]]; you need the feedback themes first → [[User Feedback Loops and Building in Public]]; you're planning the next few versions → [[Roadmaps and Release Planning]].

## Which framework when

| Situation | Use | Time |
|---|---|---|
| Choosing what goes into a release | MoSCoW | 10 min |
| Ranking a backlog of 5–30 features | **RICE** | 20–30 min |
| Ranking quick experiments (marketing, onboarding tweaks) | **ICE** | 5–10 min |
| Understanding *which kind* of value a feature gives | **Kano** | A survey + an evening |
| Quick sort of a messy list | **Value vs effort 2×2** | 5 min |
| Bugs vs features | **Severity × frequency** triage | 5 min |
| Two options, gut feeling clear | Just decide | 0 min |

Frameworks are for making assumptions visible, not for outsourcing judgement. If the result feels wrong, find which number you don't believe.

## 1. RICE

From Intercom (introduced by Sean McBride). **Score = (Reach × Impact × Confidence) ÷ Effort.**

| Factor | Meaning | Scale (Intercom's) |
|---|---|---|
| **Reach** | People affected per time period | A number, e.g. users/month |
| **Impact** | Effect per person | 3 massive · 2 high · 1 medium · 0.5 low · 0.25 minimal |
| **Confidence** | How sure you are of the other numbers | 100% high · 80% medium · 50% low (below = moonshot) |
| **Effort** | Work required | Person-months (for a solo dev: use **sessions** or weeks, consistently) |

### Worked example — DeckTracker, ~400 monthly active users, effort in evening sessions

| Feature | Reach (users/mo) | Impact | Confidence | Effort (sessions) | RICE |
|---|---|---|---|---|---|
| Import from Arena export | 160 | 2 | 80% | 3 | 160×2×0.8÷3 = **85.3** |
| Dark mode | 300 | 0.5 | 100% | 2 | 300×0.5×1÷2 = **75** |
| Deck stats chart | 200 | 1 | 80% | 4 | 200×1×0.8÷4 = **40** |
| Cloud sync | 80 | 3 | 50% | 15 | 80×3×0.5÷15 = **8** |

Reading it: import wins despite lower reach because it's cheap and high-impact. Cloud sync is a big, uncertain bet — before building, raise confidence (interviews, fake door) rather than arguing about the score.

Where reach comes from: analytics ([[Analytics and Metrics for a Paid Desktop App]]), the number of distinct people in your feedback log, or a sensible guess marked with low confidence.

### Worked example 2 — Discord economy bot, ~1,200 active servers/month

| Feature | Reach | Impact | Conf. | Effort | RICE |
|---|---|---|---|---|---|
| Per-server shop items | 300 | 2 | 80% | 4 | **120** |
| Weekly leaderboard auto-reset | 900 | 1 | 50% | 6 | **75** |
| `/daily` reminder ping | 400 | 0.5 | 100% | 1 | **200** |
| Cross-server trading | 150 | 2 | 50% | 8 | **18.8** |

The reminder ping wins: small, certain, used by many. Cross-server trading is a research task first (abuse, duplication exploits, economy balance — see [[Discord Bots Build Guide]]).

### RICE in a spreadsheet or Obsidian table

```text
RICE = Reach * Impact * Confidence / Effort
Spreadsheet: =B2*C2*D2/E2   (D2 as 0.8, not 80)
```

Keep the table in the product note; re-score monthly, not daily.

## 2. ICE

Associated with growth marketer Sean Ellis. Score **Impact, Confidence, Ease** each 1–10. Sources disagree on the maths: some **multiply** (I × C × E, wider spread), others **average** ((I + C + E) ÷ 3). Pick one and stick to it. Note **Ease is the inverse of effort** — high = easy.

### Worked example — growth experiments for the next month (multiplied)

| Experiment | Impact | Confidence | Ease | ICE |
|---|---|---|---|---|
| Rewrite store-page headline + new screenshots | 6 | 7 | 9 | **378** |
| Post a devlog GIF in the game's subreddit weekly | 5 | 6 | 8 | **240** |
| Add referral "give a friend 1 month" | 7 | 4 | 4 | **112** |
| Localise into Spanish | 6 | 4 | 3 | **72** |

ICE is quick and blunt — good for triaging many small bets, weak for big features (use RICE there). Marketing experiments are in [[Marketing a PC Utility]] and [[Marketing an Indie Game]].

## 3. Kano

Kano classifies features by how they affect satisfaction:

| Category | If present | If absent | Example (desktop utility) |
|---|---|---|---|
| **Must-be** (basic) | Taken for granted | Very dissatisfied | Doesn't crash, remembers settings |
| **Performance** (one-dimensional) | More = happier | Less = unhappier | Speed, number of supported formats |
| **Attractive** (delighter) | Delight | Not missed | Fun animation when a backup completes |
| **Indifferent** | Don't care | Don't care | An "about" page credits screen |
| **Reverse** | Some are *less* happy | — | Mandatory account sign-up |

### The Kano questionnaire
For each feature ask two questions — **functional** ("If the app had X, how would you feel?") and **dysfunctional** ("If the app did *not* have X, how would you feel?") — each answered with: *I like it · I expect it · I'm neutral · I can tolerate it · I dislike it*.

Simplified evaluation (functional answer → row, dysfunctional → column):

| Functional ↓ / Dysfunctional → | Like | Expect | Neutral | Tolerate | Dislike |
|---|---|---|---|---|---|
| **Like** | Q | A | A | A | P |
| **Expect** | R | I | I | I | M |
| **Neutral** | R | I | I | I | M |
| **Tolerate** | R | I | I | I | M |
| **Dislike** | R | R | R | R | Q |

A = Attractive, P = Performance, M = Must-be, I = Indifferent, R = Reverse, Q = Questionable (contradictory). Each respondent's answer pair gives one letter; the most common letter per feature is its category. (This is the commonly published Kano evaluation table; treat exact cell placements as a standard convention rather than something checked here.)

### Worked example — 20 survey responses

| Feature | A | P | M | I | R | Category |
|---|---|---|---|---|---|---|
| Auto-backup before import | 3 | 4 | **11** | 2 | 0 | Must-be → ship before launch |
| Import speed | 2 | **12** | 3 | 3 | 0 | Performance → keep improving |
| Animated card flips | **9** | 1 | 0 | 8 | 2 | Attractive → cheap delighter, later |
| Online account | 1 | 2 | 1 | 7 | **9** | Reverse → don't force it |

Kano tells you *what kind* of value something is; RICE then tells you *when*. Kano categories also drift: today's delighter becomes tomorrow's must-be. Delighter ideas live in [[Delight and Polish Details]].

### Kano survey copy (paste into a form)

```text
Feature: <name> — <one-line description with a screenshot/mock>
Q1. If <product> had <feature>, how would you feel?
    ( ) I like it  ( ) I expect it  ( ) I'm neutral  ( ) I can tolerate it  ( ) I dislike it
Q2. If <product> did NOT have <feature>, how would you feel?
    ( ) I like it  ( ) I expect it  ( ) I'm neutral  ( ) I can tolerate it  ( ) I dislike it
Q3. (optional) How important is this to you? 1–9
```

Keep a survey to 5–8 features; longer surveys get careless answers.

## 4. Value vs effort 2×2 (five-minute version)

```
          High value
              │
   Big bets   │   Quick wins  ← do first
   (plan,     │
   validate)  │
──────────────┼────────────── Low effort →
   Money pit  │   Fill-ins
   (drop)     │   (cooldown weeks)
              │
          Low value
```

Put each card on the grid by gut, then RICE only the "big bets" to decide which one.

## 5. Bugs vs features: severity × frequency

| | Happens to many | Happens to few |
|---|---|---|
| **Data loss / security / crash** | P0 — fix now, patch release | P1 — fix this week |
| **Feature broken, workaround exists** | P1 — this week | P2 — next minor |
| **Cosmetic / annoying** | P2 — next minor | P3 — backlog or never |

Rule: **P0 and P1 bugs jump ahead of every feature.** Everything else competes in RICE with Reach = affected users. Bug process: [[Bug Triage Repro and Crash Dumps]].

## 6. Other frameworks you'll see (and when to skip them)

| Framework | Idea | Solo verdict |
|---|---|---|
| **Weighted scoring** | Score each item against 3–5 weighted criteria (revenue, retention, strategic fit) | Useful if RICE ignores something you care about (e.g. "fits Pro tier") |
| **Cost of delay / WSJF** | Value lost per week of not shipping ÷ job size | Only for time-sensitive items (a platform deadline, a seasonal event) |
| **Opportunity scoring** | Importance vs current satisfaction from a survey | Good after launch, with 30+ responses |
| **Buy-a-feature** | Users get fake money to spend on features | Fun with a Discord community; small samples are noisy |
| **Story mapping** | Lay stories left-to-right by user journey, slice releases top to bottom | Great for planning the first 2–3 versions |

## Solo-dev scoring routine (monthly, 30 min)
1. Pull top themes from the feedback log + your own Should/Could list.
2. Drop anything that conflicts with the product's promise (spec section 2).
3. Put P0/P1 bugs at the top automatically.
4. RICE the rest in a table in the product note.
5. Sanity-check the top 3 against Kano (any must-bes missing? any reverse features sneaking in?).
6. Move the top 1–3 to the board ([[Solo Planning and Task Management]]) and the roadmap's **Now/Next** ([[Roadmaps and Release Planning]]).
7. Write a one-line "Not planned, because…" for anything you're rejecting, and post it on the feedback board.

## Saying no (templates)

```text
Thanks for this! I've logged it. It doesn't fit v1's focus (<promise>), so
it's in "Later" for now. If more people ask, it moves up — I'll update the
roadmap when it does.
```

```text
Not planned: <feature>. Reason: <it needs accounts / conflicts with offline-first /
too big for a one-person project>. Workaround: <if any>.
```

## 7. Balance work types, not just features

A solo backlog mixes features, bugs, tech debt, growth work and support. Ranking them all with RICE starves the unglamorous ones. Set a monthly split first, then rank within each bucket.

| Bucket | Default share of sessions | Raise it when… | Lower it when… |
|---|---|---|---|
| **Features** | 50% | Retention is good, users ask for more | Bugs or debt are slowing every change |
| **Bugs / quality** | 20% (P0/P1 always jump the queue) | Crash rate or refund rate rises | Crash-free sessions > 99.5% for a month |
| **Tech debt / tooling** | 10–15% | Builds are slow, agents keep breaking things | Code is new and small |
| **Growth / marketing** | 15–20% | Product is solid but nobody knows it exists | Pre-launch with nothing to show |

Those shares are rules of thumb (**unverified** as a benchmark). Before 1.0, growth work is mostly "build the audience" ([[Building an Audience Before Launch]]); after 1.0, a product with no users usually needs growth work more than features.

## 8. Prioritising across several products

With more than one product (a paid utility, a side project, a Roblox game), decide **which product gets the month** before ranking any features.

| Question | Points to |
|---|---|
| Which product earns or could earn the most in the next 3 months? | Revenue |
| Which has users waiting (bugs, promised features)? | Obligation |
| Which has a time-limited window (Roblox trend, platform launch, seasonal event)? | Urgency (cost of delay) |
| Which am I most energised by? | Sustainability |

Rule: **one product in "active", one in "maintenance", the rest "paused"** — revisited monthly ([[Focus, Time and Burnout for Part-Time Devs]]). A Roblox trend window can justify a short sprint (cost of delay), but write the end date down.

## 9. Asking an AI to pre-score

An assistant is good at the first pass and at spotting assumptions; it doesn't know your users.

```text
Here is my feedback log (themes, counts of distinct users, paying vs free) and
my backlog with effort in sessions. Product promise: "<promise>".
1. Propose RICE scores. Use Intercom's impact scale (3/2/1/0.5/0.25) and
   confidence 100/80/50%. Reach = distinct users per month from the log.
2. For each, say which number is the weakest assumption.
3. Flag anything that conflicts with the promise.
Do not invent reach numbers; if missing, mark confidence 50% and say so.
```

Then change any score you disagree with and write why — the disagreements are the useful part.

## 10. RICE from a CSV (script)

Keeps scores honest: off-scale values are flagged, and any item whose reach has no source gets its confidence capped at 50%.

```python
# rice.py — score and rank a backlog CSV with RICE, flag weak assumptions.
# CSV columns: item,reach,impact,confidence,effort,source
#   reach = distinct users (or servers/players) per month; impact = 3/2/1/0.5/0.25;
#   confidence = 100/80/50; effort = sessions; source = where reach came from ("" if guessed)
# Usage: python rice.py backlog.csv
import csv
import sys

IMPACT = {3, 2, 1, 0.5, 0.25}
CONFIDENCE = {100, 80, 50}

def main(path: str) -> None:
    rows = []
    with open(path, newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            reach, impact = float(r["reach"]), float(r["impact"])
            conf, effort = float(r["confidence"]), float(r["effort"])
            flags = []
            if impact not in IMPACT:
                flags.append("impact off-scale")
            if conf not in CONFIDENCE:
                flags.append("confidence off-scale")
            if not r["source"].strip():
                flags.append("reach guessed")
                conf = min(conf, 50)  # no evidence -> cap confidence
            if effort <= 0:
                flags.append("effort must be > 0")
                continue
            score = reach * impact * (conf / 100) / effort
            rows.append((score, r["item"], reach, impact, conf, effort, flags))
    rows.sort(reverse=True)
    print(f"{'score':>7}  {'item':<34} reach impact conf effort  flags")
    for score, item, reach, impact, conf, effort, flags in rows:
        print(f"{score:7.1f}  {item:<34} {reach:5.0f} {impact:6} {conf:4.0f}% {effort:5}  {', '.join(flags)}")

if __name__ == "__main__":
    main(sys.argv[1])
```

Run 2026-12-01 with Python 3.15 on a sample Roblox backlog (`t/backlog.csv`):

```text
  score  item                               reach impact conf effort  flags
 2800.0  Fix mobile shop overlap              700    2.0  100%   0.5
  960.0  Daily login streak                  2400    1.0   80%   2.0
  480.0  New fishing area                    2400    1.0   80%   4.0
  150.0  Pet system                          1500    2.0   50%  10.0  reach guessed
  112.5  Trading between players              900    2.0   50%   8.0
```

Small, well-evidenced fixes float to the top, which is usually right after a launch. Treat the ranking as a draft: the "reach guessed" flag is the cue to get evidence before betting a cycle on that item.

## 11. Opportunities before solutions

Most backlogs are lists of solutions users proposed ("add dark mode", "add trading"). Prioritise the **problem** first, then pick the cheapest solution that solves it. Teresa Torres's *opportunity solution tree* (from *Continuous Discovery Habits*) is the usual shape:

```text
Outcome (a metric): week-4 retention 22% → 30%
├─ Opportunity: "I forget the app exists after day 3"  (9 users, 3 interviews)
│   ├─ Solution: daily reminder notification        (2 sessions)
│   └─ Solution: home-screen widget                 (4 sessions)
├─ Opportunity: "Setting up habits takes too long"   (6 users)
│   └─ Solution: 5 starter templates in onboarding   (1 session)
└─ Opportunity: "Missing one day kills my streak"    (11 users)
    └─ Solution: one free streak freeze per week     (1 session)
```

Score **opportunities** (how many users, how painful, how tied to the outcome), then RICE the 1–3 solutions under the winner. This stops the loudest feature request from winning by default. Feedback grouping: [[User Feedback Loops and Building in Public]].

## 12. Post-launch iteration: what to work on next

After launch, a solo product's work splits into four streams. Decide the split monthly, then use RICE inside each stream rather than across them.

| Stream | Signals that raise its share | Typical share (starting point) |
|---|---|---|
| **Quality** (bugs, crashes, performance) | Bugs opened > closed; crash-free falling; 1-star reviews about bugs | 20–30%, up to 100% after a bad release |
| **Activation** (onboarding, first-run) | Activation below target; sign-ups fine | 20–40% in the first 3 months |
| **Retention / depth** (features for existing users) | Activation fine, week-4 retention flat | 30–50% once activation is healthy |
| **Growth / revenue** (store page, paywall, sharing) | Retention healthy, few new users | 10–30% |

Order of operations: **fix quality → fix activation → deepen retention → grow**. Pouring users into a leaky product mostly produces bad reviews. For games the same order applies: stability → first 5 minutes → session depth and updates → monetisation and marketing ([[Retention Mechanics That Work]]).

## 13. What great looks like (a prioritised backlog)

- [ ] Every item has a source (feedback ids, metric, bug report) or is marked "guessed".
- [ ] Reach uses distinct users, not message counts.
- [ ] Effort is in sessions and includes testing and release work.
- [ ] Top 3 items are tied to the current outcome metric.
- [ ] At least one quality item is in the top 5 whenever bugs opened > closed.
- [ ] Items you said no to have a reply sent and a "Not planned" entry ([[Roadmaps and Release Planning]]).
- [ ] Scores were reviewed by a person; disagreements with AI pre-scores are written down.

## 14. Common AI mistakes when prioritising

| Mistake | Fix |
|---|---|
| Invents reach numbers | "Reach only from the log; if missing, confidence 50% and say so" (the script enforces it) |
| Ranks by how interesting the feature is | "Score only with the RICE scales given; explain the weakest number" |
| Ignores bugs and debt | "Score bugs with severity × frequency first; quality stream gets its share" |
| Treats every request as an item | "Group into opportunities first; one item per opportunity" |
| Overrides the promise | "Flag items that conflict with the promise or the Not planned list" |
| Recomputes and silently changes old scores | "Keep last month's scores; show deltas and why" |

## Decision guide

| Situation | Do |
|---|---|
| P0/P1 bug open | Fix it before scoring anything |
| 5–30 features, one product | RICE monthly |
| Many cheap experiments | ICE |
| Unsure whether a feature is expected or a delighter | Kano survey (5–8 features, 20+ answers) |
| Several products competing for time | Section 8 first, then RICE within the winner |
| High score but breaks the promise | No, with a "not planned" note |
| Two items within ~20% of each other | Treat as a tie; pick the one with more evidence or less risk |

## Worked example

**Monthly scoring — Cinder Run (a hypothetical Godot roguelite on Steam), 2026-11-30.** ~1,400 monthly active players, 3,100 copies sold. Effort in sessions (2.5 h). Inputs: feedback log (62 items, 41 distinct people from Steam reviews, Discord and email), crash reports, the spec's Should/Could list.

**Step 1 — bugs first:** one P1 (crash when a controller disconnects mid-run; 9 players) goes straight to the board. No P0s.

**Step 2 — split for December (8 sessions available, 2 paused weeks):** features 4, bugs 2, debt 1, growth 1.

**Step 3 — RICE:**

| Item | Reach (users/mo) | Impact | Conf. | Effort | RICE | Note |
|---|---|---|---|---|---|---|
| Controller remapping | 350 (18 asked, ~25% play on a pad in opt-in stats) | 2 | 80% | 4 | **140** | Top request in reviews |
| Run seed shown on the death screen | 400 (bug-report topic #2) | 1 | 80% | 1 | **320** | Cuts support load (repro bugs) |
| Steam Deck compatibility pass | 150 | 1 | 50% | 2 | **37.5** | Needs research |
| Online co-op (next big idea) | 500 (guess) | 2 | 50% | 10 | **50** | Playtest sign-up test first |
| Cosmetic colour palettes | 600 | 0.25 | 100% | 2 | **75** | Cheap, low impact |
| Console port | 40 | 3 | 50% | 30 | **2** | Not planned |

**Step 4 — Kano sanity check** (from November's 24-response survey): controller remapping = Performance; seed display = Indifferent to players but valuable to support (keep — it's a cost saver); palettes = Attractive; forced account for cloud saves = **Reverse** (don't build).

**Step 5 — decisions:**

| Bucket | Picked |
|---|---|
| Bugs (2) | P1 controller-disconnect crash |
| Features (4) | Seed display (1), controller remapping (start; 3 of 4) |
| Debt (1) | Move raw input checks behind Godot input actions so remapping is testable |
| Growth (1) | "Co-op — join the playtest" button on the main menu, linking to a sign-up form |

**Step 6 — "not planned" note posted on the feedback board:**

```text
Not planned: console port. Reason: it needs platform approval, dev kits and
certification, and it's a one-person project; a port would stop all PC updates for months.
Workaround: the game runs on Steam Deck — see the FAQ link.
```

Controller remapping finishes in January's first sessions; the playtest button's click rate feeds next month's confidence for co-op. Build notes for the remapping work: [[Build a Small Game Start to Finish in Godot]].

### Worked example 3 — Roblox simulator, update after the private test

Context: "Steal a Fish" after a 2-week private test (2,400 monthly players). D1 retention 21% (target 25%), average session 9 min, 14 bug reports about the shop button overlapping on small phones.

1. **Streams for next month:** quality 30% (the shop overlap and two DataStore warnings), activation 40% (D1 below target), retention 30%, monetisation 0% until D1 is fixed.
2. **Opportunities from feedback and analytics:** "don't know what to do after first catch" (funnel drop at step 3), "nothing to come back for tomorrow" (D1), "want to trade fish" (Discord poll, 900 voters — loud, but tied to neither metric yet).
3. **RICE** (script output in section 10): fix shop overlap 2,800 → daily login streak 960 → new area 480 → pets 150 (reach guessed) → trading 112.5.
4. **Decision:** next update = overlap fix + a guided first 3 minutes (activation) + daily streak (D1). Trading goes to Later with a public reason ("trading needs anti-scam systems; after retention is healthy"). Pets need evidence: a fake-door "Pets coming?" button in the shop to measure clicks ([[Validating App Ideas]]).

Read with [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]] and [[Trading System Walkthrough]].

## Pitfalls
- **False precision.** RICE 85.3 vs 75 is a tie. Look at the order of magnitude.
- **Inflating confidence** for the feature you secretly want. Confidence is 50% unless you have evidence.
- **Reach from loud users only.** Count distinct people, weigh paying users and churn reasons.
- **Changing the effort unit** between rows (hours vs sessions). Keep one unit.
- **Scoring daily.** It becomes procrastination. Monthly is enough.
- **Ignoring strategy.** A high-RICE feature that breaks your promise ("no account needed") is still a no.

- **Scoring solutions instead of problems.** Group requests into opportunities first.
- **Growth work before activation is fixed.** New users into a leaky first session mostly produce churn and bad reviews.

## Quick reference

| Framework | Formula / output | Scale |
|---|---|---|
| RICE | R × I × C ÷ E | I: 3/2/1/0.5/0.25 · C: 100/80/50% |
| ICE | I × C × E (or average) | 1–10 each |
| Kano | Category per feature | A / P / M / I / R / Q |
| MoSCoW | Must / Should / Could / Won't | Musts ≤ ~60% effort |
| Severity × frequency | P0–P3 | — |

## FAQ

**Which framework should I start with?**
RICE in a table in the product note, re-scored monthly, with P0/P1 bugs always on top. Add Kano only when you're unsure whether a feature is expected or a delighter.

**Where do I get Reach numbers without analytics?**
Count distinct people asking in your feedback log, support tickets and Discord, weighting paying users higher. If you have to guess, set confidence to 50% and say so ([[Product Metrics for Solo Builders]]).

**Should paying users' requests count more?**
Usually yes — they've proved they value the product. Weight them (for example, count each paying user as 2 in Reach) but watch for one big customer steering the product away from its promise.

**How do I prioritise tech debt against features?**
Give it a fixed share (10–15% of sessions) instead of scoring it with RICE. Raise the share when every change is slow or breaks something.

**How often should I re-prioritise?**
Monthly for features; immediately for P0/P1 bugs. Re-scoring weekly turns into procrastination.

**What about Roblox games — does RICE work?**
Partly. Reach and impact are better measured by retention, session length and revenue per visit from Roblox analytics; urgency matters more because trends move fast. Use cost of delay for event and trend content ([[Analytics, Live Ops and Events]]).

**How do I say no without upsetting users?**
Thank them, log it, explain the reason in one line (usually the product's promise or one-person limits), and offer a workaround. Public "Not planned" lists reduce repeat requests.

**What's an opportunity solution tree in one sentence?**
A tree from one outcome metric, to the user problems ("opportunities") that block it, to candidate solutions for each — so you pick problems before features.

**How do I prioritise bugs against features?**
Bugs first by severity × frequency (section 5); then give the quality stream its monthly share. A P0 or P1 jumps every queue.

**Players vote for a big feature (trading, pets). Do I build it?**
Votes measure interest, not impact on retention or revenue. Check which metric it moves, estimate it honestly, and consider a fake door or a small test first.

## Unverified / changes fast
- ICE's arithmetic (multiply vs average) varies by source.
- The work-type split in section 7 is a rule of thumb, not a published benchmark.
- The Kano evaluation table cell placements are the commonly published version, not checked against Kano's original paper.

- The stream shares in section 12 are starting points from practice, not published benchmarks.

## Real-world references
- [[Reading List - Books for App and Game Developers]] — product management books (Inspired, Continuous Discovery Habits and similar).
- [[Indie Desktop App Case Studies]] — what small products chose to build next, and why.
- [[Gaming Utility Teardowns]] — competitor feature sets to compare your backlog against.
- [[Reusable Feature Blueprints]] — Build Kit: effort ranges to sanity-check the Effort column.
- [[Definition of Done Checklists per App Type]] — Build Kit: so "done" means the same across scored items.
- Intercom, "RICE: Simple prioritization for product managers" — https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/
- Don Reinertsen on cost of delay — *The Principles of Product Development Flow* (Celeritas, 2009).

## Sources
- https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/ — RICE origin and scales
- https://resources.rework.com/libraries/project-management/rice-prioritization — RICE explainer
- https://www.productplan.com/glossary/ice-scoring-model — ICE
- https://growthmentor.com/glossary/ice-scoring-model — ICE (averaging variant)
- https://en.wikipedia.org/wiki/Kano_model — Kano categories (domain corrected from wikipedia.com on 2026-11-28)
- https://www.qualtrics.com/experience-management/research/kano-analysis — Kano questionnaire
- https://www.surveymonkey.com/learn/market-research/kano-model-prioritize-features — Kano survey practice

- Teresa Torres, *Continuous Discovery Habits* (Product Talk, 2021) — opportunity solution trees (from general knowledge; not re-fetched).
- `rice.py` in section 10 was written and run for this note on 2026-12-01 (Python 3.15, sample data).

## Related
- [[Localisation Planning as a Roadmap Item]] — language scorecard
- [[MVP Scoping and Estimation]] — MoSCoW for one release
- [[User Feedback Loops and Building in Public]] — where the themes come from
- [[Roadmaps and Release Planning]] — where the winners go
- [[Product Metrics for Solo Builders]] — real reach and retention numbers
- [[App Idea Evaluator]] — scoring whole ideas
- [[Product & Process MOC]]

- [[Retention Mechanics That Work]] — what moves retention in apps and games
- [[Trading System Walkthrough]] — the cost behind a "just add trading" request

