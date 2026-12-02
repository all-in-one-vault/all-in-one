---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, multiplayer]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Multiplayer for indie games: topologies, authority, prediction, reconciliation, interpolation, lag compensation and rollback, tick-rate and latency targets per genre, bandwidth budgets, libraries and services (Steam, NGO, Mirror, FishNet, Godot high-level multiplayer), Godot and Unity code, Steam lobbies, lobby and reconnect UX, a Node.js WebSocket room server for a browser game, a testing checklist, a quality bar and common AI mistakes."
use-when: ["adding co-op or competitive multiplayer to a standalone game", "choosing between NGO, Mirror, FishNet, Photon, Steam networking or Godot's MultiplayerAPI", "implementing client prediction and server reconciliation", "deciding whether rollback netcode fits a game", "testing a networked game under lag and packet loss"]
stack: [godot, unity, unreal, steamworks, csharp, gdscript]
level: advanced
verified: 2026-11-27
---

# Multiplayer Netcode

A practical guide to online play in standalone engines. Platforms like Roblox host servers, replicate state and provide lobbies; web developers may know WebSockets but not latency hiding; in Godot, Unity or Unreal **you** choose topology, transport, hosting, and how to hide latency. Server-authority habits from Roblox or web backends still apply: [[Client-Server Architecture and Remote Security]].

> [!summary] TL;DR
> - Multiplayer roughly **multiplies the work and testing** of a game. Ship single-player first unless multiplayer *is* the game; prefer **co-op** (cheating matters less) over competitive.
> - **Topology first**: listen-server + Steam relay for co-op; dedicated servers for competitive; **rollback P2P** for fighting/precision games.
> - Action-game recipe: **server authority + client prediction + reconciliation**, remote players **interpolated ~100 ms in the past**, **lag compensation** for hitscan.
> - Library picks: Godot → built-in `@rpc` + `MultiplayerSpawner/Synchronizer` + GodotSteam; Unity → NGO, Mirror (MIT, no CCU fees) or FishNet + a Steam transport; Unreal → built-in replication.
> - **Steam networking** gives free relay and IP hiding; test with **100–200 ms latency and 1–5% loss from week one**.

## Use this note when
- You are planning any online feature (co-op, PvP, lobbies, leaderboards with live play).
- You are picking a networking library or hosting model.
- Remote players stutter, rubber-band, or hits feel unfair.
- Read instead: [[Client-Server Architecture and Remote Security]] (Roblox authority), [[Anti-Cheat Compatibility Checklist]] (anti-cheat considerations), [[Publishing Indie Games]] (Steam setup).

> Solo-dev warning: multiplayer roughly multiplies the work and testing of a game. Ship a single-player game first unless multiplayer *is* the game, and if so, prefer co-op (cheating matters less) over competitive.

## 1. Topologies

| Topology | How | Pros | Cons | Good for |
|---|---|---|---|---|
| **Dedicated server** | You run headless servers | Authoritative, fair, no host advantage | Hosting cost, ops work | Competitive, persistent worlds |
| **Listen server / host** | One player's game is the server | Free, simple | Host has zero lag, host leaving ends the match, NAT issues | Co-op, friends' games |
| **Peer-to-peer (P2P)** | Every client talks to every client | No server | Hard to keep consistent, cheating easy | Fighting games with rollback, 2–4 players |
| **Distributed authority** | Each client owns some objects, a service relays | Low cost | Trusting clients | Casual co-op |

Relays (Steam Datagram Relay, Photon cloud, Unity Relay, Epic Online Services) solve NAT traversal for listen-server/P2P games and hide IP addresses.

**Co-op indie default (2026):** listen server, Steam lobbies for invites, Steam Datagram Relay for transport. No servers to pay for; friends join from the Steam friends list.

## 2. Authority: who decides what is true

- **Server-authoritative:** clients send *inputs* ("I pressed right, frame 1042"), the server simulates and sends back *state*. Same model as Roblox server scripts. Cheat-resistant.
- **Client-authoritative:** clients send *results* ("I am at x=10", "I hit him"). Easy, feels instant, trivially cheatable. Acceptable for co-op PvE.
- **Mixed (common in co-op)**: client-authoritative movement for its own character (feels instant), server-authoritative for health, loot, doors, score.

Rule from Roblox that transfers directly: never trust the client for currency, damage, inventory, or win conditions. Validate every RPC: sender owns the object, values in range, rate-limited, cooldowns enforced server-side.

## 3. Hiding latency

### Client-side prediction
The client applies its own input immediately instead of waiting a round trip, so movement feels local.

### Server reconciliation
Gabriel Gambetta's articles explain this best. The client numbers each input and keeps a list. Each server update says "state is X, last input I processed was number N". The client drops inputs up to N, snaps to the server state, then **re-applies the inputs the server hasn't seen yet**. Result: no rubber-banding when the prediction was right, a small correction when it wasn't.

Not run — check before use.

```csharp
// Client-side prediction + reconciliation (engine-agnostic sketch)
struct InputCmd { public uint Seq; public Vector2 Move; public bool Jump; }

readonly List<InputCmd> pending = new();
uint nextSeq;

void ClientTick(float dt)
{
    var cmd = new InputCmd { Seq = nextSeq++, Move = ReadMove(), Jump = ReadJump() };
    SendToServer(cmd);
    pending.Add(cmd);
    localState = Simulate(localState, cmd, dt);   // predict immediately
}

void OnServerState(PlayerState authoritative, uint lastProcessedSeq)
{
    pending.RemoveAll(c => c.Seq <= lastProcessedSeq);
    localState = authoritative;                    // accept truth
    foreach (var c in pending)                     // replay what server hasn't seen
        localState = Simulate(localState, c, FixedDt);
    // optional: smooth the visual error over ~100 ms instead of snapping
}
```

