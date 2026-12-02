---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, open-source, saas, boilerplate, starter-kit, stripe, auth, multi-tenant, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "26 checked open-source SaaS starters and boilerplates across stacks (Next.js: nextjs/saas-starter, ixartz SaaS-Boilerplate, BoxyHQ, next-saas-stripe-starter, Blazity next-enterprise; Wasp Open SaaS; Epic Stack; SvelteKit CMSaasStarter; Rails Bullet Train; Django cookiecutter-django and Apptension; Laravel starter kits; Go Pagoda; .NET PlatformPlatform and ABP; Payload, Refine, kriasoft) plus billing and auth references (stripe-samples, Lemon Squeezy's sample, Better Auth, Polar), with licences, last commit on 2026-12-01, what each includes (auth, teams, billing, i18n, tests), the archived ones (vercel/nextjs-subscription-payments, remix-run/indie-stack) and an idempotent Stripe webhook + entitlements example."
use-when: ["starting a SaaS and choosing a boilerplate or starter kit for a stack", "checking what a starter includes before trusting it (teams, roles, billing, webhooks, tests)", "learning how real starters do multi-tenancy, subscriptions, webhooks and auth", "checking whether a starter can be used in a paid closed-source product", "avoiding archived or abandoned SaaS templates"]
stack: [nextjs, react, typescript, sveltekit, rails, django, laravel, go, dotnet, stripe, postgres]
level: intermediate
---

# Reference Repos - SaaS Starters and Boilerplates

> [!summary] TL;DR
> - **Almost all are MIT** (copy freely with notice): nextjs/saas-starter, ixartz SaaS-Boilerplate, Wasp Open SaaS, Epic Stack, next-saas-stripe-starter, next-enterprise, Bullet Train, Apptension, CMSaasStarter, Pagoda, PlatformPlatform, Laravel starter kits (MIT in `composer.json`), Payload, Refine, kriasoft. **BoxyHQ** is Apache-2.0, **cookiecutter-django** BSD-3. **ABP is LGPL-3.0** (fine as a library, keep it dynamically linked and replaceable; read the licence).
> - **Archived or stale on 2026-12-01:** `vercel/nextjs-subscription-payments` (**archived**), `remix-run/indie-stack` (**archived**), `t3-oss/create-t3-app` and `nextjs/saas-starter` (last commits 2025-12), `saasfly` (moved to `nextify-limited/saasfly`, last commit 2025-08), `async-labs/saas` (2025-03). Old ≠ useless, but upgrade Next.js/auth libraries before shipping.
> - **Pick by stack:** Next.js minimal → **`nextjs/saas-starter`** (Drizzle, Stripe, teams, ~10 files to read); Next.js with everything (i18n, tests, Storybook, multi-tenant orgs) → **ixartz `SaaS-Boilerplate`**; React + Node without wiring → **Wasp Open SaaS**; React Router full-stack with decision records → **Epic Stack**; Rails → **Bullet Train**; Django → **cookiecutter-django** (+ **Apptension** for a React front end); Laravel → official **starter kits**; Go → **Pagoda**; .NET multi-tenant on Azure → **PlatformPlatform**.
> - **What a starter rarely gets right, so check it yourself:** idempotent webhooks, entitlements separate from Stripe objects, team roles enforced server-side, tenant isolation in every query, account deletion and data export, email deliverability. The code below covers the first two.
> - **Read the Epic Stack's `docs/decisions/`** (48 short decision records: SQLite, sessions, CSP, TOTP, passkeys, rate limiting, honeypots, image storage) even if you never use the stack. It's the best free "why" document for a web app.

## Use this note when
- You are starting a SaaS and want a starter kit, or a real codebase to compare your own setup with.
- You need to judge a boilerplate before trusting it (what's inside, how fresh, what licence).
- You are building teams, billing or webhooks and want a reference implementation.

Read something else when:
- Building the SaaS step by step → [[Template - Next.js SaaS App]], [[Full-stack Starter Template for a Solo Dev]], [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]].
- Billing details → [[Payments Backend Deep Dive - Stripe Paddle and Polar]], [[Payment Providers Compared - Fees Table]].
- Auth choices → [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]], [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].
- Teams and tenants → [[Multi-Tenant and Team Accounts]], [[Authorization Architecture - Roles, Permissions and Policies]].
- Finished web apps rather than starters (Cal, Documenso, Plane, Twenty) → [[Reference Repos - Websites and Web Apps]].

