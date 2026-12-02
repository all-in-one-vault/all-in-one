---
created: 2026-12-02
updated: 2026-12-02
tags: [prompts, kickoff, ai-coding, build-kit]
source: claude-chat
cssclasses: [sec-buildkit]
type: guide
summary: "Copy-paste kickoff prompts that start an AI coding agent on a new project the right way: which vault notes to read by title, which template to start from, which checklists to pass, and where to save new lessons (the vault's My Notes folder). One prompt per project type: Discord bot (discord.js, discord.py), Roblox game, web app/SaaS, landing site, mobile app (Expo, Flutter), desktop tool (WPF, WinUI, Tauri, Electron), indie game (Godot, Unity), browser extension, CLI, VS Code/Obsidian plugin and AI-powered app."
use-when: ["starting a new project with Claude Code, Cursor or Copilot", "you want the AI to read the right vault notes before writing code", "you need a first message that sets stack, template and checklists in one go", "handing a new repo to an AI agent for the first time"]
stack: [claude-code, cursor, copilot]
level: beginner
verified: 2026-12-02
---

# Prompt Library — Kickoff Prompts per Project Type

> [!summary] TL;DR
> - Paste one of these as the **first message** in a new project. Replace every `<placeholder>`. Each prompt names the exact vault notes to read, the template to start from and the checklists the work must pass.
> - Every prompt ends the same way: **plan first, wait for approval, then build in small slices**. This is the loop from [[Agentic Coding Workflow - Plan, Build, Verify]].
> - Every prompt tells the AI to read and cite the vault and save new lessons to its **My Notes** folder; project-specific notes can also live in the project's own `CLAUDE.md` or `docs/` folder.
> - The three gates are always the same: [[Definition of Done Checklists per App Type]] (per task and feature), [[Premium UI Polish Pass - Checklist per Platform]] (per screen) and [[Release Readiness Checklist - Any App]] (before shipping).
> - For the follow-up prompts (review, fix, test, polish) use [[Prompt Library - Build, Review and Fix Prompts]]. For selling and marketing use [[Prompt Library - Launch, Grow and Sell Prompts]].

> [!info] A helping hand, not a script
> These prompts and tracks are optional shortcuts for common projects. Edit them freely. Building something that isn't listed? Skip them: use the reading paths in [[AI Reference Guide]] and search the vault. The AI should keep thinking for itself, combine notes from any section, and depart from a prompt when the project needs something different.

## Use this note when
- You are opening a fresh repo and want the AI to start from the vault's templates and rules, not from its own defaults.
- You want a guided plan instead: the tracks in [[Prompts and Tracks MOC]] split a project into phases, one agent session each, with a session prompt and a check gate per phase. Each track's phase 1 prompt is a short form of the matching kickoff prompt here.
- You only need the stack decision: read [[AI Reference Guide]] (Default choices table).

## How to use these with Claude Code, Cursor and Copilot

The prompts assume the AI can open files in the vault. Give it access once per project:

| Tool | How to give it the vault | Where the standing rules go |
|---|---|---|
| **Claude Code** | Start it with `claude --add-dir "<vault path>"`, or run `/add-dir <vault path>` inside a session. The AI can then read any note by path. | Put the short rules ("vault notes: read freely, add to My Notes", stack, commands) in the project's `CLAUDE.md`. Start from [[CLAUDE.md and AGENTS.md Templates per Project Type]]. |
| **Cursor** | Open a multi-root workspace with the project and the vault, or `@`-mention the notes you want it to read in chat. | A project rule file under `.cursor/rules/` (or an `AGENTS.md` at the repo root). |
| **GitHub Copilot (VS Code)** | Add the vault as a second folder in a multi-root workspace, then attach notes in chat with `#file` or drag them in. Agent mode can open files itself. | `.github/copilot-instructions.md` (or `AGENTS.md`). |
| **Any other agent** | Copy the note text into the chat or into a `docs/reference/` folder of the project. | `AGENTS.md` at the repo root. |

