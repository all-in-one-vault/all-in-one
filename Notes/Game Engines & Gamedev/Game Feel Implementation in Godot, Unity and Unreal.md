---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, game-feel, juice, hitstop, screen-shake, haptics, godot, unity, unreal]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Engine code for game feel in one place: a feedback director that plays named recipes (hit-stop, trauma shake, zoom punch, squash and stretch, hit flash, knockback, particles, pitch-varied sounds, rumble), with complete Godot 4.7, Unity 6 and Unreal 5 implementations, timing tables per event, intensity tiers and accessibility settings, input buffering and coyote helpers, and a test checklist."
use-when: ["making hits, jumps, pickups or UI in a game feel satisfying", "adding hit-stop, screen shake, rumble or squash and stretch in Godot, Unity or Unreal", "centralising scattered juice code into one system", "adding reduce-motion, shake and flash settings", "tuning feedback timings for a specific event"]
stack: [godot, unity, unreal, gdscript, csharp, cpp]
level: intermediate
verified: 2026-12-01
---

# Game Feel Implementation in Godot, Unity and Unreal

> [!summary] TL;DR
> - Put all juice behind **one feedback director** that plays **named recipes** (`"hit_light"`, `"hit_heavy"`, `"pickup"`, `"land_hard"`). Gameplay code says *what happened*; the director decides *how it feels*. This keeps numbers tunable in one file and makes accessibility settings work everywhere.
> - The core moves and starting numbers: **hit-stop** 40–120 ms (scale time to ~0.0–0.05, restore with an unscaled timer); **trauma shake** (add 0.2–0.6 trauma, shake = trauma², decay ~1.5/s, max 8–16 px or 0.5–1.5°); **zoom punch** 2–6% for 0.1–0.2 s; **squash/stretch** 1.2/0.8 for 0.08–0.15 s; **hit flash** white for 1–3 frames; **pitch variance** ±5–10%; **rumble** 0.05–0.25 s.
> - Engine hooks: Godot `Engine.time_scale` + `get_tree().create_timer(t, true, false, true)` (ignores time scale), `Camera2D.offset`, `Input.start_joy_vibration`; Unity `Time.timeScale` + `WaitForSecondsRealtime`, Cinemachine 3 impulses, `Gamepad.current.SetMotorSpeeds`; Unreal `UGameplayStatics::SetGlobalTimeDilation`, `CustomTimeDilation`, `ClientStartCameraShake`, force feedback effects.
> - Every effect reads a **global intensity** (0–1) and per-effect toggles: shake, flashes, hit-stop, rumble, motion. Defaults on, settings visible from the first menu ([[Accessibility Checklist]]).
> - Design reasoning and the classic talks live in [[Game Feel and Juice]]; this note is the engine code.

## Use this note when
- Hits, jumps, pickups or menus feel flat, and you want concrete code per engine.
- Juice code is scattered (shake in the player, flash in the enemy, sounds in five places) and needs one home.
- You must add shake/flash/motion settings for accessibility or platform requirements.
- Read first: [[Game Feel and Juice]] (why each technique works, design numbers, UI juice).
- Read instead: [[Camera Systems]] for full camera rigs; [[Shaders and VFX Basics]] for the flash/dissolve shaders themselves; [[Animation in Engines]] for animation-driven feel (anticipation, cancel windows); [[Audio in Games]] for mixing.

## The feedback director pattern

```text
Gameplay code                      Feedback director                    Effects
-------------                      -----------------                    -------
enemy.take_hit(dmg) ─ emit ──▶ play("hit_heavy", at=pos, dir=d) ──▶ hitstop(0.08)
                                    reads recipe table                   shake(trauma +0.45)
                                    applies intensity + settings         zoom_punch(4%)
                                                                         flash(target, 2 frames)
                                                                         particles("spark", pos, d)
                                                                         sound("hit_heavy", pitch ±8%)
                                                                         rumble(0.6, 0.12 s)
```

| Rule | Why |
|---|---|
| Recipes are data (a table/resource/ScriptableObject/DataAsset) | Designers tune without touching gameplay code |
| Effects never stack unboundedly | Clamp trauma to 1; hit-stop doesn't extend beyond a max (e.g. 150 ms) when many hits land together |
| Hit-stop uses unscaled time | Otherwise the timer that ends the freeze is frozen too |
| One shake source per camera | Additive trauma, not five scripts writing camera offset |
| Settings scale everything | Intensity 0 must remove shake/flash/hit-stop entirely, not just "less" |
| Priority for sounds | Max N instances per sound per 100 ms to avoid machine-gun stacking ([[Audio in Games]]) |

## Recipe table (starting values)

