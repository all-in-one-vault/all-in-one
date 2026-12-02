---
created: 2026-11-28
updated: 2026-12-02
tags: [build-kit, moc]
source: claude-chat
cssclasses: [sec-buildkit]
type: moc
summary: "The hands-on layer for building software with AI: 27 complete project templates (incl. SvelteKit 3, FastAPI, discord.py, Python CLI, Obsidian plugin, Stream Deck plugin and Avalonia, build-checked 2026-12-01), 461+ copy-paste recipes, ~675 error-to-fix entries, CLAUDE.md templates, conventions, a premium UI polish pass and ship checklists; every note has a What-great-looks-like checklist and a Common-AI-mistakes table."
use-when: ["starting a new project from a template", "writing code and needing a quick recipe", "a build or runtime error needs fixing", "setting up an AI coding agent on a repo", "making a working UI look premium", "checking a project is ready to ship"]
level: beginner
verified: 2026-11-28
---

# AI Build Kit

> [!summary] TL;DR
> - **Start every new project from a Template.** Each one lists the full file tree and every file's contents, with the commands to create, run, test and ship.
> - **While coding, use the Cookbooks** (461 short recipes) and follow the **Coding Conventions**.
> - **When something breaks, search the Errors and Fixes catalogues** (~675 entries) before guessing.
> - **Working with an AI agent:** drop in the matching CLAUDE.md template, brief tasks with the brief templates, review output with the review checklist, and finish with the Definition of Done.
> - **Build-checked on 2026-11-28 with .NET SDK 10.0.404:** the .NET Solution Conventions, WPF Tray Utility, WinUI 3, .NET CLI Tool and ASP.NET Core API templates build with 0 warnings, and their tests pass (the API's 6 tests need Docker and weren't run). All 173 C#, Win32 and WPF/WinUI cookbook recipes compile. Each note has a "Build check" section listing what was fixed.
> - **Web/JS also build-checked (2026-11-28, Node 26, pnpm 12):** Next.js SaaS, Astro, Vite React SPA, Electron, Tauri (front end and config only, no Rust), Chrome MV3, VS Code extension, Discord bot and TS Monorepo all type-check, lint and build, with tests passing. The TS/Node and React cookbooks type-check (130 recipes, most also run). Not checked yet: the game and mobile templates (Roblox, Godot, Unity, Expo, Flutter) and the Luau and Python cookbooks.
> - **Added later on 2026-11-28 (not build-checked):** 35 more recipes (5 per cookbook), ~130 more error entries, a worked example, FAQ and real-world references in every note, and 115 more glossary terms. The build-check lines above cover only the earlier content.
> - **Real examples and primary sources** live in the [[Reference Library MOC]]: open-source repos, official docs, standards, platform policies, postmortems and UI specs. Each Build Kit note has a "Real-world references" section pointing there.
> - **Added 2026-12-01:** [[Template - SvelteKit 3 App]] (svelte-check, Vitest, build and a running server checked), [[Template - Python FastAPI Service]] (ruff, mypy strict, 4 pytest tests, Uvicorn run) and [[Template - discord.py Bot]] (ruff, mypy strict, 6 pytest tests; not connected to Discord), plus [[Premium UI Polish Pass - Checklist per Platform]]. Every note now has a **"What great looks like"** checklist and a **"Common AI mistakes"** table; 18 shorter notes were expanded with new sections, second worked examples and more code (new code is labelled "Not run" unless the note says what ran).
> - **Added later on 2026-12-01 (all build-checked):** [[Template - Python CLI Package]] (Typer 0.29 + uv_build; ruff, mypy strict, 10 tests, wheel built and run with `uvx`), [[Template - Obsidian Plugin]] (obsidian 1.14.4 typings, declarative settings API; tsc, ESLint with the Obsidian rules, 6 Vitest tests, esbuild), [[Template - Stream Deck Plugin]] (SDK 3.0.7; tsc, 4 Vitest tests, Rollup, `streamdeck validate` and `pack`) and [[Template - Avalonia App]] (Avalonia 12.2.1 on .NET 10; 0-warning Release build, 6 tests incl. a headless UI test, single-file publish). None was run inside its host app (Obsidian, Stream Deck, a desktop session).
> - **Added again on 2026-12-01:** [[Template - Discord Activity]] (Embedded App SDK 2.5.0 + Vite 8 + Hono WebSocket rooms; tsc, 12 Vitest tests, `vite build`, server and a real WebSocket smoke test — not run inside Discord), [[Template - Cloudflare Workers API with Hono]] (Hono + D1 + Rate Limiting binding; 6 tests inside workerd via the new `@cloudflare/vitest-plugin`, `wrangler dev` and dry-run deploy — not deployed), [[Template - Blazor Web App]] (.NET 10 SSR + Interactive Server, EF Core SQLite, QuickGrid; 0-warning build, 6 xUnit/bUnit tests, app run and published) and [[Template - Rust CLI Tool]] (clap 4.6, edition 2024; versions from crates.io, **not compiled** — no Rust toolchain).
> - **Common fixes found:** pnpm 12 needs `allowBuilds` in `pnpm-workspace.yaml`; Biome 2.6 wants `"preset": "recommended"`; .NET test projects need `GenerateDocumentationFile=true`; npm 11 blocks install scripts until `npm install-scripts approve <pkg>` (writes `allowScripts`); TypeScript 6 rejects `baseUrl` (TS5101) and `typescript-eslint` 8.74 needs TypeScript `<6.1`; `Avalonia.Headless.XUnit` 12.2.1 needs `xunit.v3` 3.2.x (4.0.3 breaks discovery).

