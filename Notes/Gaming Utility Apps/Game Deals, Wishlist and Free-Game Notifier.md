---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, deals, prices, wishlist, notifications, steam, isthereanydeal, cheapshark, browser-extension, csharp]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Build a game price tracker, wishlist watcher and free-game notifier that stays within each data source's terms: IsThereAnyDeal and CheapShark APIs, Steam store and wishlist data, Epic's free-games feed (undocumented), regional prices and tax display, historical-low logic, alert rules that avoid spam, affiliate-link disclosure across UK/US/EU, and why grey-market key shops need a warning; with a C# tray wishlist watcher and an MV3 browser extension that shows historical lows on store pages."
use-when: ["building a game deals tracker, wishlist price alert or free-games notifier (desktop, bot, extension or website)", "choosing between IsThereAnyDeal, CheapShark, gg.deals and store endpoints for price data", "showing 'historical low' or regional prices correctly", "adding affiliate links to a gaming tool legally", "designing price-drop notifications people don't mute"]
stack: [csharp, dotnet, typescript, chrome-mv3, http, sqlite]
level: intermediate
verified: 2026-12-01
---

# Game Deals, Wishlist and Free-Game Notifier

> [!summary] TL;DR
> - **Use an aggregator API, not scrapers.** IsThereAnyDeal (ITAD, free API key, OpenAPI docs, many stores, price history) and CheapShark (no key, fewer stores, simple) cover most needs; gg.deals offers a prices API too. Scraping store pages breaks, gets your IP blocked, and often breaches terms.
> - **Steam has no official price API.** `store.steampowered.com/api/appdetails` is undocumented, rate-limited and used by everyone at their own risk; the wishlist moved to the Web API (`IWishlistService/GetWishlist`) in 2024 (**unverified** details). Epic's free-game list comes from an undocumented `freeGamesPromotions` JSON endpoint that can change at any time.
> - **Prices are regional and tax rules differ:** UK/EU store prices include VAT; US Steam prices are shown before sales tax. Always store `(store, region, currency, price, regular price, cut %, timestamp)` and never convert currencies to compare "cheapest worldwide" (region-locking and terms).
> - **A good alert is rare and specific:** "new historical low", "under your target price", "free to keep", with a cooldown per game. Batch daily digests; respect quiet hours.
> - **Affiliate links need clear disclosure** (US FTC, UK ASA/CAP and CMA, EU unfair commercial practices rules). Mark grey-market key resellers separately or leave them out; payment disputes and revoked keys land on your users.

## Use this note when
- You are building a price tracker, wishlist alert tool, free-games channel bot, deals website or a store-page browser extension.
- You need to know which data source is allowed for what, and how to show prices honestly.
- Wrong note? Reading the user's Steam library and Web API basics is [[Steam Tools Build Guide]]; launcher libraries and playtime are [[Launchers, Capture and Integrations]]; notification design in general is [[Notifications, Toasts and Alerts - Designing a Feedback System]]; server-side fan-out is [[Notification System Backend - Inbox, Preferences and Fan-out]].

Part of [[Gaming Utility Apps MOC]].

---

## Data sources compared (2026-12)

| Source | What it gives | Access | Coverage | Terms to respect | Status |
|---|---|---|---|---|---|
| **IsThereAnyDeal API** | Game lookup by Steam app ID/title, current prices across stores, historical lows, deals list, bundles, waitlist (user OAuth) | Free API key (query param), OAuth for user data | Dozens of official stores + optional key shops | Attribution, no reselling raw data, rate limits on the docs (**unverified** numbers) | Active; docs at docs.isthereanydeal.com (fetch refused 2026-12-01) |
| **CheapShark API** | Deals, games by Steam app ID, stores list, price alerts by email | No key | ~30 PC stores (**unverified** count) | Asks for attribution and reasonable request rates; links include their redirect | Active |
| **gg.deals API** | Prices for Steam app IDs across official stores and key shops | Free key | Large | Their terms; attribution | Active (**unverified** limits) |
| **Steam store `appdetails`** | Price overview per region (`cc=`), release, metadata | No key, undocumented | Steam only | Unofficial; heavy rate limits (often quoted ~200 requests per 5 min, **unverified**) | Works, may change |
| **Steam Web API `IWishlistService/GetWishlist`** | A user's wishlist app IDs (public profiles) | Web API key | Steam | Steam Web API terms; key server-side | Introduced 2024 (**unverified**) |
| **Epic `freeGamesPromotions`** | Current and upcoming free games with dates | No key, undocumented | Epic only | Unofficial; shape changes | Widely used by bots |
| **GOG catalog endpoints** | Prices, discounts | Undocumented | GOG | Unofficial | Changes often |
| **Store affiliate feeds** (Humble, Fanatical, Green Man Gaming, GOG) | Prices + affiliate links | Partner sign-up | That store | Partner agreement, disclosure | Terms vary |
| Scraping store HTML | Anything | — | — | Often against terms; brittle | Avoid |

