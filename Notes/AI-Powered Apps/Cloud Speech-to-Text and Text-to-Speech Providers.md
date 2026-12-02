---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, ai, speech, voice, providers]
source: claude-chat
cssclasses: [sec-ai]
type: reference
summary: "Cloud speech-to-text and text-to-speech compared for indie apps: OpenAI, Deepgram, AssemblyAI, ElevenLabs, Azure AI Speech, Google and others on accuracy, price per hour or per million characters, streaming latency, data retention and EU, UK and US processing regions, official .NET/TypeScript SDKs, short-lived client tokens, and a C# proxy plus TS TTS code with a swappable provider interface."
use-when: ["choosing a cloud speech-to-text API for dictation, voice commands or meeting notes", "choosing a text-to-speech voice API for read-aloud or an AI voice", "estimating the monthly speech bill for a paid app", "checking what a speech provider keeps and where it processes audio", "streaming microphone audio from a desktop app without shipping the provider key"]
stack: [csharp, dotnet, typescript, aspnetcore, speech, deepgram, assemblyai, elevenlabs, azure-speech]
level: intermediate
---

# Cloud Speech-to-Text and Text-to-Speech Providers

> [!summary] TL;DR
> - **Speech-to-text (STT) is cheap now**: batch transcription runs roughly **$0.10–0.50 per audio hour** at the big API vendors, streaming roughly **$0.30–0.80 per hour** (third-party roundups, 2026-09; **unverified** against each pricing page). A push-to-talk utility costs pennies per user per month.
> - **Pick by workload, then test on your own audio**: Deepgram or AssemblyAI streaming for live dictation and voice commands; AssemblyAI, ElevenLabs Scribe or OpenAI transcription for recorded files; **Azure AI Speech** when you want one Microsoft SDK for STT + TTS, UK, EU and US regions and mature .NET support. Local Whisper (see [[Voice and Vision Features]]) is the private/offline default.
> - **Text-to-speech (TTS) is the expensive half**: roughly **$4–50 per million characters**. Google Standard/WaveNet and Azure neural voices sit at the cheap end, ElevenLabs at the premium end with the most natural voices and lowest latency.
> - **Never ship a provider key in the client.** Proxy through your backend, or mint a **short-lived token** server-side (Deepgram temporary keys, AssemblyAI streaming tokens, Azure authorization tokens, OpenAI ephemeral Realtime keys) and let the client stream directly.
> - **Read the data terms before launch**: who stores audio and transcripts, for how long, whether it trains models (and how to opt out), and whether an EU/UK endpoint exists. Put the answer in your privacy policy.

## Use this note when
- You're adding dictation, voice commands, transcription of recordings, or a spoken AI reply, and local Whisper is too slow, too big, or not accurate enough.
- You need numbers for a pricing decision ("what does voice cost per Pro user?").
- Read instead: [[Voice and Vision Features]] for the mic → STT → Claude → TTS pipeline, NAudio recording and local Whisper.net; [[Local and On-Device Models on Windows]] for local runtimes; [[Keys, Cost Control and Abuse Prevention for Paid Apps]] for proxy vs BYOK; [[GDPR and Data Protection for Small Apps]] for the legal side.

## How cloud speech fits an app

Claude takes text, images and PDFs, not audio. A voice feature is a pipeline, and the cloud provider replaces one or both ends:

| Mode | What happens | Typical use | Latency that matters |
|---|---|---|---|
| **Batch / pre-recorded** | Upload a file (or a URL), get a transcript back | Meeting notes, video captions, voice memos | Total turnaround (seconds to minutes) |
| **Streaming** | WebSocket: send 20–100 ms audio chunks, get interim then final text | Live dictation, voice commands, voice agents | Time to first partial (~150–400 ms), end-of-speech detection |
| **Speech-to-speech** | One model hears and speaks (OpenAI Realtime, Gemini Live and similar) | Conversational voice agents | Round-trip under ~1 s |
| **TTS (batch)** | Text in, audio file out | Read-aloud, narration, game barks | Total time |
| **TTS (streaming)** | Text in (or streamed text in), audio chunks out | Speaking a streamed Claude reply | Time to first audio byte (~75–300 ms) |

For a Claude-based app, the usual shape is **streaming STT → Claude (streamed) → streaming TTS that starts on the first full sentence**. Speech-to-speech models skip Claude entirely, so they only make sense when the voice model itself is the product.

## Speech-to-text providers

Prices are list prices per **audio hour** from third-party roundups dated 2026-08/09 plus memory; all are **unverified** against vendor pages. Treat them as relative sizes.