## Use this note when
- You're about to build something and want the fastest correct starting point.
- For *what* to build or *which* stack, start at [[AI Reference Guide]]. This section is the *how*.

## Start here
1. [[CLAUDE.md and AGENTS.md Templates per Project Type]]: give the agent its rules.
2. The matching **Template** below: create the project.
3. [[Coding Conventions - CSharp, TypeScript and Luau]] and the matching **Cookbook**: write the code.
4. [[Agentic Coding Workflow - Plan, Build, Verify]] → [[Reviewing AI-Generated Code Checklist]]: build safely.
5. [[Premium UI Polish Pass - Checklist per Platform]]: make it feel finished.
6. [[Definition of Done Checklists per App Type]] → [[Release Readiness Checklist - Any App]]: ship.

## Project templates
Runnable folders for every template below (files extracted, README, build-checked 2026-12-02): [[Starters Index]].

| I'm building… | Template | Deep notes |
|---|---|---|
| Any .NET solution (do this first) | [[Template - .NET Solution Conventions]] | [[Package Managers and Build Tools]] |
| Windows tray utility (clipboard history, screenshot tool, focus timer, audio switcher) | [[Template - WPF Tray Utility]] | [[Tray Startup Single Instance and Hotkeys]] · [[Desktop Starter Template]] |
| Flagship Windows 11 app | [[Template - WinUI 3 App]] | [[Modern Windows Look and Fluent Design]] |
| Command-line tool | [[Template - .NET CLI Tool]] · [[Template - Python CLI Package]] · [[Template - Rust CLI Tool]] (not compiled) | [[CLI Tools Build Guide]] · [[Python for Tools and Automation]] |
| Cross-platform C# desktop app (Windows, macOS, Linux) | [[Template - Avalonia App]] | [[Cross-Platform Desktop Frameworks Compared]] · [[MVVM and Dependency Injection]] |
| Backend API / licence server | [[Template - ASP.NET Core API]] · [[Template - Cloudflare Workers API with Hono]] (serverless) | [[ASP.NET Core Minimal API Zero to Deployed]] · [[Licence Server and Activation Backend]] |
| Release pipeline (sign, update, winget) | [[Template - GitHub Actions Release Pipeline for a Windows App]] | [[Code Signing and SmartScreen]] · [[Auto-Update Options]] |
| SaaS / web app | [[Template - Next.js SaaS App]] | [[Choosing a Web Stack in 2026]] |
| Internal tool / admin panel in C# | [[Template - Blazor Web App]] | [[Admin Back-Office]] · [[ASP.NET Core Minimal API Zero to Deployed]] |
| Full-stack web app, lighter than Next.js | [[Template - SvelteKit 3 App]] | [[Choosing a Web Stack in 2026]] · [[Web Apps and PWAs Build Guide]] |
| Python API / bot backend / AI proxy | [[Template - Python FastAPI Service]] | [[Python FastAPI Backend Zero to Deployed]] |
| Website for an app (landing, blog, docs) | [[Template - Astro Marketing Site]] | [[Build a Website Start to Finish]] · [[Landing Pages That Sell an App]] |
| Client-only web tool / front end | [[Template - Vite React SPA]] | [[Data Fetching and State on the Web]] |
| Cross-platform desktop app | [[Template - Tauri 2 Desktop App]] · [[Template - Electron App]] | [[Cross-Platform Desktop Frameworks Compared]] |
| Browser extension | [[Template - Chrome MV3 Extension]] | [[Browser Extensions Build Guide]] |
| Discord bot (TypeScript) | [[Template - Discord Bot]] | [[Discord Bots Build Guide]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] |
| Discord bot (Python) | [[Template - discord.py Bot]] | [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Security, Permissions and Abuse Prevention]] |
| Discord Activity (game or app inside Discord) | [[Template - Discord Activity]] | [[Discord Activities, User Apps and the Embedded App SDK]] |
| VS Code extension | [[Template - VS Code Extension]] | [[VS Code and Obsidian Plugins Build Guide]] |
| Obsidian plugin | [[Template - Obsidian Plugin]] | [[VS Code and Obsidian Plugins Build Guide]] |
| Stream Deck plugin | [[Template - Stream Deck Plugin]] | [[Stream Deck and OBS Plugins Build Guide]] |
| Several TS packages in one repo | [[Template - TypeScript Monorepo]] | [[Modularity and Dependency Management]] |
| Roblox game | [[Template - Roblox Rojo Project]] | [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] · [[Remotes and Networking Patterns]] |
| Indie game (Godot) | [[Template - Godot 4 Project]] | [[Build a Small Game Start to Finish in Godot]] |
| Indie game (Unity) | [[Template - Unity 6 Project]] | [[Orb Rush in Unity 6 and Unreal 5]] |
| Mobile / companion app | [[Template - Expo Mobile App]] · [[Template - Flutter App]] | [[Mobile App Build Walkthrough with Expo]] · [[Mobile App Build Walkthrough with Flutter]] |

