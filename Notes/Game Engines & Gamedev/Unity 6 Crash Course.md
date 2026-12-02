---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, unity]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Unity 6.x for a C# developer as of 2026-12 (6.3 LTS to ship, 6.6 current, 6.7 LTS in beta): pricing and Runtime Fee history, GameObjects and components, lifecycle, Input System, ScriptableObjects, Awaitable async, a game-flow state machine with pause, a dependency-free juice kit, play-mode reload gotchas, URP, Addressables, per-platform build settings, a mobile worked example, a quality bar and common AI mistakes."
use-when: ["starting a Unity 6 project", "checking Unity pricing, Personal limits or Runtime Fee status", "writing a player controller with the new Input System", "adding a pause/game-over state machine or hit-stop and shake", "choosing a render pipeline or build settings in Unity 6.3–6.6", "loading assets with Addressables or scenes asynchronously"]
stack: [unity, csharp, urp]
level: beginner
verified: 2026-11-28
---

# Unity 6 Crash Course

Unity 6 (released 2024-10-17; on 2026-12-01 the newest release is **6.6**, a Supported release, with **6.7 LTS in beta** and 6.3 still the shipping LTS) for developers new to Unity (notes for .NET developers in section 15; Roblox and web developers can follow the mental model in section 3). Engine choice context: [[Game Engine Picker]].

> [!summary] TL;DR
> - **Free (Personal) up to $200K** revenue + funding; **Pro $2,310/seat/year** (or $210/month) since 2026-01-12. The **Runtime Fee is cancelled** (2024-09-12) for every version.
> - Use the current **LTS (6.3)** for a game you will ship within a year; use the newest update release only if you need a specific feature. 6.7 is the next planned LTS.
> - **Start every project on URP.** The Built-in Render Pipeline is deprecated from 6.5 (supported through the 6.7 LTS, at least to end of 2028) and HDRP is in maintenance mode.
> - GameObject + Components; **ScriptableObjects** for data; Prefabs for templates; read input in `Update`, apply physics in `FixedUpdate`.
> - Use the **Input System** with project-wide actions, `Awaitable` for async code, Addressables once content is large, and `.asmdef` files to keep compile times down.

## Use this note when
- You are starting in Unity or returning from Unity 2021/2022.
- You need the current pricing/licence position before committing.
- You need a working controller, event, ScriptableObject or async-loading pattern.
- Read instead: [[Game Programming Patterns]] (architecture), [[Game UI Implementation in Engines]] (uGUI vs UI Toolkit), [[Multiplayer Netcode]] (NGO, Mirror, FishNet), [[Shaders and VFX Basics]] (Shader Graph).

## 1. Pricing state (Nov 2026)

| Plan | Who | Cost |
|---|---|---|
| Personal | Up to **$200,000** revenue and funding (last 12 months) | Free; splash screen optional in Unity 6 |
| Pro | Above $200K | **$2,310/seat/year** prepaid or $210/month; +5% from 2026-01-12 at renewal (was $2,200) |
| Enterprise / Industry | Large studios | Contact sales |

- The **Runtime Fee is cancelled** (2024-09-12) and applies to no Unity version.
- Unity 6 requires accepting the 2024-10-10 Editor Software Terms.
- Havok Physics is no longer bundled with Pro/Enterprise from 6.3; it is a paid third-party add-on.
- Console build support needs Pro (or higher) plus approval from each platform holder (**unverified** whether Personal can access console modules in 2026).

### Runtime Fee timeline (for context)
| Date | Event |
|---|---|
| 2023-09-12 | Per-install Runtime Fee announced for 2024 |
| 2023-09-22 | Revised: Personal exempt, limit raised to $200K, only for 2024 LTS+ versions, 2.5% revenue option |
| 2024-09-12 | Runtime Fee cancelled; seat price rises instead |
| 2026-01-12 | Pro/Enterprise +5% |

## 2. Versions and release cadence

| Version | Type | Notes |
|---|---|---|
| 6.0 (6000.0) | LTS, 2024-10 (support through 2026-10) | First "Unity 6"; GPU Resident Drawer, Render Graph in URP, Build Profiles, Multiplayer Center |
| 6.1, 6.2 | Update releases (2025) | Supported until the next update (**unverified** exact dates) |
| 6.3 (6000.3) | **LTS**, released 2025-12-04, supported to 2027-12 | Havok unbundled; the safe choice for shipping in 2026–2027 |
| 6.4 | Update release (2026, **unverified** date) | |
| 6.5 (6000.5) | Update release, ~2026-06-22 | **Built-in RP deprecated**, HDRP maintenance mode, OptiX denoiser deprecated |
| 6.6 (6000.6) | Supported (non-LTS) release; 6000.6.0f1 listed 2026-08-31 in Unity's release notes (announcement posts dated Sept–Oct 2026) | Last non-LTS Unity 6 release. New projects default to **reload scene only** on Enter Play Mode (no domain reload, so static fields keep values); `Dictionary` fields serialise natively; **WebGPU production-ready** for web (WebGL 2 still default and fallback); uGUI **Safe Area** component; Build Analysis window; Animation Rigging, Timeline and Cinemachine become core packages; first CoreCLR pieces for Unity 7 |
| 6.7 | Next **LTS**; **beta since about 2026-11-19**, release planned for Q4 2026 (checked 2026-12-01) | BIRP still present; two years of LTS support planned |

Rule: LTS versions get two years of fixes (plus more for Enterprise). Update releases are supported only until the next one ships. Don't upgrade mid-production without a reason; when you do, upgrade on a git branch and read the upgrade guide.

## 3. Mental model: GameObjects + Components

- A **GameObject** is an empty container with a `Transform`. Behaviour comes from attached **Components** (`SpriteRenderer`, `Rigidbody2D`, `BoxCollider`, your scripts).
- **Prefabs** are saved GameObject templates (like Roblox models in ReplicatedStorage). **Prefab variants** inherit and override; **nested prefabs** compose.
- **Scenes** hold GameObjects; load them additively for levels/UI.
- **ScriptableObjects** are data assets (weapon stats, item tables). Think ModuleScripts that return config tables, but editable in the Inspector.
- `[SerializeField] private` fields show in the Inspector without making them public. Unity serialises fields, not properties (use `[field: SerializeField]` for auto-properties).

