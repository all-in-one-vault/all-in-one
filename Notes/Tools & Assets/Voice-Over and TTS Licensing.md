---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [tools, audio, voice, tts, licences, ai]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Commercial-use terms for voice-over and text-to-speech in apps and games: ElevenLabs plans, Azure/Google/Amazon TTS pricing and rules, open models (Piper, Kokoro and others) with their licences, hiring voice actors with an AI clause, consent rules for voice cloning (UK, EU AI Act, US states), store disclosure, and how to wire TTS into WPF, WinUI, web, Roblox, Godot and Unity."
use-when: ["adding narration, character voices or spoken feedback to an app or game", "checking if TTS or AI voice output can ship in a paid product", "cloning a voice (yours or an actor's) and needing consent paperwork", "choosing between baked voice lines and runtime TTS", "hiring a voice actor and writing the usage and AI terms", "filling in Steam or Roblox AI disclosure for voice"]
stack: [csharp, dotnet, wpf, winui, web, electron, roblox, luau, godot, unity]
level: intermediate
---

# Voice-Over and TTS Licensing

Who owns a synthetic voice line, when you're allowed to sell it, what you need before cloning anyone's voice, and how to get speech into each stack. Sound effects and music sources are in [[Sound Effects and Music Sources and Licences]]; the AI audio generators overview is in [[AI Tools for Devs & Artists]].

> [!summary] TL;DR
> - **ElevenLabs:** Free plan is **non-commercial only** (Terms §1(c)); **Starter ($6/month) and up include a commercial licence**; you **retain rights to your output**. Instant cloning from Starter, Professional cloning from Creator ($22/month). Checked 2026-11-28.
> - **Cloud TTS** (Azure, Google, Amazon Polly) is pay-per-character and fine for commercial apps. **Polly** explicitly lets you **cache and replay** output at no extra cost; Polly Neural is **$16 per 1M characters**, Azure F0 gives **0.5M neural characters/month free**. Custom/cloned voices on all three are **limited-access** and need recorded consent.
> - **Open models you can ship:** **Kokoro-82M (Apache 2.0, includes British English)** and **Piper** (code now **GPL-3.0** in `OHF-Voice/piper1-gpl`; each voice has **its own licence** — read the model card). Avoid **XTTS-v2** (non-commercial Coqui licence, company closed) and any model trained on NC datasets.
> - **Cloning a real person's voice needs their written, specific consent** (scope, media, term, payment, revocation). Under UK and EU GDPR, voice data used to identify someone is **biometric personal data**; in the UK, recordings also carry **performers' rights**, and several US states have digital-replica laws. The **EU AI Act Article 50** labelling duties apply from **2026-08-02**.
> - **Disclose AI voice** on Steam (AI content survey) and Roblox (maturity questionnaire if players prompt a model). Keep a record of tool, plan, date and script for every shipped line.
> - **Bake, don't stream**, unless the text is truly dynamic. Baked lines cost once, work offline and avoid exposing API keys in a desktop app.

