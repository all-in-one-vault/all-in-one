---
created: 2026-11-27
updated: 2026-12-01
tags: [ui, game-ui, juice]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "Game feel and 'juice' with numbers: the classic talks, a tuning table (hit-stop frames, trauma-based screen shake, squash ratios, coyote time, input buffering, sound pitch variance), UI juice recipes for buttons, coins, counters and rewards, intensity tiers, accessibility toggles, and Luau/CSS code."
use-when: ["a game or game menu feels flat or unresponsive", "adding screen shake, hit-stop, particles or reward animations", "making Roblox simulator UI feel satisfying", "tuning platformer or action controls", "checking juice does not hurt accessibility or readability"]
stack: [roblox, luau, unity, godot, css]
level: intermediate
verified: 2026-11-28
---

# Game Feel and Juice

"Juice" is the layered audio-visual feedback that makes an input feel satisfying, applied to both gameplay and UI (buttons, rewards, menus). Base UI animation rules are in [[Motion and Micro-interactions]]; sound design in [[Audio in Games]]; VFX in [[Shaders and VFX Basics]].

> [!summary] TL;DR
> - **Responsiveness first, flourish second:** input → visible response in the same or next frame; juice never adds input lag.
> - **Cheapest big wins:** sound (with ±5–10 % pitch variance), hit-stop (2–6 frames), a small decaying screen shake, a 1.2/0.8 squash, and a coin fly-to-counter + counter bump.
> - **Screen shake:** trauma model — add 0.2–0.6 trauma per hit, shake = trauma² (or ³), max offset 10–20 px, max roll 2–5°, decay ~1–2 trauma/s, Perlin noise not random jitter.
> - **Scale intensity with importance** (3 tiers) and make repeated reward animations skippable.
> - **Always ship toggles:** shake, flashing, camera bob, motion blur, haptics; honour OS reduce motion; ≤ 3 flashes/s.

## Use this note when
- A build "works" but feels flat; or a menu, shop or reward screen needs to feel satisfying.
- Read instead: [[Game UI Types and HUD Design]] for where feedback appears, [[Component State Matrix]] for normal UI states, [[Core Loops, Progression and Rewards]] for why rewards matter.

## The classic talks

- **"Juice It or Lose It"**, by Martin Jonasson and Petri Purho. It's listed on GDC Vault under GDC Europe 2012, and other sources place it at Nordic Game 2012. They take a plain block-breaker and keep adding tweening, particles, screen shake, sound and squash-and-stretch until it feels alive. Their claim: the juicier the game, the more fun it is to play.
- **"The Art of Screenshake"**, by Jan Willem Nijman (Vlambeer), given at the Control Conference in Amsterdam (year unverified). He takes a dull shooter through about 30 small tweaks:
  - basic animation and sound
  - lower enemy HP
  - more bullets and enemies
  - bigger explosions
  - permanence (smoke and debris stay)
  - camera kick and shake
  - meaning (a game over screen)
  - slow motion
- **"Math for Game Programmers: Juicing Your Cameras With Math"**, Squirrel Eiserloh (GDC 2016): the **trauma** model for screen shake and smoothed noise instead of random offsets (from memory; details **unverified**).
- **Steve Swink, *Game Feel* (2008):** game feel = real-time control + simulated space + polish. Most "feel" problems are control problems before they are polish problems.
- Counterpoint: a later Game Developer talk argued that too much polish can **cost immersion**. Juice should serve the game, not drown it.

## Control feel (before any polish)

| Technique | Typical value | Why |
|---|---|---|
| Input latency | Respond on the frame of input; total < ~50–100 ms | Anything slower feels "floaty" |
| Coyote time | 80–150 ms after leaving a ledge | Jump still works a moment after walking off |
| Jump buffer | 100–150 ms before landing | Early jump presses aren't lost |
| Variable jump height | Cut upward velocity by 40–60 % on release | Control over jump arc |
| Acceleration to top speed | 0.05–0.2 s (snappy) to 0.3–0.5 s (weighty) | Sets the game's "weight" |
| Turn-around | Faster deceleration than acceleration | Precise stops |
| Attack buffer / cancel windows | 100–200 ms | Combos feel fluid |

(Common platformer/action values, **unverified** as standards — tune by playtest.)

## Juice toolbox (gameplay and UI)

