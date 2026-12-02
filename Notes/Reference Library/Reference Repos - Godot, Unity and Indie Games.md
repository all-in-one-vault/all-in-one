---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, godot, unity, gamedev, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Checked open-source game repos to learn from (Godot demo projects, TPS demo, GDQuest Open RPG, shaders and controllers, Unity Chop Chop, Boss Room, Megacity Metro, DOTS samples, Celeste's Player.cs, Mindustry, Veloren, OpenTTD, Cataclysm DDA, Shattered Pixel Dungeon, Pixelorama, Bevy examples, a survivors-like kit; added 2026-12-01: Maaack's Godot Game Template, Phantom Camera, Dialogue Manager, LimboAI, Thrive, UniTask, Mirror, MonoGame, raylib) with licence traps for paid games, activity as of 2026-11 and the exact folders and systems to study."
use-when: ["looking for a real game codebase to learn a system from (controller, state machine, save system, netcode, procgen, AI)", "checking if code or art from an open-source game can go into a paid indie game", "finding the right Godot or Unity sample for a feature", "studying game feel such as coyote time and jump buffering", "picking a reference for multiplayer in Godot, Unity NGO or Netcode for Entities"]
stack: [godot, gdscript, unity, csharp, java, rust, cpp, bevy]
level: intermediate
---

# Reference Repos - Godot, Unity and Indie Games

> [!summary] TL;DR
> - **Code you may copy into a paid game (keep the notice):** Godot demo projects (MIT), GDQuest demos (MIT code), Celeste `Player.cs` (MIT, code only), Pixelorama (MIT), Bevy (MIT or Apache-2.0), Chop Chop (Apache-2.0), SurvivorsStarterKit (MIT).
> - **Unity samples (Boss Room, Megacity Metro, DOTS samples, Boat Attack) use the Unity Companion License:** fine inside a Unity game, including a paid one; not usable outside Unity.
> - **Study only, never paste into a closed paid game:** Mindustry, Veloren, Shattered Pixel Dungeon (GPL-3.0), OpenTTD (GPL-2.0), Cataclysm DDA (CC-BY-SA 3.0 covers code *and* data).
> - **Asset trap:** GDQuest's 3D third-person controller and shader library have MIT *code* but **CC-BY-NC-SA 4.0 art** — no commercial use of those models and textures. Celeste's MIT licence excludes the game's art.
> - **Best single repo per question:** game feel → Celeste `Source/Player/Player.cs`; Godot patterns → `godotengine/godot-demo-projects`; turn-based RPG structure → `gdquest-demos/godot-open-rpg`; Unity architecture (events, save, state machine) → Chop Chop `UOP1_Project/Assets/Scripts`; co-op netcode → Boss Room; procgen dungeons → Shattered PD `levels/builders` + `painters`; data-driven content → Cataclysm DDA `data/json`.
> - Deprecated/frozen: Chop Chop (stopped December 2021), Universal Rendering Examples (doesn't open in Unity 2022+), Celeste repo (archived 2023-03-16), Boat Attack (old URP).

## Use this note when

- You want to see **how a shipped or official sample game** solves a system before you build it.
- You are about to **copy a script or an asset** from GitHub into a game you will sell on Steam, itch.io or mobile.
- An AI agent needs a **concrete folder or file** to open for "how should I structure X in Godot/Unity".

Read something else when:
- You want the theory first → [[Game Programming Patterns]], [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]], [[Procedural Generation Recipes]], [[Multiplayer Netcode]], [[Save Systems and Settings Menus]].
- You need an engine choice → [[Game Engine Picker]]. A project skeleton → [[Template - Godot 4 Project]], [[Template - Unity 6 Project]].
- Roblox code → [[Reference Repos - Roblox and Luau]]. Mobile apps → [[Reference Repos - Mobile Apps]].

## How an AI should use this note

- **Open it before building a game system in Godot or Unity** (controller, save system, events, netcode, AI, procgen, shaders) to find a shipped or official example of the same thing.
- **Pick from the TL;DR's "best single repo per question" line first,** then the Quick-pick table for alternatives. The copy workflow is in "How an AI should use these repos" near the end.
- **Separate code licence from asset licence.** GDQuest's controller and shaders are MIT code with CC-BY-NC-SA art; Celeste's MIT licence covers `Player.cs` code, not the game's art. Never ship assets from these repos in a paid game unless their own licence allows it.
- **Unity samples use the Unity Companion License:** fine inside a Unity game (paid included), not outside Unity.
- **Check engine versions and archive status.** Chop Chop stopped in December 2021, Universal Rendering Examples do not open in Unity 2022+, and the Celeste repo was archived on 2023-03-16. Match samples to the project's Godot 4.x or Unity 6 version.
- **Cite like this:** "Coyote time and jump buffer after Celeste `Source/Player/Player.cs` (MIT code, checked 2026-11-28)".

## Quick-pick table

Activity = latest commit on the default branch, checked 2026-11-28.

### Game feel and character controllers

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `NoelFB/Celeste` | Platformer feel: coyote time, jump buffer, dash, state machine | MIT (code only; game and art excluded) | C# (XNA/FNA, Monocle) | Archived 2023-03-16 |
| `godotengine/godot-demo-projects` → `2d/platformer`, `3d/platformer`, `2d/kinematic_character` | Godot 4 character bodies | MIT | GDScript | 2026-11-25 |
| `gdquest-demos/godot-4-3d-third-person-controller` | Third-person shooter controller and camera | MIT code, **CC-BY-NC-SA 4.0 art** | GDScript | 2026-08-15 |
| `godotengine/tps-demo` | High-quality 3D TPS with lighting | MIT code, CC-BY 3.0 assets | GDScript | 2026-08-31 |

### Architecture, events, save systems, UI

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `UnityTechnologies/open-project-1` (Chop Chop) | ScriptableObject events, state machine, save system, inventory, quests | Apache-2.0 | Unity / C# | 2022-06-26 (frozen) |
| `gdquest-demos/godot-open-rpg` | Turn-based combat, map/field structure in Godot 4 | MIT | GDScript | 2026-10-13 |
| `Orama-Interactive/Pixelorama` | Big real app built in Godot: autoloads, undo/redo, tools, UI | MIT | GDScript | 2026-11-27 |
| `GDQuest/learn-gdscript` | Godot as an app/education platform, in-browser | MIT code, CC-BY 4.0 art | GDScript | 2026-11-24 |

