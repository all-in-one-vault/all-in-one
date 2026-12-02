---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, bots, teams, whatsapp, kick, streaming]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build bots for Microsoft Teams (Teams SDK and Microsoft 365 Agents Toolkit, Bot Framework archived, Workflows webhooks), WhatsApp (Cloud API webhooks with X-Hub-Signature-256, 24-hour window, templates, 2026-01-15 general-purpose AI chatbot ban) and Kick (OAuth 2.1 PKCE at id.kick.com, chat API, event webhooks signed with RSA-SHA256), with C# and TypeScript code."
use-when: ["building a Microsoft Teams bot or channel notifier", "building a WhatsApp customer-service or notification bot", "building a Kick chat bot, alert overlay or streamer tool", "porting a Discord/Twitch bot to Teams, WhatsApp or Kick", "checking platform rules before selling a bot"]
stack: [csharp, dotnet, aspnetcore, typescript, nodejs, teams, whatsapp, kick]
level: intermediate
---

# Teams, WhatsApp Bots and Kick Streamer Tools Build Guide

> [!summary] TL;DR
> - **Teams:** new bots use the **Teams SDK** (TypeScript, C#, Python) or the **Microsoft 365 Agents SDK**, scaffolded with the **Microsoft 365 Agents Toolkit** (formerly Teams Toolkit). The **Bot Framework SDK is archived**; its support tickets ended **2025-12-31**. For one-way alerts, skip the bot and post Adaptive Cards to a **Workflows webhook**.
> - **WhatsApp:** only the official **Cloud API** (Meta Graph API). Webhook verify with `hub.challenge`, check **`X-Hub-Signature-256`**, reply free-form only inside the **24-hour customer-service window**; outside it, send approved **templates** (paid). **General-purpose AI chatbots are banned** from the Business API since **2026-01-15**. Never automate personal accounts (whatsapp-web.js, Baileys) for a product.
> - **Kick:** public API with **OAuth 2.1 + PKCE** at `https://id.kick.com`, API at `https://api.kick.com/public/v1`. Send chat with `POST /chat` (`type: "bot"` or `"user"`, 500 characters). Subscribe to webhooks with `POST /events/subscriptions`; verify `Kick-Event-Signature` (RSA, SHA-256, PKCS#1 v1.5) against the public key from `/public-key`.
> - Same core for all three: **one engine** (commands, state, rate limits) with thin **platform adapters**, like the Discord and Twitch guides.

## Use this note when
- You're adding Teams, WhatsApp or Kick as a platform for a bot or streamer tool.
- Wrong note? Discord: [[Discord Bots Build Guide]]. Telegram and Slack: [[Telegram and Slack Bots Build Guide]]. Twitch/YouTube chat bots and OBS overlays: [[Streamer Tools Build Guide - Twitch and YouTube]]. Webhook plumbing in depth: [[Webhooks Receiving and Sending Reliably]].

Part of [[App Types Playbook MOC]].

---

## Decision guide

| You want... | Build | Effort |
|---|---|---|
| Alerts into a Teams channel (build failed, sale made) | **Workflows webhook** + Adaptive Card POST | Very low |
| A Teams bot people chat with, commands, cards | **Teams SDK** app + Azure Bot registration | Medium |
| A Teams bot that's also a Copilot agent | **Microsoft 365 Agents SDK** | Medium–high |
| WhatsApp order updates, booking reminders | Cloud API + **templates** | Medium (needs business verification) |
| WhatsApp support bot (FAQ, handover to a human) | Cloud API webhook + replies inside 24 h | Medium |
| WhatsApp "ChatGPT in WhatsApp" | **Don't** — banned since 2026-01-15 | — |
| Kick chat bot (commands, timers, mod tools) | Kick OAuth app + chat API + `chat.message.sent` webhook | Low–medium |
| Kick alerts overlay (follows, subs, gifts) | Webhooks → local/hosted server → OBS browser source | Medium |
| One bot for Twitch + Kick | Shared engine, two adapters ([[Streamer Tools Build Guide - Twitch and YouTube]]) | Medium |

---

## Architecture (shared by all three)

Not run — check before use.
```text
BotKit/
  src/BotKit.Core/            # commands, cooldowns, per-channel settings, storage (no platform types)
  src/BotKit.Teams/           # Teams SDK adapter (or a TS service)
  src/BotKit.WhatsApp/        # ASP.NET Core webhook + Graph API client
  src/BotKit.Kick/            # OAuth, chat client, webhook verifier
  src/BotKit.Host/            # ASP.NET Core minimal API hosting all webhooks
  .env.example                # names only: KICK_CLIENT_ID=, WA_APP_SECRET=, ...
```
- All three push events to **HTTPS webhooks**. For local dev use a tunnel (Dev Tunnels, ngrok, cloudflared); for production, a small always-on host ([[Deploying Backends Docker PaaS and VPS]], [[ASP.NET Core Minimal API Zero to Deployed]]).
- **Return 200 fast**, then do the work on a queue ([[Background Jobs and Queues]]). All three platforms retry slow or failed deliveries, so make handlers **idempotent** using the message/event ID.
- Secrets in env vars or a secret store. Never in the repo or the client.

---

## Microsoft Teams

### What changed (as of 2026-11)
- **Bot Framework SDK and Emulator are archived** on GitHub; support tickets stopped being serviced after **2025-12-31**.
- **Teams Toolkit** is now **Microsoft 365 Agents Toolkit** (VS Code and Visual Studio extensions, plus the `atk` CLI — CLI name from memory, **unverified**).
- For **Teams-only bots**, Microsoft recommends the **Teams SDK** (the former Teams AI Library v2). For agents that also run in Copilot and other channels, the **Microsoft 365 Agents SDK** (`CloudAdapter` replaces `BotFrameworkAdapter`).
- **TeamsFx SDK** is no longer supported for modern Teams scenarios.

### Pieces you need
1. An **Entra ID app registration** (client ID + secret or certificate). Single-tenant is the default for new bots (multi-tenant bot creation was deprecated in 2025, **unverified**).
2. An **Azure Bot** resource pointing at your messaging endpoint `https://your-host/api/messages`, with the **Teams channel** enabled.
3. A **Teams app package**: `manifest.json` + `color.png` (192×192) + `outline.png` (32×32), zipped.
4. To test: **upload a custom app** in Teams (the tenant admin must allow custom app upload). To publish to everyone: **Partner Center** submission with validation.

### Minimal working example: Teams SDK bot (TypeScript)

Not run — check before use. Package names from the Teams SDK v2 docs as remembered, **unverified**.
```typescript
// npm i @microsoft/teams.apps @microsoft/teams.cards
import { App } from "@microsoft/teams.apps";

const app = new App({
  clientId: process.env.CLIENT_ID,          // Entra app (bot) ID
  clientSecret: process.env.CLIENT_SECRET,
  tenantId: process.env.TENANT_ID,
});

app.on("message", async ({ activity, send }) => {
  const text = (activity.text ?? "").trim().toLowerCase();
  if (text === "status") {
    await send({
      type: "message",
      attachments: [{
        contentType: "application/vnd.microsoft.card.adaptive",
        content: {
          type: "AdaptiveCard", version: "1.5",
          body: [{ type: "TextBlock", text: "All systems OK", weight: "Bolder" }],
        },
      }],
    });
    return;
  }
  await send(`You said: ${activity.text}`);
});

app.start(Number(process.env.PORT ?? 3978)).then(() => console.log("Teams bot listening"));
```

### Minimal working example: alerts via a Workflows webhook (C#, no bot)
Office 365 **connectors** (the old "Incoming Webhook") are being retired; the replacement is a **Workflows** (Power Automate) flow "When a Teams webhook request is received → post card" that gives you a URL (retirement dates **unverified**, check before relying on old connectors).

Not run — check before use.
```csharp
using System.Net.Http.Json;

var url = Environment.GetEnvironmentVariable("TEAMS_WORKFLOW_URL")
          ?? throw new InvalidOperationException("Set TEAMS_WORKFLOW_URL");

var payload = new
{
    type = "message",
    attachments = new[]
    {
        new
        {
            contentType = "application/vnd.microsoft.card.adaptive",
            content = new
            {
                type = "AdaptiveCard",
                version = "1.4",
                body = new object[]
                {
                    new { type = "TextBlock", text = "New sale: Focus Timer Pro", weight = "Bolder", size = "Medium" },
                    new { type = "TextBlock", text = "Licence issued, USD 9.99", wrap = true },
                },
            },
        },
    },
};

using var http = new HttpClient();
var res = await http.PostAsJsonAsync(url, payload);
Console.WriteLine($"Teams workflow: {(int)res.StatusCode}");
```
The workflow URL is a **secret** (anyone with it can post). Store it like a password.

### Teams rules worth knowing
- Bots must answer within about **15 seconds** or show an error; send a "typing" activity and follow up asynchronously (limit from memory, **unverified**).
- **Proactive messages** need a stored conversation reference from an earlier install event.
- Store listing: privacy policy and terms URLs, test notes, and the app must work for the reviewer. No payments inside Teams other than Microsoft's own monetisation options (**unverified**).

---

## WhatsApp (Cloud API)

### Setup
1. A **Meta developer app** with the WhatsApp product added; a **WhatsApp Business Account** and a phone number (a free test number exists for development).
2. A **System User** access token for production (not your personal short-lived token).
3. Webhook URL + **verify token** you choose; subscribe to the `messages` field.
4. **Business verification** to raise limits and go live. The on-premises API is gone; Cloud API is the only route (on-prem sunset **2025-10-23**, from memory, **unverified**).

### Rules that shape the product
- **24-hour customer-service window:** after a user messages you, you can reply free-form for 24 hours. Outside it, only **pre-approved templates** (marketing, utility, authentication categories).
- **Pricing** is per delivered template message by category and country (Meta moved from per-conversation to per-message pricing on 2025-07-01, **unverified**); service replies inside the window are free or cheap. Check the current rate card.
- **Opt-in required** before messaging anyone. Respect "STOP".
- **No general-purpose AI assistants** (effective 2026-01-15). AI that helps with **your business's own support** (orders, bookings, FAQs) is still allowed; Meta decides what counts as "general-purpose".
- **Unofficial libraries** that drive WhatsApp Web or the mobile protocol (whatsapp-web.js, Baileys) break the ToS and get numbers banned. Fine for a personal experiment at your own risk, never for a product you sell.

### Minimal working example: webhook with signature check and reply (ASP.NET Core)

Not run — check before use.
```csharp
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient("graph", c =>
{
    c.BaseAddress = new Uri("https://graph.facebook.com/v23.0/"); // pin a version; check the current one
    c.DefaultRequestHeaders.Authorization =
        new AuthenticationHeaderValue("Bearer", builder.Configuration["WA_ACCESS_TOKEN"]);
});
var app = builder.Build();

string verifyToken = app.Configuration["WA_VERIFY_TOKEN"]!;
byte[] appSecret = Encoding.UTF8.GetBytes(app.Configuration["WA_APP_SECRET"]!);
string phoneNumberId = app.Configuration["WA_PHONE_NUMBER_ID"]!;

// 1) Verification handshake
app.MapGet("/webhooks/whatsapp", (HttpRequest r) =>
    r.Query["hub.mode"] == "subscribe" && r.Query["hub.verify_token"] == verifyToken
        ? Results.Text(r.Query["hub.challenge"]!)
        : Results.StatusCode(403));

// 2) Events
app.MapPost("/webhooks/whatsapp", async (HttpRequest r, IHttpClientFactory f) =>
{
    using var ms = new MemoryStream();
    await r.Body.CopyToAsync(ms);
    var body = ms.ToArray();

    var header = r.Headers["X-Hub-Signature-256"].ToString(); // "sha256=<hex>"
    var expected = "sha256=" + Convert.ToHexStringLower(HMACSHA256.HashData(appSecret, body));
    if (!CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(header), Encoding.ASCII.GetBytes(expected)))
        return Results.StatusCode(401);

    using var doc = JsonDocument.Parse(body);
    foreach (var entry in doc.RootElement.GetProperty("entry").EnumerateArray())
    foreach (var change in entry.GetProperty("changes").EnumerateArray())
    {
        var value = change.GetProperty("value");
        if (!value.TryGetProperty("messages", out var messages)) continue; // status updates etc.
        foreach (var m in messages.EnumerateArray())
        {
            if (m.GetProperty("type").GetString() != "text") continue;
            var from = m.GetProperty("from").GetString()!;
            var text = m.GetProperty("text").GetProperty("body").GetString() ?? "";
            var reply = text.Trim().ToLowerInvariant() switch
            {
                "hours" => "We're open 9:00-17:00 UTC, Monday to Friday.",
                "order" => "Send your order number and we'll check it.",
                _ => "Reply HOURS or ORDER, or wait and a person will answer.",
            };
            // TODO: de-duplicate on m.id (retries happen) and move this to a queue
            await f.CreateClient("graph").PostAsJsonAsync($"{phoneNumberId}/messages", new
            {
                messaging_product = "whatsapp",
                to = from,
                type = "text",
                text = new { body = reply },
            });
        }
    }
    return Results.Ok();
});

app.Run();
```
`Convert.ToHexStringLower` needs .NET 9+; on .NET 8 use `Convert.ToHexString(...).ToLowerInvariant()`.

---

## Kick

### Setup
1. Create an app in your Kick account's **developer settings** (needs 2FA, **unverified**). Note the **client ID** and **client secret**; set a **redirect URL** and, for events, a **webhook URL**.
2. **OAuth 2.1** at `https://id.kick.com`: `GET /oauth/authorize` with `code_challenge` + `code_challenge_method=S256` (PKCE is **required**), then `POST /oauth/token` with the `code_verifier`. Refresh with `grant_type=refresh_token`. **App access tokens** (`client_credentials`) read public data only and have no refresh token.
3. Scopes you'll use: `user:read`, `channel:read`, `chat:write`, `events:subscribe`, plus moderation scopes for mod bots (see the scopes page).

### APIs
| Need | Call |
|---|---|
| Send chat | `POST https://api.kick.com/public/v1/chat` body `{ "type": "bot" \| "user", "content": "...", "broadcaster_user_id": 123, "reply_to_message_id": "uuid" }` (`chat:write`) |
| Limits | `content` ≤ 500 grapheme clusters and ≤ 2048 UTF-8 bytes |
| Subscribe to events | `POST /public/v1/events/subscriptions` body `{ "events": [{ "name": "chat.message.sent", "version": 1 }], "method": "webhook", "broadcaster_user_id": 123 }` (ID required only with an app token) |
| Public key | `GET /public/v1/public-key` (fetch at runtime; it can rotate) |
| Other | channels, livestreams, categories, users, moderation, channel rewards, KICKs leaderboard, delete chat message |

`type: "bot"` posts to the channel tied to the token; `type: "user"` needs `broadcaster_user_id`.

### Event types (version 1 each, checked 2026-11-28)
`chat.message.sent`, `channel.followed`, `channel.subscription.new`, `channel.subscription.renewal`, `channel.subscription.gifts`, `channel.reward.redemption.updated`, `livestream.status.updated`, `livestream.metadata.updated`, `moderation.banned`, `kicks.gifted`.

### Webhook headers
`Kick-Event-Message-Id`, `Kick-Event-Subscription-Id`, `Kick-Event-Signature` (Base64), `Kick-Event-Message-Timestamp`, `Kick-Event-Type`, `Kick-Event-Version`. Signed string: `messageId + "." + timestamp + "." + rawBody`, verified with RSA PKCS#1 v1.5 + SHA-256.

### Minimal working example: Kick webhook verifier and command reply (C#)

Not run — check before use.
```csharp
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient("kick", c => c.BaseAddress = new Uri("https://api.kick.com/public/v1/"));
var app = builder.Build();

RSA? kickKey = null;
async Task<RSA> GetKeyAsync(HttpClient http)
{
    if (kickKey is not null) return kickKey;
    using var doc = JsonDocument.Parse(await http.GetStringAsync("public-key"));
    var pem = doc.RootElement.GetProperty("data").GetProperty("public_key").GetString()!; // shape unverified
    var rsa = RSA.Create();
    rsa.ImportFromPem(pem);
    return kickKey = rsa;
}

var seen = new System.Collections.Concurrent.ConcurrentDictionary<string, byte>();

app.MapPost("/webhooks/kick", async (HttpRequest r, IHttpClientFactory f) =>
{
    using var ms = new MemoryStream();
    await r.Body.CopyToAsync(ms);
    var body = ms.ToArray();

    var id = r.Headers["Kick-Event-Message-Id"].ToString();
    var ts = r.Headers["Kick-Event-Message-Timestamp"].ToString();
    var sig = Convert.FromBase64String(r.Headers["Kick-Event-Signature"].ToString());
    var signed = Encoding.UTF8.GetBytes($"{id}.{ts}.").Concat(body).ToArray();

    var http = f.CreateClient("kick");
    var key = await GetKeyAsync(http);
    if (!key.VerifyData(signed, sig, HashAlgorithmName.SHA256, RSASignaturePadding.Pkcs1))
    {
        kickKey = null;               // key may have rotated; refetch once next time
        return Results.StatusCode(401);
    }
    if (!seen.TryAdd(id, 0)) return Results.Ok();   // duplicate delivery

    if (r.Headers["Kick-Event-Type"] == "chat.message.sent")
    {
        using var doc = JsonDocument.Parse(body);
        var content = doc.RootElement.GetProperty("content").GetString() ?? "";
        if (content.Trim().Equals("!discord", StringComparison.OrdinalIgnoreCase))
        {
            var req = new HttpRequestMessage(HttpMethod.Post, "chat")
            {
                Content = JsonContent.Create(new { type = "bot", content = "Join the Discord: https://example.com/discord" }),
            };
            req.Headers.Authorization = new AuthenticationHeaderValue("Bearer",
                Environment.GetEnvironmentVariable("KICK_BOT_ACCESS_TOKEN"));
            await http.SendAsync(req);
        }
    }
    return Results.Ok();
});

app.Run();
```
Also reject old timestamps (for example older than 5 minutes) to block replays, and refresh the bot's token before it expires (`expires_in`).

### Kick product notes
- Kick's API launched in 2025 and is still growing; check the **changelog** and **roadmap** before promising features. There's an official docs MCP server at `https://docs.kick.com/~gitbook/mcp` for AI-assisted lookups.
- Many existing Kick tools used the **unofficial Pusher websocket** for chat. Prefer the official webhooks; unofficial endpoints break and may breach terms.
- Overlays: same pattern as Twitch — local server pushes events to an OBS browser source ([[Streamer Tools Build Guide - Twitch and YouTube]], [[Stream Deck and OBS Plugins Build Guide]]).

---

## Package, host and publish
| Platform | Hosting | Publishing |
|---|---|---|
| Teams | Azure App Service/Container Apps or any HTTPS host | Custom upload per tenant, or Partner Center → Teams Store (validation, privacy policy, support URL) |
| WhatsApp | Any HTTPS host; webhooks must be public | No store. Business verification + display name approval + template approval |
| Kick | Any HTTPS host for webhooks; desktop app possible if you use a relay | No store yet; share the OAuth link; follow Kick's developer terms |

Monetise: Teams bots sell as **SaaS per seat** to businesses; WhatsApp bots sell as **setup + monthly** to small businesses (you pay Meta's template fees, pass them on); Kick tools follow streamer pricing (free bot, paid overlays/analytics) — see [[Pricing Models for Desktop Utilities]] and [[Selling Apps MOC]].

## Feature ideas for this type
1. **Teams build/sales notifier** with Adaptive Card buttons ("Refund", "Open ticket") — like GitHub's Teams app.
2. **Teams stand-up bot** that asks 3 questions in DM and posts a summary (Geekbot style).
3. **WhatsApp booking reminders** with template + "Reply 1 to confirm" (common salon/dentist pattern).
4. **WhatsApp order status** lookups for a small shop, with human handover (Shopify inbox style).
5. **Kick + Twitch unified chat** in one window with shared commands (Chatterino / Streamer.bot style).
6. **Kick alerts overlay** for follows, subs, KICKs gifts, with sounds and a test button (StreamElements style).
7. **Kick mod tools**: banned-word filter, link protection, timeouts through the moderation API (Nightbot style).
8. **Cross-post "going live"** from `livestream.status.updated` to Discord, Telegram and Teams (Pingcord style).
9. **Reward redemptions** triggering local actions (scene switch, sound) through obs-websocket.
10. **Per-platform analytics**: follows/subs per stream, exportable CSV.

## Good existing examples to study
- **Microsoft Teams SDK samples** and **Agents Toolkit templates**.
- **Meta's WhatsApp Cloud API Postman collection** and sample apps.
- **Kick's community projects page** (official docs) for libraries in several languages.
- **Streamer.bot**, **Botrix** and **StreamElements** for Kick feature expectations.

## Worked example
**Build a small real one end to end: "LiveCast", a going-live cross-poster.** When your Kick stream starts, it posts an Adaptive Card to a Teams channel (Workflows webhook) and a message to a Discord channel (Discord webhook). It reuses the Kick webhook verifier above and adds the two missing pieces: the PKCE sign-in and the event subscription.

1. Kick developer settings: create an app with redirect `https://your-host/kick/callback` and webhook URL `https://your-host/webhooks/kick`. Env vars: `KICK_CLIENT_ID`, `KICK_CLIENT_SECRET`.
2. Teams: create a Workflows flow "When a Teams webhook request is received" → "Post card in a chat or channel"; save its URL as `TEAMS_WORKFLOW_URL`. Discord: channel settings → Integrations → Webhooks; save as `DISCORD_WEBHOOK_URL`.
3. Visit `/kick/login` once, approve with scopes `user:read events:subscribe`; the callback stores the tokens and subscribes to `livestream.status.updated`.
4. Extend the webhook handler: on `livestream.status.updated` with `is_live: true`, fan out to Teams and Discord, once per stream.
5. Deploy on any small HTTPS host ([[Deploying Backends Docker PaaS and VPS]]); test with a 1-minute private stream.

Not run — check before use.
```csharp
// KickAuth.cs - PKCE sign-in and event subscription (add to the same minimal API host)
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

public static class KickAuth
{
    static readonly Dictionary<string, string> Pending = new();     // state -> code_verifier (use a cache with expiry in prod)
    static string B64Url(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    public static void Map(WebApplication app, string baseUrl)
    {
        var clientId = Environment.GetEnvironmentVariable("KICK_CLIENT_ID")!;
        var secret = Environment.GetEnvironmentVariable("KICK_CLIENT_SECRET")!;
        var redirect = $"{baseUrl}/kick/callback";

        app.MapGet("/kick/login", () =>
        {
            var verifier = B64Url(RandomNumberGenerator.GetBytes(32));
            var challenge = B64Url(SHA256.HashData(Encoding.ASCII.GetBytes(verifier)));
            var state = B64Url(RandomNumberGenerator.GetBytes(16));
            lock (Pending) Pending[state] = verifier;
            var url = "https://id.kick.com/oauth/authorize?response_type=code" +
                      $"&client_id={Uri.EscapeDataString(clientId)}&redirect_uri={Uri.EscapeDataString(redirect)}" +
                      $"&scope={Uri.EscapeDataString("user:read events:subscribe")}" +
                      $"&code_challenge={challenge}&code_challenge_method=S256&state={state}";
            return Results.Redirect(url);
        });

        app.MapGet("/kick/callback", async (string code, string state, IHttpClientFactory f) =>
        {
            string? verifier;
            lock (Pending) { Pending.Remove(state, out verifier); }
            if (verifier is null) return Results.BadRequest("Unknown or reused state");

            var http = f.CreateClient();
            var tokenRes = await http.PostAsync("https://id.kick.com/oauth/token", new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"] = "authorization_code", ["client_id"] = clientId, ["client_secret"] = secret,
                ["redirect_uri"] = redirect, ["code_verifier"] = verifier, ["code"] = code,
            }));
            if (!tokenRes.IsSuccessStatusCode) return Results.Problem("Token exchange failed");
            using var tok = JsonDocument.Parse(await tokenRes.Content.ReadAsStringAsync());
            var access = tok.RootElement.GetProperty("access_token").GetString()!;
            await TokenStore.SaveAsync(tok.RootElement);       // encrypt at rest; refresh before expires_in

            var sub = new HttpRequestMessage(HttpMethod.Post, "https://api.kick.com/public/v1/events/subscriptions")
            {
                Content = JsonContent.Create(new { events = new[] { new { name = "livestream.status.updated", version = 1 } }, method = "webhook" }),
            };
            sub.Headers.Authorization = new AuthenticationHeaderValue("Bearer", access);
            var subRes = await http.SendAsync(sub);
            return subRes.IsSuccessStatusCode ? Results.Text("Connected. You can close this tab.") : Results.Problem("Subscription failed");
        });
    }
}
```

Not run — check before use.
```csharp
// Fan-out, called from the verified /webhooks/kick handler when Kick-Event-Type == "livestream.status.updated"
public static class GoingLive
{
    static string? _lastStreamKey;                        // persist this; restarts must not double-post

    public static async Task HandleAsync(JsonElement ev, HttpClient http)
    {
        if (!ev.TryGetProperty("is_live", out var live) || !live.GetBoolean()) return;
        var title = ev.TryGetProperty("title", out var t) ? t.GetString() : "Live now";
        var channel = ev.GetProperty("broadcaster").GetProperty("channel_slug").GetString();   // field names: check the payload page
        var started = ev.TryGetProperty("started_at", out var s) ? s.GetString() : DateTime.UtcNow.ToString("O");
        var key = $"{channel}:{started}";
        if (key == _lastStreamKey) return;                // duplicate delivery or metadata update
        _lastStreamKey = key;
        var link = $"https://kick.com/{channel}";

        var teams = http.PostAsJsonAsync(Environment.GetEnvironmentVariable("TEAMS_WORKFLOW_URL"), new
        {
            type = "message",
            attachments = new[] { new { contentType = "application/vnd.microsoft.card.adaptive", content = new {
                type = "AdaptiveCard", version = "1.4",
                body = new object[] {
                    new { type = "TextBlock", text = $"{channel} is live on Kick", weight = "Bolder", size = "Medium" },
                    new { type = "TextBlock", text = title, wrap = true } },
                actions = new object[] { new { type = "Action.OpenUrl", title = "Watch", url = link } } } } },
        });
        var discord = http.PostAsJsonAsync(Environment.GetEnvironmentVariable("DISCORD_WEBHOOK_URL"), new
        {
            content = $"**{channel}** is live: {title}\n{link}",
            allowed_mentions = new { parse = Array.Empty<string>() },   // never let a stream title ping @everyone
        });
        await Task.WhenAll(teams, discord);
    }
}
```
Notes: payload field names for `livestream.status.updated` (`is_live`, `broadcaster.channel_slug`, `started_at`) are **unverified**; copy them from Kick's payload page before running. Both webhook URLs are secrets. Ack the Kick webhook first (`Results.Ok()`) and run `HandleAsync` on a background queue so Teams or Discord slowness never causes Kick retries.

## What great looks like (acceptance bar)
| Area | Teams | WhatsApp | Kick |
|---|---|---|---|
| First contact | Welcome card on install (personal scope) with 2–3 buttons; works in personal chat, group chat and channel scopes it declares | Greeting explains what the business number can do and how to reach a human; opt-out ("STOP") honoured | `!help` / panel explains commands; bot account clearly labelled |
| UI | Adaptive Cards that refresh in place (`Action.Execute`), tested in light, dark and high-contrast Teams themes and on mobile | Interactive reply buttons and lists instead of "type 1, 2 or 3" | Short chat replies; overlays for anything visual |
| Speed | Responds to invokes within the platform timeout (a few seconds; send a "working" card then update) | Webhook returns 200 fast (under ~5 s), processing queued | Webhook handled fast; chat replies paced |
| Reliability | Proactive messages use stored conversation references; handles app uninstall and user removal | Idempotent on message IDs (Meta retries); status callbacks tracked (sent/delivered/read/failed) | Duplicate events deduped by message ID header; reconnect logic for token refresh |
| Compliance | Tenant admin consent explained; minimal Graph permissions; data residency stated for enterprise buyers | Opt-in recorded before templates; 24-hour window respected; no general-purpose AI chatbot | Follows Kick developer terms; no view-botting or spam |
| Human handoff | "Talk to support" escalates to a person or a ticket | Live agent handoff within the window; bot stops replying when an agent takes over | Mods can disable commands instantly |

## What the best bots on these platforms do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Polls, standups and approvals as cards | Polly, Standuply, Approvals app (Teams) | Work happens in the chat; cards replace forms |
| Search-based message extensions | Jira, GitHub, ServiceNow apps in Teams | Inserting a rich link from another system is the killer Teams feature |
| Meeting apps (side panel, stage) | Polly, Miro in Teams meetings | Meetings are where Teams users spend time |
| Copilot/agent integration | Microsoft 365 Copilot agents and plugins | Enterprise buyers ask about Copilot in 2026 |
| Order and delivery updates with buttons | Retail and airline WhatsApp numbers | Utility templates have high open rates |
| Appointment booking flows | Clinics, salons (WhatsApp Flows / interactive lists) | Structured flows beat free text |
| Catalogue and cart in chat | WhatsApp Business catalogues | Commerce without a website |
| Stream alerts and chat commands for a new platform | Kick bots (Botrix and similar, **unverified** names) | Early tooling on a growing platform wins loyalty |

## Teams: message extension (search and insert a card)
Message extensions let users search your service from the compose box and insert a card. Shape from the Teams SDK / Bot Framework conventions as remembered (**unverified** for the current Teams SDK; scaffold with the Agents Toolkit "Message extension" template and adapt).

Not run — check before use.
```json
// manifest.json excerpt (app manifest v1.17+)
"composeExtensions": [{
  "botId": "${{BOT_ID}}",
  "commands": [{
    "id": "searchIssues", "type": "query", "title": "Search issues",
    "parameters": [{ "name": "query", "title": "Query", "description": "Issue title or key", "inputType": "text" }]
  }]
}]
```
```ts
// Handler sketch: return Adaptive Card results for the query
app.messageExtensions.query("searchIssues", async (_context, query) => {
  const text = (query.parameters?.[0]?.value as string | undefined)?.trim() ?? "";
  const issues = text.length < 2 ? [] : await searchIssues(text);         // your API, scoped by the user's tenant
  return {
    composeExtension: {
      type: "result",
      attachmentLayout: "list",
      attachments: issues.slice(0, 10).map((i) => ({
        contentType: "application/vnd.microsoft.card.adaptive",
        content: {
          type: "AdaptiveCard", version: "1.5",
          body: [{ type: "TextBlock", text: `${i.key}: ${i.title}`, weight: "Bolder", wrap: true },
                 { type: "FactSet", facts: [{ title: "Status", value: i.status }, { title: "Owner", value: i.owner }] }],
          actions: [{ type: "Action.OpenUrl", title: "Open", url: i.url }],
        },
        preview: { contentType: "application/vnd.microsoft.card.thumbnail", content: { title: i.key, text: i.title } },
      })),
    },
  };
});
declare const app: any;
declare function searchIssues(q: string): Promise<{ key: string; title: string; status: string; owner: string; url: string }[]>;
```
Link unfurling (`composeExtensions.messageHandlers` with your domains) turns pasted URLs into cards automatically; it is one of the highest-value Teams features for SaaS products.

## WhatsApp: interactive messages and templates
Not run — check before use.
```ts
// Send an interactive list (inside the 24-hour customer-service window)
const GRAPH = "https://graph.facebook.com/v21.0";      // use the current Graph API version
async function sendList(to: string) {
  await fetch(`${GRAPH}/${process.env.WA_PHONE_ID}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.WA_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to, type: "interactive",
      interactive: {
        type: "list",
        header: { type: "text", text: "Book an appointment" },
        body: { text: "Pick a time that suits you." },
        footer: { text: "Reply STOP to opt out" },
        action: { button: "See times", sections: [{ title: "Tomorrow", rows: [
          { id: "slot_2026-12-02T09:00", title: "09:00", description: "30 min" },
          { id: "slot_2026-12-02T11:30", title: "11:30", description: "30 min" },
        ] }] },
      },
    }),
  });
}

