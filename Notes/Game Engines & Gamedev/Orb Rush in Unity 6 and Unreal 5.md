---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, unity, unreal, walkthrough, comparison]
source: claude-chat
cssclasses: [sec-gamedev]
type: walkthrough
summary: "Orb Rush, the small arena game from the Godot walkthrough, rebuilt in Unity 6 (6.3 LTS; 6.6 also works) and Unreal 5.8 with every script, a concept map, a cross-engine parity checklist, the same game as a server-authoritative Roblox experience in Luau, a comparison from building it, a quality bar and common porting mistakes."
use-when: ["comparing Godot, Unity and Unreal on the same small game", "starting a first small game in Unity 6 with the new Input System", "starting a first C++ gameplay project in Unreal 5", "translating a Godot project structure into Unity or Unreal", "asking an AI assistant to scaffold Orb Rush in another engine"]
stack: [unity, csharp, unreal, cpp, godot]
level: intermediate
verified: 2026-11-28
---

# Orb Rush in Unity 6 and Unreal 5

The same tiny game as [[Build a Small Game Start to Finish in Godot]] (read that first: design, difficulty curve, juice list and 7-evening plan are identical), rebuilt in **Unity 6** and **Unreal Engine 5** so you can feel the differences in practice. Engine basics: [[Unity 6 Crash Course]] and [[Unreal Engine 5 Overview]].

> [!summary] TL;DR
> - **Same architecture in all three**: event hub, game state + score + combo, high-score save, pooled audio, player, homing enemies with a capped turn rate, orbs, spawner with an eased curve, shake camera, HUD/game over, pause.
> - **Unity 6** maps almost 1:1 from Godot: autoloads → static events + a `GameManager`; `CharacterBody2D` → `Rigidbody2D` (Unity 6 uses `linearVelocity`); `Area2D` → trigger colliders; `ConfigFile` → `PlayerPrefs`; `Tween` → coroutines. About 10 scripts, similar line count.
> - **Unreal 5** has no real 2D workflow for this, so build it as **3D with a fixed top-down camera**: `APawn` + `UFloatingPawnMovement` constrained to a plane, actors with `USphereComponent` overlaps, `AGameModeBase` as the game brain, `USaveGame` for the high score, UMG widget fed by `BlueprintImplementableEvent`s. More boilerplate, slower iteration, no web export.
> - **Verdict for a solo developer or small team**: Godot for small 2D and web games; Unity when you need consoles via the engine or its asset ecosystem; Unreal only for 3D games that need its rendering.

## Use this note when
- You want to compare engines by building, not reading.
- You need a working starting point for a small arcade game in Unity or Unreal.
- Read instead: [[Game Engine Picker]] (licences and fees), [[Build a Small Game Start to Finish in Godot]] (the original with full juice and export steps).

## 1. Concept mapping

| Godot version | Unity 6 | Unreal 5 |
|---|---|---|
| `Events` autoload (signals) | `static class GameEvents` with C# events | Delegates on the GameMode (or a `UGameInstanceSubsystem`) |
| `Game` autoload (state, score) | `GameManager` MonoBehaviour singleton | `AOrbRushGameMode` |
| `Saves` (`ConfigFile`) | `PlayerPrefs` | `UOrbRushSave : USaveGame` |
| `Audio` (pooled players) | `AudioManager` with pooled `AudioSource`s | `UGameplayStatics::PlaySound2D` (engine pools internally) |
| Player `CharacterBody2D` | `Rigidbody2D` (Dynamic, gravity 0) + `CircleCollider2D` | `APawn` + `USphereComponent` + `UFloatingPawnMovement` |
| Enemy `CharacterBody2D` | `Rigidbody2D` (Kinematic) + trigger collider | `AActor` + `USphereComponent` (overlap) |
| Orb `Area2D` | Trigger `CircleCollider2D` | `AActor` + overlap sphere |
| Groups (`player`, `enemies`) | Tags + layers | Actor tags / class checks |
| `Tween` | Coroutine or DOTween/PrimeTween | Timeline or Tick interpolation |
| `Camera2D` + noise offset | Orthographic `Camera` + Perlin offset (or Cinemachine impulse) | `ACameraActor` + `UCameraShakeBase` |
| HUD `CanvasLayer` | Canvas + TextMeshPro | UMG `UUserWidget` |
| `get_tree().paused` | `Time.timeScale = 0` | `UGameplayStatics::SetGamePaused` |

## 2. Unity 6 build

