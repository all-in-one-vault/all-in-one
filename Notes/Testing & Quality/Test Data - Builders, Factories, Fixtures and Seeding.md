---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, test-data, builders, factories, fixtures, seeding, faker, bogus, factory-boy, database]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How to create test data that keeps tests short, readable and deterministic: test data builders and object mothers, factories with Bogus 35, fishery + Faker.js 10, factory_boy and polyfactory, fixed seeds, unique sequences, nasty-value catalogues, database isolation (transactions, Respawn 7, template databases, containers), dev/staging seed scripts, golden files, and why production data stays out of tests, with tested C#, TypeScript and Python examples and a Luau profile builder."
use-when: ["tests have long setup blocks or copy-pasted JSON", "choosing a factory/fake-data library for .NET, TypeScript or Python", "resetting a database between integration tests", "writing an idempotent seed script for local development, staging or a demo", "tests are flaky because of random data, time or shared state"]
stack: [csharp, dotnet, bogus, respawn, typescript, fishery, faker-js, python, factory-boy, polyfactory, pytest, postgres, sqlite, luau]
level: intermediate
verified: 2026-12-01
---

# Test Data - Builders, Factories, Fixtures and Seeding

Most slow, unreadable or flaky test suites have a test-data problem rather than a framework problem. Tests that build a 40-field object by hand hide the one field that matters; tests that share one big fixture break each other; tests that use unseeded random data fail once a week; tests that run against a copy of production leak personal data. The fix is a small set of habits: **build objects with defaults and override only what the test is about, make randomness reproducible, give each test its own clean data, and keep seed data for humans separate from fixtures for tests.**

> [!summary] TL;DR
> - **Builder or factory per important type**, with valid defaults. A test reads `AUser().WithRole(Admin).Build()` or `userFactory.build({ role: "admin" })`: only what matters is visible.
> - Libraries (checked 2026-12-01): **.NET** Bogus 35.6.5 (+ your own builders); **TypeScript** fishery 2.4.0 + @faker-js/faker 10.6.0; **Python** factory_boy 3.3.3 or polyfactory 3.5.0 (Pydantic/dataclasses) + Faker 40.63.0; **database reset** Respawn 7.0.0 (.NET).
> - **Determinism:** fixed seeds for fake data, sequences for unique fields, an injected clock. Log the seed when you use random data so a failure can be replayed.
> - **Isolation:** each test creates what it needs. Reset with a transaction rollback (fast), Respawn/truncate (works across connections), a template database clone, or a fresh container per class.
> - **Seed scripts** (local dev, demo, staging) are idempotent, deterministic and separate from test fixtures. **No production data in tests**; if you must reproduce a production bug, minimise and anonymise the record first.
> - Keep a **nasty-values** list (empty, very long, emoji, RTL, combining marks, zero/negative money, leap day, DST boundaries, ids above 2^53) and feed it into builders.

## Use this note when

- Tests are long because of setup, or break whenever a model gains a field.
- You need fake but realistic data for tests, demos or load tests.
- Integration tests interfere with each other through the database.
- You are writing a seed script for development or a staging environment.
- **Read instead:** fakes and mocks for services (not data) → [[Test Doubles Mocking and OS Seams]]; real-database integration tests and Testcontainers → [[Integration Tests with SQLite and Testcontainers]]; generated inputs that search for bugs → [[Property-Based Testing and Fuzzing]]; approved output files → [[Snapshot Testing with Verify]]; personal-data rules → [[GDPR and Data Protection for Small Apps]].

## 1. The patterns

| Pattern | What it is | Use for | Watch out |
|---|---|---|---|
| **Inline literal** | `new User("a@b.c", ...)` in the test | Tiny value objects | Breaks when constructors change |
| **Object Mother** | `TestUsers.Admin()` returning a canned object | A few named personas reused everywhere | Grows into dozens of near-duplicates ("AdminWithExpiredTrialAndTwoInvoices") |
| **Test Data Builder** | Fluent builder with defaults, `.WithX()` overrides | Domain objects with many fields and invariants | Hand-written code to maintain (small, worth it) |
| **Factory (library)** | `factory.build(overrides)`, sequences, associations, traits | TS/Python models, ORM entities, API payloads | Hidden defaults that tests depend on implicitly |
| **Fake data generator** | Faker / Bogus produce names, emails, addresses | Realistic-looking values, demo data, load tests | Must be seeded; locale-dependent output |
| **Fixture file** | JSON/YAML/SQL file loaded by tests | Large realistic documents (imports, API responses) | Drifts from the schema; review on change |
| **Golden / snapshot file** | Expected output stored on disk | Exports, rendered text, CLI output | Approve changes deliberately ([[Snapshot Testing with Verify]]) |
| **Seed script** | Idempotent script that fills a dev/staging DB | Local development, demos, manual QA, scan environments | Not for unit tests |

