---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, starter-template]
source: claude-chat
cssclasses: [sec-appdev]
type: template
summary: "One opinionated TypeScript-everywhere stack for a solo developer (Expo SDK 58 + Next.js 16.4 + optional Tauri 2.12 + Supabase + RevenueCat/Stripe + PostHog/Sentry + Claude via a server route) with the monorepo layout, root scripts, env vars, migration template, shared package, CI for web/mobile/desktop, launch costs and a day-one checklist."
use-when: ["starting a new cross-platform product from an empty repo", "an AI assistant needs a ready folder layout and scripts", "deciding which env vars are public and which are secret", "setting up CI for web, mobile and desktop in one repo", "budgeting the cost of launching an app"]
stack: [expo, react-native, nextjs, tauri, supabase, pnpm, typescript, revenuecat, stripe, posthog, sentry, github-actions]
level: intermediate
verified: 2026-11-28
---

# Full-stack Starter Template for a Solo Dev

> [!summary] TL;DR
> - **One language (TypeScript), one backend (Supabase), one shared package of schemas**: the smallest surface a solo dev can maintain across mobile, web and desktop.
> - **Layout:** `apps/mobile` (Expo), `apps/web` (Next.js: site, web app, API routes, webhooks, legal pages), `apps/desktop` (Tauri, optional), `packages/shared` (Zod schemas, API client, event names), `supabase/` (migrations with RLS, functions, seed).
> - **Secrets** live only in server env and CI secret stores; anything prefixed `EXPO_PUBLIC_` or `NEXT_PUBLIC_` is published.
> - **Day one:** CI green, dev builds on both phones, RLS on the first migration, Sentry and PostHog receiving events, developer accounts opened.
> - **Don't build the desktop app first.** Ship mobile or web, then add the companion.

## Use this note when
- You're creating a new repo for a product that will have a mobile app and probably a web side.
- **Read instead:** [[Desktop Starter Template]] for a Windows-only .NET desktop app; [[Mobile App Build Walkthrough with Expo]] for the step-by-step build order; [[Choosing an App Stack]] if TypeScript everywhere isn't right; [[Git and GitHub Workflow for a Solo Dev]] and [[Package Managers and Build Tools]] for tooling detail.

It is the TypeScript-everywhere default from [[Choosing an App Stack]], made concrete. Swap pieces freely; the structure is what matters.

## The stack (late 2026)

| Layer | Pick | Why this one | Swap for |
|---|---|---|---|
| Mobile | **Expo SDK 58** (RN 0.88), Expo Router | One TS codebase for iOS + Android, EAS cloud builds, OTA updates | Flutter, native |
| Web | **Next.js 16.4** (App Router) | Marketing site, web app, API routes and webhooks in one deploy | SvelteKit, Astro (site only) |
| Desktop (optional) | **Tauri 2.12** | Small installers, Rust for native bits, can also target mobile | Electron, native .NET |
| Backend | **Supabase** (Postgres + Auth + Storage + Edge Functions) | SQL, RLS, portable, predictable pricing | Convex, Firebase |
| Local data | `expo-sqlite` + outbox sync | Offline writes, simple | PowerSync |
| Shared code | `packages/shared`: Zod schemas, types, API client | Types checked across all apps | – |
| Payments | **RevenueCat** (mobile), **Stripe** (web/desktop) | Entitlements across stores and the web | Adapty, Paddle |
| Analytics / errors | **PostHog** + **Sentry** | Free tiers, Expo support | Firebase |
| AI | Claude via a server route (`claude-opus-5-5` default, `claude-haiku-5-5` for screening) | Key stays on the server | Vercel AI SDK on top |
| Rate limiting | Upstash Redis + `@upstash/ratelimit` | Serverless-friendly | Postgres counters |
| Push | Expo push service | One API for APNs + FCM | OneSignal, direct APNs/FCM |
| CI | GitHub Actions + EAS Build/Workflows | Free minutes for small repos | Xcode Cloud, Codemagic |
| Package manager | pnpm workspaces | Fast, strict, good monorepo support | npm/bun workspaces |

## Architecture

```mermaid
flowchart TB
    subgraph Clients
        M[apps/mobile<br/>Expo]
        W[apps/web<br/>Next.js pages]
        D[apps/desktop<br/>Tauri]
    end
    subgraph Server["apps/web server side (Vercel)"]
        API[Route Handlers<br/>/api/chat /api/webhooks/*]
    end
    subgraph Supabase
        DB[(Postgres + RLS)]
        AU[Auth]
        ST[(Storage)]
        EF[Edge Functions<br/>delete-account]
    end
    M & W & D -- user JWT --> DB
    M & W & D -- user JWT --> API
    M & D --> AU
    API -- service key --> DB
    API --> CL[Claude API]
    RC[RevenueCat] -- webhook --> API
    SP[Stripe] -- webhook --> API
    M -- SDK --> RC
    SH[packages/shared<br/>zod + types + client] -.-> M & W & D & API
```