### Setup
1. Unity Hub → Unity 6.3 LTS → **Universal 2D** template. (6.5 also works; URP either way.)
2. Project Settings → Player → *Active Input Handling*: **Input System Package (New)**. Unity 6 ships project-wide actions (`InputSystem.actions`); in the default asset, use `Player/Move`, and add a `Player/Dash` action (Space, gamepad East button, matching the Godot version's Joy B) and bind `UI/Cancel` to Esc and Start for pause.
3. Tags: `Player`, `Enemy`, `Orb`. Layers: Player, Enemy, Pickup, World. In Physics 2D collision matrix, Enemy collides with nothing except Player; Pickup only with Player.
4. Camera: orthographic, size 360 (1280×720 at 1 unit per pixel) or use 1 unit = 100 px and scale numbers; this guide uses **1 unit = 1 pixel** to match the Godot numbers. Background colour `#0F1021`.
5. Scenes: `Menu`, `Main`; add both to Build Profiles.
6. Main scene: four wall `BoxCollider2D`s around a 1280×720 arena (layer World), `Player`, `Spawner`, `GameManager`, `AudioManager`, `Canvas` (HUD + GameOver panel + Pause panel).

### Scripts

Not run — check before use.

```csharp
// GameEvents.cs  — the event hub (Godot: Events autoload)
using System;
using UnityEngine;

public static class GameEvents
{
    public static event Action<Vector2, int> OrbCollected;   // position, combo after pickup
    public static event Action<Vector2> PlayerDied;
    public static event Action<int> ScoreChanged;
    public static event Action<int> ComboChanged;
    public static event Action<GameState> StateChanged;

    public static void RaiseOrb(Vector2 p, int combo) => OrbCollected?.Invoke(p, combo);
    public static void RaiseDied(Vector2 p) => PlayerDied?.Invoke(p);
    public static void RaiseScore(int s) => ScoreChanged?.Invoke(s);
    public static void RaiseCombo(int c) => ComboChanged?.Invoke(c);
    public static void RaiseState(GameState s) => StateChanged?.Invoke(s);

    // Static events survive scene reloads: clear them when a run starts
    public static void Clear() { OrbCollected = null; PlayerDied = null; ScoreChanged = null; ComboChanged = null; StateChanged = null; }
}

public enum GameState { Menu, Playing, Paused, GameOver }
```

Not run — check before use.

```csharp
// GameManager.cs  (Godot: Game autoload). Execution order: run before other scripts.
using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.SceneManagement;

[DefaultExecutionOrder(-100)]
public class GameManager : MonoBehaviour
{
    public static GameManager Instance { get; private set; }
    const float ComboWindow = 1.5f;
    public GameState State { get; private set; } = GameState.Menu;
    public int Score { get; private set; }
    public int Combo { get; private set; }
    public float Survived { get; private set; }
    float _comboTimer;
    InputAction _pause;

    void Awake()
    {
        Instance = this;
        GameEvents.Clear();
        GameEvents.OrbCollected += OnOrb;
        GameEvents.PlayerDied += OnDied;
        _pause = InputSystem.actions.FindAction("UI/Cancel");
        Time.timeScale = 1f;
    }

    void Start() { Score = 0; Combo = 0; Survived = 0f; SetState(GameState.Playing); GameEvents.RaiseScore(0); GameEvents.RaiseCombo(0); }

    void Update()
    {
        if (_pause != null && _pause.WasPressedThisFrame()) TogglePause();
        if (State == GameState.GameOver && Keyboard.current != null && Keyboard.current.rKey.wasPressedThisFrame) Restart();
        if (State != GameState.Playing) return;
        Survived += Time.deltaTime;
        if (_comboTimer > 0f && (_comboTimer -= Time.deltaTime) <= 0f && Combo > 0)
        { Combo = 0; GameEvents.RaiseCombo(0); }
    }

    void OnOrb(Vector2 _, int __)
    {
        Combo++; _comboTimer = ComboWindow;
        Score += 10 * Combo;
        GameEvents.RaiseScore(Score); GameEvents.RaiseCombo(Combo);
    }

    void OnDied(Vector2 _)
    {
        SaveData.SubmitScore(Score);
        SetState(GameState.GameOver);
    }

    public void TogglePause()
    {
        if (State == GameState.Playing) { Time.timeScale = 0f; SetState(GameState.Paused); }
        else if (State == GameState.Paused) { Time.timeScale = 1f; SetState(GameState.Playing); }
    }

    public void Restart() => SceneManager.LoadScene(SceneManager.GetActiveScene().name);
    public void ToMenu() { Time.timeScale = 1f; SceneManager.LoadScene("Menu"); }

    void SetState(GameState s) { State = s; GameEvents.RaiseState(s); }
}
```

Not run — check before use.

```csharp
// SaveData.cs  (Godot: Saves). PlayerPrefs is fine for a high score and a few settings.
using UnityEngine;

public static class SaveData
{
    public static int HighScore => PlayerPrefs.GetInt("high", 0);
    public static float Shake { get => PlayerPrefs.GetFloat("shake", 1f); set { PlayerPrefs.SetFloat("shake", value); PlayerPrefs.Save(); } }

    public static bool SubmitScore(int s)
    {
        if (s <= HighScore) return false;
        PlayerPrefs.SetInt("high", s);
        PlayerPrefs.Save();
        return true;
    }
}
```

Not run — check before use.

```csharp
// AudioManager.cs
using UnityEngine;

public class AudioManager : MonoBehaviour
{
    [SerializeField] AudioClip pickup, hit, spawn;
    [SerializeField] UnityEngine.Audio.AudioMixerGroup sfxGroup;
    AudioSource[] _voices; int _next;
    public static AudioManager Instance { get; private set; }

    void Awake()
    {
        Instance = this;
        _voices = new AudioSource[10];
        for (int i = 0; i < _voices.Length; i++)
        { _voices[i] = gameObject.AddComponent<AudioSource>(); _voices[i].outputAudioMixerGroup = sfxGroup; _voices[i].playOnAwake = false; }
        GameEvents.OrbCollected += (_, c) => Play(pickup, Mathf.Min(1f + c * 0.06f, 2f));
        GameEvents.PlayerDied += _ => Play(hit, 0.8f);
    }

    public void Play(AudioClip clip, float pitch = 1f, float volume = 1f)
    {
        if (clip == null) return;
        var v = _voices[_next]; _next = (_next + 1) % _voices.Length;
        v.pitch = pitch * Random.Range(0.96f, 1.04f);
        v.PlayOneShot(clip, volume);
    }
    public void PlaySpawn() => Play(spawn, 1f, 0.4f);
}
```

Player: `Rigidbody2D` (Dynamic, Gravity Scale 0, Freeze Rotation Z, Interpolate, Continuous), `CircleCollider2D` radius 12, tag `Player`, child `Visual` (sprite or a circle from Sprite Shape).

Not run — check before use.

```csharp
// PlayerController.cs
using UnityEngine;
using UnityEngine.InputSystem;

[RequireComponent(typeof(Rigidbody2D))]
public class PlayerController : MonoBehaviour
{
    [SerializeField] float maxSpeed = 320f, accel = 2600f, friction = 2200f;
    [SerializeField] float dashSpeed = 750f, dashTime = 0.12f, dashCooldown = 0.8f;
    [SerializeField] Transform visual;
    Rigidbody2D _rb; InputAction _move, _dash;
    float _dashLeft, _dashCd; bool _alive = true;

    void Awake()
    {
        _rb = GetComponent<Rigidbody2D>();
        _move = InputSystem.actions.FindAction("Player/Move");
        _dash = InputSystem.actions.FindAction("Player/Dash");
    }

    void FixedUpdate()
    {
        if (!_alive) return;
        float dt = Time.fixedDeltaTime;
        Vector2 input = Vector2.ClampMagnitude(_move.ReadValue<Vector2>(), 1f);
        Vector2 v = _rb.linearVelocity;                 // Unity 6 name (was .velocity)
        _dashCd = Mathf.Max(_dashCd - dt, 0f);
        if (_dash != null && _dash.WasPressedThisFrame() && _dashCd == 0f && input != Vector2.zero)
        { _dashLeft = dashTime; _dashCd = dashCooldown; v = input.normalized * dashSpeed; }
        if (_dashLeft > 0f) _dashLeft -= dt;
        else if (input != Vector2.zero) v = Vector2.MoveTowards(v, input * maxSpeed, accel * dt);
        else v = Vector2.MoveTowards(v, Vector2.zero, friction * dt);
        _rb.linearVelocity = v;

        float stretch = Mathf.Clamp01(v.magnitude / maxSpeed) * 0.15f;     // squash and stretch
        visual.localScale = new Vector3(1f + stretch, 1f - stretch, 1f);
        if (v.sqrMagnitude > 100f) visual.right = v;                         // face movement
    }

    void OnTriggerEnter2D(Collider2D other)
    {
        if (!_alive || !other.CompareTag("Enemy")) return;
        _alive = false;
        _rb.linearVelocity = Vector2.zero;
        GameEvents.RaiseDied(transform.position);
        StartCoroutine(Shrink());
    }

    System.Collections.IEnumerator Shrink()
    {
        for (float t = 0; t < 0.25f; t += Time.deltaTime)
        { transform.localScale = Vector3.one * (1f - t / 0.25f); yield return null; }
        transform.localScale = Vector3.zero;
    }
}
```

(`WasPressedThisFrame()` inside `FixedUpdate` can miss presses at high frame rates; for the dash, read it in `Update` into a bool and consume it in `FixedUpdate` if it feels unreliable.)

Enemy prefab: `Rigidbody2D` **Kinematic**, `CircleCollider2D` radius 11 **Is Trigger**, tag `Enemy`, child `Visual` (triangle).

Not run — check before use.

```csharp
// Enemy.cs
using System.Collections;
using UnityEngine;

[RequireComponent(typeof(Rigidbody2D))]
public class Enemy : MonoBehaviour
{
    public float speed = 140f;
    [SerializeField] float turnRate = 3f;          // radians per second
    [SerializeField] float spawnGrace = 0.6f;
    [SerializeField] Transform visual;
    Rigidbody2D _rb; Collider2D _col; Transform _target; Vector2 _dir = Vector2.right;

    void Awake() { _rb = GetComponent<Rigidbody2D>(); _col = GetComponent<Collider2D>(); }

    IEnumerator Start()
    {
        _target = GameObject.FindWithTag("Player")?.transform;
        _col.enabled = false;
        for (float t = 0; t < spawnGrace; t += Time.deltaTime)
        { float k = t / spawnGrace; transform.localScale = Vector3.one * EaseOutBack(k); yield return null; }
        transform.localScale = Vector3.one;
        _col.enabled = true;
    }

    void FixedUpdate()
    {
        if (_target == null || GameManager.Instance.State != GameState.Playing) return;
        Vector2 desired = ((Vector2)_target.position - _rb.position).normalized;
        float cur = Mathf.Atan2(_dir.y, _dir.x), want = Mathf.Atan2(desired.y, desired.x);
        float a = Mathf.MoveTowardsAngle(cur * Mathf.Rad2Deg, want * Mathf.Rad2Deg, turnRate * Mathf.Rad2Deg * Time.fixedDeltaTime) * Mathf.Deg2Rad;
        _dir = new Vector2(Mathf.Cos(a), Mathf.Sin(a));
        _rb.MovePosition(_rb.position + _dir * speed * Time.fixedDeltaTime);
        visual.right = _dir;
    }

    static float EaseOutBack(float x) { const float c1 = 1.70158f, c3 = c1 + 1f; return 1f + c3 * Mathf.Pow(x - 1f, 3) + c1 * Mathf.Pow(x - 1f, 2); }
}
```

Orb prefab: `CircleCollider2D` radius 10 Is Trigger, tag `Orb`, child `Visual`, child `ParticleSystem` "Burst" (Play On Awake off, one burst).

Not run — check before use.

```csharp
// Orb.cs
using UnityEngine;

public class Orb : MonoBehaviour
{
    [SerializeField] Transform visual;
    [SerializeField] ParticleSystem burst;
    float _t; bool _taken;

    void Awake() => _t = Random.value * Mathf.PI * 2f;

    void Update()
    {
        _t += Time.deltaTime * 4f;
        if (!_taken) visual.localScale = Vector3.one * (1f + Mathf.Sin(_t) * 0.12f);
    }

    void OnTriggerEnter2D(Collider2D other)
    {
        if (_taken || !other.CompareTag("Player")) return;
        _taken = true;
        GameEvents.RaiseOrb(transform.position, GameManager.Instance.Combo + 1);
        visual.gameObject.SetActive(false);
        burst.Play();
        Destroy(gameObject, burst.main.duration + burst.main.startLifetime.constantMax);
    }
}
```

Not run — check before use.

```csharp
// Spawner.cs
using UnityEngine;

public class Spawner : MonoBehaviour
{
    [SerializeField] Enemy enemyPrefab;
    [SerializeField] Orb orbPrefab;
    [SerializeField] Rect arena = new Rect(-600, -320, 1200, 640);   // centred camera
    [SerializeField] float startInterval = 2f, minInterval = 0.4f, rampSeconds = 90f;
    [SerializeField] int maxOrbs = 3;
    float _enemyTimer = 1f; Transform _player;

    void Start() => _player = GameObject.FindWithTag("Player").transform;

    void FixedUpdate()
    {
        var gm = GameManager.Instance;
        if (gm.State != GameState.Playing) return;
        float k = Mathf.Clamp01(gm.Survived / rampSeconds);
        if ((_enemyTimer -= Time.fixedDeltaTime) <= 0f)
        {
            _enemyTimer = Mathf.Lerp(startInterval, minInterval, k * k);
            var e = Instantiate(enemyPrefab, RandomPoint(220f), Quaternion.identity, transform);
            e.speed *= 1f + Mathf.Floor(gm.Survived / 20f) * 0.1f;
            AudioManager.Instance.PlaySpawn();
        }
        if (FindObjectsByType<Orb>(FindObjectsSortMode.None).Length < maxOrbs)
            Instantiate(orbPrefab, RandomPoint(120f), Quaternion.identity, transform);
    }

    Vector2 RandomPoint(float minDist)
    {
        for (int i = 0; i < 20; i++)
        {
            var p = new Vector2(Random.Range(arena.xMin, arena.xMax), Random.Range(arena.yMin, arena.yMax));
            if (Vector2.Distance(p, _player.position) > minDist) return p;
        }
        return arena.center;
    }
}
```

(`FindObjectsByType` every physics tick is fine for 3 orbs; keep a counter if it grows.)

Not run — check before use.

```csharp
// ShakeCamera.cs  (on the orthographic Main Camera; keep its base position at (0,0,-10))
using UnityEngine;

public class ShakeCamera : MonoBehaviour
{
    [SerializeField] float maxOffset = 18f, decay = 1.6f;
    float _trauma, _t; Vector3 _base;

    void Awake()
    {
        _base = transform.localPosition;
        GameEvents.OrbCollected += (_, c) => AddTrauma(0.08f + Mathf.Min(c, 10) * 0.01f);
        GameEvents.PlayerDied += _ => AddTrauma(0.7f);
    }

    public void AddTrauma(float a) => _trauma = Mathf.Min(_trauma + a * SaveData.Shake, 1f);

    void LateUpdate()
    {
        _t += Time.unscaledDeltaTime * 20f;
        _trauma = Mathf.Max(_trauma - decay * Time.unscaledDeltaTime, 0f);
        float s = _trauma * _trauma;
        float x = (Mathf.PerlinNoise(_t, 0f) * 2f - 1f) * maxOffset * s;
        float y = (Mathf.PerlinNoise(0f, _t) * 2f - 1f) * maxOffset * s;
        transform.localPosition = _base + new Vector3(x, y, 0f);
    }
}
```

Not run — check before use.

```csharp
// Hud.cs  (Canvas: Score, Combo, Best TMP texts; GameOver panel with Final text, Retry and Menu buttons; Pause panel with Resume)
using TMPro;
using UnityEngine;
using UnityEngine.UI;

public class Hud : MonoBehaviour
{
    [SerializeField] TMP_Text score, combo, best, final;
    [SerializeField] GameObject gameOverPanel, pausePanel;
    [SerializeField] Button retry, menu, resume;

    void Awake()
    {
        GameEvents.ScoreChanged += s => { score.text = s.ToString(); Pop(score.transform); };
        GameEvents.ComboChanged += c => { combo.gameObject.SetActive(c > 1); combo.text = $"x{c}"; if (c > 1) Pop(combo.transform); };
        GameEvents.StateChanged += OnState;
        retry.onClick.AddListener(() => GameManager.Instance.Restart());
        menu.onClick.AddListener(() => GameManager.Instance.ToMenu());
        resume.onClick.AddListener(() => GameManager.Instance.TogglePause());
        best.text = $"Best {SaveData.HighScore}";
        gameOverPanel.SetActive(false); pausePanel.SetActive(false);
    }

    void OnState(GameState s)
    {
        pausePanel.SetActive(s == GameState.Paused);
        if (s == GameState.Paused) resume.Select();
        if (s != GameState.GameOver) return;
        var gm = GameManager.Instance;
        bool isBest = gm.Score >= SaveData.HighScore && gm.Score > 0;
        final.text = (isBest ? "NEW BEST! " : "") + $"Score {gm.Score}   Time {gm.Survived:0.0}s";
        best.text = $"Best {SaveData.HighScore}";
        gameOverPanel.SetActive(true);
        retry.Select();                          // controller focus
    }

    void Pop(Transform t) { StopAllCoroutines(); StartCoroutine(PopRoutine(t)); }
    System.Collections.IEnumerator PopRoutine(Transform t)
    {
        for (float x = 0; x < 0.15f; x += Time.unscaledDeltaTime)
        { t.localScale = Vector3.one * Mathf.Lerp(1.35f, 1f, x / 0.15f); yield return null; }
        t.localScale = Vector3.one;
    }
}
```

Menu scene: a Canvas with Play (`SceneManager.LoadScene("Main")`), a shake `Slider` bound to `SaveData.Shake`, and Quit hidden on Web (`Application.platform == RuntimePlatform.WebGLPlayer`). Needs an `EventSystem` with `InputSystemUIInputModule`.

Build: File → Build Profiles → **Web** (Unity 6 name for WebGL) with Brotli or Gzip compression; on itch.io tick "SharedArrayBuffer" only if you enabled threads, and set compression *Decompression Fallback* on if the host can't send the right headers (**unverified** best setting for itch). Windows build via the Windows profile. Unity Personal is free under $200K revenue/funding ([[Unity 6 Crash Course]]).

## 3. Unreal Engine 5 build

### Setup
1. Epic Launcher → UE 5.7 or 5.8 → **Games → Blank**, **C++**, no starter content. Project name `OrbRush`.
2. `OrbRush.Build.cs`: add `"EnhancedInput"`, `"UMG"` to `PublicDependencyModuleNames`.
3. Level: a flat plane at Z=0 sized 1200×640 units, four blocking cubes as walls, a `CameraActor` above looking straight down (rotation pitch -90), tag it `ArenaCam`, set *Projection Mode: Orthographic* with *Ortho Width* 1300 for a flat look.
4. Input: create `IA_Move` (Axis2D), `IA_Dash` (Digital), `IA_Pause` (Digital) and `IMC_OrbRush` mapping WASD (with Swizzle/Negate modifiers) and the gamepad left stick, Space/Face Button Right, Esc/Special Right.
5. Blueprints from the C++ classes (to assign meshes, materials, sounds): `BP_Player`, `BP_Enemy` (cone mesh), `BP_Orb` (sphere with emissive material above 1.0 for bloom), `BP_OrbShake` (CameraShake with Perlin pattern), `WBP_HUD` (parent `UOrbRushHUD`), `BP_GameMode` (set Default Pawn = `BP_Player`, assign classes). World Settings → GameMode Override → `BP_GameMode`.

### Code

Not run — check before use.

```cpp
// OrbRushGameMode.h
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "GameFramework/SaveGame.h"
#include "Blueprint/UserWidget.h"
#include "OrbRushGameMode.generated.h"

class USoundBase;
class UCameraShakeBase;

UENUM(BlueprintType)
enum class EOrbState : uint8 { Playing, Paused, GameOver };

UCLASS()
class UOrbRushSave : public USaveGame
{
    GENERATED_BODY()
public:
    UPROPERTY() int32 HighScore = 0;
};

UCLASS(Abstract)
class UOrbRushHUD : public UUserWidget
{
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintImplementableEvent) void OnScoreChanged(int32 Score, int32 Combo);
    UFUNCTION(BlueprintImplementableEvent) void OnGameOver(int32 Score, int32 Best, float Seconds, bool bNewBest);
    UFUNCTION(BlueprintImplementableEvent) void OnPauseChanged(bool bPaused);
};

UCLASS()
class AOrbRushGameMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AOrbRushGameMode();
    virtual void BeginPlay() override;
    virtual void Tick(float DeltaSeconds) override;

    void OrbCollected(FVector Where);
    void PlayerDied(FVector Where);
    UFUNCTION(BlueprintCallable) void TogglePause();
    UFUNCTION(BlueprintCallable) void Restart();

    EOrbState State = EOrbState::Playing;
    int32 Score = 0, Combo = 0;
    float Survived = 0.f;

protected:
    UPROPERTY(EditDefaultsOnly) TSubclassOf<AActor> EnemyClass;
    UPROPERTY(EditDefaultsOnly) TSubclassOf<AActor> OrbClass;
    UPROPERTY(EditDefaultsOnly) TSubclassOf<UOrbRushHUD> HUDClass;
    UPROPERTY(EditDefaultsOnly) TSubclassOf<UCameraShakeBase> ShakeClass;
    UPROPERTY(EditDefaultsOnly) USoundBase* PickupSound = nullptr;
    UPROPERTY(EditDefaultsOnly) USoundBase* HitSound = nullptr;
    UPROPERTY(EditDefaultsOnly) FVector2D ArenaHalfSize = FVector2D(600.f, 320.f);
    UPROPERTY(EditDefaultsOnly) float StartInterval = 2.f, MinInterval = 0.4f, RampSeconds = 90.f;
    UPROPERTY(EditDefaultsOnly) int32 MaxOrbs = 3;

private:
    UPROPERTY() UOrbRushHUD* HUD = nullptr;
    UPROPERTY() UOrbRushSave* Save = nullptr;
    float EnemyTimer = 1.f, ComboTimer = 0.f;
    int32 LiveOrbs = 0;
    FVector RandomPoint(float MinDist) const;
    void Shake(float Scale);
public:
    void OrbRemoved() { LiveOrbs = FMath::Max(0, LiveOrbs - 1); }
};
```

Not run — check before use.

```cpp
// OrbRushGameMode.cpp
#include "OrbRushGameMode.h"
#include "Kismet/GameplayStatics.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraShakeBase.h"
#include "OrbEnemy.h"

static const FString SlotName = TEXT("OrbRush");

AOrbRushGameMode::AOrbRushGameMode() { PrimaryActorTick.bCanEverTick = true; PrimaryActorTick.bTickEvenWhenPaused = false; }

void AOrbRushGameMode::BeginPlay()
{
    Super::BeginPlay();
    Save = Cast<UOrbRushSave>(UGameplayStatics::LoadGameFromSlot(SlotName, 0));
    if (!Save) Save = Cast<UOrbRushSave>(UGameplayStatics::CreateSaveGameObject(UOrbRushSave::StaticClass()));

    APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0);
    TArray<AActor*> Cams;
    UGameplayStatics::GetAllActorsWithTag(this, TEXT("ArenaCam"), Cams);
    if (PC && Cams.Num() > 0) PC->SetViewTarget(Cams[0]);
    if (PC && HUDClass)
    {
        HUD = CreateWidget<UOrbRushHUD>(PC, HUDClass);
        HUD->AddToViewport();
        HUD->OnScoreChanged(0, 0);
    }
}

void AOrbRushGameMode::Tick(float Dt)
{
    Super::Tick(Dt);
    if (State != EOrbState::Playing) return;
    Survived += Dt;
    if (ComboTimer > 0.f && (ComboTimer -= Dt) <= 0.f && Combo > 0) { Combo = 0; if (HUD) HUD->OnScoreChanged(Score, Combo); }

    const float K = FMath::Clamp(Survived / RampSeconds, 0.f, 1.f);
    if ((EnemyTimer -= Dt) <= 0.f && EnemyClass)
    {
        EnemyTimer = FMath::Lerp(StartInterval, MinInterval, K * K);
        FActorSpawnParameters P; P.SpawnCollisionHandlingOverride = ESpawnActorCollisionHandlingMethod::AlwaysSpawn;
        if (AOrbEnemy* E = GetWorld()->SpawnActor<AOrbEnemy>(EnemyClass, RandomPoint(220.f), FRotator::ZeroRotator, P))
            E->Speed *= 1.f + FMath::FloorToFloat(Survived / 20.f) * 0.1f;
    }
    while (LiveOrbs < MaxOrbs && OrbClass)
    {
        if (GetWorld()->SpawnActor<AActor>(OrbClass, RandomPoint(120.f), FRotator::ZeroRotator)) ++LiveOrbs; else break;
    }
}

FVector AOrbRushGameMode::RandomPoint(float MinDist) const
{
    const APawn* Player = UGameplayStatics::GetPlayerPawn(this, 0);
    for (int32 i = 0; i < 20; ++i)
    {
        FVector P(FMath::FRandRange(-ArenaHalfSize.X, ArenaHalfSize.X), FMath::FRandRange(-ArenaHalfSize.Y, ArenaHalfSize.Y), 50.f);
        if (!Player || FVector::Dist2D(P, Player->GetActorLocation()) > MinDist) return P;
    }
    return FVector(0, 0, 50.f);
}

void AOrbRushGameMode::OrbCollected(FVector Where)
{
    ++Combo; ComboTimer = 1.5f; Score += 10 * Combo; OrbRemoved();
    if (PickupSound) UGameplayStatics::PlaySound2D(this, PickupSound, 1.f, FMath::Min(1.f + Combo * 0.06f, 2.f));
    Shake(0.08f + FMath::Min(Combo, 10) * 0.01f);
    if (HUD) HUD->OnScoreChanged(Score, Combo);
}

void AOrbRushGameMode::PlayerDied(FVector Where)
{
    if (State == EOrbState::GameOver) return;
    State = EOrbState::GameOver;
    if (HitSound) UGameplayStatics::PlaySound2D(this, HitSound, 1.f, 0.8f);
    Shake(0.7f);
    const bool bNewBest = Score > Save->HighScore;
    if (bNewBest) { Save->HighScore = Score; UGameplayStatics::SaveGameToSlot(Save, SlotName, 0); }
    if (HUD) HUD->OnGameOver(Score, Save->HighScore, Survived, bNewBest);
}

void AOrbRushGameMode::Shake(float Scale)
{
    if (APlayerController* PC = UGameplayStatics::GetPlayerController(this, 0))
        if (ShakeClass) PC->ClientStartCameraShake(ShakeClass, Scale);   // multiply by a settings slider
}

void AOrbRushGameMode::TogglePause()
{
    if (State == EOrbState::GameOver) return;
    const bool bPause = State == EOrbState::Playing;
    State = bPause ? EOrbState::Paused : EOrbState::Playing;
    UGameplayStatics::SetGamePaused(this, bPause);
    if (HUD) HUD->OnPauseChanged(bPause);
}

void AOrbRushGameMode::Restart() { UGameplayStatics::OpenLevel(this, FName(*UGameplayStatics::GetCurrentLevelName(this))); }
```

Not run — check before use.

```cpp
// OrbPlayer.h / .cpp  (pawn: sphere root, mesh, floating movement on a plane)
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "InputActionValue.h"
#include "OrbPlayer.generated.h"

class USphereComponent; class UFloatingPawnMovement; class UInputAction; class UInputMappingContext;

UCLASS()
class AOrbPlayer : public APawn
{
    GENERATED_BODY()
public:
    AOrbPlayer();
    virtual void BeginPlay() override;
    virtual void Tick(float Dt) override;
    virtual void SetupPlayerInputComponent(UInputComponent* PIC) override;
    void Die();
protected:
    UPROPERTY(VisibleAnywhere) USphereComponent* Sphere;
    UPROPERTY(VisibleAnywhere) UStaticMeshComponent* Visual;
    UPROPERTY(VisibleAnywhere) UFloatingPawnMovement* Movement;
    UPROPERTY(EditDefaultsOnly) UInputMappingContext* Mapping;
    UPROPERTY(EditDefaultsOnly) UInputAction* MoveAction;
    UPROPERTY(EditDefaultsOnly) UInputAction* DashAction;
    UPROPERTY(EditDefaultsOnly) UInputAction* PauseAction;
    UPROPERTY(EditDefaultsOnly) float DashSpeed = 750.f, DashTime = 0.12f, DashCooldown = 0.8f;
private:
    FVector2D MoveInput = FVector2D::ZeroVector;
    float DashLeft = 0.f, DashCd = 0.f; bool bAlive = true;
    void OnMove(const FInputActionValue& V) { MoveInput = V.Get<FVector2D>(); }
    void OnMoveEnd(const FInputActionValue&) { MoveInput = FVector2D::ZeroVector; }
    void OnDash(const FInputActionValue&);
    void OnPause(const FInputActionValue&);
};
```

Not run — check before use.

```cpp
// OrbPlayer.cpp
#include "OrbPlayer.h"
#include "OrbRushGameMode.h"
#include "Components/SphereComponent.h"
#include "GameFramework/FloatingPawnMovement.h"
#include "EnhancedInputComponent.h"
#include "EnhancedInputSubsystems.h"

AOrbPlayer::AOrbPlayer()
{
    PrimaryActorTick.bCanEverTick = true;
    Sphere = CreateDefaultSubobject<USphereComponent>(TEXT("Sphere"));
    Sphere->InitSphereRadius(12.f);
    Sphere->SetCollisionProfileName(TEXT("Pawn"));
    Sphere->SetGenerateOverlapEvents(true);
    RootComponent = Sphere;
    Visual = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Visual"));
    Visual->SetupAttachment(Sphere);
    Visual->SetCollisionEnabled(ECollisionEnabled::NoCollision);
    Movement = CreateDefaultSubobject<UFloatingPawnMovement>(TEXT("Movement"));
    Movement->MaxSpeed = 320.f; Movement->Acceleration = 2600.f; Movement->Deceleration = 2200.f;
    Movement->SetPlaneConstraintEnabled(true);
    Movement->SetPlaneConstraintNormal(FVector::UpVector);
    AutoPossessPlayer = EAutoReceiveInput::Player0;
}

void AOrbPlayer::BeginPlay()
{
    Super::BeginPlay();
    if (APlayerController* PC = Cast<APlayerController>(GetController()))
        if (auto* Sub = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer()))
            Sub->AddMappingContext(Mapping, 0);
}

void AOrbPlayer::SetupPlayerInputComponent(UInputComponent* PIC)
{
    Super::SetupPlayerInputComponent(PIC);
    auto* EIC = CastChecked<UEnhancedInputComponent>(PIC);
    EIC->BindAction(MoveAction, ETriggerEvent::Triggered, this, &AOrbPlayer::OnMove);
    EIC->BindAction(MoveAction, ETriggerEvent::Completed, this, &AOrbPlayer::OnMoveEnd);
    EIC->BindAction(DashAction, ETriggerEvent::Started, this, &AOrbPlayer::OnDash);
    EIC->BindAction(PauseAction, ETriggerEvent::Started, this, &AOrbPlayer::OnPause)->bExecuteWhenPaused = true;
}

void AOrbPlayer::Tick(float Dt)
{
    Super::Tick(Dt);
    if (!bAlive) return;
    DashCd = FMath::Max(DashCd - Dt, 0.f);
    const FVector Dir(MoveInput.Y, MoveInput.X, 0.f);    // camera looks down -Z: forward = +X
    if (DashLeft > 0.f) { DashLeft -= Dt; }
    else AddMovementInput(Dir.GetClampedToMaxSize(1.f));
    const float Stretch = FMath::Clamp(GetVelocity().Size() / Movement->MaxSpeed, 0.f, 1.f) * 0.15f;
    Visual->SetRelativeScale3D(FVector(1.f + Stretch, 1.f - Stretch, 1.f));
    if (GetVelocity().SizeSquared() > 100.f) Visual->SetWorldRotation(GetVelocity().Rotation());
}

void AOrbPlayer::OnDash(const FInputActionValue&)
{
    if (DashCd > 0.f || MoveInput.IsNearlyZero()) return;
    DashLeft = DashTime; DashCd = DashCooldown;
    Movement->Velocity = FVector(MoveInput.Y, MoveInput.X, 0.f).GetSafeNormal() * DashSpeed;
}

void AOrbPlayer::OnPause(const FInputActionValue&)
{
    if (auto* GM = GetWorld()->GetAuthGameMode<AOrbRushGameMode>()) GM->TogglePause();
}

void AOrbPlayer::Die()
{
    if (!bAlive) return;
    bAlive = false;
    Movement->StopMovementImmediately();
    SetActorScale3D(FVector(0.01f));
    if (auto* GM = GetWorld()->GetAuthGameMode<AOrbRushGameMode>()) GM->PlayerDied(GetActorLocation());
}
```

(`FloatingPawnMovement` caps speed at `MaxSpeed`, so the dash may be clamped; if so, raise `MaxSpeed` during the dash and restore it after. The pickup/die overlap lives on the enemy and orb, below.)

Not run — check before use.

```cpp
// OrbEnemy.h / .cpp and OrbPickup.h / .cpp (shown together for brevity; split into files)
#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "OrbEnemy.generated.h"
class USphereComponent;

UCLASS()
class AOrbEnemy : public AActor
{
    GENERATED_BODY()
public:
    AOrbEnemy();
    virtual void BeginPlay() override;
    virtual void Tick(float Dt) override;
    UPROPERTY(EditAnywhere) float Speed = 140.f;
    UPROPERTY(EditAnywhere) float TurnRate = 3.f;      // radians/s
    UPROPERTY(EditAnywhere) float SpawnGrace = 0.6f;
protected:
    UPROPERTY(VisibleAnywhere) USphereComponent* Sphere;
    UPROPERTY(VisibleAnywhere) UStaticMeshComponent* Visual;
    UFUNCTION() void OnOverlap(UPrimitiveComponent* Comp, AActor* Other, UPrimitiveComponent* OtherComp, int32 Index, bool bSweep, const FHitResult& Hit);
private:
    FVector Dir = FVector::ForwardVector; float Age = 0.f;
};

// ---- OrbEnemy.cpp ----
#include "OrbEnemy.h"
#include "OrbPlayer.h"
#include "OrbRushGameMode.h"
#include "Components/SphereComponent.h"
#include "Kismet/GameplayStatics.h"

AOrbEnemy::AOrbEnemy()
{
    PrimaryActorTick.bCanEverTick = true;
    Sphere = CreateDefaultSubobject<USphereComponent>(TEXT("Sphere"));
    Sphere->InitSphereRadius(11.f);
    Sphere->SetCollisionProfileName(TEXT("OverlapAllDynamic"));
    RootComponent = Sphere;
    Visual = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Visual"));
    Visual->SetupAttachment(Sphere);
    Visual->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}

void AOrbEnemy::BeginPlay()
{
    Super::BeginPlay();
    Sphere->SetGenerateOverlapEvents(false);                // harmless during the grace period
    Sphere->OnComponentBeginOverlap.AddDynamic(this, &AOrbEnemy::OnOverlap);
    SetActorScale3D(FVector(0.01f));
}

void AOrbEnemy::Tick(float Dt)
{
    Super::Tick(Dt);
    Age += Dt;
    if (Age < SpawnGrace) { SetActorScale3D(FVector(FMath::InterpEaseOut(0.01f, 1.f, Age / SpawnGrace, 2.f))); return; }
    if (!Sphere->GetGenerateOverlapEvents()) { SetActorScale3D(FVector(1.f)); Sphere->SetGenerateOverlapEvents(true); Sphere->UpdateOverlaps(); }

    auto* GM = GetWorld()->GetAuthGameMode<AOrbRushGameMode>();
    APawn* Player = UGameplayStatics::GetPlayerPawn(this, 0);
    if (!GM || !Player || GM->State != EOrbState::Playing) return;
    const FVector Desired = (Player->GetActorLocation() - GetActorLocation()).GetSafeNormal2D();
    const float Cur = FMath::Atan2(Dir.Y, Dir.X), Want = FMath::Atan2(Desired.Y, Desired.X);
    const float Delta = FMath::FindDeltaAngleRadians(Cur, Want);
    const float A = Cur + FMath::Clamp(Delta, -TurnRate * Dt, TurnRate * Dt);
    Dir = FVector(FMath::Cos(A), FMath::Sin(A), 0.f);
    AddActorWorldOffset(Dir * Speed * Dt);
    SetActorRotation(Dir.Rotation());
}

void AOrbEnemy::OnOverlap(UPrimitiveComponent*, AActor* Other, UPrimitiveComponent*, int32, bool, const FHitResult&)
{
    if (AOrbPlayer* P = Cast<AOrbPlayer>(Other)) P->Die();
}

// ---- OrbPickup: same shape as AOrbEnemy without Tick movement; its OnOverlap does: ----
// if (Cast<AOrbPlayer>(Other)) { GM->OrbCollected(GetActorLocation()); Destroy(); }
// plus a gentle scale pulse in Tick: SetActorScale3D(FVector(1.f + FMath::Sin(Time * 4.f) * 0.12f));
```

HUD (`WBP_HUD`, parent `UOrbRushHUD`): Text blocks for score, combo, best; a Game Over panel with Retry (calls GameMode `Restart`) and a Pause panel. Implement the three events in the widget's Event Graph to set texts and play a "pop" UMG animation. For controller focus, call *Set User Focus* / *Set Keyboard Focus* on Retry when Game Over shows.

Packaging: Platforms → Windows → Shipping → Package Project. Unreal has **no official web (HTML5) export** since UE 4.24; for a browser demo you'd need a third-party solution or Pixel Streaming (server-side). Royalty: 5% above $1M lifetime gross per product ([[Unreal Engine 5 Overview]]).

## 4. Comparison from building it

| | Godot 4.6/4.7 | Unity 6 | Unreal 5.7/5.8 |
|---|---|---|---|
| Files of code | ~12 GDScript | ~10 C# | ~8 C++ (h + cpp pairs) + Blueprints for assets/UI |
| Setup before first movement | Minutes | ~15–30 min (template, input, layers) | ~30–60 min (C++ project, build, input assets) |
| Iteration | Instant (no compile) | Domain reload on script change (Enter Play Mode Options can skip it) | Live Coding for .cpp changes; header changes need editor restart |
| 2D support | Native 2D | Native 2D (URP 2D, sprites, tilemaps) | Faked with 3D + ortho camera (Paper2D is legacy) |
| Web export | Yes | Yes ("Web" build profile) | No official option |
| Rough build size (empty-ish game, **unverified**) | Web ~10 MB compressed; Windows ~70–100 MB | Web ~5–15 MB; Windows ~60–100 MB | Windows Shipping ~150–300 MB |
| Cost | Free, MIT | Free under $200K (Personal) | 5% above $1M |
| What it teaches | Scene composition, signals | Components, prefabs, Input System, C# events | Gameplay framework (GameMode, Pawn, Controller), UPROPERTY/UFUNCTION, delegates |

Biggest surprises when porting from Godot:
- **Unity**: static events survive scene reloads (clear them), `Time.timeScale = 0` stops `FixedUpdate` and scaled coroutines (use unscaled time for UI), and `linearVelocity` replaced `velocity` in Unity 6.
- **Unreal**: everything needs a reflection macro to be visible to Blueprints or GC; overlaps need both components to generate overlap events with compatible collision responses; UI is best done in Blueprint (UMG) even in a C++ project.

## Worked example

**Goal:** port the **Daily Run** mode from the Godot walkthrough ([[Build a Small Game Start to Finish in Godot]], worked example) to both builds, because it exposes one real difference between engines: how each one does seeded random numbers. Everyone playing on the same UTC date must get the same orb and enemy positions.

**The trap in both engines:** the global random API (`UnityEngine.Random`, `FMath::RandRange`) is shared with everything else — particles, audio pitch variation, third-party code — so a seed set at run start gets consumed in a different order every run. Gameplay randomness needs its **own generator instance**.

### Unity: a dedicated `System.Random`

`UnityEngine.Random.InitState(seed)` exists, but any other script calling `Random.Range` shifts the sequence. Use a private `System.Random` (or `Unity.Mathematics.Random`, a struct with `NextFloat(min, max)`).

Not run — check before use.

```csharp
// DailySeed.cs - gameplay RNG owned by the run
using System;
using System.Security.Cryptography;
using System.Text;

public static class DailySeed
{
    public static bool IsDaily;
    public static System.Random Rng = new();

    public static void StartDaily()
    {
        IsDaily = true;
        string date = DateTime.UtcNow.ToString("yyyy-MM-dd");          // UTC so every timezone agrees
        Rng = new System.Random(StableHash("orb_rush_daily_" + date));
    }

    public static void StartNormal()
    {
        IsDaily = false;
        Rng = new System.Random();
    }

    // string.GetHashCode() is randomised per process in .NET Core and not guaranteed stable in Mono: never use it for seeds.
    static int StableHash(string s)
    {
        using var sha = SHA256.Create();
        byte[] h = sha.ComputeHash(Encoding.UTF8.GetBytes(s));
        return BitConverter.ToInt32(h, 0);
    }

    public static float Range(float min, float max) => (float)(min + Rng.NextDouble() * (max - min));
}
```

Then, in `Spawner.cs`, replace every gameplay `Random.Range(a, b)` with `DailySeed.Range(a, b)` and draw a **fixed number of candidates** per spawn point (see the Godot version) so the player's position does not change how many numbers are consumed. Leave cosmetic `Random.Range` calls (shake, pitch) alone. Daily best scores: `PlayerPrefs.SetInt("daily_" + date, score)`; PlayerPrefs on Windows lives in the registry, so prune old keys or switch to a JSON file if you keep many ([[Save Systems and Settings Menus]]).

### Unreal: an `FRandomStream` member

Unreal's answer is `FRandomStream`, a small seeded generator you own. Put it on the GameMode (server-side brain in this port).

Not run — check before use.

```cpp
// OrbRushGameMode.h (additions)
public:
    UPROPERTY(BlueprintReadOnly, Category="Orb Rush") bool bDaily = false;
    UFUNCTION(BlueprintCallable, Category="Orb Rush") void StartDaily();
    FVector RandomArenaPoint(const FVector& AvoidLocation, float MinDist);
private:
    FRandomStream GameplayRng;

// OrbRushGameMode.cpp (additions)
#include "Misc/DateTime.h"

void AOrbRushGameMode::StartDaily()
{
    bDaily = true;
    const FString Date = FDateTime::UtcNow().ToString(TEXT("%Y-%m-%d"));
    const uint32 Seed = GetTypeHash(FString(TEXT("orb_rush_daily_")) + Date);   // stable for a given engine version, **unverified** across versions
    GameplayRng.Initialize(static_cast<int32>(Seed));
}

FVector AOrbRushGameMode::RandomArenaPoint(const FVector& AvoidLocation, float MinDist)
{
    FVector Best = FVector::ZeroVector;
    float BestDist = -1.f;
    for (int32 i = 0; i < 8; ++i)                                  // always 8 candidates: same draws every time
    {
        const FVector P(GameplayRng.FRandRange(-600.f, 600.f), GameplayRng.FRandRange(-320.f, 320.f), 0.f);
        const float D = FVector::Dist2D(P, AvoidLocation);
        if (BestDist < MinDist && D > BestDist) { Best = P; BestDist = D; }
    }
    return Best;
}
```

If you need a seed that is stable across engine upgrades too, hash the date yourself (for example FNV-1a over the UTF-8 bytes) instead of `GetTypeHash`, because engine hash functions are allowed to change. Save daily bests in `UOrbRushSave` as a `TMap<FString, int32>` and trim to 14 entries on save.

**Check it works (both engines):** start two daily runs and stand still; the first five orbs and enemies appear at the same positions. Start a normal run; they differ. Then call the cosmetic random API somewhere new (an extra particle burst) and confirm the daily layout is still identical — that proves gameplay and cosmetic randomness are separated.


## What great looks like (cross-engine parity checklist)

A port is "the same game" only if a player can't tell the rules apart. Check each item in every build:

| Behaviour | How to verify | Tolerance |
|---|---|---|
| Player top speed and acceleration | Record time to cross the arena from standstill | ±5% |
| Chaser speed curve and turn rate | Log speed at 0, 30, 60, 120 s | Identical values (same formula) |
| Spawn interval curve | Log interval at 0, 30, 60, 90 s | Identical |
| Minimum spawn distance and telegraph time | Visual check + log | Identical |
| Combo window and scoring | Collect 3 orbs quickly | Scores 10, 30, 60 in every engine |
| Hit-stop, shake strength, death delay | Side-by-side recording at 60 fps | Within 1–2 frames |
| Pause, restart, high-score save | Manual test | Same flow and persistence |
| Daily seed (if implemented) | Same date → same first 10 spawn positions | Identical (requires the same RNG algorithm, see worked example) |

Keep the tuning numbers in one shared table (a JSON file read by all three builds, or the tuning table in [[Build a Small Game Start to Finish in Godot]] section 14) so they can't drift.

## Unity 6.6 notes for this port

- New Unity 6.6 projects skip domain reload when entering Play Mode, so `GameManager.Instance` and the static `GameEvents` keep values between Play sessions. Add a `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]` reset that clears static events and the instance ([[Unity 6 Crash Course]] section on Enter Play Mode).
- The pause flow in this port sets `Time.timeScale` directly; for anything bigger, move it into the `GameFlow` state machine from [[Unity 6 Crash Course]].
- If you target the web, 6.6's WebGPU backend is production-ready but WebGL 2 stays the default and fallback; Orb Rush needs nothing beyond WebGL 2.

## Second worked example: Orb Rush as a Roblox experience

**Goal:** the same design on Roblox, as a multiplayer arena where each player collects orbs and dodges chasers in their own lane (or a shared arena). Roblox changes three things: the **server must own** score, orbs and enemies (clients can be exploited), the **camera and controls** come from Roblox's defaults (top-down needs a custom camera), and **persistence** uses DataStores with session locking. Roblox foundations: [[Your First Roblox Game in a Weekend]], [[Client-Server Architecture and Remote Security]], [[DataStores, Session Locking and ProfileStore]].

| Godot piece | Roblox equivalent | Authority |
|---|---|---|
| `Game` autoload (score, combo) | `ScoreService` ModuleScript on the server, leaderstats for display | Server |
| Orb `Area2D` | Part with a server-side `Touched` check plus distance validation | Server |
| Enemy chase | Server loop moving NPC parts with a capped turn rate (or Humanoids for 3D characters) | Server |
| Spawner curve | Same formula in a server script | Server |
| HUD and juice | LocalScript UI, client-side tweens, sounds and camera shake fired by a RemoteEvent | Client (visual only) |
| High score | ProfileStore/DataStore with session locking | Server |

Not run — check before use (Luau, `--!strict`, server Script).

```lua
--!strict
-- OrbService.server.lua: server-owned orbs, combo scoring and validation
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local ORB_POINTS, COMBO_WINDOW, MAX_PICKUP_DIST = 10, 1.5, 8
local feedback = Instance.new("RemoteEvent")
feedback.Name = "OrbFeedback"                  -- server → client: play juice (sound pitch, popup)
feedback.Parent = ReplicatedStorage

type PlayerState = { score: number, combo: number, lastPickup: number }
local state: { [Player]: PlayerState } = {}

Players.PlayerAdded:Connect(function(p)
	state[p] = { score = 0, combo = 0, lastPickup = 0 }
	local ls = Instance.new("Folder"); ls.Name = "leaderstats"; ls.Parent = p
	local s = Instance.new("IntValue"); s.Name = "Score"; s.Parent = ls
end)
Players.PlayerRemoving:Connect(function(p) state[p] = nil end)

local function spawnOrb(arena: BasePart)
	local orb = Instance.new("Part")
	orb.Shape = Enum.PartType.Ball
	orb.Size = Vector3.new(2, 2, 2)
	orb.Anchored, orb.CanCollide = true, false
	orb.Material = Enum.Material.Neon
	local half = arena.Size / 2 - Vector3.new(4, 0, 4)
	orb.Position = arena.Position + Vector3.new(math.random(-half.X, half.X), 3, math.random(-half.Z, half.Z))
	orb.Parent = workspace

	local taken = false
	orb.Touched:Connect(function(hit)
		if taken then return end
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		local st = player and state[player]
		local root = player and player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not (player and st and root) then return end
		if (root.Position - orb.Position).Magnitude > MAX_PICKUP_DIST then return end  -- reject spoofed touches
		taken = true
		local now = os.clock()
		st.combo = if now - st.lastPickup <= COMBO_WINDOW then st.combo + 1 else 1
		st.lastPickup = now
		st.score += ORB_POINTS * st.combo
		local ls = player:FindFirstChild("leaderstats")
		local scoreValue = ls and ls:FindFirstChild("Score") :: IntValue?
		if scoreValue then scoreValue.Value = st.score end
		feedback:FireClient(player, st.combo, orb.Position)          -- client plays pitch ladder + popup
		orb:Destroy()
		task.delay(0.5, spawnOrb, arena)
	end)
end

local arena = workspace:WaitForChild("Arena") :: BasePart
for _ = 1, 3 do spawnOrb(arena) end
```

**Edge cases:** `Touched` can fire for any part of the character and multiple times, hence the `taken` flag; the combo timer lives on the server so clients can't extend it; high scores save on leave and on a timer through a session-locked store, never from a client request; mobile players need on-screen controls (Roblox provides them) and a top-down camera script ([[Camera Systems]] has a custom-camera example). **Check it works:** in a local 2-player Studio test, both players collect orbs independently, combos reset after 1.5 s, and an exploit test (a client teleporting to orbs far away) is rejected by the distance check after the server sees the real position.

## Common porting mistakes (and what AI assistants get wrong)

| Mistake | Fix |
|---|---|
| Re-tunes numbers per engine by feel | One shared tuning table; port formulas exactly |
| Uses each engine's default physics settings and wonders why movement differs | Match gravity (0 for top-down), drag/damping and fixed timestep (60 Hz everywhere) |
| Uses `Random.Range`/`FMath::Rand` for the daily seed | Dedicated seeded generators (worked example above) and, for cross-engine identical results, the same algorithm (e.g. a PCG or xorshift you implement) |
| Builds the Unreal version in Paper2D | 3D actors on a plane with a top-down camera (section 3) |
| Trusts client touches in the Roblox port | Server-side validation and authority |
| Ports Godot's `get_tree().paused` as `Time.timeScale = 0` without fixing UI tweens | UI uses unscaled time / `ignoreListenerPause` audio |
| Forgets to test the packaged/exported builds of each engine | Export and run every build on a clean machine |

## Pitfalls
- Following Unity 2022 tutorials: input (old `Input.GetAxis`), `velocity` and WebGL naming differ in Unity 6.
- Leaving Unity's static events subscribed to destroyed objects after a reload (null reference spam). `GameEvents.Clear()` at start fixes it here.
- Unreal hot reload confusion: use Live Coding, close the editor for header changes.
- Unreal overlap not firing: check both collision profiles and `GenerateOverlapEvents` on both components.
- Expecting identical feel: physics engines, default damping and frame timing differ; tune numbers per engine.
- Picking Unreal for a 2D web game: wrong tool.

## Checklist
- [ ] Loop playable in grey shapes in each engine before juice.
- [ ] Controller works in menus (Unity `InputSystemUIInputModule`, Unreal widget focus).
- [ ] Pause works and UI still animates (unscaled time / tick when paused).
- [ ] High score persists between launches.
- [ ] Shake respects the accessibility slider.
- [ ] Release build tested outside the editor.

## FAQ

**Which engine took least effort for Orb Rush?** Godot, then Unity, then Unreal, mainly because of setup and compile time rather than code size (section 4).

**Can I share code between the Unity and Godot versions?** Pure C# logic (score, combo, difficulty curve) can be shared if the Godot build uses C#, but then the Godot version loses its web export. In practice share the design numbers, not the code.

**Why does the Unreal version use 3D?** Paper2D is legacy and the 2D tooling is thin, so a 3D scene with an orthographic top-down camera is the practical way to make a flat arena in UE5.

**Is `PlayerPrefs` OK for saves?** For a high score and a few settings, yes. For anything structured or large, write JSON to `Application.persistentDataPath` with an atomic replace ([[Save Systems and Settings Menus]]).

**Does the Unity build run on the web?** Yes, with the Web build profile; compress with Brotli or Gzip and tick the matching itch.io option, or use "Decompression Fallback" if the host cannot send the right headers.

**How do I make the Unreal version pause but keep the UI animating?** `UGameplayStatics::SetGamePaused(this, true)` stops world ticking; UMG animations keep running, and input bindings need `bExecuteWhenPaused = true` for the unpause key.

**Which version should I port next, mobile or console?** Neither for v1. If Orb Rush does well on itch.io/Steam, Unity is the easiest of the three for mobile; console ports are covered in [[Console Porting Deep Dive]].

**Where are the shared design numbers?** In the Godot note's design table and tuning table; keep them identical across ports and tune feel per engine afterwards.

**Can the three builds produce identical daily seeds?** Only if they share the same RNG algorithm and the same order of random calls. Engine RNGs differ (Godot uses PCG32, Unity's `System.Random` and `UnityEngine.Random` differ, Unreal's `FRandomStream` is its own), so implement one small generator (xorshift or PCG) in each language and test the first 10 outputs match.

**Is Roblox a good fourth target for a game like this?** For multiplayer and a young audience, yes; the design must become server-authoritative and social (shared arenas, leaderboards), and monetisation follows Roblox rules ([[Pricing Robux Products and DevEx Maths]]).

## Unverified / changes fast
- Unity 6 default project-wide action names and the Web build compression advice for itch.io.
- Unreal 5.7/5.8 API details (`FloatingPawnMovement` dash clamping, `bExecuteWhenPaused` on the binding, `FindDeltaAngleRadians`); compile and fix.
- Build sizes and setup times in the comparison table (estimates).
- GDScript-to-C# and C++ translations were written for this note and never compiled.

- Unity 6.6 behaviour notes are from the 6.6 release information; test the port in the exact version you ship.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — SurvivorsStarterKit (Unity) and miniSurvivor (Godot) are open arena/survivor games close to Orb Rush, useful for comparing structure.
- [[Algorithms for Games - Movement, Space and AI]] — section 17 on seeds, PCG and shuffles behind the Daily Run example.
- [[Template - Unity 6 Project]] — project conventions for the Unity build.
- [[Architecture Case Studies - Games and Roblox]] — Unreal's gameplay framework lineage (Fortnite, Replication Graph) if the port ever goes online.
- Unity `Unity.Mathematics.Random` docs — https://docs.unity3d.com/Packages/com.unity.mathematics@1.3/api/Unity.Mathematics.Random.html
- Unreal `FRandomStream` API — https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Runtime/Core/Math/FRandomStream
- Unity Web build docs — https://docs.unity3d.com/Manual/webgl-building.html

- [[Your First Roblox Game in a Weekend]] — Roblox basics for the third port.

## Sources
- [[Build a Small Game Start to Finish in Godot]] (design, numbers and structure of the original)
- https://docs.unity3d.com/Manual/index.html (Unity 6 manual: Input System project-wide actions, Rigidbody2D.linearVelocity, Build Profiles; from memory, **unverified** current text)
- https://dev.epicgames.com/documentation/en-us/unreal-engine/enhanced-input-in-unreal-engine (Enhanced Input; from memory, **unverified**)
- https://dev.epicgames.com/documentation/en-us/unreal-engine/saving-and-loading-your-game-in-unreal-engine (USaveGame; from memory, **unverified**)

- Unity 6.6 "New in Unity 6.6" (play-mode default, WebGPU) — https://docs.unity3d.com/Manual/WhatsNewUnity66.html (via search 2026-12-01)

## Related
- [[Build a Small Game Start to Finish in Godot]] · [[Game Engine Picker]] · [[Scope Control and Game Jams]]
- [[Unity 6 Crash Course]] · [[Unreal Engine 5 Overview]] · [[Godot 4 Crash Course]]
- [[Camera Systems]] · [[Game Feel and Juice]] · [[Audio in Games]] · [[Game UI Implementation in Engines]]
- [[Publishing Indie Games]] · [[Game Engines & Gamedev MOC]]
