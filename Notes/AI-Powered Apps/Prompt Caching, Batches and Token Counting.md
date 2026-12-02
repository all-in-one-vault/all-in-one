---
created: 2026-11-28
updated: 2026-12-01
tags: [software, ai, cost, caching]
source: claude-chat
cssclasses: [sec-ai]
type: reference
summary: "The three Claude cost tools in depth: prompt caching (prefix rules, 512-token minimum, TTL choice, breakpoint placement, silent invalidators, pre-warming, verification), Message Batches (50% off, polling, result handling) and token counting (count_tokens, budgeting, never tiktoken), with C# and TypeScript code."
use-when: ["cutting the cost or latency of a repeated prompt", "deciding between the 5-minute and 1-hour cache TTL", "finding out why cache_read_input_tokens stays at zero", "running bulk or overnight jobs at half price", "checking how many tokens a file or conversation will cost before sending"]
stack: [claude-api, csharp, typescript]
level: intermediate
verified: 2026-11-28
---

# Prompt Caching, Batches and Token Counting

> [!summary] TL;DR
> - **Caching is a prefix match.** Order is `tools` → `system` → `messages`; any byte change invalidates everything after it. Stable content first, volatile content after the last breakpoint.
> - Minimum cacheable prefix on the 5.5 models: **512 tokens** (shorter silently doesn't cache). Max 4 breakpoints. Writes cost 1.25x (5-min) or 2x (1-hour); reads 0.05x on Opus/Sonnet 5.5, ~0.1x on Haiku 5.5.
> - Default to the 5-minute TTL: any read refreshes it, so traffic more often than every 5 minutes keeps it warm for free. Use 1-hour only for bursty traffic with longer gaps.
> - **Batches**: 50% off, asynchronous, results in any order (key by `custom_id`). Use for overnight tagging, summaries and eval runs.
> - **Count tokens** with `messages.countTokens` / `Messages.CountTokens` using the same model id; never `tiktoken`.

## Use this note when
- A feature resends the same system prompt, manual, tool list or document many times.
- You have work nobody is waiting for.
- You need token numbers before sending (quotas, chunking, "this file is too big").
- Read instead: [[Keys, Cost Control and Abuse Prevention for Paid Apps]] for quotas and pricing strategy, [[Choosing Models and Providers]] for model prices.

## Prompt caching

### How it works
- You mark a breakpoint with `cache_control: { type: "ephemeral" }` on a block (system text, a tool, a document, a message block), or set it top-level for **automatic caching** of the last cacheable block (the breakpoint moves forward as the conversation grows).
- On the next request with an identical prefix up to that breakpoint, the prefix is read from cache: cheaper and lower time to first token.
- Caches are **model-scoped** (a different model = a different cache) and workspace-scoped.
- Cached reads don't count toward input-tokens-per-minute rate limits.

### Economics

| | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 |
|---|---|---|---|
| Base input / MTok | $4 | $2 | $0.10 |
| Cache read | $0.20 (0.05x) | $0.10 (0.05x) | ~$0.01 (0.1x) |
| 5-min write (1.25x) | $5 | $2.50 | $0.125 |
| 1-hour write (2x) | $8 | $4 | $0.20 |

Break-even: with the 5-minute TTL, two requests already win (1.25x + 0.05x vs 2x); with the 1-hour TTL, three (2x + 2 × 0.05x vs 3x). The 1-hour TTL keeps entries across gaps, but the doubled write needs more reads to pay off.

### Minimum cacheable prefix by model

The minimum is **not** monotonic across generations (Anthropic skill reference, cached 2026-11-03; check the prompt-caching docs before relying on an exact value):

| Model | Minimum prefix |
|---|---|
| Opus 5.5, Sonnet 5.5, Haiku 5.5, Opus 5, Fable 5 / 5.1 / 5.2 | 512 tokens |
| Opus 4.8, Sonnet 5, Sonnet 4.6, Sonnet 4.5 | 1,024 tokens |
| Opus 4.7, Haiku 3.5 | 2,048 tokens |
| Opus 4.6, Opus 4.5, Haiku 4.5 | 4,096 tokens |

A 3,000-token prompt caches on the 5.5 models and silently doesn't on Haiku 4.5 — one more reason to migrate old Haiku routes. Below the minimum there is no error, just `cache_creation_input_tokens: 0`.

### Choosing the TTL

| Start-to-start gap between requests that share the prefix | TTL |
|---|---|
| Under 5 minutes | 5-minute (reads refresh the timer for free) |
| 5–60 minutes, bursty | 1-hour, or 5-minute with a keep-alive just before expiry |
| Over an hour | Don't count on the cache; consider pre-warming at session start |

The lifetime is measured from the **start** of the request that writes or reads the entry, and generation time counts: a 4-minute generation leaves about 1 minute for the next request to start before a 5-minute entry expires. In one request, 1-hour entries must appear **before** 5-minute ones.

### Where to put breakpoints

| App shape | Breakpoints |
|---|---|
| Single-shot feature with a long system prompt | One on the last system block |
| Chat assistant | One on the system prompt (explicit) + top-level automatic caching for the growing conversation |
| Agent loop | Explicit on the static system + tool list; automatic for the tail |
| Q&A over a big manual | Manual in the system prompt with a breakpoint (1-hour TTL if users ask in bursts) |
| RAG | Stable instructions cached; retrieved chunks are per-question and usually won't cache |

### Silent invalidators (cache_read stays at 0)

| Cause | Fix |
|---|---|
| Timestamp, date, user name, request id in the system prompt | Move to the user turn after the last breakpoint |
| Tools listed in a different order, or a per-user tool set | Deterministic, sorted tool list; same set for everyone on a route |
| JSON serialised with unstable key order | Stable serializer settings |
| Changing `effort` or `output_config.format` mid-conversation | Keep per route; use per-message effort (beta) if needed |
| Toggling images, thinking settings or `speed` | Keep consistent per conversation |
| Editing the top-level `system` mid-chat | Append a `role: "system"` message instead |
| Prefix under 512 tokens | Accept it, or add stable examples to cross the minimum |
| Different model (cascade) | Caches are per model; prefer one model at lower effort |
| Concurrent first requests | An entry becomes readable only once the first response **starts streaming**: send one request, wait for its first token, then fan out (or pre-warm) |

To find the breaker, the beta **cache diagnostics** (`diagnostics: { previous_message_id }` on `client.beta.messages.*`, beta `cache-diagnosis-2026-04-07`) reports where two requests diverged.

### Code: verify a hit (TypeScript)

Not run — check before use.
```ts
const params = {
  model: "claude-opus-5-5",
  max_tokens: 1000,
  output_config: { effort: "low" as const },
  system: [{ type: "text" as const, text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" as const } }],
};
const a = await client.messages.create({ ...params, messages: [{ role: "user", content: "Question 1" }] });
const b = await client.messages.create({ ...params, messages: [{ role: "user", content: "Question 2" }] });
console.log("write", a.usage.cache_creation_input_tokens, "read", b.usage.cache_read_input_tokens);
// Expect write > 0 on a, read ≈ same number on b. Both 0 → prefix under 512 tokens or something varies.
```

### Code: pre-warm at app start (C#)

Not run — check before use.
```csharp
// max_tokens: 0 writes the cache and bills no output. Rejected with streaming, structured outputs,
// forced tool_choice, compaction, and inside batches — so send it as a plain non-streaming call.
await client.Messages.Create(new MessageCreateParams
{
    Model = "claude-opus-5-5",
    MaxTokens = 0,
    System = new List<TextBlockParam> { new() { Text = Prompts.Help, CacheControl = new CacheControlEphemeral() } },
    Messages = [new UserMessageParam { Content = "warm-up" }],
});
```

Pre-warm only when the first request's latency matters and traffic is sparse; with continuous traffic the first real request warms it anyway. `MaxTokens = 0` acceptance by the C# SDK is **unverified** (the API supports it).

### Code: log cache health per feature (C#)

Not run — check before use.
```csharp
static void LogUsage(ILogger log, string feature, Message r)
{
    long read = r.Usage.CacheReadInputTokens ?? 0, write = r.Usage.CacheCreationInputTokens ?? 0, fresh = r.Usage.InputTokens;
    double hitRate = (read + fresh + write) == 0 ? 0 : (double)read / (read + fresh + write);
    log.LogInformation("{Feature} in={In} read={Read} write={Write} out={Out} hit={Hit:P0}",
        feature, fresh, read, write, r.Usage.OutputTokens, hitRate);
}
```

On a warmed loop, `cache_read_input_tokens` should dominate. Nullability of the cache properties is **unverified**.

## Message Batches

- `POST /v1/messages/batches`; each request has a `custom_id` and normal Messages `params`.
- **50% off** standard prices; up to 100,000 requests or 256 MB per batch; most batches finish within 1 hour, maximum 24 hours; results stay downloadable for 29 days (Anthropic skill reference, cached 2026-11-03).
- A batch request can't set `stream`, `speed`, `fallbacks` or `max_tokens: 0`. With the beta header `output-300k-2026-03-24`, batch requests on Opus 5.5, Sonnet 5.5 and Haiku 5.5 (and Opus 5 / 4.8 / 4.7 / 4.6, Sonnet 5 / 4.6) may ask for up to 300K output tokens (models overview page, checked 2026-12-01) — useful for long generated documents nobody waits for.
- Poll `processing_status` until `"ended"`, then stream results. Each result: `succeeded` / `errored` / `canceled` / `expired`.
- Results come back in **any order**: key by `custom_id`.
- Not allowed in batches: server-side `fallbacks`, fast mode, `max_tokens: 0`, Priority Tier. Caching works inside batches but hits are less predictable.
- Rate limits for batches are separate from interactive limits; spread very large jobs.

### TypeScript: nightly re-tag

Not run — check before use.
```ts
const batch = await client.messages.batches.create({
  requests: notes.map((n) => ({
    custom_id: n.id,
    params: {
      model: "claude-haiku-5-5",
      max_tokens: 256,
      output_config: { effort: "low" },
      system: [{ type: "text", text: TAG_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `<note>${JSON.stringify(n.text)}</note>` }],
    },
  })),
});

while ((await client.messages.batches.retrieve(batch.id)).processing_status !== "ended") {
  await new Promise((r) => setTimeout(r, 60_000));
}
for await (const item of await client.messages.batches.results(batch.id)) {
  if (item.result.type === "succeeded") await saveTags(item.custom_id, item.result.message);
  else await markForRetry(item.custom_id, item.result.type);
}
```

### C#: submit and poll

Not run — check before use.
```csharp
var batch = await client.Messages.Batches.Create(new()
{
    Requests = notes.Select(n => new BatchCreateParamsRequest   // request type name UNVERIFIED; the README shows `new() { CustomID, Params }`
    {
        CustomID = n.Id,
        Params = new() { Model = "claude-haiku-5-5", MaxTokens = 256,
                         Messages = [new UserMessageParam { Content = $"<note>{JsonSerializer.Serialize(n.Text)}</note>" }] },
    }).ToList(),
});
while ((await client.Messages.Batches.Retrieve(batch.ID)).ProcessingStatus != "ended")
    await Task.Delay(TimeSpan.FromMinutes(1));
// Then iterate client.Messages.Batches.Results(batch.ID) and key by CustomID.
```

Good batch jobs for your apps: re-tagging a notes library, summarising patch notes for every game in a user's library ([[AI Features for Gaming Utilities]]), contextual blurbs for a RAG index ([[RAG - Embeddings, Chunking and Vector Stores]]), full eval runs ([[Evaluating AI Features - Evals and Golden Sets]]).

## Token counting

- `POST /v1/messages/count_tokens`, free to call (subject to its own rate limits), model-specific: pass the model you'll use.
- Counts the whole request: system, messages, tools, images, documents.
- Don't use `tiktoken` / `gpt-tokenizer`: they undercount Claude by ~15–20% on prose and more on code or non-English text.
- The current tokenizer (since Opus 4.7) produces ~1x–1.35x the tokens of Opus 4.6 / Sonnet 4.6 / Haiku 4.5 for the same text: re-baseline when migrating.

Not run — check before use.
```ts
async function fitsBudget(text: string, maxTokens = 150_000) {
  const { input_tokens } = await client.messages.countTokens({
    model: "claude-opus-5-5",
    messages: [{ role: "user", content: text }],
  });
  return { ok: input_tokens <= maxTokens, input_tokens, estUsd: (input_tokens / 1e6) * 4 };
}
```

Not run — check before use.
```csharp
var count = await client.Messages.CountTokens(new MessageCountTokensParams
{
    Model = "claude-opus-5-5",
    System = Prompts.Explain,
    Messages = [new UserMessageParam { Content = logText }],
});
if (count.InputTokens > 100_000) logText = Trim(logText);   // or tell the user; never truncate silently
```

Uses: reject oversized inputs before spending, show "this will use ~X of your quota", decide chunk sizes, and measure prompt changes (count before and after an edit). Don't count on every request in a hot path if `usage` from the real call will do.

## Worked example

**Feature:** the help assistant in the web dashboard of an example Discord moderation bot. Every question is answered with a 6,000-token stable block (product manual + troubleshooting guide + style rules) plus the user's question (~60 tokens) and a ~250-token answer on Opus 5.5 at low effort. Expected traffic: 3,000 questions a day, mostly in evening bursts.

**Step 1 — measure the prefix.** `countTokens` on the system block alone returns ~6,000 tokens: above the 512 minimum, so it caches.

**Step 2 — cost without caching** (per question): 6,060 input × $4/M + 250 output × $20/M = $0.0242 + $0.0050 ≈ **$0.029** → 3,000/day ≈ **$88/day**.

**Step 3 — cost with the 5-minute cache.** In the evening, questions arrive every few seconds, so almost every request reads the cache: 6,000 × $0.20/M + 60 × $4/M + 250 × $20/M = $0.0012 + $0.0002 + $0.0050 ≈ **$0.0064**. Each cold start costs one write (6,000 × $5/M = $0.03). Even with 100 cold starts a day (quiet daytime gaps), total ≈ 3,000 × $0.0064 + 100 × $0.03 ≈ **$22/day** — about a quarter of the uncached bill, and output now dominates.

**Step 4 — 1-hour TTL?** Daytime gaps are 10–40 minutes. A 1-hour write costs $0.048 instead of $0.03 but would cut daytime cold starts from ~100 to ~12: 12 × $0.048 = $0.58 vs 100 × $0.03 = $3.00. → Use the **1-hour TTL** on this block. (If traffic were continuous, the 5-minute TTL would win because every read refreshes it for free.)

**Step 5 — confirm in production.** Log `cache_read_input_tokens` per call ([[Observability and Usage-Cost Reporting for AI Calls]]): expect reads ≈ 6,000 on most calls and writes ≈ 6,000 a dozen times a day. If reads drop to zero, look for a timestamp or reordered tool list in the prefix.

**Step 6 — move what can wait to batches.** The nightly "what happened in your server" summaries (400 servers × ~3,000 tokens of moderation log, Haiku 5.5) run through Message Batches at 50% off: ~1.2M input × $0.05/M + 400 × 150 output × $0.25/M ≈ **$0.08 a night**. Results are keyed by `custom_id` (the server id) and land before admins wake up.

**Step 7 — guard the input size.** The help assistant also accepts pasted bot error logs. A `countTokens` check rejects anything over 20,000 tokens with "That log is very long — paste just the part around the error" instead of silently truncating it.

**Result:** about $22/day instead of $88/day for the same answers, with lower time to first token; the remaining lever is shorter answers or a cheaper model after evals ([[Choosing Models and Providers]]).

## What great looks like

An AI-built feature passes this bar before it ships. Each line is checkable from logs or a test, not a feeling.

| Check | How to verify | Target |
|---|---|---|
| Stable prefix is cached | Two identical-prefix calls in a test; second shows `cache_read_input_tokens > 0` | Read ≈ prefix size |
| Hit rate in production | `read / (read + write + fresh input)` per feature from the usage log | ≥ 80% on chat and help routes with steady traffic |
| No volatile data above the breakpoint | Render the request, grep the system prompt for dates, ids, user names | Zero matches |
| Tools deterministic | Snapshot test of the serialised tool list | Byte-identical across runs and users |
| One model and one effort per route | Config review | No per-request model or effort switching on a cached route |
| Batch jobs idempotent | Re-run the same batch result file twice | No duplicate rows; results keyed by `custom_id` |
| Oversized input refused politely | Unit test with a 2× limit input | Friendly message, no API spend, no silent truncation |
| Cost per completed task tracked | Dashboard from [[Observability and Usage-Cost Reporting for AI Calls]] | Known number per feature, alert on +50% day over day |

## Which cost lever first

| Situation | First lever | Second lever | Don't |
|---|---|---|---|
| Same long instructions or manual every call | Prompt caching | Lower effort on that route | Switch to a cheaper model before measuring |
| Long chat or agent loop | Automatic caching on the tail + explicit breakpoint on system/tools | Message threads (beta) for lower time to first token; compaction for very long sessions | Edit the top-level `system` mid-conversation |
| Work nobody waits for | Message Batches (50% off) | Haiku 5.5 if evals hold | Poll every second; use a 1-minute interval |
| Many users, short unique prompts (< 512 tokens) | Nothing to cache — shorten output instead | Haiku 5.5 / lower effort | Pad the prompt just to cross the minimum unless the padding is useful examples |
| Fan-out of N parallel calls over one big document | Send one request, wait for its first token, then fire the rest | Fewer, larger calls | Fire all N at once (N cache writes, zero reads) |
| Long agent turn with many sequential tool calls | Extra breakpoint every ~15 blocks (20-block lookback) | Context editing to clear old tool results | Assume automatic caching always finds the previous entry |

### What a change invalidates (cache tiers)

Not every change throws away everything. From Anthropic's skill reference (cached 2026-11-03); "survives" means that tier is still read from cache:

| Change between requests | Tools cache | System cache | Messages cache |
|---|:---:|:---:|:---:|
| Tool definitions added, removed or reordered | lost | lost | lost |
| Model switch | lost | lost | lost |
| `speed`, web-search or citations toggle | survives | lost | lost |
| System prompt text | survives | lost | lost |
| `tool_choice`, images | survives | survives | lost |
| `thinking` or `effort` | model-specific | model-specific | lost |
| New message content appended | survives | survives | survives up to the change |

Escape hatches that keep the cache on current models: a mid-conversation `{"role": "system"}` message instead of editing `system`; an effort-only system message (beta `mid-conversation-output-config-2026-07-01`) instead of changing top-level `effort`; `tool_addition` / `tool_removal` blocks (beta) instead of editing the tool list.

## Python code

The other examples in this note are C# and TypeScript; these are the same patterns with the official `anthropic` Python SDK. Not run — check before use.

### Cached help assistant with a health check

```python
import anthropic

client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY or an `ant auth login` profile

MANUAL = open("manual.md", encoding="utf-8").read()  # stable, > 512 tokens
SYSTEM = [
    {"type": "text", "text": "You answer questions about the product manual below. "
                             "If the manual does not cover it, say so."},
    {"type": "text", "text": MANUAL, "cache_control": {"type": "ephemeral", "ttl": "1h"}},
]

def ask(question: str, history: list[dict]) -> str:
    history.append({"role": "user", "content": question})
    resp = client.messages.create(
        model="claude-opus-5-5",
        max_tokens=2000,
        output_config={"effort": "low"},
        cache_control={"type": "ephemeral"},     # automatic caching of the growing history
        system=SYSTEM,
        messages=history,
    )
    history.append({"role": "assistant", "content": resp.content})  # keep full blocks, append-only
    u = resp.usage
    total_in = u.input_tokens + (u.cache_read_input_tokens or 0) + (u.cache_creation_input_tokens or 0)
    hit = (u.cache_read_input_tokens or 0) / total_in if total_in else 0
    print(f"in={u.input_tokens} read={u.cache_read_input_tokens} write={u.cache_creation_input_tokens} hit={hit:.0%}")
    if resp.stop_reason == "refusal":
        return "I can't help with that one."
    return "".join(b.text for b in resp.content if b.type == "text")
```

Two breakpoints are in use here (the explicit one on the manual and the automatic one), well under the limit of four. The 1-hour entry sits before the 5-minute automatic one, as required.

### Nightly batch with retry of failures

```python
import time, json, anthropic
from anthropic.types.message_create_params import MessageCreateParamsNonStreaming
from anthropic.types.messages.batch_create_params import Request

client = anthropic.Anthropic()

def submit(items: dict[str, str]) -> str:
    batch = client.messages.batches.create(requests=[
        Request(custom_id=item_id, params=MessageCreateParamsNonStreaming(
            model="claude-haiku-5-5",
            max_tokens=300,
            system=[{"type": "text", "text": TAG_PROMPT, "cache_control": {"type": "ephemeral"}}],
            messages=[{"role": "user", "content": f"<item>{json.dumps(text)}</item>"}],
        ))
        for item_id, text in items.items()
    ])
    return batch.id

def collect(batch_id: str) -> tuple[dict[str, str], list[str]]:
    while client.messages.batches.retrieve(batch_id).processing_status != "ended":
        time.sleep(60)
    done, retry = {}, []
    for r in client.messages.batches.results(batch_id):
        if r.result.type == "succeeded":
            done[r.custom_id] = "".join(b.text for b in r.result.message.content if b.type == "text")
        else:                       # errored / canceled / expired
            retry.append(r.custom_id)
    return done, retry
```

Write results with an upsert keyed by `custom_id`, so a crash between `collect` and the database write can be recovered by re-reading the results file (kept for 29 days).

### Token budget guard

```python
def check_size(text: str, limit: int = 20_000) -> int:
    n = client.messages.count_tokens(
        model="claude-opus-5-5",            # same model you will call
        messages=[{"role": "user", "content": text}],
    ).input_tokens
    if n > limit:
        raise ValueError(f"Input is about {n:,} tokens; the limit is {limit:,}. Send a shorter excerpt.")
    return n
```

### Find what broke the cache (cache diagnostics, beta)

Not run — check before use. Send the beta header on **every** request; fingerprints are kept only for requests that carried it, so turning it on for one request fails with `previous_message_not_found`.

```python
prev_id = None
def call(messages):
    global prev_id
    resp = client.beta.messages.create(
        model="claude-opus-5-5", max_tokens=1000, system=SYSTEM, messages=messages,
        betas=["cache-diagnosis-2026-04-07"],
        diagnostics={"previous_message_id": prev_id},
    )
    if prev_id and resp.diagnostics:
        print("cache diverged at:", resp.diagnostics)   # names model, system, tools or messages
    prev_id = resp.id
    return resp
```

Without diagnostics: log two consecutive full request bodies, strip `cache_control` markers, and diff them. The first difference inside the overlapping part is the invalidator.

## Second worked example — a Discord bot's `/explain` command over a game wiki

**Setup.** A Python `discord.py` bot answers `/explain <mechanic>` in a game community server. Each call sends a 9,000-token rules digest (stable, rebuilt weekly) plus the question. Traffic: ~800 calls a day, spiky around patch days, near zero at night. Model: Sonnet 5.5 at `low` effort after an eval showed no quality loss against Opus 5.5 on 60 golden questions ([[Evaluating AI Features - Evals and Golden Sets]]).

1. **Prefix order.** System = [fixed instructions] + [rules digest, breakpoint]. The weekly rebuild changes the digest, so the cache simply rebuilds once a week. The server name and user's display name go in the user turn, never the system prompt.
2. **TTL.** Logs show a median gap of 3 minutes in the evening and 25 minutes in the morning. Morning writes: 1-hour TTL wins ($4/M × 9,000 = $0.036 per write vs $2.50/M × 9,000 = $0.0225 for 5-minute, but ~8× fewer writes).
3. **Cost per call** (cached): 9,000 × $0.10/M + 80 × $2/M + 300 × $10/M ≈ $0.0009 + $0.0002 + $0.003 ≈ **$0.004**. Uncached it would be ≈ $0.021. At 800/day: ~$3.30 vs ~$17.
4. **Patch-day fan-out.** When a patch drops, 50 people ask within a minute. The first 50 concurrent requests would each write the cache. The bot keeps an `asyncio.Lock` per prefix version: the first request after a rebuild streams, and others wait for its first token before sending.
5. **Weekly re-summarise via batch.** The digest itself is rebuilt every Monday by a batch job that summarises ~300 changed wiki pages on Haiku 5.5 at 50% off, keyed by page id.
6. **Guard.** `/explain` with an attached log file runs `count_tokens` first and refuses anything above 15,000 tokens with a friendly ephemeral reply ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).
7. **Verify.** The bot logs hit rate per command; an alert fires when the daily hit rate drops below 70% (last time: a library upgrade started serialising the tool list in a different order).