## Folder layout

```text
my-product/
├─ apps/
│  ├─ mobile/                  # Expo app (see [[Mobile Frameworks]])
│  │  ├─ app/                  # Expo Router routes
│  │  ├─ src/                  # features, stores, lib (purchases, analytics, push, sync)
│  │  ├─ app.config.ts
│  │  ├─ metro.config.js       # monorepo-aware + Sentry
│  │  └─ eas.json
│  ├─ web/                     # Next.js (see [[Web and Desktop Frameworks]])
│  │  ├─ app/(marketing)/      # landing, pricing, privacy, terms, delete-account page
│  │  ├─ app/(app)/            # signed-in web app
│  │  ├─ app/api/chat/route.ts
│  │  ├─ app/api/webhooks/revenuecat/route.ts
│  │  ├─ app/api/webhooks/stripe/route.ts
│  │  ├─ public/.well-known/   # apple-app-site-association, assetlinks.json
│  │  └─ lib/                  # auth.ts, budget.ts, ratelimit.ts, supabase-admin.ts
│  └─ desktop/                 # Tauri (optional)
│     ├─ src/
│     └─ src-tauri/
├─ packages/
│  └─ shared/
│     ├─ src/schemas.ts        # Zod schemas: Note, Entitlement, API bodies
│     ├─ src/api.ts            # typed fetch client used by all apps
│     ├─ src/events.ts         # analytics event names + property types
│     └─ src/companion.ts      # desktop<->phone protocol (see [[Cross-platform Companion Apps]])
├─ supabase/
│  ├─ migrations/              # SQL: tables + RLS policies (see [[Backend Services and Auth]])
│  ├─ functions/delete-account/
│  ├─ tests/                   # pgTAP RLS tests
│  └─ seed.sql                 # test users and sample data for local dev
├─ .github/workflows/          # ci.yml, eas-build.yml, desktop-release.yml
├─ .env.example                # every variable, no real values
├─ AGENTS.md                   # stack, commands, conventions for coding agents
├─ package.json                # workspace root scripts
└─ pnpm-workspace.yaml
```

Not run — check before use.
```yaml
# pnpm-workspace.yaml
packages:
  - "apps/*"
  - "packages/*"
```

## Root scripts

Not run — check before use.
```json
{
  "name": "my-product",
  "private": true,
  "scripts": {
    "dev:web": "pnpm --filter web dev",
    "dev:mobile": "pnpm --filter mobile start",
    "dev:desktop": "pnpm --filter desktop tauri dev",
    "db:start": "supabase start",
    "db:reset": "supabase db reset",
    "db:migration": "supabase migration new",
    "db:test": "supabase test db",
    "db:types": "supabase gen types typescript --local > packages/shared/src/db.types.ts",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r exec tsc --noEmit",
    "test": "pnpm -r test",
    "build:web": "pnpm --filter web build",
    "build:mobile": "pnpm --filter mobile exec eas build --profile production --platform all",
    "update:mobile": "pnpm --filter mobile exec eas update --channel production",
    "secrets:scan": "gitleaks detect --no-banner"
  }
}
```

The `supabase` and `gitleaks` commands assume those CLIs are installed. `supabase start` runs a local stack in Docker, so you can test migrations and RLS policies before pushing them.

## Environment variables

| Variable | Where | Secret? |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | mobile | No (RLS protects data) |
| `EXPO_PUBLIC_API_URL` | mobile | No |
| `EXPO_PUBLIC_RC_IOS_KEY`, `EXPO_PUBLIC_RC_ANDROID_KEY` | mobile | No (RevenueCat public SDK keys) |
| `EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_SENTRY_DSN` | mobile | No |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web client | No |
| `SUPABASE_SERVICE_ROLE_KEY` | web server only | **Yes**: bypasses RLS |
| `ANTHROPIC_API_KEY` | web server only | **Yes** |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | web server only | **Yes** |
| `RC_WEBHOOK_SECRET`, `RC_SECRET_API_KEY` | web server only | **Yes** |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | web server only | **Yes** |
| `EXPO_ACCESS_TOKEN` (push, if enhanced security on) | web server only | **Yes** |
| `SENTRY_AUTH_TOKEN` (source map upload) | CI / EAS secret | **Yes** |
| `EXPO_TOKEN` | GitHub Actions secret | **Yes** |
| `TAURI_SIGNING_PRIVATE_KEY` (updater) | GitHub Actions secret | **Yes** |

