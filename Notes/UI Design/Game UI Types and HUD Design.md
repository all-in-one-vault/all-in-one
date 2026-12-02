---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, game-ui, hud]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "The four game UI types (diegetic, spatial, meta, non-diegetic) and a buildable HUD spec: screen zones and safe areas, element sizes at 1080p, scaling formulas, contextual visibility timings, peripheral-vision rules, genre layouts (FPS, MOBA, RPG, Roblox simulator, racing, mobile) and Luau/CSS code."
use-when: ["designing a game HUD or overlay", "deciding where health, minimap, ammo and prompts go", "making a HUD readable on TV, PC and phones", "building a Roblox simulator HUD", "reviewing HUD clutter"]
stack: [roblox, luau, unity, godot, unreal, css]
level: intermediate
verified: 2026-11-28
---

# Game UI Types and HUD Design

The four kinds of game UI and how to design a HUD players can read mid-action. Menus and shops are in [[Game Menus Inventory Shop and Onboarding]]; input and text size in [[Game Input and Readability]]; engine implementation in [[Game UI Implementation in Engines]].

> [!summary] TL;DR
> - Classify every element: **diegetic** (in world + fiction), **spatial** (in world, not fiction), **meta** (fiction, on screen plane), **non-diegetic** (classic HUD). Mix on purpose.
> - **Keep the centre ~40 % clear**; put HUD in the corners and edges, inside the **title-safe area (inner 90 %)** on TV.
> - Design at 1080p: text ≥ 18 px PC / 26 px console, ability icons 56–80 px, health bar ~300–400 × 16–24 px, minimap ~200–260 px. Scale with screen height × a user HUD-scale slider (75–150 %).
> - **Contextual HUD:** show on change, fade after 3–5 s idle; low-health and objective info always visible.
> - Peripheral reading: **size, brightness and motion**, not hue or small text. Always redundant cues (colour + shape + sound).

## Use this note when
- You're placing HUD elements or deciding what to show when.
- The HUD feels cluttered, unreadable on TV or phones, or covers the action.
- Read instead: [[Game Feel and Juice]] for hit feedback, [[Overlays, Widgets and Desktop Skins Build Guide]] for overlays drawn over *other* games, [[Game HUD References]] and [[Roblox UI References]] for visual examples.

## The four UI types (Fagerholt & Lorentzon, 2009)

The taxonomy comes from Erik Fagerholt and Magnus Lorentzon's Chalmers thesis *Beyond the HUD*. It asks two questions: **is it in the game's fiction (diegesis)?** and **is it in the game's 3D space (spatiality)?**

| | In 3D space | Not in 3D space |
|---|---|---|
| **In the fiction** | **Diegetic**: characters can see it. *Fallout's Pip-Boy, Dead Space's spine health bar, an in-world ammo counter on the gun* | **Meta**: fictional but on the screen plane. *Blood splatter or red screen edges when hurt, a cracked visor* |
| **Not in the fiction** | **Spatial**: in the world, but characters can't see it. *Outlines, waypoint markers, icons over NPCs, dig-spot icons (Xenoblade 2)* | **Non-diegetic**: classic HUD overlay. *Health bar in a corner, minimap, score* |

Practical notes:
- Most games mix all four. Go fully diegetic only for immersion-first games, and plan it early because it's hard to retrofit (Unity).
- The same element can change category between games, so the categories are tools, not rules.
- Diegetic UI is often harder to read. Keep a non-diegetic fallback or option for critical info.
- Spatial UI (nameplates, markers) must scale with distance but clamp to min/max sizes (e.g. 16–48 px) so far objects stay readable and near ones don't cover the screen.

## Screen zones (16:9, 1920×1080 reference)

```
┌──────────────────────────────────────────────────────────────┐
│ 5% margin (title-safe = inner 90%)                           │
│  ┌ TOP-LEFT ────────┐   ┌ TOP-CENTRE ──┐   ┌ TOP-RIGHT ────┐ │
│  │ health/shield,   │   │ objective,   │   │ minimap,      │ │
│  │ party, status fx │   │ timer, score │   │ currency      │ │
│  └──────────────────┘   └──────────────┘   └───────────────┘ │
│                                                              │
│  LEFT EDGE           ┌──── CENTRE (keep ~40% clear) ───┐ RIGHT│
│  quest tracker,      │ reticle, hit markers, prompts   │ kill │
│  chat (PC)           │ near objects, damage direction  │ feed │
│                      └─────────────────────────────────┘      │
│  ┌ BOTTOM-LEFT ─────┐   ┌ BOTTOM-CENTRE ──────┐ ┌ BOTTOM-RIGHT┐│
│  │ chat / health    │   │ hotbar / abilities, │ │ ammo,      ││
│  │ (alt)            │   │ XP bar, subtitles   │ │ weapon     ││
│  └──────────────────┘   └─────────────────────┘ └────────────┘│
└──────────────────────────────────────────────────────────────┘
```

