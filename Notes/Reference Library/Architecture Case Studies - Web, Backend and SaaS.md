---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [reference-library, architecture, case-study, backend, saas, databases]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "How Shopify, Stripe, GitHub, Basecamp, Discord, Notion, Figma, Cloudflare, Plausible, Tailscale, Supabase and Instagram built and scaled their back ends, from their own engineering posts, with the numbers they published and what a solo SaaS dev should copy."
use-when: ["choosing monolith vs services for a new SaaS", "designing a public API's versioning and retry safety", "deciding when and how to shard a Postgres or MySQL database", "picking a store for analytics events or chat messages", "designing a realtime or coordination server", "finding a citable source for a back-end architecture decision"]
stack: [postgres, mysql, rails, django, elixir, rust, typescript, csharp, dotnet, cloudflare-workers]
level: intermediate
---

# Architecture Case Studies - Web, Backend and SaaS

> [!summary] TL;DR
> - **Start as a monolith and keep it.** Shopify kept a modular monolith instead of microservices; Basecamp calls its single codebase the "Majestic Monolith"; GitHub, Instagram and Discord's API are monoliths too. Add module boundaries before you add services.
> - **Make your public API safe to retry and safe to change.** Stripe pins each account to a dated API version and transforms responses backwards, and uses an `Idempotency-Key` header so a retried charge never charges twice.
> - **Postgres goes a very long way.** Figma ran on one Postgres instance on AWS's biggest box until 2020, then a dozen vertical partitions, and only horizontally sharded its first table in 2023-09. Notion sharded to 480 logical shards on 32 databases in 2021 and says it should have started earlier.
> - **Pick a store that matches the access pattern only when you have the pattern.** Discord moved trillions of messages from 177 Cassandra nodes to 72 ScyllaDB nodes with a Rust "data services" layer; Plausible keeps app data in Postgres and stats in ClickHouse.
> - **Separate control plane from data plane.** Tailscale's coordination server only swaps public keys and policy; traffic goes peer to peer. Cloudflare Workers runs code in V8 isolates (about 5 ms start, about 3 MB) instead of containers.
> - **Lesson for a solo developer:** one ASP.NET Core or Node app, one Postgres, idempotency keys and dated versions on the public API, a changes table for sync, and a written plan for the day one table gets too big.

## Use this note when
- You are planning the back end of a SaaS, licence server, sync server or bot back end and want a real product to compare against.
- You need a published number (latency, node counts, shard counts) or a citable source for an architecture decision record ([[Architecture Decision Records]]).
- You are about to add microservices, sharding, Kafka or a new database and want to see when big companies actually did that.

Read something else when:
- You need the hands-on build: [[ASP.NET Core Minimal API Zero to Deployed]], [[Node and TypeScript APIs with Hono and Fastify]], [[Template - Next.js SaaS App]].
- You need database basics: [[Databases SQL Engines and NoSQL]].
- You are building desktop or security apps: [[Architecture Case Studies - Desktop, Editors and Security Apps]].
- You are building games: [[Architecture Case Studies - Games and Roblox]].

## How an AI should use this note

- **Open it when choosing a backend shape** (monolith vs services, one database vs shards, versioning, idempotency, realtime, analytics storage) for a licence server, sync server or SaaS.
- **Start from the Summary table and the Decision guide,** then read only the one or two cases that match the problem. Each case says what a solo dev should take from it.
- **Scale down on purpose.** Discord, Figma and Instagram solved problems at sizes a solo developer or small team will not reach. Take the principle (shard key choice, idempotency, versioning), not the infrastructure.
- **Check the date of each source.** Engineering posts describe a system at one moment; companies change stacks. Say "as described in their 2023 post", not "Discord uses".
- **Prefer the cross-cutting patterns section for rules** that apply to every case.
- **Cite like this:** "Stripe, idempotency keys (Architecture Case Studies - Web, section 2b, primary source in Sources)".

## Summary table

| Product | Key idea | Lesson for a small team | Source (year) |
|---|---|---|---|
| Shopify | Modular monolith with enforced component boundaries (Packwerk) | Modules with owners inside one app before any services | Shopify Engineering, "Deconstructing the Monolith" (2019) |
| Stripe (versioning) | Accounts pinned to dated versions; version change modules transform responses backwards | Date your API versions; never break a pinned client | Stripe blog, "APIs as infrastructure" (2017) |
| Stripe (idempotency) | `Idempotency-Key` header; retries with exponential backoff and jitter | Every money-moving POST takes an idempotency key | Stripe blog, "Designing robust and predictable APIs with idempotency" (2017) |
| GitHub | Split the `mysql1` cluster by schema domain using linters and a write-cutover | Group tables by domain now; ban cross-domain joins early | GitHub blog, "Partitioning GitHub's relational databases" (2021) |
| Basecamp / HEY | Majestic Monolith; server-rendered HTML with Hotwire | A small team should own one codebase end to end | DHH, "The Majestic Monolith" (2016); hotwired.dev |
| Discord | Cassandra to ScyllaDB; Rust data services with request coalescing | Put a thin service in front of the DB to dedupe hot reads | Discord blog, "How Discord Stores Trillions of Messages" (2023) |
| Notion | Block data model; 480 logical shards on 32 Postgres DBs by workspace ID | Put a tenant ID on every row from day one | Notion blog, "Herding elephants" (2021) |
| Figma (databases) | Vertical partitioning, then horizontal sharding via DBProxy and "colos" | Delay sharding with vertical splits; keep shard key in every query | Figma blog, "How Figma's databases team lived to tell the scale" (2024) |
| Cloudflare Workers | V8 isolates instead of containers: 5 ms start, ~3 MB memory | Edge functions are great for thin, stateless glue | Cloudflare blog, "Cloud Computing without Containers" (2018) |
| Plausible | Elixir/Phoenix app; Postgres for app data, ClickHouse for stats | Keep events out of your OLTP database once they grow | Plausible GitHub README (checked 2026-11) |
| Tailscale | Coordination server swaps keys/policy only; WireGuard mesh; DERP relays | Keep the control plane tiny and the data path direct | Tailscale blog, "How Tailscale works" (2020) |
| Supabase Realtime | Elixir cluster; Broadcast, Presence (CRDT via Phoenix Tracker), Postgres changes via logical replication | Realtime is transport plus presence; conflict resolution is still your job | Supabase blog (2022) and docs |
| Instagram | Django monolith at huge scale; disabled then froze Python GC for ~10% efficiency | Profile the runtime before rewriting the app | Instagram Engineering (2017) |