| Technique | What it does | Tuning tips |
|---|---|---|
| **Tweening / easing** | Smooth, eased movement instead of snapping | Use ease-out on arrival and overshoot (back/elastic) for playful UI |
| **Squash and stretch** | Shows weight and impact | Keep volume roughly constant (scale X 1.2 → Y 0.83). Use it briefly, around 80–150 ms (my guideline, unverified) |
| **Screen shake** | Shows impact and power | Small, short and decaying. Scale it with event importance. **Always provide a toggle** |
| **Hit-stop / freeze frame** | Brief pause on impact that sells weight | 2–6 frames at 60 fps (≈ 33–100 ms). Use it on big hits, not every hit; freeze attacker and victim, not the UI |
| **Camera kick** | Recoil pushes the camera opposite the aim | Nijman's example nudges about 6 px back from the aim direction |
| **Particles** | Sparks, dust, coins, confetti | Keep them readable. They must not hide threats or UI. Burst 8–30 particles, lifetime 0.3–1 s |
| **Flash / tint** | A white flash on a hit enemy, or a button flash on press | 1–3 frames white; respect the photosensitivity limit (≤ 3 flashes per second) |
| **Sound** | The biggest single feel multiplier | Pitch-randomise repeated sounds by ±5–10 %, volume ±1–2 dB. Layer sounds for big moments |
| **Haptics** | Physical confirmation on controllers and phones | Pair with sound. Light tick 10–20 ms for UI; heavier 40–80 ms for impacts. Provide an intensity slider or off switch (GAG) |
| **Permanence** | Debris, decals, shells stay behind | Budget them for performance. Fade old ones |
| **Number pop-ups** | Damage, coins, XP | Scale with value, use eased rise and fade, and aggregate fast streams |
| **Anticipation** | Wind-up before an action | Too much adds input lag, so keep player-initiated actions snappy |
| **Slow motion** | Emphasises a finishing blow | 0.2–0.5× for 0.3–1 s, rare |
| **Chromatic aberration / zoom punch** | Impact | Tiny and brief; disable under reduced motion |

### Screen shake (trauma model)

- Each event adds trauma (0–1): small hit 0.1–0.2, big hit 0.3–0.4, explosion 0.5–0.7.
- Shake amount = `trauma²` (or `trauma³`) so small hits barely shake and big ones really do.
- Offset = `maxOffset × shake × noise(t)` per axis; `maxOffset` 10–20 px (2D) or 0.1–0.3 studs/units; roll `maxAngle × shake × noise` with `maxAngle` 2–5°.
- Use smooth noise (Perlin/simplex) at 15–30 Hz-ish frequency, not `random()` every frame.
- Decay trauma linearly at ~1–2 per second.
- Global multiplier from settings (0–100 %), defaulting to 100 % but **0 when reduced motion is on**.

## Juice in UI (menus, rewards, shops)

- **Buttons:** scale down slightly on press (about 0.95), spring back on release, play a click sound and a haptic tick. Use a distinct "can't do that" shake for invalid actions.
- **Rewards (Peak-End Rule):** make level-complete, chest-open and rank-up the most polished moments, with a count-up, burst and fanfare. Let players **skip or speed up** repeated reward animations.
- **Currency:** coins fly to the counter, the counter ticks up and the counter bumps. This connects cause and effect.
- **Progress bars:** ease the fill and flash when complete (Goal-Gradient).
- **Notifications:** slide in with ease-out and leave faster with ease-in (see [[Motion and Micro-interactions]]).
- **UI sound:** a GDC 2025 talk on UI sound design stressed sounds that inform instantly without turning into noise.

### UI juice recipes

| Moment | Recipe |
|---|---|
| Button press | Scale 1 → 0.94 in 60 ms, release to 1.04 then 1.0 (back-out 150–200 ms); click 30–80 ms sound; light haptic |
| Hover/focus (game menus) | Scale 1.05–1.08 in 100 ms, border glow, soft tick sound (quieter than click) |
| Invalid action | Horizontal shake ±6 px × 3 cycles in 300 ms, low "bonk" sound, red flash on the price |
| Coin pickup → counter | 5–15 coins spawn at the source, fly on a curved path (quadratic bezier, control point offset up/sideways) in 400–700 ms staggered 20–40 ms, each arrival bumps the counter scale 1 → 1.15 → 1 (100 ms) and ticks the number; pitch rises slightly per coin |
| Counter count-up | 300–800 ms ease-out, tabular numerals; for huge numbers, abbreviate (1.2M) and animate the last digits |
| Chest / egg open | Anticipation shake 300–600 ms (grows), flash + burst, item reveal with rarity-coloured rays (rotate slowly), name + rarity text pop with back-out; skip on tap after first time |
| Level up / rebirth | Screen-wide but short (≤ 1.5 s): radial burst, big number, fanfare; summary of what unlocked; "Continue" focused |
| Purchase success | Item flies into inventory icon, inventory icon bounces, "Equipped!" toast |
| Progress bar complete | Fill eases 300 ms, white flash 1–2 frames, sparkle, bar pulses once |
| Daily reward claim | Card flip 300 ms, reward fly-to-counter, calendar day check stamp |