## 4. MonoBehaviour lifecycle

| Method | When |
|---|---|
| `Awake()` | Object created (even if the component is disabled). Cache references. |
| `OnEnable()` / `OnDisable()` | Subscribe/unsubscribe events here |
| `Start()` | Before first `Update`, after all `Awake` |
| `Update()` | Every frame (input, timers, visuals) |
| `FixedUpdate()` | Fixed physics step (default 0.02 s = 50 Hz; Project Settings → Time) |
| `LateUpdate()` | After all Updates (camera follow) |
| `OnDestroy()` | Clean-up |
| `OnApplicationPause/Quit` | Save before mobile suspend / quit |

Script execution order between scripts is undefined unless set (Project Settings → Script Execution Order or `[DefaultExecutionOrder(-100)]`).

## 5. A player controller with the Input System

The **Input System** package is the modern path. Unity 6 projects get **project-wide actions** (`InputSystem.actions`) with default `Move`, `Jump`, `Look`, `Attack`, etc.

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

[RequireComponent(typeof(Rigidbody2D))]
public class PlayerController : MonoBehaviour
{
    [SerializeField] float moveSpeed = 6f;
    [SerializeField] float jumpImpulse = 12f;
    [SerializeField] LayerMask groundMask;

    Rigidbody2D rb;
    InputAction moveAction, jumpAction;
    Vector2 moveInput;
    bool jumpQueued;

    void Awake() => rb = GetComponent<Rigidbody2D>();

    void Start()
    {
        moveAction = InputSystem.actions.FindAction("Move");   // cache once
        jumpAction = InputSystem.actions.FindAction("Jump");
    }

    void Update()
    {
        moveInput = moveAction.ReadValue<Vector2>();
        if (jumpAction.WasPressedThisFrame()) jumpQueued = true; // read input in Update
    }

    void FixedUpdate()                                           // apply physics in FixedUpdate
    {
        rb.linearVelocity = new Vector2(moveInput.x * moveSpeed, rb.linearVelocity.y);
        if (jumpQueued && IsGrounded())
            rb.AddForce(Vector2.up * jumpImpulse, ForceMode2D.Impulse);
        jumpQueued = false;
    }

    bool IsGrounded() =>
        Physics2D.Raycast(transform.position, Vector2.down, 0.6f, groundMask);
}
```

Notes: Unity 6 renamed `Rigidbody.velocity` to `linearVelocity` (and `drag` to `linearDamping`). If several action maps share a name, qualify it: `FindAction("Player/Move")`. Switch maps with `InputSystem.actions.FindActionMap("UI").Enable()` when a menu opens. Rebinding: `action.PerformInteractiveRebinding().Start()` and save with `SaveBindingOverridesAsJson()` ([[Save Systems and Settings Menus]]).

## 6. Events in C#

Use plain C# events for code-to-code, `UnityEvent` when designers wire things in the Inspector.

Not run — check before use.

```csharp
public class Health : MonoBehaviour
{
    public event System.Action<int, int> Changed; // (current, max)
    [SerializeField] int max = 100;
    int current;

    void Awake() => current = max;

    public void Damage(int amount)
    {
        current = Mathf.Max(0, current - amount);
        Changed?.Invoke(current, max);
        if (current == 0) Destroy(gameObject);
    }
}

public class HealthBar : MonoBehaviour
{
    [SerializeField] Health target;
    [SerializeField] UnityEngine.UI.Image fill;
    void OnEnable()  => target.Changed += OnChanged;
    void OnDisable() => target.Changed -= OnChanged;   // always unsubscribe
    void OnChanged(int c, int m) => fill.fillAmount = (float)c / m;
}
```

## 7. ScriptableObjects for data and events

Not run — check before use.

```csharp
using UnityEngine;

[CreateAssetMenu(menuName = "Game/Weapon", fileName = "Weapon")]
public class WeaponData : ScriptableObject
{
    public string displayName = "Pistol";
    public int damage = 10;
    public float fireRate = 4f;          // shots per second
    public GameObject projectilePrefab;
    public AudioClip[] fireSounds;
}

public class Gun : MonoBehaviour
{
    [SerializeField] WeaponData data;    // drag a WeaponData asset here
    float cooldown;

    void Update()
    {
        cooldown -= Time.deltaTime;
        if (cooldown <= 0f && UnityEngine.InputSystem.Mouse.current.leftButton.isPressed)
        {
            cooldown = 1f / data.fireRate;
            Instantiate(data.projectilePrefab, transform.position, transform.rotation);
        }
    }
}
```

Pitfall: changes made to a ScriptableObject at runtime **persist in the Editor** (the asset file changes) but not in builds. Treat them as read-only config; keep runtime state elsewhere.

## 8. Async: coroutines vs `Awaitable`

Unity 6 ships `Awaitable` (an allocation-friendly awaitable tied to the player loop).

Not run — check before use.

```csharp
using UnityEngine;

public class Spawner : MonoBehaviour
{
    [SerializeField] GameObject enemy;

    async void Start()
    {
        var token = destroyCancellationToken;          // cancelled when this object is destroyed
        try
        {
            while (true)
            {
                await Awaitable.WaitForSecondsAsync(2f, token);
                Instantiate(enemy, transform.position, Quaternion.identity);
            }
        }
        catch (System.OperationCanceledException) { /* object destroyed: stop quietly */ }
    }
}
```

Coroutines (`IEnumerator` + `yield return new WaitForSeconds(2f)`) still work and stop automatically when the GameObject is disabled. `Awaitable` does not stop on disable; always pass `destroyCancellationToken`. `Time.timeScale = 0` pauses `WaitForSeconds` but not `WaitForSecondsRealtime`.

## 9. Scene loading

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.SceneManagement;

public class LevelLoader : MonoBehaviour
{
    [SerializeField] CanvasGroup fade;

    public async void Load(string sceneName)
    {
        for (float t = 0; t < 1; t += Time.unscaledDeltaTime / 0.25f) { fade.alpha = t; await Awaitable.NextFrameAsync(); }
        fade.alpha = 1;
        var op = SceneManager.LoadSceneAsync(sceneName, LoadSceneMode.Single);
        while (!op.isDone) await Awaitable.NextFrameAsync();
        for (float t = 1; t > 0; t -= Time.unscaledDeltaTime / 0.25f) { fade.alpha = t; await Awaitable.NextFrameAsync(); }
        fade.alpha = 0;
    }
}
```