## How an AI should use this note
- **Use a starter as a reference first, a base second.** Copying a whole starter brings its choices (ORM, auth, hosting); read the comparison table and confirm each choice fits.
- **Check freshness:** last commit, framework major (Next.js 16.4.6 on npm 2026-12-01), auth library version (Better Auth 1.7.29), Stripe SDK (stripe-node 23.2.0).
- **Run its tests** after cloning; a starter without tests is a starter you must test.
- **Don't copy secrets files.** Several starters commit `.env` examples; never commit real values ([[Developer Secrets Manager and Encrypted .env Build Guide]]).
- **Cite** as `owner/repo` + path + date (2026-12-01).

## Quick-pick table

| Starter | Stack | Licence | Last commit | Auth | Teams/orgs | Billing | Tests |
|---|---|---|---|---|---|---|---|
| `nextjs/saas-starter` | Next.js, Drizzle, Postgres, shadcn/ui | MIT | 2025-12-11 | Email/password, JWT cookie | Teams + roles | Stripe Checkout + portal + webhook | No suite seen |
| `ixartz/SaaS-Boilerplate` | Next.js, Drizzle, Clerk, shadcn/ui | MIT | 2026-08-21 | Clerk (MFA, social, passkeys via Clerk) | Multi-tenant orgs | Stripe | Vitest, Playwright, Storybook, Checkly |
| `ixartz/Next-js-Boilerplate` | Next.js (non-SaaS base) | MIT | 2026-11-19 | Clerk | — | — | Vitest, Playwright |
| `wasp-lang/open-saas` | Wasp (React + Node + Prisma) | MIT | 2026-11-25 | Email, Google, GitHub, Discord (Wasp auth) | — | Stripe, Lemon Squeezy, Polar (check) | E2E folder |
| `epicweb-dev/epic-stack` | React Router, Prisma, SQLite (LiteFS), Fly.io | MIT | 2026-10-25 | Sessions, TOTP 2FA, passkeys, GitHub OAuth | RBAC permissions | — | Vitest, Playwright, MSW |
| `boxyhq/saas-starter-kit` | Next.js (pages), Prisma | Apache-2.0 | 2026-05-08 | NextAuth, SAML SSO, Directory Sync (SCIM) | Teams | Stripe (`sync-stripe.js`) | Jest, Playwright |
| `mickasmt/next-saas-stripe-starter` | Next.js 16, Better Auth, Drizzle | MIT | 2026-09-28 | Better Auth | Orgs, roles, admin panel | Stripe | **unverified** |
| `Blazity/next-enterprise` | Next.js (base, not SaaS) | MIT | 2026-12-01 | — | — | — | Vitest, Playwright, Storybook |
| `scosman/CMSaasStarter` (was CriticalMoments) | SvelteKit, Supabase | MIT | 2026-03-21 | Supabase Auth | — | Stripe | Vitest |
| `bullet-train-co/bullet_train` | Rails, Hotwire, Avo admin | MIT | 2026-11-25 | Devise (2FA) | Teams, invitations, roles | Optional (paid add-on is separate) | Rails tests |
| `cookiecutter/cookiecutter-django` | Django template | BSD-3 | 2026-11-25 | django-allauth (MFA) | — | — | pytest |
| `apptension/saas-boilerplate` | Django + GraphQL + React, AWS/Render | MIT | 2026-11-27 | JWT, social, 2FA | Tenants | Stripe | Jest, pytest |
| `laravel/react-starter-kit`, `vue-starter-kit` | Laravel, Inertia | MIT | 2026-11-25 | Laravel auth (2FA) | — | (Cashier separately) | Pest/PHPUnit |
| `mikestefanello/pagoda` | Go, Echo, Ent, HTMX | MIT | 2026-10-30 | Sessions | — | — | Go tests |
| `PlatformPlatform/PlatformPlatform` | .NET, React, Azure, Aspire | MIT | 2026-07-06 | Passwordless email, (check) | Multi-tenant | (check) | xUnit, Playwright |
| `abpframework/abp` | ASP.NET Core framework | **LGPL-3.0** | 2026-12-01 | Identity, OpenIddict | Multi-tenancy module | Payment module (check) | Yes |
| `kriasoft/react-starter-kit` | React, Bun, tRPC, Cloudflare Workers | MIT | 2026-10-02 | Better Auth (check) | — | Stripe | Vitest |
| `payloadcms/payload` | Next.js-native CMS/app framework | MIT | 2026-12-01 | Built-in | Multi-tenant plugin | — | Yes |
| `refinedev/refine` | React admin/internal-tool framework | MIT | 2026-09-10 | Providers | — | — | Yes |

