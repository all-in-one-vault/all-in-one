---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, moc]
source: claude-chat
cssclasses: [sec-gamedev]
type: moc
summary: "Map of the Game Engines & Gamedev section: 35 notes (expanded 2026-12-01 with quality bars, second worked examples and common AI mistakes) covering engine choice (Godot, Unity, Unreal and others), core programming (patterns, maths, physics, AI, procgen, saves, netcode, inventory and crafting, stats/buffs/abilities, modding), a turn-based tactics walkthrough, accessibility implementation, Steamworks integration, content (tilemaps and level design, dialogue), presentation (animation, cameras, shaders, audio, UI, game feel, performance), localisation, build-alongs in three engines, and shipping (testing, Steam, monetisation, consoles, marketing, scope), with start-here order and build paths."
use-when: ["starting any standalone (non-Roblox) game project", "finding which gamedev note answers a question", "planning the reading order for a specific kind of game", "checking quick numbers such as engine fees, Steam fees, discount rules, sale and Next Fest dates"]
stack: [godot, unity, unreal, steam]
level: beginner
verified: 2026-11-28
---

# Game Engines & Gamedev MOC

Map of content for making standalone games (late 2026), for readers starting from scratch or coming from Roblox/Luau, web JavaScript/TypeScript, Python, C#/.NET or C++ ([[Game Engine Picker]] has an "If you come from X" table). Start with the engine picker, do one crash course and the Godot walkthrough, learn the core patterns, then use the shipping notes. Related sections: [[Roblox Development MOC]], [[UI Design MOC]], [[Player & User Psychology MOC]], and [[Game Feel and Juice]].

> [!summary] TL;DR
> - **Start here**: [[Game Engine Picker]] → [[Godot 4 Crash Course]] (or [[Unity 6 Crash Course]]) → [[Build a Small Game Start to Finish in Godot]] → [[Scope Control and Game Jams]].
> - Suggested default stack for a solo developer or small team: **Godot 4.7 (4.7.2) with typed GDScript**, 2D or stylised 3D, PC + web first, Steam later. Unity users: **6.3 LTS** to ship (6.6 current, 6.7 LTS in beta).
> - Since 2026-12-01 every note has a **What great looks like** checklist an AI can verify its output against, a **second worked example** in a different kind of project (mobile, web, Roblox, Discord bot, desktop tool, CLI), and a **Common AI mistakes** table.
> - Every note follows [[Note Standard - AI Reference Format]]: TL;DR, use-when, code (marked "Not run — check before use."), pitfalls, unverified list, sources.
> - Fast-changing facts (engine versions, fees, Next Fest dates) were checked 2026-11-27/28; the session's web-search budget ran out partway, so later notes rely more on engine knowledge and say so.
> - Since 2026-11-28 every note also has a **Worked example** (most build a piece of the Orb Rush demo game), an **FAQ** and **Real-world references**.

## Start here (in order)
1. [[Game Engine Picker]] — choose the engine; licence and fee tables.
2. [[Godot 4 Crash Course]] — or [[Unity 6 Crash Course]] / [[Unreal Engine 5 Overview]] for the engine you picked.
3. [[Build a Small Game Start to Finish in Godot]] — finish one tiny game end to end.
4. [[Game Programming Patterns]] and [[Game Maths Essentials]] — the core toolkit.
5. [[Scope Control and Game Jams]] — enter a jam, then size your first commercial game.
6. [[Publishing Indie Games]] and [[Marketing an Indie Game]] — Steam page early, post weekly.

## All notes