| Event | Hit-stop | Trauma | Zoom punch | Squash target | Flash | Sound | Rumble (low, high, s) | Particles |
|---|---|---|---|---|---|---|---|---|
| Light hit (player deals) | 40–60 ms | +0.15 | — | Enemy 1.15/0.9 | 1 frame | `hit_light` ±8% | 0.2, 0.0, 0.05 | 4–6 sparks |
| Heavy hit / crit | 80–120 ms | +0.45 | 4% | Enemy 1.25/0.8 | 2–3 frames | `hit_heavy` ±6% | 0.6, 0.3, 0.12 | 12 sparks + ring |
| Player takes damage | 60–80 ms | +0.35 | — | Player 0.85/1.15 | Red vignette 0.2 s | `hurt` ±5% | 0.8, 0.5, 0.15 | — |
| Kill | 60 ms (after hit-stop of last hit) | +0.25 | 2% | — | — | `kill` | 0.4, 0.2, 0.1 | Burst + debris |
| Jump | — | — | — | Player 0.8/1.2 on take-off | — | `jump` ±5% | — | Dust 3 |
| Hard landing | — | +0.2 (fall > threshold) | — | Player 1.25/0.75 | — | `land` | 0.3, 0.0, 0.08 | Dust 8 |
| Pickup / coin | — | — | — | Item pop 1.3 → 1 | — | `pickup` rising pitch per combo | — | Sparkle 3 |
| Dash | — | +0.05 | −2% (pull out) | Stretch along dir 1.2/0.85 | — | `dash` | 0.1, 0.0, 0.05 | Trail |
| Explosion near player | 100 ms | +0.7 | 6% | — | Screen flash 1 frame at 50% | `explode` | 1.0, 1.0, 0.3 | Big burst |
| UI button press | — | — | — | Button 0.92 → 1.0 | — | `ui_click` | — | — |

Starting points only; tune with playtests ([[Game Testing and QA]]). Compare with the design table in [[Game Feel and Juice]].

## Godot 4.7 implementation

All code: Not run — check before use. Typed GDScript.

### Recipe resource

```gdscript
# feedback_recipe.gd
class_name FeedbackRecipe
extends Resource

@export var hitstop_sec := 0.0
@export var trauma := 0.0
@export var zoom_punch := 0.0          # 0.04 = 4%
@export var squash := Vector2.ONE      # applied to the target's visual node
@export var squash_time := 0.12
@export var flash_frames := 0
@export var sound: AudioStream
@export var pitch_variance := 0.08
@export var rumble_weak := 0.0
@export var rumble_strong := 0.0
@export var rumble_sec := 0.0
@export var particles: PackedScene
```

Create one `.tres` per event in `res://feedback/` (`hit_light.tres`, `hit_heavy.tres`…).

### Director (autoload "Feedback")

