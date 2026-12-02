---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, open-source, multiplayer, netcode, game-servers, rollback, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "21 checked open-source multiplayer and game-networking repos to learn from (Valve GameNetworkingSockets, ENet, LiteNetLib, yojimbo/netcode now under mas-bandwidth, geckos.io, Colyseus, PartyKit, Netcode for GameObjects and Boss Room, Unity NetcodeSamples, FishNet, Godot networking demos, nakama-godot, Lightyear, GGPO and GGRS, Agones now under agones-dev, Open Match, Rivet's pivot, Quake III), with licences including the Unity Companion and FishNet licences, activity on 2026-12-01, folders to study and a prediction/reconciliation core."
use-when: ["adding online multiplayer to a Godot, Unity, Bevy, web or custom-engine game", "choosing a transport library, netcode framework or room server", "learning client prediction, interpolation, delta compression or rollback from real code", "planning dedicated server hosting and matchmaking", "checking whether networking code can go into a paid game"]
stack: [csharp, unity, godot, gdscript, rust, bevy, cpp, typescript, nodejs, kubernetes]
level: advanced
---

# Reference Repos - Multiplayer and Game Networking

> [!summary] TL;DR
> - **Permissive and safe to build on:** GameNetworkingSockets, yojimbo, netcode (**BSD-3-Clause**), ENet, LiteNetLib, Colyseus, PartyKit, GGPO (**MIT**), GGRS and Lightyear (**MIT or Apache-2.0**), Agones, Open Match, nakama-godot (**Apache-2.0**), Godot demo projects (**MIT**).
> - **Licence traps:** Unity's **Netcode for GameObjects**, **Boss Room** and **EntityComponentSystemSamples** use the **Unity Companion License** (only for Unity-dependent projects). **FishNet** has its own licence: free for games, but other networking products may not use or reverse-engineer it. **Quake III** is **GPL-2.0** (study only for closed games).
> - **Moved or changed:** `networkprotocol/yojimbo` and `netcode` now live at **`mas-bandwidth/*`**; `googleforgames/agones` is now **`agones-dev/agones`**; `rivet-gg/rivet` is now **`rivet-dev/rivet`** and describes itself as an orchestrator for *agentic workloads*, not game servers. **GGPO** last changed 2024-06-26 and **lance-gg** 2024-05-11: treat both as reference, not dependencies.
> - **Best single repo per question:** prediction/reconciliation explained in code → Colyseus `PREDICTION.md` + `packages/`; production Unity co-op → **Boss Room** `Assets/Scripts/`; reliable UDP in C# → **LiteNetLib**; secure UDP connection tokens → **netcode** (mas-bandwidth); rollback → **GGRS** `examples/`; delta-compressed snapshots, the classic → **Quake III** `code/qcommon/msg.c`, `net_chan.c`; Kubernetes game-server fleets → **Agones** `examples/`.
> - **Roblox:** the engine replicates for you, but the same lessons apply to RemoteEvents (server authority, rate limits, snapshotting). See [[Remotes and Networking Patterns]].

## Use this note when
- A game needs online play and you want a real codebase to copy transport, state sync or rollback patterns from.
- You are choosing between a transport (ENet, LiteNetLib, GNS), a framework (NGO, FishNet, Colyseus, Lightyear) or a hosted backend (Nakama).
- You need dedicated servers, fleets and matchmaking and want working Kubernetes examples.
- You must know whether networking code can be shipped in a paid closed-source game.

Read something else when:
- Netcode concepts (authority, tick rates, lag compensation) → [[Multiplayer Netcode]].
- Backend services (accounts, leaderboards, Nakama, PlayFab) → [[Game Backends beyond Roblox]] and [[Reference Repos - Backends and APIs]] (Nakama is listed there).
- Unity/Godot game repos in general (Mirror is listed there) → [[Reference Repos - Godot, Unity and Indie Games]].
- Roblox networking → [[Remotes and Networking Patterns]], [[Client-Server Architecture and Remote Security]].
- Algorithms (interpolation, spatial hashing for interest management) → [[Algorithms for Games - Movement, Space and AI]].

