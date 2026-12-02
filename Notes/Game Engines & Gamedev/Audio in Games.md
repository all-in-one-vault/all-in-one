---
created: 2026-11-27
updated: 2026-12-01
tags: [software, gamedev, audio]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Game audio for a solo dev in 2026: engine-native audio vs FMOD/Wwise (licence thresholds), buses and dB sliders, variation and voice limits, data-driven sound events, a starting mix table, sound layering, music crossfades and adaptive layers, surface footsteps, mobile audio sessions and haptics, Godot/Unity/FMOD code, loudness, licensing traps, a quality bar and common AI mistakes."
use-when: ["adding sound effects and music to a game", "deciding whether to use FMOD or Wwise and checking their free tiers", "building volume sliders and an audio bus layout", "making music crossfade or react to gameplay", "checking audio licences before release"]
stack: [godot, unity, unreal, fmod, wwise]
level: beginner
verified: 2026-11-27
---

# Audio in Games

Sound is roughly half of game feel and the cheapest polish per hour. This note covers engine-native audio, FMOD and Wwise basics and licences, free tools, code you can paste, and an implementation checklist. Related: [[Game Feel and Juice]], [[Shaders and VFX Basics]] (pair every VFX with a sound), asset sources in [[Free Game Assets & Licences]].

> [!summary] TL;DR
> - **Stay engine-native for your first game** (Godot buses + `AudioStreamRandomizer`, Unity AudioMixer, Unreal MetaSounds). Move to FMOD/Wwise for adaptive music or when a sound designer asks.
> - Free tiers: **FMOD Indie** for budgets under **$600k** (company revenue under $200k/year per third-party summaries); **Wwise Indie** for budgets up to **$250k** (Pro up to $2M). Check the live pages before committing.
> - Fundamentals: **buses with sliders** (Master/Music/SFX/UI/Voice), **dB = 20·log10(slider)**, **variation** (3–5 clips + ±5–10% pitch), **voice limits**, **ducking**, seamless loops.
> - Every player action gets a sound; every non-CC0 sound gets a credit; music must be safe for streamers (no Content ID claims).

## Use this note when
- You are adding the first sounds/music or a settings audio menu.
- You are weighing middleware (FMOD/Wwise) against engine audio.
- Audio sounds repetitive, clips, or volume sliders feel wrong.
- Read instead: [[Save Systems and Settings Menus]] (persisting volume), [[Hotkeys, Audio, Input and RGB]] (desktop-app audio, not games).

## 1. Engine-native audio vs middleware

| | Engine-native (Unity AudioSource/Mixer, Godot AudioStreamPlayer/buses, Unreal MetaSounds) | Middleware (FMOD Studio, Wwise) |
|---|---|---|
| Setup | None | Install tool + engine integration |
| Who edits sounds | Programmer, in engine | Sound designer, in a separate DAW-like tool |
| Adaptive music | Manual code (Godot 4.3+ has `AudioStreamInteractive`/`AudioStreamSynchronized`) | Built in (parameters, transitions, layers) |
| Randomisation, pitch/volume variation | Write it yourself (Godot `AudioStreamRandomizer` built in) | Built in |
| Profiling | Basic | Detailed live profiler |
| Best for | Jams, small games | Mid-size games, adaptive audio, working with a sound designer |

**Solo dev advice:** stay engine-native for your first game. Move to FMOD when you want adaptive music or you are hiring an audio person who asks for it.

## 2. Middleware licensing (verify before committing)

| Tool | Free tier (Nov 2026) | Paid tiers |
|---|---|---|
| **FMOD** | **Indie licence free** for development budgets **under $600k** (FMOD EULA and product page); company revenue limit of **under $200k/year** per third-party summaries (older coverage said a $500k budget; even older $100k). Register the project before release. | Basic for budgets $600k–$1.8M, then Premium (third-party summary; prices **unverified**) |
| **Wwise** | **Indie** licence: free, budget **up to $250k**, full platform access, unlimited sounds once registered (unregistered projects capped at 200 assets); approval takes 1–2 business days | **Pro** up to $2M budget (third-party lists ~$8,000), **Premium** above (third-party lists ~$25,000); Audiokinetic checks budgets every 6–12 months after launch |

Both typically require a "Made with FMOD/Wwise" credit or logo (**unverified**: check the licence text). "Budget" means total development cost including your own time at market rates in some definitions; read each FAQ.

## 3. Core concepts that apply everywhere

- **Buses / mixer groups**: route sounds into `Master → Music / SFX / UI / Voice / Ambience`. Expose each as a volume slider in settings. Players expect this.
- **2D vs 3D sounds**: UI and music are 2D (no position). World SFX are 3D with attenuation (volume falls with distance).
- **Variation**: never play the identical footstep twice. Randomise between 3–5 clips and pitch ±5–10%.
- **Voice limiting**: cap simultaneous instances of the same sound (e.g. max 4 coin pickups) to avoid volume spikes and CPU waste.
- **Ducking**: lower music when dialogue or a big event plays (sidechain or snapshot).
- **Decibels**: volume sliders should be perceptually linear. Convert slider 0..1 to dB: `dB = 20 * log10(value)`, with 0 → -80 dB.
- **Priority**: important sounds (player damage, low health) must never be stolen by ambience.
- **Pitch for feedback**: rising pitch on combo pickups (each coin +1 semitone, reset after 1 s) feels great and costs one line.

| dB change | Feels like |
|---|---|
| -6 dB | Half the amplitude (noticeably quieter) |
| -10 dB | Roughly "half as loud" perceptually |
| -20 dB | Quiet background |
| -80 dB | Effectively silent |

