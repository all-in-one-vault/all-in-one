---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, api-design]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "REST design rules (status codes, RFC 9457 errors, cursor paging, idempotency keys, ETags, versioning and deprecation), when GraphQL/gRPC/tRPC fit, and server push with SSE (.NET 10), WebSockets and SignalR, including multi-instance fan-out."
use-when: ["designing endpoints for a licence/sync/account API", "choosing REST vs GraphQL vs gRPC vs tRPC", "telling a desktop app its data changed on another device", "adding idempotency keys or optimistic concurrency", "scaling SSE or SignalR past one instance"]
stack: [csharp, dotnet, aspnet-core, signalr, typescript, http]
level: intermediate
verified: 2026-11-27
---

# API Styles and Realtime

> [!summary] TL;DR
> - **REST + JSON + RFC 9457 ProblemDetails + cursor paging + idempotency keys + ETags** covers almost everything a licence/sync backend needs.
> - GraphQL, gRPC and tRPC solve real problems you probably don't have yet. Adopt them for a concrete reason (many client shapes, service-to-service streaming, TS on both ends).
> - For "your data changed", use **SSE** (`TypedResults.ServerSentEvents`, new in .NET 10). Use **SignalR** for two-way messaging, groups and managed reconnect. Raw WebSockets only for custom protocols or games.
> - **Pushes are hints, the pull is the truth.** Clients always reconcile with a cursor pull after reconnecting.
> - In-memory fan-out works for **one instance**. With several, use Postgres `LISTEN/NOTIFY`, Redis/Valkey pub/sub, or a SignalR backplane / Azure SignalR Service.

## Use this note when
- You're designing the URL shape, status codes and error bodies for a new API.
- You need retry-safe POSTs from desktop clients on flaky Wi-Fi.
- You want a notes, habit or productivity app (or an encrypted vault) to update when another device changes data.
- Wrong note? The API project itself: [[ASP.NET Core Minimal API Zero to Deployed]]. TS equivalents: [[Node and TypeScript APIs with Hono and Fastify]]. SDK and public API design for third parties: [[Designing APIs and SDKs]]. Game netcode: [[Multiplayer Netcode]]. Local IPC between your own processes: [[IPC and Background Workers]].

## Pick a style

| | REST + JSON | GraphQL | gRPC | tRPC / Hono RPC |
|---|---|---|---|---|
| Contract | OpenAPI document | Schema (SDL) | `.proto` files | TypeScript types |
| Clients | Anything with HTTP | Anything; best with a GraphQL client | Generated stubs. Browsers need gRPC-Web | TypeScript only |
| Caching | HTTP/CDN caching works | Hard (POST, one endpoint) | None at HTTP level | Like REST for GET |
| Strength | Simple, debuggable, cacheable, universal | Clients pick fields. One round-trip for nested data | Fast binary, streaming, strict contracts | Zero-codegen end-to-end types |
| Cost | Over/under-fetching | Query cost limits, N+1 (needs DataLoader), auth per field | HTTP/2 everywhere, harder debugging, proxies | Locks the server to TS |
| .NET tooling | Built-in | Hot Chocolate | `Grpc.AspNetCore` | n/a |
| Use for your apps | **Default** for licence, sync, account and telemetry APIs | A public API for power users with very varied queries | Service-to-service, or a local helper process with streaming | Tauri/Electron app + TS backend |

For a solo dev selling Windows apps: **REST everywhere, plus SSE or SignalR for "something changed" pushes**. Consider gRPC only between your own processes.

## REST design rules

**Resources and methods**

| Method | Path | Meaning | Success | Idempotent? |
|---|---|---|---|---|
| `GET` | `/v1/me/devices` | List (paged) | 200 | Yes |
| `GET` | `/v1/me/devices/{id}` | Read one | 200 / 404 | Yes |
| `POST` | `/v1/me/devices` | Create | 201 + `Location` | No (use `Idempotency-Key`) |
| `PATCH` | `/v1/me/devices/{id}` | Partial update | 200 / 204 | Not guaranteed |
| `PUT` | `/v1/me/settings` | Replace whole resource | 200 / 204 | Yes |
| `DELETE` | `/v1/me/devices/{id}` | Delete | 204 (also when already gone) | Yes |
| `POST` | `/v1/licenses/activate` | An *action* that isn't CRUD: a verb sub-resource is fine | 200 | Make it so (same machine = same result) |
| `POST` | `/v1/me/export` | Start a long job | 202 + `Location: /v1/me/exports/{id}` | Use `Idempotency-Key` |

**Naming:** plural nouns, lowercase, hyphens in paths (`/update-feeds`), `camelCase` JSON. Nest only one level under an owner (`/me/devices/{id}`), not `/users/{u}/licenses/{l}/activations/{a}`.

**Status codes that clients can act on**
- `400`: validation failed. Use ProblemDetails with an `errors` map.
- `401`: no or invalid token. The client should refresh or sign in.
- `403`: authenticated but not allowed.
- `404`: not found **or not yours**. Don't reveal that another user's object exists.
- `409`: conflict (activation limit, version mismatch, duplicate).
- `410`: gone (a retired API version or deleted resource that will never return).
- `412`: `If-Match` precondition failed (optimistic concurrency).
- `415`: wrong content type.
- `422`: semantically invalid (optional, if you separate it from 400).
- `426`/custom problem type: client too old, must update.
- `429`: rate limited. Include `Retry-After`.
- `5xx`: your fault. Clients retry with backoff and jitter. `503` + `Retry-After` during maintenance.

### Errors: RFC 9457 Problem Details

