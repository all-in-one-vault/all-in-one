---
created: 2026-11-28
updated: 2026-12-01
tags: [reference-library, moc]
source: claude-chat
cssclasses: [sec-reflib]
type: moc
summary: "Real sources to learn from and cite when building: about 450 open-source repos, including Discord bot libraries and complete bots, AI/LLM apps, CLI and TUI apps, SaaS starters, sleek UI codebases, more Roblox tooling, browser extensions and multiplayer networking added 2026-12-01 (with licences and what to study), official docs and standards, platform policies, 37 architecture case studies, 111 postmortems (incl. game launches and economies, Discord bots and platform changes, shutdowns and bill shocks), 60 algorithms with papers (incl. images, audio and media), 34 UI component specs, 18 screen blueprints and a curated reading list. Every note has an AI usage guide, a worked example on a realistic project and an FAQ."
use-when: ["looking for a real, well-built example to copy a pattern from", "checking whether code from a repo can go in a paid app", "finding the official docs, RFC or store policy for something", "designing a component or screen to spec", "learning from how real products were built or broke"]
level: beginner
verified: 2026-11-28
---

# Reference Library

> [!summary] TL;DR
> - **Before inventing a pattern, find a real project that already does it well.** The Reference Repos notes list about 450 projects. For each one you get its licence, how active it is, and the exact folders worth studying.
> - **Check the licence before copying code.** MIT/Apache are fine with a notice. GPL/AGPL/SSPL/BSL and "no licence" mean study only, don't copy into a paid closed-source app.
> - **For facts, go to the source:** the Official Documentation Directory (42 technologies, which have `llms.txt` and MCP docs servers), the Standards list, and the Platform Policies.
> - **Learn from others:** 37 architecture case studies and 111 postmortems, each with "what a solo dev should take from it" and a checklist.
> - **Build UI to spec:** 34 component behaviour specs (keyboard maps, ARIA, states, WPF/WinUI and web equivalents) and 18 screen blueprints.
> - **Every note now has three working sections:** "How an AI should use this note" (when to open it, how to pick an entry, what to verify, how to cite), a "Worked example" applying it to a realistic project (tray tools, CLI tools, Discord bots, mobile and web apps, security apps, Roblox and indie games), and an FAQ.
> - **New on 2026-12-01 in every Reference Repos note and the four learning notes:** a "How to use these references (quality bar)" checklist, "Common AI mistakes when copying from reference code" (licences, archived or moved repos, outdated APIs), a second worked example in a different kind of project, and checker scripts (`repo_health.py`, `llms_check.py`, `video_check.py`).
> - Everything here was checked against live sources on 2026-11-28, with the additions re-checked on 2026-12-01, and every note lists what it couldn't confirm.

## Use this note when
- You want a real example, an authoritative link, or a proven pattern rather than advice.
- For *how to build* step by step, use [[AI Build Kit MOC]]. For *what to build and which stack*, use [[AI Reference Guide]].

## Start here
1. Building something new → the matching **Reference Repos** note → study 1–2 projects with a compatible licence.
2. Need the facts → [[Official Documentation Directory]] → [[Standards, RFCs and Specs Every App Developer Meets]].
3. About to ship → [[Platform Policies and Guidelines Directory]] → the matching **Postmortems** checklist.
4. Building UI → [[UI Component Behaviour Specs - Inputs and Selection]] / [[UI Component Behaviour Specs - Navigation, Overlays and Data]] → [[Screen Blueprints - Common App and Web Screens]].
5. Building a Discord bot, AI feature, CLI or SaaS → [[Reference Repos - Complete Discord Bots]], [[Reference Repos - AI and LLM Applications]], [[Reference Repos - CLI and TUI Apps]] or [[Reference Repos - SaaS Starters and Boilerplates]] → then [[Postmortems - Discord Bots and Platform Changes]] or [[Postmortems - Platform Shutdowns, API Pricing and Bill Shocks]] before launch.