```gdscript
# feedback.gd
extends Node

const MAX_HITSTOP := 0.15
const MAX_TRAUMA := 1.0
const TRAUMA_DECAY := 1.5          # per second
const MAX_OFFSET := Vector2(12, 9) # pixels at full trauma
const MAX_ROLL := deg_to_rad(1.2)

# Settings (saved by your settings menu).
var intensity := 1.0
var shake_enabled := true
var flash_enabled := true
var hitstop_enabled := true
var rumble_enabled := true

var camera: Camera2D
var _trauma := 0.0
var _noise := FastNoiseLite.new()
var _noise_t := 0.0
var _hitstop_until_ms := 0
var _recipes := {}
var _base_zoom := Vector2.ONE
var _zoom_tween: Tween

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS # keep shaking during hit-stop and pause effects
	_noise.seed = randi()
	_noise.frequency = 2.0
	for f in DirAccess.get_files_at("res://feedback"):
		var path := "res://feedback/" + f.trim_suffix(".remap")
		if path.ends_with(".tres"):
			_recipes[f.get_basename()] = load(path)

func register_camera(cam: Camera2D) -> void:
	camera = cam
	_base_zoom = cam.zoom

func play(recipe_name: String, at := Vector2.ZERO, target: CanvasItem = null, dir := Vector2.ZERO) -> void:
	var r: FeedbackRecipe = _recipes.get(recipe_name)
	if r == null:
		push_warning("Unknown feedback recipe: " + recipe_name)
		return
	if hitstop_enabled and r.hitstop_sec > 0.0:
		hitstop(r.hitstop_sec * intensity)
	if shake_enabled and r.trauma > 0.0:
		add_trauma(r.trauma * intensity)
	if r.zoom_punch > 0.0 and intensity > 0.0:
		zoom_punch(r.zoom_punch * intensity)
	if target and r.squash != Vector2.ONE:
		squash(target, r.squash, r.squash_time)
	if flash_enabled and target and r.flash_frames > 0:
		flash(target, r.flash_frames)
	if r.sound:
		play_sound(r.sound, at, r.pitch_variance)
	if rumble_enabled and r.rumble_sec > 0.0:
		Input.start_joy_vibration(0, r.rumble_weak * intensity, r.rumble_strong * intensity, r.rumble_sec)
	if r.particles:
		var p := r.particles.instantiate() as Node2D
		p.global_position = at
		if dir != Vector2.ZERO:
			p.rotation = dir.angle()
		get_tree().current_scene.add_child(p)

# Hit-stop -------------------------------------------------------------------
func hitstop(duration: float) -> void:
	duration = minf(duration, MAX_HITSTOP)
	var until := Time.get_ticks_msec() + int(duration * 1000.0)
	if until <= _hitstop_until_ms:
		return # an equal or longer freeze is already running; don't extend forever
	_hitstop_until_ms = until
	Engine.time_scale = 0.0
	# create_timer(time, process_always, process_in_physics, ignore_time_scale)
	await get_tree().create_timer(duration, true, false, true).timeout
	if Time.get_ticks_msec() >= _hitstop_until_ms:
		Engine.time_scale = 1.0

# Trauma shake -----------------------------------------------------------------
func add_trauma(amount: float) -> void:
	_trauma = minf(_trauma + amount, MAX_TRAUMA)

var _last_us := 0

func _process(_delta: float) -> void:
	# `delta` is scaled by Engine.time_scale (0 during hit-stop); measure real time instead
	# so the shake keeps decaying while the game is frozen.
	var now := Time.get_ticks_usec()
	var real_dt := 0.0 if _last_us == 0 else float(now - _last_us) / 1_000_000.0
	_last_us = now
	real_dt = minf(real_dt, 0.05)
	if camera == null:
		return
	_trauma = maxf(_trauma - TRAUMA_DECAY * real_dt, 0.0)
	var shake := _trauma * _trauma
	_noise_t += real_dt * 30.0
	camera.offset = Vector2(
		MAX_OFFSET.x * shake * _noise.get_noise_2d(_noise_t, 0.0),
		MAX_OFFSET.y * shake * _noise.get_noise_2d(0.0, _noise_t))
	camera.rotation = MAX_ROLL * shake * _noise.get_noise_2d(_noise_t, _noise_t)

# Zoom punch --------------------------------------------------------------------
func zoom_punch(amount: float) -> void:
	if camera == null:
		return
	if _zoom_tween:
		_zoom_tween.kill()
	camera.zoom = _base_zoom * (1.0 + amount)
	_zoom_tween = create_tween().set_ignore_time_scale(true)
	_zoom_tween.tween_property(camera, "zoom", _base_zoom, 0.15).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)

# Squash and stretch ------------------------------------------------------------
func squash(target: CanvasItem, scale_to: Vector2, time: float) -> void:
	if not target is Node2D and not target is Control:
		return
	var t := create_tween().set_ignore_time_scale(true)
	target.set("scale", scale_to)
	t.tween_property(target, "scale", Vector2.ONE, time).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

# Hit flash (expects a ShaderMaterial with a "flash" float uniform) -----------
func flash(target: CanvasItem, frames: int) -> void:
	var mat := target.material as ShaderMaterial
	if mat == null:
		return
	mat.set_shader_parameter("flash", 1.0)
	for i in frames:
		await get_tree().process_frame
	mat.set_shader_parameter("flash", 0.0)

# Sound with pitch variance and anti-stacking -----------------------------------
var _last_played := {}
func play_sound(stream: AudioStream, at: Vector2, variance: float) -> void:
	var now := Time.get_ticks_msec()
	if now - int(_last_played.get(stream, -1000)) < 40:
		return
	_last_played[stream] = now
	var p := AudioStreamPlayer2D.new()
	p.stream = stream
	p.global_position = at
	p.pitch_scale = 1.0 + randf_range(-variance, variance)
	p.bus = "SFX"
	p.finished.connect(p.queue_free)
	get_tree().current_scene.add_child(p)
	p.play()
```

Notes:
- `PROCESS_MODE_ALWAYS` keeps the director processing during pause; `Tween.set_ignore_time_scale(true)` and the 4th argument of `create_timer` keep effects running during hit-stop.
- The flash shader is in [[Shaders and VFX Basics]] (`uniform float flash; COLOR.rgb = mix(COLOR.rgb, vec3(1.0), flash);`).
- For many sounds, pool `AudioStreamPlayer2D` nodes instead of creating them; this version favours clarity.
- 3D: use `Camera3D.h_offset`/`v_offset` and a small rotation on a shake pivot node; same trauma maths.

### Input buffering and coyote helper

Feel is also *input*: forgiving windows make controls feel responsive ([[Physics and Collision Basics]] has the full platformer controller).

```gdscript
# input_buffer.gd — attach to the player
class_name InputBuffer
extends RefCounted

var _pressed_at := {}

func press(action: StringName) -> void:
	_pressed_at[action] = Time.get_ticks_msec()

# True once if the action was pressed within `window` seconds; consumes it.
func consume(action: StringName, window: float) -> bool:
	var t: int = _pressed_at.get(action, -100000)
	if Time.get_ticks_msec() - t <= int(window * 1000.0):
		_pressed_at.erase(action)
		return true
	return false
```

