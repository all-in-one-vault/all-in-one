---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, level-design, tilemaps, godot, unity]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Hand-made levels in Godot 4.3+ (TileMapLayer, terrains, custom data), Unity Tilemap and Rule Tiles, LDtk and Tiled, greyboxing and metrics gyms, level design principles, difficulty design with numbers (curves, fail-rate targets, checkpoint spacing, assist options, dynamic difficulty), a death-heatmap logger, a paper-to-polish workflow, a mobile puzzle level-curve example in Unity, a quality bar and common AI mistakes."
use-when: ["setting up a TileSet with collision, terrains and custom data in Godot 4", "choosing between the engine's tile editor, LDtk and Tiled", "loading LDtk or Tiled levels into Godot or Unity", "greyboxing a 3D level before art", "planning level layouts, pacing and difficulty", "reading tile data at runtime for hazards, footsteps or destructible terrain"]
stack: [godot, gdscript, unity, csharp, ldtk, tiled]
level: intermediate
verified: 2026-11-28
---

# Tilemaps and Level Design Workflow

The tools and the thinking for making levels: how tilemaps work in Godot and Unity, when to use an external editor like LDtk or Tiled, how to block out 3D spaces, and the design principles that make a level teach, challenge and surprise. Generated levels are in [[Procedural Generation Recipes]]; collision layers in [[Physics and Collision Basics]]; camera limits per room in [[Camera Systems]].

> [!summary] TL;DR
> - **Godot 4.3+**: the old `TileMap` node is deprecated; use one **`TileMapLayer` node per layer** sharing one `TileSet` resource. Put collision, navigation, occlusion and **custom data layers** (for example `hazard: bool`, `footstep: String`) on the TileSet.
> - **Autotiling** = Godot **terrains** (Match Corners and Sides / Corners / Sides) or Unity **Rule Tiles** (2D Tilemap Extras). Paint with the terrain tool, or call `set_cells_terrain_connect()` at runtime.
> - **External editors**: **LDtk** (free, by the Dead Cells director, IntGrid + auto-layer rules + typed entities, JSON) is the best fit for 2D indie levels; **Tiled** (free, `.tmx/.tmj`, object layers, Wang sets) is the long-standing standard. Both have Godot and Unity importers. Use the engine's own editor until you need a world map, typed entity fields or a team of designers.
> - **Greybox first**: CSG nodes or `GridMap` in Godot, ProBuilder in Unity, Modeling Mode/Cube Grid in Unreal. Build a **metrics gym** (jump heights, gaps, corridor widths) before any real level.
> - **Design**: teach → test → twist → finish; one new idea per level; landmarks for orientation; loop back with shortcuts; vary intensity like a heartbeat, not a ramp.

## Use this note when
- You are starting a tile-based 2D game (platformer, top-down RPG, metroidvania, puzzle).
- You need levels authored by hand rather than generated.
- You are blocking out a 3D level and want it playable before art.
- Read instead: [[Procedural Generation Recipes]] (generated maps, WFC, BSP), [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] (navigation on tilemaps), [[Free Game Assets & Licences]] (tilesets you can ship).

## 1. Godot TileSet and TileMapLayer

### Concepts
- **TileSet** (resource, save it as `.tres` and share it): tile size, plus *sources*:
  - `TileSetAtlasSource`: a texture sliced into tiles (atlas coords `Vector2i`), each tile can have *alternative tiles* (flipped, recoloured).
  - `TileSetScenesCollectionSource`: whole scenes placed as tiles (chests, torches with lights, enemies as markers).
- **Layers on the TileSet** (not on the map): Physics Layers (collision layer/mask + polygons per tile, one-way option), Navigation Layers, Occlusion Layers (2D light occluders), Terrain Sets, **Custom Data Layers** (typed per-tile fields).
- **TileMapLayer** node: one painted layer. Typical stack: `Background`, `Ground` (collision), `Decor`, `Foreground` (drawn over the player, `z_index` 10). Each has `tile_set`, `enabled`, `collision_enabled`, `navigation_enabled`, `y_sort_enabled` (top-down depth), `rendering_quadrant_size`.
- Converting old projects: select a `TileMap` and use the "Extract TileMap layers as individual TileMapLayer nodes" option in the TileMap bottom panel (menu wording **unverified**).

### Setup steps (2D platformer)
1. `TileMapLayer` "Ground" → Tile Set → New TileSet → tile size 16×16.
2. TileSet panel → drag the tileset PNG in → "Create tiles automatically" → Yes.
3. Inspector on the TileSet → Physics Layers → Add Element (layer 1 `World`). Select tiles → Paint → Physics Layer 0 → press F to fill the full square, or draw a polygon for slopes.
4. Custom Data Layers → add `hazard` (bool), `surface` (String: "grass", "stone", "ice"), `damage` (int).
5. Terrain Sets → add set 0, mode *Match Corners and Sides* (47-tile "blob" sets) or *Match Sides* (16-tile simple sets) → add terrain "Dirt" → in Paint mode choose Terrains and paint the peering bits on each tile.
6. Paint in the TileMap panel: Terrains tab → pick "Dirt" → draw; borders resolve automatically.
7. Add `TileMapLayer` "Decor" sharing the same TileSet (no collision). Add "Markers" for entity spawns (see code below).

### Reading tile data at runtime

Not run — check before use.