Tips that apply to every tool:
- Paste the prompt as the **first message** of a clean session. Old context makes the AI ignore new rules. See [[Giving AI the Right Context]].
- Fill the placeholders before sending. An empty `<audience>` produces a generic app.
- If the AI starts coding before showing a plan, stop it and paste: "Plan first. Show the plan and wait for my approval."
- Keep the prompt you used in the project's `docs/kickoff.md`, so a new session can be restarted from the same brief.

## Placeholders used in every prompt

| Placeholder | What to write | Example |
|---|---|---|
| `<project name>` | Working name | `QuickPoll` |
| `<vault path>` | Folder of this vault | `C:\Vaults\All in one` or `~/vaults/all-in-one` |
| `<one-sentence idea>` | What it does and for whom | "A bot that runs weekly polls for study servers" |
| `<audience>` | Who uses it, age range, device | "Teen Roblox players on phones" |
| `<must-have features>` | 3–5 features for v1, numbered | "1. /poll 2. results chart 3. reminders" |
| `<not in v1>` | What to leave out | "payments, web dashboard" |
| `<region>` | Where you sell or host (for tax, privacy, age rules) | "UK", "US", "EU", or several |
| `<deadline>` | Ship date or number of days | "14 days" |

## The shared rules block

Every kickoff prompt below already contains this block. It is shown alone here so you can paste it into a `CLAUDE.md` or rules file as well.

```text
Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Before reading a note in full, read its frontmatter (summary, use-when, verified) and its TL;DR box. Read the rest only when it is relevant.
- Anything marked "unverified", and any price, version or policy, may be stale. Check the note's verified: date and re-check the official source before relying on it.
- Code samples in the vault are untested sketches. Compile, run and test anything you copy.
- Keep project notes, decisions and lessons in this project's CLAUDE.md or docs/ folder, not in the vault.
- No secrets in code, logs or notes. Read keys from environment variables or the OS credential store; commit only .env.example with placeholder values.
- Work in this order: read -> plan -> wait for my approval -> build in small slices -> run and test each slice -> review against the checklists.
```

## Kickoff prompts

### 1. Discord bot (discord.js, TypeScript)
When to use: a new Discord bot in Node and TypeScript, slash commands first.

```text
You are helping me build <project name>, a Discord bot. Idea: <one-sentence idea>. Audience: <audience>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates on versions and policies; vault code is untested until you run it.
- Keep project notes in this repo's CLAUDE.md or docs/. No secrets in code; tokens come from environment variables.

Read these vault notes first, in this order:
1. AI Reference Guide (Default choices and Hard rules)
2. Discord Bots Build Guide
3. Discord Bot Features That Make a Great Bot
4. Discord Bot UX - Commands, Components V2, Modals and Embeds
5. Discord Bot Architecture and Scaling
6. Discord Bot Security, Permissions and Abuse Prevention
7. Discord Bot Full Build Walkthrough - Feature-Rich Community Bot
8. Testing Discord Bots
9. Coding Conventions - CSharp, TypeScript and Luau (TypeScript part)

Start from the template in "Template - Discord Bot" (discord.js, strict TypeScript, Vitest, Docker). Create CLAUDE.md from the Discord bot section of "CLAUDE.md and AGENTS.md Templates per Project Type".
When a build or runtime error appears, search "Errors and Fixes - TypeScript, Node and Web Builds" before guessing.

Gates:
- Every task and feature passes "Definition of Done Checklists per App Type" (section 5, Bot).
- Every user-facing reply, embed and component passes the Discord bot part of "Premium UI Polish Pass - Checklist per Platform".
- Before release, pass "Release Readiness Checklist - Any App" (core list plus the Discord bot add-on).

Now: give me a plan with (a) the stack and versions you will use, (b) the file tree, (c) the command list with options and permissions each needs, (d) the intents the bot needs and why, (e) v1 slices in build order, each with a "done when". Wait for my approval before writing code.
```

### 2. Discord bot (discord.py, Python)
When to use: a new Discord bot in Python, often moderation or utility.

