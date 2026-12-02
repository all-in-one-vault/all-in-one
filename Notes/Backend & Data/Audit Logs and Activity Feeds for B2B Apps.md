---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, audit-log, activity-feed, b2b, saas, enterprise, compliance, postgres, siem, multi-tenant]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Build the customer-visible audit log enterprise buyers ask for, and the product activity feed users read: event schema (actor, action, targets, changes, context), capture inside the same transaction, append-only partitioned Postgres storage with optional per-tenant hash chains, redaction and field-level diffs, retention by plan with archive to object storage, a filterable query API with keyset paging, CSV/NDJSON export, SIEM streaming, permission-aware activity feeds with aggregation, and UK/EU/US privacy trade-offs — with SQL, TypeScript and Python."
use-when: ["an enterprise customer asks for an audit log, SIEM export or 'who changed this?' history", "adding a 'Recent activity' feed to a workspace, project or Discord server dashboard", "designing an audit event schema that will survive years of growth", "making audit records tamper-evident and retained correctly per plan", "balancing GDPR erasure requests against audit-trail retention", "preparing for SOC 2 or ISO 27001 questions about logging"]
stack: [postgres, typescript, node, hono, python, fastapi, object-storage, siem]
level: intermediate
verified: 2026-12-01
---

# Audit Logs and Activity Feeds for B2B Apps

> [!summary] TL;DR
> - **Three different logs, three different jobs**: the **customer-visible audit log** (who did what to which resource, for admins and auditors), the **activity feed** (friendly product updates for collaborators), and **application logs** (for you, debugging). Do not serve one from another's storage.
> - **Write audit events in the same database transaction as the change** (or via a transactional outbox). Fire-and-forget after commit loses events exactly when things go wrong.
> - **Schema**: `actor` (type, id, display name snapshot, IP, user agent, API key id), `action` (`resource.verb`, past tense: `member.role_changed`), `targets[]`, `org_id`, `changes` (redacted before/after), `context` (request id, session id), `occurred_at`. Version the schema.
> - **Storage**: append-only Postgres table **partitioned by month**, `UPDATE`/`DELETE` blocked by trigger and grants, optional **per-tenant hash chain** for tamper evidence; retention per plan (e.g. 30 days free, 1 year Business, 7 years Enterprise), older partitions exported to object storage with Object Lock.
> - **Activity feeds are permission-filtered at read time**: never show "Sam renamed *Secret Project*" to someone who cannot see that project. Aggregate ("Sam and 3 others commented").
> - **Privacy**: keep IDs, minimise personal data, pseudonymise on erasure requests where you have a lawful basis to retain the record (UK/EU GDPR Art. 17(3) exceptions; US state laws have similar security/legal-compliance exceptions). Not legal advice.

## Use this note when
- Building "Settings → Audit log" for organisation admins, or an export/SIEM integration for enterprise customers.
- Adding a "Recent activity" feed to a workspace, project, document, or a Discord server dashboard.
- Answering security questionnaires about logging and retention.
- Wrong note? Your **internal staff** audit log, impersonation and support actions: [[Admin Back-Office]] (hash-chained staff log). Debug logs, metrics and traces: [[Observability Logs Metrics Traces and Uptime]]. Notification delivery (email, push, inbox) triggered by events: [[Notification System Backend - Inbox, Preferences and Fan-out]]. Streaming every row change out of Postgres: [[Change Data Capture and Event Streams from Postgres]]. Tenancy and roles: [[Multi-Tenant and Team Accounts]].

## Three logs compared

| | Customer audit log | Activity feed | Application logs |
|---|---|---|---|
| Audience | Org admins, security teams, auditors | Every collaborator | Developers, on-call |
| Question answered | "Who removed Alice's admin role, from which IP, when?" | "What changed in this project today?" | "Why did request 7f2… fail?" |
| Completeness | Must be complete for listed actions | Best-effort, curated | Sampled, noisy |
| Mutability | Append-only, tamper-evident | Can hide/aggregate/delete | Rotated |
| Retention | Plan/contract based (often 1–7 years) | Weeks–months | Days–weeks |
| Permissions | Org admins (role-gated) | Per-object visibility | Staff only |
| Format | Structured, stable schema, exportable | Rendered sentences | JSON lines |
| Storage | Postgres partitions → archive | Postgres table or feed service | Log platform |