```gdscript
# tile_query.gd — helper autoload "Tiles" for hazards, footstep surfaces and ice friction
extends Node

var ground: TileMapLayer    # set by the level when it loads: Tiles.ground = $Ground

func cell_at(world_pos: Vector2) -> Vector2i:
	return ground.local_to_map(ground.to_local(world_pos))

func data_at(world_pos: Vector2) -> TileData:
	if ground == null: return null
	return ground.get_cell_tile_data(cell_at(world_pos))     # null on empty cells

func surface_under(body: Node2D, feet_offset := Vector2(0, 10)) -> String:
	var d := data_at(body.global_position + feet_offset)
	return d.get_custom_data("surface") if d else ""

func is_hazard(world_pos: Vector2) -> bool:
	var d := data_at(world_pos)
	return d != null and bool(d.get_custom_data("hazard"))
```

Use it in the player: `if Tiles.surface_under(self) == "ice": friction *= 0.15`, and pick footstep sounds by surface ([[Audio in Games]]).

### Spawning entities from a marker layer
Paint a "Markers" layer with special tiles (a small atlas with icons: player start, enemy, coin, checkpoint) and a custom data layer `spawn: String`. Hide the layer at runtime and spawn scenes. This keeps level authoring inside the tile editor. (Scene-collection tiles do the same directly, but markers are easier to bulk-paint and to export to other tools.)

Not run — check before use.

```gdscript
# level.gd — root of each level scene
extends Node2D

const SPAWNS := {
	"player": preload("res://scenes/player.tscn"),
	"slime": preload("res://scenes/enemies/slime.tscn"),
	"coin": preload("res://scenes/pickups/coin.tscn"),
	"checkpoint": preload("res://scenes/checkpoint.tscn"),
}

@onready var ground: TileMapLayer = $Ground
@onready var markers: TileMapLayer = $Markers

func _ready() -> void:
	Tiles.ground = ground
	markers.visible = false
	markers.collision_enabled = false
	for cell in markers.get_used_cells():
		var d := markers.get_cell_tile_data(cell)
		if d == null: continue
		var id: String = d.get_custom_data("spawn")
		if not SPAWNS.has(id):
			push_warning("Unknown spawn '%s' at %s" % [id, cell]); continue
		var node: Node2D = SPAWNS[id].instantiate()
		node.global_position = markers.to_global(markers.map_to_local(cell))
		add_child(node)
	_set_camera_limits()

func _set_camera_limits() -> void:
	var r := ground.get_used_rect()             # in cells
	var ts := ground.tile_set.tile_size
	var cam := get_viewport().get_camera_2d()
	if cam == null: return
	cam.limit_left = r.position.x * ts.x
	cam.limit_top = r.position.y * ts.y
	cam.limit_right = r.end.x * ts.x
	cam.limit_bottom = r.end.y * ts.y
```

### Destructible or generated terrain with autotiling

Not run — check before use.

```gdscript
# dig.gd — remove a blob of terrain and let terrain rules repair the edges
func dig(ground: TileMapLayer, world_pos: Vector2, radius_cells := 2) -> void:
	var centre := ground.local_to_map(ground.to_local(world_pos))
	var removed: Array[Vector2i] = []
	for x in range(-radius_cells, radius_cells + 1):
		for y in range(-radius_cells, radius_cells + 1):
			var c := centre + Vector2i(x, y)
			if Vector2(x, y).length() <= radius_cells + 0.5 and ground.get_cell_source_id(c) != -1:
				ground.erase_cell(c)
				removed.append(c)
	# re-run terrain matching on the ring around the hole so borders update
	var ring: Array[Vector2i] = []
	for c in removed:
		for n in ground.get_surrounding_cells(c):
			if ground.get_cell_source_id(n) != -1 and not ring.has(n):
				ring.append(n)
	ground.set_cells_terrain_connect(ring, 0, 0, false)   # terrain set 0, terrain 0
```

`set_cells_terrain_connect(cells, terrain_set, terrain, ignore_empty_terrains)` paints terrain and fixes neighbours; `set_cells_terrain_path()` does the same along a path (roads, rivers). For big procedural maps, paint by cell first and run terrain once at the end; it is slow per call ([[Performance and Profiling in Engines]]).

### 3D: GridMap
`GridMap` places meshes from a `MeshLibrary` on a 3D grid (dungeon kits, Kenney modular packs). Build the library from a scene of `MeshInstance3D` + `StaticBody3D` children (Scene → Export As → MeshLibrary). Good for blockouts and tile-based 3D; there's no built-in terrain autotiling for GridMap, so use rules in code or a plugin.

## 2. Unity Tilemap

- `Grid` GameObject → child `Tilemap` + `TilemapRenderer` per layer. Paint with the **Tile Palette** window.
- Collision: `TilemapCollider2D` + `CompositeCollider2D` (with a static `Rigidbody2D`) to merge tiles into smooth outlines, so characters don't snag on seams. In Unity 6 the collider's composite setting is a *Composite Operation* dropdown rather than the old "Used By Composite" checkbox (**unverified** exact version).
- Autotiling: **Rule Tile** from the *2D Tilemap Extras* package (`com.unity.2d.tilemap.extras`), plus Animated Tile, Random Rule Tile. Isometric and hex grids are built in.
- Per-tile data: subclass `Tile`/`TileBase` or keep a `Dictionary<TileBase, TileInfo>` ScriptableObject lookup.

Not run — check before use.

