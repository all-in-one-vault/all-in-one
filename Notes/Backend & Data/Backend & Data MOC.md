---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, moc]
source: claude-chat
cssclasses: [sec-backend]
type: moc
summary: "Map of the Backend & Data section: every note with a one-line summary, a start-here order, build paths for licence servers, subscriptions, team accounts, sync backends, search/telemetry, game backends, edge functions and launches, and the remaining gaps."
use-when: ["starting any server-side work for an app or game", "finding the right backend note fast", "planning the backend for a paid desktop app, encrypted sync or gaming utility"]
stack: [csharp, dotnet, aspnet-core, typescript, node, python, fastapi, postgres, docker]
level: beginner
verified: 2026-11-28
---

# Backend & Data MOC

> [!summary] TL;DR
> - Default backend for small paid apps (Nov 2026): **ASP.NET Core 10 (LTS) minimal API + EF Core 10 + PostgreSQL 18**, one Docker image, on a **Hetzner VPS with Caddy** (about €6–9/month after Hetzner's three 2026 price rises) or a **$4–11 PaaS** (Fly, Railway, Render); **Cloudflare R2** for files; **OpenTelemetry** for observability. .NET 11 shipped 2026-11-10 as STS; stay on 10 unless you need 11.
> - Every note now has a **Worked example** plus a **second worked example** in a different kind of project, a **What great looks like** acceptance table, **Common AI mistakes**, an **FAQ** and **Real-world references**; examples span desktop utilities, CLIs, SaaS, mobile apps, browser extensions, indie games, Discord bots and Roblox games (2026-12-01 pass).
> - Node (Hono/Fastify, **Node 26 LTS** since 2026-10) and Python (**FastAPI**) equivalents now sit next to the C# code in most notes; the full Python walkthrough is [[Python FastAPI Backend Zero to Deployed]].
> - Discord bots: start from [[Discord Bot Architecture and Scaling]]; most notes here have a bot-specific worked example (webhooks → premium, caches, jobs, schema, economy, deploys, privacy).
> - Read [[Choosing a Backend as a Solo Dev]] first, then [[ASP.NET Core Minimal API Zero to Deployed]].
> - Selling a desktop app? The money path is [[Webhooks Receiving and Sending Reliably]] → [[Licence Server and Activation Backend]] → [[Transactional Email for Apps]].
> - Before launch, always: [[Backups and Disaster Recovery]], [[API Security Hardening Checklist]], [[GDPR and Data Protection for Small Apps]].
> - OAuth 2.1 is still a draft, but its rules (PKCE, no implicit/password grants) apply today.

The server side of selling and syncing apps and games: licence servers, accounts, sync, telemetry, update hosting, email and payment webhooks, written for solo developers and small teams using C#/.NET 10 or TypeScript. Overview notes elsewhere in the vault that this section goes deeper than:
- [[Backend Services and Auth]] (Supabase/Firebase/Convex, RLS, RevenueCat/Stripe webhooks)
- [[Offline-first and Sync]] (sync protocols, conflict handling)
- [[Local Data Storage and Encryption]] (client-side storage)
- [[Licensing and Anti-Piracy]] (licence models, token format, client verification)

## Start here
1. [[Choosing a Backend as a Solo Dev]] — decide BaaS vs own server vs serverless vs VPS, and see the cost table.
2. [[ASP.NET Core Minimal API Zero to Deployed]] — build the API.
3. [[Deploying Backends Docker PaaS and VPS]] — put it online.
4. [[Backups and Disaster Recovery]] + [[Observability Logs Metrics Traces and Uptime]] — before the first customer.
5. [[API Security Hardening Checklist]] + [[GDPR and Data Protection for Small Apps]] — before launch and every major release.

## Every note in this section

**Decide**
- [[Choosing a Backend as a Solo Dev]] — BaaS vs PaaS vs VPS vs serverless; language/framework picker (.NET 10 LTS, Node 26 LTS + Hono/Fastify, Python + FastAPI, Go); default stacks per project type; minimal FastAPI service; where Postgres lives; Nov 2026 prices; Discord bot stack example.
- [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] — who runs sign-in: Identity, OpenIddict, Keycloak, Auth0 (25k MAU free), Clerk (50k MRU free), Supabase, Better Auth; desktop fit, `AddJwtBearer` settings per provider, exit plans; picks per project type (SaaS, Discord dashboard, mobile, game, extension, CLI); `jose` and PyJWT token validation; Sign in with Discord example.

**Build the API**
- [[ASP.NET Core Minimal API Zero to Deployed]] — a full .NET 10 licence/account API: EF Core 10 (named filters, LeftJoin), RFC 9457 ProblemDetails, `AddValidation`, OpenAPI 3.1 + YAML + Scalar, JWT, deny-by-default, partitioned rate limits, cursor paging, Testcontainers tests, Dockerfile, migration bundles; .NET 10 vs 11 (11 GA 2026-11-10; 8/9 end of support), resilient HttpClient, bot + dashboard in one .NET solution.
- [[Python FastAPI Backend Zero to Deployed]] — the Python twin of the ASP.NET Core walkthrough, tested 2026-12-01: uv layout, pydantic-settings, SQLAlchemy 2.1 async + Alembic, cookie sessions with Argon2id, OIDC/JWT verification, owner-scoped keyset paging, rate limits, problem+json errors, Stripe-style webhook verify + dedupe, Postgres job queue, pytest + httpx tests, Docker/Compose, deploy, observability; discord.py bot + dashboard example.
- [[Node and TypeScript APIs with Hono and Fastify]] — the TS alternative: Hono on Workers/Node with typed RPC, `jose` JWKS verification, Fastify + TypeBox, Drizzle/Prisma, D1/Hyperdrive, Better Auth, tests, Node 26 Dockerfile; project layout, validated env, global error handler, Node built-ins, discord.js + Hono monorepo example.
- [[Go API Backend Zero to Deployed]] — the Go 1.27 twin of the walkthroughs: stdlib `ServeMux` method/path routing, validated config, pgx v5 pool + sqlc + goose, RFC 9457 errors, go-oidc JWT checks, per-user rate limits, race-proof activations, signed webhook intake with dedupe, skip-locked worker, `slog` + OpenTelemetry, graceful shutdown, Testcontainers tests, distroless Dockerfile; HTTP-only Discord interactions endpoint example.
- [[API Styles and Realtime]] — REST rules, RFC 9457 errors, keyset paging, idempotency-key filter, ETag/If-Match, Deprecation/Sunset headers; GraphQL/gRPC/tRPC; SSE (.NET 10) vs WebSockets vs SignalR; multi-instance fan-out with LISTEN/NOTIFY; SSE in Hono and FastAPI, hosted realtime services, Durable Objects, indie game lobby example; ASP.NET Core 11 emits OpenAPI 3.2 by default.
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] — OAuth 2.1/OIDC plainly, complete PKCE + loopback sign-in for WPF (RFC 8252), DPAPI token store, refresh handler, device flow for CLIs, JWT pitfalls, Identity passkeys in .NET 10; server-side web sessions in Node/Python, SimpleWebAuthn/py_webauthn passkeys, mobile (Expo/native) sign-in example.
- [[API Keys, Personal Access Tokens and Usage Quotas]] — secret vs publishable keys vs expiring PATs vs OAuth apps, scannable key format (prefix + 128-bit random + CRC32 checksum), HMAC-hashed storage and show-once, scopes, rotation with overlap, revocation-aware verification middleware, GCRA rate limits per key and org on Valkey, monthly quotas and idempotent usage metering into billing, GitHub secret-scanning auto-revoke; AI document API and CLI/game-server key examples.
- [[Multi-Tenant and Team Accounts]] — org-of-one from day one, orgs/memberships/invitations schema, fixed roles → permissions, org-scoped endpoint filter, hashed email-bound invites, per-seat billing sync, EF Core 10 named `"Tenant"` filter + Postgres RLS; Drizzle and FastAPI versions of the walls; a Discord bot as a guild-tenanted system.