## Cookbooks (copy-paste recipes)
| Cookbook | Recipes | Covers |
|---|---|---|
| [[Cookbook - CSharp Everyday Tasks]] | 87 | Files and atomic saves, JSON source-gen, resilient HttpClient, cancellation, Channels, timers, hashing, processes, testable seams; plus AES-GCM, rate limiting, options validation, locked-file retry, log tailing |
| [[Cookbook - Win32 and P-Invoke for Desktop Apps]] | 52 | Windows/processes, foreground watch, hotkeys, monitors and display modes, gamma, DPI, power, clipboard, DWM, elevation, pipes; plus display-change events, HDR state, restart registration, taskbar flash, EcoQoS |
| [[Cookbook - WPF and WinUI UI Recipes]] | 49 | MVVM, converters, behaviours, theming and Mica, dialogs, validation, lists, drag and drop, tray flyouts, title bars, accessibility; plus slider commit, debounced search, window placement, InfoBar, global error handler |
| [[Cookbook - TypeScript and Node Everyday Tasks]] | 80 | Strict tsconfig, Zod config, fetch with retry, Result errors, concurrency, fs, streams, CLI, crypto, logging, Vitest; plus Ed25519 licence keys, idempotent webhooks, node:sqlite, per-key rate limits, `await using` |
| [[Cookbook - React and Frontend Recipes]] | 60 | TanStack Query, forms + Zod, modals and toasts, theming, shortcuts, infinite lists, error boundaries, uploads, Motion; plus URL-synced filters, combobox, View Transitions, Web Vitals, checkout button |
| [[Cookbook - Luau and Roblox Recipes]] | 71 | Strict typed modules, signals, maids, validated remotes, session-locked data, MemoryStore, UI, ProcessReceipt, teleports; plus promo codes, daily streaks, rebirths, admin chat commands, soft shutdown |
| [[Cookbook - Python Automation Recipes]] | 62 | uv, CLIs, subprocess, HTTP, files and formats, Excel, images, watching, scheduling, Windows APIs, packaging; plus SQLite, keyring, Discord webhooks, paginated APIs, pytest |

