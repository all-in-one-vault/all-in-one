---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, moc]
source: claude-chat
cssclasses: [sec-apptypes]
type: moc
summary: "Map of the App Types Playbook: one build guide per kind of software (extensions, CLIs, bots, tray tools, services, system monitors, overlays, launcher/editor/stream/creative-tool plugins, Office add-ins, Steam, game-adjacent, modding and game-server tools, capture, files, clipboard, shell and Finder/Linux file-manager menus, wallpapers, PWAs, phone companions, Home Assistant integrations, AI agents/MCP servers, Mac/Linux ports), with a picker table, start order and remaining gaps."
use-when: ["picking which kind of app an idea should be", "finding the build guide for an app type", "planning a product with several shells (tray app + extension + bot)", "checking what the section doesn't cover yet"]
stack: [csharp, dotnet, typescript, nodejs, rust, windows]
level: beginner
---

# App Types Playbook MOC

> [!summary] TL;DR
> - One **build guide per kind of software**. Each gives: when to use it, stack choice, scaffold and folder layout, a full minimal working example, key APIs and permissions, packaging and store rules (fees, review), updates, monetisation, 10 feature ideas, examples to study, pitfalls, a checklist and sources (checked 2026-11). Since 2026-12-01 the non-Discord guides also carry a **What great looks like** acceptance bar, a **feature benchmark** of the best apps of that type, a **second worked example** in a different kind of project, and **Common AI mistakes**.
> - Pick the type by **where your users already are** (browser, Discord, OBS, launcher, Explorer, desktop), not by what's fun to code.
> - Common pattern: build the **engine as a UI-free library + CLI**, then add cheap **shells** (tray app, extension, plugin, bot, phone page) that reach users.
> - Host-platform plugins give fast distribution but weak monetisation; the money is usually in a **companion desktop app or service**.
> - Anything near games follows the safety line in [[Game-Adjacent Tools Build Guide]].

## Use this note when
- You have an idea and need to choose its shape, or you're about to build and want the right guide.
- Deep plumbing lives elsewhere, so this section doesn't repeat it:
  - [[Desktop App Engineering MOC]]: tray, hotkeys, packaging, signing, updates, storage.
  - [[Gaming Utility Apps MOC]]: display APIs, game detection, overlays and anti-cheat safety.
  - [[App Development MOC]]: stacks, mobile, backends, payments, app stores.
  - [[Feature Ideas Bank]]: the bigger idea list (each guide adds ideas for its own type).
  - Also: [[Selling Apps MOC]], [[Security Apps MOC]], [[App Building Hub]], [[Note Standard - AI Reference Format]].

Part of [[Home]].

---

## Start here
1. **Picking a shape?** Read the picker table below, then [[Tray Utilities and Background Helpers Build Guide]] (most Windows utilities end up this shape).
2. **Building the engine first?** [[CLI Tools Build Guide]] — then wrap it.
3. **Prototype tonight?** [[Automation Scripts and When to Graduate]].
4. **Reaching users where they are?** The extension/plugin/bot guide for that platform.
5. **Anything touching games?** [[Game-Adjacent Tools Build Guide]] before writing code.

---

## I want to build X