## Which actions to audit

Start with the actions auditors and admins ask about; add more over time (adding is cheap, renaming is not).

| Area | Actions (examples) |
|---|---|
| Authentication | `user.signed_in`, `user.sign_in_failed`, `user.signed_out`, `user.mfa_enabled`, `user.mfa_disabled`, `user.password_changed`, `user.passkey_added`, `session.revoked` |
| Membership | `member.invited`, `member.joined`, `member.removed`, `member.role_changed`, `invitation.revoked` |
| Org settings | `org.settings_updated`, `org.sso_configured`, `org.domain_verified`, `org.data_exported`, `org.deleted` |
| Access | `api_key.created`, `api_key.revoked`, `oauth_app.authorized`, `webhook_endpoint.created`, `integration.connected` |
| Billing | `subscription.plan_changed`, `subscription.canceled`, `payment_method.updated`, `invoice.downloaded` |
| Data | `project.created`, `project.deleted`, `project.visibility_changed`, `record.exported`, `record.bulk_deleted`, `file.shared_publicly` |
| Support | `support.impersonation_started`, `support.impersonation_ended` (customers increasingly expect to see staff access) |

Naming rules: `resource.past_tense_verb`, lowercase, dotted, never reused for a different meaning, documented in a public catalogue. Reads are usually **not** audited except sensitive ones (exports, viewing secrets, downloading invoices).

## Event schema

Not run — check before use. TypeScript type shared by producers and the API.

```ts
// audit/types.ts
export type AuditActor =
  | { type: "user"; id: string; name: string; email?: string }          // name/email are snapshots at event time
  | { type: "api_key"; id: string; name: string; ownerUserId?: string }
  | { type: "system"; id: "scheduler" | "billing" | "migration"; name: string }
  | { type: "staff"; id: string; name: string };                       // your employees via support tools

export type AuditTarget = { type: string; id: string; name?: string };

export type AuditEvent = {
  id: string;                       // UUIDv7: time-ordered, unique
  version: 1;
  orgId: string;
  action: string;                   // "member.role_changed"
  actor: AuditActor;
  targets: AuditTarget[];           // [{type:"member", id, name}, {type:"role", id:"admin"}]
  changes?: Record<string, { from: unknown; to: unknown }>;   // redacted field-level diff
  context: {
    requestId?: string; sessionId?: string; ip?: string; userAgent?: string;
    location?: { country?: string };   // coarse only, derived at write time
    via?: "web" | "api" | "mobile" | "cli" | "integration" | "support";
  };
  metadata?: Record<string, string | number | boolean | null>;  // small, typed, documented per action
  occurredAt: string;               // ISO instant, server clock
};
```

Design choices:
- **Snapshot display names** (`actor.name`, `target.name`) at write time. Users get renamed and deleted; the log must still read sensibly in five years.
- **Coarse location only** (country), derived at write time from IP; storing full geolocation adds privacy burden for little value.
- **UUIDv7 ids** give natural time ordering for keyset paging and partition-friendly inserts.
- Keep `metadata` small and documented; large payloads belong in the resource itself.
- Compatible concepts exist in **CloudEvents** (envelope), **OCSF** (security event taxonomy) and vendors like **WorkOS Audit Logs** — mapping your schema to OCSF later is easier if fields are this explicit.

## Storage: append-only, partitioned Postgres

Not run — check before use. Postgres 16–19. `uuidv7()` is built in from PG 18; on older versions generate in the app.

