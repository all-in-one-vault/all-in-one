---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, game-ui]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Engineering game UI in Godot 4.6/4.7, Unity 6 (uGUI and UI Toolkit) and Unreal 5 (UMG, CommonUI): picking a UI system, resolution scaling and safe areas, screen stacks, pause menus, controller focus and glyphs, world-space health bars and damage numbers, data binding, localisation, UI performance, a measurable polish bar, UI motion recipes (juicy buttons, count-ups, transitions), a Roblox screen-stack example and common AI mistakes."
use-when: ["building HUDs and menus inside a game engine", "making UI scale from Steam Deck to ultrawide", "adding controller navigation and button glyphs", "building a screen stack with Back handling and a pause menu", "showing health bars or damage numbers above enemies"]
stack: [godot, unity, unreal, gdscript, csharp, uxml]
level: intermediate
verified: 2026-11-27
---

# Game UI Implementation in Engines

The *engineering* side of game UI in Godot, Unity and Unreal: which UI system, scaling to any resolution, controller focus, binding UI to data, and screen management. The *design* side (HUD types, menu design, readability, juice) already lives in [[UI Design MOC]]: see [[Game UI Types and HUD Design]], [[Game Menus Inventory Shop and Onboarding]], [[Game Input and Readability]] and [[Game Feel and Juice]]. Roblox-specific UI is in [[UI Development]].

> [!summary] TL;DR
> - **Godot**: `Control` nodes + Containers + one project `Theme`. **Unity**: uGUI for most game UI and world-space UI; UI Toolkit (UXML/USS, runtime data binding in Unity 6) for data-heavy menus and tools. **Unreal**: UMG + **CommonUI** for input routing and screen stacks.
> - **Design at 1920×1080, anchor to edges, let the engine scale**; test 16:9, 16:10 (Steam Deck 1280×800), 21:9 and 4:3; keep HUD in a safe area.
> - Build a **screen stack with Back handling and controller focus on day one**; remember the last focused button.
> - **Bind UI to data with events**; never rebuild text every frame. Split uGUI canvases by update frequency.
> - Pause menus need `process_mode = ALWAYS` (Godot) or unscaled time (Unity).

## Use this note when
- You are implementing a HUD, menu, inventory, settings or pause screen in an engine.
- UI breaks on different aspect ratios or with a controller.
- UI is costing frame time.
- Read instead: [[Game UI Types and HUD Design]] (what to show), [[Save Systems and Settings Menus]] (settings logic and persistence), [[UI Development]] (Roblox).

## 1. Which UI system

| Engine | Systems | Use |
|---|---|---|
| Godot 4 | `Control` nodes + Containers + `Theme` resources | Everything: HUD, menus, editor tools. One system. |
| Unity 6 | **uGUI** (Canvas, `RectTransform`, TextMeshPro) | Most runtime game UI today; world-space UI; huge tutorial base |
| Unity 6 | **UI Toolkit** (UXML + USS, CSS-like) | Editor tools; runtime menus that are data-heavy (settings, inventories). Feels like web/XAML. Unity 6 added runtime data binding |
| Unreal 5 | **UMG** (Widget Blueprints), **CommonUI** plugin | CommonUI adds input routing, controller focus, activatable screen stacks |

Coming from other UI stacks: web developers will find Unity UI Toolkit (UXML/USS ≈ HTML/CSS) and Godot containers (≈ flexbox) familiar; WPF/WinUI developers will recognise layout containers and styles; uGUI is anchor/pivot-based, closer to Roblox `UDim2` + `AnchorPoint` or absolute CSS positioning.

Godot 4.7 added **offset transform properties on Control nodes**, so you can translate/rotate/scale a control (for juice) without fighting container layout (**unverified** exact property names; check the 4.7 class reference).

## 2. Resolution and scaling

Rule: **design at one reference resolution (1920×1080), anchor to edges, and let the engine scale.**

| Engine | Setting |
|---|---|
| Godot | Project Settings → Display → Window → Stretch: Mode `canvas_items`, Aspect `expand`. Base size 1920×1080 (or 640×360 for pixel art with integer scaling). |
| Unity uGUI | Canvas Scaler: *Scale With Screen Size*, reference 1920×1080, *Match* 0.5 (or 1 = height for landscape games) |
| Unity UI Toolkit | Panel Settings: Scale Mode *Scale With Screen Size* |
| Unreal | Project Settings → User Interface → DPI Scaling curve (by shortest side) |

Checklist: test 16:9, 16:10 (Steam Deck 1280×800), 21:9 ultrawide, and 4:3; keep critical HUD inside a **safe area** (consoles/TVs and phone notches). Offer a **UI scale** option (80–150%) for accessibility.

Pixel-art games: Godot Stretch Mode `viewport` with *Scale Mode = integer* keeps pixels crisp; render the HUD at the low resolution too, or on a separate high-res CanvasLayer for readable text.

### Safe area (mobile notches, TV overscan)

Not run — check before use.

```gdscript
# safe_area.gd  on a full-rect MarginContainer that wraps the HUD
extends MarginContainer

func _ready() -> void:
	get_viewport().size_changed.connect(_apply)
	_apply()

func _apply() -> void:
	var safe := DisplayServer.get_display_safe_area()      # in screen pixels
	var win := DisplayServer.window_get_size()
	var scale := get_viewport_rect().size / Vector2(win)   # screen px -> canvas units
	add_theme_constant_override("margin_left", int(safe.position.x * scale.x) + 16)
	add_theme_constant_override("margin_top", int(safe.position.y * scale.y) + 16)
	add_theme_constant_override("margin_right", int((win.x - safe.end.x) * scale.x) + 16)
	add_theme_constant_override("margin_bottom", int((win.y - safe.end.y) * scale.y) + 16)
```