Put the loader on an object marked `DontDestroyOnLoad(gameObject)` (a "bootstrap" scene pattern) so it survives the switch. Add scenes to the active **Build Profile** scene list.

## 10. Render pipelines: use URP

- **URP (Universal Render Pipeline)**: scalable, runs on everything from mobile to PC/console. Default choice for indies. Unity's 2026 strategy puts its focus here.
- **HDRP**: high-end PC/console visuals; **entering maintenance mode** per Unity's 2026 strategy. Don't start new projects on it unless you have a reason.
- **Built-in Render Pipeline**: marked **deprecated in Unity 6.5**; Unity says it stays supported through at least the 6.7 LTS lifecycle (official support at least to end of 2028, 2029 with Enterprise/Industry), with no removal date set. Do not start new projects on it. The **Render Pipeline Converter** migrates materials.
- URP gives you **Shader Graph**, the 2D Renderer with 2D lights, Volume-based post-processing, Render Graph and the GPU Resident Drawer (big draw-call savings for many meshes). See [[Shaders and VFX Basics]].

## 11. Addressables (asset loading)

Addressables builds on AssetBundles: mark an asset "Addressable", give it an address, then load it asynchronously by that address from anywhere. Dependencies load automatically and memory is reference-counted. Content can ship with the game or be hosted remotely (DLC, live updates).

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.AddressableAssets;
using UnityEngine.ResourceManagement.AsyncOperations;

public class BossLoader : MonoBehaviour
{
    AsyncOperationHandle<GameObject> handle;

    public async void SpawnBoss()
    {
        handle = Addressables.LoadAssetAsync<GameObject>("Bosses/Dragon");
        GameObject prefab = await handle.Task;
        Instantiate(prefab, Vector3.zero, Quaternion.identity);
    }

    void OnDestroy()
    {
        if (handle.IsValid()) Addressables.Release(handle); // balance every load
    }
}
```

When to bother: once your build is large, you want downloadable content, or load times hurt. For a jam game, plain prefab references are fine. Avoid the old `Resources/` folder for anything big (everything in it ships and loads an index at startup).

## 12. Other packages worth knowing

| Package | Why |
|---|---|
| Cinemachine (3.x) | Camera follow/shake/confiners without code (`CinemachineCamera`, `CinemachineImpulseSource`) |
| TextMeshPro / UI Toolkit | Text and UI ([[Game UI Implementation in Engines]]) |
| Netcode for GameObjects + Multiplayer Play Mode | Multiplayer ([[Multiplayer Netcode]]) |
| Entities (DOTS) | ECS for huge entity counts ([[Game Programming Patterns]]) |
| `UnityEngine.Pool.ObjectPool<T>` | Built-in pooling |
| Profiler, Memory Profiler, Profile Analyzer | [[Performance and Profiling in Engines]] |
| Localization | String tables, smart strings |
| Unity Test Framework | Edit/Play mode tests (NUnit) |
| AI Navigation | NavMesh baking and agents ([[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]]) |
| Splines, ProBuilder | Paths, greyboxing levels |
| Steamworks.NET / Facepunch.Steamworks (third-party) | Steam ([[Publishing Indie Games]]) |

## 13. Builds

- **Build Profiles** (File → Build Profiles, Unity 6) hold per-platform settings and scene lists; you can have several per platform (demo, full game).
- **Scripting backend**: Mono (fast iteration) or **IL2CPP** (C++ AOT; faster runtime, required on iOS/consoles, harder to decompile). Use IL2CPP for release builds on PC too if build time allows.
- **Managed stripping**: higher levels shrink builds but can strip reflection-used code; use `link.xml` or `[Preserve]`.
- Command-line build for CI:

Not run — check before use.

```bash
"C:\Program Files\Unity\Hub\Editor\6000.3.0f1\Editor\Unity.exe" -batchmode -quit -nographics ^
  -projectPath . -executeMethod BuildScript.BuildWindows -logFile build.log
```

Not run — check before use.

```csharp
// Assets/_Project/Scripts/Editor/BuildScript.cs  (Editor-only assembly)
using UnityEditor;
public static class BuildScript
{
    public static void BuildWindows()
    {
        var opts = new BuildPlayerOptions
        {
            scenes = new[] { "Assets/_Project/Scenes/Boot.unity", "Assets/_Project/Scenes/Game.unity" },
            locationPathName = "Builds/Windows/MyGame.exe",
            target = BuildTarget.StandaloneWindows64,
            options = BuildOptions.None
        };
        var report = BuildPipeline.BuildPlayer(opts);
        if (report.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded)
            EditorApplication.Exit(1);
    }
}
```

(The editor path and version number above are placeholders; use your installed version.) GameCI (game.ci) provides GitHub Actions for Unity builds (needs a licence activation secret: store it as a repository secret, never in the repo).

## 14. Folder layout that scales

Not run — check before use (folder layout, not code).

```
Assets/
  _Project/
    Art/  Audio/  Prefabs/  Scenes/  ScriptableObjects/
    Scripts/
      Runtime/   (asmdef: Game.Runtime)
      Editor/    (asmdef: Game.Editor, Editor-only)
  ThirdParty/
