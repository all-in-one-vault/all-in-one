---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, turn-based, tactics, grid, pathfinding, line-of-sight, ai, godot, unity, walkthrough]
source: claude-chat
cssclasses: [sec-gamedev]
type: walkthrough
summary: "Build a grid-based turn-based tactics combat system (XCOM / Fire Emblem / Into the Breach style) in Godot 4.7 and Unity 6: a pure battle model separate from the view, action points and turn order options, Dijkstra movement ranges and A* paths, grid line of sight and cover, hit chance with clear odds, actions as validated commands with an event log the view animates, overwatch reactions, utility-scoring enemy AI, seeded RNG for replays and saves, previews and UI rules, and a Node server that validates async multiplayer moves with the same model."
use-when: ["building a turn-based tactics or grid strategy game", "writing movement range, pathfinding and line of sight on a square grid", "designing hit chance, cover and enemy AI for turn-based combat", "separating game logic from animation so turns can be saved, replayed or validated on a server", "adding async multiplayer to a turn-based game"]
stack: [godot, unity, gdscript, csharp, typescript]
level: intermediate
verified: 2026-12-01
---

# Turn-Based Tactics Combat Walkthrough in Godot and Unity

> [!summary] TL;DR
> - **Model first, view second.** The battle is a pure data model (grid, units, turn state, seeded RNG) with no nodes or GameObjects. Actions are validated **commands** that change the model instantly and append **events** (`moved`, `attacked`, `died`); the view plays the events as animations. This gives you saves, undo, replays, AI look-ahead, tests and server validation for free.
> - Pick a **turn structure**: *phase-based* (all player units, then all enemies — XCOM, Fire Emblem, Into the Breach) or *initiative-based* (each unit acts in speed order — Final Fantasy Tactics, Divinity). Phase-based is simpler to build and read.
> - Movement range = **Dijkstra** flood fill from the unit with tile costs, stopping at the unit's move points; the path to a chosen tile = follow the stored `came_from` (no separate A* needed for range). Use **A*** only for AI paths to far targets.
> - **Line of sight** on a grid: supercover line (every tile the line touches) blocked by walls; **cover** from the adjacent wall/half-wall on the side facing the attacker. Show the **hit chance** before confirming; consider **telegraphed, deterministic** enemy intents (Into the Breach) if randomness frustrates your audience.
> - Enemy AI: generate candidate actions (move tile × target) and **score** them (damage, kill bonus, cover at destination, danger at destination, distance to objective). Pick the best with a little noise per difficulty.
> - Use a **seeded RNG stored in the battle state**, so loading a save or replaying gives the same rolls (no save-scumming re-rolls unless you want them).

## Use this note when
- You're building a tactics game, a grid RPG battle system, a roguelike with turn-based combat, or a board-game-like strategy game.
- You need movement range highlighting, paths, line of sight, cover, hit chance and enemy AI.
- Your turn code is tangled with animations and can't be saved mid-battle or tested.
- Read instead: [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] for stats, status effects and abilities (this note uses a tiny subset); [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] for AI theory and A*; [[Tilemaps and Level Design Workflow]] for building maps; [[Game Programming Patterns]] for the Command pattern and state machines.

## Design decisions up front

| Decision | Options | Starting choice |
|---|---|---|
| Grid | Square (4 or 8 neighbours), hex | Square, 4-neighbour movement, 8-neighbour for LOS |
| Turn structure | Phase-based / initiative / simultaneous (Frozen Synapse) | Phase-based |
| Action economy | 2 action points (move + act, or move twice) / move + action / AP pool (e.g. 10 AP) | 2 AP: move costs 1, attacking ends the turn |
| Randomness | Hit % / damage ranges / fully deterministic with telegraphed intents | Hit % with visible odds; deterministic damage |
| Height | None / levels affecting LOS and hit chance | None for v1 |
| Fog of war | None / per-team vision | None for v1 |
| Map size | 8×8 (puzzle) to 30×30 (XCOM-like) | 12×12 |
| Units per side | 3–6 | 4 vs 4–6 |

Readability rules ([[Game Input and Readability]]): every number that decides an outcome is visible before confirming (path, AP left, hit %, damage, cover icons, enemy intent if telegraphed). Players hate hidden maths in tactics games.

## Architecture

```text
BattleState (pure data)            Commands (validate + apply)         View (nodes/GameObjects)
  grid: tiles, walls, cover   ◄──  MoveCommand, AttackCommand,   ──►  reads events, animates
  units: hp, ap, pos, team         OverwatchCommand, EndTurn           highlights, previews
  turn: team, round                     │                              input → builds commands
  rng: seed + counter                   ▼
                                   events: [moved, shot, missed,
                                            died, turn_started]
AI: reads BattleState (clones it to simulate), outputs commands
Save: serialise BattleState + event log (optional for replays)
```

Rules:
- Commands are **pure functions of state** (+ RNG). No `await`, no animation inside.
- The view **never** changes the state; it only builds commands from input and plays events.
- The view can be skipped (AI vs AI simulation, server validation, tests).