**Money and messages**
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — provider owns billing, you own entitlements: checkout, subscription states → access, proration modes, trials, dunning/grace, tax IDs, one re-fetch-and-recompute sync for Stripe, Paddle and Polar (C#, TS, Python); Stripe API release families to Endive (2026); usage/credit billing ledger; AI SaaS credits example; UK/EU/US tax and cancellation rules.
- [[Licence Server and Activation Backend]] — build vs buy (Keygen Dev free to 100 ALUs), purchase → licence → activation → offline Ed25519 token → refresh → revoke, key rotation with `kid`, refunds/chargebacks, trials, abuse signals, support tools; Ed25519 signing in Node and Python with a shared test vector; browser-extension Pro licence example.
- [[Webhooks Receiving and Sending Reliably]] — raw-body signature checks (Stripe, Paddle, Standard Webhooks), dedupe, async processing, re-fetch state, reconciliation, local testing, and sending your own signed webhooks; Stripe facts re-checked 2026-12-01 (3-day retries, thin events, 7-day secret roll); Fastify/FastAPI raw-body intake; Discord bot premium example.
- [[Transactional Email for Apps]] — Postmark ($15/10k), Resend (3k/mo free), SES ($0.10/1k); SPF/DKIM/DMARC and Gmail/Yahoo rules; provider-agnostic `IEmailSender`; licence email job; bounces and suppression; Mailpit; Outlook.com bulk-sender rules; UK/EU/US marketing-email law; Resend (Node) and SES (Python) senders; magic-link and invite abuse example.
- [[Notification System Backend - Inbox, Preferences and Fan-out]] — event → workflow → recipient → channel pipeline, Postgres schema for inbox, deliveries, devices and category × channel preferences, collapse keys, digests, quiet hours in the user's zone, unread counts over SSE, large broadcast fan-out, push/Discord/Slack specifics, UK/EU/US consent rules, build vs Novu/Knock/Courier/OneSignal; team SaaS and Discord bot reminders examples.

**Data**
- [[Databases SQL Engines and NoSQL]] — everyday SQL, transactions/isolation with EF execution strategies, race-proof "max N", Postgres vs SQLite vs MySQL vs libSQL/D1, PG 18/19 (19 released 2026-11-19: REPACK CONCURRENTLY, faster FK checks), pooling and PgBouncer, Node/Python drivers, small-VPS tuning, jsonb, full-text, pgvector; race-free Discord bot economy.
- [[Schema Design Indexes and Migrations]] — reference schema (users, products, orders, licences, activations, devices, sync, webhooks, outbox, audit), per-user sync revisions, soft deletes, index choice and plan reading, zero-downtime rename example, EF/Drizzle/Prisma/Alembic migrations, Squawk linting, CI checks; PG 18/19 migration helpers; Discord bot schema example.
- [[Caching and Scaling Just Enough]] — HTTP/CDN caching, HybridCache, output cache, Redis 8 (AGPL) vs Valkey 9 (BSD), shared locks and rate limits, Data Protection keys, load testing with k6, real scaling signals; Node/Python single-flight caches, Postgres-only alternatives, Discord bot memory/cache limits.
- [[File Storage and CDNs]] — R2 pricing and egress maths, bucket layout, presigned uploads/downloads in C# and TS, multipart, CORS, cache headers for installers and feeds, release-publishing script, upload security; FastAPI presign, image re-encoding, UK/EU/US user-content duties, Discord attachment mirroring example.
- [[Sync Engines for Local-First Apps - Server Side]] — Nov 2026 status of PowerSync, Electric (Cloud winding down), Zero 1.x, Replicache (maintenance); CRDTs (Yjs, Automerge 3, Loro); a complete own change feed (per-account revisions, idempotent push, conflicts, compaction) in .NET + a Yjs relay; TypeScript push endpoint; Expo journaling app with encrypted photo attachments.
- [[Search and Analytics at Scale]] — Postgres FTS + `pg_trgm` first, Meilisearch CE (MIT) vs Typesense (GPL-3) via outbox, privacy-safe telemetry ingest → Postgres partitions → Parquet on R2 + DuckDB → ClickHouse when big; golden-query relevance checks, tenant tokens, Discord bot command analytics, UK/EU/US telemetry consent rules.
- [[Read Replicas, Connection Pooling and Multi-Region Postgres]] — the scaling ladder, connection maths, PgBouncer 1.25/1.26 transaction mode config and driver settings, managed poolers, async replicas with read-your-writes routing (LSN tokens) in Node/.NET/Python/Go, lag and recovery conflicts, HA vs replicas, per-tenant regions for UK/EU/US data residency, why not active-active; EU-region SaaS and Discord stats-replica examples.
- [[CSV Import, Export and Bulk Data Operations]] — upload → sniff → map → validate → preview → staging + `COPY` commit → undo; Excel/encoding/delimiter quirks, streaming exports with formula-injection escaping, async exports with expiring links, bulk API per-item results, GDPR/CCPA portability exports from a personal-data registry; Node, Python and .NET code; CRM migration and reseller licence-key examples.
- [[Change Data Capture and Event Streams from Postgres]] — no dual writes: outbox vs `LISTEN/NOTIFY` vs triggers vs logical decoding, publications with column lists and row filters, replication slots and the WAL-bloat trap (`max_slot_wal_keep_size`, PG 17 failover slots), Debezium 3.x / Debezium Server / Sequin / DIY `pgoutput` consumer with LSN acknowledgement, backfills, consumer rules, and a small event-sourced ledger; SaaS search-sync and game-currency ledger examples.

**Run it**
- [[Background Jobs and Queues]] — `Channel<T>`, `PeriodicTimer`, a complete Postgres skip-locked worker, transactional outbox, Hangfire, Quartz.NET, TickerQ, cloud queues, job rules and the jobs every paid app needs; pg-boss/BullMQ/Graphile Worker and Procrastinate/arq/Celery, durable workflow engines, push-notification fan-out, Discord reminders/giveaways across shards.
- [[Deploying Backends Docker PaaS and VPS]] — Docker basics, platform comparison with Nov 2026 prices, hardened VPS with Compose + Caddy, deploy script with auto-rollback, zero-downtime option, Fly/Railway/Render/ACA/Workers recipes, go-live checklist; Node 26 and Python (uv) Dockerfiles, graceful shutdown, sharded Discord bot deployment.
- [[Observability Logs Metrics Traces and Uptime]] — JSON logs, OpenTelemetry with `UseOtlpExporter`, Collector config, Seq and Grafana Cloud free tiers, Sentry, what to alert on, SLOs, uptime and heartbeat monitors; Node (OTel + pino) and Python (OTel + structlog) setup; Discord shard metrics and the 3-second interaction deadline.
- [[Backups and Disaster Recovery]] — RPO/RTO, what to back up (incl. the licence-signing key), age-encrypted dumps to R2, automated restore tests, pgBackRest PITR, Litestream, managed-provider realities, DR runbook with payment reconciliation; restore sanity SQL, ransomware/immutability, forgotten assets, PG 19 upgrade steps, Discord bot on one VPS.
- [[Admin Back-Office]] — locked-down `/admin` (staff OIDC + MFA + network gate), customer 360, support actions and refunds via provider APIs, insert-only hash-chained audit log, read-only impersonation with an `act` claim, DB-backed runtime flags and kill switches, GDPR request workflow; Node/Django options, Discord bot staff console, game player-support tools, US state request deadlines.
- [[Feature Flag and Remote Config Service Backend]] — build vs buy (GrowthBook, Unleash v8 AGPL + Edge OSS EOL 2026-12-31, Flagsmith, flagd, GO Feature Flag, hosted vendors), Postgres model for flags/environments/rules/segments/schedules, deterministic sticky bucketing (TS + Python test vectors), ETag snapshots + SSE for server SDKs, OFREP evaluated values for clients, OpenFeature provider, audit/approvals, exposures, stale-flag cleanup; mobile remote-config and Roblox + Discord live-ops examples.
- [[Audit Logs and Activity Feeds for B2B Apps]] — customer-visible audit log vs activity feed vs app logs, action catalogue and event schema, same-transaction capture with redacted diffs, append-only monthly partitions with optional per-org hash chain, retention by plan and archive, keyset query API, export and SIEM streaming, permission-aware aggregated feeds, UK/EU/US erasure vs retention; enterprise SaaS and Discord moderation-log examples.

**Games**
- [[Game Backends beyond Roblox]] — Steamworks vs Nakama vs PlayFab vs UGS vs EOS, Steam ticket → your JWT, cheat-resistant leaderboards (run tokens, plausibility, shadow-bans; Postgres or Valkey), matchmaker loop, versioned cloud saves with conflicts, anti-cheat-safe telemetry; Colyseus/Durable Objects/Agones, mobile IAP receipt validation and store notifications, loot-box rules.

**Protect it**
- [[API Security Hardening Checklist]] — OWASP API Top 10 (2023) mapped to .NET/Node controls, BOLA tests, mass assignment, rate-limit table, SSRF-safe HttpClient, headers/CORS, dependency and image scanning, ZAP; Fastify/Hono/FastAPI control table, 2025 npm worm lessons, Discord dashboard BOLA example, App Attest/Play Integrity.
- [[GDPR and Data Protection for Small Apps]] — UK/EU rules for small sellers, with pointers for US and other sellers (not legal advice): lawful bases, ICO fee and breach playbook, Data (Use and Access) Act 2025 status (main provisions 2026-02-05, complaints duty 2026-06-19), EU representative question, processors, export/delete endpoints and jobs, records-of-processing example, tested purge job, erasure log, retention, privacy-safe telemetry ingest; **UK / EU / US side-by-side table** (US state laws incl. Indiana/Kentucky/Rhode Island 2026, CCPA regs, COPPA, breach laws, DPF), cross-system deletion job, public Discord bot privacy example.

## If you are building X, read A → B → C

| Building | Path |
|---|---|
| **A paid Windows utility or CLI tool (e.g. a tray app) with licence keys** | [[Choosing a Backend as a Solo Dev]] → [[Licence Server and Activation Backend]] → [[Webhooks Receiving and Sending Reliably]] → [[Transactional Email for Apps]] → [[Deploying Backends Docker PaaS and VPS]] → [[Backups and Disaster Recovery]] → [[Admin Back-Office]] (client side: [[Licensing and Anti-Piracy]], [[Project Walkthrough - Gaming Tray Utility]]) |
| **Subscriptions (monthly/yearly Pro) for an app** | [[Payment Providers Compared - Fees Table]] → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] → [[Webhooks Receiving and Sending Reliably]] → [[Licence Server and Activation Backend]] → [[Admin Back-Office]] |
| **Team plan / workspaces with seats** | [[Multi-Tenant and Team Accounts]] → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] → [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] → [[API Security Hardening Checklist]] |
| **End-to-end encrypted sync server (private notes, password manager)** | [[Choosing a Backend as a Solo Dev]] → [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] → [[Auth Protocols OAuth OIDC JWT and Passkeys]] → [[Schema Design Indexes and Migrations]] → [[Sync Engines for Local-First Apps - Server Side]] → [[API Styles and Realtime]] → [[API Security Hardening Checklist]] → [[Backups and Disaster Recovery]] → [[GDPR and Data Protection for Small Apps]] (plus [[Password Manager Architecture]], [[Offline-first and Sync]]) |
| **Accounts + settings sync for a gaming app** | [[ASP.NET Core Minimal API Zero to Deployed]] → [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] → [[Sync Engines for Local-First Apps - Server Side]] → [[API Styles and Realtime]] → [[Caching and Scaling Just Enough]] (plus [[Per-Game Profile Data Model and UI]]) |
| **PC/mobile game with leaderboards, lobbies or cloud saves** | [[Game Backends beyond Roblox]] → [[ASP.NET Core Minimal API Zero to Deployed]] → [[File Storage and CDNs]] (saves) → [[Caching and Scaling Just Enough]] (Valkey boards) (plus [[Multiplayer Netcode]], [[Anti-Cheat Compatibility Checklist]]) |
| **Update hosting for any desktop app** | [[File Storage and CDNs]] → [[Deploying Backends Docker PaaS and VPS]] (plus [[Auto-Update Options]], [[Secure Auto-Update and Supply-Chain Safety]]) |
| **An edge function on Cloudflare (revocation check, webhook intake)** | [[Node and TypeScript APIs with Hono and Fastify]] → [[Webhooks Receiving and Sending Reliably]] → [[Choosing a Backend as a Solo Dev]] (D1 limits) |
| **A web dashboard / SaaS in TypeScript** | [[Node and TypeScript APIs with Hono and Fastify]] → [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] → [[Multi-Tenant and Team Accounts]] → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] → [[Databases SQL Engines and NoSQL]] → [[Schema Design Indexes and Migrations]] (plus [[Web Apps and PWAs Build Guide]]) |
| **Opt-in telemetry and crash ingest** | [[GDPR and Data Protection for Small Apps]] → [[Search and Analytics at Scale]] (ingest, partitions, Parquet + DuckDB, ClickHouse) → [[File Storage and CDNs]] (dumps) → [[Background Jobs and Queues]] (retention) |
| **Search box for a site, store, docs or admin console** | [[Search and Analytics at Scale]] → [[Databases SQL Engines and NoSQL]] → [[Background Jobs and Queues]] (index outbox) |
| **Support console, refunds and kill switches** | [[Admin Back-Office]] → [[Licence Server and Activation Backend]] → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] (plus [[Configuration and Feature Flags]], [[Customer Support and Refunds Playbook]]) |
| **An AI feature with a server-side proxy** | [[ASP.NET Core Minimal API Zero to Deployed]] → [[API Security Hardening Checklist]] → [[Caching and Scaling Just Enough]] (plus [[Keys, Cost Control and Abuse Prevention for Paid Apps]], [[Claude API from .NET]]) |
| **A mobile companion app** | [[Choosing a Backend as a Solo Dev]] → [[Backend Services and Auth]] (BaaS) or [[ASP.NET Core Minimal API Zero to Deployed]] (plus [[Mobile Companion Apps Build Guide]]) |
| **Roblox game** | You usually need none of this: [[DataStores, Session Locking and ProfileStore]] and [[MemoryStore and MessagingService]]. Use [[Webhooks Receiving and Sending Reliably]] only if Roblox Open Cloud calls your server |
| **Roblox game with a website leaderboard** | [[Game Backends beyond Roblox]] (worked example: server Scripts → your API) → [[Node and TypeScript APIs with Hono and Fastify]] (edge leaderboard on D1) → [[Caching and Scaling Just Enough]] (10-second cached top 100) → [[GDPR and Data Protection for Small Apps]] (children, erasure) |
| **A Discord bot with usage stats** | [[Background Jobs and Queues]] (worked example: COPY ingest + idempotent hourly rollup) → [[Search and Analytics at Scale]] → [[Deploying Backends Docker PaaS and VPS]] (plus [[Discord Bots Build Guide]]) |
| **A Discord bot with premium and a dashboard** | [[Discord Bot Architecture and Scaling]] → [[Choosing a Backend as a Solo Dev]] (bot stack example) → [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] (Sign in with Discord) → [[Multi-Tenant and Team Accounts]] (guild = tenant) → [[Webhooks Receiving and Sending Reliably]] (premium via Stripe) → [[Databases SQL Engines and NoSQL]] (economy) → [[Background Jobs and Queues]] (reminders) → [[Deploying Backends Docker PaaS and VPS]] (sharded deploy) → [[GDPR and Data Protection for Small Apps]] (bot privacy) |
| **A Python (FastAPI) backend** | [[Python FastAPI Backend Zero to Deployed]] → [[API Security Hardening Checklist]] → [[Schema Design Indexes and Migrations]] (Alembic) → [[Background Jobs and Queues]] (Procrastinate/arq) → [[Deploying Backends Docker PaaS and VPS]] (uv Dockerfile) → [[Observability Logs Metrics Traces and Uptime]] |
| **A Go backend** | [[Go API Backend Zero to Deployed]] → [[API Security Hardening Checklist]] → [[Schema Design Indexes and Migrations]] → [[Read Replicas, Connection Pooling and Multi-Region Postgres]] (pool sizing) → [[Deploying Backends Docker PaaS and VPS]] → [[Observability Logs Metrics Traces and Uptime]] |
| **Notifications (inbox, push, email digests)** | [[Notification System Backend - Inbox, Preferences and Fan-out]] → [[Background Jobs and Queues]] → [[Transactional Email for Apps]] → [[Push Notifications and Deep Links]] → [[API Styles and Realtime]] (SSE) |
| **Import/export and data portability** | [[CSV Import, Export and Bulk Data Operations]] → [[File Storage and CDNs]] → [[Background Jobs and Queues]] → [[GDPR and Data Protection for Small Apps]] |
| **A public developer API with keys and usage billing** | [[API Keys, Personal Access Tokens and Usage Quotas]] → [[API Security Hardening Checklist]] → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] (metered billing) → [[Webhooks Receiving and Sending Reliably]] → [[Audit Logs and Activity Feeds for B2B Apps]] (key lifecycle events) (plus [[Designing APIs and SDKs]]) |
| **Enterprise-ready B2B SaaS (audit log, SIEM export)** | [[Multi-Tenant and Team Accounts]] → [[Audit Logs and Activity Feeds for B2B Apps]] → [[API Keys, Personal Access Tokens and Usage Quotas]] (scoped `audit_log:read`) → [[Admin Back-Office]] (support access visible to customers) → [[GDPR and Data Protection for Small Apps]] |
| **Feature flags, remote config and kill switches across apps** | [[Feature Flag and Remote Config Service Backend]] → [[Admin Back-Office]] → [[API Styles and Realtime]] (SSE push) (plus [[Configuration and Feature Flags]] client side) |
| **Keeping search, caches or a warehouse in sync with Postgres** | [[Change Data Capture and Event Streams from Postgres]] → [[Search and Analytics at Scale]] → [[Caching and Scaling Just Enough]] → [[Observability Logs Metrics Traces and Uptime]] (slot lag alerts) |
| **Scaling Postgres or adding an EU/UK region** | [[Databases SQL Engines and NoSQL]] → [[Caching and Scaling Just Enough]] → [[Read Replicas, Connection Pooling and Multi-Region Postgres]] → [[Backups and Disaster Recovery]] → [[GDPR and Data Protection for Small Apps]] |
| **A mobile app with in-app purchases** | [[Game Backends beyond Roblox]] (IAP receipt validation) → [[Auth Protocols OAuth OIDC JWT and Passkeys]] (mobile sign-in) → [[Background Jobs and Queues]] (push fan-out) → [[Sync Engines for Local-First Apps - Server Side]] (Expo example) |
| **A CLI tool with sign-in or licences** | [[Auth Protocols OAuth OIDC JWT and Passkeys]] (device flow) → [[Licence Server and Activation Backend]] → [[Admin Back-Office]] (worked example: support ticket) (plus [[CLI Tools Build Guide]]) |
| **Notes or productivity app with encrypted sync (desktop or mobile)** | [[Databases SQL Engines and NoSQL]] (worked example: race-proof push) → [[Sync Engines for Local-First Apps - Server Side]] → [[Multi-Tenant and Team Accounts]] (family/team sharing) → [[File Storage and CDNs]] (encrypted attachments) |
| **Launch week** | [[Deploying Backends Docker PaaS and VPS]] (go-live checklist) → [[Observability Logs Metrics Traces and Uptime]] → [[Backups and Disaster Recovery]] → [[API Security Hardening Checklist]] → [[GDPR and Data Protection for Small Apps]] |