| Provider / model | Batch $/hr | Streaming $/hr | Strengths | Watch-outs |
|---|---|---|---|---|
| **AssemblyAI** Universal-2 / Universal-3.5 Pro | ~$0.15 / ~$0.21 | ~$0.45–0.62 (Universal-3.x Pro Realtime) | Strong accuracy, speaker labels (+~$0.02/hr), keyterm prompting, PII redaction, EU region | Add-ons priced separately; transcripts are stored until you delete them (**unverified**) |
| **Deepgram** Nova-3 | ~$0.26–0.46 (sources disagree) | ~$0.29–0.46 mono-lingual; multilingual higher (~$0.75) | Very low streaming latency, keyterm prompting, good endpointing, self-host option | Prices vary by plan and language; opt out of the model-improvement programme (`mip_opt_out=true`, **unverified**) |
| **ElevenLabs** Scribe v2 | ~$0.22–0.27 | ~$0.39 (Scribe v2 Realtime) | Many languages, audio-event tags, same vendor as top TTS | Plan-based credits; check data terms per plan |
| **OpenAI** `gpt-4o-transcribe` / `gpt-4o-mini-transcribe` / `whisper-1` | ~$0.36 / ~$0.18 / ~$0.36 (from ~$0.006 and ~$0.003 per minute) | Realtime API transcription | Simple REST, good multilingual, `prompt` for vocabulary | 25 MB file limit on the REST endpoint (**unverified**); API data kept up to 30 days for abuse monitoring unless you have zero retention |
| **Azure AI Speech** | Batch ~$0.18–0.36 (**unverified**) | ~$1.00 standard real-time (**unverified**) | Official .NET SDK, phrase lists, custom speech models, **UK South / EU regions**, container option | Pricier streaming list rate; commitment tiers cut it |
| **Google Cloud Speech-to-Text v2** (Chirp models) | ~$0.96 standard, less with dynamic batch (**unverified**) | ~$0.96 | Many languages, GCP data residency | Highest list price here; per-15-second rounding on older tiers (**unverified**) |
| **Groq** (hosted Whisper large-v3 / turbo) | ~$0.04–0.11 (**unverified**) | — | Very cheap and fast batch Whisper | Batch only; check retention |
| Speechmatics, Gladia, Soniox, Rev AI | varies | varies | Worth a look for specific languages or price | Smaller SDK ecosystems |

### Accuracy: what actually moves it
- **Your audio beats any leaderboard.** Word error rate (WER) published by vendors uses their own test sets. Build a 30–60 clip golden set from real users (with consent): headset mics, laptop mics, background game audio, accents, your product's jargon. Score WER per provider; see [[Evaluating AI Features - Evals and Golden Sets]].
- **Vocabulary hints matter more than model choice** for app commands. Use them: Deepgram `keyterm`, AssemblyAI `keyterms_prompt` / word boost, Azure `PhraseListGrammar`, OpenAI/Whisper `prompt` text. Feed app-specific names, setting names and product terms (e.g. "GIF", "OBS", "Roblox", "Romanian deadlift").
- **Formatting options** (punctuation, numerals, smart format) change perceived quality a lot; turn them on for dictation, off for command parsing if you parse yourself.
- **Short commands** ("set the timer to sixty") are where models differ most. Constrain the result: send the transcript to Claude with a strict JSON schema of allowed commands ([[Structured Outputs and Tool Use]]) instead of regexing raw text.

### Latency: what actually moves it
- Region: pick the endpoint nearest the user (EU/UK users → EU or UK endpoint, US users → US endpoint). Each extra 100 ms of network shows in every partial.
- Chunk size: 20–50 ms audio frames for streaming; bigger frames add delay.
- **Endpointing** (deciding the user stopped talking) dominates perceived latency in voice commands. Tune the silence threshold (300–800 ms) or use push-to-talk so release = end of utterance.
- Encoding: 16 kHz mono 16-bit PCM is the safe default; Opus saves bandwidth but check support.

## Text-to-speech providers

Per **million characters**, from roundups and memory, **unverified**:

| Provider / model | $/M chars | Latency (first audio) | Notes |
|---|---|---|---|
| **Google** Standard / WaveNet | ~$4 | low | Robotic-ish but cheap; good for system prompts |
| **Google** Neural2 / Chirp 3: HD | ~$16 / ~$30 (1M free/month on Chirp 3 HD, **unverified**) | low–medium | Chirp 3: HD voices are much more natural |
| **Azure AI Speech** neural / HD neural | ~$15–16 standard neural; HD higher (**unverified**) | low | Huge voice and language range, SSML, visemes for lip-sync, official .NET SDK |
| **Amazon Polly** neural / generative | ~$16 / ~$30 (**unverified**) | low | Fine if you're on AWS |
| **OpenAI** `tts-1` / `tts-1-hd` / `gpt-4o-mini-tts` | ~$15 / ~$30 / token-billed (~$0.60 per M text-in tokens + ~$12 per M audio-out tokens) | low–medium | `gpt-4o-mini-tts` takes style instructions ("calm, quick") |
| **ElevenLabs** Flash v2.5 / Turbo / v3 | ~$40–50 effective on API plans | **~75 ms** (Flash) | Most natural voices, voice design and cloning, streaming WebSocket input |
| **Cartesia** Sonic, **Deepgram** Aura | mid | very low | Built for voice agents |

