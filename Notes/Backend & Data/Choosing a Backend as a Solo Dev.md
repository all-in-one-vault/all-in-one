---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, architecture]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "How a solo C#/.NET + TypeScript developer picks between BaaS, an own ASP.NET Core server, serverless/edge and a VPS for licences, accounts, sync, telemetry and webhooks, with a Nov 2026 cost table."
use-when: ["starting the server side of a paid desktop app", "deciding Supabase vs own API vs Cloudflare Workers", "estimating monthly hosting cost", "choosing where Postgres lives", "deciding serverless vs container vs VPS"]
stack: [csharp, dotnet, aspnet-core, typescript, postgres, docker]
level: beginner
verified: 2026-11-28
---

# Choosing a Backend as a Solo Dev

> [!summary] TL;DR
> - Default: **one ASP.NET Core 10 API + PostgreSQL in one Docker image**, deployed to a €5–6 VPS (cheapest) or a $5–7 PaaS plan (easiest). It covers licences, webhooks, accounts, sync and telemetry.
> - Files (installers, update feeds, attachments) go to **Cloudflare R2** (free egress), never through the API.
> - Add **Cloudflare Workers** only for edge pieces (revocation lookup, webhook intake). Use a **BaaS** (Supabase, Firebase, Convex) for mobile-first apps or if you never want to run auth.
> - **Never** put customer-facing endpoints on free tiers that sleep or expire (Render Free, Railway Free, Supabase Free pause, Neon Free suspend).
> - Design the desktop client so it **keeps working when the server is down**: signed offline licence tokens with a grace period, and a local sync queue.
> - Prices moved a lot in 2026 (Fly, Hetzner, Render plan names). Re-check the vendor page before you commit.

## Use this note when
- You're about to write the first server code for a paid Windows app, game utility, mobile app, Discord bot or sync-based app.
- You're choosing between "my own API", "Supabase/Firebase" and "serverless functions".
- You need a ballpark monthly cost for a beta, a launch, or a few thousand users.
- Wrong note? The BaaS products themselves (Supabase, Firebase, Convex, row-level security) are compared in [[Backend Services and Auth]]. Building the API is [[ASP.NET Core Minimal API Zero to Deployed]]. Running it is [[Deploying Backends Docker PaaS and VPS]].

## What your apps actually need from a server

| Need | Who needs it | Smallest thing that works | Deep dive |
|---|---|---|---|
| **Licence activation/validation** | Every paid app | One endpoint plus a table. It signs an offline token | [[Licence Server and Activation Backend]], [[Licensing and Anti-Piracy]] |
| **Payment webhooks** (Stripe, Paddle, Lemon Squeezy, Polar) | Every paid app | One endpoint with signature verification and an idempotency table | [[Webhooks Receiving and Sending Reliably]], [[Monetisation and Payments]] |
| **Accounts** | Sync, multi-device, bot dashboards | An OIDC provider, or ASP.NET Core Identity | [[Auth Protocols OAuth OIDC JWT and Passkeys]], [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] |
| **Sync** | Notes, habit and productivity tools, encrypted vaults | A pull/push API with a cursor | [[Offline-first and Sync]] |
| **Transactional email** (licence keys, receipts, sign-in links) | Every paid app | An email API plus a durable job | [[Transactional Email for Apps]] |
| **Telemetry/crash ingest** | Everything, opt-in | An append-only endpoint and a partitioned table, or a SaaS | [[Observability Logs Metrics Traces and Uptime]] |
| **Update/download hosting** | Every desktop app | Object storage plus a CDN | [[File Storage and CDNs]] |
| **Realtime nudges** | Sync ("something changed"), live dashboards | SSE or SignalR | [[API Styles and Realtime]] |
| **Scheduled work** (purges, reconciliation, backup checks) | Every backend after launch | A hosted service, Hangfire or Quartz | [[Background Jobs and Queues]] |

Most of this is **CRUD plus a few signed tokens**. It doesn't need microservices, Kubernetes or a message bus. A paid tray utility (clipboard history, screenshot tool) may need nothing more than licence activation and an update feed. An app with end-to-end encrypted sync needs accounts, sync, and a lot of care.

## The four hosting models

