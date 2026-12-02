---
created: 2026-11-27
updated: 2026-12-02
verified: 2026-11-28
tags: [roblox, moc]
source: claude-chat
cssclasses: [sec-roblox]
type: moc
summary: "Map of the Roblox Development section: every note with a one-line summary, a start-here reading order, build paths for common game types, the non-negotiable code rules, and remaining gaps."
use-when: ["starting any Roblox game, tool or system", "finding the right Roblox note fast", "giving an AI assistant the reading order before it writes Roblox code"]
stack: [roblox, luau]
level: beginner
---

# Roblox Development MOC

> [!summary] TL;DR
> - 61 notes covering Luau, architecture and security, networking, data, trading, inventory and tools, building/placement, movement abilities, cross-device input, interactions (prompts, doors, pickups), badges and achievements, social features (invites, parties, friends), cameras and cutscenes, combat, character animation, procedural animation and IK, VFX (toolkit, combat recipes, weather and environment, UI motion, VFX performance), vehicles, NPCs, avatars, UI, audio, building and lighting, localisation, moderation, performance, tooling, AI-assisted development, monetisation and pricing, UGC, policy, discovery, marketing, community, live ops, trends, genre playbooks and teardowns (state as of 2026-12-02).
> - Before calling any build "done", check it against the **What great looks like** table in the matching note (added 2026-12-01 to 21 notes).
> - New to the section? Read **Client-Server Architecture → Remotes → DataStores → Game Loop Walkthrough** first.
> - Every note (except this MOC) now has a **Worked example** that builds part of the same strict, server-authoritative simulator, an **FAQ**, and **Real-world references** (expanded 2026-11-28; ~3,400–5,200 words each).
> - For copy-paste code go to [[Template - Roblox Rojo Project]], [[Cookbook - Luau and Roblox Recipes]] and [[Errors and Fixes - Roblox and Luau]].
> - Every Roblox code answer must follow the rules below (strict Luau, server authority, validated + rate-limited remotes, pcall + backoff + session-locked data, `task` library).

## Code rules for any Roblox work
1. `--!strict` on every module; shared `export type`s ([[Luau Strict Typing and the New Type Solver]]).
2. **Server-authoritative**: the client sends intent; the server computes outcomes ([[Client-Server Architecture and Remote Security]]).
3. Every remote: rate limit → validate every argument as `unknown` → check server state → act ([[Remotes and Networking Patterns]]).
4. Data: ProfileStore or a tested session lock; every DataStore call in `pcall` with backoff; save on leave/shutdown ([[DataStores, Session Locking and ProfileStore]]).
5. `task.wait/spawn/defer/delay`, never `wait/spawn/delay` ([[Luau Language Essentials]]).
6. Odds shown before any paid random purchase; PolicyService fail-closed ([[Monetisation Policy, Safety and Age Rules]]).

## Brand new to Roblox?
Start with [[Your First Roblox Game in a Weekend]] (Studio only, no extra tools), then pick a genre playbook and come back to the "Start here" list below.

## New notes (2026-11-28; expanded 2026-12-01)
Every expanded note now has a **What great looks like** quality bar, extra strict-Luau code, a second worked example, and a **Common AI mistakes** list.

**Start and grow a game**
- [[Your First Roblox Game in a Weekend]]: from installing Studio to your first 100 players, one weekend, no extra tools.
- [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]: core loop, systems, map and progression design, monetisation and build order for each genre.
- [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]]: the same playbook for four more genres, per-genre launch quality bars, round manager, data-driven battlegrounds moves with stun caps, a throttled horror monster state machine, non-text quick actions, and a Hot Potato minigame module.
- [[Making a Roblox Trend Game Fast]]: how 2025–2026 viral hits were built, trend radar, v1 scope, a 2–4 week plan, rotating stock shop, plot claiming + capped offline income, data-driven weekly content, and a "Steal a Food Truck" fairness example.
- [[Thumbnails, Icons and the Game Page]]: sizes, quality scorecard, composition recipes, a Studio photo-booth script for honest posed renders, artist/AI brief template, genre cheat sheet, live-ops thumbnail calendar, personalisation testing.
- [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]: launch timeline, short-form clips (with a 9:16 clip camera), creator outreach, Ads Manager, source attribution through D1 and first purchase, US/UK/EU disclosure rules, horror launch example.
- [[Building a Roblox Community - Groups, Discord and Update Cadence]]: communities (groups), Discord, moderation, update logs, codes, verified Experience Notifications rules (13+, 1 per user per day), and a Discord bot that posts update logs and announces them in live servers via Open Cloud.
- [[Pricing Robux Products and DevEx Maths]]: pass vs product, price bands, Managed Pricing, Creator Rewards (replaced Premium Payouts), DevEx $0.0038 / $0.0054 / $0.0035, 70% creator share confirmed, scaling packs, shop funnel analytics, a revenue CLI, tax notes for US/UK/EU.