Anything prefixed `EXPO_PUBLIC_` or `NEXT_PUBLIC_` is inlined into the shipped bundle. Treat it as published. See [[App Security Basics]].

Not run — check before use.
```sh
# .env.example (commit this; never the real .env)
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY
EXPO_PUBLIC_API_URL=https://yourdomain.app
EXPO_PUBLIC_RC_IOS_KEY=YOUR_RC_IOS_PUBLIC_KEY
EXPO_PUBLIC_RC_ANDROID_KEY=YOUR_RC_ANDROID_PUBLIC_KEY
EXPO_PUBLIC_POSTHOG_KEY=YOUR_POSTHOG_PROJECT_KEY
EXPO_PUBLIC_SENTRY_DSN=YOUR_SENTRY_DSN
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY   # server only
ANTHROPIC_API_KEY=YOUR_API_KEY                    # server only
STRIPE_SECRET_KEY=YOUR_STRIPE_SECRET_KEY          # server only
STRIPE_WEBHOOK_SECRET=YOUR_STRIPE_WEBHOOK_SECRET  # server only
RC_WEBHOOK_SECRET=YOUR_RC_WEBHOOK_SECRET          # server only
RC_SECRET_API_KEY=YOUR_RC_SECRET_KEY              # server only
UPSTASH_REDIS_REST_URL=YOUR_UPSTASH_URL           # server only
UPSTASH_REDIS_REST_TOKEN=YOUR_UPSTASH_TOKEN       # server only
```

## Migration template (copy for every new table)

Not run — check before use.
```sql
-- supabase/migrations/<timestamp>_create_THING.sql
create table public.thing (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index thing_user_updated_idx on public.thing (user_id, updated_at);
alter table public.thing enable row level security;                 -- never skip

create policy "thing: select own" on public.thing for select to authenticated using ((select auth.uid()) = user_id);
create policy "thing: insert own" on public.thing for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "thing: update own" on public.thing for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "thing: delete own" on public.thing for delete to authenticated using ((select auth.uid()) = user_id);

create trigger thing_touch before insert or update on public.thing
for each row execute function public.touch_updated_at();             -- defined once, see [[Offline-first and Sync]]
```

## Shared package example

Not run — check before use.
```ts
// packages/shared/src/schemas.ts
import { z } from "zod";

export const Note = z.object({
  id: z.string().uuid(),
  body: z.string().max(10_000),
  updated_at: z.string(),
  deleted_at: z.string().nullable(),
});
export type Note = z.infer<typeof Note>;

export const ChatBody = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(20),
});
export type ChatBody = z.infer<typeof ChatBody>;

// The server route and every client import the same schema, so a change breaks typecheck everywhere at once.
```

Not run — check before use.
```ts
// packages/shared/src/api.ts: one typed client for mobile, web and desktop
import { ChatBody } from "./schemas";

export function createApi(baseUrl: string, getToken: () => Promise<string | null>) {
  async function call(path: string, init: RequestInit = {}) {
    const token = await getToken();
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
    });
    if (!res.ok) throw Object.assign(new Error(await res.text()), { status: res.status });
    return res;
  }
  return {
    chat: (body: ChatBody) => call("/api/chat", { method: "POST", body: JSON.stringify(ChatBody.parse(body)) }),
    savePushToken: (token: string) => call("/api/push-token", { method: "POST", body: JSON.stringify({ token }) }),
  };
}
```

## Monorepo + Metro

Expo supports monorepos and recent SDKs configure Metro for workspaces automatically; if you need to customise, keep one React version at the root and combine with Sentry's config:

Not run — check before use.
```js
// apps/mobile/metro.config.js
const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const config = getSentryExpoConfig(__dirname);   // wraps expo's default config, monorepo-aware in recent SDKs
module.exports = config;
```

## CI

Not run — check before use.
```yaml
# .github/workflows/ci.yml
name: ci
on: [pull_request]
jobs:
  checks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm build:web
      - uses: gitleaks/gitleaks-action@v2       # fail the PR if a secret is committed
  db:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: supabase/setup-cli@v1
      - run: supabase start
      - run: supabase test db                    # RLS tests
```

Mobile builds run from `eas-build.yml` on `main` (see [[Mobile Frameworks]]). Desktop builds use a per-OS matrix with Tauri's GitHub Action, triggered on tags:

Not run — check before use.
```yaml
# .github/workflows/desktop-release.yml (sketch; check tauri-action's README for current inputs)
name: desktop-release
on:
  push:
    tags: ["desktop-v*"]
jobs:
  build:
    strategy:
      matrix:
        os: [windows-latest, macos-latest, ubuntu-22.04]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: pnpm }
      - uses: dtolnay/rust-toolchain@stable
      - run: pnpm install --frozen-lockfile
      - uses: tauri-apps/tauri-action@v0
        env:
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}
        with:
          projectPath: apps/desktop
          tagName: ${{ github.ref_name }}
          releaseDraft: true
```

Windows code signing (for SmartScreen) needs its own step; see [[Code Signing and SmartScreen]].

## AGENTS.md starter

```text
# AGENTS.md
Monorepo: pnpm. Apps: apps/mobile (Expo SDK 58), apps/web (Next.js 16.4), apps/desktop (Tauri 2.12).
Shared: packages/shared (zod schemas, api client, event names). DB: supabase/migrations.
Commands: pnpm dev:web | pnpm dev:mobile | pnpm test | pnpm typecheck | pnpm db:test
Rules: secrets only in server env; every table gets RLS from the migration template;
gate on the "pro" entitlement; validate every API body with packages/shared schemas;
never import apps/web/lib/supabase-admin.ts from shared or mobile code.
Definition of done: lint + typecheck + tests pass locally, output pasted in the PR.
```

## What great looks like (template acceptance bar)

A repo made from this template is ready for feature work when:

- [ ] `pnpm install && pnpm typecheck && pnpm test` passes on a clean clone in under ~5 minutes, and CI runs the same commands.
- [ ] `supabase db reset` rebuilds the local database from migrations + seed, and `pnpm db:test` proves a second user cannot read the first user's rows.
- [ ] Every API route validates its body with a schema from `packages/shared`, checks the user's JWT, and returns typed errors (`{ error: { code, message } }`).
- [ ] Both webhooks (RevenueCat, Stripe) verify their secret, are **idempotent** (event ID stored), and update one `entitlements` table that all apps read.
- [ ] `/.well-known/apple-app-site-association` and `/.well-known/assetlinks.json` are served from `apps/web` with the right content type, so links open the mobile app.
- [ ] Privacy, terms, support and web account-deletion pages exist and are linked from both store listings.
- [ ] One design-token source (`packages/shared/src/tokens.ts` or a tokens JSON) feeds mobile and web, so colours and spacing match ([[Design Tokens Starter Kit - CSS, Tailwind and XAML]]).
- [ ] `AGENTS.md` lists commands, the "never import admin code from shared" rule, and the definition of done; an AI can run the checks without asking.
- [ ] Secrets scan, dependency audit and RLS tests run on every PR ([[Dependency and Supply-Chain Hygiene]]).

## Entitlements: one table, two webhooks

Not run — check before use.

```sql
-- supabase/migrations/<timestamp>_entitlements.sql
create table public.entitlements (
  user_id uuid not null references auth.users(id) on delete cascade,
  entitlement text not null,                 -- 'pro'
  source text not null check (source in ('app_store','play_store','stripe','promo')),
  expires_at timestamptz,                    -- null = lifetime
  updated_at timestamptz not null default now(),
  primary key (user_id, entitlement, source)
);
alter table public.entitlements enable row level security;
create policy "entitlements: read own" on public.entitlements
  for select to authenticated using ((select auth.uid()) = user_id);
-- no insert/update policies: only the service role (webhooks) writes

create table public.webhook_events (
  id text primary key,                       -- provider event id, for idempotency
  provider text not null,
  received_at timestamptz not null default now()
);
alter table public.webhook_events enable row level security;   -- no policies: service role only

create or replace function public.has_entitlement(e text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.entitlements
    where user_id = (select auth.uid()) and entitlement = e
      and (expires_at is null or expires_at > now())
  );
$$;
```

RevenueCat webhook route in `apps/web` (Next.js App Router):

Not run — check before use. Event field names follow RevenueCat's webhook docs as generally known; check the current payload reference.

```ts
// apps/web/app/api/webhooks/revenuecat/route.ts
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";   // server-only module

function authorised(header: string | null) {
  const expected = `Bearer ${process.env.RC_WEBHOOK_SECRET}`;
  if (!header || header.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}

export async function POST(req: Request) {
  if (!authorised(req.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  const { event } = await req.json();
  const db = supabaseAdmin();

  // Idempotency: ignore events we've already processed
  const { error: dupe } = await db.from("webhook_events").insert({ id: event.id, provider: "revenuecat" });
  if (dupe) return NextResponse.json({ ok: true, duplicate: true });

  // Simplest robust approach: re-fetch the subscriber from RevenueCat's REST API instead of trusting
  // each event type, then write the current state. Shown here with the event fields only.
  const userId: string = event.app_user_id;
  const active = !["EXPIRATION"].includes(event.type);
  const source = event.store === "PLAY_STORE" ? "play_store" : "app_store";

  await db.from("entitlements").upsert({
    user_id: userId,
    entitlement: "pro",
    source,
    // expired → now; active with an end date → that date; active without one (lifetime) → null
    expires_at: !active
      ? new Date().toISOString()
      : event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null,
    updated_at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true });
}
```

