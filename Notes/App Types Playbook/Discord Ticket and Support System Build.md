---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, discord, tickets, support, modmail, components-v2, postgres]
source: claude-chat
cssclasses: [sec-apptypes]
type: walkthrough
summary: "Production ticket system for discord.js 14.28: panels with categories, pre-ticket modal forms built from stored questions, private-thread or private-channel tickets (with the 50-channels-per-category overflow handled), numbered tickets, claim, add/remove members, close with reason, HTML transcripts (and why they need the Message Content intent), DM ratings, first-response and SLA stats, support hours, inactivity auto-close, blacklist, plus modmail and forum-based alternatives compared with Ticket Tool and Tickets."
use-when: ["building a support or ticket bot for a Discord server", "choosing between private threads, private channels, forum posts and modmail for tickets", "adding transcripts, claim, ratings or SLA stats to tickets", "fixing ticket bots that hit the 50-channel category limit or leak tickets to the wrong people"]
stack: [discordjs, typescript, nodejs, postgres, components-v2]
level: advanced
verified: 2026-12-01
---

# Discord Ticket and Support System Build

> [!summary] TL;DR
> - **Pick the container first:** **private threads** (cheap, no channel limit pressure, staff need *Manage Threads* on the parent to see them all), **private channels** (classic Ticket Tool look, but max **50 channels per category** and **500 per server**, so you need overflow categories), **forum posts** (public Q&A, not private support) or **modmail** (user DMs the bot; no server access needed).
> - **Forms before tickets:** a select menu of categories on a Components V2 panel, then a modal built from that category's stored questions (up to 5, each wrapped in a **Label**, the 2025 modal format). Answers become the first message, so staff never ask "what's your order ID?".
> - **State lives in Postgres:** ticket number per server (counter row), status with a partial unique index (one open ticket per user per category), claim with `UPDATE ... WHERE claimed_by IS NULL`, close with `UPDATE ... WHERE status = 'open'` so double clicks close once.
> - **Transcripts need message content.** Without the privileged Message Content intent, fetched messages have empty `content` (except messages that mention the bot and DMs). Either request the intent (with a clear privacy reason) or run tickets as modmail relays, where the bot already sees DM content.
> - **Measure support:** store `first_response_at` (first staff message), `closed_at` and a 1–5 rating; report median first response and average rating per week. That is what server owners pay for in premium ticket bots.

## Use this note when
- You're building a ticket/support system (for a game server, a product's support server, a commissions server, an appeals server).
- An existing ticket bot leaks tickets, hits channel limits, double-creates tickets or has no transcripts.

Read instead:
- The minimal "open/close ticket" feature inside a full community bot → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
- How Ticket Tool and Tickets (tickets.bot) design panels, forms and white-label → [[Discord Bot Teardowns - What the Top Bots Do Right]].
- Modal components (Label, selects in modals, file upload, radio/checkbox) → [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].
- Selling a premium ticket bot (white-label, transcripts retention as a premium feature) → [[Discord Bot Monetisation and Growth]].
- Support processes outside Discord (refund policy, macros, SLAs for a paid product) → [[Customer Support and Refunds Playbook]].

Part of [[App Types Playbook MOC]].

---

## 1. Choose the ticket container

| Container | How it works | Pros | Cons | Used by |
|---|---|---|---|---|
| **Private thread** in a support channel | `channel.threads.create({ type: PrivateThread, invitable: false })`, add the opener | No channel limits to fight; no permission overwrites; archived threads keep history; cheap | Staff need **Manage Threads** on the parent to see all private threads; thread UI on mobile is less obvious; active thread limits per server exist (**unverified** exact number) | Tickets (tickets.bot) offers thread mode; many modern bots default to it |
| **Private channel** per ticket | Create a text channel in a category with overwrites (deny @everyone, allow opener + staff role) | Familiar, very visible, per-ticket permissions, easy to move between categories | **50 channels per category, 500 per server**; every ticket edits the channel list for everyone with access; more rate-limited calls | Ticket Tool, most classic bots |
| **Forum post** | Post in a forum channel | Searchable public knowledge base; tags; good for "help" channels | Not private | Community help forums (programming servers) |
| **Modmail** (DM relay) | User DMs the bot; bot opens a staff thread; messages relayed both ways | Works for banned/locked-out users (appeals); user never sees staff names unless you choose; DM content is visible without the Message Content intent | Relaying is more code; DMs can be closed by the user; harder for users to share images in context | Modmail (open source), ban appeal bots |

Decision guide:

| If... | Use |
|---|---|
| General support in a community server | Private threads |
| You need per-ticket permission tweaks (add a partner team, hide from some staff) or customers expect "channel tickets" | Private channels with overflow categories |
| Users may be banned or not in the server (appeals, reports about staff) | Modmail |
| Questions whose answers help others | Forum channel, with a bot that tags and closes solved posts |

Both thread and channel modes are implemented below; switch per category.

---

## 2. Permissions and intents

| Need | Intent / permission | Notes |
|---|---|---|
| Panel, buttons, modals | `Guilds` | Interactions need no special intent |
| Thread mode | Create Private Threads, Send Messages in Threads, Manage Threads (to lock/archive and add members) on the parent channel | Staff role: **Manage Threads** on the parent channel so they see all private threads |
| Channel mode | Manage Channels on the ticket categories; the bot also needs every permission it grants in overwrites (Discord rejects overwrites granting perms the bot lacks) | Keep the bot's permissions scoped to the categories, not server-wide Administrator |
| First-response tracking, inactivity | `GuildMessages` (not privileged) | `messageCreate` arrives without content; author and channel are enough |
| Transcripts with text | `MessageContent` (privileged) | Without it, fetched messages have empty content except bot mentions; explain this in your privacy policy and verification form |
| Modmail | `DirectMessages` + `MessageContent` for the guild side, or relay only DM → thread (DM content is visible without the intent) | Staff replies come from a `/reply` command, not by typing in the thread, if you don't have Message Content |

