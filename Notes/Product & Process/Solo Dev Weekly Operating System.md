---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, process, planning, routine]
source: claude-chat
cssclasses: [sec-product]
type: walkthrough
summary: "The whole solo-dev week on one page: rituals (review, plan, maker blocks, card sessions, admin, release, public post) and their files, an AI-agent card session minute by minute, the idea-to-shipped pipeline mapped onto weeks, pre- and post-launch week splits, product-specific weeks (Roblox live-ops, Discord bot, mobile app), a weekly scorecard, monthly and quarterly overlays, and how an AI assistant fits in."
use-when: ["setting up a repeatable weekly routine for building apps and games", "you have the templates but no rhythm tying them together", "restarting after a break or a busy period", "deciding where AI agent work, feedback and posts fit in the week", "onboarding an AI assistant to how you work"]
level: beginner
---

# Solo Dev Weekly Operating System

> [!summary] TL;DR
> - The week has **five fixed rituals**: **review + plan** (once, ~35 min), **maker blocks** (1–2, 2–4 h), **card sessions** (45–90 min), **admin slots** (15–30 min), and **one public post**.
> - Each ritual has **one input and one output file**: board, `NEXT.md`, feedback log, CHANGELOG, review note. If it doesn't produce an output, drop it.
> - **Weekly goal = one shippable outcome.** Cards fill to 80% of real hours.
> - **Monthly** adds metrics, prioritising and the kill check; **quarterly** adds roadmap and risk review.
> - **AI agents** do the typing in card sessions and draft reviews; **you** keep decisions, reviews of diffs and the weekly goal.

## Use this note when
- You've read the planning, review and focus notes and want them as one routine.
- You're starting a new project or coming back from a pause.
- You want an AI assistant to understand your week.

Read something else if: board and weekly-plan details → [[Solo Planning and Task Management]]; the review templates → [[Weekly and Monthly Review Template]]; schedules for your life situation and burnout → [[Focus, Time and Burnout for Part-Time Devs]].

## 1. The rituals

| Ritual | When | Length | Input | Output |
|---|---|---|---|---|
| **Weekly review** | Same evening each week | 15 min | Last week's board, metrics, feedback log | Review note |
| **Weekly plan** | Straight after the review | 20 min | Review, backlog, roadmap Now | Weekly goal + This-week cards |
| **Maker block** | 1–2 per week, high energy | 2–4 h | First hard card + `NEXT.md` | Merged slice, updated `NEXT.md` |
| **Card session** | 1–3 per week | 45–90 min | One S-size card | Card in Review/Done |
| **Admin slot** | 1–3 per week | 15–30 min | Inbox, Discord, email, AI diffs | Empty inbox, replies, logged feedback |
| **Release** | When a version's exit criterion passes | 1–2 h | Unreleased changelog, ship checklist | Tagged build, release notes |
| **Public post** | Once, after the review | ≤ 30 min | The review's "what got done" | One post with a GIF |

Rule: **admin never goes in a maker block**, and **nothing new starts in an admin slot**.

## 2. The files

```text
Vault (Obsidian)                         Repo
Projects/<Product>.md   status, links    CLAUDE.md        agent rules
Spec — <Product>        spec             docs/SPEC.md     agent spec (or link)
Board — <Product>       Kanban           docs/TASKS.md    slices
Feedback — <Product>    feedback log     docs/NEXT.md     session handoff
Reviews/Review W48 2026 weekly review    CHANGELOG.md     Unreleased + releases
Idea Inbox              captured ideas
```

One home per fact: the board holds tasks, the feedback log holds feedback, CHANGELOG holds changes. Link, don't copy.

## 3. A week, step by step

### Sunday evening — review + plan (35 min)
1. Fill the weekly review ([[Weekly and Monthly Review Template]]): numbers, done, not done and why, feedback themes, energy.
2. Empty the board Inbox: bugs → Backlog with labels, ideas → Idea Inbox, feedback → log.
3. Write **one weekly goal**: "By Saturday: import from text works in a test build."
4. Pull cards that serve the goal up to **80%** of honest hours.
5. Prepare the first card: acceptance criteria, linked files, a drafted agent brief ([[Writing Specs for AI Coding Agents]]).
6. Draft the public post from section 2 of the review ([[User Feedback Loops and Building in Public]]).

