---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, api, contract-testing, pact, openapi, versioning]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Keep shipped desktop, mobile and extension clients working while your own API changes: OpenAPI snapshot and breaking-change diffs, response schema and snapshot tests, Pact consumer-driven contracts (PactNet 5, Pact JS V4) verified against every client version still in the wild, plus versioning and deprecation rules."
use-when: ["changing an API that old app versions still call", "adding a test that fails when the server breaks a client", "choosing between Pact, OpenAPI diffing and snapshot tests", "versioning or deprecating an API endpoint", "keeping a fake server in client tests honest"]
stack: [csharp, dotnet, aspnetcore, xunit, pactnet, typescript, pact-js, openapi, verify, github-actions]
level: intermediate
verified: 2026-11-28
---

# Contract Testing Between App and Your Own API

> [!summary] TL;DR
> - A solo dev's real risk is **old clients**: the desktop app, phone app or extension from three versions ago is still installed and still calls your API. Contract tests prove the server still serves what those clients need.
> - Cheapest layer (do it first): **commit the generated OpenAPI document**, snapshot-test it with Verify, and run **`oasdiff breaking`** in CI so removed fields, new required inputs or changed types fail the build.
> - Second layer: **response snapshot tests** of key endpoints through `WebApplicationFactory`, with IDs and dates scrubbed ([[Snapshot Testing with Verify]]).
> - Strongest layer: **Pact** consumer-driven contracts. Each client's tests write a pact file of exactly what it uses; the API verifies **every pact from every supported client version**. PactNet **5.0.1** (Pact spec V4) and Pact JS (`PactV4`). Provider verification needs a **real TCP server**, not the in-memory `TestServer`.
> - Versioning rules: **additive only** within a version, clients are **tolerant readers**, breaking changes go to `/v2` and `/v1` lives until the oldest supported client is gone. Announce with `Deprecation` and `Sunset` headers.

## Use this note when

- You own both ends: a WPF/WinUI app, MAUI/Expo/Flutter companion, browser extension or Roblox game (via HTTP) talking to your own ASP.NET Core or Node API.
- A server deploy broke an older client, or you're scared it will.
- Your client tests use a fake server and you need it to stay true.
- **Read instead:** designing the API → [[API Styles and Realtime]] and [[ASP.NET Core Minimal API Zero to Deployed]]; integration tests with a real DB → [[Integration Tests with SQLite and Testcontainers]]; contract tests for OS seams and fakes inside one app → [[Test Doubles Mocking and OS Seams]]; load → [[Load and Soak Testing for Backends]]; security of the API → [[API Security Hardening Checklist]]; release notes and version numbers → [[Versioning, Changelogs and Release Notes]].

## Why unit and integration tests don't catch this

Your API's integration tests check that the server does what **the server code** says. Your client's tests use a fake that does what **you remember** the server does. Neither notices when you rename `expiresAt` to `expiry`: both test suites pass, and every installed client breaks. A contract test sits between them.

| Client type | How long old versions live | Risk |
|---|---|---|
| Web frontend | Minutes (next page load) | Low; deploy together |
| Desktop app with auto-update | Days to weeks; some users disable updates for months | High |
| Mobile app | Weeks to months (store review, users not updating) | High |
| Browser extension | Days (stores auto-update) but reviews can delay a fix | Medium |
| Roblox game calling your API | Old servers keep running until shut down | Medium |
| Third-party integrations, CLI scripts | Forever | Very high |

## The layers

| Layer | Catches | Misses | Cost |
|---|---|---|---|
| OpenAPI snapshot + breaking diff | Removed endpoints/fields, type changes, new required params, enum value removal | Behaviour changes, fields the doc doesn't describe, anything if the doc is wrong | Very low |
| Generated typed client compiled in the client repo | Client code using fields that no longer exist | Runtime-only differences | Low |
| Response snapshots | Any change in actual JSON output, including undocumented fields and formats | Whether a client cares about the change | Low |
| Schema validation of real responses | Server returning something its own spec doesn't allow | Spec drifting from what clients use | Low |
| Pact (consumer-driven) | Exactly the fields, statuses and headers each client version uses | Endpoints no client uses yet | Medium |
| Schemathesis / fuzzing against the spec | 500s and spec violations on odd inputs | Client needs | Low to run |

Solo default: **OpenAPI snapshot + oasdiff + a handful of response snapshots** for every API. Add **Pact** once you have a long-lived client (desktop or mobile) in the wild with more than one supported version.

## Layer 1: OpenAPI as a committed, diffed artefact

ASP.NET Core 9+ generates OpenAPI with `Microsoft.AspNetCore.OpenApi` (`AddOpenApi` / `MapOpenApi`); .NET 10 generates OpenAPI 3.1 by default (**unverified** for .NET 11 changes).

