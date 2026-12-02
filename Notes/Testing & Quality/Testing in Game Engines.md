---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, gamedev, unity, godot, ci]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Automated tests for Unity 6 (Unity Test Framework edit and play mode, Input System test fixture, batchmode, GameCI) and Godot 4.5–4.7 (GUT and gdUnit4, scene runners, input simulation, headless runs), plus how to make game logic deterministic enough to test."
use-when: ["adding unit or play-mode tests to a Unity 6 project", "testing a Godot 4 game with GUT or gdUnit4", "simulating input or frames in an engine test", "making game logic deterministic (seeded RNG, fixed timestep, injected time)", "running engine tests headless in GitHub Actions"]
stack: [unity, csharp, nunit, godot, gdscript, gut, gdunit4, github-actions, gameci]
level: intermediate
verified: 2026-11-28
---

# Testing in Game Engines

> [!summary] TL;DR
> - Most game bugs worth automating are **logic bugs**: damage maths, inventory, save/load, progression, state machines. Pull that code into **plain classes** with no engine calls and test it with fast edit-mode tests (Unity) or plain GUT/gdUnit4 tests (Godot). Keep scene tests few.
> - **Unity 6:** Unity Test Framework (a core package; its version follows the Editor in Unity 6). **Edit mode** = NUnit `[Test]`, milliseconds. **Play mode** = `[UnityTest]` coroutines that step frames. Input via `InputTestFixture` from the Input System package. CLI: `-batchmode -runTests -testPlatform EditMode` (no `-quit`).
> - **Godot 4:** pick **GUT** (GDScript-first, simple, long-lived) or **gdUnit4 v6** (needs Godot 4.5+, fluent asserts, scene runner with input and frame simulation, C# support via gdUnit4Net). Run headless with `godot --headless`.
> - Determinism: **seed every RNG**, inject a **clock/delta**, call the tick function directly with a fixed `delta`, and never assert on physics positions to the last decimal.
> - CI: **GameCI** (`game-ci/unity-test-runner@v4`, needs Unity licence secrets) for Unity; a Godot Docker image or setup action + `--headless` for Godot. Upload JUnit/NUnit XML.

## Use this note when

- You're building a game in Unity or Godot and want regression tests that survive refactors.
- You need to simulate key presses, frames or time in a test.
- **Read instead:** Roblox games → [[Testing Roblox Games]]; engine basics → [[Unity 6 Crash Course]] and [[Godot 4 Crash Course]]; game architecture that makes testing easy → [[Game Architecture - Loop, Systems and ECS]] and [[Game Programming Patterns]]; state machines → [[State Machines for Apps and Games]]; frame-time and profiling → [[Performance and Profiling in Engines]]; save files → [[Save Systems and Settings Menus]]; playtesting → [[Beta Testing and Manual QA]].

## What to test in a game

| Code | Test level | Example asserts |
|---|---|---|
| Damage, stats, crits, buffs | Unit (pure class) | 100 atk vs 30 def = 70; crit doubles; buff expires after 5 s of injected time |
| Inventory, crafting, shop | Unit | Can't buy with 0 gold; stack limit 99; craft consumes inputs exactly once |
| Progression, XP curves, unlocks | Unit + property tests ([[Property-Based Testing and Fuzzing]]) | XP to next level always rises; no level skipped |
| Save/load and migration | Unit + snapshot ([[Snapshot Testing with Verify]]) | Round trip; v1 save loads in v3 |
| State machines (player, AI, menus) | Unit | Can't jump while stunned; dead → respawn only via timer |
| Procedural generation | Unit with fixed seed | Seed 42 always gives the same map hash; every room reachable ([[Procedural Generation Recipes]]) |
| Player controller feel | Play mode / scene runner | Holding jump 0.2 s reaches height > 2 units; coyote time works |
| Scene wiring | Play mode smoke | Main scene loads with no errors; every level loads; HUD binds |
| Performance | Benchmarks/Profiler, not unit tests | Frame time budget checked manually or with a perf test package |
| Fun, juice, difficulty | Playtests, not code | [[Game Feel and Juice]] |

Rule: if a test needs a scene, a camera and 60 frames, ask whether the logic can move into a class you can call directly.

## Making game code testable and deterministic

1. **Separate the rules from the engine.** `CombatRules`, `Inventory`, `QuestLog` are plain C# classes (Unity) or `RefCounted`/plain scripts (Godot). `MonoBehaviour`/`Node` scripts only read input, call the rules, and update visuals.
2. **Inject time.** Pass `deltaTime` into `Tick(float dt)` instead of reading `Time.deltaTime` or `get_process_delta_time()` inside the logic.
3. **Seed randomness.** Use `System.Random(seed)` or `Unity.Mathematics.Random(seed)` in Unity; `RandomNumberGenerator.new()` with `.seed = 42` in Godot. Never the global `Random`/`randi()` in logic under test.
4. **Fixed steps.** Simulate by calling `Tick(1f/60f)` N times. Real physics in Unity (PhysX) and Godot (Godot Physics / Jolt, the 4.6+ default for new 3D projects) isn't guaranteed bit-identical across machines; assert with tolerances (`Is.EqualTo(2f).Within(0.05f)`).
5. **No singletons in rules.** Pass dependencies (an `IClock`, an `IRandom`, a `SaveStore`). Autoloads and static managers are fine at the edge.

## Unity 6: Unity Test Framework

Open **Window → General → Test Runner**. In Unity 6 the Test Framework is a core package whose version follows the Editor (docs exist for 6.6 and 6.7 beta as of 2026-11); 6.3 is the current LTS.

### Assembly definitions

Pure logic gets its own asmdef so edit-mode tests can reference it without dragging in scenes.

Not run — check before use.
```json
// Assets/Scripts/Core/Game.Core.asmdef  — rules only, no UnityEngine needed
{
  "name": "Game.Core",
  "noEngineReferences": true,
  "references": []
}
```

Not run — check before use.
```json
// Assets/Tests/EditMode/Game.Core.Tests.asmdef
{
  "name": "Game.Core.Tests",
  "references": ["Game.Core", "UnityEngine.TestRunner", "UnityEditor.TestRunner"],
  "includePlatforms": ["Editor"],
  "overrideReferences": true,
  "precompiledReferences": ["nunit.framework.dll"],
  "defineConstraints": ["UNITY_INCLUDE_TESTS"],
  "autoReferenced": false
}
```

Play-mode tests use the same shape but `"includePlatforms": []` and reference your gameplay asmdef plus `Unity.InputSystem` and `Unity.InputSystem.TestFramework`. Add `"com.unity.inputsystem"` to `testables` in `Packages/manifest.json` to get the Input System test fixture:

Not run — check before use.
```json
// Packages/manifest.json (fragment)
{
  "testables": ["com.unity.inputsystem"]
}
```

`noEngineReferences: true` also means `Game.Core` could be compiled by a normal `dotnet test` project outside Unity (link the `.cs` files), which gives you sub-second tests and CI on a Linux runner with no Unity licence. Worth it once the rules code is large.

### Edit-mode tests (fast, no frames)

Not run — check before use.
```csharp
// Assets/Tests/EditMode/CombatRulesTests.cs
using Game.Core;
using NUnit.Framework;

public class CombatRulesTests
{
    [Test]
    public void Damage_is_attack_minus_defence_with_floor_of_one()
    {
        Assert.That(CombatRules.Damage(attack: 100, defence: 30), Is.EqualTo(70));
        Assert.That(CombatRules.Damage(attack: 10, defence: 50), Is.EqualTo(1));
    }

    [TestCase(42)]
    [TestCase(7)]
    public void Crits_are_deterministic_for_a_seed(int seed)
    {
        var a = new CritRoller(new System.Random(seed), critChance: 0.25f);
        var b = new CritRoller(new System.Random(seed), critChance: 0.25f);
        for (var i = 0; i < 1000; i++)
            Assert.That(a.Roll(), Is.EqualTo(b.Roll()));
    }

    [Test]
    public void Poison_ticks_every_second_and_expires()
    {
        var target = new Health(100);
        var poison = new PoisonEffect(damagePerTick: 5, tickEvery: 1f, duration: 3f);
        for (var i = 0; i < 60 * 4; i++) poison.Tick(target, dt: 1f / 60f);   // 4 seconds
        Assert.That(target.Current, Is.EqualTo(85));   // 3 ticks
        Assert.That(poison.Expired, Is.True);
    }
}
```

### Play-mode tests (frames, scenes, input)

Not run — check before use.
```csharp
// Assets/Tests/PlayMode/PlayerJumpTests.cs
using System.Collections;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.SceneManagement;
using UnityEngine.TestTools;

public class PlayerJumpTests : InputTestFixture   // from Unity.InputSystem.TestFramework
{
    private Keyboard _keyboard;

    public override void Setup()
    {
        base.Setup();                       // isolates InputSystem state per test
        _keyboard = InputSystem.AddDevice<Keyboard>();
    }

    [UnityTest]
    public IEnumerator Space_makes_the_player_leave_the_ground()
    {
        yield return SceneManager.LoadSceneAsync("TestArena_Flat", LoadSceneMode.Single);
        var player = Object.FindAnyObjectByType<PlayerController>();
        Assert.That(player, Is.Not.Null, "TestArena_Flat needs a PlayerController");

        yield return new WaitForFixedUpdate();
        var startY = player.transform.position.y;

        Press(_keyboard.spaceKey);
        yield return new WaitForSeconds(0.15f);
        Release(_keyboard.spaceKey);
        yield return new WaitForSeconds(0.15f);

        Assert.That(player.transform.position.y, Is.GreaterThan(startY + 0.5f));
    }

    [UnityTest]
    public IEnumerator Main_scene_loads_without_errors()
    {
        LogAssert.NoUnexpectedReceived();   // any Debug.LogError fails the test
        yield return SceneManager.LoadSceneAsync("Main");
        yield return null;
        Assert.That(Object.FindAnyObjectByType<HudPresenter>(), Is.Not.Null);
    }
}
```

Tips:

- Build **small test scenes** (`TestArena_Flat`, `TestArena_Stairs`) and add them to the build profile's scene list, or load them with `EditorSceneManager.LoadSceneAsyncInPlayMode` in editor-only tests.
- `Time.timeScale = 5f` speeds up long waits, but changes physics stepping; prefer stepping logic directly.
- `LogAssert.Expect(LogType.Error, "...")` for errors you expect; unexpected errors fail tests by default.
- `[UnitySetUp]`/`[UnityTearDown]` are coroutine versions of setup/teardown. Destroy spawned objects in teardown, or tests leak into each other.
- Async tests: newer Test Framework versions accept `async Task` test methods (**unverified** for which UTF version; check before relying on it).

### Command line

Not run — check before use.
```powershell
& "C:\Program Files\Unity\Hub\Editor\6000.3.0f1\Editor\Unity.exe" `
  -batchmode -nographics -projectPath . `
  -runTests -testPlatform EditMode `
  -testResults "$PWD\TestResults\editmode.xml" -logFile "$PWD\TestResults\editmode.log"
# then -testPlatform PlayMode; don't pass -quit with -runTests (Unity exits on its own)
# exit code: 0 = pass, 2 = tests failed, other = run error (per Unity docs; recheck)
```

`-testFilter "CombatRulesTests"` and `-testCategory "Smoke"` narrow the run.

## Godot 4: GUT or gdUnit4

| | **GUT** (Godot Unit Test) | **gdUnit4** |
|---|---|---|
| Version for Godot 4 | GUT 9.x line (Godot 4.5 build listed on the Asset Library; exact newest **unverified**) | v6.x (v6.2.0 seen on the Asset Library, 2026-07-30); v6 needs Godot 4.5+ |
| Style | `extends GutTest`, `assert_eq(a, b)` | `extends GdUnitTestSuite`, `assert_that(a).is_equal(b)` |
| Input simulation | `InputSender` | `scene_runner` with `simulate_action_pressed`, `simulate_key_pressed`, mouse |
| Frames/time | `await wait_frames(n)`, `await wait_seconds(s)`, `simulate(node, times, delta)` | `await runner.simulate_frames(n)`, `runner.set_time_factor(x)` |
| Mocks | Doubles and stubs (`double()`, `stub()`), `watch_signals` | Mocks and spies (`mock()`, `spy()`), signal asserts |
| C# | GDScript only | gdUnit4Net with a VSTest adapter (run in `dotnet test`/Rider/VS) |
| Pick when | Simple GDScript project; many tutorials | You want a scene runner, fluent asserts, or C# |

### GUT example

Install from the Asset Library into `addons/gut/`, enable the plugin.

Not run — check before use.
```gdscript
# test/unit/test_inventory.gd
extends GutTest

var inv: Inventory

func before_each():
	inv = Inventory.new(20)  # 20 slots

func test_stack_caps_at_99():
	inv.add(&"potion", 150)
	assert_eq(inv.count(&"potion"), 150)
	assert_eq(inv.slots_used(), 2, "150 potions = one stack of 99 + one of 51")

func test_cannot_remove_more_than_owned():
	inv.add(&"gem", 3)
	assert_false(inv.remove(&"gem", 5))
	assert_eq(inv.count(&"gem"), 3)

func test_emits_changed_signal():
	watch_signals(inv)
	inv.add(&"gem", 1)
	assert_signal_emitted_with_parameters(inv, "changed", [&"gem", 1])
```

Not run — check before use.
```gdscript
# test/integration/test_player_jump.gd
extends GutTest

var _sender := InputSender.new(Input)
var player: CharacterBody2D

func before_each():
	var scene := load("res://test/scenes/arena_flat.tscn").instantiate()
	add_child_autofree(scene)
	player = scene.get_node("Player")
	await wait_physics_frames(2)   # land on the floor

func after_each():
	_sender.release_all()
	_sender.clear()

func test_jump_leaves_floor():
	var start_y := player.global_position.y
	_sender.action_down("jump").hold_for(0.15)
	await _sender.idle
	await wait_physics_frames(5)
	assert_lt(player.global_position.y, start_y - 20.0, "y goes down when moving up in 2D")
```

Headless run:

Not run — check before use.
```powershell
godot --headless --import                       # build the .godot import cache first (fresh clone/CI)
godot --headless -s addons/gut/gut_cmdln.gd `
  -gdir=res://test -ginclude_subdirs -gexit `
  -gjunit_xml_file=res://TestResults/gut.xml
```

### gdUnit4 example

Not run — check before use.
```gdscript
# test/player_jump_test.gd
extends GdUnitTestSuite

func test_jump_leaves_floor() -> void:
	var runner := scene_runner("res://test/scenes/arena_flat.tscn")
	var player: CharacterBody2D = runner.find_child("Player")
	await runner.simulate_frames(5)
	var start_y := player.global_position.y

	runner.simulate_action_pressed("jump")
	await runner.simulate_frames(10)
	runner.simulate_action_released("jump")

	assert_float(player.global_position.y).is_less(start_y - 20.0)

func test_damage_floor_is_one() -> void:
	assert_int(CombatRules.damage(10, 50)).is_equal(1)
	assert_int(CombatRules.damage(100, 30)).is_equal(70)

func test_seeded_map_is_stable() -> void:
	var gen := MapGenerator.new()
	gen.rng.seed = 42
	var map := gen.generate(Vector2i(32, 32))
	assert_str(map.hash_string()).is_equal("e3b0c442")   # snapshot of seed 42; update on purpose only
```

Headless run (gdUnit4 ships a command-line tool; script names changed across versions, **unverified** for v6):

Not run — check before use.
```bash
godot --headless --import
godot --headless -s -d res://addons/gdUnit4/bin/GdUnitCmdTool.gd -a res://test --ignoreHeadlessMode -c
# or the wrapper: ./addons/gdUnit4/runtest.sh -a res://test   (set GODOT_BIN first)
```

`--ignoreHeadlessMode` exists because gdUnit4 warns that input simulation and some UI tests behave differently without a display. Logic and most scene tests are fine headless.

### C# in Godot

For a C# Godot project, put rules in a plain `netX.0` class library referenced by the Godot project and test it with xUnit v3 like any .NET code ([[Unit Testing in .NET]]). Use gdUnit4Net only for tests that need nodes. Godot 4.5+ needs .NET 8+ ([[Godot 4 Crash Course]]).

## CI

### Unity with GameCI

GameCI's actions run Unity in Docker on Linux runners. You must add Unity licence secrets (`UNITY_LICENSE` contents of the `.ulf`, or `UNITY_EMAIL` + `UNITY_PASSWORD` for activation; the Personal licence activation steps have changed over time, **unverified** current flow; follow game.ci's "activation" page).

Not run — check before use.
```yaml
# .github/workflows/unity-tests.yml
name: unity-tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 60
    steps:
      - uses: actions/checkout@v7
        with: { lfs: true }
      - uses: actions/cache@v4
        with:
          path: Library
          key: Library-${{ hashFiles('Assets/**', 'Packages/**', 'ProjectSettings/**') }}
          restore-keys: Library-
      - uses: game-ci/unity-test-runner@v4
        id: tests
        env:
          UNITY_LICENSE: ${{ secrets.UNITY_LICENSE }}
          UNITY_EMAIL: ${{ secrets.UNITY_EMAIL }}
          UNITY_PASSWORD: ${{ secrets.UNITY_PASSWORD }}
        with:
          unityVersion: 6000.3.0f1        # or read from ProjectSettings/ProjectVersion.txt (auto)
          testMode: all                   # editmode | playmode | all
          artifactsPath: test-results
          githubToken: ${{ secrets.GITHUB_TOKEN }}
          checkName: Unity test results
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: unity-test-results
          path: ${{ steps.tests.outputs.artifactsPath }}
```

Cache `Library/`: a cold import of a mid-size project can take 10–20 minutes. Don't cache across Unity version changes.

### Godot headless

Not run — check before use.
```yaml
# .github/workflows/godot-tests.yml
name: godot-tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    container:
      image: barichello/godot-ci:4.7     # community image; pin the exact tag you use (unverified tag name)
    steps:
      - uses: actions/checkout@v7
      - name: Import project
        run: godot --headless --import
      - name: Run GUT
        run: |
          mkdir -p TestResults
          godot --headless -s addons/gut/gut_cmdln.gd -gdir=res://test -ginclude_subdirs -gexit \
            -gjunit_xml_file=res://TestResults/gut.xml
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: godot-test-results, path: TestResults/ }
```

gdUnit4 also publishes its own GitHub Action (`MikeSchulze/gdUnit4-action@v1`, inputs `godot-version` and `paths`; **unverified** current major). Alternatively install Godot with `chickensoft-games/setup-godot` (supports .NET builds).

Commit the `addons/gut` or `addons/gdUnit4` folder so CI doesn't download plugins at run time.

## Versions checked 2026-12-01

| Item | Version / fact | Source |
|---|---|---|
| Godot | 4.7.2-stable is the latest GitHub release | godotengine/godot releases |
| GUT | v9.6.1 latest release | bitwes/Gut releases |
| gdUnit4 | v6.2.3 latest release; the repository now lives under **godot-gdunit-labs/gdUnit4** (the old MikeSchulze/gdUnit4 API path answers with a 301 redirect) | GitHub API |
| gdUnit4 GitHub Action | `godot-gdunit-labs/gdUnit4-action` v1.4.3 | GitHub releases |
| setup-godot action | `chickensoft-games/setup-godot` v2.4.3 | GitHub releases |
| GameCI Unity test runner | `game-ci/unity-test-runner` v4.3.2 | GitHub releases |

Update any workflow that still references `MikeSchulze/gdUnit4-action`; GitHub redirects transferred repositories for now, but pin to the new owner so a future name reuse can't hijack the action.

## Making an AI agent prove a game change works

Games tempt agents into "I've implemented the feature" with nothing run. For engine work, ask for these artefacts:

| Claim | Evidence that counts |
|---|---|
| "Rules/economy/save change works" | Headless test run output (`godot --headless ... -gexit` or Unity `-runTests`) with exit code 0 and the JUnit/NUnit XML path |
| "Scene works" | A scene-runner or play-mode test that loads the scene and checks an outcome, plus a screenshot captured by the test (`get_viewport().get_texture().get_image().save_png(...)` in Godot, `ScreenCapture.CaptureScreenshot` in Unity) |
| "Feels better" | Not provable by an agent: hand it to a human playtest with a specific question |
| "No performance regression" | Frame-time or allocation numbers before and after from the same machine ([[Benchmarks and Performance Tests]]) |
| "Save compatibility kept" | An upgrade test loading a save file from the previous release |

Useful exit-code behaviour: GUT's `-gexit` makes Godot quit with a non-zero code when tests fail; Unity's `-runTests` returns 0 for pass and non-zero for failures or run errors (exact codes in the CLI section above, **unverified** per Unity version). An agent should check the exit code, not just scan the log.

### Godot: catch script errors that tests don't touch

A GDScript parse error in a script no test loads still passes the test run. Add a step that imports the project and fails on errors in the log:

Not run — check before use.
```bash
# CI step: fail if the import or a scene load prints SCRIPT ERROR / Parse Error
godot --headless --import 2>&1 | tee import.log
if grep -E "SCRIPT ERROR|Parse Error|Failed to load script" import.log; then
  echo "::error::Godot reported script errors during import"; exit 1
