---
created: 2026-12-02
updated: 2026-12-02
tags: [track, gamedev, godot, unity, indie, ai-coding]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "A phase-by-phase track for finishing and publishing a small indie game in Godot 4 (or Unity 6) with an AI coding agent: eight phases from prototype to store page, each with a copy-paste session prompt, a realistic agent time estimate, the human-only steps (playing, art and level building, playtests, store accounts, publishing), a check gate and stuck tips; about 2–4 weeks including playtesting."
use-when: ["finishing a small PC game with Claude Code, Cursor or Copilot", "you want one agent session per phase with a playable build each time", "you need to know which game-dev steps only a human can do"]
stack: [godot, gdscript, unity, csharp, itch-io, steam]
level: intermediate
verified: 2026-12-02
---

# Track — Finish a Small Indie Game with AI

> [!summary] TL;DR
> - **Realistic total:** about **2–4 weeks including playtesting** (8 phases, roughly 15–25 hours of agent work and 15–30 hours of yours; art, level design and playtests are the slow human parts).
> - **Who:** hobby and first-time game developers who want to **finish** a game of 15–45 minutes with one core mechanic.
> - **Stack:** Godot 4 with typed GDScript, from `Starters/godot-4-project` / [[Template - Godot 4 Project]], published on itch.io first. **Alternative:** Unity 6 from `Starters/unity-6-project` / [[Template - Unity 6 Project]]; Steam after itch.io.
> - **Rule:** every phase ends with a playable build. If time runs short, cut content, not testing or polish.
> - Before phase 1, connect the vault's MCP tools with [[AI Tools Setup]].

> [!info] A helping hand, not a script
> This track is one good route, not the only one. Skip, merge, reorder or change phases to fit the project; the session prompts are starting points to edit, not rules. The agent should still use its own judgement, read whatever other notes the work needs (search the vault or [[AI Index]]), and say when a different approach is better.

## Use this note when
- You want an agent to help you finish a small game in checkable steps. Worked example: [[Build a Small Game Start to Finish in Godot]].
- Making a Roblox game? Use [[Track - Build Your First Roblox Game with AI]].

## Who it's for and prerequisites
- **For:** solo developers, jam veterans, programmers new to games.
- **AI tool:** Claude Code, Cursor or Copilot agent mode with the vault's MCP tools ([[AI Tools Setup]]). The agent edits scripts and scene files; **you** run the game and judge feel.
- **Installed:** Godot 4 (or Unity 6), Git with LFS ([[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]]), a gamepad.
- **Accounts:** itch.io (and Steamworks later if wanted).
- **Assets:** your own or licensed packs; record licences as you go ([[Tools & Assets MOC]]).

## Stack and alternatives

| Part | Assumed | Alternatives |
|---|---|---|
| Engine | Godot 4 (`Starters/godot-4-project`) | Unity 6 (`Starters/unity-6-project`); Unreal only for high-end 3D ([[Game Engine Picker]]) |
| Language | Typed GDScript | C# in Godot or Unity |
| Store | itch.io | Steam ([[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]) |
| Tests | GUT headless in CI ([[Testing in Game Engines]]) | Manual QA list ([[Game Testing and QA]]) |

> [!tip] How to run a phase
> 1. **One phase per agent session**; start fresh each time.
> 2. **Paste the phase prompt first**, approve the plan, then let it build.
> 3. **Require the proof** (headless test output, export output, and steps you can play to see the change).
> 4. **Play it yourself** before ticking the gate; the agent cannot judge feel.
> 5. **Tick the gate**; fails get fixed in the same session.
> 6. **Commit after each phase** (Git LFS for binary assets).

Placeholders: `<vault path>`, `<project name>`, `<pitch>`, `<genre>`.

---

## Phase 1 — Scope and setup
**Goal:** a design one-pager cut to size and a project that opens and runs.
**Time:** ~1 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Copy `Starters/godot-4-project` out of the vault and open it in Godot once (imports assets).
> - Decide your hard deadline and weekly hours; the agent cuts scope to fit.

```text
Project: <project name>, a small <genre> game in Godot 4. Pitch: <pitch>. Target length: <minutes>. My time: <hours per week> until <date>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Use the all-in-one-vault MCP tools (get_reading_path, get_note, search_notes) if connected; otherwise open the files. Read frontmatter and TL;DR first. Project notes go in this repo's CLAUDE.md and docs/.

Read: "AI Reference Guide" (Indie game path), "Game Engine Picker", "Scope Control and Game Jams", "Godot 4 Crash Course", "One-Page Spec Template", "Build a Small Game Start to Finish in Godot".
Start from: Starters/godot-4-project ("Template - Godot 4 Project"). Create CLAUDE.md from the Godot section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Build: docs/design.md (core loop, controls, win/lose, content split into must/should/cut sized to my hours); docs/plan.md for phases 2–8 of "Track - Finish a Small Indie Game with AI".
Proof before stopping: headless GUT run output; the two docs. Wait for approval.
```

**Check gate**
- [ ] Project opens and runs; GUT runs headless
- [ ] Must-list fits your hours with margin
- [ ] Committed

**If the agent gets stuck:** scope creep → [[Scope Control and Game Jams]].

---

## Phase 2 — Core mechanic prototype
**Goal:** the core mechanic playable for 2 minutes in grey boxes, and fun.
**Time:** ~2–3 h of agent work + ~1 h of yours (playing and tuning).

> [!todo] You do this
> - Play it with keyboard and gamepad. Tweak exported values in the Inspector until it feels right. If it is not fun, change the mechanic now.

```text
Phase 2 of "Track - Finish a Small Indie Game with AI" for <project name>. Read docs/design.md.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Game Programming Patterns", "Game Architecture - Loop, Systems and ECS", "Physics and Collision Basics", "Camera Systems".

Build: player movement and the core action, camera, one test scene, docs/architecture.md describing the scene structure and autoloads.
Constraints: typed GDScript everywhere; input only through the Input Map; tuning values as @export variables; scenes runnable on their own (F6); autoloads small and single-purpose.
Proof before stopping: GUT tests for any pure logic; list of the @export values I should tune and what each does.
```

**Check gate**
- [ ] Mechanic fun for 2 minutes without art
- [ ] Input Map only; works with keyboard and gamepad
- [ ] Untyped-declaration warnings treated as errors and none present
- [ ] Committed

**If the agent gets stuck:** physics jitter → [[Physics and Collision Basics]]. Not fun → [[Core Loops, Progression and Rewards]].

---

## Phase 3 — Full loop and first level
**Goal:** start to win/lose with one complete level or mode.
**Time:** ~2–3 h of agent work + ~2–3 h of yours (level building).

> [!todo] You do this
> - Build or lay out level 1 in the editor (the agent can make tools, you make the space).
> - Watch one person who has never seen the game play it.

```text
Phase 3 of "Track - Finish a Small Indie Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Tilemaps and Level Design Workflow", "Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding", "Difficulty, Flow and Frustration Design".

Build: enemies or challenges as reusable scenes tuned by exported values; win and lose conditions; restart; level loading; any small editor helpers that speed up my level building.
Proof before stopping: GUT tests for state machines and win/lose logic; steps for me to play the full loop.
```

**Check gate**
- [ ] Start → play → win or lose → restart works
- [ ] A stranger finished level 1 and you noted where they struggled
- [ ] Committed

**If the agent gets stuck:** AI behaviour → [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]].