`Simulate` must be **the same deterministic-enough code** on client and server, run on a fixed tick ([[Game Programming Patterns]]).

### Entity interpolation
Other players are rendered slightly in the past (commonly ~100 ms behind, between two received snapshots), so their movement is smooth despite packet jitter. Valve's Source engine docs describe this approach (the page could not be loaded directly, so exact defaults are **unverified** here).

Not run — check before use.

```csharp
// Snapshot interpolation buffer for one remote entity
struct Snap { public double Time; public Vector3 Pos; public Quaternion Rot; }
readonly List<Snap> buffer = new();
const double InterpDelay = 0.1;   // seconds behind the newest server time

void OnSnapshot(Snap s) { buffer.Add(s); if (buffer.Count > 32) buffer.RemoveAt(0); }

void RenderRemote(double serverNow)
{
    double renderTime = serverNow - InterpDelay;
    for (int i = buffer.Count - 1; i > 0; i--)
    {
        var a = buffer[i - 1]; var b = buffer[i];
        if (a.Time <= renderTime && renderTime <= b.Time)
        {
            float t = (float)((renderTime - a.Time) / (b.Time - a.Time));
            transform.SetPositionAndRotation(Vector3.Lerp(a.Pos, b.Pos, t), Quaternion.Slerp(a.Rot, b.Rot, t));
            return;
        }
    }
    // no bracket: hold last known (or extrapolate a little, max ~250 ms)
}
```

### Lag compensation
For hitscan weapons, the server **rewinds** other players' positions to where the shooter saw them (server time minus shooter latency minus interpolation delay), tests the hit, then restores. It favours the shooter: "I got shot behind a wall" is the trade-off. Cap the rewind window (e.g. 200–250 ms) to limit abuse (rule of thumb).

### Rollback netcode
Used in fighting games (GGPO-style) and some P2P action games. Every client runs the full simulation. When a remote input arrives late, the game **rolls back** to the last confirmed frame, applies the real input, and **re-simulates** forward to now, all within one frame. Requirements: deterministic simulation, cheap state save/load (snapshot the whole game state), fixed tick, input delay of a few frames to reduce rollbacks. Hard to retrofit; design for it from day one.

Rollback checklist:
- All gameplay state in plain structs you can copy (`SaveState()`/`LoadState()` in under ~1 ms).
- **Deterministic maths**: avoid engine physics; use fixed-point or careful integer maths; no `Dictionary` iteration order dependence; seeded RNG in state.
- Predict remote input as "same as last frame".
- 1–3 frames of input delay (tunable in options).
- Desync detection: hash the state every N frames and compare.
- Libraries: GGPO (C++), GGRS (Rust, works with Bevy via `bevy_ggrs`), Photon Quantum (Unity, commercial), Godot community rollback addons (**unverified** maintenance).

| Technique | Solves | Cost |
|---|---|---|
| Prediction | Own input lag | Need shared simulation code |
| Reconciliation | Prediction errors | Input history, replay |
| Interpolation | Jittery remote players | Remote players shown ~100 ms late |
| Lag compensation | Hitscan fairness | Server history buffer, shooter's advantage |
| Rollback | P2P input lag | Determinism, full-state snapshots |

## 4. Bandwidth basics

- Send at a fixed **tick rate** (e.g. 20–60 Hz); send inputs, not positions, from clients.
- Quantise: positions as 16-bit fixed point, rotations as compressed quaternions or yaw-only bytes.
- **Delta compression**: only send what changed since the last acknowledged snapshot.
- **Relevancy / interest management**: don't send far-away entities.
- Reliable channel for events (chat, item pickup); unreliable for frequent state (positions).
- Budget example (rule of thumb): 8 players × 20 Hz × ~40 bytes per player state ≈ 6.4 KB/s per client downstream before headers. Fine for any home connection; mobile data cares more.

## 5. Libraries and services (checked Nov 2026)

