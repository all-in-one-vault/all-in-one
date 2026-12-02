---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, models]
source: claude-chat
cssclasses: [sec-ai]
type: reference
summary: "Current Claude line-up with prices, limits, thinking/effort rules and removed parameters, plus a per-feature model picker, latency levers and a cloud vs platform vs local provider decision guide."
use-when: ["picking a model and effort for a new AI feature", "estimating per-call cost before building", "migrating code from older Claude models or tutorials", "deciding between the Claude API, Bedrock/Vertex/Foundry and a local model", "making a feature faster"]
stack: [claude-api]
level: intermediate
verified: 2026-12-01
---

# Choosing Models and Providers

> [!summary] TL;DR
> - Default to **`claude-opus-5-5`** ($4 / $20 per MTok, 1M context, 128K output). Use `claude-sonnet-5-5` ($2 / $10) or `claude-haiku-5-5` ($0.10 / $0.50) per route **only where evals hold**.
> - Set `output_config.effort` explicitly per route. Defaults differ: `medium` on Opus 5.5 and Haiku 5.5, `high` on Sonnet 5.5.
> - Removed on current models: `temperature`/`top_p`/`top_k`, assistant prefill, `budget_tokens`, forced `tool_choice`. Effort + structured outputs replace them.
> - `stop_reason: "refusal"` is a normal HTTP 200 outcome. Turn on server-side `fallbacks: "default"` (beta) for Opus and Sonnet routes.
> - Try the strongest model at **lower effort** before building a cheap-model cascade: one model = one cache, fewer moving parts.

## Use this note when
- You are choosing which model, effort and provider a feature uses, or estimating cost per call.
- You inherited code that sends `temperature`, prefill or thinking budgets.
- Read instead: [[Prompt Caching, Batches and Token Counting]] for cost mechanics, [[Local and On-Device Models on Windows]] for offline models, [[Evaluating AI Features - Evals and Golden Sets]] to prove a choice.

## The current Claude line-up (27 Nov 2026)

| | Claude Opus 5.5 | Claude Sonnet 5.5 | Claude Haiku 5.5 |
|---|---|---|---|
| API ID | `claude-opus-5-5` | `claude-sonnet-5-5` | `claude-haiku-5-5` |
| Positioning (Anthropic) | Default for most workloads; long agentic coding and knowledge work | Best speed/intelligence balance for everyday coding, agent and enterprise work | High-volume, latency-sensitive: classification, extraction, routing |
| Input / output per 1M tokens | $4 / $20 | $2 / $10 | $0.10 / $0.50 (prompts up to 100K tokens); $0.50 / $2.50 above |
| Cache read (per 1M) | $0.20 (0.05x) | $0.10 (0.05x) | ~$0.01 (0.1x) |
| 5-min / 1-hour cache write | $5 / $8 (1.25x / 2x) | $2.50 / $4 | $0.125 / $0.20 |
| Batch API | 50% off ($2 / $10) | 50% off ($1 / $5) | 50% off ($0.05 / $0.25) |
| Context / max output | 1M / 128K | 1M / 128K | 1M / 128K |
| Thinking | Adaptive, always on (`disabled` = 400) | Adaptive; `{type: "between_tools"}` turns up-front thinking off (only at `high` or below) | Adaptive; `disabled` allowed at `high` or below |
| Default effort | `medium` | `high` (levels recalibrated) | `medium` |
| Fast mode | Yes, `speed: "fast"`, $8 / $40 | No | No |
| Server-side refusal fallback | Yes (beta) | Yes (beta; `"default"` form preferred) | No |
| Latency (relative) | Moderate | Fast | Fastest |
| Knowledge cutoff | Jun 2026 | Jun 2026 | Jun 2026 |

### The rest of the catalogue (for reference)

| Model | ID | Input / output per MTok | When |
|---|---|---|---|
| Claude Fable 5.2 | `claude-fable-5-2` | $8 / $40 (cache read $0.20) | Hardest long-horizon reasoning; thinking always on; 30-day retention required (not ZDR) |
| Claude Fable 5.1 | `claude-fable-5-1` | $10 / $50 | Superseded by 5.2 |
| Claude Opus 5 | `claude-opus-5` | $5 / $25 | Previous Opus; also the array-form fallback for Sonnet routes is `claude-sonnet-5` |
| Claude Opus 4.8 | `claude-opus-4-8` | $5 / $25 | Common fallback target in the array form |
| Claude Sonnet 5 | `claude-sonnet-5` | $2 / $10 | Previous Sonnet |
| Claude Sonnet 4.6 | `claude-sonnet-4-6` | $3 / $15 | Older; still takes sampling params on old API versions |
| Claude Haiku 4.5 | `claude-haiku-4-5` | $1 / $5, 200K context | 10x the price of Haiku 5.5; migrate |