| I want to build... | Read this note | Main stack | Effort | AI Build Kit template |
|---|---|---|---|---|
| A Windows utility that lives in the tray (keep-awake, audio switcher, focus timer) | [[Tray Utilities and Background Helpers Build Guide]] | C# WinForms/WPF | Low–medium | [[Template - WPF Tray Utility]] |
| A command-line tool / the engine for a GUI | [[CLI Tools Build Guide]] | C# System.CommandLine 2.0, Rust clap, Node | Low | [[Template - .NET CLI Tool]] |
| A quick personal hotkey or scheduled job | [[Automation Scripts and When to Graduate]] | AutoHotkey v2, PowerShell 7 | Very low | — (see [[Cookbook - Python Automation Recipes]]) |
| Something drawn over other apps (HUD, timer, captions) | [[Overlays, Widgets and Desktop Skins Build Guide]] | WPF + Win32 styles | Medium | [[Template - WPF Tray Utility]] (host process) |
| A Windows 11 Widgets Board card or Rainmeter skin | [[Overlays, Widgets and Desktop Skins Build Guide]] | Adaptive Cards + Windows App SDK, Rainmeter INI | Medium | [[Template - WPF Tray Utility]] (host process) |
| A wallpaper changer or live wallpaper | [[Wallpaper and Desktop Customisation Apps Build Guide]] | C# + IDesktopWallpaper, WebView2 | Medium (live: high) | [[Template - WPF Tray Utility]] |
| A clipboard history or a safe "copy secret" feature | [[Clipboard Managers Build Guide]] | C# + Win32 clipboard, SQLite, DPAPI | Medium | [[Template - WPF Tray Utility]] |
| A right-click Explorer menu entry | [[Windows Shell Extensions and Context Menus Build Guide]] | Registry verbs; C++ IExplorerCommand + sparse package | Low (classic) / high (Win 11 top menu) | — (see [[Cookbook - Win32 and P-Invoke for Desktop Apps]]) |
| A screenshot, OCR or recording tool | [[Screen Capture and Recording Tools Build Guide]] | C# WGC/GDI, Windows OCR, ffmpeg | Medium–high | [[Template - WPF Tray Utility]] |
| A renamer, organiser or duplicate finder | [[File Utilities Build Guide]] | C# engine + WPF | Medium | [[Template - .NET CLI Tool]] + [[Template - WinUI 3 App]] |
| A browser extension (or a "send to my desktop app" bridge) | [[Browser Extensions Build Guide]] | MV3 JS/TS + C# native host | Low–medium | [[Template - Chrome MV3 Extension]] |
| A VS Code extension or Obsidian plugin | [[VS Code and Obsidian Plugins Build Guide]] | TypeScript + host API | Low | [[Template - VS Code Extension]] |
| A Raycast or PowerToys Command Palette command | [[Raycast and PowerToys Command Palette Extensions]] | TS + React / C# COM | Low–medium | — |
| A Stream Deck key or OBS script/plugin | [[Stream Deck and OBS Plugins Build Guide]] | TS SDK 3.x, Lua, C, obs-websocket | Low (script) – high (native) | — |
| A Discord bot | [[Discord Bots Build Guide]] | discord.js v14, Discord.Net | Low–medium | [[Template - Discord Bot]] |
| A Telegram bot or Slack app | [[Telegram and Slack Bots Build Guide]] | grammY / raw Bot API, Bolt | Low | — (structure as [[Template - Discord Bot]]) |
| A Twitch/YouTube chat bot or stream alerts | [[Streamer Tools Build Guide - Twitch and YouTube]] | Node/C# + EventSub + OBS browser source | Medium | [[Template - ASP.NET Core API]] (overlay server) |
| A Steam library, backlog or playtime tool | [[Steam Tools Build Guide]] | C# + Steam Web API + VDF | Low–medium | [[Template - .NET CLI Tool]] |
| A mod manager, save backup or launcher hub | [[Game-Adjacent Tools Build Guide]] | C# WPF | Medium | [[Template - WinUI 3 App]] |
| A mod for a single-player game, or a mod packager/uploader | [[Game Mods and Modding Tools Build Guide]] | C# BepInEx/MelonLoader + Harmony, Java Fabric/NeoForge | Low (mod) – medium (tool) | — |
| A Teams bot, WhatsApp business bot or Kick chat bot/alerts | [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]] | Teams SDK, WhatsApp Cloud API, Kick public API + ASP.NET Core | Low–medium | [[Template - ASP.NET Core API]] |
| A temperature/usage monitor, fan curve or RGB tool | [[System Monitors and Hardware Tools Build Guide]] | C# PDH + LibreHardwareMonitorLib (PawnIO) | Medium | [[Template - WPF Tray Utility]] |
| Something that runs before login or as admin for all users | [[Windows Services Build Guide]] | .NET Worker Service + sc.exe | Medium | [[Template - .NET Solution Conventions]] |
| A Figma, Blender or Roblox Studio plugin | [[Figma, Blender and Roblox Studio Plugins Build Guide]] | TypeScript / Python bpy / Luau + Rojo | Low–medium | [[Template - Roblox Rojo Project]] (Studio plugins) |
| An MCP server, Claude Code plugin or AI agent product | [[AI Agents and MCP Servers as an App Type Build Guide]] | C# ModelContextProtocol, TS SDK | Low (local MCP) – high (agent app) | — |
| A Mac or Linux version of a Windows tool | [[Mac and Linux Versions of Desktop Tools]] | Avalonia or Tauri 2 | Medium | [[Template - Tauri 2 Desktop App]] |
| An installable web app that works offline | [[Web Apps and PWAs Build Guide]] | Vite + TS + service worker | Low–medium | [[Template - Vite React SPA]] |
| A phone remote / second screen for a PC app | [[Mobile Companion Apps Build Guide]] | ASP.NET Core in the desktop app + phone web page | Low–medium | [[Template - Expo Mobile App]] / [[Template - Flutter App]] |
| An Excel, Word, Outlook or PowerPoint add-in | [[Office Add-ins Build Guide - Excel, Word and Outlook]] | TypeScript + Office.js, unified JSON manifest | Low–medium | [[Template - Vite React SPA]] (task pane UI) |
| A web panel, desktop app or Discord bot that runs a Minecraft/Valheim-style dedicated server | [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] | C# / TS + RCON, A2S, systemd/Docker | Medium | [[Template - ASP.NET Core API]] / [[Template - Discord Bot]] |
| A right-click action, badge, preview or thumbnail in macOS Finder or Linux file managers | [[Finder and Linux File Manager Extensions Build Guide]] | Swift (Finder Sync, Quick Look), nautilus-python, Dolphin service menus | Low (Linux menus) – medium (Finder Sync) | — |
| A Home Assistant integration, or PC/app sensors on a smart-home dashboard | [[Home Assistant Integrations and Smart-Home Tools Build Guide]] | Python custom integration / C# MQTT discovery | Low (MQTT) – medium (integration) | — |

