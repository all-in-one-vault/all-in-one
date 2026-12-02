---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, discord, levelling, leaderboards, canvas, redis, postgres]
source: claude-chat
cssclasses: [sec-apptypes]
type: walkthrough
summary: "Complete levelling system for a discord.js 14.28 bot: the MEE6-style XP curve, message XP with a database-enforced cooldown, voice XP that can't be farmed alone or muted, role and channel multipliers, stacked or replaced role rewards, weekly boards, a rank card rendered with @napi-rs/canvas inside a Components V2 message, paged leaderboards, Postgres and Redis sorted-set ranking, XP import and anti-farming rules."
use-when: ["adding levels, XP, rank cards or leaderboards to a Discord bot", "giving XP for time in voice without rewarding AFK alts", "rendering a rank card image in Node", "ranking members fast in servers with 100k+ members", "importing levels from another bot when a server switches"]
stack: [discordjs, typescript, nodejs, postgres, redis, napi-rs-canvas, components-v2]
level: intermediate
verified: 2026-12-01
---

# Discord Levelling, XP and Leaderboards Build

> [!summary] TL;DR
> - **Curve:** the MEE6 curve is the de facto standard users expect: XP to go from level L to L+1 = `5L² + 50L + 100`, with 15–25 XP per message at most once per 60 s. Copy it unless you have a reason not to; it makes XP imports from MEE6 trivial.
> - **Message XP needs no privileged intent.** `GuildMessages` (not privileged) delivers `messageCreate` with an empty `content` for bots without Message Content; you only need content for "minimum length" or "ignore repeated text" rules.
> - **Voice XP: tick, don't time sessions.** Every 60 s, walk the cached voice states and award XP to members who are not muted/deafened, not in the AFK channel and share the channel with at least one other eligible human. Survives restarts and kills solo-AFK farming.
> - **Ranks:** Postgres `count(*) WHERE xp > mine` with a `(guild_id, xp DESC)` index is fine to ~100k members per guild; above that or for global boards, mirror XP into Redis sorted sets (`ZINCRBY`, `ZREVRANK`, `ZREVRANGE`) and keep Postgres as the source of truth.
> - **Rank card:** `@napi-rs/canvas` 1.x (prebuilt binaries, no system Cairo), register a bundled font, send as `attachment://rank.png` in a Components V2 Media Gallery.

## Use this note when
- You want MEE6/Arcane/Amari-style levels in your own bot, or you are fixing one that rewards spam and AFK alts.
- You need a rank card image or a leaderboard that stays fast in a very large server.

Read instead:
- Minimal levelling inside a full community bot → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] (this note extends that design).
- What users expect from levels (and what they hate about paywalled ones) → [[Discord Bot Features That Make a Great Bot]] and the MEE6/Arcane teardowns in [[Discord Bot Teardowns - What the Top Bots Do Right]].
- Coins paid on level-up → [[Discord Economy, Shop and Minigames System Build]].
- Why leaderboards motivate some people and demotivate others → [[Competition, Leaderboards and Social Comparison]].

Part of [[App Types Playbook MOC]].

---

## 1. Design choices