**Systems, tools and safety**
- [[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]: complete strict-Luau modules, with odds disclosure for paid random items.
- [[Global Leaderboards with OrderedDataStore]]: budgets, period stores, log encoding, exactly-once weekly reward mailbox, live MemoryStore event boards, polished client board, speedrun (ascending) example.
- [[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]]: Assistant vs Studio MCP vs Rojo, the live MCP tool list (2026-12-01), the agent loop, a red-flag scanner, a tiny test runner, polish prompts, and an Assistant-only obby example.
- [[Free Models, Plugins and Backdoors - Staying Safe]]: how backdoors hide, scanner, quarantine script, CI red-flag scan, Secrets Store usage, incident runbook, and auditing a bought game.
- [[Common Roblox Exploits and How to Stop Them]]: exploit catalogue, strike system, time-correct movement monitor, reach helper, honeypot + economy alarm, an exploit test plan, and tower defense placement validation.
- [[Animation and VFX in Roblox]]: animation priorities and markers, IK, particles/beams/trails, pooled client VFX, camera shake + hitstop, mesh shockwave, staged egg-hatch reveal, animation LOD, horror ambience example.
- [[Places, Teleports and Server Management]]: places, `ReservedServerId` teleports with retries, a MemoryStore match roster that blocks spoofed joins, match lifecycle with timeouts, teleport loading screens, restarts, three-world simulator example.
- [[Team Create, Collaboration and Hiring Roblox Devs]]: Team Create modes, packages (ownership can't be transferred), experience ownership transfer to groups, staff access with instant revoke, Git review files, hiring, contracts, art outsourcing example.
- [[Open Cloud and External Tools for Roblox]]: API keys, data store/messaging APIs, user restrictions (bans) and Luau execution endpoints, a shared rate-limited TypeScript client, CI publish + smoke test, a stats Discord bot.

## New notes (2026-12-01)
- [[Inventory, Tools and Hotbars in Roblox]]: backpacks, Tools vs custom equip, custom hotbar, crafting, drops.
- [[Building and Placement Systems in Roblox]]: grid placement for tycoon, housing and base building, with saves.
- [[Character Movement Abilities in Roblox]]: sprint, dash, double/wall jump, slide and server-side checks.
- [[Cross-Device Input with the Input Action System in Roblox]]: one set of actions for keyboard, gamepad and touch, with rebinding.
- [[Social Features - Invites, Parties and Friends in Roblox]]: invite prompts, share links, farm-proof referral rewards, the Party API, friend bonuses, join-a-friend.
- [[Badges, Achievements and Collection Logs in Roblox]]: badges vs achievements, a retrying badge queue, data-driven achievements, titles and a pet index.
- [[Interaction Systems - ProximityPrompts, Doors, Keys and Pickups in Roblox]]: one tag-driven, server-validated interaction service for doors, chests, levers and pickups.
- [[Cutscenes and Camera Scripting in Roblox]]: a camera owner stack, top-down/side cameras, data-driven cutscenes, server-synced scenes.

## New notes (2026-12-02): animation and VFX
Goal: games that look and feel premium. Read [[Animation and VFX in Roblox]] first, then the deep dive you need.
- [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]]: rigs and the Avatar Joint Upgrade, Blender export, timing tables, priority layering, crossfade slots, speed sync, server hit timing from clip markers (`AnimationClipProvider`), Animation Graphs with `SetParameter`, a strict `AnimationSet` controller.
- [[Procedural Animation and IK in Roblox]]: frame order, a closed-form spring module, IKControl reference, look-at, foot planting, lean, first-person viewmodel sway/recoil, legged creatures and tails, ragdolls, "replicate inputs, not poses".
- [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]]: effect anatomy and timing, texture rules, emitter shapes/orientation/flipbooks and caps, curve recipes, element palettes, beams, trails, mesh and scrolling-texture effects, Highlight (255 cap), a typed `VfxFactory`.
- [[Combat and Ability VFX Recipes in Roblox]]: buffer-packed batched VFX events, attacker prediction, seeded randomness, telegraphs and projectiles synced with server time, hit tiers, slashes, impact frames, charge-ups, afterimages, damage numbers.
- [[Weather, Day-Night and Environment Effects in Roblox]]: server weather director, client-computed day/night lighting keys, rain/snow with indoor occlusion, synced lightning, wind, ambient life zones, audio crossfades.
- [[UI Animation and Juice in Roblox]]: motion tokens, tween cancellation, Styling Transitions, UI springs, roll-up counters, coin flights, reveal sequencer, chip bars, wipes, reduced motion.
- [[VFX and Animation Performance in Roblox]]: where VFX/animation cost goes, engine caps, tier budgets, adaptive `QualityManager`, `EffectBudget`, animation LOD, stress harness.

