---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, moc]
source: claude-chat
cssclasses: [sec-architecture]
type: moc
summary: "Map of the Software Architecture section: 31 notes on structuring C#/.NET 10 desktop apps, tools, web apps, bots and games (plus TypeScript, Python, Rust, Luau and GDScript) so they stay easy to change, with a start-here order, build paths per app type and known gaps."
use-when: ["starting any new app, tool, website or game and deciding its structure", "finding the right architecture note before asking an AI assistant to build something", "a codebase feels fragile, slow to change or hard to test", "opening an app to plugins, scripts or other developers"]
stack: [csharp, dotnet, wpf, winui, typescript, python, rust, luau, gdscript]
level: intermediate
---

# Software Architecture MOC

> [!summary] TL;DR
> - This section is about **design**: how code is split, who owns what, and how changes flow. Frameworks, packaging and shipping live in [[Desktop App Engineering MOC]]; DI wiring and MVVM basics in [[MVVM and Dependency Injection]], with the design rules for composition roots in [[Composition Roots and Dependency Injection Design]].
> - **Default structure:** Core (pure rules, owns its interfaces) + Windows adapters + App shell, feature folders inside, plain use-case classes, no MediatR ([[Architecture Styles for Small Apps]]).
> - **Baseline (2026-11-28):** .NET 10 LTS with C# 14 is the default. .NET 11 (STS) shipped 2026-11-10 with C# 15 `union` and `closed` types; notes mention them where they help but treat them as optional. .NET 8 and 9 left support the same day.
> - Every code block says "Not run — check before use." unless it says exactly what was run and when. Unverified facts are listed per note under **Unverified / changes fast**.
> - **2026-12-01:** four new notes fill listed gaps: [[Background Scheduling and Timers in Client Apps]], [[Local Data Migration and Versioned Formats]], [[Authorization Architecture - Roles, Permissions and Policies]] and [[Pipelines and Middleware Architecture]].
> - **2026-12-01 (second batch):** four more: [[Long-Running Workflows, Sagas and Durable Execution]] (the listed sagas gap), [[In-App Search Architecture - Indexing, Ranking and Freshness]], [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]] and [[Data Access Design - Persistence Ports, Transactions and Read Models]].
> - **2026-12-01:** all 23 earlier notes gained a "What great looks like" checklist, a copy-paste **"Telling an AI agent"** block for `AGENTS.md`/`CLAUDE.md`, a "Common AI mistakes" table, and TypeScript, Python, Luau or GDScript code next to the C#.
> - Since 2026-11-28 every note has a **Worked example** (before/after on varied example apps: Windows tray tools such as an audio switcher, focus timer, screenshot and clipboard tool; security-sensitive apps such as a 2FA authenticator, file encryptor and encrypted notes; Roblox games; plus notes apps, Discord bots, web checkout, SaaS, mobile and CLI cases), an **FAQ** and **Real-world references** pointing into the [[Reference Library MOC]].

## Use this note when

- You (or an AI assistant) are about to build something and need the structural decisions first.
- You want the shortest reading path for a specific kind of app.
- **Read instead:** [[App Building Hub]] for the whole build process, [[App Development MOC]] for general app building, [[Security Apps MOC]] for security-specific architecture, [[Game Engines & Gamedev MOC]] for engine specifics, [[Testing & Quality MOC]] for test strategy.

## Start here

1. [[Architecture Styles for Small Apps]] — pick the structure.
2. [[SOLID and Clean Code in CSharp]] — class-level habits that keep it clean.
3. [[Domain Modelling for Apps]] — what goes inside the core.
4. [[Error Handling Result Types and Resilience]] — one consistent failure strategy.
5. [[Concurrency Models - .NET, TypeScript, Python and Luau]] — avoid freezes and races.
6. [[Architecture Decision Records]] — write ADR-0001 for the choices above.

## All notes