| Choice | Options | Recommendation |
|---|---|---|
| Curve | Linear, quadratic (MEE6), exponential | **MEE6 quadratic**. Linear makes high levels meaningless; exponential makes level 50 impossible |
| XP per message | Fixed, random range | **Random 15–25** (MEE6). Variable rewards feel better and stop exact-count gaming |
| Cooldown | Per message, per minute, per channel | **60 s per user per server**, enforced in the database |
| Voice XP | Off, per minute, per session | **Per minute tick**, 2+ eligible humans, no mute/deaf/AFK |
| Multipliers | Role, channel, event, booster | Role (boosters, supporters) and channel (event channel 2×); cap the product (e.g. 3×) |
| Role rewards | Stack (keep all), replace (only highest) | Admin choice; default **stack** (fewer role edits, fewer rate-limit hits) |
| Boards | All-time only, weekly, monthly | **All-time + weekly**. Weekly boards let newcomers win (Amari's weekly board is a proven retention hook) |
| Announcements | Same channel, fixed channel, DM, off | Fixed channel or same channel; **never DM by default** (DMs from bots feel like spam) |
| Premium | Paywall rewards (MEE6) or cosmetics (Arcane) | Keep role rewards free; sell card themes, extra multipliers or more reward slots. Paywalling role rewards drove many servers from MEE6 to Arcane |

### The curve, worked

| Level reached | XP for that step (`5L²+50L+100`, L = previous level) | Total XP | Messages at 20 XP avg | Days at 30 msgs/day |
|---|---|---|---|---|
| 1 | 100 | 100 | 5 | <1 |
| 5 | 380 | 1,150 | 58 | 2 |
| 10 | 955 | 4,675 | 234 | 8 |
| 20 | 2,855 | 23,850 | 1,192 | 40 |
| 30 | 5,755 | 67,525 | 3,376 | 113 |
| 50 | 14,555 | 268,375 | 13,419 | 447 |

Totals computed from the formula (sum of steps) and checked against `totalXpFor` on 2026-12-01. Level 50 at well over a year of daily chatting is why "level 50 role" feels prestigious.

---

## 2. Intents and permissions

| Feature | Intent | Privileged? | Bot permission |
|---|---|---|---|
| Message XP | `Guilds`, `GuildMessages` | No | none (reading events only) |
| Min-length / anti-copy rules | `MessageContent` | **Yes** (approval needed past 100 servers; the 10,000-user review applies from 2026-06-10, see [[Discord Bots Build Guide]]) | none |
| Voice XP | `GuildVoiceStates` | No | none |
| Role rewards | `Guilds` | No | Manage Roles, bot role **above** reward roles |
| Level-up message | `Guilds` | No | Send Messages, Attach Files (for cards) in that channel |

`message.member` is present on guild messages without the `GuildMembers` intent, so role multipliers work without it.

---

## 3. Schema

Ran on PGlite (embedded Postgres) 2026-12-01 together with the service tests in section 5.
```sql
-- sql/levels.sql
CREATE TABLE IF NOT EXISTS lvl_settings (
  guild_id          TEXT PRIMARY KEY,
  enabled           BOOLEAN NOT NULL DEFAULT TRUE,
  announce_channel  TEXT,                     -- NULL = same channel as the message
  announce_enabled  BOOLEAN NOT NULL DEFAULT TRUE,
  reward_mode       TEXT NOT NULL DEFAULT 'stack' CHECK (reward_mode IN ('stack', 'replace')),
  voice_enabled     BOOLEAN NOT NULL DEFAULT TRUE,
  ignored_channels  TEXT[] NOT NULL DEFAULT '{}',
  ignored_roles     TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS lvl_members (
  guild_id      TEXT NOT NULL,
  user_id       TEXT NOT NULL,
  xp            BIGINT NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level         INT NOT NULL DEFAULT 0,
  messages      INT NOT NULL DEFAULT 0,
  voice_minutes INT NOT NULL DEFAULT 0,
  last_msg_xp   TIMESTAMPTZ,
  PRIMARY KEY (guild_id, user_id)
);
CREATE INDEX IF NOT EXISTS lvl_members_rank_idx ON lvl_members (guild_id, xp DESC);

CREATE TABLE IF NOT EXISTS lvl_weekly (
  guild_id   TEXT NOT NULL,
  week_start DATE NOT NULL,                   -- Monday (UTC) of the ISO week
  user_id    TEXT NOT NULL,
  xp         BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (guild_id, week_start, user_id)
);
CREATE INDEX IF NOT EXISTS lvl_weekly_rank_idx ON lvl_weekly (guild_id, week_start, xp DESC);

CREATE TABLE IF NOT EXISTS lvl_rewards (
  guild_id TEXT NOT NULL,
  level    INT NOT NULL CHECK (level BETWEEN 1 AND 500),
  role_id  TEXT NOT NULL,
  PRIMARY KEY (guild_id, level)
);

CREATE TABLE IF NOT EXISTS lvl_multipliers (
  guild_id  TEXT NOT NULL,
  target_id TEXT NOT NULL,                    -- role id or channel id
  kind      TEXT NOT NULL CHECK (kind IN ('role', 'channel')),
  pct       INT NOT NULL CHECK (pct BETWEEN 0 AND 500), -- 200 = 2x, 0 = no XP
  PRIMARY KEY (guild_id, target_id)
);
```

---

## 4. Pure logic

### src/levels/curve.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, pg 8.23.1, @napi-rs/canvas 1.2.1, ioredis 6.1.0) and exercised by the PGlite test in section 5.
```ts
import { randomInt } from "node:crypto";

/** XP needed to go from `level` to `level + 1` (MEE6 curve). */
export const stepXp = (level: number): number => 5 * level * level + 50 * level + 100;

/** Total XP needed to reach `level` from 0. */
export function totalXpFor(level: number): number {
  let t = 0;
  for (let l = 0; l < level; l++) t += stepXp(l);
  return t;
}

/** Level, XP into the current level and XP needed for the next one. */
export function levelFromXp(xp: number): { level: number; into: number; needed: number } {
  let level = 0;
  let rest = xp;
  while (rest >= stepXp(level)) {
    rest -= stepXp(level);
    level++;
  }
  return { level, into: rest, needed: stepXp(level) };
}

export const MESSAGE_COOLDOWN_S = 60;
export const VOICE_XP_PER_MIN = 10;
export const MAX_MULTIPLIER_PCT = 300;

export const rollMessageXp = (): number => randomInt(15, 26); // 15..25 inclusive

/** Combine multipliers: best role multiplier x channel multiplier, capped. 0 anywhere = no XP. */
export function combineMultipliers(rolePcts: number[], channelPct: number | null): number {
  if (channelPct === 0 || rolePcts.includes(0)) return 0;
  const role = rolePcts.length ? Math.max(...rolePcts) : 100;
  const pct = Math.round((role * (channelPct ?? 100)) / 100);
  return Math.min(pct, MAX_MULTIPLIER_PCT);
}

/** Monday 00:00 UTC of the week containing `d`, as YYYY-MM-DD. */
export function weekStart(d = new Date()): string {
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return m.toISOString().slice(0, 10);
}

/** Which reward roles to add/remove for a member at `level`. */
export function rewardPlan(
  rewards: Array<{ level: number; roleId: string }>, level: number, mode: "stack" | "replace", has: (roleId: string) => boolean,
): { add: string[]; remove: string[] } {
  const earned = rewards.filter((r) => r.level <= level).sort((a, b) => a.level - b.level);
  if (mode === "stack") return { add: earned.map((r) => r.roleId).filter((id) => !has(id)), remove: [] };
  const top = earned.at(-1);
  const others = rewards.map((r) => r.roleId).filter((id) => id !== top?.roleId && has(id));
  return { add: top && !has(top.roleId) ? [top.roleId] : [], remove: others };
}
```

Unit-test `levelFromXp(totalXpFor(n)).level === n` for n in 0..200 (this round-trip passed on 2026-12-01), `combineMultipliers([], null) === 100`, `rewardPlan` in both modes, and `weekStart` across a Sunday/Monday boundary.

---

## 5. Service: awarding XP

### src/db.ts
Same helper as in [[Discord Economy, Shop and Minigames System Build]].
```ts
import pg from "pg";

pg.types.setTypeParser(20, (v: string) => {
  const n = Number(v);
  if (!Number.isSafeInteger(n)) throw new RangeError(`int8 outside safe range: ${v}`);
  return n;
});

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
```

### src/levels/service.ts
Type-checked 2026-12-01 and integration-tested on PGlite through `pg`: the second message inside 60 s gives no XP, voice batch awards several users in one statement, level-ups are reported once, weekly rows accumulate, rank and leaderboard order are correct.
```ts
import { pool } from "../db.js";
import { combineMultipliers, levelFromXp, MESSAGE_COOLDOWN_S, rollMessageXp, weekStart } from "./curve.js";

export interface LevelSettings {
  enabled: boolean;
  announce_channel: string | null;
  announce_enabled: boolean;
  reward_mode: "stack" | "replace";
  voice_enabled: boolean;
  ignored_channels: string[];
  ignored_roles: string[];
}

// Settings are read on every message: cache them briefly in memory (invalidate on /levels config).
const settingsCache = new Map<string, { at: number; s: LevelSettings }>();
export async function getLevelSettings(guildId: string): Promise<LevelSettings> {
  const hit = settingsCache.get(guildId);
  if (hit && Date.now() - hit.at < 60_000) return hit.s;
  await pool.query("INSERT INTO lvl_settings (guild_id) VALUES ($1) ON CONFLICT DO NOTHING", [guildId]);
  const r = await pool.query<LevelSettings>(
    `SELECT enabled, announce_channel, announce_enabled, reward_mode, voice_enabled, ignored_channels, ignored_roles
       FROM lvl_settings WHERE guild_id = $1`, [guildId],
  );
  const s = r.rows[0]!;
  settingsCache.set(guildId, { at: Date.now(), s });
  return s;
}
export const invalidateSettings = (guildId: string): void => void settingsCache.delete(guildId);

export async function multiplierFor(guildId: string, roleIds: string[], channelId: string | null): Promise<number> {
  const r = await pool.query<{ target_id: string; kind: string; pct: number }>(
    "SELECT target_id, kind, pct FROM lvl_multipliers WHERE guild_id = $1", [guildId],
  );
  const rolePcts = r.rows.filter((m) => m.kind === "role" && roleIds.includes(m.target_id)).map((m) => m.pct);
  const ch = r.rows.find((m) => m.kind === "channel" && m.target_id === channelId);
  return combineMultipliers(rolePcts, ch?.pct ?? null);
}

export interface LevelUp { userId: string; level: number; xp: number }

/**
 * Message XP. The cooldown lives in the conflict branch's WHERE, so it holds across restarts and shards.
 * Returns a LevelUp when the member crossed a level boundary.
 */
export async function awardMessageXp(guildId: string, userId: string, multiplierPct: number): Promise<LevelUp | null> {
  const gained = Math.floor((rollMessageXp() * multiplierPct) / 100);
  if (gained <= 0) return null;
  const r = await pool.query<{ xp: number; level: number }>(
    `INSERT INTO lvl_members (guild_id, user_id, xp, messages, last_msg_xp) VALUES ($1, $2, $3, 1, now())
     ON CONFLICT (guild_id, user_id) DO UPDATE
       SET xp = lvl_members.xp + EXCLUDED.xp, messages = lvl_members.messages + 1, last_msg_xp = now()
       WHERE lvl_members.last_msg_xp IS NULL OR lvl_members.last_msg_xp < now() - make_interval(secs => $4)
     RETURNING xp, level`,
    [guildId, userId, gained, MESSAGE_COOLDOWN_S],
  );
  const row = r.rows[0];
  if (!row) return null; // on cooldown
  await addWeekly(guildId, [userId], [gained]);
  return checkLevel(guildId, userId, row.xp, row.level);
}

/** Voice XP for many members in one statement. */
export async function awardVoiceXp(guildId: string, userIds: string[], amounts: number[]): Promise<LevelUp[]> {
  if (!userIds.length) return [];
  const r = await pool.query<{ user_id: string; xp: number; level: number }>(
    `INSERT INTO lvl_members (guild_id, user_id, xp, voice_minutes)
     SELECT $1, u, a, 1 FROM unnest($2::text[], $3::int[]) AS t(u, a)
     ON CONFLICT (guild_id, user_id) DO UPDATE
       SET xp = lvl_members.xp + EXCLUDED.xp, voice_minutes = lvl_members.voice_minutes + 1
     RETURNING user_id, xp, level`,
    [guildId, userIds, amounts],
  );
  await addWeekly(guildId, userIds, amounts);
  const ups: LevelUp[] = [];
  for (const row of r.rows) {
    const up = await checkLevel(guildId, row.user_id, row.xp, row.level);
    if (up) ups.push(up);
  }
  return ups;
}

async function addWeekly(guildId: string, userIds: string[], amounts: number[]): Promise<void> {
  await pool.query(
    `INSERT INTO lvl_weekly (guild_id, week_start, user_id, xp)
     SELECT $1, $2::date, u, a FROM unnest($3::text[], $4::int[]) AS t(u, a)
     ON CONFLICT (guild_id, week_start, user_id) DO UPDATE SET xp = lvl_weekly.xp + EXCLUDED.xp`,
    [guildId, weekStart(), userIds, amounts],
  );
}

/** Store the new level only if it went up; the WHERE makes two racing updates report the level-up once. */
async function checkLevel(guildId: string, userId: string, xp: number, storedLevel: number): Promise<LevelUp | null> {
  const { level } = levelFromXp(xp);
  if (level <= storedLevel) return null;
  const r = await pool.query(
    "UPDATE lvl_members SET level = $3 WHERE guild_id = $1 AND user_id = $2 AND level < $3",
    [guildId, userId, level],
  );
  return r.rowCount ? { userId, level, xp } : null;
}

export async function getRank(guildId: string, userId: string) {
  const me = await pool.query<{ xp: number; messages: number; voice_minutes: number }>(
    "SELECT xp, messages, voice_minutes FROM lvl_members WHERE guild_id = $1 AND user_id = $2", [guildId, userId],
  );
  const xp = me.rows[0]?.xp ?? 0;
  const ahead = await pool.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM lvl_members WHERE guild_id = $1 AND xp > $2", [guildId, xp],
  );
  return { xp, rank: (ahead.rows[0]?.n ?? 0) + 1, messages: me.rows[0]?.messages ?? 0, voiceMinutes: me.rows[0]?.voice_minutes ?? 0, ...levelFromXp(xp) };
}

export async function leaderboard(guildId: string, period: "all" | "week", page: number, perPage = 10) {
  const offset = page * perPage;
  const r = period === "all"
    ? await pool.query<{ user_id: string; xp: number }>(
        "SELECT user_id, xp FROM lvl_members WHERE guild_id = $1 AND xp > 0 ORDER BY xp DESC, user_id LIMIT $2 OFFSET $3",
        [guildId, perPage, offset])
    : await pool.query<{ user_id: string; xp: number }>(
        `SELECT user_id, xp FROM lvl_weekly WHERE guild_id = $1 AND week_start = $2::date
          ORDER BY xp DESC, user_id LIMIT $3 OFFSET $4`,
        [guildId, weekStart(), perPage, offset]);
  return r.rows;
}

export async function getRewards(guildId: string): Promise<Array<{ level: number; roleId: string }>> {
  const r = await pool.query<{ level: number; role_id: string }>(
    "SELECT level, role_id FROM lvl_rewards WHERE guild_id = $1 ORDER BY level", [guildId],
  );
  return r.rows.map((x) => ({ level: x.level, roleId: x.role_id }));
}
```

`OFFSET` paging is fine for the first few hundred rows people actually look at. For deep pages, use keyset paging (`WHERE (xp, user_id) < ($last_xp, $last_id)`).

---

## 6. Events: messages, voice ticks, rewards

### src/levels/events.ts
Type-checked 2026-12-01; not run against Discord.
```ts
import {
  type Client, type GuildMember, type Message, ChannelType, ContainerBuilder, MessageFlags, TextDisplayBuilder,
} from "discord.js";
import { rewardPlan, VOICE_XP_PER_MIN } from "./curve.js";
import {
  awardMessageXp, awardVoiceXp, getLevelSettings, getRewards, type LevelUp, multiplierFor,
} from "./service.js";

export async function onMessage(msg: Message): Promise<void> {
  if (!msg.inGuild() || msg.author.bot || msg.webhookId || msg.system) return;
  const s = await getLevelSettings(msg.guildId);
  if (!s.enabled || s.ignored_channels.includes(msg.channelId)) return;
  const member = msg.member;
  if (!member || member.roles.cache.hasAny(...s.ignored_roles)) return;
  // Threads inherit the parent channel's multiplier.
  const channelId = msg.channel.isThread() ? msg.channel.parentId : msg.channelId;
  const mult = await multiplierFor(msg.guildId, [...member.roles.cache.keys()], channelId);
  const up = await awardMessageXp(msg.guildId, msg.author.id, mult);
  if (up) await handleLevelUp(member, up, msg.channelId);
}

/** Every minute: XP for members talking with at least one other eligible human. */
export function startVoiceTicker(client: Client): NodeJS.Timeout {
  return setInterval(() => {
    for (const guild of client.guilds.cache.values()) {
      void (async () => {
        const s = await getLevelSettings(guild.id);
        if (!s.enabled || !s.voice_enabled) return;
        const byChannel = new Map<string, GuildMember[]>();
        for (const vs of guild.voiceStates.cache.values()) {
          const m = vs.member;
          if (!vs.channelId || !m || m.user.bot) continue;
          if (vs.channelId === guild.afkChannelId || s.ignored_channels.includes(vs.channelId)) continue;
          if (vs.selfMute || vs.selfDeaf || vs.serverMute || vs.serverDeaf || vs.suppress) continue;
          if (m.roles.cache.hasAny(...s.ignored_roles)) continue;
          const list = byChannel.get(vs.channelId) ?? [];
          list.push(m);
          byChannel.set(vs.channelId, list);
        }
        const ids: string[] = [];
        const amounts: number[] = [];
        const members = new Map<string, GuildMember>();
        for (const [channelId, list] of byChannel) {
          if (list.length < 2) continue; // alone (or with only muted alts) earns nothing
          for (const m of list) {
            const pct = await multiplierFor(guild.id, [...m.roles.cache.keys()], channelId);
            const amount = Math.floor((VOICE_XP_PER_MIN * pct) / 100);
            if (amount <= 0) continue;
            ids.push(m.id);
            amounts.push(amount);
            members.set(m.id, m);
          }
        }
        const ups = await awardVoiceXp(guild.id, ids, amounts);
        for (const up of ups) {
          const m = members.get(up.userId);
          if (m) await handleLevelUp(m, up, null);
        }
      })().catch((err) => console.error("voice tick", guild.id, err));
    }
  }, 60_000);
}

async function handleLevelUp(member: GuildMember, up: LevelUp, sourceChannelId: string | null): Promise<void> {
  const s = await getLevelSettings(member.guild.id);
  // 1. Role rewards (only roles the bot can actually manage).
  const rewards = await getRewards(member.guild.id);
  const plan = rewardPlan(rewards, up.level, s.reward_mode, (id) => member.roles.cache.has(id));
  const manageable = (id: string) => member.guild.roles.cache.get(id)?.editable === true;
  const add = plan.add.filter(manageable);
  const remove = plan.remove.filter(manageable);
  if (add.length) await member.roles.add(add, `Level ${up.level} reward`).catch(() => undefined);
  if (remove.length) await member.roles.remove(remove, `Level ${up.level} reward (replace mode)`).catch(() => undefined);

  // 2. Announcement.
  if (!s.announce_enabled) return;
  const channelId = s.announce_channel ?? sourceChannelId;
  if (!channelId) return;
  const ch = member.guild.channels.cache.get(channelId);
  if (!ch || !ch.isTextBased() || ch.type === ChannelType.GuildStageVoice) return;
  const me = member.guild.members.me;
  if (!me || !ch.permissionsFor(me).has(["ViewChannel", "SendMessages"])) return;
  const rewardText = add.length ? `\nUnlocked ${add.map((r) => `<@&${r}>`).join(" ")}` : "";
  await ch.send({
    components: [
      new ContainerBuilder().setAccentColor(0xfee75c).addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`🎉 <@${member.id}> reached **level ${up.level}**!${rewardText}`),
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { users: [member.id] }, // ping the member, never the reward roles
  }).catch(() => undefined);
}
```

Notes on the ticker:
- It reads only the cache, so it costs no API calls. Voice states are cached by default with the `GuildVoiceStates` intent.
- `multiplierFor` queries per member; for big servers load the guild's multipliers once per tick and pass them in (left simple here).
- On a sharded bot each shard ticks its own guilds; nothing extra is needed.
- Level-up role edits are the main rate-limit cost. Stack mode adds one role per new reward; replace mode also removes, doubling calls.

---

## 7. Rank card image

`@napi-rs/canvas` ships prebuilt binaries for Windows, macOS, Linux glibc and musl (Alpine), so it installs without Cairo or build tools, unlike the older `canvas` package. Bundle a font file: slim Docker images often have no fonts and text renders as boxes.

### src/levels/rankcard.ts
Type-checked 2026-12-01 and rendered locally on Windows on 2026-12-01 with a generated avatar and the default font: a 934×282 PNG of about 30 KB in about 150 ms.
```ts
import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from "@napi-rs/canvas";

// Ship a font with the bot (e.g. assets/Inter-Bold.ttf, SIL Open Font License) and register it once.
let fontFamily = "sans-serif";
export function registerFont(path: string, family = "CardFont"): void {
  if (GlobalFonts.registerFromPath(path, family)) fontFamily = family;
}

export interface RankCardInput {
  displayName: string;
  avatar: Buffer;            // PNG/JPEG/WebP bytes (fetch displayAvatarURL({ extension: "png", size: 256 }))
  level: number;
  rank: number;
  into: number;
  needed: number;
  accent?: string;           // e.g. "#5865F2"
  background?: Buffer | null; // premium card backgrounds
}

const W = 934;
const H = 282;

function roundRect(ctx: SKRSContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const compact = (n: number): string =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : String(n);

export async function renderRankCard(o: RankCardInput): Promise<Buffer> {
  const accent = o.accent ?? "#5865F2";
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  // Background
  roundRect(ctx, 0, 0, W, H, 24);
  ctx.save();
  ctx.clip();
  if (o.background) {
    ctx.drawImage(await loadImage(o.background), 0, 0, W, H);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = "#23272A";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();

  // Avatar (circle)
  const avatar = await loadImage(o.avatar);
  ctx.save();
  ctx.beginPath();
  ctx.arc(141, 141, 96, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(avatar, 45, 45, 192, 192);
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.arc(141, 141, 99, 0, Math.PI * 2);
  ctx.stroke();

  // Name (shrink to fit)
  let size = 40;
  ctx.fillStyle = "#FFFFFF";
  do {
    ctx.font = `bold ${size}px ${fontFamily}`;
    size -= 2;
  } while (ctx.measureText(o.displayName).width > 420 && size > 18);
  ctx.fillText(o.displayName, 275, 165);

  // Rank and level, right aligned
  ctx.textAlign = "right";
  ctx.font = `bold 52px ${fontFamily}`;
  ctx.fillStyle = accent;
  const levelText = String(o.level);
  ctx.fillText(levelText, W - 50, 95);
  const levelW = ctx.measureText(levelText).width;
  ctx.font = `24px ${fontFamily}`;
  ctx.fillText("LEVEL", W - 60 - levelW, 95);
  const levelLabelW = ctx.measureText("LEVEL").width;
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `bold 52px ${fontFamily}`;
  const rankText = `#${o.rank}`;
  ctx.fillText(rankText, W - 80 - levelW - levelLabelW, 95);
  const rankW = ctx.measureText(rankText).width;
  ctx.font = `24px ${fontFamily}`;
  ctx.fillText("RANK", W - 90 - levelW - levelLabelW - rankW, 95);

  // XP text
  ctx.font = `24px ${fontFamily}`;
  ctx.fillStyle = "#B9BBBE";
  ctx.fillText(`${compact(o.into)} / ${compact(o.needed)} XP`, W - 50, 165);
  ctx.textAlign = "left";

  // Progress bar
  const barX = 275;
  const barY = 190;
  const barW = W - barX - 50;
  const barH = 38;
  roundRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = "#484B4E";
  ctx.fill();
  const pct = Math.max(0, Math.min(1, o.needed > 0 ? o.into / o.needed : 0));
  if (pct > 0) {
    roundRect(ctx, barX, barY, Math.max(barH, barW * pct), barH, barH / 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  return canvas.encode("png");
}
```

Size the output: a 934×282 PNG is typically tens of KB, well under Discord's upload limit (raised to 20 MiB for bots on 2026-09-03 per [[Discord Bot Architecture and Scaling]]). Cache the avatar bytes per user for a few minutes; avatar CDN fetches are the slowest part.

---

## 8. Commands: /rank, /leaderboard, /levels

### src/commands/levels.ts
Type-checked 2026-12-01; not run against Discord.
```ts
import {
  ActionRowBuilder, AttachmentBuilder, ButtonBuilder, type ButtonInteraction, ButtonStyle,
  type ChatInputCommandInteraction, ContainerBuilder, InteractionContextType, MediaGalleryBuilder,
  MediaGalleryItemBuilder, MessageFlags, PermissionFlagsBits, SlashCommandBuilder, TextDisplayBuilder,
} from "discord.js";
import { pool } from "../db.js";
import { renderRankCard } from "../levels/rankcard.js";
import { getRank, invalidateSettings, leaderboard } from "../levels/service.js";

export const rankData = new SlashCommandBuilder()
  .setName("rank").setDescription("Show a rank card").setContexts(InteractionContextType.Guild)
  .addUserOption((o) => o.setName("user").setDescription("Whose rank"));

export const leaderboardData = new SlashCommandBuilder()
  .setName("leaderboard").setDescription("Top members").setContexts(InteractionContextType.Guild)
  .addStringOption((o) => o.setName("period").setDescription("All time or this week")
    .addChoices({ name: "All time", value: "all" }, { name: "This week", value: "week" }));

export const levelsAdminData = new SlashCommandBuilder()
  .setName("levels").setDescription("Configure levelling").setContexts(InteractionContextType.Guild)
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((s) => s.setName("reward").setDescription("Set a role reward for a level")
    .addIntegerOption((o) => o.setName("level").setDescription("Level").setRequired(true).setMinValue(1).setMaxValue(500))
    .addRoleOption((o) => o.setName("role").setDescription("Role to give (empty = remove the reward)")))
  .addSubcommand((s) => s.setName("multiplier").setDescription("XP multiplier for a role or channel (100 = normal, 0 = no XP)")
    .addMentionableOption((o) => o.setName("role").setDescription("Role"))
    .addChannelOption((o) => o.setName("channel").setDescription("Channel"))
    .addIntegerOption((o) => o.setName("percent").setDescription("e.g. 200 for 2x").setRequired(true).setMinValue(0).setMaxValue(500)))
  .addSubcommand((s) => s.setName("announce").setDescription("Where level-ups are announced")
    .addBooleanOption((o) => o.setName("enabled").setDescription("Announce at all?").setRequired(true))
    .addChannelOption((o) => o.setName("channel").setDescription("Fixed channel (empty = where they chatted)")))
  .addSubcommand((s) => s.setName("mode").setDescription("Keep all reward roles or only the highest")
    .addStringOption((o) => o.setName("mode").setDescription("Mode").setRequired(true)
      .addChoices({ name: "Stack (keep all)", value: "stack" }, { name: "Replace (highest only)", value: "replace" })));

async function avatarBytes(url: string): Promise<Buffer> {
  const res = await fetch(url, { signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`avatar ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function rank(i: ChatInputCommandInteraction<"cached">): Promise<void> {
  await i.deferReply(); // image rendering + avatar fetch can exceed 3 s
  const target = i.options.getMember("user") ?? i.member;
  const r = await getRank(i.guildId, target.id);
  const png = await renderRankCard({
    displayName: target.displayName,
    avatar: await avatarBytes(target.displayAvatarURL({ extension: "png", size: 256 })),
    level: r.level, rank: r.rank, into: r.into, needed: r.needed,
    accent: target.displayHexColor !== "#000000" ? target.displayHexColor : undefined,
  });
  const card = new ContainerBuilder()
    .addMediaGalleryComponents(new MediaGalleryBuilder().addItems(
      new MediaGalleryItemBuilder().setURL("attachment://rank.png").setDescription(
        `${target.displayName}: level ${r.level}, rank ${r.rank}, ${r.into} of ${r.needed} XP to next level`),
    ))
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `-# ${r.messages} messages · ${Math.round(r.voiceMinutes / 60)} h in voice · ${r.xp} XP total`));
  await i.editReply({
    components: [card],
    files: [new AttachmentBuilder(png, { name: "rank.png" })],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

async function boardCard(guildId: string, period: "all" | "week", page: number, ownerId: string) {
  const rows = await leaderboard(guildId, period, page);
  const medals = ["🥇", "🥈", "🥉"];
  const lines = rows.map((r, n) => {
    const pos = page * 10 + n + 1;
    return `${medals[pos - 1] ?? `\`#${pos}\``} <@${r.user_id}> · ${r.xp.toLocaleString("en")} XP`;
  });
  const nav = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId(`lb:${period}:${page - 1}:${ownerId}`).setLabel("◀").setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
    new ButtonBuilder().setCustomId(`lb:${period}:${page + 1}:${ownerId}`).setLabel("▶").setStyle(ButtonStyle.Secondary).setDisabled(rows.length < 10),
  );
  return new ContainerBuilder()
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `## ${period === "week" ? "This week" : "All time"} · page ${page + 1}\n${lines.join("\n") || "No one yet. Start chatting!"}`))
    .addActionRowComponents(nav);
}

export async function leaderboardCmd(i: ChatInputCommandInteraction<"cached">): Promise<void> {
  const period = (i.options.getString("period") ?? "all") as "all" | "week";
  await i.reply({
    components: [await boardCard(i.guildId, period, 0, i.user.id)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] }, // mentions render as names but ping nobody
  });
}

/** customId lb:<period>:<page>:<ownerId>. Only the person who ran the command can page; others get their own copy. */
export async function onLeaderboardButton(i: ButtonInteraction<"cached">): Promise<void> {
  const [, periodRaw, pageRaw, ownerId] = i.customId.split(":");
  const period = periodRaw === "week" ? "week" : "all";
  const page = Math.max(0, Number(pageRaw) || 0);
  const card = await boardCard(i.guildId, period, page, i.user.id);
  if (i.user.id === ownerId) await i.update({ components: [card] });
  else await i.reply({ components: [card], flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
}

export async function levelsAdmin(i: ChatInputCommandInteraction<"cached">): Promise<void> {
  if (!i.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
    await i.reply({ content: "You need Manage Server.", flags: MessageFlags.Ephemeral });
    return;
  }
  const sub = i.options.getSubcommand();
  const g = i.guildId;
  await pool.query("INSERT INTO lvl_settings (guild_id) VALUES ($1) ON CONFLICT DO NOTHING", [g]);
  if (sub === "reward") {
    const level = i.options.getInteger("level", true);
    const role = i.options.getRole("role");
    if (!role) {
      await pool.query("DELETE FROM lvl_rewards WHERE guild_id = $1 AND level = $2", [g, level]);
    } else {
      if (!role.editable || role.managed) {
        await i.reply({ content: "I can't give that role. Move my role above it (and don't use bot/booster roles).", flags: MessageFlags.Ephemeral });
        return;
      }
      await pool.query(
        `INSERT INTO lvl_rewards (guild_id, level, role_id) VALUES ($1, $2, $3)
         ON CONFLICT (guild_id, level) DO UPDATE SET role_id = $3`, [g, level, role.id]);
    }
  } else if (sub === "multiplier") {
    const role = i.options.getMentionable("role");
    const channel = i.options.getChannel("channel");
    const target = channel ? { id: channel.id, kind: "channel" } : role && "id" in role ? { id: role.id, kind: "role" } : null;
    if (!target) {
      await i.reply({ content: "Pick a role or a channel.", flags: MessageFlags.Ephemeral });
      return;
    }
    await pool.query(
      `INSERT INTO lvl_multipliers (guild_id, target_id, kind, pct) VALUES ($1, $2, $3, $4)
       ON CONFLICT (guild_id, target_id) DO UPDATE SET pct = $4, kind = $3`,
      [g, target.id, target.kind, i.options.getInteger("percent", true)]);
  } else if (sub === "announce") {
    await pool.query("UPDATE lvl_settings SET announce_enabled = $2, announce_channel = $3 WHERE guild_id = $1",
      [g, i.options.getBoolean("enabled", true), i.options.getChannel("channel")?.id ?? null]);
  } else if (sub === "mode") {
    await pool.query("UPDATE lvl_settings SET reward_mode = $2 WHERE guild_id = $1", [g, i.options.getString("mode", true)]);
  }
  invalidateSettings(g);
  await i.reply({ content: "Saved.", flags: MessageFlags.Ephemeral });
}
```

Wire-up: create the client with `intents: [Guilds, GuildMessages, GuildVoiceStates]`, call `client.on(Events.MessageCreate, (m) => void onMessage(m).catch(log))`, and `startVoiceTicker(client)` once `ClientReady` fires. Route buttons starting `lb:` to `onLeaderboardButton`.

The `multiplier` subcommand uses a mentionable option so one slot accepts a role; an admin could pick a user by mistake, which the `"id" in role` check treats as a role id that matches nothing. A cleaner design is two subcommands (`multiplier-role`, `multiplier-channel`).

---

## 9. Scaling ranks with Redis sorted sets

When `count(*) WHERE xp > mine` gets slow (very large guilds) or you run a **global** leaderboard across all servers, mirror XP into Redis. Postgres stays the source of truth; Redis can be rebuilt from it at any time.

### src/levels/redis-board.ts
Type-checked 2026-12-01 against ioredis 6.1.0; not run against a Redis server.
```ts
import { Redis } from "ioredis";
import { weekStart } from "./curve.js";

const redis = new Redis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379");
const allKey = (g: string) => `lvl:{${g}}:all`;           // {g} hash tag keeps a guild's keys on one Cluster slot
const weekKey = (g: string) => `lvl:{${g}}:w:${weekStart()}`;

/** Call after every successful Postgres XP write. */
export async function mirrorXp(guildId: string, gains: Array<[userId: string, xp: number]>): Promise<void> {
  if (!gains.length) return;
  const p = redis.pipeline();
  for (const [u, xp] of gains) {
    p.zincrby(allKey(guildId), xp, u);
    p.zincrby(weekKey(guildId), xp, u);
  }
  p.expire(weekKey(guildId), 60 * 60 * 24 * 21); // keep 3 weeks of weekly boards
  await p.exec();
}

export async function redisRank(guildId: string, userId: string): Promise<number | null> {
  const r = await redis.zrevrank(allKey(guildId), userId);
  return r === null ? null : r + 1;
}

export async function redisTop(guildId: string, page: number, perPage = 10, week = false): Promise<Array<{ userId: string; xp: number }>> {
  const flat = await redis.zrevrange(week ? weekKey(guildId) : allKey(guildId), page * perPage, page * perPage + perPage - 1, "WITHSCORES");
  const out: Array<{ userId: string; xp: number }> = [];
  for (let n = 0; n < flat.length; n += 2) out.push({ userId: flat[n]!, xp: Number(flat[n + 1]) });
  return out;
}

/** Rebuild one guild's all-time board from Postgres rows (run after restores or if Redis was flushed). */
export async function rebuild(guildId: string, rows: Array<{ user_id: string; xp: number }>): Promise<void> {
  const key = allKey(guildId);
  const tmp = `${key}:rebuild`;
  const p = redis.pipeline().del(tmp);
  for (let n = 0; n < rows.length; n += 1000) {
    const chunk = rows.slice(n, n + 1000).flatMap((r) => [r.xp, r.user_id] as [number, string]);
    p.zadd(tmp, ...chunk);
  }
  p.rename(tmp, key);
  await p.exec();
}
```

| Store | Rank lookup | Top-N | Good to |
|---|---|---|---|
| Postgres, index `(guild_id, xp DESC)` | `count(*)` over the rows above you: O(rank) | Index scan: fast | ~100k members per guild for rank; top-N any size |
| Postgres window function on a cached snapshot | Precomputed `rank` column refreshed every few minutes | Fast | Any size, ranks slightly stale |
| Redis sorted set | `ZREVRANK`: O(log n) | `ZREVRANGE`: O(log n + N) | Millions of members, global boards |

Ties: Redis orders equal scores by member string; Postgres by your `ORDER BY xp DESC, user_id`. Both are stable, but they differ, so don't mix them in one display.

---

## 10. Importing XP from another bot

Switching cost is the biggest blocker when a server moves bots; Arcane won many servers from MEE6 partly by offering import.

| Source | How | Notes |
|---|---|---|
| Admin CSV | Modal with a File Upload component (2025 modal components) or an attachment option on `/levels import` | Columns `user_id,xp`. Validate ids are snowflakes, XP non-negative, cap rows |
| Another bot's public web leaderboard | Some bots expose a JSON leaderboard their own site uses (for MEE6 this has historically been `mee6.xyz/api/plugins/levels/leaderboard/<guild_id>?page=N`) | **Unofficial and unverified**; may change or be blocked; respect the other service's terms; only import for the server whose admin asked |
| Same curve | If both bots use the MEE6 curve, import raw XP and levels match | Otherwise convert by level: take their level, set XP to `totalXpFor(level)` plus the proportional progress |

After import: recompute `level` for every row, then run a one-off reward sync job that applies role rewards in batches with delays (role edits are rate-limited per guild).

---

## 11. Anti-farming rules

| Farm | Rule |
|---|---|
| Spamming short messages | 60 s cooldown already caps XP to 1 message/min. With Message Content: ignore messages under 5 characters or identical to the user's previous message |
| Bot-command channels | Default the server's bot channels to multiplier 0 |
| AFK in voice alone | 2+ eligible humans required |
| Two alts muted in voice | Muted/deafened members are excluded, so muted alts don't count as "other humans" |
| Two alts unmuted in an empty channel | Optional: require one participant to have Speaking activity (needs voice receive, heavy) or require the channel to have 3+ members; or exclude members younger than N days |
| Macro typing | Daily XP cap per user (e.g. 1,500 message XP per day) with a counter in `lvl_weekly` style table per day |
| Abuse of multipliers | Cap total multiplier at 3×; log admin changes to multipliers |

---

## What great looks like
- [ ] XP and level are stored together; level-ups are reported exactly once even with retries.
- [ ] Cooldown is enforced in the database, not a `Map`.
- [ ] Voice XP needs 2+ unmuted, undeafened humans and excludes the AFK channel.
- [ ] Rank cards render in under ~300 ms after the avatar is cached, have alt text (media gallery description), and use a bundled font.
- [ ] Leaderboards never ping anyone (`allowedMentions: { parse: [] }`) and page without editing someone else's message.
- [ ] Role rewards check `role.editable` at configuration time and again when granting.
- [ ] Weekly board exists and resets automatically (new key per week, no cron delete needed).
- [ ] Admins can exclude channels and roles, set multipliers, choose stack/replace, and turn announcements off.
- [ ] Tests: curve round-trip, multiplier combine, reward plan, week boundary, two messages within the cooldown (see [[Testing Discord Bots]]).

---

## Worked example: levels for a 40,000-member creator community

1. **Setup:** MEE6 curve, message XP on, voice XP on (10/min), weekly board on. `#bot-commands` and `#memes` multiplier 0; `#creator-chat` 150%; Server Booster role 150%; product supporter role 120%.
2. **Rewards (stack mode):** level 5 "Regular" (image posting), level 15 "Veteran", level 30 "Legend" (custom colour), level 50 "Hall of Fame". Each reward role sits below the bot's role.
3. **Announcements:** fixed `#level-ups` channel, so chat isn't flooded.
4. **Weekly event:** each Monday a job posts last week's top 3 (`lvl_weekly` with last week's `week_start`) and gives a temporary "Weekly Top" role, removing it from last week's winners.
5. **Scale check:** 40k members, maybe 3k active; Postgres `count(*)` rank is fine. Redis is not needed.
6. **Measure:** share of messages from members level 5+ (core community health), weekly-board unique top-10 names (are newcomers winning?), and how often `/rank` is used.

## Second worked example: a global leaderboard for a quiz bot in 8,000 servers

A different kind of project: XP is earned by correct quiz answers, not chatting, and the board is global.

- XP lives in `lvl_members` with `guild_id = 'global'`, plus per-server rows so each server also has its own board.
- Each correct answer writes both rows in one statement and mirrors to Redis (`mirrorXp('global', ...)` and the guild key).
- `/rank global` uses `ZREVRANK` (millions of players would make `count(*)` slow); `/rank` in a server uses Postgres.
- A public web page shows the global top 100 from Redis (a growth loop like MEE6's web leaderboards) with an opt-out command that hides a user's name (store `hidden = true` and render "Anonymous").
- No voice XP, no multipliers; anti-cheat focuses on answer timing (sub-300 ms answers flagged) instead of spam.

---

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Requesting `MessageContent` just to count messages | Privileged intent review for nothing | `GuildMessages` only; content isn't needed to award XP |
| In-memory cooldown `Map` | Resets on restart; each shard has its own | Cooldown in the SQL upsert |
| Session-based voice timing (`join` → `leave` diff) | Lost on restart, rewards AFK and muted users | Minute ticker over cached voice states |
| `SELECT *` then sort in JS for the leaderboard | Loads every member every time | `ORDER BY xp DESC LIMIT` with an index |
| Level-up message `@`-mentions the reward role | Pings everyone who has that role | `allowedMentions: { users: [id] }` |
| Using the `canvas` npm package in Alpine Docker | Build failures (Cairo, pixman) | `@napi-rs/canvas` prebuilt binaries |
| No font bundled | Tofu boxes in production | `GlobalFonts.registerFromPath` with a shipped font |
| Rendering the card before `deferReply` | Interaction expires after 3 s | Defer first |
| Leaderboard buttons that `update` for anyone | Strangers flip your pages | Owner id in `customId`; others get an ephemeral copy |
| Recomputing level from XP on every read but never storing it | Can't detect "crossed a level" atomically | Store level; update with `WHERE level < $new` |

---

## FAQ

**Should XP be per server or global?** Per server for community levels (that's what roles reward). Global only for bots that are games or quizzes.

**What does MEE6 give per message?** 15–25 XP, once per minute, with the curve above (widely documented by MEE6 and reproduced by importers). If your numbers match, imported levels match.

**How do I reset weekly XP?** You don't: each week uses a new `week_start` value (and a new Redis key with an expiry). Old weeks remain for history or are deleted by a monthly cleanup.

**Can levels be bought?** Selling XP or levels removes the meaning of the role rewards and annoys communities. Sell card themes, extra reward slots or higher multiplier caps for the server, not XP for individuals.

**Does the voice ticker work with an HTTP-only bot?** No. Voice states arrive over the gateway; an HTTP interactions bot can still serve `/rank` but needs a gateway process for XP. See [[Discord Bot Architecture and Scaling]].

**discord.py version?** Same SQL. Message XP in `on_message`, voice ticker as a `tasks.loop(minutes=1)` reading `guild.voice_states` / `channel.members`, and Pillow for the rank card. Layout: [[Template - discord.py Bot]].

---

## Pitfalls

| Pitfall | Fix |
|---|---|
| Role reward fails silently | Check `role.editable` when configuring; log failures to the server's log channel |
| Reward role above the bot after someone reorders roles | Re-check at grant time (done via `editable`), and warn admins in `/levels` output |
| Replace mode removes a role an admin gave manually | Only remove roles that are configured rewards (the plan does this) |
| Announcement channel deleted | `channels.cache.get` returns undefined → skip; show a warning in config |
| `unnest` arrays of different length | Build both arrays in the same loop (as in the ticker) |
| Huge guild multiplier queries per member | Load multipliers once per tick per guild |
| `displayHexColor` is `#000000` for members without a coloured role | Fall back to the default accent |
| Avatar fetch hangs | `AbortSignal.timeout(5000)` and a default avatar fallback |

## Unverified / changes fast
- The MEE6 curve and 15–25 XP/min are widely documented but MEE6 could change them; check before claiming exact parity.
- The MEE6 public leaderboard JSON endpoint is unofficial: **unverified** and may be blocked.
- `@napi-rs/canvas` 1.2.1 and ioredis 6.1.0 were the npm `latest` tags on 2026-12-01; ioredis 6 is a new major, so check its changelog if upgrading from 5.x.
- Upload limit (20 MiB) per the 2026-09-03 changelog, as recorded in [[Discord Bot Architecture and Scaling]].

## Real-world references
- **MEE6:** popularised message XP, rank cards and web leaderboards; role rewards moved behind premium, which pushed many servers to alternatives.
- **Arcane:** free role rewards, XP import from MEE6 and others, voice XP, multipliers.
- **Amari:** weekly leaderboards, voice XP, level-based rewards.
- **Tatsu:** global profiles and per-server levels.
- **Lurkr:** free levelling (including role rewards) as a wedge to win servers from paywalled bots.
- Teardowns: [[Discord Bot Teardowns - What the Top Bots Do Right]].

## Sources
- npm registry (registry.npmjs.org) — discord.js 14.28.1, @napi-rs/canvas 1.2.1, ioredis 6.1.0, pg 8.23.1 as `latest`; checked 2026-12-01.
- discord.js 14.28.1 type definitions (`ContainerBuilder`, `MediaGalleryBuilder`, `InteractionContextType`) — confirmed by type-checking the code on 2026-12-01.
- Redis sorted set commands (redis.io/docs: ZINCRBY, ZREVRANK, ZREVRANGE) — standard, from memory.
- MEE6 levelling formula — community documentation and importer implementations (from memory, **unverified** against current MEE6).

## Related
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Economy, Shop and Minigames System Build]] · [[Discord Bot Features That Make a Great Bot]]
- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Architecture and Scaling]] · [[Testing Discord Bots]]
- [[Competition, Leaderboards and Social Comparison]] · [[Core Loops, Progression and Rewards]] · [[Global Leaderboards with OrderedDataStore]]
- [[App Types Playbook MOC]]
