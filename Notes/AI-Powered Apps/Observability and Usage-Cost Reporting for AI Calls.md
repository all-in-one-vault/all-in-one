---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, ai, observability, opentelemetry, cost, admin-api]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "Seeing what your AI features do and cost: the per-call record to log, Claude SDK OpenTelemetry spans (beta) and server-side API tracing destinations, the gen_ai token attributes and how not to double-count, cost-per-feature metrics and dashboards, and the Admin API's Usage and Cost Analytics endpoints (plus the legacy usage_report for same-day tokens) with complete TypeScript and C# code for tracing, a cost meter and a nightly spend report."
use-when: ["adding tracing, logging or metrics to Claude API calls in a C# or TypeScript backend", "building a dashboard of AI cost per feature, per user or per API key", "pulling organisation-wide token usage and USD cost from the Admin API", "reconciling your own cost logs with Anthropic's numbers", "setting alerts for AI spend spikes, refusals, errors or slow responses"]
stack: [claude-api, opentelemetry, csharp, dotnet, typescript, admin-api, grafana, honeycomb, langfuse]
level: intermediate
---

# Observability and Usage-Cost Reporting for AI Calls

> [!summary] TL;DR
> - **Three layers, each with a job.** (1) **Your own per-call record** (feature, prompt version, model, tokens, latency, stop reason, cost) — always, it's the only thing tied to *your* features and users. (2) **OpenTelemetry spans** from the Claude SDKs (beta) and, optionally, **API tracing** sent by Anthropic to your backend — for debugging slow or failed calls in context. (3) The **Usage and Cost Analytics API** (Admin API, beta) — the organisation's billing truth by model, workspace, API key and actor, lagging ~4 h (up to 24 h).
> - **Separate API keys per app and environment** (and workspaces per product) so org reports attribute spend without any code.
> - **Token maths has traps.** In a Messages response, `usage.input_tokens` **excludes** cache reads and writes; in spans, `gen_ai.usage.input_tokens` **includes** them. Sum one source per request; thinking tokens are billed as output.
> - **Content off by default.** SDK spans and destinations default to `metadata_only`; turn on full content only in development or with a backend whose retention you've checked, and never for an app that handles secrets.
> - **Alert on**: daily USD per feature vs budget, p95 latency, error and refusal rate, cache-read share dropping to zero (a silent cache invalidator), and any single user above p99 tokens.

## Use this note when
- You have Claude calls in production (or about to) and want to see cost, latency and failures per feature.
- You need finance-grade numbers for pricing ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]) or a monthly spend report.
- Read instead: [[Observability Logs Metrics Traces and Uptime]] for general app observability (logs, metrics, uptime); [[Analytics and Metrics for a Paid Desktop App]] for product analytics; [[Evaluating AI Features - Evals and Golden Sets]] for quality; [[Prompt Caching, Batches and Token Counting]] for cutting the costs you'll now see.

## Layer 1: your own per-call record

Write one structured event per model call from your backend. It's cheap and survives any vendor change.

| Field | Source | Why |
|---|---|---|
| `ts`, `request_id` | clock; `request-id` response header / `anthropic.request.id` | Join with Anthropic support and spans |
| `feature`, `prompt_version`, `route` | your code | Cost and quality per feature, rollback decisions |
| `user_hash`, `plan` | your auth, salted hash | Quotas, p90 cost per user, abuse |
| `model_requested`, `model_served` | request; `response.model` | Fallbacks can serve another model |
| `effort`, `max_tokens` | request | Explains cost changes |
| `input_tokens`, `cache_read`, `cache_write`, `output_tokens` | `response.usage` | Cost; cache health |
| `ttft_ms`, `total_ms` | your timers (stream: first text delta) | UX latency |
| `stop_reason`, `refusal_category`, `fallback_used` | response; `stop_details`; `usage.iterations` | Refusal rate, truncation (`max_tokens`) |
| `tool_calls`, `server_tool_uses` | content blocks; usage | Agent loops, web-search fees |
| `error_type`, `retries` | SDK exception class | Reliability |
| `usd` | computed from a price table | The number you'll chart |

Example line:

Not run — check before use.
```json
{"ts":"2026-11-28T10:42:07Z","evt":"ai.call","feature":"settings_search","prompt_version":"v7","user_hash":"u_9f2c","plan":"pro","model_requested":"claude-opus-5-5","model_served":"claude-opus-5-5","effort":"low","input_tokens":212,"cache_read":3840,"cache_write":0,"output_tokens":96,"ttft_ms":610,"total_ms":1480,"stop_reason":"end_turn","fallback_used":false,"usd":0.0035,"request_id":"req_..."}
```

Never log prompts or responses by default. If you need samples for evals, log a sampled, redacted copy to a separate store with a short retention ([[Privacy, Safety and Prompt Injection Defences]], [[GDPR and Data Protection for Small Apps]]).

### Computing cost from `usage`

