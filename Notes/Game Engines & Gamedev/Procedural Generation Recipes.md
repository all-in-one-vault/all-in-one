---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, procgen]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Procedural generation recipes with code: seeds and RNG streams, noise terrain, caves, BSP dungeons, Spelunky-style room templates, an Isaac-style floor-plan generator, Poisson-disk scatter, loot tables and shuffle bags, validation, wave function collapse, chunks and threads, run pacing numbers for roguelites, a .NET seed-farm CLI that stress-tests generators, a quality bar and common AI mistakes."
use-when: ["generating levels, dungeons, caves or terrain", "making daily-seed or shareable-seed runs reproducible", "scattering trees, rocks or enemies naturally", "building loot tables and fair randomness", "checking that a generated level is actually playable"]
stack: [godot, unity, csharp, gdscript]
level: intermediate
verified: 2026-11-28
---

# Procedural Generation Recipes

Procedural generation (procgen) turns a few rules plus a seed into lots of content. Done well it multiplies replayability (roguelites, survival, sims); done badly it produces samey mush and doubles your bug surface. These are the recipes that cover most indie needs, simplest first. Maths background: [[Game Maths Essentials]]; randomness patterns: [[Game Programming Patterns]]; AI that walks the result: [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]].

> [!summary] TL;DR
> - **Everything from a seed**, with **separate RNG streams** per system (layout, loot, enemies, cosmetics) so changes in one don't reshuffle the others; show the seed to players.
> - Caves: **random walk** or **cellular automata** (4-5 rule, 4–5 passes). Dungeons: **BSP** or **rooms + corridors**. Platformers: **hand-made room templates stitched procedurally** (Spelunky-style) beat pure noise.
> - Terrain: **noise + fBm** for height, a second noise for moisture → biome table.
> - Scatter with **Poisson-disk sampling**; drop loot with **weighted tables** and **shuffle bags** for fairness.
> - **Validate every level** (flood fill: start can reach exit) and regenerate on failure; generate on a **worker thread** in chunks.

## Use this note when
- You want replayable runs or infinite worlds.
- You need a dungeon/cave/terrain generator today.
- Generated levels feel random but boring, or are sometimes unwinnable.
- Read instead: [[Scope Control and Game Jams]] (procgen is a known scope bomb), [[Shaders and VFX Basics]] (noise on the GPU), [[Performance and Profiling in Engines]] (threads and budgets).

## 1. Seeds and RNG streams

Not run — check before use.

```gdscript
# run_seed.gd  (autoload "RunSeed")
extends Node
var seed_value: int
var layout := RandomNumberGenerator.new()
var loot := RandomNumberGenerator.new()
var enemies := RandomNumberGenerator.new()
var cosmetic := RandomNumberGenerator.new()   # particles, idle anims: never affects gameplay

func start(s: int = -1) -> void:
	seed_value = s if s >= 0 else randi()
	layout.seed = hash([seed_value, "layout"])
	loot.seed = hash([seed_value, "loot"])
	enemies.seed = hash([seed_value, "enemies"])
	cosmetic.seed = hash([seed_value, "cosmetic"])

func daily_seed() -> int:
	var d := Time.get_date_dict_from_system(true)          # UTC so everyone shares the same day
	return hash("%04d-%02d-%02d" % [d.year, d.month, d.day])
```

Rules:
- Never call the global `randf()`/`Random.Range` in generation code; always use the stream.
- Generate in a **fixed order** (iterate arrays, not dictionaries/hash sets whose order can change).
- Hashing (`hash()` in Godot) can differ between engine versions; if seeds must survive updates (shared seeds, leaderboards), use your own hash such as the xorshift in [[Game Programming Patterns]] or FNV-1a. **Unverified** whether Godot guarantees `hash()` stability across 4.x.
- Store the generator version with the seed (`v3:123456`) so old seeds can be reproduced or rejected.

## 2. Noise and terrain

Noise gives smooth randomness: nearby inputs give similar outputs. **fBm** (fractal Brownian motion) stacks octaves for natural detail.

Not run — check before use.

```gdscript
# terrain_gen.gd  fills a TileMapLayer with biomes from height + moisture noise
extends Node
@export var tiles: TileMapLayer
@export var size := Vector2i(200, 120)
@export var source_id := 0
# atlas coords per biome in your TileSet (placeholders)
const WATER := Vector2i(0, 0); const SAND := Vector2i(1, 0); const GRASS := Vector2i(2, 0)
const FOREST := Vector2i(3, 0); const ROCK := Vector2i(4, 0); const SNOW := Vector2i(5, 0); const DESERT := Vector2i(6, 0)

func generate(seed_value: int) -> void:
	var height := FastNoiseLite.new()
	height.seed = seed_value
	height.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	height.frequency = 0.02
	height.fractal_type = FastNoiseLite.FRACTAL_FBM
	height.fractal_octaves = 5
	height.fractal_lacunarity = 2.0
	height.fractal_gain = 0.5
	var moist := FastNoiseLite.new()
	moist.seed = seed_value + 1013
	moist.frequency = 0.01
	for y in size.y:
		for x in size.x:
			var h := (height.get_noise_2d(x, y) + 1.0) * 0.5      # -1..1 -> 0..1
			# island falloff: lower the edges so the map is surrounded by water
			var d := Vector2(x, y).distance_to(Vector2(size) / 2.0) / (minf(size.x, size.y) / 2.0)
			h -= pow(d, 3.0) * 0.6
			var m := (moist.get_noise_2d(x, y) + 1.0) * 0.5
			tiles.set_cell(Vector2i(x, y), source_id, _biome(h, m))

func _biome(h: float, m: float) -> Vector2i:
	if h < 0.30: return WATER
	if h < 0.35: return SAND
	if h > 0.80: return SNOW
	if h > 0.68: return ROCK
	if m < 0.35: return DESERT
	if m > 0.60: return FOREST
	return GRASS
```