---

## 3. Schema

Ran on PGlite (embedded Postgres) 2026-12-01 together with the service test in section 4.
```sql
-- sql/tickets.sql
CREATE TABLE IF NOT EXISTS tk_categories (
  id             SERIAL PRIMARY KEY,
  guild_id       TEXT NOT NULL,
  key            TEXT NOT NULL CHECK (key ~ '^[a-z0-9_-]{2,32}$'),
  label          TEXT NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  emoji          TEXT,
  mode           TEXT NOT NULL DEFAULT 'thread' CHECK (mode IN ('thread', 'channel')),
  parent_ids     TEXT[] NOT NULL,           -- thread mode: [support text channel]; channel mode: categories, overflow in order
  staff_role_id  TEXT NOT NULL,
  log_channel_id TEXT,
  questions      JSONB NOT NULL DEFAULT '[]', -- [{ "id": "order", "label": "Order ID", "style": "short", "required": true, "max": 100 }]
  max_open       INT NOT NULL DEFAULT 1 CHECK (max_open BETWEEN 1 AND 5),
  hours          JSONB,                     -- { "tz": "Europe/London", "days": [1,2,3,4,5], "open": "09:00", "close": "17:00" }
  UNIQUE (guild_id, key)
);

CREATE TABLE IF NOT EXISTS tk_counters (
  guild_id TEXT PRIMARY KEY,
  next     INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS tk_tickets (
  id                SERIAL PRIMARY KEY,
  guild_id          TEXT NOT NULL,
  number            INT NOT NULL,
  category_id       INT NOT NULL REFERENCES tk_categories (id) ON DELETE CASCADE,
  channel_id        TEXT UNIQUE,            -- thread or channel id (NULL until created)
  opener_id         TEXT NOT NULL,
  claimed_by        TEXT,
  status            TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  answers           JSONB NOT NULL DEFAULT '{}',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  first_response_at TIMESTAMPTZ,
  last_activity_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  warned_at         TIMESTAMPTZ,
  closed_at         TIMESTAMPTZ,
  closed_by         TEXT,
  close_reason      TEXT,
  rating            INT CHECK (rating BETWEEN 1 AND 5),
  UNIQUE (guild_id, number)
);
CREATE INDEX IF NOT EXISTS tk_open_idx ON tk_tickets (guild_id, opener_id, category_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS tk_activity_idx ON tk_tickets (last_activity_at) WHERE status = 'open';

CREATE TABLE IF NOT EXISTS tk_blacklist (
  guild_id TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  reason   TEXT NOT NULL DEFAULT '',
  added_by TEXT NOT NULL,
  PRIMARY KEY (guild_id, user_id)
);
```

`max_open` above 1 can't use a unique index, so the service counts open tickets under a per-user advisory lock instead (section 4).

---

## 4. Service layer

### src/db.ts
Same helper as in [[Discord Economy, Shop and Minigames System Build]], with the transaction wrapper.
```ts
import pg from "pg";

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (err) {
    await c.query("ROLLBACK");
    throw err;
  } finally {
    c.release();
  }
}
```

### src/tickets/hours.ts (pure)
Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, pg 8.23.1, discord-html-transcripts 3.3.0) and unit-checked for a London weekday/weekend case.
```ts
export interface Hours { tz: string; days: number[]; open: string; close: string } // days: 0 = Sunday ... 6 = Saturday

/** Is support open right now in the category's own time zone? Handles overnight windows (22:00-06:00). */
export function isOpen(h: Hours | null, now = new Date()): boolean {
  if (!h) return true;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: h.tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const mins = Number(get("hour")) * 60 + Number(get("minute"));
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const o = toMin(h.open);
  const c = toMin(h.close);
  if (!h.days.includes(day)) return false;
  return o <= c ? mins >= o && mins < c : mins >= o || mins < c;
}
```

