---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-30
tags: [software, app-types, discord]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build, host and grow a Discord bot with discord.js v14 or Discord.Net: slash commands, buttons, HTTP-only interactions, hosting, the 2026-06-10 privileged-intent change (10,000 users), verification and monetisation."
use-when: ["building a Discord bot or app", "choosing between a gateway bot and HTTP interactions", "deciding which gateway intents to request", "hosting a bot 24/7", "planning premium features for a bot"]
stack: [nodejs, typescript, discordjs, csharp, discord-net]
level: intermediate
---

# Discord Bots Build Guide

> [!summary] TL;DR
> - Build with **slash commands + buttons** and request only the `Guilds` intent. That needs no privileged intents and no review.
> - **Privileged intents changed on 2026-06-10:** the review trigger is now **10,000 unique users** across all servers (was 100 servers). Over that, you have **90 days** after notice to apply, and access must be **re-applied for every year**. Apps keep working (and growing) during review.
> - **App verification** (ID check through Stripe) is a separate gate. The long-standing rule: verification needed at **100 servers**, apply from **76+**. Re-check in the portal; the 2026 change made the two reviews separate.
> - Reply to an interaction within **3 seconds** or `deferReply()`; follow-ups work for 15 minutes (confirmed in the docs 2026-11-30).
> - Gateway bots must run **24/7** on something that never sleeps. Slash-only bots can use **HTTP interactions** on serverless instead.
> - Tokens live in environment variables only. A leaked token = reset it immediately.
> - Paid features: Discord **Premium Apps** take a 15% platform fee (30% after $1M per team) plus 6% processing; eligible devs in the US, UK and EU only. Details in [[Discord Bot Monetisation and Growth]].

## Use this note when
- You want a bot for a server: game-night helpers, stat lookups, reminders, release announcements.
- You need to know which intents you can use without review.
- Wrong note? Telegram and Slack bots are in [[Telegram and Slack Bots Build Guide]]. Twitch chat bots are in [[Streamer Tools Build Guide - Twitch and YouTube]].

Part of [[App Types Playbook MOC]]. Shares hosting and auth ideas with [[Backend Services and Auth]].

---

## What it is
A Discord bot is a long-running program that connects to Discord's **gateway** (a WebSocket) as a bot user and answers **slash commands**, **buttons**, **select menus**, **modals** and events in servers ("guilds") that install it. It has no window: Discord is the UI.

Discord now calls these **apps**. Besides server installs, apps can be **user-installed** (the user carries the commands into any server or DM, enabled with `integration_types`) and can ship **Activities** (embedded web apps launched in channels, DMs or the App Launcher, via the Embedded App SDK). Both confirmed in the docs 2026-11-30; details in [[Discord Activities, User Apps and the Embedded App SDK]].

Good fits: LFG queues, dice and team pickers, game-stat lookups, reminders, server utilities, and a bot that posts when your app ships an update.

## Decision guide