### Multiplayer

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `Unity-Technologies/com.unity.multiplayer.samples.coop` (Boss Room) | Co-op RPG on Netcode for GameObjects, connection flow, actions | Unity Companion License | Unity 6000.0 LTS, NGO 2.4.3 | 2025-10-23 |
| `Unity-Technologies/megacity-metro` | 150-player shooter on Netcode for Entities | Unity Companion License | Unity DOTS | 2025-10-23 |
| `godotengine/godot-demo-projects` → `networking/` | Godot high-level multiplayer, WebSocket, WebRTC | MIT | GDScript | 2026-11-25 |
| `veloren/veloren` | Large Rust client/server voxel RPG | GPL-3.0 | Rust | 2026-11-10 |
| `Anuken/Mindustry` | Multiplayer RTS with mod support | GPL-3.0 | Java (Arc) | 2026-11-18 |

### AI, pathfinding, simulation

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `GDQuest/godot-steering-ai-framework` | Steering behaviours (seek, arrive, flock, avoid) | MIT | GDScript | 2024-09-13 |
| `godotengine/godot-demo-projects` → `2d/finite_state_machine`, `2d/navigation_astar`, `3d/navigation` | FSM and pathfinding basics | MIT | GDScript | 2026-11-25 |
| `OpenTTD/OpenTTD` | YAPF pathfinding, huge simulation, Squirrel AI scripts | GPL-2.0 | C++ | 2026-11-28 |
| `Anuken/Mindustry` → `core/src/mindustry/ai` | Unit AI and flow fields for an RTS | GPL-3.0 | Java | 2026-11-18 |

### Procedural generation and data-driven content

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `00-Evan/shattered-pixel-dungeon` | Room-based dungeon generation (builders, painters, rooms) | GPL-3.0 | Java (libGDX) | 2026-11-23 |
| `CleverRaven/Cataclysm-DDA` | Content as JSON: items, monsters, mapgen, recipes | CC-BY-SA 3.0 | C++ + JSON | 2026-11-28 |
| `veloren/veloren` → `world/` | Large-scale world generation | GPL-3.0 | Rust | 2026-11-10 |
| `godotengine/godot-demo-projects` → `3d/voxel` | Chunked voxel terrain in Godot | MIT | GDScript | 2026-11-25 |

### Rendering, shaders, performance

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `gdquest-demos/godot-shaders` | Library of Godot shaders | MIT code, **CC-BY-NC-SA 4.0 art** | Godot shading language | 2026-11-19 |
| `Unity-Technologies/EntityComponentSystemSamples` | DOTS: Entities, Physics, Netcode, Jobs 101 | Unity Companion License | Unity 6.2, Entities 1.4 | 2026-11-26 |
| `Unity-Technologies/UniversalRenderingExamples` | URP renderer features | No licence file found | Unity 2019.3 | **Unmaintained** |
| `Unity-Technologies/BoatAttack` | A full URP demo (water, boats) | Unity Companion License | Unity URP, Git LFS | 2025-10-23 (old) |
| `bevyengine/bevy` → `examples/` | ECS engine with hundreds of small examples | MIT OR Apache-2.0 | Rust | 2026-11-26 |

### Genre kits

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `DarkRewar/SurvivorsStarterKit` | Vampire Survivors / Brotato-style starter | MIT | Godot 4, C# | 2026-04-27 |
| `DrOtter3000/miniSurvivor` | Small survivors-like | GPL-3.0 | Godot 4 | 2023-05-04 |
| `godotengine/godot-demo-projects` → `2d/dodge_the_creeps`, `3d/squash_the_creeps` | The official "first game" tutorials | MIT | GDScript | 2026-11-25 |

No open-source repo built specifically as a Brotato clone could be confirmed (search on 2026-11-28). Brotato itself is closed source. The two survivors kits above are the closest.

## Licences for a paid indie game

General guidance, not legal advice. Code and assets are licensed **separately** — always read both.

| Licence | Copy code? | Use assets? | Notes |
|---|---|---|---|
| MIT / BSD | Yes | Only if the asset licence also allows | Keep the notice in your credits or an `OSS-NOTICES.txt`. |
| Apache-2.0 | Yes | Check separately | Keep `LICENSE` + `NOTICE`; mark changed files. |
| MIT OR Apache-2.0 (Bevy) | Yes — pick either | Bevy example assets have their own credits in `CREDITS.md` | Rust standard dual licence. |
| Unity Companion License | Yes, **in Unity projects only** | Same | Lets you use and modify the sample in your own Unity game, including commercially. Not for Godot/Unreal ports. |
| GPL-2.0 / GPL-3.0 | **No** for a closed game | Usually same licence | If you ship GPL code, your whole game must be GPL with source available. Learn the pattern, rewrite it. |
| CC-BY 3.0 / 4.0 | n/a (for art) | Yes, with credit | Godot TPS demo assets, learn-gdscript art. |
| CC-BY-SA 3.0 (Cataclysm DDA) | **No** for a closed game | **No** unless you share alike | Share-alike applies to the code and JSON data. |
| **CC-BY-NC-SA 4.0** | n/a | **No commercial use at all** | GDQuest third-person controller and shader demo art. The trap that catches paid indie games. |
| No licence file | No | No | Unity's Universal Rendering Examples: no `LICENSE` found — treat as study only. |
| Proprietary game, some code released | Only the released files, under their licence | **No** | Celeste: MIT for the files in the repo only; the game and its art stay commercial. |

Steam, console and mobile stores all count as distribution. Ideas, mechanics and folder layouts are not copyrightable — re-implementing "coyote time" from Celeste in your own code is fine; so is learning Shattered PD's room-builder approach and writing your own.

---

## Game feel and character controllers

### Celeste — `NoelFB/Celeste`
- **URL:** https://github.com/NoelFB/Celeste
- **Licence:** MIT for the code files in the repo only. The README says the licence does not cover the commercial game or its assets.
- **Stack:** C#, built on the Monocle engine (open source on Bitbucket, link in the README) over XNA/FNA.
- **Activity:** **archived 2023-03-16**; last code 2021-08-05. It is a frozen learning resource.
- **What to study:**
  - `Source/Player/Player.cs` — the player controller of a famous precision platformer. Look for:
    - **Coyote time** ("jump grace" timer: you can still jump for a few frames after leaving a ledge).
    - **Jump buffering** (a jump pressed just before landing still fires).
    - **Variable jump height** (holding jump keeps upward speed for a short window; releasing cuts it).
    - **Corner correction** (nudging the player around a ledge corner instead of bonking).
    - **State machine** — every movement mode (normal, climb, dash, swim, boost…) is a state with update/begin/end callbacks registered on an integer-indexed `StateMachine`. Clear model for [[Game Programming Patterns]] State.
    - **Dash with freeze frames** and speed retention; wall jumps and climbing stamina.
  - `Source/PICO-8/Classic.cs` and `Emulator.cs` — the original PICO-8 Celeste prototype ported to C#. The whole game in one file; good for seeing how few lines a tight platformer needs.