## Godot 4.7 implementation

### Battle model

Not run — check before use.

```gdscript
# res://tactics/model/battle_state.gd
class_name BattleState
extends RefCounted

enum Team { PLAYER, ENEMY }
enum Cover { NONE = 0, HALF = 1, FULL = 2 }

class Unit:
	var id: int
	var team: int
	var pos: Vector2i
	var hp: int
	var max_hp: int
	var ap: int = 2
	var move: int = 5            # tiles per move action
	var aim: int = 70            # base hit %
	var damage: int = 4
	var range: int = 8
	var overwatch := false
	func alive() -> bool: return hp > 0

var width: int
var height: int
var blocked: Dictionary = {}       # Vector2i -> true (walls, impassable)
var tile_cost: Dictionary = {}     # Vector2i -> int (default 1; mud = 2)
var cover: Dictionary = {}         # Vector2i -> Cover (objects that give cover to adjacent tiles)
var units: Array[Unit] = []
var team_turn: int = Team.PLAYER
var round := 1
var rng_seed := 0
var rng_counter := 0
var events: Array[Dictionary] = []

func in_bounds(p: Vector2i) -> bool:
	return p.x >= 0 and p.y >= 0 and p.x < width and p.y < height

func unit_at(p: Vector2i) -> Unit:
	for u in units:
		if u.alive() and u.pos == p:
			return u
	return null

func unit_by_id(id: int) -> Unit:
	for u in units:
		if u.id == id:
			return u
	return null

func passable(p: Vector2i) -> bool:
	return in_bounds(p) and not blocked.has(p) and not cover.has(p)

# Deterministic RNG: same seed + same sequence of rolls = same results after load/replay.
func roll_percent() -> int:
	var r := RandomNumberGenerator.new()
	r.seed = hash([rng_seed, rng_counter])
	rng_counter += 1
	return r.randi_range(1, 100)

func emit(e: Dictionary) -> void:
	events.append(e)

func clone() -> BattleState:
	var c := BattleState.new()
	c.width = width; c.height = height
	c.blocked = blocked; c.tile_cost = tile_cost; c.cover = cover   # static map data shared read-only
	c.team_turn = team_turn; c.round = round
	c.rng_seed = rng_seed; c.rng_counter = rng_counter
	for u in units:
		var n := Unit.new()
		n.id = u.id; n.team = u.team; n.pos = u.pos; n.hp = u.hp; n.max_hp = u.max_hp
		n.ap = u.ap; n.move = u.move; n.aim = u.aim; n.damage = u.damage; n.range = u.range; n.overwatch = u.overwatch
		c.units.append(n)
	return c
```

### Movement range (Dijkstra) and paths

Not run — check before use.

```gdscript
# res://tactics/model/grid_nav.gd
class_name GridNav
extends RefCounted

const DIRS := [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]

# Returns { tile: {cost, from} } for every tile reachable within budget.
static func reachable(s: BattleState, unit: BattleState.Unit, budget: int) -> Dictionary:
	var result := { unit.pos: { "cost": 0, "from": unit.pos } }
	var frontier: Array = [[0, unit.pos]]        # small maps: sorted array is fine; use a heap for big maps
	while not frontier.is_empty():
		frontier.sort_custom(func(a, b): return a[0] < b[0])
		var cur: Array = frontier.pop_front()
		var cost: int = cur[0]
		var p: Vector2i = cur[1]
		if cost > result[p].cost:
			continue
		for d in DIRS:
			var n: Vector2i = p + d
			if not s.passable(n):
				continue
			var occupant := s.unit_at(n)
			if occupant and occupant.team != unit.team:
				continue                           # can't pass through enemies
			var nc: int = cost + int(s.tile_cost.get(n, 1))
			if nc > budget:
				continue
			if not result.has(n) or nc < result[n].cost:
				result[n] = { "cost": nc, "from": p }
				frontier.append([nc, n])
	# Can pass through allies but not end on them.
	for p in result.keys():
		var o := s.unit_at(p)
		if o and o != unit:
			result.erase(p)
	return result

static func path_to(reach: Dictionary, target: Vector2i) -> Array[Vector2i]:
	var path: Array[Vector2i] = []
	if not reach.has(target):
		return path
	var p := target
	while true:
		path.push_front(p)
		var from: Vector2i = reach[p].from
		if from == p:
			break
		p = from
	return path
```

For maps above ~30×30 or many units per AI turn, replace the sorted array with a binary heap ([[Algorithms for Games - Movement, Space and AI]]). Godot's `AStarGrid2D` also works for single paths, but you still need the flood fill for range display.

### Line of sight and cover

Not run — check before use.

