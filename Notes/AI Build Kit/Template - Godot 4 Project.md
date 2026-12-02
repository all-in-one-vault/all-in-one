---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [godot, gdscript, template, buildkit, gamedev]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "A complete file-by-file Godot 4.7 project skeleton in typed GDScript: folder layout, autoloads for events, game state, save, settings, audio and input map, a menu → game → results scene flow with a tiny coin-dash game, export presets for Windows and Web, GUT 9 unit tests and a GitHub Actions job that tests and exports."
use-when: ["starting a new Godot 4 game with Git and CI", "asking an AI to scaffold a Godot project file by file", "setting up save, settings and audio autoloads the same way every time", "adding GUT tests and headless exports to a Godot repo", "making a small 2D jam game that ships to itch.io"]
stack: [godot, gdscript, gut, github-actions, butler]
level: intermediate
---

# Template - Godot 4 Project

> [!summary] TL;DR
> - **Godot 4.7.x**, **typed GDScript only**, with `untyped_declaration` set to **error** in `project.godot` so an AI can't slip in untyped code.
> - Six **autoloads** in a fixed order: `Controls` (input map in code, rebindable) → `Events` (signal bus) → `Audio` (bus volumes, SFX pool) → `Settings` (`ConfigFile`) → `SaveManager` (versioned JSON, write-then-rename) → `GameState` (score, phase).
> - `Main` is a persistent root that swaps child scenes (menu ↔ game). Scenes talk "call down, signal up"; cross-scene messages go through `Events`.
> - Pure rules live in a `class_name` script with static functions (`ScoreRules`) so **GUT** tests them without scenes.
> - CI runs in the `barichello/godot-ci:4.7` container: import → GUT → export Windows + Web → upload artifacts. Ship the Web build to itch.io with `butler`.

## Use this note when

- You want a new Godot repo that already has saving, settings, audio buses, input actions, tests and CI.
- An AI needs the exact files to create before it builds gameplay.
- Read instead: [[Godot 4 Crash Course]] to learn the engine; [[Build a Small Game Start to Finish in Godot]] for a full game walkthrough; [[Save Systems and Settings Menus]] for save design depth; [[Testing in Game Engines]] for test strategy; [[Publishing Indie Games]] for store steps.

## Decision guide

| If… | Then… |
|---|---|
| 2D or light 3D, want Web export | Keep `gl_compatibility` renderer (this template) |
| Heavy 3D on desktop | Switch to Forward+ (`renderer/rendering_method="forward_plus"`), drop the Web preset |
| You prefer C# | Use the .NET build of Godot; keep the same layout and autoload roles ([[Godot 4 Crash Course]]) |
| Game needs many tunable numbers | Add `Resource` classes (`class_name EnemyStats extends Resource`) and `.tres` files under `resources/` |
| Web build on itch.io | Keep `variant/thread_support=false` (no SharedArrayBuffer headers needed) |

## File tree

Not run — check before use.
```text
my-godot-game/
├─ .github/
│  └─ workflows/
│     └─ ci.yml
├─ addons/
│  └─ gut/                      (GUT 9.x, installed from the Asset Library, committed)
├─ scenes/
│  ├─ game/
│  │  ├─ coin.gd
│  │  ├─ coin.tscn
│  │  ├─ game.gd
│  │  ├─ game.tscn
│  │  ├─ player.gd
│  │  └─ player.tscn
│  ├─ main/
│  │  ├─ main.gd
│  │  └─ main.tscn
│  └─ ui/
│     ├─ hud.gd
│     ├─ hud.tscn
│     ├─ main_menu.gd
│     └─ main_menu.tscn
├─ scripts/
│  ├─ autoload/
│  │  ├─ audio.gd
│  │  ├─ controls.gd
│  │  ├─ events.gd
│  │  ├─ game_state.gd
│  │  ├─ save_manager.gd
│  │  └─ settings.gd
│  └─ rules/
│     └─ score_rules.gd
├─ test/
│  └─ unit/
│     ├─ test_save_manager.gd
│     └─ test_score_rules.gd
├─ .gitattributes
├─ .gitignore
├─ .gutconfig.json
├─ default_bus_layout.tres
├─ export_presets.cfg
├─ icon.svg
└─ project.godot

Generated, git-ignored: .godot/ (import cache + export_credentials.cfg), build/
```

Folder rules: a scene and its script sit side by side; anything global is an autoload under `scripts/autoload/`; pure logic under `scripts/rules/`; art/audio go in `assets/` (create when needed, see [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]).

## Project files

### `project.godot`

Not run — check before use.
```ini
; Engine configuration file.
; Godot rewrites this file when you change Project Settings; keep it in Git.
config_version=5

[application]

config/name="Coin Dash"
config/version="0.1.0"
run/main_scene="res://scenes/main/main.tscn"
config/features=PackedStringArray("4.7", "GL Compatibility")
config/icon="res://icon.svg"

[autoload]

Controls="*res://scripts/autoload/controls.gd"
Events="*res://scripts/autoload/events.gd"
Audio="*res://scripts/autoload/audio.gd"
Settings="*res://scripts/autoload/settings.gd"
SaveManager="*res://scripts/autoload/save_manager.gd"
GameState="*res://scripts/autoload/game_state.gd"

[debug]

gdscript/warnings/untyped_declaration=2
gdscript/warnings/inferred_declaration=0
gdscript/warnings/unsafe_property_access=1
gdscript/warnings/unsafe_method_access=1
gdscript/warnings/unsafe_cast=1
gdscript/warnings/unsafe_call_argument=1
gdscript/warnings/return_value_discarded=0

[display]

window/size/viewport_width=1280
window/size/viewport_height=720
window/stretch/mode="canvas_items"
window/stretch/aspect="expand"

[rendering]

renderer/rendering_method="gl_compatibility"
renderer/rendering_method.mobile="gl_compatibility"
textures/canvas_textures/default_texture_filter=0
```

Warning levels: `0` ignore, `1` warn, `2` error. Input actions are not listed here on purpose: `Controls` registers them in code so they are diffable and rebindable.

### `.gitignore`

Not run — check before use.
```gitignore
# Godot cache, import data and export credentials (keystore passwords live here)
.godot/

# Exports
build/

# OS
.DS_Store
Thumbs.db
```

### `.gitattributes`

Not run — check before use.
```gitattributes
* text=auto eol=lf
*.png binary
*.ogg binary
*.wav binary
*.ttf binary
# Uncomment when assets grow and you enable Git LFS:
# *.png filter=lfs diff=lfs merge=lfs -text
# *.ogg filter=lfs diff=lfs merge=lfs -text
```

### `.gutconfig.json`

Not run — check before use.
```json
{
  "dirs": ["res://test/unit/"],
  "include_subdirs": true,
  "prefix": "test_",
  "suffix": ".gd",
  "should_exit": true,
  "log_level": 1,
  "junit_xml_file": "res://build/gut_results.xml"
}
```

### `default_bus_layout.tres`

Not run — check before use.
```ini
[gd_resource type="AudioBusLayout" format=3]

[resource]
bus/1/name = &"Music"
bus/1/solo = false
bus/1/mute = false
bus/1/bypass_fx = false
bus/1/volume_db = 0.0
bus/1/send = &"Master"
bus/2/name = &"SFX"
bus/2/solo = false
bus/2/mute = false
bus/2/bypass_fx = false
bus/2/volume_db = 0.0
bus/2/send = &"Master"
```

Godot loads `res://default_bus_layout.tres` automatically. Check the Audio panel at the bottom of the editor shows Master, Music and SFX.

### `icon.svg`

Not run — check before use.
```xml
<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="24" fill="#1b1f2a"/>
  <circle cx="64" cy="64" r="36" fill="#ffc828"/>
  <circle cx="64" cy="64" r="22" fill="#ffdc6a"/>
</svg>
```

