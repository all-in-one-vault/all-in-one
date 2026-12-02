---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, tool-use]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "How to get guaranteed JSON (output_config.format) and safe tool calls (strict tools, parallel results, eager streaming) from Claude, with schema limits, C# and TypeScript loops, server tools and their prices, tool search and side-effect rules for shipped apps."
use-when: ["turning a model reply into data your code can switch on", "letting the model call functions in your app", "writing a manual tool loop in C# or TypeScript", "deciding between structured output, a tool or a server tool", "adding web search or code execution to a feature"]
stack: [claude-api, csharp, typescript]
level: intermediate
verified: 2026-11-27
---

# Structured Outputs and Tool Use

> [!summary] TL;DR
> - **Answer is data** → `output_config.format` (JSON schema). **Model must fetch or act** → tools with `strict: true`. Both can be combined in one request.
> - Forced `tool_choice` (`any`/`tool`) returns **400** on Opus 5.5 and Sonnet 5.5: use structured outputs, or `auto` + a clear instruction + `strict`.
> - Schemas can't express numeric ranges, string lengths or `oneOf`: validate in code after parsing.
> - Tool rules: descriptions are prompts; errors are `is_error` results; run parallel calls concurrently and return **all** results in **one** user message; confirm anything with a side effect.
> - Streaming + client tools: `eager_input_streaming: true` per tool, then validate each input yourself (the server stops validating).

## Use this note when
- A feature needs typed output (classification, extraction, a settings change) or the model needs to call your code.
- Read instead: [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] for multi-step agents, [[MCP for App Developers]] for exposing tools to other hosts, [[Claude API from .NET]] / [[Claude API from TypeScript]] for SDK basics.

## Decision guide

| Need | Use |
|---|---|
| The answer itself is data (classification, extraction, a settings change to apply) | `output_config.format` (JSON schema) |
| The model must fetch data or act during the answer | Tools (`tools: [...]`), ideally `strict: true` |
| Both: call tools, then return a typed final answer | Combine them in one request |
| Guaranteed tool call (old `tool_choice: any/tool`) | Not available on Opus 5.5 / Sonnet 5.5 (400). Use structured outputs, or `auto` + a clear instruction + `strict` |
| Fresh web facts | Server tool `web_search_20260209` (+ `web_fetch_20260209`) |
| Maths, data crunching, charts | Server tool `code_execution_20260521` |
| 30+ tools, most rarely used | Tool search (`tool_search_tool_bm25_20251119`) with `defer_loading: true` |
| Tools another vendor hosts | MCP connector or your own MCP client ([[MCP for App Developers]]) |
| Answer with source quotes | Citations on `document` blocks (not combinable with `output_config.format`) |

## Structured outputs

