---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, godot]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Fast path into Godot 4.7 (4.7.2 latest, 4.8 in beta) for developers from any background (Roblox, web, Python, C#, or new to coding): nodes and scenes, lifecycle, typed GDScript vs C#, signals, resources, autoloads, input, tweens, scene switching with threaded loading, a game-flow state machine with pause, a juice autoload, saving, exporting and CI, GDScript gotchas, a desktop-tool example, a quality bar and common AI mistakes, with complete code."
use-when: ["starting a Godot 4.7 project", "translating Roblox or Unity knowledge into Godot nodes, scenes and signals", "writing typed GDScript for a player, game flow, pause menu or scene transitions", "adding hit-stop, flash and shake juice in Godot", "exporting a Godot game or running exports in CI", "building a desktop tool with Godot"]
stack: [godot, gdscript, csharp]
level: beginner
verified: 2026-11-28
---

# Godot 4 Crash Course

A fast path into Godot 4.x. Coming from Python: GDScript will feel familiar. From C#/Unity: section 4 covers C# in Godot. From Roblox: the node tree maps closely to the Instance tree. From the web: signals work like event listeners and scenes like components. Current lines as of 2026-12-01: **4.7.2** is the latest stable release (4.7.0 about 2026-06-18), **4.6.x** is in maintenance (4.6.3 on 2026-05-20), and **4.8 is in beta** (beta 4 published). Why Godot at all: see [[Game Engine Picker]]. A full worked project: [[Build a Small Game Start to Finish in Godot]].

> [!summary] TL;DR
> - Godot = a **tree of nodes**; a **scene** (`.tscn`) is a saved subtree you can instance like a prefab; **one script per node**, and the script *is* the node.
> - Start in **typed GDScript** (`var speed: float = 200.0`): web export and the built-in profiler work, and types catch bugs like Luau strict mode. Use C# (.NET 8+) for heavy or shared logic on desktop.
> - Communicate with **"call down, signal up"**; put global managers (save, audio, event bus) in **autoloads**.
> - Store data in custom **`Resource`** classes (`.tres`), saves in `user://`, never `res://` at runtime.
> - Export needs **version-matched export templates**; CI command: `godot --headless --export-release "Windows Desktop" build/Game.exe`. Never commit `.godot/export_credentials.cfg`.
> - 4.6 changed defaults for new projects: **Jolt** 3D physics, **Direct3D 12** on Windows, new editor theme. 4.7 added **HDR output** and `AreaLight3D`.

## Use this note when
- You are opening Godot for the first time or coming back after Godot 3.
- You need the GDScript or C# syntax for signals, exports, tweens, scene changes or saving.
- You need to export or automate builds.
- Read instead: [[Game Programming Patterns]] for architecture, [[Physics and Collision Basics]] for movement physics, [[Game UI Implementation in Engines]] for Control layout, [[Save Systems and Settings Menus]] for robust saving.

## 1. What changed recently (so old tutorials don't trip you up)

| Version | Date | What matters |
|---|---|---|
| 4.0 | 2023-03 | Godot 3 → 4: `KinematicBody2D` → `CharacterBody2D`, `yield` → `await`, `connect("signal", self, "method")` → `signal.connect(callable)`, Vulkan renderers |
| 4.2–4.4 | 2023–2025 | C# Android/iOS (experimental), typed collections (`Array[int]`, typed `Dictionary` in 4.4), physics interpolation, Jolt as an option |
| 4.5 | 2025-09 | Shader baker, stencil buffer, accessibility (screen reader) work, `abstract` classes in GDScript (**unverified** details) |
| 4.6 | 2026-01-26 | **Jolt default for new 3D projects**, **Direct3D 12 default on new Windows projects**, "Modern" editor theme, dockable/floating panels, IK framework (`TwoBoneIK3D`, `FABRIK3D`), Step Out in debugger, Tracy/Perfetto/Instruments profiling for scripts, LibGodot embedding |
| 4.7 | ~2026-06-18 | **HDR output** (Windows, macOS, iOS, visionOS, Linux on Wayland), `AreaLight3D`, new Asset Store, Android build companion (GABE) stable, offset transforms on Control nodes, Steam Frame XR support |

Rule: when a tutorial shows `KinematicBody`, `yield`, `export var` or string-based `connect`, it is Godot 3.

## 2. The mental model: scenes made of nodes

- Everything is a **Node**. Nodes form a tree, just like Roblox Instances under `Workspace`.
- A **scene** is a saved tree of nodes (`.tscn`). Scenes can be *instanced* inside other scenes, which is how Godot does prefabs. A `Player.tscn` can be dropped into `Level1.tscn` many times. **Inherited scenes** are like prefab variants.
- Each node can have **one script** attached. The script `extends` the node type, so the script *is* the node (no separate component list as in Unity). For "components", add child nodes with their own scripts (e.g. a `Health` node under the player).
- Common node types:

| Node | Use |
|---|---|
| `Node2D` / `Node3D` | Base for anything positioned in 2D/3D |
| `Sprite2D`, `AnimatedSprite2D` | 2D images |
| `CharacterBody2D/3D` | Code-driven characters ([[Physics and Collision Basics]]) |
| `RigidBody2D/3D` | Physics-simulated objects |
| `Area2D/3D` | Trigger volumes (like `Touched` zones) |
| `CollisionShape2D/3D` | Gives a body its shape |
| `TileMapLayer` | 2D tile levels (replaces the old single `TileMap` node from 4.3) |
| `Camera2D/3D` | View |
| `Control` (and `Button`, `Label`, containers) | UI ([[Game UI Implementation in Engines]]) |
| `AudioStreamPlayer` / `2D` / `3D` | Sound ([[Audio in Games]]) |
| `Timer`, `AnimationPlayer`, `AnimationTree`, `Tween` (created in code) | Timing and animation |
| `NavigationAgent2D/3D`, `NavigationRegion2D/3D` | Pathfinding ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]) |
| `MultiplayerSpawner`, `MultiplayerSynchronizer` | Networking ([[Multiplayer Netcode]]) |