| Option | When |
|---|---|
| **discord.js v14 (Node/TypeScript)** | Biggest community and most examples. Default choice |
| **Discord.Net (C#)** | You want to share code with .NET apps |
| **NetCord (C#)** | A newer .NET library some devs prefer for its modern API (still pre-1.0: 1.0.0-beta.30 on NuGet, 2026-11-30) |
| **HTTP interactions only** (no gateway) | Slash-command-only bots. Discord POSTs each interaction to your HTTPS endpoint, which you verify with Ed25519; runs on serverless |
| **Webhook only** | You only need to post messages (release notes, alerts). No bot user at all |

---

## Set-up in the Developer Portal
1. Create an **Application** at discord.com/developers/applications.
2. **Bot** tab: reset/copy the token into an env var (`DISCORD_TOKEN`). Never into git.
3. Leave privileged intents **off** unless you need them.
4. **OAuth2 > URL Generator**: scopes `bot` + `applications.commands`, minimal bot permissions (e.g. Send Messages, Embed Links). Open the URL to invite it to a test server.
5. Copy the **Application ID** (`CLIENT_ID`) and your test server ID (`GUILD_ID`, right-click > Copy ID with Developer Mode on).

## Folder layout
```text
roll-bot/
  src/
    commands/roll.js      # { data: SlashCommandBuilder, execute(interaction) }
    commands/lfg.js
    bot.js                # client, loads commands, routes interactions
    deploy-commands.js    # registers commands with Discord
  .env.example            # DISCORD_TOKEN=, CLIENT_ID=, GUILD_ID=
  package.json
  Dockerfile
```

---

## Minimal working example: `/roll` and an LFG button (discord.js v14)

```powershell
npm init -y
npm i discord.js
# package.json: add "type": "module"
```

**`deploy-commands.js`**: register once. Guild commands update instantly, so use them while developing.

Not run — check before use.
```js
import { REST, Routes, SlashCommandBuilder } from "discord.js";

const commands = [
  new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Roll a die")
    .addIntegerOption(o =>
      o.setName("sides").setDescription("Number of sides").setMinValue(2).setMaxValue(1000)),
  new SlashCommandBuilder()
    .setName("lfg")
    .setDescription("Start a looking-for-group post")
    .addStringOption(o => o.setName("game").setDescription("Game").setRequired(true))
    .addIntegerOption(o => o.setName("size").setDescription("Group size").setMinValue(2).setMaxValue(10)),
].map(c => c.toJSON());

const rest = new REST().setToken(process.env.DISCORD_TOKEN);
await rest.put(
  Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
  { body: commands },
);
// Production: Routes.applicationCommands(process.env.CLIENT_ID) for global commands
console.log("Commands registered");
```

**`bot.js`**

Not run — check before use.
```js
import {
  Client, Events, GatewayIntentBits, MessageFlags,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
} from "discord.js";

const client = new Client({ intents: [GatewayIntentBits.Guilds] }); // no privileged intents needed
const groups = new Map(); // messageId -> { game, size, members:Set } (use a DB in production)

client.once(Events.ClientReady, c => console.log(`Ready as ${c.user.tag}`));

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand() && interaction.commandName === "roll") {
    const sides = interaction.options.getInteger("sides") ?? 6;
    const result = 1 + Math.floor(Math.random() * sides);
    await interaction.reply({ content: `d${sides}: **${result}**` });
    return;
  }

  if (interaction.isChatInputCommand() && interaction.commandName === "lfg") {
    const game = interaction.options.getString("game", true);
    const size = interaction.options.getInteger("size") ?? 5;
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("lfg:join").setLabel("Join").setStyle(ButtonStyle.Primary),
    );
    const reply = await interaction.reply({
      content: `**${game}**: 1/${size} - <@${interaction.user.id}>`,
      components: [row],
      withResponse: true,
    });
    groups.set(reply.resource.message.id, { game, size, members: new Set([interaction.user.id]) });
    return;
  }

  if (interaction.isButton() && interaction.customId === "lfg:join") {
    const g = groups.get(interaction.message.id);
    if (!g) return interaction.reply({ content: "This group expired.", flags: MessageFlags.Ephemeral });
    g.members.add(interaction.user.id);
    const list = [...g.members].map(id => `<@${id}>`).join(" ");
    const full = g.members.size >= g.size;
    await interaction.update({
      content: `**${g.game}**: ${g.members.size}/${g.size} - ${list}${full ? "\nGroup full!" : ""}`,
      components: full ? [] : interaction.message.components,
    });
  }
});

client.on(Events.Error, err => console.error(err));
client.login(process.env.DISCORD_TOKEN);
```
- Private reply: `interaction.reply({ content, flags: MessageFlags.Ephemeral })`.
- Slow work: `await interaction.deferReply()` first, then `interaction.editReply(...)`.
- `withResponse: true` returning `reply.resource.message` is the newer discord.js 14 style (older code used `fetchReply: true`). Check against your installed version (**unverified** exact minor).
- The in-memory `groups` map is lost on restart; store state in SQLite ([[Databases SQL Engines and NoSQL]]).

### Same idea in Discord.Net (C#), sketch
Not run — check before use.
```csharp
var client = new DiscordSocketClient(new DiscordSocketConfig { GatewayIntents = GatewayIntents.Guilds });
client.Ready += async () =>
{
    var roll = new SlashCommandBuilder().WithName("roll").WithDescription("Roll a d6");
    await client.GetGuild(guildId).CreateApplicationCommandAsync(roll.Build());
};
client.SlashCommandExecuted += async cmd =>
{
    if (cmd.Data.Name == "roll") await cmd.RespondAsync($"d6: {Random.Shared.Next(1, 7)}");
};
await client.LoginAsync(TokenType.Bot, Environment.GetEnvironmentVariable("DISCORD_TOKEN"));
await client.StartAsync();
await Task.Delay(Timeout.Infinite);
```
(API names from memory. Discord.Net also has an `InteractionService` with attribute-based modules, which scales better than one big handler. Check the docs for your version.)

### HTTP interactions (no gateway), Node sketch
Set **Interactions Endpoint URL** in the portal. Discord sends a PING first and every request carries `X-Signature-Ed25519` and `X-Signature-Timestamp` headers you must verify.

Not run — check before use.
```js
// npm i discord-interactions
import http from "node:http";
import { verifyKey, InteractionType, InteractionResponseType } from "discord-interactions";

http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks);
  const ok = await verifyKey(raw, req.headers["x-signature-ed25519"],
                             req.headers["x-signature-timestamp"], process.env.DISCORD_PUBLIC_KEY);
  if (!ok) { res.writeHead(401).end("bad signature"); return; }

  const body = JSON.parse(raw);
  res.setHeader("Content-Type", "application/json");
  if (body.type === InteractionType.PING) {
    res.end(JSON.stringify({ type: InteractionResponseType.PONG }));
  } else if (body.type === InteractionType.APPLICATION_COMMAND && body.data.name === "roll") {
    const n = 1 + Math.floor(Math.random() * 6);
    res.end(JSON.stringify({ type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE, data: { content: `d6: **${n}**` } }));
  } else {
    res.writeHead(400).end();
  }
}).listen(process.env.PORT ?? 3000);
```
`verifyKey` being async is true for recent `discord-interactions` versions (older versions were sync), **unverified** for your version.

---

## Key APIs and limits

| Thing | Detail |
|---|---|
| Interaction types | Slash (`ChatInputCommand`), user/message context menu commands, buttons, select menus, modals, autocomplete |
| Initial response | 3 s, or defer. Follow-ups/edits for 15 min (docs, 2026-11-30) |
| Ephemeral | `MessageFlags.Ephemeral` (only the user sees it) |
| Command limits | 100 global slash commands, 15 user and 15 message (context-menu) commands, 25 options per command, 25 choices per option, 8,000 characters total per command (checked 2026-11-30) |
| Components | Classic messages: up to 5 action rows of 5 buttons (or 1 select each). **Components V2** (flag `IS_COMPONENTS_V2` = `1<<15`): up to **40 components** (nested count) and **4,000 characters** of Text Display per message; replaces `content`/`embeds` with containers, sections, text displays, media galleries, separators and files (checked 2026-11-30). See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] |
| Rate limits | discord.js queues for you; global limit 50 requests/s per bot, interaction endpoints exempt; 10,000 invalid requests per 10 min per IP = temporary ban (docs, 2026-11-30) |
| Sharding | Max 2,500 guilds per shard; required at 2,500+ guilds (docs, 2026-11-30). See [[Discord Bot Architecture and Scaling]] |

### Gateway intents
| Intent | Privileged | Needed for |
|---|---|---|
| `Guilds` | no | Slash commands, guild/channel/role cache |
| `GuildMessages` | no | Message events (but **no content** without Message Content) |
| `MessageContent` | **yes** | Reading message text (prefix commands like `!roll`) |
| `GuildMembers` | **yes** | Member join/leave, full member lists |
| `GuildPresences` | **yes** | Online status, activity ("playing X") |

---

## Hosting
The gateway bot must stay connected 24/7:
- **Small Linux VPS or home server** running Node under `systemd` or Docker, set to restart on crash ([[Deploying Backends Docker PaaS and VPS]]).
- **Container host or PaaS** that doesn't sleep idle apps. A sleeping bot is an offline bot.
- **Your own PC** for testing only.

Not run — check before use.
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
USER node
CMD ["node", "src/bot.js"]
```
Run with `docker run -d --restart unless-stopped -e DISCORD_TOKEN=... roll-bot`. Keep the token in an env var or secret store, log errors somewhere you'll see them ([[Observability Logs Metrics Traces and Uptime]]), and use **global** commands in production.

---

## Verification and privileged intents (checked 2026-11)

**1. Privileged intent review (Message Content, Server Members, Presence)** — rules changed **2026-06-10**:
- Trigger is now **10,000+ total unique users** who can access your app across all servers (was "100+ servers").
- **Under 10,000 users:** toggle the intents in the portal without applying (no change).
- **Over 10,000:** you are notified and get **90 days** to apply or change your app, or access to that data may be suspended. Features that don't need the data keep working. You can reapply any time.
- Review is now **annual**: reapply every year.
- A third-party summary of Discord's June 2026 news says apps can keep growing during review and that intent review and verification are now separate.

**2. App verification (server count)** — Discord's 2020 rules:
- Required for bots in **100 or more servers**; an unverified bot **cannot grow past 100 servers**.
- Apply once you are in **more than 75 servers**.
- Involves a government photo ID checked through **Stripe**, plus questions about the bot.
- **Unverified:** no 2026 page confirmed the 100-server cap is unchanged. Check the portal when you near 75.

Design for this from day one: slash commands (no Message Content), only `Guilds` unless you truly need more.

---

## Monetise
Full guide: [[Discord Bot Monetisation and Growth]].
- **Discord Premium Apps** (checked 2026-11-30): SKUs for user subscriptions, guild subscriptions, durable and consumable one-time purchases; your bot checks **entitlements**.
  - **Fees:** platform fee **15%** (Growth Tier) until your team's Premium Apps reach **$1,000,000** in payments, then **30%**; plus a **6%** payment processing fee on desktop/browser and transaction fees as applicable. Discord collects and remits sales tax/VAT.
  - **Eligibility:** verified app owned by a **team**; slash commands (or approved Message Content); Terms and Privacy Policy links; team owner **18+**, verified emails, **2FA**; developer based in the **US, UK or EU**.
  - **Payouts:** via Stripe; first payout after **$100**, then balances of **$25+**, within about 45 days after month end.
- **Price parity rule (Monetization Requirements, effective 2024-10-07):** if you sell paid features that Premium Apps can support, they must also be purchasable through Premium Apps at a price **no higher** than other options. The routes below can run alongside Premium Apps, not instead of it or cheaper than it:
  - **Patreon/Ko-fi role gating**: supporters get a role; the bot checks it before premium commands.
  - **Your own web dashboard** with Stripe, premium unlocked per server ID ([[Monetisation and Payments]]).
- **Funnel**: a free bot that promotes your paid desktop app ("/status" for your game utility).
- What to charge for, and growth (App Directory, top.gg, support server): [[Discord Bot Monetisation and Growth]] and [[Discord Bot Features That Make a Great Bot]].

## Updates
- Code updates: redeploy the container; the bot reconnects. Use a CI job that builds and restarts.
- Command changes: re-run `deploy-commands.js` (global for prod). Don't re-register on every boot.
- Keep discord.js updated: Discord changes API versions and old gateway versions get retired.

---

## Feature ideas for this type
1. **LFG queue**: `/lfg game:valorant size:5` with a join button (the example above).
2. **Patch-notes watcher**: posts Steam news for chosen games ([[Steam Tools Build Guide]]).
3. **Tournament bracket**: buttons to report scores, auto-updated bracket image.
4. **Release announcer for your apps**: a GitHub Actions webhook posts a changelog embed with a download button.
5. **Voice-channel timer**: Pomodoro or "game night ends in 30 min" with a role ping.
6. **User-installed "/streak" command**: shows your habit-tracker streak or today's workout anywhere you chat.
7. **Clip drop**: your capture tool uploads a clip and the bot posts it to a chosen channel ([[Screen Capture and Recording Tools Build Guide]]).
8. **Support desk for your app**: `/bug` opens a modal, creates a GitHub issue, replies with the link.
9. **Roblox game stats**: player counts and update posts for your Roblox experiences ([[Roblox Development MOC]]).
10. **Scheduled events helper**: creates Discord scheduled events from a `/gamenight` form and reminds RSVPs.

## Good existing examples to study
- **discord.js guide** sample bot (command handler pattern).
- **Carl-bot**, **MEE6**, **Dyno**: dashboards + premium per server (teardowns in [[Discord Bot Teardowns - What the Top Bots Do Right]]).
- **Apollo** / **sesh**: event and scheduling UX with buttons.
- Open-source **Modmail** bots: how intent reviews affect a real bot.

## Worked example
**Build a small real one end to end: "ProfileWatch", a bot that posts when a tracked Steam profile changes** (display name, avatar, or the game being played). Server admins run `/track steamid:<id>` in a channel; the bot polls the Steam Web API every 2 minutes and posts an embed when something changes. It needs only the `Guilds` intent.

1. Portal: new application, bot token into `DISCORD_TOKEN`, invite with `bot applications.commands` and Send Messages + Embed Links.
2. Get a Steam Web API key (steamcommunity.com/dev/apikey) into `STEAM_API_KEY`. The key is tied to your Steam account; keep it server-side.
3. `npm i discord.js better-sqlite3` and add `"type": "module"`.
4. Register `/track` and `/untrack` (guild-scoped while testing).
5. Run the bot; it stores `(guild, channel, steamid, last_state)` in SQLite and diffs on each poll.
6. Deploy in the Dockerfile above with a volume for `data/` so the DB survives redeploys.

Not run — check before use.
```js
// src/deploy-commands.js
import { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } from "discord.js";
const steamid = o => o.setName("steamid").setDescription("SteamID64 (17 digits)").setRequired(true).setMinLength(17).setMaxLength(17);
const commands = [
  new SlashCommandBuilder().setName("track").setDescription("Post changes to this Steam profile here")
    .addStringOption(steamid).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName("untrack").setDescription("Stop tracking a Steam profile")
    .addStringOption(steamid).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
].map(c => c.toJSON());
await new REST().setToken(process.env.DISCORD_TOKEN)
  .put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
```

Not run — check before use.
```js
// src/bot.js
import { Client, Events, GatewayIntentBits, EmbedBuilder, MessageFlags } from "discord.js";
import Database from "better-sqlite3";

const db = new Database("data/profilewatch.db");
db.exec(`CREATE TABLE IF NOT EXISTS tracks(
  guild_id TEXT, channel_id TEXT, steamid TEXT, state TEXT,
  PRIMARY KEY (guild_id, steamid))`);
const MAX_PER_GUILD = 25;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.on(Events.InteractionCreate, async (i) => {
  if (!i.isChatInputCommand() || !i.inGuild()) return;
  const id = i.options.getString("steamid", true);
  if (!/^7656\d{13}$/.test(id)) return i.reply({ content: "That is not a SteamID64.", flags: MessageFlags.Ephemeral });

  if (i.commandName === "track") {
    const count = db.prepare("SELECT COUNT(*) n FROM tracks WHERE guild_id=?").get(i.guildId).n;
    if (count >= MAX_PER_GUILD) return i.reply({ content: `Limit is ${MAX_PER_GUILD} profiles per server.`, flags: MessageFlags.Ephemeral });
    db.prepare("INSERT OR REPLACE INTO tracks VALUES (?,?,?,NULL)").run(i.guildId, i.channelId, id);
    return i.reply({ content: `Tracking \`${id}\` in <#${i.channelId}>.`, flags: MessageFlags.Ephemeral });
  }
  if (i.commandName === "untrack") {
    const r = db.prepare("DELETE FROM tracks WHERE guild_id=? AND steamid=?").run(i.guildId, id);
    return i.reply({ content: r.changes ? "Stopped." : "Not tracked here.", flags: MessageFlags.Ephemeral });
  }
});

async function fetchSummaries(ids) {
  // GetPlayerSummaries takes up to 100 comma-separated IDs per call
  const url = new URL("https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v2/");
  url.searchParams.set("key", process.env.STEAM_API_KEY);
  url.searchParams.set("steamids", ids.join(","));
  const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Steam ${res.status}`);
  const players = (await res.json()).response.players;
  return new Map(players.map(p => [p.steamid, {
    name: p.personaname, avatar: p.avatarfull, game: p.gameextrainfo ?? null, url: p.profileurl,
  }]));
}

async function poll() {
  const rows = db.prepare("SELECT * FROM tracks").all();
  const ids = [...new Set(rows.map(r => r.steamid))];
  for (let k = 0; k < ids.length; k += 100) {
    let now;
    try { now = await fetchSummaries(ids.slice(k, k + 100)); } catch (e) { console.error(e); return; }
    for (const row of rows.filter(r => now.has(r.steamid))) {
      const cur = now.get(row.steamid);
      const prev = row.state ? JSON.parse(row.state) : null;
      db.prepare("UPDATE tracks SET state=? WHERE guild_id=? AND steamid=?").run(JSON.stringify(cur), row.guild_id, row.steamid);
      if (!prev) continue;                                  // first poll just records the baseline
      const changes = [];
      if (prev.name !== cur.name) changes.push(`Name: **${prev.name}** → **${cur.name}**`);
      if (prev.avatar !== cur.avatar) changes.push("New avatar");
      if (prev.game !== cur.game) changes.push(cur.game ? `Now playing **${cur.game}**` : `Stopped playing ${prev.game}`);
      if (!changes.length) continue;
      const channel = await client.channels.fetch(row.channel_id).catch(() => null);
      if (!channel?.isSendable()) continue;                 // channel deleted or no permission
      await channel.send({ embeds: [new EmbedBuilder()
        .setTitle(cur.name).setURL(cur.url).setThumbnail(cur.avatar)
        .setDescription(changes.join("\n")).setColor(0x1b2838).setTimestamp()] });
    }
  }
}

client.once(Events.ClientReady, c => {
  console.log(`Ready as ${c.user.tag}`);
  poll(); setInterval(poll, 120_000);
});
client.on(Events.GuildDelete, g => {
  if (!g.available) return;                           // outage, not a removal: keep the data
  db.prepare("DELETE FROM tracks WHERE guild_id=?").run(g.id); // really removed: forget data
});
client.login(process.env.DISCORD_TOKEN);
```
Notes:
- `gameextrainfo` only appears when the profile and game details are **public**; private profiles return name and avatar only. Say so in the `/track` reply.
- Budget: one call per 100 profiles every 2 minutes is about 720 calls/day per 100 profiles, far under the Steam Web API's documented 100,000 calls/day ([[Steam Tools Build Guide]]).
- `channel.isSendable()` exists in recent discord.js 14 minors (**unverified** for your version; fall back to `channel.isTextBased()`).
- Only server managers can add tracks (`setDefaultMemberPermissions`). Add a privacy note: you store SteamIDs and public profile fields, deleted on `/untrack` or when the bot leaves.

---

## Pitfalls
- **Interaction timeout.** Reply or defer within about 3 s, or users see "The application did not respond."
- **Global commands propagate slower** than guild commands (from memory). Develop against a test guild.
- **Re-registering commands on every start** hits rate limits. Register in a deploy step.
- **Rate limits.** Don't spam edits or DMs.
- **Message Content is privileged.** Prefix commands need it; slash commands don't.
- **Leaked token** = compromised bot. Reset in the portal. GitHub secret scanning sometimes catches leaks.
- **State in memory** vanishes on restart. Use a database.
- **Sharding** only matters at thousands of servers.
- **Pinning needs `PIN_MESSAGES`** since 2026-02-23 (`MANAGE_MESSAGES` alone no longer works); creating emoji/stickers needs `CREATE_GUILD_EXPRESSIONS` and scheduled events `CREATE_EVENTS`.
- **Channel obfuscation (live 2026-11-16):** channels the bot can't view arrive named `___hidden___` with the `CHANNEL_OBFUSCATED` flag over the gateway, and are left out of `GET /guilds/{id}/channels`. Don't rely on listing every channel.
- **`GuildDelete` also fires during outages** (`guild.available === false`); only delete data on a real removal.
- **Assuming adult users.** Discord announced **teen-by-default** settings on 2026-02-09: every account gets teen-appropriate defaults unless the user is age-assured as an adult, and the global age-assurance rollout started on **2026-09-22** (after a delay announced 2026-02-24; press reports). Design bots to be fine for 13–17 by default: no gambling-style games with purchasable currency, no unsolicited DMs, and keep adult content behind Discord's own age-restricted channels rather than your own age questions ([[Discord Bot Security, Permissions and Abuse Prevention]], [[Community and Moderation Psychology]]).

## Checklist
- [ ] Only `Guilds` intent (or a written reason for each extra intent)
- [ ] Token in env var; `.env` in `.gitignore`
- [ ] Every command replies or defers fast; errors reply ephemerally
- [ ] Global commands for production, registered in a deploy step
- [ ] Hosting restarts on crash; logs and uptime check in place
- [ ] Privacy policy and terms URLs set in the portal (needed for verification)
- [ ] Plan for verification at 75 servers and intent review at 10,000 users

## Quick reference
| Task | How |
|---|---|
| Invite URL | Portal > OAuth2 > URL Generator > `bot` + `applications.commands` |
| Register guild commands | `Routes.applicationGuildCommands(appId, guildId)` |
| Register global commands | `Routes.applicationCommands(appId)` |
| Defer | `await interaction.deferReply()` then `editReply()` |
| Ephemeral | `flags: MessageFlags.Ephemeral` |
| Verify HTTP interaction | Ed25519 over timestamp + raw body with the app public key |

## FAQ
**Does it cost anything to run a Discord bot?**
Discord charges nothing for the API. You pay for hosting: a small VPS or always-on container at a few pounds a month is enough for thousands of servers on slash commands.

**Do I need Message Content intent?**
Not for slash commands, buttons, modals or context menus. You only need it to read ordinary message text; avoid it so you never face the review.

**When do I have to verify the bot?**
App verification (ID through Stripe) at 100 servers, apply from 76 (2020 rule, **unverified** for 2026). Privileged intent review now triggers at 10,000 unique users and is annual.

**Why does my command say "The application did not respond"?**
You did not reply or defer within 3 seconds. Call `deferReply()` before any network or DB work.

**Can I charge for premium features?**
Yes: Discord Premium Apps (SKUs and entitlements; 15% then 30% platform fee plus 6% processing; US/UK/EU developers). Patreon, Ko-fi or your own Stripe checkout can run alongside, but since 2024-10-07 offerings Premium Apps supports must also be sold there at a price no higher than elsewhere. See [[Discord Bot Monetisation and Growth]].

**Global or guild commands?**
Guild commands for development (instant). Global for production, registered once from a deploy step, not on every boot.

**How do I update the bot without downtime?**
A gateway bot reconnects in seconds after a container restart, which is fine for most bots. HTTP-interaction bots can do rolling deploys behind a load balancer.

**Where do I keep the token?**
In an environment variable or your host's secret store, never in git. If it leaks, reset it in the portal at once; GitHub secret scanning may already have revoked it.

---

## Unverified / changes fast
- Whether the 100-server verification cap is unchanged after the 2026-06-10 change.
- Whether Premium Apps purchases work on mobile (Monetization Terms dated 2024-06-06 say not).
- discord.js minor-version API details (`withResponse`), `discord-interactions` async `verifyKey`.
- Discord teen-by-default rollout dates (2026-02-09 announcement, 2026-09-22 global rollout) are from Discord's press release and press coverage, checked 2026-12-01; what bots can read about a user's age group was not checked.
- Third-party claim (Arcane changelog, 2026-11-03) that bots must stop answering prefix/message commands from 2026-12-01; no Discord page found confirming it.

## Real-world references
- [[Template - Discord Bot]] — the AI Build Kit starter for this guide.
- [[Discord Bot Teardowns - What the Top Bots Do Right]] — how MEE6, Carl-bot, Ticket Tool, Apollo and others onboard, charge and retain.
- [[Reference Repos - Backends and APIs]] — bot-adjacent backend code to study.
- [[Platform Policies and Guidelines Directory]] — Discord Developer Policy and Terms links.
- [[Official Documentation Directory]] — Discord and discord.js docs entry points.
- Discord developer docs: https://discord.com/developers/docs/intro
- discord.js guide: https://discordjs.guide/
- Steam Web API `GetPlayerSummaries`: https://developer.valvesoftware.com/wiki/Steam_Web_API

## Sources
- https://discord.com/blog/updated-requirements-to-how-apps-access-data-in-servers — 2026-06-10 change: 10,000 users, annual review, 90 days (checked 2026-11).
- https://docs.discord.com/developers/gateway/getting-started-with-privileged-intent-review — current intent review docs (checked 2026-11).
- https://support-dev.discord.com/hc/articles/40281523410967 — "A Note to App Developers" on the change.
- https://communityone.io/servers/1140034206735540296/vibezrich-server/news/discord-developer-news-june-2026-2026-06-19/ — third-party summary: growth during review, reviews separated.
- https://docs.discord.com/developers/gateway/you-might-not-need-a-privileged-intent — alternatives to privileged intents.
- https://discord.com/blog/the-future-of-bots-on-discord — 2020 verification rules (75/100 servers, Stripe ID).
- https://support.discord.com/hc/en-us/articles/5330075836311 — Monetization Terms: 15%/30% platform fee tiers, 6% processing, $100/$25 payouts (checked 2026-11-30).
- https://support-dev.discord.com/hc/en-us/articles/23810643331735 — Premium Apps FAQ: Monetization Requirements (price parity) effective 2024-10-07 (checked 2026-11-30).
- https://docs.discord.com/developers/monetization/enabling-monetization — eligibility, US/UK/EU (checked 2026-11-30).
- https://docs.discord.com/developers/components/reference — Components V2 limits (40 components, 4,000 chars) (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/application-commands — command limits incl. 15 user / 15 message commands (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/receiving-and-responding, /topics/rate-limits, /events/gateway — 3 s / 15 min, 50 req/s, 2,500 guilds per shard (checked 2026-11-30).
- https://docs.discord.com/developers/change-log — PIN_MESSAGES split effective 2026-02-23, channel obfuscation 2026-11-16 (checked 2026-11-30).
- https://support-dev.discord.com/hc/es/articles/6275923204375-Bot-Verification-FAQ-for-Parents-Legal-Guardians-and-Other-Sponsors — verification FAQ.
- https://discord.com/press-releases/discord-launches-teen-by-default-settings-globally and https://thenextweb.com/news/discord-global-age-checks-teen-default — teen-by-default and global age checks (checked 2026-12-01).
- https://support.discord.com/hc/ko/community/posts/25417535147671-Bot-verification-with-an-ID-is-a-huge-issue-and-we-need-a-compromise — community view of ID verification.

## Related
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Monetisation and Growth]]
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Activities, User Apps and the Embedded App SDK]]
- Deep system builds: [[Discord Economy, Shop and Minigames System Build]] · [[Discord Levelling, XP and Leaderboards Build]] · [[Discord Ticket and Support System Build]] · [[Discord AI Bots - LLM Chat, Memory, Moderation and Cost Control]] · [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] · [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]]
- [[Telegram and Slack Bots Build Guide]] — other chat platforms
- [[Streamer Tools Build Guide - Twitch and YouTube]] — Twitch chat bots
- [[Backend Services and Auth]] · [[Deploying Backends Docker PaaS and VPS]] · [[Observability Logs Metrics Traces and Uptime]]
- [[Monetisation and Payments]] · [[Steam Tools Build Guide]]
- [[App Types Playbook MOC]]
- [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] — `/server status` and restart bots for Minecraft/Valheim servers