### Choose and learn an engine
- [[Game Engine Picker]]: Godot 4.7 (4.8 in beta), Unity 6.6 (6.7 LTS in beta), Unreal 5.8, GameMaker (GMRT free commercial from 2027-01-01), Bevy 0.19, MonoGame 3.8.5, Defold, Stride, LÖVE, Phaser and PlayCanvas, with licences, fees, platform reach and a decision guide, an engine decision record template and a browser-game engine comparison (Phaser vs Godot vs Unity vs PlayCanvas).
- [[Godot 4 Crash Course]]: what changed 4.0→4.7, nodes and scenes, typed GDScript vs C#, signals, Resources, tweens, scene switching, physics interpolation, debugging, export and CI, plus a game-flow state machine with threaded loading, a juice autoload, GDScript gotchas and a Godot desktop-tool example.
- [[Unity 6 Crash Course]]: pricing and Runtime Fee history, versions (6.3 LTS, 6.6 current, 6.7 LTS beta), Input System controller, ScriptableObjects, `Awaitable`, scene loading, URP, Addressables, builds, a game-flow state machine with pause, a dependency-free juice kit, play-mode reload gotchas, per-platform build settings and a portrait mobile example.
- [[Unreal Engine 5 Overview]]: royalty terms with worked examples, 5.0→5.8 history (5.8 last planned major UE5), Blueprints vs C++, Enhanced Input with player remapping, SaveGame and graphics settings, sound classes and mixes, Steam Deck budgets, replication, packaging and a non-game configurator example.