## Common AI mistakes with this topic

| Mistake an AI assistant makes | Why it's wrong | Do instead |
|---|---|---|
| Puts `datetime.now()` or "Today is…" at the top of the system prompt | Breaks the cache on every call | Put the date in the user turn or a mid-conversation system message |
| Adds `cache_control` to every block | Max 4 breakpoints; extra ones are an error | One explicit breakpoint per stable layer + top-level automatic |
| Uses `tiktoken` to estimate tokens | Different tokenizer; undercounts | `count_tokens` with the real model |
| Assumes Haiku 5.5 cache reads are 0.05× | That's Opus/Sonnet 5.5; Haiku 5.5 is 0.1× | Read the pricing page per model |
| Iterates batch results by index | Order is arbitrary | Key by `custom_id` |
| Sends `stream=True` or `speed` inside batch params | Rejected | Plain non-streaming params |
| Polls batch status in a tight loop | Wastes rate limit | Poll every 30–60 s, or check on a schedule |
| "Optimises" by switching model mid-conversation | Caches are model-scoped | One model per conversation; lower effort instead |
| Truncates long inputs silently to fit | User gets a wrong answer with no warning | Refuse or chunk, and say so |
| Forgets that generation time eats the 5-minute TTL | A 4-minute answer leaves ~1 minute | Use 1-hour TTL for long generations or pre-warm |

