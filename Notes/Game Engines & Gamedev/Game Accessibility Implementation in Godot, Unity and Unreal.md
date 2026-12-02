---
created: 2026-12-01
updated: 2026-12-01
tags: [gamedev, accessibility, subtitles, colourblind, remapping, godot, unity, unreal, settings]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Implement game accessibility as code in Godot 4.7, Unity 6 and Unreal 5: a single accessibility settings model, subtitles and captions with speaker names and size/background options, text and UI scaling, colour-blind support (shape/pattern first, palettes, a simulation shader for testing), photosensitivity and motion reduction, hold-to-toggle and one-handed options, difficulty assists, visualised sound cues, screen reader support (Godot 4.5+ AccessKit, Unity 6.3 desktop AssistiveSupport, Unreal Slate) and text-to-speech, plus a test plan and the guideline sets (Game Accessibility Guidelines, Xbox XAG) to check against."
use-when: ["adding an accessibility menu to a Godot, Unity or Unreal game", "implementing subtitles, closed captions, text scaling or colour-blind options", "reducing screen shake, flashes and motion for players who need it", "making menus readable by screen readers", "preparing a game for console certification or accessibility reviews"]
stack: [godot, unity, unreal, gdscript, csharp, cpp]
level: intermediate
verified: 2026-12-01
---

# Game Accessibility Implementation in Godot, Unity and Unreal

> [!summary] TL;DR
> - Build **one accessibility settings object** (Godot autoload `Resource`, Unity `ScriptableObject`/service, Unreal `UGameUserSettings` subclass) that every system reads and that emits a `changed` event. Save it with the other settings ([[Save Systems and Settings Menus]]) and show the most important options **on first launch** (subtitles, text size, colour-blind mode, reduced motion).
> - The "basic" set that most players benefit from: **full input remapping**, **subtitles on by default** with size/background/speaker names, **text size** (at least 3 steps, up to ~200%), **UI scale**, **don't rely on colour alone**, **screen shake/flash/motion toggles**, **hold → toggle** options, **separate volume sliders**, **pause anywhere** (single-player), and **difficulty assists**.
> - Colour-blind support: fix the **design** first (shapes, icons, patterns, labels), then offer **palettes** for key gameplay colours. Full-screen "correction" filters help less than people expect; use a **simulation** shader to *test* your game instead.
> - Screen readers in 2026: Godot **4.5+** has AccessKit-based screen reader support for Control nodes (experimental, `accessibility_*` properties); Unity **6.3** extended the `AssistiveSupport` APIs to Windows Narrator and macOS VoiceOver (they already covered Android/iOS); Unreal has Slate accessibility for UMG with a screen reader plugin. Text-to-speech fallback: Godot `DisplayServer.tts_speak`.
> - Check your game against the **Game Accessibility Guidelines** (basic/intermediate/advanced) and the **Xbox Accessibility Guidelines (XAG)**; in the US the **CVAA** covers in-game communication features (voice/text chat). Treat the EU Accessibility Act and UK rules as applying to purchase flows and communication services, not to gameplay itself (**confirm with a lawyer** for your case).

## Use this note when
- You are writing the settings menu of a standalone game and want accessibility options that actually work.
- A platform, publisher or reviewer asks what accessibility features the game has.
- You need concrete code for subtitles, colour-blind palettes, text scaling, motion reduction or screen reader labels in Godot, Unity or Unreal.
- Read instead: [[Accessibility as Motivation and Retention]] for why it matters and who benefits; [[Accessibility Checklist]] for general UI checks; [[Web Accessibility WCAG 2.2 AA]] for websites; [[Mobile Accessibility and Localisation for Expo and Flutter]] for apps; [[Game Input and Readability]] for readability design; [[Save Systems and Settings Menus]] for the remapping manager and settings persistence.

## Who you are designing for

| Group | Common needs | Features that help most |
|---|---|---|
| Deaf / hard of hearing | Dialogue and important sounds | Subtitles, closed captions (sound descriptions), visual sound indicators, mono audio |
| Low vision | Readable text and UI, contrast | Text size, UI scale, high-contrast mode, outlines on interactables, screen reader for menus, zoom |
| Blind | Navigation, menus | Screen reader / TTS for menus, audio cues, spatial audio, audio descriptions (advanced) |
| Colour vision deficiency (~8% of men, ~0.5% of women of Northern European descent) | Distinguishing red/green, blue/yellow | Shapes and patterns, palettes, labels |
| Motor / dexterity | Holding, mashing, precise timing, two hands | Remapping, hold-to-toggle, no mashing, adjustable timing, aim assist, one-handed layouts, game speed |
| Photosensitive / motion sick | Flashes, shake, blur, FOV | Flash reduction, shake slider, motion blur off, FOV slider, head-bob off, camera smoothing |
| Cognitive / learning | Remembering goals, reading, complex controls | Objective reminders, tutorials replay, pause, simple language, icons with text, difficulty options |

## The settings model

Group options so the menu stays usable:

| Section | Options (minimum → better) |
|---|---|
| **Text & UI** | Text size (100/125/150/200%), UI scale (75–150%), high-contrast UI, dyslexia-friendly font option (advanced), menu narration (screen reader / TTS) |
| **Subtitles** | On/off (default on), size (S/M/L/XL), background opacity (0–100%), speaker names, speaker colours, closed captions (sound descriptions), direction indicators for off-screen speakers |
| **Visual** | Colour-blind palette (Off/Protan/Deutan/Tritan), screen shake (0–100%), flash reduction, motion blur off, camera bob off, FOV slider (first-person), chromatic aberration/vignette off, interactable highlight |
| **Audio** | Master/music/SFX/voice/UI sliders, mono audio, visual sound cues, subtitles for important SFX |
| **Controls** | Full remapping (keyboard, mouse, gamepad), hold ↔ toggle per action (sprint, aim, crouch), stick sensitivity and dead zones, invert Y/X, vibration intensity, one-handed preset, "no button mashing" (hold instead) |
| **Gameplay** | Difficulty + separate assists: game speed (50–100%), extra health/damage taken, aim assist strength, skip puzzle/combat, timing window size, auto-aim, objective reminders |

Design rules:
- **Defaults matter.** Subtitles default on; shake default ~70% not 100%; no flashing at all if you can avoid it.
- **Show early.** A short first-launch page (text size preview, subtitles, colour-blind, reduced motion) before the title screen.
- **Live preview** for text size, subtitles and palettes.
- **Never lock achievements behind "no assists"** unless you can justify it; many players need assists to finish.

### Godot 4.7: settings autoload

Not run — check before use.

```gdscript
# res://scripts/autoload/a11y.gd  -> autoload "A11y"
extends Node

signal changed(key: StringName)

const PATH := "user://accessibility.cfg"
const DEFAULTS := {
	"text_scale": 1.0,          # 1.0, 1.25, 1.5, 2.0
	"ui_scale": 1.0,
	"subtitles": true,
	"subtitle_size": 1,         # 0=S 1=M 2=L 3=XL
	"subtitle_bg": 0.6,
	"speaker_names": true,
	"captions": true,           # sound descriptions
	"palette": "off",           # off, protan, deutan, tritan
	"shake": 0.7,
	"flash_reduction": false,
	"reduced_motion": false,
	"hold_to_toggle": {},       # action_name -> true
	"game_speed": 1.0,
	"visual_sound_cues": false,
	"narration": false,
}

var _values: Dictionary = DEFAULTS.duplicate(true)

func _ready() -> void:
	load_settings()
	_apply_text_scale()

func get_value(key: StringName) -> Variant:
	return _values.get(key, DEFAULTS.get(key))

func set_value(key: StringName, value: Variant) -> void:
	if not DEFAULTS.has(key):
		push_warning("Unknown accessibility key %s" % key)
		return
	if typeof(value) != typeof(DEFAULTS[key]) and not (typeof(value) in [TYPE_INT, TYPE_FLOAT] and typeof(DEFAULTS[key]) in [TYPE_INT, TYPE_FLOAT]):
		push_warning("Wrong type for %s" % key)
		return
	_values[key] = value
	if key == &"text_scale" or key == &"ui_scale":
		_apply_text_scale()
	if key == &"game_speed":
		Engine.time_scale = clampf(value, 0.5, 1.0)
	changed.emit(key)
	save_settings()

func is_toggle(action: StringName) -> bool:
	return (_values["hold_to_toggle"] as Dictionary).get(action, false)

func _apply_text_scale() -> void:
	# Scale the whole UI with content_scale_factor, and fonts via the theme default size.
	get_tree().root.content_scale_factor = clampf(get_value(&"ui_scale"), 0.75, 1.5)
	var theme := ThemeDB.get_project_theme()
	if theme:
		theme.default_font_size = int(round(18 * float(get_value(&"text_scale"))))

func save_settings() -> void:
	var cfg := ConfigFile.new()
	for k in _values:
		cfg.set_value("a11y", k, _values[k])
	var tmp := PATH + ".tmp"
	if cfg.save(tmp) == OK:
		DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp), ProjectSettings.globalize_path(PATH))

func load_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(PATH) != OK:
		return
	for k in DEFAULTS:
		if cfg.has_section_key("a11y", k):
			_values[k] = cfg.get_value("a11y", k)
```

`ThemeDB.get_project_theme()` returns the theme set in Project Settings → GUI → Theme; if you use a theme resource directly, change its `default_font_size` and make sure labels don't override font sizes individually. Test that every screen still fits at 200% text (use `autowrap_mode`, `ScrollContainer`s and avoid fixed-height boxes).

### Unity 6: settings service

Not run — check before use.

```csharp
// AccessibilitySettings.cs — plain C# service, saved as JSON next to other settings
using System;
using System.Collections.Generic;
using System.IO;
using UnityEngine;

[Serializable]
public class AccessibilityData
{
    public float textScale = 1f, uiScale = 1f, subtitleBackground = 0.6f, shake = 0.7f, gameSpeed = 1f;
    public bool subtitles = true, speakerNames = true, captions = true, flashReduction, reducedMotion, visualSoundCues, narration;
    public int subtitleSize = 1;          // 0..3
    public string palette = "off";        // off, protan, deutan, tritan
    public List<string> toggleActions = new();
}

public static class Accessibility
{
    public static AccessibilityData Data { get; private set; } = new();
    public static event Action<string> Changed;
    static string PathOnDisk => System.IO.Path.Combine(Application.persistentDataPath, "accessibility.json");

    [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.BeforeSceneLoad)]
    static void Init()
    {
        Changed = null; // safe with domain reload disabled (Unity 6 default for new projects)
        try
        {
            if (File.Exists(PathOnDisk)) Data = JsonUtility.FromJson<AccessibilityData>(File.ReadAllText(PathOnDisk)) ?? new();
        }
        catch (Exception e) { Debug.LogWarning($"Accessibility settings unreadable, using defaults: {e.Message}"); Data = new(); }
        Apply();
    }

    public static void Set(string key, Action<AccessibilityData> mutate)
    {
        mutate(Data);
        Data.gameSpeed = Mathf.Clamp(Data.gameSpeed, 0.5f, 1f);
        Data.textScale = Mathf.Clamp(Data.textScale, 1f, 2f);
        Apply();
        Save();
        Changed?.Invoke(key);
    }

    public static bool IsToggle(string action) => Data.toggleActions.Contains(action);

    static void Apply() => Time.timeScale = Data.gameSpeed; // pause menus must set timeScale 0 on top of this and restore Data.gameSpeed

    static void Save()
    {
        var tmp = PathOnDisk + ".tmp";
        File.WriteAllText(tmp, JsonUtility.ToJson(Data, true));
        if (File.Exists(PathOnDisk)) File.Replace(tmp, PathOnDisk, null); else File.Move(tmp, PathOnDisk);
    }
}
```

