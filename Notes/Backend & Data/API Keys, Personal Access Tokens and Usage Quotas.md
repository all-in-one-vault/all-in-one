---
created: 2026-12-01
updated: 2026-12-01
tags: [software, backend, api-keys, personal-access-tokens, public-api, scopes, rate-limiting, quotas, usage-metering, secret-scanning]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Give customers and developers credentials for your public API the safe way: secret vs publishable keys vs personal access tokens vs service accounts vs OAuth apps, a scannable key format (prefix + 128-bit random + CRC32 checksum, GitHub-style), hashed storage and show-once UX, scopes, expiry, rotation with overlap, last-used tracking, verification middleware with cheap checksum rejection and a revocation-aware cache, per-key and per-org rate limits (GCRA on Valkey/Redis or Postgres), monthly quotas and usage metering into billing, the GitHub secret-scanning partner flow for auto-revocation, and a developer-portal checklist — with TypeScript, Python and SQL."
use-when: ["adding API keys or personal access tokens so customers can call your API", "designing a key format that leaks can be detected and revoked automatically", "storing and verifying keys without keeping plaintext secrets", "adding scopes, expiry, rotation and last-used info to keys", "rate limiting and enforcing plan quotas per key and per organisation", "metering API usage for usage-based billing"]
stack: [typescript, node, hono, postgres, valkey, redis, python, stripe]
level: intermediate
verified: 2026-12-01
---

# API Keys, Personal Access Tokens and Usage Quotas

> [!summary] TL;DR
> - **Pick the credential by who is calling**: a customer's **server** → secret API key owned by the **organisation**; a human scripting their own account (CLI, CI) → **personal access token** that expires; a third-party app acting for users → **OAuth** (not keys); browser/mobile code → **publishable key** that grants nothing secret.
> - **Key format**: `acme_live_` + ≥ 128 bits of random base62 + a **6-character CRC32 checksum** (GitHub's design). The prefix makes leaks findable (and eligible for GitHub's secret scanning partner programme, which asks for a unique prefix, high entropy and a 32-bit checksum); the checksum lets you reject typos and fakes **before** touching the database.
> - **Store only a hash** (SHA-256 or HMAC-SHA-256 with a server-side pepper is enough for high-entropy keys — no bcrypt needed), show the key **once**, keep a display prefix + last 4 characters, and look up by hash.
> - **Every key has**: owner org, creator, name, scopes, environment (live/test), expiry (PATs: required), `last_used_at`, revocation, and an audit trail. Rotation = create new, deploy, revoke old (two keys active during overlap).
> - **Rate limit ≠ quota**: rate limits protect the service (requests per second/minute, GCRA or token bucket, per key **and** per org); quotas enforce the plan (units per month). Return `429` with `Retry-After`; meter usage idempotently and send it to billing.
> - **Leaked keys**: accept GitHub secret-scanning alerts on a verified endpoint, auto-revoke or flag, email the owner.

## Use this note when
- Launching a public/developer API, a CLI that needs credentials, a Zapier-style integration, or game servers/bots that post to your API.
- Adding usage limits per plan or metered (usage-based) billing.
- Hardening an existing "API key in a `users.api_key` column" design.
- Wrong note? Signing users in (sessions, OAuth/OIDC, PKCE, device flow): [[Auth Protocols OAuth OIDC JWT and Passkeys]]. Choosing an auth provider: [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]. General API hardening (BOLA, mass assignment, SSRF): [[API Security Hardening Checklist]]. Protecting **your** third-party AI/vendor keys and spend: [[Keys, Cost Control and Abuse Prevention for Paid Apps]]. Billing mechanics for metered plans: [[Payments Backend Deep Dive - Stripe Paddle and Polar]]. Public API design and versioning: [[Designing APIs and SDKs]] and [[API Styles and Realtime]]. Embeds with publishable keys: [[Embeddable Widgets and Script Snippets for Other Websites]].

## Credential types

| Credential | Represents | Lifetime | Where it lives | Scopes | Example |
|---|---|---|---|---|---|
| **Secret API key** | An organisation (not a person) | Until rotated/revoked; optional expiry | Customer's server env/secret manager | Org-level scopes, often "restricted keys" | Stripe `sk_live_…` |
| **Restricted key** | Org, with a subset of scopes | Same | Same | Narrow (`invoices:read`) | Stripe restricted keys |
| **Publishable key** | An org's public client | Long | In browser/mobile code | Only public, non-sensitive operations + origin checks | Stripe `pk_live_…`, widget keys |
| **Personal access token (PAT)** | One user's access in one org | **Must expire** (30/90/365 days) | Developer's machine, CI secrets | Subset of the user's permissions; dies when the user leaves | GitHub fine-grained PATs |
| **Service account / machine user** | A non-human identity in the org | Long; keys rotate | Customer infra | Role-based | GCP service accounts |
| **OAuth access token** | A third-party app acting for a user | Short + refresh | Third-party server | Consent-based | "Connect to Slack" |
| **Signed request / mTLS** | A server with a key pair | Cert lifetime | HSM/secret manager | — | High-security B2B, webhooks |