### Maker block (Saturday morning, say)
1. 2-minute start: open `NEXT.md`, run the app.
2. Hardest card first. With an agent: explore → plan → approve → code → verify ([[Working with AI Coding Assistants]]).
3. Review the diff yourself; commit; add the changelog line.
4. 5-minute stop: write the next step, move the card, close everything.

### Card session (a weekday evening)
- One S card only. If it isn't done when the session ends, write the next step — don't stay up.
- Good fits: a UI screen, a test, a bug fix, an agent task you review next session.

### Admin slot (15–30 min)
- Reply to feedback ("logged, thanks — what were you trying to do?").
- Triage new bugs with the severity table ([[Prioritisation Frameworks]]); P0 → fix now, everything else → Backlog.
- Review an agent diff that ran while you were away.
- Post the weekly update (scheduled).

## 4. Three ready-made weeks

### "Student term" (~7 h)

| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|
| Admin 20 min | — | Card 75 min | — | Off | Maker 3 h | Review + plan 35 min, post |

### "Day job" (~10 h)

| Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|
| — | Card 90 min | Admin 20 min | Card 90 min | Off | Maker 3 h | Maker 2 h + review/plan |

### "Launch week" (sprint, then cool-down)

| Day | Focus |
|---|---|
| Mon–Wed | Last-20% items, ship checklist ([[Finishing, Shipping and Killing Projects]]) |
| Thu | Release + announcements ([[Launch Plan Template]]) |
| Fri–Sun | 72-hour watch: crash reports, replies, hotfix |
| Next week | **Cool-down**: no new features, light hours, rest day kept |

## 5. Monthly and quarterly overlays

| Rhythm | When | Adds |
|---|---|---|
| **Monthly** (45 min) | First weekend of the month, replaces that week's review | Metrics table ([[Product Metrics for Solo Builders]]), fudge factor, project health and kill check, RICE top 3, idea triage, life fit |
| **Betting** | Same session | Pick the next 4–6 week bet; update roadmap Now/Next ([[Roadmaps and Release Planning]]) |
| **Quarterly** (90 min) | Every third month | Promise check, main-project choice, licence/pricing/platform risks, clean-up, prune CLAUDE.md |

## 6. Where AI fits

| Task | Who |
|---|---|
| Drafting agent briefs from the spec | You (agent can draft, you edit) |
| Writing code and tests in card sessions | Agent, you review |
| Session handoff (`NEXT.md`) | Agent drafts at the end of a session |
| Changelog line, release-notes draft | Agent drafts, you rewrite the headline |
| Weekly review facts (cards done, releases, feedback count) | Agent can pre-fill from files |
| Weekly goal, priorities, kill decisions, energy check | **You only** |
| Replies to users | You (templates help) |

Prompt to onboard an assistant to the week:

```text
Read Projects/<Product>.md, the board, docs/NEXT.md and the last weekly review.
Tell me: this week's goal, the first unchecked card, its acceptance criteria,
and anything blocking it. Don't start coding until I confirm.
```

## 7. Restarting after a break
1. Read the last review and `NEXT.md` (10 min).
2. Run the app; fix the build if it rotted (update SDK/deps in a separate card).
3. Do a short review now; set a **small** first goal (one card).
4. Post "I'm back — here's what's next" if you announced the pause.

## 8. File templates

**`docs/NEXT.md` (session handoff, overwritten each session):**

```markdown
# NEXT — updated <date time>
Weekly goal: <one outcome>
Current card: <#id title> — link
Where I stopped: <file:line or screen>, state: <tests green / 1 failing: name>
Next step (one action): <e.g. "make PinsViewModel.Save write the collection ID">
Watch out: <gotcha discovered today>
Agent brief ready? <yes: docs/tasks/T7.md / no>
```

**`Projects/<Product>.md` (vault project note):**