---

## 1. Shopify - the modular monolith

**What it is.** Shopify's core commerce platform: one of the largest Ruby on Rails applications in existence.

**The problem.** A huge Rails codebase where any code could call any other code. Changes in one area broke others, onboarding was slow, and ownership was unclear.

**What they chose and why** (Kirsten Westeinde, "Deconstructing the Monolith: Designing Software that Maximizes Developer Productivity", Shopify Engineering, 2019):
- They looked at **microservices** and **ruled them out** as the main path because of the complexity of a distributed system.
- They chose a **modular monolith**: all code stays in one codebase and deploys together, but it is split into **components** with defined, enforced boundaries and public interfaces.
- In 2020 they released **Packwerk**, a static analysis gem that checks constant references between packages so boundary violations fail CI ("Enforcing Modularity in Rails Apps with Packwerk", 2020).
- Follow-ups ("Under Deconstruction: The State of Shopify's Monolith" and "A Packwerk Retrospective") say they still stand by the original ideas but almost all of the details changed. Every component now has an owning team, which makes chores like Rails upgrades easy to share out. Packwerk's privacy checks were removed in version 3.0, and static analysis cannot see constants created dynamically at runtime.

**Trade-offs.** Boundaries enforced by tooling are softer than network boundaries; Shopify's own Packwerk post says componentisation was a first step and "we need walls". You still deploy everything together and share one database.

**What a solo dev should take from it.**
- Use **one deployable app with folders or projects per feature module**, each with a public interface. In .NET: one solution, a project per module (`Billing`, `Licensing`, `Sync`), and an architecture test (NetArchTest or ArchUnitNET) that fails the build on forbidden references. In TypeScript: workspaces plus an ESLint boundaries rule.
- This gives you most of the benefit of services (clear ownership, swappable internals) with none of the network failures. See [[Modularity and Dependency Management]] and [[Architecture Styles for Small Apps]].
- Do not create a second deployable until a module has a different scaling, security or release need.

**Sources.** Shopify Engineering, "Deconstructing the Monolith", 2019 (shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity). Shopify Engineering, "Enforcing Modularity in Rails Apps with Packwerk", 2020. Shopify Engineering, "Under Deconstruction: The State of Shopify's Monolith" (shopify.engineering/shopify-monolith). Shopify Engineering, "A Packwerk Retrospective".

---

## 2. Stripe - dated API versions and idempotency keys

**What it is.** Payments infrastructure used through a public REST API by millions of businesses.

### 2a. Versioning

**The problem.** Stripe wants to keep improving its API without ever breaking existing integrations, some of which are years old and never updated.

**What they chose and why** (Brandur Leach, "APIs as infrastructure: future-proofing Stripe with versioning", Stripe blog, 2017-08-05):
- Versions are **named by date** (for example `2017-05-24`), not v1/v2.
- On an account's **first API request it is pinned** to the newest version. All later calls use that version implicitly.
- A `Stripe-Version` header overrides the version per request. Priority is: header, then an OAuth application's version, then the account's pinned version.
- Internally, the code only implements the **latest** API. Each backwards-incompatible change is a **version change module** containing its documentation, a transformation and the resource types it affects. To serve an older version, Stripe applies the modules in reverse date order to transform the response back in time. Changes with side effects are marked so their transformation becomes a no-op.
- At the time of the post Stripe had kept every version since 2011 compatible and made almost a hundred backwards-incompatible upgrades in six years.
- What counts as safe: adding endpoints, adding fields. Unsafe: removing a field, renaming it or changing its type.

### 2b. Idempotency

**The problem.** Networks fail in ways where the client cannot tell if a charge happened. Retrying blindly could charge twice.

**What they chose and why** (Brandur Leach, "Designing robust and predictable APIs with idempotency", Stripe blog, 2017-02-22):
- Mutating `POST` requests accept a client-generated **`Idempotency-Key`** header. The server links the key to the request's result and returns the saved result for any repeat with the same key.
- Clients retry with **exponential backoff** (wait roughly proportional to 2^n) plus **random jitter**, so thousands of clients do not hammer a recovering server at the same moment (the thundering herd).
- If the failed operation was rolled back by an ACID database transaction, retrying it fully is safe; otherwise the server must recover and continue.
- Stripe's current docs describe API versions in the same pinned, dated way (docs.stripe.com/api-versions).

**Trade-offs.** Version change modules add a permanent maintenance cost for each change, which is why Stripe tries to get design right first. Idempotency keys require storing results for some time and handling the "same key, different body" error.