Rules that apply whichever you pick:
- **Licence of the audio.** Paid API tiers normally grant commercial use of generated audio; free tiers often don't, or require attribution (ElevenLabs free tier: non-commercial with attribution, **unverified**). Check before shipping audio inside a product or a game.
- **Voice cloning needs consent** from the person whose voice it is, in writing. Never clone a streamer, actor or friend from clips. Vendors require you to confirm rights; rules differ by region — some US states have statutory right-of-publicity and biometric laws (e.g. Illinois BIPA), the UK has no general personality right but passing-off applies, and voice is biometric data under EU and UK GDPR when used to identify someone — and platform rules bite everywhere.
- **Disclose synthetic voices** where users could think a human is speaking; the EU AI Act transparency duties for synthetic audio apply from 2026-08-02 (**unverified** exact scope).
- **Cache audio** for fixed phrases ("Recording saved") at build time; only synthesise dynamic text live.

## Data retention and privacy

| Question | Why it matters | Where to look |
|---|---|---|
| Is audio stored after processing? For how long? | Breach surface, GDPR storage limitation | Provider DPA / data-retention page |
| Are transcripts stored, and can you delete them by API? | Users' right to erasure | API reference (e.g. a DELETE transcript endpoint) |
| Is customer data used to train models? Default on or off? | Many users object; must be in your privacy policy | Terms, "model improvement" settings, request flags |
| Is there an EU, UK or US processing region? | Regional customers, international transfer paperwork | Region docs, endpoint hostnames |
| Zero-retention option? | Needed for sensitive apps | Enterprise terms |
| Sub-processors | Your privacy policy must list them | Provider sub-processor list |

Defaults worth remembering (all **unverified**, re-check): OpenAI API keeps inputs up to 30 days for abuse monitoring and doesn't train on API data by default; Azure AI Speech real-time doesn't persist audio unless you enable logging; Deepgram's model-improvement programme is opt-out per request; AssemblyAI keeps transcripts until deleted and offers an EU region. For anything that may hear secrets (an authenticator, a private journal, dictated passwords), **default to local Whisper** and make cloud speech an explicit opt-in.

## Architecture: keys, tokens and the proxy

Not run — check before use.
```mermaid
flowchart LR
  A[Desktop app] -- "1. ask for token (signed-in user)" --> B[Your backend]
  B -- "2. mint short-lived token" --> P[Speech provider]
  B -- "3. token, expires in ~60 s" --> A
  A -- "4. stream audio over WebSocket with token" --> P
  P -- "5. partial/final text" --> A
  A -- "6. final transcript" --> B
  B -- "7. Claude call, quotas, logging" --> C[Claude API]
```

- **Streaming**: direct client → provider with a short-lived token is lower latency than relaying audio through your server. The token endpoint is where you enforce per-user minutes.
- **Batch**: upload to your backend, which forwards to the provider. Simpler, lets you strip metadata and enforce file size and length limits.
- Track **seconds of audio per user per day** the same way you track tokens; voice abuse (someone streaming hours of podcasts through your Pro plan) is real.

## Decision guide

| If… | Then… |
|---|---|
| Offline, private, or an app that may hear secrets | Local Whisper.net / Foundry Local ([[Voice and Vision Features]]) |
| Live dictation or voice commands, lowest latency | Deepgram Nova-3 or AssemblyAI streaming, with keyterms |
| Recorded files, best value | AssemblyAI Universal or Groq Whisper; ElevenLabs Scribe for many languages |
| Already all-in on Microsoft, want a specific region (UK, EU, US) and one .NET SDK | Azure AI Speech for STT and TTS |
| Natural AI voice is a selling point | ElevenLabs Flash (streaming) or v3 (quality) |
| Read-aloud of settings/help text at scale | Google Neural2 / Azure neural, cached |
| Lip-sync for an avatar or character | Azure visemes, or ElevenLabs timestamps (**unverified**) |
| A voice chat agent where Claude's reasoning matters | Streaming STT → Claude → streaming TTS (not speech-to-speech) |
| Budget unknown | Start batch-only behind a Pro flag, log minutes, then add streaming |

## Code

### C#: a swappable STT interface and a Deepgram batch proxy (ASP.NET Core minimal API)