```gdscript
# res://tactics/model/sight.gd
class_name Sight
extends RefCounted

# Supercover line: every tile the segment between tile centres passes through.
static func line(a: Vector2i, b: Vector2i) -> Array[Vector2i]:
	var out: Array[Vector2i] = [a]
	var dx := absi(b.x - a.x)
	var dy := absi(b.y - a.y)
	var sx := 1 if b.x > a.x else -1
	var sy := 1 if b.y > a.y else -1
	var x := a.x
	var y := a.y
	var ix := 0
	var iy := 0
	while ix < dx or iy < dy:
		var decision := (1 + 2 * ix) * dy - (1 + 2 * iy) * dx
		if decision == 0:      # exactly through a corner: step diagonally
			x += sx; y += sy; ix += 1; iy += 1
		elif decision < 0:
			x += sx; ix += 1
		else:
			y += sy; iy += 1
		out.append(Vector2i(x, y))
	return out

static func has_los(s: BattleState, a: Vector2i, b: Vector2i) -> bool:
	for p in line(a, b):
		if p == a or p == b:
			continue
		if s.blocked.has(p) or int(s.cover.get(p, 0)) == BattleState.Cover.FULL:
			return false
	return true

# Cover the defender gets against an attacker: best cover object adjacent to the defender
# on a side facing the attacker. Flanked (no cover facing the attacker) = NONE.
static func cover_against(s: BattleState, defender: Vector2i, attacker: Vector2i) -> int:
	var best := 0
	var to_attacker := Vector2(attacker - defender).normalized()
	for d in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
		var c := int(s.cover.get(defender + d, 0))
		if c == 0:
			continue
		if Vector2(d).dot(to_attacker) > 0.3:   # cover object is between them (roughly)
			best = maxi(best, c)
	return best
```

### Hit chance

| Factor | Value (starting point) |
|---|---|
| Base aim | Unit's `aim` (65–80) |
| Half cover | −20 |
| Full cover | −40 |
| Flanked (no cover facing attacker) | +0 and **crit +50%** (optional) |
| Distance | −2 per tile beyond 4 (rifles) or + up close (shotguns) |
| Overwatch shot | −15 |
| Clamp | 5%–95% unless the design says "guaranteed" |

Show the exact number and its breakdown on hover. If you use "fair" hidden adjustments (some games quietly add aim after misses on easy difficulty), **say so** in the difficulty description; hidden streak-breakers erode trust when discovered.

### Commands and events

Not run — check before use.

```gdscript
# res://tactics/model/commands.gd
class_name Commands
extends RefCounted

static func hit_chance(s: BattleState, attacker: BattleState.Unit, target: BattleState.Unit, overwatch := false) -> int:
	var chance := attacker.aim
	match Sight.cover_against(s, target.pos, attacker.pos):
		BattleState.Cover.HALF: chance -= 20
		BattleState.Cover.FULL: chance -= 40
	var dist := absi(target.pos.x - attacker.pos.x) + absi(target.pos.y - attacker.pos.y)
	chance -= maxi(dist - 4, 0) * 2
	if overwatch:
		chance -= 15
	return clampi(chance, 5, 95)

static func can_move(s: BattleState, unit_id: int, to: Vector2i) -> String:
	var u := s.unit_by_id(unit_id)
	if u == null or not u.alive(): return "no unit"
	if u.team != s.team_turn: return "not your turn"
	if u.ap <= 0: return "no AP"
	var reach := GridNav.reachable(s, u, u.move)
	if not reach.has(to) or to == u.pos: return "unreachable"
	return ""

static func move(s: BattleState, unit_id: int, to: Vector2i) -> String:
	var err := can_move(s, unit_id, to)
	if err != "": return err
	var u := s.unit_by_id(unit_id)
	var path := GridNav.path_to(GridNav.reachable(s, u, u.move), to)
	u.ap -= 1
	# Walk step by step so overwatch can interrupt mid-path.
	for i in range(1, path.size()):
		u.pos = path[i]
		s.emit({ "type": "step", "unit": u.id, "to": u.pos })
		_trigger_overwatch(s, u)
		if not u.alive():
			return ""
	s.emit({ "type": "moved", "unit": u.id, "to": u.pos })
	return ""

static func can_attack(s: BattleState, unit_id: int, target_id: int) -> String:
	var u := s.unit_by_id(unit_id)
	var t := s.unit_by_id(target_id)
	if u == null or t == null or not u.alive() or not t.alive(): return "no unit"
	if u.team != s.team_turn: return "not your turn"
	if t.team == u.team: return "friendly"
	if u.ap <= 0: return "no AP"
	var dist := absi(t.pos.x - u.pos.x) + absi(t.pos.y - u.pos.y)
	if dist > u.range: return "out of range"
	if not Sight.has_los(s, u.pos, t.pos): return "no line of sight"
	return ""

static func attack(s: BattleState, unit_id: int, target_id: int) -> String:
	var err := can_attack(s, unit_id, target_id)
	if err != "": return err
	var u := s.unit_by_id(unit_id)
	var t := s.unit_by_id(target_id)
	_shoot(s, u, t, false)
	u.ap = 0                      # attacking ends the unit's turn
	return ""

static func set_overwatch(s: BattleState, unit_id: int) -> String:
	var u := s.unit_by_id(unit_id)
	if u == null or u.team != s.team_turn or u.ap <= 0: return "cannot"
	u.overwatch = true
	u.ap = 0
	s.emit({ "type": "overwatch", "unit": u.id })
	return ""

static func end_turn(s: BattleState) -> void:
	s.team_turn = BattleState.Team.ENEMY if s.team_turn == BattleState.Team.PLAYER else BattleState.Team.PLAYER
	if s.team_turn == BattleState.Team.PLAYER:
		s.round += 1
	for u in s.units:
		if u.team == s.team_turn and u.alive():
			u.ap = 2
			u.overwatch = false        # overwatch lasts until the owner's next turn
	s.emit({ "type": "turn_started", "team": s.team_turn, "round": s.round })

static func _shoot(s: BattleState, u: BattleState.Unit, t: BattleState.Unit, overwatch: bool) -> void:
	var chance := hit_chance(s, u, t, overwatch)
	var roll := s.roll_percent()
	if roll <= chance:
		t.hp = maxi(t.hp - u.damage, 0)
		s.emit({ "type": "hit", "unit": u.id, "target": t.id, "damage": u.damage, "chance": chance, "overwatch": overwatch })
		if not t.alive():
			s.emit({ "type": "died", "unit": t.id })
	else:
		s.emit({ "type": "miss", "unit": u.id, "target": t.id, "chance": chance, "overwatch": overwatch })

static func _trigger_overwatch(s: BattleState, mover: BattleState.Unit) -> void:
	for w in s.units:
		if w.overwatch and w.alive() and w.team != mover.team and mover.alive():
			var dist := absi(w.pos.x - mover.pos.x) + absi(w.pos.y - mover.pos.y)
			if dist <= w.range and Sight.has_los(s, w.pos, mover.pos):
				w.overwatch = false
				_shoot(s, w, mover, true)

static func winner(s: BattleState) -> int:
	var alive := { BattleState.Team.PLAYER: 0, BattleState.Team.ENEMY: 0 }
	for u in s.units:
		if u.alive():
			alive[u.team] += 1
	if alive[BattleState.Team.ENEMY] == 0: return BattleState.Team.PLAYER
	if alive[BattleState.Team.PLAYER] == 0: return BattleState.Team.ENEMY
	return -1
```