**What a solo dev should take from it.**
- For any API others integrate with (licence server, public SDK, webhook receiver): **date-based versions, a version header, additive changes by default.** See [[Designing APIs and SDKs]] and [[Versioning, Changelogs and Release Notes]].
- **Every endpoint that moves money, issues a licence or sends email takes an idempotency key.** In ASP.NET Core this is a small middleware plus an `IdempotencyRecords` table with a unique index on the key. See [[Payments Backend Deep Dive - Stripe Paddle and Polar]] and [[Webhooks Receiving and Sending Reliably]].
- Your desktop app's HTTP client should retry with backoff and jitter (Polly in .NET). See [[Error Handling Result Types and Resilience]].
- Contract tests keep old versions honest: [[Contract Testing Between App and Your Own API]].

**Sources.** Stripe blog, "APIs as infrastructure: future-proofing Stripe with versioning", 2017-08-05 (stripe.com/blog/api-versioning). Stripe blog, "Designing robust and predictable APIs with idempotency", 2017-02-22 (stripe.com/blog/idempotency). Stripe docs, "API versions" (docs.stripe.com/api-versions), checked 2026-11-28.

---

## 3. GitHub - splitting the `mysql1` monolith database

**What it is.** GitHub.com, a large Ruby on Rails monolith backed by MySQL.

**The problem.** Much of the core data (users, repositories, issues, pull requests) lived in one MySQL cluster, `mysql1`. In 2019 it averaged about **950,000 queries per second** (900,000 on replicas, 50,000 on the primary) and was the main scaling bottleneck.

**What they chose and why** (Thomas Maurer, "Partitioning GitHub's relational databases to handle scale", GitHub blog, 2021-09-27):
- **Schema domains**: tables were grouped into domains such as `gists`, `repositories` and `users`, declared in a `db/schema-domains.yml` file.
- A **query linter** (in development and tests) flags queries that join across domains, with an explicit exemption comment for known exceptions. A **transaction linter** runs in production with heavy sampling to find transactions spanning domains.
- Once a domain was clean, they moved its tables to a new cluster. **Vitess** was used for vertical sharding and table moves without downtime, but because their Vitess adoption was still early in 2020 they also built a **write-cutover** process, which moved **130 of the busiest tables** at once with the cutover steps taking a few tens of milliseconds.
- Result by 2021: about **1,200,000 queries per second** across the split clusters, with **average load per host halved** (50% load reduction on the hosts that held the old `mysql1` data).
- Horizontal sharding was named as the next step. GitHub later wrote about upgrading to MySQL 8.0 (2023), which mentions Vitess for horizontal sharding.

**Trade-offs.** Splitting by domain means losing cross-domain joins and transactions, which the linters force you to remove. That cleanup was most of the work.

**What a solo dev should take from it.**
- **Group your tables by domain from the start**, even in one database: separate schemas (`billing.*`, `licensing.*`, `sync.*`) and no foreign keys or joins across them except through IDs. This costs nothing now and makes a later split easy.
- In EF Core, give each module its own `DbContext` and schema; that is your linter. See [[Modularity and Dependency Management]].
- Read replicas carry most of the load in big systems (900k of 950k QPS at GitHub). Cache and read-replicate before you shard. See [[Caching and Scaling Just Enough]].

**Sources.** GitHub blog, "Partitioning GitHub's relational databases to handle scale", 2021-09-27, updated 2022-03-02 (github.blog/engineering/infrastructure/partitioning-githubs-relational-databases-scale/). GitHub blog, "Upgrading GitHub.com to MySQL 8.0", 2023.

---

## 4. Basecamp and HEY - the Majestic Monolith and Hotwire

**What it is.** 37signals' project-management app Basecamp and email service HEY, both Ruby on Rails apps built by small teams.

**The problem.** How should a team of a dozen or so programmers structure a product used by millions, across web, iOS and Android?

**What they chose and why.**
- David Heinemeier Hansson's essay "The Majestic Monolith" (Signal v. Noise, 2016) argues that most web applications should start as **a single codebase that does everything the application needs**, and that microservices solve an organisational scaling problem small teams do not have. The idea was already being discussed in 2015 (Full Stack Radio episode with DHH).
- For the UI they render **HTML on the server** and add interactivity with **Hotwire** (Turbo for page updates over HTML fragments and WebSockets, Stimulus for small JavaScript controllers), extracted from HEY and released in 2020-12. Mobile apps wrap the same web views with native navigation ("Turbo Native").

**Trade-offs.** Server-rendered HTML is less suited to heavy offline or canvas-style apps, and the approach depends on Rails conventions. 37signals is opinionated and publishes strong claims; treat the essay as an argument, not measured data. No performance numbers were checked for this note.

**What a solo dev should take from it.**
- **You are the smallest possible team. A monolith is the correct default.** One app, one database, one deploy. See [[Architecture Styles for Small Apps]] and [[Architecture Anti-Patterns Checklist]].
- For admin panels, dashboards and licence portals, server-rendered pages (ASP.NET Razor Pages or Blazor SSR, or htmx/Turbo with any back end) are faster to build than a separate SPA plus API. See [[Hosting and Deploying Websites]].
- Reuse web views inside desktop or mobile shells where the screen is mostly content.

**Sources.** DHH, "The Majestic Monolith", Signal v. Noise, 2016 (signalvnoise.com; exact URL and date **not re-checked**). Hotwire (hotwired.dev), checked 2026-11.

---

## 5. Discord - storing trillions of messages

**What it is.** Chat for communities and gaming, with servers ranging from a few friends to hundreds of thousands of members.