Rule: **one aggregator as primary** (ITAD or CheapShark), a store endpoint only for things the aggregator lacks (Steam regional price check, Epic free games), and a cache in front of everything.

## Endpoints to know (verify before use)

| Purpose | Request (shape) | Notes |
|---|---|---|
| CheapShark deals | `GET https://www.cheapshark.com/api/1.0/deals?storeID=1&upperPrice=15&sortBy=Savings&pageSize=60` | `storeID=1` is Steam; `/stores` lists IDs |
| CheapShark game by Steam app | `GET https://www.cheapshark.com/api/1.0/games?steamAppID=620` | Returns `gameID`, cheapest price ever |
| CheapShark game detail | `GET https://www.cheapshark.com/api/1.0/games?id=<gameID>` | Current deals per store + `cheapestPriceEver` |
| ITAD lookup | `GET https://api.isthereanydeal.com/games/lookup/v1?key=YOUR_API_KEY&appid=620` | Returns ITAD game ID (**unverified** version suffix) |
| ITAD prices | `POST https://api.isthereanydeal.com/games/prices/v3?key=YOUR_API_KEY&country=GB` with a JSON array of ITAD IDs | Current deals + historical low per game (**unverified** version) |
| ITAD history low | `POST .../games/historylow/v1?key=...&country=GB` | Lows per game (**unverified**) |
| Steam price | `GET https://store.steampowered.com/api/appdetails?appids=620&cc=gb&filters=price_overview` | `final`, `initial`, `discount_percent`, `currency`; prices in minor units |
| Steam wishlist | `GET https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=7656...` | Public wishlists only (**unverified** key requirement) |
| Epic free games | `GET https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-GB&country=GB` | Parse `promotions.promotionalOffers` (current) and `upcomingPromotionalOffers` |

Not run — check before use. Keys go in server config or the user's own settings, never in source control.

## Data model

Not run — check before use.

```sql
-- SQLite schema for a tracker (desktop or server)
CREATE TABLE game (
  id            INTEGER PRIMARY KEY,
  steam_app_id  INTEGER UNIQUE,
  itad_id       TEXT UNIQUE,
  title         TEXT NOT NULL
);
CREATE TABLE price_observation (
  game_id       INTEGER NOT NULL REFERENCES game(id),
  store         TEXT NOT NULL,          -- 'steam', 'gog', 'epic', 'humble', ...
  region        TEXT NOT NULL,          -- ISO country, e.g. 'GB', 'US', 'DE'
  currency      TEXT NOT NULL,          -- ISO 4217
  price_minor   INTEGER NOT NULL,       -- 1499 = 14.99
  regular_minor INTEGER NOT NULL,
  cut_pct       INTEGER NOT NULL,
  is_keyshop    INTEGER NOT NULL DEFAULT 0,
  url           TEXT NOT NULL,
  observed_at   TEXT NOT NULL,          -- ISO 8601 UTC
  expires_at    TEXT,                   -- deal end, when known
  PRIMARY KEY (game_id, store, region, observed_at)
);
CREATE TABLE watch (
  game_id       INTEGER NOT NULL REFERENCES game(id),
  region        TEXT NOT NULL,
  target_minor  INTEGER,                -- NULL = alert on historical low only
  official_only INTEGER NOT NULL DEFAULT 1,
  last_alert_at TEXT,
  last_alert_minor INTEGER,
  PRIMARY KEY (game_id, region)
);
CREATE INDEX ix_obs_game ON price_observation (game_id, region, observed_at);
```

