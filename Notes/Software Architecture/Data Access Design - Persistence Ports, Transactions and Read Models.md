---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, data-access, persistence, transactions, orm, read-models, n-plus-one]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Where queries live and how writes stay consistent in small apps: persistence ports shaped per use case (not generic repositories), one transaction per use case, unit of work and optimistic concurrency, read models and query objects for screens, avoiding N+1 and chatty access, and ORM vs query builder vs raw SQL choices (EF Core 10, Dapper, Drizzle, Kysely, Prisma, SQLAlchemy 2, sqlc) plus Roblox DataStore gateways, with C#, TypeScript, Python and Luau code."
use-when: ["deciding where SQL or ORM calls go in a new app", "choosing between EF Core, Dapper, Drizzle, Prisma, Kysely, SQLAlchemy or raw SQL", "a screen is slow because it issues hundreds of queries", "two users or two windows overwrite each other's edits", "a use case writes to several tables and sometimes half-saves", "wrapping DataStore or another key-value store behind a clean interface"]
stack: [csharp, dotnet, efcore, dapper, sqlite, postgres, typescript, drizzle, kysely, prisma, python, sqlalchemy, luau, roblox]
level: intermediate
---

# Data Access Design - Persistence Ports, Transactions and Read Models

> [!summary] TL;DR
> - **Writes go through ports shaped by the use case** (`IOrderStore.GetForUpdateAsync`, `SaveAsync`), not a generic `IRepository<T>` with twelve methods. **Reads for screens go through query objects / read models** that return exactly the DTO the screen needs. Two different paths, on purpose (light CQRS without the ceremony).
> - **One use case = one transaction.** Open it at the use-case boundary, not inside each repository method. With EF Core, the `DbContext` already *is* the unit of work; with Dapper/Drizzle/SQLAlchemy, pass an explicit transaction/session.
> - **Concurrency:** use **optimistic concurrency** (a `version`/`rowversion` column checked in the `UPDATE ... WHERE version = @v`) for user edits; use **atomic conditional updates** (`UPDATE stock SET qty = qty - 1 WHERE qty >= 1`) for counters and inventory; reserve pessimistic locks for job queues.
> - **N+1 is the default failure** of ORMs and of hand-written loops. Load what a screen needs in 1–3 queries (joins, `IN (...)`, projections), and add a test or log check that counts queries per request.
> - **Pick the tool by team and query style:** EF Core 10 for .NET CRUD-heavy apps (with `AsNoTracking` projections for reads), Dapper for SQL-first .NET; Drizzle or Kysely for type-safe SQL-shaped TypeScript, Prisma for schema-first convenience; SQLAlchemy 2.0 (Core or ORM) for Python; sqlc when you want SQL files compiled into typed code.

## Use this note when

- Starting the data layer of a desktop app on SQLite, a SaaS on Postgres, a bot with a database, or a Roblox game with DataStores.
- The codebase has `services/` calling `repositories/` calling `DbContext` with no clear transaction boundary.
- A list screen takes seconds; logs show 200 near-identical queries.
- Edits silently overwrite each other ("last save wins") between two devices, two tabs or two admins.
- **Read instead:** [[Schema Design Indexes and Migrations]] for table design and indexes, [[SQL as a Language Cheat Sheet]] for query syntax, [[Databases SQL Engines and NoSQL]] for picking the database, [[Local Data Migration and Versioned Formats]] for schema versions on devices, [[Caching Architecture for Desktop Apps]] for caching on top of reads, [[DataStores, Session Locking and ProfileStore]] for Roblox persistence mechanics.

## The shape: write side and read side

```mermaid
flowchart LR
  UI[Screen / endpoint / command] -->|command| UC[Use case]
  UC -->|load aggregate| P[Persistence port<br/>IOrderStore]
  UC -->|save in one transaction| P
  P --> DB[(Database)]
  UI -->|query| Q[Query object / read model<br/>OrderListQuery]
  Q -->|projection, no tracking| DB
```

| | Write side | Read side |
|---|---|---|
| Purpose | Change state safely | Show state fast |
| Returns | Domain objects / aggregates | DTOs shaped for a screen or API response |
| Interface | Port owned by Core, shaped per use case | Query object in the application or infrastructure layer |
| Transaction | Yes, one per use case | Usually none (or read-only snapshot) |
| Tracking/ORM features | Change tracking OK | `AsNoTracking`, projections, raw SQL fine |
| Testing | Fake the port | Integration test against a real DB ([[Integration Tests with SQLite and Testcontainers]]) |

