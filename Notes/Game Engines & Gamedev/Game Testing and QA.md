---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, testing, qa, godot, unity, telemetry]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Testing a game as a solo dev: what to automate and what to playtest; GUT 9.6.1 and gdUnit4 6.2.3 (godot-gdunit-labs) for Godot, Unity Test Framework, Unreal automation; headless smoke tests, deterministic seeds and replays, a monkey/soak bot, Playwright smoke tests for web builds; playtest scripts, Steam Playtest, survey questions and metrics; opt-in telemetry; bug reports and crash reporting; a pre-release QA matrix, a quality bar and common AI mistakes."
use-when: ["adding automated tests to a Godot or Unity project", "running game tests in GitHub Actions", "planning and running a playtest session", "collecting balance data such as death positions, pick rates and level times", "adding an in-game bug report button with logs and screenshots", "doing a final QA pass before a Steam or itch.io release"]
stack: [godot, gdscript, unity, csharp, unreal, github-actions]
level: intermediate
verified: 2026-11-28
---

# Game Testing and QA

Games are hard to unit-test because "is it fun?" isn't an assertion. The trick is to automate the parts that are logic (damage maths, inventories, saves, generation, scene loading) and use structured human testing for the parts that are feel. Desktop-app testing is in [[Solo Developer Testing Strategy]] and [[Beta Testing and Manual QA]]; Roblox in [[Testing Roblox Games]]; crash dumps in [[Bug Triage Repro and Crash Dumps]].

> [!summary] TL;DR
> - **Automate**: pure rules (damage, loot tables, combo scoring), save/load round trips and migrations, procedural generation validity (every seed solvable), "every scene loads without errors" smoke tests, and replays of recorded inputs. **Playtest**: feel, difficulty, clarity, fun.
> - **Godot**: **GUT** (9.6.1 latest on 2026-12-01; 9.6.x requires Godot 4.6+) or **gdUnit4** (6.2.3, Godot 4.5+, has a `scene_runner` that simulates input and frames). Both run headless in CI.
> - **Unity**: **Unity Test Framework** (NUnit): Edit Mode for logic, Play Mode (`[UnityTest]` coroutines) for scenes; CLI `-runTests -testPlatform EditMode -testResults results.xml`.
> - **Determinism** makes bugs reproducible: seeded RNG streams, fixed timestep, and an input recorder ([[Game Programming Patterns]] Command pattern).
> - **Playtests**: silent observation with a script, 3–5 people per round, record screen + face/voice, ask the same 5 questions after.
> - **Telemetry**: opt-in, anonymous, a handful of events (run start/end, death cause + position, item offered/picked); a JSONL file is enough for playtests. Add an **F8 bug report** that zips log + screenshot + save + system info.