### Core programming
- [[Game Programming Patterns]]: game loop and fixed timestep (incl. MonoGame), state machines, Command (undo/replays), pooling, event bus, service locator, components, ECS, data-driven design, seeded RNG, saves, layer dependency rules, a MultiMesh bullet manager and undo/redo for a level editor.
- [[Game Maths Essentials]]: vectors, dot/cross, aiming, frame-rate-independent smoothing, springs, quaternions, spaces, easing, Bezier curves, camera follow and trauma shake, intersection tests, balance maths (probability, DPS/TTK, armour, XP curves) and a Discord levelling-bot curve.
- [[Physics and Collision Basics]]: body types, 2D/3D/top-down controllers, layers and masks, hitboxes/hurtboxes, platforms, jump maths, bug table, spatial hash, Jolt default in Godot 4.6, a complete state-machine platformer controller with feel tuning tables, knockback/i-frame numbers and Roblox server movement checks.
- [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]: perception, FSM/HFSM, behaviour tree and utility AI code, steering, grid A*, Godot/Unity navigation, fairness numbers, enemy archetypes, a complete Unity NavMesh enemy and a Roblox pathfinding NPC.
- [[Procedural Generation Recipes]]: seeds and RNG streams, noise terrain and biomes, caves, BSP dungeons, room templates, an Isaac-style floor plan, Poisson-disk, loot tables, WFC, validation, chunks, roguelite run pacing and a .NET seed-farm CLI.
- [[Save Systems and Settings Menus]]: save models, atomic writes and backups, migrations, slots/autosave, Steam Cloud, safe formats, settings menus, a full input-remapping manager (Godot) and conflict-aware rebinding (Unity), save UX and a .NET save-validator CLI.
- [[Inventory, Items and Crafting Systems in Godot and Unity]]: item defs vs instances, slot/weight/grid model guide, pure-logic inventory with events (GDScript and C#), equipment modifiers, atomic and timed crafting, drag-and-drop with gamepad support, save by IDs, Unity tests, and a Python CLI that finds crafting-economy exploits.
- [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]]: base + flat × (1 + additive %) × multiplicative % formula, source-tagged modifiers with dirty caching, effects with stacking rules and ticks, tags for stun/immunity, a damage pipeline, abilities with costs/cooldowns/charges/cast times (GDScript and C#), an Unreal GAS map, and timestamp-based buffs in a Discord bot.
- [[Modding Support and Steam Workshop in Your Own Game]]: five levels of mod support, manifest/load order/patch merging, Godot packs, Unity Addressables catalogs (IL2CPP limits), Lua sandbox, Steam Workshop setup and ISteamUGC upload/install (Steamworks.NET, GodotSteam), mod.io, safe mode, legal items, and a .NET desktop plugin host.
- [[Multiplayer Netcode]]: topologies, authority, prediction/reconciliation, interpolation, lag compensation, rollback, and code for Godot, NGO, Mirror, FishNet and Steam lobbies, tick-rate/latency targets per genre, lobby UX and a Node.js WebSocket room server.

### Content and levels
- [[Tilemaps and Level Design Workflow]]: Godot `TileMapLayer`/TileSet, Unity Rule Tiles, LDtk and Tiled, greyboxing and metrics gyms, level design principles, **difficulty design with numbers** (fail-rate targets, checkpoint spacing, curve shapes, assist options), a death-heatmap logger and a mobile puzzle level-curve example.
- [[Dialogue and Narrative Tools]]: Ink, Yarn Spinner 3, Dialogue Manager and Dialogic 2, branching structures, dialogue state and saves, localisation, reading-speed numbers, a data-driven quest system, Yarn commands in C# and an Ink story in a Discord bot.

### Presentation
- [[Animation in Engines]]: AnimationPlayer/AnimationTree, Unity Animator, blend spaces, layers, root motion, Godot 4.6 IK framework, Unity IK and Animation Rigging, 2D skeletal animation, attack frame data and cancel windows, procedural lean/squash and a Rive mascot for mobile UI.
- [[Camera Systems]]: 2D camera windows, platform snapping and room limits, third-person rigs with lock-on, group framing, starting numbers per genre, a priority-based camera director, Cinemachine 3, Phantom Camera, Unreal spring arm, shake rules, split screen, accessibility and a Roblox over-the-shoulder camera.
- [[Shaders and VFX Basics]]: pipeline, node graphs, Godot and URP HLSL code (flash, dissolve, outline, sway, toon, palette swap, screen effects), porting table, particles, VFX recipe cards and budgets, a damage vignette, post, shader-compile stutter and a WebGL landing-page hero shader.
- [[Audio in Games]]: engine audio vs FMOD (indie under $600k budget) and Wwise (indie up to $250k), buses and dB, variation, data-driven sound events, a starting mix table, layering craft, crossfades, adaptive music, footsteps, loudness, licensing traps and mobile audio sessions and haptics.
- [[Game UI Implementation in Engines]]: Godot Controls, uGUI vs UI Toolkit, UMG/CommonUI, scaling and safe areas, pause menus, screen stacks, controller glyphs, world-space health bars and damage numbers, a measurable UI polish bar, UI motion recipes and the same screen stack in Roblox Luau. Visual targets: [[Sleek Game and Roblox UI References]].
- [[Game Feel Implementation in Godot, Unity and Unreal]]: one feedback director with named recipes (hit-stop, trauma shake, zoom punch, squash, flash, pitch variance, rumble) in all three engines, timing table per event, input buffering, accessibility settings and a web-app feedback example.
- [[Game Accessibility Implementation in Godot, Unity and Unreal]]: one settings model per engine, subtitles/captions queue, text and UI scale, colour-blind design + palettes + a simulation shader, shake/flash/motion settings, hold-to-toggle, assists, visual sound cues, screen readers (Godot 4.5+ AccessKit, Unity 6.3 desktop AssistiveSupport, Unreal Slate) and TTS, guideline sets and US/UK/EU notes, and a browser-game settings layer.
- [[Game Localisation Pipeline in Godot, Unity and Unreal]]: keys and context, language choice and cost model, Godot tr/tr_n and pseudolocalisation, Unity Localization 1.5 Smart Strings, Unreal LOCTEXT and plurals, CJK/RTL fonts, voice and images, LQA, Steam language detection, and a Python pseudo-localiser/missing-key CLI.
- [[Performance and Profiling in Engines]]: frame budgets, CPU vs GPU, Godot/Unity/Unreal profilers, external tools, hidden allocations, time slicing, memory, quality settings, debug overlay, **per-platform budget sheets** (PC, Steam Deck, Switch-class, mobile, web, VR), frame-time percentile recorders with a CI gate, and a Discord Activity web budget example.

### Build it
- [[Build a Small Game Start to Finish in Godot]]: "Orb Rush", a complete top-down arena game with every script, juice pass, export and itch.io upload on a 7-evening plan, plus a ship checklist, a sawtooth difficulty curve with run-length targets, a playtest round, pick-1-of-3 upgrades and a mobile touch-controls port.
- [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]]: pure battle model + event log the view animates, Dijkstra move ranges and paths, supercover line of sight and cover, visible hit chance, overwatch, utility-scoring enemy AI, seeded RNG for saves and replays, tactics UI checklist, and an async-multiplayer validation server in TypeScript.
- [[Orb Rush in Unity 6 and Unreal 5]]: the same game rebuilt in Unity 6 and UE5, with an engine comparison table, a cross-engine parity checklist and a server-authoritative Roblox version.