## Pitfalls

| Mistake | Fix |
|---|---|
| Cache breakpoint before volatile content | Move volatile content after the last breakpoint |
| Assuming caching works on short prompts | 512-token minimum on 5.5 models |
| 1-hour TTL on continuous traffic | 5-minute; reads refresh it |
| Positional handling of batch results | Key by `custom_id` |
| Fallbacks or fast mode in a batch | Not supported |
| `tiktoken` for budgets | `countTokens` with the real model |
| Cascading models to save money | Caches are per model; measure first |

## Checklist
- [ ] Stable prefix ≥ 512 tokens with a breakpoint; volatile data after it.
- [ ] Second identical-prefix call shows `cache_read_input_tokens > 0`.
- [ ] Cache hit rate logged per feature.
- [ ] Non-urgent jobs moved to batches; results keyed by `custom_id`.
- [ ] Oversized inputs caught by token counting before sending.
- [ ] TTL chosen from the measured gap between requests, not by habit.
- [ ] Old 4.x routes migrated so their prompts cross the (lower) 5.5 cache minimum.

## FAQ

**Why is `cache_read_input_tokens` always zero?**
Either the prefix is under the model's minimum (512 tokens on the 5.5 models) or something in it changes between calls: a timestamp, a user name, tool order, unstable JSON, a different model, or changed effort/format settings. Diff two rendered requests, or use cache diagnostics.