## Start here
1. [[Client-Server Architecture and Remote Security]]
2. [[Remotes and Networking Patterns]]
3. [[DataStores, Session Locking and ProfileStore]]
4. [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]]
5. [[Luau Strict Typing and the New Type Solver]]
6. [[Studio Workflow, Tooling and Testing]]
7. [[Monetisation Policy, Safety and Age Rules]]
8. [[Discovery and the Algorithm]]

## All notes

### Language
- [[Luau Language Essentials]] — modern syntax, tables, typed class pattern, task scheduler, require-by-string, buffers, native codegen, deprecated APIs, common errors; idiom quality bar, retry-with-backoff helper, owned connections per player, seeded `Random`, animated coin counter (luau.org has no 2026 posts as of 2026-12-01). Worked example: typed PetInventory + number formatting module.
- [[Luau Strict Typing and the New Type Solver]] — modes, new solver timeline (strict stays on the old solver unless `UseNewLuauTypeSolver`), type functions with the confirmed `types` library API, annotations, typing Instances/remotes, typed validators that refine `unknown`, a typed remotes module, luau-lsp settings, typing a Studio plugin. Worked example: typed Result and generics in the simulator.

### Architecture, networking & data
- [[Client-Server Architecture and Remote Security]] — trust boundary, what exploiters can do, containers, validated handler, network ownership, movement checks, service loader. Adds Hyperion/executor reality, detect-log-ban with BanAsync; example: pet/orb collection.
- [[Remotes and Networking Patterns]] — server-created remotes, `Guard` validators, token-bucket limiter, request/response, snapshot + delta replication, batching, Blink. Adds a limits table, buffer packing, handshake, batching; example: hatch request with timeout.
- [[DataStores, Session Locking and ProfileStore]] — 2026 limits, ProfileStore template, hand-rolled lock, schema migrations, receipts, ordered leaderboards, error codes. Worked example: simulator profile template, migration and receipt flow.
- [[MemoryStore and MessagingService]] — sorted maps, queues, hash maps, quotas, MessagingService limits, weekly board, matchmaking to reserved servers, announcements. Adds per-structure 100,000 RU/min cap, request-unit costs, 45-day default TTL.
- [[Frameworks and Libraries]] — Knit archived; Trove, Signal, Promise, ProfileStore, Fusion, React-Lua, Vide, Charm, jecs, Blink with usage sketches; dependency quality bar, own-vs-adopt guide, a dependency-free typed Signal and tiny client store, a roblox-ts example. Example: loader + Trove vs Knit.