### Shipping and growing
- [[Game Testing and QA]]: GUT 9.6.1 and gdUnit4 6.2.3 (now `godot-gdunit-labs`), Unity Test Framework, Unreal automation, headless smoke tests, seeds and replays, playtest script, opt-in balance telemetry, F8 bug-report zip, pre-release QA matrix, a monkey/soak bot, Steam Playtest and survey questions, and Playwright smoke tests for web builds.
- [[Monetisation for Premium PC Games]]: base pricing, Steam launch discount and 30-day cooldown rules, regional pricing, 2026–2027 sale calendar, DLC/expansions/soundtrack/supporter packs, bundles and keys, other stores (Epic 0% on the first $1M per app per year), Early Access pricing, first-year revenue shape, net revenue model, DLC ownership code and direct sales through a merchant of record.
- [[Console Porting Deep Dive]]: ID@Xbox, Nintendo Developer Portal and PlayStation Partners entry, engine paths (Godot via porting partners), public-level cert themes, ratings, deal types, rough costs, a platform-services abstraction, public platform conventions (confirm buttons, glyphs), a port-readiness score and an Apple-platforms rehearsal (public info only).
- [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]: SDK 1.65 and wrappers (GodotSteam, Steamworks.NET, Facepunch, Unreal OSS), a platform-services interface with a Null fallback, achievements/stats (RequestCurrentStats deprecated, StoreStats rate limit), leaderboards (10 uploads per 10 minutes), rich presence (30 keys, localisation tokens), Auto-Cloud vs Remote Storage, overlay and Deck helpers, and a Discord weekly-leaderboard poster.
- [[Publishing Indie Games]]: Steam Direct, Steamworks and SteamPipe uploads, store assets, Next Fest dates (Feb and June 2027), Valve review stages, Steam Deck Verified criteria, EU/UK/US compliance items, pricing, Early Access, itch.io, Epic, console basics, mobile fees and selling a desktop tool on Steam.
- [[Marketing an Indie Game]]: hook testing, channels, case studies, Next Fest benchmarks, wishlist-to-sales rules of thumb, trailer/capsule recipes, streamer and press outreach, weekly routine, press kit contents, key-scam defence, a launch-week runbook and a mobile soft-launch plan.
- [[Scope Control and Game Jams]]: jam playbook (hour-by-hour plan, jam kit code, submission checklist), project sizing, content maths, find-the-fun tests, vertical slice definition, feature cost matrix and flags, milestones, kill/pivot criteria and a two-week Roblox scope plan.

## Worked examples: a shared walkthrough game plus varied projects

Each note has two kinds of example. The first `## Worked example` adds one piece to **Orb Rush**, the small top-down arena game from [[Build a Small Game Start to Finish in Godot]], so a reader who follows the walkthrough can build one game across the section. The **second worked example** in each note (added 2026-12-01) uses a different kind of project, so no single game shapes the advice:

| Project type | Second worked examples |
|---|---|
| Mobile app or game | [[Unity 6 Crash Course]] (portrait arcade), [[Audio in Games]] (audio session, haptics), [[Build a Small Game Start to Finish in Godot]] (touch controls), [[Tilemaps and Level Design Workflow]] (puzzle level curve), [[Marketing an Indie Game]] (soft launch), [[Console Porting Deep Dive]] (Apple platforms), [[Animation in Engines]] (Rive mascot) |
| Web / browser | [[Game Accessibility Implementation in Godot, Unity and Unreal]] (browser-game settings), [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]] (async move-validation server), [[Game Feel Implementation in Godot, Unity and Unreal]] (web-app feedback), [[Performance and Profiling in Engines]] (Discord Activity budgets), [[Game Engine Picker]] (Phaser vs Godot vs Unity), [[Shaders and VFX Basics]] (landing-page shader), [[Game Testing and QA]] (Playwright smoke test), [[Multiplayer Netcode]] (WebSocket room server), [[Monetisation for Premium PC Games]] (direct sales) |
| Roblox | [[Game UI Implementation in Engines]] (screen stack), [[Scope Control and Game Jams]] (two-week plan), [[Physics and Collision Basics]] (server movement checks), [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] (pathfinding NPC), [[Camera Systems]] (shoulder camera), [[Orb Rush in Unity 6 and Unreal 5]] (Roblox port) |
| Discord bot | [[Dialogue and Narrative Tools]] (Ink story bot), [[Game Maths Essentials]] (levelling curve), [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] (timestamp buffs), [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]] (weekly leaderboard post) |
| Desktop tool | [[Modding Support and Steam Workshop in Your Own Game]] (.NET plugin host), [[Unreal Engine 5 Overview]] (product configurator), [[Godot 4 Crash Course]] (sprite-sheet packer), [[Game Programming Patterns]] (level-editor undo/redo), [[Publishing Indie Games]] (a tool on Steam) |
| CLI | [[Save Systems and Settings Menus]] (save validator), [[Procedural Generation Recipes]] (seed farm), [[Game Localisation Pipeline in Godot, Unity and Unreal]] (pseudo-localiser and key checker), [[Inventory, Items and Crafting Systems in Godot and Unity]] (economy checker) |