## Use this note when
- You want narration in a tutorial, spoken alerts in a utility, NPC voices in a Roblox or Godot game, or a voiced trailer.
- You're deciding between ElevenLabs, cloud TTS, an open model or a human actor.
- You're cloning your own voice or a friend's/actor's voice.
- Wrong note? Accessibility (screen readers, Narrator) is in [[Accessibility for Desktop Apps]]. Speech features in AI apps (speech-to-text, realtime voice): [[Voice and Vision Features]]. Mixing and loudness: [[Audio in Games]]. API key safety: [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

## Commercial TTS services compared

| Service | Price (2026-11) | Free tier | Commercial use | Who owns output | Cloning | Notes |
|---|---|---|---|---|---|---|
| **ElevenLabs** | Starter **$6**/month (30k credits), Creator **$22** (121k), Pro **$99** (600k), Scale **$299** (1.8M), Business **$990** (6M); yearly cheaper | Free: 10k credits/month | **Paid plans only.** Free = non-commercial | **You retain rights** in output; others may get similar output | Instant from Starter; Professional from Creator (1 PVC), Scale 3, Business 10 | Voice Library voices are other users' shared clones; check each voice's terms (**unverified** notice-period rules). Prepaid credits expire after 12 months |
| **Azure AI Speech** | Neural per 1M chars (price not rendered, ~$15–16, **unverified**); HD voices higher | **F0: 0.5M neural chars/month** | Yes, under Microsoft Product Terms | Customer (**unverified** wording) | **Custom voice (Professional)** and **Personal Voice** are **limited access**; Personal Voice only for pre-approved use cases | Best .NET SDK; SSML; 400+ voices incl. en-GB |
| **Google Cloud TTS** | Standard ~$4, WaveNet/Neural2 ~$16, Chirp 3 HD ~$30, Studio ~$160 per 1M chars (**unverified**) | Monthly free tier per voice type (**unverified** amounts) | Yes | Customer | **Instant Custom Voice** needs allow-listing and consent (**unverified**) | Good multilingual coverage |
| **Amazon Polly** | Standard **$4**, Neural **$16**, Long-Form **$100**, Generative **$30** per 1M chars | Standard 5M/month; Neural 1M, Long-Form 500k, Generative 100k/month **for 12 months** | Yes | Customer | Brand Voice (enterprise engagement) | **"Cache and replay … at no additional cost"** stated on the pricing page |
| **Windows built-in voices** (`Windows.Media.SpeechSynthesis`, `System.Speech`) | Free | — | **Runtime only, on the user's PC** | — | No | Fine for speaking dynamic text in your app. Don't record and redistribute their audio as assets (**unverified** licence position) |
| **Browser `speechSynthesis`** | Free | — | Runtime only | — | No | Voices vary by OS/browser; quality uneven |
| **Roblox `AudioTextToSpeech`** | Free | — | On Roblox only | Roblox terms | No | `Text`, `VoiceId`, `Speed`, `Pitch`, `Volume`; wire to `AudioDeviceOutput` |

**Credit maths:** ElevenLabs bills roughly **1 credit per character** on standard models (cheaper on Flash/Turbo models, **unverified** ratio). A 3,000-line game at 60 characters per line = 180,000 characters → one month of **Creator** covers it with retakes if you're careful, or Pro to be safe.

## Open and local TTS models

| Model | Licence (code / weights) | Commercial? | Languages | Quality / speed | Notes |
|---|---|---|---|---|---|
| **Kokoro-82M** (hexgrad) | **Apache 2.0** / Apache 2.0 | **Yes** | American + **British English**, Spanish, French, Hindi, Italian, Japanese, Brazilian Portuguese, Mandarin | Very good for its size; runs on CPU | `pip install kokoro>=0.9.4 soundfile` + espeak-ng; 24 kHz output; ONNX ports run from C# via sherpa-onnx (**unverified** model list) |
| **Piper** | Original `rhasspy/piper` **MIT**, archived 2025-10-06; active `OHF-Voice/piper1-gpl` is **GPL-3.0** (embeds espeak-ng) | Engine: yes, but **GPL obligations** if you link/distribute it; **voices: per model card** | 30+ languages | Fast, small, robotic-ish | Calling the `piper` executable as a separate process is the usual way to keep your app's code un-GPL'd (**unverified**; get advice for a paid closed app). Some voices are trained on NC datasets — skip those |
| **Coqui XTTS-v2** | Coqui Public Model License | **No** (non-commercial; Coqui closed in 2024, so no commercial licence to buy) | 17 | Great cloning | Don't ship |
| **F5-TTS** | Code MIT; weights **CC BY-NC** (trained on Emilia) (**unverified**) | No for weights | en, zh | Good cloning | Check before use |
| **Chatterbox** (Resemble AI) | MIT (**unverified**) | Yes (**unverified**) | English + multilingual variant | Good, has built-in watermark | Verify licence and watermark terms |
| **sherpa-onnx** (runtime) | Apache 2.0 | Yes | Runs Piper, Kokoro, others | Offline, C#/C++/JS bindings | A packaging route for desktop apps |

**Rule:** an open model is only as commercial as **its weights and its training data**. The code licence alone doesn't decide it.

## Human voice actors

| Marketplace | How it works | Typical licence | Notes |
|---|---|---|---|
| **Voices.com / Voice123** | Post a job, receive auditions | Buyout per usage (game, ad, e-learning); fees on top | Pro talent; clear usage fields |
| **Casting Call Club** | Free casting site, many hobbyists | Whatever you write in the agreement | Good for indie games; write a contract anyway |
| **Fiverr / Upwork** | Gig marketplace | **Fiverr: commercial use is often a paid add-on** (**unverified** per gig) | Check the gig's usage rights; get them in writing in the order |
| **Spotlight (UK) / Equity members** | UK professional casting | Equity rates and terms | Union agreements have AI clauses |
| **Bodalgo** | European voice marketplace | Per job | Good for German/French/Spanish versions |

### What a voice contract must say
1. **Scope:** which product(s), which media (in-game, trailer, store page, social ads), **territory** (worldwide) and **term** (perpetual for games).
2. **Fee and buyout:** one-time buyout vs per-use; rate for **pick-ups/retakes**.
3. **AI clause:** whether you may (a) process the recordings with AI tools (cleanup, pitch), (b) **train or clone** the voice — usually **no**, or only with **separate, specific consent and payment**, and (c) what happens to any model at the end of the term. SAG-AFTRA's 2025 Interactive Media Agreement requires **informed consent and disclosure** for digital replicas (**unverified** detail); Equity UK pushes for consent, control and pay.
4. **Credit:** name in credits, or anonymity.
5. **Exclusivity:** usually none for indie work.
6. **Delivery spec:** 48 kHz / 24-bit WAV, dry (no music, minimal processing), one file per line, named by line ID.

## Consent rules for voice cloning

| Jurisdiction / rule | What it means for you | Status |
|---|---|---|
| **UK — no personality right**, but **passing off** (false endorsement, *Irvine v Talksport* 2002) | Sounding like a celebrity to imply endorsement can be actionable | Established law |
| **UK GDPR / Data Protection Act 2018** | Voice recordings are personal data; processing them to **identify** someone is **biometric (special category) data**. Get explicit consent, say how long you keep the samples and model | In force |
| **UK CDPA 1988 Part II — performers' rights** | Copying or exploiting a recorded **performance** without consent can infringe; relevant if you train on an actor's recordings | In force (application to AI training **unverified**) |
| **EU AI Act Article 50** | Providers must mark synthetic audio as machine-readable; **deployers must disclose deepfake audio**; applies from **2026-08-02** (proposals to delay parts, **unverified**) | Applies if you sell into the EU |
| **US — Tennessee ELVIS Act** (from 2024-07-01), **California AB 2602** (digital-replica contract terms, from 2025-01-01) and **AB 1836** (deceased performers) | Unauthorised voice replicas are actionable; contracts must describe intended uses | In force (details **unverified**) |
| **US — NO FAKES Act** | Federal digital-replica right | Proposed, **not law** as of 2026-11 (**unverified**) |
| **ElevenLabs Terms §4** | Voice models must come from **your own voice or one you're authorised to share**; you warrant you have the rights | Contract |

**Minimum consent record for any clone** (even a friend): name, date, a recorded spoken consent statement, the exact uses (which game, trailer, ads), whether **new lines** may be generated or only cleanup, payment, how to withdraw, and when you'll delete the model and samples. Store it outside the repo.

**Never** clone a celebrity, streamer, politician or another game's character voice, even as a joke NPC. Roblox moderation, Steam review and platform ToS all treat it as impersonation.

## Store and platform disclosure

| Platform | Rule |
|---|---|
| **Steam** | Content Survey asks about **pre-generated** and **live-generated** AI content; it shows on the store page. Live generation needs guardrails against illegal content (since 2024-01, **unverified** current wording) |
| **Roblox** | Disclose generative AI in the **maturity questionnaire** when players can prompt a model; you're responsible for outputs. Uploaded audio must be content you have rights to |
| **Microsoft Store / app stores** | No specific AI-voice form found (**unverified**); misleading or impersonating content breaks general policies |
| **YouTube (trailers)** | Disclose realistic altered/synthetic content in Studio when it could mislead viewers |

## Baked lines vs runtime TTS

| Baked (generate once, ship audio files) | Runtime (generate when needed) |
|---|---|
| One-time cost; works offline | Cost grows with users |
| No API key in the app | Needs a **backend proxy** to hide keys and rate-limit ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]) |
| Review every line before shipping | Unreviewed output; needs content filters |
| Fixed text only | Dynamic text (player names, AI chat, accessibility readout) |
| Rights fixed by the plan on generation day | Each call must be on a commercial plan |