// Outside the window: an approved template (category "utility" for reminders)
async function sendReminder(to: string, name: string, time: string) {
  await fetch(`${GRAPH}/${process.env.WA_PHONE_ID}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.WA_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to, type: "template",
      template: { name: "appointment_reminder", language: { code: "en_GB" },
        components: [{ type: "body", parameters: [{ type: "text", text: name }, { type: "text", text: time }] }] },
    }),
  });
}
```
Limits as remembered (**unverified**): up to 3 reply buttons, list with up to 10 rows, row titles up to 24 characters. Pricing moved from per-conversation to **per-message (per template) pricing on 2025-07-01**, with service replies inside the window free (from memory, **unverified**; check Meta's pricing page per country). Graph API version in the URL must be current; Meta retires old versions on a schedule.

## Second worked example: WhatsApp appointment booking for a small business (SaaS shape)
A different project from the notifier and command bots: a multi-tenant booking assistant for salons or clinics. The customer messages the business number, picks a slot from an interactive list, gets a confirmation and a reminder template the day before. No AI chat (allowed: task-specific automation; banned: general-purpose AI chatbots since 2026-01-15).

1. **Data:** `businesses(phone_id, token_ref, tz)`, `slots(business_id, start, taken)`, `bookings(id, business_id, wa_id, slot, status)`, `optouts(wa_id, business_id)`.
2. **Webhook:** verify `X-Hub-Signature-256` (code in the main example), return 200 immediately, enqueue the payload; a worker processes messages idempotently by `messages[0].id`.
3. **Flow:** any inbound text → greeting + list of the next free slots; `interactive.list_reply.id` = `slot_<iso>` → reserve in a transaction (`UPDATE slots SET taken = 1 WHERE ... AND taken = 0`) → confirm with reply buttons "Confirm" / "Change"; "STOP" → record opt-out and confirm.
4. **Reminders:** a scheduled job sends the `appointment_reminder` utility template 24 h before, skipping opted-out numbers; delivery statuses update `bookings.status`.
5. **Handoff:** "Talk to someone" button flags the conversation for staff in the admin panel; the bot stays quiet while a human is active.

Not run — check before use.
```ts
// worker.ts — handle one webhook payload (already signature-checked and enqueued)
export async function handle(payload: any) {
  for (const entry of payload.entry ?? []) for (const change of entry.changes ?? []) {
    const v = change.value; if (!v?.messages) continue;
    const biz = await db.businessByPhoneId(v.metadata.phone_number_id);
    for (const m of v.messages) {
      if (await db.seen(m.id)) continue;                      // Meta retries: idempotency by message ID
      await db.markSeen(m.id);
      const from = m.from as string;
      if (m.type === "text" && /^\s*stop\s*$/i.test(m.text.body)) { await db.optOut(biz.id, from); await sendText(biz, from, "You won't get more messages. Reply START to opt back in."); continue; }
      if (m.type === "interactive" && m.interactive.type === "list_reply") {
        const iso = String(m.interactive.list_reply.id).replace(/^slot_/, "");
        const ok = await db.reserveSlot(biz.id, iso, from);   // atomic: fails if someone else took it
        await sendText(biz, from, ok ? `Booked for ${formatLocal(iso, biz.tz)}. We'll remind you the day before.` : "Sorry, that time was just taken. Here are the next free times:");
        if (!ok) await sendSlotList(biz, from);
        continue;
      }
      await sendSlotList(biz, from);                           // any other message: show options
    }
  }
}
declare const db: any; declare function sendText(b: any, to: string, t: string): Promise<void>;
declare function sendSlotList(b: any, to: string): Promise<void>; declare function formatLocal(iso: string, tz: string): string;
```
Per-tenant tokens come from Meta's Embedded Signup flow (each business connects its own WhatsApp Business Account; from memory) and are stored encrypted. Time zones: store slots in UTC with the business's IANA zone ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]). Billing per business via a merchant of record; Meta's message fees are charged to the WhatsApp Business Account, so price your plan with that in mind.

## Common AI mistakes on Teams, WhatsApp and Kick bots
1. **Starting a new Teams bot on the archived Bot Framework SDK** samples instead of the Teams SDK / Agents Toolkit.
2. **Using a Teams "Incoming Webhook" connector** (retired) instead of Workflows webhooks for alerts.
3. **WhatsApp free-form messages outside the 24-hour window**, which fail; use templates.
4. **Building a general-purpose AI chatbot on WhatsApp Business**, banned since 2026-01-15.
5. **Automating personal WhatsApp accounts** (whatsapp-web.js, Baileys) for a product; accounts get banned and it breaks terms.
6. **Skipping `X-Hub-Signature-256` or Kick signature verification.**
7. **Processing webhooks synchronously** and timing out, causing retries and duplicate replies.
8. **Hard-coding an old Graph API version** that Meta has retired.
9. **Requesting broad Microsoft Graph permissions** (`User.Read.All`, `Chat.ReadWrite.All`) for a bot that only posts cards.
10. **Treating Kick like Twitch** (different auth host, endpoints and signature scheme).

---

## Pitfalls
- **Teams: starting on Bot Framework samples** from old blog posts. They're archived; use Teams SDK / Agents SDK.
- **Teams: custom app upload blocked** by tenant policy; your tester can't install. Ask the admin or use a dev tenant.
- **WhatsApp: verifying the parsed JSON** instead of the raw body bytes → signatures never match. Hash the exact bytes.
- **WhatsApp: replying after 24 h** with free text → error. Check the window; fall back to a template.
- **WhatsApp: personal-number automation** → banned number, lost customer chats.
- **Kick: hardcoding the public key** → breaks when it rotates. Fetch and cache, refetch on failure.
- **Kick: forgetting PKCE** → OAuth fails; it's mandatory.
- **All: slow webhook handlers** → retries and duplicate replies. Ack fast, de-duplicate by message ID.
- **All: tokens in a desktop client** → stolen. Keep secrets on your server; desktop apps talk to your backend ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
- **GDPR:** chat messages are personal data. Store the minimum, set retention, publish a privacy policy ([[GDPR and Data Protection for Small Apps]]).
- **Graph API version drift**: pin a current version and track Meta's deprecation dates.
- **Opt-out handling** must stop templates immediately; record it per business.
- **Teams card rendering** differs across desktop, web and mobile; test all three.
- **Multi-tenant WhatsApp tokens** are high-value secrets; encrypt and scope them.

## Checklist
- [ ] Teams: built on Teams SDK or Agents SDK, not Bot Framework; manifest icons and privacy/terms URLs ready
- [ ] WhatsApp: Cloud API only; signature check on raw body; 24 h window handled; templates approved; opt-in recorded; not a general-purpose AI assistant
- [ ] Kick: PKCE flow; tokens refreshed; webhook RSA verification with fetched key; timestamp check; de-duplication
- [ ] Handlers ack within a second and queue work
- [ ] All secrets in env vars; `.env.example` lists names only
- [ ] Rate limits and back-off on every outgoing API call
- [ ] Teams: message extension or link unfurling considered for SaaS products; cards tested on mobile
- [ ] WhatsApp: interactive messages inside the window, templates outside, opt-out honoured
- [ ] Webhooks idempotent on message IDs; processing queued
- [ ] Human handoff path exists

## Quick reference
| Thing | Value |
|---|---|
| Teams messaging endpoint | `https://your-host/api/messages` |
| Teams app package | `manifest.json`, `color.png` 192×192, `outline.png` 32×32 |
| WhatsApp send | `POST https://graph.facebook.com/vXX.0/{phone-number-id}/messages` |
| WhatsApp signature | `X-Hub-Signature-256: sha256=<HMAC-SHA256(app secret, raw body)>` |
| WhatsApp verify | `hub.mode=subscribe`, `hub.verify_token`, echo `hub.challenge` |
| Kick OAuth | `https://id.kick.com/oauth/authorize`, `/oauth/token` (PKCE S256) |
| Kick API base | `https://api.kick.com/public/v1` |
| Kick chat | `POST /chat`, 500 chars / 2048 bytes |
| Kick signature | RSA PKCS#1 v1.5 SHA-256 over `id.timestamp.body` |

