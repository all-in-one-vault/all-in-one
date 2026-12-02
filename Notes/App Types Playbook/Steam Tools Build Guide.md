---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, steam]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build tools that work alongside Steam: Steam Web API (GetOwnedGames, player summaries, Workshop), local library files (libraryfolders.vdf, appmanifest ACF) with a C# VDF parser, steam:// launch URLs, key safety, Sign in through Steam, and selling a tool on Steam."
use-when: ["building a Steam library, backlog or playtime tool", "reading installed Steam games from disk", "calling the Steam Web API without leaking your key", "launching games through Steam from your app", "considering selling a utility on Steam"]
stack: [csharp, dotnet, steam-web-api, vdf, aspnet-core]
level: intermediate
---

# Steam Tools Build Guide

> [!summary] TL;DR
> - Two data sources: the **Steam Web API** (`https://api.steampowered.com/...`, needs a key, only sees **public** profile data) and **local files** (`libraryfolders.vdf`, `appmanifest_<appid>.acf`, no key).
> - **Never ship your Web API key in a client.** Let users paste their own, or call the API from your small backend.
> - `IPlayerService/GetOwnedGames/v1` + `steam://rungameid/<appid>` is enough for a useful first tool.
> - VDF (Valve KeyValues) is **not JSON**: use a real parser (one is below). Store `appid`s, never names.
> - Read-only, public APIs only: no account automation, trading/market bots, idlers, achievement unlockers, password or cookie collection, or game-process tampering.

## Use this note when
- You want a library browser, stats dashboard, playtime tracker, backlog picker, install-size cleaner, Workshop browser or launch helper.
- Wrong note? Launch-and-detect patterns for gaming utilities are in [[Launchers, Capture and Integrations]] and [[Game Detection and Per-Game Profiles]]. Mod managers are in [[Game-Adjacent Tools Build Guide]]. Selling a game on Steam is in [[Publishing Indie Games]].

Part of [[App Types Playbook MOC]].

> Stay on the right side of Valve: public APIs and local files only. See [[Game-Adjacent Tools Build Guide]].

---

