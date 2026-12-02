---
created: 2026-11-28
updated: 2026-11-28
verified: 2026-11-28
tags: [roblox, audio, sound, music, licensing]
source: claude-chat
cssclasses: [sec-roblox]
type: guide
summary: "Sound on Roblox in 2026: the classic Sound/SoundGroup model vs the wire-based audio API (AudioPlayer, AudioEmitter, AudioListener, AudioDeviceOutput, Wire, effects), mixing with groups and buses, upload limits and asset privacy, what music you may use, and strict-Luau code for a music system, 3D emitters and server-triggered SFX."
use-when: ["adding music, ambience or sound effects to a Roblox game", "choosing between Sound objects and the new audio API", "building a music player with volume settings", "fixing sounds that don't play for other players or are private", "checking whether a song is allowed in a Roblox game"]
stack: [roblox, luau]
level: intermediate
---

# Audio and Sound Design on Roblox

> [!summary] TL;DR
> - Two systems exist. **`Sound` + `SoundGroup`** is simple and fine for most games. The **audio API** (`AudioPlayer` → `Wire` → `AudioEmitter`/`AudioDeviceOutput`, heard by an `AudioListener`) is a node graph with real effects chains, voice processing, text-to-speech and analysis.
> - Play **UI and personal SFX on the client**; play **world SFX on the server** only when everyone must hear them (or tell clients to play them via a remote to save replication).
> - Group everything into buses (Music, SFX, UI, Ambience) and expose per-bus volume sliders saved in the player's settings.
> - Uploads: under **20 MB and 7 minutes**, `.mp3/.ogg/.wav/.flac`, ≤48 kHz; **2,000 per 30 days** for ID-verified accounts, 100 for unverified (docs checked 2026-11-28). New audio is **private**: only you and experiences you grant can use it.
> - Only use audio you have rights to. The **Creator Store** has 100,000+ free sounds and tracks from Roblox's partners. Commercial songs you don't own will be taken down and can strike your account.

## Use this note when
- You're adding any sound to a Roblox game, or building a settings screen with volume.
- Sounds play in Studio but not live (privacy), or other players can't hear them (client vs server).
- You want voice effects, a radio, text-to-speech NPCs or a reactive visualiser.
- Read instead: [[Audio in Games]] for general game audio design; [[Sound Effects and Music Sources and Licences]] for where to get sounds and licence terms; [[Game Feel and Juice]] for using sound as feedback.

## System 1: Sound and SoundGroup

| Object | Purpose | Key properties |
|---|---|---|
| `Sound` | One audio asset | `SoundId`, `Volume` (0–10, default 0.5), `PlaybackSpeed`, `Looped`, `TimePosition`, `IsLoaded`, `RollOffMode`, `RollOffMinDistance`, `RollOffMaxDistance`, `SoundGroup`, `PlayOnRemove` |
| `SoundGroup` | Mixer bus | `Volume`; can nest; effects placed under it apply to all members |
| Effects | Under a `Sound` or `SoundGroup` | `EqualizerSoundEffect`, `ReverbSoundEffect`, `CompressorSoundEffect`, `ChorusSoundEffect`, `DistortionSoundEffect`, `EchoSoundEffect`, `FlangeSoundEffect`, `PitchShiftSoundEffect`, `TremoloSoundEffect` |
| `SoundService` | Global settings | `AmbientReverb`, `DistanceFactor`, `RolloffScale`, `DopplerScale`, `RespectFilteringEnabled` |

Position rules: a `Sound` parented to a `BasePart` or `Attachment` is **3D** (rolls off with distance). Parented to `SoundService`, `Workspace` or a GUI it plays **2D** for everyone who hears it.

Replication rules:
- `Sound:Play()` from a **server** script: plays for everyone (if `SoundService.RespectFilteringEnabled = true`, clients cannot start sounds for others).
- `Sound:Play()` from a **LocalScript**: only that player hears it. Use for UI clicks, footsteps of the local player, music.
- `SoundService:PlayLocalSound(sound)` plays a sound once locally without parenting.

## System 2: the audio API (wire graph)

The audio API treats audio as a graph: **producers** → (effects) → **consumers**, connected with `Wire`s.