For dynamic accessibility speech in a Windows utility, the **built-in Windows voices** are free and fine. For an NPC who says a player's name, generate the name part locally (Kokoro/Piper) or avoid it.

## Getting speech into each stack

### WPF / WinUI — built-in Windows voices (runtime)
Not compiled in this pass — check before use. Requires a Windows TFM (e.g. `net10.0-windows10.0.19041.0`).
```csharp
using Windows.Media.SpeechSynthesis;
using Windows.Media.Playback;
using Windows.Media.Core;

public sealed class SpeechService : IDisposable
{
    private readonly SpeechSynthesizer _synth = new();
    private readonly MediaPlayer _player = new();

    public async Task SpeakAsync(string text, string? voiceName = null)
    {
        if (voiceName is not null)
        {
            var voice = SpeechSynthesizer.AllVoices.FirstOrDefault(v => v.DisplayName == voiceName);
            if (voice is not null) _synth.Voice = voice;
        }
        using SpeechSynthesisStream stream = await _synth.SynthesizeTextToStreamAsync(text);
        _player.Source = MediaSource.CreateFromStream(stream, stream.ContentType);
        _player.Play();
    }

    public void Dispose() { _player.Dispose(); _synth.Dispose(); }
}
```

### Azure Speech (bake lines in a build script)
Not compiled in this pass. NuGet `Microsoft.CognitiveServices.Speech`. Key from an environment variable, never in the repo.
```csharp
using Microsoft.CognitiveServices.Speech;
using Microsoft.CognitiveServices.Speech.Audio;

var config = SpeechConfig.FromSubscription(
    Environment.GetEnvironmentVariable("AZURE_SPEECH_KEY")!, "uksouth");
config.SpeechSynthesisVoiceName = "en-GB-SoniaNeural";
config.SetSpeechSynthesisOutputFormat(SpeechSynthesisOutputFormat.Riff48Khz16BitMonoPcm);

foreach (var (id, line) in File.ReadLines("lines.csv").Skip(1).Select(l => l.Split(',', 2)).Select(p => (p[0], p[1])))
{
    using var audio = AudioConfig.FromWavFileOutput($"out/{id}.wav");
    using var synth = new SpeechSynthesizer(config, audio);
    var result = await synth.SpeakTextAsync(line);
    if (result.Reason != ResultReason.SynthesizingAudioCompleted)
        Console.Error.WriteLine($"{id}: {result.Reason}");
}
```