Billing and auth references: `stripe-samples/subscription-use-cases` (MIT, 2026-05-01), `lmsqueezy/nextjs-billing` (MIT, 2026-06-17; **Lemon Squeezy closed to new stores on 2026-11-16**, so study only), `better-auth/better-auth` (MIT, 2026-11-30), `polarsource/polar` (Apache-2.0, 2026-12-01), `stripe/stripe-node` (MIT).

**Archived/stale:** `vercel/nextjs-subscription-payments` (archived; last commit 2025-01-23), `remix-run/indie-stack` (archived), `t3-oss/create-t3-app` (2025-12-13), `shadcn-ui/taxonomy` (an older Next.js 13 demo), `nextify-limited/saasfly` (2025-08-04), `async-labs/saas` (2025-03-21), `redwoodjs/redwood` (now redirects to `redwoodjs/graphql`, 2025-12-13). `lemonsqueezy/nextjs-billing` returned 404; the sample lives at `lmsqueezy/nextjs-billing`.

## Decision guide

| If… | Then |
|---|---|
| You know Next.js and want the least code to understand | `nextjs/saas-starter`, upgraded; add tests |
| You want auth, orgs and i18n solved and accept a paid auth service | ixartz `SaaS-Boilerplate` (Clerk) |
| You want to keep auth data in your own DB with Next.js | next-saas-stripe-starter (Better Auth) |
| Your first customers are companies asking for SSO and SCIM | BoxyHQ for the flow, or Bullet Train + a SAML library |
| You don't want to wire React + Node + Prisma yourself | Wasp Open SaaS (accept the Wasp compiler as a dependency) |
| You value documented decisions and a small-ops deploy (SQLite on Fly.io) | Epic Stack |
| You write Ruby, Python, PHP or Go | Bullet Train, cookiecutter-django (+ Apptension), Laravel kits, Pagoda |
| You are a .NET shop on Azure | PlatformPlatform (MIT); ABP if you want a full framework and accept LGPL |
| Your product is content-heavy (docs, catalogue, publishing) | Payload |
| The template you found was last touched over a year ago | Use it as a reference only, or budget an upgrade day first |

## Starter evaluation scorecard

Score a candidate starter before cloning it. 0 = missing, 1 = partial, 2 = solid. Under 14 of 24: use it as a reference, not a base.

| # | Check | How to verify in 10 minutes |
|---|---|---|
| 1 | Last commit within 6 months | Repo page / `commits.atom` |
| 2 | Framework on a current major | `package.json` / `Gemfile.lock` / `pyproject.toml` |
| 3 | Licence permissive and present at repo root | `LICENSE` file, not only README |
| 4 | Tests exist and CI runs them | `.github/workflows/`, test folders |
| 5 | Webhook signature verification | Search for `constructEvent` / `verify` in the webhook route |
| 6 | Webhook idempotency | A processed-events table or unique constraint on event IDs |
| 7 | Server-side role checks | Search for permission helpers used in API routes, not just components |
| 8 | Tenant scoping in queries | Queries filter by team/org ID; no global lists |
| 9 | Account deletion and export | Routes or jobs that delete user/team data |
| 10 | Secrets handling | `.env.example` only, no real keys; env validation at boot |
| 11 | Email (verification, invites, receipts) with a real provider | Mailer config, templates |
| 12 | Observability (errors, logs) | Sentry/OpenTelemetry/Checkly config |

The scorecard echoes [[Release Readiness Checklist - Any App]]; a starter that scores low there will score low here.

## Licence key

| Licence | Closed paid SaaS? | Notes |
|---|---|---|
| MIT, BSD-3, Apache-2.0 | Yes | Keep notices; Apache: NOTICE and changes |
| LGPL-3.0 (ABP) | Yes as a library | Users must be able to replace the LGPL library; modifications to ABP itself stay LGPL. Commercial ABP modules are separate products |
| AGPL (Documenso, Plane, Twenty — see websites note) | Study only for a hosted closed product | Network use counts |