**Foundations**
- [[Architecture Styles for Small Apps]] — layered vs clean vs hexagonal vs vertical slice; the Core + Adapters + App default; use cases without MediatR; folder layouts per product type (Next.js SaaS, Vite SPA/extension, Expo mobile, Discord bot in TS and Python, CLI, .NET, Tauri, Roblox), a "where does new code go" table, a Python CLI worked example. *(expanded 2026-12-01)*
- [[SOLID and Clean Code in CSharp]] — each SOLID rule as smell → fix → test impact, a god-class refactor, value objects, and when SOLID hurts; a Unity weapon LSP/ISP worked example, SOLID in TypeScript/Python/Luau, `Pick<>` least privilege and pytest contract tests. *(expanded 2026-12-01)*
- [[Design Patterns That Matter in Apps]] — Strategy, Observer, Command, Factory, Adapter, Decorator, State, Null Object with C# built-in alternatives, TS/Luau versions; a Python Discord moderation worked example (Strategy + Decorator + Null Object), an idiom table for TS/Python/GDScript, higher-order decorators. *(expanded 2026-12-01)*
- [[Domain Modelling for Apps]] — entities, value objects, aggregates, typed IDs, illegal states unrepresentable, DTO/domain/view-model split, game data models; a Python dataclass inventory aggregate, typed Luau definitions vs instances. *(expanded 2026-12-01)*
- [[Modularity and Dependency Management]] — boundaries, architecture tests, package vetting with licence drift, CPM, lock files, NuGet Audit; boundary enforcement in TypeScript (dependency-cruiser, ESLint), Python (import-linter), Luau (CI script), Unity asmdefs and Godot; Discord bot split worked example. *(expanded 2026-12-01)*
- [[Composition Roots and Dependency Injection Design]] — one root per process split into feature modules, desktop lifetimes, scopes per window/document, keyed services, ValidateOnBuild/ValidateScopes, plugin containers, WinUI 3 host, CI composition test; container-free roots in TypeScript (`buildApp(deps)`, per-request scope) and Python (`AsyncExitStack`). *(expanded 2026-12-01)*

