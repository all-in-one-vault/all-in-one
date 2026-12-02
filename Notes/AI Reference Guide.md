---
created: 2026-11-28
updated: 2026-11-30
tags: [vault, moc, ai-guide]
source: claude-chat
type: moc
summary: "Start here before building anything: which notes to read, in what order, for each kind of tool, website, program, app or game, plus the default stack choices and hard rules."
use-when: ["starting to build a tool, website, program, app or game", "choosing a stack", "an AI assistant needs context from this vault"]
level: beginner
verified: 2026-11-28
---

# AI Reference Guide

> [!summary] TL;DR for an AI assistant
> - This vault is a ~4.6 million-word reference library (~760 notes) in 22 sections. Every section note has `summary` and `use-when` in its frontmatter and a TL;DR box at the top. Read those first, and the rest only when it's relevant.
> - **Find the build type below → read its path in order → check the "Hard rules" → start from the matching template in [[AI Build Kit MOC]] → build.** For anything not covered, search [[AI Index]] (one line per note).
> - Use the **Default choices** table unless the person you're helping asks for something else, and say when you depart from it.
> - Facts marked **unverified**, and anything with a price, version or policy, can be stale. Check the note's `verified:` date and re-check the official source before relying on it.
> - **Connected through MCP?** Use the `all-in-one-vault` tools ([[AI Tools Setup]]): `get_reading_path`, `search_notes`, `get_note`, `list_starters`. Runnable projects are in [[Starters Index]]; prompts and day-by-day plans in [[Prompts and Tracks MOC]]; visual paths in [[Build Maps]].
> - **Use the vault as a knowledge source, not a script:** think for yourself, combine notes from any section, and depart from templates, prompts, tracks or default choices whenever the project needs something different (say why). Building something no reading path or track covers? Search the vault for each part of it (UI, data, auth, testing, selling...) and build from those notes.
> - This is the user's own private copy: read and cite it freely, save new notes and lessons in `My Notes/` (when asked or worth keeping), and edit the original notes only when asked. Never store secrets in it.

## Use this note when
- Someone asks to build, plan, design, price or ship something.
- You need to know which of the ~760 notes matter for a task.
- For feature brainstorming, go to [[App Building Hub]] and [[Feature Ideas Bank]] instead. New here? Start with [[Start Here]].

## How to use the vault (protocol)
1. **Identify the build type** in the table below. If it spans several (say, a desktop app with a website and a backend), combine the paths.
2. **Read the "Every build" path** first, then the build-type path. Each listed note: frontmatter, TL;DR, then the parts you need.
3. **Pick features** from [[Feature Ideas Bank]] and name the app each came from.
4. **Check the hard rules** below and the section's checklists before writing code.
5. **Start the project from the AI Build Kit:** the matching template, the CLAUDE.md template, the coding conventions and the cookbooks. When something breaks, search its Errors and Fixes catalogues.
6. **Look at real examples and sources in the Reference Library:** a well-built open-source project to copy patterns from (check its licence), the official docs and standards, the platform policy, and the matching postmortem checklist. For UI, follow the component behaviour specs.
7. **Code samples are untested sketches** (they say "Not run / Not compiled"). Compile, run and test them, and fix the note if a sample is wrong.
8. **After the build**, keep notes and lessons in the project's own folder (for example its `CLAUDE.md` or `docs/`), not in this vault. If a note here was wrong or missing something, tell the user so they can report it to the vault's maintainers.

> [!tip] Not on the list?
> The build types below are common shortcuts, not limits. For anything else (a hardware dashboard, a VR prototype, a trading-card scanner, an internal tool...), break the idea into parts, find each part with search or [[AI Index]], and use the *Every build* list plus the matching checklists. Templates, prompts and tracks are optional.

