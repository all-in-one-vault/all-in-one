---
created: 2026-12-02
updated: 2026-12-02
tags: [track, roblox, luau, game, ai-coding]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "A phase-by-phase track for building and publishing a first Roblox game with an AI coding agent and Rojo: eight phases from setup to launch, each with a copy-paste session prompt, a realistic agent time estimate, the human-only steps (Studio, publishing, playtests, questionnaire, passes), a check gate and stuck tips; about one week including playtests."
use-when: ["building a Roblox game with Claude Code, Cursor or Copilot and Rojo", "you want one agent session per phase with proof before moving on", "you need to know which Roblox steps only a human can do"]
stack: [roblox, luau, rojo, profilestore, roblox-studio]
level: beginner
verified: 2026-12-02
---

# Track — Build Your First Roblox Game with AI

> [!summary] TL;DR
> - **Realistic total:** about **one week including playtests** (8 phases, roughly 12–18 hours of agent work and 6–10 hours of your own building, testing and playtesting).
> - **Who:** new Roblox creators, or developers new to Roblox, who will drive an AI agent and do the in-Studio checks themselves.
> - **Stack:** Rojo + strict Luau + ProfileStore-style session-locked data, from `Starters/roblox-rojo-project` / [[Template - Roblox Rojo Project]]. **Alternative:** Studio-only scripting with the same layout ([[Your First Roblox Game in a Weekend]]); Studio MCP for in-Studio edits ([[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]]).
> - **Rules that never bend:** server owns all state; every remote validated and rate-limited; data session-locked; paid items follow [[Monetisation Policy, Safety and Age Rules]].
> - Before phase 1, connect the vault's MCP tools with [[AI Tools Setup]].

> [!info] A helping hand, not a script
> This track is one good route, not the only one. Skip, merge, reorder or change phases to fit the project; the session prompts are starting points to edit, not rules. The agent should still use its own judgement, read whatever other notes the work needs (search the vault or [[AI Index]]), and say when a different approach is better.

## Use this note when
- You want a Roblox game built with an agent in checkable steps. Only a weekend? [[Your First Roblox Game in a Weekend]]. Chasing a trend? [[Making a Roblox Trend Game Fast]].
- For the reference reading path, see the Roblox section of [[AI Reference Guide]].

## Who it's for and prerequisites
- **For:** beginners who play Roblox and want to make one; web or app developers moving to Roblox.
- **AI tool:** Claude Code, Cursor or Copilot agent mode with the vault's MCP tools ([[AI Tools Setup]]); optionally the Roblox Studio MCP server.
- **Installed:** Roblox Studio, Rokit (installs Rojo, Wally, selene, StyLua), Git, VS Code with the Rojo and luau-lsp extensions.
- **Accounts:** a Roblox account; check creator age and payout rules in [[Monetisation Policy, Safety and Age Rules]].
- **Devices:** a phone and ideally a tablet for playtests.

## Stack and alternatives