- **Autoloads** (Project Settings → Globals → Autoload) are singleton scenes/scripts loaded at start: use them for a save manager, audio manager, or event bus ([[Game Programming Patterns]]).
- **Groups** tag nodes (`add_to_group("enemies")`) similar to CollectionService tags. `get_tree().get_nodes_in_group("enemies")` returns them all; `get_tree().call_group("enemies", "stun", 2.0)` calls a method on each.
- **Unique names**: right-click a node → *Access as Unique Name*, then `%HealthBar` finds it anywhere in the same scene, robust to reparenting.

## 3. Lifecycle callbacks

| Callback | When | Roblox analogue |
|---|---|---|
| `_init()` | Object constructed (before entering tree) | `Instance.new` |
| `_enter_tree()` | Node added to the tree (children may not be ready) | `AncestryChanged` |
| `_ready()` | Node and its children entered the tree (runs once) | Script start |
| `_process(delta)` | Every rendered frame | `RenderStepped`/`Heartbeat` |
| `_physics_process(delta)` | Fixed physics tick (60 Hz default) | `Stepped` |
| `_input(event)` / `_unhandled_input(event)` | Input events (UI gets first chance before `_unhandled_input`) | `UserInputService.InputBegan` |
| `_exit_tree()` | Node removed | `Destroying` |
| `_notification(what)` | Low-level events (window focus, quit request) | `game:BindToClose` |

Order: `_ready` runs children first, then parents. `@onready var x = $Child` assigns just before `_ready`.

## 4. GDScript vs C#