fi
```

Whether `--import` parses every script (rather than only resources that need importing) is **unverified**; a smoke test that loads each main scene with `load()` and `instantiate()` is the reliable fallback.

## Decision guide

| If… | Then… |
|---|---|
| Unity, logic bug class | Edit-mode `[Test]` on a `noEngineReferences` asmdef |
| Unity, controller feel or scene wiring | Play-mode `[UnityTest]` + `InputTestFixture`, 5–15 of them max |
| Unity, want tests without a licence in CI | Compile the rules into a `dotnet test` project; run Unity tests locally or nightly |
| Godot, GDScript, small project | GUT |
| Godot, needs scene runner, mouse/keys, or C# | gdUnit4 v6 (Godot 4.5+) |
| Godot C# rules | Plain class library + xUnit v3 |
| Procedural generation | Seeded snapshot tests: seed → hash, plus invariant checks (connected, in bounds) |
| Physics-based behaviour | Tolerance asserts; test outcomes ("reached the ledge") not exact positions |
| Multiplayer | Test the simulation and message handling as pure code; netcode notes in [[Multiplayer Netcode]] |

## Checklist

- [ ] Rules code has no engine references and has unit tests
- [ ] Every RNG in logic takes a seed; time comes in as `dt`
- [ ] Test scenes exist for controller tests and are tiny
- [ ] One play-mode/scene smoke test per level: loads without errors
- [ ] Save-format round trip and old-version load tests
- [ ] Tests run headless locally with one command
- [ ] CI runs tests and uploads XML results; Unity `Library/` cached
- [ ] Teardown destroys/frees every spawned node or GameObject

- [ ] CI actions pinned to current owners (gdUnit4 moved to godot-gdunit-labs)
- [ ] Rules assembly / scripts with no engine references, with seeded tests
- [ ] Import or scene-load smoke step fails on script errors

### What great looks like

- Rules, economy, saves and procedural generation are covered by engine-free tests that run in seconds.
- 1 smoke test per level and a handful of controller tests; none sleep on wall-clock time.
- Every save format version has a load test from a real file of that version.
- CI uploads JUnit/NUnit XML and fails on a non-zero exit code; playtests answer "is it fun".

## Quick reference

| Need | Unity | GUT | gdUnit4 |
|---|---|---|---|
| Basic assert | `Assert.That(x, Is.EqualTo(y))` | `assert_eq(x, y)` | `assert_that(x).is_equal(y)` |
| Float with tolerance | `Is.EqualTo(y).Within(0.01f)` | `assert_almost_eq(x, y, 0.01)` | `assert_float(x).is_equal_approx(y, 0.01)` |
| Wait a frame | `yield return null` | `await wait_frames(1)` | `await runner.simulate_frames(1)` |
| Wait physics step | `yield return new WaitForFixedUpdate()` | `await wait_physics_frames(1)` | `await runner.simulate_frames(1)` |
| Press input | `Press(keyboard.spaceKey)` | `InputSender.action_down("jump")` | `runner.simulate_action_pressed("jump")` |
| Expect an error log | `LogAssert.Expect(...)` | `assert_engine_error(...)` (GUT 9, **unverified**) | `assert_error(...)` |
| Auto-free node | Destroy in `[TearDown]` | `add_child_autofree(node)` | `auto_free(node)` |
| Signal emitted | Count via event handler | `watch_signals` + `assert_signal_emitted` | `assert_signal(obj).is_emitted("name")` |

## Worked example

**Target: the wave spawner and save system of a small Godot 4 survivors-style game** (GDScript, GUT). Players report two bugs: "wave 10 sometimes has no boss" and "my save from the demo lost my unlocks". Both are logic bugs hiding behind scenes, randomness and time — exactly what this note says to pull out.

**Step 1 — pull the rules out of the scene.** `WaveDirector` is a `RefCounted` script: given a wave number, a seeded `RandomNumberGenerator` and elapsed time, it returns spawn orders. The `Spawner` node only turns orders into enemy instances. `SaveCodec` converts a `Dictionary` to/from JSON with a `version` field.

Not run — check before use.
```gdscript
# scripts/core/wave_director.gd
class_name WaveDirector
extends RefCounted