- **Title-safe** (TV): keep text and critical HUD inside the inner 90 % (5 % margin per side); **action-safe** inner ~93–95 %. Modern TVs overscan less, but consoles still recommend a safe-zone setting; offer a "HUD margin" or "safe area" calibration slider (0–10 %). tvOS: 60 pt top/bottom, 80 pt sides.
- **Ultrawide (21:9, 32:9):** anchor HUD to a centred 16:9 box by default (option to stretch), or corner elements end up in peripheral vision.
- **Subtitles** sit bottom-centre above the hotbar, never overlapping it.

## HUD principles

1. **Keep the centre clear.** Put HUD elements toward the edges and corners. The centre is where the action and the reticle are.
2. **Show only what matters right now.** Use contextual HUD: ammo appears when low, health appears when damaged, and the HUD fades when idle.
3. **Prefer shapes and bars to numbers** for fast reading. Use numbers when precision matters (RPG stats).
4. **Design for peripheral vision** (Game Developer, "Perceiving without looking"):
   - Make critical elements large, bold, high contrast and simple. Fine detail is lost in the periphery.
   - Encode values with **brightness** (a meter glows brighter as it fills), because the periphery reads light and dark better than hue.
   - Use **motion and brief changes** (pulses, flashes) to draw attention without the player looking directly, tuned so it isn't missed but doesn't constantly grab the eye.
   - Don't place similar-looking meters side by side. Avoid text strings in the periphery. A single big number or letter can work.
   - Peripheral cues work for experienced players. New players need to look at and learn each element first.
5. **Signal redundantly.** Low health uses colour, flashing, sound and maybe a vignette. Never use colour or sound alone (Unity, Game Accessibility Guidelines).
6. **Group by function and keep positions consistent** so players build muscle memory. Common layout patterns:
   - Health and resources top-left or bottom-left.
   - Minimap at a corner.
   - Ammo or abilities bottom-right.
   - Objectives top or side.
   - Notifications in one consistent feed.
7. **Respect safe zones.** On TV, keep the HUD inside the title-safe area (Apple tvOS: 60 pt top/bottom, 80 pt sides). On mobile, keep it out of notches and the home indicator.
8. **Make it configurable:** HUD scale, opacity, per-element toggles and ideally repositioning. Secondary game-UI sources call this one of the cheapest accessibility wins.
9. **Make text readable at distance.** Meet minimum sizes (XAG: 26 px at 1080p console, 18 px at 1080p PC). Add an outline, drop shadow or backing plate so text survives any background (see [[Game Input and Readability]]).

## Element size guide (at 1920×1080; scale linearly)

| Element | Size | Notes |
|---|---|---|
| Body/HUD text | 18–24 px PC, 26–32 px console, 1–2 px dark outline or 50–70 % black plate | Tabular numerals for counters |
| Big numbers (ammo, timer, score) | 36–64 px bold | Peripheral-readable |
| Health/shield bar | 300–400 × 16–24 px | Segments every 25 HP help estimation |
| Ability / hotbar icon | 56–80 px square, 8–12 px gaps | Keybind/glyph label 14–18 px in a corner |
| Minimap | 200–260 px (≈ 18–24 % of screen height) | Player arrow centred; north indicator |
| Crosshair | 16–32 px, 2 px lines, outline 1 px | User colour + size + opacity options |
| Hit marker | 24–40 px, 100–200 ms | Different shape/colour for crits/kills |
| Damage numbers | 24–48 px scaled by value, rise 40–80 px over 600–900 ms | Aggregate rapid hits |
| Interaction prompt | Glyph 32–48 px + verb text 20–26 px | Placed near the object (spatial) |
| Kill/loot feed | 4–6 lines max, each 3–5 s, 20–24 px text | Newest on top or bottom, consistent |
| Damage direction arc | 15–30° arc segments around the reticle, 600–1000 ms fade | Meta/spatial |
| Toast / achievement | ≤ 25 % screen width, 3–5 s, top-centre or top-right | Queue, don't stack |

**HUD scale formula:** `scale = (viewportHeight / 1080) × userHudScale`, with `userHudScale` 0.75–1.5 and a floor so text never drops below the minimum size at 720p (Steam Deck 800p, phones). On phones also multiply by ~1.2–1.5 because the screen is small but close (see XAG mobile DPI sizes in [[Game Input and Readability]]).

## Contextual visibility timings