## Use this note when
- You keep breaking old features when adding new ones.
- You want CI to catch "the game doesn't boot" before players do.
- You're about to run your first playtest or Steam Playtest.
- You need numbers to balance weapons, upgrades or difficulty.
- Read instead: [[Unit Testing in .NET]] (xUnit/NUnit for pure C# libraries), [[Property-Based Testing and Fuzzing]] (generative tests for rules), [[Analytics Crash Reporting and Experiments]] (app analytics stacks), [[Performance and Profiling in Engines]] (performance testing).

## 1. What to test, and how

| Layer | Examples | Tool | Frequency |
|---|---|---|---|
| Pure logic unit tests | Damage formula, crit chance, inventory stacking, score combo, save migration v1→v3 | GUT/gdUnit4, UTF Edit Mode, xUnit on a shared .NET lib | Every commit |
| Generation validation | 1,000 seeds: every room reachable, exit exists, no enemy in spawn | Same, as a slow test | Nightly / before release |
| Scene/integration tests | Spawn player, simulate "jump" for 30 frames, assert airborne then grounded | gdUnit4 `scene_runner`, UTF Play Mode | Every commit (fast ones) |
| Smoke tests | Every scene in `res://scenes` loads and runs 60 frames headless without errors | Custom script (below) | Every commit |
| Replay tests | Recorded input file reproduces the same final score/state | Input recorder + seed | When touching core systems |
| Bot/monkey tests | Random inputs for 10 minutes; fail on errors, stuck states, NaN positions | Custom bot | Nightly |
| Performance tests | Frame time in a stress scene under budget | Profiler capture, Unity Performance Testing package | Before release |
| Human playtests | Fun, difficulty, clarity, onboarding | Playtest script, telemetry | Every milestone |
| Compatibility QA | Resolutions, controllers, Steam Deck, low-end GPU | QA matrix (section 8) | Before release |

What not to automate: "does this jump feel good", art, exact animation timings. Don't chase coverage numbers on gameplay scripts.

Design for testability: keep rules in plain classes/Resources (`DamageCalculator.compute(attacker, defender, rng)`), not inside `_physics_process`. Pass the RNG in. Gameplay nodes then call tested logic.

## 2. Godot: GUT

Install from the Asset Library (GUT 9.6.x targets Godot 4.6). Tests live in `res://test/`, files start with `test_`, classes extend `GutTest`.

Not run — check before use.

```gdscript
# res://test/unit/test_combo_scoring.gd
extends GutTest

var Scoring = preload("res://scripts/rules/scoring.gd")   # pure class, no scene

func test_first_orb_scores_base_points() -> void:
	var s = Scoring.new()
	assert_eq(s.add_orb(10), 10)

func test_combo_multiplies() -> void:
	var s = Scoring.new()
	s.add_orb(10)
	assert_eq(s.add_orb(10), 20, "second orb in window should be x2")

func test_combo_resets_after_window() -> void:
	var s = Scoring.new()
	s.add_orb(10)
	s.tick(2.0)                     # longer than the 1.5 s window
	assert_eq(s.combo, 0)

# Parameterised test
var damage_cases = [[10, 0, 10], [10, 5, 5], [3, 10, 1]]   # attack, armour, expected (min 1)
func test_damage_formula(p = use_parameters(damage_cases)) -> void:
	assert_eq(Scoring.damage(p[0], p[1]), p[2])

# Scene-level test with signals
func test_orb_emits_collected_signal() -> void:
	var orb = add_child_autofree(preload("res://scenes/orb.tscn").instantiate())
	watch_signals(Events)
	var player = add_child_autofree(preload("res://scenes/player.tscn").instantiate())
	player.global_position = orb.global_position
	await wait_physics_frames(3)    # older GUT: wait_frames
	assert_signal_emitted(Events, "orb_collected")
```

Run headless: `godot --headless -s addons/gut/gut_cmdln.gd -gdir=res://test -ginclude_subdirs -gexit -gjunit_xml_file=res://test_results.xml` (flags from memory; check `-gh` output).

## 3. Godot: gdUnit4

gdUnit4 6.x (latest **6.2.3** on 2026-12-01; repository now `godot-gdunit-labs/gdUnit4`, the old MikeSchulze URL redirects; Godot 4.5+) adds fluent assertions, mocks/spies, C# support and a **scene runner** that simulates input.

Not run — check before use.

```gdscript
# res://test/scene/player_test.gd
extends GdUnitTestSuite

func test_player_moves_right_when_input_held() -> void:
	var runner := scene_runner("res://scenes/main.tscn")
	var player: Node2D = runner.find_child("Player")
	var start_x := player.global_position.x
	runner.simulate_action_press("move_right")
	await runner.simulate_frames(30)
	runner.simulate_action_release("move_right")
	assert_float(player.global_position.x).is_greater(start_x + 50.0)

func test_inventory_stacks() -> void:
	var inv := auto_free(Inventory.new())
	inv.add("potion", 3)
	inv.add("potion", 2)
	assert_int(inv.count("potion")).is_equal(5)
	assert_array(inv.slots()).has_size(1)
```

CLI: `addons/gdUnit4/runtest.cmd -a res://test` (Windows) or `runtest.sh`; the GitHub Action is `godot-gdunit-labs/gdUnit4-action` (**v1.4.3** on 2026-12-01; formerly under MikeSchulze).

### Headless smoke test (no framework needed)

Not run — check before use.

```gdscript
# res://tools/smoke_test.gd — run: godot --headless --script res://tools/smoke_test.gd
extends SceneTree

const SCENE_DIR := "res://scenes"
const FRAMES := 60
var _failures := 0

func _initialize() -> void:
	_run.call_deferred()

func _run() -> void:
	for path in _find_scenes(SCENE_DIR):
		var packed := load(path) as PackedScene
		if packed == null:
			printerr("FAIL load: ", path); _failures += 1; continue
		var node := packed.instantiate()
		root.add_child(node)
		for i in FRAMES:
			await process_frame
		node.queue_free()
		await process_frame
		print("ok  ", path)
	print("Smoke test done, failures: ", _failures)
	quit(1 if _failures > 0 else 0)

func _find_scenes(dir_path: String) -> PackedStringArray:
	var out := PackedStringArray()
	var dir := DirAccess.open(dir_path)
	if dir == null: return out
	for f in dir.get_files():
		if f.ends_with(".tscn"): out.append(dir_path.path_join(f))
	for d in dir.get_directories():
		out.append_array(_find_scenes(dir_path.path_join(d)))
	return out
```

Script errors inside scenes print to stderr but don't stop the loop; in CI, also grep the output for `SCRIPT ERROR` and fail the job if found. Autoloads are not loaded when running with `--script` on a bare `SceneTree` (**unverified**; if your scenes depend on autoloads, run the smoke test as a normal scene instead).

## 4. Unity Test Framework

Setup: Window → General → Test Runner. Create an **Edit Mode** test assembly (asmdef referencing your game asmdef, `UNITY_INCLUDE_TESTS` constraint, NUnit) and a **Play Mode** one. Your game code must be in its own asmdef so tests can reference it.

Not run — check before use.

```csharp
// Tests/EditMode/ScoringTests.cs
using NUnit.Framework;

public class ScoringTests
{
    [Test]
    public void SecondOrbInWindow_DoublesPoints()
    {
        var s = new Scoring();
        s.AddOrb(10);
        Assert.That(s.AddOrb(10), Is.EqualTo(20));
    }

    [TestCase(10, 0, 10)]
    [TestCase(10, 5, 5)]
    [TestCase(3, 10, 1)]
    public void Damage_HasFloorOfOne(int attack, int armour, int expected)
        => Assert.That(Scoring.Damage(attack, armour), Is.EqualTo(expected));

    [Test]
    public void LootTable_IsDeterministicForSeed()
    {
        var a = new LootTable(seed: 42).RollMany(100);
        var b = new LootTable(seed: 42).RollMany(100);
        CollectionAssert.AreEqual(a, b);
    }
}
```

Not run — check before use.

```csharp
// Tests/PlayMode/PlayerSceneTests.cs
using System.Collections;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.TestTools;

public class PlayerSceneTests
{
    [UnityTest]
    public IEnumerator MainScene_LoadsWithoutErrors()
    {
        yield return SceneManager.LoadSceneAsync("Main");
        yield return null;                         // one frame
        Assert.That(Object.FindFirstObjectByType<PlayerController>(), Is.Not.Null);
        LogAssert.NoUnexpectedReceived();          // fails if errors were logged
    }

    [UnityTest]
    public IEnumerator Player_DiesOnEnemyContact()
    {
        yield return SceneManager.LoadSceneAsync("Main");
        var player = Object.FindFirstObjectByType<PlayerController>();
        var enemy = Object.Instantiate(Resources.Load<GameObject>("Enemy"), player.transform.position, Quaternion.identity);
        yield return new WaitForFixedUpdate();
        yield return new WaitForFixedUpdate();
        Assert.That(GameManager.Instance.State, Is.EqualTo(GameState.GameOver));
        Object.Destroy(enemy);
    }
}
```

CLI (CI): `Unity.exe -batchmode -nographics -projectPath . -runTests -testPlatform EditMode -testResults results/edit.xml -logFile -` (don't add `-quit` with `-runTests`). The community **GameCI** `unity-test-runner` GitHub Action runs this in Docker; it needs a Unity licence activation secret (**unverified** current steps for Personal licences).

## 5. Unreal (brief)

Automation tests via the Session Frontend / `-ExecCmds="Automation RunTests MyGame"`. Simple C++ test:

Not run — check before use.

```cpp
// Source/MyGame/Tests/ScoringTest.cpp
#include "Misc/AutomationTest.h"
#include "Scoring.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FScoringComboTest, "MyGame.Scoring.Combo",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FScoringComboTest::RunTest(const FString& Parameters)
{
    FScoring S;
    S.AddOrb(10);
    TestEqual(TEXT("Second orb doubles"), S.AddOrb(10), 20);
    return true;
}
```

Also: Functional Tests (actors placed in a test map), Automation Spec (BDD style), and Gauntlet for running packaged builds. (Test flag enum names changed in some 5.x versions, **unverified**.)

## 6. Determinism and replays

- One `RandomNumberGenerator` per system, seeded from a run seed, so "seed 123" always makes the same map and loot ([[Procedural Generation Recipes]]).
- Gameplay in the fixed tick; never use frame `delta` for rules that must replay.
- Record input actions per tick (`{tick, action, pressed}`) plus the seed; replay by feeding them back. A failed playtest run becomes a reproducible bug file. Floating-point differences across machines can still diverge long replays; that's acceptable for bug repro, not for multiplayer lockstep ([[Multiplayer Netcode]]).

## 7. Playtesting

### Who and when
| Round | Testers | Goal |
|---|---|---|
| Greybox | 2–3 friends or devs | Is the core loop understandable and promising? |
| Vertical slice | 5 strangers in the target audience | Onboarding, difficulty, "would you buy this?" |
| Pre-Next Fest demo | 10–30 via Discord or **Steam Playtest** | Bugs, balance, hardware spread |
| Release candidate | Mixed group + yourself on every target device | Polish, compatibility |

Steam Playtest is a free, separate app attached to your game where players request access; you control waves of invites (details in Steamworks; **unverified** current limits) ([[Publishing Indie Games]]).

### Session script (copy for each round)

Not run — check before use (template, not code).

```text
PLAYTEST SCRIPT — build v0.4.2 — 2026-12-05
Before: "I'm testing the game, not you. Please think aloud. I can't help you while you play."
Record: screen + mic (OBS), consent asked, recording deleted after notes.
Task: Play from the main menu for 20 minutes. Stop whenever you like.
Observer notes (timestamped): confusion, hesitation >5 s, deaths (where/why), quotes, smiles/frustration.
Do NOT: explain controls, point at the screen, defend design choices.
After (same 5 questions every time):
  1. In one sentence, what is this game?
  2. What was the goal?
  3. Most frustrating moment?
  4. Best moment?
  5. Would you keep playing? What would you pay? (ask last)
Then: 1–5 ratings for controls, clarity, difficulty (1 too easy, 5 too hard), fun.
```

Rules: change one big thing between rounds; fix "can't figure out how to start" issues before anything else; believe what players do over what they say.

## 8. Telemetry for balance

Collect a small set of events, opt-in, with a random install ID (no names, emails, IPs stored). Under UK/EU GDPR even pseudonymous IDs can be personal data, so say what you collect in the privacy notice and offer an off switch ([[GDPR and Data Protection for Small Apps]]).

| Event | Fields | Answers |
|---|---|---|
| `run_start` | seed, build, difficulty | Sessions per player |
| `run_end` | duration, score, level reached, cause | Session length, difficulty curve |
| `death` | level, x, y, killer, time in level | Death heatmaps, unfair enemies |
| `level_complete` | level, time, deaths | Par times, spikes |
| `offer_pick` | offered ids, picked id | Pick rate per upgrade |
| `quit_mid_run` | level, time | Rage-quit hotspots |

Not run — check before use.

```gdscript
# res://scripts/autoload/telemetry.gd -> "Telemetry"
# Playtest mode: writes JSON lines locally. Optional upload to YOUR endpoint (never a third party you haven't vetted).
extends Node

const FILE := "user://telemetry.jsonl"
const UPLOAD_URL := ""             # e.g. "https://your-api.example/events" ; empty = local only
const BATCH := 20
var enabled := false               # set from the opt-in setting
var install_id := ""
var _queue: Array[Dictionary] = []
var _http := HTTPRequest.new()

func _ready() -> void:
	add_child(_http)
	enabled = bool(Saves.get_setting("telemetry_opt_in", false))
	install_id = str(Saves.get_setting("install_id", ""))
	if install_id == "":
		install_id = "%x%x" % [randi(), randi()]
		Saves.set_setting("install_id", install_id)

func track(event: String, fields: Dictionary = {}) -> void:
	if not enabled: return
	var e := {
		"e": event, "t": Time.get_unix_time_from_system(),
		"id": install_id, "v": ProjectSettings.get_setting("application/config/version", "dev"),
	}
	e.merge(fields)
	var f := FileAccess.open(FILE, FileAccess.READ_WRITE if FileAccess.file_exists(FILE) else FileAccess.WRITE)
	if f:
		f.seek_end()
		f.store_line(JSON.stringify(e))
	_queue.append(e)
	if UPLOAD_URL != "" and _queue.size() >= BATCH:
		_flush()

func _flush() -> void:
	if _http.get_http_client_status() != HTTPClient.STATUS_DISCONNECTED: return
	var body := JSON.stringify(_queue)
	_queue.clear()
	_http.request(UPLOAD_URL, ["Content-Type: application/json"], HTTPClient.METHOD_POST, body)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST and UPLOAD_URL != "" and not _queue.is_empty():
		_flush()
```

Usage: `Telemetry.track("death", {"level": 3, "x": global_position.x, "y": global_position.y, "killer": "slime"})`. Analyse with a spreadsheet pivot or a short Python/pandas script; plot death positions over a level screenshot for a heatmap. Hosted options: GameAnalytics (free tier), Unity Analytics (UGS), self-hosted PostHog (**unverified** current pricing/terms).

Balance rules of thumb: an upgrade picked under 5% when offered is a trap or boring; over 60% is mandatory; a level where >40% of runs end is a wall unless it's the intended boss.

## 9. Bug reports and crash reporting

**In-game report (F8)**: capture screenshot, last log, current save, settings, build and system info, a short description; zip it; open the folder or upload.

Not run — check before use.

```gdscript
# res://scripts/autoload/bug_report.gd -> "BugReport"
extends Node

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and event.keycode == KEY_F8:
		create_report("Quick report")

func create_report(description: String) -> String:
	var stamp := Time.get_datetime_string_from_system().replace(":", "-")
	var dir := "user://bug_reports"
	DirAccess.make_dir_recursive_absolute(dir)
	var zip_path := "%s/report_%s.zip" % [dir, stamp]
	var zip := ZIPPacker.new()
	if zip.open(zip_path) != OK: return ""
	# screenshot
	var img := get_viewport().get_texture().get_image()
	_add(zip, "screenshot.png", img.save_png_to_buffer())
	# system info
	var info := {
		"description": description,
		"version": ProjectSettings.get_setting("application/config/version", "dev"),
		"engine": Engine.get_version_info().string,
		"os": OS.get_name() + " " + OS.get_version(),
		"gpu": RenderingServer.get_video_adapter_name(),
		"driver": RenderingServer.get_video_adapter_api_version(),
		"cpu": OS.get_processor_name(),
		"locale": OS.get_locale(),
		"screen": str(DisplayServer.screen_get_size()),
		"scene": get_tree().current_scene.scene_file_path if get_tree().current_scene else "",
	}
	_add(zip, "info.json", JSON.stringify(info, "  ").to_utf8_buffer())
	# log and save (file logging is on by default on desktop: user://logs/godot.log)
	for p in ["user://logs/godot.log", "user://orb_rush.cfg"]:
		if FileAccess.file_exists(p):
			_add(zip, p.get_file(), FileAccess.get_file_as_bytes(p))
	zip.close()
	OS.shell_open(ProjectSettings.globalize_path(dir))   # show the folder to the player
	return zip_path

func _add(zip: ZIPPacker, name: String, bytes: PackedByteArray) -> void:
	zip.start_file(name)
	zip.write_file(bytes)
	zip.close_file()
```

Unity equivalents: `Application.logMessageReceived` to buffer logs, `ScreenCapture.CaptureScreenshotAsTexture()`, `SystemInfo.graphicsDeviceName`, `Application.persistentDataPath`; the player log is at `%USERPROFILE%\AppData\LocalLow\<Company>\<Product>\Player.log`.

**Crash reporting**: Sentry has an official Godot SDK and a Unity SDK; Backtrace and Unity Cloud Diagnostics are alternatives (**unverified** current free tiers). Upload debug symbols for native crashes. Track issues in GitHub Issues with labels `bug`, `severity:crash/major/minor`, `repro:always/sometimes` ([[Bug Triage Repro and Crash Dumps]]).

## 10. Pre-release QA matrix

| Area | Check |
|---|---|
| Boot | First run with no save; run with an old-version save; corrupted save file; read-only save folder |
| Paths | Windows user name with spaces/accents (`C:\Users\Zoë Smith`); OneDrive-redirected Documents |
| Display | 1280×720, 1920×1080, 2560×1440, 3840×2160, ultrawide 21:9, 16:10 (Steam Deck 1280×800); windowed/fullscreen/borderless; alt-tab; second monitor; unplugging a monitor |
| Refresh | 60, 144, 240 Hz; vsync off; frame cap; physics behaves the same |
| Input | Keyboard only; mouse only menus; Xbox, PlayStation and Switch Pro pads; hot-plug and unplug mid-game (pause); rebinding persists ([[Game Input and Readability]]) |
| Focus | Lose focus pauses; audio mutes or continues per setting |
| Locale | Decimal comma locales (German) in settings files; non-English OS; long translated strings |
| Hardware | Integrated GPU laptop; 8 GB RAM machine; Steam Deck |
| Audio | No audio device; Bluetooth headset switching |
| Steam | Overlay, achievements, cloud saves, offline mode ([[Steam Tools Build Guide]]) |
| Store | Build is the release config; version number visible; no debug keys enabled |

## Decision guide

| If | Then |
|---|---|
| Godot, want simple xUnit-style tests | GUT |
| Godot, want scene/input simulation and C# | gdUnit4 |
| Godot C# with heavy pure logic | Put rules in a .NET class library and test with xUnit ([[Unit Testing in .NET]]) |
| Unity | Unity Test Framework, Edit Mode first |
| Bugs you can't reproduce | Seeds + input recording + F8 reports |
| Arguing about balance | Telemetry from 20+ runs, then decide |
| Unsure if it's fun | Playtest with strangers, not more tests |

## Worked example

**Goal:** a complete, small test setup for Orb Rush ([[Build a Small Game Start to Finish in Godot]]) that runs on every push: **GUT unit tests** for the combo scoring rules, a **replay test** that proves a recorded run reproduces the same score from a seed, the **smoke test** from section 3, and a **GitHub Actions** job that exports the web build only if all of them pass. Other worked examples already add an arena-validation tool ([[Tilemaps and Level Design Workflow]]) and save-migration tests ([[Save Systems and Settings Menus]]); this job runs those too.

### 1. Extract the rule so it can be tested

The walkthrough's `Game._on_orb()` mixes rules and signals. Move the maths into a pure class:

Not run — check before use.

```gdscript
# scripts/rules/combo_scoring.gd
class_name ComboScoring
extends RefCounted
const WINDOW := 1.5
var score := 0
var combo := 0
var _timer := 0.0

func collect(points: int) -> void:
	combo += 1
	_timer = WINDOW
	score += points * combo

func tick(delta: float) -> bool:              # returns true when the combo just broke
	if _timer <= 0.0: return false
	_timer -= delta
	if _timer <= 0.0 and combo > 0:
		combo = 0
		return true
	return false
```

`Game` now owns a `ComboScoring` instance, calls `collect()` from `_on_orb` and `tick()` from `_process`, and emits the same signals as before.

### 2. Unit tests (GUT)

Not run — check before use.

```gdscript
# test/unit/test_combo_scoring.gd
extends GutTest

func test_first_orb_scores_base_points() -> void:
	var s := ComboScoring.new()
	s.collect(10)
	assert_eq(s.score, 10)
	assert_eq(s.combo, 1)

func test_combo_multiplies_each_orb() -> void:
	var s := ComboScoring.new()
	for i in 3: s.collect(10)
	assert_eq(s.score, 10 + 20 + 30, "x1 + x2 + x3")

func test_combo_breaks_after_window() -> void:
	var s := ComboScoring.new()
	s.collect(10)
	assert_false(s.tick(1.4), "still inside the 1.5 s window")
	assert_true(s.tick(0.2), "window passed")
	assert_eq(s.combo, 0)
	s.collect(10)
	assert_eq(s.score, 20, "combo restarted at x1")

func test_window_edge_exactly_at_limit() -> void:
	var s := ComboScoring.new()
	s.collect(10)
	assert_true(s.tick(1.5), "exactly 1.5 s breaks the combo (<= 0 check)")
```

The last test pins down an edge case on purpose: if someone changes `<=` to `<`, the test fails and forces a decision rather than a silent feel change.

### 3. Replay test: seed + recorded inputs → same score

Record inputs per physics tick (Command pattern from [[Game Programming Patterns]]) in debug builds:

Not run — check before use.

```gdscript
# scripts/debug/input_recorder.gd  (autoload "Recorder"; Process Mode Always; physics priority -100 so it runs first)
extends Node
var recording := false
var replaying := false
var frames: Array = []          # one Vector2 per physics tick (move input); add dash bools if needed
var _i := 0

func _physics_process(_d: float) -> void:
	if recording:
		frames.append(Input.get_vector("move_left", "move_right", "move_up", "move_down"))
	elif replaying and _i < frames.size():
		current = frames[_i]; _i += 1

var current := Vector2.ZERO

func move_vector() -> Vector2:
	return current if replaying else Input.get_vector("move_left", "move_right", "move_up", "move_down")

func save(path: String, run_seed: int) -> void:
	var f := FileAccess.open(path, FileAccess.WRITE)
	f.store_string(JSON.stringify({"seed": run_seed, "frames": frames.map(func(v): return [v.x, v.y])}))
```

The player reads `Recorder.move_vector()` instead of `Input.get_vector()`. Save a 60 s run to `res://test/replays/run_seed_42.json` together with the final score it produced, then assert it in a test:

Not run — check before use.

```gdscript
# test/integration/test_replay.gd
extends GutTest
const MAIN := preload("res://scenes/main.tscn")

func test_seed_42_replay_reproduces_score() -> void:
	var data = JSON.parse_string(FileAccess.get_file_as_string("res://test/replays/run_seed_42.json"))
	Recorder.frames = data.frames.map(func(a): return Vector2(a[0], a[1]))
	Recorder.replaying = true
	Game.daily_next = false
	Game.run_seed = int(data.seed)             # the spawner seeds its stream from this
	var main = add_child_autofree(MAIN.instantiate())
	await wait_physics_frames(Recorder.frames.size() + 5)
	assert_eq(Game.score, int(data.expected_score), "replay drifted: gameplay changed or randomness leaked")
	Recorder.replaying = false
```

When this fails after a change you meant to make (a new enemy type, tuned speeds), re-record the replay and update `expected_score` in the same commit; when it fails after an "unrelated" change, you have found a determinism leak (a global `randf()` in gameplay, frame-`delta` rules, dictionary order). Float differences between machines can make very long replays diverge, so keep replays to about 60 s ([[Procedural Generation Recipes]] covers RNG streams).

### 4. CI pipeline (GitHub Actions)

Not run — check before use.

```yaml
# .github/workflows/test-and-build.yml
name: test-and-build
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    container: barichello/godot-ci:4.7.2        # community image; confirm the tag exists
    steps:
      - uses: actions/checkout@v7
      - name: Import project (first run builds .godot/)
        run: godot --headless --import || true
      - name: Unit + integration tests (GUT)
        run: godot --headless -s addons/gut/gut_cmdln.gd -gdir=res://test -ginclude_subdirs -gexit -gjunit_xml_file=res://test_results.xml
      - name: Smoke test all scenes
        run: godot --headless --script res://tools/smoke_test.gd 2>&1 | tee smoke.log; ! grep -q "SCRIPT ERROR" smoke.log
      - name: Arena and save checks
        run: |
          godot --headless --script res://tools/check_arenas.gd
          godot --headless --script res://tests/test_progress_migration.gd
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: test-results, path: test_results.xml }
  export-web:
    needs: test
    runs-on: ubuntu-latest
    container: barichello/godot-ci:4.7.2
    steps:
      - uses: actions/checkout@v7
      - run: mkdir -p build/web && godot --headless --export-release "Web" build/web/index.html
      - uses: actions/upload-artifact@v4
        with: { name: web-build, path: build/web }
```

GUT CLI flags and `wait_physics_frames` are as remembered for GUT 9.x (**unverified**; check `gut_cmdln.gd -gh`). The `--import` step exists because a fresh checkout has no `.godot/` cache and class names (`ComboScoring`) are not registered until the first import (behaviour **unverified** for 4.7; if tests can't find `class_name` types, this is why).

**Check it works:** break the rule on purpose (change `points * combo` to `points + combo`) and push: `test_combo_multiplies_each_orb` and the replay test fail, and the web export job doesn't run. Revert and both go green.


## What great looks like (QA acceptance checklist)

- [ ] **CI on every push**: unit tests + headless smoke test + export build; red builds are fixed before new features.
- [ ] **Deterministic core**: seeded RNG and a replay test that reproduces a recorded run's score exactly.
- [ ] **Soak test**: the monkey bot (below) runs 30+ minutes without errors, leaks (orphan nodes / memory flat) or soft-locks.
- [ ] **At least three playtest rounds** with fresh players before release, each with a written list of changes and a re-test.
- [ ] **Save regression folder** loads saves from every released version ([[Save Systems and Settings Menus]]).
- [ ] **QA matrix** (section 10) passed on every target: Windows clean install, Steam Deck, web browsers, controller-only, 4K and 1280×800.
- [ ] **Accessibility pass**: remapping, subtitles, text size, colour-blind check (greyscale and simulators), reduced flashing/shake, playable without sound.
- [ ] **Crash path works**: a forced crash produces a log/dump the player can find and send; the bug-report hotkey creates a zip.
- [ ] **Known issues list** published with the release, and a hotfix pipeline tested.

## Monkey and soak testing (Godot 4.7)

A bot that presses random inputs for a long time finds crashes, soft-locks and leaks humans miss. Run it nightly or before releases.

Not run — check before use.

```gdscript
# monkey.gd - autoload enabled by command line: godot --path . -- --monkey=1800
extends Node

const ACTIONS := [&"move_left", &"move_right", &"move_up", &"move_down", &"jump", &"dash", &"attack", &"pause", &"ui_accept", &"ui_cancel"]
var _seconds := 0.0
var _elapsed := 0.0
var _rng := RandomNumberGenerator.new()
var _held: Array[StringName] = []
var _next_change := 0.0
var _start_orphans := 0

func _ready() -> void:
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--monkey="):
			_seconds = float(arg.get_slice("=", 1))
	set_process(_seconds > 0.0)
	process_mode = Node.PROCESS_MODE_ALWAYS
	_rng.seed = 12345                                        # reproducible runs
	_start_orphans = int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))

func _process(delta: float) -> void:
	_elapsed += delta
	if _elapsed >= _next_change:
		_next_change = _elapsed + _rng.randf_range(0.05, 0.6)
		for a in _held: Input.action_release(a)
		_held.clear()
		for i in _rng.randi_range(0, 3):
			var a: StringName = ACTIONS[_rng.randi() % ACTIONS.size()]
			Input.action_press(a)
			_held.append(a)
	if int(_elapsed) % 60 == 0 and int(_elapsed - delta) % 60 != 0:
		var orphans := int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
		print("[monkey] t=%ds fps=%d orphans=%d mem=%.1fMB" % [_elapsed, Engine.get_frames_per_second(),
			orphans, Performance.get_monitor(Performance.MEMORY_STATIC) / 1048576.0])
		if orphans > _start_orphans + 500:
			push_error("[monkey] orphan nodes growing: possible leak")
	if _elapsed >= _seconds:
		print("[monkey] done without crash")
		get_tree().quit(0)
```

Pair it with a watchdog in CI that fails the job if the process exits non-zero, prints `ERROR`, or doesn't finish within `seconds + 120`. Weight the action list towards gameplay (fewer `pause` presses) once the menus are known to be solid.

## Playtesting: Steam Playtest, surveys and the numbers to collect

**Steam Playtest** is a separate free app attached to your game's store page that players request access to; you choose how many to let in. It's the easiest way to run closed tests with strangers before Next Fest, and it doesn't count as your demo (details in Steamworks docs, **unverified** current limits).

**Collect per session** (from telemetry or by watching):

| Metric | Why | Warning sign |
|---|---|---|
| Time to first meaningful action | Onboarding clarity | > 60 s in an action game |
| Time to first fail and cause | Difficulty start | Fails before learning the core verb |
| Session length and quit point | Engagement | Many quits at the same spot → spike or bug |
| Restarts after fail | "One more go" factor | < 50% restart voluntarily |
| Features discovered | UI and teaching | Core features unused by > 30% |

**Survey (5 questions max, after play):** 1) Describe the game in one sentence. 2) What was the best moment? 3) What was the most frustrating moment? 4) How likely are you to keep playing (1–5)? 5) Anything confusing? Don't ask "Did you have fun?" (everyone says yes) or "What features should I add?" (feature lists, not problems).