## How the notes connect

```mermaid
flowchart TD
    C[Choosing a Backend] --> A[ASP.NET Core Minimal API]
    C --> N[Node/TS: Hono & Fastify]
    C --> AP[Auth Providers Compared]
    AP --> AU[Auth Protocols]
    A --> S[API Styles and Realtime]
    A --> AU
    A --> L[Licence Server]
    W[Webhooks] --> L
    L --> E[Transactional Email]
    A --> DB[Databases, Engines, NoSQL]
    DB --> SC[Schema, Indexes, Migrations]
    A --> CA[Caching and Scaling]
    A --> F[File Storage and CDNs]
    A --> J[Background Jobs and Queues]
    W --> J
    E --> J
    A --> D[Deploying: Docker, PaaS, VPS]
    D --> O[Observability and Uptime]
    D --> B[Backups and DR]
    AU --> SEC[API Security Checklist]
    S --> SEC
    W --> SEC
    B --> G[GDPR and Data Protection]
    SEC --> G
    W --> PAY[Payments Deep Dive]
    PAY --> L
    AP --> MT[Multi-Tenant and Teams]
    MT --> PAY
    S --> SY[Sync Engines, server side]
    SC --> SY
    DB --> SA[Search and Analytics]
    J --> SA
    L --> AD[Admin Back-Office]
    PAY --> AD
    AD --> G
    A --> GB[Game Backends]
    CA --> GB
```

