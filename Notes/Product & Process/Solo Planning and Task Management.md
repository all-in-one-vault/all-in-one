---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, planning]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "A planning system one person actually keeps up: WIP-limited board, Obsidian Kanban vs GitHub Projects vs Linear, labels and milestones, bug-report and feature-request issue templates, card template and a 20-minute weekly planning ritual."
use-when: ["setting up a board for a new app or game", "choosing between Obsidian Kanban, GitHub Projects and Linear", "writing bug report and feature request templates", "planning the week with limited hours", "cards keep sitting in Doing forever"]
level: beginner
---

# Solo Planning and Task Management

> [!summary] TL;DR
> - **One active project, 1–2 cards in Doing, cards sized to one session** and written as outcomes.
> - Columns: Inbox → Backlog → This week → Doing → Review/Test → Done. Empty the Inbox weekly.
> - **Obsidian Kanban** keeps the board as Markdown in the vault (plugin is seeking new maintainers); **GitHub Projects** lives beside code and issues; **Linear** is fast and opinionated (Free plan limits changed in 2026 reports — check the pricing page).
> - Use a small fixed **label set** and **issue templates** so bug reports arrive with version, OS and steps.
> - **Weekly ritual (20 min)**: empty inbox, one weekly goal, fill to 80% of real hours, prepare the first card.

## Use this note when
- You're starting a project and need somewhere to track work.
- Your current system has become a graveyard of stale cards.
- You're deciding whether to keep planning in Obsidian or move to GitHub/Linear.

Read something else if: you want the reflection side → [[Weekly and Monthly Review Template]]; you want the full weekly rhythm in one place → [[Solo Dev Weekly Operating System]]; you need to decide *what* goes on the board → [[MVP Scoping and Estimation]] and [[Prioritisation Frameworks]]; you want the Git side → [[Git and GitHub Workflow for a Solo Dev]].

## Principles
1. **One board per active project, one active project at a time** (max two if one is in maintenance).
2. **Limit work in progress:** at most 1–2 cards in "Doing". Starting is easy; finishing is the skill.
3. **Cards are outcomes, sized to one session** ("Import deck from text works"), not activities ("Work on import").
4. **The board is the single source of truth.** Ideas go to the backlog or Idea Inbox, not your head.
5. **Plan weekly, not daily.** Daily planning with limited hours is overhead.
6. **Every card links to its why** (spec section, feedback row, bug report).

## The columns

| Column | Meaning | WIP limit |
|---|---|---|
| **Inbox** | Unsorted bugs, ideas, feedback | — (empty it weekly) |
| **Backlog** | Sorted, not this week | — |
| **This week** | Committed for the next 7 days | Fits your hours |
| **Doing** | Actively being worked on | 1–2 |
| **Review / Test** | Built, needs checking (AI-written code especially) | 3 |
| **Done** | Meets acceptance criteria | Archive at release |

Optional: a **Blocked** column with a one-line reason, and a **Later** lane that mirrors the roadmap ([[Roadmaps and Release Planning]]).

## Tool options

### Obsidian Kanban (stay in the vault)
The community **Kanban** plugin (by mgmeyers) stores each board as an ordinary Markdown file: headings are lanes and task-list items are cards, so cards can contain `[[wikilinks]]` to specs and notes. Its listing (checked 2026-11) still says it's looking for new maintainers, so treat long-term support as a small risk; several other plugins (forks such as Kanban Starlane, and others) read the same on-disk format, so your boards aren't locked in.

```markdown
---
kanban-plugin: basic
---

## Inbox
- [ ] Crash when deck name is empty (from Discord)

## This week
- [ ] S3: import deck from text → [[Spec — DeckTracker]]

## Doing
- [ ] S2: card search

## Done
- [x] S1: create + save a deck
```

Best for: hobby projects, games, anything not on GitHub, and keeping specs/notes/board linked.

### GitHub Projects (live next to the code)
GitHub Projects links to your issues and pull requests and can show them as a **table, board, or roadmap**. Useful features for solo work:
- **Custom fields** (priority, size, RICE score) — up to 50 fields per project including built-ins.
- **Iteration field** for weekly cycles, with configurable lengths and breaks.
- **Board grouped by Status** by default.
- **Built-in automations** that set fields when items are added or changed, auto-archive items that meet criteria, and auto-add items from a repository that match a filter.
- **Roadmap view** with dates — use it for milestones, not promises.

