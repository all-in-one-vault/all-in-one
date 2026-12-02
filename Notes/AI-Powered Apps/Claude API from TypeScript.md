---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, typescript]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "Complete TypeScript reference for @anthropic-ai/sdk: calls, streaming with finalMessage, adaptive thinking, Zod structured outputs, the Tool Runner and a manual streaming tool loop, caching, token counting, batches, refusal fallbacks, typed errors, a Hono/Express SSE proxy, Electron/Tauri IPC and a local base URL."
use-when: ["calling Claude from a Node, Next.js, Hono or Electron backend", "streaming Claude output to a web or Electron UI", "adding tools or typed JSON output in TypeScript", "keeping the API key out of an Electron or Tauri bundle", "pointing the same SDK at a local model for testing"]
stack: [typescript, nodejs, electron, tauri, zod]
level: intermediate
verified: 2026-11-28
---

# Claude API from TypeScript

> [!summary] TL;DR
> - Package: `@anthropic-ai/sdk` (v1.0.0+ sends API version `2026-10-21`). Default model `claude-opus-5-5`; set `output_config.effort` per route (Opus 5.5 defaults to `medium`).
> - `messages.create`, `messages.stream` + `finalMessage()`, `messages.parse` + `zodOutputFormat`, `beta.messages.toolRunner` + `betaZodTool`, `messages.countTokens` and `messages.batches` cover nearly every feature.
> - Timeouts are **milliseconds** in TS; the SDK retries twice; catch typed errors most-specific first (`APIConnectionError` before `APIError`, it's a subclass).
> - Streaming + client tools: set `eager_input_streaming: true` on each tool and validate inputs before running them.
> - Electron/Tauri apps call **your backend** over IPC → HTTPS; the key never ships.

## Use this note when
- You write a Node/TypeScript server, Next.js route, Hono/Fastify API, Electron main process or CLI that calls Claude.
- You need exact helper import paths (`@anthropic-ai/sdk/helpers/zod`, `.../helpers/beta/zod`).
- Read instead: [[Claude API from .NET]] for C#; [[Building with AI]] for a full Next.js proxy with rate limits; [[Node and TypeScript APIs with Hono and Fastify]] for server setup; [[Structured Outputs and Tool Use]] for schema and tool design.

## Install and client

Not run — check before use.
```bash
npm install @anthropic-ai/sdk zod
```

Not run — check before use.
```ts
import Anthropic from "@anthropic-ai/sdk";

// Reads ANTHROPIC_API_KEY (or ANTHROPIC_AUTH_TOKEN, or an `ant auth login` profile) from the server environment.
const client = new Anthropic({ maxRetries: 3, timeout: 90_000 }); // timeout is in MILLISECONDS in TS

const msg = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 4000,
  output_config: { effort: "low" },
  messages: [{ role: "user", content: "Summarise this changelog in 3 bullets: ..." }],
});

if (msg.stop_reason === "refusal") {
  console.warn("declined:", msg.stop_details?.category);   // stop_details is null for every other reason
} else {
  for (const block of msg.content) if (block.type === "text") console.log(block.text);
}
console.log(msg.usage); // input_tokens, output_tokens, cache_read_input_tokens, cache_creation_input_tokens
```

- `content` is a discriminated union: narrow on `block.type` before touching `.text`.
- Use SDK types (`Anthropic.MessageParam`, `Anthropic.Tool`, `Anthropic.Message`, `Anthropic.ToolResultBlockParam`) instead of redefining them.
- Per-request overrides: `client.messages.create({...}, { timeout: 5_000 })`.
- ESM: `__dirname` is undefined; use `path.dirname(fileURLToPath(import.meta.url))`.
- Stop reasons: `end_turn`, `max_tokens`, `stop_sequence`, `tool_use`, `pause_turn` (server tool paused; send the turn back), `refusal`.

## Adaptive thinking and effort

Not run — check before use.
```ts
const res = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  thinking: { type: "adaptive", display: "summarized" }, // optional on Opus 5.5 (always on); "summarized" returns a readable summary
  output_config: { effort: "high" },                     // low | medium | high | xhigh | max
  messages: [{ role: "user", content: "Plan the migration of my settings file format from v1 to v2: ..." }],
});
for (const b of res.content) {
  if (b.type === "thinking") console.log("[summary]", b.thinking);
  else if (b.type === "text") console.log(b.text);
}
```

On Opus 5.5, `{type: "disabled"}` and `budget_tokens` are **400s**. Default `display` is `"omitted"` (empty thinking text): billing is the same either way.

## Streaming (and stopping the bill)

Not run — check before use.
```ts
const stream = client.messages.stream({
  model: "claude-opus-5-5",
  max_tokens: 64000,
  thinking: { type: "adaptive", display: "summarized" }, // optional: show a reasoning summary instead of a silent pause
  messages,
});

for await (const ev of stream) {
  if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") send(ev.delta.text);
  if (ev.type === "content_block_delta" && ev.delta.type === "thinking_delta") sendThinking(ev.delta.thinking);
}
const final = await stream.finalMessage(); // full Message: stop_reason, usage
// On client disconnect: stream.abort();
```

- Stream whenever output may be long or `max_tokens` is large (needed for 128K output): it avoids HTTP timeouts and lets you show progress ([[UX Patterns for AI Features]]).
- Simpler text-only form: `stream.on("text", (delta) => send(delta))`.
- Don't wrap `.on()` events in `new Promise()`; `finalMessage()` already handles completion, error and abort.
- Mid-stream `error` events (for example `overloaded_error`) surface as thrown errors from the iterator.

## Structured outputs with Zod

Not run — check before use.
```ts
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

const Receipt = z.object({
  merchant: z.string(),
  date: z.string().describe("ISO date, YYYY-MM-DD"),
  total: z.number(),
  currency: z.enum(["GBP", "EUR", "USD"]),
  lines: z.array(z.object({ item: z.string(), amount: z.number() })),
});

const res = await client.messages.parse({
  model: "claude-haiku-5-5",
  max_tokens: 2000,
  output_config: { effort: "low", format: zodOutputFormat(Receipt) },
  messages: [{ role: "user", content: [
    { type: "image", source: { type: "base64", media_type: "image/jpeg", data: jpegB64 } },
    { type: "text", text: "Extract this receipt." },
  ] }],
});

const receipt = res.parsed_output; // typed; null if parsing failed or the model refused
if (!receipt || receipt.total < 0) return showManualEntry();   // ranges are yours to check
```

Schema limits (no `minimum`/`maxLength`, no recursion, `additionalProperties` must be false) are in [[Structured Outputs and Tool Use]]. The old top-level `output_format` parameter is deprecated: use `output_config.format`.

## Tools with the Tool Runner (beta)

Not run — check before use.
```ts
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";

const getChannelSettings = betaZodTool({
  name: "get_channel_settings",
  description: "Return the moderation bot's saved settings for one Discord channel. Read-only.",
  inputSchema: z.object({ channel: z.string() }),
  run: async ({ channel }) => JSON.stringify((await settings.get(channel)) ?? { error: "no settings" }),
});

const final = await client.beta.messages.toolRunner({
  model: "claude-opus-5-5",
  max_tokens: 16000,
  max_iterations: 10,                      // cap the loop
  tools: [getChannelSettings, { type: "web_search_20260209", name: "web_search", max_uses: 3 }],  // server tools mix in as plain objects
  messages: [{ role: "user", content: "Is #general stricter than #memes about links?" }],
});
if (final.stop_reason === "pause_turn") { /* hit max_iterations while a server tool was paused */ }
```

- The runner loops request → tool → result until Claude stops calling tools. For approval gates, return a "user declined" result from `run()` or inspect pending `tool_use` blocks between iterations.
- `betaTool()` from `@anthropic-ai/sdk/helpers/beta/json-schema` takes a raw JSON Schema if you don't want Zod.
- From SDK 0.121.0 the runner resumes `pause_turn` itself. SDK 1.0 removed client-side compaction from the runner.
- Agent choices: [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]].

