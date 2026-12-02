---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, performance, load-testing, k6, nbomber, backend]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Load, stress, spike and soak testing your own API or licence server with k6 2.x (JavaScript/TypeScript) or NBomber 6 (C#): workload models, scenarios, thresholds as pass/fail gates, reading p95/p99 and error rates, finding leaks in soak runs, safe staging rules and GitHub Actions jobs."
use-when: ["checking a backend, licence server or API can take launch-day traffic", "writing a k6 or NBomber script with scenarios and thresholds", "running an overnight soak test to find memory or connection leaks", "deciding how many users one VPS or PaaS instance can serve", "adding a load-test gate to CI against staging"]
stack: [k6, javascript, typescript, nbomber, csharp, dotnet, aspnetcore, postgres, github-actions]
level: intermediate
verified: 2026-11-28
---

# Load and Soak Testing for Backends

> [!summary] TL;DR
> - Default tool: **k6 2.x** (Grafana, AGPL-3.0 binary, free to run locally; 2.0 GA on 2026-05-12, 2.4.x newest seen). Scripts are JS or TypeScript. **NBomber 6** is the C# option but is **free only for personal use**; organisational use needs a paid subscription. Read the licence before using it for a business.
> - Model traffic as **arrival rate** (`constant-arrival-rate` / `ramping-arrival-rate`), not a fixed number of looping users, or slow responses hide themselves.
> - Write pass/fail as **thresholds**: `http_req_failed: rate<0.01`, `http_req_duration: p(95)<300, p(99)<800`, and `dropped_iterations: count==0`. k6 exits with code **99** when a threshold fails, which fails CI.
> - Four runs before launch: **smoke** (1–2 VUs, 1 min), **load** (expected peak, 15–30 min), **stress/spike** (find the knee, 2–5x peak), **soak** (normal load for 4–12 h, watch memory, connections, disk).
> - Only test **your own staging** with production-like data size, never production, never third-party APIs (payment, email, Claude, Roblox). Tell your host if their terms require it.

## Use this note when

- You run an API, licence server, sync backend or website backend and want numbers before launch day or a marketing push.
- A backend gets slow or falls over after hours or days of running.
- **Read instead:** micro-benchmarks of a single method → [[Benchmarks and Performance Tests]]; caching and when to scale → [[Caching and Scaling Just Enough]]; metrics and dashboards to watch during the run → [[Observability Logs Metrics Traces and Uptime]]; the API itself → [[ASP.NET Core Minimal API Zero to Deployed]] and [[Node and TypeScript APIs with Hono and Fastify]]; where it runs → [[Deploying Backends Docker PaaS and VPS]]; client profiling → [[Profiling CPU and Memory]].

## Test types and what each one finds

| Type | Load shape | Duration | Finds | When |
|---|---|---|---|---|
| **Smoke** | 1–2 VUs | 1 min | Script bugs, broken auth, test data missing | Every change to the script; every CI run |
| **Average load** | Expected normal rate | 15–30 min | Baseline p95/p99, CPU and DB load at normal traffic | Before launch, after big changes |
| **Peak / load** | Expected peak (launch day, update day) | 15–30 min | Whether peak is safe with headroom | Before launch and big promotions |
| **Stress** | Ramp in steps past peak until errors | 20–40 min | The **knee**: the rate where latency jumps; what breaks first | Once per architecture change |
| **Spike** | 0 → 5–10x in seconds, hold, drop | 5–10 min | Cold starts, autoscaling lag, pool exhaustion, thundering herd on cache | Before a launch post, streamer mention, Roblox game update hitting your API |
| **Soak** | Normal load | 4–12 h (overnight) | Memory leaks, connection/handle leaks, log/disk growth, token expiry, cron jobs colliding, slow DB bloat | Before 1.0, then each major release |
| **Breakpoint** | Ramp slowly until failure | Until it fails | Absolute max for capacity planning | Rarely; never on shared hosting |

### Work out the target rate first

A load test without a target number is a demo. Turn users into requests per second:

Not run — check before use.
```text
peak RPS ≈ (daily active users × requests per user per day × peak factor) / 86,400
```

Example: a desktop utility with 20,000 daily users, each doing a licence check + update check + 3 sync calls = 5 requests/day, peak factor 10 (everyone opens the app after an update notification): `20,000 × 5 × 10 / 86,400 ≈ 12 RPS`. Test at 3x that (≈ 40 RPS) to leave headroom. Most solo-dev backends need tens of RPS, not thousands. See the back-of-envelope section in [[Caching and Scaling Just Enough]].

## Open vs closed workload models

- **Closed model** (`constant-vus`, `ramping-vus`): N virtual users loop as fast as responses allow. If the server slows down, users send fewer requests, so load drops exactly when it should rise. Good for "N concurrent sessions" questions (WebSockets, long user journeys).
- **Open model** (`constant-arrival-rate`, `ramping-arrival-rate`): k6 starts iterations at a fixed rate regardless of response time, adding VUs from a pool. This matches the internet. If k6 runs out of VUs it records **`dropped_iterations`**, which means your target rate wasn't reached: raise `maxVUs` or accept that the server is past its limit.

Use the open model for API endpoints. Always add a threshold on `dropped_iterations`.

## k6 2.x

### Install and run

Not run — check before use.
```powershell
winget install k6 --source winget      # or: choco install k6 / docker run grafana/k6
k6 version
k6 run smoke.ts                        # TypeScript runs directly (no build step) since k6 1.0
k6 run --summary-mode=full load.ts     # 2.0 default is "compact"; --no-summary was removed in 2.0
k6 run -e BASE_URL=https://staging.example.com -e TEST_TOKEN=$env:K6_TEST_TOKEN load.ts
```

k6 2.0 breaking changes worth knowing (from the official release notes): `k6 login` removed (use `k6 cloud login`), `--no-summary` replaced by `--summary-mode=disabled`, the `externally-controlled` executor removed, `k6/experimental/redis` replaced by `k6/x/redis`, the REST API server no longer starts unless you pass `--address`, extensions are auto-resolved by default, and the `browser_web_vital_fid` metric replaced by INP.

### A complete script: scenarios, thresholds, tags, setup

Not run — check before use.
```ts
// load/api.ts — k6 2.x. Run: k6 run -e BASE_URL=https://staging.example.com load/api.ts
import http from "k6/http";
import { check, group, sleep } from "k6";
import { Trend, Counter } from "k6/metrics";
import { randomItem } from "https://jslib.k6.io/k6-utils/1.4.0/index.js";

const BASE = __ENV.BASE_URL ?? "http://localhost:5099";
const PROFILE = __ENV.PROFILE ?? "load"; // smoke | load | stress | spike | soak

// Custom metrics
const licenceCheck = new Trend("licence_check_ms", true);
const syncConflicts = new Counter("sync_conflicts");

const profiles = {
  smoke:  { executor: "constant-vus", vus: 1, duration: "1m" },
  load:   { executor: "constant-arrival-rate", rate: 40, timeUnit: "1s", duration: "20m", preAllocatedVUs: 20, maxVUs: 200 },
  stress: { executor: "ramping-arrival-rate", startRate: 10, timeUnit: "1s", preAllocatedVUs: 50, maxVUs: 500,
            stages: [ { target: 40, duration: "5m" }, { target: 80, duration: "5m" }, { target: 160, duration: "5m" }, { target: 0, duration: "2m" } ] },
  spike:  { executor: "ramping-arrival-rate", startRate: 5, timeUnit: "1s", preAllocatedVUs: 50, maxVUs: 600,
            stages: [ { target: 5, duration: "1m" }, { target: 300, duration: "15s" }, { target: 300, duration: "3m" }, { target: 5, duration: "30s" } ] },
  soak:   { executor: "constant-arrival-rate", rate: 15, timeUnit: "1s", duration: "8h", preAllocatedVUs: 20, maxVUs: 100 },
};

export const options = {
  scenarios: {
    api: { ...profiles[PROFILE], exec: "userJourney", tags: { profile: PROFILE } },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],                                   // < 1% errors
    http_req_duration: ["p(95)<300", "p(99)<800"],                    // whole run
    "http_req_duration{endpoint:licence}": ["p(95)<150"],             // per-endpoint gate
    "http_req_duration{endpoint:sync}": [{ threshold: "p(95)<500", abortOnFail: true, delayAbortEval: "1m" }],
    checks: ["rate>0.99"],
    dropped_iterations: ["count==0"],                                 // target rate was reached
    licence_check_ms: ["p(99)<300"],
  },
  discardResponseBodies: false,
  insecureSkipTLSVerify: false,
};

// Runs once; result passed to every iteration
export function setup() {
  const res = http.post(`${BASE}/test-support/tokens`, JSON.stringify({ count: 50 }), {
    headers: { "Content-Type": "application/json", "X-Test-Key": __ENV.TEST_SUPPORT_KEY ?? "" },
  });
  check(res, { "got test tokens": (r) => r.status === 200 });
  return { tokens: res.json("tokens") as string[] };
}

export function userJourney(data: { tokens: string[] }) {
  const auth = { headers: { Authorization: `Bearer ${randomItem(data.tokens)}`, "Content-Type": "application/json" } };

  group("licence check", () => {
    const r = http.get(`${BASE}/api/v1/licence/status`, { ...auth, tags: { endpoint: "licence" } });
    licenceCheck.add(r.timings.duration);
    check(r, { "licence 200": (x) => x.status === 200, "has plan": (x) => !!x.json("plan") });
  });

  group("sync push", () => {
    const body = JSON.stringify({ deviceId: `k6-${__VU}`, items: [{ id: `p-${__ITER % 20}`, rev: __ITER, name: "Raid build" }] });
    const r = http.post(`${BASE}/api/v1/sync`, body, { ...auth, tags: { endpoint: "sync" } });
    if (r.status === 409) syncConflicts.add(1);
    check(r, { "sync ok or conflict": (x) => x.status === 200 || x.status === 409 });
  });

  // Think time only matters for closed models; harmless here
  sleep(Math.random() * 0.5);
}

// Machine-readable summary for CI artifacts (2.x also has JSON summary output)
export function handleSummary(data: unknown) {
  return { "load-summary.json": JSON.stringify(data, null, 2) };
}
```

Notes on the script:

- **`tags: { endpoint: ... }`** gives you per-endpoint thresholds. Without it, k6 groups by URL, and URLs with IDs (`/users/123`) explode into thousands of series. Use the `name` tag (`tags: { name: "GET /users/:id" }`) for that case.
- **`setup()`** fetches test tokens from a **test-support endpoint that only exists in staging** (guarded by environment and a key). Never log in through your real auth flow 50,000 times; you'll test your password hasher (by design slow, see [[Auth Protocols OAuth OIDC JWT and Passkeys]]) instead of your API.
- **`abortOnFail`** stops a doomed run early (with `delayAbortEval` so warm-up doesn't trip it).
- `checks` don't fail the run by themselves; only thresholds do. The `checks: ["rate>0.99"]` threshold turns them into a gate.

### WebSockets / realtime

For SignalR or raw WebSockets, use `k6/experimental/websockets` (**unverified** whether it moved to a stable `k6/websockets` path in 2.x). Use a closed model (`constant-vus` = concurrent connections) and measure message round-trip with a custom `Trend`. SignalR's negotiate step must be done by hand or via the JSON protocol; it's often simpler to test your SignalR hub with a C# NBomber scenario or a small console app.

## NBomber 6 (C#)

Use it when you want load tests in the same language and repo as an ASP.NET Core API, or to drive non-HTTP protocols with your own C# client. **Licence:** NBomber's licence agreement (v3.0, effective 2025-09-01, seen on the NuGet 6.3.0 licence page) says personal use (hobby, learning, tutorials) is free, and use "by, for, or on behalf of an organization" needs a Commercial Subscription. Whether a sole trader selling software counts as an organisation is **unverified**: read the current agreement on nbomber.com before using it for a paid product, or use k6.

Not run — check before use.
```csharp
// tests/LoadTests/Program.cs
// dotnet add package NBomber            (6.7.1 seen on NuGet, 2026-11)
// dotnet add package NBomber.Http       (Http.CreateRequest / Http.Send helpers)
using NBomber.CSharp;
using NBomber.Http.CSharp;

var baseUrl = Environment.GetEnvironmentVariable("BASE_URL") ?? "http://localhost:5099";
var token = Environment.GetEnvironmentVariable("TEST_TOKEN") ?? throw new InvalidOperationException("TEST_TOKEN missing");
using var httpClient = new HttpClient { BaseAddress = new Uri(baseUrl), Timeout = TimeSpan.FromSeconds(10) };

var licence = Scenario.Create("licence_status", async context =>
{
    var request = Http.CreateRequest("GET", "/api/v1/licence/status")
        .WithHeader("Authorization", $"Bearer {token}")
        .WithHeader("Accept", "application/json");

    var response = await Http.Send(httpClient, request);
    return response;            // NBomber records OK/fail, latency and bytes
})
.WithWarmUpDuration(TimeSpan.FromSeconds(15))
.WithLoadSimulations(
    // open model: inject 40 new requests per second for 10 minutes
    Simulation.Inject(rate: 40, interval: TimeSpan.FromSeconds(1), during: TimeSpan.FromMinutes(10))
);

var result = NBomberRunner
    .RegisterScenarios(licence)
    .WithReportFormats(ReportFormat.Html, ReportFormat.Md)
    .WithReportFolder("load-reports")
    .Run();

// Gate: exit non-zero so CI fails (API names unverified for 6.x)
var stats = result.ScenarioStats.Get("licence_status");
var failPct = stats.Fail.Request.Percent;
var p95 = stats.Ok.Latency.Percent95;
Console.WriteLine($"fail%={failPct} p95={p95}ms");
return failPct < 1 && p95 < 150 ? 0 : 1;
```

NBomber simulations: `Inject` (open, rate per interval), `RampingInject`, `KeepConstant` (closed, N copies), `RampingConstant`, `IterationsForConstant`. Newer versions also have a `WithThresholds(...)` API (**unverified** exact signature).

## Running safely

| Rule | Why |
|---|---|
| **Staging only**, same instance size and DB tier as production | Results transfer; production users don't suffer |
| Production-like **data volume** (seed 100k rows, not 10) | Slow queries only appear with real table sizes ([[Schema Design Indexes and Migrations]]) |
| **Stub third parties** (Stripe/Paddle, email, Claude API, Roblox Open Cloud, push) at the HTTP boundary in staging | You'd be load-testing someone else, breaking their terms and paying for it |
| Separate API keys/tenants for test traffic; delete after | No test data leaking into analytics or invoices |
| Check your host's terms (some PaaS and CDNs treat heavy traffic as abuse or bill bandwidth) | Surprise bills or a suspended account |
| Turn off or allow-list your own WAF / rate limiter **for the test source only**, or test it on purpose | Otherwise you measure your 429s |
| Run the load generator **outside** the box under test | A generator on the same VPS steals CPU and invalidates results |
| Have a kill switch: `Ctrl+C`, `abortOnFail`, and a scale-to-zero command | Spikes can run up autoscaling costs fast |
| Never test endpoints you don't own, even "just a little" | That's a denial-of-service attack legally |

Rate limiters: test them separately with a small script that expects `429` after N requests ([[API Security Hardening Checklist]]).

## What to watch during the run

The load tool only sees the outside. Watch the inside at the same time ([[Observability Logs Metrics Traces and Uptime]]):

| Signal | Tool | Bad sign |
|---|---|---|
| API CPU, memory, GC | `dotnet-counters monitor -n MyApi` or host metrics | CPU > 80% sustained; working set climbing in soak |
| Thread pool | `dotnet-counters` (`threadpool-queue-length`) | Queue length growing = sync-over-async or blocking calls ([[Concurrency Models - .NET, TypeScript, Python and Luau]]) |
| DB connections | `pg_stat_activity` count; Npgsql pool metrics | At pool max, requests waiting |
| Slow queries | `pg_stat_statements`, EF Core logging | One query dominating total time |
| Disk | `df -h`, log folder size | Logs growing 1 GB/hour in soak |
| Errors | Structured logs grouped by exception | New exception types appearing after hours |

## Reading results

Not run — check before use.
```text
  █ THRESHOLDS
    http_req_duration ✓ 'p(95)<300' p(95)=212ms   ✓ 'p(99)<800' p(99)=640ms
    http_req_failed   ✓ 'rate<0.01' rate=0.20%
    dropped_iterations ✗ 'count==0' count=1834
  █ TOTAL RESULTS
    iterations.....: 46166  38.4/s
    vus_max........: 200
```

How to read that: latency and errors look fine, but **1,834 iterations were dropped** and the achieved rate was 38.4/s against a target of 40/s. k6 hit `maxVUs: 200`, meaning responses got slow enough that 200 concurrent requests weren't enough. The server is at its limit; the nice p95 is from the requests that did get through.

Rules of thumb:

- Judge by **p95 and p99**, never the average. Averages hide the users who rage-quit.
- Look for the **knee** in the stress run: the rate where p95 goes from flat to steep. Your safe capacity is about 70% of the knee.
- **Errors at the start only** → cold start, JIT, empty caches. Add warm-up or pre-warm on deploy.
- **Latency rising steadily over a soak at constant rate** → leak, growing table without an index, or cache that never evicts.
- **Sawtooth memory** in soak is normal GC; a **rising floor** is a leak. Take two dumps hours apart and compare ([[Bug Triage Repro and Crash Dumps]], [[Profiling CPU and Memory]]).
- Compare runs only with the same script, data size, instance size and region. Save every summary JSON with the git SHA.

## CI

Run the **smoke** profile on every merge to main against staging (a 1-minute gate). Run **load** nightly or on demand, and **soak** manually before releases.

Not run — check before use.
```yaml
# .github/workflows/load-test.yml
name: load-test
on:
  workflow_dispatch:
    inputs:
      profile:
        description: "smoke | load | stress | spike | soak"
        default: "smoke"
  push:
    branches: [main]
concurrency: { group: load-test-staging, cancel-in-progress: false }   # never two runs at once
jobs:
  k6:
    runs-on: ubuntu-latest
    timeout-minutes: 600
    environment: staging          # holds BASE_URL and secrets; add a manual approval rule
    steps:
      - uses: actions/checkout@v7
      - uses: grafana/setup-k6-action@v1
      - name: Wait for staging deploy health
        run: curl --fail --retry 10 --retry-delay 10 "${{ vars.STAGING_URL }}/health"
      - name: Run k6
        env:
          BASE_URL: ${{ vars.STAGING_URL }}
          TEST_SUPPORT_KEY: ${{ secrets.TEST_SUPPORT_KEY }}
          PROFILE: ${{ inputs.profile || 'smoke' }}
        run: k6 run --summary-mode=full load/api.ts      # exits 99 if a threshold fails
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: k6-summary-${{ github.sha }}
          path: load-summary.json
```

GitHub-hosted runners are fine for tens to a few hundred RPS. Beyond that, the runner's CPU becomes the bottleneck: check k6's own CPU usage; above ~80% the numbers are lies. Then use a bigger runner, k6 Operator on Kubernetes, or Grafana Cloud k6 (paid, **changes fast**).

## Results an AI agent (or a reviewer) can check

A load test reported as "it handled the load fine" is not evidence. Save a machine-readable summary per run and commit the important ones next to the script:

Not run — check before use.
```js
// add to the k6 script: writes a JSON summary and keeps the normal console output
import { textSummary } from "https://jslib.k6.io/k6-summary/0.1.0/index.js";

export function handleSummary(data) {
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  return {
    [`results/${stamp}-summary.json`]: JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: " ", enableColors: false }),
  };
}
```

A report that counts as evidence states: the git SHA of the system under test, the environment and its size (instance type, DB tier), the scenario (executor, rate, duration), threshold results (pass/fail per threshold), p95/p99 latency, error rate, `dropped_iterations`, and the server-side numbers from the same window (CPU, memory, DB connections). k6's `jslib` summary helper URL and version above are as last read (**unverified**; k6 2.x may ship an equivalent built in).

## Other tools worth knowing

| Tool | When | Licence / cost (as last read, **unverified**) |
|---|---|---|
| k6 2.x | Default for HTTP, WebSocket and gRPC APIs | AGPL-3.0 binary, free to run |
| NBomber 6 | C# teams, custom protocols in .NET | Personal use free; organisations pay |
| Locust | Python teams; scenarios as Python classes; web UI | MIT |
| Artillery | YAML scenarios, Node ecosystem, Playwright-based browser load | MPL-2.0 core |
| `oha` / `hey` / `bombardier` | One-line "how fast is this endpoint" checks | Open source |
| Gatling | JVM teams | Open-source core |

Versions checked 2026-12-01: k6 v2.4.0 was the latest GitHub release; NBomber's newest NuGet entry was a 6.8.0 beta, so pin the newest **stable** 6.x for real use.

## What can't be load-tested directly

- **Roblox game servers.** You can't spin up thousands of real Roblox clients. Test your own HTTP backend the game calls, respecting Roblox's per-server `HttpService` limit, and measure server-side script cost with the MicroProfiler in multi-client Studio tests ([[Benchmarks and Performance Tests]]).
- **Discord's gateway.** Don't open thousands of gateway connections to Discord. Load-test your interactions endpoint or your command-processing workers with signed test payloads (the worked example above), and your database directly.
- **Third-party APIs** (payments, AI models, email). Replace them with a stub server that has realistic latency (for example 200–800 ms) and failure rates, so your timeouts, retries and queues get exercised.

## Decision guide

| If… | Then… |
|---|---|
| Any HTTP API, mixed stack | k6 with TypeScript scripts |
| You want C# only and it's personal/learning | NBomber 6 |
| Paid product and you'd use NBomber | Read the licence; buy it or use k6 |
| WebSocket/SignalR concurrency question | Closed model (`constant-vus`); k6 websockets or an NBomber scenario with the SignalR client |
| Launch next week, never tested | Smoke today, peak load tomorrow, one overnight soak |
| Latency fine but `dropped_iterations` > 0 | You're past capacity; raise `maxVUs` once to confirm, then fix the server |
| Soak shows rising memory | Dumps hours apart, compare heap; check caches without size limits and event handlers never removed |
| p99 spikes every N minutes | Look for cron jobs, GC (Gen2), autovacuum, log rotation at that interval |

## Checklist

- [ ] Target RPS written down with the maths
- [ ] Staging matches production size; data seeded to production volume
- [ ] Third-party calls stubbed in staging
- [ ] Test-support token endpoint exists only in staging, guarded by key
- [ ] Thresholds for errors, p95, p99, per-endpoint and `dropped_iterations`
- [ ] Smoke profile runs in CI after each staging deploy
- [ ] Peak load and spike run before launch; soak (≥ 4 h) before 1.0
- [ ] Server-side metrics recorded during the run, not just k6 output
- [ ] Summary JSON saved with git SHA for comparison
- [ ] Rate limiter tested separately

- [ ] Each run saves a JSON summary with git SHA and environment size
- [ ] Spike scenario for any synchronised event (game events, cron jobs, push notifications)
- [ ] Third-party dependencies replaced by stubs with realistic latency and failures

### What great looks like

- Target rates are derived from real or estimated traffic, written down, and tested at about 3×.
- Every threshold is a pass/fail gate; results are saved and compared release to release.
- A soak run of several hours precedes launches and big infrastructure changes.
- Known limits (the knee) are written down with the resource that ran out first.

## Quick reference

| k6 | Meaning |
|---|---|
| `http_req_duration` | Full request time (excludes DNS/connect only if reused) |
| `http_req_waiting` | Time to first byte: server think time |
| `http_req_failed` | Rate of non-2xx/3xx (configurable with `http.setResponseCallback`) |
| `iterations` / `dropped_iterations` | Completed / not started because no VU was free |
| `vus`, `vus_max` | Current / max allocated virtual users |
| `p(95)<300` | 95th percentile under 300 ms |
| Exit code 99 | Threshold failed |
| Exit code 97 | (Cloud runs, 2.0+) aborted for a non-threshold reason |
| `--summary-mode=full` | Per-group/scenario breakdown |

## Worked example

**Target: the HTTP interactions endpoint of a Discord bot.** The bot uses Discord's outgoing-webhook style ("Interactions Endpoint URL"): Discord POSTs each slash command to `/interactions`, the server must verify the Ed25519 signature and **answer within 3 seconds** (or send a deferred response and follow up), and the bot sits in a few hundred servers. The scary moment is a spike: a big server announces an event and 2,000 people run `/rank` in a minute.

**Step 1 — the target.** Normal: ~2 RPS. Announcement spike: 2,000 commands in ~60 s ≈ 35 RPS, with bursts higher. Test at 3× the spike (≈ 100 RPS) for headroom. Gate on **p99 < 1,500 ms** (half the 3-second deadline, because Discord's own network time counts too) and **0% 5xx**.

**Step 2 — staging must not need Discord.** You can't make Discord send load, and you mustn't call Discord's API thousands of times. So, in the **staging build only**:
- signature verification accepts a test key pair (the private test key lives in a CI secret; the real Discord public key isn't involved),
- outbound calls (follow-up messages, role changes) go to a stub that records them,
- the leaderboard database is seeded with production-like volume (say 500,000 member rows across 300 guilds).

**Step 3 — the k6 script.** k6 has no built-in Ed25519 signing, so `setup()` asks a staging-only helper to pre-sign a pool of payloads (timestamp + body), and VUs replay them. That keeps signature *verification* on the server in the measured path, which is the CPU cost that matters.

Not run — check before use.
```ts
// load/interactions.ts — k6 2.x. Run: k6 run -e BASE_URL=https://staging.bot.example -e PROFILE=spike load/interactions.ts
import http from "k6/http";
import { check } from "k6";
import { Counter } from "k6/metrics";

const BASE = __ENV.BASE_URL ?? "http://localhost:8787";
const PROFILE = __ENV.PROFILE ?? "smoke";
const deferred = new Counter("deferred_responses");

const profiles = {
  smoke: { executor: "constant-vus", vus: 1, duration: "1m" },
  spike: { executor: "ramping-arrival-rate", startRate: 2, timeUnit: "1s", preAllocatedVUs: 50, maxVUs: 400,
           stages: [ { target: 2, duration: "1m" }, { target: 100, duration: "10s" }, { target: 100, duration: "3m" }, { target: 2, duration: "1m" } ] },
  soak:  { executor: "constant-arrival-rate", rate: 5, timeUnit: "1s", duration: "6h", preAllocatedVUs: 10, maxVUs: 50 },
};

export const options = {
  scenarios: { interactions: { ...profiles[PROFILE], exec: "command" } },
  thresholds: {
    "http_req_duration{cmd:rank}": ["p(95)<800", "p(99)<1500"],
    http_req_failed: ["rate<0.001"],
    dropped_iterations: ["count==0"],
    checks: ["rate>0.999"],
  },
};

type Signed = { body: string; ts: string; sig: string };

export function setup(): { pool: Signed[] } {
  // staging-only helper: returns 500 pre-signed /rank and /help interactions for random guilds and users
  const r = http.post(`${BASE}/test-support/signed-interactions`, JSON.stringify({ count: 500 }), {
    headers: { "Content-Type": "application/json", "X-Test-Key": __ENV.TEST_SUPPORT_KEY ?? "" },
  });
  check(r, { "pool ok": (x) => x.status === 200 });
  return { pool: r.json("items") as Signed[] };
}

export function command(data: { pool: Signed[] }) {
  const item = data.pool[(__VU * 7919 + __ITER) % data.pool.length];
  const r = http.post(`${BASE}/interactions`, item.body, {
    headers: {
      "Content-Type": "application/json",
      "X-Signature-Ed25519": item.sig,
      "X-Signature-Timestamp": item.ts,
    },
    tags: { cmd: JSON.parse(item.body).data?.name ?? "unknown" },
  });
  const type = r.status === 200 ? (r.json("type") as number) : -1;
  if (type === 5) deferred.add(1);            // DEFERRED_CHANNEL_MESSAGE_WITH_SOURCE
  check(r, { "answered (4 = message, 5 = deferred)": () => type === 4 || type === 5 });
}
```

Discord interaction response types (4 = channel message, 5 = deferred) and the `X-Signature-*` header names are from Discord's interactions docs as last read (**unverified** for 2026; check before relying on them). Replaying a signed payload works only if the staging server's timestamp-freshness check is relaxed for the test key — make that relaxation part of the staging-only test mode, never the real verifier.

**Step 4 — run in order, watching the inside.** Smoke (1 min) → spike (6 min) while `dotnet-counters` / Node's event-loop lag and Postgres `pg_stat_activity` are on screen → one overnight soak at 5 RPS.

**Step 5 — typical findings and fixes for this shape of service:**

| Symptom in the run | Likely cause | Fix |
|---|---|---|
| p99 jumps from 300 ms to 4 s at ~60 RPS; `dropped_iterations` > 0 | `/rank` computes the rank with `COUNT(*) WHERE score > x` on 500k rows | Index on `(guild_id, score)`, or cache ranks per guild for 30 s |
| Many `deferred_responses` during the spike | The handler already defers when work > 1 s — good — but follow-ups pile up | Queue follow-ups; rate-limit outbound calls to respect Discord's limits (stubbed here, but measure the queue length) |
| Memory floor rising across the 6 h soak | Per-guild cache with no size limit or TTL | `MemoryCache` with size limits / LRU ([[Caching and Scaling Just Enough]]) |
| 401s for a few % of requests | Clock skew between k6 timestamps and server freshness window | Pre-sign with server time; keep the relaxation scoped to the test key |

**Step 6 — keep the smoke profile in CI** after each staging deploy, and rerun the spike before any feature that adds work to a slash command. The same script shape works for a Roblox game's HTTP backend (leaderboards, cross-server trading): replace the signature headers with your shared-secret header and test what a game update's player rush does.

### Second worked example: the HTTP backend behind a Roblox game

**Target:** a Roblox simulator calls its own API for a cross-server trading board and global events: `GET /board` every 30 s per server, `POST /listing` when a player lists an item, `POST /events/claim` at event start. Roblox allows a limited number of `HttpService` requests per game server per minute (500/min as last read, **unverified** for 2026-12), so the game batches and caches. The question: with 2,000 concurrent servers at a weekend peak, does the API hold, and what happens at the event-start spike when every server claims at once?

**Work out the rates:**

| Traffic | Per server | × 2,000 servers | Per second |
|---|---|---|---|
| Board polling | 2/min | 4,000/min | ≈ 67 RPS |
| Listings | ~3/min (busy servers) | 6,000/min | 100 RPS |
| Event claim burst | 1 batched call per server within 10 s of the event | 2,000 in 10 s | 200 RPS for 10 s |

**Script (shape):**

Not run — check before use.
```js
// load/roblox-backend.js — k6 2.x, run against staging only
import http from "k6/http";
import { check } from "k6";

const BASE = __ENV.BASE_URL;                       // staging URL
const KEY = __ENV.STAGING_GAME_KEY;                // staging-only shared secret the game server sends

export const options = {
  scenarios: {
    board: {
      executor: "constant-arrival-rate", rate: 67, timeUnit: "1s",
      duration: "20m", preAllocatedVUs: 50, maxVUs: 300, exec: "board",
    },
    listings: {
      executor: "constant-arrival-rate", rate: 100, timeUnit: "1s",
      duration: "20m", preAllocatedVUs: 80, maxVUs: 400, exec: "listing",
    },
    eventSpike: {
      executor: "ramping-arrival-rate", startRate: 0, timeUnit: "1s",
      preAllocatedVUs: 100, maxVUs: 800, exec: "claim", startTime: "10m",
      stages: [ { target: 200, duration: "2s" }, { target: 200, duration: "10s" }, { target: 0, duration: "5s" } ],
    },
  },
  thresholds: {
    "http_req_failed": ["rate<0.01"],
    "http_req_duration{scenario:board}": ["p(95)<250"],
    "http_req_duration{scenario:listings}": ["p(95)<400"],
    "http_req_duration{scenario:eventSpike}": ["p(99)<1500"],
    "dropped_iterations": ["count==0"],
  },
};

const headers = { "Content-Type": "application/json", "X-Game-Key": KEY };
const serverId = () => `srv-${Math.floor(Math.random() * 2000)}`;

export function board() {
  const r = http.get(`${BASE}/board?server=${serverId()}`, { headers, tags: { name: "board" } });
  check(r, { "board 200": (x) => x.status === 200 });
}

export function listing() {
  const body = JSON.stringify({ server: serverId(), item: "pet_123", price: 250, userId: 1000 + Math.floor(Math.random() * 1e6) });
  const r = http.post(`${BASE}/listing`, body, { headers, tags: { name: "listing" } });
  check(r, { "listing 201 or 409": (x) => x.status === 201 || x.status === 409 });
}

export function claim() {
  const body = JSON.stringify({ server: serverId(), event: "weekend-2026-12-05", players: 12 });
  const r = http.post(`${BASE}/events/claim`, body, { headers, tags: { name: "claim" } });
  check(r, { "claim 200": (x) => x.status === 200 });
}
```

**What to look for:** the event spike is the risk. If `p(99)` blows past 1.5 s or errors appear, the fix is usually on the game side as much as the API: add jitter so servers claim over 30 s instead of the same second (`task.wait(math.random() * 30)` before the call), cache the board for longer, and make the claim idempotent per server and event so retries are safe. Re-run after each change and keep the JSON summaries for comparison. The staging key is a throwaway value for staging; production keys never go into load scripts.

## Pitfalls

| Mistake | Fix |
|---|---|
| Using only `vus` + `duration` for an API | Arrival-rate executors; add a `dropped_iterations` threshold |
| Load generator on the same machine | Separate machine or CI runner |
| Testing production "late at night" | Staging; production only with a planned, tiny smoke and a rollback |
| Every request logs in | Pre-made tokens in `setup()` |
| Cache always hit because every VU asks for the same ID | Randomise IDs over a realistic spread |
| URL-per-ID metric explosion | `tags: { name: "GET /items/:id" }` |
| Soak test of 20 minutes | Leaks need hours; run overnight |
| Fixing the load test until it passes | Thresholds come from the target maths, not from what the run happened to show |
| Hammering Stripe, email or LLM APIs | Stub at the boundary; their sandboxes have rate limits and terms |
| Load-testing a platform you don't own (Discord, Roblox) to "see what happens" | Test your own endpoint with stubbed platform calls; respect their rate limits in code |

- **Load-testing through someone else's platform** (Discord gateway, Roblox servers, payment APIs). Fix: test your own endpoints with stubs for third parties.
- **No saved summary.** Next month nobody knows whether p95 got worse. Fix: `handleSummary` JSON per run with the git SHA.
- **Synchronised clients.** Every game server or app instance retrying on the same second creates spikes you made yourself. Fix: jitter, and a spike scenario that proves it helped.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Using `vus` + `duration` with `sleep(1)` as "100 RPS" | Arrival-rate executors with explicit rates |
| No thresholds, just eyeballing the summary | Thresholds that fail the run (exit code 99) |
| Pointing the script at production or a real third-party API | Staging and stubs only |
| Reporting averages | p95/p99 plus error rate and `dropped_iterations` |
| Running the load generator on the same machine as the server | Separate machines, or the numbers measure contention |

## FAQ

**How many requests per second does my backend need to handle?** Work it out: daily users × requests per user × peak factor ÷ 86,400, then test at about 3× that. Most indie backends need tens of RPS.

**k6 or NBomber?** k6 for almost everyone (free to run, any stack). NBomber 6 only if you want C# and your use fits its licence — organisational use needs a paid subscription.

**Why use arrival-rate executors?** With looping VUs, a slow server receives fewer requests and hides its own problem. Arrival rate keeps the pressure constant and reports `dropped_iterations` when it can't.

**Can I load test production?** No. Use staging at production size with production-like data; at most a tiny planned smoke on production with a rollback ready.

**How do I load test a webhook that needs a signature (Discord, Stripe, GitHub)?** Use a staging-only test key and pre-signed payloads, as in the worked example; never weaken the real verifier.

**How long should a soak run?** At least 4 hours, ideally overnight (8–12 h). Leaks and bloat don't show in 20 minutes.

**What do I watch besides k6 output?** Server CPU, memory/GC, thread pool or event-loop lag, DB connections and slow queries, disk/log growth.

**Can GitHub-hosted runners generate enough load?** For tens to a few hundred RPS, yes. If k6's own CPU passes ~80%, use a bigger machine.

**How do I load-test the backend of a Roblox game?** Model per-server request rates × concurrent servers, respect Roblox's per-server HttpService budget in the game, and test your own API on staging with k6, including the "every server at once" spike.

**What should a load-test report contain?** Git SHA, environment size, scenario, threshold pass/fail, p95/p99, error rate, dropped iterations and server-side resource graphs from the same window.

**Locust or k6?** k6 by default; Locust if your team writes Python and wants scenarios as Python code.

## Unverified / changes fast

- k6 newest line 2.4.x (docs label "latest"); 2.0 GA 2026-05-12. Websockets module path in 2.x. `k6-utils` jslib version in the import URL.
- `grafana/setup-k6-action@v1` and `grafana/run-k6-action@v1` current majors.
- NBomber 6.7.1 on NuGet; licence terms for sole traders; `ScenarioStats` property names and `WithThresholds` signature in 6.x; a licence agreement 4.0 PDF exists on nbomber.com, so terms may have changed again.
- Grafana Cloud k6 pricing and free tier.
- GitHub Actions versions in the YAML.
- Discord interactions details used in the worked example (3-second deadline, response types 4/5, `X-Signature-*` headers); the script was not run on 2026-11-28.

- k6 v2.4.0 latest release on 2026-12-01; NBomber newest stable 6.x (only a 6.8.0 beta was the newest NuGet entry that day); Roblox HttpService per-server limit; k6 `jslib` summary helper URL.

## Real-world references

- [[Template - Discord Bot]] — bot template the worked example's endpoint would live in.
- [[Template - ASP.NET Core API]] — API template with health checks to point k6 at.
- [[Performance Budgets and Measurement Recipes]] and [[Numbers Every Developer Should Know]] — targets and orders of magnitude.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — capacity and thundering-herd incidents.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — rate limiting and cache designs the fixes rely on.
- k6 docs — https://grafana.com/docs/k6/latest/
- Discord interactions docs — https://discord.com/developers/docs/interactions/receiving-and-responding

## Sources

- https://grafana.com/blog/k6-2-0-release/ — k6 2.0 features: `k6 x` agent/MCP commands, `expect()` assertions, JSON summary, OpenTelemetry output (checked 2026-11)
- https://grafana.com/docs/k6/latest/release-notes/v2.0.0.md — 2.0 breaking changes, summary-mode default `compact`, exit code 97 (checked 2026-11)
- https://grafana.com/docs/k6/latest/release-notes/v2.4.0.md — 2.4.x seen as latest (via search, 2026-11)
- https://grafana.com/docs/k6/latest/using-k6/scenarios/ — executors, arrival-rate model (from knowledge)
- https://www.nuget.org/packages/NBomber — 6.7.1 listed (checked 2026-11)
- https://feed.nuget.org/packages/NBomber/6.3.0/License — personal vs organisational use terms, v3.0 effective 2025-09-01 (via search, 2026-11)
- https://nbomber.com — pricing per company, academic use free (via search, 2026-11)

- https://api.github.com/repos/grafana/k6/releases/latest — v2.4.0 (checked 2026-12-01)
- https://api.nuget.org/v3-flatcontainer/nbomber/index.json — newest entry 6.8.0-beta.3 (checked 2026-12-01)
- https://grafana.com/docs/k6/latest/results-output/end-of-test/custom-summary/ — `handleSummary` (from memory, not re-fetched 2026-12-01)
- https://create.roblox.com/docs/reference/engine/classes/HttpService — request limits (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Benchmarks and Performance Tests]] · [[Solo Developer Testing Strategy]]
- [[Caching and Scaling Just Enough]] · [[Observability Logs Metrics Traces and Uptime]] · [[Deploying Backends Docker PaaS and VPS]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[Licence Server and Activation Backend]] · [[API Security Hardening Checklist]]
- [[Integration Tests with SQLite and Testcontainers]] · [[Contract Testing Between App and Your Own API]]

- [[Client-Server Architecture and Remote Security]] · [[Discord Bot Architecture and Scaling]] · [[Performance Budgets and Measurement Recipes]]