Money rules: integers in minor units, ISO currency codes, never floats ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]). Store the region the price was fetched for; prices for `GB` and `DE` are different products in practice.

## Showing prices honestly

| Topic | Rule |
|---|---|
| Tax | UK and EU prices shown by stores include VAT; US prices usually exclude sales tax. Label "incl. VAT" / "before tax" per region |
| Currency | Show the store's own currency for the user's region; no live FX conversion for "cheapest" claims |
| Historical low | Say over what period and which stores ("lowest on official stores since 2019, per ITAD") |
| "Free" | Distinguish **free to keep** (claim and own) from **free weekend** and **free-to-play** |
| Key shops | Default off; if on, label "Key reseller (unofficial)" and show official price next to it |
| Deal end | Show end time in the user's time zone with absolute date ("ends 2026-12-08 18:00 GMT") |
| DLC and editions | Match the exact package; "Deluxe" ≠ base game |
| Bundles | Show per-game value carefully; not a price for the single game |

### Historical-low logic
- A **new historical low** is `price < min(previous observed prices in region, official stores)`. Equal to the previous low is "matches historical low", a weaker alert.
- Use the aggregator's historical data when you start; your own observations only cover the time you have been running.
- Ignore errors and placeholder prices (0 for unreleased, absurd cuts from data bugs): require two observations or a store-confirmed price before alerting on suspicious drops (>95 % cut on a non-free promo).

## Alert design (people keep alerts they trust)

| Rule | Why |
|---|---|
| Default triggers: new historical low, below user's target, free to keep | Everything else is noise |
| Cooldown per game per region (7 days) unless the price drops further | Prevents daily repeats during a sale |
| Daily digest by default; instant only for free-to-keep and user-marked "must have" | Notification fatigue |
| Quiet hours and time zone | Not 3 a.m. |
| Each alert says price, regular price, cut, store, end date, why it fired | Actionable |
| One-click "Stop alerts for this game" | Trust |
| Big sale events: one summary, not 80 alerts | Steam seasonal sales put most of a wishlist on sale at once |

## Affiliate links and disclosure

| Region | Rule of thumb | Source family |
|---|---|---|
| US | Clear and conspicuous disclosure near the link ("We may earn a commission") | FTC Endorsement Guides |
| UK | Ads and affiliate content must be obviously identifiable; CMA/ASA guidance on hidden advertising | CAP Code, CMA, DMCC Act 2024 |
| EU | Unfair commercial practices rules: commercial intent must be clear; ranking parameters disclosed if you rank offers (Omnibus Directive) | UCPD as amended |

Practical:
- Put a short disclosure on every page/embed/notification that contains affiliate links, plus a full explanation in About.
- **Ranking honesty:** if paid placement or affiliate status changes order, say so. Default sort by price.
- Steam has no affiliate programme; Humble, Fanatical, Green Man Gaming, GOG and others have partner programmes with their own terms (**unverified** which are open in 2026).
- Store/brand names and logos: use names in text; logos only per each store's brand guidelines. Add "not affiliated with Valve/Epic/…".

## Grey-market key shops
Key resellers (marketplaces where third parties sell keys) are legal in many places but carry real risks: keys bought with stolen cards get revoked, region-locked keys fail, and developers often receive nothing. If you include them: off by default, labelled, never above an official store at the same price, and with a help text. Many deal communities and developers prefer tools that hide them; ITAD and gg.deals let you filter.

## Product shapes