```markdown
---
status: active | maintenance | paused | killed
version: 1.0.1
next-review: 2026-12-06
---
# <Product>
Promise: <one sentence from the spec>
Links: [[Spec — <Product>]] · Board · Feedback log · Repo · Store page · Roadmap
## Now
- Bet: <theme>, appetite <n weeks>, ends <date>
## Decisions
- <date> — <decision and why>
## Numbers (monthly)
- see Reviews/
```

**Feedback log row:**

```markdown
| Date | Who (handle, paid/free) | Channel | Said (paraphrase) | Theme | Action |
|---|---|---|---|---|---|
| 2026-12-02 | @kai (paid) | Discord | Can't group pinned snippets | collections | +1 on #41 |
```

## 9. Running more than one product in the week

Most weeks should serve **one** product. When you run a paid utility plus a Roblox game plus a side project:

| Product state | Weekly allowance | Where it goes |
|---|---|---|
| **Active** (one only) | All maker blocks + card sessions | Main goal |
| **Maintenance** | One admin slot (bugs, support, compatibility) | Monday slot |
| **Fun budget** | One capped 2-hour slot | Friday, hard stop |
| **Paused** | Nothing; pinned "paused until <date>" note | — |

Switch which product is active only at the monthly review, never mid-week. Context switching between a C# tray app and Luau costs a whole session of warm-up for most people.

## 10. Inbox triage rules (admin slot)

| Arrives | Rule | Time |
|---|---|---|
| Crash / data loss report | P0: reproduce now or schedule today; reply "on it" | Immediately |
| Bug with workaround | Backlog with label + severity; reply with workaround | 2 min |
| Feature request | Feedback log row; reply "logged, what were you trying to do?" | 1 min |
| How-to question | Reply with the FAQ link; if no FAQ exists and it took > 2 min, write one ([[Documentation for Solo Products]]) | 2–5 min |
| Refund request | Follow the policy; process the same day ([[Customer Support and Refunds Playbook]]) | 5 min |
| Partnership / press | Star it; answer in the next admin slot with the press kit | 5 min |
| Abuse / spam | Delete, block; don't engage | 0 min |

Batch replies; don't reply live during maker blocks. Turn on Discord/email notifications only for a `#bugs-urgent` channel or a P0 keyword.

## 11. Automations that save ritual time

| Automation | Saves | How |
|---|---|---|
| Weekly review pre-fill | 5 min | Dataview query of cards done; or ask an agent to read the board and git log ([[Weekly and Monthly Review Template]]) |
| Changelog drafts | 10 min/release | Conventional commits → release-notes draft ([[Versioning, Changelogs and Release Notes]]) |
| Build + sign on tag | 30 min/release | GitHub Actions pipeline ([[Template - GitHub Actions Release Pipeline for a Windows App]]) |
| Crash digest | Daily checking | Crash tool's daily email or Discord webhook |
| Sales digest | Compulsive checking | Payment provider's weekly email; read it in the review only |
| Scheduled post | Posting time | Write in the review, schedule for the next day |

Automate the **fact-gathering**, never the decisions.

## 12. What great looks like (a healthy week)

At the weekly review, a good week answers yes to most of these. Two or more "no" answers two weeks running means the system needs adjusting, not more effort.

- [ ] One outcome shipped, merged or tested by a real person (not just "worked on").
- [ ] `NEXT.md` was current at the end of every session.
- [ ] No AI-written diff waited more than 48 hours for review.
- [ ] Every user message got a reply within the promised time (say 48 h).
- [ ] Feedback was logged, not just read.
- [ ] Planned hours ≤ 80% of real hours, and actual hours within ±25% of plan.
- [ ] At least one evening fully off.
- [ ] The board shows ≤ 2 cards in Doing.

### Weekly scorecard (paste into the review)

| Measure | This week | Target | Why it matters |
|---|---|---|---|
| Outcomes shipped/tested | | ≥ 1 | Progress you can show |
| Cards done / planned | | ≥ 70% | Planning accuracy |
| Review queue (unreviewed agent diffs) | | 0–2 | Review debt hides bugs |
| Oldest unanswered user message (h) | | ≤ 48 | Products die from silence |
| Open P0/P1 bugs | | 0 | Quality floor |
| Hours worked / planned | | 0.75–1.25 | Sustainability |
| Energy (1–5) | | ≥ 3 | Burnout early warning |