Set `output_config.format = { type: "json_schema", schema }`. The JSON arrives in the text block; the SDK helpers (`messages.parse` + Zod in TS, `JsonOutputFormat` in C#) build and parse it. The old top-level `output_format` parameter is deprecated.

**Supported JSON Schema:** basic types, `enum`/`const`, `anyOf`, `allOf` (limited), `$ref`/`$defs`, `default`, `required`, `additionalProperties: false`, string formats (`date-time`, `date`, `email`, `uri`, `uuid`, …), `minItems` of 0 or 1, simple regex `pattern`.

**Not supported (400):** recursive schemas, `oneOf` (use `anyOf`), `not`, numeric limits (`minimum`, `maximum`, `multipleOf`), `minLength`/`maxLength`, array limits beyond `minItems` 0/1, `additionalProperties` other than `false`, regex backreferences/lookaround.

So validate ranges yourself after parsing:

Not run — check before use.
```ts
const parsed = res.parsed_output;
if (!parsed || parsed.daily_goal < 1 || parsed.daily_goal > 20) return fallbackToManualUI();
```

### TypeScript: typed settings intent

Example: the settings box in a habit-tracker app ("remind me at 7 and turn dark mode on").

Not run — check before use.
```ts
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

const Intent = z.object({
  setting: z.enum(["daily_goal", "reminder_time", "dark_mode", "week_start", "none"]),
  value: z.string().nullable().describe("Number 1-20, 'HH:MM', 'on'/'off', a weekday, or null if the user gave no value"),
  confidence: z.enum(["high", "medium", "low"]),
  needs_clarification: z.string().nullable().describe("A short question if the request is ambiguous"),
});

const client = new Anthropic();
const res = await client.messages.parse({
  model: "claude-haiku-5-5",
  max_tokens: 256,
  output_config: { effort: "low", format: zodOutputFormat(Intent) },
  system: SETTINGS_PROMPT,
  messages: [{ role: "user", content: userText }],
});
if (res.stop_reason === "refusal" || !res.parsed_output) return showManualSettings();
```

### C#: the same with a raw schema

Not run — check before use.
```csharp
var schema = new Dictionary<string, JsonElement>
{
    ["type"] = JsonSerializer.SerializeToElement("object"),
    ["properties"] = JsonSerializer.SerializeToElement(new
    {
        setting = new { type = "string", @enum = new[] { "daily_goal", "reminder_time", "dark_mode", "week_start", "none" } },
        value = new { anyOf = new object[] { new { type = "string" }, new { type = "null" } } },
        confidence = new { type = "string", @enum = new[] { "high", "medium", "low" } },
    }),
    ["required"] = JsonSerializer.SerializeToElement(new[] { "setting", "value", "confidence" }),
    ["additionalProperties"] = JsonSerializer.SerializeToElement(false),
};

var res = await client.Messages.Create(new MessageCreateParams
{
    Model = "claude-haiku-5-5",
    MaxTokens = 256,
    OutputConfig = new OutputConfig { Effort = Effort.Low, Format = new JsonOutputFormat { Schema = schema } },
    Messages = [new UserMessageParam { Content = userText }],
});
```

**Behaviour to plan for**
- The first request with a new schema is slower while the grammar compiles; compiled grammars are cached for 24 hours from last use. Warm a new schema at deploy time.
- The format adds a hidden system prompt (input tokens), and changing the format invalidates the prompt cache for that conversation.
- Check `stop_reason` first: `refusal` or `max_tokens` can leave you without valid JSON.
- Citations can't be combined with `output_config.format` (400).
- Not available with `max_tokens: 0` pre-warming. Organisations using customer-managed encryption keys can't use structured outputs on Fable 5.2.

### Schema design tips for apps
- Use `enum` for anything your code switches on (setting ids, categories, actions). Include a `"none"` / `"unknown"` member so the model has an honest exit.
- Allow `null` (`anyOf: [{type: "string"}, {type: "null"}]`) for optional facts so the model doesn't invent values.
- Add `description`s on fields: they act as per-field instructions.
- Include a `confidence` enum (`high`/`medium`/`low`) or a `needs_clarification` string if your UI can use it ([[UX Patterns for AI Features]]).
- Keep it flat and small; deeply nested schemas cost tokens and grammar-compile time.
- Version the schema with the prompt and the eval set ([[Evaluating AI Features - Evals and Golden Sets]]).

## Tool use

A tool is a name, a description and an `input_schema`. Claude replies with `stop_reason: "tool_use"` and one or more `tool_use` blocks; you run them and send back `tool_result` blocks in the next user message.

### Writing good tools

- **Descriptions are prompts.** Say what the tool does, when to use it, what it returns, and whether it changes anything ("Read-only." / "Changes the user's reminder settings.").
- **`strict: true`** (top-level on the tool, not on `tool_choice`) guarantees the input validates against the schema; needs `additionalProperties: false` and `required`.
- **Few, coarse tools** beat many tiny ones. Return compact JSON, not whole files.
- **Errors are results:** return `{ type: "tool_result", tool_use_id, is_error: true, content: "Habit not found" }` rather than throwing or dropping the call.
- **Parallel calls:** one assistant turn may contain several `tool_use` blocks. Run them concurrently and return **all** results in **one** user message; splitting them teaches the model to stop calling in parallel. `disable_parallel_tool_use` with `auto` limits it to one call.
- **Parse inputs as JSON**, never by string matching: newer models can escape strings differently (Unicode, forward slashes).
- **Echo the assistant turn unchanged** (including thinking blocks and their signatures) before your tool results.
- **Cost:** any tool adds about 286 system-prompt tokens on the 5.5 models, plus your definitions. Many tools? Use tool search with `defer_loading` (never defer every tool, and never defer the search tool itself, or you get a 400).

### A strict tool definition (TypeScript)

Not run — check before use.
```ts
const tools: Anthropic.Tool[] = [{
  name: "update_app_setting",
  description: "Changes a setting in the user's habit tracker. Has a visible effect; the app asks the user to confirm first.",
  strict: true,
  input_schema: {
    type: "object",
    properties: {
      setting: { type: "string", enum: ["daily_goal", "reminder_time", "dark_mode"] },
      value: { type: "string", description: "Number 1-20 for daily_goal, 'HH:MM' for reminder_time, 'on'/'off' for dark_mode" },
      reason: { type: "string", description: "One short sentence shown to the user" },
    },
    required: ["setting", "value", "reason"],
    additionalProperties: false,
  },
}];
```

### Parallel tool results in TypeScript

Not run — check before use.
```ts
const calls = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
const results: Anthropic.ToolResultBlockParam[] = await Promise.all(calls.map(async (call) => {
  try {
    return { type: "tool_result", tool_use_id: call.id, content: JSON.stringify(await runTool(call.name, call.input)) };
  } catch (e) {
    return { type: "tool_result", tool_use_id: call.id, is_error: true, content: String(e) };
  }
}));
messages.push({ role: "assistant", content: response.content });
messages.push({ role: "user", content: results });   // every tool_use id answered, one message
```

A full streaming loop with eager input streaming, validation and confirmations is in [[Claude API from TypeScript]].

### A manual tool loop in C# (official SDK)

Not run — check before use.
```csharp
using Anthropic;
using Anthropic.Models.Messages;
using System.Text.Json;

AnthropicClient client = new();
List<MessageParam> messages = [new UserMessageParam { Content = "Remind me at 7am and turn dark mode on." }];

var tools = new List<ToolUnion>
{
    new Tool
    {
        Name = "update_app_setting",
        Description = "Changes a habit-tracker setting. Visible effect; the app confirms with the user first.",
        InputSchema = new()
        {
            Properties = new Dictionary<string, JsonElement>
            {
                ["setting"] = JsonSerializer.SerializeToElement(new { type = "string", @enum = new[] { "daily_goal", "reminder_time", "dark_mode" } }),
                ["value"] = JsonSerializer.SerializeToElement(new { type = "string" }),
            },
            Required = ["setting", "value"],
        },
    },
};

for (var turn = 0; turn < 8; turn++)                       // hard cap on loop length
{
    Message response = await client.Messages.Create(new MessageCreateParams
    {
        Model = "claude-opus-5-5", MaxTokens = 4000, Tools = tools, Messages = messages,
        OutputConfig = new OutputConfig { Effort = Effort.Medium },
    });
    if (response.StopReason != "tool_use") { Show(response); break; }   // end_turn, refusal, max_tokens

    List<ContentBlockParam> echo = [];
    List<ContentBlockParam> results = [];
    foreach (ContentBlock block in response.Content)
    {
        if (block.TryPickText(out var t)) echo.Add(new TextBlockParam { Text = t.Text });
        else if (block.TryPickThinking(out var th))
            echo.Add(new ThinkingBlockParam { Thinking = th.Thinking, Signature = th.Signature }); // keep signature
        else if (block.TryPickRedactedThinking(out var rt))
            echo.Add(new RedactedThinkingBlockParam { Data = rt.Data });
        else if (block.TryPickToolUse(out var tu))
        {
            echo.Add(new ToolUseBlockParam { ID = tu.ID, Name = tu.Name, Input = tu.Input });
            string setting = tu.Input["setting"].GetString()!;
            string value = tu.Input["value"].GetString()!;
            if (!AppSettings.IsValid(setting, value))                     // validate again in code
            {
                results.Add(new ToolResultBlockParam { ToolUseID = tu.ID, Content = "Invalid value", IsError = true });
                continue;
            }
            bool ok = await ConfirmWithUserAsync(setting, value);   // human in the loop for anything visible
            results.Add(new ToolResultBlockParam
            {
                ToolUseID = tu.ID,
                Content = ok ? await AppSettings.ApplyAsync(setting, value) : "User declined this change.",
            });
        }
    }
    messages.Add(new AssistantMessageParam { Content = echo });
    messages.Add(new UserMessageParam { Content = results });     // every tool_use needs a matching result
}
```

The C# SDK has no `.ToParam()`: you rebuild each response block as its `*Param` type, preserving thinking signatures. The `IsError` property name on `ToolResultBlockParam` is the PascalCase of `is_error` (**unverified**, compile to confirm). Or let `client.Beta.Messages.ToolRunner(...)` / `IChatClient.UseFunctionInvocation()` run the loop.

### Eager input streaming (streaming + client tools)

Set `eager_input_streaming: true` on each of your tools when you stream, so large inputs (file contents, scripts) arrive as they're generated instead of in one burst. Consequences:
- The API no longer validates or coerces the input, and the SDK's tolerant parser can return a **silently truncated** object. Validate every input against its schema before running it (`betaZodTool` does this for you; `betaTool()` and manual loops don't).
- Check `max_tokens` and `refusal` stop reasons before running any tool from that turn.
- Leave it off for non-streaming requests, server tools, and proxies or old Bedrock deployments that reject the field. No beta header is needed (don't send the old `fine-grained-tool-streaming-2025-05-14` header).

## Server tools (Anthropic runs them)

| Tool | Type string (5.5 models) | Cost | Notes |
|---|---|---|---|
| Web search | `web_search_20260209` | $10 per 1,000 searches + result tokens | `max_uses`, `allowed_domains` or `blocked_domains`, `user_location`; dynamic filtering built in |
| Web fetch | `web_fetch_20260209` | Tokens only; set `max_content_tokens` | Only fetches URLs already in the conversation |
| Code execution | `code_execution_20260521` | Free with web search/fetch; otherwise 1,550 free hours/month then $0.05/hour | Result block `bash_code_execution_tool_result`; don't declare it alongside the `_20260209` web tools |
| Programmatic tool calling | `code_execution_20260120` + `allowed_callers` on your tool | As code execution | Claude calls your tool from inside code; not with `strict`, forced tool choice or MCP tools |
| Tool search | `tool_search_tool_regex_20251119` / `tool_search_tool_bm25_20251119` | Tokens | Mark other tools `defer_loading: true` |
| Memory | `memory_20250818` (client-executed) | Tokens | You implement the storage backend |

- Server-tool errors come back as result blocks (HTTP 200), not exceptions: a web search success `content` is a list; an error `content` is an object such as `{error_code: "max_uses_exceeded"}`. Branch before indexing.
- Long server-tool turns can stop with `pause_turn`; send the assistant turn back to continue.
- Web content is untrusted input ([[Privacy, Safety and Prompt Injection Defences]]).
- Client-executed Anthropic tools (`bash_20250124`, `text_editor_20250728`) have no `input_schema`; a custom tool you name `bash` is a different tool. Confine any path to a project root and canonicalise it.

## Safety rules for tools in shipped apps

- Read-only tools can run automatically; anything that **changes, sends, deletes or spends** needs a confirmation the user sees, with what will happen.
- Never expose a generic "run command", "read any file" or "HTTP request to any URL" tool in a consumer app.
- Validate tool arguments again in your code (paths inside allowed folders, values in range) even with `strict`.
- Cap loop iterations and total tokens per task.
- Log every call with its arguments (redacted) for support.

## Worked example

**Feature:** "Why did my streak reset?" in an example habit-tracker app. The model must **look things up** (the habit's schedule and recent check-ins) and then return a **typed diagnosis** the UI can render as cards with one-click fixes. That is the "both" row of the decision guide: read-only tools + `output_config.format` in the same request.

**Step 1 — tools (read-only, strict).**

| Tool | Returns |
|---|---|
| `get_habit(name)` | `{ id, schedule, reminder_on, streak_freeze_available, timezone } \| null` |
| `get_checkins(name, days)` | `[{ date, done, logged_at_local, device_timezone }]` |

**Step 2 — the final answer schema.** Every fix is an action id from an enum your code knows how to apply and undo.

Not run — check before use.
```ts
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

const Diagnosis = z.object({
  causes: z.array(z.object({
    cause: z.enum(["missed_day", "timezone_change", "logged_after_midnight", "schedule_mismatch", "unknown"]),
    explanation: z.string().describe("One sentence for a non-technical user"),
    fix: z.enum(["use_streak_freeze", "set_home_timezone", "extend_day_end_to_3am", "enable_reminder", "none"]),
  })),
  confidence: z.enum(["high", "medium", "low"]),
});

const tools: Anthropic.Tool[] = [
  { name: "get_habit", description: "One habit's schedule, reminder status, streak-freeze availability and timezone, or null. Read-only.",
    strict: true, input_schema: { type: "object", properties: { name: { type: "string" } }, required: ["name"], additionalProperties: false } },
  { name: "get_checkins", description: "Check-ins for one habit over the last N days (max 30), with local log time and device timezone. Read-only.",
    strict: true, input_schema: { type: "object", properties: { name: { type: "string" }, days: { type: "integer" } }, required: ["name", "days"], additionalProperties: false } },
];

const client = new Anthropic();

export async function diagnose(habit: string, run: (name: string, input: unknown) => Promise<string>) {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: `<habit>${JSON.stringify(habit)}</habit>\nWhy did this habit's streak reset?` }];
  for (let turn = 0; turn < 4; turn++) {
    const res = await client.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(Diagnosis) },
      system: "You explain why a habit streak reset using only the tools' data. Call the tools you need first, then answer.",
      tools,
      messages,
    });
    if (res.stop_reason === "refusal") return null;
    if (res.stop_reason !== "tool_use") return res.parsed_output;          // final typed answer (null if parsing failed)

    messages.push({ role: "assistant", content: res.content });
    const calls = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
    const results = await Promise.all(calls.map(async (c) => ({
      type: "tool_result" as const, tool_use_id: c.id, content: await run(c.name, c.input),
    })));
    messages.push({ role: "user", content: results });                    // all results in ONE message
  }
  return null;                                                            // loop cap reached
}
```

Whether `messages.parse` accepts `tools` and returns `parsed_output` only on the final turn is **unverified** — if not, use `messages.create` with the same `output_config.format` and `JSON.parse` the final text block yourself.

**Step 3 — validate and render.** Map each `fix` enum to a card ("Use a streak freeze for 12 March — Apply"). Check preconditions in code (don't offer `use_streak_freeze` when `streak_freeze_available` is false). Applying goes through the normal settings store with undo, and `days` is clamped to 1–30 in `run` because the schema can't express the range.

**Step 4 — eval.** 30 fixtures of fake habit histories (one missed day, a flight across timezones, check-ins logged at 00:20, a weekdays-only habit, everything normal) with the expected `cause`. Gate: correct top cause ≥ 90%, and `unknown` + `none` when everything is normal — no invented problems.

**Step 5 — cost.** Two round trips (one tool turn, one answer) of ~1,500 input and ~300 output tokens each on Opus 5.5 at low effort ≈ **$0.02** per diagnosis.

## What great looks like

| Check | Bar |
|---|---|
| Right mechanism | Data answers use `output_config.format`; actions use tools with `strict: true`; no forced `tool_choice` on Opus/Sonnet 5.5 |
| Schema | Flat, small, every field described; enums with an honest `none`/`unknown`; nullable optional facts; `additionalProperties: false` |
| Second validation | Ranges, lengths, cross-field rules and business rules checked in code after parsing; failure path tested |
| Stop reasons | `refusal` and `max_tokens` handled before reading the JSON; no parse attempted on a truncated answer |
| Tool loop | Iteration cap, token/dollar cap, all parallel results in one user message, errors returned as `is_error` results |
| Side effects | Every write/send/spend tool goes through a confirmation the user sees; idempotency key on anything that might retry |
| Trust boundary | Tool arguments re-validated (paths inside a root, ids owned by the caller) even with `strict` |
| Observability | Each tool call logged with name, redacted args, duration, result size and error flag |
| Evals | Golden set covers each enum value, the `none` exit, invalid-range outputs and injection via tool results |

## Python: typed output with extra validation, and the Tool Runner

Not run — check before use. The SDK's `messages.parse` turns a Pydantic model into the JSON schema and validates the reply; Pydantic validators then enforce what JSON Schema can't express here (ranges, lengths).

```python
from typing import Literal
from pydantic import BaseModel, Field, field_validator
import anthropic

