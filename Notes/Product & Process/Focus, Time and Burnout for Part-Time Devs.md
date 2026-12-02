---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, wellbeing]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How to make steady progress on apps and games with 5–15 hours a week around school, uni or a job: time audit, maker blocks vs short slots, three sample weekly schedules, session start/stop rituals, focus techniques, motivation, and WHO-based burn-out warning signs with a recovery plan."
use-when: ["planning side-project time around school, uni or a job", "short sessions keep getting wasted on getting started", "motivation is dropping or you dread opening the project", "planning around exams, deadlines or busy seasons", "you suspect you're heading for burnout"]
level: beginner
---

# Focus, Time and Burnout for Part-Time Devs

> [!summary] TL;DR
> - **Measure your real hours** for one week first. Most part-timers have fewer long blocks and more short ones than they think.
> - Protect **1–2 maker blocks (2–4 h)** a week for hard work; use **15–30 min slots** for admin, feedback and AI-diff review.
> - **End every session with a written "Next step"** so the next session starts in seconds.
> - **Declare pauses** for exams and busy periods. A declared pause is a plan; a silent one drains motivation.
> - WHO's burn-out dimensions — **exhaustion, cynicism/mental distance, reduced effectiveness** — are your warning lights. Respond by cutting scope, taking a real break and talking to someone if it spills into life.

## Use this note when
- You have limited, irregular hours and want them to count.
- You keep starting sessions and finishing nothing.
- The project has started to feel like a chore or a weight.

Read something else if: you want the board and weekly plan → [[Solo Planning and Task Management]]; you want the full week laid out → [[Solo Dev Weekly Operating System]]; you want reflection templates → [[Weekly and Monthly Review Template]]; you're deciding whether to stop a project → [[Finishing, Shipping and Killing Projects]].

## 1. Know your real hours

Before planning anything, measure one normal week.

```markdown
## Time audit — week of <date>
| Day | Free blocks (start–end) | Energy (H/M/L) | Used for project? |
|---|---|---|---|
| Mon | 19:00–21:00 | M | |
| … | | | |
Total realistic project hours: __
Best block of the week: __
Things that ate time unexpectedly: __
```

Most students and hobbyists find they have **fewer long blocks than they thought, and more short ones.** Plan for that.

### Energy map
Note *when* you think best. Hard work (architecture, tricky bugs, game feel) goes in high-energy blocks; admin and polish go in low-energy ones. A 90-minute high-energy block often beats a 3-hour tired one.

## 2. Maker blocks vs short slots

Paul Graham's essay *Maker's Schedule, Manager's Schedule* argues that people who make things need long uninterrupted stretches, while managers' days run in hour-long slots — and that a single meeting in the middle of a maker's block can ruin it.

Translate that to part-time work:

| Block length | Use it for |
|---|---|
| **2–4 h (maker block)** — 1–2 per week | Hard thinking: new systems, tricky bugs, core game feel, architecture |
| **45–90 min** | One small card: a UI screen, a test, a single AI task + review |
| **15–30 min** | Admin: emptying the inbox, replying to feedback, writing a devlog, triaging bugs, reviewing an AI diff |

Protect your 1–2 maker blocks like appointments. Do **admin in short slots**, never in a maker block.

## 3. Sample weekly schedules

### Student (term time, ~8 h)

| Day | Slot | Use |
|---|---|---|
| Mon | 20:00–20:30 | Inbox, feedback replies |
| Wed | 19:30–21:00 | One small card |
| Sat | 10:00–13:00 | **Maker block** |
| Sun | 17:00–17:45 | Weekly review + plan + build-in-public post |
| Other days | — | Off (homework, friends, rest) |

### Full-time job (~10 h)

| Day | Slot | Use |
|---|---|---|
| Tue | 20:00–21:30 | One card |
| Thu | 20:00–21:30 | One card or AI task + review |
| Sat | 09:00–12:00 | **Maker block** |
| Sun | 09:00–11:00 | Second maker block (optional) + review |
| Fri | — | Always off |

### Weekend only (~6 h)