Unity: `Screen.safeArea` gives a `Rect` in pixels; set a RectTransform's anchors from it.

## 3. Godot: layout with containers

Not run — check before use (scene tree layout, not code).

```
CanvasLayer (HUD)
└── MarginContainer  (anchors: full rect, margins 24px)
    └── VBoxContainer
        ├── HBoxContainer  (top bar)
        │   ├── TextureRect (coin icon)
        │   └── Label       (CoinLabel)
        └── Control (spacer, size_flags_vertical = expand)
```

Not run — check before use.

```gdscript
# hud.gd  bind to an autoload "Events" bus (see Game Programming Patterns)
extends CanvasLayer
@onready var coin_label: Label = %CoinLabel   # % = unique name in scene

func _ready() -> void:
	Events.coins_changed.connect(_on_coins_changed)

func _on_coins_changed(total: int) -> void:
	coin_label.text = str(total)
	var t := create_tween()
	coin_label.scale = Vector2.ONE * 1.3
	t.tween_property(coin_label, "scale", Vector2.ONE, 0.15).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
```

(Set the label's `pivot_offset` to its centre so it scales from the middle.) Use a project-wide `Theme` resource for fonts, colours, and StyleBoxes rather than per-node overrides. Project Settings → GUI → Theme → Custom sets it globally; *Theme type variations* (e.g. `TitleLabel`, `DangerButton`) replace one-off overrides.

Container cheat sheet: `MarginContainer` (padding), `VBox/HBoxContainer` (stacks), `GridContainer` (inventory grids), `CenterContainer`, `ScrollContainer` (lists), `PanelContainer` (background + padding), `AspectRatioContainer`. Children's `size_flags` (Fill/Expand/Shrink) decide who gets spare space.

## 4. Godot: pause menu that actually works

Not run — check before use.

```gdscript
# pause_menu.gd  on a CanvasLayer; Process > Mode = Always (so it runs while paused)
extends CanvasLayer
@onready var resume_btn: Button = %Resume

func _ready() -> void:
	visible = false
	%Resume.pressed.connect(toggle)
	%Settings.pressed.connect(func(): Screens.push("res://ui/settings.tscn"))
	%Quit.pressed.connect(func(): get_tree().quit())

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause"):
		toggle()
		get_viewport().set_input_as_handled()

func toggle() -> void:
	var paused := not get_tree().paused
	get_tree().paused = paused
	visible = paused
	if paused:
		resume_btn.grab_focus()          # controller users land on Resume
```

Everything gameplay-related keeps the default `process_mode` (Inherit → Pausable) and stops automatically. Auto-pause when the window loses focus: handle `NOTIFICATION_APPLICATION_FOCUS_OUT` in `_notification()`.

## 5. Unity uGUI: a screen manager

Most games need a **stack** of screens (Main → Settings → Keybinds; Pause over Gameplay) with Back/Escape popping the top.

Not run — check before use.

```csharp
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;

public abstract class UIScreen : MonoBehaviour
{
    [SerializeField] GameObject firstSelected;     // controller focus target
    public virtual void Show()
    {
        gameObject.SetActive(true);
        EventSystem.current.SetSelectedGameObject(firstSelected);
    }
    public virtual void Hide() => gameObject.SetActive(false);
}

public class UIStack : MonoBehaviour
{
    readonly Stack<UIScreen> stack = new();

    public void Push(UIScreen s)
    {
        if (stack.TryPeek(out var top)) top.Hide();
        stack.Push(s);
        s.Show();
    }

    public void Pop()
    {
        if (stack.Count <= 1) return;     // keep root screen
        stack.Pop().Hide();
        stack.Peek().Show();              // restores focus to its first button
    }
}
```

Hook `Pop()` to the Input System's UI `Cancel` action. Remember to remember the *last* focused button when returning, not just the first:

Not run — check before use.

```csharp
public abstract class UIScreenWithMemory : UIScreen
{
    GameObject lastSelected;
    public override void Hide()
    {
        lastSelected = EventSystem.current.currentSelectedGameObject;
        base.Hide();
    }
    public override void Show()
    {
        base.Show();
        if (lastSelected != null && lastSelected.activeInHierarchy)
            EventSystem.current.SetSelectedGameObject(lastSelected);
    }
}
```

Pause in Unity: `Time.timeScale = 0`; UI tweens and animations must use unscaled time (`Animator.updateMode = UnscaledTime`, `Time.unscaledDeltaTime`).

## 6. Unity UI Toolkit: data-driven settings

Not run — check before use.

```xml
<!-- Settings.uxml -->
<ui:UXML xmlns:ui="UnityEngine.UIElements">
  <ui:VisualElement class="panel">
    <ui:Label text="Settings" class="title" />
    <ui:Slider name="music" label="Music" low-value="0" high-value="1" />
    <ui:Toggle name="fullscreen" label="Fullscreen" />
    <ui:Button name="back" text="Back" />
  </ui:VisualElement>
</ui:UXML>
```

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.UIElements;

public class SettingsView : MonoBehaviour
{
    void OnEnable()
    {
        var root = GetComponent<UIDocument>().rootVisualElement;
        var music = root.Q<Slider>("music");
        music.value = PlayerPrefs.GetFloat("music", 0.8f);
        music.RegisterValueChangedCallback(e => { PlayerPrefs.SetFloat("music", e.newValue); Audio.SetMusic(e.newValue); });

        var fs = root.Q<Toggle>("fullscreen");
        fs.value = Screen.fullScreen;
        fs.RegisterValueChangedCallback(e => Screen.fullScreen = e.newValue);

        root.Q<Button>("back").clicked += () => gameObject.SetActive(false);
    }
}
```

Styling goes in a `.uss` file (`.title { font-size: 48px; -unity-font-style: bold; }`). (`Audio.SetMusic` stands for your own audio service.) Unity 6 runtime data binding can bind a control's `value` to a property on a data source object instead of manual callbacks (**unverified** exact syntax in 6.5).

## 7. Controller and keyboard navigation (do it from day one)

- Every screen has a **default focused element**; focus is always visible (strong highlight, not just a colour shift).
- Godot: set `focus_neighbor_*` or rely on automatic neighbours; call `grab_focus()` on open.
- Unity uGUI: `Selectable` navigation (Automatic/Explicit) + `EventSystem.SetSelectedGameObject`.
- Unreal: CommonUI handles focus and input routing per activatable widget.
- Show correct button glyphs per device (Xbox/PlayStation/keyboard) and update on last-used device.
- Steam Deck Verified requires controller-friendly UI and readable text at 1280×800 (**verify** current criteria on Steamworks).
- Mouse hover should move focus too, so mouse and pad don't fight.

### Device-aware glyphs (Godot)

Not run — check before use.

```gdscript
# input_device.gd  (autoload "InputDevice")
extends Node
signal device_changed(kind: String)     # "keyboard", "xbox", "playstation", "switch"
var kind := "keyboard"

func _input(event: InputEvent) -> void:
	var new_kind := kind
	if event is InputEventKey or event is InputEventMouseButton:
		new_kind = "keyboard"
	elif event is InputEventJoypadButton or (event is InputEventJoypadMotion and absf(event.axis_value) > 0.4):
		var name := Input.get_joy_name(event.device).to_lower()
		if "playstation" in name or "dualsense" in name or "ps5" in name or "ps4" in name:
			new_kind = "playstation"
		elif "nintendo" in name or "switch" in name:
			new_kind = "switch"
		else:
			new_kind = "xbox"
	if new_kind != kind:
		kind = new_kind
		device_changed.emit(kind)
```

Prompt widgets listen to `device_changed` and swap icon textures (Kenney's input prompts pack is CC0: [[Free Game Assets & Licences]]). On Steam, Steam Input can report the real controller type and glyphs (**unverified** API details).

## 8. World-space UI: health bars and damage numbers

Not run — check before use.

```gdscript
# damage_number.gd  (Label in a scene; spawned into a CanvasLayer or as a child of the world)
extends Label

func popup(amount: int, world_pos: Vector2, crit := false) -> void:
	text = str(amount)
	global_position = world_pos + Vector2(randf_range(-8, 8), -16)
	modulate = Color(1, 0.85, 0.2) if crit else Color.WHITE
	scale = Vector2.ONE * (1.6 if crit else 1.0)
	pivot_offset = size / 2
	var t := create_tween().set_parallel(true)
	t.tween_property(self, "global_position:y", global_position.y - 36, 0.6).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	t.tween_property(self, "scale", Vector2.ONE, 0.15)
	t.tween_property(self, "modulate:a", 0.0, 0.3).set_delay(0.3)
	await t.finished
	queue_free()          # or return to a pool when many enemies are hit
```

In 3D (Godot), use a `Label3D` with *Billboard* on, or project with `camera.unproject_position()` into a 2D overlay (text stays crisp and same size). Unity: a world-space Canvas per enemy is costly at scale; for many enemies, one screen-space canvas and `Camera.WorldToScreenPoint` each frame, or pooled TextMeshPro objects.

Not run — check before use.

```csharp
// Unity: screen-space health bar that follows a 3D enemy
public class FollowBar : MonoBehaviour
{
    [SerializeField] Transform target;          // enemy head bone or anchor
    [SerializeField] Vector3 worldOffset = new(0, 2f, 0);
    RectTransform rt; Camera cam;
    void Awake() { rt = (RectTransform)transform; cam = Camera.main; }
    void LateUpdate()
    {
        Vector3 sp = cam.WorldToScreenPoint(target.position + worldOffset);
        bool visible = sp.z > 0;                // behind the camera -> hide
        rt.gameObject.SetActive(visible);
        if (visible) rt.position = sp;          // for a Screen Space - Overlay canvas
    }
}
```

## 9. Unreal UMG with C++ binding

Not run — check before use.

```cpp
// HUDWidget.h  (C++ base; a Widget Blueprint subclasses it and lays out the visuals)
#pragma once
#include "Blueprint/UserWidget.h"
#include "HUDWidget.generated.h"
class UProgressBar; class UTextBlock;

UCLASS()
class MYGAME_API UHUDWidget : public UUserWidget
{
    GENERATED_BODY()
public:
    UFUNCTION() void HandleHealthChanged(float Current, float Max);
protected:
    UPROPERTY(meta=(BindWidget)) TObjectPtr<UProgressBar> HealthBar;   // must exist in the WBP with this name
    UPROPERTY(meta=(BindWidget)) TObjectPtr<UTextBlock> HealthText;
};

// HUDWidget.cpp
#include "HUDWidget.h"
#include "Components/ProgressBar.h"
#include "Components/TextBlock.h"
void UHUDWidget::HandleHealthChanged(float Current, float Max)
{
    HealthBar->SetPercent(Max > 0 ? Current / Max : 0);
    HealthText->SetText(FText::AsNumber(FMath::RoundToInt(Current)));
}
// Bind once: HealthComp->OnHealthChanged.AddDynamic(HUD, &UHUDWidget::HandleHealthChanged);
```

Avoid UMG "property bindings" (the Bind dropdown) for anything that changes rarely: they evaluate every frame. Use events as above.

## 10. Text and localisation

- Use one font system (Godot `Label`/`RichTextLabel` with a theme font; Unity TextMeshPro or UI Toolkit; Unreal `FText`).
- Never concatenate translated strings; use format placeholders: `tr("COINS_FMT").format({"n": coins})`.
- Leave 30–40% extra space for longer languages (German, Russian) (rule of thumb).
- Godot: CSV/PO translations + `tr()`. Unity: Localization package (String Tables). Unreal: built-in localisation dashboard.
- Include fallback fonts for CJK if you localise to those languages.
- Pseudo-localisation (Godot has it in Project Settings → Internationalization) catches clipped text early. More: [[Localisation for Desktop Apps]].

## 11. Performance notes

- uGUI rebuilds a whole Canvas when any child changes: split static and frequently-updated UI into **separate Canvases**.
- Disable `Raycast Target` on images/text that don't need clicks.
- Avoid updating text every frame; update on change (events) or throttle.
- Godot: hide off-screen menus (`visible = false`) rather than leaving them transparent; keep the HUD on a `CanvasLayer`.
- Avoid layout thrash from containers resizing every frame (e.g. a timer label in an `HBoxContainer` whose width changes): give it a fixed minimum size or use a monospace digit font.
- Profile UI cost like anything else: [[Performance and Profiling in Engines]].

## Checklist
- [ ] Reference resolution set; tested at 1280×800, 1920×1080, 2560×1080, 3840×2160.
- [ ] Every screen has a default focus and Back/Cancel handling.
- [ ] Glyphs switch between keyboard and controller.
- [ ] Pause works while gameplay is frozen; UI uses unscaled time.
- [ ] UI scale and text size options exist.
- [ ] No text built by concatenation; all strings in translation tables.
- [ ] Damage numbers/health bars pooled if dozens appear at once.

## 12. Godot Control properties you touch every day

| Property / method | What it does | Typical value |
|---|---|---|
| `set_anchors_preset(Control.PRESET_FULL_RECT)` | Anchor to the parent's edges | Full rect for screen roots |
| `size_flags_horizontal` / `size_flags_vertical` | Fill / Expand / Shrink Center / Shrink End inside containers | `SIZE_EXPAND_FILL` for the "spacer" child |
| `custom_minimum_size` | Minimum size the container must give | Fixed width for score digits (no layout thrash) |
| `mouse_filter` | `STOP` (eats input), `PASS` (handles and passes up), `IGNORE` | `IGNORE` on decorative `TextureRect`/`ColorRect` |
| `focus_mode` | `FOCUS_NONE`, `FOCUS_CLICK`, `FOCUS_ALL` | `FOCUS_ALL` for every button a pad must reach |
| `focus_neighbor_top/bottom/left/right`, `focus_next/previous` | Explicit pad/keyboard navigation | Set when automatic neighbours pick the wrong control |
| `grab_focus()`, `get_viewport().gui_get_focus_owner()` | Set/read focus | Call `grab_focus()` on every screen open |
| `pivot_offset` | Origin for `scale`/`rotation` | `size / 2` for pop animations |
| `theme_type_variation` | Use a named variation from the project Theme | `"TitleLabel"`, `"DangerButton"` |
| `get_window().content_scale_factor` | Global UI scale multiplier (with `canvas_items` stretch) | 0.8–1.5 from a settings slider |
| `auto_translate_mode` (4.3+) | Whether `text` passes through `tr()` | Disable on labels that show numbers or player names |

### Fonts that stay sharp at every scale
- Use a **dynamic font** (`.ttf`/`.otf` → `FontFile`) for UI text, not bitmap fonts, unless the game is pixel art at integer scale.
- For text that scales a lot (damage numbers, title pops), enable **Multichannel Signed Distance Field** on the font import (*Rendering → MSDF* in the Import dock) so it stays crisp when tweened to 1.5×.
- Keep body text at 24 px or more at 1080p for readability on a Steam Deck screen (rule of thumb; Valve's guidance is about legibility at 1280×800, **unverified** exact number).

## Worked example

**Goal:** give Orb Rush ([[Build a Small Game Start to Finish in Godot]]) a proper menu flow that works with mouse, keyboard and controller: a **screen stack** (Main → Options → Controls, and Pause over gameplay), **Back** on Esc/B that pops one level, **focus memory** so returning to Options lands on the button you left from, a **UI scale** slider, and **device-aware prompts** ("Press [A] to retry" vs "Press [R] to retry"). The walkthrough's single-scene menu becomes reusable screens.

### 1. Screen base and stack

Not run — check before use.

```gdscript
# scripts/ui/screen.gd  (base class for every menu screen: a full-rect Control)
class_name Screen
extends Control
@export var first_focus: Control
var _last_focus: Control

func on_open() -> void:
	visible = true
	var f := _last_focus if is_instance_valid(_last_focus) else first_focus
	if f: f.grab_focus()

func on_cover() -> void:                       # another screen opened on top
	_last_focus = get_viewport().gui_get_focus_owner()
	visible = false

func on_close() -> void:
	visible = false
```

Not run — check before use.

```gdscript
# scripts/ui/screen_stack.gd  (autoload "Screens": a CanvasLayer, layer 10, Process Mode Always)
extends CanvasLayer
var _stack: Array[Screen] = []

func push(scene: PackedScene) -> Screen:
	if not _stack.is_empty():
		_stack.back().on_cover()
	var s := scene.instantiate() as Screen
	add_child(s)
	_stack.append(s)
	s.on_open()
	Audio.play("click")
	return s

func pop() -> void:
	if _stack.is_empty(): return
	var top: Screen = _stack.pop_back()
	top.on_close()
	top.queue_free()
	if not _stack.is_empty():
		_stack.back().on_open()               # restores remembered focus
	elif Game.state == Game.State.PAUSED:
		Game.toggle_pause()                   # popping the pause screen resumes
	Audio.play("click", 0.9)

func clear() -> void:
	while not _stack.is_empty():
		var s: Screen = _stack.pop_back(); s.queue_free()

func _unhandled_input(e: InputEvent) -> void:
	if e.is_action_pressed("ui_cancel") and (_stack.size() > 1 or Game.state == Game.State.PAUSED):
		pop()
		get_viewport().set_input_as_handled()
```

Pause becomes `Game.toggle_pause(); Screens.push(preload("res://scenes/ui/pause_screen.tscn"))` in `main.gd`. The root main menu stays at the bottom of the stack and is not popped by Back, so a controller player can't Back out of the game by accident.

### 2. Options screen with a UI scale slider

Not run — check before use.

```gdscript
# scripts/ui/options_screen.gd  (extends Screen; children %UiScale HSlider 0.8..1.5 step 0.05, %Controls Button, %Back Button)
extends Screen

func _ready() -> void:
	%UiScale.value = float(Saves.get_setting("ui_scale", 1.0))
	%UiScale.drag_ended.connect(func(_changed: bool): _apply_scale(%UiScale.value))   # apply on release, not every tick
	%Controls.pressed.connect(func(): Screens.push(preload("res://scenes/ui/controls_screen.tscn")))
	%Back.pressed.connect(Screens.pop)

func _apply_scale(v: float) -> void:
	get_window().content_scale_factor = v
	Saves.set_setting("ui_scale", v)
```

Applying on `drag_ended` matters: rescaling the UI while the player drags moves the slider under their cursor. Keyboard and pad users change the value with arrows, which don't fire `drag_ended`, so also apply on `focus_exited`. Apply the saved scale at startup in `Saves._ready()`.

Note `content_scale_factor` scales the **whole** canvas, including gameplay sprites drawn on the root viewport. Orb Rush's arena is drawn in world space under a `Camera2D`, so to scale only the UI, keep HUD and menus on `CanvasLayer`s and apply the scale to their root controls' `scale` (with `pivot_offset` at the top-left) instead; choose one approach and test both 1280×800 and 2560×1440.

### 3. Device-aware prompts

Not run — check before use.

```gdscript
# scripts/ui/prompt_label.gd  (RichTextLabel with bbcode_enabled; text uses {retry} style tokens)
extends RichTextLabel
@export_multiline var template := "Press {retry} to retry"
const ICONS := {
	"keyboard": {"retry": "res://assets/prompts/key_r.png", "back": "res://assets/prompts/key_esc.png"},
	"xbox": {"retry": "res://assets/prompts/xbox_a.png", "back": "res://assets/prompts/xbox_b.png"},
	"playstation": {"retry": "res://assets/prompts/ps_cross.png", "back": "res://assets/prompts/ps_circle.png"},
}

func _ready() -> void:
	InputDevice.device_changed.connect(func(_k): _refresh())
	_refresh()

func _refresh() -> void:
	var set: Dictionary = ICONS.get(InputDevice.kind, ICONS["xbox"])
	var t := tr(template)
	for key in set:
		t = t.replace("{%s}" % key, "[img=32]%s[/img]" % set[key])
	text = t
```

`InputDevice` is the autoload from section 7; the prompt images can come from Kenney's CC0 input prompts ([[Free Game Assets & Licences]]). The `tr(template)` call keeps the sentence translatable while the token stays in place, so German can reorder words around the icon (section 10).

### 4. Wiring the game-over panel

In `hud.gd`, replace the `%Retry` focus line with a `PromptLabel` under the score: when the state becomes `GAME_OVER`, show it and `grab_focus()` on `%Retry` as before. Pad players see the A glyph, keyboard players see R, and both work because `restart` is bound to both.

**Check it works:** with a pad only (unplug the mouse): open Options from the menu, go to Controls, press B twice: you return to the main menu with **Options** focused, not Play. Pause mid-run with Start, press B: the game resumes. Touch the keyboard: prompts switch to key glyphs within a frame. Set UI scale to 1.5 on a 1280×800 window: nothing clips.


## What great looks like (measurable UI polish bar)

"Looks sleek" is vague; these numbers are checkable. Visual targets to copy from: [[Sleek Game and Roblox UI References]], [[Game HUD References]], [[Game Menus Shops and Inventory References]].

| Area | Bar | How to check |
|---|---|---|
| Text size | Body text ≥ 24 px at 1080p on PC, ≥ 28 px for TV/couch and Steam Deck, never below 18 px; a text scale option of 80–150% | Screenshot at 1280×800 and read it at arm's length |
| Contrast | Text ≥ 4.5:1 against what's behind it (use a panel or outline over gameplay) | Contrast checker on a screenshot |
| Touch targets | ≥ 44×44 pt (iOS) / 48×48 dp (Android), 8 dp apart | Overlay a grid in a debug build |
| States | Every interactive element has normal, hover, focused, pressed, disabled; focus is visible with a controller (not only colour) | Tab/D-pad through every screen |
| Response time | Visual feedback on press within 1 frame; screen transitions 150–300 ms; nothing blocks input for more than 300 ms without a spinner | Record at 60 fps and count frames |
| Motion | Ease-out for entering, ease-in for leaving; overshoot (back/elastic) only on rewards; reduce-motion setting disables shake, zoom and parallax | Toggle the setting and replay |
| Sound | Confirm, back, error and reward sounds exist and differ; hover quiet or absent | Play with eyes closed |
| Navigation | Every screen opens with a focused element, Back always works, focus returns to the button that opened a submenu | Controller-only playthrough |
| Layout | No overlap or clipping at 16:9, 16:10, 21:9, 4:3, 9:19.5 (mobile), and with German (+35% text) and pseudo-localised strings | Pseudo-locale run |
| Consistency | One spacing scale (4/8 px steps), at most 2 typefaces, 1 accent colour for "primary action" | Design-token file ([[Design Tokens Starter Kit - CSS, Tailwind and XAML]]) |

## UI motion recipes (Godot 4.6/4.7, complete)

Juice in menus follows the same rules as gameplay juice ([[Game Feel and Juice]], [[Motion and Micro-interactions]]), but faster and quieter.

### Juicy button

Scales up slightly on hover/focus, squashes on press, plays a sound, and respects a reduce-motion setting. Use it as the script on every `Button` (or make a scene `JuicyButton.tscn`).

Not run — check before use.

```gdscript
# juicy_button.gd
class_name JuicyButton
extends Button

@export var hover_scale := 1.06
@export var press_scale := 0.94
@export var tween_time := 0.08
@export var click_sound: AudioStream

var _tween: Tween

func _ready() -> void:
	pivot_offset = size / 2.0                    # scale from the centre
	resized.connect(func() -> void: pivot_offset = size / 2.0)
	mouse_entered.connect(_set_target.bind(hover_scale))
	mouse_exited.connect(_on_unhover)
	focus_entered.connect(_set_target.bind(hover_scale))
	focus_exited.connect(_on_unhover)
	button_down.connect(_set_target.bind(press_scale))
	button_up.connect(_on_button_up)
	pressed.connect(_on_pressed)

func _on_unhover() -> void:
	if not has_focus():
		_set_target(1.0)

func _on_button_up() -> void:
	_set_target(hover_scale if (has_focus() or is_hovered()) else 1.0)

func _on_pressed() -> void:
	if click_sound:
		Audio.play_ui(click_sound)               # your audio autoload; UI bus, PROCESS_MODE_ALWAYS

func _set_target(s: float) -> void:
	if Settings.reduce_motion:                   # your settings autoload
		scale = Vector2.ONE
		return
	if _tween and _tween.is_valid():
		_tween.kill()
	_tween = create_tween().set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	_tween.tween_property(self, "scale", Vector2(s, s), tween_time)
```

Inside containers, scaling a child doesn't change layout (scale is visual only), so neighbours don't jump. If the button sits in a `ScrollContainer`, keep `hover_scale` ≤ 1.05 or it clips. Godot 4.7's new Control offset transform properties may be a cleaner home for this (**unverified** names).

### Score count-up with a punch

Not run — check before use.

```gdscript
# count_label.gd - counts from the shown value to the new one, punches on change
extends Label

var shown := 0
var _tween: Tween

func set_value(target: int) -> void:
	if _tween and _tween.is_valid():
		_tween.kill()
	var duration := clampf(abs(target - shown) / 200.0, 0.15, 0.8)   # bigger jumps take longer, capped
	_tween = create_tween().set_parallel(true)
	_tween.tween_method(_apply, shown, target, duration).set_trans(Tween.TRANS_QUART).set_ease(Tween.EASE_OUT)
	pivot_offset = size / 2.0
	scale = Vector2(1.2, 1.2)
	_tween.tween_property(self, "scale", Vector2.ONE, 0.2).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)

