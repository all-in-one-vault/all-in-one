---
created: 2026-11-27
updated: 2026-12-02
tags: [app-building, moc]
source: claude-chat
type: moc
summary: "Human-friendly starting page for any build: the five steps from idea to launch, build-along walkthroughs for every kind of project, every section and the current watch-outs."
use-when: ["a new app, game or website idea comes up", "looking for a walkthrough to follow"]
---

# App Building Hub

Everything for making things: Roblox games, websites, mobile apps, desktop programs, indie games, bots, extensions and tools — and launching or selling them.
Start here whenever a new idea comes up. **AI assistants:** start at [[AI Reference Guide]] (reading paths by build type, default stack choices, hard rules) and search [[AI Index]].

## When starting something new
1. **Decide what to build:** [[Finding App Ideas]] → [[Validating App Ideas]] → [[Feature Ideas Bank]] (200+ reusable features, with effort and which project types they fit) and [[UI Patterns That Keep Users]].
2. **Pick the stack:** the matching reading path in [[AI Reference Guide]], then a ready-made project from [[AI Build Kit MOC]] (20 templates: Roblox, web, mobile, desktop, games, bots, CLIs, extensions).
3. **Make it look good:** [[UI Design MOC]] + [[UI Review Checklist]].
4. **Ship it:** the definition-of-done and release checklists in [[AI Build Kit MOC]].
5. **Launch or sell it:** [[Launch Plan Template]] for apps, [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] for Roblox, [[Selling Apps MOC]] for pricing and payments.

## Build-along walkthroughs
Start-to-finish guides with full code (sketches unless marked otherwise — run and test before shipping):
- 🧱 [[Your First Roblox Game in a Weekend]] — a first playable Roblox game, then [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] for a bigger one
- 🌐 [[Build a Website Start to Finish]] — from an empty folder to a fast, deployed site
- 📱 [[Mobile App Build Walkthrough with Expo]] — a cross-platform phone app to the stores
- 🕹️ [[Build a Small Game Start to Finish in Godot]] — a complete small indie game
- 🖥️ [[From Zero to Shipped Walkthrough]] — a Windows desktop app from `dotnet new` to a signed installer with auto-update
- 🗄️ [[Full-stack Starter Template for a Solo Dev]] — one recommended full-stack setup, folder layout and scripts
- 🔐 [[TOTP Authenticator Build Guide]] — a security app built against the RFC 6238 test vectors
- 💰 [[Launch Plan Template]] — a 30-day launch calendar

## Before you build: check the idea
- [[App Idea Evaluator]] — score a new idea against the Feature Ideas Bank
- [[Onboarding Patterns That Work]] · [[Delight and Polish Details]]
- Safety checklists: [[Client-Server Architecture and Remote Security]] (Roblox) · [[Web Security - OWASP Top 10 2025, CSP and Headers]] (web) · [[Anti-Cheat Compatibility Checklist]] (game tools) · [[Desktop App Release Checklist]] (desktop)

