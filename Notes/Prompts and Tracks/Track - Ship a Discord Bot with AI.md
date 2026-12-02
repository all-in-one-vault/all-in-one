---
created: 2026-12-02
updated: 2026-12-02
tags: [track, discord, bot, typescript, python, ai-coding]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "A phase-by-phase track for building and launching a Discord bot with an AI coding agent: seven phases from setup to launch, each with a copy-paste session prompt, a realistic agent time estimate, the human-only steps, a check gate and stuck tips; about 1–2 days of sessions plus your own testing."
use-when: ["building a Discord bot with Claude Code, Cursor or Copilot", "you want one agent session per phase with clear proof before moving on", "you need to know which steps only a human can do (Developer Portal, token, inviting, hosting accounts)"]
stack: [discord-js, typescript, node, discord-py, python, sqlite, postgresql, docker]
level: beginner
verified: 2026-12-02
---

# Track — Ship a Discord Bot with AI

> [!summary] TL;DR
> - **Realistic total:** about **1–2 days of agent sessions plus your testing** (7 phases, roughly 8–12 hours of agent work and 3–5 hours of your own checks, spread however you like).
> - **Who:** anyone who wants a slash-command bot live in real servers and is happy to drive an AI agent and test what it builds. Little coding experience needed; reading code helps.
> - **Stack:** discord.js + strict TypeScript, SQLite (PostgreSQL later), Docker on a small VPS or PaaS, from `Starters/discord-bot` / [[Template - Discord Bot]]. **Alternative:** discord.py from `Starters/discord-py-bot` / [[Template - discord.py Bot]].
> - **Rhythm:** one phase per agent session → paste the phase prompt → the agent shows proof → you do the "You do this" steps → tick the gate → commit.
> - Before phase 1, connect the vault's MCP tools with [[AI Tools Setup]] so the agent can fetch notes by title.

> [!info] A helping hand, not a script
> This track is one good route, not the only one. Skip, merge, reorder or change phases to fit the project; the session prompts are starting points to edit, not rules. The agent should still use its own judgement, read whatever other notes the work needs (search the vault or [[AI Index]]), and say when a different approach is better.

