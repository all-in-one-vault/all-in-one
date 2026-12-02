---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, resilience, fault-injection, chaos, polly, toxiproxy, msw, retries, timeouts, offline]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How to prove an app survives slow networks, timeouts, 5xx and 429 responses, dropped connections, offline mode, disk-full and crashes mid-write: a fault catalogue, what to assert (timeouts, safe retries with jitter, idempotency keys, circuit breakers, fallbacks, crash-consistent saves), and the tools per layer (Polly 8.9 chaos strategies, Toxiproxy 2.13, MSW 3, WireMock.Net, Playwright offline and route aborts, OS network shapers), with tested .NET and TypeScript examples and a Roblox DataStore fault wrapper."
use-when: ["testing what an app does when its API, database or network is slow or failing", "adding retries, timeouts or circuit breakers and proving they work", "checking an app's offline mode or a game's DataStore error handling", "making sure a crash or power cut mid-save cannot corrupt user data", "reviewing AI-written retry code that may retry non-idempotent requests or retry forever"]
stack: [csharp, dotnet, polly, xunit, toxiproxy, testcontainers, typescript, vitest, msw, playwright, luau, roblox]
level: intermediate
verified: 2026-12-01
---

# Fault Injection and Resilience Testing

Happy-path tests prove an app works when everything around it works. Users meet the other cases: hotel Wi-Fi that drops every 30 seconds, an API that answers in 20 seconds, a payment provider returning 503, a Roblox DataStore throttling during a server shutdown, a laptop that loses power while saving. Fault injection means causing those failures on purpose, in tests, and asserting the app does the right thing: it times out, retries only what is safe, does not double-charge, shows a useful message, keeps data intact and recovers by itself.

> [!summary] TL;DR
> - **Inject at the cheapest layer that reproduces the fault:** a fake `HttpMessageHandler` / MSW handler for unit tests; **Polly 8.9.1 chaos strategies** (`AddChaosFault`, `AddChaosLatency`, `AddChaosOutcome`, `AddChaosBehavior`) inside .NET pipelines; **Toxiproxy 2.13.0** between your app and a real database or service in integration tests; Playwright `setOffline` / `route.abort` for web UI; OS shapers (Clumsy on Windows, `tc netem` on Linux, Network Link Conditioner on Apple, emulator throttling on Android) for manual checks.
> - **Assert behaviour, not just "didn't crash":** every call has a timeout; retries use exponential backoff with jitter and a cap; only **idempotent** operations retry, or requests carry an **idempotency key**; 429 honours `Retry-After`; circuit breaker opens and recovers; UI shows a clear state; no data loss or duplication.
> - **Crash consistency:** kill the process mid-save in a test loop and verify the file is either old or new, never half-written (write temp → flush → atomic rename).
> - **At-least-once delivery means duplicates:** webhook handlers, queue consumers and Roblox `ProcessReceipt` must be idempotent; test by delivering the same event twice.
> - Use **deterministic** faults in CI (fail the 1st and 2nd call, succeed the 3rd) and **random** low-rate chaos only in staging or soak runs.

## Use this note when

- Your app calls an API, database, payment provider, AI model or game service and you want to know what happens when it misbehaves.
- You are adding Polly, retries, timeouts or offline support and need tests that prove it.
- You ship a game or bot with persistent data and want to rule out data loss on errors and shutdowns.
- **Read instead:** designing the resilience code itself (Result types, Polly pipeline design, user-facing errors) → [[Error Handling Result Types and Resilience]]; sync and offline architecture → [[Offline-first and Sync]]; load, spike and soak → [[Load and Soak Testing for Backends]]; fakes and seams in general → [[Test Doubles Mocking and OS Seams]]; Roblox persistence patterns → [[DataStores, Session Locking and ProfileStore]].

## 1. Fault catalogue

