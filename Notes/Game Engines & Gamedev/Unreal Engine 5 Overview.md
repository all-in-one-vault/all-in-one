---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, unreal]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Unreal Engine 5.6–5.8 for a solo dev or small team as of 2026-12: royalty terms with worked examples, what each release added, core classes, Blueprints vs C++, Enhanced Input with player remapping, SaveGame and settings, audio classes and mixes, Steam Deck budgets, packaging, a quality bar, common AI mistakes, and when Unreal is the wrong choice."
use-when: ["deciding whether Unreal is worth it for a small team", "working out the royalty owed on an Unreal game", "writing a first C++ class exposed to Blueprints", "setting up Enhanced Input, key remapping or replicated properties in UE5", "adding save slots, graphics settings and volume sliders to an Unreal game", "packaging an Unreal game for Steam or Steam Deck"]
stack: [unreal, cpp, blueprints]
level: intermediate
verified: 2026-11-28
---

# Unreal Engine 5 Overview

What Unreal 5 is good at, how Blueprints and C++ split the work, and what you owe Epic. Compare with [[Godot 4 Crash Course]] and [[Unity 6 Crash Course]]; overall choice in [[Game Engine Picker]].

> [!summary] TL;DR
> - **Royalty**: free until **$1M lifetime gross per product**, then **5%** of gross above that; **Epic Games Store sales are excluded**; **3.5%** for games (released on/after 2025-01-01) that use *Launch Everywhere with Epic*. Example: $2M gross → $50,000 (or $35,000 at 3.5%).
> - **Versions**: 5.6 (2025), 5.7 (2025-11-12: PCG and Substrate production-ready), **5.8** (about 2026-06-23: MegaLights production-ready). Epic calls 5.8 the **last planned major UE5 release** as it ramps up UE6.
> - Unreal is the right tool for **high-end 3D**; it is usually overkill for a solo 2D or small stylised game.
> - Idiom: **C++ base class + Blueprint subclass**. `UCLASS`/`UPROPERTY`/`UFUNCTION` make C++ visible to the editor, Blueprints, GC and replication.
> - Server-authoritative replication is built in, and `CharacterMovementComponent` already predicts; still budget a lot of testing.

## Use this note when
- You are weighing Unreal against Godot/Unity for a 3D project.
- You need to estimate Epic's royalty for a business plan.
- You are writing your first C++ gameplay class or setting up input/replication.
- Read instead: [[Game Engine Picker]] for the overall choice; [[Multiplayer Netcode]] for the networking theory; [[Performance and Profiling in Engines]] for Unreal Insights.

## Royalty and licence terms (checked Nov 2026)

| Case | Terms |
|---|---|
| Games, under $1M lifetime gross per product | **No royalty** |
| Games, above $1M | **5%** of lifetime gross revenue above $1M directly attributable to the UE product, whoever collects it |
| Sales on the Epic Games Store | Royalty-free; excluded from the calculation |
| Launch Everywhere with Epic (games released on/after 2025-01-01) | Ship on EGS at the same time or before other stores on the same platforms → **3.5%** rate on all platforms and stores, consoles included. Opt in on the product Release Form. |
| Non-game companies (film, archviz) with >$1M annual revenue | Seat licence: $1,850/seat/year reported in 2024; current price **unverified** |
| Students, educators, hobbyists, small non-game firms under $1M | Free |

Worked examples (gross = before store cut):