### `export_presets.cfg`

Not run — check before use.
```ini
[preset.0]

name="Windows Desktop"
platform="Windows Desktop"
runnable=true
dedicated_server=false
custom_features=""
export_filter="all_resources"
include_filter=""
exclude_filter="test/*, addons/gut/*, build/*"
export_path="build/windows/CoinDash.exe"
encryption_include_filters=""
encryption_exclude_filters=""
encrypt_pck=false
encrypt_directory=false
script_export_mode=2

[preset.0.options]

binary_format/embed_pck=true
binary_format/architecture="x86_64"
texture_format/s3tc_bptc=true
texture_format/etc2_astc=false
application/modify_resources=false
application/product_name="Coin Dash"
application/company_name="YourName"
application/file_version="0.1.0.0"
application/product_version="0.1.0.0"
codesign/enable=false

[preset.1]

name="Web"
platform="Web"
runnable=true
dedicated_server=false
custom_features=""
export_filter="all_resources"
include_filter=""
exclude_filter="test/*, addons/gut/*, build/*"
export_path="build/web/index.html"
encryption_include_filters=""
encryption_exclude_filters=""
encrypt_pck=false
encrypt_directory=false
script_export_mode=2

[preset.1.options]

variant/extensions_support=false
variant/thread_support=false
vram_texture_compression/for_desktop=true
vram_texture_compression/for_mobile=false
html/export_icon=true
html/canvas_resize_policy=2
html/focus_canvas_on_start=true
progressive_web_app/enabled=false
```

Open **Project → Export** once after creating this file: Godot fills in any options it needs for your exact version and rewrites the file. Commit the result. `application/modify_resources=false` avoids needing `rcedit` on Linux CI (the exe keeps the default icon; turn it on for local Windows builds with rcedit configured).

## Autoloads

### `scripts/autoload/controls.gd`

Not run — check before use.
```gdscript
extends Node
## Registers input actions in code (keyboard + gamepad) and supports key rebinding.
## Actions already defined in Project Settings → Input Map are left alone.

const DEADZONE: float = 0.2

const DEFAULT_KEYS: Dictionary = {
	&"move_left": [KEY_A, KEY_LEFT],
	&"move_right": [KEY_D, KEY_RIGHT],
	&"move_up": [KEY_W, KEY_UP],
	&"move_down": [KEY_S, KEY_DOWN],
	&"pause": [KEY_ESCAPE],
}

const DEFAULT_AXES: Dictionary = {
	&"move_left": [JOY_AXIS_LEFT_X, -1.0],
	&"move_right": [JOY_AXIS_LEFT_X, 1.0],
	&"move_up": [JOY_AXIS_LEFT_Y, -1.0],
	&"move_down": [JOY_AXIS_LEFT_Y, 1.0],
}

const DEFAULT_BUTTONS: Dictionary = {
	&"pause": JOY_BUTTON_START,
}


func _ready() -> void:
	for action: StringName in DEFAULT_KEYS:
		if InputMap.has_action(action):
			continue
		InputMap.add_action(action, DEADZONE)
		for keycode: int in DEFAULT_KEYS[action]:
			InputMap.action_add_event(action, _key_event(keycode))
		if DEFAULT_AXES.has(action):
			var axis_def: Array = DEFAULT_AXES[action]
			var motion := InputEventJoypadMotion.new()
			motion.axis = axis_def[0] as JoyAxis
			motion.axis_value = axis_def[1] as float
			InputMap.action_add_event(action, motion)
		if DEFAULT_BUTTONS.has(action):
			var button := InputEventJoypadButton.new()
			button.button_index = DEFAULT_BUTTONS[action] as JoyButton
			InputMap.action_add_event(action, button)


## Replaces the keyboard bindings of an action with one physical key.
func rebind_key(action: StringName, physical_keycode: int) -> void:
	if not InputMap.has_action(action):
		push_warning("Unknown action %s" % action)
		return
	for event: InputEvent in InputMap.action_get_events(action):
		if event is InputEventKey:
			InputMap.action_erase_event(action, event)
	InputMap.action_add_event(action, _key_event(physical_keycode))


## Current first keyboard binding, for showing in a settings menu.
func key_label(action: StringName) -> String:
	for event: InputEvent in InputMap.action_get_events(action):
		var key_event := event as InputEventKey
		if key_event != null:
			return OS.get_keycode_string(DisplayServer.keyboard_get_keycode_from_physical(key_event.physical_keycode))
	return "-"


func _key_event(physical_keycode: int) -> InputEventKey:
	var event := InputEventKey.new()
	event.physical_keycode = physical_keycode as Key
	return event
```

Physical keycodes mean WASD stays in the same place on AZERTY keyboards.

### `scripts/autoload/events.gd`

Not run — check before use.
```gdscript
extends Node
## Global signal bus. Name signals as facts ("round_finished"), not commands.
## Only cross-scene messages live here; parent/child talk uses normal signals.

@warning_ignore("unused_signal")
signal play_requested
@warning_ignore("unused_signal")
signal menu_requested
@warning_ignore("unused_signal")
signal round_finished(final_score: int)
```

### `scripts/autoload/audio.gd`

Not run — check before use.
```gdscript
extends Node
## Bus volumes, a small SFX voice pool and one music player.

const SFX_VOICES: int = 8
const MIN_LINEAR: float = 0.0001

var _sfx_players: Array[AudioStreamPlayer] = []
var _next_voice: int = 0
var _music: AudioStreamPlayer


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS # keep playing while paused
	for i: int in SFX_VOICES:
		var player := AudioStreamPlayer.new()
		player.bus = &"SFX"
		add_child(player)
		_sfx_players.append(player)
	_music = AudioStreamPlayer.new()
	_music.bus = &"Music"
	add_child(_music)


func play_sfx(stream: AudioStream, pitch_jitter: float = 0.05) -> void:
	if stream == null:
		return
	var player: AudioStreamPlayer = _sfx_players[_next_voice]
	_next_voice = (_next_voice + 1) % SFX_VOICES
	player.stream = stream
	player.pitch_scale = 1.0 + randf_range(-pitch_jitter, pitch_jitter)
	player.play()


func play_music(stream: AudioStream) -> void:
	if stream == null or _music.stream == stream:
		return
	_music.stream = stream
	_music.play()


func stop_music() -> void:
	_music.stop()


## value is 0..1 (slider position). Mutes at 0.
func set_bus_linear(bus_name: StringName, value: float) -> void:
	var index: int = AudioServer.get_bus_index(bus_name)
	if index < 0:
		push_warning("Audio bus %s not found" % bus_name)
		return
	AudioServer.set_bus_volume_db(index, linear_to_db(maxf(value, MIN_LINEAR)))
	AudioServer.set_bus_mute(index, value <= 0.0)
```

### `scripts/autoload/settings.gd`