**The problem.** Messages were stored in Cassandra, partitioned by channel and a time bucket. The cluster grew from **12 nodes (billions of messages) in 2017** to **177 nodes (trillions of messages) at the start of 2022**. Latency was unpredictable and on-call was paged often. Large servers created **hot partitions**: heavy reads on one channel's bucket overloaded one node, and because reads and writes used quorum consistency, the slowness spread to other queries on that node.

**What they chose and why** (Bo Ingram, "How Discord Stores Trillions of Messages", Discord blog, 2023-03-06):
- Moved to **ScyllaDB** (a Cassandra-compatible database written in C++ without a JVM garbage collector).
- Built **data services in Rust** between the API monolith and the database: roughly one gRPC endpoint per query, no business logic.
- **Request coalescing**: if many users ask for the same row at once, only one database query runs and its result is shared.
- **Consistent hash routing** by channel ID sends requests for the same channel to the same service instance, which makes coalescing effective.
- Migration: the first migrator estimate was three months; a rewritten **Rust migrator** cut that to **nine days**, peaking at **3.2 million messages per second**. It stalled at 99.9999% due to uncompacted tombstones until those token ranges were compacted. ScyllaDB became primary in **2022-05**.

| Metric | Cassandra | ScyllaDB |
|---|---|---|
| Nodes | 177 | 72 |
| Disk per node | ~4 TB average | 9 TB |
| p99 historical message fetch | 40 to 125 ms | 15 ms |
| p99 message insert | 5 to 70 ms | 5 ms steady |

- During the 2022-12 World Cup final, message spikes tracked every goal and the penalty shootout, and the system handled it without strain.

**Trade-offs.** A specialist wide-column store is only worth it at enormous write volumes. The gains came as much from the coalescing layer as from the database swap.

**What a solo dev should take from it.**
- **Postgres is right for your chat, comments or bot logs** until you have a measured problem. Partition by tenant/channel plus time (Postgres declarative partitioning) if a table grows large. See [[Databases SQL Engines and NoSQL]].
- **Request coalescing is copyable today**: in .NET, wrap hot reads in a "single flight" (a `ConcurrentDictionary<string, Lazy<Task<T>>>` or HybridCache in .NET 9+, which has stampede protection). In Node, keep a `Map` of in-flight promises. See [[Caching and Scaling Just Enough]].
- Use Rust (or Native AOT .NET) for a migration or batch tool that has to be fast; see [[Rust for App Developers]].
- Relevant if you build Discord bots: [[Discord Bots Build Guide]].

**Sources.** Discord blog, Bo Ingram, "How Discord Stores Trillions of Messages", 2023-03-06 (discord.com/blog/how-discord-stores-trillions-of-messages). Discord blog, "How Discord Stores Billions of Messages", 2017 (the earlier Cassandra post). InfoQ coverage, 2023-06 (secondary).

---

## 6. Notion - block data model and sharding by workspace

**What it is.** A notes and docs workspace where everything (paragraphs, pages, database rows) is a **block**.

**The problem.** Notion's single Postgres database was strained: **autovacuum stalled**, risking **transaction ID wraparound** (which would stop all writes), and on-call engineers were woken by CPU spikes.