UI Toolkit text scale: set the root `font-size` on the main `VisualElement` (`root.style.fontSize = 18 * Accessibility.Data.textScale`) and size text with relative units in USS where possible; for uGUI, a `CanvasScaler` scale factor for UI scale plus a script that multiplies every `TMP_Text.fontSize` from a stored base size. On mobile, Unity's `UnityEngine.Accessibility.AccessibilitySettings` exposes the OS font scale and bold-text settings (Android/iOS); read them as defaults on first launch.

### Unreal 5: settings class

Extend `UGameUserSettings` with `UPROPERTY(Config)` fields so they save to `GameUserSettings.ini`:

Not run — check before use.

```cpp
// MyGameUserSettings.h  (set in DefaultEngine.ini: [/Script/Engine.Engine] GameUserSettingsClassName=/Script/MyGame.MyGameUserSettings)
#pragma once
#include "GameFramework/GameUserSettings.h"
#include "MyGameUserSettings.generated.h"

UCLASS(BlueprintType)
class MYGAME_API UMyGameUserSettings : public UGameUserSettings
{
    GENERATED_BODY()
public:
    UPROPERTY(Config, BlueprintReadWrite, Category="Accessibility") float TextScale = 1.f;
    UPROPERTY(Config, BlueprintReadWrite, Category="Accessibility") bool bSubtitles = true;
    UPROPERTY(Config, BlueprintReadWrite, Category="Accessibility") int32 SubtitleSize = 1;
    UPROPERTY(Config, BlueprintReadWrite, Category="Accessibility") float SubtitleBackground = 0.6f;
    UPROPERTY(Config, BlueprintReadWrite, Category="Accessibility") float ShakeScale = 0.7f;
    UPROPERTY(Config, BlueprintReadWrite, Category="Accessibility") bool bReducedMotion = false;
    UPROPERTY(Config, BlueprintReadWrite, Category="Accessibility") uint8 Palette = 0; // 0 off, 1 protan, 2 deutan, 3 tritan

    UFUNCTION(BlueprintCallable) static UMyGameUserSettings* GetMy() { return Cast<UMyGameUserSettings>(GEngine->GetGameUserSettings()); }

    virtual void ApplySettings(bool bCheckForCommandLineOverrides) override
    {
        Super::ApplySettings(bCheckForCommandLineOverrides);
        // Global UI scale: multiply the DPI curve via UUserInterfaceSettings, or keep a root widget scale box bound to TextScale.
        OnAccessibilityChanged.Broadcast();
    }

    DECLARE_MULTICAST_DELEGATE(FOnAccessibilityChanged);
    FOnAccessibilityChanged OnAccessibilityChanged;
};
```

Camera shake: multiply shake scale in your `APlayerCameraManager` subclass (or pass `ShakeScale` to `StartCameraShake(ShakeClass, Scale)`). Unreal also has built-in colour-vision-deficiency simulation/correction for Slate/UMG (`SetColorVisionDeficiencyType` in the widget blueprint library; check the current signature).

## Subtitles and captions

### Rules that reviewers check

| Rule | Value |
|---|---|
| Default | On |
| Size | Default readable at 1080p from a sofa: ~46 px at 1080p for TV games; offer S/M/L/XL (the XAG and community guidance use larger defaults for console) |
| Line length | ≤ ~40–45 characters per line, ≤ 2 lines on screen |
| Background | Semi-opaque box behind text, opacity slider (0–100%) |
| Speaker | Name (and optional colour) before the line |
| Timing | On screen at least ~1.5 s, ~15–17 characters per second reading speed max ([[Dialogue and Narrative Tools]] has reading-speed numbers) |
| Captions | Important non-speech sounds: `[Footsteps behind you]`, `[Alarm]`, with direction arrows when off-screen |
| Position | Bottom centre, inside the title-safe area, never covering key gameplay HUD |

### Subtitle queue (Godot)

Not run — check before use.