### Intensity tiers

| Tier | Events | Budget |
|---|---|---|
| 1 Routine | Button presses, small pickups, hover | Sound + tiny scale; no shake, no particles beyond a few |
| 2 Notable | Kill, upgrade, quest step, purchase | Particles, small shake (0.2 trauma), number pop, haptic |
| 3 Peak | Boss kill, level up, rare drop, rebirth, win | Hit-stop, bigger shake, slow-mo or burst, fanfare, full-screen moment (≤ 1.5–2 s, skippable) |

If everything is tier 3, nothing is. Rare drops should feel rarer than common ones (rarity-scaled celebration).

## Guardrails

- **Feedback must stay readable.** Juice should never hide the information players need (enemy tells, HUD, prompts).
- **Scale intensity with importance.** If everything shakes, nothing feels big.
- **Don't add input latency.** The response to player input comes first, then the flourish.
- **Accessibility toggles:** screen shake, flashing, camera bob, motion blur and haptics, and honour OS reduce-motion where the platform exposes it (see [[Accessibility Checklist]]).
- Avoid flickering images and repeating patterns (a GAG basic guideline).
- Watch performance: particles and post-effects on low-end mobile hardware. Pool particle and coin objects instead of creating them per event.
- **Ethics:** juice around paid random items and near-misses is where it becomes manipulative; keep celebration honest (see [[Dark Patterns and Ethical Monetization]]).

## Code

Not run — check before use.
```lua
--!strict
-- Roblox: trauma-based camera shake (client). Call Shake.add(0.3) on impacts.
local RunService = game:GetService("RunService")
local camera = workspace.CurrentCamera

local Shake = { trauma = 0, intensity = 1 } -- intensity from settings: 0 disables
local MAX_OFFSET = 0.35   -- studs
local MAX_ROLL = math.rad(3)
local DECAY = 1.5         -- trauma per second
local FREQ = 18           -- noise speed

function Shake.add(amount: number)
	Shake.trauma = math.min(1, Shake.trauma + amount)
end

local t = 0
RunService:BindToRenderStep("TraumaShake", Enum.RenderPriority.Camera.Value + 1, function(dt)
	if Shake.trauma <= 0 or Shake.intensity <= 0 then return end
	t += dt * FREQ
	local s = (Shake.trauma ^ 2) * Shake.intensity
	local ox = math.noise(t, 0.1) * MAX_OFFSET * s
	local oy = math.noise(t, 7.3) * MAX_OFFSET * s
	local roll = math.noise(t, 13.7) * MAX_ROLL * s
	camera.CFrame = camera.CFrame * CFrame.new(ox, oy, 0) * CFrame.Angles(0, 0, roll)
	Shake.trauma = math.max(0, Shake.trauma - DECAY * dt)
end)

return Shake
```
(The default Roblox camera rewrites `CFrame` every frame, so this offsets it after the camera update; if you use a custom camera, apply the offset inside it instead.)

Not run — check before use.
```lua
--!strict
-- Roblox: coins fly from a world/screen point to the currency counter, bumping it on arrival
local TweenService = game:GetService("TweenService")
local RunService = game:GetService("RunService")

local function bezier(a: Vector2, c: Vector2, b: Vector2, t: number): Vector2
	local u = 1 - t
	return a * (u * u) + c * (2 * u * t) + b * (t * t)
end

local function flyCoins(layer: GuiObject, coinTemplate: ImageLabel, from: Vector2, counter: GuiObject, counterScale: UIScale, count: number, onEach: () -> ())
	local target = counter.AbsolutePosition + counter.AbsoluteSize / 2
	for i = 1, count do
		task.delay((i - 1) * 0.03, function()
			local coin = coinTemplate:Clone()
			coin.AnchorPoint = Vector2.new(0.5, 0.5)
			coin.Visible = true
			coin.Parent = layer
			local control = from + Vector2.new(math.random(-120, 120), -math.random(80, 160))
			local duration, elapsed = 0.55, 0
			local conn: RBXScriptConnection
			conn = RunService.RenderStepped:Connect(function(dt)
				elapsed += dt
				local a = math.min(1, elapsed / duration)
				local eased = 1 - (1 - a) ^ 3 -- ease-out cubic
				local p = bezier(from, control, target, eased)
				coin.Position = UDim2.fromOffset(p.X, p.Y)
				if a >= 1 then
					conn:Disconnect(); coin:Destroy()
					onEach() -- e.g. increment displayed number + play tick with rising pitch
					counterScale.Scale = 1.15
					TweenService:Create(counterScale, TweenInfo.new(0.1), { Scale = 1 }):Play()
				end
			end)
		end)
	end
end

return flyCoins
```
(`AbsolutePosition` ignores the GUI inset unless `ScreenGui.IgnoreGuiInset` matches on both layers — keep the coin layer and the counter in ScreenGuis with the same inset setting. Pool coins for big bursts.)