### src/tickets/service.ts
Type-checked 2026-12-01 and integration-tested on PGlite through `pg`: numbers increase per server, a second ticket over `max_open` is refused, blacklisted users are refused, claim succeeds once, close succeeds once, staff first response is recorded once and the opener's own messages don't count.
```ts
import { pool, tx } from "../db.js";

export interface Question { id: string; label: string; style: "short" | "paragraph"; required: boolean; max: number }
export interface Category {
  id: number; guild_id: string; key: string; label: string; description: string; emoji: string | null;
  mode: "thread" | "channel"; parent_ids: string[]; staff_role_id: string; log_channel_id: string | null;
  questions: Question[]; max_open: number; hours: import("./hours.js").Hours | null;
}
export interface Ticket {
  id: number; guild_id: string; number: number; category_id: number; channel_id: string | null; opener_id: string;
  claimed_by: string | null; status: "open" | "closed"; answers: Record<string, string>; created_at: Date;
  first_response_at: Date | null; closed_at: Date | null; rating: number | null;
}

export class TicketError extends Error {}

export async function categoriesFor(guildId: string): Promise<Category[]> {
  return (await pool.query<Category>("SELECT * FROM tk_categories WHERE guild_id = $1 ORDER BY id", [guildId])).rows;
}

export async function categoryById(id: number): Promise<Category | undefined> {
  return (await pool.query<Category>("SELECT * FROM tk_categories WHERE id = $1", [id])).rows[0];
}

/**
 * Reserve a ticket row and number BEFORE creating the Discord channel/thread.
 * A transaction-scoped advisory lock per (guild, user) makes the open-count check race-free.
 */
export async function reserveTicket(cat: Category, openerId: string, answers: Record<string, string>): Promise<Ticket> {
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`tk:${cat.guild_id}:${openerId}`]);
    const bl = await c.query("SELECT 1 FROM tk_blacklist WHERE guild_id = $1 AND user_id = $2", [cat.guild_id, openerId]);
    if (bl.rowCount) throw new TicketError("You can't open tickets in this server.");
    const open = await c.query<{ n: number; channel_id: string | null }>(
      `SELECT count(*)::int AS n, max(channel_id) AS channel_id FROM tk_tickets
        WHERE guild_id = $1 AND opener_id = $2 AND category_id = $3 AND status = 'open'`,
      [cat.guild_id, openerId, cat.id],
    );
    if ((open.rows[0]?.n ?? 0) >= cat.max_open) {
      const where = open.rows[0]?.channel_id ? ` <#${open.rows[0].channel_id}>` : "";
      throw new TicketError(`You already have an open ${cat.label} ticket.${where}`);
    }
    const num = await c.query<{ n: number }>(
      `INSERT INTO tk_counters (guild_id, next) VALUES ($1, 2)
       ON CONFLICT (guild_id) DO UPDATE SET next = tk_counters.next + 1
       RETURNING next - 1 AS n`,
      [cat.guild_id],
    );
    const r = await c.query<Ticket>(
      `INSERT INTO tk_tickets (guild_id, number, category_id, opener_id, answers)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [cat.guild_id, num.rows[0]!.n, cat.id, openerId, JSON.stringify(answers)],
    );
    return r.rows[0]!;
  });
}

export async function attachChannel(ticketId: number, channelId: string): Promise<void> {
  await pool.query("UPDATE tk_tickets SET channel_id = $2 WHERE id = $1", [ticketId, channelId]);
}

/** Discord creation failed after reserving: drop the row so the user can try again. */
export async function abandonTicket(ticketId: number): Promise<void> {
  await pool.query("DELETE FROM tk_tickets WHERE id = $1 AND channel_id IS NULL", [ticketId]);
}

export async function ticketByChannel(channelId: string): Promise<Ticket | undefined> {
  return (await pool.query<Ticket>("SELECT * FROM tk_tickets WHERE channel_id = $1", [channelId])).rows[0];
}

export async function ticketById(id: number): Promise<Ticket | undefined> {
  return (await pool.query<Ticket>("SELECT * FROM tk_tickets WHERE id = $1", [id])).rows[0];
}

/** First click wins; returns null if someone already claimed it or it's closed. */
export async function claim(ticketId: number, staffId: string): Promise<Ticket | null> {
  const r = await pool.query<Ticket>(
    "UPDATE tk_tickets SET claimed_by = $2 WHERE id = $1 AND claimed_by IS NULL AND status = 'open' RETURNING *",
    [ticketId, staffId],
  );
  return r.rows[0] ?? null;
}

export async function close(ticketId: number, byId: string, reason: string | null): Promise<Ticket | null> {
  const r = await pool.query<Ticket>(
    `UPDATE tk_tickets SET status = 'closed', closed_at = now(), closed_by = $2, close_reason = $3
      WHERE id = $1 AND status = 'open' RETURNING *`,
    [ticketId, byId, reason],
  );
  return r.rows[0] ?? null;
}

export async function rate(ticketId: number, userId: string, stars: number): Promise<boolean> {
  const r = await pool.query(
    "UPDATE tk_tickets SET rating = $3 WHERE id = $1 AND opener_id = $2 AND status = 'closed' AND rating IS NULL",
    [ticketId, userId, stars],
  );
  return (r.rowCount ?? 0) > 0;
}

/** Called for every message in an open ticket. Staff messages set first_response_at once. */
export async function touch(channelId: string, authorId: string, isStaff: boolean): Promise<void> {
  await pool.query(
    `UPDATE tk_tickets SET last_activity_at = now(), warned_at = NULL,
            first_response_at = CASE WHEN $3 AND opener_id <> $2 AND first_response_at IS NULL THEN now() ELSE first_response_at END
      WHERE channel_id = $1 AND status = 'open'`,
    [channelId, authorId, isStaff],
  );
}

export async function openChannelIds(): Promise<string[]> {
  const r = await pool.query<{ channel_id: string }>("SELECT channel_id FROM tk_tickets WHERE status = 'open' AND channel_id IS NOT NULL");
  return r.rows.map((x) => x.channel_id);
}

export async function stats(guildId: string) {
  const r = await pool.query<{ open: number; closed_30d: number; median_first_min: number | null; avg_rating: number | null; rated: number }>(
    `SELECT
       count(*) FILTER (WHERE status = 'open')::int AS open,
       count(*) FILTER (WHERE status = 'closed' AND closed_at > now() - interval '30 days')::int AS closed_30d,
       (percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM first_response_at - created_at) / 60)
          FILTER (WHERE first_response_at IS NOT NULL AND created_at > now() - interval '30 days'))::float AS median_first_min,
       (avg(rating) FILTER (WHERE rating IS NOT NULL AND closed_at > now() - interval '30 days'))::float AS avg_rating,
       count(rating) FILTER (WHERE closed_at > now() - interval '30 days')::int AS rated
     FROM tk_tickets WHERE guild_id = $1`,
    [guildId],
  );
  return r.rows[0]!;
}
```