## Use this note when
- You want a bot built by an AI agent in clear, checkable steps. For the reference material, read [[Discord Bots Build Guide]]; for a full worked example, [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
- Building a game that runs inside Discord? Read [[Discord Activities, User Apps and the Embedded App SDK]] and [[Template - Discord Activity]] instead.

## Who it's for and prerequisites
- **For:** beginners to intermediate builders; community, utility, moderation or mini-game bots.
- **AI tool:** Claude Code, Cursor or Copilot agent mode, with the vault's MCP tools connected ([[AI Tools Setup]]) or the vault folder added to the workspace (see [[Prompt Library - Kickoff Prompts per Project Type]]).
- **Installed:** Node LTS and pnpm (or Python 3.12+ and uv for discord.py), Git, Docker Desktop (for phase 6).
- **Accounts:** a Discord account and a test server you own; a hosting account by phase 6.
- **Cost:** free to build; hosting is about the price of a small VPS per month ([[Deploying Backends Docker PaaS and VPS]]).

## Stack and alternatives

| Part | Assumed | Alternatives |
|---|---|---|
| Library | discord.js 14 + TypeScript (`Starters/discord-bot`) | discord.py (`Starters/discord-py-bot`) |
| Data | SQLite file | PostgreSQL when you run several processes ([[Databases SQL Engines and NoSQL]]) |
| Hosting | Docker on a small VPS | A PaaS worker ([[Deploying Backends Docker PaaS and VPS]]) |
| Tests | Vitest | pytest ([[Testing Discord Bots]]) |

> [!tip] How to run a phase
> 1. **One phase per agent session.** Start a fresh session (or `/clear`) for each phase.
> 2. **Paste the phase prompt first**, with the placeholders filled. Let the agent plan, approve the plan, then let it build.
> 3. **Do not move on until the agent shows the proof** the prompt asks for (test output, command output, screenshot).
> 4. **Do the "You do this" steps yourself.** The agent cannot click through the Developer Portal, hold your token or test in your server for you.
> 5. **Tick every gate item.** If one fails, ask the agent to fix it in the same session.
> 6. **Commit after each phase** (`git commit -m "phase N: ..."`) so a bad session is easy to roll back.

Placeholders in every prompt: `<vault path>`, `<project name>`, `<one-sentence idea>`, `<v1 commands>`.

---

## Phase 1 — Setup and plan
**Goal:** a running bot that answers `/ping` in your test server, plus an approved plan.
**Time:** ~1 h of agent work + ~30 min of yours (most of it in the Developer Portal).

> [!todo] You do this
> - Create the application and bot user in the Discord Developer Portal; copy the token into `.env` yourself (never paste it into the chat).
> - Turn on only the privileged intents the plan says you need.
> - Generate the invite URL with the scopes `bot` and `applications.commands` and invite the bot to **your test server**.
> - Copy `Starters/discord-bot` out of the vault to your code folder before the agent starts.

```text
Project: <project name>, a Discord bot. Idea: <one-sentence idea>. v1 commands: <v1 commands>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Use the all-in-one-vault MCP tools (get_reading_path, get_note, search_notes) if connected; otherwise open the files. Read each note's frontmatter and TL;DR first. Keep project notes in this repo's CLAUDE.md and docs/. Never ask me for the token; it lives in .env.

Read: "AI Reference Guide" (Bot path and Hard rules), "Discord Bots Build Guide", "Discord Bot Features That Make a Great Bot", "Discord Bot UX - Commands, Components V2, Modals and Embeds", "One-Page Spec Template", "MVP Scoping and Estimation".
Start from: this repo, copied from Starters/discord-bot (see "Template - Discord Bot"). Create CLAUDE.md from the Discord bot section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Build:
1. docs/spec.md: one-sentence idea, 3–5 v1 commands with options and replies, "not in v1" list, intents needed and why.
2. docs/plan.md: phases 2–7 of "Track - Ship a Discord Bot with AI", each with "done when".
3. Install dependencies, make `/ping` work, register commands to my test guild only.
Constraints: Guilds intent only unless the spec justifies more. No new dependencies beyond the starter without asking.
Proof before stopping: output of `pnpm typecheck`, `pnpm lint`, `pnpm test`; the command-registration output; the spec and plan files. Then stop and wait.
```

**Check gate**
- [ ] `/ping` replies in the test server
- [ ] `pnpm typecheck`, `pnpm lint` and `pnpm test` pass
- [ ] Token only in `.env`; `.env` is git-ignored; `.env.example` has placeholders
- [ ] Spec lists every intent and the feature that needs it
- [ ] Committed

**If the agent gets stuck:** commands not appearing → [[Discord Bots Build Guide]] (guild vs global registration). Build errors → [[Errors and Fixes - TypeScript, Node and Web Builds]].

---

## Phase 2 — Core commands
**Goal:** every v1 slash command works with clean replies and unit-tested logic.
**Time:** ~2–3 h of agent work + ~30–45 min of yours.

> [!todo] You do this
> - Run every command in the test server, including wrong inputs. Write down anything confusing.

```text
Phase 2 of "Track - Ship a Discord Bot with AI" for <project name>. Read docs/spec.md and docs/plan.md.

Vault: <vault path> is my reference vault (MCP tools if connected; save new lessons to its My Notes folder). Read: "Discord Bot UX - Commands, Components V2, Modals and Embeds", "Coding Conventions - CSharp, TypeScript and Luau" (TypeScript), "Agentic Coding Workflow - Plan, Build, Verify" (Phase 3–5).

Build: every v1 command from the spec, one at a time (plan, build, test, then the next). Put logic in src/lib with unit tests; handlers stay thin.
Constraints: acknowledge every interaction within 3 seconds (deferReply for slow work); errors reply with one ephemeral sentence; allowedMentions parse: [] on the client; descriptions on every command and option; setDefaultMemberPermissions on admin commands.
Proof before stopping: test output with the new tests listed; a list of every command and what you ran to check it; anything you could not check.
```

**Check gate** (from the template's What great looks like, Definition of Done and the Discord polish list)
- [ ] Every command and option has a clear description; autocomplete where values come from data
- [ ] Every interaction answered or deferred within 3 seconds
- [ ] Errors are one human sentence plus the fix, ephemeral
- [ ] User text cannot ping `@everyone` or roles
- [ ] Core logic has unit tests; all tests pass
- [ ] Committed

**If the agent gets stuck:** "Interaction failed" → defer replies ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]). Logic tangled in handlers → prompt D2 in [[Prompt Library - Build, Review and Fix Prompts]].

---

## Phase 3 — Components and data
**Goal:** buttons, selects or modals for the main feature, and state that survives a restart.
**Time:** ~2 h of agent work + ~30 min of yours.

> [!todo] You do this
> - Restart the bot mid-use and check nothing important is lost.
> - Decide what personal data you are willing to store (it goes in the privacy policy in phase 6).