**Should I cache user conversations as well as the system prompt?**
Yes for multi-turn chat: put an explicit breakpoint on the system prompt and turn on top-level automatic caching so the growing history is cached too. Keep history append-only.

**5-minute or 1-hour TTL?**
5-minute when requests sharing the prefix come more often than every 5 minutes (reads refresh it free). 1-hour when traffic is bursty with 5–60 minute gaps and the write premium is paid back by fewer cold starts.

**Do batches work with caching?**
Yes, caching works inside batches, but hits are less predictable because requests run in an unknown order. Batches give 50% off regardless, so the saving stacks partly.

**Can I use batches for anything a user is waiting on?**
No. Results arrive asynchronously and usually within hours, not seconds. Use them for overnight jobs, bulk re-tagging and eval runs.

**Is `count_tokens` free?**
It isn't billed as a model call but has its own rate limits. Use it for budget checks on large inputs, not on every small request where the real call's `usage` already tells you.

**Why do my token counts differ from an online tokenizer?**
Online tokenizers are usually OpenAI's (`tiktoken`), which undercounts Claude. Count with the same Claude model you'll call.

**Does changing effort mid-conversation break the cache?**
A top-level effort change invalidates the messages cache; a per-message effort system message (beta) avoids that on current models. Keep effort fixed per route where you can.