```

Assembly Definition files (`.asmdef`) cut recompile times, which matters as the project grows. Add a Unity `.gitignore` (ignore `Library/`, `Temp/`, `Logs/`, `UserSettings/`), set **Asset Serialization = Force Text** and **Visible Meta Files**, always commit `.meta` files, and use Git LFS for large binaries ([[Git and GitHub Workflow for a Solo Dev]]). Turn on **Enter Play Mode Options** (disable domain reload) for faster iteration, but then reset static fields yourself with `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]`.

## 15. Unity C# for a .NET 8/9 developer: what is different

Unity does not run the .NET you use for WPF/WinUI apps. Expect these differences (as of Unity 6.3–6.5):

| Topic | Your Windows apps | Unity 6 |
|---|---|---|
| Runtime | .NET 8/9 CoreCLR | Mono (editor and Mono builds) or IL2CPP (AOT to C++); a CoreCLR move is on Unity's roadmap, timing **unverified** |
| C# language | C# 12/13 | **C# 9** (records, init-only setters, pattern matching; no `required`, no primary constructors on classes, no collection expressions) |
| API level | Full .NET | .NET Standard 2.1 or .NET Framework 4.8 profile (Player Settings → Api Compatibility Level) |
| NuGet | Built in | Not built in. Copy DLLs into `Assets/Plugins`, or use the community NuGetForUnity package |
| Nullable reference types | On by default | Off; can enable per file with `#nullable enable`, but Unity's `null` overload still applies |
| `async`/`await` | Thread pool | Runs on the main thread by default via Unity's synchronisation context; use `Awaitable.BackgroundThreadAsync()` and `Awaitable.MainThreadAsync()` to hop |
| Garbage collector | Generational | Incremental Boehm GC (Mono/IL2CPP): avoid per-frame allocations (LINQ, string concat, boxing) in `Update` |
| Reflection, `System.Text.Json` | Fine | IL2CPP strips unused code; reflection-heavy libraries need `link.xml`. `JsonUtility` (fast, limited) or Newtonsoft (`com.unity.nuget.newtonsoft-json`) are the usual choices |

Practical habits:
- Keep pure game logic (scoring, difficulty curves, save migration) in plain C# classes with no `UnityEngine` references, in their own `.asmdef`. They are then unit-testable with the Unity Test Framework in Edit Mode and fast to compile.
- Prefer `TryGetComponent(out T c)` over `GetComponent<T>()` + null check (no allocation in the editor when missing).
- Use `[SerializeReference]` when you need polymorphic lists in the Inspector (for example a list of different upgrade effects).
- Static fields survive Play Mode when domain reload is disabled; reset them in a `SubsystemRegistration` method (section 14).

## Worked example

**Goal:** build the Orb Rush enemy spawner in Unity 6.3 LTS ([[Orb Rush in Unity 6 and Unreal 5]] has the full port) using three ideas from this note: a **ScriptableObject** holding the difficulty curve, **`ObjectPool<T>`** so enemies are reused instead of instantiated, and **`Awaitable`** with `destroyCancellationToken` for the spawn loop. The Godot original is in [[Build a Small Game Start to Finish in Godot]] section 7.

Step 1 — difficulty as data. Create it with Assets → Create → Orb Rush → Difficulty, then shape the `AnimationCurve` in the Inspector (x = seconds survived, y = spawn interval).

Not run — check before use.

```csharp
// Assets/_Project/Scripts/Runtime/DifficultyCurve.cs
using UnityEngine;

[CreateAssetMenu(menuName = "Orb Rush/Difficulty", fileName = "Difficulty")]
public class DifficultyCurve : ScriptableObject
{
    [Tooltip("x = seconds survived, y = seconds between spawns")]
    public AnimationCurve spawnInterval = new(new Keyframe(0f, 2.0f), new Keyframe(90f, 0.4f));
    [Tooltip("Speed multiplier added every step")]
    public float speedStep = 0.1f;
    public float speedStepSeconds = 20f;
    public float minSpawnDistance = 2.2f;     // world units (220 px at 100 PPU)

    public float IntervalAt(float t) => Mathf.Max(0.05f, spawnInterval.Evaluate(t));
    public float SpeedMultAt(float t) => 1f + Mathf.Floor(t / speedStepSeconds) * speedStep;
}
```

Step 2 — the pooled enemy. `OnEnable` resets state, because a pooled object keeps whatever it had last time.

Not run — check before use.

```csharp
// Assets/_Project/Scripts/Runtime/Enemy.cs  (Rigidbody2D Kinematic + CircleCollider2D, tag "Enemy")
using UnityEngine;
using UnityEngine.Pool;

public class Enemy : MonoBehaviour
{
    [SerializeField] float baseSpeed = 1.4f;
    [SerializeField] float turnRate = 3f;          // radians per second
    public IObjectPool<Enemy> Pool { get; set; }
    public float SpeedMult { get; set; } = 1f;

    Transform _target;
    Rigidbody2D _rb;
    Vector2 _dir = Vector2.right;

    void Awake() => _rb = GetComponent<Rigidbody2D>();

    void OnEnable()
    {
        var p = GameObject.FindWithTag("Player");      // cheap enough once per spawn
        _target = p != null ? p.transform : null;      // explicit check: Unity overrides ==, so avoid ?. here
        _dir = Vector2.right;
    }

    void FixedUpdate()
    {
        if (_target == null) return;
        Vector2 desired = ((Vector2)_target.position - _rb.position).normalized;
        float a = Mathf.MoveTowardsAngle(Vector2.SignedAngle(Vector2.right, _dir),
                                         Vector2.SignedAngle(Vector2.right, desired),
                                         turnRate * Mathf.Rad2Deg * Time.fixedDeltaTime);
        _dir = new Vector2(Mathf.Cos(a * Mathf.Deg2Rad), Mathf.Sin(a * Mathf.Deg2Rad));
        _rb.MovePosition(_rb.position + _dir * baseSpeed * SpeedMult * Time.fixedDeltaTime);
    }

    public void Despawn() => Pool.Release(this);   // call on game reset instead of Destroy
}
```

Step 3 — the spawner with `ObjectPool<T>` and an `Awaitable` loop.

Not run — check before use.