Tuning knobs: **frequency** (feature size), **octaves** (detail, 3–6), **gain/persistence** (roughness), **lacunarity** (frequency step, ~2). Domain warping (offset the input by another noise) makes coastlines and rivers look less blobby. Unity: `Mathf.PerlinNoise(x, y)` (0..1, no seed: add a seed-based offset) or a library such as FastNoiseLite C# (single-file, MIT).

Not run — check before use.

```csharp
// fBm on top of Unity's Perlin noise with a seeded offset
static float Fbm(float x, float y, int octaves, float freq, float gain, Vector2 offset)
{
    float sum = 0, amp = 1, norm = 0;
    for (int i = 0; i < octaves; i++)
    {
        sum += amp * Mathf.PerlinNoise(x * freq + offset.x, y * freq + offset.y);
        norm += amp; amp *= gain; freq *= 2f;
    }
    return sum / norm;   // 0..1
}
// offset = new Vector2(rng.Range(0, 100000), rng.Range(0, 100000));
```

## 3. Caves: random walk ("drunkard's walk")

Not run — check before use.

```csharp
// Carve floor tiles by walking randomly until a target fraction is open
public static bool[,] RandomWalkCave(int w, int h, float fill, System.Random rng)
{
    var floor = new bool[w, h];
    int x = w / 2, y = h / 2, carved = 0, target = (int)(w * h * fill);
    var dirs = new (int, int)[] { (1, 0), (-1, 0), (0, 1), (0, -1) };
    while (carved < target)
    {
        if (!floor[x, y]) { floor[x, y] = true; carved++; }
        var (dx, dy) = dirs[rng.Next(4)];
        x = System.Math.Clamp(x + dx, 1, w - 2);   // keep a solid border
        y = System.Math.Clamp(y + dy, 1, h - 2);
    }
    return floor;   // always connected, because it is one continuous walk
}
```

Variants: several walkers, bias the walk toward a goal, carve 2×2 brushes for wider tunnels.

## 4. Caves: cellular automata

Not run — check before use.

```gdscript
# cave_ca.gd  returns a 2D array of bools (true = wall)
func cave(w: int, h: int, rng: RandomNumberGenerator, fill := 0.46, passes := 5) -> Array:
	var g := []
	for x in w:
		g.append([])
		for y in h:
			var edge := x == 0 or y == 0 or x == w - 1 or y == h - 1
			g[x].append(edge or rng.randf() < fill)
	for p in passes:
		var n := []
		for x in w:
			n.append([])
			for y in h:
				var walls := 0
				for dx in range(-1, 2):
					for dy in range(-1, 2):
						if dx == 0 and dy == 0: continue
						var nx := x + dx
						var ny := y + dy
						if nx < 0 or ny < 0 or nx >= w or ny >= h or g[nx][ny]:
							walls += 1
				# 4-5 rule: become wall with 5+ wall neighbours, floor with 3 or fewer, else keep
				n[x].append(true if walls >= 5 else (false if walls <= 3 else g[x][y]))
		g = n
	return g
```

Cellular automata produce several disconnected caverns: keep the largest region (flood fill, section 9) or connect regions with tunnels.

## 5. Dungeons: BSP and rooms + corridors

**Rooms + corridors** (simple): try N random rectangles, reject overlaps (with a 1-tile margin), sort by x or use a minimum spanning tree over room centres, connect each pair with an L-shaped corridor, then add a few extra connections for loops (loops make dungeons less tedious).

**BSP** (more structured): split the map rectangle recursively into two, alternating or by aspect ratio, until leaves are small; put a room in each leaf; connect sibling rooms up the tree.

Not run — check before use.

```csharp
public sealed class BspNode
{
    public RectInt Area; public BspNode A, B; public RectInt? Room;

    public void Split(System.Random rng, int minSize)
    {
        bool splitH = Area.width < Area.height || (Area.width == Area.height && rng.Next(2) == 0);
        int max = (splitH ? Area.height : Area.width) - minSize;
        if (max <= minSize) return;                                  // too small: leaf
        int cut = rng.Next(minSize, max);
        if (splitH)
        {
            A = new BspNode { Area = new RectInt(Area.x, Area.y, Area.width, cut) };
            B = new BspNode { Area = new RectInt(Area.x, Area.y + cut, Area.width, Area.height - cut) };
        }
        else
        {
            A = new BspNode { Area = new RectInt(Area.x, Area.y, cut, Area.height) };
            B = new BspNode { Area = new RectInt(Area.x + cut, Area.y, Area.width - cut, Area.height) };
        }
        A.Split(rng, minSize); B.Split(rng, minSize);
    }

    public void MakeRooms(System.Random rng, List<RectInt> rooms, List<(Vector2Int, Vector2Int)> links)
    {
        if (A == null)
        {
            int w = rng.Next(4, Area.width - 1), h = rng.Next(4, Area.height - 1);
            int x = Area.x + rng.Next(1, Area.width - w), y = Area.y + rng.Next(1, Area.height - h);
            Room = new RectInt(x, y, w, h); rooms.Add(Room.Value); return;
        }
        A.MakeRooms(rng, rooms, links); B.MakeRooms(rng, rooms, links);
        links.Add((A.AnyRoomCentre(), B.AnyRoomCentre()));            // corridor between the halves
    }

    Vector2Int AnyRoomCentre() => Room.HasValue
        ? Vector2Int.RoundToInt(Room.Value.center)
        : A.AnyRoomCentre();
}
// Carve rooms, then for each link carve an L corridor: horizontal to x2, then vertical to y2.
```