### Gameplay systems
- [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] — full collect → upgrade → rebirth → hatch build with every module. The shared game every other worked example extends.
- [[Combat, Hitboxes and Server Authority]] — spatial-query/raycast hitboxes, server-validated melee, hitscan with lag compensation, knockback, Server Authority (BindToSimulation). Adds projectiles and tolerances; example: boss punch.
- [[NPCs, Pathfinding and AI Behaviour]] — PathfindingService params/limits, state-machine NPC manager, spawners, scaling to hundreds of units. Adds partial paths, PathStatus values, modifiers/links, ControllerManager; example: pets that follow and fetch coins.
- [[Vehicles and Physics Constraints]] — hinge/cylindrical/spring constraints, mover constraints, VehicleSeat, network ownership, server checks, car controller. Adds mover properties, physics stepping, ownership edge cases; example: pet mount.
- [[Avatars, Character Customisation and Layered Clothing]] — HumanoidDescription on the server, R6/R15/custom rigs, layered clothing, AvatarEditorService, saved outfits. Adds AccessoryDescription, cage rules, texture limits; example: cosmetic shop.
- [[Inventory, Tools and Hotbars in Roblox]] — item definitions vs saved instances, stacks and UUID items, Tool objects vs custom equip, custom hotbar replacing the default Backpack, atomic crafting, world drops with pickup validation, snapshot + delta replication. Second example: a Discord bot inventory in TypeScript + SQLite.
- [[Building and Placement Systems in Roblox]] — grid placement with client ghost preview, plot-relative saves, server checks (ownership, bounds, `GetPartBoundsInBox` overlap, limits, cost), load/remove/undo, per-device controls, part budgets. Second example: a web floor planner.
- [[Character Movement Abilities in Roblox]] — sprint with stamina, dash (`LinearVelocity`), double/wall jump, slide, coyote time and jump buffer, server cooldown checks and a tolerant speed/fly monitor, genre tuning tables. Second example: the same moves in Godot.
- [[Cross-Device Input with the Input Action System in Roblox]] — `InputContext`/`InputAction`/`InputBinding` API confirmed 2026-12-01, context priority and sinking for menus/build mode, touch `UIButton` bindings, rebinding saved to data, `PreferredBinding`/`PreferredInput` prompts, test matrix. Second example: browser-game input layer.
- [[Interaction Systems - ProximityPrompts, Doors, Keys and Pickups in Roblox]] — ProximityPrompt vs ClickDetector vs look-at raycast, prompt properties/events, a CollectionService tag + attribute `InteractionService` with server distance/hold/cooldown checks against fired prompts, door/key/chest/lever/pickup handlers with claim-before-grant, per-player access doors via collision groups, custom prompt UI with touch. Second example: the same framework in Godot 4.
- [[Badges, Achievements and Collection Logs in Roblox]] — BadgeService API checked 2026-12-01 (`AwardBadgeAsync`, `CheckUserBadgesAsync`/`GetUserBadgesAsync`; `AwardBadge`/`UserHasBadge` deprecated), 5 free badges per 24 h then 100 Robux, profile-first achievements with a retrying badge queue and join-time heal, legacy-badge rewards, titles, collection log with milestone claims. Second example: Discord bot achievements mirrored to roles.
- [[Social Features - Invites, Parties and Friends in Roblox]] — `PromptGameInvite` + `ExperienceInviteOptions` and notification strings, LaunchData (≤ 200 chars) read with retries, referral rewards paid on proof (new player, 10-minute stay, caps, mailbox), Party API (`PartyId`, `GetPlayersByPartyId`, `GetPartyAsync`, June 2025) for teams/spawns/teleports, capped friend bonus, join-a-friend, events RSVP. Second example: signed referral links for a web SaaS.
- [[Cutscenes and Camera Scripting in Roblox]] — client-only camera, `BindToRenderStep` priorities, a CameraController stack that always restores, top-down/side-scroller/fixed-room cameras, marker-part shot lists with Catmull-Rom paths, letterbox/subtitles/skip, `GetServerTimeNow` synced scenes with late-join seeking, reduced motion. Second example: scroll-driven Three.js intro.
- [[Trading System Walkthrough]] — same-server two-phase trades, UUID items, item locks, version token, no-yield commit, policy gating, trade logs. Worked example: pet trading added to the simulator.
- [[Admin, Moderation and Reporting Tools]] — server permissions, TextChatCommand admin, Ban API limits, text filtering, report flow, audit log, appeals. Worked example: admin panel and ban flow for the simulator.

