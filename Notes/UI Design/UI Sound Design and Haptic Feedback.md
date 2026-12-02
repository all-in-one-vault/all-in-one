---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, sound-design, earcons, haptics, feedback, accessibility, audio, game-ui]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to design and implement UI sounds and haptics for apps and games: when sound helps, a sound palette (tap, toggle, confirm, error, notify, reward), duration/pitch/loudness specs, variation and anti-fatigue rules, mixing on a UI bus, mute and accessibility rules, a cross-platform haptic vocabulary (iOS, Android, web, gamepads, Roblox), and code for Web Audio, Howler sprites, WinUI ElementSoundPlayer, SwiftUI sensoryFeedback, Android haptics, Godot UI buses and Roblox."
use-when: ["adding click, success, error or notification sounds to an app or game", "designing a consistent sound palette (earcons) for a product", "adding haptic feedback on iOS, Android, controllers or Roblox", "making sound and haptics accessible and easy to turn off", "mixing UI sounds against music and gameplay audio", "deciding whether an app should have UI sounds at all"]
stack: [html, javascript, web-audio, react, winui, csharp, swiftui, kotlin, android, compose, godot, gdscript, luau, roblox]
level: intermediate
verified: 2026-12-01
---

# UI Sound Design and Haptic Feedback

Sound and touch are feedback channels that work when eyes are busy: a payment "ding", a keyboard tick, the rumble when a timer ends, the coin chime in a shop. Used well they make an interface feel physical and confident; used badly they are the first thing users turn off. This note covers the **interface** layer: which events deserve sound or haptics, how those cues should sound and feel, how to mix and switch them off, and how to implement them on each platform. Gameplay audio (music, footsteps, mixing a whole game) is in [[Audio in Games]]; the game-feel tuning numbers are in [[Game Feel and Juice]]; Roblox's audio engine is in [[Audio and Sound Design on Roblox]]; where to get licensed sounds is in [[Sound Effects and Music Sources and Licences]].