| | GDScript | C# (.NET) |
|---|---|---|
| Feel | Python-like, indentation, optional static types | The C# you know |
| Setup | Built in | Needs the .NET build of Godot; Godot 4.5+ needs .NET 8+ (Android export .NET 9+) |
| Web export | Yes | **No** in Godot 4 (docs say use Godot 3 if you need C# on web) |
| Mobile | Yes | Android/iOS supported since 4.2 but marked experimental |
| Built-in profiler | Supported | **Not supported**; docs point to Rider/dotTrace |
| Naming | snake_case | PascalCase; string APIs (`Call`, `Connect`, `CallDeferred`) still want snake_case or the generated `MethodName.X` |
| Speed | Fine for gameplay glue; slower for tight maths loops | Much faster for heavy loops |
| Best for | Gameplay glue, quick iteration | Heavy logic, sharing code with your Windows apps, NuGet libraries |

Practical advice: use **GDScript with static typing** for your first game so web export and the profiler work, and move hot or shared logic to C# (or GDExtension in C++/Rust) later if needed. Turn on **Project Settings → Debug → GDScript → Untyped Declaration = Warn** (or Error) to force types, similar to Luau `--!strict`.

### Typed GDScript cheat sheet

Not run — check before use.

```gdscript
class_name Inventory          # global type name, usable anywhere
extends Node

const MAX_SLOTS := 20
enum Rarity { COMMON, RARE, EPIC }

@export var start_gold: int = 50
@export_range(0.0, 1.0) var drop_chance: float = 0.25
@export var item_scene: PackedScene

var items: Array[String] = []
var counts: Dictionary[String, int] = {}   # typed dictionaries need 4.4+

func add(item: String, amount: int = 1) -> bool:
	if items.size() >= MAX_SLOTS and not counts.has(item):
		return false
	if not counts.has(item):
		items.append(item)
	counts[item] = counts.get(item, 0) + amount
	return true

func wait_then_heal(seconds: float) -> void:
	await get_tree().create_timer(seconds).timeout   # like task.wait()
	print("healed")
```

## 5. A complete player script (GDScript)

Not run — check before use.

```gdscript
# player.gd  attached to a CharacterBody2D
extends CharacterBody2D

signal coins_changed(total: int)

@export var speed: float = 220.0
@export var jump_velocity: float = -420.0
var coins: int = 0

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity += get_gravity() * delta
	if Input.is_action_just_pressed("jump") and is_on_floor():
		velocity.y = jump_velocity
	var dir := Input.get_axis("move_left", "move_right")
	velocity.x = dir * speed
	move_and_slide()

func add_coin() -> void:
	coins += 1
	coins_changed.emit(coins)
```

`@export` shows the variable in the Inspector (like an attribute you can tweak per instance). Input actions (`jump`, `move_left`) are defined in Project Settings → Input Map. Add both keyboard and gamepad events to each action from day one. Coyote time and jump buffering for this script: [[Physics and Collision Basics]].

### Adding input actions from code (useful for templates)

Not run — check before use.

```gdscript
func _ensure_action(name: String, key: Key, pad_button: JoyButton) -> void:
	if not InputMap.has_action(name):
		InputMap.add_action(name)
	var k := InputEventKey.new()
	k.physical_keycode = key          # physical = layout-independent (WASD on AZERTY)
	InputMap.action_add_event(name, k)
	var j := InputEventJoypadButton.new()
	j.button_index = pad_button
	InputMap.action_add_event(name, j)

func _ready() -> void:
	_ensure_action("jump", KEY_SPACE, JOY_BUTTON_A)
```

## 6. Signals (Godot's events)

Signals are Godot's built-in observer pattern: a node emits, others listen. Prefer them over reaching up the tree with `get_parent()`.

Not run — check before use.

```gdscript
# coin.gd  attached to an Area2D
extends Area2D

func _ready() -> void:
	body_entered.connect(_on_body_entered)

func _on_body_entered(body: Node2D) -> void:
	if body.has_method("add_coin"):
		body.add_coin()
		queue_free()   # like :Destroy(), deferred to end of frame
```

Not run — check before use.

```gdscript
# hud.gd  listens to the player
extends CanvasLayer
@onready var label: Label = $CoinLabel

func _ready() -> void:
	var player := get_tree().get_first_node_in_group("player")
	player.coins_changed.connect(func(total): label.text = "Coins: %d" % total)
```

The same in C#:

Not run — check before use.

```csharp
using Godot;

public partial class Player : CharacterBody2D
{
    [Signal] public delegate void CoinsChangedEventHandler(int total);
    [Export] public float Speed = 220f;
    private int _coins;

    public void AddCoin()
    {
        _coins++;
        EmitSignal(SignalName.CoinsChanged, _coins);
    }
}

// elsewhere:  player.CoinsChanged += total => label.Text = $"Coins: {total}";
```

Notes: the delegate name must end in `EventHandler`; the generated event drops the suffix. Rebuild before new signals appear in the editor. Godot C# classes must be `partial`. When a C# listener subscribes with `+=` to a node that outlives it, unsubscribe in `_ExitTree()`; editor-connected signals disconnect automatically.

**Rule of thumb:** "call down, signal up". Parents call methods on children; children emit signals that parents connect to. Siblings talk through the parent or an event-bus autoload.

Useful connect flags: `CONNECT_ONE_SHOT` (auto-disconnect after first emit), `CONNECT_DEFERRED` (run at idle time, safe for physics callbacks that change the tree).

## 7. Resources: Godot's ScriptableObjects

A `Resource` is a data object saved as `.tres`/`.res`. Make your own for items, enemies, weapons and levels, and edit them in the Inspector.

Not run — check before use.

```gdscript
# item_data.gd
class_name ItemData
extends Resource

@export var id: StringName
@export var display_name: String
@export var icon: Texture2D
@export var price: int = 10
@export var stackable: bool = true
```

Create one via FileSystem → New Resource → ItemData, then `@export var item: ItemData` on any node. Pitfall: resources loaded from disk are **shared**; if you modify a loaded resource at runtime, every user sees it. Call `item.duplicate()` for a per-instance copy (or tick *Local to Scene*).

## 8. Spawning scenes at runtime

Not run — check before use.

```gdscript
const BULLET := preload("res://bullet.tscn")

func shoot() -> void:
	var b := BULLET.instantiate()
	b.global_position = $Muzzle.global_position
	get_tree().current_scene.add_child(b)
```

`preload` loads at parse time (constant path); `load()` loads at runtime; `ResourceLoader.load_threaded_request()` loads in the background for big levels. For many bullets, pool them ([[Game Programming Patterns]]).

## 9. Changing scenes and transitions

Not run — check before use.

```gdscript
# scene_router.gd  (autoload "Router") with a CanvasLayer + ColorRect "Fade" child
extends CanvasLayer
@onready var fade: ColorRect = $Fade

func go(path: String) -> void:
	var t := create_tween()
	t.tween_property(fade, "modulate:a", 1.0, 0.25)
	await t.finished
	get_tree().change_scene_to_file(path)
	await get_tree().process_frame            # let the new scene run _ready
	create_tween().tween_property(fade, "modulate:a", 0.0, 0.25)
```

Set the ColorRect's `mouse_filter` to *Ignore* when transparent so it does not block clicks.

## 10. Tweens, timers and animation

- `create_tween()` returns a `Tween` bound to the node (killed if the node is freed). Chain with `.tween_property()`, `.tween_interval()`, `.tween_callback()`; run steps together with `.set_parallel(true)`.
- `get_tree().create_timer(0.5).timeout` for one-off waits; a `Timer` node for repeating ones.
- `AnimationPlayer` animates *any* property (including calling methods), and `AnimationTree` blends states for characters.

Not run — check before use.

```gdscript
func pop(node: Control) -> void:
	node.pivot_offset = node.size / 2
	node.scale = Vector2(0.6, 0.6)
	var t := node.create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	t.tween_property(node, "scale", Vector2.ONE, 0.25)
```

Game feel recipes (shake, hit-stop, squash): [[Game Feel and Juice]] and [[Build a Small Game Start to Finish in Godot]].

## 11. Saving data

Not run — check before use.

```gdscript
const SAVE_PATH := "user://save.json"

func save_game(data: Dictionary) -> void:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	f.store_string(JSON.stringify(data))

func load_game() -> Dictionary:
	if not FileAccess.file_exists(SAVE_PATH):
		return {}
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	var parsed = JSON.parse_string(f.get_as_text())
	return parsed if parsed is Dictionary else {}
```

`user://` maps to `%APPDATA%\Godot\app_userdata\<project>` on Windows (or `%APPDATA%\<name>` if you enable *Use Custom User Dir*). Version your save format and write atomically: the full pattern (temp file, backup, migration, settings with `ConfigFile`) is in [[Save Systems and Settings Menus]]. Note JSON turns all numbers into floats; cast back with `int()`.

## 12. Physics interpolation and the fixed tick

Physics runs at **60 ticks/s** by default (Project Settings → Physics → Common → Physics Ticks per Second). On a 144 Hz monitor that causes visible stutter for moving bodies. Turn on **Physics → Common → Physics Interpolation** (2D and 3D both supported from 4.4) so rendering blends between ticks; then move bodies only in `_physics_process`, and call `reset_physics_interpolation()` after teleporting. Background: fixed timestep in [[Game Programming Patterns]].

## 13. Debugging toolkit

- **Remote scene tree**: while the game runs, the Scene dock shows a *Remote* tab: inspect and edit live values (like Studio's Explorer during Play).
- `print()`, `print_debug()` (adds file/line), `push_warning()`, `push_error()` (shows in Debugger → Errors), `assert(cond, "msg")` (debug builds only).
- Breakpoints (F9), step over/into and, from 4.6, **Step Out**.
- **Debug menu**: Visible Collision Shapes, Visible Navigation, Run Multiple Instances (for multiplayer).
- Profiler, Visual Profiler, Monitors: [[Performance and Profiling in Engines]].

## 14. Exporting

1. **Editor → Manage Export Templates** → download templates for your exact Godot version.
2. **Project → Export → Add…** a preset (Windows Desktop, Linux, Web, Android...). Missing SDKs or templates block that preset until fixed.
3. Output: an executable plus a `.pck` (default: uncompressed, fast to read). Tick *Embed PCK* for a single exe. ZIP packs are smaller and modder-friendly but need `--main-pack` to load.
4. Command line for CI:

Not run — check before use.

```bash
godot --headless --path ./mygame --export-release "Windows Desktop" build/MyGame.exe
```

Paths are relative to the project, not the shell's working directory. Use `--export-debug` for a build with the debugger enabled, `--export-pack` for just the `.pck`.

5. Commit `export_presets.cfg`; **do not commit** `.godot/export_credentials.cfg` (holds secrets such as keystore passwords). Add `.godot/` to `.gitignore` (it is a cache).
6. For Windows builds, see [[Code Signing and SmartScreen]] for why unsigned exes get warnings. Windows export can set the icon and version info if `rcedit` is configured in Editor Settings.
7. **Web export** needs a server that sends cross-origin isolation headers for threads, or tick *Thread Support* off for simpler hosting (itch.io has a "SharedArrayBuffer support" checkbox). C# projects cannot export to web.

### GitHub Actions sketch

Not run — check before use.

```yaml
name: build
on: [push]
jobs:
  export:
    runs-on: ubuntu-latest
    container: barichello/godot-ci:4.7   # community image; check the tag exists
    steps:
      - uses: actions/checkout@v7
      - run: mkdir -p build/windows build/web
      - run: godot --headless --export-release "Windows Desktop" build/windows/Game.exe
      - run: godot --headless --export-release "Web" build/web/index.html
      - uses: actions/upload-artifact@v4
        with: { name: builds, path: build }
```

## 15. Project layout that stays tidy

Not run — check before use (folder layout, not code).

```text
res://
  scenes/        player/, enemies/, levels/, ui/
  scripts/       autoload/ (events.gd, save.gd, audio.gd), shared/
  resources/     items/, enemies/ (.tres data)
  assets/        art/, audio/, fonts/, shaders/
  addons/        third-party plugins (GodotSteam, Dialogic, etc.)
```

Keep a scene and its script side by side (`player.tscn` + `player.gd`) once a project grows; either layout works if you are consistent.

## 16. Two-week learning plan

| Days | Do |
|---|---|
| 1–2 | Official "Your first 2D game" tutorial end to end |
| 3–4 | Rebuild a small game you know well (a Roblox obby, a browser game, a classic arcade game) as a 2D platformer: CharacterBody2D, tiles, coins, HUD |
| 5–6 | Add a main menu, pause menu, save/load ([[Save Systems and Settings Menus]]) |
| 7–8 | Add juice: tweens, screenshake, particles ([[Game Feel and Juice]]) |
| 9–10 | Export to Windows and Web, put it on itch.io ([[Publishing Indie Games]]) |
| 11–14 | Enter a short jam ([[Scope Control and Game Jams]]) |

## 17. Version status as of 2026-12-01

| Line | Status | Notes |
|---|---|---|
| 4.7.x | Current stable | 4.7.0 about 2026-06-18; 4.7.1 about four weeks later ("no known incompatibilities"); 4.7.2 with 57 fixes, about 2026-08-18; 4.7.2 confirmed as the latest release on 2026-12-01 |
| 4.6.x | Previous stable, maintenance | 4.6.0 2026-01-26, 4.6.1 2026-03-19, 4.6.2 2026-04-01, 4.6.3 about 2026-05 |
| 4.8 | **Beta** (feature freeze at beta 1; beta 4 published, described as one of the last betas) | Don't start production on a beta; check https://godotengine.org/releases/ for the stable date |

Rule for an AI assistant: pin the exact editor version in the project's `README` and in CI (a `barichello/godot-ci:4.7.2`-style tag), because export templates, `.godot/` caches and some `.tscn` serialisation details must match. Opening a 4.7 project in 4.6 can silently drop properties added in 4.7 (for example the new Control offset-transform fields); go forward only, and commit before upgrading.

### Upgrading 4.6 to 4.7 safely
1. Commit, then open the project in 4.7 and let it re-import (the `.godot/` folder is rebuilt).
2. Read the official migration notes for 4.6 to 4.7 (linked from the release page) and search your scripts for anything listed.
3. Run the game. If the editor offers **Project → Tools → Upgrade Project Files**, use it so every `.tscn`/`.tres` is resaved in the new format in one commit (cleaner diffs later; menu name **unverified**).
4. Re-download export templates for the exact new version and re-export every preset.

## Worked example

**Goal:** add a second, data-driven enemy type to Orb Rush ([[Build a Small Game Start to Finish in Godot]]) using the Godot features from this note: a custom `Resource` for stats, `@export` to pick it per spawn, a tiny state machine, and the same `Resource` read from C# to show the two languages side by side. The "dasher" slows, telegraphs with a flash, then charges in a straight line.

Step 1 — a Resource describing an enemy type. Create two `.tres` files from it: `chaser.tres` (speed 140, turn 3.0, no dash) and `dasher.tres` (speed 90, dash 600 for 0.35 s every 2.2 s, unlocked after 30 s).

Not run — check before use.

```gdscript
# scripts/enemy_type.gd
class_name EnemyType
extends Resource

@export var id: StringName = &"chaser"
@export var colour: Color = Color("#FF5A5F")
@export_range(40.0, 400.0) var speed: float = 140.0
@export_range(0.5, 8.0) var turn_rate: float = 3.0
@export var can_dash: bool = false
@export var dash_speed: float = 600.0
@export var dash_time: float = 0.35
@export var dash_every: float = 2.2
@export var telegraph_time: float = 0.4
@export var unlock_after_seconds: float = 0.0   # spawner only picks it after this much survival time
```

Step 2 — the enemy reads the type. It is an `enum` + `match` state machine (`CHASE`, `TELEGRAPH`, `DASH`), the right size for two or three states ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]).