## 4. Code examples

**Unity: pooled one-shot SFX with variation**

Not run — check before use.

```csharp
using UnityEngine;
using UnityEngine.Audio;

public class Sfx : MonoBehaviour
{
    public static Sfx I;
    [SerializeField] AudioMixerGroup sfxGroup;
    [SerializeField] int voices = 16;
    AudioSource[] pool; int next;

    void Awake()
    {
        I = this;
        pool = new AudioSource[voices];
        for (int i = 0; i < voices; i++)
        {
            pool[i] = gameObject.AddComponent<AudioSource>();
            pool[i].outputAudioMixerGroup = sfxGroup;
            pool[i].playOnAwake = false;
        }
    }

    public void Play(AudioClip[] clips, float volume = 1f, float pitchJitter = 0.08f)
    {
        var src = pool[next = (next + 1) % voices];   // round-robin voice stealing
        src.clip = clips[Random.Range(0, clips.Length)];
        src.pitch = 1f + Random.Range(-pitchJitter, pitchJitter);
        src.volume = volume;
        src.Play();
    }
}

// Volume slider (exposed mixer parameter named "SfxVol")
public void SetSfxVolume(float slider01) =>
    mixer.SetFloat("SfxVol", slider01 <= 0.0001f ? -80f : 20f * Mathf.Log10(slider01));
```

(The volume slider method belongs in your settings script with a `[SerializeField] AudioMixer mixer;` field. Unity 6 also added an `AudioResource`/Audio Random Container asset for randomised clips without code, **unverified** naming in 6.5.)

**Unity: music crossfade between two sources**

Not run — check before use.

```csharp
using System.Collections;
using UnityEngine;

public class MusicPlayer : MonoBehaviour
{
    [SerializeField] AudioSource a, b;      // both routed to the Music mixer group, loop on
    AudioSource current;

    void Awake() => current = a;

    public void CrossfadeTo(AudioClip clip, float seconds = 1.5f)
    {
        if (current.clip == clip) return;
        var next = current == a ? b : a;
        next.clip = clip; next.volume = 0; next.Play();
        StartCoroutine(Fade(current, next, seconds));
        current = next;
    }

    IEnumerator Fade(AudioSource from, AudioSource to, float s)
    {
        for (float t = 0; t < 1; t += Time.unscaledDeltaTime / s)
        {
            from.volume = Mathf.Cos(t * Mathf.PI * 0.5f);   // equal-power crossfade
            to.volume   = Mathf.Sin(t * Mathf.PI * 0.5f);
            yield return null;
        }
        from.Stop(); to.volume = 1;
    }
}
```

**Godot: bus volume + random pitch**

Not run — check before use.

```gdscript
# Settings slider -> bus volume
func set_bus_volume(bus_name: String, linear: float) -> void:
	var idx := AudioServer.get_bus_index(bus_name)
	AudioServer.set_bus_volume_db(idx, linear_to_db(max(linear, 0.0001)))

# Use AudioStreamRandomizer as the stream to get random clip + pitch variation without code,
# or do it manually:
func play_hit() -> void:
	$HitPlayer.pitch_scale = randf_range(0.92, 1.08)
	$HitPlayer.play()
```

Set up buses in the **Audio** bottom panel (saved as `default_bus_layout.tres`): Master → Music, SFX, UI. Assign each `AudioStreamPlayer.bus`. `AudioStreamPlayer.max_polyphony` caps overlapping plays of one player (voice limit for free).

**Godot: audio manager autoload with pooled players**

Not run — check before use.

```gdscript
# audio.gd  (autoload "Audio")
extends Node
const VOICES := 12
var _players: Array[AudioStreamPlayer] = []
var _next := 0
var _combo_pitch := 1.0
var _combo_timer := 0.0

func _ready() -> void:
	for i in VOICES:
		var p := AudioStreamPlayer.new()
		p.bus = "SFX"
		add_child(p)
		_players.append(p)

func play(stream: AudioStream, volume_db := 0.0, pitch := 1.0) -> void:
	var p := _players[_next]
	_next = (_next + 1) % VOICES
	p.stream = stream
	p.volume_db = volume_db
	p.pitch_scale = pitch * randf_range(0.95, 1.05)
	p.play()

func play_combo(stream: AudioStream) -> void:
	# each pickup within 1 s rises a semitone, capped at an octave
	_combo_pitch = minf(_combo_pitch * 1.0595, 2.0) if _combo_timer > 0.0 else 1.0
	_combo_timer = 1.0
	play(stream, 0.0, _combo_pitch)

func _process(delta: float) -> void:
	_combo_timer = maxf(_combo_timer - delta, 0.0)
```

**Godot: music crossfade**

Not run — check before use.

```gdscript
# music.gd  (autoload "Music") with two AudioStreamPlayer children A and B on the "Music" bus
extends Node
@onready var _a: AudioStreamPlayer = $A
@onready var _b: AudioStreamPlayer = $B
var _current: AudioStreamPlayer

func _ready() -> void:
	_current = _a

func play(stream: AudioStream, seconds := 1.5) -> void:
	if _current.stream == stream and _current.playing: return
	var next := _b if _current == _a else _a
	next.stream = stream
	next.volume_db = -80.0
	next.play()
	var t := create_tween().set_parallel(true)
	t.tween_property(_current, "volume_db", -80.0, seconds)
	t.tween_property(next, "volume_db", 0.0, seconds)
	var old := _current
	_current = next
	await t.finished
	old.stop()
```