| Lifetime gross | Royalty at 5% | At 3.5% (Launch Everywhere) |
|---|---|---|
| $800,000 | $0 | $0 |
| $2,000,000 | $50,000 (5% of $1M, as in PC Gamer's example) | $35,000 |
| $5,000,000 | $200,000 | $140,000 |

Store fees (Steam's 30%) come on top and are separate: on $2M Steam gross you'd receive roughly $1.4M from Valve and still owe Epic $50,000 (both **approximate**; refunds, taxes and the exact definition of gross are in the EULA).

Not confirmed from public sources: whether the 3.5% rate and the EGS exemption interact in any special way (**unverified**). You report revenue through Epic's portal once over the threshold (cadence quarterly per older terms, **unverified**). Fab marketplace assets each have their own licence; Quixel Megascans became part of Fab (free tiers changed during 2024–2025, **unverified** current state).

## Release history that matters

| Version | Date | Headline |
|---|---|---|
| 5.0 | 2022-04 | Nanite, Lumen, World Partition, Enhanced Input |
| 5.1–5.4 | 2022–2024 | Substrate (experimental), PCG framework, Motion Matching, Mass, Chaos improvements |
| 5.5 | 2024-11 | MegaLights (experimental), animation authoring, mobile improvements (**unverified** detail) |
| 5.6 | 2025-06 | Performance focus for open worlds, MetaHuman Creator in-engine (**unverified** detail) |
| 5.7 | 2025-11-12 | **PCG production-ready** with a PCG Editor Mode, **Substrate production-ready**, **Nanite Foliage** (experimental), refactored Animation Mode, in-editor AI Assistant, Heterogeneous Volumes beta |
| 5.8 | ~2026-06-23 | **MegaLights production-ready**, worldbuilding/terrain and vegetation tools, MetaHuman Collections (experimental), Substrate Toon Shading (experimental); **last planned major UE5 release** before UE6 |

What this means for you: projects started in 2026 should use 5.8 and plan to stay on it; UE5 keeps getting fixes. UE6 timing is not announced (**unverified**); don't wait for it.

## Where Unreal shines and where it hurts a solo dev

| Shines | Hurts |
|---|---|
| Nanite (virtualised geometry) and Lumen (dynamic GI) for high-end 3D | Needs a strong GPU, lots of RAM and SSD space (plan 32 GB+ RAM, 200 GB+ free SSD; rule of thumb) |
| Full C++ source access (GitHub, after linking your Epic account) | C++ compile times; Live Coding helps but crashes are harder to debug than C# |
| Blueprints let you build whole games visually | Large Blueprint graphs get hard to diff and merge in git |
| Built-in replication (multiplayer) used by Fortnite | 2D is not a priority (Paper2D is basic; PaperZD is a third-party plugin) |
| Epic's Fab marketplace has free and paid assets (check each licence) | Builds are large (a blank packaged project is hundreds of MB); mobile needs care |
| PCG, MetaHuman, Control Rig, Sequencer | Lots of systems to learn; editor startup is slow |

For a solo dev making a stylised 2D or small 3D game, Unreal is usually overkill. Pick it if your game *needs* its 3D rendering, you want an Unreal job later, or you want UEFN/Fortnite experience.

## Core concepts

| Concept | Meaning | Roblox / Unity analogue |
|---|---|---|
| **Actor** | Anything placed in a level | Model / GameObject |
| **Component** | Piece of an Actor (mesh, collider, audio) | Part child / Component |
| **Pawn** | Actor a controller can possess | Character |
| **Character** | Pawn with capsule + CharacterMovementComponent | Humanoid |
| **PlayerController** | Turns player input into commands | LocalScript input layer |
| **GameMode** | Server-only rules | ServerScriptService game logic |
| **GameState / PlayerState** | Replicated match/player data | leaderstats |
| **GameInstance** | Lives for the whole app session | A global ModuleScript |
| **Subsystems** | Auto-created singletons per GameInstance/World/LocalPlayer | Autoload / service |
| **Level / World** | The map | Place |
| **Blueprint Class** | Visual-scripted class, also a prefab | Model with scripts |
| **Data Asset / Data Table** | Designer-edited data | ScriptableObject / config module |
| **Gameplay Tags** | Hierarchical tags (`Status.Stunned`) | CollectionService tags |

## Blueprints vs C++

| | Blueprints | C++ |
|---|---|---|
| Speed to iterate | Very fast, no compile | Slower (compile, but Live Coding) |
| Runtime speed | Slower per node; fine for event logic | Fastest; use for tight loops, maths, many entities |
| Who | Designers, prototyping, UI, level scripting | Core systems, plugins, performance-critical code |
| Version control | Binary `.uasset`, hard to merge | Text, normal diffs |

The standard pattern: **write the base class in C++, expose knobs and events, subclass it as a Blueprint** to set meshes, sounds, and tune values.

Not run — check before use.

```cpp
// HealthComponent.h
#pragma once
#include "Components/ActorComponent.h"
#include "HealthComponent.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnHealthChanged, float, Current, float, Max);

UCLASS(ClassGroup=(Custom), meta=(BlueprintSpawnableComponent))
class MYGAME_API UHealthComponent : public UActorComponent
{
    GENERATED_BODY()
public:
    UPROPERTY(EditAnywhere, BlueprintReadOnly, Category="Health")
    float MaxHealth = 100.f;

    UPROPERTY(BlueprintAssignable, Category="Health")
    FOnHealthChanged OnHealthChanged;          // Blueprints can bind to this

    UFUNCTION(BlueprintCallable, Category="Health")
    void ApplyDamage(float Amount);

    UFUNCTION(BlueprintImplementableEvent, Category="Health")
    void OnDied();                              // implemented in Blueprint (VFX, sound)

protected:
    virtual void BeginPlay() override;
private:
    float Current = 0.f;
};
```

Not run — check before use.

```cpp
// HealthComponent.cpp
#include "HealthComponent.h"

void UHealthComponent::BeginPlay()
{
    Super::BeginPlay();
    Current = MaxHealth;
}

void UHealthComponent::ApplyDamage(float Amount)
{
    Current = FMath::Clamp(Current - Amount, 0.f, MaxHealth);
    OnHealthChanged.Broadcast(Current, MaxHealth);
    if (Current <= 0.f) OnDied();
}
```

Key macros: `UCLASS` / `UPROPERTY` / `UFUNCTION` register things with Unreal's reflection system so the editor, Blueprints, garbage collector, and replication can see them. Forgetting `UPROPERTY` on a `UObject*` pointer can let it be garbage-collected under you. In UE5 prefer `TObjectPtr<UStaticMeshComponent>` for member pointers.

Prefixes you will see: `U` (UObject), `A` (Actor), `F` (struct), `E` (enum), `I` (interface), `T` (template).

## Input: Enhanced Input

UE5 uses **Enhanced Input**: Input Actions (Jump, Move) plus Input Mapping Contexts (keyboard vs gamepad layouts) you add/remove at runtime. Similar idea to Unity's Input System action maps.

Not run — check before use.

```cpp
// MyCharacter.h (excerpt)
#include "GameFramework/Character.h"
#include "InputActionValue.h"
#include "MyCharacter.generated.h"

class UInputMappingContext; class UInputAction;

UCLASS()
class MYGAME_API AMyCharacter : public ACharacter
{
    GENERATED_BODY()
protected:
    UPROPERTY(EditDefaultsOnly, Category="Input") TObjectPtr<UInputMappingContext> DefaultContext;
    UPROPERTY(EditDefaultsOnly, Category="Input") TObjectPtr<UInputAction> MoveAction;
    UPROPERTY(EditDefaultsOnly, Category="Input") TObjectPtr<UInputAction> JumpAction;

    virtual void BeginPlay() override;
    virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
    void Move(const FInputActionValue& Value);
};
```

Not run — check before use.

```cpp
// MyCharacter.cpp (excerpt)
#include "MyCharacter.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"

void AMyCharacter::BeginPlay()
{
    Super::BeginPlay();
    if (auto* PC = Cast<APlayerController>(GetController()))
        if (auto* Sub = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer()))
            Sub->AddMappingContext(DefaultContext, /*Priority*/ 0);
}

void AMyCharacter::SetupPlayerInputComponent(UInputComponent* Input)
{
    Super::SetupPlayerInputComponent(Input);
    auto* EIC = CastChecked<UEnhancedInputComponent>(Input);
    EIC->BindAction(MoveAction, ETriggerEvent::Triggered, this, &AMyCharacter::Move);
    EIC->BindAction(JumpAction, ETriggerEvent::Started, this, &ACharacter::Jump);
    EIC->BindAction(JumpAction, ETriggerEvent::Completed, this, &ACharacter::StopJumping);
}

void AMyCharacter::Move(const FInputActionValue& Value)
{
    const FVector2D Axis = Value.Get<FVector2D>();
    const FRotator Yaw(0, GetControlRotation().Yaw, 0);
    AddMovementInput(FRotationMatrix(Yaw).GetUnitAxis(EAxis::X), Axis.Y);
    AddMovementInput(FRotationMatrix(Yaw).GetUnitAxis(EAxis::Y), Axis.X);
}
```

Add `"EnhancedInput"` to `PublicDependencyModuleNames` in your `MyGame.Build.cs`.

## Multiplayer

Unreal is server-authoritative out of the box. Mark properties `Replicated`, call `Server` RPCs from clients and `Client`/`NetMulticast` RPCs from the server. The CharacterMovementComponent already does client prediction and correction. Read [[Multiplayer Netcode]] for the concepts; they map closely to Roblox's server/client split in [[Client-Server Architecture and Remote Security]].

Not run — check before use.

```cpp
// Replicated health with a server RPC (excerpt)
#include "Net/UnrealNetwork.h"

UPROPERTY(ReplicatedUsing=OnRep_Health) float Health = 100.f;
UFUNCTION() void OnRep_Health();                       // runs on clients when Health changes

UFUNCTION(Server, Reliable, WithValidation)
void ServerUseItem(int32 SlotIndex);

void AMyCharacter::GetLifetimeReplicatedProps(TArray<FLifetimeProperty>& Out) const
{
    Super::GetLifetimeReplicatedProps(Out);
    DOREPLIFETIME(AMyCharacter, Health);
}

bool AMyCharacter::ServerUseItem_Validate(int32 SlotIndex) { return SlotIndex >= 0 && SlotIndex < 20; }
void AMyCharacter::ServerUseItem_Implementation(int32 SlotIndex) { /* server checks inventory, applies effect */ }
```

The actor must have `bReplicates = true` (set in the constructor). Validate every Server RPC like a Roblox RemoteEvent. For abilities, buffs and cooldowns at scale, look at the **Gameplay Ability System (GAS)**: powerful, but a big learning investment. Steam: enable the *Online Subsystem Steam* plugin and set your App ID in `DefaultEngine.ini`.

## Packaging and shipping

1. **Platforms → Windows → Package Project** (or `RunUAT BuildCookRun` from CI).
2. Use the **Shipping** configuration for release (strips console commands and stats).
3. Set **Project Settings → Packaging**: "Use Pak File", "Use Io Store", exclude editor content, and list maps to cook.
4. Turn on **Generate Chunks** later if you need DLC.
5. Test the packaged build on a clean PC: shader compilation on first run causes hitches; consider PSO caching (precompile shader pipelines) for release.

Not run — check before use.

```bat
"C:\Program Files\Epic Games\UE_5.8\Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun ^
  -project="%CD%\MyGame.uproject" -noP4 -platform=Win64 -clientconfig=Shipping ^
  -build -cook -stage -pak -archive -archivedirectory="%CD%\Build"
```

## Getting started path

1. Install via the Epic Games Launcher; start from the **Third Person** template (Blueprint).
2. Do it Blueprint-only for the first week: a pickup, a door, a UI widget (UMG).
3. Add a C++ class only when a Blueprint becomes painful. Use Rider or Visual Studio 2022 with the "Game development with C++" workload.
4. Use **Unreal Insights** for profiling ([[Performance and Profiling in Engines]]).
5. Use Git with LFS (and file locking for `.uasset`) or Perforce; Unreal assets are binary. Ignore `Binaries/`, `Intermediate/`, `Saved/`, `DerivedDataCache/`.
6. Learn: Epic Developer Community (dev.epicgames.com) courses, then the Lyra sample for "how a real project is structured".

## Who creates what: the gameplay framework start-up order

New Unreal users lose days because they put code on the wrong class. When you press Play (or a packaged game loads a map), roughly this happens:

| Step | Object | Lives on | Put here |
|---|---|---|---|
| 1 | `UGameInstance` (+ GameInstance subsystems) | Every machine, whole session | Save/settings managers, online session code, things that survive map changes |
| 2 | `UWorld` loads the map (+ World subsystems) | Every machine, per map | Per-level services: spawners, score keeper for single-player |
| 3 | `AGameModeBase` / `AGameMode` | **Server only** | Rules: who spawns where, win/lose, which Pawn and Controller classes to use |
| 4 | `AGameStateBase` | Server, replicated to all | Match data everyone sees: time left, team scores |
| 5 | `APlayerController` per player | Server + owning client | Input mapping contexts, UI creation, camera manager |
| 6 | `APlayerState` per player | Server, replicated to all | Per-player score, name, ping |
| 7 | `APawn` / `ACharacter` possessed | Server, replicated | Movement, health, abilities |
| 8 | `AHUD` / UMG widgets | Owning client only | Visual UI; read data, do not own game rules |

Rule of thumb from Roblox: GameMode is ServerScriptService, PlayerController is the player's LocalScript layer, GameState/PlayerState are replicated leaderstats. In single-player all of these still exist; GameMode simply runs locally.

## Project setup that saves pain later

- **Start from a C++ template** (Third Person or Blank with "C++" selected) even if you plan to use Blueprints. Converting a Blueprint-only project later works (add any C++ class) but generates project files you then have to learn under pressure.
- **Module dependencies** live in `Source/MyGame/MyGame.Build.cs`: `"Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput"` is the usual starting list; add `"UMG"`, `"Niagara"`, `"AIModule"`, `"NavigationSystem"`, `"GameplayTags"` as needed. A missing module shows up as an unresolved external symbol (`LNK2019`) at link time, not as a compile error.
- **IDE**: Rider (free for non-commercial use since 2024, **unverified** current terms) or Visual Studio 2022 with the "Game development with C++" workload and the Unreal Engine integration. Install the Windows 10/11 SDK the engine release notes ask for.
- **Disk budget**: a launcher install of UE 5.8 with Windows target only is tens of GB; Derived Data Cache grows by more per project. Put the DDC on a fast SSD (Editor Preferences → Global → Local Derived Data Cache path) and share it between projects. Exact sizes are **unverified** and vary by options.
- **Config files** in `Config/` (`DefaultEngine.ini`, `DefaultGame.ini`, `DefaultInput.ini`) are text: commit them and review diffs, they hold Steam App ID, maps to cook, and default classes.
- **Coding standard**: Epic's naming prefixes, `TArray`/`TMap` instead of `std::` containers, `FString`/`FName`/`FText` (display text must be `FText` for localisation), `check()`/`ensure()` for asserts. Don't fight it; generated code and Blueprints expect it.

## Worked example

**Goal:** the Orb Rush score and combo system ([[Build a Small Game Start to Finish in Godot]] section 3 has the Godot version) as an Unreal **World Subsystem** in C++, exposed to Blueprints so the HUD widget and orb Blueprint can use it without any casting. A subsystem is created automatically per world, so there is no actor to place and no singleton to manage. The full Unreal port of the game is in [[Orb Rush in Unity 6 and Unreal 5]]; this example shows one idiomatic piece in depth.

Not run — check before use.

```cpp
// OrbScoreSubsystem.h
#pragma once
#include "Subsystems/WorldSubsystem.h"
#include "Tickable.h"
#include "OrbScoreSubsystem.generated.h"

DECLARE_DYNAMIC_MULTICAST_DELEGATE_TwoParams(FOnScoreChanged, int32, Score, int32, Combo);

UCLASS()
class ORBRUSH_API UOrbScoreSubsystem : public UTickableWorldSubsystem
{
    GENERATED_BODY()
public:
    UPROPERTY(BlueprintAssignable, Category="Orb Rush")
    FOnScoreChanged OnScoreChanged;

    UPROPERTY(BlueprintReadWrite, Category="Orb Rush")   // subsystems have no Details panel; set it from Blueprint or code
    float ComboWindow = 1.5f;

    UFUNCTION(BlueprintCallable, Category="Orb Rush")
    void AddOrb(int32 Points);

    UFUNCTION(BlueprintCallable, Category="Orb Rush")
    void ResetRun();

    UFUNCTION(BlueprintPure, Category="Orb Rush")
    int32 GetScore() const { return Score; }

    // FTickableGameObject
    virtual void Tick(float DeltaTime) override;
    virtual TStatId GetStatId() const override { RETURN_QUICK_DECLARE_CYCLE_STAT(UOrbScoreSubsystem, STATGROUP_Tickables); }

private:
    int32 Score = 0;
    int32 Combo = 0;
    float ComboTimeLeft = 0.f;
};
```

Not run — check before use.

```cpp
// OrbScoreSubsystem.cpp
#include "OrbScoreSubsystem.h"

void UOrbScoreSubsystem::AddOrb(int32 Points)
{
    Combo += 1;
    ComboTimeLeft = ComboWindow;
    Score += Points * Combo;
    OnScoreChanged.Broadcast(Score, Combo);
}

void UOrbScoreSubsystem::ResetRun()
{
    Score = 0; Combo = 0; ComboTimeLeft = 0.f;
    OnScoreChanged.Broadcast(Score, Combo);
}

void UOrbScoreSubsystem::Tick(float DeltaTime)
{
    if (ComboTimeLeft <= 0.f) return;
    ComboTimeLeft -= DeltaTime;          // world tick: pauses when the game is paused
    if (ComboTimeLeft <= 0.f && Combo > 0)
    {
        Combo = 0;
        OnScoreChanged.Broadcast(Score, Combo);
    }
}
```

The orb actor calls it on overlap. `GetWorld()->GetSubsystem<T>()` is the whole lookup:

Not run — check before use.

```cpp
// OrbPickup.cpp (excerpt) - AOrbPickup has a USphereComponent* Sphere set as root, Overlap-only collision
void AOrbPickup::BeginPlay()
{
    Super::BeginPlay();
    Sphere->OnComponentBeginOverlap.AddDynamic(this, &AOrbPickup::HandleOverlap);   // HandleOverlap must be a UFUNCTION
}

void AOrbPickup::HandleOverlap(UPrimitiveComponent* Comp, AActor* Other, UPrimitiveComponent* OtherComp,
                               int32 BodyIndex, bool bFromSweep, const FHitResult& Sweep)
{
    if (!Other || !Other->ActorHasTag(TEXT("Player"))) return;
    if (auto* ScoreSys = GetWorld()->GetSubsystem<UOrbScoreSubsystem>())
        ScoreSys->AddOrb(Points);
    OnCollected();          // BlueprintImplementableEvent: Niagara burst + sound in the Blueprint subclass
    Destroy();
}
```

In the HUD widget Blueprint: **Event Construct → Get OrbScoreSubsystem (world subsystem node) → Bind Event to On Score Changed**, then set the score and combo text in the bound event. No Cast, no Get All Actors Of Class.

**Edge cases:** `UTickableWorldSubsystem` ticks only for game worlds by default, so it will not tick in the editor preview; overlap events fire twice if both the capsule and a mesh on the player generate overlaps, so tick *Generate Overlap Events* on the capsule only. In multiplayer the subsystem exists separately on every machine; for a networked version move `Score` to a replicated `APlayerState` and call `AddOrb` only on the server ([[Multiplayer Netcode]]).

**Check it works:** add `UE_LOG(LogTemp, Display, TEXT("Score %d combo %d"), Score, Combo);` inside `AddOrb`, collect three orbs quickly, and the log should show combos 1, 2, 3 with scores 10, 30, 60.


## What great looks like (acceptance checklist for an Unreal indie project)

Use this as the bar an AI-built Unreal project must pass before anyone calls it shippable.

- [ ] **Framework placement is right**: rules in GameMode, shared match data in GameState, per-player data in PlayerState, input contexts and UI creation in PlayerController, persistence in a GameInstance subsystem. No gameplay rules inside widgets.
- [ ] **No `Tick` you can't justify**: `stat game` / Unreal Insights shows no Blueprint ticking per frame without a reason; timers, events and overlap callbacks do the work.
- [ ] **Every `UObject*` member is a `UPROPERTY` (`TObjectPtr`)**; no raw `new` for UObjects (use `NewObject<T>` / `CreateDefaultSubobject<T>`).
- [ ] **Input uses Enhanced Input only**, with separate mapping contexts for gameplay and menus, and players can remap keys and gamepad buttons (section "Player key remapping").
- [ ] **Settings menu** covers resolution, window mode, scalability preset, frame cap, VSync, master/music/SFX/UI volume, mouse sensitivity, invert Y and subtitles, and changes persist between runs.
- [ ] **Save data** has a version number, is written asynchronously, survives a crash during save (two slots or a temp-then-swap scheme), and loads old versions.
- [ ] **Shipping build tested on a clean machine** and on the lowest target (often Steam Deck): no missing assets, PSO cache collected, no first-time-effect hitches over ~50 ms.
- [ ] **Controller-only play works** end to end: menus have focus, the mouse cursor hides on gamepad input, and prompts switch glyphs (CommonUI does this; see [[Game UI Implementation in Engines]]).
- [ ] **Frame time budget met** on min spec (see "Budgets" below) with `stat unit` showing which thread is the limit.
- [ ] **Licences recorded** for every Fab/marketplace asset in a `THIRD_PARTY.md` ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).

## Player key remapping with Enhanced Input user settings

Since UE 5.3 Enhanced Input has built-in **user settings** for remapping and saving player keys. Turn it on in *Project Settings → Engine → Enhanced Input → User Settings → Enable User Settings*, then on each Input Action tick **Player Mappable Key Settings** and give it a unique *Name* (for example `Jump`). Register your mapping contexts with the user settings at startup so the system knows which keys can be changed.

Not run — check before use. Names match the UE 5.3–5.8 API as far as checked; confirm against the `UEnhancedInputUserSettings` class reference for your version.

```cpp
// RemapComponent.cpp (excerpt) - call from a settings widget via BlueprintCallable wrappers
#include "EnhancedInputSubsystems.h"
#include "UserSettings/EnhancedInputUserSettings.h"

static UEnhancedInputUserSettings* GetInputSettings(APlayerController* PC)
{
    if (!PC) return nullptr;
    auto* Sub = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer());
    return Sub ? Sub->GetUserSettings() : nullptr;
}

void URemapComponent::RegisterContexts(APlayerController* PC, UInputMappingContext* Gameplay)
{
    if (auto* Settings = GetInputSettings(PC))
        Settings->RegisterInputMappingContext(Gameplay);   // makes its player-mappable keys editable
}

bool URemapComponent::Rebind(APlayerController* PC, FName MappingName, FKey NewKey, bool bGamepadSlot)
{
    auto* Settings = GetInputSettings(PC);
    if (!Settings) return false;

    FMapPlayerKeyArgs Args;
    Args.MappingName = MappingName;                      // the Name set on the Input Action
    Args.Slot = bGamepadSlot ? EPlayerMappableKeySlot::Second : EPlayerMappableKeySlot::First;
    Args.NewKey = NewKey;

    FGameplayTagContainer FailureReason;
    Settings->MapPlayerKey(Args, FailureReason);
    if (!FailureReason.IsEmpty()) return false;

    Settings->ApplySettings();
    Settings->AsyncSaveSettings();                       // persisted per local player
    return true;
}
```

Rules that make remapping feel professional: show conflicts ("Space is already used by Jump — swap?") instead of silently allowing duplicates; never let players unbind Pause/Back; offer "Reset to defaults" per device; keep keyboard and gamepad columns separate; show the bound key with the right glyph. The same rules apply in Godot and Unity ([[Save Systems and Settings Menus]]).

## SaveGame and settings that persist

Unreal has two separate persistence paths. Use both:

| What | Class | File |
|---|---|---|
| Progress (levels, unlocks, inventory) | Your `USaveGame` subclass via `UGameplayStatics` | `Saved/SaveGames/<Slot>.sav` |
| Graphics, window, frame cap | `UGameUserSettings` (subclass it for extra fields) | `GameUserSettings.ini` |
| Key bindings | `UEnhancedInputUserSettings` | its own save, per local player |

Not run — check before use.

```cpp
// OrbSaveGame.h
#pragma once
#include "GameFramework/SaveGame.h"
#include "OrbSaveGame.generated.h"

UCLASS()
class ORBRUSH_API UOrbSaveGame : public USaveGame
{
    GENERATED_BODY()
public:
    static constexpr int32 CurrentVersion = 2;

    UPROPERTY() int32 SaveVersion = CurrentVersion;
    UPROPERTY() int32 HighScore = 0;
    UPROPERTY() TArray<FName> UnlockedArenas;
    UPROPERTY() float MusicVolume = 0.8f;   // added in v2
};
```

Not run — check before use.

```cpp
// SaveSubsystem.cpp (excerpt) - UGameInstanceSubsystem, lives for the whole session
#include "Kismet/GameplayStatics.h"
#include "OrbSaveGame.h"

static const FString Slot = TEXT("Profile0");

void USaveSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
    Super::Initialize(Collection);
    if (UGameplayStatics::DoesSaveGameExist(Slot, 0))
        Data = Cast<UOrbSaveGame>(UGameplayStatics::LoadGameFromSlot(Slot, 0));
    if (!Data)                                             // missing or corrupt: start fresh, never crash
        Data = Cast<UOrbSaveGame>(UGameplayStatics::CreateSaveGameObject(UOrbSaveGame::StaticClass()));
    Migrate();
}

void USaveSubsystem::Migrate()
{
    if (Data->SaveVersion < 2) { Data->MusicVolume = 0.8f; }
    Data->SaveVersion = UOrbSaveGame::CurrentVersion;
}

void USaveSubsystem::SaveAsync()
{
    if (bSaving) { bSaveQueued = true; return; }          // never overlap writes
    bSaving = true;
    UGameplayStatics::AsyncSaveGameToSlot(Data, Slot, 0,
        FAsyncSaveGameToSlotDelegate::CreateUObject(this, &USaveSubsystem::OnSaved));
}

void USaveSubsystem::OnSaved(const FString& InSlot, int32 UserIndex, bool bOk)
{
    bSaving = false;
    if (!bOk) UE_LOG(LogTemp, Error, TEXT("Save failed for %s"), *InSlot);
    if (bSaveQueued) { bSaveQueued = false; SaveAsync(); }
}
```

Graphics settings with auto-detect on first launch (not run — check before use):

```cpp
void ApplyDefaultGraphics()
{
    UGameUserSettings* S = UGameUserSettings::GetGameUserSettings();
    if (S->IsFirstRun()) { S->RunHardwareBenchmark(); S->ApplyHardwareBenchmarkResults(); }  // picks scalability 0–4
    S->SetFullscreenMode(EWindowMode::WindowedFullscreen);   // fewest alt-tab problems
    S->SetFrameRateLimit(0.f);                                // 0 = uncapped; offer 30/60/120/144
    S->ApplySettings(false);                                  // false = don't check for command-line overrides
    S->SaveSettings();
}
```

`IsFirstRun` is not a built-in method on every version; if it isn't, store a `bool bBenchmarked` in your `UGameUserSettings` subclass (**unverified** for 5.8). Always give a **"Revert in 10 s"** prompt after resolution changes.

## Audio: Sound Classes, Mixes and MetaSounds

The volume-slider setup every game needs:

1. Create Sound Classes `Master` → children `Music`, `SFX`, `UI`, `Voice`. Assign each Sound Cue / MetaSound Source / Sound Wave to one.
2. Create one Sound Mix `SM_UserVolumes` with an entry per class.
3. At startup (and on slider change) call `UGameplayStatics::SetSoundMixClassOverride(World, SM_UserVolumes, SC_Music, Volume, 1.f, 0.f, true)` then `PushSoundMixModifier(World, SM_UserVolumes)` once.
4. Store slider values in your save or settings, as linear 0–1, and map the slider through a curve (perceived loudness is logarithmic: `Volume = Slider * Slider` is a cheap, decent approximation).

Use **MetaSounds** for procedural or parameter-driven sound (pitch ladders, layered engines); use **Submixes** with effects for reverb zones and ducking. Concurrency assets cap how many of one sound play at once (start with 4–6 for footsteps and hits). Principles and loudness targets are in [[Audio in Games]].

## Budgets: what Unreal can hit on small-team targets (rules of thumb)

| Target | Resolution / upscale | Frame target | Typical settings to start from |
|---|---|---|---|
| Mid PC (GTX 1660 / RX 5600 class) | 1080p, TSR at 67–75% | 60 fps (16.6 ms) | Scalability *High*, Lumen software or baked lighting, Virtual Shadow Maps on |
| Steam Deck | 1280×800, FSR/TSR at ~67% | 30 or 40 fps (40 Hz mode) on a stable budget | Scalability *Low/Medium*, **Lumen off** (baked GI or simple sky light), shadows distance short, Nanite only if tested |
| Low-end laptop (integrated graphics) | 720p | 30 fps | Forward shading or Mobile renderer preview, no Lumen, no VSM |
| Switch 2 / consoles | per platform NDA docs | 30/60 | Only through a licensed partner ([[Console Porting Deep Dive]]) |

Measure with `stat unit` (Game/Draw/GPU times), `stat gpu`, `r.ScreenPercentage 67` to test whether you are GPU bound, and Unreal Insights traces for spikes. Full method in [[Performance and Profiling in Engines]]. These numbers are starting points, not promises (**unverified** per game).

## Second worked example: a desktop product configurator (non-game)

**Goal:** a Windows desktop app that lets a furniture shop's staff pick a sofa, change fabric colours, save presets and export a screenshot. Unreal is a reasonable fit here because the product is high-end 3D rendering, not gameplay. It also shows how much of the game framework a tool can ignore.

**Structure**

| Piece | Unreal class | Note |
|---|---|---|
| App start, preset storage | `UConfiguratorSubsystem : UGameInstanceSubsystem` | Loads/saves presets as a `USaveGame` with a `TArray<FPreset>` |
| The product | `AProductActor` with a `UStaticMeshComponent` per part | Each part gets a `UMaterialInstanceDynamic` created once in `BeginPlay` |
| Camera | `ASpringArm` orbit pawn; mouse drag rotates, wheel zooms | Clamp pitch to −10…60° so users can't look under the floor |
| UI | UMG widget with colour swatches and a preset list | Widgets call the subsystem; they own no data |
| Screenshot | `FScreenshotRequest::RequestScreenshot(Path, false, false)` or `HighResShot 2` console command | Write to the user's Pictures folder, not the install folder |

Not run — check before use.

```cpp
USTRUCT(BlueprintType)
struct FPreset
{
    GENERATED_BODY()
    UPROPERTY(BlueprintReadWrite) FString Name;
    UPROPERTY(BlueprintReadWrite) TMap<FName, FLinearColor> PartColours;   // part name -> colour
};

void AProductActor::ApplyPreset(const FPreset& P)
{
    for (const auto& [Part, Colour] : P.PartColours)
        if (UMaterialInstanceDynamic** Mid = PartMaterials.Find(Part))
            (*Mid)->SetVectorParameterValue(TEXT("BaseColor"), Colour);
}
```

**Edge cases:** project settings → *Framerate → Use Fixed Frame Rate* off, and cap at 60 so the app doesn't run a laptop fan at full speed while idle; set `t.IdleWhenNotForeground 1` (**unverified** name in 5.8) or lower the cap when the window loses focus. Note that non-game companies over $1M annual revenue need a seat licence, not the 5% game royalty (licence table above).

**Check it works:** save three presets, restart the app, and confirm all three load with identical colours; resize the window to 1280×720 and 3840×2160 and confirm the UI scales (DPI curve in *Project Settings → User Interface*).

## Common AI mistakes with Unreal (and the fix)

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Uses `BindAxis` / `BindAction` with legacy input names | UE4 input; deprecated in UE5 and not remappable | Enhanced Input actions + mapping contexts |
| `#include "X.generated.h"` not last, or missing `GENERATED_BODY()` | UHT errors that look unrelated | Generated header is always the last include |
| Hard-coded asset paths via `ConstructorHelpers::FObjectFinder` everywhere | Breaks on rename, loads at CDO time | `UPROPERTY(EditDefaultsOnly) TSoftObjectPtr<>`/`TSubclassOf<>` set in a Blueprint subclass |
| `GetAllActorsOfClass` in Tick | O(n) every frame | Cache references, register with a subsystem, or use events |
| `std::vector`, `std::string`, raw `new` for UObjects | Invisible to GC and reflection | `TArray`, `FString`, `NewObject<T>()` |
| Server RPC with no validation | Cheaters call it with any value | `WithValidation` + server-side checks |
| Claims a function exists that doesn't (e.g. made-up `UGameplayStatics` helpers) | Hallucinated API | Search the class reference on dev.epicgames.com before writing; compile early |
| Gameplay rules in the HUD widget | Breaks multiplayer and testing | Widgets read state and send intents |
| Forgets module dependency in `Build.cs` | `LNK2019` at link time | Add `"EnhancedInput"`, `"UMG"`, `"Niagara"` etc. |
| Tests only in PIE (Play In Editor) | PIE hides cook and packaging bugs | Package a Shipping build weekly |

Related reading: [[Sleek Game and Roblox UI References]] for menu and HUD visual targets, [[Game Feel and Juice]] for the feel pass.

## Pitfalls
- **Raw `UObject*` members without `UPROPERTY`** get garbage-collected. Always mark them.
- **Ticking everything.** Turn off `PrimaryActorTick.bCanEverTick` unless needed; use timers and events.
- **Huge Blueprint event graphs.** Split into functions/components; move heavy loops to C++.
- **Merging `.uasset` in git** is impossible; lock files or split work by file.
- **Hot Reload instead of Live Coding** corrupts Blueprints in some cases; use Live Coding (Ctrl+Alt+F11) and restart the editor after header changes.
- **Not testing a packaged Shipping build** until launch week (cook errors, missing assets, shader hitches).
- **Assuming 2D works like Godot.** It doesn't; use another engine for pixel art.
- **Ignoring Fab asset licences** (some are editor-only or Unreal-only).

## Quick reference

| Task | Console / API |
|---|---|
| FPS and thread times | `stat fps`, `stat unit` |
| GPU breakdown | `stat gpu`, `profilegpu` |
| Spawn actor | `GetWorld()->SpawnActor<AEnemy>(Class, Location, Rotation)` |
| Destroy | `Destroy()` / `SetLifeSpan(2.f)` |
| Timer | `GetWorldTimerManager().SetTimer(Handle, this, &AThing::Fn, 1.f, true)` |
| Log | `UE_LOG(LogTemp, Warning, TEXT("Hit %s"), *Name)` |
| On-screen debug | `GEngine->AddOnScreenDebugMessage(-1, 2.f, FColor::Yellow, TEXT("Hi"))` |
| Save game | `UGameplayStatics::SaveGameToSlot(SaveObj, TEXT("Slot1"), 0)` |
| Line trace | `GetWorld()->LineTraceSingleByChannel(Hit, Start, End, ECC_Visibility)` |

## FAQ

**Is Unreal worth it for Orb Rush-sized games?** Usually not: build size, editor weight and C++ compile times buy you nothing in a flat 2D arena. It is worth it when the game needs Lumen/Nanite-class 3D or you want Unreal on your CV.

**Blueprints only, or C++ from day one?** Blueprints for the first week to learn the framework; then C++ base classes for systems and Blueprint subclasses for tuning and art hookups. Pure-Blueprint commercial games exist but get hard to diff and refactor.

**How much do I owe Epic on £1.5M of Steam sales?** Royalty is on gross revenue above $1M lifetime per product (5%, or 3.5% with Launch Everywhere with Epic). Convert to USD at the reporting rate; on $1.9M gross that is about $45,000 at 5%. Check the EULA for the gross definition.

**Which version should I start on in 2026-11?** 5.8. Epic says it is the last planned major UE5 release, so it will be the long-lived line until UE6.

**Do I need GAS (Gameplay Ability System)?** Not for a small game. Use it for many abilities, buffs and cooldowns with multiplayer prediction; otherwise components plus Gameplay Tags are enough.

**Why does my packaged build stutter the first time I see an effect?** Shader/PSO compilation on first use. Collect a PSO cache during playtests and ship it, and test the Shipping build on a clean machine ([[Performance and Profiling in Engines]]).

**Git or Perforce?** Solo: Git with LFS and file locking for `.uasset`/`.umap`. Teams with artists usually move to Perforce or Unreal's own tooling for exclusive checkout.

**Can Unreal export to the web?** Not officially in UE5. Use Godot, Unity or a web engine if a browser build matters ([[Game Engine Picker]]).

**Can players remap keys without me writing a whole system?** Yes, since 5.3: enable Enhanced Input user settings and mark actions as player-mappable (section "Player key remapping"). You still write the menu UI.

**Where do Unreal saves live on Windows?** Packaged games write `SaveGames/*.sav` and `GameUserSettings.ini` under `%LOCALAPPDATA%\<ProjectName>\Saved\` (exact path depends on project name and settings, **unverified** for every config). Steam Cloud should sync that folder via Auto-Cloud ([[Save Systems and Settings Menus]]).

**Is Unreal good for a Steam Deck–first game?** It can be, if you plan for it from day one: Lumen off or software Lumen at low, aggressive LODs, 800p with upscaling, 30/40 fps target. A stylised low-poly game in Godot or Unity is usually cheaper to make run well.

**Should a small team use the Gameplay Ability System?** Only for many abilities with multiplayer prediction. For a single-player action game, components plus Gameplay Tags plus a simple cooldown map is enough.

## Unverified / changes fast
- Royalty and seat prices for 2026 (terms above match the 2025 licence; not confirmed for 2026).
- 5.5 and 5.6 feature details; UE6 timing.
- Fab/Megascans free-asset terms.
- Reporting cadence for royalties.

- `UEnhancedInputUserSettings` method names (`MapPlayerKey`, `AsyncSaveSettings`) as of 5.8; `IsFirstRun` availability on `UGameUserSettings`.
- Steam Deck budget numbers above are community rules of thumb, not Epic guidance.
- Save folder paths for packaged builds vary with project and platform settings.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — Fortnite and Unreal's Replication Graph (section 12), plus Valve Source netcode that Unreal's model descends from.
- [[Reference Repos - Godot, Unity and Indie Games]] — engine and game repos to compare structure (Unreal source itself needs a linked Epic account on GitHub).
- [[Talks, Courses and Channels Worth Your Time]] — GDC networking and architecture talks relevant to Unreal multiplayer.
- [[Official Documentation Directory]] — where the Unreal docs and API reference live.
- Unreal Engine 5.7 announcement — https://www.unrealengine.com/news/unreal-engine-5-7-is-now-available
- Unreal Engine 5.8 announcement — https://www.unrealengine.com/news/unreal-engine-5-8-is-now-available
- Gameplay framework and subsystems docs — https://dev.epicgames.com/documentation/unreal-engine/programming-subsystems-in-unreal-engine

- Enhanced Input user settings docs — https://dev.epicgames.com/documentation/unreal-engine/enhanced-input-in-unreal-engine
- SaveGame docs — https://dev.epicgames.com/documentation/unreal-engine/saving-and-loading-your-game-in-unreal-engine

## Sources
- https://www.unrealengine.com/en-US/license (via search result summary; direct fetch returned 403)
- https://pcgamer.com/unreal-engine-games-no-longer-owe-royalties-on-their-first-dollar1m-in-revenue (worked example)
- https://www.engadget.com/epic-will-charge-non-game-developers-1850-per-seat-to-use-unreal-engine-162015997.html (seat price, 2024)
- https://www.unrealengine.com/blog/we-are-updating-unreal-engine-twinmotion-and-realitycapture-pricing-in-late-april (via search result summary)
- https://www.unrealengine.com/news/unreal-engine-5-7-is-now-available and https://www.techpowerup.com/342868/ (5.7, 2025-11-12)
- https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5-7-release-notes (5.7 notes)
- https://www.unrealengine.com/news/unreal-engine-5-8-is-now-available and https://forums.unrealengine.com/t/2729274 (5.8, last planned major UE5 release; June 2026)

- Epic Developer Community docs for Enhanced Input, SaveGame and Sound Classes (structure checked from memory of the 5.3+ API; not re-fetched on 2026-12-01).

## Related
- [[Game Engine Picker]] · [[Game Engines & Gamedev MOC]]
- [[Multiplayer Netcode]] · [[Performance and Profiling in Engines]] · [[Shaders and VFX Basics]]
- [[Publishing Indie Games]] (Epic Games Store and the royalty exemption)
- [[Client-Server Architecture and Remote Security]]