Not run — check before use.
```css
/* Web game menu button juice with reduced-motion fallback */
.game-btn { transition: transform 120ms cubic-bezier(0.34, 1.56, 0.64, 1); }
.game-btn:hover, .game-btn:focus-visible { transform: scale(1.06); }
.game-btn:active { transform: scale(0.94); transition-duration: 60ms; }
.game-btn.invalid { animation: bonk 300ms ease-in-out; }
@keyframes bonk { 20%, 60% { transform: translateX(-6px); } 40%, 80% { transform: translateX(6px); } }
@media (prefers-reduced-motion: reduce) {
  .game-btn, .game-btn:hover, .game-btn:active { transform: none; transition: none; }
  .game-btn.invalid { animation: none; outline: 2px solid #FF958E; }
}
```

## Juice budget and performance (Roblox phones)

| Item | Budget on a low-end phone | Why |
|---|---|---|
| Live UI tweens at once | ≤ 20–30 | Each `TweenService` tween updates every frame |
| Coin sprites in one burst | 8–15 (cap), pooled | More than ~15 reads as noise and costs instances |
| `UIGradient` rotation loops (sunburst rays) | 1–2 visible | Rotating large images is fill-rate heavy |
| Particle emitters in a reward view | 1 burst, `Rate` 0, `:Emit(20)` | Continuous emitters behind UI waste GPU |
| Sounds per event | 1 primary + 1 layer | `SoundService` voices are limited; overlapping clicks smear |
| Full-screen flashes | ≤ 1 per peak moment, ≤ 3 per second ever | Photosensitivity |

(Numbers are practical budgets from simulator-style games, **unverified** as Roblox guidance; profile with the MicroProfiler (Ctrl+F6) on a real phone.)

## Worked example

**Roblox simulator: "Buy egg" → hatch → reward, tuned by tier, with the galaxy-neon palette.**

Screen pieces: shop tile (`#15181E`, radius `UDim.new(0, 16)`, 2 px `UIStroke` `#23272C`), Buy button `UDim2.fromOffset(180, 56)` lime `#8CF834` fill with `#0A0D13` text (14.4:1), coin counter top-left (`#FAFAFB` 28 px GothamBold/BuilderSans Bold with a 2 px `#0A0D13` `UIStroke` for legibility over the world).

| Beat | Tier | Recipe (exact) |
|---|---|---|
| Hover/focus Buy | 1 | `UIScale` 1 → 1.06 in 0.1 s Quad Out; `UIStroke` 3 px `#03EDF7`; tick sound volume 0.3 |
| Press Buy | 1 | `UIScale` → 0.94 in 0.06 s, release → 1.0 with Back Out 0.18 s; click sound, pitch 1 ± 0.06 |
| Not enough coins | 1 | Shake ±6 px × 3 in 0.3 s; price text flashes `#FF958E` once; "Need 120 more" label appears 2 s; bonk sound |
| Coins leave counter | 2 | 10 coins fly **from** counter to the egg (reverse of pickup), 0.45 s, stagger 0.03 s; counter counts down over 0.4 s |
| Egg anticipation | 2 | Egg `Rotation` wobble ±8° growing to ±14° over 0.8 s (3 wobbles), light camera shake trauma 0.15 |
| Hatch (common) | 2 | White flash `BackgroundTransparency` 0.3 → 1 in 0.12 s; burst `:Emit(15)`; pet pops `UIScale` 0 → 1.1 → 1 (0.25 s Back Out); rarity label "Common" `#B4B7BE` |
| Hatch (legendary) | 3 | Hit-stop 0.1 s (freeze the egg tween), trauma 0.45, rays `ImageLabel` rotating 30°/s tinted magenta `#FF40D0`, fanfare, name text count-in letter by letter 0.03 s each, "Legendary" `#FF8A3F` + star icon (not colour alone) |
| Skip | — | Any tap after 0.5 s jumps to final frame; after the 3rd hatch, "Auto-skip" toggle appears |
| Close | — | Reward card exits 0.15 s (faster than entry); focus returns to the Buy button |