Stripe follows the same shape: verify with `stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET)` using the **raw** request text, store `event.id` in `webhook_events`, then upsert `source: 'stripe'`. See [[In-app Purchases and Subscriptions]] and [[Monetisation and Payments]].

## Deep-link files served by `apps/web`

Not run — check before use. Replace the team ID, bundle ID, package name and SHA-256 fingerprint (from Play Console › App integrity for Play App Signing).

```ts
// apps/web/app/.well-known/apple-app-site-association/route.ts
export const dynamic = "force-static";
export function GET() {
  return Response.json({
    applinks: {
      details: [{ appIDs: ["TEAMID1234.com.example.product"], components: [{ "/": "/n/*" }, { "/": "/invite/*" }] }],
    },
  });
}
```

```json
// apps/web/public/.well-known/assetlinks.json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.example.product",
    "sha256_cert_fingerprints": ["AA:BB:CC:...:FF"]
  }
}]
```

Both must be served over HTTPS with no redirects. Full details and testing steps: [[Push Notifications and Deep Links]].

## eas.json profiles with environments

Not run — check before use.

```json
{
  "cli": { "version": ">= 16.0.0", "appVersionSource": "remote" },
  "build": {
    "development": { "developmentClient": true, "distribution": "internal", "environment": "development" },
    "preview":     { "distribution": "internal", "environment": "preview", "channel": "preview" },
    "production":  { "autoIncrement": true, "environment": "production", "channel": "production" }
  },
  "submit": {
    "production": {
      "ios": { "ascAppId": "YOUR_ASC_APP_ID" },
      "android": { "track": "internal", "releaseStatus": "draft" }
    }
  }
}
```

`environment` pulls variables from EAS environment variables (`eas env:create`), so secrets for source-map upload never live in the repo. `appVersionSource: "remote"` lets EAS manage build numbers so two CI runs never collide. (`cli.version` value is a placeholder; check the current eas-cli major.)

## Variant: adding a Discord bot to the same repo

Products with a community often add a Discord bot that shares accounts and Pro status with the app ([[Discord Bots Build Guide]], [[Template - Discord Bot]]).

```text
apps/
├─ bot/                      # discord.js or similar; long-running Node process (not serverless)
│  ├─ src/commands/          # slash commands
│  ├─ src/linking.ts         # /link → one-time code → web page → Supabase user id
│  └─ Dockerfile
```

| Concern | How it fits the template |
|---|---|
| Account linking | `/link` replies with a one-time URL to `apps/web/link?code=…`; the signed-in web page stores `discord_user_id` on the profile. Never ask for app passwords in Discord |
| Pro perks in Discord | Bot reads `has_entitlement('pro')` via a server-side query with the service key; grants a role. Run a nightly reconcile job to remove expired roles |
| Shared schemas | Bot imports `packages/shared` command payload and API types |
| Hosting | A small container host (bots need a persistent gateway connection); see [[Discord Bot Architecture and Scaling]] |
| Selling | Sell Pro on the web (Stripe) or through Discord's own monetisation; follow store rules if the same perk is unlocked in the iOS app ([[Discord Bot Monetisation and Growth]]) |
| Security | Bot token only in the host's secret store; least-privilege intents and permissions ([[Discord Bot Security, Permissions and Abuse Prevention]]) |

## Common AI mistakes when scaffolding this monorepo

| Mistake | Fix |
|---|---|
| Creates a second React version inside `apps/mobile` | One React version at the root; `pnpm why react` |
| Imports `supabase-admin.ts` from a shared util | Server-only modules live in `apps/web/lib` and start with `import "server-only"` |
| Parses Stripe webhooks with `req.json()` before verifying | Verify on the raw text body |
| Writes webhooks without idempotency | Store provider event IDs; ignore duplicates |
| Puts secrets in `app.config.ts` `extra` | Anything in the app config ships in the binary; use EAS server-side variables only for build-time secrets |
| Generates migrations without RLS "for now" | The migration template enables RLS in the same file |
| Commits `.env` | `.gitignore` + gitleaks in CI |
| Builds the desktop app before anything has users | Mobile or web first |