List prices per million tokens (2026-11, from the vault's Claude reference): `claude-opus-5-5` $4 in / $20 out, cache read $0.20; `claude-sonnet-5-5` $2 / $10, cache read $0.10; `claude-haiku-5-5` $0.10 / $0.50 (prompts ≤ 100K tokens; $0.50 / $2.50 above). Cache writes cost 1.25× input (5-minute TTL) or 2× (1-hour). Batch is 50% off. Fast mode on Opus 5.5 is $8 / $40.

```
usd = input_tokens × in + cache_read × cache_read_price + cache_write_5m × 1.25 × in
    + cache_write_1h × 2 × in + output_tokens × out      (× 0.5 for batch)
```

Here `input_tokens` is the **uncached** part only. Price by `response.model` (the model that served it), and add server-tool fees (web search is billed per 1,000 searches) from usage counters.

## Layer 2: OpenTelemetry

The Claude SDKs (Python, TypeScript, C#, Go, Java, PHP, Ruby) emit OTel spans for API calls; the API itself can also emit server-side spans to a destination you configure. Both are **beta**: span names, attributes and options can change, so pin SDK versions.

| | SDK tracing | API tracing |
|---|---|---|
| Where spans come from | Your process, your exporter | Anthropic's servers → your OTLP/HTTP endpoint |
| Setup | Code: register a tracer provider | Admin adds a **telemetry destination** (Admin API, `ant` CLI or Console) |
| Sees | Each SDK call, tool-runner tool calls, file/model calls | Each model request inside a call, server tools, MCP connector tools, compaction, Managed Agents turns |
| Platforms | All (Claude API, Bedrock, Vertex, Foundry, Claude Platform on AWS) | Claude API and Claude Platform on AWS |
| Needs | Any OTLP backend | OTLP/HTTP **protobuf** on **HTTPS port 443**; admin role |

Together, the API span nests under the SDK span (W3C `traceparent`), which nests under your own span. Attributes follow the OTel GenAI conventions (`gen_ai.*`), so Langfuse, LangSmith, Honeycomb, Datadog LLM Observability, Grafana, Sentry, New Relic, PostHog and others read them without mapping.

Key facts:
- **Content modes**: `metadata_only` (default: ids, timing, status, token counts) or `content` (adds prompts and responses). Images/documents export as their type only. A conversation ID is exported in both modes, so never put personal data in it.
- **Content limit**: 0.75 MB per span by default in the SDK; over it, the earliest messages are dropped and `anthropic.content.truncated = true`.
- **End users**: send `baggage: user.id=<opaque id>` to have the API tag spans; it drops values containing an email address.
- **Delivery** of API spans is at-least-once and best-effort: dedupe by trace ID + span ID, and don't use spans as a billing record.
- **Streams**: the SDK span ends when you've read or closed the stream. Close streams you abandon, or spans never end.
- **Double instrumentation**: if a vendor library already patches the SDK, turn the SDK's own tracing off (`ANTHROPIC_OPEN_TELEMETRY=false` or the client option).

### Counting tokens from spans without double-counting

| Source | Sum these spans | Note |
|---|---|---|
| SDK spans | `anthropic.messages.create` (kind `CLIENT`) | Add `anthropic.usage.compaction.*` if you use compaction |
| API spans, Messages | `anthropic.messages.create` (kind `SERVER`) **or** its `anthropic.model_request` children, not both | Use API spans when you have both |
| API spans, Managed Agents | `anthropic.model_request` + `anthropic.session.outcome_evaluation` | Turns carry no usage |

`gen_ai.usage.input_tokens` already includes cache reads and writes (`gen_ai.usage.cache_read.input_tokens`, `gen_ai.usage.cache_write.input_tokens`). Don't add them again.

### Adding an API tracing destination (summary)
An org admin creates it with `ant beta:organization:telemetry-destinations create` (or Console › Settings › OpenTelemetry), giving the backend's **base** OTLP URL (the API appends `/v1/traces`), auth headers (stored write-only), content mode, max content bytes and which workspaces it covers. Test with `... telemetry-destinations test`. Up to 10 destinations per org. Adding one means Anthropic sends your org's traces to that third party: decide that deliberately and note it in your privacy policy. Keep the backend key in a file only you can read, never in chat or the repo.

## Layer 3: Usage and Cost Analytics API (Admin API)

Two endpoints, beta header `anthropic-beta: analytics-usage-cost-2026-08-24` (the SDKs and `ant` send it):

| Endpoint | Returns | `order_by` |
|---|---|---|
| `GET /v1/organizations/analytics/usage` | Tokens by type (`uncached_input_tokens`, `cache_creation.ephemeral_5m/1h_input_tokens`, `cache_read_input_tokens`, `output_tokens`, `total_tokens`), `server_tool_use`, `requests` | `total_tokens` (default), `output_tokens`, `uncached_input_tokens`, `requests`, `time` |
| `GET /v1/organizations/analytics/cost` | `amount` (after discounts, before credits) and `list_amount`, **decimal strings in cents** with six decimals (`"41280.000000"` = $412.80), `currency: "USD"` | `amount` (default), `list_amount`, `time` |

Rules that save confusion:
- **Credential**: an **Admin API key** (`sk-ant-admin...`) or an `org:admin` OAuth token; regular keys are rejected, and admin keys don't work on the Messages API. Give the reporting job its own admin key with an expiry, in a secrets manager, or use Workload Identity Federation. **Never** ship it in an app.
- **Range**: `starting_at` on or after 2026-01-01 and within 365 days; at most **31 days per request** (24 h with `1m` buckets). `ending_at` is exclusive and required with `time_bucket_width`.
- **Shape**: no bucket width → one row per combination of `group_by[]` values over the whole range; with `1m`/`1h`/`1d` buckets → time series (use `order_by=time`). Empty buckets have no row; fill zeros yourself. Up to five `group_by[]` dimensions, e.g. `model`, `workspace_id`, `api_key_id`, `service_tier`, `context_window`, `inference_geo`, `speed`, `actor`, `product`; `/cost` adds `cost_type` and `token_type`.
- **Paging**: `limit` 1–1,000 rows (default 20); SDKs auto-page. HTTP 410 = cursor expired after a data refresh; restart.
- **Freshness**: `data_refreshed_at` marks where complete data ends (typically within 4 h, up to 24 h). Values can be revised until about 7 days after month end; use invoices for billed totals.
- **Gotchas**: an unknown ID or misspelled `models[]` filter matches nothing instead of erroring; Priority Tier requests show on `/usage` but add zero token cost on `/cost`.
- **Same-day tokens**: the legacy `GET /v1/organizations/usage_report/messages` (raw HTTP only, no SDK method) with `bucket_width=1h` lags ~30 minutes. The legacy `cost_report` is daily only. Today's dollars come only from `/analytics/cost`, up to its `data_refreshed_at`.

## Dashboards and alerts that earn their place

| Panel | Query idea | Alert |
|---|---|---|
| USD per feature per day | Sum `usd` from Layer 1 by `feature` | > daily budget, or +50% day-on-day |
| Org spend by API key (yesterday) | `/analytics/cost` group by `api_key_id`, `model` | Unknown key spending (leaked key) |
| p50/p95 TTFT and total latency per route | Layer 1 timers or SDK span durations | p95 > target for 15 min |
| Cache-read share | `cache_read / (cache_read + input + cache_write)` | Drops below half its 7-day average |
| Refusal and `max_tokens` stop rate | `stop_reason` counts | Refusals > 1%, `max_tokens` > 0.5% |
| Error rate by SDK error type | Layer 1 `error_type` | 429/529 bursts; any 401 |
| Tokens per active user, p50/p90/p99 | Layer 1 by `user_hash` | Single user > p99 × 5 |
| Fallback-served share | `fallback_used` | Sudden rise (prompt or classifier change) |
| Your log total vs Anthropic total | Layer 1 sum vs `/analytics/cost` same range | Gap > 5% (missing logging or another key) |

## Code

### TypeScript: SDK tracing to an OTLP backend + per-call cost record

Not run — check before use.
```typescript
// ai-telemetry.ts — npm i @anthropic-ai/sdk @opentelemetry/api @opentelemetry/sdk-trace-node @opentelemetry/exporter-trace-otlp-proto
// Env: ANTHROPIC_API_KEY, OTEL_SERVICE_NAME=my-ai-backend, OTEL_EXPORTER_OTLP_ENDPOINT=https://your-backend, OTEL_EXPORTER_OTLP_HEADERS=...
import Anthropic from "@anthropic-ai/sdk";
import { BatchSpanProcessor, NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { trace, SpanStatusCode } from "@opentelemetry/api";

// 1. Register the tracer provider BEFORE the first Claude call. register() also installs the context manager.
const provider = new NodeTracerProvider({
  spanProcessors: [new BatchSpanProcessor(new OTLPTraceExporter())],   // reads OTEL_EXPORTER_OTLP_* env vars
});
provider.register();
process.on("SIGTERM", () => void provider.shutdown());

// 2. Client with metadata-only spans (the default; shown explicitly).
const client = new Anthropic({
  openTelemetry: { tracerProvider: provider, traces: { contentMode: "metadata_only" } },
});
const tracer = trace.getTracer("my-ai-backend");

type Price = { in: number; out: number; cacheRead: number };
const PRICES: Record<string, Price> = {                      // $ per token, 2026-11 list prices; update from the pricing page
  "claude-opus-5-5":   { in: 4 / 1e6,    out: 20 / 1e6,  cacheRead: 0.20 / 1e6 },
  "claude-sonnet-5-5": { in: 2 / 1e6,    out: 10 / 1e6,  cacheRead: 0.10 / 1e6 },
  "claude-haiku-5-5":  { in: 0.10 / 1e6, out: 0.50 / 1e6, cacheRead: 0.01 / 1e6 },   // Haiku cache-read price: check
};

function usdFor(model: string, u: { input_tokens: number; output_tokens: number;
  cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null }): number {
  const p = PRICES[model];
  if (!p) return NaN;                                         // unknown model: surface it, don't guess
  return u.input_tokens * p.in + u.output_tokens * p.out
    + (u.cache_read_input_tokens ?? 0) * p.cacheRead
    + (u.cache_creation_input_tokens ?? 0) * p.in * 1.25;     // assumes 5-minute cache writes
}

// 3. One wrapper for every AI call: your span (feature attributes) contains the SDK span, which contains the API span.
export async function askClaude(opts: { feature: string; promptVersion: string; userHash: string;
  system: string; user: string; conversationId?: string }) {
  return tracer.startActiveSpan(`ai.${opts.feature}`, async (span) => {
    span.setAttributes({ "app.feature": opts.feature, "app.prompt_version": opts.promptVersion });
    const t0 = performance.now();
    try {
      const msg = await client.beta.messages.create(
        {
          model: "claude-opus-5-5",
          max_tokens: 4096,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",                               // server-side refusal fallback, on by default
          output_config: { effort: "low" },
          system: [{ type: "text", text: opts.system, cache_control: { type: "ephemeral" } }],
          messages: [{ role: "user", content: opts.user }],
        },
        opts.conversationId ? { openTelemetry: { conversationId: opts.conversationId } } : undefined,
      );

      const fallbackUsed = (msg.usage.iterations ?? []).some((e) => e.type === "fallback_message");
      const record = {
        ts: new Date().toISOString(), evt: "ai.call", feature: opts.feature, prompt_version: opts.promptVersion,
        user_hash: opts.userHash, model_requested: "claude-opus-5-5", model_served: msg.model,
        input_tokens: msg.usage.input_tokens, cache_read: msg.usage.cache_read_input_tokens ?? 0,
        cache_write: msg.usage.cache_creation_input_tokens ?? 0, output_tokens: msg.usage.output_tokens,
        total_ms: Math.round(performance.now() - t0), stop_reason: msg.stop_reason,
        refusal_category: msg.stop_reason === "refusal" ? msg.stop_details?.category ?? null : null,
        fallback_used: fallbackUsed, usd: usdFor(msg.model, msg.usage), request_id: msg.id,
      };
      console.log(JSON.stringify(record));                     // ship stdout to your log store
      span.setAttributes({ "app.usd": record.usd, "app.fallback_used": fallbackUsed });
      return msg;
    } catch (err) {
      span.recordException(err as Error);
      span.setStatus({ code: SpanStatusCode.ERROR });
      console.log(JSON.stringify({ evt: "ai.error", feature: opts.feature,
        error_type: err instanceof Anthropic.APIError ? `${err.constructor.name}:${err.status}` : "unknown" }));
      throw err;
    } finally {
      span.end();
    }
  });
}
```

`msg.id` is the message ID; if you want the HTTP `request-id`, use the SDK's raw-response helper (`.withResponse()`, **unverified** on the beta path) or read `anthropic.request.id` from the span.

### C#: SDK tracing + metrics with `System.Diagnostics.Metrics`

Not run — check before use.
```csharp
// NuGet: Anthropic, OpenTelemetry, OpenTelemetry.Exporter.OpenTelemetryProtocol, OpenTelemetry.Extensions.Hosting
// Env: ANTHROPIC_API_KEY, OTEL_EXPORTER_OTLP_ENDPOINT, OTEL_EXPORTER_OTLP_HEADERS, OTEL_SERVICE_NAME
using System.Diagnostics;
using System.Diagnostics.Metrics;
using Anthropic;
using Anthropic.Models.Beta.Messages;
using OpenTelemetry;
using OpenTelemetry.Metrics;
using OpenTelemetry.Trace;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenTelemetry()
    .WithTracing(t => t
        .AddSource("com.anthropic.sdk.csharp*")   // the Claude SDK's spans
        .AddSource(AiTelemetry.SourceName)        // your own spans
        .AddOtlpExporter())
    .WithMetrics(m => m
        .AddMeter(AiTelemetry.SourceName)
        .AddOtlpExporter());
builder.Services.AddSingleton(_ => new AnthropicClient());   // metadata-only spans by default
var app = builder.Build();

app.MapPost("/v1/explain-setting", async (ExplainRequest req, AnthropicClient client) =>
{
    using var activity = AiTelemetry.Source.StartActivity("ai.explain_setting");
    activity?.SetTag("app.feature", "explain_setting");
    activity?.SetTag("app.prompt_version", "v3");
    var sw = Stopwatch.StartNew();

    var msg = await client.Beta.Messages.Create(new MessageCreateParams
    {
        Model = "claude-opus-5-5",
        MaxTokens = 4096,
        Betas = ["server-side-fallback-2026-07-01"],
        Fallbacks = new Default(),                  // server-side refusal fallback (C# form per the SDK docs)
        System = "Explain one app setting in two plain sentences.",
        Messages = [new BetaUserMessageParam { Content = req.Setting }],
    });

    AiTelemetry.Record("explain_setting", msg.Model.ToString(), msg.Usage, sw.Elapsed.TotalMilliseconds);
    return Results.Ok(new { stop = msg.StopReason?.ToString() });
});

app.Run();

public sealed record ExplainRequest(string Setting);

public static class AiTelemetry
{
    public const string SourceName = "MyApp.Ai";
    public static readonly ActivitySource Source = new(SourceName);
    private static readonly Meter Meter = new(SourceName);
    private static readonly Counter<double> Usd = Meter.CreateCounter<double>("ai.cost.usd");
    private static readonly Counter<long> Tokens = Meter.CreateCounter<long>("ai.tokens");
    private static readonly Histogram<double> Latency = Meter.CreateHistogram<double>("ai.latency", unit: "ms");

    private static readonly Dictionary<string, (double In, double Out, double CacheRead)> Prices = new()
    {
        ["claude-opus-5-5"] = (4e-6, 20e-6, 0.2e-6),
        ["claude-sonnet-5-5"] = (2e-6, 10e-6, 0.1e-6),
    };

    // Property names follow the SDK's PascalCase-of-wire-name rule; nullability of the cache fields is unverified.
    public static void Record(string feature, string model, BetaUsage usage, double ms)
    {
        var tags = new TagList { { "feature", feature }, { "model", model } };
        long input = usage.InputTokens, output = usage.OutputTokens;
        long cacheRead = usage.CacheReadInputTokens ?? 0, cacheWrite = usage.CacheCreationInputTokens ?? 0;

        Tokens.Add(input, new TagList { { "feature", feature }, { "model", model }, { "type", "input" } });
        Tokens.Add(output, new TagList { { "feature", feature }, { "model", model }, { "type", "output" } });
        Tokens.Add(cacheRead, new TagList { { "feature", feature }, { "model", model }, { "type", "cache_read" } });
        Latency.Record(ms, tags);

        if (Prices.TryGetValue(model, out var p))
            Usd.Add(input * p.In + output * p.Out + cacheRead * p.CacheRead + cacheWrite * p.In * 1.25, tags);
    }
}
```

If the compiler rejects a type name (`BetaUsage`, `Default`, `BetaUserMessageParam`), fix it from the error: the names follow the SDK's namespace pattern but weren't compiled here.

### C#: nightly org spend report from the Analytics API

Run as a **separate** scheduled job whose environment holds only the admin key (`ANTHROPIC_API_KEY=sk-ant-admin...`), e.g. a GitHub Actions cron or a container job ([[Background Jobs and Queues]]). Calls are as documented on the Usage and Cost Analytics page.

Not run — check before use.
```csharp
// NuGet: Anthropic. Env (this job only): ANTHROPIC_API_KEY = an Admin API key; DAILY_BUDGET_USD.
using System.Globalization;
using Anthropic;
using Anthropic.Models.Beta.Organization.Analytics;
using Anthropic.Models.Beta.Organization.Analytics.Cost;
using Anthropic.Models.Beta.Organization.Analytics.Usage;

AnthropicClient admin = new();
var endUtc = new DateTimeOffset(DateTime.UtcNow.Date, TimeSpan.Zero); // today 00:00 UTC (exclusive end)
var startUtc = endUtc.AddDays(-7);                      // last 7 complete days
var budget = decimal.Parse(Environment.GetEnvironmentVariable("DAILY_BUDGET_USD") ?? "10", CultureInfo.InvariantCulture);

// 1. Cost per model per day (cents → dollars).
var costPage = await admin.Beta.Organization.Analytics.Cost.List(new()
{
    StartingAt = startUtc,
    EndingAt = endUtc,
    TimeBucketWidth = BetaAnalyticsTimeBucketWidth.Day,
    GroupBy = [BetaAnalyticsCostGroupBy.Model],
    Limit = 1000,
});

var perDay = new SortedDictionary<DateTimeOffset, decimal>();
using var csv = new StreamWriter($"ai-cost-{endUtc:yyyy-MM-dd}.csv");
await csv.WriteLineAsync("day,model,usd,list_usd");
await foreach (var row in costPage.Paginate())
{
    var usd = decimal.Parse(row.Cost.Amount, CultureInfo.InvariantCulture) / 100m;
    var listUsd = decimal.Parse(row.Cost.ListAmount, CultureInfo.InvariantCulture) / 100m;
    perDay[row.StartingAt] = perDay.GetValueOrDefault(row.StartingAt) + usd;
    await csv.WriteLineAsync($"{row.StartingAt:yyyy-MM-dd},{row.Group.Model},{usd:F4},{listUsd:F4}");
}

foreach (var (day, usd) in perDay)
    Console.WriteLine($"{day:yyyy-MM-dd}  ${usd:F2}{(usd > budget ? "  OVER BUDGET" : "")}");

// 2. Token mix per model for the week (cache health).
var usagePage = await admin.Beta.Organization.Analytics.Usage.List(new()
{
    StartingAt = startUtc,
    EndingAt = endUtc,
    GroupBy = [BetaAnalyticsUsageGroupBy.Model],
});
await foreach (var row in usagePage.Paginate())
{
    var u = row.Usage;
    var cacheShare = u.TotalTokens == 0 ? 0 : (double)u.CacheReadInputTokens / u.TotalTokens;
    Console.WriteLine($"{row.Group.Model}: total {u.TotalTokens:N0}, out {u.OutputTokens:N0}, cache-read share {cacheShare:P0}");
}
```

`TotalTokens`, `Amount`, `StartingAt`, `Group.Model` are from the docs' C# samples; `ListAmount`, `CacheReadInputTokens` and `OutputTokens` follow the same PascalCase rule (**unverified**). Send the over-budget lines to email or a webhook ([[Webhooks Receiving and Sending Reliably]]).

### TypeScript: daily usage per API key (spot a leaked key)

Not run — check before use.
```typescript
// key-usage.ts — run with ANTHROPIC_API_KEY set to an Admin API key, in a server-side job only.
import Anthropic from "@anthropic-ai/sdk";

const admin = new Anthropic();
const end = new Date(); end.setUTCHours(0, 0, 0, 0);
const start = new Date(end.getTime() - 7 * 86_400_000);
const knownKeys = new Set((process.env.KNOWN_API_KEY_IDS ?? "").split(",")); // apikey_... ids you expect

const rows = await admin.beta.organization.analytics.usage.list({
  starting_at: start.toISOString(),
  ending_at: end.toISOString(),
  time_bucket_width: "1d",
  group_by: ["api_key_id", "model"],
  order_by: "time",
  limit: 1000,
});

for await (const row of rows) {
  const key = row.group.api_key_id ?? "(no key: console/WIF)";
  const flag = row.group.api_key_id && !knownKeys.has(row.group.api_key_id) ? "  <-- unknown key" : "";
  console.log(`${row.starting_at.slice(0, 10)} ${key} ${row.group.model}: ${row.usage.total_tokens} tokens, ${row.usage.requests} req${flag}`);
}
```

### Same-day tokens (legacy report, raw HTTP)

Not run — check before use.
```bash
# Hourly token usage so far today, grouped by model. Admin key in a file only you can read.
curl --globoff "https://api.anthropic.com/v1/organizations/usage_report/messages?\
starting_at=$(date -u +%Y-%m-%dT00:00:00Z)&\
group_by[]=model&\
bucket_width=1h" \
  -H "anthropic-version: 2026-10-21" \
  -H "x-api-key: $(cat ~/.anthropic-admin-key)"
```

Follow `next_page` while `has_more` is true; poll no more than about once a minute.

## Decision guide

| If… | Then… |
|---|---|
| Just launched, no observability backend | Layer 1 JSON logs + nightly Analytics report; add OTel later |
| You already run Grafana/Honeycomb/Datadog | SDK tracing now; API tracing if you want per-model-request and server-tool spans |
| You want LLM-specific views (traces as conversations, evals from traffic) | Langfuse, LangSmith, Braintrust or Arize as the OTLP backend |
| Finance wants a monthly number | `/analytics/cost` by `model` and `workspace_id`; reconcile with the invoice |
| You suspect a leaked key | `/analytics/usage` by `api_key_id` daily; same-day via `usage_report/messages` hourly; disable the key via the Admin API |
| An app that handles secrets or sensitive data (authenticator, health or finance app) | Metadata-only everywhere; no content mode; no prompt logging |
| You run Managed Agents | The Console session viewer first; OTel when you want sessions in your backend |

## Worked example

**Scenario:** the proxy behind an example recipe-and-meal-planning SaaS has been live for two weeks with Layer 1 records in a Postgres table `ai_calls` and the nightly Analytics report. On a Tuesday the "spend per feature" alert fires: `explain-error` cost $9.80 yesterday against a $3 daily budget, with no change in call count.

**Step 1 — the daily feature report.** One query answers "which feature, which day, how much, and is caching working?". Not run — check before use.

```sql
-- ai_calls(ts timestamptz, feature text, prompt_version text, model_served text,
--          input_tokens int, cache_read int, cache_write int, output_tokens int, usd numeric, stop_reason text)
SELECT
  date_trunc('day', ts)                                         AS day,
  feature,
  prompt_version,
  count(*)                                                      AS calls,
  round(sum(usd)::numeric, 2)                                   AS usd,
  round(sum(usd) / count(*), 5)                                 AS usd_per_call,
  round(100.0 * sum(cache_read) / nullif(sum(input_tokens + cache_read + cache_write), 0), 1) AS cache_read_pct,
  round(100.0 * count(*) FILTER (WHERE stop_reason = 'refusal') / count(*), 2)              AS refusal_pct,
  round(avg(output_tokens))                                     AS avg_out
FROM ai_calls
WHERE ts >= now() - interval '7 days'
GROUP BY 1, 2, 3
ORDER BY 1 DESC, usd DESC;
```

**Step 2 — read it.** For `explain-error`: calls flat at ~2,400/day, `usd_per_call` jumped from $0.0012 to $0.0041, **`cache_read_pct` fell from 78% to 0%** on the day `prompt_version` changed from `explain-v3` to `explain-v4`. Output tokens unchanged. So the bill rose because every call paid full price for a ~2,000-token system prompt — a silent cache invalidator.

**Step 3 — find the invalidator.** Diff `explain-v3` and `explain-v4`: v4 added "Today's date is {DateTime.UtcNow:yyyy-MM-dd HH:mm}" at the **top** of the system prompt, so the prefix changed every minute. Anthropic's cache diagnostics (beta `cache-diagnosis-2026-04-07`, pass `diagnostics: { previous_message_id }` on consecutive requests and read `response.diagnostics`) would confirm where the prefix diverged if the diff weren't obvious ([[Prompt Caching, Batches and Token Counting]]).

**Step 4 — fix and verify.** Move the date (rounded to the day) into the user message after the cached block, ship `explain-v5`, and watch the next hour: `cache_read_pct` back above 70%, `usd_per_call` back near $0.0012. Add a check to CI that renders each system prompt twice, a minute apart, and fails if the bytes differ.

**Step 5 — reconcile.** At month end, compare `sum(usd)` from `ai_calls` with `/analytics/cost` for the proxy's API key. Expect them within a few percent; larger gaps usually mean a missing price-table entry (a fallback served another model) or calls made outside the proxy.

**Step 6 — keep the alert set small.** After this incident the alerts are: feature USD/day over budget; cache-read share under 30% for 1 hour on any cached route; refusal rate over 2%; p95 latency over 6 s; any user hash over 10x the median daily spend. Five alerts, each with an obvious first query.

**Same pattern for Roblox:** the NPC proxy logs `universe_id` instead of `user_hash`, and the most useful extra column is `fallback_line_shown` — the share of players who saw a scripted line because of cooldowns, budget or filtering ([[AI Inside Roblox Games]]).

## What great looks like

- [ ] Every model call writes one structured record: timestamp, request id, feature, route config version, prompt version, model, effort, `stop_reason`, input / cache-read / cache-write / output tokens, computed USD, latency (time to first token and total), retries, tenant and user **hashes**, outcome (accepted, undone, refused, error).
- [ ] No prompt or response content in production logs by default; an opt-in, redacted, expiring debug log exists for support.
- [ ] A dashboard per feature: requests, USD/day, cost per completed task, p50/p95 latency, error and refusal rate, cache-read share.
- [ ] Alerts: daily spend vs budget, cache-read share collapsing, refusal spike, p95 latency regression, one tenant above p99.
- [ ] Your ledger reconciles with the Usage and Cost Analytics API within a few percent each week (differences explained: retries, batch discounts, tool fees).
- [ ] Separate API keys per app and environment, so org-level reports attribute spend without code.
- [ ] Records joinable to product events (accept/undo/thumbs) by request id, so quality and cost sit side by side.

## Python: one record per call

Not run — check before use. JSON lines to stdout (collected by your log shipper) keep this dependency-free; swap for OpenTelemetry spans when you have a backend.

```python
import hashlib, json, sys, time, uuid
import anthropic

PRICES = {"claude-opus-5-5": (4.0, 20.0, 0.20, 5.0), "claude-sonnet-5-5": (2.0, 10.0, 0.10, 2.5),
          "claude-haiku-5-5": (0.10, 0.50, 0.01, 0.125)}          # $/MTok in, out, cache read, 5-min write (2026-11 list)
client = anthropic.Anthropic()

def h(s: str) -> str:
    return hashlib.sha256(("salt-from-config|" + s).encode()).hexdigest()[:16]

def call(feature: str, prompt_version: str, user: str, tenant: str, **params):
    rid, t0, first = str(uuid.uuid4()), time.perf_counter(), None
    status, msg = "ok", None
    try:
        with client.messages.stream(**params) as s:
            for _ in s.text_stream:
                first = first or time.perf_counter()
            msg = s.get_final_message()
        return msg
    except anthropic.APIStatusError as e:
        status = f"http_{e.status_code}"
        raise
    except anthropic.APIConnectionError:
        status = "connection"
        raise
    finally:
        u = msg.usage if msg else None
        i, o, cr, cw = PRICES.get(params["model"], (0, 0, 0, 0))
        rec = {
            "ts": time.time(), "rid": rid, "feature": feature, "prompt": prompt_version,
            "model": params["model"], "effort": params.get("output_config", {}).get("effort"),
            "status": status, "stop": msg.stop_reason if msg else None,
            "in": u.input_tokens if u else 0, "cache_read": (u.cache_read_input_tokens or 0) if u else 0,
            "cache_write": (u.cache_creation_input_tokens or 0) if u else 0, "out": u.output_tokens if u else 0,
            "ttft_ms": round((first - t0) * 1000) if first else None, "total_ms": round((time.perf_counter() - t0) * 1000),
            "user": h(user), "tenant": h(tenant),
        }
        rec["usd"] = round((rec["in"] * i + rec["out"] * o + rec["cache_read"] * cr + rec["cache_write"] * cw) / 1e6, 6)
        print(json.dumps(rec), file=sys.stdout, flush=True)
```

`usage.input_tokens` excludes cached tokens, so the three input fields are added separately (as above) — never `input_tokens` alone. Thinking tokens are already inside `output_tokens`. If you use the 1-hour cache TTL, price writes from `usage.cache_creation` broken down by TTL.

### A daily roll-up query

For a Postgres table of these records (`ai_calls`):

```sql
SELECT date_trunc('day', to_timestamp(ts)) AS day, feature, model,
       count(*)                                                         AS calls,
       round(sum(usd)::numeric, 2)                                       AS usd,
       round(100.0 * sum(cache_read) / nullif(sum(cache_read + cache_write + "in"), 0), 1) AS cache_read_pct,
       percentile_cont(0.95) WITHIN GROUP (ORDER BY total_ms)            AS p95_ms,
       round(100.0 * avg((stop = 'refusal')::int), 2)                    AS refusal_pct
FROM ai_calls
WHERE ts > extract(epoch FROM now() - interval '14 days')
GROUP BY 1, 2, 3
ORDER BY 1 DESC, usd DESC;
```

Not run — check before use.

## Second worked example — cost per 1,000 players in a Roblox experience

**Setup:** a Roblox game's NPCs talk through the team's proxy ([[AI Inside Roblox Games]]). The proxy logs one record per NPC line with `tenant = universe id`, `user = hashed player id`, `feature = npc_line:<npc>`.

1. **The metric that matters.** Raw USD/day says little when player counts swing 10× between weekdays and update weekends. The dashboard divides cost by daily active players from the game's own analytics: **USD per 1,000 DAU**, per NPC.
2. **Baseline.** Haiku 5.5 at `low`, ~700-token cached prompt, ~30-token player line in, ~40-token lines out: ≈ $0.00003 per line; players average 12 lines/day → ≈ $0.36 per 1,000 DAU per day.
3. **Alert that fired.** After an update, cache-read share for one NPC dropped from 92% to 0% and its cost per 1,000 DAU rose 6×. The record showed the prompt version had changed: a designer had added the server's current time to the system prompt. Moving it to the user turn restored the cache within the hour ([[Prompt Caching, Batches and Token Counting]]).
4. **Abuse view.** A per-player p99 panel showed a handful of accounts triggering 400+ lines/day by spamming the talk prompt; the server-side cooldown was raised for that NPC and those accounts were rate-limited.
5. **Quality join.** Player "skip dialogue" events are joined by request id: one NPC's skip rate was 3× the others; its lines were too long for the bubble, fixed in the prompt and confirmed by the eval.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Logging full prompts and replies in production | Metadata only; opt-in redacted debug logs with expiry |
| Cost = `input_tokens × price` | Add cache reads and writes; `input_tokens` excludes them |
| Summing SDK span tokens and response `usage` for the same call | One source per request (span input tokens include cache) |
| Raw user ids or emails in AI logs | Salted hashes |
| Only org-level billing data | Per-feature ledger in your own store |
| No prompt version on records | Every record carries prompt and route config version |
| Alerting on absolute spend only | Spend per active user, cache-read share and refusal rate too |
| Ignoring streams that the client aborted | Record them too; they still cost tokens |

## Pitfalls

| Mistake | Fix |
|---|---|
| Adding cache attributes to `gen_ai.usage.input_tokens` | It already includes them; the Messages `usage.input_tokens` doesn't |
| Summing SDK and API spans for the same request | Pick one source per request |
| Pricing by the requested model | Price by `response.model` (fallbacks) |
| Ignoring thinking tokens | They're in `output_tokens`; budget for them |
| Admin key in the app or the main backend env | Separate job, separate key, expiry, secrets manager or WIF |
| Treating spans as the billing record | Spans are best-effort; use the Analytics API |
| Comparing today's Analytics numbers with your logs | Wait past `data_refreshed_at`; use whole UTC days |
| One API key for everything | Keys per app/environment, workspaces per product |
| Full-content traces sent to a SaaS backend by default | `metadata_only` unless you've cleared retention and consent |
| Abandoned streams | Close them, or spans never end |
| A second tracer provider registered | Reuse the app's existing provider; add the SDK source to it |

## Checklist
- [ ] Every AI call writes a Layer 1 record with feature, prompt version, tokens, latency, stop reason, served model and USD.
- [ ] Price table in config with a date; unknown models produce an alert, not a silent zero.
- [ ] SDK tracing registered before first call; batch span processor in production; content mode `metadata_only`.
- [ ] API keys split per app/environment; workspaces per product; spend limits set in the Console.
- [ ] Nightly Analytics job with its own admin key; CSV/archive; over-budget alert.
- [ ] Dashboard: USD per feature per day, p95 latency, refusal/`max_tokens` rate, cache-read share, top users.
- [ ] Monthly reconciliation: Layer 1 totals vs `/analytics/cost` vs invoice.

## Quick reference

| Thing | Value |
|---|---|
| SDK span source (C#) | `AddSource("com.anthropic.sdk.csharp*")` |
| Turn SDK spans off | `ANTHROPIC_OPEN_TELEMETRY=false` or client option `openTelemetry: false` / `OpenTelemetry = false` |
| Content mode env | `ANTHROPIC_OPEN_TELEMETRY_TRACES_CONTENT_MODE=content` |
| API span `service.name` | `claude-platform` |
| Analytics beta header | `analytics-usage-cost-2026-08-24` |
| Analytics endpoints | `/v1/organizations/analytics/usage`, `/v1/organizations/analytics/cost` |
| SDK accessors | TS `client.beta.organization.analytics.usage.list(...)`; C# `client.Beta.Organization.Analytics.Usage.List(...)` |
| Range limits | from 2026-01-01, ≤ 365 days back, ≤ 31 days per call (24 h with `1m`) |
| Freshness | ~4 h, up to 24 h; revisions until ~7 days after month end |
| Same-day tokens | legacy `usage_report/messages`, `bucket_width=1h`, ~30 min lag |

## FAQ

**What is the minimum I should log for each AI call?**
Feature, prompt version, served model, input/cache-read/cache-write/output tokens, latency, stop reason and computed USD, plus a salted user hash. That one record answers most cost and quality questions.

**Should I log prompts and responses?**
Not by default. Log content only in development, or in production with user consent and a retention limit you can defend; never in an app that handles secrets (authenticators, encryptors, password managers). Metadata plus a request id is enough to debug most issues ([[Privacy, Safety and Prompt Injection Defences]]).

**Why don't my numbers match Anthropic's?**
Common causes: pricing by the requested rather than served model, double-counting cache tokens from spans, comparing before `data_refreshed_at`, calls made outside your proxy, or a stale price table.

**Do I need OpenTelemetry as a solo dev?**
No. Start with structured JSON logs and the nightly Analytics report. Add OTel when you already run a tracing backend or need to debug slow multi-step calls.

**How do I spot a leaked API key?**
Daily usage grouped by `api_key_id` from the Analytics API, and the hourly legacy report for same-day checks. A key with traffic you can't explain gets disabled immediately ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

**What cache-hit rate is healthy?**
For a route with a large stable system prompt, cached reads should be most of the input tokens after the first call in each 5-minute window — a sudden drop to zero almost always means something in the prefix changed.

**Where should the admin key live?**
Only in the separate reporting job, in a secrets manager, with an expiry. Never in the app, the main proxy or a developer laptop config.

**How long should I keep per-call records?**
Long enough to price and debug — 90 days of detail plus monthly aggregates is a reasonable default; state it in your privacy policy ([[GDPR and Data Protection for Small Apps]]).

**Should I use OpenTelemetry from day one?**
Only if you already run an observability backend. A JSON-lines record per call is enough to start; add spans when you need to debug latency inside multi-step flows.

**How do I reconcile my ledger with Anthropic's numbers?**
Compare weekly totals per model and API key with the Usage and Cost Analytics API (Admin API, beta, needs an admin credential). Expect small gaps from retries, aborted streams and server-tool fees; investigate anything over a few percent.

**What should a solo developer watch daily?**
Three numbers per feature: USD per active user, cache-read share, refusal/error rate. Everything else can be weekly.

## Unverified / changes fast
- OpenTelemetry export is beta: span names, attribute names, options and env vars may change; pin SDK versions.
- C# type names not shown in the docs' samples (`BetaUsage`, `Default`, `ListAmount`, `CacheReadInputTokens`), and nullability of cache usage fields.
- The TS `openTelemetry` per-request option on the beta Messages path, and `.withResponse()` for the request-id header there.
- Haiku 5.5 cache-read price used in the TS price table; long-prompt Haiku pricing above 100K tokens isn't applied in the code.
- Exact OTLP exporter package names and env-var handling for your OpenTelemetry versions.
- The cache-diagnostics request/response shape (beta `cache-diagnosis-2026-04-07`) used in the worked example; incident figures are illustrative.

- Python SDK attribute names for the Analytics API (`client.beta.organization.analytics...`) per Anthropic's skill reference; not used in code here.
- Roblox worked-example numbers are illustrative.

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — blameless write-ups to copy when an AI cost or quality incident happens.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Plausible's Postgres-for-the-app, ClickHouse-for-events split, a model for storing per-call records at scale.
- [[Reference Repos - Backends and APIs]] — backends with OpenTelemetry already wired in.
- [[Blogs, Newsletters and Communities]] — observability blogs (Honeycomb, Grafana) worth following.
- OpenTelemetry GenAI semantic conventions: https://opentelemetry.io/docs/specs/semconv/gen-ai/
- Anthropic Usage and Cost Analytics API: https://platform.claude.com/docs/en/manage-claude/usage-cost-analytics-api
- Anthropic cache diagnostics: https://platform.claude.com/docs/en/build-with-claude/cache-diagnostics

## Sources
- https://platform.claude.com/docs/en/manage-claude/usage-cost-analytics-api.md — endpoints, beta header, parameters, row shape, cents format, freshness, TS/C# samples, legacy migration table (fetched 2026-11-28)
- `claude-api` skill reference, `shared/opentelemetry.md`, `shared/admin-api.md`, `typescript/claude-api/opentelemetry.md`, `csharp/claude-api/opentelemetry.md` — SDK vs API tracing, content modes, destinations, token-counting rules, span reference, Admin API credentials, legacy reports (read 2026-11-28)
- https://platform.claude.com/docs/en/manage-claude/usage-cost-api.md — legacy usage and cost reports (linked from the skill; not re-fetched)
- https://opentelemetry.io/docs/languages/js/ and https://opentelemetry.io/docs/languages/dotnet/ — exporter setup (from memory, not re-fetched)

- https://platform.claude.com/docs/en/api/rate-limits.md — `input_tokens` vs cache fields and total-input formula (checked 2026-12-01)
- Anthropic `claude-api` skill reference (cached 2026-11-03) — Admin API analytics namespaces

## Related
- [[Observability Logs Metrics Traces and Uptime]] · [[Analytics and Metrics for a Paid Desktop App]] · [[Background Jobs and Queues]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Prompt Caching, Batches and Token Counting]] · [[Choosing Models and Providers]]
- [[Claude API from .NET]] · [[Claude API from TypeScript]] · [[Evaluating AI Features - Evals and Golden Sets]]
- [[Privacy, Safety and Prompt Injection Defences]] · [[AI Inside Roblox Games]] · [[AI-Powered Apps MOC]]

- [[AI Inside Roblox Games]] · [[Logging and Telemetry for Desktop Apps]]