Not run — check before use.
```csharp
// Program.cs — ASP.NET Core minimal API. NuGet: none beyond the web SDK.
// Env: DEEPGRAM_API_KEY. The desktop app posts 16 kHz mono WAV it recorded (see NAudio code in the Voice note).
using System.Net.Http.Headers;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient<ISpeechToText, DeepgramSpeechToText>(c =>
{
    c.BaseAddress = new Uri("https://api.deepgram.com/");
    c.Timeout = TimeSpan.FromSeconds(60);
    c.DefaultRequestHeaders.Authorization =
        new AuthenticationHeaderValue("Token", Environment.GetEnvironmentVariable("DEEPGRAM_API_KEY"));
});
builder.Services.AddSingleton<IMinutesQuota, InMemoryMinutesQuota>(); // replace with a DB in production
var app = builder.Build();

app.MapPost("/v1/transcribe", async (HttpRequest req, ISpeechToText stt, IMinutesQuota quota, CancellationToken ct) =>
{
    var userId = req.Headers["X-User-Id"].ToString();             // use your real auth, not a header
    if (string.IsNullOrEmpty(userId)) return Results.Unauthorized();
    if (req.ContentLength is null or > 10_000_000) return Results.BadRequest("Max 10 MB");

    using var ms = new MemoryStream();
    await req.Body.CopyToAsync(ms, ct);
    var seconds = WavSeconds(ms.ToArray());
    if (seconds is <= 0 or > 120) return Results.BadRequest("Clip must be 0–120 s");
    if (!await quota.TryConsumeAsync(userId, seconds, ct)) return Results.StatusCode(429);

    ms.Position = 0;
    var text = await stt.TranscribeAsync(ms, "audio/wav", ["GIF", "active window", "region"], ct);
    return Results.Ok(new { text, seconds });
});

app.Run();

static double WavSeconds(byte[] wav)
{
    // Assumes a canonical 44-byte PCM header (what NAudio's WaveFileWriter writes).
    if (wav.Length < 44) return 0;
    int byteRate = BitConverter.ToInt32(wav, 28);
    return byteRate > 0 ? (wav.Length - 44) / (double)byteRate : 0;
}

public interface ISpeechToText
{
    Task<string> TranscribeAsync(Stream audio, string contentType, IReadOnlyList<string> keyterms, CancellationToken ct);
}

public sealed class DeepgramSpeechToText(HttpClient http) : ISpeechToText
{
    public async Task<string> TranscribeAsync(Stream audio, string contentType, IReadOnlyList<string> keyterms, CancellationToken ct)
    {
        // Query parameters as documented for Deepgram's pre-recorded /v1/listen (re-check names before use).
        var query = "v1/listen?model=nova-3&smart_format=true&mip_opt_out=true"
                  + string.Concat(keyterms.Select(k => "&keyterm=" + Uri.EscapeDataString(k)));
        using var content = new StreamContent(audio);
        content.Headers.ContentType = new MediaTypeHeaderValue(contentType);

        using var resp = await http.PostAsync(query, content, ct);
        resp.EnsureSuccessStatusCode();
        using var doc = await JsonDocument.ParseAsync(await resp.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
        return doc.RootElement.GetProperty("results").GetProperty("channels")[0]
                  .GetProperty("alternatives")[0].GetProperty("transcript").GetString() ?? "";
    }
}

public interface IMinutesQuota { Task<bool> TryConsumeAsync(string userId, double seconds, CancellationToken ct); }

public sealed class InMemoryMinutesQuota : IMinutesQuota
{
    private const double DailySeconds = 30 * 60;                     // 30 min/day per user
    private readonly Dictionary<(string, DateOnly), double> _used = new();
    public Task<bool> TryConsumeAsync(string userId, double seconds, CancellationToken ct)
    {
        lock (_used)
        {
            var key = (userId, DateOnly.FromDateTime(DateTime.UtcNow));
            _used.TryGetValue(key, out var used);
            if (used + seconds > DailySeconds) return Task.FromResult(false);
            _used[key] = used + seconds;
            return Task.FromResult(true);
        }
    }
}
```

Swap providers by adding another `ISpeechToText` (AssemblyAI, OpenAI, Azure) and choosing per user setting or per region. Keep a `LocalWhisperSpeechToText` behind the same interface so "offline mode" is one switch.

### TypeScript: streaming TTS from your backend (ElevenLabs REST), sentence by sentence

Not run — check before use.
```typescript
// tts.ts — Node 20+, Hono route. Env: ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID.
// Endpoint shape and model id are from ElevenLabs' REST docs as remembered (unverified); check before use.
import { Hono } from "hono";

const app = new Hono();
const MAX_CHARS = 600;                          // cap per request; long text costs real money

app.post("/v1/speak", async (c) => {
  const userId = c.req.header("x-user-id");    // replace with real auth
  if (!userId) return c.text("unauthorised", 401);

  const { text } = await c.req.json<{ text: string }>();
  const clean = (text ?? "").replace(/[*_`#>]/g, "").trim();   // strip markdown the voice would read aloud
  if (!clean || clean.length > MAX_CHARS) return c.text("bad length", 400);
  // TODO: charge clean.length against the user's monthly character quota here.

  const voiceId = process.env.ELEVENLABS_VOICE_ID!;
  const upstream = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY!,
        "content-type": "application/json",
      },
      body: JSON.stringify({ text: clean, model_id: "eleven_flash_v2_5" }),
      signal: c.req.raw.signal,                // client disconnect cancels the upstream call
    },
  );
  if (!upstream.ok || !upstream.body) return c.text("tts failed", 502);

  return new Response(upstream.body, { headers: { "content-type": "audio/mpeg" } });
});

