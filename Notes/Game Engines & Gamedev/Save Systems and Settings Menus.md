---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, saves, settings]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Crash-safe saves and complete settings menus in Godot and Unity: plain versioned data, atomic writes with backup, migration, slots and autosave, integrity, Steam Cloud, the settings players expect, a full input-remapping manager (keyboard + gamepad, conflicts, swap, reset) in GDScript and C#, save UX (indicators, slot metadata, cloud conflicts), a .NET CLI save validator, a quality bar and common AI mistakes."
use-when: ["adding save and load to a game", "designing save slots, autosave or checkpoints", "migrating save files after an update", "building a settings menu for display, audio and controls", "saving key rebinding in Godot or Unity"]
stack: [godot, unity, gdscript, csharp, steam]
level: intermediate
verified: 2026-11-28
---

# Save Systems and Settings Menus

Lost saves are the fastest way to get negative reviews, and a missing settings menu is the second. This note gives complete, crash-safe patterns for both, in Godot (GDScript) and Unity (C#). The general rules first appeared in [[Game Programming Patterns]]; Roblox's equivalent problems are in [[DataStores, Session Locking and ProfileStore]].

> [!summary] TL;DR
> - Save a **plain data model** (IDs, numbers, strings), never live nodes/GameObjects. Include a **version** field from day one and a **migration** function.
> - Write **atomically**: write `save.tmp`, then swap it over `save.json` keeping `save.bak`; on load, fall back to the backup if the main file is corrupt.
> - Save to `user://` (Godot) or `Application.persistentDataPath` (Unity); configure **Steam Auto-Cloud** for that folder.
> - **Don't load untrusted Godot `.tres`/`.res` saves** (resources can contain scripts) and never use .NET `BinaryFormatter`. JSON or `ConfigFile` is safer.
> - Settings live in a **separate file**: display (window mode, resolution, VSync, frame cap, render scale), audio buses, controls rebinding, accessibility. Display changes need **apply + 10–15 s revert**.

## Use this note when
- You are adding saving, slots, autosave or checkpoints.
- You are shipping an update that changes the save format.
- You are building the settings screen before release.
- Read instead: [[Local Data Storage and Encryption]] (desktop-app data), [[Audio in Games]] (bus setup), [[Game UI Implementation in Engines]] (menu UI and focus).

## 1. What to save (and what not to)

| Save | Don't save |
|---|---|
| Player stats, inventory as item **IDs + counts** | References to nodes/objects |
| Unlocks, quest flags, settings version | Things you can recompute (derived stats, UI state) |
| World **changes** (opened chests by ID, destroyed blocks) | The whole generated world (save the seed: [[Procedural Generation Recipes]]) |
| Checkpoint ID / position + scene path | Every enemy's exact state (unless the game needs it) |
| Timestamps, play time, game version | Secrets, keys or anything you'd regret players reading |

Give every persistent object a **stable ID** (string set in the editor, e.g. `chest_forest_03`), not an instance ID or node path that can change.

## 2. Godot: a complete save manager

Not run — check before use.

```gdscript
# save_manager.gd  (autoload "Saves")
extends Node
signal saved(slot: int)
signal loaded(slot: int)

const CURRENT_VERSION := 3
const DIR := "user://saves"

var data: Dictionary = {}           # the live save model for the current slot
var slot := 0

func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(DIR)

func path(s: int) -> String:
	return "%s/slot_%d.json" % [DIR, s]

func new_game(s: int) -> void:
	slot = s
	data = {
		"version": CURRENT_VERSION,
		"created_unix": Time.get_unix_time_from_system(),
		"play_seconds": 0.0,
		"scene": "res://levels/level_1.tscn",
		"checkpoint": "start",
		"coins": 0,
		"inventory": {},              # item_id -> count
		"flags": {},                  # "boss_1_defeated": true
		"opened": [],                 # chest ids
	}

func save_now() -> bool:
	data["version"] = CURRENT_VERSION
	data["saved_unix"] = Time.get_unix_time_from_system()
	var final_path := path(slot)
	var tmp := final_path + ".tmp"
	var f := FileAccess.open(tmp, FileAccess.WRITE)
	if f == null:
		push_error("save open failed: %s" % FileAccess.get_open_error())
		return false
	f.store_string(JSON.stringify(data, "\t"))
	f.close()                                          # flush before renaming
	if FileAccess.file_exists(final_path):
		var bak := final_path + ".bak"
		if FileAccess.file_exists(bak):
			DirAccess.remove_absolute(bak)
		DirAccess.rename_absolute(final_path, bak)     # keep last good save
	var err := DirAccess.rename_absolute(tmp, final_path)
	if err != OK:
		push_error("save rename failed: %s" % err)
		return false
	saved.emit(slot)
	return true

func load_slot(s: int) -> bool:
	for p in [path(s), path(s) + ".bak"]:
		if not FileAccess.file_exists(p):
			continue
		var parsed = JSON.parse_string(FileAccess.get_file_as_string(p))
		if parsed is Dictionary and parsed.has("version"):
			slot = s
			data = _migrate(parsed)
			loaded.emit(s)
			return true
		push_warning("corrupt save at %s, trying backup" % p)
	return false

func _migrate(d: Dictionary) -> Dictionary:
	var v := int(d.get("version", 1))     # JSON numbers come back as floats
	if v < 2:
		d["inventory"] = {}               # v1 had no inventory
		v = 2
	if v < 3:
		d["opened"] = d.get("opened_chests", [])   # renamed key in v3
		d.erase("opened_chests")
		v = 3
	d["version"] = v
	return d

func slot_summary(s: int) -> Dictionary:
	# for the load menu: read without making it the active slot
	if not FileAccess.file_exists(path(s)): return {}
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(path(s)))
	if not (parsed is Dictionary): return {}
	return {"play_seconds": parsed.get("play_seconds", 0.0), "scene": parsed.get("scene", ""),
			"saved_unix": parsed.get("saved_unix", 0)}
```

Notes:
- JSON in Godot turns integers into floats; cast with `int()` when reading counts. `JSON.stringify` cannot store `Vector2` directly; store `[x, y]` arrays (or use `var_to_str`/`str_to_var` for Godot types, which is safe for plain data but **don't** use `bytes_to_var_with_objects` on untrusted files).
- Persistent objects read their state on `_ready()`: `if Saves.data.opened.has(chest_id): open_without_animation()`.
- Track play time in `_process` while not paused: `Saves.data.play_seconds += delta`.

### Godot security note: `.tres` saves
Saving player data with `ResourceSaver.save()` and loading it with `ResourceLoader.load()` is convenient, but a resource file can reference and embed scripts, so a downloaded "save file" from the internet could run code when loaded. For anything players might share or download, use JSON/`ConfigFile` or validate strictly. (Community addons exist for safe resource loading, **unverified** maintenance.)

## 3. Unity: JSON save with atomic replace

Not run — check before use.

```csharp
using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

[Serializable]
public class SaveData
{
    public int version = SaveService.CurrentVersion;
    public long savedUnix;
    public float playSeconds;
    public string scene = "Level1";
    public string checkpoint = "start";
    public int coins;
    public List<ItemStack> inventory = new();
    public List<string> flags = new();       // JsonUtility can't serialise Dictionary; use lists
    public List<string> opened = new();
}

[Serializable] public class ItemStack { public string id; public int count; }

public static class SaveService
{
    public const int CurrentVersion = 3;
    static string Dir => Path.Combine(Application.persistentDataPath, "saves");
    static string PathFor(int slot) => Path.Combine(Dir, $"slot_{slot}.json");

    public static bool Save(int slot, SaveData data)
    {
        try
        {
            Directory.CreateDirectory(Dir);
            data.version = CurrentVersion;
            data.savedUnix = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
            string final = PathFor(slot), tmp = final + ".tmp", bak = final + ".bak";
            File.WriteAllText(tmp, JsonUtility.ToJson(data, prettyPrint: true));
            if (File.Exists(final)) File.Replace(tmp, final, bak);   // atomic swap + backup (NTFS)
            else File.Move(tmp, final);
            return true;
        }
        catch (Exception e) { Debug.LogError($"Save failed: {e}"); return false; }
    }

    public static SaveData Load(int slot)
    {
        string final = PathFor(slot);
        foreach (var p in new[] { final, final + ".bak" })
        {
            try
            {
                if (!File.Exists(p)) continue;
                var d = JsonUtility.FromJson<SaveData>(File.ReadAllText(p));
                if (d != null) return Migrate(d);
            }
            catch (Exception e) { Debug.LogWarning($"Corrupt save {p}: {e.Message}"); }
        }
        return null;   // caller starts a new game
    }

    static SaveData Migrate(SaveData d)
    {
        if (d.version < 2) { d.inventory ??= new List<ItemStack>(); d.version = 2; }
        if (d.version < 3) { d.opened ??= new List<string>(); d.version = 3; }
        return d;
    }
}
```

`JsonUtility` is fast but limited (no dictionaries, no polymorphism, fields only). For richer models use **Newtonsoft Json.NET** (`com.unity.nuget.newtonsoft-json` package) or `System.Text.Json` where available. On WebGL, `persistentDataPath` maps to IndexedDB and needs a sync call after writing (**unverified** for Unity 6.5). Don't use `PlayerPrefs` for game progress (it lives in the Windows registry and is easy to lose); it's fine for small settings.

## 4. Slots, autosave and checkpoints

- **Slots**: 3 manual slots + 1 autosave slot is a familiar layout. Show play time, location and date in the load menu (`slot_summary`).
- **Autosave triggers**: entering a new area, after a boss, every N minutes at a safe moment (not mid-combat, not mid-fall), on quit. Show a small "saving" icon; never block input.
- **Checkpoints**: store the checkpoint ID, respawn there; save progress at checkpoints for roguelites only between runs (or the meta-progression).
- **Quit safety**: save on `NOTIFICATION_WM_CLOSE_REQUEST` (Godot: set `get_tree().auto_accept_quit = false`, save, then `quit()`) and `OnApplicationQuit` / `OnApplicationPause(true)` (Unity, mobile).
- **Roguelite runs**: save the run state on quit-to-menu ("suspend") and delete it on death so players can't save-scum (if that matters to your design).

Not run — check before use.

```gdscript
# in an autoload: save on window close
func _ready() -> void:
	get_tree().auto_accept_quit = false

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST:
		Saves.save_now()
		Settings.save()
		get_tree().quit()
```

## 5. Integrity, cheating and encryption

- A **checksum** (e.g. SHA-256 of the JSON stored next to it) detects *corruption*; it does not stop cheating in a single-player game, and that's fine.
- Godot has `FileAccess.open_encrypted_with_pass()`. The password ships inside your game, so treat it as **obfuscation**, not security. Don't bother for single-player; leaderboards and online economies need **server-side** validation instead ([[Multiplayer Netcode]], [[Client-Server Architecture and Remote Security]]).
- Never put secrets (API keys) in save or config files.

## 6. Steam Cloud

- **Auto-Cloud** (Steamworks → Steam Cloud → Auto-Cloud configuration): set a root (e.g. `WinAppDataRoaming` + `Godot/app_userdata/MyGame/saves`, or `WinAppDataLocalLow` + `CompanyName/ProductName/saves` for Unity) and a pattern like `*.json`. No code needed. Add Linux/macOS root overrides for Steam Deck (Proton maps Windows paths inside the prefix; native Linux builds need their own root).
- Set a byte quota and file count that fit your saves.
- Conflicts: Steam asks the player which copy to keep; your backup (`.bak`) is a second safety net.
- Test: play on PC A, quit, play on PC B / Steam Deck, confirm progress.
- If you set a custom user dir in Godot (*Use Custom User Dir*), the path becomes `%APPDATA%\<name>`; make the Auto-Cloud root match.

## 7. Settings: what players expect

| Group | Settings |
|---|---|
| Display | Window mode (windowed / borderless fullscreen / exclusive fullscreen), resolution (for exclusive), monitor, VSync, frame-rate cap (30/60/120/144/unlimited), render scale / upscaling, brightness/gamma |
| Graphics | Preset + shadows, post-processing, particles, effects intensity |
| Audio | Master, Music, SFX, UI, Voice sliders; mute when unfocused; mono audio |
| Controls | Rebind keys and buttons, mouse sensitivity, invert Y, controller vibration, aim assist/hold-vs-toggle |
| Gameplay | Difficulty, language, subtitles + size, screen shake amount, camera speed |
| Accessibility | Colour-blind filters or palettes, UI scale, reduced flashing, hold-to-press alternatives, game speed ([[Accessibility Checklist]]) |

### Godot: settings with ConfigFile

Not run — check before use.

```gdscript
# settings.gd  (autoload "Settings")
extends Node
const PATH := "user://settings.cfg"
var cfg := ConfigFile.new()

const DEFAULTS := {
	"display": {"window_mode": "borderless", "vsync": true, "max_fps": 0, "render_scale": 1.0},
	"audio": {"Master": 0.8, "Music": 0.7, "SFX": 0.8, "UI": 0.8},
	"game": {"shake": 1.0, "language": "en", "subtitles": true},
}

func _ready() -> void:
	cfg.load(PATH)                     # missing file is fine; defaults fill in
	for section in DEFAULTS:
		for key in DEFAULTS[section]:
			if not cfg.has_section_key(section, key):
				cfg.set_value(section, key, DEFAULTS[section][key])
	apply_all()
	load_bindings()

func get_v(section: String, key: String):
	return cfg.get_value(section, key, DEFAULTS.get(section, {}).get(key))

func set_v(section: String, key: String, value) -> void:
	cfg.set_value(section, key, value)

func save() -> void:
	cfg.save(PATH)

func apply_all() -> void:
	match get_v("display", "window_mode"):
		"windowed": DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
		"borderless": DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
		"exclusive": DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN)
	DisplayServer.window_set_vsync_mode(
		DisplayServer.VSYNC_ENABLED if get_v("display", "vsync") else DisplayServer.VSYNC_DISABLED)
	Engine.max_fps = int(get_v("display", "max_fps"))            # 0 = unlimited
	get_viewport().scaling_3d_scale = float(get_v("display", "render_scale"))
	for bus in DEFAULTS.audio:
		var idx := AudioServer.get_bus_index(bus)
		if idx >= 0:
			AudioServer.set_bus_volume_db(idx, linear_to_db(maxf(float(get_v("audio", bus)), 0.0001)))
	TranslationServer.set_locale(get_v("game", "language"))

# --- key rebinding ---
func rebind(action: StringName, event: InputEvent) -> void:
	# replace only events of the same device type, keep the others
	for e in InputMap.action_get_events(action):
		if (e is InputEventKey or e is InputEventMouseButton) == (event is InputEventKey or event is InputEventMouseButton):
			InputMap.action_erase_event(action, e)
	InputMap.action_add_event(action, event)
	cfg.set_value("bindings", action, InputMap.action_get_events(action))
	save()

func load_bindings() -> void:
	if not cfg.has_section("bindings"): return
	for action in cfg.get_section_keys("bindings"):
		if InputMap.has_action(action):
			InputMap.action_erase_events(action)
			for e in cfg.get_value("bindings", action):
				InputMap.action_add_event(action, e)
```

`ConfigFile` stores Godot types (including `InputEvent` objects) as text. Since `settings.cfg` lives on the player's own machine, this is acceptable; don't load config files from untrusted sources. In Godot, "borderless fullscreen" is `WINDOW_MODE_FULLSCREEN` and "exclusive" is `WINDOW_MODE_EXCLUSIVE_FULLSCREEN` (on Windows exclusive can have lower latency).

### "Press a key" rebinding button (Godot)

Not run — check before use.

```gdscript
# rebind_button.gd  (Button)
extends Button
@export var action: StringName = &"jump"
var _waiting := false

func _ready() -> void:
	pressed.connect(_begin)
	_refresh()

func _begin() -> void:
	_waiting = true
	text = "Press a key..."

func _input(event: InputEvent) -> void:
	if not _waiting: return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ESCAPE:            # cancel
			_waiting = false; _refresh(); accept_event(); return
		var k := InputEventKey.new()
		k.physical_keycode = event.physical_keycode
		Settings.rebind(action, k)
		_waiting = false; _refresh(); accept_event()

func _refresh() -> void:
	for e in InputMap.action_get_events(action):
		if e is InputEventKey:
			text = OS.get_keycode_string(DisplayServer.keyboard_get_keycode_from_physical(e.physical_keycode))
			return
	text = "Unbound"
```

Warn about conflicts (same key on two actions) instead of silently allowing them.

### Unity: rebinding with the Input System

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

public class RebindJump : MonoBehaviour
{
    const string Key = "bindings";
    InputAction jump;
    InputActionRebindingExtensions.RebindingOperation op;

    void Awake()
    {
        jump = InputSystem.actions.FindAction("Jump");
        var json = PlayerPrefs.GetString(Key, "");
        if (!string.IsNullOrEmpty(json)) InputSystem.actions.LoadBindingOverridesFromJson(json);
    }

    public void StartRebind()                      // hook to a UI button
    {
        jump.Disable();
        op = jump.PerformInteractiveRebinding()
            .WithControlsExcluding("Mouse")
            .WithCancelingThrough("<Keyboard>/escape")
            .OnComplete(o => Finish())
            .OnCancel(o => Finish())
            .Start();
    }

    void Finish()
    {
        op.Dispose();
        jump.Enable();
        PlayerPrefs.SetString(Key, InputSystem.actions.SaveBindingOverridesAsJson());
        PlayerPrefs.Save();
    }
}
```

Unity's Input System samples include a ready-made "Rebinding UI" sample (Package Manager → Input System → Samples).

### Display changes: apply and revert

Changing resolution or window mode can leave a player with a black screen. Pattern: **Apply** → show "Keep these settings? Reverting in 15 s" with Keep/Revert → if no answer, restore the previous values. Apply audio and gameplay settings instantly (no confirmation needed); save when the menu closes.

## 8. Testing saves

- [ ] Kill the process during a save (Task Manager) repeatedly: the game must still load (main or backup).
- [ ] Load a save from every previous public version (keep sample saves in the repo under `tests/saves/v1.json` etc.).
- [ ] Corrupt a file by hand (truncate it): game falls back or starts fresh with a clear message, never crashes.
- [ ] Full disk / read-only folder: show an error, keep playing.
- [ ] Steam Cloud round trip on two machines.
- [ ] Unicode player names and paths with spaces/non-ASCII user folders.
- [ ] Settings file deleted → defaults restored.

## 9. Where saves actually live (per platform)

| Platform | Godot `user://` (default, no custom user dir) | Unity `Application.persistentDataPath` |
|---|---|---|
| Windows | `%APPDATA%\Godot\app_userdata\<Project Name>` | `%USERPROFILE%\AppData\LocalLow\<Company>\<Product>` |
| Linux / Steam Deck (native build) | `~/.local/share/godot/app_userdata/<Project Name>` | `~/.config/unity3d/<Company>/<Product>` |
| macOS | `~/Library/Application Support/Godot/app_userdata/<Project Name>` | `~/Library/Application Support/<Company>/<Product>` |
| Web | IndexedDB in the browser profile (cleared with site data) | IndexedDB under `/idbfs/<hash>` |
| Steam Deck via Proton (Windows build) | Inside the Proton prefix: `steamapps/compatdata/<AppID>/pfx/drive_c/users/steamuser/AppData/Roaming/...` | Same prefix, `.../AppData/LocalLow/...` |

With Godot's *Application → Config → Use Custom User Dir* on, Windows becomes `%APPDATA%\<Custom User Dir Name>`, which is friendlier for players looking for saves and for Steam Auto-Cloud roots. Paths are from engine docs and long-standing behaviour; confirm once on each target by printing `OS.get_user_data_dir()` / `Application.persistentDataPath` (**unverified** for every 2026 point release).

Web saves are fragile: private windows, "clear site data" and some browsers' storage eviction delete them. Tell web players progress is per-browser, and offer an "export save" button that copies the JSON to the clipboard.

## Worked example

**Goal:** Orb Rush ([[Build a Small Game Start to Finish in Godot]]) shipped v1.0 saving only `scores/high` in `user://orb_rush.cfg` (a `ConfigFile`). v1.1 adds per-arena bests, daily bests, unlocked arenas and lifetime stats. The task: move progress to a **versioned JSON save with atomic writes**, **migrate v1 players without losing their high score**, keep **settings** in the existing `ConfigFile`, and add **regression tests** with sample saves from each version.

### Data model v2

Not run — check before use (JSON example, not code).

```json
{
  "version": 2,
  "game_version": "1.1.0",
  "high_score": 1840,
  "arena_best": { "open_field": 1840, "puddles": 920 },
  "daily_best": { "2026-11-27": 610, "2026-11-28": 1210 },
  "unlocked_arenas": ["open_field", "puddles"],
  "stats": { "runs": 57, "orbs": 1922, "seconds_played": 6123.5 }
}
```

### Save manager with migration

Not run — check before use.

```gdscript
# scripts/autoload/progress.gd  -> "Progress"  (settings stay in Saves / orb_rush.cfg)
extends Node
const PATH := "user://progress.json"
const TMP := "user://progress.json.tmp"
const BAK := "user://progress.json.bak"
const LEGACY_CFG := "user://orb_rush.cfg"
const VERSION := 2
var data: Dictionary = {}

func _ready() -> void:
	data = _load_or_migrate()

func _defaults() -> Dictionary:
	return {"version": VERSION, "game_version": ProjectSettings.get_setting("application/config/version", "0"),
		"high_score": 0, "arena_best": {}, "daily_best": {}, "unlocked_arenas": ["open_field"],
		"stats": {"runs": 0, "orbs": 0, "seconds_played": 0.0}}

func _load_or_migrate() -> Dictionary:
	for path in [PATH, BAK]:                       # main file first, then the backup
		var d = _read_json(path)
		if d is Dictionary:
			return _migrate(d)
	# no JSON yet: a v1 player has only the ConfigFile
	var cfg := ConfigFile.new()
	if cfg.load(LEGACY_CFG) == OK and cfg.has_section_key("scores", "high"):
		var d := _defaults()
		d.high_score = int(cfg.get_value("scores", "high", 0))
		d.arena_best["open_field"] = d.high_score   # v1 only had the open arena
		d["migrated_from"] = 1
		_write(d)                                   # persist immediately; leave the cfg untouched as a fallback
		return d
	return _defaults()

func _read_json(path: String):
	if not FileAccess.file_exists(path): return null
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null: return null
	var parsed = JSON.parse_string(f.get_as_text())
	return parsed if parsed is Dictionary and parsed.has("version") else null

func _migrate(d: Dictionary) -> Dictionary:
	var v := int(d.get("version", 1))
	if v > VERSION:
		push_warning("save from a newer game version (%d); loading read-only" % v)
		return d                                    # don't downgrade-write over a newer save
	# chain of steps: each moves exactly one version forward
	if v < 2:
		d.merge(_defaults(), false)                 # add missing keys, keep existing values
		d.version = 2
	# future: if v < 3: ... d.version = 3
	# JSON numbers come back as floats: normalise the ints we care about
	d.high_score = int(d.high_score)
	for k in d.arena_best: d.arena_best[k] = int(d.arena_best[k])
	for k in d.daily_best: d.daily_best[k] = int(d.daily_best[k])
	return d

func save() -> void:
	if int(data.get("version", VERSION)) > VERSION: return   # never overwrite a newer save
	data.game_version = ProjectSettings.get_setting("application/config/version", "0")
	_write(data)

func _write(d: Dictionary) -> void:
	var f := FileAccess.open(TMP, FileAccess.WRITE)
	if f == null:
		push_error("cannot write save: %s" % error_string(FileAccess.get_open_error())); return
	f.store_string(JSON.stringify(d, "\t"))
	f.flush()
	f.close()
	var dir := DirAccess.open("user://")
	if dir.file_exists("progress.json"):
		if dir.file_exists("progress.json.bak"): dir.remove("progress.json.bak")
		dir.rename("progress.json", "progress.json.bak")
	dir.rename("progress.json.tmp", "progress.json")

func submit_run(arena: StringName, score: int, orbs: int, seconds: float, daily_date := "") -> bool:
	data.stats.runs += 1
	data.stats.orbs += orbs
	data.stats.seconds_played += seconds
	var best := false
	if score > int(data.arena_best.get(arena, 0)):
		data.arena_best[arena] = score; best = true
	if score > data.high_score:
		data.high_score = score
	if daily_date != "" and score > int(data.daily_best.get(daily_date, 0)):
		data.daily_best[daily_date] = score
	save()
	return best
```

Then point the HUD's "Best" label and the arena unlock check at `Progress.data`, and make `Saves.submit_score` a thin wrapper that calls `Progress.submit_run` so old call sites keep working.

Why each choice:
- **Backup chain** (`.json` → `.bak`): a crash between the two renames leaves either the old main file or the backup, never nothing.
- **Leave the v1 `ConfigFile` in place**: if something in the migration is wrong, a v1.1.1 patch can migrate again from the untouched source.
- **Refuse to overwrite a newer version**: a player who opens an old build (Steam beta branch, a second PC) won't destroy v1.2 progress.
- **`merge(_defaults(), false)`**: new keys appear with defaults; existing values win.

### Regression tests with sample saves

Keep one real save from each public version in the repo and load them in a headless test:

Not run — check before use.

```gdscript
# tests/test_progress_migration.gd  (run: godot --headless --script res://tests/test_progress_migration.gd)
extends SceneTree

func _init() -> void:
	var ok := true
	ok = _case("v1 cfg only", "res://tests/saves/v1/orb_rush.cfg", "", 1840) and ok
	ok = _case("v2 json", "", "res://tests/saves/v2/progress.json", 1840) and ok
	ok = _case("v2 corrupt main, good backup", "", "res://tests/saves/v2_corrupt/progress.json", 1840, "res://tests/saves/v2/progress.json") and ok
	print("migration tests: ", "PASS" if ok else "FAIL")
	quit(0 if ok else 1)

func _case(label: String, cfg_src: String, json_src: String, expect_high: int, bak_src := "") -> bool:
	for f in ["orb_rush.cfg", "progress.json", "progress.json.bak", "progress.json.tmp"]:
		DirAccess.remove_absolute("user://" + f)
	if cfg_src != "": DirAccess.copy_absolute(cfg_src, "user://orb_rush.cfg")
	if json_src != "": DirAccess.copy_absolute(json_src, "user://progress.json")
	if bak_src != "": DirAccess.copy_absolute(bak_src, "user://progress.json.bak")
	var p = load("res://scripts/autoload/progress.gd").new()
	var d: Dictionary = p._load_or_migrate()
	p.free()
	var passed := int(d.high_score) == expect_high and int(d.version) == 2
	print("%s: %s (high=%s, version=%s)" % [label, "ok" if passed else "FAILED", d.high_score, d.version])
	return passed
```

Run the tests with a separate user dir (a test-only project setting or `--user-data-dir` style argument if available, **unverified**) so they never touch your own progress. Add the command to CI next to the arena check from [[Tilemaps and Level Design Workflow]] ([[Game Testing and QA]]).

**Check it works:** install v1.0, score something, install v1.1: the high score is still shown and `progress.json` appears with `"migrated_from": 1`. Kill the game from Task Manager during a save loop (a debug key that saves 100 times): it must still load.


## What great looks like (save and settings acceptance checklist)

- [ ] **Kill test passes**: force-quit (Task Manager / `kill -9`) during a save 20 times in a row; the game always loads either the new or the previous save, never nothing.
- [ ] **Version and migration**: loading every sample save from every released version works (regression folder, section 8).
- [ ] **Saves are small and fast**: under ~1 MB for most indie games, written off the main thread or in under one frame; no hitch over 16 ms when autosaving.
- [ ] **Players can see it**: a save indicator shows during writes; slot list shows name, date/time (local format), playtime, location/chapter and ideally a thumbnail.
- [ ] **Settings apply at boot** before the first frame and sound (no flash of the wrong resolution, no full-volume splash).
- [ ] **Every setting** in the table in section 7 that applies to your game exists, persists and has a "Reset to defaults" per tab.
- [ ] **Remapping** covers keyboard, mouse buttons and gamepad separately; conflicts are shown and swapped, Pause/Back cannot be unbound, glyphs update everywhere.
- [ ] **Display changes** have apply + 10–15 s revert.
- [ ] **Cloud sync** configured (Steam Auto-Cloud or platform equivalent) and tested on two machines including a conflict.
- [ ] **Nothing secret or personal** in saves; no `BinaryFormatter`; untrusted `.tres` never loaded.

## Complete input remapping manager (Godot 4.6/4.7)

The rebinding button in section 7 covers one key. A shippable game needs keyboard and gamepad slots per action, conflict detection with swap, reset, and persistence of every event type. This autoload does that; the UI just calls it.

Not run — check before use.

```gdscript
# input_remap.gd - autoload "InputRemap"
extends Node

signal bindings_changed

const PATH := "user://input.cfg"
const DEVICES := ["kb", "pad"]                       # two slots per action
const LOCKED := [&"pause", &"ui_cancel", &"ui_accept"]   # cannot be rebound to nothing
const REMAPPABLE := [&"move_left", &"move_right", &"move_up", &"move_down", &"jump", &"dash", &"attack", &"interact"]

var _defaults: Dictionary = {}                       # action -> Array[InputEvent] from project settings

func _ready() -> void:
	for action in REMAPPABLE:
		_defaults[action] = InputMap.action_get_events(action).duplicate()
	_load()

static func device_of(e: InputEvent) -> String:
	return "pad" if (e is InputEventJoypadButton or e is InputEventJoypadMotion) else "kb"

func get_binding(action: StringName, device: String) -> InputEvent:
	for e in InputMap.action_get_events(action):
		if device_of(e) == device:
			return e
	return null

## Returns the action that already uses this event on the same device, or &"" if none.
func find_conflict(action: StringName, event: InputEvent) -> StringName:
	for other in REMAPPABLE + LOCKED:
		if other == action:
			continue
		for e in InputMap.action_get_events(other):
			if _same_input(e, event):
				return other
	return &""

## Binds event to action on its device. If another action used it, the two swap.
func rebind(action: StringName, event: InputEvent) -> void:
	var device := device_of(event)
	var old := get_binding(action, device)
	var conflict := find_conflict(action, event)
	if conflict in LOCKED:
		return                                      # UI should show "reserved" instead of calling this
	if conflict != &"":
		_remove_device_event(conflict, device)
		if old:
			InputMap.action_add_event(conflict, old)  # swap
	_remove_device_event(action, device)
	InputMap.action_add_event(action, event)
	_save()
	bindings_changed.emit()

func reset(device: String = "") -> void:
	for action in REMAPPABLE:
		for e in InputMap.action_get_events(action):
			if device == "" or device_of(e) == device:
				InputMap.action_erase_event(action, e)
		for e in _defaults[action]:
			if device == "" or device_of(e) == device:
				InputMap.action_add_event(action, e)
	_save()
	bindings_changed.emit()

func _remove_device_event(action: StringName, device: String) -> void:
	for e in InputMap.action_get_events(action):
		if device_of(e) == device:
			InputMap.action_erase_event(action, e)

func _same_input(a: InputEvent, b: InputEvent) -> bool:
	if a is InputEventKey and b is InputEventKey:
		return a.physical_keycode == b.physical_keycode
	if a is InputEventMouseButton and b is InputEventMouseButton:
		return a.button_index == b.button_index
	if a is InputEventJoypadButton and b is InputEventJoypadButton:
		return a.button_index == b.button_index
	if a is InputEventJoypadMotion and b is InputEventJoypadMotion:
		return a.axis == b.axis and signf(a.axis_value) == signf(b.axis_value)
	return false

# --- persistence: store plain values, not serialized objects ---
func _encode(e: InputEvent) -> Dictionary:
	if e is InputEventKey: return {"t": "key", "code": e.physical_keycode}
	if e is InputEventMouseButton: return {"t": "mouse", "btn": e.button_index}
	if e is InputEventJoypadButton: return {"t": "jbtn", "btn": e.button_index}
	if e is InputEventJoypadMotion: return {"t": "jaxis", "axis": e.axis, "dir": signf(e.axis_value)}
	return {}

func _decode(d: Dictionary) -> InputEvent:
	match d.get("t", ""):
		"key":
			var k := InputEventKey.new(); k.physical_keycode = int(d.code); return k
		"mouse":
			var m := InputEventMouseButton.new(); m.button_index = int(d.btn); return m
		"jbtn":
			var j := InputEventJoypadButton.new(); j.button_index = int(d.btn); return j
		"jaxis":
			var a := InputEventJoypadMotion.new(); a.axis = int(d.axis); a.axis_value = float(d.dir); return a
	return null

func _save() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("meta", "version", 1)
	for action in REMAPPABLE:
		var list: Array = []
		for e in InputMap.action_get_events(action):
			var enc := _encode(e)
			if not enc.is_empty(): list.append(enc)
		cfg.set_value("bindings", String(action), list)
	cfg.save(PATH)

func _load() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(PATH) != OK:
		return
	for action in REMAPPABLE:
		var list: Array = cfg.get_value("bindings", String(action), [])
		if list.is_empty():
			continue                                  # new action added in an update: keep default
		InputMap.action_erase_events(action)
		for d in list:
			var e := _decode(d)
			if e: InputMap.action_add_event(action, e)
```

UI rules: listen for the next input only from the device column being edited (ignore mouse motion and stick drift below 0.5), show "Already used by Dash — swapped" as a toast, and keep Escape/Start as cancel for the "press a key" prompt. Show glyphs from the *current* bindings ([[Game UI Implementation in Engines]] has device-aware glyphs).

## Unity: rebinding with conflict check and composite parts

Not run — check before use.

```csharp
// RebindService.cs - extends the RebindJump example with conflicts, composites and reset
using System.Linq;
using UnityEngine;
using UnityEngine.InputSystem;

public static class RebindService
{
    const string Key = "input.bindings";

    public static void Load()
    {
        var json = PlayerPrefs.GetString(Key, "");
        if (!string.IsNullOrEmpty(json)) InputSystem.actions.LoadBindingOverridesFromJson(json);
    }

    public static void Save()
    {
        PlayerPrefs.SetString(Key, InputSystem.actions.SaveBindingOverridesAsJson());
        PlayerPrefs.Save();
    }

    /// bindingIndex: for WASD composites pass the index of the part (e.g. "up"), not the composite itself.
    public static void Rebind(InputAction action, int bindingIndex, System.Action<string> onDone)
    {
        bool wasEnabled = action.enabled;
        action.Disable();                                         // must be disabled while rebinding
        action.PerformInteractiveRebinding(bindingIndex)
            .WithControlsExcluding("<Mouse>/position")
            .WithControlsExcluding("<Mouse>/delta")
            .WithCancelingThrough("<Keyboard>/escape")
            .OnMatchWaitForAnother(0.1f)                          // avoid picking the first frame of a stick wobble
            .OnComplete(op =>
            {
                op.Dispose();
                var conflict = FindConflict(action, bindingIndex);
                if (conflict.action != null)
                {
                    // swap: give the other action our old path
                    var ours = action.bindings[bindingIndex];
                    conflict.action.ApplyBindingOverride(conflict.index, ours.path);
                }
                if (wasEnabled) action.Enable();
                Save();
                onDone?.Invoke(action.GetBindingDisplayString(bindingIndex));
            })
            .OnCancel(op => { op.Dispose(); if (wasEnabled) action.Enable(); onDone?.Invoke(null); })
            .Start();
    }

    static (InputAction action, int index) FindConflict(InputAction action, int bindingIndex)
    {
        var path = action.bindings[bindingIndex].effectivePath;
        foreach (var map in InputSystem.actions.actionMaps.Where(m => m.name == action.actionMap.name))
            foreach (var other in map.actions)
                for (int i = 0; i < other.bindings.Count; i++)
                {
                    if (other == action && i == bindingIndex) continue;
                    if (other.bindings[i].isComposite) continue;
                    if (other.bindings[i].effectivePath == path) return (other, i);
                }
        return (null, -1);
    }

    public static void ResetAll()
    {
        foreach (var map in InputSystem.actions.actionMaps) map.RemoveAllBindingOverrides();
        Save();
    }
}
```

Note: the swap above writes our *original* path from `bindings[bindingIndex].path`, which is the default path, not the previous override; for exact swaps store `effectivePath` before starting the rebind. Unity's *Rebinding UI* sample in the Input System package shows a full UI with display strings and icons.

## Save UX that players trust

| Moment | What to show | Why |
|---|---|---|
| While writing | Small spinning icon in a corner for ≥ 0.5 s, even if the write took 5 ms | Players learn not to quit during saves; console certification expects an indicator (wording NDA) |
| Autosave points | Before boss doors, after cutscenes, on level complete, every 3–5 min of play, on quit and on focus loss/suspend | Lost progress over 5 min feels unfair |
| Slot list | Slot name, chapter/area, playtime (h:mm), local date and time, thumbnail (256×144 PNG next to the save) | Players recognise saves by picture and place |
| Overwrite / delete | Confirm dialog naming the slot; delete moves to a `.bak` for one session | Accidental deletes are common with controllers |
| Corrupt save | "This save couldn't be loaded. A backup from <time> was restored." | Silent resets look like data loss |
| Cloud conflict | Show both versions (date, playtime) and let the player choose | Auto-picking the newest can pick an empty new-game save |

## Second worked example: a save validator and migrator CLI (.NET)

**Goal:** a small command-line tool for QA, support and modders: `savetool validate <file>` checks a JSON save against the current schema and version rules, and `savetool migrate <file>` upgrades an old save to the current version and writes a backup. It shares the migration rules with the game (Unity C# or Godot .NET), so a support ticket ("my save won't load") can be diagnosed in seconds. CLI conventions: [[CLI Tools Build Guide]], [[Template - .NET CLI Tool]].

Not run — check before use (.NET 8+, `System.Text.Json`).

```csharp
// Program.cs
using System.Text.Json;
using System.Text.Json.Nodes;

const int CurrentVersion = 3;

if (args.Length != 2 || args[0] is not ("validate" or "migrate"))
{
    Console.Error.WriteLine("usage: savetool validate|migrate <save.json>");
    return 2;
}

var path = args[1];
JsonNode? root;
try { root = JsonNode.Parse(File.ReadAllText(path)); }
catch (Exception ex) { Console.Error.WriteLine($"not valid JSON: {ex.Message}"); return 1; }
if (root is not JsonObject save) { Console.Error.WriteLine("root must be an object"); return 1; }

int version = save["version"]?.GetValue<int>() ?? 1;
var problems = Validate(save, version).ToList();

if (args[0] == "validate")
{
    foreach (var p in problems) Console.WriteLine($"- {p}");
    Console.WriteLine(problems.Count == 0 ? $"OK (version {version})" : $"{problems.Count} problem(s)");
    return problems.Count == 0 ? 0 : 1;
}

// migrate
File.Copy(path, path + $".v{version}.bak", overwrite: true);
while (version < CurrentVersion)
{
    version = Migrate(save, version);
}
var tmp = path + ".tmp";
File.WriteAllText(tmp, save.ToJsonString(new JsonSerializerOptions { WriteIndented = true }));
File.Move(tmp, path, overwrite: true);              // atomic replace on the same volume
Console.WriteLine($"migrated to version {version}");
return 0;

static IEnumerable<string> Validate(JsonObject s, int version)
{
    if (version > CurrentVersion) yield return $"version {version} is newer than this tool ({CurrentVersion})";
    if (s["highScore"] is JsonValue hs && hs.GetValue<int>() < 0) yield return "highScore is negative";
    if (version >= 2 && s["unlocked"] is not JsonArray) yield return "unlocked must be an array (v2+)";
    if (version >= 3 && s["settingsRef"] is not null) yield return "settingsRef must not exist in v3 (settings moved to settings.cfg)";
}

static int Migrate(JsonObject s, int from)
{
    switch (from)
    {
        case 1:                                     // v1 had "unlockedCsv": "a,b,c"
            var csv = s["unlockedCsv"]?.GetValue<string>() ?? "";
            s["unlocked"] = new JsonArray(csv.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                             .Select(x => (JsonNode?)JsonValue.Create(x.Trim())).ToArray());
            s.Remove("unlockedCsv");
            break;
        case 2:                                     // v3 moved settings out of the save
            s.Remove("settingsRef");
            break;
    }
    s["version"] = from + 1;
    return from + 1;
}
```

**Edge cases:** never migrate in place without the backup; refuse saves from a *newer* version than the tool knows (a downgrade would lose data); keep each `Migrate` step small and append-only so old steps never change after release. **Check it works:** run `validate` on every file in `test/saves/` in CI, then `migrate` copies of the v1 and v2 samples and `validate` the results (all must print OK).

## Common AI mistakes with saves and settings

| Mistake | Fix |
|---|---|
| Serialises nodes/GameObjects or whole `Resource`s | Plain data model with IDs |
| `File.WriteAllText(path, …)` straight over the only save | Temp file, then atomic replace, keep `.bak` |
| No `version` field | Add it in the first save you ever write |
| Settings stored inside the save slot | Separate settings file shared by all slots |
| `PlayerPrefs` for whole save games | PlayerPrefs (registry on Windows) for small settings only |
| Rebinding by key *label* (`keycode`) | Physical keys (`physical_keycode`) so AZERTY/QWERTZ layouts work; show the label for display |
| Loading Godot `.tres` from `user://` | JSON/ConfigFile; resources can execute scripts |
| Saving every frame or on every coin | Save on checkpoints, quit, suspend, and a timer |
| Ignoring mobile suspend | Save in `OnApplicationPause(true)` / `NOTIFICATION_APPLICATION_PAUSED` |
| Encrypting saves "for security" in a single-player game | Integrity checks at most; encryption annoys modders and fixes nothing (section 5) |

## Pitfalls
- Overwriting the only save file in place (a crash mid-write destroys it).
- No version field → impossible migrations later.
- Saving node paths or instance IDs that change between versions.
- Loading untrusted `.tres` files or using `BinaryFormatter`.
- Storing progress in `PlayerPrefs`.
- Saving in the install folder (`res://` is read-only in exports; Program Files needs admin).
- Autosaving during a fall into a pit (soft-locks the player).
- Settings that only apply after restart without saying so.

## FAQ

**JSON, `ConfigFile` or Godot resources for saves?** JSON (or `ConfigFile`) for progress. Godot `.tres`/`.res` can embed scripts, so never load ones players could swap or download (section 2).

**How often should I autosave?** At safe moments (area change, after a boss, between runs) and on quit; never mid-fall or mid-combat (section 4). For a short arcade game like Orb Rush, save at the end of every run.

**How do I change the save format without breaking old saves?** A `version` field from day one, one migration step per version, sample saves from every public version in the repo, and an automated test that loads them (worked example).

**Should I encrypt saves?** Not for single-player; it only stops casual editing and makes support harder. Anything competitive needs server-side validation instead (section 5).

**`PlayerPrefs` for my Unity high score?** Fine for settings and a single high score; use JSON in `persistentDataPath` for anything structured or important (section 3).

**How do I make Steam Cloud work?** Steamworks → Steam Cloud → Auto-Cloud with a root matching your real save path and a `*.json` pattern, plus OS overrides for Linux/macOS (section 6).

**What settings must ship at v1.0?** Window mode, resolution or render scale, VSync/frame cap, volume sliders per bus, key/controller rebinding, and a screen shake slider; add subtitles and colour-blind options if your game uses audio or colour for information (section 7).

**Where do web build saves go?** Browser IndexedDB, per browser profile. They vanish with cleared site data, so offer export/import (section 9).

**Physical keys or key labels for rebinding?** Store physical keys (position on the keyboard) so default WASD works on AZERTY; display the label the player's layout produces (`keyboard_get_keycode_from_physical` in Godot, `GetBindingDisplayString` in Unity).

**How many autosave slots?** Two or three rotating autosaves plus manual slots is the common pattern; the rotation protects against autosaving into a bad state (stuck, about to die).

**Should the settings menu apply changes instantly?** Audio, sensitivity, subtitles and accessibility: instantly. Resolution, window mode and graphics presets: apply button with revert timer.

**Where do I put the input bindings file?** Next to settings (`user://input.cfg`, PlayerPrefs, or `UEnhancedInputUserSettings`), not inside save slots: bindings belong to the player, not the playthrough.

## Unverified / changes fast
- Unity WebGL save sync behaviour in 6.5.
- Exact Steam Auto-Cloud root names; check the Steamworks Steam Cloud page.
- Godot `create_timer`/`DirAccess` API details per minor version (stable across 4.x as far as known).

- Console certification wording about save indicators and minimum display times is under NDA; "≥ 0.5 s" is a common practice, not a quoted rule.
- Unity Input System `OnMatchWaitForAnother` and `effectivePath` behaviour in the package version shipped with 6.3–6.6.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — "Architecture, events, save systems and UI" section: Chop Chop (Unity) and GDQuest Open RPG (Godot) save and settings structures.
- [[Data Formats and Serialisation Cheat Sheet]] — JSON number pitfalls, schema versioning and safe serialisers across stacks.
- [[Architecture Case Studies - Games and Roblox]] — Roblox DataStore incidents and session locking, the multiplayer version of the same problem.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — data-loss postmortems that motivate atomic writes and backups.
- Godot "Saving games" tutorial — https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html
- Steamworks Steam Cloud docs — https://partner.steamgames.com/doc/features/cloud
- Microsoft BinaryFormatter security guide — https://learn.microsoft.com/dotnet/standard/serialization/binaryformatter-security-guide

- [[CLI Tools Build Guide]] and [[Template - .NET CLI Tool]] — conventions for the save validator example.

## Sources
- https://docs.godotengine.org/en/stable/tutorials/io/saving_games.html (Godot saving; from docs structure, **unverified** page text as of 2026-11)
- https://docs.godotengine.org/en/stable/classes/class_configfile.html (ConfigFile)
- https://partner.steamgames.com/doc/features/cloud (Steam Cloud / Auto-Cloud; from memory, **unverified** current wording)
- https://learn.microsoft.com/dotnet/standard/serialization/binaryformatter-security-guide (BinaryFormatter is unsafe; from memory)
- (No pages were fetched for this note because the session's search budget was used up.)

- Godot docs, InputMap and InputEvent classes — https://docs.godotengine.org/en/stable/classes/class_inputmap.html
- Unity Input System manual, Interactive rebinding — https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/ActionBindings.html (package version in URL may differ; not re-fetched 2026-12-01)

## Related
- [[Game Accessibility Implementation in Godot, Unity and Unreal]]
- [[Inventory, Items and Crafting Systems in Godot and Unity]] — item defs, inventory logic, equipment and crafting with tests
- [[Game Programming Patterns]] · [[DataStores, Session Locking and ProfileStore]] · [[Local Data Storage and Encryption]]
- [[Game UI Implementation in Engines]] · [[Audio in Games]] · [[Accessibility Checklist]]
- [[Publishing Indie Games]] (Steam Cloud, pre-release checklist) · [[Game Engines & Gamedev MOC]]
