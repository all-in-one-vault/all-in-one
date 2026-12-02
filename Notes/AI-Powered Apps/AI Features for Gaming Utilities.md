---
created: 2026-11-28
updated: 2026-12-01
tags: [software, ai, gaming]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "AI features that fit gaming utilities (FPS overlays, launchers, per-game settings optimisers, mod managers, macro tools, streamer tools, Discord gaming bots): a ranked idea list with model and cost, anti-cheat and performance rules, wording that avoids false 'cyber' refusals, and C#/TypeScript code for a hardware-aware settings suggester, overlay screenshot diagnosis and batched patch-note summaries."
use-when: ["adding AI to a gaming utility, overlay, launcher, mod manager or streamer tool", "building per-game settings suggestions", "keeping AI features safe around anti-cheat", "avoiding refusals when a feature talks about hooks, overlays or memory", "making sure AI never costs frame time during gameplay"]
stack: [csharp, dotnet, wpf, typescript, claude-api]
level: intermediate
verified: 2026-11-28
---

# AI Features for Gaming Utilities

> [!summary] TL;DR
> - Best fits: **natural-language settings**, **per-game settings suggestions** from hardware + game, **"why does it stutter?"** from an overlay screenshot + specs, **patch-note summaries**, **mod-conflict explainers**, and a **"works with Claude" MCP server**.
> - AI never touches game memory, never injects, never runs in the game's frame budget. AI changes nothing about anti-cheat risk: the underlying technique decides that.
> - Everything is **user-triggered** while a game runs; nothing captures or uploads automatically.
> - Word prompts around the legitimate job ("graphics settings for smoother frame times") and avoid "hook/inject/bypass" phrasing that can trip the `cyber` classifier; handle `refusal` gracefully and enable fallbacks on Opus/Sonnet.
> - Costs are tiny (Haiku 5.5 for settings and tags, Opus 5.5 at low effort for advice), so a small free quota is affordable.

## Use this note when
- You're adding AI to an FPS overlay, game launcher, per-game settings optimiser, mod manager, macro/keybind tool, streamer tool or Discord gaming bot.
- Read instead: [[Gaming Utility Apps MOC]] for the section overview, [[Anti-Cheat Compatibility Checklist]] and [[Overlays, FPS Counters and Anti-Cheat Safety]] for anti-cheat rules, [[Game Detection and Per-Game Profiles]] and [[Per-Game Profile Data Model and UI]] for the non-AI plumbing, [[AI Feature Ideas Users Love and Hate]] for general product rules.

## Ranked idea list

| # | Feature | Fits | How it works | Model | Cost per use (list price) | Risk |
|---|---|---|---|---|---|---|
| 1 | Natural-language settings ("cap Valorant at 240 and hide the overlay") | Overlays, optimisers, macro tools | Text → enum-constrained intent → your code applies with undo | Haiku 5.5, low effort, structured output | ~$0.0002 | Low |
| 2 | Per-game settings suggestions | Optimisers, launchers | Hardware snapshot + game title + current profile → suggested values with a one-line reason | Sonnet 5.5 or Opus 5.5 at low effort | ~$0.005–0.01 | Low (preview + revert) |
| 3 | "Why does it stutter?" | Overlays, optimisers | User-captured overlay/settings screenshot + specs → ranked likely causes | Opus 5.5 vision, low effort | ~$0.01–0.02 | Low; user action only |
| 4 | Patch-note / update summaries per owned game | Launchers | Nightly Batch over changelogs → "what changed for you" | Haiku 5.5 via Batch (50% off) | <$0.001 per game | Low; web content is untrusted |
| 5 | Mod-conflict explainer | Mod managers | Load order + crash log excerpt → likely conflicting mods and a safe reorder to try | Sonnet 5.5, low effort | ~$0.005 | Low; user applies the reorder |
| 6 | Settings explainer ("what does Low Latency Mode do?") | Any | Help-pane Q&A scoped to your app's topics; cached system prompt | Haiku or Sonnet 5.5 | ~$0.001–0.005 | Low |
| 7 | Voice commands ("start recording", "overlay off") | Overlays, streamer tools | Local Whisper → intent → same path as idea 1 | Whisper.net + Haiku 5.5 | ~$0.0002 | Low; push-to-talk |
| 8 | "Works with Claude" MCP server | Any desktop utility | Claude Desktop/Code drives your app via read tools + confirmed writes | None on your bill | $0 | Medium: writes need host confirmation |
| 9 | Streamer recap / clip titles | Streamer tools | Post-session stats → titles and descriptions | Haiku 5.5 | <$0.001 | Low ([[Streamer Tools Build Guide - Twitch and YouTube]]) |
| 10 | LFG / raid-night summaries | Discord gaming bots | Channel messages the bot can already read → "who's in, what time, which role" | Haiku 5.5 | <$0.001 | Low; respect server permissions |
| 11 | Macro / keybind builder | Macro tools | "Make mouse 4 toggle push-to-talk" → validated keybind config | Haiku 5.5, structured output | ~$0.0002 | Medium: never generate in-game automation that breaks game rules |
| 12 | Performance-tweak myth checker | Optimisers | "Will this registry tweak help?" → explanation grounded in your curated list | Opus 5.5, low effort, grounded list | ~$0.01 | Medium: must refuse to invent tweaks ([[Performance Tweaks - Real vs Placebo]]) |