## Who this vault is for
- Anyone building an app, program, website, tool or Roblox game, alone or in a small team, and the AI assistant helping them.
- Ask the person what they're building, which platforms, which languages they know, and where they live and sell (tax, VAT and privacy rules differ by country) before picking a path.
- **Examples are varied on purpose:** notes illustrate ideas with many kinds of project (Roblox games, Discord bots, habit and fitness apps, SaaS tools, Windows tray tools, indie games, browser extensions, CLIs). None is the "main" project; swap in the real one.
- **Selling and tax notes** compare regions (for example the UK, US and EU) and include one detailed regional guide. Check the rules for your own country.

## Default choices (as of 2026-11)
| Decision | Default | Read |
|---|---|---|
| Windows desktop app | **C# .NET 10 LTS + WPF + WPF-UI**, self-contained, Velopack updates | [[Windows Desktop Stack Picks]] |
| Flagship Windows 11 look | **WinUI 3 on Windows App SDK 2.x** | [[Modern Windows Look and Fluent Design]] |
| Cross-platform desktop | **Tauri 2** (small, Rust core) or Avalonia (C#) | [[Cross-Platform Desktop Frameworks Compared]] |
| Security-critical core | Rust core or vetted .NET crypto, never home-made crypto | [[Crypto Libraries - Don't Roll Your Own]] |
| In-game overlay / latency tool | Separate C++ exe (no injection) + WPF settings app | [[Crosshair Overlay Without Injection]] |
| Website (content) | **Astro 7** (7.0 shipped 2026-06-22; 6.4 still fine), static, deployed to Cloudflare Pages/Netlify | [[Template - Astro Marketing Site]] · [[Choosing a Web Stack in 2026]] |
| Web app / SaaS | **Next.js 16** or SvelteKit 3, TypeScript, Tailwind v4 | [[Choosing a Web Stack in 2026]] · [[Template - Next.js SaaS App]] · [[Template - SvelteKit 3 App]] |
| Mobile app | **Expo** (React Native); Flutter if the team prefers Dart | [[Mobile App Build Walkthrough with Expo]] |
| Backend | **ASP.NET Core 10 + PostgreSQL** (or **Python FastAPI** / **Node Hono** + PostgreSQL) in one Docker image on a small VPS/PaaS; files on Cloudflare R2 | [[Choosing a Backend as a Solo Dev]] · [[Python FastAPI Backend Zero to Deployed]] · [[Template - Python FastAPI Service]] |
| Auth | OIDC + PKCE for desktop; Better Auth / Clerk for web | [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] |
| AI features | Claude API (`claude-opus-5-5` / `claude-sonnet-5-5` / `claude-haiku-5-5`) via the official SDK | [[Choosing Models and Providers]] |
| Indie game engine | **Godot 4**; Unity 6 for mobile/console reach; Unreal only for high-end 3D | [[Game Engine Picker]] |
| Roblox | Strict Luau, server-authoritative, ProfileStore-style session-locked data | [[Roblox Development MOC]] |
| Selling | A **merchant of record** (Paddle, Polar, Creem, Dodo) + own signed licence keys | [[Payment Providers Compared - Fees Table]] |
| Code signing | Artifact Signing if eligible, else an OV cloud cert + Microsoft Store | [[Code Signing and SmartScreen]] |
| Tests | xUnit v3 + NSubstitute + Verify; Playwright for web | [[Solo Developer Testing Strategy]] |

## Every build (read first)
0. [[AI Build Kit MOC]] → [[CLAUDE.md and AGENTS.md Templates per Project Type]] → the matching template → [[Coding Conventions - CSharp, TypeScript and Luau]] → [[Definition of Done Checklists per App Type]] → [[Release Readiness Checklist - Any App]]
1. [[One-Page Spec Template]] → [[MVP Scoping and Estimation]] → [[Writing Specs for AI Coding Agents]]
2. [[Architecture Styles for Small Apps]] → [[Error Handling Result Types and Resilience]]
3. [[What Makes a UI Feel Sleek - Patterns and Recipes]] → [[Premium UI Polish Pass - Checklist per Platform]] → [[Visual Design Fundamentals]] → [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] → [[Component State Matrix]] → [[UI Review Checklist]]
4. [[Solo Developer Testing Strategy]] → [[Versioning, Changelogs and Release Notes]]
5. [[UI Patterns That Keep Users]] → [[Onboarding Patterns That Work]]
6. When relevant: [[Forms and Validation UX]] · [[Data Visualisation and Chart Design]] · [[Icon Systems - Building a Custom Icon Set]] · [[Illustration and Empty-State Art Direction]] · [[Accessibility as a Product Requirement]] · [[Running a Beta Programme End to End]] · [[Localisation Planning as a Roadmap Item]]

## Reading paths by build type

### 🧱 Roblox game
[[Roblox Development MOC]] → [[Client-Server Architecture and Remote Security]] → [[Remotes and Networking Patterns]] → [[Luau Strict Typing and the New Type Solver]] → [[DataStores, Session Locking and ProfileStore]] → [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] → [[UI Development]] → [[Roblox UI References]] → [[Sleek Game and Roblox UI References]] → [[Monetisation Policy, Safety and Age Rules]] → [[Discovery and the Algorithm]] → [[Analytics, Live Ops and Events]] → [[Testing Roblox Games]]. Design: [[Core Loops, Progression and Rewards]], [[Roblox Audience and Virality]], [[Trending Genres and Top Games 2025-2026]], [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]]. Animation and VFX: [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] · [[Procedural Animation and IK in Roblox]] · [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]] · [[Combat and Ability VFX Recipes in Roblox]] · [[Weather, Day-Night and Environment Effects in Roblox]] · [[UI Animation and Juice in Roblox]] · [[VFX and Animation Performance in Roblox]]. Systems: [[Trading System Walkthrough]] · [[Avatars, Character Customisation and Layered Clothing]] · [[Vehicles and Physics Constraints]] · [[Audio and Sound Design on Roblox]] · [[Building, Terrain and Lighting Workflow]] · [[Localisation of Roblox Games]] · [[Admin, Moderation and Reporting Tools]] · [[UGC Item Creation and Selling]] · [[AI Inside Roblox Games]].

### 🌐 Website (landing page, portfolio, blog, docs)
[[Web Development MOC]] → [[Choosing a Web Stack in 2026]] → [[Modern HTML and CSS Features]] → [[Tailwind CSS v4 and Component Libraries]] → [[Animation and Cool Effects on the Web]] → [[SEO and Metadata]] → [[Web Performance and Core Web Vitals]] → [[Web Accessibility WCAG 2.2 AA]] → [[Web Analytics, Privacy and Cookie Consent]] → [[Hosting and Deploying Websites]]. Walkthrough: [[Build a Website Start to Finish]]. Selling an app from it: [[Landing Pages That Sell an App]]. Looks: [[Sleek Landing Page and Marketing Site References]] · [[Web and SaaS UI References]].

### 🧪 Web app / SaaS / dashboard
[[Choosing a Web Stack in 2026]] → [[TypeScript and React Patterns for Websites]] → [[Data Fetching and State on the Web]] → [[Forms and Validation with React Hook Form and Zod]] → [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] → [[Choosing a Backend as a Solo Dev]] → [[Databases SQL Engines and NoSQL]] → [[Web Security - OWASP Top 10 2025, CSP and Headers]] → [[API Security Hardening Checklist]] → [[End-to-End Web Testing with Playwright]] → [[Sleek SaaS and Web App UI References]] → [[Dashboard and Settings Screen References]]. Installable: [[PWAs and Installable Web Apps]].

### 📱 Mobile or companion app
[[Choosing an App Stack]] → [[Mobile Frameworks]] → [[Mobile App Build Walkthrough with Expo]] → [[Cross-platform Companion Apps]] → [[Push Notifications and Deep Links]] → [[In-app Purchases and Subscriptions]] → [[Offline-first and Sync]] → [[Shipping to the App Stores]] → [[Store Fees and Alternative Distribution 2026]] → [[Mobile Layout and Navigation]] → [[Sleek Mobile App UI References]] → [[Mobile App UI References]]. Also: [[Mobile App Build Walkthrough with Flutter]] · [[Mobile Testing in Depth]] · [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Mobile Ad Monetisation]] · [[Wearables and TV Apps]] · [[Kotlin and Swift for Companion Apps]].

