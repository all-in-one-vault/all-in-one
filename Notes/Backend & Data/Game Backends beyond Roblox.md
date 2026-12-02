---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, backend, gamedev, leaderboards, matchmaking, cloud-saves, steamworks, nakama, playfab]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Backend services for PC and mobile games outside Roblox: what Steamworks gives free (auth tickets, leaderboards, lobbies, Steam Cloud), Nakama (Apache-2.0, Heroic Cloud), PlayFab, Unity Gaming Services and EOS compared, and an own ASP.NET Core 10 game backend with Steam ticket sign-in, cheat-resistant leaderboards (Postgres or Valkey sorted sets), a matchmaker loop, versioned cloud saves and privacy-safe, anti-cheat-friendly telemetry."
use-when: ["adding leaderboards, lobbies, matchmaking or cloud saves to a Godot, Unity or Unreal game", "deciding between Steamworks, Nakama, PlayFab, Unity Gaming Services, EOS or your own server", "verifying Steam players on your own backend", "stopping fake leaderboard scores", "sending game telemetry without upsetting anti-cheat or GDPR", "planning the backend for a co-op or competitive indie game"]
stack: [csharp, dotnet, aspnet-core, efcore, postgres, valkey, steamworks, nakama, playfab, typescript, godot, unity]
level: intermediate
---

# Game Backends beyond Roblox

> [!summary] TL;DR
> - **Steam game? Use Steamworks first.** It is free with your app: auth tickets, stats/achievements, leaderboards, lobbies, Steam Cloud saves, Steam Datagram Relay. Add your own backend only for things Steam can't do (cross-platform, custom economy, server-validated scores).
> - **Need cross-platform accounts + leaderboards + matchmaking + realtime?** **Nakama** (Apache-2.0, self-host on a VPS, or Heroic Cloud priced by CPU) is the most complete open option. **PlayFab** is feature-rich but its free Development Mode limits are reported inconsistently (100k players on the pricing page vs a reported 2026 cut to 1,000 MAU), so **check before committing**. **EOS** is free for accounts, lobbies, P2P and Easy Anti-Cheat.
> - **Own ASP.NET Core backend** is right for one or two services (leaderboard + cloud saves): Steam ticket → `ISteamUserAuth/AuthenticateUserTicket` → your JWT; Postgres for saves/scores; Valkey sorted sets once boards get big.
> - **Leaderboards are cheated within days of launch.** Never trust a client-submitted score alone: server-issued run tokens, plausibility limits, replay/input checks where possible, and **shadow-banning** (flagged scores visible only to their owner).
> - **Telemetry:** send from your own game process over HTTPS, opt-in, no hardware IDs; never read other processes or inject anything. Anti-cheat compatibility rules: [[Anti-Cheat Compatibility Checklist]].

## Use this note when
- Your game (not a Roblox experience) needs online features.
- You're choosing a game backend service, or deciding to write one.
- Leaderboards or saves need to be trustworthy.
- Wrong note? Netcode, prediction, Steam lobbies in code, Photon/Mirror/FishNet: [[Multiplayer Netcode]]. Roblox: [[DataStores, Session Locking and ProfileStore]], [[MemoryStore and MessagingService]]. Local save formats and settings menus: [[Save Systems and Settings Menus]]. Selling on Steam: [[Publishing Indie Games]], [[Steam Tools Build Guide]]. Live events and analytics for games: [[Analytics, Live Ops and Events]].

## What a game backend does

| Service | Needed by | Steamworks | Nakama | PlayFab | Unity Gaming Services | EOS | Own server |
|---|---|---|---|---|---|---|---|
| Player identity | Everything online | Steam ID + auth tickets | Device/email/Steam/Apple/Google/custom | Many providers | Unity Authentication (Steam, Apple, Google…) | Epic account / Connect (any platform ID) | Steam ticket → your JWT |
| Leaderboards | Arcade, roguelites, racing | Yes (client writes, or "trusted" via Web API, **check**) | Yes, authoritative option, tournaments | Yes (statistics + leaderboards) | Leaderboards | Leaderboards via Stats | Postgres / Valkey |
| Cloud saves | Most games | Steam Cloud (Auto-Cloud or API) | Storage engine (JSON objects with versions) | Player data / files | Cloud Save | Player Data Storage | R2 + Postgres metadata |
| Lobbies | Co-op, party games | `ISteamMatchmaking` lobbies | Groups/parties, match listing | Lobbies | Lobby | Lobbies | DIY |
| Matchmaking | Competitive | Lobby search filters only | Matchmaker with custom queries and hooks | Matchmaking queues | Matchmaker | Basic via lobbies/sessions | DIY loop |
| Realtime transport | Multiplayer | Steam Networking + SDR relay | Realtime sockets, authoritative matches (Go/TS/Lua) | Party (voice/chat), servers | Relay, Netcode | P2P relay | Your game server |
| Dedicated servers | Competitive shooters | No hosting | No (run your own) | Multiplayer Servers (750 free compute hours trial) | Multiplay (changed hands 2025, **unverified**) | No | Edgegap / VPS / Agones |
| Anti-cheat | Competitive | VAC (passive) | No | No | No | **Easy Anti-Cheat, free** (**check** terms) | No |
| Economy/IAP | F2P | Steam Inventory, microtransactions | Wallets, purchase validation | Economy v2 | Economy | Ecom (Epic store) | DIY |

## Options in more detail