### Animation and VFX
- [[Animation and VFX in Roblox]] — overview: priorities, markers, IK basics, particle/beam/trail tables, pooled client VFX, shake + hitstop, egg-hatch reveal.
- [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] — rigs, AJU, authoring pipeline, layering, graphs, marker-timed server hits. Examples: battlegrounds combo, simulator pet rig.
- [[Procedural Animation and IK in Roblox]] — springs, IK recipes, viewmodels, creatures, ragdolls, LOD. Examples: arena shooter, cave spider boss.
- [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]] — authoring reference with docs images and `VfxFactory`. Examples: fire sword, simulator rarity aura.
- [[Combat and Ability VFX Recipes in Roblox]] — server-authoritative VFX protocol and recipes. Examples: battlegrounds ultimate, tower defense at scale.
- [[Weather, Day-Night and Environment Effects in Roblox]] — weather and time systems. Examples: survival storm night, cosy farming seasons.
- [[UI Animation and Juice in Roblox]] — premium UI motion components. Examples: simulator HUD pass, horror diegetic UI.
- [[VFX and Animation Performance in Roblox]] — budgets, adaptive quality, profiling. Examples: 30-player battlegrounds fix, 1,000-orb simulator.

### Quality
- [[Performance, Streaming and Mobile]] — profiling tools, budgets, fixes by area, streaming rules + code, Parallel Luau, mobile checklist. `ModelStreamingMode` default corrected to Nonatomic; example: fixing pet-follow and coin drops.
- [[UI Development]] — ScreenGui settings, Scale/Offset, constraints, flex, UIScale pattern, modal manager, button juice, gamepad, simulator conventions. Worked example: egg-shop modal with odds, UIScale and gamepad selection.
- [[Localisation of Roblox Games]] — auto-translation and capture, Translator keys/params, untranslatable text, long-language layouts, testing. Worked example: localising the shop with table keys and number formatting.
- [[Audio and Sound Design on Roblox]] — Sound/SoundGroup vs wire audio API, buses, upload limits, asset privacy, music licensing, SFX code. Adds audio-change timeline; example: hatch sounds + saved volume.
- [[Building, Terrain and Lighting Workflow]] — build passes, Terrain API, MaterialVariants, Unified Lighting (LightingStyle), Atmosphere, post-effects, budgets. Example: plot claiming, day/night and a world audit.
- [[Studio Workflow, Tooling and Testing]] — Script Sync vs Rojo/Wally/Rokit, Studio MCP setup + tools, CI, Jest Lua/Lune tests, multiplayer testing. Script Sync still Beta; example: Rojo + Wally + Lune tests + CI for the simulator.
- [[Learning Resources]] — key doc pages, YouTube, communities, outdated-tutorial signs, skill-level checklist, fast track for programmers from JS/Python/C#, Lune practice script, learn-by-rebuilding exercise, 8- and 12-week plans ending in the simulator.

### Business & live ops
- [[Monetisation]] — passes, products, subscriptions, ads, DevEx $0.0038 (+42% US 18+), Managed Pricing, idempotent ProcessReceipt, price bands. Example: 2× coins pass + coin pack with idempotent receipts.
- [[Monetisation Policy, Safety and Age Rules]] — paid random item rules, PolicyService gating, odds formatter, age-banded chat, links, maturity (Restricted = 18+ age-checked). Example: live odds, PolicyService gating, free-ticket path, trading gate.
- [[UGC Item Creation and Selling]] — Jul 2026 eligibility (Plus/Premium, 2FA, ID), 80 Robux upload fee, advances, progressive splits, Limiteds, in-game avatar shop. Example: merch stand with PromptPurchase and ownership retry.
- [[Discovery and the Algorithm]] — RFY 28-day retention signals, verified page specs and thumbnail personalisation, 2026 publishing tiers and discovery, launch quality bar, server-driven first-minute guide (beam + arrow), drop diagnosis with a party-game example, launch plan, ads. Example: AnalyticsService funnel, D1/D7 by build.
- [[Analytics, Live Ops and Events]] — AnalyticsService funnel/economy/custom/progression events, dashboards, live config with `ConfigService`, Experiments, verified Experience Notification rules, current Server management restart flow, release-day runbook, timed events, promo codes, Halloween event example. Example: simulator funnel and live event.
- [[Trending Genres and Top Games 2025-2026]] — record games, Oct–Nov 2026 charts and earlier 2026 data points, trend lifecycle, idea quality bar and weighted scoring sheet, a daily trend-watch CLI, ragdoll-physics example, genre playbook table. Example: "Egg Heist" twist module.
- [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] — loops, hooks, monetisation and virality of two 2025 survival hits; run/night director code. Adds 2026 status; example: night-survival event mode.
- [[Roblox Platform Changes and Roadmap 2025-2027]] — dated timeline 2025–2026 (now including the 2026 publishing tiers, Roblox Plus, the 1,000 Robux fee and early testers), RDC 2026 roadmap, "current as of 2026-12" checklist, `ConfigService` confirmed, a CI deprecation checker. Example: a deprecation migration pass on the simulator.