### 🕹️ Indie game (Godot, Unity, Unreal)
[[Game Engine Picker]] → [[Godot 4 Crash Course]] / [[Unity 6 Crash Course]] / [[Unreal Engine 5 Overview]] → [[Game Programming Patterns]] → [[Game Architecture - Loop, Systems and ECS]] → [[Game Maths Essentials]] → [[Physics and Collision Basics]] → [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] → [[Save Systems and Settings Menus]] → [[Game Feel and Juice]] → [[Game UI Types and HUD Design]] → [[Publishing Indie Games]] → [[Marketing an Indie Game]]. Walkthrough: [[Build a Small Game Start to Finish in Godot]]. Scope: [[Scope Control and Game Jams]]. Going further: [[Animation in Engines]] · [[Tilemaps and Level Design Workflow]] · [[Camera Systems]] · [[Dialogue and Narrative Tools]] · [[Game Testing and QA]] · [[Orb Rush in Unity 6 and Unreal 5]] · [[Monetisation for Premium PC Games]] · [[Console Porting Deep Dive]] · [[Game Backends beyond Roblox]].

### 🖥️ Windows desktop app or utility (tray tool, settings app, productivity tool)
[[Windows Desktop Stack Picks]] → [[Desktop Starter Template]] → [[MVVM and Dependency Injection]] → [[Tray Startup Single Instance and Hotkeys]] → [[Notifications Settings Logging and System Integration]] → [[Local Data Storage and Encryption]] → [[App Layout Patterns - Dashboards, Settings and Tray Popups]] → [[Sleek Desktop App UI References]] → [[Desktop and Tray App UI References]] → [[Packaging and Installers]] → [[Auto-Update Options]] → [[Code Signing and SmartScreen]] → [[Antivirus False Positives]] → [[Desktop App Release Checklist]]. Full walkthrough: [[From Zero to Shipped Walkthrough]]. Going further: [[Window Management for Desktop Apps]] · [[Logging and Telemetry for Desktop Apps]] · [[Performance and Startup Time for Desktop Apps]] · [[In-App Licensing Engineering]] · [[Windows on ARM64 for Desktop Apps]] · [[Composition Roots and Dependency Injection Design]] · [[Multi-Process Desktop Architecture]] · [[Caching Architecture for Desktop Apps]].

