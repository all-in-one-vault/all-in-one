---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-12-01
tags: [software, app-types, chat-bots, telegram, slack]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build Telegram bots (BotFather, Bot API long polling or webhooks, grammY or raw C# HTTP, inline keyboards, Stars payments) and Slack apps (Bolt, Socket Mode, slash commands, Block Kit, the 2025 rate-limit cut for non-Marketplace apps), with hosting, security and feature ideas."
use-when: ["building a Telegram bot", "building a Slack app or slash command", "choosing between long polling, webhooks and Socket Mode", "posting alerts from your app to Telegram or Slack", "checking Slack Marketplace and rate-limit rules"]
stack: [nodejs, typescript, grammy, csharp, slack-bolt, telegram-bot-api]
level: intermediate
---

# Telegram and Slack Bots Build Guide

> [!summary] TL;DR
> - **Telegram:** create a bot with **@BotFather**, keep the token in an env var, call `https://api.telegram.org/bot<token>/<method>`. Use **long polling** (`getUpdates`) on a PC or VPS, or **webhooks** (`setWebhook` with a `secret_token`) on serverless. Bot API was at **10.5 (2026-11-22)** per the official changelog (checked 2026-12-01).
> - Telegram is the easiest bot platform: no review, no intents, no install flow. Digital goods inside the bot are sold with **Telegram Stars** (from memory, **unverified** for 2026).
> - **Slack:** use **Bolt** (JS/Python/Java) with **Socket Mode** for internal tools (no public URL) or HTTP for distributed apps. Slash commands must `ack()` within 3 seconds.
> - **Slack rate-limit cut (2025-05-29):** commercially distributed apps **not approved for the Slack Marketplace** get `conversations.history` / `conversations.replies` at **Tier 1: 1 request/minute, max 15 messages** for new installs. Internal customer-built apps keep higher limits. A third-party post says existing installs lost their grace period on 2026-03-03 (**unverified**).
> - Twitch chat bots live in [[Streamer Tools Build Guide - Twitch and YouTube]]; Discord in [[Discord Bots Build Guide]].

## Use this note when
- Your users live in Telegram groups/channels or a Slack workspace.
- You want your desktop app or CI to send alerts ("render finished", "new release") to a chat.
- Wrong note? Discord bots are [[Discord Bots Build Guide]]; general backend hosting is [[Deploying Backends Docker PaaS and VPS]].

Part of [[App Types Playbook MOC]].

---

## Compare

| | **Telegram bot** | **Slack app** | **Discord bot** |
|---|---|---|---|
| Setup | @BotFather, instant token | api.slack.com/apps, install to workspace | Developer Portal + invite URL |
| Transport | Long polling or webhook | Socket Mode (WebSocket) or HTTP Events API | Gateway WebSocket or HTTP interactions |
| Review | None to start | Marketplace review only if you list publicly | Verification at 100 servers; intent review at 10,000 users |
| Audience | Consumers, communities, crypto/gaming groups | Teams at work | Gamers, communities |
| Money | Stars for digital goods (from memory), your own checkout for services | Your own SaaS billing | Premium apps or role gating |
| Best libs | grammY, Telegraf (TS); python-telegram-bot; Telegram.Bot (C#) | Bolt JS / Python / Java; SlackNet (C#, community, from memory) | discord.js, Discord.Net |

## Decision guide
| If... | Do |
|---|---|
| Alerts only, one-way | Telegram `sendMessage` or a Slack **incoming webhook** URL; no bot logic needed |
| Bot runs on your PC or a VPS | Telegram long polling; Slack Socket Mode |
| Serverless | Telegram webhook; Slack HTTP endpoints with signature verification |
| Sell to companies | Slack app + Marketplace listing (for rate limits and trust) |
| Sell to gamers/communities | Telegram or Discord |

---

## Telegram

### Set-up
1. Open **@BotFather** in Telegram, send `/newbot`, pick a name and a username ending in `bot`.
2. Copy the token into `TELEGRAM_TOKEN` (env var). `/revoke` in BotFather if it leaks.
3. Optional: `/setcommands` (or the `setMyCommands` API) so `/roll` shows in the menu; `/setprivacy` controls whether the bot sees all group messages (privacy mode on = only commands and mentions).

### Folder layout
```text
roll-telegram/
  src/bot.ts          # handlers
  .env.example        # TELEGRAM_TOKEN=
  package.json  Dockerfile
```

### Minimal working example 1: grammY (TypeScript)
```powershell
npm init -y
npm i grammy
npm i -D typescript tsx
```
Not run — check before use.
```ts
// src/bot.ts  - run with: npx tsx src/bot.ts
import { Bot, InlineKeyboard } from "grammy";

const bot = new Bot(process.env.TELEGRAM_TOKEN!);
const roll = (sides = 6) => 1 + Math.floor(Math.random() * sides);
const again = new InlineKeyboard().text("Roll again", "roll:6");

bot.command("start", (ctx) => ctx.reply("Hi! Try /roll or /roll 20"));

bot.command("roll", (ctx) => {
  const sides = Math.min(Math.max(Number(ctx.match) || 6, 2), 1000);
  return ctx.reply(`d${sides}: ${roll(sides)}`, { reply_markup: again });
});

bot.callbackQuery(/^roll:(\d+)$/, async (ctx) => {
  await ctx.answerCallbackQuery();                     // stops the loading spinner
  const sides = Number(ctx.match[1]);
  await ctx.editMessageText(`d${sides}: ${roll(sides)}`, { reply_markup: again });
});

bot.catch((err) => console.error("Bot error", err.error));
bot.start(); // long polling
```

### Minimal working example 2: raw Bot API from C# (no library, version-proof)
Not run — check before use.
```csharp
using System.Net.Http.Json;
using System.Text.Json;

var token = Environment.GetEnvironmentVariable("TELEGRAM_TOKEN") ?? throw new InvalidOperationException("Set TELEGRAM_TOKEN");
var api = $"https://api.telegram.org/bot{token}/";          // never log this URL: it contains the token
using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(70) };
long offset = 0;

while (true)
{
    try
    {
        var body = await http.GetStringAsync($"{api}getUpdates?timeout=50&offset={offset}");
        using var doc = JsonDocument.Parse(body);
        foreach (var u in doc.RootElement.GetProperty("result").EnumerateArray())
        {
            offset = u.GetProperty("update_id").GetInt64() + 1;  // acknowledge
            if (!u.TryGetProperty("message", out var m) || !m.TryGetProperty("text", out var t)) continue;

            long chatId = m.GetProperty("chat").GetProperty("id").GetInt64();
            string text = t.GetString() ?? "";
            string? reply = text.Split(' ', '@')[0] switch
            {
                "/start" => "Hi! Try /roll",
                "/roll"  => $"d6: {Random.Shared.Next(1, 7)}",
                _ => null,
            };
            if (reply is not null)
                await http.PostAsJsonAsync($"{api}sendMessage", new { chat_id = chatId, text = reply });
        }
    }
    catch (Exception e) when (e is HttpRequestException or TaskCanceledException)
    {
        Console.Error.WriteLine($"Network issue: {e.Message}; retrying in 5 s");
        await Task.Delay(5000);
    }
}
```
`Split(' ', '@')` handles `/roll@YourBot` in groups. This same `sendMessage` call is all your desktop app needs to push "job done" alerts to a user who has started the bot (store their `chat_id` after `/start`).

### Webhooks instead of polling
- `setWebhook` with an HTTPS URL (ports 443, 80, 88 or 8443, from memory) and a `secret_token`; Telegram then sends `X-Telegram-Bot-Api-Secret-Token` on every update — reject requests without it.
- You can't use `getUpdates` while a webhook is set (`deleteWebhook` to switch back).
- grammY has adapters for most serverless hosts (`webhookCallback`).

### Key Telegram APIs
| Need | Method / feature |
|---|---|
| Send text, photos, files | `sendMessage`, `sendPhoto`, `sendDocument` (`parse_mode: "HTML"` or `"MarkdownV2"`) |
| Buttons | `reply_markup` with `inline_keyboard` → `callback_query` updates → `answerCallbackQuery` |
| Edit | `editMessageText`, `editMessageReplyMarkup` |
| Commands menu | `setMyCommands` |
| Inline mode | `@yourbot query` in any chat → `inline_query` → `answerInlineQuery` (enable in BotFather) |
| Mini Apps | Web pages opened inside Telegram with a JS bridge (`web_app` buttons) |
| Payments | Stars invoices for digital goods (`sendInvoice` with currency `XTR`, from memory) |
| Recent API additions | 9.4 (2026-02-09) custom emoji for Premium-owner bots; 9.5 (2026-03-01) message streaming for all bots, date/time formatting; 9.6 (2026-04-03) managed bots, multi-answer quizzes; 10.3 (2026-08-24) "Rich Messages"; 10.4 (2026-11-09) HTML widgets (`sendWidget`); 10.5 (2026-11-22) bot settings (`setMySettings`) |

**Rate limits (from memory, **unverified**):** about 1 message/second per chat, 20 messages/minute per group, about 30 messages/second overall. Queue outgoing messages and handle HTTP 429 with the `retry_after` value.

---

## Slack

### Set-up
1. **api.slack.com/apps** → Create New App → **From a manifest** (paste the YAML below).
2. Install to your workspace → copy the **Bot token** (`xoxb-...`) into `SLACK_BOT_TOKEN`.
3. For Socket Mode, create an **app-level token** with `connections:write` (`xapp-...`) into `SLACK_APP_TOKEN`.
4. For HTTP mode instead, copy the **Signing Secret** into `SLACK_SIGNING_SECRET` and set request URLs.

App manifest (shape from memory; the app config page validates it):

Not run — check before use.
```yaml
display_information:
  name: Roll Bot
features:
  bot_user:
    display_name: rollbot
  slash_commands:
    - command: /roll
      description: Roll a die
      usage_hint: "[sides]"
oauth_config:
  scopes:
    bot: [commands, chat:write, app_mentions:read]
settings:
  event_subscriptions:
    bot_events: [app_mention]
  interactivity:
    is_enabled: true
  socket_mode_enabled: true
```

### Minimal working example: Bolt for JS with Socket Mode
```powershell
npm init -y
npm i @slack/bolt
# package.json: "type": "module"
```
Not run — check before use.
```js
import bolt from "@slack/bolt";
const { App } = bolt;

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true,
});

app.command("/roll", async ({ command, ack, respond }) => {
  await ack(); // within 3 seconds
  const sides = Math.min(Math.max(Number(command.text) || 6, 2), 1000);
  const n = 1 + Math.floor(Math.random() * sides);
  await respond({
    response_type: "in_channel",
    blocks: [
      { type: "section", text: { type: "mrkdwn", text: `<@${command.user_id}> rolled d${sides}: *${n}*` } },
      { type: "actions", elements: [{ type: "button", action_id: "roll_again", value: String(sides), text: { type: "plain_text", text: "Roll again" } }] },
    ],
  });
});

app.action("roll_again", async ({ ack, body, respond }) => {
  await ack();
  const sides = Number(body.actions[0].value);
  await respond({ response_type: "in_channel", replace_original: false, text: `d${sides}: *${1 + Math.floor(Math.random() * sides)}*` });
});

app.event("app_mention", async ({ event, say }) => {
  await say(`Hi <@${event.user}>! Try /roll`);
});

await app.start();
console.log("Roll Bot running (Socket Mode)");
```

### Key Slack concepts
| Concept | Notes |
|---|---|
| Tokens | Bot `xoxb-`, user `xoxp-`, app-level `xapp-` (Socket Mode). Keep all in env vars / secret store |
| Scopes | Request the minimum (`commands`, `chat:write` for this bot) |
| Slash commands | `ack()` within 3 s; use `respond` (response URL) for follow-ups |
| Block Kit | JSON layout blocks; preview in Block Kit Builder |
| Modals | `views.open` with a `trigger_id` from a command or button |
| Home tab | `app_home_opened` event + `views.publish` |
| HTTP mode | Verify `X-Slack-Signature` (HMAC-SHA256 of `v0:timestamp:body` with the signing secret); reject old timestamps |
| Incoming webhooks | Simplest one-way alerts: POST JSON to the webhook URL |
| Rate limits | Tiered per method (Tier 1–4); `chat.postMessage` about 1 message/second per channel (from memory) |

### Distribution rules
- **Internal (single-workspace) apps**: no review; keep current, higher rate limits.
- **Distributed apps** (installable by other workspaces): OAuth install flow; since 2025-05-29, if not **Marketplace-approved**, `conversations.history` and `conversations.replies` drop to Tier 1 (1 request/minute, 15 messages per call) for new installs. Marketplace apps see no change. Plan to list on the Marketplace (review required) if your app reads channel history.

---

## Hosting
- Long-polling Telegram bots and Socket Mode Slack apps need an **always-on process**: small VPS, home server, or a container host that doesn't sleep ([[Deploying Backends Docker PaaS and VPS]]).
- Webhook/HTTP modes fit serverless; verify every request (Telegram secret token header, Slack signature).
- Log errors and set an uptime check ([[Observability Logs Metrics Traces and Uptime]]).
- Store per-chat/workspace settings in SQLite or Postgres ([[Databases SQL Engines and NoSQL]]).

## Updates
Redeploy the container; both platforms reconnect. Re-run `setMyCommands` / update the Slack manifest when commands change. Keep libraries current: Telegram adds Bot API versions several times a year; Slack retires old APIs on published dates.

---

## Monetise
- **Telegram:** Stars for digital goods inside Telegram (from memory, required by Telegram's rules for digital goods, **unverified**); your own site for subscriptions to an external service. Premium groups via paid invite links are another pattern.
- **Slack:** sell as SaaS per workspace (Stripe), free tier + paid features ([[Monetisation and Payments]]). Marketplace listing helps trust and rate limits.
- **Both:** a free bot as the alert channel for your paid desktop app.

---

## Feature ideas for this type
1. **"Job done" alerts** from your desktop app (render, recording, backup) to Telegram.
2. **Release announcer**: CI posts changelogs to a Telegram channel and a Slack channel.
3. **Game-night scheduler** in a Telegram group with inline-button RSVPs.
4. **Server status bot**: your Roblox experience or game server player counts on demand.
5. **Slack standup bot**: asks three questions in DM, posts a summary ([[Solo Planning and Task Management]]).
6. **Crash-report triage**: new crash groups posted to Slack with a "create issue" button ([[Bug Triage Repro and Crash Dumps]]).
7. **Price-drop watcher** for Steam wishlists (public data only) to Telegram.
8. **Support inbox bridge**: customer emails summarised into a Slack channel with reply buttons.
9. **Telegram Mini App** for your PWA's mobile UI ([[Web Apps and PWAs Build Guide]]).
10. **Daily vault digest**: posts today's Obsidian daily-note tasks to your own Telegram chat.

## Good existing examples to study
- **grammY docs and examples** (plugins for sessions, menus, rate limiting).
- **@BotFather** itself: command-menu UX.
- **Slack's Bolt sample apps** and Block Kit Builder templates.
- **Geekbot / Standuply**: standup bots; **Polly**: polls in Slack.

## Worked example
**Build a small real one end to end: "job done" alerts from your desktop app to your phone via Telegram, with a one-tap pairing link.** The desktop app shows "Connect Telegram"; you tap a `t.me` deep link, press Start, and from then on long exports, recordings or backups ping you when they finish. This version is for **your own copy** of the app (the bot token lives on your PC). For a product with many users, put the token on a tiny relay server instead, covered at the end.

1. @BotFather: `/newbot`, then `/setcommands` with `stop - Stop notifications`. Save the token in `TELEGRAM_TOKEN` (user env var) or DPAPI-protected settings.
2. Desktop app: generate a random pairing code, open `https://t.me/<YourBot>?start=<code>`. Telegram sends the bot `/start <code>` (deep-link parameter, up to 64 characters of `A-Z a-z 0-9 _ -`).
3. Poll `getUpdates` until a `/start <code>` arrives; store that `chat.id`. Ignore any other chat.
4. `NotifyAsync("Export finished: video.mp4 (2.1 GB)")` from anywhere in the app.
5. Handle `/stop` (forget the chat ID) and HTTP 403 (user blocked the bot: forget it too).

Not run — check before use.
```csharp
// TelegramNotifier.cs
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;

public sealed class TelegramNotifier(string token, Func<long?> loadChat, Action<long?> saveChat)
{
    readonly HttpClient _http = new() { Timeout = TimeSpan.FromSeconds(40) };
    string Api => $"https://api.telegram.org/bot{token}/";          // never log: contains the token

    public string NewPairingCode() => Convert.ToHexString(RandomNumberGenerator.GetBytes(12));   // 24 hex chars

    public async Task<bool> WaitForPairingAsync(string code, TimeSpan timeout, CancellationToken ct)
    {
        long offset = 0;
        var until = DateTime.UtcNow + timeout;
        await _http.GetAsync($"{Api}deleteWebhook", ct);              // getUpdates fails while a webhook is set
        while (DateTime.UtcNow < until && !ct.IsCancellationRequested)
        {
            using var doc = JsonDocument.Parse(await _http.GetStringAsync($"{Api}getUpdates?timeout=25&offset={offset}", ct));
            foreach (var u in doc.RootElement.GetProperty("result").EnumerateArray())
            {
                offset = u.GetProperty("update_id").GetInt64() + 1;
                if (!u.TryGetProperty("message", out var m) || !m.TryGetProperty("text", out var t)) continue;
                if (m.GetProperty("chat").GetProperty("type").GetString() != "private") continue;   // DMs only
                if (t.GetString() == $"/start {code}")
                {
                    var chatId = m.GetProperty("chat").GetProperty("id").GetInt64();
                    saveChat(chatId);
                    await SendAsync(chatId, "Connected. You'll get a message here when jobs finish. Send /stop to turn this off.", ct);
                    await _http.GetAsync($"{Api}getUpdates?offset={offset}&timeout=0", ct);   // confirm processed updates
                    return true;
                }
            }
        }
        return false;
    }

    public async Task NotifyAsync(string text, CancellationToken ct = default)
    {
        if (loadChat() is not long chatId) return;                   // not paired: silently skip
        await SendAsync(chatId, text, ct);
    }

    async Task SendAsync(long chatId, string text, CancellationToken ct)
    {
        for (int attempt = 0; attempt < 3; attempt++)
        {
            var res = await _http.PostAsJsonAsync($"{Api}sendMessage",
                new { chat_id = chatId, text, disable_web_page_preview = true }, ct);
            if (res.IsSuccessStatusCode) return;
            if ((int)res.StatusCode == 403) { saveChat(null); return; } // user blocked the bot
            if ((int)res.StatusCode == 429)
            {
                using var err = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
                var wait = err.RootElement.TryGetProperty("parameters", out var p) && p.TryGetProperty("retry_after", out var r) ? r.GetInt32() : 5;
                await Task.Delay(TimeSpan.FromSeconds(wait), ct);
                continue;
            }
            return;                                                  // other errors: log status only
        }
    }
}
```
Wiring in the settings window: `var code = notifier.NewPairingCode(); Process.Start(new ProcessStartInfo($"https://t.me/YourBot?start={code}") { UseShellExecute = true }); var ok = await notifier.WaitForPairingAsync(code, TimeSpan.FromMinutes(3), ct);`. Handle `/stop` by polling `getUpdates` occasionally, or simply offer "Disconnect" in the app. Plain text only here; if you switch to `parse_mode: "HTML"`, escape `<`, `>` and `&` in file names.

**For a product:** do not ship the bot token. Run a small relay (one ASP.NET Core endpoint, [[Template - ASP.NET Core API]]) that holds the token and a webhook with `secret_token`. The desktop app gets a per-install API key from the relay, and the relay maps install → chat ID after the same `/start <code>` pairing.

**Slack equivalent (one line of setup):** create an incoming webhook for a channel and POST `{ "text": "Export finished" }` to its URL. The URL is a secret; store it like the Telegram token.

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| First contact | `/start` (Telegram) or App Home (Slack) explains what the bot does in 2–3 lines with buttons for the top actions, not a wall of commands |
| Responsiveness | Every button press acknowledged in under 1 s (`answerCallbackQuery`, Slack `ack()`); long work shows progress by editing one message, not spamming new ones |
| Discoverability | Command menu set (`setMyCommands` per language/scope; Slack slash-command hints); `/help` lists commands with examples |
| Groups | Works with privacy mode on; responds only to commands, mentions and its own buttons; admin-only settings checked with `getChatMember` (Telegram) or workspace roles (Slack) |
| Formatting | Escapes user text for HTML/MarkdownV2/mrkdwn; messages read well on a phone (short lines, one call to action) |
| Reliability | Outgoing queue with per-chat pacing and `retry_after` handling; restarts resume from the stored offset or webhook; idempotent handling of duplicate deliveries |
| Security | Webhook secret (Telegram) or signature (Slack) checked on every request; Mini App `initData` validated server-side; tokens only in a secret store |
| Privacy | Stores the minimum (chat IDs, settings); `/forget` or "Delete my data" works; privacy policy linked in the bot description / app listing |
| Localisation | Uses `language_code` (Telegram) or user locale (Slack) for at least the top strings if the audience is international |

## What the best bots of this type do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Inline mode (`@bot query` in any chat) | @gif, @vid, @wiki | Usage spreads into every chat with zero adds |
| Menu-driven UX with editable messages | @BotFather, Rose, Combot | One message that updates beats ten replies |
| Mini App for anything complex | Wallet, Notcoin-era games, shop bots | Forms and lists belong in a web view, not 20 buttons |
| Captcha/anti-spam on join | Shieldy, Rose, Combot | Groups adopt bots that remove spam |
| Scheduled reminders and digests | Skeddy, Slack's Workflow Builder | Time-based value brings users back |
| DM-first questionnaires with summaries | Geekbot, Standuply | Async standups replaced meetings for many teams |
| Polls with live results | Polly, Telegram native polls | Simple, social, viral |
| Random pairing / intros | Donut (Slack) | Social features drive word of mouth |
| App Home dashboard | Most Marketplace apps | A home tab gives the app a "place" in Slack |
| AI assistant threads | Slack AI apps (agents & assistants surface), many Telegram GPT bots | Users expect a chat-native AI entry point in 2026 |

## Telegram: Stars payments (grammY)
Digital goods and services inside Telegram must be paid in Stars (currency `XTR`; `provider_token` empty). Stars purchases can be refunded with `refundStarPayment`. Bot API changelog entries through 2026 keep extending Stars (paid media up to 25,000 Stars from 2025-12-31, `getMyStarBalance` from 2025-07-03).

Not run — check before use.
```ts
import { Bot } from "grammy";
const bot = new Bot(process.env.TELEGRAM_TOKEN!);

bot.command("pro", (ctx) =>
  ctx.replyWithInvoice(
    "Pro for 30 days",                    // title
    "Unlimited rolls, custom dice, no cooldown", // description
    JSON.stringify({ sku: "pro30", user: ctx.from!.id }), // payload (max 128 bytes)
    "XTR",                                 // Stars
    [{ label: "Pro 30 days", amount: 150 }], // amount in Stars
  ));

// Must answer within 10 s or the payment fails
bot.on("pre_checkout_query", async (ctx) => {
  const p = JSON.parse(ctx.preCheckoutQuery.invoice_payload);
  const ok = p.sku === "pro30" && p.user === ctx.from.id;
  await ctx.answerPreCheckoutQuery(ok, ok ? undefined : { error_message: "This invoice is not for you." });
});

bot.on("message:successful_payment", async (ctx) => {
  const pay = ctx.message.successful_payment;
  await grantPro(ctx.from.id, 30, pay.telegram_payment_charge_id); // store the charge id: needed for refunds
  await ctx.reply("Pro unlocked. Thank you!");
});

// Refund (support command, admin only):
// await bot.api.refundStarPayment(userId, telegramPaymentChargeId);
declare function grantPro(userId: number, days: number, chargeId: string): Promise<void>;
bot.start();
```
Grant access only on `successful_payment`, never on `pre_checkout_query`. Make `grantPro` idempotent on `chargeId`.

## Telegram: validating Mini App `initData` on your server
A Mini App sends `Telegram.WebApp.initData` (a query string) to your backend. Never trust `initDataUnsafe` on the client. Since 2026-07-20 Telegram also blocks Mini App bridge methods from origins other than the Mini App's own domain unless the bot opts out (changelog 2026-07-14).

Not run — check before use.
```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function validateInitData(initData: string, botToken: string, maxAgeSec = 3600) {
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest();
  const given = Buffer.from(hash, "hex");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  return JSON.parse(params.get("user") ?? "null") as { id: number; first_name: string; username?: string } | null;
}
```
(Algorithm as documented for Mini Apps: secret = HMAC-SHA256(key "WebAppData", bot token); hash = HMAC-SHA256(secret, sorted `key=value` lines). Telegram also documents a newer third-party Ed25519 `signature` check; **unverified** details.)

## Telegram: webhook on a serverless host (grammY + Hono)
Not run — check before use.
```ts
import { Bot, webhookCallback } from "grammy";
import { Hono } from "hono";

const bot = new Bot(process.env.TELEGRAM_TOKEN!);
bot.command("start", (ctx) => ctx.reply("Hi!"));

const app = new Hono();
app.post("/tg", webhookCallback(bot, "hono", { secretToken: process.env.TG_WEBHOOK_SECRET }));
export default app;
// One-time: await bot.api.setWebhook("https://bot.example.com/tg", { secret_token: process.env.TG_WEBHOOK_SECRET, allowed_updates: ["message", "callback_query", "pre_checkout_query"] });
```
`allowed_updates` cuts noise and cost. Telegram retries failed deliveries, so handlers must be idempotent (dedupe on `update_id`).

## Slack: verifying HTTP requests (any framework)
Bolt does this for you; this is for custom endpoints.

Not run — check before use.
```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifySlack(rawBody: string, timestamp: string, signature: string, signingSecret: string) {
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 60 * 5) return false;   // replay window
  const base = `v0:${timestamp}:${rawBody}`;
  const mine = "v0=" + createHmac("sha256", signingSecret).update(base).digest("hex");
  const a = Buffer.from(mine), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
// Headers: X-Slack-Request-Timestamp, X-Slack-Signature. Use the RAW body, before JSON/form parsing.
```

## Slack: multi-workspace install (OAuth) with Bolt
Not run — check before use.
```js
import bolt from "@slack/bolt";
const { App } = bolt;

const app = new App({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: process.env.SLACK_STATE_SECRET,
  scopes: ["commands", "chat:write", "im:write"],
  installationStore: {
    storeInstallation: async (inst) => db.saveInstall(inst.isEnterpriseInstall ? inst.enterprise.id : inst.team.id, inst),
    fetchInstallation: async (q) => db.getInstall(q.isEnterpriseInstall ? q.enterpriseId : q.teamId),
    deleteInstallation: async (q) => db.deleteInstall(q.isEnterpriseInstall ? q.enterpriseId : q.teamId),
  },
  installerOptions: { directInstall: true },   // /slack/install goes straight to Slack's consent page
});
app.event("app_uninstalled", async ({ context }) => db.deleteInstall(context.teamId));
app.event("tokens_revoked", async ({ context }) => db.deleteInstall(context.teamId));
await app.start(process.env.PORT || 3000);
// db = your Postgres/SQLite layer; encrypt stored bot tokens at rest.
```
Handle `app_uninstalled` and `tokens_revoked` to delete tokens and data: Marketplace review checks for this (from memory).

## Second worked example: Slack async standup app (SaaS shape)
A different project from the desktop-alerts example: a multi-workspace Slack app that DMs each member three questions at their local 09:30, collects answers in a modal, and posts one summary per team to a channel. This is the Geekbot pattern, and it only needs `chat:write`, `im:write`, `users:read` and `commands`, so it never touches `conversations.history` and the non-Marketplace Tier 1 limit does not hurt it.

1. `/standup setup` opens a modal: channel picker (`conversations_select`), member multi-select (`multi_users_select`), time.
2. A scheduler (every 5 minutes) finds members whose local time (from `users.info` → `tz`) just passed the slot and DMs a "Fill in standup" button.
3. The button opens a modal with three `plain_text_input` blocks; `view_submission` saves the answer.
4. At the deadline, one summary message per team posts to the channel with each member's answers in a `context` + `section` layout. Late answers thread under it.
5. App Home tab shows today's status and settings.

Not run — check before use.
```js
app.action("open_standup", async ({ ack, body, client }) => {
  await ack();
  await client.views.open({
    trigger_id: body.trigger_id,           // valid for 3 seconds: open the modal first, load data after
    view: {
      type: "modal", callback_id: "standup_submit", title: { type: "plain_text", text: "Standup" },
      submit: { type: "plain_text", text: "Send" },
      blocks: ["yesterday", "today", "blockers"].map((id) => ({
        type: "input", block_id: id, optional: id === "blockers",
        label: { type: "plain_text", text: { yesterday: "What did you do yesterday?", today: "What will you do today?", blockers: "Anything blocking you?" }[id] },
        element: { type: "plain_text_input", action_id: "v", multiline: true, max_length: 1500 },
      })),
    },
  });
});

app.view("standup_submit", async ({ ack, body, view }) => {
  const v = (id) => view.state.values[id].v.value ?? "";
  if (v("today").trim().length < 3) {
    return ack({ response_action: "errors", errors: { today: "Add at least a few words." } });
  }
  await ack();
  await db.saveAnswer({ team: body.team.id, user: body.user.id, day: todayFor(body.user.id), yesterday: v("yesterday"), today: v("today"), blockers: v("blockers") });
});
```
Billing per workspace via a merchant of record; free up to a small team size. List on the Slack Marketplace once stable: it adds trust and removes the Tier 1 history limit if you later need history.

## Common AI mistakes on Telegram and Slack bots
1. **Running `getUpdates` and a webhook at once** ("Conflict: can't use getUpdates method while webhook is active").
2. **Two bot instances polling** the same token (409 Conflict). Run one poller, or move to webhooks.
3. **Granting paid access on `pre_checkout_query`** instead of `successful_payment`.
4. **Trusting `initDataUnsafe`** from a Mini App.
5. **Using MarkdownV2 without escaping** `_*[]()~>#+-=|{}.!` in user text: messages fail with 400.
6. **Doing slow work before Slack `ack()`**, or opening a modal after the 3-second `trigger_id` window.
7. **Reading Slack channel history for features** in a non-Marketplace distributed app, then hitting 1 request/minute.
8. **Requesting broad Slack scopes** (`channels:history`, `users:read.email`) "just in case"; reviewers and admins reject it.
9. **Broadcasting to every chat in a loop** without pacing: 429s and possible spam flags.
10. **Not handling uninstall / bot blocked** (Slack `app_uninstalled`, Telegram 403), keeping stale tokens and data.

---

## Pitfalls
- **Token in logs**: Telegram tokens are part of the URL. Never log request URLs.
- **Forgetting `answerCallbackQuery`** leaves a spinning button.
- **Group privacy mode** hides normal messages from your bot; that's usually what you want.
- **Slack `ack()` late** → "operation_timeout" for the user. Ack first, work after.
- **Unverified Slack HTTP requests**: always check the signature and timestamp.
- **Reading history as a non-Marketplace distributed Slack app** now hits 1 request/minute.
- **Spam**: unsolicited bulk messages get bots blocked on both platforms.
- **Duplicate updates**: webhooks retry; dedupe on Telegram `update_id` or Slack `event_id`.
- **Modal `trigger_id` expiry** (3 s); open the modal first, load data with `views.update`.
- **Mini App origin restriction** (from 2026-07-20) breaks Mini Apps served from a different domain than configured.
- **Escaping**: user names and file names inside HTML/MarkdownV2/mrkdwn break formatting or inject links.

## Checklist
- [ ] Tokens and secrets in env vars; `.env` git-ignored
- [ ] Telegram: commands menu set; webhook secret checked (if webhooks)
- [ ] Slack: minimal scopes; ack within 3 s; signatures verified in HTTP mode
- [ ] Outgoing message queue with 429 / retry handling
- [ ] Always-on hosting with restart on crash and an uptime check
- [ ] Privacy policy if you store any user messages
- [ ] Telegram Stars: access granted only on `successful_payment`; charge IDs stored for refunds
- [ ] Mini App `initData` validated server-side with max age
- [ ] Duplicate-delivery safe (dedupe on `update_id` / `event_id`)
- [ ] Slack: `app_uninstalled` and `tokens_revoked` delete stored tokens
- [ ] Bot description/listing links a privacy policy and support contact

## Quick reference
| Task | How |
|---|---|
| New Telegram bot | @BotFather `/newbot` |
| Telegram API | `https://api.telegram.org/bot<TOKEN>/<method>` |
| Poll updates | `getUpdates?timeout=50&offset=<last+1>` |
| Telegram webhook | `setWebhook` with `url` and `secret_token` |
| Slack app config | api.slack.com/apps (manifest) |
| Slack Socket Mode | App-level token with `connections:write` |
| Slack one-way alert | Incoming webhook URL |

## FAQ
**Does Telegram review bots?**
No for creating and running one. Bots that break Telegram's terms (spam, scams) get limited or banned after reports.

**What does it cost?**
Nothing: the Bot API is free. You pay only for hosting if the bot runs on a server.

**How do I sell digital goods in a Telegram bot?**
Telegram's rules require Telegram Stars (`XTR` invoices) for digital goods and services inside bots (**unverified** current wording); physical goods and external services can use other providers.

**Polling or webhooks?**
Polling on a PC or VPS (no public URL needed); webhooks with `secret_token` on serverless. You cannot use both at once.

**Why can't my Slack app read channel history fast?**
Since 2025-05-29, distributed apps not approved for the Slack Marketplace get Tier 1 limits (1 request/minute, 15 messages) on `conversations.history` and `.replies`. Internal apps and Marketplace apps keep higher limits.

**Socket Mode or HTTP for Slack?**
Socket Mode for internal tools (no public URL). HTTP endpoints with signature checks for apps you distribute or list on the Marketplace.

**How do I stop leaking the Telegram token?**
Never log request URLs, keep it in env vars or a secret store, and `/revoke` in BotFather if it ever leaks.

**Can a bot message users first?**
Telegram: only users who have started the bot, or groups it is in. Slack: only workspaces that installed the app and channels it was added to.
**What changed in the Telegram Bot API most recently?**
Bot API 10.4 (2026-11-09) added HTML widgets (`sendWidget`) and 10.5 (2026-11-22) added bot settings (`setMySettings` for inline mode and privacy mode). Check the changelog before using any method name from older guides.

**Can a Telegram bot take payments in normal money?**
For physical goods and external services, yes, through payment providers connected in BotFather. Digital goods and services used inside Telegram go through Stars.

**Do I need the Slack Marketplace?**
Not for internal tools or small distributed apps that never read channel history. List when you sell to companies: it adds trust, and Marketplace apps keep normal rate limits.

**How do I build an AI assistant in Slack?**
Slack has an "agents & assistants" app surface with assistant threads and suggested prompts (Bolt has an `Assistant` class, from memory, **unverified** API names). Keep the same rules: ack fast, stream or update one message, minimal scopes.

---

## Unverified / changes fast
- Telegram rate limits, webhook ports, Stars rules for digital goods, Bot API details after 10.3.
- Slack manifest field names; `chat.postMessage` per-channel limit; whether existing non-Marketplace installs moved to Tier 1 on 2026-03-03 (third-party claim).
- SlackNet maintenance status.
- Bot API is at 10.5 (2026-11-22) per the official changelog checked 2026-12-01; new methods arrive several times a year.
- Mini App third-party signature (Ed25519) validation details; Slack `Assistant` API names in Bolt; Marketplace uninstall-handling requirement.

## Real-world references
- [[Template - ASP.NET Core API]] — the relay shape for a product version.
- [[Template - Discord Bot]] — command handler and hosting pattern that transfers to Telegram and Slack.
- [[Reference Repos - Backends and APIs]] — bot and webhook backends to study.
- [[Platform Policies and Guidelines Directory]] — Telegram Bot Platform rules and Slack Marketplace guidelines.
- Telegram Bot API: https://core.telegram.org/bots/api
- Telegram deep linking: https://core.telegram.org/bots/features#deep-linking
- Slack Bolt for JavaScript: https://docs.slack.dev/tools/bolt-js/

## Sources
- https://core.telegram.org/bots/api-changelog — Bot API 10.3 (2026-08-24), 9.4–9.6 entries (checked 2026-11).
- https://t.me/s/BotNews/119 — Bot API announcements channel.
- https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps — Tier 1 for non-Marketplace distributed apps from 2025-05-29 (checked 2026-11).
- https://api.slack.com/changelog/2025-05-terms-rate-limit-update-and-faq — FAQ: internal apps unaffected, Marketplace apps unchanged.
- https://docs.slack.dev/apis/web-api/rate-limits — rate-limit tiers.
- https://dev.to/helen_mireille_47b02db70c/slack-just-throttled-your-openclaw-agent-you-probably-havent-noticed-yet-d4 — third-party: grace period end 2026-03-03.
- https://core.telegram.org/bots/api-changelog — re-checked 2026-12-01: Bot API 10.4 (2026-11-09, `sendWidget`), 10.5 (2026-11-22, `setMySettings`), Mini App origin restriction (2026-07-14/20), Stars paid media cap 25,000 (2025-12-31), `getMyStarBalance` (2025-07-03).
- https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app — `initData` validation algorithm (from memory, not re-fetched).
- https://core.telegram.org/bots/payments-stars — Stars payments flow (from memory).
- https://docs.slack.dev/authentication/verifying-requests-from-slack — Slack signature check (from memory).

## Related
- [[Teams, WhatsApp Bots and Kick Streamer Tools Build Guide]] — Microsoft Teams and WhatsApp bots
- [[Discord Bots Build Guide]] · [[Streamer Tools Build Guide - Twitch and YouTube]]
- [[Deploying Backends Docker PaaS and VPS]] · [[Background Jobs and Queues]] · [[Observability Logs Metrics Traces and Uptime]]
- [[API Security Hardening Checklist]] · [[Monetisation and Payments]]
- [[App Types Playbook MOC]]