The Orb Rush thread, note by note:

| Note | What its worked example builds |
|---|---|
| [[Game Engine Picker]] | The same 60-minute prototype in Godot 4.7 and Unity 6.3 LTS, with a score sheet |
| [[Godot 4 Crash Course]] | Data-driven enemy types as a custom `Resource`, a dasher state machine, reading the Resource from C# |
| [[Unity 6 Crash Course]] | Spawner with a ScriptableObject difficulty curve, `ObjectPool<T>` and `Awaitable` |
| [[Unreal Engine 5 Overview]] | Score and combo as a `UTickableWorldSubsystem` exposed to Blueprints |
| [[Build a Small Game Start to Finish in Godot]] | Daily Run mode: seeded layouts, per-day bests |
| [[Orb Rush in Unity 6 and Unreal 5]] | Daily Run ported with `System.Random` and `FRandomStream` |
| [[Game Programming Patterns]] | Orb pool, node-per-state dasher, enemy-stats type object and a command log for replays |
| [[Physics and Collision Basics]] | Enemy separation on a spatial grid; a dash that cannot tunnel (`ShapeCast2D`) |
| [[Game Maths Essentials]] | Orb magnet, popups that arc to the HUD (Bezier), a dasher that leads its target |
| [[Camera Systems]] | Big-arena camera: deadzone, orb bias, limits, directional kick, zoom punch |
| [[Animation in Engines]] | Animated player with dash i-frames on the timeline (Godot and Unity) |
| [[Shaders and VFX Basics]] | Compatibility-safe orb glow, combo-reactive background grid, spawn telegraph ring |
| [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] | Attack-token director and a utility-AI "herder" enemy |
| [[Procedural Generation Recipes]] | Seeded pillar layouts with Poisson-disk scattering and flood-fill validation |
| [[Multiplayer Netcode]] | 2-player online co-op with mixed authority in Godot |
| [[Performance and Profiling in Engines]] | 400-enemy stress test, manager loop and `MultiMeshInstance2D` |
| [[Tilemaps and Level Design Workflow]] | Hand-made Arena Pack with custom tile data, markers and a CI validator |
| [[Audio in Games]] | Adaptive music stems, semitone combo ladder, ducking, mute on focus loss |
| [[Save Systems and Settings Menus]] | v1 `ConfigFile` → v2 JSON migration with atomic writes and regression tests |
| [[Game UI Implementation in Engines]] | Screen stack with Back and focus memory, UI scale, device-aware prompts |
| [[Dialogue and Narrative Tools]] | Storylet bark/announcer system with line IDs and translations |
| [[Game Testing and QA]] | GUT tests, a seeded replay test and a GitHub Actions pipeline |
| [[Marketing an Indie Game]] | 26-week marketing plan, capture-mode keys, demo wishlist button |
| [[Monetisation for Premium PC Games]] | Price, discount calendar checked against cooldowns, soundtrack and supporter pack DLC |
| [[Publishing Indie Games]] | Tag-triggered CI release to a Steam beta branch and itch.io, plus achievements |
| [[Console Porting Deep Dive]] | Console-readiness audit against public cert themes, with fixes and a pitch summary |
| [[Inventory, Items and Crafting Systems in Godot and Unity]] | Between-run shards, relics and a forge (meta-progression) |
| [[Modding Support and Steam Workshop in Your Own Game]] | Core content as a mod, arena/enemy data mods, Workshop publishing from the arena editor |
| [[Game Feel Implementation in Godot, Unity and Unreal]] | Scattered juice moved into a feedback director with recipes and settings |
| [[Game Localisation Pipeline in Godot, Unity and Unreal]] | Six-language localisation with pseudo-loc, CJK fallbacks and a capture mode for LQA |
| [[Scope Control and Game Jams]] | 48-hour jam scope vs 3-month scope, cost-matrix scoring, feature flags |
| [[Game Accessibility Implementation in Godot, Unity and Unreal]] | Accessibility pass: settings autoload, first-launch page, shapes for enemy types, shake/flash limits, game speed, narration |
| [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]] | Platform autoload, stats, five achievements, best-score and daily leaderboards, rich presence, Auto-Cloud |
| [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] | Pick-1-of-3 upgrades rebuilt as stat modifiers, a timed Frenzy buff, caps and GUT tests |
| [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]] | "Orb Rush Tactics" puzzle mode: telegraphed enemy intents, undo, solver-checked levels |