## Decision guide
| If you need... | Use |
|---|---|
| Installed games, sizes, install paths | Local files (no key, works offline) |
| Owned games incl. uninstalled, playtime | Web API `GetOwnedGames` (profile game details must be public) |
| The user's SteamID without passwords | **Sign in through Steam** (OpenID 2.0) on a web backend, or ask for the profile URL and resolve it with `ResolveVanityURL` |
| Achievements | `ISteamUserStats/GetPlayerAchievements` and `GetSchemaForGame` (from memory) |
| News for a game | `ISteamNews/GetNewsForApp/v2` (from memory; no key needed) |
| Workshop items | `IPublishedFileService/QueryFiles` and `GetDetails` |
| Your tool sold *on* Steam with overlay/achievements | Steamworks SDK (Steamworks.NET or Facepunch.Steamworks for C#) |

---

## Keys and terms
- **User Web API key**: `steamcommunity.com/dev/apikey`. Needs a Steam account (with some spend/limits; from memory) and a domain name.
- The Steam Web API **Terms of Use** make you responsible for how your key is used; Valve can change them any time. The page found says "last updated July 2010"; re-read before launch. From memory, they cap a key at **100,000 calls per day** (**unverified**).
- **Publisher keys** (Steamworks partners) are different: keep them secure and **never ship them in a client**. They use `partner.steam-api.com`.
- **Never ship your own user key inside a desktop app.** Anyone can extract it.

## Useful endpoints

| What | Endpoint | Notes |
|---|---|---|
| Owned games and playtime | `IPlayerService/GetOwnedGames/v1` | `key`, `steamid` (64-bit), `include_appinfo` (names, icons), `include_played_free_games`. Profile game details must be public |
| Recently played | `IPlayerService/GetRecentlyPlayedGames/v1` | Last two weeks (from memory) |
| Profile info | `ISteamUser/GetPlayerSummaries/v2` with `steamids=` | Name, avatar, online state (from memory) |
| Vanity URL → SteamID | `ISteamUser/ResolveVanityURL/v1` with `vanityurl=` | From memory |
| Workshop search | `IPublishedFileService/QueryFiles/v1` | Needs a key and `query_type` |
| Workshop details | `IPublishedFileService/GetDetails/v1` (key + IDs) or `ISteamRemoteStorage/GetPublishedFileDetails/v1` (POST) | Exact `GetDetails` params weren't confirmed; check the reference |
| Game news | `ISteamNews/GetNewsForApp/v2` | From memory |

Public host: `https://api.steampowered.com/...`. The community reference at steamapi.xpaw.me lists every interface.

---

## Minimal working example 1: "Backlog Picker" (C#, Web API)

Lists games you've played least and picks one at random. Users supply their own key and SteamID64.

Not run — check before use.
```csharp
using System.Net.Http.Json;
using System.Text.Json.Serialization;

var key = Environment.GetEnvironmentVariable("STEAM_KEY")!;
var steamId = args.Length > 0 ? args[0] : throw new ArgumentException("Pass your SteamID64");

using var http = new HttpClient();
var url = $"https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key={key}&steamid={steamId}&include_appinfo=true&include_played_free_games=false";
var data = await http.GetFromJsonAsync<OwnedGamesResponse>(url);

var games = data?.Response?.Games ?? [];
if (games.Count == 0) { Console.WriteLine("No games returned. Is the profile's game details setting public?"); return; }

var backlog = games.Where(g => g.PlaytimeForever < 60).ToList(); // under 1 hour
foreach (var g in backlog.OrderBy(g => g.Name).Take(20))
    Console.WriteLine($"{g.Name,-40} {g.PlaytimeForever / 60.0:0.0} h");

if (backlog.Count == 0) { Console.WriteLine("No backlog. You've played everything!"); return; }
var pick = backlog[Random.Shared.Next(backlog.Count)];
Console.WriteLine($"\nTonight's pick: {pick.Name}  (steam://rungameid/{pick.AppId})");

record OwnedGamesResponse([property: JsonPropertyName("response")] OwnedGames? Response);
record OwnedGames([property: JsonPropertyName("games")] List<Game>? Games);
record Game(
    [property: JsonPropertyName("appid")] int AppId,
    [property: JsonPropertyName("name")] string Name,
    [property: JsonPropertyName("playtime_forever")] int PlaytimeForever); // minutes
```
`steam://rungameid/<appid>` asks the Steam client to launch the game. It's a normal URL, so `Process.Start(new ProcessStartInfo(url) { UseShellExecute = true })` works. Don't log URLs containing the key.

## Minimal working example 2: installed games from local files (C#, no key)

Not run — check before use.
```csharp
using System.Text;
using Microsoft.Win32;

var steamPath = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string
                ?? throw new InvalidOperationException("Steam not found");
var libraries = Vdf.Parse(File.ReadAllText(Path.Combine(steamPath, "steamapps", "libraryfolders.vdf")));
var folders = (Dictionary<string, object>)libraries["libraryfolders"];

var installed = new List<(int AppId, string Name, long Bytes, string Dir)>();
foreach (var entry in folders.Values)
{
    if (entry is not Dictionary<string, object> lib || !lib.TryGetValue("path", out var p)) continue;
    var appsDir = Path.Combine((string)p, "steamapps");
    if (!Directory.Exists(appsDir)) continue;                     // drive unplugged
    foreach (var acf in Directory.EnumerateFiles(appsDir, "appmanifest_*.acf"))
    {
        try
        {
            var st = (Dictionary<string, object>)Vdf.Parse(File.ReadAllText(acf))["AppState"];
            installed.Add((int.Parse((string)st["appid"]), (string)st["name"],
                           long.TryParse(st.GetValueOrDefault("SizeOnDisk") as string, out var b) ? b : 0,
                           Path.Combine(appsDir, "common", (string)st["installdir"])));
        }
        catch (Exception e) when (e is IOException or KeyNotFoundException or InvalidCastException or FormatException)
        {
            Console.Error.WriteLine($"Skipped {acf}: {e.Message}");
        }
    }
}

foreach (var g in installed.OrderByDescending(g => g.Bytes))
    Console.WriteLine($"{g.Bytes / 1_073_741_824.0,7:0.0} GB  {g.Name}  ({g.AppId})");

// Minimal Valve KeyValues (text VDF) parser: quoted/unquoted tokens, nested braces, // comments, \" \\ \n escapes.
static class Vdf
{
    public static Dictionary<string, object> Parse(string text) { int i = 0; return ParseObject(text, ref i); }

    private static Dictionary<string, object> ParseObject(string s, ref int i)
    {
        var obj = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase);
        while (true)
        {
            var key = Next(s, ref i, out bool keyQuoted);
            if (key is null || (key == "}" && !keyQuoted)) return obj;
            var value = Next(s, ref i, out bool valueQuoted);
            if (value is null) return obj;
            obj[key] = value == "{" && !valueQuoted ? ParseObject(s, ref i) : value;
        }
    }

    private static string? Next(string s, ref int i, out bool quoted)
    {
        quoted = false;
        while (i < s.Length)
        {
            char c = s[i];
            if (char.IsWhiteSpace(c)) { i++; continue; }
            if (c == '/' && i + 1 < s.Length && s[i + 1] == '/') { while (i < s.Length && s[i] != '\n') i++; continue; }
            if (c is '{' or '}') { i++; return c.ToString(); }
            if (c == '"')
            {
                quoted = true;
                var sb = new StringBuilder();
                i++;
                while (i < s.Length && s[i] != '"')
                {
                    if (s[i] == '\\' && i + 1 < s.Length)
                    {
                        i++;
                        sb.Append(s[i] switch { 'n' => '\n', 't' => '\t', _ => s[i] });
                    }
                    else sb.Append(s[i]);
                    i++;
                }
                i++; // closing quote
                return sb.ToString();
            }
            int start = i;
            while (i < s.Length && !char.IsWhiteSpace(s[i]) && s[i] is not ('{' or '}' or '"')) i++;
            return s[start..i];
        }
        return null;
    }
}
```
- `SteamPath` uses forward slashes (`c:/program files (x86)/steam`); `Path.Combine` copes.
- Conditional `[$WIN32]`-style tags in some VDF files aren't handled; library and app manifests don't normally use them. NuGet parsers exist (Gameloop.Vdf, from memory) if you'd rather not maintain one.
- Read only. **Never write these files while Steam runs.**

## Steam URL protocol (from memory, test each)
| URL | Does |
|---|---|
| `steam://rungameid/<appid>` | Launch a game |
| `steam://install/<appid>` | Open the install dialog |
| `steam://uninstall/<appid>` | Open the uninstall dialog |
| `steam://store/<appid>` | Store page in the client |
| `steam://url/CommunityFilePage/<id>` | Workshop item in the client |
| `steam://validate/<appid>` | Verify game files |

---

## Sign in through Steam (web backend)
Steam supports **OpenID 2.0** for "Sign in through Steam" (from memory, **unverified** that nothing changed). In ASP.NET Core the community `AspNet.Security.OpenId.Steam` package adds it (from memory):

Not run — check before use.
```csharp
// dotnet add package AspNet.Security.OpenId.Steam
builder.Services.AddAuthentication(o =>
{
    o.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
    o.DefaultChallengeScheme = "Steam";
})
.AddCookie()
.AddSteam(o => o.ApplicationKey = builder.Configuration["Steam:ApiKey"]); // key stays on the server

app.MapGet("/login", () => Results.Challenge(new() { RedirectUri = "/" }, ["Steam"]));
app.MapGet("/me", (HttpContext ctx) => ctx.User.FindFirst(ClaimTypes.NameIdentifier)?.Value); // https://steamcommunity.com/openid/id/<steamid64>
```
See [[ASP.NET Core Minimal API Zero to Deployed]] and [[Auth Protocols OAuth OIDC JWT and Passkeys]].

---

## Package and publish
- **Desktop app** ([[Packaging and Installers]]) or **web app** ([[Web Apps and PWAs Build Guide]]). A web app needs the backend to hold your key.
- **Never ask for Steam passwords** or session cookies. That's phishing territory.
- **Valve trademarks:** don't use the Steam logo implying endorsement. Say "for Steam", not "Steam Backlog" (general trademark caution).
- **Selling on Steam itself:** Steam has a Software category (Wallpaper Engine is the famous utility). You need a Steamworks partner account and the **Steam Direct fee, US$100 per app**, recouped after US$1,000 adjusted gross revenue (Steamworks docs, checked 2026-12-01). Valve's revenue share starts at 30% (from memory). See [[Where to Sell Desktop Software]].

## Updates
- Off-Steam: Velopack/MSIX auto-update ([[Auto-Update Options]]).
- On Steam: SteamPipe depots update automatically through the client.
- Steam's file formats change rarely but do change (the library file moved from `libraryfolders.vdf` in `steamapps` and gained new keys over the years); parse defensively and log unknowns.

---

## Monetise
- **One-time Pro** (desktop): more stats, multi-account, cloud backup of your stats history.
- **Freemium web dashboard** with paid history and alerts. Mind per-key limits and cache aggressively.
- **Sell on Steam** if polished enough to be a product.

---

## Feature ideas for this type
1. **Backlog roulette with filters**: unplayed, short to beat, on an installed drive, then launch.
2. **Disk-space cleaner**: installed games by size and last played, with "uninstall via Steam".
3. **Playtime journal**: daily snapshots of `playtime_forever` for history graphs Steam doesn't show.
4. **Workshop collection browser** with update notifications.
5. **Per-game profile auto-switch**: detect the launch and apply an audio, power-plan or display profile ([[Game Detection and Per-Game Profiles]]).
6. **Library move planner**: which games to move to the SSD based on play frequency (then move via Steam's own UI).
7. **Friends-own-it finder**: which multiplayer games you and friends both own (public profiles only).
8. **Patch-notes digest**: `GetNewsForApp` for your top 20 games, posted to Discord ([[Discord Bots Build Guide]]).
9. **Shader-cache and download-cache size report** (read-only) with links to Steam's own clear buttons.
10. **Raycast/Command Palette "Launch game"** command from local manifests ([[Raycast and PowerToys Command Palette Extensions]]).

## Good existing examples to study
- **SteamDB** (web) and its browser extension: data presentation.
- **Augmented Steam**: store-page enhancements.
- **Playnite**: open-source C# library manager reading many launchers.
- **Steam Achievement Manager**: study only as a warning about where the safe line is (it modifies stats, which this vault avoids).

## Worked example
**Build a small real one end to end: `playlog`, a playtime journal.** Steam only shows total hours per game. `playlog` saves a daily snapshot of `playtime_forever` for every owned game into SQLite, then prints "this week you played..." reports from the differences. The user's own Web API key is stored encrypted with DPAPI, so nothing secret ships in the binary.

1. `dotnet new console -n PlayLog`, add `Microsoft.Data.Sqlite`, `System.Security.Cryptography.ProtectedData` and `System.CommandLine`.
2. `playlog setup --steamid 7656...` asks for the key on the console (hidden input) and stores it encrypted at `%LOCALAPPDATA%\PlayLog\key.bin`.
3. `playlog snap` calls `GetOwnedGames`, inserts one row per game per day (`INSERT OR REPLACE` so running twice a day is harmless).
4. `playlog week` prints the top games by minutes played in the last 7 days.
5. Schedule `playlog snap` daily with Task Scheduler (the `Register-ScheduledTask` pattern in [[Automation Scripts and When to Graduate]]).

Not run — check before use.
```csharp
// Program.cs (core parts; wire into System.CommandLine as in the CLI guide)
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.Data.Sqlite;

static class Store
{
    static readonly string Dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "PlayLog");
    static string KeyFile => Path.Combine(Dir, "key.bin");
    public static string DbPath => Path.Combine(Dir, "playlog.db");

    public static void SaveSecret(string apiKey, string steamId)
    {
        Directory.CreateDirectory(Dir);
        var blob = ProtectedData.Protect(Encoding.UTF8.GetBytes($"{steamId}\n{apiKey}"), null, DataProtectionScope.CurrentUser);
        File.WriteAllBytes(KeyFile, blob);
    }

    public static (string SteamId, string Key) LoadSecret()
    {
        if (!File.Exists(KeyFile)) throw new InvalidOperationException("Run 'playlog setup' first.");
        var parts = Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(KeyFile), null, DataProtectionScope.CurrentUser)).Split('\n');
        return (parts[0], parts[1]);
    }

    public static SqliteConnection Open()
    {
        Directory.CreateDirectory(Dir);
        var db = new SqliteConnection($"Data Source={DbPath}");
        db.Open();
        using var c = db.CreateCommand();
        c.CommandText = """
            CREATE TABLE IF NOT EXISTS snaps(day TEXT NOT NULL, appid INTEGER NOT NULL, name TEXT NOT NULL,
                                             minutes INTEGER NOT NULL, PRIMARY KEY(day, appid));
            """;
        c.ExecuteNonQuery();
        return db;
    }
}

static class Commands
{
    public static async Task<int> Snap(CancellationToken ct)
    {
        var (steamId, key) = Store.LoadSecret();
        using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(20) };
        var url = $"https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key={key}&steamid={steamId}&include_appinfo=true&include_played_free_games=true";
        OwnedGamesResponse? data;
        try { data = await http.GetFromJsonAsync<OwnedGamesResponse>(url, ct); }
        catch (HttpRequestException e) { Console.Error.WriteLine($"Steam request failed: {e.StatusCode}"); return 3; } // never print the URL: it has the key

        var games = data?.Response?.Games ?? [];
        if (games.Count == 0) { Console.Error.WriteLine("No games returned: set Steam profile > Game details to Public."); return 1; }

        using var db = Store.Open();
        using var tx = db.BeginTransaction();
        var day = DateTime.UtcNow.ToString("yyyy-MM-dd");
        foreach (var g in games)
        {
            using var c = db.CreateCommand();
            c.Transaction = tx;
            c.CommandText = "INSERT OR REPLACE INTO snaps(day, appid, name, minutes) VALUES ($d, $a, $n, $m)";
            c.Parameters.AddWithValue("$d", day); c.Parameters.AddWithValue("$a", g.AppId);
            c.Parameters.AddWithValue("$n", g.Name); c.Parameters.AddWithValue("$m", g.PlaytimeForever);
            c.ExecuteNonQuery();
        }
        tx.Commit();
        Console.WriteLine($"Saved {games.Count} games for {day}.");
        return 0;
    }

    public static int Week()
    {
        using var db = Store.Open();
        using var c = db.CreateCommand();
        // minutes now minus minutes at the oldest snapshot inside the last 7 days
        c.CommandText = """
            WITH bounds AS (SELECT appid, MIN(day) AS d0, MAX(day) AS d1 FROM snaps
                            WHERE day >= date('now', '-7 days') GROUP BY appid)
            SELECT s1.name, s1.minutes - s0.minutes AS played
            FROM bounds b JOIN snaps s0 ON s0.appid = b.appid AND s0.day = b.d0
                          JOIN snaps s1 ON s1.appid = b.appid AND s1.day = b.d1
            WHERE played > 0 ORDER BY played DESC LIMIT 15;
            """;
        using var r = c.ExecuteReader();
        int rows = 0;
        while (r.Read()) { Console.WriteLine($"{r.GetInt64(1) / 60.0,6:0.0} h  {r.GetString(0)}"); rows++; }
        if (rows == 0) Console.WriteLine("Not enough history yet: snapshots need at least two different days.");
        return 0;
    }
}

record OwnedGamesResponse([property: JsonPropertyName("response")] OwnedGames? Response);
record OwnedGames([property: JsonPropertyName("games")] List<Game>? Games);
record Game([property: JsonPropertyName("appid")] int AppId,
            [property: JsonPropertyName("name")] string Name,
            [property: JsonPropertyName("playtime_forever")] int PlaytimeForever);
```
Hidden key input for `setup`: read with `Console.ReadKey(intercept: true)` in a loop, never as a command-line flag (it would land in shell history). One call per day per user is nowhere near any key limit. Later shells: a WPF chart window, a weekly Discord post ([[Discord Bots Build Guide]]), or a Command Palette command ([[Raycast and PowerToys Command Palette Extensions]]).

## What great looks like (acceptance bar)
An AI building a Steam tool can check its output against this list before calling it done.

| Area | Bar |
|---|---|
| First run | Works with **zero setup** for local features (installed games, sizes) and explains exactly why a key or public profile is needed before asking for either |
| Empty states | Distinct messages for: Steam not installed, no libraries found, private profile, key rejected (HTTP 403), Steam API down (5xx), offline |
| Speed | Local scan of 500 installed games under 1 s on an SSD; Web API results cached (owned games 6–24 h, app details 7 days) |
| Identity | Every game keyed by `appid`; names, icons and sizes are display data refreshed from the source |
| Secrets | No key in the binary, logs, crash reports, URLs shown in the UI or telemetry; key stored with DPAPI (Windows), Keychain (macOS) or libsecret (Linux) |
| Multi-platform | Finds Steam on Windows (registry), Linux (`~/.local/share/Steam`, `~/.steam/steam`, Flatpak `~/.var/app/com.valvesoftware.Steam/.local/share/Steam`) and macOS (`~/Library/Application Support/Steam`) |
| Steam Deck | Text readable at 1280×800, controller-navigable if it has a UI, no admin rights needed |
| Actions | Launch, install, uninstall and validate go through `steam://` URLs, never by touching game folders |
| Polish | Game art from Steam's CDN with a placeholder on 404; dark theme default; keyboard search; "Open in Steam" on every row |
| Honesty | A "What this app reads" page listing every file and endpoint |

## What the best Steam tools do (feature benchmark)
Use this as a feature menu; each line names the app it comes from.

| Feature | Seen in | Why users love it |
|---|---|---|
| Unified library across Steam, Epic, GOG, Xbox, itch | Playnite, GOG Galaxy 2.0 | One place for every game |
| Price history and lowest-price alerts | SteamDB, Augmented Steam, IsThereAnyDeal | Saves money; drives return visits |
| "How long to beat" next to every game | Augmented Steam, Playnite add-ons | Turns a backlog into a plan |
| Playtime graphs per day/week | Steam's year-in-review style apps, custom trackers | Steam only shows totals |
| Achievement progress and rarity | Completionist.me, AStats, Steam Hunters | Goal-setting for completionists |
| Patch notes feed for owned/installed games | SteamDB, Steam client news | Know when a favourite updated |
| Disk usage and "last played" cleanup | Steam's storage manager (built-in since 2022), third-party cleaners | Free space without guesswork |
| Deck verified / Proton rating badges | ProtonDB, ProtonDB for Steam extension | Deck and Linux players check this first |
| Wishlist sorting and filters Steam lacks | Augmented Steam, SteamDB | Power-user control |
| Friends' overlap ("we both own…") | Various web tools | Picks a co-op game in seconds |

## Steam on Linux, Steam Deck and macOS
- **Library file locations** (from memory, **unverified** on every distro): native `~/.local/share/Steam/steamapps/libraryfolders.vdf`; the symlink `~/.steam/steam` usually points there; Flatpak `~/.var/app/com.valvesoftware.Steam/.local/share/Steam`; macOS `~/Library/Application Support/Steam`.
- **Proton prefixes** live in `steamapps/compatdata/<appid>/pfx` (from memory). Read-only use only: for showing size or opening the folder.
- **Non-Steam shortcuts** are in `userdata/<accountid>/config/shortcuts.vdf`, which is **binary VDF**, not text (from memory). Writing it is how tools like Steam ROM Manager add shortcuts; only do this when Steam is closed, back the file up first, and tell the user. Treat as advanced.
- **Account IDs:** `userdata` folders use the 32-bit account ID. SteamID64 = `76561197960265728 + accountId`.

Not run — check before use.
```csharp
static string? FindSteamRoot()
{
    if (OperatingSystem.IsWindows())
        return Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string;

    var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
    string[] candidates = OperatingSystem.IsMacOS()
        ? [Path.Combine(home, "Library", "Application Support", "Steam")]
        : [Path.Combine(home, ".local", "share", "Steam"),
           Path.Combine(home, ".steam", "steam"),
           Path.Combine(home, ".var", "app", "com.valvesoftware.Steam", ".local", "share", "Steam")];
    return candidates.FirstOrDefault(p => File.Exists(Path.Combine(p, "steamapps", "libraryfolders.vdf")));
}

static long ToSteamId64(uint accountId) => 76561197960265728L + accountId;
```

## Store data (prices, genres, header art)
- `https://store.steampowered.com/api/appdetails?appids=<appid>&cc=gb&l=english` returns store data (price, genres, release date, header image). It is **undocumented and rate-limited** (community figure around 200 requests per 5 minutes per IP, **unverified**). Cache for days, request one app at a time, back off on HTTP 429.
- Header art: `https://cdn.cloudflare.steamstatic.com/steam/apps/<appid>/header.jpg` and `library_600x900.jpg` (capsule) have been stable CDN paths for years (from memory). Newer apps may use hashed asset paths, so fall back to the `header_image` field from `appdetails`.
- **App list:** the old `ISteamApps/GetAppList/v2` was reported as deprecated in 2025 in favour of `IStoreService/GetAppList/v1` (needs a key, paged with `last_appid`). **Unverified**: check the xpaw reference before relying on either.
- Prices differ by region: always pass `cc=` and show currency; never compare raw numbers across currencies.

## Second worked example: web dashboard with "Sign in through Steam" (TypeScript, Node 22)
A web app is the right shape when you want history graphs, sharing and no key setup for users: your server holds one key, caches heavily, and identifies users with Steam OpenID. This version checks the OpenID assertion by hand (no library) so it is easy to audit.

Not run — check before use.
```ts
// server.ts  — npm i hono @hono/node-server  (Node 22+, "type": "module")
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { getSignedCookie, setSignedCookie } from "hono/cookie";

const STEAM_KEY = process.env.STEAM_KEY!;          // server-side only
const COOKIE_SECRET = process.env.COOKIE_SECRET!;  // 32+ random bytes
const BASE = process.env.BASE_URL ?? "http://localhost:8787";
const OPENID = "https://steamcommunity.com/openid/login";

const app = new Hono();
const cache = new Map<string, { at: number; data: unknown }>();

app.get("/login", (c) => {
  const p = new URLSearchParams({
    "openid.ns": "http://specs.openid.net/auth/2.0",
    "openid.mode": "checkid_setup",
    "openid.return_to": `${BASE}/auth`,
    "openid.realm": BASE,
    "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
    "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
  });
  return c.redirect(`${OPENID}?${p}`);
});

app.get("/auth", async (c) => {
  const q = new URL(c.req.url).searchParams;
  if (q.get("openid.return_to") !== `${BASE}/auth`) return c.text("Bad return_to", 400);
  // Ask Steam to confirm the signature: send the same params back with mode=check_authentication
  const verify = new URLSearchParams(q);
  verify.set("openid.mode", "check_authentication");
  const res = await fetch(OPENID, { method: "POST", body: verify });
  const body = await res.text();
  if (!/is_valid\s*:\s*true/.test(body)) return c.text("Steam login failed", 401);
  const m = /^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(q.get("openid.claimed_id") ?? "");
  if (!m) return c.text("Bad claimed_id", 400);
  await setSignedCookie(c, "sid", m[1], COOKIE_SECRET, { httpOnly: true, secure: BASE.startsWith("https"), sameSite: "Lax", maxAge: 60 * 60 * 24 * 30 });
  return c.redirect("/");
});

app.get("/api/games", async (c) => {
  const sid = await getSignedCookie(c, COOKIE_SECRET, "sid");
  if (!sid) return c.json({ error: "login" }, 401);
  const hit = cache.get(sid);
  if (hit && Date.now() - hit.at < 6 * 3600_000) return c.json(hit.data);
  const url = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${STEAM_KEY}&steamid=${sid}&include_appinfo=true`;
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok) return c.json({ error: `steam ${r.status}` }, 502); // never echo the URL
  const json = (await r.json()) as { response?: { games?: unknown[] } };
  const data = { games: json.response?.games ?? [], private: !json.response?.games };
  cache.set(sid, { at: Date.now(), data });
  return c.json(data);
});

