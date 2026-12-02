---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [reference-library, architecture, case-study, gamedev, netcode, roblox]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "How Roblox (infrastructure, the 73-hour 2021 outage, Luau, network ownership, streaming), Overwatch, Valve Source, Valorant, Rocket League, Halo Reach, Factorio, Celeste, Fortnite's Replication Graph and Godot are engineered, from their own posts, docs and GDC talks, with what a solo Roblox/Godot/Unity dev should copy."
use-when: ["designing netcode for a shooter, sports or physics game", "deciding server authority, lag compensation and tick rate on Roblox", "choosing deterministic lockstep vs client-server for a sim or strategy game", "structuring gameplay code as ECS vs nodes or components", "writing fast Luau or planning for Roblox platform outages", "finding a citable GDC talk or devblog for a game architecture decision"]
stack: [roblox, luau, godot, unity, unreal, csharp, cpp]
level: intermediate
---

# Architecture Case Studies - Games and Roblox

> [!summary] TL;DR
> - **Server authority plus client prediction plus lag compensation is the standard shooter recipe.** Valve Source documented it in 2001; Overwatch, Valorant and Halo Reach refined it. Valorant runs 128-tick servers, targets 35 ms ping for 70% of players, and caps how far the server rewinds for hits.
> - **Physics games predict everything and correct.** Rocket League runs a fixed physics tick and resimulates on correction. **Strategy and factory games use deterministic lockstep**, sending only inputs; Factorio shows the cost: every desync is a determinism bug you must hunt.
> - **Scale by not doing per-object, per-player work.** Fortnite's Replication Graph exists because 100 players times about 50,000 replicated actors swamped the server CPU. Roblox's StreamingEnabled and Godot's servers solve the same "don't touch everything every frame" problem.
> - **Roblox is a platform you depend on.** The 2021-10 outage lasted 73 hours, caused by Consul streaming contention plus a BoltDB freelist issue; Roblox has since moved over 70% of back-end traffic into "cells". Your game must survive DataStore and service failures.
> - **Simple, integer-based, game-specific physics wins for platformers.** Celeste and TowerFall use just Actors and Solids with integer positions.
> - **Lesson for a solo developer:** on Roblox, the server owns truth, the client predicts only its own feel, remotes are validated, DataStores are retried and session-locked, and Luau stays allocation-light. In Godot or Unity, pick client-server or lockstep on purpose and write it down.

## Use this note when
- You are designing multiplayer or physics for a Roblox, Godot, Unity or Unreal game and want to see how shipped games did it.
- You need a GDC talk or devblog to cite when deciding tick rate, interpolation delay, rewind limits, or authority.
- You want to know what Roblox itself has published about its engine and infrastructure.

Read something else when:
- You need the implementation guide for netcode: [[Multiplayer Netcode]].
- You need Roblox remotes and security code: [[Client-Server Architecture and Remote Security]], [[Remotes and Networking Patterns]], [[Combat, Hitboxes and Server Authority]].
- You need ECS or game-loop basics: [[Game Architecture - Loop, Systems and ECS]] and [[Game Programming Patterns]].
- You are building desktop apps or SaaS: [[Architecture Case Studies - Desktop, Editors and Security Apps]], [[Architecture Case Studies - Web, Backend and SaaS]].

## How an AI should use this note

- **Open it when designing multiplayer movement, hit detection, replication, simulation determinism or server load** for a Roblox, Godot or Unity game, and before planning a Roblox launch.
- **Roblox first:** sections 1–4 describe the platform most Roblox examples in this vault ship on (outage history, cells, Luau VM, network ownership and streaming). Read them before applying lessons from other engines.
- **Translate, don't transplant.** Overwatch, Valorant and Rocket League ran on their own servers and engines. On Roblox the equivalents are server scripts, RemoteEvents, network ownership and StreamingEnabled; say which Roblox feature stands in for each idea.
- **Check the year of each talk or post.** GDC talks from 2011–2018 are sound on principles but not on engine APIs. Roblox features (streaming, ownership rules) change, so confirm with the Creator Docs.
- **Use the Decision guide to choose a netcode model** (server-authoritative with prediction, lockstep, rollback) before writing code.
- **Cite like this:** "Overwatch netcode (Ford, GDC 2017), via Architecture Case Studies - Games, section 5".

## Summary table

| Product | Key idea | Lesson for a small team | Source (year) |
|---|---|---|---|
| Roblox (2021-10 outage) | 73-hour outage from Consul streaming contention + BoltDB freelist; monitoring depended on the broken system | Retry, degrade and message players when Roblox services fail | Roblox, "Return to Service 10/28-10/31 2021" (2022) |
| Roblox (cells) | Blast-walled "cells" of machines; second data centre; 70%+ of back-end traffic moved | Isolate failure domains in your own back end too | Roblox, "Making Roblox's Infrastructure Efficient and Resilient" (2023) |
| Luau | Hand-tuned bytecode interpreter, inline caching, fastcall builtins, optional native codegen, incremental GC | Locals, consistent table shapes, no per-frame allocations | luau.org/performance (checked 2026-11) |
| Roblox network ownership & streaming | Clients simulate parts they own; StreamingEnabled sends only nearby parts | Set server ownership for anything that matters; never assume parts exist on client | Roblox Creator Docs (checked 2026-11, not re-fetched) |
| Overwatch | ECS gameplay; deterministic command frames; client prediction with rollback; hit rewind | Separate state from systems; keep netcode in a few systems | GDC 2017, Tim Ford |
| Valve Source | Snapshots, entity interpolation (~100 ms), input prediction, lag compensation | The baseline every shooter follows | Valve Developer Wiki + Bernier paper (2001) |
| Valorant | 128-tick servers, 35 ms ping goal, minimal buffering, capped rewind | Measure peeker's advantage; budget latency end to end | Riot Tech Blog (2020) |
| Rocket League | Fixed-tick physics, client predicts all cars and ball, server corrects, resimulate | Physics multiplayer needs fixed steps and replayable inputs | GDC 2018, Jared Cone |
| Halo: Reach | Prioritised replication; separate state from events; decide what host must authenticate | Send what matters most first; events vs state | GDC 2011, David Aldridge |
| Factorio | Deterministic lockstep; only inputs on the wire; CRC and "heavy mode" to find desyncs | Lockstep only if you can test determinism every tick | Factorio Friday Facts (2014 to 2024) |
| Celeste / TowerFall | Actors and Solids; integer positions; per-axis movement with remainders | Write your own tiny platformer physics; do not use a rigid-body engine | Maddy Thorson, "Celeste & TowerFall Physics" (2018) |
| Fortnite / Unreal | Replication Graph: spatial grid, dormancy, always-relevant lists | Group replication by area and change rate, not per object | Unreal Engine docs, Replication Graph |
| Godot | Nodes and scenes over an internal data-oriented "servers" layer; not ECS | Use the engine's model; drop to servers only for hot paths | Godot blog, "Why isn't Godot an ECS-based game engine?" (2021) |