| | BaaS (Supabase, Firebase, Convex) | Own server on PaaS (Fly.io, Railway, Render, ACA) | Own server on a VPS (Hetzner etc.) | Serverless/edge (Cloudflare Workers, Azure Functions, Lambda) |
|---|---|---|---|---|
| **Time to first endpoint** | Minutes | An hour or two | Half a day (harden the box first) | Minutes |
| **Where the logic lives** | DB policies plus functions | Your code, all of it | Your code, all of it | Small functions |
| **Fits C#/.NET skills** | Partly (client SDKs) | Fully | Fully | Azure Functions yes; Workers no (JS/TS/WASM) |
| **Long-running work, background jobs** | Limited (cron, edge functions) | Yes (hosted services, Hangfire, Quartz) | Yes | Awkward. Needs queues and time limits |
| **WebSockets/SignalR/SSE** | Built-in realtime | Yes | Yes | Workers have Durable Objects. Otherwise limited |
| **Cost shape** | Free tier, then plan plus usage | Per second or per plan, a few dollars minimum | Flat monthly | Per request/CPU. Near-zero at low traffic |
| **Lock-in** | Medium to high | Low (it's a Docker image) | Lowest | Medium (platform APIs, bindings) |
| **Ops burden** | Lowest | Low–medium | **Highest** (patching, firewall, backups, monitoring) | Low |
| **Best for you when…** | Mobile companion apps, quick prototypes | You want your own code without server admin | You want the cheapest always-on box and full control | Licence checks and webhook intake at global low latency |

### Serverless vs container vs VPS in one paragraph each
- **Serverless functions** bill per request and CPU time and scale to zero. They suit spiky, small, stateless work: a revocation lookup, a webhook receiver that drops events on a queue. They hurt when you need long jobs, a persistent DB connection pool, WebSockets, or a big framework start-up (cold starts). Cloudflare Workers can't run .NET at all. Azure Functions can, with cold starts on the consumption plans.
- **Containers on a PaaS** run your normal ASP.NET Core image. You get HTTPS, deploys, logs and health checks without touching Linux. You pay a small premium and accept the platform's limits (memory sizes, regions, how volumes work).
- **A VPS** runs the same image under Docker Compose with Caddy in front. It's the cheapest always-on option per GB of RAM, and nothing sleeps. You own patching, the firewall, backups and monitoring. Budget an hour a month for upkeep.

### Rule of thumb for small paid apps
- **One ASP.NET Core 10 API plus PostgreSQL**, in one container, is the default. Start with [[ASP.NET Core Minimal API Zero to Deployed]].
- **Object storage (Cloudflare R2)** holds installers, update packages and user file blobs.
- Add **Cloudflare Workers** only for something that must be edge-fast or survive your main server being down, for example a tiny "is this licence revoked?" lookup.
- Use a **BaaS** when the app is mobile-first, or when you'd rather not run auth at all.
- **Two backend stacks double your maintenance.** If your apps are C#, keep the main backend in C#. Use TypeScript for edge pieces and web dashboards only (see [[Node and TypeScript APIs with Hono and Fastify]]).

## Decision guide

| If… | Then… |
|---|---|
| You only need licence checks + payment webhooks | A hosted licensing service (Keygen, Polar, Lemon Squeezy, Paddle licence features) **or** one small API container. See [[Licence Server and Activation Backend]] |
| You need accounts + relational data + jobs and want to own the model | ASP.NET Core + Postgres on PaaS or VPS |
| You need accounts but never want to run auth | Hosted IdP (Clerk, Auth0, Supabase Auth, Entra External ID) in front of your own API |
| The app is a mobile companion with simple per-user data | Supabase or Firebase (see [[Backend Services and Auth]], [[Mobile Companion Apps Build Guide]]) |
| It's mostly files | R2/S3 + presigned URLs from a tiny API |
| You're comfortable patching Linux | VPS + Docker Compose + Caddy |
| You're not | Fly.io / Railway / Render / Azure Container Apps |
| You already live in Azure or need Microsoft support | Azure Container Apps + Azure Database for PostgreSQL |
| You need global edge latency for one small check | Cloudflare Worker + KV or D1 next to the main API |
| You're building a Roblox game | You probably don't need any of this: Roblox DataStores and MemoryStore are the backend (see [[DataStores, Session Locking and ProfileStore]]) |

```mermaid
flowchart TD
    A[New backend need] --> B{Just webhooks + licence checks?}
    B -- yes --> B2{Want to write code?}
    B2 -- no --> HL[Hosted licensing: Keygen / Polar / Paddle]
    B2 -- yes --> C[One small API container or a Worker]
    B -- no --> D{Need accounts + relational data + jobs?}
    D -- yes --> E{Want to own the code and data model?}
    E -- yes --> F[ASP.NET Core API + Postgres<br/>on PaaS or VPS]
    E -- no --> G[Supabase / Firebase / Convex<br/>see Backend Services and Auth]
    D -- no --> H{Mostly files?}
    H -- yes --> I[R2/S3 + presigned URLs from a tiny API]
    H -- no --> F
    F --> J{Comfortable patching a Linux box?}
    J -- yes --> K[VPS + Docker Compose + Caddy]
    J -- no --> L[Fly.io / Railway / Render / Azure Container Apps]
```

## Where Postgres (or SQLite) lives: status as of 2026-11

| Option | What it is | Free tier | Cheapest paid | Notes for you |
|---|---|---|---|---|
| **Postgres in your own Compose stack** | `postgres:18` container on the VPS | n/a | Included in the VPS | Cheapest. You run backups ([[Backups and Disaster Recovery]]) |
| **Fly Managed Postgres** | Managed PG on Fly | None | Developer **$4/mo** incl. storage (Fly docs, 2026-11) | Same network as Fly apps |
| **Neon** | Serverless Postgres, branching, scale-to-zero (owned by Databricks since 2025) | 100 CU-hours/project/mo, 1 GB storage/project (20 GB account total), scales to zero after 5 min | Launch: **$0.106/CU-hour**, storage **$0.35/GB-mo**, no monthly minimum | Great for branches per PR. Cold start after idle. Hitting a free limit suspends compute |
| **Supabase** | Postgres + auth + storage + realtime | 2 active projects, 500 MB DB each, projects pause after a week idle | Pro **$25/mo** per organisation, includes $10 compute credit (one Micro instance) | Fine as plain Postgres too. Free-tier pausing rules out customer-facing use |
| **PlanetScale Postgres** | PlanetScale's managed Postgres (they now offer Postgres, not only MySQL/Vitess) | None (Hobby free tier removed in 2024) | Single node **$5/mo** (PS-5: 1/16 vCPU, 512 MB), HA 3-node from **$15/mo**, Metal from **$50/mo** | Single node has no replicas: dev and low traffic only |
| **Render Postgres** | Managed PG on Render | 1 GB, **expires 30 days after creation**, no backups | Basic-256mb about **$6/mo** (*third-party figure*) | Free DB is a trap for anything real |
| **Azure Database for PostgreSQL Flexible Server** | Azure's managed PG | 12-month free offer for new accounts (*unverified*) | Burstable B1ms, price *unverified* | Pairs with Azure Container Apps |
| **Turso** | Hosted libSQL (SQLite fork), many small DBs | 100 DBs, 5 GB, 500 M rows read, 10 M rows written/mo | Developer **$4.99/mo** (9 GB, 2.5 B reads, 25 M writes) | Turso's pricing page (2026-11) says "Turso is joining Supabase". Watch for plan changes |
| **Cloudflare D1** | SQLite at the edge, Workers only | 5 M rows read/day, 100 k rows written/day, 5 GB; limits enforced since 2026-09-01 | Workers Paid $5/mo: 25 B rows read, 50 M written, 5 GB included | Good for edge lookups. Not reachable from .NET without an HTTP API |
| **SQLite file + Litestream** | One file next to your API | n/a | Free | Single instance only. See [[Databases SQL Engines and NoSQL]] |

## Compute cost table (checked 2026-11-27)

Each row says where the figure came from. *Unverified* means a third-party write-up, or the vendor page didn't show the number.

| Option | Free tier | Smallest realistic paid setup | Notes |
|---|---|---|---|
| **Hetzner Cloud VPS** | None | Hetzner's cloud page shows **Regular Performance from €5.49/mo** and **Cost-Optimized from €5.99/mo** (excl. VAT), with Cost-Optimized marked "currently not available" on 2026-11-27 | New prices for new orders and rescales from 15 Jun 2026. Which model names (CX23, CAX11, CPX…) map to which line is *unverified*; check the console |
| **Fly.io** | Fly's docs say personal orgs get a Free plan with **$5 of usage per month once a card is added** (this contradicts third-party reports of "no free tier"; trust the docs, re-check) | shared-cpu-1x 256 MB **$2.19/mo**, 512 MB **$3.69/mo**, 1 GB **$6.70/mo**; volumes **$0.15/GB-mo**; dedicated IPv4 **$2/mo**; egress NA/EU **$0.02/GB**; Managed Postgres Developer **$4/mo** | Billing per second. An earlier pass recorded 512 MB at $4.39 after the 1 Oct 2026 RAM increase; the docs page showed $3.69 on 2026-11-27 |
| **Railway** | Free: $0 with $1 of usage per month, services can sleep; Trial: one-time $5 credit | Hobby **$5/mo incl. $5 usage**; Pro **$20/mo incl. $20**. Resources: RAM **$10/GB-mo**, CPU **$20/vCPU-mo**, volumes **$0.15/GB-mo**, egress **$0.05/GB** | You pay the larger of plan fee or usage |
| **Render** | Free web service: spins down after 15 min idle, about 1 min to wake | Starter (0.5 CPU, 512 MB) about **$7/mo** (*third-party guides*). Plans renamed on 2026-08-26 (`starter` → `0.5c-512mb`, `standard` → `1c-2g`, `pro` → `2c-4g`), prices unchanged | Never put a licence server on a sleeping instance |
| **Azure Container Apps** (consumption) | Per subscription per month: 180,000 vCPU-s, 360,000 GiB-s, 2 M requests | Per-second active/idle rates *unverified* (the pricing page renders them as placeholders). Idle replicas bill at a lower rate; a replica is "active" above 0.01 vCPU or 1,000 bytes/s inbound | Scale-to-zero. Health probes aren't billed as requests |
| **Cloudflare Workers** | 100,000 requests/day, 10 ms CPU per invocation | Paid **$5/mo minimum**: 10 M requests and 30 M CPU-ms included, then +$0.02 per M CPU-ms; request overage about $0.30/M (*sources disagree*) | Billed on CPU time, not wall-clock. Can't run ASP.NET Core |
| **Cloudflare R2** | 10 GB-month storage, 1 M Class A and 10 M Class B ops/mo | $0.015/GB-mo Standard; **egress free** | See [[File Storage and CDNs]] |

### What a solo-dev backend costs at three stages (estimates)

Built from the rows above. Illustrations, not quotes. Excludes VAT, domains and payment fees.

| Stage | Setup | Rough monthly |
|---|---|---|
| **Prototype / beta** | Railway Hobby (API + Postgres), R2 free tier, free email tier | ~$5 |
| **Launched, < 1,000 paying users (cheapest)** | Hetzner VPS running API + Postgres + Caddy in Compose, R2, off-site backups to R2, commercial-use uptime monitor free tier | ~€6–10 |
| **Launched, managed** | Fly.io 512 MB–1 GB API + Fly Managed Postgres Developer + R2 + dedicated IPv4 | ~$10–13 before egress |
| **Launched, Azure** | ACA with min replicas 1 + Azure Postgres Burstable | Likely $15–30 (*unverified*, depends on region and rates) |
| **Few thousand users, accounts + sync** | 2 GB+ VPS or PaaS instance, Postgres with PITR, hosted IdP free tier (Clerk 50,000 MRU or Auth0 25,000 MAU free), Postmark/Resend email, Grafana Cloud Free | ~$20–60 |

The real costs at this size are **your time and the risk of losing data**. Spend money on managed backups and monitoring before spending it on more CPU.

## Architecture you can grow into

```mermaid
flowchart LR
    subgraph Clients
      W[WPF/WinUI app]
      T[Tauri/Electron app]
      N[Mobile / notes app]
    end
    W & T & N -- HTTPS + bearer token --> CF[Cloudflare DNS/CDN]
    CF --> C[Caddy / platform proxy]
    C --> API[ASP.NET Core 10 API<br/>licences · accounts · sync · telemetry]
    API --> PG[(PostgreSQL)]
    API --> R2[(R2 object storage)]
    API -. jobs .-> J[Hangfire/Quartz/outbox worker in same process]
    J --> EM[Email API]
    Pay[Stripe/Paddle/Polar] -- webhooks --> API
    API -- OTLP --> O[Logs/metrics/traces backend]
    U[Uptime monitor] -- /healthz/ready --> CF
    IdP[OIDC provider] -. tokens .-> W & T & N
```

- **One deployable**, a "modular monolith": folders per feature (`Licensing/`, `Accounts/`, `Sync/`, `Telemetry/`, `Webhooks/`), not separate services. See [[Architecture Styles for Small Apps]].
- **Stateless API process.** All state lives in Postgres or R2, so you can restart, redeploy or add a second instance later (see [[Caching and Scaling Just Enough]]).
- **Desktop apps must survive the server being down.** Licences validate offline with a signed token and a grace period. Sync queues locally.
- **Region:** one region near most customers (for example an EU region for UK or EU customers, US East for mostly US customers), DB in the same region as the API. GDPR also cares where data lives (see [[GDPR and Data Protection for Small Apps]]).

## Step by step: from nothing to a launched backend
1. Write a one-page list of the endpoints you need (activation, webhooks, `/me`, sync, telemetry). If it's only activation + webhooks, consider a hosted licensing service first.
2. Pick the stack: ASP.NET Core 10 + EF Core 10 + Postgres (default) or Hono + Drizzle (TS-only edge).
3. Build locally with Postgres in Docker Compose ([[ASP.NET Core Minimal API Zero to Deployed]]).
4. Pick hosting from the decision guide. Deploy a "hello" build with HTTPS on your real domain on day one.
5. Wire backups and an uptime monitor **before** the first paying customer ([[Backups and Disaster Recovery]], [[Observability Logs Metrics Traces and Uptime]]).
6. Run the [[API Security Hardening Checklist]] and the GDPR basics ([[GDPR and Data Protection for Small Apps]]).
7. Set budget alerts on every platform that bills by usage.

## Worked example

**Situation (example, 2026-11):** a one-person studio has three products that need a server side — a paid desktop tray utility (licence + update feed + opt-in telemetry), a mobile/desktop notes app with encrypted sync, and a Roblox simulator that wants a cross-server leaderboard visible on a website. The developer knows C# best and wants under about $25 / €20 / £20 a month and under two hours a month of upkeep.

**Step 1 — endpoint list per product.**

| Product | Endpoints | Data |
|---|---|---|
| Desktop tray utility | `POST /v1/licenses/activate`, `/refresh`, `/deactivate`, `POST /v1/webhooks/polar`, `POST /v1/telemetry`, update feed (static) | licences, activations, orders, telemetry |
| Notes app with sync | Identity endpoints, `GET/POST /v1/sync/pull|push`, `DELETE /v1/me`, `POST /v1/me/export` | users, devices, encrypted notes (ciphertext) |
| Roblox game | `POST /leaderboard/scores` (game servers only), `GET /leaderboard/{season}` | scores |

**Step 2 — apply the decision guide.**
- Accounts + relational data + jobs → **one ASP.NET Core 10 API + Postgres 18** (modular monolith: `Licensing/`, `Accounts/`, `Sync/`, `Telemetry/`, `Webhooks/`).
- Comfortable with Linux → **Hetzner VPS + Compose + Caddy** ([[Deploying Backends Docker PaaS and VPS]]).
- Update feed and installers → **R2 + Cloudflare**, no server involvement ([[File Storage and CDNs]]).
- Leaderboard read by many players and a website → **a small Hono Worker + D1** at the edge, so game traffic never touches the main API server ([[Node and TypeScript APIs with Hono and Fastify]]).
- Payments → **Polar or Paddle as merchant of record** (VAT handled), licences issued by your own server ([[Payments Backend Deep Dive - Stripe Paddle and Polar]]).

**Step 3 — create the solution skeleton.**

Not run — check before use.
```powershell
dotnet new sln -n MyBackend
dotnet new web -n MyBackend.Api -f net10.0
dotnet new xunit -n MyBackend.Tests -f net10.0
dotnet sln add MyBackend.Api MyBackend.Tests
cd MyBackend.Api
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL     # EF Core 10 provider
dotnet add package Microsoft.AspNetCore.Identity.EntityFrameworkCore
dotnet add package Microsoft.Extensions.Caching.Hybrid
dotnet add package OpenTelemetry.Extensions.Hosting
dotnet add package BouncyCastle.Cryptography                  # Ed25519 licence tokens
mkdir Licensing, Accounts, Sync, Telemetry, Webhooks, Admin
```

Not run — check before use.
```csharp
// Program.cs shape: one host, feature folders register themselves
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<AppDb>(o => o.UseNpgsql(builder.Configuration.GetConnectionString("Default"),
    npg => npg.EnableRetryOnFailure()));
builder.Services.AddProblemDetails();
builder.Services.AddLicensing(builder.Configuration);    // Licensing/LicensingModule.cs
builder.Services.AddAccounts();                           // Identity + passkeys
builder.Services.AddSync();
builder.Services.AddTelemetryIngest();
builder.Services.AddHostedService<JobWorker>();          // Postgres skip-locked queue

var app = builder.Build();
app.UseExceptionHandler();
var v1 = app.MapGroup("/v1");
v1.MapLicensing(); v1.MapAccounts(); v1.MapSync(); v1.MapTelemetry(); v1.MapWebhooks();
app.MapHealthChecks("/healthz/ready");
app.Run();
```

**Step 4 — the monthly bill.**

| Item | Monthly |
|---|---|
| Hetzner 4 GB VPS + IPv4 + backups add-on (after the 2026 price waves) | ~€8–9 |
| Cloudflare: DNS, proxy, R2 (installers + DB backups), Workers Free + D1 | €0 (Workers Paid $5 if the leaderboard outgrows the free 100k requests/day) |
| Email (Postmark Basic, or Resend free tier if still offered) | $0–15 |
| Grafana Cloud Free, uptime monitor free (commercial use allowed) | €0 |
| Polar/Paddle | per-sale fees only |
| **Total** | **~€8–20 (about $9–22)** |

**Step 5 — what would change the decision.** Needing EU data residency guarantees for business customers (still fine: Hetzner Germany/Finland). A second developer joining (consider a PaaS so nobody needs SSH). Notes-sync users in the tens of thousands (move Postgres to a managed host with PITR first, not to microservices).

## Pitfalls
- **Free tiers that sleep or expire** (Render Free, Supabase Free pause, Railway Free sleep, Neon Free suspend) break activation for paying customers. Fix: paid, always-on compute for anything customer-facing.
- **Per-request pricing plus a bug** (a retry loop, a chatty client polling every second) spikes a serverless bill. Fix: budget alerts, rate limits, client backoff.
- **Egress** is the hidden cost on most clouds (Railway $0.05/GB, Fly $0.02/GB in NA/EU). Fix: serve installers and updates from R2 or a CDN, never from your API.
- **DB in a different region from the API** adds 20–100 ms to every query. Fix: co-locate.
- **Two stacks** (C# app, Node backend, Python scripts) for one product. Fix: one backend language.
- **Building auth yourself** for an app with encrypted sync on day one. Fix: hosted IdP or ASP.NET Core Identity, and keep data encryption client-side (see [[Password Manager Architecture]] for the full pattern).
- **Starting with microservices or Kubernetes.** Fix: one container; split only for a measured reason.
- **No exit plan from a BaaS.** Fix: keep the data model in plain Postgres tables you could `pg_dump` and move.

## Checklist
- [ ] Endpoint list written; each one maps to a note above
- [ ] Hosting picked; no sleeping tier on customer paths
- [ ] Postgres location picked, same region as the API
- [ ] Off-site backups + restore test planned
- [ ] Uptime monitor allowed for commercial use
- [ ] Budget alerts on
- [ ] Client works offline (licence grace period, sync queue)

## FAQ

**What about PocketBase as a one-binary backend?** Its GitHub repository was archived on 2026-10-26 (the README says the code moved off GitHub; the new location was not reachable to an automated check on 2026-11-28). Don't start new projects on it until a maintained home is confirmed. See [[Reference Repos - Backends and APIs]].

**Supabase or my own ASP.NET Core API?** Supabase (Pro $25/month per organisation) is fastest for a mobile/web app with simple per-user data and row-level security. Your own API wins for C# desktop apps that need licences, signed tokens, sync logic and background jobs in one place. See [[Backend Services and Auth]].

**Can Azure Functions replace the API?** For webhooks and small endpoints, yes, but cold starts on consumption plans hurt licence activation and long jobs don't fit. A container (ACA with min replicas 1) is the Azure-native middle ground.

**How do I keep costs from creeping?** Budget alerts on every usage-billed platform, R2 for all large downloads, rate limits on every public endpoint, and a monthly look at the invoice. Usage bugs (a client polling every second) are the usual cause of surprise bills.

**Should a Roblox game use your own server at all?** Only for things DataStores can't do: cross-experience data, a web-visible leaderboard, or integration with your other products. Roblox's own DataStores and MemoryStore remain the primary game backend. See [[Game Backends beyond Roblox]].

**What's the minimum ops time per month?** About an hour on a VPS: read alerts, check backups and restore-test heartbeats, apply image updates, glance at disk and costs. On a PaaS, less.

**Which .NET version should the backend target?** .NET 10 (LTS, supported until 2028-11). .NET 11 shipped 2026-11-10 as STS; upgrade when 12 (LTS) lands unless you need an 11 feature.

**When should I hire out or buy instead of build?** Payments and tax (use an MoR), email delivery (use an API), and auth if you don't want the security burden. Build what makes your product different: licensing rules, sync, telemetry insight.

## What great looks like

A backend choice is well made when a one-page decision record (see [[Architecture Decision Records]]; e.g. `docs/adr/0001-backend.md`) answers all of these:

- [ ] **Workloads listed** (request/response API, webhooks, jobs, realtime, files, gateway bot connections) and each mapped to where it runs.
- [ ] **One primary language** for server code, with a reason (team skill, shared types with the client, library needs).
- [ ] **Data store chosen** with its backup/PITR story, region and exit path (`pg_dump`-able).
- [ ] **No sleeping or expiring tier** on any customer-facing path.
- [ ] **Monthly cost** estimated at launch, 10× and 100× usage, including egress, email, auth MAU and observability.
- [ ] **Ops budget**: who patches what, how often; alerts go to a phone.
- [ ] **Failure mode** for each external dependency (IdP down, payment provider down, email down) and what the client does when the API is down.
- [ ] **Privacy basics**: hosting region, processors listed, retention defaults (see [[GDPR and Data Protection for Small Apps]]).

## Picking the server language and framework (2026)

| Stack | Version to start on (2026-12) | Best when | Weak spots |
|---|---|---|---|
| **ASP.NET Core** (C#) | **.NET 10 LTS** (support to 2028-11). .NET 11 shipped 2026-11-10 as STS; .NET 8 and 9 reached end of support the same day | C# clients (WPF/WinUI/MAUI/Unity), shared models, heavy jobs, high throughput, strong typing end to end | Can't run on Workers; bigger images |
| **Node + Hono / Fastify** (TypeScript) | **Node 26 LTS** (Oct 2026); Fastify 5, Hono 4 | TS front ends (React/Next/Electron/Tauri), Discord bots in discord.js, edge (Workers), shared types via RPC | Supply-chain risk in npm; CPU-heavy work blocks the event loop |
| **Python + FastAPI** | Python 3.13/3.14; FastAPI 0.13x (pre-1.0 versioning, check PyPI) | ML/AI features, data work, discord.py bots, quick admin APIs, teams fluent in Python | Lower raw throughput per core; async + sync library mixing pitfalls |
| **Go** | Current Go release | Small static binaries, high-concurrency services, CLIs that share code with the server | More boilerplate; fewer batteries for web apps |
| **BaaS** (Supabase, Firebase, Convex) | n/a | Mobile/web apps with simple per-user data, realtime out of the box | Logic spread across RLS/functions; lock-in varies |

**Rule:** match the language your client or bot is already written in, unless a workload forces otherwise (Workers → TS; ML → Python). Two server languages for one solo product doubles patching, CI and on-call knowledge.

## Default stacks by project type

| Project | Default backend | Database | Hosting | Notes |
|---|---|---|---|---|
| Paid desktop utility (Windows) | Hosted licensing or ASP.NET Core API | Postgres | VPS or Fly | [[Licence Server and Activation Backend]] |
| Web SaaS (B2B or B2C) | Next.js/SvelteKit front end + Hono/Fastify or FastAPI API, or ASP.NET Core | Postgres (Neon/Supabase/own) | PaaS or VPS | Auth: Better Auth/Clerk; payments via MoR or Stripe; [[Multi-Tenant and Team Accounts]] |
| Discord bot (+ dashboard) | discord.js (Node) or discord.py, plus a small API for the dashboard and webhooks | Postgres + Valkey | VPS / Fly Machines / Railway worker (always on) | [[Discord Bot Architecture and Scaling]] |
| Mobile app | Supabase/Firebase, or your API + a hosted IdP | Postgres / Firestore | PaaS | Push notifications as jobs; App Attest/Play Integrity for abuse |
| Indie multiplayer game | Dedicated game server framework + a small API for accounts, saves, leaderboards | Postgres + Redis | Game-server hosts or VPS | [[Game Backends beyond Roblox]] |
| Roblox game | Roblox DataStores/MemoryStore; optional external API only for web-visible features | — | — | [[DataStores, Session Locking and ProfileStore]] |
| Browser extension | Small API (Workers or PaaS) for accounts and server-side features | Postgres or D1 | Workers / PaaS | Never ship secrets in the extension |
| CLI tool | Usually none; optional API for licences/telemetry (opt-in) | — | Workers | Device-code OAuth if accounts are needed |

## Minimal FastAPI service (for Python teams)

The full, tested walkthrough (layout, SQLAlchemy 2.1 async + Alembic, sessions, JWT, jobs, webhooks, pytest, Docker, deploy) is [[Python FastAPI Backend Zero to Deployed]]; this skeleton is the short version. Security, jobs, storage and observability snippets for Python appear in [[API Security Hardening Checklist]], [[Background Jobs and Queues]], [[File Storage and CDNs]] and [[Observability Logs Metrics Traces and Uptime]].

Not run — check before use.
```python
# app/main.py — FastAPI + asyncpg pool + lifespan + health checks + strict models
from contextlib import asynccontextmanager
import os
import asyncpg
from fastapi import FastAPI, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await asyncpg.create_pool(os.environ["DATABASE_URL"], min_size=1, max_size=10)
    yield
    await app.state.pool.close()                     # graceful shutdown on SIGTERM

app = FastAPI(lifespan=lifespan, docs_url=None if os.getenv("ENV") == "production" else "/docs")

async def get_pool(request: Request) -> asyncpg.Pool:
    return request.app.state.pool

class CreateNote(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(max_length=20_000)

@app.get("/healthz/live")
async def live():
    return {"ok": True}

@app.get("/healthz/ready")
async def ready(pool=Depends(get_pool)):
    await pool.fetchval("select 1")
    return {"ok": True}

@app.post("/v1/notes", status_code=201)
async def create_note(body: CreateNote, user=Depends(current_user), pool=Depends(get_pool)):
    row = await pool.fetchrow(
        "insert into notes (user_id, title, body) values ($1, $2, $3) returning id, title, created_at",
        user.id, body.title, body.body)
    return dict(row)

@app.get("/v1/notes/{note_id}")
async def get_note(note_id: str, user=Depends(current_user), pool=Depends(get_pool)):
    row = await pool.fetchrow("select id, title, body from notes where id = $1 and user_id = $2", note_id, user.id)
    if row is None:
        raise HTTPException(404)
    return dict(row)
```

Migrations for Python: **Alembic** (with SQLAlchemy) or plain SQL files applied by a migration tool (dbmate, Atlas, sqitch) — see [[Schema Design Indexes and Migrations]]. Run with Uvicorn behind a reverse proxy; see the Python Dockerfile in [[Deploying Backends Docker PaaS and VPS]]. Never call blocking libraries (sync `requests`, sync DB drivers, `boto3`) directly inside `async def` routes; use async clients or `await asyncio.to_thread(...)`.

## Second worked example — Discord bot with premium and a dashboard

**Situation (example):** a community bot in ~2,000 servers, planning premium per server and a settings dashboard. Bot is written in TypeScript.

1. **Workloads:** gateway shards (always on), interactions, a dashboard API, Stripe webhooks, scheduled jobs (reminders, giveaways), image archive.
2. **Language:** TypeScript everywhere (discord.js + Hono + React), one monorepo, shared Drizzle schema.
3. **Data:** Postgres (settings, economy, entitlements), Valkey (cooldowns, cross-shard pub/sub), R2 (images).
4. **Hosting:** one 4 GB VPS with Compose (bot, api, worker, db, valkey, caddy) ≈ €6–10/month; or Railway (bot as worker service + api + managed Postgres) ≈ $15–30/month depending on usage (estimates; check current pricing).
5. **Auth:** Sign in with Discord (OAuth2) via Better Auth or a small handler; per-guild permission checks on every write ([[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]).
6. **Payments:** Stripe Checkout with `guild_id` metadata, or Discord's native premium SKUs, or both ([[Discord Bot Monetisation and Growth]]).
7. **Ops:** shard health metrics, interaction error rate, heartbeat on jobs, nightly encrypted dumps ([[Observability Logs Metrics Traces and Uptime]], [[Backups and Disaster Recovery]]).
8. **When to grow:** above roughly 2,500 guilds Discord requires sharding; plan the multi-process layout before then ([[Discord Bot Architecture and Scaling]]).

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Proposing microservices, Kubernetes or Kafka for a product with no users | One container + Postgres; split for measured reasons |
| Choosing a stack the client doesn't use "because it's popular" | Match the client's language unless a workload forces otherwise |
| Putting the API on a free tier that sleeps | Always-on paid tier for customer paths |
| Using Firebase/Supabase client-side writes with permissive rules | Strict RLS/security rules + server functions for privileged writes |
| Forgetting egress, email and auth MAU in cost estimates | Model all usage-billed items at 10× |
| Recommending outdated versions (.NET 8, Node 20, Postgres 15 for new builds) | .NET 10 LTS, Node 26 LTS (or 24), Postgres 18 (19 released 2026-11-19; adopt after your provider supports it) |
| Mixing blocking and async code in FastAPI/Node | Async drivers or thread offloading |

## More FAQ

**FastAPI, Django or Flask for a Python backend?** FastAPI for JSON APIs with typed models and async; Django when you want the admin, ORM, auth and forms in one box (great for back-offices); Flask for tiny services. All three need the same security basics.

**Bun or Deno instead of Node?** Both run Hono well and start fast. Node remains the safest default for library compatibility and long-term support; choose Bun/Deno for a specific measured benefit.

**Which Postgres major should a new project start on?** PostgreSQL 18 is the safe default on 2026-12-01; PostgreSQL 19 was released on 2026-11-19, so wait for your managed provider's support and the first minor release unless you need a 19 feature. See [[Databases SQL Engines and NoSQL]].

## Unverified / changes fast
- FastAPI current version number (0.139.x reported mid-2026 by an aggregator).
- Railway cost estimate for the Discord bot example.
- Hetzner model-name-to-price mapping, and whether Cost-Optimized plans can be ordered.
- Fly.io: free allowance for new orgs (docs say $5/month with a card; third parties disagree), and 512 MB price ($3.69 on the docs page vs $4.39 in an earlier pass).
- Render paid prices (Starter $7, Postgres $6) are from third-party guides.
- Azure Container Apps per-second rates and Azure Postgres prices.
- Cloudflare Workers request overage price.
- Turso's "joining Supabase" banner: what happens to Turso plans is unknown.
- Better Auth joined Vercel (announced 2026-07-07); Neon is owned by Databricks. Ownership changes can change pricing.
- Hetzner 2026 price waves (2026-04-01, 2026-04-29, 2026-06-15) are from press coverage; per-plan figures differ between trackers.
- PocketBase's post-GitHub home.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — Shopify's modular monolith and Basecamp/HEY's Majestic Monolith: one deployable taken very far.
- [[Reference Repos - Backends and APIs]] — eShop, Aspire samples, Clean Architecture templates, Supabase, Keygen, Nakama: real code for each option in this note.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — AWS us-east-1 (2017, 2025) and Cloudflare (2025): why the desktop client must survive the server and the provider being down.
- [[Official Documentation Directory]] — vendor docs for every platform in the cost tables.
- [[Reading List - Books for App and Game Developers]] — architecture books for a solo developer.
- ASP.NET Core 10 what's new — https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-10.0
- .NET support policy — https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core

## Sources
- .NET 11 release coverage (InfoQ/Microsoft, 2026-11) — .NET 11 GA 2026-11-10 (STS), .NET 8/9 end of support same day (searched 2026-12-01)
- https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule — Node 26 LTS October 2026 (searched 2026-12-01)
- https://www.postgresql.org/about/news/postgresql-19-released-3449/ — PostgreSQL 19 released 2026-11-19 (searched 2026-12-01)
- https://docs.fly.io/about/pricing — Fly machine, volume, IPv4, egress, MPG and free-allowance figures (checked 2026-11)
- https://fly.io/pricing-update/ — Fly 2026 price change notice (checked 2026-11)
- https://docs.railway.com/pricing/plans — Railway plans and resource prices (checked 2026-11)
- https://render.com/docs/compute-plans-update.md — Render plan rename on 2026-08-26, prices unchanged (checked 2026-11)
- https://render.com/pricing — Render prices (Starter $7 via third-party snippets) (checked 2026-11)
- https://render.com/docs/free — Render free tier spin-down and 30-day DB expiry (checked 2026-11)
- https://learn.microsoft.com/en-us/azure/container-apps/billing — ACA free grant and active/idle rules (checked 2026-11)
- https://azure.microsoft.com/en-us/pricing/details/container-apps/ — ACA pricing page (rates not rendered) (checked 2026-11)
- https://developers.cloudflare.com/workers/platform/pricing/ — Workers pricing (checked 2026-11)
- https://developers.cloudflare.com/d1/platform/pricing/ — D1 free and paid limits (checked 2026-11)
- https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/ — D1 free limits enforced (checked 2026-11)
- https://developers.cloudflare.com/r2/pricing — R2 pricing (checked 2026-11)
- https://neon.com/pricing — Neon plans (checked 2026-11)
- https://supabase.com/pricing — Supabase plans (checked 2026-11)
- https://planetscale.com/docs/postgres/pricing — PlanetScale Postgres single node / HA / Metal (checked 2026-11)
- https://turso.tech/pricing — Turso plans and Supabase banner (checked 2026-11)
- https://www.hetzner.com/cloud — Hetzner starting prices and availability (checked 2026-11)
- https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/ — Hetzner 2026 price adjustment (checked 2026-11)
- https://clerk.com/pricing and https://auth0.com/pricing — IdP free tiers (checked 2026-11)

## Related
- [[Go API Backend Zero to Deployed]] (added 2026-12-01)
- [[Discord Bot Architecture and Scaling]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[Python FastAPI Backend Zero to Deployed]] · [[Python for Tools and Automation]]
- [[Backend & Data MOC]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[Deploying Backends Docker PaaS and VPS]] · [[Databases SQL Engines and NoSQL]]
- [[Licence Server and Activation Backend]] · [[Webhooks Receiving and Sending Reliably]] · [[Transactional Email for Apps]]
- [[Backend Services and Auth]] · [[Offline-first and Sync]] · [[Licensing and Anti-Piracy]] · [[Monetisation and Payments]]
- [[Architecture Styles for Small Apps]] · [[Full-stack Starter Template for a Solo Dev]]
- [[Game Backends beyond Roblox]] — Steamworks, Nakama, PlayFab, EOS or your own game backend