## FAQ
**Do I still need Bot Framework for Teams?**
No. It is archived; new Teams-only bots use the Teams SDK, multi-channel agents use the Microsoft 365 Agents SDK. For one-way alerts, a Workflows webhook needs no bot at all.

**What does a Teams bot cost to run?**
The Azure Bot registration has a free tier for standard channels (**unverified** current pricing); you pay for hosting. Publishing to the Teams Store through Partner Center is free for individuals (**unverified**).

**What does WhatsApp messaging cost?**
Meta charges per delivered template message by category and country; replies inside the 24-hour window are free or cheap. Check the current rate card before quoting a client.

**Can I build a ChatGPT-style WhatsApp bot?**
No: general-purpose AI assistants are banned from the Business API since 2026-01-15. An AI that answers questions about your own business is still allowed.

**Can I automate a personal WhatsApp number?**
Not for a product. Unofficial libraries break the terms and get numbers banned.

**Is Kick's API stable enough to sell on?**
It is official but young (launched 2025). Pin to documented endpoints, watch the changelog, and avoid the unofficial Pusher socket.

**How do I verify Kick webhooks?**
RSA PKCS#1 v1.5 + SHA-256 over `messageId.timestamp.rawBody` with the public key from `/public-key`, refetched on failure; reject old timestamps.