**Why split them:** domain objects are a bad shape for list screens (you load 40 columns and 3 child collections to show a name and a date), and screen DTOs are a bad shape for enforcing rules. Splitting removes both pressures. You do *not* need separate databases, event sourcing or a mediator to do this.

## Persistence ports: shape them per use case

```csharp
// Not run — check before use.
// Generic (avoid): every caller sees every method; queries leak into use cases as predicates.
public interface IRepository<T> { Task<T?> GetAsync(Guid id); IQueryable<T> Query(); Task AddAsync(T e); void Update(T e); void Delete(T e); /* ... */ }

// Shaped (prefer): the Core owns this interface and names what use cases need.
public interface IOrderStore
{
    Task<Order?> GetForUpdateAsync(OrderId id, CancellationToken ct);  // loads the aggregate with its lines
    void Add(Order order);
    Task<bool> ExistsForCheckoutSessionAsync(string sessionId, CancellationToken ct);
}
```

Rules:

- **Ports live in Core**, implementations in Infrastructure ([[Architecture Styles for Small Apps]]).
- **Name methods after intent** (`GetForUpdate`, `ListOverdue`), not after SQL.
- **No `IQueryable` across the boundary.** It leaks the ORM into the Core and moves query decisions to callers.
- **Small apps may skip the port** for reads entirely and call the query object or `DbContext` from the endpoint. Add a port when you need to fake storage in tests or swap engines.
- **Save is not per-method.** A port adds/attaches; the unit of work commits once per use case.

## Transactions and unit of work

### One use case, one transaction

| Stack | Unit of work | How to scope it |
|---|---|---|
| EF Core 10 | `DbContext` (tracks changes, `SaveChangesAsync` is atomic) | One `DbContext` per request/command (scoped DI); call `SaveChangesAsync` once at the end. For multiple `SaveChanges` or raw SQL in the same transaction, `BeginTransactionAsync` |
| Dapper / ADO.NET | `DbTransaction` | Open connection + transaction in the use case (or a decorator); pass to every query |
| Drizzle | `db.transaction(async (tx) => ...)` | Pass `tx` into store functions |
| Kysely | `db.transaction().execute(async (trx) => ...)` | Same |
| Prisma | `prisma.$transaction(async (tx) => ...)` (interactive) | Keep it short; there is a default timeout (**check current default**) |
| SQLAlchemy 2.0 | `Session` / `with session.begin():` | One session per request/command |
| SQLite (any) | `BEGIN IMMEDIATE` for writers | Avoids `SQLITE_BUSY` upgrades from read to write mid-transaction |
| Roblox DataStore | No multi-key transactions | `UpdateAsync` per key; cross-key work needs a saga ([[Long-Running Workflows, Sagas and Durable Execution]]) |

Rules:

- **Begin at the use-case boundary**, commit at the end, roll back on any failure. A decorator/middleware can do it for every command ([[Pipelines and Middleware Architecture]]).
- **No network calls inside a DB transaction** (payment APIs, emails, HTTP). They hold locks for seconds and cannot be rolled back. Use an outbox: write "send email" as a row in the same transaction, send after commit ([[Event-Driven Design Inside an App]]).
- **Keep transactions short.** No user prompts, no `await Task.Delay`, no file uploads inside.
- **Desktop SQLite:** one writer connection (or a write queue), WAL mode, `busy_timeout` set; many readers are fine.

### Code: C# use case with EF Core 10 and optimistic concurrency

Not run — check before use.