Not run — check before use.
```lua
--!strict
-- Tiered UI press juice for any GuiButton. Reads the player's "ReduceMotion" attribute.
local TweenService = game:GetService("TweenService")
local Players = game:GetService("Players")

local PRESS = TweenInfo.new(0.06, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local RELEASE = TweenInfo.new(0.18, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
local HOVER = TweenInfo.new(0.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)

local function reduceMotion(): boolean
	return Players.LocalPlayer:GetAttribute("ReduceMotion") == true
end

local function juice(button: GuiButton, clickSound: Sound?)
	local scale = button:FindFirstChildOfClass("UIScale") or Instance.new("UIScale")
	scale.Parent = button
	local function to(target: number, info: TweenInfo)
		if reduceMotion() then scale.Scale = 1 return end
		TweenService:Create(scale, info, { Scale = target }):Play()
	end
	button.MouseEnter:Connect(function() to(1.06, HOVER) end)
	button.SelectionGained:Connect(function() to(1.06, HOVER) end)
	button.MouseLeave:Connect(function() to(1, HOVER) end)
	button.SelectionLost:Connect(function() to(1, HOVER) end)
	button.MouseButton1Down:Connect(function() to(0.94, PRESS) end)
	button.MouseButton1Up:Connect(function() to(1, RELEASE) end)
	button.Activated:Connect(function()
		if clickSound then
			clickSound.PlaybackSpeed = 1 + (math.random() - 0.5) * 0.12 -- ±6 % pitch
			clickSound:Play()
		end
	end)
end

return juice
```
Settings page row: "Screen shake" slider 0–100 % (default 100, forced 0 when Reduce motion on), "Flashing effects" toggle, "Auto-skip hatch animations" toggle — all saved in the player's settings profile ([[Save Systems and Settings Menus]]).

## What great looks like (juice acceptance checklist)

- [ ] **Zero added input latency:** the first visual response to any input appears in the same or next frame; flourishes run after it.
- [ ] **Every juice effect is assigned a tier** (routine / notable / peak) and the tier budget is respected; ≤ 1 peak moment per ~30 s of play in normal flow.
- [ ] **Sound on every interaction**, with 2–4 variations or ±5–10 % pitch; UI sounds 30–150 ms, quieter than gameplay.
- [ ] **Readability preserved:** during the busiest moment, threats, HUD and prompts remain visible (screenshot test).
- [ ] **Toggles exist and work:** screen shake slider, flashing off, camera bob off, haptics intensity, reduce motion (zero shake, fades instead of slides).
- [ ] **Photosensitivity:** no more than 3 flashes per second, no large saturated red flashes; full-screen flashes ≤ 1 per peak.
- [ ] **Skippable:** repeat reward animations can be skipped after ~0.5 s; auto-skip offered after the third repeat.
- [ ] **Performance:** pooled particles/sprites; frame time stays within budget on the lowest target during peaks.
- [ ] **Honest:** no near-miss teases or fake excitement around paid random rewards.

## UI sound spec (what to ask for or make)

| Sound | Length | Character | Loudness relative to UI bus |
|---|---|---|---|
| Hover / focus tick | 20–50 ms | Soft, high, short decay | −12 to −18 dB below click |
| Click / confirm | 40–100 ms | Crisp transient, mid-high | Reference (0 dB) |
| Back / cancel | 40–100 ms | Lower pitch than confirm | −3 dB |
| Error / invalid | 120–250 ms | Low, dull "bonk" or two-note down | 0 dB |
| Coin tick | 30–60 ms | Bright; pitch rises per coin in a burst (+1 semitone each, cap +12) | −3 to −6 dB |
| Reward / level up | 0.8–2 s | Musical, layered (whoosh + chime + sparkle) | +3 dB, ducks music 4–6 dB |
| Notification | 150–400 ms | Distinct, not alarming | −3 dB |

Rules: export short UI sounds as uncompressed or high-bitrate files and keep their start trimmed to 0 ms silence; keep a separate "UI" volume slider; never play more than ~2 UI sounds on the same frame. Sound sources: [[Audio in Games]].

## Haptics by platform (games)

| Platform | API | Routine | Notable | Peak |
|---|---|---|---|---|
| Roblox | `HapticService:SetMotor(Enum.UserInputType.Gamepad1, Enum.VibrationMotor.Small, v)` (mobile vibration support varies by device) | Small 0.2 for 50 ms | Large 0.5 for 100 ms | Large 0.8 for 200 ms, decaying |
| Unity (Input System) | `Gamepad.current?.SetMotorSpeeds(low, high)`; `Handheld.Vibrate()` (crude) on mobile | 0.1/0.2 for 40 ms | 0.4/0.6 for 120 ms | 0.8/1.0 for 250 ms |
| Godot | `Input.start_joy_vibration(device, weak, strong, duration)`; `Input.vibrate_handheld(ms)` | 0.2/0, 0.05 s | 0.4/0.4, 0.12 s | 0.6/1.0, 0.25 s |
| iOS/Android apps | Core Haptics / `UIImpactFeedbackGenerator`; Android `VibrationEffect` / `HapticFeedbackConstants` | selection | success | custom pattern (rare) |