A SaaS isn't distributed, so permissive vs copyleft matters most for code you also ship to clients (desktop, mobile, on-prem). Still: avoid copyleft in the core, so on-prem or white-label deals stay possible.

## 1. Next.js starters

### `nextjs/saas-starter`
- **Layout (checked):** `app/`, `components/ui/`, `lib/auth/` (password hashing, session JWT in a cookie, middleware helpers), `lib/db/` (Drizzle schema: users, teams, team members, activity logs, invitations; queries; migrations; seed), `lib/payments/` (Stripe Checkout, customer portal, webhook handling), `middleware.ts`, `drizzle.config.ts`.
- **Study:** the smallest complete SaaS: sign-up → team → Stripe subscription → webhook updates team plan → **activity log**. Read all of it in an hour.
- **Watch out:** last commit 2025-12-11; upgrade Next.js and check middleware/`proxy` naming (Vercel's chatbot uses `proxy.ts`, which suggests a newer convention; check Next.js docs for your version).

### ixartz `SaaS-Boilerplate`
- **Layout (checked):** `src/app/`, `src/features/`, `src/components/`, `src/libs/`, `src/locales/` (i18n with Crowdin), `src/models/`, `src/templates/`, `migrations/`, `tests/`, `.storybook/`, `checkly.config.ts` (monitoring as code), `codecov.yml`, `knip.config.ts` (unused code), `lefthook.yml` (git hooks), `commitlint.config.ts`, `skills/`.
- **Study:** **the tooling around a SaaS**: unit + E2E + visual tests, monitoring checks in code, commit linting, unused-export detection. Even with a different stack, copy the CI shape.
- **Note:** relies on Clerk (a paid service at scale) for auth and orgs ([[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]).

### BoxyHQ `saas-starter-kit`
- **Layout (checked):** Next.js pages router, `prisma/`, `models/`, `lib/`, `locales/`, `tests/e2e/`, `__tests__/lib/`, `sync-stripe.js` (pull products/prices from Stripe into the DB), `delete-team.js`, `check-locale.js`/`find-dupe-locale.js` (i18n hygiene), `sentry.client.config.ts`, `.do/` and `app.json` deploy configs.
- **Study:** **enterprise features early**: SAML SSO, SCIM directory sync, audit logs, webhooks to customers. Read before your first B2B deal asks for SSO.

### next-saas-stripe-starter and next-enterprise
- **next-saas-stripe-starter** (MIT, 2026-09-28): Next.js 16, Better Auth, Drizzle, roles, organisations, admin panel; a fresher alternative to `nextjs/saas-starter`.
- **next-enterprise** (MIT, 2026-12-01): not a SaaS kit; a strict, well-tooled Next.js base (testing, Storybook, OpenTelemetry, bundle analysis) to add SaaS pieces to.

## 2. Full-stack frameworks with SaaS templates

### Wasp Open SaaS — `wasp-lang/open-saas`
- **Layout (checked, `template/app/src/`):** `auth/`, `payment/`, `admin/` (dashboard), `analytics/`, `file-upload/` (S3 presigned uploads), `demo-ai-app/`, `landing-page/`, `user/`, `server/`, `shared/`; `main.wasp.ts` (app spec), `schema.prisma`, `AGENTS.md`, `CLAUDE.md`; `e2e-tests/`, `blog/` (Astro docs).
- **Study:** a declarative app spec (routes, auth methods, jobs, APIs) generating the wiring; payment processors behind one interface; admin analytics with daily stats jobs. Wasp itself is MIT (2026-12-01).

### Epic Stack — `epicweb-dev/epic-stack`
- **Layout (checked):** `app/` (`routes/`, `components/`, `utils/`), `server/`, `prisma/`, `tests/`, `other/`, `docs/` (`authentication.md`, `caching.md`, `apis.md` ...), **`docs/decisions/` 000–048**, `fly.toml`, `playwright.config.ts`.
- **Decision records worth reading:** `003-sqlite.md`, `007-sessions.md`, `008-content-security-policy.md` + `022-report-only-csp.md`, `014-totp.md`, `025-rate-limiting.md`, `028-permissions-rbac.md`, `032-csrf.md` then `035-remove-csrf.md` (why CSRF tokens were dropped with SameSite cookies), `033-honeypot.md`, `039-passkeys.md`, `043-pwnedpasswords.md`, `048-allowed-hosts.md`.
- **Lesson:** small, dated decisions with reasons; copy the habit into your own repo with a `docs/decisions/` folder ([[Architecture Decision Records]]).

### Payload, Refine, kriasoft
- **Payload** (MIT): a Next.js-native backend (collections, auth, admin UI, access control functions); good when the SaaS is content-heavy.
- **Refine** (MIT): admin panels and internal tools on any API; for your back-office.
- **kriasoft/react-starter-kit** (MIT): Bun, tRPC, Cloudflare Workers, Stripe; edge-first stack.

## 3. Other stacks

- **Bullet Train (Rails, MIT):** `app/` with `avo/` admin, `models/`, `controllers/`, `mailboxes/`, `zapier/` (a Zapier integration in the template), `render.yaml`, `gitpod.Dockerfile`. Teams, invitations, roles, API with OpenAPI (`.redocly.yaml`), webhooks. The most complete open B2B template in this list.
- **cookiecutter-django (BSD-3):** production settings, Celery, Docker, django-allauth, Sentry; a project generator, not an app. Add billing with dj-stripe or your own webhooks.
- **Apptension SaaS Boilerplate (MIT):** `packages/backend/` (Django, GraphQL), `webapp/` + `webapp-libs/` (React), `workers/` (Lambda), `infra/` (AWS CDK), `contentful/`, `mcp-server/`; `CLAUDE.md`, `RELEASE_PLAN.md`.
- **Laravel starter kits (MIT):** official React/Vue + Inertia kits with auth and settings; add Laravel Cashier for Stripe/Paddle.
- **Pagoda (Go, MIT):** `pkg/` has `handlers/`, `middleware/`, `session/`, `form/`, `htmx/`, `tasks/` (background jobs), `pager/`, `services/` (DI container), `ui/`; `ent/` ORM. Server-rendered Go with HTMX; small and fast ([[Go API Backend Zero to Deployed]]).
- **PlatformPlatform (.NET, MIT):** `application/` with `AppGateway/` (YARP), `AppHost/` (.NET Aspire), `account/`, `main/`, `shared-kernel/`, `shared-webapp/`; `cloud-infrastructure/` (Azure Bicep), `developer-cli/`, `AGENTS.md`, `.mcp.json`. Vertical slices, multi-tenant, infrastructure as code. Read with [[Template - ASP.NET Core API]].
- **ABP (LGPL-3.0):** big ASP.NET Core framework with modules (identity, tenant management, permissions, audit logging). Powerful; heavy; licence and commercial modules need reading.

## Pattern index: where to look for X

| You want to build… | Look at | Folder / file | Licence |
|---|---|---|---|
| Smallest team + Stripe flow | nextjs/saas-starter | `lib/payments/`, `lib/db/schema.ts` | MIT |
| Activity/audit log | nextjs/saas-starter; BoxyHQ; ABP | `lib/db/`; audit logs; Audit Logging module | MIT / Apache-2.0 / LGPL |
| Team invitations and roles | Bullet Train; nextjs/saas-starter | `app/models/`; `invitations` table | MIT |
| SAML SSO and SCIM | BoxyHQ | `lib/`, `pages/api/` | Apache-2.0 |
| Sync Stripe products to DB | BoxyHQ | `sync-stripe.js` | Apache-2.0 |
| Multiple payment processors behind one interface | Open SaaS | `src/payment/` | MIT |
| TOTP, passkeys, honeypots, rate limits with reasons | Epic Stack | `docs/decisions/` | MIT |
| CI tooling (Checkly, Knip, Lefthook, Codecov) | ixartz SaaS-Boilerplate | root configs | MIT |
| Multi-tenant .NET with Aspire and Bicep | PlatformPlatform | `application/`, `cloud-infrastructure/` | MIT |
| Server-rendered Go + HTMX | Pagoda | `pkg/handlers`, `pkg/htmx` | MIT |
| Zapier integration in a template | Bullet Train | `zapier/` | MIT |
| Presigned S3 uploads | Open SaaS | `src/file-upload/` | MIT |
| Admin panel | Bullet Train (Avo); Refine; Payload | | MIT |
| Subscription flows (fixed, usage-based) | stripe-samples | `subscription-use-cases` | MIT |

## How to use these references (quality bar)
- [ ] Last commit within 12 months, or you've upgraded the framework, auth and Stripe SDK.
- [ ] Tests run green after cloning.
- [ ] Webhooks verified by signature and idempotent (processed-event table).
- [ ] Entitlements (what a customer may use) stored separately from raw Stripe objects.
- [ ] Every query is scoped by tenant/team; a test proves user A can't read team B's data.
- [ ] Account deletion and data export exist ([[GDPR and Data Protection for Small Apps]]).
- [ ] No real secrets in the repo; `.env.example` only.

## Security review of a freshly cloned starter (first afternoon)
- [ ] Rotate every example secret; generate new session/JWT secrets; confirm the app refuses to boot without them.
- [ ] Cookies: `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`), short-lived sessions with rotation ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]).
- [ ] Password hashing uses Argon2id or bcrypt with a sane cost; no custom crypto.
- [ ] Rate limits on sign-in, sign-up, password reset and invitation endpoints (Epic Stack `025-rate-limiting.md`).
- [ ] CSP header present (Epic Stack `008`/`022`); no inline scripts you didn't intend.
- [ ] Invitations expire and are single-use; accepting one checks the email matches.
- [ ] Admin routes require an admin role on the server and are logged.
- [ ] Dependencies audited (`npm audit`, `pip-audit`, `bundle audit`) and the lockfile committed.
- [ ] Run [[Security Code Review Checklist - Apps That Hold Secrets]] before the first paying customer.