```csharp
// Not run — check before use. .NET 10, EF Core 10 (Npgsql or SQLite provider).
using Microsoft.EntityFrameworkCore;

public sealed class Order
{
    private readonly List<OrderLine> _lines = [];
    public OrderId Id { get; private set; }
    public OrderStatus Status { get; private set; }
    public IReadOnlyList<OrderLine> Lines => _lines;
    public uint Version { get; private set; }                   // concurrency token

    public Result Cancel(DateTimeOffset now)
    {
        if (Status is OrderStatus.Shipped) return Result.Fail("already_shipped");
        Status = OrderStatus.Cancelled;
        return Result.Ok();
    }
}

public sealed class AppDb(DbContextOptions<AppDb> options) : DbContext(options)
{
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OutboxMessage> Outbox => Set<OutboxMessage>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Order>(e =>
        {
            e.HasKey(o => o.Id);
            e.Property(o => o.Id).HasConversion(id => id.Value, v => new OrderId(v));
            e.Property(o => o.Version).IsConcurrencyToken();     // Postgres: or map xmin; SQL Server: IsRowVersion()
            e.HasMany(o => o.Lines).WithOne().HasForeignKey("OrderId");
            e.Navigation(o => o.Lines).UsePropertyAccessMode(PropertyAccessMode.Field);
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken ct = default)
    {
        foreach (var entry in ChangeTracker.Entries<Order>().Where(e => e.State == EntityState.Modified))
            entry.Property(o => o.Version).CurrentValue = entry.Entity.Version + 1;  // bump on every update
        return base.SaveChangesAsync(ct);
    }
}

public sealed class EfOrderStore(AppDb db) : IOrderStore
{
    public Task<Order?> GetForUpdateAsync(OrderId id, CancellationToken ct) =>
        db.Orders.Include(o => o.Lines).SingleOrDefaultAsync(o => o.Id == id, ct);
    public void Add(Order order) => db.Orders.Add(order);
    public Task<bool> ExistsForCheckoutSessionAsync(string sessionId, CancellationToken ct) =>
        db.Orders.AnyAsync(o => EF.Property<string>(o, "CheckoutSessionId") == sessionId, ct);
}

public sealed class CancelOrder(IOrderStore orders, AppDb uow, TimeProvider clock)
{
    public async Task<Result> HandleAsync(OrderId id, uint expectedVersion, CancellationToken ct)
    {
        var order = await orders.GetForUpdateAsync(id, ct);
        if (order is null) return Result.Fail("not_found");
        if (order.Version != expectedVersion) return Result.Fail("stale_version");   // the client edited an old copy

        var r = order.Cancel(clock.GetUtcNow());
        if (r.IsFailure) return r;

        uow.Outbox.Add(OutboxMessage.For(new OrderCancelled(id)));  // same transaction as the state change
        try
        {
            await uow.SaveChangesAsync(ct);                          // one atomic commit
            return Result.Ok();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Result.Fail("stale_version");                     // someone else saved in between
        }
    }
}
```

The client sends the version it loaded; the server refuses stale writes with a stable code (`409 Conflict` over HTTP), and the UI offers "reload / overwrite / merge". See [[Sync and Conflict Resolution as Architecture]] for merging.

### Atomic conditional updates for counters

Read-modify-write in code races. Push the condition into the statement:

```sql
-- Not run — check before use. Decrement stock only if enough remains; 0 rows affected = insufficient.
UPDATE products SET stock = stock - @qty, version = version + 1
WHERE sku = @sku AND stock >= @qty;

-- Daily reward claim: only once per day per user (UNIQUE constraint does the work).
INSERT INTO reward_claims (user_id, day) VALUES (@user, @day)
ON CONFLICT (user_id, day) DO NOTHING;   -- 0 rows = already claimed
```

The affected-row count is the answer. Same idea in Roblox: `UpdateAsync` with a check inside the transform function.

## Read models and query objects

A **query object** is a class/function that runs one screen's query and returns its DTO.

```csharp
// Not run — check before use. EF Core projection: one SQL query, only needed columns, no tracking.
public sealed record OrderListItem(Guid Id, string CustomerName, DateTimeOffset PlacedAt, decimal Total, int LineCount, string Status);

public sealed class OrderListQuery(AppDb db)
{
    public Task<List<OrderListItem>> RunAsync(Guid tenantId, OrderStatus? status, DateTimeOffset? before, int pageSize, CancellationToken ct) =>
        db.Orders.AsNoTracking()
          .Where(o => EF.Property<Guid>(o, "TenantId") == tenantId)
          .Where(o => status == null || o.Status == status)
          .Where(o => before == null || EF.Property<DateTimeOffset>(o, "PlacedAt") < before)   // keyset pagination
          .OrderByDescending(o => EF.Property<DateTimeOffset>(o, "PlacedAt"))
          .Take(pageSize)
          .Select(o => new OrderListItem(
              o.Id.Value,
              EF.Property<string>(o, "CustomerName"),
              EF.Property<DateTimeOffset>(o, "PlacedAt"),
              o.Lines.Sum(l => l.UnitPrice * l.Quantity),
              o.Lines.Count,
              o.Status.ToString()))
          .ToListAsync(ct);
}
```

When a read is hot or complex:

| Need | Technique |
|---|---|
| A list with aggregates (totals, counts) | Projection with `GROUP BY`/subqueries, or Dapper/raw SQL |
| Dashboard numbers across large tables | Summary table updated in the write transaction or by a job; materialised view (Postgres) |
| Search | Separate index ([[In-App Search Architecture - Indexing, Ranking and Freshness]]) |
| Same data, many readers, rarely changes | Cache the DTO with explicit invalidation ([[Caching Architecture for Desktop Apps]]) |
| Read from a replica | Only for queries that tolerate lag; never read-your-own-write flows ([[Read Replicas, Connection Pooling and Multi-Region Postgres]]) |