| Part | Assumed | Alternatives |
|---|---|---|
| Code workflow | Rojo + VS Code (`Starters/roblox-rojo-project`) | Studio editor only ([[Studio Workflow, Tooling and Testing]]) |
| AI in Studio | Claude Code edits files, Rojo syncs | Studio Assistant or Studio MCP |
| Data | ProfileStore-style session locking ([[DataStores, Session Locking and ProfileStore]]) | Plain DataStore with retries (riskier) |
| Genre base | Simulator ([[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]) | Obby, tycoon, tower defense ([[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]) |

> [!tip] How to run a phase
> 1. **One phase per agent session**; start fresh each time.
> 2. **Paste the phase prompt first** with placeholders filled; approve the plan; then let it build.
> 3. **Require the proof** the prompt asks for (analysis output, test output, a Play-mode check you can repeat).
> 4. **Do the "You do this" steps** in Studio and on real devices yourself.
> 5. **Tick the gate**; ask the agent to fix fails in the same session.
> 6. **Commit after each phase.**

Placeholders: `<vault path>`, `<project name>`, `<one-sentence idea>`, `<genre>`.

---

## Phase 1 — Setup and design
**Goal:** a synced Rojo project, a one-page design and an approved plan.
**Time:** ~1 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Copy `Starters/roblox-rojo-project` out of the vault; run `rokit install`.
> - Create a new place in Studio, install the Rojo plugin, connect to `rojo serve`.
> - Publish the place to Roblox (private) and turn on **Enable Studio Access to API Services** so DataStores work in Studio tests.

```text
Project: <project name>, a Roblox <genre> game. Idea: <one-sentence idea>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Use the all-in-one-vault MCP tools (get_reading_path, get_note, search_notes) if connected; otherwise open the files. Read frontmatter and TL;DR first. Project notes go in this repo's CLAUDE.md and docs/.

Read: "AI Reference Guide" (Roblox path and Hard rules), "Roblox Development MOC", "Core Loops, Progression and Rewards", "Roblox Audience and Virality", the matching genre playbook ("Roblox Genre Playbooks - Obby, Tycoon and Tower Defense" or "Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games"), "Scope Control and Game Jams".
Start from: this repo, copied from Starters/roblox-rojo-project ("Template - Roblox Rojo Project"). Create CLAUDE.md from the Roblox Rojo section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Build: docs/design.md (core loop as "do X -> get Y -> spend on Z -> do X faster", 3–5 v1 features, "not in v1", target first-session length, what the first 30 seconds look like); docs/plan.md for phases 2–8 of "Track - Build Your First Roblox Game with AI".
Proof before stopping: `rojo build` output, selene and StyLua --check output, the two docs. Wait for approval.
```

**Check gate**
- [ ] Rojo syncs and the starter's sample feature works in Play mode
- [ ] selene and StyLua clean; every script `--!strict`
- [ ] Design doc has the loop, v1 list and "not in v1" list
- [ ] Committed

**If the agent gets stuck:** tooling errors → [[Roblox Dev Tooling]], [[Errors and Fixes - Roblox and Luau]].

---

## Phase 2 — Core loop (server-authoritative)
**Goal:** the main action and reward working on the server, client only sends intent.
**Time:** ~2–3 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Start a 2-player local test server in Studio and play the loop for 10 minutes. Is it fun without UI? If not, change the loop now.

```text
Phase 2 of "Track - Build Your First Roblox Game with AI" for <project name>. Read docs/design.md and docs/plan.md.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Client-Server Architecture and Remote Security", "Remotes and Networking Patterns", "Luau Strict Typing and the New Type Solver", "Game Loop Build Walkthrough - Strict Server-Authoritative Simulator", "Cookbook - Luau and Roblox Recipes".

Build: docs/remotes.md (each remote: name, direction, payload type, validation, rate limit); the core action and reward as a server service plus a thin client controller, using the starter's Net module.
Constraints: server validates type, range, rate and ownership on every remote; no RemoteFunction invoked server -> client; currency only changes on the server.
Proof before stopping: luau-lsp analysis and selene output with zero errors; Lune tests for the reward maths; steps I can repeat in a 2-player test to see it work and to see a bad request rejected.
```

**Check gate**
- [ ] Client only sends intent; server validates every remote
- [ ] Remotes declared in one module and documented
- [ ] Currency cannot be changed by the client
- [ ] The loop is fun for 10 minutes in grey boxes
- [ ] Committed

**If the agent gets stuck:** exploit worries → [[Common Roblox Exploits and How to Stop Them]]. Type errors → [[Luau Strict Typing and the New Type Solver]].

---

## Phase 3 — Saved data
**Goal:** player data that saves safely, survives rejoin and server shutdown.
**Time:** ~1.5–2 h of agent work + ~30 min of yours.

> [!todo] You do this
> - In the published test place: earn currency, leave, rejoin. Then shut down the server from the Creator Hub mid-session and rejoin.

```text
Phase 3 of "Track - Build Your First Roblox Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "DataStores, Session Locking and ProfileStore", "Postmortems - Game Launches, Live Ops and Economy Failures" (data-loss parts).

Build: docs/data.md with the schema and a version number; DataService with session locking, retries with backoff, autosave, BindToClose and a migration function for future versions; wire currency and progress to it.
Constraints: one profile per player; no direct DataStore calls outside DataService.
Proof before stopping: Lune tests for migration and defaults; the exact rejoin and shutdown test steps for me; analysis clean.
```

**Check gate**
- [ ] Session locking, retries, autosave, `BindToClose` and schema version in place
- [ ] Data survives rejoin and a forced server shutdown
- [ ] Migration tested from an older schema
- [ ] Committed

**If the agent gets stuck:** data loss or "session locked" errors → [[DataStores, Session Locking and ProfileStore]], [[Errors and Fixes - Roblox and Luau]].

---

## Phase 4 — Progression and features
**Goal:** upgrades plus one retention system (daily reward, quests, rebirth or leaderboard).
**Time:** ~2–3 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Play the first 30 minutes as a new player with a timer. Note when you got bored.

```text
Phase 4 of "Track - Build Your First Roblox Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths", "Difficulty, Flow and Frustration Design", and if used "Global Leaderboards with OrderedDataStore" or "Social Features - Invites, Parties and Friends in Roblox".

Build: upgrades bought on the server with price checks; one retention system from the design; a pacing table in docs/pacing.md (minutes to each upgrade for the first 30 minutes) with config values in one module.
Constraints: rewards cannot be claimed twice; leaderboard writes stay within DataStore limits.
Proof before stopping: Lune tests for prices, rewards and reset times; the pacing table; analysis clean.
```

**Check gate**
- [ ] Upgrades validated on the server
- [ ] Retention system saves, resets correctly and cannot be double-claimed
- [ ] Pacing table exists and matches your timed play
- [ ] Committed

**If the agent gets stuck:** balance feels off → [[Core Loops, Progression and Rewards]]. Leaderboard throttling → [[Global Leaderboards with OrderedDataStore]].

---

## Phase 5 — UI, onboarding and world
**Goal:** HUD, shop and settings that work on phone, tablet, PC and gamepad; a finished-looking spawn.
**Time:** ~2–3 h of agent work + ~1.5 h of yours (building and checking in Studio).

> [!todo] You do this
> - Build or place the world in Studio (terrain, lighting, spawn) using [[Building, Terrain and Lighting Workflow]]; only use free models you have checked ([[Free Models, Plugins and Backdoors - Staying Safe]]).
> - Check every screen in the Studio device emulator **and on a real phone**.

```text
Phase 5 of "Track - Build Your First Roblox Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "UI Development", "Game UI Types and HUD Design", "Game Menus Inventory Shop and Onboarding", "Onboarding and First-Run Experience Design", "Roblox UI References", "Sleek Game and Roblox UI References", "Premium UI Polish Pass - Checklist per Platform" (universal 12 and Roblox list).

Build: HUD (currency, main action button), shop and settings panels, first-time player guidance that needs no reading, sounds and small effects on rewards ("Audio and Sound Design on Roblox", "Animation and VFX in Roblox").
Constraints: scale-based sizing with UIScale/UIAspectRatioConstraint; respect GuiService:GetGuiInset(); one font family, max 3 text sizes per panel; tweens 0.1–0.25 s; gamepad navigation with SelectionGroups.
Proof before stopping: the Roblox polish list as a pass/fail table; screenshots or a precise list of what to check per device size.
```

**Check gate** (Roblox polish list and template What great looks like)
- [ ] UI scales on phone, tablet, PC and console; nothing under the jump button or top bar
- [ ] Buttons have hover, press and gamepad selection states
- [ ] Shop, inventory and settings close with the same control in the same place
- [ ] A new player knows what to do within 30 seconds
- [ ] Every reward has a sound and visual response
- [ ] Committed

**If the agent gets stuck:** UI broken on phone → [[UI Development]], [[Roblox UI References]]. Looping fixes → prompt C3 in [[Prompt Library - Build, Review and Fix Prompts]].

---

## Phase 6 — Monetisation and safety
**Goal:** optional paid items done correctly; text filtered; admin tools.
**Time:** ~1.5–2 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Create game passes or developer products in the Creator Hub and give the agent their IDs.
> - Fill in the **experience questionnaire** and maturity settings honestly.
> - Test a purchase in Studio (test purchases are free there).

```text
Phase 6 of "Track - Build Your First Roblox Game with AI" for <project name>. Product IDs: <ids>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Monetisation Policy, Safety and Age Rules", "Pricing Robux Products and DevEx Maths", "Admin, Moderation and Reporting Tools", "Common Roblox Exploits and How to Stop Them"; then run prompt B2 (security review) from "Prompt Library - Build, Review and Fix Prompts".

Build: ProcessReceipt that records the purchase id before granting and returns PurchaseGranted only after saving; game pass checks on join and on purchase; text filtering on all player-typed text shown to others; basic admin commands restricted by user id or group rank.
Constraints: no paid random items unless they meet the current rules in the policy note; show price and contents before the prompt.
Proof before stopping: Lune tests for receipt idempotency; the security review table with blockers fixed; analysis clean.
```

**Check gate**
- [ ] `ProcessReceipt` idempotent and grants once
- [ ] Paid items follow current Roblox rules
- [ ] All player text filtered
- [ ] Security review has no blockers
- [ ] Questionnaire submitted
- [ ] Committed

**If the agent gets stuck:** "paid and got nothing" → [[Monetisation Policy, Safety and Age Rules]]. Exploits → [[Common Roblox Exploits and How to Stop Them]].

---

## Phase 7 — Tests, performance and playtests
**Goal:** a release candidate tested by real players on real devices.
**Time:** ~1.5–2 h of agent work + ~2–3 h of yours (playtests).

> [!todo] You do this
> - Run a playtest with 3–5 people in a private server, at least two on phones. Watch, do not explain.
> - Check frame rate on the lowest phone you have.

```text
Phase 7 of "Track - Build Your First Roblox Game with AI" for <project name>. Playtest notes: <notes>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Testing Roblox Games", "Performance, Streaming and Mobile", "Analytics, Live Ops and Events", "Definition of Done Checklists per App Type" (section 6, Roblox).

Build: fix the top playtest issues; Lune tests for economy maths in CI; StreamingEnabled-safe code (WaitForChild with timeouts); funnel analytics events (joined, first action, first upgrade, left); no per-frame allocations in hot loops.
Proof before stopping: CI result; the Roblox Definition of Done (feature and release) as a pass/fail table; what changed for each playtest issue.
```

**Check gate**
- [ ] Top playtest issues fixed
- [ ] Steady frame rate on a low-end phone; server memory stable over 30 minutes
- [ ] Funnel events visible in analytics
- [ ] Roblox Definition of Done passes
- [ ] Committed

**If the agent gets stuck:** lag → [[Performance, Streaming and Mobile]]. Tests in Lune → [[Testing Roblox Games]], [[Luau Beyond Roblox - Lune and Standalone Tooling]].

---

## Phase 8 — Launch
**Goal:** public game with a store page, community and first clips.
**Time:** ~1 h of agent work + ~2 h of yours.

> [!todo] You do this
> - Upload icon and thumbnails, set genre and description, and **make the game public**.
> - Create the group and Discord server; record and post the first short clips.
> - Watch a live server for an hour after launch.

```text
Phase 8 of "Track - Build Your First Roblox Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Release Readiness Checklist - Any App" (core and Roblox add-on), "Discovery and the Algorithm", "Building a Roblox Community - Groups, Discord and Update Cadence", "Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors". Use prompts A1, B2, B3 and C3 from "Prompt Library - Launch, Grow and Sell Prompts".

Build: description and thumbnail captions, a Discord server layout, a 4-week video plan with 10 clip ideas, update notes for v1, and the Release Readiness checklist as a pass/fail table.
Constraints: no misleading thumbnails; content suitable for the game's maturity label.
Proof before stopping: the filled checklist; drafts saved in docs/.
```

**Check gate (final launch checklist)**
- [ ] Release Readiness core list and Roblox add-on pass
- [ ] Every remote validated; data session-locked; receipts idempotent
- [ ] Tested on phone, tablet and PC with touch and gamepad
- [ ] Questionnaire done; text filtered
- [ ] Icon, thumbnails and description set; game public
- [ ] Analytics running; update 1 planned with a date

**If the agent gets stuck:** nobody plays → [[Discovery and the Algorithm]], [[Roblox Audience and Virality]].

---

## Doing it without an AI?
Follow the same eight phases. Treat each phase prompt as your task list: read the notes it names, build what it lists in Studio or Rojo, and show yourself the same proof before ticking the gate. Expect 4–6 weeks part-time.

## Matching kickoff prompt
Phase 1's prompt is the short form. The full one is **"3. Roblox game"** in [[Prompt Library - Kickoff Prompts per Project Type]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Trusting the client for currency or damage | Server decides; the client asks. |
| Testing only on PC | Most players are on phones; test on a real phone every UI phase. |
| Skipping the 10-minute fun check | Fix the loop in phase 2, when it is cheap. |
| Paid random items without reading the rules | Phase 6 reads the policy first. |
| Agent edits in Studio and files at once | Pick one source of truth (Rojo files); see [[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]]. |

## Unverified / changes fast
- Roblox policies (paid random items, age checks, questionnaire) and API limits change; check the linked notes' `verified:` dates.
- Time estimates assume a small simulator-style game.

## Sources
- Vault notes linked above and `Starters/roblox-rojo-project` (read 2026-12-02).

## Related
- [[Prompts and Tracks MOC]] · [[Prompt Library - Kickoff Prompts per Project Type]]
- [[Roblox Development MOC]] · [[Starters Index]] · [[Reference Repos - Roblox and Luau]]