> [!summary] TL;DR
> - **Productivity apps: silent by default**, with sound only for events the user isn't looking at (timer done, message received, background job finished, call). **Games and playful consumer apps: sound on**, for almost every UI action, but quieter than gameplay.
> - **Build a small palette (5–8 earcons)** that shares one sound family: tap/select, toggle on/off, confirm/success, error/invalid, notification, reward/level-up, and optionally navigation (open/close). Same instrument and key, different contour (rising = positive, falling = negative).
> - **Specs:** taps 20–80 ms; confirms 100–300 ms; notifications 300–800 ms; rewards up to ~1.5 s. Keep energy in ~1–4 kHz for clarity on phone speakers; avoid sub-200 Hz content in UI sounds.
> - **Anti-fatigue:** random pitch ±3–6 % and volume ±1–2 dB on repeated sounds, a cooldown (don't retrigger the same sound within ~50–80 ms), and voice limits (max 2–3 overlapping UI sounds).
> - **Mix UI on its own bus** 6–12 dB below gameplay peaks in games; give users separate volume sliders (Master, Music, SFX, UI) and a one-click mute. Never make sound the only signal — always pair it with a visual cue.
> - **Haptics vocabulary:** *selection tick* (scroll pickers, slider detents), *light impact* (button press, snap), *success* / *warning* / *error* (notification patterns), *heavy impact* (big game moments). Fewer, crisper haptics beat constant buzzing; respect system haptic settings and offer an in-app toggle.

## Use this note when
- You are deciding whether an app, tool, website or game should make sounds or vibrate, and for which events.
- You are briefing a sound designer or picking sounds from a library and need specs.
- You are implementing UI sounds or haptics on web, Windows, iOS, Android, Godot, Unity or Roblox.
- Read instead: [[Audio in Games]] (buses, music, loudness, middleware); [[Game Feel and Juice]] (hit-stop, shake, juice tuning); [[Notifications, Toasts and Alerts - Designing a Feedback System]] (which events deserve feedback at all); [[Accessibility Checklist]] (general a11y); [[Hotkeys, Audio, Input and RGB]] (desktop audio device plumbing).

## 1. Should this product make sounds?

| Product type | Default | Sound for | Notes |
|---|---|---|---|
| Productivity / SaaS / admin | **Off** (or only notifications) | Incoming messages, calls, timers, long jobs finished | Offices, shared spaces, screen readers — silence is expected |
| Desktop utilities (recorders, timers, clipboard) | Minimal, on for key events | Start/stop recording, timer end, capture taken | Users often work with the app in the background |
| Messaging / calls | On | Send (subtle), receive, ring, join/leave | Per-conversation mute; respect OS Do Not Disturb |
| Finance / payments | Minimal | Payment success ("ding") | Very strong association; keep exactly one success sound |
| Mobile consumer (fitness, habits, learning) | On, gentle | Completion, streaks, rewards, timers | Follow the device's silent switch for non-essential sounds |
| Games (all) | On | Nearly every UI interaction | Separate UI volume; consistent family |
| Roblox experiences | On | Buttons, purchases, rewards, errors | Many players are on phones with low volume; clear mid-range sounds |
| Discord bots | n/a | — | No UI sound (Discord controls notifications) |
| Websites | **Off** | Only after explicit user action (e.g. a game, a tool with a sound toggle) | Browsers block audio before a user gesture anyway |

**Rule of thumb:** sound is for events the user can't or isn't looking at, or for making an action feel physical when that is part of the product's character.

## 2. The sound palette (earcons)

An **earcon** is a short abstract sound with a learned meaning (as opposed to an *auditory icon*, which imitates a real sound like paper crumpling for delete). Design them as a family.

| Earcon | Event | Contour / character | Duration | Relative level |
|---|---|---|---|---|
| **Tap / select** | Button press, tab change, list select | Short, soft click or tick; no pitch movement | 20–80 ms | Lowest (−6 dB vs confirm) |
| **Hover / focus** (games only) | Cursor/focus moves between menu items | Even softer tick, slightly higher | 15–50 ms | −10 to −12 dB vs confirm |
| **Toggle on / off** | Switches, checkboxes | On: two-note up; Off: same notes down | 60–150 ms | Like tap |
| **Confirm / success** | Saved, sent, purchase complete | Rising interval (major 3rd, 5th or octave), bright | 120–300 ms | Reference level (0 dB) |
| **Error / invalid** | Invalid action, failed save, can't afford | Falling or flat, slightly dissonant or muted "bonk"; never harsh | 120–300 ms | 0 to −2 dB (don't punish) |
| **Notification** | Message received, job finished, timer done | Distinct 2–3 note motif; must be recognisable from another room | 300–800 ms | +0 to +3 dB, user-adjustable |
| **Open / close** (optional) | Panel, drawer, modal | Soft whoosh or two-tone; close = reverse of open | 80–200 ms | −6 dB |
| **Reward / level-up** (games, playful apps) | Achievement, chest open, streak | Layered: impact + shimmer + rising arpeggio | 0.5–1.5 s | +0 to +3 dB, ducks music briefly |
| **Countdown / tick** | Last seconds of a timer | Ticks rising in pitch for the last 3–5 s | 30–80 ms each | −3 dB |

### Family rules
- **One timbre family:** e.g. all marimba/wood, all soft synth plucks, all glassy bells. Mixed timbres sound like a stock-sound collage.
- **One key:** tune pitched earcons to a shared key (e.g. C major pentatonic) so overlapping sounds don't clash.
- **Contour carries meaning:** rising = positive/forward/on, falling = negative/back/off, repeated = attention.
- **Match the brand and genre:** a meditation app wants soft rounded tones; an arcade shop wants bright coin sounds; a pro tool wants near-silent clicks.
- **Cultural safety:** avoid sounds resembling sirens, alarms, phone rings or OS sounds unless that's the meaning (users will reach for their phones).

## 3. Technical specs to give a sound designer

| Property | Target |
|---|---|
| Format | 48 kHz (or 44.1 kHz), 16/24-bit WAV masters; ship OGG/Opus or AAC; WAV for very short sounds on platforms where decode latency matters |
| Channels | Mono for UI (centre); stereo only for big rewards |
| Start | Sample-accurate start, no silence at the head (latency feels like lag) |
| Tail | Short fade-out, no clicks; reverb tails ≤ 300 ms for UI |
| Frequency | Main energy 1–4 kHz; roll off below ~200 Hz; avoid piercing 6–10 kHz peaks |
| Loudness | Normalise the set to consistent perceived loudness (measure short-term LUFS or peak); relative levels as in the palette table |
| Variations | 3–5 variations for frequently repeated sounds (taps, coins) |
| Naming | `ui_tap_01.wav`, `ui_confirm_01.wav`, `ui_error_01.wav` … |
| Licence | Proof of licence per file (see [[Sound Effects and Music Sources and Licences]]) |