```gdscript
# res://scripts/ui/subtitles.gd — attach to a CanvasLayer with a PanelContainer "Box" and RichTextLabel "Text"
extends CanvasLayer

const SIZES := [24, 32, 42, 56]          # px at 1080p reference
const CPS := 15.0                        # reading speed
const MIN_TIME := 1.5

@onready var box: PanelContainer = $Box
@onready var label: RichTextLabel = $Box/Text

var _queue: Array[Dictionary] = []
var _timer := 0.0

func _ready() -> void:
	A11y.changed.connect(func(_k): _restyle())
	_restyle()
	box.visible = false

# kind: "line" (dialogue) or "caption" (sound description). key = translation key.
func push(key: String, speaker: String = "", kind := "line", direction := 0) -> void:
	if kind == "line" and not A11y.get_value(&"subtitles"):
		return
	if kind == "caption" and not A11y.get_value(&"captions"):
		return
	var text := tr(key)
	if speaker != "" and A11y.get_value(&"speaker_names"):
		text = "[b]%s:[/b] %s" % [tr(speaker), text]
	if direction != 0:
		text = ("◀ " if direction < 0 else "") + text + (" ▶" if direction > 0 else "")
	var duration := maxf(MIN_TIME, text.length() / CPS)
	_queue.append({ "text": text, "time": duration })
	if _queue.size() > 3:
		_queue.pop_front()              # never fall far behind the audio

func _process(delta: float) -> void:
	if _timer > 0.0:
		_timer -= delta
		if _timer <= 0.0:
			box.visible = false
	if _timer <= 0.0 and not _queue.is_empty():
		var next: Dictionary = _queue.pop_front()
		label.text = next.text
		_timer = next.time
		box.visible = true

func _restyle() -> void:
	var size: int = SIZES[clampi(A11y.get_value(&"subtitle_size"), 0, 3)]
	label.add_theme_font_size_override("normal_font_size", size)
	label.add_theme_font_size_override("bold_font_size", size)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0, 0, 0, A11y.get_value(&"subtitle_bg"))
	sb.set_content_margin_all(12)
	sb.set_corner_radius_all(6)
	box.add_theme_stylebox_override("panel", sb)
```

`_process` uses real time only if the node's `process_mode` is `ALWAYS` and you account for `Engine.time_scale`; with game speed at 50%, subtitles should **not** slow down — divide `delta` by `Engine.time_scale` (guarding zero) or use `Time.get_ticks_msec()`.

In Unity, the same queue is a MonoBehaviour driving a UI Toolkit `Label` with `Time.unscaledDeltaTime`. In Unreal, Sound Waves have built-in subtitle tracks and `USubtitleManager`; most teams still build a UMG subtitle widget fed by a dialogue system for styling control.

## Text, UI scale and contrast

- Design at 1080p with a 1.0 scale and test at **200% text** and **75% UI scale** on 720p and Steam Deck (1280×800).
- Minimum body text ~24 px at 1080p for TV/console distance, ~18 px for desktop monitors; never below 14 px at 720p.
- Contrast: text over gameplay needs an outline, shadow or backing panel. Aim for WCAG-like 4.5:1 contrast for UI text ([[Web Accessibility WCAG 2.2 AA]] explains the ratio).
- High-contrast mode: swap the UI theme (Godot `Theme` resource, Unity USS variables/theme style sheet, UMG style assets) and add outlines to interactable objects (outline shader in [[Shaders and VFX Basics]]).

## Colour vision deficiency

### Design first

| Instead of... | Use |
|---|---|
| Red vs green teams | Team colours with different **brightness** + shapes (circle vs triangle markers) + labels |
| Red health / green heal numbers only | Icons (heart, cross) and `+`/`-` signs |
| Coloured gems in a match-3 | Distinct shapes per gem colour |
| Rarity by colour only | Rarity name, border style, star count |
| Red "danger" zones | Pattern (hatching, stripes) + pulse |

### Palettes
Expose palette slots for gameplay-critical colours only (team A/B, enemy highlight, danger, rarity), with 3–4 tested presets. Store palettes as data (Godot `Resource`, Unity `ScriptableObject`) and have every system read colours from the active palette, never hard-coded constants.

### Simulation shader (for testing, not as the "fix")
Run your game through a simulation of each deficiency during QA. The matrices below are the widely used Machado et al. (2009) severity-1.0 approximations, applied in linear RGB (**values from memory; verify against the paper before relying on them**).

Not run — check before use. Godot 4 `canvas_item` shader on a full-screen `ColorRect` (in a top `CanvasLayer`, `mouse_filter = IGNORE`).

```glsl
shader_type canvas_item;
uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap;
uniform int mode = 0; // 0 off, 1 protan, 2 deutan, 3 tritan

const mat3 PROTAN = mat3(vec3(0.152286, 0.114503, -0.003882), vec3(1.052583, 0.786281, -0.048116), vec3(-0.204868, 0.099216, 1.051998));
const mat3 DEUTAN = mat3(vec3(0.367322, 0.280085, -0.011820), vec3(0.860646, 0.672501, 0.042940), vec3(-0.227968, 0.047413, 0.968881));
const mat3 TRITAN = mat3(vec3(1.255528, -0.078411, 0.004733), vec3(-0.076749, 0.930809, 0.691367), vec3(-0.178779, 0.147602, 0.303900));

vec3 to_linear(vec3 c) { return pow(c, vec3(2.2)); }
vec3 to_srgb(vec3 c) { return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }

void fragment() {
	vec3 c = texture(screen_tex, SCREEN_UV).rgb;
	if (mode == 0) { COLOR = vec4(c, 1.0); }
	else {
		vec3 lin = to_linear(c);
		mat3 m = mode == 1 ? PROTAN : (mode == 2 ? DEUTAN : TRITAN);
		COLOR = vec4(to_srgb(m * lin), 1.0);
	}
}
```