Rules of thumb:
- **Keys belong to organisations**, created by a user who is recorded. When that user leaves, org keys keep working (integrations do not break), PATs die.
- Third-party developers building apps for *other* customers must use **OAuth**, never ask customers to paste keys into someone else's app.
- **Test and live** keys are separate (`acme_test_…`), hit separate data, and cannot move money or send real emails.

## Key format

```text
acme_live_4Vb9rQ2mZk7XcP1sL0dTyH8wNfE3uJaG_1x9KpQ
└─┬┘ └┬─┘ └──────────────┬──────────────┘ └──┬──┘
prefix env        32 chars base62 (~190 bits)  6 chars base62 CRC32 of everything before it
```

- **Prefix** (`acme_`): unique to your company/product so scanners and humans recognise it. Separate prefixes per type help support and scanning: `acme_live_`, `acme_test_`, `acmepat_`, `acmepk_` (publishable).
- **Random part**: from a CSPRNG, ≥ 128 bits (22+ base62 chars); 32 chars gives ~190 bits.
- **Checksum**: CRC32 of the prefix + random part, base62-encoded and padded to 6 characters. Not security — it catches typos and lets scanners discard random lookalike strings offline without calling you (GitHub reports far fewer false positives with prefix + checksum).
- **Underscores** (not hyphens) so double-click selects the whole token in most UIs.
- Publish a **regex** in your docs: `acme_(live|test)_[0-9A-Za-z]{32}_[0-9A-Za-z]{6}` (the checksum separator `_` is your choice; GitHub's own tokens append the checksum without a separator).

Not run — check before use. Node 22+/26, no dependencies.

```ts
// keys/format.ts
import { randomBytes, createHash, createHmac, timingSafeEqual } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

function randomBase62(length: number): string {
  // Rejection sampling: no modulo bias.
  let out = "";
  while (out.length < length) {
    for (const b of randomBytes(length * 2)) {
      if (b < 248) out += ALPHABET[b % 62];            // 248 = 62 * 4
      if (out.length === length) break;
    }
  }
  return out;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
export function crc32(s: string): number {
  let c = 0xffffffff;
  for (const b of Buffer.from(s, "utf8")) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function crcBase62(n: number): string {
  let s = "";
  do { s = ALPHABET[n % 62] + s; n = Math.floor(n / 62); } while (n > 0);
  return s.padStart(6, "0");                           // 62^6 > 2^32
}

export type KeyKind = "live" | "test" | "pat";
const PREFIX: Record<KeyKind, string> = { live: "acme_live_", test: "acme_test_", pat: "acmepat_" };
const KEY_RE = /^(acme_live_|acme_test_|acmepat_)([0-9A-Za-z]{32})_([0-9A-Za-z]{6})$/;

export function generateKey(kind: KeyKind): { plaintext: string; displayPrefix: string; last4: string } {
  const body = PREFIX[kind] + randomBase62(32);
  const plaintext = `${body}_${crcBase62(crc32(body))}`;
  return { plaintext, displayPrefix: PREFIX[kind] + body.slice(PREFIX[kind].length, PREFIX[kind].length + 4), last4: plaintext.slice(-4) };
}

/** Cheap offline check: shape + checksum. Rejects garbage before any DB/cache lookup. */
export function looksValid(token: string): boolean {
  const m = KEY_RE.exec(token);
  if (!m) return false;
  return crcBase62(crc32(m[1] + m[2])) === m[3];
}

/** Hash for storage and lookup. Pepper lives in the secret manager, not the DB. */
export function hashKey(token: string): Buffer {
  return createHmac("sha256", process.env.API_KEY_PEPPER!).update(token).digest();
}

export const safeEqual = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
```

Why HMAC/SHA-256 and not bcrypt/Argon2: password hashing is slow on purpose because passwords are guessable. A 190-bit random key is not; a fast hash is enough and lets you look keys up by an indexed hash in microseconds. The pepper means a stolen database alone cannot be used to test candidate keys.

Python equivalent for a FastAPI service (must produce identical checksums — share a test vector):

Not run — check before use. Python 3.12+.

```python
import hmac, hashlib, os, secrets, zlib

ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"

def _b62(n: int, width: int = 6) -> str:
    s = ""
    while True:
        n, r = divmod(n, 62)
        s = ALPHABET[r] + s
        if n == 0:
            break
    return s.rjust(width, "0")

def generate_key(prefix: str = "acme_live_") -> str:
    body = prefix + "".join(secrets.choice(ALPHABET) for _ in range(32))
    return f"{body}_{_b62(zlib.crc32(body.encode()) & 0xFFFFFFFF)}"

def hash_key(token: str) -> bytes:
    return hmac.new(os.environ["API_KEY_PEPPER"].encode(), token.encode(), hashlib.sha256).digest()
```

## Schema

Not run — check before use. Postgres 16–19.

```sql
create table api_keys (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references orgs(id) on delete cascade,
  kind           text not null check (kind in ('live','test','pat','publishable')),
  name           text not null check (length(name) between 1 and 100),   -- "Production server", "GitHub Actions"
  key_hash       bytea not null unique,
  display_prefix text not null,                                           -- "acme_live_4Vb9"
  last4          text not null,
  scopes         text[] not null,                                         -- {'projects:read','invoices:write'}
  user_id        uuid references users(id) on delete cascade,             -- PATs: the person; null for org keys
  created_by     uuid not null references users(id),
  created_at     timestamptz not null default now(),
  expires_at     timestamptz,                                             -- required for PATs (check below)
  last_used_at   timestamptz,
  last_used_ip   inet,
  revoked_at     timestamptz,
  revoked_reason text,                                                    -- 'user', 'leaked', 'member_removed', 'rotation'
  allowed_cidrs  cidr[],                                                  -- optional IP allow-list
  check (kind <> 'pat' or (user_id is not null and expires_at is not null))
);
create index api_keys_org on api_keys (org_id) where revoked_at is null;

-- Usage: one row per key per minute bucket (aggregate later); or per org per day for billing.
create table api_usage_minutely (
  key_id    uuid not null,
  org_id    uuid not null,
  bucket    timestamptz not null,           -- date_trunc('minute', now())
  requests  int not null default 0,
  units     bigint not null default 0,      -- billable units (e.g. tokens, images, rows)
  errors    int not null default 0,
  primary key (key_id, bucket)
);

create table org_quota_periods (
  org_id        uuid not null,
  period_start  date not null,              -- billing period start
  units_used    bigint not null default 0,
  units_limit   bigint not null,            -- from the plan; null-equivalent = huge for unlimited
  primary key (org_id, period_start)
);
```

Key creation (authorised users only, audited):

```ts
// keys/create.ts
import { generateKey, hashKey } from "./format";

export async function createKey(tx: any, actor: { userId: string; orgId: string; scopes: string[] },
  input: { name: string; kind: "live" | "test" | "pat"; scopes: string[]; expiresInDays?: number }) {
  // A user can never mint a key with more power than they have.
  const notAllowed = input.scopes.filter((s) => !actor.scopes.includes(s));
  if (notAllowed.length) throw new Error(`scopes_not_permitted:${notAllowed.join(",")}`);
  if (input.kind === "pat" && !input.expiresInDays) throw new Error("pat_requires_expiry");
  const days = Math.min(input.expiresInDays ?? 0, 366);

  const { plaintext, displayPrefix, last4 } = generateKey(input.kind);
  const [row] = await tx`
    insert into api_keys (org_id, kind, name, key_hash, display_prefix, last4, scopes, user_id, created_by, expires_at)
    values (${actor.orgId}, ${input.kind}, ${input.name}, ${hashKey(plaintext)}, ${displayPrefix}, ${last4},
            ${input.scopes}, ${input.kind === "pat" ? actor.userId : null}, ${actor.userId},
            ${days ? new Date(Date.now() + days * 86_400_000) : null})
    returning id, name, display_prefix, last4, scopes, expires_at, created_at`;
  // audit(tx, { action: "api_key.created", targets: [{type:"api_key", id: row.id, name: row.name}], ... })
  return { ...row, key: plaintext };     // the ONLY time the plaintext leaves the server
}
```

Audit trail for key lifecycle events: [[Audit Logs and Activity Feeds for B2B Apps]].

## Verification middleware

Not run — check before use. Hono 4; cache in process memory with a short TTL and pub/sub invalidation on revoke.

```ts
// keys/middleware.ts
import type { MiddlewareHandler } from "hono";
import { looksValid, hashKey } from "./format";

type KeyCtx = { keyId: string; orgId: string; userId: string | null; scopes: string[]; kind: string; cidrs: string[] | null };
declare function findKeyByHash(hash: Buffer): Promise<(KeyCtx & { expiresAt: Date | null; revokedAt: Date | null }) | null>;
declare function ipAllowed(ip: string, cidrs: string[]): boolean;
declare function touchLastUsed(keyId: string, ip: string): void;      // batched: write at most once per minute per key

const cache = new Map<string, { value: Awaited<ReturnType<typeof findKeyByHash>>; until: number }>();
export function invalidateKey(hashHex: string) { cache.delete(hashHex); }  // called from a LISTEN/pub-sub handler on revoke

export const requireApiKey = (...needed: string[]): MiddlewareHandler<{ Variables: { key: KeyCtx } }> => async (c, next) => {
  const auth = c.req.header("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token || !looksValid(token)) {
    return c.json({ type: "https://docs.acme.dev/errors/invalid-api-key", title: "Invalid API key", status: 401 }, 401,
                  { "WWW-Authenticate": 'Bearer error="invalid_token"' });
  }
  const hash = hashKey(token);
  const hex = hash.toString("hex");
  let hit = cache.get(hex);
  if (!hit || hit.until < Date.now()) {
    hit = { value: await findKeyByHash(hash), until: Date.now() + 30_000 };   // 30 s: revocation latency bound
    cache.set(hex, hit);
  }
  const k = hit.value;
  const now = new Date();
  if (!k || k.revokedAt || (k.expiresAt && k.expiresAt < now)) {
    return c.json({ title: "API key revoked or expired", status: 401 }, 401);
  }
  const ip = c.req.header("CF-Connecting-IP") ?? c.req.header("X-Forwarded-For")?.split(",")[0]?.trim() ?? "";
  if (k.cidrs?.length && !ipAllowed(ip, k.cidrs)) return c.json({ title: "IP not allowed for this key", status: 403 }, 403);

  const missing = needed.filter((s) => !k.scopes.includes(s) && !k.scopes.includes(s.split(":")[0] + ":*"));
  if (missing.length) {
    return c.json({ title: "Insufficient scope", status: 403, detail: `Requires: ${missing.join(", ")}` }, 403,
                  { "WWW-Authenticate": `Bearer error="insufficient_scope", scope="${missing.join(" ")}"` });
  }
  c.set("key", k);
  touchLastUsed(k.keyId, ip);
  await next();
};

// usage
// app.get("/v1/projects", requireApiKey("projects:read"), listProjects)
```

Then, inside handlers, **still** check object-level access: the key's `orgId` must own every resource it touches (BOLA). PATs additionally get the **current** permissions of their user — if the user was demoted, the PAT is demoted too (intersect token scopes with live user permissions on each request, cached briefly). See [[API Security Hardening Checklist]] and [[Multi-Tenant and Team Accounts]].

Trust only the client-IP header your platform sets (`CF-Connecting-IP` behind Cloudflare, the last proxy hop otherwise); a raw `X-Forwarded-For` is spoofable.

## Scopes

| Pattern | Example | Notes |
|---|---|---|
| `resource:action` | `projects:read`, `projects:write`, `invoices:read` | Default. Keep the list short and documented |
| Wildcards | `projects:*` | Convenient; avoid a global `*` except for owner-created "full access" keys with a warning |
| Resource-scoped | Key limited to `project_id in (…)` | Store as a separate `api_key_resources` table; check in handlers |
| Read-only by default | New keys preselect read scopes | Nudges least privilege |
| Sensitive scopes | `billing:write`, `members:write`, `audit_log:read` | Require owner role to grant; show a red warning |

Scope changes after creation: allow **reducing** scopes in place; **adding** scopes should create a new key (forces a deliberate rotation and keeps the audit trail clean).

## Rotation, expiry and revocation

| Event | What happens |
|---|---|
| Planned rotation | Create key B → customer deploys B → monitor `last_used_at` of A drops to zero → revoke A. UI shows "A last used 3 days ago" to make this safe |
| PAT expiry | Email at 7 days and 1 day before; expired PATs return 401 with a clear message and a link to regenerate |
| Member removed from org | Revoke all their PATs immediately; org keys they created keep working (they belong to the org) but are flagged for review |
| Leaked key | Revoke (or "compromised" state that blocks writes), email owners, audit event, show in dashboard |
| Inactive keys | Warn after 90 days unused; optional org policy "auto-revoke after N days unused" |
| Org-wide policy | Enterprise setting: max PAT lifetime, required IP allow-lists, disallow full-access keys |

Revocation must propagate within your cache TTL; publish revocations (Postgres `NOTIFY` or Valkey pub/sub) so instances drop cached entries immediately.

## Rate limits vs quotas vs usage metering

| Concept | Protects | Window | Typical numbers | Response |
|---|---|---|---|---|
| **Rate limit** | Your service from bursts | Seconds–minutes | 10–100 req/s per key; 2–5× per org | `429`, `Retry-After`, rate-limit headers |
| **Concurrency limit** | Expensive endpoints (exports, AI) | In-flight | 2–10 concurrent per org | `429` or queue |
| **Quota** | Your margins / plan fairness | Billing period | 10k requests/month Free, 1M Pro | `429` or `402`-style error with upgrade link; or allow overage billed |
| **Metering** | Billing accuracy | Continuous | Units per request (tokens, images, rows) | None; appears on the invoice |

### GCRA rate limiter on Valkey/Redis

GCRA (generic cell rate algorithm) is a token bucket in one timestamp per key: smooth, burst-tolerant, one round trip.

Not run — check before use. Valkey 8/9 or Redis 7/8, `iovalkey`/`ioredis` client.

```ts
// limits/gcra.ts
import Redis from "iovalkey";            // or "ioredis"
const redis = new Redis(process.env.VALKEY_URL!);

// KEYS[1]=key; ARGV: now_ms, emission_interval_ms (period/limit), burst_tolerance_ms (interval*(burst-1)), cost
const GCRA = `
local tat = tonumber(redis.call('GET', KEYS[1]) or ARGV[1])
local now = tonumber(ARGV[1]); local interval = tonumber(ARGV[2]); local tolerance = tonumber(ARGV[3]); local cost = tonumber(ARGV[4])
if tat < now then tat = now end
local new_tat = tat + interval * cost
local allow_at = new_tat - tolerance - interval
if now < allow_at then
  return {0, allow_at - now, 0}
end
redis.call('SET', KEYS[1], new_tat, 'PX', math.ceil(new_tat - now + interval))
local remaining = math.floor((tolerance + interval - (new_tat - now)) / interval)
return {1, 0, remaining}`;

export async function rateLimit(id: string, limit: number, periodMs: number, burst = limit, cost = 1) {
  const interval = periodMs / limit;
  const [allowed, retryMs, remaining] = (await redis.eval(
    GCRA, 1, `rl:${id}`, Date.now(), interval, interval * (burst - 1), cost)) as [number, number, number];
  return { allowed: allowed === 1, retryAfterSec: Math.ceil(retryMs / 1000), remaining: Math.max(0, remaining) };
}
```

```ts
// limits/middleware.ts — after requireApiKey
app.use("/v1/*", async (c, next) => {
  const k = c.get("key");
  const perKey = await rateLimit(`key:${k.keyId}`, 50, 1000, 100);          // 50 rps, bursts to 100
  const perOrg = await rateLimit(`org:${k.orgId}`, 150, 1000, 300);
  const r = !perKey.allowed ? perKey : perOrg;
  c.header("RateLimit-Policy", `"key";q=50;w=1, "org";q=150;w=1`);           // IETF draft field syntax (check current draft)
  c.header("RateLimit", `"key";r=${perKey.remaining};t=${perKey.retryAfterSec}`);
  if (!perKey.allowed || !perOrg.allowed) {
    c.header("Retry-After", String(Math.max(1, r.retryAfterSec)));
    return c.json({ type: "https://docs.acme.dev/errors/rate-limited", title: "Too many requests", status: 429 }, 429);
  }
  await next();
});
```

No Valkey? A Postgres-only limiter works at small scale (an `UPDATE … RETURNING` on a per-key row with GCRA maths), or use your platform's limiter (Cloudflare rate limiting rules/bindings). Fail **open** for rate limits if the limiter store is down (log loudly), fail **closed** for quotas that cost you money. More: [[Caching and Scaling Just Enough]] and [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]].

### Quotas and metering

Not run — check before use.

```ts
// limits/quota.ts — reserve units before expensive work; settle after
export async function reserveUnits(sql: any, orgId: string, periodStart: string, units: number) {
  const [row] = await sql`
    update org_quota_periods
       set units_used = units_used + ${units}
     where org_id = ${orgId} and period_start = ${periodStart}
       and units_used + ${units} <= units_limit
    returning units_used, units_limit`;
  return row ?? null;            // null = over quota (or no period row) → 429 with upgrade link, or allow overage per plan
}

export async function recordUsage(sql: any, keyId: string, orgId: string, units: number, isError: boolean) {
  await sql`
    insert into api_usage_minutely (key_id, org_id, bucket, requests, units, errors)
    values (${keyId}, ${orgId}, date_trunc('minute', now()), 1, ${units}, ${isError ? 1 : 0})
    on conflict (key_id, bucket) do update
      set requests = api_usage_minutely.requests + 1,
          units    = api_usage_minutely.units + excluded.units,
          errors   = api_usage_minutely.errors + excluded.errors`;
}
```

At higher volume, increment counters in Valkey (`HINCRBY usage:{org}:{minute} units n`) and flush to Postgres every minute with a job; the hot row per key per minute otherwise becomes a lock hotspot.

Billing: a job sums usage per org per hour/day and reports it to the billing provider with an **idempotency identifier** (`org:{id}:hour:{ts}`) — e.g. Stripe Billing **meter events** (`identifier` field dedupes). Never report from the request path. Details and credit-ledger alternative: [[Payments Backend Deep Dive - Stripe Paddle and Polar]] and [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]].