export default app;

// Client side: split the streamed Claude reply on sentence ends and request each sentence in order,
// so the first sentence starts playing while Claude is still writing the rest.
export function* sentences(buffer: string): Generator<string> {
  const re = /[^.!?]+[.!?]+(\s|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(buffer)) !== null) yield m[0].trim();
}
```

## Cost sketch for a paid desktop utility

| Usage per active user | STT batch (~$0.25/hr) | STT streaming (~$0.50/hr) | TTS mid-tier (~$16/M chars) | TTS premium (~$45/M chars) |
|---|---|---|---|---|
| 20 voice commands/day × 3 s, 20 days | 20 min → ~$0.08/month | ~$0.17/month | — | — |
| 10 min dictation/day, 20 days | 200 min → ~$0.83 | ~$1.67 | — | — |
| Read aloud 2,000 chars/day, 20 days | — | — | 40k chars → ~$0.64 | ~$1.80 |

Speech is rarely the biggest line next to Claude tokens, unless you add premium TTS for everyone. Put premium voices behind Pro ([[Free vs Pro Feature Splits]]) and measure real minutes for a week before fixing prices.

## Worked example

**Goal:** add push-to-talk voice commands to an example screen-recorder tray tool ("save the last thirty seconds", "screenshot the active window", "make it a GIF") and pick a provider by measurement, with local Whisper as the default and cloud as an opt-in Pro upgrade for accuracy.

**Step 1 — collect a golden set.** With consent, record 60 clips from 6 testers: headset and laptop mics, game audio and keyboard noise in the background, a spread of accents (UK, US, Indian and Australian English plus non-native speakers). Each clip has a reference transcript and the expected command JSON. Store clips as 16 kHz mono WAV.

**Step 2 — score word error rate (WER) per provider.** WER = (substitutions + deletions + insertions) ÷ reference words, computed with word-level edit distance ([[Algorithms for App Developers - Search, Text and Diff]]). Normalise first: lower-case, strip punctuation, spell numbers the same way on both sides. Not run — check before use.

```csharp
public static class Wer
{
    public static double Compute(string reference, string hypothesis)
    {
        string[] r = Normalise(reference), h = Normalise(hypothesis);
        if (r.Length == 0) return h.Length == 0 ? 0 : 1;
        var d = new int[r.Length + 1, h.Length + 1];
        for (int i = 0; i <= r.Length; i++) d[i, 0] = i;
        for (int j = 0; j <= h.Length; j++) d[0, j] = j;
        for (int i = 1; i <= r.Length; i++)
            for (int j = 1; j <= h.Length; j++)
                d[i, j] = Math.Min(Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1),
                                   d[i - 1, j - 1] + (r[i - 1] == h[j - 1] ? 0 : 1));
        return d[r.Length, h.Length] / (double)r.Length;
    }

    private static readonly Dictionary<string, string> Numbers = new() { ["ten"] = "10", ["fifteen"] = "15", ["thirty"] = "30", ["sixty"] = "60" };

    private static string[] Normalise(string s) =>
        new string(s.ToLowerInvariant().Select(ch => char.IsLetterOrDigit(ch) || ch == ' ' ? ch : ' ').ToArray())
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Select(w => Numbers.TryGetValue(w, out var n) ? n : w)
            .ToArray();
}

// Usage: foreach provider, foreach clip: total += Wer.Compute(clip.Reference, await stt.TranscribeAsync(...));
```

Also score the thing users feel: **command accuracy** — the transcript sent through the same Claude structured-output step must produce the expected command JSON ([[Structured Outputs and Tool Use]]).

**Step 3 — read the results.** An illustrative outcome (not measured): local Whisper `base.en` 14% WER / 85% command accuracy; Whisper `small.en` 9% / 92%; a cloud streaming model with keyterms 6% / 97%. The decision that follows: ship `small.en` locally as the default (free, private, ~1 s on a modern CPU for a 3 s clip, paused while a game is foreground), offer cloud "Enhanced voice" in Pro, and spend effort on keyterms — the biggest single gain is usually adding the app's own command and feature names.

**Step 4 — wire the cloud path with a short-lived token.** The app asks your backend for a token (signed-in, licence checked, minutes left), the backend mints a provider token that expires in about 60 seconds, and the app streams microphone frames directly to the provider. Release of the hotkey = end of utterance, so no endpointing tuning is needed. The final transcript then goes to your proxy for the Haiku 5.5 command-mapping call.

**Step 5 — UX and privacy.** A visible "Listening…" pill while the hotkey is held; a setting "Voice: Local (private) / Enhanced (cloud)" with a one-line explanation of what leaves the device; minutes used shown in the account page. An app that may hear secrets would offer the local option only.

**Step 6 — cost check.** 20 commands a day × 3 s × 20 days = 20 minutes per Pro user per month — a few cents at streaming list prices, plus ~$0.004 of Haiku 5.5 for command mapping. Cap at 60 minutes a day per user to stop abuse.

## What great looks like

| Area | Bar |
|---|---|
| Provider choice | Chosen by WER and latency measured on **your** audio (accents, mics, noise, jargon), not a leaderboard |
| Keys | Provider keys only on the server; clients get short-lived tokens scoped to one stream |
| Privacy | Data retention, training use and region documented per provider; opt-outs set; named in the privacy policy |
| Latency | Live dictation shows partial text within ~300–500 ms of speech; final text shortly after end of speech |
| UX | Visible listening state; editable transcript; push-to-talk default; captions for all TTS |
| Cost | Cost per active user per month known; TTS audio cached by text hash where text repeats |
| Robustness | Reconnect logic for streams; graceful fallback to local Whisper or typing |
| Accessibility | TTS speed and voice choice; respects OS screen-reader settings rather than talking over them |

## Measure WER yourself (Python)

Run on 2026-12-01 with Python 3 on two toy sentence pairs (results in the comments). Word error rate = (substitutions + deletions + insertions) / reference words. Normalise text first so punctuation and casing don't count as errors.

```python
import re