## Manual streaming tool loop (full control)

Use this when you need a custom transport, your own approval UI between steps, or no beta dependency. It follows Anthropic's pattern: eager input streaming on, validate every input, stop on `refusal`/`max_tokens`, all results in one user message.

Not run — check before use.
```ts
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const ApplyInput = z.object({ setting: z.enum(["slowmode", "link_filter", "welcome_message"]), value: z.string() });

const tools: Anthropic.Tool[] = [{
  name: "update_server_setting",
  description: "Changes a moderation setting for this Discord server. Visible effect; the bot asks the admin first.",
  strict: true,
  eager_input_streaming: true,
  input_schema: {
    type: "object",
    properties: {
      setting: { type: "string", enum: ["slowmode", "link_filter", "welcome_message"] },
      value: { type: "string" },
    },
    required: ["setting", "value"],
    additionalProperties: false,
  },
}];

const messages: Anthropic.MessageParam[] = [{ role: "user", content: "Turn on 10-second slowmode and block invite links." }];

for (let turn = 0; turn < 8; turn++) {
  const stream = client.messages.stream({ model: "claude-opus-5-5", max_tokens: 16000, tools, messages });
  stream.on("text", (t) => ui.append(t));

  let message: Anthropic.Message;
  try {
    message = await stream.finalMessage();
  } catch (err) {
    if (err instanceof Anthropic.APIError) throw err;   // real API errors: let the caller handle
    continue;                                           // unparseable tool JSON or dropped connection: re-issue once more
  }

  if (message.stop_reason === "end_turn" || message.stop_reason === "refusal") break;
  if (message.stop_reason === "pause_turn") { messages.push({ role: "assistant", content: message.content }); continue; }
  if (message.stop_reason === "max_tokens") throw new Error("tool input truncated; raise max_tokens");

  const calls = message.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
  if (calls.length === 0) break;
  messages.push({ role: "assistant", content: message.content });     // echo the whole turn, unchanged

  const results: Anthropic.ToolResultBlockParam[] = [];
  for (const call of calls) {
    const parsed = ApplyInput.safeParse(call.input);
    if (!parsed.success) {
      results.push({ type: "tool_result", tool_use_id: call.id, is_error: true, content: "Invalid input" });
      continue;
    }
    const ok = await ui.confirm(`Set ${parsed.data.setting} to ${parsed.data.value}?`);
    results.push({
      type: "tool_result",
      tool_use_id: call.id,
      content: ok ? await settings.apply(parsed.data) : "User declined this change.",
    });
  }
  messages.push({ role: "user", content: results });                  // all results in ONE message
}
```