**Where do these bots run?**
On any always-on HTTPS host; all three platforms push to public webhooks. Use a tunnel for local development.
**How is WhatsApp Business messaging priced now?**
Meta moved to per-message pricing for templates (marketing, utility, authentication) from 2025-07-01, with service replies inside the 24-hour window free (from memory, **unverified**; prices vary by country). Check Meta's current pricing page before quoting customers.

**What is the most valuable Teams feature for a SaaS product?**
Usually link unfurling and search-based message extensions: users paste or search your links and get rich cards without leaving Teams.

**Can I build a booking or support bot on WhatsApp with AI?**
Task-specific automation (booking, order status, FAQs for the business) is allowed; general-purpose AI assistants are not. Keep AI behind clear business tasks and offer human handoff.

---

## Unverified / changes fast
- Teams SDK package names and API shape (`@microsoft/teams.apps`), Agents Toolkit CLI name, single-tenant default, 15-second reply limit, Office 365 connector retirement dates, Teams Store monetisation rules.
- WhatsApp Graph API version in the example, per-message pricing start date and rates, on-prem sunset date, exact scope of the general-purpose AI ban as Meta enforces it.
- Kick developer-settings location and 2FA requirement, public-key response JSON shape, payload field names in `chat.message.sent` (check the payload page), rate limits (not documented on the pages read).
- WhatsApp interactive message limits; per-message pricing details; Embedded Signup flow.
- Teams SDK message-extension handler API; Kick bot product names in the benchmark.