Use: in `_unhandled_input`, `buffer.press(&"attack")` on press; in the attack state, `if buffer.consume(&"attack", 0.15): start_next_combo_hit()`. Buffer windows: jump 0.1–0.15 s, attack/combo 0.15–0.25 s, dodge 0.1 s.

## Unity 6 implementation

All code: Not run — check before use. Unity 6.3 LTS, Input System, Cinemachine 3.

```csharp
// FeedbackRecipe.cs
using UnityEngine;

[CreateAssetMenu(menuName = "Feedback/Recipe")]
public sealed class FeedbackRecipe : ScriptableObject
{
    public float hitstopSec;
    public float trauma;
    public float zoomPunch;             // 0.04 = 4%
    public Vector3 squash = Vector3.one;
    public float squashTime = 0.12f;
    public int flashFrames;
    public AudioClip[] sounds;
    [Range(0, 0.3f)] public float pitchVariance = 0.08f;
    public float rumbleLow, rumbleHigh, rumbleSec;
    public ParticleSystem particles;
}
```

```csharp
// Feedback.cs — one instance in the bootstrap scene.
using System.Collections;
using System.Collections.Generic;
using Unity.Cinemachine;
using UnityEngine;
using UnityEngine.InputSystem;

public sealed class Feedback : MonoBehaviour
{
    public static Feedback I { get; private set; }

    [Header("Settings (bind to your settings menu)")]
    [Range(0, 1)] public float intensity = 1f;
    public bool shake = true, flashes = true, hitstop = true, rumble = true;

    [Header("Wiring")]
    [SerializeField] CinemachineImpulseSource impulse;   // on a persistent object
    [SerializeField] CinemachineCamera vcam;
    [SerializeField] AudioSource sfxPrefab;
    [SerializeField] List<FeedbackRecipe> recipes = new();

    const float MaxHitstop = 0.15f;
    readonly Dictionary<string, FeedbackRecipe> _byName = new();
    float _hitstopUntil;          // unscaled time
    float _baseFov;
    Coroutine _rumbleRoutine;
    static readonly int FlashId = Shader.PropertyToID("_Flash");

    void Awake()
    {
        if (I != null) { Destroy(gameObject); return; }
        I = this;
        DontDestroyOnLoad(gameObject);
        foreach (var r in recipes) _byName[r.name] = r;
        if (vcam) _baseFov = vcam.Lens.FieldOfView;
    }

    public void Play(string recipeName, Vector3 at, Transform target = null, Renderer flashTarget = null)
    {
        if (!_byName.TryGetValue(recipeName, out var r)) { Debug.LogWarning($"No recipe {recipeName}"); return; }
        if (hitstop && r.hitstopSec > 0) Hitstop(r.hitstopSec * intensity);
        if (shake && r.trauma > 0 && impulse) impulse.GenerateImpulse(r.trauma * intensity);
        if (r.zoomPunch > 0 && vcam) StartCoroutine(ZoomPunch(r.zoomPunch * intensity));
        if (target && r.squash != Vector3.one) StartCoroutine(Squash(target, r.squash, r.squashTime));
        if (flashes && flashTarget && r.flashFrames > 0) StartCoroutine(Flash(flashTarget, r.flashFrames));
        if (r.sounds is { Length: > 0 }) PlaySound(r.sounds[Random.Range(0, r.sounds.Length)], at, r.pitchVariance);
        if (rumble && r.rumbleSec > 0) Rumble(r.rumbleLow * intensity, r.rumbleHigh * intensity, r.rumbleSec);
        if (r.particles) Instantiate(r.particles, at, Quaternion.identity); // pool in production
    }

    public void Hitstop(float seconds)
    {
        seconds = Mathf.Min(seconds, MaxHitstop);
        float until = Time.unscaledTime + seconds;
        if (until <= _hitstopUntil) return;
        _hitstopUntil = until;
        StartCoroutine(HitstopRoutine(seconds));
    }

    IEnumerator HitstopRoutine(float seconds)
    {
        Time.timeScale = 0f;
        yield return new WaitForSecondsRealtime(seconds);
        if (Time.unscaledTime >= _hitstopUntil - 0.0001f && !PauseMenu.IsOpen) Time.timeScale = 1f;
    }

    IEnumerator ZoomPunch(float amount)
    {
        float t = 0, dur = 0.15f;
        while (t < dur)
        {
            t += Time.unscaledDeltaTime;
            float k = 1f - Mathf.Clamp01(t / dur);
            var lens = vcam.Lens;
            lens.FieldOfView = _baseFov * (1f - amount * k * k); // narrower FOV = zoom in
            vcam.Lens = lens;
            yield return null;
        }
        var final = vcam.Lens; final.FieldOfView = _baseFov; vcam.Lens = final;
    }

    static IEnumerator Squash(Transform t, Vector3 to, float time)
    {
        float e = 0;
        while (e < time)
        {
            e += Time.unscaledDeltaTime;
            float k = Mathf.Clamp01(e / time);
            // Ease-out back for a little overshoot.
            float s = 1.70158f, b = k - 1f;
            float ease = 1f + (s + 1f) * b * b * b + s * b * b;
            t.localScale = Vector3.LerpUnclamped(to, Vector3.one, ease);
            yield return null;
        }
        t.localScale = Vector3.one;
    }

    static IEnumerator Flash(Renderer r, int frames)
    {
        var block = new MaterialPropertyBlock();
        r.GetPropertyBlock(block);
        block.SetFloat(FlashId, 1f);
        r.SetPropertyBlock(block);
        for (int i = 0; i < frames; i++) yield return null;
        block.SetFloat(FlashId, 0f);
        r.SetPropertyBlock(block);
    }

    void PlaySound(AudioClip clip, Vector3 at, float variance)
    {
        var src = Instantiate(sfxPrefab, at, Quaternion.identity); // pool in production
        src.pitch = 1f + Random.Range(-variance, variance);
        src.PlayOneShot(clip);
        Destroy(src.gameObject, clip.length + 0.1f);
    }

    void Rumble(float low, float high, float seconds)
    {
        var pad = Gamepad.current;
        if (pad == null) return;
        if (_rumbleRoutine != null) StopCoroutine(_rumbleRoutine);
        _rumbleRoutine = StartCoroutine(RumbleRoutine(pad, low, high, seconds));
    }

    static IEnumerator RumbleRoutine(Gamepad pad, float low, float high, float seconds)
    {
        pad.SetMotorSpeeds(Mathf.Clamp01(low), Mathf.Clamp01(high));
        yield return new WaitForSecondsRealtime(seconds);
        pad.SetMotorSpeeds(0, 0);
    }

    void OnApplicationFocus(bool focus) { if (!focus) Gamepad.current?.SetMotorSpeeds(0, 0); }
}

public static class PauseMenu { public static bool IsOpen; } // replace with your own pause state
```