Model IDs are complete as written: never append date suffixes. For live capability data (context window, output cap, features), call the Models API (`client.models.retrieve("claude-opus-5-5")` → `max_input_tokens`, `max_tokens`, `capabilities`).

Other facts that change how you design:
- Current models take **text, images and PDFs in, text out**. No audio input is documented, so speech goes through a separate speech-to-text step ([[Voice and Vision Features]]).
- Anthropic has **no embedding model**; its docs point to Voyage AI ([[RAG - Embeddings, Chunking and Vector Stores]]).
- The tokenizer introduced with Opus 4.7 (used by all current models) produces roughly 1x–1.35x as many tokens as Opus 4.6 / Sonnet 4.6 / Haiku 4.5 for the same text. Re-baseline with token counting rather than guessing.
- Priority Tier is **not** supported on Opus 5.5, Sonnet 5.5 or Haiku 5.5.

## Decision guide: model and effort per feature

Use the cheapest configuration that passes your evals ([[Evaluating AI Features - Evals and Golden Sets]]), per route:

| Feature shape | Start with | Effort | Notes |
|---|---|---|---|
| Classify, tag, route, screen input | Haiku 5.5 | `low` | Structured output; huge volume headroom |
| Extract fields from text or a receipt image | Haiku 5.5 → Sonnet 5.5 if accuracy is short | `low`/`medium` | JSON schema output |
| Chat assistant inside the app | Opus 5.5 or Sonnet 5.5 | `low` | Anthropic's guidance for Sonnet 5.5 chat is `low` (or `medium`) |
| Explain an error, write a script, plan | Opus 5.5 | `medium` (default) | Raise only if evals show a gain |
| Agent with tools over many steps | Opus 5.5 (Sonnet 5.5 at `medium` for cheaper runs) | `medium`/`high` | Large `max_tokens`, stream, task budget |
| Sub-agent / bulk reader inside an agent | Haiku 5.5 or Sonnet 5.5 | `low` | Fewer, consolidated tool calls at low effort |
| LLM judge in evals | A different, stronger model than the one graded | `medium` | Opus 5.5 grading Haiku/Sonnet output |
| Nightly summaries, bulk re-tagging | Any, via Batch API | as low as passes | 50% off; results within the batch window |
| Hardest reasoning where cost doesn't matter | Fable 5.2 at `high` | `high` | Only where measured gains justify 2x Opus price |

Anthropic's own advice: measure the most capable model at a lower effort before building a cheap-model cascade, because caches are model-scoped (a cascade forfeits cache reuse) and newer models at low effort often match older ones at high effort. Judge **cost per completed task**, not per request: a cheap request that needs retries isn't cheap.

## The parameters that matter (current API)