Rule of thumb: **builders for domain objects, factories for persistence and payloads, Faker only for values whose content doesn't matter, fixture files only when the shape is large and real.**

## 2. Determinism

| Source of randomness | Fix |
|---|---|
| Fake data | Seed per test (or per suite) and print the seed on failure |
| Unique fields | Sequences (`user-1@test.example`, `user-2@...`) rather than random strings |
| Time | Inject a clock (`TimeProvider` in .NET, a `now` parameter, `vi.useFakeTimers`, `freezegun`/`time-machine` in Python) |
| GUIDs/UUIDs | Inject an id generator, or assert shape not value |
| Ordering | Explicit `ORDER BY` in queries under test; sort before comparing collections |
| Locale / time zone | Set `TZ=UTC` and a fixed culture in CI; test other zones explicitly |
| Parallel tests | No shared mutable fixtures; unique data per test (sequences, per-test tenant) |

## 3. The nasty-values catalogue

Keep one shared list and use it in builders' "edge" presets and in parameterised tests.

| Kind | Values |
|---|---|
| Strings | `""`, `" "`, 1 char, max length, max length + 1, 10,000 chars |
| Unicode | `"Zoë"`, `"José"` (NFC) vs `"José"` (NFD), `"李小龍"`, `"עברית"` (RTL), `"👩‍👩‍👧‍👦"` (ZWJ emoji), `"‮evil"` (RTL override), zero-width space |
| Injection-looking | `"Robert'); DROP TABLE users;--"`, `"<script>alert(1)</script>"`, `"=HYPERLINK(...)"` (CSV formula), `"../../etc/passwd"` |
| Numbers | 0, -1, 1, max int, max int + 1 (where the language allows), `NaN`, `Infinity`, `0.1 + 0.2`, ids above 2^53 (Discord/Twitter snowflakes) |
| Money | 0, negative (refund), smallest unit (1 cent / 1 yen), currencies with 0 and 3 decimals (JPY, KWD) |
| Dates | 29 Feb, 31 Dec 23:59:59, DST start/end in Europe/London and America/New_York, Unix epoch, year 2038, far future |
| Emails | Plus addressing `a+b@x.example`, subdomains, uppercase, IDN domains |
| Collections | empty, one, exactly the page size, page size + 1, 10,000 |

Use reserved example domains (`example.com`, `example.org`, `.test`, `.invalid`) for fake emails and URLs so a test can never email a real person.

## 4. .NET: builder + Bogus + Respawn

Builder and Bogus part ran on 2026-12-01 (.NET SDK 10.0.404, `net10.0`, Bogus 35.6.5, xunit.v3 4.0.3, run as a test executable): 6 test cases passed (3 facts + 3 theory rows), including the same seed producing identical customers across two runs. The Respawn part was not run (needs a database).

```csharp
// Domain.cs — a small domain to build
public enum Plan { Free, Pro, Team }

public sealed record Customer(Guid Id, string Email, string DisplayName, Plan Plan,
                              DateTimeOffset CreatedAt, DateTimeOffset? TrialEndsAt, string Country);
```