Interpret by patterns: one tester's complaint is an anecdote; three testers stuck in the same place is a design problem. Fix problems, not their proposed solutions.

## Second worked example: smoke-testing a web build with Playwright

**Goal:** every push builds the Godot (or Unity/Phaser) web export and runs a headless browser test that the game loads, renders non-black frames, starts after a click and logs no errors. Web builds break in ways desktop builds don't (missing headers, MIME types, audio policies). Web test practices in general: [[Testing in Game Engines]] and the web section of the AI Build Kit ([[Template - Vite React SPA]] for Playwright setup).

Not run — check before use (Node 20+, `@playwright/test` 1.4x; serve `build/web` with any static server on port 8060).

```typescript
// tests/web-smoke.spec.ts
import { test, expect } from "@playwright/test";

test("web build loads, renders and accepts input", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push(e.message));

  await page.goto("http://localhost:8060/index.html");
  const canvas = page.locator("canvas");
  await expect(canvas).toBeVisible({ timeout: 30_000 });

  // Godot shows a start button or needs a click for audio; click the canvas centre.
  await canvas.click();
  await page.waitForTimeout(3_000);                      // let a few seconds of frames render

  // Check the canvas isn't a single flat colour (black screen = renderer failed).
  const distinctColours = await canvas.evaluate((c: HTMLCanvasElement) => {
    const probe = document.createElement("canvas");
    probe.width = 64; probe.height = 36;
    const ctx = probe.getContext("2d")!;
    ctx.drawImage(c, 0, 0, 64, 36);                      // needs preserveDrawingBuffer or a fresh frame
    const data = ctx.getImageData(0, 0, 64, 36).data;
    const set = new Set<number>();
    for (let i = 0; i < data.length; i += 16) set.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    return set.size;
  });
  expect(distinctColours).toBeGreaterThan(4);

  await page.keyboard.down("KeyD"); await page.waitForTimeout(500); await page.keyboard.up("KeyD");
  expect(errors, errors.join("\n")).toEqual([]);
});
```