- **Don't copy:** the code structure wholesale — `Player.cs` is one very large class (thousands of lines) tuned for one game, not a model of clean architecture. Copy the **numbers and techniques** (timers, apex gravity, speed caps) into your own controller. Never use Celeste art or audio.
- **Engine ports:** the same techniques in Godot go into a `CharacterBody2D` with `velocity` and `move_and_slide()`; in Unity into a kinematic `Rigidbody2D` or a custom controller. See [[Physics and Collision Basics]] and [[Camera Systems]].

### Godot demo projects — controllers
- **URL:** https://github.com/godotengine/godot-demo-projects
- **Licence:** MIT (Godot Engine contributors). Some demos credit third-party assets in their own folders — check each demo's README.
- **Activity:** 2026-11-25 (kept up to date with Godot 4.x releases).
- **What to study:** `2d/platformer` and `2d/physics_platformer` (CharacterBody2D vs RigidBody2D approaches), `2d/kinematic_character`, `3d/platformer`, `3d/kinematic_character`, `3d/rigidbody_character`, `3d/physics_interpolation` (smooth movement at low physics rates), `3d/truck_town` (VehicleBody3D).

### GDQuest 3D third-person controller — `gdquest-demos/godot-4-3d-third-person-controller`
- **URL:** https://github.com/gdquest-demos/godot-4-3d-third-person-controller
- **Licence:** **two licences.** Code (scripts, scenes, shaders, Godot resources) MIT. Art (textures, 3D models) **CC-BY-NC-SA 4.0 — no commercial use.**
- **Activity:** 2026-08-15.
- **What to study:** camera-relative movement, spring-arm camera with aim mode, shooting and grenade throwing, character animation state blending — a plug-and-play TPS controller "inspired by Ratchet & Clank" per its description.
- **Don't copy:** any model, texture or the robot character into a paid game. Swap in your own or CC0 art (see [[Free Game Assets & Licences]]).

### Godot TPS demo — `godotengine/tps-demo`
- **URL:** https://github.com/godotengine/tps-demo
- **Licence:** code MIT; all assets CC-BY 3.0; music CC-BY (credit required).
- **Activity:** 2026-08-31.
- **What to study:** a polished 3D level showing global illumination, reflection probes, a player with aim and shoot, enemies, and a graphics settings menu. Good reference for "what does a finished-looking Godot 3D scene need". Check performance on your target hardware ([[Performance and Profiling in Engines]]).

---

## Architecture, events, save systems and UI

### Chop Chop — `UnityTechnologies/open-project-1`
- **URL:** https://github.com/UnityTechnologies/open-project-1
- **Licence:** Apache-2.0 (repo `LICENSE`). **Unverified:** whether every art asset is under the same licence — check the README and any per-folder notes before reusing art.
- **Activity:** frozen. The README says Open Projects and Chop Chop stopped development in December 2021; last commit 2022-06-26. Built on an old Unity version — expect upgrade work in Unity 6.
- **What to study** (folders under `UOP1_Project/Assets/Scripts/`, checked):
  - `Events/` with `ScriptableObjects/` and listeners (`VoidEventListener`, `IntEventListener`) — **ScriptableObject event channels**: systems talk through assets instead of direct references. The best-known example of this Unity pattern.
  - `RuntimeAnchors/` — ScriptableObject references to runtime objects (e.g. the player transform) without singletons.
  - `StateMachine/` — a ScriptableObject-driven state machine with states, transitions and conditions as assets (designer-editable).
  - `SaveSystem/` — JSON save of inventory and location; compare with [[Save Systems and Settings Menus]].
  - `SceneManagement/` — additive scene loading with Addressables (a persistent "manager" scene plus gameplay scenes).
  - `Inventory/`, `Quests/`, `Dialogues/`, `Localization/`, `Pool/`, `Factory/`, `Menu/`, `UI/`, `Audio/` — each is a self-contained system worth reading.
- **Don't copy:** the heavy everything-is-an-asset style into a small solo game; it adds lots of files. Take the event-channel idea where decoupling matters (UI ↔ gameplay, audio).

### GDQuest Open RPG — `gdquest-demos/godot-open-rpg`
- **URL:** https://github.com/gdquest-demos/godot-open-rpg
- **Licence:** MIT (GitHub detection). **Unverified:** art licence — GDQuest usually splits code (MIT) and art; check `LICENSE` and asset folders.
- **Activity:** 2026-10-13. The README (checked 2026-11-28) says it needs Godot 4.7.2 or newer and is a work in progress.
- **What to study:** how GDQuest structures a 2D RPG: field (overworld) vs combat scenes, turn-based combat with battlers and actions, cutscenes/interactions, and signals as the glue between systems. Written by teachers, so the code is commented for learning.
- **Pairs with:** [[Godot 4 Crash Course]], [[Build a Small Game Start to Finish in Godot]], [[Dialogue and Narrative Tools]].

### Pixelorama — `Orama-Interactive/Pixelorama`
- **URL:** https://github.com/Orama-Interactive/Pixelorama
- **Licence:** MIT. **Activity:** 2026-11-27 (very active).
- **Why it's here:** a large, real **application** written in Godot (a pixel-art editor), shipped on Steam and itch.io. Shows Godot scaling beyond games.
- **What to study** (`src/`): `Autoload/` (global singletons: settings, project state), `Classes/` (project, layer, frame, cel data model), `Tools/` (one script per drawing tool behind a common interface), `UI/` (dockable panels), `Preferences/`, `Shaders/`. Look at undo/redo via Godot's `UndoRedo` and how the project file format is saved. Great reference for **editor tools inside your game** (level editors, character creators).

### learn-gdscript — `GDQuest/learn-gdscript`
- **URL:** https://github.com/GDQuest/learn-gdscript
- **Licence:** code MIT; art CC-BY 4.0 (credit GDQuest and contributors).
- **Activity:** 2026-11-24.
- **What to study:** a Godot app exported to the web that teaches GDScript with live code evaluation — useful if you want in-game tutorials or a web build pipeline.

---

## Multiplayer