RFC 9457 (July 2023) obsoletes RFC 7807. Media type `application/problem+json`. Standard members: `type` (a URI that identifies the problem kind, ideally a docs page), `title` (short, same for every instance of that type), `status`, `detail` (this occurrence), `instance` (this occurrence's URI). You may add **extension members** (`errors`, `traceId`, `retryAfterSeconds`).

```json
{
  "type": "https://example.com/problems/activation-limit",
  "title": "Activation limit reached",
  "status": 409,
  "detail": "This licence is active on 3 of 3 devices. Deactivate one from your account page.",
  "instance": "/v1/licenses/activate",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01",
  "activeDevices": 3,
  "maxDevices": 3
}
```

- Clients switch on **`type`**, never on `title` or `detail` text (which you may translate or reword).
- Keep a small table of your problem types in the docs: `activation-limit`, `licence-revoked` (only after auth), `client-too-old`, `sync-conflict`, `quota-exceeded`.
- ASP.NET Core's `AddProblemDetails` produces it, and `CustomizeProblemDetails` adds `traceId` (see [[ASP.NET Core Minimal API Zero to Deployed]]). Never return stack traces.

### Pagination: cursors, not offsets

```
GET /v1/me/sync?since=18342&limit=500
→ 200 { "items": [...], "next": 18842, "hasMore": true }
```

Offsets skip or duplicate rows when data changes between pages, and `offset 100000` is slow. Keyset (cursor) paging uses an index range:

```sql
-- cursor = last (created_at, id) the client saw; index on (user_id, created_at, id)
select id, name, created_at
from devices
where user_id = $1
  and (created_at, id) < ($2, $3)        -- row comparison keeps ties stable
order by created_at desc, id desc
limit 51;                                 -- one extra row tells you hasMore
```

- Make the cursor **opaque** to clients (base64url of the values) so you can change it later.
- Cap `limit` server-side (for example 200). Return `next: null` at the end.
- For sync, the cursor is a server-assigned, monotonically increasing `revision` (see [[Schema Design Indexes and Migrations]] and [[Offline-first and Sync]]).

### Idempotency for retried POSTs

Desktop clients on flaky Wi-Fi *will* retry. Accept an `Idempotency-Key` header (a client-generated UUID) on create/charge-like endpoints. Store `(user_id, key) → status + response` for 24 h and replay it on a repeat. The IETF has an `Idempotency-Key` header draft in the httpapi working group (status *unverified*; widely used by Stripe-style APIs either way).

Not run — check before use.
```csharp
// An endpoint filter that makes any POST idempotent per user + key
public sealed class IdempotencyFilter(AppDb db, TimeProvider clock) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext ctx, EndpointFilterDelegate next)
    {
        var http = ctx.HttpContext;
        var key = http.Request.Headers["Idempotency-Key"].ToString();
        if (string.IsNullOrEmpty(key)) return await next(ctx);            // optional header
        if (key.Length > 64) return TypedResults.Problem(title: "Idempotency-Key too long", statusCode: 400);

        var sub = http.User.FindFirstValue("sub") ?? "anon";
        var hit = await db.Idempotency.FindAsync([sub, key], http.RequestAborted);
        if (hit is not null)
            return Results.Content(hit.ResponseJson, "application/json", statusCode: hit.StatusCode);

        var result = await next(ctx);
        if (result is IStatusCodeHttpResult { StatusCode: >= 200 and < 300 } ok && result is IValueHttpResult v)
        {
            db.Idempotency.Add(new IdempotencyRecord
            {
                UserId = sub, Key = key, StatusCode = ok.StatusCode ?? 200,
                ResponseJson = JsonSerializer.Serialize(v.Value, JsonSerializerOptions.Web),
                CreatedAt = clock.GetUtcNow()
            });
            try { await db.SaveChangesAsync(http.RequestAborted); }
            catch (DbUpdateException) { /* a concurrent duplicate won the race: fine */ }
        }
        return result;
    }
}
// Usage: me.MapPost("/devices", CreateDevice).AddEndpointFilter<IdempotencyFilter>();
// Purge rows older than 24 h with a daily job.
```

For stronger guarantees (two concurrent identical requests), insert the key row **first** with a "pending" state inside the same transaction as the business write, and return 409 to the second caller while it's pending. Webhooks use the provider's event ID the same way (see [[Webhooks Receiving and Sending Reliably]]).

### Optimistic concurrency with ETags

- Return `ETag: "<revision>"`. Require `If-Match` on `PATCH`/`PUT` of shared objects.
- On mismatch, return `412`, and the client merges (see [[Offline-first and Sync]]).

Not run — check before use.
```csharp
me.MapPut("/settings", async (SettingsDto body, HttpContext http, ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
{
    var sub = user.FindFirstValue("sub")!;
    var ifMatch = http.Request.Headers.IfMatch.ToString().Trim('"');
    if (!long.TryParse(ifMatch, out var expected))
        return Results.Problem(title: "If-Match required", statusCode: 428);   // 428 Precondition Required

    var n = await db.Settings
        .Where(s => s.UserId == sub && s.Revision == expected)
        .ExecuteUpdateAsync(s => s
            .SetProperty(x => x.Json, body.Json)
            .SetProperty(x => x.Revision, x => x.Revision + 1), ct);
    if (n == 0) return Results.Problem(title: "Settings changed on another device", statusCode: 412);

    http.Response.Headers.ETag = $"\"{expected + 1}\"";
    return Results.NoContent();
});
```

### Versioning and deprecation

- Version in the path (`/v1`). Add fields freely, never remove or rename them within a version. Clients must **ignore unknown fields** (configure the desktop client's deserialiser that way; it's the default for `System.Text.Json`).
- Old app versions live for years. Keep a **minimum supported client version**: the client sends `User-Agent: MyApp/2.3.1 (Windows 10.0.26100)`, and the server returns a ProblemDetails `type: .../client-too-old` with a download link.
- Announce retirement with the `Deprecation` header (RFC 9745) and `Sunset: <HTTP-date>` (RFC 8594), plus a `Link: <docs>; rel="deprecation"`. Log which clients still call old versions before turning them off.
- Timestamps in ISO 8601 UTC (`2026-11-27T10:15:00Z`). IDs as opaque strings (UUIDs). Same `camelCase` JSON everywhere (the `System.Text.Json` web defaults).
- Filters as explicit query parameters (`?status=active&product=pro`), validated against an allow-list. Sorting via `?sort=-createdAt` with an allow-list too.

### Long-running operations
Return `202 Accepted` with `Location: /v1/me/exports/{id}`. The client polls (or listens on SSE) for `{ status: "running" | "done" | "failed", downloadUrl }`. Do the work in a durable job ([[Background Jobs and Queues]]).

## GraphQL, gRPC, tRPC in brief

**GraphQL (Hot Chocolate in .NET)**
- Worth it when many different clients need very different shapes of the same graph.
- Costs: query depth/complexity limits (otherwise one query can DoS you); DataLoaders to avoid N+1; per-field authorisation; giving up HTTP caching; persisted queries to lock down production.

**gRPC**
- Contract-first `.proto` files, HTTP/2, binary Protobuf, and four call types (unary, server/client/bidi streaming).
- Great between services you own. Painful through some proxies and in browsers (gRPC-Web needed). Cloudflare and most PaaS proxies support HTTP/2 to the origin only with configuration (*check your platform*).
- On Windows desktop it works well as a client (`Grpc.Net.Client`), and over named pipes/Unix sockets for local helper processes.
- JSON transcoding (`Microsoft.AspNetCore.Grpc.JsonTranscoding`) can expose the same service as REST.

**tRPC**
- TS server functions called from a TS client with inferred types. No schema or codegen.
- Only sensible when *both* ends are TypeScript. Hono's `hc` client gives a similar experience on top of normal REST routes.

## Realtime: polling vs SSE vs WebSockets vs SignalR

| | Polling | **SSE** (Server-Sent Events) | WebSockets | **SignalR** |
|---|---|---|---|---|
| Direction | Client asks | Server → client | Both | Both (RPC-style) |
| Transport | HTTP | One long HTTP response (`text/event-stream`) | Upgraded TCP connection | WebSockets, falling back to SSE / long polling |
| Reconnect | n/a | Built into browsers' `EventSource`, with `Last-Event-ID` | DIY | Built-in automatic reconnect |
| Through proxies/CDNs | Easy | Easy (it's HTTP). Disable buffering | Usually fine; some corporate proxies break it | Same as its transport |
| .NET server | Any endpoint | **`TypedResults.ServerSentEvents` (new in .NET 10)** | `app.UseWebSockets()` | `AddSignalR`, hubs |
| Clients | Anything | Browsers, `HttpClient` + `SseParser` (.NET 9+) | Anything | JS, .NET, Java, Swift clients |
| Multi-instance | Free | Needs a fan-out (LISTEN/NOTIFY, pub/sub) | Same | Backplane (Redis/Valkey) or Azure SignalR Service |
| Use for | "Check for updates daily" | **Sync nudges, progress, live logs** | Games, collaborative editing, custom protocols | Two-way app messaging with groups, auth and reconnect done for you |

**Default for your apps:** the server only needs to say "you have changes, pull since cursor N". Use **SSE**: one-way and plain HTTP. Choose **SignalR** if you also want to send from client to server over the same connection, or need groups like "all devices of user X".

**Connection budget:** each open SSE/WebSocket connection holds a socket and a little memory. Kestrel handles many thousands per instance; the practical limits are file descriptors, proxy timeouts and the platform's connection caps (*measure on your host*). Desktop apps should open **one** connection per signed-in session, not one per window.

### SSE in .NET 10

Not run — check before use.
```csharp
// Server: per-user change notifications
builder.Services.AddSingleton<ChangeFeed>();

app.MapGet("/v1/me/events", (ClaimsPrincipal user, ChangeFeed feed, CancellationToken ct) =>
        TypedResults.ServerSentEvents(feed.Subscribe(user.FindFirstValue("sub")!, ct), eventType: "changed"))
   .RequireAuthorization();

public sealed record Changed(long Cursor);

public sealed class ChangeFeed
{
    private readonly ConcurrentDictionary<string, List<Channel<Changed>>> _subs = new();

    public async IAsyncEnumerable<Changed> Subscribe(string userId, [EnumeratorCancellation] CancellationToken ct)
    {
        var ch = Channel.CreateBounded<Changed>(new BoundedChannelOptions(16) { FullMode = BoundedChannelFullMode.DropOldest });
        var list = _subs.GetOrAdd(userId, _ => []);
        lock (list) list.Add(ch);
        try
        {
            await foreach (var item in ch.Reader.ReadAllAsync(ct)) yield return item;
        }
        finally { lock (list) list.Remove(ch); }
    }

    public void Publish(string userId, long cursor)
    {
        if (!_subs.TryGetValue(userId, out var list)) return;
        lock (list) foreach (var ch in list) ch.Writer.TryWrite(new Changed(cursor));
    }
}
```

- The framework serialises each item to JSON and sets the headers. For event IDs (resume via `Last-Event-ID`), yield `SseItem<T>` values with `EventId` set, and read `Request.Headers["Last-Event-ID"]` to replay.
- Pass the endpoint's `CancellationToken` so the stream ends when the client disconnects.
- Send a heartbeat every 15–30 s (a comment line or a `ping` event) so idle proxies don't cut the stream. With `IAsyncEnumerable`, merge a timer into the stream.
- Response compression and some CDNs **buffer** SSE. Exclude `text/event-stream` from compression; check the platform docs.
- This in-memory feed works for **one instance**. With several, fan out through Postgres `LISTEN/NOTIFY` (below) or Redis/Valkey pub/sub (see [[Caching and Scaling Just Enough]]).

Not run — check before use.
```csharp
// WPF client: read the stream with System.Net.ServerSentEvents
using var req = new HttpRequestMessage(HttpMethod.Get, "https://api.example.com/v1/me/events");
req.Headers.Authorization = new("Bearer", await tokens.GetAccessTokenAsync());
using var resp = await http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);
await using var stream = await resp.Content.ReadAsStreamAsync(ct);
await foreach (var evt in SseParser.Create(stream).EnumerateAsync(ct))
{
    var changed = JsonSerializer.Deserialize<Changed>(evt.Data, JsonSerializerOptions.Web)!;
    await sync.PullSinceAsync(changed.Cursor, ct);
}
// Wrap this in a reconnect loop with backoff + jitter, and do a full pull after reconnecting.
```

Not run — check before use.
```csharp
// Reconnect loop with capped exponential backoff + full jitter
async Task RunEventsAsync(CancellationToken ct)
{
    var attempt = 0;
    while (!ct.IsCancellationRequested)
    {
        try
        {
            await sync.PullSinceAsync(lastCursor, ct);      // catch up first
            await ListenOnceAsync(ct);                      // the block above
            attempt = 0;                                    // clean close: reset
        }
        catch (Exception ex) when (ex is HttpRequestException or IOException)
        {
            var capMs = Math.Min(60_000, 1_000 * (1 << Math.Min(attempt++, 6)));
            await Task.Delay(Random.Shared.Next(capMs), ct);   // full jitter avoids thundering herds after deploys
        }
    }
}
```

### Multi-instance fan-out with Postgres LISTEN/NOTIFY

Not run — check before use.
```csharp
// After saving a sync push: notify all API instances (payload limit is ~8,000 bytes; send IDs only)
await db.Database.ExecuteSqlAsync($"select pg_notify('changes', {userId + ":" + newCursor})", ct);

// One background listener per instance relays into the local ChangeFeed
public sealed class PgChangeListener(IConfiguration cfg, ChangeFeed feed, ILogger<PgChangeListener> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            try
            {
                await using var conn = new NpgsqlConnection(cfg.GetConnectionString("Default"));   // a dedicated, non-pooled-through-PgBouncer connection
                await conn.OpenAsync(stop);
                conn.Notification += (_, e) =>
                {
                    var parts = e.Payload.Split(':');
                    if (parts.Length == 2 && long.TryParse(parts[1], out var c)) feed.Publish(parts[0], c);
                };
                await using (var cmd = new NpgsqlCommand("listen changes", conn)) await cmd.ExecuteNonQueryAsync(stop);
                while (!stop.IsCancellationRequested) await conn.WaitAsync(stop);
            }
            catch (Exception ex) when (!stop.IsCancellationRequested)
            {
                log.LogWarning(ex, "LISTEN connection dropped; retrying");
                await Task.Delay(TimeSpan.FromSeconds(5), stop);
            }
        }
    }
}
```

`LISTEN` doesn't work through PgBouncer in transaction-pooling mode; connect directly (see [[Databases SQL Engines and NoSQL]]). Notifications are lost while a listener is disconnected, which is fine because pushes are hints.

### Raw WebSockets (when you need your own protocol)

Not run — check before use.
```csharp
app.UseWebSockets(new WebSocketOptions { KeepAliveInterval = TimeSpan.FromSeconds(30) });

app.Map("/ws", async (HttpContext http, CancellationToken ct) =>
{
    if (!http.WebSockets.IsWebSocketRequest) return Results.BadRequest();
    if (http.User.Identity?.IsAuthenticated != true) return Results.Unauthorized();
    using var ws = await http.WebSockets.AcceptWebSocketAsync();
    var buffer = new byte[4096];
    while (ws.State == WebSocketState.Open)
    {
        var r = await ws.ReceiveAsync(buffer, ct);
        if (r.MessageType == WebSocketMessageType.Close) break;
        if (r.Count > 0) await ws.SendAsync(buffer.AsMemory(0, r.Count), r.MessageType, r.EndOfMessage, ct);   // echo
    }
    return Results.Empty;
}).RequireAuthorization();
```

You now own framing, message size limits, auth refresh, reconnect and backpressure. That's why SignalR exists.

### SignalR

Not run — check before use.
```csharp
builder.Services.AddSignalR(o => o.MaximumReceiveMessageSize = 32 * 1024);
builder.Services.AddSingleton<IUserIdProvider, SubClaimUserIdProvider>();   // map "sub" -> Clients.User(...)

// WebSockets can't send Authorization headers from browsers: SignalR passes ?access_token=
builder.Services.Configure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, o =>
{
    o.Events = new JwtBearerEvents
    {
        OnMessageReceived = ctx =>
        {
            var token = ctx.Request.Query["access_token"];
            if (!string.IsNullOrEmpty(token) && ctx.HttpContext.Request.Path.StartsWithSegments("/hubs"))
                ctx.Token = token;
            return Task.CompletedTask;
        }
    };
});

app.MapHub<SyncHub>("/hubs/sync").RequireAuthorization();

public sealed class SyncHub : Hub
{
    public Task Ping(string deviceId) => Clients.Caller.SendAsync("pong", deviceId);
}

public sealed class SubClaimUserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext c) => c.User?.FindFirst("sub")?.Value;
}

// Anywhere on the server (e.g. after a sync push is saved):
// await hubContext.Clients.User(userId).SendAsync("changed", newCursor);
```

Not run — check before use.
```csharp
// .NET client (Microsoft.AspNetCore.SignalR.Client) in the desktop app
var conn = new HubConnectionBuilder()
    .WithUrl("https://api.example.com/hubs/sync", o => o.AccessTokenProvider = () => tokens.GetAccessTokenAsync())
    .WithAutomaticReconnect()
    .Build();
conn.On<long>("changed", cursor => _ = sync.PullSinceAsync(cursor, CancellationToken.None));
conn.Reconnected += _ => sync.PullSinceAsync(lastCursor, CancellationToken.None);  // catch up on missed pushes
await conn.StartAsync();
```

- Because `MapInboundClaims = false` keeps `sub` unrenamed, SignalR's default user ID provider (which reads the name-identifier claim) returns null. Hence the custom `IUserIdProvider`.
- Tokens in query strings can land in proxy logs. Keep access tokens short-lived and scrub `access_token` from your request logs.
- `WithAutomaticReconnect()` defaults to retry delays of 0, 2, 10 and 30 seconds, then stops; pass a custom `IRetryPolicy` for "retry forever with jitter" in a tray app.
- **Scale-out:** `AddSignalR().AddStackExchangeRedis(cs)` adds a Redis/Valkey backplane (package `Microsoft.AspNetCore.SignalR.StackExchangeRedis`). Or use **Azure SignalR Service** (`AddAzureSignalR()`), which also offloads the connections. Sticky sessions are required for non-WebSocket transports without the Azure service.

### Realtime rules
- **Pushes are hints, the pull is the truth.** After any reconnect, do a normal cursor pull. Never rely on having received every message.
- Add jittered backoff to reconnects. Otherwise 5,000 clients reconnecting at the same second after a deploy hammer you.
- Send heartbeats, or rely on the transport's keep-alive, so idle proxies don't cut connections.
- Caddy proxies WebSockets and SSE without special config. Some CDNs buffer SSE, so check the platform.
- Re-check authorisation on long-lived connections: when a token expires or a user is disabled, close the stream (check expiry on each heartbeat).
- Never push secrets or full records. Push "something changed" and let the authorised pull fetch data.

## Decision guide

| If… | Then… |
|---|---|
| The client only needs to know "something changed" | SSE + cursor pull |
| The client also sends frequent small messages (presence, typing, game state) | SignalR, or WebSockets for a custom binary protocol |
| You run one instance | In-memory `ChangeFeed` |
| You run 2+ instances on one Postgres | `LISTEN/NOTIFY` fan-out |
| You already run Redis/Valkey | Pub/sub or the SignalR Redis backplane |
| You're on Azure with many connections | Azure SignalR Service |
| A third party will build on your API | REST + OpenAPI + versioning policy ([[Designing APIs and SDKs]]) |
| Both ends are TypeScript | Hono RPC or tRPC |
| Two of your own services stream data | gRPC |

## Worked example

**Goal:** an example desktop or mobile app's API must (1) tell old clients to update with a machine-readable error, (2) push "new version available" and "profile changed on another PC" over one SSE stream with heartbeats, and (3) let the web dashboard show the same events. ASP.NET Core 10 on one instance, LISTEN/NOTIFY ready for two.

**Step 1 — minimum client version as middleware.** The app sends `User-Agent: ExampleApp/2.3.1 (Windows 10.0.26100)`.

Not run — check before use.
```csharp
app.Use(async (ctx, next) =>
{
    var ua = ctx.Request.Headers.UserAgent.ToString();
    var m = System.Text.RegularExpressions.Regex.Match(ua, @"^ExampleApp/(\d+\.\d+\.\d+)");
    if (m.Success && Version.Parse(m.Groups[1].Value) < MinClient.Version && !ctx.Request.Path.StartsWithSegments("/v1/updates"))
    {
        ctx.Response.StatusCode = StatusCodes.Status426UpgradeRequired;
        await ctx.Response.WriteAsJsonAsync(new
        {
            type = "https://example.com/problems/client-too-old",
            title = "Please update the app",
            status = 426,
            minVersion = MinClient.Version.ToString(),
            downloadUrl = "https://example.com/download"
        }, contentType: "application/problem+json");
        return;
    }
    if (m.Success && Version.Parse(m.Groups[1].Value) < MinClient.Deprecated)
    {
        ctx.Response.Headers["Deprecation"] = "@1767225600";                          // RFC 9745 structured date (2026-01-01)
        ctx.Response.Headers["Sunset"] = "Thu, 01 Apr 2027 00:00:00 GMT";              // RFC 8594
    }
    await next();
});
static class MinClient { public static readonly Version Version = new(2, 0, 0); public static readonly Version Deprecated = new(2, 2, 0); }
```

Unversioned callers (scripts, the web dashboard) pass through; only the desktop app is gated.

**Step 2 — one SSE stream with typed events and a heartbeat.** Merge the user's change feed with a 20-second ticker so proxies never see an idle stream.

Not run — check before use.
```csharp
app.MapGet("/v1/me/events", (ClaimsPrincipal user, ChangeFeed feed, CancellationToken ct) =>
    TypedResults.ServerSentEvents(Merge(user.FindFirstValue("sub")!, feed, ct)))
   .RequireAuthorization();

static async IAsyncEnumerable<SseItem<object>> Merge(string sub, ChangeFeed feed, [EnumeratorCancellation] CancellationToken ct)
{
    var events = Channel.CreateBounded<SseItem<object>>(32);
    _ = Task.Run(async () =>
    {
        await foreach (var c in feed.Subscribe(sub, ct))
            await events.Writer.WriteAsync(new SseItem<object>(c, "changed") { EventId = c.Cursor.ToString() }, ct);
    }, ct);
    _ = Task.Run(async () =>
    {
        using var t = new PeriodicTimer(TimeSpan.FromSeconds(20));
        while (await t.WaitForNextTickAsync(ct))
            await events.Writer.WriteAsync(new SseItem<object>(new { }, "ping"), ct);
    }, ct);
    await foreach (var e in events.Reader.ReadAllAsync(ct)) yield return e;
}
// When CI publishes a release: feed.PublishAll(new UpdateAvailable("2.4.0")) → event type "update"
```

**Step 3 — the WPF client** handles three event types: `changed` → pull since cursor; `update` → show the update banner (Velopack checks the feed; see [[Auto-Update Options]]); `ping` → reset an idle timer that reconnects if 60 s pass silently.

**Step 4 — the web dashboard (TypeScript).** Browsers can't set an `Authorization` header on `EventSource`, so the dashboard uses its cookie session (same site), not a bearer token in the URL.

Not run — check before use.
```ts
const es = new EventSource("/v1/me/events", { withCredentials: true });
es.addEventListener("changed", (e) => refreshProfiles(JSON.parse((e as MessageEvent).data).cursor));
es.addEventListener("update", (e) => showBanner(`Version ${JSON.parse((e as MessageEvent).data).version} is out`));
es.addEventListener("error", () => console.warn("events reconnecting"));   // EventSource retries by itself, sending Last-Event-ID
```

On the server, accept either the cookie scheme (dashboard) or the bearer scheme (desktop) on this route with a policy scheme ([[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]).

**Step 5 — idempotent profile upload from flaky Wi-Fi.** `POST /v1/me/profiles` with `Idempotency-Key: <uuid generated when the user clicked Save>`; the filter above replays the first response if the app retries.

**Step 6 — check behind Caddy and Cloudflare.** `curl.exe -N -H "Authorization: Bearer $t" https://api.example.com/v1/me/events` should print `event: ping` every 20 s. If nothing arrives, compression or a proxy is buffering: exclude `text/event-stream` from `encode` in Caddy.

## Pitfalls
- **Returning 403 for other users' objects** leaks existence. Fix: 404.
- **Offset paging on sync** skips rows under concurrent writes. Fix: revision cursor.
- **No idempotency** on create endpoints: duplicate devices/orders after retries. Fix: `Idempotency-Key` + unique constraints.
- **Clients matching error text.** Fix: stable `type` URIs.
- **Breaking changes inside `/v1`** (renaming a field). Fix: add the new field, keep the old one, retire in `/v2`.
- **In-memory push with two instances**: half the clients never hear about changes. Fix: fan-out.
- **SSE behind compression** never delivers events. Fix: exclude `text/event-stream`.
- **Reconnect storms after a deploy.** Fix: full jitter, and stagger instance restarts.

## Checklist
- [ ] Every error is `application/problem+json` with a stable `type`
- [ ] Lists use cursor paging with a capped `limit`
- [ ] Create/charge endpoints accept `Idempotency-Key`
- [ ] Shared objects use ETag + `If-Match`
- [ ] Clients send a version in `User-Agent`; server can say "too old"
- [ ] Realtime connections authenticate, heartbeat and re-check expiry
- [ ] Multi-instance fan-out in place before scaling out

## Quick reference

| Header | Purpose |
|---|---|
| `Idempotency-Key` | Retry-safe POST |
| `ETag` / `If-Match` / `If-None-Match` | Concurrency and caching |
| `Retry-After` | With 429 and 503 |
| `Location` | With 201 and 202 |
| `Deprecation` (RFC 9745), `Sunset` (RFC 8594) | Retiring endpoints |
| `Last-Event-ID` | SSE resume |
| `Content-Type: application/problem+json` | Errors (RFC 9457) |

## FAQ

**How many SSE connections can one small VPS hold?** Thousands per Kestrel instance on a 2–4 GB box is realistic; the limits are file descriptors (`ulimit -n`), proxy timeouts and memory per connection. Measure with k6's SSE/WebSocket support before relying on a number ([[Caching and Scaling Just Enough]]).

**SSE or SignalR for a sync app such as a notes or habit tracker?** SSE: the server only says "pull since N". SignalR adds value when clients also send frequent messages or you need groups and managed reconnect.

**Does realtime cost extra on PaaS platforms?** Long-lived connections keep instances "active" (Azure Container Apps bills active time; scale-to-zero stops working). On a VPS it's free. Azure SignalR Service has its own per-unit pricing (**unverified**).

**Should I version with headers or paths?** Paths (`/v1`) for a solo API: visible in logs, easy to route, easy to retire. Add `Deprecation`/`Sunset` headers when retiring.

**What's the right error format for a Roblox game's HTTP calls?** The same RFC 9457 JSON; Luau's `HttpService:JSONDecode` reads it fine. Keep `type` stable so the game script can branch on it.

**How long should idempotency keys be kept?** 24 hours covers client retries; purge daily. For payments, the provider's own idempotency (Stripe `Idempotency-Key`) handles the money side.

**Is GraphQL worth it for a public leaderboard API?** No. A couple of cacheable REST endpoints (`/top`, `/me`, `/around/{id}`) are faster, cacheable at the CDN and easier to rate-limit.

**What happens to pushes during a deploy?** Connections drop and clients reconnect with jittered backoff, then do a full cursor pull. Nothing is lost because pushes are hints.

## What great looks like

| Area | Acceptance check |
|---|---|
| Contract | An OpenAPI document is generated from code in CI and diffed against the last release; breaking changes fail the build unless the version changes |
| Errors | Every non-2xx is `application/problem+json` with a stable `type`; a test asserts it for validation, auth, not-found, conflict and rate-limit cases |
| Retries | Create/charge endpoints are safe to retry (idempotency key or natural unique key); tested by sending the same request twice concurrently |
| Lists | Cursor pagination with a capped `limit`; stable ordering on a unique key |
| Concurrency | Shared, editable objects use ETag/`If-Match` (or a `version` column); a lost-update test fails without it |
| Timeouts | Every outbound call has a timeout; every inbound route has a server timeout or cancellation |
| Realtime | Connections authenticate, re-check token expiry, send heartbeats, and the client resyncs with a cursor pull after every reconnect |
| Scale-out | Fan-out works with two instances (tested); reconnects use jittered backoff |
| Docs | Each endpoint documents auth, rate limit, idempotency behaviour and error types |

**Version note:** ASP.NET Core 11 (released 2026-11-10, STS) generates **OpenAPI 3.2** documents by default, listed as a breaking change in its release notes; ASP.NET Core 10 (LTS) emits OpenAPI 3.1. Pin the version your client generators support.

## SSE and WebSockets in Node and Python

Not run — check before use.
```ts
// Hono: SSE "you have changes" nudges (works on Node and Workers)
import { streamSSE } from "hono/streaming";

app.get("/v1/sync/events", requireUser, (c) => {
  const userId = c.get("user").id;
  return streamSSE(c, async (stream) => {
    let alive = true;
    stream.onAbort(() => { alive = false; unsubscribe(); });
    const unsubscribe = bus.subscribe(`user:${userId}`, (cursor: string) =>
      stream.writeSSE({ event: "changed", data: JSON.stringify({ cursor }), id: cursor }));
    while (alive) {
      await stream.writeSSE({ event: "ping", data: "" });   // heartbeat keeps proxies from closing idle streams
      await stream.sleep(25_000);
    }
  });
});
```

Not run — check before use.
```python
# FastAPI: SSE with a plain StreamingResponse (sse-starlette is an alternative package)
import asyncio, json
from fastapi import Request
from fastapi.responses import StreamingResponse

@app.get("/v1/sync/events")
async def events(request: Request, user=Depends(current_user)):
    queue = bus.subscribe(f"user:{user.id}")                 # asyncio.Queue fed by Redis/Valkey pub/sub or LISTEN/NOTIFY
    async def gen():
        try:
            while not await request.is_disconnected():
                try:
                    cursor = await asyncio.wait_for(queue.get(), timeout=25)
                    yield f"id: {cursor}\nevent: changed\ndata: {json.dumps({'cursor': cursor})}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"                         # comment line = heartbeat
        finally:
            bus.unsubscribe(f"user:{user.id}", queue)
    return StreamingResponse(gen(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
```

WebSockets: Fastify uses `@fastify/websocket` (built on `ws`); FastAPI has `@app.websocket(...)` from Starlette; on Cloudflare, **Durable Objects** hold WebSockets per room with the hibernation API so idle connections don't bill CPU.

## Hosted realtime services

| Service type | Examples | When it's worth paying |
|---|---|---|
| Pub/sub channels with presence | Ably, Pusher Channels, PubNub | Many browser/mobile clients, global fan-out, no wish to run sockets |
| Postgres-change streams | Supabase Realtime, Electric (sync), Neon logical replication consumers | Your data already lives there |
| Collaborative state (CRDT rooms) | Liveblocks, Y-Sweet / Yjs servers, PartyKit (Cloudflare) | Multiplayer editors, cursors, whiteboards |
| Stateful edge rooms | Cloudflare Durable Objects | Per-room authority (game lobbies, chat rooms) at low cost |

Pricing for all of these changes often (**unverified**); model concurrent connections and messages per month before choosing.

## Second worked example — indie game lobby and matchmaking

**Situation (example):** a small co-op game (2–4 players) needs lobbies with invite codes, ready checks and "match found" notifications; gameplay itself runs peer-hosted or on a dedicated server. See [[Game Backends beyond Roblox]] and [[Multiplayer Netcode]].

1. **REST for state changes:** `POST /v1/lobbies` (idempotency key), `POST /v1/lobbies/{code}/join`, `POST /v1/lobbies/{id}/ready`. Lobby state lives in Postgres or a Durable Object, never only in a socket.
2. **WebSocket (or SSE) for updates:** clients subscribe to `lobby:{id}`; the server pushes the full lobby snapshot with a `version` number on every change. Clients discard snapshots older than the one they hold.
3. **Authority on the server:** "start game" is accepted only from the host and only when all players are ready, checked server-side with a version guard (`update lobbies set state='starting' where id=$1 and version=$2`).
4. **Heartbeats and presence:** clients ping every 10 s; a player missing 3 pings is marked away; the lobby closes after 10 minutes empty (scheduled job).
5. **Scale-out:** with several API instances, lobby events go through Valkey pub/sub; or put each lobby in one Durable Object so fan-out is local to that object.
6. **Platform identity:** players authenticate with platform tickets (Steam/Epic) verified server-side; invite codes are random, short-lived and rate-limited to stop guessing.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| WebSockets for one-way "data changed" notifications | SSE (or polling with ETags) |
| Treating pushed messages as the source of truth | Push = hint; pull with a cursor to reconcile |
| No heartbeat → proxies silently drop idle connections after 60–100 s | Heartbeat every 15–30 s |
| Auth token checked only at connect, never again | Re-check expiry; close with a specific code when it lapses |
| 200 with `{ "error": ... }` bodies | Proper status codes + ProblemDetails |
| Offset pagination for feeds/sync | Cursor/keyset pagination |
| GraphQL "because it's modern" for a two-client app | REST until a concrete need appears |
| Building realtime on a scale-to-zero/serverless platform without checking connection limits | Always-on instances, Durable Objects or a hosted realtime service |

## More FAQ

**What does a Discord bot dashboard need for live updates?** Usually nothing realtime: refetch on focus and after saves. For live moderation feeds, SSE from the API, fed by the bot via pub/sub. Background: [[Discord Bot Architecture and Scaling]].

**Webhooks vs SSE for telling *other servers* about changes?** Webhooks for server-to-server (see [[Webhooks Receiving and Sending Reliably]]); SSE/WebSockets for your own connected clients.

**gRPC for mobile apps?** Possible (gRPC-Web/Connect), but REST + JSON is simpler to debug and cache. Use gRPC between your own backend services when you need streaming and strict contracts.

## Unverified / changes fast
- ASP.NET Core 11 OpenAPI 3.2 default (from release coverage, 2026-11).
- Hosted realtime service pricing; Durable Objects WebSocket hibernation API details.
- The status of the IETF `Idempotency-Key` header draft.
- SignalR `WithAutomaticReconnect` default delays (from memory of the docs; check your client version).
- Which CDNs/platforms buffer SSE by default.
- Testcontainers/EF details are in the ASP.NET note; `SseItem<T>` API shape is from the .NET 10 docs and third-party posts.
- `TypedResults.ServerSentEvents` overload accepting `IAsyncEnumerable<SseItem<T>>` with per-item event types (check the .NET 10 API docs).
- RFC 9745 `Deprecation` header value format (structured-field date `@<unix-seconds>` as remembered).

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe dated API versions and idempotency keys; Supabase Realtime (Elixir channels over Postgres); Discord's realtime gateway scale.
- [[Standards, RFCs and Specs Every App Developer Meets]] — section 1 (HTTP and API design): RFC 9110, 9457, 8594, 9745, and the Idempotency-Key draft status.
- [[Reference Repos - Backends and APIs]] — Hono examples and ASP.NET Core samples with SignalR.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — exponential backoff with full jitter for reconnects.
- WHATWG HTML spec, server-sent events — https://html.spec.whatwg.org/multipage/server-sent-events.html
- ASP.NET Core SignalR docs — https://learn.microsoft.com/en-us/aspnet/core/signalr/introduction
- RFC 9457 Problem Details — https://www.rfc-editor.org/rfc/rfc9457

## Sources
- https://learn.microsoft.com/aspnet/core/release-notes/aspnetcore-11 and InfoQ coverage (2026-11) — ASP.NET Core 11 OpenAPI 3.2 default, SignalR auth refresh (searched 2026-12-01)
- https://learn.microsoft.com/dotnet/api/microsoft.aspnetcore.http.typedresults.serversentevents — .NET 10 SSE result (checked 2026-11)
- https://learn.microsoft.com/aspnet/core/release-notes/aspnetcore-10.0 — SSE and OpenAPI changes in ASP.NET Core 10 (checked 2026-11)
- https://khalidabuhakmeh.com/server-sent-events-in-aspnet-core-and-dotnet-10 — SSE walkthrough (checked 2026-11)
- https://dev.to/antonmartyniuk/real-time-server-sent-events-in-aspnet-core-and-net-10-349b — SSE examples (checked 2026-11)
- https://github.com/dotnet/aspnetcore/issues/56172 — SSE API design issue (checked 2026-11)
- https://www.rfc-editor.org/rfc/rfc9457 — Problem Details for HTTP APIs (checked 2026-11)
- https://www.rfc-editor.org/rfc/rfc8594 — Sunset header (checked 2026-11)
- https://www.rfc-editor.org/rfc/rfc9745 — Deprecation header (checked 2026-11)
- https://www.npmjs.com/package/@hono/zod-openapi — Hono OpenAPI tooling (checked 2026-11)

## Related
- [[Discord Bot Architecture and Scaling]] · [[Game Backends beyond Roblox]] · [[Webhooks Receiving and Sending Reliably]]
- [[Backend & Data MOC]] · [[ASP.NET Core Minimal API Zero to Deployed]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[Offline-first and Sync]] · [[Schema Design Indexes and Migrations]] · [[Caching and Scaling Just Enough]]
- [[Webhooks Receiving and Sending Reliably]] · [[API Security Hardening Checklist]] · [[Designing APIs and SDKs]]
- [[Error Handling Result Types and Resilience]] · [[IPC and Background Workers]] · [[Multiplayer Netcode]]
- [[Sync Engines for Local-First Apps - Server Side]] — push/pull change feed that these pokes trigger