Best for: code-heavy projects, open-source repos, anything where PRs and issues are the work. AI agents (Claude Code, Copilot) can read and update issues via the `gh` CLI, which makes issues good task briefs.

### Linear (fast, opinionated)
Linear has a Free plan and paid per-seat plans. As of 2026-11, most third-party summaries describe Free as **2 teams and 250 issues** (non-archived), with paid Basic removing the issue cap; one 2026 report claims the free member limit was cut sharply. Linear's own docs only point to the pricing page, so **check https://linear.app/pricing before relying on any limit** (unverified). Archiving done work keeps a solo setup small.

Best for: people who like keyboard-driven tools, cycles, and triage built in.

### Which to pick

| Situation | Pick |
|---|---|
| Notes-first, game or hobby project | Obsidian Kanban |
| Repo on GitHub, OSS, public issues | GitHub Projects |
| Several products, want cycles + triage | Linear |
| Roblox game, no repo | Obsidian Kanban |
| Unsure | Obsidian Kanban — move later if it hurts |

Don't run two systems for one project.

## Labels (keep it to about 10)

| Label | Use |
|---|---|
| `bug` | Something broken |
| `P0` / `P1` / `P2` | Severity × frequency ([[Prioritisation Frameworks]]) |
| `enhancement` | New feature or improvement |
| `ux` | Copy, layout, onboarding |
| `docs` | README, help, changelog |
| `release` | Packaging, signing, store page |
| `needs-repro` | Bug can't be reproduced yet |
| `good-first-issue` | For contributors (OSS) |
| `wontfix` / `not-planned` | Closed with a reason |
| `breaking-change` | Feeds release notes ([[Versioning, Changelogs and Release Notes]]) |

## Milestones = versions
One milestone per planned version (`0.3.0`, `0.4.0`). Only Now and Next versions get milestones; everything else stays unscheduled in the backlog.

## Issue templates

### Bug report (GitHub issue form, `.github/ISSUE_TEMPLATE/bug_report.yml`)

Not tested here against a live repo; GitHub's issue forms use this YAML schema.

```yaml
name: Bug report
description: Something isn't working
labels: ["bug", "needs-repro"]
body:
  - type: input
    id: version
    attributes:
      label: App version
      description: Help → About shows it (e.g. 0.3.1)
    validations:
      required: true
  - type: dropdown
    id: os
    attributes:
      label: Windows version
      options: ["Windows 11", "Windows 10", "Other"]
    validations:
      required: true
  - type: textarea
    id: steps
    attributes:
      label: Steps to reproduce
      placeholder: "1. Open… 2. Click… 3. See error"
    validations:
      required: true
  - type: textarea
    id: expected
    attributes:
      label: What you expected vs what happened
    validations:
      required: true
  - type: textarea
    id: logs
    attributes:
      label: Logs or screenshots
      description: Help → Open log folder. Remove anything private first.
```

### Bug report (plain Markdown, for Discord, email or Obsidian)

```markdown
**Version:** 0.3.1   **OS:** Windows 11 23H2   **Device:** <model / relevant driver>
**Steps:** 1. … 2. … 3. …
**Expected:** …
**Actual:** …
**How often:** always / sometimes / once
**Logs/screenshot:** …
```

### Feature request

```markdown
**What are you trying to do?** (the problem, not the solution)
**How do you do it today?**
**How often?** daily / weekly / rarely
**What would "solved" look like?**
```

The "what are you trying to do" question turns requests into problems ([[User Feedback Loops and Building in Public]]).

## Card template

```markdown
- [ ] <Outcome in past tense: "Search returns cards by partial name">
  - Size: S / M / L (S = 1 session)
  - Why: <link to spec / feedback>
  - Done when: <acceptance criterion>
  - Next step: <first concrete action>
```

Size guide: **S** = one session, **M** = two sessions (consider splitting), **L** = must be split before it enters This week.

## Weekly planning ritual (20 minutes, same time each week)

Do this right after the [[Weekly and Monthly Review Template|weekly review]].

