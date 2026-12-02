---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, feature-flags, remote-config, openfeature, ofrep, rollouts, experiments, kill-switch, postgres]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Build (or choose) the server side of feature flags and remote config: build-vs-buy table (GrowthBook, Unleash, Flagsmith, flagd, GO Feature Flag, PostHog, LaunchDarkly, ConfigCat), Postgres data model for flags, environments, variants, ordered targeting rules, segments and schedules, a deterministic sticky-bucketing evaluator, snapshot delivery with ETags and SSE, OpenFeature and OFREP endpoints, client-safe evaluation that never leaks rules or PII, audit and approvals, exposure events for experiments, stale-flag cleanup, and kill switches that work when the service is down — with TypeScript, Python and SQL."
use-when: ["building a feature flag or remote config service for apps, games, bots or a SaaS", "deciding between a hosted flag vendor, a self-hosted open-source tool and your own small service", "rolling out a feature to a percentage of users or one customer without a deploy", "adding a kill switch or minimum-version gate that works for desktop, mobile and game clients", "wiring OpenFeature SDKs to your own backend", "logging exposures so A/B test results are valid"]
stack: [typescript, node, hono, postgres, openfeature, python, csharp, sse]
level: intermediate
verified: 2026-12-01
---

# Feature Flag and Remote Config Service Backend

> [!summary] TL;DR
> - **Buy or self-host before you build** if you need experiments with statistics, approvals or many teams: **GrowthBook** (self-host free, flags + A/B stats), **Flagsmith**, **Unleash** (v8+ source is AGPLv3; official Docker images stay Apache-2.0; **Unleash Edge OSS reaches end of life 2026-12-31**), **flagd / GO Feature Flag** (OpenFeature-native, file or Git-driven). Build your own when you need < 50 flags, one product, and full control — it is a few hundred lines.
> - **Evaluation must be deterministic and local**: server SDKs download a **snapshot** (all rules) and evaluate in-process; browsers, mobile apps, games and desktop apps receive **already-evaluated values** for one user, never the rules (rules contain customer IDs, emails, plans).
> - **Sticky percentage rollouts** = `hash(flagKey + salt + unitId) mod 10000`. Never `Math.random()`. Increasing 10 % → 20 % keeps the first 10 % in.
> - **Every flag has a safe default in code**, and clients cache the last good snapshot on disk, so a flag-service outage changes nothing. Kill switches default to "feature on, not killed" only if that is safe — decide per flag.
> - **Speak OpenFeature**: use OpenFeature SDKs in apps and expose an **OFREP** endpoint (`POST /ofrep/v1/evaluate/flags`) so you can swap providers later without touching app code.
> - Changes are **versioned, audited, optionally approved and scheduled**; flags record `last_evaluated_at` so stale ones get deleted.