| Class | Role | Key members |
|---|---|---|
| `AudioPlayer` | Producer: plays an asset | `Asset` (asset ID string), `Looping`, `Volume`, `PlaybackSpeed`, `TimePosition`, `IsReady`, `Play()`, `Stop()`, `Ended` |
| `AudioDeviceInput` | Producer: a player's microphone (voice) | `Player`, `Muted`, `AccessType`, `GetConnectedWires` |
| `AudioTextToSpeech` | Producer: speech from text | `Text` (300-char limit per request), `VoiceId`, `Volume`, `AutoLocalize` |
| Effects | Processors | `AudioEqualizer`, `AudioReverb`, `AudioCompressor`, `AudioFader`, `AudioEcho`, `AudioChorus`, `AudioFlanger`, `AudioDistortion`, `AudioPitchShifter`, `AudioFilter`, `AudioLimiter` (names per class reference; some newer ones **unverified**) |
| `AudioAnalyzer` | Consumer: read loudness/spectrum | `RmsLevel`, `PeakLevel`, `GetSpectrum()` — drive visualisers or "noise attracts monsters" |
| `AudioEmitter` | Consumer: a 3D speaker at its parent's position | `DistanceAttenuation` (curve), `AudioInteractionGroup`, `SetDistanceAttenuation` |
| `AudioListener` | Producer: a 3D microphone that hears emitters | Created from `SoundService.ListenerLocation` (`Default`, `None`, `Character`, `Camera`) or by script |
| `AudioDeviceOutput` | Consumer: the player's speakers/headphones | `Player` (nil = everyone locally) |
| `AudioSpeechToText` | Consumer: speech → text | Needs `VoiceChatService.UseAudioApi = Enabled` |
| `Wire` | Connection | `SourceInstance`, `TargetInstance` (plus pin names on multi-pin nodes) |