| Fault | Real cause | What good behaviour looks like | How to inject |
|---|---|---|---|
| High latency | Mobile network, overloaded server | Timeout fires; UI shows progress then a retry option | Fake handler delay, Polly `AddChaosLatency`, Toxiproxy `latency` |
| Timeout / hang | Dead connection, server stuck | Request cancelled at the deadline; no thread or socket leak | Handler that never completes; MSW `delay("infinite")`; Toxiproxy `timeout` |
| Connection refused / reset | Server down, deploy restart | Retry with backoff; then circuit opens | Handler throws `HttpRequestException`; Toxiproxy `reset_peer`; stop the container |
| HTTP 500/502/503/504 | Server bugs, deploys, upstream outages | Retry idempotent calls; surface error after N tries | Fake response; Polly `AddChaosOutcome` |
| HTTP 429 with `Retry-After` | Rate limit | Wait at least `Retry-After`; do not hammer | Fake response with header |
| Malformed / truncated body | Proxy errors, partial reads | Parse error handled; no crash; logged with context | Fake body; Toxiproxy `limit_data` |
| DNS failure | Captive portal, outage | Clear "no connection" state | Unresolvable host in config; OS offline |
| TLS failure / wrong clock | Corporate proxies, skewed clocks | Clear message; never disable validation | Self-signed test server; skewed clock in tests |
| Offline | Plane mode, tunnel | Queue writes (outbox), read cache, sync later | Playwright `setOffline`; OS airplane mode |
| Bandwidth limit | Slow uplink | Large uploads resumable; progress honest | Toxiproxy `bandwidth`; Clumsy; emulator |
| Duplicate delivery | At-least-once queues, webhook retries | Process once (idempotency) | Deliver the same message twice |
| Out-of-order delivery | Parallel consumers, retries | Version checks / sequence numbers | Reorder in a fake queue |
| Disk full / quota | Small disks, browser storage quotas | Save fails cleanly; old data intact; message | Fake file system throwing `IOException` (HRESULT disk full); small RAM disk |
| Permission denied / file locked | Antivirus, sync clients, another instance | Retry briefly; tell the user what is locked | Open the file exclusively in the test |
| Process killed mid-write | Crash, power loss, force quit | Old or new file, never corrupt | Kill loop test (section 5) |
| Dependency slow only sometimes | GC pauses, noisy neighbours | p99 within budget; no cascading failure | Polly chaos at 1–5% in staging |
| Roblox DataStore errors / throttling | Service issues, budget exhaustion, shutdown | Retry with budget awareness; session lock respected; `BindToClose` saves | Fault-injecting DataStore wrapper (section 7) |

## 2. What to assert

| Pattern | Assertion |
|---|---|
| Timeouts | Every outbound call has one; total time ≤ budget even with retries (a 10 s per-try timeout × 3 retries is a 30+ s wait) |
| Retries | Exponential backoff with jitter; max attempts; only on transient errors (timeouts, 408, 429, 5xx, connection errors); **never on 4xx validation errors** |
| Idempotency | Non-idempotent requests (POST charge, create order, grant item) carry an `Idempotency-Key`; the server returns the first result for repeats |
| 429 | Delay ≥ `Retry-After`; per-host limiter |
| Circuit breaker | Opens after the failure threshold; fails fast while open; half-open probe; closes on success |
| Fallback | Cached data marked stale; feature degrades (read-only mode) instead of erroring |
| Bulkhead | One slow dependency cannot use all threads/connections |
| UI | Loading, retrying, offline and failed states are distinct and accessible; buttons disabled while in flight (no double submit) |
| Data | No loss, no duplicates, no partial writes |
| Observability | Each failure logged once with a correlation id; metrics for retries and breaker state ([[Observability Logs Metrics Traces and Uptime]]) |

## 3. Tools by layer (versions checked 2026-12-01)