serve({ fetch: app.fetch, port: 8787 });
```
- Production: swap the in-memory `Map` for Redis or SQLite, add a per-user rate limit, and run behind HTTPS ([[ASP.NET Core Minimal API Zero to Deployed]] has the same ideas in C#).
- The `check_authentication` round-trip is what stops someone forging `claimed_id` in the URL. Skipping it is the classic bug.
- Add a nightly job that snapshots `playtime_forever` per signed-in user to build the history graphs, the feature Steam itself lacks.

## Distribution paths compared
| Path | Good for | Notes |
|---|---|---|
| GitHub Releases + winget manifest | Free open-source tools | Sign the binary to avoid SmartScreen warnings ([[Code Signing and SmartScreen]]) |
| Microsoft Store (MSIX) | Paid or freemium Windows tools | Store handles signing and updates; check the Store policies on third-party trademarks |
| Flathub | Linux and Steam Deck desktop mode | Flatpak sandbox needs `--filesystem` permission to read the Steam folder |
| Steam (Software category) | Polished tools with a big audience | US$100 Steam Direct fee per app, recouped after US$1,000 adjusted gross revenue (Steamworks docs, checked 2026-12-01) |
| Web app | Dashboards, sharing, history | You hold the key; cache to stay inside limits |
| Browser extension | Store-page enhancements | See [[Browser Extensions Build Guide]]; must not scrape logged-in pages for data you then send off-device |

## Common AI mistakes on Steam tools
1. **Putting the key in the client** "just for the demo". It ends up in the shipped build. Start with user-supplied keys or a backend from line one.
2. **Regex-parsing VDF.** Breaks on nested blocks and escapes. Use a parser.
3. **Treating an empty game list as "no games".** It is almost always a private profile.
4. **Hard-coding `C:\Program Files (x86)\Steam`.** Read the registry; libraries live on other drives.
5. **Trusting the OpenID callback without `check_authentication`.** Anyone can then log in as anyone.
6. **Using game names as keys.** Names change and are not unique.
7. **Hammering the store `appdetails` endpoint** in a loop on startup. Cache and queue.
8. **Writing `shortcuts.vdf` or `localconfig.vdf` while Steam runs.** Steam overwrites the file and may corrupt it.
9. **Logging full request URLs** (with `key=`) in exceptions.
10. **Offering idling, card farming or achievement unlocking** because a user asked. Out of scope for this vault.

---

## Pitfalls
- **Private profiles return empty lists**, not errors. Explain it in the UI.
- **Rate limits:** cache owned-games data for hours, not seconds.
- **Names and icons change.** Store `appid`s.
- **VDF is not JSON.** Don't regex it.
- **Several libraries on several drives** are common; some drives may be unplugged.
- **Workshop downloads outside Steam** are a grey area; open items in Steam instead.
- **Keys in URLs** end up in logs and crash reports. Scrub them.
- **Flatpak Steam** on Linux hides files under `~/.var/app/...`; a Flatpak-packaged tool also needs a filesystem permission to see them.
- **Region prices**: always pass `cc=` to store endpoints and display currency.
- **Account ID vs SteamID64** confusion when matching `userdata` folders; convert with the 76561197960265728 offset.
- **Forged OpenID logins** if `check_authentication` is skipped.

## Checklist
- [ ] No API key in the client binary; user key stored encrypted or calls via your backend
- [ ] Clear message for private profiles
- [ ] Local file parsing tolerant of missing drives and unknown keys
- [ ] Launch/uninstall only via `steam://` URLs
- [ ] "What this app reads" page; no passwords or cookies ever requested
- [ ] Trademark-safe name and icon
- [ ] Finds Steam on Windows, Linux (native and Flatpak), Steam Deck and macOS, or says clearly which it supports
- [ ] OpenID callback verified with `check_authentication`
- [ ] Separate, helpful messages for private profile, bad key, Steam down and offline
- [ ] Store data and art cached; 429 handled with back-off