## Reference repos to study (~450 projects)
| Note | Projects | Highlights |
|---|---|---|
| [[Reference Repos - Windows Desktop Apps]] | 30 | PowerToys, Files, ShareX, EarTrumpet, Flow Launcher, WinUI Gallery, WPF-UI, DevToys, Terminal, CsWin32, MVVM Toolkit. Added 2026-12-01: sleek GPL apps to study (QuickLook, Lively — now `lively-community/lively`, Screenbox, FluentFlyout, Wino Mail), winget-cli, Uno Platform, MahApps.Metro; WPF theme-following code; media-flyout worked example |
| [[Reference Repos - Gaming Utilities and Hardware Tools]] | 29 | LibreHardwareMonitor, OpenRGB, PresentMon, CapFrameX, nvidiaProfileInspector, OBS, Playnite, ADLX, IGCL. Added 2026-12-01: Moonlight, OpenTabletDriver (daemon + UI + device configs), Heroic, AntiMicroX; ViGEmBus (retired) and DS4Windows (archived) as dependency lessons; driver-free controller battery code |
| [[Reference Repos - Security and Password Apps]] | 34 + 12 papers | Bitwarden, Vaultwarden, KeePassXC, Aegis, Ente Auth, age, Cryptomator, Konscious, fido2-net-lib. Added 2026-12-01: zxcvbn-ts v4 (with code), SOPS, Authelia, Keycloak, libfido2, Tink (`google/tink` archived), and licence traps Passbolt (AGPL), Infisical (`ee/`), HashiCorp Vault (BUSL) |
| [[Reference Repos - Websites and Web Apps]] | 30 | Excalidraw, tldraw, shadcn/ui, Plausible, Umami, Documenso, Twenty, Cal.diy. Added 2026-12-01 sleek UI codebases: Radix Primitives, Mantine, HeroUI, Magic UI, Sonner, cmdk (now `dip/cmdk`), Vaul (unmaintained), next-forge (now `vercel/next-forge`), vercel/shop (commerce archived), Midday and Plane (AGPL); ⌘K menu code |
| [[Reference Repos - Backends and APIs]] | 31 | eShop, Aspire, Clean Architecture templates (paid-licence packages flagged), Supabase, Keygen, Lago, Meilisearch, Immich, Nakama; PocketBase archived. Added 2026-12-01: **Discord bots** — discord.js, Sapphire, Skyra, discord.py, python-discord/bot, Red (GPL), Discord.Net, DSharpPlus 5, official samples, Lavalink — plus Better Auth, Trigger.dev, Medusa; `repo_health.py` checker and a verified Hono interactions endpoint |
| [[Reference Repos - Developer Tools, Editors and AI Apps]] | 42 | VS Code, Zed, Obsidian sample plugin, Raycast, Continue, Cline, MCP servers/SDKs, Claude cookbooks, Ollama, llama.cpp, ripgrep, GitHub CLI. Added 2026-12-01: VS Code extension samples, Codex CLI, Gemini CLI, Aider, Helix, lazygit, uv, MCP Inspector and the split MCP TypeScript SDK v2 (with server code) |
| [[Reference Repos - Roblox and Luau]] | 41 + 23 templates | Rojo, ProfileStore, Fusion, Iris, Nevermore, Zap/Blink, Lune, luau-lsp. Archived: Knit, Roact, Red, TestEZ. Added 2026-12-01: lapis, Roblox-Client-Tracker (API dumps), Moonwave; Roblox deprecated-API table; obby + Discord bridge example |
| [[Reference Repos - Godot, Unity and Indie Games]] | 31 | Godot demos, GDQuest, Unity samples, Celeste's player controller (MIT code only), Mindustry, Veloren, OpenTTD. Added 2026-12-01: Maaack's Godot Game Template (complete menus), Phantom Camera, Dialogue Manager, LimboAI, Thrive (GPL), UniTask, Mirror, MonoGame, raylib; Godot credits-screen code |
| [[Reference Repos - Mobile Apps]] | 21 | Expo examples, Bluesky social-app, Ignite, Flutter samples; Immich, AppFlowy and Signal (incl. libsignal) are AGPL. Added 2026-12-01: Now in Android, Compose samples, Expensify, Mattermost, Rainbow (GPL), TCA and isowords (custom licence), Thunderbird for Android; licence-gate CI script |
| [[Reference Repos - Browser Extensions]] | 22 | **New 2026-12-01.** Chrome samples and DuckDuckGo (Apache-2.0); WXT, Plasmo, CRXJS, extension.js, Refined GitHub, Dark Reader, Vimium, Violentmonkey, Obsidian Web Clipper (MIT); MDN examples and web-ext (MPL-2.0); uBlock/uBO Lite, Privacy Badger, Ghostery, Stylus, SponsorBlock, NoScript, Bitwarden (study only); `webextension-polyfill` archived; pattern index, MV3 manifest snippets and a remote-code CI check |
| [[Reference Repos - Multiplayer and Game Networking]] | 21 | **New 2026-12-01.** GameNetworkingSockets, ENet, LiteNetLib, netcode/yojimbo (moved to `mas-bandwidth`), geckos.io, Colyseus, PartyKit, NGO + Boss Room + NetcodeSamples (Unity Companion License), FishNet (custom licence), Godot networking demos, nakama-godot, Lightyear, GGPO (dormant) and GGRS, Agones (moved to `agones-dev`), Open Match, Rivet's pivot, Quake III; prediction/reconciliation code, stack-per-genre table, bandwidth maths |
| [[Reference Repos - Complete Discord Bots]] | 24 | **New 2026-12-01.** Complete bots: YAGPDB (MIT, Go, 40+ feature packages and custom commands), modmailbot, Sir Lancebot, JMusicBot, GearBot (permissive); RoboDanny (MPL-2.0, file by file); Zeppelin (**Elastic License 2.0**), Modmail (AGPL), Discord Tickets and AtlantaBot (GPL) to study; libraries JDA, serenity + poise, twilight, hikari + lightbulb, Pycord/disnake/nextcord, Discordeno; traps: lavamusic's paid licence, archived Loritta; per-guild YAML config code |
| [[Reference Repos - AI and LLM Applications]] | 34 | **New 2026-12-01.** Vercel Chatbot and AI SDK, chat-ui, assistant-ui, CopilotKit, RAGFlow, AnythingLLM, Vane (was Perplexica), LangGraph, Pydantic AI, OpenAI Agents SDK, mem0, Docling, pgvector, Qdrant, Langfuse, promptfoo, claude-quickstarts; licence traps Dify, LobeHub, n8n, `ee/` folders, khoj (AGPL); Flowise and AutoGen archived; hybrid pgvector search SQL |
| [[Reference Repos - CLI and TUI Apps]] | 35 | **New 2026-12-01.** Parsers (clap, cobra, kong, Typer, Click, commander, citty, oclif), TUI frameworks (Ratatui 0.30, Textual 8, Rich, Ink 8, Clack, Bubbles, Huh) and apps (fzf, btop, bottom, yazi, atuin, k9s, posting, harlequin, zellij, opencode); eza (EUPL) and Crush (FSL) flagged; CLI UX rules table; Textual and Clack examples |
| [[Reference Repos - SaaS Starters and Boilerplates]] | 26 + 5 | **New 2026-12-01.** nextjs/saas-starter, ixartz SaaS-Boilerplate, BoxyHQ (SSO/SCIM), Wasp Open SaaS, Epic Stack (48 decision records), Bullet Train, cookiecutter-django, Apptension, Laravel kits, Pagoda, PlatformPlatform, ABP (LGPL); archived templates flagged; starter scorecard; idempotent Stripe webhook + entitlements code |