Unity notes:
- Cinemachine 3 uses the `Unity.Cinemachine` namespace and `CinemachineCamera`; the camera needs a `CinemachineImpulseListener` extension to react to impulses. Impulse "trauma" here is the impulse force; tune the source's default velocity and the listener gain rather than mapping trauma² exactly.
- Hit-stop must not fight your pause menu: resume to 1 only when not paused (the `PauseMenu.IsOpen` check), or keep a time-scale stack.
- Flash uses a `MaterialPropertyBlock` so you don't instantiate materials; the URP shader needs a `_Flash` property ([[Shaders and VFX Basics]]).
- Always stop rumble on focus loss and on pause; stuck rumble is a common console cert issue ([[Console Porting Deep Dive]]).

## Unreal Engine 5 implementation

All code: Not run — check before use. UE 5.x C++; a `UGameInstanceSubsystem` acts as the director.

```cpp
// FeedbackSubsystem.h
#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "Engine/DataAsset.h"
#include "FeedbackSubsystem.generated.h"

class UCameraShakeBase;
class UForceFeedbackEffect;
class USoundBase;
class UNiagaraSystem;

UCLASS(BlueprintType)
class UFeedbackRecipe : public UPrimaryDataAsset
{
    GENERATED_BODY()
public:
    UPROPERTY(EditAnywhere) float HitstopSeconds = 0.f;
    UPROPERTY(EditAnywhere) float HitstopDilation = 0.02f;   // not 0: some systems dislike a zero dilation
    UPROPERTY(EditAnywhere) TSubclassOf<UCameraShakeBase> Shake;
    UPROPERTY(EditAnywhere) float ShakeScale = 1.f;
    UPROPERTY(EditAnywhere) TObjectPtr<USoundBase> Sound;
    UPROPERTY(EditAnywhere) float PitchVariance = 0.08f;
    UPROPERTY(EditAnywhere) TObjectPtr<UForceFeedbackEffect> Rumble;
    UPROPERTY(EditAnywhere) TObjectPtr<UNiagaraSystem> Particles;
};

UCLASS()
class UFeedbackSubsystem : public UGameInstanceSubsystem
{
    GENERATED_BODY()
public:
    UFUNCTION(BlueprintCallable) void Play(const UFeedbackRecipe* Recipe, FVector Location, FRotator Rotation);
    UFUNCTION(BlueprintCallable) void Hitstop(float Seconds, float Dilation);

    UPROPERTY(BlueprintReadWrite) float Intensity = 1.f;
    UPROPERTY(BlueprintReadWrite) bool bShake = true;
    UPROPERTY(BlueprintReadWrite) bool bHitstop = true;
    UPROPERTY(BlueprintReadWrite) bool bRumble = true;

private:
    double HitstopUntil = 0.0; // platform seconds (real time)
    FTimerHandle HitstopTimer;
};
```