Not run — check before use.
```gdscript
extends Node
## Player settings in user://settings.cfg (ConfigFile). Separate from the save file on purpose.

signal changed

const PATH: String = "user://settings.cfg"

var music_volume: float = 0.8
var sfx_volume: float = 0.8
var fullscreen: bool = false
var key_bindings: Dictionary = {} # StringName action -> int physical keycode


func _ready() -> void:
	load_settings()
	apply()


func load_settings() -> void:
	var config := ConfigFile.new()
	var err: Error = config.load(PATH)
	if err != OK:
		return # first run: keep defaults
	music_volume = clampf(config.get_value("audio", "music", music_volume) as float, 0.0, 1.0)
	sfx_volume = clampf(config.get_value("audio", "sfx", sfx_volume) as float, 0.0, 1.0)
	fullscreen = config.get_value("display", "fullscreen", fullscreen) as bool
	if config.has_section("controls"):
		for action: String in config.get_section_keys("controls"):
			key_bindings[StringName(action)] = config.get_value("controls", action) as int


func save_settings() -> void:
	var config := ConfigFile.new()
	config.set_value("audio", "music", music_volume)
	config.set_value("audio", "sfx", sfx_volume)
	config.set_value("display", "fullscreen", fullscreen)
	for action: StringName in key_bindings:
		config.set_value("controls", String(action), key_bindings[action])
	var err: Error = config.save(PATH)
	if err != OK:
		push_error("Could not save settings: %s" % error_string(err))


func apply() -> void:
	Audio.set_bus_linear(&"Music", music_volume)
	Audio.set_bus_linear(&"SFX", sfx_volume)
	if not OS.has_feature("web"):
		var mode: DisplayServer.WindowMode = (
			DisplayServer.WINDOW_MODE_FULLSCREEN if fullscreen else DisplayServer.WINDOW_MODE_WINDOWED
		)
		DisplayServer.window_set_mode(mode)
	for action: StringName in key_bindings:
		Controls.rebind_key(action, key_bindings[action] as int)
	changed.emit()


func set_music_volume(value: float) -> void:
	music_volume = clampf(value, 0.0, 1.0)
	_apply_and_save()


func set_sfx_volume(value: float) -> void:
	sfx_volume = clampf(value, 0.0, 1.0)
	_apply_and_save()


func set_fullscreen(value: bool) -> void:
	fullscreen = value
	_apply_and_save()


func set_key(action: StringName, physical_keycode: int) -> void:
	key_bindings[action] = physical_keycode
	_apply_and_save()


func _apply_and_save() -> void:
	apply()
	save_settings()
```

### `scripts/autoload/save_manager.gd`

Not run — check before use.
```gdscript
class_name SaveStore
extends Node
## Versioned JSON save in user://. Writes to a temp file then renames, so a crash mid-write
## can't leave a half-written save. Autoload name: SaveManager (class_name must differ).

signal saved

const SAVE_VERSION: int = 1

var save_path: String = "user://save.json"
var data: Dictionary = {}


func _ready() -> void:
	load_game()


static func default_data() -> Dictionary:
	return {
		"version": SAVE_VERSION,
		"high_score": 0,
		"rounds_played": 0,
	}


func load_game() -> void:
	if not FileAccess.file_exists(save_path):
		data = default_data()
		return
	var text: String = FileAccess.get_file_as_string(save_path)
	var parsed: Variant = JSON.parse_string(text)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_warning("Save file unreadable, starting fresh (old file kept as .bad)")
		DirAccess.rename_absolute(_abs(save_path), _abs(save_path + ".bad"))
		data = default_data()
		return
	data = _migrate(parsed as Dictionary)


func save_game() -> bool:
	data["version"] = SAVE_VERSION
	var tmp_path: String = save_path + ".tmp"
	var file: FileAccess = FileAccess.open(tmp_path, FileAccess.WRITE)
	if file == null:
		push_error("Save failed: %s" % error_string(FileAccess.get_open_error()))
		return false
	file.store_string(JSON.stringify(data, "\t"))
	file.close()
	if FileAccess.file_exists(save_path):
		DirAccess.remove_absolute(_abs(save_path))
	var err: Error = DirAccess.rename_absolute(_abs(tmp_path), _abs(save_path))
	if err != OK:
		push_error("Save rename failed: %s" % error_string(err))
		return false
	saved.emit()
	return true


func get_high_score() -> int:
	return int(data.get("high_score", 0)) # JSON numbers load as float


func record_round(score: int) -> bool:
	var is_new: bool = ScoreRules.is_new_high(score, get_high_score())
	if is_new:
		data["high_score"] = score
	data["rounds_played"] = int(data.get("rounds_played", 0)) + 1
	save_game()
	return is_new


## Fill missing keys and step old versions forward. Never edit a shipped step.
func _migrate(loaded: Dictionary) -> Dictionary:
	var result: Dictionary = default_data()
	result.merge(loaded, true)
	var version: int = int(result.get("version", 1))
	while version < SAVE_VERSION:
		version += 1
		match version:
			# 2:
			# 	result["coins"] = 0
			_:
				pass
	result["version"] = SAVE_VERSION
	return result


func _abs(path: String) -> String:
	return ProjectSettings.globalize_path(path)
```

### `scripts/autoload/game_state.gd`

Not run — check before use.
```gdscript
extends Node
## Current round state. Scenes read it and listen to its signals; only this script changes it.

signal score_changed(score: int, combo: int)
signal phase_changed(phase: int)

enum Phase { MENU, PLAYING, FINISHED }

var phase: Phase = Phase.MENU
var score: int = 0
var combo: int = 0
var last_round_was_high: bool = false

var _last_collect_ms: int = -1_000_000


func start_round() -> void:
	score = 0
	combo = 0
	_last_collect_ms = -1_000_000
	_set_phase(Phase.PLAYING)
	score_changed.emit(score, combo)


func collect_coin() -> int:
	if phase != Phase.PLAYING:
		return 0
	var now: int = Time.get_ticks_msec()
	combo = ScoreRules.next_combo(combo, now - _last_collect_ms)
	_last_collect_ms = now
	var value: int = ScoreRules.coin_value(combo)
	score += value
	score_changed.emit(score, combo)
	return value


func finish_round() -> void:
	if phase != Phase.PLAYING:
		return
	last_round_was_high = SaveManager.record_round(score)
	_set_phase(Phase.FINISHED)


func go_to_menu() -> void:
	_set_phase(Phase.MENU)


func _set_phase(next: Phase) -> void:
	phase = next
	phase_changed.emit(next)
```

## Rules

### `scripts/rules/score_rules.gd`

Not run — check before use.
```gdscript
class_name ScoreRules
extends RefCounted
## Pure scoring rules. No nodes, no autoloads: easy to unit test.

const COMBO_WINDOW_MS: int = 1200
const MAX_COMBO: int = 5
const BASE_COIN_VALUE: int = 10


static func next_combo(previous_combo: int, ms_since_last: int) -> int:
	if ms_since_last >= 0 and ms_since_last <= COMBO_WINDOW_MS:
		return mini(previous_combo + 1, MAX_COMBO)
	return 1


static func coin_value(combo: int) -> int:
	return BASE_COIN_VALUE * clampi(combo, 1, MAX_COMBO)


static func is_new_high(score: int, best: int) -> bool:
	return score > best
```

## Scenes

### `scenes/main/main.tscn`

Not run — check before use.
```ini
[gd_scene format=3]

[ext_resource type="Script" path="res://scenes/main/main.gd" id="1_main"]

[node name="Main" type="Node"]
script = ExtResource("1_main")
```

### `scenes/main/main.gd`

Not run — check before use.
```gdscript
extends Node
## Persistent root. Swaps one child scene at a time (menu or game).

const MENU_SCENE: PackedScene = preload("res://scenes/ui/main_menu.tscn")
const GAME_SCENE: PackedScene = preload("res://scenes/game/game.tscn")
const RESULTS_DELAY: float = 1.5

var _current: Node = null


func _ready() -> void:
	Events.play_requested.connect(_on_play_requested)
	Events.menu_requested.connect(_on_menu_requested)
	Events.round_finished.connect(_on_round_finished)
	_show(MENU_SCENE)


func _show(scene: PackedScene) -> void:
	if _current != null:
		_current.queue_free()
	_current = scene.instantiate()
	add_child(_current)


func _on_play_requested() -> void:
	_show(GAME_SCENE)


func _on_menu_requested() -> void:
	GameState.go_to_menu()
	_show(MENU_SCENE)


func _on_round_finished(_final_score: int) -> void:
	await get_tree().create_timer(RESULTS_DELAY).timeout
	if GameState.phase == GameState.Phase.FINISHED:
		_on_menu_requested()
```