```csharp
// CustomerBuilder.cs — hand-written builder with valid defaults and deterministic sequences
public sealed class CustomerBuilder
{
    private static int _seq;
    private Guid _id = Guid.NewGuid();
    private string _email;
    private string _name;
    private Plan _plan = Plan.Free;
    private DateTimeOffset _created = new(2026, 1, 15, 9, 0, 0, TimeSpan.Zero);
    private DateTimeOffset? _trialEnds;
    private string _country = "GB";

    public CustomerBuilder()
    {
        int n = Interlocked.Increment(ref _seq);
        _email = $"customer-{n}@test.example";
        _name = $"Customer {n}";
    }

    public static CustomerBuilder ACustomer() => new();

    public CustomerBuilder WithId(Guid id) { _id = id; return this; }
    public CustomerBuilder WithEmail(string e) { _email = e; return this; }
    public CustomerBuilder Named(string n) { _name = n; return this; }
    public CustomerBuilder OnPlan(Plan p) { _plan = p; return this; }
    public CustomerBuilder CreatedAt(DateTimeOffset t) { _created = t; return this; }
    public CustomerBuilder InTrialUntil(DateTimeOffset t) { _trialEnds = t; _plan = Plan.Pro; return this; }
    public CustomerBuilder From(string iso2) { _country = iso2; return this; }

    public Customer Build()
    {
        if (_trialEnds is { } t && t <= _created) throw new InvalidOperationException("trial must end after creation");
        return new Customer(_id, _email, _name, _plan, _created, _trialEnds, _country);
    }

    public static implicit operator Customer(CustomerBuilder b) => b.Build();
}
```

```csharp
// CustomerFaker.cs — Bogus for realistic values; seeded so output is repeatable
using Bogus;

public static class CustomerFaker
{
    public static Faker<Customer> Create(int seed) =>
        new Faker<Customer>("en_GB")
            .UseSeed(seed)
            .CustomInstantiator(f => new Customer(
                Id: f.Random.Guid(),
                Email: f.Internet.Email(provider: "test.example"),   // never a real domain
                DisplayName: f.Name.FullName(),
                Plan: f.PickRandom<Plan>(),
                CreatedAt: new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero).AddMinutes(f.Random.Int(0, 300_000)),
                TrialEndsAt: null,
                Country: f.PickRandom("GB", "US", "DE", "FR", "IE", "NL")));
}
```

```csharp
// CustomerDataTests.cs — xUnit v3
using Xunit;
using static CustomerBuilder;

public class CustomerDataTests
{
    [Fact]
    public void Builder_defaults_are_valid_and_unique()
    {
        Customer a = ACustomer(), b = ACustomer();
        Assert.NotEqual(a.Email, b.Email);
        Assert.Equal(Plan.Free, a.Plan);
    }

    [Fact]
    public void Trial_sets_pro_and_rejects_impossible_dates()
    {
        var created = new DateTimeOffset(2026, 3, 1, 0, 0, 0, TimeSpan.Zero);
        Customer c = ACustomer().CreatedAt(created).InTrialUntil(created.AddDays(14));
        Assert.Equal(Plan.Pro, c.Plan);
        Assert.Throws<InvalidOperationException>(() => ACustomer().CreatedAt(created).InTrialUntil(created).Build());
    }

    [Fact]
    public void Same_seed_same_customers()
    {
        var first = CustomerFaker.Create(1234).Generate(5);
        var second = CustomerFaker.Create(1234).Generate(5);
        Assert.Equal(first, second);                       // records compare by value
        Assert.All(first, c => Assert.EndsWith("@test.example", c.Email));
    }

    [Theory]
    [InlineData("")]
    [InlineData("👩‍👩‍👧‍👦")]
    [InlineData("‮evil")]
    public void Builder_accepts_nasty_names_for_edge_tests(string name)
        => Assert.Equal(name, ACustomer().Named(name).Build().DisplayName);
}
```

Database reset with Respawn (integration tests against Postgres or SQL Server):

Not run — check before use. Respawn 7.0.0 (NuGet, 2025-11-30); API names as in earlier 6.x versions (**unverified** for 7.0).

```csharp
// DatabaseFixture.cs — reset between tests without recreating the schema
using Npgsql;
using Respawn;

public sealed class DatabaseFixture : IAsyncLifetime
{
    public string ConnectionString { get; } = Environment.GetEnvironmentVariable("TEST_DB")!;
    private Respawner _respawner = null!;

    public async ValueTask InitializeAsync()
    {
        await using var conn = new NpgsqlConnection(ConnectionString);
        await conn.OpenAsync();
        // Apply migrations here (once per run), then:
        _respawner = await Respawner.CreateAsync(conn, new RespawnerOptions
        {
            DbAdapter = DbAdapter.Postgres,
            SchemasToInclude = ["public"],
            TablesToIgnore = ["__EFMigrationsHistory"],   // keep migration history and reference data tables
        });
    }

    public async Task ResetAsync()
    {
        await using var conn = new NpgsqlConnection(ConnectionString);
        await conn.OpenAsync();
        await _respawner.ResetAsync(conn);
    }

    public ValueTask DisposeAsync() => ValueTask.CompletedTask;
}
```