Effort is for a solid v1 by one person: very low = an evening, low = a weekend, medium = 1–3 weeks, high = a month or more.

The template column points at the matching starter in [[AI Build Kit MOC]]; "—" means no template exists yet, so start from the guide's own worked example. Every Windows desktop row can also use [[Template - GitHub Actions Release Pipeline for a Windows App]] and [[Definition of Done Checklists per App Type]].

## Reference Library pointers
- Repos to study: [[Reference Repos - Windows Desktop Apps]], [[Reference Repos - Gaming Utilities and Hardware Tools]], [[Reference Repos - Developer Tools, Editors and AI Apps]], [[Reference Repos - Websites and Web Apps]], [[Reference Repos - Mobile Apps]], [[Reference Repos - Roblox and Luau]].
- Store and platform rules (fees, review, bot verification): [[Platform Policies and Guidelines Directory]].
- Official docs for every SDK named here: [[Official Documentation Directory]].
- How real products are shaped: [[Architecture Case Studies - Desktop, Editors and Security Apps]]; what goes wrong with updates: [[Postmortems - Supply Chain and Update Failures]].
- Every guide now ends with **Worked example** (a small real build), **FAQ** and **Real-world references** sections (added 2026-11-28).
- Expansion pass 2026-12-01 (all guides except the Discord set): acceptance bars, feature benchmarks, second worked examples (web/SaaS, mobile, Discord, Roblox, indie game, CLI and cross-platform builds), extra copy-paste code and AI-mistake lists.

---

## The guides (with one-line summaries)