func _apply(v: int) -> void:
	shown = v
	text = "%d" % v       # use a monospaced-digit font (or tabular figures) so the label doesn't wobble
```

### Screen transition (fade + slide) for a screen stack

Not run — check before use.

```gdscript
# screen_base.gd (excerpt) - pairs with the screen stack in the worked example
func play_in() -> void:
	visible = true
	modulate.a = 0.0
	position.y = 24.0
	var t := create_tween().set_parallel(true).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_OUT)
	t.tween_property(self, "modulate:a", 1.0, 0.18)
	t.tween_property(self, "position:y", 0.0, 0.22)
	await t.finished
	_default_focus().grab_focus()            # focus only after the screen is visible

func play_out() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE   # no double clicks while leaving
	var t := create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN)
	t.tween_property(self, "modulate:a", 0.0, 0.12)
	await t.finished
	visible = false
	mouse_filter = Control.MOUSE_FILTER_STOP
```

Leaving is faster than entering (120 ms vs 180–220 ms); players feel menus as responsive when exits are quick.

## Second worked example: the same screen stack in a Roblox game (Luau)

**Goal:** show that the screen-stack pattern carries across engines. A Roblox experience with a Shop, Inventory and Settings screen, opened from HUD buttons or gamepad, where Back (B button, Escape is reserved by Roblox, so use **Backspace** or a close button) closes the top screen. Roblox UI building details are in [[UI Development]] and the Roblox UI references in [[Roblox UI References]].

Not run — check before use (Luau, `--!strict`, LocalScript under `StarterPlayerScripts`).

```lua
--!strict
-- ScreenStack.lua (ModuleScript in ReplicatedStorage)
local GuiService = game:GetService("GuiService")
local TweenService = game:GetService("TweenService")