const BOSS_EVERY := 10
var rng := RandomNumberGenerator.new()

func _init(seed_value: int) -> void:
	rng.seed = seed_value

## Returns an Array of { "kind": StringName, "at": float } for one wave.
func plan_wave(wave: int) -> Array:
	var orders: Array = []
	var count := 5 + wave * 2
	for i in count:
		var kind: StringName = &"bat" if rng.randf() < 0.6 else &"slime"
		orders.append({ "kind": kind, "at": i * maxf(0.2, 1.0 - wave * 0.03) })
	if wave % BOSS_EVERY == 0:
		orders.append({ "kind": &"boss", "at": orders.back()["at"] + 2.0 })
	return orders
```

Not run — check before use.
```gdscript
# scripts/core/save_codec.gd
class_name SaveCodec
extends RefCounted

const CURRENT := 3

static func load_json(text: String) -> Dictionary:
	var data = JSON.parse_string(text)
	if typeof(data) != TYPE_DICTIONARY:
		return { "version": CURRENT, "unlocks": [], "best_wave": 0, "corrupt": true }
	var v: int = int(data.get("version", 1))
	if v < 2:                                       # demo saves stored unlocks as a comma string
		data["unlocks"] = String(data.get("unlocks", "")).split(",", false)
	if v < 3:
		data["best_wave"] = int(data.get("best", 0)) # renamed in v3
		data.erase("best")
	data["version"] = CURRENT
	return data