Start with ideas 1 and 2 (or 5 for a mod manager): click-target output, easy undo and near-zero cost.

## Hard rules

### Anti-cheat
- AI changes nothing about anti-cheat risk; the technique does. Changes through vendor driver APIs, Windows settings or your own process are the safe path; reading game memory, injecting DLLs or drawing inside the game's swap chain are not ([[Anti-Cheat Compatibility Checklist]]).
- Never build an AI feature that inspects a running game process beyond its name/exe path (for detection).
- Screenshots go through Windows capture APIs on user action, never by hooking the game.
- Macro tools: AI may build keybinds and launcher shortcuts; it must not generate input automation that plays the game for the user where the game's rules forbid it.

### Performance
- No local model inference while a game is foreground: pause background AI work (embeddings, tagging, Whisper) when your game detector reports a running game ([[Game Detection and Per-Game Profiles]]).
- Cloud calls are network-only, but still keep them off the UI thread and don't upload during gameplay unless the user asked.
- Respect battery on laptops: defer batch-style work to AC power.

### Privacy
- Hardware snapshots: GPU model, driver version, CPU model, RAM size, monitor refresh rate. No serial numbers, no usernames, no file paths.
- Screenshots: preview + explicit send; crop to the overlay or settings window ([[Voice and Vision Features]]).
- Crash logs and load orders: strip user-folder paths before sending.

### Avoiding false refusals
Gaming utilities brush topics the `cyber` classifier watches. Practical wording:

| Avoid in prompts and UI copy | Use instead |
|---|---|
| "hook into the game", "inject", "bypass anti-cheat" | "apply settings through the GPU driver or Windows" |
| "read game memory to get FPS" | "read the FPS value shown in the overlay screenshot" |
| "exploit", "cheat engine" | "setting", "profile", "tweak" |

- Scope the system prompt to graphics, performance, overlay, mod and profile settings.
- If a user asks about cheats or bypassing anti-cheat, the right answer is a polite decline anyway; design the refusal state ([[UX Patterns for AI Features]]).
- Log refusal categories; if legitimate questions trip `cyber`, rephrase the system prompt and add those cases to your eval set.
- Enable `fallbacks: "default"` (beta) on Opus/Sonnet routes; Haiku 5.5 has no server-side fallback.

## Code: hardware-aware settings suggestion (C#)

The example is a per-game optimiser that controls a few things it can legitimately change itself (frame cap and low-latency mode through the driver profile) and shows in-game settings (upscaler, render scale) as a checklist the user applies.