`tool_choice: {type: "any" | "tool"}` returns 400 on Opus 5.5 and Sonnet 5.5; `auto` doesn't guarantee a call, so check for a `tool_use` block. Parse tool inputs as JSON objects, never by string matching.

## Prompt caching

Not run — check before use.
```ts
await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 2000,
  cache_control: { type: "ephemeral" },          // automatic: caches up to the last cacheable block
  system: LONG_STABLE_SYSTEM_PROMPT,              // no timestamps / user IDs in here
  messages,
});

// Explicit breakpoint with a 1-hour TTL on a big stable block
await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 2000,
  system: [{ type: "text", text: PRODUCT_MANUAL, cache_control: { type: "ephemeral", ttl: "1h" } }],
  messages,
});
```

Check `usage.cache_read_input_tokens`; if it stays 0 across identical-prefix calls, something in the prefix is changing. Mid-conversation operator instructions go in a `{ role: "system", content: "..." }` message appended to `messages` (supported on Opus/Sonnet/Haiku 5.5, no beta) so the cached prefix survives. More in [[Prompt Caching, Batches and Token Counting]].

## Token counting

Not run — check before use.
```ts
const { input_tokens } = await client.messages.countTokens({ model: "claude-opus-5-5", system, messages });
const estimatedInputUsd = (input_tokens / 1_000_000) * 4;   // Opus 5.5 input $4 / MTok
```

Don't use `tiktoken` or `gpt-tokenizer` for Claude; they undercount.

## Message Batches

Not run — check before use.
```ts
const batch = await client.messages.batches.create({
  requests: notes.map((n) => ({
    custom_id: n.id,
    params: { model: "claude-haiku-5-5", max_tokens: 256, messages: [{ role: "user", content: `Tag: ${n.text}` }] },
  })),
});

let status = batch.processing_status;
while (status !== "ended") {
  await new Promise((r) => setTimeout(r, 60_000));
  status = (await client.messages.batches.retrieve(batch.id)).processing_status;
}

for await (const item of await client.messages.batches.results(batch.id)) {
  if (item.result.type === "succeeded") saveTags(item.custom_id, item.result.message.content);
  else logBatchFailure(item.custom_id, item.result.type);   // errored | canceled | expired
}
```

50% off standard prices; results come back in any order, so key by `custom_id`.

## Refusal fallback (beta, on by default for Opus/Sonnet routes)

Not run — check before use.
```ts
const stream = client.beta.messages.stream({
  model: "claude-opus-5-5",
  max_tokens: 4000,
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",          // Anthropic picks the fallback model per refusal category
  messages,
});
const final = await stream.finalMessage();
for (const b of final.content) if (b.type === "fallback") console.log(`${b.from.model} declined; ${b.to.model} continued`);
if (final.stop_reason === "refusal") showRefusalState();   // the whole chain declined
```

The response's `model` names the model that answered, and `usage.iterations` entries of type `fallback_message` show a fallback ran. Not supported on Message Batches; on Bedrock/Vertex/Foundry use the client-side `betaRefusalFallbackMiddleware`. Haiku 5.5 has no server-side fallback.

## Error handling

Not run — check before use.
```ts
try {
  return await client.messages.create(params);
} catch (err) {
  if (err instanceof Anthropic.RateLimitError) {
    // 429: SDK already retried. Spend-cap 429s have error_code "enforced_spend_limit_reached" and no retry-after.
    return showBusy();
  }
  if (err instanceof Anthropic.APIConnectionError) return showOffline();   // check BEFORE APIError (it's a subclass)
  if (err instanceof Anthropic.BadRequestError) { log(err.message); return showGenericFailure(); }
  if (err instanceof Anthropic.APIError) { log(err.status, err.message); return showGenericFailure(); }
  throw err;
}
```

Catch most-specific first; a single broad catch loses the retryable/non-retryable distinction. Never string-match error messages.

## A minimal SSE proxy (Hono)