### `scenes/ui/main_menu.tscn`

Not run — check before use.
```ini
[gd_scene format=3]

[ext_resource type="Script" path="res://scenes/ui/main_menu.gd" id="1_menu"]

[node name="MainMenu" type="Control"]
layout_mode = 3
anchors_preset = 15
anchor_right = 1.0
anchor_bottom = 1.0
grow_horizontal = 2
grow_vertical = 2
script = ExtResource("1_menu")

[node name="Background" type="ColorRect" parent="."]
layout_mode = 1
anchors_preset = 15
anchor_right = 1.0
anchor_bottom = 1.0
grow_horizontal = 2
grow_vertical = 2
mouse_filter = 2
color = Color(0.09, 0.1, 0.14, 1)

[node name="Center" type="CenterContainer" parent="."]
layout_mode = 1
anchors_preset = 15
anchor_right = 1.0
anchor_bottom = 1.0
grow_horizontal = 2
grow_vertical = 2

[node name="Column" type="VBoxContainer" parent="Center"]
custom_minimum_size = Vector2(360, 0)
layout_mode = 2
theme_override_constants/separation = 12

[node name="Title" type="Label" parent="Center/Column"]
layout_mode = 2
theme_override_font_sizes/font_size = 48
text = "Coin Dash"
horizontal_alignment = 1

[node name="BestLabel" type="Label" parent="Center/Column"]
unique_name_in_owner = true
layout_mode = 2
text = "Best: 0"
horizontal_alignment = 1

[node name="PlayButton" type="Button" parent="Center/Column"]
unique_name_in_owner = true
custom_minimum_size = Vector2(0, 48)
layout_mode = 2
text = "Play"

[node name="MusicLabel" type="Label" parent="Center/Column"]
layout_mode = 2
text = "Music"

[node name="MusicSlider" type="HSlider" parent="Center/Column"]
unique_name_in_owner = true
layout_mode = 2
max_value = 1.0
step = 0.05
value = 0.8

[node name="SfxLabel" type="Label" parent="Center/Column"]
layout_mode = 2
text = "Sound effects"

[node name="SfxSlider" type="HSlider" parent="Center/Column"]
unique_name_in_owner = true
layout_mode = 2
max_value = 1.0
step = 0.05
value = 0.8

[node name="FullscreenCheck" type="CheckBox" parent="Center/Column"]
unique_name_in_owner = true
layout_mode = 2
text = "Fullscreen"

[node name="QuitButton" type="Button" parent="Center/Column"]
unique_name_in_owner = true
custom_minimum_size = Vector2(0, 40)
layout_mode = 2
text = "Quit"
```

### `scenes/ui/main_menu.gd`

Not run — check before use.
```gdscript
extends Control

@onready var _best_label: Label = %BestLabel
@onready var _play_button: Button = %PlayButton
@onready var _music_slider: HSlider = %MusicSlider
@onready var _sfx_slider: HSlider = %SfxSlider
@onready var _fullscreen_check: CheckBox = %FullscreenCheck
@onready var _quit_button: Button = %QuitButton


func _ready() -> void:
	var best: int = SaveManager.get_high_score()
	_best_label.text = "Best: %d%s" % [best, "  (new!)" if GameState.last_round_was_high else ""]

	# set_value_no_signal: show saved values without re-saving them
	_music_slider.set_value_no_signal(Settings.music_volume)
	_sfx_slider.set_value_no_signal(Settings.sfx_volume)
	_fullscreen_check.set_pressed_no_signal(Settings.fullscreen)
	_fullscreen_check.visible = not OS.has_feature("web")
	_quit_button.visible = not OS.has_feature("web")

	_play_button.pressed.connect(func() -> void: Events.play_requested.emit())
	_music_slider.value_changed.connect(Settings.set_music_volume)
	_sfx_slider.value_changed.connect(Settings.set_sfx_volume)
	_fullscreen_check.toggled.connect(Settings.set_fullscreen)
	_quit_button.pressed.connect(func() -> void: get_tree().quit())

	_play_button.grab_focus() # keyboard/gamepad navigation works immediately
```

### `scenes/ui/hud.tscn`

Not run — check before use.
```ini
[gd_scene format=3]

[ext_resource type="Script" path="res://scenes/ui/hud.gd" id="1_hud"]

[node name="HUD" type="CanvasLayer"]
script = ExtResource("1_hud")

[node name="Margin" type="MarginContainer" parent="."]
layout_mode = 3
anchors_preset = 10
anchor_right = 1.0
offset_bottom = 72.0
grow_horizontal = 2
mouse_filter = 2
theme_override_constants/margin_left = 24
theme_override_constants/margin_top = 16
theme_override_constants/margin_right = 24

[node name="Row" type="HBoxContainer" parent="Margin"]
layout_mode = 2

[node name="ScoreLabel" type="Label" parent="Margin/Row"]
unique_name_in_owner = true
layout_mode = 2
size_flags_horizontal = 3
theme_override_font_sizes/font_size = 32
text = "Score: 0"

[node name="TimeLabel" type="Label" parent="Margin/Row"]
unique_name_in_owner = true
layout_mode = 2
theme_override_font_sizes/font_size = 32
text = "30"
horizontal_alignment = 2
```

### `scenes/ui/hud.gd`

Not run — check before use.
```gdscript
class_name Hud
extends CanvasLayer

@onready var _score_label: Label = %ScoreLabel
@onready var _time_label: Label = %TimeLabel


func _ready() -> void:
	GameState.score_changed.connect(_on_score_changed)
	_on_score_changed(GameState.score, GameState.combo)


func set_time_left(seconds: float) -> void:
	_time_label.text = "%d" % ceili(seconds)


func _on_score_changed(score: int, combo: int) -> void:
	_score_label.text = "Score: %d" % score if combo <= 1 else "Score: %d   x%d" % [score, combo]
```

### `scenes/game/player.tscn`

Not run — check before use.
```ini
[gd_scene format=3]

[ext_resource type="Script" path="res://scenes/game/player.gd" id="1_player"]

[sub_resource type="CircleShape2D" id="CircleShape2D_player"]
radius = 16.0

[node name="Player" type="CharacterBody2D"]
motion_mode = 1
script = ExtResource("1_player")

[node name="CollisionShape2D" type="CollisionShape2D" parent="."]
shape = SubResource("CircleShape2D_player")
```

### `scenes/game/player.gd`

Not run — check before use.
```gdscript
class_name Player
extends CharacterBody2D
## Top-down mover. motion_mode = floating in the scene.

@export var speed: float = 340.0
@export var radius: float = 16.0


func _physics_process(_delta: float) -> void:
	var direction: Vector2 = Input.get_vector(&"move_left", &"move_right", &"move_up", &"move_down")
	velocity = direction * speed
	move_and_slide()
	var bounds: Vector2 = get_viewport_rect().size
	position = position.clamp(Vector2(radius, radius), bounds - Vector2(radius, radius))


func _draw() -> void:
	draw_circle(Vector2.ZERO, radius, Color(0.35, 0.75, 1.0))
```

### `scenes/game/coin.tscn`

Not run — check before use.
```ini
[gd_scene format=3]

[ext_resource type="Script" path="res://scenes/game/coin.gd" id="1_coin"]

[sub_resource type="CircleShape2D" id="CircleShape2D_coin"]
radius = 10.0

[node name="Coin" type="Area2D"]
script = ExtResource("1_coin")

[node name="CollisionShape2D" type="CollisionShape2D" parent="."]
shape = SubResource("CircleShape2D_coin")
```

