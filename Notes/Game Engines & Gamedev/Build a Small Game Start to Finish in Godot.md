---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, godot, walkthrough]
source: claude-chat
cssclasses: [sec-gamedev]
type: walkthrough
summary: "A complete small Godot 4.7 game from empty project to itch.io: a top-down arena game ('Orb Rush') with movement, enemies, pickups, score and high score, HUD, menus, pause, juice, audio, save, export and upload, with every script, a 7-day plan, a difficulty-curve design with numbers, a ship-quality checklist, a playtest round, a between-waves upgrade draft, a mobile touch-controls port and common AI mistakes."
use-when: ["building a first complete game in Godot", "needing a reference project structure for a small arcade game", "wanting working scripts for player, spawner, pickups, HUD and game flow", "practising the full pipeline before a game jam", "asking an AI assistant to scaffold a small Godot game"]
stack: [godot, gdscript, itch-io]
level: beginner
verified: 2026-11-28
---

# Build a Small Game Start to Finish in Godot

A concrete, finishable project that exercises the whole pipeline: **Orb Rush**, a top-down arena game. Move with WASD/stick, collect glowing orbs for points, avoid enemies that spawn faster over time, survive as long as possible, beat your high score. It is small enough for a weekend or a 7-day evening plan and covers input, physics, spawning, signals, UI, game states, juice, audio, saving and export. Engine basics: [[Godot 4 Crash Course]].

> [!summary] TL;DR
> - Target: **Godot 4.7 (4.7.2; 4.6 also works)**, typed GDScript, 2D, Compatibility or Forward+ renderer, web + Windows export.
> - Architecture: autoloads `Events` (signals), `Game` (state + score), `Saves` (high score in `ConfigFile`), `Audio`; scenes `Main`, `Player`, `Enemy`, `Orb`, `HUD`, `Menu`, `Pause`.
> - Order: **move → collect → die → restart → score/HUD → spawning curve → menus → juice → audio → save → export**. Playable loop by day 2.
> - Every script below is complete and small; copy, then change one thing at a time.
> - Ship to itch.io with a web build and a GIF; write a 5-line postmortem.