**Edge cases:** WebGL canvases may read back as blank unless the engine keeps the drawing buffer (if the colour check is flaky, take `page.screenshot()` and compare against a baseline instead); headless Chromium may need `--use-gl=swiftshader` or `--enable-unsafe-swiftshader` flags in CI (**unverified** for current Playwright); threaded Godot exports need COOP/COEP headers on the test server too. **Check it works:** break the build on purpose (delete the `.pck`) and the test fails with a clear error.

## Common AI mistakes with game testing

| Mistake | Fix |
|---|---|
| Tests rendering details or exact float positions | Test rules and state (score, inventory, transitions); playtest the feel |
| Uses `randf()` in game logic and then can't reproduce bugs | Seeded `RandomNumberGenerator` streams per system |
| Writes tests that depend on frame timing | Simulate fixed steps or use scene runners with explicit frame counts |
| Old gdUnit4 URLs/actions under MikeSchulze | `godot-gdunit-labs/gdUnit4` and `godot-gdunit-labs/gdUnit4-action` |
| Only tests in the editor | Headless exported-build smoke test in CI |
| Playtests with friends who already know the game | Fresh players each round; watch silently |
| Asks testers what to add | Ask what confused or frustrated them |
| Collects telemetry without consent or a privacy note | Opt-in, minimal, documented (section 8) |
| No crash log location shown to players | Log path in the bug-report screen and store page FAQ |