```csharp
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Tilemaps;

[CreateAssetMenu(menuName = "Level/Surface Tile")]
public class SurfaceTile : RuleTile          // RuleTile is in 2D Tilemap Extras
{
    public string surface = "stone";
    public bool hazard;
    public int damage;
}

public class TileQuery : MonoBehaviour
{
    [SerializeField] Tilemap ground;

    public SurfaceTile TileAt(Vector3 worldPos)
    {
        Vector3Int cell = ground.WorldToCell(worldPos);
        return ground.GetTile<SurfaceTile>(cell);   // null if empty or another tile type
    }

    public void Dig(Vector3 worldPos, int radius)
    {
        Vector3Int c = ground.WorldToCell(worldPos);
        var cells = new List<Vector3Int>();
        for (int x = -radius; x <= radius; x++)
        for (int y = -radius; y <= radius; y++)
            if (x * x + y * y <= radius * radius) cells.Add(c + new Vector3Int(x, y, 0));
        ground.SetTiles(cells.ToArray(), new TileBase[cells.Count]);  // nulls erase; Rule Tiles refresh neighbours
    }
}
```

## 3. LDtk and Tiled

| | LDtk | Tiled |
|---|---|---|
| Price/licence | Free, open source (MIT, **unverified**) | Free, open source (GPL editor; your maps are yours) |
| Format | `.ldtk` JSON (optionally one file per level) | `.tmx` XML or `.tmj` JSON, `.tsx` tilesets |
| Strengths | IntGrid layers with **auto-layer rules**, typed **entities** with fields (enum, ref to other entity, point paths), world view (GridVania, free, linear), great UX | Mature, any tile size/orientation (iso, hex, staggered), object layers with polygons, Wang sets, custom properties, scripting API |
| Godot import | "LDtk Importer" plugin (heygleeson/godot-ldtk-importer) for Godot 4, produces TileMapLayers + entity data | **YATI** (Yet Another Tiled Importer) for Godot 4 |
| Unity import | **LDtkToUnity** (Cammin) | **SuperTiled2Unity** (Seanba) |
| Use when | Hand-made 2D platformer/metroidvania/top-down with many entity types | Iso/hex maps, existing Tiled assets, or you prefer Tiled's object tools |

Importer plugin names and maintenance status change; check the Godot Asset Library or GitHub before committing (**unverified** current versions).

Workflow with an external editor:
1. Build the **same TileSet** in both places (same tile size, same atlas order) or let the importer generate the Godot TileSet.
2. Keep entities as **data**: the importer gives you identifier + position + fields; your level script maps identifiers to scenes (like the `SPAWNS` table above).
3. Re-import on file change; never hand-edit the generated scene (put logic in a script on a parent node instead).
4. Commit the `.ldtk`/`.tmx` source files to git ([[Git and GitHub Workflow for a Solo Dev]]).

If you don't want a plugin, LDtk's JSON is easy to read. Field names below follow the LDtk JSON format as remembered (**unverified**; check the LDtk JSON docs).

Not run — check before use.

```gdscript
# ldtk_loader.gd — minimal loader: IntGrid collision + entities from one LDtk level
extends Node2D

@export_file("*.ldtk") var ldtk_path := "res://levels/world.ldtk"
@export var level_name := "Level_0"
@export var ground: TileMapLayer          # TileSet whose source 0 atlas row 0 has a solid tile at (0,0)
const ENTITY_SCENES := {
	"Player": preload("res://scenes/player.tscn"),
	"Coin": preload("res://scenes/pickups/coin.tscn"),
}

func _ready() -> void:
	var text := FileAccess.get_file_as_string(ldtk_path)
	var data = JSON.parse_string(text)
	if typeof(data) != TYPE_DICTIONARY:
		push_error("Could not parse %s" % ldtk_path); return
	for level in data["levels"]:
		if level["identifier"] == level_name:
			_build(level)

func _build(level: Dictionary) -> void:
	for layer in level["layerInstances"]:
		match layer["__type"]:
			"IntGrid":
				var w: int = layer["__cWid"]
				var csv: Array = layer["intGridCsv"]
				for i in csv.size():
					if int(csv[i]) == 1:                     # 1 = "Wall" value in LDtk
						ground.set_cell(Vector2i(i % w, i / w), 0, Vector2i(0, 0))
			"Entities":
				for e in layer["entityInstances"]:
					var id: String = e["__identifier"]
					if ENTITY_SCENES.has(id):
						var n: Node2D = ENTITY_SCENES[id].instantiate()
						n.position = Vector2(e["px"][0], e["px"][1])
						for f in e["fieldInstances"]:
							if f["__identifier"] in n:        # copy matching exported vars
								n.set(f["__identifier"], f["__value"])
						add_child(n)
```

## 4. Greyboxing (blockout)

Greybox = play the level with untextured shapes before any art. It is the cheapest point to change layout.

| Engine | Tools |
|---|---|
| Godot | `CSGBox3D`, `CSGCylinder3D`, `CSGPolygon3D` inside a `CSGCombiner3D` (union/subtract for doors); `use_collision = true`; bake to a mesh when done ("Bake Mesh Instance"/"Bake Collision Shape" menu, 4.4+, **unverified** wording). `GridMap` with a grey modular kit. TrenchBroom + the **func_godot** plugin for Quake-style brush levels. |
| Unity | **ProBuilder** (shapes, extrude, boolean experimental), Polybrush; snap settings (Grid and Snap overlay). |
| Unreal | Modeling Mode, Cube Grid tool, BSP brushes (legacy). |
| 2D | Plain coloured tiles (one solid, one hazard, one one-way, one goal). |

Rules: grey for walkable, a single loud colour (often orange or yellow) for interactables and path cues, red for hazards. Use real character size and camera. Write the dimensions down.

### Metrics gym
A test scene with labelled gaps and heights built from your physics numbers ([[Physics and Collision Basics]] jump maths): max jump height, max gap with run, max gap from standing, comfortable corridor width (3D: at least 2–3× capsule diameter), door height, ledge-grab heights, enemy sight range. Every real level uses these numbers so players learn the rules once.

## 5. Level design principles that actually matter