**Latency:** UI sounds must start within ~20–50 ms of the input to feel connected. Preload/decode at startup; avoid streaming tiny files; on Android use low-latency paths (AAudio/Oboe in native, SoundPool in Java/Kotlin); on the web, use Web Audio buffers rather than `<audio>` elements for taps.

## 4. Mixing and anti-fatigue

- **Bus structure:** Master → Music, SFX (gameplay), UI, Voice. UI sounds sit 6–12 dB below gameplay peaks; rewards may briefly duck music by 3–6 dB for 0.5–1 s.
- **Variation:** random pitch ±3–6 % (±50–100 cents) and volume ±1–2 dB per play on repeated sounds.
- **Cooldown:** ignore repeat triggers of the same sound within ~50–80 ms (scrolling through 30 list items should not machine-gun).
- **Voice limit:** max 2–3 simultaneous UI sounds; steal the oldest.
- **Hover sounds:** only in games/controller UIs; never on websites or productivity apps.
- **Number tickers** (coins counting up): one looping or granular sound with pitch rising, not one sound per increment.
- **Respect system state:** iOS silent switch (use the ambient audio session category for UI sounds so they obey it), Do Not Disturb/Focus, Windows "Communications" ducking, and the user's media playback (don't stop their music for a click).

## 5. Accessibility and user control

| Need | Rule |
|---|---|
| Deaf / hard-of-hearing users | Never use sound as the only signal; every sound has a visual equivalent (toast, flash, badge, caption) |
| Screen-reader users | UI sounds compete with speech; keep them short and quiet, and avoid sounds on every focus move in apps |
| Sound sensitivity / autism / migraine | Mute toggle and separate UI volume; no sudden loud sounds; no high-pitched sustained tones |
| Vestibular / sensory overload in games | Intensity settings that reduce sound layers and haptics together with screen shake |
| Captions for meaningful game audio | Sound cues that affect play ("footsteps behind you") need visual indicators (see [[Game Input and Readability]]) |
| Haptics | Off switch and intensity slider; never haptics as the only signal |
| Defaults | First-run respects OS settings (reduced motion is not "reduce sound", but a good hint for intensity defaults) |

Settings layout (games): Master · Music · Sound effects · Interface sounds · Voice — sliders 0–100 % mapped to dB (e.g. `dB = 20·log10(v)` with a floor at −60 dB), plus "Mute when unfocused" and "Haptics: Off / Light / Full".

## 6. Haptics

### Vocabulary (use these across platforms)

| Haptic | Feels like | Use for | Don't use for |
|---|---|---|---|
| **Selection tick** | Tiny, crisp tick | Picker wheels, slider detents, segmented control changes, list reorder snaps | Every scroll pixel |
| **Light impact** | Soft tap | Button press (sparingly), toggle, snapping into place | Repeated actions in fast succession |
| **Medium / heavy impact** | Firmer thump | Drag-and-drop land, card flip, game hits, chest open | Routine UI |
| **Success** | Two quick taps, second lighter | Payment done, task complete | Every save |
| **Warning** | Two taps, stronger second | Approaching limits | Errors |
| **Error** | Three quick taps | Failed action, invalid input after submit | Validation while typing |
| **Long press confirm** | Single firm tap at the threshold | Context menu opened | — |
| **Rumble** (gamepads) | Motor vibration with intensity/duration | Game impacts, damage, engine; UI only for big confirmations | Menus in general |

### Platform mapping

| Vocabulary | iOS (UIKit / SwiftUI) | Android (View / Compose) | Web | Gamepads | Roblox |
|---|---|---|---|---|---|
| Selection tick | `UISelectionFeedbackGenerator` / `.sensoryFeedback(.selection, trigger:)` | `HapticFeedbackConstants.CLOCK_TICK` or `SEGMENT_TICK` (API 34) | `navigator.vibrate(5)` (Android Chrome only) | — | `HapticService:SetMotor` short pulse |
| Light impact | `UIImpactFeedbackGenerator(style: .light)` / `.sensoryFeedback(.impact(weight: .light), …)` | `KEYBOARD_TAP` / `VIRTUAL_KEY` | `vibrate(10)` | Low motor 0.2 for 50 ms | Small motor 0.3, 0.05 s |
| Heavy impact | `.heavy` / `.impact(weight: .heavy)` | `LONG_PRESS` or `VibrationEffect.createPredefined(EFFECT_HEAVY_CLICK)` | `vibrate(30)` | Large motor 0.6 for 120 ms | Large motor 0.7, 0.12 s |
| Success | `UINotificationFeedbackGenerator().notificationOccurred(.success)` / `.sensoryFeedback(.success, …)` | `CONFIRM` (API 30) | `vibrate([10, 40, 10])` | — | Two short pulses |
| Error | `.error` | `REJECT` (API 30) | `vibrate([20, 40, 20, 40, 20])` | — | Three short pulses |