### Enemy AI (utility scoring)

Not run — check before use.

```gdscript
# res://tactics/model/tactics_ai.gd
class_name TacticsAI
extends RefCounted

class Plan:
	var unit_id: int
	var move_to: Vector2i
	var target_id := -1          # -1 = no attack (overwatch or hold)
	var score := -INF

static func plan_for(s: BattleState, u: BattleState.Unit, noise := 0.0, rng: RandomNumberGenerator = null) -> Plan:
	var best := Plan.new()
	best.unit_id = u.id
	best.move_to = u.pos
	var reach := GridNav.reachable(s, u, u.move)
	var enemies := s.units.filter(func(o): return o.alive() and o.team != u.team)
	for tile in reach.keys():
		var danger := _danger(s, tile, u.team)
		var base_score := -danger * 1.5
		var own_cover := 0
		for e in enemies:
			own_cover = maxi(own_cover, Sight.cover_against(s, tile, e.pos))
		base_score += own_cover * 6.0
		if tile != u.pos:
			base_score -= 1.0                # small cost to moving (keeps AI from dancing)
		# Option A: move here and shoot the best target.
		var sim_pos := u.pos
		u.pos = tile                         # temporary for LOS/hit maths
		for e in enemies:
			var d := absi(e.pos.x - tile.x) + absi(e.pos.y - tile.y)
			if d <= u.range and Sight.has_los(s, tile, e.pos):
				var chance := Commands.hit_chance(s, u, e)
				var expected := chance / 100.0 * u.damage
				var kill_bonus := 12.0 * chance / 100.0 if e.hp <= u.damage else 0.0
				var score := base_score + expected * 3.0 + kill_bonus + (1.0 - float(e.hp) / e.max_hp) * 2.0
				if rng and noise > 0.0:
					score += rng.randf_range(-noise, noise)
				if score > best.score:
					best.score = score; best.move_to = tile; best.target_id = e.id
		# Option B: move here and overwatch (no target in sight).
		var nearest := 999
		for e in enemies:
			nearest = mini(nearest, absi(e.pos.x - tile.x) + absi(e.pos.y - tile.y))
		var ow_score := base_score + 2.0 - maxf(nearest - u.range, 0) * 0.5
		if ow_score > best.score:
			best.score = ow_score; best.move_to = tile; best.target_id = -1
		u.pos = sim_pos
	return best

# How many enemy shots could reach this tile next turn, weighted by their hit chance.
static func _danger(s: BattleState, tile: Vector2i, my_team: int) -> float:
	var total := 0.0
	for e in s.units:
		if not e.alive() or e.team == my_team:
			continue
		var d := absi(e.pos.x - tile.x) + absi(e.pos.y - tile.y)
		if d <= e.range + e.move and Sight.has_los(s, e.pos, tile):
			var cover := Sight.cover_against(s, tile, e.pos)
			total += (e.aim - cover * 20) / 100.0
	return total

static func run_enemy_turn(s: BattleState, difficulty_noise := 2.0) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash([s.rng_seed, "ai", s.round])
	for u in s.units:
		if u.team != BattleState.Team.ENEMY or not u.alive():
			continue
		var plan := plan_for(s, u, difficulty_noise, rng)
		if plan.move_to != u.pos:
			Commands.move(s, u.id, plan.move_to)
		if not u.alive():
			continue
		if plan.target_id >= 0:
			Commands.attack(s, u.id, plan.target_id)
		elif u.ap > 0:
			Commands.set_overwatch(s, u.id)
	Commands.end_turn(s)
```