```sql
create table audit_events (
  id           uuid not null,
  org_id       uuid not null,
  occurred_at  timestamptz not null,
  action       text not null,
  actor_type   text not null,
  actor_id     text not null,
  actor_name   text,
  targets      jsonb not null default '[]',
  changes      jsonb,
  context      jsonb not null default '{}',
  metadata     jsonb,
  schema_version smallint not null default 1,
  prev_hash    bytea,                 -- optional tamper-evidence chain per org
  hash         bytea,
  primary key (org_id, occurred_at, id)
) partition by range (occurred_at);

-- Monthly partitions (create ahead with a job, or pg_partman)
create table audit_events_2026_12 partition of audit_events
  for values from ('2026-12-01') to ('2027-01-01');
create table audit_events_2027_01 partition of audit_events
  for values from ('2027-01-01') to ('2027-02-01');

-- Query paths: per org by time; per org + action; per org + actor; per target via GIN
create index on audit_events (org_id, occurred_at desc, id desc);
create index on audit_events (org_id, action, occurred_at desc);
create index on audit_events (org_id, actor_id, occurred_at desc);
create index on audit_events using gin (targets jsonb_path_ops);

-- Append-only: the app role can insert and select, nothing else.
revoke update, delete, truncate on audit_events from app_user;
grant insert, select on audit_events to app_user;

create or replace function audit_events_block_changes() returns trigger language plpgsql as $$
begin
  raise exception 'audit_events is append-only';
end $$;
create trigger audit_events_no_update before update or delete on audit_events
  for each row execute function audit_events_block_changes();
```

Retention is done by **detaching and archiving whole partitions** (as the table owner, in a maintenance job), not by `DELETE`:

```sql
-- 1) export the partition (job streams it to object storage as NDJSON/Parquet, verifies the checksum)
-- 2) then:
alter table audit_events detach partition audit_events_2025_11 concurrently;
drop table audit_events_2025_11;
```

Per-plan retention when tenants share partitions: keep partitions for the **longest** retention any customer has, and filter older-than-plan rows out at query time (`occurred_at >= now() - plan_retention`), or move Enterprise orgs' old rows to a long-term archive table/bucket before dropping. Partitioning patterns: [[Schema Design Indexes and Migrations]].

### Tamper evidence (optional, per org hash chain)

A chain makes silent edits detectable: each event's hash covers its content plus the previous event's hash for the same org. Store periodic **anchors** (latest hash per org per day) somewhere the database admin cannot rewrite — an Object Lock bucket, or emailed to the customer's security contact on request.

Not run — check before use. TypeScript, Node `crypto`.

```ts
// audit/hash.ts
import { createHash } from "node:crypto";

/** Canonical JSON: sorted keys, no whitespace — so the same event always hashes the same. */
export function canonical(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  return `{${Object.keys(v as object).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as any)[k])}`).join(",")}}`;
}

export function chainHash(prev: Buffer | null, event: object): Buffer {
  return createHash("sha256").update(prev ?? Buffer.alloc(32)).update(canonical(event)).digest();
}
```

Chaining requires serialising writes per org (lock the org's latest-hash row inside the transaction). That limits throughput per org to a few hundred events/second — fine for audit events, wrong for high-volume telemetry. If you do not need tamper evidence, skip the chain; append-only grants + archive with Object Lock is already strong.

## Capturing events: same transaction, never after

Not run — check before use. TypeScript with the `postgres` driver; the pattern is identical in EF Core (add the entity to the same `DbContext` before `SaveChanges`) or SQLAlchemy (same session).

```ts
// audit/write.ts
import type { TransactionSql } from "postgres";
import { uuidv7 } from "uuidv7";                 // or Postgres 18+ uuidv7()
import type { AuditEvent, AuditActor, AuditTarget } from "./types";
import { chainHash } from "./hash";

const REDACT = new Set(["password", "passwordHash", "token", "secret", "apiKey", "totpSecret", "cardNumber", "ssn"]);

/** Field-level diff of the keys you care about, with secrets redacted. */
export function diff(before: Record<string, unknown>, after: Record<string, unknown>, keys: string[]) {
  const out: Record<string, { from: unknown; to: unknown }> = {};
  for (const k of keys) {
    const a = before[k], b = after[k];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    out[k] = REDACT.has(k) ? { from: "[redacted]", to: "[redacted]" } : { from: a ?? null, to: b ?? null };
  }
  return Object.keys(out).length ? out : undefined;
}

export type RequestCtx = { requestId: string; sessionId?: string; ip?: string; userAgent?: string; country?: string; via: AuditEvent["context"]["via"] };