### Boss Room — `Unity-Technologies/com.unity.multiplayer.samples.coop`
- **URL:** https://github.com/Unity-Technologies/com.unity.multiplayer.samples.coop · docs https://docs-multiplayer.unity3d.com
- **Licence:** Unity Companion License (Unity projects only; commercial use allowed within Unity).
- **Stack:** README badges (checked 2026-11-28): Unity 6000.0.52f1 LTS, Netcode for GameObjects 2.4.3, latest release v3.0.0. **Activity:** 2025-10-23.
- **What to study** (`Assets/Scripts/`, checked):
  - `ConnectionManagement/` — a **connection state machine** (offline, client connecting, connected, reconnecting, hosting). The best reference for "what happens when a player drops".
  - `Gameplay/Action/` — the **Action system**: abilities as data-driven actions with client-side anticipation ("cast animations hide latency").
  - `Infrastructure/` — `PubSub/` message channels, `NetworkObjectPool`, `DisposableGroup`, `UpdateRunner`, `ScriptableObjectArchitecture/`. Dependency injection via VContainer (**unverified** exact DI library version).
  - `UnityServices/` — Sessions/Lobby/Relay integration so friends can join without port forwarding.
  - `Navigation/`, `Gameplay/GameState/`, `Gameplay/UserInput/` — server-authoritative movement from click-to-move input.
- **Don't copy:** the full service stack into a 2-player prototype; start from the Netcode "bitesize" ideas and grow. Patterns map to [[Multiplayer Netcode]].

### Megacity Metro — `Unity-Technologies/megacity-metro`
- **URL:** https://github.com/Unity-Technologies/megacity-metro
- **Licence:** Unity Companion License. **Activity:** 2025-10-23.
- **What to study:** Netcode for Entities (DOTS) with prediction for a 150-player shooter; the `Documentation/` folder has a script index, assembly list and netcode attributes guide. Advanced — only if you are committed to DOTS.

### Godot networking demos
- `godotengine/godot-demo-projects/networking/`: `multiplayer_bomber` (high-level `MultiplayerAPI`, RPCs, `MultiplayerSpawner`/`Synchronizer`-style patterns), `multiplayer_pong`, `websocket_chat`, `websocket_multiplayer`, `webrtc_signaling`, `webrtc_minimal`. MIT. The fastest way to see Godot 4's RPC annotations in a working game.

### Veloren — `veloren/veloren`
- **URL:** https://gitlab.com/veloren/veloren (primary) · GitHub mirror https://github.com/veloren/veloren
- **Licence:** GPL-3.0 — study only for a closed game.
- **Activity:** 2026-11-10 on the mirror.
- **What to study** (top-level crates, checked): `common/` (shared ECS components and systems), `server/` and `client/` (authoritative server), `network/` (its own protocol crate), `voxygen/` (the game client and renderer), `world/` (procedural world: terrain, rivers, sites), `rtsim/` (real-time simulation of NPCs off-screen), `plugin/` (WASM plugin API). Great for "how do big Rust games split crates".

### Mindustry — `Anuken/Mindustry`
- **URL:** https://github.com/Anuken/Mindustry
- **Licence:** GPL-3.0 (the commercial Steam version is sold by the copyright holder; you cannot do the same with a fork unless it stays GPL).
- **Stack:** Java on the author's Arc framework; Android, iOS, desktop and server builds. **Activity:** 2026-11-18.
- **What to study** (`core/src/mindustry/`, checked): `content/` (all blocks and units defined in code), `world/` (blocks, tiles, building logic), `entities/` (component-generated entity classes), `ai/` (unit AI, flow-field pathfinding), `logic/` (in-game programmable processors), `net/` (multiplayer), `mod/` (mod loading, JS and JSON mods), `io/` (save format).

---

## AI, pathfinding and simulation

### GDQuest Steering AI Framework — `GDQuest/godot-steering-ai-framework`
- **URL:** https://github.com/GDQuest/godot-steering-ai-framework
- **Licence:** MIT. **Activity:** 2024-09-13 (quiet). **Check** the branch/release for Godot 4 support before using — it started in the Godot 3 era.
- **What to study:** composable steering behaviours (seek, flee, arrive, pursue, face, separation, cohesion, avoid collisions, follow path) blended by priority or weight — the classic Craig Reynolds set. Pairs with [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]].

### OpenTTD — `OpenTTD/OpenTTD`
- **URL:** https://github.com/OpenTTD/OpenTTD
- **Licence:** GPL-2.0 (`COPYING.md`; some third-party modules differ). The original Transport Tycoon graphics are not included; free replacement sets (OpenGFX) are used.
- **Activity:** 2026-11-28 (daily commits). **Stack:** C++ with CMake.
- **What to study** (`src/`, checked): `pathfinder/yapf/` (Yet Another PathFinder — A* over track segments with caching), `saveload/` (decades of savegame version compatibility — the gold standard for migrations), `script/` with `squirrel*.cpp` and `api/` (AI and Game Script plug-ins in Squirrel — a model for modding APIs), `network/` (lockstep multiplayer: every client runs the same simulation from the same commands), `linkgraph/` (cargo distribution), `timer/`, `widgets/` (data-driven GUI windows).
- **Lesson:** deterministic lockstep and command-based input are why a huge simulation can be multiplayer over little bandwidth. See [[Multiplayer Netcode]].

---

## Procedural generation and data-driven content

### Shattered Pixel Dungeon — `00-Evan/shattered-pixel-dungeon`
- **URL:** https://github.com/00-Evan/shattered-pixel-dungeon
- **Licence:** GPL-3.0. Based on Watabou's original Pixel Dungeon (also GPL).
- **Stack:** Java + libGDX; Android, iOS, desktop. **Activity:** 2026-11-23.
- **What to study** (`core/src/main/java/com/shatteredpixel/shatteredpixeldungeon/`, checked):
  - `levels/builders/` — place a graph of rooms (loop, line, branch builders).
  - `levels/rooms/` — room types (standard, special, secret, connection) with size rules and connection points.
  - `levels/painters/` — turn the room graph into tiles per region (sewers, prison, caves, city, halls).
  - `levels/traps/`, `levels/features/` and region classes like `SewerLevel.java`, `CavesBossLevel.java`.
  - `actors/` (turn scheduling: every actor has a "time" and acts when its turn comes), `items/` (identification, enchantments), `Dungeon.java` and `GamesInProgress.java` (save slots).
- **Lesson:** "builder → rooms → painter" is a clean three-stage pipeline you can copy *as an idea* into Godot or Unity. See [[Procedural Generation Recipes]] and [[Tilemaps and Level Design Workflow]].