## 13. An AI-agent card session, minute by minute (90 min)

| Minutes | Step | Output |
|---|---|---|
| 0–5 | Open `NEXT.md` and the card; start a fresh agent session | Agent restates the task and the first step |
| 5–15 | Paste or link the task brief; agent explores and plans | Short plan you approve or cut |
| 15–25 | Agent writes acceptance tests; you see them fail | Failing tests |
| 25–60 | Agent implements in small steps; you watch and interrupt drift | Green targeted tests |
| 60–70 | Full verify (tests, types, lint) + your manual check | Evidence pasted |
| 70–82 | You read the diff with the review checklist ([[Reviewing AI-Generated Code Checklist]]) | Fix requests or approval |
| 82–88 | Commit, CHANGELOG line, tick the card | One clean commit |
| 88–90 | Agent writes `NEXT.md` (done / next / gotchas) | Handoff for next time |

If minute 60 arrives and the targeted tests aren't green, stop building, ask the agent for its hypothesis, and decide: shrink the card or carry it with a precise `NEXT.md`. Don't let a card session silently turn into a maker block. The loop in depth: [[Working with AI Coding Assistants]].

## 14. From idea to shipped, mapped onto weeks

A typical first product at ~8–10 hours a week. Each row is the main ritual focus; the weekly review and plan still happen every week.

| Week | Focus | Exit check | Notes to use |
|---|---|---|---|
| 0 | Idea filter and pick | Idea card passes the five-minute filter | [[Finding App Ideas]] |
| 1–2 | Validate (interviews, smoke test) | Evidence from strangers; G0 gate | [[Validating App Ideas]] |
| 3 | Spec + spike the riskiest slice | Rubric ≥ 14/20; G1 gate | [[One-Page Spec Template]], [[MVP Scoping and Estimation]] |
| 4–9 | Build bet (vertical slices) | Musts pass ACs; G2 gate | [[Writing Specs for AI Coding Agents]] |
| 10 | Beta + polish pass | G3 gate; testers active | [[Running a Beta Programme End to End]] |
| 11 | Launch week (sprint, then cool-down) | Ship checklist; 72-hour watch | [[Finishing, Shipping and Killing Projects]], [[Launch Plan Template]] |
| 12 | Cool-down + retro | Retro written; roadmap updated | [[Weekly and Monthly Review Template]] |
| 13+ | Post-launch rhythm (below) | Monthly metrics | [[Product Metrics for Solo Builders]] |

## 15. Pre-launch vs post-launch week splits

After launch, support and maintenance take real time. Plan the split explicitly or features will quietly eat it.

| Phase | Building | Support + feedback | Maintenance / bugs | Marketing / posts |
|---|---|---|---|---|
| Pre-launch | 75% | 5% | 10% | 10% |
| Launch month | 25% | 30% | 25% | 20% |
| Steady state (product growing) | 50% | 20% | 15% | 15% |
| Maintenance mode | 0–10% | 40% | 40% | 10–20% |

These are starting splits, not measured figures. Check them against your time log monthly.

## 16. Product-specific weeks

### Roblox experience in live-ops (fortnightly updates)

| Week A (update week) | Week B (build week) |
|---|---|
| Mon–Wed: finish content behind a flag; test place with 2+ accounts | Maker block: next update's main content |
| Thu: mobile check, DataStore migration test | Card sessions: balance tweaks from analytics |
| Fri: thumbnail/icon refresh, update notes, group post drafted | Admin: Discord/group replies, bug reports triaged |
| Sat: flip the flag at the announced time; watch concurrent users and errors for 2 h | Review: retention and revenue per visit vs last update |
| Sun: review + plan | Every 3rd cycle: cool-down, no new content |

See [[Analytics, Live Ops and Events]] and [[Building a Roblox Community - Groups, Discord and Update Cadence]].

### Discord bot with a support server