## What it costs to start

| Item | Cost at launch |
|---|---|
| Apple Developer Program | yearly fee (historically $99/yr; check Apple's current price) |
| Google Play developer account | one-time fee (historically $25; check) |
| Supabase | Free tier while building; **Pro before launch** (free projects pause after a week idle; Pro from $25/mo) |
| Vercel, PostHog, Sentry, Upstash | Free tiers cover an early app (check each pricing page) |
| RevenueCat | Free up to $2,500 monthly tracked revenue, then 1% |
| EAS Build | Free tier with queued builds; paid plans for priority builds |
| Claude API | Pay per token; set a monthly spend limit in the Console |
| Domain + email | Small yearly cost |
| Windows code-signing certificate (if desktop) | Yearly; see [[Code Signing and SmartScreen]] |

## Day-one checklist

- [ ] Repo created from this layout; `AGENTS.md` lists commands and conventions.
- [ ] Bundle ID / application ID decided (permanent).
- [ ] Supabase project + local stack; first migration has RLS on every table.
- [ ] Dev builds installed on your own iPhone and Android phone.
- [ ] CI green on an empty PR (lint, typecheck, tests, secret scan, RLS tests).
- [ ] Sentry and PostHog receiving events from a dev build.
- [ ] `.env.example` complete; real secrets only in Vercel/EAS/GitHub secret stores.
- [ ] Apple and Google developer accounts opened (Play identity checks and the 14-day test take time).
- [ ] Privacy policy, terms and a web account-deletion page stubbed in `apps/web`.

## Variant: a .NET desktop app plus an Expo companion

Many solo developers already ship C#/.NET Windows apps. When the phone app is a *companion* to one of those, the TypeScript-everywhere layout changes:

Not run — check before use.

```text
clipstack/
├─ desktop/                    # existing .NET solution (WPF/WinUI tray app)
│  ├─ ClipStack.sln
│  ├─ src/ClipStack.App/
│  ├─ src/ClipStack.Companion/  # LAN API (ASP.NET Core minimal API hosted in the tray app)
│  └─ src/ClipStack.Protocol/   # generated C# types from protocol/
├─ mobile/                     # Expo SDK 58 app
│  ├─ app/  src/  app.config.ts  eas.json
│  └─ src/protocol/            # generated TS types from protocol/
├─ protocol/                   # JSON Schemas: the single source of truth
│  ├─ pairing.schema.json
│  ├─ clip-send.schema.json
│  └─ CHANGELOG.md             # protocolVersion bumps
├─ web/                        # optional: licence portal, privacy policy, .well-known files
├─ .github/workflows/          # desktop-release.yml, mobile-eas.yml, protocol-check.yml
└─ AGENTS.md
```

| Concern | TS-everywhere template | .NET + Expo variant |
|---|---|---|
| Shared code | `packages/shared` imported by every app | Only `protocol/` schemas; types generated per language |
| Backend | Supabase | Often none: the desktop app *is* the server on the LAN |
| Payments | RevenueCat + Stripe | Desktop licence on the website (Paddle/Stripe/MoR); RevenueCat for the phone unlock |
| CI | One pnpm pipeline | Two pipelines (dotnet + EAS) and a protocol drift check |
| Package managers | pnpm | NuGet + pnpm (or npm) side by side |

A protocol drift check that fails CI if someone edits a schema without regenerating types:

Not run — check before use.

```yaml
# .github/workflows/protocol-check.yml
name: protocol-check
on: [pull_request]
jobs:
  drift:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24 }
      - run: npx quicktype -s schema protocol/*.schema.json -l csharp --namespace ClipStack.Protocol -o desktop/src/ClipStack.Protocol/Generated.cs
      - run: npx quicktype -s schema protocol/*.schema.json -l typescript -o mobile/src/protocol/generated.ts
      - run: git diff --exit-code   # fails if generated files weren't committed
```

## Backend note (2026-11-28)

The template uses Supabase. If you were considering **PocketBase** as a self-hosted single-binary alternative: its GitHub repository (`pocketbase/pocketbase`) was **archived on 2026-10-26** and is read-only; the README says the repo moved to `ganigeorgiev.com/pocketbase/pocketbase`. That means no GitHub issues or releases there any more. Check the new home's activity before starting a new project on it, and see [[Backend Services and Auth]] for the alternatives.

## Worked example

**Goal:** start the repo for the Expo companion to an existing .NET clipboard-history tray app ("ClipStack", an example name) on a Saturday and have both apps talking by Sunday night.

**Step 1 — create the layout.** Move the existing solution into `desktop/`, then:

Not run — check before use.

```sh
mkdir protocol mobile
npx create-expo-app@latest mobile          # Expo SDK 58 default template
cd mobile && npx expo install expo-dev-client expo-secure-store expo-camera @tanstack/react-query zod
cd .. && dotnet new classlib -o desktop/src/ClipStack.Protocol -f net10.0
dotnet sln desktop/ClipStack.sln add desktop/src/ClipStack.Protocol
```

Target **net10.0** (LTS) for the protocol library, because .NET 8 and 9 left support on 2026-11-10 and an STS release (.NET 11) gives only 2 years.

**Step 2 — write the first schema** (`protocol/pairing.schema.json`): `{ deviceName, publicKey, protocolVersion }` with `additionalProperties: false`. Generate both type files and commit them.

**Step 3 — add the LAN endpoint to the tray app.** Minimal API bound to the LAN interface only, behind the pairing token (see [[Cross-platform Companion Apps]] for the pairing flow and [[Tray Startup Single Instance and Hotkeys]] for hosting inside a tray app).

Not run — check before use.

```csharp
// desktop/src/ClipStack.Companion/CompanionHost.cs
var builder = WebApplication.CreateSlimBuilder();
var lanIp = System.Net.IPAddress.Parse("192.168.1.20");          // the chosen LAN adapter's address, from settings
builder.WebHost.ConfigureKestrel(k => k.Listen(lanIp, 5730));     // LAN only; firewall prompt appears on first run
var app = builder.Build();
app.MapGet("/api/health", () => Results.Ok(new { protocolVersion = 1 }));
await app.StartAsync();                                            // runs alongside the WPF dispatcher
```

**Step 4 — call it from the phone.** Use the `fetchPresets` pattern from [[App Dev Learning Resources]] against `/api/health` first; show "Connected (protocol 1)".

**Step 5 — AGENTS.md** for the combined repo:

Not run — check before use.

```text
# AGENTS.md
Repo: desktop/ (.NET 10, WPF tray app, ASP.NET Core minimal API on port 5730),
mobile/ (Expo SDK 58, Expo Router, TypeScript), protocol/ (JSON Schema, source of truth).
Never hand-edit generated protocol files; edit protocol/*.schema.json and regenerate.
Desktop: dotnet build desktop/ClipStack.sln; dotnet test desktop/ClipStack.sln
Mobile: cd mobile && npx expo start --dev-client; npx tsc --noEmit
Secrets: none in the repo. Pairing tokens live in Windows Credential Manager (desktop)
and expo-secure-store (mobile).
```

**Step 6 — Sunday-night check.** Desktop builds and tests green; dev build on the phone shows "Connected (protocol 1)"; CI runs dotnet build/test, `tsc --noEmit` and the protocol drift check.

## Pitfalls
- **Monorepo + Metro:** Expo supports monorepos, but duplicated React versions across workspaces cause "invalid hook call" errors. Keep one React version at the root.
- **Server-only code in shared packages:** never import `supabase-admin.ts` or anything reading secret env vars from `packages/shared`. It will end up in the mobile bundle.
- **One user ID everywhere:** use the Supabase user ID as the RevenueCat app user ID, the PostHog distinct ID and the Sentry user ID, so data joins up.
- **Don't build the desktop app first.** Ship mobile or web, then add the desktop companion once people use it (see [[Cross-platform Companion Apps]]).
- **Shared package importing React Native or Next-only modules** breaks the other app's build. Keep `packages/shared` platform-neutral.
- **Skipping the local Supabase stack** and editing production tables in the dashboard: migrations drift from reality.
- **Binding the companion API to every interface without auth.** Anyone on the same Wi-Fi (or a public hotspot) could call it. Require the pairing token on every request.
- **Starting new .NET code on .NET 8 or 9.** Both left support on 2026-11-10; use .NET 10 (LTS) or 11 (STS).

## FAQ

**Do I need a monorepo?**
No, but it keeps shared schemas, CI and agent instructions in one place. For a .NET desktop app plus an Expo companion, one repo with `desktop/`, `mobile/` and `protocol/` is the simplest.

**pnpm, npm or bun?**
pnpm for workspaces; npm is fine for a single Expo app. Don't mix lockfiles in one repo.

**Do I need Supabase if my phone app only talks to my PC?**
No. Add a backend only for accounts, cloud sync, server-side entitlements or push from the internet.

**Where should webhooks for RevenueCat and Stripe live?**
In server routes of `apps/web` (or any server you control), verified with the webhook secret. Never in the mobile app.

**Can I use Electron instead of Tauri in this template?**
Yes; swap `apps/desktop`. Electron gives identical Chromium but larger installers; see [[Web and Desktop Frameworks]].

**How do I keep an AI agent from leaking secrets into client code?**
State the rule in `AGENTS.md`, keep server-only modules out of `packages/shared`, and run `gitleaks` in CI. See [[App Security Basics]].

**Is PocketBase still a safe choice?**
Its GitHub repo was archived on 2026-10-26 and moved elsewhere, so check the project's new home and release activity before relying on it. Supabase or Convex are the safer defaults in this vault.

**Can Flutter replace Expo in this template?**
Yes, but `packages/shared` stops being shared: generate Dart types from JSON Schema or OpenAPI instead (the .NET variant above shows the pattern). See [[Mobile App Build Walkthrough with Flutter]].

**Should webhooks write the entitlement from the event, or re-fetch?**
Re-fetching the customer's current state from RevenueCat or Stripe on each event is more robust (events can arrive out of order); writing from the event is simpler. Either way, make it idempotent.

**How do I keep the mobile and web UI consistent?**
Share design tokens (colours, spacing, radii, type scale) from one source, not components. Native and web components differ; tokens don't.

## Unverified / changes fast
- Apple and Google developer fees for 2026.
- Whether Expo SDK 58's Metro config needs any manual monorepo settings.
- `tauri-action` inputs and current major version.
- PocketBase's status at its new location after the 2026-10-26 GitHub archive.
- `quicktype` accepting a glob of several schemas in one run (may need one call per file).
- RevenueCat webhook field names (`app_user_id`, `expiration_at_ms`, `store`, `type`) and the `eas.json` `environment` / `cli.version` values are from general knowledge; check current docs.

## Real-world references
- [[Reference Repos - Backends and APIs]] — backend repos to borrow structure from.
- [[Reference Repos - Mobile Apps]] — Expo and RN apps with real monorepo layouts.
- [[Architecture Case Studies - Web, Backend and SaaS]] — how small SaaS products structure web plus API.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — the desktop half of the CI.
- Expo monorepo guide: https://docs.expo.dev/guides/monorepos/
- pnpm workspaces: https://pnpm.io/workspaces
- Supabase local development: https://supabase.com/docs/guides/local-development
- PocketBase GitHub repository (archived 2026-10-26): https://github.com/pocketbase/pocketbase

## Sources
- https://expo.dev/changelog/sdk-58 (checked 2026-11)
- https://docs.expo.dev/build/building-on-ci/ (2026-11)
- https://docs.expo.dev/eas/json/ (2026-11)
- https://nextjs.org/docs/app/getting-started/installation (2026-11)
- https://nextjs.org/blog (2026-11)
- https://v2.tauri.app/start/create-project/ (2026-11)
- https://v2.tauri.app/blog/ (2026-11)
- https://supabase.com/docs/guides/database/postgres/row-level-security (2026-11)
- https://supabase.com/pricing (2026-11)
- https://www.revenuecat.com/docs/getting-started/installation/expo (2026-11)
- https://www.revenuecat.com/pricing (2026-11)
- https://posthog.com/docs/libraries/react-native (2026-11)
- https://docs.sentry.io/platforms/react-native/manual-setup/expo/ (2026-11)
- https://upstash.com/docs/redis/sdks/ratelimit-ts/gettingstarted (2026-11)
- https://platform.claude.com/docs/en/about-claude/models/overview.md (2026-11)
- https://platform.claude.com/docs/en/api/rate-limits.md (2026-11)
- https://docs.expo.dev/guides/monorepos/ (general knowledge, not re-fetched)
- https://github.com/pocketbase/pocketbase — "archived by the owner on Oct 26, 2026", README points to the new home (checked 2026-11-28)
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 8/9 end of support 2026-11-10 (2026-11-28)

- https://www.revenuecat.com/docs/integrations/webhooks (general knowledge, not re-fetched)
- https://docs.stripe.com/webhooks (general knowledge, not re-fetched)
- https://docs.expo.dev/eas/environment-variables/ (general knowledge, not re-fetched)

## Related
- [[Template - Expo Mobile App]] · [[Template - Next.js SaaS App]] · [[Template - TypeScript Monorepo]] · [[Template - Discord Bot]] · [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] · [[Push Notifications and Deep Links]]
- [[Choosing an App Stack]] · [[Mobile Frameworks]] · [[Mobile App Build Walkthrough with Expo]] · [[Web and Desktop Frameworks]] · [[Backend Services and Auth]] · [[Building with AI]] · [[App Security Basics]] · [[Offline-first and Sync]] · [[In-app Purchases and Subscriptions]] · [[Desktop Starter Template]] · [[App Development MOC]]