### Cataclysm: Dark Days Ahead — `CleverRaven/Cataclysm-DDA`
- **URL:** https://github.com/CleverRaven/Cataclysm-DDA
- **Licence:** **CC-BY-SA 3.0** for the game (code and data), with separate licences for bundled fonts. Share-alike makes it unusable in a closed game.
- **Activity:** 2026-11-28 (very active). **Stack:** C++ engine + enormous JSON content.
- **What to study:** `data/json/` (checked: `items/`, `monsters/`, `mapgen/`, `mapgen_palettes/`, `recipes/`, `vehicles/`, `npcs/`, `effects_on_condition/`, `obsoletion_and_migration_0.I/` … `0.K/`). Lessons:
  - **Content as data** — almost every item, monster and building is JSON loaded at startup; mods add folders. The model for any game that needs lots of content without code changes.
  - **Mapgen palettes** — ASCII map templates where each character maps to terrain/furniture via a palette file.
  - **Obsoletion and migration folders** — how to rename or remove content without breaking old saves.
- **Don't copy:** JSON content files (share-alike) or code. Design your own schema.

### Veloren `world/` and Godot `3d/voxel`
- Veloren's `world/` crate generates continents, rivers and settlements (GPL-3.0; study only).
- Godot's `3d/voxel` demo (MIT) shows chunked voxel meshing in GDScript — small and copyable.

---

## Rendering, shaders and performance

### GDQuest Godot shaders — `gdquest-demos/godot-shaders`
- **URL:** https://github.com/gdquest-demos/godot-shaders
- **Licence:** code and shaders MIT; **art CC-BY-NC-SA 4.0**.
- **Activity:** 2026-11-19.
- **What to study:** a large library of 2D and 3D shaders (outlines, dissolves, water, toon shading, post-processing) with demo scenes. Copy the `.gdshader` code; replace the art. See [[Shaders and VFX Basics]].

### Unity DOTS samples — `Unity-Technologies/EntityComponentSystemSamples`
- **URL:** https://github.com/Unity-Technologies/EntityComponentSystemSamples
- **Licence:** Unity Companion License. **Activity:** 2026-11-26. README (checked): Unity 6.2 with Entities, Netcode, Physics and Entities.Graphics 1.4.
- **What to study:** `Dots101/` (Jobs 101, Entities 101 — start here), `EntitiesSamples/`, `PhysicsSamples/`, `NetcodeSamples/`, `GraphicsSamples/URPSamples/`. Small, focused scenes — the best way to learn DOTS before reading Megacity Metro.

### Universal Rendering Examples — `Unity-Technologies/UniversalRenderingExamples`
- **URL:** https://github.com/Unity-Technologies/UniversalRenderingExamples
- **Status:** README says **no longer maintained and will not work in Unity 2022 or newer** (targets 2019.3 with URP 7.2). No licence file found — treat as study only.
- **Use instead:** URP samples shipped through the Unity Package Manager in Unity 6 (**unverified** exact sample names) and the URP docs.

### Boat Attack — `Unity-Technologies/BoatAttack`
- **URL:** https://github.com/Unity-Technologies/BoatAttack
- **Licence:** Unity Companion License. Needs Git LFS. Old URP-era demo (water rendering, boat physics, AI racers). Expect major upgrade work; useful for ideas only.

### Bevy — `bevyengine/bevy`
- **URL:** https://github.com/bevyengine/bevy · examples browser https://bevyengine.org/examples/
- **Licence:** MIT OR Apache-2.0 (dual). Example assets are credited in `CREDITS.md`.
- **Activity:** 2026-11-26. Still 0.x — every release has breaking changes; read migration guides.
- **What to study** (`examples/`, checked): `ecs/` (systems, queries, events, change detection), `state/` (app states), `movement/`, `camera/`, `ui/`, `animation/`, `asset/` (hot reload), `shader/`, `stress_tests/`, `showcase/` (small complete demos), `mobile/`, `wasm/`. Each example is one file — ideal for an AI to read whole.
- **Why read it even if you use Godot/Unity:** Bevy's ECS examples are the clearest small demonstrations of data-oriented design anywhere.

---

## Genre kits

### SurvivorsStarterKit — `DarkRewar/SurvivorsStarterKit`
- **URL:** https://github.com/DarkRewar/SurvivorsStarterKit (also on the Godot asset store as "Survivors Starter Kit")
- **Licence:** MIT. **Stack:** Godot 4 with **C#** (needs the .NET build of Godot). **Activity:** 2026-04-27.
- **What to study:** wave spawning around the player, auto-firing weapons, XP pickups and level-up choices — the Vampire Survivors / Brotato loop. Look at how many enemies it handles and whether it pools them ([[Performance and Profiling in Engines]]).
- **Check before copying:** asset licences in the repo (**unverified**).

### miniSurvivor — `DrOtter3000/miniSurvivor`
- **URL:** https://github.com/DrOtter3000/miniSurvivor · **GPL-3.0** · last commit 2023-05-04. Small and readable; study only for a paid game.

### Godot "first game" demos
- `2d/dodge_the_creeps` and `3d/squash_the_creeps` are the official tutorial games (MIT). `2d/role_playing_game`, `2d/hexagonal_map`, `2d/isometric`, `2d/bullet_shower` (many bullets fast), `gui/` and `loading/` (threaded loading screens), `mobile/` (`android_iap`, `multitouch_cubes`, `sensors`) round out the set.

---

## How an AI should use these repos