**What is the 20-block lookback and when does it bite?**
Each breakpoint looks back at most 20 content positions for an earlier cache entry. A run of parallel `tool_use` blocks counts as one position, and so does a run of `tool_result` blocks. Long sequential tool loops or many image/text blocks in one turn can push past 20, and the next request misses silently. Add an intermediate breakpoint every ~15 blocks.

**Can I cache images and PDFs?**
Yes: they are content blocks and can sit before a breakpoint. Keep them in the same position and byte-identical (same base64 or same Files API `file_id`), or the prefix changes.

**Do message threads replace caching?**
No. Message threads (beta `message-threads-2026-08-12`) let you send only new messages in long loops, which shrinks requests and lowers time to first token at the same price. Billing still follows caching rules. Threads can't be combined with compaction or batches, and are best-effort: keep your own copy of the history.

**How long can a batch request's output be?**
Up to 128K tokens normally; up to 300K on current models with the `output-300k-2026-03-24` beta header (models overview, checked 2026-12-01).

**Is there a cheaper way to keep a cache warm than a real request?**
A `max_tokens: 0` request writes the prefix and bills no output, but it can't be streamed, batched or combined with structured outputs. Only worth it when traffic is sparse and first-response latency matters.

**Should a Roblox or mobile client ever call the API directly to "save a hop"?**
No. Caching happens on your server-side proxy; the client never holds the key ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