## Leaked keys: secret scanning

1. **Your format makes leaks findable**: prefix + checksum + published regex.
2. **Join GitHub's secret scanning partner programme** (email `secret-scanning@github.com`; requirements include a unique prefix, high-entropy random strings and a 32-bit checksum, a regex, a test account and a verification endpoint). GitHub then POSTs found tokens from public repositories, gists and packages to your endpoint.
3. **Verify GitHub's signature** (ECDSA P-256 with SHA-256; public keys at `https://api.github.com/meta/public_keys/secret_scanning`, selected by the `Github-Public-Key-Identifier` header, signature in `Github-Public-Key-Signature`).
4. Look up each token by hash; revoke or mark compromised; email org owners; audit event; respond quickly.

Not run — check before use. Node 22+/26; header names and payload shape — **check** GitHub's partner docs.

```ts
// keys/secret-scanning.ts
import { createVerify } from "node:crypto";
import { Hono } from "hono";
import { hashKey, looksValid } from "./format";

let keysCache: { at: number; keys: Array<{ key_identifier: string; key: string; is_current: boolean }> } | null = null;
async function githubKeys() {
  if (keysCache && Date.now() - keysCache.at < 3600_000) return keysCache.keys;
  const res = await fetch("https://api.github.com/meta/public_keys/secret_scanning", { headers: { "User-Agent": "acme-secret-scanning" } });
  const body = await res.json() as { public_keys: Array<{ key_identifier: string; key: string; is_current: boolean }> };
  keysCache = { at: Date.now(), keys: body.public_keys };
  return body.public_keys;
}

export const scanning = new Hono();
scanning.post("/internal/github/secret-scanning", async (c) => {
  const raw = await c.req.text();                                         // verify the exact bytes
  const kid = c.req.header("Github-Public-Key-Identifier") ?? "";
  const sig = c.req.header("Github-Public-Key-Signature") ?? "";
  const pub = (await githubKeys()).find((k) => k.key_identifier === kid);
  if (!pub) return c.text("unknown key", 400);
  const ok = createVerify("SHA256").update(raw).verify(pub.key, sig, "base64");
  if (!ok) return c.text("bad signature", 401);

  const matches = JSON.parse(raw) as Array<{ token: string; type: string; url: string; source: string }>;
  const results = [];
  for (const m of matches) {
    if (!looksValid(m.token)) { results.push({ token_raw: m.token, token_type: m.type, label: "false_positive" }); continue; }
    const revoked = await revokeByHash(hashKey(m.token), "leaked", m.url);   // emails owners + audit event
    results.push({ token_raw: m.token, token_type: m.type, label: revoked ? "true_positive" : "false_positive" });
  }
  return c.json(results);
});
declare function revokeByHash(h: Buffer, reason: string, url: string): Promise<boolean>;
```