Why reserve the row before creating the thread or channel: the number and the "already open" check are decided once, in the database. If the Discord call fails, `abandonTicket` removes the reservation. The reverse order (create channel, then insert) is how bots end up with orphan channels after a crash.

---

## 5. Panel, form, open, claim, close, rate

### src/tickets/ui.ts
Type-checked 2026-12-01; not run against Discord.
```ts
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder, LabelBuilder, ModalBuilder, SeparatorBuilder,
  StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextDisplayBuilder, TextInputBuilder, TextInputStyle,
} from "discord.js";
import { isOpen } from "./hours.js";
import type { Category, Ticket } from "./service.js";

export function panelCard(title: string, body: string, cats: Category[]): ContainerBuilder {
  const select = new StringSelectMenuBuilder().setCustomId("tk:pick").setPlaceholder("Choose a topic…").addOptions(
    cats.slice(0, 25).map((c) => {
      const o = new StringSelectMenuOptionBuilder().setLabel(c.label).setValue(String(c.id))
        .setDescription((isOpen(c.hours) ? c.description : `Closed now · ${c.description}`).slice(0, 100) || "Open a ticket");
      if (c.emoji) o.setEmoji(c.emoji);
      return o;
    }),
  );
  return new ContainerBuilder()
    .setAccentColor(0x5865f2)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## ${title}\n${body}`))
    .addSeparatorComponents(new SeparatorBuilder())
    .addActionRowComponents(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select))
    .addTextDisplayComponents(new TextDisplayBuilder().setContent("-# Your ticket is private: only you and the support team can see it."));
}

/** Up to 5 questions per modal (Discord's modal component limit). Each input is wrapped in a Label. */
export function formModal(cat: Category): ModalBuilder {
  const modal = new ModalBuilder().setCustomId(`tk:form:${cat.id}`).setTitle(cat.label.slice(0, 45));
  const qs = cat.questions.length
    ? cat.questions.slice(0, 5)
    : [{ id: "issue", label: "How can we help?", style: "paragraph" as const, required: true, max: 1000 }];
  for (const q of qs) {
    modal.addLabelComponents(
      new LabelBuilder().setLabel(q.label.slice(0, 45)).setTextInputComponent(
        new TextInputBuilder().setCustomId(q.id)
          .setStyle(q.style === "paragraph" ? TextInputStyle.Paragraph : TextInputStyle.Short)
          .setRequired(q.required).setMaxLength(Math.min(q.max, 4000)),
      ),
    );
  }
  return modal;
}

export function ticketCard(t: Ticket, cat: Category): ContainerBuilder {
  const answers = Object.entries(t.answers)
    .map(([k, v]) => `**${cat.questions.find((q) => q.id === k)?.label ?? "Details"}**\n${v}`)
    .join("\n\n");
  const status = t.claimed_by ? `Claimed by <@${t.claimed_by}>` : "Waiting for staff";
  return new ContainerBuilder()
    .setAccentColor(t.claimed_by ? 0x57f287 : 0xfee75c)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `## Ticket #${t.number} · ${cat.label}\nOpened by <@${t.opener_id}> <t:${Math.floor(t.created_at.getTime() / 1000)}:R>`))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(answers.slice(0, 3800) || "_No details given._"))
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# ${status}`))
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`tk:claim:${t.id}`).setLabel("Claim").setStyle(ButtonStyle.Success).setDisabled(Boolean(t.claimed_by)),
        new ButtonBuilder().setCustomId(`tk:close:${t.id}`).setLabel("Close").setStyle(ButtonStyle.Danger),
      ),
    );
}

export function closeModal(ticketId: number): ModalBuilder {
  return new ModalBuilder().setCustomId(`tk:closed:${ticketId}`).setTitle("Close ticket").addLabelComponents(
    new LabelBuilder().setLabel("Reason (optional, shown to the user)").setTextInputComponent(
      new TextInputBuilder().setCustomId("reason").setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(500),
    ),
  );
}

export function ratingRow(ticketId: number): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    [1, 2, 3, 4, 5].map((n) =>
      new ButtonBuilder().setCustomId(`tk:rate:${ticketId}:${n}`).setLabel("★".repeat(n)).setStyle(ButtonStyle.Secondary)),
  );
}
```

### src/tickets/handlers.ts
Type-checked 2026-12-01; not run against Discord.
```ts
import {
  type ButtonInteraction, ChannelType, ContainerBuilder, type Guild, type GuildMember, type GuildTextBasedChannel,
  MessageFlags, type ModalSubmitInteraction, OverwriteType, PermissionFlagsBits,
  type StringSelectMenuInteraction, TextDisplayBuilder, ThreadAutoArchiveDuration,
} from "discord.js";
import { createTranscript, ExportReturnType } from "discord-html-transcripts";
import { isOpen } from "./hours.js";
import {
  abandonTicket, attachChannel, type Category, categoryById, claim, close, rate, reserveTicket, type Ticket, ticketById,
  TicketError,
} from "./service.js";
import { closeModal, formModal, ratingRow, ticketCard } from "./ui.js";

const EPH = MessageFlags.Ephemeral;
const note = (text: string) =>
  ({ components: [new ContainerBuilder().addTextDisplayComponents(new TextDisplayBuilder().setContent(text))],
     flags: MessageFlags.IsComponentsV2 | EPH, allowedMentions: { parse: [] as never[] } });

const isStaff = (m: GuildMember, cat: Category) =>
  m.roles.cache.has(cat.staff_role_id) || m.permissions.has(PermissionFlagsBits.ManageGuild);