## Unverified / changes fast
- Per-model cache minimums in the table above (from the skill reference; Anthropic says to check the docs before relying on 5.5-generation values).
- Worked-example costs are arithmetic from list prices, not invoices.
- Batch processing window and batch rate limits.
- C# batch request type name, `MaxTokens = 0` in C#, cache property nullability.
- Cache diagnostics beta header (the docs say it may no longer be required; the `diagnostics` object is the opt-in).
- All prices as of 2026-11.

- Batch limits (100,000 requests / 256 MB, 24-hour maximum, 29-day results) and the cache-tier table come from Anthropic's skill reference cached 2026-11-03, not re-fetched from the docs on 2026-12-01.
- The `output-300k-2026-03-24` beta was seen on the models overview page on 2026-12-01; which SDK versions expose it as a typed field is unverified.
- Python snippets were not run; field names follow the skill's Python reference.

## Real-world references
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — LRU and TTL caches, content-addressed hashing (for result caching) and scheduling for batch jobs.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Anthropic cookbooks with prompt-caching and batch examples.
- [[Architecture Case Studies - Web, Backend and SaaS]] — batch-versus-online processing splits in real systems.
- [[Official Documentation Directory]] — Claude docs entry points.
- Prompt caching docs: https://platform.claude.com/docs/en/build-with-claude/prompt-caching
- Batch processing docs: https://platform.claude.com/docs/en/build-with-claude/batch-processing
- Token counting docs: https://platform.claude.com/docs/en/build-with-claude/token-counting

## Sources
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md — prefix rules, minimums, TTL, pre-warming (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/cache-diagnostics.md — diagnostics object (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/batch-processing.md — batches (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/token-counting.md — count_tokens (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/pricing.md — multipliers (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence.md (checked 2026-11)
- Anthropic `claude-api` skill reference (cached 2026-11-03) — economics, TTL table, invalidators

- https://platform.claude.com/docs/en/about-claude/models/overview.md — current line-up, cache-read percentages per model, 300K batch output beta (checked 2026-12-01)
- Anthropic `claude-api` skill, `shared/prompt-caching.md` and `python/claude-api/batches.md` (cached 2026-11-03) — tier table, 20-block lookback, concurrent-request timing, batch limits

## Related
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Choosing Models and Providers]]
- [[Claude API from .NET]] · [[Claude API from TypeScript]] · [[Prompt Engineering for App Features]]
- [[RAG - Embeddings, Chunking and Vector Stores]] · [[Evaluating AI Features - Evals and Golden Sets]] · [[AI-Powered Apps MOC]]

- [[Discord Bot Architecture and Scaling]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Observability and Usage-Cost Reporting for AI Calls]]
- [[Chat Memory and Long Conversations]] — keeping long chats cheap: append-only history, summaries, compaction, threads