Also: run your own scanning in CI (gitleaks/trufflehog with your regex), never log full keys (log `display_prefix` + `last4`), and redact `Authorization` headers in request logs ([[Observability Logs Metrics Traces and Uptime]]).

## Developer portal checklist (the UI)
- Create key: name, environment (live/test), scopes (read-only preselected), expiry (required for PATs), optional IP allow-list.
- **Show once** with a copy button and "I have stored this key" confirmation; afterwards show `acme_live_4Vb9…x9Kp`.
- List: name, prefix…last4, scopes, created by, created at, **last used** (time + IP country), expiry, status.
- Actions: rename, reduce scopes, revoke (type-to-confirm), "Roll key" (create replacement with same scopes and a revoke-old reminder).
- Usage: requests, errors and units per day per key; quota bar with period reset date; 429 counts.
- Docs: authentication page with curl example using an env var (`curl -H "Authorization: Bearer $ACME_API_KEY"`), regex, rate-limit table, error catalogue.
- Never send keys by email; never put keys in URLs (they land in logs and referrers).

## What great looks like
- [ ] Right credential per caller: org secret keys, expiring PATs, publishable keys, OAuth for third-party apps.
- [ ] Prefix + ≥ 128-bit random + CRC32 checksum format; published regex; test/live prefixes.
- [ ] Only HMAC/SHA-256 hashes stored; pepper in the secret manager; show once; prefix + last4 for display.
- [ ] Scopes enforced per route and BOLA checks per object; PATs never exceed the user's live permissions.
- [ ] Expiry, rotation with overlap, `last_used_at`, revocation propagated within seconds; member removal revokes PATs.
- [ ] Per-key and per-org rate limits with standard headers and `Retry-After`; quotas per plan; usage metered idempotently into billing.
- [ ] Secret-scanning endpoint verified and auto-revoking; keys never logged or put in URLs.
- [ ] Every key lifecycle event in the audit log; usage visible to customers.