Not run — check before use.
```ts
import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import Anthropic from "@anthropic-ai/sdk";

const app = new Hono();
const claude = new Anthropic();                    // key from server env only

app.post("/api/ai/explain", async (c) => {
  const user = await requireUser(c);              // your licence/session check
  if (!(await budget.allow(user.id))) return c.json({ error: "quota" }, 402);
  const { text } = await c.req.json<{ text: string }>();
  if (typeof text !== "string" || text.length > 8000) return c.json({ error: "bad input" }, 400);

  return streamSSE(c, async (sse) => {
    const stream = claude.messages.stream({
      model: "claude-opus-5-5",
      max_tokens: 2000,
      output_config: { effort: "low" },
      system: [{ type: "text", text: PROMPTS.explain, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `<log>${JSON.stringify(text)}</log>` }],
    });
    sse.onAbort(() => stream.abort());            // client gone: stop paying
    stream.on("text", (t) => void sse.writeSSE({ data: JSON.stringify(t) }));
    const final = await stream.finalMessage();
    await budget.record(user.id, "explain-v3", final.usage);
    await sse.writeSSE({ event: "done", data: "{}" });
  });
});
```

`streamSSE` and `onAbort` are Hono helpers (check your Hono version). The server, not the client, picks model, prompt, tools and `max_tokens`.

## Desktop shells: Electron and Tauri

The rule from [[Keys, Cost Control and Abuse Prevention for Paid Apps]] applies: an Electron `asar` or Tauri bundle is just a zip on the user's disk. Never put `ANTHROPIC_API_KEY` in it, in `.env`, or in renderer code.

Not run — check before use.
```ts
// Electron main process: forward to YOUR backend with the user's session token.
ipcMain.handle("ai:explain", async (event, text: string) => {
  const res = await fetch("https://api.example.com/api/ai/explain", {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${await session.token()}` },
    body: JSON.stringify({ text }),
  });
  if (res.status === 402) return { error: "quota" };
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    event.sender.send("ai:chunk", decoder.decode(value, { stream: true }));
  }
  return { ok: true };
});
```

Keep `contextIsolation` on and expose only `ai:explain` through `contextBridge`; never expose a generic "call any URL" bridge. Tauri: do the same from a Rust command, or from a sidecar.

## Local model with the same SDK (provider-neutral, not Claude)

Ollama and llama.cpp's `llama-server` implement a subset of the Messages API, so the same client class works locally:

Not run — check before use.
```ts
const local = new Anthropic({ baseURL: "http://localhost:11434", apiKey: "ollama" }); // key is ignored locally
const r = await local.messages.create({
  model: "qwen3-coder",            // whatever model you pulled
  max_tokens: 1024,
  messages: [{ role: "user", content: "Tag this note: ..." }],
});
```

Ollama's compatibility layer doesn't support `tool_choice`, prompt caching, token counting, batches, citations or PDF blocks, and accepts only base64 images. Treat it as a different model with its own evals ([[Local and On-Device Models on Windows]]).

## Long conversations: compaction, threads and system messages

| Need | Use | Key detail |
|---|---|---|
| Chat that can outgrow the context window | Compaction (beta `compact-2026-01-12`, `context_management: { edits: [{ type: "compact_20260112" }] }` on `client.beta.messages.create`) | Push `{ role: "assistant", content: response.content }` every turn — extracting only the text loses the compaction block |
| Long tool loops with smaller requests and lower time to first token | Message threads (beta `message-threads-2026-08-12`, `client.beta.messages.thread(...)` helper) | Best-effort: keep your own copy; not combinable with compaction, batches or token counting; not ZDR eligible |
| Change instructions mid-chat ("terse mode on") | Append `{ role: "system", content: "..." }` to `messages` | Must follow a user message; last entry or followed by an assistant turn; keeps the cached prefix |
| Drop bulky old tool results | Context editing (beta `context-management-2025-06-27`, `clear_tool_uses_20250919`) | Clearing, not summarising |

Pick one of compaction or threads per conversation, not both. For a support chat on your website, a fresh conversation per visit plus a 20-turn cap is usually simpler than either.

## Worked example

**Feature:** an "Ask the docs" box on the website of Shrinkr, an example image-resizer CLI tool. Answers must cite the docs page they came from, stream into the page, and cost little enough to leave open to visitors with a rate limit.

**Step 1 — content.** Export the 6 most-read docs pages (installation, CLI flags, batch presets, supported formats, licence, troubleshooting) as plain text at build time — about 9,000 tokens in total. That is small enough to send whole on every request with a cache breakpoint, so no vector store is needed yet ([[RAG - Embeddings, Chunking and Vector Stores]] for when it grows).

**Step 2 — the endpoint (Hono).** Documents go in as `document` blocks with citations on; citations are incompatible with `output_config.format`, so this route returns prose. Not run — check before use.

```ts
import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import Anthropic from "@anthropic-ai/sdk";
import { DOCS } from "./docs.generated.js"; // [{ title, url, text }], built at deploy time, stable order

const app = new Hono();
const claude = new Anthropic();

const docBlocks: Anthropic.ContentBlockParam[] = DOCS.map((d, i) => ({
  type: "document",
  source: { type: "text", media_type: "text/plain", data: d.text },
  title: d.title,
  citations: { enabled: true },
  ...(i === DOCS.length - 1 ? { cache_control: { type: "ephemeral" as const, ttl: "1h" as const } } : {}),
}));