## What great looks like (for a SaaS built from these references)
- [ ] Sign-up to first value in under 2 minutes; email verification doesn't block the first session.
- [ ] Teams with owner/admin/member roles, invitations that expire, and role checks on the server.
- [ ] Billing: checkout, customer portal, trials, dunning, cancellation at period end, proration rules ([[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]).
- [ ] Webhooks: verified, idempotent, retried safely, with a replay tool.
- [ ] Audit log of security-relevant actions per team.
- [ ] Observability: errors, slow queries, webhook failures alert ([[Observability Logs Metrics Traces and Uptime]]).
- [ ] UK/EU/US tax handled by a merchant of record or your Stripe Tax setup ([[Payment Providers Compared - Fees Table]]).

## Worked example: a booking SaaS for tutors (Next.js)
1. **Start:** `nextjs/saas-starter` (MIT) cloned, then upgraded; teams = tutoring businesses.
2. **Auth:** password auth replaced with Better Auth (MIT) for passkeys and OAuth ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]).
3. **Billing:** Stripe subscriptions per team, seats = tutors; entitlements table and idempotent webhook (code below).
4. **Decisions:** `docs/decisions/` folder started, modelled on the Epic Stack (rate limiting, CSP, sessions).
5. **CI:** Playwright + Vitest + Knip + Lefthook copied from ixartz's setup (MIT, notice kept).
6. **Not used:** Cal.diy's code (see websites note) for scheduling; studied only where licence required.