```text
You are helping me build <project name>, a Discord bot in Python. Idea: <one-sentence idea>. Audience: <audience>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates; vault code is untested until you run it.
- Keep project notes in this repo's CLAUDE.md or docs/. The bot token comes from an environment variable only.

Read these vault notes first, in this order:
1. AI Reference Guide
2. Discord Bots Build Guide
3. Discord Bot UX - Commands, Components V2, Modals and Embeds
4. Discord Bot Security, Permissions and Abuse Prevention
5. discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot
6. Python for Tools and Automation
7. Testing Discord Bots

Start from "Template - discord.py Bot". Adapt the Discord bot section of "CLAUDE.md and AGENTS.md Templates per Project Type" for Python (commands, ruff, pytest).

Gates:
- "Definition of Done Checklists per App Type" (section 5, Bot) for every task and feature.
- Discord bot part of "Premium UI Polish Pass - Checklist per Platform" for every reply, embed and view.
- "Release Readiness Checklist - Any App" (core plus Discord bot add-on) before going live.

Now: plan the stack and versions, file tree, cogs and app commands, intents and permissions, database choice, and v1 slices with a "done when" for each. Wait for my approval before writing code.
```

### 3. Roblox game
When to use: a new Roblox experience built in code with Rojo, Studio for building and testing.

```text
You are helping me build <project name>, a Roblox game. Idea: <one-sentence idea>. Genre: <genre>. Audience: <audience>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates, especially on Roblox policies and APIs.
- Keep project notes in this repo's CLAUDE.md or docs/.

Read these vault notes first, in this order:
1. AI Reference Guide (Roblox path and Hard rules)
2. Roblox Development MOC
3. Client-Server Architecture and Remote Security
4. Remotes and Networking Patterns
5. Luau Strict Typing and the New Type Solver
6. DataStores, Session Locking and ProfileStore
7. Game Loop Build Walkthrough - Strict Server-Authoritative Simulator
8. Core Loops, Progression and Rewards
9. Monetisation Policy, Safety and Age Rules
10. Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo
11. Testing Roblox Games

Start from "Template - Roblox Rojo Project" (Rojo, Wally, selene, StyLua, strict Luau, ProfileStore). Create CLAUDE.md from the Roblox Rojo section of "CLAUDE.md and AGENTS.md Templates per Project Type". Search "Errors and Fixes - Roblox and Luau" on any error.

Hard rules: the server owns all state; validate and rate-limit every remote; session-lock player data; no paid random items that break the current rules; every script --!strict.

Gates:
- "Definition of Done Checklists per App Type" (section 6, Roblox game) for every task and feature.
- Roblox part of "Premium UI Polish Pass - Checklist per Platform" for every screen, tested at phone size.
- "Release Readiness Checklist - Any App" (core plus Roblox add-on) before opening to the public.

Now: plan the core loop in one paragraph, the services and controllers, the remotes (name, direction, payload type, validation, rate limit), the data schema with a version number, and v1 slices with "done when". Wait for my approval before writing code.
```

### 4. Web app / SaaS
When to use: a logged-in web product with accounts, data and maybe payments.

```text
You are helping me build <project name>, a web app. Idea: <one-sentence idea>. Audience: <audience>. I sell in <region>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates on versions, prices and policies.
- Keep project notes in this repo's CLAUDE.md or docs/. No secrets in code; use environment variables.

Read these vault notes first:
1. AI Reference Guide
2. Choosing a Web Stack in 2026
3. TypeScript and React Patterns for Websites
4. Data Fetching and State on the Web
5. Forms and Validation with React Hook Form and Zod
6. Web Auth - Sessions, Better Auth, Clerk and Passkeys
7. Choosing a Backend as a Solo Dev
8. Web Security - OWASP Top 10 2025, CSP and Headers
9. API Security Hardening Checklist
10. End-to-End Web Testing with Playwright
11. Sleek SaaS and Web App UI References
12. If it takes payments: Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning, and Payment Providers Compared - Fees Table
13. GDPR and Data Protection for Small Apps

Start from "Template - Next.js SaaS App" (or "Template - SvelteKit 3 App" if I say SvelteKit). Create CLAUDE.md from the Next.js section of "CLAUDE.md and AGENTS.md Templates per Project Type". Use "Design Tokens Starter Kit - CSS, Tailwind and XAML" for colours and spacing. Search "Errors and Fixes - TypeScript, Node and Web Builds" on any error.

Gates:
- "Definition of Done Checklists per App Type" (section 2, Web app).
- Web app part of "Premium UI Polish Pass - Checklist per Platform" for every screen, including empty, loading and error states.
- "Release Readiness Checklist - Any App" (core plus Website / web app add-on).

Now: plan the data model, auth approach, pages and routes, API endpoints with who may call each, the payment flow if any, and v1 slices with "done when". Wait for my approval before writing code.
```