## Build Kit templates and Reference Library

**Start projects from the AI Build Kit** ([[AI Build Kit MOC]]):
- [[Template - Godot 4 Project]] and [[Template - Unity 6 Project]]: folder layout, `.gitignore`, CI and an agent brief.
- [[Template - GitHub Actions Release Pipeline for a Windows App]]: the release pipeline adapted in [[Publishing Indie Games]].
- [[Coding Conventions - CSharp, TypeScript and Luau]] · [[Definition of Done Checklists per App Type]] · [[Release Readiness Checklist - Any App]] · [[Data Formats and Serialisation Cheat Sheet]] (save formats).

**Real examples and primary sources in the Reference Library** ([[Reference Library MOC]]):
- [[Reference Repos - Godot, Unity and Indie Games]]: open source games, demos and kits to study (check licences).
- [[Architecture Case Studies - Games and Roblox]]: Overwatch, Source, Valorant, Rocket League, Factorio, Celeste, Fortnite and Godot architecture.
- [[Algorithms for Games - Movement, Space and AI]]: fixed timestep, steering, A*, flow fields, spatial structures, noise, WFC, seeded RNG, loot odds.
- [[Talks, Courses and Channels Worth Your Time]]: GDC talks and channels; [[Reading List - Books for App and Game Developers]]: game programming and design books.
- [[Official Documentation Directory]] and [[Platform Policies and Guidelines Directory]]: engine docs and store/console policy pages.
- [[Blogs, Newsletters and Communities]]: marketing and business newsletters for indie games.

## If you are building X, read A → B → C