## 5. TypeScript: fishery + Faker.js

Ran on 2026-12-01 under Node 26.13.1 with Vitest 5.1.2, fishery 2.4.0 and @faker-js/faker 10.6.0: 4 tests passed (sequences, traits via params, associations, seeded repeatability).

```ts
// tests/factories.ts
import { Factory } from "fishery";
import { faker } from "@faker-js/faker";

export type Guild = { id: string; name: string; locale: string; premium: boolean };
export type Member = { id: string; guildId: string; username: string; roles: string[]; joinedAt: Date; balance: number };

// Snowflake-like ids as strings (never JS numbers).
const snowflake = (n: number) => (1_100_000_000_000_000_000n + BigInt(n)).toString();

export const guildFactory = Factory.define<Guild>(({ sequence }) => ({
  id: snowflake(sequence),
  name: `Test Guild ${sequence}`,
  locale: "en-GB",
  premium: false,
}));

class MemberFactory extends Factory<Member> {
  admin() { return this.params({ roles: ["admin"] }); }
  rich(amount = 1_000_000) { return this.params({ balance: amount }); }
}

export const memberFactory = MemberFactory.define(({ sequence, associations }) => ({
  id: snowflake(10_000 + sequence),
  guildId: associations.guildId ?? guildFactory.build().id,
  username: faker.internet.username().toLowerCase(),
  roles: [],
  joinedAt: new Date(Date.UTC(2026, 0, 1) + sequence * 60_000),
  balance: 0,
}));
```

```ts
// tests/factories.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { faker } from "@faker-js/faker";
import { guildFactory, memberFactory } from "./factories.js";

beforeEach(() => {
  faker.seed(42);
  guildFactory.rewindSequence();
  memberFactory.rewindSequence();
});

describe("factories", () => {
  it("gives unique ids via sequences", () => {
    const [a, b] = memberFactory.buildList(2);
    expect(a.id).not.toBe(b.id);
    expect(typeof a.id).toBe("string");
  });

  it("supports traits", () => {
    const m = memberFactory.admin().rich(500).build();
    expect(m.roles).toEqual(["admin"]);
    expect(m.balance).toBe(500);
  });

  it("links associations", () => {
    const g = guildFactory.build({ premium: true });
    const members = memberFactory.buildList(3, {}, { associations: { guildId: g.id } });
    expect(members.every((m) => m.guildId === g.id)).toBe(true);
  });

  it("is repeatable with the same seed", () => {
    const first = memberFactory.buildList(3).map((m) => m.username);
    faker.seed(42); memberFactory.rewindSequence();
    const second = memberFactory.buildList(3).map((m) => m.username);
    expect(second).toEqual(first);
  });
});
```

For persistence, fishery's `onCreate` hook can insert into the database (`factory.create()`), so integration tests read `await memberFactory.create({ balance: 100 })`. Keep `build()` for unit tests.

## 6. Python: factory_boy and polyfactory

Ran on 2026-12-01 on Python 3.15.0 with factory_boy 3.3.3, polyfactory 3.5.0 and pytest 9.2.0 in a fresh venv: 4 tests passed.

```python
# tests/factories.py
import dataclasses
import datetime as dt

import factory
from polyfactory.factories import DataclassFactory

@dataclasses.dataclass
class Player:
    user_id: int
    name: str
    level: int
    coins: int
    created_at: dt.datetime
    banned: bool = False

class PlayerFactory(factory.Factory):
    """factory_boy: explicit defaults, sequences and traits."""
    class Meta:
        model = Player

    user_id = factory.Sequence(lambda n: 1_000_000 + n)
    name = factory.Faker("user_name")
    level = 1
    coins = 0
    created_at = factory.Sequence(lambda n: dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc) + dt.timedelta(minutes=n))

    class Params:
        veteran = factory.Trait(level=50, coins=25_000)
        banned_player = factory.Trait(banned=True)

class AnyPlayer(DataclassFactory[Player]):
    """polyfactory: generates every field from type hints (good for 'any valid object' tests)."""
    __random_seed__ = 7
```