## If you are building X, read A → B → C

| Building | Path |
|---|---|
| Simulator / clicker / pet game | [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] → [[Monetisation Policy, Safety and Age Rules]] → [[UI Development]] → [[UI Animation and Juice in Roblox]] → [[Analytics, Live Ops and Events]] |
| Steal-a / base-raid game | [[Trending Genres and Top Games 2025-2026]] → [[Client-Server Architecture and Remote Security]] → [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] → [[DataStores, Session Locking and ProfileStore]] |
| Farming / trading game | [[DataStores, Session Locking and ProfileStore]] → [[Trading System Walkthrough]] → [[Monetisation Policy, Safety and Age Rules]] (trading gates) → [[Analytics, Live Ops and Events]] |
| Battlegrounds / PvP fighter | [[Combat, Hitboxes and Server Authority]] → [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] → [[Combat and Ability VFX Recipes in Roblox]] → [[VFX and Animation Performance in Roblox]] |
| Shooter with matchmaking | [[Combat, Hitboxes and Server Authority]] → [[Procedural Animation and IK in Roblox]] (viewmodel, aim) → [[MemoryStore and MessagingService]] → [[Performance, Streaming and Mobile]] |
| Wave survival / tower defense | [[NPCs, Pathfinding and AI Behaviour]] → [[Combat, Hitboxes and Server Authority]] → [[Performance, Streaming and Mobile]] |
| Co-op survival / journey (Dead Rails, 99 Nights style) | [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] → [[NPCs, Pathfinding and AI Behaviour]] → [[Vehicles and Physics Constraints]] → [[Building, Terrain and Lighting Workflow]] → [[Weather, Day-Night and Environment Effects in Roblox]] |
| Racing / driving | [[Vehicles and Physics Constraints]] → [[Client-Server Architecture and Remote Security]] → [[Performance, Streaming and Mobile]] |
| Dress-up / fashion / avatar game | [[Avatars, Character Customisation and Layered Clothing]] → [[UGC Item Creation and Selling]] → [[UI Development]] |
| Roleplay / hangout | [[Monetisation Policy, Safety and Age Rules]] (chat bands) → [[Admin, Moderation and Reporting Tools]] → [[Avatars, Character Customisation and Layered Clothing]] → [[Building, Terrain and Lighting Workflow]] |
| Any game's launch | [[Discovery and the Algorithm]] → [[Localisation of Roblox Games]] → [[Analytics, Live Ops and Events]] → [[Monetisation]] |
| Setting up the project / AI agent in Studio | [[Studio Workflow, Tooling and Testing]] → [[Luau Strict Typing and the New Type Solver]] → [[Frameworks and Libraries]] |
| Fixing lag on phones | [[Performance, Streaming and Mobile]] → [[VFX and Animation Performance in Roblox]] → [[Remotes and Networking Patterns]] → [[UI Development]] |
| Trend game in 2–4 weeks | [[Making a Roblox Trend Game Fast]] → [[Common Roblox Exploits and How to Stop Them]] → [[Animation and VFX in Roblox]] → [[UI Animation and Juice in Roblox]] → [[Thumbnails, Icons and the Game Page]] |
| Horror / party / round-based game | [[Roblox Genre Playbooks - Horror, Roleplay, Battlegrounds and Party Games]] → [[Places, Teleports and Server Management]] → [[NPCs, Pathfinding and AI Behaviour]] |
| Launch and growth | [[Thumbnails, Icons and the Game Page]] → [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] → [[Building a Roblox Community - Groups, Discord and Update Cadence]] → [[Pricing Robux Products and DevEx Maths]] |
| Survival / crafting / RPG items | [[Inventory, Tools and Hotbars in Roblox]] → [[DataStores, Session Locking and ProfileStore]] → [[Trading System Walkthrough]] → [[Monetisation Policy, Safety and Age Rules]] |
| Tycoon, housing or base building | [[Building and Placement Systems in Roblox]] → [[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]] → [[Performance, Streaming and Mobile]] → [[Cross-Device Input with the Input Action System in Roblox]] |
| Parkour obby / movement shooter | [[Character Movement Abilities in Roblox]] → [[Cross-Device Input with the Input Action System in Roblox]] → [[Common Roblox Exploits and How to Stop Them]] → [[Animation and VFX in Roblox]] |
| Social / co-op / party game | [[Social Features - Invites, Parties and Friends in Roblox]] → [[Places, Teleports and Server Management]] → [[Badges, Achievements and Collection Logs in Roblox]] → [[Analytics, Live Ops and Events]] |
| Adventure, horror or exploration world | [[Interaction Systems - ProximityPrompts, Doors, Keys and Pickups in Roblox]] → [[Cutscenes and Camera Scripting in Roblox]] → [[Weather, Day-Night and Environment Effects in Roblox]] → [[Inventory, Tools and Hotbars in Roblox]] → [[NPCs, Pathfinding and AI Behaviour]] |
| Premium look and feel (any game) | [[Animation and VFX in Roblox]] → [[Roblox VFX Toolkit - Particles, Beams, Trails and Mesh Effects]] → [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] → [[UI Animation and Juice in Roblox]] → [[VFX and Animation Performance in Roblox]] |
| Creature, boss or mount animation | [[Roblox Character Animation Deep Dive - Rigs, Blending and Animation Graphs]] → [[Procedural Animation and IK in Roblox]] → [[NPCs, Pathfinding and AI Behaviour]] → [[Combat and Ability VFX Recipes in Roblox]] |
| Team, tools and outside services | [[Team Create, Collaboration and Hiring Roblox Devs]] → [[Using AI with Roblox Studio - Assistant, Studio MCP and Claude Code with Rojo]] → [[Open Cloud and External Tools for Roblox]] → [[Free Models, Plugins and Backdoors - Staying Safe]] |