```markdown
## Weekly plan — week of <date>
Hours available this week (be honest): __ h  → sessions: __

1. Empty Inbox (5 min)
   - bug → Backlog with label; idea → Idea Inbox / Won't; feedback → feedback log
2. Pick ONE weekly goal (2 min)
   "By Sunday: <shippable outcome>"
3. Pull cards into This week (8 min)
   - only cards that serve the goal
   - total size ≤ 80% of available sessions (leave slack)
4. First card ready (5 min)
   - acceptance criteria written, files/notes linked,
     AI prompt drafted if using an assistant
```

Rules:
- Plan for **80%** of your hours; the rest absorbs life.
- If a card has sat in Doing for two sessions, **split it**.
- Unfinished cards go back to Backlog at the end of the week, not automatically into next week.
- P0 bugs skip the queue; everything else waits for the weekly plan.

## Splitting a card that's too big

| Split by | Example |
|---|---|
| Workflow step | "Import: parse text" → "Import: preview" → "Import: save" |
| Happy path vs errors | "Import valid lists" then "Import: handle bad lines" |
| Data type | "Import Arena format" then "Import Moxfield format" |
| Platform | "Works on Windows 11" then "Works on Windows 10" |
| Spike first | "Spike: can we read which app put text on the clipboard? (90 min)" |

## Cards as AI-agent tasks

When an agent will do the work, the card becomes the brief. Add three fields to the card template so you can paste it straight into a session ([[Writing Specs for AI Coding Agents]], [[AI Task Brief and Acceptance Criteria Templates]]):

```markdown
- [ ] Pinned items store their collection
  - Size: S   Why: #41 (18 users)   Spec: docs/SPEC.md §5
  - Done when: `HistoryStoreTests.CollectionRoundTrip` and `MigratesV1Pins` pass
  - Files: src/History/ClipItem.cs, src/History/HistoryStore.cs, tests/HistoryStoreTests.cs
  - Don't touch: clipboard listener, UI
  - Verify: `dotnet test` green; open app, existing pins still show in the tray menu
```

With issues on GitHub, an agent can read and update them through the `gh` CLI. Commands an agent (or you) will typically run — **Not run — check before use.** Flags are from the `gh` manual as generally known; confirm with `gh issue --help`.

```bash
gh issue list --label "P1" --state open
gh issue view 41 --comments
gh issue create --title "Pinned items store their collection" --label enhancement --milestone "1.1.0" --body-file docs/tasks/T41b.md
gh issue comment 41 --body "Done in #52; tests: RulesStoreTests.*"
gh issue close 41 --reason completed
```

Keep a rule in `CLAUDE.md`: "Only move or close issues I name; never create labels or milestones."

## Board layouts for other project types

| Project | Lanes / columns | Notes |
|---|---|---|
| **Desktop utility** | Standard columns + `Blocked` | Milestones = versions |
| **Roblox game** | Standard columns, cards tagged by system: `data`, `economy`, `ui`, `map`, `event`, `monetisation` | Add a **Live issues** lane at the top for bugs reported in live servers |
| **Website / landing page** | Inbox → This week → Doing → Done | Small; often one board for all marketing work |
| **Launch** | A temporary board: Store page, Press kit, Posts, Emails, Day-0 checks | Archive after the 72-hour watch ([[Launch Plan Template]]) |
| **Security-sensitive app** (auth, payments, encryption) | Standard + a `security-review` column between Review and Done | Nothing auth-, crypto- or payment-related skips it ([[Secure Coding Quick Checks by Stack]]) |

## Definition of ready (before a card enters This week)

"Done" gets all the attention; "ready" is what stops a session being wasted on figuring out what the card means. A card is ready when:

- [ ] Written as an outcome ("Pinned items keep their collection"), not an activity ("Work on pins").
- [ ] Sized S (one session) or M (two); anything bigger is split first.
- [ ] Has a "Done when" line that names a test, a command or an observable result.
- [ ] Names the files or area, and what not to touch.
- [ ] Links its reason (feedback item, spec section, metric).
- [ ] Has no open question that only you can answer — or the question is the card ("Decide: sync or export?").
- [ ] Dependencies are done or explicitly stubbed.

### Card quality rubric (for AI-written cards)

When an assistant turns a spec or a feedback batch into cards, score each card 0–1 on these and send back anything under 4/5:

| Check | 1 point when |
|---|---|
| Outcome title | A user or tester could notice the change |
| Size | One session; one vertical slice |
| Done when | Runnable test or observable check |
| Boundaries | Files in scope and out of scope named |
| Traceable | Links to an AC id, issue or feedback entry |

## Severity and priority labels that mean the same thing every time

| Label | Meaning | Response |
|---|---|---|
| `P0` | Data loss, security hole, can't start, payments broken, exploit in a live game | Drop everything; patch release; post a status note |
| `P1` | Core job broken for some users; no workaround | Next session; patch release within days |
| `P2` | Annoying bug with a workaround; non-core feature broken | Schedule in a normal week |
| `P3` | Cosmetic, rare edge case | Batch into a polish pass |

Severity is about impact; frequency decides order within a level ([[Prioritisation Frameworks]], [[Bug Triage Repro and Crash Dumps]]).

## From spec to board in one pass

```text
Read docs/SPEC.md and docs/PLAN.md. Produce docs/TASKS.md as cards, one per vertical
slice, in build order (riskiest first). For each card: outcome title, size S or M,
AC ids, "Done when" (a test name or command), files in scope, "Don't touch",
verify command. Max 12 cards; anything else goes under "Later". Then score each
card with the card quality rubric and fix any under 4/5. Do not create issues yet.
```

After you approve TASKS.md, the cards can become GitHub issues. Script — **Not run — check before use** (`gh` flags as documented in the GitHub CLI manual; confirm with `gh issue create --help`):

```bash
#!/usr/bin/env bash
# tasks_to_issues.sh — one GitHub issue per "### T<n> ..." block in docs/TASKS.md
# Usage: ./tasks_to_issues.sh docs/TASKS.md "0.4.0"
set -euo pipefail
file="$1"; milestone="$2"
awk '/^### T[0-9]+/{n++} {print > ("/tmp/task_" n ".md")}' "$file"
for f in /tmp/task_*.md; do
  title=$(head -n1 "$f" | sed 's/^### //')
  [ -z "$title" ] && continue
  gh issue create --title "$title" --body-file "$f" --label "enhancement" --milestone "$milestone"
  rm "$f"
done
```

Run it once, then keep the issues as the source of truth (tick TASKS.md or delete it — two lists drift).

## Parallel work and the review lane

With agents, writing code stops being the bottleneck; reviewing it becomes one. Treat **Review/Test** as a real column with its own limit:

- WIP limit: Doing ≤ 2, Review/Test ≤ 2. If Review is full, the next session is a review session, not a new card.
- Each card in Review lists its evidence (test output, screenshot) so review is reading, not re-running.
- Cards that touch the same files are never in Doing at the same time.

## Worked example 2 — Discord bot spec turned into a board

QuestBoard 0.4 "Reliable XP" (see [[Roadmaps and Release Planning]]), cards produced by the prompt above and edited by hand on 2026-12-01:

```markdown
## This week (goal: 0.4 on canary)
- [ ] T1 XP grants are idempotent across restarts (S) — AC1, AC2
      Done when: XpLedger.test.ts "replayed event grants once" passes
      Files: src/xp/ · Don't touch: commands/ · Verify: npm test -- xp
- [ ] T2 Per-server config survives redeploys (S) — AC3
      Done when: config.test.ts round-trip + migration v1→v2 pass
- [ ] T3 Canary bot deploy job (S) — release gate
      Done when: `deploy canary` workflow posts a version line in #bot-status
## Backlog
- [ ] T4 /xp history shows last 10 grants (M) — feedback #28
## Later
- Leaderboard page · Quest templates (next bet)
```

What the rubric caught in the AI's first draft: a card titled "Refactor XP module" (activity, not outcome — rewritten as T1), and a card "Add tests" with no boundaries (merged into T1 and T2 as their Done-when lines). Build details: [[Discord Bot Architecture and Scaling]].

## Common AI mistakes with boards and cards

| Mistake | Fix |
|---|---|
| 40 cards from a one-page spec | "Max 12 cards; the rest go to Later." |
| Horizontal cards ("Set up database", "Build all UI") | "One vertical slice per card, each runnable." |
| No Done-when, or "works correctly" | Card quality rubric |
| Creates labels, milestones or issues without asking | CLAUDE.md: "Only move or close issues I name." |
| Closes issues because code was written, not because tests passed | "Close only with test output in the closing comment." |
| Duplicates feedback items as separate cards | "Search existing issues first; add a comment with the new report instead." |