```csharp
// Assets/_Project/Scripts/Runtime/Spawner.cs
using UnityEngine;
using UnityEngine.Pool;

public class Spawner : MonoBehaviour
{
    [SerializeField] Enemy enemyPrefab;
    [SerializeField] DifficultyCurve difficulty;
    [SerializeField] Rect arena = new(-6f, -3.4f, 12f, 6.8f);
    [SerializeField] Transform player;

    ObjectPool<Enemy> _pool;
    float _survived;

    void Awake()
    {
        _pool = new ObjectPool<Enemy>(
            createFunc: () => { var e = Instantiate(enemyPrefab, transform); e.Pool = _pool; return e; },
            actionOnGet: e => e.gameObject.SetActive(true),
            actionOnRelease: e => e.gameObject.SetActive(false),
            actionOnDestroy: e => Destroy(e.gameObject),
            collectionCheck: true,        // catches double Release in the editor
            defaultCapacity: 64,
            maxSize: 256);
    }

    void Update() => _survived += Time.deltaTime;   // pauses with Time.timeScale = 0

    async void Start()
    {
        var token = destroyCancellationToken;
        try
        {
            await Awaitable.WaitForSecondsAsync(1f, token);
            while (true)
            {
                SpawnOne();
                await Awaitable.WaitForSecondsAsync(difficulty.IntervalAt(_survived), token);
            }
        }
        catch (System.OperationCanceledException) { }
    }

    void SpawnOne()
    {
        Enemy e = _pool.Get();
        e.transform.position = RandomPointAwayFromPlayer(difficulty.minSpawnDistance);
        e.SpeedMult = difficulty.SpeedMultAt(_survived);
    }

    Vector2 RandomPointAwayFromPlayer(float minDist)
    {
        for (int i = 0; i < 20; i++)
        {
            var p = new Vector2(Random.Range(arena.xMin, arena.xMax), Random.Range(arena.yMin, arena.yMax));
            if (player == null || Vector2.Distance(p, player.position) > minDist) return p;
        }
        return arena.center;
    }
}
```

**Edge cases this handles:** `Awaitable.WaitForSecondsAsync` respects `Time.timeScale`, so pausing with `timeScale = 0` also pauses spawning; `destroyCancellationToken` stops the loop when the scene unloads; `collectionCheck: true` throws if something releases the same enemy twice (common when both a hit and a reset release it). Set `collectionCheck` to `false` in release builds only if profiling shows it matters.

**Check it works:** open the Profiler (CPU module, GC Alloc column). After the first 64 spawns, `Spawner.SpawnOne` should show **0 B** GC Alloc per frame; if it shows allocations, something in the spawn path still calls `Instantiate` or builds strings.


## What great looks like (Unity project acceptance checklist)

- [ ] **Version pinned** in `ProjectSettings/ProjectVersion.txt` to an LTS (6.3.x now, 6.7.x once released) and every package version pinned in `Packages/manifest.json`.
- [ ] **URP**, **Input System** (Active Input Handling = *Input System Package (New)*), **Force Text** serialisation, **Visible Meta Files**, Git LFS for binaries ([[Template - Unity 6 Project]]).
- [ ] **One boot scene** that creates persistent services (audio, save, settings) once, then loads the menu additively or by name. No service relies on being placed in every scene.
- [ ] **Game flow is a state machine** (below): pausing sets `Time.timeScale = 0`, switches to the UI action map, and nothing gameplay-related runs while paused.
- [ ] **Works with play-mode reload off** (6.6 default for new projects): statics reset via `RuntimeInitializeOnLoadMethod`; events unsubscribed in `OnDisable`.
- [ ] **No per-frame allocations** in gameplay (Profiler GC Alloc column is 0 B in steady state); pools for bullets, enemies, VFX and audio voices.
- [ ] **Settings and rebinding persist** ([[Save Systems and Settings Menus]]); saves are versioned and written atomically.
- [ ] **Controller navigation** works on every screen (an EventSystem `firstSelectedGameObject` per menu) and the cursor hides on gamepad input ([[Game UI Implementation in Engines]]).
- [ ] **A release build is made from a script** (`BuildPipeline.BuildPlayer` or Build Profiles from CI) with IL2CPP where required, and tested on min spec.
- [ ] **Juice pass done**: hit-stop, shake, squash, particles and sound on every important event ([[Game Feel and Juice]]).

## Game-flow state machine with pause (complete)

Most Unity beginner projects scatter `Time.timeScale = 0` and `if (paused)` across scripts. One owner for game state fixes that. Pattern background: [[State Machines for Apps and Games]], [[Game Programming Patterns]].

Not run — check before use.

```csharp
// GameFlow.cs - one per game, lives in the boot scene
using System;
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.SceneManagement;

public enum GameState { Boot, MainMenu, Playing, Paused, GameOver }

[DefaultExecutionOrder(-1000)]
public class GameFlow : MonoBehaviour
{
    public static GameFlow Instance { get; private set; }
    public GameState State { get; private set; } = GameState.Boot;
    public event Action<GameState, GameState> StateChanged;   // (from, to)

    InputActionMap playerMap, uiMap;
    InputAction pauseAction;

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]
    static void ResetStatics() => Instance = null;            // safe with domain reload disabled

    void Awake()
    {
        if (Instance != null) { Destroy(gameObject); return; }
        Instance = this;
        DontDestroyOnLoad(gameObject);
        playerMap = InputSystem.actions.FindActionMap("Player", throwIfNotFound: true);
        uiMap = InputSystem.actions.FindActionMap("UI", throwIfNotFound: true);
        pauseAction = InputSystem.actions.FindAction("UI/Cancel", throwIfNotFound: true);
    }

    void OnEnable()  => pauseAction.performed += OnPausePressed;
    void OnDisable() => pauseAction.performed -= OnPausePressed;

    void Start() => ChangeState(GameState.MainMenu);

    void OnPausePressed(InputAction.CallbackContext _)
    {
        if (State == GameState.Playing) ChangeState(GameState.Paused);
        else if (State == GameState.Paused) ChangeState(GameState.Playing);
    }

    void OnApplicationFocus(bool hasFocus)
    {
        if (!hasFocus && State == GameState.Playing) ChangeState(GameState.Paused);  // auto-pause on alt-tab
    }

    public void StartRun() => ChangeState(GameState.Playing);
    public void EndRun()   => ChangeState(GameState.GameOver);
    public void ToMenu()   => ChangeState(GameState.MainMenu);

    public void ChangeState(GameState next)
    {
        if (next == State) return;
        if (!IsAllowed(State, next)) { Debug.LogWarning($"Blocked {State} -> {next}"); return; }
        var prev = State;
        State = next;

        Time.timeScale = next == GameState.Paused || next == GameState.GameOver ? 0f : 1f;
        AudioListener.pause = next == GameState.Paused;        // UI sources set ignoreListenerPause = true

        bool gameplayInput = next == GameState.Playing;
        if (gameplayInput) { uiMap.Disable(); playerMap.Enable(); }
        else { playerMap.Disable(); uiMap.Enable(); }
        pauseAction.Enable();                                  // Cancel must always work

        Cursor.visible = !gameplayInput;
        Cursor.lockState = gameplayInput ? CursorLockMode.Confined : CursorLockMode.None;

        if (next == GameState.MainMenu && SceneManager.GetActiveScene().name != "MainMenu")
            SceneManager.LoadScene("MainMenu");

        StateChanged?.Invoke(prev, next);
    }

    static bool IsAllowed(GameState from, GameState to) => (from, to) switch
    {
        (GameState.Boot, GameState.MainMenu) => true,
        (GameState.MainMenu, GameState.Playing) => true,
        (GameState.Playing, GameState.Paused or GameState.GameOver) => true,
        (GameState.Paused, GameState.Playing or GameState.MainMenu) => true,
        (GameState.GameOver, GameState.Playing or GameState.MainMenu) => true,
        _ => false
    };
}
```