### Other stacks
| Stack | Baked lines | Runtime |
|---|---|---|
| **Web / Electron** | Ship `.opus`/`.mp3` files; `new Audio(url).play()` after a user gesture | `speechSynthesis.speak(new SpeechSynthesisUtterance(text))`; or call your backend proxy for cloud TTS |
| **Roblox** | Upload `.ogg`/`.mp3` voice lines as audio assets (moderated; you must own the rights); play via `Sound` or the new `AudioPlayer` → `AudioDeviceOutput` graph | `AudioTextToSpeech` with `Text`, `VoiceId`, then `LoadAsync()` and `Play()`, wired with a `Wire` to `AudioDeviceOutput` |
| **Godot 4** | Import `.ogg` into `AudioStreamPlayer`; Ogg Vorbis for dialogue | `DisplayServer.tts_speak(text, voice_id)` uses OS voices (enable **Text to Speech** in Project Settings) |
| **Unity 6** | `.ogg`/`.wav` AudioClips, Load Type "Compressed In Memory" or "Streaming" for long lines | No built-in TTS; use a plugin or platform API, or bake |

Dialogue mastering: record or export **48 kHz / 24-bit WAV** masters, trim silence, normalise dialogue consistently (about −18 to −16 LUFS integrated for trailers, **unverified** target for games), ship **Ogg Vorbis/Opus**. More in [[Audio in Games]].

## Decision guide

| Need | Use |
|---|---|
| Spoken alerts / accessibility in a Windows utility | Built-in Windows voices (runtime, free) |
| Tutorial narration in a paid app | ElevenLabs paid month **or** Azure/Polly baked lines; or record yourself |
| 200 NPC lines in an indie game | ElevenLabs Creator/Pro for one month, baked; keep the plan receipt |
| Offline, free, commercial | **Kokoro** (Apache 2.0) |
| Your own voice cloned for narration | ElevenLabs Starter+ (instant) or Creator+ (professional); consent record for yourself is trivial but keep it |
| A friend/actor's voice cloned | **Written consent contract first**, paid, scoped; then Professional cloning |
| Character voices with real acting | Hire an actor; AI clause in the contract |
| Roblox NPC barks | Baked uploads for key lines; `AudioTextToSpeech` for dynamic text |

## Worked example — a narrated onboarding tour for a habit-tracker app and NPC barks for a Roblox game