## Errors and fixes (search these first)
| Catalogue | Entries |
|---|---|
| [[Errors and Fixes - .NET Build and Runtime]] | ~160: CS, NETSDK, MSB, NU, IL, SYSLIB, runtime, DI, EF Core, native loading |
| [[Errors and Fixes - WPF and WinUI]] | ~100: XAML parse, bindings, Dispatcher, Windows App SDK, HRESULTs, MVVM toolkit, DPI, tray |
| [[Errors and Fixes - TypeScript, Node and Web Builds]] | ~140: TS codes and TS 6/7 deprecations, ESM/CJS, Node, npm/pnpm, Vite, Next.js, React, CORS/CSP |
| [[Errors and Fixes - Roblox and Luau]] | ~160: runtime, types, remotes, streaming, DataStore codes, MemoryStore, HTTP, purchases, Parallel Luau, tooling |
| [[Errors and Fixes - Git, CI and Windows Packaging]] | ~115: git, GitHub Actions, signtool, SmartScreen/Defender, MSIX, installers, winget |

## Building with an AI agent
- [[CLAUDE.md and AGENTS.md Templates per Project Type]]: 12 stacks plus a generic file.
- [[AI Task Brief and Acceptance Criteria Templates]]: feature, bug, refactor, spike, UI, upgrade, polish, performance and security briefs; Given/When/Then; a discord.py command brief example.
- [[Agentic Coding Workflow - Plan, Build, Verify]]: explore → plan → small diffs → tests → run → review; hooks for TS, Luau and Python; a recovery playbook; loop variants per project type.
- [[Giving AI the Right Context]]: repo maps, decision logs, handoff files, context packs per project type, UI context, untrusted-text rules, what to keep out.
- [[Reviewing AI-Generated Code Checklist]]: hallucinated APIs and packages, outdated patterns (incl. SvelteKit 3, discord.py, Pydantic v2), silent catches, security, cheap-looking UI code, tests that test nothing.
- [[Definition of Done Checklists per App Type]]: task, feature and release level for 10 app types (now incl. CLI and editor plugins), an AI-feature add-on and a UI polish lens.

## Conventions and reference
- [[Coding Conventions - CSharp, TypeScript and Luau]]: house style plus ready `.editorconfig`, `biome.json`, `stylua.toml`, Python (ruff + mypy strict) settings, Svelte and GDScript notes, a decision guide and the CI commands per language.
- [[Git Conventions and Templates]]: branches, Conventional Commits, PR and issue templates, `.gitattributes`, `.gitignore` set (now with Python, Flutter, Expo), PR-title CI check, hooks, rulesets, release-please and rules for AI agent branches.
- [[Software Development Glossary]]: 636 terms with links to the notes that cover them.
- [[Data Formats and Serialisation Cheat Sheet]]: which format for settings, saves, APIs and exports; JSON/YAML/CSV traps; schema versioning and migrations in C#, TS, Luau, Python (run 2026-12-01) and GDScript; SQLite `user_version`.
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]: time zones and DST, Unicode and graphemes, culture-safe parsing, money and floats, Windows paths and file locking; Python equivalents (run 2026-12-01, found the Windows `tzdata` trap) and Discord timestamp rules.
- [[Numbers Every Developer Should Know]]: latency, frame budgets, memory and size budgets, network, Roblox and Discord limits, mobile and LLM numbers, Core Web Vitals, crypto settings, a capacity estimate template.

## Quality gates and building blocks
- [[Secure Coding Quick Checks by Stack]]: short checklists and safe code patterns for .NET desktop, ASP.NET Core, Node/Next.js, browser extensions, Roblox and mobile.
- [[Dependency and Supply-Chain Hygiene]]: choosing, pinning, auditing and updating NuGet/npm/uv/pub packages, containers, game assets and GitHub Actions; licence hygiene; dependency review on PRs; typosquatting and AI-hallucinated packages.
- [[Performance Budgets and Measurement Recipes]]: numeric budgets per app type (startup, idle RAM/CPU, frame time, web vitals, API p95, Roblox heartbeat, mobile, event-loop lag for bots, Electron/Tauri/extensions) with the tool and command to measure each.
- [[Release Readiness Checklist - Any App]]: go/no-go list for any release, rollback plan, platform add-ons (Windows, web, extension, mobile, Roblox, CLI, PC games, Discord bots, APIs, editor plugins), post-release watch thresholds, smoke-test scripts, a hotfix procedure and a release-day runbook.
- [[Premium UI Polish Pass - Checklist per Platform]]: the universal 12 polish checks plus per-platform lists (web, Windows, mobile, Roblox, Discord, extensions, CLI, games), agent prompts and two worked examples.
- [[Reusable Feature Blueprints]]: settings with search, onboarding, update notice, crash reporter, feedback, licence activation, telemetry consent, theme switcher, hotkey picker, diagnostics export, command palette, "what's new".

