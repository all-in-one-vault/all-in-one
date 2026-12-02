---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, backend, api, dotnet, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Checked open-source backend and API repos (dotnet/eShop, Aspire samples, both Clean Architecture templates, ASP.NET Core doc samples, Hono, Supabase, PocketBase, Appwrite, Keygen, Lago, Meilisearch, Immich, Jellyfin, Nakama, plus Discord bot libraries and real bots — discord.js, Sapphire, Skyra, discord.py, python-discord/bot, Red, Discord.Net, DSharpPlus, Discord's official samples — and Better Auth, Trigger.dev, Medusa, added 2026-12-01) with licence, stack, activity and the exact folders to study for auth, billing, licensing, queues, realtime and plugins."
use-when: ["starting an ASP.NET Core or Node API and wanting a real reference layout", "building a licence-key or activation server and looking for a working design", "studying usage-based billing, background jobs or event-driven services in real code", "checking if code from a backend repo can go into a paid closed-source product", "looking for a game backend (matchmaking, leaderboards, IAP) to learn from", "building a Discord bot and wanting a real bot or framework to copy structure from"]
stack: [discord, csharp, dotnet, aspnetcore, aspire, efcore, typescript, nodejs, hono, nestjs, go, rust, ruby, rails, php, postgres]
level: intermediate
---

# Reference Repos - Backends and APIs

> [!summary] TL;DR
> - **For a C#/.NET dev, start here:** `dotnet/eShop` (microservices, Aspire, outbox, gRPC, AI search; MIT) and `ardalis/CleanArchitecture` or `jasontaylordev/CleanArchitecture` (single-API templates; MIT). Jellyfin is the biggest real C# server to read, but it is GPL-2.0, so study only.
> - **Watch the dependencies, not just the repo licence:** eShop uses Duende IdentityServer and MediatR; Jason Taylor's template pins MediatR 15 and AutoMapper 17. Those packages need paid licences for many commercial uses since 2025. The template code is MIT, its packages may not be free for you.
> - **Best licence-server reference:** `keygen-sh/keygen-api` (Rails, fair-source FCL-1.0-ALv2, study only). **Best billing reference:** `getlago/lago-api` (Rails, AGPL, study only).
> - **Copyable BaaS code:** Supabase (Apache-2.0), `supabase/auth` (MIT), Appwrite (BSD-3), Nakama (Apache-2.0), Hono (MIT). PocketBase (MIT) was **archived on GitHub on 2026-10-26**; its README says the repo moved off GitHub.
> - Don't paste from AGPL/GPL repos (Lago, Immich, Jellyfin, Red-DiscordBot) into a closed product. Learn the pattern and write it yourself.
> - **Discord bots (added 2026-12-01):** discord.js 14.28.1 + Sapphire 5.5.1 with Skyra (Apache-2.0) as the big real example; discord.py 2.7.1 with python-discord/bot (MIT); Discord.Net 3.20 or DSharpPlus 5.0.0 for C#; `discord/cloudflare-sample-app` for serverless interaction bots.

## Use this note when

- You are about to create an API, background worker or self-hosted service and want a real codebase as a map.
- You need a reference for a specific backend problem: licence activation, metering, webhooks, multi-tenant data, queues, search, realtime, game services.
- An AI is about to suggest an architecture and you want it grounded in a project that ships.

Read something else when:
- You want front-end or SaaS product repos (Cal.diy, Dub, Twenty, Umami) → [[Reference Repos - Websites and Web Apps]].
- You want CLIs, editors, MCP servers, LLM tooling → [[Reference Repos - Developer Tools, Editors and AI Apps]].
- You need the decision, not an example: [[Choosing a Backend as a Solo Dev]], [[Backend & Data MOC]].

## How an AI should use this note

- **Open it before designing a backend for one of the example projects** (licence activation, sync, accounts, game backend, search) to find a reference that already solved the shape of the problem.
- **Check two licences, not one:** the repo's licence and the licences of the packages it pins. eShop uses Duende IdentityServer and MediatR; Jason Taylor's template pins MediatR 15 and AutoMapper 17, which need paid licences for many commercial uses since 2025.
- **Fair-source and AGPL repos are study-only.** Keygen (FCL-1.0-ALv2) is the best licence-domain reference, but take the model shape, not the code. Lago and Jellyfin likewise.
- **Check archive status on the day.** PocketBase was archived on GitHub on 2026-10-26 and moved; dates here are from 2026-11-28.
- **Scale down.** eShop shows microservices because it is a showcase. For a solo product, take one pattern (outbox, problem details, integration tests) into a single ASP.NET Core API.
- **Cite like this:** "Licence domain model after keygen-api `app/models/` (FCL, read only, checked 2026-11-28)". The existing "How an AI should use these repos" section below has the copy workflow.

## Licence key for a paid, closed-source app

General guidance, not legal advice.

| Licence | Copy code into a closed paid app? | Notes |
|---|---|---|
| MIT, BSD-3-Clause | Yes | Keep the copyright + licence text in your third-party notices. |
| Apache-2.0 | Yes | Keep licence + `NOTICE`, mark changed files, no trademark use. |
| CC-BY-4.0 (docs text) | Text yes, with credit | ASP.NET Core doc samples: code is MIT (`LICENSE-CODE`), prose is CC-BY-4.0. |
| GPL-2.0 / GPL-3.0 | No | Study only (Jellyfin, Jellyfin plugin template). |
| AGPL-3.0 | No, and SaaS use triggers source sharing | Study only (Lago, Immich). |
| BUSL-1.1 parts | No, for those parts | Meilisearch Enterprise Edition files. |
| FCL-1.0-ALv2 ("fair source") | No while restricted; each release becomes Apache-2.0 two years after it ships | Keygen. Also forbids a competing product. |
| No licence file | No (all rights reserved) | `honojs/examples` has no licence file; the Hono framework itself is MIT. |

Also check **dependency licences**. A MIT template that depends on a commercial package (Duende IdentityServer, MediatR 13+, AutoMapper 15+) leaves you owing that vendor if you ship it in a paid product above their free-tier limits. Check each vendor's current terms.

## Quick pick

Activity = latest commit on the default branch, checked 2026-11-28. Stars rounded, same day.

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| [dotnet/eShop](https://github.com/dotnet/eShop) | .NET microservices, Aspire, events, outbox, gRPC, AI search | MIT | .NET (SDK 11.0.100), Aspire 17, EF Core, Postgres + pgvector, RabbitMQ, Redis, Blazor, MAUI | 2026-11-24, ~11k |
| [microsoft/aspire-samples](https://github.com/microsoft/aspire-samples) (was dotnet/aspire-samples) | One Aspire feature per folder | MIT | .NET Aspire + C#, JS, Python, Go | 2026-11-27 |
| [ardalis/CleanArchitecture](https://github.com/ardalis/CleanArchitecture) | Single-API Clean Architecture template | MIT | ASP.NET Core, FastEndpoints, Mediator (source gen), Ardalis.Specification, EF Core, Aspire | 2026-11-26, ~18.6k |
| [jasontaylordev/CleanArchitecture](https://github.com/jasontaylordev/CleanArchitecture) | Clean Architecture template with SPA front-end option | MIT (deps: MediatR 15, AutoMapper 17) | ASP.NET Core, MediatR, FluentValidation, EF Core, Aspire 13.6 | 2026-11-27, ~20.7k |
| [dotnet/AspNetCore.Docs.Samples](https://github.com/dotnet/AspNetCore.Docs.Samples) | Tiny focused ASP.NET Core samples | Code MIT, docs CC-BY-4.0 | ASP.NET Core | 2026-11-24 |
| [honojs/examples](https://github.com/honojs/examples) | Hono on Bun, Deno, Workers, Durable Objects | **No licence file** (Hono itself: MIT) | TypeScript, Hono | 2026-03-21 |
| [supabase/supabase](https://github.com/supabase/supabase) | BaaS dashboard, examples for auth/realtime/storage | Apache-2.0 | Next.js (Studio), Postgres; services in other repos | 2026-11-28, ~115k |
| [supabase/auth](https://github.com/supabase/auth) | A full auth server you can read | MIT | Go | 2026-11-25 |
| [pocketbase/pocketbase](https://github.com/pocketbase/pocketbase) | One-binary backend, embeddable Go framework | MIT | Go, SQLite, Svelte admin | **Archived on GitHub 2026-10-26** |
| [appwrite/appwrite](https://github.com/appwrite/appwrite) | BaaS: auth, DB, functions, messaging, realtime | BSD-3-Clause | PHP (Utopia framework), Docker | 2026-11-28, ~59k |
| [keygen-sh/keygen-api](https://github.com/keygen-sh/keygen-api) | Software licensing + activation API | FCL-1.0-ALv2 (fair source) | Ruby on Rails, Postgres, Redis/Sidekiq | 2026-11-25, ~1.6k |
| [getlago/lago](https://github.com/getlago/lago) + [lago-api](https://github.com/getlago/lago-api) | Usage-based billing, metering, invoices | AGPL-3.0 | Rails API, Go events processor, React front | 2026-11-28, ~11k |
| [meilisearch/meilisearch](https://github.com/meilisearch/meilisearch) | Search engine internals, task queue, API keys | MIT + BUSL-1.1 (EE parts) | Rust, LMDB | 2026-11-26, ~60k |
| [immich-app/immich](https://github.com/immich-app/immich) | Large self-hosted app: NestJS API, jobs, ML, OpenAPI SDKs | AGPL-3.0 | NestJS, Postgres, Redis, SvelteKit, Flutter, Python ML | 2026-11-28, ~120k |
| [jellyfin/jellyfin](https://github.com/jellyfin/jellyfin) | Largest open C# server: plugins, media, API | GPL-2.0 | C#/.NET, ASP.NET Core, EF Core, SQLite, FFmpeg | 2026-11-27, ~60k |
| [heroiclabs/nakama](https://github.com/heroiclabs/nakama) | Game backend: auth, matchmaker, leaderboards, IAP | Apache-2.0 | Go, Postgres/CockroachDB, Lua/JS/Go runtimes | 2026-11-27, ~13.8k |

---

## 1. .NET reference architectures

### dotnet/eShop
- **URL:** https://github.com/dotnet/eShop
- **Licence:** MIT. Watch dependencies: **Duende IdentityServer** (commercial licence for production use in many cases) and **MediatR** (commercial licence for newer versions).
- **Stack:** `global.json` pins .NET SDK 11.0.100; Aspire 17 hosting packages; EF Core + Npgsql; Pgvector; RabbitMQ; Redis; gRPC; Blazor web app; .NET MAUI clients; YARP; OpenTelemetry; Scalar for API docs; MSTest + xUnit v3.
- **Activity:** active (2026-11-24), maintained by the .NET team, usually updated for each .NET release.
- **What to study** (under `src/`):
  - `eShop.AppHost/` — the **Aspire app host**: one C# file that declares Postgres, Redis, RabbitMQ and every service, then runs the whole system with a dashboard. Copy this pattern even for a two-service app.
  - `eShop.ServiceDefaults/` — shared **health checks, OpenTelemetry, resilience and service discovery** added to every service with one call. Exactly what [[Observability Logs Metrics Traces and Uptime]] recommends.
  - `Catalog.API/` — minimal APIs with **API versioning** (`Asp.Versioning`), and **semantic search with pgvector** embeddings (pairs with [[RAG - Embeddings, Chunking and Vector Stores]]).
  - `Basket.API/` — a **gRPC** service backed by Redis.
  - `Ordering.Domain/` + `Ordering.Infrastructure/` + `Ordering.API/` — the **DDD** part: aggregates, value objects, domain events, repositories, and commands handled by MediatR.
  - `EventBus/`, `EventBusRabbitMQ/`, `IntegrationEventLogEF/` — **integration events with an outbox**: the event is saved in the same DB transaction as the change, then published. The fix for "saved the order but the message got lost".
  - `OrderProcessor/` and `PaymentProcessor/` — background workers reacting to events (compare [[Background Jobs and Queues]]).
  - `Webhooks.API/` + `WebhookClient/` — sending webhooks to subscribers and a sample receiver.
  - `Identity.API/` — OpenID Connect server on Duende IdentityServer; `WebApp/` signs users in with OIDC.
  - `WebApp/`, `WebAppComponents/`, `HybridApp/`, `ClientApp/` — Blazor server UI shared with a MAUI Blazor Hybrid app: one component library across web and desktop/mobile.
  - `Directory.Packages.props` at the root — **central package management** for a multi-project solution (see [[Template - .NET Solution Conventions]]).
- **Don't copy:** microservices for a solo product. Copy the AppHost, ServiceDefaults, outbox and versioning ideas into a single API. Don't copy `Identity.API` unless you have priced Duende; use ASP.NET Core Identity or an external provider instead (see [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]).

### Aspire samples
- **URL:** https://github.com/microsoft/aspire-samples (the old `dotnet/aspire-samples` URL redirects here)
- **Licence:** MIT.
- **Stack:** .NET Aspire with C#, JavaScript/TypeScript, Python and Go services.
- **Activity:** active (2026-11-27).
- **What to study** (under `samples/`): `database-migrations/` (running EF Core migrations as a startup resource), `database-containers/` (Postgres, MySQL, SQL Server containers with seed data), `health-checks-ui/`, `Metrics/` (custom metrics + Grafana), `container-build/`, `custom-resources/` (writing your own Aspire resource), `volume-mount/`, `vite-csharp-postgres/` and `vite-react-fastapi/` (front end + API), `aspire-with-node/`, `aspire-with-python/`, `golang-api/`, `polyglot-task-queue/`, `orleans-voting/` (Orleans actors), `python-openai-agent/` and `rag-document-qa-svelte/` (AI apps), `standalone-dashboard/` (the Aspire dashboard on its own for any OpenTelemetry app), `vite-yarp-static/` (serving a SPA via YARP).
- **Don't copy:** Azure-specific deployment bits if you deploy to a VPS; see [[Deploying Backends Docker PaaS and VPS]].

### ardalis/CleanArchitecture
- **URL:** https://github.com/ardalis/CleanArchitecture
- **Licence:** MIT.
- **Stack** (from `Directory.Packages.props`): FastEndpoints (REPR endpoints) with Swagger and Scalar, `Mediator` source generator (not MediatR), Ardalis.Specification, Ardalis.Result, Ardalis.GuardClauses, Ardalis.SmartEnum, EF Core (SQL Server, SQLite), Serilog + OpenTelemetry, MailKit, NSubstitute, Shouldly, Aspire host.
- **Activity:** active (2026-11-26).
- **What to study:**
  - `src/Clean.Architecture.Core/` — entities, aggregates, domain events and **specifications** (query objects) with no infrastructure references.
  - `src/Clean.Architecture.UseCases/` — commands and queries; one handler per use case.
  - `src/Clean.Architecture.Infrastructure/` — EF Core, email sender, repository implementing the spec pattern.
  - `src/Clean.Architecture.Web/` — **one class per endpoint** (FastEndpoints REPR: Request, Endpoint, Response).
  - `sample/src/NimblePros.SampleToDo.*` — the same template filled in with a real (small) domain. Read this before the empty template.
  - `tests/` — unit, integration and functional test projects split the way [[Unit Testing in .NET]] recommends.
- **Don't copy:** every layer for a tiny tool. For a 10-endpoint API, a single project with folders is fine (see [[SOLID and Clean Code in CSharp]]).

### jasontaylordev/CleanArchitecture
- **URL:** https://github.com/jasontaylordev/CleanArchitecture
- **Licence:** MIT. **Dependencies:** `Directory.Packages.props` pins **MediatR 15.0.0** and **AutoMapper 17.0.0**, versions released after both libraries moved to a commercial licence in 2025. Check Lucky Penny Software's current terms before shipping a paid product, or swap them for a source-generated mediator and hand-written mapping.
- **Stack:** ASP.NET Core Web API, MediatR, FluentValidation, AutoMapper, EF Core (Postgres, SQL Server or SQLite via Aspire integrations 13.6.5), Ardalis.GuardClauses; installed as a `dotnet new` template with front-end options.
- **Activity:** active (2026-11-27).
- **What to study** (under `src/`): `Domain/` (entities, value objects, events), `Application/` (feature folders with commands, queries, validators and **MediatR pipeline behaviours** for validation, logging, performance and authorisation), `Infrastructure/` (EF Core, identity, interceptors for audit fields), `Web/` (endpoint groups, exception handling), `AppHost/` + `ServiceDefaults/` (Aspire).
- **Don't copy:** the MediatR pipeline into a new paid product without checking the licence; the behaviours pattern ports easily to the free `Mediator` source generator used by ardalis.

### ASP.NET Core doc samples
- **URL:** https://github.com/dotnet/AspNetCore.Docs.Samples
- **Licence:** code MIT (`LICENSE-CODE`), documentation CC-BY-4.0 (`LICENSE`).
- **Stack:** ASP.NET Core, by version folder.
- **Activity:** active (2026-11-24).
- **What to study:** `fundamentals/` (middleware, configuration, logging, minimal APIs), `security/authorization/` (policy and resource-based authorisation), `signalr/hubs/` (realtime hubs), `web-api/` (including JSON Patch), `test/integration-tests/` (`WebApplicationFactory` tests), `RazorPages/`, `mvc/`, `tutorials/`.
- These are the samples behind learn.microsoft.com articles. When an AI cites a doc page, the runnable code is usually here. Pairs with [[Template - ASP.NET Core API]].

---

## 2. Node and TypeScript APIs

### Hono examples
- **URL:** https://github.com/honojs/examples (framework: https://github.com/honojs/hono, MIT, active 2026-11-26)
- **Licence:** the examples repo has **no licence file**, so copy patterns from the Hono docs or write your own; the framework is MIT.
- **Stack:** Hono on Node, Bun, Deno, Cloudflare Workers.
- **Activity:** last commit 2026-03-21 (quiet).
- **What to study:** `basic/` (routing, middleware), `blog/` (CRUD API on Workers), `durable-objects/` (stateful edge objects), `jsx-ssr/` and `hono-vite-jsx/` (server-rendered JSX), `env-vars/`, `serve-static/`, `stytch-auth/` (auth via a provider), `bun/`, `deno/`, `nextjs-stack/`, `pages-stack/`.
- For a full Hono API layout, follow [[Node and TypeScript APIs with Hono and Fastify]] instead.

### Immich (as a NestJS reference)
- **URL:** https://github.com/immich-app/immich
- **Licence:** AGPL-3.0. **Study only.**
- **Stack:** NestJS server, Postgres (with vector search), Redis job queues, SvelteKit web, Flutter mobile, Python `machine-learning/` service, generated `open-api/` SDKs.
- **Activity:** very active (2026-11-28), ~120k stars; one of the most popular self-hosted apps.
- **What to study:**
  - `server/src/controllers/` → `services/` → `repositories/` — a strict **three-layer** split where services have no database code; repositories are the only DB access. Easy to test.
  - `server/src/dtos/` — request/response DTOs with validation decorators, which drive the OpenAPI spec.
  - `open-api/` — **generated SDKs** for the web and mobile clients from the server's OpenAPI. Copy the idea: one spec, typed clients everywhere.
  - `server/src/workers/` and the job services — background jobs (thumbnails, metadata extraction, ML) with concurrency settings.
  - `server/src/schema/` and `server/src/queries/` — schema definitions and checked-in SQL for important queries.
  - `machine-learning/` — a separate Python service for CLIP search and face recognition, called over HTTP.
  - `e2e/` — end-to-end tests; `docker/` — compose files for self-hosting.
- **Don't copy:** code. Do copy "the server owns the OpenAPI spec and clients are generated".

---

## 3. Backend-as-a-service platforms

### Supabase
- **URL:** https://github.com/supabase/supabase
- **Licence:** Apache-2.0.
- **Stack:** this repo holds the dashboard and sites: `apps/studio/` (Next.js), `apps/docs/`, `apps/www/`, `apps/ui-library/`, `apps/design-system/`. The services (auth, realtime, storage, PostgREST) live in their own repos.
- **Activity:** very active (2026-11-28), ~115k stars.
- **What to study:**
  - `apps/studio/` — a big **admin dashboard for a database product**: table editor, SQL editor, auth user management, logs. Good reference for [[Admin Back-Office]] screens.
  - `apps/ui-library/` — drop-in auth and realtime UI blocks built on shadcn/ui.
  - `examples/` — `auth/`, `realtime/`, `storage/`, `edge-functions/`, `user-management/`, `slack-clone/`, `todo-list/`, `with-cloudflare-workers/`, `clerk/` (third-party auth), `oauth-app-authorization-flow/`, `ai/`, `enterprise-patterns/`, `caching/`.
- **Related repo: [supabase/auth](https://github.com/supabase/auth)** — MIT, Go, active 2026-11-25. A complete **auth server** (email/password, magic links, OAuth providers, MFA, JWT issuing, refresh token rotation). Study `internal/` for the API handlers and token logic, `migrations/` for the auth schema, `openapi.yaml` for the API surface. Pairs with [[Auth Protocols OAuth OIDC JWT and Passkeys]].
- **Don't copy:** Postgres Row Level Security policies blindly; test each one with a second user.

### PocketBase
- **URL:** https://github.com/pocketbase/pocketbase
- **Licence:** MIT.
- **Stack:** Go, embedded SQLite, Svelte admin UI, JS hooks via an embedded JS VM.
- **Activity:** **the GitHub repo was archived on 2026-10-26.** Its README says the repo has moved to `ganigeorgiev.com/pocketbase/pocketbase` (**unverified**: that URL returned 404 to an automated fetch on 2026-11-28). Docs are at https://pocketbase.io/docs. Treat GitHub as a frozen snapshot.
- **What to study:**
  - `apis/` — the whole REST API in readable Go files: `record_auth*.go` (auth flows), `realtime.go` (**SSE realtime subscriptions**), `middlewares_rate_limit.go`, `middlewares_body_limit.go`, `middlewares_cors.go`, `batch.go` (batched writes), `backup*.go` (backups to S3), `cron.go`.
  - `core/` — collections, records, hooks and the event system. A clean example of **hooks around every DB operation** ("on record create, before/after").
  - `plugins/jsvm/` — embedding a JavaScript runtime so users can write server hooks: a small **scripting plugin system**.
  - `plugins/migratecmd/` — migrations generated from admin UI changes.
  - `ui/` — admin dashboard in Svelte embedded into the binary.
- **Good for:** a solo dev's own small backend (licence checks, feedback, telemetry) that ships as one file. Pin a version given the GitHub archive.

### Appwrite
- **URL:** https://github.com/appwrite/appwrite
- **Licence:** BSD-3-Clause (permissive).
- **Stack:** PHP on the in-house Utopia framework, workers in Docker containers, MariaDB, Redis; console in a separate repo. (GitHub lists TypeScript as the top language because of SDKs and tooling.)
- **Activity:** very active (2026-11-28), ~59k stars.
- **What to study** (under `src/Appwrite/`): `Auth/` (OAuth providers, sessions, MFA), `Realtime/` (websocket channel subscriptions), `Messaging/` (email/SMS/push adapters), `Functions/` (serverless functions runtime), `Abuse/` (rate limiting rules), `Event/` and `Bus/` (event dispatch), `Workers/` (queue workers), `Usage/` (usage metering per project), `Platform/` (module/action layout), `Migration/` (import from other BaaS products).
- **Don't copy:** the Utopia framework conventions into a .NET or Node codebase; take the module boundaries instead.

---

## 4. Selling software: licensing and billing

### Keygen API
- **URL:** https://github.com/keygen-sh/keygen-api
- **Licence:** **Fair Core License 1.0 with Apache-2.0 future licence (FCL-1.0-ALv2)**. Fair source: you may self-host and read it, but not use it to compete with Keygen; each release becomes Apache-2.0 two years after it is published. **Do not copy into your product.**
- **Stack:** Ruby on Rails API, Postgres, Redis/Sidekiq; Cucumber feature tests (why GitHub lists "Gherkin").
- **Activity:** active (2026-11-25).
- **What to study** (under `app/`):
  - `models/` — the **licensing domain model**: accounts, products, policies, licenses, machines (activations), entitlements, users, releases. Copy this shape into your own licence server (see [[Licence Server and Activation Backend]]).
  - `policies/` — authorisation per resource and per token type (admin, product, licence, user).
  - `controllers/` — machine activation, heartbeat/"ping" for floating licences, licence validation endpoints, checkout of signed licence files for offline use.
  - `migrations/` — **API versioning by request/response migrations**: old API versions keep working because responses are transformed back. A neat pattern for any public API.
  - `serializers/` — JSON:API serializers.
  - `services/` and `workers/` — business logic and background jobs (webhooks, expiry events).
  - `features/` (Cucumber) — readable specs for every endpoint; good acceptance-criteria examples.
- **Don't copy:** code. You can self-host Keygen CE instead of building, within the FCL terms.

### Lago (usage-based billing)
- **URL:** https://github.com/getlago/lago (umbrella repo with `api`, `front`, `events-processor` as submodules) and https://github.com/getlago/lago-api
- **Licence:** AGPL-3.0 (both). **Study only.**
- **Stack:** Ruby on Rails API with GraphQL for the front end, a Go `events-processor` for high-volume usage events, React front end; Postgres, Redis, ClickHouse optional.
- **Activity:** very active (2026-11-28).
- **What to study** (`lago-api/app/`):
  - `models/` — billable metrics, plans, charges, subscriptions, wallets/credits, invoices, coupons, taxes. A full **billing domain model**.
  - `services/` — service objects per operation (create subscription, upgrade, terminate, generate invoice, apply coupon); note how each returns a result object.
  - `jobs/` — scheduled billing runs and invoice generation.
  - `graphql/` — internal GraphQL API next to a public REST API in `controllers/`.
  - Root `events-processor/` — streaming usage events into aggregates.
- **Use with:** [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — most solo apps should let Stripe/Paddle bill and only meter usage themselves.

---

## 5. Search and self-hosted servers

### Meilisearch
- **URL:** https://github.com/meilisearch/meilisearch
- **Licence:** MIT for the core, **BUSL-1.1 for Enterprise Edition parts** (`LICENSE-EE`), OpenLDAP for the LMDB connector. SPDX: `MIT AND OpenLDAP AND BUSL-1.1`.
- **Stack:** Rust, LMDB (via `heed`).
- **Activity:** active (2026-11-26), ~60k stars.
- **What to study** (under `crates/`): `milli/` (the indexing and ranking engine), `index-scheduler/` (**task queue that batches writes** so many small updates become one index rebuild), `meilisearch-auth/` (**API keys with scoped actions and tenant tokens** for multi-tenant search), `filter-parser/` (a small hand-written parser), `dump/` (versioned export/import), `routes/` and `meilisearch/` (HTTP layer).
- **Use it** as a product, not a codebase to copy; see [[Search and Analytics at Scale]].

### Jellyfin
- **URL:** https://github.com/jellyfin/jellyfin
- **Licence:** GPL-2.0. **Study only.** (The official [plugin template](https://github.com/jellyfin/jellyfin-plugin-template) is GPL-3.0.)
- **Stack:** C#/.NET, ASP.NET Core, EF Core with SQLite, FFmpeg for transcoding.
- **Activity:** very active (2026-11-27), ~60k stars.
- **What to study** — the best big C# server to read as a .NET dev:
  - `Jellyfin.Server/` — host startup, DI registration, migrations on start.
  - `Jellyfin.Api/` — ASP.NET Core controllers, auth handlers and policies for a public API used by many clients.
  - `MediaBrowser.Controller/` (interfaces) vs `Emby.Server.Implementations/` and `Jellyfin.Server.Implementations/` (implementations) — **interface/implementation split** across assemblies, which is what lets plugins depend on contracts only.
  - `MediaBrowser.Common/Plugins/` (and the plugin template) — a **.NET plugin system**: plugins are assemblies loaded at runtime, with config pages and scheduled tasks.
  - `MediaBrowser.MediaEncoding/` — wrapping FFmpeg as a child process with progress parsing.
  - `MediaBrowser.Providers/` — metadata providers as plugins (one interface, many sources).
  - `BannedSymbols.txt` + `Directory.Packages.props` + `Directory.Build.props` — **banned-API analyser** and central package management at solution level.
  - `fuzz/` and `tests/` — fuzzing parsers and testing a large solution.
- **Don't copy:** code into anything closed source. Copy the plugin-contract idea into your own design.

---

## 6. Game backends

### Nakama
- **URL:** https://github.com/heroiclabs/nakama
- **Licence:** Apache-2.0. Copyable with notice.
- **Stack:** Go; Postgres or CockroachDB; server-side game logic in Lua, TypeScript/JavaScript or Go; gRPC + REST + realtime sockets; web console.
- **Activity:** active (2026-11-27), ~13.8k stars.
- **What to study** (under `server/`):
  - `api_authenticate.go`, `api_account.go`, `api_link.go` — device, email, Steam, Apple, Google and custom auth with **account linking**.
  - `matchmaker.go`, `matchmaker_process.go` — ticket-based **matchmaking** with properties and queries.
  - `api_leaderboard.go`, `leaderboard_rank_cache.go`, `leaderboard_scheduler.go`, `api_tournament.go` — **leaderboards with resets and rank caching**.
  - `api_purchase.go`, `api_subscription.go` — **server-side IAP receipt validation** (Apple, Google, Huawei, Facebook).
  - `runtime_lua*.go`, `runtime_javascript*.go`, `runtime_go*.go` — three ways to run **game logic plugins** behind one API; `*_match_core.go` for authoritative realtime matches.
  - `api_storage.go` — per-user key/value storage with permissions and versions (optimistic concurrency).
  - `console*.go` — an admin console API with audit logging.
  - `sample_go_module/` — minimal Go plugin.
- **Use with:** [[Game Backends beyond Roblox]]. For Roblox games use Roblox's own services instead.

---

## Study paths by topic

| I want to learn... | Open first | Then |
|---|---|---|
| Solution layout for a .NET API | ardalis `sample/src/` | Jason Taylor `src/`, eShop `src/` |
| Aspire app host + service defaults | eShop `eShop.AppHost/`, `eShop.ServiceDefaults/` | aspire-samples `samples/` |
| Outbox and integration events | eShop `IntegrationEventLogEF/` + `EventBusRabbitMQ/` | — |
| API versioning | eShop `Catalog.API` (Asp.Versioning) | Keygen `app/migrations/` (response migrations) |
| Auth server internals | `supabase/auth` `internal/` | Appwrite `src/Appwrite/Auth/`, Nakama `api_authenticate.go` |
| Authorisation policies | ASP.NET doc samples `security/authorization/` | Keygen `app/policies/`, Jellyfin `Jellyfin.Api` |
| Licence keys and activations | Keygen `app/models/` + `controllers/` | [[Licence Server and Activation Backend]] |
| Usage billing | Lago `lago-api/app/models/` + `services/` | — |
| Background jobs | eShop `OrderProcessor/` | Immich job services, Appwrite `Workers/` |
| Realtime | PocketBase `apis/realtime.go` (SSE) | Appwrite `Realtime/`, ASP.NET doc samples `signalr/hubs/` |
| Plugin / scripting system | Jellyfin `MediaBrowser.Common/Plugins/` (.NET) | PocketBase `plugins/jsvm/`, Nakama `runtime_*.go` |
| Generated API clients | Immich `open-api/` | Supabase `apps/studio` usage |
| Search + multi-tenant keys | Meilisearch `crates/meilisearch-auth/` | Meilisearch `index-scheduler/` |
| Game services | Nakama `server/` | [[Game Backends beyond Roblox]] |

## How an AI should use these repos

1. Match the user's stack first. For a C#/.NET request, prefer eShop, ardalis, Jason Taylor, the doc samples and Jellyfin (study only) over Go/Ruby examples.
2. Check the repo licence **and** the package licences (`Directory.Packages.props`, `package.json`, `Gemfile`).
3. Read one feature end to end: endpoint → handler/service → repository → migration → test.
4. Write the pattern into the project's own conventions ([[Template - ASP.NET Core API]], [[Coding Conventions - CSharp, TypeScript and Luau]]). Never paste GPL/AGPL/FCL code.
5. Record any copied MIT/Apache file in third-party notices.

## Worked example

**Task:** design the licence activation backend for the Pro edition of a CLI image-resizer tool (one-off purchase, up to 3 machines per licence, offline grace period) in ASP.NET Core, using this note.

1. **Domain model from Keygen (study only):** read `app/models/` and write your own entity list in plain words: Product, Policy (max machines, offline grace days), License (key, status, expiry), Machine (fingerprint, last heartbeat). Read `controllers/` for the three endpoints worth copying in shape: activate machine, validate, deactivate.
2. **Project layout:** ardalis/CleanArchitecture or jasontaylordev/CleanArchitecture `src/` folders (`Domain/`, `Application/`, `Infrastructure/`, `Web/`). **Check the pinned packages first:** if the template pins MediatR 15+ or AutoMapper 17+, remove them or confirm the licence terms. For a three-endpoint API a minimal API without MediatR is enough ([[ASP.NET Core Minimal API Zero to Deployed]]).
3. **Errors and tests:** ASP.NET Core doc samples `test/integration-tests/` for `WebApplicationFactory` tests (activation over the limit returns 409 with a Problem Details body).
4. **Versioning idea:** Keygen's `migrations/` (request/response transforms) is a good model if old app versions must keep working after an API change. Note it in an ADR instead of building it on day one.
5. **Billing:** no Lago for a one-off sale. The payment provider's webhook creates the License ([[Payments Backend Deep Dive - Stripe Paddle and Polar]]).
6. **Spec it:** write the result into [[Licence Server and Activation Backend]] and [[In-App Licensing Engineering]], citing the Keygen folders as design references only.

---

## How to use these references (quality bar)

Tick every line before a backend pattern from this note goes into a project:

- [ ] **Repo checked on the day** with the script below (exists, not moved, not archived, last push, licence).
- [ ] **Two licence layers read:** the repo `LICENSE` file and the licences of the packages it pins. `NOASSERTION` on GitHub means "open the file" (Medusa is MIT except an Enterprise Edition folder; Infisical is MIT except `ee/`).
- [ ] **One feature traced end to end**: route → handler → service → storage → migration → test. Never copy a handler without its validation and its test.
- [ ] **Failure paths copied too**: retries, idempotency keys, timeouts, rate-limit handling, structured errors. Reference repos are valuable mainly for these.
- [ ] **Library version matches.** discord.js 14 code is not discord.js 13 code; DSharpPlus 5.0.0 (released by 2026-12-01) changed APIs from 4.x; Aspire, EF Core and Hono move fast.
- [ ] **Secrets stay out.** Reference repos ship `.env.example`, `example.dev.vars` or `.env.sample` files; copy the shape, never commit real values.
- [ ] **Citation written** in the code or ADR: repo, path, licence, date checked.

What great looks like: a backend where every external call has a timeout and retry policy, every write that can be repeated has an idempotency key, every endpoint has a test that hits the failure branch, and every borrowed idea has a citation that a reviewer can open.

## Code: check a repo before recommending it

Run on 2026-12-01: the success path was exercised by an equivalent shell script against 79 repos (results are in this note and its sibling Reference Repos notes); this Python version was run the same day and correctly printed the `HTTP 403 (rate limited?)` line once the 60-requests-per-hour unauthenticated limit was used up. Set `GITHUB_TOKEN` to get 5,000 requests per hour. Never commit the token.

```python
"""Check GitHub repos before recommending them: exists, renamed, archived, licence, last push.
Usage: python repo_health.py owner/repo [owner/repo ...]"""
import json, os, sys, urllib.request, urllib.error
from datetime import datetime, timezone

def get(url):
    req = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json",
                                               "User-Agent": "repo-health-check"})
    tok = os.environ.get("GITHUB_TOKEN")
    if tok:
        req.add_header("Authorization", f"Bearer {tok}")
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)

def check(slug):
    try:
        d = get(f"https://api.github.com/repos/{slug}")
    except urllib.error.HTTPError as e:
        hint = {404: "missing or private", 403: "rate limited?"}.get(e.code, "error")
        return f"{slug}: HTTP {e.code} ({hint})"
    pushed = datetime.fromisoformat(d["pushed_at"].replace("Z", "+00:00"))
    age = (datetime.now(timezone.utc) - pushed).days
    lic = (d.get("license") or {}).get("spdx_id") or "NONE"
    flags = []
    if d["full_name"].lower() != slug.lower(): flags.append(f"MOVED->{d['full_name']}")
    if d["archived"]: flags.append("ARCHIVED")
    if lic in ("NONE", "NOASSERTION"): flags.append("READ-LICENCE-FILE")
    if lic.startswith(("GPL", "AGPL", "LGPL")): flags.append("COPYLEFT")
    if age > 365: flags.append("STALE>1y")
    return f"{slug}: {lic}, last push {pushed.date()} ({age}d), {d['stargazers_count']} stars {' '.join(flags)}"

if __name__ == "__main__":
    for s in sys.argv[1:]:
        print(check(s))
```

Real findings from the 2026-12-01 run that show why this matters: `pacocoursey/cmdk` now redirects to `dip/cmdk`; `haydenbleasel/next-forge` to `vercel/next-forge`; `lively-community/lively` to `lively-community/lively`; `vercel/commerce` and `google/tink` are archived; `unkeyed/unkey` returned 404 to an anonymous request.

## 7. Discord bots: libraries, frameworks and real bots (added 2026-12-01)

Bots are long-running backend services (gateway bots) or HTTP endpoints (interaction-only bots), so their best references live here. Read with [[Discord Bots Build Guide]], [[Discord Bot Architecture and Scaling]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

| Repo | Best for | Licence | Stack | Last push |
|---|---|---|---|---|
| `discordjs/discord.js` | The main Node library; monorepo with `rest`, `ws`, `builders`, `core`, `voice`, `create-discord-bot` | Apache-2.0 | TypeScript; npm `discord.js` 14.28.1 | 2026-11-30 |
| `sapphiredev/framework` | Command/listener/precondition framework on top of discord.js | MIT | TypeScript; npm `@sapphire/framework` 5.5.1 | 2026-11-30 |
| `skyra-project/skyra` | A large real Sapphire bot: moderation, i18n, Prisma, tasks, HTTP routes | Apache-2.0 | TypeScript, Prisma, Postgres | 2026-11-30 |
| `Rapptz/discord.py` | The main Python library; `examples/` incl. `app_commands`, `views`, `modals` | MIT | Python; PyPI 2.7.1 | 2026-09-07 |
| `python-discord/bot` | A large community's moderation bot: filters, infractions, help channels | MIT | Python, discord.py, uv, Docker | 2026-11-30 |
| `Cog-Creators/Red-DiscordBot` | Plugin ("cog") system, config API, permissions, i18n | **GPL-3.0** (read only) | Python | 2026-11-27 |
| `discord/discord-example-app` | Discord's official getting-started app: HTTP interactions, components | MIT | Node, Express | 2025-05-19 |
| `discord/cloudflare-sample-app` | Interaction-only bot on Cloudflare Workers with signature checks and command registration | MIT | JS, Workers | 2026-03-23 |
| `discord-net/Discord.Net` | C# library: `Interactions` framework, `samples/` | MIT | .NET; NuGet 3.20.2 | 2026-11-26 |
| `DSharpPlus/DSharpPlus` | Other main C# library; `DSharpPlus.Commands`, Roslyn analyzers, ASP.NET Core HTTP interactions | MIT | .NET; NuGet 5.0.0 | 2026-11-30 |
| `lavalink-devs/Lavalink` | Standalone audio node that music bots talk to | MIT | Java/Kotlin | 2026-11-24 |

### discord.js monorepo
- **Folders:** `packages/discord.js`, `packages/rest` (rate-limit-aware REST client), `packages/ws` (sharded gateway), `packages/core` (thin typed API wrapper), `packages/builders` (embeds, components, commands), `packages/create-discord-bot` (official scaffolder), `packages/proxy` and `packages/brokers` (for scaling REST and gateway out of process).
- **Learn:** how REST rate-limit buckets are tracked (`rest`), how sharding is split from the bot process (`ws`, `brokers`) — the pattern behind [[Discord Bot Architecture and Scaling]].
- **Note:** discordjs.guide redirected to `/legacy` on 2026-12-01, which suggests a new guide is being published; check which one matches your major version.

### Sapphire framework and Skyra
- **Sapphire `src/`:** `arguments/`, `listeners/`, `optional-listeners/`, `preconditions/`, `lib/`. Learn the "piece" model: every command, listener and precondition is a class loaded from a folder, with preconditions (cooldowns, permissions, guild-only) composed declaratively.
- **Skyra `src/`:** `commands/`, `listeners/`, `preconditions/`, `languages/` (i18n), `routes/` (an HTTP API next to the bot), `tasks/` (scheduled jobs), `serializers/`; `prisma/` for schema. The best Apache-2.0 example of a big production-style Sapphire bot: moderation cases, per-guild settings, translations.

### discord.py examples and Python bots
- **discord.py `examples/`:** `app_commands/`, `views/` (buttons, selects, persistent views), `modals/`, `background_task.py`, `advanced_startup.py` (async setup, extensions). Start here for any Python bot: the examples track the library.
- **python-discord/bot `bot/exts/`:** `moderation/` (infractions with expiry, mod logs), `filtering/` (message filters), `help_channels/`, `backend/`, `info/`. MIT — copy with notice. Shows a bot backed by its own site API, with `tests/` and Docker.
- **Red `redbot/core/`:** `config.py` (per-guild/per-user config with defaults), `bank.py`, `modlog.py`, `_cog_manager.py`, `app_commands/`. GPL-3.0, so read for the plugin and config design; do not paste into a closed bot.

### Official Discord samples
- **`discord-example-app`:** `app.js` (interactions endpoint), `commands.js` (registration), `game.js` (a rock-paper-scissors flow with components), `.env.sample`. Last push 2025-05-19, so check component APIs against the current docs (Components V2 arrived later; see [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).
- **`cloudflare-sample-app`:** `src/server.js` (signature verification + routing), `src/register.js` (command registration as a separate script, not on every boot), `wrangler.toml`, `test/`. The cleanest model of a serverless interaction-only bot.

### C# bots
- **Discord.Net `src/`:** `Discord.Net.Interactions` (slash commands, modals, autocomplete with DI), `Discord.Net.Rest`, `Discord.Net.WebSocket`, and `samples/`.
- **DSharpPlus:** `DSharpPlus.Commands` (one framework for slash and text commands), `DSharpPlus.Analyzers` (Roslyn analyzers that catch API misuse at compile time), `DSharpPlus.Http.AspNetCore` (HTTP interactions inside ASP.NET Core). `obsolete/DSharpPlus.SlashCommands` shows what not to start with. Version 5.0.0 was on NuGet by 2026-12-01; 4.x tutorials do not apply as-is.

### Discord bot study paths

| I want to learn... | Open first | Then |
|---|---|---|
| Slash commands, buttons, modals (Node) | discord.js `packages/builders` + create-discord-bot | Sapphire `src/preconditions` |
| Same in Python | discord.py `examples/app_commands`, `views`, `modals` | python-discord/bot `bot/exts/info` |
| Same in C# | Discord.Net `src/Discord.Net.Interactions` | DSharpPlus `DSharpPlus.Commands` |
| Moderation cases with expiry | python-discord/bot `bot/exts/moderation` | Skyra `src/commands` (moderation) |
| Per-guild settings and i18n | Skyra `src/languages`, `prisma/` | Red `redbot/core/config.py` (read only) |
| Serverless interaction bot | cloudflare-sample-app `src/server.js` | Hono example below |
| Rate limits and sharding | discord.js `packages/rest`, `packages/ws` | [[Discord Bot Architecture and Scaling]] |
| Music | Lavalink + a client library | Check platform terms first |

## 8. More backend references (added 2026-12-01)

| Repo | Best for | Licence | Stack | Last push |
|---|---|---|---|---|
| `better-auth/better-auth` | A modern TypeScript auth library: adapters, passkeys, SSO, SCIM, API keys, Stripe plugin | MIT | TypeScript; npm 1.7.29 | 2026-11-30 |
| `triggerdotdev/trigger.dev` | Durable background jobs and workflows, self-hostable | Apache-2.0 | TypeScript; `@trigger.dev/sdk` 4.8.10 | 2026-11-30 |
| `medusajs/medusa` | Headless commerce backend: modules, workflows, carts, orders | MIT except Enterprise Edition files (`ENTERPRISE-LICENSE.md`) | TypeScript, Postgres; `@medusajs/medusa` 2.23.1 | 2026-12-01 |

- **better-auth `packages/`:** one package per concern (`passkey`, `sso`, `scim`, `api-key`, `oauth-provider`, `stripe`, `electron`, `expo`, and DB adapters for Drizzle, Kysely, Prisma, Mongo). It also keeps a `.postmortem/` folder of short write-ups on its own bugs (client importing server code, Cloudflare runtime `require`, RSC header detection) — a good model for an open project's learning loop. Compare with [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]].
- **trigger.dev:** read `packages/trigger-sdk` for the task-definition API and `packages/redis-worker` for a Redis-backed worker. The idea to take: jobs as versioned, retryable, observable units with idempotency keys ([[Background Jobs and Queues]]).
- **Medusa:** workflow engine with compensation steps (saga pattern) for checkout. Learn the compensation shape; check the Enterprise Edition boundary before copying.

## Code: a verified Discord interactions endpoint on Hono

Not run — check before use. Uses `hono` and `discord-interactions` 4.4.0 (npm, 2026-12-01); in v4 `verifyKey` is async. Discord sends the public-key-signed request; rejecting a bad signature with 401 is required, and Discord tests the endpoint with invalid signatures when you save the URL.

```ts
import { Hono } from "hono";
import { verifyKey, InteractionType, InteractionResponseType } from "discord-interactions";

type Env = { Bindings: { DISCORD_PUBLIC_KEY: string } };
const app = new Hono<Env>();

app.post("/interactions", async (c) => {
  const signature = c.req.header("X-Signature-Ed25519");
  const timestamp = c.req.header("X-Signature-Timestamp");
  const rawBody = await c.req.text(); // verify the raw text, never re-serialised JSON
  const valid = signature && timestamp &&
    (await verifyKey(rawBody, signature, timestamp, c.env.DISCORD_PUBLIC_KEY));
  if (!valid) return c.text("Bad request signature", 401);

  const interaction = JSON.parse(rawBody);
  if (interaction.type === InteractionType.PING) {
    return c.json({ type: InteractionResponseType.PONG });
  }
  if (interaction.type === InteractionType.APPLICATION_COMMAND && interaction.data.name === "ping") {
    return c.json({
      type: InteractionResponseType.CHANNEL_MESSAGE_WITH_SOURCE,
      data: { content: "Pong", flags: 64 }, // 64 = EPHEMERAL
    });
  }
  return c.json({ error: "Unknown interaction" }, 400);
});

export default app;
```

Register commands from a separate script (as `cloudflare-sample-app/src/register.js` does), not on every deploy or boot. Anything slower than three seconds must reply with a deferred response type and follow up.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| discord.js v12/v13 code: `Intents.FLAGS`, `MessageEmbed`, `MessageActionRow` | v14: `GatewayIntentBits`, `EmbedBuilder`, `ActionRowBuilder` |
| `ephemeral: true` in discord.js replies | Deprecated in 14.x (14.28.1 emits a warning): use `flags: MessageFlags.Ephemeral` |
| discord.py 1.x: no intents, sync `setup()` in extensions, `bot.load_extension` without `await` | 2.x: pass `intents`, `async def setup(bot)`, `await bot.load_extension(...)` in `setup_hook` |
| Asking for the `MessageContent` privileged intent for a slash-command bot | Not needed for slash commands; verified bots must justify it to Discord |
| Registering global commands on every startup | Register once from a script or on deploy; use guild commands while developing |
| Copying Red cogs or Rainbow-style GPL code into a paid bot | Red is GPL-3.0; study the config pattern and write your own |
| Using DSharpPlus 4.x or `DSharpPlus.SlashCommands` tutorials | 5.0.0 is current; `DSharpPlus.Commands` replaces the old packages |
| Bot token in source, `.env` committed | `.env.example` in git, real values in a secret store ([[Discord Bot Security, Permissions and Abuse Prevention]]) |
| Treating `NOASSERTION` or a fair-source licence as MIT | Read the file: Medusa EE, Keygen FCL, Infisical `ee/` |
| Copying MediatR/AutoMapper-heavy templates into a commercial product without checking terms | See the licence key above |

## Second worked example: a moderation and ticket bot backend

**Task:** a Discord bot for a 20,000-member game community: `/warn`, `/timeout`, case history with expiry, a ticket button that opens a private thread, and a small web dashboard. Node and TypeScript.

1. **Framework:** discord.js 14 + Sapphire 5 (MIT). Folder layout after Skyra `src/` (`commands/`, `listeners/`, `preconditions/`, `languages/`, `routes/`, `tasks/`), scaled down.
2. **Moderation model:** read python-discord/bot `bot/exts/moderation` (MIT) for infractions with expiry, reasons, actor and mod-log messages. Re-create the shape in Prisma: `Case { id, guildId, userId, moderatorId, type, reason, expiresAt, createdAt }`.
3. **Preconditions:** permission and cooldown checks as Sapphire preconditions, not `if` blocks inside each command.
4. **Expiry:** a scheduled task (Skyra `tasks/` idea) or a job queue lifts timeouts and closes expired cases; make it idempotent so a restart does not double-apply.
5. **Tickets:** button → modal → private thread; persistent components so buttons survive restarts (see discord.py `examples/views` for the persistent-view idea).
6. **Dashboard:** OAuth2 login, then the dashboard calls the bot's own HTTP routes; the bot token never leaves the server.
7. **Quality bar:** tests for the case service, a rate-limit-safe REST client (the library's), structured logs with guild IDs, notices file crediting Skyra (Apache-2.0, include its `NOTICE` if present) and python-discord (MIT).

## Pitfalls

- **Copying microservices into a solo product.** eShop is a teaching system with many services. Fix: one API + one worker, using its AppHost and ServiceDefaults patterns.
- **Free template, paid packages.** MediatR, AutoMapper and Duende IdentityServer can need paid licences. Fix: check vendor terms before release; alternatives are the `Mediator` source generator, manual mapping or Mapperly, and ASP.NET Core Identity or a hosted auth provider.
- **Pulling from an archived repo.** PocketBase's GitHub repo is read-only since 2026-10-26. Fix: pin the version you test; follow pocketbase.io for the new source location.
- **Treating fair-source as open source.** Keygen's FCL forbids competing use until each version turns Apache-2.0 after two years. Fix: study the model, write your own code.
- **AGPL leaking into a hosted API.** Lago and Immich are AGPL; network use counts. Fix: never vendor their code into your server.
- **Missing the service repos.** Supabase's main repo is mostly dashboard and docs; auth and realtime live elsewhere. Fix: go to `supabase/auth` for auth logic.
- **Over-layering.** Clean Architecture templates add four projects. Fix: for small tools, keep the folder names but use one project.
- **Ignoring tests.** All of these have test folders; that is where the edge cases live. Fix: read the tests for the feature before reading the code.

## FAQ

**Can I self-host Keygen instead of building a licence server?**
Yes, Keygen CE can be self-hosted within the FCL-1.0-ALv2 terms. You may not use its code to build a competing licensing service, and each release becomes Apache-2.0 two years after publication.

**Is eShop a good template for a small app?**
As a reference, yes. As a template, no: it is a microservices showcase with dependencies (Duende IdentityServer, MediatR) that may need paid licences. Take single patterns from it.

**Are the Clean Architecture templates free for commercial use?**
The template code is MIT. The packages they pin may not be free for you (MediatR and AutoMapper changed to commercial licences in 2025), so check each package's licence.

**PocketBase is archived. Should I still use it?**
It was archived on GitHub on 2026-10-26 and its README says the repo moved. Check the new home and its release activity before starting a project on it.

**Which BaaS can I copy code from?**
Supabase (Apache-2.0), `supabase/auth` (MIT), Appwrite (BSD-3), Nakama (Apache-2.0) and Hono (MIT), with notices.

**Which Discord bot repo should I copy structure from?**
Node: Skyra (Apache-2.0) on Sapphire. Python: python-discord/bot (MIT). C#: the `samples/` in Discord.Net or DSharpPlus. Red-DiscordBot is GPL-3.0, so read only.

**Gateway bot or HTTP interactions endpoint?**
Interaction-only bots (slash commands, buttons, modals) can run as an HTTP endpoint on serverless hosting, like `cloudflare-sample-app`. Anything that must react to messages, joins or voice needs a gateway connection and a long-running process.

**How do I check a repo is still alive before recommending it?**
Run `repo_health.py` above. It flags moves, archives, missing licences, copyleft and repos with no push for a year.

**What is the best big C# server to read?**
Jellyfin, but it is GPL-2.0, so read only.

**Which repo helps with a game backend beyond Roblox?**
Nakama (Apache-2.0) for accounts, matchmaking, leaderboards and realtime. See also [[Game Backends beyond Roblox]].

## Unverified / changes fast

- PocketBase's new home (`ganigeorgiev.com/pocketbase/pocketbase`) is taken from the archived README; the URL returned 404 to an automated fetch on 2026-11-28. **Unverified.**
- Commercial terms for MediatR, AutoMapper and Duende IdentityServer (free tiers, revenue limits) change; check each vendor site before shipping.
- Package versions (eShop on SDK 11.0.100 and Aspire 17; Jason Taylor on Aspire 13.6.5, MediatR 15.0.0, AutoMapper 17.0.0) are from the files on 2026-11-28.
- That Jason Taylor's template includes pipeline behaviours for validation, logging and performance is based on the template's long-standing design, not re-read file by file on 2026-11-28.
- Keygen's FCL two-year conversion and non-compete clause are summarised from the licence name and header; read `LICENSE.md` for exact wording.
- Star counts and dates change daily.
- `unkeyed/unkey` (API keys and rate limiting) returned 404 to an anonymous request on 2026-12-01; it may have moved or gone private. **Unverified** — not listed.
- That discordjs.guide's redirect to `/legacy` means a new guide is coming is an inference from the redirect only.
- Discord bot library versions (discord.js 14.28.1, Sapphire 5.5.1, discord.py 2.7.1, Discord.Net 3.20.2, DSharpPlus 5.0.0) are from the package registries on 2026-12-01.
- Whether a Red cog you write must be GPL depends on how it links to Red; not settled here — ask a lawyer before selling one.

## Sources

- GitHub REST API metadata (licence, language, stars, last push, archive flag) for each repo — 2026-11-28.
- GitHub `commits.atom` feeds for `supabase/auth`, `honojs/hono`, `getlago/lago-api`, `jellyfin/jellyfin-plugin-template` — 2026-11-28.
- Raw `LICENSE` files: Meilisearch, Keygen (`LICENSE.md`), AspNetCore.Docs.Samples (`LICENSE-CODE`), supabase/auth, lago-api, Hono, Jellyfin plugin template — 2026-11-28.
- Raw `Directory.Packages.props` and `global.json` from eShop, ardalis and Jason Taylor templates; `src/Application/Application.csproj` from Jason Taylor — 2026-11-28.
- PocketBase `README.md` (moved notice) — 2026-11-28.
- GitHub tree pages for each folder named above — 2026-11-28.

Added 2026-12-01:
- GitHub REST API metadata for the Discord repos, better-auth, trigger.dev and medusa; repo tree pages for the folders named; `LICENSE` files for medusa (MIT + EE exception), better-auth (MIT).
- npm registry (discord.js, @sapphire/framework, @discordjs/core, better-auth, @trigger.dev/sdk, @medusajs/medusa, discord-interactions), PyPI (discord.py), NuGet (Discord.Net, DSharpPlus) — latest versions, 2026-12-01.
- discord.js 14.28.1 package source, `src/structures/interfaces/InteractionResponses.js` — `ephemeral` option emits a deprecation in favour of `MessageFlags.Ephemeral`.
- https://docs.discord.com/developers/intro — Discord developer docs (discord.com/developers/docs now redirects here), 2026-12-01.
- https://sapphirejs.dev, https://discordpy.readthedocs.io/en/stable/, https://discordjs.guide (redirects to `/legacy`) — 2026-12-01.

## Related

- [[Reference Repos - Websites and Web Apps]] · [[Reference Repos - Developer Tools, Editors and AI Apps]]
- [[Backend & Data MOC]] · [[Choosing a Backend as a Solo Dev]] · [[Deploying Backends Docker PaaS and VPS]]
- [[Template - ASP.NET Core API]] · [[Template - .NET Solution Conventions]] · [[SOLID and Clean Code in CSharp]] · [[Unit Testing in .NET]]
- [[Node and TypeScript APIs with Hono and Fastify]] · [[API Styles and Realtime]] · [[Background Jobs and Queues]] · [[Webhooks Receiving and Sending Reliably]]
- [[Licence Server and Activation Backend]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]
- [[Search and Analytics at Scale]] · [[Game Backends beyond Roblox]] · [[Admin Back-Office]]
- [[Discord Bots Build Guide]] · [[Discord Bot Architecture and Scaling]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Reference Repos - Complete Discord Bots]] — complete bots (YAGPDB, Zeppelin, RoboDanny, modmail, tickets) and non-JS/Python Discord libraries · [[Reference Repos - SaaS Starters and Boilerplates]]