(`RectInt`, `Vector2Int` are Unity types; minSize ~ 8–10 tiles for small rooms.) Place the start in one leaf, the exit/boss in the room farthest by path distance (BFS), treasure in dead ends.

## 6. Room templates (Spelunky-style)

Pure algorithms make bland platformer levels. Better: hand-design many small rooms (e.g. 10×8 tiles) tagged by exits (left-right, left-right-down, etc.), then:
1. Generate a **solution path** through a 4×4 grid of room slots (random walk that moves left/right and sometimes down).
2. Fill path slots with templates whose exits match; fill the rest with any template.
3. Apply small random **chunk swaps** inside templates (obstacle blocks, optional platforms) for variety.
4. Spawn enemies/treasure on marked tiles with probabilities.

This keeps designer quality and guarantees completion. Godot: store templates as small scenes or as tile patterns (`TileMapPattern` resources) and paste with `set_pattern()`.

## 7. Scattering: Poisson-disk sampling

Uniform random scattering clumps; Poisson-disk keeps a minimum distance between points (natural-looking trees, rocks, enemy spawns).

Not run — check before use.

```csharp
// Bridson's algorithm (2D), O(n)
public static List<Vector2> Poisson(float width, float height, float radius, System.Random rng, int k = 30)
{
    float cell = radius / Mathf.Sqrt(2);
    int gw = Mathf.CeilToInt(width / cell), gh = Mathf.CeilToInt(height / cell);
    var grid = new int[gw, gh];
    for (int i = 0; i < gw; i++) for (int j = 0; j < gh; j++) grid[i, j] = -1;
    var pts = new List<Vector2>(); var active = new List<int>();

    void Add(Vector2 p) { pts.Add(p); active.Add(pts.Count - 1); grid[(int)(p.x / cell), (int)(p.y / cell)] = pts.Count - 1; }
    Add(new Vector2((float)rng.NextDouble() * width, (float)rng.NextDouble() * height));

    while (active.Count > 0)
    {
        int ai = rng.Next(active.Count); Vector2 c = pts[active[ai]]; bool found = false;
        for (int t = 0; t < k && !found; t++)
        {
            float ang = (float)(rng.NextDouble() * Mathf.PI * 2), r = radius * (1 + (float)rng.NextDouble());
            Vector2 p = c + new Vector2(Mathf.Cos(ang), Mathf.Sin(ang)) * r;
            if (p.x < 0 || p.y < 0 || p.x >= width || p.y >= height) continue;
            int gx = (int)(p.x / cell), gy = (int)(p.y / cell); bool ok = true;
            for (int x = Mathf.Max(0, gx - 2); x <= Mathf.Min(gw - 1, gx + 2) && ok; x++)
            for (int y = Mathf.Max(0, gy - 2); y <= Mathf.Min(gh - 1, gy + 2) && ok; y++)
                if (grid[x, y] >= 0 && (pts[grid[x, y]] - p).sqrMagnitude < radius * radius) ok = false;
            if (ok) { Add(p); found = true; }
        }
        if (!found) active.RemoveAt(ai);
    }
    return pts;
}
```

Combine with noise: only keep a tree point if forest-noise at that point is above a threshold → natural forests with clearings.

## 8. Loot tables and fair randomness

Not run — check before use.

```gdscript
# loot_table.gd
class_name LootTable
extends Resource
@export var entries: Array[Dictionary] = []   # [{ "id": "sword", "weight": 5 }, { "id": "potion", "weight": 30 }, ...]

func roll(rng: RandomNumberGenerator) -> StringName:
	var total := 0.0
	for e in entries: total += e.weight
	var r := rng.randf() * total
	for e in entries:
		r -= e.weight
		if r <= 0.0:
			return e.id
	return entries[-1].id

# Shuffle bag: every item appears exactly once per cycle (no long droughts)
class ShuffleBag:
	var _items: Array = []
	var _bag: Array = []
	var _rng: RandomNumberGenerator
	func _init(items: Array, rng: RandomNumberGenerator) -> void:
		_items = items; _rng = rng
	func next():
		if _bag.is_empty():
			_bag = _items.duplicate()
			# Fisher-Yates using our seeded RNG (Array.shuffle() uses the global RNG)
			for i in range(_bag.size() - 1, 0, -1):
				var j := _rng.randi_range(0, i)
				var tmp = _bag[i]; _bag[i] = _bag[j]; _bag[j] = tmp
		return _bag.pop_back()
```

**Pity timer**: increase a rare item's weight each time it fails to drop, reset on drop. If you sell randomised items for real money, read [[Dark Patterns and Ethical Monetization]] and local loot-box rules first.

## 9. Validation: flood fill and distance maps

Not run — check before use.