**Runtime design**
- [[State Machines for Apps and Games]] — hand-written tables with a driver, Stateless 5.x, pushdown game-state stacks, C# 15 closed hierarchies, TS and Luau machines; a tested Python Discord lobby machine with versioned persistence and restart rules, a GDScript enemy brain. *(expanded 2026-12-01)*
- [[Event-Driven Design Inside an App]] — commands vs events, a typed bus, messenger, channels, Rx, an event log; production TypeScript and Python asyncio buses, a smoke-tested SQLite outbox, event versioning, Discord bot worked example. *(expanded 2026-12-01)*
- [[App State Management and Unidirectional Data Flow]] — state ownership, a small store with reducers/selectors/effects for MVVM; a dependency-free TS store with `useSyncExternalStore`, server vs client state (TanStack Query, URL state), a Python bot state owner, versioned Roblox replica patches. *(expanded 2026-12-01)*
- [[Undo Redo and Command History]] — commands vs snapshots vs patches, a hardened UndoManager with transactions and save points, OS side effects, Immer history with merging and save point, Godot `UndoRedo`, a Hypothesis property test, ChangeHistoryService. *(expanded 2026-12-01)*
- [[Concurrency Models - .NET, TypeScript, Python and Luau]] — async pitfalls, CPU offload, PeriodicTimer loops, bounded channel pipelines, IAsyncEnumerable, channel actors; a cross-language table plus TypeScript (`mapLimit`, `KeyedQueue`, workers), Python (`TaskGroup`, `Semaphore`, bounded queues) and Luau per-player queues; settling races in storage. *(expanded 2026-12-01)*
- [[Error Handling Result Types and Resilience]] — failure taxonomy, global handlers, `Result<T>`, C# 15 unions, Polly v8, HTTP resilience defaults; TypeScript `AppError`/retry/problem+json boundary, Python exception hierarchy + retry decorator + CLI exit codes, Luau Result module and remote boundaries. *(expanded 2026-12-01)*
- [[Configuration and Feature Flags]] — config layering, validated options, user settings migration, FeatureManagement 4.x, signed remote flags; Zod env module, Python precedence loader, per-guild/tenant settings, sticky percentage rollouts (TS + Luau), a flag registry with a CI expiry check. *(expanded 2026-12-01)*
- [[Game Architecture - Loop, Systems and ECS]] — fixed-step loop and update order, components vs ECS, simulation vs presentation; full Godot 4, Unity 6 and Roblox project layouts with code, a Godot roguelite worked example, agent rules for game repos. *(expanded 2026-12-01)*
- [[Caching Architecture for Desktop Apps]] — what to cache, invalidation strategies, HybridCache vs IMemoryCache vs disk, a two-level thumbnail cache, ETag + last-known-good, what never to cache; a TypeScript TTL-LRU with single-flight and cross-shard invalidation, a tested Python async TTL cache, engine notes. *(expanded 2026-12-01)*
- [[Observability Design for Desktop Apps]] — shared log schema, event ID ranges with `[LoggerMessage]`, RunId and W3C trace context across processes, verbose switch, diagnostics bundle; the same schema in Node (pino + AsyncLocalStorage) and Python (JSON formatter + contextvars). *(expanded 2026-12-01)*
- [[Background Scheduling and Timers in Client Apps]] — one scheduler for all timers, monotonic vs wall clocks, missed-run policies (skip, run once, run if within), sleep/resume and battery awareness, persisted next-due times, jitter and single-flight; C# `TimeProvider` scheduler, Electron, `chrome.alarms`, asyncio and Luau versions; tray backup tool and Roblox timed-event worked examples. *(new 2026-12-01)*
- [[Pipelines and Middleware Architecture]] — onion middleware vs pipes-and-filters, middleware ordering rules, bounded channels and backpressure, per-item error policies, cancellation and progress; C# command pipeline and `Channel` export pipeline, TS `compose` and Node streams, Python `TaskGroup` indexer, Luau remote guards; Discord bot and screenshot-export worked examples. *(new 2026-12-01)*
- [[In-App Search Architecture - Indexing, Ranking and Freshness]] — search as a rebuildable read model: index queue in the write transaction, schema version + high-water mark, safe query parsing (never raw text into FTS5 `MATCH`), one ranking function with recency/frecency and golden-query tests, permission and deletion filters in the query; SQLite FTS5 (C#), MiniSearch in an MV3 extension, Python FTS5 CLI and a Luau codex search; clipboard-manager and Discord autocomplete worked examples. *(new 2026-12-01)*
- [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]] — the five validation layers (boundary shape, domain invariants, contextual rules, UI copy, DB constraints), parsing into proof-carrying types, one shared schema, a `{path, code, message}` error shape with problem+json, trust boundaries per app type; Zod 4 + Hono + React Hook Form, .NET 10 value objects and parser, Pydantic 2 for Discord options and `custom_id`s, Luau RemoteEvent parsers; habit-tracker and Roblox tycoon worked examples. *(new 2026-12-01)*

**Processes and data across boundaries**
- [[Multi-Process Desktop Architecture]] — UI, one-shot elevated verbs, resident helper, service, updater and worker roles; IPC per pair; "every elevated verb is a privilege grant"; lifecycle, supervisor, degraded mode; Electron main/preload/renderer with typed verbs, a Node supervisor and Python worker handshake, a Discord bot split into bot/worker/dashboard. *(expanded 2026-12-01)*
- [[Sync and Conflict Resolution as Architecture]] — strategy per data type, HLC and version vectors, per-field LWW and three-way merge, OT vs CRDTs, add-wins sets, tombstones and GC horizons; TypeScript HLC and LWW merge, fractional indexing, SQL compare-and-set, Hypothesis merge-law tests, an offline kanban worked example. *(expanded 2026-12-01)*
- [[Local Data Migration and Versioned Formats]] — version stamps for SQLite (`user_version`), JSON, IndexedDB, saves and Roblox profiles; append-only migration chains on raw shapes, backup-before-migrate, atomic writes, tolerant readers, too-new detection and golden-file tests; clipboard-manager SQLite and Godot save worked examples. *(new 2026-12-01)*
- [[Authorization Architecture - Roles, Permissions and Policies]] — one policy layer (`can(actor, action, resource)`), RBAC vs ABAC vs ReBAC, permissions not roles, IDOR and resource checks, query-level list filtering, permission-matrix tests, OpenFGA/Cedar/Casbin; ASP.NET Core, TypeScript, discord.py and Roblox code; team-notes SaaS and Roblox admin worked examples. *(new 2026-12-01)*
- [[Long-Running Workflows, Sagas and Durable Execution]] — workflow state as a table (`next_run_at` timers, leases, step history), orchestration vs choreography, sagas with compensation and a pivot step, idempotency keys per run + step, versioning in-flight workflows, Temporal/DBOS/Inngest/Restate/Hatchet vs hand-rolled; C# runner, TypeScript step-memo trial workflow, Python journaled saga, Luau cross-key Roblox trade; Stripe-to-workspace and resumable desktop migration worked examples. *(new 2026-12-01)*
- [[Data Access Design - Persistence Ports, Transactions and Read Models]] — ports shaped per use case (no generic repositories), one transaction per use case, outbox instead of network calls in transactions, optimistic concurrency tokens and conditional updates, query objects/projections for screens, N+1 detection, EF Core 10 vs Dapper vs Drizzle vs Kysely vs Prisma vs SQLAlchemy 2 vs sqlc; Drizzle Discord-bot purchase, SQLAlchemy `lazy="raise"`, Luau DataStore gateway; task-board SaaS and budgeting-app worked examples. *(new 2026-12-01)*