```

**Step 2 — GUT tests: determinism, the boss rule, and every shipped save version.**

Not run — check before use.
```gdscript
# test/unit/test_wave_director.gd
extends GutTest

func test_same_seed_same_wave():
	var a := WaveDirector.new(42).plan_wave(7)
	var b := WaveDirector.new(42).plan_wave(7)
	assert_eq(a, b, "plans must be deterministic for a seed")

func test_every_tenth_wave_has_exactly_one_boss_for_many_seeds():
	for s in 200:
		var d := WaveDirector.new(s)
		for wave in [10, 20, 30]:
			var bosses := d.plan_wave(wave).filter(func(o): return o["kind"] == &"boss")
			assert_eq(bosses.size(), 1, "seed %d wave %d" % [s, wave])

func test_spawn_times_never_go_backwards():
	var plan := WaveDirector.new(7).plan_wave(40)
	for i in range(1, plan.size()):
		assert_true(plan[i]["at"] >= plan[i - 1]["at"])
```

Not run — check before use.
```gdscript
# test/unit/test_save_codec.gd
extends GutTest

const FIXTURES := {
	"demo_v1": '{"version":1,"unlocks":"dash,magnet","best":12}',
	"v2": '{"version":2,"unlocks":["dash"],"best":7}',
	"v3": '{"version":3,"unlocks":["dash","magnet","boss_skin"],"best_wave":31}',
}