## N+1 and chatty access

**What it looks like:**

```csharp
// Not run — check before use. N+1: 1 query for orders + 1 per order for its customer.
foreach (var o in await db.Orders.ToListAsync())
    Console.WriteLine((await db.Customers.FindAsync(o.CustomerId))!.Name);
```

| Stack | Fix |
|---|---|
| EF Core | Projection with navigation (`Select(o => new { o.Customer.Name })`), `Include` for write-side loads, `AsSplitQuery` when includes multiply rows |
| Dapper | One query with JOIN and multi-mapping, or two queries (`WHERE id = ANY(@ids)`) stitched in memory |
| Drizzle | Relational queries (`db.query.orders.findMany({ with: { customer: true } })`) or explicit joins |
| Prisma | `include`/`select` (Prisma batches some relation loads; still check logs) |
| SQLAlchemy 2.0 | `selectinload()` / `joinedload()` options; `lazy="raise"` on relationships to make accidental lazy loads fail |
| GraphQL | DataLoader batching per request |
| Roblox | Batch DataStore reads? Not possible across keys — load per player once on join and keep in memory |

**Detect it automatically:** count queries per request/command and fail tests above a threshold.

```python
# Not run — check before use. SQLAlchemy 2.0: count statements in a test.
from contextlib import contextmanager
from sqlalchemy import event

@contextmanager
def assert_max_queries(engine, n: int):
    count = 0
    def before(*_a, **_k):
        nonlocal count
        count += 1
    event.listen(engine, "before_cursor_execute", before)
    try:
        yield
    finally:
        event.remove(engine, "before_cursor_execute", before)
    assert count <= n, f"expected <= {n} queries, got {count}"
```

In EF Core, a `DbCommandInterceptor` that counts commands does the same; in Node, wrap the driver's query function.

## Choosing the data access tool

| Tool | Style | Best for | Watch for |
|---|---|---|---|
| **EF Core 10** | Full ORM, LINQ, migrations, change tracking | .NET apps with CRUD + aggregates; desktop SQLite | Hidden N+1 via lazy loading (keep it off); complex LINQ translating to slow SQL; check generated SQL |
| **Dapper** | Micro-ORM: SQL in, objects out | SQL-first .NET, reports, hot paths | No change tracking or migrations (pair with a migration tool) |
| **EF Core + Dapper** | ORM for writes, SQL for reads | Common, pragmatic split | Two mapping styles to maintain |
| **Drizzle ORM** | SQL-like TypeScript builder + schema in TS + migrations (drizzle-kit) | TS backends, edge/serverless, SQLite/Postgres | API still evolving (check major versions) |
| **Kysely** | Type-safe query builder (no ORM) | Teams who think in SQL, complex queries | Bring your own migrations/codegen of types (kysely-codegen) |
| **Prisma** | Schema-first ORM with generated client | Fast CRUD, beginners, good DX | Generated client size; interactive transactions have timeouts; check query plans for complex reads |
| **SQLAlchemy 2.0** | Core (SQL expression) + ORM, typed `Mapped[]` | Python services and tools | Session lifetime discipline; async needs `AsyncSession` |
| **sqlc** | Write SQL files; generate typed Go/TS/Python/Kotlin code | Schema- and SQL-first teams | Dynamic queries are awkward ([[Code Generation - Source Generators, Schemas and API Clients]]) |
| **Raw driver** (`Microsoft.Data.Sqlite`, `pg`, `sqlite3`) | Strings + parameters | Small tools, scripts, CLIs | Mapping boilerplate; always parameterise |

Default picks: .NET desktop on SQLite → EF Core with no-tracking projections (Dapper for heavy reports); .NET API on Postgres → EF Core + Dapper for reports; TypeScript API → Drizzle (or Kysely if you prefer pure query building); Python → SQLAlchemy 2.0; Go → sqlc ([[Go API Backend Zero to Deployed]]).

## Code: TypeScript with Drizzle, explicit transaction passing

Not run — check before use.