app.post("/api/ask", async (c) => {
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  if (!(await limiter.allow(ip, { perHour: 15 }))) return c.json({ error: "slow down" }, 429);
  const { question } = await c.req.json<{ question: string }>();
  if (typeof question !== "string" || question.length > 500) return c.json({ error: "bad input" }, 400);

  return streamSSE(c, async (sse) => {
    const stream = claude.messages.stream({
      model: "claude-opus-5-5",
      max_tokens: 1500,
      output_config: { effort: "low" },
      system: "You answer questions about Shrinkr using only the attached docs. If the docs don't cover it, say so and link the contact page. Max 120 words.",
      messages: [{ role: "user", content: [...docBlocks, { type: "text", text: question }] }],
    });
    sse.onAbort(() => stream.abort());
    stream.on("text", (t) => void sse.writeSSE({ event: "text", data: JSON.stringify(t) }));

    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") await sse.writeSSE({ event: "refused", data: "{}" });
    // Collect cited document titles so the page can show "Sources: CLI flags, Troubleshooting"
    const cited = new Set<string>();
    for (const b of final.content) {
      if (b.type === "text") for (const cit of b.citations ?? []) if ("document_title" in cit && cit.document_title) cited.add(cit.document_title);
    }
    await sse.writeSSE({ event: "sources", data: JSON.stringify([...cited]) });
    await sse.writeSSE({ event: "done", data: JSON.stringify({ cacheRead: final.usage.cache_read_input_tokens }) });
  });
});
```

**Step 3 — the browser side.** `EventSource` only does GET, so read the stream with `fetch`. Not run — check before use.

```ts
export async function ask(question: string, onText: (t: string) => void, signal: AbortSignal) {
  const res = await fetch("/api/ask", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question }), signal,
  });
  if (res.status === 429) throw new Error("Too many questions — try again in a few minutes.");
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "", sources: string[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) >= 0) {
      const frame = buffer.slice(0, idx); buffer = buffer.slice(idx + 2);
      const event = /^event: (.*)$/m.exec(frame)?.[1];
      const data = /^data: (.*)$/m.exec(frame)?.[1] ?? "null";
      if (event === "text") onText(JSON.parse(data));
      if (event === "sources") sources = JSON.parse(data);
    }
  }
  return sources;
}
```

**Step 4 — cost.** With the 9,000-token docs block cached for 1 hour, each question costs roughly 9,000 cached-read tokens ($0.0018 on Opus 5.5) + ~40 question tokens + ~200 output tokens ($0.004) ≈ **$0.006**; the hourly cache write is ~$0.07. At 300 questions a day that is under $2.50/day. If evals pass on Haiku 5.5 it drops to about $0.0002 a question.

**Step 5 — guard rails.** Per-IP rate limit, 500-character cap, no tools, docs-only system prompt, `stop_reason` handled, and a weekly look at unanswered questions to decide which docs page to write next ([[Evaluating AI Features - Evals and Golden Sets]]).

## What great looks like

- [ ] One `client` instance per process, created at startup; `timeout` (milliseconds) and `maxRetries` set deliberately.
- [ ] A typed route config (`model`, `effort`, `max_tokens`, prompt version) per feature; no model ids scattered through handlers.
- [ ] Streaming for anything user-facing or with `max_tokens` above ~16K; `finalMessage()` instead of hand-built promise wrappers.
- [ ] `stop_reason` handled everywhere: `end_turn`, `max_tokens`, `refusal`, `tool_use`, `pause_turn`.
- [ ] Errors caught most-specific first with SDK classes; no string matching on messages.
- [ ] SDK types (`Anthropic.MessageParam`, `Anthropic.Tool`, `Anthropic.Message`) used instead of home-made interfaces.
- [ ] No API key in any browser, Electron renderer, extension or mobile bundle; the server owns prompts and limits.
- [ ] Client disconnect aborts the upstream request (`AbortSignal` passed through).
- [ ] Unit tests run without network (the client is injected and faked); a separate eval suite hits the real API.
- [ ] `usage` (including cache read/write) logged per call with feature and prompt version.

## A typed route config

Not run — check before use. Keeps model choices in one place so an eval result changes one line.

```ts
import Anthropic from "@anthropic-ai/sdk";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
interface Route { model: string; effort: Effort; maxTokens: number; promptId: string; stream: boolean }

export const ROUTES = {
  ask:      { model: "claude-sonnet-5-5", effort: "low",    maxTokens: 2_000,  promptId: "ask-v4",      stream: true  },
  classify: { model: "claude-haiku-5-5",  effort: "low",    maxTokens: 200,    promptId: "classify-v2", stream: false },
  report:   { model: "claude-opus-5-5",   effort: "medium", maxTokens: 64_000, promptId: "report-v1",   stream: true  },
} as const satisfies Record<string, Route>;

