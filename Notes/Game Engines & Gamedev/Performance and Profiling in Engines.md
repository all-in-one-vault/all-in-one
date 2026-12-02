---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, performance]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Measure-first performance for Godot 4.6/4.7, Unity 6 and Unreal 5: frame budgets, per-platform budget sheets (PC, Steam Deck, mobile, web, VR, Switch-class), CPU vs GPU bound tests, each engine's profiler workflow, frame-time percentile recorders and CI regression gates, external tools, the usual suspects, time slicing, quality settings, load-time, memory and build-size targets, a Discord Activity web example and common AI mistakes."
use-when: ["the game stutters, hitches or runs below target FPS", "profiling a Godot, Unity or Unreal build", "deciding whether a scene is CPU-bound or GPU-bound", "planning quality settings and a minimum-spec target such as Steam Deck", "removing garbage-collection hitches in C# game code"]
stack: [godot, unity, unreal, csharp, gdscript]
level: intermediate
verified: 2026-11-28
---

# Performance and Profiling in Engines

Measure first, then fix the biggest thing. This note covers frame budgets, profiler workflows in Godot, Unity and Unreal, external tools, and the usual suspects. Roblox-side equivalents: [[Performance, Streaming and Mobile]]; desktop-app profiling: [[Profiling CPU and Memory]].

> [!summary] TL;DR
> - Think in **milliseconds per frame** (60 FPS = 16.7 ms) and **1% lows**, not average FPS. Aim for ~80% of budget on your **min-spec** machine (Steam Deck is a good target).
> - First decide **CPU vs GPU bound**: drop the resolution; if FPS jumps you are GPU-bound.
> - Godot: Profiler (GDScript only) + Visual Profiler + Monitors, and from 4.6 Tracy/Perfetto hooks. Unity: Profiler on a **development build on the target device**, `ProfilerMarker`, Memory Profiler, Frame Debugger. Unreal: `stat unit` + Unreal Insights.
> - Most indie wins: **remove per-frame allocations, cache references, pool, batch/instance, cut overdraw, stagger AI**, precompile shaders.
> - Fix the top 1–2 items per pass; don't optimise what the profiler doesn't flag.

## Use this note when
- Frame rate drops, spikes or periodic hitches appear.
- You are setting a performance target or quality presets.
- Builds load slowly or use too much memory.
- Read instead: [[Shaders and VFX Basics]] (overdraw, shader stutter), [[Game Programming Patterns]] (pooling, ECS), [[Benchmarks and Performance Tests]] (repeatable benchmarks).

## 1. Frame budgets

| Target | Budget per frame |
|---|---|
| 30 FPS | 33.3 ms |
| 60 FPS | 16.7 ms |
| 90 FPS (VR) | 11.1 ms |
| 120 FPS | 8.3 ms |
| 144 FPS | 6.9 ms |

Aim for ~80% of budget on your **minimum-spec** machine (e.g. Steam Deck or an old laptop) to leave headroom for spikes. Frame *time* (ms) is the honest metric; FPS hides spikes. Track 1% lows, not just average.

Example 60 FPS split for a small action game (rule of thumb, adjust per game):

| System | Budget |
|---|---|
| Gameplay scripts + AI | 3–4 ms |
| Physics | 2 ms |
| Animation | 1 ms |
| UI | 1 ms |
| Rendering submission (CPU) | 3–4 ms |
| Headroom (GC, spikes, OS) | 3 ms |
| GPU (runs in parallel) | ≤ 14 ms |

## 2. CPU-bound or GPU-bound?

- Lower the resolution drastically. FPS jumps → **GPU-bound** (pixels, shaders, overdraw, post-processing).
- No change → **CPU-bound** (scripts, physics, draw-call submission, garbage collection).
- Profilers show both: main thread vs render thread vs GPU time.
- Turn off VSync while measuring (VSync pins you to 60/144 and hides real cost).
- Measure in a **release/development build**, not the editor: editors add overhead and run their own UI.

## 3. Godot profiler workflow