Not run — check before use.
```csharp
using System.Text.Json;
using Anthropic;
using Anthropic.Models.Messages;

public sealed record HardwareSnapshot(string Gpu, string Driver, string Cpu, int RamGb, int RefreshHz, bool SupportsDlss);
public sealed record SettingsSuggestion(int FpsCap, string Upscaler, int RenderScale, bool LowLatency, string Reason, string Confidence);

public sealed class SettingsSuggester(AnthropicClient client)   // in a shipped app this runs on your proxy
{
    private const string SystemPrompt = """
    You suggest per-game performance settings for a Windows game optimiser.
    Settings: fps_cap 30-360, upscaler off/dlss/fsr/xess, render_scale 50-100 (percent), low_latency on/off.
    Base suggestions on the game's genre and engine, the GPU, CPU, RAM and the monitor refresh rate.
    Competitive shooters usually favour high, stable frame rates and low latency; cinematic games favour image quality at a steady cap.
    Give one short reason the user will see. If you don't know the game, say so in the reason and suggest safe defaults with low confidence.
    """;

    private static readonly Dictionary<string, JsonElement> Schema = new()
    {
        ["type"] = JsonSerializer.SerializeToElement("object"),
        ["properties"] = JsonSerializer.SerializeToElement(new
        {
            fps_cap = new { type = "integer" },
            upscaler = new { type = "string", @enum = new[] { "off", "dlss", "fsr", "xess" } },
            render_scale = new { type = "integer" },
            low_latency = new { type = "boolean" },
            reason = new { type = "string", description = "One sentence, under 25 words" },
            confidence = new { type = "string", @enum = new[] { "high", "medium", "low" } },
        }),
        ["required"] = JsonSerializer.SerializeToElement(new[] { "fps_cap", "upscaler", "render_scale", "low_latency", "reason", "confidence" }),
        ["additionalProperties"] = JsonSerializer.SerializeToElement(false),
    };

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,   // fps_cap -> FpsCap
    };

    public async Task<SettingsSuggestion?> SuggestAsync(string game, HardwareSnapshot hw, CancellationToken ct = default)
    {
        var res = await client.Messages.Create(new MessageCreateParams
        {
            Model = "claude-opus-5-5",            // try claude-sonnet-5-5 / claude-haiku-5-5 only if evals hold
            MaxTokens = 400,
            OutputConfig = new OutputConfig { Effort = Effort.Low, Format = new JsonOutputFormat { Schema = Schema } },
            System = new List<TextBlockParam> { new() { Text = SystemPrompt, CacheControl = new CacheControlEphemeral() } },
            Messages = [new UserMessageParam { Content =
                $"<game>{JsonSerializer.Serialize(game)}</game>\n<hardware>{JsonSerializer.Serialize(hw)}</hardware>" }],
        });
        if (res.StopReason is "refusal" or "max_tokens") return null;

        var json = res.Content.Select(b => b.Value).OfType<TextBlock>().First().Text;
        var s = JsonSerializer.Deserialize<SettingsSuggestion>(json, JsonOpts);
        if (s is null) return null;
        // Ranges aren't expressible in the schema: clamp in code; never cap above the monitor; drop DLSS if unsupported.
        return s with
        {
            FpsCap = Math.Clamp(s.FpsCap, 30, Math.Max(30, hw.RefreshHz)),
            RenderScale = Math.Clamp(s.RenderScale, 50, 100),
            Upscaler = s.Upscaler == "dlss" && !hw.SupportsDlss ? "fsr" : s.Upscaler,
        };
    }
}
```

The system prompt is short (likely under the 512-token cache minimum); add a few examples to cross it if this route is hot. UI: show current vs suggested side by side, **Apply** with a 15-second "Keep these settings?" auto-revert for the settings your app controls, a checklist for the in-game ones, and remember the user's edits as feedback. Opus 5.5 at low effort costs ~$0.01 here; Sonnet 5.5 or Haiku 5.5 are cheaper steps down once your eval set shows they hold quality.

## Code: overlay screenshot diagnosis (TypeScript, server side)