```csharp
// BFS distance from start over floor tiles; -1 = unreachable
public static int[,] DistanceMap(bool[,] floor, Vector2Int start)
{
    int w = floor.GetLength(0), h = floor.GetLength(1);
    var dist = new int[w, h];
    for (int x = 0; x < w; x++) for (int y = 0; y < h; y++) dist[x, y] = -1;
    var q = new Queue<Vector2Int>(); q.Enqueue(start); dist[start.x, start.y] = 0;
    var dirs = new[] { Vector2Int.up, Vector2Int.down, Vector2Int.left, Vector2Int.right };
    while (q.Count > 0)
    {
        var c = q.Dequeue();
        foreach (var d in dirs)
        {
            var n = c + d;
            if (n.x < 0 || n.y < 0 || n.x >= w || n.y >= h || !floor[n.x, n.y] || dist[n.x, n.y] >= 0) continue;
            dist[n.x, n.y] = dist[c.x, c.y] + 1; q.Enqueue(n);
        }
    }
    return dist;
}
// Uses: exit = farthest reachable tile; reject maps where floor area < X% or exit distance < Y;
// keep only the largest region; place keys before the locked door along the path.
```

Generate → validate → if invalid, try the next sub-seed (`seed + attempt`) up to N times. Log failure rates; if more than a few percent fail, fix the generator rather than relying on retries.

Platformers need more than connectivity: check jump reachability (max jump height/width from your controller, [[Physics and Collision Basics]]), or rely on templates (section 6).

## 10. Wave function collapse (simple tiled version)

WFC fills a grid so every neighbouring pair of tiles is allowed by a rule set:
1. Each cell starts with all tiles possible.
2. Pick the cell with the fewest options (lowest entropy), choose one option (weighted random).
3. **Propagate**: remove options from neighbours that are incompatible; repeat until stable.
4. If a cell has zero options, backtrack or restart with a new sub-seed.

Good for towns, interiors and decorative detail that must look locally consistent. Downsides: global structure is weak (combine with a high-level layout), and contradictions need restarts. Start from an existing implementation (several MIT ones exist for Unity and Godot, **unverified** maintenance) before writing your own.

## 11. Chunks, threads and infinite worlds

- Split the world into chunks (e.g. 32×32 tiles); generate a chunk from `hash(seed, chunkX, chunkY)` so chunks are independent and order doesn't matter.
- Generate data on a worker thread (Godot `WorkerThreadPool.add_task`, Unity Jobs/`Task.Run`), apply to tiles/nodes on the main thread in small batches per frame ([[Performance and Profiling in Engines]]).
- Save only **changes** (player-placed blocks, opened chests) per chunk, not the whole generated world ([[Save Systems and Settings Menus]]).

Not run — check before use.

```gdscript
# chunk_loader.gd  sketch: generate chunk data off-thread, apply on the main thread
extends Node
const CHUNK := 32
var _pending: Dictionary = {}       # Vector2i -> task id
var _results: Dictionary = {}       # Vector2i -> PackedInt32Array
var _mutex := Mutex.new()

func request(c: Vector2i, seed_value: int) -> void:
	if _pending.has(c): return
	_pending[c] = WorkerThreadPool.add_task(_gen.bind(c, seed_value))

func _gen(c: Vector2i, seed_value: int) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = hash([seed_value, c.x, c.y])
	var data := PackedInt32Array()
	data.resize(CHUNK * CHUNK)
	for i in data.size():
		data[i] = 1 if rng.randf() < 0.45 else 0      # placeholder: real noise/CA here
	_mutex.lock(); _results[c] = data; _mutex.unlock()

func _process(_d: float) -> void:
	_mutex.lock()
	var done := _results.duplicate()
	_results.clear()
	_mutex.unlock()
	for c in done:
		WorkerThreadPool.wait_for_task_completion(_pending[c])
		_pending.erase(c)
		_apply(c, done[c])          # set tiles here (main thread only)

func _apply(_c: Vector2i, _data: PackedInt32Array) -> void:
	pass
```

## 12. Making procgen fun, not just random

- **Hand-authored anchors** (set-piece rooms, bosses, shops) inside generated filler.
- **Pacing curves**: difficulty and reward rise across a run; place rests after hard rooms.
- **Readable variety**: a few distinct biomes/rules beat endless tiny variations.
- **Seeds as content**: daily runs, shareable seeds, seeded challenges.
- **Playtest with many seeds**: build a debug screen that generates 20 maps side by side and prints stats.

## 13. A stable string hash you control (FNV-1a)

Section 1 warns that engine hash functions may change between versions. If daily seeds or shared seeds must survive engine upgrades, hash the seed text yourself. FNV-1a (32-bit) is tiny and well known: offset basis `2166136261`, prime `16777619`.

Not run — check before use.

```gdscript
static func fnv1a_32(text: String) -> int:
	var h := 2166136261
	for b in text.to_utf8_buffer():
		h = h ^ b
		h = (h * 16777619) & 0xFFFFFFFF      # keep it 32-bit (GDScript ints are 64-bit)
	return h
```

Not run — check before use.

```csharp
public static uint Fnv1a32(string text)
{
    uint h = 2166136261u;
    foreach (byte b in System.Text.Encoding.UTF8.GetBytes(text))
    {
        h ^= b;
        h = unchecked(h * 16777619u);
    }
    return h;
}
```

Both produce the same number for the same UTF-8 text, so a Godot build and a Unity or server-side C# tool agree on a seed. Never use `string.GetHashCode()` in .NET for this: it is randomised per process on modern .NET.

## Worked example