| Element | Show | Hide |
|---|---|---|
| Health | On damage/heal; always when < 30 % | Fade to 0–30 % opacity after 3–5 s at full health |
| Ammo | On fire/reload/weapon swap; always when < 25 % | 3–5 s idle |
| Currency | On change (+ count-up), in shop/menus | 3 s after last change |
| Objective | On new objective, on hold of a "show objectives" button | After 5–8 s; keep a compact marker |
| Minimap | Always (competitive) or toggle | — |
| Interaction prompt | Within interaction range + facing (dot > ~0.7) | Leaving range, with 100–200 ms fade |
| Low-health effect | < 25–30 % HP: vignette + heartbeat + bar pulse 1–1.5 Hz | Healed |

Fade in 100–150 ms, fade out 250–400 ms (never pop).

## Common HUD elements and tips

| Element | Tips |
|---|---|
| Health/shield | Bar plus a distinct shape per layer. Show recent damage as a trailing "ghost" segment (holds 300–500 ms, then drains over 300–600 ms). Add a low-health threshold effect |
| Reticle/crosshair | Give hit confirmation (hitmarker, sound). Offer colour and size options |
| Minimap/compass | North-up vs rotate option. Use shape-coded icons, not colour alone |
| Damage direction | Use meta or spatial indicators around the reticle or screen edges |
| Objective markers | Spatial markers with distance. Clamp them to the screen edge when off-screen, with an arrow pointing the way |
| Interaction prompts | Show the glyph of the current device plus a verb ("Ⓐ Open"), placed near the object |
| Notifications/loot feed | Queue them, don't stack them over the action, and keep the timing consistent |
| Cooldowns | Radial sweep plus a number for long cooldowns, and a "ready" pulse when done |
| Status effects | Icon row (24–32 px) under health with remaining-time ring; buffs and debuffs differ by **shape/border**, not only green/red |
| Teammates | Name + health above heads (spatial), plus list in a corner |

## Genre layouts

| Genre | Typical layout |
|---|---|
| FPS / shooter | Minimal: crosshair centre, health bottom-left, ammo bottom-right, minimap top-left or top-right, kill feed top-right, objective top-centre |
| MOBA / RTS | Dense bottom bar (abilities centre, items right, portrait left), minimap bottom corner, team info top |
| Action RPG | Health/mana orbs or bars bottom/top-left, hotbar bottom-centre, quest tracker right edge, minimap top-right |
| Roblox simulator | Currency stack top-left or left rail (big icons + counts), menu buttons (Shop, Pets, Rebirth) on a left/right rail, boosts/timers top-centre, sell/upgrade prompts bottom-centre; very large touch-friendly buttons; see [[Roblox UI References]] |
| Racing | Speed + gear bottom-right, position/lap top-left, minimap/track bottom-left, centre fully clear |
| Mobile action | Stick bottom-left, actions bottom-right (main 64–80 pt), currencies + menu top, minimal text |
| Strategy / city builder | Resource bar top, tools/build menu bottom, selection panel bottom-left or right |

## Code

Not run — check before use.
```lua
--!strict
-- Roblox: health bar with a trailing "ghost" segment and auto-fade when idle
local TweenService = game:GetService("TweenService")
local Players = game:GetService("Players")

local gui = Players.LocalPlayer:WaitForChild("PlayerGui"):WaitForChild("HUD") :: ScreenGui
local bar = gui:WaitForChild("Health") :: CanvasGroup        -- CanvasGroup so the whole bar can fade
local fill = bar:WaitForChild("Fill") :: Frame               -- Size = UDim2.fromScale(1, 1) at full HP
local ghost = bar:WaitForChild("Ghost") :: Frame             -- behind Fill, lighter colour

local FAST = TweenInfo.new(0.12, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local DRAIN = TweenInfo.new(0.45, Enum.EasingStyle.Quad, Enum.EasingDirection.InOut, 0, false, 0.35) -- 350 ms hold
local FADE = TweenInfo.new(0.3)
local lastChange = 0

local function setHealth(hp: number, maxHp: number)
	local pct = math.clamp(hp / maxHp, 0, 1)
	TweenService:Create(fill, FAST, { Size = UDim2.fromScale(pct, 1) }):Play()
	TweenService:Create(ghost, DRAIN, { Size = UDim2.fromScale(pct, 1) }):Play()
	TweenService:Create(bar, FAST, { GroupTransparency = 0 }):Play()
	lastChange = os.clock()
	local myChange = lastChange
	task.delay(4, function()
		if myChange == lastChange and pct >= 0.3 then  -- stay visible when low
			TweenService:Create(bar, FADE, { GroupTransparency = 0.7 }):Play()
		end
	end)
end

local function bind(char: Model)
	local hum = char:WaitForChild("Humanoid") :: Humanoid
	hum.HealthChanged:Connect(function(h) setHealth(h, hum.MaxHealth) end)
	setHealth(hum.Health, hum.MaxHealth)
end
Players.LocalPlayer.CharacterAdded:Connect(bind)
if Players.LocalPlayer.Character then bind(Players.LocalPlayer.Character) end
```

