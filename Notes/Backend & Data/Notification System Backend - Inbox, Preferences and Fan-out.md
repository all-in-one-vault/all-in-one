---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, notifications, push, email, inbox, preferences, queues]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Design the notification backend behind an app: event → workflow → recipients → channels pipeline, Postgres schema for an in-app inbox, deliveries, devices and per-category preferences, idempotent fan-out jobs, collapse keys, digests and batching, quiet hours in the user's time zone, unread counts over SSE, unsubscribe and consent rules (UK/EU/US), and build-vs-buy against Novu, Knock, Courier, OneSignal and FCM/APNs/Web Push."
use-when: ["adding notifications (in-app, push, email, Discord or Slack) to an app", "building an in-app notification inbox with unread counts", "letting users choose which notifications they get on which channel", "batching noisy events into digests", "sending one announcement to many thousands of users without duplicates", "deciding whether to use Novu, Knock or Courier or build it"]
stack: [postgres, typescript, node, python, csharp, fcm, apns, web-push, sse, novu, knock]
level: intermediate
verified: 2026-12-01
---

# Notification System Backend - Inbox, Preferences and Fan-out

> [!summary] TL;DR
> - Model notifications as a pipeline: **domain event → workflow (who, which category) → one notification per recipient → one delivery per channel**, each step an idempotent job keyed by stable ids. Never send directly from a request handler.
> - **The in-app inbox is the source of truth** (a `notifications` row per recipient); push, email, Discord and Slack are *deliveries* of it, gated by **preferences** (category × channel) and **quiet hours** in the user's time zone.
> - Prevent spam with **collapse keys** (one "5 new comments on X" instead of five), **digests** (hourly/daily batching), per-user rate limits, and "already read in-app? skip the email".
> - **Transactional** notifications (password reset, receipt, security alert) are always sent and not unsubscribable; **product and marketing** notifications need opt-out (one-click unsubscribe for bulk email) and, for marketing email/SMS, prior consent in the UK/EU.
> - **Build** when you need in-app + email + push for one product and have Postgres and a job queue; **buy** (Novu, Knock, Courier, SuprSend) when you need many channels, a hosted inbox UI component, workflow editing by non-developers, or fast multi-product rollout. Novu's free tier covers 10k events/month (check).

## Use this note when
- A product needs "notify the user when X happens" across more than one channel.
- Building a bell icon with unread count and a notification list.
- Users complain about too many emails/pushes, or notifications arrive twice.
- Sending an announcement to every user or every member of a big org.
- Wrong note? Push mechanics on the device (tokens, Expo, APNs/FCM setup, deep links): [[Push Notifications and Deep Links]]. Web Push subscriptions in the browser: [[PWAs and Installable Web Apps]]. Email sending, deliverability, SPF/DKIM/DMARC: [[Transactional Email for Apps]]. Job queues: [[Background Jobs and Queues]]. Realtime transport: [[API Styles and Realtime]]. Retention strategy for push: [[Retention Onboarding and Push]]. Desktop toasts: [[Notifications Settings Logging and System Integration]].

## Vocabulary

| Term | Meaning |
|---|---|
| **Event** | Something happened in the domain: `comment.created`, `invoice.paid`, `licence.expiring` |
| **Workflow** | Rules that turn an event into notifications: recipients, category, template, channels, delays, digest |
| **Category** | User-facing grouping for preferences: "Mentions", "Comments on my posts", "Billing", "Product updates", "Security" |
| **Notification** | One per recipient per event (or per collapsed group); lives in the inbox |
| **Delivery** | One attempt to send a notification over a channel (push, email, Discord DM, Slack, SMS, webhook) |
| **Collapse key** | Groups related notifications so the newest replaces older ones (`thread:123`) |
| **Digest** | Batches many notifications into one periodic message |
| **Seen / read / archived** | Seen = inbox opened (badge clears); read = this item opened; archived = dismissed |

## Architecture

```text
 app code ──(same tx)──► outbox: event row
                              │
                              ▼
                 job: route_event(event_id)                  ◄─ idempotent on event_id
                 • resolve recipients (exclude actor, check access)
                 • category + collapse key
                 • upsert notifications (one per recipient)
                              │
             ┌────────────────┼─────────────────────────────┐
             ▼                ▼                             ▼
  in-app: SSE/WebSocket   job: plan_deliveries(notif_id)    unread counter
  "new notification"      • preferences(category, channel)
                          • quiet hours / digest window
                          • channel availability (device tokens, verified email)
                              │
         ┌──────────┬─────────┼──────────┬──────────┐
         ▼          ▼         ▼          ▼          ▼
       push       email    Discord     Slack     webhook      ◄─ one delivery row each, idempotent
     (FCM/APNs/  (provider)  (DM/       (OAuth   (signed)
      Web Push)              channel)   app)
                              │
                              ▼
               provider callbacks: delivered/bounced/invalid token → update deliveries, prune devices
```