## Use this note when
- You want to finish something end to end before a jam or a commercial project.
- You need a template structure for a small arcade game.
- You are prompting an AI coding assistant: point it at this note for structure ([[Working with AI Coding Assistants]]).
- Read instead: [[Scope Control and Game Jams]] (jam plans), [[Game Engine Picker]] (if you're not sure about Godot).

## 1. The design on one page

| Item | Decision |
|---|---|
| Pitch | "A top-down arena game where you grab orbs to score while the arena fills with hunters." |
| Verb | Move (dash later as a stretch goal) |
| Win/lose | Lose on touch; score = orbs × combo; high score saved |
| Difficulty | Spawn interval shrinks from 2.0 s to 0.4 s over 90 s; enemy speed rises 10% every 20 s |
| Session | 1–3 minutes; instant restart with R or A button |
| Art | Shapes: circles and triangles with a palette of 4 colours (`#0F1021` background, `#F8F4E3` player, `#FF5A5F` enemies, `#48E5C2` orbs) |
| Audio | 5 SFX from jsfxr (pickup, combo, hit, spawn, click) + 1 music loop |
| Stretch | Dash with cooldown, 3 enemy types, online leaderboard (don't, for v1) |

## 2. Project setup

1. New project → **Renderer: Compatibility** (best for web) or Forward+ if desktop only.
2. Project Settings → Display → Window: viewport **1280×720**, Stretch Mode `canvas_items`, Aspect `expand`.
3. Project Settings → Physics → Common: enable **Physics Interpolation**.
4. Debug → GDScript: set *Untyped Declaration* to **Warn**.
5. Layer names (Physics 2D): 1 `World`, 2 `Player`, 3 `Enemy`, 4 `Pickup`.
6. Input Map: `move_left/right/up/down` (WASD + arrows + left stick), `restart` (R, Joy A), `pause` (Esc, Joy Start), `dash` (Space, Joy B; stretch).
7. Folders: `scenes/`, `scripts/autoload/`, `assets/audio/`, `assets/fonts/`.
8. `git init` with a Godot `.gitignore` (ignore `.godot/`) ([[Git and GitHub Workflow for a Solo Dev]]).

Not run — check before use (folder layout, not code).

```text
res://
  scenes/   main.tscn  player.tscn  enemy.tscn  orb.tscn  hud.tscn  menu.tscn  pause.tscn
  scripts/autoload/   events.gd  game.gd  saves.gd  audio.gd
  scripts/  player.gd  enemy.gd  orb.gd  spawner.gd  hud.gd  menu.gd  pause.gd  main.gd  shake_camera.gd
  assets/   audio/  fonts/
```

## 3. Autoloads

Register each in Project Settings → Globals → Autoload with the names shown.

Not run — check before use.

```gdscript
# scripts/autoload/events.gd   -> "Events"
extends Node
signal orb_collected(position: Vector2, points: int, combo: int)
signal player_died(position: Vector2)
signal score_changed(score: int)
signal combo_changed(combo: int)
signal state_changed(state: int)
```

Not run — check before use.

```gdscript
# scripts/autoload/game.gd   -> "Game"
extends Node
enum State { MENU, PLAYING, PAUSED, GAME_OVER }
var state: State = State.MENU
var score := 0
var combo := 0
var survived := 0.0
var _combo_timer := 0.0
const COMBO_WINDOW := 1.5

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	Events.orb_collected.connect(_on_orb)
	Events.player_died.connect(_on_died)

func start_run() -> void:
	score = 0; combo = 0; survived = 0.0; _combo_timer = 0.0
	Events.score_changed.emit(score)
	Events.combo_changed.emit(combo)
	_set_state(State.PLAYING)

func _process(delta: float) -> void:
	if state != State.PLAYING: return
	survived += delta
	if _combo_timer > 0.0:
		_combo_timer -= delta
		if _combo_timer <= 0.0 and combo > 0:
			combo = 0
			Events.combo_changed.emit(combo)

func _on_orb(_pos: Vector2, points: int, _c: int) -> void:
	combo += 1
	_combo_timer = COMBO_WINDOW
	score += points * combo
	Events.score_changed.emit(score)
	Events.combo_changed.emit(combo)

func _on_died(_pos: Vector2) -> void:
	Saves.submit_score(score)
	_set_state(State.GAME_OVER)

func toggle_pause() -> void:
	if state == State.PLAYING:
		get_tree().paused = true; _set_state(State.PAUSED)
	elif state == State.PAUSED:
		get_tree().paused = false; _set_state(State.PLAYING)

func _set_state(s: State) -> void:
	state = s
	Events.state_changed.emit(s)
```

Not run — check before use.

```gdscript
# scripts/autoload/saves.gd   -> "Saves"   (settings + high score; see Save Systems and Settings Menus)
extends Node
const PATH := "user://orb_rush.cfg"
var cfg := ConfigFile.new()
var high_score := 0

func _ready() -> void:
	cfg.load(PATH)
	high_score = int(cfg.get_value("scores", "high", 0))

func submit_score(s: int) -> bool:
	if s <= high_score: return false
	high_score = s
	cfg.set_value("scores", "high", s)
	cfg.save(PATH)
	return true

func get_setting(key: String, default_value):
	return cfg.get_value("settings", key, default_value)

func set_setting(key: String, value) -> void:
	cfg.set_value("settings", key, value)
	cfg.save(PATH)
```

Not run — check before use.

```gdscript
# scripts/autoload/audio.gd   -> "Audio"
extends Node
const SFX := {
	"pickup": preload("res://assets/audio/pickup.wav"),
	"hit": preload("res://assets/audio/hit.wav"),
	"spawn": preload("res://assets/audio/spawn.wav"),
	"click": preload("res://assets/audio/click.wav"),
}
const VOICES := 10
var _players: Array[AudioStreamPlayer] = []
var _next := 0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in VOICES:
		var p := AudioStreamPlayer.new()
		p.bus = "SFX"            # create Music and SFX buses in the Audio panel first
		add_child(p)
		_players.append(p)
	Events.orb_collected.connect(func(_p, _pts, c): play("pickup", minf(1.0 + c * 0.06, 2.0)))
	Events.player_died.connect(func(_p): play("hit", 0.8))

func play(id: String, pitch := 1.0, volume_db := 0.0) -> void:
	var p := _players[_next]
	_next = (_next + 1) % VOICES
	p.stream = SFX[id]
	p.pitch_scale = pitch * randf_range(0.96, 1.04)
	p.volume_db = volume_db
	p.play()
```

(Create the audio files with jsfxr first, or comment out `preload` lines until you have them; [[Audio in Games]].)

## 4. Player

Scene `player.tscn`: `CharacterBody2D` (layer 2, mask 1+3+4, add to group `player`) → `Polygon2D` or `Sprite2D`, `CollisionShape2D` (circle r=12), `Area2D` "Hurtbox" (layer none, mask 3) with its own `CollisionShape2D` (r=10), `GPUParticles2D` "Trail" (optional).

Not run — check before use.

```gdscript
# scripts/player.gd
extends CharacterBody2D
@export var max_speed := 320.0
@export var accel := 2600.0
@export var friction := 2200.0
@export var dash_speed := 750.0
@export var dash_time := 0.12
@export var dash_cooldown := 0.8
var _dash_left := 0.0
var _dash_cd := 0.0
var _alive := true

func _ready() -> void:
	$Hurtbox.body_entered.connect(_on_hurt)

func _physics_process(delta: float) -> void:
	if not _alive: return
	var input := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	_dash_cd = maxf(_dash_cd - delta, 0.0)
	if Input.is_action_just_pressed("dash") and _dash_cd == 0.0 and input != Vector2.ZERO:
		_dash_left = dash_time
		_dash_cd = dash_cooldown
		velocity = input.normalized() * dash_speed
	if _dash_left > 0.0:
		_dash_left -= delta
	elif input != Vector2.ZERO:
		velocity = velocity.move_toward(input * max_speed, accel * delta)
	else:
		velocity = velocity.move_toward(Vector2.ZERO, friction * delta)
	move_and_slide()
	# squash and stretch in the movement direction (juice)
	var stretch := clampf(velocity.length() / max_speed, 0.0, 1.0) * 0.15
	$Visual.scale = Vector2(1.0 + stretch, 1.0 - stretch)
	if velocity.length() > 10.0:
		$Visual.rotation = velocity.angle()

func _on_hurt(body: Node2D) -> void:
	if not _alive or not body.is_in_group("enemies"): return
	_alive = false
	Events.player_died.emit(global_position)
	var t := create_tween()
	t.tween_property(self, "scale", Vector2.ZERO, 0.25).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_IN)
```

(Name the visual child `Visual` so the squash affects only the art, not the collider.) Arena walls: four `StaticBody2D` rectangles on layer 1 around the 1280×720 play area.

## 5. Enemy

Scene `enemy.tscn`: `CharacterBody2D` (layer 3, mask 1, group `enemies`) → `Visual` (triangle `Polygon2D`), `CollisionShape2D` (r=11).

Not run — check before use.

```gdscript
# scripts/enemy.gd
extends CharacterBody2D
@export var speed := 140.0
@export var turn_rate := 3.0          # radians/s: lower = easier to dodge
var target: Node2D
var _dir := Vector2.RIGHT
var _spawn_grace := 0.6

func _ready() -> void:
	# spawn telegraph: grow in, harmless for a moment
	$CollisionShape2D.set_deferred("disabled", true)
	scale = Vector2.ZERO
	var t := create_tween()
	t.tween_property(self, "scale", Vector2.ONE, _spawn_grace).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	t.tween_callback(func(): $CollisionShape2D.disabled = false)
	target = get_tree().get_first_node_in_group("player")

func _physics_process(delta: float) -> void:
	if target == null or Game.state != Game.State.PLAYING: return
	var desired := (target.global_position - global_position).normalized()
	_dir = Vector2.from_angle(rotate_toward(_dir.angle(), desired.angle(), turn_rate * delta))
	velocity = _dir * speed
	move_and_slide()
	$Visual.rotation = _dir.angle()
```

Limited turn rate is what makes enemies dodgeable and the game fun; perfect homing feels unfair ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]).