## Board hygiene (monthly, 10 minutes)

| Check | Rule |
|---|---|
| Backlog age | Archive cards older than 3 months with no votes or links |
| Stuck in Doing | Anything there > 1 week → split or move back |
| Blocked lane | Each card has a reason and a date; unblock or drop |
| Labels | Delete unused labels; keep ~10 |
| Milestones | Only Now/Next versions have one |
| Done lane | Archive at each release; changelog already has the record |

### Dataview: what's in Doing across boards (Markdown boards in the vault)

Not run — check before use. Requires the Dataview plugin; assumes boards are files with `kanban-plugin` frontmatter and a `## Doing` lane.

```dataview
TASK
FROM ""
WHERE file.frontmatter["kanban-plugin"] AND !completed AND meta(section).subpath = "Doing"
GROUP BY file.link
```

## Pitfalls
- **Two systems** (Kanban in Obsidian and GitHub Projects) for one project — one goes stale.
- **Activity cards** ("work on UI") never finish. Write outcomes.
- **Backlog hoarding.** 200 cards is a wishlist. Archive anything older than 3 months with no votes.
- **Planning daily** with 6 hours a week. Weekly is enough.
- **No Review column** for AI-written code — it goes straight to Done untested.
- **Labels explosion.** Twenty labels nobody uses. Keep ~10.

- **Cards that aren't ready.** Sessions start with 30 minutes of figuring out what the card means. Apply the definition of ready at weekly planning.
- **Two task lists.** TASKS.md and issues drift. Pick one source of truth after the initial import.

## Worked example

**ClipNest (a hypothetical clipboard-history tray tool) on GitHub Projects (code lives on GitHub, so the board does too), set up 2026-11-28.**

**Project fields:**

| Field | Type | Values |
|---|---|---|
| Status | Single select (built-in) | Inbox, Backlog, This week, Doing, Review/Test, Done |
| Size | Single select | S, M, L |
| Priority | Single select | P0, P1, P2, P3 |
| RICE | Number | From the monthly scoring ([[Prioritisation Frameworks]]) |
| Week | Iteration | 1-week iterations starting Sunday |
| Source | Text | Feedback log row / ticket link |

**Views:** Board grouped by Status (daily use); Table sorted by RICE (monthly review); Roadmap by milestone (1.1.0, 1.2.0) for private planning only.

**Automations:** item added → Status = Inbox; PR merged → linked issue Status = Review/Test; items in Done for 14 days → auto-archive.

**Label set (10):** `bug`, `P0`, `P1`, `P2`, `enhancement`, `ux`, `docs`, `release`, `needs-repro`, `breaking-change`.

**Board on 2026-11-29 (start of W49):**

| Column | Cards |
|---|---|
| Inbox | "Tooltip shows the previous item" (Discord) · "Add Spanish?" (email) |
| Backlog | #45 image previews (M) · #46 suggested snippets (M) · #48 themes (S) |
| This week | `#41a` Collection model + stable IDs (M) · `#41b` Per-item collection field (S) · #47 Tooltip bug (S) |
| Doing | — (empty at planning time, by design) |
| Review/Test | #44 Crash on very large clipboard images fix (S) — waiting for the tester's confirmation |
| Done | #38 "Ignore this app" option (S) |

Inbox emptied in planning: tooltip → #47 with `bug`, `P2`; "Add Spanish?" → feedback log row, theme `localisation` ([[Localisation Planning as a Roadmap Item]]).

**Card that was too big, split:**

| Before | After |
|---|---|
| #41 "Pinned collections" (L) | `#41a` Collection model + stable IDs (M) → `#41b` Per-item collection field + migration (S) → `#41c` Collections picker UI (S) → `#41d` Tray menu per-collection list (S) |

**Roblox game (separate Obsidian Kanban board, because the place has no repo):**

```markdown
---
kanban-plugin: basic
---

## Live issues
- [ ] Fish counter desyncs after rejoin #data

## This week
- [ ] Rarity reveal tween + sound #ui → [[Spec — Steal a Fish]]

## Doing

## Backlog
- [ ] 60 s raid lock UI countdown #economy
- [ ] Halloween lure (event) #event

## Done
- [x] ProfileStore session lock tested 20× #data
```