**Runs on its own (desktop)**
- [[Tray Utilities and Background Helpers Build Guide]] — core/shell architecture, a full StayAwake tray app with settings, start-with-Windows and power events; theme-aware icons, flyout placement, actionable toasts, and a cross-platform Tauri 2 tray example.
- [[CLI Tools Build Guide]] — System.CommandLine 2.0 + Native AOT, clap, Node; subcommands, `--json`, release workflow, winget/Scoop/npm; errors with hints, script-safe prompts, cross-OS release matrix, Homebrew tap, and a SaaS CLI with device-code login and keychain tokens.
- [[Automation Scripts and When to Graduate]] — AutoHotkey v2, PowerShell 7, Task Scheduler, Power Automate; graduation signals and an AHK-to-.NET map; Espanso snippets, ShouldProcess + Pester + PSScriptAnalyzer, and a GitHub Actions scheduled Discord digest.
- [[Overlays, Widgets and Desktop Skins Build Guide]] — click-through overlays with edit mode and hide-from-capture, Rainmeter skins, Widgets Board providers; Tauri 2 cross-platform overlay, Rainmeter WebParser bridge, and an iOS WidgetKit widget.
- [[Wallpaper and Desktop Customisation Apps Build Guide]] — per-monitor wallpapers, dark/light switching, live wallpapers via WorkerW, pause rules; WebView2 live-wallpaper host, content package format, macOS/GNOME/KDE setters, and an Android live wallpaper. *(new 2026-11-28)*
- [[Clipboard Managers Build Guide]] — clipboard listener, privacy markers, encrypted history, paste-back, secret copying with auto-clear; image/HTML/file capture, fuzzy search, and a macOS menu-bar manager honouring nspasteboard markers. *(new 2026-11-28)*
- [[Screen Capture and Recording Tools Build Guide]] — WGC, GDI region picker, Windows OCR, ffmpeg recording and GPL traps; safe pixelation, presigned uploads, instant-replay segments, and a Loom-style browser recorder.
- [[File Utilities Build Guide]] — plan/preview/undo safety design, regex renamer, duplicate finder, debounced organiser; partial-hash pipeline with xxHash, verified copy, and an on-device similar-photo finder web app (dHash).
- [[Windows Shell Extensions and Context Menus Build Guide]] — registry verbs, Windows 11 `IExplorerCommand` with sparse packages, Send To, file associations; `GetState` filtering, dynamic submenus, a Rust handler, thumbnail provider, installer wiring and debugging. *(new 2026-11-28)*
- [[Windows Services Build Guide]] — when a service is right, Worker + `AddWindowsService`, sc.exe install and recovery that fires, virtual accounts, ACL'd pipe to a tray app, WiX; power/session events, Event Log + firewall setup, and the same agent as a systemd/launchd daemon. *(new 2026-11-28)*
- [[System Monitors and Hardware Tools Build Guide]] — PDH/WMI/vendor SDK/LHM source picker, WinRing0 warning and PawnIO, sensor service + tray UI, fail-safe fan curves, RGB routes; history downsampling, alert hysteresis, disk/battery health, and a Rust TUI monitor. *(new 2026-11-28)*
- [[Mac and Linux Versions of Desktop Tools]] — Avalonia/Tauri ports, menu-bar and AppIndicator trays, hotkeys incl. Wayland limits, autostart per OS, API map, packaging; notarisation from CI, Info.plist essentials, and a full Flathub submission (manifest, AppStream, desktop file). *(new 2026-11-28)*