## Docs, standards and policies
- [[Official Documentation Directory]]: 59 technologies (added 2026-12-01: Discord bot libraries, Hono, Better Auth, Drizzle, Prisma, Supabase, Zod, TanStack, Vitest, Playwright, uv, Rojo, Wally), with docs, API reference, changelog and migration links. 26 of the 39 sites checked publish `llms.txt`, and there are 9 official MCP docs servers (Microsoft Learn MCP tool names now confirmed).
- [[Standards, RFCs and Specs Every App Developer Meets]]: about 75 standards covering HTTP, OAuth/OIDC, JWT, WebAuthn L3, TOTP, Argon2, TLS 1.3 (RFC 9846), OpenAPI 3.2.1, WCAG 2.2, SemVer, CSP, MCP, SBOM (CycloneDX 1.7 confirmed) and GDPR. Worked example: the specs a 2FA authenticator's backup API, sign-in and TOTP must follow.
- [[Platform Policies and Guidelines Directory]]: 17 platforms plus UK, EU and US regulators (Microsoft Store, winget, Apple, Google Play, Chrome Web Store, Firefox, Steam, Roblox, Discord, ICO, FTC and more), each with the rules that most often reject apps. Firefox's data-consent manifest key is now confirmed. Worked example: shipping a focus-timer tray app on the Store, winget and direct to UK, EU and US buyers.