## 6. Orb (pickup)

Scene `orb.tscn`: `Area2D` (layer 4, mask 2) → `Visual` (circle), `CollisionShape2D` (r=10), `GPUParticles2D` "Burst" (one_shot, explosiveness 1).

Not run — check before use.

```gdscript
# scripts/orb.gd
extends Area2D
@export var points := 10
var _t := randf() * TAU

func _ready() -> void:
	body_entered.connect(_on_body)

func _process(delta: float) -> void:
	_t += delta * 4.0
	$Visual.scale = Vector2.ONE * (1.0 + sin(_t) * 0.12)    # idle pulse

func _on_body(body: Node2D) -> void:
	if not body.is_in_group("player"): return
	set_deferred("monitoring", false)
	Events.orb_collected.emit(global_position, points, Game.combo + 1)
	$Visual.visible = false
	$Burst.restart()
	await get_tree().create_timer($Burst.lifetime).timeout
	queue_free()
```

## 7. Spawner and difficulty curve

Not run — check before use.

```gdscript
# scripts/spawner.gd   (Node2D child of Main)
extends Node2D
const ENEMY := preload("res://scenes/enemy.tscn")
const ORB := preload("res://scenes/orb.tscn")
@export var arena := Rect2(40, 40, 1200, 640)
@export var start_interval := 2.0
@export var min_interval := 0.4
@export var ramp_seconds := 90.0
@export var max_orbs := 3
var _enemy_timer := 1.0
var rng := RandomNumberGenerator.new()

func _ready() -> void:
	rng.randomize()

func _physics_process(delta: float) -> void:
	if Game.state != Game.State.PLAYING: return
	var k := clampf(Game.survived / ramp_seconds, 0.0, 1.0)
	_enemy_timer -= delta
	if _enemy_timer <= 0.0:
		_enemy_timer = lerpf(start_interval, min_interval, k * k)   # eases in: gentle start
		_spawn_enemy(1.0 + floorf(Game.survived / 20.0) * 0.1)
	if get_tree().get_nodes_in_group("orbs").size() < max_orbs:
		_spawn_orb()

func _random_point(min_dist_from_player: float) -> Vector2:
	var player := get_tree().get_first_node_in_group("player") as Node2D
	for i in 20:
		var p := Vector2(rng.randf_range(arena.position.x, arena.end.x), rng.randf_range(arena.position.y, arena.end.y))
		if player == null or p.distance_to(player.global_position) > min_dist_from_player:
			return p
	return arena.get_center()

func _spawn_enemy(speed_mult: float) -> void:
	var e := ENEMY.instantiate()
	e.global_position = _random_point(220.0)       # never spawn on top of the player
	e.speed *= speed_mult
	add_child(e)
	Audio.play("spawn", 1.0, -8.0)

func _spawn_orb() -> void:
	var o := ORB.instantiate()
	o.add_to_group("orbs")
	o.global_position = _random_point(120.0)
	add_child(o)

func clear() -> void:
	for c in get_children():
		c.queue_free()
```

## 8. Camera with shake

Not run — check before use.

```gdscript
# scripts/shake_camera.gd   (Camera2D at the arena centre, Enabled)
extends Camera2D
var trauma := 0.0
var _noise := FastNoiseLite.new()
var _t := 0.0

func _ready() -> void:
	Events.orb_collected.connect(func(_p, _pts, c): add_trauma(0.08 + minf(c, 10) * 0.01))
	Events.player_died.connect(func(_p): add_trauma(0.7))

func add_trauma(a: float) -> void:
	trauma = minf(trauma + a * float(Saves.get_setting("shake", 1.0)), 1.0)

func _process(delta: float) -> void:
	_t += delta * 80.0
	trauma = maxf(trauma - 1.6 * delta, 0.0)
	var s := trauma * trauma
	offset = Vector2(_noise.get_noise_2d(_t, 0), _noise.get_noise_2d(0, _t)) * 18.0 * s
```

The shake setting multiplier is the accessibility slider from the options screen ([[Game Maths Essentials]] explains trauma shake).

## 9. HUD, menu, pause, game over

`hud.tscn`: `CanvasLayer` → `MarginContainer` (full rect, 24 px) → `HBoxContainer` with `%Score` Label, spacer, `%Combo` Label, `%Best` Label; plus a centred `%GameOver` `VBoxContainer` (Label "Game over", `%Final` Label, `%Retry` Button, `%MenuBtn` Button), hidden by default. Use one `Theme` with a bold pixel or rounded font ([[Fonts & Typography]]).

Not run — check before use.