## How an AI should use this note
- **Decide the model first** (authoritative server with prediction, deterministic lockstep, rollback, relay-only) using [[Multiplayer Netcode]], then pick a repo from the matching section.
- **Open the exact folder listed**, not the whole repo. Networking repos are large and full of platform glue.
- **Check licence and engine coupling.** Unity Companion License code is only for Unity projects; FishNet's licence restricts competing networking products.
- **Match versions.** NGO's default branch is `develop-3.x.x`; samples target specific NGO/Unity versions. Colyseus is at 0.18 (2026-12-01) with frequent API changes between minors.
- **Never copy security-sensitive code blind** (encryption, connect tokens, auth). Use the library as a dependency rather than pasting its internals.

## Quick-pick table

| Need | Repo | Licence | Last push (2026-12-01 check) |
|---|---|---|---|
| Reliable/unreliable UDP, P2P, encryption (C++) | `ValveSoftware/GameNetworkingSockets` | BSD-3-Clause | 2026-11-25 |
| Small reliable UDP (C) | `lsalzman/enet` | MIT | 2026-06-23 |
| Reliable UDP for .NET/Unity/Godot C# | `RevenantX/LiteNetLib` (NuGet 2.1.5) | MIT | 2026-11-29 |
| Client/server game protocol with secure tokens (C) | `mas-bandwidth/netcode` (was `networkprotocol/netcode`) | BSD-3-Clause | 2026-11-19 |
| Full client/server library (C++) | `mas-bandwidth/yojimbo` (was `networkprotocol/yojimbo`) | BSD-3-Clause | 2026-11-27 |
| UDP in the browser via WebRTC (Node) | `geckosio/geckos.io` | BSD-3-Clause | 2026-03-27 |
| Authoritative rooms + state sync (Node/TS, many client SDKs) | `colyseus/colyseus` (npm 0.18.12) | MIT | 2026-11-28 |
| Realtime rooms on Cloudflare edge | `partykit/partykit` | MIT | 2026-10-09 |
| Unity official netcode | `Unity-Technologies/com.unity.netcode.gameobjects` | Unity Companion License | 2026-12-01 |
| Unity production sample | `Unity-Technologies/com.unity.multiplayer.samples.coop` (Boss Room) | Unity Companion License | 2026-09-13 |
| Unity DOTS netcode samples | `Unity-Technologies/EntityComponentSystemSamples` (`NetcodeSamples/`) | Unity Companion License | 2026-11-30 |
| Unity community netcode | `FirstGearGames/FishNet` | FishNet licence (custom) | 2026-10-18 |
| Godot high-level multiplayer demos | `godotengine/godot-demo-projects` (`networking/`) | MIT | active |
| Godot client for Nakama | `heroiclabs/nakama-godot` | Apache-2.0 | 2026-11-04 |
| Bevy (Rust) netcode with prediction | `cBournhonesque/lightyear` | MIT or Apache-2.0 | 2026-11-24 |
| Rollback, original | `pond3r/ggpo` | MIT | 2024-06-26 (dormant) |
| Rollback, Rust | `gschup/ggrs` | MIT or Apache-2.0 | 2026-11-30 |
| Dedicated server fleets on Kubernetes | `agones-dev/agones` (was `googleforgames/agones`) | Apache-2.0 | 2026-12-01 |
| Matchmaking framework | `googleforgames/open-match` | Apache-2.0 | 2026-07-12 |
| Classic FPS netcode (study) | `id-Software/Quake-III-Arena` | GPL-2.0 | 2024-08-02 |
| Dormant JS framework (lesson) | `lance-gg/lance` | Apache-2.0 | 2024-05-11 |
| Changed purpose (lesson) | `rivet-dev/rivet` (was `rivet-gg/rivet`) | Apache-2.0 | 2026-12-01 |

## Licences for a paid closed-source game