---

## 1. Roblox - the 73-hour outage of 2021-10

**What it is.** Roblox's own back-end infrastructure, which every Roblox experience depends on for joins, DataStores, assets, avatars and more.

**The problem.** From 2021-10-28 to 2021-10-31 (Pacific time), Roblox was down for **73 hours**.

**What happened** ("Roblox Return to Service 10/28-10/31 2021", Roblox newsroom, 2022-01-20, Daniel Sturman with Roblox and HashiCorp engineers):
- Scale: over **18,000 servers** and **170,000 containers**, all coordinated through **HashiCorp Consul** for service discovery, health checks and key-value storage. Consul ran as **one cluster of 10 machines** (5 voters, 5 non-voters) for all workloads.
- Root cause 1: a recently enabled **Consul streaming** feature caused heavy contention under high read and write load.
- Root cause 2: a performance problem in **BoltDB** (used by Consul for Raft logs) made **freelist** maintenance extremely expensive, slowing writes on the leader.
- Recovery was slow because the two issues were deep inside Consul, **monitoring itself depended on Consul**, caches had to be rebuilt from cold, and the scheduler kept placing work on an unhealthy node. Players were let back in gradually, about **10% at a time**, using DNS steering.
- Remediations listed: telemetry no longer depends on the systems it monitors; more alerting on Consul and BoltDB; work on a **geographically separate data centre** and multiple availability zones; critical services split into **dedicated Consul clusters**; BoltDB replaced with **bbolt**; cache deployment redesigned for cold starts; streaming to return only after testing at Roblox scale.

**What a solo dev should take from it.**
- **Assume platform services fail.** Wrap every `DataStore`, `MemoryStore`, `MessagingService` and `HttpService` call in `pcall` with retry and backoff, keep players playing with in-memory state, and session-lock data so a crash does not duplicate items. See [[DataStores, Session Locking and ProfileStore]] and [[MemoryStore and MessagingService]].
- **Monitoring must not depend on the thing it monitors.** For your own back end (licence server, analytics), send alerts from a separate provider.
- **Cold-start your caches safely.** If your game or server restarts at once, make sure the first wave of requests does not overwhelm the database (stagger loads, cap concurrency).
- **Re-admit gradually.** After an incident, feature-flag new systems back on in steps. See [[Configuration and Feature Flags]] and [[Analytics, Live Ops and Events]].

**Sources.** Roblox newsroom, "Roblox Return to Service 10/28-10/31 2021", 2022-01-20 (about.roblox.com/newsroom/2022/01/roblox-return-to-service-10-28-10-31-2021).

---

## 2. Roblox - cellular infrastructure

**What it is.** Roblox's follow-up programme to make its data centres more resilient after 2021.

**What they chose and why** ("How We're Making Roblox's Infrastructure More Efficient and Resilient", Roblox, 2023-12, Daniel Sturman and colleagues):
- **Cells** (some companies call them clusters) are sets of machines that act as **blast walls**, so a failure in one cell does not take down a whole data centre.
- Roblox built a **second data centre** in a different region as a backup, with a long-term goal of going from **active-passive to active-active** (both data centres serving traffic).
- At the time of the post they had migrated **over 70% of back-end service traffic** into cells, reusing a small pool of spare machines rather than buying all-new hardware.
- Migration is hard because a global platform has no off-peak "down time".
- A 2025-06 newsroom post ("The Infrastructure Supporting Record-Breaking Experiences") says Roblox is experimenting with **cloud bursting** as part of the cellular transition (title and snippet confirmed; not read in full).

**What a solo dev should take from it.**
- You will not build cells, but the idea scales down: **separate failure domains**. Do not let your analytics webhook, your Discord bot and your licence API share one process and one database connection pool. A spike in one should not take down the others. See [[Architecture Case Studies - Web, Backend and SaaS]].
- Record-breaking games (concurrency spikes from trends) are real on Roblox; design server code for many servers starting at once. See [[Performance, Streaming and Mobile]].

**Sources.** Roblox, "How We're Making Roblox's Infrastructure More Efficient and Resilient", 2023-12 (about.roblox.com/newsroom/2023/12/making-robloxs-infrastructure-efficient-resilient). InfoQ coverage, 2024-01 (secondary). Roblox newsroom, "The Infrastructure Supporting Record-Breaking Experiences", 2025-06.

---

## 3. Luau - the VM your Roblox code runs on