Not run — check before use.
```ts
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

const Diagnosis = z.object({
  likely_causes: z.array(z.object({
    cause: z.string(),
    evidence: z.string().describe("What in the screenshot or specs suggests this"),
    fix: z.string().describe("One safe step, naming settings exactly as shown"),
  })),
  needs_more_info: z.string().nullable(),
});

const client = new Anthropic();

export async function diagnose(pngBase64: string, specs: object) {
  const res = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: zodOutputFormat(Diagnosis) },
    system: "You help PC gamers fix stutter and low FPS using in-game settings, driver settings and Windows settings only. " +
            "Use only what the screenshot and specs show. Give at most 3 causes, safest fix first.",
    messages: [{ role: "user", content: [
      { type: "image", source: { type: "base64", media_type: "image/png", data: pngBase64 } },
      { type: "text", text: `<specs>${JSON.stringify(specs)}</specs>\nWhy might this game stutter?` },
    ] }],
  });
  if (res.stop_reason === "refusal") return { refused: true as const };
  return { refused: false as const, diagnosis: res.parsed_output };
}
```

Whether `client.beta.messages.parse` accepts `fallbacks` with `betas` together is **unverified**; if not, use `client.beta.messages.create` with `output_config.format` and parse the JSON yourself.

## Code: nightly patch-note summaries (TypeScript, Batch API)

Not run — check before use.
```ts
const batch = await client.messages.batches.create({
  requests: ownedGames.map((g) => ({
    custom_id: g.appId,
    params: {
      model: "claude-haiku-5-5",
      max_tokens: 300,
      output_config: { effort: "low" },
      system: [{ type: "text", text: PATCH_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content:
        `<patch_notes source=${JSON.stringify(g.source)}>${JSON.stringify(g.latestNotes.slice(0, 20_000))}</patch_notes>\n` +
        "Summarise for a player in 3 bullets. Mention performance, balance or mod-breaking changes first." }],
    },
  })),
});
// Poll until processing_status === "ended", then key results by custom_id (= appId).
```

`PATCH_PROMPT` includes the untrusted-content policy from [[Privacy, Safety and Prompt Injection Defences]]: patch notes are web content. Fetch them from official sources (Steam news API, publisher feeds; see [[Steam Tools Build Guide]]). A mod manager can reuse the same batch to flag "this patch may break mods X and Y".

## Free vs Pro split idea

| Free | Pro |
|---|---|
| Natural-language settings (Haiku, generous) | Unlimited settings suggestions |
| 5 settings suggestions / month | Screenshot diagnosis (30/month) |
| Patch-note summaries for 3 games | Patch notes for the whole library |
| MCP server read tools | MCP write tools |

Numbers are illustrative; price from measured p90 usage ([[Keys, Cost Control and Abuse Prevention for Paid Apps]], [[Free vs Pro Feature Splits]]).

## Building the hardware snapshot safely

The suggester is only as good as its inputs, and the inputs are where privacy mistakes happen. Collect a small, fixed record and nothing else:

| Field | Windows source | Example | Never include |
|---|---|---|---|
| GPU model | DXGI `IDXGIAdapter1::GetDesc1().Description` or WMI `Win32_VideoController.Name` | "NVIDIA GeForce RTX 4070" | PnP device ID, serial |
| Driver version | WMI `Win32_VideoController.DriverVersion` (map to vendor version in code) | "32.0.15.6614" | Install path |
| CPU model | WMI `Win32_Processor.Name` | "AMD Ryzen 7 7800X3D" | Processor ID |
| RAM | `GlobalMemoryStatusEx` → `ullTotalPhys` rounded to GB | 32 | — |
| Refresh rate | `EnumDisplaySettings` → `dmDisplayFrequency` | 165 | Monitor serial (EDID) |
| Game | Your detector's display name, not the exe path | "Valorant" | `C:\Users\<name>\...` paths |

Keep the snapshot as a record type and serialise only that record, so a later refactor can't leak an extra field by accident. Show the exact JSON in an expandable "What gets sent" panel next to the button ([[UX Patterns for AI Features]]).

### Cost at scale (list prices, 2026-11-28)

| Feature | Calls per active user per month | Model | Approx. cost per user per month |
|---|---|---|---|
| Natural-language settings | 20 | Haiku 5.5 | $0.004 |
| Settings suggestions | 10 | Opus 5.5 low effort | $0.10 |
| Screenshot diagnosis | 3 | Opus 5.5 low effort | $0.05 |
| Patch-note summaries | 30 games × 4 patches | Haiku 5.5 Batch | $0.01 |