- Daily 10-minute admin slot: support channel, error log, command failure rate.
- One card session for bugs every week, before any feature work.
- Deploy on a day you can watch the error log for 2 hours; canary bot first for risky changes.
- Weekly post in `#changelog`, even if it's only fixes.

### Mobile app after store launch

- Read new store reviews twice a week; reply within 48 h ([[User Feedback Loops and Building in Public]]).
- Crash dashboard check in every admin slot; a new top crash beats any feature card.
- Release every 2–4 weeks; phased rollout; never submit right before you're away.

## 17. Common AI mistakes in running the week

| Mistake | Fix |
|---|---|
| Agent proposes a plan that fills 100% of hours with features | "Plan to 80% of real hours; reserve support and review time first." |
| Pre-filled review that only lists done cards | Ask for misses, carried cards and the review queue too |
| Agent starts coding when asked to "get oriented" | Onboarding prompt ends with "Don't start coding until I confirm." |
| Multiple long agent runs queued with no review time | Cap work-in-progress at what you can review this week |
| Treats every feedback item as a card | Log first, group monthly, then prioritise ([[Prioritisation Frameworks]]) |

## Decision guide

| Week went like… | Next week |
|---|---|
| Goal hit, energy fine | Same rhythm; slightly bigger goal |
| Goal missed, cards too big | Split cards; same hours |
| Goal missed, life busy | Maintenance week: admin slot only |
| Energy low two weeks running | Lighter week, check [[Focus, Time and Burnout for Part-Time Devs]] |
| Release this week | Use the launch-week layout |
| Two products both "urgent" | Pick one as active; the other gets the maintenance slot |
| Admin overflowing | FAQ links, batch replies, cut a channel |

## Worked example

**Week 49, 2026 (2026-11-29 to 2026-12-05) — ClipNest (clipboard tray tool) active, Roblox game as fun budget, Discord bot paused.** Honest hours this week: 9.

**Sunday 2026-11-29 — review (15 min):**

```markdown
## Review W48 2026
Numbers: 352 installs (+8%), 16 sales, 1 refund, crash-free 99.4%
Done: "ignore this app" option (#38), P1 large-image crash (#44), FAQ "where is my history stored?"
Not done: collections spike — card too big (L), split into 3
Feedback: 5 new (3 collections, 1 image previews, 1 price); 2 thanks
Energy: M — Friday Roblox session ran late again
```

**Plan (20 min):**

```markdown
## Plan W49
Goal: by Saturday, a beta build where a pinned item can go into "Work" or "Personal".
Cards (80% of 9 h ≈ 7 h):
- #41a Collection model + stable IDs (survive rename and export) — M — maker block Sat
- #41b Pin model: collection field + JSON migration — S — Wed card session (agent)
- #41c Pins UI: Collections picker — S — next week
- #47 Bug: tray tooltip shows the previous item — S — Wed if time
Admin: Mon 30 min · Fun: Fri Roblox 2 h (hard stop 20:00)
Post: Sunday GIF of the collections picker mock
```

**Session log:**

| Day | Ritual | What happened | Output |
|---|---|---|---|
| Mon | Admin 30 min | 4 replies, 2 log rows, 1 refund processed, new FAQ "why are some copies not saved?" | Inbox zero |
| Wed | Card 90 min | Briefed agent on `#41b` with acceptance tests; reviewed diff; migration test added | `#41b` → Done |
| Fri | Fun 2 h | Roblox: fish rarity reveal sound + tween; stopped 20:00 | Place v14 saved |
| Sat | Maker 3 h | `#41a`: collection IDs stable across rename, export and re-import; one old settings file needed a default collection | `#41a` → Done, NEXT.md written |
| Sun | Review + plan | Goal hit (beta build to 6 testers Sunday night) | Review W49 |

**Public post (Sunday, 10 min):**

```text
ClipNest devlog W49: pinned collections are in beta 🎯
Pins can now go into "Work" or "Personal". Next week: make your own collections.
Beta testers — build 1.1.0-beta.1 is in #beta. (GIF)
```

**What the system caught:** the L-size card split in the review stopped a second wasted maker block, and the hard stop on Friday protected Saturday morning's energy.