| Shape | Strengths | Watch out |
|---|---|---|
| **Desktop tray watcher** | Uses the user's own wishlist and region; no server needed with CheapShark | Keys for ITAD in the user's settings or via your proxy |
| **Discord bot** (#free-games, #deals) | Huge demand; community value | Rate limits across many servers: fetch once, fan out; keys server-side ([[Discord Bots Build Guide]]) |
| **Browser extension** on store pages | Shows history where decisions happen | Store review, minimal permissions, no injecting ads ([[Browser Extensions Build Guide]]) |
| **Website + email alerts** | SEO, accounts, cross-device | Email deliverability, GDPR consent |
| **Mobile app** | Push alerts | Push setup and store policies ([[Push Notifications and Deep Links]]) |

## Decision guide

| If… | Then… |
|---|---|
| Hobby tool, Steam + a few stores, no backend | CheapShark direct from the client |
| Many stores, history, user waitlists | ITAD with a backend proxy holding the key |
| Need exact Steam price in the user's region | Steam `appdetails` with `cc=`, cached 6–12 h, small volume |
| Free-games channel | Epic `freeGamesPromotions` + ITAD/CheapShark "free" deals + GOG giveaways (manual curation if needed) |
| Thousands of users | Fetch per *game*, not per user; diff and fan out |
| Monetising | Affiliate links with disclosure, or a paid tier for instant alerts; never sell user data |

## What great looks like (acceptance bar)
- [ ] Data comes from documented APIs where they exist; every undocumented endpoint is behind an adapter with a health check and a "source unavailable" UI.
- [ ] All fetches go through a cache with per-source rate limits; one request per game per source per interval regardless of user count.
- [ ] Prices stored in minor units with currency, region, store and timestamp; tax label per region.
- [ ] Alerts: new low / target / free-to-keep only, cooldowns, digest, quiet hours, one-click mute.
- [ ] Key shops off by default and labelled.
- [ ] Affiliate disclosure visible next to links; ranking by price by default.
- [ ] Wishlist import works for public profiles and explains how to make a wishlist public (or lets users add games manually).

---

## Worked example: Steam wishlist price watcher in a C# tray utility

Goal: a tray app reads the user's public Steam wishlist, checks prices in their region once every 6 hours via CheapShark (no key) plus Steam's regional price for confirmation, and sends a Windows toast for new lows or target hits.

Not run — check before use.

```csharp
// DealWatcher.cs - wishlist price watcher (.NET 10). Uses CheapShark (no key) and Steam appdetails for the regional price.
using System.Net.Http.Json;
using System.Text.Json.Serialization;

public sealed record PriceOverview(
    [property: JsonPropertyName("currency")] string Currency,
    [property: JsonPropertyName("initial")] int Initial,
    [property: JsonPropertyName("final")] int Final,
    [property: JsonPropertyName("discount_percent")] int DiscountPercent);

public sealed record CheapSharkGame(
    [property: JsonPropertyName("gameID")] string GameId,
    [property: JsonPropertyName("cheapest")] string Cheapest,
    [property: JsonPropertyName("external")] string Title);

public sealed record Alert(int AppId, string Title, string Reason, PriceOverview Price);

public sealed class DealWatcher(HttpClient http, IPriceStore store, string countryCode)
{
    private static readonly SemaphoreSlim SteamGate = new(1, 1);

    public async Task<List<Alert>> CheckAsync(IEnumerable<int> appIds, CancellationToken ct)
    {
        var alerts = new List<Alert>();
        foreach (var appId in appIds)
        {
            var price = await SteamPriceAsync(appId, ct);
            if (price is null) continue;                                   // free, unreleased or unavailable in region
            var title = (await CheapSharkAsync(appId, ct))?.Title ?? $"App {appId}";

            var previousLow = await store.LowestAsync(appId, countryCode, ct);   // from own history
            var watch = await store.WatchAsync(appId, countryCode, ct);
            await store.SaveAsync(appId, countryCode, price, DateTimeOffset.UtcNow, ct);

            string? reason = null;
            if (previousLow is int low && price.Final < low) reason = "New lowest price seen";
            else if (watch?.TargetMinor is int target && price.Final <= target) reason = "Below your target price";

            if (reason is not null && watch is not null && !InCooldown(watch, price.Final))
            {
                alerts.Add(new Alert(appId, title, reason, price));
                await store.MarkAlertedAsync(appId, countryCode, price.Final, ct);
            }
        }
        return alerts;
    }

    private static bool InCooldown(Watch w, int priceMinor) =>
        w.LastAlertAt is { } at && DateTimeOffset.UtcNow - at < TimeSpan.FromDays(7)
        && w.LastAlertMinor is int last && priceMinor >= last;

    private async Task<PriceOverview?> SteamPriceAsync(int appId, CancellationToken ct)
    {
        await SteamGate.WaitAsync(ct);                                      // one request at a time
        try
        {
            await Task.Delay(TimeSpan.FromSeconds(1.5), ct);               // stay well under undocumented limits
            var url = $"https://store.steampowered.com/api/appdetails?appids={appId}&cc={countryCode}&filters=price_overview";
            var doc = await http.GetFromJsonAsync<Dictionary<string, AppDetailsEnvelope>>(url, ct);
            return doc is not null && doc.TryGetValue(appId.ToString(), out var env) && env.Success
                ? env.Data?.PriceOverview : null;
        }
        catch (HttpRequestException) { return null; }
        finally { SteamGate.Release(); }
    }

    private async Task<CheapSharkGame?> CheapSharkAsync(int appId, CancellationToken ct)
    {
        try
        {
            var list = await http.GetFromJsonAsync<List<CheapSharkGame>>(
                $"https://www.cheapshark.com/api/1.0/games?steamAppID={appId}", ct);
            return list?.FirstOrDefault();
        }
        catch (HttpRequestException) { return null; }
    }

    private sealed record AppDetailsEnvelope(
        [property: JsonPropertyName("success")] bool Success,
        [property: JsonPropertyName("data")] AppData? Data);
    private sealed record AppData(
        [property: JsonPropertyName("price_overview")] PriceOverview? PriceOverview);
}

public sealed record Watch(int? TargetMinor, DateTimeOffset? LastAlertAt, int? LastAlertMinor);

public interface IPriceStore
{
    Task<int?> LowestAsync(int appId, string region, CancellationToken ct);
    Task<Watch?> WatchAsync(int appId, string region, CancellationToken ct);
    Task SaveAsync(int appId, string region, PriceOverview p, DateTimeOffset at, CancellationToken ct);
    Task MarkAlertedAsync(int appId, string region, int priceMinor, CancellationToken ct);
}
```

Steps around it:
1. **Region**: default from Windows region (`RegionInfo.CurrentRegion.TwoLetterISORegionName`), editable, because store region follows the Steam account, not the PC.
2. **Wishlist import**: the user pastes their profile URL; resolve to SteamID64 and call the wishlist Web API through *your* proxy if a key is required ([[Steam Tools Build Guide]]), or let users add games by URL/app ID with no account at all.
3. **Schedule**: every 6 hours with jitter, only when on AC power or not in a game ([[Background Scheduling and Timers in Client Apps]]); pause during full-screen games.
4. **Toast**: "Hades II, £14.99 (−40%), new lowest price seen. Ends 2026-12-08." Buttons: *Open store*, *Mute this game*. Use the Windows App SDK notification APIs ([[Notifications Settings Logging and System Integration]]).
5. **Digest mode**: collect alerts and show one toast at the user's chosen time with "7 wishlist games on sale".
6. **Formatting**: `(price.Final / 100m).ToString("C", CultureInfo for currency)`; be careful with zero-decimal currencies like JPY (Steam still uses minor units; check per currency).
7. **Attribution**: "Prices via CheapShark and Steam" in About.

## Second worked example: historical-low badge on store pages (Chrome MV3 extension + tiny backend)

Goal: when a user views a Steam store page, a small badge shows the current best official price and the historical low from ITAD. The ITAD key stays on your backend.

Manifest (minimal permissions):

Not run — check before use.

```json
{
  "manifest_version": 3,
  "name": "Price History Badge",
  "version": "1.0.0",
  "description": "Shows the historical low price on store pages.",
  "permissions": ["storage"],
  "host_permissions": ["https://api.example-deals-backend.com/*"],
  "content_scripts": [{
    "matches": ["https://store.steampowered.com/app/*"],
    "js": ["content.js"],
    "css": ["badge.css"],
    "run_at": "document_idle"
  }],
  "background": { "service_worker": "background.js", "type": "module" }
}
```

```ts
// background.ts - fetches from your backend; content scripts can't call cross-origin APIs freely in MV3
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== "price" || !Number.isInteger(msg.appId)) return;
  (async () => {
    const { country = "GB" } = await chrome.storage.sync.get("country");
    try {
      const res = await fetch(`https://api.example-deals-backend.com/v1/price?appid=${msg.appId}&country=${country}`);
      sendResponse(res.ok ? await res.json() : null);
    } catch { sendResponse(null); }
  })();
  return true;   // keep the channel open for the async response
});
```

```ts
// content.ts - inserts a badge next to the purchase area; text only, no remote HTML
const m = location.pathname.match(/^\/app\/(\d+)/);
if (m) {
  chrome.runtime.sendMessage({ type: "price", appId: Number(m[1]) }, (data: null | {
    current: { store: string; price: string; cut: number; url: string };
    low: { price: string; date: string; store: string };
    affiliate: boolean;
  }) => {
    if (!data) return;
    const box = document.createElement("div");
    box.className = "phb-badge";
    const line1 = document.createElement("div");
    line1.textContent = `Best now: ${data.current.price} at ${data.current.store} (−${data.current.cut}%)`;
    const line2 = document.createElement("div");
    line2.textContent = `Historical low: ${data.low.price} (${data.low.store}, ${data.low.date})`;
    const link = document.createElement("a");
    link.href = data.current.url; link.target = "_blank"; link.rel = "noopener noreferrer sponsored";
    link.textContent = "View deal";
    box.append(line1, line2, link);
    if (data.affiliate) {
      const note = document.createElement("small");
      note.textContent = "We may earn a commission from this link.";
      box.append(note);
    }
    document.querySelector(".game_area_purchase, #game_area_purchase")?.prepend(box);
  });
}
```

Backend (`/v1/price`): look up the ITAD ID for the app (cache forever), fetch prices and history low for the country (cache 1–3 h), return only the fields above. Rate-limit per client IP and per extension install ID ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

Store-review notes: declare the backend in the privacy policy; send only the app ID and country, never the page URL history; use `textContent`, not `innerHTML`; and don't alter Steam's purchase buttons ([[Browser Extensions Build Guide]], [[Browser Extension Autofill and Pitfalls]]). Augmented Steam is the established extension in this space; study what it shows and how it credits ITAD.

### The backend endpoint (Node 22, Hono-style handler)

The extension and any bot or app share one small service. It holds the ITAD key, caches aggressively and returns a stable, minimal shape, so a change in the upstream API means one fix on the server instead of an extension re-review.

Not run — check before use. ITAD paths and field names are **unverified**; check the OpenAPI document before wiring.

```ts
// price-service.ts - /v1/price?appid=620&country=GB with layered caching and request coalescing
import { Hono } from "hono";