Always multiply by the player's haptics intensity setting, and stop motors on pause and focus loss.

## Godot 4: trauma shake + hit-stop

Not run — check before use.
```gdscript
# shake_camera.gd — attach to Camera2D
extends Camera2D

@export var max_offset := Vector2(16, 12)   # px
@export var max_roll := 0.05                # radians (~3°)
@export var decay := 1.5                    # trauma per second
var trauma := 0.0
var _t := 0.0
@onready var noise := FastNoiseLite.new()

func _ready() -> void:
	noise.seed = randi()
	noise.frequency = 0.8

func add_trauma(amount: float) -> void:
	trauma = minf(1.0, trauma + amount * Settings.shake_intensity)   # Settings autoload; 0 when reduce motion

func _process(delta: float) -> void:
	if trauma <= 0.0:
		offset = Vector2.ZERO; rotation = 0.0; return
	_t += delta * 30.0
	var s := trauma * trauma
	offset = Vector2(max_offset.x * s * noise.get_noise_2d(_t, 0.0), max_offset.y * s * noise.get_noise_2d(0.0, _t))
	rotation = max_roll * s * noise.get_noise_2d(_t, _t)
	trauma = maxf(0.0, trauma - decay * delta)

# hitstop.gd — autoload. Freezes gameplay, not UI: put UI nodes on process_mode = ALWAYS.
func hit_stop(seconds := 0.06) -> void:
	Engine.time_scale = 0.0
	await get_tree().create_timer(seconds, true, false, true).timeout   # ignore_time_scale = true
	Engine.time_scale = 1.0
```

## Unity: hit-stop without freezing UI or input

Not run — check before use.
```csharp
using System.Collections;
using UnityEngine;

public class HitStop : MonoBehaviour
{
    public static HitStop I { get; private set; }
    bool active;
    void Awake() => I = this;

    /// UI Toolkit/uGUI animations should use unscaled time so menus keep moving.
    public void Freeze(float seconds = 0.06f, float scale = 0f)
    {
        if (!active) StartCoroutine(Run(seconds, scale));
    }

    IEnumerator Run(float seconds, float scale)
    {
        active = true;
        float previous = Time.timeScale;
        Time.timeScale = scale;
        yield return new WaitForSecondsRealtime(seconds);
        Time.timeScale = previous;
        active = false;
    }
}
```
Read input in `Update` (unscaled) and buffer it during the freeze so a press is never lost.

## Juice outside games: product apps

Sleek apps use juice too, but quieter and rarer. Values are smaller than game values above and follow [[What Makes a UI Feel Sleek - Patterns and Recipes]].

| Moment | App-grade juice | Avoid |
|---|---|---|
| Task / habit completed | Checkbox fill 150 ms + tick draw 200 ms + light haptic (selection/success) | Confetti on every check |
| Milestone (7-day streak, first project shipped) | One celebratory screen or sheet ≤ 1.5 s, confetti once, share option | Repeating it each day |
| Copy / save | Icon swap to check for 1.5 s, "Copied" toast | Sound in a work app (unless opt-in) |
| Drag reorder | Lifted item scale 1.02 + shadow, neighbours slide 150–200 ms | Wobbling items |
| Pull to refresh | Native spinner; light haptic at threshold | Custom 2 s animations |
| Payment success | Clear check + amount + "Receipt sent" in 300 ms | Fake loading to "feel secure" |

Look at Duolingo, Things and Flighty in [[Sleek Mobile App UI References]] for restrained, high-quality celebration.

## Second worked example: habit-tracker mobile app "complete habit" (SwiftUI + Compose)

| Beat | Tier | Recipe |
|---|---|---|
| Tap the ring | 1 | Ring fills clockwise 250 ms ease-out (`.spring(duration: 0.3, bounce: 0.15)` / `spring(dampingRatio = 0.8f)`), haptic `.success` on completion only |
| Streak number | 1 | Number rolls up 1 step with `.contentTransition(.numericText())` (iOS 17+) / `AnimatedContent` slide-up 200 ms |
| 7-day milestone | 3 (app-level) | Sheet with large "7" (72 pt bold, tabular), 1 confetti burst (≤ 40 particles, 1.2 s), "Share" + "Done"; once per milestone |
| Undo | — | Snackbar "Marked done · Undo" 5 s; undo reverses the ring 150 ms (faster than entry) |
| Reduce Motion on | — | Ring changes instantly with a fade; no confetti; haptic remains |