### 🤖 Bot (Discord, Telegram, Slack, Twitch)
[[Discord Bots Build Guide]] → [[Discord Bot Features That Make a Great Bot]] → [[Discord Bot Teardowns - What the Top Bots Do Right]] → [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] → [[Discord Bot Architecture and Scaling]] → [[Discord Bot Security, Permissions and Abuse Prevention]] → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] → [[Discord Bot Monetisation and Growth]] → [[Discord Bot Dashboard and Website UI References]]. Systems: [[Discord Economy, Shop and Minigames System Build]] · [[Discord Levelling, XP and Leaderboards Build]] · [[Discord Ticket and Support System Build]] · [[Discord AI Bots - LLM Chat, Memory, Moderation and Cost Control]] · [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] · [[Discord Bot Web Dashboard with OAuth2 Build]] · [[Running a Large Sharded Discord Bot - Operations Runbook]] · [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]] · [[Testing Discord Bots]] · [[Reference Repos - Complete Discord Bots]] · [[Postmortems - Discord Bots and Platform Changes]]. Your own server: [[Setting Up a Discord Server with an AI Assistant]] · [[Discord Server Setup - Channels, Categories, Roles and Permissions]] · [[Discord Onboarding, Rules, AutoMod and Safety Settings]] · [[Discord Server Blueprints - Product, Game, Creator and Learning Communities]]. Also: [[Discord Activities, User Apps and the Embedded App SDK]] · [[Template - Discord Bot]] · [[Template - discord.py Bot]] · [[Telegram and Slack Bots Build Guide]] → [[Streamer Tools Build Guide - Twitch and YouTube]] → [[Deploying Backends Docker PaaS and VPS]] → [[Background Jobs and Queues]]. Also: [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]].