## Learn from real products
| Note | Cases |
|---|---|
| [[Architecture Case Studies - Desktop, Editors and Security Apps]] | VS Code, Obsidian, Figma, Linear, Zed, Slack, Raycast, Windows Terminal, Arc, 1Password, Bitwarden, Signal |
| [[Architecture Case Studies - Web, Backend and SaaS]] | Shopify, Stripe, GitHub, Basecamp/HEY, Discord, Notion, Figma Postgres, Cloudflare Workers, Plausible, Tailscale, Supabase Realtime, Instagram |
| [[Architecture Case Studies - Games and Roblox]] | Roblox (2021 outage, cells, Luau, streaming), Overwatch, Valve Source, Valorant, Rocket League, Halo: Reach, Factorio, Celeste/TowerFall, Fortnite Replication Graph, Godot |
| [[Postmortems - Supply Chain and Update Failures]] | 22 incidents: CrowdStrike, SolarWinds, xz, left-pad, polyfill.io, tj-actions, Codecov Bash Uploader (added), Shai-Hulud, Notepad++ updater, axios… |
| [[Postmortems - Security Breaches in Password Managers and Auth]] | 19: LastPass, KeePass memory dump, Okta, Storm-0558, Authy, CircleCI stolen session (added), Bitwarden CLI npm (2026), Dashlane (2026)… |
| [[Postmortems - Outages, Data Loss and Bad Deploys]] | 20: Roblox 2021, GitLab 2017, GitHub 2018 split-brain failover (added), AWS S3, Facebook BGP, Cloudflare (2019–2026), Knight Capital, Atlassian, UniSuper… |
| [[Postmortems - Game Launches, Live Ops and Economy Failures]] | **New 2026-12-01.** 17: Diablo III Error 37, SimCity 2013, Fortnite 3.4M CCU postmortem, Helldivers 2 caps, Halo MCC, FFXIV, EVE boot.ini, Cyberpunk 2077, Fallout 76, New World dupes, Diablo III RMAH, Corrupted Blood, CS:GO trade holds, Monoclegate, Unity Runtime Fee, Concord, No Man's Sky; Roblox economy guard and login-queue code |
| [[Postmortems - Discord Bots and Platform Changes]] | **New 2026-12-01.** 17: privileged intents (2020), Message Content (2022-09-01), intent review (2026-06-10), Premium Apps parity, DAVE voice (2026-03-01), Rythm/Groovy, top.gg supply-chain attack, token stealers and leaks, Discord's 2025 support-vendor ID breach, Discord outages (2023-11-06 auth retry storm, 2026-03-25 voice), Cloudflare bans, IDENTIFY resets, Heroku and Glitch; invalid-request guard code |
| [[Postmortems - Platform Shutdowns, API Pricing and Bill Shocks]] | **New 2026-12-01.** 16: Netlify $104K DDoS bill, Cara's ~$96K Vercel week, S3 403 charges, AI cost spikes, Heroku, PlanetScale Hobby, Fauna, Glitch, Firebase Dynamic Links, Parse, Lemon Squeezy, Reddit/Apollo, Twitter/X API, Google Maps 2025; exit-plan template and spend-guard code |