| Building | Read in this order |
|---|---|
| A first small game (any genre) | [[Game Engine Picker]] → [[Godot 4 Crash Course]] → [[Build a Small Game Start to Finish in Godot]] → [[Publishing Indie Games]] (itch.io section) |
| A 2D platformer | [[Godot 4 Crash Course]] → [[Physics and Collision Basics]] (coyote time, jump maths) → [[Tilemaps and Level Design Workflow]] → [[Camera Systems]] → [[Game Feel and Juice]] → [[Save Systems and Settings Menus]] |
| A story game or RPG | [[Dialogue and Narrative Tools]] → [[Tilemaps and Level Design Workflow]] → [[Save Systems and Settings Menus]] → [[Game UI Implementation in Engines]] → [[Animation in Engines]] |
| A 3D third-person action game | [[Animation in Engines]] (root motion, IK) → [[Camera Systems]] (spring arm, lock-on) → [[Physics and Collision Basics]] → [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] |
| Comparing engines hands-on | [[Build a Small Game Start to Finish in Godot]] → [[Orb Rush in Unity 6 and Unreal 5]] → [[Game Engine Picker]] |
| A roguelite / bullet heaven | [[Build a Small Game Start to Finish in Godot]] → [[Procedural Generation Recipes]] → [[Game Programming Patterns]] (pooling, ECS) → [[Performance and Profiling in Engines]] → [[Core Loops, Progression and Rewards]] |
| An action game with smart enemies | [[Physics and Collision Basics]] (hitboxes) → [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] → [[Shaders and VFX Basics]] (hit flash) → [[Audio in Games]] |
| A co-op multiplayer game | [[Game Engine Picker]] → [[Multiplayer Netcode]] → [[Client-Server Architecture and Remote Security]] → [[Publishing Indie Games]] (Steamworks) → [[Anti-Cheat Compatibility Checklist]] |
| A 3D game in Unity | [[Unity 6 Crash Course]] → [[Game Maths Essentials]] (quaternions) → [[Physics and Collision Basics]] → [[Game UI Implementation in Engines]] → [[Performance and Profiling in Engines]] |
| A high-end 3D game | [[Game Engine Picker]] → [[Unreal Engine 5 Overview]] → [[Performance and Profiling in Engines]] → [[Shaders and VFX Basics]] |
| A web/jam game | [[Scope Control and Game Jams]] → [[Godot 4 Crash Course]] (web export) → [[Build a Small Game Start to Finish in Godot]] |
| A survival/sandbox world | [[Procedural Generation Recipes]] → [[Save Systems and Settings Menus]] (deltas, chunks) → [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] (utility AI) → [[Scope Control and Game Jams]] (scope bombs) |
| A commercial Steam release | [[Scope Control and Game Jams]] → [[Game Testing and QA]] → [[Publishing Indie Games]] → [[Monetisation for Premium PC Games]] → [[Marketing an Indie Game]] → [[Launch Plan Template]] |
| Taking a PC hit to consoles | [[Console Porting Deep Dive]] → [[Game Testing and QA]] (QA matrix) → [[Save Systems and Settings Menus]] → [[Game UI Implementation in Engines]] |
| A survival / crafting / RPG game | [[Inventory, Items and Crafting Systems in Godot and Unity]] → [[Procedural Generation Recipes]] (loot) → [[Save Systems and Settings Menus]] → [[Game UI Implementation in Engines]] |
| A game with a mod community | [[Modding Support and Steam Workshop in Your Own Game]] → [[Game Programming Patterns]] (data-driven) → [[Publishing Indie Games]] (Steamworks) |
| Shipping in several languages | [[Game Localisation Pipeline in Godot, Unity and Unreal]] → [[Game UI Implementation in Engines]] → [[Localising the Store Page and Pricing]] |
| Making combat feel good | [[Game Feel Implementation in Godot, Unity and Unreal]] → [[Game Feel and Juice]] → [[Camera Systems]] → [[Audio in Games]] |
| A turn-based tactics or grid RPG | [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]] → [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] → [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] → [[Tilemaps and Level Design Workflow]] |
| An action RPG or roguelite with builds | [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] → [[Inventory, Items and Crafting Systems in Godot and Unity]] → [[Game Feel Implementation in Godot, Unity and Unreal]] → [[Procedural Generation Recipes]] |
| Making a game accessible | [[Game Accessibility Implementation in Godot, Unity and Unreal]] → [[Save Systems and Settings Menus]] (remapping) → [[Game UI Implementation in Engines]] → [[Accessibility as Motivation and Retention]] |
| Steam features after the store page | [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]] → [[Publishing Indie Games]] → [[Modding Support and Steam Workshop in Your Own Game]] |
| Leaving Roblox for another engine | [[Game Engine Picker]] (Roblox mapping table) → [[Godot 4 Crash Course]] → [[Multiplayer Netcode]] → [[Save Systems and Settings Menus]] |

