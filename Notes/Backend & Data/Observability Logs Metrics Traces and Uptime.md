---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, observability]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Operational telemetry for a small .NET 10 backend: JSON structured logs, OpenTelemetry logs/metrics/traces with UseOtlpExporter, an OTel Collector config, where to send signals (Aspire dashboard, Seq, Grafana Cloud free tier, SigNoz, Sentry) with Nov 2026 limits, what to alert on, and uptime/heartbeat monitors that allow commercial use."
use-when: ["adding logging and tracing to an ASP.NET Core API", "choosing Seq vs Grafana Cloud vs Sentry", "deciding what to alert on", "monitoring nightly jobs and backups", "finding why one request was slow"]
stack: [csharp, dotnet, aspnet-core, opentelemetry, seq, grafana, sentry]
level: intermediate
verified: 2026-11-28
---

# Observability Logs Metrics Traces and Uptime

> [!summary] TL;DR
> - **Metrics tell you something's wrong, traces tell you where, logs tell you why.**
> - JSON logs with **message templates** and a **trace ID on every line**. Never log secrets, licence keys, tokens or presigned URLs.
> - **OpenTelemetry + `UseOtlpExporter()`** gives logs, metrics and traces in a few lines; the backend is swappable (Aspire dashboard locally; Seq, Grafana Cloud, SigNoz or Sentry in production).
> - Free tiers that fit a solo product (2026-11): **Grafana Cloud Free** (10k metric series, 50 GB logs, 50 GB traces, 14-day retention, 3 users); **Seq Individual** (free, one user, 50 GB storage).
> - Watch **RED metrics + business signals** (activations, webhooks, failed jobs, backup heartbeats). Keep metric tags low-cardinality.
> - An **external uptime monitor that allows commercial use, plus heartbeats** for scheduled jobs, is the cheapest insurance you can buy.

## Use this note when
- You're wiring logging/tracing into the API before launch.
- Something is slow or failing in production and you can't tell why.
- You're picking an observability tool on a tiny budget.
- Wrong note? Product analytics from your desktop apps (opt-in usage events, crash reports): [[Analytics and Metrics for a Paid Desktop App]] and [[Analytics Crash Reporting and Experiments]]. Desktop-side logging: [[Notifications Settings Logging and System Integration]]. Incident handling process: [[Customer Support and Refunds Playbook]].

## The three signals

| Signal | Answers | Example |
|---|---|---|
| **Logs** | What happened, in detail | `License activation rejected: limit reached {LicenseId} {MachineIdHash}` |
| **Metrics** | How much and how fast, cheaply, over time | `http.server.request.duration` p95, activations/min, failed jobs |
| **Traces** | Where the time went in one request | API → Postgres query → R2 call → email API |

Rule: **metrics tell you something's wrong, traces tell you where, logs tell you why.** Correlate them with the W3C `traceparent` trace ID, which ASP.NET Core and `HttpClient` propagate automatically.

## Structured logging in ASP.NET Core

Not run — check before use.
```csharp
// Message templates, not string interpolation: properties stay queryable
log.LogInformation("Activated {LicenseId} on {MachineIdHash} ({ActiveCount}/{Max})",
    lic.Id, Hash(req.MachineId), active, lic.MaxActivations);

// Hot paths: source-generated, allocation-free
public static partial class Log
{
    [LoggerMessage(EventId = 1001, Level = LogLevel.Warning, Message = "Activation limit reached for {LicenseId}")]
    public static partial void ActivationLimit(ILogger logger, Guid licenseId);

    [LoggerMessage(EventId = 2001, Level = LogLevel.Error, Message = "Webhook {Provider} signature invalid from {RemoteIp}")]
    public static partial void WebhookSignatureInvalid(ILogger logger, string provider, string remoteIp);
}
```

Not run — check before use.
```csharp
// JSON logs to stdout: what containers and platforms expect
builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole(o => { o.IncludeScopes = true; o.UseUtcTimestamp = true; });

// Per-request scope: every log line in the request carries these
app.Use(async (ctx, next) =>
{
    var log = ctx.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("Request");
    using (log.BeginScope(new Dictionary<string, object?>
    {
        ["ClientVersion"] = ctx.Request.Headers.UserAgent.ToString(),      // "MyApp/2.3.1 (Windows ...)"
        ["UserSub"] = ctx.User.FindFirst("sub")?.Value                       // pseudonymous ID, not email
    }))
    {
        await next();
    }
});
```

```json
// appsettings.json: quiet framework noise, keep your own logs
{
  "Logging": {
    "LogLevel": { "Default": "Information", "Microsoft.AspNetCore": "Warning", "Microsoft.EntityFrameworkCore.Database.Command": "Warning" }
  }
}
```

**HTTP request logging** (`AddHttpLogging`) is useful briefly when debugging; it can log headers and bodies, so restrict `LoggingFields` and never enable body logging on auth or webhook routes in production.