## Quick reference
| Thing | Value |
|---|---|
| API host | `https://api.steampowered.com` |
| Key page | `https://steamcommunity.com/dev/apikey` |
| Steam path | `HKCU\Software\Valve\Steam` → `SteamPath` |
| Library list | `<Steam>\steamapps\libraryfolders.vdf` |
| App manifest | `<library>\steamapps\appmanifest_<appid>.acf` |
| Install dir | `<library>\steamapps\common\<installdir>` |
| Launch | `steam://rungameid/<appid>` |

## FAQ
**Does the Steam Web API cost anything?**
No. A user key is free from `steamcommunity.com/dev/apikey` for accounts that meet Valve's limits; the terms cap usage (100,000 calls a day is the commonly quoted figure, **unverified**).

**Can I put my API key in the app so users don't need one?**
No: anyone can extract it, and you are responsible for its use. Either users paste their own key, or your backend calls Steam and caches results.

**Why does GetOwnedGames return nothing?**
The profile's "Game details" privacy setting is not Public. Show that message instead of an empty list.

**Can I sell a Steam tool on Steam?**
Yes in the Software category with a Steamworks account and the Steam Direct fee (US$100 per app, recouped after US$1,000 adjusted gross revenue; checked 2026-12-01) and Valve's revenue share. Utilities like Wallpaper Engine do this.