Notes: iOS has no web Vibration API support in Safari (**unverified** for 2026 — check MDN compatibility); Android `performHapticFeedback` respects the user's touch-feedback setting, while raw `Vibrator` calls may not, so prefer the semantic constants. Gamepad rumble on the web: `gamepad.vibrationActuator.playEffect("dual-rumble", {…})` in Chromium (**unverified** in other engines). Roblox: `HapticService` supports gamepads and some mobile devices; check `IsVibrationSupported`/`IsMotorSupported` first.

### Haptic design rules
- **Pair haptics with sound and visuals** — the three should start together (within ~10 ms).
- **Short and crisp beats long and buzzy:** 10–20 ms for UI ticks; 40–80 ms for impacts.
- **Budget:** if users feel a haptic more than every few seconds in normal use, remove some.
- **Battery and heat:** long rumbles drain batteries on phones and controllers; cap durations.
- **User control:** in-app toggle and intensity; respect system "System haptics" off.

## 7. Code

### Web: Web Audio earcons (synthesised, no files) with variation, cooldown and mute

Not run — check before use. Browsers start an `AudioContext` in the suspended state until a user gesture; resume it on the first click/key.

```ts
// ui-sound.ts
type Cue = "tap" | "toggleOn" | "toggleOff" | "confirm" | "error" | "notify";

class UISound {
  private ctx?: AudioContext;
  private bus?: GainNode;
  private last = new Map<Cue, number>();
  enabled = (() => { try { return localStorage.getItem("uiSound") !== "off"; } catch { return true; } })();
  volume = 0.5; // 0..1, user setting

  private ensure() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.bus = this.ctx.createGain();
      this.bus.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    this.bus!.gain.value = this.volume;
    return this.ctx;
  }

  private tone(freq: number, start: number, dur: number, gain: number, type: OscillatorType = "sine") {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
    const detune = (Math.random() * 2 - 1) * 60;           // ±60 cents variation
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.005);    // 5 ms attack, no click
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(this.bus!);
    o.start(start); o.stop(start + dur + 0.02);
  }

  play(cue: Cue) {
    if (!this.enabled || this.volume === 0) return;
    const now = performance.now();
    if (now - (this.last.get(cue) ?? 0) < 70) return;      // cooldown
    this.last.set(cue, now);
    const ctx = this.ensure(), t = ctx.currentTime;
    // One family: soft sine/triangle plucks in C major pentatonic.
    switch (cue) {
      case "tap":       this.tone(1568, t, 0.04, 0.12, "triangle"); break;             // G6
      case "toggleOn":  this.tone(1047, t, 0.06, 0.15); this.tone(1319, t + 0.05, 0.08, 0.15); break; // C6 → E6
      case "toggleOff": this.tone(1319, t, 0.06, 0.15); this.tone(1047, t + 0.05, 0.08, 0.15); break;
      case "confirm":   this.tone(1047, t, 0.10, 0.2); this.tone(1568, t + 0.08, 0.18, 0.2); break;   // C6 → G6
      case "error":     this.tone(392, t, 0.10, 0.18, "triangle"); this.tone(370, t + 0.09, 0.16, 0.18, "triangle"); break; // G4 → F#4
      case "notify":    [1319, 1568, 2093].forEach((f, i) => this.tone(f, t + i * 0.09, 0.22, 0.18)); break;
    }
  }

  setEnabled(on: boolean) { this.enabled = on; try { localStorage.setItem("uiSound", on ? "on" : "off"); } catch {} }
}

export const uiSound = new UISound();
// Usage: <button onClick={() => { save(); uiSound.play("confirm"); }}>Save</button>
// Always pair with a visual (toast, check mark).
```

### Web: sample-based sprite with Howler.js

Not run — check before use. `howler` 2.2.4 on npm (2026-12-01).

