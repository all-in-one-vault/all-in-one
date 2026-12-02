---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, game-state-integration, gsi, riot-api, csharp, typescript, discord-bot]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Get live and historical game data the allowed way: Valve Game State Integration for CS2 and Dota 2 (config file, local HTTP listener, tokens, deltas), Riot's local Live Client Data API and web API with its key and policy rules, log-file readers, platform event SDKs, and which data each game forbids; with a C# CS2 listener that drives lights/OBS and a Discord bot that posts League match summaries."
use-when: ["building a tool that reacts to in-game events (round start, bomb planted, low health, kill) without reading game memory", "adding CS2 or Dota 2 Game State Integration to an overlay, RGB, OBS or smart-home tool", "using the League of Legends Live Client Data API or Riot web API in an app or Discord bot", "deciding whether a game's data can legally be shown in a companion app", "reading game log files (Hearthstone, Path of Exile, Minecraft) for a tracker"]
stack: [csharp, dotnet, aspnetcore, typescript, nodejs, discordjs, http, json]
level: intermediate
verified: 2026-12-01
---

# Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More

> [!summary] TL;DR
> - **The only safe sources of in-game data are the ones the publisher gives you:** Valve **Game State Integration (GSI)** for CS2 and Dota 2 (the game POSTs JSON to your local HTTP endpoint), Riot's **Live Client Data API** (a local HTTPS endpoint on `127.0.0.1:2999` while a League match runs), publisher **web APIs** (Riot, Steam, OpenDota, Bungie, Hypixel and others), **log files the game writes on purpose**, and platform event SDKs (Overwolf GEP). Memory reading, packet sniffing and injection are never an option ([[Anti-Cheat Compatibility Checklist]]).
> - **GSI setup = one config file + one listener.** Drop `gamestate_integration_<yourapp>.cfg` into the game's `cfg` folder with your `uri`, an `auth` token and the `data` sections you want; the game sends JSON on change (throttled) plus a heartbeat. Validate the token, bind to `127.0.0.1` only, answer `200` fast, and compute your own events from the `previously`/`added` deltas.
> - **Each source limits what a player may see.** CS2 GSI gives full data about *yourself*; data about all players, the bomb and grenades only flows when spectating/GOTV (unverified for every field in CS2). Riot's policy bans apps that give information the game client does not show. Build features from what the player could see anyway: stats, timers the game displays, post-match analysis, lighting/audio cues.
> - **Riot web API keys:** development keys expire every 24 hours and are rate limited; a public app needs a registered production key, and keys must live on a server, never in a desktop app, bot client or extension ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
> - Many popular games (Valorant, Fortnite, Apex, Roblox) expose **no local live-data API**. Do not promise "live stats" for them; offer post-match data from official web APIs where those exist, or skip the game.