Principles:
1. **Transactional outbox** for events: the event is written in the same transaction as the domain change, so a rollback never notifies and a crash never loses one. See [[Background Jobs and Queues]].
2. **Idempotency at every step**: unique keys on `(event_id, recipient_id)` and `(notification_id, channel)`. Retries never double-send.
3. **Authorisation at fan-out time**: only notify users who can see the resource *now* (they may have left the org).
4. **Content rendered per recipient** at delivery time (locale, time zone, name), from data in the notification row — not from a template rendered once for everyone.
5. **Never block the user's request** on sending.

## Schema (Postgres)

Not run — check before use. Postgres 16–18.

```sql
create type notif_channel as enum ('in_app', 'push', 'email', 'discord', 'slack', 'sms', 'webhook');

create table notification_categories (
  key          text primary key,                 -- 'mentions', 'comments', 'billing', 'security', 'product_updates'
  label        text not null,
  transactional boolean not null default false,  -- true: cannot be turned off entirely (receipts, security)
  default_channels notif_channel[] not null,     -- defaults for new users
  digestable   boolean not null default true
);

create table notifications (
  id            uuid primary key default gen_random_uuid(),
  recipient_id  uuid not null references users(id) on delete cascade,
  org_id        uuid,                            -- tenant scope, if any
  event_id      uuid not null,                   -- source event (outbox id)
  category      text not null references notification_categories(key),
  collapse_key  text,                            -- e.g. 'post:42:comments'
  actor_id      uuid,                            -- who caused it (for avatars, "Ana and 3 others")
  actor_count   int not null default 1,
  subject_type  text not null,                   -- 'post', 'invoice', 'licence'
  subject_id    text not null,
  data          jsonb not null default '{}',     -- template variables, deep link path
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  seen_at       timestamptz,
  read_at       timestamptz,
  archived_at   timestamptz,
  unique (event_id, recipient_id)
);
-- One open (unread) collapsed item per key per user
create unique index notifications_collapse_open
  on notifications (recipient_id, collapse_key)
  where collapse_key is not null and read_at is null and archived_at is null;
create index notifications_inbox
  on notifications (recipient_id, updated_at desc, id desc)
  where archived_at is null;
create index notifications_unread
  on notifications (recipient_id)
  where read_at is null and archived_at is null;

create table notification_preferences (
  user_id    uuid not null references users(id) on delete cascade,
  category   text not null references notification_categories(key),
  channel    notif_channel not null,
  enabled    boolean not null,
  mode       text not null default 'instant' check (mode in ('instant', 'hourly', 'daily', 'weekly')),
  updated_at timestamptz not null default now(),
  primary key (user_id, category, channel)
);

create table user_notification_settings (
  user_id        uuid primary key references users(id) on delete cascade,
  time_zone      text not null default 'UTC',     -- IANA name, validated
  quiet_start    time,                            -- e.g. 22:00 local
  quiet_end      time,                            -- e.g. 08:00 local
  locale         text not null default 'en',
  email_verified boolean not null default false,
  paused_until   timestamptz                      -- "pause all notifications for 1 day"
);

create table push_devices (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references users(id) on delete cascade,
  kind         text not null check (kind in ('fcm', 'apns', 'expo', 'webpush')),
  token        text not null,                     -- FCM/APNs/Expo token, or Web Push endpoint
  p256dh       text,                              -- Web Push keys
  auth         text,
  app_version  text,
  platform     text,
  last_seen_at timestamptz not null default now(),
  disabled_at  timestamptz,
  unique (kind, token)
);

create table notification_deliveries (
  id              bigserial primary key,
  notification_id uuid not null references notifications(id) on delete cascade,
  channel         notif_channel not null,
  status          text not null default 'pending'
                  check (status in ('pending', 'scheduled', 'sent', 'delivered', 'failed', 'skipped', 'digested')),
  scheduled_for   timestamptz not null default now(),
  attempts        int not null default 0,
  provider_id     text,                            -- message id from provider
  skip_reason     text,                            -- 'pref_off', 'quiet_hours', 'read_in_app', 'no_device', 'rate_limited'
  last_error      text,
  created_at      timestamptz not null default now(),
  sent_at         timestamptz,
  unique (notification_id, channel)
);
create index deliveries_due on notification_deliveries (scheduled_for) where status in ('pending', 'scheduled');
```

Retention: delete or archive inbox rows older than e.g. 90 days (read) / 180 days (unread) with a nightly job; deliveries older than 30 days. Mention it in the privacy notice. See [[GDPR and Data Protection for Small Apps]].

## Effective preference resolution