**Is reading local Steam files allowed?**
Reading them is fine and common (Playnite does it). Never write them while Steam runs and never touch credentials or the `config` login files.

**Can I use the Steam logo?**
Not in a way that implies endorsement. Name it "X for Steam" and follow Valve's branding guidelines.

**Can my tool idle games or unlock achievements?**
No. That modifies account state and breaks the safety line this vault follows.

**How do I get a user's SteamID safely?**
Sign in through Steam (OpenID) on a backend, or ask for a profile URL and resolve vanity names with `ResolveVanityURL`. Never ask for a password.
**Does my tool work on Steam Deck?**
In desktop mode, yes, if it runs on Linux. Find Steam under `~/.local/share/Steam`, keep the UI readable at 1280×800, and ship as a Flatpak or AppImage ([[Mac and Linux Versions of Desktop Tools]]).

**How do I get game prices?**
The store `appdetails` endpoint with `cc=` for the region. It is undocumented, so cache hard and expect changes. For price history, link to SteamDB or IsThereAnyDeal rather than scraping them.

**Can I show my tool's users' friends?**
`ISteamUser/GetFriendList` returns friends only for public friend lists (from memory). Show only what the user can already see on Steam, and never store friends' data longer than needed.

---

## Unverified / changes fast
- Web API daily call cap; key requirements; `GetDetails` parameters; several endpoint names marked "from memory".
- Revenue share tiers (Steam Direct fee re-checked 2026-12-01).
- `steam://` command list; Sign in through Steam still OpenID 2.0; package names (AspNet.Security.OpenId.Steam, Gameloop.Vdf).
- Linux, Flatpak and macOS Steam paths; binary `shortcuts.vdf` format details.
- Store `appdetails` rate limit; CDN art paths for newer apps; `GetAppList` deprecation and replacement.
- Steam Direct fee confirmed as US$100 per app recouped after US$1,000 adjusted gross revenue (Steamworks docs, checked 2026-12-01); revenue share tiers still from memory.