GLSL `mat3(vec3, vec3, vec3)` takes **columns**, so the rows of the published matrix appear transposed above. Bind a debug key (F9) to cycle modes in development builds. Unity: the same maths in a URP **Full Screen Pass Renderer Feature** material; Unreal: a post-process material, or Slate's built-in deficiency simulation for UI.

## Photosensitivity, shake and motion

| Setting | Implementation |
|---|---|
| Flash reduction | Clamp full-screen flash alpha (e.g. max 0.25), lengthen fades to ≥ 0.3 s, never more than **3 flashes per second**; replace white flashes with a coloured vignette |
| Shake slider | Multiply trauma/amplitude by `shake` (0–1) in the camera ([[Camera Systems]], [[Game Feel Implementation in Godot, Unity and Unreal]]) |
| Reduced motion | Disable camera bob, sway, motion blur, chromatic aberration, rapid zoom punches; replace with cuts/fades |
| FOV | First-person: slider 70–110 (horizontal-equivalent stated) |
| Head bob / weapon sway | Toggle |

Before release, run capture footage of the most intense scenes through a photosensitivity analyser (the **Harding test** is used for broadcast in the UK; free tools such as PEAT exist) — required for some broadcasters and recommended for trailers (**unverified** which platforms require it for games).

Godot hook example:

```gdscript
# Not run — check before use. In the feedback director / camera:
func add_trauma(amount: float) -> void:
	if A11y.get_value(&"reduced_motion"):
		amount *= 0.25
	_trauma = clampf(_trauma + amount * float(A11y.get_value(&"shake")), 0.0, 1.0)

func flash(color: Color, strength: float) -> void:
	if A11y.get_value(&"flash_reduction"):
		strength = minf(strength, 0.25)
	_flash_rect.color = Color(color, strength)
	create_tween().tween_property(_flash_rect, "color:a", 0.0, 0.35 if A11y.get_value(&"flash_reduction") else 0.12)
```

## Motor accessibility

### Hold vs toggle per action

Not run — check before use. Godot.

```gdscript
# res://scripts/input/action_state.gd — query this instead of Input.is_action_pressed for holdable actions
class_name ActionState
extends RefCounted

static var _latched := {}

# Call once per frame per holdable action (e.g. in the player _physics_process).
static func held(action: StringName) -> bool:
	if not A11y.is_toggle(action):
		return Input.is_action_pressed(action)
	if Input.is_action_just_pressed(action):
		_latched[action] = not _latched.get(action, false)
	return _latched.get(action, false)

static func reset(action: StringName) -> void:
	_latched.erase(action)   # e.g. sprint toggle ends when the player stops moving
```

### Other motor options
- **No mashing:** any "press repeatedly" input accepts a hold instead (fill a meter while held).
- **Timing windows:** an assist that widens parry/QTE windows (×1.5–×2) or auto-completes QTEs.
- **Aim assist strength** slider (0–100%) with magnetism and slowdown ([[Game Maths Essentials]] for the vector maths).
- **Dead zones and sensitivity** per stick; response curve.
- **One-handed presets**: all essential actions reachable from one side of the controller or keyboard.
- Full remapping for every device: the Godot remapping manager and Unity conflict-aware rebinding are in [[Save Systems and Settings Menus]]; Unreal Enhanced Input player-mappable keys are in [[Unreal Engine 5 Overview]]. Allow **the same key for multiple actions** where contexts don't overlap, and never block remapping of menu navigation without a safe fallback.

## Difficulty and cognitive assists

| Assist | Implementation |
|---|---|
| Game speed | Godot `Engine.time_scale`, Unity `Time.timeScale`, Unreal `UGameplayStatics::SetGlobalTimeDilation`; keep UI and subtitles on unscaled time |
| Damage taken | Multiplier on incoming damage (0.25–1.0); 0 = invincible option |
| Skip | "Skip this encounter/puzzle" after N failures, offered not forced |
| Objective reminder | Button or auto-prompt after 2 minutes without progress; quest log with current goal |
| Navigation | Optional waypoint/breadcrumb path |
| Tutorials | Re-readable in the pause menu; controls reference screen |

Frame assists as options, not shame ("Assist Mode" in Celeste is the reference example; see [[Difficulty, Flow and Frustration Design]]).

## Audio accessibility
- Separate buses: master, music, SFX, voice, UI ([[Audio in Games]]).
- **Mono audio** toggle: Godot — set the master bus to mono with an `AudioEffectStereoEnhance`/custom mix or route through a bus that sums channels (check available effects); Unity — `AudioSettings.speakerMode = AudioSpeakerMode.Mono` then reset the audio config; Unreal — project audio settings / platform mono option.
- **Visual sound cues:** for gameplay-relevant sounds (footsteps, gunfire, alarms) emit a direction + type event to a HUD ring indicator. The same event can drive captions (`[Footsteps, left]`).

Not run — check before use. Godot visual cue emitter.

```gdscript
# Call next to important sound plays: SoundCues.emit_cue(global_position, "footsteps")
extends Node   # autoload "SoundCues"
signal cue(direction_deg: float, kind: String, strength: float)

func emit_cue(world_pos: Vector3, kind: String, loudness := 1.0) -> void:
	if not A11y.get_value(&"visual_sound_cues"):
		return
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var to := (world_pos - cam.global_position)
	var local := cam.global_transform.basis.inverse() * to
	var angle := rad_to_deg(atan2(local.x, -local.z))   # 0 = ahead, +90 = right
	var strength := clampf(loudness * 20.0 / maxf(to.length(), 1.0), 0.1, 1.0)
	cue.emit(angle, kind, strength)
```