UI screens subscribe to `StateChanged` and show themselves; gameplay scripts that must stop when paused use `Time.deltaTime` (which is 0 while paused) and never `Time.unscaledDeltaTime`. Menu animations use unscaled time. If your Cancel action is bound to Escape *and* B/East, the same press pauses and backs out of submenus; let the top-most menu screen consume it first (screen stack in [[Game UI Implementation in Engines]]).

## A juice kit without third-party tweening

DOTween, PrimeTween and LitMotion are popular and fine (check each licence), but these three helpers cover most of the feel pass with no dependency. Numbers come from [[Game Feel and Juice]].

Not run — check before use.

```csharp
// Juice.cs
using System.Threading;
using UnityEngine;

public static class Juice
{
    static int hitStopDepth;

    /// Freeze the game for a few frames on big hits. 0.04–0.08 s for normal hits, 0.1–0.15 s for kills.
    public static async Awaitable HitStop(float seconds)
    {
        hitStopDepth++;
        Time.timeScale = 0f;
        await Awaitable.WaitForSecondsAsync(seconds);   // see note below about scaled time
        if (--hitStopDepth == 0 && GameFlow.Instance.State == GameState.Playing) Time.timeScale = 1f;
    }

    /// Squash and stretch: scale to (1+amount, 1-amount) then spring back.
    public static async Awaitable Squash(Transform t, float amount = 0.25f, float duration = 0.15f,
                                         CancellationToken ct = default)
    {
        Vector3 baseScale = Vector3.one;
        float time = 0f;
        while (time < duration)
        {
            ct.ThrowIfCancellationRequested();
            float k = time / duration;
            float s = Mathf.Sin(k * Mathf.PI) * (1f - k);           // up then settle
            t.localScale = new Vector3(baseScale.x * (1 + amount * s), baseScale.y * (1 - amount * s), 1f);
            time += Time.unscaledDeltaTime;
            await Awaitable.NextFrameAsync(ct);
        }
        t.localScale = baseScale;
    }
}
```

`Awaitable.WaitForSecondsAsync` follows scaled time in some versions, which would never finish with `timeScale = 0` (**unverified** for 6.3–6.6). If hit-stop hangs, replace it with a loop on `Time.unscaledDeltaTime` like `Squash`. Pass `destroyCancellationToken` from the calling MonoBehaviour so a destroyed object stops its tween.

**Screen shake** belongs on the camera: with Cinemachine 3 add a `CinemachineImpulseListener` to the camera and a `CinemachineImpulseSource` to whatever explodes, then call `source.GenerateImpulseWithForce(0.5f)`. Always multiply by a "Screen shake" setting (0–100%) players can turn down ([[Camera Systems]]).

## Enter Play Mode with reload off (6.6 default for new projects)

Unity 6.6 creates new projects with **Enter Play Mode → Reload Scene only** (domain reload off). Play starts much faster, but:

| Symptom | Cause | Fix |
|---|---|---|
| Score/singleton from last session still set | Static fields keep values | Reset in a `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]` method |
| Event fires twice after second Play | Static event still has old subscribers | Clear static events in the same reset method; unsubscribe in `OnDisable` |
| `Instance != null` check destroys the new singleton | Old destroyed instance still referenced | Reset `Instance = null` on load (pattern above) |
| Static `HashSet`/`List` keeps growing | Never cleared | Clear on load |

Turn domain reload back on (Project Settings → Editor → Enter Play Mode Settings) if a third-party asset breaks, but fix your own code to work either way.

## Build settings per platform (starting points)

| Platform | Scripting backend | Notes |
|---|---|---|
| Windows (Steam) | IL2CPP (or Mono for faster iteration builds) | x86_64; ship IL2CPP for speed and harder decompiling; include `steam_appid.txt` only in dev builds |
| Linux / Steam Deck | IL2CPP or Mono, x86_64 | Many teams ship the Windows build via Proton for Deck; test both. Vulkan graphics API |
| macOS | IL2CPP, Universal (Intel + Apple silicon) | Notarisation required outside the App Store |
| Android | IL2CPP, ARM64 only | Target API level per Google Play's yearly requirement; App Bundle (`.aab`); 16 KB page-size support required for new apps (**unverified** current date and Unity version support) |
| iOS | IL2CPP (only option) | Xcode project output; privacy manifest for SDKs |
| Web | WebGL 2 default; **WebGPU production-ready in 6.6** | Brotli compression; first input gesture starts audio; keep the initial download under ~20–30 MB for itch.io players |

Use **Build Profiles** (Unity 6) to keep per-platform settings and scripting defines separate instead of switching platforms by hand.

## Second worked example: a portrait mobile arcade game

**Goal:** a one-thumb portrait game ("tap to flip gravity, dodge walls") for iOS and Android in Unity 6.3 LTS, showing the mobile-specific pieces: touch input through the Input System, safe areas, frame rate and battery, and pausing on interruptions.

