---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, moc]
source: claude-chat
cssclasses: [sec-teardowns]
type: moc
summary: "Map of the App Teardowns section: 23 notes covering 130+ popular apps, games, Roblox experiences, mobile games, browser extensions, developer platforms, messaging platforms, design tools, fintech, education apps, marketplaces and Discord bots (hooks, UI, prices, stack, what to copy), a ~315-feature bank with G/S/P/C/D fit tags, 72 UI patterns, polish recipes with code, quality bars per note, onboarding and paywall guides, and an idea scorer — every note with a steal-and-adapt worked example, FAQ and real-world references — plus build paths per app type."
use-when: ["starting any new app, tool, website or game", "finding which teardown covers a given app", "choosing what to study before building a specific kind of app", "looking up the top hook feature of a popular app"]
level: beginner
---

# App Teardowns MOC

> [!summary] TL;DR
> - **Building anything? Read [[Feature Ideas Bank]] first**, then the teardown note for your category, then [[UI Patterns That Keep Users]].
> - Every teardown uses the same block (What it is · Who uses it · Business model & price · Core loop · Hook features with psychology · Onboarding · UI look · Tech stack · What to steal · What to avoid) and opens with a comparison table, so apps can be compared directly.
> - Prices were checked on vendor pages on 2026-11-27 (Black Friday week; sale prices flagged). Unconfirmed claims are marked (gk), (3p) or **unverified**.
> - The shared spine of loved apps: **hotkey → command palette → profiles → themes**; retention = **one habit loop + one share loop + community content**; trust = **pause in fullscreen, optional account, clean uninstall**.
> - Monetise **limits, cloud, cosmetics and usage pools** — never take away a free feature users love.
> - **New (2026-12-01):** game and Roblox teardowns (Grow a Garden, Steal a Brainrot, Adopt Me!, Pet Simulator 99, Fortnite, Balatro, Wordle), Feature Ideas Bank §14 (~80 premium/sticky features tagged for games, security, productivity, consumer and **Discord bots**), and a "What great looks like" quality bar plus common AI mistakes in every note.
> - **New notes (2026-12-01):** [[Browser Extension Teardowns]] (uBO/uBOL, Dark Reader, Grammarly, SponsorBlock, Honey's affiliate scandal and Chrome's 2025 policy), [[Mobile Game Teardowns]] (Royal Match, Monopoly GO, Pokémon TCG Pocket, Clash Royale, Block Blast…), [[Developer Platform and SaaS Teardowns]] (Stripe, Vercel, Supabase, GitHub, shadcn/ui, Bruno; DX quality bar) and [[Messaging and Community Platform Teardowns]] (Slack, Telegram, WhatsApp, Signal, Reddit, Bluesky; where a community should live).
> - **More new notes (2026-12-01, second batch):** [[Design and Creative Tool Teardowns]] (Figma seats, Canva templates, Affinity free, Procreate's no-gen-AI pledge; live cursors, template remix, non-destructive layers), [[Fintech and Personal Finance App Teardowns]] (Monzo, Revolut, Wise, YNAB, Splitwise; Robinhood and Cash App regulator lessons; double-entry ledger), [[Learning and Education App Teardowns]] (Khan/Khanmigo, Anki FSRS, Quizlet, Kahoot!, Gimkit; SM-2 scheduler, live quiz room) and [[Marketplace and E-commerce Teardowns]] (Etsy, Vinted, Depop, Shopify, Gumroad, itch.io, Temu DSA fine; held-funds order machine, verified reviews, offers).

## Use this note when
- You're about to build something and want to know which apps to study.
- You want the one-line answer "what's the hook of app X?" (master table below).
- **Read instead:** general psychology in [[Retention Mechanics That Work]], [[Core Loops, Progression and Rewards]], [[Player Motivation Models]] and [[App User Preferences and Reviews]]; the build process in [[App Building Hub]].

## Start here
1. [[Feature Ideas Bank]] — pick features and a starter pack for your app type.
2. [[App Idea Evaluator]] — score the idea (0–100) before building.
3. The teardown note for your category (table below).
4. [[UI Patterns That Keep Users]] → [[Onboarding Patterns That Work]] → [[Paywalls and Upgrade Prompts in Desktop Apps]] → [[Delight and Polish Details]].

## All notes in this section

| Note | Type | One-line summary |
|---|---|---|
| [[Feature Ideas Bank]] | reference | ~315 reusable features in 14 sections (§13 = 2025–2026 apps; **§14 = ~80 premium and sticky features for games/Roblox, Discord bots, security, productivity and consumer apps**, tagged G/S/P/C/D), each with effort, fit, example app, data model, UI sketch and anti-patterns; streak-with-freeze code; starter packs per app type incl. browser extensions and CLIs |
| [[UI Patterns That Keep Users]] | reference | 72 recurring UI patterns (57–72 for games, Roblox and Discord bots) with Fluent/NN/g baseline specs, state specs, number-abbreviation and paginated-leaderboard recipes, quality bar and brand colours |
| [[App Idea Evaluator]] | checklist | 0–100 scorecard with 0–3 anchors, criteria read per product type (Roblox, Discord bot, mobile, extension, CLI, security), red flags, verdict bands, five worked examples (Discord bot, habit tracker, AI clip-maker, Roblox simulator, browser extension), a tested Python calculator, a premium-and-sticky second pass, copyable template |
| [[Onboarding Patterns That Work]] | guide | 17 first-run flows step by step, 19 patterns, ready-made flows for app types incl. beat-by-beat Roblox first 60 s, Discord bot invite → setup, browser extension and CLI (with code), onboarding quality bar |
| [[Paywalls and Upgrade Prompts in Desktop Apps]] | guide | Licence models with 2026 prices, trials, when to prompt, upgrade-sheet spec, prompt state machine, UK/EU/US price rules, prompts on Roblox (ProcessReceipt code), Discord bots, mobile, web and extensions, monetisation quality bar, decision guide |
| [[Delight and Polish Details]] | reference | Motion tokens, micro-interactions, sound, haptics, empty/loading/error/AI states, celebrations, a 12-point polish quality bar, copy-paste polish recipes (CSS/JS, Expo haptics, Roblox Luau, discord.js, WPF), polish by product type, egg-hatch and daily-claim worked examples |
| [[Productivity and Launcher Teardowns]] | teardown | Raycast, Alfred, Flow Launcher, PowerToys Command Palette, Everything, Notion, Obsidian, Linear, Arc/Dia, Zen, Things 3, Todoist, Superhuman |
| [[Gaming and Social App Teardowns]] | teardown | Discord, Steam, Medal.tv, Wallpaper Engine, Rainmeter, Lively Wallpaper; **games and Roblox experiences** (Grow a Garden, Steal a Brainrot, Adopt Me!, Pet Simulator 99, Fortnite, Balatro, Vampire Survivors, Wordle, Among Us) with Luau/JS snippets; Discord-bot cross-reference |
| [[Gaming Companion and Creator Economy Teardowns]] | teardown | NVIDIA App overlay, Xbox Game Bar widgets, Steam Deck QAM + Decky Loader; Wallpaper Engine Workshop, Rainmeter and Discord shop economies; Roblox, Fortnite UEFN and Discord-app creator economies, payout-pool code, Discord Activities and Rich Presence |
| [[Peripheral and Hardware Suite Teardowns]] | teardown | Razer Synapse 4, Logitech G HUB, Corsair iCUE, SteelSeries GG, ASUS Armoury Crate, MSI Afterburner + RTSS, SignalRGB/OpenRGB, plus challengers (Wooting, VIA/Vial, Keychron Launcher, 8BitDo) — quality bar, WebHID and foreground-watcher recipes |
| [[Creator and Streaming Tool Teardowns]] | teardown | OBS Studio, Streamlabs Desktop, Elgato Stream Deck + Marketplace, Overwolf, Descript, Opus Clip (prices checked 2026-11-28); Twitch/YouTube platform hooks, Streamer.bot, alert-widget and obs-websocket recipes, go-live companions for Discord and Roblox |
| [[Consumer and Cool App Teardowns]] | teardown | Spotify (Wrapped, daylist), Duolingo, Strava, BeReal, Arc Search, CapCut, Clipchamp, plus TikTok, Snapchat Streaks, Letterboxd, Pokémon GO, Headspace/Calm — measured retention effects, share-card recipe, consumer quality bar |
| [[Paid Utility Teardowns]] | teardown | CleanShot X/ShareX, 1Password, Bitwarden (prices confirmed 2026-11-28), Proton Pass, FancyZones/Magnet, f.lux, Lossless Scaling, Bartender/Ice, EarTrumpet, Windhawk, Ente Auth; playbook table, "worth paying for" quality bar, ECDSA offline licence recipe |
| [[Browser Extension Teardowns]] | teardown | uBlock Origin / uBO Lite, Dark Reader, Grammarly (Superhuman), Tampermonkey/Violentmonkey, SponsorBlock, Return YouTube Dislike, Momentum, Raindrop.io, OneTab; Honey cautionary tale and Chrome's 2025 affiliate policy; permission-trust quality bar; MV3 per-site toggle, badge and honest-disclosure recipes |
| [[Mobile Game Teardowns]] | teardown | Royal Match, Candy Crush, Monopoly GO, Pokémon TCG Pocket (trade-token reversal), Clash Royale, Brawl Stars, Block Blast, 4X, Subway Surfers; 2025 revenue signals, FTUE beat sheets, live-ops cadence, Unity C# event calendar |
| [[Developer Platform and SaaS Teardowns]] | teardown | Stripe, Vercel, Supabase (2026 limits/prices), GitHub, Tailwind + shadcn/ui, Postman vs Bruno, Resend, Clerk; time-to-first-success, pricing models, DX quality bar, idempotency and signed-webhook recipes |
| [[Messaging and Community Platform Teardowns]] | teardown | Slack, Telegram (Stars payments), WhatsApp, Signal, Reddit, Bluesky; where a community should live, moderation models, threads/karma SQL, Telegram Stars and Slack Bolt recipes |
| [[Design and Creative Tool Teardowns]] | teardown | Figma, Canva, Affinity by Canva, Procreate, Photopea, Blender, Aseprite — business models and 2026 prices, templates and remix, multiplayer presence, AI stances; creative-tool quality bar; Yjs live cursors, template remix SQL, non-destructive layer stack; thumbnail maker and Roblox build-mode examples |
| [[Fintech and Personal Finance App Teardowns]] | teardown | Monzo, Revolut, Wise, YNAB, Splitwise, Cash App (CFPB 2025), Robinhood (confetti settlement), Klarna — control and calm as features, UK/EU/US regulation map, money-app quality bar; double-entry ledger (SQL/TS), categorisation rules, bill-splitting; budgeting app and Discord economy examples |
| [[Learning and Education App Teardowns]] | teardown | Khan Academy + Khanmigo, Anki (FSRS), Quizlet, Kahoot!, Gimkit/Blooket, Brilliant, Photomath — learning-science table, student-data rules, edtech quality bar; SM-2 scheduler, live quiz room (ws), mastery SQL; Discord study bot and Roblox quiz-obby examples |
| [[Marketplace and E-commerce Teardowns]] | teardown | Etsy, Vinted, Depop, eBay, Shopify, Gumroad, itch.io, Amazon, Temu (DSA fine) — buyer- vs seller-fee models, cold start, marketplace law (DSA, DAC7, INFORM), quality bar; held-funds order machine, verified reviews, offers; asset marketplace and Roblox trading-post examples |
| [[AI App Teardowns]] | teardown | ChatGPT, Claude, Cursor, GitHub Copilot, Perplexity — usage-pool pricing and AI UX to copy; plus ChatGPT Atlas, Comet, NotebookLM, Gemini, Copilot on Windows and CLI agents; AI-feature quality bar, AI in bots/Roblox/mobile, streaming and discord.js recipes |

**Every note now ends with three shared blocks (added 2026-11-28):** `## Worked example` (steal-and-adapt: three hooks applied to sample projects — Discord bots, mobile habit and workout apps, web apps/SaaS, Roblox and indie games, tray tools — with a concrete UI/feature spec), `## FAQ` (6–10 quick answers) and `## Real-world references` (Reference Library notes plus official pages). Read the worked example first if you are about to build.

**Reference Library pointer.** For source code and real architectures behind these apps, go to [[Reference Library MOC]] — especially [[Reference Repos - Windows Desktop Apps]] (PowerToys, Flow Launcher, ShareX), [[Reference Repos - Gaming Utilities and Hardware Tools]] (OpenRGB, overlays), [[Reference Repos - Security and Password Apps]] (Bitwarden, KeePassXC), [[Reference Repos - Developer Tools, Editors and AI Apps]], [[Architecture Case Studies - Desktop, Editors and Security Apps]], [[Screen Blueprints - Common App and Web Screens]] and the UI component behaviour specs ([[UI Component Behaviour Specs - Navigation, Overlays and Data]], [[UI Component Behaviour Specs - Inputs and Selection]]).

Related elsewhere in the vault: [[Gaming Utility Teardowns]] (vibranceGUI, AMD Adrenalin, Process Lasso, Razer Cortex, Playnite), [[Password Manager Teardowns]], [[Indie Desktop App Case Studies]], [[Free vs Pro Feature Splits]], [[Motion and Micro-interactions]], [[UX Patterns for AI Features]].

## If you are building X, study A → B → C

| Building… | Study in this order | Then read |
|---|---|---|
| A **gaming utility** (display, audio, performance, RGB) | [[Peripheral and Hardware Suite Teardowns]] (what not to be) → [[Gaming Companion and Creator Economy Teardowns]] (NVIDIA overlay, Game Bar, Decky) → [[Paid Utility Teardowns]] (f.lux, Lossless Scaling, FancyZones toast) | [[Gaming Utility Teardowns]], [[Gaming Utility Apps MOC]] |
| A **security tool** (2FA app, file encryptor, password manager) | [[Paid Utility Teardowns]] (1Password, Bitwarden, Proton Pass) → [[Onboarding Patterns That Work]] (serious moment, import) → [[Feature Ideas Bank]] §7 | [[Password Manager Teardowns]], [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] |
| A **launcher / command palette / tray tool** | [[Productivity and Launcher Teardowns]] (Raycast → Command Palette → Flow) → [[UI Patterns That Keep Users]] patterns 1–4, 31 → [[Feature Ideas Bank]] §1 | [[Raycast and PowerToys Command Palette Extensions]], [[Tray Startup Single Instance and Hotkeys]] |
| An **overlay, FPS counter or in-game widget** | [[Gaming Companion and Creator Economy Teardowns]] (NVIDIA, Game Bar) → [[Peripheral and Hardware Suite Teardowns]] (Afterburner/RTSS) → [[Creator and Streaming Tool Teardowns]] (Overwolf) | [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| A **wallpaper, widget or desktop-skin app** | [[Gaming and Social App Teardowns]] (Wallpaper Engine → Rainmeter → Lively) → [[Gaming Companion and Creator Economy Teardowns]] (Workshop and skin economies) | [[Overlays, Widgets and Desktop Skins Build Guide]] |
| A **clip, capture or streamer tool** | [[Gaming and Social App Teardowns]] (Medal) → [[Creator and Streaming Tool Teardowns]] (OBS → Streamlabs → Stream Deck) → [[Paid Utility Teardowns]] (CleanShot/ShareX) | [[Screen Capture and Recording Tools Build Guide]], [[Stream Deck and OBS Plugins Build Guide]] |
| An **app with an AI feature** | [[AI App Teardowns]] → [[Productivity and Launcher Teardowns]] (Raycast AI, Notion AI, Linear Agent) → [[Feature Ideas Bank]] §11 | [[UX Patterns for AI Features]], [[Keys, Cost Control and Abuse Prevention for Paid Apps]] |
| A **notes / tasks / productivity app** | [[Productivity and Launcher Teardowns]] (Obsidian → Things → Todoist → Linear) → [[Onboarding Patterns That Work]] → [[Paywalls and Upgrade Prompts in Desktop Apps]] | [[Offline-first and Sync]] |
| A **consumer / "cool" app** | [[Consumer and Cool App Teardowns]] (Duolingo → Spotify → Strava) → [[Delight and Polish Details]] → [[Onboarding Patterns That Work]] | [[Retention Mechanics That Work]], [[Dark Patterns and Ethical Monetization]] |
| A **Roblox game** | [[Gaming and Social App Teardowns]] (games section: Grow a Garden, Steal a Brainrot, Adopt Me!, Pet Sim 99) → [[Feature Ideas Bank]] §14a → [[UI Patterns That Keep Users]] 57–66 → [[Delight and Polish Details]] §11.8, §14 → [[Onboarding Patterns That Work]] (first 60 s) | [[Roblox Development MOC]], [[Monetisation]], [[Roblox Audience and Virality]] |
| An **indie game** (Godot/Unity) | [[Gaming and Social App Teardowns]] (Steam Workshop, achievements) → [[Delight and Polish Details]] → [[Feature Ideas Bank]] indie-game starter pack | [[Game Engines & Gamedev MOC]], [[Publishing Indie Games]] |
| A **mobile habit or workout app** | [[Consumer and Cool App Teardowns]] (Duolingo → Strava → Spotify recap) → [[Onboarding Patterns That Work]] (try before sign-up) → [[App Idea Evaluator]] example G | [[Habit and Streak Design]], [[Mobile App Build Walkthrough with Expo]] |
| A **Discord bot** | [[Discord Bot Teardowns - What the Top Bots Do Right]] → [[Feature Ideas Bank]] §14b → [[UI Patterns That Keep Users]] 67–71 → [[Onboarding Patterns That Work]] (invite → setup) → [[Paywalls and Upgrade Prompts in Desktop Apps]] §9 → [[App Idea Evaluator]] example F | [[Discord Bots Build Guide]], [[Template - Discord Bot]] |
| A **browser extension** | [[Browser Extension Teardowns]] → [[Productivity and Launcher Teardowns]] → [[Feature Ideas Bank]] (extension starter pack) → [[Onboarding Patterns That Work]] (extension flow) | [[Browser Extensions Build Guide]], [[Template - Chrome MV3 Extension]] |
| A **mobile game** | [[Mobile Game Teardowns]] → [[Gaming and Social App Teardowns]] (Wordle, Balatro) → [[Delight and Polish Details]] → [[Feature Ideas Bank]] §14a | [[Mobile Game Trends 2025-2026]], [[Mobile Ad Monetisation]] |
| An **API, SDK, CLI or developer tool** | [[Developer Platform and SaaS Teardowns]] → [[AI App Teardowns]] (CLI agents) → [[Productivity and Launcher Teardowns]] (Linear) | [[Designing APIs and SDKs]], [[CLI Tools Build Guide]] |
| A **community, chat or forum feature** | [[Messaging and Community Platform Teardowns]] → [[Gaming and Social App Teardowns]] (Discord) → [[Discord Bot Teardowns - What the Top Bots Do Right]] | [[Community and Moderation Psychology]], [[API Styles and Realtime]] |
| A **design, drawing or editor tool** (or a build mode in a game) | [[Design and Creative Tool Teardowns]] → [[Delight and Polish Details]] → [[Feature Ideas Bank]] | [[Figma, Blender and Roblox Studio Plugins Build Guide]], [[Undo Redo and Command History]] |
| A **budgeting, wallet or anything with balances** (incl. game currency) | [[Fintech and Personal Finance App Teardowns]] → [[Paid Utility Teardowns]] (trust) → [[Marketplace and E-commerce Teardowns]] | [[Payments Backend Deep Dive - Stripe Paddle and Polar]], [[Discord Economy, Shop and Minigames System Build]] |
| A **learning, flashcard or quiz app** (or teaching inside a game/bot) | [[Learning and Education App Teardowns]] → [[Consumer and Cool App Teardowns]] (Duolingo) → [[Onboarding Patterns That Work]] | [[Habit and Streak Design]], [[Designing for Children and Teens - Developmental Psychology]] |
| A **marketplace, shop or player market** | [[Marketplace and E-commerce Teardowns]] → [[Fintech and Personal Finance App Teardowns]] (ledger) → [[Feature Ideas Bank]] | [[E-commerce Storefront, Product Page and Checkout UI References]], [[Trading System Walkthrough]] |
| A **paid utility to sell** | [[Paid Utility Teardowns]] → [[Paywalls and Upgrade Prompts in Desktop Apps]] → [[App Idea Evaluator]] | [[Pricing Models for Desktop Utilities]], [[Where to Sell Desktop Software]] |

## Master table: app → category → top hook → note

| App | Category | Top hook feature | Note |
|---|---|---|---|
| Raycast | Launcher | Extensions + clipboard history on one hotkey | [[Productivity and Launcher Teardowns]] |
| Alfred | Launcher (Mac) | Visual Workflows | [[Productivity and Launcher Teardowns]] |
| Flow Launcher | Launcher (Win) | Plugin store + Everything search | [[Productivity and Launcher Teardowns]] |
| PowerToys Command Palette | Launcher (Win) | Prefix modes + quick-access shelf + Dock | [[Productivity and Launcher Teardowns]] |
| Everything | File search | Results as you type (USN Journal) | [[Productivity and Launcher Teardowns]] |
| Notion | Workspace | Databases + template marketplace | [[Productivity and Launcher Teardowns]] |
| Obsidian | Notes | Local files + plugins + graph | [[Productivity and Launcher Teardowns]] |
| Linear | Issue tracker | Speed + keyboard + 3-variable themes | [[Productivity and Launcher Teardowns]] |
| Arc / Dia | Browser | Colour-coded Spaces; chat with tabs | [[Productivity and Launcher Teardowns]] |
| Zen | Browser | Workspaces + compact mode, open source | [[Productivity and Launcher Teardowns]] |
| Things 3 | Tasks | Today/This Evening + Magic Plus | [[Productivity and Launcher Teardowns]] |
| Todoist | Tasks | Natural-language Quick Add + Karma | [[Productivity and Launcher Teardowns]] |
| Superhuman | Email | Speed + Split Inbox | [[Productivity and Launcher Teardowns]] |
| Discord | Social/voice | Friends in voice + cosmetic identity + Orbs | [[Gaming and Social App Teardowns]] |
| Steam | Store/community | Achievements, Workshop, Replay | [[Gaming and Social App Teardowns]] |
| Medal.tv | Clipping | F8 saves the last 30 s; auto-clips | [[Gaming and Social App Teardowns]] |
| Wallpaper Engine | Wallpaper | Endless Workshop content; pause in games | [[Gaming and Social App Teardowns]] |
| Rainmeter | Desktop skins | Rice your desktop; `.rmskin` packages | [[Gaming and Social App Teardowns]] |
| Lively Wallpaper | Wallpaper | Free, no paywall, CLI | [[Gaming and Social App Teardowns]] |
| NVIDIA App | GPU companion | Alt+Z overlay, DLSS Override, Instant Replay | [[Gaming Companion and Creator Economy Teardowns]] |
| Xbox Game Bar | Overlay | Pinned click-through widgets on Win+G | [[Gaming Companion and Creator Economy Teardowns]] |
| Steam Deck + Decky Loader | Handheld plugins | Tools inside the Quick Access Menu | [[Gaming Companion and Creator Economy Teardowns]] |
| Razer Synapse 4 | Peripheral suite | Macros, Hypershift, Synapse Web | [[Peripheral and Hardware Suite Teardowns]] |
| Logitech G HUB | Peripheral suite | Auto game profiles + LIGHTSYNC | [[Peripheral and Hardware Suite Teardowns]] |
| Corsair iCUE | Peripheral suite | Whole-rig RGB + fan curves | [[Peripheral and Hardware Suite Teardowns]] |
| SteelSeries GG | Peripheral suite | Sonar audio mixer | [[Peripheral and Hardware Suite Teardowns]] |
| ASUS Armoury Crate | Hardware suite | Performance modes (cautionary tale) | [[Peripheral and Hardware Suite Teardowns]] |
| MSI Afterburner + RTSS | GPU tuning | Free OSD + profile slots, no account | [[Peripheral and Hardware Suite Teardowns]] |
| SignalRGB / OpenRGB | RGB aggregator | One app instead of five; Pro gates quantity + local API | [[Peripheral and Hardware Suite Teardowns]] |
| OBS Studio | Streaming | Scenes, Studio Mode, plugins | [[Creator and Streaming Tool Teardowns]] |
| Streamlabs Desktop | Streaming suite | Themes + alerts; Dual Output free | [[Creator and Streaming Tool Teardowns]] |
| Elgato Stream Deck | Hardware control | One key = one action; Marketplace | [[Creator and Streaming Tool Teardowns]] |
| Overwolf | In-game apps | Game-event overlays | [[Creator and Streaming Tool Teardowns]] |
| Descript | Editor | Edit video by editing text | [[Creator and Streaming Tool Teardowns]] |
| Opus Clip | AI clipping | Long video → shorts | [[Creator and Streaming Tool Teardowns]] |
| Spotify | Music | Wrapped + daylist | [[Consumer and Cool App Teardowns]] |
| Duolingo | Learning | Streak + freeze + leagues | [[Consumer and Cool App Teardowns]] |
| Strava | Fitness social | Kudos + segments | [[Consumer and Cool App Teardowns]] |
| BeReal | Photo social | Random 2-minute daily window | [[Consumer and Cool App Teardowns]] |
| Arc Search | AI browser | Pinch to Summarize | [[Consumer and Cool App Teardowns]] |
| CapCut | Video editor | Template feed | [[Consumer and Cool App Teardowns]] |
| Clipchamp | Video editor | Free 1080p, no watermark, AI captions | [[Consumer and Cool App Teardowns]] |
| CleanShot X / ShareX | Screenshots | Corner overlay; after-capture workflows | [[Paid Utility Teardowns]] |
| 1Password | Passwords | Watchtower issues list | [[Paid Utility Teardowns]] |
| Bitwarden | Passwords | Strong free tier, open source | [[Paid Utility Teardowns]] |
| Proton Pass | Passwords | Hide-my-email aliases | [[Paid Utility Teardowns]] |
| FancyZones / Magnet | Window management | Shift-drag zones + layout toast | [[Paid Utility Teardowns]] |
| f.lux | Night colour | Set and forget + disable for an hour | [[Paid Utility Teardowns]] |
| Lossless Scaling | Frame generation | "Download more FPS" for $6.99 | [[Paid Utility Teardowns]] |
| Bartender / Ice | Menu bar | Context triggers | [[Paid Utility Teardowns]] |
| ChatGPT | AI assistant | Memory, agents, cheap Go tier | [[AI App Teardowns]] |
| Claude | AI assistant | Artifacts, Claude Code, Cowork | [[AI App Teardowns]] |
| Cursor | AI code editor | Tab completion + agents | [[AI App Teardowns]] |
| GitHub Copilot | AI coding | Lives in your IDE; credits at $0.01 | [[AI App Teardowns]] |
| Perplexity | AI search | Cited answers | [[AI App Teardowns]] |
| ChatGPT Atlas | AI browser | Ask-this-page sidebar + agent mode | [[AI App Teardowns]] |
| Perplexity Comet | AI browser | Assistant that acts across tabs; free | [[AI App Teardowns]] |
| NotebookLM | AI research | Audio Overviews of your sources | [[AI App Teardowns]] |
| Claude Code / Codex CLI / Gemini CLI | Coding agents | Plan mode, checkpoints, work while away | [[AI App Teardowns]] |
| Grow a Garden | Roblox idle/farming | Real-time growth + rotating shop + weather events | [[Gaming and Social App Teardowns]] |
| Steal a Brainrot | Roblox | Protect your earners from other players | [[Gaming and Social App Teardowns]] |
| Adopt Me! / Pet Simulator 99 | Roblox pets | Nurture progression vs rarity ladder + trading | [[Gaming and Social App Teardowns]] |
| Fortnite | Battle royale + Creative | Seasons + rotating Item Shop, cosmetics only | [[Gaming and Social App Teardowns]] |
| Balatro / Vampire Survivors | Premium indie | Spectacle score tally; power ramp | [[Gaming and Social App Teardowns]] |
| Wordle | Daily puzzle | One a day + spoiler-free emoji share | [[Gaming and Social App Teardowns]] |
| TikTok | Video feed | Value with zero setup (implicit signals) | [[Consumer and Cool App Teardowns]] |
| Letterboxd | Film diary | Top-4 favourites + lists + yearly stats | [[Consumer and Cool App Teardowns]] |
| Pokémon GO | Location game | Monthly Community Days | [[Consumer and Cool App Teardowns]] |
| Twitch | Live streaming | Channel points + Hype Train | [[Creator and Streaming Tool Teardowns]] |
| Wooting / VIA web configurators | Hardware config | Configure in a browser, store on device | [[Peripheral and Hardware Suite Teardowns]] |
| uBlock Origin / uBO Lite | Browser extension | Works instantly; per-site power button | [[Browser Extension Teardowns]] |
| Dark Reader | Browser extension | Dark mode everywhere with per-site toggle | [[Browser Extension Teardowns]] |
| Grammarly | Browser extension / AI writing | Inline underline where you type | [[Browser Extension Teardowns]] |
| SponsorBlock | Browser extension | Crowdsourced auto-skip with undo | [[Browser Extension Teardowns]] |
| Honey | Coupon extension | Auto-apply coupons (cautionary: affiliate swap) | [[Browser Extension Teardowns]] |
| Royal Match | Mobile match-3 | Speed + win-streak power-ups + team help | [[Mobile Game Teardowns]] |
| Monopoly GO | Mobile board/collection | Roll multiplier + sticker albums + overlapping events | [[Mobile Game Teardowns]] |
| Pokémon TCG Pocket | Mobile card collecting | Two free packs a day + Wonder Pick | [[Mobile Game Teardowns]] |
| Clash Royale / Brawl Stars | Mobile PvP | 3-minute matches, emotes, creator codes | [[Mobile Game Teardowns]] |
| Block Blast | Hybrid-casual puzzle | One perfect mechanic + juice + instant restart | [[Mobile Game Teardowns]] |
| Stripe | Payments API | Test mode + docs with your keys | [[Developer Platform and SaaS Teardowns]] |
| Vercel | Frontend hosting | Preview deployment per PR | [[Developer Platform and SaaS Teardowns]] |
| Supabase | Postgres backend | "It's just Postgres", open source | [[Developer Platform and SaaS Teardowns]] |
| Slack | Work messaging | Channels + threads + integrations | [[Messaging and Community Platform Teardowns]] |
| Telegram | Messenger/broadcast | Channels + open bots + Stars | [[Messaging and Community Platform Teardowns]] |
| Reddit | Topic communities | Votes + threads + volunteer mods | [[Messaging and Community Platform Teardowns]] |
| Bluesky | Open social | Custom feeds + starter packs + labelers | [[Messaging and Community Platform Teardowns]] |
| Figma | Design tool | Multiplayer canvas; share = a link | [[Design and Creative Tool Teardowns]] |
| Canva | Design tool | A template for every format | [[Design and Creative Tool Teardowns]] |
| Procreate / Affinity / Blender | Creative tools | One-time price + no gen-AI / free pro tool / free open source | [[Design and Creative Tool Teardowns]] |
| Monzo / Revolut | Money apps | Instant spend notifications, Pots, freeze card | [[Fintech and Personal Finance App Teardowns]] |
| Wise | Transfers | Full fee breakdown before you pay | [[Fintech and Personal Finance App Teardowns]] |
| YNAB / Splitwise | Budgeting / splitting | A method; simplify debts | [[Fintech and Personal Finance App Teardowns]] |
| Khan Academy / Khanmigo | Learning | Mastery levels; Socratic AI tutor | [[Learning and Education App Teardowns]] |
| Anki / Quizlet | Flashcards | Due-today queue (FSRS); user-made sets | [[Learning and Education App Teardowns]] |
| Kahoot! / Gimkit | Classroom quiz | PIN join; one question set, many game modes | [[Learning and Education App Teardowns]] |
| Etsy | Marketplace | Unique items + favourites | [[Marketplace and E-commerce Teardowns]] |
| Vinted / Depop | Resale marketplace | Zero seller fees; buyer pays for protection | [[Marketplace and E-commerce Teardowns]] |
| Gumroad / itch.io | Digital goods | Sell with a link; creator-set revenue share | [[Marketplace and E-commerce Teardowns]] |
| MEE6, Carl-bot, Dank Memer, Pokétwo, Ticket Tool | Discord bots | Levels, roles, personality, spawns, tickets | [[Discord Bot Teardowns - What the Top Bots Do Right]] |

## Key takeaways
- Every loved power-user app shares a spine: **hotkey → command palette → profiles → themes**.
- Retention comes from **one habit loop + one share loop + community content**.
- **Time to wow** decides reviews: reach the activation event in session one (and inside Steam's 2-hour refund window).
- Always-on tools must earn **trust**: pause in fullscreen, optional account, minimal permissions, clean uninstall, published idle numbers.
- Monetise **limits, cloud, cosmetics and usage**; grandfather users when prices change.

## Pitfalls
- Reading one teardown and copying one app wholesale — combine patterns from several and check [[Dark Patterns and Ethical Monetization]].
- Quoting prices without checking the date — AI and security prices moved several times in 2026.
- Treating (gk) claims as verified — check before relying on them.

## Unverified / changes fast
Added 2026-12-01 (second batch): Figma, Canva, YNAB, Quizlet, Kahoot!, Etsy, Gumroad and Shopify prices are from 2026 third-party guides; Vinted/Depop seller-fee removals, Revolut customer numbers, Robinhood and Cash App enforcement, Khanmigo teacher access and the Temu DSA fine were checked on official or primary-coverage pages; Brilliant price, Photopea/Aseprite prices, itch.io default share and several regulation details are **unverified**.
Added 2026-12-01 (new notes): Vercel and Supabase limits/prices were checked on official pages; mobile game revenue figures are third-party estimates; Grammarly/Superhuman prices, Honey lawsuit outcomes, Dark Reader/Momentum/Raindrop prices, Resend/Clerk tiers and Telegram MAU are **unverified**.
Added 2026-12-01: game, Roblox and consumer additions are mostly general knowledge (gk); Grow a Garden and Steal a Brainrot player peaks are third-party tracker figures. New code blocks are marked "Not run" except the App Idea Evaluator calculator (run 2026-12-01).
Each note has its own section. Re-checked on 2026-11-28: Descript and Opus Clip prices, SignalRGB Free vs Pro features (price not shown), Bitwarden prices (confirmed). Feature Ideas Bank section 13 and the "2025–2026" tables in the AI and Consumer notes are general knowledge, marked **unverified**. Biggest gaps: Medal Premium price, Alfred Powerpack price, Perplexity prices, ChatGPT Pro tiers, Bitwarden 2026 prices (third-party), vendor-suite complaints (general knowledge), Overwolf business details.
Categories not yet torn down (as of 2026-12-01): health and fitness trackers (MyFitnessPal, Oura, Apple Fitness), travel, maps and ride-hailing, dating apps, food delivery, video streaming services, smart-home apps, VPN and antivirus consumer security apps.

## Sources
See the Sources section of each linked note. Vendor pages were checked on 2026-11-27; a few were re-checked on 2026-11-28 (descript.com/pricing, opus.pro/pricing, signalrgb.com/pro, bitwarden.com/pricing).

## Related
- [[App Building Hub]] · [[Home]]
- [[Reference Library MOC]] — repos, case studies and specs behind the teardowns
- [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek Game and Roblox UI References]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Mobile App UI References]] · [[Sleek Desktop App UI References]] · [[Sleek Landing Page and Marketing Site References]]
- [[Player & User Psychology MOC]] · [[UI Design MOC]] · [[UI References MOC]] · [[Gaming Utility Apps MOC]] · [[Security Apps MOC]] · [[Selling Apps MOC]] · [[AI-Powered Apps MOC]] · [[App Types Playbook MOC]]