client = anthropic.Anthropic()

class Reminder(BaseModel):
    action: Literal["create", "none"]
    title: str | None = Field(description="Short task title in the user's words, or null")
    minutes_from_now: int | None = Field(description="Delay in minutes, or null if no time was given")
    confidence: Literal["high", "medium", "low"]

    @field_validator("minutes_from_now")
    @classmethod
    def in_range(cls, v):
        if v is not None and not (1 <= v <= 60 * 24 * 30):
            raise ValueError("reminder must be 1 minute to 30 days ahead")
        return v

def parse_reminder(text: str) -> Reminder | None:
    try:
        r = client.messages.parse(
            model="claude-haiku-5-5", max_tokens=400, output_config={"effort": "low"},
            system="Turn the user's message into a reminder. If it isn't a reminder request, use action 'none'.",
            messages=[{"role": "user", "content": f"<message>{text}</message>"}],
            output_format=Reminder,
        )
    except Exception:          # pydantic ValidationError from our extra rules, or a parse failure
        return None
    if r.stop_reason in ("refusal", "max_tokens"):
        return None
    return r.parsed_output
```

Whether the SDK raises or returns `parsed_output=None` when a Pydantic validator fails is **unverified**; the `try` covers both. The schema the SDK sends can't carry `minimum`/`maximum`, which is why the range lives in the validator.

The beta **Tool Runner** removes the loop code for tools you define (Python `@beta_tool`):

```python
import json
from anthropic import beta_tool

