---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, typescript]
source: claude-chat
cssclasses: [sec-backend]
type: walkthrough
summary: "The TypeScript alternative to the ASP.NET Core API: Hono for Cloudflare Workers/Node with typed RPC, JWKS token verification with jose, RFC 9457 errors, Fastify with TypeBox schemas, Drizzle/Prisma/Kysely, Postgres drivers, D1 and Hyperdrive on Workers, Better Auth, raw-body webhooks, tests and a Node Dockerfile."
use-when: ["building a licence or webhook endpoint on Cloudflare Workers", "your client is Electron/Tauri with a TypeScript front-end", "choosing Hono vs Fastify vs Express", "verifying OIDC access tokens in Node", "setting up Drizzle migrations"]
stack: [typescript, node, hono, fastify, drizzle, prisma, cloudflare-workers, zod]
level: intermediate
verified: 2026-11-28
---

# Node and TypeScript APIs with Hono and Fastify

> [!summary] TL;DR
> - **Hono** for edge/Workers and TS front-ends that want typed RPC (`hc`). **Fastify** for a classic long-lived Node server with schema-driven validation and serialisation.
> - Validate every body with **zod / TypeBox** and **reject unknown fields**. Verify JWTs against the IdP's **JWKS with `jose`**, pinning algorithms. Set `trustProxy` correctly.
> - Data: **Drizzle** (`generate` + `migrate`, never `push` in prod) or Prisma (`migrate deploy`). On Workers use **D1**, **Hyperdrive** or an HTTP driver (Neon serverless) — not raw TCP pools.
> - Webhooks: read the **raw body** before parsing.
> - If your apps are C#, keep the main backend in C#; use TS for edge pieces only. Two stacks double the maintenance.