**Never log:**
- passwords, licence keys, tokens, presigned URLs or `Authorization` headers;
- encrypted user content (ciphertext from end-to-end encrypted sync);
- full email addresses or IPs, unless you have a reason and a retention limit (see [[GDPR and Data Protection for Small Apps]]).

Log **hashes or IDs** instead. Serilog works too, if you prefer its sinks and enrichers. Either way, keep logs as JSON with a trace ID on every line.

Not run — check before use.
```csharp
// Serilog alternative (Serilog.AspNetCore + Serilog.Sinks.Seq), if you prefer its ecosystem
builder.Host.UseSerilog((ctx, cfg) => cfg
    .ReadFrom.Configuration(ctx.Configuration)
    .Enrich.FromLogContext()
    .WriteTo.Console(new Serilog.Formatting.Compact.RenderedCompactJsonFormatter())
    .WriteTo.Seq(ctx.Configuration["Seq:Url"] ?? "http://seq:5341", apiKey: ctx.Configuration["Seq:ApiKey"]));
app.UseSerilogRequestLogging();   // one tidy line per request with status and duration
```

## OpenTelemetry in .NET 10

Not run — check before use.
```powershell
dotnet add package OpenTelemetry.Extensions.Hosting
dotnet add package OpenTelemetry.Exporter.OpenTelemetryProtocol
dotnet add package OpenTelemetry.Instrumentation.AspNetCore
dotnet add package OpenTelemetry.Instrumentation.Http
dotnet add package OpenTelemetry.Instrumentation.Runtime
dotnet add package Npgsql.OpenTelemetry
```

Not run — check before use.
```csharp
using System.Diagnostics;
using System.Diagnostics.Metrics;
using OpenTelemetry.Logs;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

var otel = builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r
        .AddService("myapp-api", serviceVersion: typeof(Program).Assembly.GetName().Version?.ToString())
        .AddAttributes([new("deployment.environment.name", builder.Environment.EnvironmentName)]))
    .WithTracing(t => t
        .AddAspNetCoreInstrumentation(o => o.Filter = ctx => !ctx.Request.Path.StartsWithSegments("/healthz"))
        .AddHttpClientInstrumentation()
        .AddNpgsql()
        .AddSource(AppTelemetry.SourceName))
    .WithMetrics(m => m
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddRuntimeInstrumentation()            // needs OpenTelemetry.Instrumentation.Runtime
        .AddMeter("Microsoft.AspNetCore.Hosting", "Microsoft.AspNetCore.Server.Kestrel")   // built-in .NET 8+ meters
        .AddMeter(AppTelemetry.MeterName));

builder.Logging.AddOpenTelemetry(o => { o.IncludeFormattedMessage = true; o.IncludeScopes = true; });

// Export only when an endpoint is configured (env: OTEL_EXPORTER_OTLP_ENDPOINT, OTEL_EXPORTER_OTLP_HEADERS)
if (!string.IsNullOrWhiteSpace(builder.Configuration["OTEL_EXPORTER_OTLP_ENDPOINT"]))
    otel.UseOtlpExporter();                    // one call for logs, metrics and traces

public static class AppTelemetry
{
    public const string SourceName = "MyApp.Api";
    public const string MeterName  = "MyApp.Api";
    public static readonly ActivitySource Source = new(SourceName);
    static readonly Meter Meter = new(MeterName);
    public static readonly Counter<long> Activations = Meter.CreateCounter<long>("myapp.license.activations");
    public static readonly Counter<long> JobFailures = Meter.CreateCounter<long>("myapp.jobs.failures");
    public static readonly Counter<long> WebhookFailures = Meter.CreateCounter<long>("myapp.webhooks.failures");
    public static readonly Histogram<double> SyncPushItems = Meter.CreateHistogram<double>("myapp.sync.push.items");
}

// Usage
using var activity = AppTelemetry.Source.StartActivity("SignOfflineToken");
activity?.SetTag("product", lic.ProductId);
AppTelemetry.Activations.Add(1, new KeyValuePair<string, object?>("product", lic.ProductId),
                                new KeyValuePair<string, object?>("result", "ok"));
```