| Option | Engine | Model | Cost / licence | Notes |
|---|---|---|---|---|
| **Steamworks networking** (`ISteamNetworkingSockets`, `ISteamNetworkingMessages`) | Any (C++ API; Steamworks.NET / Facepunch.Steamworks wrappers) | Connections or UDP-like messages, reliable + unreliable | No pricing listed on the doc page; comes with Steamworks | Steam Datagram Relay routes over Valve's backbone, improves ping, protects against DoS and **hides IP addresses**; P2P relayed automatically when needed |
| **Netcode for GameObjects (NGO)** | Unity | Server-authoritative client-server; NetworkVariables + RPCs; distributed-authority mode in 2.x (needs Unity's service, **unverified** pricing) | Free Unity package | Pairs with Unity Relay/Lobby (Unity Gaming Services pricing separate); Multiplayer Play Mode for local testing |
| **Mirror** | Unity | Client-server, `NetworkBehaviour`, UNET successor | MIT, no CCU fees | Transports: KCP (default), Telepathy (TCP), WebSockets; community Steam (FizzySteam/FizzyFacepunch) and EOS transports. Used by SCP: Secret Laboratory, Dinkum, Liars Bar per its README |
| **FishNet** | Unity | Client-server | Free, see its LICENSE.md (type **unverified**) | Known for built-in prediction tools (per its docs, **unverified** here) |
| **Photon Fusion / Quantum** | Unity (Quantum is deterministic rollback-style) | Hosted cloud | **Free 100 CCU** plan for one Fusion/Quantum app, commercial use allowed; 20 CCU free plan is dev/non-commercial only; $95 one-time 100 CCU for 12 months; paid tiers from about $125/month for 500 CCU (third-party figure, verify) | CCU = concurrent users |
| **Godot high-level multiplayer** | Godot | `MultiplayerAPI`, `@rpc`, `MultiplayerSynchronizer`, `MultiplayerSpawner` | MIT (built in) | ENet and WebSocket/WebRTC peers |
| **GodotSteam** | Godot | Steam lobbies, P2P, achievements | Community, MIT (**unverified**) | Has a Steam multiplayer peer so `@rpc` works over Steam |
| **Unreal replication** | Unreal | Server-authoritative, built in | Included | CharacterMovement already predicts; Iris replication system is the newer option (**unverified** default status) |
| **Epic Online Services (EOS)** | Any | Lobbies, P2P relay, accounts, voice | Free (**unverified** limits) | Cross-store (Steam + Epic + consoles) |
| **Bevy** | Bevy | `bevy_replicon`, `lightyear`, `bevy_ggrs` (community) | MIT/Apache | Check crate versions against your Bevy version |

Picking by situation:
- **Unity, Steam co-op game:** Mirror or FishNet + a Steam transport (free), or NGO + Steam transport.
- **Unity, want hosted rooms without servers:** Photon Fusion (watch the CCU tiers).
- **Godot:** built-in high-level multiplayer + GodotSteam for Steam lobbies/relay (community plugin).
- **Fighting/precision P2P:** rollback (Photon Quantum in Unity, GGRS in Rust, or a GGPO-style library).
- **Dedicated servers:** headless Linux builds on a VPS or a game-server host (Edgegap and others; compare pricing yourself, **unverified**). Unity's Multiplay hosting changed hands in 2025 (**unverified** details): check before relying on it.

## 6. Godot example: server-authoritative RPC

Not run — check before use.

```gdscript
# player.gd
extends CharacterBody2D

@export var speed := 200.0
var input_dir := Vector2.ZERO

func _ready() -> void:
	# name each player node after its peer id when spawning
	set_multiplayer_authority(1)   # server owns simulation

func _physics_process(delta: float) -> void:
	if str(multiplayer.get_unique_id()) == name:
		var dir := Input.get_vector("left", "right", "up", "down")
		send_input.rpc_id(1, dir)            # client -> server
	if multiplayer.is_server():
		velocity = input_dir * speed
		move_and_slide()                     # position replicated by a MultiplayerSynchronizer

@rpc("any_peer", "unreliable")
func send_input(dir: Vector2) -> void:
	if multiplayer.get_remote_sender_id() != int(str(name)):
		return                               # ignore inputs for other players
	input_dir = dir.limit_length(1.0)        # validate: never trust client magnitude
```

### Godot host/join and spawning

Not run — check before use.

```gdscript
# lobby.gd  (autoload "Net")
extends Node
const PORT := 7777
const PLAYER := preload("res://player.tscn")
var players_root: Node   # set by the level; has a MultiplayerSpawner whose spawn_path points here

func host() -> void:
	var peer := ENetMultiplayerPeer.new()
	var err := peer.create_server(PORT, 4)          # max 4 clients
	if err != OK: push_error("host failed %s" % err); return
	multiplayer.multiplayer_peer = peer
	multiplayer.peer_connected.connect(_spawn)
	multiplayer.peer_disconnected.connect(_despawn)
	_spawn(1)                                       # host's own player

func join(address: String) -> void:
	var peer := ENetMultiplayerPeer.new()
	peer.create_client(address, PORT)
	multiplayer.multiplayer_peer = peer

func _spawn(id: int) -> void:
	var p := PLAYER.instantiate()
	p.name = str(id)                                # MultiplayerSpawner replicates this to clients
	players_root.add_child(p, true)

func _despawn(id: int) -> void:
	var n := players_root.get_node_or_null(str(id))
	if n: n.queue_free()
```

Set the `MultiplayerSpawner`'s *Auto Spawn List* to `player.tscn`, and add a `MultiplayerSynchronizer` to the player scene replicating `position` (and animation state). For internet play without port forwarding, swap ENet for GodotSteam's Steam peer or a WebRTC relay.

## 7. Unity Netcode for GameObjects example

Not run — check before use.

```csharp
using Unity.Netcode;
using UnityEngine;

public class NetPlayer : NetworkBehaviour
{
    public NetworkVariable<int> Health = new(100,
        NetworkVariableReadPermission.Everyone, NetworkVariableWritePermission.Server);

    [SerializeField] float speed = 5f;

    public override void OnNetworkSpawn()
    {
        Health.OnValueChanged += (oldV, newV) => Debug.Log($"HP {oldV} -> {newV}");
    }

    void Update()
    {
        if (!IsOwner) return;
        var move = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
        if (move != Vector2.zero) MoveRpc(move.normalized);
    }

    [Rpc(SendTo.Server)]                       // universal RPC attribute (NGO 1.8+/2.x)
    void MoveRpc(Vector2 dir, RpcParams rpcParams = default)
    {
        if (rpcParams.Receive.SenderClientId != OwnerClientId) return;   // validate sender
        transform.position += (Vector3)(Vector2.ClampMagnitude(dir, 1f) * speed * Time.deltaTime);
        // NetworkTransform (server-authoritative) replicates the position
    }

    [Rpc(SendTo.Server)]
    public void TakeDamageRpc(int amount)
    {
        if (amount < 0 || amount > 50) return;  // sanity check
        Health.Value = Mathf.Max(0, Health.Value - amount);
    }
}
```

(Old-style `[ServerRpc]`/`[ClientRpc]` methods ending in `ServerRpc`/`ClientRpc` still exist; check which your NGO version prefers.) Sending input via RPC every frame is simple but wasteful; a production version sends input at the tick rate.

## 8. Mirror and FishNet shapes

Not run — check before use.

```csharp
// Mirror
using Mirror;
public class MirrorPlayer : NetworkBehaviour
{
    [SyncVar(hook = nameof(OnHealthChanged))] public int health = 100;

    [Command]                                   // client -> server
    public void CmdShoot(Vector3 dir) { if (dir.sqrMagnitude <= 1.01f) RpcPlayShotFx(); }

    [ClientRpc]                                 // server -> all clients
    void RpcPlayShotFx() { /* muzzle flash, sound */ }

    void OnHealthChanged(int oldV, int newV) { /* update health bar */ }
}

// FishNet (v4-style; check the docs for your version)
using FishNet.Object;
using FishNet.Object.Synchronizing;
public class FishPlayer : NetworkBehaviour
{
    public readonly SyncVar<int> Health = new(100);

    [ServerRpc] void ServerShoot(Vector3 dir) { ObserversShotFx(); }
    [ObserversRpc] void ObserversShotFx() { }
}
```

## 9. Steam lobbies (Facepunch.Steamworks shape)

Not run — check before use.

```csharp
using Steamworks;
using Steamworks.Data;

public static class SteamLobbyService
{
    public static Lobby? Current;

    public static async System.Threading.Tasks.Task Host()
    {
        Current = await SteamMatchmaking.CreateLobbyAsync(4);     // max members
        if (Current is Lobby lobby)
        {
            lobby.SetFriendsOnly();
            lobby.SetData("game_version", "0.3.1");                 // reject mismatched clients
            lobby.SetJoinable(true);
        }
    }

    public static void Init()
    {
        // Steam overlay "Join game" / invite accepted
        SteamFriends.OnGameLobbyJoinRequested += async (lobby, friend) =>
        {
            var result = await lobby.Join();
            if (result == RoomEnter.Success) Current = lobby;
            // then: connect your transport to lobby.Owner.Id (SteamId) via the Steam transport
        };
    }
}
```

Use App ID 480 (Spacewar) only for local testing; your own App ID comes from Steamworks after paying the Steam Direct fee ([[Publishing Indie Games]]). Never commit the Steamworks Web API key.

## 10. Testing checklist

- Run 2+ instances locally (Godot: Debug → Run multiple instances; Unity: Multiplayer Play Mode package; Unreal: PIE with multiple clients).
- Simulate **100–200 ms latency, 1–5% packet loss** (Unity Transport/NGO network simulator, `clumsy` on Windows).
- Test host migration/leaving, late join, reconnect, and NAT (two different home networks).
- Log desyncs with frame numbers.
- Version-check on join (reject clients with a different build).
- Test with a friend on a different continent before announcing online play.
- Soak test: leave a session running for an hour (leaks, drift).

## Decision guide

| Game | Topology | Stack |
|---|---|---|
| 2–4 player co-op, PC | Listen server + Steam relay | Godot+GodotSteam, Unity+Mirror/FishNet+Steam transport, Unreal+OSS Steam |
| 8–16 player casual party | Listen server or Photon rooms | Photon Fusion, NGO + Relay |
| Competitive shooter | Dedicated servers, lag compensation | Unreal replication, FishNet/NGO dedicated |
| 1v1 fighting / platform fighter | Rollback P2P | GGPO/GGRS/Quantum |
| Turn-based / async | Server + database (HTTP) | Any backend ([[Choosing a Backend as a Solo Dev]]) |
| MMO | Don't, as a solo dev | — |

## 11. Godot 4 high-level multiplayer: the API by name

| Piece | What it does | Gotchas |
|---|---|---|
| `@rpc(mode, sync, transfer_mode, channel)` | Marks a function callable over the network. `mode`: `"authority"` (default: only the node's multiplayer authority may call it) or `"any_peer"`. `sync`: `"call_remote"` (default) or `"call_local"` (also runs on the caller). `transfer_mode`: `"reliable"`, `"unreliable"`, `"unreliable_ordered"`. `channel`: int | Arguments must be Variant-serialisable; the function must exist on the **same node path** on every peer |
| `rpc("fn", args)` / `fn.rpc(args)` / `fn.rpc_id(peer_id, args)` | Call on all peers / one peer | Server is always peer id `1` |
| `multiplayer.get_remote_sender_id()` | Who called the RPC that is running now | Validate everything against this id |
| `set_multiplayer_authority(id)` / `is_multiplayer_authority()` | Who "owns" a node (default: server, id 1) | Authority is per node; set it on the player node and its synchronizer before it enters the tree on every peer (in `_enter_tree`) |
| `MultiplayerSpawner` | Replicates instancing of scenes listed in *Auto Spawn List* under its *Spawn Path* | Only the authority (server by default) may add those children; clients get them automatically |
| `MultiplayerSynchronizer` | Replicates listed properties from the authority to others; per property: *Spawn* (sent once at spawn), *Replicate* (`Always`/`On Change`/`Never`) | `replication_interval` and `delta_interval` (seconds; 0 = every network frame) control bandwidth; visibility filters for interest management |
| `ENetMultiplayerPeer` | UDP transport: `create_server(port, max_clients)`, `create_client(address, port)` | Needs port forwarding for internet play; use a Steam or WebRTC peer instead |
| `WebSocketMultiplayerPeer`, `WebRTCMultiplayerPeer` | Browser-friendly transports | Web exports can't host ENet; WebRTC needs a signalling server |
| `multiplayer.peer_connected/peer_disconnected/connected_to_server/connection_failed/server_disconnected` | Lifecycle signals | Handle `server_disconnected` by returning to the menu cleanly |

Default ENet channels and tick: the network "frame" is processed each idle frame by default; physics-driven state should be read in `_physics_process` on the authority and synchronised with a fixed `replication_interval` (for example `1.0 / 30.0`).

## Worked example

**Goal:** turn Orb Rush ([[Build a Small Game Start to Finish in Godot]]) into a **2-player online co-op** game in Godot 4.7 with the **mixed authority** model from section 2: each client is authoritative for its own movement (instant feel, cheating is harmless in co-op), while the **host** is authoritative for orbs, enemies, score, combo and game over. The same structure works over ENet on a LAN or GodotSteam's Steam peer on the internet.

### Who owns what

| Thing | Authority | Replication |
|---|---|---|
| Each player's position/velocity | That player's peer | `MultiplayerSynchronizer` on the player, 30 Hz, unreliable |
| Enemies (spawn, movement) | Host | `MultiplayerSpawner` + synchronizer (position, rotation), 20 Hz |
| Orbs | Host | `MultiplayerSpawner`; pickup via an RPC **request** the host validates |
| Score, combo, state | Host | Reliable RPC broadcast on change |
| Hit detection (enemy touches a player) | Host | Host decides deaths; clients only show them |

### Scenes and authority setup

Not run — check before use.

```gdscript
# scripts/net_player.gd  (player scene root; the scene also has a MultiplayerSynchronizer "Sync"
# replicating position and velocity with Replicate = Always, replication_interval = 0.033)
extends CharacterBody2D
@export var max_speed := 320.0
@export var accel := 2600.0
@export var friction := 2200.0

func _enter_tree() -> void:
	# node name is the peer id, set by the host when spawning ("1", "2345678", ...)
	set_multiplayer_authority(name.to_int())
	$Sync.set_multiplayer_authority(name.to_int())

func _ready() -> void:
	add_to_group("player")
	$Visual.modulate = Color("#F8F4E3") if is_multiplayer_authority() else Color("#9AD1FF")

func _physics_process(delta: float) -> void:
	if not is_multiplayer_authority():
		return                                # remote copies are moved by the synchronizer
	var input := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	var rate := accel if input != Vector2.ZERO else friction
	velocity = velocity.move_toward(input * max_speed, rate * delta)
	move_and_slide()
```

Remote players will look slightly jumpy at 30 Hz. Smooth them on the receiving side: keep the synchronised value in a `net_position` property instead of `position`, and on non-authority peers `position = position.lerp(net_position, 1.0 - exp(-20.0 * delta))`. That is a cheap form of the snapshot interpolation in section 3.

### Host: spawning players

Not run — check before use.

```gdscript
# scripts/autoload/net.gd  -> "Net"
extends Node
const PORT := 7777
const PLAYER := preload("res://scenes/net_player.tscn")
var players_root: Node   # set by main.gd: the node the MultiplayerSpawner watches

func host() -> void:
	var peer := ENetMultiplayerPeer.new()
	if peer.create_server(PORT, 1) != OK:      # 2-player co-op: one remote client (max_clients does not count the host)
		push_error("Could not host on port %d" % PORT); return
	multiplayer.multiplayer_peer = peer
	multiplayer.peer_connected.connect(_add_player)
	multiplayer.peer_disconnected.connect(_remove_player)
	_add_player(1)                               # the host plays too

func join(address: String) -> void:
	var peer := ENetMultiplayerPeer.new()
	peer.create_client(address, PORT)
	multiplayer.multiplayer_peer = peer
	multiplayer.server_disconnected.connect(func(): get_tree().change_scene_to_file("res://scenes/menu.tscn"))

func _add_player(id: int) -> void:
	if not multiplayer.is_server(): return
	var p := PLAYER.instantiate()
	p.name = str(id)                             # name carries the authority id to every peer
	p.position = Vector2(560 + 160 * players_root.get_child_count(), 360)
	players_root.add_child(p, true)              # readable names needed for replication

func _remove_player(id: int) -> void:
	var p := players_root.get_node_or_null(str(id))
	if p: p.queue_free()
```

In `main.tscn`, add two `MultiplayerSpawner`s: one with *Spawn Path* → `Players` and `net_player.tscn` in its auto-spawn list, one with *Spawn Path* → `Spawner` listing `enemy.tscn` and `orb.tscn`. Change the spawner and enemy scripts to early-return on `not multiplayer.is_server()`, so only the host spawns and steers enemies; give `enemy.tscn` a `MultiplayerSynchronizer` for `position` and `$Visual:rotation` at `replication_interval = 0.05`. Enemies target the **nearest** player instead of `get_first_node_in_group("player")`.

### Orbs: client asks, host decides

Not run — check before use.

```gdscript
# scripts/net_orb.gd  (orb scene root, Area2D)
extends Area2D
@export var points := 10
var _taken := false

func _ready() -> void:
	body_entered.connect(_on_body)

func _on_body(body: Node2D) -> void:
	# only the peer that owns the touching player reports it
	if body.is_in_group("player") and body.is_multiplayer_authority():
		request_collect.rpc_id(1)

@rpc("any_peer", "call_local", "reliable")
func request_collect() -> void:
	if not multiplayer.is_server() or _taken: return
	var sender := multiplayer.get_remote_sender_id()
	if sender == 0: sender = 1                   # local call on the host
	var player := get_node_or_null("/root/Main/Players/%d" % sender) as Node2D
	# validate: the claimed player really is close (allow for latency: 60 px slack)
	if player == null or player.global_position.distance_to(global_position) > 10.0 + 12.0 + 60.0:
		return
	_taken = true
	GameNet.add_points.rpc(points)               # host broadcasts score
	queue_free()                                 # MultiplayerSpawner removes it on clients too
```

Not run — check before use.

```gdscript
# scripts/autoload/game_net.gd  -> "GameNet"  (host-authoritative score; wraps the existing Game autoload)
extends Node

@rpc("authority", "call_local", "reliable")
func add_points(points: int) -> void:
	Game._on_orb(Vector2.ZERO, points, 0)        # reuse the single-player scoring on every peer

@rpc("authority", "call_local", "reliable")
func end_run() -> void:
	Game._on_died(Vector2.ZERO)
```

Deaths: the host checks enemy–player overlaps (the player's `Hurtbox` signal still fires on the host's copy of every player) and calls `GameNet.end_run.rpc()` when the **last** living player is caught, for co-op revive rules, or on the first catch for "one life shared". Because `add_points` runs on every peer with the same arguments in the same order (reliable, from one sender), score and combo stay identical without syncing them.

**Validation is the Roblox lesson again:** the orb RPC is `any_peer`, so a modified client could spam it. The host's `_taken` flag, the distance check and `rpc_id(1)` keep that harmless; rate-limit to one request per orb per peer if you see spam ([[Client-Server Architecture and Remote Security]]).

**Test it:** Debug → Customize Run Instances → 2 instances, one with a `--host` feature tag. Then use `clumsy` on Windows with 150 ms lag and 3% loss: your own movement must still feel instant, remote players smooth, and orbs must never be collected twice (watch the score jump by exactly 10 × combo).


## What great looks like (multiplayer acceptance checklist)

- [ ] **Authority table written**: for every piece of state (position, health, score, inventory, doors), who decides, who predicts, who only displays.
- [ ] **Feels local at 100 ms**: with 100 ms RTT and 1% loss simulated, the local player's movement shows no visible delay or rubber-banding in normal play.
- [ ] **Survives bad networks**: at 250 ms RTT and 5% loss the game stays playable (degraded, not broken); at disconnect, players see a clear message and can rejoin.
- [ ] **Every client message validated** on the authority (rate, range, cooldown, ownership); nothing trusts a client's claimed result.
- [ ] **Bandwidth measured** per client per second at peak player count, within the budget below.
- [ ] **Join-in-progress works**: late joiners receive full current state, not only future deltas.
- [ ] **Host migration or graceful end** decided and implemented for listen-server co-op.
- [ ] **Lobby UX**: invite through Steam friends/overlay, ready-up, kick (host), visible ping, clear errors for version mismatch.
- [ ] **Two-machine and four-client tests** run every week (Godot: multiple instances from the editor; Unity: Multiplayer Play Mode).

## Tick rates and latency targets by genre (rules of thumb)

| Genre | Server tick / send rate | Interpolation delay | Comfortable RTT | Playable RTT | Notes |
|---|---|---|---|---|---|
| Co-op action / arena (2–4 players) | 20–30 Hz | ~100 ms (2–3 snapshots) | < 100 ms | < 200 ms | Mixed authority is fine (cheating matters less) |
| Competitive shooter | 30–64 Hz (higher in big titles) | 50–100 ms | < 60 ms | < 120 ms | Lag compensation for hitscan; dedicated servers |
| Fighting / precision 1v1 | 60 Hz input exchange | — (rollback) | < 80 ms | < 150 ms with rollback | Deterministic simulation required |
| Turn-based / card / board | Event-driven | — | anything | 1 s+ | Reliable messages only; can be HTTP + push |
| Racing | 20–30 Hz | 100 ms + extrapolation | < 100 ms | < 200 ms | Visual smoothing matters more than precision |
| Party / casual web (Discord Activity, browser) | 10–20 Hz | 100–150 ms | < 150 ms | < 300 ms | Keep messages small; mobile networks |

### Bandwidth budget per client (downstream, rule of thumb)

| Target | Budget | Why |
|---|---|---|
| PC/console home broadband | ≤ 50–100 KB/s for small indie games | Plenty of headroom; spikes hurt more than averages |
| Mobile data | ≤ 10–20 KB/s | Data caps and radio power |
| Web/WebSocket | ≤ 20–50 KB/s | TCP head-of-line blocking amplifies loss; keep messages small |

Upstream from clients should be tiny: inputs (a few bytes) at the tick rate.

## Lobby, invite and reconnect UX

| Moment | Players expect |
|---|---|
| Inviting friends | Steam overlay invite / "Join game" from the friends list works even when the game isn't running (launch with the connect argument) |
| Lobby | Player list with ping, ready toggles, host settings visible to all, chat or emotes, kick for host |
| Starting | Countdown that cancels if someone un-readies; loading screen shows who's still loading |
| Version mismatch | "Your friend is on version 1.2.0, you're on 1.1.4 — update to join" instead of a silent failure |
| Disconnect | "Connection lost — reconnecting (10 s)…" then rejoin into the same session if it still exists |
| Host leaves (listen server) | Host migration, or end the session with results saved and a clear message |

## Second worked example: an authoritative WebSocket room server for a browser game

**Goal:** a 2–8 player browser game (canvas, Phaser or a Godot web export) with a small Node.js server that owns the game state, runs a fixed tick, validates inputs and sends compact snapshots. This is the same server-authority model as the Godot and Unity sections, outside an engine. Discord Activities use the same shape ([[Discord Activities, User Apps and the Embedded App SDK]]); general backend practices: [[Game Backends beyond Roblox]].

Not run — check before use (Node.js 20+, `ws` 8.x).

```typescript
// server.ts - one room, fixed 20 Hz tick, input validation, snapshots
import { WebSocketServer, WebSocket } from "ws";

type Input = { seq: number; dx: number; dy: number };       // -1..1 each
type Player = { id: string; x: number; y: number; lastSeq: number; inputs: Input[]; ws: WebSocket; msgCount: number };

const TICK_HZ = 20, SPEED = 220, ARENA = { w: 1280, h: 720 };
const MAX_INPUTS_PER_SEC = 70;                               // 60 fps client + slack
const players = new Map<string, Player>();
const wss = new WebSocketServer({ port: 8081, maxPayload: 1024 });   // reject huge messages
let nextId = 1;

wss.on("connection", ws => {
  if (players.size >= 8) { ws.close(1013, "room full"); return; }
  const p: Player = { id: String(nextId++), x: 640, y: 360, lastSeq: 0, inputs: [], ws, msgCount: 0 };
  players.set(p.id, p);
  ws.send(JSON.stringify({ t: "welcome", id: p.id, tick: TICK_HZ }));

  ws.on("message", raw => {
    if (++p.msgCount > MAX_INPUTS_PER_SEC) return;           // rate limit (reset every second below)
    let m: any;
    try { m = JSON.parse(raw.toString()); } catch { return; }
    if (m?.t !== "in" || !Number.isInteger(m.seq) || m.seq <= p.lastSeq) return;
    const dx = Math.max(-1, Math.min(1, Number(m.dx) || 0));
    const dy = Math.max(-1, Math.min(1, Number(m.dy) || 0));
    p.inputs.push({ seq: m.seq, dx, dy });
    if (p.inputs.length > 10) p.inputs.shift();              // don't let a client queue unlimited work
  });
  ws.on("close", () => players.delete(p.id));
});

setInterval(() => { for (const p of players.values()) p.msgCount = 0; }, 1000);

setInterval(() => {
  const dt = 1 / TICK_HZ;
  for (const p of players.values()) {
    // apply all inputs received since the last tick; each represents one client frame (~1/60 s)
    for (const i of p.inputs) {
      const len = Math.hypot(i.dx, i.dy) || 1;
      const k = Math.min(1, len) / len;                      // normalise diagonals
      p.x = Math.max(0, Math.min(ARENA.w, p.x + i.dx * k * SPEED / 60));
      p.y = Math.max(0, Math.min(ARENA.h, p.y + i.dy * k * SPEED / 60));
      p.lastSeq = i.seq;
    }
    p.inputs.length = 0;
  }
  const snapshot = JSON.stringify({
    t: "s", time: Date.now(),
    p: [...players.values()].map(p => [p.id, Math.round(p.x), Math.round(p.y), p.lastSeq]),
  });
  for (const p of players.values()) if (p.ws.readyState === WebSocket.OPEN) p.ws.send(snapshot);
}, 1000 / TICK_HZ);
```

Client side: send `{t:"in", seq, dx, dy}` every frame and apply the same movement locally (prediction); keep unacknowledged inputs; on each snapshot, set your position to the server's and replay inputs with `seq > lastSeq` (reconciliation, section 3); render other players ~100 ms in the past between the two surrounding snapshots (interpolation).

**Edge cases:** the server trusts one input per client frame, so a modified client sending inputs faster than 60 Hz is capped by the rate limit and the 10-input queue; JSON is fine at this scale (switch to binary with typed arrays when bandwidth matters); behind a proxy, enable `permessage-deflate` only if CPU allows; run rooms in separate processes or workers as player counts grow ([[Game Backends beyond Roblox]]). **Check it works:** open four browser tabs, throttle one to "Slow 3G" in DevTools: the throttled player sees others smoothly (interpolation) and their own movement responds instantly (prediction), with small corrections only.

## Common AI mistakes with netcode

| Mistake | Fix |
|---|---|
| Clients send positions and the server accepts them (in competitive games) | Clients send inputs; server simulates; validate everything |
| Everything on reliable channels | Reliable for events, unreliable (or latest-only) for frequent state |
| Applies remote snapshots directly (jittery) | Interpolate ~100 ms in the past |
| No prediction for the local player | Predict locally, reconcile on server state |
| Tests only on localhost | Simulate latency, jitter and loss from week one (section 10) |
| `Time.deltaTime`-based simulation across machines | Fixed tick on the authority; deterministic where rollback is used |
| Forgets late joiners | Send a full state on join, then deltas |
| Hosts dedicated servers for a 4-player co-op game | Listen server + Steam relay is cheaper and simpler |
| Trusts client-side hit detection in PvP | Server-side hits with lag compensation, or validated claims |
| Unlimited message size and rate | `maxPayload`, rate limits and input queue caps |

## Pitfalls
- **Adding multiplayer late.** Retrofitting authority and prediction means rewriting gameplay. Decide before the vertical slice.
- **Trusting client RPC arguments** (damage, position jumps, item IDs). Validate like Roblox remotes.
- **Sending transforms every frame reliably.** Use unreliable, tick-rate snapshots.
- **Using engine physics for rollback.** Not deterministic.
- **Not testing with real latency.** LAN hides every bug.
- **Shipping without a version check** → cryptic desyncs between patch versions.
- **Hard-coding Spacewar (480)** into a release build.

## FAQ

**Should Orb Rush-sized games even be multiplayer?** Usually not for v1. If you do it, couch co-op (one machine, two controllers) is far cheaper than online and needs no netcode at all.

**Which Godot transport for internet play without port forwarding?** GodotSteam's Steam multiplayer peer (Steam Datagram Relay, IP hiding) for Steam games; WebRTC with a signalling server for web builds.

**Mirror, FishNet or NGO for a Unity co-op game?** Any works. Mirror and FishNet are free with Steam transports and large communities; NGO is Unity's official package and pairs with Unity Relay/Lobby (section 5).

**Do I need dedicated servers?** Not for co-op. Use listen servers with a relay. Dedicated servers are for competitive games where host advantage and cheating matter.

**Why does my remote player stutter even on LAN?** You are applying network updates directly to position at the replication rate. Interpolate remote entities 50–100 ms behind (section 3) or lerp toward the received value.

**How do I stop cheating in co-op?** Mostly you don't need to; protect only shared, persistent or competitive data (leaderboards, unlocks) on the host or a server, and validate RPC arguments.

**Can I test multiplayer alone?** Yes: run several instances locally, add artificial latency and loss, and test with a friend on another network before announcing online play (section 10).

**Is rollback worth it for an action game?** Only for 1v1 or small P2P games with tight timing (fighting, platform fighters). It needs deterministic simulation from day one.

**What tick rate should my game use?** 20–30 Hz for co-op action and casual games, 30–64 Hz for competitive shooters, event-driven for turn-based games (table above). Higher rates cost bandwidth and CPU with diminishing returns for small games.

**Can a browser game do real-time multiplayer?** Yes, over WebSockets (TCP) for small player counts and casual genres, or WebRTC data channels / WebTransport for unreliable messaging; the second worked example shows the authoritative shape.

**Do I need host migration?** For co-op on a listen server, either implement it or end the session gracefully with progress saved; players accept a clean end more than a frozen game.

## Unverified / changes fast
- NGO 2.x distributed authority availability and Unity Gaming Services pricing.
- Photon pricing tiers (third-party figure); FishNet licence type.
- Unity Multiplay hosting ownership change; dedicated hosting prices.
- EOS free limits; Iris status in Unreal 5.8.
- GodotSteam licence and Steam peer details per Godot version.

- Tick-rate and RTT targets are genre rules of thumb, not standards.
- `ws` package option names (`maxPayload`) for the current major version.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — Overwatch netcode (GDC 2017), Valve Source shooter netcode, Valorant's 128-tick servers, Rocket League physics netcode (GDC 2018), Halo: Reach prioritised replication, Factorio lockstep and Fortnite's Replication Graph.
- [[Reference Repos - Godot, Unity and Indie Games]] — Boss Room (NGO co-op sample), Megacity Metro, Godot networking demos, Veloren and Mindustry.
- [[Talks, Courses and Channels Worth Your Time]] — GDC networking and architecture talks section.
- Gabriel Gambetta, "Fast-Paced Multiplayer" series — https://www.gabrielgambetta.com/client-server-game-architecture.html
- Gaffer On Games networking articles — https://gafferongames.com/
- Godot high-level multiplayer docs — https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html
- Steamworks networking overview — https://partner.steamgames.com/doc/features/multiplayer/networking

- [[Game Backends beyond Roblox]] — hosting, matchmaking and persistence options for the server side.
- `ws` (Node.js WebSocket library) — https://github.com/websockets/ws

## Sources
- https://www.gabrielgambetta.com/client-side-prediction-server-reconciliation.html (prediction and reconciliation)
- https://partner.steamgames.com/doc/features/multiplayer/networking (Steam networking, SDR, IP hiding)
- https://github.com/MirrorNetworking/Mirror (MIT, transports, users)
- https://github.com/FirstGearGames/FishNet
- https://doc.photonengine.com/photon/current/pricing (via search result summary)
- https://crux.supercraft.host/blog/photon-fusion-pricing-2026/ (third-party pricing figures)
- https://docs.unity3d.com/Packages/com.unity.netcode.gameobjects@latest/ (NGO docs)
- https://gafferongames.com/post/fix_your_timestep/
- https://docs.godotengine.org/en/stable/tutorials/networking/high_level_multiplayer.html (Godot MultiplayerAPI; from docs structure, checked 2026-11, **unverified** exact page text)

- Gabriel Gambetta, "Fast-Paced Multiplayer" series (client prediction, reconciliation, interpolation) — https://www.gabrielgambetta.com/client-server-game-architecture.html (well-known reference; not re-fetched 2026-12-01)

## Related
- [[Client-Server Architecture and Remote Security]] · [[Anti-Cheat Compatibility Checklist]]
- [[Game Programming Patterns]] (fixed tick, command pattern) · [[Physics and Collision Basics]]
- [[Publishing Indie Games]] (Steamworks) · [[Steam Tools Build Guide]]
- [[Choosing a Backend as a Solo Dev]] · [[Game Engines & Gamedev MOC]]