Not run — check before use.

```gdscript
# scripts/enemy.gd  (replaces the simple chaser; works for both types)
extends CharacterBody2D

enum Mode { CHASE, TELEGRAPH, DASH }
@export var type: EnemyType
var target: Node2D
var speed_mult := 1.0
var _mode: Mode = Mode.CHASE
var _dir := Vector2.RIGHT
var _timer := 0.0

func _ready() -> void:
	add_to_group("enemies")
	if type == null:
		type = preload("res://resources/enemies/chaser.tres")
	$Visual.color = type.colour
	_timer = type.dash_every
	target = get_tree().get_first_node_in_group("player") as Node2D

func _physics_process(delta: float) -> void:
	if target == null or Game.state != Game.State.PLAYING:
		return
	_timer -= delta
	match _mode:
		Mode.CHASE:
			var desired := global_position.direction_to(target.global_position)
			_dir = Vector2.from_angle(rotate_toward(_dir.angle(), desired.angle(), type.turn_rate * delta))
			velocity = _dir * type.speed * speed_mult
			if type.can_dash and _timer <= 0.0:
				_enter(Mode.TELEGRAPH, type.telegraph_time)
		Mode.TELEGRAPH:
			velocity = velocity.move_toward(Vector2.ZERO, 2000.0 * delta)
			_dir = global_position.direction_to(target.global_position)   # aim locks when the telegraph ends
			if _timer <= 0.0:
				_enter(Mode.DASH, type.dash_time)
		Mode.DASH:
			velocity = _dir * type.dash_speed
			if _timer <= 0.0:
				_enter(Mode.CHASE, type.dash_every)
	move_and_slide()
	$Visual.rotation = _dir.angle()

func _enter(m: Mode, t: float) -> void:
	_mode = m
	_timer = t
	if m == Mode.TELEGRAPH:
		var tw := create_tween().set_loops(2)
		tw.tween_property($Visual, "modulate", Color(3, 3, 3), t * 0.25)   # values above 1.0 glow when glow is on
		tw.tween_property($Visual, "modulate", Color.WHITE, t * 0.25)
```