```gdscript
# scripts/hud.gd
extends CanvasLayer

func _ready() -> void:
	Events.score_changed.connect(_on_score)
	Events.combo_changed.connect(_on_combo)
	Events.state_changed.connect(_on_state)
	%Retry.pressed.connect(func(): get_tree().reload_current_scene())
	%MenuBtn.pressed.connect(func(): get_tree().change_scene_to_file("res://scenes/menu.tscn"))
	%Best.text = "Best %d" % Saves.high_score
	%GameOver.visible = false

func _on_score(s: int) -> void:
	%Score.text = str(s)
	_pop(%Score)

func _on_combo(c: int) -> void:
	%Combo.visible = c > 1
	%Combo.text = "x%d" % c
	if c > 1: _pop(%Combo)

func _on_state(s: int) -> void:
	if s == Game.State.GAME_OVER:
		var best := Game.score >= Saves.high_score and Game.score > 0
		%Final.text = ("NEW BEST! " if best else "") + "Score %d   Time %.1fs" % [Game.score, Game.survived]
		%Best.text = "Best %d" % Saves.high_score
		%GameOver.visible = true
		%Retry.grab_focus()                       # controller lands on Retry

func _pop(c: Control) -> void:
	c.pivot_offset = c.size / 2
	c.scale = Vector2.ONE * 1.35
	c.create_tween().tween_property(c, "scale", Vector2.ONE, 0.15).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
```

Not run — check before use.

```gdscript
# scripts/main.gd   (root of main.tscn: Node2D with Arena walls, Player, Spawner, ShakeCamera, HUD, Pause)
extends Node2D

func _ready() -> void:
	Game.start_run()

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause") and Game.state in [Game.State.PLAYING, Game.State.PAUSED]:
		Game.toggle_pause()
		$Pause.visible = Game.state == Game.State.PAUSED
		if $Pause.visible: $Pause/%Resume.grab_focus()
	elif event.is_action_pressed("restart") and Game.state == Game.State.GAME_OVER:
		get_tree().reload_current_scene()
```

Not run — check before use.

```gdscript
# scripts/menu.gd   (menu.tscn: Control with Title, %Play, %Options (shake slider + volume sliders), %Quit)
extends Control

func _ready() -> void:
	%Play.pressed.connect(func(): Audio.play("click"); get_tree().change_scene_to_file("res://scenes/main.tscn"))
	%Quit.pressed.connect(func(): get_tree().quit())
	%Quit.visible = OS.get_name() != "Web"         # no quit button in browsers
	%Shake.value = float(Saves.get_setting("shake", 1.0))
	%Shake.value_changed.connect(func(v): Saves.set_setting("shake", v))
	%Music.value = float(Saves.get_setting("music", 0.7))
	%Music.value_changed.connect(_set_bus.bind("Music"))
	%SFX.value = float(Saves.get_setting("sfx", 0.8))
	%SFX.value_changed.connect(_set_bus.bind("SFX"))
	_set_bus(%Music.value, "Music")
	_set_bus(%SFX.value, "SFX")
	%Play.grab_focus()

func _set_bus(v: float, bus: String) -> void:
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index(bus), linear_to_db(maxf(v, 0.0001)))
	Saves.set_setting(bus.to_lower(), v)
```

Pause scene: `CanvasLayer` with *Process Mode = Always*, a dimming `ColorRect` and a `%Resume` button that calls `Game.toggle_pause()` and hides itself. Set the project's main scene to `menu.tscn`.