1. **Project**: Universal 2D template, Player Settings → Resolution → Default Orientation *Portrait*; Android IL2CPP ARM64.
2. **Input**: in the project-wide actions add `Flip` bound to `<Touchscreen>/primaryTouch/press`, `<Mouse>/leftButton` and `<Keyboard>/space` so the same build is testable on PC.
3. **Frame rate**: mobile defaults to 30 fps. Set `Application.targetFrameRate = 60;` in a boot script, and offer a "Battery saver (30 fps)" toggle. On 120 Hz phones, 60 is a sensible default for a simple game.
4. **Safe area**: in 6.6 use the uGUI **Safe Area** component; in 6.3 use the script below on a full-screen panel that parents HUD elements.
5. **Interruptions**: `OnApplicationPause(true)` → `GameFlow.Instance.ChangeState(GameState.Paused)` and save; never auto-resume a run.
6. **Haptics**: `Handheld.Vibrate()` is all-or-nothing; light haptic taps need a plugin or native code (**unverified** whether 6.6 added a built-in haptics API).

Not run — check before use.

```csharp
// SafeAreaFitter.cs - for Unity 6.3; 6.6 has a built-in Safe Area component
using UnityEngine;

[RequireComponent(typeof(RectTransform))]
public class SafeAreaFitter : MonoBehaviour
{
    RectTransform rt; Rect lastSafe; Vector2Int lastSize;

    void Awake() { rt = GetComponent<RectTransform>(); Apply(); }

    void Update()   // orientation or resolution can change at runtime (foldables, split screen)
    {
        if (Screen.safeArea != lastSafe || lastSize.x != Screen.width || lastSize.y != Screen.height) Apply();
    }

    void Apply()
    {
        lastSafe = Screen.safeArea; lastSize = new Vector2Int(Screen.width, Screen.height);
        Vector2 min = lastSafe.position, max = lastSafe.position + lastSafe.size;
        min.x /= Screen.width; min.y /= Screen.height;
        max.x /= Screen.width; max.y /= Screen.height;
        rt.anchorMin = min; rt.anchorMax = max;
        rt.offsetMin = rt.offsetMax = Vector2.zero;
    }
}
```

**Budgets**: aim for under 100 draw calls on screen (sprite atlases + SRP Batcher), no real-time shadows, at most one full-screen post effect, and a download under ~150 MB to stay comfortable on cellular (store limits differ; see [[Shipping to the App Stores]]). Test on a 3–4-year-old mid-range Android phone, not only a flagship.

**Check it works:** run on a notched iPhone and an Android with a punch-hole camera in both orientations allowed by your settings; HUD buttons stay inside the safe area. Lock the phone mid-run, unlock: the game is paused with the menu showing. Profile 5 minutes: frame time steady at 16.6 ms, no GC spikes.

Mobile UI visual targets: [[Mobile Game UI References]] and [[Sleek Game and Roblox UI References]].

## Common AI mistakes with Unity 6

| Mistake | Fix |
|---|---|
| `rb.velocity`, `rb.drag` | Unity 6 names: `linearVelocity`, `linearDamping` |
| `Input.GetAxis` / `Input.GetKeyDown` in a project set to the new Input System only | Use `InputAction`s; or the project throws `InvalidOperationException` |
| `FindObjectOfType<T>()` | Deprecated; use `FindFirstObjectByType<T>()` / `FindAnyObjectByType<T>()`, or better, serialized references |
| `GetComponent` in `Update` | Cache in `Awake` |
| `Instantiate`/`Destroy` for bullets every shot | `UnityEngine.Pool.ObjectPool<T>` |
| `async void` methods with no cancellation | `async Awaitable` + `destroyCancellationToken` |
| Singletons that assume domain reload | Static reset method (section above) |
| Built-in RP shaders (`Standard`) in a URP project, pink materials | URP/Lit or Shader Graph; Render Pipeline Converter for old assets |
| Comparing tags with `==` | `CompareTag("Player")` (no allocation) |
| `Camera.main` every frame in old guides | Fine in Unity 6 (cached), but still cache it for clarity |
| Writes saves to `Application.dataPath` | `Application.persistentDataPath` |
| Forgets `[SerializeField]` on private fields and wonders why the Inspector is empty | Unity serialises public fields and `[SerializeField]` private ones only |

## Pitfalls
- **Physics in `Update`** or reading input in `FixedUpdate` (missed presses). Split as in section 5.
- **`GetComponent`/`Find` every frame.** Cache in `Awake`.
- **Forgetting to unsubscribe** from C# events: leaks and `MissingReferenceException` on destroyed objects.
- **`== null` on destroyed objects**: Unity overrides `==`, so `obj?.Method()` and `obj ?? x` skip that check. Use explicit `if (obj != null)` for UnityEngine.Object.
- **Starting on Built-in RP or HDRP** in 2026. Use URP.
- **Missing `.meta` files in git** break references. Commit them.
- **Mutating ScriptableObjects at runtime** and wondering why the asset changed in the Editor.
- **`async void` without a cancellation token** keeps running after the object is destroyed.
- **Upgrading Unity mid-project** without a branch and backup.

## Quick reference

| Task | API |
|---|---|
| Spawn | `Instantiate(prefab, pos, rot)` |
| Destroy | `Destroy(go, delaySeconds)` |
| Delta time | `Time.deltaTime` (scaled), `Time.unscaledDeltaTime` |
| Pause | `Time.timeScale = 0` |
| Persistent data path | `Application.persistentDataPath` |
| Find by type | `FindFirstObjectByType<T>()` (replaces `FindObjectOfType`) |
| Keep across scenes | `DontDestroyOnLoad(gameObject)` |
| Quit | `Application.Quit()` |
| Raycast | `Physics.Raycast(origin, dir, out hit, dist, mask)` |
| Log | `Debug.Log`, `Debug.LogWarning`, `Debug.LogError` |

## FAQ

**Which Unity version should I install on 2026-12-01?** 6.3 LTS (released 2025-12-04, supported to 2027-12) for anything you plan to ship in the next year. 6.6 is the current Supported release if you need WebGPU, native `Dictionary` serialisation or the uGUI Safe Area component; plan to move to **6.7 LTS** once it leaves beta and has had a patch or two. 6.0 LTS support ended in 2026-10.