## Worked example: public API with usage-based billing for an AI document SaaS

A SaaS that extracts data from PDFs launches a developer API priced per page processed.

1. **Credentials**: org secret keys `docx_live_…`/`docx_test_…`, restricted scopes `documents:write`, `documents:read`, `webhooks:write`. Test keys process with a stub model and are free.
2. **Limits**: 10 rps per key, 30 rps per org, max 5 concurrent extraction jobs per org; Free plan quota 500 pages/month, Pro 20k included then overage.
3. **Flow**: `POST /v1/documents` → `reserveUnits(pages)` (page count from the PDF header) → enqueue job → `202 Accepted` + status URL ([[Background Jobs and Queues]]) → webhook on completion ([[Webhooks Receiving and Sending Reliably]]). Failed extractions release reserved units.
4. **Metering**: per-minute usage rows; hourly job reports billable pages to the billing provider with idempotent identifiers; dashboard shows usage per key.
5. **Cost control**: upstream AI spend tracked per org with hard ceilings ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).
6. **Leaks**: secret-scanning partner registration; leaked live keys auto-revoked, test keys flagged only.
7. **Docs**: OpenAPI 3.1 with `bearerAuth`, rate-limit headers documented, SDKs generated ([[Designing APIs and SDKs]]).

## Worked example 2: personal access tokens for a CLI tool and per-server keys for game servers