- `UseOtlpExporter()` is the cross-signal registration (since 1.8.0-beta.1 of the exporter). It's only available through the `AddOpenTelemetry()` builder from `OpenTelemetry.Extensions.Hosting`.
- Microsoft's sample gates it on `OTEL_EXPORTER_OTLP_ENDPOINT`, as above, so local dev runs without a collector.
- Keep metric tag values **low-cardinality**: product, result, status code. Never user IDs or licence IDs, which explode storage (and Grafana Cloud's free 10k active series).
- Filter health-check requests out of traces, or they'll dominate.
- **Sampling:** at small scale keep 100% of traces. When volume grows, use a parent-based ratio sampler (`OTEL_TRACES_SAMPLER=parentbased_traceidratio`, `OTEL_TRACES_SAMPLER_ARG=0.2`) or tail sampling in the Collector (keep all errors and slow requests).
- Standard env vars: `OTEL_SERVICE_NAME`, `OTEL_RESOURCE_ATTRIBUTES`, `OTEL_EXPORTER_OTLP_PROTOCOL` (`grpc` or `http/protobuf`).

### Local dev: Aspire dashboard

Not run — check before use.
```bash
docker run --rm -p 18888:18888 -p 4317:18889 mcr.microsoft.com/dotnet/aspire-dashboard
# then: OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317 dotnet run
# open http://localhost:18888 (the container log prints a login token)
```

### Production: an OpenTelemetry Collector in Compose (optional)

A Collector lets you batch, filter, scrub and fan out to several backends without touching the app.

Not run — check before use.
```yaml
# otel-collector.yaml
receivers:
  otlp:
    protocols: { grpc: { endpoint: 0.0.0.0:4317 }, http: { endpoint: 0.0.0.0:4318 } }
processors:
  batch: {}
  memory_limiter: { check_interval: 1s, limit_mib: 200 }
  attributes/scrub:
    actions:
      - { key: http.request.header.authorization, action: delete }
      - { key: url.query, action: delete }            # presigned URLs, access_token
exporters:
  otlphttp/grafana:
    endpoint: ${env:GRAFANA_OTLP_ENDPOINT}
    headers: { Authorization: "Basic ${env:GRAFANA_OTLP_TOKEN}" }
service:
  pipelines:
    traces:  { receivers: [otlp], processors: [memory_limiter, attributes/scrub, batch], exporters: [otlphttp/grafana] }
    metrics: { receivers: [otlp], processors: [memory_limiter, batch], exporters: [otlphttp/grafana] }
    logs:    { receivers: [otlp], processors: [memory_limiter, attributes/scrub, batch], exporters: [otlphttp/grafana] }
```

```yaml
# compose fragment
  otel-collector:
    image: otel/opentelemetry-collector-contrib:latest   # pin a version in production
    command: ["--config=/etc/otelcol/config.yaml"]
    volumes: ["./otel-collector.yaml:/etc/otelcol/config.yaml:ro"]
    environment: { GRAFANA_OTLP_ENDPOINT: "${GRAFANA_OTLP_ENDPOINT}", GRAFANA_OTLP_TOKEN: "${GRAFANA_OTLP_TOKEN}" }
  # API: OTEL_EXPORTER_OTLP_ENDPOINT=http://otel-collector:4317
```

### Seq (self-hosted log search)

Not run — check before use.
```yaml
  seq:
    image: datalust/seq:latest              # pin a version
    environment:
      ACCEPT_EULA: "Y"
      SEQ_FIRSTRUN_ADMINPASSWORD: "${SEQ_ADMIN_PASSWORD}"   # env name per Seq docs; verify for your version
    volumes: [seqdata:/data]
    # UI on 80 inside the network; expose through Caddy with auth, or over an SSH tunnel only
```

Seq accepts OTLP logs and traces directly (`OTEL_EXPORTER_OTLP_ENDPOINT=http://seq:5341/ingest/otlp` with `http/protobuf`; *check the path in Seq's docs*). It's a log/trace tool, not a metrics store.

## Where to send it (checked 2026-11-27)

| Option | Run it | Free tier / price | Good for |
|---|---|---|---|
| **.NET Aspire dashboard** (standalone container) | Docker | Free | Local dev: logs, traces and metrics in one UI. In-memory only, not for production |
| **Grafana Cloud** (Loki logs, Tempo traces, Mimir metrics) | Hosted | **Free:** 10k active metric series, 50 GB logs, 50 GB traces, 50 GB profiles per month, 14-day retention, 3 active users. **Pro:** $19/mo platform fee + usage (13-month metrics, 30-day logs/traces) | All three signals with dashboards and alerting, no servers |
| **Grafana stack self-hosted** via an OpenTelemetry Collector | Your VPS | Free (your RAM) | Full control; heavy for a small VPS |
| **Seq** | Self-host | **Individual: free, one user, 50 GB storage, 100 M metric samples.** Team $1,090/yr (≤10 users); Standard $2,990/yr | Excellent structured-log search for .NET |
| **SigNoz / OpenObserve / Uptrace** | Self-host or cloud | Varies (*not verified*) | One OTel-native tool for all three signals |
| **Sentry** | SaaS | Free developer tier (limits *not verified this pass*) | Errors + performance. The same tool can take desktop crash reports |
| **Platform logs** (Fly, Railway, Render, ACA Log Analytics) | Built in | Included / per-GB | Good enough on day one. Retention is short |

On a small VPS, a full Grafana stack can use more RAM than your API. Prefer a hosted free tier, or a single lightweight tool (Seq), until you outgrow it.

**Suggested setup for a solo paid app:** JSON logs to stdout (platform keeps a few days) + OTLP to Grafana Cloud Free (traces, metrics, logs, alerts) + Sentry for exceptions (API and desktop) + an external uptime monitor with heartbeats.

## What to watch (RED + a few business signals)

| Metric | Alert when (starting points; tune them) |
|---|---|
| Request **R**ate | Drops to ~0 during hours that are normally busy (clients can't reach you) |
| **E**rror rate (5xx / all) | > 2% for 5 min |
| **D**uration p95 | > 1 s for 10 min on core endpoints |
| Activation failures by reason | Sudden spike in "limit reached" (bad release?) or "not found" (key-guessing attack) |
| Webhook processing failures | Any in the last 15 min |
| Failed / dead-lettered jobs | Any |
| DB connections in use, disk free | > 80% |
| Certificate expiry | < 14 days (Caddy renews, but alert anyway) |
| Backup heartbeat | Missing for 26 h |
| Email bounces/complaints | Bounce rate > 2%, any spam complaint spike (see [[Transactional Email for Apps]]) |

Example PromQL for a Grafana alert (metric names follow OTel semantic conventions; exact exported names depend on your backend):

```promql
# 5xx ratio over 5 minutes
sum(rate(http_server_request_duration_seconds_count{http_response_status_code=~"5.."}[5m]))
/ sum(rate(http_server_request_duration_seconds_count[5m])) > 0.02

# p95 latency of the activation route
histogram_quantile(0.95, sum by (le) (rate(http_server_request_duration_seconds_bucket{http_route="/v1/licenses/activate"}[10m]))) > 1
```

### SLOs, lightly
Pick one or two **service level objectives** customers feel: "99.5% of activation requests succeed within 1 s over 30 days" allows ~3.6 hours of bad time a month. Alert on fast **error-budget burn** (for example 2% of the monthly budget in one hour) rather than every blip. For a solo dev, even writing the SLO down sharpens what to alert on.

## Uptime and heartbeat monitoring

| Monitor type | Checks | Point it at |
|---|---|---|
| **HTTP(S)** | Status code and body, every 1–5 min, from several regions | `https://api.example.com/healthz/ready` |
| **Keyword** | Response contains the expected text | Download page, update feed |
| **Heartbeat / cron** | *Your* job pings a URL. Silence = alert | Backups, nightly jobs, payment reconciliation |
| **SSL/domain expiry** | Days left | API, download and marketing domains |
| **Synthetic transaction** | A script activates a test licence end to end | Staging or a dedicated test product in production |

**Free-tier notes (Nov 2026; verify before relying on them):**
- **UptimeRobot**'s free plan is restricted to **non-commercial use** per several sources (the change dates are given as late 2024). Its own site advertises up to 50 monitors at 5-minute intervals, but newer accounts may see a lower cap.
- **Better Stack**: its own comparison page says the free plan can be used commercially. A third-party roundup lists 10 monitors, 10 heartbeats and 1 status page at 3-minute checks. The sources conflict, so check the current terms.
- **Healthchecks.io** is a popular heartbeat-only service with a free tier (*terms not verified this pass*).
- **Grafana Cloud** includes synthetic monitoring in its free tier (*limits not verified this pass*).
- Plenty of alternatives exist (Instatus and others). Pick one that allows commercial use and has heartbeats.

**Status page:** a public status page (most monitors include one) cuts "is it down?" support email (see [[Customer Support and Refunds Playbook]]). Host it on a different provider from your API.

## Errors with Sentry (API)

Not run — check before use.
```csharp
// dotnet add package Sentry.AspNetCore
builder.WebHost.UseSentry(o =>
{
    o.Dsn = builder.Configuration["Sentry:Dsn"];          // from env; empty = disabled
    o.Environment = builder.Environment.EnvironmentName;
    o.Release = typeof(Program).Assembly.GetName().Version?.ToString();
    o.SendDefaultPii = false;                             // no IPs/usernames
    o.TracesSampleRate = 0.0;                             // let OpenTelemetry own tracing
    o.SetBeforeSend((evt, _) => { evt.Request.Cookies = null; evt.Request.Headers.Remove("Authorization"); return evt; });
});
```

## Alerts that don't burn you out

1. **Alert on symptoms customers feel** (errors, latency, activation failures, missed backups), not on CPU blips.
2. Every alert names **one action**. If there's nothing to do, it's a dashboard item, not an alert.
3. Route by urgency: phone push for "customers can't activate"; email or chat for "disk 80%".
4. Use a **for-duration** (5–10 min) to avoid flapping.
5. Write a short **runbook line** inside each alert: "Check `/healthz/ready`; if the DB is down, see the Backups note DR runbook."
6. Desktop apps must degrade gracefully: offline licence grace period and a local sync queue. Then a 2 am outage can wait until 7 am.
7. Review alerts monthly: delete ones that never led to action.

## Debugging a slow request (workflow)
1. Find the request in traces by route + time (or by `traceId` from the user's ProblemDetails response).
2. Look at the span waterfall: DB span? external HTTP span? gap with no spans (CPU or lock contention)?
3. For DB spans, take the SQL to `explain (analyze, buffers)` ([[Schema Design Indexes and Migrations]]).
4. Jump to logs with the same trace ID for the "why".
5. If it's the runtime (GC, thread pool starvation), use `dotnet-counters monitor` / `dotnet-trace` in the container ([[Profiling CPU and Memory]]).

## Decision guide

| If… | Then… |
|---|---|
| Day one, one service | JSON stdout logs + platform log viewer + uptime monitor |
| Want traces/metrics/alerts free | Grafana Cloud Free via OTLP |
| Love searching .NET logs | Seq (self-host, free for one user) |
| Want exceptions grouped with releases | Sentry |
| Many backends or scrubbing needs | OTel Collector in front |
| Scheduled jobs | Heartbeat monitor per job |

## Worked example

**Goal:** instrument the update-feed and notes-sync API of an example desktop notes app so that (a) you get a phone push within 10 minutes when sync starts failing after a deploy, (b) you can find the slow sync request a user complains about by its trace ID, and (c) the nightly backup is watched, all on free tiers.

**Step 1 — put the trace ID in every error the client sees.** Users can paste it into a support email.

Not run — check before use.
```csharp
builder.Services.AddProblemDetails(o => o.CustomizeProblemDetails = ctx =>
{
    ctx.ProblemDetails.Extensions["traceId"] = Activity.Current?.TraceId.ToString() ?? ctx.HttpContext.TraceIdentifier;
});
```

**Step 2 — add business metrics and a span around the sync merge.** Tags stay low-cardinality (result, client major version).

Not run — check before use.
```csharp
public static class SyncTelemetry
{
    static readonly Meter Meter = new("MyApp.Sync");
    public static readonly Counter<long> Pushes = Meter.CreateCounter<long>("myapp.sync.pushes");
    public static readonly Histogram<double> MergeMs = Meter.CreateHistogram<double>("myapp.sync.merge.duration", unit: "ms");
}

public async Task<PushResult> PushAsync(Guid userId, PushRequest req, string clientVersion, CancellationToken ct)
{
    using var act = AppTelemetry.Source.StartActivity("sync.push");
    act?.SetTag("sync.items", req.Changes.Count);                     // a number is fine on a span
    var sw = Stopwatch.StartNew();
    var result = "ok";
    try { return await MergeAsync(userId, req, ct); }
    catch (ConcurrencyConflictException) { result = "conflict"; throw; }
    catch { result = "error"; act?.SetStatus(ActivityStatusCode.Error); throw; }
    finally
    {
        var major = clientVersion.Split('.')[0];                       // "3", not "3.4.17"
        SyncTelemetry.Pushes.Add(1, new("result", result), new("client_major", major));
        SyncTelemetry.MergeMs.Record(sw.Elapsed.TotalMilliseconds, new KeyValuePair<string, object?>("result", result));
    }
}
// Register: .WithMetrics(m => m.AddMeter("MyApp.Sync"))
```

**Step 3 — export to Grafana Cloud Free with env vars only.**

Not run — check before use.
```bash
OTEL_SERVICE_NAME=myapp-api
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_EXPORTER_OTLP_ENDPOINT=https://otlp-gateway-prod-eu-west-2.grafana.net/otlp   # copy the exact URL from your Grafana Cloud stack
OTEL_EXPORTER_OTLP_HEADERS=Authorization=Basic%20${GRAFANA_OTLP_B64}                # instance ID:token, base64; from the secret store
OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=production
```

**Step 4 — the alert that matters.** In Grafana alerting, a rule on the sync error ratio, for 10 minutes, routed to the Grafana mobile app or a phone-push contact point.

Not run — check before use.
```promql
sum(rate(myapp_sync_pushes_total{result="error"}[5m]))
/ clamp_min(sum(rate(myapp_sync_pushes_total[5m])), 0.001) > 0.05
```

Runbook line in the alert: "Check the last deploy; roll back with the previous image tag; sync clients queue changes locally so nothing is lost."

**Step 5 — heartbeat for the backup.** The backup script pings a heartbeat URL only on success; silence for 26 hours alerts.

Not run — check before use.
```bash
# end of backup.sh, after the restore-check step succeeds
curl -fsS -m 10 --retry 3 "$BACKUP_HEARTBEAT_URL" > /dev/null
```

**Step 6 — uptime monitor that allows commercial use** (Better Stack free, if its terms still allow it; check) on `https://api.example.com/healthz/ready` and a keyword check on `https://dl.example.com/releases/myapp/stable/releases.win.json` containing `"Version"`.

**Step 7 — the TypeScript side.** A Hono ingest Worker can export to the same backend.

Not run — check before use.
```ts
// Node API (Fastify/Hono on Node): auto-instrumentation via the OTel SDK
import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";

new NodeSDK({
  serviceName: "myapp-telemetry-ingest",
  traceExporter: new OTLPTraceExporter(),          // reads OTEL_EXPORTER_OTLP_* env vars
  instrumentations: [getNodeAutoInstrumentations()],
}).start();
```

**Step 8 — rehearse.** Deploy a staging build that throws in `MergeAsync` 10% of the time, confirm the alert fires within 10–15 minutes, find one failing request by `traceId` from the ProblemDetails body, then delete the fault.

**Budget check:** one API, ~40 metric series per route × 20 routes ≈ 800 series plus runtime metrics — well under Grafana Cloud Free's 10,000 active series. Adding a `user_id` tag would blow it within a day.

## Pitfalls
- **High-cardinality tags** (user ID on metrics) blow the free tier. Fix: put IDs on traces/logs, not metrics.
- **Logging tokens/keys** via request logging. Fix: no header/body logging on sensitive routes; scrub in the Collector.
- **Monitoring from the same server** that's down. Fix: external monitor.
- **UptimeRobot free for a commercial product** against its terms. Fix: a tier that allows commercial use.
- **Alert fatigue** from CPU alerts. Fix: symptom-based alerts with durations.
- **Health checks in traces** drowning real traffic. Fix: filter them.
- **No release/version tag** on telemetry. Fix: `serviceVersion` + Sentry release.

## Checklist
- [ ] JSON logs with trace IDs; framework noise at Warning
- [ ] OTel traces + metrics + logs exported (or ready to via env var)
- [ ] Custom counters for activations, webhooks, job failures
- [ ] Alerts: 5xx rate, p95, webhook failures, dead-letter jobs, disk, backup heartbeat
- [ ] External uptime monitor (commercial use allowed) on `/healthz/ready`
- [ ] Status page on another provider
- [ ] Secrets scrubbed; log retention set (30–90 days)

## Quick reference

| Env var | Purpose |
|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Where to send OTLP |
| `OTEL_EXPORTER_OTLP_HEADERS` | Auth header (`Authorization=Basic …`) |
| `OTEL_EXPORTER_OTLP_PROTOCOL` | `grpc` / `http/protobuf` |
| `OTEL_SERVICE_NAME` | Overrides service name |
| `OTEL_TRACES_SAMPLER(_ARG)` | Sampling |

| Tool | Command |
|---|---|
| Live counters | `dotnet-counters monitor -p <pid> --counters System.Runtime,Microsoft.AspNetCore.Hosting` |
| Trace | `dotnet-trace collect -p <pid>` |

## FAQ

**What does observability cost for a solo product?** Usually nothing: Grafana Cloud Free (10k series, 50 GB logs, 50 GB traces, 14-day retention), Seq Individual if you prefer self-hosted logs, Sentry's free developer tier, and a free uptime monitor that allows commercial use. Grafana Pro starts at a $19/mo platform fee plus usage.

**Are IP addresses in logs a GDPR problem?** IPs are personal data. Log them only where useful (security events), keep 30–90 days, and say so in the privacy notice. See [[GDPR and Data Protection for Small Apps]].

**Do I need tracing with only one service?** Yes, lightly. Traces show which SQL query or outbound call made a request slow, which logs alone don't. Keep 100% sampling until volume makes it costly.

**Should desktop telemetry use the same pipeline?** No. Product telemetry from users' PCs is opt-in, batched and goes to its own ingest endpoint and store. Operational telemetry is about your servers. See [[Analytics and Metrics for a Paid Desktop App]].

**How long should I keep logs?** 14–30 days of searchable logs covers most debugging. Keep security/audit events longer (90 days to a year) in a separate, smaller table or stream.

**What if Grafana Cloud's free tier changes?** OTLP makes the backend a config change: point `OTEL_EXPORTER_OTLP_ENDPOINT` at Seq, SigNoz or another vendor. Avoid vendor-specific SDKs in app code.

**Can I monitor a Roblox game's leaderboard calls?** Yes, server-side: your API sees the HttpService requests from Roblox game servers. Tag them `client=roblox` (low cardinality) and alert on error rate like any client.

**Does .NET 11 change any of this?** .NET 11 (GA 2026-11-10, STS) keeps the same `System.Diagnostics` APIs and built-in meters; stay on .NET 10 LTS for production and nothing here changes.

## What great looks like

Observability is "done" when an on-call person who has never seen the code can answer these within five minutes, and each answer has been rehearsed once:

| Question | Evidence it works |
|---|---|
| Is it up for users? | External uptime check on a route that touches the DB, from 2+ regions, alerting a phone |
| Is it *working* (not just up)? | Business metric alert (e.g. zero successful checkouts / sync pushes / commands for 30 min during usual hours) |
| What changed? | Every log line, span and error carries `service.version` and `deployment.environment`; deploys are annotated on dashboards |
| Which request failed for this user? | The error message shown to users includes a trace/request ID; searching it finds the trace and logs |
| Why is it slow? | Traces include DB and outbound HTTP spans with durations; slow-query log or `pg_stat_statements` is on |
| Did last night's jobs and backups run? | Heartbeat check per scheduled job, alerting on a missed ping |
| Is anything leaking? | A test asserts that tokens, passwords, `Authorization` headers and card data never appear in log output |
| Will this cost explode? | Metric label sets are reviewed (no user IDs, emails, URLs with IDs); log volume per day is known |
| Is alert noise sane? | Every alert has an owner, a runbook link and a "what to do first" line; nothing pages for CPU alone |

## Node and Python equivalents

Not run — check before use.
```ts
// Node 24/26: OpenTelemetry auto-instrumentation + pino JSON logs with trace IDs
// npm i @opentelemetry/sdk-node @opentelemetry/auto-instrumentations-node @opentelemetry/exporter-trace-otlp-http @opentelemetry/exporter-metrics-otlp-http @opentelemetry/sdk-metrics pino
// Load first: node --import ./otel.mjs server.js
import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter(),                     // reads OTEL_EXPORTER_OTLP_ENDPOINT / _HEADERS
  metricReader: new PeriodicExportingMetricReader({ exporter: new OTLPMetricExporter() }),
  instrumentations: [getNodeAutoInstrumentations({
    "@opentelemetry/instrumentation-fs": { enabled: false }, // very noisy
  })],
});
sdk.start();
process.on("SIGTERM", () => sdk.shutdown().finally(() => process.exit(0)));
```

```ts
// logger.ts — pino with redaction; the pino instrumentation adds trace_id/span_id to each line
import pino from "pino";
export const log = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: { paths: ["req.headers.authorization", "req.headers.cookie", "*.password", "*.token", "*.licenseKey"], censor: "[redacted]" },
  base: { service: "api", version: process.env.APP_VERSION },
});
```

Not run — check before use.
```python
# Python (FastAPI): opentelemetry-distro + instrumentation, structured JSON logs
# pip install opentelemetry-distro opentelemetry-exporter-otlp opentelemetry-instrumentation-fastapi \
#             opentelemetry-instrumentation-asyncpg opentelemetry-instrumentation-httpx structlog
# Zero-code start:  opentelemetry-instrument --service_name api uvicorn app.main:app --host 0.0.0.0 --port 8000
import logging, structlog
from opentelemetry import trace

def add_trace_ids(_, __, event: dict) -> dict:
    ctx = trace.get_current_span().get_span_context()
    if ctx.is_valid:
        event["trace_id"] = format(ctx.trace_id, "032x")
        event["span_id"] = format(ctx.span_id, "016x")
    return event

structlog.configure(
    processors=[structlog.contextvars.merge_contextvars, add_trace_ids,
                structlog.processors.add_log_level, structlog.processors.TimeStamper(fmt="iso"),
                structlog.processors.JSONRenderer()],
    wrapper_class=structlog.make_filtering_bound_logger(logging.INFO),
)
log = structlog.get_logger()
log.info("checkout_completed", order_id="ord_123", amount_minor=999)   # IDs yes, emails/cards no
```

Package names are as published on npm/PyPI in 2026 as remembered; the OpenTelemetry JS and Python SDKs change often, so check the current getting-started pages (**unverified** exact versions).

## Second worked example — Discord bot (sharded) observability

A Discord bot fails differently from an HTTP API: the process can be "up" while a shard is disconnected, or every command can time out because Discord expects an interaction response within **3 seconds** (then a deferred follow-up within 15 minutes, as documented by Discord; re-check). Architecture context: [[Discord Bot Architecture and Scaling]].

**Metrics to export per shard** (labels: `shard_id`, `command` — both low-cardinality; never `guild_id` or `user_id` on metrics):

| Metric | Type | Alert |
|---|---|---|
| `bot_gateway_latency_ms` (heartbeat ACK) | gauge | p95 > 1,000 ms for 10 min |
| `bot_shard_ready` (0/1) | gauge | any shard 0 for 5 min |
| `bot_interactions_total{command, outcome}` | counter | error ratio > 5 % for 10 min |
| `bot_interaction_ack_ms` | histogram | p95 > 2,000 ms (close to the 3 s deadline) |
| `bot_discord_rest_429_total{route}` | counter | sustained increase = you are being rate-limited |
| `bot_guilds` | gauge | sudden drop of > 5 % = mass kick or auth problem |
| `process_resident_memory_bytes` | gauge | > 80 % of container limit |

**Traces:** one span per interaction (`command.name`, `guild.id` as a span attribute is fine; spans are not aggregated like metrics), child spans for DB and Discord REST calls. The trace ID goes into the ephemeral error reply ("Something went wrong — reference `4bf92f…`") so support can find it.

**Heartbeats:** scheduled jobs (reminders, giveaway draws, daily stats) ping a heartbeat URL on success; a missed ping alerts.

**Uptime:** an HTTP `/healthz` endpoint on each shard process that returns 503 if the shard is not READY, checked by the orchestrator and an external monitor through a small status aggregator.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `console.log` / `print` with string interpolation in production | Structured logger with fields; one event name per log call |
| Logging whole request bodies "for debugging" | Log IDs and sizes; redact headers; never bodies on auth/payment routes |
| User ID, URL path with IDs, or email as a metric label | Route *template* (`/v1/users/{id}`) as label; IDs on spans/logs only |
| Health check that returns 200 without touching dependencies | `/healthz/live` (process) vs `/healthz/ready` (DB, cache reachable) |
| Alerts on CPU/memory instead of symptoms | Alert on error rate, latency, missed heartbeats, business zeroes |
| Swallowing exceptions in background workers | Log at error with job ID and attempt; count failures; dead-letter alert |
| Starting the OTel SDK after the app imports `http`/`pg` (Node) | Load instrumentation first (`--import`/`--require`) |
| 100 % trace sampling forever at high volume | Head sampling 10–20 % plus "always keep errors" via tail sampling in the Collector |
| Different time zones in logs | UTC ISO-8601 everywhere |

## More FAQ

**Logs, metrics or traces first if time is short?** Errors to Sentry (or equivalent) and an external uptime check first, then structured logs with request IDs, then metrics for alerts, then traces.

**What log level in production?** `info` for your code, `warning` for framework noise; `debug` switchable per category at runtime without redeploy.

**How do I keep personal data out of logs under UK/EU GDPR and US state laws?** Same practice for all three: log pseudonymous IDs, not names/emails; set retention (30–90 days); include logs in your records of processing and deletion process (deleting a user doesn't usually require scrubbing short-lived logs if retention is short and documented, but check with counsel). See [[GDPR and Data Protection for Small Apps]].

**Do I need a status page?** For anything people pay for, yes, hosted somewhere other than your own infrastructure. Update it within 15 minutes of a confirmed incident.

## Unverified / changes fast
- Discord interaction response deadlines (3 s initial, 15 min follow-up token) as remembered from Discord docs.
- OpenTelemetry JS/Python package names and the pino trace-ID injection behaviour in current versions.
- UptimeRobot and Better Stack free-tier terms (conflicting sources).
- Sentry, Healthchecks.io and Grafana synthetic monitoring free limits (not re-checked).
- Seq OTLP ingest path and first-run env var names.
- Exported Prometheus metric names vary by backend.
- Grafana Cloud OTLP gateway URL format (copy from your stack's connection page).

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Cloudflare 2025 incidents and AWS us-east-1 (2025-10): how teams detected the problem, and why your monitor must live outside your provider.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Plausible's Postgres + ClickHouse split shows where telemetry-scale data should go.
- [[Reference Repos - Backends and APIs]] — Aspire samples wire OpenTelemetry end to end.
- [[Official Documentation Directory]] — links to OpenTelemetry and .NET diagnostics docs.
- OpenTelemetry .NET — https://opentelemetry.io/docs/languages/net/
- Google SRE book, "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/
- .NET OTLP example — https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-otlp-example

## Sources
- https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-otlp-example — `UseOtlpExporter` gating sample (earlier pass)
- https://learn.microsoft.com/en-gb/dotnet/core/diagnostics/observability-with-otel — .NET OTel overview (earlier pass)
- https://www.nuget.org/packages/OpenTelemetry.Exporter.OpenTelemetryProtocol — exporter versions (earlier pass)
- https://opentelemetry.io/docs/languages/net/exporters/ — exporters (earlier pass)
- https://grafana.com/pricing/ — Grafana Cloud Free and Pro limits (checked 2026-11-27)
- https://datalust.co/pricing — Seq Individual and paid tiers (checked 2026-11-27)
- https://uptimerobot.com/knowledge-hub/monitoring/what-is-uptimerobot/ — UptimeRobot features (earlier pass)
- https://dev.to/r0tten0x/uptimerobot-free-plan-in-2026-the-limits-thatll-actually-bite-you-445g — free-plan limits (earlier pass)
- https://betterstack.com/community/comparisons/uptime-robot-alternatives — Better Stack free commercial use (earlier pass)
- https://www.productcompass.pm/p/uptimerobot-alternatives — monitor roundup (earlier pass)

## Related
- [[Discord Bot Architecture and Scaling]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[Background Jobs and Queues]]
- [[Backend & Data MOC]] · [[Deploying Backends Docker PaaS and VPS]] · [[Backups and Disaster Recovery]]
- [[Background Jobs and Queues]] · [[API Security Hardening Checklist]] · [[Transactional Email for Apps]]
- [[Analytics and Metrics for a Paid Desktop App]] · [[Analytics Crash Reporting and Experiments]] · [[Profiling CPU and Memory]]
- [[Customer Support and Refunds Playbook]] · [[Debugging Techniques]]
