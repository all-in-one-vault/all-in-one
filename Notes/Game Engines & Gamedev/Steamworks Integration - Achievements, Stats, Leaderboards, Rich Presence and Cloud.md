---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, steam, steamworks, achievements, leaderboards, rich-presence, cloud-saves, godot, unity, unreal]
source: claude-chat
cssclasses: [sec-gamedev]
type: walkthrough
summary: "Integrate Steamworks features beyond publishing in Godot (GodotSteam), Unity (Steamworks.NET / Facepunch.Steamworks) and Unreal: SDK 1.65 setup and init, a platform-services interface with a null fallback, achievements and stats (SetAchievement, SetStat, StoreStats rate limits, progress popups; RequestCurrentStats no longer needed), leaderboards (find, upload with 10-per-10-minute limit, download global/friends/around-user, details), rich presence (30 keys, steam_display localisation tokens, player groups), Steam Cloud (Auto-Cloud vs ISteamRemoteStorage), overlay pause, Steam Deck helpers, testing on fresh accounts and what can be cheated."
use-when: ["adding Steam achievements, stats or leaderboards to a Godot, Unity or Unreal game", "showing rich presence text in the Steam friends list", "choosing between Steam Auto-Cloud and the Remote Storage API for saves", "keeping a game working on itch.io, web and other stores without Steam", "testing and resetting achievements during development"]
stack: [steamworks, godot, unity, unreal, gdscript, csharp, cpp, typescript]
level: intermediate
verified: 2026-12-01
---

# Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud

> [!summary] TL;DR
> - **Current SDK: Steamworks SDK 1.65** (July 2026; updating is recommended, not required). Wrappers: **GodotSteam** GDExtension 4.23.2 (asset library, 2026-11-01), **Steamworks.NET** (Unity; NuGet `Steamworks.NET.AnyCPU` 2026.165.3 targets SDK 1.65), **Facepunch.Steamworks** (native package 1.65.1), Unreal **Online Subsystem Steam** plugin.
> - Put Steam behind a **platform-services interface** (`unlock`, `set_stat`, `upload_score`, `set_presence`) with a **Null** implementation for itch.io, web, DRM-free and tests. Gameplay never calls Steam directly.
> - Achievements/stats: define them in **App Admin → Stats & Achievements** and **publish**. In code: `SetAchievement`/`SetStat` change memory only; `StoreStats` uploads and shows the popup. `StoreStats` is **rate limited** ("minutes, not seconds") — call it on unlock and at checkpoints, not every frame. `RequestCurrentStats` is **deprecated and no longer needed**: Steam loads stats before launch.
> - Leaderboards: `FindLeaderboard` (created in App Admin) or `FindOrCreateLeaderboard`; `UploadLeaderboardScore` is limited to **10 uploads per 10 minutes** with one call in flight; `DownloadLeaderboardEntriesForUsers` takes ≤ 100 users. Scores are client-submitted, so treat them as **cheatable** unless validated by your own server.
> - Rich presence: up to **30 keys** per user; `steam_display` names a **localisation token** from a rich presence file you upload in Steamworks; `steam_player_group` + `steam_player_group_size` group friends in the same party. Steam Cloud: **Auto-Cloud** (no code, configure paths) for most games; the Remote Storage API only when you need control.

## Use this note when
- Your game is on Steam (or about to be) and you want achievements, stats, leaderboards, rich presence, cloud saves or overlay handling.
- You need one codebase that ships on Steam and on stores without Steam.
- Achievements don't unlock, unlock twice, or only show after restarting the game.
- Read first: [[Publishing Indie Games]] (Steam Direct, SteamPipe uploads, store setup, a small GodotSteam achievements example).
- Read instead: [[Modding Support and Steam Workshop in Your Own Game]] for Workshop/UGC; [[Multiplayer Netcode]] for Steam lobbies and networking; [[Save Systems and Settings Menus]] for save formats; [[Steam Tools Build Guide]] for non-game software on Steam.

## Feature map