func test_every_shipped_version_loads_to_current():
	for name in FIXTURES:
		var data := SaveCodec.load_json(FIXTURES[name])
		assert_eq(data["version"], SaveCodec.CURRENT, name)
		assert_true(data.has("best_wave"), name)
		assert_false(data.has("best"), name)

func test_demo_unlocks_survive():
	var data := SaveCodec.load_json(FIXTURES["demo_v1"])
	assert_eq(Array(data["unlocks"]), ["dash", "magnet"])
	assert_eq(data["best_wave"], 12)

func test_corrupt_file_does_not_crash_and_is_flagged():
	var data := SaveCodec.load_json("{not json")
	assert_true(data.get("corrupt", false))
```

**Step 3 — what the tests would have caught.** The "no boss" report reproduces only if the boss check depends on the RNG or on float time (for example `if elapsed > 300.0` instead of `wave % BOSS_EVERY == 0`); the 200-seed loop finds that in milliseconds. The "lost unlocks" report is the demo's comma-string format: without the `demo_v1` fixture, nobody remembered it existed. Keep a real (synthetic) save from every shipped build in `test/fixtures/saves/`.

**Step 4 — one scene smoke test**, not twenty: load `arena.tscn` headless, simulate 600 physics frames with a fixed seed, assert no errors were logged and at least one enemy spawned. Anything about *feel* (dash distance, knockback) stays in playtests ([[Beta Testing and Manual QA]]).

**Step 5 — CI:** the Godot headless workflow above runs GUT on every push; the save fixtures folder is part of the repo. For a Unity version of the same game, the same split applies: `WaveDirector` and `SaveCodec` in a `noEngineReferences` asmdef with edit-mode tests.

### Second worked example: a Unity deck-builder's rules without the engine

**Target:** a Unity 6 card game. The risky code is rules: shuffle determinism for replays, damage with block and vulnerable, and draw-pile reshuffle when empty. None of it needs `MonoBehaviour`.

**Layout:**

Not run — check before use.
```text
Assets/
  Scripts/Rules/          Game.Rules.asmdef   (noEngineReferences: true, autoReferenced: true)
    Deck.cs  Combat.cs  Rng.cs
  Scripts/Unity/          Game.Unity.asmdef   (references Game.Rules)  ← MonoBehaviours only
  Tests/EditMode/         Game.Rules.Tests.asmdef (references Game.Rules, nunit, Editor platform only)