**What it is.** Roblox's language, derived from Lua 5.1 with gradual typing and many performance changes, open-sourced in 2021 (luau.org).

**What they chose and why** (luau.org "Performance" page, checked 2026-11-28):
- A **hand-tuned portable bytecode interpreter** in C, noticeably faster than Lua 5.x and, on some workloads, comparable to LuaJIT's interpreter. The core loop and builtins are about 16 KB of x64 code.
- An optional **native code generator** for x64 and arm64 that compiles functions or modules the developer explicitly marks. There is no automatic tracing JIT. On Roblox this is enabled per script with the `--!native` directive or per function with `@native` (from Roblox docs; the Luau page itself does not name the directive).
- **Fastcall builtins**: calls to common builtins like `math.max` skip stack-frame setup, but only for direct or localised calls, not method calls like `s:byte()`, and only in "pure" environments.
- **Inline caching** for table field access, fastest when field names are known at compile time, fields live in the table rather than behind metatables, and tables have a consistent shape.
- **Incremental GC** paced by a controller targeting heap size relative to live data. The atomic step can still pause for tens of milliseconds; Luau reduces this with incremental coroutine marking.
- Things that **deoptimise**: `loadstring`, `getfenv`, `setfenv` (even reading with `getfenv`), inconsistent table shapes, `__index` functions or deep metatable chains.
- Published numbers: compiling about 950K lines in about 1 second on one Ryzen 5900X core; `table.sort` about 4x faster on average; `#t` 50%+ faster than a plain binary search.

**What a solo dev should take from it.**
- **Locals over globals, `obj:Method()`, consistent table shapes, `table.create` for arrays.** Avoid allocating tables inside `Heartbeat` or `RenderStepped` loops; GC work follows allocation rate.
- Mark only genuinely hot, pure-computation modules `--!native` (noise generation, pathfinding grids, damage maths) and measure with the MicroProfiler.
- Never use `getfenv`/`setfenv`/`loadstring` in game code.
- See [[Luau Language Essentials]], [[Luau Strict Typing and the New Type Solver]] and [[Performance, Streaming and Mobile]].

**Sources.** luau.org/performance, checked 2026-11-28. Roblox Creator Docs, "Native code generation" (`--!native`), not re-fetched 2026-11-28.

---

## 4. Roblox - network ownership and instance streaming

**What it is.** Two engine systems documented in the Roblox Creator Docs that shape every multiplayer Roblox game.

**Network ownership** (Creator Docs, "Network ownership"):
- The server automatically gives **physics ownership** of unanchored parts to a nearby client so physics feels responsive for that player. The owner simulates the part and replicates its movement.
- `BasePart:SetNetworkOwner(nil)` makes the server the owner; `SetNetworkOwnershipAuto()` returns to automatic.
- Because the owning client simulates the part, **an exploiter can move parts they own**. Anything that affects scoring, money or other players must be server-owned or validated.

**Instance streaming** (Creator Docs, "Instance streaming", `Workspace.StreamingEnabled`):
- With streaming on, the client only receives parts within a radius of the player (`StreamingMinRadius`, `StreamingTargetRadius`), and parts stream out when far away. Models can be set to stream atomically or persistently (`ModelStreamingMode`).
- Client code **cannot assume a part exists**: use `WaitForChild` with care, `CollectionService` tags with added/removed signals, and handle parts streaming out.
- The benefit is lower memory and faster joins, which matters most on phones. New places have streaming on by default.

**Gap.** Roblox has given conference talks on its engine (physics, rendering, replication), but no single current primary write-up of the replication internals was confirmed within the research budget, so this note relies on the public Creator Docs.

**What a solo dev should take from it.**
- **The server owns truth.** Set network owner to the server for anything gameplay-critical (balls in a sports game, carts, boss parts), and validate every remote. See [[Client-Server Architecture and Remote Security]], [[Combat, Hitboxes and Server Authority]] and [[Vehicles and Physics Constraints]].
- **Design for streaming from day one**: tag-based systems that react to parts appearing and disappearing are far easier than retrofitting. See [[Performance, Streaming and Mobile]].

**Sources.** Roblox Creator Docs, "Network ownership" (create.roblox.com/docs/physics/network-ownership) and "Instance streaming" (create.roblox.com/docs/workspace/streaming), not re-fetched 2026-11-28; behaviour described matches long-standing docs, check current property names before coding.

---

## 5. Overwatch - ECS and netcode (GDC 2017)

**What it is.** Blizzard's 6v6 hero shooter (2016), known for responsive netcode across very different hero abilities.

**The problem.** Dozens of heroes with unique abilities, running on client and server, with prediction, rollback and lag-compensated hits, without the code collapsing into special cases.