(Two-statement lambdas like `func(): Audio.play("click"); get_tree()...` rely on GDScript's `;` separator; if your version rejects it, move the body into a named function.)

## 10. Juice pass (day 5)

Work through this list; each item is 5–30 minutes ([[Game Feel and Juice]], [[Shaders and VFX Basics]]):
- [ ] Orb burst particles + rising pitch combo sound (done above).
- [ ] Screen shake on pickup (small) and death (big).
- [ ] Hit-stop 80 ms on death (`Engine.time_scale = 0.05` then restore with a timer that ignores time scale).
- [ ] Enemy spawn telegraph (grow-in + harmless grace period, done above).
- [ ] Player squash/stretch and rotation toward movement (done above).
- [ ] Score label pop and "NEW BEST!" text.
- [ ] Background: slow scrolling grid shader or subtle vignette.
- [ ] Bloom: `WorldEnvironment` glow with orb colour above 1.0 (Forward+/Mobile; Compatibility supports glow in recent 4.x versions, **unverified** for web).
- [ ] Music loop on the Music bus, lowered while paused.

## 11. Export and upload (day 6–7)

1. Editor → Manage Export Templates → download for your exact version.
2. Project → Export → add **Web** and **Windows Desktop** presets. Web: leave *Thread Support* off for the simplest hosting.
3. Export Web to `build/web/index.html` and test locally with Godot's *Run in Browser* button (the remote debug icon) or any local static server.
4. itch.io → Create new project → Kind: HTML → upload a zip of `build/web` (or use butler, [[Publishing Indie Games]]) → "This file will be played in the browser" → viewport 1280×720 → enable fullscreen button.
5. Add a cover image (630×500), 3 screenshots, a GIF, controls text, and credits (jsfxr sounds are yours; font licence; Godot MIT notice in credits).
6. Windows build as a downloadable extra; mention SmartScreen for unsigned exes ([[Code Signing and SmartScreen]]).

Not run — check before use.

```bash
godot --headless --path . --export-release "Web" build/web/index.html
godot --headless --path . --export-release "Windows Desktop" build/win/OrbRush.exe
butler push build/web yourname/orb-rush:html5
butler push build/win yourname/orb-rush:windows
```

## 12. Seven-evening plan

| Day | Goal | Done when |
|---|---|---|
| 1 | Setup + player movement + arena walls | Moving feels good with keyboard and pad |
| 2 | Orbs, enemies, death, restart | Full loop playable in grey shapes |
| 3 | Score, combo, HUD, game over | A friend understands it without explanation |
| 4 | Spawner curve, menus, pause | 3 friends play 5 runs each; tune the curve |
| 5 | Juice + audio | It feels noticeably better on video |
| 6 | Save high score, options, web export | Plays in the browser at 60 FPS |
| 7 | itch page, GIF, upload, postmortem | Link shared |

## 13. Where to take it next
- Add 2–3 enemy types (dasher with a telegraphed charge, splitter, orbiting shooter) using a state machine.
- Daily seed mode ([[Procedural Generation Recipes]]).
- Upgrades between waves (Vampire Survivors-style cards): a real roguelite loop ([[Core Loops, Progression and Rewards]]).
- Steam Achievements and leaderboards once on Steam ([[Publishing Indie Games]]).
- Port the same design to Unity or Unreal to compare engines: [[Orb Rush in Unity 6 and Unreal 5]] has every script.

## 14. Tuning table (suggested starting values)

Treat these as starting points to change one at a time; the reasons matter more than the values.

| Knob | Start | Range to try | Why |
|---|---|---|---|
| Player `max_speed` | 320 px/s | 280–380 | Must beat the fastest chaser by at least 40% or dodging feels hopeless |
| `accel` / `friction` | 2600 / 2200 | 1800–4000 | Above ~3000 feels "snappy arcade"; below ~1800 feels icy |
| Chaser `speed` | 140 px/s | 110–170 | With +10% every 20 s it reaches ~250 px/s at 2 minutes |
| Chaser `turn_rate` | 3.0 rad/s | 2.0–4.5 | The real difficulty knob: at 3.0 a 90° turn takes ~0.5 s, enough to sidestep |
| Spawn interval | 2.0 → 0.4 s over 90 s | end 0.3–0.6 | `k * k` easing keeps the first 30 s calm for new players |
| Spawn distance from player | 220 px | 180–300 | Below ~150 px spawns feel like cheap deaths even with the telegraph |
| Combo window | 1.5 s | 1.0–2.5 | Should be slightly longer than the average time between orbs at `max_orbs = 3` |
| Death hit-stop | 80 ms | 50–120 ms | Long enough to read, short enough not to feel like a freeze |

Physics note: at 60 ticks/s a 750 px/s dash moves 12.5 px per tick; with a 12 px player radius and 11 px enemy radius, tunnelling through an enemy is unlikely but possible at higher dash speeds. Keep `dash_speed / 60` below the sum of the two radii (23 px), or enable continuous collision checks ([[Physics and Collision Basics]]).

## Worked example

**Goal:** add a **Daily Run** mode to the finished game: everyone who plays on the same UTC date gets the same orb and enemy positions, and the game keeps the best score per day locally. This exercises seeded randomness, a second save section and a menu button, without touching the core loop. Background on seeds: [[Procedural Generation Recipes]].

Step 1 — a seed from the date. Hash the date string so 2026-11-28 and 2026-11-29 give unrelated sequences. `Time.get_date_string_from_system(true)` returns the UTC date as `YYYY-MM-DD`.

Not run — check before use.

```gdscript
# additions to scripts/autoload/game.gd
var daily := false
var run_seed := 0

func start_daily() -> void:
	daily = true
	var date := Time.get_date_string_from_system(true)   # UTC, so every timezone agrees
	run_seed = hash("orb_rush_daily_" + date)
	start_run()

func start_normal() -> void:
	daily = false
	run_seed = randi()
	start_run()
```

Step 2 — the spawner uses its own `RandomNumberGenerator` seeded from `Game.run_seed`. Everything that affects gameplay must draw from **this** generator, in the same order every run; cosmetic randomness (particle jitter, pitch variation) keeps using global `randf()` so it does not shift the sequence.

Not run — check before use.

```gdscript
# changes to scripts/spawner.gd
func _ready() -> void:
	rng.seed = Game.run_seed       # replaces rng.randomize(); setting seed also resets the internal state
```

Do not also set `rng.state = 0`: that overwrites the state derived from the seed and makes every seed produce the same sequence.

Important edge case: the original `_random_point()` rejects points near the player and retries, so the number of RNG draws depends on where the player is standing. Two players in the same daily run would then diverge after the first rejection. Fix it by drawing a fixed number of candidates every time:

Not run — check before use.

```gdscript
func _random_point(min_dist_from_player: float) -> Vector2:
	var player := get_tree().get_first_node_in_group("player") as Node2D
	var best := arena.get_center()
	var best_d := -1.0
	for i in 8:                                   # always exactly 8 candidates (16 draws)
		var p := Vector2(rng.randf_range(arena.position.x, arena.end.x), rng.randf_range(arena.position.y, arena.end.y))
		var d := INF if player == null else p.distance_to(player.global_position)
		if best_d < min_dist_from_player and d > best_d:
			best = p; best_d = d
	return best
```

This still adapts to the player's position (it picks the first far-enough candidate), but the RNG sequence is identical for everyone. Spawn timing is driven by `Game.survived`, which is deterministic per tick because the spawner runs in `_physics_process`.

Step 3 — per-day best score in the existing `ConfigFile`.

Not run — check before use.

```gdscript
# additions to scripts/autoload/saves.gd
func submit_daily(date: String, s: int) -> bool:
	var best := int(cfg.get_value("daily", date, 0))
	if s <= best: return false
	cfg.set_value("daily", date, s)
	_trim_daily(14)        # keep two weeks so the file does not grow forever
	cfg.save(PATH)
	return true

func _trim_daily(keep: int) -> void:
	if not cfg.has_section("daily"): return
	var keys := cfg.get_section_keys("daily")
	keys.sort()                                   # YYYY-MM-DD sorts by date
	while keys.size() > keep:
		cfg.erase_section_key("daily", keys.pop_front())
```

In `Game._on_died`, call `Saves.submit_daily(Time.get_date_string_from_system(true), score)` when `daily` is true, otherwise `Saves.submit_score(score)`.

Step 4 — menu button. Add `%Daily` next to `%Play`:

Not run — check before use.

```gdscript
# in menu.gd _ready()
%Daily.pressed.connect(_start.bind(true))
# and change the existing %Play line to: %Play.pressed.connect(_start.bind(false))

func _start(is_daily: bool) -> void:
	Audio.play("click")
	Game.daily_next = is_daily          # declare `var daily_next := false` in game.gd
	get_tree().change_scene_to_file("res://scenes/main.tscn")
```

Not run — check before use.

```gdscript
# main.gd _ready() replaces Game.start_run()
func _ready() -> void:
	if Game.daily_next:
		Game.start_daily()
	else:
		Game.start_normal()
```

Retry (`reload_current_scene`) keeps `daily_next` as it was, so a daily player retries the same daily layout. Show "Daily 2026-11-28" in the HUD when `Game.daily` is true so screenshots prove which run it was.

**Check it works:** play two daily runs standing still in different corners for the first 10 s; the first five orbs should appear in the same places both times. Play a normal run; positions should differ. Change the PC clock to tomorrow (UTC) and the layout should change.

**Next step:** an online daily leaderboard needs a server to reject impossible scores; until then keep it local, as the stretch list in section 1 says.


## What great looks like (Orb Rush ship checklist)

Use this as the definition of done before uploading. Every line is testable.

- [ ] **First 10 seconds**: title → Play in one press; the player moves within 1 s of pressing Play; controls shown on screen (WASD/stick icon) until the player first moves.
- [ ] **First death after 30–90 s** for a new player (difficulty table below), and restart within 1 press and under 1 s.
- [ ] **Readable at a glance**: player, orbs and enemies distinguishable by shape *and* colour (test with a greyscale filter); enemies telegraph spawns for ≥ 0.6 s.
- [ ] **Juice on every event**: orb pickup (sound pitch ladder, pop, +score popup), enemy spawn (ring telegraph), death (hit-stop, shake, burst, sound, slow fade), new high score (fanfare).
- [ ] **Menus**: pause with Esc/Start, resume, restart, settings (volume buses, fullscreen, screen shake slider), quit (desktop only); all work with keyboard, mouse and gamepad.
- [ ] **Save**: high score and settings survive a restart; deleting the save file doesn't crash.
- [ ] **Web build**: starts audio after first input, fits the itch.io embed at 1280×720, has a fullscreen button, loads in under ~10 s on broadband.
- [ ] **Performance**: 60 fps with 200 enemies on a mid laptop browser ([[Performance and Profiling in Engines]] worked example).
- [ ] **Store page**: GIF of the first 10 seconds, 3 screenshots, one-line pitch, controls, credits for every asset.

## Difficulty curve design with numbers

Arcade survival games feel fair when difficulty rises smoothly with short "breathers". Use three knobs and check them against target times.

| Phase | Time | Spawn interval | Chaser speed | Target feeling |
|---|---|---|---|---|
| Warm-up | 0–20 s | 2.0 → 1.6 s | 140 px/s | Learn to move and collect; deaths here are rare (< 10% of runs) |
| Build | 20–60 s | 1.6 → 0.9 s | 140 → 180 | Dodging matters; first deaths for new players |
| Pressure | 60–120 s | 0.9 → 0.5 s | 180 → 250 | Skilled players' combos peak here |
| Breather | every 45 s, 5 s long | spawns paused, orbs ×2 | unchanged | Relief and reward; makes the next wave feel bigger |
| Overtime | 120 s+ | 0.5 → 0.3 s floor | +5% per 20 s, cap 320 | Runs end; cap keeps it beatable by experts |

Targets to verify with telemetry or a stopwatch during playtests ([[Game Testing and QA]]):

| Player group | Median run length target | If shorter | If longer |
|---|---|---|---|
| First-time players (first 3 runs) | 40–70 s | Slow the warm-up, increase spawn distance | Fine; they'll learn |
| After 10 runs | 90–150 s | Pressure ramps too fast | Add the overtime ramp sooner |
| Experts | 3–5 min | — | Raise the speed cap or add a new enemy type at 3 min |

A sawtooth curve (ramp → breather → higher ramp) beats a straight line: the breather lets players notice they're improving. Add the breather to the spawner from section 7:

Not run — check before use.

```gdscript
# spawner.gd (excerpt) - breather every 45 s
const BREATHER_EVERY := 45.0
const BREATHER_LENGTH := 5.0

func _is_breather(elapsed: float) -> bool:
	return elapsed > BREATHER_EVERY and fmod(elapsed, BREATHER_EVERY) < BREATHER_LENGTH

func _on_spawn_timer_timeout() -> void:
	var t := Game.elapsed
	if _is_breather(t):
		Events.breather.emit()          # HUD can flash "BREATHE"; orb spawner doubles orbs
		return
	_spawn_enemy()
	$SpawnTimer.wait_time = _interval_for(t)
```

Further theory (flow channel, dynamic difficulty, fairness rules): [[Tilemaps and Level Design Workflow]] difficulty section, [[Core Loops, Progression and Rewards]] and [[Player Motivation Models]].

## Playtest round 1 (day 6, 30 minutes)

1. Recruit 3–5 people who haven't seen the game; at least one who rarely plays action games.
2. Give no instructions. Record the screen (OBS) and their face/voice if they agree.
3. Watch for: time to first movement, time to first orb, time to first death, whether they find pause, whether they press Play again without being asked.
4. Ask only three questions afterwards: *What was the goal? What was annoying? Would you play again — why/why not?*
5. Change at most three things before the next round; re-test.

Template sheets and telemetry: [[Game Testing and QA]] section 7.

## Next step: a "pick 1 of 3" upgrade between waves

The most common way to turn an arcade loop into a roguelite (section 13). A compact data model and picker:

Not run — check before use.

```gdscript
# upgrade.gd
class_name Upgrade
extends Resource

@export var id: StringName
@export var title: String
@export_multiline var description: String
@export var icon: Texture2D
@export var max_stacks := 3
@export var weight := 10                     # rarity: lower is rarer
@export var stat: StringName                 # &"max_speed", &"magnet_radius", &"combo_window"
@export var amount := 0.1                    # +10% per stack
```

```gdscript
# upgrade_picker.gd - autoload or child of Game
extends Node

@export var pool: Array[Upgrade] = []
var stacks: Dictionary = {}                  # id -> count
var rng := RandomNumberGenerator.new()

func offer(count: int = 3) -> Array[Upgrade]:
	var available: Array[Upgrade] = []
	# filter() returns an untyped Array; assign() converts it into the typed array
	available.assign(pool.filter(func(u: Upgrade) -> bool: return stacks.get(u.id, 0) < u.max_stacks))
	var picked: Array[Upgrade] = []
	while picked.size() < count and not available.is_empty():
		var total := 0
		for u in available: total += u.weight
		var roll := rng.randi_range(1, total)
		for u in available:
			roll -= u.weight
			if roll <= 0:
				picked.append(u)
				available.erase(u)           # no duplicates in one offer
				break
	return picked

func take(u: Upgrade) -> void:
	stacks[u.id] = stacks.get(u.id, 0) + 1
	Game.apply_stat_bonus(u.stat, u.amount)  # your Game autoload multiplies the base stat
```

Show the three cards with the screen from [[Sleek Game and Roblox UI References]] (its worked example is a "pick 1 of 3" screen), pause the tree while choosing, and make the cards focusable for controllers. Seed `rng` from the daily seed in Daily Run mode so everyone sees the same offers.

## Second worked example: porting Orb Rush to phones (touch controls)

**Goal:** the same game as an Android/iOS app (or a mobile-friendly web build) with a floating virtual joystick, safe-area-aware HUD and pause on interruptions. Mobile store steps: [[Shipping to the App Stores]]; mobile UI references: [[Mobile Game UI References]].

Not run — check before use.

```gdscript
# virtual_joystick.gd - full-screen Control on a CanvasLayer above the game; left half of the screen only
extends Control

@export var radius := 90.0                   # px at 1080p reference; scale with your UI scale
@export var dead_zone := 0.15
var _touch_id := -1
var _origin := Vector2.ZERO
var _vector := Vector2.ZERO

@onready var _base: Control = %Base          # circle image, hidden until touch
@onready var _knob: Control = %Knob

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE   # we read touches in _input, not via GUI hit tests
	_base.visible = false

func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if event.pressed and _touch_id == -1 and event.position.x < get_viewport_rect().size.x * 0.5:
			_touch_id = event.index
			_origin = event.position
			_base.global_position = _origin - _base.size / 2.0
			_base.visible = true
		elif not event.pressed and event.index == _touch_id:
			_release()
	elif event is InputEventScreenDrag and event.index == _touch_id:
		var offset: Vector2 = event.position - _origin
		if offset.length() > radius:
			_origin += offset - offset.limit_length(radius)       # floating: base follows the thumb
			_base.global_position = _origin - _base.size / 2.0
			offset = offset.limit_length(radius)
		_knob.global_position = _origin + offset - _knob.size / 2.0
		_vector = offset / radius
		if _vector.length() < dead_zone:
			_vector = Vector2.ZERO
		_feed_actions()

func _release() -> void:
	_touch_id = -1
	_vector = Vector2.ZERO
	_base.visible = false
	_feed_actions()

func _feed_actions() -> void:
	# Drive the same input actions the keyboard uses, so player.gd needs no changes.
	Input.action_press(&"move_right", maxf(_vector.x, 0.0))
	Input.action_press(&"move_left", maxf(-_vector.x, 0.0))
	Input.action_press(&"move_down", maxf(_vector.y, 0.0))
	Input.action_press(&"move_up", maxf(-_vector.y, 0.0))
	for a in [&"move_right", &"move_left", &"move_down", &"move_up"]:
		if Input.get_action_strength(a) == 0.0:
			Input.action_release(a)
```

**Other mobile changes:** *Display → Window → Handheld → Orientation* landscape; *Stretch → Aspect* `expand` and keep HUD inside `DisplayServer.get_display_safe_area()`; the dash button on the right half at ≥ 64 dp; `Input.vibrate_handheld(20)` on orb pickup with a setting; pause on `NOTIFICATION_APPLICATION_PAUSED` (the `GameFlow` autoload in [[Godot 4 Crash Course]] does this); target 60 fps but offer 30 fps battery saver; use the Compatibility or Mobile renderer.

**Edge cases:** a second finger on the left half must not steal the joystick (the `_touch_id` check); releasing outside the screen still sends a release event on most devices, but also reset on `NOTIFICATION_APPLICATION_FOCUS_OUT`; `Input.action_press` with strength needs the actions' dead zones set low (0.1) in the Input Map. **Check it works:** on a phone, thumb-drag in a circle moves the player smoothly in all directions; a tap on the right half dashes without moving the joystick; lock and unlock the phone and the game is paused.

## Common AI mistakes when building a small Godot game

| Mistake | Fix |
|---|---|
| Builds menus, saves and options before the loop is fun | Order in the TL;DR: move → collect → die → restart first |
| Spawns enemies on top of the player | Minimum spawn distance + telegraph (tuning table) |
| Difficulty as a straight line that never relents | Sawtooth with breathers; cap speeds |
| Uses `_process` for movement and gets jitter on 144 Hz | `_physics_process` + physics interpolation |
| `get_tree().get_nodes_in_group("enemies")` every frame for each enemy | One manager owns the list ([[Performance and Profiling in Engines]] worked example) |
| Score label updated every frame | Update on `score_changed` signal |
| Forgets the web audio rule | Start music on the first input |
| Exports without testing the exported build | Test the itch.io upload in a private page before publishing |
| No controller support "because it's a jam game" | Godot's default `ui_*` actions plus stick bindings take 10 minutes |

## Pitfalls
- Building menus before the loop is fun.
- Enemies spawning on the player (always enforce a minimum distance).
- Perfect homing enemies (cap turn rate).
- Forgetting `process_mode = ALWAYS` on autoloads and pause UI, so the game can't unpause.
- Testing only in the editor; web builds behave differently (audio needs a click first, no `quit()`).
- Polishing for weeks: ship on day 7, then iterate based on comments.

## FAQ

**How long should this take?** Seven evenings of 2–3 hours for someone who has done the official 2D tutorial; a weekend jam pace is possible if you skip the options menu and audio buses.

**Compatibility or Forward+ renderer?** Compatibility if you want a web build (it uses WebGL 2); Forward+ if you only ship on desktop and want better glow and effects. You can switch later in Project Settings, but check shaders after switching.

**Why autoloads instead of one big main script?** `Events`, `Game`, `Saves` and `Audio` survive scene reloads and let any scene talk to them without node paths. Keep them small; logic that belongs to one scene stays in that scene ([[Game Programming Patterns]]).

**Can I use C# for Orb Rush?** Yes for the Windows build, but you lose the web export, which is the main way people will play a small itch.io game. The same game in other engines: [[Orb Rush in Unity 6 and Unreal 5]].

**Why is the web build silent until I click?** Browsers block audio until a user gesture. The menu's Play button is that gesture; do not start music before it.

**How do I add a dash cooldown indicator?** Draw a `TextureProgressBar` (radial fill) under the player or in the HUD and set `value = 1.0 - _dash_cd / dash_cooldown` each frame; hide it when full.

**Should I add an online leaderboard?** Not for v1. It needs a backend, anti-cheat on submitted scores and privacy text; Steam leaderboards are easier later ([[Publishing Indie Games]]).

**What is the minimum to call it "finished"?** Loop, restart, score, high score, pause, one options slider, web build on itch.io with a GIF. Everything else is a stretch goal ([[Scope Control and Game Jams]]).

**How long should the first run last for a new player?** About 40–70 seconds: long enough to learn, short enough that dying invites "one more go". Tune the warm-up and spawn distance until most first runs land there.

**When should I add upgrades between waves?** After the base loop passes the playtest (people restart voluntarily). Upgrades multiply balance work; add 6–10 simple stat upgrades first, then 2–3 that change behaviour.

**Can the same project ship to web, desktop and mobile?** Yes: keep input as actions, add the touch joystick only on mobile (`OS.has_feature("mobile")` or `DisplayServer.is_touchscreen_available()`), and use the Compatibility renderer for web and low-end phones.

## Unverified / changes fast
- Glow/bloom support in the Compatibility renderer on web for Godot 4.6/4.7.
- Single-line multi-statement lambdas in GDScript (works in 4.x as far as known; refactor if not).
- itch.io page settings names.

- Run-length targets are design rules of thumb for arcade survival games, not measured benchmarks.
- `Input.action_press` strength behaviour with analogue dead zones in 4.7 (test on device).

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Godot "first game" demos and the survivors-style genre kits (SurvivorsStarterKit, miniSurvivor) are close relatives of Orb Rush.
- [[Template - Godot 4 Project]] — project scaffold to start Orb Rush from.
- [[Algorithms for Games - Movement, Space and AI]] — fixed timestep, steering and seeded random numbers used here.
- [[Talks, Courses and Channels Worth Your Time]] — game feel talks ("juice") that motivate section 10.
- Godot first 2D game tutorial (Dodge the Creeps, the closest official relative) — https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html
- `RandomNumberGenerator` class reference (seed and state) — https://docs.godotengine.org/en/stable/classes/class_randomnumbergenerator.html
- itch.io butler docs — https://itch.io/docs/butler/

- [[Sleek Game and Roblox UI References]] — the "pick 1 of 3" upgrade screen used as the visual target for upgrades.

## Sources
- https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html (official first 2D game tutorial, the model for this structure; from docs structure, **unverified** page text as of 2026-11)
- https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html (export and CLI)
- https://godotengine.org/releases/4.6/ and https://godotengine.org/releases/4.7/ (versions)

- Godot docs, InputEventScreenTouch / InputEventScreenDrag — https://docs.godotengine.org/en/stable/classes/class_inputeventscreentouch.html (not re-fetched 2026-12-01)

## Related
- [[Godot 4 Crash Course]] · [[Scope Control and Game Jams]] · [[Game Feel and Juice]]
- [[Physics and Collision Basics]] · [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]
- [[Save Systems and Settings Menus]] · [[Audio in Games]] · [[Game UI Implementation in Engines]]
- [[Publishing Indie Games]] · [[Game Engines & Gamedev MOC]]