**What they chose and why** (Garrett Fidalgo, "Herding elephants: lessons learned from sharding Postgres at Notion", Notion blog, 2021-10-06):
- **Data model**: every block belongs to exactly one **workspace**, described in "The data model behind Notion's flexibility" (2021). That makes workspace ID a natural shard key with almost no cross-shard joins.
- **480 logical shards on 32 physical databases**, 15 logical shards per database. Each logical shard is a separate Postgres **schema** with its own copy of every sharded table. Because 480 has many divisors, the logical shards can later be spread over more physical machines without resharding (this reasoning is recalled from the post, **unverified** in this check).
- Migration: **double-write** through an audit log and catch-up script (logical replication could not keep up with the `block` table's write volume), a **backfill** that took about three days on an `m5.24xlarge`, **verification** with random samples and "dark reads" comparing old and new results, then a switch-over in a **five-minute maintenance window** earlier in 2021.
- Their lessons: **shard earlier** (waiting until the database was overloaded limited how much migration load they could add and ruled out logical replication), aim for true zero downtime, and use a **combined primary key** so the shard key does not have to be passed separately everywhere.
- Notion later wrote about building its data lake (2024) for analytics and AI, moving that load off the OLTP shards (title found, not read).

**Trade-offs.** Sharding by workspace makes cross-workspace features (sharing between workspaces, global search) harder. Application code must always know the workspace.

**What a solo dev should take from it.**
- **Put `TenantId` / `WorkspaceId` on every row now**, ideally in the primary key or a composite index, even if you never shard. It is also the basis of row-level security and team accounts. See [[Multi-Tenant and Team Accounts]].
- Monitor Postgres vacuum and transaction ID age on any managed database (Supabase, Neon, Azure). Large update-heavy tables need tuning long before they need sharding.
- If you ever migrate data: double-write, backfill, dark-read compare, then switch. That recipe works for a SQLite-to-Postgres move too.

**Sources.** Notion blog, "Herding elephants: lessons learned from sharding Postgres at Notion", 2021-10-06 (notion.com/blog/sharding-postgres-at-notion). Notion blog, "The data model behind Notion's flexibility", 2021 (notion.so/blog/data-model-behind-notion).

---

## 7. Figma - scaling Postgres almost 100x

**What it is.** The design tool (see the desktop note for its multiplayer engine). This is its metadata database: users, files, teams, comments, permissions.

**The problem.** Figma's database stack grew **almost 100x from 2020 to 2024**. In 2020 it was **one Postgres database on AWS's largest physical instance**. By late 2022 it was a **dozen vertically partitioned databases** (groups of related tables split out), plus caching and read replicas. Some single tables then reached several terabytes and billions of rows, causing vacuum problems and approaching the IOPS limits of Amazon RDS.

**What they chose and why** (Sammy Steele, "How Figma's databases team lived to tell the scale", Figma blog, 2024-03-14):
- **Rejected** CockroachDB, TiDB, Spanner and Vitess: a risky migration with little runway, and they would lose years of RDS Postgres expertise. **Rejected** NoSQL because the product relies on relational queries.
- Built **horizontal sharding on top of RDS Postgres**:
  - **Colos**: groups of related tables sharing a shard key and physical layout, so joins and transactions work within one key.
  - Shard keys such as **UserID, FileID, OrgID**, routed by **hash** (auto-increment and Snowflake-style IDs would create hot spots).
  - **Logical sharding first** using Postgres views, rolled out gradually with fast rollback, then **physical sharding**.
  - **DBProxy**, a Go service between the app and PgBouncer, parses SQL, plans routing, and handles load-shedding.
- **No atomic cross-shard transactions**, by design.
- Work began late 2022; the **first sharded table shipped 2023-09** after about nine months, with about ten seconds of partial primary availability during failover.

**Trade-offs.** A home-built sharding layer is a permanent team commitment. They list remaining work (sharded schema changes, globally unique IDs, cross-shard transactions, automated resharding) and plan to reassess NewSQL options later.

**What a solo dev should take from it.**
- **One big Postgres plus read replicas plus vertical splits gets you extremely far.** Figma was already huge before it needed horizontal sharding.
- Logical-before-physical is a great general migration trick: make the code behave as if data were split (route everything through one module, filter by key) before you physically move anything.
- Use UUIDv7 or another random-prefix-free but time-ordered ID for keys you may hash on later. See [[Databases SQL Engines and NoSQL]] and [[Caching and Scaling Just Enough]].

**Sources.** Figma blog, Sammy Steele, "How Figma's databases team lived to tell the scale", 2024-03-14 (figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/). Figma blog, "PGKeeper: Building the bouncer we needed for Postgres" (found in search, not read).

---

## 8. Cloudflare Workers - isolates instead of containers

**What it is.** Cloudflare's serverless platform, running customer JavaScript/TypeScript/Wasm in every Cloudflare data centre.

**The problem.** Containers and VMs (as used by AWS Lambda at the time) have cold starts of hundreds of milliseconds to seconds and tens of megabytes of memory per instance, which is too expensive to run every customer's code in hundreds of locations.

**What they chose and why** ("Cloud Computing without Containers", Cloudflare blog, 2018-11-09):
- Run code in **V8 isolates**, the same sandboxing Chrome uses for tabs. One OS process hosts hundreds or thousands of isolates.
- Isolates **start in about 5 ms**, versus Lambda cold starts quoted at **500 ms to 10 seconds**.
- Memory about **3 MB** per isolate versus about **35 MB** for a basic Node Lambda.
- No OS process context switch (up to 100 microseconds) between customers.
- Billing only for CPU time, not for time waiting on network; the post's example puts Workers at about $0.50 per million 50 ms requests versus $1.84 for Lambda (2018 prices).

**Trade-offs.** You cannot run arbitrary binaries. Code must be JavaScript/TypeScript or compile to WebAssembly. Long-running or heavy CPU jobs do not fit. Security depends on V8 plus Cloudflare's extra layers (they later published work on Spectre mitigations; not read for this note). State needs separate products (KV, D1, Durable Objects, R2).

**What a solo dev should take from it.**
- Use edge functions for **thin, stateless glue**: licence checks, webhook receivers, redirects, signed download links, small APIs over D1 or KV. See [[Hosting and Deploying Websites]] and [[Webhooks Receiving and Sending Reliably]].
- Keep the heavy app (ASP.NET Core, jobs, reports) on a normal server or container.
- Durable Objects give you "one actor per room/document", the same shape as Figma's per-document process, without running servers. See [[API Styles and Realtime]].
- Prices and limits change; check [[JavaScript Runtimes - Node, Bun and Deno]] and current Cloudflare docs.

**Sources.** Cloudflare blog, "Cloud Computing without Containers", 2018-11-09 (blog.cloudflare.com/cloud-computing-without-containers/).

---

## 9. Plausible - Postgres for the app, ClickHouse for events

**What it is.** A privacy-friendly, open-source web analytics product run by a very small team, available hosted or self-hosted.

**The problem.** Analytics events grow without limit and are queried as aggregates (counts by page, by day, by country). A row-store OLTP database like Postgres becomes slow and expensive for this.

**What they chose and why.**
- The Plausible repository describes it as an **Elixir/Phoenix** application backed by **PostgreSQL for general data** (users, sites, settings) and **ClickHouse for stats** (the events). Self-hosted installs run both via Docker Compose.
- A ClickHouse customer story quotes Plausible saying early on that Postgres for analytics data could not handle future growth (vendor marketing page; treat as framing).
- The v2.0.0 self-hosting upgrade notes mention a ClickHouse version bump and a data migration into new tables, showing the schema keeps evolving.

**Gap.** Plausible's own blog post explaining the move to ClickHouse was **not found** within the research budget. Dates and numbers for that migration are therefore not given here.

**Trade-offs.** Two databases to operate, back up and upgrade. ClickHouse is append-friendly but awkward for updates and deletes.

**What a solo dev should take from it.**
- Keep **product data in Postgres** and send **events somewhere built for events** once volume matters: ClickHouse, a hosted product (PostHog, Plausible itself), or at small scale a separate partitioned Postgres table you roll up nightly. See [[Search and Analytics at Scale]] and [[Analytics and Metrics for a Paid Desktop App]].
- Privacy-first analytics is also a selling point: [[Web Analytics, Privacy and Cookie Consent]].

**Sources.** GitHub, plausible/analytics README and Discussions (v2.0.0 upgrade), checked 2026-11-28. ClickHouse customer story featuring Plausible (vendor page, secondary).

---

## 10. Tailscale - a tiny control plane and a peer-to-peer data plane

**What it is.** A mesh VPN built on WireGuard, used by individuals and companies to connect devices without opening ports.

**The problem.** Traditional hub-and-spoke VPNs route every packet through a central concentrator, adding latency and a bottleneck. A pure mesh needs every node to know every other node's keys and address, which is a key distribution problem.

**What they chose and why** (Avery Pennarun, "How Tailscale works", Tailscale blog, 2020-03-20):
- **Data plane**: WireGuard tunnels directly between nodes (userspace `wireguard-go`), so traffic goes peer to peer.
- **Control plane**: a **coordination server** that acts as a drop box for **public keys, node addresses and policy**. It is hub-and-spoke but carries almost no traffic.
- Each node generates its own key pair; the private key never leaves the node.
- Login is delegated to existing identity providers (OAuth2, OIDC, SAML).
- **NAT traversal** with STUN/ICE-style techniques gets direct connections through most NATs. When UDP is blocked, traffic falls back to **DERP relays** over HTTPS, which forward already-encrypted packets they cannot read.
- ACLs are defined centrally but enforced by a packet filter on each node, and connections are logged at both ends.

**Trade-offs.** NAT traversal is complex and some networks still force relaying. The coordination server is a dependency for new connections and key changes (an open-source reimplementation, Headscale, exists for self-hosting).

**What a solo dev should take from it.**
- **Split "who may talk to whom" from "the bytes themselves".** A licence server, sync server or game lobby should hand out tokens, keys and addresses, then get out of the way. See [[Server Sync Design for End-to-End Encrypted Apps]] for a similar split (the server stores encrypted blobs it cannot read).
- Delegate login to an identity provider instead of storing passwords: [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]].
- Always design a relay fallback for peer-to-peer features (for example screen sharing or LAN sync).