Not run — check before use.
```css
/* Web/Electron game HUD: corner anchoring inside a safe margin, scaled by viewport height */
:root { --hud-user-scale: 1; --hud-safe: 4vh; }
.hud { position: fixed; inset: var(--hud-safe); pointer-events: none;
       font-size: max(14px, calc(18px * var(--hud-scale, 1) * var(--hud-user-scale))); }
.hud .tl { position: absolute; top: 0; left: 0; }
.hud .tr { position: absolute; top: 0; right: 0; }
.hud .bl { position: absolute; bottom: 0; left: 0; }
.hud .br { position: absolute; bottom: 0; right: 0; }
.hud .num { font-variant-numeric: tabular-nums; font-weight: 800;
            text-shadow: 0 0 2px #000, 0 1px 2px #000; }   /* outline for any background */
```
Set the ratio from JavaScript on load and resize: `document.documentElement.style.setProperty('--hud-scale', innerHeight / 1080)`. The `max(14px, …)` floor keeps text legible at 720p.

## Roblox HUD layering and insets

| Layer (`ScreenGui.DisplayOrder`) | Contents | `ScreenInsets` / `IgnoreGuiInset` |
|---|---|---|
| 0 World-space | `BillboardGui` nameplates, `SurfaceGui` diegetic screens | n/a; `BillboardGui` `MaxDistance` 60–120 studs, size in scale with `LightInfluence = 0` |
| 10 HUD | Currency, rails, boosts, prompts | `CoreUISafeInsets` (clears the Roblox top bar and notches) |
| 20 Menus | Shop, pets, rebirth modals | `CoreUISafeInsets`; backdrop frame in a separate `ScreenGui` with `None` to cover the full screen |
| 30 Toasts | Reward pops, "+500" | `CoreUISafeInsets` |
| 40 Fullscreen moments | Hatch / level-up overlay | `None` (full bleed), content inside an inner frame with `UIPadding` 5 % |

- Roblox's own top bar (menu, chat, backpack) occupies roughly the top 58 px at 1080p in the 2024+ UI (**unverified** exact height; read `GuiService:GetGuiInset()` at runtime, don't hard-code).
- Proximity prompts: use built-in `ProximityPrompt` (`Style = Custom` to restyle) so gamepad and touch work for free; `MaxActivationDistance` 8–12 studs, `HoldDuration` 0 for routine, 0.5–1 s for destructive ("Sell all").

## Worked example

**Roblox simulator HUD (galaxy-neon), 1080p reference, scaled by one root `UIScale`.**

| Zone | Element | Size / position | Style | Visibility rule |
|---|---|---|---|---|
| Top-left | Currency stack: Coins, Gems | Each row `UDim2.fromOffset(220, 48)`, position `(16, 16)` and `(16, 72)` | Pill `#0F1217` at 15 % transparency, radius `UDim.new(1, 0)`, 40 px icon, number 28 px bold `#FAFAFB` with 2 px `#0A0D13` stroke, tabular-ish font | Always; count-up 0.4 s on change, bump 1.15 |
| Left rail | Shop, Pets, Rebirth, Daily, Settings | 5 buttons `UDim2.fromOffset(72, 72)`, 12 px gaps, vertically centred, x = 16 | Square radius 16, `#15181E` fill, 3 px `UIStroke` `#23272C`; icon 44 px; label 14 px under icon | Always; "!" badge 20 px magenta `#FF40D0` when Daily is claimable |
| Top-centre | Active boosts | 48 px icons with radial cooldown ring, timer 16 px below | Ring cyan `#03EDF7` | Only while a boost is active |
| Bottom-centre | Contextual prompt "Sell" / "Upgrade" | `UDim2.fromOffset(280, 64)`, y = −24 from bottom | Lime `#8CF834` fill, `#0A0D13` text 24 px bold | Within 10 studs of the sell pad |
| Bottom-centre (above prompt) | Backpack capacity bar | `UDim2.fromOffset(360, 20)`, segments every 25 % | Fill cyan, full = orange `#FF8A3F` + "FULL" label + pulse 1.2 Hz | Always; pulse only when full |
| Right edge | Quest tracker | 280 px wide, up to 3 quests, 18 px text `#B4B7BE`, progress "3/5" | Panel `#0F1217` 30 % transparent | Collapses to a 48 px button on phones |
| Centre | Nothing | — | — | Kept clear; "+120" pops spawn at the pickup point and fly to the coin row |

Phone adjustments (viewport height < 500): rail buttons 64 px with labels hidden (icon + `AccessibilityName`-style tooltip not available, so keep icons distinct), quest tracker collapsed, currency stack scaled 0.9, everything inside `CoreUISafeInsets`.

