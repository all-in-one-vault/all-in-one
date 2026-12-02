---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, audio, licences]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Where to get sound effects and music for apps, games and trailers (Kenney, freesound, Sonniss GDC, Pixabay, Zapsplat, Kevin MacLeod, Epidemic Sound, sfxr tools, AI audio), the licence traps (NC, Content ID, subscriptions, platform-locked music), Roblox audio rules, and formats/loudness for each engine."
use-when: ["adding UI sounds to a desktop app or game", "picking music for a Roblox game or Steam game", "making a trailer that won't get Content ID claims", "checking if AI-generated music or SFX can be sold", "uploading audio to Roblox"]
stack: [roblox, godot, unity, web, wpf, winui, electron]
level: beginner
verified: 2026-11-28
---

# Sound Effects and Music Sources and Licences

Sound is the asset type with the most licence traps: per-sound licences, non-commercial clauses, YouTube Content ID, subscriptions that end, and platform-locked music. This note lists the sources and the rules.

> [!summary] TL;DR
> - **SFX, low risk:** Kenney audio packs (CC0), **Sonniss GDC bundles** (royalty-free, commercial, no credit per summaries — read the included licence), freesound **CC0** filter, sfxr/jsfxr/ChipTone (sounds you generate are yours).
> - **Music, low risk:** your own or a commissioned composer with a written buyout; **Kevin MacLeod / incompetech (CC BY 4.0, credit needed)**; paid subscriptions only if the tier names **apps & games**.
> - **Trailers:** "royalty-free" tracks (Pixabay and others) **can still trigger YouTube Content ID**. Use YouTube Audio Library, a Content-ID-safelisted subscription, or original music.
> - **AI audio:** paid tier only (Suno Free = non-commercial and no downloads since the 2025-11 Warner deal; Udio downloads disabled since the 2025-10 UMG deal; ElevenLabs free tier unclear). Record plan + date + ToS snapshot.
> - **Roblox:** 2,000 audio imports per 30 days if ID-verified (100 unverified); public distribution only for SFX under 10 s; long music should be your own upload or Roblox's licensed library (Roblox-only).
> - **Formats:** keep WAV masters; ship OGG Vorbis (Godot/Unity/web) or MP3/OGG (Roblox). Normalise loudness so UI clicks don't blast users.