### `scenes/game/coin.gd`

Not run — check before use.
```gdscript
class_name Coin
extends Area2D

@export var radius: float = 10.0
@export var pickup_sound: AudioStream # optional; leave empty until you add audio

var _collected: bool = false


func _ready() -> void:
	body_entered.connect(_on_body_entered)
	scale = Vector2.ZERO
	create_tween().tween_property(self, "scale", Vector2.ONE, 0.2).set_trans(Tween.TRANS_BACK)


func _draw() -> void:
	draw_circle(Vector2.ZERO, radius, Color(1.0, 0.78, 0.16))
	draw_circle(Vector2.ZERO, radius * 0.6, Color(1.0, 0.86, 0.42))


func _on_body_entered(body: Node2D) -> void:
	if _collected or not body is Player:
		return
	_collected = true
	set_deferred("monitoring", false)
	GameState.collect_coin()
	Audio.play_sfx(pickup_sound)
	queue_free()
```

### `scenes/game/game.tscn`

Not run — check before use.
```ini
[gd_scene format=3]

[ext_resource type="Script" path="res://scenes/game/game.gd" id="1_game"]
[ext_resource type="PackedScene" path="res://scenes/game/player.tscn" id="2_player"]
[ext_resource type="PackedScene" path="res://scenes/ui/hud.tscn" id="3_hud"]

[node name="Game" type="Node2D"]
script = ExtResource("1_game")

[node name="Background" type="ColorRect" parent="."]
offset_right = 1280.0
offset_bottom = 720.0
mouse_filter = 2
color = Color(0.09, 0.1, 0.14, 1)

[node name="Coins" type="Node2D" parent="."]

[node name="Player" parent="." instance=ExtResource("2_player")]
position = Vector2(640, 360)

[node name="SpawnTimer" type="Timer" parent="."]
wait_time = 1.2

[node name="RoundTimer" type="Timer" parent="."]
one_shot = true

[node name="HUD" parent="." instance=ExtResource("3_hud")]
```

### `scenes/game/game.gd`

Not run — check before use.
```gdscript
extends Node2D
## One round: spawn coins for ROUND_SECONDS, then report the score.

const COIN_SCENE: PackedScene = preload("res://scenes/game/coin.tscn")
const ROUND_SECONDS: float = 30.0
const MAX_COINS: int = 6
const START_COINS: int = 3
const EDGE_MARGIN: float = 48.0

@onready var _coins: Node2D = $Coins
@onready var _spawn_timer: Timer = $SpawnTimer
@onready var _round_timer: Timer = $RoundTimer
@onready var _hud: Hud = $HUD


func _ready() -> void:
	_spawn_timer.timeout.connect(_spawn_coin)
	_round_timer.timeout.connect(_on_round_timeout)
	GameState.start_round()
	for i: int in START_COINS:
		_spawn_coin()
	_spawn_timer.start()
	_round_timer.start(ROUND_SECONDS)


func _process(_delta: float) -> void:
	_hud.set_time_left(_round_timer.time_left)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"pause"):
		get_viewport().set_input_as_handled()
		Events.menu_requested.emit()


func _spawn_coin() -> void:
	if _coins.get_child_count() >= MAX_COINS:
		return
	var coin: Coin = COIN_SCENE.instantiate() as Coin
	var size: Vector2 = get_viewport_rect().size
	coin.position = Vector2(
		randf_range(EDGE_MARGIN, size.x - EDGE_MARGIN),
		randf_range(EDGE_MARGIN + 48.0, size.y - EDGE_MARGIN) # keep clear of the HUD row
	)
	_coins.add_child(coin)


func _on_round_timeout() -> void:
	_spawn_timer.stop()
	GameState.finish_round()
	Events.round_finished.emit(GameState.score)
```

## Tests (GUT)

Install GUT: **AssetLib tab → search "GUT" → Download → Install**, then **Project → Project Settings → Plugins → enable Gut**. Commit `addons/gut/`. GUT 9.7.x targets Godot 4.7; GUT's main branch targets 4.6 (per its README, 2026-11).

### `test/unit/test_score_rules.gd`

Not run — check before use.
```gdscript
extends GutTest


func test_first_coin_starts_combo_at_one() -> void:
	assert_eq(ScoreRules.next_combo(0, 1_000_000), 1)


func test_quick_collect_raises_combo() -> void:
	assert_eq(ScoreRules.next_combo(2, ScoreRules.COMBO_WINDOW_MS - 1), 3)


func test_combo_caps() -> void:
	assert_eq(ScoreRules.next_combo(ScoreRules.MAX_COMBO, 10), ScoreRules.MAX_COMBO)


func test_slow_collect_resets_combo() -> void:
	assert_eq(ScoreRules.next_combo(4, ScoreRules.COMBO_WINDOW_MS + 1), 1)


func test_coin_value_scales_with_combo() -> void:
	assert_eq(ScoreRules.coin_value(1), 10)
	assert_eq(ScoreRules.coin_value(3), 30)
	assert_eq(ScoreRules.coin_value(99), 10 * ScoreRules.MAX_COMBO)


func test_new_high_needs_strictly_greater() -> void:
	assert_true(ScoreRules.is_new_high(11, 10))
	assert_false(ScoreRules.is_new_high(10, 10))
```

### `test/unit/test_save_manager.gd`

Not run — check before use.
```gdscript
extends GutTest

const TEST_PATH: String = "user://test_save.json"


func _remove(path: String) -> void:
	var absolute: String = ProjectSettings.globalize_path(path)
	if FileAccess.file_exists(path):
		DirAccess.remove_absolute(absolute)


func _make_store() -> SaveStore:
	var store := SaveStore.new()
	store.save_path = TEST_PATH # set before _ready runs load_game()
	add_child_autofree(store)
	return store


func before_each() -> void:
	_remove(TEST_PATH)
	_remove(TEST_PATH + ".bad")


func after_each() -> void:
	_remove(TEST_PATH)
	_remove(TEST_PATH + ".bad")


func test_fresh_store_has_defaults() -> void:
	var store: SaveStore = _make_store()
	assert_eq(store.get_high_score(), 0)
	assert_eq(int(store.data["version"]), SaveStore.SAVE_VERSION)


func test_round_trip_keeps_high_score() -> void:
	var first: SaveStore = _make_store()
	assert_true(first.record_round(42))
	var second: SaveStore = _make_store()
	assert_eq(second.get_high_score(), 42)
	assert_eq(int(second.data["rounds_played"]), 1)


func test_lower_score_is_not_a_high_score() -> void:
	var store: SaveStore = _make_store()
	store.record_round(50)
	assert_false(store.record_round(20))
	assert_eq(store.get_high_score(), 50)


func test_corrupt_file_falls_back_to_defaults() -> void:
	var file: FileAccess = FileAccess.open(TEST_PATH, FileAccess.WRITE)
	file.store_string("{ not json")
	file.close()
	var store: SaveStore = _make_store()
	assert_eq(store.get_high_score(), 0)
	assert_true(FileAccess.file_exists(TEST_PATH + ".bad"))
```

## CI

### `.github/workflows/ci.yml`