1. Pick the **smallest** repo that shows the pattern (a Godot demo or Bevy example before a full game).
2. Check the **code licence and the asset licence** before suggesting a copy. Default to "rewrite in our own code" for GPL, CC-BY-SA and NC material.
3. Read one system end to end ([[Reading Other People's Code]]): input → state → physics → animation for a controller; room graph → painter → tiles for procgen.
4. Translate to the target engine and our conventions ([[Template - Godot 4 Project]], [[Template - Unity 6 Project]]). Keep the **numbers** (timers, speeds) as tunable exported variables.
5. Record what you borrowed and its licence in the project's credits file.

## Worked example

**Task:** build a small paid 2D platformer in Godot 4 with good jump feel, a save system and a settings menu, using this note to decide what to read.

1. **Jump feel:** Celeste `Source/Player/Player.cs` (MIT code; C# for XNA/FNA). Read only the jump, coyote time, jump buffer and variable-height logic, write down the constants and timings, then implement them in GDScript. Do not copy Celeste art or levels. Pair with [[Game Feel and Juice]].
2. **Godot structure:** `godotengine/godot-demo-projects` 2D platformer and controller demos (MIT) for scene and node layout that matches current Godot 4 APIs. Start the project from [[Template - Godot 4 Project]].
3. **Save and settings:** GDQuest Open RPG (see its entry above for the exact folders) for how a Godot 4 project organises shared state and UI. Check which parts are code (MIT) and which are art before copying anything. Follow [[Save Systems and Settings Menus]].
4. **Shaders (optional polish):** GDQuest Godot shaders for code only. Their art is CC-BY-NC-SA, so no commercial use of the textures.
5. **Skip:** Mindustry, Shattered Pixel Dungeon and OpenTTD (GPL, read only) and the Unity samples (wrong engine).
6. **Record:** a credits screen and a licences file listing Celeste (MIT code) and the Godot demos, and the asset sources from [[Free Game Assets & Licences]].

---

## How to use these references (quality bar)

Game repos mix code, art, audio, fonts and levels under different licences, and engines break APIs between minor versions. Check each line before borrowing:

- [ ] **Engine version matches.** Godot's latest stable on 2026-12-01 was **4.7.2** (release feed); a Godot 3 tutorial (`KinematicBody2D`, `move_and_slide(velocity)`, `yield`) is a different API. Unity: match the major (Unity 6) and render pipeline (URP/HDRP).
- [ ] **Code licence and asset licence read separately.** A MIT repo can ship CC-BY-NC art; an addon can carry its own `LICENSE` and `ATTRIBUTION.md` (Maaack's template does).
- [ ] **Repo health checked**: not archived, last push, open issues on the version you use. Addons that lag the engine by a minor version often break on import.
- [ ] **Numbers kept as tunables.** When studying feel (Celeste, phantom-camera), copy the idea and expose timings as `@export` variables; do not bury magic numbers.
- [ ] **Profiled after integration.** A behaviour-tree addon or networking library must be measured in the target scene on the lowest target device.
- [ ] **Credits updated in the same commit**, including the engine's own licence notice (see code below).

What great looks like: a game where every third-party addon is pinned to a version that matches the engine, every borrowed system is listed on an in-game credits screen with its licence, the menus and settings are complete (rebinding, audio buses, display mode, accessibility), and the feel constants are tunable in the inspector.

## More references (added 2026-12-01)

Checked 2026-12-01 via the GitHub API or the repo page, commits feed and `LICENSE` file.

| Repo | Best for | Licence | Engine | Last push |
|---|---|---|---|---|
| `Maaack/Godot-Game-Template` | Complete menus, options, pause, loading screen, credits, scene loader — a polished game shell | MIT (plus `ATTRIBUTION.md` for assets) | Godot 4 | 2026-11-24 |
| `ramokz/phantom-camera` | Cinemachine-style cameras: follow, framing, priorities, tweened transitions | MIT | Godot 4 | 2026-11-29 |
| `nathanhoad/godot_dialogue_manager` | Script-like dialogue files, branching, conditions, mutations | MIT | Godot 4 | 2026-11-29 |
| `limbonaut/limboai` | Behaviour trees + hierarchical state machines with an editor and debugger | MIT | Godot 4 (C++ module or GDExtension) | 2026-11-29 |
| `Revolutionary-Games/Thrive` | A large, long-running Godot **C#** game with modding support | **GPL-3.0** + mod-linking exception (read only) | Godot 4, C# | 2026-12-01 |
| `Cysharp/UniTask` | Allocation-free async/await for Unity | MIT | Unity | 2026-10-06 |
| `MirrorNetworking/Mirror` | High-level Unity networking: authenticators, transports, examples | MIT | Unity | 2026-11-18 |
| `MonoGame/MonoGame` | The C# framework behind Celeste-era XNA games | Ms-PL (main licence file) | MonoGame | 2026-11-30 |
| `raysan5/raylib` | Tiny C game library with ~200 single-file examples | zlib | C (many bindings) | 2026-11-30 |

### Maaack's Godot Game Template
- **Folders:** `addons/maaacks_game_template/` (`base/`, `examples/`, `extras/`, `installer/`, `ATTRIBUTION.md`, `LICENSE.txt`), plus `maaacks_scene_loader`, `maaacks_music_controller`, `maaacks_ui_sound_controller`, `plugin_updater`. Root has `AGENTS.md`.
- **Learn:** everything players expect before gameplay: main menu, options (audio buses, video, input rebinding), pause menu, loading screen with progress, credits read from a file, end screens. A sleek, complete shell that most jam games and many paid games lack. Compare with [[Sleek Game and Roblox UI References]] and [[Save Systems and Settings Menus]].

### Phantom Camera and Dialogue Manager
- **Phantom Camera:** priority-based virtual cameras with follow modes (glued, simple, group, path, framed, third-person) and tweens between them. Read it alongside [[Camera Systems]] to learn dead zones and look-ahead without writing a camera from scratch.
- **Dialogue Manager:** a `.dialogue` file format compiled to resources; conditions and mutations call game state. Learn how to keep writing out of scene files so writers can edit text and translators can export it.

### LimboAI
- **Folders:** `bt/` (behaviour tree core and tasks), `hsm/` (hierarchical state machine), `blackboard/`, `editor/` (visual editor and debugger), `demo/`, `gdextension/`, `tests/`.
- **Learn:** how a BT and an HSM work together (HSM for coarse states, BTs inside states), and how a runtime debugger shows which node is running. Pair with [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]].

### Thrive (read only)
- **Folders (`src/`):** one folder per game stage (`microbe_stage`, `multicellular_stage`, `society_stage`, `space_stage`…), `auto-evo/` (background simulation), `saving/`, `modding/`, `engine/`, `gui_common/`, `tutorial/`, `thriveopedia/`. Root has `AGENTS.md`, `simulation_parameters/` (data-driven tuning in JSON) and `test/`.
- **Licence:** GPL-3.0 with an exception that lets independent mods loaded at runtime use any licence. That helps mod authors, not a closed game: study only.
- **Learn:** organising a big Godot C# codebase, background simulation threads, data-driven parameters and a mod loader.

### Unity: UniTask and Mirror
- **UniTask:** async/await that does not allocate per frame, `PlayerLoop` timing, cancellation tied to `GameObject` lifetime. Use it instead of coroutines for complex flows in Unity 6 projects.
- **Mirror `Assets/Mirror/`:** `Core/`, `Components/` (network transform, animator), `Authenticators/`, `Transports/`, `Examples/`, `Tests/`. A long-lived, MIT-licensed reference for server-authoritative Unity networking, complementary to Boss Room (Netcode for GameObjects). See [[Multiplayer Netcode]].

### MonoGame and raylib
- **MonoGame:** the open successor of XNA. Celeste's `Player.cs` was written for XNA/FNA, so MonoGame is the natural place to run and experiment with that style of code in C#.
- **raylib `examples/`:** folders `core`, `shapes`, `textures`, `text`, `models`, `shaders`, `audio`, `others`. Each example is one short C file — the fastest way to learn a graphics or audio concept without engine noise. zlib licence: copy freely, do not misrepresent origin.

## Code: a credits screen that includes the engine licence

Not run — check before use. Godot 4.x GDScript. Godot's MIT licence requires its notice in shipped games; `Engine.get_license_text()` and `Engine.get_copyright_info()` return the engine's own notices and third-party components.

```gdscript
# credits_label.gd — attach to a RichTextLabel inside a ScrollContainer.
extends RichTextLabel

const NOTICES_PATH := "res://THIRD_PARTY_NOTICES.txt"  # your addons, fonts, art, music

func _ready() -> void:
	bbcode_enabled = true
	var parts := PackedStringArray()
	if FileAccess.file_exists(NOTICES_PATH):
		parts.append("[b]Game assets and addons[/b]\n" + FileAccess.get_file_as_string(NOTICES_PATH))
	parts.append("[b]Made with Godot Engine[/b]\n" + Engine.get_license_text())
	for component in Engine.get_copyright_info():
		var lines := PackedStringArray()
		for part in component["parts"]:
			lines.append("%s (%s)" % [", ".join(part["copyright"]), part["license"]])
		parts.append("[b]%s[/b]\n%s" % [component["name"], "\n".join(lines)])
	text = "\n\n".join(parts)
```

Pitfall: `.txt` files are not exported by default. Add `*.txt` to the export preset's "Filters to export non-resource files", or the credits will be empty in the shipped build.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Godot 3 APIs: `KinematicBody2D`, `move_and_slide(velocity, Vector2.UP)`, `yield()`, `export var`, `onready var` | Godot 4: `CharacterBody2D`, set `velocity` then `move_and_slide()`, `await`, `@export`, `@onready` |
| `connect("signal", self, "method")` string-based signals | `signal_name.connect(method)` callables |
| Godot 4 addon used on a different minor version without checking its release notes | Pin the addon version that lists your engine version |
| Copying assets because the code is MIT | Read `ATTRIBUTION.md` / asset licences separately |
| Unity `UNet` (removed) or old `Input.GetAxis` everywhere in new projects | Netcode for GameObjects or Mirror; the Input System package |
| Coroutines with `new WaitForSeconds` every frame | Cache the yield instruction or use UniTask |
| Pasting GPL game code (Thrive, Mindustry, Shattered Pixel Dungeon) into a paid game | Study the system, write your own |
| Treating Ms-PL like MIT | Ms-PL needs the licence kept with source distributions and has patent terms; read it |
| Magic numbers from a reference controller hard-coded | Export them and tune in the inspector |

## Second worked example: a small online co-op arena game in Unity

**Task:** a 2–4 player co-op wave-survival game in Unity 6 for Steam, with lobby, enemies that chase the nearest player, and upgrades between waves.

1. **Networking:** Mirror (MIT) `Examples/` and `Authenticators/` for host/client and a simple authenticator, or Boss Room for Netcode for GameObjects. Pick one; do not mix. Server-authoritative damage and upgrades.
2. **Async flows:** UniTask for lobby countdowns, wave timers and scene loading, with cancellation tied to the session.
3. **Enemy AI:** the BT + HSM split from LimboAI's design (read; it is Godot) translated into Unity — HSM states Idle/Chase/Attack, small BTs inside Attack. Pair with [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]].
4. **Survivors-style spawning and upgrades:** SurvivorsStarterKit (see Genre kits above) for wave and upgrade data shapes.
5. **Menus:** port Maaack's checklist (options, rebinding, pause, credits, loading) to Unity UI Toolkit; it is a feature list as much as code.
6. **Quality bar:** a host-migration or "host left" message, latency simulation tested (Mirror ships a latency-simulation wrapper; check its current name in `Assets/Mirror/Transports/`), credits with Mirror and UniTask MIT notices, Steam build tested on a clean machine.

## Pitfalls

- **Treating "open source" as "free to use in a paid game"** → GPL (Mindustry, Shattered PD, Veloren, OpenTTD) and CC-BY-SA (Cataclysm DDA) force your game open. Study, then rewrite.
- **Shipping GDQuest demo art** → CC-BY-NC-SA 4.0 forbids commercial use. Code is fine; art is not.
- **Copying Celeste's sprites or music** → excluded from the MIT licence. Only the C# files are covered.
- **Porting Unity sample code to Godot** → the Unity Companion License only covers Unity-dependent projects.
- **Opening Chop Chop or Boat Attack in Unity 6 and expecting it to work** → old versions; expect package errors. Read the code on GitHub instead, or open in the version listed in `ProjectSettings/ProjectVersion.txt`.
- **Using Universal Rendering Examples** → unmaintained, fails in Unity 2022+.
- **Copying a 4,000-line `Player.cs`** → copy techniques, keep your controller small and split into states.
- **Following Bevy examples from an older release** → APIs change every 0.x release; match the example tag to your Bevy version.
- **Using the steering framework without checking Godot 4 support** → confirm the branch first.

## FAQ

**What gives a Godot game complete, polished menus fastest?**
Maaack's Godot Game Template (MIT): main, options, pause, loading and credits screens plus a scene loader. Check its `ATTRIBUTION.md` for bundled assets.

**Behaviour trees in Godot without writing my own?**
LimboAI (MIT): behaviour trees plus hierarchical state machines, an editor and a debugger.

**Do I have to credit Godot?**
Yes. Godot is MIT, so its licence notice must ship with the game. `Engine.get_license_text()` returns it; see the credits code above.

**Can I copy Celeste's player code into my paid game?**
The code in `Player.cs` is MIT, so yes with the notice. The art, levels and music are not covered. It is written for XNA/FNA, so you will translate it anyway.

**Can I use GDQuest's 3D controller models in a commercial game?**
No. The code is MIT, but the art is CC-BY-NC-SA 4.0, which bans commercial use. Replace the models and textures.

**Can I use Unity's Boss Room code in my paid Unity game?**
Yes. The Unity Companion License allows use inside Unity projects, including paid ones. It does not allow use outside Unity.

**Which repo shows co-op netcode best?**
Boss Room for Unity Netcode for GameObjects, and the Godot networking demos for Godot's high-level multiplayer. See also [[Multiplayer Netcode]].

**Is Chop Chop still worth reading?**
For architecture ideas (ScriptableObject events, save system, state machines), yes. It stopped in December 2021, so don't use its Unity version or packages as a guide.

**Where do I learn procedural dungeon generation?**
Shattered Pixel Dungeon `levels/builders` and `painters`, read only because it is GPL-3.0. Pair with [[Procedural Generation Recipes]].

**Is Bevy relevant if I use Godot?**
For ECS ideas, yes (MIT or Apache-2.0). For shipping a Godot game, no.

## Unverified / changes fast

- Activity dates are as seen on 2026-11-28.
- Chop Chop and Godot Open RPG art licences — repo `LICENSE` files were checked for code only.
- SurvivorsStarterKit asset licences.
- Boss Room's DI library and its exact version; the Unity 6 URP sample names in Package Manager.
- Godot Open RPG README says "Godot 4.7.2 or newer" (as read 2026-11-28); 4.7.2-stable was the newest release in the Godot release feed on 2026-12-01, so this matches.
- Godot addon compatibility (Phantom Camera, Dialogue Manager, LimboAI, Maaack) with the next Godot minor release — check each addon's release notes.
- MonoGame's repo may contain parts under other licences (GitHub reports `NOASSERTION`); only the main `LICENSE.txt` (Ms-PL) was read.
- Whether GDQuest Steering AI has a maintained Godot 4 branch.
- Celeste PICO-8 file names (`Classic.cs`, `Emulator.cs`) were seen in the folder listing; contents not re-read.

## Sources

Checked 2026-11-28 by loading each GitHub repo page (licence, archive banner), its commits feed (latest commit), folder listings and the licence/README files quoted:
- https://github.com/NoelFB/Celeste — archived 2023-03-16; README says MIT covers repo code only, not the game or assets; `Source/Player/Player.cs`, `Source/PICO-8/` listed.
- https://github.com/godotengine/godot-demo-projects — MIT (`LICENSE.md`); 2d/3d/networking/mobile folder lists.
- https://github.com/godotengine/tps-demo — `LICENSE.md`: assets CC-BY 3.0, code MIT.
- https://github.com/gdquest-demos/godot-4-3d-third-person-controller — `LICENSE`: code MIT, art CC-BY-NC-SA 4.0.
- https://github.com/gdquest-demos/godot-shaders — `LICENSE`: code MIT, art CC-BY-NC-SA 4.0.
- https://github.com/GDQuest/learn-gdscript — `LICENSE`: code MIT, art CC-BY 4.0.
- https://github.com/gdquest-demos/godot-open-rpg — MIT; README version note.
- https://github.com/GDQuest/godot-steering-ai-framework — MIT, last commit 2024-09-13.
- https://github.com/UnityTechnologies/open-project-1 — Apache-2.0; README: development stopped December 2021; `Assets/Scripts` folder list.
- https://github.com/Unity-Technologies/com.unity.multiplayer.samples.coop — `LICENSE.md` Unity Companion License; README badges; `Assets/Scripts` and `Infrastructure` folder lists.
- https://github.com/Unity-Technologies/megacity-metro — `LICENCE.md` Unity Companion License; README (150 players, Netcode for Entities).
- https://github.com/Unity-Technologies/EntityComponentSystemSamples — Unity Companion License; README (Unity 6.2, packages 1.4).
- https://github.com/Unity-Technologies/UniversalRenderingExamples — README: no longer maintained, not for Unity 2022+.
- https://github.com/Unity-Technologies/BoatAttack — Unity Companion License; Git LFS note.
- https://github.com/Anuken/Mindustry — GPL-3.0; `core/src/mindustry` folder list.
- https://github.com/veloren/veloren — GPL-3.0; mirror of GitLab; crate list.
- https://github.com/OpenTTD/OpenTTD — `COPYING.md` GPL-2.0; `src/pathfinder/yapf`, `src/script` (Squirrel) listed.
- https://github.com/CleverRaven/Cataclysm-DDA — `LICENSE.txt` CC-BY-SA 3.0; `data/json` folder list.
- https://github.com/00-Evan/shattered-pixel-dungeon — GPL-3.0; `levels/` folder list.
- https://github.com/Orama-Interactive/Pixelorama — MIT; `src/` folder list.
- https://github.com/bevyengine/bevy — `LICENSE-MIT` + `LICENSE-APACHE`; `examples/` folder list.
- https://github.com/DarkRewar/SurvivorsStarterKit — MIT. https://github.com/DrOtter3000/miniSurvivor — GPL-3.0.
- Web search 2026-11-28 for Brotato-style open-source Godot repos — no Brotato-specific MIT repo found.

Added 2026-12-01:
- GitHub API metadata (licence, archived, last push) for Maaack/Godot-Game-Template, ramokz/phantom-camera, nathanhoad/godot_dialogue_manager, limbonaut/limboai, Cysharp/UniTask, MirrorNetworking/Mirror, MonoGame/MonoGame; repo pages, commits feeds and `LICENSE` files for raylib (zlib) and Thrive (GPL-3.0 + mod exception, read in full).
- Tree pages: Maaack `addons/`, LimboAI root, Mirror `Assets/Mirror`, raylib `examples/`, Thrive `src/`.
- https://github.com/godotengine/godot/releases — 4.7.2-stable newest 4.x release in the feed, 2026-12-01.
- Godot class reference for `Engine.get_license_text()` and `Engine.get_copyright_info()` (used in the credits code; API names from memory of the Godot 4 docs — check before use).

## Related

- [[Game Programming Patterns]] · [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]
- [[Procedural Generation Recipes]] · [[Tilemaps and Level Design Workflow]]
- [[Multiplayer Netcode]] · [[Save Systems and Settings Menus]]
- [[Physics and Collision Basics]] · [[Camera Systems]] · [[Animation in Engines]]
- [[Shaders and VFX Basics]] · [[Performance and Profiling in Engines]]
- [[Godot 4 Crash Course]] · [[Build a Small Game Start to Finish in Godot]] · [[Unity 6 Crash Course]]
- [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]]
- [[Game Engine Picker]] · [[Game Engines & Gamedev MOC]]
- [[Free Game Assets & Licences]] · [[Reading Other People's Code]] · [[Sleek Game and Roblox UI References]]
- [[Reference Repos - Roblox and Luau]] · [[Reference Repos - Mobile Apps]] · [[Reference Repos - Websites and Web Apps]]
- [[Reference Repos - Multiplayer and Game Networking]] — transports, netcode frameworks, rollback and server fleets (added 2026-12-01)