@beta_tool
def search_orders(query: str, limit: int = 10) -> str:
    """Search the signed-in customer's orders by text. Read-only. Returns up to 20 orders as JSON.

    Args:
        query: Words from the order, e.g. 'blue hoodie' or an order number.
        limit: 1-20.
    """
    limit = max(1, min(limit, 20))
    return json.dumps(orders_for(current_user(), query)[:limit])   # user from the session, never from the model

runner = client.beta.messages.tool_runner(
    model="claude-sonnet-5-5", max_tokens=4000, output_config={"effort": "low"},
    tools=[search_orders],
    messages=[{"role": "user", "content": "Where's my hoodie order?"}],
)
final = None
for message in runner:       # one BetaMessage per turn; stops when Claude is done
    final = message
print("".join(b.text for b in final.content if b.type == "text"))
```

Add your own cap: count iterations in the `for` loop and `break` after N turns.

## Validating AI JSON in Luau (Roblox)

Not run — check before use. When a Roblox server receives structured output from your proxy, validate it again in Luau before it touches game state. The proxy already used `output_config.format`, but the game must not trust the network or the proxy blindly.

```lua
--!strict
local HttpService = game:GetService("HttpService")

export type QuestOffer = { kind: "fetch" | "defeat" | "none", target: string, count: number, rewardCoins: number }