| Layer | Tool | Version | Notes |
|---|---|---|---|
| .NET unit | Fake `HttpMessageHandler` | BCL | Deterministic, fastest |
| .NET pipelines | **Polly** chaos strategies | Polly.Core 8.9.1 | Built into Polly since 8.3; put chaos **last** in the pipeline so your retries/timeouts handle it; fault before latency |
| .NET HTTP | Microsoft.Extensions.Http.Resilience | 11.0.1 (10.11.1 for .NET 10 apps) | `AddStandardResilienceHandler`; inject chaos via a custom pipeline in test/dev |
| .NET HTTP stub server | WireMock.Net | 2.35.0 | Real HTTP server with faults (`WithFault`, delays) |
| Network proxy | **Toxiproxy** | 2.13.0 (server); Toxiproxy.Net 2.0.1; toxiproxy-node-client 4.1.0; `Testcontainers.Toxiproxy` 4.17.0; `@testcontainers/toxiproxy` 12.2.2 | TCP-level: latency, bandwidth, timeout, reset_peer, slicer, limit_data |
| JS/TS unit | **MSW** | 3.0.8 | `HttpResponse.error()` for network errors, `delay()` for latency |
| Web UI | Playwright | 1.65.x | `context.setOffline(true)`, `page.route(..., r => r.abort("timedout"))`, CDP throttling in Chromium |
| Python | `respx` / `responses` / pytest fakes | (**unverified** versions) | Same patterns as MSW |
| OS (Windows) | Clumsy | (**unverified** current) | Drop, lag, throttle, tamper packets by filter |
| OS (Linux) | `tc qdisc ... netem` | kernel | Delay, loss, reorder, duplicate |
| Apple | Network Link Conditioner | Xcode additional tools | 3G/Edge/lossy profiles |
| Android | Emulator network speed/latency settings | SDK | Also airplane mode toggles via `adb` |
| Kubernetes / cloud | Chaos Mesh, LitmusChaos, AWS FIS, Azure Chaos Studio | n/a | For larger systems; out of scope for most small apps |

## 4. .NET: test a licence-check client's retries, timeouts and fallback

A desktop app checks its licence with a server at start-up. Requirements: total wait ≤ 8 s; retry transient failures twice; never retry 4xx; if the server is unreachable, use the cached licence for up to 14 days (grace period).

Ran on 2026-12-01 (.NET SDK 10.0.404, `net10.0`, Polly.Core 8.9.1, xunit.v3 4.0.3 run as an `OutputType=Exe` test app with `dotnet run`): 5 tests passed in about 1 second (zero-delay retries via options; the hanging-server test is bounded by 3 × 200 ms timeouts). The first build failed until `using Polly.Simmy;` was added: the chaos extension methods live in that namespace.

```csharp
// LicenceClient.cs
using System.Net;
using System.Net.Http.Json;
using Polly;
using Polly.Retry;
using Polly.Timeout;

public sealed record LicenceStatus(bool Valid, string Source);   // Source: "server" | "cache" | "none"

public interface ILicenceCache
{
    (bool Valid, DateTimeOffset CheckedAt)? Load();
    void Save(bool valid, DateTimeOffset checkedAt);
}

public sealed class LicenceOptions
{
    public TimeSpan PerTryTimeout { get; init; } = TimeSpan.FromSeconds(2.5);
    public TimeSpan BaseDelay { get; init; } = TimeSpan.FromMilliseconds(400);
    public int MaxRetries { get; init; } = 2;
    public TimeSpan Grace { get; init; } = TimeSpan.FromDays(14);
}

public sealed class LicenceClient
{
    private readonly HttpClient _http;
    private readonly ILicenceCache _cache;
    private readonly TimeProvider _time;
    private readonly LicenceOptions _opt;
    private readonly ResiliencePipeline<HttpResponseMessage> _pipeline;

    public LicenceClient(HttpClient http, ILicenceCache cache, TimeProvider time, LicenceOptions opt,
                         Action<ResiliencePipelineBuilder<HttpResponseMessage>>? addChaos = null)
    {
        _http = http; _cache = cache; _time = time; _opt = opt;
        var builder = new ResiliencePipelineBuilder<HttpResponseMessage>()
            .AddRetry(new RetryStrategyOptions<HttpResponseMessage>
            {
                MaxRetryAttempts = opt.MaxRetries,
                Delay = opt.BaseDelay,
                BackoffType = DelayBackoffType.Exponential,
                UseJitter = true,
                ShouldHandle = new PredicateBuilder<HttpResponseMessage>()
                    .Handle<HttpRequestException>()
                    .Handle<TimeoutRejectedException>()
                    .HandleResult(r => r.StatusCode is HttpStatusCode.RequestTimeout or HttpStatusCode.TooManyRequests
                                       || (int)r.StatusCode >= 500),
            })
            .AddTimeout(opt.PerTryTimeout);               // per try (inside the retry)
        addChaos?.Invoke(builder);                         // chaos last, so retry/timeout see injected faults
        _pipeline = builder.Build();
    }

    public async Task<LicenceStatus> CheckAsync(string key, CancellationToken ct)
    {
        try
        {
            using var resp = await _pipeline.ExecuteAsync(
                async token => await _http.GetAsync($"/v1/licence/{Uri.EscapeDataString(key)}", token), ct);
            if (resp.StatusCode == HttpStatusCode.NotFound || resp.StatusCode == HttpStatusCode.Forbidden)
            {
                _cache.Save(false, _time.GetUtcNow());
                return new LicenceStatus(false, "server");
            }
            resp.EnsureSuccessStatusCode();
            var body = await resp.Content.ReadFromJsonAsync<LicenceDto>(ct)
                       ?? throw new HttpRequestException("empty body");
            _cache.Save(body.Valid, _time.GetUtcNow());
            return new LicenceStatus(body.Valid, "server");
        }
        catch (Exception ex) when (ex is HttpRequestException or TimeoutRejectedException or System.Text.Json.JsonException)
        {
            var cached = _cache.Load();
            if (cached is { Valid: true } c && _time.GetUtcNow() - c.CheckedAt <= _opt.Grace)
                return new LicenceStatus(true, "cache");
            return new LicenceStatus(false, "none");
        }
    }

    private sealed record LicenceDto(bool Valid);
}
```