## Pitfalls
- Testing gameplay scripts that depend on frame timing; extract logic instead.
- Flaky Play Mode tests from physics timing; wait for fixed updates, use generous thresholds.
- Telemetry on by default without consent; or collecting more than you will ever read.
- Helping playtesters; you won't be there when real players get stuck.
- Only testing in the editor; exported builds differ (paths, shaders, web audio).
- Ignoring the log: Godot and Unity print warnings that predict crashes.
- No version number on screen or in reports, so you can't match bugs to builds.

## Checklist
- [ ] Rules extracted into testable classes; RNG injected.
- [ ] Smoke test of all scenes runs in CI on every push.
- [ ] Save round-trip and migration tests exist.
- [ ] Playtest script and questions saved; notes per round in the project folder.
- [ ] Telemetry opt-in, documented in the privacy notice, off by default in release.
- [ ] F8 bug report works in an exported build.
- [ ] QA matrix completed for the release candidate.

## FAQ

**What is worth automating in a small arcade game?** Scoring and other rules, save/load and migration, generator validity, and a "every scene loads" smoke test. Leave feel, difficulty and fun to playtests (section 1).

**GUT or gdUnit4?** GUT for simple xUnit-style tests (9.6.x targets Godot 4.6); gdUnit4 when you want scene runners that simulate input, mocks, or C# tests (sections 2 and 3).