```python
# tests/test_factories.py
import factory.random

from tests.factories import AnyPlayer, PlayerFactory

def setup_function():
    factory.random.reseed_random("tests")      # makes factory.Faker values repeatable
    PlayerFactory.reset_sequence()

def test_sequences_are_unique():
    a, b = PlayerFactory.build_batch(2)
    assert a.user_id != b.user_id

def test_traits():
    p = PlayerFactory.build(veteran=True)
    assert (p.level, p.coins) == (50, 25_000)

def test_repeatable_names():
    first = [p.name for p in PlayerFactory.build_batch(3)]
    factory.random.reseed_random("tests")
    PlayerFactory.reset_sequence()
    assert [p.name for p in PlayerFactory.build_batch(3)] == first

def test_polyfactory_builds_valid_types():
    p = AnyPlayer.build()
    assert isinstance(p.user_id, int) and isinstance(p.name, str)
```

With SQLAlchemy, use `factory.alchemy.SQLAlchemyModelFactory` with the test session; with Django, `factory.django.DjangoModelFactory`. Combine with a per-test transaction fixture that rolls back.

## 7. Database isolation strategies

| Strategy | Speed | Works when | Breaks when |
|---|---|---|---|
| **Transaction per test, rollback** | Fastest | Code under test uses the same connection/transaction | Code opens its own connections, commits, or uses background jobs |
| **Truncate / Respawn between tests** | Fast (ms to low seconds) | Any number of connections | Tests run in parallel against one DB |
| **Template database clone** (Postgres `CREATE DATABASE test_n TEMPLATE test_template`) | Fast per test class | Parallel tests, each with its own DB | Template must have no active connections |
| **Schema per test** | Medium | Parallel tests in one DB | ORMs that hard-code schema names |
| **Container per test class** (Testcontainers) | Slower start, very isolated | Realistic engine versions, parallel classes | Too slow per test; reuse per class |
| **SQLite in-memory per test** | Fastest | SQLite in production, or logic-only tests | Postgres-specific SQL, concurrency semantics differ |

Also: reference data (countries, plans, item catalogues) is part of migrations or a fixed seed and excluded from resets.

## 8. Seed scripts for humans (dev, demo, staging, scan environments)

| Rule | Why |
|---|---|
| Idempotent (upsert by natural key) | Can run on every start without duplicates |
| Deterministic (fixed seed, fixed ids for well-known accounts) | Docs and screenshots stay valid; bug reports reproducible |
| Personas, not volume first (`free-user`, `trial-ending-tomorrow`, `team-admin`, `banned-user`) | Manual QA can jump to interesting states |
| Optional volume mode (`--scale 10000`) | Load tests, pagination, performance |
| Fake emails on reserved domains, passwords from environment variables or generated and printed locally | Never real people; never secrets in the repo |
| Refuses to run against production (checks env name and host) | Disaster prevention |
| Same builders/factories as tests where possible | One source of valid defaults |

Example persona table for a SaaS: free user with no data; trial ending in 1 day; paying team with 3 seats used of 5; admin with an overdue invoice; user with 10,000 records for pagination; user with Unicode and RTL names.

## 9. Production data

Do not copy production databases into tests or developer laptops. It is personal data (GDPR/UK GDPR in the UK and EU; state privacy laws in the US) and it makes tests depend on accidents. When a production bug needs real data:

1. Extract only the records involved.
2. Minimise: remove unrelated fields and rows.
3. Anonymise: replace names, emails, ids and free text, keeping the shape that triggers the bug (length, Unicode, nulls).
4. Turn it into a builder call or a small fixture file, with a comment linking the issue.

## Decision guide