/** Select on the panel -> show the category's form (a modal must be the first response: no defer). */
export async function onPick(i: StringSelectMenuInteraction<"cached">): Promise<void> {
  const cat = await categoryById(Number(i.values[0]));
  if (!cat || cat.guild_id !== i.guildId) { await i.reply(note("That topic no longer exists.")); return; }
  if (!isOpen(cat.hours)) {
    await i.reply(note(`**${cat.label}** support is closed right now (${cat.hours?.open}–${cat.hours?.close} ${cat.hours?.tz}). You can still open a ticket; replies may be slower.`));
    // Fall through would need a second response; offer the form via a follow-up button in real use.
    return;
  }
  await i.showModal(formModal(cat));
}

async function createContainer(guild: Guild, cat: Category, t: Ticket, opener: GuildMember): Promise<GuildTextBasedChannel> {
  const name = `${String(t.number).padStart(4, "0")}-${opener.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 90);
  if (cat.mode === "thread") {
    const parent = await guild.channels.fetch(cat.parent_ids[0]!);
    if (!parent || parent.type !== ChannelType.GuildText) throw new TicketError("Ticket channel is misconfigured.");
    const thread = await parent.threads.create({
      name, type: ChannelType.PrivateThread, invitable: false,
      autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek, reason: `Ticket #${t.number}`,
    });
    await thread.members.add(opener.id);
    return thread;
  }
  // Channel mode: first category with room (Discord allows 50 channels per category).
  let parentId: string | null = null;
  for (const id of cat.parent_ids) {
    const p = guild.channels.cache.get(id);
    if (p?.type === ChannelType.GuildCategory && p.children.cache.size < 50) { parentId = id; break; }
  }
  if (!parentId) throw new TicketError("All ticket categories are full. Staff have been told.");
  const me = guild.members.me!;
  return guild.channels.create({
    name, type: ChannelType.GuildText, parent: parentId, reason: `Ticket #${t.number}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: opener.id, type: OverwriteType.Member,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] },
      { id: cat.staff_role_id, type: OverwriteType.Role,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] },
      { id: me.id, type: OverwriteType.Member,
        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels] },
    ],
  });
}

/** Modal submitted -> reserve row -> create container -> post card -> alert staff. */
export async function onForm(i: ModalSubmitInteraction<"cached">, catId: number): Promise<void> {
  await i.deferReply({ flags: EPH });
  const cat = await categoryById(catId);
  if (!cat || cat.guild_id !== i.guildId) { await i.editReply("That topic no longer exists."); return; }
  const answers: Record<string, string> = {};
  const ids = cat.questions.length ? cat.questions.map((q) => q.id) : ["issue"];
  for (const id of ids) {
    const v = i.fields.getTextInputValue(id)?.trim();
    if (v) answers[id] = v;
  }
  let t: Ticket;
  try {
    t = await reserveTicket(cat, i.user.id, answers);
  } catch (err) {
    if (err instanceof TicketError) { await i.editReply(err.message); return; }
    throw err;
  }
  let ch: GuildTextBasedChannel;
  try {
    ch = await createContainer(i.guild, cat, t, i.member);
  } catch (err) {
    await abandonTicket(t.id);
    await i.editReply(err instanceof TicketError ? err.message : "I couldn't create your ticket (missing permissions?).");
    throw err;
  }
  await attachChannel(t.id, ch.id);
  await ch.send({
    components: [ticketCard({ ...t, channel_id: ch.id }, cat)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { users: [i.user.id] },
  });
  if (cat.log_channel_id) {
    const log = i.guild.channels.cache.get(cat.log_channel_id);
    if (log?.isTextBased()) {
      await log.send({
        content: `<@&${cat.staff_role_id}> New **${cat.label}** ticket #${t.number} from <@${i.user.id}>: ${ch.url}`,
        allowedMentions: { roles: [cat.staff_role_id] },
      }).catch(() => undefined);
    }
  }
  await i.editReply(`Ticket created: ${ch.url}`);
}

export async function onClaim(i: ButtonInteraction<"cached">, ticketId: number): Promise<void> {
  const t0 = await ticketById(ticketId);
  const cat = t0 && (await categoryById(t0.category_id));
  if (!t0 || !cat) { await i.reply(note("Ticket not found.")); return; }
  if (!isStaff(i.member, cat)) { await i.reply(note("Only staff can claim tickets.")); return; }
  const t = await claim(ticketId, i.user.id);
  if (!t) { await i.reply(note("Already claimed or closed.")); return; }
  await i.update({ components: [ticketCard(t, cat)] });
}

/** Close button -> reason modal (opener or staff). */
export async function onCloseButton(i: ButtonInteraction<"cached">, ticketId: number): Promise<void> {
  const t = await ticketById(ticketId);
  const cat = t && (await categoryById(t.category_id));
  if (!t || !cat || t.status !== "open") { await i.reply(note("This ticket is already closed.")); return; }
  if (t.opener_id !== i.user.id && !isStaff(i.member, cat)) { await i.reply(note("Only the opener or staff can close this.")); return; }
  await i.showModal(closeModal(ticketId));
}