## Algorithms (60, with papers)
- [[Algorithms for App Developers - Search, Text and Diff]]: fuzzy matching, tries, edit distance, Myers/patience diff, piece tables, BM25, tree-sitter.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]]: LRU/TinyLFU, token bucket, backoff with jitter, circuit breaker, timer wheels, Bloom filters, FastCDC, vector clocks, CRDTs.
- [[Algorithms for Games - Movement, Space and AI]]: fixed timestep, springs, steering, A*/JPS, flow fields, spatial hashing, quadtrees, SAT, noise, Poisson disc, WFC, PCG, loot tables, Glicko-2/TrueSkill.
- [[Algorithms for Images, Audio and Media]] (**new 2026-12-01**): sRGB/linear light, premultiplied alpha, resampling, quantisation, dithering, perceptual hashing (dHash/pHash/PDQ), BlurHash/ThumbHash, SSIM, nine-slice/SDF, FFT visualisers, LUFS loudness, waveform peaks, onset detection — with GPL/AGPL library traps flagged.

## UI to spec
- [[UI Component Behaviour Specs - Inputs and Selection]]: 15 components.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]]: 19 components.
- [[Screen Blueprints - Common App and Web Screens]]: 18 screens with ASCII wireframes.

## Keep learning
- [[Reading List - Books for App and Game Developers]]: 56 books and free resources (added 2026-12-01: free online books an AI can read directly, Release It!, Khorikov's unit testing book, Hacking APIs, game production books).
- [[Talks, Courses and Channels Worth Your Time]]: 27 talks, 20 courses, 32 channels; every GDC talk link confirmed via YouTube oEmbed on 2026-12-01.
- [[Blogs, Newsletters and Communities]]: 34 blogs, 11 newsletters, 16 communities (incl. the official Discord Developers, discord.js and Roblox OSS servers), postmortem collections and a checked OPML feed list.

## Pitfalls
- **Copying code without reading the licence**, especially GPL/AGPL projects and repos with no licence file.
- **Copying big-company architecture** (microservices, Kafka, sharding) into a solo app. Take the idea, scale it down.
- **Learning from archived or renamed repos.** Check the status line in each entry. On 2026-12-01 alone: cmdk, next-forge and Lively changed owners; vercel/commerce, google/tink and DS4Windows were archived; yojimbo/netcode (now `mas-bandwidth`), Agones (now `agones-dev`) and Rivet (now `rivet-dev`) moved, and `mozilla/webextension-polyfill` was found archived. Later the same day: Flowise, Microsoft AutoGen, `vercel/nextjs-subscription-payments` and `remix-run/indie-stack` were found archived, and Perplexica (now Vane), lobe-chat (now `lobehub/lobehub`), `kyb3r/modmail` (now `modmail-dev/Modmail`) and `sst/opencode` (now `anomalyco/opencode`) had moved.

## Unverified / changes fast
- Repo activity, licences and owners change. Re-check the GitHub page before relying on one. Each note lists what it couldn't confirm (e.g. PocketBase's new home, some talk details, a few policy pages that refused automated access).
- Repos added on 2026-11-28 whose commit or release dates did not show in the fetched page (CommunityToolkit/dotnet, Konscious, fido2-net-lib, ADLX, IGCL) are marked in their entries; check activity before depending on them. IGCL's licence type is not yet confirmed.

## Sources
- 2026-12-01 additions: GitHub API and repo pages (licence files, commit feeds), npm/PyPI/NuGet registries, YouTube oEmbed, direct fetches of docs and `llms.txt` files — details in each note.
- See each note. Repos were checked on GitHub (licence files, commit feeds) on 2026-11-28. Docs, standards and policies were fetched from the official sites.

## Related
- [[AI Reference Guide]] · [[AI Build Kit MOC]] · [[AI Index]] · [[App Building Hub]] · [[Home]]