A developer tool ships a CLI (`acme deploy`) and lets indie game studios post match results from dedicated game servers.

1. **CLI sign-in**: `acme login` runs the OAuth device flow ([[Auth Protocols OAuth OIDC JWT and Passkeys]]) and stores a short-lived token in the OS keychain. For CI, users create a **PAT** (`acmepat_…`, max 90 days, scopes `deploy:write`) and store it as a CI secret; the CLI reads `ACME_TOKEN`.
2. **PAT safety**: expiry emails; revoked automatically when the user leaves the org; `last_used_at` shows which CI pipelines still use it. See [[CLI Tools Build Guide]].
3. **Game servers**: each dedicated server fleet gets an **org key** scoped `matches:write` only, with an IP allow-list for the hosting provider's ranges; per-key rate limit 20 rps; results validated server-side (plausibility checks as in [[Game Backends beyond Roblox]]).
4. **Roblox variant**: Roblox game servers call the API with `HttpService`, storing the key in Roblox's secrets store rather than in scripts; one key per experience (universe), scoped `scores:write`, rate-limited per key; never put keys in client-replicated objects. Roblox client scripts never call the API.
5. **Rotation**: "Roll key" creates a new key; the studio updates the secret; the old key is revoked after `last_used_at` shows no traffic for 24 hours.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Stores API keys in plaintext (`users.api_key`) | DB leak = every customer compromised | Store HMAC/SHA-256 hash; show once |
| Hashes keys with bcrypt and scans all rows to compare | Slow, cannot index, DoS-prone | Fast keyed hash + unique index lookup |
| `uuid()` or `Math.random()` as the key | Low or unknown entropy; no prefix for scanning | CSPRNG, ≥ 128 bits, prefix + checksum |
| One key per user with full access, no expiry | Leaks are catastrophic and permanent | Scoped, org-owned keys; expiring PATs |
| Keys in query strings (`?api_key=`) | Logged by proxies, browsers, analytics | `Authorization: Bearer` header only |
| Logs the `Authorization` header | Keys in log storage | Redact; log prefix + last4 |
| Rate limits per IP only | Shared NAT punished; attackers rotate IPs | Per key and per org (plus per IP for unauthenticated endpoints) |
| Counts usage with `UPDATE … set count = count + 1` on one hot row per org | Lock contention under load | Per-minute buckets or Valkey counters flushed by a job |
| Reports usage to billing inside the request | Slow requests, double billing on retries | Async job with idempotency identifiers |
| PAT keeps working after the user is removed or demoted | Privilege persistence | Revoke on removal; intersect with live permissions |
| Lets a member mint a key with scopes they do not have | Privilege escalation | Requested scopes ⊆ creator's permissions |
| Third-party integrations ask customers for keys | Over-privileged, unrevocable per app | Offer OAuth apps |