### 🧩 Browser extension
[[Browser Extensions Build Guide]] → [[Browser Extension Autofill and Pitfalls]] → [[TypeScript Essentials for Apps]] → [[Web Security - OWASP Top 10 2025, CSP and Headers]] → [[Browser Extension End-to-End Testing]].

### ⌨️ CLI tool or script
[[Language Picker for App Makers]] → [[CLI Tools Build Guide]] → [[Go for Tools and CLIs]] or [[Python for Tools and Automation]] or [[Rust for App Developers]] → [[Automation Scripts and When to Graduate]] → [[Package Managers and Build Tools]] → [[Terminal and PowerShell Productivity]] → [[Test Runners per Language Compared]] · [[Docker and Dev Containers for Local Development]].

### 🔌 Plugin or extension for another app
[[VS Code and Obsidian Plugins Build Guide]] · [[Raycast and PowerToys Command Palette Extensions]] · [[Stream Deck and OBS Plugins Build Guide]] · [[Windows Shell Extensions and Context Menus Build Guide]] · [[Figma, Blender and Roblox Studio Plugins Build Guide]] → design your own plugin system: [[Plugin and Extension Architectures]].

### 🪟 Desktop customisation (overlay, widget, wallpaper, clipboard, capture, file tool)
[[Overlays, Widgets and Desktop Skins Build Guide]] · [[Wallpaper and Desktop Customisation Apps Build Guide]] · [[Clipboard Managers Build Guide]] · [[Screen Capture and Recording Tools Build Guide]] · [[File Utilities Build Guide]] · [[Steam Tools Build Guide]] · [[Game-Adjacent Tools Build Guide]] · [[System Monitors and Hardware Tools Build Guide]] · [[Windows Services Build Guide]] · [[Game Mods and Modding Tools Build Guide]] · [[Mac and Linux Versions of Desktop Tools]].

### 🧠 AI-powered feature or app
[[AI Feature Ideas Users Love and Hate]] → [[Choosing Models and Providers]] → [[Claude API from .NET]] or [[Claude API from TypeScript]] → [[Prompt Engineering for App Features]] → [[Structured Outputs and Tool Use]] → [[Prompt Caching, Batches and Token Counting]] → [[UX Patterns for AI Features]] → [[Keys, Cost Control and Abuse Prevention for Paid Apps]] → [[Privacy, Safety and Prompt Injection Defences]] → [[Evaluating AI Features - Evals and Golden Sets]]. Extras: [[RAG - Embeddings, Chunking and Vector Stores]], [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]], [[Building an MCP Server for Your App]], [[Local and On-Device Models on Windows]], [[AI Features for Gaming Utilities]], [[Cloud Speech-to-Text and Text-to-Speech Providers]], [[Image Generation for App Assets and User Features]], [[AI Inside Roblox Games]], [[Fine-Tuning and Distilling Small Local Models]], [[Observability and Usage-Cost Reporting for AI Calls]], [[AI Agents and MCP Servers as an App Type Build Guide]].

### 🗄️ Backend, API or licence server
[[Choosing a Backend as a Solo Dev]] → [[ASP.NET Core Minimal API Zero to Deployed]] (or [[Node and TypeScript APIs with Hono and Fastify]]) → [[Schema Design Indexes and Migrations]] → [[Auth Protocols OAuth OIDC JWT and Passkeys]] → [[Webhooks Receiving and Sending Reliably]] → [[Licence Server and Activation Backend]] → [[Transactional Email for Apps]] → [[Observability Logs Metrics Traces and Uptime]] → [[Backups and Disaster Recovery]] → [[GDPR and Data Protection for Small Apps]]. Going further: [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Multi-Tenant and Team Accounts]] · [[Admin Back-Office]] · [[Sync Engines for Local-First Apps - Server Side]] · [[Search and Analytics at Scale]] · [[Load and Soak Testing for Backends]] · [[Contract Testing Between App and Your Own API]].