## Real-world references
- [[Template - ASP.NET Core API]] — the host shape for all three webhook adapters.
- [[Template - Discord Bot]] — the shared engine + adapter pattern from the Discord side.
- [[Reference Repos - Backends and APIs]] — webhook-heavy backends to study.
- [[Platform Policies and Guidelines Directory]] — Teams Store, WhatsApp Business and Kick developer terms.
- Kick developer docs: https://docs.kick.com/
- Bot Framework to Agents SDK / Teams SDK migration guidance: https://learn.microsoft.com/en-us/microsoft-365/agents-sdk/bf-migration-guidance
- WhatsApp Cloud API: https://developers.facebook.com/docs/whatsapp/cloud-api

## Sources
- https://learn.microsoft.com/en-us/microsoft-365/agents-sdk/bf-migration-guidance — Bot Framework SDK archived, support ended 2025-12-31, Agents SDK is the successor, Teams SDK for Teams-only bots (search summary, checked 2026-11).
- https://learn.microsoft.com/microsoft-365/developer/overview-m365-agents-toolkit — Agents Toolkit is the evolution of Teams Toolkit (checked 2026-11).
- https://learn.microsoft.com/en-us/microsoftteams/platform/concepts/build-and-test/tool-sdk-overview — TeamsFx no longer supported for modern scenarios (checked 2026-11).
- https://techcrunch.com/2025/10/18/whatssapp-changes-its-terms-to-bar-general-purpose-chatbots-from-its-platform — general-purpose chatbot ban effective 2026-01-15, business support AI unaffected (checked 2026-11).
- https://docs.kick.com/getting-started/generating-tokens-oauth2-flow.md — id.kick.com, PKCE required, client credentials, refresh (checked 2026-11-28).
- https://docs.kick.com/apis/chat.md — chat endpoint, body, 500-char/2048-byte limit, `chat:write` (checked 2026-11-28).
- https://docs.kick.com/events/subscribe-to-events.md and https://docs.kick.com/events/event-types.md — subscription body and event list (checked 2026-11-28).
- https://docs.kick.com/events/webhook-security.md — headers, signed string, RSA SHA-256, fetch rotating public key (checked 2026-11-28).
- https://developers.facebook.com/docs/whatsapp/cloud-api — Cloud API reference (from memory, not fetched this session).
- https://developers.facebook.com/docs/whatsapp/cloud-api/messages/interactive-list-messages — interactive lists (from memory, not re-fetched 2026-12-01).
- https://developers.facebook.com/docs/whatsapp/pricing — WhatsApp pricing (from memory).
- https://learn.microsoft.com/microsoftteams/platform/messaging-extensions/what-are-messaging-extensions — message extensions (from memory).
- https://learn.microsoft.com/microsoftteams/platform/messaging-extensions/how-to/link-unfurling — link unfurling (from memory).

## Related
- [[Discord Bots Build Guide]] · [[Telegram and Slack Bots Build Guide]] · [[Streamer Tools Build Guide - Twitch and YouTube]]
- [[Stream Deck and OBS Plugins Build Guide]] · [[Webhooks Receiving and Sending Reliably]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[Deploying Backends Docker PaaS and VPS]] · [[Background Jobs and Queues]]
- [[GDPR and Data Protection for Small Apps]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Pricing Models for Desktop Utilities]]
- [[App Types Playbook MOC]]
- [[Office Add-ins Build Guide - Excel, Word and Outlook]] — Outlook, Excel and Word add-ins for the same Microsoft 365 customers