**A. Habit-tracker onboarding in an Expo app (8 lines, English)**
1. **Decide baked vs runtime.** The lines never change, so bake them: no API key in the app, works offline.
2. **Pick the voice route.** Option 1: record your own voice (free, fully owned). Option 2: **Kokoro-82M** (Apache 2.0, has American and British English voices, runs locally — no plan or receipt needed). Option 3: ElevenLabs **Starter** for one month ($6, commercial licence). Chosen: Kokoro for the draft, then the developer records the final lines in a quiet room.
3. **Licence check (Kokoro):** repo `LICENSE` = Apache 2.0 for code and weights; voice pack used = an English voice listed in the model card. Save the model card as PDF to `licence-proof/kokoro-2026-11-28.pdf`.
4. **Generate/record** at 24 kHz (Kokoro output) or 48 kHz (mic), normalise all lines together to about −20 LUFS integrated, trim silence.
5. **Export** AAC/M4A (plays on both iOS and Android) or Ogg/Opus where supported; ship in `assets/voice/` and play with `expo-audio`.
6. **Disclosure:** the App Store and Google Play have no dedicated AI-voice field for apps (**unverified**); add "Narration voice generated with Kokoro (Apache 2.0)" to `CREDITS.md` if the AI draft ships.
7. **Accessibility:** captions on screen for every line; narration off by default after the first run.

**B. Roblox NPC barks (40 short lines)**
1. **Key lines baked** with ElevenLabs Creator ($22, one month) using a Voice Library voice whose notes allow commercial use — screenshot the voice's notes page.
2. **CSV log:** line ID, text, voice ID, plan, date (2026-11-28), file name.
3. **Upload** as audio assets under the group (counts against 2,000 imports per 30 days).
4. **Dynamic text** (player names, numbers) uses `AudioTextToSpeech` on the client — no third-party API, Roblox terms only.
5. **Generate everything, review, then cancel** the plan; keep the invoice.

## What great looks like (acceptance checklist)

- [ ] **A line database** (CSV/Sheet) is the source of truth: line ID, character, context/emotion, text, max duration, language, status, tool/actor, plan/contract, date, file name.
- [ ] **Every shipped line has provenance** (commercial plan receipt, actor contract, or consent record) and AI use is disclosed where platforms ask.
- [ ] **Consistent sound:** same voice settings/seed per character, dialogue normalised together (about −23 to −16 LUFS depending on target; pick one), same room tone, no clipping, 100–200 ms head/tail handles.
- [ ] **Variety for repeated barks:** 3–6 variants for anything heard often (hits, pickups, greetings), with a no-repeat rule in code.
- [ ] **Subtitles/captions for every line**, speaker labelled, readable size, toggle in settings ([[Accessibility Checklist]]).
- [ ] **Volume bus "Voice"** with its own slider; music/SFX duck under dialogue.
- [ ] **No TTS keys in clients;** runtime TTS goes through a proxy with auth, rate limits, caching and content filtering.
- [ ] **Localised VO plan** decided up front (subtitles only vs dubbed languages) so file naming and timing allow it.

## Dialogue pipeline (line IDs to engine)

```text
voice/
  lines.csv                     # id,character,emotion,text,maxSec,lang,status,source,plan,date
  raw/      NPC_SHOP_GREET_01.wav   # 48 kHz/24-bit masters from the actor or TTS
  edited/   NPC_SHOP_GREET_01.wav   # trimmed, de-noised, normalised
  export/   NPC_SHOP_GREET_01.ogg   # shipped
  subtitles/en.csv                  # id,text (same IDs drive captions)
```

Naming: `CHARACTER_CONTEXT_ACTION_NN` in caps; the same ID keys the subtitle table, the localisation table and the engine lookup. Never rename IDs after recording.

### Batch-baking lines with ElevenLabs (Node, not run — check before use)

```ts
// tools/bake-voice.ts — ELEVENLABS_API_KEY from the environment; paid plan required for commercial use.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const KEY = process.env.ELEVENLABS_API_KEY!;
const VOICE = process.env.VOICE_ID!;            // a voice you own or are licensed to use
const rows = (await readFile("voice/lines.csv", "utf8")).trim().split("\n").slice(1)
  .map((l) => { const [id, , , text] = l.split(","); return { id, text }; });

await mkdir("voice/raw", { recursive: true });
for (const { id, text } of rows) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
  });
  if (!res.ok) { console.error(id, res.status, await res.text()); continue; }
  await writeFile(`voice/raw/${id}.mp3`, Buffer.from(await res.arrayBuffer()));
  console.log("baked", id);
}
```