```text
Phase 3 of "Track - Ship a Discord Bot with AI" for <project name>. Read docs/spec.md and docs/plan.md.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Discord Bot UX - Commands, Components V2, Modals and Embeds", "Discord Bot Architecture and Scaling" (storage), "Schema Design Indexes and Migrations". If the bot has an economy, levels or tickets, also "Discord Economy, Shop and Minigames System Build", "Discord Levelling, XP and Leaderboards Build" or "Discord Ticket and Support System Build".

Build: (1) docs/data.md with tables, keys and what is stored per guild and per user; (2) SQLite with migrations; (3) the interactive components for the main feature.
Constraints: components are disabled or removed after use and expired views say so; store only what the spec needs; graceful shutdown closes the database.
Proof before stopping: tests for one read and one write; output showing data present after a restart; a description of each component's states.
```

**Check gate**
- [ ] State that matters is in the database and survives a restart
- [ ] Buttons disabled or removed after use; expired views say so
- [ ] Embeds: one accent colour, short title, no walls of text
- [ ] Graceful shutdown destroys the client and closes the database
- [ ] Committed

**If the agent gets stuck:** schema churn → [[Schema Design Indexes and Migrations]]. Component IDs colliding → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

---

## Phase 4 — Safety and abuse prevention
**Goal:** least-privilege permissions, rate limits and input checks.
**Time:** ~1–1.5 h of agent work + ~20 min of yours.

> [!todo] You do this
> - Reduce the bot's role permissions in your test server to what the agent lists, and re-test admin commands with a non-admin account.

```text
Phase 4 of "Track - Ship a Discord Bot with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Discord Bot Security, Permissions and Abuse Prevention", "Secure Coding Quick Checks by Stack", then run prompt B2 (security review) from "Prompt Library - Build, Review and Fix Prompts" on src/.

Build: fix every blocker the review finds; add per-user cooldowns on commands that write data or call external services; validate and length-limit all user input; runtime permission checks on destructive actions.
Constraints: do not widen intents or permissions to make something work; tell me instead.
Proof before stopping: the review table before and after; the exact permission list the bot needs with the reason for each; test output.
```

**Check gate**
- [ ] Bot asks only for the permissions it uses; list is in the README
- [ ] Destructive commands check member permissions at runtime
- [ ] Spamming a command is rate-limited with a friendly message
- [ ] No token or secret in code, logs or git history
- [ ] Committed

**If the agent gets stuck:** missing-permission errors → [[Discord Bot Security, Permissions and Abuse Prevention]]. Unsure about storing user data → [[GDPR and Data Protection for Small Apps]].

---

## Phase 5 — Tests and polish
**Goal:** CI running, help and onboarding in place, replies that look finished.
**Time:** ~1.5–2 h of agent work + ~30 min of yours.

> [!todo] You do this
> - Ask one other person to use the bot in the test server without help; note where they get stuck.
> - Check replies on Discord mobile as well as desktop.

```text
Phase 5 of "Track - Ship a Discord Bot with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Testing Discord Bots", "Premium UI Polish Pass - Checklist per Platform" (universal 12 and Discord bot list), "Onboarding Patterns That Work", "Definition of Done Checklists per App Type" (section 5, Bot).

Build: (1) prompt D1 (write tests) from "Prompt Library - Build, Review and Fix Prompts" for the riskiest logic; (2) GitHub Actions CI running typecheck, lint, test, build; (3) /help and a short welcome message when the bot joins a server; (4) prompt B5 (polish) on all replies.
Proof before stopping: CI run result; the Definition of Done (Bot, feature level) as a pass/fail table; before/after examples of two replies.
```

**Check gate**
- [ ] CI passes typecheck, lint, tests and build
- [ ] `/help` and join message tell a new admin the first command to run
- [ ] Errors ephemeral; public replies only where the channel benefits
- [ ] Bot feature-level Definition of Done all pass
- [ ] Committed

**If the agent gets stuck:** flaky tests → [[Testing Discord Bots]], [[Test Doubles Mocking and OS Seams]]. Looping fixes → prompt C3 in [[Prompt Library - Build, Review and Fix Prompts]].

---

## Phase 6 — Deploy
**Goal:** the bot runs 24/7 in Docker with logs, uptime checks and backups.
**Time:** ~1–1.5 h of agent work + ~45 min of yours.

> [!todo] You do this
> - Create the VPS or PaaS account and put the token in the host's secret settings yourself.
> - Publish the privacy policy and terms at public URLs (the agent drafts, you check and post).
> - Restore one backup to prove it works.