Step 3 — the spawner picks an unlocked type. `type` is assigned **before** `add_child`, so `_ready` sees it.

Not run — check before use.

```gdscript
# additions to spawner.gd
@export var enemy_types: Array[EnemyType] = []

func _pick_type() -> EnemyType:
	var open: Array[EnemyType] = []
	for t in enemy_types:
		if Game.survived >= t.unlock_after_seconds:
			open.append(t)
	return open.pick_random() if not open.is_empty() else null

func _spawn_enemy(speed_mult: float) -> void:
	var e := ENEMY.instantiate()
	e.type = _pick_type()
	e.speed_mult = speed_mult
	e.global_position = _random_point(220.0)
	add_child(e)
```

Step 4 — the same Resource from C#. C# cannot see a GDScript class as a C# type, but it can read any property with `Get()` and the snake_case name. Useful when a heavier C# system (a wave planner, a stats exporter) needs the data.

Not run — check before use.

```csharp
using Godot;

public partial class WaveReport : Node
{
    [Export] public Resource DasherType; // assign dasher.tres in the Inspector

    public override void _Ready()
    {
        float speed = DasherType.Get("speed").AsSingle();
        bool canDash = DasherType.Get("can_dash").AsBool();
        GD.Print($"Dasher speed {speed}, dashes: {canDash}");
    }
}
```

**Check it works:** drag both `.tres` files into the spawner's `enemy_types` array. Run: for 30 s only red chasers appear, then dashers start flashing twice and charging. If every dasher changes when you tweak one at runtime, you edited the shared loaded Resource; `duplicate()` it per enemy first (pitfall from section 7). If dashers never dash, check `can_dash` is ticked in `dasher.tres`, not just in the script default.


## What great looks like (Godot project acceptance checklist)

- [ ] **Version pinned** (4.7.2 now) in `README`, `project.godot` features and CI image; export templates match exactly.
- [ ] **Typed GDScript everywhere**: *Project Settings → Debug → GDScript → Untyped Declaration* set to Warn or Error; no `Variant` leaks in hot code.
- [ ] **Scene tree is clean**: one scene per reusable thing, `%UniqueName` access instead of long `$A/B/C` paths, no `get_parent().get_parent()`.
- [ ] **Autoloads only for real globals** (game flow, save, settings, audio, events); gameplay objects talk with signals.
- [ ] **Game flow owned by one state machine** (below); pause uses `get_tree().paused` and `process_mode`, not flags sprinkled in scripts.
- [ ] **Loading never freezes**: big scenes load with `ResourceLoader.load_threaded_request` behind a fade.
- [ ] **Input via actions** (never raw keycodes in gameplay), remappable and saved ([[Save Systems and Settings Menus]]).
- [ ] **Physics interpolation on** for anything moving at 60 Hz physics on high-refresh displays.
- [ ] **No errors or warnings** in the Debugger's Errors tab during a full playthrough; orphan node count stays flat (Monitors → Object → Orphan Nodes).
- [ ] **Export presets committed**, credentials file ignored, a headless CI export succeeds on every push.

## Game-flow state machine with pause and threaded scene loading (complete)

One autoload owns the high-level state; screens and gameplay listen to it. Background: [[State Machines for Apps and Games]].

Not run — check before use.

```gdscript
# game_flow.gd - autoload "GameFlow"; add a CanvasLayer child scene "Fader" with a full-rect ColorRect
extends Node

enum State { BOOT, MENU, LOADING, PLAYING, PAUSED, GAME_OVER }

signal state_changed(from: State, to: State)
signal load_progress(ratio: float)

const ALLOWED := {
	State.BOOT: [State.MENU],
	State.MENU: [State.LOADING],
	State.LOADING: [State.PLAYING, State.MENU],
	State.PLAYING: [State.PAUSED, State.GAME_OVER, State.LOADING],
	State.PAUSED: [State.PLAYING, State.LOADING],
	State.GAME_OVER: [State.LOADING],
}

var state: State = State.BOOT
var _pending_path := ""
var _next_state_after_load: State = State.PLAYING
@onready var _fade: ColorRect = $Fader/ColorRect

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS          # keeps working while the tree is paused
	_fade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_fade.modulate.a = 0.0
	_change(State.MENU)

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed(&"pause"):
		if state == State.PLAYING:
			_change(State.PAUSED)
		elif state == State.PAUSED:
			_change(State.PLAYING)
		get_viewport().set_input_as_handled()

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and state == State.PLAYING:
		_change(State.PAUSED)                         # auto-pause on alt-tab / phone call

func go_to(scene_path: String, then: State = State.PLAYING) -> void:
	if not _can(State.LOADING):
		return
	_pending_path = scene_path
	_next_state_after_load = then
	_change(State.LOADING)
	await _fade_to(1.0)
	var err := ResourceLoader.load_threaded_request(scene_path)
	if err != OK:
		push_error("Could not start loading %s (%d)" % [scene_path, err])
		_change(State.MENU)
		await _fade_to(0.0)
		return
	set_process(true)

func game_over() -> void:
	_change(State.GAME_OVER)

func _process(_delta: float) -> void:
	if state != State.LOADING or _pending_path.is_empty():
		set_process(false)
		return
	var progress := []
	var status := ResourceLoader.load_threaded_get_status(_pending_path, progress)
	match status:
		ResourceLoader.THREAD_LOAD_IN_PROGRESS:
			load_progress.emit(progress[0] if progress.size() > 0 else 0.0)
		ResourceLoader.THREAD_LOAD_LOADED:
			set_process(false)
			var packed := ResourceLoader.load_threaded_get(_pending_path) as PackedScene
			_pending_path = ""
			get_tree().change_scene_to_packed(packed)
			await get_tree().process_frame          # let the new scene's _ready run
			_change(_next_state_after_load)
			await _fade_to(0.0)
		ResourceLoader.THREAD_LOAD_FAILED, ResourceLoader.THREAD_LOAD_INVALID_RESOURCE:
			set_process(false)
			push_error("Loading failed: " + _pending_path)
			_pending_path = ""
			_change(State.MENU)
			await _fade_to(0.0)

func _can(to: State) -> bool:
	return to in ALLOWED.get(state, [])

func _change(to: State) -> void:
	if to == state or (state != State.BOOT and not _can(to)):
		return
	var from := state
	state = to
	get_tree().paused = to in [State.PAUSED, State.GAME_OVER, State.LOADING]
	state_changed.emit(from, to)

func _fade_to(alpha: float) -> void:
	_fade.mouse_filter = Control.MOUSE_FILTER_STOP if alpha > 0.0 else Control.MOUSE_FILTER_IGNORE
	var t := create_tween().set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	t.tween_property(_fade, "modulate:a", alpha, 0.25)
	await t.finished
```