export async function onCloseSubmit(i: ModalSubmitInteraction<"cached">, ticketId: number): Promise<void> {
  await i.deferReply();
  const reason = i.fields.getTextInputValue("reason")?.trim() || null;
  const t = await close(ticketId, i.user.id, reason);
  if (!t) { await i.editReply("Already closed."); return; }
  const cat = await categoryById(t.category_id);
  const ch = i.channel;
  await i.editReply(`Ticket closed by <@${i.user.id}>${reason ? `: ${reason}` : ""}.`);

  // Transcript (text is empty for other users' messages unless the bot has the Message Content intent).
  if (ch && cat?.log_channel_id) {
    // discord-html-transcripts is CommonJS, so its discord.js types are the CJS copy while an ESM project sees
    // the .d.mts copy: TypeScript calls them "two different types with this name". The cast bridges the copies.
    const transcript = await createTranscript(ch as unknown as Parameters<typeof createTranscript>[0], {
      limit: -1, returnType: ExportReturnType.Attachment, filename: `ticket-${t.number}.html`,
      saveImages: false, poweredBy: false,
    }).catch(() => null);
    const log = i.guild.channels.cache.get(cat.log_channel_id);
    if (log?.isTextBased()) {
      const mins = t.first_response_at ? Math.round((t.first_response_at.getTime() - t.created_at.getTime()) / 60000) : null;
      await log.send({
        content: [
          `**Ticket #${t.number}** (${cat.label}) closed by <@${i.user.id}>`,
          `Opener <@${t.opener_id}> · claimed by ${t.claimed_by ? `<@${t.claimed_by}>` : "nobody"} · first response ${mins === null ? "none" : `${mins} min`}`,
          reason ? `Reason: ${reason}` : "",
        ].filter(Boolean).join("\n"),
        files: transcript ? [transcript] : [],
        allowedMentions: { parse: [] },
      }).catch(() => undefined);
    }
  }

  // Ask the opener for a rating by DM (they may have DMs closed: ignore failures).
  const opener = await i.client.users.fetch(t.opener_id).catch(() => null);
  await opener?.send({
    content: `Your ticket #${t.number} in **${i.guild.name}** was closed${reason ? `: ${reason}` : ""}. How did we do?`,
    components: [ratingRow(t.id)],
  }).catch(() => undefined);

  // Thread: lock + archive (keeps history). Channel: delete after a short delay.
  if (ch?.isThread()) {
    await ch.setLocked(true).catch(() => undefined);
    await ch.setArchived(true).catch(() => undefined);
  } else if (ch && "delete" in ch) {
    setTimeout(() => void ch.delete(`Ticket #${t.number} closed`).catch(() => undefined), 10_000);
  }
}

/** DM rating buttons: tk:rate:<ticketId>:<stars>. Works in DMs, so no cached guild. */
export async function onRate(i: ButtonInteraction, ticketId: number, stars: number): Promise<void> {
  const ok = await rate(ticketId, i.user.id, Math.min(5, Math.max(1, stars)));
  await i.update({ content: ok ? `Thanks! You rated ${"★".repeat(stars)}.` : "Already rated.", components: [] });
}
```

### Router glue

| customId | Handler |
|---|---|
| `tk:pick` (select) | `onPick` |
| `tk:form:<catId>` (modal) | `onForm` |
| `tk:claim:<ticketId>` | `onClaim` |
| `tk:close:<ticketId>` | `onCloseButton` |
| `tk:closed:<ticketId>` (modal) | `onCloseSubmit` |
| `tk:rate:<ticketId>:<n>` | `onRate` (not `"cached"`: it arrives in DMs) |

Every id the bot needs after a restart is in the `customId`, and every check re-reads the database, so panels and buttons keep working across restarts and shards (no in-memory collectors).

The closed-hours branch in `onPick` only informs. A friendlier version replies with an ephemeral message containing an "Open anyway" button (`tk:force:<catId>`) whose handler calls `showModal(formModal(cat))`, since a modal must be the first response to an interaction.

---

## 6. Admin commands, staff commands and jobs

Not run — check before use (outline with the key calls; adapt to your command registry).

| Command | Does | Key code |
|---|---|---|
| `/ticket-admin category add` | Create a category: key, label, mode, parent channel/categories, staff role, log channel | `INSERT INTO tk_categories ...`; validate the bot can create threads in / manage the parent |
| `/ticket-admin category questions` | Edit up to 5 questions | Modal with 5 Labels; store as JSON. Keep ids stable so old answers still map |
| `/ticket-admin panel` | Post the panel in a channel | `channel.send({ components: [panelCard(...)], flags: IsComponentsV2 })` |
| `/ticket-admin hours` | Support hours per category | Validate the IANA zone with `Intl.supportedValuesOf("timeZone")` |
| `/ticket-admin blacklist add/remove` | Block abusers | `tk_blacklist` |
| `/ticket-admin stats` | Open count, 30-day closed, median first response, average rating | `stats()` in the service |
| `/ticket add @user` / `remove` | Add a member (thread: `thread.members.add`; channel: `permissionOverwrites.edit(user, { ViewChannel: true, ... })`) | Staff only; log it in the ticket |
| `/ticket rename` | Rename to reflect the issue | Thread/channel `setName`; channel renames are heavily rate-limited (2 per 10 minutes per channel, widely reported, **unverified** exact) |
| `/ticket transfer` | Move to another category | Update `category_id`; channel mode: `setParent` + re-sync overwrites; thread mode: create new thread and link (threads can't move) |

Jobs (one process only, or a queue):
- **Activity tracker:** on `messageCreate` in a channel in the `openChannelIds()` set (refresh the set every minute), call `touch(channelId, authorId, isStaff)`. No content needed.
- **Inactivity auto-close:** every 10 minutes, find open tickets with `last_activity_at < now() - interval '48 hours' AND warned_at IS NULL`, post "This ticket will close in 24 h if there's no reply" and set `warned_at`; close those warned more than 24 h ago with no activity since (`touch` clears `warned_at`).
- **Category overflow alert:** if every channel-mode category is 45+/50, alert staff before tickets start failing.

---

## 7. Transcripts and privacy

| Question | Answer |
|---|---|
| Why are transcript messages blank? | Without the **Message Content** privileged intent, message `content`, embeds, attachments and components of other users' messages are empty in both gateway events and REST fetches, except messages that mention the bot and DMs. Request the intent (under 100 servers it's a toggle; beyond that it needs approval, and the 10,000-user review applies, see [[Discord Bots Build Guide]]) |
| HTML or text? | HTML (discord-html-transcripts renders Discord-like markup, avatars, embeds) is what staff and users expect. Store the file in the log channel or in object storage with an expiry. Components V2 rendering in transcripts may be incomplete (**unverified** for 3.3.0) |
| Images | `saveImages: true` embeds images as base64 so the transcript survives deleted CDN links, but files get big; keep it off unless needed, and Discord attachment URLs now expire (signed CDN URLs since 2024), so links in old transcripts stop working |
| Retention | Tickets contain personal data (emails, order numbers, sometimes payment disputes). State retention (for example 90 days) in your privacy policy, delete transcripts after it, honour deletion requests. UK GDPR / EU GDPR / CCPA comparison: [[Discord Bot Security, Permissions and Abuse Prevention]] and [[GDPR and Data Protection for Small Apps]] |
| Sending transcripts to users | Only the ticket's own transcript, only to the opener, never to users added later without consent if it contains others' data |
| Sensitive data in tickets | Tell users in the form "Never share passwords or full card numbers". Add a regex warning for card-number-like strings and remind staff not to ask for them |

---

## 8. Modmail variant (DM relay)

For appeals and reports where the user can't or shouldn't be in the server.

1. User DMs the bot. Without a guild context, ask which server (select of mutual servers that have modmail on).
2. Bot creates a private thread in the staff server's `#modmail` (`thread name = user id`) and posts the user's message as a card with their account age and past ticket count.
3. **User → staff:** each DM is relayed into the thread (DM content is visible without the Message Content intent).
4. **Staff → user:** `/reply text:` (or a modal) inside the thread. The bot DMs the user as the server ("Staff: ..."), optionally anonymous. Typing directly in the thread would need the Message Content intent to relay.
5. `/close` sends the user a closing message and archives the thread.
6. Abuse controls: per-user rate limit on DMs (e.g. 5 per minute), blacklist, attachment size and type checks, never relay `@everyone`.