```ts
import { Howl } from "howler";

const ui = new Howl({
  src: ["/audio/ui-sprite.webm", "/audio/ui-sprite.mp3"],
  sprite: {             // [start ms, duration ms]
    tap: [0, 60], confirm: [200, 280], error: [600, 260], coin1: [1000, 120], coin2: [1200, 120], coin3: [1400, 120],
  },
  volume: 0.6,
  preload: true,
});

export function coin() {
  const id = ui.play(["coin1", "coin2", "coin3"][Math.floor(Math.random() * 3)]);
  ui.rate(1 + (Math.random() * 0.1 - 0.05), id);    // ±5 % pitch via playback rate
}
```

### Web: haptics with feature detection

```ts
export function haptic(kind: "tick" | "light" | "success" | "error") {
  if (!("vibrate" in navigator) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const p = { tick: 5, light: 10, success: [10, 40, 10], error: [20, 40, 20, 40, 20] }[kind];
  navigator.vibrate(p as number | number[]);
}
```

Reduced-motion is not a haptics setting, but it is a reasonable signal for a quieter default; still give users an explicit toggle.

### WinUI 3: built-in element sounds + a custom cue

WinUI controls can play system "element sounds" (focus, invoke, show/hide) when enabled — mainly meant for Xbox/10-foot experiences; for desktop apps they are off by default.

Not run — check before use.

```csharp
// App.xaml.cs — enable for a controller-friendly "big picture" mode only
if (settings.ControllerMode)
{
    ElementSoundPlayer.State = ElementSoundPlayerState.On;
    ElementSoundPlayer.Volume = 0.5;
}

// Custom cue for "recording started" using MediaPlayer (Windows.Media.Playback)
private readonly MediaPlayer _cue = new() { AudioCategory = MediaPlayerAudioCategory.SoundEffects, Volume = 0.6 };
private void PlayCue(string file)
{
    if (!settings.UiSounds) return;
    _cue.Source = MediaSource.CreateFromUri(new Uri($"ms-appx:///Assets/Sounds/{file}"));
    _cue.Play();
}
```