**What they chose and why** (Tim Ford, "Overwatch Gameplay Architecture and Netcode", GDC 2017, GDC Vault and the official GDC YouTube channel; companion talk Dan Reed, "Networking Scripted Weapons and Abilities in Overwatch", GDC 2017):
- An **Entity Component System**: entities are IDs, components are pure data, systems are pure behaviour that iterate over component tuples. Shared logic lives in utility functions rather than in components. Global state lives in **singleton components** rather than in systems.
- Only a handful of systems are responsible for gameplay netcode (secondary summaries name movement, weapons and the ability "state script"; Edgegap's write-up quotes about 46 client systems and 103 component types, **unverified**).
- The simulation runs on fixed **command frames**. The client runs **ahead of the server** by about half the round trip plus a buffer, so its inputs arrive just in time. If inputs are lost, the server asks the client to tick slightly faster to rebuild the buffer.
- The client **predicts** its own movement and abilities. When the server disagrees, the client **rolls back** to the server state and **replays** buffered inputs (made practical because the movement code is deterministic and isolated in a system).
- Hits use **lag compensation**: the server rewinds other players' hitboxes to what the shooter saw.

**Trade-offs.** ECS takes discipline (no behaviour in components, careful system ordering) and the talk discusses the time it took the team to adopt it. Rollback needs every predicted system to be deterministic and replayable.

**What a solo dev should take from it.**
- **Keep netcode in a few places.** Movement, weapons and ability state are the only things that need prediction and rollback; everything else can be server-only and replicated. See [[Multiplayer Netcode]].
- Data in components, logic in systems, global state in a singleton: this works in Unity DOTS, in Godot (autoloads + nodes), and in Roblox (modules over CollectionService-tagged instances). See [[Game Architecture - Loop, Systems and ECS]].
- On Roblox, you cannot do full rollback, but you can predict local effects (muzzle flash, hit marker) and let the server confirm. See [[Combat, Hitboxes and Server Authority]].

**Sources.** GDC Vault, Timothy Ford, "'Overwatch' Gameplay Architecture and Netcode", GDC 2017 (gdcvault.com/play/1024001). GDC Vault, Dan Reed, "Networking Scripted Weapons and Abilities in 'Overwatch'", GDC 2017 (gdcvault.com/play/1024041). Specific internal details above are from the talk as widely summarised and were **not re-watched** for this note.

---

## 6. Valve Source - the textbook shooter netcode

**What it is.** The networking model of Valve's Source engine (Half-Life 2 multiplayer, Counter-Strike: Source, Team Fortress 2), documented publicly on the Valve Developer Community wiki.

**The problem.** Make a fast shooter feel responsive over the internet with typical latencies of tens to hundreds of milliseconds.

**What they chose and why** (Valve Developer Wiki, "Source Multiplayer Networking"; Yahn Bernier, "Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization", 2001):
- The **server simulates at a fixed tick rate** and sends **snapshots** of world state to clients, **delta-compressed** against the last snapshot the client acknowledged.
- Clients send **user commands** (inputs) at their command rate.
- **Entity interpolation**: clients render other entities slightly in the past, interpolating between two received snapshots. The wiki describes a default interpolation period of **100 ms** (`cl_interp 0.1`), so a single lost packet does not cause a visible jump.
- **Input prediction**: the client runs its own movement code immediately and corrects when the server's result differs.
- **Lag compensation**: when a shot command arrives, the server moves other players back to where they were when the shooter fired, accounting for the shooter's latency and interpolation delay, checks the hit, then restores them. This is why a player can be hit just after reaching cover.

**Trade-offs.** Lag compensation favours the shooter; the victim sometimes feels cheated. Interpolation adds a fixed delay to how you see others. Every later shooter in this note tunes these same knobs.

**What a solo dev should take from it.**
- This is the **default model for any action game** in Godot, Unity (Netcode for GameObjects, Mirror, Fish-Net) or a custom server. Learn it first. See [[Multiplayer Netcode]].
- On Roblox, the engine replicates for you and interpolates other characters automatically; server-side hit validation with a small, capped rewind (store a short history of character positions on the server) is the Roblox-sized version of lag compensation. See [[Combat, Hitboxes and Server Authority]].

**Sources.** Valve Developer Community, "Source Multiplayer Networking" (developer.valvesoftware.com/wiki/Source_Multiplayer_Networking). The page returned HTTP 403 to automated fetching on 2026-11-28, so the exact default values above are from its long-standing text and are **unverified in this check**. Valve Developer Community, Yahn Bernier, "Latency Compensating Methods in Client/Server In-game Protocol Design and Optimization", 2001.

---

## 7. Valorant - 128-tick servers and peeker's advantage

**What it is.** Riot's 5v5 tactical shooter (2020), where one-shot headshots make latency fairness critical.

**The problem.** **Peeker's advantage**: the player moving around a corner sees the defender before the defender sees them, because the peeker's movement must travel to the server and on to the defender. Riot's baseline model put this at about **141 ms** of extra reaction time for the peeker.

**What they chose and why** (Matt deWet and David Straily, "Peeking into VALORANT's Netcode", Riot Tech Blog, 2020-07-28; Brent Randall, "VALORANT's 128-Tick Servers", Riot Tech Blog, 2020):
- Attack every term in the delay: **network latency** (a goal of **35 ms ping for 70% of players**, using servers worldwide and **Riot Direct**, Riot's own network backbone), **server tick rate** (**128 ticks per second**), **client frame rate** (around 60 FPS on most machines from the past decade, higher on high-refresh monitors), and **buffering** (server target about half a frame of buffered movement, client one frame; players can tune client buffering).
- Latency and server work together remove about **40 ms (28%)** of the baseline. At **144 FPS** peeker's advantage drops to about **71 ms**, a 49% reduction.
- **Server-side rewind** for hit registration, with a **cap** so a player on 500 ms latency cannot kill someone half a second after they reached cover.
- Playtests found skilled players could detect about **10 ms** changes in peeker's advantage, and **20 ms** felt very impactful.
- 128-tick means each server frame must finish in about **7.8 ms**. Riot wanted 128-tick for everyone, free, so they had to make one game cost much less than a full CPU core; the 128-tick post covers the profiling and optimisation work.

**Trade-offs.** High tick rates cost server CPU and money; Riot owns its network to control latency. Rewind caps hurt very high-ping players, by design.

**What a solo dev should take from it.**
- **Write down a latency budget** (network + tick + frame + buffer) and measure each term; it shows where effort pays off.
- **Cap your rewind window** for server-side hit checks (for example 200 to 300 ms) so high-ping players cannot exploit it.
- On Roblox you do not control tick rate (physics runs at a fixed engine rate and replication is engine-managed), so focus on what you control: minimal server work per frame, fast remote validation, and prediction of local effects. See [[Remotes and Networking Patterns]] and [[Combat, Hitboxes and Server Authority]].
- In Godot or Unity, start at 30 to 60 Hz server ticks; 128 is for competitive shooters with money to spend.

**Sources.** Riot Tech Blog, "Peeking into VALORANT's Netcode", 2020-07-28 (riotgames.com/en/news/peeking-valorants-netcode; formerly technology.riotgames.com/news/peeking-valorants-netcode). Riot Tech Blog, "VALORANT's 128-Tick Servers", 2020 (technology.riotgames.com/node/112).

---

## 8. Rocket League - networked physics (GDC 2018)

**What it is.** Psyonix's rocket-powered car football game, where the ball and six cars are physics bodies colliding at high speed.

**The problem.** Physics is chaotic: a tiny difference in a car's position changes where the ball goes. Clients must feel instant while staying consistent with an authoritative server.

**What they chose and why** (Jared Cone, "It IS Rocket Science! The Physics of Rocket League Detailed", GDC 2018, free on GDC Vault and the GDC YouTube channel):
- The GDC Vault abstract says the talk covers the design decisions and implementation details behind Rocket League's networked physics.
- As presented in the talk and widely summarised (**unverified** in this check): physics runs on a **fixed tick (120 Hz)** using a modified **Bullet** physics engine; the **server is authoritative**; each client **predicts everything** (its own car, other cars by assuming they keep their last input, and the ball); when a server correction arrives, the client **rewinds and resimulates** forward with stored inputs. Collisions, especially car-ball hits, were tuned for gameplay feel rather than realism.

**Trade-offs.** Predicting other players' cars means occasional visible corrections when they change input. Resimulation costs CPU, which is affordable with only a handful of bodies.

**What a solo dev should take from it.**
- **Fixed timestep physics with input history** is a prerequisite for any rewind-and-replay netcode. See [[Physics and Collision Basics]] and [[Multiplayer Netcode]].
- Keep the number of networked physics bodies small; design the game around it.
- Tune physics for feel (custom ball hit impulses), not for realism. See [[Game Feel and Juice]].
- On Roblox, a sports game should keep the ball server-owned (or carefully hand ownership to the kicker) and accept slight delay rather than let clients decide outcomes. See [[Vehicles and Physics Constraints]].

**Sources.** GDC Vault, Jared Cone, "It IS Rocket Science! The Physics of 'Rocket League' Detailed", GDC 2018 (gdcvault.com/play/1024972). Game Developer, "Video: The rocket science behind Rocket League's physics", 2018-04 (secondary).

---

## 9. Halo: Reach - prioritised replication (GDC 2011)

**What it is.** Bungie's 2010 Xbox 360 shooter, with up to 16 players over peer-hosted connections of very uneven quality.

**What they chose and why** (David Aldridge, "I Shot You First: Networking the Gameplay of Halo: Reach", GDC 2011, free on GDC Vault; summary by Wolfire Games, 2011):
- Built on the model descended from the **Tribes** networking design (Frohnmayer and Gift; the date of that paper differs between summaries).
- **Prioritisation**: every update competes for limited bandwidth; the most important state for each client (nearby enemies, things in view) goes first, so the game degrades gracefully on bad connections.
- **Separate state from events**: continuous **state** (positions, health) is replicated and can be dropped and replaced by newer state; one-off **events** (a grenade thrown, a melee hit) are sent reliably.
- For each feature, decide **what the host must authenticate** and **what can be predicted** locally, and ask **where the lag is hidden** and whether players can perceive it.
- A secondary blog reports over 80% bandwidth reduction from Halo 3 to Reach using a profiler built into the film replay system (**unverified**).

**What a solo dev should take from it.**
- **State vs events** maps exactly onto Roblox: replicated properties and attributes for state, `RemoteEvent`s (reliable) for events, and `UnreliableRemoteEvent` for high-frequency state you can drop. See [[Remotes and Networking Patterns]].
- **Prioritise by relevance**: send nearby or visible things more often, far things rarely. That is what streaming and the Replication Graph automate.
- For each new mechanic, write one line: "server authenticates X; client predicts Y; lag hidden by Z".

**Sources.** GDC Vault, David Aldridge, "I Shot You First: Networking the Gameplay of Halo: Reach", GDC 2011. Wolfire Games blog, "GDC Session Summary: Halo networking", 2011-03 (secondary). Game Developer, "GDC Vault adds free ... Halo: Reach lectures", 2011-05-31.

---

## 10. Factorio - deterministic lockstep

**What it is.** Wube Software's factory-building game, with huge simulations (millions of entities) and multiplayer, documented weekly in Factorio Friday Facts (FFF).

**The problem.** The game state is far too large to send over the network. Thousands of belts, inserters and machines change every tick.

**What they chose and why** (Factorio Friday Facts, various years; official wiki "Desynchronization"):
- **Deterministic lockstep**: every client runs the full simulation and the network carries only **player inputs** ("input actions"). FFF 302, "The multiplayer megapacket", explains this.
- If one client's state diverges, there is no way to correct small differences and they accumulate, so the game detects a **desync** and the client must reload the map from the server. FFF 76, "MP inside out", explains why they cannot simply drop a slow client.
- The wiki says desyncs are never caused by network or latency problems; they come from **bugs in game code or mods** that break determinism.
- Tooling: a fast **heuristic CRC** of game state every tick during development (FFF 55) and a **"heavy mode"** that saves and reloads every tick to catch state that does not survive serialisation (wiki).
- Hard cases: FFF 188 "Bug, Bug, Desync", FFF 340 "Deep desyncs" (extremely fragile, hard to reproduce), and FFF 415 (a threading determinism issue that needed four interacting factors).
- Factorio also publishes many optimisation FFFs (belt and inserter update rework, multithreading), which show how they keep a huge deterministic simulation fast.

**Trade-offs.** Lockstep means every player's machine must run the whole simulation at full speed, latency affects everyone, and determinism must hold across compilers, CPUs and mods. Floating-point and iteration order are constant risks.

**What a solo dev should take from it.**
- **Use lockstep only for RTS, factory, card or turn-based games** where state is large and inputs are small. Otherwise use client-server.
- If you choose lockstep: fixed-point or carefully controlled floats, no unordered dictionary iteration, a seeded RNG in game state, and a **per-tick state hash** compared between clients from the first prototype. Property-based and replay tests help: [[Property-Based Testing and Fuzzing]].
- On Roblox, lockstep is not practical (the engine replicates for you); a turn-based or card game should instead keep authoritative state on the server and send compact actions. See [[State Machines for Apps and Games]].

**Sources.** Factorio Friday Facts 55 "MP preview" (2014), 76 "MP inside out" (2015), 188 "Bug, Bug, Desync" (2017), 302 "The multiplayer megapacket" (2019), 340 "Deep desyncs" (2020), 415 "Fix, Improve, Optimize" (2024) at factorio.com/blog/post/fff-NNN (years from memory of the series numbering, **check**). Factorio Wiki, "Desynchronization".

---

## 11. Celeste and TowerFall - tiny custom platformer physics

**What it is.** Maddy Thorson's precision platformer Celeste (2018) and party archer game TowerFall, both praised for tight controls.

**What they chose and why** (Maddy Thorson, "Celeste & TowerFall Physics", maddymakesgames.com, 2018):
- All physics is two classes: **Solids** (collidable level geometry, including moving platforms) and **Actors** (players, arrows, monsters).
- Positions are **integers**. Movement is done **one axis at a time** with `MoveX` and `MoveY`, stepping a pixel at a time and keeping a fractional remainder, so actors never end up inside solids.
- Moving Solids push or carry Actors. An Actor's `IsRiding` check decides if it rides a Solid (standing on it by default; TowerFall players also ride Solids they ledge-grab; flying monsters never ride). A `Squish` callback handles an Actor crushed between Solids (by default it is destroyed).
- No rigid-body engine, no rotation, all axis-aligned boxes.
- Celeste's player controller was later published as open source code, widely studied for its "game feel" details such as coyote time and jump buffering.

**What a solo dev should take from it.**
- For a 2D platformer in Godot or Unity, **write a small kinematic controller** with axis-separated movement and integer or snapped positions rather than using rigid bodies. Godot's `CharacterBody2D.move_and_slide()` is close; a custom Actor/Solid system is under 200 lines. See [[Physics and Collision Basics]] and [[Build a Small Game Start to Finish in Godot]].
- Feel comes from many small forgiving rules (coyote time, jump buffering, corner correction). See [[Game Feel and Juice]].
- On Roblox, a 2D or obby-style controller still benefits from the same idea: the server checks simple rules, the client owns the feel.

**Sources.** Maddy Thorson, "Celeste & TowerFall Physics", 2018 (maddymakesgames.com/articles/celeste_and_towerfall_physics). Year from the article's original Medium publication, **check**.

---

## 12. Fortnite and Unreal's Replication Graph

**What it is.** Unreal Engine's Replication Graph plugin, built for Fortnite Battle Royale and shipped in the engine.

**The problem.** Fortnite Battle Royale starts each match with **100 connected players and about 50,000 replicated actors** (Unreal docs). Unreal's standard replication checks every actor's relevancy for every connection every frame, which bottlenecks the server CPU at that scale.

**What they chose and why** (Unreal Engine documentation, "Replication Graph"):
- Persistent **nodes** build replication lists on demand and share them across connections and frames, removing per-actor, per-connection checks.
- **Spatial nodes** put actors into grid cells (or rooms/zones); each client gets the precomputed list for where its viewpoint is.
- **Dormancy**: static or rarely changing actors (a tree that only changes when damaged) sit in a separate list and are not checked every frame.
- **Always-relevant lists** for actors every client needs, or that only a team needs (for example teammates).
- Enabled by setting a custom replication driver class in config; the ShooterGame sample is the reference. The docs note it is disabled on console builds because it did not work with splitscreen.

**What a solo dev should take from it.**
- **Group replication by area and by change rate.** Even without Unreal, you can keep per-zone lists of networked objects and only send updates to players in or near that zone. See [[Multiplayer Netcode]].
- Make rarely changing objects "dormant": send once, then only on change. On Roblox, prefer attributes changed rarely over values set every frame, and use `UnreliableRemoteEvent` for frequent, droppable updates. See [[Remotes and Networking Patterns]].
- For Unreal specifics see [[Unreal Engine 5 Overview]].

**Sources.** Unreal Engine documentation, "Replication Graph in Unreal Engine" (dev.epicgames.com/documentation/en-us/unreal-engine/replication-graph-in-unreal-engine), checked 2026-11-28.

---

## 13. Godot - nodes and scenes over data-oriented servers

**What it is.** The open-source game engine (MIT licence).

**The problem.** Should a general-purpose engine expose an ECS to users, as Unity DOTS and Bevy do?

**What they chose and why** (Juan Linietsky, "Why isn't Godot an ECS-based game engine?", Godot blog, 2021-02):
- The article argues that Godot's **nodes and scenes** are a higher-level abstraction than ECS and easier for most game logic, and that the engine internally already uses **data-oriented design** where performance matters.
- That internal layer is the **servers** (for example RenderingServer and PhysicsServer), which hold data in efficient structures and are accessible directly through RIDs; the Godot docs page "Optimization using Servers" shows how to bypass nodes for thousands of objects.
- The full article text was only partly retrieved in this check; the summary above combines the retrieved fragment with the documented servers architecture.

**Trade-offs.** Nodes are convenient but each carries overhead; tens of thousands of active nodes get slow. Users who want ECS use third-party add-ons or drop to servers.

**What a solo dev should take from it.**
- **Use your engine's native model** (nodes in Godot, GameObjects/components in Unity, Instances in Roblox) for 95% of code. Drop to the data-oriented layer (Godot servers, `MultiMeshInstance`, Unity Jobs/Burst, Roblox `BulkMoveTo` and parallel Luau) only for measured hot paths such as bullets, crowds and particles. See [[Godot 4 Crash Course]], [[Performance and Profiling in Engines]] and [[Game Architecture - Loop, Systems and ECS]].
- Do not adopt ECS just because Overwatch did; Blizzard had a large team and a custom engine.

**Sources.** Godot blog, Juan Linietsky, "Why isn't Godot an ECS-based game engine?", 2021-02 (godotengine.org/article/why-isnt-godot-ecs-based-game-engine/). Godot docs, "Optimization using Servers" (not re-fetched).

---

## Cross-cutting patterns

| Pattern | Who does it | Small-scale version |
|---|---|---|
| Server authority + client prediction + reconciliation | Valve, Overwatch, Valorant, Rocket League | Godot/Unity: predict local player, reconcile on server snapshot. Roblox: predict effects only |
| Entity interpolation (render others in the past) | Valve, Overwatch, Valorant | 2 to 3 snapshots of buffer; engine does it on Roblox |
| Lag compensation with a capped rewind | Valve, Overwatch, Valorant | Server keeps ~0.5 s of position history; cap rewind at 200 to 300 ms |
| Fixed timestep + input history | Overwatch, Rocket League, Factorio | Fixed physics step; store inputs per tick |
| Deterministic lockstep | Factorio | Only for RTS/factory/card games; per-tick state hash |
| Relevance and priority filtering | Halo Reach, Fortnite Replication Graph, Roblox streaming | Per-zone lists; send near things often, far things rarely |
| State vs events | Halo Reach | Replicated properties vs reliable remote events |
| ECS / data-oriented hot paths | Overwatch, Godot servers | Data-oriented code only where profiling says so |
| Isolate failure domains | Roblox cells | Separate processes and pools for separate services |
| Monitoring independent of the system | Roblox outage remediation | External uptime checks and alerts |

## Decision guide

| Your game | Netcode model | First references |
|---|---|---|
| Roblox simulator, tycoon, obby | Engine replication + server authority + validated remotes | Sections 1 to 4; [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] |
| Roblox combat or shooter | Server hit validation with capped rewind; client predicts effects | Sections 6 and 7; [[Combat, Hitboxes and Server Authority]] |
| Roblox sports or physics game | Server-owned ball, careful ownership hand-off | Sections 4 and 8 |
| Godot/Unity action game | Client-server with prediction and interpolation | Sections 5 to 7; [[Multiplayer Netcode]] |
| RTS, factory, card game | Lockstep (desktop) or server-authoritative actions | Section 10 |
| 2D platformer | Custom kinematic Actor/Solid physics | Section 11 |
| Large open world | Relevance grid + dormancy (or streaming on Roblox) | Sections 4 and 12 |

## Worked example

**Task:** design server-authoritative melee combat for a Roblox game that feels responsive on 150 ms connections and cannot be exploited with a speed or reach hack.

1. **Ownership (section 4):** the client owns its own character's physics on Roblox, so position is client-reported. Treat it as a claim: the server checks movement speed between frames and flags impossible jumps.
2. **Prediction (section 5 Overwatch):** the client plays the swing animation and hit effects at once (prediction) and sends "swing at tick T, facing F". The server decides whether it hit. If the server disagrees, the client cancels the damage number. That is server reconciliation, scaled down.
3. **Lag allowance (sections 6 Valve and 7 Valorant):** the server keeps a short history of each character's positions (about the last second) and checks the hit against where the target was when the attacker swung, within a capped window. Valorant's peeker's-advantage discussion shows why the cap matters: more allowance favours high-ping attackers.
4. **Priority (section 9 Halo: Reach):** send other players' state at different rates by distance and relevance instead of everything every frame; on Roblox, combine with StreamingEnabled and distance checks before sending effects to every client.
5. **Load (sections 1–2):** keep combat validation O(players nearby), not O(all players), and avoid DataStore writes per hit. The 2021 outage is a reminder that a whole platform can fail, so design saves to survive a server shutting down mid-fight ([[DataStores, Session Locking and ProfileStore]]).
6. **Build it with:** [[Combat, Hitboxes and Server Authority]], [[Remotes and Networking Patterns]] and [[Multiplayer Netcode]]; test with network emulation in Studio ([[Testing Roblox Games]]).

## Pitfalls

- **Copying big-company architecture too early.** Overwatch's ECS with rollback, Valorant's 128-tick servers and Fortnite's Replication Graph each solved a problem at a scale you do not have yet. Fix: start with your engine's built-in replication, measure, and add one technique for one measured problem.
- **Trusting the client because it is "predicting".** Prediction is for feel; the server must still decide outcomes. Fix: server authority for damage, currency, inventory and scoring; validate every remote.
- **Leaving gameplay parts client-owned on Roblox.** Exploiters can move parts they own. Fix: `SetNetworkOwner(nil)` for critical parts, or validate their positions.
- **Unbounded rewind.** High-ping players exploit it. Fix: cap like Valorant.
- **Lockstep without determinism tests.** Desyncs appear weeks later and are hard to reproduce. Fix: per-tick hash from day one, replay tests, no unordered iteration or uncontrolled floats.
- **Rigid-body physics for a platformer.** It feels floaty and unpredictable. Fix: kinematic Actor/Solid movement like Celeste.
- **Assuming Roblox services are always up.** The 2021 outage lasted three days. Fix: `pcall` and retry, session locking, graceful degradation, player messaging.
- **Per-frame allocations in Luau.** GC pauses and mobile frame drops. Fix: reuse tables, cache locals, avoid closures inside hot loops.
- **Assuming parts exist on the client with StreamingEnabled.** Fix: tag-based, event-driven client code.

## FAQ

**Can I trust the client's character position on Roblox?**
No. The client usually owns its character's physics, so position is reported by the client. Validate speed, distance and line of sight on the server.

**Should a Roblox game use lockstep like Factorio?**
Almost never. Lockstep needs full determinism across machines, which Roblox physics does not give you. Use server authority with client prediction.

**What is the simplest useful idea from Overwatch's netcode talk?**
Play your own actions at once on the client, let the server decide the result, and quietly correct when it disagrees.

**Why does the Roblox 2021 outage matter to a game developer?**
It shows the platform itself can be down for days. Save data in a way that survives sudden shutdowns, and keep a status message plan for your community.

**Does Luau's VM design affect how I write code?**
Somewhat. Section 3 explains what the VM optimises (inline caching, fastcall builtins, optional native codegen via `--!native`). In hot loops, use locals, keep table shapes consistent and avoid per-frame allocations.

**What do Celeste and TowerFall teach a non-platformer?**
Small custom physics you fully control often beats a general physics engine for game feel. Integer positions and simple rectangles make behaviour predictable.

**Is Unreal's Replication Graph relevant to Roblox?**
As an idea: decide what each player needs to receive based on relevance, instead of sending everything. On Roblox that means streaming plus your own distance filters for RemoteEvents.

## Unverified / changes fast

- Overwatch internals (command frames, client running ahead, rollback details, system and component counts) come from the GDC 2017 talk as summarised; not re-watched.
- Valve's exact defaults (100 ms interpolation, rates) could not be re-fetched because the wiki returned 403 to automated access on 2026-11-28.
- Rocket League's 120 Hz tick, Bullet engine and prediction details are from the talk as summarised by secondary sources.
- Halo Reach bandwidth reduction figure (over 80%) comes from a single secondary blog.
- Factorio FFF years and Celeste article year are from memory of the series; post numbers and titles were confirmed.
- Roblox docs pages (network ownership, streaming, `--!native`) were not re-fetched; property names and defaults change, so check the current Creator Docs.
- Roblox 2025-06 infrastructure post (cloud bursting) was confirmed by title and snippet only.
- **Dropped:** Hollow Knight (no first-party engineering write-up found) and Minecraft Bedrock (no primary architecture source confirmed within budget).

## Sources

| Source | What it confirmed | Checked |
|---|---|---|
| about.roblox.com/newsroom/2022/01/roblox-return-to-service-10-28-10-31-2021 (2022-01-20) | 73 h, Consul streaming + BoltDB freelist, 18,000 servers, remediations | 2026-11 |
| about.roblox.com/newsroom/2023/12/making-robloxs-infrastructure-efficient-resilient (2023-12) | Cells, second data centre, 70%+ traffic migrated | 2026-11 (search) |
| luau.org/performance | Interpreter, inline caching, fastcall, native codegen, GC, numbers | 2026-11 |
| create.roblox.com/docs (network ownership, instance streaming) | Ownership and streaming behaviour | not re-fetched |
| gdcvault.com/play/1024001 (GDC 2017) | Overwatch ECS and netcode talk exists, speaker | 2026-11 (search) |
| developer.valvesoftware.com/wiki/Source_Multiplayer_Networking | Source networking model | 403 on 2026-11-28 |
| riotgames.com/en/news/peeking-valorants-netcode (2020-07-28) | 141 ms baseline, 35 ms for 70%, 128 tick, buffering, capped rewind | 2026-11 |
| technology.riotgames.com/node/112 (2020) | 128-tick cost, 7.8 ms frame budget | 2026-11 (search) |
| gdcvault.com/play/1024972 (GDC 2018) | Rocket League physics talk exists and scope | 2026-11 (search) |
| GDC 2011 Halo: Reach talk; Wolfire summary | Prioritisation, state vs events | 2026-11 (search) |
| factorio.com/blog/post/fff-55, -76, -188, -302, -340, -415; wiki.factorio.com/Desynchronization | Lockstep, desync causes, CRC, heavy mode | 2026-11 (search) |
| maddymakesgames.com/articles/celeste_and_towerfall_physics | Actors/Solids, integer positions, riding, squish | 2026-11 (search) |
| dev.epicgames.com/documentation/en-us/unreal-engine/replication-graph-in-unreal-engine | 100 players, ~50,000 actors, grid, dormancy, always-relevant | 2026-11 |
| godotengine.org/article/why-isnt-godot-ecs-based-game-engine/ (2021-02) | Article exists; nodes above ECS; DOD inside | 2026-11 (search, partial) |

## Related
- [[Architecture Case Studies - Desktop, Editors and Security Apps]]
- [[Architecture Case Studies - Web, Backend and SaaS]]
- [[Multiplayer Netcode]]
- [[Game Architecture - Loop, Systems and ECS]]
- [[Physics and Collision Basics]]
- [[Client-Server Architecture and Remote Security]]
- [[Remotes and Networking Patterns]]
- [[Combat, Hitboxes and Server Authority]]
- [[DataStores, Session Locking and ProfileStore]]
- [[Performance, Streaming and Mobile]]
- [[Luau Language Essentials]]
- [[Godot 4 Crash Course]]
- [[Game Feel and Juice]]