So a Pro user who uses everything costs roughly $0.15–0.20 a month; Free users with capped suggestions cost under $0.02. These are arithmetic estimates — measure your own p90 with [[Observability and Usage-Cost Reporting for AI Calls]].

## Worked example

**Scenario:** a Pro user of an example game optimiser launches Helldivers 2 for the first time and clicks **Suggest settings** in the tray flyout.

1. **Detection.** The game detector ([[Game Detection and Per-Game Profiles]]) reports `helldivers2.exe` and maps it to the display name "Helldivers 2". No profile exists, so the flyout shows the button instead of silently calling anything.
2. **Snapshot.** The app builds `HardwareSnapshot("RTX 4070", "566.14", "Ryzen 7 7800X3D", 32, 165, true)` and shows it under "What gets sent".
3. **Call.** The app sends the snapshot and game name to your proxy, which runs `SettingsSuggester.SuggestAsync` (code above) with the user's licence token for quota checks ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
4. **Result.** The proxy returns `{ fps_cap: 120, upscaler: "dlss", render_scale: 67, low_latency: true, reason: "Large co-op battles are CPU- and GPU-heavy: DLSS Quality and a 120 cap keep frame times even.", confidence: "medium" }`.
5. **Preview.** Current vs suggested values appear side by side; upscaler and render scale appear as an in-game checklist. The user clicks **Apply**.
6. **Timed revert.** A toast asks "Keep these settings?" with a 15-second countdown; if nothing is clicked, the previous frame cap and latency setting are restored.
7. **Feedback.** If the user later raises the cap from 120 to 144, the app records `(game, suggested, final)` locally and, only with consent, sends that triple to your eval store. Over weeks this becomes a golden set of real preferences per genre ([[Evaluating AI Features - Evals and Golden Sets]]).

The revert and feedback part, as a WPF view-model sketch. Not run — check before use.

```csharp
public sealed class SuggestionApplier(IProfileStore store, IDriverProfileApplier driver, IFeedbackLog feedback)
{
    public async Task ApplyWithRevertAsync(string game, SettingsSuggestion s, Func<TimeSpan, Task<bool>> askKeep)
    {
        var previous = store.Get(game) ?? store.Get("default")!;
        var proposed = previous with { FpsCap = s.FpsCap, LowLatency = s.LowLatency };   // only what the app controls

        await driver.ApplyAsync(game, proposed);              // vendor driver profile / Windows only, never in-game
        bool keep = await askKeep(TimeSpan.FromSeconds(15));  // toast with countdown; false on timeout

        if (!keep)
        {
            await driver.ApplyAsync(game, previous);
            feedback.Record(game, s, accepted: false);
            return;
        }
        store.Save(game, proposed with { Source = "ai-suggested" });
        feedback.Record(game, s, accepted: true);
    }
}
```

**What to measure after two weeks:** accept rate (kept after the countdown), edit distance between suggested and final values, and how often users revert within a day. If shooters are always edited upwards, adjust the genre guidance in the system prompt and re-run the eval set before changing models.

## Other gaming tools, same rules

| Tool | Good first AI feature | Watch-out |
|---|---|---|
| FPS overlay | Screenshot diagnosis (idea 3) | Overlay data only from your existing anti-cheat-safe source |
| Game launcher / library | Patch-note summaries, "what should I play tonight?" from the user's backlog | Store pages and notes are untrusted text |
| Mod manager | Mod-conflict explainer (idea 5) | Never auto-download mods the model names; link to the official mod page |
| Macro / keybind tool | Keybind builder (idea 11) | Respect each game's automation rules |
| Streamer tool | Clip titles and recaps (idea 9) | Chat logs contain other people's messages; summarise, don't store |
| Discord gaming bot | LFG summaries (idea 10) | Only read channels the bot was given; rate-limit per guild ([[Discord Bots Build Guide]]) |

## Roblox note
Roblox games run Luau on Roblox servers and can't call the Claude API with your key safely from client scripts; any AI there goes through `HttpService` from server scripts to your own proxy, within Roblox's rules. That's outside this note; see [[AI Inside Roblox Games]] and [[Roblox Development MOC]].