```

Not run — check before use.
```csharp
// Assets/Scripts/Rules/Rng.cs — our own small PRNG so results match on every platform and Unity version
namespace Game.Rules
{
    public sealed class Rng
    {
        private ulong _s;
        public Rng(ulong seed) => _s = seed == 0 ? 0x9E3779B97F4A7C15UL : seed;
        public int Next(int maxExclusive)                       // xorshift64*
        {
            _s ^= _s >> 12; _s ^= _s << 25; _s ^= _s >> 27;
            return (int)((_s * 0x2545F4914F6CDD1DUL >> 33) % (ulong)maxExclusive);
        }
    }
}
```

Not run — check before use.
```csharp
// Assets/Scripts/Rules/Deck.cs
#nullable enable
using System.Collections.Generic;

namespace Game.Rules
{
    public sealed class Deck
    {
        private readonly List<string> _draw = new();
        private readonly List<string> _discard = new();
        private readonly Rng _rng;

        public Deck(IEnumerable<string> cards, Rng rng) { _draw.AddRange(cards); _rng = rng; Shuffle(_draw); }

        public IReadOnlyList<string> DrawPile => _draw;
        public int DiscardCount => _discard.Count;

        public string? Draw()
        {
            if (_draw.Count == 0)
            {
                if (_discard.Count == 0) return null;
                _draw.AddRange(_discard); _discard.Clear(); Shuffle(_draw);
            }
            var top = _draw[^1]; _draw.RemoveAt(_draw.Count - 1); return top;
        }