export const client = new Anthropic({ timeout: 120_000, maxRetries: 2 });   // milliseconds in TS

export function baseParams(route: keyof typeof ROUTES, system: string) {
  const r = ROUTES[route];
  return {
    model: r.model,
    max_tokens: r.maxTokens,
    output_config: { effort: r.effort },
    system: [{ type: "text" as const, text: system, cache_control: { type: "ephemeral" as const } }],
  };
}
```

## Next.js App Router: streaming route handler

Not run — check before use. Web-standard `Response` with a `ReadableStream`; the request's `signal` aborts the upstream call when the browser disconnects.

```ts
// app/api/ai/answer/route.ts
import { client, baseParams } from "@/lib/ai";
import { getSession, checkBudget, recordUsage } from "@/lib/server";

export const runtime = "nodejs";   // the SDK also runs on edge runtimes, but keep long streams on Node unless measured

export async function POST(req: Request) {
  const user = await getSession(req);
  if (!user) return new Response("unauthorised", { status: 401 });
  if (!(await checkBudget(user.id))) return new Response("quota", { status: 402 });
  const { question } = (await req.json()) as { question: string };
  if (typeof question !== "string" || question.length > 4_000) return new Response("bad input", { status: 400 });

  const stream = client.messages.stream(
    { ...baseParams("ask", ASK_PROMPT), messages: [{ role: "user", content: `<question>${JSON.stringify(question)}</question>` }] },
    { signal: req.signal },
  );
  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (o: unknown) => controller.enqueue(enc.encode(`data: ${JSON.stringify(o)}\n\n`));
      stream.on("text", (t) => send({ type: "text", text: t }));
      try {
        const final = await stream.finalMessage();
        await recordUsage(user.id, "ask", final.usage);
        send({ type: "end", stop_reason: final.stop_reason });
      } catch {
        send({ type: "end", stop_reason: "error" });
      } finally {
        controller.close();
      }
    },
    cancel() { stream.abort(); },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
}
```

The browser side of this protocol is the `useAiAnswer` hook in [[UX Patterns for AI Features]].

## Testing without the network (Vitest)

Not run — check before use. Inject the client so tests can replace `messages.create` with a fake returning a typed `Message`.

```ts
import { describe, it, expect, vi } from "vitest";
import type Anthropic from "@anthropic-ai/sdk";
import { classify } from "../src/classify";   // classify(client, text) → "spam" | "ok" | null

const fakeMessage = (text: string, stop: Anthropic.Message["stop_reason"] = "end_turn") =>
  ({ id: "msg_test", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text, citations: null }],
     stop_reason: stop, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 3 } }) as unknown as Anthropic.Message;

describe("classify", () => {
  it("returns null on refusal", async () => {
    const client = { messages: { create: vi.fn().mockResolvedValue(fakeMessage("", "refusal")) } } as unknown as Anthropic;
    expect(await classify(client, "hello")).toBeNull();
  });
  it("parses the label", async () => {
    const client = { messages: { create: vi.fn().mockResolvedValue(fakeMessage('{"label":"spam"}')) } } as unknown as Anthropic;
    expect(await classify(client, "free nitro click here")).toBe("spam");
  });
});
```

Fakes test your handling of stop reasons, parsing and errors; quality is tested by evals against the real model ([[Evaluating AI Features - Evals and Golden Sets]]).

## Second worked example — a discord.js `/ask` command

**Goal:** a TypeScript Discord bot answers `/ask` from the server's FAQ (cached in the system prompt, ~7,000 tokens), streams by editing the reply, and enforces a per-guild budget ([[Discord Bots Build Guide]]).

Not run — check before use.

```ts
import { Client, GatewayIntentBits, Events, MessageFlags, type ChatInputCommandInteraction } from "discord.js";
import { client as claude, baseParams } from "./ai.js";
import { guildBudgetOk, recordGuildUsage, faqFor } from "./store.js";

const bot = new Client({ intents: [GatewayIntentBits.Guilds] });   // no Message Content intent needed for slash commands

bot.on(Events.InteractionCreate, async (i) => {
  if (!i.isChatInputCommand() || i.commandName !== "ask") return;
  await handleAsk(i);
});

async function handleAsk(i: ChatInputCommandInteraction) {
  if (!i.guildId || !(await guildBudgetOk(i.guildId))) {
    return i.reply({ content: "This server has used today's AI answers.", flags: MessageFlags.Ephemeral });
  }
  await i.deferReply();                                    // within 3 seconds
  const question = i.options.getString("question", true).slice(0, 1_000);
  const system = `You answer questions about this Discord server using only the FAQ below. If it isn't covered, say so ` +
                 `and suggest asking a moderator. Under 120 words.\n<faq>${await faqFor(i.guildId)}</faq>`;
  const stream = claude.messages.stream({
    ...baseParams("ask", system),
    messages: [{ role: "user", content: `<question>${JSON.stringify(question)}</question>` }],
  });
  let text = "", last = 0;
  stream.on("text", async (t) => {
    text += t;
    if (Date.now() - last > 1_200) { last = Date.now(); await i.editReply({ content: text.slice(0, 1_900) + " ▍", allowedMentions: { parse: [] } }); }
  });
  try {
    const final = await stream.finalMessage();
    await recordGuildUsage(i.guildId, final.usage);
    const body = final.stop_reason === "refusal" ? "I can't help with that one." : text.slice(0, 1_900);
    await i.editReply({ content: `${body}\n-# AI answer from the server FAQ`, allowedMentions: { parse: [] } });
  } catch {
    await i.editReply({ content: "The AI helper is unavailable right now. Try again in a minute." });
  }
}