| Situation | Choose |
|---|---|
| C# domain objects with invariants | Hand-written builder (section 4); Bogus only for filler values |
| C# EF Core integration tests | Builders → `DbContext.Add` in an arrange helper; Respawn between tests, or a transaction per test when the code under test uses the same `DbContext` |
| TypeScript API payloads and DB rows | fishery factories (`build` for units, `create` with `onCreate` for integration) |
| Python with Django or SQLAlchemy | factory_boy model factories + transaction-rollback fixture |
| Python with Pydantic models or dataclasses, "any valid object" | polyfactory |
| Roblox / Luau | Small builder module per data shape (worked example 1) |
| Godot / Unity save data | Builder that produces save dictionaries per schema version; golden save files for migration tests ([[Testing in Game Engines]]) |
| Large real-world documents (imports, API responses) | Small anonymised fixture files validated against a schema |
| Load or pagination tests | Factories in volume mode, seeded, inserted in batches |
| Manual QA, demos, store review accounts | Persona seed script (worked example 2) |

## Quick reference

| Library | Seed | Sequence / unique | Override | Variants |
|---|---|---|---|---|
| Bogus (C#) | `new Faker<T>().UseSeed(n)` | `f.IndexFaker` / your own counter | `RuleFor` / `CustomInstantiator` | `RuleSet("name", ...)` |
| Builder (C#) | n/a (no randomness) | `Interlocked.Increment` counter | `.WithX()` methods | Extra methods (`InTrialUntil`) |
| @faker-js/faker 10 | `faker.seed(n)` | `faker.helpers.unique` was removed in v9 (**unverified** current status; use sequences) | n/a | Locales via `new Faker({ locale })` |
| fishery | via Faker seed | `sequence` param; `rewindSequence()` | `build(params)` | Subclass methods returning `this.params(...)`; `associations` |
| factory_boy | `factory.random.reseed_random(x)` | `factory.Sequence`; `reset_sequence()` | `build(field=...)` | `class Params` + `factory.Trait` |
| polyfactory | `__random_seed__` | n/a | `build(field=...)` | Field overrides on the factory class |
| Faker (Python) | `Faker.seed(n)` | `fake.unique.x()` | n/a | Locales `Faker("en_GB")` |
| Respawn | n/a | n/a | `RespawnerOptions` | `TablesToIgnore`, `SchemasToInclude` |

## What great looks like

- [ ] Each important type has one builder or factory with valid defaults.
- [ ] Tests override only the fields they assert on.
- [ ] Fake data seeded; seed printed on failure; sequences for unique fields; clock injected.
- [ ] Nasty-values catalogue shared and used in parameterised tests.
- [ ] DB isolation strategy chosen per suite; reference data preserved.
- [ ] Fixture files small, reviewed, schema-validated in a test.
- [ ] Seed script idempotent, deterministic, persona-based, and refuses production.
- [ ] Fake emails and URLs use reserved domains.
- [ ] No production data in the repo or test databases.

## Worked example 1: a Roblox game's player profiles (Luau)

Testing an inventory, rebirth or daily-reward system ([[Testing Roblox Games]]) needs player profiles in many states. A builder keeps specs short and the schema in one place.

Not run — check before use.

```lua
--!strict
-- ProfileBuilder.luau — test helper for Jest-Lua or Lune specs
local ProfileBuilder = {}
ProfileBuilder.__index = ProfileBuilder

export type Profile = {
	schemaVersion: number,
	coins: number,
	gems: number,
	rebirths: number,
	inventory: { [string]: number },
	lastDailyClaim: number,      -- unix seconds
	purchaseIds: { [string]: boolean },
}

local nextId = 0

function ProfileBuilder.new()
	nextId += 1
	local self = setmetatable({}, ProfileBuilder)
	self.userId = 1_000_000 + nextId
	self.profile = {
		schemaVersion = 3,
		coins = 0,
		gems = 0,
		rebirths = 0,
		inventory = {},
		lastDailyClaim = 0,
		purchaseIds = {},
	} :: Profile
	return self
end

function ProfileBuilder:withCoins(n: number) self.profile.coins = n; return self end
function ProfileBuilder:withRebirths(n: number) self.profile.rebirths = n; return self end
function ProfileBuilder:withItem(id: string, count: number?) self.profile.inventory[id] = (self.profile.inventory[id] or 0) + (count or 1); return self end
function ProfileBuilder:claimedDailyAt(t: number) self.profile.lastDailyClaim = t; return self end
function ProfileBuilder:withProcessedPurchase(purchaseId: string) self.profile.purchaseIds[purchaseId] = true; return self end
function ProfileBuilder:asSchemaVersion(v: number) self.profile.schemaVersion = v; return self end   -- for migration tests

function ProfileBuilder:build(): (number, Profile)
	return self.userId, table.clone(self.profile)
end

return ProfileBuilder
```

Specs then read like the rules: `local userId, p = ProfileBuilder.new():withCoins(99):build()` → "cannot rebirth below 100 coins"; `ProfileBuilder.new():withProcessedPurchase("abc"):build()` → "ProcessReceipt with purchase abc grants nothing twice"; `:asSchemaVersion(1)` → migration to v3 keeps coins. Combine with the fault-injecting DataStore in [[Fault Injection and Resilience Testing]].

## Worked example 2: a mobile app backend with demo and QA personas (TypeScript seed script)

A habit-tracker mobile app ([[Mobile App Build Walkthrough with Expo]]) has a Node/Postgres backend. The team wants: unit tests with factories, a local seed for developers, and a staging seed with personas for testers and store reviewers (Apple and Google reviewers need a working demo account).

Not run — check before use.

```ts
// scripts/seed.ts — idempotent, deterministic, refuses production
import postgres from "postgres";
import { faker } from "@faker-js/faker";

const env = process.env.APP_ENV ?? "local";
if (env === "production" || /prod/i.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("Refusing to seed a production database");
}
const sql = postgres(process.env.DATABASE_URL!);
faker.seed(20261201);

const personas = [
  { key: "new-user",        email: "new@demo.test",        streak: 0,   habits: 0 },
  { key: "streak-29",       email: "streak29@demo.test",   streak: 29,  habits: 3 },   // milestone tomorrow
  { key: "lapsed-30-days",  email: "lapsed@demo.test",     streak: 0,   habits: 5 },
  { key: "power-user",      email: "power@demo.test",      streak: 400, habits: 40 },  // pagination, perf
  { key: "unicode",         email: "unicode@demo.test",    streak: 3,   habits: 2, name: "Zoë 李 עברית 👩‍👩‍👧‍👦" },
  { key: "store-reviewer",  email: "review@demo.test",     streak: 12,  habits: 4 },
] as const;

for (const p of personas) {
  const [user] = await sql`
    INSERT INTO users (seed_key, email, display_name)
    VALUES (${p.key}, ${p.email}, ${"name" in p ? p.name : faker.person.firstName()})
    ON CONFLICT (seed_key) DO UPDATE SET email = EXCLUDED.email
    RETURNING id`;
  await sql`DELETE FROM habits WHERE user_id = ${user.id}`;           // reset this persona's data
  for (let i = 0; i < p.habits; i++) {
    await sql`
      INSERT INTO habits (user_id, title, current_streak, created_at)
      VALUES (${user.id}, ${faker.helpers.arrayElement(["Read", "Walk", "Stretch", "Journal", "Water"]) + " " + (i + 1)},
              ${i === 0 ? p.streak : faker.number.int({ min: 0, max: 30 })},
              ${new Date(Date.UTC(2026, 0, 1) + i * 86_400_000)})`;
  }
}
// Passwords: set via the app's own auth flow or a magic link in staging; never stored in this script.
console.log(`Seeded ${personas.length} personas into ${env}`);
await sql.end();
```

The same persona keys appear in the QA checklist ([[Beta Testing and Manual QA]]) and the scan environment for [[DAST and Security Scanning of Your Own Web App]]. Unit tests use factories, not this script.

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| Builds full objects inline in every test | Noise hides intent; every model change breaks many tests | Builders/factories with defaults |
| Unseeded Faker | Flaky failures nobody can reproduce | Seed and log the seed |
| Random emails on real-looking domains | Tests or seeds can email real people | Reserved domains (`.test`, `example.com`) |
| One giant shared fixture | Tests depend on each other; order-dependent failures | Each test builds its own data |
| Asserts on Faker output ("name is John Smith") | Breaks on library upgrades | Assert on what the test set explicitly |
| Copies production DB for "realistic tests" | Personal data exposure; non-deterministic | Personas + anonymised minimal records |
| Seed script without production guard | Wipes or pollutes live data | Environment and host checks |
| Snowflake ids as numbers in JS factories | Precision loss above 2^53 | Strings or `bigint` |
| Factories that hit the DB in unit tests | Slow suite | `build()` for units, `create()` for integration |

## FAQ

**Builder or factory library?** In C#, hand-written builders (with Bogus for values) are idiomatic and type-safe. In TypeScript and Python, a factory library saves code and adds sequences, traits and associations.

**Object Mother or builder?** Start with builders; add a few named mothers (`TestCustomers.TrialEndingTomorrow()`) built from builders when many tests share a persona.

**How much fake data for load tests?** Enough to match production cardinality (rows per user, index sizes). Generate it with the same factories in volume mode and seed it once per environment ([[Load and Soak Testing for Backends]]).

**Should fixture JSON be generated?** Prefer capturing a real (anonymised) response once and checking it against the schema in a test, so drift is caught ([[Contract Testing Between App and Your Own API]]).

**What about property-based testing?** Builders give one example; property tests generate many. Use generator libraries (CsCheck, fast-check, Hypothesis) for searching edge cases, builders for readable examples ([[Property-Based Testing and Fuzzing]]).

## Pitfalls

| Pitfall | Fix |
|---|---|
| Static sequence counters collide across parallel test classes | Use `Interlocked.Increment`, or include a per-test prefix |
| Builders silently produce invalid objects | Validate in `Build()`; test the builder's defaults |
| Faker locale changes output on CI machines | Pass the locale explicitly |
| Respawn deletes reference data | `TablesToIgnore` for reference tables |
| Transaction-rollback tests pass but production code commits separately | Use truncate/Respawn for code that opens its own connections |
| Seed script slowly drifts from migrations | Run the seed in CI after migrations |
| Test data with times in local time | UTC everywhere; explicit zones in tests that need them |

## Unverified / changes fast

- Versions read from NuGet, npm and PyPI on 2026-12-01: Bogus 35.6.5, AutoBogus 2.13.1, Respawn 7.0.0, @faker-js/faker 10.6.0, fishery 2.4.0, factory_boy 3.3.3, polyfactory 3.5.0, Faker 40.63.0.
- Respawn 7.0 option and method names (from 6.x usage); polyfactory `__random_seed__` behaviour beyond the test above; fishery `onCreate` usage.
- The Luau builder and the TypeScript seed script were not run.

## Real-world references

- Integration test setup and containers: [[Integration Tests with SQLite and Testcontainers]].
- Templates whose test projects these builders slot into: [[Template - .NET Solution Conventions]], [[Template - Next.js SaaS App]], [[Template - Python FastAPI Service]], [[Template - Roblox Rojo Project]].
- Definition-of-done items for tests: [[Definition of Done Checklists per App Type]].

## Sources

- Bogus (`UseSeed`, `CustomInstantiator`): https://github.com/bchavez/Bogus — 35.6.5 on NuGet checked 2026-12-01; API confirmed by running the tests.
- Respawn: https://github.com/jbogard/Respawn — v7.0.0 release (2025-11-30) checked 2026-12-01.
- fishery: https://github.com/thoughtbot/fishery — 2.4.0 on npm checked 2026-12-01; API confirmed by running the tests.
- Faker.js: https://fakerjs.dev — 10.6.0 on npm checked 2026-12-01.
- factory_boy: https://factoryboy.readthedocs.io — 3.3.3 on PyPI checked 2026-12-01.
- polyfactory: https://polyfactory.litestar.dev — 3.5.0 on PyPI checked 2026-12-01.
- RFC 2606 / RFC 6761 reserved domain names (`example`, `.test`, `.invalid`) — not re-fetched.

## Related

- [[Test Doubles Mocking and OS Seams]] · [[Integration Tests with SQLite and Testcontainers]]
- [[Property-Based Testing and Fuzzing]] · [[Snapshot Testing with Verify]]
- [[Unit Testing in .NET]] · [[Testing TypeScript, Python and Rust Code]] · [[Testing Roblox Games]]
- [[Testing Discord Bots]] · [[Fault Injection and Resilience Testing]] · [[DAST and Security Scanning of Your Own Web App]]
- [[Solo Developer Testing Strategy]] · [[Testing & Quality MOC]]