## Build Kit and Reference Library
- **AI Build Kit (copy-paste):** [[Template - Roblox Rojo Project]] (full Rojo/Wally/Rokit project, CI, Lune tests), [[Cookbook - Luau and Roblox Recipes]] (signals, cleanup, remotes, DataStores), [[Errors and Fixes - Roblox and Luau]] (every DataStore error code, strict-mode errors), [[Coding Conventions - CSharp, TypeScript and Luau]].
- **Reference Library:** [[Reference Repos - Roblox and Luau]] (Rojo, ProfileStore, Blink, Zap, Fusion, Vide; Knit, Roact, Red and TestEZ are archived), [[Architecture Case Studies - Games and Roblox]] (2021 73-hour outage, network ownership and streaming), [[Postmortems - Outages, Data Loss and Bad Deploys]], [[Platform Policies and Guidelines Directory]], [[Official Documentation Directory]], [[Algorithms for Games - Movement, Space and AI]], [[Talks, Courses and Channels Worth Your Time]].
- Primary sources: https://create.roblox.com/docs (Creator Docs), https://devforum.roblox.com/c/updates/announcements/36 (announcements), https://luau.org (language).

## Related sections
- Design & psychology: [[Roblox Audience and Virality]], [[Core Loops, Progression and Rewards]], [[Retention Mechanics That Work]], [[Dark Patterns and Ethical Monetization]].
- UI: [[Roblox UI References]], [[Game Menus Inventory Shop and Onboarding]], [[Game Feel and Juice]].
- Tools & assets: [[Roblox Dev Tooling]], [[3D Modelling & Blender for Roblox]], [[Free Game Assets & Licences]].
- Gamedev general: [[Multiplayer Netcode]], [[Game Programming Patterns]], [[Physics and Collision Basics]].
- [[App Building Hub]] · [[Home]]