### 5. Landing site
When to use: a marketing site, portfolio or product page, mostly static.

```text
You are helping me build a landing site for <project name>. What it sells or shows: <one-sentence idea>. Audience: <audience>.
Sections I want: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates.
- Keep project notes in this repo's CLAUDE.md or docs/.

Read these vault notes first:
1. AI Reference Guide (Website path)
2. Build a Website Start to Finish
3. Landing Pages That Sell an App
4. Sleek Landing Page and Marketing Site References
5. Modern HTML and CSS Features
6. Animation and Cool Effects on the Web
7. SEO and Metadata
8. Web Performance and Core Web Vitals
9. Web Accessibility WCAG 2.2 AA
10. Web Analytics, Privacy and Cookie Consent
11. Hosting and Deploying Websites

Start from "Template - Astro Marketing Site". Create CLAUDE.md from the Astro section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Gates:
- "Definition of Done Checklists per App Type" (Web app section, release level, adapted for a static site).
- Web part of "Premium UI Polish Pass - Checklist per Platform" at 375 px, 768 px and 1440 px wide.
- "Release Readiness Checklist - Any App" (core plus Website add-on): privacy policy, cookie consent if needed, contact address, 404 page.

Now: propose the page outline (hero, proof, features, pricing, FAQ, footer), the headline and call to action in three variants, the design tokens, and the build slices. Wait for my approval before writing code.
```

### 6. Mobile app (Expo or Flutter)
When to use: a new iOS and Android app.

```text
You are helping me build <project name>, a mobile app with <Expo | Flutter>. Idea: <one-sentence idea>. Audience: <audience>. I sell in <region>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates, especially on store rules and fees.
- Keep project notes in this repo's CLAUDE.md or docs/. No API keys inside the app bundle.

Read these vault notes first:
1. AI Reference Guide (Mobile path)
2. Choosing an App Stack
3. Mobile App Build Walkthrough with Expo (or Mobile App Build Walkthrough with Flutter)
4. Mobile Layout and Navigation
5. Sleek Mobile App UI References
6. Push Notifications and Deep Links (if v1 needs them)
7. In-app Purchases and Subscriptions (if v1 sells anything)
8. Offline-first and Sync (if data must work offline)
9. Mobile Testing in Depth
10. Mobile Accessibility and Localisation for Expo and Flutter
11. Shipping to the App Stores
12. Store Fees and Alternative Distribution 2026

Start from "Template - Expo Mobile App" (or "Template - Flutter App"). Create CLAUDE.md from the Expo section of "CLAUDE.md and AGENTS.md Templates per Project Type" (adapt for Flutter if needed).

Gates:
- "Definition of Done Checklists per App Type" (section 8, Mobile app).
- Mobile part of "Premium UI Polish Pass - Checklist per Platform" on a small phone and a large phone, light and dark.
- "Release Readiness Checklist - Any App" (core plus Mobile add-on), including privacy labels and account deletion if there are accounts.

Now: plan the screens and navigation, the data storage, the permissions the app asks for and when, the store-review risks, and v1 slices with "done when". Wait for my approval before writing code.
```

### 7. Desktop tool (WPF, WinUI 3, Tauri or Electron)
When to use: a Windows utility, tray tool or productivity app.