## Code: idempotent Stripe webhook with an entitlements table (Next.js route handler)

Not run — check before use. Next.js App Router, `stripe` 23.x (npm 23.2.0 on 2026-12-01), `postgres` (postgres.js) 3.x. Stripe API field names (for example where `current_period_end` lives on subscriptions) change between API versions; check your account's pinned API version.

```sql
-- migrations/0005_billing.sql
CREATE TABLE stripe_events (
  id           text PRIMARY KEY,           -- evt_...
  type         text NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

CREATE TABLE entitlements (
  team_id         uuid PRIMARY KEY REFERENCES teams(id) ON DELETE CASCADE,
  plan            text NOT NULL DEFAULT 'free',      -- free | pro | business
  seats           int  NOT NULL DEFAULT 1,
  status          text NOT NULL DEFAULT 'active',    -- active | past_due | canceled
  stripe_customer text UNIQUE,
  stripe_sub      text UNIQUE,
  updated_from    text,                              -- last event id applied
  updated_at      timestamptz NOT NULL DEFAULT now()
);
```

```ts
// app/api/stripe/webhook/route.ts
import Stripe from "stripe";
import postgres from "postgres";

export const runtime = "nodejs"; // raw body + crypto; not the edge runtime

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
const sql = postgres(process.env.DATABASE_URL!, { max: 5 });
const PRICE_TO_PLAN: Record<string, "pro" | "business"> = {
  [process.env.STRIPE_PRICE_PRO!]: "pro",
  [process.env.STRIPE_PRICE_BUSINESS!]: "business",
};

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("missing signature", { status: 400 });

  const raw = await req.text(); // must be the exact raw body for signature checks
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("bad signature", { status: 400 });
  }

  // Idempotency: record the event first; if it's already processed, acknowledge and stop.
  const [row] = await sql`
    INSERT INTO stripe_events (id, type) VALUES (${event.id}, ${event.type})
    ON CONFLICT (id) DO UPDATE SET type = EXCLUDED.type
    RETURNING processed_at`;
  if (row?.processed_at) return new Response("ok (duplicate)", { status: 200 });

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object as Stripe.Checkout.Session;
        const teamId = s.client_reference_id; // set when creating the session
        if (teamId && s.customer) {
          await sql`
            INSERT INTO entitlements (team_id, stripe_customer, updated_from)
            VALUES (${teamId}, ${String(s.customer)}, ${event.id})
            ON CONFLICT (team_id) DO UPDATE SET stripe_customer = EXCLUDED.stripe_customer,
              updated_from = EXCLUDED.updated_from, updated_at = now()`;
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        // Don't trust event order: re-fetch the current subscription state from Stripe.
        const ref = event.data.object as Stripe.Subscription;
        const sub = await stripe.subscriptions.retrieve(ref.id);
        const item = sub.items.data[0];
        const plan = sub.status === "canceled" ? "free" : PRICE_TO_PLAN[item?.price.id ?? ""] ?? "free";
        const seats = item?.quantity ?? 1;
        const status = sub.status === "active" || sub.status === "trialing" ? "active"
                     : sub.status === "past_due" || sub.status === "unpaid" ? "past_due"
                     : "canceled";
        await sql`
          UPDATE entitlements
          SET plan = ${plan}, seats = ${seats}, status = ${status},
              stripe_sub = ${sub.id}, updated_from = ${event.id}, updated_at = now()
          WHERE stripe_customer = ${String(sub.customer)}`;
        break;
      }
      default:
        break; // ignore events you don't use; subscribe only to the ones above
    }
    await sql`UPDATE stripe_events SET processed_at = now() WHERE id = ${event.id}`;
    return new Response("ok", { status: 200 });
  } catch (err) {
    console.error("stripe webhook failed", event.id, err);
    return new Response("retry", { status: 500 }); // Stripe retries; processed_at stays null
  }
}
```