```ts
// Not run — check before use. drizzle-orm 0.4x/1.x (check), postgres-js driver, TypeScript 7.
import { and, eq, gte, sql } from "drizzle-orm";
import { pgTable, text, integer, uuid, timestamp } from "drizzle-orm/pg-core";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

export const wallets = pgTable("wallets", {
  userId: text("user_id").primaryKey(),
  coins: integer("coins").notNull(),
  version: integer("version").notNull().default(0),
});
export const purchases = pgTable("purchases", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  itemId: text("item_id").notNull(),
  price: integer("price").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});
export const outbox = pgTable("outbox", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: text("type").notNull(),
  payload: text("payload").notNull(),
});

type Db = PostgresJsDatabase<Record<string, never>>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

// Store functions take the transaction explicitly: no hidden global connection.
export const walletStore = {
  async debit(tx: Tx, userId: string, amount: number): Promise<boolean> {
    const rows = await tx.update(wallets)
      .set({ coins: sql`${wallets.coins} - ${amount}`, version: sql`${wallets.version} + 1` })
      .where(and(eq(wallets.userId, userId), gte(wallets.coins, amount)))   // atomic conditional update
      .returning({ coins: wallets.coins });
    return rows.length === 1;
  },
};

// Use case for a Discord bot's /buy command: one transaction, outbox for the role grant.
export async function buyItem(db: Db, userId: string, itemId: string, catalogue: Map<string, number>) {
  const price = catalogue.get(itemId);
  if (price === undefined) return { ok: false as const, code: "unknown_item" };

  return db.transaction(async (tx) => {
    const debited = await walletStore.debit(tx, userId, price);
    if (!debited) return { ok: false as const, code: "insufficient_coins" };
    await tx.insert(purchases).values({ userId, itemId, price });
    await tx.insert(outbox).values({ type: "grant-role", payload: JSON.stringify({ userId, itemId }) });
    return { ok: true as const };
  });
  // The Discord API call to add the role happens in the outbox worker, after commit.
}
```

## Code: Python with SQLAlchemy 2.0 (typed models, session per command)

Not run — check before use.

```python
# Not run — check before use. Python 3.14, SQLAlchemy 2.0.x.
from __future__ import annotations
from datetime import datetime, timezone
from sqlalchemy import ForeignKey, String, create_engine, select, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, Session, sessionmaker, selectinload

class Base(DeclarativeBase): ...

class Project(Base):
    __tablename__ = "projects"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120), unique=True)
    version: Mapped[int] = mapped_column(default=0)
    tasks: Mapped[list["Task"]] = relationship(back_populates="project", lazy="raise")  # no accidental N+1
    __mapper_args__ = {"version_id_col": version}                                       # optimistic concurrency

class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id"))
    title: Mapped[str] = mapped_column(String(200))
    done: Mapped[bool] = mapped_column(default=False)
    project: Mapped[Project] = relationship(back_populates="tasks", lazy="raise")

engine = create_engine("sqlite:///tasks.db")
SessionFactory = sessionmaker(engine, expire_on_commit=False)

# Write side: one session + transaction per command.
def complete_all(project_id: int) -> int:
    with SessionFactory.begin() as s:                     # commits on success, rolls back on exception
        project = s.execute(
            select(Project).where(Project.id == project_id).options(selectinload(Project.tasks))
        ).scalar_one()
        changed = 0
        for t in project.tasks:
            if not t.done:
                t.done = True
                changed += 1
        return changed

# Read side: a projection for a CLI table, no ORM objects.
def project_summaries(s: Session) -> list[tuple[str, int, int]]:
    stmt = (
        select(Project.name, func.count(Task.id), func.count(Task.id).filter(Task.done))
        .join(Task, Task.project_id == Project.id, isouter=True)
        .group_by(Project.id)
        .order_by(Project.name)
    )
    return [tuple(r) for r in s.execute(stmt).all()]
```

`lazy="raise"` turns an accidental lazy load into an exception during development; load what you need explicitly with `selectinload`.

## Code: Luau, a DataStore gateway as a persistence port

Not run — check before use. Game code talks to a `PlayerDataGateway`, not to `DataStoreService`. The gateway owns retries, budgets, versioning and the cache; gameplay code mutates an in-memory profile and the gateway saves it.