**Is Unity free for me?** Yes while revenue plus funding stays under $200,000 in the last 12 months (Personal). Above that, Pro seats at $2,310/year each. There is no install-based fee.

**URP or HDRP for a small 3D game?** URP. HDRP is in maintenance mode and the Built-in pipeline is deprecated from 6.5 (section 10).

**Old Input Manager or Input System?** Input System with project-wide actions. The old `Input.GetAxis` still works, but rebinding, gamepads and UI navigation are far easier with the new system ([[Save Systems and Settings Menus]] covers saving rebinds).

**uGUI or UI Toolkit for game UI?** uGUI is still the safer choice for in-world and animated game UI in 2026; UI Toolkit is good for menus and editor tools. Details in [[Game UI Implementation in Engines]].

**Can I use my favourite NuGet packages?** Only if they target .NET Standard 2.0/2.1 and do not rely on heavy reflection under IL2CPP. Use NuGetForUnity or drop the DLL into `Assets/Plugins` (section 15).

**Why does my static score survive between Play sessions?** Enter Play Mode Options with domain reload disabled keeps static fields. Reset them with `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]`.

**How should an AI assistant set up a Unity project for me?** Point it at [[Template - Unity 6 Project]]: URP, Input System, `.asmdef` split, Force Text serialisation, Git LFS, and a `BuildScript` for CI.

**What changed for my code in 6.6?** Mostly workflow: new projects skip domain reload on Play (reset statics), `Dictionary<,>` fields can now be serialised directly, and Cinemachine/Timeline/Animation Rigging ship as core packages. Existing projects keep their settings until you change them.

**Should I use DOTween, PrimeTween or write my own tweens?** Small games: the helpers in "A juice kit" or PrimeTween (allocation-free, check its licence). Large UI-heavy games: a library saves time. Never mix two tween libraries.

**How do I pause properly?** One state owner sets `Time.timeScale = 0`, switches input maps and pauses world audio; UI uses unscaled time (section "Game-flow state machine").

**Mono or IL2CPP for a Steam release?** IL2CPP for the shipping build (faster, harder to decompile, required on mobile and consoles); Mono is fine for fast internal builds. Test the IL2CPP build regularly because stripping can remove code used only by reflection (`link.xml` to keep it).

## Unverified / changes fast
- Exact dates of 6.1, 6.2 and 6.4; 6.6/6.7 timing (6.3 LTS confirmed 2025-12-04 on 2026-11-28).
- Whether Personal can build for consoles in 2026.
- Seat prices change each January; check unity.com/products/pricing-updates.
- Package versions (Input System, Addressables, Cinemachine) move often.

- Unity 6.6 release date (release notes say 2026-08-31, announcements dated later) and the 6.7 LTS release date (beta seen 2026-11-19, release planned Q4 2026).
- Whether `Awaitable.WaitForSecondsAsync` respects `Time.timeScale` in 6.3–6.6.
- Android 16 KB page-size requirement dates and which Unity versions satisfy it.
- Built-in haptics API in 6.6.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Chop Chop (open-project-1) for ScriptableObject architecture, Boss Room for NGO, Universal Rendering Examples and Boat Attack for URP.
- [[Template - Unity 6 Project]] — ready project conventions and agent brief.
- [[Architecture Case Studies - Games and Roblox]] — Overwatch ECS and netcode talk, useful context before reaching for DOTS.
- [[Talks, Courses and Channels Worth Your Time]] — Unity-focused channels and Unite talks, including the ScriptableObject architecture talk lineage.
- Unity 6.3 LTS announcement — https://unity.com/blog/unity-6-3-lts-is-now-available
- Unity 6.5 announcement — https://discussions.unity.com/t/unity-6-5-is-now-available/1723176
- Unity Manual (current) — https://docs.unity3d.com/Manual/index.html

- Unity 6.6 announcement — https://discussions.unity.com/t/unity-6-6-is-now-available/1735357
- New in Unity 6.6 — https://docs.unity3d.com/Manual/WhatsNewUnity66.html

## Sources
- https://unity.com/products/pricing-updates (Personal, Pro $2,310, Runtime Fee cancelled, Havok change; checked 2026-11)
- https://80.lv/articles/unity-announces-its-upcoming-2026-price-changes (5% rise from 2026-01-12)
- https://unity.com/topics/render-pipelines-strategy-for-2026 (BIRP deprecated 6.5, HDRP maintenance, URP focus)
- https://docs.unity3d.com/Manual/UpgradeGuideUnity65.html (6.5 upgrade guide)
- https://www.cgchannel.com/?p=176756 (6.5 release, 2026-06-22, via search)
- https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/QuickStartGuide.html (project-wide actions)
- https://docs.unity3d.com/Packages/com.unity.addressables@2.3/manual/index.html (Addressables)
- https://docs.unity3d.com/Manual/urp/migrating-from-birp-workflow.html (BIRP → URP)
- https://docs.unity.com/en-us/engine/current/script-reference/unityengine/pool/objectpool1 (ObjectPool)

- https://docs.unity3d.com/Manual/WhatsNewUnity66.html and https://unity.com/releases/editor/whats-new/6000.6.0f1 (6.6 features and 6000.6.0f1 date; via search 2026-12-01)
- https://discussions.unity.com/tag/releases/160055 and https://docs.unity.com/en-us/engine/6000.7/manual (6.7 beta status, ~2026-11-19; via search 2026-12-01)
- https://alternativeto.net/news/2026/9/unity-6-6-adds-webgpu-build-analysis-and-coreclr-prep/ (WebGPU, Build Analysis, CoreCLR prep)

## Related
- [[Game Engine Picker]] · [[Game Engines & Gamedev MOC]]
- [[Game Programming Patterns]] · [[Physics and Collision Basics]] · [[Save Systems and Settings Menus]]
- [[Game UI Implementation in Engines]] · [[Shaders and VFX Basics]] · [[Multiplayer Netcode]]
- [[Performance and Profiling in Engines]] · [[Modern CSharp Cheat Sheet]]