**Sources.** Tailscale blog, Avery Pennarun, "How Tailscale works", 2020-03-20 (tailscale.com/blog/how-tailscale-works).

---

## 11. Supabase Realtime - Elixir channels on top of Postgres

**What it is.** The realtime server in Supabase (hosted Postgres plus auth, storage and APIs), open source.

**The problem.** Give apps three realtime features with one connection: database change events, low-latency client-to-client messages, and "who is online".

**What they chose and why** (Supabase blog, "Supabase Realtime, with Multiplayer Features", 2022-04-01, and "Realtime Multiplayer General Availability", 2022; Realtime architecture docs):
- Written in **Elixir with the Phoenix framework**, chosen because it scales well for WebSockets.
- A **globally distributed Elixir cluster**; clients connect to any node and join **channels** built on Phoenix Channels and Phoenix.PubSub.
- **Broadcast**: ephemeral client-to-client messages.
- **Presence**: shared "who is here" state built on **Phoenix Tracker**, a delta-based CRDT for eventually consistent state.
- **Postgres Changes**: the server reads the database through a **logical replication slot** and pushes inserts, updates and deletes to subscribed clients, respecting row-level security.

**Trade-offs.** As a Hacker News commenter pointed out, Broadcast and Presence are **building blocks**, not conflict resolution. Collaborative editing still needs your own ordering and merge logic (see Figma and Linear in the desktop note). Postgres change streams add load to the database.

**What a solo dev should take from it.**
- For most realtime features you need **three primitives**: change notifications, broadcast and presence. In .NET, SignalR groups give you broadcast; presence is a small in-memory or Redis set; change notifications can come from Postgres `LISTEN/NOTIFY` or your own changes table. See [[API Styles and Realtime]].
- Send "something changed, sync ID N" over the socket and let the client fetch the data through the normal API. It is simpler and respects permissions. See [[Sync Engines for Local-First Apps - Server Side]].

**Sources.** Supabase blog, "Supabase Realtime, with Multiplayer Features", 2022-04-01. Supabase blog, "Supabase Realtime Multiplayer General Availability", 2022. Supabase docs, "Realtime Architecture", checked 2026-11-28. GitHub, supabase/realtime README.

---

## 12. Instagram - Django at scale and tuning the runtime

**What it is.** Instagram's main web back end, a very large **Django (Python) monolith**.

**The problem.** At Instagram's scale, small per-request costs multiply into thousands of servers. Their uWSGI setup forks worker processes from a master to share memory pages (copy-on-write), but Python's garbage collector touched objects and caused pages to be copied, wasting memory.

**What they chose and why.**
- "Dismissing Python Garbage Collection at Instagram" (Instagram Engineering, 2017-01): disabling Python's cyclic GC let them run **about 10% more efficiently** by keeping shared memory shared. They preferred `gc.set_threshold(0)` over `gc.disable()` because some libraries re-enable GC.
- "Copy-on-write friendly Python garbage collection" (Instagram Engineering, 2017): they added **`gc.freeze()`** to CPython, which moves existing objects out of the collector's tracking, so GC could mostly be turned back on safely. `gc.freeze()` shipped in Python 3.7.
- PyCon 2018 talk by Zekun Li covered the story. Meta later wrote "Immortal Objects for Python" (engineering.fb.com, 2023-08-15), the work behind PEP 683, from the same need.

