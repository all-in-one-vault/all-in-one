---
created: 2026-12-02
updated: 2026-12-02
tags: [moc, prompts, tracks, build-kit]
source: claude-chat
cssclasses: [sec-buildkit]
type: moc
summary: "Map of the Prompts and Tracks folder: three copy-paste prompt libraries (kickoff per project type; build, review and fix; launch, grow and sell) and six phase-by-phase tracks for building with an AI coding agent (Discord bot, Roblox game, SaaS, mobile app, indie game, Windows desktop tool), each phase with a session prompt, the human-only steps and a check gate."
use-when: ["you want a ready prompt to start or steer an AI coding agent", "you want a phase-by-phase plan to ship a project with an AI agent", "deciding which track or prompt fits a project"]
level: beginner
verified: 2026-12-02
---

# Prompts and Tracks MOC

> [!summary] TL;DR
> - **Prompts** are copy-paste messages for Claude Code, Cursor, Copilot or any AI agent. Each one names the vault notes to read, the template to start from and the checklists to pass, and asks the AI to save new lessons to the vault's My Notes folder.
> - **Tracks** split a project into 7–8 **phases, one agent session each**. Every phase has a goal, a realistic time with an agent, a copy-paste session prompt (notes to read, `Starters/` folder, what to build, proof to show), a "You do this" box of human-only steps, a `- [ ]` check gate and stuck tips. Each track ends with a launch checklist.
> - Start here: connect the vault with [[AI Tools Setup]], pick a track, run phase 1's prompt in a fresh session, tick the gate, commit, then the next phase.
> - Everything here is a layer over the [[AI Build Kit MOC]] and [[AI Reference Guide]]; it adds order and wording, not new facts.

> [!info] A helping hand, not a script
> These prompts and tracks are optional shortcuts for common projects. Edit them freely. Building something that isn't listed? Skip them: use the reading paths in [[AI Reference Guide]] and search the vault. The AI should keep thinking for itself, combine notes from any section, and depart from a prompt when the project needs something different.

## Use this note when
- You know what you want to build and want the shortest path to a shipped version.
- You want a prompt for a specific moment (start, review, debug, launch).
- For which notes to read per build type without a schedule, use [[AI Reference Guide]].

## Start here
1. Connect your AI tool to the vault ([[AI Tools Setup]]) and copy the right folder from [[Starters Index]].
2. Pick a track below and run one phase per agent session. No track for your project? Paste the matching prompt from [[Prompt Library - Kickoff Prompts per Project Type]].
3. Inside a phase, or for extra work: [[Prompt Library - Build, Review and Fix Prompts]] (plan → build → verify).
4. Before and after release: [[Prompt Library - Launch, Grow and Sell Prompts]].

## Prompt libraries

| Note | What it gives you |
|---|---|
| [[Prompt Library - Kickoff Prompts per Project Type]] | First-message prompts for Discord bots (discord.js, discord.py), Roblox, web app/SaaS, landing sites, mobile (Expo/Flutter), desktop (WPF/WinUI/Tauri/Electron), indie games (Godot/Unity), browser extensions, CLIs, VS Code/Obsidian plugins and AI-powered apps, plus how to give Claude Code, Cursor and Copilot access to the vault. |
| [[Prompt Library - Build, Review and Fix Prompts]] | The plan → build → verify loop, session handover, review against the vault, security, accessibility, performance and premium UI passes, debugging, CI fixes, recovering a bad AI session, writing tests, refactoring and upgrades. |
| [[Prompt Library - Launch, Grow and Sell Prompts]] | Store listings, landing page copy, pricing (UK/US/EU tax side by side), launch plans, Discord community servers, TikTok and YouTube plans for Roblox games and apps, support replies and macros, changelogs and a post-launch review. |

## Guided tracks

| Track | Phases | Realistic time with an agent | Assumed stack | Kickoff prompt |
|---|---|---|---|---|
| [[Track - Ship a Discord Bot with AI]] | 7 | ~1–2 days of sessions plus your testing | discord.js + TypeScript (or discord.py), SQLite, Docker | 1 or 2 |
| [[Track - Build Your First Roblox Game with AI]] | 8 | ~1 week including playtests | Rojo + strict Luau + session-locked data | 3 |
| [[Track - Launch a SaaS with AI]] | 7 | ~1–2 weeks including user tests and payment approval | Next.js + PostgreSQL + Better Auth + merchant of record or Stripe | 4 |
| [[Track - Publish a Mobile App with AI]] | 7 | ~1–2 weeks including store review | Expo + EAS (or Flutter) | 6 |
| [[Track - Finish a Small Indie Game with AI]] | 8 | ~2–4 weeks including art, levels and playtests | Godot 4 (or Unity 6), itch.io or Steam | 8 |
| [[Track - Ship a Windows Desktop Tool with AI]] | 7 | ~3–5 days of sessions plus signing approval | .NET 10 + WPF + Velopack (or WinUI 3, Tauri, Electron) | 7 |

Each track also has a "Doing it without an AI?" section that uses the same phases.

No track yet for landing sites, browser extensions, CLIs, editor plugins or AI-powered apps: use their kickoff prompts with the reading paths in [[AI Reference Guide]].

## Build paths
- **First project ever:** [[Track - Ship a Discord Bot with AI]] or [[Track - Build Your First Roblox Game with AI]] (fast feedback, free to host or publish).
- **Want income:** [[Track - Launch a SaaS with AI]] or [[Track - Ship a Windows Desktop Tool with AI]], then [[Prompt Library - Launch, Grow and Sell Prompts]] and [[Selling Apps MOC]].
- **Games:** [[Track - Build Your First Roblox Game with AI]] for reach, [[Track - Finish a Small Indie Game with AI]] for a PC game you own.
- **Phones:** [[Track - Publish a Mobile App with AI]].

## How these notes fit together
- Tracks link prompts by letter and number (for example "prompt B5" means "Polish my UI to premium" in [[Prompt Library - Build, Review and Fix Prompts]]).
- Gates are the same everywhere: [[Definition of Done Checklists per App Type]], [[Premium UI Polish Pass - Checklist per Platform]], [[Release Readiness Checklist - Any App]].
- Templates live in [[AI Build Kit MOC]]; working method in [[Agentic Coding Workflow - Plan, Build, Verify]].

## Pitfalls
- Skipping a phase's check gate or proof: the gate is where problems get caught cheaply.
- Running several phases in one long agent session: context drifts and regressions creep in; one phase per session, commit after each.
- Using a kickoff prompt without filling placeholders: the AI fills them with generic guesses.
- Letting an AI overwrite the original notes: every prompt asks it to add new notes to My Notes instead; repeat that in the project's `CLAUDE.md` if it drifts.

## Related
- [[AI Reference Guide]] · [[AI Build Kit MOC]] · [[App Building Hub]] · [[AI Tools Setup]] · [[Starters Index]]
- [[Working with AI Coding Assistants]] · [[Writing Specs for AI Coding Agents]] · [[Giving AI the Right Context]]