```csharp
// LicenceClientTests.cs — xUnit v3
using System.Net;
using System.Text;
using Polly;
using Polly.Simmy;   // chaos extension methods (AddChaosFault etc.) live here
using Xunit;

public class LicenceClientTests
{
    private sealed class ScriptedHandler(params Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>>[] steps)
        : HttpMessageHandler
    {
        public int Calls;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage r, CancellationToken ct)
            => steps[Math.Min(Interlocked.Increment(ref Calls) - 1, steps.Length - 1)](r, ct);
    }

    private sealed class MemoryCache : ILicenceCache
    {
        public (bool, DateTimeOffset)? Value;
        public (bool Valid, DateTimeOffset CheckedAt)? Load() => Value;
        public void Save(bool valid, DateTimeOffset at) => Value = (valid, at);
    }

    private sealed class FixedTime(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }

    private static readonly LicenceOptions Fast = new()
    { PerTryTimeout = TimeSpan.FromMilliseconds(200), BaseDelay = TimeSpan.Zero, MaxRetries = 2 };

    private static HttpResponseMessage Json(string s, HttpStatusCode code = HttpStatusCode.OK)
        => new(code) { Content = new StringContent(s, Encoding.UTF8, "application/json") };

    private static LicenceClient Client(ScriptedHandler h, MemoryCache cache, DateTimeOffset now,
        Action<ResiliencePipelineBuilder<HttpResponseMessage>>? chaos = null)
        => new(new HttpClient(h) { BaseAddress = new Uri("https://licence.test") }, cache, new FixedTime(now), Fast, chaos);

    private static readonly DateTimeOffset Now = new(2026, 12, 1, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task Retries_transient_503_then_succeeds()
    {
        var h = new ScriptedHandler(
            (_, _) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.ServiceUnavailable)),
            (_, _) => Task.FromResult(Json("{\"valid\":true}")));
        var status = await Client(h, new MemoryCache(), Now).CheckAsync("K", TestContext.Current.CancellationToken);
        Assert.Equal(new LicenceStatus(true, "server"), status);
        Assert.Equal(2, h.Calls);
    }

    [Fact]
    public async Task Does_not_retry_404()
    {
        var h = new ScriptedHandler((_, _) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.NotFound)));
        var status = await Client(h, new MemoryCache(), Now).CheckAsync("K", TestContext.Current.CancellationToken);
        Assert.False(status.Valid);
        Assert.Equal(1, h.Calls);
    }

    [Fact]
    public async Task Hanging_server_times_out_and_uses_cache_within_grace()
    {
        var h = new ScriptedHandler(async (_, ct) => { await Task.Delay(Timeout.Infinite, ct); return null!; });
        var cache = new MemoryCache { Value = (true, Now.AddDays(-3)) };
        var status = await Client(h, cache, Now).CheckAsync("K", TestContext.Current.CancellationToken);
        Assert.Equal(new LicenceStatus(true, "cache"), status);
        Assert.Equal(3, h.Calls);                 // 1 try + 2 retries, each cut at 200 ms
    }

    [Fact]
    public async Task Cache_older_than_grace_is_not_trusted()
    {
        var h = new ScriptedHandler((_, _) => throw new HttpRequestException("refused"));
        var cache = new MemoryCache { Value = (true, Now.AddDays(-15)) };
        var status = await Client(h, cache, Now).CheckAsync("K", TestContext.Current.CancellationToken);
        Assert.Equal(new LicenceStatus(false, "none"), status);
    }

    [Fact]
    public async Task Chaos_fault_on_every_call_falls_back_to_cache()
    {
        var h = new ScriptedHandler((_, _) => Task.FromResult(Json("{\"valid\":true}")));
        var cache = new MemoryCache { Value = (true, Now.AddDays(-1)) };
        var status = await Client(h, cache, Now,
            chaos: b => b.AddChaosFault(1.0, () => new HttpRequestException("injected"))).CheckAsync("K", TestContext.Current.CancellationToken);
        Assert.Equal("cache", status.Source);
        Assert.Equal(0, h.Calls);                 // chaos replaced every outbound call
    }
}
```