```lua
--!strict
-- Not run — check before use. ServerScriptService/Data/PlayerDataGateway.lua
-- Production games usually use ProfileStore for session locking; this shows the port shape.
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")

export type PlayerData = { schema: number, coins: number, inventory: { string }, lastDaily: number }

local CURRENT_SCHEMA = 3
local store = DataStoreService:GetDataStore("PlayerData_v1")
local cache: { [number]: PlayerData } = {}

local function default(): PlayerData
	return { schema = CURRENT_SCHEMA, coins = 0, inventory = {}, lastDaily = 0 }
end

local function migrate(raw: any): PlayerData
	local d = raw or default()
	if (d.schema or 1) < 2 then d.inventory = d.inventory or {}; d.schema = 2 end
	if d.schema < 3 then d.lastDaily = d.lastDaily or 0; d.schema = 3 end
	return d :: PlayerData
end

local function withRetry<T>(fn: () -> T): (boolean, T?)
	for attempt = 1, 5 do
		local ok, result = pcall(fn)
		if ok then return true, result end
		task.wait(math.min(2 ^ attempt, 16) + math.random())
	end
	return false, nil
end

local Gateway = {}

function Gateway.load(player: Player): PlayerData?
	local ok, raw = withRetry(function() return store:GetAsync(tostring(player.UserId)) end)
	if not ok then return nil end -- caller kicks or retries; never start with default data on a failed read
	local data = migrate(raw)
	cache[player.UserId] = data
	return data
end

function Gateway.get(userId: number): PlayerData?
	return cache[userId]
end

-- Atomic, conditional change for things that must not race (e.g. daily reward).
function Gateway.claimDaily(player: Player, now: number, reward: number): boolean
	local claimed = false
	local ok = withRetry(function()
		return store:UpdateAsync(tostring(player.UserId), function(raw)
			local d = migrate(raw)
			if now - d.lastDaily < 20 * 60 * 60 then claimed = false; return nil end -- abort write
			d.lastDaily = now; d.coins += reward; claimed = true
			return d
		end)
	end)
	if ok and claimed then
		local c = cache[player.UserId]
		if c then c.lastDaily = now; c.coins += reward end
	end
	return ok and claimed
end

function Gateway.save(player: Player)
	local data = cache[player.UserId]
	if not data then return end
	withRetry(function()
		return store:UpdateAsync(tostring(player.UserId), function() return data end)
	end)
end

Players.PlayerRemoving:Connect(function(p)
	Gateway.save(p)
	cache[p.UserId] = nil
end)

return Gateway
```

Session locking, autosave intervals, `BindToClose` and request budgets are covered in [[DataStores, Session Locking and ProfileStore]]; the point here is the **port**: gameplay never calls `GetAsync` directly, and conditional updates live in named gateway methods.

## Decision guide

| If… | Then |
|---|---|
| The app is a small tool with < 10 tables | Raw driver or EF Core/Drizzle directly from use cases; skip ports except where you fake storage |
| Business rules span several rows of one aggregate | Load the aggregate through a port; save once |
| A screen needs data from many tables | Query object with projection/joins; no domain objects |
| Two editors may change the same record | Optimistic concurrency token + 409 + merge UI |
| A counter or stock value is decremented concurrently | Conditional `UPDATE ... WHERE value >= x` |
| A job queue needs exclusive claims | `FOR UPDATE SKIP LOCKED` ([[Background Jobs and Queues]]) |
| A use case must call an external API and write to the DB | DB transaction + outbox; external call after commit |
| Writes span multiple databases/services | Saga ([[Long-Running Workflows, Sagas and Durable Execution]]) |
| Reads are slow but correct | Measure, index ([[Schema Design Indexes and Migrations]]), then summary tables or caches |

## What great looks like

- [ ] Each use case opens exactly one transaction and commits once; no repository method commits on its own.
- [ ] Ports are named per use case; no `IRepository<T>` or `IQueryable` crossing into Core.
- [ ] Screens read through projections/query objects returning DTOs, with no change tracking.
- [ ] Every user-editable aggregate has a concurrency token; stale writes return a stable `stale_version` code.
- [ ] Counters/stock/claims use conditional updates or unique constraints, never read-then-write in code.
- [ ] No network calls inside DB transactions; side effects go through an outbox.
- [ ] Query count per request/command is measured in tests or logged with a threshold alert.
- [ ] Generated SQL for hot queries has been read at least once (EF `ToQueryString()`, Drizzle `.toSQL()`, SQLAlchemy `str(stmt)`).
- [ ] All SQL is parameterised; no string-built queries with user input.

## Worked example

### Team task board SaaS: from service soup to ports + read models

**Before.** A Next.js + Prisma app had `TaskService.update()` which called `prisma.task.update`, then `ActivityService.log()` which called `prisma.activity.create`, then sent a Slack webhook — three separate implicit transactions. When Slack timed out, the activity log was written but the response errored, and users retried, creating duplicate activity entries. The board screen loaded 30 columns × 200 tasks, then each task's assignee and labels separately (≈ 600 queries).

**After.**

- Use case `MoveTask(taskId, toColumn, expectedVersion)` runs inside `prisma.$transaction(async (tx) => …)`: conditional update `WHERE id = $1 AND version = $2`, insert activity row, insert outbox row for the Slack notification. Zero rows updated → `409 stale_version`, and the UI reloads that card.
- The board screen uses one query object that selects tasks with `assignee: { select: { name, avatarUrl } }` and labels, scoped by `boardId`, returning a `BoardView` DTO. Query count dropped from ≈ 600 to 3.
- A Vitest integration test against a Testcontainers Postgres asserts the board query runs ≤ 5 statements.