export async function audit(
  tx: TransactionSql,
  e: { orgId: string; action: string; actor: AuditActor; targets: AuditTarget[]; changes?: AuditEvent["changes"]; metadata?: AuditEvent["metadata"] },
  req: RequestCtx,
  opts: { chain?: boolean } = {},
) {
  const event: AuditEvent = {
    id: uuidv7(), version: 1, orgId: e.orgId, action: e.action, actor: e.actor, targets: e.targets,
    changes: e.changes, metadata: e.metadata, occurredAt: new Date().toISOString(),
    context: { requestId: req.requestId, sessionId: req.sessionId, ip: req.ip, userAgent: req.userAgent?.slice(0, 300),
               location: req.country ? { country: req.country } : undefined, via: req.via },
  };

  let prev: Buffer | null = null, hash: Buffer | null = null;
  if (opts.chain) {
    const [row] = await tx`select last_hash from audit_chain_heads where org_id = ${e.orgId} for update`;
    prev = row?.last_hash ?? null;
    hash = chainHash(prev, event);
    await tx`insert into audit_chain_heads (org_id, last_hash) values (${e.orgId}, ${hash})
             on conflict (org_id) do update set last_hash = excluded.last_hash`;
  }

  await tx`
    insert into audit_events (id, org_id, occurred_at, action, actor_type, actor_id, actor_name,
                              targets, changes, context, metadata, schema_version, prev_hash, hash)
    values (${event.id}, ${e.orgId}, ${event.occurredAt}, ${e.action}, ${e.actor.type}, ${e.actor.id}, ${e.actor.name},
            ${tx.json(e.targets)}, ${e.changes ? tx.json(e.changes) : null}, ${tx.json(event.context)},
            ${e.metadata ? tx.json(e.metadata) : null}, 1, ${prev}, ${hash})`;
  return event;
}
```

Usage inside a business operation:

```ts
// members/change-role.ts
await sql.begin(async (tx) => {
  const [before] = await tx`select id, role, user_id from memberships where id = ${membershipId} and org_id = ${orgId} for update`;
  if (!before) throw new NotFound();
  assertCan(actor, "member.change_role", { orgId, targetRole: newRole });           // authorisation first
  const [after] = await tx`update memberships set role = ${newRole} where id = ${membershipId} returning id, role, user_id`;
  await audit(tx, {
    orgId, action: "member.role_changed",
    actor: { type: "user", id: actor.userId, name: actor.name },
    targets: [{ type: "member", id: after.user_id, name: targetName }],
    changes: diff(before, after, ["role"]),
  }, reqCtx(c));
});
```

Rules:
- **Same transaction**: if the change commits, the audit row commits; if it rolls back, so does the audit row.
- **Failed attempts** (sign-in failures, permission denials on sensitive actions) are written in their **own** small transaction, since the main one is not committing anything.
- Background jobs and webhooks audit as `system` actors with the triggering request id in `metadata`.
- Bulk operations write **one summary event** (`record.bulk_deleted`, `metadata.count = 1,204`, plus a link to the job) rather than 1,204 events — unless a contract says otherwise.
- Side effects (feed fan-out, SIEM delivery, notifications) are driven **from** the committed audit rows by a worker, using the outbox pattern in [[Background Jobs and Queues]] or CDC in [[Change Data Capture and Event Streams from Postgres]].

## Query API for the admin UI

Not run — check before use. Hono 4 + Zod 4 + `postgres`.

```ts
// audit/routes.ts
import { Hono } from "hono";
import { z } from "zod";
import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL!);

export const auditApi = new Hono<{ Variables: { orgId: string; can: (p: string) => boolean; retentionDays: number } }>();