In a dev or staging build, the same `addChaos` hook can enable `AddChaosLatency(0.05, TimeSpan.FromSeconds(3))` and `AddChaosFault(0.02, ...)` behind a configuration flag, so testers feel the slow paths. Never ship chaos enabled in production builds unless you run deliberate chaos experiments with a kill switch.

### Toxiproxy with Testcontainers (integration level)

For database or Redis faults, put Toxiproxy between the app and a real container: create a proxy `postgres` listening on 8666 → `postgres:5432`, point the app's connection string at the proxy, then add toxics per test (`latency` 2,000 ms, `timeout` 0, `reset_peer`). Use it to test connection-pool exhaustion, command timeouts and reconnect logic. The Testcontainers Toxiproxy modules exist for .NET (`Testcontainers.Toxiproxy` 4.17.0) and Node (`@testcontainers/toxiproxy` 12.2.2); their API shapes are **unverified** here: follow the module docs and [[Integration Tests with SQLite and Testcontainers]].

## 5. Crash-consistency test (any language)

Goal: a save interrupted at any moment leaves either the old or the new file.

1. Write the save routine as temp file → write → flush to disk → atomic rename over the original (`File.Replace` / `File.Move(overwrite: true)` on .NET, `os.replace` in Python, `rename` in Rust/Go).
2. Test harness: a child process saves large documents in a loop; the parent kills it at random times (100–500 iterations); after each kill, load the file and assert it parses and equals one of the known versions.
3. Run it on the real file system the app uses (NTFS, APFS, ext4); antivirus and sync clients can hold files open, so also test "rename failed: file in use" with a retry and a clear error.

See [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] for an atomic-save design and [[Property-Based Testing and Fuzzing]] for model-based tests.

## 6. TypeScript: fetch with timeout, retry and idempotency key (MSW)

Ran on 2026-12-01 under Node 26.13.1 with Vitest 5.1.2 and MSW 3.0.8: 4 tests passed (retry then success with the same idempotency key, no retry on 400, `Retry-After` honoured, timeout surfaced after attempts).

```ts
// src/resilient-fetch.ts
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export interface RetryOptions {
  attempts?: number;          // total tries
  perTryTimeoutMs?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

const TRANSIENT = new Set([408, 425, 429, 500, 502, 503, 504]);

export async function resilientFetch(url: string, init: RequestInit & { idempotent?: boolean } = {}, o: RetryOptions = {}) {
  const attempts = o.attempts ?? 3;
  const perTry = o.perTryTimeoutMs ?? 5000;
  const base = o.baseDelayMs ?? 300;
  const max = o.maxDelayMs ?? 5000;
  const sleep = o.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  const random = o.random ?? Math.random;

  const headers = new Headers(init.headers);
  const method = (init.method ?? "GET").toUpperCase();
  const safe = init.idempotent ?? ["GET", "HEAD", "PUT", "DELETE", "OPTIONS"].includes(method);
  if (!safe && !headers.has("Idempotency-Key")) headers.set("Idempotency-Key", crypto.randomUUID());
  // With an idempotency key the server makes a POST safe to retry.

  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(perTry) });
      if (res.ok) return res;
      if (!TRANSIENT.has(res.status)) throw new HttpError(res.status, `HTTP ${res.status}`);
      lastError = new HttpError(res.status, `HTTP ${res.status}`);
      const retryAfter = Number(res.headers.get("retry-after"));
      if (attempt < attempts) {
        const backoff = Math.min(max, base * 2 ** (attempt - 1)) * (0.5 + random() / 2);   // jitter
        await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.max(retryAfter * 1000, backoff) : backoff);
      }
    } catch (e) {
      if (e instanceof HttpError && !TRANSIENT.has(e.status)) throw e;
      lastError = e;
      if (attempt < attempts) await sleep(Math.min(max, base * 2 ** (attempt - 1)) * (0.5 + random() / 2));
    }
  }
  throw lastError;
}
```