Not run — check before use.
```lua
--!strict
-- Root HUD scaling: one UIScale for the whole HUD, clamped, plus a user HUD-scale setting
local Players = game:GetService("Players")
local camera = workspace.CurrentCamera

local hud = Players.LocalPlayer:WaitForChild("PlayerGui"):WaitForChild("HUD") :: ScreenGui
hud.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
local root = hud:WaitForChild("Root") :: Frame
local scale = root:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
scale.Parent = root

local function userHudScale(): number
	local v = Players.LocalPlayer:GetAttribute("HudScale")
	return if typeof(v) == "number" then math.clamp(v, 0.75, 1.5) else 1
end

local function update()
	local h = camera.ViewportSize.Y
	local base = math.clamp(h / 1080, 0.6, 1.3)
	if h < 500 then base *= 1.15 end -- small, close phone screens
	scale.Scale = base * userHudScale()
end

camera:GetPropertyChangedSignal("ViewportSize"):Connect(update)
Players.LocalPlayer:GetAttributeChangedSignal("HudScale"):Connect(update)
update()
```

## What great looks like (HUD acceptance checklist)

- [ ] **5-second test:** a new player shown a mid-action screenshot for 5 s can say their health, ammo/resource, objective and where the threat is.
- [ ] **Centre clear:** no persistent HUD element inside the central ~40 % (prompts and hit feedback excepted).
- [ ] **Readable at the worst case:** 720p/800p (Steam Deck), smallest supported phone in landscape, TV at 3 m: text ≥ 18 px PC / 26 px console at 1080p-equivalent, outlines or plates on every text over the world.
- [ ] **One visual language:** one font family (+ one numeric face at most), one corner radius family, one plate style, one outline weight, colour roles fixed (see palette table below).
- [ ] **Contextual rules implemented** (fade timings above) and **critical info never fades** (low health, objective, threat).
- [ ] **Redundant cues** for every alert: colour + shape/position + sound (+ haptics where available).
- [ ] **Settings:** HUD scale 75–150 %, opacity, per-element toggles, safe-area margin, colour-blind mode, reduce flashing/shake.
- [ ] **Input-aware:** glyphs match the active device; touch buttons sized per [[Game Input and Readability]].
- [ ] **Performance:** HUD costs ≤ ~1 ms/frame on the lowest target; no per-frame allocations or instance creation.
- [ ] **Compared with references** in [[Game HUD References]] and [[Sleek Game and Roblox UI References]] for density and style.

## HUD visual language (what makes a HUD look premium, not cluttered)

| Rule | Value | Why |
|---|---|---|
| Plates | Dark plate at 40–70 % opacity behind clustered info, radius 4–8 px (sci-fi/tactical) or 12–20 px (cartoon) | Text survives any background without heavy outlines |
| Outlines | 1–2 px dark stroke on text over the world (Roblox `UIStroke` 1.5–2.5, Godot `outline_size` 4–6 at 1080p, TMP outline 0.15–0.25) | Readability; thick 3–4 px strokes only in cartoon styles |
| Colour roles | Fixed per meaning across the game | Players learn colours once |
| Accent count | One UI accent + semantic colours | Same restraint rule as apps ([[What Makes a UI Feel Sleek - Patterns and Recipes]]) |
| Numbers | Bold, tabular/monospaced digits, 1.5–3× body size for key counters | Peripheral reading; no jitter when counting |
| Icons | One style (line, solid or painted), one stroke weight, silhouette readable at 32 px | Mixed icon packs look cheap |
| Motion | HUD changes 100–250 ms; pulses 1–1.5 Hz for alerts only | Motion draws the eye; reserve it |
| Corners | Max 3 elements per corner | Clutter control |

**Default HUD colour roles** (dark world; contrast-check against your scenes, values are starting points):

| Role | Hex | Pair with |
|---|---|---|
| Health | `#FF4D5E` (red) | Segment ticks + low-HP pulse + heartbeat |
| Shield / armour | `#4DA6FF` (blue) | Different shape (chevrons/segments) |
| Mana / energy | `#9C6BFF` (violet) | Placed apart from health |
| Stamina | `#F2C94C` (yellow) | Shown only when draining |
| XP / progress | `#8CF834` (lime) | Thin bar, bottom |
| Currency (soft) | `#FFD447` (gold) | Coin icon |
| Currency (premium) | `#4DF0FF` (cyan gem) | Gem icon |
| Danger text | `#FF958E` on dark plates | Icon + text |
| Neutral text | `#FAFAFB` / muted `#B4B7BE` | Dark outline |