Wiring: the pause menu scene sets `process_mode = PROCESS_MODE_WHEN_PAUSED` and shows itself on `state_changed(_, PAUSED)`; the main menu's Play button calls `GameFlow.go_to("res://scenes/arena.tscn")`; the player calls `GameFlow.game_over()` on death. The `Fader` must be a `CanvasLayer` with a high `layer` (e.g. 100) so it covers everything.

## Juice autoload: hit-stop, flash and pop

Feel principles and numbers: [[Game Feel and Juice]]; shake maths: [[Game Maths Essentials]] section 11.

Not run — check before use.

```gdscript
# juice.gd - autoload "Juice"
extends Node

var reduce_motion := false        # bind to your accessibility setting
var _stop_depth := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS

## Freeze time briefly on impact. 0.04–0.08 s for hits, 0.1–0.15 s for kills.
func hit_stop(seconds: float, scale: float = 0.05) -> void:
	_stop_depth += 1
	Engine.time_scale = scale
	# ignore_time_scale = true so the timer runs in real time
	await get_tree().create_timer(seconds, true, false, true).timeout
	_stop_depth -= 1
	if _stop_depth == 0:
		Engine.time_scale = 1.0

## White flash using a shader parameter "flash" (0..1) on the sprite's ShaderMaterial,
## or modulate overbright as a fallback when there is no shader.
func flash(item: CanvasItem, duration: float = 0.08) -> void:
	var mat := item.material as ShaderMaterial
	var t := item.create_tween()
	if mat:
		mat.set_shader_parameter("flash", 1.0)
		t.tween_method(func(v: float) -> void: mat.set_shader_parameter("flash", v), 1.0, 0.0, duration)
	else:
		item.modulate = Color(3, 3, 3)
		t.tween_property(item, "modulate", Color.WHITE, duration)

## Spawn "pop": scale from 0 with overshoot.
func pop_in(node: Node2D, duration: float = 0.18) -> void:
	if reduce_motion:
		return
	var target := node.scale
	node.scale = Vector2.ZERO
	node.create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT) \
		.tween_property(node, "scale", target, duration)
```

Matching flash shader (each enemy needs its own material instance, or use `instance uniform`):

```glsl
shader_type canvas_item;
instance uniform float flash : hint_range(0.0, 1.0) = 0.0;
void fragment() {
	vec4 c = texture(TEXTURE, UV) * COLOR;
	COLOR = vec4(mix(c.rgb, vec3(1.0), flash), c.a);
}
```

With `instance uniform`, set it per node with `item.set_instance_shader_parameter("flash", v)` instead of the material call, and all enemies can share one material (**check** that per-instance uniforms are supported for `canvas_item` in your version and renderer; they were added for 2D in 4.x, **unverified** for the Compatibility renderer).

## GDScript gotchas that cost hours

| Gotcha | Symptom | Fix |
|---|---|---|
| `var x := some_dict["k"]` | "Cannot infer the type" error | Annotate: `var x: int = some_dict["k"]` |
| `@onready` on a node that's added later | `null` in `_ready` | Use `%Unique` names, `await ready`, or fetch on demand |
| `await` on something belonging to a freed node | Errors after scene change | Check `is_instance_valid(self)` after await, or use tree-bound timers |
| Connecting a signal every time a menu opens | Handler runs 2×, 3×… | Connect once in `_ready`, or `connect(..., CONNECT_ONE_SHOT)`, or check `is_connected` |
| Modifying an array while iterating it | Skipped elements | Iterate over `.duplicate()` or collect removals |
| `queue_free()` then using the node same frame | Still "valid" until end of frame, then crashes later | Remove from your lists immediately |
| Integer division `5 / 2` | Gives 2 | Use `5 / 2.0` or `float()` |
| Comparing `StringName` and `String` in typed code | Works, but `&"jump"` is faster in hot paths | Use `&"action"` literals for actions and groups |
| `Resource` shared between instances | Changing one enemy's stats changes all | Mark *Local To Scene* or `duplicate()` before mutating |
| Global `class_name` clashes with an addon | "Class hides a global script class" | Prefix your classes (`OR_Enemy`) or rename |

## Second worked example: a desktop tool built with Godot (sprite-sheet packer)

**Goal:** a small Windows/macOS/Linux desktop tool that takes dropped PNG frames, packs them into a sprite sheet and writes a JSON atlas. Godot is a solid tool platform (several popular open-source art tools are built on it). Tool-specific needs differ from games: low CPU when idle, native file dialogs, drag and drop, window size memory, and normal desktop UI scaling. General desktop-app expectations: [[Desktop App Engineering MOC]] if you need them beyond this example; distribution and signing: [[Code Signing and SmartScreen]].

Project settings that make Godot behave like an app:

| Setting | Value | Why |
|---|---|---|
| *Application → Run → Low Processor Mode* | On | Redraw only when something changes; near-zero idle CPU |
| *Display → Window → Size* | 1280×800, resizable, *Stretch Mode* `disabled` | Apps resize layouts, they don't scale a fixed canvas |
| *Display → Window → DPI → Allow hiDPI* | On | Sharp text on high-DPI screens; set `content_scale_factor` from `DisplayServer.screen_get_scale()` |
| *GUI → Theme* | One app theme with system-like font sizes | Looks like a tool, not a game menu |

Not run — check before use.

```gdscript
# packer_main.gd - root Control of the tool
extends Control

@onready var list: ItemList = %FrameList
@onready var preview: TextureRect = %Preview
var frames: Array[Image] = []
var names: Array[String] = []

func _ready() -> void:
	get_window().files_dropped.connect(_on_files_dropped)
	get_window().content_scale_factor = DisplayServer.screen_get_scale()
	%ExportButton.pressed.connect(_on_export_pressed)

func _on_files_dropped(paths: PackedStringArray) -> void:
	for p in paths:
		if p.get_extension().to_lower() != "png":
			continue
		var img := Image.load_from_file(p)
		if img:
			frames.append(img)
			names.append(p.get_file().get_basename())
			list.add_item(names[-1])
	_rebuild_preview()

func _rebuild_preview() -> void:
	if frames.is_empty():
		return
	var sheet := _pack()
	preview.texture = ImageTexture.create_from_image(sheet.image)

func _pack() -> Dictionary:
	# Simple shelf packer: rows of frames, width capped at 2048 px.
	const MAX_W := 2048
	var x := 0; var y := 0; var row_h := 0; var w := 0
	var rects: Array[Rect2i] = []
	for img in frames:
		if x + img.get_width() > MAX_W:
			x = 0; y += row_h; row_h = 0
		rects.append(Rect2i(x, y, img.get_width(), img.get_height()))
		x += img.get_width(); row_h = maxi(row_h, img.get_height()); w = maxi(w, x)
	var sheet := Image.create_empty(w, y + row_h, false, Image.FORMAT_RGBA8)
	for i in frames.size():
		var src := frames[i]
		if src.get_format() != Image.FORMAT_RGBA8:
			src.convert(Image.FORMAT_RGBA8)
		sheet.blit_rect(src, Rect2i(Vector2i.ZERO, src.get_size()), rects[i].position)
	return {"image": sheet, "rects": rects}

func _on_export_pressed() -> void:
	DisplayServer.file_dialog_show("Export sprite sheet", OS.get_system_dir(OS.SYSTEM_DIR_PICTURES),
		"sheet.png", false, DisplayServer.FILE_DIALOG_MODE_SAVE_FILE, PackedStringArray(["*.png"]),
		_on_export_path_chosen)

func _on_export_path_chosen(ok: bool, paths: PackedStringArray, _filter: int) -> void:
	if not ok or paths.is_empty():
		return
	var packed := _pack()
	var png_path := paths[0]
	(packed.image as Image).save_png(png_path)
	var atlas := {}
	for i in names.size():
		var r: Rect2i = packed.rects[i]
		atlas[names[i]] = {"x": r.position.x, "y": r.position.y, "w": r.size.x, "h": r.size.y}
	var f := FileAccess.open(png_path.get_basename() + ".json", FileAccess.WRITE)
	f.store_string(JSON.stringify({"frames": atlas}, "\t"))
```

**Edge cases:** native dialogs (`DisplayServer.file_dialog_show`) need the *Display → Window → Use Native File Dialogs*-style support on each OS (fallback to `FileDialog` if `DisplayServer.has_feature(DisplayServer.FEATURE_NATIVE_DIALOG_FILE)` is false); very large frames over 2048 px wide need their own row; remember the last export folder in a `ConfigFile`. **Check it works:** drop 12 PNGs, export, and confirm the JSON rects match the frames when loaded into a Godot `AtlasTexture`; CPU near 0% while idle with Low Processor Mode on.

## Common AI mistakes with Godot 4