```text
effective(user, category, channel) =
  category.transactional and channel in category.default_channels  → ON (can't disable, but may choose extra channels)
  else user override in notification_preferences                   → that value
  else org policy override (if any)                                → that value
  else category.default_channels contains channel                  → ON
  else                                                             → OFF
then:
  paused_until > now() and not transactional → OFF
  channel unavailable (no verified email, no active device, Discord not linked) → skip with reason
```

Present preferences as a **matrix** (rows = categories, columns = channels) with sensible defaults, plus a global "Pause for 1 hour / 1 day / 1 week". Show transactional categories greyed out with the reason ("Required for account security").

## Routing job (TypeScript, Node 24/26)

Not run — check before use. Uses postgres.js and a generic `enqueue(kind, payload, { runAt, dedupeKey })` from your job system (pg-boss, Graphile Worker, BullMQ, or the skip-locked table pattern).

```ts
// notifications/route-event.ts
import { sql } from "../db";
import { enqueue } from "../jobs";
import { publishToUser } from "../realtime";

type CommentCreated = {
  id: string;               // event id (outbox)
  type: "comment.created";
  orgId: string;
  actorId: string;
  postId: string;
  commentId: string;
  mentionedUserIds: string[];
};

export async function routeCommentCreated(e: CommentCreated) {
  // 1) Recipients: post author + thread participants + mentions, minus the actor, minus users without access now
  const recipients = await sql<{ user_id: string; reason: "mention" | "participant" }[]>`
    with candidates as (
      select unnest(${e.mentionedUserIds}::uuid[]) as user_id, 'mention' as reason
      union all
      select author_id, 'participant' from posts where id = ${e.postId}
      union all
      select distinct author_id, 'participant' from comments where post_id = ${e.postId}
    )
    select distinct on (c.user_id) c.user_id, c.reason
    from candidates c
    join memberships m on m.user_id = c.user_id and m.org_id = ${e.orgId} and m.removed_at is null
    where c.user_id <> ${e.actorId}
    order by c.user_id, (c.reason = 'mention') desc      -- mention wins over participant
  `;

  for (const r of recipients) {
    const category = r.reason === "mention" ? "mentions" : "comments";
    const collapseKey = category === "comments" ? `post:${e.postId}:comments` : null; // mentions are never collapsed

    // 2) Upsert: either a new row, or bump the open collapsed row ("Ana and 3 others commented")
    const [n] = await sql<{ id: string; inserted: boolean }[]>`
      insert into notifications (recipient_id, org_id, event_id, category, collapse_key, actor_id,
                                 subject_type, subject_id, data)
      values (${r.user_id}, ${e.orgId}, ${e.id}, ${category}, ${collapseKey}, ${e.actorId},
              'post', ${e.postId}, ${sql.json({ commentId: e.commentId, path: `/posts/${e.postId}#c-${e.commentId}` })})
      on conflict (recipient_id, collapse_key) where collapse_key is not null and read_at is null and archived_at is null
      do update set
        actor_id = excluded.actor_id,
        actor_count = notifications.actor_count + 1,
        data = excluded.data,
        updated_at = now(),
        seen_at = null
      returning id, (xmax = 0) as inserted
    `;
    // Note: a retry of the same event hits unique(event_id, recipient_id) only for non-collapsed rows;
    // for collapsed rows, store processed (event_id, recipient_id) pairs in a small dedupe table if exact counts matter.

    await publishToUser(r.user_id, { type: "notification", id: n.id });   // SSE/WebSocket nudge, best effort
    await enqueue("notifications.plan", { notificationId: n.id }, { dedupeKey: `plan:${n.id}:${e.id}` });
  }
}
```

`ON CONFLICT` on a partial unique index needs the same `WHERE` predicate as the index (as above). `(xmax = 0)` is a common Postgres trick to tell insert from update; it's an implementation detail — use a separate `select` if you prefer stability.

## Planning deliveries