## What great looks like

- [ ] Zero AI work on the game's process or frame budget: no injection, no memory reads, no hooks, no AI calls on the render thread; the overlay's own frame-time cost is measured with AI on and off and is unchanged.
- [ ] Every capture is user-triggered with a preview; nothing uploads automatically while a game runs.
- [ ] The hardware snapshot is an allowlist of fields (CPU model, GPU model and driver version, RAM size, display mode, OS build) — no serials, usernames, MAC addresses or installed-app lists.
- [ ] Suggestions are proposals with a diff ("Shadows: Ultra → High"), applied by your code through the game's config or the app's own profile system, with one-click revert.
- [ ] Advice never touches anti-cheat-protected files or memory, and the prompt scopes the model to settings, drivers and OS options.
- [ ] Refusal state designed and logged by category; false-refusal rate on legitimate gaming questions < 2% on the eval set.
- [ ] Costs per active user measured; free quota sized from p90.
- [ ] Works offline or with AI off: the manual settings pages and presets stay fully usable.

## Python: cross-platform hardware snapshot for a launcher, bot or companion app

Not run — check before use. Allowlisted fields only. GPU detection uses `nvidia-smi` when present; AMD/Intel and macOS need their own probes (left as `None` here rather than guessed).

```python
import json, platform, shutil, subprocess
import psutil   # pip install psutil

def gpu_nvidia() -> dict | None:
    exe = shutil.which("nvidia-smi")
    if not exe:
        return None
    out = subprocess.run([exe, "--query-gpu=name,driver_version,memory.total", "--format=csv,noheader,nounits"],
                         capture_output=True, text=True, timeout=5)
    if out.returncode != 0 or not out.stdout.strip():
        return None
    name, driver, mem = [x.strip() for x in out.stdout.splitlines()[0].split(",")]
    return {"model": name, "driver": driver, "vram_mb": int(mem)}

def snapshot() -> dict:
    return {
        "os": f"{platform.system()} {platform.release()}",          # e.g. "Windows 11", "Linux 6.8"
        "cpu": platform.processor() or platform.machine(),
        "cores_logical": psutil.cpu_count(logical=True),
        "ram_gb": round(psutil.virtual_memory().total / 2**30),
        "gpu": gpu_nvidia(),                                         # None = unknown, don't guess
        "on_battery": (b := psutil.sensors_battery()) is not None and not b.power_plugged,
    }

print(json.dumps(snapshot(), indent=2))
```

Show the JSON to the user before the first send ("This is what we share about your PC"). On Linux and Steam Deck, add the Proton/compatibility-layer version only if the user opts in; see [[Linux and Steam Deck Display and Colour Control]].

## More gaming surfaces

| Surface | Good AI feature | Rule specific to it |
|---|---|---|
| Discord gaming bot | `/build <class>` from the game's current patch data with sources; LFG post writer; patch-notes digest per channel | Answers must cite patch version; disable mentions; per-guild cap ([[Discord Bot Features That Make a Great Bot]]) |
| Mobile companion app | Photo of the TV/monitor's settings screen → suggested settings; voice "what's my next quest?" from the game's public API | No background capture; respect platform data-safety forms |
| Mod manager | Crash-log explainer that names the conflicting mods from the load order | Redact usernames and paths; never auto-delete mods; propose a load-order change with revert |
| Streamer tool | Clip titles and chapter markers from the stream transcript after the stream | Post-stream only; never real-time moderation without a human |
| Speedrun / practice tool | Explain split-time losses from the user's own split files | Local data only; no "optimise my inputs" macro features |
| Game launcher | Library tagging ("cosy co-op under 10 hours") and "what changed" summaries | Batch overnight; summaries cite patch notes |

## Second worked example — a Discord `/build` helper for a live-service game

**Feature:** players type `/build ranger solo` and get a short build recommendation for the current patch, with sources, in a community server of a game that patches every two weeks.