const ITAD = "https://api.isthereanydeal.com";
const KEY = process.env.ITAD_API_KEY!;                 // server env only
const idCache = new Map<number, string>();             // steam appid -> ITAD id (stable: cache forever)
const priceCache = new Map<string, { at: number; body: unknown }>();
const inflight = new Map<string, Promise<unknown>>();  // coalesce identical concurrent requests
const PRICE_TTL_MS = 2 * 60 * 60 * 1000;               // 2 h

async function itadId(appid: number): Promise<string | null> {
  if (idCache.has(appid)) return idCache.get(appid)!;
  const r = await fetch(`${ITAD}/games/lookup/v1?key=${KEY}&appid=${appid}`);
  if (!r.ok) return null;
  const j = await r.json() as { found: boolean; game?: { id: string } };
  if (!j.found || !j.game) return null;
  idCache.set(appid, j.game.id);
  return j.game.id;
}

async function fetchPrice(appid: number, country: string) {
  const id = await itadId(appid);
  if (!id) return null;
  const [pricesRes, lowRes] = await Promise.all([
    fetch(`${ITAD}/games/prices/v3?key=${KEY}&country=${country}&nondeals=true`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([id]) }),
    fetch(`${ITAD}/games/historylow/v1?key=${KEY}&country=${country}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify([id]) }),
  ]);
  if (!pricesRes.ok || !lowRes.ok) throw new Error("upstream");
  const prices = await pricesRes.json() as any[];
  const lows = await lowRes.json() as any[];
  const deals = (prices[0]?.deals ?? []).filter((d: any) => d.shop && !d.shop.keyshop); // official stores only (field name unverified)
  const best = deals.sort((a: any, b: any) => a.price.amountInt - b.price.amountInt)[0];
  const low = lows[0]?.low;
  if (!best) return null;
  return {
    current: { store: best.shop.name, price: `${best.price.amount} ${best.price.currency}`, cut: best.cut, url: best.url },
    low: low ? { price: `${low.price.amount} ${low.price.currency}`, date: String(low.timestamp).slice(0, 10), store: low.shop?.name ?? "" } : null,
    affiliate: false,
    source: "IsThereAnyDeal",
  };
}

const app = new Hono();
app.get("/v1/price", async c => {
  const appid = Number(c.req.query("appid"));
  const country = (c.req.query("country") ?? "US").toUpperCase();
  if (!Number.isInteger(appid) || appid <= 0 || !/^[A-Z]{2}$/.test(country)) return c.json({ error: "bad request" }, 400);

  const key = `${appid}:${country}`;
  const hit = priceCache.get(key);
  if (hit && Date.now() - hit.at < PRICE_TTL_MS) return c.json(hit.body);

  if (!inflight.has(key)) {
    inflight.set(key, fetchPrice(appid, country)
      .then(body => { priceCache.set(key, { at: Date.now(), body }); return body; })
      .finally(() => inflight.delete(key)));
  }
  try {
    const body = await inflight.get(key);
    return body ? c.json(body) : c.json(null, 404);
  } catch {
    return hit ? c.json(hit.body) : c.json({ error: "upstream unavailable" }, 503);  // serve stale on failure
  }
});

export default app;
```

Design points:
- **Coalescing** stops a sale-day spike (thousands of users opening the same store page) from becoming thousands of upstream calls.
- **Serve stale on error**: a two-hour-old price with its timestamp beats an empty badge.
- **Shape stability**: the extension depends on `current`, `low`, `affiliate`; upstream changes stay inside `fetchPrice`.
- Put a per-IP rate limit and a per-install token in front in production; log upstream status codes, not user data ([[Observability Logs Metrics Traces and Uptime]]).
- Tests: record one upstream response per case (on sale, not on sale, no history, unknown app) as fixtures and test the mapping without network.

### Variant: free-games Discord channel
A bot fetches the Epic feed every 30 minutes, diffs by offer ID, and posts one embed per new free-to-keep game with start/end times as Discord timestamps (`<t:UNIX:F>`). Fetch once for all servers; store which offers were posted per server; let admins choose stores and a role to ping ([[Discord Bot Features That Make a Great Bot]]).

---

## Common AI mistakes on deal trackers

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Scraping Steam store HTML for prices | Brittle, blocked, terms | `appdetails` sparingly or an aggregator |
| Polling every game for every user | Rate limits explode | Fetch per game, fan out per user |
| Prices as `double` | Rounding errors | Integer minor units + currency |
| Converting all prices to USD to find "cheapest" | Region locks, tax, terms | Compare within the user's region |
| Alerting on every discount | Users mute the app | Historical low / target / free-to-keep |
| Putting the ITAD or Steam key in the extension | Key leak | Backend proxy |
| Treating "free weekend" as "free" | Misleading | Distinguish clearly |
| Affiliate links with no disclosure | Breaks FTC/CAP/UCPD rules | Visible disclosure |
| Ranking key shops first by default | Revoked keys, angry users | Off by default, labelled |
| `innerHTML` with API strings in a content script | XSS on a store page | `textContent` |

## Pitfalls
- **Unreleased and delisted games** return no price; show "Not on sale in your region".
- **Packages vs apps**: a game may be sold as several packages (sub IDs); `appdetails` shows the default package.
- **Regional exclusions**: a game can be unavailable in some countries; don't show other regions' prices as buyable.
- **Sale start lag**: store caches update minutes after the sale starts; first observation might be stale.
- **Time zones**: Steam sales end at fixed Pacific times; display in local time with the absolute date.
- **Duplicate titles**: match by store app ID, not by title.

## Checklist
- [ ] Sources chosen per feature; adapters with health checks.
- [ ] Cache + per-source rate limiter.
- [ ] Money model with region, currency, tax label.
- [ ] Historical-low and target logic with suspicious-price guard.
- [ ] Alert cooldowns, digest, quiet hours, mute.
- [ ] Key shops labelled/off; affiliate disclosure.
- [ ] Attribution to data providers; trademark notices.

## Quick reference

| Item | Value |
|---|---|
| CheapShark base | `https://www.cheapshark.com/api/1.0/` |
| ITAD base | `https://api.isthereanydeal.com/` (key as `key=` query param) |
| Steam price | `store.steampowered.com/api/appdetails?appids=ID&cc=CC&filters=price_overview` |
| Steam price units | Minor units (`1499` = 14.99) |
| Epic free games | `store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=&country=` |
| Discord timestamp | `<t:UNIX_SECONDS:F>` |
| Default alert cooldown | 7 days per game per region |

## FAQ
- **Is the Steam `appdetails` endpoint allowed?** It is public but undocumented; many tools use it at low volume. Heavy use gets rate-limited. Use an aggregator for volume.
- **Do I need an ITAD key for a desktop app?** Yes for ITAD; ship requests through your backend or let advanced users enter their own key. CheapShark needs no key.
- **Can I show prices from other countries?** As information, yes; as "buy here", no, if the store region-locks purchases.
- **Can a bot post free games in thousands of servers?** Yes: fetch once, cache, and post with per-guild settings and Discord rate limits in mind.
- **How do I make money?** Affiliate links with disclosure, a supporter tier (instant alerts, more watches), or sponsorship clearly marked. Selling user wishlists is out.
- **What about console stores?** PlayStation/Xbox/Nintendo have no public price APIs; some aggregators cover them. Check their terms.
- **Is a historical low from my own data reliable?** Only for the period you've observed. Use the aggregator's history for claims.

## Unverified / changes fast
- ITAD endpoint versions (`/games/lookup/v1`, `/games/prices/v3`, `/games/historylow/v1`), rate limits and attribution wording; the docs site refused automated fetches on 2026-12-01.
- CheapShark store count and rate guidance; gg.deals API limits.
- Steam `IWishlistService/GetWishlist` parameters and key requirement; `appdetails` limits.
- Epic `freeGamesPromotions` response shape (undocumented).
- Which stores run open affiliate programmes in 2026; UK DMCC Act enforcement details for affiliate content.

## Real-world references
- Study: Augmented Steam (extension, ITAD-powered), IsThereAnyDeal waitlists, CheapShark alerts, community free-games bots. See [[Reference Repos - Browser Extensions]] and [[Discord Bot Teardowns - What the Top Bots Do Right]].
- Docs: docs.isthereanydeal.com (OpenAPI), apidocs.cheapshark.com, Steamworks Web API reference, FTC Endorsement Guides, CAP Code section on recognising marketing communications. See [[Official Documentation Directory]] and [[Platform Policies and Guidelines Directory]].
- Neighbouring: [[Steam Tools Build Guide]], [[Affiliate and Creator Partnerships]], [[Legal and Ops for Indie Software]].

## Sources
- docs.isthereanydeal.com (OpenAPI page exists; lookup structure `/lookup/{what}/{by}`; via search summary, 2026-12-01; direct fetch returned 403).
- apidocs.cheapshark.com (public API collection; via search listing, 2026-12-01).
- store-site-backend-static.ak.epicgames.com/freeGamesPromotions (undocumented; used by many community tools; via search summary, 2026-12-01).
- Steam `appdetails`, wishlist API, disclosure law summaries: from memory, not re-fetched (marked unverified).

## Related
- [[Gaming Utility Apps MOC]] · [[Steam Tools Build Guide]] · [[Launchers, Capture and Integrations]]
- [[Notifications, Toasts and Alerts - Designing a Feedback System]] · [[Notification System Backend - Inbox, Preferences and Fan-out]]
- [[Browser Extensions Build Guide]] · [[Discord Bots Build Guide]] · [[Affiliate and Creator Partnerships]]
- [[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]] · [[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]]