DM interactions: register commands with `contexts: [BotDM]` if users should start modmail with a command; see [[Discord Activities, User Apps and the Embedded App SDK]] for install contexts.

---

## What great looks like
- [ ] One open ticket per user per category, enforced in the database with a lock, not a `Map`.
- [ ] Numbers are sequential per server and never reused.
- [ ] Pre-ticket form answers appear as the first message in a readable card.
- [ ] Staff are alerted in a staff channel with a jump link; users never see staff-only alerts.
- [ ] Claim and close are idempotent; close asks for a reason.
- [ ] Transcripts work (intent requested and justified) or the bot is honest that they contain only bot messages.
- [ ] Inactive tickets warn, then close; reopened activity cancels the warning.
- [ ] Channel mode handles the 50-per-category limit with overflow categories and an alert at 45.
- [ ] `/ticket-admin stats` shows median first response and average rating for the last 30 days.
- [ ] Privacy: retention stated, transcripts deleted on schedule, no passwords/cards requested.

---

## Worked example: support for a game server network (12 staff, ~80 tickets a day)

- **Categories:** "Ban appeal" (modmail, because banned users can't see the server), "Purchase issue" (private channel mode, questions: in-game name, transaction ID, what happened), "Bug report" (thread mode, questions: game mode, steps, expected vs actual), "Report a player" (thread mode, includes a File Upload modal component for screenshots where supported).
- **Staff routing:** each category has its own staff role; "Purchase issue" only goes to the store team.
- **Hours:** purchase support 10:00–22:00 Europe/London; outside hours the panel shows "Closed now" and users see expected response time.
- **SLA:** target median first response under 30 minutes for purchases. The weekly stats post in `#staff-stats` shows median first response per category and ratings; tickets with rating ≤ 2 get reviewed.
- **Overflow:** channel mode uses three categories ("Purchases 1–3"); the alert fires at 45 to add another.
- **Transcripts:** Message Content intent requested with the reason "ticket transcripts for purchase disputes"; transcripts kept 180 days because payment disputes can arrive late (state this in the privacy policy).

## Second worked example: commissions intake for an artist's server

A very different use: tickets are a sales pipeline, not support.

- One category "Commission request" (thread mode) with questions: type (select inside the modal: icon / half body / full body), references link, budget, deadline, usage (personal/commercial).
- Claim = the artist accepts the job; the card turns green with "Accepted by".
- Extra buttons on the card: "Quote sent", "Paid", "Delivered" (staff only) update a `stage` column; `/ticket-admin stats` becomes "requests this month, acceptance rate, average time to delivery".
- `max_open = 2` per user; blacklist for no-shows.
- Payment happens outside Discord (a payment link); the bot never handles card details ([[Payments Backend Deep Dive - Stripe Paddle and Polar]]).

---

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Creating the channel first, then the DB row | Crashes leave orphan channels; double-submits create two | Reserve the row (with lock) first, then create, then attach |
| `deferReply()` before `showModal()` | Modals must be the first response; it throws | Show the modal directly |
| Text inputs inside Action Rows in modals | Deprecated format | Wrap inputs in `LabelBuilder` |
| Assuming transcripts include text without Message Content | Blank transcripts | Request the intent or say clearly what's captured |
| Collectors (`awaitMessageComponent`) for ticket buttons | Dead after restart | Static customIds routed by prefix |
| Granting Administrator to the bot to "make overwrites work" | Huge blast radius | Grant Manage Channels on ticket categories only; give the bot every permission it puts in overwrites |
| Private threads without Manage Threads for staff | Staff can't see tickets they weren't added to | Give the staff role Manage Threads on the parent channel |
| Ignoring the 50-per-category limit | Ticket creation fails on busy days | Overflow categories |
| Renaming the channel on every status change | Channel rename rate limit | Show status in the card, not the name |
| Pinging the staff role inside a private thread | Only thread members get notified | Alert in a staff channel with a jump link |

---

## FAQ

**Threads or channels?** Threads, unless customers expect channels or you need per-ticket permission edits. Threads avoid the channel limits and permission overwrite bugs.

**Can users open tickets from a slash command instead of a panel?** Yes: `/ticket open` with a `topic` option (autocomplete from categories) then `showModal`. Panels are more discoverable; offer both.

**How do I let a user upload screenshots in the form?** Modals support a File Upload component (added 2025). discord.js exposes it as `FileUploadBuilder` in recent 14.x releases (**unverified** name in 14.28; check the typings). Alternatively let users drop images in the ticket after it opens.

**How do I stop ticket spam?** One open ticket per category, blacklist, a per-user cooldown on opening (e.g. 5 minutes after closing), and member-age checks for new joins.

**Can I reopen a closed ticket?** Thread mode: unarchive and unlock, set status back to open (add a `/ticket reopen` that checks the ticket was closed less than N days ago). Channel mode: you deleted the channel, so open a new ticket linking the old number.

**discord.py?** Same schema and flow. `discord.ui.Modal` with `discord.ui.Label` (2.6+), `TextChannel.create_thread(type=ChannelType.private_thread, invitable=False)`, persistent views with `timeout=None` and fixed `custom_id`s registered in `setup_hook`. Layout: [[Template - discord.py Bot]].

---

## Pitfalls

| Pitfall | Fix |
|---|---|
| Thread auto-archives after 1 week of silence and staff think it vanished | Auto-close earlier (48 h + 24 h warning) so archive = closed |
| Opener leaves the server | Ticket stays; thread mode keeps them as a thread member only while in the server; close as "user left" via `GuildMemberRemove` if you have the members intent |
| Log channel missing | Skip with a warning; show misconfiguration in `/ticket-admin stats` |
| DM rating fails | Users with DMs closed: ignore; optionally post the rating buttons in the thread before archiving |
| Two staff click Claim together | `UPDATE ... WHERE claimed_by IS NULL` gives it to one; the other sees "Already claimed" |
| Ticket number gaps after abandoned reservations | Acceptable (numbers are ids, not counts); or allocate the number only after creation succeeds |
| Huge transcripts | `limit: -1` fetches everything; cap at a few thousand messages for long-lived tickets |
| Porting this to Python (discord.py 2.7.1) | The 2025 modal format works there too: `ui.Label(text=..., component=ui.TextInput(...))` added to a `ui.Modal`; persistent selects and buttons via `ui.DynamicItem` with a fixed `custom_id` template. A Python version with private-thread tickets, transcripts and ratings ran on a live server on 2026-12-02 |
| TS2345 "Two different types with this name exist" when passing a channel to `createTranscript` in an ESM project | The library is CommonJS and resolves discord.js's CJS typings; cast as shown in `onCloseSubmit` (found by the 2026-12-01 type-check) |

## Unverified / changes fast
- Active thread limit per server and channel rename rate limits: widely reported numbers, **unverified** in current docs.
- discord-html-transcripts 3.3.0 support for Components V2 messages: **unverified**.
- File Upload modal component builder name in discord.js 14.28: **unverified**.
- Message Content intent rules (100 servers, verification, the 10,000-user review from 2026-06-10) follow [[Discord Bots Build Guide]]; re-check Discord's current wording.

## Real-world references
- **Ticket Tool:** panel with buttons, private channels, transcripts, claim, multi-panel; the "standard" users expect.
- **Tickets (tickets.bot):** forms, thread mode, support hours, feedback ratings, white-label premium; open-source history.
- **Helper.gg / Ticket King-style bots:** SLA dashboards and staff stats as premium.
- **Modmail (open source):** DM relay with logs, the model for appeals.
- Teardowns of Ticket Tool and Tickets: [[Discord Bot Teardowns - What the Top Bots Do Right]].

## Sources
- npm registry — discord.js 14.28.1, discord-html-transcripts 3.3.0 (peer `discord.js ^14 || ^15`), pg 8.23.1; checked 2026-12-01.
- discord-html-transcripts 3.3.0 typings (`createTranscript`, `ExportReturnType`, `limit`, `saveImages`, `poweredBy`) — confirmed by type-checking on 2026-12-01.
- Discord developer docs: channel limits (50 per category, 500 per guild), private threads and Manage Threads visibility, Message Content intent behaviour — from the vault's checked Discord notes and memory; re-check the docs for exact wording.
- Modal Label component and deprecation of Action Rows with Text Inputs (changelog 2025-08-25), recorded in [[Discord Bot Architecture and Scaling]].

## Related
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Teardowns - What the Top Bots Do Right]]
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Bot Monetisation and Growth]] · [[Testing Discord Bots]]
- [[Customer Support and Refunds Playbook]] · [[GDPR and Data Protection for Small Apps]] · [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]]
- [[App Types Playbook MOC]]