1. **Teach, test, twist, finish** (the four-beat structure often linked to Nintendo's Mario design): introduce a mechanic safely, test it with mild risk, twist it (combine with another idea or invert it), then a final exam. One new idea per level or section.
2. **Safe introduction**: first spike pit is shallow; first enemy faces away; first jump gap is over solid ground with a visible reward.
3. **Readable language**: consistent colours/shapes for climbable, breakable, deadly. Never change meaning mid-game ([[Game Input and Readability]]).
4. **Landmarks and sightlines**: a tall, unique object visible from many places (Disney's "weenie"). Players orient by landmarks, not minimaps.
5. **Guide without arrows**: light, colour, open space, pickups as breadcrumbs, enemy placement facing the right way, slopes and camera framing.
6. **Pacing**: alternate tension and release (fight → explore → puzzle → reward). Plot intensity per room on a graph; aim for a rising zig-zag, with a calm room after every peak.
7. **Loops and shortcuts**: unlockable shortcuts back to a checkpoint (Dark Souls style) make backtracking feel like progress.
8. **Gating** (metroidvania): locks and keys can be abilities; show the locked door before the key, so players remember it.
9. **Risk and reward**: optional harder paths with better loot; put secrets just off the critical path, hinted by an odd wall or a visible-but-unreachable coin.
10. **Fair death**: checkpoints before hard sections; no blind jumps; the camera shows landing spots ([[Camera Systems]]).
11. **Critical path first**: make the main path fun and finishable, then add optional areas.
12. **Playtest silently**: watch where people look, hesitate and die; log death positions ([[Game Testing and QA]]).

## 6. Workflow: paper to polish

| Stage | Output | Time share |
|---|---|---|
| 1. Beat sheet | List of beats: "teach wall jump; test over pit; twist with crumbling walls; exam" | 5% |
| 2. Paper/whiteboard map | Rooms, flow arrows, landmarks, gates | 5% |
| 3. Greybox | Playable, correct metrics, no art | 30% |
| 4. Playtest + iterate | 3–5 testers, change layout, repeat | 25% |
| 5. Art pass | Tiles/meshes, lighting, decor layers | 20% |
| 6. Polish | Audio zones, particles, secrets, camera tweaks | 15% |

Store level metadata (name, par time, music, required abilities) in a `Resource` per level, and a level list Resource for ordering ([[Save Systems and Settings Menus]] for unlock state).

## Decision guide

| If | Then |
|---|---|
| Small 2D game, one dev | Godot TileMapLayer or Unity Tilemap directly |
| Many entity types with properties, world map | LDtk + importer |
| Isometric/hex, or you already know Tiled | Tiled + YATI/SuperTiled2Unity |
| 3D modular dungeon | GridMap (Godot) or ProBuilder + prefabs (Unity) |
| 3D unique spaces | CSG/ProBuilder greybox → art meshes |
| Endless or roguelike | [[Procedural Generation Recipes]] with hand-made room templates painted in the tile editor |
| Destructible terrain | Runtime `erase_cell` + terrain reconnect, or Unity `SetTiles` with Rule Tiles |

## Worked example

**Goal:** add an **Arena Pack** to Orb Rush ([[Build a Small Game Start to Finish in Godot]]): five hand-authored arenas painted with `TileMapLayer`s, each with wall tiles, a **sludge** floor that slows the player, a **marker** layer for the player start and allowed orb/enemy spawn cells, and a `Resource` per arena with its name and unlock score. It reuses sections 1 (TileSet, custom data, markers), 5 (teach–test–twist) and 6 (beat sheet). The procedural pillars from [[Procedural Generation Recipes]] stay for the endless mode; the pack is the hand-made counterpart.

### TileSet (shared `res://levels/arena_tiles.tres`, 40×40 px tiles)

| Tile | Physics layer 0 (`World`, layer 1) | Custom data |
|---|---|---|
| Wall | Full square | `surface = "wall"` |
| Floor | — | `surface = "floor"`, `speed_mult = 1.0` |
| Sludge | — | `surface = "sludge"`, `speed_mult = 0.55` |
| Marker: player start | — | `spawn = "player"` |
| Marker: orb zone | — | `spawn = "orb"` |
| Marker: enemy gate | — | `spawn = "enemy"` |

Custom data layers on the TileSet: `surface` (String), `speed_mult` (float, default 1.0), `spawn` (String). Each arena scene has three `TileMapLayer`s: `Floor`, `Walls`, `Markers` (hidden at runtime).

### Beat sheet for the five arenas

| Arena | Beat | Idea |
|---|---|---|
| 1 Open Field | Teach | The original empty arena; unlocked from the start |
| 2 Puddles | Teach the new idea | Small sludge patches away from orb zones: players learn sludge is slow |
| 3 Moat | Test | Orb zones on islands surrounded by sludge: risk vs reward |
| 4 Gates | Twist | Enemies only enter from four gates, so the player can read the flow |
| 5 Labyrinth | Exam | Wall corridors plus sludge; highest unlock score |

### Arena data and loader

Not run — check before use.

```gdscript
# scripts/arena_data.gd
class_name ArenaData
extends Resource
@export var id: StringName
@export var display_name: String
@export var scene: PackedScene
@export var unlock_score := 0
@export var music: AudioStream
```

Not run — check before use.

```gdscript
# scripts/arena.gd  (root of each arena scene: Node2D with Floor, Walls, Markers TileMapLayers)
extends Node2D
@onready var floor_layer: TileMapLayer = $Floor
@onready var markers: TileMapLayer = $Markers
var player_start := Vector2.ZERO
var orb_cells: Array[Vector2] = []
var enemy_cells: Array[Vector2] = []

func _ready() -> void:
	markers.visible = false
	for cell in markers.get_used_cells():
		var data := markers.get_cell_tile_data(cell)
		if data == null: continue
		var world := markers.to_global(markers.map_to_local(cell))
		match String(data.get_custom_data("spawn")):
			"player": player_start = world
			"orb": orb_cells.append(world)
			"enemy": enemy_cells.append(world)
			_: push_warning("arena %s: unknown marker at %s" % [name, cell])
	if orb_cells.is_empty() or enemy_cells.is_empty():
		push_error("arena %s needs orb and enemy markers" % name)

func speed_mult_at(world_pos: Vector2) -> float:
	var cell := floor_layer.local_to_map(floor_layer.to_local(world_pos))
	var data := floor_layer.get_cell_tile_data(cell)
	return 1.0 if data == null else float(data.get_custom_data("speed_mult"))

func random_orb_point(rng: RandomNumberGenerator) -> Vector2:
	var c := orb_cells[rng.randi_range(0, orb_cells.size() - 1)]
	return c + Vector2(rng.randf_range(-14, 14), rng.randf_range(-14, 14))   # jitter inside the 40 px cell

func random_enemy_point(rng: RandomNumberGenerator, avoid: Vector2, min_dist: float) -> Vector2:
	for i in 8:
		var c := enemy_cells[rng.randi_range(0, enemy_cells.size() - 1)]
		if c.distance_to(avoid) > min_dist: return c
	return enemy_cells[0]
```

### Wiring it into the game

- `main.gd` instances `Game.current_arena.scene` as the first child, moves the player to `arena.player_start`, and passes the arena to the spawner.
- In `spawner.gd`, replace `_random_point()` calls with `arena.random_orb_point(rng)` and `arena.random_enemy_point(rng, player.global_position, 220.0)`.
- In `player.gd`, multiply the target speed: `velocity = velocity.move_toward(input * max_speed * arena.speed_mult_at(global_position), accel * delta)`. Read the tile **under the player's centre**, once per tick; it is a dictionary lookup, cheap enough.
- Footstep or "squelch" sounds can use `surface` the same way ([[Audio in Games]]).
- Unlocks: show the arena list from an `Array[ArenaData]` resource; an arena is selectable if `Saves.high_score >= unlock_score` ([[Save Systems and Settings Menus]]).

### Validate every arena automatically

A tool script catches broken arenas before players do: every orb marker must be reachable from the player start without crossing walls.

Not run — check before use.

```gdscript
# tools/check_arenas.gd  (run with: godot --headless --script res://tools/check_arenas.gd)
extends SceneTree

func _init() -> void:
	var failures := 0
	for path in ["res://levels/arena_1.tscn", "res://levels/arena_2.tscn", "res://levels/arena_3.tscn",
			"res://levels/arena_4.tscn", "res://levels/arena_5.tscn"]:
		var arena: Node2D = load(path).instantiate()
		var walls: TileMapLayer = arena.get_node("Walls")
		var markers: TileMapLayer = arena.get_node("Markers")
		var start := Vector2i(-9999, -9999)
		var orbs: Array[Vector2i] = []
		for c in markers.get_used_cells():
			var s := String(markers.get_cell_tile_data(c).get_custom_data("spawn"))
			if s == "player": start = c
			elif s == "orb": orbs.append(c)
		var seen := {start: true}
		var queue: Array[Vector2i] = [start]
		var rect := walls.get_used_rect()
		while not queue.is_empty():
			var cur: Vector2i = queue.pop_back()
			for n in walls.get_surrounding_cells(cur):
				if seen.has(n) or not rect.has_point(n) or walls.get_cell_source_id(n) != -1: continue
				seen[n] = true; queue.append(n)
		for o in orbs:
			if not seen.has(o):
				printerr("%s: orb marker %s unreachable" % [path, o]); failures += 1
		arena.free()
	print("arena check: %d failures" % failures)
	quit(1 if failures > 0 else 0)
```

Add it to CI next to the export step ([[Game Testing and QA]]); a non-zero exit code fails the build.

**Check it works:** in Arena 3, standing in sludge should visibly slow the player (55% speed), orbs only appear on islands, enemies never spawn within 220 px of the player, and the check script prints `0 failures`. Paint a wall ring around one orb marker and the script should fail with that marker's cell.


## What great looks like (level quality bar)

- [ ] **Metrics respected**: every gap, ledge and corridor comes from the metrics gym; nothing requires a pixel-perfect jump unless it's a marked optional challenge.
- [ ] **One new idea per level/section**, introduced safely before it can kill (teach → test → twist → finish).
- [ ] **Fair failure**: checkpoints within the spacing targets below; retry in under 2 s; no off-screen hazards; every death has a visible cause.
- [ ] **Orientation**: a landmark visible from most of the level; players in playtests can point to where they're going.
- [ ] **Fail rates in target bands** (table below) measured with at least 5 fresh testers or telemetry.
- [ ] **No soft-locks**: automated flood-fill/path validation passes ([[Procedural Generation Recipes]] section 9 works for hand-made levels too).
- [ ] **Readable at a glance**: hazards, platforms and background distinguishable in greyscale and at Steam Deck size.
- [ ] **Death heatmap reviewed** (logger below) and spikes either intended or fixed.
- [ ] **Pacing graph** drawn: intensity per room shows peaks followed by calm rooms.

## Difficulty design with numbers

Difficulty is the gap between what the game asks and what the player can do *right now*. Players stay engaged in the "flow channel" where challenge rises roughly as fast as skill. The numbers below are practitioner starting points; tune with playtests.

### Target fail rates per level or encounter

| Content | First-attempt success target | Notes |
|---|---|---|
| Tutorial / teach beats | 90–100% | Failing here teaches nothing; make it impossible or harmless to fail |
| Early levels (first hour) | 70–90% | Deaths should feel like the player's mistake |
| Mid-game core content | 50–70% | The main band for action and puzzle games |
| Boss / exam beats | 20–50% first try, 90%+ by the 5th try | Players must see visible progress across attempts |
| Optional challenge content | 5–30% | Mark it as optional (side path, visible reward, different colour) |
| Precision platformers (Celeste-like) | Much lower per screen, but screens are short (5–30 s) and retries are instant | Short loops make high death counts fun |

### Checkpoint and retry spacing

| Game type | Max time lost on death | Retry time |
|---|---|---|
| Precision platformer | 5–30 s (per screen) | ≤ 0.5–1 s |
| Action-adventure / metroidvania | 1–3 min | ≤ 2–3 s, skippable death animation |
| Roguelite run | Whole run, by design | Back in a new run in ≤ 10 s |
| Puzzle level | Undo/restart within the level | Instant undo, restart ≤ 1 s |
| Narrative/exploration | Rarely fails; autosave every ~2–5 min | — |

### Curve shapes

- **Sawtooth (recommended)**: each level/world ramps up, then the next one starts a little lower than the last peak but higher than the last start. Players feel mastery at each reset.
- **Straight ramp**: easy to build, tiring to play; players quit at the first wall.
- **Spikes**: single big jumps (a boss) are fine if the run-up teaches the needed skill and checkpoints are close.

Rough level-to-level budget: raise one difficulty dimension at a time (speed, density, precision, number of simultaneous threats, time pressure, reading complexity) by about 10–20% per step, and never raise two at once on a new mechanic.

### Platformer feel numbers that change perceived difficulty

| Helper | Typical value | Effect |
|---|---|---|
| Coyote time | 0.08–0.15 s (5–9 frames at 60 fps) | Late jumps off ledges still work |
| Jump buffer | 0.10–0.15 s | Early presses before landing still jump |
| Corner correction | 4–8 px nudge | Head bumps on corners don't stop jumps |
| Variable jump height | Cut upward velocity by 40–60% on release | Precise short hops |
| Hazard hitboxes | 70–85% of the sprite | Near misses feel like skill |
| Ledge forgiveness on landing | 2–4 px | Landing on edges counts |

Implementations live in [[Physics and Collision Basics]] section 8.

### Difficulty options and dynamic difficulty

| Approach | Example pattern | Rules |
|---|---|---|
| Difficulty modes (Easy/Normal/Hard) | Most games | Describe what changes ("enemies deal 50% damage"), allow changing any time without penalty in single-player |
| Assist toggles | Celeste's assist mode (game speed, invincibility, infinite stamina) | Granular, no shame messaging; accessibility, not cheating ([[Accessibility Checklist]]) |
| Hidden dynamic difficulty | Rubber-banding in racers; more ammo/health drops after repeated deaths | Change *resources and spacing*, not visible enemy stats; never punish a player for playing well |
| Offer-based | "Having trouble? Turn on assist" after N deaths in one spot | Offer once per area, easy to dismiss |

A simple, honest dynamic rule: after 3 deaths at the same checkpoint, spawn one extra health pickup before the hard part; after 6, offer the assist option. Log when it triggers so you find bad spikes.

## Death heatmap logger (Godot 4.7)

Not run — check before use.

```gdscript
# death_log.gd - autoload "DeathLog"; local-only, opt-in if you ever upload it
extends Node

const PATH := "user://deaths.csv"

func record(level_id: StringName, pos: Vector2, cause: StringName) -> void:
	var new_file := not FileAccess.file_exists(PATH)
	var f := FileAccess.open(PATH, FileAccess.READ_WRITE if not new_file else FileAccess.WRITE)
	if f == null:
		return
	f.seek_end()
	if new_file:
		f.store_line("time,level,x,y,cause,build")
	f.store_line("%d,%s,%d,%d,%s,%s" % [Time.get_unix_time_from_system(), level_id, pos.x, pos.y, cause,
		ProjectSettings.get_setting("application/config/version", "dev")])
```

```gdscript
# death_heatmap.gd - Node2D added to a level in a debug build to draw the CSV
extends Node2D

@export var level_id: StringName
@export var cell := 32.0
var _counts: Dictionary = {}

func _ready() -> void:
	if not OS.is_debug_build() or not FileAccess.file_exists("user://deaths.csv"):
		return
	var f := FileAccess.open("user://deaths.csv", FileAccess.READ)
	f.get_line()                                         # header
	while not f.eof_reached():
		var cols := f.get_line().split(",")
		if cols.size() < 5 or StringName(cols[1]) != level_id:
			continue
		var key := Vector2i(floori(float(cols[2]) / cell), floori(float(cols[3]) / cell))
		_counts[key] = _counts.get(key, 0) + 1
	queue_redraw()

func _draw() -> void:
	var max_count := 1
	for c in _counts.values(): max_count = maxi(max_count, c)
	for key in _counts:
		var t: float = float(_counts[key]) / max_count
		draw_rect(Rect2(Vector2(key) * cell, Vector2(cell, cell)), Color(1, 0, 0, 0.15 + 0.6 * t))
```

Collect CSVs from playtesters (ask them to send the file, or add an in-game "send feedback" zip as in [[Game Testing and QA]] section 9). A cluster of deaths at a spot you didn't intend as hard means a readability or metrics problem, not a skill problem.

## Second worked example: level curve for a mobile puzzle game (Unity 6)

**Goal:** 60 hand-made levels for a mobile sliding-block puzzle game, with a smooth curve, measured drop-off, and the ability to re-tune levels without a store update. Different from platformers: levels are short, there's no physical skill, and the main risk is a **difficulty spike that makes players uninstall**.

**Level data as ScriptableObjects (with remote overrides)**

Not run — check before use.

```csharp
// LevelDef.cs
using UnityEngine;

[CreateAssetMenu(menuName = "Puzzle/Level")]
public class LevelDef : ScriptableObject
{
    public string id;                 // stable: "w1_l07" — never reuse after release
    [TextArea(5, 12)] public string layout;   // rows of characters, e.g. "#..B..#"
    public int parMoves;              // moves for 3 stars
    public int designedDifficulty;    // 1–10, set by the designer
    public bool introducesMechanic;   // teach levels must be easy
}
```

```csharp
// LevelAnalytics.cs - events for the level funnel (send through your analytics SDK, with consent)
public static class LevelAnalytics
{
    public static void Start(string id, int attempt) => Send("level_start", id, attempt, 0, 0f);
    public static void Complete(string id, int attempt, int moves, float seconds) => Send("level_complete", id, attempt, moves, seconds);
    public static void Fail(string id, int attempt, int moves, float seconds) => Send("level_fail", id, attempt, moves, seconds);
    public static void Quit(string id, int attempt, float seconds) => Send("level_quit", id, attempt, 0, seconds);

    static void Send(string evt, string id, int attempt, int moves, float seconds)
    {
        // Analytics.Track(evt, new { id, attempt, moves, seconds, build = UnityEngine.Application.version });
        UnityEngine.Debug.Log($"{evt} {id} attempt={attempt} moves={moves} t={seconds:F1}");
    }
}
```

**Curve plan (designed difficulty 1–10)**

| Levels | Designed difficulty | Pattern |
|---|---|---|
| 1–5 | 1–2 | One mechanic each, no fail state possible in 1–3 |
| 6–15 | 2–4 | Sawtooth: every 5th level is a "breather" one point easier |
| 16 | 2 | Teach level for mechanic #2 (ice blocks) |
| 17–30 | 3–6 | Combine mechanics #1 and #2 |
| 31 | 3 | Teach mechanic #3 |
| 32–60 | 4–8, with exams at 40, 50, 60 | Exams at most +2 over the previous peak |

**Targets from the funnel:** level-to-level drop-off ≤ 2–4% in the first 20 levels (higher drop-off marks a spike or a bug); median attempts per level ≤ 2 for levels 1–20 and ≤ 4 later; average time per level 30–120 s. If level 23 shows 15% quits, swap it with an easier level or split it in two. Remote config lets you reorder levels (by `id`) without shipping a build, which is why IDs must be stable and progress saved by ID, not index.

**Edge cases:** reordering levels must not re-lock levels players already beat; star ratings tied to `parMoves` must be recalculated if a level changes (store best moves, compute stars on display). **Check it works:** a simulated solver (BFS over block states) verifies every level is solvable and that `parMoves` equals the optimal solution; run it in CI over all 60 `LevelDef`s ([[Game Testing and QA]]).

## Common AI mistakes with levels and difficulty

| Mistake | Fix |
|---|---|
| Uses the deprecated `TileMap` node with layers | `TileMapLayer` nodes sharing one `TileSet` (Godot 4.3+) |
| Generates levels without using the player's real movement metrics | Build the metrics gym first; derive gaps from jump maths |
| Raises speed, enemy count and precision together | Change one dimension per step, 10–20% at a time |
| Places checkpoints by distance, not by time-to-reach | Space by time lost on death (table above) |
| "Hard mode" = more enemy HP only | Change patterns, spacing and resources, not just numbers |
| Hidden dynamic difficulty that also lowers rewards | Help struggling players without punishing skilled ones |
| No validation of hand-made levels | Flood fill/solver in CI; death heatmaps from playtests |
| Puzzle levels saved by index | Stable IDs for progress, stars and analytics |
| Tutorial text walls instead of level teaching | Teach with safe level layout and a single prompt |

## Pitfalls
- **Using the deprecated `TileMap` node** from old tutorials; it still works but new features land on `TileMapLayer`.
- **Seams snag characters**: tiny gaps between tile collision polygons catch capsules. Godot: use full-square collision and rectangle/capsule shapes; Unity: CompositeCollider2D.
- **Texture bleeding** (lines between tiles when the camera moves): add 1–2 px padding/extrusion in the atlas, disable filtering for pixel art (Nearest), snap camera to pixels.
- **One giant TileMapLayer** for a whole world: split by room/chunk, load what's near ([[Performance and Profiling in Engines]]).
- **Editing the importer's generated scene**: changes vanish on re-import.
- **Art before metrics**: beautiful levels with impossible jumps.
- **Testing your own levels only**: you know the route; strangers don't.
- **Tutorial text walls**: teach through layout instead.

## Checklist
- [ ] TileSet saved as a shared `.tres`; physics, custom data and terrains set.
- [ ] Metrics gym exists and matches current physics values.
- [ ] Each level has a beat sheet and a landmark.
- [ ] Spawn markers resolve with no warnings.
- [ ] Camera limits set per level/room.
- [ ] Level playtested by at least 3 people who aren't you.
- [ ] Death positions logged and reviewed.

## Quick reference (Godot `TileMapLayer`)

| Call | Does |
|---|---|
| `set_cell(coords, source_id, atlas_coords, alternative)` | Place a tile (`source_id = -1` erases) |
| `erase_cell(coords)` | Remove a tile |
| `get_cell_source_id(coords)` | -1 if empty |
| `get_cell_atlas_coords(coords)` | Which tile in the atlas |
| `get_cell_tile_data(coords)` | `TileData` for custom data, or null |
| `local_to_map(pos)` / `map_to_local(cell)` | Convert positions (local space; use `to_local`/`to_global`) |
| `get_used_cells()` / `get_used_rect()` | All painted cells / bounding rect |
| `get_surrounding_cells(cell)` | Neighbours (works for hex/iso too) |
| `set_cells_terrain_connect(cells, set, terrain, ignore_empty)` | Paint with autotiling |
| `notify_runtime_tile_data_update()` + `_use_tile_data_runtime_update` / `_tile_data_runtime_update` | Change per-cell tile data at runtime |

## FAQ

**`TileMap` or `TileMapLayer` in Godot 4.6/4.7?** `TileMapLayer`, one node per layer sharing one `TileSet`. `TileMap` is deprecated since 4.3; convert old scenes with the extract-layers option (section 1).

**Where should per-tile gameplay data live?** In TileSet **custom data layers** (`hazard`, `surface`, `speed_mult`), read with `get_cell_tile_data(cell).get_custom_data("name")`. Not in parallel dictionaries keyed by atlas coords.

**Engine tile editor, LDtk or Tiled?** The engine editor for small games; LDtk when you have many entity types with fields or a world map; Tiled for iso/hex or existing Tiled content (section 3).

**How do I stop characters snagging on tile seams?** Full-square collision polygons and a capsule/circle player in Godot; `CompositeCollider2D` on Unity tilemaps (pitfalls).

**Why are there thin lines between my tiles when the camera moves?** Texture bleeding: add 1–2 px extrusion in the atlas, use Nearest filtering for pixel art and snap the camera to whole pixels.

**How big should a 2D tile be?** Pick it from the character: common sizes are 16×16 or 32×32 for pixel art and 64×64 for HD art; the player is usually 1–2 tiles tall. Orb Rush uses 40 px to match its 1280×720 arena (32×18 cells).

**Can I generate levels and still use autotiling?** Yes: write cells first, then call `set_cells_terrain_connect()` once over the whole region; it is slow per call (section 1).

**How do I know a level is good?** Watch 3–5 people play it without explaining anything, log death and hesitation points, and check it against the beat sheet (sections 5 and 6).

**How hard should my game be?** Aim for the fail-rate bands above for the main content, offer assist options for accessibility, and put real difficulty in optional content. Then check playtest data rather than your own skill, because developers are always better at their game than players.

**Should I use dynamic difficulty?** Light, resource-based help after repeated deaths is widely accepted; secretly nerfing enemies or boosting them for good players tends to feel unfair when noticed. Be transparent where possible (offer, don't impose).

**How many checkpoints is too many?** In action games, if players never lose more than 1–3 minutes, you're fine; more frequent checkpoints rarely hurt except in roguelites and survival games, where loss is the point.

## Unverified / changes fast
- Godot editor menu wording for extracting TileMap layers and baking CSG.
- Unity 6 `TilemapCollider2D` composite setting name and version.
- LDtk JSON field names used in the loader; LDtk and Tiled importer plugin names, versions and maintenance status.
- LDtk licence.
- The "teach, test, twist" attribution to Nintendo is a widely repeated design-community description, not an official Nintendo statement.

- Fail-rate bands, drop-off targets and checkpoint spacing are practitioner rules of thumb that vary by genre and audience.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — GDQuest Open RPG (Godot tile-based RPG structure), Pixelorama (a Godot-built pixel art/tile tool) and Celeste for hand-made platformer rooms.
- [[Algorithms for Games - Movement, Space and AI]] — BFS/flood fill, A* and jump point search over tile grids.
- [[Talks, Courses and Channels Worth Your Time]] — GDC level design and game feel talks listed there.
- [[Reading List - Books for App and Game Developers]] — "The Art of Game Design" (Schell) for the lenses behind sections 5 and 6.
- Godot "Using TileMaps" — https://docs.godotengine.org/en/stable/tutorials/2d/using_tilemaps.html
- LDtk — https://ldtk.io/
- Tiled — https://www.mapeditor.org/

- Game Maker's Toolkit (YouTube) videos on difficulty, assist modes and level design — see [[Talks, Courses and Channels Worth Your Time]].

## Sources
- https://docs.godotengine.org/en/stable/tutorials/2d/using_tilemaps.html and https://docs.godotengine.org/en/stable/tutorials/2d/using_tilesets.html (TileMapLayer, TileSet, terrains; from memory of docs, **unverified** current text)
- https://docs.godotengine.org/en/stable/classes/class_tilemaplayer.html (API names; from memory, **unverified**)
- https://ldtk.io/ and https://ldtk.io/json/ (LDtk features and JSON; from memory, **unverified**)
- https://www.mapeditor.org/ (Tiled; from memory, **unverified**)
- https://docs.unity3d.com/Manual/tilemaps/tilemaps-landing.html and https://docs.unity3d.com/Packages/com.unity.2d.tilemap.extras@latest (Unity Tilemap, Rule Tiles; from memory, **unverified**)

- Celeste's assist mode as a public example of granular assist options (game documentation and widely discussed design talks).
- Flow-channel model of challenge vs skill (Csikszentmihalyi; as applied in game design literature, see [[Reading List - Books for App and Game Developers]]).

## Related
- [[Turn-Based Tactics Combat Walkthrough in Godot and Unity]]
- [[Procedural Generation Recipes]] · [[Physics and Collision Basics]] · [[Camera Systems]]
- [[Game Testing and QA]] · [[Game Input and Readability]] · [[Free Game Assets & Licences]]
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Save Systems and Settings Menus]]
- [[Game Engines & Gamedev MOC]]