Not run — check before use.
```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

env:
  GODOT_VERSION: "4.7"

jobs:
  test-and-export:
    runs-on: ubuntu-latest
    container:
      image: barichello/godot-ci:4.7 # community image; check the tag exists for your exact version
    steps:
      - uses: actions/checkout@v7
        with:
          lfs: true

      - name: Put export templates where Godot looks for them
        run: |
          if [ "$HOME" != "/root" ]; then
            mkdir -p "$HOME/.local/share/godot/export_templates"
            mv /root/.local/share/godot/export_templates/${GODOT_VERSION}.stable "$HOME/.local/share/godot/export_templates/${GODOT_VERSION}.stable"
          fi

      - name: Import assets
        run: godot --headless --import

      - name: Unit tests (GUT)
        run: |
          mkdir -p build
          godot --headless -d -s --path "$PWD" addons/gut/gut_cmdln.gd -gexit

      - name: Export Windows
        run: |
          mkdir -p build/windows
          godot --headless --export-release "Windows Desktop" build/windows/CoinDash.exe

      - name: Export Web
        run: |
          mkdir -p build/web
          godot --headless --export-release "Web" build/web/index.html

      - uses: actions/upload-artifact@v4
        with:
          name: windows
          path: build/windows

      - uses: actions/upload-artifact@v4
        with:
          name: web
          path: build/web

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: test-results
          path: build/gut_results.xml
```

## Commands

### Create

1. Install Godot 4.7.x (standard, not .NET) from godotengine.org or Steam. Install **export templates**: Editor → Manage Export Templates → Download and Install (must match the editor version exactly).
2. Make the folder, `git init`, create every file in this note, then open the folder's `project.godot` from the Project Manager (Import).
3. Install GUT from the AssetLib and enable the plugin (see Tests).
4. Open Project → Export once so Godot completes `export_presets.cfg`.
5. Commit.

### Run, test, export locally (PowerShell)

Not run — check before use.
```powershell
# Point at your Godot console exe (prints output to the terminal)
$godot = "C:\Tools\Godot\Godot_v4.7-stable_win64_console.exe"

& $godot --path . # run the game
& $godot --headless --path . --import # re-import after adding assets
& $godot --headless -d -s --path "$PWD" addons/gut/gut_cmdln.gd -gexit # tests, exit code 1 on failure
New-Item -ItemType Directory -Force build\windows | Out-Null
& $godot --headless --path . --export-release "Windows Desktop" build/windows/CoinDash.exe
```

### Ship (itch.io)

Not run — check before use.
```powershell
# butler: itch.io's uploader. Log in once (opens a browser): butler login
butler push build/web yourname/coin-dash:html5 --userversion 0.1.0
butler push build/windows yourname/coin-dash:windows --userversion 0.1.0
```
On the itch.io page, set the HTML5 upload to "This file will be played in the browser" and the viewport to 1280×720. Steam and other stores: [[Publishing Indie Games]]. Windows exe signing and SmartScreen: [[Code Signing and SmartScreen]].

## How to extend

**New scene** — create `scenes/<area>/thing.tscn` + `thing.gd` side by side; give the script `class_name` if other scripts need its type; instance it from its parent scene.

**New global system** (e.g. achievements) — add `scripts/autoload/achievements.gd`, register it in `[autoload]` **after** anything it uses, keep it free of scene references (talk through signals).

**New input action** — add it to `DEFAULT_KEYS` (and `DEFAULT_AXES`/`DEFAULT_BUTTONS`) in `controls.gd`; read it with `Input.is_action_pressed(&"name")`.

**New saved field** — add it to `default_data()`; if old saves need a computed value, bump `SAVE_VERSION` and add a `match` case in `_migrate`. Write a GUT test for the migration.

**New setting** — add a var, read/write it in `load_settings`/`save_settings`, apply it in `apply()`, add a control to the menu with `set_*_no_signal` on open.

**Tunable data** — `class_name LevelConfig extends Resource` with `@export` vars, save `.tres` files in `resources/`, load with `preload`.

**Android/iOS** — add presets in Project → Export; Android needs the Android SDK and a keystore (credentials stay in `.godot/export_credentials.cfg`, never commit).

## Worked example

**Extend this template with a real feature: an upgrade shop between rounds.** Coins collected in a round are banked; in a Shop screen the player spends them on two upgrades — **Longer rounds** (+5 s per level) and **Coin magnet** (bigger pickup radius) — with rising prices. This is the core "play, earn, upgrade, play again" loop of most arcade and idle games. It uses every template rule: pure maths in a `class_name` rules script (GUT-tested), the save goes from version 1 to 2 through `_migrate`, scenes talk through `Events`, and `GameState` stays the only thing that changes round state.

Files touched:

| File | Change |
|---|---|
| `scripts/rules/upgrade_rules.gd` | new: prices, effects, `can_buy` |
| `scripts/autoload/save_manager.gd` | `SAVE_VERSION = 2`, `coins` and `upgrades`, `buy_upgrade()` |
| `scripts/autoload/events.gd` | `shop_requested` signal |
| `scenes/ui/shop.tscn` + `shop.gd` | new screen |
| `scenes/game/game.gd`, `coin.gd`, `scenes/main/main.gd` | read upgrade levels, bank coins, show the shop |
| `test/unit/test_upgrade_rules.gd`, `test_save_migration_v2.gd` | new tests |

**Step 1 — pure rules.** Prices grow geometrically (×1.6 per level), the usual idle-game curve that keeps each purchase meaningful; levels are capped so the round timer can't grow forever.

Not run — check before use.
```gdscript
class_name UpgradeRules
extends RefCounted
## Prices and effects for shop upgrades. No nodes, no autoloads.

const IDS: Array[StringName] = [&"time", &"magnet"]
const MAX_LEVEL: Dictionary = { &"time": 6, &"magnet": 5 }
const BASE_PRICE: Dictionary = { &"time": 50, &"magnet": 80 }
const GROWTH: float = 1.6


static func price(id: StringName, level: int) -> int:
	## Cost of going from `level` to `level + 1`. -1 when maxed out.
	if level >= int(MAX_LEVEL.get(id, 0)):
		return -1
	return int(round(float(BASE_PRICE[id]) * pow(GROWTH, level)))


static func can_buy(id: StringName, level: int, coins: int) -> bool:
	var p: int = price(id, level)
	return p > 0 and coins >= p


static func round_seconds(time_level: int) -> float:
	return 30.0 + 5.0 * clampi(time_level, 0, int(MAX_LEVEL[&"time"]))


static func magnet_radius(magnet_level: int) -> float:
	## Pickup radius in pixels; level 0 = the coin's own collision shape only.
	return 24.0 * clampi(magnet_level, 0, int(MAX_LEVEL[&"magnet"]))
```