## Screen readers and text-to-speech

| Engine | What exists (as of 2026-12-01) | Notes |
|---|---|---|
| Godot 4.5+ | AccessKit-based screen reader support for Control nodes; `accessibility_*` properties on nodes (name, description, live regions; 4.7 adds `accessibility_region`); `AccessibilityServer` | Marked experimental; standard controls work best; give custom-drawn controls names/roles |
| Godot (all 4.x) | `DisplayServer.tts_speak(text, voice_id, ...)`, `tts_get_voices_for_language()` | Enable Project Settings → Audio → General → Text to Speech; useful for menu narration fallback |
| Unity 6.3+ | `AssistiveSupport` + `AccessibilityNode` hierarchy works with Narrator (Windows 10 21H1+) and VoiceOver (macOS 11+), plus TalkBack/VoiceOver on mobile; scrolling and new roles (dropdowns, tabs, text fields) in 6.3 | You build the accessibility node tree for your UI and keep it in sync |
| Unreal 5 | Slate accessibility for UMG widgets (accessible text/behaviour per widget) with platform screen reader integration (Windows/mobile); a screen reader plugin exists | Maturity varies by platform; test with Narrator |

Godot example (labels for custom buttons):

```gdscript
# Not run — check before use. Godot 4.5+; property names per the Control docs for your version.
func _ready() -> void:
	$Menu/PlayButton.accessibility_name = tr("MENU_PLAY")
	$Menu/VolumeSlider.accessibility_name = tr("SETTINGS_MASTER_VOLUME")
	$Menu/VolumeSlider.accessibility_description = tr("SETTINGS_MASTER_VOLUME_HINT")
	# Fallback narration where no screen reader is running:
	for b in $Menu.get_children():
		if b is BaseButton:
			b.focus_entered.connect(func(): _narrate(b))

func _narrate(control: Control) -> void:
	if not A11y.get_value(&"narration"):
		return
	var voices := DisplayServer.tts_get_voices_for_language(TranslationServer.get_locale().substr(0, 2))
	if voices.is_empty():
		return
	DisplayServer.tts_stop()
	DisplayServer.tts_speak(control.accessibility_name if control.accessibility_name != "" else control.name, voices[0])
```

Focus order matters for both screen readers and gamepad users: every menu must be fully navigable with keyboard/gamepad focus ([[Game UI Implementation in Engines]]).

## Standards and law (US / UK / EU)

| Item | What it is | Applies to |
|---|---|---|
| Game Accessibility Guidelines (gameaccessibilityguidelines.com) | Community guidelines in Basic / Intermediate / Advanced tiers | All games; the de facto checklist |
| Xbox Accessibility Guidelines (XAG) | Microsoft's detailed guidelines (text, contrast, subtitles, input, audio, difficulty…) | Useful for any platform; Xbox store has accessibility feature tags |
| US CVAA (21st Century Communications and Video Accessibility Act) | Communication features (text/voice chat, UI to reach them) must be accessible, compliance since 2019 for games | Games with in-game communication sold in the US |
| EU European Accessibility Act (applies from 2025-06-28) | Accessibility of certain products and services, including e-commerce and electronic communications | Store/purchase flows and communication services; whether gameplay is covered is limited — **unverified**, get legal advice |
| UK Equality Act 2010 | General duty not to discriminate in providing services | No game-specific rules; good practice expected |
| Store tags | Xbox accessibility tags; Steam added accessibility feature listings on store pages (**unverified** details) | Discovery for players who filter by features |

## Decision guide

| If your game... | Prioritise |
|---|---|
| Has dialogue or story | Subtitles (default on), speaker names, size, background; reading speed |
| Is fast action | Shake/flash/motion settings, remapping, hold-to-toggle, aim assist, game speed |
| Is competitive multiplayer | Remapping, colour-blind palettes for teams, visual sound cues (careful: can be an advantage — offer to all), chat accessibility (CVAA) |
| Is a puzzle game | Colour-independent pieces, no time pressure option, hints |
| Is a menu-heavy strategy game | Text size, UI scale, screen reader/narration for menus, tooltips that stay |
| Targets Steam Deck / console | Text size defaults for small/far screens, controller-only navigation, XAG review |
| Is a jam game | Remapping, subtitles, no flashing, pause — that's enough |

## What great looks like

| Area | Quality bar |
|---|---|
| Coverage | Every Game Accessibility Guidelines **basic** item addressed or consciously N/A, with a written list for the store page |
| First launch | Subtitles, text size, colour-blind and motion options offered before the first gameplay, with live preview |
| Text | All screens usable at 200% text and on a 1280×800 handheld; no truncated buttons |
| Colour | Game fully playable in protan/deutan/tritan simulation without palettes; palettes improve comfort |
| Motion | Shake 0% and reduced motion remove all camera shake, bob, blur and fast zooms; no more than 3 flashes/s anywhere |
| Input | Every action remappable on every device; every hold has a toggle option; no mashing required |
| Menus | Fully navigable by keyboard and gamepad; screen reader or narration reads focused items |
| Testing | At least one playtest round with disabled players (via communities such as AbleGamers or local groups), feedback logged and acted on |

## Worked example: Orb Rush accessibility pass

Orb Rush ([[Build a Small Game Start to Finish in Godot]]) is a fast top-down arena game with screen shake, flashes and coloured enemies.