## Which note answers which question

| Question | Note |
|---|---|
| "Supabase, my own server, or Cloudflare Workers?" | [[Choosing a Backend as a Solo Dev]] |
| "Clerk, Auth0, Supabase Auth or ASP.NET Identity?" | [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] |
| "How does my WPF app sign users in without a WebView?" | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| "How do I stop people activating one key on 50 PCs?" | [[Licence Server and Activation Backend]] + [[Schema Design Indexes and Migrations]] |
| "A customer paid but got no key." | [[Webhooks Receiving and Sending Reliably]] + [[Transactional Email for Apps]] |
| "Licence emails land in spam." | [[Transactional Email for Apps]] |
| "How do I tell the app its data changed on another device?" | [[API Styles and Realtime]] |
| "Can I add an index without locking the table?" | [[Schema Design Indexes and Migrations]] |
| "Do I need Redis?" | [[Caching and Scaling Just Enough]] |
| "Where do installers and update feeds go, and what does bandwidth cost?" | [[File Storage and CDNs]] |
| "How do I make sure the licence email is sent even if the server restarts?" | [[Background Jobs and Queues]] |
| "Cheapest always-on hosting with HTTPS?" | [[Deploying Backends Docker PaaS and VPS]] |
| "How will I know it's down before customers tell me?" | [[Observability Logs Metrics Traces and Uptime]] |
| "The VPS died. Now what?" | [[Backups and Disaster Recovery]] |
| "Is my API safe to launch?" | [[API Security Hardening Checklist]] |
| "A user asked me to delete all their data." | [[GDPR and Data Protection for Small Apps]] + [[Admin Back-Office]] (request workflow) |
| "What should the app do when a card payment fails?" | [[Payments Backend Deep Dive - Stripe Paddle and Polar]] |
| "How do I charge for an upgrade mid-month?" | [[Payments Backend Deep Dive - Stripe Paddle and Polar]] (proration table) |
| "How do I add teams, roles and invites?" | [[Multi-Tenant and Team Accounts]] |
| "How do I make sure one customer never sees another's data?" | [[Multi-Tenant and Team Accounts]] (named filter + RLS) + [[API Security Hardening Checklist]] |
| "PowerSync, Zero, Electric or my own sync?" | [[Sync Engines for Local-First Apps - Server Side]] |
| "Can Postgres do search, or do I need Meilisearch?" | [[Search and Analytics at Scale]] |
| "Where do millions of telemetry events go?" | [[Search and Analytics at Scale]] |
| "How does support see what the customer sees, safely?" | [[Admin Back-Office]] (impersonation) |
| "Steamworks, Nakama or PlayFab for leaderboards and saves?" | [[Game Backends beyond Roblox]] |
| "How do I build this API in Go?" | [[Go API Backend Zero to Deployed]] |
| "We're out of Postgres connections / do we need a read replica / can EU data stay in the EU?" | [[Read Replicas, Connection Pooling and Multi-Region Postgres]] |
| "How do I add an in-app inbox, notification preferences and digests?" | [[Notification System Backend - Inbox, Preferences and Fan-out]] |
| "How do users import a CSV, and how do I export their data safely?" | [[CSV Import, Export and Bulk Data Operations]] |
| "How should I issue, store and rate-limit API keys for customers?" | [[API Keys, Personal Access Tokens and Usage Quotas]] |
| "An enterprise customer wants an audit log and SIEM export." | [[Audit Logs and Activity Feeds for B2B Apps]] |
| "Build our own flag service or use GrowthBook/Unleash/LaunchDarkly?" | [[Feature Flag and Remote Config Service Backend]] |
| "How do I keep Meilisearch/a warehouse in sync without dual writes?" | [[Change Data Capture and Event Streams from Postgres]] |