## Use this note when
- Shipping features behind flags across a SaaS, mobile app, desktop app, game or Discord bot, and needing a backend for them.
- Running gradual rollouts, beta programs, per-customer entitlements-ish toggles, or remote config (tuning values, banners, minimum versions).
- Choosing between vendors and a home-grown service.
- Wrong note? Client-side configuration layering, `Microsoft.FeatureManagement`, flag hygiene and the basic remote flags idea: [[Configuration and Feature Flags]]. Runtime kill switches inside an admin console: [[Admin Back-Office]]. Experiment design and statistics: [[Pricing Experiments and A-B Tests for a Solo Product]] and [[Analytics Crash Reporting and Experiments]]. Paid entitlements (what a customer bought): [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — **do not** use flags as the source of truth for paid features. Roblox live-ops: [[Analytics, Live Ops and Events]].

## Four things a "flag service" usually serves

| Thing | Example | Lifetime | Who changes it |
|---|---|---|---|
| **Release flag** | `new-editor` on for 10 % | Days–weeks, then deleted | Engineers |
| **Ops flag / kill switch** | `disable-image-uploads` | Permanent | On-call, support |
| **Experiment** | `checkout-copy` A/B | Weeks, then winner hard-coded | Product, with exposure logging |
| **Remote config** | `max_upload_mb = 50`, `min_supported_version = 3.2.0`, event banner text | Permanent | Ops, live-ops, design |
| *(Not a flag)* Entitlement | "Pro plan has exports" | Contract lifetime | Billing system |

## Build vs buy (checked 2026-12-01)

| Option | Model | Self-host | OpenFeature | Strengths | Watch out |
|---|---|---|---|---|---|
| **GrowthBook** | Open core; self-host free with unlimited flags/users (vendor claim) | Yes (Node + MongoDB) | Provider available | Flags **and** experiment statistics on your warehouse/events | MongoDB dependency; enterprise features paid |
| **Unleash** | Open core; **v8+ source AGPLv3**, Docker images Apache-2.0 | Yes (Node + Postgres) | Community providers (thin) | Mature strategies, variants, constraints | Open-source edition limits; **Edge OSS EOL 2026-12-31** — plan around Enterprise Edge or direct API |
| **Flagsmith** | Open core | Yes (Python/Django + Postgres) | Vendor-maintained providers | Flags + remote config + segments; on-prem options | Some governance features paid |
| **flagd** (OpenFeature) | Apache-2.0 | Yes (Go daemon/sidecar) | Reference implementation | Flags as JSON/YAML in Git or ConfigMaps, in-process evaluation | No UI; you manage files |
| **GO Feature Flag** | MIT | Yes (Go relay proxy) | OpenFeature-first | Flags in files/S3/Git, exporters for exposures | No rich UI (community UIs exist) |
| **PostHog flags** | Hosted or self-host | Yes (heavy) | Provider available | Flags tied to product analytics and experiments | Self-hosting PostHog is a big stack |
| **LaunchDarkly, ConfigCat, Split/Harness, DevCycle, Statsig** | Hosted, paid tiers | No (some relay proxies) | Yes | SLAs, approvals, SDK breadth | Per-seat/MAU pricing; **check pricing** |
| **Your own service** | Your code | — | Implement a provider or OFREP | Exactly your needs, one Postgres table set | You own uptime, UI, audit, SDKs |

Decision guide:

| If… | Then |
|---|---|
| You need real A/B statistics | GrowthBook (self-host) or a hosted vendor; do not hand-roll stats |
| < 50 flags, one product, a team of 1–5 | Build the small service in this note, or flagd with flags in Git |
| Desktop/mobile/game clients must work offline | Any option, but clients get **evaluated** values + disk cache + code defaults |
| Regulated customers want flag changes approved and audited | Vendor with approvals, or add the approvals table below |
| Flags must be reviewable as code | flagd / GO Feature Flag with JSON in Git and PR review |
| You might switch vendors later | OpenFeature SDKs in every app from day one |

## Data model (own service)

Not run — check before use. Postgres 16–19.

```sql
create table flag_projects (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table flag_environments (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references flag_projects(id) on delete cascade,
  key         text not null,                         -- 'development', 'staging', 'production'
  version     bigint not null default 1,             -- bumped on ANY change in this environment
  unique (project_id, key)
);

create table flags (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references flag_projects(id) on delete cascade,
  key           text not null check (key ~ '^[a-z0-9][a-z0-9._-]{1,63}$'),
  kind          text not null check (kind in ('release','ops','experiment','config')),
  value_type    text not null check (value_type in ('boolean','string','number','json')),
  variants      jsonb not null,                       -- {"on": true, "off": false} or {"control":"Buy now","b":"Start free"}
  default_variant text not null,                      -- served when no rule matches (and flag is enabled)
  off_variant   text not null,                        -- served when the flag is disabled
  json_schema   jsonb,                                -- validate json variants on write
  owner         text not null,                        -- team or person accountable
  expires_on    date,                                 -- release/experiment flags must have one
  description   text not null default '',
  archived_at   timestamptz,
  unique (project_id, key)
);

-- Per-environment state: on/off, ordered rules, rollout, salt.
create table flag_configs (
  flag_id         uuid not null references flags(id) on delete cascade,
  environment_id  uuid not null references flag_environments(id) on delete cascade,
  enabled         boolean not null default false,
  rules           jsonb not null default '[]',        -- ordered list, see evaluator
  fallthrough     jsonb not null,                     -- {"variant":"off"} or {"rollout":[{"variant":"on","weight":1000},...]}
  salt            text not null default encode(gen_random_bytes(8), 'hex'),
  version         int not null default 1,
  updated_at      timestamptz not null default now(),
  updated_by      text not null,
  last_evaluated_at timestamptz,                      -- written in batches from SDK metrics
  primary key (flag_id, environment_id)
);

create table segments (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references flag_projects(id) on delete cascade,
  key         text not null,
  rules       jsonb not null default '[]',            -- attribute conditions
  included    text[] not null default '{}',           -- explicit unit ids (keep small; big lists → separate table)
  excluded    text[] not null default '{}',
  unique (project_id, key)
);

create table sdk_keys (
  id             uuid primary key default gen_random_uuid(),
  environment_id uuid not null references flag_environments(id) on delete cascade,
  kind           text not null check (kind in ('server','client')),
  key_hash       bytea not null unique,                -- store hashed; show the key once
  prefix         text not null,                        -- 'fsk_live_ab12' for support lookups
  created_at     timestamptz not null default now(),
  revoked_at     timestamptz
);

create table flag_changes (                            -- audit + history + rollback source
  id             bigserial primary key,
  flag_id        uuid not null references flags(id),
  environment_id uuid references flag_environments(id),
  actor          text not null,
  action         text not null,                        -- 'toggle','rules','rollout','create','archive'
  before         jsonb,
  after          jsonb,
  reason         text,
  at             timestamptz not null default now()
);

create table scheduled_flag_changes (
  id             bigserial primary key,
  flag_id        uuid not null references flags(id),
  environment_id uuid not null references flag_environments(id),
  run_at         timestamptz not null,
  patch          jsonb not null,                       -- e.g. {"enabled": true} or new fallthrough weights
  created_by     text not null,
  approved_by    text,
  done_at        timestamptz
);
```

SDK keys: generate with a recognisable prefix and checksum, hash them, show once — same pattern as [[API Keys, Personal Access Tokens and Usage Quotas]]. **Client keys** only allow fetching evaluated values for one context; **server keys** can download full snapshots and must never ship in browsers, mobile apps, games or desktop apps.

## The evaluator (pure, deterministic, shared)

Write it once, unit-test it heavily, and use the same code on the server for client evaluation and in your Node SDK. Port to other languages with a **shared test-vector file** (JSON cases: context in → variant out) so every port agrees.

Not run — check before use. TypeScript, Node 22+/26 or Workers (uses Web Crypto-free hashing for sync speed).

```ts
// flags/evaluate.ts
export type Context = { targetingKey: string; [attr: string]: string | number | boolean | string[] | undefined };

type Op = "eq" | "neq" | "in" | "not_in" | "contains" | "starts_with" | "ends_with"
        | "gt" | "gte" | "lt" | "lte" | "semver_gte" | "semver_lt" | "before" | "after" | "in_segment";
type Condition = { attr: string; op: Op; value: unknown };
type Allocation = { variant: string } | { rollout: Array<{ variant: string; weight: number }>; bucketBy?: string };
type Rule = { id: string; conditions: Condition[]; serve: Allocation };   // all conditions AND-ed
type Segment = { key: string; rules: Condition[][]; included: string[]; excluded: string[] };  // OR of AND-groups

export type FlagConfig = {
  key: string; enabled: boolean; variants: Record<string, unknown>;
  offVariant: string; rules: Rule[]; fallthrough: Allocation; salt: string; version: number;
};
export type Snapshot = { environment: string; version: number; flags: Record<string, FlagConfig>; segments: Record<string, Segment> };
export type Resolution = { value: unknown; variant: string; reason: "DISABLED" | "TARGETING_MATCH" | "SPLIT" | "DEFAULT" | "ERROR"; ruleId?: string; flagVersion?: number };

// FNV-1a 32-bit: fast, stable across languages, good enough for bucketing (not for security).
function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(str)) { h ^= byte; h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/** 0..9999, sticky per (flag, salt, unit). */
export const bucket = (flagKey: string, salt: string, unit: string) => fnv1a(`${flagKey}:${salt}:${unit}`) % 10000;

function semverCmp(a: string, b: string): number {
  const pa = a.split(/[.+-]/).slice(0, 3).map(Number), pb = b.split(/[.+-]/).slice(0, 3).map(Number);
  for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return Math.sign(d); }
  return 0;
}

function matchCondition(c: Condition, ctx: Context, segments: Record<string, Segment>): boolean {
  if (c.op === "in_segment") {
    const seg = segments[String(c.value)];
    if (!seg) return false;
    if (seg.excluded.includes(ctx.targetingKey)) return false;
    if (seg.included.includes(ctx.targetingKey)) return true;
    return seg.rules.some((group) => group.every((g) => matchCondition(g, ctx, segments)));
  }
  const v = ctx[c.attr];
  if (v === undefined) return c.op === "neq" || c.op === "not_in";
  const list = Array.isArray(c.value) ? (c.value as unknown[]).map(String) : [String(c.value)];
  switch (c.op) {
    case "eq": return String(v) === String(c.value);
    case "neq": return String(v) !== String(c.value);
    case "in": return Array.isArray(v) ? v.some((x) => list.includes(String(x))) : list.includes(String(v));
    case "not_in": return Array.isArray(v) ? !v.some((x) => list.includes(String(x))) : !list.includes(String(v));
    case "contains": return String(v).includes(String(c.value));
    case "starts_with": return String(v).startsWith(String(c.value));
    case "ends_with": return String(v).endsWith(String(c.value));
    case "gt": return Number(v) > Number(c.value);
    case "gte": return Number(v) >= Number(c.value);
    case "lt": return Number(v) < Number(c.value);
    case "lte": return Number(v) <= Number(c.value);
    case "semver_gte": return semverCmp(String(v), String(c.value)) >= 0;
    case "semver_lt": return semverCmp(String(v), String(c.value)) < 0;
    case "before": return Date.parse(String(v)) < Date.parse(String(c.value));
    case "after": return Date.parse(String(v)) > Date.parse(String(c.value));
  }
}

function allocate(a: Allocation, flag: FlagConfig, ctx: Context): { variant: string; split: boolean } {
  if ("variant" in a) return { variant: a.variant, split: false };
  const unit = String(ctx[a.bucketBy ?? "targetingKey"] ?? ctx.targetingKey);
  const b = bucket(flag.key, flag.salt, unit);
  let acc = 0;
  for (const w of a.rollout) { acc += w.weight; if (b < acc) return { variant: w.variant, split: true }; }
  return { variant: a.rollout[a.rollout.length - 1].variant, split: true };   // weights should sum to 10000
}

export function evaluate(snapshot: Snapshot, key: string, ctx: Context): Resolution {
  const flag = snapshot.flags[key];
  if (!flag) return { value: undefined, variant: "", reason: "ERROR" };
  if (!flag.enabled) return { value: flag.variants[flag.offVariant], variant: flag.offVariant, reason: "DISABLED", flagVersion: flag.version };
  try {
    for (const rule of flag.rules) {
      if (rule.conditions.every((c) => matchCondition(c, ctx, snapshot.segments))) {
        const { variant, split } = allocate(rule.serve, flag, ctx);
        return { value: flag.variants[variant], variant, reason: split ? "SPLIT" : "TARGETING_MATCH", ruleId: rule.id, flagVersion: flag.version };
      }
    }
    const { variant, split } = allocate(flag.fallthrough, flag, ctx);
    return { value: flag.variants[variant], variant, reason: split ? "SPLIT" : "DEFAULT", flagVersion: flag.version };
  } catch {
    return { value: flag.variants[flag.offVariant], variant: flag.offVariant, reason: "ERROR", flagVersion: flag.version };
  }
}
```

Bucketing rules:
- **Unit** = what must see a consistent value: user id for user features, **org/team id** for B2B features (everyone in a workspace sees the same thing — `bucketBy: "orgId"`), device id for anonymous visitors, **guild id** for Discord bot features, **server/job id** for game-server-wide changes.
- Changing the **salt** reshuffles everyone — do it only when starting a fresh experiment.
- Weights in basis points (0–10000) avoid float rounding.

Python port for a FastAPI service or a discord.py bot — must reproduce the same buckets:

Not run — check before use. Python 3.12+.

```python
def fnv1a(s: str) -> int:
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return h

def bucket(flag_key: str, salt: str, unit: str) -> int:
    return fnv1a(f"{flag_key}:{salt}:{unit}") % 10000

# Shared test vector (commit it next to both implementations):
# assert bucket("new-editor", "9f2c4a1b", "user_123") == <value produced by the TS version>
```

## Delivery: snapshots, ETags and streaming

```text
Server SDK (API, worker, bot, game server)          Client (browser, mobile, desktop, game client)
  GET /sdk/v1/snapshot   (server key)                  POST /ofrep/v1/evaluate/flags  (client key + context)
    ← full rules, ETag "env:prod:v1842"                  ← evaluated values for THIS context only
  poll every 30–60 s with If-None-Match → 304           cache on disk; refresh on app start / every 5–15 min
  or GET /sdk/v1/stream (SSE) → "changed" → refetch      or SSE "changed" ping → re-POST
  evaluate locally in < 1 µs per call                    defaults in code if never fetched
```

Not run — check before use. Hono 4 on Node 26 or Workers; `postgres` driver.

```ts
// flags/routes.ts
import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { evaluate, type Snapshot, type Context } from "./evaluate";

declare function authSdkKey(header: string | undefined, kind: "server" | "client"): Promise<{ environmentId: string } | null>;
declare function loadSnapshot(environmentId: string): Promise<Snapshot>;      // cached in memory per version
declare function currentVersion(environmentId: string): Promise<number>;     // cheap: select version from flag_environments
declare function onEnvironmentChange(environmentId: string, cb: (v: number) => void): () => void;  // LISTEN/NOTIFY fan-out
declare function recordEvaluations(environmentId: string, keys: string[]): void;                   // batched last_evaluated_at

export const flagsApi = new Hono();

// 1) Server SDK snapshot with ETag
flagsApi.get("/sdk/v1/snapshot", async (c) => {
  const auth = await authSdkKey(c.req.header("Authorization"), "server");
  if (!auth) return c.json({ error: "unauthorized" }, 401);
  const v = await currentVersion(auth.environmentId);
  const etag = `"${auth.environmentId}:${v}"`;
  if (c.req.header("If-None-Match") === etag) return c.body(null, 304);
  const snap = await loadSnapshot(auth.environmentId);
  c.header("ETag", etag);
  c.header("Cache-Control", "private, no-cache");       // revalidate every time; 304s are cheap
  return c.json(snap);
});

// 2) Change stream: tiny "version changed" events, not the data
flagsApi.get("/sdk/v1/stream", async (c) => {
  const auth = await authSdkKey(c.req.header("Authorization") ?? `Bearer ${c.req.query("key")}`, "server");
  if (!auth) return c.json({ error: "unauthorized" }, 401);
  return streamSSE(c, async (stream) => {
    const off = onEnvironmentChange(auth.environmentId, (v) => { void stream.writeSSE({ event: "changed", data: String(v) }); });
    stream.onAbort(off);
    while (!stream.aborted) { await stream.writeSSE({ event: "ping", data: "" }); await stream.sleep(25_000); }
  });
});

// 3) OFREP bulk evaluation for clients: evaluated values only
flagsApi.post("/ofrep/v1/evaluate/flags", async (c) => {
  const auth = await authSdkKey(c.req.header("Authorization"), "client");
  if (!auth) return c.json({ errorCode: "UNAUTHORIZED" }, 401);
  const body = await c.req.json<{ context?: Context }>();
  const ctx = body.context;
  if (!ctx?.targetingKey || typeof ctx.targetingKey !== "string" || ctx.targetingKey.length > 200)
    return c.json({ errorCode: "TARGETING_KEY_MISSING" }, 400);

  const snap = await loadSnapshot(auth.environmentId);
  const clientFlags = Object.keys(snap.flags).filter((k) => isClientVisible(snap, k));  // opt-in per flag
  const flags = clientFlags.map((key) => {
    const r = evaluate(snap, key, sanitiseClientContext(ctx));
    return { key, value: r.value, variant: r.variant, reason: r.reason, metadata: { version: r.flagVersion ?? 0 } };
  });
  recordEvaluations(auth.environmentId, clientFlags);
  c.header("ETag", `"${auth.environmentId}:${snap.version}:${hashContext(ctx)}"`);
  return c.json({ flags });
});

declare function isClientVisible(s: Snapshot, key: string): boolean;
declare function hashContext(ctx: Context): string;
/** Clients may lie about attributes. Only accept attributes that are harmless to spoof (locale, appVersion, platform). */
function sanitiseClientContext(ctx: Context): Context {
  const { targetingKey, locale, appVersion, platform, country } = ctx;
  return { targetingKey, locale, appVersion, platform, country };
}
```

Important security rule: **client-supplied context is untrusted.** A browser can claim `plan: "enterprise"` or `email: "ceo@bigcorp.com"`. Either (a) evaluate client flags on **your** server with attributes looked up from the session (best), or (b) only use spoof-harmless attributes in client-visible flags. Never gate access to paid or admin features on a client-evaluated flag; the API must enforce it.

Change propagation: the admin write bumps `flag_environments.version` and runs `pg_notify('flags_env', environmentId || ':' || version)`; each API instance `LISTEN`s and pushes SSE `changed` events. Multi-instance fan-out pattern: [[API Styles and Realtime]].

## The admin write path

Not run — check before use.

```ts
// flags/admin.ts
import postgres from "postgres";
const sql = postgres(process.env.DATABASE_URL!);

export async function updateFlagConfig(opts: {
  flagId: string; environmentId: string; actor: string; reason: string;
  patch: Partial<{ enabled: boolean; rules: unknown[]; fallthrough: unknown }>;
  expectedVersion: number;
}) {
  return sql.begin(async (tx) => {
    const [cur] = await tx`select * from flag_configs where flag_id = ${opts.flagId} and environment_id = ${opts.environmentId} for update`;
    if (!cur) throw new Error("not_found");
    if (cur.version !== opts.expectedVersion) throw new Error("conflict");     // someone else edited
    validatePatch(opts.patch);                                                  // weights sum to 10000, variants exist, schema-valid JSON
    const next = { ...cur, ...opts.patch };
    await tx`update flag_configs set enabled = ${next.enabled}, rules = ${tx.json(next.rules)},
             fallthrough = ${tx.json(next.fallthrough)}, version = version + 1, updated_at = now(), updated_by = ${opts.actor}
             where flag_id = ${opts.flagId} and environment_id = ${opts.environmentId}`;
    const [env] = await tx`update flag_environments set version = version + 1 where id = ${opts.environmentId} returning version`;
    await tx`insert into flag_changes (flag_id, environment_id, actor, action, before, after, reason)
             values (${opts.flagId}, ${opts.environmentId}, ${opts.actor}, 'update', ${tx.json(cur)}, ${tx.json(next)}, ${opts.reason})`;
    await tx`select pg_notify('flags_env', ${opts.environmentId + ":" + env.version})`;   // delivered on commit
  });
}
declare function validatePatch(p: unknown): void;
```

Governance features worth adding early:
- **Reason required** on production changes; shown in the history.
- **Approvals** for production on flags tagged `critical` (a `pending_changes` row that a second person approves).
- **Scheduled changes** (`scheduled_flag_changes`) run by a job: "turn on the winter event at 2026-12-18T17:00Z", "ramp 5 % → 25 % → 50 % daily".
- **Rollback** = apply the `before` of a change as a new change (never delete history).
- Mirror important flag changes into the customer-visible or internal audit log — [[Audit Logs and Activity Feeds for B2B Apps]].

## Client SDKs: OpenFeature first

Not run — check before use. `@openfeature/server-sdk` 1.23.x (Node), `@openfeature/web-sdk` 1.10.x + `@openfeature/ofrep-web-provider` 0.2.x (browser). Provider names and options — **check** current docs.

```ts
// Node API or bot: in-process evaluation from the snapshot
import { OpenFeature, type Provider, type EvaluationContext, type ResolutionDetails } from "@openfeature/server-sdk";
import { evaluate, type Snapshot } from "./flags/evaluate";

class SnapshotProvider implements Provider {
  readonly metadata = { name: "own-flags-snapshot" } as const;
  readonly runsOn = "server" as const;
  private snap: Snapshot | null = null;
  private etag = "";

  async initialize() { await this.refresh(); setInterval(() => void this.refresh().catch(() => {}), 30_000).unref(); }
  private async refresh() {
    const res = await fetch(`${process.env.FLAGS_URL}/sdk/v1/snapshot`, {
      headers: { Authorization: `Bearer ${process.env.FLAGS_SERVER_KEY}`, ...(this.etag ? { "If-None-Match": this.etag } : {}) },
    });
    if (res.status === 304) return;
    if (!res.ok) throw new Error(`snapshot ${res.status}`);   // keep the last good snapshot
    this.snap = await res.json(); this.etag = res.headers.get("ETag") ?? "";
  }
  private resolve<T>(key: string, def: T, ctx: EvaluationContext): ResolutionDetails<T> {
    if (!this.snap || !ctx.targetingKey) return { value: def, reason: "DEFAULT" };
    const r = evaluate(this.snap, key, ctx as any);
    if (r.reason === "ERROR" || typeof r.value !== typeof def) return { value: def, reason: "ERROR" };
    return { value: r.value as T, variant: r.variant, reason: r.reason };
  }
  resolveBooleanEvaluation(k: string, d: boolean, c: EvaluationContext) { return Promise.resolve(this.resolve(k, d, c)); }
  resolveStringEvaluation(k: string, d: string, c: EvaluationContext) { return Promise.resolve(this.resolve(k, d, c)); }
  resolveNumberEvaluation(k: string, d: number, c: EvaluationContext) { return Promise.resolve(this.resolve(k, d, c)); }
  resolveObjectEvaluation<T>(k: string, d: T, c: EvaluationContext) { return Promise.resolve(this.resolve(k, d, c)); }
}

await OpenFeature.setProviderAndWait(new SnapshotProvider());
const flags = OpenFeature.getClient();
// usage
const on = await flags.getBooleanValue("new-editor", false, { targetingKey: user.id, orgId: user.orgId, plan: user.plan });
```

- **.NET**: `OpenFeature` NuGet + an OFREP or custom provider; or keep `Microsoft.FeatureManagement` with a custom `IFeatureDefinitionProvider` fed by the snapshot — see [[Configuration and Feature Flags]].
- **Python**: `openfeature-sdk` + a provider wrapping the Python evaluator.
- **Mobile/desktop/game clients**: call OFREP on start with the user/device context, **persist the result to disk**, use it immediately on next launch (stale-while-revalidate), and fall back to **compiled-in defaults**.

## Exposure events (if you run experiments)

An **exposure** = "this unit actually saw variant X of experiment Y at time T". Without exposures, experiment analysis is biased.
- Log an exposure when the code path **uses** the value, not when the snapshot loads.
- Deduplicate per `(unit, flag, variant)` per session/day in the SDK.
- Send to your analytics pipeline (`flag_exposures` table partitioned by day, or PostHog/warehouse). Schema: `unit_id, flag_key, variant, flag_version, rule_id, ts, platform`.
- Analysis belongs in a tool with proper statistics (GrowthBook, Statsig, a warehouse notebook) — [[Search and Analytics at Scale]].
- Respect consent: experiment exposure tracking of identified users is analytics; follow [[GDPR and Data Protection for Small Apps]] and the UK/EU/US consent rules in [[Web Analytics, Privacy and Cookie Consent]].

## Reliability rules
- **Defaults in code** for every flag; the service being down must equal "yesterday's behaviour".
- Server SDKs **keep the last good snapshot** in memory and optionally on disk (cold start without the service).
- Snapshot endpoint is cheap (served from memory per version; 304s dominate). Put it behind a CDN only if keyed by the SDK key (`Vary: Authorization` or per-key URLs) — **never** cache client evaluation responses publicly.
- Timeouts: SDK fetch timeout 2–3 s; initialisation must not block app start for more than that.
- Kill switches must be **fast**: SSE push + 30 s poll fallback; document the worst-case propagation time.
- Version gates (`min_supported_version`) are evaluated **per platform** and paired with a friendly "please update" screen — [[Over-the-air Updates and Release Channels]].

## Stale flag cleanup
- `expires_on` required for `release` and `experiment` kinds; a weekly job lists flags past expiry or with `last_evaluated_at` older than 30 days, and opens issues/sends a digest.
- Flags at 100 % (or 0 %) for 2+ weeks → remove the code path, then archive the flag.
- Code references: grep in CI for flag keys that no longer exist (and vice versa) — a simple script that fails the build on unknown keys.

## What great looks like
- [ ] Build-vs-buy decided with the table; OpenFeature SDKs in every app.
- [ ] Flags have kind, owner, description, expiry (release/experiment), safe code default.
- [ ] Deterministic bucketing with salt; correct bucketing unit (user, org, guild, device).
- [ ] Server SDKs evaluate locally from an ETag-cached snapshot; changes pushed via SSE with polling fallback.
- [ ] Clients get evaluated values only; rules, segments and PII never leave the server; client context sanitised.
- [ ] Separate server and client SDK keys, hashed at rest, revocable, per environment.
- [ ] Every change versioned, audited with actor and reason; optimistic concurrency; scheduled changes and approvals for critical flags.
- [ ] Clients cache the last values on disk and work offline with defaults.
- [ ] Exposure events deduplicated and analysed with real statistics (or no experiments).
- [ ] Stale-flag job and CI check for unknown/unused flag keys.
- [ ] Shared evaluator test vectors across languages.

## Worked example: remote config and kill switches for a mobile app

A habit-tracking app (Expo, iOS and Android) with a small Node API.

1. **Flags**: `paywall-v2` (release, 20 % rollout by user id), `disable-photo-sync` (ops kill switch), `min_supported_version` (config, JSON per platform: `{"ios":"3.4.0","android":"3.4.1"}`), `holiday-banner` (config with JSON schema: title, body, url, start/end).
2. **Service**: own small service (this note) in the existing Node API; Postgres tables above; admin screens inside the existing back-office ([[Admin Back-Office]]).
3. **App start**: show cached values instantly; POST `/ofrep/v1/evaluate/flags` with `{targetingKey: userId or installId, appVersion, platform, locale}`; persist results; refresh every 15 minutes in foreground.
4. **Version gate**: if `appVersion < min_supported_version[platform]`, show the update screen with store links. Server also rejects API calls from versions below a hard floor (header check), because clients can be modified.
5. **Kill switch**: `disable-photo-sync` flips on during a storage provider incident; the API checks the same flag server-side and returns `503` with a friendly message for sync calls — the client flag only hides the button.
6. **Rollout**: `paywall-v2` from 5 % → 20 % → 50 % over a week via scheduled changes; exposures logged when the paywall renders; analysis in the analytics tool; winner hard-coded and flag archived.
7. **Privacy**: client context excludes email and name; exposures tied to a pseudonymous id; consent respected for analytics in UK/EU.

## Worked example 2: live-ops config for a Roblox game and its Discord bot

A Roblox experience with a companion Discord bot wants to start seasonal events, tune drop rates and disable a broken feature across all servers without publishing a new place version.

1. **Service**: flagd with flags in a Git repo (PR review = approval), served by a small relay that exposes a **server snapshot** endpoint. No client-side evaluation: Roblox clients never call it.
2. **Roblox game servers**: a server Script calls `HttpService:GetAsync` for the snapshot every 60 seconds (with `If-None-Match` support via `RequestAsync` headers), keeps the last good copy, and evaluates in Luau using a port of the evaluator (bucket by `UserId` for player features, by `game.JobId` for server-wide experiments). Keep within Roblox HTTP request limits (**check** current per-server limits). Broadcast "refresh now" to all servers through `MessagingService` when a kill switch flips — see [[MemoryStore and MessagingService]].
3. **Event start**: `winter-event` scheduled change at 2026-12-18T17:00Z; servers pick it up within 60 s; players already in a server see the event start live (client receives state via RemoteEvents, never the rules).
4. **Drop rates**: `drop-rates` JSON config validated against a schema (sum of weights = 100 %) on write; values must still respect Roblox's paid random item disclosure rules — see [[Analytics, Live Ops and Events]].
5. **Discord bot**: uses the same snapshot with OpenFeature Node SDK to show "Winter event is live!" and to gate a new `/trade` command to 10 % of guilds (`bucketBy: guildId`).
6. **Safety**: the snapshot endpoint uses a server key stored in Roblox Secrets (not in scripts); if the endpoint fails, servers run on compiled defaults — the game never depends on the flag service to start.

Roblox specifics: [[DataStores, Session Locking and ProfileStore]] for persistence; HTTP and secrets guidance in the Roblox Development section.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| `Math.random() < 0.1` for a 10 % rollout | Users flip between variants on every request | Hash-based sticky buckets |
| Sends all flag rules and segment lists to the browser | Leaks customer names, emails, plans, internal codenames | Evaluate on the server; client gets values only |
| Trusts `plan`/`role` from client context | Users spoof attributes to unlock features | Server-side attributes from the session; enforce access in the API |
| Uses flags as the source of truth for paid features | Flags get flipped/cleaned up; customers lose what they paid for | Entitlements from billing; flags only for rollout |
| Fetches flags on every request synchronously | Latency and an outage dependency on every call | Local evaluation from a cached snapshot |
| No default value in code | Service outage changes behaviour | Every call passes a safe default |
| Changes salt or bucketing unit mid-rollout | Reshuffles users, breaks experiments | Keep salt stable; new experiment = new salt |
| Buckets B2B features per user | Half a team sees the feature, half does not | `bucketBy: orgId` |
| Logs exposures on snapshot load | Inflated, biased experiment data | Log when the value is used; dedupe |
| No audit or reason on production changes | No one knows why checkout broke at 17:02 | Versioned changes with actor + reason, visible history |
| Ships the server SDK key in a mobile/desktop/game client | Full rules downloadable by anyone | Client keys + server-side evaluation |
| Never deletes flags | Thousands of dead branches | Expiry, last-evaluated tracking, cleanup job |

## FAQ

**How fast should a kill switch take effect?** Seconds for server SDKs with SSE; under a minute with polling. Mobile/desktop clients: next foreground refresh — so always enforce kill switches **server-side** too.

**Where do I store big allow-lists (10,000 customer IDs)?** In a separate table and evaluate on the server with a lookup, or as a segment that server SDKs fetch as a compressed set. Never in client payloads.

**Can I evaluate flags at the edge (Cloudflare Workers)?** Yes: cache the snapshot in memory/KV per isolate and evaluate per request; refresh with ETag. Keep the evaluator dependency-free.

**What about per-tenant config ("this workspace has SSO enabled")?** That is product configuration or entitlement, stored with the tenant — see [[Multi-Tenant and Team Accounts]]. Flags can gate the *rollout* of the SSO feature itself.

**Do I need environments?** At least `development` and `production`; add `staging` if you have one. Flags exist in all environments with independent state.

**GDPR for flag contexts?** Contexts often contain personal data (user id, country). Keep them out of logs, do not store evaluation contexts long-term, and list the vendor as a processor if hosted. UK/EU and US privacy basics: [[GDPR and Data Protection for Small Apps]].

### More FAQ

**How do I test code behind flags?** Inject an in-memory OpenFeature provider (`InMemoryProvider`) in tests and cover both variants; see [[Configuration and Feature Flags]] (testing section).

**How many flags is too many?** Count *active release flags* per team: more than ~20 means cleanup is not happening.

## Pitfalls
- **Rule order bugs**: rules evaluate top to bottom; an early broad rule (`country in [GB]`) shadows a later specific one. Show order clearly in the UI and test with the "evaluate as user X" debugger.
- **Weights not summing to 10000** silently over-serve the last variant — validate on write.
- **JSON config drift**: validate JSON variants against `json_schema` on write and in clients (zod/pydantic).
- **Clock-based rules** (`after: date`) depend on server clocks — fine on servers, unreliable on clients.
- **SSE through proxies** buffers events — disable buffering (`X-Accel-Buffering: no` on nginx) and send heartbeats.
- **Snapshot size** grows with segments; split big segments out, gzip responses.
- **Thundering herd** after a change: all SDKs refetch at once; add 0–2 s jitter on `changed` events.

## Unverified / changes fast
- Unleash licensing (v8+ AGPLv3 source; Apache-2.0 Docker images) and **Edge OSS end of life 2026-12-31** — from Unleash docs/blog via search, 2026-12-01; **check** before planning.
- GrowthBook self-host terms ("unlimited") and versions (5.x in 2026) — vendor statements; **check**.
- OpenFeature package versions: `@openfeature/server-sdk` 1.23.0, `@openfeature/web-sdk` 1.10.0, `@openfeature/react-sdk` 1.2.1, `@openfeature/ofrep-web-provider` 0.4.3, `@openfeature/flagd-provider` 0.18.0 (npm, 2026-12-01).
- OFREP request/response shape (`/ofrep/v1/evaluate/flags`, `{flags:[{key,value,variant,reason,metadata}]}`, ETag support) — from the OpenFeature OFREP spec as remembered; **check** github.com/open-feature/protocol.
- Vendor pricing (LaunchDarkly, ConfigCat, Statsig, PostHog) — not checked.
- Roblox HttpService limits and Secrets store details — **check** current Roblox docs.

## Real-world references
- **OpenFeature** (CNCF): vendor-neutral flag API and OFREP remote evaluation protocol.
- **LaunchDarkly** architecture write-ups: streaming flag updates, relay proxy, server vs client-side SDK keys.
- **GitHub** and **Etsy** engineering on feature flags and continuous deployment; GitHub's Flipper-era practices.
- **Facebook Gatekeeper** and **Uber Flipr** papers/talks: large-scale config with staged rollouts.
- **Knight Capital 2012**: reused flag repurposed on servers with old code → $440M loss in 45 minutes — the cautionary tale for flag hygiene ([[Postmortems - Outages, Data Loss and Bad Deploys]]).

## Sources
- OpenFeature docs and specification (openfeature.dev), OFREP repository — concepts, provider interface; checked from prior knowledge, versions via npm 2026-12-01.
- Unleash docs "Availability" and blog "Unleash moving to AGPLv3" — Edge OSS EOL date, v8 licence; via search 2026-12-01.
- GrowthBook, PostHog, ConfigCat comparison posts on open-source flag tools — vendor-authored; used for positioning only (2026).
- npm registry — package versions, 2026-12-01.
- FNV-1a hash specification (Fowler–Noll–Vo) — stable.

## Related
- [[Backend & Data MOC]] · [[Configuration and Feature Flags]] · [[Admin Back-Office]] · [[Audit Logs and Activity Feeds for B2B Apps]]
- [[API Keys, Personal Access Tokens and Usage Quotas]] · [[API Styles and Realtime]] · [[Caching and Scaling Just Enough]] · [[Background Jobs and Queues]]
- [[Analytics Crash Reporting and Experiments]] · [[Pricing Experiments and A-B Tests for a Solo Product]] · [[Search and Analytics at Scale]]
- [[Multi-Tenant and Team Accounts]] · [[Over-the-air Updates and Release Channels]] · [[Analytics, Live Ops and Events]] · [[MemoryStore and MessagingService]]
- [[Node and TypeScript APIs with Hono and Fastify]] · [[Python FastAPI Backend Zero to Deployed]] · [[GDPR and Data Protection for Small Apps]]