## Use this note when
- You want a tool to react to what happens inside a game: RGB/smart lights on bomb plant, an OBS scene switch on death, a health bar on a Stream Deck, a round timer on a second screen, a coaching overlay that reads your own stats.
- You are building a Discord bot or website that shows match history, ranks or post-game summaries.
- You need to know whether a game offers any official data at all before planning features.
- Wrong note? Detecting *which* game is running is [[Game Detection and Per-Game Profiles]]; Steam library and Web API basics are [[Steam Tools Build Guide]]; adding achievements and stats to *your own* game is [[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]; drawing the overlay is [[Overlays, FPS Counters and Anti-Cheat Safety]].

Part of [[Gaming Utility Apps MOC]].

---

## The data ladder: what each kind of source gives you

| Rung | Source | Live? | Where it runs | Risk | Examples |
|---|---|---|---|---|---|
| 1 | **Game pushes to you** (GSI) | Yes, sub-second | Local HTTP listener | None if you follow the config rules | CS2, Dota 2 |
| 2 | **Game serves a local API** | Yes, poll 1–4 Hz | Local HTTPS client | Low; policy limits on use | League of Legends Live Client Data API |
| 3 | **Game writes a log on purpose** | Near-live (tail the file) | File watcher | Low; check the game's terms; some logs need a config switch | Hearthstone `Power.log`, Path of Exile `Client.txt`, Minecraft `latest.log`, Elite Dangerous journal |
| 4 | **Publisher web API** | After the match (sometimes live spectator data) | Your server | Key handling, rate limits, policy approval | Riot API (League, TFT, Valorant (restricted)), Steam Web API, OpenDota, Bungie API, Hypixel API, PUBG API |
| 5 | **Platform event SDK** | Yes | Inside the platform's app | Platform's own review; you ship on their runtime | Overwolf Game Events Provider |
| 6 | **Screen reading / OCR** of the visible game | Yes, heavy | Capture API | Grey area: allowed by some publishers, flagged by others; never for competitive advantage | Some trackers for games without APIs |
| ✗ | Memory reading, DLL injection, packet capture, network proxying | — | — | **Bans, legal risk, malware look** | Never |

Rule of thumb: climb the ladder from rung 1 and stop at the first rung that gives the data. Rung 6 needs a per-game policy check and should only read what the player already sees (for example a post-match scoreboard), never hidden state.

## Game-by-game quick map (2026-12)

| Game | Live local data | Post-match / web data | Notes |
|---|---|---|---|
| **Counter-Strike 2** | GSI (config file, HTTP POST) | No official match history API for CS2 (Steam Web API has limited CS endpoints); demo files (`.dem`) can be parsed after the match | Player-only fields while playing; full data as spectator/GOTV |
| **Dota 2** | GSI (config folder + `-gamestateintegration` launch option) | OpenDota API (community, free tier), Steam Web API `IDOTA2Match_570` (patchy) | Player sees own hero/items; draft data available |
| **League of Legends** | Live Client Data API, `https://127.0.0.1:2999/liveclientdata/...` during a match | Riot API (Match-V5, Summoner-V4, League-V4, Account-V1) with a key | Riot policy bans information the client doesn't show |
| **Teamfight Tactics** | Live Client Data API (limited fields) | Riot API TFT endpoints | Same policy |
| **Valorant** | None | Riot API VAL endpoints: production-key apps only, player opt-in (RSO) | Do not scrape the Valorant client's local API (unofficial) |
| **Rocket League** | A local "Stats API" was added by Psyonix in 2025 (**unverified**: config file name, port, field list) | None official | Check Psyonix's docs before building |
| **Minecraft Java** | `logs/latest.log` (chat, joins, deaths); mods/plugins for anything else | Mojang profile API; server status ping | Don't modify the client for a utility; mods are a separate product ([[Game Mods and Modding Tools Build Guide]]) |
| **Hearthstone** | `Power.log` after enabling logging in `log.config` | HSReplay-style sites (third party) | Classic deck-tracker approach; Blizzard has tolerated it for years (**unverified** current stance) |
| **Path of Exile 1/2** | `Client.txt` log (zone changes, whispers) | Official trade/character APIs (OAuth, approval needed) | Trade macros must not automate actions |
| **Elite Dangerous** | Journal files (`Saved Games\Frontier Developments\Elite Dangerous`) designed for third-party tools | — | One of the best-documented log APIs |
| **Destiny 2** | None | Bungie.net API (key + OAuth) | Large ecosystem of companion sites |
| **Fortnite, Apex, Overwatch 2, Roblox** | None official | Very limited or none | Roblox exposes data only inside your own experience ([[Roblox Development MOC]]) |

**Unverified** for any row: fields and policies change with patches. Before shipping, read the publisher's current developer page and terms (links under Sources).

---

## Valve Game State Integration (CS2 and Dota 2)

### How it works
1. Your installer writes a config file into the game's config folder.
2. On launch the game reads every `gamestate_integration_*.cfg` file it finds.
3. When state changes, the game sends an **HTTP POST** with a JSON body to the `uri` in your file. It batches changes (`buffer`), limits frequency (`throttle`), and sends a heartbeat when nothing changes (`heartbeat`).
4. Your listener checks the `auth` block, parses the JSON, compares with the last state and raises your own events.

Several tools can coexist: each has its own config file and gets its own copy of the data.

### Config file locations

| Game | Folder | File name | Extra step |
|---|---|---|---|
| CS2 | `<Steam library>\steamapps\common\Counter-Strike Global Offensive\game\csgo\cfg\` | `gamestate_integration_<yourapp>.cfg` | Restart the game after installing |
| Dota 2 | `<Steam library>\steamapps\common\dota 2 beta\game\dota\cfg\gamestate_integration\` (create the folder) | `gamestate_integration_<yourapp>.cfg` | Add `-gamestateintegration` to the launch options |

Find the Steam library that holds the game via `libraryfolders.vdf` and the `appmanifest_730.acf` (CS2) / `appmanifest_570.acf` (Dota 2) files: parser code is in [[Steam Tools Build Guide]]. Never ask users to paste files manually if your app can write them, but always show the path and offer "Remove integration" in settings.

### CS2 config template

Not run — check before use.

```text
"YourApp Integration v1"
{
    "uri"       "http://127.0.0.1:38211/gsi"
    "timeout"   "5.0"
    "buffer"    "0.1"
    "throttle"  "0.25"
    "heartbeat" "10.0"
    "auth"
    {
        "token" "GENERATED_PER_INSTALL_RANDOM_TOKEN"
    }
    "output"
    {
        "precision_time"     "3"
        "precision_position" "1"
        "precision_vector"   "3"
    }
    "data"
    {
        "provider"            "1"
        "map"                 "1"
        "round"               "1"
        "player_id"           "1"
        "player_state"        "1"
        "player_weapons"      "1"
        "player_match_stats"  "1"
    }
}
```

| Key | Meaning | Sensible value |
|---|---|---|
| `uri` | Where the game POSTs | `http://127.0.0.1:<port>/<path>`; pick an uncommon port and fall back if busy |
| `timeout` | Seconds the game waits for your reply before retrying | `5.0` |
| `buffer` | Seconds to collect changes before sending | `0.1` |
| `throttle` | Minimum seconds between sends after a reply | `0.1`–`0.5` |
| `heartbeat` | Seconds between sends when nothing changed | `10`–`30` |
| `auth` | Any key/value block, echoed in every payload | One random token per install |
| `data` | Which sections to send | Only what the feature needs |

CS2 `data` sections commonly used (from the CS:GO-era wiki, still used by CS2 libraries in 2026; **unverified** that every field is unchanged):

| Section | Gives | Available when |
|---|---|---|
| `provider` | Game name, app ID, version, the local SteamID, timestamp | Always |
| `map` | Map name, mode, phase (`warmup`, `live`, `intermission`, `gameover`), round number, team scores | Always |
| `round` | Round phase (`freezetime`, `live`, `over`), bomb state (`planted`, `exploded`, `defused`) as visible to you, winning team | Always |
| `player_id` | Name, SteamID, team, observer slot | Always (the watched player when spectating) |
| `player_state` | Health, armor, helmet, flashed, smoked, burning, money, round kills, headshot kills, equipment value | Always |
| `player_weapons` | Weapons, ammo, active weapon | Always |
| `player_match_stats` | Kills, assists, deaths, MVPs, score | Always |
| `allplayers_*`, `bomb`, `grenades`, `phase_countdowns`, `player_position` | Every player's state, bomb position, grenade positions, exact timers | **Spectating / GOTV / casting only** |

The spectator-only sections exist so broadcasters can build esports HUDs. A player's own client does not send enemy positions, which is exactly why GSI is safe for anti-cheat: it carries nothing the player cannot see.

### Dota 2 config differences
- `data` sections: `provider`, `map`, `player`, `hero`, `abilities`, `items`, `draft`, `wearables`, plus `buildings`, `league` and `events` in some versions (**unverified** list).
- Map clock (`map.clock_time`), day/night, Roshan state is **not** exposed to players (only what the HUD shows).
- Common uses: rune/stack timers from `clock_time` (the game shows the clock, so timers are allowed), ability-ready lights, item purchase reminders.

### The listener: rules that matter
- **Bind to loopback only** (`127.0.0.1`), not `0.0.0.0`. A GSI listener on all interfaces lets anyone on the LAN post fake data or probe your app.
- **Check the token** in `auth.token` with a constant-time compare; drop anything else silently.
- **Reply 200 immediately**, then process on a channel/queue. If you block, the game resends after `timeout` and you get duplicates.
- **Cap the body size** (for example 1 MB) and parse defensively: fields go missing between phases.
- **Use `previously` and `added`**: each payload includes the full current state plus a `previously` object holding old values for fields that changed, and `added` for fields that appeared. Events like "health dropped" or "round ended" come straight from these.
- **Expect gaps**: alt-tab, map change and menu screens send partial objects. Never treat a missing `player` as death.
- **Port conflicts**: if your port is taken, pick another and rewrite the config file, then tell the user to restart the game.

### Complete C# listener (ASP.NET Core minimal API, .NET 10)

Not run — check before use.

```csharp
// GsiHost.cs - local CS2 Game State Integration listener with token check and event extraction
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Threading.Channels;

public sealed record GsiEvent(string Kind, JsonObject State);

public sealed class GsiListener : IAsyncDisposable
{
    private readonly byte[] _token;
    private readonly WebApplication _app;
    private readonly Channel<JsonObject> _inbox = Channel.CreateBounded<JsonObject>(
        new BoundedChannelOptions(64) { FullMode = BoundedChannelFullMode.DropOldest });
    public event Action<GsiEvent>? OnEvent;

    public GsiListener(int port, string token)
    {
        _token = Encoding.UTF8.GetBytes(token);
        var builder = WebApplication.CreateSlimBuilder();
        builder.WebHost.ConfigureKestrel(k =>
        {
            k.Listen(System.Net.IPAddress.Loopback, port);   // loopback only
            k.Limits.MaxRequestBodySize = 1_000_000;
        });
        builder.Logging.ClearProviders();
        _app = builder.Build();

        _app.MapPost("/gsi", async (HttpRequest req) =>
        {
            JsonObject? body;
            try { body = await JsonNode.ParseAsync(req.Body) as JsonObject; }
            catch (JsonException) { return Results.BadRequest(); }
            if (body is null || !TokenOk(body)) return Results.Unauthorized();
            _inbox.Writer.TryWrite(body);                     // never block the game
            return Results.Ok();
        });
    }

    private bool TokenOk(JsonObject body)
    {
        var supplied = body["auth"]?["token"]?.GetValue<string>();
        if (supplied is null) return false;
        return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(supplied), _token);
    }

    public async Task StartAsync(CancellationToken ct)
    {
        await _app.StartAsync(ct);
        _ = Task.Run(() => PumpAsync(ct), ct);
    }

    private async Task PumpAsync(CancellationToken ct)
    {
        await foreach (var s in _inbox.Reader.ReadAllAsync(ct))
        {
            foreach (var kind in Extract(s)) OnEvent?.Invoke(new GsiEvent(kind, s));
        }
    }

    // Turn deltas into named events. Only fields the player can see are used.
    private static IEnumerable<string> Extract(JsonObject s)
    {
        var prev = s["previously"] as JsonObject;
        var round = s["round"] as JsonObject;

        if (prev?["round"]?["phase"] is not null && round?["phase"]?.GetValue<string>() is { } phase)
            yield return $"round:{phase}";                    // freezetime | live | over

        if (prev?["round"]?["bomb"] is not null && round?["bomb"]?.GetValue<string>() is { } bomb)
            yield return $"bomb:{bomb}";                      // planted | exploded | defused

        var hpNow = s["player"]?["state"]?["health"]?.GetValue<int>();
        var hpBefore = prev?["player"]?["state"]?["health"]?.GetValue<int>();
        if (hpNow is int now && hpBefore is int before)
        {
            if (now == 0 && before > 0) yield return "player:died";
            else if (now < before) yield return "player:damaged";
        }

        var flashed = s["player"]?["state"]?["flashed"]?.GetValue<int>() ?? 0;
        if (flashed > 200 && prev?["player"]?["state"]?["flashed"] is not null)
            yield return "player:flashed";

        if (prev?["map"]?["phase"] is not null && s["map"]?["phase"]?.GetValue<string>() == "gameover")
            yield return "match:over";
    }

    public async ValueTask DisposeAsync() => await _app.DisposeAsync();
}
```

Config writer and port fallback:

Not run — check before use.

```csharp
// GsiInstaller.cs - writes or removes the CS2 config file
public static class GsiInstaller
{
    public const string FileName = "gamestate_integration_yourapp.cfg";

    public static string CfgFolder(string cs2InstallDir) =>
        Path.Combine(cs2InstallDir, "game", "csgo", "cfg");

    public static void Install(string cs2InstallDir, int port, string token)
    {
        var dir = CfgFolder(cs2InstallDir);
        if (!Directory.Exists(dir)) throw new DirectoryNotFoundException(dir);
        var text = $$"""
        "YourApp Integration v1"
        {
            "uri" "http://127.0.0.1:{{port}}/gsi"
            "timeout" "5.0"
            "buffer" "0.1"
            "throttle" "0.25"
            "heartbeat" "10.0"
            "auth" { "token" "{{token}}" }
            "data"
            {
                "provider" "1"
                "map" "1"
                "round" "1"
                "player_id" "1"
                "player_state" "1"
                "player_weapons" "1"
                "player_match_stats" "1"
            }
        }
        """;
        var tmp = Path.Combine(dir, FileName + ".tmp");
        File.WriteAllText(tmp, text);
        File.Move(tmp, Path.Combine(dir, FileName), overwrite: true);
    }

    public static void Remove(string cs2InstallDir)
    {
        var path = Path.Combine(CfgFolder(cs2InstallDir), FileName);
        if (File.Exists(path)) File.Delete(path);
    }

    public static int PickPort(int preferred = 38211)
    {
        for (var p = preferred; p < preferred + 20; p++)
        {
            try
            {
                var l = new System.Net.Sockets.TcpListener(System.Net.IPAddress.Loopback, p);
                l.Start(); l.Stop(); return p;
            }
            catch (System.Net.Sockets.SocketException) { }
        }
        throw new InvalidOperationException("No free local port");
    }

    public static string NewToken() =>
        Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16));
}
```

The token is not a secret against the local user (it sits in a plain-text config file); it only stops other local processes and web pages from posting junk without reading that file. That is enough for a loopback listener. Store it in your settings file, not in the vault, logs or crash reports.

### Browsers can reach localhost
Any web page the user visits can send `POST http://127.0.0.1:<port>/gsi`. Defences: the token check above, reject requests that carry an `Origin` header (the game does not send one), and never expose a GET endpoint that returns state without auth. Chrome's Private Network Access rules reduce this risk but are not a guarantee.

---

## League of Legends: Live Client Data API (local)

- Runs **only during a match**, on `https://127.0.0.1:2999`. Before and after a match the port is closed or returns errors.
- Uses a **self-signed certificate** issued by Riot. Either pin Riot's published root certificate (`riotgames.pem` from the developer docs) or accept only that certificate's thumbprint for `127.0.0.1`. Do not disable certificate checks globally.
- No API key needed; it is read-only.

| Endpoint | Gives |
|---|---|
| `/liveclientdata/allgamedata` | Everything below in one call |
| `/liveclientdata/activeplayer` | Your champion stats, abilities, runes, gold |
| `/liveclientdata/playerlist` | All players: champion, level, items, scores, team (only what the scoreboard shows) |
| `/liveclientdata/eventdata` | Event list: kills, dragon/baron/herald kills, turret kills, multikills, game start |
| `/liveclientdata/gamestats` | Game mode, time, map |

Poll at **1–2 Hz** for overlays; events are cumulative, so track the last `EventID` you processed.

Not run — check before use.

```csharp
// LeagueLiveClient.cs - polls the local Live Client Data API with a pinned Riot certificate
using System.Net.Http.Json;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json.Nodes;

public sealed class LeagueLiveClient : IDisposable
{
    private readonly HttpClient _http;
    private int _lastEventId = -1;

    public LeagueLiveClient(string riotRootPemPath)
    {
        var root = X509Certificate2.CreateFromPem(File.ReadAllText(riotRootPemPath));
        var handler = new HttpClientHandler
        {
            ServerCertificateCustomValidationCallback = (_, cert, _, _) =>
            {
                if (cert is null) return false;
                using var chain = new X509Chain();
                chain.ChainPolicy.TrustMode = X509ChainTrustMode.CustomRootTrust;
                chain.ChainPolicy.CustomTrustStore.Add(root);
                chain.ChainPolicy.RevocationMode = X509RevocationMode.NoCheck;
                return chain.Build(cert);
            }
        };
        _http = new HttpClient(handler)
        {
            BaseAddress = new Uri("https://127.0.0.1:2999/"),
            Timeout = TimeSpan.FromSeconds(2)
        };
    }

    public async Task<IReadOnlyList<JsonObject>> NewEventsAsync(CancellationToken ct)
    {
        try
        {
            var data = await _http.GetFromJsonAsync<JsonObject>("liveclientdata/eventdata", ct);
            var events = data?["Events"]?.AsArray() ?? [];
            var fresh = new List<JsonObject>();
            foreach (var e in events)
            {
                if (e is JsonObject o && o["EventID"]?.GetValue<int>() is int id && id > _lastEventId)
                {
                    fresh.Add(o);
                    _lastEventId = id;
                }
            }
            return fresh;
        }
        catch (HttpRequestException) { _lastEventId = -1; return []; }   // not in a match
        catch (TaskCanceledException) { return []; }
    }

    public void Dispose() => _http.Dispose();
}
```

### The League client (LCU) API
The lobby client also runs a local REST/WebSocket API (port and password in a `lockfile`). Riot has said it is **not an officially supported API**; endpoints change without notice, and apps using it still fall under Riot's policies. Use it only for convenience features that Riot's policy allows (for example reading the champ-select pick to load a rune page), expect breakage, and never automate actions that a player should perform (auto-accept and auto-dodge are policy grey areas; check the current policy).

## Riot web API (League, TFT, Valorant)

| Key type | Lifetime | Use | Limits (verify on the portal) |
|---|---|---|---|
| Development | Expires every 24 h | Prototyping only | About 20 requests/s and 100 per 2 min (**unverified** 2026 numbers) |
| Personal | Long-lived | Private tools for you and friends | Low; not for public products |
| Production | Long-lived, needs approval | Public apps and bots | Higher, per region |

Rules that apply to every project:
- **Keys stay on your server.** A Discord bot is a server, so that is fine; a desktop app or browser extension must call your backend, which calls Riot.
- **Routing**: platform routes (`euw1`, `na1`, `kr`) for Summoner/League endpoints, regional routes (`europe`, `americas`, `asia`, `sea`) for Account-V1 and Match-V5.
- **Riot IDs**: look up players by `gameName#tagLine` through Account-V1, then use the `puuid` everywhere. Summoner names are gone.
- **Cache**: match data never changes after the match; cache it forever. Rank changes; cache 5–15 min.
- **Honour `Retry-After`** on 429 and keep a per-route token bucket.
- **Policy**: no apps that give a competitive edge using data the client does not show, no de-anonymising players who hide data, no selling raw data, Riot branding rules for names and logos, and a visible notice that the product is not endorsed by Riot (exact wording on Riot's legal page).
- **Valorant** data needs a production key plus **Riot Sign-On (RSO)** opt-in by each player; personal keys cannot query other players' Valorant matches.

---

## Log-file sources

Pattern for any game that writes a log meant for tools:
1. Find the file (fixed path or a launcher setting).
2. Open with `FileShare.ReadWrite | FileShare.Delete` so the game can keep writing and rotate it.
3. Seek to the end on start (or replay the current session if needed), then read new lines on a timer or `FileSystemWatcher` event plus a 500 ms poll (watchers miss events).
4. Detect truncation/rotation (length shrinks or file ID changes) and reopen.
5. Parse with tolerant regexes; log unknown lines at debug level, never crash.

Not run — check before use.

```csharp
// LogTailer.cs - shared-read tailer that survives rotation
public sealed class LogTailer(string path, Action<string> onLine) : IDisposable
{
    private FileStream? _fs;
    private StreamReader? _reader;
    private readonly PeriodicTimer _timer = new(TimeSpan.FromMilliseconds(500));

    public async Task RunAsync(CancellationToken ct)
    {
        Open(seekToEnd: true);
        while (await _timer.WaitForNextTickAsync(ct))
        {
            if (!File.Exists(path)) continue;
            if (_fs is null || new FileInfo(path).Length < _fs.Position) Open(seekToEnd: false);
            string? line;
            while ((line = await _reader!.ReadLineAsync(ct)) is not null) onLine(line);
        }
    }

    private void Open(bool seekToEnd)
    {
        _reader?.Dispose(); _fs?.Dispose();
        if (!File.Exists(path)) { _fs = null; return; }
        _fs = new FileStream(path, FileMode.Open, FileAccess.Read,
            FileShare.ReadWrite | FileShare.Delete);
        if (seekToEnd) _fs.Seek(0, SeekOrigin.End);
        _reader = new StreamReader(_fs);
    }

    public void Dispose() { _timer.Dispose(); _reader?.Dispose(); _fs?.Dispose(); }
}
```

| Game | File | Typical use | Watch out |
|---|---|---|---|
| Minecraft Java | `.minecraft/logs/latest.log` | Server joins, deaths, chat for a session log | Launchers with custom folders; chat privacy |
| Path of Exile | `<install>/logs/Client.txt` | Zone timer, trade whisper notifications | File grows to gigabytes; seek to end |
| Hearthstone | `Logs/Power.log` (enable in `log.config`) | Deck tracker | Writing `log.config` changes a game file; tell the user |
| Elite Dangerous | `Journal.*.log` JSON lines | Exploration/trade companion | New file per session |
| Any Unity game | `Player.log` | Crash triage only | Not a data API; contents change every patch |

---

## Platform SDKs: Overwolf and similar
Overwolf's **Game Events Provider (GEP)** offers live events for many games that have no public API, under agreements with publishers. Pros: data for games like Valorant, Fortnite or Apex that you cannot get any other way; anti-cheat whitelisting handled by the platform. Cons: you build on their runtime (CEF/Electron variants), their store and revenue share, their review, and you cannot ship the same data in a standalone app. Decide early: standalone (GSI, Riot, logs only) or Overwolf app (broader data, platform lock-in). **Unverified:** current GEP game list and revenue terms; check Overwolf's developer site.

---

## What you may build from game data

| Feature | Allowed? | Why |
|---|---|---|
| RGB/smart lights reacting to health, bomb, round end | Yes | Uses own visible state |
| OBS scene switch on death/round end, auto-clip on multikill | Yes | Same; see [[Launchers, Capture and Integrations]] |
| Second-screen stats dashboard for yourself | Yes | Own data |
| Post-match review with your stats over time | Yes | Own data, web API |
| Timers for objectives the game shows (Dota rune spawns, CS round timer) | Generally yes | Derived from visible clock; check each policy |
| Enemy cooldown/summoner-spell timers typed in manually | Policy-dependent | Riot has restricted automated versions |
| Showing enemy positions, hidden stats, enemy economy | **No** | Not visible to the player; cheating |
| Automatic actions (auto-buy, auto-accept, auto-dodge, macros) | **No** / grey | Automation violates most terms |
| Live coaching that tells you what to do based on hidden info | **No** | Competitive advantage |
| Streamer HUD from spectator/GOTV data | Yes, as spectator | Designed for broadcast |

## Decision guide

| If… | Then… |
|---|---|
| The game is CS2 or Dota 2 | GSI, nothing else |
| The game is League/TFT and you need live data | Live Client Data API, 1–2 Hz polling, pinned cert |
| You need match history or ranks | Publisher web API from your server, cached |
| The game writes a tool-friendly log | Tail it |
| The game has no API and no log | Post-match manual entry, or Overwolf GEP, or skip; do not reverse-engineer |
| You need data for *all* players live | Only as spectator (GSI spectator sections) or not at all |
| A user asks for a feature using hidden data | Decline and say why in the FAQ |

## What great looks like (acceptance bar)
- [ ] Every data source used is on the ladder rungs 1–5; rung 6 only with a written policy check per game.
- [ ] GSI listener binds to loopback, checks the token, rejects requests with an `Origin` header, replies within 50 ms.
- [ ] Config file install/remove is one click, shows the path, survives the game updating, and is removed by the uninstaller.
- [ ] The app shows "Waiting for game data" vs "Connected" vs "Game running but no data (restart the game to load the integration)".
- [ ] Riot (or other) API keys exist only on a server; 429 handling and per-route rate limiting are in place; match data is cached.
- [ ] Missing fields never crash the app; unknown payloads are logged once, not per tick.
- [ ] Features use only data the player can see; the FAQ says which features are refused and why.
- [ ] Required "not endorsed by" notices and brand rules are followed for each publisher.

---

## Worked example: CS2 lights and OBS reactions in a tray utility

Goal: a C# tray app (pattern from [[Project Walkthrough - Gaming Tray Utility]]) that, while CS2 runs, turns desk lights red when the bomb is planted, flashes white on a flashbang, and switches OBS to a "Death cam" scene on death.

1. **Find CS2.** Parse `libraryfolders.vdf`, find the library with `appmanifest_730.acf`, read `installdir` → `Counter-Strike Global Offensive` ([[Steam Tools Build Guide]]).
2. **Install the integration.** `GsiInstaller.PickPort()`, `NewToken()`, store both in settings, `Install(...)`. If CS2 is running (process `cs2.exe`, see [[Game Detection and Per-Game Profiles]]), show "Restart CS2 to activate".
3. **Start the listener** at app start (cheap: an idle Kestrel listener uses a few MB).
4. **Map events to actions** in a small table the user can edit:

Not run — check before use.

```csharp
var actions = new Dictionary<string, Func<Task>>
{
    ["bomb:planted"]   = () => lights.SetColourAsync("#FF2020", pulse: true),
    ["bomb:defused"]   = () => lights.SetColourAsync("#20A0FF", pulse: false),
    ["bomb:exploded"]  = () => lights.FlashAsync("#FFA000", times: 3),
    ["player:flashed"] = () => lights.FlashAsync("#FFFFFF", times: 1),
    ["player:died"]    = () => obs.SetSceneAsync("Death cam"),
    ["round:freezetime"] = () => obs.SetSceneAsync("Gameplay"),
    ["match:over"]     = () => lights.RestoreAsync(),
};

listener.OnEvent += e =>
{
    if (actions.TryGetValue(e.Kind, out var act))
        _ = act().ContinueWith(t => log.Warn(t.Exception, "Action failed {Kind}", e.Kind),
                               TaskContinuationOptions.OnlyOnFaulted);
};
```

5. **Lights**: OpenRGB SDK or Windows Dynamic Lighting (see [[Hotkeys, Audio, Input and RGB]]); smart bulbs through Home Assistant's REST API ([[Home Assistant Integrations and Smart-Home Tools Build Guide]]). Rate-limit to 4 changes/s; restore the user's previous lighting when CS2 exits (journal pattern).
6. **OBS**: obs-websocket v5 client with the user's password stored via DPAPI, never in plain text.
7. **Status UI**: a tray tooltip "CS2: connected (last update 0.3 s ago)"; if no POST for 60 s while `cs2.exe` runs, show "No data: restart CS2".
8. **Uninstall**: remove the cfg file and restore lights.

Edge cases checked: alt-tab (heartbeat only, no events), warm-up deaths (filter on `map.phase == "live"` if the user wants), Deathmatch (bomb events never fire), spectating a friend (events are about the watched player; label the status "Spectating").

## Second worked example: Discord bot posting League post-match summaries (TypeScript, Node 22)

Goal: a community Discord bot where members link their Riot ID; after each ranked game it posts a summary card in a channel. Server-side only, so the Riot key is safe.

Flow:
1. `/link riot-id:Name#TAG region:euw` → Account-V1 `GET https://europe.api.riotgames.com/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}` → store `puuid`, region and Discord user ID (consent text: "Your match results will be posted in #matches").
2. A scheduler every 3 minutes, per linked player, calls Match-V5 `GET /lol/match/v5/matches/by-puuid/{puuid}/ids?start=0&count=1&queue=420` and compares with the stored last match ID.
3. New match → `GET /lol/match/v5/matches/{matchId}` → build an embed: result, champion, K/D/A, CS/min, damage share, game length.
4. Respect rate limits with a shared token bucket and `Retry-After`; back off to 10-minute polling for players inactive for a week.

Not run — check before use.

```ts
// riot.ts - minimal Riot client with rate limiting and caching (Node 22, discord.js 14)
import { setTimeout as sleep } from "node:timers/promises";

const KEY = process.env.RIOT_API_KEY!;            // server-side env only, never in the repo
const cache = new Map<string, unknown>();          // match data never changes: cache forever (use Redis in production)
let tokens = 18; setInterval(() => { tokens = 18; }, 1000);   // stay under ~20 req/s

async function riot<T>(url: string): Promise<T> {
  if (cache.has(url)) return cache.get(url) as T;
  while (tokens <= 0) await sleep(50);
  tokens--;
  const res = await fetch(url, { headers: { "X-Riot-Token": KEY } });
  if (res.status === 429) {
    const wait = Number(res.headers.get("Retry-After") ?? "5") * 1000;
    await sleep(wait);
    return riot<T>(url);
  }
  if (!res.ok) throw new Error(`Riot ${res.status} for ${url}`);
  const body = (await res.json()) as T;
  if (url.includes("/matches/") && !url.includes("/ids")) cache.set(url, body);
  return body;
}

export const regional = (platform: string) =>
  ({ na1: "americas", br1: "americas", la1: "americas", la2: "americas",
     euw1: "europe", eun1: "europe", tr1: "europe", ru: "europe",
     kr: "asia", jp1: "asia", oc1: "sea", sg2: "sea", tw2: "sea", vn2: "sea" } as Record<string, string>)[platform] ?? "americas";

export async function latestRankedMatchId(platform: string, puuid: string) {
  const ids = await riot<string[]>(
    `https://${regional(platform)}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&start=0&count=1`);
  return ids[0];
}

type Participant = { puuid: string; championName: string; kills: number; deaths: number; assists: number;
  totalMinionsKilled: number; neutralMinionsKilled: number; win: boolean; totalDamageDealtToChampions: number; teamId: number };

export async function summary(platform: string, matchId: string, puuid: string) {
  const m = await riot<{ info: { gameDuration: number; participants: Participant[] } }>(
    `https://${regional(platform)}.api.riotgames.com/lol/match/v5/matches/${matchId}`);
  const me = m.info.participants.find(p => p.puuid === puuid)!;
  const teamDmg = m.info.participants.filter(p => p.teamId === me.teamId)
    .reduce((s, p) => s + p.totalDamageDealtToChampions, 0);
  const minutes = m.info.gameDuration / 60;
  return {
    win: me.win,
    champion: me.championName,
    kda: `${me.kills}/${me.deaths}/${me.assists}`,
    csPerMin: ((me.totalMinionsKilled + me.neutralMinionsKilled) / minutes).toFixed(1),
    damageShare: Math.round((me.totalDamageDealtToChampions / Math.max(teamDmg, 1)) * 100),
    minutes: Math.round(minutes),
  };
}
```

Embed posting and slash-command wiring follow [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bots Build Guide]]. Add `/unlink` that deletes stored data ([[GDPR and Data Protection for Small Apps]]), and include Riot's required "not endorsed" line in the bot's About text. Apply for a production key before inviting the bot to more than a handful of servers.

---

## Common AI mistakes on game data tools

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| "Read the player's health from memory with ReadProcessMemory" | Anti-cheat ban, and breaks every patch | GSI / Live Client API / logs |
| Listener on `http://+:3000/` or `0.0.0.0` | LAN exposure, fake events | Loopback only, token, no `Origin` |
| Processing inside the POST handler before replying | Game times out and resends; duplicates | Reply 200, queue work |
| Assuming CS2 sends `allplayers` while playing | Only as spectator | Design player features on own data |
| `ServerCertificateCustomValidationCallback = (_,_,_,_) => true` for port 2999 | Disables TLS checks for that handler, easy to copy elsewhere | Pin Riot's root cert |
| Embedding a Riot API key in a desktop app or extension | Key leak, revoked key, policy breach | Server proxy |
| Looking up players by summoner name | Removed; Riot IDs now | Account-V1 by `gameName#tagLine` → `puuid` |
| Polling Match-V5 every 10 s for every user | Rate limits | Poll every few minutes, back off for idle players, cache |
| Building enemy-tracking "helpers" | Policy breach, ban for users | Only visible data |
| Promising live stats for Valorant/Fortnite from the local client | No official API | Post-match via official APIs or Overwolf |
| Writing GSI config into `csgo/cfg` at the old CS:GO path | CS2 moved under `game/csgo/cfg` | Resolve from the manifest's `installdir` |

## Pitfalls
- **Game not restarted after install.** GSI configs load only at launch. Fix: detect "process running, no POST for 60 s" and prompt.
- **Steam Cloud / config sync overwriting files.** CS2 config sync does not normally touch `gamestate_integration_*` files, but verify after updates; re-write on app start if missing.
- **Several apps on the same port.** Two tools using the popular default port 3000 collide. Fix: uncommon default plus fallback, and rewrite the config.
- **Clock assumptions.** `provider.timestamp` is game time, not wall time; use your own `Stopwatch` for timing UI.
- **Antivirus and firewall prompts.** Binding to loopback normally causes no firewall prompt; binding to all interfaces does. Another reason for loopback.
- **Dota launch option forgotten.** Without `-gamestateintegration` nothing arrives. Fix: explain clearly; never edit `localconfig.vdf` behind the user's back.
- **Riot regional routing mix-ups.** Match-V5 on a platform host returns 404/403. Fix: the mapping function above.
- **Treating the LCU as stable.** It changes with client patches. Fix: feature flags and graceful "unavailable".

## Checklist
- [ ] Data source per game recorded with a link to its terms.
- [ ] GSI config install/remove, port fallback, token generation, restart prompt.
- [ ] Loopback-only listener with body-size cap and token check.
- [ ] Delta-based event extraction with tests from recorded payloads (save real payloads as JSON fixtures).
- [ ] League client: pinned certificate, 1–2 Hz polling, handles "not in match".
- [ ] Web API keys server-side, rate limiter, cache, `Retry-After`.
- [ ] Brand/notice text for each publisher.
- [ ] Uninstaller removes config files.

## Quick reference

| Item | Value |
|---|---|
| CS2 app ID | 730 |
| Dota 2 app ID | 570 |
| CS2 GSI folder | `...\Counter-Strike Global Offensive\game\csgo\cfg\` |
| Dota 2 GSI folder | `...\dota 2 beta\game\dota\cfg\gamestate_integration\` + `-gamestateintegration` |
| GSI file name | `gamestate_integration_<name>.cfg` |
| League live data | `https://127.0.0.1:2999/liveclientdata/allgamedata` |
| Riot key header | `X-Riot-Token: YOUR_API_KEY` |
| Riot regional hosts | `americas`, `europe`, `asia`, `sea` `.api.riotgames.com` |
| Riot ID lookup | `/riot/account/v1/accounts/by-riot-id/{gameName}/{tagLine}` |
| Match list | `/lol/match/v5/matches/by-puuid/{puuid}/ids` |

## FAQ
- **Can GSI get me banned?** GSI is a Valve feature built for third-party tools; tools that only use it have been used by esports broadcasters and RGB vendors for years. The risk comes from anything else your app does ([[Anti-Cheat Compatibility Checklist]]). FACEIT has its own client rules; the GSI config file itself is not a known issue (**unverified** for current FACEIT policy).
- **Why do I get no data in a match?** The config was installed after the game started, the port is blocked by another app, or (Dota) the launch option is missing.
- **Can my app see enemies in CS2?** Not while playing; only as spectator/GOTV. That is by design.
- **Is the League Live Client Data API allowed in ranked?** Yes; it is official. The *use* is limited by Riot's policy: no information the client does not show.
- **Can a website read GSI directly?** No; the game posts to a local HTTP endpoint. A desktop helper can forward data to a web page over a local WebSocket (with auth), or to your server if the user opts in.
- **Can a Roblox experience use these?** No. Roblox games expose data only to their own scripts; see [[Roblox Development MOC]].
- **Do I need a production Riot key for a Discord bot in one server?** A personal key may cover a private bot; a public bot needs a production key. Check Riot's current key types.
- **Does Overwolf replace all this?** For games without APIs, sometimes. It is a platform choice with lock-in, not a library.

## Unverified / changes fast
- CS2 GSI field list and spectator-only sections are based on the CS:GO-era Valve wiki and 2025–2026 community libraries; no CS2-specific Valve page was found on 2026-12-01.
- Dota 2 GSI `data` section names beyond the common ones.
- Riot development key rate limits, key types and Valorant/RSO requirements; Riot policy wording on timers and automation.
- Rocket League Stats API details (file, port, fields) and current Hearthstone/Blizzard stance on log reading.
- Overwolf GEP supported games and terms.
- The exact Riot "not endorsed" legal line; copy it from Riot's site.

## Real-world references
- Code to study: `antonpup/CounterStrike2GSI` (C#, NuGet `CounterStrike2GSI`), Rust `cs2-gsi` crate, `irelia` (Rust League client wrapper), OpenDota API docs. Check each licence before copying. More in [[Reference Repos - Gaming Utilities and Hardware Tools]].
- Docs: Valve Developer Community "Counter-Strike: Global Offensive Game State Integration"; Riot developer portal (League docs, Game Client API section, Developer API Policy). See [[Official Documentation Directory]].
- Neighbouring builds: [[Stream Deck and OBS Plugins Build Guide]], [[Streamer Tools Build Guide - Twitch and YouTube]], [[Home Assistant Integrations and Smart-Home Tools Build Guide]].

## Sources
- developer.valvesoftware.com, "Counter-Strike: Global Offensive Game State Integration" (config file name, cfg folder, multiple services; via search summary, 2026-12-01).
- github.com/antonpup/CounterStrike2GSI and docs.rs `cs2-gsi` (CS2 still uses GSI, JSON POST to a listener; 2026-12-01).
- developer.riotgames.com/docs/lol (Game Client API section) and docs.rs `irelia` / pkg.go.dev Live Client wrappers (port 2999, `/liveclientdata/allgamedata`, only during a match; 2026-12-01).
- support-developer.riotgames.com, Developer API Policy (no information not present in the client that gives a competitive edge; 2026-12-01, via search summary).
- Riot key lifetimes and rate limits, Dota 2 paths, LCU status: from memory, not re-fetched (marked unverified above).

## Related
- [[Gaming Utility Apps MOC]] · [[Anti-Cheat Compatibility Checklist]] · [[Game Detection and Per-Game Profiles]]
- [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Hotkeys, Audio, Input and RGB]] · [[Launchers, Capture and Integrations]]
- [[Steam Tools Build Guide]] · [[Discord Bots Build Guide]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
- [[Controller Remapping and Virtual Gamepads - Steam Input, HidHide and Anti-Cheat]] · [[Game Crash and Stutter Diagnostics for Players - Event Logs, TDRs and WHEA]]