| Day | Slot | Use |
|---|---|---|
| Sat | 10:00–13:00 | **Maker block** |
| Sun | 10:00–12:00 | Card + polish |
| Sun | 12:00–12:45 | Review + plan |
| Weekday | 15 min, once | Reply to bugs only |

### Holiday sprint (~20 h for 2 weeks)
Two maker blocks a day max, one full rest day a week, and a fixed stop date. Sprints are for features; maintenance happens in term time.

## 4. Start fast, stop well

**Starting** is the expensive part of short sessions.
- End each session by writing **"Next step:"** — a single concrete action — at the top of the card or in a `NEXT.md` file.
- Leave a failing test or a `// TODO(next): …` comment where you stopped, so you resume in seconds.
- Keep the project runnable at all times; never end on a broken build if you can avoid it.
- Ask your AI agent to write the handoff for you at the end of a session ([[Working with AI Coding Assistants]]).

**Session template:**

```markdown
## Session <date> (<length>)
Goal (one card): 
Done:
Blocked by:
Next step (for future me): 
```

**Start ritual (2 minutes):** open `NEXT.md` → open the card → run the app → do the next step. No email, no Discord, no stats first.

**Stop ritual (5 minutes):** commit → write next step → tick the card or move it → close everything.

## 5. Focus techniques that suit solo devs
- **One card in Doing.** Context switching is the biggest hidden cost.
- **Phone in another room** during maker blocks; notifications off on PC (Windows Focus / Do Not Disturb).
- **Timeboxing** (e.g. 25–50 min work + 5–10 min break) for low-energy days.
- **"Two-minute start":** commit to just opening the project and reading the next step. Often you'll keep going.
- **Close side quests:** a new idea mid-session goes to the Idea Inbox ([[Finding App Ideas]]), not into code.
- **Batch AI work:** brief the assistant, let it run while you do a short admin task, then review with full attention.
- **Block distracting sites** during maker blocks (browser extension or hosts file).
- **Music without lyrics** or the same playlist every session as a "focus cue".

## 6. Student / hobbyist calendar
- **Term time / busy weeks:** maintenance mode. 1 short session for bugs and feedback, nothing new.
- **Holidays / quiet weeks:** feature sprints with longer blocks.
- **Exam / deadline periods:** **pause officially.** Write "Paused until <date>" on the board and in your public channel. A declared pause isn't failure; a silent, guilty one drains motivation.
- Plan your appetite ([[MVP Scoping and Estimation]]) in *calendar weeks you actually have*, not ideal weeks.
- Put known busy periods into the monthly review's "life fit" section a month ahead.

**Pause notice template:**

```text
<Project> is paused until <date> for exams. Bug reports still welcome —
I'll read them when I'm back. Current version <x.y.z> keeps working.
```

## 7. Motivation that lasts
- **Visible progress:** a "Done" column you can see, a weekly GIF, a changelog that grows.
- **Small public commitments:** a weekly post ([[User Feedback Loops and Building in Public]]) or a friend you report to.
- **Users, even five:** nothing motivates like someone waiting for your next version.
- **Finish small things:** a game-jam-sized project completed teaches more than a dream project abandoned ([[Finishing, Shipping and Killing Projects]], [[Scope Control and Game Jams]]).
- **Separate identity from project:** a project failing isn't you failing.
- **Fun budget:** one session a month on something purely fun (a shader, a sound, a silly feature) keeps the spark.
- **Compare with your past self**, not with someone's highlight reel on social media.

## 8. Burnout

The WHO describes burn-out (in ICD-11) as an *occupational phenomenon* — not a medical condition — resulting from chronic workplace stress that hasn't been successfully managed. It has three dimensions: **exhaustion**, **mental distance or cynicism** about the work, and **reduced effectiveness**. Strictly it refers to work, but side projects stacked on study or a job feed the same pattern.

**Early warning signs (check monthly):**
- [ ] Dread opening the project, not just low energy.
- [ ] Cynical about users or the idea ("nobody will care anyway").
- [ ] Sessions happen but nothing finishes.
- [ ] Sleep, school/work or friends are being sacrificed for the project.
- [ ] Checking stats/sales/socials compulsively.
- [ ] Irritable with users or testers.
- [ ] Coding late at night "to catch up" most weeks.