```cpp
// FeedbackSubsystem.cpp
#include "FeedbackSubsystem.h"
#include "Kismet/GameplayStatics.h"
#include "NiagaraFunctionLibrary.h"
#include "GameFramework/PlayerController.h"
#include "HAL/PlatformTime.h"

void UFeedbackSubsystem::Play(const UFeedbackRecipe* R, FVector Location, FRotator Rotation)
{
    UWorld* World = GetWorld();
    if (!R || !World) return;
    APlayerController* PC = UGameplayStatics::GetPlayerController(World, 0);

    if (bHitstop && R->HitstopSeconds > 0.f) Hitstop(R->HitstopSeconds * Intensity, R->HitstopDilation);
    if (bShake && R->Shake && PC && Intensity > 0.f) PC->ClientStartCameraShake(R->Shake, R->ShakeScale * Intensity);
    if (R->Sound)
    {
        const float Pitch = 1.f + FMath::FRandRange(-R->PitchVariance, R->PitchVariance);
        UGameplayStatics::PlaySoundAtLocation(World, R->Sound, Location, 1.f, Pitch);
    }
    if (bRumble && R->Rumble && PC) PC->ClientPlayForceFeedback(R->Rumble);
    if (R->Particles) UNiagaraFunctionLibrary::SpawnSystemAtLocation(World, R->Particles, Location, Rotation);
}

void UFeedbackSubsystem::Hitstop(float Seconds, float Dilation)
{
    UWorld* World = GetWorld();
    if (!World) return;
    Seconds = FMath::Min(Seconds, 0.15f);
    const double Until = FPlatformTime::Seconds() + Seconds;
    if (Until <= HitstopUntil) return;
    HitstopUntil = Until;
    UGameplayStatics::SetGlobalTimeDilation(World, Dilation);
    // Timers run in dilated game time, so scale the delay by the dilation to wait real seconds.
    World->GetTimerManager().SetTimer(HitstopTimer, [this]()
    {
        if (UWorld* W = GetWorld())
            if (FPlatformTime::Seconds() >= HitstopUntil - 0.001)
                UGameplayStatics::SetGlobalTimeDilation(W, 1.f);
    }, FMath::Max(Seconds * Dilation, 0.0001f), false);
}
```

Unreal notes:
- Global time dilation affects timers, so the delay is multiplied by the dilation to wait real time; alternatively dilate only the two actors involved with `AActor::CustomTimeDilation` (good for "hit-stop on attacker and victim only" while the world keeps moving).
- Camera shakes: create a Blueprint subclass of `UCameraShakeBase` with a Perlin noise pattern; `ShakeScale` acts as intensity. Keep one shake class per recipe tier.
- Force feedback assets (`UForceFeedbackEffect`) are curves per motor; check `ClientPlayForceFeedback` parameters in your engine version (signature changed across UE versions; **check**).
- Expose `Intensity` and toggles to the settings menu ([[Unreal Engine 5 Overview]] covers graphics/settings saves).

## Accessibility and settings

| Setting | Default | Effect |
|---|---|---|
| Effects intensity | 100% | Multiplies trauma, zoom, rumble, hit-stop |
| Screen shake | On | Off removes camera shake completely |
| Flashing effects | On | Off removes full-screen flashes and strobing; keep hit flash on sprites optional |
| Hit-stop | On | Off for players who find freezes disorienting |
| Controller vibration | On | Off; also respect platform-level vibration settings |
| Reduce motion | Off | Also disables zoom punch, camera roll, parallax wobble, UI bounce |
| Photosensitivity | — | Avoid > 3 flashes per second over large areas (WCAG 2.3.1 / broadcast guidance); keep big flashes under 50% brightness change |

Show these on the first-run screen or in the first settings page, with live preview. See [[Accessibility Checklist]] (Game Accessibility Guidelines items) and [[Game Input and Readability]].

## What great looks like

| Area | Quality bar |
|---|---|
| Structure | Gameplay calls `Feedback.play("name", ...)`; no gameplay script writes camera offset, time scale or rumble directly |
| Tuning | All numbers in recipe assets; a designer can retune "heavy hit" without code |
| Timing | Hit-stop ≤ 150 ms and never stacks past the cap; shake decays fully within ~0.7 s of the last event |
| Safety | Intensity 0 removes all motion/flash/rumble; rumble stops on pause, focus loss and quit |
| Performance | Particles and audio sources pooled; no allocations per hit in hot loops ([[Performance and Profiling in Engines]]) |
| Readability | Effects never hide telegraphs or the player character; important info stays readable during shake ([[Game Input and Readability]]) |
| Verified | A side-by-side "juice off vs on" capture shows the difference; playtesters prefer "on" |