**Trade-offs.** Runtime-level tricks are fragile and depend on deep knowledge of the interpreter. They contributed the fix upstream so they did not have to carry a fork.

**What a solo dev should take from it.**
- **Profile the runtime before you rewrite the app.** A setting can be worth 10%. In .NET that means trying Server GC vs Workstation GC, `TieredPGO`, ReadyToRun or Native AOT, and checking allocations, before anything drastic. See [[Profiling CPU and Memory]] and [[Benchmarks and Performance Tests]].
- A "boring" framework monolith (Django, Rails, ASP.NET Core) can carry a product to enormous scale.

**Sources.** Instagram Engineering, "Dismissing Python Garbage Collection at Instagram", 2017-01. Instagram Engineering, "Copy-on-write friendly Python garbage collection", 2017. PyCon 2018, Zekun Li, "There and Back Again: Disable and re-enable garbage collector at Instagram". Engineering at Meta, "Immortal Objects for Python", 2023-08-15.

---

## Cross-cutting patterns

| Pattern | Who does it | Small-scale version |
|---|---|---|
| Monolith with enforced modules | Shopify, Basecamp, GitHub, Instagram | One app; a project/folder per module; architecture tests |
| Tables grouped by domain | GitHub, Figma (vertical partitions) | Separate Postgres schemas per module; no cross-module joins |
| Tenant key on every row | Notion, Figma (shard keys) | `TenantId` in every table and index |
| Dated, pinned API versions | Stripe | `Api-Version: 2026-11-28` header, additive changes |
| Idempotency keys + backoff with jitter | Stripe | Middleware + `IdempotencyRecords` table; Polly on the client |
| Coalesce duplicate reads | Discord | Single-flight cache (HybridCache, in-flight promise map) |
| Separate events store | Plausible, Notion data lake | Events table rolled up nightly, or a hosted analytics product |
| Control plane vs data plane | Tailscale, Cloudflare | Server issues tokens/keys; heavy data goes direct or to storage |
| Logical before physical migration | Figma, Notion (dark reads) | Route through one module first; double-write, compare, switch |
| Tune the runtime | Instagram | GC mode, PGO, AOT, allocation profiling |

## Decision guide

| Situation | Do this | Wait on this |
|---|---|---|
| New SaaS or licence server | One ASP.NET Core / Node app + one Postgres | Microservices, Kafka, Kubernetes |
| Public API others integrate | Dated versions, version header, idempotency keys | GraphQL federation, gRPC gateways |
| One table getting slow | Indexes, partitioning by tenant/time, read replica, cache | Sharding |
| Analytics events growing | Separate table or hosted analytics; ClickHouse when it hurts | A data lake |
| Realtime features | SignalR/WebSocket "changed" pings + normal API fetch | A custom CRDT server |
| Peer-to-peer feature | Coordination server for keys/addresses + relay fallback | Rolling your own NAT traversal |
| Edge logic | Cloudflare Worker for webhooks, redirects, licence checks | Moving the whole app to the edge |

## Worked example

**Task:** apply this note to the licence activation API so retries never double-activate a machine, old app versions keep working, and the backend stays one deployable.

1. **Shape (section 1 Shopify, section 4 Basecamp/HEY):** one ASP.NET Core app with clear internal modules (Licensing, Payments, Accounts) and one Postgres database. A modular monolith, not services. Module boundaries are enforced by project references, the same idea Shopify enforces with its own tooling.
2. **Idempotency (section 2b Stripe):** the desktop client generates an `Idempotency-Key` (a UUID) per activation attempt and resends the same key on retry. The server stores key → response for 24 hours. A retry with the same key returns the stored response; the same key with a different body returns an error. Flaky Wi-Fi then cannot use up a machine slot twice.
3. **Versioning (section 2a Stripe):** each app build sends an API version date header. The server keeps the current model and small transforms for older versions, so v1.0 clients keep working after v1.3 changes a response shape.
4. **Storage (section 9 Plausible):** keep licence data in Postgres. If usage analytics grow large later, put events in a separate store (Plausible uses ClickHouse); do not add one on day one.
5. **Avoid on purpose:** sharding (sections 5–7) and edge isolates (section 8) solve problems this API does not have.
6. **Write it down:** an ADR per decision ([[Architecture Decision Records]]) and the spec in [[Licence Server and Activation Backend]] and [[Designing APIs and SDKs]].

## Pitfalls