Endpoint, model ID and output-format names are as remembered (**unverified** for 2026 — check the ElevenLabs API reference). The CSV split is naive (no commas in text); use a CSV parser in real use. Log the plan and date per line.

### Local, free and commercial: Kokoro (Python, not run — check before use)

```python
# pip install "kokoro>=0.9.4" soundfile ; espeak-ng must be installed
from kokoro import KPipeline
import soundfile as sf, csv

pipe = KPipeline(lang_code="b")          # "b" = British English, "a" = American English
with open("voice/lines.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        for i, (_, _, audio) in enumerate(pipe(row["text"], voice="bf_emma", speed=1.0)):
            sf.write(f"voice/raw/{row['id']}_{i}.wav", audio, 24000)
```

Voice names (`bf_emma` etc.) come from the Kokoro voice list (**unverified** current names). Upsample to 48 kHz in the edit pass if the project standard is 48 kHz.

## Runtime TTS through a proxy (Cloudflare Worker sketch, not run — check before use)

```ts
// Hides the provider key, authenticates the app, rate-limits, and caches identical requests.
export default {
  async fetch(req: Request, env: { TTS_KEY: string; APP_TOKEN: string; CACHE: KVNamespace }) {
    if (req.headers.get("authorization") !== `Bearer ${env.APP_TOKEN}`) return new Response("unauthorised", { status: 401 });
    const { text, voice } = await req.json<{ text: string; voice: string }>();
    if (!text || text.length > 300) return new Response("bad request", { status: 400 });

    const cacheKey = `${voice}:${await sha256(text)}`;
    const hit = await env.CACHE.get(cacheKey, "arrayBuffer");
    if (hit) return new Response(hit, { headers: { "content-type": "audio/mpeg" } });

    const upstream = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
      method: "POST",
      headers: { "xi-api-key": env.TTS_KEY, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: "eleven_flash_v2_5" }),
    });
    if (!upstream.ok) return new Response("tts failed", { status: 502 });
    const audio = await upstream.arrayBuffer();
    await env.CACHE.put(cacheKey, audio, { expirationTtl: 60 * 60 * 24 * 30 });
    return new Response(audio, { headers: { "content-type": "audio/mpeg" } });
  },
};

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
```

A shared app token is weak auth for public apps — use per-user auth and per-user quotas ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]). Check the provider's terms allow caching (Polly says yes explicitly; check others). Add a content filter for user-supplied text.

## Lip-sync and facial animation

| Tool | Licence | Use |
|---|---|---|
| **Rhubarb Lip Sync** | MIT | Generates mouth-shape timings (Preston Blair set) from WAV for 2D games; Godot/Unity/Spine integrations exist |
| **Unity: uLipSync** | MIT (**unverified**) | Real-time MFCC-based lip-sync for 3D characters |
| **Roblox Face Animation / dynamic heads** | Roblox | Animate face controls; camera-driven animation is player-side. Pre-authored face animations for NPC lines via Animation Editor |
| **NVIDIA Audio2Face** | Check current licence (open-sourced parts in 2025, **unverified**) | High-quality 3D facial animation from audio |
| **Godot** | — | Drive `AnimationPlayer` mouth frames from Rhubarb's JSON |

For most indie and Roblox projects, simple "mouth flap" (open/close on amplitude) plus good captions is enough.

## Second worked example — a Discord bot that reads announcements aloud in a voice channel

1. **Feature:** a `/announce-voice` command that speaks a moderator's short text in a stage/voice channel.
2. **Voice source:** a cloud TTS (Azure or Polly) on a paid/free-tier account used **server-side only**; Polly's terms explicitly allow caching and replay, so repeated phrases ("Event starts in 5 minutes") are cached.
3. **Licence and disclosure:** synthetic voice announced as such ("This is an automated voice"), satisfying general transparency expectations; no cloned human voice.
4. **Safety:** only users with Manage Events permission can trigger it; text length ≤ 300 chars; profanity/slur filter; per-guild rate limit ([[Discord Bot Security, Permissions and Abuse Prevention]]).
5. **Playback:** `@discordjs/voice` with an Opus stream from the TTS output; the bot needs Connect/Speak permissions and the voice gateway's current encryption modes supported by the library version (**unverified** — keep the library updated).
6. **Costs:** estimate characters/month per guild; free tier covers small communities; premium tier for large ones ([[Discord Bot Monetisation and Growth]]).
7. **Accessibility:** the same text is also posted in the event's text channel.
8. **Architecture:** voice workers separated from the command handler so audio doesn't block interactions ([[Discord Bot Architecture and Scaling]]).