## Real-world references
- [[Template - .NET CLI Tool]] — the starter for `playlog`-style tools.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Playnite and other Steam-aware tools.
- [[Platform Policies and Guidelines Directory]] — Steam Web API terms and Steamworks rules.
- [[Official Documentation Directory]] — Steamworks docs entry points.
- Steam Web API overview: https://partner.steamgames.com/doc/webapi_overview
- Community Web API reference: https://steamapi.xpaw.me/
- Steam Web API Terms of Use: https://steamcommunity.com/dev/apiterms

## Sources
- https://steamcommunity.com/dev/apiterms — Web API Terms of Use.
- https://partner.steamgames.com/doc/webapi_overview — Web API overview, public vs partner hosts.
- https://partner.steamgames.com/doc/webapi_overview/auth — key types and security.
- https://partner.steamgames.com/doc/webapi/IPlayerService — `GetOwnedGames` parameters.
- https://partner.steamgames.com/doc/webapi/IPublishedFileService — Workshop query.
- https://partner.steamgames.com/doc/webapi/ISteamRemoteStorage — `GetPublishedFileDetails`.
- https://steamapi.xpaw.me/IPublishedFileService — community interface reference.
- https://gist.github.com/BadgerCode/180d9b361af0c8a5c9b9d98c51f720ac — community notes on Steam APIs.
- (Search budget ran out before Steam Direct and rate-limit facts could be re-checked in 2026-11.)
- https://partner.steamgames.com/doc/gettingstarted/appfee — Steam Direct fee (US$100 per app, recouped after US$1,000 adjusted gross revenue per the localised page), checked 2026-12-01.
- https://openid.net/specs/openid-authentication-2_0.html — OpenID 2.0 `check_authentication` flow used in the TypeScript example.

## Related
- [[Game-Adjacent Tools Build Guide]] · [[Game Detection and Per-Game Profiles]] · [[Launchers, Capture and Integrations]]
- [[Publishing Indie Games]] · [[Where to Sell Desktop Software]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
- [[App Types Playbook MOC]]