Rarity colours (common grey `#B4B7BE` → uncommon green → rare blue → epic purple → legendary orange/gold → mythic red/pink) must always come with a label or frame shape; see [[Game Menus Inventory Shop and Onboarding]].

## Off-screen objective marker (clamped to screen edge)

Unity C# (works for any engine with world→screen projection). Not run — check before use.
```csharp
using UnityEngine;

public class EdgeMarker : MonoBehaviour
{
    [SerializeField] Transform target;
    [SerializeField] RectTransform marker;   // child of a Screen Space - Overlay canvas
    [SerializeField] RectTransform arrow;    // rotates to point at target when off-screen
    [SerializeField] float edgePadding = 48f;

    void LateUpdate()
    {
        var cam = Camera.main;
        Vector3 sp = cam.WorldToScreenPoint(target.position);
        bool behind = sp.z < 0;
        if (behind) sp *= -1;                                   // mirror points behind the camera

        Rect safe = Screen.safeArea;
        var min = new Vector2(safe.xMin + edgePadding, safe.yMin + edgePadding);
        var max = new Vector2(safe.xMax - edgePadding, safe.yMax - edgePadding);
        bool onScreen = !behind && sp.x > min.x && sp.x < max.x && sp.y > min.y && sp.y < max.y;

        if (onScreen) { marker.position = sp; arrow.gameObject.SetActive(false); return; }

        Vector2 centre = safe.center;
        Vector2 dir = ((Vector2)sp - centre).normalized;
        float sx = dir.x != 0 ? ((dir.x > 0 ? max.x : min.x) - centre.x) / dir.x : float.MaxValue;
        float sy = dir.y != 0 ? ((dir.y > 0 ? max.y : min.y) - centre.y) / dir.y : float.MaxValue;
        marker.position = centre + dir * Mathf.Min(sx, sy);
        arrow.gameObject.SetActive(true);
        arrow.rotation = Quaternion.Euler(0, 0, Mathf.Atan2(dir.y, dir.x) * Mathf.Rad2Deg - 90f);
    }
}
```
Add the distance ("124 m") under the marker with a fixed-width font, and fade markers out within ~5 m of the target.

## Godot 4 HUD skeleton (anchors, safe margin, contextual fade)

Not run — check before use.
```gdscript
# hud.gd — attach to a CanvasLayer > Control (full rect) named HUD
extends Control

@export var safe_margin_pct := 0.05          # title-safe 5 %; expose in settings
@export var fade_after := 4.0
@onready var health_bar: ProgressBar = %HealthBar   # anchored top-left
@onready var health_group: Control = %HealthGroup
var _idle := 0.0

func _ready() -> void:
	get_viewport().size_changed.connect(_apply_layout)
	_apply_layout()

func _apply_layout() -> void:
	var vp := get_viewport_rect().size
	var m := vp * safe_margin_pct
	offset_left = m.x; offset_right = -m.x; offset_top = m.y; offset_bottom = -m.y
	scale = Vector2.ONE * clampf(vp.y / 1080.0, 0.6, 1.5) * Settings.hud_scale  # Settings = your autoload

func set_health(hp: float, max_hp: float) -> void:
	health_bar.max_value = max_hp
	var tw := create_tween().set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	tw.tween_property(health_bar, "value", hp, 0.12)
	health_group.modulate.a = 1.0
	_idle = 0.0

func _process(delta: float) -> void:
	_idle += delta
	var low := health_bar.value / health_bar.max_value < 0.3
	if _idle > fade_after and not low and health_group.modulate.a > 0.3:
		create_tween().tween_property(health_group, "modulate:a", 0.3, 0.3)
		_idle = -INF   # run once until next change
```
Note: scaling a full-rect Control changes its pivot behaviour; many projects prefer the project setting *Display → Window → Stretch → Mode = canvas_items* plus a UI-scale multiplier. Test both.

## HUD performance rules per engine

| Engine | Do | Avoid |
|---|---|---|
| Roblox | Update text only when values change; reuse pooled frames for damage numbers/feeds; `CanvasGroup` only where you need group fades | Creating/destroying instances every frame; hundreds of `UIGradient`s; `TextScaled` on frequently changing labels (re-layout cost) |
| Unity uGUI | Split static and dynamic elements into separate Canvases; disable `Raycast Target` on non-interactive graphics | One big Canvas where a ticking timer rebuilds everything |
| Unity UI Toolkit | USS classes for state changes; `usageHints = DynamicTransform` on moving elements | Inline style changes per frame on many elements |
| Godot | `Label` updates on change; `visible = false` instead of alpha 0 for hidden heavy nodes | `_process` doing string formatting every frame for unchanged values |
| Unreal UMG | Invalidation boxes / retainer boxes for static HUD; bind via events, not property bindings ticking every frame | Widget property bindings on everything |

