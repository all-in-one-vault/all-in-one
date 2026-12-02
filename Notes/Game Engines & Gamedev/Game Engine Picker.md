---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, engines]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "How to pick a game engine in December 2026 (Godot 4.7 with 4.8 in beta, Unity 6.6 with 6.7 LTS in beta, Unreal 5.8, GameMaker, Bevy, MonoGame, Defold, Stride, LÖVE, Phaser) with versions, licence and fee terms, a decision table for developers coming from C# or Luau, an engine decision record, a browser-game engine choice example, a quality bar and the mistakes AI assistants make when recommending engines."
use-when: ["choosing an engine for a new standalone game", "checking engine licence fees or royalties before committing", "deciding between Godot, Unity and Unreal for a 2D or 3D project", "mapping Roblox concepts onto another engine", "planning which platforms (web, mobile, console) a game can reach"]
stack: [godot, unity, unreal, gamemaker, bevy, monogame, defold, stride]
level: beginner
verified: 2026-11-28
---

# Game Engine Picker

How to choose an engine for a standalone game, whatever you know already (Roblox/Luau, web JavaScript/TypeScript, Python, C#/.NET, C++ or nothing yet). Licence lines were checked against official pages and release posts in November 2026; anything not confirmed is marked **unverified**. Deeper dives: [[Godot 4 Crash Course]], [[Unity 6 Crash Course]], [[Unreal Engine 5 Overview]].

> [!summary] TL;DR
> - **Default pick for most solo developers and beginners: Godot 4** (MIT, no fees ever; 4.6 stable since 2026-01-26, 4.7 stable since about 2026-06-18). Use typed GDScript first so web export and the built-in profiler work.
> - **Pick Unity 6** if you need mobile + console reach, the asset store, or C# everywhere. Free (Personal) up to $200K revenue and funding; Pro is $2,310/seat/year from 2026-01-12. The Runtime Fee was cancelled on 2024-09-12.
> - **Pick Unreal 5** only if the game needs high-end 3D. Free until $1M lifetime gross per product, then 5% (3.5% with Launch Everywhere with Epic). 5.8 (June 2026) is the last planned major UE5 release before UE6.
> - **GameMaker** is the fastest pure-2D route: $99.99 one-time to sell today, and from 2027-01-01 games on its new GMRT runtime can be sold on PC without a paid licence.
> - Decide by building the **same one-hour prototype in your top two engines**, not by reading forum wars.

## Use this note when
- You are starting a new standalone (non-Roblox) game and need to pick the tool.
- You want to know what an engine will cost at $0, $200K, $1M and $10M of revenue.
- You need to know which engines can export to web, mobile or consoles.
- Read instead: [[Godot 4 Crash Course]] / [[Unity 6 Crash Course]] / [[Unreal Engine 5 Overview]] once you have picked; [[Roblox Development MOC]] if you are staying on Roblox; [[Language Picker for App Makers]] for non-game apps.

## If you come from X

| Your background | Easiest first engine | Why | Watch out for |
|---|---|---|---|
| Total beginner | **Godot 4** (or GameMaker for pure 2D) | Small download, one integrated editor, typed GDScript reads like Python | Follow one tutorial to the end before switching tools |
| Roblox / Luau | **Godot 4** (or Defold/LÖVE for Lua) | Node tree feels like the Instance tree; signals ≈ events; Lua is close to Luau | No built-in servers, lobbies or DataStores: you own hosting and saves ([[Multiplayer Netcode]], [[Save Systems and Settings Menus]]) |
| Web / JavaScript or TypeScript | **Phaser** (2D web) or **Godot 4** (desktop + web) | Phaser keeps your toolchain; Godot when you want an editor and Steam builds | Browser audio, loading size and mobile performance ([[Performance and Profiling in Engines]]) |
| Python | **Godot 4** (GDScript) | GDScript syntax is Python-like with optional static types | GDScript is not Python: no pip packages, different standard library |
| C# / .NET or Unity | **Unity 6** or **Godot 4 .NET** | C# everywhere; Unity's asset store and console paths | Unity C# differs from modern .NET ([[Unity 6 Crash Course]] section 15); Godot C# can't export to web |
| C++ | **Unreal 5** (3D) or **Godot 4** with GDExtension | Full source access, high-end rendering | Compile times and build size; Unreal is overkill for small 2D |
| Rust | **Bevy** | ECS-first, code-only | Breaking changes every release |

## The short answer by goal

| If you want... | Pick | Why |
|---|---|---|
| A small 2D or stylised 3D PC game, zero fees, fast iteration | **Godot 4** | MIT, tiny download (~100 MB editor), scene/node model is easy to learn (and feels like Roblox's Instance tree); GDScript is Python-like; C# supported (desktop) |
| The biggest job market, asset store, mobile and console reach | **Unity 6** | C# is the main language (familiar to .NET developers); huge tutorial base |
| High-end 3D, realistic visuals, big teams later | **Unreal 5** | Free until $1M lifetime gross per product, then 5%; Blueprints + C++ |
| Pure 2D pixel art, fastest route to "finished" | **GameMaker** | Purpose-built 2D editor; GML is simple; $99.99 one-time to sell commercially (free on GMRT from 2027) |
| A code-first C# framework, total control | **MonoGame / FNA** | Pure C#, XNA-style API; shipped Stardew Valley, Celeste-era games |
| A C# engine with a full 3D editor, open source | **Stride** | MIT, .NET, Unity-like editor; smaller community (version **unverified**) |
| Rust, data-oriented, you like building engines | **Bevy** | ECS-first; breaking release roughly every 3–6 months (0.18 in Jan 2026, 0.19 in Jun 2026) |
| Tiny mobile/web builds, Lua | **Defold** or **LÖVE** | Free; Lua is small and easy (and close to Luau) |
| Browser games / game portals | **Phaser** (2D) or **PlayCanvas** (3D) | JavaScript/TypeScript, instant web distribution |

## Versions as of 2026-12-01

| Engine | Current line | Notes |
|---|---|---|
| Godot | **4.7.x** stable (4.7.0 about 2026-06-18); 4.6.x maintenance (4.6.3 on 2026-05-20) | 4.6: Jolt default for new 3D projects, Direct3D 12 default for new Windows projects, new "Modern" editor theme, IK framework, Tracy/Perfetto profiling hooks, LibGodot embedding. 4.7: HDR output, `AreaLight3D`, new Asset Store, Android build companion (GABE) stable. Patch releases 4.7.1 and 4.7.2 (57 fixes, about 2026-08-18) followed. **4.8 is in beta** (beta 4 published, release date **unverified** on 2026-12-01). |
| Unity | **Unity 6.6** (Supported release; 6000.6.0f1 listed 2026-08-31); 6.3 is the current LTS; **6.7 LTS in beta** (since about 2026-11-19, release planned Q4 2026) | 6.5 deprecated the Built-in Render Pipeline and put HDRP into maintenance mode; 6.6 made WebGPU production-ready for web, defaults new projects to no domain reload on Play, and serialises `Dictionary` fields. Havok no longer bundled with Pro from 6.3. |
| Unreal | **5.8** (about 2026-06-23); 5.7 (2025-11-12) | 5.7: PCG production-ready, Substrate production-ready, Nanite Foliage experimental. 5.8: MegaLights production-ready; Epic calls it the last planned major UE5 release as it ramps up UE6. |
| Bevy | **0.19.x** (0.19 on 2026-06-19, 0.19.1 about Aug 2026) | New code-driven scene system; `.bsn` asset loader not shipped yet; migration guide per release. |
| MonoGame | **3.8.5** (2026-07-15), 3.8.5.1 patch | New DesktopVK (Vulkan) target and Content Builder; 3.8.6 in preview; 3.9 planned (new fonts, unified shader compiler, save system). |
| GameMaker | LTS + monthly releases; new runtime **GMRT** | GMRT commercial sales without a paid licence from 2027-01-01 (consoles still need Enterprise). |
| Defold, LÖVE, Stride, FNA | Stable, slower cadence | LÖVE 11.5 at last check; Defold, Stride and FNA current numbers **unverified**. |

## Licences and fees

| Engine | Licence / pricing (Nov 2026) | Source |
|---|---|---|
| Godot 4.x | MIT licence. No fees or royalties. If you ship the engine, include its copyright notice and licence text (a credits/docs mention is fine). Third-party components (FreeType, etc.) are listed in the editor's About → Third-party licences. | godotengine.org/license |
| Unity 6 | **Personal**: free for up to $200,000 revenue and funding in the last 12 months; splash screen optional in Unity 6. **Pro**: $2,310/seat/year prepaid (or $210/month), required above $200K; Pro/Enterprise prices rose 5% from 2026-01-12 (from $2,200). **Runtime Fee cancelled** (2024-09-12) for all versions. | unity.com/products/pricing-updates |
| Unreal 5 | Free to use; **5% royalty on lifetime gross revenue above $1M per product**. Epic Games Store revenue is royalty-free. "Launch Everywhere with Epic": games released on/after 2025-01-01 that launch on EGS at the same time or earlier get **3.5%** instead. Non-game companies over $1M annual revenue pay a seat fee ($1,850/seat/year per 2024 coverage; current price **unverified**). | unrealengine.com/license, PC Gamer, Engadget |
| GameMaker | Free for non-commercial use (desktop, web, mobile export). **Professional**: $99.99 one-time commercial licence, no console export. **Enterprise**: subscription (third-party sites quote about $79.99/month or ~$800/year, **unverified**), adds console export. From **2027-01-01**: games built on the new **GMRT** runtime can be sold on PC with no paid licence; existing tier prices unchanged. | gamemaker.io/en/get, GamingOnLinux 2026-10, PocketGamer.biz |
| Bevy | Dual MIT / Apache-2.0. Pre-1.0; breaking releases with migration guides. | github.com/bevyengine/bevy |
| MonoGame | Microsoft Public License (MS-PL). Windows, macOS, Linux, Android, iOS; consoles (PS4/PS5, Xbox, Switch 1/2) for registered devs. README lists Stardew Valley, Celeste, Carrion, Streets of Rage 4. | github.com/MonoGame/MonoGame |
| FNA | Accurate reimplementation of XNA 4.0 Refresh (Ethan Lee); free open source (exact licence **unverified** here). Desktop plus Xbox, Switch, PS5, iOS/tvOS. | fna-xna.github.io |
| Stride | MIT, C#/.NET, editor included (formerly Xenko) (**unverified** current version). | stride3d.net |
| Defold | Defold License 1.0 (Apache-2.0 derived). Free forever, no royalties; you may sell games but not re-sell the engine/editor. Consoles via the Defold Foundation for approved devs. | defold.com/license |
| LÖVE (Love2D) | zlib/libpng licence, Lua, version 11.5 at last check. | love2d.org |
| Phaser | MIT; Phaser 4 (v4.2.1 at time of check); WebGL and Canvas renderers. | github.com/phaserjs/phaser |
| PlayCanvas | Engine is MIT. Editor plans: Free $0 (public projects only), Personal $15/month (private projects, 10GB), Organization $50/seat/month. | playcanvas.com/plans |

### What each costs at your revenue

| Lifetime gross | Godot | Unity | Unreal | GameMaker |
|---|---|---|---|---|
| $0–$200K | $0 | $0 (Personal) | $0 | $99.99 once (free on GMRT PC from 2027) |
| $500K/year | $0 | Pro: $2,310 × seats per year | $0 | $99.99 |
| $2M lifetime | $0 | Pro seats | 5% of $1M = $50,000 (3.5% = $35,000 with Epic launch) | $99.99 |
| Consoles | Porting partner fees | Pro + platform | Royalty + platform | Enterprise subscription |

Store cuts (Steam 30%, etc.) come on top of these and are covered in [[Publishing Indie Games]].

### The Unity Runtime Fee story (why people still distrust Unity)
- **2023-09-12**: Unity announced a per-install "Runtime Fee" (around $0.20 per install for Personal above $200K revenue and 200K installs) from 2024-01-01. Huge backlash.
- **2023-09-22**: Revised: no fee for Personal, Personal limit raised to $200K, fee only for games on the next LTS (2024) and later, with a 2.5% revenue-share alternative, self-reported.
- **2024-09-12**: Unity **cancelled the Runtime Fee entirely** and moved to seat price rises instead (Pro then went to $2,200, later $2,310).
- Lesson: read the licence of the engine version you ship with and keep a copy. Godot's MIT licence cannot be changed retroactively for the version you already use.

## Strengths and weak spots

**Godot 4**: open source, 2D is first-class (real pixel units, dedicated 2D renderer), small editor, fast to open, scenes compose like prefabs, built-in high-level multiplayer. Weak spots: smaller asset store (the new 4.7 Asset Store is helping), console ports need a third-party porting company (W4 Games and others, **unverified** pricing), **C# projects cannot export to the web** in Godot 4, and C# mobile is still marked experimental.

**Unity 6**: C# everywhere, the biggest asset store, mature mobile/console pipelines, URP for all platforms, Netcode for GameObjects, DOTS when you need scale. Weak spots: big editor, many half-replaced systems (old vs new input, Built-in vs URP, uGUI vs UI Toolkit), trust damage from the 2023 Runtime Fee episode, Pro seat cost once you cross $200K, HDRP now in maintenance.

**Unreal 5**: best-in-class 3D rendering (Nanite, Lumen, MegaLights), Blueprints for designers, full C++ source access, built-in replication, PCG for worlds. Weak spots: heavy hardware needs, long compile times, 2D is not a focus, C++ learning curve, and UE6 is on the horizon (5.8 is the last planned major UE5 release).

**GameMaker**: fastest 2D prototyping, room editor, sprite tools built in. Weak spots: GML is proprietary, 3D is weak, consoles need Enterprise.

**MonoGame/FNA**: you write C# you already know; you own the game loop; tiny runtime; proven on consoles. Weak spots: no editor; you build your own scene, UI and tooling (or add MonoGame.Extended, Nez, etc.).

**Stride**: full C# 3D editor and engine. Weak spots: small community and few tutorials; check activity before committing.

**Bevy**: modern ECS, Rust safety and speed, great for systems-heavy games. Weak spots: no stable editor yet, API churn each release.

**Defold / LÖVE**: tiny builds, Lua feels like Luau. Weak spots: smaller communities; LÖVE is a framework with no editor.

**Phaser / PlayCanvas**: ship to a URL, great for jams and web portals (Poki, CrazyGames). Weak spots: browser performance limits, monetisation is harder than Steam.

## Platform reach

| Engine | Windows/Mac/Linux | Web | Android/iOS | Consoles | Steam Deck |
|---|---|---|---|---|---|
| Godot (GDScript) | Yes | Yes (WebAssembly) | Yes | Via porting partners | Yes (Linux build or Proton) |
| Godot (C#) | Yes | **No** | Experimental | Via partners | Yes |
| Unity | Yes | Yes (Web) | Yes | Yes (approved devs) | Yes |
| Unreal | Yes | No official web export | Yes | Yes | Yes |
| GameMaker | Yes | Yes (HTML5/GX.games) | Yes | Enterprise | Yes |
| MonoGame | Yes | Limited (**unverified** state of web) | Yes | Yes (registered devs) | Yes |
| Bevy | Yes | Yes (WASM/WebGPU) | Partial | No official | Yes |
| Defold | Yes | Yes | Yes | Yes (approved) | Yes |

## Decision guide

| If... | Then |
|---|---|
| 2D game, PC first, want zero fees | Godot 4 (typed GDScript) |
| 2D pixel game, want the fastest finish, 2D only | GameMaker |
| 3D stylised game, PC + mobile + maybe console | Unity 6 (URP) or Godot 4 |
| Photoreal 3D, open world, you have a strong PC | Unreal 5 |
| You want to write the loop yourself in C# | MonoGame or FNA |
| Web portal / jam game | Phaser, Godot (GDScript) or Unity Web |
| Thousands of units (RTS, bullet heaven) and you like Rust | Bevy (or Unity DOTS) |
| Your game must be multiplayer competitive | Unity (NGO/FishNet) or Unreal (replication); see [[Multiplayer Netcode]] |
| You might want a games-industry job | Unity or Unreal |

## Decision checklist

1. **What will you make in the next 12 months?** 2D → Godot or GameMaker. 3D stylised → Godot or Unity. Photoreal → Unreal.
2. **Which platforms?** Web + mobile + console → Unity. PC first → anything. Web-only → Phaser/PlayCanvas (or Godot with GDScript).
3. **Language comfort.** C# daily → Unity or Godot-C# (desktop). Luau → GDScript or Lua engines feel natural.
4. **Fees at your scale.** Under $200K all of these cost $0 except GameMaker's one-off $99.99 for commercial sale (and that goes away for GMRT PC games in 2027).
5. **Hardware.** Unreal wants a strong GPU, 32 GB+ RAM and lots of SSD; Godot runs on a cheap laptop.
6. **Prototype test.** Build the same 1-hour prototype (move, jump, collect coin, UI counter, restart) in your top two engines. Pick the one where you finished and enjoyed it.
7. **Commit.** Changing engine mid-project is a classic scope killer ([[Scope Control and Game Jams]]).

## Roblox → engine mental map

| Roblox | Godot | Unity | Unreal |
|---|---|---|---|
| Instance tree | Node tree / scene | GameObject hierarchy | Actor + Components |
| Model saved to toolbox | Packed scene (`.tscn`) | Prefab | Blueprint class |
| Script / LocalScript | Script on node | MonoBehaviour | Actor Blueprint / C++ class |
| ModuleScript | `class_name` script / autoload | Plain C# class / ScriptableObject | UObject / Data Asset |
| RemoteEvent | High-level multiplayer RPC (`@rpc`) | NGO RPC | Replicated function (RPC) |
| BindableEvent | Signal | C# event / UnityEvent | Event Dispatcher |
| `RunService.Heartbeat` | `_process(delta)` | `Update()` | `Tick(DeltaTime)` |
| `RunService.Stepped` | `_physics_process(delta)` | `FixedUpdate()` | Physics sub-stepping / async tick |
| TweenService | `create_tween()` | DOTween (asset) / coroutines | Timelines / UMG animations |
| CollectionService tags | Groups | Tags / components | Gameplay Tags |
| DataStore | Your own save file | Your own save file | `USaveGame` object |
| Studio Test with multiple players | Debug → Run multiple instances | Multiplayer Play Mode | PIE with multiple clients |

Roblox developers: see [[Client-Server Architecture and Remote Security]] for how Roblox authority habits map to [[Multiplayer Netcode]].

## Support windows that affect a 12-month project (checked 2026-11-28)

| Engine line | Support status | What it means for a project |
|---|---|---|
| Unity 6.0 LTS | Supported through 2026-10 | Ended a month ago; move to 6.3 LTS before a release |
| Unity 6.3 LTS | Released 2025-12-04, supported until 2027-12 | The safe line for a game shipping in 2027 |
| Unity 6.4 / 6.5 / 6.6 | "Supported" updates with LTS-style fixes until the next release (6.6 until 6.7 LTS ships) | Fine for prototypes; 6.7 LTS is in beta (release planned Q4 2026) |
| Godot 4.6 / 4.7 (4.8 in beta) | Community maintenance; usually the last two minors get patches | Upgrade minor versions between projects, patch versions any time |
| Unreal 5.7 / 5.8 | Hotfixes per minor; 5.8 (2026-06-23) is the last planned major UE5 release | A UE5 project started now stays on 5.8.x; UE6 migration cost is **unverified** |

Rule of thumb: pick the newest LTS (Unity) or newest stable (Godot, Unreal) **on the day you start**, then only take patch releases until you ship.

### Engine choice by game type (indie-scale examples)

| Game type | Comfortable picks | Why |
|---|---|---|
| Top-down arena / bullet heaven (Orb Rush) | Godot, GameMaker, Unity 2D | Thousands of sprites are fine in all three; Godot gives a free web build |
| Precision platformer | Godot, GameMaker, MonoGame | You will write your own kinematic controller anyway ([[Physics and Collision Basics]]) |
| Narrative / visual novel | Godot + Dialogic, Unity + Ink/Yarn, Ren'Py | Dialogue tooling matters more than rendering ([[Dialogue and Narrative Tools]]) |
| 3D stylised adventure | Unity URP, Godot Forward+ | Unity has more assets; Godot has no fees |
| Physics sandbox | Unity, Godot (Jolt) | Both use or offer mature 3D physics; Unreal Chaos is heavier |
| Online co-op | Unity (NGO/Fish-Net), Unreal | Mature netcode and relay services ([[Multiplayer Netcode]]) |
| Mobile casual | Unity, Defold | Store SDKs, ads and IAP plugins are most mature |

## Worked example

**Goal:** run the "same prototype in two engines" test from the decision checklist, using the first 60 minutes of Orb Rush ([[Build a Small Game Start to Finish in Godot]]): a player that moves with acceleration, an orb that is collected, a score label, and restart. The candidates are Godot 4.7 (typed GDScript) and Unity 6.3 LTS (C#), two engines that suit many solo developers (swap in your own top two).

**Timebox:** 60 minutes per engine, same order, stopwatch on. Write down every time you had to search for something.

Godot core (player + orb), the whole prototype in ~25 lines:

Not run — check before use.

```gdscript
# player.gd on CharacterBody2D (group "player")
extends CharacterBody2D
@export var max_speed := 320.0
@export var accel := 2600.0

func _physics_process(delta: float) -> void:
	var input := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	velocity = velocity.move_toward(input * max_speed, accel * delta)
	move_and_slide()

# orb.gd on Area2D
extends Area2D
signal collected

func _ready() -> void:
	body_entered.connect(func(b: Node2D):
		if b.is_in_group("player"):
			collected.emit()
			position = Vector2(randf_range(40, 1240), randf_range(40, 680)))
```

Unity core, same behaviour (new Input System, 2D physics):

Not run — check before use.

```csharp
// Player.cs on a GameObject with Rigidbody2D (Kinematic) + CircleCollider2D, tag "Player"
using UnityEngine;
using UnityEngine.InputSystem;

public class Player : MonoBehaviour
{
    [SerializeField] float maxSpeed = 3.2f;   // Unity units: 100 px = 1 unit at default PPU
    [SerializeField] float accel = 26f;
    Rigidbody2D _rb;
    Vector2 _vel;

    void Awake() => _rb = GetComponent<Rigidbody2D>();

    void FixedUpdate()
    {
        Vector2 input = Keyboard.current == null ? Vector2.zero : new Vector2(
            (Keyboard.current.dKey.isPressed ? 1 : 0) - (Keyboard.current.aKey.isPressed ? 1 : 0),
            (Keyboard.current.wKey.isPressed ? 1 : 0) - (Keyboard.current.sKey.isPressed ? 1 : 0));
        _vel = Vector2.MoveTowards(_vel, Vector2.ClampMagnitude(input, 1f) * maxSpeed, accel * Time.fixedDeltaTime);
        _rb.MovePosition(_rb.position + _vel * Time.fixedDeltaTime);
    }
}

// Orb.cs on a GameObject with CircleCollider2D (Is Trigger)
public class Orb : MonoBehaviour
{
    public static event System.Action Collected;

    void OnTriggerEnter2D(Collider2D other)
    {
        if (!other.CompareTag("Player")) return;
        Collected?.Invoke();
        transform.position = new Vector3(Random.Range(-6f, 6f), Random.Range(-3.4f, 3.4f), 0f);
    }
}
```

(A trigger between a kinematic `Rigidbody2D` and a static trigger collider needs **Use Full Kinematic Contacts** or a Rigidbody2D on the orb in some setups; if `OnTriggerEnter2D` never fires, that is the first thing to check, **unverified** for 6.3 defaults.)

**Score sheet** — fill it in honestly after both hours:

| Criterion (weight) | Godot 4.7 | Unity 6.3 LTS |
|---|---|---|
| Got to "move, collect, score, restart" in 60 min (×3) | | |
| Number of web searches needed (×2, fewer is better) | | |
| Editor open → play time on your PC (×1) | | |
| Web build worked first try (×2, matters for itch.io) | | |
| Enjoyed it (×3) | | |

**Typical outcome for a solo developer who knows C# or Luau:** Godot wins on iteration speed and web export; Unity wins if you already plan mobile or console and want C# end to end. Either is a sound choice; what matters is committing afterwards. If Unity wins, continue with [[Orb Rush in Unity 6 and Unreal 5]] and [[Unity 6 Crash Course]]; if Godot wins, [[Godot 4 Crash Course]].


## What great looks like (a defensible engine decision)

An engine choice is "done well" when it is written down and survives these checks:

- [ ] **Targets listed first**: platforms at launch and within 2 years (PC, Deck, web, mobile, console), 2D or 3D, online or not.
- [ ] **Two-engine prototype** built (worked example) and scored; the decision cites the scores.
- [ ] **Cost at four revenue levels** ($0, $200K, $1M, $10M) calculated from the licence table, including seat fees for every team member.
- [ ] **Pinned version** chosen (LTS or newest stable on the day you start), with a written "no minor upgrades until ship unless…" rule.
- [ ] **Exit cost known**: what would you lose if the engine's terms changed (the 2023 Unity Runtime Fee episode is the reason this line exists)?
- [ ] **Team skills and hiring**: who can maintain it; which language the team (or AI assistant) writes best in.
- [ ] **Console path named** if consoles matter (built-in export with a licence, or a porting partner for Godot).
- [ ] Recorded as an **engine decision record** (template below) in the repo.

## Engine decision record (copy into `docs/decisions/0001-engine.md`)

```markdown
# 0001 Engine choice
Date: YYYY-MM-DD   Status: accepted
## Context
Game: <one-sentence pitch>. 2D/3D: <>. Launch platforms: <>. Later: <>.
Team: <people, languages>. Budget: <>. Online: <none / co-op / competitive>.
## Options considered
| | Engine A | Engine B |
|---|---|---|
| Prototype score (weighted) | | |
| Cost at $0 / $200K / $1M / $10M | | |
| Web / mobile / console path | | |
| Biggest risk | | |
## Decision
<Engine + exact version>, because <2–3 reasons tied to the context>.
## Consequences
- Upgrade policy: patch releases only until ship.
- Exit plan if terms change: <>.
- Revisit if: <trigger, e.g. "a console publisher deal requires Unity">.
```

Background on decision records: [[Architecture Decision Records]]; the AI Build Kit's [[AI Task Brief and Acceptance Criteria Templates]] has the same "context → decision → consequences" shape.

## Second worked example: choosing an engine for a browser game

**Goal:** a free browser word-and-physics puzzle game for itch.io and web portals, with ads or a "support the dev" link, playable on phones and laptops. The web changes the ranking: download size and startup time dominate, and the engine's web export quality matters more than its editor.

| Criterion (weight) | Phaser 3/4 (TypeScript) | Godot 4.7 (web export) | Unity 6.6 (WebGL 2 / WebGPU) | PlayCanvas |
|---|---|---|---|---|
| Initial download for a small 2D game (×3) | Smallest: hundreds of KB to a few MB | Several MB of engine WASM plus content | Largest of the four for small games; mitigated with compression and stripping | Small to medium |
| Startup time on a mid phone (×3) | Fast | Moderate | Slowest | Fast |
| Mobile browser compatibility (×2) | Very good | Good with Compatibility renderer; threads need COOP/COEP headers (off by default) | Good; WebGPU production-ready in 6.6 with WebGL 2 fallback | Very good |
| Editor and tooling (×1) | Code-first, any editor; Tiled for maps | Full editor | Full editor | Browser-based editor |
| Reuse for a later Steam version (×1) | Needs a wrapper (Electron/Tauri/NW.js) | Same project exports to desktop | Same project | Wrapper |
| Language fit for the team (×1; this row assumes a C# or Luau background, re-score for yours) | TypeScript | GDScript (or C#, but **C# doesn't export to web** in Godot 4.x as of 4.7) | C# | JavaScript/TypeScript |

**Decision for this game:** Phaser with TypeScript if the game is web-only and small; Godot 4.7 if a Steam version is planned later and a few extra MB are acceptable. Unity is reasonable when the team already uses it and download size is less critical (an embedded portal game it is usually not). Web-portal size and SDK requirements vary by portal (**unverified**; read each portal's developer docs).

Not run — check before use (Phaser 3.80+ / TypeScript, Vite).

```typescript
// main.ts - smallest useful Phaser setup: scaling, physics, input, a scene
import Phaser from "phaser";

class PlayScene extends Phaser.Scene {
  private score = 0;
  private label!: Phaser.GameObjects.Text;

  constructor() { super("play"); }

  create(): void {
    this.label = this.add.text(16, 16, "0", { fontFamily: "system-ui", fontSize: "32px", color: "#fff" });
    const ground = this.add.rectangle(400, 590, 800, 20, 0x334155);
    this.physics.add.existing(ground, true);                       // static body

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      const box = this.add.rectangle(p.x, 40, 40, 40, 0x38bdf8);
      this.physics.add.existing(box);
      this.physics.add.collider(box, ground, () => {
        this.score += 1;
        this.label.setText(String(this.score));
        this.cameras.main.shake(80, 0.004);                         // tiny juice
      });
    });
  }
}

new Phaser.Game({
  type: Phaser.AUTO,                                                // WebGL, falls back to Canvas
  parent: "game",
  backgroundColor: "#0f172a",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: 800, height: 600 },
  physics: { default: "arcade", arcade: { gravity: { x: 0, y: 600 } } },
  scene: [PlayScene],
});
```

**Edge cases:** audio starts only after the first tap; handle `visibilitychange` to pause; set `devicePixelRatio` handling deliberately (crisp text vs fill rate on high-DPI phones); test on iOS Safari, which differs from Chrome in audio and fullscreen behaviour. Web project setup: [[Template - Vite React SPA]] shows the Vite conventions (drop React for a pure Phaser game). **Check it works:** Lighthouse/DevTools network tab shows the first playable load under your size budget, and the game reaches 60 fps on a mid-range phone ([[Performance and Profiling in Engines]] web row).

## Common AI mistakes when recommending engines

| Mistake | Fix |
|---|---|
| Recommends Unreal for a 2D pixel-art game | Godot, GameMaker, Unity 2D or a framework |
| Repeats the 2023 Unity Runtime Fee as current | Cancelled 2024-09-12; quote the current Personal/Pro terms |
| Says Godot C# exports to web | Not in Godot 4.x as of 4.7; use GDScript for web |
| Says Godot can't do consoles at all | Possible through third-party porting companies with platform licences ([[Console Porting Deep Dive]]) |
| Quotes version numbers from training data | Check the release pages; this note's versions are dated |
| Picks by feature list, not by targets and team skills | Start from the decision record's context section |
| Recommends a custom engine for game one | Only with a specific technical reason (very unusual simulation) and finished games behind you |
| Suggests switching engines mid-production to fix a single problem | Fix the problem in the current engine; switching costs months |
| Ignores the web-size question for browser games | Compare initial download and startup time on a phone |

## Pitfalls
- **Picking Unreal for a 2D game.** Paper2D is basic; you pay in build size and compile time for nothing. Use Godot or GameMaker.
- **Starting a Godot project in C# and then wanting a web build.** Godot 4 C# cannot export to web. Decide on day one; typed GDScript is the safe default.
- **Assuming Unity's old pricing articles are current.** Many 2023 articles still talk about the Runtime Fee. It is gone; check unity.com/products/pricing-updates.
- **Starting new Unity work on the Built-in pipeline or HDRP.** BIRP is deprecated from 6.5 and HDRP is in maintenance mode. Use URP.
- **Following old tutorials for Bevy or Godot 3.** APIs changed (Godot 3 `KinematicBody2D` → Godot 4 `CharacterBody2D`; Bevy changes every release). Check the version on the tutorial.
- **Forgetting engine credits.** MIT (Godot) still requires the licence text in your distribution; middleware (FMOD, Wwise, Steamworks) has its own terms.
- **Writing your own engine for game one.** Fun, but you will not ship. Use MonoGame if you want control without writing a renderer.

## FAQ

**Is Godot "good enough" for a commercial Steam game?** Yes. Many commercial 2D and stylised 3D games ship on Godot; the limits are console porting (needs a partner) and a smaller asset store, not the engine core.

**Does Unity still have a per-install fee?** No. The Runtime Fee was cancelled on 2024-09-12. You pay only Pro seats once revenue and funding pass $200,000 in 12 months.

**When does Unreal's 5% royalty start?** After the first $1,000,000 lifetime gross per product, and Epic Games Store revenue is excluded. The 3.5% rate applies with Launch Everywhere with Epic for games released from 2025-01-01.

**Which engine is closest to Roblox Studio?** Godot: a tree of nodes, one script per node, signals instead of BindableEvents, groups instead of tags. See the mental map table above.

**Can I switch engines halfway through?** Technically yes, but treat it as starting over: scenes, materials, physics tuning and UI rarely port. Only switch before the vertical slice ([[Scope Control and Game Jams]]).

**What about UE6 — should I wait?** No. Epic says 5.8 is the last planned major UE5 release; start on 5.8 if you need Unreal now. UE6 timing and migration path are **unverified**.

**Which engine should an AI assistant scaffold for me by default?** Godot 4.7 with typed GDScript for 2D and small 3D, Unity 6.3 LTS with URP when mobile or console matter. Give it [[Template - Godot 4 Project]] or [[Template - Unity 6 Project]].

**Do I need a powerful PC?** For Godot or GameMaker, no. Unity is fine on 16 GB RAM; Unreal really wants 32 GB+, a recent GPU and 100 GB+ of fast SSD space.

**Should I wait for Godot 4.8 or Unity 6.7 LTS?** No. Start on the current stable (Godot 4.7.x) or LTS (Unity 6.3) and move only if the new version has something you need, between milestones, on a branch.

**Which engine is best for a browser-only game?** For small web-only games, Phaser (TypeScript) loads fastest; Godot is the best all-rounder if a desktop version is planned; Unity 6.6's WebGPU support helps 3D web games but downloads are larger (second worked example).

**Which engine do AI coding assistants handle best?** All three major engines are well represented in public code. Typed GDScript and Unity C# with clear project structure give the most reliable results; supply version numbers and templates ([[Template - Godot 4 Project]], [[Template - Unity 6 Project]]) so the assistant doesn't use outdated APIs.

## Unverified / changes fast
- Godot 4.8 status, 4.7.x patch numbers after 4.7.0 (third-party dates only).
- Unity 6.6/6.7 timing (6.3 LTS date now confirmed as 2025-12-04); Unity seat prices change yearly.
- Unreal non-game seat price ($1,850 is 2024 coverage); whether royalty terms changed in 2026 (not confirmed for 2026; terms above match the 2025 licence).
- GameMaker Enterprise price; exact GMRT feature parity in 2027.
- Current versions of Defold, Stride, FNA; MonoGame web support.
- Console porting partner pricing for Godot.

- Godot 4.8 stable date (beta 4 seen); Unity 6.7 LTS release date (beta since about 2026-11-19).
- Web download sizes per engine depend heavily on settings and content; figures in the browser-game example are relative.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — real projects per engine (Godot demos, Chop Chop, Boss Room, Celeste's open source player code, Bevy).
- [[Architecture Case Studies - Games and Roblox]] — how Godot, Unreal (Replication Graph) and others structure games.
- [[Official Documentation Directory]] — docs entry points for every engine here.
- [[Template - Godot 4 Project]] · [[Template - Unity 6 Project]] — starting scaffolds once you have chosen.
- Unity 6.3 LTS announcement (release 2025-12-04, support to 2027-12) — https://unity.com/blog/unity-6-3-lts-is-now-available
- Unity 6.5 announcement (Supported release, next LTS 6.7) — https://discussions.unity.com/t/unity-6-5-is-now-available/1723176
- Unreal Engine EULA and licence FAQ — https://www.unrealengine.com/en-US/license

- Unity 6.6 announcement — https://discussions.unity.com/t/unity-6-6-is-now-available/1735357
- Godot 4.7.2 maintenance release — https://godotengine.org/article/maintenance-release-godot-4-7-2/
- Godot 4.8 beta 4 — https://godotengine.org/article/dev-snapshot-godot-4-8-beta-4/

## Sources
- https://godotengine.org/license/ (MIT terms, checked 2026-11)
- https://godotengine.org/releases/4.6/ (4.6 features: Jolt default, D3D12 default, editor theme, IK, profilers; checked 2026-11)
- https://godotengine.org/article/maintenance-release-godot-4-6-3/ (4.6.3 on 2026-05-20, via search)
- https://godotengine.org/releases/4.7/ and https://phoronix.com/news/godot-4.7-released (4.7 HDR output, AreaLight3D, Asset Store; 2026-06-18)
- https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/c_sharp_basics.html (C# web export limitation)
- https://unity.com/products/pricing-updates (Personal $200K, Pro $2,310, Runtime Fee cancelled, Havok change; checked 2026-11)
- https://unity.com/topics/render-pipelines-strategy-for-2026 (BIRP deprecated in 6.5, support to end 2028)
- https://www.cgchannel.com/?p=176756 (Unity 6.5 release 2026-06-22, via search)
- https://www.unrealengine.com/en-US/license (via search result summary)
- https://www.unrealengine.com/news/unreal-engine-5-7-is-now-available (5.7, 2025-11-12)
- https://www.unrealengine.com/news/unreal-engine-5-8-is-now-available (5.8, last planned major UE5 release; June 2026)
- https://pcgamer.com/unreal-engine-games-no-longer-owe-royalties-on-their-first-dollar1m-in-revenue
- https://www.engadget.com/epic-will-charge-non-game-developers-1850-per-seat-to-use-unreal-engine-162015997.html
- https://gamemaker.io/en/get (tiers) and https://www.gamingonlinux.com/2026/10/gamemaker-announce-their-next-gen-runtime-gmrt-will-be-free-for-commercial-use/ (GMRT free from 2027-01-01)
- https://bevy.org/news/bevy-0-19/ (0.19 on 2026-06-19) and https://bevy.org/news/bevy-0-18/ (2026-01-13)
- https://monogame.net/blog/2026-07-15-3.8.5-release-2026/ (MonoGame 3.8.5)
- https://github.com/bevyengine/bevy, https://github.com/MonoGame/MonoGame, https://fna-xna.github.io/, https://defold.com/license/, https://love2d.org/, https://github.com/phaserjs/phaser, https://playcanvas.com/plans

- https://godotengine.org/article/maintenance-release-godot-4-7-2/ and https://godotengine.org/article/dev-snapshot-godot-4-8-beta-4/ (Godot 4.7.2 and 4.8 beta; via search 2026-12-01)
- https://docs.unity3d.com/Manual/WhatsNewUnity66.html and https://docs.unity.com/en-us/engine/6000.7/manual (Unity 6.6 features, 6.7 beta; via search 2026-12-01)

## Related
- [[Game Engines & Gamedev MOC]]
- [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Unreal Engine 5 Overview]]
- [[Build a Small Game Start to Finish in Godot]]
- [[Scope Control and Game Jams]] · [[Publishing Indie Games]]
- [[Open Source, Closed Source and Licences]] · [[Language Picker for App Makers]]