## Common AI mistakes with voice and TTS

| Mistake | Fix |
|---|---|
| Recommending XTTS-v2 or F5-TTS weights for a commercial game | Kokoro (Apache 2.0) or a paid service |
| Embedding a cloud TTS key in a client app or Roblox script | Server/proxy only (Roblox: use `AudioTextToSpeech` instead) |
| Generating on a free plan "for now" and shipping | Regenerate on a commercial plan; keep receipts |
| Cloning "a voice like" a celebrity or streamer | Never; impersonation and passing-off risk |
| Ignoring subtitles | Captions for every line |
| One giant WAV per scene | One file per line, keyed by ID |
| Normalising AI and human lines separately | Normalise together to one target |
| Assuming Windows voices can be recorded and redistributed | Runtime use only (unverified position) |

## Pitfalls
- **Generating on ElevenLabs Free and shipping it.** Free is non-commercial. Regenerate on a paid plan.
- **Cancelling before you've generated everything.** Generate, review, *then* cancel. Keep invoices and a CSV of line ID → plan → date. Whether rights to lines generated while paid survive cancellation is not spelled out in the Terms read on 2026-11-28 (**unverified**; ElevenLabs' help centre has said yes before).
- **Using a Voice Library voice without checking its notes.** Some shared voices restrict use or can be withdrawn by their owner.
- **Shipping a cloud TTS key in a desktop app.** Anyone can extract it and run up your bill. Proxy through your backend.
- **"It's only a parody voice."** Sound-alikes of real people can still be passing off or breach platform rules.
- **GPL surprise.** Linking Piper's GPL code into a closed app has obligations. Run it as a separate process or use Kokoro via sherpa-onnx.
- **Trusting a model's code licence.** XTTS, F5-TTS weights and many community voices are **non-commercial**.
- **No disclosure.** Steam and Roblox ask; missing it risks removal.
- **Inconsistent loudness** between AI lines and recorded lines. Normalise everything together.

## Checklist
- [ ] Every shipped line generated on a **commercial** plan; CSV of line ID, tool, plan, date kept.
- [ ] Consent contract on file for every cloned or recorded voice that isn't yours.
- [ ] Actor contracts cover media, territory, term, retakes, AI use and credit.
- [ ] Open model's **weights** licence and training data checked (not just code).
- [ ] No API keys in the shipped app; runtime TTS goes through a proxy with rate limits.
- [ ] Steam/Roblox AI disclosure filled in.
- [ ] Voice credits in About/credits screen (actors, "Voice generated with ElevenLabs" if you choose to disclose).
- [ ] Dialogue normalised and exported as Ogg/Opus.

## FAQ

**Can I sell an app with ElevenLabs Free voice lines?** No. The Free plan is non-commercial; regenerate the lines on Starter ($6/month) or higher.

**Do I own ElevenLabs output on a paid plan?** The Terms say you retain rights in your output; other users may get similar output, so a TTS voice isn't a unique brand asset.

**Is Windows' built-in TTS free to use in my paid app?** Yes for speaking text at runtime on the user's PC. Don't record its output and ship it as audio files (**unverified** licence position).

**Can I clone my friend's voice for an NPC?** Only with written, specific consent (scope, media, term, payment, how to withdraw), and ideally a short contract. Under UK and EU GDPR (and some US state laws), voice data can be biometric personal data.

**Which free TTS model can I ship in a commercial game?** Kokoro-82M (Apache 2.0). Piper's engine is now GPL-3.0 and each Piper voice has its own licence; XTTS-v2 is non-commercial.

**Do I need to disclose AI voices?** On Steam, yes (AI content survey). On Roblox, if players can prompt a model, the maturity questionnaire asks. EU AI Act Article 50 labelling duties apply from 2026-08-02 for some synthetic content.

**How much does voicing 3,000 game lines cost?** At ~60 characters a line, about 180,000 ElevenLabs credits — roughly one month of Creator ($22) or Pro ($99) with retakes.

**Should NPC barks be TTS or human?** Key characters and anything emotional: human actors (or a properly consented clone). High-volume, low-stakes barks and prototypes: TTS on a commercial plan, then replace the most-heard lines with human takes if budget allows.