| Parameter | What it does | Gotchas |
|---|---|---|
| `output_config.effort` | `low` / `medium` / `high` / `xhigh` / `max`. Controls thinking depth **and** how many tool calls and words it spends | Not a hard budget, not a length knob. Changing top-level effort mid-conversation invalidates the messages cache (a per-message effort system message, beta, avoids that) |
| `thinking` | `{type: "adaptive"}` is the only "on" mode on 5.5 models | Opus 5.5 rejects `disabled` and `budget_tokens` with a 400. Sonnet 5.5 uses `{type: "between_tools"}` to skip up-front thinking (only at `high` or below, no other fields) |
| `thinking.display` | `"summarized"` returns a readable summary; default is `"omitted"` (empty thinking text). `"updates"` (beta) returns short progress notes between tool calls | Thinking is billed as output either way |
| `max_tokens` | Hard cap on thinking plus reply | Too low truncates (`stop_reason: "max_tokens"`). ~16K non-streaming, ~64K streaming are sane defaults; ~256 for classification |
| `output_config.format` | JSON-schema structured output | See [[Structured Outputs and Tool Use]]; incompatible with citations |
| `cache_control` | Prompt caching, top-level or per block | Minimum cacheable prefix is 512 tokens on the 5.5 models |
| `temperature` / `top_p` / `top_k` | **Gone.** Opus 5.5 rejects them, and from API version `2026-10-21` every model does | Steer style in the prompt |
| `tool_choice` | `auto` and `none` work | Forced `any` / `tool` returns 400 on Opus 5.5 and Sonnet 5.5 (also on `count_tokens` and batches); use structured outputs or `strict` tools |
| Assistant prefill | — | Returns 400 on current models; use structured outputs |
| `fallbacks` (beta) | Server-side retry of a **refused** request on another model | Needs `betas: ["server-side-fallback-2026-07-01"]`; `"default"` lets Anthropic pick. Not on batches; not on Haiku 5.5 |
| `speed: "fast"` | Up to 2.5x output tokens/second on Opus 5.5 at $8 / $40 | Separate rate limits; not with Batch; switching speed invalidates the cache |
| `inference_geo` | Top-level, e.g. `"us"`: where inference runs | `usage.inference_geo` reports it |
| `output_config.task_budget` (beta) | Advisory token budget for an agent loop (minimum 20,000) | Beta `task-budgets-2026-03-13`; different from `max_tokens` |

### Refusals are a normal response, not an error

The 5.5 models run safety classifiers. A declined request comes back with HTTP 200, `stop_reason: "refusal"` and `stop_details.category`. Opus 5.5 categories include `cyber`, `bio` and `reasoning_extraction`; Sonnet 5.5 can decline in `cyber`, `bio`, `frontier_llm`, `reasoning_extraction` and `general_harms`; the category can also be `null`. Always check `stop_reason` before reading `content`. Some declines are billed even with no output, and benign work can trigger `cyber` (relevant to gaming utilities that talk about memory, hooks or injection), so:
- turn on server-side `fallbacks: "default"` for Opus and Sonnet routes;
- show a polite "can't help with that here" state ([[UX Patterns for AI Features]]);
- log the category so you can rephrase prompts that trip it ([[AI Features for Gaming Utilities]] has wording tips).

## Latency levers (in the order to try)

| Lever | Effect | Cost |
|---|---|---|
| Stream | First token in ~1–2 s instead of waiting for the whole reply | Free |
| Lower effort | Less thinking before the first visible token | Free; check evals |
| Prompt caching | Cached prefixes cut time to first token on long prompts | Cheaper |
| Shorter output (prompt for length, smaller `max_tokens`) | Output time is usually the biggest share | Cheaper |
| Smaller model (Haiku 5.5) | Fastest tier | Cheaper; check evals |
| Fast mode (Opus 5.5) | Up to 2.5x output speed | 2x price |
| Message threads (beta `message-threads-2026-08-12`) | Long loops send only new messages, lower time to first token | Same price; not with compaction or batches |
| Parallel tool calls | Fewer round trips in agents | Free |
| Pre-warm the cache with `max_tokens: 0` at app start | First real request hits a warm cache | One cache write |

## Choosing a provider

| Option | When | Trade-off |
|---|---|---|
| **Claude API (first-party)** | Default | Newest features first (fallbacks, Managed Agents, MCP connector, threads) |
| **Claude Platform on AWS / Claude on Google Cloud (Anthropic managed)** | You want AWS/GCP billing with Anthropic-operated parity | Check `platform-availability` per feature |
| **Amazon Bedrock** (`AnthropicBedrockMantle` client) | Customer insists on AWS | Model IDs get `anthropic.` prefix (Fable 5.2: `global.anthropic.claude-fable-5-2`); partner pricing; no server-side fallbacks (client middleware instead); 5 MB image cap |
| **Vertex AI** | Customer insists on GCP | Bare model IDs; only basic web search; no web fetch; no Managed Agents |
| **Microsoft Foundry** | Azure shops | Billed via Microsoft Marketplace at API rates; fast mode is a separate `-fast` deployment |
| **Local model** (Windows ML, Foundry Local, llama.cpp, Ollama) — provider-neutral | Offline, private, free per call | Much weaker, hardware-dependent; see [[Local and On-Device Models on Windows]] |
| **Hybrid**: local first, cloud on demand | Privacy-sensitive apps (private journals, health trackers, authenticators) | Two code paths to test with the same evals |