**Step 2 — save version 2.** New fields go into `default_data()`; `_migrate` gives old players a starting balance from their history so the update feels like a gift. Edit `save_manager.gd` like this (the migration step is the template's commented `2:` case, filled in):

Not run — check before use.
```gdscript
const SAVE_VERSION: int = 2

static func default_data() -> Dictionary:
	return {
		"version": SAVE_VERSION,
		"high_score": 0,
		"rounds_played": 0,
		"coins": 0,
		"upgrades": { "time": 0, "magnet": 0 },
	}

# inside _migrate's match:
#		2:
#			# One-off welcome bonus for players who had v1 saves.
#			result["coins"] = int(result.get("rounds_played", 0)) * 10
#			result["upgrades"] = { "time": 0, "magnet": 0 }


func get_coins() -> int:
	return int(data.get("coins", 0))


func get_level(id: StringName) -> int:
	var ups: Dictionary = data.get("upgrades", {})
	return int(ups.get(String(id), 0))   # JSON keys load as String


func bank_coins(amount: int) -> void:
	data["coins"] = get_coins() + maxi(amount, 0)
	save_game()


func buy_upgrade(id: StringName) -> bool:
	var level: int = get_level(id)
	if not UpgradeRules.can_buy(id, level, get_coins()):
		return false
	data["coins"] = get_coins() - UpgradeRules.price(id, level)
	var ups: Dictionary = data.get("upgrades", {})
	ups[String(id)] = level + 1
	data["upgrades"] = ups
	return save_game()
```
Because `_migrate` starts from `default_data()` and merges the loaded file over it, a v1 save already gets `coins: 0` and `upgrades` before the `2:` step runs; the step only adds the bonus. Never change a shipped step later — add a `3:` case instead.

**Step 3 — earn and use upgrades in the round.** Bank the round's coins when it finishes, and read levels when it starts.

Not run — check before use.
```gdscript
# game_state.gd — add a counter and bank it at the end of the round
var coins_this_round: int = 0

# in start_round():     coins_this_round = 0
# in collect_coin():    coins_this_round += 1   (one coin = 1 currency; score stays separate)
# in finish_round(), before _set_phase:
#     SaveManager.bank_coins(coins_this_round)

# game.gd — use the time upgrade instead of the ROUND_SECONDS constant
#     _round_timer.start(UpgradeRules.round_seconds(SaveManager.get_level(&"time")))

# coin.gd — magnet: drift towards the player when within range
#     var radius: float = UpgradeRules.magnet_radius(SaveManager.get_level(&"magnet"))
#     if radius > 0.0 and _player and global_position.distance_to(_player.global_position) < radius:
#         global_position = global_position.move_toward(_player.global_position, 400.0 * delta)
```
Cache `radius` in `coin.gd`'s `_ready()` rather than reading the save every frame, and find the player once with `get_tree().get_first_node_in_group(&"player")` (add the player to that group in `player.tscn`).

**Step 4 — the shop screen.** Build `scenes/ui/shop.tscn` as a `Control` with a `%CoinsLabel` (Label), a `%Rows` (VBoxContainer) and a `%BackButton`; rows are made in code so adding an upgrade is one entry in `UpgradeRules.IDS`.

Not run — check before use.
```gdscript
class_name ShopScreen
extends Control
## Spend banked coins on upgrades. Buttons are rebuilt after every purchase.

const NAMES: Dictionary = { &"time": "Longer rounds (+5 s)", &"magnet": "Coin magnet" }

@onready var _coins_label: Label = %CoinsLabel
@onready var _rows: VBoxContainer = %Rows
@onready var _back: Button = %BackButton


func _ready() -> void:
	_back.pressed.connect(func() -> void: Events.menu_requested.emit())
	_refresh()


func _refresh() -> void:
	_coins_label.text = "Coins: %d" % SaveManager.get_coins()
	for child: Node in _rows.get_children():
		child.queue_free()
	var first: Button = null
	for id: StringName in UpgradeRules.IDS:
		var level: int = SaveManager.get_level(id)
		var p: int = UpgradeRules.price(id, level)
		var button := Button.new()
		button.text = "%s — level %d — %s" % [NAMES[id], level, "MAX" if p < 0 else "%d coins" % p]
		button.disabled = not UpgradeRules.can_buy(id, level, SaveManager.get_coins())
		button.pressed.connect(_on_buy.bind(id))
		_rows.add_child(button)
		if first == null and not button.disabled:
			first = button
	(first if first else _back).grab_focus()   # gamepad needs a focused control


func _on_buy(id: StringName) -> void:
	if SaveManager.buy_upgrade(id):
		Audio.play_sfx(&"coin")   # or whatever SFX helper your Audio autoload exposes
	_refresh()
```
Add `signal shop_requested` (with `@warning_ignore("unused_signal")`) to `events.gd`, a **Shop** button on the main menu that emits it, and a branch in `main.gd` that swaps in `shop.tscn` the same way it swaps in the menu and game. If the `Audio` autoload's SFX method has a different name, use that.

**Step 5 — GUT tests.**

Not run — check before use.
```gdscript
extends GutTest
# test/unit/test_upgrade_rules.gd


func test_prices_grow_and_stop_at_max() -> void:
	assert_eq(UpgradeRules.price(&"time", 0), 50)
	assert_eq(UpgradeRules.price(&"time", 1), 80)
	assert_true(UpgradeRules.price(&"time", 3) > UpgradeRules.price(&"time", 2))
	assert_eq(UpgradeRules.price(&"time", UpgradeRules.MAX_LEVEL[&"time"]), -1)


func test_can_buy_needs_enough_coins() -> void:
	assert_false(UpgradeRules.can_buy(&"magnet", 0, 79))
	assert_true(UpgradeRules.can_buy(&"magnet", 0, 80))


func test_round_seconds_is_capped() -> void:
	assert_eq(UpgradeRules.round_seconds(0), 30.0)
	assert_eq(UpgradeRules.round_seconds(99), 30.0 + 5.0 * UpgradeRules.MAX_LEVEL[&"time"])
```

Not run — check before use.
```gdscript
extends GutTest
# test/unit/test_save_migration_v2.gd — uses a SaveStore instance, not the autoload

var _store: SaveStore


func before_each() -> void:
	_store = SaveStore.new()
	_store.save_path = "user://test_save_v2.json"
	add_child_autofree(_store)


func after_each() -> void:
	DirAccess.remove_absolute(ProjectSettings.globalize_path(_store.save_path))


func test_v1_save_gets_coins_and_upgrades() -> void:
	var f: FileAccess = FileAccess.open(_store.save_path, FileAccess.WRITE)
	f.store_string(JSON.stringify({ "version": 1, "high_score": 120, "rounds_played": 4 }))
	f.close()
	_store.load_game()
	assert_eq(_store.get_coins(), 40)          # 4 rounds × 10 welcome bonus
	assert_eq(_store.get_level(&"time"), 0)
	assert_eq(int(_store.data["version"]), 2)


func test_buy_spends_coins_and_raises_level() -> void:
	_store.data = SaveStore.default_data()
	_store.data["coins"] = 100
	assert_true(_store.buy_upgrade(&"time"))
	assert_eq(_store.get_coins(), 50)
	assert_eq(_store.get_level(&"time"), 1)
	assert_false(_store.buy_upgrade(&"magnet"))   # 80 > 50
```
`SaveStore._ready()` calls `load_game()`, so set `save_path` **before** `add_child_autofree`, as above. Run with the GUT command from the Commands section.

**Watch for:** balance — test the curve in a spreadsheet first (time to afford level N at an average of ~15 coins per round) so upgrades aren't all bought in five minutes ([[Core Loops, Progression and Rewards]]); and the save is plain JSON in `user://`, so players can edit their coins — fine for a single-player game, not for anything with leaderboards or purchases.

## What great looks like
Added 2026-12-01.

- [ ] Every script is typed GDScript (`var speed: float`, `-> void`) with "Untyped declaration" warnings set to error in Project Settings.
- [ ] Autoloads stay small and single-purpose (events, state, save, settings, audio); gameplay scenes do not reach into each other by node path.
- [ ] Scenes are runnable on their own (F6) with sensible defaults, so each can be tested in isolation.
- [ ] Saves are versioned, written atomically (temp file then rename) and survive a corrupt file with a fallback.
- [ ] Input goes through the Input Map only; remapping works for keyboard and gamepad and persists.
- [ ] UI scales with containers and anchors at 16:9, 16:10, 21:9 and 1280×800; text readable on a TV.
- [ ] GUT tests run headless in CI and the export job produces Windows and Web builds on every tag.
- [ ] Settings include volume buses, fullscreen/vsync, and reduced screen shake; they apply instantly.
- [ ] Juice and feedback on the core action ([[Game Feel and Juice]]); polish pass done with [[Premium UI Polish Pass - Checklist per Platform]].

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Godot 3 syntax (`onready var`, `export var`, `yield`, `KinematicBody2D`) | Does not parse in Godot 4 | `@onready`, `@export`, `await`, `CharacterBody2D` |
| `get_node("../../Player")` across scenes | Breaks when the tree changes | Signals via the events autoload, or exported `NodePath`s set in the editor |
| Physics in `_process` | Frame-rate dependent movement | `_physics_process(delta)` and `move_and_slide()` |
| Untyped `var` everywhere | Slower, no autocomplete, runtime type bugs | Static types and typed arrays (`Array[Enemy]`) |
| `FileAccess` writes straight over the save | Corrupt save on crash | Write to `user://save.tmp`, then `DirAccess.rename_absolute` |
| Editing `.tscn` text by hand with invented UIDs | Broken resource references | Let the editor generate UIDs; edit scenes in the editor |
| Making everything an autoload | Hidden global state, hard to test | Autoload only cross-cutting services |
| Web export with threads on by default | Needs cross-origin isolation headers many hosts lack | Check the host supports COOP/COEP or export without threads |

## Pitfalls

- **`class_name` equal to an autoload name** → "Class hides an autoload singleton" error. Use a different class name (`SaveStore` vs autoload `SaveManager`).
- **Autoload order** → `Settings._ready()` calls `Audio` and `Controls`, so they must be listed above it.
- **Export templates don't match the editor** (4.7.1 editor, 4.7 templates) → export fails. Same version everywhere, including the CI image.
- **JSON numbers come back as `float`** → wrap reads in `int()`.
- **Collecting twice in one physics frame** → guard with a flag and `set_deferred("monitoring", false)` as in `coin.gd`.
- **Changing `monitoring` or adding physics bodies inside a physics callback** → "Can't change this state while flushing queries". Use `set_deferred`/`call_deferred`.
- **Committing `.godot/`** → huge diffs and leaked export credentials.
- **Web export with threads on** → needs cross-origin isolation headers; itch.io needs its SharedArrayBuffer option. Keep threads off unless needed.
- **`get_tree().quit()` on Web** does nothing useful; the template hides Quit on Web.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `Parse Error: Variable "x" has no static type` | `untyped_declaration=2` doing its job | Add a type (`var x: int = 0`) or `:=` |
| `Identifier "GameState" not declared` in a test | Running a script outside the project, or autoload missing | Run tests through `gut_cmdln.gd` with `--path`; check `[autoload]` |
| `No export template found at the expected path` | Templates missing or wrong version | Editor → Manage Export Templates; in CI check the `mv` step and image tag |
| `Invalid export preset name` | Name in CLI doesn't match `export_presets.cfg` | Use the exact `name="..."` string |
| `Node not found: "%ScoreLabel"` | `unique_name_in_owner` not set, or used from another scene | Set it on the node (right-click → Access as Unique Name) |
| GUT finds 0 tests | Wrong dirs/prefix in `.gutconfig.json` | Files must start with `test_`, functions too |
| Settings don't apply on start | `Settings` autoload above `Audio` | Fix autoload order |
| Window flashes fullscreen on Web | `window_set_mode` on Web | Template skips it when `OS.has_feature("web")` |

## Checklist

- [ ] Godot version, export templates and CI image tag all match.
- [ ] Every script typed; project opens with zero errors and no unsafe warnings you didn't choose.
- [ ] Autoload order: Controls, Events, Audio, Settings, SaveManager, GameState.
- [ ] Save writes temp-then-rename; corrupt save test passes; migrations tested.
- [ ] Settings persist across restarts; volume 0 mutes.
- [ ] Gamepad works on menu (focus) and in game.
- [ ] `.godot/` and `build/` ignored; no keystore or passwords in Git.
- [ ] CI green: tests + Windows + Web exports uploaded.
- [ ] Web build tested on itch.io in Chrome and Firefox.

## FAQ

**GDScript or C#?**
GDScript (this template) for the fastest iteration and Web export; C# with the .NET build if you want .NET libraries or already write C#. Web export of C# projects is limited **(check current Godot status)**. See [[Godot 4 Crash Course]].

**Why make untyped code an error?**
Typed GDScript catches mistakes at parse time, runs faster and gives better autocomplete — and it stops an AI assistant from quietly writing untyped code.

**When should something be an autoload?**
Only for true globals that outlive scenes (input, settings, save, audio, event bus, round state). Anything that belongs to one scene stays in that scene; use signals upward.

**How do I add a new saved field without breaking old saves?**
Add it to `default_data()`; if old players need a computed value, bump `SAVE_VERSION` and add a `match` case in `_migrate`, plus a GUT test — exactly as the [[#Worked example]] does for v2.

**Can players cheat by editing the save?**
Yes, it's plain JSON in `user://`. That's fine for single-player; for leaderboards or anything sold, validate on a server.

**How do I publish the Web build?**
Export the Web preset and push with `butler push build/web user/game:html5` to itch.io (see Commands). Keep threads off unless you enable itch.io's SharedArrayBuffer option.

**Which renderer?**
`gl_compatibility` for 2D, light 3D and the Web; Forward+ for heavier desktop 3D (Decision guide).

**How do I run the tests in CI?**
The workflow runs GUT headless in the `barichello/godot-ci:4.7` image and fails the job on any failing test; locally use the same `gut_cmdln.gd` command from Commands.

## Unverified / changes fast

- `barichello/godot-ci:4.7` tag and its template folder layout (`/root/.local/share/godot/export_templates/<ver>.stable`) are from memory of its README; check before relying on CI.
- Exact `export_presets.cfg` option keys vary by Godot version; Godot rewrites the file, so treat the given options as a starting point.
- `godot --import` flag availability and the `junit_xml_file` key name in `.gutconfig.json` (the CLI flag `-gjunit_xml_file` is confirmed) are **unverified**.
- Whether Godot's `DirAccess.rename_absolute` replaces an existing file on Windows: unverified, so the template deletes first.
- `@warning_ignore("unused_signal")` on signal declarations works in 4.3+ per memory; check if the warning still appears.

## Real-world references

- [[Reference Repos - Godot, Unity and Indie Games]] — open-source Godot games and demo projects to compare structure, autoloads and saves with.
- [[Architecture Case Studies - Games and Roblox]] — how shipped indie games organise systems and data.
- [[Algorithms for Games - Movement, Space and AI]] — steering and pickup logic like the coin magnet.
- [[Core Loops, Progression and Rewards]] — designing the earn/upgrade loop added in the worked example.
- https://docs.godotengine.org/en/stable/ — official Godot docs (GDScript, autoloads, exporting).
- https://github.com/godotengine/godot-demo-projects — official demo projects.
- https://github.com/bitwes/Gut — GUT test framework.

## Sources

- https://github.com/bitwes/Gut — GUT 9.7.1 is the latest, targets Godot 4.7.x; main branch tracks 4.6.x (checked 2026-11).
- https://gut.readthedocs.io/en/latest/Command-Line.html — `godot -d -s --path "$PWD" addons/gut/gut_cmdln.gd`, `-gdir`, `-ginclude_subdirs`, `-gexit`, `-gjunit_xml_file`, `-gconfig`, `.gutconfig.json` fields, exit code 0/1 (checked 2026-11).
- https://godotengine.org/releases/4.6/ — 4.6 defaults (Jolt, Modern theme) (checked 2026-11).
- [[Godot 4 Crash Course]] — 4.7.x current stable (~2026-06-18), export and `.godot/export_credentials.cfg` advice (vault, verified 2026-11-27).

## Related

- [[Godot 4 Crash Course]] · [[Build a Small Game Start to Finish in Godot]] · [[Game Engine Picker]]
- [[Save Systems and Settings Menus]] · [[Audio in Games]] · [[Game UI Implementation in Engines]]
- [[Testing in Game Engines]] · [[Game Testing and QA]] · [[Publishing Indie Games]]
- [[Game Programming Patterns]] (event bus, state) · [[Git and GitHub Workflow for a Solo Dev]]
- [[Template - Unity 6 Project]] · [[Template - Roblox Rojo Project]]