---

## Phase 4 — Feel, UI, save and settings
**Goal:** juicy core actions, menus that work with every input, saves and settings.
**Time:** ~3–4 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Judge the feel: play with sound on, try every menu with gamepad only.

```text
Phase 4 of "Track - Finish a Small Indie Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Game Feel and Juice", "Game Feel Implementation in Godot, Unity and Unreal", "Game UI Types and HUD Design", "Game Menus Inventory Shop and Onboarding", "Save Systems and Settings Menus".

Build: juice on the core action (hit-stop, screen shake with an off switch, particles, sound); main menu, pause menu and HUD; saves; settings for volume buses, fullscreen/vsync, controls remapping and reduced screen shake.
Constraints: saves versioned and written atomically (temp file then rename) with a fallback for corrupt files; settings apply instantly; UI uses containers and anchors.
Proof before stopping: GUT tests for save/load, migration and corrupt-file fallback; a list of what to check by hand.
```

**Check gate** (template What great looks like and indie polish list)
- [ ] Saves versioned, atomic and survive a corrupt file
- [ ] Remapping works for keyboard and gamepad and persists
- [ ] Controller, mouse and keyboard all drive menus; prompts match the active device
- [ ] Pause menu reachable from everywhere
- [ ] Committed

**If the agent gets stuck:** menu focus issues with gamepad → [[Game UI Types and HUD Design]].

---

## Phase 5 — Content complete
**Goal:** all must-have content in rough form; nothing new after this phase.
**Time:** ~2–4 h of agent work + ~5–10 h of yours (levels, art, audio).

> [!todo] You do this
> - Build the remaining levels; import art and audio; record each asset's licence in `docs/credits.md`.
> - Create the itch.io page as a draft with a GIF of the core mechanic.

```text
Phase 5 of "Track - Finish a Small Indie Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity", "Building an Audience Before Launch", "Marketing an Indie Game".

Build: support for the remaining content (new enemy types, mechanics variants, level select); a credits screen read from docs/credits.md; an in-game feedback link.
Constraints: no new features outside the must-list; ideas go to docs/after-launch.md.
Proof before stopping: GUT output; a checklist of the must-list with done/not done.
```

**Check gate**
- [ ] Every must-list item exists
- [ ] No placeholder art in the first 5 minutes
- [ ] Credits and licences recorded
- [ ] itch.io draft page exists
- [ ] Committed

**If the agent gets stuck:** import problems → [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].

---

## Phase 6 — Playtest and tune
**Goal:** five or more outside players finish the game; top problems fixed.
**Time:** ~2–3 h of agent work + ~3–5 h of yours.

> [!todo] You do this
> - Send a build to 5+ playtesters (ideally watch them). Paste notes into `docs/playtest.md`.