(The `#data`-style tags here are Kanban card tags inside the code block, not vault tags.)

## Checklist
- [ ] One board, one active project
- [ ] WIP limit on Doing (1–2)
- [ ] Label set created
- [ ] Bug and feature templates in place
- [ ] Milestones only for Now/Next versions
- [ ] Weekly planning slot in the calendar
- [ ] Agent-ready card fields (files, don't touch, verify) for agent tasks
- [ ] Monthly board hygiene in the review

## FAQ

**Obsidian Kanban or GitHub Projects?**
If the code is on GitHub and agents work from issues, GitHub Projects. If it's a game with no repo or you think in notes, Obsidian Kanban. Never both for one project.

**How many cards should be in "This week"?**
As many as fit 80% of your honest sessions — usually 2–5 for a part-timer. If cards keep rolling over, they're too big or the hours estimate is optimistic.

**What size should a card be?**
One session (S). M cards are allowed but split if they sit in Doing for two sessions; L cards must be split before they enter This week.

**Should bugs and features share a board?**
Yes, with labels and priority. P0/P1 bugs skip the queue; others compete in the weekly plan like any card.

**Do I need a separate backlog tool for ideas?**
No — ideas go to the Idea Inbox note ([[Finding App Ideas]]) and feedback to the feedback log. The board holds only work you might actually do.

**Is Linear worth it for one person?**
Only if you like its keyboard-first flow and cycles. Its free-plan limits were reported to change in 2026 (**unverified**), so check pricing first; GitHub Projects is free and sits next to the code.

**How do I keep an AI agent from messing up my board?**
Give it read access by default and name the exact issues it may update. Put the rule in `CLAUDE.md` and review its `gh` commands like any diff.

**How do I stop the Review column piling up when agents work fast?**
Set a WIP limit on Review (2) and start sessions by reviewing, not briefing. Fewer, reviewed merges beat many unreviewed ones.

**Should every card be a GitHub issue?**
Code work, yes, so commits can reference it. Thinking, marketing and admin cards can stay on an Obsidian board. Keep one place per kind of work.

**What's the difference between definition of ready and definition of done?**
Ready means the card can be started without questions; done means it's finished to the agreed standard. Both are short checklists; both make AI-run sessions much more reliable.

## Unverified / changes fast
- Linear Free plan limits (issues, teams, members) — reports disagree in 2026; check the pricing page.
- Obsidian Kanban maintainer status — listing still asks for maintainers as of 2026-11.
- GitHub Projects field limits and automations change; check the docs.
- The Dataview query and `gh` commands above are not tested here.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — open-source apps whose issue trackers, labels and templates are worth copying.
- [[Reference Repos - Roblox and Luau]] — how Roblox open-source projects track work.
- [[Blogs, Newsletters and Communities]] — productivity discussions among solo devs.
- [[Git Conventions and Templates]] — Build Kit: issue/PR templates and branch naming.
- [[AI Task Brief and Acceptance Criteria Templates]] — Build Kit: card-as-brief formats.
- GitHub Docs, issue forms syntax — https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/syntax-for-issue-forms
- GitHub CLI manual — https://cli.github.com/manual/

## Sources
- https://community.obsidian.md/plugins/obsidian-kanban — plugin listing, maintainer notice (checked 2026-11)
- https://publish.obsidian.md/kanban — plugin docs
- https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects — Projects views and fields
- https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/best-practices-for-projects — automations
- https://linear.app/pricing — official pricing (limits not confirmed in this pass)
- https://omidsaffari.com/blog/linear-pricing — third-party summary, 250 issues (2026)
- https://getpricepulse.com/blog/linear-price-increase-2026.html — conflicting 2026 report on member limits

## Related
- [[Solo Dev Weekly Operating System]] — the whole week in one page
- [[Weekly and Monthly Review Template]] — reflection that feeds planning
- [[Roadmaps and Release Planning]] — versions and milestones
- [[Focus, Time and Burnout for Part-Time Devs]] — real hours and energy
- [[Git and GitHub Workflow for a Solo Dev]]
- [[Product & Process MOC]]

- [[Bug Triage Repro and Crash Dumps]] — severity and repro steps
- [[Discord Bot Architecture and Scaling]] — the bot in worked example 2