## Use this note when
- You need UI sounds (click, toggle, success, error) for a desktop app, website or game.
- You need background music or stingers for a game or a trailer.
- You're checking whether an audio file can ship in something that earns money.
- Wrong note? For designing game audio (mixing, adaptive music, feedback) see [[Audio in Games]] and [[Game Feel and Juice]]. For audio *APIs* in Windows apps see [[Hotkeys, Audio, Input and RGB]]. Overall licence table: [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

## Sound effects sources

| Name | What it's for | Price (2026-11) | Licence | Credit? | Formats | Link |
|---|---|---|---|---|---|---|
| **Kenney audio** (Interface Sounds, UI Audio, Impact, RPG, Sci-fi, Casino, Music Jingles) | Clean UI clicks, confirmations, game feedback | Free | CC0 | No | OGG (some WAV) | https://kenney.nl/assets/category:Audio |
| **Sonniss GameAudioGDC bundles** | Pro-quality SFX libraries, a new free bundle every GDC since 2015 (2026: 347+ files, 7.47 GB WAV from 17 vendors) | Free | Royalty-free, commercial, unlimited projects; no attribution (per third-party summaries — **unverified**; licence PDF is inside the download) | No (per summaries) | WAV 24/96 typical | https://sonniss.com/gameaudiogdc |
| **freesound.org** | Huge community library, field recordings, foley | Free (account) | **Per sound**: CC0, CC BY 4.0, CC BY-NC 4.0 (older Sampling+) | For CC BY | WAV, FLAC, MP3, OGG | https://freesound.org/help/faq |
| **Zapsplat** | 150,000+ SFX and music (**unverified** count) | Free with attribution; Gold (~$5–6/month, **unverified**) removes credit and adds WAV | Own licence: commercial OK, no redistribution as SFX | Free tier yes | MP3 (free), WAV (Gold) | https://www.zapsplat.com/license-type/standard-license/ |
| **Pixabay sound effects** | General SFX | Free | Pixabay Content License: commercial OK, no credit, no standalone redistribution | No | MP3 | https://pixabay.com/service/license-summary/ |
| **OpenGameArt audio** | Chiptune, retro SFX, game music | Free | Per asset | Varies | OGG, WAV | https://opengameart.org |
| **itch.io audio packs** | Indie SFX and music packs (e.g. Shapeforms, Ovani, Leohpaz) | Free/paid | Per pack, usually royalty-free no resale | Varies | WAV/OGG | https://itch.io/game-assets/tag-sound-effects |
| **sfxr / jsfxr / Bfxr / ChipTone** | Generate retro blips, jumps, coins, explosions | Free | Generated sounds are yours (tool licences vary; output unencumbered) | No | WAV | https://sfxr.me , https://sfbgames.itch.io/chiptone |
| **Unreal/Fab and Unity Asset Store audio** | Large paid SFX packs, frequent free giveaways | Free/paid | Fab Standard / Unity EULA (embedded use, no raw redistribution) | No | WAV | https://www.fab.com |
| **Soundly, BOOM Library, A Sound Effect** | Professional paid libraries | Paid (one-time per library, or Soundly subscription) | Royalty-free, per-seat | No | WAV | https://www.asoundeffect.com |
| **ElevenLabs Sound Effects** | Text-to-SFX generation | Free tier + paid | Paid: commercial, no attribution. Free: help centre says no commercial licence; SFX page says commercial with attribution — **conflicting** | Free tier maybe | MP3/WAV | https://elevenlabs.io/sound-effects |
| **Your own recordings** | Foley with a phone or USB mic, edited in Audacity/Reaper | Free–cheap | You own them | No | WAV | — |

## Music sources

| Name | What it's for | Price (2026-11) | Licence | Credit? | Watch out | Link |
|---|---|---|---|---|---|---|
| **Kevin MacLeod / incompetech** | Thousands of tracks in every genre | Free (or paid licence to drop credit) | CC BY 4.0 | **Yes** | Very recognisable; fine for jams and prototypes | https://incompetech.com/music/royalty-free/ |
| **YouTube Audio Library** | Music + SFX for YouTube videos | Free | YouTube's terms; some tracks need attribution | Some | Intended for videos; YouTube lists it as the copyright-safe option for YouTube. Don't assume it covers in-game use (**unverified**) | https://studio.youtube.com (Audio Library) |
| **Pixabay music** | Background music | Free | Pixabay Content License (commercial OK) | No | **Some tracks trigger YouTube Content ID**; keep the licence certificate to dispute | https://pixabay.com/music/ |
| **Epidemic Sound** | Large subscription library, Content ID safelisting for subscribers | Personal **$9.99/mo** annual; Commercial **$16.99/mo** annual; Business **$30/mo** annual ($75 monthly), for brands under $10M revenue | Subscription licence | No | **Apps & games appear only on the higher tiers** — check before using in a game. Rights for new content stop when you cancel | https://www.epidemicsound.com/our-plans |
| **Artlist / Soundstripe / Musicbed** | Subscription music for video | Paid subscriptions (**unverified** 2026 prices) | Subscription licences | No | Game/app use often excluded or needs higher tier | https://artlist.io |
| **Envato Elements / AudioJungle** | Huge music + SFX library | Elements subscription; AudioJungle per-track | Elements: one registered project per download; AudioJungle: Music Standard licence by audience size | No | Register the project before release | https://elements.envato.com |
| **Tallbeard, Ovani, Abstraction (itch.io)** | Game-focused music packs | Free/paid one-time | Royalty-free game licences | Usually no | Read each pack | https://itch.io/game-assets/tag-music |
| **Commissioned composer** | Unique soundtrack | $100s–$1,000s per minute (varies widely) | Write a contract: buyout or licence, platforms covered, soundtrack-sale rights, Content ID registration | As agreed | Ask that tracks are **not** registered with Content ID, or that your channel is whitelisted | — |
| **Suno (AI music)** | Generated songs and loops | Free + paid (Pro/Premier) | Free: non-commercial, can't be monetised, and (after the Warner Music settlement, 2025-11) **downloads need a paid plan**. Paid: commercial-use rights for songs made while subscribed, with monthly download caps; Suno's revised wording says users are generally **not** considered the owner of outputs. Upgrading doesn't retroactively license free songs. Licensed models replacing current ones during 2026 | No | Read the live ToS at download time; keep plan + date | https://help.suno.com/en/articles/2416769 |
| **Udio (AI music)** | Generated songs | Changed after the UMG settlement (2025-10-30) | **Downloads disabled** ("walled garden") while Udio moves to a licensed subscription platform; a 48-hour download window was offered in 2025-11. Treat new Udio output as **not shippable** in games/apps unless current terms say otherwise | — | Status in late 2026 **unverified** | https://www.udio.com |
| **Roblox licensed music library** | Thousands of licensed tracks (from partners such as APM Music and Monstercat, per Roblox's 2022 announcements — **unverified** current partners) | Free inside Roblox | Usable **inside Roblox experiences only** | No | Don't use these tracks in trailers or other games | https://create.roblox.com/docs/audio/assets |

### Price re-check (2026-11-28)

- **Epidemic Sound:** third-party sources agree the entry plan is about **$9.99/month** ($107.88/year as of 2026-06), but disagree on the rest: one review lists Personal Pro $14.99 and Commercial $49.99/month (2026-06); a tracker checked 2026-10-25 says Commercial was **dropped** and the entry plan is now called **Creator**; another lists a Business Plus tier at $100/month. The table row above (Personal $9.99, Commercial $16.99, Business $30/$75) is from an earlier pass. Treat all tier names and the **apps & games** coverage as **unverified** until read on epidemicsound.com/our-plans at purchase time.
- **ElevenLabs:** commercial licence starts at **Starter (~$6/month, ~30,000 credits)**; Free has no commercial licence per the help centre. Paid SFX need no attribution.

### Composer contract checklist (music you commission)

| Clause | Why |
|---|---|
| **Buyout or licence** — which, for how long, which territories | Buyout = you own it; licence = you may use it under terms |
| **Platforms and media**: in-game (Roblox/Steam/mobile), trailers, ads, streams, soundtrack sales | Trailer and ad use are often excluded by default |
| **Content ID** — composer won't register the tracks, or will whitelist your channels | Prevents claims on your own trailer |
| **Stems and loop versions** delivered (WAV 48 kHz/24-bit) | Needed for adaptive music and edits |
| **Credit** wording and placement | Composers usually want a credit; agree it |
| **Samples used** — only royalty-free sample libraries that allow commercial music | Inherited licence problems otherwise |
| **AI use** disclosed | Free-tier AI music may not be commercial |
| **Payment milestones** and revision rounds | Avoid scope creep |

## Roblox audio rules (2026-11)

- **Import limits:** 2,000 free audio imports per 30 days for **ID-verified** creators, **100 per 30 days** unverified (older 10/month figures are out of date).
- Uploads are auto-classified as **sound effect** or **song**.
- **Public distribution:** you can distribute free sound effects **under 10 seconds** on the Creator Store if you're 13+, ID-verified and in good moderation standing. Music you upload is private to your experiences.
- **Privacy:** since the 2022 audio privacy change, audio uploaded by others is not usable in your game unless it's public or shared with you. Old audio IDs from tutorials often don't play.
- Upload formats: MP3 and OGG (WAV/FLAC support **unverified**); there is a length cap per file (**unverified**: historically 7 minutes).
- All audio is moderated; copyrighted songs get removed and can earn strikes.

## Formats, loudness and implementation

| Target | Ship as | Notes |
|---|---|---|
| Masters / source | 48 kHz 24-bit WAV | Keep in the repo (Git LFS) or a backup drive |
| Godot 4 | **OGG Vorbis** for music (streams, loops via import "Loop" flag), **WAV** for short SFX (low latency) | `AudioStreamPlayer` / `AudioStreamPlayer2D/3D`; use buses for Music/SFX/UI volume |
| Unity 6 | OGG/WAV in, Unity compresses to Vorbis/ADPCM | Short SFX: *Decompress On Load*; music: *Streaming*; use an AudioMixer with exposed volume params |
| Roblox | MP3/OGG | Use `SoundGroup`s for Music/SFX with a settings slider; preload with `ContentProvider:PreloadAsync` |
| Web / Electron | **OGG/Opus** or MP3, small files | Use Web Audio API or Howler.js; browsers block autoplay until a user gesture |
| WPF / WinUI app | WAV for UI sounds | `MediaPlayer` (WinRT) or `System.Media.SoundPlayer` (WPF, WAV only). Make sounds **opt-in or quiet**, and respect a "Sounds" toggle in settings |

**Loudness guide (rule of thumb, unverified as a standard for games):** mix music around −16 to −14 LUFS integrated for trailers/streams; keep in-game music quieter than SFX; normalise UI click sounds to peak about −12 dBFS so they don't startle. Trim silence at the start of every SFX (latency feels like lag).

### Code: a UI click with a mute setting (Godot 4, GDScript, not run)

```gdscript
extends Node
@export var click: AudioStream
var ui_player := AudioStreamPlayer.new()

func _ready() -> void:
    ui_player.bus = "UI"          # create a "UI" bus in the Audio panel
    add_child(ui_player)

func play_click() -> void:
    if Settings.ui_sounds_enabled:  # your own autoload
        ui_player.stream = click
        ui_player.pitch_scale = randf_range(0.95, 1.05)  # small variation avoids fatigue
        ui_player.play()
```

### Code: batch-normalise and convert SFX (ffmpeg)

Not run — check before use.

```powershell
# WAV masters in art-src\sounds -> peak-limited, silence-trimmed OGG in assets\sounds
New-Item -ItemType Directory -Force assets\sounds | Out-Null
Get-ChildItem art-src\sounds\*.wav | ForEach-Object {
  $out = "assets\sounds\$($_.BaseName).ogg"
  ffmpeg -y -loglevel error -i $_.FullName `
    -af "silenceremove=start_periods=1:start_threshold=-50dB,loudnorm=I=-20:TP=-3:LRA=7" `
    -ar 48000 -c:a libvorbis -q:a 5 $out
}
```

`loudnorm` targets integrated loudness, which is rough for very short clicks; for UI blips, a simple peak normalise (`-af "volume=..."` or `dynaudnorm`) may sound more consistent. Listen to every file after.

## Decision guide

| Need | Pick |
|---|---|
| UI sounds for a Windows utility or productivity app | Kenney Interface Sounds (CC0); keep them off by default or very quiet |
| Game-jam SFX in 10 minutes | jsfxr/ChipTone + Kenney |
| Realistic SFX for a 3D game | Sonniss GDC bundles (read licence) + freesound CC0 filter |
| Music for a Roblox game | Your own/commissioned tracks uploaded to Roblox, or Roblox's licensed library (in-Roblox only) |
| Music for a Steam/itch game | Commissioned buyout, itch.io game music packs with a game licence, or Kevin MacLeod with credits |
| Trailer or devlog on YouTube | YouTube Audio Library, or subscription with Content ID safelisting, or original |
| AI-generated music for a shipped game | Only on a paid tier, record date and plan, and prefer human-made for the main theme |

## Worked example — UI sounds for a screenshot tool and a Roblox SFX pack

**A. Screenshot tool (WinUI)**
1. **Need:** 4 sounds — capture taken, copied to clipboard, upload finished, error. Must be quiet and off by default.
2. **Source:** Kenney *Interface Sounds* (CC0). Licence check: Kenney's support page states CC0; the pack's `License.txt` says the same → saved to `licence-proof/kenney-interface-sounds-2026-11-28.txt`.
3. **Edit:** trim, fade 5 ms in/out, peak about −12 dBFS, then export **WAV 48 kHz 16-bit** (tiny files; WAV avoids decoder latency).
4. **Implement:** `MediaPlayer` with `Volume = 0.3`; a "Sounds" toggle in Settings, default **off**. No sound on hover.
5. **Credit:** none required; listed in `CREDITS.md` anyway.

**B. Roblox simulator SFX (coin, buy, rebirth, egg hatch ×3 rarities, error)**
1. **Sources:** Kenney *UI Audio* and *Casino Audio* (CC0) for coin/buy; Sonniss GDC 2026 bundle for the hatch whoosh (royalty-free, no credit per summaries — **open the licence PDF in the download and save it**); one freesound sparkle under **CC BY 4.0** (credit needed); rejected one freesound clip marked **CC BY-NC**.
2. **Layer** the hatch: whoosh (Sonniss) + sparkle (freesound) + pitch-up chime per rarity. A layered mix of licensed parts keeps each part's licence — the CC BY credit still applies.
3. **Convert** with the ffmpeg script above → OGG, each under 3 s.
4. **Upload** with Asphalt as the group (see [[Roblox Dev Tooling]]); 7 files count against the 2,000-per-30-days limit.
5. **Implement:** `SoundGroup` "SFX" with a settings slider; preload with `ContentProvider:PreloadAsync`.
6. **Don't** publish the Sonniss-based hatch sound as a public Creator Store SFX — that's redistributing library audio.
7. **Credit** in the in-game Credits panel and description: "Sparkle by AUTHOR (freesound, CC BY 4.0)" — replace AUTHOR with the real username.

## What great looks like (acceptance checklist)

- [ ] **Every file has a licence trail:** source URL, author, licence, download date, plan (for subscriptions), saved certificate or licence text in `licence-proof/`, and a `CREDITS.md` line.
- [ ] **No NC, ND-violating or "personal use" files** anywhere in the shipped build (search `CREDITS.md` for "NC").
- [ ] **Mix has three or more buses** (Music, SFX, UI, plus Voice if any) with player-facing sliders and a master mute; settings persist.
- [ ] **Levels are consistent:** no SFX more than ~6 dB louder than its neighbours; UI sounds quieter than gameplay; music ducks under dialogue.
- [ ] **No clicks or gaps:** 5 ms fades on SFX, sample-accurate music loops, silence trimmed from SFX starts (latency feels like lag).
- [ ] **Variation on frequent sounds:** 3–5 variants or ±5% random pitch for footsteps, hits and coins.
- [ ] **Respects the platform:** desktop app sounds off or quiet by default; mobile respects the silent switch/ringer mode; web only plays after a user gesture.
- [ ] **Accessibility:** important events have a visual cue too (captions or icons for sound-only information) — see [[Accessibility Checklist]].
- [ ] **Size budget met:** OGG/Opus for anything over ~1 s; music streamed; total audio listed in the build report.
- [ ] **Trailer music cleared** for the specific platforms (YouTube Content ID, TikTok, Steam) with proof saved.

## Audio spec sheet (targets an AI can check files against)

| Asset | Length | Format shipped | Sample rate | Channels | Loudness / peak (rule of thumb) |
|---|---|---|---|---|---|
| UI click / toggle | 30–150 ms | WAV (desktop, Godot), OGG (web, Roblox) | 44.1/48 kHz | Mono | Peak −12 to −18 dBFS |
| Success / error chime | 0.3–1.0 s | WAV/OGG | 48 kHz | Mono | Peak about −10 dBFS |
| Gameplay SFX (hit, coin, jump) | 0.1–1.5 s | WAV (Godot SFX), OGG elsewhere | 48 kHz | Mono (3D-positioned) | Peak −6 to −3 dBFS before mixing |
| Ambience loop | 30–120 s | OGG streaming | 48 kHz | Stereo | −28 to −22 LUFS |
| Music loop | 1–3 min | OGG (Vorbis q5–6) or Opus 96–128 kb/s | 48 kHz | Stereo | −18 to −14 LUFS integrated (in-game lower than trailer) |
| Trailer mix | 30–90 s | AAC in MP4 | 48 kHz | Stereo | About −16 LUFS (web/Store), −14 LUFS (YouTube normalises to about −14), true peak ≤ −1 dBTP |
| Notification sound (mobile) | ≤ 30 s (iOS limit for custom notification sounds) | CAF/AIFF/WAV (iOS), OGG/WAV in `res/raw` (Android) | 44.1/48 kHz | Mono | Peak −6 dBFS |

## Implementation snippets

### Web: Howler.js sprite with volume buses (not run — check before use)

```ts
// npm i howler ; npm i -D @types/howler
import { Howl, Howler } from "howler";

const ui = new Howl({
  src: ["/audio/ui-sprite.webm", "/audio/ui-sprite.mp3"], // Opus first, MP3 fallback
  sprite: { click: [0, 120], success: [200, 700], error: [1000, 600] },
  volume: 0.35,
});

let uiEnabled = localStorage.getItem("uiSounds") !== "off";

export function playUi(name: "click" | "success" | "error") {
  if (!uiEnabled) return;
  const id = ui.play(name);
  ui.rate(0.96 + Math.random() * 0.08, id); // tiny variation
}

export function setUiSounds(on: boolean) {
  uiEnabled = on;
  try { localStorage.setItem("uiSounds", on ? "on" : "off"); } catch { /* private mode */ }
}

export function setMasterVolume(v: number) { Howler.volume(Math.min(1, Math.max(0, v))); }
```

Build the sprite with `audiosprite` or by concatenating clips in an editor and noting offsets. Browsers block audio until the first user gesture; Howler unlocks on the first tap/click automatically.

### Unity 6: AudioMixer volume from a 0–1 slider (not run — check before use)

```csharp
using UnityEngine;
using UnityEngine.Audio;

public sealed class VolumeSettings : MonoBehaviour
{
    [SerializeField] AudioMixer mixer;          // expose "MusicVol", "SfxVol", "UiVol" params in the mixer

    public void SetVolume(string exposedParam, float linear01)
    {
        // Convert linear slider value to decibels; clamp to avoid log(0)
        float db = linear01 <= 0.0001f ? -80f : Mathf.Log10(linear01) * 20f;
        mixer.SetFloat(exposedParam, db);
        PlayerPrefs.SetFloat(exposedParam, linear01);
    }

    void Start()
    {
        foreach (var p in new[] { "MusicVol", "SfxVol", "UiVol" })
            SetVolume(p, PlayerPrefs.GetFloat(p, p == "UiVol" ? 0.6f : 0.8f));
    }
}
```

The linear-to-decibel conversion is the single most common bug in game volume sliders: setting the mixer to `slider * 80 - 80` makes the bottom half of the slider almost silent.

### Roblox: SoundGroups with saved settings (Luau, client, not run — check before use)

```lua
--!strict
local SoundService = game:GetService("SoundService")

local groups: { [string]: SoundGroup } = {}
for _, name in { "Music", "SFX", "UI" } do
	local g = SoundService:FindFirstChild(name) :: SoundGroup?
	if not g then
		g = Instance.new("SoundGroup")
		g.Name = name
		g.Parent = SoundService
	end
	groups[name] = g :: SoundGroup
end

local VolumeController = {}

function VolumeController.set(name: string, volume01: number)
	local g = groups[name]
	assert(g, `Unknown sound group {name}`)
	-- SoundGroup.Volume accepts 0–10; cap at 1 so nothing plays louder than authored. Square for perceived loudness.
	local v = math.clamp(volume01, 0, 1)
	g.Volume = v * v
end

function VolumeController.play(template: Sound, groupName: string)
	local s = template:Clone()
	s.SoundGroup = groups[groupName]
	s.PlaybackSpeed = 0.95 + math.random() * 0.1
	s.Parent = SoundService
	s:Play()
	s.Ended:Once(function()
		s:Destroy()
	end)
end

return VolumeController
```

Save the slider values with the player's data (server-side, through your data layer) so settings follow the player across devices — see [[DataStores, Session Locking and ProfileStore]] and [[Save Systems and Settings Menus]].

## Licence-proof folder (copy this layout)

```text
licence-proof/
  2026-11-28_kenney_interface-sounds_CC0.txt          # copy of License.txt from the pack
  2026-11-28_freesound_12345_user_CC-BY-4.0.png      # screenshot of the sound page incl. licence
  2026-11-30_epidemic_track-ES_xxxx_certificate.pdf  # per-track licence certificate
  2026-12-01_suno_paid-plan_ToS-snapshot.pdf         # terms as they were when generated
CREDITS.md                                           # human-readable credits, shipped
```

Screenshots/PDFs prove what the licence said on the day — licences on hosting sites can change, and creators sometimes re-license or delete files.

## AI music and SFX in 2026 — decision table

| Tool / situation | Ship in a paid game/app? | Notes |
|---|---|---|
| Suno, paid plan active when generated | Yes, commercial use granted; ownership wording is weaker than before | Keep plan + date; Suno's licensed models replace current ones in 2026 — re-read terms |
| Suno, free plan | No | Not monetisable; no downloads |
| Udio, after 2025-10 | Generally no (downloads disabled) | Check current terms; older downloads keep the terms they had |
| ElevenLabs SFX / Music, paid plan | Yes per paid-plan terms, no attribution | Free tier: conflicting pages — avoid |
| Stable Audio (Stability AI), paid licence | Yes per licence tier (**unverified** 2026 terms) | Read the licence for revenue thresholds |
| Any AI tool, Content ID | Risky | AI tracks can resemble existing works and get matched; avoid for trailers or keep proof |
| Steam | Allowed with **AI disclosure** in the content survey | See [[AI Tools for Devs & Artists]] |
| Roblox | Allowed if the upload passes moderation and you have the rights | Copyright claims still apply |

## Second worked example — notification and celebration sounds for a habit-tracker mobile app (Expo)

1. **Need:** a reminder notification sound, a "habit done" tick, a streak-milestone fanfare (3 s), all optional.
2. **Sources:** tick and fanfare designed from Kenney *Interface Sounds* (CC0) layered in Audacity; notification sound recorded from a kalimba (own recording). `CREDITS.md` and `licence-proof/` updated.
3. **Specs:** notification sound ≤ 30 s (iOS limit), exported as `.wav` for both platforms (Expo's notification plugin copies files into the native projects; **unverified** current config key — check `expo-notifications` docs); in-app sounds as `.m4a`/AAC for small size.
4. **Implementation:** `expo-audio` (successor to `expo-av` audio) to play the tick with `playsInSilentMode: false` so it respects the ringer switch; haptic `Haptics.notificationAsync(Success)` alongside — haptics often replace sound entirely.
5. **Settings:** "Sounds" and "Haptics" toggles, both on by default for the tick, sound off by default for any repeating reminder.
6. **Accessibility:** the milestone also shows a confetti animation and text, so deaf and muted users get the same reward ([[Mobile Accessibility and Localisation for Expo and Flutter]]).
7. **Store listing:** no audio rules for screenshots, but the App Store preview video uses the fanfare (own work — no Content ID risk).

## Common AI mistakes with audio

| Mistake | Fix |
|---|---|
| Recommending freesound without the licence filter | Filter CC0 (or CC BY with credits) before download |
| Calling "royalty-free" "copyright-free" | Royalty-free is a licence with conditions; keep the proof |
| Old Roblox audio IDs from tutorials | They're private since 2022; upload your own or use the licensed library |
| Using `AudioSource.volume = slider` in Unity for perceived loudness | Convert linear to dB for mixer params |
| Autoplaying music on a web page | Wait for a user gesture; default muted |
| Telling users AI music is "owned" by them on any plan | Check the tool's current ownership vs licence wording |
| One huge WAV for all music in a mobile game | OGG/AAC streaming; WAV only for short latency-critical SFX |
| No mute for UI sounds in a desktop utility | Off by default, toggle in Settings |

## Pitfalls
- **NC sounds hidden in a freesound pack.** Use the licence filter *before* downloading; freesound keeps the licence on each sound's page.
- **Content ID on "royalty-free" music.** Licence ≠ clearance. Keep certificates; prefer safelisted sources for trailers.
- **Commissioned tracks registered to Content ID by the composer**, then claiming your own trailer. Put a clause in the contract.
- **Cancelled subscription, new update.** Many subscriptions cover content *published while subscribed*; adding the track to a new build or trailer after cancelling may not be covered.
- **Roblox licensed music in a trailer** posted outside Roblox.
- **Using a famous song "just for the lobby"** on Roblox — removed by moderation, possible strike.
- **Loud, sharp UI sounds** in a desktop app — users uninstall. Default off or −20 dB, no sound on every hover.
- **Not looping cleanly:** music with a gap at loop point. Set loop points in the engine or export a seamless loop.
- **Forgetting audio credits** in the credits screen (CC BY music needs: title, artist, licence, link).
- **Publishing library-derived SFX publicly on the Creator Store** — redistribution of Sonniss/Fab/Unity audio as standalone files.
- **Assuming a music subscription's entry tier covers product ads** — entry tiers are often for your own channels only.

## FAQ

**Can I use Kenney sounds in a paid app without credit?** Yes. They're CC0.

**Is Pixabay music safe for my YouTube trailer?** The licence allows it, but some tracks still trigger Content ID claims. Keep the licence certificate to dispute, or use a safelisted or original track.

**Can I use Roblox's licensed music in my game's YouTube trailer?** No. It's licensed for use inside Roblox experiences only (**unverified** per track, so assume not).

**Do Sonniss GDC sounds need credit?** Summaries say no, and commercial use is allowed; the binding text is the licence PDF inside each year's download — read and keep it.

**Can I sell a game using Suno music?** Only songs made while on a paid Suno plan; free-tier songs are non-commercial (and since the 2025-11 Warner settlement free users can't download at all). Suno's revised terms describe a commercial-use grant rather than ownership. Record the plan, date and a terms snapshot.

**Can I still use Udio for game music?** Since the 2025-10 UMG settlement Udio disabled downloads while moving to a licensed platform. Older downloads keep the terms they were made under; new output should be treated as not shippable unless the current terms allow it.

**How many variants does a frequent sound need?** Three to five for footsteps, impacts and coin pickups, plus ±5% random pitch. One identical sound repeated hundreds of times is the fastest way to make a game feel cheap.

**What volume slider maths should I use?** Perceived loudness is logarithmic: map a 0–1 slider to decibels (`20 × log10(v)`) for mixers, or square the value (`v²`) for engines that take linear gain.

**What format should I upload to Roblox?** MP3 or OGG, trimmed, with no silence at the start; keep WAV masters locally.

**How loud should UI sounds be in a desktop app?** Quiet and optional: peak around −12 dBFS in the file, played at low volume, off by default.

**Does Epidemic Sound cover games?** Only some tiers mention apps & games, and the 2026 plan names changed; check the current plan page before relying on it.

## Unverified / changes fast
- Sonniss 2026 bundle licence text; Zapsplat Gold price; Artlist/Soundstripe prices.
- Epidemic Sound tier names and which tiers include apps & games (official comparison table is hard to read).
- YouTube Audio Library use outside YouTube.
- Roblox upload formats/length cap and current licensed-music partners.
- ElevenLabs free-tier commercial terms (two official pages disagree).
- Suno post-settlement ownership wording (from secondary reports of Suno's policy, 2025-11) and the 2026 licensed-model switch; Udio's late-2026 status.
- Stable Audio licence tiers; Expo notification sound config key; iOS 30 s notification-sound limit (long-standing, not re-checked).

## Real-world references
- [[Talks, Courses and Channels Worth Your Time]] — game-audio talks and channels.
- [[Platform Policies and Guidelines Directory]] — Roblox audio and copyright policies, YouTube Content ID.
- [[Gaming and Social App Teardowns]] — how shipped games use sound for feedback.
- Roblox audio assets docs: https://create.roblox.com/docs/en-us/audio/assets
- freesound FAQ (licences per sound): https://freesound.org/help/faq
- Sonniss GDC bundle page: https://sonniss.com/gameaudiogdc
- Epidemic Sound plans: https://www.epidemicsound.com/our-plans
- Kenney audio packs: https://kenney.nl/assets/category:Audio

## Sources
- Epidemic Sound 2026 price and plan-name conflicts (re-checked via search 2026-11-28): https://www.creatorstackclub.com/software/epidemic-sound , https://lesfm.net/blog/epidemic-sound-pricing
- ElevenLabs Starter commercial licence (re-checked via search 2026-11-28): https://elevenlabs.io/pricing/api
- Sonniss GDC 2026 bundle (347+ files, 7.47 GB, royalty-free): https://bedroomproducersblog.com/2026/03/16/sonniss-gdc-2026-bundle/ , https://rekkerd.org/sonniss-releases-gdc-2026-game-audio-bundle/ , https://licenseorg.com/guide/music-audio/sonniss (2026-11)
- Pixabay licence and Content ID warning: https://pixabay.com/service/faq/ , https://pixabay.com/ko/blog/posts/intellectual-property-explained-441/ (2026-11)
- YouTube Audio Library as copyright-safe option: https://vidiq.com/blog/post/royalty-free-music-youtube-audio-library/ (2026-11)
- Epidemic Sound plans (Personal $9.99, Commercial $16.99 annual; Business $30/$75; apps & games): https://www.epidemicsound.com/our-plans , https://www.epidemicsound.com/our-plans/business-plan/ , https://www.epidemicsound.com/personal-subscription/ (2026-11)
- Roblox audio assets (2,000/100 per 30 days, SFX vs song): https://create.roblox.com/docs/en-us/audio/assets (2026-11)
- Roblox public SFX distribution (<10 s, 13+, ID-verified): https://devforum.roblox.com/t/public-sound-effects-upload-are-now-available-for-creators/2980704 (2026-11)
- freesound licences: https://freesound.org/help/faq
- ElevenLabs: https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform , https://elevenlabs.io/sound-effects/commercial
- Suno: https://help.suno.com/en/articles/2416769 , https://about.suno.com/blog/suno-updates-tos
- Free audio roundup 2026: https://app.cinevva.com/guides/free-sound-effects-music (2026-11)
- Kenney, Zapsplat, incompetech, sfxr tools: from knowledge, not re-checked 2026-11
- Suno–Warner Music settlement and changed terms (paid plan for downloads, free songs non-commercial, ownership wording), searched 2026-12-01: https://www.rollingstone.com/music/music-features/suno-warner-music-group-AI-music-settlement-lawsuit-1235472868/ , https://www.musicinafrica.net/magazine/suno-adjusts-ai-music-ownership-terms-after-warner-music-partnership , https://news.bloomberglaw.com/ip-law/warner-music-settles-lawsuit-with-ai-music-startup-suno
- Udio–UMG settlement, downloads disabled, 48-hour window, searched 2026-12-01: https://www.bloomberg.com/news/articles/2025-10-30/ai-firm-udio-angers-users-with-universal-deal-restricting-songs , https://www.digitalmusicnews.com/2025/10/31/udio-umg-deal-downloads-resumed-48-hours/
- Howler.js: https://howlerjs.com ; Unity AudioMixer exposed parameters: https://docs.unity3d.com/Manual/AudioMixer.html (from knowledge, 2026-12)

## Related
- [[Audio in Games]] · [[Game Feel and Juice]] · [[Hotkeys, Audio, Input and RGB]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Free Game Assets & Licences]] · [[AI Tools for Devs & Artists]] · [[Voice-Over and TTS Licensing]]
- [[Marketing an Indie Game]] · [[Mockup, Screenshot and Trailer Tools]] · [[Tools & Assets MOC]]