## Worked example: Orb Rush hit feel pass (Godot)

[[Build a Small Game Start to Finish in Godot]] had a quick juice pass with shake and particles scattered in scripts. Moving to the director:

1. **Recipes.** `orb_pickup` (sound with semitone ladder per combo from [[Audio in Games]], sparkle, item pop), `enemy_hit` (50 ms hit-stop, +0.15 trauma, 1-frame flash), `enemy_kill` (+0.25 trauma, burst, 2% zoom punch), `player_hurt` (80 ms hit-stop, +0.35 trauma, red vignette, rumble), `dash` (+0.05 trauma, stretch 1.2/0.85, trail).
2. **Replace code.** Every `camera.shake(...)`, `$Sprite.modulate = Color.WHITE` and ad-hoc `AudioStreamPlayer2D` in gameplay becomes `Feedback.play(...)`. The camera registers itself with `Feedback.register_camera(self)` in `_ready`.
3. **Combo scaling.** At combo ≥ 10, `orb_pickup` adds 0.02 trauma per pickup (capped by `MAX_TRAUMA`), making high combos feel frantic without new code.
4. **Settings.** The settings menu from [[Save Systems and Settings Menus]] gets "Effects intensity", "Screen shake", "Flashes", "Hit-stop", "Vibration"; values save to `ConfigFile` and set the director's fields on load.
5. **Test.** Record the same 30-second seeded run ([[Game Testing and QA]] replay test) with intensity 0 and 1; check frame-time stays within budget with 400 enemies dying in bursts ([[Performance and Profiling in Engines]]).

## Second worked example: feedback in a web app (TypeScript)

Game feel transfers to software UI: a SaaS checklist app wants task completion to feel rewarding without being noisy. Same director idea, using the Web Animations API, short audio and `navigator.vibrate` on supporting mobile browsers, and honouring `prefers-reduced-motion`.

Not run — check before use.

```ts
// feedback.ts
type Recipe = { pop?: number; shakePx?: number; sound?: string; vibrateMs?: number; confetti?: boolean };

const RECIPES: Record<string, Recipe> = {
  taskDone: { pop: 1.15, sound: "/sfx/tick.mp3", vibrateMs: 15 },
  allDone: { pop: 1.25, sound: "/sfx/chime.mp3", vibrateMs: 40, confetti: true },
  error: { shakePx: 6, sound: "/sfx/error.mp3", vibrateMs: 60 },
};

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const settings = { sound: true, haptics: true, intensity: 1 }; // bind to the user's settings
const audioCache = new Map<string, HTMLAudioElement>();

export function feedback(name: keyof typeof RECIPES, el?: HTMLElement) {
  const r = RECIPES[name];
  const k = settings.intensity;
  if (el && !reduceMotion()) {
    if (r.pop) {
      el.animate(
        [{ transform: "scale(1)" }, { transform: `scale(${1 + (r.pop - 1) * k})` }, { transform: "scale(1)" }],
        { duration: 180, easing: "cubic-bezier(.34,1.56,.64,1)" },
      );
    }
    if (r.shakePx) {
      const d = r.shakePx * k;
      el.animate(
        [0, -d, d, -d / 2, d / 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 240, easing: "ease-out" },
      );
    }
  }
  if (settings.sound && r.sound) {
    let a = audioCache.get(r.sound);
    if (!a) { a = new Audio(r.sound); audioCache.set(r.sound, a); }
    a.currentTime = 0;
    a.playbackRate = 1 + (Math.random() * 0.1 - 0.05); // pitch variance (also changes speed slightly)
    void a.play().catch(() => {}); // autoplay rules: only after a user gesture
  }
  if (settings.haptics && r.vibrateMs && "vibrate" in navigator) navigator.vibrate(r.vibrateMs * k);
  if (r.confetti && !reduceMotion()) import("./confetti").then((m) => m.burst(el));
}
```

The rules are the same as in a game: one function owns feedback, recipes are data, intensity and reduced-motion remove motion entirely, and feedback is short (≤ 250 ms) so it never slows the user. Error feedback uses shake (a "no" gesture) plus text explaining the error — never motion alone ([[Motion and Micro-interactions]]).

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Hit-stop with a scaled timer (`await get_tree().create_timer(0.08).timeout` with defaults, Unity `WaitForSeconds`) | Timer freezes with time scale → game stuck at 0 | Godot 4th arg `ignore_time_scale = true`; Unity `WaitForSecondsRealtime`; Unreal scale the delay or use real time |
| Random offset every frame for shake | Jittery, nauseating | Smooth noise driven by trauma² with decay |
| Several scripts shaking the camera | Offsets overwrite each other | One director, additive trauma |
| Hit-stop on every hit in a bullet-hell | Game constantly freezes | Cap per second; only on heavy hits or player-dealt melee |
| Restoring `timeScale = 1` after hit-stop while paused | Unpauses the game | Check pause state or use a time-scale stack |
| Rumble without stop on pause/quit | Controller keeps vibrating | Stop on pause, focus loss, quit |
| Full-screen white flashes | Photosensitivity risk | Local sprite flashes; screen flashes dimmed, optional |
| Instantiating particles/sounds per hit with no pooling | GC spikes in big fights | Pool ([[Game Programming Patterns]]) |

