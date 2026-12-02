---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, unreal, ue5, automation, cqtest, gauntlet, functional-tests, ci, gamedev]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How to test an Unreal Engine 5.x game: which framework to use (Automation Test Framework, Automation Spec, CQTest, Functional Tests, Gauntlet, Low-Level Tests), C++ examples for pure logic, actors in a test world, latent steps and replication, Blueprint-friendly functional tests, headless command lines, CI on self-hosted runners with JUnit-style reports, and evidence an AI agent must show."
use-when: ["adding automated tests to an Unreal Engine 5 C++ or Blueprint project", "choosing between Automation Spec, CQTest and Functional Tests", "running Unreal tests headless in CI", "smoke-testing a packaged Unreal build with Gauntlet", "testing replication or gameplay abilities in Unreal"]
stack: [unreal, ue5, cpp, blueprints, gauntlet, ci]
level: advanced
verified: 2026-12-01
---

# Unreal Engine Automation Testing

Unreal Engine ships several test systems that overlap and are documented unevenly. This note picks a default for each kind of test, shows working shapes in C++ (and what designers can do in Blueprints), and covers the command lines and CI setup that make tests run without a human clicking Session Frontend. Versions: **UE 5.8** was released in June 2026 (Epic's announcement dated 2026-06-23; Epic calls it the last planned major UE5 release, with 5.9 possible), and Epic's CQTest page was served as "Unreal Engine 5.9 Documentation" on 2026-12-01.

> [!summary] TL;DR
> - **Default stack:** pure C++ logic in plain classes + **CQTest** (`TEST_CLASS`, `TEST_METHOD`, `ASSERT_THAT(AreEqual(...))`, `ActorTestSpawner`, `TestCommandBuilder`) for unit and small world tests; **Functional Tests** (`AFunctionalTest` actors in test maps) for designer-built and Blueprint scenarios; **Gauntlet** for booting packaged builds (client + server) in CI.
> - **Automation Spec** (`BEGIN_DEFINE_SPEC` / `Describe` / `It` / `LatentIt`) is a fine alternative if the team likes BDD style; the old `IMPLEMENT_SIMPLE_AUTOMATION_TEST` is still everywhere in examples and fine for one-off checks.
> - **Headless run:** `UnrealEditor-Cmd.exe <Project>.uproject -ExecCmds="Automation RunTests <Filter>; Quit" -unattended -nopause -nullrhi -nosplash -log -ReportExportPath=<dir> -TestExit="Automation Test Queue Empty"`. Check `Automation List` output first: "No automation tests matched" usually means a wrong filter or the test module is not loaded.
> - **Keep logic out of actors.** Damage formulas, inventory rules, loot tables, save migrations live in plain C++ (or `UObject`s without world dependencies) so they test in milliseconds without spawning anything.
> - **CI needs a self-hosted runner** (an engine install is tens of GB) or Epic's container images (`ghcr.io/epicgames/unreal-engine`, requires linking your GitHub account to Epic). Convert the JSON report to JUnit for your CI's test tab.
> - **Known 5.7.x issues** reported on Epic's forums: Gauntlet "Initialization Failure" in 5.7.3 and crashing engine shader-preprocessor tests when running the *full* engine suite. Filter to your own test groups.

## Use this note when

- You are adding automated tests to a UE5 project (C++ or Blueprint-only).
- You need to run those tests headless on a build machine and get a pass/fail plus a report.
- You want to smoke-test packaged builds (does the game boot, load the main map, reach the menu, connect client to server).
- **Read instead:** general game testing strategy, playtesting and determinism in [[Game Testing and QA]] and [[Testing in Game Engines]] (Godot and Unity); networked gameplay design in [[Multiplayer Netcode]]; engine choice and overview in [[Unreal Engine 5 Overview]]; screenshot comparisons in [[Visual Regression Testing Across Web, Desktop and Games]].

## 1. The frameworks and when to use each

| Framework | What it is | Use for | Not for |
|---|---|---|---|
| **Plain C++ + CQTest** | Fixture-style tests on top of `FAutomationTestBase`: `TEST`, `TEST_CLASS`, `BEFORE_EACH`, `ASSERT_THAT`, latent commands, components (actor spawner, map spawner, PIE network, input) | Unit tests, actor/component tests in a minimal world, replication tests (editor) | Packaged-build tests |
| **Automation Spec** | BDD-style C++ (`Describe`, `It`, `BeforeEach`, `LatentIt`) | Teams that prefer BDD; async flows with latent `It` | — |
| **Simple/Complex automation tests** | `IMPLEMENT_SIMPLE_AUTOMATION_TEST(...)` + `RunTest` | Quick checks, legacy code | Large suites (no fixtures) |
| **Functional Tests** | `AFunctionalTest` actors placed in a map (C++ or Blueprint subclasses), run as automation tests per map | Gameplay scenarios built by designers, Blueprint-only projects, "AI reaches the door within 10 s" | Fast unit tests |
| **Gauntlet** | Automation framework (C# in UAT) that launches and orchestrates packaged builds (client/server/editor) on devices | Boot tests, soak tests, multi-process client-server tests, performance captures on target hardware | Unit tests |
| **Low-Level Tests (LLT)** | Catch2-based tests for modules/programs, compiled as separate executables | Engine-independent libraries, plugins' core code, fast CI | Anything needing a `UWorld` |
| **Screenshot comparison** (Automation Screenshot / functional test screenshots) | Captures and compares rendered frames | Rendering regressions | Running with `-nullrhi` (no rendering) |

Decision guide:

| If you need to test | Use |
|---|---|
| A damage formula, inventory stack rules, save-version migration | Plain C++ class + CQTest `TEST_CLASS` (no world) |
| A component's behaviour on an actor (health component, cooldowns) | CQTest + `ActorTestSpawner` |
| Something over several ticks (projectile hits within 2 s) | CQTest latent commands / `TestCommandBuilder`, or Automation Spec `LatentIt` |
| Replication of a property or RPC | CQTest `PIENetworkComponent` (editor context) |
| A level-design scenario a designer can maintain | Functional Test actor in a test map |
| "Does the shipping build boot and reach the menu" | Gauntlet |
| A pure library shared with a server/tool | Low-Level Tests or a normal C++ test framework outside Unreal |

## 2. Project layout

Keep tests out of shipping code:

```
Source/
  MyGame/                 # runtime module (Type: Runtime)
    Public/Inventory/InventoryRules.h
    Private/Inventory/InventoryRules.cpp
  MyGameTests/            # test module, editor/dev only
    MyGameTests.Build.cs
    Private/
      InventoryRulesTests.cpp
      HealthComponentTests.cpp
      ReplicationTests.cpp
Content/
  Tests/
    Maps/FT_Doors.umap    # functional test maps
```

`.uproject` module entry (shape; module "Type" choice **unverified** for your setup — `UncookedOnly` or `Editor` keep it out of cooked builds):

```json
{
  "Name": "MyGameTests",
  "Type": "UncookedOnly",
  "LoadingPhase": "Default"
}
```

`MyGameTests.Build.cs` (not run — check before use):

```csharp
using UnrealBuildTool;

public class MyGameTests : ModuleRules
{
    public MyGameTests(ReadOnlyTargetRules Target) : base(Target)
    {
        PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;
        PrivateDependencyModuleNames.AddRange(new[]
        {
            "Core", "CoreUObject", "Engine",
            "CQTest",            // fixtures, asserts, spawners
            "MyGame",            // code under test
        });
        if (Target.bBuildEditor)
        {
            PrivateDependencyModuleNames.Add("UnrealEd");   // only if tests need editor APIs
        }
    }
}
```

Wrap test code in `#if WITH_DEV_AUTOMATION_TESTS` (or `WITH_AUTOMATION_TESTS`) when tests live inside a runtime module, so they compile out of shipping builds.

## 3. Pure logic with CQTest

Put rules in plain C++ so tests need no world.

```cpp
// Source/MyGame/Public/Inventory/InventoryRules.h
#pragma once
#include "CoreMinimal.h"

struct FItemStack
{
    FName ItemId;
    int32 Count = 0;
    bool operator==(const FItemStack& O) const { return ItemId == O.ItemId && Count == O.Count; }
    bool operator!=(const FItemStack& O) const { return !(*this == O); }
};

/** Pure inventory rules: no UObjects, no world. */
class MYGAME_API FInventoryRules
{
public:
    /** Adds Count of ItemId into Slots, respecting MaxStack. Returns the amount that did not fit. */
    static int32 Add(TArray<FItemStack>& Slots, int32 MaxSlots, FName ItemId, int32 Count, int32 MaxStack);
};
```

```cpp
// Source/MyGame/Private/Inventory/InventoryRules.cpp
#include "Inventory/InventoryRules.h"

int32 FInventoryRules::Add(TArray<FItemStack>& Slots, int32 MaxSlots, FName ItemId, int32 Count, int32 MaxStack)
{
    check(MaxStack > 0);
    int32 Left = FMath::Max(0, Count);
    for (FItemStack& S : Slots)                       // fill existing stacks first
    {
        if (Left == 0) break;
        if (S.ItemId != ItemId || S.Count >= MaxStack) continue;
        const int32 Move = FMath::Min(Left, MaxStack - S.Count);
        S.Count += Move;
        Left -= Move;
    }
    while (Left > 0 && Slots.Num() < MaxSlots)        // then open new slots
    {
        const int32 Move = FMath::Min(Left, MaxStack);
        Slots.Add({ ItemId, Move });
        Left -= Move;
    }
    return Left;
}
```

Not run — check before use. CQTest syntax as shown on Epic's CQTest page (served as UE 5.9 docs, 2026-12-01).

```cpp
// Source/MyGameTests/Private/InventoryRulesTests.cpp
#include "CQTest.h"
#include "Inventory/InventoryRules.h"

TEST_CLASS(InventoryRulesTests, "MyGame.Inventory.Rules")
{
    TArray<FItemStack> Slots;
    const FName Potion = TEXT("Potion");
    const FName Arrow = TEXT("Arrow");

    BEFORE_EACH()
    {
        Slots.Reset();
    }

    TEST_METHOD(Adds_into_empty_inventory)
    {
        const int32 Left = FInventoryRules::Add(Slots, 4, Potion, 5, 10);
        ASSERT_THAT(AreEqual(0, Left));
        ASSERT_THAT(AreEqual(1, Slots.Num()));
        ASSERT_THAT(AreEqual(FItemStack{ Potion, 5 }, Slots[0]));
    }

    TEST_METHOD(Tops_up_existing_stack_before_opening_new_slot)
    {
        Slots.Add({ Potion, 8 });
        FInventoryRules::Add(Slots, 4, Potion, 5, 10);
        ASSERT_THAT(AreEqual(2, Slots.Num()));
        ASSERT_THAT(AreEqual(10, Slots[0].Count));
        ASSERT_THAT(AreEqual(3, Slots[1].Count));
    }

    TEST_METHOD(Returns_overflow_when_full)
    {
        Slots.Add({ Arrow, 99 });
        const int32 Left = FInventoryRules::Add(Slots, 1, Potion, 3, 10);
        ASSERT_THAT(AreEqual(3, Left));
        ASSERT_THAT(AreEqual(1, Slots.Num()));
    }

    TEST_METHOD(Negative_counts_add_nothing)
    {
        const int32 Left = FInventoryRules::Add(Slots, 4, Potion, -7, 10);
        ASSERT_THAT(AreEqual(0, Left));
        ASSERT_THAT(AreEqual(0, Slots.Num()));
    }
};
```

For printable failure messages with custom types, CQTest uses `ToString()` on the type or a `CQTestConvert::ToString` specialisation; add one for `FItemStack` (`FString::Printf(TEXT("%s x%d"), *ItemId.ToString(), Count)`).

## 4. Actors and components in a test world

`ActorTestSpawner` creates a minimal `UWorld` and despawns actors after the test. Not run — check before use (component and method names from Epic's CQTest page; exact signatures **unverified**).

```cpp
// Source/MyGameTests/Private/HealthComponentTests.cpp
#include "CQTest.h"
#include "Components/ActorTestSpawner.h"
#include "GameFramework/Actor.h"
#include "Combat/HealthComponent.h"

TEST_CLASS(HealthComponentTests, "MyGame.Combat.Health")
{
    FActorTestSpawner Spawner;      // Epic's page names it ActorTestSpawner; header/type spelling unverified
    UHealthComponent* Health = nullptr;

    BEFORE_EACH()
    {
        Spawner.InitializeGameSubsystems();
        AActor& Owner = Spawner.SpawnActor<AActor>();
        Health = NewObject<UHealthComponent>(&Owner);
        Health->RegisterComponent();
        Health->SetMaxHealth(100.f);
    }

    TEST_METHOD(Damage_reduces_health_and_clamps_at_zero)
    {
        Health->ApplyDamage(30.f);
        ASSERT_THAT(AreEqual(70.f, Health->GetHealth()));
        Health->ApplyDamage(500.f);
        ASSERT_THAT(AreEqual(0.f, Health->GetHealth()));
        ASSERT_THAT(IsTrue(Health->IsDead()));
    }

    TEST_METHOD(Death_event_fires_once)
    {
        int32 DeathCount = 0;
        Health->OnDeath.AddLambda([&DeathCount](UHealthComponent*) { ++DeathCount; });
        Health->ApplyDamage(100.f);
        Health->ApplyDamage(10.f);
        ASSERT_THAT(AreEqual(1, DeathCount));
    }
};
```

Keep `UHealthComponent` free of hard references to the player controller, HUD or game mode; inject what it needs (a damage-modifier interface) so the test world can stay minimal.

## 5. Things that take time: latent steps

When behaviour spans ticks (timers, projectiles, AI moves), use latent commands rather than sleeping. CQTest's `TestCommandBuilder` chains `Do`, `StartWhen`/`Until` (wait for a condition with a timeout) and cleanup; Epic warns that fixed `WaitDelay` is unreliable.

Not run — check before use. Fluent API names from Epic's page; parameter shapes **unverified**.

```cpp
TEST_CLASS(CooldownTests, "MyGame.Abilities.Cooldown")
{
    FActorTestSpawner Spawner;
    UCooldownComponent* Cooldown = nullptr;

    BEFORE_EACH()
    {
        Spawner.InitializeGameSubsystems();
        AActor& Owner = Spawner.SpawnActor<AActor>();
        Cooldown = NewObject<UCooldownComponent>(&Owner);
        Cooldown->RegisterComponent();
    }

    TEST_METHOD(Ability_ready_again_after_cooldown)
    {
        TestCommandBuilder
            .Do([this]() { ASSERT_THAT(IsTrue(Cooldown->TryActivate(TEXT("Dash"), /*Seconds*/ 0.5f))); })
            .Then([this]() { ASSERT_THAT(IsFalse(Cooldown->TryActivate(TEXT("Dash"), 0.5f))); })
            .Until([this]() { return Cooldown->IsReady(TEXT("Dash")); })     // fails on timeout
            .Then([this]() { ASSERT_THAT(IsTrue(Cooldown->TryActivate(TEXT("Dash"), 0.5f))); });
    }
};
```

Better still, make time injectable: a component that reads time from an `ITimeSource` can be stepped synchronously in a plain test, with one latent test kept as an integration check.

## 6. Replication tests

CQTest's `PIENetworkComponent` creates a server and clients inside the editor (PIE) so a test can change state on the server and wait for it on clients. It requires the `EditorContext` flag (so it runs only in editor sessions, not in packaged builds). Expect these tests to be slower (seconds each) and more fragile; keep a handful for critical replicated state (health, ammo, match phase, inventory) and test the rules themselves in plain C++.

Shape (pseudo-code; component API names **unverified**):

```cpp
// TEST_CLASS_WITH_FLAGS(ReplicationTests, "MyGame.Net.Replication", EAutomationTestFlags::EditorContext | ...)
// {
//     FPIENetworkComponent<FMyNetState> Network{ ... };      // server + 1 client
//     BEFORE_EACH() { Network.WithClients(1).Start(); }
//     TEST_METHOD(Health_replicates_to_owner)
//     {
//         Network
//           .ThenServer([](FMyNetState& S) { S.Pawn->Health->ApplyDamage(25.f); })
//           .UntilClients([](FMyNetState& C) { return C.Pawn && C.Pawn->Health->GetHealth() == 75.f; });
//     }
// };
```

Check the engine source (`Plugins/Developer/CQTest` or `Engine/Source/Developer/CQTest` depending on version) for the exact templates before writing these; Epic's sample tests in the engine are the best reference.

## 7. Automation Spec (BDD style)

Not run — check before use.

```cpp
#include "Misc/AutomationTest.h"
#include "Loot/LootTable.h"

BEGIN_DEFINE_SPEC(FLootTableSpec, "MyGame.Loot.Table",
    EAutomationTestFlags::ProductFilter | EAutomationTestFlags_ApplicationContextMask)
    FLootTable Table;
END_DEFINE_SPEC(FLootTableSpec)

void FLootTableSpec::Define()
{
    BeforeEach([this]()
    {
        Table = FLootTable({ { TEXT("Common"), 70 }, { TEXT("Rare"), 25 }, { TEXT("Epic"), 5 } });
    });

    Describe("Roll", [this]()
    {
        It("is deterministic for a seed", [this]()
        {
            FRandomStream A(42), B(42);
            for (int32 i = 0; i < 100; ++i)
            {
                TestEqual(TEXT("same seed, same result"), Table.Roll(A), Table.Roll(B));
            }
        });

        It("matches displayed odds within tolerance over 100k rolls", [this]()
        {
            FRandomStream S(7);
            TMap<FName, int32> Counts;
            constexpr int32 N = 100000;
            for (int32 i = 0; i < N; ++i) { Counts.FindOrAdd(Table.Roll(S))++; }
            TestTrue(TEXT("Epic ~5%"), FMath::Abs(Counts[TEXT("Epic")] / double(N) - 0.05) < 0.005);
        });
    });
}
```

The `EAutomationTestFlags` spelling changed during UE5 (the application-context mask moved to a separate constant in later versions); copy the flag line from a test that compiles in *your* engine version (**unverified** across 5.5-5.9). Odds tests matter if you sell randomised items; see [[Dark Patterns and Ethical Monetization]].

## 8. Functional Tests (designer-friendly)

A Functional Test is an actor (`AFunctionalTest`) placed in a map. When the automation system runs the map, each test actor runs: it prepares, starts, and must call `FinishTest(Result, Message)` before its time limit. Designers can subclass it in Blueprints, so Blueprint-only projects can still have automated gameplay tests.

Typical Blueprint functional test "door opens when player has key":

1. Create map `/Game/Tests/Maps/FT_Doors` with a door, a key pickup and a test pawn start.
2. Add a Blueprint subclass `BP_FT_DoorOpensWithKey` of Functional Test; set **Time Limit** 10 s and a failure message.
3. In **Event Prepare Test**: spawn the test pawn at the start, give it the key item.
4. In **Event Start Test**: move the pawn to the door with a simple "move to" (or teleport + interact), then bind to the door's `OnOpened` event.
5. On `OnOpened`: **Finish Test** with *Succeeded*. On timeout the framework marks it failed.
6. The test appears in Session Frontend under `Project.Functional Tests.Tests.Maps.FT_Doors...` (exact path depends on settings) and runs headless with the same `Automation RunTests` command.

Keep functional test maps tiny (one mechanic per map), deterministic (fixed seeds, no streaming), and fast (under 10 s each).

## 9. Running tests headless

Not run — check before use. Windows paths; Linux and macOS use `UnrealEditor` / `UnrealEditor-Cmd` equivalents.

```bat
set UE=C:\Program Files\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor-Cmd.exe
set PROJ=%CD%\MyGame.uproject

rem 1. List tests to check your filter matches something
"%UE%" "%PROJ%" -ExecCmds="Automation List; Quit" -unattended -nopause -nullrhi -nosplash -log

rem 2. Run your groups only
"%UE%" "%PROJ%" ^
  -ExecCmds="Automation RunTests MyGame.; Quit" ^
  -TestExit="Automation Test Queue Empty" ^
  -ReportExportPath="%CD%\Saved\TestReport" ^
  -unattended -nopause -nullrhi -nosplash -NoSound -log -stdout -FullStdOutLogOutput
```

| Flag | Meaning |
|---|---|
| `-ExecCmds="Automation RunTests <filter>; Quit"` | Run tests whose full name starts with the filter (`MyGame.` with the dot avoids matching `MyGameplayTags...`). Multiple filters separated by `+` (**unverified**) |
| `-TestExit="Automation Test Queue Empty"` | Exit when tests finish |
| `-ReportExportPath=<dir>` | Writes `index.json` (and an HTML viewer) with results |
| `-nullrhi` | No rendering: faster, works on GPU-less agents; **screenshot tests need a real RHI** |
| `-unattended -nopause` | No dialogs, no waiting for input |
| `-log -stdout` | Log to console for CI |

Exit codes are not always reliable as a pass/fail signal across versions; parse `index.json` (counts of `succeeded`, `failed`) and fail the CI step yourself.

Functional tests on maps: `Automation RunTests Project.Functional Tests` runs all maps tagged as test maps (filter text depends on project settings; list first).

### Gauntlet for packaged builds

Gauntlet runs through UAT:

```bat
Engine\Build\BatchFiles\RunUAT.bat RunUnreal ^
  -project="%PROJ%" -platform=Win64 -configuration=Development ^
  -build="D:\Builds\MyGame\Win64" ^
  -test=UE.BootTest ^
  -log
```

`UE.BootTest` (boots and exits) and `UE.EditorAutomation`/`UE.TargetAutomation` style test nodes exist in Epic's Gauntlet scripts; names and options vary by version (**unverified** for 5.8). Custom Gauntlet tests are C# classes in a `*.Automation.csproj` next to your project that define roles (client, server), command lines and pass conditions (log lines, exit codes, heartbeat). A 5.7.3 forum report describes automation failing with "Initialization Failure" because Gauntlet deleted artefacts too early, with a fix not in 5.7; if you are on 5.7.x and see this, check the thread before debugging your own code.

## 10. CI setup

| Option | Pros | Cons |
|---|---|---|
| Self-hosted Windows runner with the engine installed (GitHub Actions, GitLab, Jenkins, TeamCity) | Simple, fast incremental builds, real GPU possible | You maintain the machine |
| Epic's container images (`ghcr.io/epicgames/unreal-engine:dev-5.x`) on Linux | Reproducible; good for server builds and tests with `-nullrhi` | Access requires linking GitHub to an Epic account and accepting the EULA; large images; Linux-only for most uses |
| Horde (Epic's build/CI system) | Built for Unreal (distributed builds, test reports) | Heavy to run for a small team |
| Cloud build services for Unreal | Managed | Cost; check licence terms |

GitHub Actions on a self-hosted Windows runner (not run — check before use):

```yaml
name: unreal-tests
on: [pull_request]

jobs:
  test:
    runs-on: [self-hosted, windows, unreal-5.8]
    timeout-minutes: 90
    steps:
      - uses: actions/checkout@v5
        with: { lfs: true }
      - name: Build editor target
        shell: cmd
        run: >
          "C:\Program Files\Epic Games\UE_5.8\Engine\Build\BatchFiles\Build.bat"
          MyGameEditor Win64 Development -Project="%CD%\MyGame.uproject" -WaitMutex
      - name: Run automation tests
        shell: cmd
        run: >
          "C:\Program Files\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" "%CD%\MyGame.uproject"
          -ExecCmds="Automation RunTests MyGame.; Quit" -TestExit="Automation Test Queue Empty"
          -ReportExportPath="%CD%\TestReport" -unattended -nopause -nullrhi -nosplash -NoSound -log
      - name: Check results
        shell: pwsh
        run: |
          $r = Get-Content TestReport/index.json -Raw | ConvertFrom-Json
          "UE_TEST_SUMMARY succeeded=$($r.succeeded) failed=$($r.failed) notRun=$($r.notRun)"
          if ($r.failed -gt 0 -or $r.succeeded -eq 0) { exit 1 }
      - if: always()
        uses: actions/upload-artifact@v5
        with: { name: ue-test-report, path: TestReport }
```

The `index.json` field names (`succeeded`, `failed`, `notRun`) are from reports as commonly seen; **verify against your engine version** and adjust. The `succeeded -eq 0` check catches the "No automation tests matched" case, which otherwise looks like a pass.

## 11. Evidence an AI agent must show

Unreal builds are slow, so agents are tempted to claim tests pass without running them. Require:

1. The exact command used and the engine version (`Engine/Build/Build.version`).
2. The `Automation List` count before and after adding tests (proves the new tests were discovered).
3. The summary line (`UE_TEST_SUMMARY succeeded=N failed=0`) and the names of the new tests in the report.
4. For a bug fix: the new test failing on the old code (commit hash) and passing on the new.
5. A "not verified" list: e.g. "replication test not run because no editor GPU agent available"; "packaged boot test not run".

See "Make an AI agent prove its work" in [[Solo Developer Testing Strategy]].

## What great looks like

- [ ] Game rules (damage, inventory, loot, progression, save migration) live in plain C++ and have fast CQTest/Spec tests.
- [ ] Actor/component tests use a minimal test world; no tests depend on the main game map.
- [ ] Latent tests wait on conditions with timeouts, never fixed delays.
- [ ] A few replication tests guard critical replicated state; rules are tested without networking.
- [ ] Designers own Functional Test maps for key mechanics; each runs in under 10 s.
- [ ] CI runs `MyGame.` tests headless on every PR and fails on zero tests discovered.
- [ ] Nightly: Gauntlet boot test of a packaged Development build, plus functional test maps with a real RHI if screenshots are compared.
- [ ] Test modules never ship (UncookedOnly/Editor, or `WITH_DEV_AUTOMATION_TESTS` guards).
- [ ] Reports are archived and summarised as JUnit or a summary line.

## Worked example A: C++ action game — loot, health and a replicated match phase

**Situation:** A small team builds a co-op action game in UE 5.8 C++. Bugs in the last playtest: arrows stacked past 99 after a pickup race; a boss's death event fired twice (double loot); clients sometimes showed "Waiting for players" after the match started.

1. **Extract rules.** `FInventoryRules::Add` (§3) replaces ad-hoc stacking code in `UInventoryComponent`; the component now calls the rules and handles replication only. Tests: 12 cases including overflow, negative counts and filling existing stacks.
2. **Death event bug.** A CQTest in §4 style reproduces the double `OnDeath` broadcast (damage after death re-broadcast). Fix: early-out in `ApplyDamage` when already dead. The test failed before the fix and passes after; both runs are pasted in the PR.
3. **Loot odds.** The Spec in §7 checks seed determinism and that displayed odds match rolls within 0.5 % over 100k rolls — the store page shows odds, so a mismatch is a compliance issue too.
4. **Match phase replication.** One PIE network test: server sets `MatchPhase = InProgress`; within 3 s the client's `AGameStateBase` subclass reports `InProgress`. The test reproduced the bug: `MatchPhase` was set before `BeginPlay` on the client, and `OnRep` was not called because the value had not changed from the default. Fix: call the phase-change handler from `BeginPlay` as well as `OnRep_MatchPhase`.
5. **CI.** Self-hosted Windows runner with UE 5.8; PR job builds the editor target and runs `MyGame.` tests with `-nullrhi` (about 6 minutes incremental). The replication test needs editor context and runs in the same job.
6. **Nightly Gauntlet.** Packages a Development build and runs a boot test (game reaches the main menu map and logs `MainMenuReady` within 60 s), and a two-process test (listen server + client connect, both log `MatchStarted`).

## Worked example B: Blueprint-only puzzle game with Functional Tests

**Situation:** A two-person team (designer + artist) builds a first-person puzzle game entirely in Blueprints. No C++ modules. They keep breaking old puzzles when changing the interaction system.

1. **One map per mechanic:** `FT_PressurePlate`, `FT_MirrorBeam`, `FT_DoorKey`, `FT_Checkpoint`. Each contains the puzzle actors from the real game (as Blueprints) and one or more `BP_FT_*` Functional Test actors.
2. **Test pawn:** a `BP_TestPawn` that can be scripted: teleport to a point, look at a target, press "interact", drop an item. This avoids fragile input simulation.
3. **Example test** `BP_FT_PlateOpensGate`: Prepare — spawn pawn, spawn crate. Start — move crate onto the plate (teleport), bind to the gate's `OnOpened`. Finish *Succeeded* on open; fail on 5 s time limit. A second test checks the gate *closes* when the crate is removed.
4. **Save/checkpoint test:** `BP_FT_CheckpointRestore` triggers the checkpoint, changes puzzle state, calls the game's "load last checkpoint" function, and asserts state restored by comparing a few actor properties (Assert nodes on the Functional Test).
5. **Running without C++:** the designer runs tests from Session Frontend (Window > Test Automation). A build machine runs the same with `UnrealEditor-Cmd ... -ExecCmds="Automation RunTests Project.Functional Tests; Quit"` (filter text verified with `Automation List` first) — this works for Blueprint-only projects because no compile step is needed beyond the editor.
6. **Result:** when the interaction system was refactored, `FT_MirrorBeam` failed (the beam no longer triggered receivers placed at an angle) before the change reached playtesters.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Testing everything through PIE and the main map | Slow, flaky, order-dependent | Plain C++ rules + minimal test worlds |
| `FPlatformProcess::Sleep` or `WaitDelay` to wait for gameplay | Flaky and slow | Latent "until" conditions with timeouts; injectable time |
| Running the whole engine suite in CI (`Automation RunTests System`) | Hours long; engine tests may crash on your version | Filter to project groups |
| Trusting exit code 0 | "No tests matched" can still exit 0 | Parse the report; fail on zero tests |
| Using `-nullrhi` for screenshot tests | No rendering | Real RHI on a GPU agent |
| Copying UE4-era flag/enum names | Changed in UE5.x | Copy from a compiling test in your version |
| Shipping test modules | Bloats builds, exposes debug code | UncookedOnly/Editor modules or `WITH_DEV_AUTOMATION_TESTS` |
| Asserting floating-point equality after physics | Nondeterministic | Tolerances, or test the logic not the physics |

## FAQ

**CQTest or Automation Spec?** CQTest for new code (fixtures, components, builder); Spec if your team already uses it. Both run through the same automation system and can coexist.

**Can Blueprint-only projects have unit tests?** Yes in the sense of Functional Tests and Blueprint function libraries tested from test maps. For true unit tests you need a C++ module; you can add a small one just for tests.

**How long should the PR test run take?** Aim for under 10 minutes including the incremental editor build. Put Gauntlet, screenshot and long functional tests in nightly jobs.

**How do I test Gameplay Ability System abilities?** Spawn an actor with an `UAbilitySystemComponent` in a test world, grant the ability, activate it, and assert attribute changes and tags; latent waits for montages or ability tasks. Keep damage calculations in testable execution classes. (GAS test helpers vary by version; **unverified**.)

**Do I need a GPU on the CI machine?** Not for logic and most gameplay tests with `-nullrhi`. Yes for screenshot comparisons, rendering tests and realistic performance captures.

## Pitfalls

- **Test discovery:** tests in a module that isn't loaded (wrong `LoadingPhase`, wrong type for the target) silently don't exist; `Automation List` reveals it.
- **Garbage collection:** raw `UObject*` members in test classes can be collected between latent steps; root them or use the spawner's ownership.
- **World context:** `GetWorld()` returns null for objects created without an outer in a world; create components on spawned actors.
- **Asset references in tests** load content and slow runs; prefer code-created objects; when assets are needed, use small test assets under `/Game/Tests`.
- **Derived Data Cache** on CI: first runs are slow (shader compilation); persist the DDC between runs or use a shared DDC.
- **Engine version drift:** forum reports for 5.6/5.7 include crashing engine shader tests and Gauntlet artefact deletion; pin the engine version per branch and re-verify after upgrades.

## Unverified / changes fast

- Exact CQTest component type names and signatures (`FActorTestSpawner` vs `ActorTestSpawner`, `PIENetworkComponent` templates, `TestCommandBuilder` method parameters).
- `EAutomationTestFlags` spellings in 5.8/5.9; test module `Type` recommendation.
- `index.json` field names; whether `Automation RunTests` accepts `+`-separated filters; Gauntlet test node names in 5.8.
- Whether UE 5.9 has shipped (Epic's docs pages were labelled 5.9 on 2026-12-01).
- Epic container image tags and access process.
- All C++, C# and YAML in this note was not compiled or run.

## Real-world references

- Epic's own engine tests (search the engine source for `TEST_CLASS(` and `BEGIN_DEFINE_SPEC`) are the most reliable examples for your exact version.
- Lyra Starter Game (Epic sample) shows module layout and some automation usage for a modern UE5 project.
- Community write-ups on CQTest, Automation Spec, Functional Tests and CI (e.g. dev.to "Testing in Unreal Engine 5") — useful, but check against your version.
- Game repos and engines: [[Reference Repos - Godot, Unity and Indie Games]]; architecture: [[Architecture Case Studies - Games and Roblox]].

## Sources

- Epic Developer Community, "CQTest test framework for Unreal Engine" (macros, assertions, latent actions, TestCommandBuilder, ActorTestSpawner, MapTestSpawner, PIENetworkComponent, EditorContext requirement), page labelled UE 5.9 documentation, checked 2026-12-01: https://dev.epicgames.com/documentation/en-us/unreal-engine/cqtest-test-framework-for-unreal-engine
- Epic news "Unreal Engine 5.8 is now available" (dated 2026-06-23; last planned major UE5 release), found via search 2026-12-01: https://www.unrealengine.com/news/unreal-engine-5-8-is-now-available
- Unreal Engine forums: command-line automation pattern (`-ExecCmds="Automation RunTests ...; quit" -TestExit="Automation Test Queue Empty"`), 5.3 "No automation tests matched", 5.7.3 Gauntlet "Initialization Failure", 5.6/5.7 shader-preprocessor test crashes; checked via search 2026-12-01: https://forums.unrealengine.com/t/run-automated-testing-from-command-line/294995
- Epic docs "Running Gauntlet tests" (RunUnreal command), found via search 2026-12-01: https://dev.epicgames.com/documentation/en-us/unreal-engine/running-gauntlet-tests-in-unreal-engine
- Epic docs "Automation Test Framework", not re-read in full: https://dev.epicgames.com/documentation/en-us/unreal-engine/automation-test-framework-in-unreal-engine

## Related

- [[Game Testing and QA]] · [[Testing in Game Engines]] · [[Unreal Engine 5 Overview]] · [[Orb Rush in Unity 6 and Unreal 5]]
- [[Multiplayer Netcode]] · [[Stats, Buffs and Ability Systems in Godot, Unity and Unreal]] · [[Dark Patterns and Ethical Monetization]] (odds)
- [[Visual Regression Testing Across Web, Desktop and Games]] · [[Solo Developer Testing Strategy]] · [[Benchmarks and Performance Tests]]
- [[Testing & Quality MOC]]