```text
Phase 6 of "Track - Ship a Discord Bot with AI" for <project name>. Host: <VPS | PaaS name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Deploying Backends Docker PaaS and VPS", "Observability Logs Metrics Traces and Uptime", "Backups and Disaster Recovery", "GDPR and Data Protection for Small Apps", "Legal and Ops for Indie Software".

Build: production Dockerfile and compose (restart policy, volume for the database, non-root user); global commands registration script for release; structured logs; a nightly database backup script; drafts of docs/privacy.md and docs/terms.md (what is stored, how to delete it, contact).
Constraints: secrets only from environment; do not commit any host credentials.
Proof before stopping: `docker compose up` output locally; the deploy steps I must run, numbered; a restore-from-backup command tested locally.
```

**Check gate**
- [ ] Bot online from the host; restarts after a crash
- [ ] Uptime check alerts you when it goes offline
- [ ] Backup restored once successfully
- [ ] Privacy policy and terms online
- [ ] Committed and tagged `v0.9.0`

**If the agent gets stuck:** container exits → [[Errors and Fixes - Git, CI and Windows Packaging]], [[Deploying Backends Docker PaaS and VPS]]. Disconnects or rate limits → [[Running a Large Sharded Discord Bot - Operations Runbook]].

---

## Phase 7 — Launch
**Goal:** the bot is listed or shared, with support and a changelog.
**Time:** ~1 h of agent work + ~1 h of yours.

> [!todo] You do this
> - Set the avatar, banner and description in the Developer Portal; make the bot public if you want others to add it.
> - Create the support server (use prompt B2 in [[Prompt Library - Launch, Grow and Sell Prompts]] for its layout).
> - Post the invite where your audience is, and watch logs for the first hours.

```text
Phase 7 of "Track - Ship a Discord Bot with AI" for <project name>.

Vault: <vault path> is my reference vault (save new lessons to its My Notes folder). Read: "Release Readiness Checklist - Any App" (core and Discord bot add-on), "Discord Bot Monetisation and Growth", "Versioning, Changelogs and Release Notes". Use prompts A1 (listing), B1 (launch plan) and C3 (changelog) from "Prompt Library - Launch, Grow and Sell Prompts".

Build: listing text, a dated launch plan, CHANGELOG.md for v1.0.0, and the Release Readiness checklist as a pass/fail table.
Constraints: no invented user counts or reviews; facts only from docs/spec.md.
Proof before stopping: the filled checklist table with every item pass or explained; the drafts saved in docs/.
```

**Check gate (final launch checklist)**
- [ ] Release Readiness core list and Discord bot add-on pass
- [ ] Bot release-level Definition of Done passes
- [ ] Permissions minimal; privileged intents justified
- [ ] Privacy policy and terms linked from the listing
- [ ] Support server or contact ready
- [ ] `v1.0.0` tagged with changelog

**If the agent gets stuck:** growth ideas → [[Discord Bot Monetisation and Growth]]. Platform changes → [[Postmortems - Discord Bots and Platform Changes]].

---

## Doing it without an AI?
Follow the same seven phases in order. Use each phase prompt as your own task list: read the notes it names, build what it lists, and produce the same proof before ticking the gate. Expect roughly 2–3 weeks part-time instead of 1–2 days.

## Matching kickoff prompt
Phase 1's prompt is the short form. For the full version use **"1. Discord bot (discord.js, TypeScript)"** or **"2. Discord bot (discord.py, Python)"** in [[Prompt Library - Kickoff Prompts per Project Type]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Pasting the token into the chat | Regenerate it in the Developer Portal; keep it in `.env` and host secrets only. |
| Several phases in one long session | One phase per session; context drift causes regressions. |
| Moving on without proof | The gate is the point; ask for the output. |
| Asking for all intents "just in case" | Only what the spec justifies. |
| Building a dashboard in v1 | Later: [[Discord Bot Web Dashboard with OAuth2 Build]]. |

## Unverified / changes fast
- Time estimates assume a capable agent and a small bot; large features (AI chat, music) add phases.
- Discord API rules (intents, verification, Components V2) change; check the linked notes' `verified:` dates.

## Sources
- Vault notes linked above, `Starters/discord-bot` and `Starters/discord-py-bot` (read 2026-12-02).

## Related
- [[Prompts and Tracks MOC]] · [[Prompt Library - Kickoff Prompts per Project Type]] · [[Prompt Library - Build, Review and Fix Prompts]]
- [[Discord Bots Build Guide]] · [[Starters Index]] · [[Reference Repos - Complete Discord Bots]]