**Lives inside another app**
- [[Browser Extensions Build Guide]] — MV3, Chrome/Edge/Firefox fees and review, Firefox data-consent key, native messaging to C#; WXT cross-browser builds, shadow-root UI, side panel, Playwright tests, and a SaaS side panel with OAuth PKCE.
- [[VS Code and Obsidian Plugins Build Guide]] — vsce/Open VSX, PAT retirement 2026-12-01 and OIDC publishing, Obsidian community directory with automated review; webview CSP, a `@luau` chat participant via the Language Model API, test-cli, web extensions, Obsidian views and Bases.
- [[Raycast and PowerToys Command Palette Extensions]] — Raycast (Windows 2.0 since 2026-08), Command Palette SDK 0.9.x via WinGet, legacy PowerToys Run; forms, Raycast AI tools, dynamic search pages, and a SaaS search extension with OAuth PKCE.
- [[Stream Deck and OBS Plugins Build Guide]] — Stream Deck SDK 3.x, Maker Console rules, OBS Lua/Python scripts, native plugins, obs-websocket v5; property inspector, SVG key images, dials, OBS frontend events, raw C# websocket client, and a Discord `/clip` bot.
- [[Office Add-ins Build Guide - Excel, Word and Outlook]] — Office.js web add-ins (VSTO/COM can't reach new Outlook or Marketplace), unified JSON manifest GA for Word/Excel/PowerPoint 2026-07-16, `context.sync` batching, Excel custom functions, Outlook Smart Alerts, NAA sign-in, Marketplace listing; an Excel formula pack for a SaaS and an Outlook-to-Discord escalation add-in. *(new 2026-12-01)*
- [[Finder and Linux File Manager Extensions Build Guide]] — Services/Quick Actions, Finder Sync (and where macOS 15/26 moved its switch), Quick Look preview/thumbnail extensions, nautilus-python API 4.0, Dolphin service menus, Nemo/Thunar actions, freedesktop thumbnailers, Flatpak limits; a SaaS "copy share link" across Mac/Linux and previews for an indie game's level files. *(new 2026-12-01)*
- [[Figma, Blender and Roblox Studio Plugins Build Guide]] — Figma sandbox + UI iframe and variables export, Blender extensions with `blender_manifest.toml`, Roblox Studio toolbar/dock/undo, Creator Store USD sales; Figma Dev Mode codegen, Blender preferences/progress, Studio theming, and a Blender batch exporter for game engines. *(new 2026-11-28)*

**Lives on a platform or the web**
- [[Discord Bots Build Guide]] — slash commands and buttons, HTTP interactions, hosting, 2026-06-10 intent change (10,000 users), verification.
  - [[Discord Bot Architecture and Scaling]] — gateway vs HTTP, registry/router, sharding and clustering, caching, rate limits, Postgres schema, hosting costs, zero-downtime deploys. *(new 2026-11-30)*
  - [[Discord Bot Security, Permissions and Abuse Prevention]] — minimal invite permissions, hierarchy checks, Ed25519, anti-raid/anti-nuke, economy exploits, GDPR/UK GDPR/CCPA, policy bans. *(new 2026-11-30)*
  - [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] — type-checked discord.js + Drizzle/Postgres + Hono OAuth dashboard: moderation, AutoMod, levels, economy, tickets, tests, Docker. *(new 2026-11-30)*
  - [[Discord Activities, User Apps and the Embedded App SDK]] — Activities in an iframe, proxy/URL Mappings, OAuth, instanceId multiplayer, user-install contexts and limits. *(new 2026-11-30)*
  - [[Discord Bot Features That Make a Great Bot]] — feature catalogue by category with real bots, effort and primitives; starter packs; what users hate. *(new 2026-11-30)*
  - [[Discord Bot Teardowns - What the Top Bots Do Right]] — 15 teardowns (MEE6 to Midjourney) with spec'd screenshots of embeds and dashboards. *(new 2026-11-30)*
  - [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] — command naming, replies and errors, Components V2, new modal components, pagination, accessibility, localisation, discord.js + discord.py code. *(new 2026-11-30)*
  - [[Discord Bot Monetisation and Growth]] — Premium Apps SKUs, fees (15%/30% + 6%), eligibility, price parity, verification, App Directory and top.gg, growth loops. *(new 2026-11-30)*
  - Deep system builds (all code type-checked or mypy-checked, services tested on embedded Postgres, 2026-12-01):
    - [[Discord Economy, Shop and Minigames System Build]] — idempotent ledger, daily streaks, taxed transfers, shop with stock and role items, coinflip and button blackjack, escrow trading, faucets vs sinks, anti-exploit table, and UK/US/EU gambling-law and Discord-policy limits. *(new 2026-12-01)*
    - [[Discord Levelling, XP and Leaderboards Build]] — MEE6 curve, DB-enforced message cooldown, anti-AFK voice XP ticker, multipliers, stacked/replaced role rewards, weekly boards, @napi-rs/canvas rank card, Redis sorted-set ranks, XP import. *(new 2026-12-01)*
    - [[Discord Ticket and Support System Build]] — private-thread or private-channel tickets (50-per-category overflow), modal forms from stored questions, claim/close/rate, transcripts and the Message Content catch, SLA stats, support hours, modmail. *(new 2026-12-01)*
    - [[Discord AI Bots - LLM Chat, Memory, Moderation and Cost Control]] — /ask and user-install context menus, mention-to-thread chat with throttled streaming, memory with summaries, per-server dollar budgets, prompt-injection defences, AI report triage to humans. *(new 2026-12-01)*
    - [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] — DAVE-required voice (2026-03-01) and the library versions that support it, @discordjs/voice queue player, Lavalink 4.2 + lavalink-client, discord.py cog, close codes, and which audio is legal to stream. *(new 2026-12-01)*
    - [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]] — discord.py 2.7.1, mypy-strict and pytest: numbered mod cases, Components V2 logs, persistent verification gate with review queue, weighted raid detector, reversible lockdown, native AutoMod setup. *(new 2026-12-01)*
    - [[Discord Bot Web Dashboard with OAuth2 Build]] — Hono + Postgres: OAuth2 with state and S256 PKCE, encrypted tokens, Manage-Server + bot-present guild filter, hardened sessions and CSRF, zod-validated settings API with optimistic locking and audit diff, role/channel pickers, premium gating, live pickup via LISTEN/NOTIFY. *(new 2026-12-01)*
    - [[Running a Large Sharded Discord Bot - Operations Runbook]] — sharding rules and large bot sharding, IDENTIFY budget and max_concurrency, discord-hybrid-sharding clusters with Prometheus metrics, rolling restarts, cache tuning, incident playbooks, costs at 10k/100k/1M servers. *(new 2026-12-01)*