### Desktop budgeting app on SQLite

**Before.** A WPF app opened a new `SqliteConnection` per method; "import bank CSV" inserted 3,000 rows each in its own implicit transaction (40 seconds), and a crash halfway left half the statement imported.

**After.**

- `ImportStatement` use case: one `BEGIN IMMEDIATE` transaction for the whole file, prepared insert reused, duplicates rejected by a `UNIQUE (account_id, bank_txn_id)` constraint with `ON CONFLICT DO NOTHING`. Import time ≈ 1 second (illustrative), and the import is all-or-nothing.
- The month view reads from a query object that groups by category with `SUM` in SQL instead of loading all transactions into view models.
- One writer connection in WAL mode; readers use separate connections. See [[Local Data Storage and Encryption]] and [[CSV Import, Export and Bulk Data Operations]].

### Also applies to: a Roblox simulator

Gameplay services call `PlayerDataGateway.claimDaily` instead of reading `lastDaily` and then calling `SetAsync`. The gateway's conditional `UpdateAsync` closes the "claim twice across two servers" exploit window.

## Telling an AI agent

```markdown
## Data access rules
- One transaction per use case; commit once at the end. Repositories/stores never call SaveChanges/commit themselves.
- Ports in Core are named per use case. No generic IRepository<T>, no IQueryable/query builders crossing into Core.
- Screens read via query objects with projections (AsNoTracking / select only needed columns); return DTOs.
- User-editable records have a version column; updates include WHERE version = @expected; stale → 409 stale_version.
- Counters/stock/claims use conditional UPDATE or UNIQUE + ON CONFLICT, never read-then-write.
- No HTTP/email/payment calls inside DB transactions; write an outbox row instead.
- Lazy loading off. Avoid N+1: load related data with joins/includes/selectinload or batched IN queries.
- Always parameterise SQL. Show the generated SQL for any new list query in the PR description.
```

### Common AI mistakes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Generic repository + unit of work wrapping EF Core | Two abstractions over one; hides EF features | Shaped ports or use `DbContext` directly |
| `SaveChangesAsync` inside every repository method | Partial saves, no atomic use case | Commit once in the use case |
| Loading entities for list screens | Slow, memory-heavy, N+1 | Projections to DTOs |
| Lazy-loading proxies enabled | Hidden N+1 in loops and serialisers | Off; explicit loads |
| Read stock → check → write stock | Race; overselling | Conditional UPDATE |
| Calling Stripe/Discord/email inside `$transaction` | Long locks; cannot roll back the external call | Outbox |
| Using `.Result`/sync DB calls in UI apps | UI freezes | Async all the way ([[Concurrency Models - .NET, TypeScript, Python and Luau]]) |
| String interpolation into SQL | Injection | Parameters; EF `FromSql($"...")` interpolation is parameterised, `FromSqlRaw` with concatenation is not |
| A singleton `DbContext` in a desktop app | Grows forever, stale data, threading errors | `IDbContextFactory` + short-lived contexts per operation ([[Composition Roots and Dependency Injection Design]]) |
| `GetAsync` then `SetAsync` for Roblox currency | Lost updates across servers | `UpdateAsync` with the check inside |

## FAQ

**Is this CQRS?**
It is the useful 20 % of CQRS: separate code paths for writes and reads in the same database. No separate read store, no mediator, no event sourcing required.

**Should the Core reference EF Core attributes?**
Prefer configuring mappings in Infrastructure (`OnModelCreating` / `IEntityTypeConfiguration`). Some teams accept EF types in Core for small apps; decide once in an ADR ([[Architecture Decision Records]]).

**Where do I put a complex reporting query?**
A query object in Infrastructure using raw SQL or Dapper/Kysely, returning a DTO. Test it against a real database with fixture data.

**How do I test use cases without a database?**
Fake the port (in-memory dictionary implementation) for rule tests; run a smaller set of integration tests against SQLite/Postgres for the real store. See [[Test Doubles Mocking and OS Seams]] and [[Integration Tests with SQLite and Testcontainers]].

**What about soft deletes?**
Use a global query filter (EF Core `HasQueryFilter`, a Drizzle helper, SQLAlchemy `with_loader_criteria`) so every read excludes deleted rows by default, and add a partial unique index that ignores deleted rows. Purge after a retention period ([[GDPR and Data Protection for Small Apps]]).