```text
You are helping me build <project name>, a desktop tool. Framework: <WPF | WinUI 3 | Tauri 2 | Electron> (if I leave it blank, use the vault default). Idea: <one-sentence idea>. Audience: <audience>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates, especially .NET versions and signing rules.
- Keep project notes in this repo's CLAUDE.md or docs/. Ship no API keys in the binary.

Read these vault notes first:
1. AI Reference Guide (Windows desktop path and Hard rules)
2. Windows Desktop Stack Picks (or Cross-Platform Desktop Frameworks Compared for Tauri/Electron)
3. Modern Windows Look and Fluent Design
4. MVVM and Dependency Injection (WPF/WinUI)
5. Tray Startup Single Instance and Hotkeys (if it lives in the tray)
6. Notifications Settings Logging and System Integration
7. Local Data Storage and Encryption
8. Sleek Desktop App UI References
9. Packaging and Installers
10. Auto-Update Options
11. Code Signing and SmartScreen
12. Antivirus False Positives
13. Desktop App Release Checklist

Start from the matching template: "Template - WPF Tray Utility", "Template - WinUI 3 App", "Template - Tauri 2 Desktop App" or "Template - Electron App". Create CLAUDE.md from the matching section of "CLAUDE.md and AGENTS.md Templates per Project Type". Use "Cookbook - WPF and WinUI UI Recipes" for UI tasks. On errors, search "Errors and Fixes - WPF and WinUI" and "Errors and Fixes - .NET Build and Runtime".

Gates:
- "Definition of Done Checklists per App Type" (section 1, Desktop utility).
- Windows desktop part of "Premium UI Polish Pass - Checklist per Platform" at 100%, 150% and 200% scaling, light and dark.
- "Release Readiness Checklist - Any App" (core plus Windows desktop add-on): signed, installer tested on a clean machine, update channel works.

Now: plan the windows and views, the view models and services, settings storage, the installer and update method, and v1 slices with "done when". Wait for my approval before writing code.
```

### 8. Indie game (Godot or Unity)
When to use: a small PC game you plan to finish and publish.

```text
You are helping me build <project name>, a small game in <Godot 4 | Unity 6>. Pitch: <one-sentence idea>. Genre: <genre>. Target length: <minutes of play>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates.
- Keep project notes in this repo's CLAUDE.md or docs/.

Read these vault notes first:
1. AI Reference Guide (Indie game path)
2. Game Engine Picker
3. Godot 4 Crash Course (or Unity 6 Crash Course)
4. Scope Control and Game Jams
5. Build a Small Game Start to Finish in Godot (use as the shape of the plan even in Unity)
6. Game Programming Patterns
7. Game Architecture - Loop, Systems and ECS
8. Game Feel and Juice
9. Save Systems and Settings Menus
10. Game UI Types and HUD Design
11. Testing in Game Engines
12. Publishing Indie Games

Start from "Template - Godot 4 Project" (or "Template - Unity 6 Project"). Create CLAUDE.md from the Godot section of "CLAUDE.md and AGENTS.md Templates per Project Type" (adapt for Unity).

Gates:
- "Definition of Done Checklists per App Type" (section 7, Indie game).
- Indie game part of "Premium UI Polish Pass - Checklist per Platform" for menus and HUD.
- "Release Readiness Checklist - Any App" (core plus PC indie game add-on).

Now: write the one-paragraph core loop, a scope list cut to fit the deadline (must, should, cut), the scene or prefab structure, and weekly milestones ending in a playable build every week. Wait for my approval before writing code.
```

### 9. Browser extension
When to use: a Chrome, Edge or Firefox extension.