Not run — check before use.
```csharp
// Program.cs (API)
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();            // document name "v1"
var app = builder.Build();
app.MapOpenApi();                         // GET /openapi/v1.json

var v1 = app.MapGroup("/api/v1");
v1.MapGet("/licence/status", (ClaimsPrincipal user, LicenceService svc) => svc.GetStatus(user))
  .WithName("GetLicenceStatus")
  .Produces<LicenceStatusDto>(StatusCodes.Status200OK)
  .ProducesProblem(StatusCodes.Status401Unauthorized);
app.Run();

public sealed record LicenceStatusDto(string Plan, DateTimeOffset ExpiresAt, int Seats, string[] Features);
public partial class Program;             // for WebApplicationFactory
```

### Snapshot the document

Not run — check before use.
```csharp
// tests/Api.ContractTests/OpenApiDocumentTests.cs
using Microsoft.AspNetCore.Mvc.Testing;
using VerifyXunit;
using Xunit;

public sealed class OpenApiDocumentTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task OpenApi_document_matches_approved_snapshot()
    {
        var client = factory.CreateClient();
        var json = await client.GetStringAsync("/openapi/v1.json");

        // Also write it where CI's oasdiff step will find it
        Directory.CreateDirectory("artifacts");
        await File.WriteAllTextAsync("artifacts/openapi.v1.json", json);

        await Verifier.VerifyJson(json).UseFileName("openapi.v1");
    }
}
```

Any API surface change now shows up as a `.received.json` diff you must approve on purpose. That alone stops accidental renames.

### Fail CI on breaking changes

`oasdiff` compares two OpenAPI files and classifies changes (**unverified** current flags; check `oasdiff breaking --help`).

Not run — check before use.
```yaml
# .github/workflows/api-contract.yml
name: api-contract
on: [pull_request]
jobs:
  contract:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - uses: actions/setup-dotnet@v6
        with: { dotnet-version: "10.0.x" }
      - name: Contract tests (writes artifacts/openapi.v1.json)
        run: dotnet test tests/Api.ContractTests -c Release
      - name: Base version of the spec from main
        run: git show origin/main:tests/Api.ContractTests/openapi.v1.verified.json > base.json
      - name: Breaking change check
        run: |
          docker run --rm -v "$PWD:/w" -w /w tufin/oasdiff breaking base.json \
            tests/Api.ContractTests/artifacts/openapi.v1.json --fail-on ERR
      - name: Pact provider verification
        run: dotnet test tests/Api.PactVerification -c Release
```

What counts as breaking (for clients already shipped):

| Change | Breaking? |
|---|---|
| Add an optional response field | No (if clients are tolerant readers) |
| Add a new endpoint | No |
| Add an optional request field | No |
| Remove or rename a response field | **Yes** |
| Change a field's type (`int` → `string`, number → object) | **Yes** |
| Make a request field required | **Yes** |
| Add a value to an enum in a **response** | **Yes for strict clients**: old clients may crash on unknown values; treat as breaking unless clients handle unknowns |
| Tighten validation (max length 100 → 50) | **Yes** |
| Change a status code (200 → 201, 404 → 204) | **Yes** |
| Change auth scheme or required scopes | **Yes** |

### Use the spec on the client side

- **.NET clients:** generate a typed client (Kiota, NSwag or Refit + hand DTOs) from the committed `openapi.v1.verified.json`. A removed field becomes a compile error in the client repo.
- **TypeScript clients:** `openapi-typescript` → types, `openapi-fetch` → typed fetch client. Regenerate in CI and run `tsc --noEmit`.
- **Validate at runtime too**, leniently: parse responses with Zod `.passthrough()`/`.loose()` schemas or `System.Text.Json` with unknown members ignored, so unknown new fields don't crash old clients ([[Forms and Validation with React Hook Form and Zod]], [[Error Handling Result Types and Resilience]]).

## Layer 2: response snapshots

The spec describes intent; snapshots record what the server actually sends (date formats, null vs missing, casing).

Not run — check before use.
```csharp
// tests/Api.ContractTests/ResponseSnapshotTests.cs
public sealed class ResponseSnapshotTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Licence_status_shape_is_stable()
    {
        var client = factory.CreateClientAs(userId: "u-test-1", plan: "pro");
        var response = await client.GetAsync("/api/v1/licence/status");

        await Verifier.Verify(response)            // Verify.Http: status, headers, body
            .ScrubMember("traceId")
            .ScrubInlineDateTimeOffsets("yyyy-MM-ddTHH:mm:ss.FFFFFFFzzz")
            .IgnoreMember("Date");
    }

    [Fact]
    public async Task Unauthorised_is_problem_details()
    {
        var response = await factory.CreateClient().GetAsync("/api/v1/licence/status");
        await Verifier.Verify(response).IgnoreMember("Date");
    }
}
```

`ApiFactory` is a `WebApplicationFactory<Program>` with a fake auth handler and seeded SQLite, as in [[Integration Tests with SQLite and Testcontainers]]. Keep 5–15 of these for the endpoints shipped clients call; you're testing shape, not every business rule.

## Layer 3: Pact consumer-driven contracts

How it works:

1. **Consumer test** (in the client's test suite): describe each request the client makes and the response it needs, using matchers ("any string", "ISO date", "array of at least one"). Pact runs a mock server; your real client code calls it. The test writes a **pact file** (JSON).
2. **Provider verification** (in the API's test suite): Pact replays every interaction from the pact files against the running API and checks responses match. **Provider states** ("user u-1 has a pro licence") let the API seed data for each interaction.
3. **Versions:** keep the pact from every client version you still support. Verify all of them on every API change.

### Consumer: C# desktop app (PactNet 5)

Not run — check before use.
```csharp
// tests/Desktop.Pact/LicenceClientPactTests.cs
// dotnet add package PactNet --version 5.0.1   (Windows x64 supported; x86 and Linux musl are not)
using System.Net;
using PactNet;
using PactNet.Matchers;
using Xunit;

public sealed class LicenceClientPactTests
{
    private readonly IPactBuilderV4 _pact;

    public LicenceClientPactTests()
    {
        var version = typeof(LicenceClient).Assembly.GetName().Version!.ToString(3); // e.g. 2.4.0
        _pact = Pact.V4($"desktop-app", "licence-api", new PactConfig
        {
            PactDir = Path.Combine("..", "..", "..", "..", "..", "pacts", $"desktop-{version}"),
        }).WithHttpInteractions();
    }

    [Fact]
    public async Task Gets_licence_status_for_a_pro_user()
    {
        _pact
            .UponReceiving("a request for licence status")
                .Given("user u-1 has an active pro licence")
                .WithRequest(HttpMethod.Get, "/api/v1/licence/status")
                .WithHeader("Authorization", Match.Regex("Bearer test-token", "^Bearer .+$"))
                .WithHeader("Accept", "application/json")
            .WillRespond()
                .WithStatus(HttpStatusCode.OK)
                .WithHeader("Content-Type", "application/json; charset=utf-8")
                .WithJsonBody(new
                {
                    plan = Match.Regex("pro", "^(free|pro|lifetime)$"),
                    expiresAt = Match.Type("2027-01-01T00:00:00+00:00"),
                    seats = Match.Integer(3),
                    features = Match.MinType("sync", 1),
                });

        await _pact.VerifyAsync(async ctx =>
        {
            var client = new LicenceClient(new HttpClient { BaseAddress = ctx.MockServerUri }, () => "test-token");
            var status = await client.GetStatusAsync(CancellationToken.None);

            Assert.Equal(LicencePlan.Pro, status.Plan);
            Assert.True(status.Seats > 0);
        });
    }

    [Fact]
    public async Task Handles_expired_token()
    {
        _pact
            .UponReceiving("a request with an expired token")
                .Given("token is expired")
                .WithRequest(HttpMethod.Get, "/api/v1/licence/status")
                .WithHeader("Authorization", "Bearer expired")
            .WillRespond()
                .WithStatus(HttpStatusCode.Unauthorized);

        await _pact.VerifyAsync(async ctx =>
        {
            var client = new LicenceClient(new HttpClient { BaseAddress = ctx.MockServerUri }, () => "expired");
            await Assert.ThrowsAsync<SessionExpiredException>(() => client.GetStatusAsync(CancellationToken.None));
        });
    }
}
```

Only include fields the client **reads**. If the desktop app never reads `seats`, leave it out: then the API is free to change it. That's the point of consumer-driven contracts.

### Consumer: TypeScript companion or extension (Pact JS)

Not run — check before use.
```ts
// test/pact/licence.pact.test.ts  — @pact-foundation/pact, PactV4 API (shape unverified for current major)
import { PactV4, MatchersV3 } from "@pact-foundation/pact";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { createApiClient } from "../../src/api/client";
import pkg from "../../package.json";

const { like, regex, eachLike, datetime } = MatchersV3;

const provider = new PactV4({
  consumer: "companion-app",
  provider: "licence-api",
  dir: path.resolve(__dirname, `../../../pacts/companion-${pkg.version}`),
});

describe("licence API contract", () => {
  it("gets licence status", async () => {
    await provider
      .addInteraction()
      .given("user u-1 has an active pro licence")
      .uponReceiving("a request for licence status")
      .withRequest("GET", "/api/v1/licence/status", (b) =>
        b.headers({ Authorization: regex("^Bearer .+$", "Bearer test-token"), Accept: "application/json" }))
      .willRespondWith(200, (b) =>
        b.jsonBody({
          plan: regex("^(free|pro|lifetime)$", "pro"),
          expiresAt: datetime("yyyy-MM-dd'T'HH:mm:ssXXX", "2027-01-01T00:00:00+00:00"),
          features: eachLike("sync"),
        }))
      .executeTest(async (mock) => {
        const api = createApiClient({ baseUrl: mock.url, token: () => "test-token" });
        const s = await api.getLicenceStatus();
        expect(s.plan).toBe("pro");
      });
  });
});
```

### Provider verification (ASP.NET Core)

PactNet's native core can't reach the in-memory `TestServer`, so start the API on a real port. Point it at a test database and register a provider-state endpoint that only exists in the test host.

Not run — check before use.
```csharp
// tests/Api.PactVerification/PactProviderTests.cs
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using PactNet.Verifier;
using Xunit;

public sealed class ApiOnRealPort : IAsyncLifetime
{
    public Uri BaseUri { get; } = new("http://127.0.0.1:9223");
    private WebApplication? _app;

    public async ValueTask InitializeAsync()
    {
        // Program.BuildApp is a small refactor: Program.cs calls it, tests call it with test options
        _app = Program.BuildApp(["--urls", BaseUri.ToString(), "--environment", "PactTests"]);
        _app.MapPost("/provider-states", async (ProviderState state, TestSeeder seeder) =>
        {
            await seeder.ApplyAsync(state.State, state.Params);   // "user u-1 has an active pro licence"
            return Results.Ok();
        });
        await _app.StartAsync();
    }

    public async ValueTask DisposeAsync() { if (_app is not null) await _app.DisposeAsync(); }
}

public sealed record ProviderState(string State, IDictionary<string, object>? Params);

public sealed class PactProviderTests(ApiOnRealPort api, ITestOutputHelper output) : IClassFixture<ApiOnRealPort>
{
    public static TheoryData<string> PactFolders()
    {
        var data = new TheoryData<string>();
        var root = Path.GetFullPath(Path.Combine("..", "..", "..", "..", "..", "pacts"));
        foreach (var dir in Directory.GetDirectories(root)) data.Add(Path.GetFileName(dir));
        return data;                       // desktop-2.2.0, desktop-2.3.1, companion-1.4.0, ...
    }

    [Theory]
    [MemberData(nameof(PactFolders))]
    public void Api_honours_pacts_of_supported_clients(string clientVersionFolder)
    {
        var root = Path.GetFullPath(Path.Combine("..", "..", "..", "..", "..", "pacts", clientVersionFolder));
        using var verifier = new PactVerifier("licence-api", new PactVerifierConfig
        {
            Outputters = [new XunitOutput(output)],   // small IOutput adapter over ITestOutputHelper
        });

        verifier
            .WithHttpEndpoint(api.BaseUri)
            .WithDirectorySource(new DirectoryInfo(root))
            .WithProviderStateUrl(new Uri(api.BaseUri, "/provider-states"))
            .Verify();
    }
}
```

`WithDirectorySource` and the xUnit v3 `IAsyncLifetime` returning `ValueTask` are from memory (**unverified** against PactNet 5.0.1 and xUnit v3 4.0). The official sample uses `WithFileSource(new FileInfo(path))`. .NET 10 also added a way to run `WebApplicationFactory` on Kestrel (`UseKestrel`), which may replace the `BuildApp` refactor (**unverified**).

### Where pact files live (solo setup)

A Pact Broker or PactFlow (hosted, paid tiers) stores pacts, tracks which versions are deployed and answers "can I deploy?". For one developer with a monorepo or two repos, **commit pact files to the API repo** instead:

Not run — check before use.
```text
pacts/
  desktop-2.2.0/desktop-app-licence-api.json     # oldest version still supported
  desktop-2.3.1/desktop-app-licence-api.json
  desktop-2.4.0/desktop-app-licence-api.json     # current
  companion-1.4.0/companion-app-licence-api.json
  SUPPORTED.md                                   # which versions, until when
```

Release routine: when you ship client version X, copy its generated pact into `pacts/<client>-X/`. When analytics shows a version below ~1% of active users and past its support date, delete its folder (and only then remove the API behaviour it needed). Move to a broker if you get multiple repos or collaborators.

## Versioning and deprecation rules

1. **Additive only within a major version.** New fields and endpoints are fine; nothing removed, renamed or retyped.
2. **Clients are tolerant readers.** Ignore unknown fields; map unknown enum values to an `Unknown` case; treat missing optional fields as defaults. Test this in the client: feed a response with an extra field and an unknown enum value.
3. **Breaking change → new version.** URL prefix (`/api/v2/...`) is the simplest for small APIs. Run both until the old clients are gone.
4. **Clients send their version.** `User-Agent: MyApp/2.4.0 (Windows 10.0.26200)` or `X-Client-Version`. Log it. You can then measure who's still on old versions and, as a last resort, return `426 Upgrade Required` with a friendly message the client knows how to show (build that screen into version 1).
5. **Announce removal in-band.** `Deprecation` header (RFC 9745) and `Sunset` header (RFC 8594) with a date on deprecated endpoints; clients log a warning; desktop/mobile clients prompt to update.
6. **Minimum supported version endpoint.** `GET /api/client-config` returns `{ "minVersion": "2.2.0", "latest": "2.4.0" }`. Old clients can then block gracefully instead of failing on a 500.

Not run — check before use.
```csharp
// Tolerant reader test on the client side (xUnit + System.Text.Json)
[Fact]
public void Unknown_fields_and_enum_values_do_not_break_parsing()
{
    const string json = """
    { "plan": "enterprise", "expiresAt": "2027-01-01T00:00:00+00:00", "features": ["sync"], "newThing": { "a": 1 } }
    """;
    var dto = LicenceJson.Parse(json);              // uses JsonStringEnumConverter with fallback to Unknown
    Assert.Equal(LicencePlan.Unknown, dto.Plan);
    Assert.Contains("sync", dto.Features);
}
```

## Fuzz the spec (optional, cheap)

Schemathesis generates requests from your OpenAPI document and reports 500s, schema violations and crashes. Run it against a local or staging instance, never production.

Not run — check before use.
```powershell
uvx schemathesis run http://localhost:5099/openapi/v1.json --checks all `
  --header "Authorization: Bearer YOUR_TEST_TOKEN" --max-examples 50
```

Findings are usually missing validation (a 500 where a 400 belongs). See [[Property-Based Testing and Fuzzing]].

## Clients you can't update instantly

Contract tests matter in proportion to how long old clients stay in the wild:

| Client | How long old versions live | Contract approach |
|---|---|---|
| Web frontend deployed with the API | Minutes (until tabs reload) | OpenAPI diff is enough; handle stale tabs with a version check |
| Browser extension | Days to weeks (stores roll out updates gradually; some users disable auto-update) | Schema tests on both sides, additive changes only |
| Desktop app | Months to years | Pact or response snapshots per supported version |
| Mobile app | Months to years (users skip updates; old OS versions can't install new builds) | Pact per supported version, a forced-update floor endpoint |
| Roblox game | Old servers keep running until they shut down (often hours; sometimes days for long-lived servers) | Tolerant parsing in Luau, additive API changes, versioned endpoints |
| Discord bot calling your API | Until you redeploy (instant if you control it) | OpenAPI diff; Pact if third parties built bots against your API |
| CLI tool | Until users upgrade (often never) | Versioned endpoints; `--version` sent as a header so the server can see old clients |

### Shared schema as the contract (TypeScript monorepos)

When the API and a TypeScript client (web, extension, Expo app) live in one repo, a shared runtime schema (Zod, Valibot, TypeBox) gives a cheap contract: the server validates what it sends, the client validates what it receives, and tests run both against recorded fixtures from each released client version.

Not run — check before use.
```ts
// packages/contracts/src/habit.ts — shared by api/ and app/
import { z } from "zod";

export const HabitV1 = z.object({
  id: z.string(),
  name: z.string(),
  streak: z.number().int().nonnegative(),
  colour: z.string().optional(),            // added later: optional, so old clients and old servers still pass
}).passthrough();                            // tolerant reader: unknown future fields are kept, not rejected

export type HabitV1 = z.infer<typeof HabitV1>;
```

Not run — check before use.
```ts
// api/test/contract.habits.test.ts — the server's current output must parse with every shipped client's schema
import { describe, it, expect } from "vitest";
import { HabitV1 } from "@habits/contracts";
import { HabitV1 as HabitV1_from_app_2_3 } from "./fixtures/schemas/app-2.3.0";   // copied at release time
import { createTestApp } from "./helpers";

describe("GET /v1/habits contract", () => {
  it.each([
    ["current schema", HabitV1],
    ["app 2.3.0 schema", HabitV1_from_app_2_3],
  ])("response parses with %s", async (_label, schema) => {
    const app = await createTestApp({ seed: "three-habits" });
    const res = await app.request("/v1/habits");
    expect(res.status).toBe(200);
    const body = await res.json();
    for (const h of body.items) expect(() => schema.parse(h)).not.toThrow();
  });
});
```

Copying each released client's schema file into `fixtures/schemas/` at release time is the low-tech version of a Pact broker: a removed or retyped field fails the old client's schema in CI. `passthrough()` (and its newer equivalent in Zod 4, `z.looseObject`, **unverified** naming for the installed version) is the tolerant-reader setting; strict schemas on the client turn every additive server change into a crash.

## Decision guide

| If… | Then… |
|---|---|
| Web frontend deployed with the API | OpenAPI snapshot + generated TS types; Pact rarely worth it |
| Any shipped desktop/mobile/extension client | OpenAPI snapshot + `oasdiff breaking` + response snapshots |
| More than one client version supported at once | Add Pact; keep a pact folder per supported version |
| Client tests use a hand-written fake server | Generate the fake's responses from pact files, or verify the fake against the API with the same pact |
| Need to remove a field | Mark deprecated, stop reading it in the next client, wait until no supported pact uses it, then remove |
| Must make a breaking change now | `/v2` endpoint; old one stays; `Sunset` header on `/v1` |
| Multiple repos or a collaborator | Pact Broker / PactFlow and `can-i-deploy` |
| WebSocket/SignalR messages | Pact message interactions (V4 can mix HTTP and message interactions in one file) or JSON schema snapshots of each message type |

## Checklist

- [ ] `openapi.v1.json` generated, snapshot-tested and diffed against main in CI
- [ ] 5–15 response snapshots of endpoints shipped clients call
- [ ] Clients send their version; server logs it
- [ ] Clients ignore unknown fields and enum values (tested)
- [ ] Pact consumer tests in each long-lived client; pact copied per release
- [ ] Provider verification runs every supported pact on every API PR
- [ ] `SUPPORTED.md` lists supported client versions and end dates
- [ ] Deprecated endpoints send `Deprecation`/`Sunset` headers
- [ ] A minimum-version endpoint and an "update required" screen exist in the client

- [ ] Each supported client version has a schema, pact or fixture set verified in API CI
- [ ] Clients parse tolerantly (unknown fields kept or ignored; unknown enum values handled)

### What great looks like

- CI fails before a breaking API change merges, naming the client version it would break.
- Every client ignores unknown fields and handles unknown enum values without crashing.
- The oldest supported client version is written down, and endpoints older than it are removed on schedule with `Deprecation`/`Sunset` headers.

## Quick reference

| Task | Command / API |
|---|---|
| OpenAPI in ASP.NET Core | `builder.Services.AddOpenApi(); app.MapOpenApi();` → `/openapi/v1.json` |
| Breaking diff | `oasdiff breaking base.json new.json --fail-on ERR` |
| PactNet consumer | `Pact.V4("consumer", "provider", config).WithHttpInteractions()` → `UponReceiving/Given/WithRequest/WillRespond` → `VerifyAsync` |
| PactNet matchers | `Match.Type`, `Match.MinType`, `Match.Regex`, `Match.Integer`, `Match.Decimal` |
| PactNet provider | `new PactVerifier("provider", config).WithHttpEndpoint(uri).WithFileSource(file).WithProviderStateUrl(uri).Verify()` |
| Pact JS matchers | `MatchersV3.like`, `eachLike`, `regex`, `datetime`, `integer` |
| Deprecation headers | `Deprecation: @1767225600` (RFC 9745 date form) · `Sunset: Thu, 01 Jul 2027 00:00:00 GMT` |
| Fuzz from spec | `uvx schemathesis run <spec-url> --checks all` |

## Worked example

**Target: renaming a field in a habit-tracker API without breaking old mobile clients.** A SaaS habit tracker has a web app (deployed with the API) and an Expo mobile app (versions 1.6, 1.7 and 1.8 in the wild; store review and users who never update keep 1.6 alive for months). The API returns `GET /api/v1/habits/{id}/streak` as `{ "current": 12, "best": 30, "lastCheckIn": "2026-11-27" }`. The team wants `lastCheckIn` to become `lastCheckInAt` (a full timestamp), because time zones broke streaks for travellers.

**Step 1 — see who reads the field.** The pact folders already say it: `mobile-1.6.0` and `mobile-1.7.2` include `lastCheckIn` (matcher `date("yyyy-MM-dd")`); `mobile-1.8.0` doesn't read it at all (it computes "checked in today" from a separate endpoint). The web app has no pact because it deploys with the API.

**Step 2 — make the change additive first.** The API returns **both** fields: old `lastCheckIn` (still a date in the user's time zone) and new `lastCheckInAt` (ISO timestamp with offset). `oasdiff breaking` reports nothing breaking — an added optional response field — and the OpenAPI snapshot diff shows exactly one new property.

Not run — check before use.
```csharp
public sealed record StreakDto(
    int Current,
    int Best,
    [property: Obsolete("Use LastCheckInAt; removed after mobile 1.7 support ends")] string? LastCheckIn,
    DateTimeOffset? LastCheckInAt);
```

**Step 3 — add the consumer test in the next mobile release (1.9)**, reading only what it uses:

Not run — check before use.
```ts
// mobile/test/pact/streak.pact.test.ts — Pact JS V4 (API shape unverified for the current major)
import { PactV4, MatchersV3 } from "@pact-foundation/pact";
const { integer, regex } = MatchersV3;

const provider = new PactV4({ consumer: "habit-mobile", provider: "habit-api", dir: "../pacts/mobile-1.9.0" });

it("reads streak with a timestamped last check-in", () =>
  provider
    .addInteraction()
    .given("habit h-1 has a 12-day streak")
    .uponReceiving("a streak request")
    .withRequest("GET", "/api/v1/habits/h-1/streak")
    .willRespondWith(200, (b) =>
      b.jsonBody({
        current: integer(12),
        lastCheckInAt: regex("^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?([+-]\\d{2}:\\d{2}|Z)$", "2026-11-27T21:30:00+00:00"),
      }))
    .executeTest(async (mock) => {
      const s = await createApi(mock.url).getStreak("h-1");
      expect(s.current).toBe(12);
      expect(s.lastCheckInAt.getUTCHours()).toBe(21);
    }));
```

**Step 4 — provider verification runs all four pact folders** (1.6, 1.7, 1.8, 1.9) on every API PR. All pass, because the server sends both fields.

**Step 5 — deprecate in-band.** The streak endpoint sends `Deprecation` and `Sunset: Thu, 01 Jul 2027 00:00:00 GMT` headers; `SUPPORTED.md` says mobile 1.6 and 1.7 are supported until 2027-06-30. The API logs `User-Agent: HabitMobile/1.7.2 (...)` so you can watch usage fall.

**Step 6 — remove only when the pacts allow it.** After the sunset date and once logged 1.6/1.7 traffic is under ~1%, delete `pacts/mobile-1.6.0` and `pacts/mobile-1.7.2`, then remove `LastCheckIn`. If someone removes the field early, the provider verification for those folders fails with a missing-field mismatch — the contract test doing its job — and `oasdiff breaking` flags the removed property too.

**Step 7 — protect the oldest client anyway.** The `GET /api/client-config` endpoint returns `minVersion: "1.8.0"` after the sunset, so a 1.6 user sees the built-in "please update" screen instead of a blank streak.

What this example shows: the rename took three releases and two pact folders to retire, but no installed app broke at any point, and every step was enforced by CI rather than memory.

### Second worked example: a Roblox game reading your API

**Target:** a Roblox game fetches daily quests from your API (`GET /v1/quests/today`) through `HttpService`. Old game servers keep running the old code until they shut down, so the API must not break them, and the Luau client must not break when the API adds fields.

**1. Tolerant reader in Luau.** Decode, then validate only the fields this version uses; ignore the rest; fall back safely on anything unexpected.

Not run — check before use.
```lua
-- ServerScriptService/Quests/QuestFeed.luau
--!strict
local HttpService = game:GetService("HttpService")

export type Quest = { id: string, kind: string, target: number, reward: number }

local QuestFeed = {}

local KNOWN_KINDS = { collect = true, defeat = true, hatch = true }

local function parseQuest(raw: any): Quest?
	if typeof(raw) ~= "table" then return nil end
	if typeof(raw.id) ~= "string" or typeof(raw.kind) ~= "string" then return nil end
	if typeof(raw.target) ~= "number" or typeof(raw.reward) ~= "number" then return nil end
	if not KNOWN_KINDS[raw.kind] then return nil end            -- a new kind from a newer API: skip it, don't crash
	if raw.target <= 0 or raw.reward < 0 or raw.reward > 100000 then return nil end
	return { id = raw.id, kind = raw.kind, target = raw.target, reward = raw.reward }
end

-- body: the JSON text from HttpService:GetAsync (fetched elsewhere, with retries and a cache)
function QuestFeed.decode(body: string): { Quest }
	local ok, data = pcall(HttpService.JSONDecode, HttpService, body)
	if not ok or typeof(data) ~= "table" or typeof(data.quests) ~= "table" then
		return {}
	end
	local out = {}
	for _, raw in data.quests do
		local q = parseQuest(raw)
		if q then table.insert(out, q) end
	end
	return out
end

return QuestFeed
```

**2. Specs from recorded responses.** Keep JSON fixtures of real API responses per API change (`v1-2026-11.json`, `v1-2026-12-with-bonus-field.json`, `v1-new-kind.json`, `garbage.txt`) and a Jest-Lua spec asserting `decode` returns the right quests for each and `{}` for garbage. The new-field fixture proves additive API changes are safe for old servers.

**3. Server side.** The API's contract test (TypeScript or .NET) checks every response still has `id`, `kind`, `target`, `reward` with the same types, and that new `kind` values are only introduced after the game version that knows them is live everywhere (gate them behind a minimum client version the game sends in a header).

**4. Remember the reward cap.** The `reward > 100000` check means a compromised or buggy API can't hand out unlimited currency: the game server treats your own API as untrusted input too ([[Client-Server Architecture and Remote Security]]).

## Pitfalls

| Mistake | Fix |
|---|---|
| Consumer pact lists every field of the response | Only what the client reads; otherwise the provider can never change anything |
| Exact values in pacts (`"expiresAt": "2027-01-01..."`) | Matchers (`Match.Type`, `datetime`) |
| Provider verification against `WebApplicationFactory` in-memory | Real TCP port (PactNet native core can't reach `TestServer`) |
| Provider states that depend on test order | Each state handler seeds from scratch |
| Only verifying the newest client's pact | Verify every supported version's pact |
| Treating new response enum values as safe | Clients must handle unknown values, or it's breaking |
| OpenAPI doc out of date with reality | Snapshot generated from the running app, plus response snapshots |
| Deleting `/v1` because "nobody uses it" | Check logged client versions first |
| Real auth tokens in pact files or snapshots | Placeholder tokens like `test-token`; scrub headers |
| Pact on PactNet in an x86 or Alpine (musl) CI image | Use x64 Windows/glibc Linux/macOS runners |

- **Strict client schemas.** Every additive server change becomes a crash in old clients. Fix: tolerant readers (`passthrough`, ignore unknown JSON fields, skip unknown enum values).
- **Forgetting long-lived game servers and CLIs.** They run old code longer than you expect. Fix: additive changes and versioned endpoints, with the client version sent in a header.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Renaming a JSON field in one PR across API and client | Add new field, ship clients, deprecate, remove later |
| Making new response fields required in client schemas | Optional until the oldest supported server sends them |
| Snapshotting responses with IDs and timestamps unscrubbed | Scrub or inject deterministic values |
| Throwing on unknown enum values in clients | Map unknowns to a safe "other" or skip |
| Testing only against the current client version | Fixtures or pacts for every supported version |

## FAQ

**Do I need Pact if my only client is a web frontend deployed with the API?** Usually not. OpenAPI snapshot + generated TypeScript types catch most breaks; Pact pays off once installed clients (mobile, desktop, extension, bots) run old versions.

**What's the cheapest contract test I can add today?** Snapshot the generated OpenAPI document with Verify and run `oasdiff breaking` against `main` in CI.

**Do I need a Pact Broker?** Not as a solo developer with one or two repos: commit pact files per client version to the API repo. Move to a broker when you have several repos or collaborators.

**Why can't provider verification use `WebApplicationFactory`?** PactNet's native core needs a real TCP endpoint; the in-memory `TestServer` isn't reachable. Start the app on a real port.

**Is adding an enum value safe?** Only if every client handles unknown values. Test the tolerant reader in each client; otherwise treat it as breaking.

**How do I rename a field?** Add the new one alongside the old, ship clients that read the new one, deprecate with `Deprecation`/`Sunset`, and remove only when no supported pact reads the old field — as in the worked example.

**Do Discord bots or Roblox games need this?** If they call your API and you can't redeploy them instantly (running Roblox servers, self-hosted bot instances), yes — same layers.

**Can Verify 33.x be used for the OpenAPI snapshot?** Yes, after setting a sponsorship/exemption property; 33.x fails the build with SC021 without one ([[Snapshot Testing with Verify]]).

**How do Roblox games fit contract testing?** Old servers keep running old code, so treat them like old app versions: tolerant Luau parsing with specs over recorded responses, and additive API changes only.

**Is a shared Zod schema a contract test?** Yes, if the server's output is checked against the schema copies from each released client, not just the current one.

## Unverified / changes fast

- PactNet 5.0.1 as newest; `WithDirectorySource`, `Match.Integer`, `Match.MinType` exact names in 5.x.
- Pact JS major version and `PactV4` builder method names; one third-party post mentions a "Pact v16.5.0" on 2026-05-24 without saying which implementation.
- .NET 10/11 OpenAPI defaults (3.1) and `WebApplicationFactory` Kestrel support.
- `oasdiff` CLI flags and Docker image name (`tufin/oasdiff`); Schemathesis v4 CLI flags.
- RFC 9745 `Deprecation` header date format.
- GitHub Actions versions in the YAML.
- The worked example (habit-tracker API, Pact JS consumer) was not run on 2026-11-28.

- Zod 4 naming for loose objects (`passthrough()` vs `z.looseObject`); typical Roblox server lifetimes.

## Real-world references

- [[Template - ASP.NET Core API]] and [[Template - Next.js SaaS App]] — API and client templates to add these layers to.
- [[Template - Expo Mobile App]] — the mobile client shape in the worked example.
- [[Reference Repos - Backends and APIs]] — APIs with published OpenAPI documents and versioning policies.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — incidents caused by breaking API deploys.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 8594 (`Sunset`), RFC 9745 (`Deprecation`), OpenAPI.
- Pact docs — https://docs.pact.io/
- oasdiff — https://github.com/oasdiff/oasdiff

## Sources

- https://docs.pact.io/implementation_guides/net/readme — PactNet consumer/provider samples, `Pact.V4`, real TCP socket requirement, supported OS/arch, 5.x stable with specs 2–4 (fetched 2026-11-28)
- https://www.nuget.org/packages/PactNet — PactNet 5.0.1 (via search, 2026-11)
- https://docs.pact.io/implementation_guides/net/docs/upgrading-to-5 — breaking changes for V4 (via search, 2026-11)
- https://learn.microsoft.com/aspnet/core/fundamentals/openapi/aspnetcore-openapi — `AddOpenApi`/`MapOpenApi` (from knowledge)
- https://github.com/oasdiff/oasdiff — breaking-change rules and CLI (from knowledge, **unverified** flags)
- https://www.rfc-editor.org/rfc/rfc8594 — `Sunset` header; https://www.rfc-editor.org/rfc/rfc9745 — `Deprecation` header (from knowledge)
- https://schemathesis.readthedocs.io/ — spec-driven API fuzzing (from knowledge)

- https://zod.dev — object strictness options (from memory, not re-fetched 2026-12-01)
- https://create.roblox.com/docs/reference/engine/classes/HttpService — `JSONDecode`, request limits (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Snapshot Testing with Verify]] · [[Integration Tests with SQLite and Testcontainers]] · [[Test Doubles Mocking and OS Seams]]
- [[API Styles and Realtime]] · [[ASP.NET Core Minimal API Zero to Deployed]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[Licence Server and Activation Backend]]
- [[Testing Mobile Companion Apps]] · [[Browser Extension End-to-End Testing]] · [[Load and Soak Testing for Backends]]
- [[Versioning, Changelogs and Release Notes]] · [[Auto-Update Options]] · [[Property-Based Testing and Fuzzing]]

- [[Client-Server Architecture and Remote Security]] · [[Template - TypeScript Monorepo]] · [[Data Formats and Serialisation Cheat Sheet]]