        public void Discard(string card) => _discard.Add(card);

        private void Shuffle(List<string> list)                 // Fisher–Yates
        {
            for (int i = list.Count - 1; i > 0; i--)
            {
                int j = _rng.Next(i + 1);
                (list[i], list[j]) = (list[j], list[i]);
            }
        }
    }
}
```

Not run — check before use.
```csharp
// Assets/Tests/EditMode/DeckTests.cs
using System.Linq;
using Game.Rules;
using NUnit.Framework;

public class DeckTests
{
    static readonly string[] Starter = { "Strike", "Strike", "Strike", "Defend", "Defend", "Bash" };

    [Test]
    public void Same_seed_gives_same_order()
    {
        var a = new Deck(Starter, new Rng(42)).DrawPile.ToArray();
        var b = new Deck(Starter, new Rng(42)).DrawPile.ToArray();
        Assert.That(a, Is.EqualTo(b));
    }

    [Test]
    public void Shuffle_keeps_every_card()
    {
        for (ulong seed = 1; seed <= 200; seed++)
        {
            var pile = new Deck(Starter, new Rng(seed)).DrawPile;
            Assert.That(pile.OrderBy(x => x), Is.EqualTo(Starter.OrderBy(x => x)), $"seed {seed}");
        }
    }

    [Test]
    public void Empty_draw_pile_reshuffles_the_discard()
    {
        var deck = new Deck(new[] { "A", "B" }, new Rng(7));
        var first = deck.Draw(); var second = deck.Draw();
        deck.Discard(first!); deck.Discard(second!);
        Assert.That(deck.Draw(), Is.Not.Null);
        Assert.That(deck.DiscardCount, Is.EqualTo(0));
    }