1. **Settings autoload.** Add `A11y` (above) and an Accessibility tab in the settings screen ([[Game UI Implementation in Engines]]) with text size, shake, flash reduction, reduced motion, palette, game speed and hold-to-toggle for `dash`.
2. **First launch.** If `user://accessibility.cfg` doesn't exist, show a one-page "Before you play" screen with a live preview of text size and shake.
3. **Shake and flash.** The `ShakeCamera` and the death flash read `A11y` as in the hook above. The combo pulse zoom is disabled under reduced motion.
4. **Colour.** Enemy types differ by colour (red chaser, purple dasher). Add **shapes**: chasers are triangles, dashers are diamonds with a dash trail; orbs get a white outline. Run the simulation shader in all three modes — every entity is still identifiable.
5. **Game speed.** `Engine.time_scale = A11y.game_speed`; the HUD timer and score use real game time so leaderboards record "assisted" when speed < 1 (show a small icon, don't block saving).
6. **Audio.** Enemy spawn sound emits a visual cue arrow at the screen edge if `visual_sound_cues` is on.
7. **Menus.** Every menu has `accessibility_name`s and works with keyboard/gamepad only; narration fallback via `tts_speak`.
8. **Test.** 720p window at 200% text, Steam Deck resolution, all three CVD simulations, shake 0, game speed 50%. Log results in the QA matrix ([[Game Testing and QA]]).

## Second worked example: an accessible browser game settings layer (TypeScript)

A web game (canvas/Phaser) can read OS preferences as defaults and expose the same settings model.

Not run — check before use.

```ts
// a11y.ts — browser game accessibility settings with OS defaults
export interface A11ySettings {
  textScale: 1 | 1.25 | 1.5 | 2;
  subtitles: boolean;
  shake: number;            // 0..1
  reducedMotion: boolean;
  highContrast: boolean;
  palette: "off" | "protan" | "deutan" | "tritan";
  gameSpeed: number;        // 0.5..1
  holdToToggle: string[];   // action names
}

const KEY = "game.a11y.v1";
const mq = (q: string) => typeof matchMedia === "function" && matchMedia(q).matches;

function osDefaults(): A11ySettings {
  return {
    textScale: 1,
    subtitles: true,
    shake: mq("(prefers-reduced-motion: reduce)") ? 0 : 0.7,
    reducedMotion: mq("(prefers-reduced-motion: reduce)"),
    highContrast: mq("(prefers-contrast: more)") || mq("(forced-colors: active)"),
    palette: "off",
    gameSpeed: 1,
    holdToToggle: [],
  };
}

type Listener = (s: A11ySettings) => void;
const listeners = new Set<Listener>();
let current: A11ySettings = load();

function load(): A11ySettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...osDefaults(), ...(JSON.parse(raw) as Partial<A11ySettings>) };
  } catch { /* private mode or corrupt: fall through */ }
  return osDefaults();
}

export const a11y = {
  get: () => current,
  set(patch: Partial<A11ySettings>) {
    current = { ...current, ...patch, gameSpeed: Math.min(Math.max(patch.gameSpeed ?? current.gameSpeed, 0.5), 1) };
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* ignore */ }
    document.documentElement.style.setProperty("--text-scale", String(current.textScale));
    document.documentElement.dataset.contrast = current.highContrast ? "more" : "normal";
    listeners.forEach((l) => l(current));
  },
  onChange(l: Listener) { listeners.add(l); return () => listeners.delete(l); },
};

// Live-update if the OS setting changes and the user never overrode it.
matchMedia?.("(prefers-reduced-motion: reduce)").addEventListener?.("change", (e) => {
  if (localStorage.getItem(KEY) === null) a11y.set({ reducedMotion: e.matches, shake: e.matches ? 0 : 0.7 });
});

// Canvas games: keep menus as real HTML buttons over the canvas so screen readers and keyboard focus work.
export function announce(text: string) {
  const live = document.getElementById("sr-live") ?? Object.assign(document.body.appendChild(document.createElement("div")), { id: "sr-live" });
  live.setAttribute("aria-live", "polite");
  live.className = "visually-hidden";
  live.textContent = text;
}
```

Key differences from engines: the OS gives `prefers-reduced-motion`, `prefers-contrast` and `forced-colors` for free; HTML menus over the canvas get screen reader and keyboard support from the browser ([[Web Accessibility WCAG 2.2 AA]]); `aria-live` announces score or state changes.

## Common AI mistakes

| Mistake | Why it breaks | Fix |
|---|---|---|
| Subtitles off by default | Many players never find the option | On by default |
| A "colour-blind mode" that only applies a full-screen filter | Shifts all colours, often makes art worse, doesn't fix design | Shapes/patterns/labels + palettes for key colours; filters for testing |
| Text size option that only scales some labels | Inconsistent, some screens unreadable | Theme-level font size, test every screen at 200% |
| Game speed slows subtitles, UI tweens and menus | Text disappears too slowly/quickly; menus feel broken | UI and subtitles on unscaled time |
| Remapping that can unbind "confirm"/"back" | Players lock themselves out | Protect menu navigation or provide a reset-to-defaults hotkey/timeout |
| Hard-coded colours in scripts | Palettes can't change them | Read from the active palette resource |
| Screen shake multiplier applied after clamping | 0% still shakes | Multiply amplitude/trauma before use; 0 means none |
| Screen reader labels set to node names (`Button2`) | Useless announcements | Translated, descriptive `accessibility_name`s |
| Visual sound cues only for the player's team | Inconsistent; can be unfair in PvP | Same information for everyone who enables it |
| Treating accessibility as a late "settings page" task | Shapes, timing and UI layout are hard to retrofit | Plan the basic list at prototype time |

## FAQ

**Q: Which features first if I only have a week?**
Remapping, subtitles (on by default, size + background), text size, shake/flash toggles, hold-to-toggle for holds, colour-independent gameplay information, pause anywhere. That covers a large share of the "basic" guidelines.

**Q: Do assists ruin difficulty?**
Players choose them; the default experience is unchanged. Offer assists separately from difficulty so players can tune exactly what they need ([[Difficulty, Flow and Frustration Design]]).

**Q: How do I list accessibility features on Steam or consoles?**
Keep a feature list in your press kit and store description; use platform accessibility tags where offered (Xbox tags; Steam accessibility listings — check current Steamworks options). Be specific ("Subtitles with 4 sizes and background opacity") rather than "accessibility options".

**Q: Should visual sound cues be allowed in competitive games?**
Fortnite's sound visualisation is a well-known example of offering it to everyone. If it gives an advantage, it's available to all players, which keeps it fair.

**Q: Is Godot's screen reader support production-ready?**
It was added in 4.5 and is described as experimental, with standard controls supported best. Test with NVDA/Narrator on Windows and VoiceOver on macOS, and keep TTS narration as a fallback.

## Pitfalls
- **Fonts without the glyphs** for larger languages break when text scales and wraps; test localisation with large text together ([[Game Localisation Pipeline in Godot, Unity and Unreal]]).
- **World-space text** (damage numbers, nameplates) ignores the UI text scale unless you hook it up.
- **Pause menus** that set `time_scale = 0` and then restore `1.0` instead of the user's game speed.
- **Controller glyphs** that don't match remapped buttons; regenerate prompts from current bindings.
- **Flash reduction** that misses particles and shaders (lightning, muzzle flashes); search all bright full-screen effects.
- **Toggle sprint** that never turns off: reset on stop or on context change.

## Unverified / changes fast
- Godot accessibility property names and behaviour change between 4.5 and 4.7 (`accessibility_region` added in 4.7 per a forum report); check the Control class docs for your version.
- Unity `AccessibilityHierarchy` and exact `AssistiveSupport` member names; Unity 6.3 desktop screen reader requirements (Windows 10 21H1+, macOS 11+) are from the 6.3 manual via search summary 2026-12-01.
- Unreal `SetColorVisionDeficiencyType` signature and Slate screen reader plugin status in 5.8.
- Machado 2009 matrix values in the shader (from memory).
- Legal scope of the European Accessibility Act for games; Steam accessibility store listing details; whether any platform requires photosensitivity testing for games.
- Subtitle size recommendations differ between guideline sources; the numbers here are starting points.

## Real-world references
- **The Last of Us Part II** (2020): 60+ accessibility options including screen reader, audio cues and high-contrast mode; widely cited benchmark.
- **Celeste** Assist Mode: game speed, invincibility, infinite stamina, framed without judgement.
- **Forza Horizon 5**: sign language interpreter for cutscenes (ASL/BSL).
- **Fortnite**: visualise sound effects option.
- **Xbox Adaptive Controller** and **PlayStation Access controller**: hardware that relies on full remapping support.
- Guideline sets: Game Accessibility Guidelines, Xbox Accessibility Guidelines; player communities: AbleGamers, Can I Play That?

## Sources
- Godot 4.5 release notes (screen reader support via AccessKit for Control nodes): https://godotengine.org/releases/4.5/ (search summary 2026-12-01)
- Godot forum threads on `accessibility_name` and 4.7 `accessibility_region`: https://forum.godotengine.org/t/how-do-i-actually-go-about-testing-accessibility-features-what-is-each-property-for/127301 (search summary 2026-12-01)
- Unity 6.3 native desktop screen reader support: https://discussions.unity.com/t/native-desktop-screen-reader-support-now-available-in-unity-6-3/1681788 and https://docs.unity3d.com/Manual/accessibility.html (search summary 2026-12-01)
- Unity Accessibility module intro: https://docs.unity.com/en-us/engine/6000.3/manual/accessibility/module-intro.md (search result 2026-12-01)
- Godot `DisplayServer` TTS methods: https://docs.godotengine.org/en/stable/classes/class_displayserver.html (from knowledge)
- Game Accessibility Guidelines: https://gameaccessibilityguidelines.com (from knowledge)
- Xbox Accessibility Guidelines: https://learn.microsoft.com/gaming/accessibility/guidelines (from knowledge)
- Machado, Oliveira, Fernandes (2009), "A Physiologically-based Model for Simulation of Color Vision Deficiency", IEEE TVCG (from memory)

## Related
- [[Save Systems and Settings Menus]] · [[Game UI Implementation in Engines]] · [[Game Feel Implementation in Godot, Unity and Unreal]]
- [[Camera Systems]] · [[Audio in Games]] · [[Shaders and VFX Basics]] · [[Dialogue and Narrative Tools]]
- [[Game Localisation Pipeline in Godot, Unity and Unreal]] · [[Game Testing and QA]] · [[Console Porting Deep Dive]]
- [[Accessibility as Motivation and Retention]] · [[Accessibility Checklist]] · [[Game Input and Readability]] · [[Difficulty, Flow and Frustration Design]]
- [[Game Engines & Gamedev MOC]]