## What great looks like
A build that used this kit well can show:
- [ ] It started from the matching template (versions from its TL;DR, checked against "Unverified / changes fast").
- [ ] `CLAUDE.md` came from the matching template, with the exact CI commands.
- [ ] Each task had a brief with numbered acceptance criteria, and each slice was reviewed with the review checklist.
- [ ] The note's own "What great looks like" list was ticked with evidence (command output, screenshots, measurements).
- [ ] The UI passed [[Premium UI Polish Pass - Checklist per Platform]] for its platform.
- [ ] Definition of Done and Release Readiness were completed for the release level.
- [ ] New errors and fixes found during the build were added back to the matching Errors and Fixes note.

## Common AI mistakes

| Mistake | Do instead |
|---|---|
| Starting from memory instead of the template | Copy the template's files, then change |
| Mixing versions from different templates or older majors | Use the versions in the chosen template's TL;DR |
| Treating "Not run" code as tested | Compile and test it; record what ran |
| Guessing at an error instead of searching the catalogue | Search the Errors and Fixes note for the exact message first |
| Calling a feature done after the build passes | Feature DoD + the note's "What great looks like" list |
| Polishing UI by adding decoration | Run the polish pass: tokens, states, motion, copy |

## Pitfalls
- **Copying a template without checking versions.** Each template pins versions checked on 2026-11-28; check its "Unverified / changes fast" list first.
- **Treating recipes as tested.** They are reviewed sketches unless a block says what ran. Compile, run and write a test before shipping.
- **Skipping the "What great looks like" list.** Each note's checklist is the acceptance bar; a passing build is not the same as a great result.
- **Letting the vault drift.** When a fix works, add it to the matching Errors and Fixes note.

## Unverified / changes fast
- Package versions and config formats in the templates (checked on npm, NuGet and official docs on 2026-11-28). Majors released after mid-2026 (Astro 7, Vitest 5, electron-vite 6, xUnit 4, System.CommandLine 3) are the most likely to differ.
- SvelteKit 3.4.1, FastAPI 0.165.0 and discord.py 2.7.1 were current on 2026-12-01; FastAPI is 0.x (minors can break) and SvelteKit's remote functions were still experimental at the 3.0 launch.
- Each note lists its own unverified items.

## Gaps (ideas for next notes)
- Templates still missing: Unreal C++ project, Go CLI/service, .NET MAUI app, Kotlin/Compose Android app, SwiftUI app, Django/Rails-style full-stack app. Added on 2026-12-01: Avalonia, Python CLI, Obsidian, Stream Deck, then Discord Activity, Cloudflare Workers + Hono, Blazor Web App and Rust CLI.
- Compile and test [[Template - Rust CLI Tool]] once a Rust toolchain is installed; run [[Template - Discord Activity]] inside Discord through a tunnel; deploy [[Template - Cloudflare Workers API with Hono]] to a test account; try [[Template - Blazor Web App]] on .NET 11.
- Run the new plugin templates inside their hosts (Obsidian test vault, Stream Deck app) and open the Avalonia app on macOS and Linux.
- Build-check the game and mobile templates once Rokit, Godot, Unity, Flutter or the Expo toolchain are installed, plus the Luau (via Lune) and Python cookbooks, and the Tauri Rust core once a Rust toolchain is available.
- Connect the discord.py template to a real test guild, and run the FastAPI and discord.py Dockerfiles once Docker is available.

## Sources
- See each note's Sources section. Versions were checked on npm, NuGet, learn.microsoft.com, create.roblox.com and the official tool docs on 2026-11-28.
- 2026-12-01: SvelteKit 3 facts from the Svelte blog (release candidate post) and the Netlify changelog (2026-10-01) plus a scaffolded project; discord.py version from PyPI; Python package versions from uv resolves during the build checks.

## Related
- [[Reference Library MOC]]: real repos, official docs, standards, postmortems and UI specs to pair with this kit
- [[AI Reference Guide]] · [[AI Index]] · [[App Building Hub]] · [[Note Standard - AI Reference Format]] · [[Home]]