**Extending and exposing**
- [[Plugin and Extension Architectures]] — how VS Code, Obsidian, Raycast, Figma, Stream Deck and OBS do it; AssemblyLoadContext hosts; MoonSharp and Jint sandboxes; out-of-process JSON-RPC; a TypeScript capability-scoped plugin host, Python entry-point plugins, internal feature registries per product type. *(expanded 2026-12-01)*
- [[Designing APIs and SDKs]] — .NET library conventions, binary breaks, package validation, deprecation, problem+json and idempotency, CLIs with System.CommandLine 2.0; npm `exports` and Python `__all__` public surfaces. *(expanded 2026-12-01)*

**Changing safely**
- [[Refactoring Legacy Code Safely]] — characterization tests (C#, Vitest, pytest golden files), seams, sprout/wrap, Mikado, strangler fig, shadow runs; seven refactoring recipes (extract rules, union states, globals to objects, type switch to registry, composition over inheritance, expand-contract, callbacks to async) and AI refactor prompts. *(expanded 2026-12-01)*
- [[Architecture Decision Records]] — when and how, template, Y-statements, worked ADRs (desktop, Roblox, Expo storage, Godot saves), fitness functions, a banned-dependency check and an ADR folder linter, agent instruction block. *(expanded 2026-12-01)*
- [[Architecture Anti-Patterns Checklist]] — tickable symptoms → fixes across structure, data, async, errors, UI, config, games, TypeScript/web, Python, Discord bots, mobile and AI-generated code; a smell-scan script, an agent self-review block, a ten-minute review. *(expanded 2026-12-01)*

## If you are building X, read A → B → C

| Building | Path |
|---|---|
| **Windows tray utility (audio switcher, screenshot tool, focus timer, game companion)** | [[Architecture Styles for Small Apps]] → [[Composition Roots and Dependency Injection Design]] (keyed providers) → [[Design Patterns That Matter in Apps]] (Strategy + Adapter over OS and vendor APIs) → [[Concurrency Models - .NET, TypeScript, Python and Luau]] (polling loops) → [[State Machines for Apps and Games]] → [[Configuration and Feature Flags]] (per-app kill switches) → [[Multi-Process Desktop Architecture]] (if anything needs admin) → [[Observability Design for Desktop Apps]] → then [[Desktop App Engineering MOC]] · also [[Background Scheduling and Timers in Client Apps]] (polls, update checks, sleep/resume) |
| **App that holds secrets (2FA authenticator, file encryptor, encrypted notes)** | [[Architecture Styles for Small Apps]] (crypto behind ports) → [[Modularity and Dependency Management]] (one crypto boundary) → [[Domain Modelling for Apps]] → [[Error Handling Result Types and Resilience]] → [[State Machines for Apps and Games]] (lock/unlock) → [[Plugin and Extension Architectures]] (why no in-process plugins) → [[Sync and Conflict Resolution as Architecture]] (E2EE merge, keep both) → [[Architecture Decision Records]] → then [[Local Data Storage and Encryption]] and [[Security Apps MOC]] |
| **App with an elevated helper, service or worker** | [[Multi-Process Desktop Architecture]] → [[IPC and Background Workers]] → [[Composition Roots and Dependency Injection Design]] (one root per process) → [[Observability Design for Desktop Apps]] (correlation across processes) |
| **Syncing data between devices** | [[Domain Modelling for Apps]] (IDs) → [[Sync and Conflict Resolution as Architecture]] → [[Offline-first and Sync]] → [[Caching Architecture for Desktop Apps]] (read-only data) |
| **Editor-style tool (profile, level or macro editor)** | [[Domain Modelling for Apps]] → [[Undo Redo and Command History]] → [[App State Management and Unidirectional Data Flow]] → [[Event-Driven Design Inside an App]] |
| **App others extend (plugins, scripts, automation API)** | [[Plugin and Extension Architectures]] → [[Designing APIs and SDKs]] → [[Modularity and Dependency Management]] |
| **Game (Unity, Godot, MonoGame)** | [[Game Architecture - Loop, Systems and ECS]] → [[State Machines for Apps and Games]] → [[Domain Modelling for Apps]] (save data) → then [[Game Programming Patterns]] |
| **Roblox game** | [[Game Architecture - Loop, Systems and ECS]] (services/controllers) → [[Domain Modelling for Apps]] (item defs vs player data) → [[App State Management and Unidirectional Data Flow]] (replication) → [[State Machines for Apps and Games]] (rounds) → then [[Client-Server Architecture and Remote Security]] · also [[Authorization Architecture - Roles, Permissions and Policies]] (admin and ownership checks) → [[Local Data Migration and Versioned Formats]] (profile versions) |
| **Web app / Tauri / Electron front end** | [[Architecture Styles for Small Apps]] (Tauri layout) → [[App State Management and Unidirectional Data Flow]] → [[Error Handling Result Types and Resilience]] (TS results) → [[Designing APIs and SDKs]] (HTTP API rules) |
| **Backend API for licences or sync** | [[Designing APIs and SDKs]] → [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]] → [[Data Access Design - Persistence Ports, Transactions and Read Models]] → [[Error Handling Result Types and Resilience]] → [[Concurrency Models - .NET, TypeScript, Python and Luau]] → [[Long-Running Workflows, Sagas and Durable Execution]] (purchase → licence → email) → then [[Backend & Data MOC]] |
| **The app feels fragile** | [[Architecture Anti-Patterns Checklist]] → [[Refactoring Legacy Code Safely]] → [[State Machines for Apps and Games]] |
| **Flaky network, sync or hangs** | [[Concurrency Models - .NET, TypeScript, Python and Luau]] → [[Error Handling Result Types and Resilience]] → [[State Machines for Apps and Games]] |
| **Discord bot (TypeScript or Python)** | [[Architecture Styles for Small Apps]] (bot layout) → [[Modularity and Dependency Management]] (feature split worked example) → [[Composition Roots and Dependency Injection Design]] (`buildApp` / `main()`) → [[Event-Driven Design Inside an App]] (outbox for announcements) → [[Concurrency Models - .NET, TypeScript, Python and Luau]] (per-user serialization, no blocking calls) → [[Error Handling Result Types and Resilience]] (always answer the interaction) → then [[Discord Bot Architecture and Scaling]] · also [[Pipelines and Middleware Architecture]] (command middleware) → [[Authorization Architecture - Roles, Permissions and Policies]] |
| **CLI tool** | [[Architecture Styles for Small Apps]] (Python CLI worked example) → [[Configuration and Feature Flags]] (flag > env > file > default) → [[Error Handling Result Types and Resilience]] (exit codes) → [[Designing APIs and SDKs]] (`--json` output as an API) → then [[CLI Tools Build Guide]] · also [[Pipelines and Middleware Architecture]] (staged import/export) |
| **Mobile app (Expo / Flutter)** | [[Architecture Styles for Small Apps]] (mobile layout) → [[App State Management and Unidirectional Data Flow]] (server vs client state) → [[Architecture Decision Records]] (local storage ADR example) → [[Configuration and Feature Flags]] (remote config) → then [[Offline-first and Sync]] |
| **Godot or Unity game** | [[Game Architecture - Loop, Systems and ECS]] (engine layouts) → [[Modularity and Dependency Management]] (asmdefs, logic out of nodes) → [[Undo Redo and Command History]] (in-game editors) → [[Domain Modelling for Apps]] (definitions vs saves) → then [[Game Programming Patterns]] |
| **SaaS or web app with teams, roles or sharing** | [[Authorization Architecture - Roles, Permissions and Policies]] → [[Multi-Tenant and Team Accounts]] → [[Pipelines and Middleware Architecture]] (where checks sit) → [[Error Handling Result Types and Resilience]] |
| **App that stores data on users' devices (settings, SQLite, saves)** | [[Domain Modelling for Apps]] → [[Local Data Migration and Versioned Formats]] → [[Local Data Storage and Encryption]] → [[Background Scheduling and Timers in Client Apps]] (backups, persisted job state) |
| **Checkout, trades, onboarding drips or any multi-step process across systems** | [[Long-Running Workflows, Sagas and Durable Execution]] → [[Data Access Design - Persistence Ports, Transactions and Read Models]] (outbox, one transaction) → [[Error Handling Result Types and Resilience]] (retry classification) → then [[Background Jobs and Queues]] and [[Webhooks Receiving and Sending Reliably]] |
| **App with a search box or command palette (notes, clipboard, files, extension, bot autocomplete)** | [[In-App Search Architecture - Indexing, Ranking and Freshness]] → [[Concurrency Models - .NET, TypeScript, Python and Luau]] (cancel stale queries) → [[Local Data Migration and Versioned Formats]] (index schema versions) → then [[Search UX - Search Boxes, Results and Filters]] |
| **Anything that accepts input (APIs, files, IPC, bots, RemoteEvents)** | [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]] → [[Domain Modelling for Apps]] → [[Authorization Architecture - Roles, Permissions and Policies]] → [[Error Handling Result Types and Resilience]] |
| **Starting any new app** | [[Architecture Styles for Small Apps]] → [[Modularity and Dependency Management]] → [[Configuration and Feature Flags]] → write ADR-0001 ([[Architecture Decision Records]]) |