export type Screen = {
	frame: Frame,
	defaultSelection: GuiObject?,
	lastSelection: GuiObject?,
}

local ScreenStack = {}
local stack: { Screen } = {}
local INFO_IN = TweenInfo.new(0.18, Enum.EasingStyle.Cubic, Enum.EasingDirection.Out)
local INFO_OUT = TweenInfo.new(0.12, Enum.EasingStyle.Cubic, Enum.EasingDirection.In)

local function show(screen: Screen)
	local f = screen.frame
	f.Visible = true
	local scale = f:FindFirstChildOfClass("UIScale") or Instance.new("UIScale", f)
	scale.Scale = 0.94
	TweenService:Create(scale, INFO_IN, { Scale = 1 }):Play()
	GuiService.SelectedObject = screen.lastSelection or screen.defaultSelection   -- gamepad focus
end

function ScreenStack.push(screen: Screen)
	local top = stack[#stack]
	if top then
		top.lastSelection = GuiService.SelectedObject :: GuiObject?   -- remember where focus was
		top.frame.Visible = false
	end
	table.insert(stack, screen)
	show(screen)
end

function ScreenStack.pop()
	local top = table.remove(stack)
	if not top then return end
	local scale = top.frame:FindFirstChildOfClass("UIScale")
	if scale then
		local tween = TweenService:Create(scale, INFO_OUT, { Scale = 0.94 })
		tween:Play()
		tween.Completed:Wait()
	end
	top.frame.Visible = false
	local below = stack[#stack]
	if below then show(below) else GuiService.SelectedObject = nil end
end

function ScreenStack.depth(): number
	return #stack
end

return ScreenStack
```

```lua
--!strict
-- UIController.client.lua (LocalScript)
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ScreenStack = require(game:GetService("ReplicatedStorage"):WaitForChild("ScreenStack"))

local gui = Players.LocalPlayer:WaitForChild("PlayerGui"):WaitForChild("Main") :: ScreenGui
local shop = { frame = gui:WaitForChild("Shop") :: Frame, defaultSelection = gui.Shop:WaitForChild("FirstItem") :: GuiObject }

local shopButton = gui:WaitForChild("ShopButton") :: TextButton
shopButton.Activated:Connect(function()
	ScreenStack.push(shop)
end)

ContextActionService:BindAction("UIBack", function(_, state)
	if state == Enum.UserInputState.Begin and ScreenStack.depth() > 0 then
		ScreenStack.pop()
		return Enum.ContextActionResult.Sink
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.KeyCode.ButtonB, Enum.KeyCode.Backspace)
```

**Edge cases:** purchases must be validated on the server, never inside the UI module ([[Client-Server Architecture and Remote Security]]); on phones, keep screens inside `GuiService:GetGuiInset()` / `ScreenInsets` safe areas; disable the jump button while a full-screen menu is open. **Check it works:** open Shop, then Settings from inside it, press B twice: Settings closes, Shop shows with focus on the item you left, then Shop closes.

## Common AI mistakes with game UI

| Mistake | Fix |
|---|---|
| Absolute pixel positions for everything | Anchors + containers (Godot), anchors + Canvas Scaler (Unity), UDim2 scale + `UIAspectRatioConstraint` (Roblox) |
| Menus with no default focus | `grab_focus()` / `EventSystem.SetSelectedGameObject` / `GuiService.SelectedObject` on open |
| Rebuilding the whole inventory list every frame | Rebuild on change events only; pool rows |
| Pause menu frozen because the tree is paused | `process_mode = ALWAYS` (Godot), unscaled time (Unity) |
| Text concatenation (`"You have " + n + " coins"`) | Format strings in translation tables with placeholders and plural rules |
| Decorative overlays eating clicks | `mouse_filter = IGNORE` / `raycastTarget = false` / `Active = false` |
| Tweening `size` or `position` of children inside containers | Tween `scale`, `modulate` or a wrapper `Control` outside the container |
| One giant Canvas in Unity that rebuilds on every timer tick | Split static and dynamic canvases |
| Hard-coded keyboard glyphs ("Press E") | Look up the binding and show the last-used device's glyph |
| "Sleek" achieved with gradients and glows everywhere | Spacing, alignment, one accent colour, consistent motion ([[What Makes a UI Feel Sleek - Patterns and Recipes]]) |

## Pitfalls
- Building menus mouse-only, then retrofitting controller focus at the end.
- Per-node style overrides everywhere instead of a Theme / USS / shared widget styles.
- One giant uGUI Canvas for the whole game.
- Pausing with `timeScale = 0` and wondering why UI animations froze.
- Godot `Control` nodes inside a Node2D scene swallowing mouse input (`mouse_filter = Stop` by default on many controls). Set to *Ignore* for decorative elements.
- World-space canvases for 200 enemies.
- Forgetting that `get_tree().paused` also pauses the pause menu unless its `process_mode` is Always.

## FAQ

**uGUI or UI Toolkit in Unity 6?** uGUI for HUDs, world-space UI and anything heavily animated; UI Toolkit for data-heavy menus, settings and editor tools. Mixing both in one game is common (section 1).

**What reference resolution should I design at?** 1920×1080 with `canvas_items` stretch and `expand` aspect (Godot) or Canvas Scaler at 1920×1080 (Unity), then test 1280×800, 21:9 and 4K (section 2).

**Why can't my controller reach a button?** It has `focus_mode` none, is hidden behind another control with `mouse_filter = STOP`, or automatic neighbours skip it. Set explicit `focus_neighbor_*` and make sure each screen calls `grab_focus()` on open.

**How do I make the pause menu work while the game is paused?** Godot: `process_mode = PROCESS_MODE_ALWAYS` on the menu (and its tweens run because they belong to it). Unity: `Time.timeScale = 0` plus unscaled time for UI animation.

**How do I show health bars above 200 enemies cheaply?** One overlay layer with pooled bars positioned from world coordinates, or a shader on the enemy sprite; avoid a canvas or `Control` tree per enemy (section 8).

**Where do button glyphs come from?** Kenney's input prompts (CC0) or the platform's own glyph packs; switch them on the last-used device and, on Steam, consider Steam Input's glyph API.

**Should UI text be translated from day one?** Put every string through `tr()`/String Tables from day one even if you ship English only; retrofitting it later means touching every screen (section 10).

**Is `RichTextLabel` slow?** Fine for menus and prompts; avoid rebuilding BBCode every frame. For a ticking timer, use a plain `Label` with a fixed-width font.

**How fast should menu animations be?** Entering 150–250 ms, leaving 100–150 ms, button feedback 60–100 ms. Anything longer than ~300 ms between a press and being able to press again feels sluggish, especially with a controller.

**Where do I find good-looking examples to match?** [[Sleek Game and Roblox UI References]] has 58 annotated references (mobile shops, PC menus, Roblox HUDs) with rebuild hints for Godot, Unity and Roblox.

**Should every button bounce?** No. Small scale changes (≤ 6%) on hover/focus everywhere; bigger overshoot only on rewards, unlocks and confirmations, so they stand out.

## Unverified / changes fast
- Godot 4.7 Control offset transform property names; Unity 6 runtime data binding syntax.
- Steam Deck Verified criteria; Steam Input glyph APIs.

- Text size minimums are platform-holder and accessibility-guideline rules of thumb (Xbox Accessibility Guidelines and similar); exact console requirements are under NDA.
- Roblox `ScreenInsets` / safe-area property names change with Roblox's mobile UI updates.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — "Architecture, events, save systems and UI": Chop Chop's UI and menu flow (Unity), GDQuest Open RPG's Godot UI, and Pixelorama as a large Godot `Control`-based app.
- [[Screen Blueprints - Common App and Web Screens]] — settings and onboarding screen structures that transfer to game menus.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — stack/back behaviour and focus rules, written for apps but the same as a game screen stack.
- [[UI Component Behaviour Specs - Inputs and Selection]] — slider, toggle and focus behaviour specs for settings controls.
- Godot GUI tutorials (containers, themes, focus) — https://docs.godotengine.org/en/stable/tutorials/ui/index.html
- Unity UI Toolkit manual — https://docs.unity3d.com/Manual/UIElements.html
- Kenney input prompts (CC0 glyphs) — https://kenney.nl/assets/input-prompts

- [[Sleek Game and Roblox UI References]] — annotated visual targets for menus, shops and HUDs.
- [[Game HUD References]] · [[Game Menus Shops and Inventory References]] · [[Roblox UI References]]

## Sources
- https://docs.godotengine.org/en/stable/getting_started/step_by_step/signals.html
- https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/manual/QuickStartGuide.html
- https://alternativeto.net/news/2026/6/godot-4-7-adds-arealight3d-asset-store-overhaul-gabe-support-and-hdr-output/ (4.7 Control offset transforms; via search)
- (Other UI system details here are general engine knowledge; no further pages were fetched for this note.)

- Apple Human Interface Guidelines (44 pt targets) and Material Design (48 dp targets) — https://developer.apple.com/design/human-interface-guidelines/ and https://m3.material.io/ (well-established values; not re-fetched 2026-12-01)
- Xbox Accessibility Guidelines (text size and contrast) — https://learn.microsoft.com/gaming/accessibility/guidelines

## Related
- [[Game Accessibility Implementation in Godot, Unity and Unreal]]
- [[Game Localisation Pipeline in Godot, Unity and Unreal]] — string keys, plurals, fonts, pseudo-loc and LQA per engine
- [[Inventory, Items and Crafting Systems in Godot and Unity]] — item defs, inventory logic, equipment and crafting with tests
- [[Game UI Types and HUD Design]] · [[Game Menus Inventory Shop and Onboarding]] · [[Game Input and Readability]]
- [[Save Systems and Settings Menus]] · [[Accessibility Checklist]] · [[Localisation for Desktop Apps]]
- [[Game Feel and Juice]] · [[UI Development]] · [[Game Engines & Gamedev MOC]]
- [[Dialogue and Narrative Tools]] (dialogue boxes, typewriter, choices, localisation)