## FAQ

**Should keys be JWTs?** No for long-lived API keys: JWTs cannot be revoked without a lookup anyway, they are long, and they leak claims. Use opaque random keys + DB lookup. JWTs fit short-lived access tokens issued by your auth server.

**How long should the cache TTL be?** 30–60 seconds plus pub/sub invalidation on revoke. Document "revocation takes effect within one minute".

**What about HMAC-signed requests (AWS SigV4 style)?** Stronger (key never sent, replay protection with timestamps) but harder for customers. Offer it only for high-security customers or webhooks.

**Do test keys need rate limits?** Yes, lower ones — test keys are often abused for free compute.

**How do I migrate from plaintext keys?** Add `key_hash`, backfill hashes from plaintext, switch verification to hash lookup, then null out and drop the plaintext column; notify customers only if you are changing formats (old keys can stay valid without a prefix; new keys get the new format).

**How do publishable keys stay safe?** They only allow public operations, are bound to allowed origins, and every request is rate-limited and quota-capped per key. See [[Embeddable Widgets and Script Snippets for Other Websites]].

### More FAQ

**UK/EU/US legal angle?** API keys and usage logs tied to people are personal data (UK/EU GDPR) and personal information under US state laws; keep usage logs only as long as billing and security need, and include them in access/export requests. See [[GDPR and Data Protection for Small Apps]].