The app checks `entitlements` (never Stripe directly) on each request: `plan`, `seats`, `status`. Re-fetching the subscription handles out-of-order events; the `stripe_events` table handles duplicates. Add a nightly reconciliation job that compares entitlements with Stripe for active customers.

## Second worked example: a B2B inventory SaaS in Rails for UK and US warehouses
1. **Start:** Bullet Train (MIT) for teams, roles, invitations, API and webhooks to customers.
2. **SSO:** first enterprise customer asks for SAML; BoxyHQ's approach (Apache-2.0, Next.js) studied for the flow; a Ruby SAML library used in-house.
3. **Billing:** Stripe via Pay/Cashier-style gem or own webhooks with the idempotency pattern above, translated to Rails.
4. **Tax:** UK VAT and US sales tax via a merchant of record or Stripe Tax; decision recorded in `docs/decisions/` (Epic Stack habit).
5. **Data:** tenant scoping tests for every model; audit log of stock adjustments.

## Common AI mistakes when starting from a boilerplate

| Mistake | Fix |
|---|---|
| Starting from an archived template (`nextjs-subscription-payments`, `indie-stack`) | Pick a maintained one or upgrade first |
| Trusting webhook handlers without idempotency | Processed-event table; re-fetch state |
| Checking Stripe in request paths | Entitlements table in your DB |
| Role checks only in the UI | Server-side authorisation on every action |
| Missing tenant filter in a new query | Repository helpers that require `teamId`; tests |
| Keeping every starter feature "just in case" | Delete what you don't use; less to secure |
| Using Lemon Squeezy samples for a new product | Closed to new stores 2026-11-16 |
| Copying `.env` with real-looking values | Placeholders only |
| Assuming the starter's auth handles MFA/passkeys | Check; add Better Auth/Clerk features as needed |