await bot.login(process.env.DISCORD_TOKEN);
```

Notes: the FAQ goes **before** the question so it caches (one cache entry per guild FAQ version); the guild id and user never enter the system prompt; `allowedMentions: { parse: [] }` stops AI text from pinging anyone; long answers are trimmed to Discord's limit with room for the footer.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| `new Anthropic()` inside every request handler | One shared client per process |
| `timeout: 60` thinking it's seconds | TS timeouts are milliseconds |
| Wrapping `.on("end")` in a hand-made Promise | `await stream.finalMessage()` |
| Accessing `response.content[0].text` directly | Narrow on `block.type === "text"` and check `stop_reason` |
| Defining `interface ChatMessage {...}` | Use `Anthropic.MessageParam` |
| `catch (e: any)` + `e.message.includes("429")` | `instanceof Anthropic.RateLimitError` etc., most specific first |
| Using `__dirname` in an ESM file to load prompts | `fileURLToPath(import.meta.url)` |
| Calling the API from a React component or Electron renderer | Server route or main-process IPC to your backend |
| Not passing `signal` through | Abort upstream when the client disconnects |
| Sending `temperature` copied from an old tutorial | Remove; rejected on current models / API version |

## Pitfalls

| Mistake | Fix |
|---|---|
| `timeout: 90` thinking it's seconds | It's milliseconds in TS: `90_000` |
| Annotating server tools as `Anthropic.Tool[]` | `Tool` is the custom-tool variant only; let inference work or use `Anthropic.Messages.ToolUnion[]` |
| Mixing beta and non-beta types | `client.beta.messages.*` returns `BetaContentBlock[]`; don't pass it to non-beta params without narrowing |
| `temperature`, prefill, `budget_tokens` from old tutorials | Remove; 400 on current models / API version |
| Forced `tool_choice` | 400 on Opus/Sonnet 5.5; `auto` + `strict` + instruction |
| Extracting only text from responses in long chats with compaction | Append full `response.content` so compaction blocks survive |
| Calling the API from the renderer | Main process → your backend; key on the server |
| Trusting `parsed_output` blindly | It's null on refusal/parse failure; check ranges yourself |
| Combining citations with `output_config.format` | 400; pick one per route |
| Using `EventSource` for a POST stream | It only does GET; read `fetch` body with a `TextDecoderStream` |
| Using `__dirname` in an ESM `.ts` file | `path.dirname(fileURLToPath(import.meta.url))` |

## Checklist
- [ ] `@anthropic-ai/sdk` ≥ 1.0.0 and Zod installed.
- [ ] Effort explicit per route; `max_tokens` sized to the UI; streaming for long output.
- [ ] `stop_reason` handled everywhere; refusal fallback on Opus/Sonnet routes.
- [ ] Typed error chain; `stream.abort()` on client disconnect.
- [ ] Tool inputs validated; side effects confirmed by the user.
- [ ] No key in any shipped bundle.

## Quick reference

| Task | Call |
|---|---|
| Reply | `client.messages.create({...})` |
| Stream | `client.messages.stream({...})` → `for await` / `.on("text")` → `.finalMessage()` |
| Typed JSON | `client.messages.parse({ output_config: { format: zodOutputFormat(S) } })` → `.parsed_output` |
| Tools loop | `client.beta.messages.toolRunner({ tools: [betaZodTool(...)] })` |
| Count | `client.messages.countTokens({...})` → `.input_tokens` |
| Batch | `client.messages.batches.create / retrieve / results` |
| Models | `client.models.list()`, `client.models.retrieve("claude-opus-5-5")` |
| Fast mode | `speed: "fast"` (Opus 5.5, $8 / $40) |

## FAQ

**Can I call Claude from browser JavaScript?**
Not with your key — anyone can read it from the bundle or network tab. Call your own backend, which holds the key and enforces limits ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

**`messages.create` or `messages.stream`?**
Stream whenever a person watches or `max_tokens` is large; use `finalMessage()` to get the whole `Message` at the end. Use `create` for short background calls such as tagging.

**How do I get typed JSON back?**
`client.messages.parse` with `output_config: { format: zodOutputFormat(Schema) }` and read `parsed_output`, which is `null` on refusal or parse failure. Check value ranges yourself.

**Why is my tool loop failing on the first request after upgrading to Opus 5.5?**
Probably `tool_choice: { type: "any" }` or `{ type: "tool" }`, which now return 400. Use `auto` with an instruction naming the tool and `strict: true` on the tool.

**Does the SDK work on Cloudflare Workers, Deno or Bun?**
It uses `fetch` and is designed to run on modern runtimes, but check the SDK README for current runtime support and test streaming on your platform (**unverified** per runtime).

**How do I stop paying when a user closes the tab?**
Call `stream.abort()` from your framework's abort hook (`sse.onAbort` in Hono, `req.on("close")` in Express). Unread output after abort isn't generated.

**Should the Electron renderer talk to my backend directly?**
Route it through the main process via a narrow `contextBridge` API so the session token and URL logic stay out of renderer code, and keep `contextIsolation` on.

**How do I test without spending money?**
Mock your own wrapper in unit tests, point integration tests at a local model through `baseURL` for shape checks, and run real-model evals only in an opt-in job ([[Evaluating AI Features - Evals and Golden Sets]]).

**Does the SDK run on edge runtimes (Vercel Edge, Cloudflare Workers, Deno, Bun)?**
The SDK uses standard `fetch` and targets multiple runtimes; check the SDK README for the current runtime list (**unverified** for each runtime and version). Prefer Node for long streams until measured.

**How do I unit-test code that calls Claude?**
Inject the client and fake `messages.create` / `messages.stream` with typed fixtures for each stop reason. Keep real-API tests in a separate eval suite that runs on demand or nightly.

**Should a discord.js bot stream answers?**
Yes, by deferring and editing the reply about once a second; never per token. Disable mentions in AI output.

**Where do Managed Agents fit in TypeScript?**
`client.beta.agents`, `client.beta.environments` and `client.beta.sessions` (events via `client.beta.sessions.events.stream/send`). Create the agent once (setup), then create sessions per job; see [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]].

## Unverified / changes fast
- Hono's `streamSSE`/`onAbort` API shape in your Hono version.
- Exact SDK version numbers (1.0.0 release cut-over, 0.121.0 / 0.136.0 runner behaviour) as quoted from Anthropic's skill notes.
- Ollama / llama.cpp Messages API coverage changes release to release.
- Beta header dates (`server-side-fallback-2026-07-01`, `compact-2026-01-12`) may be superseded.
- The citation object narrowing (`"document_title" in cit`) in the worked example; check the SDK's citation union types.
- `client.beta.messages.thread(...)` helper name and signature (from Anthropic's skill notes).

- Edge-runtime support details for the current SDK major.
- The `fakeMessage` cast skips fields newer SDK `Message` types may require; adjust to the installed types.
- discord.js v14 API names (`MessageFlags.Ephemeral`, `allowedMentions`) as of late 2026.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Open WebUI and LibreChat show production streaming chat UIs; the SDK repos and cookbooks.
- [[Reference Repos - Websites and Web Apps]] — site stacks to host an "Ask the docs" endpoint next to.
- [[Reference Repos - Backends and APIs]] — Hono/Fastify services with auth and rate limiting.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Cloudflare Workers isolates for edge proxies.
- [[Standards, RFCs and Specs Every App Developer Meets]] — the HTML server-sent events format and HTTP specs.
- Anthropic TypeScript SDK: https://github.com/anthropics/anthropic-sdk-typescript
- Citations docs: https://platform.claude.com/docs/en/build-with-claude/citations
- Streaming docs: https://platform.claude.com/docs/en/build-with-claude/streaming

## Sources
- https://platform.claude.com/docs/en/api/sdks/typescript — SDK install and options (checked 2026-11)
- https://github.com/anthropics/anthropic-sdk-typescript — helpers and examples (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/structured-outputs.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/effort.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/batch-processing.md (checked 2026-11)
- https://platform.claude.com/docs/en/api/rate-limits.md (checked 2026-11)
- https://docs.ollama.com/api/anthropic-compatibility.md — Ollama Messages subset (checked 2026-11)
- https://huggingface.co/blog/ggml-org/anthropic-messages-api-in-llamacpp — llama-server Messages API (checked 2026-11)
- Anthropic `claude-api` skill reference (cached 2026-11-03)

- Anthropic `claude-api` skill, `typescript/claude-api/README.md` and `typescript/managed-agents/README.md` (cached 2026-11-03) — client options, streaming helpers, typed errors, Managed Agents session events

## Related
- [[Claude API from .NET]] · [[Structured Outputs and Tool Use]] · [[Prompt Caching, Batches and Token Counting]]
- [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] · [[Building an MCP Server for Your App]]
- [[Building with AI]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[TypeScript Essentials for Apps]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[AI-Powered Apps MOC]]

- [[Discord Bots Build Guide]] · [[Template - Discord Bot]] · [[Testing TypeScript, Python and Rust Code]]
- [[Claude API from Python]] — the same patterns with the `anthropic` Python SDK 2.x (type-checked, offline tests)