- [[Telegram and Slack Bots Build Guide]] — BotFather + Bot API 10.5 (2026-11-22), grammY and raw C#, Slack Bolt + Socket Mode, 2025 non-Marketplace rate limits; Stars payments, Mini App `initData` validation, Slack OAuth installs, and a Slack async standup app. *(new 2026-11-28)*
- [[Streamer Tools Build Guide - Twitch and YouTube]] — EventSub chat bot with reconnects, bot-badge rules, local overlay server, YouTube streamList quota; alert queue with gift-bomb collapsing, safe TTS text, conduits, and a Twitch Extension with an EBS.
- [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]] — Teams SDK (Bot Framework archived), Workflows webhooks, WhatsApp Cloud API with signature check and 24 h window, Kick OAuth/chat/webhooks with RSA verification; Teams message extensions, WhatsApp interactive messages/templates, and a multi-tenant WhatsApp booking bot. *(new 2026-11-28)*
- [[AI Agents and MCP Servers as an App Type Build Guide]] — five AI product shapes, MCP Registry/MCPB/plugin distribution, paid remote MCP with keys and quotas, pricing and trust rules; a TypeScript Streamable HTTP server with annotations and structured output, a read-only Roblox Open Cloud live-ops server, and tool-use evals. *(new 2026-11-28)*
- [[Steam Tools Build Guide]] — Web API, local VDF/ACF files with a C# parser, `steam://` URLs, Sign in through Steam, selling on Steam (US$100 Direct fee confirmed); Linux/Deck/macOS paths, store data, and a TypeScript dashboard with hand-verified OpenID.
- [[Web Apps and PWAs Build Guide]] — manifest + service worker with update prompt, IndexedDB, store packaging, subscriptions; install button and iOS hint, file handlers, web push end to end, TWA via Bubblewrap, and an offline-first SaaS stand-up board.
- [[Mobile Companion Apps Build Guide]] — LAN/relay/push models, QR pairing, REST + WebSocket from a desktop app, security rules; mDNS discovery, FCM relay push, and a native Expo companion with QR pairing.
- [[Home Assistant Integrations and Smart-Home Tools Build Guide]] — custom integration vs MQTT discovery vs REST/WebSocket vs add-on; config flow with reauth, `DataUpdateCoordinator`, quality scale, HACS, webhook push, pytest; a SaaS game-stats integration and a C# gaming-PC sensor publisher over MQTT. *(new 2026-12-01)*