| Feature | Steam interface | What players see | Effort |
|---|---|---|---|
| Achievements | `ISteamUserStats` | Popup, profile showcase, global % | Low |
| Stats | `ISteamUserStats` | Progress bars on stat-linked achievements; profile stats if exposed | Low |
| Leaderboards | `ISteamUserStats` | In-game boards; Steam community page for boards set up in App Admin | Medium |
| Rich presence | `ISteamFriends` | "Arena 3 · Wave 12" in the friends list; join button | Low |
| Steam Cloud | Auto-Cloud (config) or `ISteamRemoteStorage` | Saves sync across PCs and Steam Deck | Low (Auto-Cloud) |
| Overlay | `ISteamFriends` callbacks | Shift+Tab overlay; your game pauses | Low |
| Steam Input | `ISteamInput` | Controller config per game | Medium (optional; engines' input often enough) |
| Timeline | `ISteamTimeline` (SDK 1.60+) | Markers in Steam's game recording timeline | Low (optional) |
| Workshop | `ISteamUGC` | Mods | See the modding note |
| Lobbies / networking | `ISteamMatchmaking`, `ISteamNetworkingSockets` | Invites, join | See netcode note |

## Setup per engine

| Engine | Wrapper | Notes |
|---|---|---|
| Godot 4.7 | **GodotSteam** GDExtension (asset library / Godot asset store) or the pre-compiled module build | GDScript API mirrors Steamworks names in camelCase; signals for call results |
| Unity 6 | **Steamworks.NET** (thin C# wrapper, callbacks via `Callback<T>`/`CallResult<T>`) or **Facepunch.Steamworks** (higher-level, async/await) | Steamworks.NET's `SteamManager` script pattern; check IL2CPP/platform plugin settings |
| Unreal 5 | **Online Subsystem Steam** + Steam Sockets plugins; or call the SDK directly | `IOnlineAchievements`, `IOnlineLeaderboards`, `IOnlinePresence` interfaces |
| Others | Steamworks C API (flat API), Steamworks.js (Electron), SteamworksPy | Same concepts |

Development checklist:
1. Your **App ID** from Steamworks. During development put a `steam_appid.txt` containing it next to the executable (never ship it; `RestartAppIfNecessary` is what makes the shipped game relaunch through Steam).
2. Steam client running and logged in with an account that owns the app (developer accounts get a key).
3. Init with `SteamAPI_InitEx` (newer, returns an error message) or the wrapper's equivalent; check the result and fall back to the Null service on failure.
4. **Run callbacks every frame** (`SteamAPI_RunCallbacks` / wrapper equivalent) or call results never arrive.
5. Shut down on exit.

## The platform-services interface

### Godot (GDScript)

Not run — check before use. GodotSteam method and signal names follow the 4.x API as commonly documented; confirm against the GodotSteam docs for your version (flagged in the MOC as unverified).

```gdscript
# res://scripts/platform/platform.gd  -> autoload "Platform"
extends Node

signal leaderboard_loaded(board: String, entries: Array)   # [{rank, name, score, steam_id}]
signal overlay_changed(active: bool)

var _impl: Object

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	if Engine.has_singleton("Steam"):
		var steam_impl := preload("res://scripts/platform/steam_impl.gd").new()
		if steam_impl.init(self):
			_impl = steam_impl
			return
	_impl = preload("res://scripts/platform/null_impl.gd").new()

func _process(_d: float) -> void:
	if _impl.has_method("tick"):
		_impl.tick()

func is_steam() -> bool: return _impl.get("name") == "steam"
func unlock(api_name: String) -> void: _impl.unlock(api_name)
func set_stat_int(api_name: String, value: int) -> void: _impl.set_stat_int(api_name, value)
func add_stat_int(api_name: String, delta: int) -> void: _impl.add_stat_int(api_name, delta)
func flush() -> void: _impl.flush()             # StoreStats at checkpoints
func upload_score(board: String, score: int, details: PackedInt32Array = PackedInt32Array()) -> void: _impl.upload_score(board, score, details)
func load_board(board: String, kind: String, start: int, end: int) -> void: _impl.load_board(board, kind, start, end)
func set_presence(token: String, values: Dictionary = {}) -> void: _impl.set_presence(token, values)
func clear_presence() -> void: _impl.clear_presence()
```

```gdscript
# res://scripts/platform/null_impl.gd — itch.io, web, DRM-free, tests
extends RefCounted
var name := "null"
var _stats := {}
func unlock(api_name: String) -> void: print("[platform] unlock ", api_name)
func set_stat_int(n: String, v: int) -> void: _stats[n] = v
func add_stat_int(n: String, d: int) -> void: _stats[n] = int(_stats.get(n, 0)) + d
func flush() -> void: pass
func upload_score(_b: String, _s: int, _d: PackedInt32Array) -> void: pass
func load_board(board: String, _k: String, _s: int, _e: int) -> void: Platform.leaderboard_loaded.emit(board, [])
func set_presence(_t: String, _v: Dictionary) -> void: pass
func clear_presence() -> void: pass
```

```gdscript
# res://scripts/platform/steam_impl.gd
extends RefCounted
var name := "steam"
var _owner: Node
var _stats := {}
var _dirty := false
var _last_store := -1_000_000.0
var _boards := {}            # name -> handle
var _pending_uploads := {}   # name -> [score, details] waiting for a handle
var _pending_downloads := {} # name -> [kind, start, end]
var _upload_times: Array[float] = []
const STORE_MIN_INTERVAL := 60.0   # seconds; StoreStats is rate limited

func init(owner: Node) -> bool:
	_owner = owner
	var result: Dictionary = Steam.steamInitEx()
	if int(result.get("status", 1)) != 0:
		push_warning("Steam init failed: %s" % result.get("verbal", "unknown"))
		return false
	Steam.leaderboard_find_result.connect(_on_find)
	Steam.leaderboard_scores_downloaded.connect(_on_downloaded)
	Steam.overlay_toggled.connect(func(active: bool, _user: bool, _app: int): owner.overlay_changed.emit(active))
	return true

func tick() -> void:
	Steam.run_callbacks()
	# Periodic flush of dirty stats, respecting the rate limit.
	if _dirty and Time.get_ticks_msec() / 1000.0 - _last_store > STORE_MIN_INTERVAL:
		flush()

func unlock(api_name: String) -> void:
	var status: Dictionary = Steam.getAchievement(api_name)
	if status.get("achieved", false):
		return
	Steam.setAchievement(api_name)
	_store_now()   # unlocks should pop immediately

func set_stat_int(n: String, v: int) -> void:
	_stats[n] = v
	Steam.setStatInt(n, v)       # absolute value, not a delta
	_dirty = true

func add_stat_int(n: String, d: int) -> void:
	if not _stats.has(n):
		_stats[n] = Steam.getStatInt(n)
	set_stat_int(n, int(_stats[n]) + d)

func flush() -> void:
	if _dirty:
		_store_now()

func _store_now() -> void:
	if Steam.storeStats():
		_dirty = false
		_last_store = Time.get_ticks_msec() / 1000.0

func upload_score(board: String, score: int, details: PackedInt32Array) -> void:
	var now := Time.get_ticks_msec() / 1000.0
	_upload_times = _upload_times.filter(func(t): return now - t < 600.0)
	if _upload_times.size() >= 10:
		push_warning("Leaderboard upload skipped: 10 per 10 minutes")
		return
	_upload_times.append(now)
	if _boards.has(board):
		Steam.uploadLeaderboardScore(score, true, details, _boards[board])   # keep_best = true
	else:
		_pending_uploads[board] = [score, details]
		Steam.findLeaderboard(board)

func load_board(board: String, kind: String, start: int, end: int) -> void:
	if _boards.has(board):
		_download(board, kind, start, end)
	else:
		_pending_downloads[board] = [kind, start, end]
		Steam.findLeaderboard(board)

func _download(board: String, kind: String, start: int, end: int) -> void:
	var t := Steam.LEADERBOARD_DATA_REQUEST_GLOBAL
	if kind == "friends": t = Steam.LEADERBOARD_DATA_REQUEST_FRIENDS
	elif kind == "around": t = Steam.LEADERBOARD_DATA_REQUEST_GLOBAL_AROUND_USER
	Steam.downloadLeaderboardEntries(start, end, t, _boards[board])

func _on_find(handle: int, found: int) -> void:
	if found == 0:
		return
	var board_name: String = Steam.getLeaderboardName(handle)
	_boards[board_name] = handle
	if _pending_uploads.has(board_name):
		var p: Array = _pending_uploads[board_name]
		_pending_uploads.erase(board_name)
		Steam.uploadLeaderboardScore(p[0], true, p[1], handle)
	if _pending_downloads.has(board_name):
		var d: Array = _pending_downloads[board_name]
		_pending_downloads.erase(board_name)
		_download(board_name, d[0], d[1], d[2])

func _on_downloaded(_message: String, handle: int, result: Array) -> void:
	var out: Array = []
	for e in result:
		out.append({ "rank": e.global_rank, "score": e.score, "steam_id": e.steam_id, "name": Steam.getFriendPersonaName(e.steam_id) })
	_owner.leaderboard_loaded.emit(Steam.getLeaderboardName(handle), out)

func set_presence(token: String, values: Dictionary) -> void:
	for k in values:
		Steam.setRichPresence(str(k), str(values[k]))
	Steam.setRichPresence("steam_display", token)

func clear_presence() -> void:
	Steam.clearRichPresence()
```

Persona names for non-friends may not be cached yet; GodotSteam/Steam can request user info (`requestUserInformation`) and emit an update. Show the name when it arrives.

### Unity 6 (Steamworks.NET)

Not run — check before use. Assumes the Steamworks.NET package and a `SteamManager`-style initialiser that calls `SteamAPI.Init()`/`InitEx` and `SteamAPI.RunCallbacks()` each frame.

```csharp
// IPlatformServices.cs
public interface IPlatformServices
{
    bool IsSteam { get; }
    void Unlock(string apiName);
    void AddStat(string apiName, int delta);
    void Flush();
    void UploadScore(string board, int score, int[] details = null);
    void SetPresence(string token, params (string key, string value)[] values);
}

public sealed class NullPlatform : IPlatformServices
{
    public bool IsSteam => false;
    public void Unlock(string apiName) => UnityEngine.Debug.Log($"[platform] unlock {apiName}");
    public void AddStat(string apiName, int delta) { }
    public void Flush() { }
    public void UploadScore(string board, int score, int[] details = null) { }
    public void SetPresence(string token, params (string key, string value)[] values) { }
}
```

```csharp
// SteamPlatform.cs
#if !DISABLESTEAMWORKS
using System.Collections.Generic;
using Steamworks;
using UnityEngine;

public sealed class SteamPlatform : IPlatformServices
{
    public bool IsSteam => true;
    readonly Dictionary<string, SteamLeaderboard_t> _boards = new();
    readonly Dictionary<string, (int score, int[] details)> _pendingUploads = new();
    readonly CallResult<LeaderboardFindResult_t> _findResult;
    readonly CallResult<LeaderboardScoreUploaded_t> _uploadResult;
    readonly Queue<float> _uploadTimes = new();
    bool _dirty;
    float _lastStore = -999f;

    public SteamPlatform()
    {
        _findResult = CallResult<LeaderboardFindResult_t>.Create(OnFind);
        _uploadResult = CallResult<LeaderboardScoreUploaded_t>.Create((r, ioFail) =>
        {
            if (ioFail || r.m_bSuccess == 0) Debug.LogWarning("Leaderboard upload failed");
        });
    }

    public void Unlock(string apiName)
    {
        if (SteamUserStats.GetAchievement(apiName, out bool achieved) && achieved) return;
        SteamUserStats.SetAchievement(apiName);
        Store();
    }

    public void AddStat(string apiName, int delta)
    {
        SteamUserStats.GetStat(apiName, out int current);
        SteamUserStats.SetStat(apiName, current + delta); // absolute value
        _dirty = true;
        if (Time.unscaledTime - _lastStore > 60f) Store();
    }

    public void Flush() { if (_dirty) Store(); }

    void Store()
    {
        if (SteamUserStats.StoreStats()) { _dirty = false; _lastStore = Time.unscaledTime; }
    }

    public void UploadScore(string board, int score, int[] details = null)
    {
        while (_uploadTimes.Count > 0 && Time.unscaledTime - _uploadTimes.Peek() > 600f) _uploadTimes.Dequeue();
        if (_uploadTimes.Count >= 10) { Debug.LogWarning("Skip upload: 10 per 10 min"); return; }
        _uploadTimes.Enqueue(Time.unscaledTime);
        details ??= System.Array.Empty<int>();
        if (_boards.TryGetValue(board, out var handle))
        {
            var call = SteamUserStats.UploadLeaderboardScore(handle,
                ELeaderboardUploadScoreMethod.k_ELeaderboardUploadScoreMethodKeepBest, score, details, details.Length);
            _uploadResult.Set(call);
        }
        else
        {
            _pendingUploads[board] = (score, details);
            _findResult.Set(SteamUserStats.FindLeaderboard(board));
        }
    }

    void OnFind(LeaderboardFindResult_t r, bool ioFail)
    {
        if (ioFail || r.m_bLeaderboardFound == 0) return;
        string name = SteamUserStats.GetLeaderboardName(r.m_hSteamLeaderboard);
        _boards[name] = r.m_hSteamLeaderboard;
        if (_pendingUploads.Remove(name, out var p)) UploadScore(name, p.score, p.details);
    }

    public void SetPresence(string token, params (string key, string value)[] values)
    {
        foreach (var (k, v) in values) SteamFriends.SetRichPresence(k, v);
        SteamFriends.SetRichPresence("steam_display", token);
    }
}
#endif
```

Note `CallResult.Set` replaces any in-flight result on the same object; Steam only allows one outstanding upload anyway, but a find for a second board while the first is pending needs its own `CallResult` (use one per board or a queue). Facepunch.Steamworks offers `await SteamUserStats.FindLeaderboardAsync(name)` and `leaderboard.ReplaceScore/SubmitScoreAsync`, which is simpler if you prefer async.

### Unreal 5
Enable **Online Subsystem Steam** in plugins and configure `DefaultEngine.ini` (`[OnlineSubsystem] DefaultPlatformService=Steam`, `[OnlineSubsystemSteam] bEnabled=true, SteamDevAppId=YOUR_APP_ID`). Then use `IOnlineSubsystem::Get()->GetAchievementsInterface()->WriteAchievements(...)` with an `FOnlineAchievementsWrite` object (progress 100 = unlocked), `GetLeaderboardsInterface()->WriteLeaderboards/ReadLeaderboards`, and `GetPresenceInterface()->SetPresence`. Wrap these in a `UGameInstanceSubsystem` implementing the same five functions so Blueprints call `Platform->Unlock("ACH_FIRST_WIN")`. Many teams call the Steamworks SDK directly for rich presence keys and stats because the OSS abstraction is limited for Steam-specific features.

## Achievements and stats design

### Set them up in Steamworks
1. **Stats** first: API name (`orbs_collected`), type `INT`/`FLOAT`/`AVGRATE`, "Set by" (Client / GS / Official GS), increment only (recommended for counters), max change, min/max, default.
2. **Achievements**: API name (`ACH_ORBS_1000`), display name and description (localised), unlocked and locked icons (64×64 JPG is the common spec; **verify current icon requirements** in Steamworks), hidden flag, and optional **progress stat** with min/max (Steam then shows the progress bar from the stat; you still call `SetAchievement` when reached, or Steam can unlock it automatically when the stat reaches the max).
3. **Publish** the changes. Unpublished stats/achievements don't exist for clients.

### Rules

| Rule | Why |
|---|---|
| API names never change | Renaming breaks existing unlocks |
| Unlock from game logic events, not UI | Single source; works with replays/tests |
| Store on unlock, then at checkpoints (level end, menu, quit) | `StoreStats` rate limit |
| Use **increment-only** stats with a **max change** | Limits obvious stat hacks |
| Keep a local record of unlocks | Lets the game show achievements offline and re-sync when Steam returns |
| `IndicateAchievementProgress` only for milestones (25/50/75%) | It is just a popup; it doesn't set progress |
| Test on a **fresh account** | Developer accounts may already own unlocks |

Number of achievements: 20–60 is common for indie games; include a few easy early ones (players like the first popup within 10 minutes) and some long-term ones. See [[Core Loops, Progression and Rewards]] for reward pacing.

### Resetting during development
- `SteamUserStats.ResetAllStats(true)` (Steamworks.NET) / `Steam.resetAllStats(true)` (GodotSteam) resets stats **and** achievements for the current user. Put it behind a debug-only key; never ship it.
- Steam console (`steam://open/console`) supports `achievement_clear <appid> <ACH_NAME>` and `reset_all_stats <appid>` (from knowledge; **unverified** that these console commands still work in current clients).

## Leaderboards

| Setting | Options | Pick |
|---|---|---|
| Sort | Ascending (times) / Descending (scores) | Speedruns ascending |
| Display type | Numeric, TimeSeconds, TimeMilliSeconds | Times in ms for speedruns |
| Upload method | KeepBest / ForceUpdate | KeepBest for high scores; ForceUpdate for "current season rating" |
| Details | Up to `k_cLeaderboardDetailsMax` int32s per entry (64 is the commonly cited value, **unverified**) | Store seed, character, version, replay checksum |
| Download | Global range, around user, friends; or specific users (≤ 100) | Show friends first; global top 10; around-user ±5 |
| Attach UGC | `AttachLeaderboardUGC` to link a replay file | Optional replays for top runs |

Seasonal or daily boards: create names like `daily_2026_12_01` with `FindOrCreateLeaderboard` (these don't appear on the Steam community page automatically) or use a fixed set created in App Admin and rotate which one is "current". Daily seeded runs pair well with [[Procedural Generation Recipes]].

### Cheating reality
Client-uploaded scores and client-set stats can be modified with memory editors. Options, cheapest first:
1. **Sanity limits**: reject impossible scores client-side (useless against cheaters, catches bugs) and in the stat config (max change).
2. **Details with checksums** + manual moderation: remove entries via the Steamworks web UI.
3. **Server validation**: stats marked "Set by: Official GS" can only be set by your game server; for leaderboards, run your own backend that validates replays and writes via the **Steamworks Web API** with a publisher key (kept on the server only; [[Game Backends beyond Roblox]]).

For single-player games, accept that top scores may be hacked and show **friends** boards prominently.

## Rich presence

| Key | Meaning |
|---|---|
| `steam_display` | Localisation token (`#Status_InArena`) from your rich presence file; Steam renders it in each viewer's language |
| custom keys (`arena`, `wave`) | Substituted into the token text with `%arena%` |
| `status` | Text shown in the "view game info" dialog |
| `connect` | Command line friends use to join (enables "Join Game"; read with `GetLaunchCommandLine`) |
| `steam_player_group` / `steam_player_group_size` | Group friends who are in the same party/lobby |

Limits: up to **30 keys** per user; key and value lengths are bounded by `k_cchMaxRichPresenceKeyLength` / `ValueLength` (64 and 256 are the commonly cited values, **unverified**). Empty value removes a key.

Rich presence localisation file (uploaded in Steamworks → Community → Rich Presence), from the documented format:

```text
"lang"
{
	"english"
	{
		"tokens"
		{
			"#Status_Menu"     "In the menus"
			"#Status_InArena"  "Arena %arena% · Wave %wave%"
			"#Status_Daily"    "Daily Run · %score% points"
		}
	}
	"french"
	{
		"tokens"
		{
			"#Status_Menu"     "Dans les menus"
			"#Status_InArena"  "Arène %arena% · Vague %wave%"
		}
	}
}
```

Not run — check before use (format from Steamworks docs knowledge; confirm with the Rich Presence localisation page). Update presence on meaningful changes (new wave, menu ↔ game), not every frame.

## Steam Cloud

| Option | How | Pick when |
|---|---|---|
| **Auto-Cloud** | Steamworks → Cloud: set byte/file quotas and root paths (e.g. `WinAppDataLocal`/`WinMyDocuments`/`MacHome`/`LinuxHome` + `MyGame/saves`, pattern `*.sav`) and OS root overrides | Almost every game: zero code; works with engine user folders |
| `ISteamRemoteStorage` API | `FileWrite`, `FileRead`, `FileExists`, `GetQuota` | You need precise control (save slots synced selectively), or your saves aren't plain files |
| Your own cloud | Backend with accounts | Cross-store saves (Steam + mobile), which Steam Cloud can't do alone |

Godot's `user://` maps to `%APPDATA%/Godot/app_userdata/<name>` (or a custom user dir name if set); Unity's `Application.persistentDataPath` maps to `%USERPROFILE%/AppData/LocalLow/<company>/<product>` on Windows. Configure Auto-Cloud roots to match each OS and **test on two machines and a Steam Deck**. Keep settings that are machine-specific (resolution, graphics) **out** of the cloud set, and keep accessibility/controls settings **in** it. Conflict handling: Steam shows a conflict dialog when both sides changed; keep save files small and write atomically ([[Save Systems and Settings Menus]]).

## Overlay, Deck and other helpers

| Need | API |
|---|---|
| Pause when overlay opens | `GameOverlayActivated_t` callback (GodotSteam `overlay_toggled`); pause single-player, mute or keep running in multiplayer |
| Open the store page for DLC | `ActivateGameOverlayToStore(appId, flag)` |
| Open achievements in overlay | `ActivateGameOverlay("achievements")` |
| Steam Deck detection | `ISteamUtils::IsSteamRunningOnSteamDeck()`; default to Deck-friendly settings (text size, 800p) |
| On-screen keyboard for name entry | `ShowGamepadTextInput` / `ShowFloatingGamepadTextInput` |
| Language | `ISteamApps::GetCurrentGameLanguage()` as the default game language ([[Game Localisation Pipeline in Godot, Unity and Unreal]]) |
| Timeline markers | `ISteamTimeline` (SDK 1.60+): mark events (boss defeated, death) and game mode for Steam's game recording; function names changed in SDK 1.61 (**verify** current names) |

## Decision guide

| If... | Then |
|---|---|
| You ship on Steam and itch.io/web | Platform interface + Null implementation from day one |
| You're using Godot | GodotSteam GDExtension; keep calls in one autoload |
| You're using Unity and like async | Facepunch.Steamworks; if you want a thin 1:1 API, Steamworks.NET |
| You're using Unreal and need only basics | Online Subsystem Steam; direct SDK calls for rich presence details |
| Scores matter for prizes or ranks | Your own server validates and writes; Steam board is display only |
| Saves are simple files | Auto-Cloud |
| Players play on Steam and mobile | Your own cloud save backend |
| You want friends to join from the friends list | `connect` rich presence + lobby join handling ([[Multiplayer Netcode]]) |

## What great looks like

| Area | Quality bar |
|---|---|
| Architecture | Zero Steam calls outside the platform layer; the game runs identically with Steam missing (Null impl) |
| Achievements | All unlock on a fresh account in a test pass; popups appear at the moment of the feat; no unlocks from menus or debug paths in release |
| Stats | Stored on unlock and checkpoints only; under one `StoreStats` per minute in normal play |
| Leaderboards | Friends + global + around-me views; uploads respect 10 per 10 min; impossible scores rejected; loading/empty/error states in UI |
| Presence | Readable, localised status for menu, in-run and results; updated on state change only |
| Cloud | Saves sync between two PCs and a Deck; machine-specific settings excluded; conflict dialog tested |
| Overlay | Single-player pauses on overlay; game survives alt-tab and overlay open during loading |
| Release | `steam_appid.txt` not shipped; `RestartAppIfNecessary` in place; debug reset keys stripped |

## Worked example: Orb Rush on Steam

Orb Rush ([[Build a Small Game Start to Finish in Godot]]) already reports three achievements in the CI example in [[Publishing Indie Games]]. This adds the full layer:

1. **Platform autoload** (above) replaces direct `Steam` calls. Web and itch builds use `null_impl.gd`.
2. **Stats:** `orbs_collected` (INT, increment only, max change 500), `runs_played`, `best_survival_ms`. `Events.orb_collected` → `Platform.add_stat_int("orbs_collected", 1)`. `Platform.flush()` on game over and quit.
3. **Achievements:** `ACH_FIRST_ORB`, `ACH_COMBO_10`, `ACH_SURVIVE_120`, `ACH_ORBS_10000` (progress stat `orbs_collected` 0–10000, shown as a bar), `ACH_DAILY_3` (three daily runs in a row).
4. **Leaderboards:** `best_score` (descending, KeepBest) and `daily_YYYY_MM_DD` created via `findOrCreateLeaderboard` for the Daily Run mode; details = `[seed, version, survived_ms]`. The results screen shows friends first, then global top 10.
5. **Presence:** menu → `#Status_Menu`; in run → `#Status_InArena` with `wave`; daily → `#Status_Daily` with `score`. Updated on wave change.
6. **Cloud:** Auto-Cloud root `WinAppDataRoaming` + `Godot/app_userdata/Orb Rush`, patterns `save.json`, `accessibility.cfg`, `input.cfg`; `display.cfg` excluded.
7. **Overlay:** `overlay_changed(true)` → `Game.pause()` if playing.
8. **Tests:** fresh account run-through; airplane-mode run (Steam offline) then online → stats sync; two-PC cloud test; upload 11 scores in 10 minutes → the 11th is skipped with a warning.

## Second worked example: weekly leaderboard post for a Discord community (TypeScript)

Studios often post the weekly top 10 in their Discord. This runs **on a server** (never in the game) because it uses a **publisher Web API key**.

Not run — check before use. The partner Web API endpoint and response shape (`ISteamLeaderboards/GetLeaderboardEntries`) are from knowledge and **unverified**; check the Steamworks Web API reference.

```ts
// weekly-board.ts — Node 22, discord.js v14. Env: STEAM_PUBLISHER_KEY, STEAM_APP_ID, LEADERBOARD_ID, DISCORD_TOKEN, CHANNEL_ID
import { Client, GatewayIntentBits, EmbedBuilder, type TextChannel } from "discord.js";

const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Missing env ${k}`);
  return v;
};

type Entry = { steamID: string; score: number; rank: number };

async function fetchTop(n: number): Promise<Entry[]> {
  const url = new URL("https://partner.steam-api.com/ISteamLeaderboards/GetLeaderboardEntries/v1/");
  url.searchParams.set("appid", env("STEAM_APP_ID"));
  url.searchParams.set("leaderboardid", env("LEADERBOARD_ID"));
  url.searchParams.set("rangestart", "0");
  url.searchParams.set("rangeend", String(n - 1));
  url.searchParams.set("datarequest", "RequestGlobal");
  // Key in a header is not supported by all Steam endpoints; if it must be a query param, never log the URL.
  url.searchParams.set("key", env("STEAM_PUBLISHER_KEY"));
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Steam API ${res.status}`);
  const body = (await res.json()) as { leaderboardEntryInformation?: { leaderboardEntries?: Entry[] } };
  return body.leaderboardEntryInformation?.leaderboardEntries ?? [];
}

async function names(ids: string[]): Promise<Map<string, string>> {
  // Public ISteamUser/GetPlayerSummaries works with a normal Web API key too.
  const url = new URL("https://partner.steam-api.com/ISteamUser/GetPlayerSummaries/v2/");
  url.searchParams.set("key", env("STEAM_PUBLISHER_KEY"));
  url.searchParams.set("steamids", ids.join(","));
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  const body = (await res.json()) as { response?: { players?: { steamid: string; personaname: string }[] } };
  return new Map((body.response?.players ?? []).map((p) => [p.steamid, p.personaname]));
}

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
client.once("ready", async () => {
  try {
    const top = await fetchTop(10);
    const nameMap = await names(top.map((e) => e.steamID));
    const lines = top.map((e) => `**${e.rank}.** ${nameMap.get(e.steamID) ?? "Unknown"} — ${e.score.toLocaleString("en")}`);
    const embed = new EmbedBuilder().setTitle("Weekly top 10").setDescription(lines.join("\n") || "No scores yet").setTimestamp(new Date());
    const channel = (await client.channels.fetch(env("CHANNEL_ID"))) as TextChannel;
    await channel.send({ embeds: [embed] });
  } catch (err) {
    console.error("weekly board failed", err instanceof Error ? err.message : err); // never print the URL with the key
  } finally {
    await client.destroy();
  }
});
client.login(env("DISCORD_TOKEN"));
```

Run it weekly from a scheduler (cron, GitHub Actions with secrets, or a small VPS). Mapping: this is the server side of "leaderboards are display only unless a server validates"; the same backend could remove suspicious entries before posting.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Calling `RequestCurrentStats` and waiting for `UserStatsReceived_t` before anything works | Deprecated; stats are loaded before launch | Use stats directly after init |
| `StoreStats` every frame or every orb | Rate limited; calls fail silently | Store on unlock and checkpoints |
| `SetStat(name, delta)` | `SetStat` is absolute | Read, add, set |
| Forgetting `RunCallbacks` | Call results never arrive (boards never load) | Run callbacks each frame |
| Shipping `steam_appid.txt` | Bypasses the Steam relaunch flow | Dev only; use `RestartAppIfNecessary` |
| Steam calls scattered through gameplay | Crashes or errors in non-Steam builds | Platform interface + Null impl |
| `IndicateAchievementProgress` to "set progress" | It only shows a popup | Link the achievement to a stat |
| Uploading every score | Hits 10 per 10 min | Upload only new bests |
| Publisher Web API key in the game | Anyone can extract it and write stats/boards | Keys only on your server |
| Leaving `ResetAllStats` on a hotkey in release | Players wipe their progress | Debug builds only |
| Assuming leaderboards are cheat-proof | Client-submitted scores | Server validation or accept and moderate |
| Rich presence set every frame | Wasted calls; may be throttled | On state change |

## FAQ

**Q: Can I add achievements after launch?**
Yes. Add, publish, and ship an update that unlocks them. For "retroactive" achievements, check your save data or stats on launch and unlock if already earned.

**Q: Do I need Steam Input?**
No. Godot, Unity and Unreal handle controllers through their own input systems, and Steam Input's default translation works for most games. Consider native Steam Input for advanced glyph and action-set support on Deck.

**Q: Will my game work if Steam is offline?**
Steam has offline mode; achievements and stats are cached and sync later. Your Null fallback covers the case where the API fails to init (e.g. launched outside Steam during development).

**Q: Can a DRM-free build still have achievements?**
Not Steam ones. Keep local achievements in your save and show them in-game; unlock Steam's when the Steam build runs.

**Q: How do I show Steam avatars on leaderboards?**
`GetMediumFriendAvatar(steamId)` returns an image handle; read it with `ISteamUtils::GetImageRGBA` and create a texture. Load lazily and cache.

## Pitfalls
- **Stat type mismatch** (setting a FLOAT stat with the INT setter) fails; the type must match App Admin.
- **Unpublished changes** in Steamworks: achievements work for nobody until published.
- **Hidden achievements** still appear in some third-party sites; don't hide story spoilers in names alone.
- **Leaderboard handle cached across sessions**: handles are per session; find on each launch.
- **Cloud quotas too small** for screenshots in saves; keep saves compact.
- **Unity domain reload disabled**: static `Callback<T>` registrations survive play mode; reset them on enter play mode.
- **Godot export without the GDExtension binaries** for every target platform: the game crashes or Steam silently missing on Linux/Deck.

## Unverified / changes fast
- GodotSteam 4.x method and signal names (`steamInitEx`, `setStatInt`, `leaderboard_find_result`, `overlay_toggled` signature) — check the GodotSteam docs for your version.
- `k_cLeaderboardDetailsMax` (64), rich presence key/value lengths (64/256) — commonly cited, not seen on the pages read 2026-12-01.
- Achievement icon size/format requirements.
- `ISteamTimeline` function names after SDK 1.61.
- Steam console achievement commands.
- The partner Web API endpoint and response fields in the Discord example.
- Whether `Steamworks.NET.AnyCPU` on NuGet is maintained by the Steamworks.NET author or a third party; the canonical install for Unity is the Steamworks.NET Git package.

## Real-world references
- Steamworks documentation for stats/achievements and leaderboards is the reference implementation of the profile-first pattern; the Roblox equivalent (profile first, badge mirror) is [[Badges, Achievements and Collection Logs in Roblox]].
- Daily seeded leaderboards: Spelunky 2's daily challenge and many roguelites use one-attempt daily boards.
- Rich presence with join buttons in co-op indies (e.g. lobbies joinable from the friends list).

## Sources
- ISteamUserStats reference (RequestCurrentStats deprecated, StoreStats rate limit, SetStat absolute, IndicateAchievementProgress popup only, 10 uploads per 10 minutes, ≤ 100 users per ForUsers download): https://partner.steamgames.com/doc/api/ISteamUserStats (checked 2026-12-01)
- ISteamFriends reference (SetRichPresence 30 keys, status/connect/steam_display, ClearRichPresence, ActivateGameOverlay dialogs): https://partner.steamgames.com/doc/api/ISteamFriends (checked 2026-12-01, page partly read)
- Steamworks SDK 1.65 (July 2026, re-releases 27 and 31 July): https://gamingonlinux.com/2026/07/valves-steamworks-sdk-v1-65-brings-changes-for-steam-machine-steam-frame-and-steam-deck (search summary 2026-12-01)
- Steamworks.NET.AnyCPU 2026.165.3 on NuGet: https://www.nuget.org/packages/Steamworks.NET.AnyCPU/ (search summary 2026-12-01)
- Facepunch.Steamworks.Native 1.65.1: https://www.nuget.org/packages/Facepunch.Steamworks.Native (search summary 2026-12-01)
- GodotSteam GDExtension 4.23.2 (2026-11-01): https://godotengine.org/asset-library/asset/2445 (search summary 2026-12-01)
- Steam Cloud and rich presence localisation docs: https://partner.steamgames.com/doc/features/cloud and https://partner.steamgames.com/doc/features/enhancedrichpresence (from knowledge)

## Related
- [[Publishing Indie Games]] · [[Modding Support and Steam Workshop in Your Own Game]] · [[Multiplayer Netcode]]
- [[Save Systems and Settings Menus]] · [[Game Localisation Pipeline in Godot, Unity and Unreal]] · [[Game Testing and QA]]
- [[Procedural Generation Recipes]] · [[Console Porting Deep Dive]] (platform-services abstraction) · [[Game Backends beyond Roblox]]
- [[Badges, Achievements and Collection Logs in Roblox]] · [[Competition, Leaderboards and Social Comparison]] · [[Core Loops, Progression and Rewards]]
- [[Game Engines & Gamedev MOC]]