Not run — check before use.
```swift
struct HabitRing: View {
    @Binding var done: Bool
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    var body: some View {
        Button { done.toggle() } label: {
            ZStack {
                Circle().stroke(.quaternary, lineWidth: 6)
                Circle().trim(from: 0, to: done ? 1 : 0)
                    .stroke(.tint, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                Image(systemName: "checkmark").font(.title3.bold()).opacity(done ? 1 : 0)
            }
            .frame(width: 44, height: 44)
        }
        .buttonStyle(.plain)
        .animation(reduceMotion ? .none : .spring(duration: 0.3, bounce: 0.15), value: done)
        .sensoryFeedback(.success, trigger: done) { _, new in new }
        .accessibilityLabel("Drink water").accessibilityValue(done ? "Done" : "Not done")
    }
}
```

## Common AI mistakes with juice

| AI tends to… | Fix |
|---|---|
| Use `math.random()` offsets every frame for shake | Trauma² × smooth noise × decay |
| Put the flourish before the response (wind-up on player input) | Response first; anticipation only for enemies/non-player events |
| Make every button bounce with elastic easing | Back-out only on game buttons; apps use short ease-out |
| Create new Instances/GameObjects per particle | Pool |
| Freeze UI and input during hit-stop | Scale gameplay time only; UI on unscaled time |
| Add confetti to a productivity app on every action | Celebrate milestones only |
| Forget toggles | Shake, flash, haptics, reduce motion in settings |
| Write 600 ms+ hover animations | 100 ms hover, 60 ms press |

## Pitfalls

| Mistake | Fix |
|---|---|
| Random jitter shake every frame | Trauma + smooth noise + decay |
| Shake on every hit | Tier the events |
| Long unskippable reward animations | Skip/fast-forward after first view |
| Particles covering enemies or prompts | Lower count, lower alpha, render under HUD |
| Hit-stop freezing the UI or input | Freeze only gameplay actors; buffer input |
| Same sound repeated identically | ±5–10 % pitch, 2–4 variations |
| Juice used to dress up paid randomness | Honest celebration, odds disclosed |
| No shake/flash/haptics toggles | Add them to Accessibility settings |

## Key takeaways

- Juice is layered feedback: tween, squash, particles, shake, sound and haptics. Add it incrementally and playtest each layer.
- Sound and hit-stop often give the most feel for the least work.
- Put your best juice on peak moments (rewards, wins) and keep routine UI juice short and skippable.
- Always ship toggles for shake, flashing and haptics. Juice must never cost readability or responsiveness.

## FAQ

**What's the single cheapest juice upgrade?**
Sound with ±5–10 % pitch variance on every press and pickup, then a press-scale on buttons. Both take minutes and change feel more than particles.

**How much screen shake is too much?**
If players notice the shake on routine hits, it's too much. Use trauma² with 0.1–0.2 per small hit, cap the offset at 0.3–0.35 studs, and always provide a 0–100 % slider.

**Should UI buttons fire on press or release in a Roblox game?**
`Activated` fires on release, which lets players slide off to cancel — keep it for purchases. For fast gameplay buttons (attack, jump on mobile), use press (`InputBegan`).

**Do reward animations hurt retention if they're long?**
Long unskippable ones do, after the first few. Keep peak moments ≤ 1.5–2 s, allow tap-to-skip after 0.5 s and offer auto-skip for repeat hatches.

**Is juice on paid eggs manipulative?**
Celebration is fine; near-miss teases ("almost legendary!") and hiding odds are not, and Roblox requires odds disclosure for paid random items. See [[Dark Patterns and Ethical Monetization]] and [[Monetisation Policy, Safety and Age Rules]].

**How do I respect reduced motion on Roblox?**
Offer your own "Reduce motion" setting (store it as a player attribute) and check it in every tween helper. Swap scale/slide for opacity fades, zero shake.

**Will particles and tweens lag phones?**
They can. Pool coin sprites, cap bursts at about 15, use one `:Emit()` burst instead of continuous emitters, and profile with the MicroProfiler. See [[Performance, Streaming and Mobile]].

**Where do the base UI timings come from?**
From [[Motion and Micro-interactions]] — juice exaggerates those timings (overshoot, bigger scale), but entries still sit in 150–300 ms.
**How do I add juice to a Discord bot?**
Lightly: level-up messages with a generated rank card, a one-off celebratory embed for milestones, and reactions or buttons that update the message instantly. No animated GIF spam; respect channel noise. See [[Discord Bot Features That Make a Great Bot]].