const Query = z.object({
  action: z.string().regex(/^[a-z_]+(\.[a-z_]+)*\*?$/).optional(),     // "member.*" prefix filter allowed
  actorId: z.string().max(100).optional(),
  targetType: z.string().max(50).optional(),
  targetId: z.string().max(100).optional(),
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  cursor: z.string().optional(),                                       // base64url "occurredAt|id"
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

auditApi.get("/orgs/:orgId/audit-events", async (c) => {
  if (!c.get("can")("audit_log.read")) return c.json({ error: "forbidden" }, 403);     // admins/owners only
  const orgId = c.get("orgId");
  const q = Query.parse(c.req.query());
  const floor = new Date(Date.now() - c.get("retentionDays") * 86_400_000).toISOString();   // plan retention
  const from = q.from && q.from > floor ? q.from : floor;
  const [curTs, curId] = q.cursor ? Buffer.from(q.cursor, "base64url").toString().split("|") : [null, null];
  const actionPrefix = q.action?.endsWith("*") ? q.action.slice(0, -1) : null;

  const rows = await sql`
    select id, occurred_at, action, actor_type, actor_id, actor_name, targets, changes, context, metadata
    from audit_events
    where org_id = ${orgId}
      and occurred_at >= ${from}
      ${q.to ? sql`and occurred_at < ${q.to}` : sql``}
      ${q.action && !actionPrefix ? sql`and action = ${q.action}` : sql``}
      ${actionPrefix ? sql`and action like ${actionPrefix + "%"}` : sql``}
      ${q.actorId ? sql`and actor_id = ${q.actorId}` : sql``}
      ${q.targetId ? sql`and targets @> ${sql.json([{ type: q.targetType, id: q.targetId }])}` : sql``}
      ${curTs ? sql`and (occurred_at, id) < (${curTs}, ${curId})` : sql``}
    order by occurred_at desc, id desc
    limit ${q.limit + 1}`;

  const page = rows.slice(0, q.limit);
  const last = page[page.length - 1];
  const nextCursor = rows.length > q.limit && last
    ? Buffer.from(`${new Date(last.occurred_at).toISOString()}|${last.id}`).toString("base64url") : null;
  return c.json({ data: page.map(redactForViewer), nextCursor });
});

/** Org admins see IPs of their own members; hide staff IPs and internal fields. */
function redactForViewer(r: any) {
  if (r.actor_type === "staff") r.context = { via: "support" };
  return r;
}
```

Note the target filter: `targets @> '[{"type":"project","id":"…"}]'` uses the GIN index. If `targetType` is omitted, build the JSON without `type`.

UI essentials: a table (time in the viewer's zone with tooltip in UTC, actor, action label, target, IP/country), filters for date range, actor, action category and target, a detail drawer showing the diff and raw JSON, and an **Export** button. Table patterns: [[Data Tables, Filters and Dashboards in React]]. Time display: [[Dates, Times, Calendars and Booking UI on the Web]].

## Export and SIEM streaming (enterprise features)

| Feature | How | Notes |
|---|---|---|
| CSV / NDJSON export | Async job → object storage → expiring link | Same filters as the UI; formula-injection escaping for CSV ([[CSV Import, Export and Bulk Data Operations]]) |
| API access | `GET /v1/audit-events` with an org API key scoped `audit_log:read` | Same keyset paging; document the schema |
| Webhook streaming | Signed POSTs of batches to the customer's endpoint | Retries, signatures, replay window — [[Webhooks Receiving and Sending Reliably]] |
| Push to S3 / GCS bucket | Hourly NDJSON files to the customer's bucket via a role/credential they grant | Common ask from security teams |
| SIEM connectors | Datadog Logs, Splunk HEC, Microsoft Sentinel, Elastic | Start with webhooks + S3; add named connectors on demand |
| Pull from cursor | Customers poll with `?after=<cursor>` | Simplest reliable integration; no delivery state on your side |

Delivery workers read committed `audit_events` in order (by `(occurred_at, id)` per org) with a stored cursor per destination — at-least-once, with event `id` for dedupe on the receiving side.

## Activity feeds

Activity feeds look like audit logs but are a **product** surface: readable sentences, grouped, filtered by what the viewer may see.

| Design question | Recommendation for small/medium apps |
|---|---|
| Fan-out on write (copy into each follower's feed) vs on read (query events for objects the viewer can see) | **On read** until feeds are slow; per-user inboxes only for notifications |
| Source | A separate `activity` table written alongside (or derived from) audit events — different retention, editable visibility |
| Permissions | Filter at read time by the viewer's current access (projects/channels they can see) |
| Aggregation | Group same actor + same action + same target within N minutes; "Sam and 3 others commented on *Launch plan*" |
| Deleted targets | Show "a deleted project" (snapshot name only to people who could see it) |
| Realtime | SSE/WebSocket "new activity" hint, client refetches the page |

Not run — check before use. Postgres.

```sql
create table activity (
  id          uuid primary key,                -- UUIDv7
  org_id      uuid not null,
  scope_type  text not null,                   -- 'project' | 'channel' | 'org'
  scope_id    uuid not null,                   -- what the viewer must be able to see
  actor_id    uuid,
  verb        text not null,                   -- 'commented', 'moved', 'completed'
  object_type text not null,
  object_id   uuid not null,
  summary     jsonb not null,                  -- render data: names, short excerpts (no secrets)
  occurred_at timestamptz not null,
  hidden_at   timestamptz                      -- moderation / undo
);
create index on activity (org_id, scope_type, scope_id, occurred_at desc);

-- Feed for a viewer: only scopes they can access right now.
select a.*
from activity a
where a.org_id = $1
  and a.hidden_at is null
  and (a.scope_type, a.scope_id) in (
        select 'project', pm.project_id from project_members pm where pm.user_id = $2
        union all
        select 'org', $1::uuid)
  and a.occurred_at > now() - interval '30 days'
order by a.occurred_at desc
limit 50;
```

Aggregation in code: fetch 200 rows, group consecutive items with the same `(actor_id, verb, object_id)` within 10 minutes, or same `(verb, object_id)` across actors ("3 people reacted"), render 50 groups. Store the grouping key, not the rendered sentence, so i18n works ([[Internationalisation for Websites and Web Apps]]).

## Privacy, erasure and retention (UK / EU / US)

| Question | UK / EU (GDPR, UK GDPR) | US (state privacy laws, sector rules) |
|---|---|---|
| Lawful basis for keeping audit logs | Legitimate interests (security, fraud prevention) and sometimes legal obligation; document it in your records of processing | Generally permitted for security, fraud prevention and legal compliance; disclose in the privacy notice |
| Erasure request from a member | Erasure may be refused **to the extent** retention is necessary for legal claims or obligations (Art. 17(3)); otherwise pseudonymise: replace name/email snapshot with "Deleted user", keep the opaque ID | CCPA/CPRA and similar laws have exceptions for security and legal compliance; pseudonymise where possible |
| Who is controller? | Usually your **customer** (the org) is controller of its members' audit data; you are processor — follow their instructions and DPA | "Service provider" under CCPA contracts |
| Retention | Define and publish per plan; delete or anonymise after | Same; some sectors (finance, health) have longer mandatory retention |
| IP addresses | Personal data; keep for the retention period, then drop | Often personal information; same |

Pseudonymisation job: on account deletion, update the **activity** table freely, but for append-only audit events either (a) store personal data in a separate `audit_actor_profiles` table keyed by actor id (names, emails) and delete/replace that row — the immutable events only hold the id; or (b) accept that snapshot names remain for the retention period if your legal basis supports it. Option (a) is cleaner and is the recommended design for new systems. See [[GDPR and Data Protection for Small Apps]].

## SOC 2 / ISO 27001 notes
- Auditors look for: logging of security-relevant events, protection of logs from modification, retention policy, review of logs, and time synchronisation. Append-only storage, restricted access, retention jobs and alerting on suspicious events (mass deletions, MFA disabled by admin) cover most of it.
- Your **own** staff access to customer data must be logged too ([[Admin Back-Office]]), and many enterprise customers expect to see support access in **their** audit log.

## What great looks like
- [ ] Separate customer audit log, activity feed and app logs.
- [ ] Documented action catalogue (`resource.past_tense_verb`), stable names, schema version.
- [ ] Events written in the same transaction as the change; failed sensitive attempts written separately.
- [ ] Actor/target name snapshots; coarse location; secrets redacted from diffs; payloads small.
- [ ] Append-only by grants + trigger; monthly partitions created ahead; retention by detaching/archiving partitions; archive in Object Lock storage.
- [ ] Optional per-org hash chain with daily anchors outside the database.
- [ ] Admin-only query API with filters and keyset paging; plan retention enforced at query time.
- [ ] Export (CSV/NDJSON), API access with scoped keys, webhook/S3 streaming for enterprise.
- [ ] Activity feed filtered by the viewer's current permissions; aggregation; hidden/deleted handling.
- [ ] Personal data separated or pseudonymised on erasure; lawful basis and retention documented; DPA terms match.

## Worked example: enterprise audit log for a B2B project-management SaaS

A team SaaS loses enterprise deals because it lacks an audit log and SIEM export.

1. **Scope**: catalogue of 42 actions across auth, membership, settings, API keys, integrations, projects and exports; published in the docs.
2. **Capture**: `audit(tx, …)` added to every handler in those areas; a lint rule flags handlers in `routes/admin/*` without an `audit()` call. Sign-in events from Better Auth hooks ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]).
3. **Storage**: partitioned table, append-only grants, 13 months hot; Enterprise orgs' older partitions archived as Parquet to an Object Lock bucket for 7 years.
4. **Retention by plan**: Team 90 days, Business 1 year, Enterprise 7 years (archive restores on request via a job).
5. **UI**: Settings → Audit log, filters, diff drawer, export to CSV.
6. **Enterprise**: API key scope `audit_log:read`, webhook streaming with HMAC signatures, hourly NDJSON to the customer's S3 bucket.
7. **Support access**: impersonation sessions appear as `support.impersonation_started` with the staff member's display name and ticket number ([[Admin Back-Office]]).
8. **Privacy**: actor profiles in a separate table; deletion replaces name/email with "Deleted user"; DPA updated with retention table. Security questionnaire answers now point to this design.

## Worked example 2: moderation log and server activity for a Discord bot dashboard

A moderation bot serves 3,000 guilds; guild admins want to see who banned whom, which settings changed on the dashboard, and a live activity feed.

1. **Tenant** = guild ([[Multi-Tenant and Team Accounts]]). Actions: `mod.ban`, `mod.unban`, `mod.timeout`, `mod.warn`, `automod.rule_updated`, `settings.updated`, `dashboard.access_granted`.
2. **Capture**: bot commands write the audit event in the same transaction as the infraction row; dashboard changes do the same. Actors are Discord users (`actor.id` = Discord user ID, name snapshot = username at the time) or the bot (`system`).
3. **Visibility**: guild members with "Manage Server" (checked live against Discord permissions, cached 60 s) see the full log; moderators see moderation actions only.
4. **Activity feed**: dashboard home shows "3 timeouts in the last hour by AutoMod", aggregated, realtime via SSE.
5. **Retention**: free guilds 30 days, premium 1 year; partitions dropped monthly after export for premium guilds.
6. **Privacy**: public bot privacy policy explains moderation logs, retention and that guild admins are controllers for their server's moderation data — see [[GDPR and Data Protection for Small Apps]]. When a user leaves Discord or requests deletion, their name snapshots are replaced; IDs remain for the retention period because moderation records serve the guild's legitimate safety interests.
7. **Discord-side**: the bot also posts to the guild's mod-log channel, but the database log is the source of truth (channels get deleted).

Bot architecture: [[Discord Bot Architecture and Scaling]]; bot permissions: [[Discord Bot Security, Permissions and Abuse Prevention]].

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Writes audit events after commit, in a `try/catch` that swallows errors | Events lost on crashes and errors — exactly when needed | Same transaction or transactional outbox |
| Uses the application logger as the audit log | Sampled, rotated, unstructured, staff-only | Dedicated table with schema and retention |
| Stores full before/after rows including password hashes and tokens | Secrets in a widely readable log | Field allow-list + redaction |
| Lets the app role `UPDATE`/`DELETE` audit rows | No integrity | Grants + trigger; retention by partition detach |
| Shows the audit log to every member | Leaks IPs and admin actions | Role-gated (`audit_log.read`) |
| Activity feed filtered at write time only | Viewers who lost access still see items; new members see nothing | Filter by current permissions at read time |
| One event per row in bulk operations by default | Floods the log and the UI | Summary event + job link (unless contractually required) |
| Offset pagination over millions of rows | Slow, inconsistent pages | Keyset on `(occurred_at, id)` |
| Free-text actions ("User updated stuff") | Unfilterable, unexportable | Catalogue of dotted action names |
| Ignores erasure requests or deletes audit rows on request | Either breaks law or destroys the trail | Separate personal data; pseudonymise; document legal basis |
| Hash chain without external anchors | Admin can rewrite the whole chain | Periodic anchors in Object Lock storage or sent to customers |

## FAQ

**Can I use CDC to produce the audit log automatically?** CDC captures **what** changed, but not **who** or **why** (actor, IP, request). Use CDC for search indexes and integrations; write audit events explicitly. Hybrid: set `app.actor_id` with `set_config` per transaction and read it in a trigger — workable, but easy to forget in jobs. See [[Change Data Capture and Event Streams from Postgres]].

**Should audit events live in a separate database?** Not at first. Same database keeps the transactional guarantee. Move archives to object storage; consider a separate store (ClickHouse) only at very high volume — [[Search and Analytics at Scale]].

**Is a buy option available?** Yes: WorkOS Audit Logs and similar APIs handle storage, UI components and SIEM streaming; you still emit events from your code. Check pricing and data residency.

**What time zone do I store?** UTC instants (`timestamptz`); render in the viewer's zone with UTC on hover.

**How long should free plans keep logs?** 30–90 days is common; make it visible on the pricing page as an upgrade reason.

### More FAQ

**Do I log reads?** Only sensitive ones: exports, secret reveals, bulk downloads, admin viewing another user's data.

**How do I test it?** For each catalogued action, an integration test performs the action and asserts exactly one event with the right action, actor and targets. Plus a test that `UPDATE audit_events` fails for the app role.

## Pitfalls
- **Partitions not created ahead** → inserts fail at midnight on the 1st. Create 3 months ahead with a job and alert if the next partition is missing.
- **Clock skew** between app servers: use the database's `now()` if ordering across servers matters, or accept small skews and order by `(occurred_at, id)`.
- **Huge `changes` blobs** (rich-text documents): store a hash or a version reference instead of the content.
- **JSONB target filters without the right index operator class**: use `jsonb_path_ops` and `@>`.
- **Time-range queries without the org filter** scan all partitions and all tenants — always filter by `org_id` first.
- **Exports of IP addresses** to customers: fine for their own members; never include staff or other tenants' data.
- **Translating action names**: keep machine names stable and translate labels in the UI.

## Unverified / changes fast
- PostgreSQL 18 built-in `uuidv7()` — believed shipped in PG 18; **check** your version, otherwise generate UUIDv7 in the app (`uuidv7` npm package).
- WorkOS Audit Logs features and pricing — not checked.
- GDPR Art. 17(3) and US state-law exceptions applied to audit logs — general reading, **not legal advice**; check with counsel for regulated sectors.
- SOC 2 expectations summarised from common auditor practice — varies by auditor and Trust Services Criteria scope.

## Real-world references
- **GitHub organisation audit log**: action catalogue (`org.add_member`, `repo.destroy`), filters, API, streaming to Splunk/Datadog/S3/Azure.
- **Slack Audit Logs API** and **Google Workspace admin audit**: enterprise-only, cursor-based APIs — the pattern enterprise buyers expect.
- **Stripe Dashboard "Events and logs"** and **Linear audit log**: product-level examples of readable, filterable logs.
- **AWS CloudTrail**: the archetype for actor/action/resource/context and log-file integrity validation with hash chains.
- **WorkOS Audit Logs**: hosted audit-log API with schema per action and SIEM export.

## Sources
- PostgreSQL docs: declarative partitioning, `DETACH PARTITION CONCURRENTLY`, triggers, GRANT/REVOKE, GIN `jsonb_path_ops` — stable.
- AWS CloudTrail log file integrity validation documentation — hash-chaining design reference.
- OCSF schema (ocsf.io) and CloudEvents spec (cloudevents.io) — event envelope concepts.
- UK GDPR / EU GDPR Art. 5(1)(e), 17(3), 30 — retention, erasure exceptions, records of processing; from prior vault research ([[GDPR and Data Protection for Small Apps]]).
- AICPA SOC 2 Trust Services Criteria (CC7 system operations, monitoring) — general reference.

## Related
- [[Backend & Data MOC]] · [[Admin Back-Office]] · [[Multi-Tenant and Team Accounts]] · [[Schema Design Indexes and Migrations]]
- [[Change Data Capture and Event Streams from Postgres]] · [[Background Jobs and Queues]] · [[Webhooks Receiving and Sending Reliably]] · [[Notification System Backend - Inbox, Preferences and Fan-out]]
- [[CSV Import, Export and Bulk Data Operations]] · [[Search and Analytics at Scale]] · [[Observability Logs Metrics Traces and Uptime]]
- [[GDPR and Data Protection for Small Apps]] · [[API Security Hardening Checklist]] · [[API Keys, Personal Access Tokens and Usage Quotas]] · [[Feature Flag and Remote Config Service Backend]]
- [[Data Tables, Filters and Dashboards in React]] · [[Discord Bot Architecture and Scaling]] · [[Event-Driven Design Inside an App]]