```ts
// tests/resilient-fetch.test.ts
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { http, HttpResponse, delay } from "msw";
import { setupServer } from "msw/node";
import { resilientFetch, HttpError } from "../src/resilient-fetch.js";

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const noSleep = vi.fn(async (_ms: number) => {});

describe("resilientFetch", () => {
  it("retries a POST after 503 with the same idempotency key", async () => {
    const keys: (string | null)[] = [];
    let n = 0;
    server.use(http.post("https://api.test/orders", ({ request }) => {
      keys.push(request.headers.get("idempotency-key"));
      return ++n === 1 ? new HttpResponse(null, { status: 503 }) : HttpResponse.json({ id: 1 });
    }));
    const res = await resilientFetch("https://api.test/orders", { method: "POST", body: "{}" }, { sleep: noSleep });
    expect(res.status).toBe(200);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  });

  it("does not retry a 400", async () => {
    let n = 0;
    server.use(http.get("https://api.test/x", () => { n++; return new HttpResponse(null, { status: 400 }); }));
    await expect(resilientFetch("https://api.test/x", {}, { sleep: noSleep })).rejects.toBeInstanceOf(HttpError);
    expect(n).toBe(1);
  });

  it("waits at least Retry-After on 429", async () => {
    const sleeps: number[] = [];
    let n = 0;
    server.use(http.get("https://api.test/y", () =>
      ++n === 1 ? new HttpResponse(null, { status: 429, headers: { "Retry-After": "2" } }) : HttpResponse.json({})));
    await resilientFetch("https://api.test/y", {}, { sleep: async (ms) => { sleeps.push(ms); }, random: () => 0 });
    expect(sleeps[0]).toBeGreaterThanOrEqual(2000);
  });

  it("gives up after the per-try timeout on every attempt", async () => {
    let n = 0;
    server.use(http.get("https://api.test/slow", async () => { n++; await delay("infinite"); return HttpResponse.json({}); }));
    await expect(resilientFetch("https://api.test/slow", {}, { attempts: 2, perTryTimeoutMs: 50, sleep: noSleep }))
      .rejects.toBeTruthy();
    expect(n).toBe(2);
  });
});
```

For the UI on top, Playwright: `await context.setOffline(true)` then assert the offline banner and that a queued action is sent after `setOffline(false)`; `page.route("**/api/**", r => r.abort("timedout"))` for a timeout state ([[End-to-End Web Testing with Playwright]]).

## 7. Roblox: fault-injecting DataStore wrapper (Luau)

Roblox DataStore calls fail for real (throttling, service errors, budget limits, shutdowns). Wrap the store so tests (Jest-Lua in Studio, or Lune for pure logic) can make it fail on purpose.

Not run — check before use.

```lua
--!strict
-- FaultyStore.luau — wraps any object with GetAsync/UpdateAsync/SetAsync (real DataStore or a fake)
local FaultyStore = {}
FaultyStore.__index = FaultyStore

export type Plan = {
	failFirst: number?,       -- fail the first N calls, then succeed
	failRate: number?,        -- 0..1 random failure rate after that
	latency: number?,         -- seconds to yield before each call
	errorMessage: string?,
}

function FaultyStore.new(inner: any, plan: Plan, rng: Random?)
	return setmetatable({ inner = inner, plan = plan, calls = 0, rng = rng or Random.new(1) }, FaultyStore)
end

function FaultyStore:_maybeFail(op: string)
	self.calls += 1
	if self.plan.latency and self.plan.latency > 0 then task.wait(self.plan.latency) end
	local failFirst = self.plan.failFirst or 0
	if self.calls <= failFirst or (self.plan.failRate and self.rng:NextNumber() < self.plan.failRate) then
		error(self.plan.errorMessage or ("502: injected failure in " .. op), 0)
	end
end

function FaultyStore:GetAsync(key: string)
	self:_maybeFail("GetAsync")
	return self.inner:GetAsync(key)
end

function FaultyStore:UpdateAsync(key: string, transform: (any) -> any)
	self:_maybeFail("UpdateAsync")
	return self.inner:UpdateAsync(key, transform)
end

function FaultyStore:SetAsync(key: string, value: any)
	self:_maybeFail("SetAsync")
	return self.inner:SetAsync(key, value)
end

return FaultyStore
```