For many short sounds with low latency on Windows, consider XAudio2 via a wrapper (e.g. through Vortice or NAudio's WASAPI output) — **unverified** best current wrapper; test latency.

### SwiftUI: sensoryFeedback (iOS 17+) and a respectful sound player

Not run — check before use.

```swift
import SwiftUI
import AVFoundation

struct HabitRow: View {
    @Binding var done: Bool
    @AppStorage("haptics") private var haptics = true
    @AppStorage("uiSounds") private var uiSounds = true

    var body: some View {
        Button {
            done.toggle()
            if uiSounds { SoundBank.shared.play(done ? "toggle_on" : "toggle_off") }
        } label: {
            Label(done ? "Done" : "Mark done", systemImage: done ? "checkmark.circle.fill" : "circle")
        }
        .sensoryFeedback(.success, trigger: done) { _, new in haptics && new }     // success only when completing
        .sensoryFeedback(.impact(weight: .light), trigger: done) { _, new in haptics && !new }
    }
}

final class SoundBank {
    static let shared = SoundBank()
    private var players: [String: AVAudioPlayer] = [:]
    private init() {
        // .ambient obeys the silent switch and mixes with other audio (music keeps playing)
        try? AVAudioSession.sharedInstance().setCategory(.ambient, options: [.mixWithOthers])
        for name in ["toggle_on", "toggle_off", "confirm", "error"] {
            if let url = Bundle.main.url(forResource: name, withExtension: "caf"),
               let p = try? AVAudioPlayer(contentsOf: url) { p.prepareToPlay(); p.volume = 0.6; players[name] = p }
        }
    }
    func play(_ name: String) {
        guard let p = players[name] else { return }
        p.currentTime = 0
        p.enableRate = true; p.rate = Float.random(in: 0.96...1.04)   // small variation
        p.play()
    }
}
```

### Android (Kotlin / Compose): semantic haptics

Not run — check before use.

```kotlin
@Composable
fun SaveButton(onSave: suspend () -> Boolean) {
    val view = LocalView.current
    val scope = rememberCoroutineScope()
    Button(onClick = {
        scope.launch {
            val ok = onSave()
            val constant = if (Build.VERSION.SDK_INT >= 30) {
                if (ok) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.REJECT
            } else HapticFeedbackConstants.VIRTUAL_KEY
            view.performHapticFeedback(constant)   // respects the user's system touch-feedback setting
        }
    }) { Text("Save") }
}

// Compose's own hook for simple cases:
// val haptics = LocalHapticFeedback.current; haptics.performHapticFeedback(HapticFeedbackType.LongPress)
```

For sounds on Android use `SoundPool` for short UI sounds (low latency, preloaded) and set `AudioAttributes.USAGE_ASSISTANCE_SONIFICATION`.

### Godot 4: a UI bus and a global UI sound autoload

Not run — check before use.

```gdscript
# res://autoload/ui_sfx.gd  (add as Autoload "UISfx"; create an audio bus named "UI" routed to Master)
extends Node

const SOUNDS := {
	"hover": preload("res://audio/ui_hover.ogg"),
	"tap": preload("res://audio/ui_tap.ogg"),
	"confirm": preload("res://audio/ui_confirm.ogg"),
	"error": preload("res://audio/ui_error.ogg"),
}
var _players: Array[AudioStreamPlayer] = []
var _last := {}

func _ready() -> void:
	for i in 3:                                   # voice limit = 3
		var p := AudioStreamPlayer.new()
		p.bus = "UI"
		add_child(p)
		_players.append(p)
	get_tree().node_added.connect(_wire)          # auto-wire every Button that appears

func play(name: String) -> void:
	var now := Time.get_ticks_msec()
	if now - int(_last.get(name, 0)) < 70: return  # cooldown
	_last[name] = now
	var p: AudioStreamPlayer = _players.filter(func(x): return not x.playing).front() if _players.any(func(x): return not x.playing) else _players[0]
	p.stream = SOUNDS[name]
	p.pitch_scale = randf_range(0.96, 1.04)
	p.volume_db = randf_range(-1.0, 1.0)
	p.play()

func _wire(n: Node) -> void:
	if n is BaseButton and not n.has_meta("no_ui_sfx"):
		n.focus_entered.connect(play.bind("hover"))   # controller/keyboard navigation
		n.mouse_entered.connect(play.bind("hover"))
		n.pressed.connect(play.bind("tap"))

# Settings slider: AudioServer.set_bus_volume_db(AudioServer.get_bus_index("UI"), linear_to_db(value))
```

### Roblox (Luau): UI SoundGroup with variation and a haptic pulse

Not run — check before use.

```lua
--!strict
local SoundService = game:GetService("SoundService")
local HapticService = game:GetService("HapticService")
local UserInputService = game:GetService("UserInputService")

local uiGroup = Instance.new("SoundGroup")
uiGroup.Name = "UI"; uiGroup.Volume = 0.5; uiGroup.Parent = SoundService

local function make(id: string): Sound
	local s = Instance.new("Sound"); s.SoundId = id; s.SoundGroup = uiGroup; s.Parent = SoundService
	return s
end
local SOUNDS = {
	tap = make("rbxassetid://0"),      -- replace with your uploaded or licensed sound IDs
	buy = make("rbxassetid://0"),
	deny = make("rbxassetid://0"),
}
local last: { [string]: number } = {}

local function pulse(strength: number, seconds: number)
	local gamepad = Enum.UserInputType.Gamepad1
	if UserInputService.GamepadEnabled and HapticService:IsMotorSupported(gamepad, Enum.VibrationMotor.Small) then
		HapticService:SetMotor(gamepad, Enum.VibrationMotor.Small, strength)
		task.delay(seconds, function() HapticService:SetMotor(gamepad, Enum.VibrationMotor.Small, 0) end)
	end
end

local UISfx = {}
function UISfx.play(name: "tap" | "buy" | "deny")
	local now = os.clock()
	if now - (last[name] or 0) < 0.07 then return end
	last[name] = now
	local s = SOUNDS[name]
	s.PlaybackSpeed = 1 + (math.random() * 0.08 - 0.04)   -- ±4 %
	s:Play()
	if name == "buy" then pulse(0.4, 0.08) elseif name == "deny" then pulse(0.2, 0.05) end
end
return UISfx
```

Expose a "UI sounds" slider in your settings menu that sets `uiGroup.Volume`, and pair "deny" with a visual shake/red price flash (see [[Game Feel and Juice]]).

## Worked example — a habit-tracker mobile app's sound and haptic kit

**Context:** an example habit app ("Tally") on iOS and Android. Calm brand, used in the morning and evening, often in quiet rooms.

**Decisions:**

| Event | Sound | Haptic | Visual |
|---|---|---|---|
| Tap a habit to complete | `toggle_on` — soft wooden two-note up (C6→E6), 120 ms | Success (iOS `.success`, Android `CONFIRM`) | Check fills, row tints green |
| Un-complete | `toggle_off` — same notes down, quieter | Light impact | Check empties |
| Streak milestone (7, 30, 100 days) | `reward` — marimba arpeggio + soft shimmer, 900 ms | Success, then light impact after 150 ms | Flame badge animates once |
| Reminder notification | System notification with custom 600 ms three-note motif | System default | Notification |
| Invalid action (future date) | None | Error | Inline message |
| Scroll picker for reminder time | None | Selection tick per value | Picker |

**Settings:** "Sounds" (on by default but follows the silent switch via the ambient category on iOS), "Haptics" (on), both in Settings › Feedback. VoiceOver users: sounds stay short and quiet so speech isn't masked.

**Specs to the designer:** 5 sounds, wood/marimba family, C major pentatonic, mono, 48 kHz WAV masters, exported as CAF (iOS) and OGG (Android), no low end below 250 Hz, peaks −6 dBFS, perceived loudness matched, reward ≤ 1 s.

## Second worked example — an indie platformer's menu sounds (Godot 4)

**Context:** an example indie platformer with keyboard, mouse and gamepad menus (main menu, settings, pause, level select).

**Palette (8 sounds, synth-pluck family in A minor pentatonic):** hover (25 ms, −12 dB), tap/confirm (80 ms), back (falling 2-note, 90 ms), toggle on/off, slider tick (per step, 20 ms, cooldown 40 ms), error (muted thud, 150 ms), level unlock (1.2 s reward with music duck −4 dB).

**Rules:**
- Hover plays on **focus change** too (gamepad navigation), not just mouse hover; no hover sound when focus changes programmatically on screen open.
- Volume sliders play a sample of their own bus on release so users hear the level they set.
- "UI sounds" slider separate from "Sound effects"; defaults Master 80 %, Music 70 %, SFX 80 %, UI 60 %.
- Gamepad rumble only on level unlock (0.15 s, 40 %). Destructive confirmations such as "Quit to desktop" get a neutral tap sound and no rumble, so they never feel like a reward.
- Pause menu ducks music by −8 dB with a 200 ms low-pass sweep so the menu feels "in front" of the game.

Implementation: the `UISfx` autoload above, an audio bus layout `Master → Music, SFX, UI`, and an `AudioEffectLowPassFilter` on Music enabled while paused.

## What great looks like (acceptance checklist)
- [ ] Every sound and haptic has a visual equivalent; nothing important is sound-only.
- [ ] A documented palette of ≤ 8 earcons in one family and key; each mapped to specific events.
- [ ] Sounds start within ~50 ms of input; no clicks at start or end; consistent loudness across the set.
- [ ] Repeated sounds vary slightly and have a cooldown; UI sounds never overlap into noise.
- [ ] Separate volume control for UI sounds (games) or a single "Sounds" toggle (apps); haptics toggle; settings persist.
- [ ] Productivity apps are quiet by default; games have sound by default.
- [ ] Platform norms respected: iOS silent switch (ambient category), Android touch-feedback setting (semantic constants), OS Do Not Disturb, user's music not interrupted.
- [ ] Haptics are short and purposeful (selection, light, success, error) and never continuous in UI.
- [ ] All sound files have documented licences.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Click sounds on a website by default | Annoying; often blocked before a gesture | Off by default; only in apps/games with a toggle |
| A different stock sound for every action | Feels cheap and incoherent | One family, one key, 5–8 earcons |
| Loud, harsh error buzzer | Punishing; startling | Soft falling tone; visual error explains |
| Same sample repeated 30 times while scrolling | Machine-gun effect, fatigue | Cooldown + variation, or no sound on scroll |
| `new Audio("click.mp3").play()` per click | Latency, garbage, overlapping decode | Preloaded Web Audio buffers or a sprite |
| Haptic on every button | Numbing, battery drain | Reserve for confirms, snaps, errors |
| Raw `Vibrator.vibrate()` on Android for UI | Ignores user's touch-feedback setting | `performHapticFeedback` with semantic constants |
| Playing UI sounds through the "playback" session on iOS | Stops the user's music, ignores silent switch | `.ambient` with `.mixWithOthers` |
| No separate UI volume in games | Players mute everything | Master / Music / SFX / UI / Voice sliders |
| Using an unlicensed sound from a game or OS | Copyright and confusion | Licensed or self-made sounds |

## FAQ

**Should my SaaS app have UI sounds?** Generally no, except notifications (messages, calls, timers, finished jobs) with per-type controls. Offer a toggle if you add more.

**How loud should UI sounds be?** Relative to the rest of your audio: 6–12 dB below gameplay peaks in games; in apps, quieter than the OS notification sound. Test on phone speakers at 50 % volume and on headphones.

**Synthesised or recorded?** Either. Synthesised (Web Audio, synth plugins) is tiny and easy to keep in one key; recorded (wood, glass, paper) feels more physical. Keep one approach per product.

**How many variations do I need?** 3–5 for sounds that repeat often (taps, coins, footsteps on UI), 1 for rare ones (level-up).

**Should hover make a sound?** In games and 10-foot UIs, yes (quietly). In desktop and web apps, no.

**Do haptics need a setting if the OS already has one?** Yes: users may want system haptics but not your app's, or vice versa. On Android semantic haptics follow the system setting automatically; add your own toggle anyway.

**What about accessibility sounds like screen-reader earcons?** Don't imitate them; screen readers have their own sounds and your cues should not be mistaken for them.

**How do I make the reward sound feel big without being loud?** Layer (impact + shimmer + rising notes), duck the music briefly, add a matching visual burst and a haptic; loudness is the least effective lever.

## Pitfalls
- **Autoplay policies:** browsers suspend `AudioContext` until a user gesture; create/resume it in the first click handler.
- **Bluetooth latency:** wireless headphones add 100–300 ms; tight UI sync is impossible there — keep visuals primary.
- **Mobile silent mode:** non-essential sounds must obey it; alarms and calls use the right categories.
- **Sounds tied to frame rate** (playing in `_process`/`RenderStepped` without guards) multiply at high FPS.
- **Licensing:** "royalty-free" isn't "free"; keep licences ([[Sound Effects and Music Sources and Licences]]); Roblox audio privacy rules restrict which audio assets an experience may use.
- **Localisation:** sounds are culturally loaded (some tones resemble national alerts or ringtones); test with players in target markets.

## Unverified / changes fast
- Safari/iOS support for `navigator.vibrate` and web gamepad `vibrationActuator` in other engines — **unverified** for late 2026; check MDN browser compatibility.
- Android `HapticFeedbackConstants` availability: `CONFIRM`/`REJECT` API 30, `SEGMENT_TICK`/`GESTURE_START` API 34 — from Android docs as remembered.
- SwiftUI `.sensoryFeedback` variants (iOS 17+) — check for iOS 26 additions.
- WinUI `ElementSoundPlayer` defaults and best low-latency wrapper for XAudio2 in .NET — **unverified**.
- Roblox `HapticService` mobile support coverage — check the Creator Hub.
- Package versions: `howler` 2.2.4, `tone` 15.1.22 on npm (2026-12-01).

## Real-world references
- [[Audio in Games]] · [[Game Feel and Juice]] · [[Audio and Sound Design on Roblox]] · [[Sound Effects and Music Sources and Licences]].
- [[Delight and Polish Details]] — small touches (including sound) in shipped apps.
- Apple HIG "Playing haptics" and "Playing audio"; Material Design "Sound" and Android haptics design principles; Microsoft "Sound in Windows apps" (ElementSoundPlayer); GDC talks on UI sound design.

## Sources
- npm registry — `howler` 2.2.4, `tone` 15.1.22 (checked 2026-12-01).
- Apple Developer Documentation: `UIFeedbackGenerator`, `sensoryFeedback(_:trigger:)`, `AVAudioSession.Category.ambient`; Android Developers: `HapticFeedbackConstants`, `SoundPool`; Microsoft Learn: `ElementSoundPlayer`; Godot docs: audio buses; Roblox Creator Hub: `SoundGroup`, `HapticService` — API names from documentation as remembered, not re-checked 2026-12-01.
- MDN: Web Audio API autoplay policy and Vibration API (not re-checked 2026-12-01).

## Related
- [[UI Design MOC]] · [[Game Feel and Juice]] · [[Motion and Micro-interactions]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]]
- [[Accessibility Checklist]] · [[Game Input and Readability]] · [[Game UI Types and HUD Design]] · [[Component State Matrix]]
- [[Audio in Games]] · [[Audio and Sound Design on Roblox]] · [[Onboarding and First-Run Experience Design]] · [[Loading, Progress and Perceived Performance]]