## Sections
| Section | Start here | What's in it |
|---|---|---|
| 🧱 Roblox development | [[Roblox Development MOC]] | First game, genre playbooks, strict Luau, remotes, DataStores, pets and eggs, anti-exploit, monetisation rules, marketing |
| 🌐 Web development | [[Web Development MOC]] | Web stacks (Astro, Next.js, SvelteKit), modern CSS, Tailwind v4, SEO, Core Web Vitals, accessibility, security, landing pages |
| 📱 App development | [[App Development MOC]] | Mobile and web app stacks, backends, app stores, analytics, retention |
| 🖥️ Desktop app engineering | [[Desktop App Engineering MOC]] | Stack picks, modern Windows look, tray/startup/hotkeys, installers, auto-update, code signing, CI |
| 🕹️ Game engines & gamedev | [[Game Engines & Gamedev MOC]] | Godot, Unity, Unreal, game patterns and maths, netcode, shaders, audio, Steam publishing, marketing |
| 🧩 App types playbook | [[App Types Playbook MOC]] | Build guides for browser extensions, CLIs, Discord bots, tray tools, overlays, plugins (VS Code, Obsidian, Raycast, OBS), streamer and Steam tools |
| 🤖 AI-powered apps | [[AI-Powered Apps MOC]] | AI features users love, Claude API from .NET/TS, agents, RAG, local models, MCP, cost and safety |
| 🛠️ AI Build Kit | [[AI Build Kit MOC]] | Copy-paste project templates for every stack, code cookbooks, error-to-fix catalogues, CLAUDE.md templates, conventions, release checklists |
| 📚 Reference Library | [[Reference Library MOC]] | Open-source repos to study, official docs, standards, store policies, case studies, postmortems, algorithms, UI specs |
| 🏛️ Software architecture | [[Software Architecture MOC]] | Design patterns, state, undo/redo, state machines, plugin systems, error handling, concurrency, ADRs |
| ⌨️ Languages & tooling | [[Languages & Tooling MOC]] | Language picker, C#, TypeScript, Python, Rust, Luau, Git, debugging, profiling, AI coding |
| 🧪 Testing & quality | [[Testing & Quality MOC]] | Test strategy, unit/UI/snapshot/property tests, fuzzing, benchmarks, static analysis, beta testing |
| 🗄️ Backend & data | [[Backend & Data MOC]] | Choosing a backend, APIs, databases, sign-in, realtime, deploying, observability, privacy law |
| 🧭 Product & process | [[Product & Process MOC]] | Finding and validating ideas, specs, MVP scope, prioritising, releases, docs, licences, avoiding burnout |
| 💰 Selling apps | [[Selling Apps MOC]] | Where to sell, tax basics, licence keys, pricing, free vs Pro, marketing, legal, case studies, launch plan |
| 🎨 UI design | [[UI Design MOC]] | Design tokens, layouts, game HUDs, motion, accessibility |
| 🖼️ UI references | [[UI References MOC]] | Apps, websites, game HUDs and Roblox UI, each with a rebuild spec |
| 🧠 Player & user psychology | [[Player & User Psychology MOC]] | Motivation, core loops, retention, ethics and the law |
| 🔬 App teardowns | [[App Teardowns MOC]] | Popular apps: the features that hook people and what their UI looks like |
| 🧰 Tools & assets | [[Tools & Assets MOC]] | Free icons, fonts, sounds, 3D, AI tools — and what you can legally ship |
| 🎮 Gaming utility apps | [[Gaming Utility Apps MOC]] | FPS counters, overlays, crosshairs, display colour, per-game profiles, hotkeys — anti-cheat safe |
| 🔐 Security apps | [[Security Apps MOC]] | Authenticators, encryption tools, password managers, crypto libraries, hardening, threat models |

## Already have a project?
- **A Roblox game** — run it through [[Client-Server Architecture and Remote Security]] and [[Monetisation Policy, Safety and Age Rules]].
- **A website or web app** — check [[Web Performance and Core Web Vitals]], [[Web Accessibility WCAG 2.2 AA]] and [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- **A desktop or mobile app** — check [[Desktop App Release Checklist]] or [[App Development MOC]], then [[UI Review Checklist]].
- **A security app** — compare it against [[Security Mistakes, Incidents and Threat Model]] and [[Crypto Libraries - Don't Roll Your Own]].
- **A gaming tool** — check [[Anti-Cheat Compatibility Checklist]] and [[Gaming Utility Apps MOC]].

## Watch-outs found in research (checked 2026-11-27/28)
- **Lemon Squeezy** closed new sign-ups on 2026-11-16 and stops taking payments 2027-03-31 — don't build on it. See [[Where to Sell Desktop Software]].
- **PocketBase**'s repository was archived on 2026-10-26 — prefer a maintained backend. See [[Backend & Data MOC]].
- **Code signing:** Microsoft's Artifact Signing is only for individuals in the US/Canada; EV certificates no longer skip SmartScreen, and certificates issued from 2026-03-01 last at most 460 days. See [[Code Signing and SmartScreen]].
- **.NET version:** .NET 8 and 9 support ended on 2026-11-10 — target **.NET 10 LTS** for new apps (.NET 11 is a short-term release). See [[Windows Desktop Stack Picks]].
- **Roblox:** `TeleportService:ReserveServer` is deprecated in favour of `TeleportOptions.ReservedServerId`. See [[Places, Teleports and Server Management]].
- **Anti-cheat:** keep gaming tools external; never inject into or write to game processes. Defender flags the WinRing0 driver on purpose — don't ship it. See [[Antivirus False Positives]].
- **Tax thresholds change:** for example, the UK trading allowance rises from £1,000 to £3,000 on 2027-04-06. Check the rules where you live — see [[Selling Apps MOC]].

## Related
- [[Prompts and Tracks MOC]] — copy-paste kickoff, build and launch prompts, plus day-by-day tracks to ship a bot, Roblox game, SaaS, mobile app, indie game or desktop tool
- [[Examples Gallery]] — four finished mini projects (landing page + waitlist, Discord bot, Python CLI, Phaser game) built only from vault notes, with screenshots and test results
