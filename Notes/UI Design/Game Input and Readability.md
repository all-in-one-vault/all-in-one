---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, game-ui, input]
source: claude-chat
cssclasses: [sec-uidesign]
type: reference
summary: "Making one game UI work across controller, touch and mouse/keyboard (focus navigation, button mapping incl. Nintendo swap, glyph hot-swap with hysteresis, dead zones, touch control sizes) and keeping text readable on TV, PC, Steam Deck and phones (XAG sizes, outlines, backing plates, subtitles), with Luau and Unity code."
use-when: ["adding controller or touch support to a game or game-adjacent app", "showing the right button prompts for the current device", "sizing on-screen touch controls", "checking text size for TV, PC, Steam Deck or phone", "building subtitles"]
stack: [roblox, luau, unity, csharp, godot, unreal]
level: intermediate
verified: 2026-11-28
---

# Game Input and Readability (Controller, Touch, Mouse, Distance)

How to make one UI work across controller, touch and mouse/keyboard, and how to keep text readable from the couch or on a small phone. Visual focus states are specified in [[Component State Matrix]]; hotkeys for desktop utilities in [[Hotkeys, Audio, Input and RGB]].

> [!summary] TL;DR
> - **Plan inputs at the start.** Support the platform default (touch on phones, M+K on PC, controller on console) and auto-detect devices.
> - **Controller UI = focus.** Exactly one focused element, obvious from 3 m (scale 1.05–1.1 + border/glow), predictable D-pad moves, focus remembered, never hover-only.
> - **Mapping:** bottom face = confirm, right face = back (on **Nintendo** the positions swap: A is the right button), shoulders = tabs, Menu = pause. Show the **active device's glyphs** and switch them on the last real input.
> - **Touch:** floating stick left, camera drag right, frequent buttons ≥ 44 pt (main action 64–80 pt), menus ≥ 28 pt, visible press state + haptics, everything inside safe areas.
> - **Text:** ≥ 26 px at 1080p console, ≥ 18 px at 1080p PC, scalable to 200 %; outline (≈ 1–2 px at 1080p) or 50–75 % black plate over scenes; subtitles ~38–42 characters per line, 2 lines max.

## Use this note when
- You're adding a second input method or building a cross-platform game.
- You need minimum text sizes or a subtitle spec.
- Read instead: [[Mobile Layout and Navigation]] for app (non-game) touch layout, [[Accessibility Checklist]] for the full accessibility list, [[Game UI Types and HUD Design]] for HUD placement.

## Plan input early

- Decide which devices you support during planning. Designing mouse-first and bolting on a controller later gives weak navigation (Unity, plus secondary game-UI guides).
- Always support the platform's **default** input: touch on iPhone/iPad, keyboard and mouse on Mac/PC, the remote on Apple TV. Not everyone owns a controller (Apple).
- Detect connected controllers automatically. No manual setup.
- **Hot-swap glyphs:** prompts must match the device **currently** in use (Xbox vs PlayStation vs Switch vs keyboard), and update the moment the player switches.
- **Hysteresis:** switch only on a *meaningful* input (button press, stick beyond the dead zone, key press, mouse move > ~4–8 px or click). Otherwise prompts flicker when a controller stick drifts while the player uses the mouse. Valve lists flipping glyphs as a common Steam Deck problem.
- **Steam Input** can remap anything to anything; read the glyph for the *action* from Steam Input where possible instead of assuming a layout.

## Controller (and TV remote)

**Focus is everything.** There must be exactly one clearly focused element at all times, visible without relying on colour alone (scale, outline, glow or a background change).
- D-pad and stick movement between elements must be predictable: spatial (up goes up), with no dead ends and with deliberate wrap behaviour.
- Remember focus when returning to a screen or tab.
- Never require hover. Tooltips and actions that only appear on mouse hover are invisible to controller and touch players.
- Scroll containers scroll to keep the focused item visible with ~1 item of margin.
- Stick navigation: first move on press, repeat after ~400 ms, then every ~100–150 ms while held (convention, unverified exact).
- Large grids: shoulders/triggers page by a row-group or tab; hold to accelerate.

**Standard UI button mapping** (Apple HIG, matching console conventions):

