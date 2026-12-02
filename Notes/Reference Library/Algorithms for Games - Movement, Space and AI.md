---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [algorithms, gamedev, pathfinding, collision, procedural, rng, matchmaking, reference-library]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "The core game algorithms with correct GDScript, Luau and C# and their sources: fixed timestep with interpolation and extrapolation, easing and critically damped springs, steering behaviours, BFS/flood fill, A* heuristics, jump point search, flow fields, navmeshes, spatial hashing, quadtrees, BVH, sweep-and-prune, AABB/SAT/ray tests, value/Perlin/simplex noise and fBm, Poisson disc sampling, wave function collapse, PCG and seeded RNG, shuffles, weighted loot tables with honest odds and pity maths, and Elo/Glicko-2/TrueSkill."
use-when: ["writing a game loop, movement, camera smoothing or network interpolation", "adding pathfinding for one unit or hundreds", "speeding up collision or proximity queries", "generating terrain, scatter, dungeons or tile maps", "building loot tables, gacha odds or seeded runs", "adding skill ratings or matchmaking"]
stack: [gdscript, godot, luau, roblox, csharp, unity]
level: intermediate
---

# Algorithms for Games - Movement, Space and AI

> [!summary] TL;DR
> - **Simulate on a fixed timestep** (accumulator loop, clamp frame time at 0.25 s) and **render interpolated** between the last two states. Engines already do this for physics (`_physics_process`, `FixedUpdate`); use it for your own deterministic logic too.
> - **Smooth motion:** `1 − exp(−k·dt)` lerp for frame-rate-independent smoothing; an exact **critically damped spring** (Holden's form) when velocity must stay continuous; easing curves for authored UI tweens.
> - **Pathfinding:** one unit → **A\*** with the heuristic that matches your movement (octile for 8-way grids); big open grids → **JPS** (Godot `AStarGrid2D.jumping_enabled`); many units, one goal → **flow field**; 3D or non-grid worlds → **navmesh** (engine built-in).
> - **Proximity and collision:** uniform-size things → **spatial hash**; mixed sizes / static level geometry → **BVH**; 2D points with clustering → **quadtree**; many moving AABBs on one axis → **sweep-and-prune**. Exact tests: AABB overlap, **SAT** for convex shapes, **slab test** for rays.
> - **Procedural:** Perlin/simplex + **fBm** for terrain, **Poisson disc** for natural scatter, **WFC** for tile maps that obey adjacency rules. Seed everything; separate RNG streams per system.
> - **Odds:** weighted tables via cumulative weights + binary search; show the **exact** per-roll odds from the same table the server uses, and publish pity maths (`expected rolls = (1 − (1 − p)^N) / p`). Ratings: Elo for 1v1 hobby scale, **Glicko-2** when activity varies, TrueSkill/OpenSkill for teams.

## Use this note when

- You are writing the game loop, character movement, camera follow, or interpolation of networked entities.
- NPCs need to find paths, avoid each other, or swarm a target.
- Collision, "who is near me?", or bullet hit checks are slow or buggy.
- You are generating worlds, scattering props, or building tile maps from rules.
- You need reproducible seeds, fair shuffles, loot tables or published drop rates.
- You are adding ranked play, skill-based matchmaking or leaderboards.

Read something else when:
- You need vector maths, quaternions and basic intersection formulas → [[Game Maths Essentials]].
- You need decision-making (FSMs, behaviour trees, utility AI) → [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] and [[State Machines for Apps and Games]].
- You want full generation recipes (dungeons, caves, names) → [[Procedural Generation Recipes]].
- You need engine physics setup (layers, CCD, joints) → [[Physics and Collision Basics]].
- You need multiplayer architecture (authority, prediction, rollback) → [[Multiplayer Netcode]].
- Roblox-specific NPC pathfinding → [[NPCs, Pathfinding and AI Behaviour]].
- Monetisation ethics and odds law → [[Dark Patterns and Ethical Monetization]] and [[Dark Patterns and the Law - Regulation Tracker]].

## How an AI should use this note

- **Open it when a game feature moves things, finds paths, checks collisions, generates content, rolls random rewards or ranks players,** in Roblox (Luau), Godot (GDScript) or Unity (C#).
- **Start at the Decision guide,** then the one section that fits. On Roblox, check first whether the engine already does it (PathfindingService, `workspace:Raycast`, spatial queries) before porting an algorithm.
- **Code in this note is mostly GDScript with test ideas in comments; check the label above each block for whether it was run.** Port it to the target language, then run the "Test:" idea from the section before trusting it. Mark new ports "Not run — check before use." until they pass.
- **Odds and money are policy, not just maths.** Section 18 (loot tables with honest odds) must be read with Roblox's odds-disclosure rules in [[Platform Policies and Guidelines Directory]] and [[Monetisation Policy, Safety and Age Rules]].
- **Keep server authority.** Anything that decides rewards, hits or matchmaking runs on the server; clients may run only cosmetic versions (interpolation, easing).
- **Cite like this:** "Flow fields, section 7 (Algorithms for Games), paper in Sources".

## Contents

1. [[#1. Fixed timestep, interpolation and extrapolation]]
2. [[#2. Easing and springs]]
3. [[#3. Steering behaviours]]
4. [[#4. BFS and flood fill]]
5. [[#5. A-star and heuristics]]
6. [[#6. Jump point search]]
7. [[#7. Flow fields]]
8. [[#8. Navmeshes - concept]]
9. [[#9. Spatial hashing]]
10. [[#10. Quadtrees and octrees]]
11. [[#11. Bounding volume hierarchies]]
12. [[#12. Sweep and prune]]
13. [[#13. Collision tests - AABB, SAT and raycasts]]
14. [[#14. Noise - value, Perlin, simplex and fBm]]
15. [[#15. Poisson disc sampling]]
16. [[#16. Wave function collapse]]
17. [[#17. Random numbers - PCG, seeds and shuffles]]
18. [[#18. Weighted random and loot tables with honest odds]]
19. [[#19. Ratings and matchmaking - Elo, Glicko-2, TrueSkill]]
20. [[#Decision guide]]

---

## 1. Fixed timestep, interpolation and extrapolation

**What it solves.** If simulation uses the variable frame time, physics and gameplay change with frame rate: jumps go higher at 30 fps, collisions tunnel on hitches, replays and lockstep multiplayer desync. A **fixed timestep** advances the simulation in constant steps (for example 1/60 s) no matter how fast frames render.

**The loop** (Glenn Fiedler, "Fix Your Timestep!", 2004):
1. Add real elapsed time to an `accumulator` (clamped, so a long hitch does not cause a "spiral of death"; his final code clamps frame time to 0.25 s).
2. `while accumulator >= dt`: save the previous state, step the simulation by `dt`, subtract `dt`.
3. `alpha = accumulator / dt`; render `lerp(previous, current, alpha)`. This **interpolation** shows motion up to one step behind real time but perfectly smooth.

**Extrapolation** renders `current + velocity × (alpha × dt)` instead: no added latency, but it overshoots when things change direction. For **networked entities** the standard is **snapshot interpolation**: buffer server snapshots and render remote players ~100 ms in the past, interpolating between the two snapshots around the render time; fall back to extrapolation (dead reckoning) for short gaps.

**Engines.**
- **Godot:** `_physics_process(delta)` runs at `physics/common/physics_ticks_per_second` (default 60). `Engine.get_physics_interpolation_fraction()` gives `alpha`, and the built-in physics interpolation setting handles it for nodes (2D and 3D support arrived across 4.3 and 4.4, **unverified** exact versions).
- **Unity:** `FixedUpdate` at `Time.fixedDeltaTime` (default 0.02 s); set `Rigidbody.interpolation = Interpolate`.
- **Roblox:** the physics engine steps itself (240 Hz internally, adaptive, **unverified**); scripts get variable `RunService.Heartbeat`/`PreSimulation` deltas. Use the accumulator below for deterministic logic (cooldowns, projectile sim, lockstep minigames).

**When to use vs simpler options.** Single-player game with engine physics and simple movement: use the engine's physics tick and its interpolation; don't build your own loop. Write your own accumulator for custom simulation (projectiles in data, deterministic replays, rollback netcode, cellular automata).

**Complexity.** O(steps per frame). Cap steps per frame (for example 5) as a second guard.

**Code (GDScript, custom fixed-step simulation with interpolated rendering).**

Not run — check before use.
```gdscript
extends Node2D

const DT := 1.0 / 60.0
const MAX_FRAME := 0.25          # clamp hitches (Fiedler's value)

var accumulator := 0.0
var prev_pos := Vector2.ZERO
var curr_pos := Vector2.ZERO
var velocity := Vector2(120.0, 0.0)

@onready var sprite: Sprite2D = $Sprite2D

func _process(delta: float) -> void:
	accumulator += minf(delta, MAX_FRAME)
	while accumulator >= DT:
		prev_pos = curr_pos
		simulate(DT)
		accumulator -= DT
	var alpha := accumulator / DT
	sprite.position = prev_pos.lerp(curr_pos, alpha)   # interpolation: smooth, ~1 step behind

func simulate(dt: float) -> void:
	curr_pos += velocity * dt
	if curr_pos.x > 600.0 or curr_pos.x < 0.0:
		velocity.x = -velocity.x

# Snapshot interpolation for a remote entity: snapshots = [{t, pos}], sorted by t.
static func sample_snapshots(snapshots: Array, render_time: float) -> Vector2:
	for i in range(snapshots.size() - 1):
		var a: Dictionary = snapshots[i]
		var b: Dictionary = snapshots[i + 1]
		if render_time >= a.t and render_time <= b.t:
			return (a.pos as Vector2).lerp(b.pos, (render_time - a.t) / (b.t - a.t))
	return snapshots.back().pos if not snapshots.is_empty() else Vector2.ZERO   # or extrapolate

# Test idea: run simulate() 600 times at DT with frame deltas of 1/30, 1/144 and random hitches;
# curr_pos after the same simulated time must be identical in all three runs.
```

**Pitfalls.** Interpolating from the wrong "previous" (saving it once per frame instead of once per step). Teleports interpolate across the map: reset `prev = curr` on teleport. Input sampled per frame but consumed per step: queue inputs per step or you drop presses at high refresh rates. Floating-point determinism across machines is not guaranteed even with a fixed step (compiler and CPU differences); lockstep games often use fixed-point.

**References.** Glenn Fiedler, "Fix Your Timestep!", Gaffer On Games, 2004-06-10 — <https://gafferongames.com/post/fix_your_timestep/> (confirmed: accumulator, alpha interpolation, 0.25 s clamp). Fiedler, "Snapshot Interpolation" (Gaffer On Games, 2014). Robert Nystrom, *Game Programming Patterns* (2014), "Game Loop" chapter — <https://gameprogrammingpatterns.com/game-loop.html>. Valve Developer Community, "Source Multiplayer Networking" (entity interpolation, 100 ms default).

---

## 2. Easing and springs

**What it solves.** Linear motion looks robotic. **Easing curves** shape authored transitions (menus, pickups, camera cuts). **Smoothing** follows a moving target (camera, health bar). **Springs** add follow-through with continuous velocity, so retargeting mid-motion doesn't jerk.

**Three tools.**
1. **Easing functions** `f(t)` with `t` in 0..1: `smoothstep = t²(3 − 2t)`, ease-out cubic `1 − (1 − t)³`, ease-out back (overshoot). Robert Penner's equations are the standard set; easings.net shows them all. Use the engine's tween system (Godot `Tween.set_trans/set_ease`, Roblox `TweenService` with `Enum.EasingStyle`) when you can.
2. **Frame-rate-independent exponential smoothing:** `x = lerp(x, target, 1 − exp(−k × dt))`. The classic bug is `lerp(x, target, 0.1)` per frame, which is twice as fast at 120 fps as at 60 fps.
3. **Critically damped spring:** reaches the target as fast as possible without overshooting, and keeps velocity continuous when the target moves. Daniel Holden's "Spring-It-On" (2021) gives an **exact** closed-form step, stable for any `dt`, parameterised by a *half-life*. Unity's `SmoothDamp` uses a polynomial approximation of the same critically damped system (from *Game Programming Gems 4*). For bouncy UI, use an under-damped spring with a damping ratio below 1.

**When to use vs simpler options.** Authored, fixed-duration animation → tween/easing. Following a target that moves → exponential smoothing (no velocity state) or a critically damped spring (has velocity, smoother on retarget). Physical-feeling wobble → under-damped spring. See [[Game Feel and Juice]] and [[Animation in Engines]].

**Complexity.** O(1) per value per frame.

**Code (Luau, works for numbers and Vector3).**

Not run — check before use.
```lua
--!strict
local LN2 = math.log(2)

-- Easing helpers (t in 0..1)
local Ease = {}
function Ease.smoothstep(t: number): number return t * t * (3 - 2 * t) end
function Ease.outCubic(t: number): number return 1 - (1 - t) ^ 3 end
function Ease.inOutQuad(t: number): number
	return if t < 0.5 then 2 * t * t else 1 - ((-2 * t + 2) ^ 2) / 2
end
function Ease.outBack(t: number): number
	local c1 = 1.70158
	local c3 = c1 + 1
	return 1 + c3 * (t - 1) ^ 3 + c1 * (t - 1) ^ 2
end

-- Frame-rate-independent smoothing: k = 10 closes ~63% of the gap every 0.1 s.
local function smoothTowards(x: any, target: any, k: number, dt: number): any
	return x + (target - x) * (1 - math.exp(-k * dt))
end

-- Exact critically damped spring (Holden, "Spring-It-On"). Returns new position and velocity.
-- halflife: seconds; smaller = snappier.
local function criticalSpring(x: any, v: any, goal: any, halflife: number, dt: number): (any, any)
	local y = (4 * LN2 / (halflife + 1e-5)) / 2
	local j0 = x - goal
	local j1 = v + j0 * y
	local eydt = math.exp(-y * dt)
	return goal + (j0 + j1 * dt) * eydt, (v - j1 * y * dt) * eydt
end

-- Under-damped (bouncy) spring, semi-implicit Euler. frequency in Hz, zeta < 1 bounces.
local function bouncySpring(x: any, v: any, goal: any, frequency: number, zeta: number, dt: number): (any, any)
	local w = 2 * math.pi * frequency
	v = v + ((goal - x) * (w * w) - v * (2 * zeta * w)) * dt
	return x + v * dt, v
end

-- Camera follow on Roblox:
-- local pos, vel = camPart.Position, Vector3.zero
-- RunService.Heartbeat:Connect(function(dt)
--     pos, vel = criticalSpring(pos, vel, target.Position, 0.15, dt)
--     camPart.Position = pos
-- end)

-- Test: because the spring step is exact, one step of 0.2 s equals twenty steps of 0.01 s.
local a = criticalSpring(0, 0, 1, 0.2, 0.2)
local b, bv = 0, 0
for _ = 1, 20 do b, bv = criticalSpring(b, bv, 1, 0.2, 0.01) end
assert(math.abs(a - b) < 1e-9)
```

**Pitfalls.** Semi-implicit Euler springs explode when `w × dt` gets large (stiff spring at low frame rate); substep or use the exact form. Easing functions expect clamped `t`; clamp before calling. Springs on angles must handle wrap-around (lerp the shortest arc, or use quaternions; see [[Game Maths Essentials]]).

**References.** Daniel Holden, "Spring-It-On: The Game Developer's Spring-Roll-Call", 2021 — <https://theorangeduck.com/page/spring-roll-call> (confirmed page and topic; formula above follows its critically damped spring section). Thomas Lowe, "Critically Damped Ease-In/Ease-Out Smoothing", *Game Programming Gems 4* (2004). Robert Penner, *Robert Penner's Programming Macromedia Flash MX* (2002), chapter 7 "Motion, Tweening, and Easing". easings.net for visual references.

---

## 3. Steering behaviours

**What it solves.** Believable local movement for agents without full planning: chase, flee, arrive and stop smoothly, wander, keep distance from friends, follow a path, flock. Craig Reynolds defined the set in 1999, building on his 1987 Boids flocking model.

**The model.** Each behaviour returns a **steering force** = desired velocity − current velocity. Sum (or prioritise) the forces, clamp to `max_force`, integrate into velocity clamped to `max_speed`, integrate into position.

**When to use vs simpler options.** If an agent only needs to walk a path, the engine's navigation agent already steers along it. Use steering for chasers, swarms, birds/fish, spaceship AI, and for smoothing the *last metres* of a pathfinding route. For crowds that must not overlap, use proper local avoidance (RVO/ORCA, built into Godot's navigation and Unity's NavMesh agents) rather than separation alone.

**Complexity.** O(1) per behaviour; separation/flocking are O(neighbours), so pair them with a spatial hash (section 9).

**Code (GDScript).**

Not run — check before use.
```gdscript
class_name Steering

static func seek(pos: Vector2, vel: Vector2, target: Vector2, max_speed: float) -> Vector2:
	return (target - pos).normalized() * max_speed - vel

static func flee(pos: Vector2, vel: Vector2, threat: Vector2, max_speed: float) -> Vector2:
	return (pos - threat).normalized() * max_speed - vel

static func arrive(pos: Vector2, vel: Vector2, target: Vector2, max_speed: float, slow_radius: float) -> Vector2:
	var to_target := target - pos
	var dist := to_target.length()
	if dist < 0.01:
		return -vel                                       # brake
	var speed := max_speed * minf(dist / slow_radius, 1.0)
	return to_target / dist * speed - vel

static func pursue(pos: Vector2, vel: Vector2, target_pos: Vector2, target_vel: Vector2, max_speed: float) -> Vector2:
	var lookahead := pos.distance_to(target_pos) / maxf(max_speed, 0.001)
	return seek(pos, vel, target_pos + target_vel * lookahead, max_speed)

static func separation(pos: Vector2, neighbours: PackedVector2Array, radius: float) -> Vector2:
	var force := Vector2.ZERO
	for n: Vector2 in neighbours:
		var away := pos - n
		var d := away.length()
		if d > 0.0 and d < radius:
			force += away / (d * d)                       # stronger the closer they are
	return force

# Wander keeps state (the angle); returns [force, new_angle].
static func wander(vel: Vector2, angle: float, rng: RandomNumberGenerator,
		circle_distance := 40.0, circle_radius := 20.0, jitter := 0.6) -> Array:
	angle += rng.randf_range(-jitter, jitter)
	var heading := vel.normalized() if vel.length_squared() > 0.0001 else Vector2.RIGHT
	var target := heading * circle_distance + Vector2(cos(angle), sin(angle)) * circle_radius
	return [target, angle]

# Integration (in an agent's _physics_process):
# var steer := Steering.arrive(position, velocity, goal, 200.0, 120.0) \
#     + Steering.separation(position, nearby, 48.0) * 4000.0
# velocity = (velocity + steer.limit_length(max_force) * delta).limit_length(200.0)
# position += velocity * delta
# Test: with arrive, an agent starting at rest 500 px away stops within a few px of the goal and
# never exceeds 200 px/s.
```

**Pitfalls.** Summing behaviours lets them cancel out (seek and flee at the same point = stuck); use weighted priorities or "first non-zero wins". `normalized()` of a zero vector returns zero in Godot (fine) but `Unit` of a zero `Vector3` in Roblox is NaN; guard it. Forces need scaling to similar magnitudes before weighting.

**References.** Craig W. Reynolds, "Steering Behaviors For Autonomous Characters", *Game Developers Conference 1999* — <https://www.red3d.com/cwr/steer/gdc99/>. Reynolds, "Flocks, herds and schools: a distributed behavioral model", *SIGGRAPH 1987*. Mat Buckland, *Programming Game AI by Example* (2005), chapter 3. Millington & Funge, *Artificial Intelligence for Games*, 2nd ed. (2009), chapter 3 "Movement". van den Berg, Lin & Manocha, "Reciprocal Velocity Obstacles for real-time multi-agent navigation", *ICRA 2008*.

---

## 4. BFS and flood fill

**What it solves.** Breadth-first search from a start cell visits cells in order of step distance. That gives: shortest paths on unweighted grids, "all tiles reachable in 5 moves" (tactics games), distance maps for AI, connectivity checks for procedural maps, and **flood fill** (paint bucket, finding islands/rooms, area of effect).

**When to use vs simpler options.** All moves cost the same → BFS (simpler and faster than A* when you need distances to *everywhere*). Varying costs (mud, roads) → Dijkstra (BFS with a priority queue). One start, one goal on a big map → A*.

**Complexity.** O(cells) time and memory. Iterative with a queue; never recursive on big grids (stack overflow, especially in Luau and GDScript).

**Code (Luau, distance map and region labelling).**

Not run — check before use.
```lua
--!strict
type Grid = { { boolean } }       -- grid[y][x] == true means walkable (1-based)

local DIRS4 = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }

-- Steps from (sx, sy) to every reachable cell; -1 = unreachable.
local function distanceMap(grid: Grid, sx: number, sy: number): { { number } }
	local h, w = #grid, #grid[1]
	local dist = table.create(h)
	for y = 1, h do dist[y] = table.create(w, -1) end
	local qx, qy = { sx }, { sy }
	local head = 1
	dist[sy][sx] = 0
	while head <= #qx do
		local x, y = qx[head], qy[head]
		head += 1
		for _, d in DIRS4 do
			local nx, ny = x + d[1], y + d[2]
			if ny >= 1 and ny <= h and nx >= 1 and nx <= w and grid[ny][nx] and dist[ny][nx] == -1 then
				dist[ny][nx] = dist[y][x] + 1
				table.insert(qx, nx)
				table.insert(qy, ny)
			end
		end
	end
	return dist
end

-- Label connected walkable regions (islands/rooms). Returns labels[y][x] and region count.
local function labelRegions(grid: Grid): ({ { number } }, number)
	local h, w = #grid, #grid[1]
	local labels = table.create(h)
	for y = 1, h do labels[y] = table.create(w, 0) end
	local count = 0
	for y = 1, h do
		for x = 1, w do
			if grid[y][x] and labels[y][x] == 0 then
				count += 1
				local stack = { { x, y } }
				labels[y][x] = count
				while #stack > 0 do
					local c = table.remove(stack) :: { number }
					for _, d in DIRS4 do
						local nx, ny = c[1] + d[1], c[2] + d[2]
						if ny >= 1 and ny <= h and nx >= 1 and nx <= w and grid[ny][nx] and labels[ny][nx] == 0 then
							labels[ny][nx] = count
							table.insert(stack, { nx, ny })
						end
					end
				end
			end
		end
	end
	return labels, count
end

-- Test: a 5x5 open grid gives dist[5][5] == 8 from (1,1); a grid split by a full wall column
-- gives 2 regions. Procedural maps: if count > 1, connect regions or regenerate.
```

**Pitfalls.** Marking visited when *dequeuing* instead of when *enqueuing* adds cells many times. Using `table.remove(queue, 1)` as a queue is O(n) per pop; use a head index as above. Decide 4- vs 8-connectivity consistently between generation and movement.

**References.** Moore, "The shortest path through a maze", *Proceedings of the International Symposium on the Theory of Switching*, 1959 (BFS). CLRS, chapter "Elementary Graph Algorithms". Amit Patel, "Introduction to A\*" and "Breadth First Search" sections, Red Blob Games — <https://www.redblobgames.com/pathfinding/a-star/introduction.html>.

---

## 5. A-star and heuristics

**What it solves.** Shortest path from one start to one goal on a graph (grid, waypoints, navmesh polygons), exploring far fewer nodes than Dijkstra by prioritising `f = g + h`: cost so far plus an estimate to the goal.

**Heuristics (grid).**

| Movement | Heuristic `h(dx, dy)` with `dx, dy` absolute | Notes |
|---|---|---|
| 4-way | Manhattan `dx + dy` | |
| 8-way, diagonal cost √2 | **Octile** `(dx + dy) + (√2 − 2) × min(dx, dy)` | most common |
| 8-way, diagonal cost 1 | Chebyshev `max(dx, dy)` | |
| Any angle | Euclidean `√(dx² + dy²)` | underestimates on grids (slower) |

- **Admissible** (never overestimates) → optimal path. **Consistent** (`h(a) ≤ cost(a, b) + h(b)`) → no node needs reopening; the ones above are consistent for their movement models.
- **Weighted A\***: `f = g + w × h` with `w > 1` finds a path at most `w` times longer than optimal, much faster. Great for games, where "good enough, now" beats "perfect, later".
- **Tie-breaking**: many equal-`f` nodes on open grids make A* explore wide. Nudge `h` up by a tiny factor (×1.001) or prefer larger `g` on ties.

**Engines.** Godot: `AStar2D`, `AStar3D`, `AStarGrid2D` (grid with heuristics, diagonal modes and `jumping_enabled`). Roblox: `PathfindingService:CreatePath({ AgentRadius = ..., Costs = { Water = 20 } })` with `ComputeAsync` (navmesh-based). Unity: NavMesh (AI Navigation package). Use the engine version unless you need a custom graph (tile-based tactics, abstract graphs like "rooms", server-side pathing in a headless sim).

**Complexity.** Worst case O(E log V) like Dijkstra; in practice depends on heuristic quality. Memory O(nodes explored).

**Code (Luau, 8-way grid A\* with octile heuristic, no corner cutting, binary heap).**

Not run — check before use.
```lua
--!strict
-- Minimal binary min-heap keyed by number.
local Heap = {}
Heap.__index = Heap
function Heap.new() return setmetatable({ n = 0, items = {}, keys = {} }, Heap) end
function Heap:push(item: any, key: number)
	local n = self.n + 1
	self.n = n
	local items, keys = self.items, self.keys
	items[n], keys[n] = item, key
	while n > 1 do
		local p = n // 2
		if keys[p] <= keys[n] then break end
		items[p], items[n] = items[n], items[p]
		keys[p], keys[n] = keys[n], keys[p]
		n = p
	end
end
function Heap:pop(): any
	local n = self.n
	if n == 0 then return nil end
	local items, keys = self.items, self.keys
	local top = items[1]
	items[1], keys[1] = items[n], keys[n]
	items[n], keys[n] = nil, nil
	n -= 1
	self.n = n
	local i = 1
	while true do
		local l, r, m = 2 * i, 2 * i + 1, i
		if l <= n and keys[l] < keys[m] then m = l end
		if r <= n and keys[r] < keys[m] then m = r end
		if m == i then break end
		items[i], items[m] = items[m], items[i]
		keys[i], keys[m] = keys[m], keys[i]
		i = m
	end
	return top
end

local SQRT2 = math.sqrt(2)
local DIRS8 = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 }, { 1, 1 }, { 1, -1 }, { -1, 1 }, { -1, -1 } }

local function octile(dx: number, dy: number): number
	dx, dy = math.abs(dx), math.abs(dy)
	return (dx + dy) + (SQRT2 - 2) * math.min(dx, dy)
end

-- grid[y][x] == true is walkable. Returns a list of Vector2 cells from start to goal, or nil.
local function findPath(grid: { { boolean } }, sx: number, sy: number, gx: number, gy: number): { Vector2 }?
	local h, w = #grid, #grid[1]
	local function id(x: number, y: number): number return (y - 1) * w + x end
	local goal = id(gx, gy)
	local g: { [number]: number } = { [id(sx, sy)] = 0 }
	local cameFrom: { [number]: number } = {}
	local closed: { [number]: boolean } = {}
	local open = Heap.new()
	open:push(id(sx, sy), octile(gx - sx, gy - sy))

	while true do
		local cur = open:pop()
		if cur == nil then return nil end                 -- no path
		if not closed[cur] then                           -- skip stale heap entries
			if cur == goal then
				local path = {}
				local c: number? = cur
				while c do
					table.insert(path, Vector2.new((c - 1) % w + 1, (c - 1) // w + 1))
					c = cameFrom[c]
				end
				local n = #path                           -- reverse in place
				for i = 1, n // 2 do path[i], path[n - i + 1] = path[n - i + 1], path[i] end
				return path
			end
			closed[cur] = true
			local x, y = (cur - 1) % w + 1, (cur - 1) // w + 1
			for _, d in DIRS8 do
				local nx, ny = x + d[1], y + d[2]
				if nx >= 1 and nx <= w and ny >= 1 and ny <= h and grid[ny][nx] then
					local diagonal = d[1] ~= 0 and d[2] ~= 0
					if not diagonal or (grid[y][nx] and grid[ny][x]) then     -- no corner cutting
						local nid = id(nx, ny)
						local cost = g[cur] + (if diagonal then SQRT2 else 1)
						if not closed[nid] and (g[nid] == nil or cost < g[nid]) then
							g[nid] = cost
							cameFrom[nid] = cur
							open:push(nid, cost + octile(gx - nx, gy - ny) * 1.001)   -- tie-break
						end
					end
				end
			end
		end
	end
end

-- Test: on an open 10x10 grid, findPath(grid, 1, 1, 10, 10) has 10 cells (pure diagonal).
-- Put a wall from (5,1) to (5,9): the path must go through (5,10).
```

**Pitfalls.** An overestimating heuristic (Euclidean × 2, or Manhattan on an 8-way grid) gives non-optimal paths; that can be fine if intended (weighted A*). Pathing every frame for every unit: path once, re-path on events or every N seconds, and share results. Long paths on huge maps: hierarchical pathfinding (HPA*, Botea et al. 2004) or a navmesh. Smoothing grid paths (string pulling / line-of-sight checks) makes them look natural.

**References.** Hart, Nilsson & Raphael, "A Formal Basis for the Heuristic Determination of Minimum Cost Paths", *IEEE Transactions on Systems Science and Cybernetics* 4(2), 1968. Amit Patel, "Introduction to A\*" (Red Blob Games) and "Heuristics" (Amit's A\* pages, theory.stanford.edu/~amitp/GameProgramming/Heuristics.html). Botea, Müller & Schaeffer, "Near optimal hierarchical path-finding", *Journal of Game Development* 1(1), 2004. Godot docs, `AStarGrid2D`.

---

## 6. Jump point search

**What it solves.** On uniform-cost 8-way grids with big open areas, A* expands huge numbers of equivalent nodes (many equally short paths). **JPS** (Harabor & Grastien, AAAI 2011) prunes symmetric paths: from each node it "jumps" in a straight or diagonal line, skipping intermediate cells, until it hits a **jump point** (the goal, or a cell with a **forced neighbour** created by an adjacent obstacle). Only jump points enter the open list. Paths stay optimal, no preprocessing or extra memory is needed, and the paper reports speed-ups of an order of magnitude or more over A*.

**When to use vs simpler options.** Only for **uniform-cost** grids (JPS assumes every walkable cell costs the same). Weighted terrain → plain A*. In Godot just set `AStarGrid2D.jumping_enabled = true`. Write it yourself for a custom server-side grid or Roblox tile games.

**Complexity.** Same worst case as A*, far fewer heap operations; each jump scans cells linearly (cheap, cache-friendly).

**Code (Luau, the jump function at the heart of JPS).** This is the classic formulation in which diagonal moves may pass obstacle corners. If your movement forbids corner cutting, the forced-neighbour rules differ (see the 2014 follow-up work by the same authors). Plug it into the A* above: for the start node try all 8 directions; for other nodes, try the natural plus forced directions relative to the parent; for each `jump` that returns a cell, push it with cost `g + octile(dx, dy)`.

Not run — check before use.
```lua
--!strict
-- walkable(x, y) -> boolean, must return false outside the grid.
-- Returns the jump point reached from (x, y) moving (dx, dy), or nil.
local function jump(walkable: (number, number) -> boolean, x: number, y: number,
	dx: number, dy: number, gx: number, gy: number): (number?, number?)
	while true do
		local nx, ny = x + dx, y + dy
		if not walkable(nx, ny) then return nil, nil end
		if nx == gx and ny == gy then return nx, ny end

		if dx ~= 0 and dy ~= 0 then
			-- diagonal: forced neighbours
			if (walkable(nx - dx, ny + dy) and not walkable(nx - dx, ny))
				or (walkable(nx + dx, ny - dy) and not walkable(nx, ny - dy)) then
				return nx, ny
			end
			-- a diagonal step is a jump point if a straight jump from it finds one
			if jump(walkable, nx, ny, dx, 0, gx, gy) ~= nil or jump(walkable, nx, ny, 0, dy, gx, gy) ~= nil then
				return nx, ny
			end
		elseif dx ~= 0 then
			-- horizontal
			if (walkable(nx + dx, ny + 1) and not walkable(nx, ny + 1))
				or (walkable(nx + dx, ny - 1) and not walkable(nx, ny - 1)) then
				return nx, ny
			end
		else
			-- vertical
			if (walkable(nx + 1, ny + dy) and not walkable(nx + 1, ny))
				or (walkable(nx - 1, ny + dy) and not walkable(nx - 1, ny)) then
				return nx, ny
			end
		end
		x, y = nx, ny                                     -- keep jumping (iterative, no deep recursion)
	end
end

-- Test: on an empty 100x100 grid, jump(w, 1, 1, 1, 1, 100, 100) returns (100, 100) directly.
-- Compare node expansions with plain A* on a large open map: JPS should expand far fewer.
```

**Pitfalls.** JPS returns sparse waypoints (jump points); fill in intermediate cells if units move tile by tile. Mixed costs break optimality silently. The recursion inside the diagonal case is bounded by grid size; on very large maps convert it to loops too.

**References.** Harabor & Grastien, "Online Graph Pruning for Pathfinding on Grid Maps", *Proceedings of AAAI-11*, pp. 1114–1119, doi:10.1609/aaai.v25i1.7994 (confirmed). Harabor & Grastien, "Improving Jump Point Search", *ICAPS 2014* (JPS+ ideas and refinements; **unverified** in this session). Godot docs, `AStarGrid2D.jumping_enabled`.

---

## 7. Flow fields

**What it solves.** 200 zombies all heading for the player, or a tower-defence wave heading for the exit: running A* 200 times is wasteful. Instead run **one** search outward *from the goal* over the whole map (BFS for uniform cost, Dijkstra for weighted), producing an **integration field** (distance to goal per cell), then a **flow field** (each cell points at its lowest-distance neighbour). Every unit just reads the vector of the cell it stands in. Red Blob Games popularised this for tower defence; the roguelike community calls the distance part a "Dijkstra map".

**When to use vs simpler options.** Few units, different goals → A* per unit. Many units, same goal (or a few goals) → flow field. Goal moves every frame (the player) → recompute only when the player changes cell, possibly spread over frames, or use a coarse field.

**Complexity.** O(cells) to build (O(cells log cells) for Dijkstra), O(1) per unit per frame to follow.

**Code (GDScript).**

Not run — check before use.
```gdscript
class_name FlowField

const DIRS4: Array[Vector2i] = [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]
const DIRS8: Array[Vector2i] = [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1),
	Vector2i(1, 1), Vector2i(1, -1), Vector2i(-1, 1), Vector2i(-1, -1)]

# walkable[y][x] -> bool. Returns { Vector2i cell: Vector2 direction }.
static func build(walkable: Array, size: Vector2i, goal: Vector2i) -> Dictionary:
	var dist := {}                                     # integration field
	dist[goal] = 0
	var queue: Array[Vector2i] = [goal]
	var head := 0
	while head < queue.size():
		var c: Vector2i = queue[head]
		head += 1
		for d in DIRS4:
			var n: Vector2i = c + d
			if n.x >= 0 and n.y >= 0 and n.x < size.x and n.y < size.y \
					and walkable[n.y][n.x] and not dist.has(n):
				dist[n] = dist[c] + 1
				queue.append(n)

	var flow := {}
	for key in dist:
		var cell: Vector2i = key
		var best: Vector2i = cell
		var best_d: int = dist[cell]
		for d in DIRS8:
			var n: Vector2i = cell + d
			if dist.has(n) and dist[n] < best_d:
				# avoid cutting corners diagonally past walls
				if d.x != 0 and d.y != 0 and not (dist.has(cell + Vector2i(d.x, 0)) and dist.has(cell + Vector2i(0, d.y))):
					continue
				best = n
				best_d = dist[n]
		flow[cell] = Vector2(best - cell).normalized() if best != cell else Vector2.ZERO
	return flow

# Unit update:
# var cell := Vector2i(floor(position.x / TILE), floor(position.y / TILE))
# var dir: Vector2 = flow.get(cell, Vector2.ZERO)
# velocity = velocity.lerp(dir * speed, 0.2)     # combine with separation from section 3
# Test: on an open map every arrow points roughly toward the goal; cells walled off get no entry.
```

**Pitfalls.** Units clump into single-file lines along the field; add separation steering. Large maps: use a coarse field plus local steering, or sectors (Elijah Emerson's "Crowd Pathfinding and Steering Using Flow Field Tiles" in *Game AI Pro*, **unverified** chapter details). Dictionary-keyed fields are slow in GDScript for 1,000 × 1,000 maps; use `PackedInt32Array` indexed by `y * w + x`.

**References.** Amit Patel, "Flow Field Pathfinding for Tower Defense", Red Blob Games, first published 2014-02 (updated 2020) — <https://www.redblobgames.com/pathfinding/tower-defense/> (confirmed: one BFS from the goal shared by all enemies). Brian Walker, "The Incredible Power of Dijkstra Maps" (RogueBasin article, 2010).

---

## 8. Navmeshes - concept

**What it solves.** Grids waste memory on big open 3D levels and can't represent slopes, bridges and multiple floors well. A **navigation mesh** covers walkable surfaces with convex polygons. Pathfinding runs A* over the polygon adjacency graph, then the **funnel algorithm** ("string pulling") turns the corridor of polygons into the shortest line of waypoints through the portals between them.

**How navmeshes are built.** Recast (Mikko Mononen) voxelises the level geometry, marks walkable voxels by slope and clearance for a given agent radius/height/step height, builds regions, traces contours and triangulates them into polygons. Detour (same author) does queries: nearest polygon, path, raycast along the mesh. Agents of different sizes need different meshes (or erosion settings).

**What you actually use.**
- **Godot 4:** `NavigationRegion2D/3D` (bake a `NavigationPolygon`/`NavigationMesh`), `NavigationAgent2D/3D` for path following and avoidance (RVO-based), all on `NavigationServer`.
- **Unity:** AI Navigation package (`NavMeshSurface`, `NavMeshAgent`), Recast-derived.
- **Roblox:** `PathfindingService` builds and queries the navmesh for you; `PathfindingModifier` and `Costs` tune it; waypoints include `Jump` actions.
- **Custom engines:** recastnavigation (C++) or DotRecast (C# port, **unverified** status).

**Local avoidance.** Navmesh paths don't stop agents bumping into each other. RVO/ORCA computes, per agent, a velocity that avoids collisions with neighbours assuming they cooperate. Godot uses the RVO2 library for this.

**Pitfalls.** Rebake after level changes (or use dynamic obstacles/carving). Agent radius mismatches cause agents to hug walls or get stuck in doorways. Off-mesh links (jumps, ladders, teleporters) must be authored. On Roblox, `ComputeAsync` can fail or return `NoPath`; always handle `path.Status` and re-path when `Blocked` fires.

**References.** Mikko Mononen, recastnavigation (github.com/recastnavigation/recastnavigation) and his 2010 blog post "Simple Stupid Funnel Algorithm" (digestingduck.blogspot.com). Lee & Preparata, "Euclidean shortest paths in the presence of rectilinear barriers", *Networks* 14(3), 1984 (funnel origins). van den Berg, Guy, Lin & Manocha, "Reciprocal n-body collision avoidance", *Robotics Research* (ISRR 2009, published 2011) (ORCA). Godot docs, "Using NavigationAgents".

---

## 9. Spatial hashing

**What it solves.** "Which entities are within 10 studs of me?" for every entity is O(n²) by brute force. A **spatial hash** divides space into uniform cells and stores each entity in the cell(s) it overlaps, keyed by hashing the cell coordinates into a table. Queries look only at nearby cells. Unlike a fixed grid array, it handles unbounded worlds (only occupied cells use memory).

**When to use vs simpler options.** Under ~100 entities: brute force is fine. Roblox parts: use the engine's spatial queries (`workspace:GetPartBoundsInRadius`, `GetPartBoundsInBox` with `OverlapParams`), which use the physics broadphase. Use a spatial hash for entities that are not physics parts (data-only projectiles, NPC logic positions, server-side simulation), and when objects are roughly the same size. Very mixed sizes → BVH (section 11) or a loose quadtree.

**Complexity.** Insert/remove/move O(1). Query O(cells covered + entities in them). Cell size ≈ the typical query radius (or object size) is a good start.

**Code (Luau, XZ-plane hash for Roblox entities).**

Not run — check before use.
```lua
--!strict
local SpatialHash = {}
SpatialHash.__index = SpatialHash

-- Numeric cell keys: exact in a double for cell coords within +-524,288 cells.
local OFFSET, SPAN = 524288, 1048576
local function cellKey(cx: number, cz: number): number
	return (cx + OFFSET) + (cz + OFFSET) * SPAN
end

function SpatialHash.new(cellSize: number)
	return setmetatable({ cellSize = cellSize, cells = {}, where = {} }, SpatialHash)
end

function SpatialHash:cellOf(p: Vector3): (number, number)
	return math.floor(p.X / self.cellSize), math.floor(p.Z / self.cellSize)
end

function SpatialHash:insert(obj: any, pos: Vector3)
	local k = cellKey(self:cellOf(pos))
	local cell = self.cells[k]
	if not cell then
		cell = {}
		self.cells[k] = cell
	end
	cell[obj] = pos
	self.where[obj] = k
end

function SpatialHash:remove(obj: any)
	local k = self.where[obj]
	if not k then return end
	local cell = self.cells[k]
	cell[obj] = nil
	if next(cell) == nil then self.cells[k] = nil end
	self.where[obj] = nil
end

function SpatialHash:move(obj: any, pos: Vector3)
	local k = cellKey(self:cellOf(pos))
	if self.where[obj] == k then
		self.cells[k][obj] = pos                       -- same cell: just update the position
	else
		self:remove(obj)
		self:insert(obj, pos)
	end
end

function SpatialHash:queryRadius(center: Vector3, radius: number, out: { any }?): { any }
	local result = out or {}
	local r2 = radius * radius
	local minX, minZ = self:cellOf(center - Vector3.new(radius, 0, radius))
	local maxX, maxZ = self:cellOf(center + Vector3.new(radius, 0, radius))
	for cz = minZ, maxZ do
		for cx = minX, maxX do
			local cell = self.cells[cellKey(cx, cz)]
			if cell then
				for obj, p in cell do
					local dx, dz = p.X - center.X, p.Z - center.Z
					if dx * dx + dz * dz <= r2 then table.insert(result, obj) end
				end
			end
		end
	end
	return result
end

-- Test: insert 1,000 random points, compare queryRadius against a brute-force loop for 100
-- random queries; results must match as sets.
return SpatialHash
```

**Pitfalls.** Large objects spanning many cells must be inserted in every cell they overlap (and deduplicated in queries), or stored by centre with the query radius enlarged by the max object radius. Cell size far smaller than the query radius scans many empty cells; far larger returns too many candidates. String keys (`cx .. "," .. cz`) allocate per lookup in Luau; numeric keys avoid that.

**References.** Teschner, Heidelberger, Müller, Pomeranets & Gross, "Optimized Spatial Hashing for Collision Detection of Deformable Objects", *Vision, Modeling, and Visualization (VMV) 2003*. Christer Ericson, *Real-Time Collision Detection* (Morgan Kaufmann, 2004), chapter 7 "Spatial Partitioning" (7.1 uniform grids and hashing). Nystrom, *Game Programming Patterns*, "Spatial Partition" — <https://gameprogrammingpatterns.com/spatial-partition.html>.

---

## 10. Quadtrees and octrees

**What it solves.** Adaptive spatial partitioning: a square is split into four children (eight cubes in 3D for an octree) only where there are many objects. Dense areas get fine cells, empty areas stay coarse. Uses: point queries in unevenly distributed worlds (cities vs empty desert), map LOD, image compression, Barnes-Hut gravity simulation, culling.

**When to use vs simpler options.** Spatial hash is simpler and usually faster for moving objects of similar size. Quadtrees win when density varies wildly or you need hierarchical queries (LOD, "everything in this region at coarse resolution"). Engines' physics already use their own broadphase (BVH in Godot's default physics, for example), so don't rebuild it for physics objects.

**Complexity.** Insert/query O(depth + results) for well-distributed points; depth is about log4(n). Degenerate inputs (many identical points) need a max depth.

**Code (GDScript, point quadtree).**

Not run — check before use.
```gdscript
class_name QuadTree
extends RefCounted

const CAPACITY := 8
const MAX_DEPTH := 8

var bounds: Rect2
var depth: int
var points: Array = []                  # entries: [Vector2, payload]
var children: Array[QuadTree] = []

func _init(b: Rect2, d: int = 0) -> void:
	bounds = b
	depth = d

func insert(p: Vector2, payload: Variant) -> bool:
	if not bounds.has_point(p):          # has_point excludes the right/bottom edges
		return false
	if children.is_empty():
		if points.size() < CAPACITY or depth >= MAX_DEPTH:
			points.append([p, payload])
			return true
		_subdivide()
	for c in children:
		if c.insert(p, payload):
			return true
	return false

func _subdivide() -> void:
	var half := bounds.size / 2.0
	var o := bounds.position
	for offset: Vector2 in [Vector2.ZERO, Vector2(half.x, 0.0), Vector2(0.0, half.y), half]:
		children.append(QuadTree.new(Rect2(o + offset, half), depth + 1))
	for e in points:
		for c in children:
			if c.insert(e[0], e[1]):
				break
	points.clear()

func query(area: Rect2, out: Array) -> void:
	if not bounds.intersects(area, true):
		return
	for e in points:
		if area.has_point(e[0]):
			out.append(e[1])
	for c in children:
		c.query(area, out)

# var tree := QuadTree.new(Rect2(0, 0, 1024, 1024))
# for i in 500: tree.insert(Vector2(randf() * 1024, randf() * 1024), i)
# var found := []
# tree.query(Rect2(100, 100, 50, 50), found)
# Test: compare found against a brute-force filter over all 500 points.
```

**Pitfalls.** Points exactly on the outer right/bottom edge are rejected by `has_point`; make root bounds slightly larger than the world. Moving objects: remove and reinsert, or rebuild each frame (often fast enough for a few thousand points). Objects with size need a **loose quadtree** (children overlap) or storage at the smallest node that fully contains them.

**References.** Finkel & Bentley, "Quad trees: a data structure for retrieval on composite keys", *Acta Informatica* 4(1), 1974. Meagher, "Geometric modeling using octree encoding", *Computer Graphics and Image Processing* 19(2), 1982. Ericson, *Real-Time Collision Detection*, chapter 7.3 "Trees" (quadtrees, octrees, loose octrees). Samet, *Foundations of Multidimensional and Metric Data Structures* (2006).

---

## 11. Bounding volume hierarchies

**What it solves.** A tree of bounding boxes over *objects* (not space): each node's box encloses its children. Queries (ray casts, overlap tests, frustum culling) skip whole subtrees whose box misses. BVHs handle objects of wildly different sizes gracefully and are the standard for ray tracing and for many physics broadphases (dynamic AABB trees in Box2D and Bullet).

**Building.** Top-down: compute the bounds of all items, split along the longest axis at the median (simple, below) or using the **surface area heuristic** (SAH: choose the split that minimises expected traversal cost ≈ area × count of each side; best quality), recurse until a leaf holds a few items. Dynamic scenes: refit boxes bottom-up each frame and rebuild occasionally, or use an incremental dynamic AABB tree.

**When to use vs simpler options.** Static level geometry for custom raycasts (a voxel or tile engine, server-side line-of-sight) → BVH. Mostly uniform moving entities → spatial hash. Engine physics objects → the engine's queries.

**Complexity.** Build O(n log n) (median split with sort per level is O(n log² n) as written below; fine for static data). Query O(log n + results) typical.

**Code (C#, System.Numerics, static median-split BVH with AABB queries).**

Not run — check before use.
```csharp
using System.Numerics;

public readonly record struct Aabb(Vector3 Min, Vector3 Max)
{
    public static Aabb Union(Aabb a, Aabb b) => new(Vector3.Min(a.Min, b.Min), Vector3.Max(a.Max, b.Max));
    public Vector3 Center => (Min + Max) * 0.5f;
    public bool Overlaps(Aabb o) =>
        Min.X <= o.Max.X && Max.X >= o.Min.X &&
        Min.Y <= o.Max.Y && Max.Y >= o.Min.Y &&
        Min.Z <= o.Max.Z && Max.Z >= o.Min.Z;
}

public sealed class Bvh
{
    private sealed class Node
    {
        public Aabb Box;
        public Node? Left, Right;
        public int Start, Count;          // Count > 0 means leaf
    }

    private const int LeafSize = 4;
    private readonly (Aabb Box, int Id)[] _items;
    private readonly Node? _root;

    public Bvh(IEnumerable<(Aabb Box, int Id)> items)
    {
        _items = items.ToArray();
        _root = _items.Length > 0 ? Build(0, _items.Length) : null;
    }

    private Node Build(int start, int count)
    {
        var box = _items[start].Box;
        for (int i = start + 1; i < start + count; i++) box = Aabb.Union(box, _items[i].Box);
        var node = new Node { Box = box, Start = start, Count = count };
        if (count <= LeafSize) return node;

        var ext = box.Max - box.Min;
        int axis = ext.X >= ext.Y && ext.X >= ext.Z ? 0 : ext.Y >= ext.Z ? 1 : 2;
        Array.Sort(_items, start, count, Comparer<(Aabb Box, int Id)>.Create(
            (a, b) => Axis(a.Box.Center, axis).CompareTo(Axis(b.Box.Center, axis))));

        int half = count / 2;                                   // median split
        node.Left = Build(start, half);
        node.Right = Build(start + half, count - half);
        node.Count = 0;
        return node;
    }

    private static float Axis(Vector3 v, int axis) => axis == 0 ? v.X : axis == 1 ? v.Y : v.Z;

    public void Query(Aabb area, List<int> results)
    {
        if (_root is null) return;
        var stack = new Stack<Node>();
        stack.Push(_root);
        while (stack.Count > 0)
        {
            var n = stack.Pop();
            if (!n.Box.Overlaps(area)) continue;
            if (n.Count > 0)
            {
                for (int i = n.Start; i < n.Start + n.Count; i++)
                    if (_items[i].Box.Overlaps(area)) results.Add(_items[i].Id);
            }
            else
            {
                stack.Push(n.Left!);
                stack.Push(n.Right!);
            }
        }
    }
}

// Test: 10,000 random boxes; for 1,000 random query boxes, Query results must equal a brute-force
// filter. Benchmark both with BenchmarkDotNet; the BVH should win by a large factor.
```

**Pitfalls.** Median split on badly clustered data gives poor trees; use SAH for static geometry that is queried a lot. Unity's `Vector3` and Godot's C# `Vector3` differ from `System.Numerics.Vector3` (method names); adapt. Degenerate boxes (zero size) are fine; NaN boxes poison the tree.

**References.** Ericson, *Real-Time Collision Detection* (2004), chapter 6 "Bounding Volume Hierarchies". Pharr, Jakob & Humphreys, *Physically Based Rendering*, 4th ed. (2023), chapter 7 "Primitives and Intersection Acceleration" (BVH construction with SAH), free online at pbr-book.org (**unverified** chapter number for the 4th edition). Goldsmith & Salmon, "Automatic creation of object hierarchies for ray tracing", *IEEE Computer Graphics and Applications* 7(5), 1987. MacDonald & Booth, "Heuristics for ray tracing using space subdivision", *The Visual Computer* 6(3), 1990 (SAH).

---

## 12. Sweep and prune

**What it solves.** Broadphase collision for many moving AABBs: sort boxes by their minimum on one axis, sweep along it keeping an "active" list of boxes whose interval still overlaps; only active pairs need a full overlap check. Objects move a little each frame, so the sorted order barely changes and **insertion sort** re-sorts in near-linear time (temporal coherence).

**When to use vs simpler options.** Many objects spread along one axis (side-scrollers, racing games) → SAP shines. Objects clumped on all axes → spatial hash or BVH. Engine physics → already done for you.

**Complexity.** O(n log n) first sort, then ~O(n + k) per frame with insertion sort (k = overlapping pairs); worst case O(n²) when everything overlaps on the sweep axis.

**Code (GDScript, single-axis SAP producing candidate pairs).**

Not run — check before use.
```gdscript
# Returns overlapping pairs (i < j) among Rect2 boxes.
static func sweep_and_prune(boxes: Array[Rect2]) -> Array[Vector2i]:
	var order: Array = range(boxes.size())
	order.sort_custom(func(a: int, b: int) -> bool: return boxes[a].position.x < boxes[b].position.x)
	var active: Array = []
	var pairs: Array[Vector2i] = []
	for i: int in order:
		var bi: Rect2 = boxes[i]
		var min_x := bi.position.x
		active = active.filter(func(j: int) -> bool: return boxes[j].end.x >= min_x)   # drop finished intervals
		for j: int in active:
			if bi.intersects(boxes[j], true):                 # confirm on the other axis
				pairs.append(Vector2i(mini(i, j), maxi(i, j)))
		active.append(i)
	return pairs

# Test: 300 random rects; the pair set must equal the brute-force O(n^2) result.
# Per-frame version: keep `order` between frames and re-sort it with insertion sort.
```

**Pitfalls.** Choose the axis with the most spread (or alternate by variance). Using strict comparisons inconsistently makes touching boxes appear and disappear between frames. Rebuilding pairs from scratch each frame loses the coherence benefit; track pair start/end events if you need enter/exit callbacks.

**References.** David Baraff, *Dynamic Simulation of Non-Penetrating Rigid Bodies*, PhD thesis, Cornell University, 1992 (sort-and-sweep with coherence). Cohen, Lin, Manocha & Ponamgi, "I-COLLIDE: an interactive and exact collision detection system for large-scale environments", *Symposium on Interactive 3D Graphics 1995*. Ericson, *Real-Time Collision Detection*, chapter 7.5 "Sort and Sweep Methods".

---

## 13. Collision tests - AABB, SAT and raycasts

**What it solves.** The exact "do these two shapes touch, and how do I push them apart?" after the broadphase. Plus rays: bullets, line of sight, mouse picking, ground checks.

**The core tests.**
- **AABB vs AABB:** overlap on every axis. Cheapest test; use for tiles and broadphase.
- **Circle vs circle:** `distance² < (r1 + r2)²`. Avoid `sqrt`.
- **Separating Axis Theorem (SAT):** two convex shapes are disjoint if and only if some axis exists on which their projections don't overlap. In 2D, the candidate axes are the edge normals of both polygons. The smallest overlap across axes gives the **minimum translation vector** (MTV) for resolution.
- **Ray vs AABB (slab test):** intersect the ray with each pair of parallel planes, keep the latest entry and earliest exit; hit if entry ≤ exit and exit ≥ 0.
- **Grid/voxel raycast:** step cell to cell with the DDA of Amanatides & Woo instead of sampling points along the ray (no missed thin walls).
- **GJK/EPA** for general convex shapes in 3D (what physics engines use); don't hand-roll unless you're writing a physics engine.

**When to use vs simpler options.** If the engine has the query, use it: Godot `PhysicsDirectSpaceState2D/3D.intersect_ray(PhysicsRayQueryParameters2D.create(from, to))`, `Geometry2D` helpers; Roblox `workspace:Raycast(origin, direction, RaycastParams)` (direction length = max distance), `Shapecast`/`Blockcast`/`Spherecast`; Unity `Physics.Raycast`. Write your own for data-only simulations, tile maps, deterministic server sims, and custom shapes.

**Complexity.** AABB/circle O(1). SAT O((n + m) × (n + m)) for polygons with n and m vertices (axes × projections). Slab test O(dimensions).

**Code (GDScript).**

Not run — check before use.
```gdscript
class_name Collide

static func circles(a: Vector2, ra: float, b: Vector2, rb: float) -> bool:
	return a.distance_squared_to(b) < (ra + rb) * (ra + rb)

static func _project(poly: PackedVector2Array, axis: Vector2) -> Vector2:
	var mn := INF
	var mx := -INF
	for p: Vector2 in poly:
		var d := p.dot(axis)
		mn = minf(mn, d)
		mx = maxf(mx, d)
	return Vector2(mn, mx)

static func _centroid(poly: PackedVector2Array) -> Vector2:
	var c := Vector2.ZERO
	for p: Vector2 in poly:
		c += p
	return c / poly.size()

# Minimum translation vector to push convex polygon `a` out of `b`; Vector2.ZERO if separated.
static func sat_convex(a: PackedVector2Array, b: PackedVector2Array) -> Vector2:
	var best_depth := INF
	var best_axis := Vector2.ZERO
	for poly: PackedVector2Array in [a, b]:
		for i in poly.size():
			var edge: Vector2 = poly[(i + 1) % poly.size()] - poly[i]
			var axis := Vector2(-edge.y, edge.x).normalized()
			var pa := _project(a, axis)
			var pb := _project(b, axis)
			var overlap := minf(pa.y, pb.y) - maxf(pa.x, pb.x)
			if overlap <= 0.0:
				return Vector2.ZERO                       # found a separating axis
			if overlap < best_depth:
				best_depth = overlap
				best_axis = axis
	if (_centroid(a) - _centroid(b)).dot(best_axis) < 0.0:
		best_axis = -best_axis                            # point from b towards a
	return best_axis * best_depth

# Slab test. Returns distance along `dir` (in units of dir's length) to the first hit, or -1.0.
static func ray_vs_aabb(origin: Vector2, dir: Vector2, box: Rect2) -> float:
	var t_min := 0.0
	var t_max := INF
	for axis in 2:
		var o: float = origin[axis]
		var d: float = dir[axis]
		var lo: float = box.position[axis]
		var hi: float = box.end[axis]
		if absf(d) < 1e-9:
			if o < lo or o > hi:
				return -1.0                               # parallel and outside this slab
		else:
			var t1 := (lo - o) / d
			var t2 := (hi - o) / d
			if t1 > t2:
				var tmp := t1
				t1 = t2
				t2 = tmp
			t_min = maxf(t_min, t1)
			t_max = minf(t_max, t2)
			if t_min > t_max:
				return -1.0
	return t_min                                          # 0.0 if the origin is inside the box

# Tests:
# two unit squares offset by (0.5, 0) -> sat_convex returns length 0.5 along x
# ray_vs_aabb(Vector2(-5, 0.5), Vector2(1, 0), Rect2(0, 0, 1, 1)) == 5.0
# ray_vs_aabb(Vector2(-5, 3), Vector2(1, 0), Rect2(0, 0, 1, 1)) == -1.0
```

**Pitfalls.** SAT needs **convex** shapes: decompose concave ones. Polygon winding must be consistent for normals to point outward (the MTV direction fix above makes this less fragile). Fast objects tunnel through thin walls between frames: use swept tests / raycasts from previous to current position, or the engine's continuous collision detection. Resolve the smallest-penetration axis per contact, but iterate a few times when many contacts interact.

**References.** Ericson, *Real-Time Collision Detection* (2004): chapter 4 (bounding volumes, AABB tests), 5.3 (ray vs AABB slab test), 5.2.1 and 9 (SAT and convexity-based methods). Gottschalk, Lin & Manocha, "OBBTree: a hierarchical structure for rapid interference detection", *SIGGRAPH 1996* (SAT for OBBs). Amanatides & Woo, "A Fast Voxel Traversal Algorithm for Ray Tracing", *Eurographics 1987*. Gilbert, Johnson & Keerthi, "A fast procedure for computing the distance between complex objects in three-dimensional space", *IEEE Journal of Robotics and Automation* 4(2), 1988 (GJK). Also see [[Physics and Collision Basics]] and [[Game Maths Essentials]].

---

## 14. Noise - value, Perlin, simplex and fBm

**What it solves.** Smooth, natural-looking randomness: terrain heights, cave density, cloud textures, wind, camera shake, biome boundaries. Unlike `random()`, coherent noise gives nearby inputs similar outputs.

**The family.**
- **Value noise:** a random value at each integer lattice point, smoothly interpolated. Cheap; blockier look.
- **Perlin (gradient) noise** (Perlin 1985; "Improving Noise" 2002): a random *gradient* at each lattice point; the output is the interpolated dot products of gradients with offsets. The 2002 version uses the fade curve `6t⁵ − 15t⁴ + 10t³` (continuous second derivative) and a fixed gradient set. Output is **0 at every integer lattice point**.
- **Simplex noise** (Perlin 2001): uses a simplex grid (triangles in 2D, tetrahedra in 3D) instead of squares/cubes: fewer directional artefacts and cheaper in higher dimensions (O(n²) vs O(2ⁿ) corners). Stefan Gustavson's "Simplex noise demystified" (2005) is the standard explanation. **OpenSimplex2** is a popular open alternative.
- **Worley (cellular) noise** (Worley 1996): distance to the nearest random feature point; gives cells, cracks, stones.
- **fBm** (fractal Brownian motion): sum several *octaves* of noise, each with double the frequency (`lacunarity` ≈ 2) and half the amplitude (`gain`/persistence ≈ 0.5). Variants: **ridged** (`1 − |noise|`) for mountain ridges, **domain warping** (feed noise into the input of noise) for swirly, organic shapes (Inigo Quilez's articles).

**What engines give you.** Godot: `FastNoiseLite` (Perlin, Simplex, Simplex Smooth, Cellular, Value, Value Cubic; fractal types FBM, Ridged, Ping-Pong; domain warp) with a `seed`. Roblox: `math.noise(x, y, z)` (Perlin; returns 0 at integer inputs, so offset inputs by fractions and use a per-seed offset). Unity: `Mathf.PerlinNoise` (2D, 0..1) and `Unity.Mathematics.noise` (simplex/cellular).

**When to use vs simpler options.** Use the engine's noise unless you need identical results across engines/platforms (server and client in different languages) or a custom seedable implementation in Luau. Write your own in that case, as below.

**Complexity.** O(2ⁿ) lattice corners per sample for Perlin/value in n dimensions; fBm multiplies by octaves.

**Code (Luau, seeded value noise, improved Perlin 2D and fBm).**

Not run — check before use.
```lua
--!strict
local Noise = {}
Noise.__index = Noise

local GRADS = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 }, { 1, 1 }, { -1, 1 }, { 1, -1 }, { -1, -1 } }

function Noise.new(seed: number)
	local rng = Random.new(seed)
	local p = table.create(256, 0)
	for i = 1, 256 do p[i] = i - 1 end
	for i = 256, 2, -1 do                             -- Fisher-Yates shuffle of 0..255
		local j = rng:NextInteger(1, i)
		p[i], p[j] = p[j], p[i]
	end
	local perm: { [number]: number } = {}
	for i = 0, 511 do perm[i] = p[(i % 256) + 1] end  -- 0-based, doubled so index math never wraps
	return setmetatable({ perm = perm }, Noise)
end

local function fade(t: number): number return t * t * t * (t * (t * 6 - 15) + 10) end
local function lerp(a: number, b: number, t: number): number return a + (b - a) * t end
local function grad(hash: number, x: number, y: number): number
	local g = GRADS[(hash % 8) + 1]
	return g[1] * x + g[2] * y
end

-- Improved Perlin noise, roughly in [-1, 1]; exactly 0 at integer coordinates.
function Noise:perlin2(x: number, y: number): number
	local perm = self.perm
	local xi, yi = math.floor(x), math.floor(y)
	local xf, yf = x - xi, y - yi
	xi, yi = xi % 256, yi % 256                       -- Luau % is floored: negatives wrap correctly
	local aa = perm[perm[xi] + yi]
	local ab = perm[perm[xi] + yi + 1]
	local ba = perm[perm[xi + 1] + yi]
	local bb = perm[perm[xi + 1] + yi + 1]
	local u, v = fade(xf), fade(yf)
	local x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u)
	local x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u)
	return lerp(x1, x2, v)
end

-- Value noise in [0, 1].
function Noise:value2(x: number, y: number): number
	local perm = self.perm
	local xi, yi = math.floor(x), math.floor(y)
	local u, v = fade(x - xi), fade(y - yi)
	xi, yi = xi % 256, yi % 256
	local function r(ix: number, iy: number): number return perm[perm[ix] + iy] / 255 end
	return lerp(lerp(r(xi, yi), r(xi + 1, yi), u), lerp(r(xi, yi + 1), r(xi + 1, yi + 1), u), v)
end

-- Fractal Brownian motion over Perlin, normalised back to roughly [-1, 1].
function Noise:fbm2(x: number, y: number, octaves: number?, lacunarity: number?, gain: number?): number
	local oct, lac, g = octaves or 5, lacunarity or 2, gain or 0.5
	local sum, amp, freq, norm = 0, 1, 1, 0
	for _ = 1, oct do
		sum += amp * self:perlin2(x * freq, y * freq)
		norm += amp
		amp *= g
		freq *= lac
	end
	return sum / norm
end

-- Terrain: height = 40 * noise:fbm2(worldX / 128, worldZ / 128)
-- Tests: same seed -> identical outputs; perlin2(3, 7) == 0; outputs stay within [-1.1, 1.1]
-- over 100,000 random samples; neighbouring samples 0.01 apart differ by a small amount.
return Noise
```

**Pitfalls.** Sampling Perlin at integer coordinates (all zeros, a classic Roblox `math.noise` bug). Feeding world coordinates directly (frequency far too high: noise looks like static); divide by a scale. Using a different noise library on server and client gives different worlds; generate on one side or use the same code. The simplex-noise patent (US 6,867,776) is commonly reported to have expired in 2022 (**unverified**); OpenSimplex2 avoids the question.

**References.** Ken Perlin, "An image synthesizer", *SIGGRAPH 1985*; "Improving noise", *SIGGRAPH 2002* (ACM TOG 21(3)). Stefan Gustavson, "Simplex noise demystified", Linköping University, 2005-03-22 (confirmed; copy at cgvr.cs.uni-bremen.de/teaching/cg_literatur/simplexnoise.pdf). Steven Worley, "A cellular texture basis function", *SIGGRAPH 1996*. Ebert, Musgrave, Peachey, Perlin & Worley, *Texturing and Modeling: A Procedural Approach*, 3rd ed. (2003) (fBm, ridged multifractals). Red Blob Games, "Making maps with noise functions" (2015). Inigo Quilez, "Domain warping" article (iquilezles.org).

---

## 15. Poisson disc sampling

**What it solves.** Scatter points (trees, rocks, enemies, stars, loot) so no two are closer than `r`, while still looking random. Uniform random points clump and leave gaps; a jittered grid looks gridded. Poisson disc ("blue noise") looks natural.

**Bridson's algorithm** (SIGGRAPH 2007 sketch): a background grid with cell size `r / √2` (so each cell holds at most one point), an "active" list. Repeatedly pick a random active point, try `k` (≈30) random candidates in the annulus `[r, 2r)` around it; accept the first candidate not within `r` of any existing point (checking only nearby grid cells); if all `k` fail, retire the active point. Linear time in the number of points, any dimension.

**When to use vs simpler options.** A handful of objects: random points with rejection ("try again if too close") is fine. Hundreds to tens of thousands: Bridson. Variable density (denser forest near rivers): vary `r` per point from a noise or density map (then the grid cell must use the minimum `r`).

**Complexity.** O(n × k) where n is the number of output points.

**Code (GDScript).**

Not run — check before use.
```gdscript
static func poisson_disc(size: Vector2, r: float, rng: RandomNumberGenerator, k: int = 30) -> PackedVector2Array:
	var cell := r / sqrt(2.0)
	var gw := int(ceil(size.x / cell))
	var gh := int(ceil(size.y / cell))
	var grid := PackedInt32Array()
	grid.resize(gw * gh)
	grid.fill(-1)
	var points := PackedVector2Array()
	var active: Array[int] = []

	var first := Vector2(rng.randf() * size.x, rng.randf() * size.y)
	points.append(first)
	active.append(0)
	grid[int(first.y / cell) * gw + int(first.x / cell)] = 0

	while not active.is_empty():
		var ai := rng.randi_range(0, active.size() - 1)
		var base := points[active[ai]]
		var placed := false
		for _attempt in k:
			var ang := rng.randf() * TAU
			var dist := r * (1.0 + rng.randf())        # annulus [r, 2r)
			var p := base + Vector2(cos(ang), sin(ang)) * dist
			if p.x < 0.0 or p.y < 0.0 or p.x >= size.x or p.y >= size.y:
				continue
			var gx := int(p.x / cell)
			var gy := int(p.y / cell)
			var ok := true
			for yy in range(maxi(gy - 2, 0), mini(gy + 3, gh)):
				for xx in range(maxi(gx - 2, 0), mini(gx + 3, gw)):
					var idx := grid[yy * gw + xx]
					if idx != -1 and points[idx].distance_squared_to(p) < r * r:
						ok = false
						break
				if not ok:
					break
			if ok:
				points.append(p)
				grid[gy * gw + gx] = points.size() - 1
				active.append(points.size() - 1)
				placed = true
				break
		if not placed:
			active[ai] = active[active.size() - 1]      # swap-remove, O(1)
			active.pop_back()
	return points

# Test: every pair of returned points is at least r apart (brute force on a small area), and the
# same seed gives the same points. 1000x1000 with r = 20 gives roughly 1,500-2,000 points.
```

**Pitfalls.** The annulus sample above is not area-uniform (more samples near `r`), which is common in implementations and fine visually. Dense output ("maximal" sampling) needs more attempts or a variant that guarantees coverage. Tiling: points near edges don't see points in neighbouring tiles; generate with a border or use wrap-around distance.

**References.** Robert Bridson, "Fast Poisson disk sampling in arbitrary dimensions", *ACM SIGGRAPH 2007 Sketches* — <https://www.cs.ubc.ca/~rbridson/docs/bridson-siggraph07-poissondisk.pdf> (confirmed: modified dart throwing, linear time, any dimension). Cook, "Stochastic sampling in computer graphics", *ACM Transactions on Graphics* 5(1), 1986 (Poisson disc and blue noise for sampling).

---

## 16. Wave function collapse

**What it solves.** Generate tile maps, buildings or levels that obey local adjacency rules ("road connects to road", "water only next to sand or water") and look like a sample. Maxim Gumin's WaveFunctionCollapse (2016) made it popular; it is constraint propagation with a "lowest entropy first" heuristic.

**Algorithm (simple tiled model).**
1. Every cell starts with all tiles possible.
2. **Observe:** pick the undecided cell with the lowest entropy (fewest/most constrained options; Shannon entropy with weights, plus a tiny random tie-breaker), and collapse it to one tile chosen by weight.
3. **Propagate:** for each changed cell, remove options in neighbours that no remaining option supports in that direction; push changed neighbours on a stack; repeat until stable.
4. If a cell runs out of options (**contradiction**), restart with a new seed (or backtrack).
5. Repeat until every cell has one tile.

The **overlapping model** instead learns N×N patterns from a sample image and uses those as tiles. Karth & Smith (2017) analysed WFC as constraint solving. Commercial games widely reported to use WFC-style generation include *Bad North* and *Townscaper* (**unverified** details).

**When to use vs simpler options.** Noise + thresholds for terrain; BSP/rooms-and-corridors or cellular automata for dungeons (see [[Procedural Generation Recipes]]). Use WFC when the output must satisfy many local tile-matching constraints (roads, rivers, pipes, building facades, autotile-heavy maps). It gives little global structure on its own: pre-place key tiles (constraints) for paths, entrances and goals.

**Complexity.** Roughly O(cells × tiles² × propagation steps) for the naive version below; Gumin's implementation maintains support counts (AC-4 style) to make propagation much cheaper. Contradiction rates rise with tight rules and big maps.

**Code (Luau, simple tiled model with restarts).**

Not run — check before use.
```lua
--!strict
local DIRS = { { 0, -1 }, { 1, 0 }, { 0, 1 }, { -1, 0 } }   -- up, right, down, left

-- allowed[t][d][t2] == true if tile t2 may sit in direction d of tile t (rules must be symmetric:
-- allowed[a][right][b] implies allowed[b][left][a]). weights[t] > 0.
-- Returns an array of tile ids (index = (y-1)*w + x) or nil on contradiction.
local function wfc(w: number, h: number, tileCount: number, weights: { number },
	allowed: { { { [number]: boolean } } }, rng: Random): { number }?
	local possible: { { boolean } } = {}
	local count: { number } = {}
	for i = 1, w * h do
		possible[i] = table.create(tileCount, true)
		count[i] = tileCount
	end

	local function entropy(i: number): number
		local sum, sumLog = 0, 0
		for t = 1, tileCount do
			if possible[i][t] then
				local wt = weights[t]
				sum += wt
				sumLog += wt * math.log(wt)
			end
		end
		return math.log(sum) - sumLog / sum + rng:NextNumber() * 1e-6
	end

	local function propagate(start: number): boolean
		local stack = { start }
		while #stack > 0 do
			local i = table.remove(stack) :: number
			local x, y = (i - 1) % w + 1, (i - 1) // w + 1
			for d = 1, 4 do
				local nx, ny = x + DIRS[d][1], y + DIRS[d][2]
				if nx >= 1 and nx <= w and ny >= 1 and ny <= h then
					local j = (ny - 1) * w + nx
					local changed = false
					for t2 = 1, tileCount do
						if possible[j][t2] then
							local supported = false
							for t = 1, tileCount do
								if possible[i][t] and allowed[t][d][t2] then
									supported = true
									break
								end
							end
							if not supported then
								possible[j][t2] = false
								count[j] -= 1
								changed = true
								if count[j] == 0 then return false end   -- contradiction
							end
						end
					end
					if changed then table.insert(stack, j) end
				end
			end
		end
		return true
	end

	while true do
		local best, bestE = nil :: number?, math.huge
		for i = 1, w * h do
			if count[i] > 1 then
				local e = entropy(i)
				if e < bestE then best, bestE = i, e end
			end
		end
		if best == nil then break end                                    -- fully collapsed

		local total = 0
		for t = 1, tileCount do if possible[best][t] then total += weights[t] end end
		local roll = rng:NextNumber() * total
		local chosen = 0
		for t = 1, tileCount do
			if possible[best][t] then
				chosen = t
				roll -= weights[t]
				if roll <= 0 then break end
			end
		end
		for t = 1, tileCount do possible[best][t] = (t == chosen) end
		count[best] = 1
		if not propagate(best) then return nil end
	end

	local result = table.create(w * h, 0)
	for i = 1, w * h do
		for t = 1, tileCount do if possible[i][t] then result[i] = t end end
	end
	return result
end

-- Example: 1 = water, 2 = sand, 3 = grass. Water never touches grass directly.
local touches = { [1] = { 1, 2 }, [2] = { 1, 2, 3 }, [3] = { 2, 3 } }
local allowed = {}
for t = 1, 3 do
	allowed[t] = {}
	for d = 1, 4 do
		allowed[t][d] = {}
		for _, t2 in touches[t] do allowed[t][d][t2] = true end
	end
end
local map
for attempt = 1, 10 do
	map = wfc(20, 20, 3, { 3, 1, 3 }, allowed, Random.new(1234 + attempt))
	if map then break end
end
-- Test: for every pair of 4-neighbours in `map`, allowed[a][d][b] holds; same seed -> same map.
```

**Pitfalls.** Asymmetric rules cause constant contradictions; generate the reverse rules automatically. Big maps: generate in chunks with fixed borders, or the chance of a contradiction somewhere approaches 1. Luau scripts that run WFC on a big map in one frame will hit script timeouts; yield (`task.wait()`) between batches or generate offline.

**References.** Maxim Gumin, WaveFunctionCollapse (GitHub, 2016) — <https://github.com/mxgmn/WaveFunctionCollapse>. Karth & Smith, "WaveFunctionCollapse is constraint solving in the wild", *Proceedings of FDG 2017*. Mackworth, "Consistency in networks of relations", *Artificial Intelligence* 8(1), 1977 (arc consistency, the propagation idea). Boris the Brave's WFC tutorials (boristhebrave.com, **unverified** URLs).

---

## 17. Random numbers - PCG, seeds and shuffles

**What it solves.** Reproducible randomness (seeded runs, daily challenges, replays, procedural worlds that regenerate identically), fast quality randomness, and unbiased shuffles.

**Generators.**
- **PCG** (Melissa O'Neill, 2014): a 64-bit linear congruential generator whose output passes through a permutation (xorshift + random rotation). Small state, fast, passes TestU01. **PCG32** is used by Godot's `RandomNumberGenerator` (per Godot's docs) and many others.
- **xoshiro256\*\* / xoroshiro** (Blackman & Vigna): .NET's `Random.Shared` and unseeded `new Random()` use xoshiro since .NET 6; **seeded** `new Random(seed)` keeps the old algorithm for compatibility, so results are stable across .NET versions but the quality is older.
- **Roblox:** `Random.new(seed)` with `NextInteger(min, max)` (inclusive) and `NextNumber()` in [0, 1). Prefer it to `math.random`, because each `Random` object is an independent stream (**unverified**: which algorithm Roblox uses internally).
- **Security** (tokens, codes, anything players could profit from predicting in a competitive or paid context): a CSPRNG such as .NET `RandomNumberGenerator.GetInt32`, generated on the server.

**Seeding practice.**
- One RNG stream per system (world gen, loot, AI, cosmetics), each derived from the master seed. Otherwise adding one extra roll in combat changes every later dungeon.
- For position-based randomness ("is there a tree at (x, y)?"), don't keep an RNG at all: **hash (seed, x, y)** into a number (Squirrel Eiserloh's GDC 2017 talk "Noise-Based RNG"). Order-independent and chunk-friendly.
- Store the seed in saves and bug reports.

**Shuffles.** **Fisher-Yates** (Durstenfeld's in-place version): for `i` from last down to second, swap `i` with a random `j` in `[1, i]` (1-based). Two classic bugs: picking `j` from the whole array every time (biased) and "sort with a random comparator" (biased and can break some sort implementations). For less streaky randomness ("never three bad draws in a row"), use a **shuffle bag**: shuffle a bag of outcomes, deal them out, refill when empty (Tetris's 7-bag).

**Complexity.** O(1) per number; shuffle O(n).

**Code (C#, PCG32 and positional hashing; Luau shuffle).**

Not run — check before use.
```csharp
/// <summary>PCG32 (XSH RR 64/32), following O'Neill's reference pcg32_random_r / pcg32_srandom_r.</summary>
public struct Pcg32
{
    private ulong _state;
    private readonly ulong _inc;

    public Pcg32(ulong seed, ulong stream = 54)
    {
        _state = 0;
        _inc = (stream << 1) | 1;
        NextUInt();
        _state += seed;
        NextUInt();
    }

    public uint NextUInt()
    {
        ulong old = _state;
        _state = unchecked(old * 6364136223846793005UL + _inc);
        uint xorshifted = (uint)(((old >> 18) ^ old) >> 27);
        int rot = (int)(old >> 59);
        return (xorshifted >> rot) | (xorshifted << ((-rot) & 31));
    }

    /// <summary>Unbiased integer in [0, bound) by rejection (pcg32_boundedrand_r).</summary>
    public uint NextBounded(uint bound)
    {
        uint threshold = unchecked((0u - bound) % bound);
        while (true)
        {
            uint r = NextUInt();
            if (r >= threshold) return r % bound;
        }
    }

    public double NextDouble() => NextUInt() * (1.0 / 4294967296.0);   // [0, 1)
}

public static class PositionalRandom
{
    /// <summary>Order-independent random value for (seed, x, y): SplitMix64 finaliser over a combined key.</summary>
    public static ulong Hash(ulong seed, int x, int y)
    {
        ulong z = seed ^ ((ulong)(uint)x * 0x9E3779B97F4A7C15UL) ^ ((ulong)(uint)y * 0xC2B2AE3D27D4EB4FUL);
        z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9UL;
        z = (z ^ (z >> 27)) * 0x94D049BB133111EBUL;
        return z ^ (z >> 31);
    }

    public static double Unit(ulong seed, int x, int y) => (Hash(seed, x, y) >> 11) * (1.0 / (1UL << 53));
}

// Tests: two Pcg32(42) instances produce identical sequences; different streams differ.
// NextBounded(6) over 6 million draws: each face within ~0.2% of 1,000,000.
// bool tree = PositionalRandom.Unit(worldSeed, x, y) < 0.05;   // same answer in any chunk order
```

Not run — check before use.
```lua
--!strict
-- Fisher-Yates (Durstenfeld) shuffle, in place, unbiased.
local function shuffle<T>(t: { T }, rng: Random)
	for i = #t, 2, -1 do
		local j = rng:NextInteger(1, i)
		t[i], t[j] = t[j], t[i]
	end
end

-- Shuffle bag: every outcome appears once per cycle.
local function newBag<T>(items: { T }, rng: Random): () -> T
	local bag, index = {}, 0
	return function(): T
		if index == 0 then
			bag = table.clone(items)
			shuffle(bag, rng)
			index = #bag
		end
		local v = bag[index]
		index -= 1
		return v
	end
end

-- local nextPiece = newBag({ "I", "O", "T", "S", "Z", "J", "L" }, Random.new(seed))
-- Test: over 70 calls each piece appears exactly 10 times; the same seed repeats the sequence.
```

**Pitfalls.** `new Random()` per call in a loop (older .NET) gave identical values because of time-based seeding; use `Random.Shared` or one instance. `% n` on raw random integers is biased for n not dividing 2³²; use bounded methods (above, `Random.Next(n)`, `NextInteger`). Floating-point-derived seeds differ across platforms; seed with integers. Client-side RNG for anything valuable can be predicted or manipulated; roll on the server.

**References.** Melissa E. O'Neill, "PCG: A Family of Simple Fast Space-Efficient Statistically Good Algorithms for Random Number Generation", Harvey Mudd College technical report HMC-CS-2014-0905, 2014-09-05 — <https://www.pcg-random.org/pdf/hmc-cs-2014-0905.pdf> (confirmed). Blackman & Vigna, "Scrambled linear pseudorandom number generators", *ACM Transactions on Mathematical Software* 47(4), 2021. Durstenfeld, "Algorithm 235: Random permutation", *CACM* 7(7), 1964. Knuth, *TAOCP* Vol. 2, *Seminumerical Algorithms*, section 3.4.2. Squirrel Eiserloh, "Math for Game Programmers: Noise-Based RNG", GDC 2017 (talk). Godot docs, `RandomNumberGenerator`.

---

## 18. Weighted random and loot tables with honest odds

**What it solves.** Pick an item with probability proportional to its weight (common 70, rare 25, legendary 5), and tell players the truth about the odds, including pity systems.

**Methods.**
- **Cumulative weights + binary search:** build prefix sums once; draw `r` in `[0, total)`; find the first prefix sum greater than `r`. O(log n) per draw. The right default.
- **Linear scan:** subtract weights until below zero. O(n); fine for under ~20 entries.
- **Alias method** (Walker 1977; Vose 1991's linear-time construction): O(n) setup, O(1) per draw. For huge tables drawn millions of times (simulations, server-wide drops). Keith Schwarz's "Darts, Dice, and Coins" (2011) is the standard explanation with a numerically stable version.
- **Nested tables:** roll rarity first, then the item within that rarity. Easier to balance and to display.

**Honest odds checklist.**
- Display **exact per-roll probabilities** computed from the same table the server uses (`weight / total`), not hand-typed numbers. Show "1 in N" alongside percentages; round sensibly but never round a non-zero chance to "0%".
- If there is **pity** (guaranteed after N failures) or **soft pity** (odds rise after M), say so and show the *effective* rate. With base chance `p` and hard pity on roll `N`: **expected rolls = (1 − (1 − p)^N) / p**, effective rate = 1 / that. Example: p = 1%, N = 90 → expected ≈ 59.5 rolls, effective ≈ 1.68%.
- Same odds for every player: no hidden personalised odds, no "first pulls are boosted" without saying so.
- Platform rules: Apple's App Store guidelines and Google Play require disclosure of odds for paid random items; Roblox requires odds disclosure for paid random items in experiences; some countries restrict paid loot boxes (Belgium). Details change: see [[Dark Patterns and the Law - Regulation Tracker]] and [[Dark Patterns and Ethical Monetization]].
- Log every roll server-side (seed or outcome) so you can prove fairness and investigate complaints.

**Complexity.** Build O(n), draw O(log n) (or O(1) with alias).

**Code (Luau).**

Not run — check before use.
```lua
--!strict
type Entry = { item: string, weight: number }

local LootTable = {}
LootTable.__index = LootTable

function LootTable.new(entries: { Entry })
	local cumulative, total = table.create(#entries, 0), 0
	for i, e in entries do
		assert(e.weight > 0, "weights must be positive")
		total += e.weight
		cumulative[i] = total
	end
	return setmetatable({ entries = entries, cumulative = cumulative, total = total }, LootTable)
end

function LootTable:roll(rng: Random): string
	local r = rng:NextNumber() * self.total             -- [0, total)
	local lo, hi = 1, #self.cumulative
	while lo < hi do                                    -- first cumulative > r
		local mid = (lo + hi) // 2
		if self.cumulative[mid] > r then hi = mid else lo = mid + 1 end
	end
	return self.entries[lo].item
end

-- Exact odds to display, from the same data the server rolls with.
function LootTable:odds(): { { item: string, chance: number, oneIn: number } }
	local out = {}
	for _, e in self.entries do
		local p = e.weight / self.total
		table.insert(out, { item = e.item, chance = p, oneIn = 1 / p })
	end
	return out
end

-- Hard pity: base chance p, guaranteed on roll n. Returns expected rolls and effective rate.
local function pityStats(p: number, n: number): (number, number)
	local expected = (1 - (1 - p) ^ n) / p
	return expected, 1 / expected
end

-- Monte Carlo check that the table behaves as displayed.
local function verify(tbl, rolls: number, rng: Random)
	local seen = {}
	for _ = 1, rolls do
		local item = tbl:roll(rng)
		seen[item] = (seen[item] or 0) + 1
	end
	for _, o in tbl:odds() do
		local observed = (seen[o.item] or 0) / rolls
		print(o.item, string.format("expected %.3f%%  observed %.3f%%", o.chance * 100, observed * 100))
	end
end

-- local eggs = LootTable.new({ { item = "Common Cat", weight = 70 }, { item = "Rare Fox", weight = 25 },
--                              { item = "Legendary Dragon", weight = 5 } })
-- eggs:odds()  -> Dragon: chance 0.05, oneIn 20
-- pityStats(0.01, 90) -> about 59.5, 0.0168
-- verify(eggs, 1_000_000, Random.new(1))  -- each line within ~0.1 percentage points
```

**Pitfalls.** Changing weights for a live event without updating the displayed odds. "Luck boosts" that multiply one weight change *all* odds (the total changes); recompute and display. Floating-point weights like 0.1 + 0.2 summing oddly: use integer weights. Rolling on the client (exploitable on Roblox): always roll in a server script and send only the result.

**References.** Walker, "An efficient method for generating discrete random variables with general distributions", *ACM Transactions on Mathematical Software* 3(3), 1977. Vose, "A linear algorithm for generating random numbers with a given distribution", *IEEE Transactions on Software Engineering* 17(9), 1991. Keith Schwarz, "Darts, Dice, and Coins: Sampling from a Discrete Distribution", 2011-12-29 — <https://www.keithschwarz.com/darts-dice-coins/> (confirmed via references to it; full text not re-read). Also [[Core Loops, Progression and Rewards]].

---

## 19. Ratings and matchmaking - Elo, Glicko-2, TrueSkill

**What it solves.** Estimate player skill from results, predict match outcomes, and pair players for fair games.

**The systems.**
- **Elo** (Arpad Elo, 1960s; book 1978): expected score `E_A = 1 / (1 + 10^((R_B − R_A) / 400))`; after a game `R_A' = R_A + K × (S_A − E_A)` with `S` = 1 win, 0.5 draw, 0 loss. `K` ≈ 32 for new players, 16 or lower for established. Simple and well understood, but every player's uncertainty is the same.
- **Glicko / Glicko-2** (Mark Glickman, 1995 / 2001; worked example PDF 2013): adds a **rating deviation** (RD, uncertainty) per player that shrinks as they play and grows while inactive, and in Glicko-2 a **volatility** (how erratic their results are). System constant `τ` (tau) limits volatility change; Glickman suggests 0.3–1.2. Updates are per *rating period* (batch games), working best with roughly 10–15+ games per player per period. Used by many chess sites and games.
- **TrueSkill** (Herbrich, Minka & Graepel, Microsoft Research, NIPS 2006): Bayesian skill `N(μ, σ²)` per player, handles **teams and free-for-all** via a factor graph and message passing. Defaults `μ = 25`, `σ = 25/3`; leaderboards use the conservative skill `μ − 3σ`. TrueSkill 2 (2018) adds game-specific features. Licensing: TrueSkill is Microsoft's (trademarked; patent status **unverified**); **OpenSkill** (based on Weng & Lin 2011) is a popular open alternative with libraries for JS, Python and others.

**Matchmaking basics.**
- Filter by **region/latency** first, then skill; a fair match with 150 ms ping is not fair.
- Start with a narrow rating window and **widen it with wait time** (for example ±50 + 10 per second waited).
- Team games: balance by sum of ratings or by predicted win probability, and keep parties together.
- Show players a rank tier, not raw numbers, and use the conservative estimate (`μ − kσ`) for display so new accounts don't top the board after two lucky wins.
- With a small player base (most indie and Roblox games), **queue time beats precision**: widen fast.

**When to use vs simpler options.** Casual game with friends: no rating at all, or simple win counts. 1v1 with steady activity: Elo. Irregular activity or new-player calibration matters: Glicko-2. Teams or 4+ player free-for-all: TrueSkill/OpenSkill library.

**Complexity.** All O(players in the match) per update (Glicko-2's volatility step is an iterative root find, a handful of iterations).

**Code (Luau Elo; C# Glicko-2 following Glickman's steps).**

Not run — check before use.
```lua
--!strict
local function eloExpected(ra: number, rb: number): number
	return 1 / (1 + 10 ^ ((rb - ra) / 400))
end

-- scoreA: 1 = A won, 0.5 = draw, 0 = A lost. Returns new ratings for A and B.
local function eloUpdate(ra: number, rb: number, scoreA: number, k: number?): (number, number)
	local kf = k or 32
	local ea = eloExpected(ra, rb)
	return ra + kf * (scoreA - ea), rb + kf * ((1 - scoreA) - (1 - ea))
end

-- Matchmaking window that widens with wait time.
local function acceptable(ra: number, rb: number, secondsWaited: number): boolean
	return math.abs(ra - rb) <= 50 + 10 * secondsWaited
end

-- Tests: eloUpdate(1500, 1500, 1) -> 1516, 1484; eloExpected(1600, 1400) ~= 0.76
```

Not run — check before use.
```csharp
public sealed record GlickoPlayer(double Rating = 1500, double Rd = 350, double Volatility = 0.06);
public readonly record struct GlickoGame(double OpponentRating, double OpponentRd, double Score);

/// <summary>Glicko-2 single rating-period update (Glickman, "Example of the Glicko-2 system", steps 1-8).</summary>
public static class Glicko2
{
    private const double Scale = 173.7178;

    public static GlickoPlayer Update(GlickoPlayer p, IReadOnlyList<GlickoGame> games, double tau = 0.5)
    {
        double mu = (p.Rating - 1500) / Scale, phi = p.Rd / Scale, sigma = p.Volatility;
        if (games.Count == 0)                                            // inactive: only RD grows
            return p with { Rd = Math.Sqrt(phi * phi + sigma * sigma) * Scale };

        double vInv = 0, deltaSum = 0;
        foreach (var g in games)
        {
            double muJ = (g.OpponentRating - 1500) / Scale, phiJ = g.OpponentRd / Scale;
            double gPhi = 1 / Math.Sqrt(1 + 3 * phiJ * phiJ / (Math.PI * Math.PI));
            double e = 1 / (1 + Math.Exp(-gPhi * (mu - muJ)));
            vInv += gPhi * gPhi * e * (1 - e);
            deltaSum += gPhi * (g.Score - e);
        }
        double v = 1 / vInv;
        double delta = v * deltaSum;

        // Step 5: new volatility by the Illinois (regula falsi) method.
        double a = Math.Log(sigma * sigma);
        double F(double x)
        {
            double ex = Math.Exp(x), d = phi * phi + v + ex;
            return ex * (delta * delta - phi * phi - v - ex) / (2 * d * d) - (x - a) / (tau * tau);
        }
        double A = a, B;
        if (delta * delta > phi * phi + v) B = Math.Log(delta * delta - phi * phi - v);
        else { int k = 1; while (F(a - k * tau) < 0) k++; B = a - k * tau; }
        double fA = F(A), fB = F(B);
        while (Math.Abs(B - A) > 1e-6)
        {
            double C = A + (A - B) * fA / (fB - fA), fC = F(C);
            if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2;
            B = C; fB = fC;
        }
        double newSigma = Math.Exp(A / 2);

        double phiStar = Math.Sqrt(phi * phi + newSigma * newSigma);
        double newPhi = 1 / Math.Sqrt(1 / (phiStar * phiStar) + 1 / v);
        double newMu = mu + newPhi * newPhi * deltaSum;
        return new GlickoPlayer(newMu * Scale + 1500, newPhi * Scale, newSigma);
    }
}

// Glickman's worked example: player (1500, 200, 0.06), tau = 0.5, beats (1400, 30), loses to
// (1550, 100) and (1700, 300). Expected result about Rating 1464.06, RD 151.52, Volatility 0.05999.
// var r = Glicko2.Update(new GlickoPlayer(1500, 200, 0.06),
//     [new(1400, 30, 1), new(1550, 100, 0), new(1700, 300, 0)]);
```

**Pitfalls.** Rating inflation/deflation when players leave with points; Glicko's RD growth helps. Smurfing and boosting: rate-limit new accounts, weight early games more (high RD does this naturally). Showing raw Elo encourages players to stop playing to protect it; show tiers and use decay/RD. Applying Glicko-2 per game instead of per period works in practice but deviates from the model; pick a period (a day, a session) if accuracy matters.

**References.** Arpad Elo, *The Rating of Chessplayers, Past and Present* (Arco, 1978). Mark Glickman, "Parameter estimation in large dynamic paired comparison experiments", *Journal of the Royal Statistical Society Series C* 48(3), 1999 (Glicko); "Example of the Glicko-2 system", 2013, glicko.net/glicko/glicko2.pdf (cited by Wikipedia and rating libraries; τ guidance 0.3–1.2 confirmed via those). Herbrich, Minka & Graepel, "TrueSkill™: A Bayesian Skill Rating System", *Advances in Neural Information Processing Systems 19/20* (NIPS 2006) — papers.nips.cc (confirmed). Minka, Cleven & Zaykov, "TrueSkill 2: An improved Bayesian skill rating system", Microsoft Research MSR-TR-2018-8. Weng & Lin, "A Bayesian Approximation Method for Online Ranking", *Journal of Machine Learning Research* 12, 2011 (basis of OpenSkill). Jeff Moser, "Computing Your Skill" (2010 blog post and C# TrueSkill port).

---

## Decision guide

| Problem | First choice | Escalate to |
|---|---|---|
| Physics/gameplay varies with frame rate | Engine physics tick + interpolation | Own accumulator loop for custom sim |
| Remote players jitter | Snapshot interpolation (~100 ms behind) | Client prediction + reconciliation ([[Multiplayer Netcode]]) |
| Camera/UI value following a target | `1 − exp(−k·dt)` smoothing | Critically damped spring |
| One NPC to one goal | Engine pathfinding (Roblox `PathfindingService`, Godot navigation) | Own A* on a custom grid/graph |
| Big open uniform grid | `AStarGrid2D.jumping_enabled` / JPS | Hierarchical pathfinding |
| Hundreds of units, one goal | Flow field | Sectored flow fields |
| Units bumping into each other | Separation steering | RVO/ORCA (engine agents) |
| "Who is near me?" | Engine overlap queries / spatial hash | BVH or loose quadtree |
| Custom raycasts against static geometry | BVH (SAH) | Engine physics scene |
| Tile/voxel line of sight | Amanatides & Woo DDA | |
| Convex shape overlap with push-out | SAT | GJK/EPA (engine) |
| Terrain heights | Engine noise + fBm | Own seeded Perlin/simplex for cross-platform determinism |
| Prop/tree scatter | Poisson disc (Bridson) | Variable-radius Poisson with a density map |
| Tile maps with adjacency rules | WFC with restarts | WFC with pre-placed constraints, chunked |
| Reproducible runs | Seeded PCG streams per system | Positional hashing for chunked worlds |
| Drop tables | Cumulative weights + binary search, exact displayed odds | Alias method for huge tables |
| Skill ratings | Elo (1v1, steady play) | Glicko-2 (irregular play), TrueSkill/OpenSkill (teams) |

## Worked example

**Task:** pets in a Roblox simulator that follow their owner smoothly, avoid each other, and walk around obstacles, plus an egg with honest, disclosed odds.

1. **Following (section 3, steering):** each pet uses "arrive" towards a slot behind the owner (so it slows down instead of overshooting) plus "separation" from nearby pets, with a capped speed. Pets are cosmetic, so this runs on each client for smoothness. The server only tracks which pets a player owns.
2. **Smoothing (sections 1 and 2):** update the steering at a fixed rate and interpolate the rendered position, or use a critically damped spring for the pet's offset. Either way, frame-rate changes must not change pet speed.
3. **Neighbours (section 9, spatial hashing):** with 50+ pets in a server, look up nearby pets through a grid keyed by cell instead of checking every pair.
4. **Obstacles (sections 5 and 8):** when the direct line to the owner is blocked (one `workspace:Raycast`), ask PathfindingService for waypoints (Roblox's navmesh) and steer along them. Write A* yourself only for a grid mini-game.
5. **Egg odds (sections 17 and 18):** the server rolls with a seeded PRNG using a weighted table whose weights sum to a known total. The UI shows each pet's percentage, computed from the same table, before purchase. Log every roll server side.
6. **Tests:** run the "Test:" ideas from sections 3 and 18: an agent stops near its goal without exceeding max speed, and 100,000 simulated rolls land within a small margin of the stated odds ([[Testing Roblox Games]]).

Build notes: [[NPCs, Pathfinding and AI Behaviour]], [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]], [[Monetisation Policy, Safety and Age Rules]].

## Pitfalls

- **Frame-rate-dependent code:** `lerp(a, b, 0.1)` per frame, velocity added without `dt`, physics in `_process`. Fix: fixed step for simulation, `1 − exp(−k·dt)` for smoothing.
- **Recursive flood fills and deep searches** overflow stacks in Luau/GDScript. Fix: explicit queues/stacks.
- **Pathfinding too often.** Fix: path on events or timers, share flow fields, cache per goal.
- **Wrong heuristic for the movement model** (Manhattan with diagonal moves) gives bad paths. Fix: octile for 8-way √2 costs.
- **Broadphase without narrowphase or vice versa.** Spatial structures only give candidates; always confirm with an exact test.
- **Unseeded or shared RNG** makes bugs unreproducible and generation fragile. Fix: seeded stream per system; log seeds.
- **Biased shuffles and modulo bias.** Fix: Fisher-Yates and bounded random functions.
- **Displayed odds drifting from real odds** (events, boosts, pity). Fix: compute displayed odds from the live table; Monte Carlo test before release.
- **Client-side authority** for loot, hit detection or ratings in multiplayer (especially Roblox). Fix: server decides, client displays.

## FAQ

**Should I write A* on Roblox?**
Usually not. PathfindingService covers most NPC needs. Write A* or JPS only for grid-based mini-games or when you need full control of costs.

**Flow field or A* for many enemies?**
A flow field when many units share one goal (tower defence, horde): one calculation serves them all. A* when each unit has its own goal.

**Why does my game behave differently at 30 and 144 FPS?**
Simulation tied to frame time. Use a fixed timestep with interpolation (section 1) so the result is identical at any frame rate.

**Perlin or simplex noise for terrain?**
Either works; simplex has fewer directional artefacts. Layer several octaves (fBm) for natural terrain, and seed it so worlds can be regenerated.

**Is `math.random` good enough for loot?**
For honest odds use a seeded generator on the server and weighted tables. Section 17 covers PCG and seeding; Roblox's `Random.new(seed)` gives per-object generators.

**How do I show odds legally on Roblox?**
Compute the displayed percentages from the same table the server rolls, show them before purchase, and check `PolicyService` restrictions per player. See section 18 and the policy notes.

**Elo, Glicko-2 or TrueSkill for matchmaking?**
Elo for simple 1v1, Glicko-2 when players play irregularly (it tracks uncertainty), TrueSkill for teams. Small games often need only rough skill bands.

**Quadtree or spatial hash?**
A spatial hash for evenly spread, similar-sized objects (most games); a quadtree when density varies a lot.

## Unverified / changes fast

- Godot physics interpolation availability by version (2D and 3D landed across 4.3/4.4) — **unverified**.
- Roblox internal physics rate (240 Hz, adaptive) and the algorithm behind Roblox `Random` — **unverified**.
- Godot `RandomNumberGenerator` using PCG32 — from Godot docs memory; **unverified** this session.
- Harabor & Grastien 2014 follow-up details and corner-cutting rules — **unverified**.
- Simplex noise patent expiry year (commonly reported 2022) — **unverified**.
- WFC usage in *Bad North* and *Townscaper* — widely reported, **unverified** here.
- TrueSkill patent/licensing status — **unverified**; check before shipping a commercial TrueSkill implementation.
- Platform odds-disclosure rules (Apple, Google, Roblox, national laws) change; check the regulation tracker note and current platform policies.
- *Physically Based Rendering* 4th-edition chapter numbering for BVHs — **unverified**.
- Glicko-2 worked-example numbers (1464.06 / 151.52 / 0.05999) are as widely reproduced by rating libraries; the PDF itself was not re-opened this session.

## Sources

- Glenn Fiedler, "Fix Your Timestep!" (2004-06-10), gafferongames.com — confirmed loop structure, alpha interpolation and 0.25 s clamp. Checked 2026-11.
- Daniel Holden, "Spring-It-On" (2021), theorangeduck.com — confirmed page and subject; spring formulas transcribed from knowledge of the article and checked for correctness by derivation (position and velocity match at t = 0). Checked 2026-11.
- Harabor & Grastien, AAAI-11 pp. 1114–1119, doi:10.1609/aaai.v25i1.7994 — confirmed. Checked 2026-11.
- Amit Patel, "Flow Field Pathfinding for Tower Defense", redblobgames.com (2014, updated 2020) — confirmed. Checked 2026-11.
- Robert Bridson, SIGGRAPH 2007 sketch PDF (cs.ubc.ca) — confirmed. Checked 2026-11.
- Stefan Gustavson, "Simplex noise demystified" (2005-03-22) — confirmed. Checked 2026-11.
- Melissa O'Neill, PCG technical report HMC-CS-2014-0905 (pcg-random.org) — confirmed. Checked 2026-11.
- Herbrich, Minka & Graepel, TrueSkill, NIPS 2006 (papers.nips.cc) — confirmed. Checked 2026-11.
- Glicko-2 τ range and example PDF location — confirmed via R PlayerRatings and skillratings documentation and Wikipedia. Checked 2026-11.
- Keith Schwarz, "Darts, Dice, and Coins" (2011-12-29) — confirmed existence and subject via Wikipedia's alias-method references. Checked 2026-11.
- Classic sources (Hart-Nilsson-Raphael 1968, Reynolds 1987/1999, Perlin 1985/2002, Worley 1996, Finkel-Bentley 1974, Teschner et al. 2003, Ericson 2004, Baraff 1992, Cohen et al. 1995, Amanatides-Woo 1987, Walker 1977, Vose 1991, Durstenfeld 1964, Elo 1978, Glickman 1999, Gumin 2016, Karth-Smith 2017) — cited from standard bibliographies; not re-fetched this session.

## Related

- [[Algorithms for App Developers - Search, Text and Diff]]
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — timer wheels, rate limits for remotes, hashing
- [[Game Maths Essentials]]
- [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]
- [[Procedural Generation Recipes]]
- [[Physics and Collision Basics]]
- [[Game Programming Patterns]]
- [[Multiplayer Netcode]]
- [[NPCs, Pathfinding and AI Behaviour]]
- [[Game Feel and Juice]]
- [[Animation in Engines]]
- [[State Machines for Apps and Games]]
- [[Core Loops, Progression and Rewards]]
- [[Dark Patterns and Ethical Monetization]]
- [[Dark Patterns and the Law - Regulation Tracker]]
- [[Godot 4 Crash Course]]
- [[Luau Language Essentials]]
- [[Cookbook - Luau and Roblox Recipes]]
- [[Cookbook - CSharp Everyday Tasks]]
- [[Performance and Profiling in Engines]]