- **Copying big-company architecture too early.** Every company here ran a monolith on one database for years before splitting anything. Discord's Rust data services and Figma's DBProxy exist because of trillions of rows and 100x growth. Fix: write down the number that would force a change ("p99 above 200 ms on the orders table") and do nothing until you hit it.
- **Microservices for a team of one.** Shopify ruled them out at thousands of engineers. Fix: modular monolith with enforced boundaries.
- **No tenant key.** Notion's top lesson is "shard earlier", but the enabler was that every block already had a workspace ID. Fix: add `TenantId` now.
- **Breaking API changes without versions.** Fix: Stripe-style dated versions and additive-only changes; test old versions with contract tests.
- **Retrying payments without idempotency.** Fix: idempotency key per logical operation, stored with its result.
- **Retries without jitter.** Synchronised retries can keep a server down. Fix: exponential backoff plus random jitter.
- **Picking a NoSQL or wide-column store for "scale" on day one.** Discord used Cassandra for years and still had hot partitions; Figma rejected NoSQL because it needed SQL. Fix: Postgres until you have a measured access pattern it cannot serve.
- **Ignoring vacuum and transaction ID age.** It nearly stopped Notion's writes. Fix: monitor autovacuum on busy tables, even on managed Postgres.
- **Quoting secondary numbers.** Many summaries of these posts invent figures. Fix: cite the primary post (this note's Sources).

## FAQ

**Should a solo SaaS start as microservices?**
No. Shopify and Basecamp show a well-structured monolith carries a business a long way. Split only when one part needs its own scaling or deploy cycle.

**What is the one Stripe idea every paid-app backend should copy?**
Idempotency keys on any request that creates or charges something. They make retries safe.

**Do I need date-based API versions like Stripe?**
Only if old clients stay in the wild, which is true for desktop apps. A version header plus response transforms is the light version.

**When should I move analytics out of Postgres?**
When event volume makes queries slow or costly. Plausible's split (Postgres for the app, ClickHouse for events) is the model.

**How did Discord and Figma scale their databases?**
Discord moved messages to a database built for huge write volumes; Figma sharded Postgres. Both are in this note, and both are far beyond solo scale. Learn the shard-key thinking, not the setup.

**Is Cloudflare Workers right for my API?**
For small, stateless, globally distributed endpoints, maybe. A licence server with a relational database is usually simpler on one region. See section 8 and [[Deploying Backends Docker PaaS and VPS]].

**How do I add realtime updates?**
Supabase Realtime (section 11) shows realtime built on Postgres. For one app, SignalR or WebSockets from the same backend is enough ([[API Styles and Realtime]]).

## Unverified / changes fast

- Basecamp: the exact URL and date of "The Majestic Monolith" were not re-checked; the essay's existence and core claim were confirmed via excerpts.
- Plausible: no primary blog post about the ClickHouse migration was found; only the README, discussions and a vendor story.
- Notion data lake (2024) and Figma PGKeeper/LiveGraph posts: titles confirmed in search, contents not read.
- Cloudflare prices and Lambda cold-start numbers are from 2018 and are out of date; check current docs.
- Stripe's current versioning scheme (docs.stripe.com/api-versions) has evolved since 2017 (for example, newer major/minor release naming); read the docs before copying details.
- **Dropped:** Vercel/Next.js rendering architecture. No first-party architecture write-up was checked within the research budget; see Next.js docs directly and [[Template - Next.js SaaS App]].

## Sources

| Source | What it confirmed | Checked |
|---|---|---|
| shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity (2019) | Modular monolith chosen, microservices ruled out | 2026-11 (search) |
| shopify.engineering/enforcing-modularity-rails-apps-packwerk (2020); shopify.engineering/a-packwerk-retrospective | Packwerk static boundary checks; privacy checks removed in 3.0 | 2026-11 (search) |
| stripe.com/blog/api-versioning (2017-08-05) | Pinning, `Stripe-Version`, version change modules, ~100 changes in 6 years | 2026-11 |
| stripe.com/blog/idempotency (2017-02-22) | `Idempotency-Key`, backoff and jitter | 2026-11 |
| github.blog/engineering/infrastructure/partitioning-githubs-relational-databases-scale/ (2021-09-27) | Schema domains, linters, write-cutover, QPS numbers, 50% load reduction | 2026-11 |
| signalvnoise.com, "The Majestic Monolith" (2016) | Core argument (via excerpts) | 2026-11 (search) |
| hotwired.dev | Hotwire (Turbo, Stimulus) | 2026-11 (not fetched) |
| discord.com/blog/how-discord-stores-trillions-of-messages (2023-03-06) | Node counts, latencies, Rust data services, migration speed | 2026-11 |
| notion.com/blog/sharding-postgres-at-notion (2021-10-06) | 480 shards / 32 DBs, migration steps, lessons | 2026-11 |
| figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/ (2024-03-14) | 100x growth, colos, DBProxy, first shard 2023-09 | 2026-11 |
| blog.cloudflare.com/cloud-computing-without-containers/ (2018-11-09) | 5 ms start, 3 MB vs 35 MB, pricing example | 2026-11 |
| github.com/plausible/analytics | Elixir/Phoenix, Postgres + ClickHouse | 2026-11 (search) |
| tailscale.com/blog/how-tailscale-works (2020-03-20) | Control/data plane split, DERP, NAT traversal | 2026-11 |
| supabase.com/blog/supabase-realtime-with-multiplayer-features (2022); supabase.com/docs/guides/realtime/architecture | Elixir/Phoenix, Broadcast, Presence CRDT, logical replication | 2026-11 (search) |
| instagram-engineering.com/dismissing-python-garbage-collection-at-instagram-4dca40b29172 (2017) | ~10% efficiency from disabling GC; `gc.freeze()` follow-up | 2026-11 (search) |
| engineering.fb.com/2023/08/15/developer-tools/immortal-objects-for-python-instagram-meta | Immortal objects follow-up | 2026-11 (search) |

## Related
- [[Architecture Case Studies - Desktop, Editors and Security Apps]]
- [[Architecture Case Studies - Games and Roblox]]
- [[Architecture Styles for Small Apps]]
- [[Modularity and Dependency Management]]
- [[Designing APIs and SDKs]]
- [[Databases SQL Engines and NoSQL]]
- [[Caching and Scaling Just Enough]]
- [[Multi-Tenant and Team Accounts]]
- [[Sync Engines for Local-First Apps - Server Side]]
- [[API Styles and Realtime]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]]
- [[Webhooks Receiving and Sending Reliably]]