`plan_for` temporarily moves the unit to evaluate tiles and restores it; for deeper look-ahead, run on `s.clone()`. Difficulty knobs: noise (easy = 6, hard = 0), danger weight (easy AI walks into overwatch), focus fire (hard AI adds a bonus for attacking the same target as allies this turn).

### View: playing events

Not run — check before use.

```gdscript
# res://tactics/view/battle_view.gd
extends Node2D

@export var tile_size := 64
@export var unit_scene: PackedScene
var state: BattleState
var _nodes := {}          # unit id -> Node2D
var _played := 0          # index into state.events

func _ready() -> void:
	state = MapLoader.load_battle("res://tactics/maps/ambush.tres", 12345)   # your loader
	for u in state.units:
		var n: Node2D = unit_scene.instantiate()
		n.position = _to_world(u.pos)
		add_child(n)
		_nodes[u.id] = n

func _to_world(p: Vector2i) -> Vector2:
	return Vector2(p) * tile_size + Vector2.ONE * tile_size * 0.5

# Call after any command; plays new events in order, one at a time.
func play_new_events() -> void:
	while _played < state.events.size():
		var e: Dictionary = state.events[_played]
		_played += 1
		match e.type:
			"step":
				var n: Node2D = _nodes[e.unit]
				var t := create_tween()
				t.tween_property(n, "position", _to_world(e.to), 0.12)
				await t.finished
			"hit", "miss":
				await _play_shot(e)
			"died":
				var n: Node2D = _nodes[e.unit]
				var t := create_tween()
				t.tween_property(n, "modulate:a", 0.0, 0.3)
				await t.finished
				n.queue_free()
			"turn_started":
				await $Hud.show_banner("Your turn" if e.team == BattleState.Team.PLAYER else "Enemy turn")

func _play_shot(e: Dictionary) -> void:
	var from: Node2D = _nodes[e.unit]
	var to: Node2D = _nodes.get(e.target)
	if to == null:
		return
	$Fx.tracer(from.position, to.position, e.type == "hit")
	$Hud.float_text(to.position, ("-%d" % e.damage) if e.type == "hit" else "MISS")
	await get_tree().create_timer(0.35).timeout
```

Input flow: click a unit → show `GridNav.reachable` tiles (blue) and attackable enemies with hit % → hover a tile to preview the path and the cover icons at the destination → click to confirm → `Commands.move(...)` → `await play_new_events()`. Block input while events play, and offer a **speed toggle** (1×/2×/skip) for enemy turns.

## Unity 6: the same model in C#

The model ports directly; here the movement range and hit chance, the two parts most often written wrong.

Not run — check before use.