**Next to games (read the safety rules)**
- [[Game-Adjacent Tools Build Guide]] — the anti-cheat line, mod deployer with clean undeploy, save snapshots, legal modding routes, launcher hubs; mod-site API table, protocol handlers, conflict detection, crash-safe deploy journal, and a Modrinth modpack updater CLI.
- [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] — SteamCMD installs, hardened systemd/Docker supervision, Source RCON with a full C# client, A2S and Minecraft status queries, consistent backups, Pterodactyl/Pelican/LinuxGSM/AMP compared; a friends' Minecraft web panel and a Valheim Discord control bot. *(new 2026-12-01)*
- [[Game Mods and Modding Tools Build Guide]] — loader per engine (BepInEx, MelonLoader, Fabric, NeoForge, UE4SS), Harmony patches, Workshop/mod.io/Nexus/Thunderstore uploads, single-player-only boundary; content packs, Harmony hygiene, and making your own Godot 4 game moddable. *(new 2026-11-28)*

---

## Quick picker (by need)

| Your idea needs... | Start with |
|---|---|
| Global hotkeys, OS settings, a background presence | [[Tray Utilities and Background Helpers Build Guide]] |
| To be drawn over other apps | [[Overlays, Widgets and Desktop Skins Build Guide]] |
| To change how the desktop looks | [[Wallpaper and Desktop Customisation Apps Build Guide]] |
| To work on web pages | [[Browser Extensions Build Guide]] |
| To act on files from Explorer | [[Windows Shell Extensions and Context Menus Build Guide]] + [[File Utilities Build Guide]] |
| Reach on any device, no installer | [[Web Apps and PWAs Build Guide]] |
| A community or group feature | [[Discord Bots Build Guide]] or [[Telegram and Slack Bots Build Guide]] |
| Streamers as customers | [[Streamer Tools Build Guide - Twitch and YouTube]] and [[Stream Deck and OBS Plugins Build Guide]] |
| Power users who live on the keyboard | [[Raycast and PowerToys Command Palette Extensions]] or [[CLI Tools Build Guide]] |
| To try the idea tonight | [[Automation Scripts and When to Graduate]] |
| To handle secrets safely on the clipboard | [[Clipboard Managers Build Guide]] |
| Admin rights or work before login | [[Windows Services Build Guide]] |
| Hardware sensors, fans or RGB | [[System Monitors and Hardware Tools Build Guide]] |
| Designers, 3D artists or Roblox builders as customers | [[Figma, Blender and Roblox Studio Plugins Build Guide]] |
| AI hosts (Claude, IDEs) to drive your app | [[AI Agents and MCP Servers as an App Type Build Guide]] |
| Mac or Linux users | [[Mac and Linux Versions of Desktop Tools]] |
| To act on files in Finder, Files, Dolphin or Nemo | [[Finder and Linux File Manager Extensions Build Guide]] |
| Spreadsheet, document or email users at work | [[Office Add-ins Build Guide - Excel, Word and Outlook]] |
| Players who run their own game servers | [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] |
| Smart-home dashboards and automations | [[Home Assistant Integrations and Smart-Home Tools Build Guide]] |

## Build paths (one product, several shells)