## Quick reference: default decisions

| Question | Default | Note |
|---|---|---|
| Project layout | Core + Windows + App, feature folders | [[Architecture Styles for Small Apps]] |
| Use cases | Plain sealed classes with `HandleAsync` | [[Architecture Styles for Small Apps]] |
| Expected failures | `Result<T>` with stable codes | [[Error Handling Result Types and Resilience]] |
| HTTP resilience | One `AddStandardResilienceHandler`, unsafe methods not retried | [[Error Handling Result Types and Resilience]] |
| Background loops | `BackgroundService` + `PeriodicTimer` | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Streams of work | Bounded `Channel<T>` with explicit `FullMode` | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Modes with rules | Explicit state machine | [[State Machines for Apps and Games]] |
| App-wide facts | Typed event bus; commands stay direct calls | [[Event-Driven Design Inside an App]] |
| Shared state | One owner; store only if many writers | [[App State Management and Unidirectional Data Flow]] |
| Config | Typed, validated options; signed remote flags | [[Configuration and Feature Flags]] |
| Packages | CPM + lock files + NuGet Audit `all` | [[Modularity and Dependency Management]] |
| Big decisions | ADR in `docs/adr/` | [[Architecture Decision Records]] |
| DI wiring | One root per process, `AddXxxFeature()` modules, validation on in Debug + CI | [[Composition Roots and Dependency Injection Design]] |
| Per-window/document state | Scoped services in a scope you create and dispose | [[Composition Roots and Dependency Injection Design]] |
| Caching | Explicit or ETag invalidation + TTL backstop + size cap; `HybridCache` for async DTOs | [[Caching Architecture for Desktop Apps]] |
| Admin rights | One-shot elevated verbs with enum arguments; UI stays `asInvoker` | [[Multi-Process Desktop Architecture]] |
| Logging | CLEF per process role, event ID ranges, `RunId` + `traceparent` | [[Observability Design for Desktop Apps]] |
| Sync conflicts | Strategy per data type; HLC per-field LWW; tombstones with a GC horizon | [[Sync and Conflict Resolution as Architecture]] |
| Timers and schedules | One scheduler; explicit missed-run policy; persisted next-due for calendar jobs | [[Background Scheduling and Timers in Client Apps]] |
| Persisted data changes | Version stamp + append-only migration chain + backup + golden files | [[Local Data Migration and Versioned Formats]] |
| Who may do what | One policy layer, permissions not roles, resource checks, query filters | [[Authorization Architecture - Roles, Permissions and Policies]] |
| Cross-cutting request steps / batch processing | Ordered middleware; bounded staged pipelines | [[Pipelines and Middleware Architecture]] |
| Multi-step processes across systems | Workflow row + step memo + compensations + idempotency keys; engine only when waits/types multiply | [[Long-Running Workflows, Sagas and Durable Execution]] |
| Search | Rebuildable index (FTS5 / MiniSearch) fed by a queue; parsed queries; one ranking function | [[In-App Search Architecture - Indexing, Ranking and Freshness]] |
| Input checking | Parse at each trust boundary into typed values; invariants in domain types; DB constraints as the net | [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]] |
| Data access | Ports per use case, one transaction per use case, projections for reads, concurrency tokens | [[Data Access Design - Persistence Ports, Transactions and Read Models]] |