**How many playtesters do I need?** 3–5 per round finds most of the big problems; run several small rounds and change one big thing between them (section 7).

**Why do my Play Mode / scene tests fail randomly?** Physics timing and frame order. Wait for physics frames rather than real time, use generous thresholds, and seed every random stream.

**Can I collect telemetry from a free itch.io build?** Only opt-in, anonymous and documented in a privacy notice; under UK/EU GDPR even a random install ID can count as personal data (section 8, [[GDPR and Data Protection for Small Apps]]).

**How do players send good bug reports?** An F8 button that zips the log, a screenshot, the save, settings and system info, plus a one-line description (section 9).

**What should I test right before release?** The QA matrix in section 10 on the exported release build: display modes, controllers, odd user-folder paths, old saves, Steam overlay and cloud.

**Do I need tests for a game jam?** No; a quick smoke run of the exported build is enough. Add tests when a project outlives the jam ([[Scope Control and Game Jams]]).

**What's the latest GUT and gdUnit4?** On 2026-12-01: GUT 9.6.1 (Godot 4.6+) and gdUnit4 6.2.3 from `godot-gdunit-labs/gdUnit4`, with the CI action `godot-gdunit-labs/gdUnit4-action` v1.4.3.

**How long should a soak test run?** 30–60 minutes for a small game before each release, overnight for bigger ones. Look for flat memory and orphan-node counts after the first few minutes.