def normalise(s: str) -> list[str]:
    s = s.lower().replace("’", "'")
    s = re.sub(r"[^\w\s']", " ", s)
    return s.split()

def wer(reference: str, hypothesis: str) -> float:
    r, h = normalise(reference), normalise(hypothesis)
    d = [[0] * (len(h) + 1) for _ in range(len(r) + 1)]
    for i in range(len(r) + 1): d[i][0] = i
    for j in range(len(h) + 1): d[0][j] = j
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            cost = 0 if r[i - 1] == h[j - 1] else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
    return d[len(r)][len(h)] / max(1, len(r))

# wer("Turn Discord down to fifty percent.", "turn discord down to 50 percent")  -> 0.1667 (1 substitution in 6 words)
# wer("Mute notifications during calls", "mute notifications during calls")   -> 0.0
```

Numbers ("fifty" vs "50") are a classic false error: normalise them consistently (or score both forms) before comparing providers. Build the test set from 30–60 minutes of real audio from your target users, with consent, and score every provider on the same clips.

## TTS cost: cache what repeats

Not run — check before use. Many apps speak the same sentences again and again (UI prompts, lesson phrases, NPC barks). Cache audio by a hash of `(voice, model, settings, text)` and pay once.

```python
import hashlib, pathlib

CACHE = pathlib.Path("tts-cache")

def tts_cached(text: str, voice: str, model: str, synthesize) -> bytes:
    key = hashlib.sha256(f"{voice}|{model}|{text}".encode()).hexdigest()
    path = CACHE / key[:2] / f"{key}.mp3"
    if path.exists():
        return path.read_bytes()
    audio = synthesize(text=text, voice=voice, model=model)   # your provider adapter
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(audio)
    return audio