## Remaining gaps (ideas for future notes)
- After the 2026-12-01 pass, magic links (in [[Transactional Email for Apps]]) and usage/credit billing (in [[Payments Backend Deep Dive - Stripe Paddle and Polar]]) are covered inside existing notes. The Python/FastAPI walkthrough now exists ([[Python FastAPI Backend Zero to Deployed]]). Added 2026-12-01: [[Read Replicas, Connection Pooling and Multi-Region Postgres]], [[Go API Backend Zero to Deployed]], [[Notification System Backend - Inbox, Preferences and Fan-out]], [[CSV Import, Export and Bulk Data Operations]]. Also added 2026-12-01 (second pass): [[Feature Flag and Remote Config Service Backend]], [[Audit Logs and Activity Feeds for B2B Apps]], [[Change Data Capture and Event Streams from Postgres]], [[API Keys, Personal Access Tokens and Usage Quotas]]. Remaining candidates: outbound third-party integrations (OAuth connections to Google/Slack/GitHub, token vaults and refresh, sync jobs), SSO/SAML and SCIM provisioning for enterprise customers, data residency and per-tenant encryption keys (BYOK), and a Postgres full-text vs vector hybrid search walkthrough.
- **Prices to re-verify regularly:** Hetzner, Fly, Render, ACA rates, Clerk/Auth0/Supabase, Postmark/Resend/SES, Grafana Cloud, Turso (after "joining Supabase"), Keygen paid tiers, PlayFab Development Mode limits, Heroic Cloud, Meilisearch/Typesense Cloud, ClickHouse Cloud, PowerSync Cloud.