local ALLOWED_TARGETS = { Driftwood = true, Crab = true, Pearl = true, Slime = true }
local MAX_COINS = 250

local function validateQuest(raw: string): QuestOffer?
	local ok, data = pcall(HttpService.JSONDecode, HttpService, raw)
	if not ok or type(data) ~= "table" then return nil end
	local kind, target, count, coins = data.kind, data.target, data.count, data.rewardCoins
	if kind == "none" then return { kind = "none", target = "", count = 0, rewardCoins = 0 } end
	if kind ~= "fetch" and kind ~= "defeat" then return nil end
	if type(target) ~= "string" or not ALLOWED_TARGETS[target] then return nil end
	if type(count) ~= "number" or count ~= math.floor(count) or count < 1 or count > 20 then return nil end
	if type(coins) ~= "number" or coins < 0 then return nil end
	-- The reward is decided by the game, not the model: clamp to a formula, never trust the number
	local fairCoins = math.min(MAX_COINS, count * 10)
	return { kind = kind, target = target, count = count, rewardCoins = fairCoins }
end

return validateQuest
```

The key rule: AI output may *suggest* content, but rewards, prices and permissions come from game code ([[AI Inside Roblox Games]], [[Client-Server Architecture and Remote Security]]).

## Second worked example — a Discord bot that schedules events from chat

**Feature:** in a gaming community server, a moderator types `/plan raid friday 8pm uk, need 6 people, bring fire res` and the bot creates a Discord scheduled event and a sign-up message — after the moderator confirms.

1. **Structured output, not tools, for the parse.** The bot only needs the event details, so it calls Haiku 5.5 with `output_config.format`: `{title, starts_at_iso, timezone, capacity: int|null, notes: string|null, needs_clarification: string|null}`.
2. **Time zones in code.** The model returns the moderator's words for the time and an IANA zone guess (`Europe/London`); code converts with the time-zone database, using the moderator's saved zone when the message doesn't say. The confirmation shows the time in the moderator's zone *and* as a Discord timestamp (`<t:UNIX:F>`), which every member sees in their own zone.
3. **Range checks.** `starts_at` must be in the future and within 90 days; `capacity` 1–100. Anything else → the bot asks the `needs_clarification` question instead.
4. **Confirm.** An ephemeral preview with **Create event / Edit / Cancel** buttons ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]). Only the moderator who ran the command can press them.
5. **Act with normal code.** On Create, the bot calls Discord's scheduled-event API with its own permissions; the model never calls Discord directly. An idempotency key (interaction id) stops double-creation if the button is pressed twice.
6. **Injection.** Notes text is shown back as plain text with mentions disabled, so `@everyone` in a note can't ping the server.
7. **Eval.** 80 real `/plan` messages with expected times across UK, US and EU phrasing ("8pm", "20:00", "tmrw", "next fri"); code checks the resolved UTC instant.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| `tool_choice: {type: "tool"}` to force JSON on Opus/Sonnet 5.5 | 400; use `output_config.format` |
| Assistant prefill `{` to start JSON | 400 on current models |
| Putting `minimum`/`maxLength` in the schema | Not supported in structured outputs; validate after parsing |
| Using `oneOf` | Use `anyOf` |
| Reading `content[0].text` without checking `stop_reason` | Refusal/truncation first |
| Treating `strict: true` as authorisation | It checks shape, not permission; re-check ownership and ranges |
| Returning a thrown exception instead of an `is_error` tool result | The model can recover from a clear error result |
| Splitting parallel tool results across messages | One user message with all results |
| Letting the model set prices, rewards or permissions | Code decides; the model suggests |
| String-matching `tool_use.input` | Parse as JSON; escaping differs between models |
| Combining citations with `output_config.format` | 400; pick one |

## Pitfalls

| Mistake | Fix |
|---|---|
| `tool_choice: {type: "tool"}` to force JSON | 400 on Opus/Sonnet 5.5; use `output_config.format` |
| Putting `strict` on `tool_choice` | It's a top-level field on the tool |
| Returning tool results in separate messages | One user message with all `tool_result` blocks |
| Dropping a failed call | Return `is_error: true` with a short reason |
| Running tools after `stop_reason: "max_tokens"` | The input may be truncated; retry with more tokens |
| Raw string matching on `tool_use.input` | Parse as JSON |
| Trusting schema enums for safety | Re-validate; enums don't stop a valid-but-harmful choice |
| `minimum`/`maxLength` in a structured-output schema | 400; validate after parsing |
| Many tools always loaded | Tool search + `defer_loading` |

## Checklist
- [ ] Output schema uses enums, nullable fields, descriptions, a "none" option.
- [ ] Every tool has a precise description, `strict: true`, `additionalProperties: false`.
- [ ] Side-effect tools require visible confirmation; read-only ones are marked so.
- [ ] Parallel results in one message; failures as `is_error`.
- [ ] Inputs re-validated in code; loop capped.
- [ ] Server-tool error shapes handled; web content treated as untrusted.

## Quick reference

| Field | Where |
|---|---|
| `output_config.format` | Request; `{type: "json_schema", schema}` |
| `strict` | Tool definition (top level) |
| `eager_input_streaming` | Tool definition, streaming only |
| `defer_loading` | Tool definition, with tool search |
| `is_error` | `tool_result` block |
| `disable_parallel_tool_use` | `tool_choice: {type: "auto", disable_parallel_tool_use: true}` |
| `pause_turn` | Stop reason; resend assistant turn |

## FAQ

**Structured output or a tool when I just want JSON?**
Structured output (`output_config.format`). Tools are for when the model needs to fetch data or act; forcing a tool call to get JSON no longer works on Opus 5.5 / Sonnet 5.5 (forced `tool_choice` returns 400).

**Can I put number ranges or string lengths in the schema?**
No — `minimum`, `maximum`, `minLength`, `maxLength` return 400. Describe the range in the field `description` and enforce it in code after parsing.

**Does `strict: true` make tool calls safe?**
It guarantees the input matches the schema, not that the choice is sensible or harmless. Re-validate meaning (paths, ranges, permissions) and confirm side effects with the user.

**Why does the model call tools one at a time instead of in parallel?**
Often because earlier turns returned results in separate messages. Return all `tool_result` blocks for a turn in one user message, and say in the prompt that independent lookups can run in parallel.

**What do I return when a tool fails?**
A `tool_result` with `is_error: true` and a short reason ("Habit not found: 'Readng'"). Never drop the result — every `tool_use` id needs a matching result.

**How many tools is too many?**
Beyond roughly 20–30, tool definitions eat context and choice quality drops. Use tool search with `defer_loading: true` so only relevant tools load per request.

**Is web search safe to enable?**
It costs $10 per 1,000 searches plus tokens, and results are untrusted content. Restrict with `allowed_domains`, cap `max_uses`, and keep side-effect tools out of the same turn ([[Privacy, Safety and Prompt Injection Defences]]).

**Can I stream structured output?**
Yes, but partial JSON isn't valid until the end; render progress text separately or wait for the final message. With streamed client tools, set `eager_input_streaming: true` and validate each input yourself.

**Can Haiku 5.5 still force a tool call?**
Anthropic's lists of models that reject forced `tool_choice` name Opus 5.5, Sonnet 5.5 and Fable/Mythos 5.1–5.2, not Haiku 5.5 (**unverified** that Haiku accepts it). Don't rely on it: structured outputs work on every current model.

**How do I return images or files from a tool?**
A `tool_result` can contain image blocks as well as text. Keep them small (crop/resize first) because they count as input tokens on every later turn.

**Should Roblox games call Claude with tools?**
Rarely. A Roblox server usually wants one structured answer (an NPC line plus an intent) from the proxy, then game code acts. Tool loops add latency and cost per player interaction.

**What's the Python equivalent of `zodOutputFormat`?**
`client.messages.parse(..., output_format=YourPydanticModel)`; the parsed object is `response.parsed_output`.

**How many tools is too many?**
Past about 20–30 rarely-used tools, add tool search with `defer_loading: true` so only relevant definitions load. Below that, sharpen descriptions instead.

## Unverified / changes fast
- `messages.parse` combined with `tools` across turns (worked example).
- Server-tool type strings and prices change with new versions; re-check the tool docs before shipping.
- C# property names `IsError` and `RedactedThinkingBlockParam.Data` as written.
- The 286-token tool overhead figure is from the docs at the time of writing.

- Python `messages.parse` behaviour when a custom Pydantic validator fails (raise vs `parsed_output=None`).
- Whether Haiku 5.5 accepts forced `tool_choice`.
- The Luau example's `pcall(HttpService.JSONDecode, HttpService, raw)` form is standard, but not run in Studio for this note.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Cline, Continue and Claude Code plugins: real tool schemas, approval prompts and error results.
- [[Standards, RFCs and Specs Every App Developer Meets]] — JSON Schema and JSON-RPC, the formats underneath tools and MCP.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — card, toast and confirm-dialog behaviour for rendering typed results and confirmations.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe idempotency keys for tools that must not run twice.
- Structured outputs docs: https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- Tool use overview: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
- Tool search tool: https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool
- JSON Schema specification: https://json-schema.org/specification

## Sources
- https://platform.claude.com/docs/en/build-with-claude/structured-outputs.md — schema support and limits (checked 2026-11)
- https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview.md — tool use, parallel calls, strict (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/pricing.md — server-tool prices (checked 2026-11)
- https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks.md (checked 2026-11)
- https://platform.claude.com/docs/en/api/sdks/csharp (checked 2026-11)
- Anthropic `claude-api` skill reference (cached 2026-11-03) — eager input streaming, tool search, programmatic calling

- Anthropic `claude-api` skill, `python/claude-api/tool-use.md` (cached 2026-11-03) — `messages.parse(output_format=...)`, `@beta_tool`, `client.beta.messages.tool_runner`, forced `tool_choice` model list

## Related
- [[Claude API from .NET]] · [[Claude API from TypeScript]] · [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]
- [[MCP for App Developers]] · [[Building an MCP Server for Your App]] · [[Privacy, Safety and Prompt Injection Defences]]
- [[Prompt Engineering for App Features]] · [[UX Patterns for AI Features]] · [[AI-Powered Apps MOC]]

- [[AI Inside Roblox Games]] · [[Client-Server Architecture and Remote Security]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
- [[Document Extraction Pipelines - PDFs, Receipts and Forms]] — schema-first extraction with code-side validation · [[AI Content Moderation Pipelines]] — structured verdicts and a tested decision table