## Pitfalls
- **Skipping the review** "because there's no time" — that's when planning goes wrong.
- **More rituals than hours.** If admin eats all the time, cut channels.
- **Weekly goal as a list.** One outcome.
- **Letting the agent set priorities.** It optimises for the prompt, not the product.
- **No rest day.** The system must survive a year, not a sprint.

## Checklist
- [ ] Review + plan slot in the calendar
- [ ] 1–2 maker blocks protected
- [ ] Files set up (board, feedback log, NEXT.md, CHANGELOG, review folder)
- [ ] Weekly post template ready
- [ ] Monthly review date set
- [ ] Rest day decided
- [ ] One active product; others in maintenance, fun budget or paused
- [ ] Inbox triage rules pinned where you reply
- [ ] Fact-gathering automated (board query, digests)

## FAQ

**What's the smallest version of this system that still works?**
A weekly 30-minute review + plan, one maker block, and `NEXT.md` at the end of every session. Add the other rituals when those three are habits.

**What if I miss the Sunday review?**
Do a 10-minute version the next time you sit down — numbers, one goal, first card. Skipping it entirely is what makes weeks drift.

**Should I plan in Obsidian or GitHub?**
Either; keep tasks in one place. Code-linked cards (bugs, slices) suit GitHub Issues/Projects; thinking, specs and reviews suit the vault. Link the two ([[Solo Planning and Task Management]]).

**How do I fit a Roblox game and a desktop app into the same week?**
One is active, the other gets a capped slot. Don't alternate days; the context switch between stacks eats sessions.

**Is a weekly public post really necessary?**
Not necessary, but it's the cheapest marketing and accountability you'll get. Keep it to 10 minutes and a GIF; skip it in pause weeks.

**Can an AI agent run my week?**
It can pre-fill the review, draft the plan from the board and write `NEXT.md`. The goal, priorities and kill calls stay yours — it optimises for the prompt, not the product.

**How many agent sessions should I run per week?**
As many as you can review properly. For most part-time developers that's 2–5 card-sized diffs a week. More output than review capacity is a liability, not progress.

**What if user support eats the whole week after launch?**
That's normal for 2–4 weeks. Batch replies in admin slots, write FAQ entries for repeat questions ([[Documentation for Solo Products]]), and fix the top cause of tickets before new features.

**Should weekends be maker blocks?**
If that's where your energy is. Protect at least one full day off per week; a schedule you can keep for a year beats an intense month.

## Unverified / changes fast
- Session lengths and week layouts are practice-based suggestions, not research findings.

- The pre/post-launch time splits and the 90-minute card-session layout are practice-based starting points, not measured data.

## Real-world references
- [[Reading List - Books for App and Game Developers]] — books on habits, deep work and solo business.
- [[Blogs, Newsletters and Communities]] — devlog and build-in-public communities.
- [[Indie Desktop App Case Studies]] — how solo app makers spend their weeks after launch.
- [[Agentic Coding Workflow - Plan, Build, Verify]] — Build Kit: the card-session loop with an agent.
- [[Git Conventions and Templates]] — Build Kit: commit and branch habits that feed changelogs.
- Paul Graham, "Maker's Schedule, Manager's Schedule" — https://www.paulgraham.com/makersschedule.html
- Shape Up — https://basecamp.com/shapeup (cycles and cool-down).

## Sources
- No new web sources; this note combines the cited material in [[Solo Planning and Task Management]], [[Focus, Time and Burnout for Part-Time Devs]] (Paul Graham's maker schedule) and [[MVP Scoping and Estimation]] (Shape Up cycles).

## Related
- [[Solo Planning and Task Management]]
- [[Weekly and Monthly Review Template]]
- [[Focus, Time and Burnout for Part-Time Devs]]
- [[Working with AI Coding Assistants]]
- [[Roadmaps and Release Planning]]
- [[Running Multiple Products - Portfolio Planning for One Person]] — when the week covers several live products
- [[Product & Process MOC]]

- [[Launch Plan Template]] — launch week in detail
- [[Analytics, Live Ops and Events]] — Roblox live-ops weeks
- [[Reviewing AI-Generated Code Checklist]] — the review step in a card session