```text
You are helping me build <project name>, a browser extension (Manifest V3). Idea: <one-sentence idea>. Audience: <audience>. Browsers: <Chrome, Edge, Firefox>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates on store policies.
- Keep project notes in this repo's CLAUDE.md or docs/.

Read these vault notes first:
1. AI Reference Guide (Browser extension path)
2. Browser Extensions Build Guide
3. Browser Extension Autofill and Pitfalls
4. TypeScript Essentials for Apps
5. Web Security - OWASP Top 10 2025, CSP and Headers
6. Browser Extension UI References
7. Browser Extension End-to-End Testing
8. Reference Repos - Browser Extensions (check licences before copying)

Start from "Template - Chrome MV3 Extension". Create CLAUDE.md from the Chrome extension section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Rules: ask for the fewest permissions possible and justify each one; no remote code; no data leaves the browser unless the feature needs it and the privacy policy says so.

Gates:
- "Definition of Done Checklists per App Type" (section 4, Browser extension).
- Browser extension part of "Premium UI Polish Pass - Checklist per Platform" for popup, options page and any injected UI.
- "Release Readiness Checklist - Any App" (core plus Browser extension add-on).

Now: plan the manifest (permissions and host permissions with reasons), the parts (service worker, content scripts, popup, options), the message flow between them, storage, and v1 slices with "done when". Wait for my approval before writing code.
```

### 10. CLI tool
When to use: a command-line tool or script you want to share or publish.

```text
You are helping me build <project name>, a command-line tool in <.NET | Python | Rust | Go | Node>. What it does: <one-sentence idea>. Users: <audience>.
v1 commands: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates.
- Keep project notes in this repo's CLAUDE.md or docs/.

Read these vault notes first:
1. AI Reference Guide (CLI path)
2. Language Picker for App Makers
3. CLI Tools Build Guide
4. Terminal and TUI Interface Design
5. Package Managers and Build Tools
6. Test Runners per Language Compared
7. Reference Repos - CLI and TUI Apps (check licences before copying)
8. Falsehoods and Pitfalls - Time, Text, Numbers and Files

Start from "Template - .NET CLI Tool", "Template - Python CLI Package" or "Template - Rust CLI Tool" to match the language. Create CLAUDE.md from the CLI section of "CLAUDE.md and AGENTS.md Templates per Project Type".

Gates:
- "Definition of Done Checklists per App Type" (section 9, CLI tool): --help on every command, exit codes, works with pipes, no colour when output is not a terminal.
- CLI part of "Premium UI Polish Pass - Checklist per Platform".
- "Release Readiness Checklist - Any App" (core plus CLI add-on).

Now: plan the command tree with flags and examples, exit codes, config file location, output formats (human and --json), packaging and install method, and v1 slices with "done when". Wait for my approval before writing code.
```

### 11. VS Code or Obsidian plugin
When to use: an extension for an editor or note app.

```text
You are helping me build <project name>, a <VS Code extension | Obsidian plugin>. What it does: <one-sentence idea>. Users: <audience>.
v1 features: <must-have features>. Not in v1: <not in v1>. Deadline: <deadline>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask. Do not install the plugin into the reference vault for testing; use a separate test vault or workspace.
- Read frontmatter and TL;DR first; check verified: dates on marketplace rules.
- Keep project notes in this repo's CLAUDE.md or docs/.

Read these vault notes first:
1. AI Reference Guide (Plugin path)
2. VS Code and Obsidian Plugins Build Guide
3. Plugin and Extension Architectures
4. TypeScript Essentials for Apps
5. Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma (only if it will be paid)

Start from "Template - VS Code Extension" or "Template - Obsidian Plugin". Write CLAUDE.md from the generic template in "CLAUDE.md and AGENTS.md Templates per Project Type".

Gates:
- "Definition of Done Checklists per App Type" (section 10, Editor plugin).
- "Premium UI Polish Pass - Checklist per Platform": follow the host app's own look, theme variables, light and dark.
- "Release Readiness Checklist - Any App" (core list): changelog, README with screenshots, licence, marketplace listing.

Now: plan the commands, settings, views and events the plugin uses, how it cleans up on unload, and v1 slices with "done when". Wait for my approval before writing code.
```

### 12. AI-powered app or feature
When to use: anything where an LLM call is part of the product.