## Worked examples by app type

| App type | Where the worked example is |
|---|---|
| Windows tray tools (audio switcher, focus timer, screenshot, clipboard history) | [[Architecture Anti-Patterns Checklist]] (scoring a focus-timer review), [[Caching Architecture for Desktop Apps]] (PID-keyed process cache), [[Configuration and Feature Flags]] (per-app kill switch in a clipboard tool), [[Designing APIs and SDKs]] (focus-timer automation API), [[Domain Modelling for Apps]] (multi-device audio profile model), [[Observability Design for Desktop Apps]] (solving a ticket from a bundle), [[Error Handling Result Types and Resilience]] (licence refresh with grace), [[Plugin and Extension Architectures]] (vetting a clipboard-tool plugin) |
| Security-sensitive apps (2FA authenticator, file encryptor, encrypted notes or journal) | [[Architecture Styles for Small Apps]] (ports for crypto), [[Modularity and Dependency Management]] (crypto boundary test), [[Composition Roots and Dependency Injection Design]] (DI scope per unlocked notebook), [[State Machines for Apps and Games]] (lock/unlock race), [[Sync and Conflict Resolution as Architecture]] (E2EE note merge), [[Undo Redo and Command History]] (secret-aware undo), [[App State Management and Unidirectional Data Flow]] (one owner for "locked"), [[Architecture Decision Records]] (SQLCipher storage ADR) |
| Notes and productivity apps | [[Design Patterns That Matter in Apps]] (export Strategy + Decorator), [[Concurrency Models - .NET, TypeScript, Python and Luau]] (search-as-you-type), [[Multi-Process Desktop Architecture]] (web-clipper native messaging host) |
| Discord bots | [[SOLID and Clean Code in CSharp]] (ISP/LSP in a moderation bot), [[Concurrency Models - .NET, TypeScript, Python and Luau]] (music-queue actor), [[Error Handling Result Types and Resilience]] (bot errors) |
| Roblox games | [[Architecture Decision Records]] (superseding with ProfileStore), [[Event-Driven Design Inside an App]] (typed signal), [[Game Architecture - Loop, Systems and ECS]] (tower defence system), [[Plugin and Extension Architectures]] (admin commands), [[Refactoring Legacy Code Safely]] (splitting a live server script), plus a Roblox half in most other notes |
| Web, SaaS, mobile, bots, CLIs | Checkout state machine in [[State Machines for Apps and Games]], SaaS subscription model in [[Domain Modelling for Apps]], SaaS dashboard caching in [[Caching Architecture for Desktop Apps]], mobile remote config in [[Configuration and Feature Flags]], mobile habit-tracker merge in [[Sync and Conflict Resolution as Architecture]], Discord bot errors in [[Error Handling Result Types and Resilience]], CLI downloads in [[Concurrency Models - .NET, TypeScript, Python and Luau]] |