## Second worked example: indie roguelike HUD (Godot 4, PC + Steam Deck)

**Game:** top-down action roguelike, keyboard/mouse and controller; design resolution 1920×1080, also 1280×800 (Deck).

| Zone | Element | Spec |
|---|---|---|
| Top-left | Health as 6 heart-like segments + shield segments after | Segments 36×32 px, gap 4 px; damaged segment flashes white 80 ms then empties; shield segments blue `#4DA6FF` with chevron shape |
| Top-left under health | Status effects | 28 px icons, timer ring, buff = rounded frame, debuff = spiked frame |
| Top-right | Room minimap | 220×220 px, 70 % plate; current room outlined `#FAFAFB`, unexplored 30 % alpha; toggle with Tab/View button |
| Top-centre | Floor + timer | "Floor 3 · 04:12" 22 px, tabular digits |
| Bottom-centre | 4 ability slots | 64 px squares, 10 px gaps, cooldown radial + seconds when > 3 s, ready pulse 150 ms; glyph/key label 16 px bottom-right corner, swaps keyboard ↔ controller |
| Bottom-right | Gold | 28 px bold `#FFD447` + coin icon, count-up 300 ms |
| Centre | Only damage numbers and the boss telegraph | Damage numbers 24–40 px, aggregate hits within 150 ms |
| Boss fights | Boss bar top-centre 800×16 px with name 24 px | Phase ticks at 66 % and 33 % |

Steam Deck (1280×800): scale = 800/1080 ≈ 0.74 → text would fall to ~16 px, so apply a +20 % "handheld" bonus when the window height ≤ 800 (body ends ≈ 19–20 px). Safe margin 3 % (no overscan on Deck). Acceptance: every label ≥ 18 px effective on Deck; HUD fully readable over the brightest biome (snow) thanks to 60 % plates; options include HUD scale, damage numbers on/off, screen-shake slider. Style references: Hades and Balatro specs in [[Game HUD References]] and [[Sleek Game and Roblox UI References]].

## Common AI mistakes with HUDs

| AI tends to… | Fix |
|---|---|
| Place everything along the top edge in one row | Corners by function; centre clear |
| Use pure `Scale` sizing in Roblox so bars stretch on wide screens | Offset at 1080p reference + one `UIScale`, plus `UIAspectRatioConstraint` |
| Use 12–14 px text "to keep it subtle" | 18 px PC / 26 px console minimum at 1080p |
| Encode health by green → red colour only | Segments, numbers option, pulse and sound |
| Animate every counter constantly | Count-up only on change; tabular digits |
| Forget safe areas/insets on phones and TVs | `ScreenInsets`, `Screen.safeArea`, title-safe margin slider |
| Create a new TextLabel per damage number | Pool and reuse |
| Mix icon styles from three packs | One icon set ([[Icon Systems - Building a Custom Icon Set]]) |

## Pitfalls

| Mistake | Fix |
|---|---|
| HUD designed at 4K, unreadable at 720p | Design at 1080p, test at 720p/800p and phone |
| Everything always visible | Contextual fade rules above |
| Health shown only as red/green | Shape, segments, numbers option, low-health pulse + sound |
| Notifications stacking over the reticle | One queued feed in a fixed corner |
| Ultrawide players see HUD in far corners | Centred 16:9 HUD box option |
| Text over bright skies disappears | Outline / shadow / backing plate |
| Similar meters side by side (stamina next to mana, same colour) | Different shapes, positions and colours |
| No HUD scale / opacity setting | Add both (cheap and high-value) |

## Checklist
- [ ] Every element classified (diegetic/spatial/meta/non-diegetic) and placed in a zone.
- [ ] Centre clear; all critical HUD inside title-safe; ultrawide handled.
- [ ] Minimum text sizes met at 720p/800p and on the smallest phone.
- [ ] Contextual show/hide rules implemented; low health always visible.
- [ ] Redundant cues for health, damage direction and alerts.
- [ ] HUD scale, opacity, per-element toggles (and safe-area margin) in settings.

## FAQ

**Where should currency go in a Roblox simulator?**
Top-left or a left rail, big icons with large numbers, clear of the Roblox top bar via `CoreUISafeInsets`. It is the number players check most, so it must be readable at a glance.

**Should the HUD use Scale or Offset sizes in Roblox?**
Design in offset pixels at a 1080p reference and scale the whole HUD with one `UIScale`. Pure scale sizing distorts shapes across aspect ratios; pure offset breaks on phones.

**How much of the screen may the HUD cover?**
Keep the centre ~40 % clear and the total HUD to roughly 15–20 % of the screen area in action games (a convention, **unverified**). Simulators can be denser because the action is slow.