Tests to write with it ([[Testing Roblox Games]] has the Jest-Lua setup and a fake DataStore):

- Load fails twice then succeeds → player data loads, no default profile overwrites real data.
- Load fails every time → player is kicked with a clear message (or kept in a "data not loaded" state) and **nothing is saved** for that session.
- Save fails during `BindToClose` → retries within the shutdown window; logs once.
- `ProcessReceipt` called twice for the same `PurchaseId` → item granted once (idempotent).
- 10% random failures over 1,000 simulated sessions → zero lost purchases, zero duplicated items.

## What great looks like

- [ ] Fault catalogue (section 1) reviewed for the app; each relevant fault has at least one test.
- [ ] Every outbound call has a timeout; total worst-case time is documented and tested.
- [ ] Retries only on transient errors, with backoff + jitter and a cap; 4xx not retried.
- [ ] Non-idempotent requests carry idempotency keys; server de-duplicates.
- [ ] `Retry-After` honoured; per-host limiter.
- [ ] Circuit breaker or equivalent for flaky dependencies; tested open/half-open/closed.
- [ ] Offline/degraded UI states tested; double-submit prevented.
- [ ] Crash-consistency kill loop passes for every persisted file format.
- [ ] Webhooks, queues and purchase handlers tested with duplicate and out-of-order delivery.
- [ ] Deterministic faults in CI; random chaos only in staging/soak with a kill switch.

## Worked example 1: desktop app licence check and auto-update (C#)

Section 4's client covers licence checks. The same app's updater ([[Secure Auto-Update and Supply-Chain Safety]]) gets three more fault tests: the update manifest download times out (app starts normally, retries next launch); the package download is cut halfway (resume or restart; the partial file is never installed: hash check fails); the disk fills during download (clear message, temp file deleted, existing install untouched). Each uses a fake handler or a fake file system seam ([[Test Doubles Mocking and OS Seams]]), and the crash-consistency loop runs against the "apply update" step with the process killed mid-copy.

## Worked example 2: SaaS checkout and webhook handling (TypeScript)

A web SaaS creates orders and receives payment webhooks. Fault tests:

1. Client: `POST /orders` with `resilientFetch` → first attempt 503, second succeeds → server receives the same `Idempotency-Key` twice and creates **one** order (server test: insert into an `idempotency_keys` table with a unique constraint inside the same transaction as the order).
2. Webhook: deliver `payment_succeeded` for order 42 **twice** and **out of order** with `payment_failed` → final state is "paid" once; no duplicate emails (unique `event_id` table; state machine rejects backwards transitions).
3. Email provider returns 500 → order still completes; email goes to an outbox table and is retried by a job.
4. Playwright: user clicks "Pay" on a slow network (`route` delays 4 s) → button disabled, single request sent.

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| Retries every request, including POST, with no idempotency key | Duplicate orders, double charges, duplicated items | Retry only idempotent calls or add keys |
| Infinite retry loop | Hammers a struggling server; never surfaces errors | Max attempts + cap |
| Fixed delay without jitter | Thundering herd after an outage | Exponential backoff + jitter |
| Timeout outside the retry only | One hung try uses the whole budget | Per-try timeout inside retry, overall timeout outside |
| Catches all exceptions and returns defaults | Hides real bugs (e.g. treats JSON bugs as "offline") | Handle specific transient exceptions |
| Tests resilience with real `Task.Delay` / `setTimeout` seconds | Slow, flaky CI | Inject sleep/time; zero delays in tests |
| Uses random chaos in CI | Flaky builds | Deterministic scripted faults |
| Writes files in place | Crash leaves half-written data | Temp + flush + atomic rename |
| Roblox: saves default data after a failed load | Wipes the player's real data | Session state "not loaded" blocks saving |
| Leaves chaos enabled in release builds | Production failures on purpose | Build flag + config, off by default |