```mermaid
flowchart LR
    Engine[Engine library + CLI] --> Tray[Tray app]
    Tray --> Ext[Browser extension<br/>native messaging]
    Tray --> Launcher[Raycast / Command Palette]
    Tray --> Deck[Stream Deck key]
    Tray --> Phone[Phone companion]
    Tray --> Shell[Explorer menu]
    Engine --> Bot[Discord / Telegram bot]
```
- **Audio-switcher tray tool:** CLI engine → tray app → Command Palette "Apply profile" → Stream Deck key → phone remote. See [[Hotkeys, Audio, Input and RGB]].
- **Notes / reading-list app:** core library → desktop app → browser extension "Save to Desktop Notes" (native messaging) → launcher quick-capture → MCP server for AI hosts. See [[Browser Extensions Build Guide]].
- **2FA authenticator:** encrypted core → desktop app → safe clipboard copy → launcher code lookup. See [[TOTP Authenticator Build Guide]].
- **Streamer product:** desktop app (EventSub + overlay server) → Stream Deck plugin → obs-websocket control → Discord clip bot.
- **File tool:** CLI → GUI with preview/undo → Explorer context menu → Finder/Nautilus/Dolphin menus ([[Finder and Linux File Manager Extensions Build Guide]]) → scheduled organiser.
- **Game-server product:** control API (RCON on loopback) → web panel → Discord bot → Home Assistant sensors for players online. See [[Game Server Admin Panels and Dedicated Server Tools Build Guide]].
- **SaaS reaching office users:** backend API → web app → Office add-in (Excel formulas, Outlook sidebar) → Teams bot. See [[Office Add-ins Build Guide - Excel, Word and Outlook]].

---

## Pitfalls across all types
- Building the shell before the engine, then rewriting it for the next shell.
- Shipping unsigned binaries (AV and SmartScreen) — see [[Code Signing and SmartScreen]].
- Embedding API keys or tokens in clients (Steam, Twitch, Discord, Telegram) — use env vars, user-supplied keys or a backend.
- Relying on undocumented Windows tricks in the paid core (WorkerW, Explorer hooks).
- Platform rule changes: each guide's **Unverified / changes fast** section lists what to re-check.

## Remaining gaps (not yet covered in this section)
- All seven gaps listed on 2026-11-28 (modding, Teams/WhatsApp/Kick, system monitors, services, Figma/Blender/Studio plugins, AI agents/MCP, Mac/Linux) now have guides.
- The three gaps listed on 2026-11-30 (Finder/Nautilus extensions, game-server panels, Office add-ins) now have guides, plus Home Assistant integrations (all added 2026-12-01).
- Discord deep-dives added 2026-12-01: economy and minigames, levelling, tickets, AI bots, music/voice under DAVE, and a discord.py moderation build. The OAuth2 dashboard deep dive and the large-bot operations runbook followed the same day.
- Possible next additions: **Google Workspace add-ons** in depth, **Shopify/e-commerce apps**, **smart-TV apps** (Android TV, tvOS, webOS), **Zapier/Make/n8n integrations**.

## Unverified / changes fast
- Every guide has its own list. The biggest moving targets as of 2026-11-28: Teams SDK naming after the Bot Framework archive, WhatsApp AI-bot policy and pricing, Kick API growth, LibreHardwareMonitor/PawnIO sensor coverage, BepInEx 6 status, Discord intent/verification rules, VS Code Marketplace auth after 2026-12-01, Command Palette SDK (pre-1.0), Raycast Windows tooling, Stream Deck SDK version and Maker Console rules, Slack non-Marketplace limits, Telegram Bot API versions (10.5 on 2026-11-22), Windows 11 shell/desktop internals.
- The session's web-search budget ran out partway; notes say which facts were checked and which are from memory.
- 2026-12-01 additions: Office unified-manifest field names, Pelican/Pterodactyl release status, Finder Sync settings location on macOS 15/26, Home Assistant API names and quality-scale details are the main items to re-check.

## Sources
- Each guide lists the pages it was based on, with what each confirmed. This MOC adds no new sources.

## Related
- [[App Building Hub]] · [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]]
- [[Desktop App Engineering MOC]] · [[Gaming Utility Apps MOC]] · [[App Development MOC]]
- [[Selling Apps MOC]] · [[Security Apps MOC]] · [[Plugin and Extension Architectures]]
- [[Home]]