```csharp
using System;
using System.Collections.Generic;
using UnityEngine;

public sealed class Grid
{
    public readonly int W, H;
    public readonly HashSet<Vector2Int> Blocked = new();
    public readonly Dictionary<Vector2Int, int> Cost = new();
    public readonly Dictionary<Vector2Int, int> Cover = new();   // 1 half, 2 full
    public Grid(int w, int h) { W = w; H = h; }
    public bool InBounds(Vector2Int p) => p.x >= 0 && p.y >= 0 && p.x < W && p.y < H;
    public bool Passable(Vector2Int p) => InBounds(p) && !Blocked.Contains(p) && !Cover.ContainsKey(p);
}

public static class GridNav
{
    static readonly Vector2Int[] Dirs = { Vector2Int.right, Vector2Int.left, Vector2Int.up, Vector2Int.down };

    public readonly struct Node { public readonly int Cost; public readonly Vector2Int From; public Node(int c, Vector2Int f) { Cost = c; From = f; } }

    // occupiedByEnemy / occupiedByAlly supplied by the battle state.
    public static Dictionary<Vector2Int, Node> Reachable(Grid g, Vector2Int start, int budget,
        Func<Vector2Int, bool> enemyAt, Func<Vector2Int, bool> allyAt)
    {
        var result = new Dictionary<Vector2Int, Node> { [start] = new Node(0, start) };
        var open = new PriorityQueue<Vector2Int, int>();   // .NET 6+ (Unity 6 supports it)
        open.Enqueue(start, 0);
        while (open.TryDequeue(out var p, out var cost))
        {
            if (cost > result[p].Cost) continue;
            foreach (var d in Dirs)
            {
                var n = p + d;
                if (!g.Passable(n) || enemyAt(n)) continue;
                int nc = cost + (g.Cost.TryGetValue(n, out var c) ? c : 1);
                if (nc > budget) continue;
                if (!result.TryGetValue(n, out var old) || nc < old.Cost)
                {
                    result[n] = new Node(nc, p);
                    open.Enqueue(n, nc);
                }
            }
        }
        var occupied = new List<Vector2Int>();
        foreach (var kv in result) if (kv.Key != start && allyAt(kv.Key)) occupied.Add(kv.Key);
        foreach (var p in occupied) result.Remove(p);
        return result;
    }

    public static List<Vector2Int> PathTo(Dictionary<Vector2Int, Node> reach, Vector2Int target)
    {
        var path = new List<Vector2Int>();
        if (!reach.ContainsKey(target)) return path;
        var p = target;
        while (true)
        {
            path.Insert(0, p);
            var from = reach[p].From;
            if (from == p) break;
            p = from;
        }
        return path;
    }
}

public static class HitChance
{
    public static int Compute(Grid g, Vector2Int attacker, Vector2Int defender, int aim, bool overwatch)
    {
        int chance = aim;
        int cover = CoverAgainst(g, defender, attacker);
        chance -= cover == 2 ? 40 : cover == 1 ? 20 : 0;
        int dist = Mathf.Abs(defender.x - attacker.x) + Mathf.Abs(defender.y - attacker.y);
        chance -= Mathf.Max(dist - 4, 0) * 2;
        if (overwatch) chance -= 15;
        return Mathf.Clamp(chance, 5, 95);
    }

    public static int CoverAgainst(Grid g, Vector2Int defender, Vector2Int attacker)
    {
        int best = 0;
        Vector2 toAttacker = ((Vector2)(attacker - defender)).normalized;
        foreach (var d in new[] { Vector2Int.right, Vector2Int.left, Vector2Int.up, Vector2Int.down })
            if (g.Cover.TryGetValue(defender + d, out var c) && Vector2.Dot(d, toAttacker) > 0.3f)
                best = Mathf.Max(best, c);
        return best;
    }
}
```

`PriorityQueue<TElement, TPriority>` is available in Unity 6's .NET profile (**verify** for your scripting backend; fall back to a small binary heap otherwise). For the view, Unity's `Grid` + `Tilemap` and coroutines/`Awaitable` play the event list the same way ([[Unity 6 Crash Course]]).

## Saves, undo and replays