## Quick numbers (checked Nov 2026; versions, Next Fest and Epic re-checked 2026-12-01)
| Thing | Value |
|---|---|
| Godot | MIT, no fees; **4.7.2** latest stable, 4.6.3 maintenance, **4.8 in beta** |
| Unity Personal | Free up to $200K revenue and funding; Pro $2,310/seat/year (from 2026-01-12); Runtime Fee cancelled 2024-09-12 |
| Unity versions | 6.3 LTS (ship on this); 6.6 current Supported release (WebGPU production-ready, no domain reload by default for new projects); **6.7 LTS in beta** (since ~2026-11-19); Built-in RP deprecated since 6.5 |
| Unreal | 5% of lifetime gross above $1M per product (3.5% with Launch Everywhere with Epic); 5.8 ~2026-06-23 |
| GameMaker commercial | $99.99 one-time (Professional); GMRT PC sales free from 2027-01-01 |
| Bevy / MonoGame | 0.19 (2026-06-19) / 3.8.5 (2026-07-15) |
| FMOD / Wwise free tiers | Budget under $600k / up to $250k |
| Steam Direct | $100 per game, recouped at $1,000 AGR; 21-day wait; 2-week Coming Soon |
| Steam cut | 30% / 25% over $10M / 20% over $50M |
| Steam discounts | Launch discount 7–14 days, max 40%; 30 days between discounts (seasonal sales exempt); 30-day lock after a price increase or release |
| Steam sales | Winter 2026-12-17 → 2027-01-04; Spring 2027-03-18 → 03-25; Summer 2027-06-24 → 07-08; Autumn/Winter 2027 TBA |
| Next Fest | 22 Feb–1 Mar 2027 (register by 10 Jan 2027); 14–21 June 2027 (register by 25 Apr 2027); one per title |
| itch.io | You choose the cut (default 10%) |
| Epic Games Store | 0% on the first $1M per app per year (since June 2025), then 12% |
| Steamworks | SDK 1.65 (July 2026); GodotSteam GDExtension 4.23.2; leaderboard uploads 10 per 10 min; rich presence 30 keys (checked 2026-12-01) |
| Godot testing | GUT 9.6.1; gdUnit4 6.2.3 + `godot-gdunit-labs/gdUnit4-action` v1.4.3 |
| Apple Small Business | 15% up to $1M/year |
| 60 FPS budget | 16.7 ms per frame (Steam Deck 30/40/60 caps; VR 11.1 ms at 90 Hz) |

## Suggested path
1. Read [[Game Engine Picker]] and build the same small prototype in two engines.
2. Do the crash course for the engine you keep.
3. Build [[Build a Small Game Start to Finish in Godot]] (or its Unity/Unreal version, [[Orb Rush in Unity 6 and Unreal 5]]) and put it on itch.io.
4. Enter a jam ([[Scope Control and Game Jams]]).
5. Make a small commercial game, put the Steam page up early ([[Publishing Indie Games]]) and post weekly ([[Marketing an Indie Game]]).

## Remaining gaps (candidates for future notes)
- Done 2026-12-01: modding/Workshop ([[Modding Support and Steam Workshop in Your Own Game]]), localisation pipeline ([[Game Localisation Pipeline in Godot, Unity and Unreal]]), game feel per engine ([[Game Feel Implementation in Godot, Unity and Unreal]]) and inventory/crafting ([[Inventory, Items and Crafting Systems in Godot and Unity]]).
- Done later on 2026-12-01: accessibility ([[Game Accessibility Implementation in Godot, Unity and Unreal]]), Steamworks integration ([[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]), turn-based tactics ([[Turn-Based Tactics Combat Walkthrough in Godot and Unity]]) and stats/buffs/abilities ([[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]]).
- Possible next notes: character controllers in 3D (first/third person with slopes, stairs and moving platforms); quest and objective systems; replays and ghosts; online services for indie games (accounts, cloud saves, leaderboards off Steam); level streaming and open-world chunks.
- Verify from the later 2026-12-01 notes: Godot `accessibility_*` property names per version; Unity `AssistiveSupport`/`AccessibilityHierarchy` members; `k_cLeaderboardDetailsMax` and rich presence length limits; `ISteamTimeline` names after SDK 1.61; whether `Steamworks.NET.AnyCPU` is the official package; GAS modifier op names in UE 5.8; `PriorityQueue` on all Unity backends.
- Verify from the 2026-12-01 notes: GodotSteam method/signal names; Godot `create_timer` ignore-time-scale argument and runtime pseudolocalisation property; Unity Localization latest 1.5.x; mod.io terms; MoonSharp status.
- Compile and run the Unity and Unreal Orb Rush code once, then mark it verified.
- Compile and run the worked-example code added on 2026-11-28 and the second worked examples added on 2026-12-01 (all marked "Not run — check before use.").
- Re-check fast-changing facts each quarter: engine versions, Unreal royalty/seat prices, Unity seat prices, FMOD revenue limit, NGO/Photon pricing, Next Fest dates, Steam sale dates and discount rules, Yarn Spinner/Dialogic/gdUnit4 versions, console programme terms.

## Related
- [[Roblox Development MOC]] · [[UI Design MOC]] · [[Player & User Psychology MOC]] · [[Tools & Assets MOC]]
- [[App Building Hub]] · [[Home]]
- [[Note Standard - AI Reference Format]]