**How many playtesters per round?** 3–5 fresh players find most of the big problems; more players mostly repeat the same findings. Run more rounds rather than bigger rounds.

**Can I test a web build automatically?** Yes: serve the export and drive it with Playwright (second worked example); check it loads, renders, accepts input and logs no errors.

## Unverified / changes fast
- gdUnit4 official support matrix for Godot 4.7/4.8 (check the release notes of 6.2.x).
- GUT CLI flags and `wait_physics_frames` vs `wait_frames` naming in 9.x.
- Godot `--script` mode and autoload loading.
- GameCI licence activation steps; Unity Test Framework package version in Unity 6.3/6.5.
- Unreal automation flag names in 5.7/5.8.
- Steam Playtest limits; Sentry/GameAnalytics/PostHog free tiers.

- Steam Playtest limits and setup details.
- Headless WebGL flags for Playwright in CI.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Pixelorama and learn-gdscript are Godot projects with tests and CI worth reading; Bevy shows CI at a large open source engine.
- [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]] — project templates with test folders and CI starting points.
- [[Definition of Done Checklists per App Type]] — release-quality gates that pair with the QA matrix.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — why "the build boots" and "old saves load" deserve automated checks.
- GUT (Godot Unit Test) — https://github.com/bitwes/Gut
- gdUnit4 — https://github.com/godot-gdunit-labs/gdUnit4 (CI action: https://github.com/godot-gdunit-labs/gdUnit4-action)
- Unity Test Framework — https://docs.unity3d.com/Packages/com.unity.test-framework@latest
- GameCI (Unity in CI) — https://game.ci/