1. **Ground truth, not memory.** The model's training data is months old and the game patches fortnightly. A nightly job pulls the game's public patch notes and item data (where the publisher's terms allow it), chunks them with the patch version in each chunk's metadata, and indexes them ([[RAG - Embeddings, Chunking and Vector Stores]]).
2. **Prompt.** "Recommend a build using only the items and skills in `<sources>`. Name the patch version. If the sources don't cover the class or mode, say so." Untrusted-content policy for community-written guides.
3. **Output.** Structured: `{patch, items: [...], skills: [...], playstyle: string ≤ 60 words, sources: [chunk ids]}`; code renders it as an embed with source links and checks every item name exists in the current item table (drops the answer and says "I couldn't build a reliable answer" if any don't).
4. **Model and cost.** Sonnet 5.5 at `low`, ~5,000 input tokens (mostly cached instructions) + 300 output ≈ $0.004 per call; 30 calls per user per day cap; per-guild monthly cap tied to the bot's Premium tier.
5. **Patch day.** When a new patch lands, the bot marks cached answers stale, re-indexes within an hour, and replies "Patch 4.2 just dropped — answers may lag for up to an hour" until the index finishes.
6. **No cheating territory.** The bot answers builds and strategy; requests about exploits, macros or bypassing anti-cheat get a short decline aligned with the server rules.
7. **Eval.** 50 class/mode combinations with answers written by experienced players for the current patch; a code check that every named item exists in the patch; a judge for "sensible for the mode". Re-run on every patch.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Suggesting "AI-powered aim assist / auto-play" features | Out of scope and against most games' rules; stick to settings, info and post-game analysis |
| Reading game memory to "give the AI context" | Use screenshots the user takes, public APIs, config files and logs |
| Answering game questions from the model's memory | Ground in current patch data with sources and the patch version |
| Running AI inference inside the overlay's render loop | Separate process/thread; overlay just shows results |
| Uploading the full hardware inventory | Allowlisted snapshot shown to the user first |
| Prompt words like "inject", "hook", "bypass" in system prompts | Describe the legitimate settings job |
| Applying suggested settings silently | Diff, confirm, revert |
| One model for everything | Haiku for tagging and settings search, Sonnet/Opus for diagnosis |

## Pitfalls

| Mistake | Fix |
|---|---|
| Auto-capturing the screen during play | User action only |
| Local inference while a game is foreground | Pause on game detection |
| Prompts full of "hook/inject" | Describe the legitimate job |
| Applying suggestions immediately | Preview + timed auto-revert |
| Trusting suggested values | Clamp to monitor refresh and supported features |
| Summarising patch notes with tools enabled | No tools in that call; untrusted content |

## Checklist
- [ ] Every AI action is user-triggered while games run; background AI paused on game detection.
- [ ] No memory reading, injection or in-game rendering anywhere in the AI path.
- [ ] Prompts scoped to graphics/performance/mod settings; refusal state designed; fallbacks on Opus/Sonnet.
- [ ] Suggestions previewed, clamped, revertible; feedback logged to evals.
- [ ] Hardware snapshot has no identifiers; logs have no user paths.
- [ ] "What gets sent" panel shows the exact JSON for every call.
- [ ] Per-user monthly cost estimated and checked against the Pro price.

## FAQ

**Can an AI feature get users banned by anti-cheat?**
Not by being AI. Bans come from techniques such as memory reads, DLL injection or drawing in the game's swap chain. If the AI only chooses values that your existing driver/Windows code applies, the risk is the same as the non-AI app ([[Anti-Cheat Compatibility Checklist]]).

**Should I run a local model so it works offline?**
For idea 1 (settings mapping) a small local model can work, but pause it whenever a game is in the foreground. Settings advice and vision need a cloud model to be useful today ([[Local and On-Device Models on Windows]]).

**Why did the model refuse a normal question about overlays?**
Words like "hook", "inject" and "bypass" can trip the `cyber` safety classifier. Rephrase the system prompt around the legitimate settings job, log the refusal category, and add the case to your evals.

**Which model should the settings suggester use?**
Start with Opus 5.5 at low effort to set the quality bar, then test Sonnet 5.5 and Haiku 5.5 on the same golden set; ship the cheapest one that matches ([[Choosing Models and Providers]]).

**Can I read FPS from the game to give better advice?**
Only from a user-provided screenshot or from your own overlay's existing, anti-cheat-safe data source. Don't add new ways of reading the game process for the AI feature ([[Overlays, FPS Counters and Anti-Cheat Safety]]).

**How do I stop patch notes from manipulating the model?**
Treat them as untrusted: wrap them in tags, give that call no tools, and only display the summary as text. Prompt injection in patch notes is unlikely but cheap to defend against ([[Privacy, Safety and Prompt Injection Defences]]).

**Is it OK to call the API straight from the WPF app?**
No — a key in a desktop binary will be extracted. Put calls behind your own proxy that checks the licence and quota ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

**Does an MCP server need an AI budget?**
No. The user's own Claude subscription pays for the model; your server just exposes tools. Keep write tools behind confirmation ([[Building an MCP Server for Your App]]).

**Can AI features get a player banned?**
The AI itself doesn't; the technique does. Reading or writing game memory, injecting into the game process or automating inputs is what anti-cheat detects. Screenshot-based advice, config-file edits made with the game closed, and public APIs are the safe routes ([[Anti-Cheat Compatibility Checklist]]).

**How do I keep game answers current after a patch?**
Retrieval over the current patch notes and item data with the patch version in every chunk, plus a stale-answer notice on patch day. Don't rely on the model's training data for anything patch-specific.

**Is it OK to scrape a game's wiki for a bot?**
Check the wiki's licence and terms; many community wikis use CC BY-SA, which requires attribution and share-alike for reused text. Link sources in every answer.

**What about Steam Deck and Linux players?**
Ask for the compatibility layer and display mode in the snapshot (opt-in), and keep suggestions to settings that exist on that platform. Test the snapshot code on Linux; `platform.processor()` is often empty there.

## Unverified / changes fast
- Combining `fallbacks` with `messages.parse` on the beta endpoint.
- The Windows sources for the hardware snapshot (DXGI, WMI `Win32_VideoController`, `Win32_Processor`) are from memory and **unverified** for 2026 driver stacks; check on a real machine.
- Whether a vendor driver profile API can set the frame cap and low-latency mode for your target GPUs; check the vendor SDK.
- Per-user monthly cost table is arithmetic, not measured.
- Refusal behaviour on gaming topics varies by model version; measure with your eval set.
- Cost-per-use figures are list-price arithmetic.

- `nvidia-smi` query fields are stable in recent drivers but not re-checked for 2026 releases.
- Build-helper costs are list-price arithmetic.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — open-source overlays, launchers and hardware tools to study for safe capture and settings plumbing.
- [[Reference Repos - Windows Desktop Apps]] — tray apps and WPF/WinUI patterns for the flyout and toast UI.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how desktop tools separate a privileged core from UI.
- [[Official Documentation Directory]] — links to Microsoft DXGI and WMI docs.
- Anthropic vision docs: https://platform.claude.com/docs/en/build-with-claude/vision
- Anthropic refusals and fallback docs: https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback
- Microsoft DXGI overview: https://learn.microsoft.com/en-us/windows/win32/direct3ddxgi/d3d10-graphics-programming-guide-dxgi

## Sources
- https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback.md — refusal categories, fallbacks (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/structured-outputs.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/vision.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/batch-processing.md (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/pricing.md (checked 2026-11)

- https://psutil.readthedocs.io/ — CPU, memory and battery APIs used in the snapshot (not re-checked 2026-12-01)

## Related
- [[Gaming Utility Apps MOC]] · [[Anti-Cheat Compatibility Checklist]] · [[Overlays, FPS Counters and Anti-Cheat Safety]]
- [[Game Detection and Per-Game Profiles]] · [[Per-Game Profile Data Model and UI]] · [[Streamer Tools Build Guide - Twitch and YouTube]]
- [[Building an MCP Server for Your App]] · [[Voice and Vision Features]] · [[Steam Tools Build Guide]]
- [[AI Feature Ideas Users Love and Hate]] · [[AI Inside Roblox Games]] · [[AI-Powered Apps MOC]]

- [[Discord Bot Features That Make a Great Bot]] · [[Linux and Steam Deck Display and Colour Control]] · [[Sleek Game and Roblox UI References]]