### Steamworks (free with your Steam app)
- **Auth:** client calls `GetAuthTicketForWebApi("your-backend-identity")`; your server calls `ISteamUserAuth/AuthenticateUserTicket` on `partner.steam-api.com` with your **publisher Web API key**, the app ID, the hex ticket and the same identity string. The response includes `steamid` and `ownersteamid` (they differ under Family Sharing). Use one identity string per service that consumes tickets.
- **Ownership:** `ISteamUser/CheckAppOwnership` (publisher key) for DLC or paid-app checks server-side.
- **Leaderboards:** created in the Steamworks partner site or with `FindOrCreateLeaderboard`; client uploads with `UploadLeaderboardScore`. Client-written boards are trivially cheated; mark important boards as writable only via the Web API (the "trusted" setting, **check** current name) and have **your server** submit scores after validating them.
- **Steam Cloud:** Auto-Cloud (configure paths, zero code) or `ISteamRemoteStorage` file API. Free quota per user set in the partner site. Conflict UI is Steam's.
- **Lobbies:** `CreateLobby`, lobby metadata, `RequestLobbyList` with string/number/distance filters; combine with Steam Networking for P2P via relay (IP hidden). Code shapes in [[Multiplayer Netcode]].
- Limits: Steam users only. A cross-store game (Steam + Epic + Xbox) needs EOS, Nakama, PlayFab or your own layer on top.