## Use this note when
- You need an endpoint on Cloudflare Workers (which can't run .NET).
- The client is Electron, Tauri or a web dashboard in TypeScript and you want shared types.
- You're choosing a Node framework or ORM.
- Wrong note? The C# version: [[ASP.NET Core Minimal API Zero to Deployed]]. TS language basics: [[TypeScript Essentials for Apps]]. Web front-ends: [[Web Apps and PWAs Build Guide]]. Discord bots (Node or .NET): [[Discord Bots Build Guide]].

## When TS beats C# for your backend (and when it doesn't)

| Situation | Pick |
|---|---|
| Licence/webhook endpoint on Cloudflare Workers (edge, $0–5/mo) | **Hono** |
| Tauri/Electron app with a TS front-end; you want end-to-end types | **Hono RPC** or **tRPC** (see [[API Styles and Realtime]]) |
| Long-lived Node server with many plugins, JSON-schema validation, high throughput | **Fastify** |
| Sync server for a C# desktop app (notes, encrypted items), heavy background jobs, EF Core | **ASP.NET Core** (shared C# models with the client) |
| You want auth inside the TS app without a hosted IdP | **Better Auth** (see [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]) |
| You only know one stack well | That one. Two backend stacks double your maintenance |

**Runtime versions (checked 2026-12-01):** **Node 26 entered LTS in October 2026** and is the default for new servers; Node 24 is maintenance LTS (fine for existing apps); Node 22's maintenance ends around April 2027; Node 20 is end-of-life (April 2026). From Node 27 (April 2027) Node ships one major a year. Bun and Deno run Hono too; pick Node unless you have a reason.

## Framework comparison

| | Hono | Fastify | Express | ASP.NET Core minimal APIs |
|---|---|---|---|---|
| Runs on | Node, Bun, Deno, Cloudflare Workers (built on Web Standard APIs) | Node | Node | .NET |
| Validation | `@hono/zod-validator` (or the Standard Schema-based `hono-openapi`) | JSON Schema per route (Ajv), TypeBox for types | DIY (zod, express-validator) | DataAnnotations via `AddValidation` |
| OpenAPI | `@hono/zod-openapi` | `@fastify/swagger` | Third-party | Built-in `AddOpenApi` (3.1) |
| Typed client | Built-in `hc` RPC client | Generate from OpenAPI | Generate | Generate (NSwag/Kiota) |
| Rate limiting | Platform (Workers rate-limit binding) or third-party middleware | `@fastify/rate-limit` | `express-rate-limit` | Built-in |
| Logging | Middleware / your choice | pino built in | morgan/pino | ILogger |
| Size/overhead | Very small (about 14 KB per one guide) | Small | Small | Bigger runtime, very fast |

Hono's v4 line was current through 2026 (aggregators report 4.13.x in October 2026 and a 5.0 release candidate in preview; **unverified**, check npm before starting). Fastify 5.x is the stable line (5.12.x reported in October 2026; a v6 alpha exists). Express 5 is stable but still the slowest and least typed option; avoid it for new projects. Check npm for today's versions.

## Hono: a licence + webhook API that runs on Node *or* Workers

Not run — check before use.
```ts
// src/app.ts
import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { requireAuth, type AuthVars } from "./auth";

type Env = { Bindings: { OIDC_ISSUER: string; OIDC_AUDIENCE: string; DATABASE_URL: string }; Variables: AuthVars };

const ActivateBody = z.object({
  key: z.string().min(16).max(64),
  machineId: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
}).strict();                                              // reject unknown fields (mass assignment)

// RFC 9457 problem helper
const problem = (status: number, title: string, type = "about:blank", detail?: string) =>
  new Response(JSON.stringify({ type, title, status, detail }), {
    status, headers: { "content-type": "application/problem+json" },
  });

export const app = new Hono<Env>()
  .use("*", secureHeaders())
  .use("*", bodyLimit({ maxSize: 1_000_000, onError: () => problem(413, "Payload too large") }))
  .use("/v1/*", cors({ origin: ["https://app.example.com"], allowMethods: ["GET", "POST"] }))
  .get("/healthz", (c) => c.text("ok"))
  .post("/v1/licenses/activate",
    zValidator("json", ActivateBody, (r) => { if (!r.success) return problem(400, "Validation failed"); }),
    async (c) => {
      const { key, machineId } = c.req.valid("json");          // typed and validated
      const result = await activate(c.env.DATABASE_URL, key, machineId);
      if (result.kind === "not_found") return problem(404, "Not found");
      if (result.kind === "limit") return problem(409, "Activation limit reached", "https://example.com/problems/activation-limit");
      return c.json({ token: result.token });
    });

// Authenticated routes: verify access tokens from your OIDC provider against its JWKS (see auth.ts)
const me = new Hono<Env>()
  .use("*", requireAuth)
  .get("/licenses", async (c) => {
    const sub = c.get("sub");
    return c.json(await listLicensesFor(c.env.DATABASE_URL, sub));   // filter by owner, always
  });

app.route("/v1/me", me);

app.onError((err, c) => {
  if (err instanceof HTTPException) return err.getResponse();
  console.error(JSON.stringify({ level: "error", msg: err.message, path: c.req.path }));   // no stack to the client
  return problem(500, "Internal error");
});

export type AppType = typeof app;   // for the typed RPC client
```

Not run — check before use.
```ts
// src/auth.ts — JWKS verification with jose (works on Node and Workers)
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { MiddlewareHandler } from "hono";

export type AuthVars = { sub: string; scope: string[] };
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export const requireAuth: MiddlewareHandler<{ Bindings: { OIDC_ISSUER: string; OIDC_AUDIENCE: string }; Variables: AuthVars }> =
  async (c, next) => {
    const h = c.req.header("authorization") ?? "";
    if (!h.startsWith("Bearer ")) return c.json({ title: "Unauthorized", status: 401 }, 401);
    const issuer = c.env.OIDC_ISSUER;                                   // https://auth.example.com/
    let jwks = jwksCache.get(issuer);
    if (!jwks) { jwks = createRemoteJWKSet(new URL(".well-known/jwks.json", issuer)); jwksCache.set(issuer, jwks); }
    // (Read jwks_uri from /.well-known/openid-configuration if your IdP uses a different path.)
    try {
      const { payload } = await jwtVerify(h.slice(7), jwks, {
        issuer, audience: c.env.OIDC_AUDIENCE, algorithms: ["RS256", "ES256"], clockTolerance: 60,
      });
      c.set("sub", String(payload.sub));
      c.set("scope", typeof payload.scope === "string" ? payload.scope.split(" ") : []);
      await next();
    } catch {
      return c.json({ title: "Unauthorized", status: 401 }, 401);
    }
  };
```

Not run — check before use.
```ts
// src/node.ts — run on Node
import { serve } from "@hono/node-server";
import { app } from "./app";
serve({ fetch: app.fetch, port: 8080 });

// src/worker.ts — run on Cloudflare Workers (bindings come from wrangler config)
import { app } from "./app";
export default app;
```

- **Typed client** for a TS desktop front-end:
  ```ts
  import { hc } from "hono/client";
  import type { AppType } from "../server/src/app";
  const api = hc<AppType>("https://api.example.com");
  const res = await api.v1.licenses.activate.$post({ json: { key, machineId } });
  ```
- **JWKS verification:** the `jose` approach above handles IdP key rotation. Hono's built-in `jwt()` middleware verifies with a supplied secret/key; newer Hono versions also ship a JWK middleware — check your version (*not verified*). Never verify RS256 tokens with an HS256 shared secret.
- **Webhooks on Workers:** read the raw body with `await c.req.text()` *before* parsing. Signature checks need the exact bytes (see [[Webhooks Receiving and Sending Reliably]] and [[Backend Services and Auth]] for Stripe/RevenueCat specifics).

Not run — check before use.
```ts
// Stripe webhook on Workers/Node with the official SDK (async variant uses Web Crypto)
import Stripe from "stripe";
app.post("/v1/webhooks/stripe", async (c) => {
  const stripe = new Stripe(c.env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() });
  const raw = await c.req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, c.req.header("stripe-signature") ?? "", c.env.STRIPE_WEBHOOK_SECRET);
  } catch { return c.text("bad signature", 400); }
  await c.env.EVENTS.send({ id: event.id, type: event.type });   // Cloudflare Queue: process async, return fast
  return c.text("ok");
});
```

### OpenAPI with `@hono/zod-openapi`

Not run — check before use.
```ts
import { OpenAPIHono, createRoute, z } from "@hono/zod-openapi";

const route = createRoute({
  method: "post", path: "/v1/licenses/activate",
  request: { body: { content: { "application/json": { schema: z.object({ key: z.string(), machineId: z.string() }).openapi("ActivateRequest") } } } },
  responses: { 200: { description: "Token", content: { "application/json": { schema: z.object({ token: z.string() }) } } } },
});

const api = new OpenAPIHono();
api.openapi(route, async (c) => c.json({ token: "..." }, 200));
api.doc31("/openapi.json", { openapi: "3.1.0", info: { title: "MyApp API", version: "1.0.0" } });   // check method name in your version
```

## Fastify: a long-lived Node server

Not run — check before use.
```ts
// server.ts
import Fastify from "fastify";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import { Type, type Static } from "@sinclair/typebox";

const app = Fastify({ logger: true, bodyLimit: 1_000_000, trustProxy: "127.0.0.1" });
await app.register(helmet);
await app.register(rateLimit, { max: 100, timeWindow: "1 minute" });
await app.register(swagger, { openapi: { info: { title: "My API", version: "1.0.0" } } });

const Activate = Type.Object({
  key: Type.String({ minLength: 16, maxLength: 64 }),
  machineId: Type.String({ pattern: "^[A-Za-z0-9_-]{16,128}$" }),
}, { additionalProperties: false });            // reject unknown fields (mass assignment)

const ActivateOk = Type.Object({ token: Type.String() }, { additionalProperties: false });

app.post<{ Body: Static<typeof Activate> }>("/v1/licenses/activate", {
  schema: { body: Activate, response: { 200: ActivateOk } },        // response schema strips extra fields
  config: { rateLimit: { max: 10, timeWindow: "10 minutes" } },   // stricter per-route limit
}, async (req, reply) => {
  const r = await activate(req.body.key, req.body.machineId);
  if (r.kind === "limit") return reply.code(409).type("application/problem+json")
    .send({ type: "https://example.com/problems/activation-limit", title: "Activation limit reached", status: 409 });
  return { token: r.token };
});

// RFC 9457 errors for validation and unexpected failures
app.setErrorHandler((err, req, reply) => {
  const status = err.validation ? 400 : (err.statusCode ?? 500);
  if (status >= 500) req.log.error(err);
  reply.code(status).type("application/problem+json").send({
    type: "about:blank", title: status >= 500 ? "Internal error" : err.message, status,
  });
});

app.get("/healthz", async () => "ok");
await app.listen({ host: "0.0.0.0", port: 8080 });
```

- `logger: true` gives structured JSON logs (pino) out of the box. Add `redact: ["req.headers.authorization"]` to the logger options.
- `trustProxy` must match your proxy. Otherwise `req.ip`, and with it IP-based rate limiting, is wrong. In Compose, trust the Docker network range, not `true`.
- Fastify validates **and** serialises with the schema. Response schemas also stop accidental extra fields (password hashes, internal flags) from leaking.
- Raw body for webhooks: register a content-type parser that keeps the buffer for that route (or the `fastify-raw-body` plugin; *check maintenance status*).

## Data access in TS

| Tool | Style | Migrations |
|---|---|---|
| **Drizzle ORM** | SQL-like TS query builder, schema in TS | `drizzle-kit generate` writes SQL files, `drizzle-kit migrate` applies them. `push` is for local dev only |
| **Prisma** | Schema file + generated client | `prisma migrate dev` locally, `prisma migrate deploy` in CI/prod |
| **Kysely** | Typed SQL builder, no schema DSL | Bring your own (Kysely migrator) |

| Postgres driver | Where | Notes |
|---|---|---|
| `postgres` (postgres.js) | Node, Bun | Fast, tagged-template queries; good with Drizzle |
| `pg` (node-postgres) | Node | The classic; pooling via `Pool` |
| `@neondatabase/serverless` | Workers, edge | HTTP/WebSocket driver for Neon |
| Hyperdrive binding | Workers | Cloudflare pools connections to your own Postgres; use with `postgres`/`pg` (*check current docs*) |
| D1 binding | Workers | SQLite; Drizzle has a D1 driver |

Not run — check before use.
```ts
// db/schema.ts (Drizzle, Postgres)
import { pgTable, uuid, text, integer, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const licenses = pgTable("licenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  keyHash: text("key_hash").notNull(),
  productId: text("product_id").notNull(),
  userId: text("user_id"),
  maxActivations: integer("max_activations").notNull().default(3),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, (t) => [uniqueIndex("licenses_key_hash_uq").on(t.keyHash)]);

export const activations = pgTable("activations", {
  id: uuid("id").primaryKey().defaultRandom(),
  licenseId: uuid("license_id").notNull().references(() => licenses.id, { onDelete: "cascade" }),
  machineId: text("machine_id").notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  deactivatedAt: timestamp("deactivated_at", { withTimezone: true }),
}, (t) => [uniqueIndex("activations_live_uq").on(t.licenseId, t.machineId).where(sql`deactivated_at is null`)]);
```

Not run — check before use.
```ts
// db/activate.ts — transaction with a row lock, Drizzle + postgres.js
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { and, eq, isNull, count } from "drizzle-orm";
import { createHash } from "node:crypto";
import { licenses, activations } from "./schema";

const db = drizzle(postgres(process.env.DATABASE_URL!, { max: 10 }));

export async function activate(key: string, machineId: string) {
  const hash = createHash("sha256").update(key.replace(/[^A-Za-z0-9]/g, "").toUpperCase()).digest("hex");
  return db.transaction(async (tx) => {
    const [lic] = await tx.select().from(licenses).where(eq(licenses.keyHash, hash)).for("update");
    if (!lic || lic.revokedAt) return { kind: "not_found" as const };
    const [existing] = await tx.select().from(activations)
      .where(and(eq(activations.licenseId, lic.id), eq(activations.machineId, machineId), isNull(activations.deactivatedAt)));
    if (!existing) {
      const [{ n }] = await tx.select({ n: count() }).from(activations)
        .where(and(eq(activations.licenseId, lic.id), isNull(activations.deactivatedAt)));
      if (n >= lic.maxActivations) return { kind: "limit" as const };
      await tx.insert(activations).values({ licenseId: lic.id, machineId });
    }
    return { kind: "ok" as const, token: await signOfflineToken(lic, machineId) };   // Ed25519 via Web Crypto / @noble/ed25519
  });
}
```

More on migrations in [[Schema Design Indexes and Migrations]].

## Workers-specific gotchas

- **CPU limits:** the free plan caps CPU at 10 ms per invocation. Password hashing (argon2/bcrypt) and big JSON transforms can exceed it. Keep the heavy work in your main API.
- **No raw TCP to Postgres the normal way.** Use an HTTP-based driver (for example Neon's serverless driver), Cloudflare's Hyperdrive, or Cloudflare's own databases (D1). Check current Cloudflare docs; these options weren't verified in this pass.
- **D1 limits** (2026-11): free 5 M rows read / 100 k rows written per day (enforced since 2026-09-01), 5 GB; Workers Paid includes 25 B reads and 50 M writes per month. Indexes add written rows.
- **Secrets:** use `wrangler secret put`, never `vars`.
- **Node APIs:** many work behind the `nodejs_compat` flag, but not all npm packages do. Test the deploy early.
- **No in-memory state between requests** you can rely on (isolates are recycled). Use KV, D1, Durable Objects or Queues.
- **Scheduled work:** Cron Triggers (`[triggers] crons = ["0 3 * * *"]`) call a `scheduled()` handler.

Not run — check before use.
```toml
# wrangler.toml
name = "licence-edge"
main = "src/worker.ts"
compatibility_date = "2026-11-01"
compatibility_flags = ["nodejs_compat"]

[[d1_databases]]
binding = "DB"
database_name = "licences"
database_id = "YOUR_D1_DATABASE_ID"

[[queues.producers]]
binding = "EVENTS"
queue = "webhook-events"

[triggers]
crons = ["0 3 * * *"]
```

Not run — check before use.
```ts
// D1 query: revocation lookup at the edge
app.get("/v1/revoked/:licenseId", async (c) => {
  const row = await c.env.DB.prepare("select revoked_at from revocations where license_id = ?1")
    .bind(c.req.param("licenseId")).first<{ revoked_at: string }>();
  c.header("Cache-Control", "public, max-age=300");
  return c.json({ revoked: !!row });
});
```

## Auth inside a TS backend: Better Auth (sketch)

Not run — check before use.
```ts
// auth.ts — Better Auth with Drizzle; API names per its docs, verify for your version
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { passkey } from "better-auth/plugins/passkey";
import { twoFactor } from "better-auth/plugins";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  emailAndPassword: { enabled: true, requireEmailVerification: true },
  plugins: [passkey(), twoFactor()],
});
// Hono: app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
```

Better Auth joined Vercel (announced 2026-07-07); the site lists passkey, 2FA, organisation, API-key and OIDC plugins. For desktop apps you still want a standard OIDC flow (code + PKCE); check that its OIDC-provider plugin supports public clients and loopback redirects before relying on it.

## Tests

Not run — check before use.
```ts
// app.test.ts (vitest) — Hono apps can be called without a server
import { describe, it, expect } from "vitest";
import { app } from "./app";

describe("activate", () => {
  it("rejects unknown fields", async () => {
    const res = await app.request("/v1/licenses/activate", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ key: "AAAAA-BBBBB-CCCCC-DDDDD", machineId: "abcdefghijklmnop", isAdmin: true }),
    }, { DATABASE_URL: "postgres://test" });
    expect(res.status).toBe(400);
  });
});
// Fastify: app.inject({ method: "POST", url: "/v1/licenses/activate", payload: {...} })
// Real Postgres: @testcontainers/postgresql, same idea as the .NET note.
```

## Node Dockerfile

Not run — check before use.
```dockerfile
FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/drizzle ./drizzle
USER node
EXPOSE 8080
CMD ["node", "dist/node.js"]
```

Run `npx drizzle-kit migrate` (or `prisma migrate deploy`) as a release step, as in [[Deploying Backends Docker PaaS and VPS]].

## Decision guide

| If… | Then… |
|---|---|
| Edge function on Workers | Hono + D1/KV or Hyperdrive |
| Node server, lots of routes | Fastify + TypeBox, or Hono on Node |
| TS client wants typed calls | Hono `hc` |
| Need OpenAPI for other clients | `@hono/zod-openapi` or `@fastify/swagger` |
| ORM | Drizzle (SQL-like) or Prisma (schema-first) |
| Auth in-app | Better Auth, or a hosted IdP + jose |
| Main backend for C# apps | Stay in ASP.NET Core |

## Worked example

**Goal:** one small Hono Worker at `edge.example.com` that does two jobs the C# API shouldn't have to: (1) a **staged-rollout update feed** for an example desktop utility (10% of installs get 2.4.0 first), and (2) a **Roblox leaderboard** that game servers post scores to with an HMAC and players read from cache. Cost: Workers Free or Paid ($5/mo), D1 free tier.

**Step 1 — scaffold.**

Not run — check before use.
```bash
npm create hono@latest edge -- --template cloudflare-workers
cd edge
npx wrangler d1 create leaderboard            # copy the database_id into wrangler.toml
npx wrangler secret put ROBLOX_HMAC_SECRET    # same value stored in the Roblox experience's server-only config
```

Not run — check before use.
```sql
-- migrations/0001_init.sql  (npx wrangler d1 migrations apply leaderboard --remote)
create table scores (
  season integer not null,
  user_id integer not null,          -- Roblox UserId
  name text not null,
  score integer not null,
  updated_at text not null default (datetime('now')),
  primary key (season, user_id)
);
create index scores_top on scores (season, score desc);
```

**Step 2 — the Worker.**

Not run — check before use.
```ts
// src/index.ts
import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";

type Bindings = { DB: D1Database; RELEASES: R2Bucket; ROBLOX_HMAC_SECRET: string };
const app = new Hono<{ Bindings: Bindings }>();

// (1) Staged rollout: stable bucket from the install ID, so the same PC always gets the same answer
async function bucket(installId: string): Promise<number> {
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(installId)));
  return ((h[0] << 8) | h[1]) % 100;                                   // 0..99
}

app.get("/feed/:channel/releases.win.json", async (c) => {
  const installId = c.req.header("x-install-id") ?? "";
  const rollout = JSON.parse((await (await c.env.RELEASES.get("releases/myapp/rollout.json"))?.text()) ?? "{}") as
    { next?: string; percent?: number; current: string };
  const useNext = !!rollout.next && installId.length > 0 && (await bucket(installId)) < (rollout.percent ?? 0);
  const version = useNext ? rollout.next! : rollout.current;
  const feed = await c.env.RELEASES.get(`releases/myapp/${version}/releases.win.json`);
  if (!feed) return c.body(null, 404);
  return c.body(feed.body, 200, { "content-type": "application/json", "cache-control": "private, max-age=300" });   // per-install: not CDN-cacheable
});

// (2) Leaderboard write: only Roblox game servers, signed with HMAC-SHA256 over "ts.body"
async function verifyHmac(secret: string, ts: string, body: string, sigHex: string): Promise<boolean> {
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const sig = Uint8Array.from(sigHex.match(/../g) ?? [], (b) => parseInt(b, 16));
  return crypto.subtle.verify("HMAC", key, sig, new TextEncoder().encode(`${ts}.${body}`));   // constant-time inside Web Crypto
}

const Score = z.object({ season: z.number().int().min(1), userId: z.number().int().positive(),
  name: z.string().min(1).max(20), score: z.number().int().min(0).max(1_000_000_000) }).strict();

app.post("/leaderboard/scores", async (c) => {
  const raw = await c.req.text();
  const ok = await verifyHmac(c.env.ROBLOX_HMAC_SECRET, c.req.header("x-ts") ?? "", raw, c.req.header("x-sig") ?? "");
  if (!ok) return c.body(null, 401);
  const parsed = Score.safeParse(JSON.parse(raw));
  if (!parsed.success) return c.body(null, 400);
  const s = parsed.data;
  await c.env.DB.prepare(`insert into scores (season, user_id, name, score) values (?1, ?2, ?3, ?4)
      on conflict (season, user_id) do update set score = excluded.score, name = excluded.name, updated_at = datetime('now')
      where excluded.score > scores.score`).bind(s.season, s.userId, s.name, s.score).run();
  return c.body(null, 204);
});

// Leaderboard read: same for everyone, so let Cloudflare cache it for 15 s
app.get("/leaderboard/:season", async (c) => {
  const { results } = await c.env.DB.prepare(
    "select user_id as userId, name, score from scores where season = ?1 order by score desc limit 100")
    .bind(Number(c.req.param("season"))).all();
  return c.json(results, 200, { "cache-control": "public, max-age=15" });
});

export default app;
```

**Step 3 — the Roblox side** posts from a server Script with `HttpService:PostAsync`, computing the HMAC in Luau (Roblox has no built-in HMAC; use a vetted pure-Luau SHA-256/HMAC module) and keeping the secret in a server-only place (**unverified** best current option for server secrets in Roblox — check Roblox's secrets store docs). See [[Game Backends beyond Roblox]].

**Step 4 — test in-process with vitest** (Cloudflare's Workers Vitest pool gives real D1/R2 bindings locally).

Not run — check before use.
```ts
import { env, SELF } from "cloudflare:test";
import { it, expect } from "vitest";

it("rejects unsigned score posts", async () => {
  const r = await SELF.fetch("https://edge.example.com/leaderboard/scores", { method: "POST", body: "{}" });
  expect(r.status).toBe(401);
});
it("keeps the best score only", async () => {
  // sign two posts (500 then 300) with env.ROBLOX_HMAC_SECRET, post both, then read /leaderboard/1 and expect 500
});
```

**Step 5 — roll out.** Upload 2.4.0 to R2, set `rollout.json` to `{"current":"2.3.1","next":"2.4.0","percent":10}`, watch crash/telemetry rates for 48 hours, then raise to 50 and 100. Rolling back is editing one JSON file.

**Why TS here and not C#:** both pieces are tiny, stateless and benefit from running at the edge next to R2 and the cache. The licence server, notes sync and payments stay in ASP.NET Core.

## Pitfalls
- **`drizzle-kit push` in production.** Fix: `generate` + `migrate`.
- **HS256 shared secret for IdP tokens.** Fix: JWKS + pinned algorithms (`jose`).
- **`trustProxy: true`** behind an unknown chain. Fix: exact proxy addresses/ranges.
- **Parsing JSON before verifying webhook signatures.** Fix: raw body first.
- **Heavy CPU on Workers free** (hashing, big JSON). Fix: move to the main API or Workers Paid.
- **Missing `.strict()` / `additionalProperties: false`.** Fix: reject unknown fields.
- **Unhandled promise rejections** crashing Node. Fix: global error handler + `process.on("unhandledRejection")` logging.

## Checklist
- [ ] Bodies validated and strict; body size limit
- [ ] JWTs verified against JWKS with pinned algorithms, issuer and audience
- [ ] RFC 9457 errors; no stack traces
- [ ] Logs redact `authorization`
- [ ] Migrations via `generate`/`migrate` or `migrate deploy` in CI
- [ ] Secrets via `wrangler secret` / platform secrets
- [ ] Tests call the app in-process

## Quick reference

| Task | Command / API |
|---|---|
| New Hono app | `npm create hono@latest` |
| Run on Workers | `npx wrangler dev` / `npx wrangler deploy` |
| Secrets | `npx wrangler secret put NAME` |
| Drizzle | `npx drizzle-kit generate` / `npx drizzle-kit migrate` |
| Prisma | `npx prisma migrate dev` / `npx prisma migrate deploy` |
| Verify JWT | `jwtVerify(token, createRemoteJWKSet(url), { issuer, audience, algorithms })` |
| Test Hono | `app.request(path, init, env)` |

## FAQ

**What does a Workers backend cost?** Workers Free covers 100,000 requests a day with a 10 ms CPU cap; Workers Paid is $5/month with much higher included usage (**unverified** current overage rates). D1's free tier (5 M reads, 100 k writes per day) is plenty for a leaderboard.

**Should I move the whole backend to TypeScript?** Not if your apps and skills are C#. Keep the main API in ASP.NET Core 10 (LTS to 2028-11) and use TS for edge pieces, webhook intake and web front-ends. Two full stacks double the patching.

**Hono or Fastify for a Node server?** Fastify if it's a long-lived Node service with many routes and you want schema-based serialisation. Hono if the same code may also run on Workers or you want `hc` typed clients.

**Is D1 safe for important data?** It's SQLite with Time Travel restore (**unverified** retention per plan). Fine for leaderboards and caches; keep money and licences in Postgres with your own backups. See [[Backups and Disaster Recovery]].

**How do I keep secrets safe on Workers?** `wrangler secret put` (encrypted, not visible in the dashboard after saving), never `[vars]`, never in git. Rotate by adding the new secret, deploying code that accepts both, then removing the old one.

**Can Workers talk to my Hetzner Postgres?** Yes through Hyperdrive (pooled connections to your database), but keep that database firewalled to Cloudflare and use TLS. For a solo setup it's often simpler for the Worker to call your C# API.

**What Node version should a Dockerised API use?** The current Node LTS (26 since October 2026; 24 is still supported in maintenance) on a `-slim` image, rebuilt monthly for patches.

**How do I avoid npm supply-chain attacks?** Lockfile + `npm ci`, minimal dependencies, Dependabot/Renovate with a cooling-off delay, `npm audit` in CI, and no install scripts for packages that don't need them. See [[Postmortems - Supply Chain and Update Failures]].

## What great looks like

| Area | Acceptance check |
|---|---|
| Types | `tsc --noEmit` with `strict: true` passes in CI; no `any` in request/response types; one schema per route drives both validation and types (zod/TypeBox) |
| Validation | Every route validates params, query and body; unknown fields rejected (or deliberately stripped and documented) |
| Errors | One global error handler: validation → 400/422 ProblemDetails, auth → 401/403, not found → 404, everything else → 500 with a trace ID and no stack trace |
| Config | Env parsed and validated at start-up (zod schema); the process exits with a clear message if something is missing |
| Data | Migrations generated and committed; applied by a release step; queries parameterised; pool size set per instance |
| Async safety | No floating promises (`@typescript-eslint/no-floating-promises` on); `unhandledRejection` logged and crashes the process so the orchestrator restarts it |
| Shutdown | SIGTERM closes the server, DB pool and queue workers within the grace period |
| Security | `helmet`/`secureHeaders`, strict CORS, rate limits, JWKS verification, raw-body webhooks |
| Tests | In-process tests for every route (happy path, validation failure, authz failure) plus integration tests against a real Postgres (Testcontainers or a CI service) |
| Ops | pino JSON logs with redaction, OpenTelemetry started before app imports, `/healthz/live` + `/healthz/ready` |

## Project layout that scales past ten routes

```text
src/
  server.ts            # build app, register plugins, listen, shutdown hooks
  env.ts               # zod-validated process.env → typed config
  db/
    schema.ts          # Drizzle tables
    client.ts          # pool / drizzle instance
  modules/
    licences/
      routes.ts        # HTTP layer only: validate, call service, map errors
      service.ts       # business rules; no HTTP types here
      repo.ts          # SQL / ORM calls; every query takes the owner/tenant
      schemas.ts       # zod/TypeBox request + response schemas
      licences.test.ts
  jobs/                # queue workers (pg-boss/BullMQ), started by a separate entry point
  lib/                 # errors, auth, logger, http client with timeouts
drizzle/               # generated migrations (committed)
```

Run the HTTP server and the job worker as **separate processes** (same image, different command), so a deploy of one doesn't interrupt the other and they scale independently.

Not run — check before use.
```ts
// env.ts — fail fast on bad config
import { z } from "zod";
const Env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(8080),
  DATABASE_URL: z.string().url(),
  OIDC_ISSUER: z.string().url(),
  OIDC_AUDIENCE: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});
export const env = Env.parse(process.env);   // throws with a readable list of problems
```

Not run — check before use.
```ts
// Hono: one error handler for the whole app (RFC 9457 problem details)
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";

app.onError((err, c) => {
  const traceId = c.get("traceId") ?? crypto.randomUUID();
  if (err instanceof ZodError)
    return c.json({ type: "/problems/validation", title: "Invalid request", status: 400, errors: err.flatten(), traceId }, 400);
  if (err instanceof HTTPException)
    return c.json({ type: "about:blank", title: err.message, status: err.status, traceId }, err.status);
  log.error({ err, traceId }, "unhandled error");
  return c.json({ type: "about:blank", title: "Internal Server Error", status: 500, traceId }, 500);
});
```

## Node built-ins that replace dependencies (Node 22+/24+/26)

| Need | Built-in | Notes |
|---|---|---|
| Load `.env` in dev | `node --env-file=.env` | Production: platform env vars, not files |
| Watch mode | `node --watch` | Replaces nodemon for most cases |
| Run TypeScript directly | Type stripping (`node file.ts`) is unflagged in recent Node lines | Erasable syntax only (no enums/namespaces unless using the transform flag); still type-check with `tsc` in CI (**verify** current flags) |
| Test runner | `node --test` | Vitest remains nicer for TS-heavy projects |
| fetch / WebSocket client | Global `fetch`, `WebSocket` | Set timeouts with `AbortSignal.timeout(ms)` |
| Ed25519 / HMAC / random | `node:crypto` | `crypto.timingSafeEqual` for comparisons |
| SQLite | `node:sqlite` | Experimental status varies by version (**unverified**) |

## Second worked example — Discord bot plus Hono dashboard API in one TypeScript repo

**Situation (example):** a discord.js bot and a web dashboard share types and a Postgres database. Architecture background: [[Discord Bot Architecture and Scaling]]; UX of commands: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

```text
packages/
  db/        # Drizzle schema + migrations (shared)
  core/      # business logic: settings, economy, moderation rules (no Discord or HTTP types)
  bot/       # discord.js client, shards, command handlers → call core
  api/       # Hono: dashboard routes, Discord OAuth callback, Stripe webhook → call core
  web/       # React/Vite dashboard using hc<AppType> for typed calls
```

1. **Shared core, thin adapters.** `core.settings.update(guildId, actorId, patch)` is the only place rules live; both the `/config` slash command and `PUT /v1/guilds/:id/settings` call it, so validation and audit logging can't drift.
2. **Typed RPC:** the API exports `type AppType = typeof routes`; the dashboard uses `hc<AppType>("/api")`, so a renamed field breaks the build instead of production.
3. **Cache invalidation:** after a dashboard write, the API publishes `guild-settings:{id}` on Valkey; bot shards subscribed to the channel drop their in-memory copy.
4. **Snowflakes as strings** everywhere in TypeScript (`z.string().regex(/^\d{17,20}$/)`), `bigint` in Postgres.
5. **Separate deploys:** `api` and `bot` are different processes from one image (`CMD` differs). See [[Deploying Backends Docker PaaS and VPS]].
6. **Tests:** `core` has pure unit tests; `api` uses `app.request()`; `bot` command handlers are tested by calling them with a fake interaction object.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Express + `body-parser` boilerplate for a new project | Hono or Fastify |
| `app.use(express.json())` globally, then webhook signatures fail | Raw body on webhook routes |
| `JSON.parse(process.env.X)` scattered across files | One validated `env.ts` |
| `await` missing on a DB call inside a loop (floating promise) | Lint rule + `Promise.all` with a concurrency limit |
| Creating a new DB pool per request | One pool per process; close on shutdown |
| `Number` for Discord IDs or 64-bit database IDs | Strings or `bigint` |
| `drizzle-kit push` against production | `generate` + `migrate` |
| Catch-all `try/catch` that returns 200 with `{ error }` | Proper status codes and the global error handler |
| Long CPU work (image processing, bcrypt with high cost) on the event loop | Worker threads, a queue, or a native/edge service |

## More FAQ

**Drizzle or Prisma in 2026?** Drizzle for SQL-shaped code, small bundle and edge runtimes; Prisma for its schema language, migrations UX and generated client if the team prefers it (check current edge/driver-adapter support). Kysely if you want a typed query builder with no ORM.

**tRPC, Hono RPC or OpenAPI?** Hono RPC or tRPC when the only client is your own TS front end; OpenAPI when third parties, mobile apps or other languages call the API. See [[API Styles and Realtime]].

**How many requests can one Node process handle?** Thousands per second for simple JSON routes; real limits are the database and any CPU-heavy work. Measure with k6/autocannon before adding instances.

## Unverified / changes fast
- Node type-stripping flags and `node:sqlite` stability in Node 24/26.
- Hono 5 / Fastify 6 release status (pre-releases reported in autumn 2026); Hono and `@hono/zod-openapi` method names (`doc31`); Hono JWK middleware.
- Hyperdrive and Neon serverless driver details; `fastify-raw-body` maintenance.
- Better Auth API names and licence after the Vercel move.
- Cloudflare Workers request overage pricing.
- D1 Time Travel retention per plan; the Workers Vitest pool's `cloudflare:test` API in your version.
- The recommended way to hold server-side secrets in a Roblox experience.

## Real-world references
- [[Reference Repos - Backends and APIs]] — Hono examples and Immich (NestJS) as larger TS backends.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Cloudflare Workers: isolates instead of containers, and what that means for state and CPU limits.
- [[Postmortems - Supply Chain and Update Failures]] — Shai-Hulud worms (2025), axios hijack (2026-03) and the 2026 npm waves.
- [[Reference Repos - Websites and Web Apps]] — TypeScript web apps that pair with these APIs.
- Hono docs — https://hono.dev/docs/
- Fastify docs — https://fastify.dev/docs/latest/
- Cloudflare D1 pricing and limits — https://developers.cloudflare.com/d1/platform/pricing/

## Sources
- https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule — Node 26 LTS October 2026, yearly majors from Node 27 (searched 2026-12-01)
- Releasebot / tech-insider aggregator pages (October 2026) — Fastify 5.12.x, Hono 4.13.x, Hono 5 RC (secondary sources, searched 2026-12-01)
- https://www.npmjs.com/package/@hono/zod-openapi — Hono OpenAPI (earlier pass)
- https://jsr.io/@hono/zod-openapi/1.6.1/README.md — zod-openapi README (earlier pass)
- https://www.freecodecamp.org/news/how-to-build-type-safe-apis-with-hono-and-zod/ — Hono + zod (earlier pass)
- https://deployhq.com/guides/hono — Hono guide (earlier pass)
- https://dev.to/1xapi/how-to-build-a-type-safe-rest-api-with-honojs-in-2026-4la5 — Hono 4.12 in 2026 (earlier pass)
- https://orm.drizzle.team/docs/drizzle-kit-generate — Drizzle generate (earlier pass)
- https://orm.drizzle.team/docs/faq — push vs migrate (earlier pass)
- https://developers.cloudflare.com/workers/platform/pricing/ — Workers pricing (earlier pass)
- https://developers.cloudflare.com/d1/platform/pricing/ — D1 limits (checked 2026-11-27)
- https://www.better-auth.com/ and https://www.better-auth.com/blog/better-auth-joins-vercel — Better Auth features and Vercel move (checked 2026-11-27)

## Related
- [[Go API Backend Zero to Deployed]] (added 2026-12-01)
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[JavaScript Runtimes - Node, Bun and Deno]]
- [[Backend & Data MOC]] · [[ASP.NET Core Minimal API Zero to Deployed]] · [[API Styles and Realtime]]
- [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] · [[Webhooks Receiving and Sending Reliably]] · [[Schema Design Indexes and Migrations]]
- [[Deploying Backends Docker PaaS and VPS]] · [[TypeScript Essentials for Apps]] · [[Web Apps and PWAs Build Guide]]
- [[Backend Services and Auth]] · [[Discord Bots Build Guide]]