(Tweening dB linearly is not equal-power but is fine for most crossfades. Set the music `AudioStreamOggVorbis` resource's *Loop* flag on import.)

**Surface-based footsteps**

Not run — check before use.

```gdscript
# footsteps.gd  child of the player; called from the run animation's method track
extends Node
@export var sets: Dictionary = {}            # "grass": AudioStreamRandomizer, "stone": ..., "wood": ...
@onready var ray: RayCast3D = $"../FootRay"  # points down from the hips

func step() -> void:
	var surface := "stone"
	if ray.is_colliding():
		var col := ray.get_collider()
		if col and col.has_meta("surface"):
			surface = col.get_meta("surface")   # set metadata on floor bodies in the editor
	if sets.has(surface):
		Audio.play(sets[surface], -6.0)
```

**FMOD in Unity (shape of the API)**

Not run — check before use.

```csharp
// Requires the FMOD for Unity integration package
FMODUnity.RuntimeManager.PlayOneShot("event:/SFX/Coin", transform.position);

var music = FMODUnity.RuntimeManager.CreateInstance("event:/Music/Level1");
music.start();
music.setParameterByName("Intensity", 0.8f);   // adaptive music driven by gameplay

// Bus volume from a settings slider
FMOD.Studio.Bus sfxBus = FMODUnity.RuntimeManager.GetBus("bus:/SFX");
sfxBus.setVolume(slider01);                     // FMOD takes linear 0..1 here

// Always release instances you created
music.stop(FMOD.Studio.STOP_MODE.ALLOWFADEOUT);
music.release();
```

FMOD also has an official Godot integration path via community GDExtension (**unverified** maintenance) and an Unreal plugin; Wwise has official Unity and Unreal integrations and a community Godot one (**unverified**).

## 5. Adaptive music without middleware

| Technique | How | Example |
|---|---|---|
| **Vertical layering** | Several stems (drums, bass, melody) play in sync; fade layers in with intensity | Combat adds drums |
| **Horizontal re-sequencing** | Switch to another section at the next bar | Explore → boss theme |
| **Stingers** | Short one-shot over the music | Level up, secret found |
| **Low-pass on pause** | Filter the music bus when paused | Godot `AudioEffectLowPassFilter` on the Music bus, enable on pause |

Godot 4.3+ provides `AudioStreamSynchronized` (play stems in sync, set per-stem volume) and `AudioStreamInteractive` (clips with transition rules), which cover both techniques without FMOD.

## 6. Loudness and formats

- Normalise loudness so no single sound jumps out; leave headroom (peak around -1 dBFS, rule of thumb).
- Industry guidance (Sony's ASWG-R001, **unverified** exact figures here) targets around -24 LUFS integrated for console/PC and around -18 LUFS for mobile; for an indie PC game, make your loudest gameplay moment comfortable at default settings with Master at 80–100%.
- **Formats**: OGG/Vorbis for music and long ambience (streamed); WAV for short SFX (decompressed in memory); Unity: *Load Type* Decompress On Load for short SFX, Streaming for music; MP3 is fine but Vorbis loops more cleanly.
- 44.1 or 48 kHz, 16-bit is enough; mono for 3D sounds (stereo files don't spatialise in many engines).

## 7. Free audio tools

| Need | Tool | Notes |
|---|---|---|
| Retro SFX generator | **jsfxr** (sfxr.me), **Bfxr** / bfxr2, **ChipTone** | ChipTone's page says sounds you make are CC0, free for any use |
| Editing, trimming, normalising, batch | **Audacity** | Free, open source; Macros batch-process folders; has loudness normalisation |
| DAW | Reaper (paid, cheap licence, generous trial), LMMS (free) | |
| Music making | LMMS, BandLab (**unverified** current terms), Bosca Ceoil | Free |
| Sound libraries | Freesound (check **each** sound's licence; CC-BY needs a credit), Kenney audio packs (CC0), Sonniss GDC bundles (royalty-free, check the licence each year) | See [[Free Game Assets & Licences]] |
| Voice | Record yourself; process in Audacity | AI voices: check platform rules and disclosure (Steam asks about AI-generated content) |

## 8. Licensing traps

- **CC-BY** needs a credit in-game or in the store description; **CC-BY-NC** forbids commercial use (cannot ship in a paid game).
- **Music and streamers**: tracks registered with Content ID (some stock libraries, many artists) cause claims on streamers' videos, killing word of mouth. Prefer composers or libraries that whitelist, and offer a "streamer mode" that swaps licensed tracks.
- **"Royalty-free" ≠ free**: it means no per-copy royalty after purchase.
- Keep a `credits.csv` (file, source URL, licence, author, date) from day one.

## 9. Accessibility

- Subtitles/captions for dialogue and important sounds ("[growl behind you]").
- Visual cues for audio-only information (directional damage indicators).
- Separate sliders and a mono-audio option.
- Option to mute when the window loses focus. See [[Accessibility Checklist]].

## 10. Implementation checklist

- [ ] Every player action has a sound: move, jump, land, attack, hit, get hit, pick up, UI hover/click/back.
- [ ] Separate buses with sliders for Master, Music, SFX, (Voice, UI), saved in settings.
- [ ] Variation on repeated sounds (clip pools + pitch jitter).
- [ ] Voice caps for spammy sounds.
- [ ] Music loops seamlessly (export with loop points; check for clicks).
- [ ] Mute when window loses focus (option), and respect system mute.
- [ ] Normalise loudness so no single sound jumps out; leave headroom (peak around -1 dBFS, rule of thumb).
- [ ] Use OGG/Vorbis for music (streamed), WAV for short SFX (decompressed in memory).
- [ ] Credits list every non-CC0 sound with its licence.
- [ ] Music checked for Content ID / streamer safety.
- [ ] Pause menu lowers or filters music; game-over and victory stingers exist.

## 11. Engine audio API names in one table

| Task | Godot 4.6/4.7 | Unity 6.x | Unreal 5.7/5.8 |
|---|---|---|---|
| Non-positional sound | `AudioStreamPlayer` | `AudioSource` with Spatial Blend 0 | `UGameplayStatics::PlaySound2D`, `UAudioComponent` |
| Positional sound | `AudioStreamPlayer2D` / `AudioStreamPlayer3D` (`max_distance`, `attenuation_model`, `unit_size`) | `AudioSource` Spatial Blend 1, rolloff curve, `minDistance`/`maxDistance` | `PlaySoundAtLocation`, Sound Attenuation asset |
| Random variation | `AudioStreamRandomizer` (`random_pitch`, `random_volume_offset_db`, playback modes) | Audio Random Container (`AudioResource`), or code | MetaSound random nodes, Sound Cue Random |
| Mixing | Audio buses (`AudioServer`, `default_bus_layout.tres`), effects per bus | `AudioMixer` groups, exposed parameters, snapshots | Submixes, Sound Classes, Sound Mixes |
| Adaptive music | `AudioStreamSynchronized` (stems), `AudioStreamInteractive` (clips + transitions), `AudioStreamPlaylist` | Code with scheduled `PlayScheduled(dspTime)` for bar-accurate switching | MetaSounds, Quartz clock for beat-synced events |
| Voice limit | `max_polyphony` on a player | Code; AudioSource priority (0 = highest) and `Real Voices` in Project Settings → Audio | Concurrency settings asset |
| Sample-accurate timing | `AudioServer.get_time_since_last_mix()` + `get_output_latency()` | `AudioSettings.dspTime` | Quartz |
| Pause behaviour | `process_mode` on the player node | `AudioListener.pause`, `ignoreListenerPause` | `bIsUISound`, pause-safe sound classes |

### Numbers worth knowing
- **Semitone pitch step** = `2^(1/12)` ≈ 1.0595. A rising combo ladder of `pow(2.0, n / 12.0)` for n = 0..12 spans one octave; cap it there or it turns chipmunk.
- **Equal-power crossfade**: gains `cos(t·π/2)` for the old track and `sin(t·π/2)` for the new keep perceived loudness steady; a linear-in-dB tween (section 4) is close enough for most games.
- **Audio latency**: Godot's default output buffer is set by *Audio → Driver → Output Latency* (15 ms default on desktop, **unverified** for 4.7; web is higher). Rhythm games must measure and offset it.
- **Web builds** start audio only after a user gesture; start music from the first button press, not `_ready()`.

## Worked example

**Goal:** finish Orb Rush's audio ([[Build a Small Game Start to Finish in Godot]] section 3 has the basic `Audio` autoload) with four upgrades: **adaptive music** with stems that come in as the run intensifies, a **semitone combo ladder** on pickups, **ducking** on death, and **mute when the window loses focus** (a common player request). Everything stays engine-native, using `AudioStreamSynchronized` (Godot 4.3+).

### 1. Stems in sync

Export one 120 BPM, 8-bar loop as four stems of identical length: `pad.ogg`, `bass.ogg`, `drums.ogg`, `lead.ogg` (set *Loop* on import, BPM 120, Bar Beats 4). Create an `AudioStreamSynchronized` resource `music_run.tres` with those four streams and per-stream volumes `0, -80, -80, -80` dB.

Not run — check before use.

```gdscript
# scripts/autoload/music.gd  -> "Music"  (AudioStreamPlayer child "Player" on the Music bus, stream = music_run.tres)
extends Node
const STEM_PAD := 0
const STEM_BASS := 1
const STEM_DRUMS := 2
const STEM_LEAD := 3
@onready var player: AudioStreamPlayer = $Player
var _levels := [0.0, -80.0, -80.0, -80.0]     # current dB per stem
var _targets := [0.0, -80.0, -80.0, -80.0]

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	Events.state_changed.connect(_on_state)
	Events.combo_changed.connect(func(c: int): _target(STEM_LEAD, 0.0 if c >= 5 else -80.0))

func start() -> void:
	if not player.playing: player.play()       # call from the first button press (web needs a gesture)

func _process(delta: float) -> void:
	# intensity from survival time: bass after 20 s, drums after 45 s
	if Game.state == Game.State.PLAYING:
		_target(STEM_BASS, 0.0 if Game.survived > 20.0 else -80.0)
		_target(STEM_DRUMS, 0.0 if Game.survived > 45.0 else -80.0)
	var stream := player.stream as AudioStreamSynchronized
	for i in 4:
		var speed := 60.0 if _targets[i] > _levels[i] else 30.0     # dB per second: fade in faster than out
		_levels[i] = move_toward(_levels[i], _targets[i], speed * delta)
		stream.set_sync_stream_volume(i, _levels[i])

func _target(stem: int, db: float) -> void:
	_targets[stem] = db

func _on_state(s: int) -> void:
	match s:
		Game.State.PLAYING: _set_lowpass(false)
		Game.State.PAUSED: _set_lowpass(true)
		Game.State.GAME_OVER:
			for i in [STEM_BASS, STEM_DRUMS, STEM_LEAD]: _target(i, -80.0)

func _set_lowpass(on: bool) -> void:
	var bus := AudioServer.get_bus_index("Music")
	AudioServer.set_bus_effect_enabled(bus, 0, on)   # effect 0 on the Music bus: AudioEffectLowPassFilter, cutoff ~800 Hz
```

Fading the stems 1.3–2.7 s at 30–60 dB/s means layers swell in rather than pop. Because all stems belong to one `AudioStreamSynchronized`, they never drift out of time, even after a pause.

### 2. Combo ladder and voice caps

Not run — check before use.

```gdscript
# changes to scripts/autoload/audio.gd
func _ready() -> void:
	# ... existing pool setup ...
	Events.orb_collected.connect(func(_p, _pts, c: int):
		var semis := mini(c - 1, 12)                  # one octave max
		play("pickup", pow(2.0, semis / 12.0), -2.0))
	Events.player_died.connect(func(_p): _duck(); play("hit", 0.8))

var _last_play := {}      # id -> msec, crude per-sound rate limit
func play(id: String, pitch := 1.0, volume_db := 0.0, min_gap_ms := 30) -> void:
	var now := Time.get_ticks_msec()
	if now - int(_last_play.get(id, -100000)) < min_gap_ms: return   # stops 20 spawns in one tick stacking
	_last_play[id] = now
	var p := _players[_next]
	_next = (_next + 1) % VOICES
	p.stream = SFX[id]
	p.pitch_scale = pitch * randf_range(0.98, 1.02)    # small jitter so the ladder still reads as notes
	p.volume_db = volume_db
	p.play()
```

The per-sound 30 ms gap is the voice cap for the enemy "spawn" sound, which otherwise stacks when the spawner fires several enemies in one tick late in a run.

### 3. Ducking on death

Not run — check before use.

```gdscript
# in audio.gd
func _duck() -> void:
	var bus := AudioServer.get_bus_index("Music")
	var start := AudioServer.get_bus_volume_db(bus)
	var tw := create_tween()
	tw.tween_method(func(v: float): AudioServer.set_bus_volume_db(bus, v), start, start - 12.0, 0.08)
	tw.tween_interval(0.6)
	tw.tween_method(func(v: float): AudioServer.set_bus_volume_db(bus, v), start - 12.0, start, 0.8)
```

Careful: the Music bus volume is also the player's slider value. Duck a **separate** bus instead (route `Music` → `MusicDuck` → `Master`, and duck `MusicDuck`), so the slider and the duck never fight.

### 4. Mute on focus loss (option)

Not run — check before use.

```gdscript
# in audio.gd
func _notification(what: int) -> void:
	if not bool(Saves.get_setting("mute_unfocused", true)): return
	var master := AudioServer.get_bus_index("Master")
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		AudioServer.set_bus_mute(master, true)
	elif what == NOTIFICATION_APPLICATION_FOCUS_IN:
		AudioServer.set_bus_mute(master, false)
```

Add the toggle to the options menu next to the volume sliders ([[Save Systems and Settings Menus]]).

**Check it works:** start a run with headphones: only the pad at first, bass joins around 20 s, drums around 45 s, lead whenever the combo reaches 5 and leaves when it breaks. Pausing muffles the music; dying dips it for about a second; alt-tabbing silences the game. Collect 13+ orbs in a combo and the pitch stops rising after one octave.


## What great looks like (audio acceptance checklist)

An AI-built game passes the audio bar when a tester can say yes to all of these with headphones on:

- [ ] **Nothing important is silent**: every player verb, every hit taken, every UI confirm/back, every state change (wave start, low health, level up) has a sound.
- [ ] **No two consecutive plays are identical** for any sound heard more than ~5 times a minute (pools of 3–5 clips, pitch ±5–8%, volume ±1–2 dB).
- [ ] **No volume spikes** when 20 enemies die at once: voice caps and per-event cooldowns stop stacking; the master bus never clips (a limiter sits last on Master).
- [ ] **Priorities hold**: player damage and low-health cues are audible over any explosion or music peak.
- [ ] **Music never restarts abruptly**: crossfades between tracks (0.5–2 s), stingers on beat or at least masked by a hit, pause filters or ducks the music.
- [ ] **Sliders feel even** from 0 to 100% (dB mapping), are saved, and apply before the first sound plays at boot.
- [ ] **Focus, pause and mute behave**: optional mute when the window loses focus, pause stops world sounds but not UI, mobile respects the silent switch and phone calls (second worked example).
- [ ] **Loudness is consistent**: the default mix sits around the targets in section 6 and no category is 6 dB+ out of line with the starting levels below.
- [ ] **Credits and licences** list every non-CC0 file; the soundtrack is safe for streamers.

## Sound design craft that makes a small game sound expensive

**Layer one sound from three parts.** Most satisfying impacts are a *transient* (a click or crack, 0–30 ms, high frequencies), a *body* (the tone or thump, 30–300 ms, mids) and a *tail* (debris, reverb, 0.3–1.5 s). Vary each layer separately and you get dozens of combinations from a handful of files. In Godot use three `AudioStreamRandomizer` players fired together; in Unity three Audio Random Containers or the data-driven event below; in FMOD, one event with three multi-instruments.

**Give each category a frequency lane.** Music sits low-mid and wide; UI clicks sit high and short; footsteps sit in the mids. If the pickup sound and the music lead fight, EQ the pickup up an octave rather than turning it up.

**Anticipation and release.** A 50–150 ms wind-up sound before a big attack or explosion (rising pitch, inhale, charge) makes the payoff land harder, the audio version of squash and stretch ([[Game Feel and Juice]]).

**Silence is a tool.** Drop music for 1–2 s before a boss appears, or duck everything but the heartbeat at low health. Contrast is louder than volume.

### Starting mix levels (relative, rule of thumb)

Set these as bus/group volumes or per-event defaults, then tune by ear on two different sets of speakers and on headphones.

| Category | Starting level | Notes |
|---|---|---|
| Player damage, low-health warning | 0 dB (loudest) | Highest priority; never voice-stolen |
| Player actions (attack, jump, dash) | −3 dB | Short, punchy |
| Enemy actions and hits | −6 dB | Cap voices: 4–6 per sound |
| Pickups and rewards | −6 dB | Pitch ladder for combos |
| Dialogue / voice | −3 dB, music ducked 6–10 dB under it | Subtitles on by default |
| Music | −10 to −14 dB | Players turn music down first; default slider 70–80% |
| Ambience | −16 to −20 dB | Loop with random one-shots on top |
| UI hover / click | −14 to −18 dB | Hover sounds quieter than clicks, or none |

### Sound event specification table

Write sounds as data, not code. This table (as a spreadsheet, Resource or ScriptableObject) is what a sound designer and an AI can both edit:

| Event | Clips | Bus | Volume dB | Pitch range | Cooldown | Max voices | Priority | 2D/3D |
|---|---|---|---|---|---|---|---|---|
| `player_hit` | 4 | SFX | 0 | 0.95–1.05 | 0.05 s | 2 | 0 | 2D |
| `enemy_die` | 5 | SFX | −6 | 0.9–1.1 | 0.03 s | 6 | 64 | 3D |
| `orb_pickup` | 3 | SFX | −6 | ladder | 0 | 4 | 96 | 2D |
| `ui_click` | 2 | UI | −16 | 0.98–1.02 | 0 | 2 | 128 | 2D |

## Data-driven sound events (Unity 6, complete)

A `SoundEvent` ScriptableObject plus one pooled player gives variation, cooldowns, voice caps and 3D placement without middleware. It works on Unity 6.0–6.6 with the built-in audio system.

Not run — check before use.

```csharp
// SoundEvent.cs
using UnityEngine;
using UnityEngine.Audio;

[CreateAssetMenu(menuName = "Audio/Sound Event")]
public class SoundEvent : ScriptableObject
{
    public AudioClip[] clips;
    public AudioMixerGroup bus;
    [Range(-40f, 6f)] public float volumeDb = 0f;
    [Range(0f, 3f)] public float volumeJitterDb = 1f;
    public Vector2 pitchRange = new(0.95f, 1.05f);
    [Min(0f)] public float cooldown = 0.03f;
    [Min(1)] public int maxVoices = 4;
    [Range(0, 256)] public int priority = 128;   // 0 = most important
    public bool spatial;                          // 3D if true
    public float minDistance = 2f, maxDistance = 25f;

    [System.NonSerialized] public float lastPlayTime = -999f;
    [System.NonSerialized] public int activeVoices;
    [System.NonSerialized] int lastClip = -1;

    public AudioClip PickClip()
    {
        if (clips.Length == 1) return clips[0];
        int i;
        do { i = Random.Range(0, clips.Length); } while (i == lastClip);   // never repeat back to back
        lastClip = i;
        return clips[i];
    }
}
```

Not run — check before use.

```csharp
// AudioPlayer.cs - put on a persistent GameObject in the boot scene
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class AudioPlayer : MonoBehaviour
{
    public static AudioPlayer Instance { get; private set; }
    [SerializeField] int poolSize = 32;
    readonly Queue<AudioSource> free = new();

    void Awake()
    {
        if (Instance != null) { Destroy(gameObject); return; }
        Instance = this;
        DontDestroyOnLoad(gameObject);
        for (int i = 0; i < poolSize; i++)
        {
            var go = new GameObject("Voice " + i);
            go.transform.SetParent(transform);
            var src = go.AddComponent<AudioSource>();
            src.playOnAwake = false;
            free.Enqueue(src);
        }
    }

    void OnDisable()
    {
        if (Instance == this) Instance = null;   // safe with Enter Play Mode Options (no domain reload)
    }

    public void Play(SoundEvent e, Vector3 position = default)
    {
        if (e == null || e.clips.Length == 0) return;
        float now = Time.unscaledTime;
        if (now - e.lastPlayTime < e.cooldown) return;
        if (e.activeVoices >= e.maxVoices) return;
        if (free.Count == 0) return;                // pool exhausted: drop, don't allocate mid-fight

        var src = free.Dequeue();
        src.transform.position = position;
        src.clip = e.PickClip();
        src.outputAudioMixerGroup = e.bus;
        src.priority = e.priority;
        src.spatialBlend = e.spatial ? 1f : 0f;
        src.minDistance = e.minDistance;
        src.maxDistance = e.maxDistance;
        src.rolloffMode = AudioRolloffMode.Linear;  // predictable for gameplay; Logarithmic for realism
        src.pitch = Random.Range(e.pitchRange.x, e.pitchRange.y);
        float db = e.volumeDb + Random.Range(-e.volumeJitterDb, e.volumeJitterDb);
        src.volume = Mathf.Pow(10f, db / 20f);
        src.Play();

        e.lastPlayTime = now;
        e.activeVoices++;
        StartCoroutine(Release(src, e, src.clip.length / Mathf.Max(0.01f, src.pitch)));
    }

    IEnumerator Release(AudioSource src, SoundEvent e, float seconds)
    {
        yield return new WaitForSecondsRealtime(seconds);
        e.activeVoices--;
        free.Enqueue(src);
    }
}
```

Usage: `AudioPlayer.Instance.Play(hitEvent, transform.position);`. For pause, use two **AudioMixer snapshots** (`Gameplay`, `Paused` with a low-pass on Music and SFX at −80 dB) and call `pausedSnapshot.TransitionTo(0.2f)`; keep UI on its own group so menu clicks still play.

The Godot equivalent is a `SoundEvent` `Resource` with the same fields, played through the pooled autoload in section 4; `AudioStreamRandomizer` already handles clip choice and pitch, so the resource only needs bus, cooldown and max voices.

## Second worked example: audio for a mobile puzzle game

**Goal:** a portrait-mode match-3 style puzzle game on iOS and Android (Unity 6 or Godot 4.7) whose audio behaves the way phone players expect. Mobile audio fails in ways desktop never does: silent switches, phone calls, Bluetooth latency, other apps' music, and tiny speakers.

**Requirements and how to meet them**

| Requirement | Why | Implementation |
|---|---|---|
| Respect the iOS silent switch for SFX | Players expect silence in meetings | Unity: *Project Settings → Player → iOS → Mute Other Audio Sources* off, and audio category "Ambient" behaviour (default respects the switch, **unverified** per Unity version); Godot: `audio/general/ios/session_category` = Ambient (**unverified** setting name in 4.7) |
| Let players keep their own music (Spotify, podcasts) | Common in casual games | Don't take exclusive audio focus; offer "Game music: on/off" separately from SFX |
| Pause on interruption (call, alarm) | OS takes audio focus | Unity `OnApplicationPause(true)` / Godot `NOTIFICATION_APPLICATION_PAUSED`: pause the game and music; resume only after the player taps |
| Sound good on phone speakers | Speakers roll off below ~300 Hz | Check every SFX on a phone; add upper harmonics to bass-heavy hits; avoid important info below 200 Hz |
| Bluetooth latency (100–300 ms) | Rhythm-sensitive feedback feels late | Keep match feedback visual-first; offer an audio offset slider if timing matters |
| Haptics paired with sounds | Phones feel cheap without them | Light impact on match, medium on combo, heavy on level clear; setting to turn off |
| Small download | Store size limits and player patience | Mono 22–32 kHz Vorbis/AAC for SFX where fine; one 2–3 min music loop per mood; stream music |

Not run — check before use (Godot 4.7, GDScript).

```gdscript
# mobile_audio.gd - autoload
extends Node

var music_enabled := true
var haptics_enabled := true

func _notification(what: int) -> void:
	match what:
		NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT:
			get_tree().paused = true
			AudioServer.set_bus_mute(AudioServer.get_bus_index("Master"), true)
		NOTIFICATION_APPLICATION_RESUMED:
			AudioServer.set_bus_mute(AudioServer.get_bus_index("Master"), false)
			# stay paused: the pause menu's Resume button unpauses (never resume a timed puzzle by itself)

func feedback(sound: AudioStreamPlayer, strength: int) -> void:
	sound.play()
	if haptics_enabled and OS.has_feature("mobile"):
		# duration in ms; amplitude 0..1 (amplitude is ignored on some devices)
		Input.vibrate_handheld([10, 20, 40][clampi(strength, 0, 2)], [0.3, 0.6, 1.0][clampi(strength, 0, 2)])
```

**Edge cases:** an incoming notification sound should not pause the game (only real interruptions do); test with Bluetooth headphones connected and disconnected mid-level (Android may route audio back to the speaker at full volume, so restore your saved volumes on route change if the engine exposes it); web exports of the same game need the "first tap starts audio" rule. Haptics on iOS through `vibrate_handheld` are basic; richer Core Haptics patterns need a plugin (**unverified** for Godot 4.7).

**Check it works:** flip the silent switch during a level (SFX stop, game keeps running); receive a test call (game pauses, audio stops, no auto-resume); play Spotify in the background and launch the game with game music off (Spotify keeps playing).

## Common AI mistakes with game audio

| Mistake | Fix |
|---|---|
| Sets volume sliders linearly on amplitude | Map slider to dB (`linear_to_db`, `20*log10`), clamp 0 to −80 dB |
| `new AudioSource` / `AudioStreamPlayer.new()` per sound, never freed | Pool players; release when finished |
| Plays a sound in `_process`/`Update` every frame while a condition is true | Trigger on state *change*, or loop one player and stop it |
| Stereo files on 3D emitters | Mono for anything positional |
| Music started in `_ready()`/`Start()` on web | Start after the first user input |
| Forgets the UI bus keeps playing while paused (or stops it) | UI bus `process_mode = ALWAYS` / ignore listener pause; world sounds pause |
| Hard-codes file paths to sounds in code | Reference assets via exported fields, Resources or ScriptableObjects |
| Adds FMOD/Wwise to a jam game "for quality" | Engine audio first; middleware when adaptive music or a sound designer needs it |
| Claims licences ("royalty-free so it's fine") | Record source, licence and author per file; CC-BY needs credit, NC is not allowed in paid games |
| No limiter on Master | Add a limiter (Godot `AudioEffectHardLimiter`, Unity mixer "Duck Volume"/third-party limiter, FMOD/Unreal submix limiter) |

Roblox projects follow the same principles with `SoundGroup`s and `SoundService`; see [[Audio and Sound Design on Roblox]]. Asset sources are in [[Sound Effects and Music Sources and Licences]].

## Pitfalls
- **Linear volume sliders** (slider value straight into volume) → 90% of the slider sounds the same. Convert to dB.
- **Identical repeated sounds** → "machine gun effect". Vary clip and pitch.
- **Stereo files for 3D sounds** → no positional effect. Use mono.
- **Loading all music into memory** → long load times and RAM. Stream it.
- **Forgetting UI sounds** → menus feel dead.
- **Using CC-BY-NC sounds in a paid game.** Replace them.
- **Pausing the game also pausing UI sounds** (Godot: set the audio manager's `process_mode = ALWAYS`; Unity: `AudioSource.ignoreListenerPause`).

## FAQ

**FMOD/Wwise or engine audio for my first game?** Engine audio. Godot's `AudioStreamSynchronized`/`AudioStreamInteractive` and Unity's AudioMixer cover adaptive music for small games; move to middleware when a sound designer joins or the music logic gets complex.

**Why do my volume sliders feel wrong?** You are mapping the slider linearly to amplitude. Convert with `linear_to_db()` (Godot) or `20 * log10(v)` (Unity), clamping 0 to -80 dB.

**How many SFX does a small arcade game need?** Orb Rush gets by with 5–8: pickup, combo, hit/death, spawn, dash, UI click/back, plus one music loop. Every player action needs feedback; ambience is optional.

**WAV or OGG?** WAV (or Unity's Decompress On Load) for short SFX; OGG Vorbis streamed for music and long ambience (section 6).

**Can I use music from YouTube's audio library or a random site?** Only if its licence explicitly allows use in a commercial game. Check for Content ID registration, which causes claims on streamers' videos (section 8).

**Why is there no sound in my web build?** Browsers require a user gesture before audio starts. Start music from the first click or key press.

**How loud should the game be?** Make the loudest normal moment comfortable at default settings, avoid peaks above about -1 dBFS, and keep UI sounds quieter than gameplay.

**Is AI-generated audio allowed on Steam?** Steam asks you to disclose AI-generated content on the store page survey; also check the generator's licence for commercial use ([[Publishing Indie Games]]).

**How many clips per sound event?** 3–5 for frequent sounds (footsteps, hits, pickups), 1–2 for rare ones (level clear). Combine with pitch jitter and never-repeat-back-to-back selection.

**What is a sensible default slider layout?** Master 100%, Music 70–80%, SFX 100%, UI 80%, Voice 100%, plus "Mute when unfocused" and "Mono audio". Apply them before the splash screen plays any sound.

**Should hover sounds exist?** Optional. If you add them, keep them very quiet (−16 dB or lower relative to clicks) and rate-limit them so sweeping the mouse across a list doesn't machine-gun.

**What about spatial audio and HRTF?** Worth it for 3D first-person and horror; skip for 2D. Steam Audio and engine-built-in HRTF options exist; test CPU cost on min spec.

## Unverified / changes fast
- FMOD revenue limit ($200k/year) on FMOD's own FAQ; FMOD and Wwise paid tier prices.
- "Made with" credit requirements.
- ASWG loudness targets; Unity 6 Audio Random Container naming.
- Community FMOD/Wwise Godot integrations' maintenance.

- Mobile audio session setting names in Godot 4.7 and Unity 6.6 (iOS category/silent switch behaviour).
- Unity limiter options in the built-in AudioMixer (third-party plugins often used); Godot `AudioEffectHardLimiter` added in 4.3 (check class reference).
- Starting mix levels are practitioner rules of thumb, not a standard.

## Real-world references
- [[Reference Repos - Godot, Unity and Indie Games]] — Chop Chop (Unity open project) has a ScriptableObject-based audio cue system worth copying; Godot demo projects include audio bus examples.
- [[Talks, Courses and Channels Worth Your Time]] — GDC game feel talks where sound is half the "juice".
- [[Official Documentation Directory]] — Godot, Unity and Unreal audio docs entry points.
- Godot audio streams docs (`AudioStreamSynchronized`, `AudioStreamInteractive`) — https://docs.godotengine.org/en/stable/tutorials/audio/audio_streams.html
- Godot audio buses — https://docs.godotengine.org/en/stable/tutorials/audio/audio_buses.html
- FMOD licensing — https://fmod.com/licensing
- Wwise pricing for games — https://audiokinetic.com/pricing/for-games

- [[Audio and Sound Design on Roblox]] — the same bus/variation ideas with SoundGroups.
- [[Sound Effects and Music Sources and Licences]] — where to get sounds and what each licence allows.

## Sources
- https://fmod.com/licensing and https://fmod.com/legal (indie licence, budget under $600k; checked 2026-11 via search)
- https://www.itechguides.com/products/fmod-studio/pricing/ (third-party: $200k revenue limit, Basic tier range)
- https://audiokinetic.com/pricing/for-games (Wwise Indie $250k, Pro up to $2M; via search)
- https://blog.audiokinetic.com/free-wwise-for-indie-developers/ (free indie licence, budget re-checks)
- https://sfbgames.itch.io/chiptone (CC0 output)
- https://gtstu.com/free-sound-effects-indie-game/

- Unity Manual, Audio Mixer snapshots and AudioSource priority — https://docs.unity3d.com/Manual/AudioMixer.html (structure from documentation knowledge; not re-fetched 2026-12-01)
- Godot docs, Audio buses and `Input.vibrate_handheld` — https://docs.godotengine.org/en/stable/tutorials/audio/audio_buses.html

## Related
- [[Game Feel and Juice]] · [[Shaders and VFX Basics]] · [[Free Game Assets & Licences]]
- [[Save Systems and Settings Menus]] · [[Accessibility Checklist]]
- [[Game Engines & Gamedev MOC]]