Wiring patterns:
- **2D music:** `AudioPlayer` → `Wire` → `AudioDeviceOutput`.
- **3D sound:** `AudioPlayer` → `Wire` → `AudioEmitter` (in a part); separately `AudioListener` → `Wire` → `AudioDeviceOutput`. Setting `ListenerLocation` to `Character` or `Camera` makes the engine create the listener and output for you.
- **Effect chain:** `AudioPlayer` → `AudioEqualizer` → `AudioReverb` → output. Each arrow is a `Wire`.
- **Voice FX:** `AudioDeviceInput` (player's mic) → `AudioPitchShifter` → `AudioEmitter` on their head. Turn off `VoiceChatService.EnableDefaultVoice` if you build your own voice graph.

`DistanceAttenuation` is a curve of distance → volume. Example from the docs: half volume at 50 studs, silent at 70. Use short curves for footsteps (≈ 40 studs) and long ones for explosions (≈ 300 studs).

### Which system?

| If… | Use |
|---|---|
| UI clicks, simple music, a few world sounds | `Sound` + `SoundGroup` |
| You need custom voice chat effects, radios, walkie-talkies, proximity voice | Audio API (`AudioDeviceInput`) |
| You need text-to-speech NPCs | Audio API (`AudioTextToSpeech`) |
| Gameplay reacts to loudness (stealth, rhythm, visualiser) | Audio API (`AudioAnalyzer`) |
| You want per-listener filtering (muffled through walls, underwater) | Audio API (separate listeners/effects) |
| Huge existing game using `Sound` | Keep it; migrate only where the API adds something |

## Mixing and design

| Bus | Typical level | Notes |
|---|---|---|
| Master | 1.0 | Player slider |
| Music | 0.3–0.5 | Duck by ~40% during dialogue or boss intros |
| SFX | 0.6–0.8 | Most gameplay sounds |
| UI | 0.4–0.6 | Short, dry, no reverb |
| Ambience | 0.2–0.4 | Loops per zone; crossfade on zone change |
| Voice/TTS | 0.8–1.0 | Highest priority; others duck |

Design rules:
- Every repeated sound (hits, coins, footsteps) needs **3–5 variants** or random `PlaybackSpeed` 0.9–1.1, or it gets tiring fast.
- Rewards deserve rising pitch on combos (coin pickup streaks) — see [[Game Feel and Juice]].
- Keep music loops seamless; fade in/out over 1–2 s with `TweenService` on `Volume`.
- Cap simultaneous sounds: pool `Sound` instances; don't create a new `Sound` per bullet.
- Mobile players often play muted; never put critical information only in audio. Pair sounds with visuals.

## Uploading, privacy and licensing

| Rule | Value (docs, checked 2026-11-28) |
|---|---|
| File size | Under 20 MB |
| Length | Under 7 minutes |
| Formats | `.mp3`, `.ogg`, `.wav`, `.flac`; single track; ≤ 48 kHz; mono/stereo/surround |
| Upload quota | 2,000 free per 30 days (ID-verified); 100 per 30 days (unverified) |
| Privacy | New audio is private; usable by you and experiences/friends you grant permission |
| Moderation | Must pass moderation (and copyright checks for songs) before use |
| Songs on the game page | Only "songs" that pass extra checks, from ID-verified uploaders who accepted the Audio Terms |

Asset privacy in practice:
- If a sound plays in Studio but **not** in the live game, the asset probably isn't permitted for that universe. Open the asset in Creator Hub → Permissions → add the experience.
- Group games: upload audio **to the group**, or grant the group's experience access; personal uploads don't carry over automatically.
- Free Creator Store audio made by Roblox and partners is usable in any experience.

Licensing:
- You must hold the rights. "I found it on YouTube" is not a licence. Copyrighted music gets removed and can lead to account moderation.
- Royalty-free libraries (see [[Sound Effects and Music Sources and Licences]]) are usually fine if the licence allows games and doesn't forbid redistribution in an engine; check each licence.
- Roblox's partner catalogue in the Creator Store is the safest source for music (the docs say 100,000+ free sounds and tracks; partner names like APM Music and Monstercat are from older announcements — **unverified** for 2026).
- Music distributed by artists through Roblox's distribution partnerships (DistroKid was announced in 2024) can appear in the Creator Store — **unverified** current status.

## Code

Server: trigger world sounds by telling nearby clients (cheaper and controllable), and keep a pooled server sound only where everyone must hear it.

Not run — check before use.

```lua
--!strict
-- ReplicatedStorage/Shared/SoundIds.luau
export type SoundKey = "Coin" | "Hit" | "Explosion" | "Click"
local SoundIds: { [SoundKey]: { id: string, range: number, variants: number } } = {
	Coin = { id = "rbxassetid://0", range = 40, variants = 1 },
	Hit = { id = "rbxassetid://0", range = 60, variants = 1 },
	Explosion = { id = "rbxassetid://0", range = 300, variants = 1 },
	Click = { id = "rbxassetid://0", range = 0, variants = 1 },
}
return SoundIds
```

Not run — check before use.

```lua
--!strict
-- ServerScriptService/SfxService.luau  (require from your server code)
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundIds = require(ReplicatedStorage.Shared.SoundIds)
type SoundKey = SoundIds.SoundKey

local remote = Instance.new("UnreliableRemoteEvent") -- cosmetic: OK to drop
remote.Name = "PlaySfx"
remote.Parent = ReplicatedStorage

local SfxService = {}

-- Server decides what happened; clients only play the sound.
function SfxService.playAt(key: SoundKey, position: Vector3)
	local info = SoundIds[key]
	local rangeSq = (info.range * 1.2) ^ 2
	for _, player in Players:GetPlayers() do
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root and (root.Position - position).Magnitude ^ 2 <= rangeSq then
			remote:FireClient(player, key, position)
		end
	end
end

return SfxService
```

Client: buses with the audio API, pooled 3D emitters, a music player with crossfade and saved volume.

Not run — check before use.

```lua
--!strict
-- StarterPlayerScripts/AudioClient.client.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local SoundIds = require(ReplicatedStorage.Shared.SoundIds)

-- One output; each bus is an AudioFader wired into it.
local output = Instance.new("AudioDeviceOutput")
output.Parent = SoundService

local function wire(source: Instance, target: Instance): Wire
	local w = Instance.new("Wire")
	w.SourceInstance = source
	w.TargetInstance = target
	w.Parent = target
	return w
end

local function makeBus(name: string, volume: number): AudioFader
	local fader = Instance.new("AudioFader")
	fader.Name = name
	fader.Volume = volume
	fader.Parent = SoundService
	wire(fader, output)
	return fader
end

local buses = {
	Music = makeBus("MusicBus", 0.4),
	Sfx = makeBus("SfxBus", 0.7),
	Ui = makeBus("UiBus", 0.5),
}

-- 3D: the engine-created listener (ListenerLocation = Camera/Character) feeds its own output,
-- so route world SFX through a listener we own instead.
SoundService.ListenerLocation = Enum.ListenerLocation.None
local listener = Instance.new("AudioListener")
listener.Parent = workspace.CurrentCamera
wire(listener, buses.Sfx)

-- Pool of emitters for world SFX.
local POOL_SIZE = 12
type Voice = { part: Part, player: AudioPlayer }
local pool: { Voice } = {}
local nextVoice = 1
for i = 1, POOL_SIZE do
	local part = Instance.new("Part")
	part.Anchored, part.CanCollide, part.CanQuery, part.CanTouch = true, false, false, false
	part.Transparency = 1
	part.Size = Vector3.one
	part.Parent = workspace.CurrentCamera
	local emitter = Instance.new("AudioEmitter")
	emitter.Parent = part
	local player = Instance.new("AudioPlayer")
	player.Parent = part
	wire(player, emitter)
	pool[i] = { part = part, player = player }
end

local function playWorld(key: SoundIds.SoundKey, position: Vector3)
	local info = SoundIds[key]
	local voice = pool[nextVoice]
	nextVoice = nextVoice % POOL_SIZE + 1
	voice.player:Stop()
	voice.part.Position = position
	voice.player.Asset = info.id
	voice.player.PlaybackSpeed = 0.92 + math.random() * 0.16 -- variation
	voice.player:Play()
end

local remote = ReplicatedStorage:WaitForChild("PlaySfx") :: UnreliableRemoteEvent
remote.OnClientEvent:Connect(function(key: unknown, position: unknown)
	if typeof(key) ~= "string" or typeof(position) ~= "Vector3" then return end
	if SoundIds[key :: SoundIds.SoundKey] == nil then return end
	playWorld(key :: SoundIds.SoundKey, position)
end)

-- Music with crossfade.
local musicA = Instance.new("AudioPlayer")
local musicB = Instance.new("AudioPlayer")
for _, p in { musicA, musicB } do
	p.Looping = true
	p.Volume = 0
	p.Parent = SoundService
	wire(p, buses.Music)
end
local current = musicA

local function playMusic(assetId: string)
	local nextPlayer = if current == musicA then musicB else musicA
	nextPlayer.Asset = assetId
	nextPlayer.Volume = 0
	nextPlayer:Play()
	local info = TweenInfo.new(1.5)
	TweenService:Create(nextPlayer, info, { Volume = 1 }):Play()
	local old = current
	local fadeOut = TweenService:Create(old, info, { Volume = 0 })
	fadeOut.Completed:Once(function() old:Stop() end)
	fadeOut:Play()
	current = nextPlayer
end

-- Called by your settings UI; persist the values in the player's server-side settings.
local function setBusVolume(bus: "Music" | "Sfx" | "Ui", value: number)
	buses[bus].Volume = math.clamp(value, 0, 1)
end

return { playMusic = playMusic, setBusVolume = setBusVolume }
```

## Checklist
- [ ] Every asset is owned by you/your group or from the Creator Store, and permitted for this universe.
- [ ] Buses for Music, SFX, UI, Ambience with saved volume sliders.
- [ ] UI and local-player sounds play on the client.
- [ ] World SFX are triggered by the server's decision, played by clients in range.
- [ ] Remote payloads for SFX validated on the client too (key whitelist, type check).
- [ ] Repeated sounds have variants or pitch randomisation; sounds pooled.
- [ ] Critical cues also shown visually (many mobile players are muted).
- [ ] Tested in a live server, not just Studio (privacy issues only show live).

## Audio API status and newer features (as of 2026-11)

| Date | Change | Source |
|---|---|---|
| 2022-03 | **Audio privacy update**: audio uploaded by users longer than 6 seconds became private to the uploader; existing long user audio was made private in bulk. Short sound effects (≤ 6 s) stayed public; Roblox and partner audio stayed public. This is why many old games went silent | DevForum 2022 announcement (from knowledge) |
| 2024-02-28 | **New Audio API beta** (`AudioPlayer`, `AudioEmitter`, `AudioListener`, `Wire`, effects) | DevForum "New Audio API [Beta]" thread 2848873 |
| 2024 (late) | **Directional audio** (angle-based attenuation on emitters/listeners), **`AudioLimiter`** and more | DevForum "New Audio API Features: Directional Audio, AudioLimiter and More" (3282100) |
| 2026-01-29 | **Acoustic Simulation (Studio beta)**: 3D audio from the wire API is muffled by structures and reflects off parts and terrain without scripting. Works in Studio only, not published places | DevForum "[Studio Beta] Acoustic Simulation" (3634265) |
| 2026-10 | `AudioEmitter` reference: takes input from one or more Wires and broadcasts from its parent's position; if the parent is **not an `Attachment`, `Camera` or `PVInstance`**, it is effectively silent | Creator Hub class page (search snippet, checked 2026-11-28) |

Whether the audio API has formally left beta is **unverified** — it ships in live games and is documented as a normal feature, but check the docs banner before relying on beta-only behaviour.

### Practical details of the wire API
- An `AudioPlayer` doesn't make sound on its own; nothing is heard until a `Wire` connects it (directly or through effects) to an `AudioDeviceOutput` or an `AudioEmitter` that an `AudioListener` hears.
- A node can have many input and output wires; wires **sum** at the target. One `AudioFader` bus can therefore collect every SFX player.
- `AudioPlayer.IsReady` turns true after the asset loads. Set `Asset` early (on join) for sounds you'll need instantly, such as the hatch reveal, then `Play()` is immediate.
- Multi-pin nodes (e.g. `AudioCompressor` sidechain) use `Wire.SourceName`/`TargetName` to pick pins — **unverified** exact pin names; check the class page.
- Effects only work in the wire graph; the classic `*SoundEffect` instances only work under `Sound`/`SoundGroup`. Don't mix them in one chain.
- `AudioAnalyzer` must be wired from the signal you want to measure; its values are only meaningful on the client that is producing that audio.
- Audio objects created on the server replicate like other instances, but sound is produced on each client. Server-created graphs therefore play for everyone (each client renders them), which is how you make a shared radio.

### Classic Sound details people miss
- `Sound.PlaybackRegion` / `LoopRegion` (with `PlaybackRegionsEnabled`) play or loop only part of a file — one upload can hold several SFX.
- `Sound.PlaybackLoudness` (client only) gives a loudness value for simple visualisers without the audio API.
- `ContentProvider:PreloadAsync({ sound })` on the client avoids the first-play delay.
- `SoundService.RespectFilteringEnabled = true` should stay on — otherwise exploiters can play sounds for everyone.
- `Sound.Volume` goes up to 10 but anything above 1–2 clips; turn the bus down instead.

## Worked example

Give the egg hatch in [[Game Loop Build Walkthrough - Strict Server-Authoritative Simulator]] proper sound: a drumroll that rises in pitch while the egg shakes, a rarity-specific reveal sting, a server-wide fanfare for very rare pets, and per-bus volume settings saved in the ProfileStore profile. The server decides the result and the cue; clients only play sounds.

### Step 1 — Sound table and rarity cues

Not run — check before use.

```lua
--!strict
-- shared/HatchAudio.luau (public)
export type Rarity = "Common" | "Rare" | "Legendary"

local HatchAudio = {
	Drumroll = "rbxassetid://0", -- replace with your Creator Store / own uploads
	Reveal = {
		Common = "rbxassetid://0",
		Rare = "rbxassetid://0",
		Legendary = "rbxassetid://0",
	} :: { [Rarity]: string },
	GlobalFanfare = "rbxassetid://0",
	RevealDelay = 1.6, -- seconds of drumroll before the reveal
}

-- Rarity from the pet's weight in its egg (server and client agree)
function HatchAudio.rarityFor(weight: number): Rarity
	if weight <= 1 then
		return "Legendary"
	elseif weight <= 10 then
		return "Rare"
	end
	return "Common"
end

return HatchAudio
```

### Step 2 — Saved volume settings with a validated remote

Add `Settings = { Music = 0.4, Sfx = 0.7, Ui = 0.5 }` to the profile template (bump `Version`). The client sends `(bus, value)`; the server checks the bus name, rejects NaN/inf, clamps 0–1, and rate-limits because sliders fire a lot.

Not run — check before use.

```lua
--!strict
-- server/Services/SettingsService.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Shared = ReplicatedStorage.Shared
local Remotes = require(Shared.Net.Remotes)
local Guard = require(Shared.Net.Guard)
local RateLimit = require(Shared.Net.RateLimit)
local PlayerData = require(script.Parent.PlayerDataService)

local BUSES = { Music = true, Sfx = true, Ui = true }

local SettingsService = {}

function SettingsService:Start()
	local setVolume = Remotes.event("SetVolume")
	local limiter = RateLimit.new(4, 10) -- sliders: allow bursts, then throttle
	local checkBus = Guard.oneOf(BUSES)
	local checkValue = Guard.number(0, 1) -- NaN and inf fail here

	setVolume.OnServerEvent:Connect(function(player: Player, rawBus: unknown, rawValue: unknown)
		if not limiter.allow(player) then
			return
		end
		local okB, bus = checkBus(rawBus)
		local okV, value = checkValue(rawValue)
		local data = PlayerData.get(player) :: any
		if not okB or not okV or bus == nil or value == nil or not data then
			return
		end
		-- Round to 2 decimals so the profile doesn't store float noise
		data.Settings[bus :: string] = math.round((value :: number) * 100) / 100
		PlayerData.changed(player, "Settings")
	end)
end

return SettingsService
```

The client applies slider changes locally at once (to its `AudioFader` buses from the Code section) and sends `SetVolume` only on slider release, so the rate limit is rarely hit. On join, the snapshot includes `Settings` and the client sets the bus volumes from it.

### Step 3 — Server sends the hatch cue

In `EggService`, after the server has rolled the pet and saved it, tell the hatching player (reliable — they must see their result) and nearby players (unreliable — cosmetic). For a Legendary, every player in the server gets the fanfare cue.

Not run — check before use.

```lua
--!strict
-- server/Services/EggService.luau (additions inside the Hatch handler, after the pet is stored)
local HatchAudio = require(ReplicatedStorage.Shared.HatchAudio)
local hatchCue = Remotes.unreliable("HatchCue")    -- nearby players, cosmetic
local fanfare = Remotes.event("GlobalFanfare")     -- rare event, reliable

local function weightOf(egg: Types.EggDef, petId: string): number
	for _, entry in egg.odds do
		if entry.petId == petId then
			return entry.weight
		end
	end
	return 100
end

-- ...inside the handler, with `egg`, `petId`, `uuid` and the player's root known:
local rarity = HatchAudio.rarityFor(weightOf(egg, petId))
result:FireClient(player, uuid, petId, rarity) -- the existing HatchResult remote, now with rarity
local origin = root.Position
for _, other in Players:GetPlayers() do
	if other ~= player then
		local c = other.Character
		local r = c and c:FindFirstChild("HumanoidRootPart")
		if r and r:IsA("BasePart") and (r.Position - origin).Magnitude < 80 then
			hatchCue:FireClient(other, origin, rarity)
		end
	end
end
if rarity == "Legendary" then
	fanfare:FireAllClients(player.DisplayName, petId)
end
```

Nothing here trusts the client: rarity comes from the server's own roll and config.

### Step 4 — Client hatch sequence with the wire API

Drumroll through an `AudioPitchShifter` that rises during the shake, then the reveal sting. An `AudioAnalyzer` on the SFX bus drives the egg's scale pulse so the animation "hits" with the sound.

Not run — check before use.

```lua
--!strict
-- client/Controllers/HatchAudioController.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")

local HatchAudio = require(ReplicatedStorage.Shared.HatchAudio)

local function wire(source: Instance, target: Instance)
	local w = Instance.new("Wire")
	w.SourceInstance = source
	w.TargetInstance = target
	w.Parent = target
end

-- Reuse the SFX bus from AudioClient (named "SfxBus" under SoundService)
local sfxBus = SoundService:WaitForChild("SfxBus") :: AudioFader

local drum = Instance.new("AudioPlayer")
drum.Asset = HatchAudio.Drumroll -- set early so IsReady is true by the first hatch
drum.Parent = SoundService
local shifter = Instance.new("AudioPitchShifter")
shifter.Parent = SoundService
wire(drum, shifter)
wire(shifter, sfxBus)

local reveal = Instance.new("AudioPlayer")
reveal.Parent = SoundService
wire(reveal, sfxBus)

local analyzer = Instance.new("AudioAnalyzer")
analyzer.Parent = SoundService
wire(sfxBus, analyzer) -- measure what the player hears on the SFX bus

local HatchAudioController = {}

-- eggModel: the client-side egg shown in the hatch UI/viewport
function HatchAudioController.play(eggModel: Model, rarity: HatchAudio.Rarity)
	shifter.Pitch = 1
	drum.TimePosition = 0
	drum:Play()
	TweenService:Create(shifter, TweenInfo.new(HatchAudio.RevealDelay, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Pitch = 1.5 }):Play()

	local baseScale = eggModel:GetScale()
	local pulse = RunService.RenderStepped:Connect(function()
		eggModel:ScaleTo(baseScale * (1 + math.clamp(analyzer.RmsLevel, 0, 0.5) * 0.3))
	end)

	task.delay(HatchAudio.RevealDelay, function()
		drum:Stop()
		reveal.Asset = HatchAudio.Reveal[rarity]
		reveal:Play()
		task.delay(0.5, function()
			pulse:Disconnect()
			if eggModel.Parent then
				eggModel:ScaleTo(baseScale)
			end
		end)
	end)
end

return HatchAudioController
```

Hook it up: on `HatchResult`, validate `rarity` is one of the three strings before calling `play`; on `HatchCue`, play a quieter 3D version through the pooled emitters at `origin`; on `GlobalFanfare`, play the fanfare on the UI bus and show a toast with the player's display name.

### Step 5 — Duck music during the reveal
Tween the Music bus `AudioFader.Volume` to 40% of its setting for 2 s when the drumroll starts and back afterwards. Use the player's saved setting as the base so ducking never raises volume above what they chose.

### Step 6 — Test
Live server (privacy problems only show there), two accounts: hatch with both nearby (both hear it), hatch far apart (only the hatcher), force a Legendary in a test build (everyone hears the fanfare), drag the music slider quickly (no rate-limit kicks, setting saved after rejoin). Try with the device muted to check the visuals still tell the story.

## Pitfalls
- **Private audio.** Plays for you in Studio, silent for players. Grant the universe permission or re-upload to the group.
- **New `Sound` per event.** Thousands of instances leak memory; pool them.
- **Server-playing every SFX.** Floods replication and plays sounds for players miles away. Send a cue to nearby clients.
- **Mixing systems by accident.** `Sound` volumes and audio API faders are separate; a slider on `SoundGroup` won't touch `AudioPlayer`s.
- **Overriding voice chat without care.** Setting `ListenerLocation = None` or building your own graph can break default voice; test with voice-enabled accounts.
- **Copyrighted songs.** Removal plus possible moderation; and you can't monetise a game built around them.
- **Loud by default.** Start music around 0.3–0.4; players leave games that blast them.
- **`AudioEmitter` under a Folder or Model.** It must be under an `Attachment`, `Camera` or `PVInstance` (part/model with a pivot) or it is silent.
- **Expecting Acoustic Simulation live.** As of the 2026-01-29 beta it only works in Studio; don't design gameplay that depends on it yet.
- **Saving slider values on every drag event.** Floods the remote and the profile; apply locally, send on release, rate-limit on the server.

## FAQ

**Q: Can I use popular songs in my game if I credit the artist?**
No. Credit is not a licence. Use Creator Store music, your own work, or tracks whose licence explicitly allows use in games on Roblox ([[Sound Effects and Music Sources and Licences]]).

**Q: Why are old free-model sounds silent?**
The 2022 audio privacy update made long user-uploaded audio private. You need the uploader to grant your experience permission, or replace them with Creator Store or your own uploads.

**Q: Should I switch my whole game to the audio API?**
Not necessarily. `Sound`/`SoundGroup` is fine for most simulators. Use the wire API where it adds something: voice effects, TTS, analysis, per-listener effects, or a clean bus graph like the Worked example.

**Q: Can exploiters play sounds for everyone?**
Not if `SoundService.RespectFilteringEnabled` is on (default) and your SFX remotes only flow server → client. Never add a client → server "play this sound for all" remote without validation and a rate limit.

**Q: How many sounds can play at once?**
There's a per-client cap on simultaneous voices (engine-managed; quiet or distant sounds are dropped first). Pool 8–16 emitters for world SFX and cap repeat sounds such as coin pickups to a few per second.

**Q: Does text-to-speech cost anything or need filtering?**
`AudioTextToSpeech` is free to use but limited to 300 characters per request. If players can type the text, filter it with `TextService` first — TTS of unfiltered player text breaks the rules.

**Q: Can I monetise music, such as a paid radio game pass?**
You can sell a radio feature, but every track it plays must be cleared for use. Letting players enter any audio ID is risky because they can play unmoderated or copyrighted audio through your game.

**Q: Why do sounds work in Studio but not on phones?**
Usually privacy (live-only) or the phone being muted. Also check the asset finished loading (`IsReady`/`IsLoaded`) before `Play()`.

## Unverified / changes fast
- Names of all audio API effect classes in late 2026 — confirm on the class reference.
- Partner names behind Creator Store music (APM, Monstercat, DistroKid programme) — **unverified** for 2026.
- `AudioEmitter.AudioInteractionGroup` behaviour — **unverified**; not on the objects page fetched.
- Whether `SoundService.ListenerLocation = None` affects default voice chat in all cases — test.
- Whether the audio API has formally exited beta, and when Acoustic Simulation reaches published places — **unverified**.
- Details of the 2022 privacy rule (6-second threshold) are from knowledge, not re-checked.
- Multi-pin `Wire` pin names and the per-client simultaneous voice cap — **unverified**.

## Real-world references
- [[Audio in Games]] — engine-agnostic mixing and design.
- [[Architecture Case Studies - Games and Roblox]] — server-decides, client-renders patterns used for cosmetic cues.
- [[Cookbook - Luau and Roblox Recipes]] and [[Errors and Fixes - Roblox and Luau]] — remote patterns and "sound not playing" fixes.
- [[Official Documentation Directory]] — Creator Hub audio section.
- https://create.roblox.com/docs/audio — audio overview.
- https://create.roblox.com/docs/audio/objects — audio API objects and wiring.
- https://devforum.roblox.com/t/new-audio-api-beta-elevate-sound-and-voice-in-your-experiences/2848873 — audio API launch thread (2024-02-28).
- https://devforum.roblox.com/t/studio-beta-acoustic-simulation/3634265 — Acoustic Simulation Studio beta (2026-01-29).

## Sources
- https://create.roblox.com/docs/audio/objects — audio API classes, wires, ListenerLocation options, TTS 300-char limit, `UseAudioApi` for speech-to-text (checked 2026-11-28)
- https://create.roblox.com/docs/audio/assets — upload limits 2,000/100 per 30 days, 20 MB, 7 min, formats, privacy, songs on details page (checked 2026-11-28)
- https://create.roblox.com/docs/reference/engine/classes/Sound — classic Sound properties (from knowledge; not fetched)
- Web search 2026-11-28 (snippets only): AudioEmitter class page (updated 2026-10, parent must be Attachment/Camera/PVInstance), "[Studio Beta] Acoustic Simulation" (2026-01-29, Studio only), "New Audio API Features: Directional Audio, AudioLimiter and More" (3282100)

## Related
- [[Audio in Games]]
- [[Sound Effects and Music Sources and Licences]]
- [[Game Feel and Juice]]
- [[Remotes and Networking Patterns]]
- [[Localisation of Roblox Games]] (TTS `AutoLocalize`)
- [[Roblox Development MOC]]