| Feature | How with this architecture |
|---|---|
| Mid-battle save | Serialise `BattleState` (units, turn, round, `rng_seed`, `rng_counter`); map data by map id |
| Undo move | Allow undo of a **move without reveals or rolls** by snapshotting state before the move (`clone()`); disable once a roll or overwatch happened |
| Replays | Store the initial state + the list of commands; re-run commands to reproduce exactly (deterministic RNG) |
| Save-scum policy | RNG counter in the save means reloading gives the same rolls (XCOM's "Save Scum" option toggles this) |
| Tests | Build a tiny state in code, run commands, assert events and HP |

## UI checklist for tactics

| Element | Rule |
|---|---|
| Move range | Two colours: reachable with 1 AP (blue) and with 2 AP (yellow, "dash") |
| Path preview | Line with step dots; show AP cost and danger (overwatch cones crossing the path in red) |
| Cover | Shield icons on tile edges at the hovered destination (half/full) |
| Attack preview | Hit %, damage, crit %, "Flanked!" label; enemy HP bar with the damage segment highlighted |
| Enemy intent | Optional: icons above enemies showing next action (Into the Breach style) |
| Turn order | Initiative games: timeline at top; phase games: "Units ready: 3/4" |
| Speed | Enemy turn speed 1×/2×/instant; skip animations setting |
| Undo | Visible undo button for the last move when allowed |
| Accessibility | Colour-independent range/cover markers (patterns, icons); see [[Game Accessibility Implementation in Godot, Unity and Unreal]] |

## Decision guide

| If your game... | Then |
|---|---|
| Is a short puzzle-tactics game | Deterministic hits, telegraphed enemy intents, small maps, full undo per turn |
| Is XCOM-like | Hit %, cover, overwatch, 2 AP, fog of war later |
| Is a Fire Emblem-like | Phase-based, weapon triangle, forecast panel with exact damage and hit %, no cover |
| Has many unit types and abilities | Abilities as data + stats/effects system ([[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]]) |
| Is a roguelite | Seeded maps per run ([[Procedural Generation Recipes]]), short battles (5–8 turns) |
| Is online PvP / async | Server validates commands on the same model (second worked example) |

## What great looks like

| Area | Quality bar |
|---|---|
| Separation | Battle runs headless (no scene) for AI vs AI in tests; the view only consumes events |
| Determinism | Loading a save and replaying the same commands produces identical events (test with 100 random battles) |
| Correctness | No unit moves through walls/enemies, attacks without LOS, or acts out of turn; command fuzzing finds nothing |
| Readability | Every outcome-deciding number visible before confirming; cover and flanking shown at the destination |
| AI | Uses cover, avoids overwatch on normal+ difficulty, focuses wounded targets, makes a decision in < 50 ms per unit on a 12×12 map |
| Pacing | Enemy turns under ~8 s at 1× with skip option; battles 5–15 minutes |
| Persistence | Mid-battle save/load; no re-roll exploit unless intended |

## Worked example: "Orb Rush Tactics" puzzle mode

A turn-based spin-off mode for Orb Rush ([[Build a Small Game Start to Finish in Godot]]) that reuses its art: an 8×8 arena, the player collects all orbs while enemies move after each player move.

1. **Model:** one player unit (1 AP per turn: move up to 3 tiles), orbs as tile data, chasers move 2 tiles toward the player (A*/BFS), dashers move in straight lines until blocked.
2. **Deterministic, telegraphed:** no hit rolls. After each player move, enemies show **intent arrows** for their next move (computed by running their AI on a `clone()` of the state). Getting caught = lose.
3. **Commands:** `MoveCommand` (validated by `GridNav.reachable` with budget 3), `WaitCommand`. Full undo per turn (snapshots), which fits a puzzle.
4. **Levels:** hand-made in the existing tile workflow ([[Tilemaps and Level Design Workflow]]); a solver (BFS over states, small maps only) in CI checks each level is solvable and records the minimum number of moves for a 3-star rating.
5. **View:** the existing orb and enemy scenes, moved by tweens from the event list; combo audio from the real-time game plays on orb pickups.
6. **Tests:** GUT tests: chaser never moves through walls; intent arrows match the actual next move for 1,000 random states.

## Second worked example: async multiplayer validation server (TypeScript)

Turn-based games are a natural fit for **asynchronous** multiplayer (players take turns hours apart, like chess apps). The client builds commands; a server holds the authoritative state, validates each command with the **same model logic**, and stores the event log.

Not run — check before use. The model is a TypeScript port of `BattleState`/`Commands` (shared by the web client and server).

```ts
// server.ts — Node 22 + Fastify 5 + a `model/` package shared with the client
import Fastify from "fastify";
import { applyCommand, type BattleState, type Command, winner } from "./model/index.js";
import { loadMatch, saveMatchIfVersion } from "./store.js"; // DB: { id, state, version, players, events }
import { verifySession } from "./auth.js";                  // returns userId from a session cookie/token

const app = Fastify({ logger: true });

app.post<{ Params: { id: string }; Body: { version: number; command: unknown } }>("/matches/:id/commands", async (req, reply) => {
  const userId = await verifySession(req);
  if (!userId) return reply.code(401).send({ error: "login required" });

  const match = await loadMatch(req.params.id);
  if (!match) return reply.code(404).send({ error: "no match" });
  if (match.finished) return reply.code(409).send({ error: "match over" });

  const team = match.players.indexOf(userId);
  if (team < 0) return reply.code(403).send({ error: "not in match" });
  if (match.state.teamTurn !== team) return reply.code(409).send({ error: "not your turn" });
  if (req.body.version !== match.version) return reply.code(409).send({ error: "stale", version: match.version });

  const command = parseCommand(req.body.command);          // strict schema; unknown fields rejected
  if (!command) return reply.code(400).send({ error: "bad command" });

  const state: BattleState = structuredClone(match.state);
  const before = state.events.length;
  const err = applyCommand(state, command);                // same validation as the client preview
  if (err) return reply.code(422).send({ error: err });

  const newEvents = state.events.slice(before);
  const ok = await saveMatchIfVersion(match.id, match.version, state, newEvents, winner(state));
  if (!ok) return reply.code(409).send({ error: "conflict, reload" });
  // Notify the other player (push notification, websocket, Discord DM...) — not shown.
  return { version: match.version + 1, events: newEvents };
});

function parseCommand(raw: unknown): Command | null {
  if (typeof raw !== "object" || raw === null) return null;
  const c = raw as Record<string, unknown>;
  const int = (v: unknown) => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 64;
  switch (c.type) {
    case "move": return int(c.unit) && int(c.x) && int(c.y) ? { type: "move", unit: c.unit as number, to: { x: c.x as number, y: c.y as number } } : null;
    case "attack": return int(c.unit) && int(c.target) ? { type: "attack", unit: c.unit as number, target: c.target as number } : null;
    case "overwatch": return int(c.unit) ? { type: "overwatch", unit: c.unit as number } : null;
    case "end": return { type: "end" };
    default: return null;
  }
}

app.listen({ port: 3000 });
```

Key points: the **RNG seed lives on the server** (send only events, not the seed, so clients can't predict rolls); **optimistic concurrency** with `version` stops double submissions; the client shows a preview with its copy of the model but always renders the server's returned events. The same pattern works for a Discord bot game where each command is a button press ([[Discord Bot Features That Make a Great Bot]]).

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Logic inside animation callbacks (`await tween` then apply damage) | Saves mid-animation break; AI can't simulate; tests need scenes | Model applies instantly; view plays events |
| BFS movement ignoring tile costs | Mud/stairs cost wrong | Dijkstra with costs |
| Range display and actual move validation using different code | "I clicked a blue tile and it said unreachable" | One `reachable` function for both |
| Bresenham LOS that skips corner tiles | Shots through diagonal wall gaps | Supercover line; decide a corner rule |
| `randf()` without seed in the model | Reloading re-rolls; replays diverge | Seeded RNG with counter in state |
| AI that evaluates only attacks, not positions | AI stands in the open | Score destination cover and danger |
| Hidden hit % adjustments | Players feel cheated when they notice | Show exact %, disclose any assistance |
| Allowing undo after a roll | Re-roll exploit | Undo only moves without reveals/rolls |
| Enemy turns with long fixed delays | Boring waits | Speed setting and skip |
| Server trusting client results ("I hit for 6") | Cheating in async PvP | Client sends intent; server rolls |

## FAQ

**Q: Phase-based or initiative-based?**
Phase-based is easier to read and plan around (you move all your units, then react). Initiative adds variety when unit speed matters. Start phase-based unless speed is a core stat.

**Q: Hex or square?**
Hex grids make distances uniform and remove diagonal ambiguity; square grids are easier to build maps for and match most tile tools. Red Blob Games' hex guide is the standard reference if you choose hex.

**Q: How do I make the AI smarter without making it slow?**
Better scoring beats deeper search in tactics games. Add terms (focus fire, flanking, protecting wounded allies, objective distance) before adding look-ahead. Cache LOS results per turn.

**Q: How do I stop "95% miss" anger?**
Show odds honestly, keep the RNG fair, and design so a single miss is rarely fatal (multiple units, partial damage, retreat options). Some games use "fair dice" (shuffled bags) on easy difficulty and say so.

**Q: Can I mix real-time movement with turn-based combat?**
Yes (Divinity-style exploration that switches into turn-based battles). Keep the battle model separate and snap units to the grid when combat starts.

## Pitfalls
- **Units dying mid-path** (overwatch) and the move command continuing: check `alive()` after each step.
- **Events referencing freed nodes** after a death: the view must handle missing nodes.
- **Floating-point positions** in the model: use integers (`Vector2i`) for grid state.
- **AI evaluating with modified state** but forgetting to restore it (the temporary `u.pos` trick): prefer `clone()` when in doubt.
- **Static map data shared between clones** is fine only if it's never modified during battles (destructible cover must be copied).
- **Turn banners and input**: accept input only when the event queue is empty and it's the player's phase.

## Unverified / changes fast
- `PriorityQueue<,>` availability for all Unity 6 scripting backends/platforms.
- Godot `hash([seed, counter])` stability across Godot versions (fine for saves within one version; for cross-version replays implement your own PRNG such as PCG or xorshift with explicit state).
- Hit chance numbers and AI weights are starting points from genre conventions, not measured.

## Real-world references
- **XCOM: Enemy Unknown / XCOM 2**: 2-action system, half/full cover, flanking, overwatch, visible hit %.
- **Into the Breach**: deterministic, fully telegraphed enemy intents, tiny maps, perfect information.
- **Fire Emblem**: phase-based turns, battle forecast panel, weapon triangle.
- **Final Fantasy Tactics / Tactics Ogre**: initiative (CT) timelines, height.
- **Red Blob Games** (redblobgames.com): grids, hexes, pathfinding and line-of-sight articles.

## Sources
- Red Blob Games, grid pathfinding and line drawing: https://www.redblobgames.com/pathfinding/a-star/introduction.html and https://www.redblobgames.com/grids/line-drawing/ (from knowledge)
- Godot `AStarGrid2D`: https://docs.godotengine.org/en/stable/classes/class_astargrid2d.html (from knowledge)
- .NET `PriorityQueue<TElement,TPriority>`: https://learn.microsoft.com/dotnet/api/system.collections.generic.priorityqueue-2 (from knowledge)
- Fastify: https://fastify.dev (from knowledge)

## Related
- [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] · [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] · [[Game Programming Patterns]]
- [[Tilemaps and Level Design Workflow]] · [[Procedural Generation Recipes]] · [[Save Systems and Settings Menus]] · [[Game Testing and QA]]
- [[Multiplayer Netcode]] · [[Algorithms for Games - Movement, Space and AI]] · [[Game Maths Essentials]]
- [[Game Input and Readability]] · [[Difficulty, Flow and Frustration Design]]
- [[Game Engines & Gamedev MOC]]