```ts
// notifications/plan.ts — Not run — check before use.
import { sql } from "../db";
import { enqueue } from "../jobs";

const CHANNELS = ["push", "email", "discord"] as const;
type Channel = (typeof CHANNELS)[number];

export async function planDeliveries({ notificationId }: { notificationId: string }) {
  const [n] = await sql`
    select n.*, c.transactional, c.default_channels, c.digestable,
           s.time_zone, s.quiet_start, s.quiet_end, s.paused_until, s.email_verified
    from notifications n
    join notification_categories c on c.key = n.category
    left join user_notification_settings s on s.user_id = n.recipient_id
    where n.id = ${notificationId}`;
  if (!n || n.archived_at) return;

  const prefs = await sql<{ channel: Channel; enabled: boolean; mode: string }[]>`
    select channel, enabled, mode from notification_preferences
    where user_id = ${n.recipient_id} and category = ${n.category}`;
  const pref = new Map(prefs.map((p) => [p.channel, p]));

  for (const channel of CHANNELS) {
    const p = pref.get(channel);
    const enabled = n.transactional && n.default_channels.includes(channel)
      ? true
      : p ? p.enabled : n.default_channels.includes(channel);
    if (!enabled) { await record(n.id, channel, "skipped", "pref_off"); continue; }
    if (!n.transactional && n.paused_until && new Date(n.paused_until) > new Date()) {
      await record(n.id, channel, "skipped", "paused"); continue;
    }
    if (channel === "email" && !n.email_verified) { await record(n.id, channel, "skipped", "email_unverified"); continue; }

    const mode = n.transactional ? "instant" : (p?.mode ?? "instant");
    if (mode !== "instant" && n.digestable) {
      await record(n.id, channel, "digested", null);           // picked up by the digest job
      continue;
    }

    // Delay non-urgent channels so in-app reading can cancel them; respect quiet hours for push
    let at = new Date(Date.now() + (channel === "email" ? 10 * 60_000 : channel === "push" ? 30_000 : 0));
    if (channel === "push" && !n.transactional) at = afterQuietHours(at, n.time_zone, n.quiet_start, n.quiet_end);

    const inserted = await sql`
      insert into notification_deliveries (notification_id, channel, status, scheduled_for)
      values (${n.id}, ${channel}, 'scheduled', ${at})
      on conflict (notification_id, channel) do update
        set scheduled_for = least(notification_deliveries.scheduled_for, excluded.scheduled_for)
        where notification_deliveries.status in ('scheduled', 'pending')
      returning id`;
    if (inserted.length) await enqueue(`notifications.send.${channel}`, { notificationId: n.id }, { runAt: at, dedupeKey: `send:${n.id}:${channel}:${at.toISOString()}` });
  }
}

async function record(id: string, channel: Channel, status: string, reason: string | null) {
  await sql`
    insert into notification_deliveries (notification_id, channel, status, skip_reason)
    values (${id}, ${channel}, ${status}, ${reason})
    on conflict (notification_id, channel) do nothing`;
}

// Returns `at` moved to the end of quiet hours in the user's zone, if `at` falls inside them.
export function afterQuietHours(at: Date, tz = "UTC", start?: string | null, end?: string | null): Date {
  if (!start || !end) return at;
  const local = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(at);
  const [h, m] = local.split(":").map(Number);
  const mins = h * 60 + m;
  const toMin = (t: string) => { const [hh, mm] = t.split(":").map(Number); return hh * 60 + mm; };
  const s = toMin(start), e = toMin(end);
  const inQuiet = s < e ? mins >= s && mins < e : mins >= s || mins < e;   // handles overnight windows
  if (!inQuiet) return at;
  const wait = ((e - mins + 1440) % 1440) * 60_000;
  return new Date(at.getTime() + wait);
}
```

The quiet-hours helper ignores DST transitions inside the wait window (an hour off on two nights a year) — acceptable for notifications; use Temporal (`Temporal.ZonedDateTime`) where available for exactness.

## Sending (per channel)