```

Store the cache in object storage behind a CDN for web and mobile; check the provider's terms allow caching and redistributing generated audio (most allow it for your app's users; **unverified** per provider).

## Second worked example — a language-learning mobile app

**App:** iOS/Android app with 2,000 lesson phrases per language, a "say it back" pronunciation check, and an AI conversation partner.

1. **Lesson audio (TTS).** All 2,000 phrases × 6 languages are synthesised once at build time with a premium voice, reviewed by a native speaker, and shipped or streamed from a CDN. One-time cost ≈ 12,000 phrases × ~40 characters ≈ 480,000 characters → a few dollars to a few tens of dollars depending on provider tier. Zero per-user TTS cost for lessons.
2. **Say it back (STT).** Short clips (2–6 s) go to a streaming STT with a phrase hint / custom vocabulary where supported; the app compares the transcript with the expected phrase using normalised WER and highlights wrong words. A local on-device recogniser handles it offline with lower accuracy.
3. **Conversation partner.** STT → Claude (Haiku 5.5 at `low`, prompt: "reply in simple A2-level Spanish, one or two short sentences, then one question") → streaming TTS starting at the first sentence. Replies aren't cacheable, so this is the metered feature: 20 turns a day free, more on the paid plan.
4. **Privacy.** Audio isn't stored after transcription; the provider's retention and training settings are set to the most private option available; children under the platform's age threshold can't use the conversation partner.
5. **Costs per active paid user per month (planning).** STT: ~20 minutes ≈ $0.10–0.25; Claude: ~600 short turns on Haiku 5.5 ≈ $0.05; TTS for replies: ~600 × 80 characters = 48,000 characters ≈ $0.20–2.40 depending on voice tier. The voice tier is the biggest lever.
6. **Eval.** 40 learner recordings per language with human-marked mistakes; the pronunciation feedback must flag the marked words with ≥ 85% recall without flagging correct words more than 10% of the time.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Picking the provider from a public WER leaderboard | Score on your own users' audio |
| Comparing WER without normalising numbers and punctuation | Normalise first; same rules for every provider |
| Shipping a provider key in a mobile app "for latency" | Short-lived tokens minted server-side |
| Re-synthesising the same sentences every time | Cache audio by hash of voice + model + text |
| Feeding raw markdown or emoji to TTS | Prompt for spoken text; strip symbols |
| Ignoring provider data retention and training defaults | Document, opt out where possible, disclose |
| Assuming Claude takes audio | Transcribe first, then send text |
| No reconnect logic on long streams | Resume with a new token; buffer a short window |

## Pitfalls

| Mistake | Fix |
|---|---|
| Provider key inside the desktop app or Electron renderer | Proxy or short-lived tokens minted server-side |
| Picking by a vendor's WER chart | Score WER on your own 30–60 clips |
| No vocabulary hints, then blaming the model for "jif" vs "GIF" | Keyterms / phrase lists / prompt |
| Regex-parsing commands from raw transcripts | Transcript → Claude with a strict schema of allowed commands |
| Streaming audio continuously "just in case" | Push-to-talk or visible listening state; cap session length |
| Sending markdown to TTS | Strip formatting and prompt for speakable output |
| Synthesising the same fixed phrases every time | Pre-render and cache |
| Forgetting retention and training defaults | Set opt-out flags, use the right regional endpoint, list sub-processors in the privacy policy |
| Cloning a voice without written consent | Don't; use stock or designed voices |
| Free-tier TTS audio shipped in a paid product | Check the commercial-use terms of your plan |
| One provider hard-coded everywhere | `ISpeechToText` / `ITextToSpeech` interfaces, provider chosen in config |

## Checklist
- [ ] Golden set of real clips; WER measured for 2–3 providers plus local Whisper.
- [ ] Keyterms list maintained with product and game names.
- [ ] No provider key on the client; token endpoint or proxy enforces per-user minutes and characters.
- [ ] Data terms read: retention, training opt-out, region, sub-processors; privacy policy updated.
- [ ] Local/offline fallback for sensitive contexts; cloud speech is opt-in with a visible badge.
- [ ] TTS output licence confirmed for commercial use; voices disclosed as synthetic where relevant.
- [ ] Minutes and characters logged per feature and per user, alerts on outliers.

## Quick reference

| Need | Official SDK (.NET / TypeScript), names **unverified** |
|---|---|
| Azure AI Speech | NuGet `Microsoft.CognitiveServices.Speech` / npm `microsoft-cognitiveservices-speech-sdk` |
| Deepgram | NuGet `Deepgram` / npm `@deepgram/sdk` |
| AssemblyAI | NuGet `AssemblyAI` / npm `assemblyai` |
| ElevenLabs | REST or community .NET libs / npm `@elevenlabs/elevenlabs-js` |
| OpenAI audio | NuGet `OpenAI` (`AudioClient`) / npm `openai` |
| Google Cloud | NuGet `Google.Cloud.Speech.V2`, `Google.Cloud.TextToSpeech.V1` / npm `@google-cloud/speech`, `@google-cloud/text-to-speech` |

| Format default | Value |
|---|---|
| STT input | 16 kHz, mono, 16-bit PCM WAV (or raw PCM for streaming) |
| Streaming frame | 20–50 ms |
| Endpointing silence | 300–800 ms (or push-to-talk) |
| TTS output | MP3 44.1 kHz 128 kbps for playback; PCM/Opus for low-latency streaming |

## FAQ

**Is cloud speech worth it if Whisper runs locally?**
For voice commands with push-to-talk, a local small Whisper model is often good enough and free. Cloud earns its place for live dictation, noisy audio, many languages or when users' hardware is weak — measure WER on your own clips first.

**Can Claude take audio directly?**
No. Current Claude models take text, images and PDFs; transcribe first, then send text ([[Voice and Vision Features]]).

**How do I keep the provider key out of the desktop app?**
Mint short-lived tokens on your backend for streaming, or proxy batch uploads through it. The token endpoint is also where you enforce per-user minutes.

**What is a reasonable minutes quota for a Pro plan?**
Start generous for commands (60 min/day) and tighter for dictation, then look at a week of real usage and the p95 user. Speech is usually cheap next to TTS and model tokens.

**Do I have to tell users a voice is synthetic?**
In the EU, the AI Act Article 50 transparency duties have applied since 2026-08-02, including for synthetic audio in many cases; label AI voices where someone could think a human is speaking. Check the final text for your case ([[Privacy, Safety and Prompt Injection Defences]]).

**Can I clone my own voice for the app's narration?**
Yes, with your own consent recorded and a plan that allows commercial use. Never clone anyone else's voice without written permission.

**Which providers offer a specific processing region (UK, EU, US)?**
Azure AI Speech offers UK South, EU and US regions; several others offer EU or US-only endpoints. Region lists change, so confirm on the provider's docs before promising "UK-only" or "EU-only processing" ([[GDPR and Data Protection for Small Apps]]).

**How do I make TTS start speaking before Claude finishes?**
Stream Claude's reply, cut it at sentence ends, and send each sentence to streaming TTS in order; play audio chunks as they arrive (the `sentences()` helper above).

**Which is cheaper per user: STT or TTS?**
Usually STT. Speaking a reply costs more than transcribing the question, especially with premium voices. Cache repeated TTS and keep replies short.

**Can I let a Discord bot transcribe voice channels?**
Technically possible with voice-receive libraries, but it raises consent and platform-policy issues for everyone in the channel. Prefer opt-in, per-user recording commands with clear notices, or stay text-only ([[Discord Bot Security, Permissions and Abuse Prevention]]).

**How do I compare streaming latency fairly?**
Measure time from end of speech to final transcript, and time to first partial, on the same network and region, across 50+ clips; report p50 and p90.

## Unverified / changes fast
- Every price in this note: taken from third-party comparison posts (2026-08 to 2026-09) and memory, which disagree with each other. Re-check vendor pricing pages before setting your prices.
- Model names (Universal-3.5/3.6 Pro, Nova-3, Scribe v2, Flash v2.5, Chirp 3: HD, `gpt-4o-mini-tts`) and their streaming variants.
- Retention defaults, training opt-out flags (`mip_opt_out`), EU/UK/US region availability, and zero-retention eligibility per provider.
- Deepgram `/v1/listen` query parameter names (`keyterm`, `smart_format`), ElevenLabs endpoint path and `model_id` in the code above.
- SDK package names in the quick reference.
- EU AI Act synthetic-media transparency scope and dates. Update 2026-11-28: law-firm summaries confirm Article 50 applies from 2026-08-02 and was not delayed by the Digital Omnibus (Regulation (EU) 2026/1744); systems already on the market before that date reportedly have until 2026-12-02 for the Article 50(2) marking duty. Exact scope for your app is still **unverified**.
- The WER and command-accuracy figures in the worked example are illustrative, not measured.

- Language-app costs are planning ranges from the price roundups in this note, not quotes.
- Provider terms on caching and redistributing TTS audio.

## Real-world references
- [[Algorithms for App Developers - Search, Text and Diff]] — edit distance, the basis of word error rate.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — whisper.cpp/llama.cpp-style local runtimes and LLM apps with voice input.
- [[Reference Repos - Windows Desktop Apps]] — tray apps with global hotkeys for push-to-talk.
- [[Platform Policies and Guidelines Directory]] — store rules on microphone permission and data disclosure.
- [[Standards, RFCs and Specs Every App Developer Meets]] — privacy-law primary texts (EU and UK GDPR, EU AI Act).
- whisper.cpp (the engine under Whisper.net): https://github.com/ggml-org/whisper.cpp
- Azure AI Speech docs: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/
- EU AI Act Article 50 analysis (Goodwin, 2026-08): https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force

## Sources
- https://www.assemblyai.com/blog/speech-to-text-api-pricing — AssemblyAI price points (vendor-authored; checked 2026-11)
- https://dev.to/eli_9c82b7dfe52c1bc371ffe/ai-transcription-pricing-2026-whisper-vs-deepgram-vs-assemblyai-2eec — cross-vendor STT prices (checked 2026-11)
- https://soniox.com/compare/stt/pricing — STT price table dated 2026-09 (vendor-authored; checked 2026-11)
- https://deepgram.com/learn/speech-to-text-api-pricing-breakdown-2025 — Deepgram's own comparison (checked 2026-11)
- https://www.web3aiblog.com/blog/speech-to-text-models-compared-whisper-deepgram-assemblyai-elevenlabs-2026 — model comparison (checked 2026-11)
- https://cloud.google.com/text-to-speech/pricing — Google TTS tiers (search snippet; checked 2026-11)
- https://www.assemblyai.com/blog/tts-api-pricing and https://invideo.io/blog/ai-voice-model-pricing/ — TTS price roundups (checked 2026-11)
- https://dev.to/leanvox/tts-api-pricing-in-2026-i-went-through-every-provider-so-you-dont-have-to-bem — TTS comparison (checked 2026-11)
- https://www.orrick.com/en/Insights/2026/05/EUs-Digital-Omnibus-on-AI-7-Key-Changes-You-Need-to-Know — Article 50 timing and the 2026-12-02 transition for existing systems (search summary, checked 2026-11-28)

- No new external sources fetched on 2026-12-01; the WER function was run locally on toy sentences.

## Related
- [[Voice and Vision Features]] · [[Local and On-Device Models on Windows]] · [[Structured Outputs and Tool Use]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Privacy, Safety and Prompt Injection Defences]] · [[GDPR and Data Protection for Small Apps]]
- [[UX Patterns for AI Features]] · [[Evaluating AI Features - Evals and Golden Sets]] · [[Free vs Pro Feature Splits]]
- [[Hotkeys, Audio, Input and RGB]] · [[Accessibility Checklist]] · [[AI-Powered Apps MOC]]

- [[Mobile Testing in Depth]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Algorithms for App Developers - Search, Text and Diff]]