## Reference Library pointers

- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — VS Code, Obsidian, Figma, Linear, Zed, 1Password, Bitwarden: real architectures behind most notes here.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Shopify's modular monolith, Stripe's versioning and idempotency, Notion's data model.
- [[Architecture Case Studies - Games and Roblox]] — Overwatch ECS, Factorio lockstep, Roblox streaming and the 2021 outage.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — LRU, backoff, circuit breakers, clocks, CRDTs, undo trees.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] · [[Postmortems - Supply Chain and Update Failures]] · [[Postmortems - Security Breaches in Password Managers and Auth]] — what the anti-patterns cost in real incidents.
- [[Reading List - Books for App and Game Developers]] — Ousterhout, Fowler, Feathers, Seemann, Cleary, Kleppmann.
- [[Reference Repos - Windows Desktop Apps]] · [[Reference Repos - Roblox and Luau]] · [[Reference Repos - Security and Password Apps]] · [[Reference Repos - Backends and APIs]] — code to study.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 9457, RFC 9111, W3C Trace Context, semver.

## Remaining gaps

- **Caching, multi-process and observability notes** have facts marked **unverified** that came from knowledge rather than pages fetched on 2026-11-28 (for example `HybridCacheEntryFlags` names, Job Object assignment of elevated children, Serilog's automatic `TraceId` capture). Each is listed in its note.
- **System.CommandLine 3.0** (published 2026-11-10) breaking changes from 2.x are not yet described in [[Designing APIs and SDKs]].
- **Stateless** overloads were confirmed from the `dev` branch source, not a release changelog; the meaning of Roblox's `Enum.FinishRecordingOperation.Append` has no official description.
- **CRDT library options for .NET** (bindings to Yjs/`yrs`, Automerge) are not evaluated; [[Sync and Conflict Resolution as Architecture]] only names the mainstream libraries.
- Package versions re-checked on NuGet 2026-11-28: Microsoft.FeatureManagement 4.8.0, Polly.Core 8.9.1, Microsoft.Extensions.Http.Resilience 11.0.1, Stateless 5.21.0, CommunityToolkit.Mvvm 8.4.2, Scrutor 7.0.0, NetArchTest.Rules 1.3.2, TngTech.ArchUnitNET 0.13.5, System.CommandLine 3.0.0. API details beyond version numbers were not re-checked.
- Unity and Godot now have layouts and one Godot worked example (2026-12-01); a full Unity worked example is still missing.
- Most code added 2026-12-01 is **Not run**; Python syntax was checked (37 blocks parse) and three samples were run: the SQLite outbox, the Python async TTL cache and the Discord lobby state machine.
- The two "possible future notes" from 2026-11-28 now exist: [[Background Scheduling and Timers in Client Apps]] and [[Local Data Migration and Versioned Formats]] (2026-12-01). Their code is **Not run**.
- ~~Workflow engine / sagas~~: filled 2026-12-01 by [[Long-Running Workflows, Sagas and Durable Execution]] (engine feature status from secondary sources, **unverified**). Also added the same day: [[In-App Search Architecture - Indexing, Ranking and Freshness]], [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]] and [[Data Access Design - Persistence Ports, Transactions and Read Models]]; all four have **Not run** code.
- Still open: a **multi-user/offline authorization** story for local-first apps (permissions enforced on synced data), a **real-time collaboration and presence** architecture note (cursors, live sessions) beyond [[Sync and Conflict Resolution as Architecture]], and an **event sourcing** note for when an append-only log is the source of truth.

## Related

- [[Desktop App Engineering MOC]] · [[App Development MOC]] · [[Security Apps MOC]]
- [[Game Engines & Gamedev MOC]] · [[Testing & Quality MOC]] · [[Backend & Data MOC]]
- [[Languages & Tooling MOC]] · [[Roblox Development MOC]]
- [[App Building Hub]] · [[Note Standard - AI Reference Format]]