- **Debugger panel → Profiler tab → Start** (off by default because it costs performance; *Autostart* starts it on the next run).
- Key lines: **Frame time** (whole frame), **Physics frame** (budget per physics tick, 16.66 ms at 60 Hz), **Idle time** (`_process`, timers), **Physics time** (`_physics_process`).
- Switch **Inclusive** vs **Self** time: inclusive includes nested calls (can blame a function that's just waiting), self shows the function's own cost.
- Workflow: run → watch for spikes → click the graph to pause on the bad frame → enable *Script functions* to see who's slow.
- Manual timing: `Time.get_ticks_usec()` before/after a block.
- **C# scripts are not covered by the built-in profiler**; use JetBrains Rider / dotTrace with the Godot plugin.
- Also: **Debugger → Monitors** (FPS, draw calls, objects, memory) and **Visual Profiler** for render costs (CPU and GPU time per render pass); ObjectDB profiler for leaks.
- **Godot 4.6** added support for profiling scripts and GDExtension code with **Tracy, Perfetto and Instruments** (needs a build with the integration enabled, **unverified** whether official binaries include it).

Not run — check before use.

```gdscript
var t0 := Time.get_ticks_usec()
rebuild_navmesh()
print("navmesh: %.2f ms" % ((Time.get_ticks_usec() - t0) / 1000.0))
```

Not run — check before use.

```gdscript
# Custom monitor: shows in Debugger → Monitors under "Game"
func _ready() -> void:
	Performance.add_custom_monitor("game/enemies", func(): return get_tree().get_node_count_in_group("enemies"))
	Performance.add_custom_monitor("game/bullets", func(): return $Bullets.get_child_count())
```

Godot-specific wins:
- Use `MultiMeshInstance2D/3D` for thousands of identical sprites/meshes (one draw call).
- `VisibleOnScreenNotifier2D/3D` to pause off-screen enemies (`set_process(false)`).
- Typed GDScript is faster than untyped (typed instructions are optimised).
- Avoid `get_node()` with long paths in hot loops; cache with `@onready`.
- Occlusion culling (`OccluderInstance3D`) and LOD (automatic mesh LOD on import) for 3D.
- The **Compatibility** renderer (OpenGL) is lighter for low-end/web; **Mobile** renderer for mid-range; **Forward+** for desktop 3D.

## 4. Unity profiler workflow

- **Window → Analysis → Profiler**. Modules: CPU, GPU, Rendering, Memory, Physics, Audio, UI.
- **Profile a development build on the target device**, not only in the Editor (Editor overhead skews numbers). Enable *Development Build* + *Autoconnect Profiler*.
- **Deep Profiling** instruments every call: great for finding *where*, bad for absolute numbers (heavy overhead).
- **Profile Analyzer** package compares many frames or two captures (before/after a fix).
- **Memory Profiler** package takes snapshots to find leaks and large textures.
- **Frame Debugger** steps through draw calls to see batching failures and overdraw.
- **Rendering Debugger** (URP) shows overdraw and lighting complexity views.
- Mark your own code:

Not run — check before use.

```csharp
using Unity.Profiling;

public class EnemyManager : MonoBehaviour
{
    static readonly ProfilerMarker s_Tick = new("EnemyManager.Tick");

    void Update()
    {
        using (s_Tick.Auto())
        {
            // ... update 500 enemies
        }
    }
}
```

Look for **GC.Alloc** in the CPU module's Hierarchy view: any per-frame allocation will eventually cause a garbage-collection hitch. Unity's incremental GC (Project Settings → Player → Use incremental GC, on by default) spreads collections but doesn't remove the cost.

Common hidden allocations in Unity C#:

| Code | Allocates? | Instead |
|---|---|---|
| `string + int` in Update | Yes | Update text on change; `TMP_Text.SetText("{0}", value)` |
| LINQ (`Where`, `Select`) | Yes | `for` loops over cached lists |
| `foreach` over `List<T>` | No (struct enumerator) | Fine |
| Lambdas capturing locals | Yes | Cache delegates |
| `GetComponents<T>()` | Yes | `GetComponents(List<T>)` overload with reused list |
| `Physics.RaycastAll` | Yes | `RaycastNonAlloc` with a reused array |
| `new WaitForSeconds()` each loop | Yes | Cache it or use `Awaitable` |
| Boxing (`object o = 5`, `Enum.HasFlag` in old runtimes) | Yes | Generics |

Unity 6 rendering wins: **GPU Resident Drawer** (URP setting, uses BatchRendererGroup to cut CPU cost for many meshes), **SRP Batcher** (keep shaders compatible), static batching for level geometry, GPU instancing on materials, LOD Groups, occlusion culling bake, and Adaptive Probe Volumes instead of many light probes.

## 5. Unreal

- `stat fps`, `stat unit` (Game / Draw / GPU thread times: the biggest tells you what's bound), `stat gpu`.
- **Unreal Insights** for detailed CPU/GPU traces (`-trace=cpu,gpu,frame` on launch); `profilegpu` for a one-frame GPU breakdown.
- Blueprint-heavy Tick graphs are a common CPU cost: turn off Tick where not needed, use timers/events.
- `stat scenerendering` (draw calls), `stat memory`, `obj list` for object counts.
- **Scalability settings** (`sg.ShadowQuality 0..3` etc.) give you quality presets for free; Lumen/Nanite/MegaLights have their own cost knobs (`r.Lumen.*`).
- Shader/PSO hitches: bundle a PSO cache and test a packaged build ([[Unreal Engine 5 Overview]]).

## 6. External tools

| Tool | What | Cost |
|---|---|---|
| **RenderDoc** | Frame capture: every draw, texture and shader | Free, open source |
| **PIX** (Microsoft) | D3D12 GPU/CPU timing on Windows | Free |
| **NVIDIA Nsight Graphics / AMD Radeon GPU Profiler** | Vendor GPU deep dives | Free |
| **Tracy** | Frame profiler with zones (C++, and Godot 4.6 integration) | Free, BSD |
| **Superluminal** | Sampling profiler for Windows (C++/C#) | Paid |
| **dotTrace / dotMemory** | .NET profiling (Godot C#, MonoGame) | Paid (JetBrains) |
| **Steam Deck performance overlay** | On-device frame time, CPU/GPU | Built in |
| `PresentMon` / CapFrameX | Frame-time capture of any game | Free |

## 7. The usual suspects and fixes

| Problem | Symptom | Fix |
|---|---|---|
| Per-frame allocations (C#) | Periodic hitches, GC in profiler | Cache arrays/lists, avoid LINQ and string concat in Update, pool objects ([[Game Programming Patterns]]) |
| Too many `Update`/`_process` calls | High script time with many objects | One manager updates all; disable processing on idle objects |
| `Find`/`GetComponent`/`get_node` every frame | Script time | Cache references in `Awake`/`_ready` |
| Draw calls | CPU render thread high | Batching: atlases, shared materials, SRP Batcher (Unity), MultiMesh (Godot), instancing |
| Overdraw (transparent layers, particles) | GPU high, worse at high res | Fewer/larger particles, cut alpha areas, sort/opaque where possible |
| Expensive shaders / post-processing | GPU high | Lower quality settings, half-res effects, fewer full-screen passes |
| Physics | Physics time high | Simpler colliders, layers/masks, lower fixed rate if acceptable, sleep rigid bodies |
| Huge textures | VRAM, load times | Compress (BCn/ASTC), mipmaps, max size per platform |
| Loading hitches | Stalls when spawning | Preload/pool, async loading (Addressables in Unity, `ResourceLoader.load_threaded_request` in Godot) |
| Pathfinding every frame | Spiky CPU | Re-path on a timer, stagger agents across frames |
| Shader compilation on first use | One-off 50–500 ms hitches | Warm up during loading; Godot shader baker, Unity PSO tracing, Unreal PSO cache |
| Real-time shadows from many lights | GPU high | Fewer shadow-casting lights, bake lighting, shadow distance |
| Too many animated skeletons | CPU animation time | Animation LOD, culling off-screen animators, GPU skinning |
| Logging every frame | CPU and disk | Strip debug logs from release (`[Conditional("DEBUG")]`) |

## 8. Stagger work across frames (time slicing)

Not run — check before use.

```csharp
// Update 1/4 of the enemies' expensive AI each frame
int slice;
void Update()
{
    for (int i = slice; i < enemies.Count; i += 4)
        enemies[i].ThinkExpensive();
    slice = (slice + 1) % 4;
    foreach (var e in enemies) e.MoveCheap(Time.deltaTime);   // cheap work every frame
}
```

Same idea in Godot with a budget in microseconds (process work until the time slice runs out, continue next frame):

Not run — check before use.

```gdscript
# budgeted_queue.gd  spread expensive jobs (chunk generation, path requests) over frames
extends Node
@export var budget_usec := 2000          # 2 ms per frame
var _jobs: Array[Callable] = []

func push(job: Callable) -> void:
	_jobs.append(job)

func _process(_delta: float) -> void:
	var start := Time.get_ticks_usec()
	while not _jobs.is_empty() and Time.get_ticks_usec() - start < budget_usec:
		var job: Callable = _jobs.pop_front()
		job.call()
```

For truly heavy work (procedural generation, navmesh baking) use threads: Godot `WorkerThreadPool.add_task()`, Unity C# Job System + Burst, Unreal `AsyncTask`. Never touch scene nodes from a worker thread; hand results back to the main thread.

## 9. Memory and loading

- Texture memory dominates: a 4096² RGBA texture is 64 MB uncompressed, ~16 MB in BC7/ASTC with mips ~21 MB (approximate). Use the smallest size that looks right at the distance it's seen.
- Audio: stream music, decompress only short SFX ([[Audio in Games]]).
- Load screens: async load the next scene while showing progress; preload pooled enemies and VFX during it.
- Unity: Memory Profiler snapshots before and after a level to spot leaked textures; `Resources.UnloadUnusedAssets()` after big transitions.
- Godot: `ResourceLoader.load_threaded_get_status()` for progress bars; watch the *Objects* and *Resources* monitors for leaks (orphan nodes = removed from tree but never freed; `print_orphan_nodes()` in debug).

## 10. Quality settings that scale

Offer presets (Low/Medium/High/Ultra) plus individual toggles:

| Setting | Biggest effect on |
|---|---|
| Render scale / resolution scale (with FSR/upscaling) | GPU |
| Shadow quality and distance | GPU + CPU |
| Post-processing (bloom, AO, SSR, motion blur) | GPU |
| Particle density | GPU (overdraw) |
| View distance / LOD bias | GPU + CPU |
| Frame rate cap (30/60/120/unlimited) and VSync | Power, heat, Steam Deck battery |
| Physics/AI tick rate (hidden) | CPU |

Godot has built-in FSR 1/FSR 2 scaling (3D) via `Viewport.scaling_3d_mode`; Unity URP has FSR 1 and STP (Spatial-Temporal Post-processing) upscaling (**unverified** availability per platform); Unreal has TSR. Save settings with the rest of your settings file ([[Save Systems and Settings Menus]]).

## 11. A performance routine for a solo dev

1. Pick a **min-spec device** in week one and test on it monthly.
2. Keep an on-screen debug overlay (FPS, frame ms, entity count) toggled by a key.
3. Before each milestone: one profiling session on the worst scene; fix the top 1–2 items only.
4. Add quality settings (resolution scale, shadows, post-processing, particle density) early so you can scale down instead of rewriting.
5. Don't micro-optimise code that the profiler doesn't flag.
6. Keep a "perf log" note: date, scene, ms before/after, what changed. It stops you redoing work.
7. Stress-test: spawn 5× the expected enemies/particles once to see where it breaks.

### Debug overlay (Godot)

Not run — check before use.

```gdscript
# perf_overlay.gd  (CanvasLayer with a Label child "Info"; toggle with F3)
extends CanvasLayer
@onready var info: Label = $Info
var _worst := 0.0
var _timer := 0.0

func _ready() -> void:
	visible = false
	process_mode = Node.PROCESS_MODE_ALWAYS

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_F3:
		visible = not visible

func _process(delta: float) -> void:
	_worst = maxf(_worst, delta)
	_timer += delta
	if visible and _timer >= 0.5:
		info.text = "FPS %d | frame %.1f ms | worst %.1f ms\ndraw calls %d | nodes %d | mem %.0f MB" % [
			Engine.get_frames_per_second(), delta * 1000.0, _worst * 1000.0,
			Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),
			Performance.get_monitor(Performance.OBJECT_NODE_COUNT),
			Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0]
		_timer = 0.0
		_worst = 0.0
```

## 12. Budgets for common indie targets (rules of thumb)

| Target | Frame budget | Practical limits to plan for (estimates, profile to confirm) |
|---|---|---|
| Web build (Godot Compatibility / Unity WebGL 2) on a mid laptop | 16.7 ms, single-threaded main loop unless threads are enabled | A few hundred moving physics bodies; avoid per-frame GC; one or two full-screen shader passes |
| Steam Deck (handheld, 1280×800) | 16.7 ms at 60, or 33.3 ms at a 30/40 FPS cap players often choose | Treat as the min-spec PC; check the battery draw at your frame cap |
| Mid PC (GTX 1060-class, 4-core CPU) | 16.7 ms at 1080p | Comfortable for 2D and stylised 3D; Lumen/Nanite-class 3D needs much more |
| 144 Hz desktop | 6.9 ms | Physics interpolation mandatory; CPU work per frame matters more than GPU in 2D |

Numbers that help estimate before profiling: a `get_tree().get_nodes_in_group()` call builds a new array each time (cost grows with group size); each `CharacterBody2D.move_and_slide()` runs shape queries against nearby bodies, so hundreds per tick add up; Godot's 2D renderer batches compatible `CanvasItem`s but a different material, texture or shader per sprite breaks the batch.

## Worked example

**Goal:** make Orb Rush ([[Build a Small Game Start to Finish in Godot]]) hold 60 FPS in the **web build** with an "endless" mode that reaches 400 enemies, using the routine from section 11: stress test, measure, fix the top item, measure again. The numbers you record are the result; the expected bottlenecks below come from reading the walkthrough's code, not from a measured run.

### Step 1: stress spawner and overlay

Not run — check before use.

```gdscript
# scripts/debug/stress.gd  (add to Main only in debug builds: if OS.is_debug_build())
extends Node
@export var enemies_per_press := 100

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_F6:
		for i in enemies_per_press:
			$"../Spawner"._spawn_enemy(1.0)
		print("enemies now: ", get_tree().get_node_count_in_group("enemies"))

func _ready() -> void:
	Performance.add_custom_monitor("orb_rush/enemies", func(): return get_tree().get_node_count_in_group("enemies"))
	Performance.add_custom_monitor("orb_rush/orbs", func(): return get_tree().get_node_count_in_group("orbs"))
```

Run the **exported web build** locally with the F3 overlay from section 11, press F6 four times, and write a perf log line per change:

| Date | Build | Enemies | Frame ms (avg / worst) | Change |
|---|---|---|---|---|
| 2026-11-28 | web, release | 400 | _fill in_ | baseline |

### Step 2: the likely hot spots in the walkthrough code

| Code (walkthrough) | Cost | Fix |
|---|---|---|
| `spawner.gd`: `get_tree().get_nodes_in_group("orbs").size()` every physics tick | Allocates an array every tick | Keep an `orb_count` int: +1 on spawn, -1 from the orb's `tree_exited` signal |
| `enemy.gd`: `get_first_node_in_group("player")` in `_ready` only | Fine | Keep it |
| Separation and herder AI scanning groups every tick (other worked examples) | O(n) group array per enemy → O(n²) | One manager builds the list once per tick; enemies read from it |
| 400 × `CharacterBody2D.move_and_slide()` with mask including the World layer | Physics queries per enemy per tick | Enemies only need walls; at this count, move them with `position += velocity * delta` and clamp to the arena rect instead (they never touch walls in practice) |
| 400 × `Polygon2D` visuals with their own `$Visual.rotation` writes | Many canvas items, transform updates | Fine up to a few hundred; beyond that draw all enemies with one `MultiMeshInstance2D` |
| Enemy hit detection through the player's `Hurtbox` `Area2D` | Broad phase handles it | Keep it; it's cheap |

### Step 3: the "manager owns the loop" fix

Moving per-enemy `_physics_process` into one manager removes 400 script callbacks per tick and lets you use packed arrays.

Not run — check before use.

```gdscript
# scripts/enemy_manager.gd  (Node2D; owns positions of "light" enemies drawn with a MultiMesh)
extends Node2D
@export var arena := Rect2(40, 40, 1200, 640)
@export var speed := 140.0
@export var turn_rate := 3.0
@onready var mm: MultiMeshInstance2D = $MultiMeshInstance2D   # mesh: a small triangle QuadMesh/ArrayMesh
var pos := PackedVector2Array()
var dir := PackedVector2Array()
var player: Node2D

func _ready() -> void:
	mm.multimesh = MultiMesh.new()
	mm.multimesh.transform_format = MultiMesh.TRANSFORM_2D
	mm.multimesh.instance_count = 1024          # allocate once; draw only visible_instance_count
	mm.multimesh.visible_instance_count = 0
	player = get_tree().get_first_node_in_group("player")

func add(p: Vector2) -> void:
	pos.append(p); dir.append(Vector2.RIGHT)

func _physics_process(delta: float) -> void:
	if player == null or Game.state != Game.State.PLAYING: return
	var target := player.global_position
	var max_turn := turn_rate * delta
	var hit_r2 := (11.0 + 10.0) * (11.0 + 10.0)  # enemy radius + player hurtbox radius
	for i in pos.size():
		var desired := (target - pos[i]).angle()
		var d := Vector2.from_angle(rotate_toward(dir[i].angle(), desired, max_turn))
		dir[i] = d
		var p := pos[i] + d * speed * delta
		p.x = clampf(p.x, arena.position.x, arena.end.x)
		p.y = clampf(p.y, arena.position.y, arena.end.y)
		pos[i] = p
		if p.distance_squared_to(target) < hit_r2:
			player._on_hurt_by_manager()        # same death path as the Hurtbox signal
		mm.multimesh.set_instance_transform_2d(i, Transform2D(d.angle(), p))
	mm.multimesh.visible_instance_count = pos.size()
```

Trade-offs: "light" enemies lose per-enemy nodes (no individual tweens, signals or `Area2D`s). Keep special enemies (dasher, herder) as full scenes and use the manager for the swarm. Collision with the player becomes a distance check, which is exact for circles and cheaper than the physics engine at this count.

### Step 4: re-measure and decide

Add one line to the perf log per fix. Stop when the worst frame in a 60 s run stays under ~13 ms (80% of 16.7 ms) on the web build on your min-spec laptop. If it is still over budget, the Visual Profiler tells you whether the remaining time is CPU (script/physics) or GPU (canvas draw); on web, check that the background shader from [[Shaders and VFX Basics]] isn't the GPU cost before blaming enemies.

**Check it works:** at 400 enemies, the Profiler's *Physics time* should drop sharply after moving to the manager (only the player and special enemies remain physics bodies), and the `orb_rush/enemies` monitor should match the manager's `pos.size()` plus special enemies.


## What great looks like (performance acceptance checklist)

- [ ] A written **target per platform** (resolution, frame cap, min-spec device) exists before content production starts.
- [ ] On min spec, the **99th-percentile frame time** stays under the budget (not just the average), measured over a 5-minute scripted run of the heaviest scene.
- [ ] **No hitch over 50 ms** during gameplay (loading screens excepted); first-time effects don't stutter (shader warm-up/PSO cache).
- [ ] **Zero steady-state GC allocations** per frame in Unity/C#; no growing node or object counts over a 30-minute soak.
- [ ] **Cold start to interactive main menu** within the platform target below; level loads have a progress indicator if over 2 s.
- [ ] **Memory** stays below the platform ceiling with 20% headroom; no leak over a soak test (memory flat after the first few minutes).
- [ ] **Quality presets** (Low/Medium/High) each verified to hit their target; auto-detect picks a sane default on first launch.
- [ ] A **frame-time recorder** runs in CI or before each release and fails if p95/p99 regress more than ~10% (recipe below).
- [ ] Battery/thermals checked on handheld and mobile: 30 minutes of play without throttling below target.

## Per-platform budget sheets (rules of thumb, December 2026)

Treat these as planning numbers for small teams; always confirm by profiling on the device. Numbers marked as store or platform limits are listed in "Unverified" because they change.

| Platform / device class | Typical target | CPU frame budget (main thread) | Draw calls / batches | On-screen triangles | Memory to plan for | Cold start to menu |
|---|---|---|---|---|---|---|
| Mid PC (GTX 1660 / RX 5600, 6-core) | 1080p, 60 fps (offer 120/144 cap) | ≤ 10 ms | 2,000–5,000 (fewer with GPU instancing) | 1–5 M | ≤ 4 GB RAM, ≤ 3 GB VRAM | ≤ 10 s |
| Steam Deck (LCD/OLED) | 1280×800, 30/40/60 fps cap; 40 fps at 40 Hz is popular | ≤ 12 ms for 60, ≤ 20 ms for 30/40 | ≤ 2,000 | ≤ 1–2 M | ≤ 6–8 GB shared (16 GB total system) | ≤ 15 s |
| Switch-class handheld (incl. Switch 2 docked/handheld) | 720p–1080p, 30 or 60 fps | ≤ 12–25 ms | ≤ 1,000 | ≤ 0.5–1 M | platform-specific (NDA) | platform rules (NDA) |
| Mid-range Android (3–4 years old) | Native or 0.75× scale, 30–60 fps | ≤ 10 ms at 60 (thermal headroom) | ≤ 100–200 | ≤ 100–300 k | ≤ 1–1.5 GB used by the app | ≤ 5 s |
| Recent iPhone | Native, 60 fps (120 optional) | ≤ 10 ms | ≤ 300 | ≤ 500 k | ≤ 1.5–2 GB | ≤ 5 s |
| Web (WebGL 2 / WebGPU) on a mid laptop | 60 fps, canvas at CSS size × devicePixelRatio capped at 2 | ≤ 8–10 ms (often single-threaded) | ≤ 500 | ≤ 300 k | ≤ 1 GB heap; WASM memory grows but rarely shrinks | First playable in ≤ 10 s on broadband; download ≤ 20–30 MB compressed |
| Standalone VR (Quest 3 class) | 72–90 fps, fixed foveation | ≤ 8–11 ms total, **no** dropped frames | ≤ 200 | ≤ 750 k | ≤ 2–3 GB | ≤ 10 s |

Converting these into engine terms: Godot's *Visual Profiler* and `Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)`; Unity's Rendering Profiler module (Batches, SetPass calls, Triangles); Unreal `stat rhi` (draw primitive calls, triangles) and `stat memory`.

### Build size and download targets

| Destination | Target | Why |
|---|---|---|
| itch.io web embed | ≤ 20–30 MB compressed initial download | Players leave during long loads; itch has a per-file size limit for web uploads (**unverified** current value) |
| Web game portals | Often a few MB initial, rest streamed (**unverified**, varies by portal) | Portal QA rejects slow loads |
| Mobile stores | Stay under the cellular-download prompt threshold where possible; use asset packs/on-demand resources above it | Size prompts reduce installs ([[Shipping to the App Stores]]) |
| Steam | No hard limit; smaller patches matter more | SteamPipe diffs by chunk; keep pak/pck files stable to keep patches small ([[Publishing Indie Games]]) |

## Frame-time recorder and CI regression gate

Average FPS hides the stutters players notice. Record frame times over a fixed, scripted run and compare percentiles between builds.

### Godot 4.6/4.7: headless-safe recorder

Not run — check before use.

```gdscript
# frame_recorder.gd - autoload; enable with command-line arg: -- --bench=60
extends Node

var _samples: PackedFloat32Array = []
var _duration := 0.0
var _elapsed := 0.0
var _warmup := 3.0    # ignore the first seconds (loading, shader compilation)

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--bench="):
			_duration = float(arg.get_slice("=", 1))
	set_process(_duration > 0.0)

func _process(delta: float) -> void:
	_elapsed += delta
	if _elapsed < _warmup:
		return
	_samples.append(delta * 1000.0)
	if _elapsed >= _warmup + _duration:
		_write_report()
		get_tree().quit(0)

func _write_report() -> void:
	var sorted := _samples.duplicate()
	sorted.sort()
	var n := sorted.size()
	var p := func(q: float) -> float: return sorted[clampi(int(q * (n - 1)), 0, n - 1)]
	var report := {
		"frames": n,
		"avg_ms": _avg(sorted),
		"p50_ms": p.call(0.50), "p95_ms": p.call(0.95), "p99_ms": p.call(0.99),
		"max_ms": sorted[n - 1],
		"hitches_over_50ms": _count_over(sorted, 50.0),   # packed arrays have no filter()
		"static_mem_mb": Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0,
		"draw_calls": Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),
	}
	var f := FileAccess.open("user://bench.json", FileAccess.WRITE)
	f.store_string(JSON.stringify(report, "\t"))
	print(JSON.stringify(report))

func _count_over(a: PackedFloat32Array, limit: float) -> int:
	var c := 0
	for x in a:
		if x > limit: c += 1
	return c

func _avg(a: PackedFloat32Array) -> float:
	var s := 0.0
	for x in a: s += x
	return s / max(1, a.size())
```

Drive the player with a recorded input replay or an "attract mode" bot so every run does the same work ([[Game Testing and QA]] section 6). Run on real hardware, not a headless CI runner, for GPU numbers; a CI runner is still useful for CPU-side regressions with `--headless` (no rendering).

### Unity 6: percentiles with `ProfilerRecorder`

Not run — check before use.

```csharp
// FrameStats.cs - add to the boot scene in development builds
using System.Collections.Generic;
using System.Linq;
using Unity.Profiling;
using UnityEngine;

public class FrameStats : MonoBehaviour
{
    ProfilerRecorder mainThread, gcAlloc, drawCalls;
    readonly List<float> frameMs = new(20000);

    void OnEnable()
    {
        mainThread = ProfilerRecorder.StartNew(ProfilerCategory.Internal, "Main Thread", 15);
        gcAlloc = ProfilerRecorder.StartNew(ProfilerCategory.Memory, "GC Allocated In Frame");
        drawCalls = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Draw Calls Count");
    }

    void OnDisable() { mainThread.Dispose(); gcAlloc.Dispose(); drawCalls.Dispose(); }

    void Update()
    {
        frameMs.Add(Time.unscaledDeltaTime * 1000f);
        if (gcAlloc.LastValue > 0 && Time.frameCount > 300)
            Debug.LogWarning($"GC alloc {gcAlloc.LastValue} B in frame {Time.frameCount}");
    }

    public string Report()
    {
        var s = frameMs.Skip(180).OrderBy(x => x).ToArray();   // skip ~3 s warm-up at 60 fps
        float P(float q) => s[Mathf.Clamp((int)(q * (s.Length - 1)), 0, s.Length - 1)];
        return $"frames={s.Length} p50={P(.5f):F2} p95={P(.95f):F2} p99={P(.99f):F2} max={s[^1]:F2} " +
               $"drawCalls={drawCalls.LastValue}";
    }
}
```

### The gate

Store the last release's `bench.json` in the repo. A tiny script compares the new run and fails if `p95_ms` or `p99_ms` grows by more than 10% or `hitches_over_50ms` increases. Small noise is normal; run the benchmark three times and take the median of each percentile before comparing.

## Second worked example: a multiplayer mini-game as a Discord Activity (web)

**Goal:** a 2–8 player party mini-game (a 3-minute "paint the arena" round) shipped as a **Discord Activity**, which runs as a web app inside Discord's iframe on desktop, browser and mobile clients ([[Discord Activities, User Apps and the Embedded App SDK]]). The engine can be Godot 4.7 (web export), Phaser or PlayCanvas; the budgets are the point.

**Constraints that change the budget**

| Constraint | Consequence | Budget decision |
|---|---|---|
| Players join from phones inside the Discord app | Weakest device sets the bar | Target a mid-range Android: 30 fps minimum, 60 desired; canvas scaled to ≤ 1.5× devicePixelRatio |
| The game loads every time someone joins a voice channel activity | Load time is retention | ≤ 5 MB initial download, first frame in ≤ 3 s on Wi-Fi; stream the rest |
| Runs in an iframe with Discord's own UI and voice using CPU | Less CPU than a standalone tab | Main-thread budget ≤ 8 ms; no busy loops; pause rendering when the activity isn't visible |
| Network goes through Discord's proxy to your server | Extra latency | Server-authoritative state at 10–20 Hz, client interpolation ([[Multiplayer Netcode]]) |

**Choices that meet it**

- **Godot**: Compatibility renderer, threads off (no SharedArrayBuffer headers needed), texture compression for web, strip unused modules with a custom export template if size matters (**unverified** size savings in 4.7). A minimal Godot 4 web export is several MB of WASM before your content, which uses most of the budget; Phaser or a small custom canvas renderer is lighter if the 5 MB target is strict.
- **Rendering**: one texture atlas, ≤ 100 draw calls, the paint trail drawn into a single render target (one draw per frame instead of thousands of sprites).
- **Visibility**: listen to `document.visibilitychange` (or Godot's `NOTIFICATION_APPLICATION_FOCUS_OUT` on web) and drop to 5 fps or stop rendering when hidden; keep the network connection alive.
- **Memory**: preallocate pools for paint splats and players; no per-frame arrays in the hot loop.

**Check it works:** join from a desktop client and a 4-year-old Android phone at once; on the phone, the frame-time overlay shows p95 ≤ 33 ms for a full round, and the first frame appears within 3 s on Wi-Fi. Background the Discord app for 30 s and return: the round resumes in sync without a reload.

## Common AI mistakes with performance

| Mistake | Fix |
|---|---|
| "Optimises" without a profiler capture | Capture first; fix the top item; re-capture |
| Reports average FPS from the editor | Measure frame-time percentiles in a release/development build on the target device |
| Moves code to C++/GDExtension/Burst before checking the algorithm | Fix O(n²) loops, per-frame allocations and searches first |
| `get_nodes_in_group`, `FindObjectsByType`, `GetAllActorsOfClass` every frame | Cache, register on spawn, or use a manager that owns the list |
| String building, LINQ or lambdas in `Update` | Precompute; use `StringBuilder`/`SetText` with numbers (TextMeshPro) |
| Many lights and real-time shadows on mobile | Bake lighting; one directional light; blob shadows |
| Huge uncompressed textures | Compress per platform (BCn desktop, ASTC mobile), mipmaps for 3D, atlases for 2D |
| Turns on VSync and calls it optimised | VSync hides headroom; profile with it off, ship with a cap |
| Profiles in the editor and trusts the numbers | The editor adds overhead and hides stripping; profile a build |
| Ignores loading and memory | Budget cold start, level load and peak memory like frame time |

Broader measurement method across app types: [[Performance Budgets and Measurement Recipes]] and [[Numbers Every Developer Should Know]].

## Pitfalls
- Profiling in the editor and trusting the numbers.
- Optimising average FPS while 1% lows (hitches) are the real complaint.
- Deep Profiling and then believing the absolute timings.
- Fixing GPU cost when you're CPU-bound (or the reverse). Do the resolution test.
- Leaving VSync on while measuring.
- Testing only on your dev PC; your players' laptops and the Steam Deck are slower.
- Spawning threads that touch scene objects (crashes, races).

## Checklist
- [ ] Min-spec device chosen and tested this month.
- [ ] Debug overlay with frame ms and counts.
- [ ] No GC.Alloc in steady-state gameplay frames (Unity/C#).
- [ ] Shaders warmed up during load; no first-hit hitches.
- [ ] Quality presets + resolution scale + frame cap in settings.
- [ ] Worst scene profiled in a release build before each milestone.

## FAQ

**Why is my game fine in the editor but slow in the web build?** Web builds run WebAssembly, often single-threaded, with WebGL 2 limits; the editor runs native code. Always profile the exported build in a browser, ideally on a weaker laptop.

**Is GDScript too slow for many enemies?** Typed GDScript is fine for hundreds of simple agents if one manager loops over packed arrays (worked example). Move only proven hot loops to C# or GDExtension, and remember Godot C# can't export to web.

**How do I find GC hitches in Unity?** CPU Profiler → Hierarchy → sort by GC Alloc, in a development build on the target device; aim for 0 B per frame in steady gameplay (section 4).

**What should my min-spec be?** For a small indie PC game, the Steam Deck is a sensible min-spec; for web, a 4–5-year-old mid laptop. Test monthly, not at launch.

**Should I cap the frame rate?** Offer 30/60/120/unlimited plus VSync; default to the display refresh with VSync on. Caps save battery and heat on handhelds and laptops.

**How do I measure 1% lows?** PresentMon or CapFrameX on Windows for any build; or log frame times in your overlay and compute the 99th percentile frame time over 60 s.

**When should I use threads?** For heavy one-off work (generation, navmesh baking, loading); never touch scene nodes from a worker thread (section 8). Per-frame gameplay rarely needs threads in a small game.

**Unreal is slow even with an empty level — why?** Editor overhead, shader compilation and Lumen/Nanite defaults. Profile a packaged Development build with `stat unit` and Unreal Insights, and lower scalability settings for the min-spec test.

**What frame rate should a small indie game target?** 60 fps on the min-spec PC with an unlocked option for high-refresh monitors, and a 30/40 fps cap option for Steam Deck battery life. Turn-based or slow games can accept 30 on handhelds if input stays responsive.

**How do I know if a spike is GC?** Unity: the Profiler shows `GC.Collect` in the spike frame and GC Alloc in earlier frames. Godot GDScript has no tracing GC (reference counting), so spikes there are usually loading, shader compilation or a big one-off computation.

**Is 99th percentile frame time really that important?** Yes. At 60 fps, 1% of frames is one frame every ~1.7 s; if those frames take 40 ms, players feel constant judder even when the average is 15 ms.

**How big may my web build be?** Aim for a first playable under ~20–30 MB on itch.io and much less (a few MB) for embedded contexts like Discord Activities or web portals; stream or lazy-load the rest.

## Unverified / changes fast
- Whether official Godot 4.6/4.7 binaries include Tracy/Perfetto hooks or need a custom build.
- Unity STP/FSR availability per platform in 6.5; GPU Resident Drawer requirements.
- Texture size figures are approximations.

- Per-platform budget sheet values are practitioner rules of thumb (not vendor numbers); console and Switch 2 figures are under NDA.
- itch.io web upload limits, web portal initial-size requirements, and mobile store download thresholds change; check each platform's current docs.
- Unity `ProfilerRecorder` counter names ("Main Thread", "GC Allocated In Frame", "Draw Calls Count") for 6.3–6.6.

## Real-world references
- [[Algorithms for Games - Movement, Space and AI]] — spatial hashing, quadtrees, BVH and sweep and prune: the data structures that remove O(n²) loops.
- [[Architecture Case Studies - Games and Roblox]] — Godot servers vs nodes (section 13) and Overwatch ECS: why engines expose low-level paths for performance.
- [[Reference Repos - Godot, Unity and Indie Games]] — Unity DOTS samples (EntityComponentSystemSamples) and Megacity Metro for large-scale performance techniques.
- Godot profiler docs — https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html
- Godot `MultiMesh` class reference — https://docs.godotengine.org/en/stable/classes/class_multimesh.html
- Unity Profiler manual — https://docs.unity3d.com/Manual/Profiler.html
- Tracy profiler — https://github.com/wolfpld/tracy
- RenderDoc — https://renderdoc.org/

- [[Performance Budgets and Measurement Recipes]] — the same measure-first method for apps and sites.
- [[Discord Activities, User Apps and the Embedded App SDK]] — the platform used in the second worked example.

## Sources
- https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html (Godot profiler, GDScript-only)
- https://docs.unity.com/en-us/engine/current/manual/analysis/profiler (Unity Profiler)
- https://godotengine.org/releases/4.6/ (Tracy, Perfetto, Instruments profiling hooks in 4.6; checked 2026-11)
- https://renderdoc.org (RenderDoc; from memory, **unverified** current page)

- Unity Manual, ProfilerRecorder — https://docs.unity3d.com/ScriptReference/Unity.Profiling.ProfilerRecorder.html (API shape from documentation knowledge; not re-fetched 2026-12-01)
- Godot docs, `Performance` monitors — https://docs.godotengine.org/en/stable/classes/class_performance.html

## Related
- [[Shaders and VFX Basics]] · [[Game Programming Patterns]] · [[Physics and Collision Basics]]
- [[Performance, Streaming and Mobile]] (Roblox) · [[Profiling CPU and Memory]] · [[Benchmarks and Performance Tests]]
- [[Save Systems and Settings Menus]] · [[Game Engines & Gamedev MOC]]