```ts
// notifications/send-email.ts — Not run — check before use.
import { sql } from "../db";
import { sendEmail } from "../email";           // provider-agnostic sender, see Transactional Email for Apps
import { render } from "./templates";

export async function sendEmailDelivery({ notificationId }: { notificationId: string }) {
  const [row] = await sql`
    select d.id as delivery_id, d.status, n.*, u.email, s.locale, s.time_zone
    from notification_deliveries d
    join notifications n on n.id = d.notification_id
    join users u on u.id = n.recipient_id
    left join user_notification_settings s on s.user_id = n.recipient_id
    where d.notification_id = ${notificationId} and d.channel = 'email'
    for update of d skip locked`;
  if (!row || row.status !== "scheduled") return;                         // already sent, skipped or claimed

  const category = await sql`select transactional from notification_categories where key = ${row.category}`;
  if (row.read_at && !category[0].transactional) {                         // read in-app during the delay → skip
    await sql`update notification_deliveries set status = 'skipped', skip_reason = 'read_in_app' where id = ${row.delivery_id}`;
    return;
  }

  const msg = render(row, "email", row.locale ?? "en", row.time_zone ?? "UTC");
  const providerId = await sendEmail({
    to: row.email,
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
    idempotencyKey: `notif-${row.id}-email`,                               // provider-side dedupe where supported
    headers: category[0].transactional ? {} : {
      "List-Unsubscribe": `<https://example.com/u/${msg.unsubToken}>, <mailto:unsubscribe@example.com?subject=${msg.unsubToken}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
  await sql`update notification_deliveries set status = 'sent', sent_at = now(), provider_id = ${providerId}, attempts = attempts + 1
            where id = ${row.delivery_id}`;
}
```

The `for update ... skip locked` here needs to run inside a transaction that spans the send and the status update, otherwise the lock releases immediately; alternatively claim with `update ... set status='sending' where status='scheduled' returning` and treat `sending` older than N minutes as retryable. Pick one approach and document it.

### Push specifics

| Platform | Send via | Invalid-token signal | Notes |
|---|---|---|---|
| Android (and iOS via Firebase) | FCM HTTP v1 API (`projects/{id}/messages:send`, OAuth service account) | `UNREGISTERED` / 404 | Legacy FCM API is gone; one request per token (batch endpoints removed) |
| iOS direct | APNs HTTP/2 with token-based auth (.p8 key) | 410 `Unregistered`, 400 `BadDeviceToken` | `apns-collapse-id` for collapsing; `apns-push-type` header required |
| Expo apps | Expo Push API (tickets then receipts) | `DeviceNotRegistered` in receipts | Check receipts ~15 min later |
| Web | Web Push protocol with VAPID (`web-push` npm, `pywebpush`, `WebPush` .NET) | 404/410 from push service | Payload encrypted, ~4 KB limit; Safari supports Web Push for installed web apps on iOS 16.4+ |

- Disable devices on invalid-token responses; delete after 30 days disabled. Update `last_seen_at` on app open; drop tokens not seen in ~60–90 days.
- Use collapse ids (`apns-collapse-id`, FCM `collapse_key`/`tag` for Android notifications, Web Push `topic`) equal to your `collapse_key` so the device shows one updated notification.
- Badge counts on iOS: send the server's unread count in the payload.
- Keep payloads free of sensitive content when the lock screen may show them; for security apps send "You have a new message" and fetch details after unlock.
- Device-side setup and deep links: [[Push Notifications and Deep Links]].

### Discord and Slack deliveries
- **Discord DM**: requires the bot to share a server with the user and the user to allow DMs; DMs fail often — treat 50007 ("Cannot send messages to this user") as a permanent skip. Prefer posting in a configured channel for org-level events (via bot or channel webhook). Rate limits per route; queue and respect `retry_after`. See [[Discord Bot Architecture and Scaling]].
- **Slack**: install a Slack app per workspace (OAuth), store the bot token encrypted, post with `chat.postMessage`. Respect Slack's rate tiers; use one message per digest rather than many.
- **Outgoing webhooks** for B2B customers: signed (Standard Webhooks), retried with backoff, with a delivery log UI. See [[Webhooks Receiving and Sending Reliably]].

## Digests

```sql
-- Hourly job: for each user+channel with digested deliveries due, build one message
-- Not run — check before use.
with due as (
  select d.id, n.recipient_id, d.channel, n.category, n.id as notification_id
  from notification_deliveries d
  join notifications n on n.id = d.notification_id
  join notification_preferences p on p.user_id = n.recipient_id and p.category = n.category and p.channel = d.channel
  where d.status = 'digested'
    and p.mode = 'hourly'
    and n.read_at is null and n.archived_at is null
  for update of d skip locked
)
select recipient_id, channel, array_agg(notification_id order by notification_id) as ids
from due
group by recipient_id, channel;
```

- Run hourly, daily (at the user's local 08:00 — schedule per time zone bucket), weekly.
- Digest content: group by category and subject ("3 new comments on *Release plan*", "2 mentions"), cap at ~10 items with "and 14 more" + link to inbox.
- Mark included deliveries `sent` with the digest's provider id; skip items read since.
- Empty digests are never sent.

## Fan-out to large audiences

Announcements to "all users" or "all 20,000 members of an org":
- **Don't** insert 20,000 rows in one request or one transaction.
- Create a **broadcast** row, then a job that pages recipients by keyset (`where id > $last order by id limit 1000`), inserts notifications with `insert ... select ... on conflict do nothing`, and enqueues delivery planning in batches. Checkpoint `last_id` on the broadcast row so a crash resumes.
- Throttle sends per provider limits (email provider rate, FCM quotas, Discord global rate limit).
- For "all users" product announcements, consider **in-app only** (a banner or a single "global" notification read via a join on `broadcasts` with per-user read markers) instead of 1M rows.

```sql
-- Not run — check before use. One batch of a broadcast fan-out.
insert into notifications (recipient_id, org_id, event_id, category, subject_type, subject_id, data)
select m.user_id, m.org_id, $1::uuid, 'product_updates', 'broadcast', $1::text, $2::jsonb
from memberships m
where m.org_id = $3 and m.removed_at is null and m.user_id > $4
order by m.user_id
limit 1000
on conflict (event_id, recipient_id) do nothing
returning recipient_id;
```

## In-app inbox API

| Endpoint | Purpose |
|---|---|
| `GET /v1/notifications?cursor=&filter=unread\|all\|archived` | Keyset-paged list (`updated_at desc, id desc`) |
| `GET /v1/notifications/unread-count` | Badge (cheap partial index) — or pushed over SSE |
| `POST /v1/notifications/seen` | Mark all seen up to a timestamp (badge clears) |
| `POST /v1/notifications/{id}/read` / `unread` | Toggle read |
| `POST /v1/notifications/read-all` | Bulk read (scoped to user and optional category) |
| `POST /v1/notifications/{id}/archive` | Dismiss |
| `GET/PUT /v1/notification-preferences` | Matrix read/write |
| `GET /v1/notifications/stream` | SSE: `notification`, `count` events |

```ts
// SSE endpoint (Hono) — Not run — check before use.
import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { subscribe } from "../realtime";   // in-process emitter fed by Postgres LISTEN/NOTIFY or Redis/Valkey pub/sub
import { sql } from "../db";