## FAQ

**Is this "chaos engineering"?** Chaos engineering is running controlled experiments in production-like systems. For small apps, the valuable part is deterministic fault tests in CI plus occasional chaos in staging.

**How many retries?** Usually 2–3 for user-facing calls, with a total budget the user will tolerate (a few seconds). Background jobs can retry longer with a dead-letter queue.

**Should the client or server de-duplicate?** The server. The client generates the idempotency key; the server stores it with the result.

**How do I test mobile offline mode?** Unit-test the outbox with fakes ([[Testing Mobile Companion Apps]] has an offline outbox example), then manual checks with airplane mode and the emulator's network settings.

**Do I need Toxiproxy if I have fake handlers?** Fakes test your code's logic. Toxiproxy tests the real driver, pool and timeouts (for example how Npgsql behaves when the socket hangs). Use both for critical paths.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Test passes because the fault never triggered | Assert the number of calls or that the fault handler was hit |
| Retry tests take minutes | Zero delays via options / injected sleep |
| `AbortSignal.timeout` timers keep Node alive in tests | Await all requests; close MSW server |
| Polly chaos placed before retry | Retries never see the injected fault; put chaos last |
| `AddChaosFault` not found | Add `using Polly.Simmy;` (the chaos extensions' namespace in Polly 8.9) |
| Circuit breaker state shared across tests | New pipeline per test |
| Kill-loop test on a RAM disk only | Run on the real file system type too |
| DataStore fakes always succeed | Wrap with a fault injector |

## Unverified / changes fast

- Versions read on 2026-12-01: Polly.Core 8.9.1, Polly.Testing 8.9.1, Microsoft.Extensions.Http.Resilience 11.0.1 / 10.11.1, WireMock.Net 2.35.0, Toxiproxy.Net 2.0.1, Testcontainers.Toxiproxy 4.17.0 (NuGet); Toxiproxy server v2.13.0 (GitHub, 2026-10-14); MSW 3.0.8, toxiproxy-node-client 4.1.0, `@testcontainers/toxiproxy` 12.2.2 (npm).
- Polly chaos method names and ordering advice confirmed from pollydocs.org on 2026-12-01; option class names beyond `ChaosFaultStrategyOptions` / `ChaosLatencyStrategyOptions` not checked.
- Testcontainers Toxiproxy module APIs; Clumsy current version; respx/responses versions.
- The Luau wrapper was not run.

## Real-world references

- Outages caused by retries, timeouts and bad deploys: [[Postmortems - Outages, Data Loss and Bad Deploys]].
- Resilience code patterns: [[Error Handling Result Types and Resilience]].
- Rate limiting and backoff algorithms: [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]].
- Roblox persistence: [[DataStores, Session Locking and ProfileStore]].

## Sources

- Polly chaos engineering docs (strategies, `InjectionRate`, ordering): https://www.pollydocs.org/chaos/ — checked 2026-12-01.
- Toxiproxy: https://github.com/Shopify/toxiproxy — v2.13.0 checked 2026-12-01.
- MSW: https://mswjs.io — v3.0.8 (GitHub release 2026-11-26) checked 2026-12-01; API confirmed by running the tests.
- NuGet and npm registry metadata for the versions listed — checked 2026-12-01.
- Stripe-style idempotency keys pattern: https://docs.stripe.com/api/idempotent_requests — not re-fetched.

## Related

- Added 2026-12-01: [[Testing Realtime, WebSockets and Multiplayer Code]] (fake network, reconnect tests)
- [[Error Handling Result Types and Resilience]] · [[Offline-first and Sync]]
- [[Test Doubles Mocking and OS Seams]] · [[Integration Tests with SQLite and Testcontainers]]
- [[Load and Soak Testing for Backends]] · [[DAST and Security Scanning of Your Own Web App]]
- [[Testing Roblox Games]] · [[Testing Mobile Companion Apps]] · [[Testing Discord Bots]]
- [[Test Data - Builders, Factories, Fixtures and Seeding]] · [[Testing & Quality MOC]]
