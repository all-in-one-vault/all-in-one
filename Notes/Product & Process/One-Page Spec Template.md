---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, process, spec]
source: claude-chat
cssclasses: [sec-product]
type: template
summary: "A copyable one-page spec (PRD-lite) for a solo app or game, with a feature mini-spec, user-story and acceptance-criteria formats (Given/When/Then and EARS), a state-coverage checklist for criteria, extra sections per product type (bot, extension, mobile, SaaS, CLI, Roblox), a quality bar an AI can self-check, and filled examples for a web app, Discord bot, Roblox game and browser extension."
use-when: ["starting a new app, tool, website or game", "planning a feature that will take more than two sessions", "defining 'done' before building", "preparing a brief for an AI coding agent", "writing user stories and acceptance criteria"]
level: beginner
---

# One-Page Spec Template

> [!summary] TL;DR
> - One page, ten headings: **problem, promise, users, stories, scope (with a Won't list), flows, acceptance criteria, tech notes, success metric, risks**.
> - The **Won't list** and **acceptance criteria** do most of the work: one stops scope creep, the other defines done and doubles as the test list.
> - Write acceptance criteria as **Given / When / Then** or **EARS** ("When <trigger>, the app shall <response>") so they turn straight into tests.
> - Set an **appetite** (how much time it's worth), not an estimate. If the spec runs past one page, the project is too big.
> - The same spec is the brief for an AI coding agent — see [[Writing Specs for AI Coding Agents]].

## Use this note when
- Before the first line of code on any new app, website, tool or game.
- Before any feature that will take more than ~2 sessions (use the mini-spec).
- After [[Validating App Ideas]] — paste the evidence in.
- When an AI assistant keeps building the wrong thing: the spec is missing or vague.

Read something else if: you need to cut scope → [[MVP Scoping and Estimation]]; you need to rank features → [[Prioritisation Frameworks]]; you want the agent-briefing version → [[Writing Specs for AI Coding Agents]]; you want a full worked spec for a security app → [[Encrypted Vault Build Walkthrough - Vault v1 Spec]].

## Why a spec at all (for one person)
- It stops you building the wrong thing.
- It gives an AI coding assistant clear instructions ([[Working with AI Coding Assistants]]).
- It defines "done" before you start ([[Finishing, Shipping and Killing Projects]]).
- It is a record of decisions you can reread in six months.

## The template (copy into a new note: `Spec — <name>`)

```markdown
---
created: YYYY-MM-DD
status: draft | building | shipped | killed
appetite: <e.g. 4 weeks of evenings>
version-target: 0.1.0
---
# Spec — <Product or feature name>

## 1. Problem (2–3 sentences)
Who has what pain, in their words. Link evidence (interviews, threads).

## 2. Promise (1 sentence)
"<Name> helps <who> <do what> without <pain>."

## 3. Users
- Primary: <one specific person>
- Not for: <who you are deliberately ignoring>

## 4. Core job / user stories (max 5)
- As a <user>, I want to <action> so that <outcome>.

## 5. Scope
- Must (launch blockers):
- Should (if time):
- Could (nice extras):
- Won't (this version): ← the most important list

## 6. Key flows (bullets or a sketch link)
1. First run → …
2. Main loop → …

## 7. Acceptance criteria ("done" means)
- [ ] Given <state>, when <action>, then <result>.
- [ ] Works offline / on Windows 10+ / at 60 fps on <device>.
- [ ] No crash in a 30-minute session.

## 8. Technical notes
Stack, data storage, platform limits, third-party APIs, risks.

## 9. Success metric
How you'll know it worked 30 days after release (users, sales, retention, or "I use it daily").

## 10. Open questions / risks
- [ ] …
```

## Writing each section well

| Section | Good | Bad |
|---|---|---|
| Problem | "Home cooks screenshot blog recipes and can't search them later (3 threads, 2 interviews)" | "People want better recipes" |
| Promise | "Saves any recipe link as a clean card you can scale" | "The ultimate cooking app" |
| Users | "Home cook, cooks 3–5 times a week from online recipes, phone in the kitchen" | "Everyone" |
| Stories | Outcome-focused, one action each | "As a user I want a settings page" |
| Won't | Specific tempting things | Empty |
| Acceptance | Testable, with numbers | "Fast", "easy", "works well" |
| Metric | A number and a date | "People like it" |

### User story format

```text
As a <specific user>,
I want to <one action>,
so that <outcome they care about>.
```

Check each story with **INVEST**: Independent, Negotiable, Valuable, Estimable, Small, Testable. If a story fails "Small", split it by workflow step, by data type, or by happy path vs edge cases.

### Acceptance criteria formats

**Given / When / Then** (from behaviour-driven development):

```gherkin
Scenario: Servings rescale the ingredients
  Given a saved recipe for 4 servings uses 200 g flour
  When the cook changes servings to 6
  Then the card shows 300 g flour within 200 ms

Scenario: Servings reset when the card is reopened
  Given the cook changed servings from 4 to 6
  When they close and reopen the recipe
  Then the card shows the original 4 servings
```

**EARS** (Easy Approach to Requirements Syntax) — one sentence per requirement, good for agents and for non-UI behaviour:

| Pattern | Template | Example |
|---|---|---|
| Ubiquitous | The <system> shall <response>. | The app shall store each recipe with the signed-in user's ID and never return it to another user. |
| Event-driven | When <trigger>, the <system> shall <response>. | When a recipe link is pasted, the app shall show a card within 3 s. |
| State-driven | While <state>, the <system> shall <response>. | While the phone is offline, the app shall show saved recipes read-only. |
| Unwanted behaviour | If <condition>, then the <system> shall <response>. | If a page has no recipe data, then the app shall keep the link and ask the cook to paste the text. |
| Optional feature | Where <feature is included>, the <system> shall <response>. | Where unit conversion is enabled, the app shall show metric and US units side by side. |

Kiro (AWS's spec-oriented IDE) writes its requirements files in EARS, which is a sign the format suits AI agents.

### Non-functional requirements (pick the ones that matter)

```markdown
- Performance: idle CPU < 1%, RAM < 60 MB, cold start < 1 s
- Platforms: Windows 10 22H2+ and Windows 11, x64
- Offline: fully works without network
- Privacy: no telemetry without opt-in; no account
- Security: secrets only in DPAPI/Credential Manager; see [[App Security Basics]]
- Accessibility: keyboard navigable, high-contrast safe ([[Accessibility Checklist]])
- Reliability: no crash in a 30-minute session; settings survive a crash
- Size: installer < 20 MB
```

## Worked example (filled in)

```markdown
# Spec — Pantry
status: draft · appetite: 3 weeks of evenings · version-target: 0.1.0

## 1. Problem
Home cooks who follow online recipes report long blog intros and ads, so
they screenshot recipes into their photo gallery and can't search them later.
Several Reddit threads describe this workaround (links).

## 2. Promise
Pantry saves any recipe link as a clean, searchable card you can scale for any number of servings.

## 3. Users
Primary: home cook who cooks 3–5 times a week from online recipes, phone in the kitchen.
Not for: professional kitchens, nutrition tracking, meal-kit subscribers.

## 4. Stories
- As a home cook, I paste a recipe link and get a clean card with ingredients and steps.
- As a home cook, I change the servings and see the quantities rescale.

## 5. Scope
Must: import from link, recipe card, search, servings scaler.
Should: import/export as JSON.
Could: unit conversion, shopping list.
Won't: meal planning, social sharing, nutrition facts.

## 6. Flows
1. First run → empty state: "Paste your first recipe link" → card.
2. Main loop → paste link → card → cook mode → done.

## 7. Acceptance criteria
- [ ] Given a page with schema.org Recipe data, importing it shows a card within 3 s.
- [ ] Changing servings from 4 to 6 multiplies every quantity by 1.5.
- [ ] The card page loads in under 2 s on a mid-range phone on 4G.
- [ ] If a page has no recipe data, the link is kept and the cook is asked to paste the text.

## 8. Technical notes
Next.js web app, installable as a PWA ([[Template - Next.js SaaS App]]). Import reads
the page's JSON-LD Recipe block server-side. Recipes in Postgres, one row per recipe.
Risk: some sites block server-side fetching — fall back to pasted text.

## 9. Success metric
20 beta users save at least 5 recipes each and come back in week 2.

## 10. Open questions
- [ ] Do the most-used recipe sites allow server-side fetching, or must import run in the browser?
```

## Feature mini-spec (for one feature in an existing product)

```markdown
# Feature — <name>   (parent: [[Spec — <product>]])
Why now: <feedback theme / RICE score link>
Story: As a <user>, I want <action> so that <outcome>.
In: <bullets>
Out (won't): <bullets>
Acceptance:
- [ ] When <trigger>, the app shall <response>.
UI: <sketch link / screen name>
Data changes: <new fields, migration?>
Risks: <what could break>
Appetite: <n sessions>
```

## Game variant

For games, replace "Core job" with **Core loop** and add the fun you must feel in the prototype:

```markdown
## 4. Core loop
Verb: <collect / merge / fight>  →  Reward: <coins / power / cosmetics>
→ Reason to repeat: <upgrade, rebirth, leaderboard>
The 30 seconds of fun: <what a player must feel in the grey-box prototype>
Session length target: <5–15 min>
Platform: <Roblox / PC / mobile>, input: <touch / KB+M / pad>
Monetisation (if any): <passes / products> — check [[Monetisation Policy, Safety and Age Rules]]
```

Use [[Core Loops, Progression and Rewards]] to fill it in and [[Scope Control and Game Jams]] to keep it small.

## Spec review rubric (5 minutes, before building)

Score each line 0–2. Below 14 of 20: fix the spec before writing code (or briefing an agent).

| # | Check | 0 | 1 | 2 |
|---|---|---|---|---|
| 1 | Problem has evidence | None | My own pain only | Links to 3+ strangers |
| 2 | Promise | Feature list | Vague benefit | One sentence a stranger repeats back |
| 3 | Users | "Everyone" | Primary named | Primary + "Not for" |
| 4 | Stories | None | > 5 or not outcome-based | ≤ 5, INVEST |
| 5 | Won't list | Empty | 1–2 items | 3+ tempting items |
| 6 | Acceptance criteria | Missing | Some untestable | All testable, with numbers |
| 7 | Non-functional | None | Partly | CPU/RAM/size/platform/privacy set |
| 8 | Risks | None | Listed | Listed with a spike for the biggest |
| 9 | Appetite | None | Estimate only | Appetite + circuit breaker |
| 10 | Metric | None | No date | Number + date |

## Spec lifecycle

| Status | Meaning | What changes |
|---|---|---|
| `draft` | Being written, not committed to | Anything |
| `building` | Appetite started | Only via a dated decision line at the bottom |
| `shipped` | Released; criteria ticked | Becomes the reference for the next version's spec |
| `killed` | Stopped on purpose | Add the post-mortem link ([[Finishing, Shipping and Killing Projects]]) |

Decision log at the bottom of every spec:

```markdown
## Decisions
- 2026-12-02 — moved unit conversion to Could (needs an ingredient density table)
- 2026-12-09 — success metric changed from 20 to 15 beta users (smaller beta pool)
```

Keep the spec in the repo (`docs/SPEC.md`) as well as the vault if an agent builds from it, so both stay in sync ([[Writing Specs for AI Coding Agents]]).

## Worked example — feature mini-spec and game spec

**A. Feature mini-spec, filled — Discord moderation bot "raid mode":**

```markdown
# Feature — Raid mode   (parent: [[Spec — ModMate]])
Why now: 4 of 11 beta servers were hit by join raids; larger mod bots treat it as table stakes; RICE 54 (top)
Story: As a server moderator, I want the bot to lock things down during a join raid
       so that spam stops before I'm online.
In: trigger when ≥ N members join within T seconds (default 10 in 30 s, configurable);
    turn on slow mode in public channels; post an alert in the mod-log channel.
Out (won't): automatic bans; per-channel thresholds; shared ban lists across servers.
Acceptance:
- [ ] When 10 members join within 30 s, the bot shall turn raid mode on within 5 s.
- [ ] If the bot lacks permission to edit channels, then it shall post a mod-log warning and change nothing.
- [ ] While raid mode is on, the bot shall post a reminder in mod-log every 10 minutes.
- [ ] When a moderator runs /raidmode off, the bot shall restore each channel's previous slow-mode value.
UI: /raidmode on | off | config slash commands; a mod-log embed "Raid mode ON — 14 joins in 22 s".
Data changes: new per-server settings `raidJoinCount` (int, default 10) and `raidWindowSeconds` (int, default 30); no migration needed.
Risks: rate limits when editing many channels (queue the edits); the members intent must be enabled.
Appetite: 2 sessions
```

Build details: [[Discord Bots Build Guide]]. (Permission and intent names: **unverified** here — check that note and Discord's developer docs before coding.)

**B. Game spec (core-loop variant), filled — Roblox "Steal a Fish":**

```markdown
# Spec — Steal a Fish (Roblox)
status: draft · appetite: 3 weeks of evenings + 2 weekends · version-target: 0.1 (private test)

## 1. Problem
Collect-and-steal games trend in 2025–2026, but most are copies with the same
brainrot theme; players in comments ask for "something new to steal" and fair base defence.

## 2. Promise
Catch rare fish, show them off in your aquarium, and raid other players' tanks — with
a 60-second lock after each raid so nobody gets farmed.

## 3. Users
Primary: Roblox players aged 9–15 on phones, sessions of 10–20 min, play with friends.
Not for: competitive PvP players, console-only players (v0.1).

## 4. Core loop
Verb: fish → Reward: fish with rarity + income per second → Reason to repeat:
upgrade rod and tank, steal rarer fish, rebirth for multiplier.
The 30 seconds of fun: the "bite" moment (rod shake, splash, rarity reveal sound).
Session length target: 12 min. Platform: Roblox, phone-first, KB+M second.
Monetisation: 2 game passes (bigger tank, auto-fish), 1 dev product (lure pack) —
no paid random items in v0.1 (avoids paid-random-item rules; check
[[Monetisation Policy, Safety and Age Rules]]).

## 5. Scope
Must: fishing minigame, 12 fish in 4 rarities, aquarium income, steal + 60 s lock,
ProfileStore saving, mobile HUD.
Should: rebirth, leaderboard.  Could: weather events.  Won't: trading, pets, guilds.

## 7. Acceptance criteria
- [ ] A new player catches a fish within 30 s of spawning (no tutorial text needed).
- [ ] Stealing is validated server-side: distance ≤ 12 studs, target base unlocked, cooldown respected.
- [ ] Data survives leave/rejoin and server shutdown (BindToClose) in 20 test runs.
- [ ] Runs at 30+ fps on a low-end Android phone with 12 players.

## 9. Success metric
Private test with 30 players: D1 retention ≥ 25%, average session ≥ 10 min, by 2027-01-15.
```

Systems for this spec live in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] and [[DataStores, Session Locking and ProfileStore]].

## What great looks like

A spec is ready to build from — by a person or an AI agent — when all of these are true. An AI drafting a spec should end its draft with this list, each line marked pass or fail.

- [ ] A stranger can repeat the promise back after reading it once.
- [ ] Evidence links in the Problem section (or an honest "own pain only, unvalidated").
- [ ] Primary user is one specific kind of person; "Not for" names at least one tempting group.
- [ ] Every Must traces to a story; every story has at least one acceptance criterion.
- [ ] Every acceptance criterion is checkable: an observable result, a number where a limit matters, and a note on how it is checked (`auto`, `manual`, `measure`).
- [ ] The state-coverage checklist below has been walked for each Must.
- [ ] Won't list has 3+ items that someone would actually ask for.
- [ ] Non-functional limits are numbers on named hardware or devices.
- [ ] Appetite and a circuit breaker ("if not shippable by `<date>`, cut to `<smaller version>`") are written down.
- [ ] Success metric has a number and a date, and you know where the number will come from.
- [ ] Fits on one page (roughly 600–900 words for a whole product, 150–300 for a mini-spec).

## State coverage: the criteria people forget

Most bugs users meet live in states the happy-path criteria never mention. Walk each Must through this list and write an AC (or an explicit "not handled in v0.1" in Won't) for every row that applies.

| State | Question to answer in an AC | Typical AC |
|---|---|---|
| First run / empty | What does a brand-new user see? | "When there are no items, the list shall show the empty state with one primary action." |
| Loading | What shows while waiting, and after how long? | "If loading takes > 300 ms, show a skeleton; > 10 s, show a retry." |
| Error | What does each failure look like, and can the user recover? | "If the save fails, keep the user's input and show 'Couldn't save — Retry'." |
| Offline / no network | Read-only, queued, or blocked? | "While offline, edits queue locally and sync on reconnect." |
| Permission denied | OS, browser, Discord or Roblox permission missing | "If notification permission is denied, show 'Reminders are off' and a settings link." |
| Large data | 1,000 / 10,000 items, long names, big files | "A list of 5,000 items scrolls at 60 fps on the test device." |
| Bad input | Empty, too long, emoji, RTL text, pasted junk | "Names over 50 characters are rejected with the limit shown." |
| Concurrency | Two tabs, two devices, two players, double-click | "Double-clicking Buy charges once." |
| Interrupted | App killed, laptop sleeps, player leaves mid-action | "If the app closes mid-import, no half-written file remains." |
| Time | Midnight, time zones, daylight saving, clock changed | "Streak day uses the device's local date." |
| Accessibility | Keyboard only, screen reader, 200% text | See [[Accessibility as a Product Requirement]] |
| Upgrade | Existing users' data after an update | "v0.1 data loads in v0.2 unchanged; a backup is written before migration." |
| Abuse | Spam, scripted clients, exploiters | "The server ignores a remote fired more than 5 times per second." |

[[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] and [[Component State Matrix]] go deeper on the time, text and UI-state rows.

## Extra sections by product type

The ten headings stay the same. Add these lines under **8. Technical notes** (or as their own small section) depending on what you are building.

| Product type | Add to the spec | Read |
|---|---|---|
| Desktop tool | OS versions, installer size, signing, auto-update, idle CPU/RAM, tray behaviour | [[Desktop App Release Checklist]] |
| Mobile app | Min OS versions, permissions and when they're asked, store review risks, offline, push | [[Shipping to the App Stores]] |
| Web app / SaaS | Auth method, data residency, plans and limits, GDPR basics, uptime target | [[GDPR and Data Protection for Small Apps]] |
| Discord bot | Intents (privileged or not), bot permissions, command list, rate limits, data kept per server | [[Discord Bot Security, Permissions and Abuse Prevention]] |
| Browser extension | Manifest permissions and host permissions with a reason for each, store policy risks | [[Browser Extensions Build Guide]] |
| CLI | Commands and flags, exit codes, stdout vs stderr, config file location | [[CLI Tools Build Guide]] |
| Roblox game | Server authority rules, DataStore keys and schema, monetisation list and age/policy checks, device targets | [[Monetisation Policy, Safety and Age Rules]] |
| Indie game (engine) | Target fps on min-spec hardware, input devices, save format, store page assets | [[Publishing Indie Games]] |

Write each permission with its reason ("`storage` — save the user's highlights locally"). Store reviewers and users both ask, and an agent will otherwise request more than it needs.

## Worked example C — browser extension spec (filled)

```markdown
# Spec — TabNap (Chrome extension)
status: draft · appetite: 2 weekends · version-target: 0.1.0

## 1. Problem
People with 40+ open tabs complain of slow laptops and lost tabs; built-in tab
discarding is invisible and they don't trust it (forum threads, 2 interviews).

## 2. Promise
TabNap puts idle tabs to sleep after a time you choose and shows exactly which ones it slept.

## 3. Users
Primary: student or developer who keeps 30–100 tabs open on an 8 GB laptop.
Not for: enterprise admins, Firefox/Safari users (v0.1).

## 4. Stories
- As a heavy tab user, I set "sleep after 30 min" so idle tabs stop using memory.
- As a heavy tab user, I see which tabs are asleep and wake one with a click.
- As a heavy tab user, I whitelist sites (music, chat) that must never sleep.

## 5. Scope
Must: idle timer, whitelist, popup list of sleeping tabs, badge count.
Should: keyboard shortcut "sleep all other tabs".  Could: memory-saved estimate.
Won't: sync across devices, tab groups management, analytics, account.

## 7. Acceptance criteria
- [ ] When a tab has been inactive for the set time and is not audible, pinned or whitelisted, the extension shall discard it. [auto: unit test of the rule]
- [ ] If a tab is playing audio, then it shall never be discarded. [manual: YouTube tab]
- [ ] When the user clicks a sleeping tab in the popup, it shall reload and focus within 1 s. [manual]
- [ ] The popup shall open in < 150 ms with 100 tabs. [measure: performance panel]
- [ ] The extension shall make no network requests. [auto: test asserts no fetch; store listing says so]

## 8. Technical notes
Manifest V3, service worker, chrome.tabs.discard, chrome.alarms for the timer
(service workers can stop at any time, so no setInterval). Settings in chrome.storage.sync.
Permissions: `tabs` (read tab state), `storage` (settings), `alarms` (timer). No host permissions.
Start from [[Template - Chrome MV3 Extension]].

## 9. Success metric
200 weekly active users and a ≥ 4.3 store rating by 2027-02-28.

## 10. Open questions / risks
- [ ] Does discard lose form input on some sites? Spike: test 5 common sites.
```

API names above are from general knowledge of Chrome extension APIs — check the Chrome developer docs before building (**unverified** in this pass).

## From one-page spec to agent pack (10 minutes)

```text
Read docs/SPEC.md. Without writing code:
1. List every acceptance criterion with an id (AC1…), rewritten into EARS if needed.
2. For each Must, walk the state-coverage list (first run, loading, error, offline,
   permission denied, large data, bad input, concurrency, interrupted, time,
   accessibility, upgrade, abuse) and propose any missing AC — mark them PROPOSED.
3. Propose Boundaries (folders, allowed dependencies) and Verification commands.
4. Flag anything vague ("fast", "nice", "secure") and suggest a number.
Output as a diff to SPEC.md. I will accept or reject each PROPOSED line.
```

Then continue in [[Writing Specs for AI Coding Agents]] (PLAN, TASKS, task briefs).

## Common AI mistakes when drafting specs

| Mistake | What it looks like | Fix in the prompt |
|---|---|---|
| Too long | 15 stories, 40 criteria, an architecture essay | "One page. Max 5 stories, max 8 ACs per Must." |
| Invented evidence | "Users report…" with no links | "Mark any claim without a link as ASSUMPTION." |
| Empty Won't list | Everything lands in Must or Should | "Fill Won't first, with 3+ things a user would ask for." |
| Solution as problem | "Users need a dashboard" | "Problem section may not name a feature." |
| Generic metrics | "Increase engagement" | "Metric = a number, a date and the data source." |
| Unchecked platform facts | Wrong permission names, store rules, API limits | "Mark platform facts UNVERIFIED with the doc to check." |
| Happy path only | No error or offline criteria | "Walk the state-coverage list for every Must." |

## Pitfalls
- **No Won't list.** Everything tempting sneaks into the Musts. Fill Won't first.
- **Untestable criteria** ("fast", "intuitive"). Add a number or an observable result.
- **Solution in the problem section.** "Users need a tray app" is a solution. Describe the pain.
- **Spec written, then forgotten.** Update `status`, tick criteria, link it from the board card ([[Solo Planning and Task Management]]).
- **Too long.** Past one page means too big. Split into versions or cut.
- **No "Not for".** Without it, every feature request looks valid.

- **Criteria with no check method.** If nobody knows whether it's an automated test, a manual step or a measurement, it won't get checked. Tag each one.
- **Permissions without reasons** (extensions, bots, mobile). Reviewers reject and users distrust over-broad permissions; write the reason next to each.
- **Upgrade path forgotten** in a v0.2 spec. Existing users' data is the one thing you can't fix after release; add an "Upgrade" AC.

## Tips
- **"Won't" is where scope dies.** Anything tempting goes there first; you can promote it later.
- **Write acceptance criteria as tests.** They double as your AI assistant's checklist and your QA list.
- **Appetite, not estimate.** Decide how much time it's *worth*, then fit the scope to that ([[MVP Scoping and Estimation]]).
- **Keep it alive.** Update `status` and tick criteria as you go.
- **Record decisions** with a date when you change the spec (one line: "2026-12-02 — moved unit conversion to Could").

## Checklist
- [ ] Problem has links to evidence
- [ ] Promise is one sentence a stranger understands
- [ ] Primary user and "Not for" named
- [ ] ≤ 5 stories, each passes INVEST
- [ ] Won't list has at least 3 items
- [ ] Every acceptance criterion is testable
- [ ] Non-functional numbers set (CPU, size, platforms)
- [ ] Appetite and success metric with a date
- [ ] Linked from the board and the project note
- [ ] Rubric score ≥ 14 / 20
- [ ] Decision log section present

## FAQ

**How long should a spec take to write?**
For a small app, 1–2 hours; for a feature mini-spec, 15–30 minutes. If it's taking a full day, the scope is too big — split it into versions.

**Is a spec worth it if I'm the only developer?**
Yes. It's the cheapest place to find out you're building the wrong thing, and it's the brief your AI agent and future you will both read. The Won't list alone saves weeks.

**Given/When/Then or EARS?**
Use Given/When/Then for user-visible flows that become UI or integration tests; use EARS for system behaviour, errors and agent requirements. Mixing both in one spec is fine.

**What's the difference between this and a PRD?**
A PRD is the team-sized version with stakeholders, research and sign-off. This is PRD-lite: the same thinking compressed for one person, with no approval steps.

**When should I update the spec once I'm building?**
Whenever scope, a criterion or the metric changes — with a dated line in the Decisions section. Don't silently edit; you lose the record of why.

**Can an AI write the spec for me?**
It can interview you and draft it, which is useful. You must supply the evidence, the Won't list and the appetite — those are judgement calls. Then score it with the rubric.

**Do games really need acceptance criteria?**
Yes, for the non-fun parts: saving, server validation, performance and the first 30 seconds. Fun itself is judged by playtests and retention, so put that in the success metric.

**How many acceptance criteria is right?**
Roughly 2–6 per Must feature. Fewer usually means unhappy paths are missing; many more means the feature should be split.

**Where do wireframes go?**
Link them under Flows (Figma, Excalidraw or a photo of paper). For AI agents, also save a PNG in the repo (`docs/mocks/`) so it can be attached to a task brief.

**Should the spec include pricing?**
Only the decision that affects the build (free, one-time, subscription, which features are paid). Price points live in the selling notes such as [[Pricing Models for Desktop Utilities]] and [[Pricing Experiments and A-B Tests for a Solo Product]].

**What if I can't fill the Problem evidence?**
Write "own pain only, unvalidated" and lower the appetite. Validation steps: [[Validating App Ideas]].

## Unverified / changes fast
- Kiro's use of EARS for requirements is from secondary sources in 2026-11; tool behaviour may change.
- GitHub Spec Kit command names changed from `/specify`, `/plan`, `/tasks` (2025) to `/speckit.specify`, `/speckit.plan`, `/speckit.tasks` etc. in current docs (checked 2026-11-28); check your installed version.

- Chrome extension API names and permission behaviour in example C are from general knowledge; check the Chrome developer docs and [[Template - Chrome MV3 Extension]].

## Real-world references
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — a full spec for a security app built on this template.
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — the build that follows a Roblox game spec like example B.
- [[Screen Blueprints - Common App and Web Screens]] — reference screens for the Flows section.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — what real products put in their technical notes.
- [[AI Task Brief and Acceptance Criteria Templates]] — Build Kit: acceptance criteria that turn into agent tasks.
- [[Definition of Done Checklists per App Type]] — Build Kit: non-functional "done" lists.
- EARS (Alistair Mavin et al.) — https://alistairmavin.com/ears/
- Cucumber Gherkin reference — https://cucumber.io/docs/gherkin/reference/
- GitHub Spec Kit — https://github.github.com/spec-kit/

## Sources
- https://basecamp.com/shapeup/1.2-chapter-03 — appetite vs estimate (checked 2026-11)
- https://github.github.com/spec-kit/ — spec → plan → tasks flow used by agent tools (checked 2026-11)
- https://infoworld.com/article/4171332/four-cutting-edge-tools-for-spec-driven-development.html — Kiro requirements in EARS (checked 2026-11)
- Template itself synthesised for this vault.

## Related
- [[Accessibility as a Product Requirement]] — the accessibility section and acceptance criteria
- [[Writing Specs for AI Coding Agents]] — turn this spec into an agent brief
- [[MVP Scoping and Estimation]] — cut it to fit the appetite
- [[Prioritisation Frameworks]] — rank Shoulds and Coulds
- [[Validating App Ideas]] — evidence for section 1
- [[Finishing, Shipping and Killing Projects]] — uses section 7 and 9
- [[Product & Process MOC]]

- [[Component State Matrix]] — UI states to cover in criteria
- [[Browser Extensions Build Guide]] — build guide behind example C
- [[Discord Bot Features That Make a Great Bot]] — what a bot spec should consider