| Button | UI behaviour |
|---|---|
| A (bottom face) | Activate / confirm |
| B (right face) | Cancel / back |
| X / Y (left / top face) | Secondary actions (sort, details, delete) shown in a prompt bar |
| Left / right shoulder | Previous / next tab or section |
| Left / right trigger | Previous / next sub-tab or page |
| Stick / D-pad | Move selection |
| Right stick | Scroll a details panel or rotate a preview |
| Menu / Start | Pause or settings |
| View / Select | Map, scoreboard, or secondary menu |
| Home / logo | Reserved for the system |

Notes:
- **Nintendo Switch:** confirm is **A** but A is the **right** face button and B (back) the bottom one, the reverse of Xbox positions. Use the platform's glyph and position conventions per platform.
- Japanese PlayStation convention historically swapped confirm and back (Circle = confirm); PS5 standardised Cross = confirm worldwide (widely reported; check the platform's current requirements, unverified for current certification).
- Use glyph **symbols** rather than written button names. Make glyphs scale with text, and keep the letter inside a glyph at the minimum text size (XAG 101).
- Allow remapping. Accessibility advocates name it as one of the most requested features, and nothing should be hardcoded, including "press any button" on the title screen (PC Gamer, GAG).
- **Prompt bar** at the bottom of menus: `Ⓐ Select  Ⓑ Back  Ⓨ Sort` — glyph 28–36 px, label 20–24 px at 1080p.

### Stick dead zones and sensitivity

| Setting | Typical default | Range to expose |
|---|---|---|
| Inner dead zone (radial) | 10–15 % | 0–30 % |
| Outer dead zone | 5 % | 0–15 % |
| Response curve | Exponential (~2.0) for aiming, linear for movement | Linear / exponential / custom |
| Look sensitivity X/Y | Separate sliders | 1–100 or 0.1–10× |
| Trigger threshold | 10–20 % | 0–50 % |
| Vibration | 100 % | 0–100 % + off |

Use **radial** (not per-axis) dead zones for sticks, or diagonal movement feels sticky. (Values are common defaults, **unverified** as standards.)

## Touch (mobile games)

From Apple's game-controls guidance:
- **Movement on the left, camera on the right.** Use a **floating thumbstick** that appears where the thumb lands, and direct touch-drag for the camera.
- Put frequent buttons near the resting right thumb, outside the movement and camera circles. Put menus and secondary controls at the **top**.
- Minimum sizes: **44×44 pt** for frequent controls and **28×28 pt** for menus.
- Give each press a visible state that shows even under the finger (glow or enlarge beyond the thumb), plus sound and **haptics**.
- Use **action icons** (a sword, a hand) instead of "A / X / R1" labels.
- Show and hide controls by context to reduce clutter. Prefer tapping world objects directly over adding more buttons.
- Combine actions: tap vs hold, double-tap, walk and sprint on one stick.
- Stay out of the safe-area edges: Dynamic Island, home indicator and rounded corners.
- Offer layout customisation (button size, opacity, position), plus a haptics toggle and sensitivity controls (GAG).

### Touch control size guide (points; ×2–3 for pixels)

| Control | Size |
|---|---|
| Floating stick base | 100–140 pt diameter, knob 44–60 pt; activation zone = left 40–50 % of screen |
| Main action (attack/jump) | 64–80 pt |
| Secondary actions / skills | 44–56 pt, arranged in an arc around the main action, 8–16 pt gaps |
| Menu / pause / settings | 36–44 pt (≥ 28 pt min), top corners inside safe area |
| Edge margin | ≥ 16–24 pt from safe-area edges |
| Opacity | 40–70 % idle, 90–100 % pressed |

(Sizes beyond Apple's 44/28 pt minimums are conventions from popular mobile games, **unverified**.)

## Mouse and keyboard

- Prefer **single-key** commands with mnemonics (I = Inventory, M = Map) and put the main action on Space (Apple).
- Cluster related bindings near WASD and use number keys for categories.
- **Let players rebind everything**, including UI keys, and show conflicts clearly.
- Support hover, tooltips, right-click and scroll, but keep a non-hover path to every action.
- Make cursor hit boxes generous (Fitts's law) and keep tooltips from covering what they describe.
- Show keyboard glyphs as keycaps (`[E] Open`), and use the **physical key position** (scan code) for WASD so AZERTY users get ZQSD automatically, while displaying the localised key name.
- Esc: closes the top menu, then opens pause. Never make Esc quit the game.

## Readability at distance and on small screens

**Minimum default text sizes, Xbox Accessibility Guideline 101.** Measured as body height (ascender top to descender bottom):

| Platform | Minimum default |
|---|---|
| Console (TV) | **26 px at 1080p**, 52 px at 4K |
| PC / VR | **18 px at 1080p**, 36 px at 4K |
| Mobile / streaming | 18 px at 100 DPI, 36 px at 200 DPI, 72 px at 400 DPI (about a 5.5″ 1080p phone). Scale linearly |

Apple's equivalents: tvOS 29 pt default (23 pt min), iOS 17 pt (11 pt min).

**Steam Deck** (1280×800, 7″): Valve checks text legibility, correct controller glyphs, an on-screen keyboard for text entry (required for Verified), and support for aspect ratios beyond 16:9/16:10. The often-quoted "≥ 9 px at 1280×800" minimum is **unverified**; design for ≥ 12–14 px body (≈ 18–21 px at 1080p-equivalent) and test on the device.

- Let text scale to **200 %** of the minimums without loss of content or function, with scrolling in one direction only (XAG 101).
- Offer at least one **sans-serif** option and a plain alternative to stylised fonts. Use sentence case for sentences, not all caps.
- For blocks of text: ≤ 80 characters per line (40 for CJK), line spacing 1.5, paragraph spacing at least 2× line spacing, letter spacing ≥ 0.12× font size, word spacing ≥ 0.16× (XAG, mirroring WCAG 1.4.12).
- Keep text readable over any background with an **outline**, **drop shadow** or **semi-opaque backing plate**. XAG cites in-world prompts with a black outline.
- Test from the real distance: sit about 3 m (10 ft) from a TV, and test on the smallest supported phone held at arm's length.

### Text treatment over gameplay

| Technique | Spec | Use |
|---|---|---|
| Outline / stroke | 1–2 px at 1080p (≈ 6–10 % of font size), dark `#000000` at 80–100 % | Short labels, numbers, names |
| Drop shadow | 0 1–2 px offset, 2–4 px blur, 60–80 % black | Subtle HUD text |
| Backing plate | Rounded rect, 50–75 % black, padding 0.4–0.6 em × 0.2–0.3 em | Subtitles, tooltips, prompts |
| Letterbox band | Full-width 60–80 % band | Long dialogue, cutscenes |

### Subtitle spec

| Property | Default | Options |
|---|---|---|
| Size | ≥ 26 px at 1080p console (≈ 4.6 % of screen height is a common broadcast target, unverified) | Small / Medium / Large / Extra large (up to 200 %) |
| Lines | Max 2 lines, ~38–42 characters per line (secondary guides; unverified primary source) | — |
| Position | Bottom-centre, above HUD | Top option for games with bottom HUD |
| Background | Off / 50 % / 75 % / opaque | — |
| Speaker | Name in colour + text label ("KAI: …") | Toggle |
| Sound captions | `[explosion to the left]` | Toggle separately from dialogue |
| Timing | ≥ 1.5 s on screen; reading speed ~15–17 characters per second | — |

## Code

Not run — check before use.
```lua
--!strict
-- Roblox: glyph hot-swap with hysteresis (ignore tiny mouse moves / stick drift)
local UserInputService = game:GetService("UserInputService")

export type Device = "KeyboardMouse" | "Gamepad" | "Touch"
local current: Device = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled and "Touch" or "KeyboardMouse"
local changed = Instance.new("BindableEvent")

local STICK_DEADZONE = 0.25
local MOUSE_MOVE_MIN = 6 -- pixels

local function set(d: Device)
	if d ~= current then current = d; changed:Fire(d) end
end

UserInputService.InputBegan:Connect(function(input)
	local t = input.UserInputType
	if t == Enum.UserInputType.Touch then set("Touch")
	elseif t == Enum.UserInputType.Keyboard or t == Enum.UserInputType.MouseButton1 or t == Enum.UserInputType.MouseButton2 then set("KeyboardMouse")
	elseif t.Name:match("^Gamepad") then set("Gamepad") end
end)

UserInputService.InputChanged:Connect(function(input)
	local t = input.UserInputType
	if t == Enum.UserInputType.MouseMovement and input.Delta.Magnitude >= MOUSE_MOVE_MIN then
		set("KeyboardMouse")
	elseif t.Name:match("^Gamepad") and input.Position.Magnitude >= STICK_DEADZONE then
		set("Gamepad")
	end
end)

return {
	get = function(): Device return current end,
	Changed = changed.Event, -- update every prompt label/icon when this fires
}
```
For Xbox vs PlayStation glyph art, `UserInputService:GetImageForKeyCode(keyCode)` returns Roblox's platform-correct image for a gamepad key (check availability for your target).

Not run — check before use.
```csharp
// Unity (Input System + PlayerInput component): swap prompt sprites when the control scheme changes
using UnityEngine;
using UnityEngine.InputSystem;

public class PromptGlyphs : MonoBehaviour
{
    [SerializeField] PlayerInput playerInput;
    [SerializeField] UnityEngine.UI.Image confirmIcon;
    [SerializeField] Sprite keyboardEnter, xboxA, psCross, switchA;

    void OnEnable()  => playerInput.onControlsChanged += Refresh;
    void OnDisable() => playerInput.onControlsChanged -= Refresh;
    void Start()     => Refresh(playerInput);

    void Refresh(PlayerInput input)
    {
        var device = input.devices.Count > 0 ? input.devices[0] : null;
        confirmIcon.sprite = device switch
        {
            UnityEngine.InputSystem.DualShock.DualShockGamepad => psCross,
            UnityEngine.InputSystem.Switch.SwitchProControllerHID => switchA,
            Gamepad => xboxA,
            _ => keyboardEnter,
        };
    }
}
```
(Device class names and namespaces depend on the Input System package version; Switch support may need an extra package. Verify before use.)

## Roblox specifics: sizes per device

Roblox scales the viewport, not the text, so set sizes per device class. Values below are suggested working defaults (**unverified** as Roblox guidance; test with the Studio Device emulator).

| Device class (detect via viewport + last input) | Viewport (typical) | Body text | Button height | Focus treatment |
|---|---|---|---|---|
| Phone landscape | ~667–932 × 375–430 | 18–20 px | ≥ 48 px | n/a (touch) |
| Tablet | ~1024–1366 × 768–1024 | 20 px | 48–56 px | n/a |
| PC | 1920 × 1080 | 18 px | 40–48 px | Hover + `SelectionImageObject` when gamepad used |
| Console / TV | 1920 × 1080 (10-foot) | 26 px+ | 56–64 px | Scale 1.08 + 4 px stroke `#03EDF7` |

- Use one `UIScale` on the root driven by `viewportSize.Y / 1080` clamped to 0.6–1.3, then add a **text-size bonus** for phones (×1.15) because the physical screen is small.
- Gamepad: set `GuiService.SelectedObject` when a menu opens; use `NextSelectionUp/Down/Left/Right` only where the automatic spatial guess is wrong; set `Selectable = false` on decorative frames so focus never lands on them.
- Respect the top bar: `ScreenGui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets` for interactive UI; full-bleed backgrounds can use `None`.

## Worked example

**Roblox shop: one screen that works on phone (touch), PC (mouse) and Xbox (gamepad).**

Layout (1080p reference): modal 960 × 600 centred, `#0F1217` panel, radius 16, header 64 px with tabs (Pets · Boosts · Passes), grid of 3 × 2 tiles 280 × 220 with 16 px gaps, prompt bar 48 px at the bottom (gamepad only).

| Element | Touch | Mouse | Gamepad |
|---|---|---|---|
| Open shop | HUD button 64 px left rail | Same + key `B`(rebindable) | View button, or focus HUD button and press A |
| Tabs | Tap | Click | LB / RB; selected tab underline 3 px `#03EDF7` |
| Tile focus | — | Hover: `UIStroke` 2 px `#23272C` → `#9498A0` | Scale 1.06 + 4 px `#03EDF7` stroke, focus remembered per tab |
| Buy | Button 100 % tile width, 48 px tall, lime `#8CF834` / `#0A0D13` text | Same | A on focused tile buys (opens confirm) |
| Details | Long-press 500 ms | Right-click or hover tooltip | Y opens details panel |
| Close | X 48 × 48 top-right inside safe area | Esc or X | B |
| Prompt bar | hidden | hidden | `Ⓐ Buy  Ⓨ Details  Ⓑ Close  LB/RB Tabs` glyphs 32 px, labels 22 px `#B4B7BE` |

Text: tile name 22 px `#FAFAFB`, price 24 px bold with coin icon 24 px, "Owned" 18 px `#9498A0` + check icon. Over the 3D world the HUD counter uses a 2 px `#0A0D13` stroke; inside the modal no stroke is needed (solid panel).

Not run — check before use.
```lua
--!strict
-- Shop open/close focus handling + prompt bar visibility by device
local GuiService = game:GetService("GuiService")
local InputDevice = require(script.Parent.InputDevice) -- the hysteresis module above

local Shop = {}
local lastFocusedByTab: { [string]: GuiObject } = {}

function Shop.open(root: Frame, firstTile: GuiObject, promptBar: Frame, tabName: string)
	root.Visible = true
	promptBar.Visible = InputDevice.get() == "Gamepad"
	if InputDevice.get() == "Gamepad" then
		GuiService.SelectedObject = lastFocusedByTab[tabName] or firstTile
	end
end

function Shop.rememberFocus(tabName: string)
	local sel = GuiService.SelectedObject
	if sel then lastFocusedByTab[tabName] = sel end
end

function Shop.close(root: Frame, returnTo: GuiObject?)
	root.Visible = false
	if InputDevice.get() == "Gamepad" then
		GuiService.SelectedObject = returnTo -- back to the HUD shop button, never nil mid-menu
	end
end

InputDevice.Changed:Connect(function(device)
	-- show glyph prompts only for gamepad; swap keycap vs Xbox vs PlayStation art here
end)

return Shop
```
Test matrix: Studio emulator iPhone 14 (touch), 1080p window (mouse), and a real controller plugged in (Xbox mapping); switch input mid-screen and confirm the prompt bar appears/disappears without flicker.

## What great looks like (input and readability acceptance)

- [ ] **Unplug the mouse test:** every menu, shop, settings page and dialog can be completed with a controller only, starting focus is set on open, and focus returns to the opener on close.
- [ ] **Touch-only test** on the smallest supported phone: every control ≥ 44 pt (main action 64–80 pt), nothing in safe-area edges, no hover-dependent info.
- [ ] **Glyph test:** switch Xbox → PlayStation → keyboard mid-screen; prompts update within one input, never flicker with stick drift or tiny mouse moves.
- [ ] **Remap test:** rebind confirm/back/interact; prompts show the new binding; conflicts are reported; reset to defaults works.
- [ ] **Distance test:** at 3 m from a 40–55″ TV, all text readable; body ≥ 26 px at 1080p console, ≥ 18 px PC; subtitles on with background.
- [ ] **Text entry with a controller** works (on-screen keyboard on Deck/console; Steam `ShowGamepadTextInput` or engine keyboard).
- [ ] **Readability over the brightest and busiest scene:** outline, shadow or plate on all over-world text.
- [ ] **Settings exist:** sensitivity X/Y, invert Y, dead zones, vibration, hold/toggle, button size/opacity on touch, text size, subtitle size/background.

## Radial dead zone with rescaling (any engine)

Removes stick drift without making small movements jump. Not run — check before use.
```csharp
// Unity / C# — apply to raw stick input before game logic
public static Vector2 ApplyRadialDeadZone(Vector2 raw, float inner = 0.15f, float outer = 0.95f, float curve = 1f)
{
    float mag = raw.magnitude;
    if (mag < inner) return Vector2.zero;
    float t = Mathf.InverseLerp(inner, outer, Mathf.Min(mag, outer));   // 0..1 across the live band
    t = Mathf.Pow(t, curve);                                             // curve 1 = linear, ~2 = precise aim
    return raw / mag * t;
}
```
Luau equivalent: `local mag = v.Magnitude; if mag < inner then return Vector2.zero end; local t = math.clamp((math.min(mag, outer) - inner) / (outer - inner), 0, 1) ^ curve; return v.Unit * t`.

## Godot 4: controller focus, glyphs and back handling

Not run — check before use.
```gdscript
# menu.gd — on a Control that holds a VBoxContainer of Buttons
extends Control

@export var first_focus: Control
var _return_focus: Control

func open(from: Control) -> void:
	_return_focus = from
	show()
	first_focus.grab_focus()            # always set focus on open

func close() -> void:
	hide()
	if is_instance_valid(_return_focus):
		_return_focus.grab_focus()      # restore focus to the opener

func _unhandled_input(event: InputEvent) -> void:
	if visible and event.is_action_pressed("ui_cancel"):   # B / Esc / Circle by default
		close()
		get_viewport().set_input_as_handled()

# glyphs.gd — autoload: which prompt set to show
extends Node
signal device_changed(kind: String)   # "keyboard", "xbox", "playstation", "nintendo"
var kind := "keyboard"

func _input(event: InputEvent) -> void:
	var next := kind
	if event is InputEventKey or event is InputEventMouseButton:
		next = "keyboard"
	elif event is InputEventMouseMotion and event.relative.length() > 6.0:
		next = "keyboard"
	elif event is InputEventJoypadButton or (event is InputEventJoypadMotion and absf(event.axis_value) > 0.4):
		var name := Input.get_joy_name(event.device).to_lower()
		next = "playstation" if ("ps" in name or "dualsense" in name or "dualshock" in name) \
			else "nintendo" if ("nintendo" in name or "switch" in name) else "xbox"
	if next != kind:
		kind = next
		device_changed.emit(kind)
```
Set `focus_neighbor_*` only where Godot's automatic spatial guess is wrong, and give every focusable Control a visible `focus` StyleBox (see [[Component State Matrix]]).

## Unity: focus on open and restore on close (uGUI and UI Toolkit)

Not run — check before use.
```csharp
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UIElements;

public class MenuFocus : MonoBehaviour
{
    [SerializeField] GameObject firstSelected;   // uGUI
    GameObject returnTo;

    public void Open(GameObject opener)
    {
        returnTo = opener;
        gameObject.SetActive(true);
        EventSystem.current.SetSelectedGameObject(null);          // clear, then set (avoids stale highlight)
        EventSystem.current.SetSelectedGameObject(firstSelected);
    }

    public void Close()
    {
        gameObject.SetActive(false);
        if (returnTo) EventSystem.current.SetSelectedGameObject(returnTo);
    }
}

// UI Toolkit: root.Q<Button>("play").Focus();  and set `focusable = true` on custom elements;
// handle NavigationCancelEvent for back:  root.RegisterCallback<NavigationCancelEvent>(_ => Close());
```

## Rebinding UI spec

| State | Shows | Input |
|---|---|---|
| Idle row | Action name left, current binding glyph(s) right, "Reset" on focus | A/Enter starts listening |
| Listening | "Press a button for **Jump**… (Esc / hold B to cancel)" with 5 s countdown ring | Next key/button binds; Esc/hold B cancels |
| Conflict | "**Space** is already used by **Dodge**. Swap / Cancel" | Swap is default focus |
| Reserved | "Menu/Home buttons can't be rebound" | — |
| Saved | Binding updates; prompts across the game update immediately | — |

Rules: allow two bindings per action on keyboard; never allow unbinding confirm and back at the same time; store bindings per device family; include UI actions (confirm, back, tab left/right) in the list.

## Input-aware layout changes

| Active device | Show | Hide/change |
|---|---|---|
| Keyboard + mouse | Keycaps in prompts, hover tooltips, right-click menus | Prompt bar optional |
| Gamepad | Prompt bar with glyphs, focus ring, larger list rows (≥ 56 px at 1080p) | Hover tooltips → details on Y/Triangle |
| Touch | Large buttons, swipe tabs, long-press details, on-screen controls | Prompt bar; hover |
| Steam Deck | Gamepad layout + text ≥ 18–20 px equivalent; on-screen keyboard for text | Small 16:9-only layouts (support 16:10) |

## Second worked example: Godot pause and settings menu (PC, controller, Steam Deck)

**Game:** 2D platformer; design 1920×1080, tested at 1280×800 (Deck) and 3840×2160.

| Element | Spec |
|---|---|
| Pause menu | Opens on Esc / Start; 5 items (Resume, Settings, Controls, Accessibility, Quit to title); Resume focused on open; rows 64 px tall, 28 px text, focus = 4 px `#03EDF7` border + scale 1.04 |
| Tabs in Settings | LB/RB or Q/E switch tabs; tab bar shows glyphs for the active device on both ends |
| Sliders | Left/right change by 5 %, hold to repeat after 400 ms every 100 ms; value label right, tabular digits |
| Prompt bar | Bottom, 56 px tall, glyphs 36 px, labels 24 px `#B4B7BE`: "Ⓐ Select Ⓑ Back Ⓧ Reset to default" (swaps to keycaps "Enter Select · Esc Back · R Reset") |
| Quit confirm | Dialog with "Cancel" focused by default (safer), A confirms, B cancels |
| Deck | Detect height ≤ 800 → +20 % text; on-screen keyboard for the save-name field (Steam `ShowGamepadTextInput` via a Steamworks binding) |

Acceptance: complete "change music volume, rebind Jump, quit to title" with a controller only in under 30 s; prompts never flicker when the stick rests; at 1280×800 no text below 18 px effective. References: [[Game Menus Shops and Inventory References]], [[Sleek Game and Roblox UI References]].

## Common AI mistakes with game input

| AI tends to… | Fix |
|---|---|
| Build menus with mouse events only (`MouseButton1Click`, `OnPointerClick`) | Use `Activated` (Roblox), `Button.pressed` + focus (Godot), `onClick` with EventSystem navigation (Unity) |
| Forget to set initial focus | Focus first sensible item on open; restore on close |
| Hard-code "Press E" text | Prompts from the current binding + device glyph set |
| Swap glyphs on any input event | Hysteresis thresholds |
| Use per-axis dead zones | Radial with rescale |
| Make focus visible only by colour | Scale/outline + colour |
| Shrink text for Steam Deck to fit layouts | Reflow/scroll; keep ≥ 18 px equivalent |
| Ignore Nintendo layout | Per-platform confirm/back positions |

## Pitfalls

| Mistake | Fix |
|---|---|
| Glyphs flicker between pad and keyboard | Hysteresis: switch only on meaningful input |
| Xbox glyphs shown to PlayStation/Switch players | Detect controller family; per-platform glyph sets |
| Hover-only tooltips | Same info on focus and in a details panel |
| Focus disappears after closing a popup | Restore previous focus |
| Per-axis dead zones | Radial dead zone |
| Touch buttons inside the home-indicator area | Respect safe-area insets + 16 pt margin |
| 14 px UI text in a console game | ≥ 26 px at 1080p |
| White subtitles with no background | Background option, default ≥ 50 % |
| Esc quits the game | Esc = back, then pause |

## Key takeaways

- One focused element, always visible: controller UI lives or dies on focus states.
- A = confirm, B = back, shoulders = tabs, Menu = pause (mind the Nintendo position swap). Show the glyphs of the active device.
- Touch: floating stick on the left, camera on the right, 44 pt+ action buttons, visible press states plus haptics.
- Text: 26 px at 1080p on console, 18 px on PC, scalable to 200 %, with an outline or backing on busy scenes.
- Let players remap every input.

## FAQ

**What text size should a Roblox game use?**
At a 1080p reference, about 18–20 px for body on PC and phones (with a phone bonus) and 26 px+ when a console is detected; scale with one root `UIScale`. Test on the smallest phone in landscape.

**How do I stop button prompts flickering between controller and keyboard?**
Switch only on meaningful input: a button press, the stick beyond its dead zone, a key, a click, or a mouse move over about 6 px. The hysteresis module above does this.

**Should confirm be A on every platform?**
Use each platform's convention: bottom face on Xbox/PlayStation, A (right face) on Switch. On Roblox, Xbox and PlayStation layouts are both possible — use `GetImageForKeyCode` for correct art.

**Do I really need gamepad support in a Roblox game?**
If you list console as a supported device, yes — every menu must work with focus alone. Even on PC, a few players use controllers. See [[Game Menus Inventory Shop and Onboarding]].

**How big should mobile touch buttons be?**
At least 44 pt for frequent controls, 64–80 pt for the main action, menus at least 28 pt, all inside the safe area. In Roblox terms, ≥ 48 px absolute at phone viewport size.

**Do subtitles need a background?**
Offer one and default it on (50–75 % black plate). White text over a bright scene fails readability even when the size is right.

**Where are focus visuals specified?**
[[Component State Matrix]] (game button rows) and [[UI Component Behaviour Specs - Navigation, Overlays and Data]] for tabs, grids and dialogs.
**How do I show the right glyphs on Roblox for PlayStation controllers?**
Use `UserInputService:GetImageForKeyCode()` for gamepad key art where available, and `UserInputService:GetStringForKeyCode()` for keyboard keys, so you do not ship your own glyph set for every platform.

**What should happen when a controller disconnects mid-game?**
Pause, show "Reconnect controller" with the platform's glyph art, and resume on any input from the reconnected device. Never lose progress.

**Is it OK to have different layouts for touch and controller?**
Yes. Keep the same information architecture (same tabs, same items) but change control sizes, prompt bars and gestures per device.

## Unverified / changes fast
- Roblox per-device size table and `UIScale` clamp values are working defaults, **unverified**.
- Stick repeat timings, dead-zone defaults and touch control sizes are common practice, not standards.
- Subtitle characters-per-line and size-as-percentage figures (secondary sources).
- Steam Deck minimum font size; PlayStation confirm-button regional history.
- Unity Input System device class names.
- Godot `Input.get_joy_name()` strings differ per OS/driver; treat name matching as a heuristic and allow a manual "Button prompts: Xbox/PlayStation/Nintendo/Keyboard" override.
- Unity UI Toolkit `NavigationCancelEvent` naming per Unity version.

## Real-world references
- [[Game HUD References]] — prompt bars and text treatment in Apex, Valorant, Zelda.
- [[Game Menus Shops and Inventory References]] — console shop/inventory focus patterns.
- [[Mobile Game UI References]] — touch control layouts from Brawl Stars and Clash Royale.
- [[Roblox UI References]] — simulator UI sized for phones.
- Xbox Accessibility Guidelines — https://learn.microsoft.com/en-us/gaming/accessibility/guidelines
- Apple HIG, Game controls — https://developer.apple.com/design/human-interface-guidelines/game-controls
- Game Accessibility Guidelines — https://gameaccessibilityguidelines.com/
- Roblox Creator Docs, UI — https://create.roblox.com/docs/ui
- [[Sleek Game and Roblox UI References]] — clean focus states and prompt bars in Persona 5 Royal, Metaphor: ReFantazio, Hades II and Roblox examples.
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — keyboard-first patterns (printed shortcuts, focus rings) that carry over to PC games.

## Sources
- Apple HIG – Game controls: https://developer.apple.com/design/human-interface-guidelines/game-controls
- Apple HIG – Designing for games: https://developer.apple.com/design/human-interface-guidelines/designing-for-games
- Xbox Accessibility Guideline 101 (text display): https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101
- Xbox Accessibility Guidelines overview: https://learn.microsoft.com/en-us/gaming/accessibility/guidelines
- Valve – Steam Deck recommendations (glyph switching problem, on-screen keyboard, aspect ratios; checked 2026-11): https://partner.steamgames.com/doc/steamdeck/recommendations
- Game Accessibility Guidelines – Basic: https://gameaccessibilityguidelines.com/basic/
- Unity – Video game UX and UI basics: https://unity.com/blog/video-game-ui-ux-basics
- Unity – Accessibility basics: https://unity.com/blog/video-game-accessibility-basics
- Unity – Input System PlayerInput: https://docs.unity3d.com/Packages/com.unity.inputsystem@latest
- Roblox Creator Docs – UserInputService: https://create.roblox.com/docs/reference/engine/classes/UserInputService
- PC Gamer – 5 often overlooked videogame accessibility features: https://www.pcgamer.com/5-often-overlooked-videogame-accessibility-features/
- Godot – Controllers, gamepads and joysticks: https://docs.godotengine.org/en/stable/tutorials/inputs/controllers_gamepads_joysticks.html
- Godot – Keyboard/controller navigation and focus: https://docs.godotengine.org/en/stable/tutorials/ui/gui_navigation.html
- Unity – EventSystem.SetSelectedGameObject: https://docs.unity3d.com/Packages/com.unity.ugui@latest
- Steamworks – ISteamUtils::ShowGamepadTextInput: https://partner.steamgames.com/doc/api/ISteamUtils
- Roblox Creator Docs – UserInputService:GetImageForKeyCode: https://create.roblox.com/docs/reference/engine/classes/UserInputService

## Related
- [[Component State Matrix]] · [[Game UI Types and HUD Design]] · [[Game Menus Inventory Shop and Onboarding]]
- [[Mobile Layout and Navigation]] · [[Accessibility Checklist]] · [[Platform Design Languages]]
- [[Hotkeys, Audio, Input and RGB]] · [[Steam Tools Build Guide]] · [[Game UI Implementation in Engines]]
- [[UI Development]] · [[UI Design MOC]]
- [[Sleek Game and Roblox UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