## Gaps / to verify later
- **Notes still missing:** none from the 2026-11-28 list (inventory, placement, movement and input notes added 2026-12-01; social features, badges/achievements, interactions and cutscenes added later on 2026-12-01). Possible next notes: in-experience avatar creation (AvatarCreationService); TextChatService chat customisation (channels, bubble styles, chat tags); BrawlDev and r/robloxgamedev specifics.
- **Open questions from the later 2026-12-01 notes:** Party API max party size and rate limits; Party Simulator beta status; max badge IDs per `CheckUserBadgesAsync`/`GetUserBadgesAsync` call and BadgeService rate limits; whether ProximityPrompt keys integrate with Input Action System rebinding; Friend Invite Reward System details.
- **Open questions from the 2026-12-01 notes:** where `InputContext`s must be parented under Server Authority (official guide uses `ReplicatedStorage/Inputs`; [[Combat, Hitboxes and Server Authority]] says Player descendants); whether mouse buttons bind via `InputBinding.KeyCode`; `InputActionLabel` release state.
- **Facts to verify:** MemoryStore sorted-map transform returning sort keys; progression event and custom-field APIs; release state of late-2026 UI features (blur, text shadows); NPC Dynamic Behavior API; icon/thumbnail specs; thumbnail A/B testing tools; old type-solver removal date after 2026; publishing advance amounts per UGC category; avatar item triangle/texture limits; Dead Rails and 99 Nights gameplay specifics.
- **Still unverified after the 2026-11-28 expansion:** BanHistoryPages fields; reliable remote payload cap; which locales get auto-translation; whether the audio API has left beta; avatar triangle budgets; `LogCustomEvent` limits; DevEx eligibility details; a May 2027 "platform-integrated chat" claim (one secondary source).
- **Confirmed 2026-12-01** (notes edited): Open Cloud Luau Execution endpoints are Stable (timeouts/limits still undocumented); Open Cloud user-restriction PATCH path, `universe.user-restriction:write` scope, 10 req/s per universe (search summary); Experience Notifications rules (13+, 30-day re-prompt, 1 per user per day, 100-visit eligibility, 200-byte launch data); MessagingService v2 `publishMessage` scope `universe-messaging-service:publish`; 70% creator share on in-game Robux sales; `ConfigService`/`ConfigSnapshot` members; `AnalyticsService:Log*` signatures (`Fire*` deprecated); `HttpService:GetSecret` returns a `Secret` usable as a header value; package ownership can't be transferred; self-serve experience ownership transfer user → group (game goes private, servers close).
- **Also confirmed 2026-12-01 (second pass):** luau.org Type Function Library API (`types.unionof`, `:properties()`, `.tag`); luau.org/typecheck now redirects to luau.org/types; luau.org/news has no 2026 posts; ProfileStore repo is MadStudioRoblox/ProfileStore (Wally package name still unconfirmed).
- **Confirmed 2026-12-02** (animation/VFX notes): Highlight cap is 255 visible (Highlighting guide; first one costs up to ~1 ms GPU on mobile); ParticleEmitter Rate cap 400/s (100 mobile), Lifetime cap 20 s, flipbook framerate ≤ 30; Animation Graphs full release 15 Jul 2026 with `AnimationTrack:SetParameter`; Styling Transitions full release 27 Jul 2026; Avatar Joint Upgrade live 26 Jan 2026 (Phase 2 default date still unconfirmed); `TweenService:SmoothDamp` exists; `GuiService.ReducedMotionEnabled` exists; `ColorGradingEffect`/`TonemapperPreset` exist.
- **Still unverified after 2026-12-02:** Avatar Joint Upgrade Phase 2 date; `Custom` flipbook layout release state; `AnimationConstraint.Transform` scripting; Animator track cap; marker/`AdjustSpeed` replication details.
- **Still unverified after 2026-12-01:** Studio MCP skills/`subagent` behaviour; Play on the Web and pre-roll ads rollout; Invite Early Testers details (secondary sources only); group → group experience transfer.
- **Confirmed 2026-11-28** (notes edited): strict projects stay on the old type solver by default (`UseNewLuauTypeSolver` to opt in; old engine through 2026); `UnreliableRemoteEvent` drops payloads over 1000 bytes; MessagingService limits (1 kB, 600 + 240 × players sent/min, 40 + 80 × servers per topic, 400 + 200 × servers game-wide, 20 + 8 × players subscriptions, 240 subscribe requests/min); AdService rewarded-video flow (`GetAdAvailabilityNowAsync`, `CreateAdRewardFromDevProductId`, `ShowRewardedVideoAdAsync`, grant in `ProcessReceipt`); Input Action Manager full release 29 Oct 2026; Restricted maturity = age-checked 18+.