```text
Phase 6 of "Track - Finish a Small Indie Game with AI" for <project name>. Read docs/playtest.md.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Game Testing and QA", "Running a Beta Programme End to End", "Difficulty, Flow and Frustration Design", "Testing in Game Engines". Run prompt D1 from "Prompt Library - Build, Review and Fix Prompts" for save and scoring code.

Build: group the playtest notes into themes; fix the top issues; tune difficulty values; add tests for anything that broke.
Proof before stopping: themes table with what changed for each; GUT output.
```

**Check gate**
- [ ] Notes from 5+ players
- [ ] Most testers reach the end without rage-quitting
- [ ] Crashes and blockers from playtests fixed
- [ ] Committed

**If the agent gets stuck:** too hard or too easy → [[Difficulty, Flow and Frustration Design]].

---

## Phase 7 — Polish, accessibility, performance
**Goal:** release candidate.
**Time:** ~2–3 h of agent work + ~1–2 h of yours.

> [!todo] You do this
> - Run the game on the lowest PC you target (and a Steam Deck if targeted); try it on a TV or at 1280×800.

```text
Phase 7 of "Track - Finish a Small Indie Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Premium UI Polish Pass - Checklist per Platform" (universal 12 and Indie game list), "Game Accessibility Implementation in Godot, Unity and Unreal", "Performance and Profiling in Engines", "Definition of Done Checklists per App Type" (section 7, Indie game). Run prompts B3, B4 and B5 from "Prompt Library - Build, Review and Fix Prompts".

Build: fixes from the three passes; subtitles if there is speech; colour-blind-safe signals; CI export job producing Windows (and Web/Linux if targeted) builds on tags.
Proof before stopping: polish and Indie game DoD tables as pass/fail; frame-time numbers from the profiler before and after; CI export output.
```

**Check gate** (indie polish list and template What great looks like)
- [ ] UI holds at 16:9, 16:10, 21:9 and 1280×800; text readable on a TV
- [ ] Settings include volume, sensitivity, subtitles, colour-blind options, reduced shake
- [ ] Steady frame rate on the lowest target hardware
- [ ] Indie game Definition of Done passes
- [ ] Committed and tagged as release candidate

**If the agent gets stuck:** frame drops → [[Performance and Profiling in Engines]].

---

## Phase 8 — Publish
**Goal:** game public on itch.io (and/or Steam) with a launch plan running.
**Time:** ~1–1.5 h of agent work + ~2–3 h of yours.

> [!todo] You do this
> - Test the exported build on a clean machine with no editor installed.
> - Upload builds, capsule art, screenshots and trailer/GIF; set price and tax settings; press publish.
> - Post in the places on the launch plan and answer feedback.

```text
Phase 8 of "Track - Finish a Small Indie Game with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Publishing Indie Games", "Monetisation for Premium PC Games", "Mockup, Screenshot and Trailer Tools", "Release Readiness Checklist - Any App" (core and PC indie game add-on). Use prompts A1, A3, B1, B4 and C3 from "Prompt Library - Launch, Grow and Sell Prompts".

Build: store page text and screenshot captions; price recommendation with UK/EU/US VAT handling marked [CHECK]; launch plan; 10 short video ideas; changelog; Release Readiness as pass/fail.
Constraints: no debug overlays or cheats in release builds; screenshots show real gameplay.
Proof before stopping: the filled checklist; release export output; drafts in docs/.
```

**Check gate (final launch checklist)**
- [ ] Release Readiness core list and PC indie game add-on pass
- [ ] Builds tested on a clean machine; no debug tools left on
- [ ] Saves survive an update
- [ ] Credits and licences complete
- [ ] Store page complete; price and tax settings checked
- [ ] Feedback channel ready; version and changelog published

**If the agent gets stuck:** nobody sees it → [[Marketing an Indie Game]]. Launch lessons → [[Postmortems - Game Launches, Live Ops and Economy Failures]].

---

## Doing it without an AI?
Follow the same eight phases, using each prompt as your task list and producing the same proof before each gate. Expect about 8–12 weeks part-time.

## Matching kickoff prompt
Phase 1's prompt is the short form. The full one is **"8. Indie game (Godot or Unity)"** in [[Prompt Library - Kickoff Prompts per Project Type]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Letting the agent judge "fun" | You play every phase; feel is a human call. |
| Adding features after phase 5 | Content lock; ideas go to `docs/after-launch.md`. |
| Agent editing `.tscn` files you have open | Close scenes in the editor before the agent edits them, then reload. |
| Testing only with friends who know the game | Phase 6 needs strangers. |
| Store page on launch day | Draft in phase 5. |

## Unverified / changes fast
- Store fees, Steam review times and engine versions change; check [[Publishing Indie Games]] and the template notes.
- Time ranges depend heavily on how much art and level design you do yourself.

## Sources
- Vault notes linked above and `Starters/godot-4-project`, `Starters/unity-6-project` (read 2026-12-02).

## Related
- [[Prompts and Tracks MOC]] · [[Prompt Library - Kickoff Prompts per Project Type]]
- [[Game Engines & Gamedev MOC]] · [[Starters Index]] · [[Reference Repos - Godot, Unity and Indie Games]]