**Per-endpoint costs?** Assign a `cost` per route (e.g. search = 1, export = 20) and pass it to the limiter and quota — keeps one budget per key fair.

## Pitfalls
- **Timing leaks** on comparison: lookup by hash is already constant in the comparison sense; if you compare in code, use `timingSafeEqual`.
- **Revocation cache stampede**: many instances hitting the DB after an invalidation — fine at small scale; add jitter at large scale.
- **Clock-based expiry across servers**: use database time or tolerate a minute of skew.
- **Base64 keys with `+/=`** break in URLs, shells and copy-paste; base62 avoids it.
- **Key prefix collisions** with other vendors' patterns cause false scanner hits; choose a distinctive prefix.
- **Quota periods and time zones**: periods follow the billing anchor (UTC instants from the billing provider), not calendar months in the server's zone.
- **Retries double-charging**: idempotency keys on POST endpoints so client retries do not consume quota twice ([[API Styles and Realtime]]).

## Unverified / changes fast
- GitHub secret scanning partner programme requirements (unique prefix, high entropy, 32-bit checksum, regex, test account) — GitHub docs via search, 2026-12-01; header names `Github-Public-Key-Identifier`/`Github-Public-Key-Signature`, ECDSA P-256 SHA-256 and the response labels — **check** the current partner docs.
- IETF `RateLimit`/`RateLimit-Policy` header syntax — still an Internet-Draft as far as known; **check** the latest draft or use the widely deployed `X-RateLimit-*` trio.
- Stripe Billing meter events API names and limits — **check** Stripe docs.
- `iovalkey` client package name and API parity with `ioredis` — **check**.
- Roblox secrets store availability and limits for HttpService — **check** current Roblox docs.

## Real-world references
- **GitHub token formats** (2021 blog post "Behind GitHub's new authentication token formats"): prefixes like `ghp_`, CRC32 checksum in the last 6 characters, underscore for double-click selection.
- **Stripe API keys**: `sk_`/`pk_`/`rk_` with live/test separation and restricted keys.
- **Slack, Twilio, OpenAI and Anthropic keys**: recognisable prefixes enrolled in secret scanning.
- **AWS SigV4**: signed requests as an alternative to bearer keys.
- **Postmortems**: leaked keys in public repos leading to cloud bills and data exposure — [[Postmortems - Supply Chain and Update Failures]] and [[Postmortems - Security Breaches in Password Managers and Auth]].

## Sources
- GitHub Docs, "Secret scanning partner program" and "Secret scanning for partners" — requirements, enrollment email, public key endpoint; searched 2026-12-01.
- GitHub Blog, "Behind GitHub's new authentication token formats" — prefix, 32-bit checksum in the last 6 characters, false-positive reduction.
- RFC 6750 (Bearer token usage, `WWW-Authenticate` errors), RFC 9457 (problem details), RFC 9110 (`Retry-After`, 429 in RFC 6585) — stable.
- GCRA description (ATM Forum / "rate limiting with GCRA" write-ups by Brandur Leach) — algorithm reference.
- OWASP API Security Top 10 (2023): API2 Broken Authentication, API4 Unrestricted Resource Consumption — stable.

## Related
- [[Backend & Data MOC]] · [[API Security Hardening Checklist]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Multi-Tenant and Team Accounts]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
- [[Caching and Scaling Just Enough]] · [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] · [[API Styles and Realtime]] · [[Designing APIs and SDKs]]
- [[Audit Logs and Activity Feeds for B2B Apps]] · [[Feature Flag and Remote Config Service Backend]] · [[Embeddable Widgets and Script Snippets for Other Websites]]
- [[Game Backends beyond Roblox]] · [[CLI Tools Build Guide]] · [[Observability Logs Metrics Traces and Uptime]] · [[GDPR and Data Protection for Small Apps]]