## FAQ
**Which starter for a solo developer's first SaaS?** Next.js: `nextjs/saas-starter` (upgrade it) or next-saas-stripe-starter. Rails: Bullet Train. Django: cookiecutter-django. Choose the language you already know.

**Paid boilerplates (ShipFast, Makerkit, supastarter)?** Not open source, not covered here; judge them by the same quality bar.

**Clerk or self-hosted auth?** Clerk is quick and handles orgs; costs grow with users. Better Auth keeps data in your DB ([[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]).

**Is ABP's LGPL a problem?** Usually not for a hosted SaaS; read the licence and the commercial module terms before redistributing.

**Should I fork the starter or copy pieces into a fresh project?** For small starters (`nextjs/saas-starter`, Pagoda), fork and own it. For large ones (Bullet Train, Apptension, PlatformPlatform), fork only if you'll follow upstream updates; otherwise generate a fresh project and copy the modules you need with notices.

**How do I keep up with upstream fixes after forking?** Add the original as a Git remote (`upstream`), read its changelog monthly, and cherry-pick security fixes. Bullet Train is designed for upstream updates through gems; most Next.js starters are not.

**Do I need SSO and SCIM from day one?** No. Design users and teams so an identity provider can be added later (email domain → team mapping, external IDs on users). BoxyHQ shows the shape.

**Which starter is best for an AI SaaS?** Any of the Next.js starters plus the chat pieces in [[Reference Repos - AI and LLM Applications]] (Vercel Chatbot for streaming and persistence). Add per-plan AI quotas to the entitlements table.

## Pitfalls
- **Template rot:** starters lag framework majors; budget a day to upgrade.
- **Over-featured starters** (i18n, Storybook, five auth providers) slow a solo dev; trim early.
- **Renames:** `CriticalMoments/CMSaasStarter` → `scosman/CMSaasStarter`, `saasfly/saasfly` → `nextify-limited/saasfly`, `redwoodjs/redwood` → `redwoodjs/graphql`.
- **Hosting assumptions:** Epic Stack assumes Fly.io and LiteFS; PlatformPlatform assumes Azure.

## Unverified / changes fast
- Per-starter feature cells marked "check" or **unverified** (next-saas-stripe-starter tests, PlatformPlatform auth/billing, ABP payment module, kriasoft auth, Open SaaS's current list of payment processors).
- Stripe subscription field placement differs by API version.
- Next.js `middleware.ts` vs `proxy.ts` naming in version 16.
- Activity dates are newest default-branch commit on 2026-12-01.

## Real-world references
- [[Sleek SaaS and Web App UI References]] · [[Developer Platform and SaaS Teardowns]] · [[Architecture Case Studies - Web, Backend and SaaS]]
- [[Postmortems - Platform Shutdowns, API Pricing and Bill Shocks]] — what happens when a host or provider changes terms.

## Sources
- GitHub repo pages and `commits.atom` feeds for 39 repos checked (26 listed as starters plus 5 billing/auth references), fetched 2026-12-01: licence, archived flag, redirects.
- `laravel/react-starter-kit/composer.json` (`"license": "MIT"`), read 2026-12-01.
- Folder listings from GitHub tree pages 2026-12-01: Open SaaS `template/app/src/`, nextjs/saas-starter root and `lib/`, Epic Stack `app/` and `docs/decisions/`, PlatformPlatform `application/`, BoxyHQ root, Apptension `packages/`, Pagoda `pkg/`, ixartz `src/`, Bullet Train `app/`.
- npm versions 2026-12-01: `next` 16.4.6, `react` 19.3.1, `stripe` 23.2.0, `drizzle-orm` 0.45.4, `better-auth` 1.7.29.
- Lemon Squeezy closure date from [[Platform Risk - Surviving API, Policy and Store Changes]].

## Related
- [[Template - Next.js SaaS App]] · [[Full-stack Starter Template for a Solo Dev]] · [[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]]
- [[Multi-Tenant and Team Accounts]] · [[Authorization Architecture - Roles, Permissions and Policies]] · [[Reference Repos - Websites and Web Apps]] · [[Reference Repos - Backends and APIs]]
- [[Reference Repos - AI and LLM Applications]] · [[Open Source, Closed Source and Licences]] · [[Reference Library MOC]]