**Multi-tenant filtering?**
Same technique as soft deletes: a global filter on `TenantId` plus Postgres row-level security for defence in depth. See [[Multi-Tenant and Team Accounts]].

## Pitfalls

- **Transaction per HTTP request by default** (middleware) wraps reads too and holds connections during slow rendering. Scope transactions to commands.
- **`SaveChanges` in a loop** of 1,000 entities: batch, or use `ExecuteUpdateAsync`/`ExecuteDeleteAsync` for set-based changes.
- **Ignoring the concurrency exception** (catch and retry blindly) reintroduces last-write-wins.
- **Pagination with `OFFSET`** on large tables: use keyset pagination ([[SQL as a Language Cheat Sheet]]).
- **SQLite and many writers**: `database is locked` errors. Single writer, WAL, `busy_timeout`.
- **ORM entity = API DTO** leaks internal fields and couples schema to clients ([[Domain Modelling for Apps]]).
- **Long-lived ORM sessions in desktop apps** serve stale data after another window saves. Short-lived contexts plus change notifications.

## Checklist

- [ ] Transaction boundary at the use case (decorator/middleware or explicit)
- [ ] Ports per use case; query objects per screen
- [ ] Concurrency tokens on editable aggregates
- [ ] Conditional updates for counters
- [ ] Outbox for side effects
- [ ] Lazy loading off; query-count test on hot screens
- [ ] Generated SQL reviewed for hot queries

## Quick reference

| Task | EF Core 10 | Dapper | Drizzle | SQLAlchemy 2.0 |
|---|---|---|---|---|
| Transaction | `await using var tx = await db.Database.BeginTransactionAsync()` | `conn.BeginTransaction()` | `db.transaction(async tx => ...)` | `with Session.begin():` |
| No-tracking read | `.AsNoTracking().Select(...)` | default | default | `select(cols)` / `session.execute` |
| Eager load | `.Include()` / projection | multi-mapping / two queries | `with: { rel: true }` / joins | `selectinload()` / `joinedload()` |
| Set-based update | `ExecuteUpdateAsync` | `Execute("UPDATE ...")` | `db.update(t).set().where()` | `update(T).where().values()` |
| Concurrency token | `IsConcurrencyToken()` / `IsRowVersion()` | `WHERE version = @v` | `where(eq(t.version, v))` | `version_id_col` |
| See SQL | `ToQueryString()`, logging | it is SQL | `.toSQL()` | `str(stmt)`, `echo=True` |

## Unverified / changes fast

- Drizzle major version (0.4x vs 1.x) and relational query API changes; check the current docs.
- Prisma interactive transaction default timeout value.
- EF Core 10 specifics (e.g. `ExecuteUpdateAsync` improvements, JSON column mapping) from memory; not re-checked 2026-12-01.
- Import timing numbers in the worked examples are illustrative.

## Real-world references

- Martin Fowler, *Patterns of Enterprise Application Architecture*: Unit of Work, Repository, Query Object, Optimistic Offline Lock.
- Microsoft Learn, EF Core concurrency: https://learn.microsoft.com/en-us/ef/core/saving/concurrency
- SQLAlchemy 2.0 ORM docs (loader strategies, `version_id_col`): https://docs.sqlalchemy.org/en/20/
- Drizzle ORM docs: https://orm.drizzle.team
- [[Reference Repos - Backends and APIs]]: real codebases with these patterns.
- [[Architecture Case Studies - Web, Backend and SaaS]]: Shopify's modular monolith data ownership.

## Sources

- https://learn.microsoft.com/en-us/ef/core/saving/concurrency: concurrency tokens and `DbUpdateConcurrencyException`, from memory (not re-fetched 2026-12-01).
- https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html: `selectinload`, `lazy="raise"`, from memory.
- https://orm.drizzle.team/docs/transactions: Drizzle transaction API, from memory.
- https://www.sqlite.org/lang_transaction.html: `BEGIN IMMEDIATE` semantics, from memory.

## Related

- [[Architecture Styles for Small Apps]] · [[Domain Modelling for Apps]] · [[Design Patterns That Matter in Apps]]
- [[Composition Roots and Dependency Injection Design]]: DbContext lifetimes in desktop apps
- [[Event-Driven Design Inside an App]]: outbox
- [[Sync and Conflict Resolution as Architecture]]: what to do after a 409
- [[Schema Design Indexes and Migrations]] · [[SQL as a Language Cheat Sheet]] · [[Databases SQL Engines and NoSQL]]
- [[DataStores, Session Locking and ProfileStore]] · [[Long-Running Workflows, Sagas and Durable Execution]]
- [[Software Architecture MOC]]