**When should HUD elements fade?**
Fade non-critical elements 3–5 s after the last change; keep low health, objectives and anything the player must react to visible. Fade in 100–150 ms, out 250–400 ms.

**Are diegetic HUDs worth it for a small team?**
Rarely. They are harder to read and expensive to build. Use spatial markers (prompts, nameplates) and a clean non-diegetic HUD; add one diegetic touch if it fits the theme.

**How do I handle ultrawide monitors?**
Anchor the HUD to a centred 16:9 box by default and offer a "stretch HUD" option.

**What's the best way to show low backpack capacity?**
Bar + "FULL" text + colour change + a gentle 1–1.5 Hz pulse, and a sound once when it fills. Never colour alone.
**What makes a HUD look "premium" rather than amateur?**
Restraint and consistency: one plate style, one outline weight, fixed colour roles, one icon style, tabular numbers and a clear centre. Most amateur HUDs mix fonts, glows and icon packs. See the HUD visual language table above.

**Should damage numbers be on by default?**
For loot/ARPG and simulator games yes; for tactical shooters usually no. Always provide a toggle and aggregate rapid hits.

**How do I make HUD text readable over snow and sky?**
Dark plate at 50–70 % opacity behind clusters, or a 1–2 px dark outline plus soft shadow. Test over the brightest and busiest scene in the game.

**How many elements can a corner hold?**
Up to about three distinct elements; beyond that, group them into one plate or move something to contextual display.

## Unverified / changes fast
- Roblox top-bar height and the HUD-area percentage are **unverified**; read `GuiService:GetGuiInset()` at runtime.
- Element pixel sizes are conventions drawn from common games, not published standards.
- Title-safe 90 % / action-safe 93–95 % figures come from broadcast practice; check each console's current certification requirements.
- HUD colour-role hex values are suggested defaults, not an industry standard; contrast-check against your own scenes.
- Godot stretch-mode vs Control scaling advice should be checked against the current Godot 4.x docs ("Multiple resolutions").

## Real-world references
- [[Game HUD References]] — 23 HUDs (Hades, Valorant, Apex, Zelda) with layout and palette specs.
- [[Roblox UI References]] — simulator HUDs, rails and currency stacks.
- [[Mobile Game UI References]] — mobile HUD layouts inside safe areas.
- [[Screen Blueprints - Common App and Web Screens]] — Roblox main menu and settings blueprints that sit on top of this HUD.
- Xbox Accessibility Guidelines — https://learn.microsoft.com/en-us/gaming/accessibility/guidelines
- Game UI Database — https://www.gameuidatabase.com/
- Roblox Creator Docs, UI — https://create.roblox.com/docs/ui
- [[Sleek Game and Roblox UI References]] — clean HUDs and menus (Balatro, Pokémon TCG Pocket, Hades II, Roblox Laser Tag sample) with rebuild specs.
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — restraint rules that also apply to HUDs.

## Sources
- Toptal – Game UI guide (four interface types): https://www.toptal.com/designers/gui/game-ui
- Game Developer – User interface design in video games: https://www.gamedeveloper.com/design/user-interface-design-in-video-games
- Game Developer – Perceiving without looking: designing HUDs for peripheral vision: https://www.gamedeveloper.com/design/perceiving-without-looking-designing-huds-for-peripheral-vision
- Unity – Video game UX and UI basics: https://unity.com/blog/video-game-ui-ux-basics
- Sketch – Game UI design (Game UI Database reference): https://www.sketch.com/blog/game-ui-design/
- Game UI Database: https://www.gameuidatabase.com/
- Apple HIG – Layout (tvOS safe area): https://developer.apple.com/design/human-interface-guidelines/layout
- Xbox Accessibility Guideline 101: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101
- Game Accessibility Guidelines – Basic: https://gameaccessibilityguidelines.com/basic/
- Roblox Creator Docs – CanvasGroup / TweenService: https://create.roblox.com/docs/reference/engine/classes/CanvasGroup
- Unity – Screen.safeArea: https://docs.unity3d.com/ScriptReference/Screen-safeArea.html
- Unity – UI optimisation tips (split canvases): https://unity.com/how-to/unity-ui-optimization-tips
- Godot – Multiple resolutions: https://docs.godotengine.org/en/stable/tutorials/rendering/multiple_resolutions.html

## Related
- [[Game Menus Inventory Shop and Onboarding]] · [[Game Input and Readability]] · [[Game Feel and Juice]]
- [[Game UI Implementation in Engines]] · [[UI Development]] · [[Shaders and VFX Basics]]
- [[Game HUD References]] · [[Roblox UI References]] · [[Mobile Game UI References]]
- [[Accessibility Checklist]] · [[Laws of UX]] · [[UI Design MOC]]
- [[Sleek Game and Roblox UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Icon Systems - Building a Custom Icon Set]]