### 🎮 Gaming utility (FPS counter, overlay, crosshair, display colour, per-game profiles)
[[Gaming Utility Apps MOC]] → [[Display Colour and Vibrance APIs]] → [[GPU Vendor Wrapper Design]] → [[Game Detection and Per-Game Profiles]] → [[Per-Game Profile Data Model and UI]] → [[HDR, Monitors and Multi-Monitor]] → [[DDC-CI Monitor Control from CSharp]] → [[FPS Counter and Frametime Capture with PresentMon]] → [[Overlays, FPS Counters and Anti-Cheat Safety]] → [[Anti-Cheat Compatibility Checklist]]. Walkthrough: [[Project Walkthrough - Gaming Tray Utility]]. Competitors: [[Gaming Utility Teardowns]], [[Peripheral and Hardware Suite Teardowns]]. Extras: [[GPU Telemetry - Temps, Clocks and Power]] · [[Xbox Game Bar Widget Build Guide]] · [[Linux and Steam Deck Display and Colour Control]] · [[Store Listing and Screenshots for a Gaming Utility]].

### 🔐 Security app (authenticator, encryption tool, password manager)
[[Password Manager Architecture]] → [[Crypto Libraries - Don't Roll Your Own]] → [[Vault Formats and Import-Export]] → [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] → [[Secure Clipboard and Auto-Clear]] → [[Breach Checking with HIBP k-Anonymity]] → [[Security Mistakes, Incidents and Threat Model]] → [[Security Code Review Checklist - Apps That Hold Secrets]]. Walkthroughs: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]], [[TOTP Authenticator Build Guide]]. Other ideas: [[Other Security and Privacy App Ideas]]. Going further: [[Server Sync Design for End-to-End Encrypted Apps]] · [[Hardware Key Unlock]] · [[Mobile and macOS Client Hardening]] · [[Fuzzing the Vault Parser]] · [[Security Audit Worked Example]].

### 💰 Selling and launching anything
[[Free vs Pro Feature Splits]] → [[Pricing Models for Desktop Utilities]] → [[Subscriptions vs One-Time vs Lifetime Deals]] → [[Payment Providers Compared - Fees Table]] → [[Licensing and Anti-Piracy]] → [[UK Tax and Business Basics for Selling Software]] → [[VAT and Sales Tax for Software Sellers]] → [[Legal and Ops for Indie Software]] → [[Landing Pages That Sell an App]] → [[Launch Plan Template]] → [[Customer Support and Refunds Playbook]]. Games and Roblox: [[Selling Games and Roblox Items vs Selling Apps]]. Also: [[Selling to Businesses]] · [[US Sales Tax Deep Dive for Selling Direct]] · [[Localising the Store Page and Pricing]] · [[Bundles and Sales Events]] · [[Mobile Companion App Selling Tied to a Desktop Licence]] · [[Pricing Experiments and A-B Tests for a Solo Product]].

### 💡 Not sure what to build yet
[[Finding App Ideas]] → [[Validating App Ideas]] → [[App Idea Evaluator]] → [[What to Build - Small Dev Takeaways]] → [[Feature Ideas Bank]] → [[Naming Your App and Brand Basics]].


## Hard rules (don't break these)
- **No secrets in code or notes.** API keys come from environment variables or the OS credential store. Ship no keys in desktop apps; proxy through a backend. See [[Keys, Cost Control and Abuse Prevention for Paid Apps]].
- **Never roll your own crypto.** Use the parameters in [[Crypto Libraries - Don't Roll Your Own]].
- **Gaming tools stay external.** No injection, no writing to game memory, no kernel drivers like WinRing0. See [[Anti-Cheat Compatibility Checklist]].
- **Sign and timestamp every shipped binary**; expect SmartScreen warnings until reputation builds. See [[Code Signing and SmartScreen]].
- **Roblox:** the server owns all state. Validate and rate-limit every remote; session-lock data; follow the 2026 paid random item and age rules. See [[Monetisation Policy, Safety and Age Rules]].
- **Don't start on Lemon Squeezy** (no new sign-ups since 2026-11-16, payments stop 2027-03-31).
- **Target .NET 10 LTS** (.NET 8/9 support ended 2026-11-10).
- **Accessibility is not optional:** WCAG 2.2 AA contrast, keyboard support and visible focus. See [[Accessibility Checklist]].
- **No dark patterns.** See [[Dark Patterns and the Law - Regulation Tracker]].

## Section map
| Section | MOC | What it covers |
|---|---|---|
| 🧱 Roblox Development | [[Roblox Development MOC]] | Luau, remotes, data, monetisation, live ops |
| 🌐 Web Development | [[Web Development MOC]] | Web stacks, CSS, SEO, performance, security |
| 📱 App Development | [[App Development MOC]] | Mobile, stores, IAP, push, analytics |
| 🕹️ Game Engines & Gamedev | [[Game Engines & Gamedev MOC]] | Godot, Unity, Unreal, game systems, publishing |
| 🧩 App Types Playbook | [[App Types Playbook MOC]] | Build guides per app type |
| 🖥️ Desktop App Engineering | [[Desktop App Engineering MOC]] | Stacks, Fluent, tray, installers, updates, signing |
| 🤖 AI-Powered Apps | [[AI-Powered Apps MOC]] | Claude API, agents, RAG, MCP, local models |
| 🛠️ AI Build Kit | [[AI Build Kit MOC]] | Project templates, 460+ recipes, ~680 error fixes, CLAUDE.md templates, conventions, ship checklists |
| 📚 Reference Library | [[Reference Library MOC]] | ~200 open-source repos to study (licences checked), official docs and standards, platform policies, case studies, postmortems, algorithms, UI component specs |
| 🏛️ Software Architecture | [[Software Architecture MOC]] | Patterns, state, errors, plugins, undo |
| ⌨️ Languages & Tooling | [[Languages & Tooling MOC]] | C#, TS, Rust, Go, Python, C++, Git, debugging |
| 🧪 Testing & Quality | [[Testing & Quality MOC]] | Unit, UI, E2E, property, mutation, QA |
| 🗄️ Backend & Data | [[Backend & Data MOC]] | APIs, databases, auth, hosting, GDPR |
| 🧭 Product & Process | [[Product & Process MOC]] | Ideas, specs, MVP, roadmaps, metrics |
| 💰 Selling Apps | [[Selling Apps MOC]] | Payments, tax, licences, pricing, launch |
| 🎨 UI Design | [[UI Design MOC]] | Tokens, states, layouts, motion, game UI |
| 🖼️ UI References | [[UI References MOC]] | Apps, websites, game HUDs and Roblox UI, each with a written rebuild spec |
| 🧠 Player & User Psychology | [[Player & User Psychology MOC]] | Motivation, loops, retention, ethics |
| 🔬 App Teardowns | [[App Teardowns MOC]] | 55 apps: hook features, UI, what to steal |
| 🧰 Tools & Assets | [[Tools & Assets MOC]] | Icons, fonts, sounds, licences, pipelines |
| 🎮 Gaming Utility Apps | [[Gaming Utility Apps MOC]] | Display/colour APIs, game detection, overlays, anti-cheat safety |
| 🔐 Security Apps | [[Security Apps MOC]] | Authenticators, encryption tools, password managers, crypto, hardening |

## Unverified / changes fast
- Prices, store fees, framework versions and platform policies in the table above were checked between 2026-11-27 and 2026-11-28. Each linked note's **Unverified / changes fast** section lists what still needs checking.
- The research agents hit a shared web-search limit, so some notes rely more on fetched official pages and prior knowledge. Look for "(unverified)", "(gk)" and "(3p)" markers.

## Related
- [[AI Index]] — every note in one list
- [[Note Standard - AI Reference Format]] — how notes are written
- [[App Building Hub]] · [[Feature Ideas Bank]] · [[Home]] · [[Start Here]]
- [[Prompts and Tracks MOC]] — copy-paste kickoff, build and launch prompts, plus day-by-day tracks to ship a bot, Roblox game, SaaS, mobile app, indie game or desktop tool