| Licence | Ship in a paid closed game? | Notes |
|---|---|---|
| MIT, BSD-3-Clause, Apache-2.0 | Yes | Keep notices in your credits/legal screen; Apache needs NOTICE files carried |
| MIT OR Apache-2.0 (Rust dual) | Yes | Pick either; most Rust games ship both texts |
| Unity Companion License | Yes, **only in Unity-based projects** | Can't port the code to Godot/Unreal/custom engines |
| FishNet licence | Yes for games (section 2.d: exclusions don't apply to games developed with it) | Section 2.b: other networking products may not use, reverse-engineer or implement it; FishNet-Pro uses the same licence |
| GPL-2.0 (Quake III) | No (unless your game is GPL) | Study the ideas; re-implement |

Game clients are distributed binaries, and dedicated server builds handed to players (community servers) are too. Licence obligations apply to both.

## Transport libraries

### GameNetworkingSockets — `ValveSoftware/GameNetworkingSockets`
- **URL:** https://github.com/ValveSoftware/GameNetworkingSockets · **Licence:** BSD-3-Clause · **Activity:** 2026-11-25 · 10.1k stars.
- **What to study:** `README.md` and `README_P2P.md` (ICE/STUN P2P design), `include/steam/` (the `ISteamNetworkingSockets` API shared with Steamworks), `examples/example_chat.cpp` (complete client/server chat), `examples/trivial_signaling_server.py` (signalling for P2P), `tests/`, `vcpkg.json` (install via vcpkg).
- **Why:** the same API as Steam Networking Sockets, with message fragmentation, reliable/unreliable lanes, encryption and connection quality stats. Lets you develop off-Steam and switch to Steam's relay later ([[Steam Tools Build Guide]]).

### ENet — `lsalzman/enet`
- **URL:** https://github.com/lsalzman/enet · **Licence:** MIT · **Activity:** 2026-06-23.
- **Study:** `protocol.c` (reliable sequencing, fragmentation, bandwidth throttling) — a small, readable C codebase. Godot's high-level multiplayer uses ENet under `ENetMultiplayerPeer`.

### LiteNetLib — `RevenantX/LiteNetLib`
- **URL:** https://github.com/RevenantX/LiteNetLib · **Licence:** MIT · **Activity:** 2026-11-29 · NuGet 2.1.5.
- **Study:** delivery methods (Unreliable, ReliableOrdered, ReliableUnordered, Sequenced), NAT punch-through module, `NetDataWriter`/`NetDataReader` serialisation, the sample folder. Works in plain .NET dedicated servers, Unity and Godot C#.

### netcode and yojimbo — `mas-bandwidth/netcode`, `mas-bandwidth/yojimbo`
- **URL:** https://github.com/mas-bandwidth/netcode · https://github.com/mas-bandwidth/yojimbo · **Licence:** BSD-3-Clause · **Activity:** 2026-11-19 / 2026-11-27. Repos moved from `networkprotocol/` (old links redirect).
- **Study:** netcode's `STANDARD.md` (the connect-token protocol: a web backend issues short-lived encrypted tokens; dedicated servers accept only valid tokens, which blocks spoofing and DDoS amplification). yojimbo: `reliable/` (packet acks and reliable messages), `serialize/` (bitpacked serialisation), `matcher/` (sample matchmaker that issues tokens), `soak.cpp` (soak tests), `fuzz/`.
- **Author's writing:** Glenn Fiedler's articles on networked physics and reliable UDP (see [[Talks, Courses and Channels Worth Your Time]] and [[Blogs, Newsletters and Communities]] if listed there) explain the code.

### geckos.io — `geckosio/geckos.io`
- **URL:** https://github.com/geckosio/geckos.io · **Licence:** BSD-3-Clause · **Activity:** 2026-03-27.
- **Study:** unordered, unreliable WebRTC DataChannels from a Node server for browser games that need UDP-like behaviour. **Watch out:** slower activity; WebTransport is the newer path in browsers (check support per browser).

## Frameworks and room servers

### Colyseus — `colyseus/colyseus`
- **URL:** https://github.com/colyseus/colyseus · docs https://docs.colyseus.io · **Licence:** MIT ("Free forever… even for commercial games") · **Activity:** 2026-11-28 · npm `colyseus` 0.18.12, client `@colyseus/sdk` 0.18.10.
- **What to study** (checked): `packages/core/` (rooms, matchmaker), `packages/schema` via `serializer/` (delta-encoded state sync), `packages/presence/redis-presence/` (horizontal scaling), `packages/loadtest/`, `packages/testing/`, `packages/auth/`, `packages/monitor/`, `packages/playground/`, and top-level **`PREDICTION.md`** (client prediction guidance) and `PORTING.md`. Client SDKs for TypeScript, React, Unity, Godot, GameMaker, Defold, Construct, Haxe and C; demo games in `endel/tank-battle-multiplayer`.
- **Why:** the most complete open-source authoritative room server for web and indie games; the business model is Colyseus Cloud hosting.
- **Watch out:** API changes between 0.x minors; read the migration notes when copying older tutorials.

### PartyKit — `partykit/partykit`
- **URL:** https://github.com/partykit/partykit · **Licence:** MIT · **Activity:** 2026-10-09 · npm `partykit` 0.0.115, `partyserver` 0.5.10.
- **Study:** rooms as Cloudflare Durable Objects (one object per room, WebSocket hibernation). Good for party games, collaborative tools and turn-based games; not for 60 Hz physics shooters. PartyKit joined Cloudflare in 2024 (from knowledge); `partyserver` is the newer Workers-native library.

### Netcode for GameObjects — `Unity-Technologies/com.unity.netcode.gameobjects`
- **URL:** https://github.com/Unity-Technologies/com.unity.netcode.gameobjects · **Licence:** Unity Companion License · **Activity:** 2026-12-01 · default branch `develop-3.x.x`.
- **Study:** `NetworkVariable`, RPC attributes, `NetworkTransform` (interpolation, authority modes), scene management, the test projects. Use the package from the Unity registry, not the repo.

### Boss Room — `Unity-Technologies/com.unity.multiplayer.samples.coop`
- **URL:** https://github.com/Unity-Technologies/com.unity.multiplayer.samples.coop · **Licence:** Unity Companion License · **Activity:** 2026-09-13.
- **What to study** (`Assets/Scripts/`, checked): `ConnectionManagement/` (a connection **state machine**: offline, client connecting, connected, reconnecting, hosting — copy this structure), `Gameplay/` (actions, abilities, server-authoritative character logic), `Infrastructure/` (pub/sub message channels, dependency injection), `UnityServices/` (Lobby, Relay, Authentication), `Navigation/`, `ApplicationLifecycle/`.
- **Why:** the best production-shaped Unity co-op sample; shows how to structure a full game, not just sync a cube.

### Unity NetcodeSamples (DOTS) — `Unity-Technologies/EntityComponentSystemSamples`
- **URL:** https://github.com/Unity-Technologies/EntityComponentSystemSamples · **Licence:** Unity Companion License · **Activity:** 2026-11-30.
- **Study:** `NetcodeSamples/` (Netcode for Entities: prediction, ghost snapshots, lag compensation). Only if you are committed to DOTS.

### FishNet — `FirstGearGames/FishNet`
- **URL:** https://github.com/FirstGearGames/FishNet · **Licence:** custom (`LICENSE.md`): free, royalty-free use; **section 2.b** forbids other networking solutions from using, reverse-engineering or implementing it; **2.d** says exclusions don't apply to games made with it. **Activity:** 2026-10-18.
- **Study:** client-side prediction (v4 "PredictionV2"), tick system, observers/interest management, lag compensation. Popular alternative to NGO and Mirror for Unity.

### Godot networking demos — `godotengine/godot-demo-projects` (`networking/`)
- **Licence:** MIT. **Activity:** active.
- **What to study** (checked): `multiplayer_bomber/` (lobby + `MultiplayerSpawner`/`MultiplayerSynchronizer`), `multiplayer_pong/`, `webrtc_minimal/`, `webrtc_signaling/` (with a signalling server), `websocket_chat/`, `websocket_minimal/`, `websocket_multiplayer/`.
- **Why:** official Godot 4 patterns for RPCs and authority; start here before any Godot plugin.

### nakama-godot — `heroiclabs/nakama-godot`
- **Licence:** Apache-2.0 · **Activity:** 2026-11-04.
- **Study:** client for Nakama (auth, matchmaker, realtime matches, leaderboards) and its `NakamaMultiplayerBridge`, which plugs Nakama's relayed matches into Godot's high-level multiplayer API. Server side: Nakama in [[Reference Repos - Backends and APIs]].

### Lightyear — `cBournhonesque/lightyear`
- **URL:** https://github.com/cBournhonesque/lightyear · **Licence:** MIT or Apache-2.0 (`LICENSE-MIT`, `LICENSE-APACHE`) · **Activity:** 2026-11-24.
- **What to study** (`examples/`, checked): `simple_box/`, `simple_setup/`, `fps/`, `avian_2d/`, `avian_3d/` (physics with prediction), `deterministic_replication/`, `delta_compression/`, `network_visibility/` (interest management), `priority/` (bandwidth priority), `lobby/`, `auth/`. Has a `book/`.
- **Why:** one of the clearest modern codebases showing prediction, interpolation, rollback-on-mispredict and visibility as separate, testable systems.

## Rollback netcode

### GGPO — `pond3r/ggpo`
- **Licence:** MIT · **Activity:** 2024-06-26 (dormant). 3.6k stars.
- **Study:** `src/lib/ggpo/` — sync layer, input queue with prediction, save/load state callbacks, time sync. The design every fighting-game rollback library copies. Don't depend on it for a new project without a maintenance plan.

### GGRS — `gschup/ggrs`
- **Licence:** MIT or Apache-2.0 · **Activity:** 2026-11-30.
- **Study:** `src/` (P2P session, sync test session that re-simulates frames to catch non-determinism), `examples/ex_game/`. Bevy integration via `bevy_ggrs` (separate repo, **unverified** activity).
- **Lesson:** rollback needs a **deterministic** simulation (fixed timestep, no unordered iteration, careful floats); GGRS's SyncTest session is the tool to prove it.

## Hosting, fleets and matchmaking

### Agones — `agones-dev/agones`
- **URL:** https://github.com/agones-dev/agones · **Licence:** Apache-2.0 · **Activity:** 2026-12-01 · moved from `googleforgames/agones`.
- **What to study** (`examples/`, checked): `simple-game-server/`, `unity-simple/`, `nodejs-simple/`, `rust-simple/`, `cpp-simple/`, `xonotic/` and `supertuxkart/` (real open-source games on Agones), `allocator-client/` and `allocator-client-csharp/`, `fleet.yaml`, `fleetautoscaler.yaml`, `gameserverallocation.yaml`, webhook/WASM autoscalers.
- **Why:** the reference for running dedicated servers on Kubernetes: health checks, Ready/Allocated/Shutdown lifecycle, fleets and autoscaling.

### Open Match — `googleforgames/open-match`
- **Licence:** Apache-2.0 · **Activity:** 2026-07-12.
- **Study:** the separation of frontend (tickets), match functions (your logic) and director (assigns servers). Check whether a newer Open Match version or repo supersedes it before adopting (**unverified**).

### Rivet — `rivet-dev/rivet` (lesson)
- **Licence:** Apache-2.0 · **Activity:** 2026-12-01 · renamed from `rivet-gg/rivet`.
- **Lesson:** described on 2026-12-01 as "the orchestrator for agentic workloads". Projects change focus; if you chose it for game servers, re-check the roadmap and docs.

## Classic code to study

### Quake III Arena — `id-Software/Quake-III-Arena`
- **Licence:** GPL-2.0 · **Activity:** 2024-08-02 (archive-like).
- **What to study** (`code/qcommon/`, checked): `msg.c` (bit-level delta compression of entity and player state against the last acknowledged snapshot), `net_chan.c` (sequencing, fragmentation), `huffman.c` (adaptive compression); `code/server/` (snapshot building, `sv_snapshot.c`), `code/client/` (`cl_cgame.c` interpolation).
- **Why:** the model that most modern snapshot-interpolation netcode descends from. Re-implement ideas; don't copy into a closed game.

## Choosing a stack per game type

| Game | Model | Starting repos | Hosting |
|---|---|---|---|
| Godot co-op (2–8 players) | Host-authoritative, RPC + synchronisers | Godot `networking/` demos; nakama-godot for matchmaking | Player-hosted + Steam relay, or one VPS |
| Unity co-op | Server/host-authoritative with NGO or FishNet | Boss Room structure; FishNet prediction | Unity Relay/Lobby, Steam, or Agones for dedicated |
| Competitive shooter (indie scale) | Dedicated server, 30–60 Hz snapshots, prediction, lag compensation | Quake III ideas, Lightyear/FishNet/NetcodeSamples code, GNS or LiteNetLib transport | Dedicated VPS fleet; Agones at scale; netcode connect tokens |
| Fighting / sports 1v1 | Rollback (deterministic) | GGRS (Rust), GGPO design | P2P with relay fallback |
| Web party / turn-based | Authoritative rooms, events | Colyseus, PartyKit/partyserver | Colyseus Cloud/VPS or Cloudflare |
| Web real-time action | Authoritative + prediction over WebRTC/WebTransport | geckos.io, Colyseus `PREDICTION.md` | VPS near players |
| MMO-lite / persistent world | Sharded authoritative servers + backend | Nakama (backend), Agones (fleets), Open Match | Kubernetes or managed game hosting |
| Roblox | Engine replication + RemoteEvents | Ideas only (server authority, rate limits) | Roblox |

## Bandwidth budget maths (quick reference)

A rough per-client downstream estimate for snapshot-based games:

```text
bytes/s ≈ tick_rate × (header + visible_entities × bytes_per_entity_delta)

Example: 30 Hz × (40 B + 20 entities × 12 B) = 30 × 280 B = 8,400 B/s ≈ 67 kbit/s per client
Server upstream for 16 players ≈ 16 × 67 kbit/s ≈ 1.1 Mbit/s
```

| Lever | Typical saving | Seen in |
|---|---|---|
| Delta against last acked snapshot | 50–90% | Quake III `msg.c`, Colyseus schema, Lightyear `delta_compression` |
| Quantise floats (positions to cm, angles to 1–2 bytes) | 2–4× per field | yojimbo `serialize/` (bitpacking) |
| Interest management (only nearby/visible entities) | Scales with map size | Lightyear `network_visibility`, FishNet observers |
| Lower tick for far entities / priority accumulators | 20–60% | Lightyear `priority` |
| Unreliable channel for state, reliable only for events | Avoids head-of-line stalls | GNS lanes, LiteNetLib delivery methods |

Keep UDP payloads under ~1,200 bytes to avoid IP fragmentation on typical paths (a common rule of thumb; the libraries above fragment and reassemble larger messages for you).

## How to use these references (quality bar)
- [ ] Netcode model chosen and written down (authority, tick rate, snapshot vs RPC, prediction yes/no) before copying anything.
- [ ] Licence checked today; Unity Companion and FishNet terms understood.
- [ ] Repo location current (moved repos: mas-bandwidth, agones-dev, rivet-dev).
- [ ] Copied patterns come with tests: deterministic sync test (rollback), soak test (yojimbo `soak.cpp`), load test (Colyseus `loadtest`).
- [ ] Security: server validates every input; connect tokens or auth tickets; rate limits per connection.
- [ ] Bandwidth budget measured with a network conditioner (latency, loss, jitter) — see [[Network Ping, Jitter and Packet Loss Monitor for Games]] for measurement ideas.

## What great looks like (for a networked game built from these references)
- [ ] Plays acceptably at 150 ms RTT and 2% loss in a test harness.
- [ ] Server is authoritative over anything that matters (score, inventory, damage).
- [ ] Clients predict their own movement and reconcile without visible snapping in normal conditions.
- [ ] Remote entities are interpolated 100–150 ms in the past, not extrapolated wildly.
- [ ] Reconnection works (Boss Room's connection state machine is the model).
- [ ] Server builds run headless, report health, and shut down cleanly (Agones lifecycle).

## Worked example: online co-op for a Godot 4 indie game
**Project:** a 4-player co-op dungeon crawler (Godot 4, GDScript), Steam release, small budget.

1. **Model:** host-authoritative (one player hosts) with Steam relay later; 30 Hz ticks; client prediction only for local movement.
2. **Start:** `networking/multiplayer_bomber/` (MIT) for lobby, spawning and synchronisers; copied with notice.
3. **Transport:** Godot's ENet peer for LAN/direct play; Steam networking via a GodotSteam build for releases (GodotSteam licence checked separately, **unverified** here).
4. **Matchmaking:** Steam lobbies, so no Nakama needed. If cross-platform is added, `nakama-godot`'s multiplayer bridge (Apache-2.0) is the upgrade path.
5. **Reconnect:** connection state machine modelled on Boss Room's `ConnectionManagement/` (Unity Companion License, so **ideas only**, re-written in GDScript).
6. **Testing:** a debug menu adds artificial latency/loss; soak test runs two headless clients for an hour in CI.

## Code: client-side prediction with server reconciliation (engine-agnostic)

Not run — check before use (TypeScript 5; pure logic, so it can be unit-tested). Pattern as described in Colyseus `PREDICTION.md`, Gabriel Gambetta's articles and Lightyear's docs; written fresh for this note.

```ts
// prediction.ts
export type Input = { seq: number; dx: number; dy: number; dt: number };
export type State = { x: number; y: number };
export type ServerSnapshot = { lastProcessedSeq: number; state: State; serverTick: number };

const SPEED = 6; // units per second; must match the server

export function applyInput(s: State, i: Input): State {
  const len = Math.hypot(i.dx, i.dy) || 1; // normalise diagonal input
  return { x: s.x + (i.dx / len) * SPEED * i.dt, y: s.y + (i.dy / len) * SPEED * i.dt };
}

export class PredictedPlayer {
  private pending: Input[] = [];
  private seq = 0;
  state: State;
  constructor(start: State) { this.state = start; }

  /** Called every client tick: apply locally, remember, and return the input to send. */
  localInput(dx: number, dy: number, dt: number): Input {
    const input = { seq: ++this.seq, dx, dy, dt };
    this.state = applyInput(this.state, input);
    this.pending.push(input);
    if (this.pending.length > 256) this.pending.shift(); // cap memory if the server stalls
    return input;
  }

  /** Called when an authoritative snapshot arrives. */
  reconcile(snap: ServerSnapshot, smoothing = 0.2): void {
    // 1. drop inputs the server has already applied
    this.pending = this.pending.filter((i) => i.seq > snap.lastProcessedSeq);
    // 2. rewind to the server state and replay the rest
    let s = snap.state;
    for (const i of this.pending) s = applyInput(s, i);
    // 3. hide tiny corrections; snap on big ones (teleport, respawn, cheat correction)
    const err = Math.hypot(s.x - this.state.x, s.y - this.state.y);
    this.state = err > 2
      ? s
      : { x: this.state.x + (s.x - this.state.x) * smoothing, y: this.state.y + (s.y - this.state.y) * smoothing };
  }
}

/** Remote entities: render in the past between two buffered snapshots. */
export function interpolate(buffer: { t: number; state: State }[], renderTime: number): State | null {
  for (let k = buffer.length - 1; k > 0; k--) {
    const a = buffer[k - 1], b = buffer[k];
    if (a.t <= renderTime && renderTime <= b.t) {
      const u = (renderTime - a.t) / (b.t - a.t || 1);
      return { x: a.state.x + (b.state.x - a.state.x) * u, y: a.state.y + (b.state.y - a.state.y) * u };
    }
  }
  return buffer.at(-1)?.state ?? null;
}
```

The server must run the same `applyInput` with the same constants, clamp `dt` and reject impossible inputs (speed hacks), and send `lastProcessedSeq` with each snapshot.

## Second worked example: a browser party game
**Project:** a 2–8 player drawing-and-guessing web game with a Discord Activity version ([[Discord Activities, User Apps and the Embedded App SDK]]).

1. **Model:** turn-based with realtime chat and drawing strokes; no physics, so no prediction.
2. **Server:** PartyKit/`partyserver` (MIT) with one Durable Object per room, or Colyseus (MIT) if self-hosting on a VPS is preferred. Decision recorded in an ADR ([[Architecture Decision Records]]).
3. **State:** room state machine (`lobby → choosing → drawing → reveal → scores`) on the server; clients only send intents (`guess`, `stroke`).
4. **Strokes:** batched every 50 ms, delta-encoded points; late joiners receive a snapshot of the canvas plus the stroke log.
5. **Abuse:** per-connection rate limits, profanity filter on guesses ([[AI Content Moderation Pipelines]]), room codes not guessable.
6. **Testing:** Colyseus `loadtest`-style bots (or a k6 WebSocket script, [[Load and Soak Testing for Backends]]) with 200 rooms × 8 bots.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Linking to `networkprotocol/yojimbo`, `googleforgames/agones`, `rivet-gg/rivet` as if current | Use `mas-bandwidth/*`, `agones-dev/agones`, `rivet-dev/rivet` (and re-check Rivet's purpose) |
| Porting Boss Room or NGO code into a Godot or custom engine | Unity Companion License: Unity-only. Re-implement |
| Using FishNet code inside a networking library or tool you sell | FishNet licence 2.b forbids it |
| Copying Quake III's `msg.c` into a closed game | GPL-2.0; study only |
| Trusting client-reported positions/hits because the sample did for simplicity | Server authority; validate and clamp |
| Adding rollback to a non-deterministic simulation | Prove determinism with a sync test first (GGRS SyncTest) |
| Using TCP/WebSocket for 60 Hz shooter state and wondering about stalls | UDP-style transports (GNS, LiteNetLib, ENet, WebRTC DataChannels/WebTransport) |
| Starting a product on GGPO or lance-gg because they're famous | Dormant; use maintained successors (GGRS) or keep as reference |

## Pitfalls
- **Tick rate creep:** 60 Hz servers multiply hosting costs; most co-op games are fine at 20–30 Hz with interpolation.
- **Unbounded per-player bandwidth:** without interest management (Lightyear `network_visibility`, FishNet observers), large lobbies explode.
- **Clock drift:** sync time from server ticks, not wall clocks.
- **NAT traversal surprises:** P2P needs relay fallback (Steam Datagram Relay, Unity Relay, TURN); test on mobile and university networks.
- **Server builds with editor-only code** crash headless; run headless builds in CI.

## FAQ
**Which should a solo dev use for a Unity game?** NGO (official, Unity Companion License) or FishNet (free, active). Start from Boss Room's structure either way.

**Godot?** Built-in high-level multiplayer (ENet/WebRTC/WebSocket) plus the demos; add Nakama or Steam for matchmaking.

**Web game?** Colyseus for authoritative rooms; PartyKit/partyserver for edge rooms; geckos.io or WebTransport for UDP-like needs.

**Do I need Agones?** Only when you run many dedicated server processes and already use Kubernetes. Small games: a few VPS instances or a managed host ([[Deploying Backends Docker PaaS and VPS]]).

**Is rollback only for fighting games?** It suits any game with small state and few players where input latency matters (fighting, sports, platform fighters). Large worlds use server authority with prediction instead.

## Unverified / changes fast
- Activity dates are GitHub `pushed_at` values on 2026-12-01; a push may be CI or a bot.
- PartyKit's relationship with Cloudflare and `partyserver` as successor: from knowledge (2024), not re-checked.
- Open Match successor status and `bevy_ggrs` activity: **unverified**.
- GodotSteam licence and Steam relay details: not checked in this note.
- Colyseus 0.18 API details: read the migration guide; `PREDICTION.md` contents not reviewed line by line.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — Overwatch, Valorant, Rocket League, Halo: Reach and Fortnite Replication Graph netcode write-ups.
- [[Postmortems - Game Launches, Live Ops and Economy Failures]] — what happens when capacity, matchmaking and economies fail at launch.
- [[Talks, Courses and Channels Worth Your Time]] — GDC netcode talks (Overwatch, Rocket League, Halo).
- Gabriel Gambetta, "Fast-Paced Multiplayer" article series (client prediction, reconciliation, interpolation, lag compensation): https://www.gabrielgambetta.com/client-server-game-architecture.html (from knowledge, not re-fetched).

## Sources
- GitHub REST API `GET /repos/{owner}/{repo}` for all repos (licence, archived flag, `pushed_at`, redirects showing renames to `mas-bandwidth/*`, `agones-dev/agones`, `rivet-dev/rivet`), queried 2026-12-01.
- Licence files fetched 2026-12-01: NGO, Boss Room and EntityComponentSystemSamples `LICENSE.md` (Unity Companion License); FishNet `LICENSE.md` (sections 1.a, 2.b–2.d, 3.a); GGRS README "Licensing" (MIT or Apache-2.0).
- Folder listings scraped from GitHub pages on 2026-12-01: Colyseus `packages/`, Boss Room `Assets/Scripts/`, EntityComponentSystemSamples root, GameNetworkingSockets `examples/`, yojimbo root, GGRS `examples/`, Lightyear `examples/`, Agones `examples/`, Godot demos `networking/`, Quake III `code/qcommon/`, FishNet `Assets/`.
- Colyseus README (MIT, client SDK list, `npm create colyseus-app`), fetched 2026-12-01.
- npm/NuGet versions on 2026-12-01: `colyseus` 0.18.12, `@colyseus/sdk` 0.18.10, `partykit` 0.0.115, `partyserver` 0.5.10, LiteNetLib 2.1.5.

## Related
- [[Multiplayer Netcode]] · [[Game Backends beyond Roblox]] · [[Remotes and Networking Patterns]] · [[Client-Server Architecture and Remote Security]]
- [[Reference Repos - Godot, Unity and Indie Games]] · [[Reference Repos - Backends and APIs]] · [[Architecture Case Studies - Games and Roblox]]
- [[Algorithms for Games - Movement, Space and AI]] · [[Load and Soak Testing for Backends]] · [[Postmortems - Game Launches, Live Ops and Economy Failures]]
- [[Reference Library MOC]]