Two or more ticked for a few weeks → act:
1. **Cut scope** (move half the Musts to Won't, or ship what exists).
2. **Take a declared break** (1–4 weeks, no guilt, no "quick fixes").
3. **Reduce public pressure** (pause posting, hide metrics).
4. **Change the type of work** (art, music, docs, playtesting instead of code).
5. If low mood, anxiety or exhaustion spill into the rest of life, **talk to someone** — a friend, family, a school/uni counsellor or a doctor. This note isn't medical advice.

### Recovery plan template

```markdown
## Break — <project> — <start> to <end>
Why: 
What I'm NOT doing: code, stats, socials for this project
What stays on: auto-reply / pinned "paused" message
Return check (on <end>): do I want to come back? (Y/N/later)
First small task when I return: 
```

**Prevention rules:**
- A weekly hour cap you don't exceed (decide it in the weekly plan).
- At least one full day a week with zero project work.
- No coding after a fixed time on school/work nights.
- Don't run two projects through the same crunch period.
- Launch weeks are sprints with an end date, followed by a cool-down week.

**Places to talk (free):** start with your doctor, and students usually have a free counselling service at their school, college or university.
- **UK:** NHS 111 for urgent but non-emergency help; Samaritans on 116 123 (24/7, UK and Ireland); Mind's information line; Shout (text 85258). Emergency: 999.
- **US:** 988 Suicide & Crisis Lifeline (call or text 988, 24/7). Emergency: 911.
- **EU:** many countries run an emotional-support line on 116 123. Emergency: 112.
- **Elsewhere:** find a local line at findahelpline.com.

## 9. What part-time hours add up to

Plan the year in real hours. Effective hours are lower than calendar hours: assume about **70%** of a scheduled block is real work once you count start-up, interruptions and review.

| Weekly hours | Weeks you'll actually work (of 52) | Effective hours / year | What that buys (rough) |
|---|---|---|---|
| 5 | 38 | ~130 | One small utility to 1.0 plus maintenance, or 3–4 Roblox prototypes |
| 8 | 40 | ~225 | One paid utility 1.0 + two feature releases, or one polished Roblox game |
| 12 | 42 | ~350 | Main product + one experiment, or a game with live updates |
| 15 | 44 | ~460 | Main product with monthly releases + a second small product |

Weeks off come from exams, holidays, illness and life — 8–14 weeks a year is normal. Use these numbers in [[MVP Scoping and Estimation]] and [[Roadmaps and Release Planning]] instead of "I'll do it over the summer".

**Support tax:** once a product has users, budget **10–20% of your hours** for support, bug triage and community. A 1,000-user app with a Discord easily takes 1 hour a week. Put it in short slots so it doesn't eat maker blocks ([[Customer Support and Refunds Playbook]]).

## 10. AI agents change the shape of focus

Working with coding agents ([[Working with AI Coding Assistants]]) shifts effort from typing to **briefing and reviewing**, which brings new traps.

| Trap | What it looks like | Fix |
|---|---|---|
| **Slot-machine loop** | Re-prompting "try again" for an hour instead of thinking | After 2 failed attempts, stop, read the code, write a sharper brief |
| **Review fatigue** | Skimming a 600-line diff at 23:00 and merging | Review only in high-energy slots; keep tasks small (≤ ~200 lines changed) |
| **Fake progress** | Lots of generated code, nothing shippable | Measure cards done, not lines generated |
| **Waiting idle** | Watching the agent run | Brief it, do a 15-minute admin task, come back |
| **Scope inflation** | "It's quick for the agent, add it" | New ideas still go to the Inbox; the agent's speed doesn't change your review cost |

A good split for a 2-hour maker block with an agent: 20 min writing the task brief and acceptance criteria → 40 min agent runs while you do docs or tests → 45 min careful review and manual test → 15 min commit and `NEXT.md`.

## 11. Energy-matched task menu

Keep this list in the board's description so you can pick a task that fits how you feel, instead of losing the session deciding.

| Energy | 15 min | 45–90 min | 2–4 h |
|---|---|---|---|
| **High** | Write an acceptance test | Fix a tricky bug | New system, architecture, game feel |
| **Medium** | Reply to feedback | One UI screen, one AI task + review | Feature slice end to end |
| **Low** | Tidy the board, triage bugs | Docs page, screenshots, store copy | Playtest and take notes (don't code) |

## 12. Bounded sprints (launch weeks and deadlines)

Short, planned crunches are sometimes worth it — a launch, a store feature, a seasonal Roblox event. Unbounded crunch is how part-time projects end. Rules for a bounded sprint:

- **Declared in advance** with a start and end date (max 2 weeks), written in the project note.
- **Scope fixed before it starts**; nothing new enters during the sprint.
- **Sleep floor** (e.g. no work after 23:00) and **one full day off** even in sprint weeks.
- **Cool-down equal to at least half the sprint** right after: maintenance only, no new features.
- **Review at the end:** was it worth it? Would a smaller scope have hit the same date?

## 13. Being "on call" for a live product as one person

Live products (bots, web apps, Roblox games) can break while you sleep. Make the commitment explicit and small.

| Product | Minimum safety net | What you promise users |
|---|---|---|
| Discord bot | Process manager or container restart policy; uptime check that alerts you; status line in the support server | "Outages are fixed within a day; status in #bot-status" |
| Web app / SaaS | Uptime monitor, error alerts with a threshold, tested backups, a status page | Response times by severity, in plain words |
| Roblox game | Error log review after each update; server-side kill switches for new features; moderation contacts | Update-day watch window; fixes within days |
| Desktop / mobile app | Crash reporting with a daily digest; staged rollout so a bad release reaches few users | Patch releases for crash spikes |

Alerts should be rare and real: one channel, a threshold that only fires for user-visible failure, and a quiet-hours rule unless it's a P0. Tooling: [[Observability Logs Metrics Traces and Uptime]], [[Configuration and Feature Flags]].

## 14. What great looks like (a sustainable pace)

- [ ] Planned hours ≤ 80% of measured real hours.
- [ ] At least one maker block per week that is actually protected.
- [ ] Every session ends with a written next step.
- [ ] One full day a week with no project work, including no "quick" agent runs.
- [ ] Pauses are declared with an end date; maintenance-only mode exists.
- [ ] Energy score tracked weekly; two lows in a row trigger a scope cut.
- [ ] Sprints are bounded and followed by a cool-down.
- [ ] On-call promise is written, small and kept.

## 15. Common AI mistakes with time and energy

| Mistake | Fix |
|---|---|
| Builds a schedule using every free hour | "Plan at 70–80% of real hours; protect one day off" |
| Suggests productivity tricks instead of scope cuts | "When hours don't fit, cut scope first" |
| Keeps proposing "one more quick task" late at night | Set a stop time in CLAUDE.md or your session notes; end with `NEXT.md` |
| Treats burnout signs as a motivation problem | Respond with scope cuts, rest and support, not more structure |
| Generates a long backlog after every session | Backlog items go to the Inbox for the weekly review, not into tonight |

## Decision guide

| Feeling | Likely cause | Do |
|---|---|---|
| Can't start | No next step, task too big | Write the next step; split the card |
| Start but drift | Distractions, unclear goal | Phone away; one card; timebox |
| Finish nothing | WIP too high, scope creep | One card in Doing; cut scope |
| Dread for weeks | Burnout or wrong project | Declared break; monthly kill check |
| Low energy, still keen | Life load | Maintenance mode for a few weeks |
| Busy reviewing AI output, nothing ships | Review fatigue, scope inflation | Smaller tasks; review in high-energy slots only |
| Support eats every session | No support budget | Cap support at 10–20% in short slots; FAQ links |

## Worked example

**Situation (hypothetical):** say you run a paid Discord bot (ModMate, ~1,000 servers), a habit-tracker app side project and Roblox prototypes, around study or a job. December has exams/deadlines in weeks 2–3.

**Time audit — week of 2026-11-16 (filled):**

| Day | Free blocks | Energy | Used for project? |
|---|---|---|---|
| Mon | 19:30–21:00 | M | Discord + 2 bug replies (40 min), then drifted |
| Tue | 20:00–21:00 | L | No — tired |
| Wed | 19:00–21:30 | H | Raid-mode card (1.5 h real) |
| Thu | — | — | — |
| Fri | 18:00–23:00 | M | Roblox prototype, stayed up late (3 h) |
| Sat | 10:00–14:00 | H | ModMate 1.1 (3 h) |
| Sun | 11:00–12:00 | M | Weekly review skipped |

Total realistic project hours: ~9 (planned 14). Best block: Sat morning. Ate time: Discord in Monday's slot; Friday late night.

**New schedule (from 2026-11-23):**

| Day | Slot | Use |
|---|---|---|
| Mon | 19:30–20:00 | Support + Discord only (timer) |
| Wed | 19:00–21:00 | Maker block: ModMate card (agent brief → review) |
| Fri | 18:00–20:00 | Roblox fun budget — hard stop 20:00 |
| Sat | 10:00–13:00 | Maker block: main project |
| Sun | 11:00–11:45 | Weekly review + plan + devlog |
| Tue, Thu | — | Off |

Weekly cap: 10 h. Rest day: Thursday plus Tuesday.

**December plan:** weeks 1 and 4 normal; weeks 2–3 declared pause for ModMate features (maintenance only, 30 min/week for outages), Roblox paused, habit app paused. Pinned Discord message: "Feature work paused 2026-12-07 to 2026-12-21. Bug reports still welcome; 1.1.2 keeps working."

**Monthly burnout check — 2026-11-30:** ticked "sessions happen but nothing finishes" (Roblox) and "coding late at night" (Fridays). Two ticks → actions: Roblox gets a 2-hour Friday cap with a fixed end, and the habit app moves to Later on the roadmap so only one serious project is in Doing.

### Worked example 2 — Roblox live-ops during school term (~7 hours a week)

**Situation (hypothetical):** a student runs a small Roblox simulator with fortnightly updates. Term time gives about 7 hours a week: two weekday evenings of 1 hour and a Saturday block of 4–5 hours. Exams in May.

**Plan:**
- Saturday block = the update's main content (maker work). Weekday evenings = one bug card and one admin slot (group wall, Discord, analytics glance).
- Updates move from weekly to **fortnightly**, announced in the group: "Updates every other Saturday."
- Event content for half-term is built two cycles ahead and pre-shipped behind a server-side flag, so the holiday week is a switch flip, not a rush.
- **May:** a declared 4-week maintenance pause ("No new updates until June — bug fixes only"), posted publicly with the return date.

**Result after 6 weeks:** updates shipped on time 3 of 3; average energy 3.5/5 (was 2.3 with weekly updates); concurrent players on update days similar to weekly-update days. Content cadence references: [[Building a Roblox Community - Groups, Discord and Update Cadence]], [[Analytics, Live Ops and Events]].

## Pitfalls
- **Planning ideal weeks.** Use the audit, not hope.
- **Admin in maker blocks.** Replying to Discord for an hour in your best block.
- **"Just one more fix" at midnight.** Tired code is tomorrow's bug.
- **Guilt pauses.** Not working on it *and* feeling bad. Declare the pause.
- **Using metrics as mood.** Daily sales checks swing motivation; look weekly.

- **Unbounded crunch.** "Just until launch" without an end date becomes the new normal.
- **Implicit on-call.** Checking the bot's status at 2 a.m. "just in case" is a promise nobody asked for. Write a small one and keep it.

## Checklist
- [ ] Time audit done this term/quarter
- [ ] 1–2 maker blocks in the calendar
- [ ] NEXT.md habit at every session end
- [ ] Weekly hour cap and a rest day
- [ ] Known busy periods marked as pauses
- [ ] Monthly burnout check in the review
- [ ] Support time capped and kept out of maker blocks
- [ ] Yearly plan uses effective hours (about 70% of scheduled)

## FAQ

**How many hours a week do I need to ship a paid app?**
Five to eight steady hours is enough for a small utility in a few months if scope is tight. Consistency beats volume: 6 hours every week outperforms 20 hours one week and none for a month.

**Is it better to work a little every day or in long weekend blocks?**
Both work if the hard thinking gets long blocks. Short daily slots are good for momentum, support and AI reviews; save architecture and tricky bugs for 2–4 hour blocks.

**How many projects can I run at once?**
One main project in active development, plus at most one small "fun budget" project. Everything else is paused or in maintenance mode. Check [[Solo Planning and Task Management]] for WIP limits.

**Does using AI agents mean I can do more projects?**
It speeds up typing, not deciding or reviewing. Your review hours and support load still cap how much you can run; most solo devs gain more by shipping the same project faster than by adding projects.

**How do I tell burnout from just being tired?**
Tiredness lifts after rest; burnout shows as dread, cynicism and nothing finishing over weeks. If two or more warning signs persist for a few weeks, take a declared break and cut scope. If it affects the rest of life, talk to a doctor or counsellor.

**Should I tell users when I'm taking a break?**
Yes — a short pinned note with the return date and "current version keeps working". Users mind silence far more than a planned pause.

**What if I lose motivation halfway through a project?**
Check whether it's the project (run the kill check in [[Finishing, Shipping and Killing Projects]]) or the phase (the boring last 20%). For the phase, ship something tiny to five people; real users are the strongest motivator.

**Is it okay to slow updates on a live game or bot?**
Yes — announce the new rhythm and keep it. Players and server admins tolerate slower, predictable updates far better than unexplained silence.

**How do I stop agent sessions eating my evenings?**
Start agent runs only when you have time to review the result in the same session or the next morning, and stop at a fixed time with a `NEXT.md` handoff.

## Unverified / changes fast
- Schedules and session lengths are suggestions from common practice, not research findings.
- The 70% effective-hours factor and 10–20% support budget are rules of thumb, not measured figures.
- Helpline numbers (UK: Samaritans 116 123, Shout 85258, NHS 111; US: 988; EU: 116 123 and 112) were correct as known on 2026-11-30; check the services' own sites.

## Real-world references
- [[Reading List - Books for App and Game Developers]] — books on deep work and sustainable pace.
- [[Talks, Courses and Channels Worth Your Time]] — indie dev talks on part-time development.
- [[Blogs, Newsletters and Communities]] — communities for solo devs (accountability, devlogs).
- [[Agentic Coding Workflow - Plan, Build, Verify]] — Build Kit: the plan/build/verify loop that keeps agent sessions bounded.
- Paul Graham, "Maker's Schedule, Manager's Schedule" — https://www.paulgraham.com/makersschedule.html
- WHO, burn-out in ICD-11 — https://www.who.int/news-room/detail/28-05-2019-burn-out-an-occupational-phenomenon-international-classification-of-diseases
- NHS Every Mind Matters — https://www.nhs.uk/every-mind-matters/ (UK self-help for stress and low mood).
- Samaritans — https://www.samaritans.org/ (24/7 listening service, UK and Ireland).
- 988 Suicide & Crisis Lifeline — https://988lifeline.org/ (US, 24/7).
- Find A Helpline — https://findahelpline.com/ (lines by country).

## Sources
- https://www.paulgraham.com/makersschedule.html — maker vs manager schedule
- https://fs.blog/maker-vs-manager/ — summary of the essay
- https://www.who.int/news-room/detail/28-05-2019-burn-out-an-occupational-phenomenon-international-classification-of-diseases — WHO ICD-11 burn-out definition
- https://who.int/standards/classifications/frequently-asked-questions/burn-out-an-occupational-phenomenon — WHO FAQ, not a medical condition

## Related
- [[Solo Dev Weekly Operating System]] — the week laid out
- [[Solo Planning and Task Management]] — board and weekly plan
- [[Weekly and Monthly Review Template]] — energy and burnout checks
- [[Finishing, Shipping and Killing Projects]] — when to stop
- [[Product & Process MOC]]

- [[Observability Logs Metrics Traces and Uptime]] — alerts without constant checking
- [[Building a Roblox Community - Groups, Discord and Update Cadence]] — sustainable update rhythms