    [Test]
    public void Drawing_from_an_empty_deck_returns_null()
    {
        var deck = new Deck(new string[0], new Rng(1));
        Assert.That(deck.Draw(), Is.Null);
    }
}
```

**Why our own PRNG:** `UnityEngine.Random` needs the engine, and `System.Random`'s sequence for a given seed isn't documented as stable across .NET implementations. Replays and "daily seed" modes need the same sequence forever, so own the algorithm and pin it with a test that records the first ten values of seed 42.

**Bonus:** because `Game.Rules` has no engine references, the same `.cs` files can be linked into a plain `net10.0` xUnit project and run with `dotnet test` on any CI runner, no Unity licence needed (as the FAQ above notes). Edit-mode tests in the Editor and the plain .NET run should agree; if they don't, a Unity-specific compile difference exists and is worth knowing about.

**Evidence for "done":** the Test Runner window or batchmode XML showing 4 passed, plus a recorded replay (seed 42) that plays the same first three turns before and after the change.

## Pitfalls

| Mistake | Fix |
|---|---|
| Testing everything in play mode | Move rules out; edit-mode tests run 100x faster |
| `Time.deltaTime` / `randi()` inside rules | Inject `dt` and an RNG |
| Exact float equality on positions | Tolerances; assert outcomes |
| Tests depend on the order they run | Fresh scene/objects per test; reset singletons/autoloads in setup |
| Forgetting `godot --headless --import` in CI | Run it before tests on a fresh checkout or scripts fail to load resources |
| Passing `-quit` with Unity `-runTests` | Remove it; it can exit before tests finish |
| Unity licence secrets exposed in logs or forks | Use repository/environment secrets; don't run secret-using jobs on forked PRs |
| Snapshot hash updated whenever it fails | Only update when you changed generation on purpose; note it in the commit |
| Input tests flaky headless | Run them with a display (xvfb on Linux) or locally; keep logic tests headless |
| No fixture for old save formats (demo, early access) | Keep a synthetic save from every shipped build and test each loads |

- **CI pointing at the old gdUnit4 repository.** It redirects today; pin `godot-gdunit-labs/gdUnit4-action`.
- **Using the engine's RNG in rules that must replay.** Fix: own a small PRNG in the rules assembly and pin its first values in a test.
- **Trusting a green test run while unrelated scripts don't parse.** Fix: an import/scene-load smoke step that fails on script errors.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Putting rules inside `MonoBehaviour.Update` or a Godot `_process` and then "testing" with play mode | Extract plain classes; call `Tick(delta)` directly |
| `yield return new WaitForSeconds(2)` / `await get_tree().create_timer(2).timeout` in tests | Step frames explicitly or call the tick function with a fixed delta |
| Asserting exact float positions after physics | Tolerances and outcome checks |
| Claiming a gameplay change "works" without running the headless suite | Exit code + XML path in the report |
| Generating tests for GUT syntax in a gdUnit4 project (or the reverse) | Check which addon folder exists before writing tests |

## FAQ

**Is it worth writing tests for a game jam game?** Usually not. Start once the game will be updated after release: saves, progression and economy first.

**GUT or gdUnit4?** GUT for simple GDScript projects; gdUnit4 v6 (Godot 4.5+) if you want a scene runner, fluent asserts or C# support.

**How do I test randomness?** Seed the RNG, assert determinism for a seed, and loop over many seeds to check invariants ("every tenth wave has one boss").

**Can I test Unity code without a Unity licence in CI?** Yes, for rules in a `noEngineReferences` asmdef: compile those files into a normal `dotnet test` project. Engine tests still need Unity (GameCI with licence secrets).

**How do I test player movement?** A few play-mode / scene-runner tests with tolerance asserts on outcomes ("left the ground", "reached the ledge"), not exact positions.

**Do physics tests give the same results on every machine?** Not bit-for-bit. Use tolerances and test outcomes; keep gameplay rules out of physics where you can.

**What about multiplayer?** Test the simulation and message handling as pure code; see [[Multiplayer Netcode]].

**How many scene tests should a small game have?** One smoke per level plus 5–15 controller tests; the rest should be unit tests.

**Where did gdUnit4 go?** The repository moved to `godot-gdunit-labs/gdUnit4` (v6.2.3 latest on 2026-12-01); its action is `godot-gdunit-labs/gdUnit4-action` (v1.4.3).

**Can an AI agent verify a game change on its own?** For rules, saves and scene smoke tests, yes: headless run, exit code, XML. For feel, balance and fun, no: those need a human playtest with a specific question.

**Should game rules use `System.Random` or the engine RNG?** For anything that must replay identically (daily seeds, replays, lockstep), use your own small PRNG and pin its output in a test.

## Unverified / changes fast

- Unity Test Framework version numbering in Unity 6 (core package tied to Editor) and `async Task` test support.
- Unity CLI exit codes for test failures; current GameCI Personal licence activation flow; `game-ci/unity-test-runner` newest (v4.1.0 was the newest seen release notes, from 2023).
- GUT newest version for Godot 4.5–4.7 and its CLI flag names; `assert_engine_error` availability.
- gdUnit4 v6 command-line tool path and flags; `gdUnit4-action` major; scene runner method names in v6.
- `barichello/godot-ci` image tags for 4.7; `chickensoft-games/setup-godot` current major.
- Godot current lines 4.7.x / 4.6.x (from [[Godot 4 Crash Course]], 2026-11).
- The worked example's GDScript and GUT tests were not run on 2026-11-28.

- Godot 4.7.2-stable, GUT v9.6.1, gdUnit4 v6.2.3, gdUnit4-action v1.4.3, setup-godot v2.4.3 and unity-test-runner v4.3.2 were the latest GitHub releases on 2026-12-01; the `barichello/godot-ci` image tag for 4.7.x was not checked.
- Whether `godot --headless --import` reports parse errors for every script.

## Real-world references

- [[Template - Godot 4 Project]] and [[Template - Unity 6 Project]] — project layouts with test folders and CI.
- [[Reference Repos - Godot, Unity and Indie Games]] — open-source games with GUT, gdUnit4 or Unity Test Framework suites.
- [[Architecture Case Studies - Games and Roblox]] — how shipped games separate rules from engine code.
- [[Algorithms for Games - Movement, Space and AI]] — algorithms worth property-style tests.
- GUT docs — https://gut.readthedocs.io/
- gdUnit4 docs — https://mikeschulze.github.io/gdUnit4/
- GameCI — https://game.ci/docs/

## Sources

- https://docs.unity3d.com/Manual/com.unity.test-framework.html — Test Framework docs for Unity 6.6 (via search, 2026-11)
- https://docs.unity3d.com/Manual/test-framework/run-tests-from-command-line.html — `-runTests`, `-testPlatform`, `-testResults` (via search, 2026-11)
- https://www.github.com/game-ci/unity-test-runner — action inputs `testMode`, `unityVersion`, `artifactsPath` (via search, 2026-11)
- https://mikeschulze.github.io/gdUnit4/latest — gdUnit4 v6 docs, Godot 4.5 minimum (via search, 2026-11)
- https://godotengine.org/asset-library/asset/4390 — gdUnit4 v6.2.0 listing, 2026-07-30 (via search, 2026-11)
- https://godotengine.org/asset-library/asset/edit/7365 — GUT for Godot 4.5 listing (via search, 2026-11)
- https://gut.readthedocs.io/ — GUT asserts, InputSender, command line (from knowledge)
- https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/Testing.html — `InputTestFixture` (from knowledge, **unverified** version path)

- https://api.github.com/repos/godotengine/godot/releases/latest — 4.7.2-stable (checked 2026-12-01)
- https://api.github.com/repos/bitwes/Gut/releases/latest — v9.6.1 (checked 2026-12-01)
- https://api.github.com/repos/godot-gdunit-labs/gdUnit4/releases/latest — v6.2.3; old MikeSchulze path returns 301 (checked 2026-12-01)
- https://api.github.com/repos/godot-gdunit-labs/gdUnit4-action/releases/latest — v1.4.3 (checked 2026-12-01)
- https://api.github.com/repos/game-ci/unity-test-runner/releases/latest — v4.3.2 (checked 2026-12-01)

## Related

- Added 2026-12-01: [[Unreal Engine Automation Testing]] (Unreal) · [[Visual Regression Testing Across Web, Desktop and Games]] (menus and HUD captures) · [[Testing Realtime, WebSockets and Multiplayer Code]]
- [[Testing & Quality MOC]] · [[Testing Roblox Games]] · [[Solo Developer Testing Strategy]] · [[Property-Based Testing and Fuzzing]]
- [[Unity 6 Crash Course]] · [[Godot 4 Crash Course]] · [[Build a Small Game Start to Finish in Godot]] · [[Game Engine Picker]]
- [[Game Architecture - Loop, Systems and ECS]] · [[State Machines for Apps and Games]] · [[Procedural Generation Recipes]] · [[Save Systems and Settings Menus]]
- [[Performance and Profiling in Engines]] · [[Beta Testing and Manual QA]]

- [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]] · [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Game Testing and QA]]