export const inbox = new Hono<{ Variables: { userId: string } }>();

inbox.get("/v1/notifications/stream", (c) =>
  streamSSE(c, async (stream) => {
    const userId = c.get("userId");
    const sendCount = async () => {
      const [{ n }] = await sql`select count(*)::int as n from notifications where recipient_id = ${userId} and read_at is null and archived_at is null`;
      await stream.writeSSE({ event: "count", data: String(n) });
    };
    await sendCount();
    const unsubscribe = subscribe(`user:${userId}`, async (msg) => {
      await stream.writeSSE({ event: "notification", data: JSON.stringify(msg) });
      await sendCount();
    });
    const ping = setInterval(() => stream.writeSSE({ event: "ping", data: "" }), 25_000);
    stream.onAbort(() => { clearInterval(ping); unsubscribe(); });
    await new Promise(() => {});   // keep open until abort
  }),
);
```

With several API instances, publish via `pg_notify('user_events', json)` or Valkey pub/sub so the instance holding the SSE connection receives it. Payloads in `NOTIFY` are limited to 8000 bytes — send ids, not content. See [[API Styles and Realtime]].

Rendering: the inbox item text is built at read time from `data` + current names ("**Ana** and 3 others commented on **Release plan**"), localised to the viewer. See [[Internationalisation for Websites and Web Apps]].

## Templates

- One template per (category, channel, locale): push title/body ≤ ~100 characters, email subject + HTML + text, in-app short line, Discord embed.
- Templates take **data**, not pre-rendered strings; escape everything (HTML email escaping; Discord Markdown escaping for user-provided names).
- Deep links: every notification has a `path` that works on web and mobile (universal links / app links). See [[Push Notifications and Deep Links]].
- Versioned in code (React Email, MJML, Handlebars, Liquid) and reviewed like code; a preview page renders each template with fixtures.

## Law and consent (not legal advice)

| | UK | EU | US |
|---|---|---|---|
| Service/transactional messages (receipts, security, "someone replied to you" for an account the user opened) | Allowed; include easy opt-out for non-essential service messages | Same | Allowed; CAN-SPAM treats "transactional or relationship" emails differently from commercial |
| Marketing email | PECR: prior consent, or soft opt-in for existing customers about similar products with an opt-out at collection and in every message | ePrivacy Directive national laws: prior consent (soft opt-in varies by country) | CAN-SPAM: opt-out model; working unsubscribe honoured within 10 business days; physical address |
| Bulk email technical rules | Gmail/Yahoo bulk-sender rules (2024) and Outlook.com rules (2025): SPF/DKIM/DMARC, one-click unsubscribe (RFC 8058) for marketing/bulk mail, low spam rate | Same | Same |
| Push notifications | Marketing push treated like electronic marketing in practice; OS permission is not marketing consent | Similar | App store guidelines: no marketing push without opt-in (Apple App Review 4.5.4) |
| SMS | PECR consent | ePrivacy consent | TCPA: prior express written consent for marketing texts; 10DLC registration for A2P SMS; heavy statutory damages |

Engineering consequences:
- Keep **transactional** and **marketing** categories separate in data and in sending streams (separate email streams/IPs or subdomains).
- Store consent evidence (timestamp, source, wording version) for marketing categories.
- Unsubscribe links resolve without login (signed token) and take effect immediately.
- See [[Transactional Email for Apps]] and [[GDPR and Data Protection for Small Apps]].

## Build vs buy

| Option | What you get | Pricing model (check) | Choose when |
|---|---|---|---|
| **Build (this note)** | Exactly your model; data in your DB | Infra + email/push provider costs | One product, in-app + email + push, a developer comfortable with queues |
| **Novu** (MIT core, cloud or self-host) | Workflows, digests, preferences, inbox React component, many providers | Cloud free tier ~10k events/month; Pro ~$30/month; Team ~$250/month (third-party sources, Nov 2026) | Want a hosted inbox UI + workflows, or self-host OSS |
| **Knock** | Workflows, preferences, in-app feeds, Slack/Teams kits, strong developer tooling | Usage-based with free tier — **check** | B2B SaaS needing Slack/Teams + good DX |
| **Courier** | Multi-channel routing, template designer, inbox | Free tier + usage — **check** | Non-developers editing templates |
| **SuprSend, Engagespot, MagicBell** | Similar notification infrastructure | **check** | Compare features/price |
| **OneSignal** | Push, in-app messages, email, SMS; marketing journeys | Free tier for push — **check** | Mobile apps with marketing push campaigns |
| **Firebase Cloud Messaging** | Push transport only | Free | Always used underneath for Android anyway |

Even with a vendor, keep **your own event outbox and preference source of truth** (or sync preferences both ways) so you can migrate. Vendors hold personal data: DPA, region and sub-processor review.

## What great looks like
- [ ] Events written via outbox in the same transaction as the change.
- [ ] Unique keys make every step idempotent; retries never double-send.
- [ ] Recipients re-checked for access at fan-out; the actor never notifies themselves.
- [ ] Inbox is the source of truth; push/email are deliveries with recorded status and skip reasons.
- [ ] Preference matrix with defaults, transactional categories locked on, global pause.
- [ ] Collapse keys for chatty events; digests for low-priority categories; email delayed and cancelled if read in-app.
- [ ] Quiet hours and digests computed in the user's time zone.
- [ ] Invalid push tokens pruned from provider responses; stale devices expire.
- [ ] Unread count cheap (partial index) and pushed over SSE.
- [ ] One-click unsubscribe for non-transactional email; consent stored for marketing.
- [ ] Large broadcasts paged, checkpointed and throttled.
- [ ] Retention job for old notifications and deliveries.
- [ ] Dashboard/metrics: sent, skipped by reason, failures by provider, opt-out rate per category.

## Worked example: team SaaS comments, mentions and billing alerts

- Categories: `mentions` (in-app, push, email instant), `comments` (in-app instant, email daily digest), `assignments` (in-app, push, email), `billing` (transactional: in-app + email to billing admins), `security` (transactional: email + push), `product_updates` (in-app only by default, email opt-in, marketing rules).
- Comment flow: `comment.created` outbox → route job (author + participants + mentions with org membership check) → collapsed `post:42:comments` notifications → plan job: push in 30 s (skipped in quiet hours), email digest daily at 08:00 local.
- Payment failed (from Stripe webhook): `invoice.payment_failed` → recipients = org members with billing permission → `billing` category (transactional) → in-app + immediate email with "Update payment method" deep link. See [[Payments Backend Deep Dive - Stripe Paddle and Polar]].
- Metrics after launch: 38% of comment emails skipped as `read_in_app` thanks to the 10-minute delay — fewer emails, fewer unsubscribes.

## Worked example 2: Discord bot reminders and a companion mobile app

A community bot lets users set reminders and follow giveaway results; a small Expo app shows the same inbox.

- Events: `reminder.due` (scheduled job at `run_at`), `giveaway.ended`.
- Channels: Discord DM (primary), mobile push (if the user linked the app via Discord OAuth), in-app inbox in the mobile app.
- Discord DM failures with code 50007 → mark delivery `skipped: dm_closed`, fall back to posting a mention in the guild's configured reminder channel if the guild allows it.
- Giveaway end with 5,000 entrants: only winners get DMs; everyone else gets an in-app inbox row in the companion app (no 5,000 DMs, which would hit Discord rate limits and look like spam).
- Expo push receipts checked 15 minutes later; `DeviceNotRegistered` disables the device.
- Time zones: reminders are stored as instants (UTC) computed from the user's chosen local time; Discord timestamps (`<t:unix:R>`) show it in each viewer's local time. See [[Discord Bot Features That Make a Great Bot]].

## Common AI mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| Sending email/push inside the request handler | Slow requests, lost sends on crash, double sends on retry | Outbox + jobs |
| No unique keys on notifications/deliveries | Duplicates on retry | `unique (event_id, recipient_id)`, `(notification_id, channel)` |
| Notifying the actor | "You commented on your post" | Exclude actor |
| Not re-checking access at fan-out | Ex-members get private content | Join memberships at routing time |
| One preference toggle "notifications on/off" | Users turn everything off | Category × channel matrix |
| Allowing users to disable security emails | Account takeover goes unnoticed | Transactional categories locked |
| Quiet hours in server time | 3 a.m. pushes abroad | Store IANA zone; compute per user |
| Inserting a row per user for global announcements | Millions of rows, slow fan-out | Broadcast table + read markers, or paged fan-out |
| Never pruning push tokens | Wasted sends, provider throttling | Disable on invalid-token responses |
| Rendering text at creation time | Wrong language, stale names | Store data; render per viewer at delivery/read |
| Marketing push/email without consent records | Legal and store-policy risk | Separate categories, consent evidence |
| Polling `unread-count` every 5 s from every tab | Database load | SSE/WebSocket push + partial index |

## FAQ

**Should notifications be one table per type?** No — one `notifications` table with `category`, `subject_type/subject_id` and `data` covers almost everything and keeps the inbox query simple.

**How long to delay emails?** 5–15 minutes for activity notifications (gives in-app a chance), 0 for security and billing.

**How do I count "unread" fast?** Partial index on `read_at is null and archived_at is null`; for very large inboxes keep a per-user counter updated in the same transaction (with periodic reconciliation).

**Seen vs read?** Seen clears the badge when the user opens the inbox; read marks individual items. Many apps only need read + "mark all read".

**Can I use LISTEN/NOTIFY for delivery?** For the realtime nudge, yes. Not as the delivery queue — notifications sent while no listener is connected are lost. Use the job table.

**What about SMS?** Expensive and heavily regulated (US TCPA/10DLC, UK/EU consent). Use only for security codes or critical alerts, through a provider (Twilio, Vonage, MessageBird); prefer passkeys/TOTP over SMS for auth.

## Pitfalls
- **Digest + instant duplicates**: switching a category from instant to digest must not resend items already sent.
- **Clock-based job ids**: dedupe keys containing timestamps can create duplicates when replanning; use stable keys (`send:{notification}:{channel}`) and upsert schedules.
- **Collapsed rows and read state**: once read, a new comment should create a new unread row (the partial unique index excludes read rows, so it does).
- **Email bounces and complaints**: feed provider webhooks into suppression lists; stop sending to complainers immediately. See [[Transactional Email for Apps]].
- **Locale of the recipient**, not the actor, for every template.
- **Org deletion / user deletion**: cascade inbox rows; remove device tokens; purge from vendor systems if used.

## Unverified / changes fast
- Novu pricing (free 10k events/month, Pro ~$30, Team ~$250, overage ~$1.20 per 1k) — from third-party aggregators and Novu changelog via search, 2026-12-01; **check novu.co/pricing**.
- Knock, Courier, SuprSend, OneSignal pricing and free tiers — **not checked**.
- FCM HTTP v1 limits and batch behaviour; APNs header requirements; Expo receipts timing — **check current docs**.
- Gmail/Yahoo/Outlook bulk-sender thresholds and enforcement — **check** (see the email note for last verified values).
- PECR/ePrivacy soft opt-in rules after the UK Data (Use and Access) Act 2025 changes — **check ICO guidance**.
- Discord error code 50007 meaning and DM rate limits — **check Discord docs**.

## Real-world references
- GitHub notifications: per-repository watch settings, web inbox as source of truth, email replies threaded, "participating" vs "watching" categories.
- Slack: notification preferences per channel, quiet hours ("notification schedule"), mobile push only when inactive on desktop.
- Linear: inbox-first design, digest emails, Slack integration.
- Novu and Knock docs: workflow/digest/preference models worth studying even if building in-house.

## Sources
- Novu pricing and changelog ("New Tier: Novu Pro", permanent free tier 10k events) and third-party pricing pages (June–November 2026) — checked via search 2026-12-01.
- RFC 8058 (one-click unsubscribe), RFC 2369 (List-Unsubscribe) — stable standards.
- PostgreSQL docs: `NOTIFY` payload limit (8000 bytes), partial unique indexes with `ON CONFLICT` — stable.
- Firebase docs: FCM HTTP v1 API; Apple docs: APNs headers (`apns-collapse-id`, `apns-push-type`) — from prior vault research ([[Push Notifications and Deep Links]]).
- ICO PECR guidance; FTC CAN-SPAM compliance guide; FCC TCPA rules — from prior vault research ([[Transactional Email for Apps]], [[GDPR and Data Protection for Small Apps]]).

## Related
- [[Backend & Data MOC]] · [[Background Jobs and Queues]] · [[API Styles and Realtime]] · [[Transactional Email for Apps]] · [[Webhooks Receiving and Sending Reliably]]
- [[Push Notifications and Deep Links]] · [[PWAs and Installable Web Apps]] · [[Retention Onboarding and Push]] · [[Notifications Settings Logging and System Integration]]
- [[Multi-Tenant and Team Accounts]] · [[Schema Design Indexes and Migrations]] · [[GDPR and Data Protection for Small Apps]] · [[Admin Back-Office]]
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Features That Make a Great Bot]] · [[Rich Text and Markdown Editors on the Web]] · [[Internationalisation for Websites and Web Apps]]