- gdUnit4 GitHub Action — https://github.com/godot-gdunit-labs/gdUnit4-action
- Playwright docs — https://playwright.dev/docs/intro

## Sources
- https://godotengine.org/asset-library/asset/edit/21096 (GUT for Godot 4.6, version 9.6.1, requires Godot 4.6; checked 2026-11 via search)
- https://github.com/godot-gdunit-labs/gdUnit4 and https://godot-gdunit-labs.github.io/gdUnit4/latest (gdUnit4 6.2.3, Godot 4.5+; repository move and action v1.4.3 confirmed 2026-12-01)
- https://docs.unity3d.com/Packages/com.unity.test-framework@latest (Unity Test Framework; from memory, **unverified** version)
- https://docs.godotengine.org/en/stable/classes/class_zippacker.html (ZIPPacker; from memory, **unverified**)
- https://dev.epicgames.com/documentation/en-us/unreal-engine/automation-test-framework-in-unreal-engine (Unreal automation; from memory, **unverified**)

- gdUnit4 6.2.3 and gdUnit4-action v1.4.3 under `godot-gdunit-labs`, GUT 9.6.1 and Godot 4.7.2 as latest: confirmed by the vault coordinator's check on 2026-12-01.

## Related
- [[Solo Developer Testing Strategy]] · [[Beta Testing and Manual QA]] · [[Bug Triage Repro and Crash Dumps]]
- [[Unit Testing in .NET]] · [[Property-Based Testing and Fuzzing]] · [[Desktop Testing Crash Reporting and CI]]
- [[Analytics Crash Reporting and Experiments]] · [[GDPR and Data Protection for Small Apps]] · [[Testing Roblox Games]]
- [[Game Programming Patterns]] · [[Procedural Generation Recipes]] · [[Performance and Profiling in Engines]]
- [[Tilemaps and Level Design Workflow]] · [[Game Engines & Gamedev MOC]]