**Should hit-stop scale with damage?**
Yes, within limits: 2 frames for normal hits, 4–6 for crits/finishers, never longer than ~100 ms, and not on every hit of a rapid-fire weapon.

**What is the difference between juice in games and polish in apps?**
Same principles, different budget: apps keep motion under ~250 ms and celebrate rarely; games exaggerate (overshoot, shake, particles) and celebrate peaks loudly.

## Unverified / changes fast
- Juice budget numbers for Roblox phones are practical estimates, **unverified**.
- Coyote time, jump buffer, hit-stop and trauma values are common practice from talks and tutorials; tune per game.
- Eiserloh talk details are from memory.
- "Art of Screenshake" year.
- Roblox `HapticService` mobile vibration support per device, and Godot `create_timer` argument order (process_always, process_in_physics, ignore_time_scale) — check against current docs.
- UI sound loudness offsets are mixing conventions, not standards.

## Real-world references
- [[Roblox UI References]] — simulator shops and hatch screens showing rays, pops and counters.
- [[Mobile Game UI References]] — Clash Royale/Brawl Stars chest and reward reveals.
- [[Screen Blueprints - Common App and Web Screens]] — Roblox main menu and shop blueprints where these beats apply.
- [[Reference Repos - Roblox and Luau]] — Fusion and Vide animation helpers (springs) for UI juice.
- GDC Vault, Juice It or Lose It — https://gdcvault.com/play/1016789/Juice-It-or-Lose
- Game Accessibility Guidelines — https://gameaccessibilityguidelines.com/
- Roblox Creator Docs, UI — https://create.roblox.com/docs/ui
- [[Sleek Game and Roblox UI References]] — reward reveals and shop moments in Balatro, Pokémon TCG Pocket, Royal Match and Roblox experiences.
- [[Sleek Mobile App UI References]] — restrained celebration in Duolingo, Things, Flighty.
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — app-grade micro-interaction timings.

## Sources
- GDC Vault – Juice It or Lose It (Jonasson & Purho): https://gdcvault.com/play/1016789/Juice-It-or-Lose
- Game Developer – Video: Is your game juicy enough?: https://www.gamedeveloper.com/design/video-is-your-game-juicy-enough-
- Game Developer – Vlambeer co-founder shares advice on building better action games: https://www.gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games
- Game Developer – Indies, resist the urge to "juice it or lose it": https://www.gamedeveloper.com/design/video-indies-resist-the-urge-to-juice-it-or-lose-it-
- GDC Vault – Math for Game Programmers: Juicing Your Cameras With Math (Eiserloh, 2016): https://www.gdcvault.com/play/1023557/Math-for-Game-Programmers-Juicing
- Wikipedia – Game feel: https://en.wikipedia.org/wiki/Game_feel
- Kenney – Must-see videos for indie developers: https://kenney.nl/learn/must-see-videos-for-indie-developers
- GameDev.net – What was that noise? Mastering creative UI sound design (GDC 2025): https://gamedev.net/news/5816-what-was-that-noise-mastering-creative-ui-sound-design-with-intention/
- Game Accessibility Guidelines – Basic: https://gameaccessibilityguidelines.com/basic/
- Roblox Creator Docs – RunService:BindToRenderStep, math.noise: https://create.roblox.com/docs/reference/engine/classes/RunService
- Godot – FastNoiseLite and SceneTree.create_timer: https://docs.godotengine.org/en/stable/classes/class_scenetree.html
- Unity – Time.timeScale and WaitForSecondsRealtime: https://docs.unity3d.com/ScriptReference/Time-timeScale.html
- Unity Input System – Gamepad.SetMotorSpeeds: https://docs.unity3d.com/Packages/com.unity.inputsystem@latest
- Roblox Creator Docs – HapticService: https://create.roblox.com/docs/reference/engine/classes/HapticService
- Apple Developer – sensoryFeedback: https://developer.apple.com/documentation/swiftui/view/sensoryfeedback(_:trigger:)

## Related
- [[Motion and Micro-interactions]] · [[Game UI Types and HUD Design]] · [[Game Menus Inventory Shop and Onboarding]]
- [[Audio in Games]] · [[Shaders and VFX Basics]] · [[Game Programming Patterns]]
- [[Core Loops, Progression and Rewards]] · [[Dark Patterns and Ethical Monetization]] · [[Delight and Polish Details]]
- [[Accessibility Checklist]] · [[Laws of UX]] · [[UI Design MOC]]
- [[Sleek Game and Roblox UI References]] · [[Sleek Mobile App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[UI Sound Design and Haptic Feedback]] — full UI sound palette, mixing and haptics per platform