**How do I localise voice-over cheaply?** Ship subtitles in all languages and dub only the top one or two markets; multilingual TTS models can produce placeholder dubs, but native review of pronunciation and tone is still needed.

**Can a Discord bot speak with TTS in voice channels?** Yes, with server-side TTS on a commercial-use plan and the bot's Connect/Speak permissions; label it as an automated voice and rate-limit who can trigger it.

## Unverified / changes fast
- ElevenLabs API endpoint, model IDs (`eleven_multilingual_v2`, `eleven_flash_v2_5`) and output-format names in the scripts; Kokoro voice names.
- uLipSync licence, Audio2Face licence status.
- ElevenLabs: yearly prices shown are Black Friday 2026 offers (end ~2026-12-01); credit cost per character by model; Voice Library sharing rules; post-cancellation rights.
- Azure neural/HD prices (page showed placeholders), Google TTS prices and free tiers, Azure output ownership wording.
- Piper GPL implications for closed apps; per-voice licences; F5-TTS and Chatterbox licences.
- SAG-AFTRA 2025 agreement details, Equity guidance, California/Tennessee law details, NO FAKES Act status, EU AI Act Article 50 timing changes.
- Steam AI disclosure wording; Windows built-in voice redistribution rules.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — Steam and Roblox AI disclosure and content policies.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — open-source apps that embed local TTS.
- [[AI App Teardowns]] — how shipped AI products label synthetic voices.
- ElevenLabs Terms of Use: https://elevenlabs.io/terms-of-use
- Kokoro-82M: https://github.com/hexgrad/kokoro
- Amazon Polly pricing (cache-and-replay rule): https://aws.amazon.com/polly/pricing/
- Roblox AudioTextToSpeech: https://create.roblox.com/docs/reference/engine/classes/AudioTextToSpeech

## Sources
- ElevenLabs Starter/Creator figures cross-checked via search 2026-11-28 (third-party round-ups agree on $6/30k and $22/121k): https://elevenlabs.io/pricing/api
- ElevenLabs pricing: https://elevenlabs.io/pricing — plans, credits, commercial licence from Starter, cloning per plan (checked 2026-11-28)
- ElevenLabs Terms of Use: https://elevenlabs.io/terms-of-use — Free non-commercial (§1(c)), you retain output rights (§4(c)), voice-model consent (§4(d), §4(g)), credits expire after 12 months (2026-11-28)
- Azure Speech pricing: https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/ — F0 0.5M neural chars, custom/personal voice limited access (2026-11-28; prices not rendered)
- Amazon Polly pricing: https://aws.amazon.com/polly/pricing/ — prices, free tier, caching allowed (2026-11-28)
- Google Cloud TTS pricing: https://cloud.google.com/text-to-speech/pricing — voice types listed (2026-11-28; prices not rendered)
- Kokoro: https://github.com/hexgrad/kokoro — Apache 2.0, 82M params, languages, install (2026-11-28)
- Piper (archived): https://github.com/rhasspy/piper — MIT, archived 2025-10-06 (2026-11-28)
- Piper1-GPL: https://github.com/OHF-Voice/piper1-gpl — GPL-3.0, `pip install piper-tts`, embeds espeak-ng (2026-11-28)
- Roblox AudioTextToSpeech: https://create.roblox.com/docs/reference/engine/classes/AudioTextToSpeech — properties, wiring (2026-11-28)
- Rhubarb Lip Sync (MIT): https://github.com/DanielSWolf/rhubarb-lip-sync ; @discordjs/voice: https://discord.js.org/docs/packages/voice/main ; ElevenLabs API reference: https://elevenlabs.io/docs/api-reference (from knowledge, 2026-12)
- UK GDPR biometric data, CDPA performers' rights, EU AI Act Art. 50, US state laws, SAG-AFTRA/Equity, Steam disclosure: from knowledge, not re-checked 2026-11 — get legal advice for anything beyond your own voice

## Related
- [[Sound Effects and Music Sources and Licences]] · [[AI Tools for Devs & Artists]] · [[Audio in Games]] · [[Voice and Vision Features]]
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[GDPR and Data Protection for Small Apps]]
- [[Localisation and Translation Tools]] · [[Accessibility for Desktop Apps]] · [[Monetisation Policy, Safety and Age Rules]] · [[Tools & Assets MOC]]
- [[Dialogue and Narrative Tools]] · [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Accessibility Checklist]]