```text
You are helping me build <project name>, an app with an AI feature. Idea: <one-sentence idea>. Audience: <audience>. App type: <web | desktop | mobile | bot>. I sell in <region>.
The AI feature: <what the model does, inputs and outputs>. v1 features: <must-have features>. Not in v1: <not in v1>.

Vault rules:
- The reference vault is at <vault path>. Read and cite its notes. Save anything new worth keeping as a note in its My Notes folder; don't change the original notes unless I ask.
- Read frontmatter and TL;DR first; check verified: dates on model names and prices.
- Keep project notes in this repo's CLAUDE.md or docs/. API keys stay on a server I control, never in a client app.

Read these vault notes first:
1. AI Reference Guide (AI-powered path and Hard rules)
2. AI Feature Ideas Users Love and Hate
3. Choosing Models and Providers
4. Claude API from TypeScript (or Claude API from .NET / Claude API from Python)
5. Prompt Engineering for App Features
6. Structured Outputs and Tool Use
7. Prompt Caching, Batches and Token Counting
8. UX Patterns for AI Features
9. Keys, Cost Control and Abuse Prevention for Paid Apps
10. Privacy, Safety and Prompt Injection Defences
11. Evaluating AI Features - Evals and Golden Sets
12. Observability and Usage-Cost Reporting for AI Calls

Also use the kickoff reading list for the app type (web, desktop, mobile or bot) and its template from the AI Build Kit.

Gates:
- "Definition of Done Checklists per App Type" for the app type, plus its AI-feature add-on.
- "Premium UI Polish Pass - Checklist per Platform" for the app type, including streaming, loading, refusal and error states.
- "Release Readiness Checklist - Any App" (core plus platform add-on).
- A golden set of at least 20 inputs with expected outputs, run before every prompt or model change.

Now: plan the model call (model, system prompt outline, output schema), the cost per user per month at expected use, rate limits and abuse controls, what happens when the API is down, and v1 slices with "done when". Wait for my approval before writing code.
```

## Pitfalls

| Mistake | Fix |
|---|---|
| Sending the prompt with placeholders still in it | Fill every `<...>` first. If unsure, write "you decide and tell me why". |
| Pasting the prompt into a long-running session | Start a clean session; old context outweighs new rules. |
| AI overwrites the original vault notes with its own lessons | Ask it to add new notes to My Notes instead; repeat that in the project's `CLAUDE.md`. Ask it to move the text to `docs/`. |
| AI skips the plan and starts coding | Stop it, paste "Plan first, then wait." Approve the plan in writing. |
| Too many features in v1 | Keep 3–5 must-haves. Use [[MVP Scoping and Estimation]] to cut. |
| Reading every note in full | The prompts say frontmatter and TL;DR first; long notes are read only for the part needed. |
| Trusting a version or price from the vault without checking | Check the `verified:` date and the official source, as the rules block says. |

## Checklist
- [ ] Placeholders filled
- [ ] Vault folder made available to the tool (add-dir, workspace or attached files)
- [ ] `CLAUDE.md` / rules file created from the template, with "vault: read freely, save new lessons to My Notes"
- [ ] Plan received and approved before any code
- [ ] Gates named in the prompt copied into the project's `docs/` as checklists

## Unverified / changes fast
- Tool features change often: Claude Code's `--add-dir` and `/add-dir`, Cursor's rules folder and Copilot's instruction file names were correct to the best of knowledge on 2026-12-02 but were not re-checked against each tool's docs that day. Check the current docs if one does not work.
- Template versions (discord.js, Expo SDK, Godot, .NET) live in each template note; check their `verified:` dates.

## Sources
- The vault's own notes listed in each prompt (read 2026-12-02).
- Claude Code docs, docs.claude.com (memory files and additional directories), Cursor docs (rules) and GitHub Copilot docs (custom instructions): general knowledge, not re-checked on 2026-12-02.

## Related
- [[Prompts and Tracks MOC]]
- [[Prompt Library - Build, Review and Fix Prompts]] · [[Prompt Library - Launch, Grow and Sell Prompts]]
- [[AI Reference Guide]] · [[AI Build Kit MOC]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Writing Specs for AI Coding Agents]] · [[AI Task Brief and Acceptance Criteria Templates]] · [[Working with AI Coding Assistants]]