## FAQ

**Q: Should hit-stop freeze the whole game?**
For 1v1 or melee-focused games, yes. In crowded games, freeze only attacker and victim (`CustomTimeDilation` in Unreal; a per-entity `local_time_scale` in your own update code in Godot/Unity).

**Q: Trauma squared — why?**
Squaring makes small trauma nearly invisible and big trauma strong, so light hits don't constantly jiggle the screen while explosions still land.

**Q: Is Feel (Unity asset) or a plugin better than writing this?**
Plugins (Unity's "Feel", Godot shake add-ons) give editors and many effects; the director pattern here is the same idea. Use a plugin if its licence fits and you want breadth; write your own if you want a small, auditable core.

**Q: How much juice is too much?**
When players can't read the game: missed telegraphs, lost track of the character, motion sickness reports. Test with intensity 50% as well as 100%, and watch new players.

**Q: Does juice matter for menus?**
Yes: button press scale, hover states, sounds and quick transitions are covered in [[Game Feel and Juice]] and [[Game UI Implementation in Engines]].

## Pitfalls
- **Physics during hit-stop.** `time_scale = 0` stops physics; some engines produce large deltas on resume. Use a tiny non-zero scale (0.01–0.05) if you see jumps.
- **Audio during hit-stop.** Sounds keep playing (audio isn't time-scaled by default), which is usually what you want for impact.
- **Animation events during hit-stop.** Events tied to scaled time pause too — good for hit sync, bad for UI. Put UI on unscaled time.
- **Network games.** Never hit-stop the simulation in online games; apply it only to local presentation (animation/camera), not to the authoritative tick ([[Multiplayer Netcode]]).
- **Shake and UI.** Shake the world camera, not the HUD layer.

## Unverified / changes fast
- Godot `create_timer` parameter order (time, process_always, process_in_physics, ignore_time_scale) and `Tween.set_ignore_time_scale` — Godot 4 API as remembered; check the 4.7 class reference.
- Cinemachine 3 impulse component names and namespace (`Unity.Cinemachine`) — from Cinemachine 3 docs as remembered.
- Unreal `ClientPlayForceFeedback` and `ClientStartCameraShake` signatures across 5.x versions — **check**.
- All numbers are starting points; tune by playtesting.

## Real-world references
- Classic talks: "Juice it or lose it" (Jonasson & Purho, 2012) and "The art of screenshake" (Jan Willem Nijman, 2013) — summarised in [[Game Feel and Juice]]; more in [[Talks, Courses and Channels Worth Your Time]].
- Steve Swink, *Game Feel* (2008) — [[Reading List - Books for App and Game Developers]].
- Celeste's forgiving input windows — [[Architecture Case Studies - Games and Roblox]].
- Roblox versions of shake and hit-stop: [[Animation and VFX in Roblox]].

## Sources
- Godot docs: `SceneTree.create_timer`, `Engine.time_scale`, `Tween`, `Input.start_joy_vibration`, `FastNoiseLite` — https://docs.godotengine.org/en/stable/classes/ (from knowledge, not fetched 2026-12-01)
- Unity docs: `Time.timeScale`, `WaitForSecondsRealtime`, Input System `Gamepad.SetMotorSpeeds` — https://docs.unity3d.com (from knowledge)
- Cinemachine 3 impulse docs — https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/ (from knowledge)
- Unreal docs: `UGameplayStatics::SetGlobalTimeDilation`, `AActor::CustomTimeDilation`, camera shakes, force feedback — https://dev.epicgames.com/documentation (from knowledge)
- MDN: Web Animations API, `navigator.vibrate`, `prefers-reduced-motion` — https://developer.mozilla.org (from knowledge)
- WCAG 2.2 success criterion 2.3.1 Three Flashes or Below Threshold — https://www.w3.org/TR/WCAG22/ (from knowledge)

## Related
- [[Game Feel and Juice]] · [[Camera Systems]] · [[Shaders and VFX Basics]] · [[Animation in Engines]] · [[Audio in Games]]
- [[Physics and Collision Basics]] · [[Game Programming Patterns]] · [[Performance and Profiling in Engines]]
- [[Accessibility Checklist]] · [[Game Input and Readability]] · [[Motion and Micro-interactions]]
- [[Character Movement Abilities in Roblox]] · [[Animation and VFX in Roblox]]
- [[Game Engines & Gamedev MOC]]