A useful trick for hybrids: Ollama and llama.cpp's `llama-server` both expose an Anthropic-compatible `/v1/messages` endpoint, so one Anthropic SDK client can talk to either Claude or a local model by changing the base URL (feature coverage is partial).

## Worked cost examples (Claude API list prices)

| Call | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|
| 1,500 in + 500 out (no cache) | $0.016 | $0.008 | $0.0004 |
| Same with a 1,200-token cached system prompt (read) | ~$0.0115 | ~$0.0057 | ~$0.0003 |
| 1080p screenshot (2,691 tokens) + 300 out | ~$0.017 | ~$0.0084 | ~$0.0004 |
| 100K-token document summary, 2K out | $0.44 | $0.22 | $0.011 |

Thinking tokens are billed as output and are on by default; log real `usage` for a week before setting quotas ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

## Model lifecycle: keeping a shipped app working

Models are retired and parameters change; a desktop app installed for three years will outlive several model generations.

| Risk | What happens | Defence |
|---|---|---|
| Model retirement | Requests to the retired ID start failing | Model ID lives in **server config**; the desktop app never names a model |
| API version bump (`anthropic-version`) | Old parameters (e.g. sampling params from `2026-10-21`) return 400 | Pin the SDK, read its changelog before upgrading, run evals after |
| Behaviour shift on a new model | Same prompt, different tone/length/refusals | Golden set runs on every model change; keep the old ID as a 1-click rollback |
| Price change | Margins move | Pricing table in config, cost computed from `usage` × config, alert on cost per accepted result |
| Feature removed on a model | e.g. fast mode on Opus 4.8 ended on 2026-11-30 (`speed: "fast"` on it now returns an error) | Feature flags per route; check platform availability before relying on a beta |

Rule of thumb: re-run the eval set and review cost per accepted result **every time** you change model, effort, SDK major version or API version — and never more than one of those at once.

## Worked example

**Goal:** choose models for three routes in three example projects, by measurement rather than by hunch.