**Goal:** give every Orb Rush run ([[Build a Small Game Start to Finish in Godot]]) a **procedurally generated arena layout**: 4–9 pillar obstacles scattered with Poisson-disk spacing, validated so the whole floor stays connected and nothing blocks the spawn area, all from the run seed so the Daily Run (see that note's worked example) gets the same layout for everyone. It uses recipes 1 (streams), 7 (Poisson), 9 (flood-fill validation) and 13 (stable hash).

Design constraints, written down first:
- Arena 1200×640 px playable, inner grid of 40 px cells (30×16 cells) for validation.
- Pillars are circles of radius 28–48 px; at least 140 px apart (Poisson radius), at least 160 px from the centre (player start).
- Every floor cell reachable from the centre cell; at least 85% of cells must remain floor.
- Up to 10 attempts with sub-seeds; if all fail, use no pillars (always safe).

Not run — check before use.

```gdscript
# scripts/arena_gen.gd  (Node2D child of Main, runs before the Spawner)
extends Node2D
const PILLAR := preload("res://scenes/pillar.tscn")   # StaticBody2D layer 1 + circle shape + Visual
@export var arena := Rect2(40, 40, 1200, 640)
@export var cell := 40.0
@export var min_spacing := 140.0
@export var safe_radius := 160.0
@export var min_floor_ratio := 0.85
var rng := RandomNumberGenerator.new()

func build(run_seed_text: String) -> void:
	for attempt in 10:
		rng.seed = fnv1a_32("%s|layout|v1|%d" % [run_seed_text, attempt])   # own stream, versioned
		var pillars := _scatter()
		if _valid(pillars):
			_spawn(pillars)
			return
	push_warning("arena_gen: no valid layout after 10 attempts, using empty arena")

func _scatter() -> Array[Dictionary]:
	var count := rng.randi_range(4, 9)
	var pts := _poisson(min_spacing, 30)
	_shuffle(pts)                            # seeded; Array.shuffle() would use the GLOBAL RNG
	var out: Array[Dictionary] = []
	for p in pts:
		if out.size() >= count: break
		if p.distance_to(arena.get_center()) < safe_radius: continue
		out.append({"pos": p, "r": rng.randf_range(28.0, 48.0)})
	return out
```

Careful: `Array.shuffle()` and `Array.pick_random()` use Godot's global random generator, not `rng`, so they would break reproducibility. `_shuffle()` is a seeded Fisher-Yates instead:

Not run — check before use.

```gdscript
func _shuffle(a: Array) -> void:
	for i in range(a.size() - 1, 0, -1):
		var j := rng.randi_range(0, i)
		var tmp = a[i]; a[i] = a[j]; a[j] = tmp
```

Bridson's Poisson-disk sampling in GDScript (same algorithm as the C# in section 7):

Not run — check before use.

```gdscript
func _poisson(radius: float, k: int) -> Array[Vector2]:
	var cs := radius / sqrt(2.0)
	var gw := int(ceil(arena.size.x / cs))
	var gh := int(ceil(arena.size.y / cs))
	var grid := []
	grid.resize(gw * gh)
	grid.fill(-1)
	var pts: Array[Vector2] = []
	var active: Array[int] = []
	var first := arena.position + Vector2(rng.randf() * arena.size.x, rng.randf() * arena.size.y)
	pts.append(first); active.append(0)
	grid[_gi(first, cs, gw)] = 0
	while not active.is_empty():
		var ai := rng.randi_range(0, active.size() - 1)
		var base := pts[active[ai]]
		var found := false
		for _t in k:
			var ang := rng.randf() * TAU
			var dist := rng.randf_range(radius, radius * 2.0)
			var c := base + Vector2.from_angle(ang) * dist
			if not arena.has_point(c) or not _far_enough(c, pts, grid, cs, gw, gh, radius):
				continue
			pts.append(c); active.append(pts.size() - 1)
			grid[_gi(c, cs, gw)] = pts.size() - 1
			found = true
			break
		if not found:
			active.remove_at(ai)
	return pts

func _gi(p: Vector2, cs: float, gw: int) -> int:
	var q := (p - arena.position) / cs
	return int(q.y) * gw + int(q.x)

func _far_enough(c: Vector2, pts: Array[Vector2], grid: Array, cs: float, gw: int, gh: int, r: float) -> bool:
	var q := Vector2i(((c - arena.position) / cs).floor())
	for y in range(maxi(q.y - 2, 0), mini(q.y + 3, gh)):
		for x in range(maxi(q.x - 2, 0), mini(q.x + 3, gw)):
			var idx: int = grid[y * gw + x]
			if idx != -1 and pts[idx].distance_squared_to(c) < r * r:
				return false
	return true
```

Validation by flood fill on the 40 px cell grid. A cell is blocked if its centre is inside a pillar grown by the player radius (12 px), because that is where the player's centre cannot go:

Not run — check before use.

```gdscript
func _valid(pillars: Array[Dictionary]) -> bool:
	var cols := int(arena.size.x / cell)
	var rows := int(arena.size.y / cell)
	var blocked := PackedByteArray(); blocked.resize(cols * rows)
	var floor_count := 0
	for y in rows:
		for x in cols:
			var c := arena.position + Vector2(x + 0.5, y + 0.5) * cell
			var b := 0
			for p in pillars:
				if c.distance_to(p.pos) < p.r + 12.0: b = 1; break
			blocked[y * cols + x] = b
			floor_count += 1 - b
	if float(floor_count) / (cols * rows) < min_floor_ratio: return false
	# BFS from the centre cell
	var start := Vector2i(cols / 2, rows / 2)
	if blocked[start.y * cols + start.x] == 1: return false
	var seen := PackedByteArray(); seen.resize(cols * rows)
	var queue: Array[Vector2i] = [start]
	seen[start.y * cols + start.x] = 1
	var reached := 1
	while not queue.is_empty():
		var cur: Vector2i = queue.pop_back()
		for d in [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]:
			var n: Vector2i = cur + d
			if n.x < 0 or n.y < 0 or n.x >= cols or n.y >= rows: continue
			var i := n.y * cols + n.x
			if blocked[i] == 1 or seen[i] == 1: continue
			seen[i] = 1; reached += 1; queue.append(n)
	return reached == floor_count           # every floor cell connected

func _spawn(pillars: Array[Dictionary]) -> void:
	for p in pillars:
		var node := PILLAR.instantiate()
		node.position = p.pos
		node.radius = p.r                    # pillar.gd sets its CircleShape2D radius and visual scale
		add_child(node)

static func fnv1a_32(text: String) -> int:
	var h := 2166136261
	for b in text.to_utf8_buffer():
		h = (h ^ b)
		h = (h * 16777619) & 0xFFFFFFFF
	return h
```

Wire-up: in `main.gd` `_ready()`, call `$ArenaGen.build(str(Game.run_seed))` before `Game.start_*()`, and make the spawner's `_random_point()` reject points within `r + 20` px of any pillar (pass the pillar list to it), otherwise orbs spawn inside pillars. Enemies steer straight at the player, so pillars also become cover: that is a real gameplay change, worth tuning the pillar count range in playtests.

**Debug screen:** add a hidden scene that calls `build()` with seeds `0..19` into 20 small `SubViewport`s and prints attempts per seed. If more than one seed in twenty needs 3+ attempts, lower `min_floor_ratio` or the maximum pillar radius rather than raising the attempt count.

**Check it works:** the same seed twice gives identical pillars (compare positions printed to two decimals); seeds 1–20 never put a pillar in the centre; no orb ever appears inside a pillar after 5 minutes of play.


## What great looks like (procgen acceptance checklist)

- [ ] **Deterministic**: the same seed and version produce the same level on every machine (test: hash the generated grid for 100 seeds and compare across platforms).
- [ ] **Always valid**: a validator (reachability, key-before-lock, minimum room count, no spawn inside walls) runs on every generation; failures regenerate with the next sub-seed and are logged.
- [ ] **Fast enough**: generation under ~100 ms for a room/floor on min spec, or done on a thread behind a transition.
- [ ] **Readable variety**: across 20 seeds, players notice different layouts *and* different decisions (routes, risk/reward), not just reshuffled tiles.
- [ ] **Authored landmarks**: hand-made set pieces (shops, bosses, treasure rooms, vistas) placed by rules, so runs have memorable moments.
- [ ] **Fair randomness**: loot and hazards use pity timers or shuffle bags where streaks would feel unfair.
- [ ] **Seed visible and shareable** in the pause menu and results screen; daily seeds derived from the date.
- [ ] **Stress tested**: thousands of seeds generated offline with statistics reviewed (second worked example).

## Isaac-style floor plan on a grid (Godot 4.7)

Rooms on a grid, grown outward from the start; dead ends become special rooms (boss furthest away, treasure and shop elsewhere). Each grid cell later gets a hand-made room template.

Not run — check before use.

```gdscript
# floor_plan.gd
class_name FloorPlan
extends RefCounted

const DIRS := [Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]

var rooms: Dictionary = {}          # Vector2i -> String type ("start", "normal", "boss", "treasure", "shop")
var rng := RandomNumberGenerator.new()

func generate(seed_value: int, target_rooms: int, max_size := Vector2i(9, 8)) -> bool:
	rng.seed = seed_value
	rooms.clear()
	var start := Vector2i(max_size.x / 2, max_size.y / 2)
	rooms[start] = "start"
	var frontier: Array[Vector2i] = [start]
	var guard := 0                            # frontier is never emptied, so cap the attempts
	while rooms.size() < target_rooms and guard < 5000:
		guard += 1
		var cell: Vector2i = frontier[rng.randi() % frontier.size()]
		var dir: Vector2i = DIRS[rng.randi() % 4]
		var next := cell + dir
		if rooms.has(next) or next.x < 0 or next.y < 0 or next.x >= max_size.x or next.y >= max_size.y:
			continue
		if _neighbour_count(next) > 1:        # avoid blobs: new rooms touch only their parent
			continue
		if rng.randf() < 0.5 and rooms.size() > 1 and cell != start:
			continue                          # sometimes skip: produces branches instead of a line
		rooms[next] = "normal"
		frontier.append(next)
	if rooms.size() < target_rooms:
		return false
	return _assign_specials(start)

func _neighbour_count(c: Vector2i) -> int:
	var n := 0
	for d in DIRS:
		if rooms.has(c + d): n += 1
	return n

func _assign_specials(start: Vector2i) -> bool:
	var dist := _bfs(start)
	var dead_ends: Array[Vector2i] = []
	for c in rooms:
		if rooms[c] == "normal" and _neighbour_count(c) == 1:
			dead_ends.append(c)
	if dead_ends.size() < 3:
		return false                          # need boss + treasure + shop
	dead_ends.sort_custom(func(a: Vector2i, b: Vector2i) -> bool: return dist[a] > dist[b])
	rooms[dead_ends[0]] = "boss"              # furthest dead end
	rooms[dead_ends[1]] = "treasure"
	rooms[dead_ends[2]] = "shop"
	return true

func _bfs(start: Vector2i) -> Dictionary:
	var dist := {start: 0}
	var queue: Array[Vector2i] = [start]
	while not queue.is_empty():
		var c: Vector2i = queue.pop_front()
		for d in DIRS:
			var n: Vector2i = c + d
			if rooms.has(n) and not dist.has(n):
				dist[n] = dist[c] + 1
				queue.append(n)
	return dist
```

```gdscript
# usage: retry with sub-seeds until valid; log failures
func build_floor(run_seed: int, floor_index: int) -> FloorPlan:
	var plan := FloorPlan.new()
	var target := 7 + floor_index * 2               # rooms grow per floor
	for attempt in 50:
		var sub_seed := hash([run_seed, floor_index, attempt])
		if plan.generate(sub_seed, target):
			return plan
	push_warning("Floor generation fell back after 50 attempts")
	return plan                                     # in practice: fall back to a hand-made layout
```

`hash()` of an Array is stable within a Godot version, but not guaranteed across versions; for daily seeds shared between players on different versions, use the FNV-1a function from section 13 instead.

## Run pacing numbers for roguelites (rules of thumb)

| Element | Typical range | Why |
|---|---|---|
| Run length (first successful run) | 20–45 min | Long enough for a build to come together, short enough for one sitting |
| Floors/biomes per run | 3–6 | Each with a mini-boss or boss |
| Rooms per floor | 7–15 (growing per floor) | Exploration without tedium |
| Meaningful choices per floor | 2–4 (item picks, route forks, shop) | Builds need decisions, not just drops |
| Healing opportunities per floor | 1–2 guaranteed | Prevents unwinnable runs from early bad luck |
| Item pool before repeats | 30–60 items for a small game | Variety across the first 10 runs |
| Pity timer for rare items | Guarantee one rare per 2–3 floors | Removes long dry streaks |

## Second worked example: a seed-farm CLI that stress-tests a generator

**Goal:** a .NET command-line tool that runs the level generator for thousands of seeds, validates each result, and prints statistics (failure rate, path lengths, room counts, generation time percentiles) so designers can see distribution problems before players do. The generator lives in a shared C# library used by the game (Unity or Godot .NET) and this CLI. CLI conventions: [[CLI Tools Build Guide]].

Not run — check before use (.NET 8+).

```csharp
// Program.cs - dotnet run -- --seeds 10000 --floor 3
using System.Diagnostics;

int seeds = ArgInt("--seeds", 10_000), floor = ArgInt("--floor", 1);
var times = new List<double>(seeds);
var pathLengths = new List<int>();
int failures = 0, fallbacks = 0;
var sw = new Stopwatch();

for (int s = 1; s <= seeds; s++)
{
    sw.Restart();
    var plan = FloorGenerator.Build(runSeed: s, floorIndex: floor, out bool usedFallback);   // shared library
    sw.Stop();
    times.Add(sw.Elapsed.TotalMilliseconds);
    if (usedFallback) fallbacks++;

    var report = FloorValidator.Check(plan);       // reachability, specials present, boss distance >= 3
    if (!report.Ok) { failures++; if (failures <= 10) Console.WriteLine($"seed {s}: {report.Reason}"); continue; }
    pathLengths.Add(report.StartToBossDistance);
}

times.Sort();
double P(double q) => times[(int)Math.Clamp(q * (times.Count - 1), 0, times.Count - 1)];
Console.WriteLine($"seeds={seeds} failures={failures} ({100.0 * failures / seeds:F2}%) fallbacks={fallbacks}");
Console.WriteLine($"gen ms p50={P(.5):F2} p95={P(.95):F2} p99={P(.99):F2} max={times[^1]:F2}");
var hist = pathLengths.GroupBy(x => x).OrderBy(g => g.Key);
foreach (var g in hist) Console.WriteLine($"boss distance {g.Key,2}: {new string('#', Math.Max(1, g.Count() * 60 / seeds))} {g.Count()}");
return failures == 0 ? 0 : 1;

int ArgInt(string name, int def)
{
    int i = Array.IndexOf(args, name);
    return i >= 0 && i + 1 < args.Length && int.TryParse(args[i + 1], out var v) ? v : def;
}
```

(`FloorGenerator` and `FloorValidator` stand for your shared generator and validator; port the GDScript above to C#, or call your Unity generator from a plain .NET class library with no `UnityEngine` dependency.)

**What to look for:** failure rate above 0% means the validator found unwinnable layouts the retry loop must catch; a boss-distance histogram bunched at the minimum means floors feel short; p99 generation time over your budget means you need threading or a cheaper algorithm. **Edge cases:** the CLI must use exactly the same RNG implementation as the game (don't mix `System.Random` and Godot's PCG in different builds); keep the generator free of engine types so it can run headless. **Check it works:** run with `--seeds 10000` in CI on every generator change and fail the build on any validation failure.

## Common AI mistakes with procedural generation

| Mistake | Fix |
|---|---|
| One global `randi()` for everything | Separate seeded RNG streams per system |
| `hash()`/`GetHashCode()` for persistent seeds | Your own stable hash (FNV-1a, section 13); .NET string hashes are randomised per process |
| No validation ("it usually works") | Validate every result; regenerate on failure; stress-test offline |
| Pure noise levels with no authored content | Templates, set pieces and rules on top of randomness |
| Generating huge worlds on the main thread | Chunks on worker threads; apply results on the main thread |
| Loot as independent rolls with no streak protection | Shuffle bags or pity timers for important drops |
| Floating-point-heavy generation expected to match across platforms | Integer maths for layout decisions; avoid platform-specific float differences |
| WFC for everything | WFC for local tile patterns; graphs/templates for structure |

## Pitfalls
- Using the global RNG → seeds don't reproduce.
- Iterating dictionaries in generation → different results on different runs/versions.
- No validation → unwinnable levels in reviews.
- Generating everything on the main thread → long freezes on load.
- Pure noise platformer levels → unplayable or boring.
- Saving entire generated worlds instead of seed + deltas → huge saves.
- Procgen as a substitute for design: "infinite" content nobody wants to see twice.

## Quick reference

| Want | Use |
|---|---|
| Islands/terrain | Noise + fBm + falloff, moisture noise for biomes |
| Organic caves | Cellular automata (4-5 rule) or random walk |
| Rooms dungeon | BSP or rooms + MST corridors + extra loops |
| Platformer levels | Room templates on a solution path |
| Natural scattering | Poisson-disk + noise mask |
| Fair drops | Weighted table + shuffle bag / pity timer |
| Consistent tiles | WFC |
| Playability | BFS distance map, retry with sub-seeds |
| Infinite world | Chunks hashed by coordinates, threaded |

## FAQ

**Is procgen worth it for a small game?** Only if replayability is the point (roguelites, daily runs). For a 1–3 minute arcade game like Orb Rush, small seeded variations (arena layout, wave order) give most of the value cheaply.

**Why do my seeds stop reproducing after I added a feature?** Something now consumes numbers from the same stream, or a global-RNG call (`shuffle()`, `pick_random()`, `randf()`) slipped in. Give each system its own stream and audit for global calls.

**Which noise should I use?** Godot's `FastNoiseLite` (Simplex/Perlin/Cellular, with fBm settings) or the single-file FastNoiseLite C# port in Unity; `Mathf.PerlinNoise` has no seed, so add a seeded offset.

**How do I guarantee a level is beatable?** Validate with a flood fill or BFS distance map from start to exit, plus movement-specific checks for platformers, and regenerate with a sub-seed on failure (section 9).

**Should I save the generated world?** Save the seed, generator version and the player's changes only, and regenerate the rest on load (section 11).

**Where should generation run?** On a worker thread for anything over a few milliseconds; apply results to nodes on the main thread in batches ([[Performance and Profiling in Engines]]).

**How do I show players the seed?** On the pause or game-over screen as short text (for example base-32 of the 32-bit seed), with a "copy" button and an input on the menu for custom seeds.

**Is WFC good for whole levels?** Rarely on its own; use it for local detail (towns, interiors, decoration) inside a higher-level layout (section 10).

**How many seeds should I test?** Thousands, automatically (second worked example). Manual play covers feel; only volume finds the 1-in-2,000 broken layout.

**How do I make runs feel different, not just look different?** Vary decisions: route forks, item choices, shop offers, risk rooms. Layout variety alone stops registering after a few runs.

**Can a C# CLI test a GDScript generator?** Not directly; either port the generator to a shared C# library (Godot .NET or Unity) or run Godot headless with a test script that loops seeds and prints the same statistics.

## Unverified / changes fast
- Godot `hash()` stability across engine versions.
- Godot 4.7 `TileMapLayer` / `FastNoiseLite` API details (stable through 4.x as far as known).
- Maintenance status of community WFC implementations.

- Run pacing numbers are genre rules of thumb drawn from common roguelite structures, not measured data.
- Stability of Godot's `hash()` for Arrays across engine versions.

## Real-world references
- [[Algorithms for Games - Movement, Space and AI]] — noise and fBm, Poisson disc sampling, wave function collapse, PCG random numbers, seeds and shuffles, and honest loot tables, with code.
- [[Reference Repos - Godot, Unity and Indie Games]] — Shattered Pixel Dungeon and Cataclysm: DDA for production roguelike generation; Veloren's `world/` crate and Godot voxel demos for chunked worlds.
- [[Talks, Courses and Channels Worth Your Time]] — GDC procedural generation and roguelike talks listed there.
- Red Blob Games, "Making maps with noise functions" — https://www.redblobgames.com/maps/terrain-from-noise/
- Maxim Gumin, WaveFunctionCollapse — https://github.com/mxgmn/WaveFunctionCollapse
- Godot `FastNoiseLite` class reference — https://docs.godotengine.org/en/stable/classes/class_fastnoiselite.html
- Unreal PCG framework (production-ready since 5.7) — https://www.unrealengine.com/news/unreal-engine-5-7-is-now-available

- [[CLI Tools Build Guide]] — conventions for the seed-farm tool.

## Sources
- https://docs.godotengine.org/en/stable/classes/class_fastnoiselite.html (FastNoiseLite; from docs structure, **unverified** page text as of 2026-11)
- Robert Bridson, "Fast Poisson Disk Sampling in Arbitrary Dimensions" (SIGGRAPH 2007) (from memory)
- Maxim Gumin, WaveFunctionCollapse (github.com/mxgmn/WaveFunctionCollapse) (from memory)
- Derek Yu, *Spelunky* (Boss Fight Books, 2016) on room-template generation (from memory)
- (No pages were fetched for this note because the session's search budget was used up.)

- Floor-plan growth with dead-end special rooms follows the widely described *The Binding of Isaac* floor generation approach (community write-ups; treat details as approximate).

## Related
- [[Inventory, Items and Crafting Systems in Godot and Unity]] — item defs, inventory logic, equipment and crafting with tests
- [[Game Maths Essentials]] · [[Game Programming Patterns]] · [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]
- [[Save Systems and Settings Menus]] · [[Performance and Profiling in Engines]] · [[Scope Control and Game Jams]]
- [[Dark Patterns and Ethical Monetization]] · [[Game Engines & Gamedev MOC]]