| Mistake | Fix |
|---|---|
| Godot 3 APIs (`KinematicBody2D`, `yield`, `export var`, `connect("s", self, "m")`, `instance()`) | Godot 4: `CharacterBody2D`, `await`, `@export`, `signal.connect(callable)`, `instantiate()` |
| `move_and_slide(velocity)` with arguments | Godot 4 uses the `velocity` property, then `move_and_slide()` with no args |
| `TileMap` node with layers | `TileMapLayer` nodes since 4.3 |
| Untyped GDScript everywhere | Typed variables and function signatures |
| `get_node("../../Player")` paths | Groups, `%UniqueName`, exported `NodePath`/node references, or signals |
| Writing saves to `res://` | `user://` (res:// is read-only in exports) |
| Pause menu that stops responding | `process_mode` on the menu; tweens with `TWEEN_PAUSE_PROCESS` |
| Loading a big scene with `load()` on the main thread during gameplay | Threaded loading behind a fade (section above) |
| C# Godot code for a web game | C# doesn't export to web in 4.x; use GDScript |
| `_process` for physics movement | `_physics_process` + physics interpolation |
| Inventing node names or properties | Check the class reference for the pinned version (docs.godotengine.org/en/4.7) |

Visual targets for menus and HUDs: [[Sleek Game and Roblox UI References]]. Project template: [[Template - Godot 4 Project]].

## Pitfalls
- **Moving a `CharacterBody` in `_process`.** Causes jitter and FPS-dependent behaviour. Move in `_physics_process`.
- **Changing the tree inside a physics callback** (e.g. `queue_free` is fine, but `add_child` on a body in `body_entered` can error). Use `call_deferred("add_child", node)` or `CONNECT_DEFERRED`.
- **Editing shared Resources at runtime.** All instances change. `duplicate()` first.
- **Untyped GDScript everywhere.** Slower and bugs hide until runtime. Use types and the warning setting.
- **`get_node("../../UI/Label")` paths.** Break on reparenting. Use signals, groups or `%UniqueName`.
- **Choosing C# then needing web.** Not possible in Godot 4.
- **Following Godot 3 tutorials.** See the version table above.
- **Forgetting export templates match the editor version** (4.7.1 editor needs 4.7.1 templates).

## Quick reference

| Task | GDScript |
|---|---|
| Find child | `$Path/To/Node` or `%Unique` |
| Free node | `queue_free()` |
| Wait | `await get_tree().create_timer(1.0).timeout` |
| Next frame | `await get_tree().process_frame` |
| Random | `randf()`, `randi_range(a, b)`, `RandomNumberGenerator` with `seed` |
| Pause game | `get_tree().paused = true` (set UI `process_mode = PROCESS_MODE_ALWAYS`) |
| Time scale | `Engine.time_scale = 0.5` |
| Quit | `get_tree().quit()` |
| Screen size | `get_viewport().get_visible_rect().size` |
| Deferred call | `call_deferred("method")` or `method.call_deferred()` |

## FAQ

**Which Godot version should a new project use on 2026-12-01?** The latest 4.7.x patch (4.7.2). 4.8 is still in beta. Use 4.6.x only if a plugin you depend on has not been updated yet, and pin the version either way (section 17).

**GDScript or C# for my first Godot game?** Typed GDScript: web export works, the built-in profiler works, and iteration is faster. Move a hot loop to C# later; see section 4 and [[Game Engine Picker]].

**Can I mix GDScript and C# in one project?** Yes, with the .NET editor build. Cross-language calls go through `Call()`/`Get()`/`Connect()` with snake_case names, and the project can then no longer export to web.

**What replaces Roblox's `CollectionService` tags?** Groups: `add_to_group("enemies")`, `get_tree().get_nodes_in_group("enemies")`, `call_group()`. Group membership is not saved in user data, so store anything persistent on the node or a Resource.

**Where do saves go and can players find them?** `user://` maps to `%APPDATA%\Godot\app_userdata\<project>` on Windows by default. Players can edit them, so never trust saved values for anything competitive ([[Save Systems and Settings Menus]]).

**Why does my character jitter on a 144 Hz monitor?** Physics ticks at 60 Hz. Turn on physics interpolation and move bodies only in `_physics_process` (section 12).

**Do I need Jolt for 2D?** No. Jolt is the 3D default for new projects since 4.6; 2D uses Godot's own 2D physics ([[Physics and Collision Basics]]).

**How do I stop an AI assistant writing Godot 3 code?** Tell it the exact version, paste the table from section 1, and ask it to avoid `KinematicBody`, `yield`, `export var` and string `connect`. A ready project brief is in [[Template - Godot 4 Project]].

**How do I do a loading screen in Godot 4?** `ResourceLoader.load_threaded_request(path)`, poll `load_threaded_get_status` each frame for progress, then `change_scene_to_packed(load_threaded_get(path))` behind a fade (section "Game-flow state machine").

**Is Godot good for non-game tools?** Yes: low-processor mode, native file dialogs, drag and drop and a capable UI system make it a reasonable choice for art and level tools (second worked example). For document-heavy business apps, a native or web stack is still easier.

**Should I try 4.8 beta?** On a copy of a project, to check your plugins; not for production until it's stable and has had a patch.

## Unverified / changes fast
- Exact 4.5 feature list and 4.7.x patch numbers; whether 4.8 has shipped by 2026-11.
- C# mobile still "experimental" and the .NET version floor may rise with each minor release.
- `barichello/godot-ci` image tags (community-maintained).

- 4.8 stable date (beta 4 seen on 2026-12-01).
- `instance uniform` support for `canvas_item` shaders on the Compatibility renderer; native file dialog feature flags per OS.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Godot demo projects, GDQuest Open RPG and the TPS demo show idiomatic node/scene structure at a larger scale.
- [[Template - Godot 4 Project]] — folder layout, `.gitignore`, CI and agent brief for a new Godot project.
- [[Architecture Case Studies - Games and Roblox]] — section 13, why Godot uses nodes and scenes over data-oriented servers.
- [[Official Documentation Directory]] — where the Godot docs and class reference live.
- Godot "Your first 2D game" tutorial — https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html
- Godot 4.7 release page (HDR output, AreaLight3D, GABE) — https://godotengine.org/releases/4.7/
- GDScript reference — https://docs.godotengine.org/en/stable/tutorials/scripting/gdscript/gdscript_basics.html

- Godot 4.7.2 maintenance release — https://godotengine.org/article/maintenance-release-godot-4-7-2/
- Godot 4.8 beta 4 — https://godotengine.org/article/dev-snapshot-godot-4-8-beta-4/

## Sources
- https://docs.godotengine.org/en/stable/getting_started/step_by_step/signals.html (signals)
- https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/c_sharp_basics.html (C# requirements, web limitation)
- https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/c_sharp_signals.html (C# signal delegates)
- https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html (export, CLI, credentials)
- https://docs.godotengine.org/en/stable/tutorials/physics/using_character_body_2d.html (CharacterBody2D)
- https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html (profiler is GDScript-only)
- https://godotengine.org/releases/4.6/ (4.6 features, checked 2026-11)
- https://godotengine.org/releases/4.7/ and https://www.gamingonlinux.com/2026/06/godot-engine-4-7-is-out-bringing-a-new-asset-store-hdr-support-steam-frame-support/ (4.7 features)
- https://docs.godotengine.org/en/stable/tutorials/physics/using_jolt_physics.html (Jolt default from 4.6)
- https://godotengine.org/license/

- https://godotengine.org/article/maintenance-release-godot-4-7-2/ (4.7.2, 57 fixes) and https://godotengine.org/article/dev-snapshot-godot-4-8-beta-4/ (4.8 beta 4); checked via search 2026-12-01; 4.7.2 as latest also confirmed by the coordinator on 2026-12-01.
- Godot docs, Background loading (`ResourceLoader.load_threaded_request`) — https://docs.godotengine.org/en/stable/tutorials/io/background_loading.html

## Related
- [[Game Engine Picker]] · [[Game Engines & Gamedev MOC]]
- [[Build a Small Game Start to Finish in Godot]]
- [[Game Programming Patterns]] · [[Physics and Collision Basics]] · [[Save Systems and Settings Menus]]
- [[Shaders and VFX Basics]] · [[Game UI Implementation in Engines]] · [[Multiplayer Netcode]]
- [[Animation in Engines]] (AnimationTree, root motion, 4.6 IK) · [[Tilemaps and Level Design Workflow]] (TileMapLayer)
- [[Luau Language Essentials]] (for comparing syntax)