## Reference Library pointers
Real code, case studies and incident write-ups that back the notes above:
- [[Reference Repos - Backends and APIs]] — eShop, Aspire, Clean Architecture templates, Supabase, Keygen, Lago, Meilisearch, Immich, Nakama (PocketBase's GitHub repo was archived 2026-10-26).
- [[Architecture Case Studies - Web, Backend and SaaS]] — Shopify, Stripe, GitHub, Basecamp, Discord, Notion, Figma, Cloudflare Workers, Plausible, Supabase Realtime.
- [[Architecture Case Studies - Games and Roblox]] — game platform backends.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] · [[Postmortems - Security Breaches in Password Managers and Auth]] · [[Postmortems - Supply Chain and Update Failures]] — what went wrong elsewhere, mapped to lessons.
- [[Standards, RFCs and Specs Every App Developer Meets]] — HTTP, OAuth, WebAuthn, email-auth and privacy texts.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] · [[Algorithms for App Developers - Search, Text and Diff]] — the algorithms behind caches, limiters, sync and search.
- [[Official Documentation Directory]] · [[Reference Library MOC]]

## Related elsewhere in the vault
- [[Password Manager Architecture]] · [[Monetisation and Payments]] · [[App Security Basics]] · [[Analytics and Metrics for a Paid Desktop App]] · [[Legal and Ops for Indie Software]] · [[Auto-Update Options]] · [[IPC and Background Workers]] · [[Full-stack Starter Template for a Solo Dev]] · [[Architecture Styles for Small Apps]] · [[Integration Tests with SQLite and Testcontainers]] · [[Desktop App Engineering MOC]] · [[Selling Apps MOC]] · [[Software Architecture MOC]] · [[Testing & Quality MOC]]