| Route | App | Shape |
|---|---|---|
| A. "Describe it" settings search | A desktop utility (or a Discord bot's command parser) | Map text → closed settings catalog (structured output) |
| B. Explain an import error | An invoicing app (metadata only: file headers, error code — no customer data) | Short diagnostic paragraph |
| C. Weekly changelog summaries | A SaaS product's website | 30 changelog entries → 5 bullets, overnight |

**Step 1 — golden sets.** 50 cases for A (with expected actions), 30 for B (with a rubric graded by Opus 5.5 at `medium`), 10 for C (rubric: no invented changes, ≤ 5 bullets). See [[Evaluating AI Features - Evals and Golden Sets]].

**Step 2 — run a small grid.** Same prompts, five configurations. Not run — check before use.

```typescript
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic();

type Config = { model: string; effort: "low" | "medium" | "high" };
const grid: Config[] = [
  { model: "claude-opus-5-5", effort: "medium" },
  { model: "claude-opus-5-5", effort: "low" },
  { model: "claude-sonnet-5-5", effort: "medium" },
  { model: "claude-sonnet-5-5", effort: "low" },
  { model: "claude-haiku-5-5", effort: "low" },
];
// $ per token, from your server config (list prices on 2026-11-28)
const PRICE: Record<string, { in: number; out: number }> = {
  "claude-opus-5-5": { in: 4e-6, out: 20e-6 },
  "claude-sonnet-5-5": { in: 2e-6, out: 10e-6 },
  "claude-haiku-5-5": { in: 0.1e-6, out: 0.5e-6 },
};

export async function runGrid(cases: { input: string; pass: (out: string) => boolean }[], system: string) {
  for (const cfg of grid) {
    let passed = 0, cost = 0;
    for (const c of cases) {
      const res = await client.messages.create({
        model: cfg.model,
        max_tokens: 2000,
        output_config: { effort: cfg.effort },
        system,
        messages: [{ role: "user", content: c.input }],
      });
      cost += res.usage.input_tokens * PRICE[cfg.model].in + res.usage.output_tokens * PRICE[cfg.model].out;
      const text = res.stop_reason === "refusal" ? "" :
        res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
      if (c.pass(text)) passed++;
    }
    console.log(`${cfg.model} @${cfg.effort}: ${passed}/${cases.length} passed, ` +
      `$${(cost / Math.max(passed, 1)).toFixed(5)} per passed case`);
  }
}
```

**Step 3 — read the results as cost per passed case.** An illustrative outcome (not real measurements) and the decision it would lead to:

| Route | Opus 5.5 med | Opus 5.5 low | Sonnet 5.5 low | Haiku 5.5 low | Pick |
|---|---|---|---|---|---|
| A (50) | 49 | 49 | 48 | 47 | Haiku 5.5 low — 94% at about 1/40th the cost; the 3 misses are "no matching setting" cases, fixed by better catalog descriptions |
| B (30) | 29 | 28 | 27 | 21 | Sonnet 5.5 low — Haiku's misses are wrong diagnoses, which cost support tickets |
| C (10) | 10 | 10 | 10 | 9 | Haiku 5.5 via **Batch** — overnight, 50% off, failures are caught in review before publishing |

**Step 4 — write the decision down** in the route's config with the date, eval score and cost per passed case, so the next model release has a baseline to beat. Re-run the grid when Anthropic ships a new model; don't switch without it.

**Step 5 — provider check.** All three routes stay on the first-party Claude API: they need `fallbacks` (route B) and Batch (route C), and nothing requires AWS/Azure billing. Features that must stay on the device (a private journal's search, an authenticator's anything) are covered in [[Local and On-Device Models on Windows]].

## Confirmed on 2026-12-01 (models overview page)

| Fact | Fable 5.2 | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|---|
| Price in / out per MTok | $8 / $40 | $4 / $20 | $2 / $10 | from $0.10 / from $0.50 |
| Cache read | 2.5% of input | 5% | 5% | 10% |
| Thinking | Adaptive, always on | Adaptive, always on | Adaptive | Adaptive |
| Default effort | `high` | `medium` | `high` | `medium` |
| Context / max output | 1M / 128K | 1M / 128K | 1M / 128K | 1M / 128K |
| Reliable knowledge cutoff | Jun 2026 | Jun 2026 | Jun 2026 | Jun 2026 |
| Retirement (Anthropic-operated platforms) | not sooner than 2027-11-09 | not sooner than 2027-09-22 | not sooner than 2027-09-28 | not sooner than 2027-10-07 |
| Bedrock ID | `global.anthropic.claude-fable-5-2` | `anthropic.claude-opus-5-5` | `anthropic.claude-sonnet-5-5` | `anthropic.claude-haiku-5-5` |

Also from that page: dateless IDs from the 4.6 generation on are pinned snapshots (no date suffix to add); the Message Batches API allows up to 300K output tokens on current models with the `output-300k-2026-03-24` beta header; 1M tokens is roughly 555K English words on the current tokenizer. The Models API returns `max_input_tokens`, `max_tokens`, a `line` field (e.g. `opus`) for grouping models in a picker, and `capabilities` including `thinking.types.disabled.supported`, `thinking.types.between_tools.supported` and `server_tools.web_search/code_execution.supported`.

### Read capabilities at startup instead of hard-coding (Python)

Not run — check before use. Useful for an app with a model picker or a proxy that must not send a parameter a model rejects.

```python
import anthropic
client = anthropic.Anthropic()

def model_caps(model_id: str) -> dict:
    m = client.models.retrieve(model_id)
    caps = m.capabilities   # attribute access per the SDK's typed model; field names from the docs
    return {
        "context": m.max_input_tokens,
        "max_output": m.max_tokens,
        "line": getattr(m, "line", None),
        "can_disable_thinking": caps.thinking.types.disabled.supported,
        "has_between_tools": caps.thinking.types.between_tools.supported,
        "web_search": caps.server_tools.web_search.supported,
    }

for mid in ("claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"):
    print(mid, model_caps(mid))
```

Exact attribute paths in the Python SDK are **unverified**; the field names are from the docs. Cache the result for a day; don't call the Models API per request.

## Model picks by project type

Starting points only; the eval decides ([[Evaluating AI Features - Evals and Golden Sets]]).

| Project | Feature | Start with | Why |
|---|---|---|---|
| Roblox experience | NPC dialogue line | Haiku 5.5, `low` | Huge volume, short output, cost per million plays ([[AI Inside Roblox Games]]) |
| Roblox experience | Quest/content generator run by the server between rounds | Sonnet 5.5, `low`, structured output | Better variety; still cheap per round |
| Discord bot | Moderation flags | Haiku 5.5, `low` | Per-message volume |
| Discord bot | `/ask` over the server FAQ | Sonnet 5.5, `low` | Quality answers with citations at modest cost |
| Mobile app | Photo → data (receipts, labels) | Sonnet 5.5, `low` | Vision accuracy matters; Haiku if evals hold |
| Web / SaaS | Support chat with tools | Opus 5.5, `low`/`medium` | Tool judgement; cache the long system prompt |
| Web / SaaS | Nightly digests | Haiku 5.5 via Batch | Half price; nobody waits |
| Desktop tool | Natural-language settings search | Haiku 5.5, `low` | Enum output, sub-second |
| CLI / dev tool | Explain error, write commit message | Sonnet 5.5, `low` | Fast and capable for code text |
| Indie game | Build-time flavour text generation | Opus 5.5 via Batch | Quality once, reviewed by a human, shipped as static text |
| Agent (hosted) | Multi-step research or ops task | Opus 5.5 `medium`/`high` on Managed Agents | Harness and sandbox hosted ([[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]) |
| Anything | Hardest reasoning where cost is secondary | Fable 5.2, `high` | Only with a measured gain over Opus 5.5 at higher effort |

## Migrating an older integration to the 5.5 models

| Old code | Change |
|---|---|
| `claude-3-*`, `claude-*-4-5` or dated IDs | Current dateless IDs; Haiku 4.5 → Haiku 5.5 is ~10× cheaper |
| `temperature`, `top_p`, `top_k` | Remove (400 on Opus/Sonnet 5.5 and on every model from API version `2026-10-21`) |
| `thinking: {type: "enabled", budget_tokens: N}` | Remove or `{type: "adaptive"}`; control depth with `output_config.effort` |
| `thinking: {type: "disabled"}` on Opus 5.5 | 400; lower effort instead (Sonnet 5.5: `between_tools` at `high` or below if you must) |
| Assistant prefill | 400; use `output_config.format` or prompt instructions |
| `tool_choice: {type: "any"}` / `{type: "tool"}` on Opus/Sonnet 5.5 | 400; `auto` + instruction + `strict`, or structured outputs |
| Top-level `output_format` | `output_config: {format: ...}` |
| `fine-grained-tool-streaming-*` beta header | Remove; `eager_input_streaming: true` per tool when streaming |
| `client.beta.files` / `client.beta.skills` with beta headers | Stable `client.files` / `client.skills` |
| Opus 5 relying on default effort `high` | Opus 5.5 defaults to `medium`: set effort explicitly |
| Token budgets measured on Opus 4.6 / Sonnet 4.6 / Haiku 4.5 | Re-count: the current tokenizer uses ~1×–1.35× the tokens |
| `stop_reason` only checked for `tool_use` / `end_turn` | Also handle `refusal` (read `stop_details`), `max_tokens`, `pause_turn` |

Anthropic's `claude-api` skill has a `migrate` workflow that walks a codebase through these changes file by file.

## What great looks like

- [ ] Every AI route has a config entry: model, effort, `max_tokens`, prompt version, fallback behaviour — changeable without a client release.
- [ ] The model was chosen by an eval run comparing at least two configurations (e.g. Opus 5.5 `low` vs Sonnet 5.5 `low`), with cost per completed task recorded.
- [ ] Effort is set explicitly on every route (defaults differ by model).
- [ ] No removed parameters anywhere (`temperature`, prefill, `budget_tokens`, forced `tool_choice` on 5.5 models) — enforced by a grep in CI.
- [ ] Refusals handled; server-side `fallbacks` (beta) enabled on Opus/Sonnet routes where the platform supports it.
- [ ] A retirement calendar entry exists for every model in use, with a migration eval scheduled at least 3 months before.
- [ ] Provider choice written down with the reason (billing, data residency, feature parity), and features checked against that platform.

## Second worked example — model routing for a Discord community bot

**Bot features:** moderation flags on every message, `/ask` over the server wiki, `/catchup` thread summaries, and a weekly "server digest" post.

| Feature | Volume (a 20,000-member server) | Choice | Monthly cost estimate |
|---|---|---|---|
| Moderation flags | 300,000 messages/month × ~400 tokens in, 30 out | Haiku 5.5 `low`, cached 1,500-token policy | 300K × (1,500 × $0.01 + 400 × $0.10 + 30 × $0.50)/1M ≈ **$21** |
| `/ask` | 3,000/month × 6,000 in (mostly cached) + 300 out | Sonnet 5.5 `low` | 3K × (5,800 × $0.10 + 200 × $2 + 300 × $10)/1M ≈ **$12** |
| `/catchup` | 1,500/month × 8,000 in + 250 out | Haiku 5.5 `low` | 1.5K × (8,000 × $0.10 + 250 × $0.50)/1M ≈ **$1.40** |
| Weekly digest | 4/month × 150,000 in + 1,000 out | Opus 5.5 via Batch | 4 × (150K × $2 + 1K × $10)/1M ≈ **$1.24** |

**Decisions:** total ≈ $36/month for this server, so a Premium price per server has room for margin ([[Discord Bot Monetisation and Growth]]). Moderation stays on Haiku even though Sonnet scored 1 point higher on the eval, because a human reviews every flag. `/ask` was tested on Haiku too but lost 9 points on the golden set, so it stays on Sonnet. Opus is used only where nobody waits and quality is visible to the whole server. All costs are list-price arithmetic, not invoices.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Using a model ID from training memory with a date suffix | Current dateless IDs; check the Models API |
| Assuming default effort is `high` everywhere | Opus 5.5 and Haiku 5.5 default to `medium`; set it |
| Downgrading to Haiku "for cost" without an eval | Measure; cost per completed task can rise with retries |
| Building a 3-model cascade before trying one model at lower effort | Try lower effort first; caches are per model |
| Assuming every feature exists on Bedrock/Vertex | Check platform availability (fallbacks, web fetch, Managed Agents differ) |
| Hard-coding context windows | Read `max_input_tokens` from the Models API |
| Ignoring Haiku 5.5's long-prompt price step | Prompts over 100K tokens cost $0.50 / $2.50 per MTok |
| Picking Fable 5.2 by default for "best quality" | Fable is for measured hard cases; Opus 5.5 is the default |
| Forgetting retirement dates | Calendar them; migrate behind an eval |

## Pitfalls

| Mistake | Fix |
|---|---|
| Relying on default effort | Defaults differ by model; set it per route |
| Downgrading to Haiku on a hunch | Run the eval; compare cost per completed task |
| Old `claude-3-*` or date-suffixed IDs in config | Use the exact IDs above; keep them in server config |
| Treating refusal as an exception | It's HTTP 200; handle `stop_reason` |
| Building a cascade first | Try Opus 5.5 at `low` first |
| Comparing prices across tokenizers | Re-count tokens on the new model before comparing bills |

## Checklist
- [ ] Write the feature's eval set first; pick the model by score and cost per **completed** task.
- [ ] Set `effort` explicitly per route.
- [ ] Remove `temperature`, prefill, `budget_tokens` and forced `tool_choice` code inherited from old tutorials.
- [ ] Handle `refusal` and `max_tokens` stop reasons in the UI; fallbacks on for Opus/Sonnet.
- [ ] Keep the model ID in server config, not compiled into the desktop app, so you can switch without an update.
- [ ] Record each route's chosen model, effort, eval score and cost per passed case with a date.
- [ ] Change one variable at a time (model, effort, SDK, API version).

## FAQ

**Which model should a brand-new feature start on?**
`claude-opus-5-5` with effort set explicitly. It shows you the best achievable quality; then step down to Sonnet 5.5 or Haiku 5.5 only where your golden set still passes.

**Is Haiku 5.5 good enough for production?**
For classification, extraction, tagging and mapping to a fixed catalog it often is, at $0.10 / $0.50 per million tokens. For explanations users act on, measure first — wrong answers cost more in support than the token savings.

**When is Fable 5.2 worth it?**
Rarely for app features. It costs twice Opus 5.5 ($8 / $40), requires 30-day retention, and shines on long, hard reasoning; use it only where an eval shows a gain that matters.

**Why does my old code get a 400 on Opus 5.5?**
Usually one of: `temperature`/`top_p`/`top_k`, `thinking: {type: "disabled"}` or `budget_tokens`, an assistant prefill, or forced `tool_choice`. Remove them and use effort, structured outputs or `strict` tools ([[Structured Outputs and Tool Use]]).

**Should I build a cascade (cheap model first, escalate on failure)?**
Try the strongest model at lower effort first. Caches are model-scoped, so a cascade loses cache reuse and adds code paths; build one only if measurement shows it is cheaper per completed task.

**Does the provider (Bedrock, Vertex, Foundry) change the model's quality?**
Not the model itself, but feature availability and pricing differ: Bedrock and Vertex lack server-side fallbacks, Vertex lacks web fetch and Managed Agents. Stay first-party unless a customer requires a cloud contract.

**How do I find a model's real context window or output cap from code?**
Call the Models API: `client.models.retrieve("claude-opus-5-5")` returns `max_input_tokens`, `max_tokens` and `capabilities`. There is no `context_window` field.

**Can I point the Anthropic SDK at a local model?**
Yes for basic chat: Ollama and llama.cpp's `llama-server` expose an Anthropic-compatible `/v1/messages`. Feature coverage (caching, structured outputs, fallbacks) is partial, so keep separate evals for the local path ([[Local and On-Device Models on Windows]]).

**When will the 5.5 models retire?**
Anthropic commits to not sooner than 2027-09-22 (Opus 5.5), 2027-09-28 (Sonnet 5.5), 2027-10-07 (Haiku 5.5) and 2027-11-09 (Fable 5.2) on Anthropic-operated platforms; partner clouds set their own dates.

**Which model for a Roblox NPC?**
Start with Haiku 5.5 at `low` effort behind your proxy, with a hard per-server budget; move a route up only if the eval shows players get noticeably worse lines.

**How do I let users pick a model in my app?**
List models from the Models API, group them by the `line` field, and map each to your own price weighting. Keep the server's allowlist authoritative so a client can't request an expensive model on a cheap plan.

**Is Haiku 5.5 good enough for tool use?**
For a few well-described tools and short loops, often yes; measure tool-choice accuracy on your eval. For long agent loops, start with Opus 5.5 or Sonnet 5.5.

## Unverified / changes fast
- The grid results table in the worked example is illustrative, not measured.
- Fast mode on Opus 4.8 was documented as ending on 2026-11-30; from 2026-12-01 treat it as removed (not re-tested).
- All prices, defaults and category lists are as of 27 Nov 2026 (Anthropic skill table cached 2026-11-03, docs checked 2026-11-27); prices drop and models are retired.
- The Haiku 5.5 cache read price is derived from the generic 0.1x rule, not a quoted figure.
- Relative latency labels are Anthropic's positioning, not measured here.
- Worked cost examples are arithmetic from list prices, not invoices.

- Python Models API attribute paths for `capabilities`.
- Discord routing example costs are arithmetic from list prices with assumed cache hit rates.

## Real-world references
- [[Official Documentation Directory]] — the AI section links Claude docs, the models overview and llms.txt endpoints.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Anthropic SDKs and cookbooks; Ollama and llama.cpp for the local path.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe's dated API versions: the same discipline applies to pinning model and API versions.
- [[Blogs, Newsletters and Communities]] — where model releases and deprecations are announced and discussed.
- Claude models overview: https://platform.claude.com/docs/en/about-claude/models/overview
- Claude pricing: https://platform.claude.com/docs/en/about-claude/pricing
- Model deprecations: https://platform.claude.com/docs/en/about-claude/model-deprecations

## Sources
- https://platform.claude.com/docs/en/about-claude/models/overview.md — IDs, context, positioning (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/pricing.md — prices, cache and batch multipliers (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence.md — effort before cascade advice (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/effort.md — effort levels (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback.md — refusal categories and fallbacks (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md — minimum prefix (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/fast-mode.md — fast mode (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/embeddings.md — Voyage recommendation (checked 2026-11)
- https://docs.ollama.com/api/anthropic-compatibility.md (checked 2026-11)
- https://huggingface.co/blog/ggml-org/anthropic-messages-api-in-llamacpp (checked 2026-11)

- https://platform.claude.com/docs/en/about-claude/models/overview.md — line-up, prices, cache-read percentages, default effort, retirement dates, Bedrock IDs, Models API fields, 300K batch output beta (checked 2026-12-01)

## Related
- [[Claude API from .NET]] · [[Claude API from TypeScript]] · [[Prompt Caching, Batches and Token Counting]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Local and On-Device Models on Windows]]
- [[Evaluating AI Features - Evals and Golden Sets]] · [[Building with AI]] · [[AI-Powered Apps MOC]]

- [[Discord Bot Monetisation and Growth]] · [[AI Inside Roblox Games]]