### Nakama (Heroic Labs)
- Go server, **Apache-2.0**, Postgres or CockroachDB storage, runtime code in **TypeScript (Goja), Lua or Go**. Clients: Unity, Unreal, Godot, JS, .NET, C++, Defold and more.
- Leaderboards (incl. authoritative ones only the server can write, reset schedules via cron expressions), tournaments, storage engine with object versions and permissions, groups, chat, parties, matchmaker, server-authoritative realtime matches.
- **Heroic Cloud 2.0** shipped 2026-02; pricing scales with CPU and has no DAU/MAU/CCU limits (Heroic Labs' own description). A third-party figure says "from $600/month" (**unverified**, maybe stale). Self-host on a €10–20 VPS for an indie launch; enterprise clustering needs a commercial licence per some sources (**unverified**).
- Hiro (paid add-on) gives ready game systems (economy, inventory, achievements, event leaderboards); Satori is their LiveOps product.

### PlayFab (Microsoft)
- Accounts, player data, statistics/leaderboards, economy, CloudScript (Azure Functions), matchmaking, multiplayer servers, analytics.
- **Pricing conflict (2026-11):** the official page lists Development Mode "up to 10 titles with up to 100k players per title"; a competitor's blog (2026-03) says Development Mode dropped to **1,000 MAU** before Live Mode charges; an Azure page says 10,000. Pay-as-you-go has no base fee; Standard/Premium plans exist ($400 / $8,000 per month per a third-party tracker, **unverified**). Read the official pricing page and your account's plan before launch.

### Unity Gaming Services and EOS
- **UGS:** Authentication, Cloud Save, Leaderboards, Lobby, Relay, Matchmaker, Cloud Code, Economy, Analytics; free allowances then per-use pricing (**re-check**). Natural if you're on Unity and want no server.
- **Epic Online Services:** free cross-platform accounts (Connect interface accepts Steam/PSN/Xbox/device IDs), lobbies, P2P relay, stats/leaderboards, player data storage, voice, and **Easy Anti-Cheat** at no cost. Engine-agnostic C SDK with C# wrapper. Good default for a cross-store game that wants anti-cheat.

## Decision guide

| If… | Then |
|---|---|
| Steam-only single-player with leaderboards and saves | Steamworks only; scores via your tiny backend if they matter |
| Steam co-op, friends invite friends | Steam lobbies + Steam Networking (P2P relay); no backend at all |
| Cross-store (Steam + Epic + mobile), accounts + friends + leaderboards | EOS (free) or Nakama (self-host) |
| Competitive with matchmaking and authoritative matches | Nakama (matchmaker + authoritative matches) or dedicated servers + your own matchmaker |
| Unity, want zero servers | Unity Gaming Services |
| Mobile F2P with economy and LiveOps | PlayFab or Nakama + Hiro/Satori (check pricing for both) |
| One or two services and you already run ASP.NET Core | Own backend (below) |
| Kernel-level anti-cheat needed | EOS Easy Anti-Cheat (or BattlEye, paid) |
| Godot | Nakama has an official Godot client; Steam via GodotSteam; EOS via community plugins (**check**) |

## Own backend (ASP.NET Core 10)

### Steam ticket → your JWT

Not run — check before use.
```csharp
// Game/SteamAuth.cs
public sealed class SteamAuthClient(HttpClient http, IConfiguration cfg)   // BaseAddress = https://partner.steam-api.com/
{
    public async Task<(ulong SteamId, ulong OwnerSteamId, bool VacBanned, bool PublisherBanned)?> AuthenticateAsync(string hexTicket, CancellationToken ct)
    {
        var url = $"ISteamUserAuth/AuthenticateUserTicket/v1/?key={cfg["Steam:PublisherKey"]}&appid={cfg["Steam:AppId"]}" +
                  $"&ticket={Uri.EscapeDataString(hexTicket)}&identity={Uri.EscapeDataString(cfg["Steam:Identity"]!)}";
        using var res = await http.GetAsync(url, ct);
        if (!res.IsSuccessStatusCode) return null;
        using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
        if (!doc.RootElement.GetProperty("response").TryGetProperty("params", out var p)) return null;   // "error" on failure
        if (p.GetProperty("result").GetString() != "OK") return null;
        return (ulong.Parse(p.GetProperty("steamid").GetString()!), ulong.Parse(p.GetProperty("ownersteamid").GetString()!),
                p.GetProperty("vacbanned").GetBoolean(), p.GetProperty("publisherbanned").GetBoolean());
    }
}

app.MapPost("/v1/auth/steam", async (SteamLogin req, SteamAuthClient steam, AppDb db, GameTokens tokens, CancellationToken ct) =>
{
    if (req.Ticket.Length is < 16 or > 4096) return Results.BadRequest();
    var r = await steam.AuthenticateAsync(req.Ticket, ct);
    if (r is null) return Results.Unauthorized();
    if (r.Value.PublisherBanned) return Results.Problem("Banned", statusCode: 403);

    var player = await db.Players.SingleOrDefaultAsync(p => p.SteamId == r.Value.SteamId, ct)
                 ?? db.Players.Add(new Player { Id = Guid.CreateVersion7(), SteamId = r.Value.SteamId, CreatedAt = DateTimeOffset.UtcNow }).Entity;
    player.LastSeenAt = DateTimeOffset.UtcNow;
    player.FamilyShared = r.Value.OwnerSteamId != r.Value.SteamId;
    await db.SaveChangesAsync(ct);
    return Results.Ok(new { token = tokens.Issue(player.Id, TimeSpan.FromHours(12)), playerId = player.Id });
}).AllowAnonymous().RequireRateLimiting("auth");

public sealed record SteamLogin(string Ticket);   // hex string from GetAuthTicketForWebApi
```

The publisher key is a server secret (env var / secret store). Never ship it in the game. The game client calls `GetAuthTicketForWebApi("your-backend-identity")` and waits for the `GetTicketForWebApiResponse_t` callback before sending the hex ticket.

### Leaderboards that resist cheating

Approach in order of strength:
1. **Server-authoritative:** the score is computed by your server (dedicated server or authoritative match) — the client never submits it.
2. **Replay verification:** the client uploads the seed + input log; a headless build re-simulates and computes the score (works for deterministic games: puzzle, rhythm, roguelite with fixed-step logic).
3. **Plausibility + run tokens:** the server issues a run token at start (`run_id`, seed, start time, mode); at the end the client submits score + duration + a few stats; the server rejects impossible values (score per second above the designer's max, duration shorter than the minimum route, stats inconsistent with score) and one-use tokens stop replays.
4. **Shadow-ban** anything suspicious: the player still sees their score on the board; nobody else does. Cheaters don't learn which check caught them.

Client-side "signing" with a key inside the game binary does not stop cheaters (the key gets extracted); it only stops casual request editing.

Not run — check before use.
```csharp
// Game/Leaderboards.cs — Postgres version (fine to millions of rows with the right index)
// create table runs (id uuid primary key, player_id uuid not null, board text not null, seed bigint not null,
//   started_at timestamptz not null, finished_at timestamptz, score bigint, flagged boolean not null default false);
// create table scores (board text, season int, player_id uuid, score bigint not null, run_id uuid not null,
//   achieved_at timestamptz not null, shadow boolean not null default false, primary key (board, season, player_id));
// create index scores_rank on scores (board, season, score desc, achieved_at) where not shadow;

var game = app.MapGroup("/v1/game").RequireAuthorization("Player");

game.MapPost("/runs", async (StartRun req, ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
{
    if (!Boards.Exists(req.Board)) return Results.NotFound();
    var run = new Run { Id = Guid.CreateVersion7(), PlayerId = user.GetPlayerId(), Board = req.Board,
                        Seed = Random.Shared.NextInt64(), StartedAt = DateTimeOffset.UtcNow };
    db.Runs.Add(run);
    await db.SaveChangesAsync(ct);
    return Results.Ok(new { runId = run.Id, seed = run.Seed });
});

game.MapPost("/runs/{id:guid}/finish", async (Guid id, FinishRun req, ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
{
    var run = await db.Runs.SingleOrDefaultAsync(r => r.Id == id && r.PlayerId == user.GetPlayerId(), ct);
    if (run is null || run.FinishedAt is not null) return Results.Conflict();        // one-use token
    var now = DateTimeOffset.UtcNow;
    var serverDuration = now - run.StartedAt;
    var rules = Boards.Get(run.Board);

    var suspicious =
        req.Score < 0 || req.Score > rules.MaxScore ||
        serverDuration < rules.MinDuration ||
        Math.Abs((serverDuration - TimeSpan.FromMilliseconds(req.ClientDurationMs)).TotalSeconds) > 30 ||
        req.Score / Math.Max(1, serverDuration.TotalSeconds) > rules.MaxScorePerSecond ||
        !rules.StatsConsistent(req.Score, req.Stats);

    run.FinishedAt = now; run.Score = req.Score; run.Flagged = suspicious;
    var season = Seasons.Current(now);
    // Keep only the best score per player per season; shadow if flagged or player is shadow-banned
    await db.Database.ExecuteSqlAsync($"""
        insert into scores (board, season, player_id, score, run_id, achieved_at, shadow)
        values ({run.Board}, {season}, {run.PlayerId}, {req.Score}, {run.Id}, {now},
                {suspicious} or exists (select 1 from players where id = {run.PlayerId} and shadow_banned))
        on conflict (board, season, player_id) do update
          set score = excluded.score, run_id = excluded.run_id, achieved_at = excluded.achieved_at, shadow = excluded.shadow
          where excluded.score > scores.score
        """, ct);
    await db.SaveChangesAsync(ct);
    return Results.Ok(new { accepted = true });                                        // same answer even when shadowed
});

game.MapGet("/boards/{board}/top", async (string board, int? limit, AppDb db, CancellationToken ct) =>
{
    var season = Seasons.Current(DateTimeOffset.UtcNow);
    var rows = await db.Scores.AsNoTracking()
        .Where(s => s.Board == board && s.Season == season && !s.Shadow)
        .OrderByDescending(s => s.Score).ThenBy(s => s.AchievedAt)
        .Take(Math.Clamp(limit ?? 100, 1, 100))
        .Select(s => new { s.PlayerId, s.Player.DisplayName, s.Score }).ToListAsync(ct);
    return Results.Ok(rows.Select((r, i) => new { rank = i + 1, r.PlayerId, r.DisplayName, r.Score }));
});

game.MapGet("/boards/{board}/me", async (string board, ClaimsPrincipal user, AppDb db, CancellationToken ct) =>
{
    var season = Seasons.Current(DateTimeOffset.UtcNow);
    var me = await db.Scores.AsNoTracking().SingleOrDefaultAsync(s => s.Board == board && s.Season == season && s.PlayerId == user.GetPlayerId(), ct);
    if (me is null) return Results.Ok(new { rank = (int?)null });
    var better = await db.Scores.CountAsync(s => s.Board == board && s.Season == season && !s.Shadow
                                                 && (s.Score > me.Score || (s.Score == me.Score && s.AchievedAt < me.AchievedAt)), ct);
    return Results.Ok(new { rank = better + 1, me.Score });   // shadowed players still see a rank: their own view
});

public sealed record StartRun(string Board);
public sealed record FinishRun(long Score, long ClientDurationMs, Dictionary<string, long> Stats);
```

When boards reach millions of entries or you need "players around me" at high request rates, move the live board to **Valkey/Redis sorted sets** and keep Postgres as the record:

Not run — check before use.
```csharp
// Game/RedisBoard.cs — StackExchange.Redis; Valkey 8/9 is protocol-compatible
public sealed class RedisBoard(IConnectionMultiplexer mux)
{
    static string Key(string board, int season) => $"lb:{board}:{season}";
    public Task SubmitAsync(string board, int season, Guid player, long score) =>
        mux.GetDatabase().SortedSetAddAsync(Key(board, season), player.ToString(), score, SortedSetWhen.GreaterThan);  // keep best
    public async Task<long?> RankAsync(string board, int season, Guid player) =>
        await mux.GetDatabase().SortedSetRankAsync(Key(board, season), player.ToString(), Order.Descending) is { } r ? r + 1 : null;
    public Task<SortedSetEntry[]> AroundAsync(string board, int season, long rank0, int span = 5) =>
        mux.GetDatabase().SortedSetRangeByRankWithScoresAsync(Key(board, season), Math.Max(0, rank0 - span), rank0 + span, Order.Descending);
}
```

Ties: sorted sets order equal scores by member name. If ties matter, encode time into the score (`score * 1e6 + (maxTime - seconds)`), within double precision limits.

### Matchmaker loop (single instance, good to thousands of tickets)

Not run — check before use.
```csharp
// Game/Matchmaker.cs — tickets wait in memory; ratings widen with wait time; groups of N by region + mode
public sealed record Ticket(Guid PlayerId, string Region, string Mode, double Rating, DateTimeOffset At, TaskCompletionSource<MatchFound> Done);
public sealed record MatchFound(Guid MatchId, IReadOnlyList<Guid> Players, string ServerAddress);

public sealed class Matchmaker(IServerAllocator allocator, ILogger<Matchmaker> log) : BackgroundService
{
    private readonly List<Ticket> _queue = [];
    private readonly Lock _gate = new();
    public const int TeamSize = 4;

    public Task<MatchFound> EnqueueAsync(Ticket t, CancellationToken ct)
    {
        lock (_gate) { _queue.RemoveAll(x => x.PlayerId == t.PlayerId); _queue.Add(t); }
        ct.Register(() => { lock (_gate) _queue.Remove(t); t.Done.TrySetCanceled(); });
        return t.Done.Task;
    }

    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        while (await timer.WaitForNextTickAsync(stop))
        {
            List<List<Ticket>> groups = [];
            lock (_gate)
            {
                var now = DateTimeOffset.UtcNow;
                foreach (var pool in _queue.GroupBy(t => (t.Region, t.Mode)))
                {
                    var waiting = pool.OrderBy(t => t.At).ToList();
                    while (waiting.Count >= TeamSize)
                    {
                        var anchor = waiting[0];
                        var window = 100 + 25 * (now - anchor.At).TotalSeconds;        // ±100 rating, +25 per second waited
                        var picks = waiting.Where(t => Math.Abs(t.Rating - anchor.Rating) <= window).Take(TeamSize).ToList();
                        if (picks.Count < TeamSize) break;
                        groups.Add(picks);
                        foreach (var p in picks) { waiting.Remove(p); _queue.Remove(p); }
                    }
                }
            }
            foreach (var g in groups)
            {
                try
                {
                    var server = await allocator.AllocateAsync(g[0].Region, g[0].Mode, stop);   // Edgegap/Agones/own pool, or a P2P host
                    var match = new MatchFound(Guid.CreateVersion7(), g.Select(t => t.PlayerId).ToList(), server);
                    foreach (var t in g) t.Done.TrySetResult(match);
                }
                catch (Exception ex)
                {
                    log.LogError(ex, "Allocation failed; requeueing {Count}", g.Count);
                    lock (_gate) _queue.AddRange(g);
                }
            }
        }
    }
}
// Expose with a long-poll POST /v1/match (await EnqueueAsync with a 60 s timeout) or over SignalR/WebSocket.
// Multiple API instances: move tickets to Valkey (sorted set per pool) and run the loop on one leader.
```

Ratings: use **OpenSkill** or **Glicko-2** (libraries exist for C# and TS), updated by the server after each match result reported by the **game server**, never by clients.

### Cloud saves with conflict detection

Not run — check before use.
```csharp
// Game/CloudSaves.cs — metadata in Postgres, blob in R2; optimistic concurrency with ETag/If-Match
// create table saves (player_id uuid, slot text, version int not null, size int not null, sha256 bytea not null,
//   played_seconds bigint not null, device text not null, updated_at timestamptz not null, primary key (player_id, slot));
const int MaxSaveBytes = 2 * 1024 * 1024;

game.MapGet("/saves/{slot}", async (string slot, ClaimsPrincipal user, AppDb db, IObjectStore store, HttpContext http, CancellationToken ct) =>
{
    var meta = await db.Saves.AsNoTracking().SingleOrDefaultAsync(s => s.PlayerId == user.GetPlayerId() && s.Slot == slot, ct);
    if (meta is null) return Results.NotFound();
    http.Response.Headers.ETag = $"\"{meta.Version}\"";
    http.Response.Headers["X-Played-Seconds"] = meta.PlayedSeconds.ToString();
    var url = await store.PresignGetAsync($"saves/{meta.PlayerId}/{slot}/{meta.Version}", TimeSpan.FromMinutes(5), ct);
    return Results.Redirect(url);
});

game.MapPut("/saves/{slot}", async (string slot, HttpRequest req, ClaimsPrincipal user, AppDb db, IObjectStore store, CancellationToken ct) =>
{
    if (slot.Length > 32 || !slot.All(c => char.IsAsciiLetterOrDigit(c) || c == '-')) return Results.BadRequest();
    if (req.ContentLength is null or > MaxSaveBytes) return Results.StatusCode(413);
    var playerId = user.GetPlayerId();
    var ifMatch = req.Headers.IfMatch.ToString().Trim('"');                    // "" for first save, else the version you loaded
    using var ms = new MemoryStream();
    await req.Body.CopyToAsync(ms, ct);
    var bytes = ms.ToArray();

    var meta = await db.Saves.SingleOrDefaultAsync(s => s.PlayerId == playerId && s.Slot == slot, ct);
    var current = meta?.Version.ToString() ?? "";
    if (ifMatch != current)
        return Results.Json(new { conflict = true, serverVersion = meta?.Version, serverPlayedSeconds = meta?.PlayedSeconds,
                                  serverDevice = meta?.Device, serverUpdatedAt = meta?.UpdatedAt }, statusCode: 412);

    var version = (meta?.Version ?? 0) + 1;
    await store.PutAsync($"saves/{playerId}/{slot}/{version}", bytes, "application/octet-stream", ct);  // immutable per version
    meta ??= db.Saves.Add(new Save { PlayerId = playerId, Slot = slot }).Entity;
    meta.Version = version; meta.Size = bytes.Length; meta.Sha256 = SHA256.HashData(bytes);
    meta.PlayedSeconds = long.Parse(req.Headers["X-Played-Seconds"].FirstOrDefault() ?? "0");
    var device = req.Headers["X-Device-Name"].FirstOrDefault() ?? "unknown";
    meta.Device = device.Length > 40 ? device[..40] : device;
    meta.UpdatedAt = DateTimeOffset.UtcNow;
    await db.SaveChangesAsync(ct);   // concurrent PUTs: add a concurrency token on Version (IsConcurrencyToken) to turn the race into 412
    // Lifecycle rule on the bucket (or a job) keeps the last 5 versions per slot
    return Results.Ok(new { version });
});
```

Client UX on `412`: "Cloud save from **Desktop-PC**, 3 h 12 m played, 2026-11-27 21:04 vs this device, 2 h 50 m played — keep which?" Never auto-overwrite the one with more play time without asking; offer both. Compress saves (Brotli) before upload and include a format version inside the blob ([[Save Systems and Settings Menus]]).

### Nakama equivalent (TypeScript runtime)

Not run — check before use.
```ts
// nakama/modules/index.ts — compiled to JS and loaded by Nakama's TS runtime
const BOARD = "weekly_score";

function rpcSubmitScore(ctx: nkruntime.Context, logger: nkruntime.Logger, nk: nkruntime.Nakama, payload: string): string {
  const { score, durationMs, runId } = JSON.parse(payload) as { score: number; durationMs: number; runId: string };
  if (!Number.isInteger(score) || score < 0 || score > 5_000_000) throw new Error("invalid score");
  if (durationMs < 30_000 || score / (durationMs / 1000) > 2_000) {
    logger.warn("suspicious score %d from %s", score, ctx.userId);
    return JSON.stringify({ accepted: true });           // shadow: accept silently, don't write
  }
  nk.leaderboardRecordWrite(BOARD, ctx.userId!, ctx.username, score, 0, { runId });
  return JSON.stringify({ accepted: true });
}

let InitModule: nkruntime.InitModule = function (ctx, logger, nk, initializer) {
  // authoritative = true → clients cannot write directly; reset every Monday 00:00 UTC
  try { nk.leaderboardCreate(BOARD, true, nkruntime.SortOrder.DESCENDING, nkruntime.Operator.BEST, "0 0 * * 1", {}); }
  catch { /* already exists */ }
  initializer.registerRpc("submit_score", rpcSubmitScore);
  initializer.registerMatchmakerMatched((ctx, logger, nk, entries) => {
    // create an authoritative match for the matched players; return its id so clients join it
    return nk.matchCreate("arena", { players: entries.map((e) => e.presence.userId) });
  });
  logger.info("game module loaded");
};
```

Check the `nkruntime` enum names and `leaderboardCreate` argument order against your Nakama version's TS runtime docs.

## Telemetry that won't trip anti-cheat or GDPR

| Do | Don't |
|---|---|
| Send events from **your game's own process** over HTTPS, batched | Read another process's memory, inject DLLs, hook other games' rendering |
| Opt-in prompt on first run; settings toggle | Hidden telemetry, or bundling third-party SDKs that fingerprint |
| Random install ID; Steam ID only if the player is signed in to your services and you need it | Hardware serials, MAC addresses, Windows username, full file paths |
| Coarse context: GPU vendor, resolution bucket, FPS bucket | Lists of other running processes or installed games |
| Rate-limit and allowlist on the server | Trust client timestamps blindly |

For **gaming utilities** that run next to other games (overlays, FPS counters, per-game display or audio tweakers), the rules are stricter: no injection, no reading game memory, no input automation. See [[Anti-Cheat Compatibility Checklist]], [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Crosshair Overlay Without Injection]]. The ingest pipeline itself (allowlists, buffering, Parquet archive) is in [[Search and Analytics at Scale]].

Server-side cheat signals worth logging: score/time ratios, impossible stats, many accounts per IP or device hash, repeated run-token reuse, reports from other players. Act with shadow-bans and season resets rather than instant hard bans; keep an appeal path ([[Customer Support and Refunds Playbook]]).

## Worked example

**Goal:** an example Roblox game gets a **website leaderboard** and a weekly "top 100" that also shows inside a future PC companion app. Roblox stays the source of truth for player data (DataStores); your ASP.NET Core API only receives **season scores from Roblox game servers** and serves them publicly.

**Step 1 — decide the trust boundary.** Roblox clients can't be trusted; Roblox **game servers** can (they run your server Scripts). So only server Scripts call your API, with a per-experience API key that never reaches clients.

**Step 2 — the API side (ASP.NET Core 10).** API keys are stored hashed; each key is scoped to one universe ID.

Not run — check before use.
```csharp
public sealed class GameServerKey { public Guid Id { get; set; } public long UniverseId { get; set; } public byte[] KeyHash { get; set; } = []; public DateTimeOffset? RevokedAt { get; set; } }

app.MapPost("/v1/roblox/scores", async (RobloxScoreBatch batch, HttpRequest req, AppDb db, CancellationToken ct) =>
{
    var presented = req.Headers["x-api-key"].ToString();
    if (presented.Length is < 32 or > 128) return Results.Unauthorized();
    var hash = SHA256.HashData(Encoding.UTF8.GetBytes(presented));
    var key = await db.GameServerKeys.AsNoTracking()
        .SingleOrDefaultAsync(k => k.KeyHash == hash && k.RevokedAt == null && k.UniverseId == batch.UniverseId, ct);
    if (key is null) return Results.Unauthorized();
    if (batch.Scores.Count is 0 or > 100) return Results.BadRequest();

    var season = Seasons.Current(DateTimeOffset.UtcNow);
    foreach (var s in batch.Scores)
    {
        if (s.Score is < 0 or > 10_000_000 || s.UserId <= 0 || s.Name.Length is 0 or > 20) continue;   // plausibility, per game
        await db.Database.ExecuteSqlAsync($"""
            insert into scores (board, season, player_id, score, run_id, achieved_at, shadow)
            values ({"roblox:" + batch.UniverseId}, {season}, {RobloxPlayerId(s.UserId)}, {s.Score}, {Guid.CreateVersion7()}, now(), false)
            on conflict (board, season, player_id) do update set score = excluded.score, achieved_at = excluded.achieved_at
              where excluded.score > scores.score
            """, ct);
    }
    return Results.NoContent();
}).AllowAnonymous().RequireRateLimiting("game-servers");   // e.g. 60 batches/min per key

static Guid RobloxPlayerId(long userId) => new(MD5.HashData(BitConverter.GetBytes(userId)));   // stable mapping; or a bigint column
public sealed record RobloxScore(long UserId, string Name, long Score);
public sealed record RobloxScoreBatch(long UniverseId, List<RobloxScore> Scores);
```

**Step 3 — the Roblox side (server Script, Luau).** Batch scores and post every 60 seconds, not per kill. Store the API key in the experience's secrets store and read it server-side (`HttpService:GetSecret("leaderboard_api")`, **unverified** exact API and header usage — check Roblox's HttpService secrets docs; never put it in a ModuleScript clients can read).

Not run — check before use.
```lua
-- ServerScriptService/LeaderboardUploader.server.lua
local HttpService = game:GetService("HttpService")
local Players = game:GetService("Players")

local ENDPOINT = "https://api.example.com/v1/roblox/scores"
local pending = {} -- [userId] = { name = string, score = number }

local function report(player: Player, score: number)
	local cur = pending[player.UserId]
	if not cur or score > cur.score then
		pending[player.UserId] = { name = player.DisplayName:sub(1, 20), score = score }
	end
end

local function flush()
	local batch = {}
	for userId, v in pending do
		table.insert(batch, { userId = userId, name = v.name, score = v.score })
		if #batch >= 100 then break end
	end
	if #batch == 0 then return end
	local ok, err = pcall(function()
		HttpService:RequestAsync({
			Url = ENDPOINT,
			Method = "POST",
			Headers = { ["Content-Type"] = "application/json", ["x-api-key"] = HttpService:GetSecret("leaderboard_api") },
			Body = HttpService:JSONEncode({ universeId = game.GameId, scores = batch }),
		})
	end)
	if ok then
		for _, s in batch do pending[s.userId] = nil end
	else
		warn("leaderboard flush failed:", err) -- keep pending; retry next tick
	end
end

task.spawn(function()
	while true do
		task.wait(60)
		flush()
	end
end)
game:BindToClose(flush)
return { report = report }
```

Enable **Allow HTTP Requests** in Game Settings. Roblox limits HttpService to roughly 500 requests per minute per server (**unverified** current figure), so batching matters.

**Step 4 — public read with caching.** `GET /v1/boards/roblox:{universeId}/top` (the `top` endpoint above) with `Cache-Control: public, max-age=15` behind Cloudflare. The website and the PC companion app both read it; Roblox game servers never need to read it back (they show in-game boards from `OrderedDataStore` or MemoryStore).

**Step 5 — privacy and erasure.** Store only Roblox user ID, display name and score. When Roblox sends a Right to Erasure request for a user, delete their rows here too. See [[GDPR and Data Protection for Small Apps]].

**Step 6 — cheat posture.** Scores come from your server Scripts, so the remaining risk is your own game logic trusting client RemoteEvents. Validate there ([[Client-Server Architecture and Remote Security]]) and keep the API plausibility caps as a second wall.

## Pitfalls

| Mistake | Fix |
|---|---|
| Client writes leaderboard scores directly (Steam or your API) | Server validates or computes; trusted/authoritative boards |
| Publisher Web API key in the game build | Server only; rotate if leaked |
| Trusting `steamid` sent in a request body | Only the ID returned by `AuthenticateUserTicket` |
| Cloud saves overwrite each other | Versions + `If-Match` + conflict UI |
| Saves stored as rows of JSON with no size cap | Blob in R2, metadata in Postgres, size limit |
| Matchmaking result decided by clients | Server forms matches and allocates the server |
| Rating updates from client-reported results | Game server reports results with its own credential |
| PlayFab/UGS free tier assumed forever | Model the paid tier cost at 10× your launch players before committing |
| One global leaderboard forever | Seasons (weekly/monthly) keep it alive and reset cheaters |
| Telemetry SDK that scans the system | Own minimal events; privacy note in the EULA |

## Checklist
- [ ] Identity: Steam ticket (or EOS/device) → your JWT; banned/family-shared handled.
- [ ] Leaderboards: run tokens, plausibility rules per board, shadow flag, seasons, top + around-me endpoints.
- [ ] Cloud saves: versions, `If-Match`, 412 conflict UI, size cap, last-5 retention.
- [ ] Matchmaking: server-side, region + mode pools, widening window, allocation failure path.
- [ ] Secrets (publisher key, server credentials) only on the server.
- [ ] Telemetry opt-in, allowlisted, no hardware IDs; anti-cheat checklist reviewed.
- [ ] Load test the launch-day spike (k6, see [[Caching and Scaling Just Enough]]).
- [ ] Backups of saves bucket metadata and Postgres ([[Backups and Disaster Recovery]]).

## Quick reference

| Task | API |
|---|---|
| Steam ticket (client) | `SteamUser.GetAuthTicketForWebApi("identity")` → callback `GetTicketForWebApiResponse_t` |
| Verify (server) | `GET https://partner.steam-api.com/ISteamUserAuth/AuthenticateUserTicket/v1/?key=…&appid=…&ticket=…&identity=…` |
| Ownership (server) | `ISteamUser/CheckAppOwnership/v2` (publisher key) |
| Steam leaderboard (client) | `FindOrCreateLeaderboard`, `UploadLeaderboardScore`, `DownloadLeaderboardEntries` |
| Nakama leaderboard write (server) | `nk.leaderboardRecordWrite(id, ownerId, username, score, subscore, metadata)` |
| Valkey board | `ZADD key GT score member`, `ZREVRANK key member`, `ZREVRANGE key a b WITHSCORES` |

## FAQ

**Does a Roblox game need any of this?** Usually not: DataStores, OrderedDataStore and MemoryStore cover saves and in-game leaderboards. Add your own backend only for web-visible boards, cross-experience data or links to your other products (the worked example).

**What does a self-hosted game backend cost?** Nakama or an own ASP.NET Core API plus Postgres fits on a €6–20/month VPS for an indie launch (Hetzner prices rose in 2026; check). Hosted services (PlayFab, UGS, Heroic Cloud) have free tiers that change; model the paid tier at 10× launch players.

**Is Steam's leaderboard enough?** For casual single-player boards, yes. For anything competitive, make the board writable only by your server via the Web API and validate scores first.

**How do I stop leaderboard cheating?** Server-authoritative scores where possible, run tokens with plausibility checks otherwise, shadow-bans for suspicious entries, and seasons so bad data ages out.

**What about GDPR and children?** Game telemetry and leaderboards hold personal data (player IDs, names). Keep the minimum, opt-in for telemetry, honour erasure requests, and apply the UK Age Appropriate Design Code defaults if children play. See [[GDPR and Data Protection for Small Apps]].

**Where do cloud-save backups live?** Save blobs in R2 with versioning (last 5 per slot), metadata in Postgres; both in the normal backup routine. See [[Backups and Disaster Recovery]].

**Can a gaming utility (per-game display, audio or keybind profiles) read game state?** Only by detecting the game's process name or window, never by reading memory or injecting. Keep detection on-device. See [[Anti-Cheat Compatibility Checklist]].

**PlayFab or Nakama for a new cross-platform game?** Nakama if you're comfortable running a server (Apache-2.0, predictable cost). PlayFab if you want Microsoft to run it, after checking the current Development Mode limit (reports conflict between 100k and 1,000 MAU).

## What great looks like

| Area | Acceptance check |
|---|---|
| Identity | Every request's player ID comes from a verified platform ticket or your own token, never from the request body; banned and family-shared accounts handled explicitly |
| Authority | Anything that affects other players (scores, ratings, currency, inventory, match results) is decided or validated server-side; clients only send inputs or signed run summaries |
| Economy integrity | Currency and items change only through a ledger with idempotency keys; balances can't go negative (DB constraint); every grant has a source |
| Purchases | Store receipts (Steam, App Store, Google Play) validated server-to-server; refunds/revocations from store notifications remove items |
| Launch readiness | Load test at 5–10× expected launch CCU for login, matchmaking and leaderboard reads; backpressure and a queue/"servers busy" screen exist |
| Live ops | Kill switches per feature; config (drop rates, events) changeable without a client patch, with audit |
| Saves | Versioned, conflict-aware, size-capped, backed up; restore of one player's save is a documented support action |
| Privacy & age | Minimal telemetry, opt-in where required, child-safe defaults; chat filtered and reportable |
| Observability | CCU, matchmaking wait time p95, match allocation failures, auth failures, receipt validation failures as metrics with alerts |

## Rooms and dedicated servers in other stacks

| Need | Options | Notes |
|---|---|---|
| Room-based realtime (party games, card games, small co-op) in TypeScript | **Colyseus** (Node, MIT), Cloudflare **Durable Objects** per room, PartyKit | Server-authoritative state sync; scale by rooms per process |
| Engine-native dedicated servers | Unity Netcode/Mirror/FishNet, Unreal dedicated server, Godot headless | Run as containers; one match per process or several |
| Fleet orchestration | **Agones** (Kubernetes, open source), Edgegap, AWS GameLift, Hathora-style platforms (check which are still operating in 2026) | Only once you have real concurrency; a VPS with a process supervisor is fine for early tests |
| Matchmaking | Your own loop (this note), Open Match (Kubernetes), Nakama matchmaker, PlayFab/UGS/EOS | Start with your own region + skill buckets |

## Second worked example — mobile casual game with in-app purchases

**Situation (example):** a free-to-play puzzle game on iOS and Android sells coin packs and a "no ads" upgrade; it has daily challenges with a global leaderboard.

1. **Identity:** anonymous device account on first launch (random ID + server-issued token), optionally linked to Game Center / Google Play Games or Sign in with Apple for cross-device. Linking merges into one internal player ID.
2. **Purchases are validated server-side:** the client sends the transaction (iOS: StoreKit 2 signed transaction JWS; Android: purchase token). The server verifies with the **App Store Server API** / signed-JWS verification and the **Google Play Developer API** (`purchases.products` / `purchases.subscriptionsv2`), then grants items through the ledger with the transaction ID as the idempotency key. Consumables are acknowledged/consumed only after the grant commits.
3. **Store notifications:** subscribe to **App Store Server Notifications V2** and **Google Play Real-time Developer Notifications** (Pub/Sub) for refunds, revocations and subscription changes; process them like any webhook ([[Webhooks Receiving and Sending Reliably]]).
4. **Daily challenge leaderboard:** the server issues a run token with the day's seed; the client submits moves or a compact replay; the server re-simulates (puzzles are cheap to verify) before accepting the score. One board per day keeps it fresh and cheap.
5. **Ads and privacy:** ad SDKs bring their own consent requirements (ATT prompt on iOS, consent management in the EU/UK, US state opt-outs). Keep analytics minimal and separate from ad identifiers. Child audiences change everything (COPPA, AADC): decide your age rating before choosing SDKs.
6. **Loot-box style mechanics:** platform rules require disclosure of odds for paid random items (Apple and Google), some countries restrict them further (e.g. Belgium), and UK industry guidance bans selling them to under-18s without parental consent (check current rules). See [[Dark Patterns and Ethical Monetization]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Granting purchases on the client after the store callback | Server-side receipt validation + ledger grant |
| `UPDATE players SET coins = coins + X` from a client request | Ledger rows with idempotency keys; only server-side rules grant currency |
| Trusting client timestamps for daily rewards | Server time; one claim per period enforced by a conditional update |
| Matchmaking by asking clients for their skill rating | Rating stored server-side; updated from server-reported results |
| One giant leaderboard query with `ORDER BY score` and `OFFSET` for "my rank" | Index `(season, score desc)` and count above, or Valkey sorted sets |
| Hard-coding drop rates in the client build | Server-side config with audit; disclose odds |
| Storing platform IDs as JS numbers | Strings/`bigint` (Steam IDs are 64-bit) |
| Running game servers on scale-to-zero platforms without measuring cold starts | Warm pools or always-on capacity for match allocation |

## More FAQ

**Discord Activities as a game platform?** Activities are web games embedded in Discord with Discord OAuth identity; the backend is a normal web/game backend plus Discord's SDK token exchange. See [[Discord Activities, User Apps and the Embedded App SDK]].

**How much server do I need for 1,000 CCU?** For a turn-based or room-based game, often one modest VPS for the API and a few for rooms; for fast-paced shooters, it depends entirely on tick rate and players per match. Measure per-match CPU/RAM and multiply.

## Unverified / changes fast
- App Store Server API / Google Play Developer API endpoint names and notification versions in late 2026.
- Which dedicated-server orchestration vendors are still operating in 2026.
- Loot box rules per country (Belgium, Netherlands, UK industry principles, US state proposals).
- PlayFab Development Mode limits (100k vs 10k vs 1,000 MAU reports) and paid plan prices.
- Heroic Cloud pricing ("from $600/month" is third-party); Nakama enterprise clustering licence.
- Steam "trusted" leaderboard setting name and the Web API method to set scores.
- EOS Easy Anti-Cheat being free for all titles; UGS free allowances; Unity Multiplay status after 2025.
- Nakama TS runtime enum names and `leaderboardCreate` parameter order per version.
- Roblox `HttpService:GetSecret` usage in request headers and the per-server HTTP request limit.
- How Roblox currently delivers Right to Erasure requests for off-platform data.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — how Roblox and other game platforms structure backend services.
- [[Reference Repos - Backends and APIs]] — Nakama (Apache-2.0) source, the most complete open game backend.
- [[Reference Repos - Godot, Unity and Indie Games]] — indie games with online features to study.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Roblox 73-hour outage (2021), Pokémon GO launch (2016) and Roblox launch spikes.
- [[Algorithms for Games - Movement, Space and AI]] — deterministic simulation for replay verification.
- Steamworks Web API (ISteamUserAuth) — https://partner.steamgames.com/doc/webapi/isteamuserauth
- Nakama docs — https://heroiclabs.com/docs/nakama/
- Roblox HttpService — https://create.roblox.com/docs/reference/engine/classes/HttpService

## Sources
- https://partner.steamgames.com/doc/webapi/isteamuserauth — `AuthenticateUserTicket`, hex ticket from `GetAuthTicketForWebApi`, partner domain, rate limits (checked 2026-11).
- https://partner.steamgames.com/doc/api/ISteamUser — `GetAuthTicketForWebApi`, one identity string per service (2026-11).
- https://heroiclabs.com/blog/feb-2026-newsletter/ — Heroic Cloud 2.0 (2026-02), Nakama/Satori/Hiro roles (2026-11).
- https://heroiclabs.com/nakama/ — Nakama features, open source (2026-11).
- https://developer.microsoft.com/en-us/games/products/playfab/pricing/ — Development Mode "up to 10 titles, 100k players", 750 free compute hours (2026-11).
- https://accelbyte.io/blog/playfab-just-cut-its-free-tier-by-99.-heres-what-that-means-for-your-game — competitor claim of a 1,000 MAU limit (2026-03, **unverified**).
- https://learn.microsoft.com/gaming/playfab/features/pricing/meters/meters — consumption meters (2026-11).

## Related
- [[Discord Activities, User Apps and the Embedded App SDK]] · [[Webhooks Receiving and Sending Reliably]] · [[API Styles and Realtime]]
- [[Multiplayer Netcode]] — topologies, prediction, Steam lobby code.
- [[Anti-Cheat Compatibility Checklist]] · [[Overlays, FPS Counters and Anti-Cheat Safety]]
- [[Save Systems and Settings Menus]] · [[Analytics, Live Ops and Events]] · [[Publishing Indie Games]]
- [[Search and Analytics at Scale]] — telemetry pipeline.
- [[Caching and Scaling Just Enough]] — Valkey, load testing.
- [[Game Engines & Gamedev MOC]] · [[Backend & Data MOC]]
