---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, api-design]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Designing public surfaces other code depends on: .NET library and NuGet conventions, binary vs source breaking changes, package validation and public API analyzers, deprecation with DiagnosticId, SemVer, HTTP API rules (problem+json, idempotency keys, cursors, local automation APIs), CLIs as APIs with System.CommandLine 2.0, and TypeScript/Rust SDK notes."
use-when: ["publishing a NuGet package, plugin SDK or contracts assembly", "adding a parameter or interface member to something already shipped", "designing a licence, sync or local automation HTTP API", "designing CLI flags, JSON output and exit codes", "deprecating an API without breaking users"]
stack: [csharp, dotnet, typescript, rust, http, python]
level: advanced
---

# Designing APIs and SDKs Others Use

> [!summary] TL;DR
> - The moment someone else compiles against your code, every public member is a promise. **Start `internal`, keep the surface small, design from the sample code.**
> - Use **options objects** instead of growing parameter lists, `sealed` by default, never expose third-party types, `CancellationToken` last.
> - Know the **binary breaks**: adding a parameter (even optional), adding a member to an interface consumers implement, changing defaults, sealing a class.
> - Automate break detection: `EnablePackageValidation` with a baseline version, plus `PublicAPI.Shipped.txt` analyzers. Deprecate with `[Obsolete(DiagnosticId = ...)]` for at least one minor before removing in a major.
> - HTTP: version in the path, RFC 9457 `problem+json` errors, `Idempotency-Key` on creating POSTs, cursor pagination, ISO 8601 UTC, and **local APIs bound to loopback with a per-install token and an `Origin` check**.

## Use this note when

- You are about to ship a package, plugin contracts assembly, HTTP API or CLI that others will script against.
- You need to change something already shipped and want to know if it breaks callers.
- **Read instead:** [[Plugin and Extension Architectures]] for plugin mechanics, [[API Styles and Realtime]] for REST vs gRPC vs WebSockets, [[API Security Hardening Checklist]] for server hardening, [[CLI Tools Build Guide]] for building a CLI end to end, [[Versioning, Changelogs and Release Notes]] for release communication.

The moment someone else compiles against your code, every public member becomes a promise. That someone might be a plugin author, a customer scripting your app, or you in another project. This note covers:
- the .NET library surface (NuGet packages, plugin contracts),
- local or remote HTTP APIs,
- CLI interfaces,
- TypeScript and Rust SDK notes.

## Principles

1. **Small surface.** Every public type is maintenance forever. Start `internal` and promote when someone needs it.
2. **Pit of success.** The obvious call should be the correct and safe one. `EncryptedArchive.OpenAsync(path, passphrase)` should do the key derivation, integrity checks and zeroing internally, with no `bool skipVerify = false` parameters.
3. **Consistency beats cleverness.** Use the same verbs everywhere (`Get`, `Find` returns null, `TryX`, `XAsync`), the same parameter order, and the same error style.
4. **Design from the caller's code.** Write the sample program *first*, then the API that makes it read well.
5. **Make breaking changes rare, loud and batched** into major versions.
6. **Progressive disclosure.** The 90% case is one call with defaults; advanced knobs live on options objects and overloads, not on the main path.

```mermaid
flowchart LR
    A[1.0.0 ships] --> B[1.1: add members<br/>mark old ones Obsolete]
    B --> C[1.2: add more<br/>Obsolete becomes warning-as-error opt-in]
    C --> D[2.0: remove Obsolete,<br/>other planned breaks]
    D --> E[Package validation baseline = 2.0.0]
```

### Design from the sample: before and after

Not run — check before use.
```csharp
// BEFORE: the API as it fell out of the implementation
var kdf = new Argon2Kdf(new Argon2Params(3, 65536, 4));
var header = ArchiveHeaderReader.Read(File.OpenRead(path));
var key = kdf.Derive(Encoding.UTF8.GetBytes(passphrase), header.Salt);
var archive = ArchiveDecryptor.Decrypt(File.ReadAllBytes(path), key, verifyMac: true);
Array.Clear(key);

// AFTER: what a caller wants to write; the library does the safe thing internally
await using var archive = await EncryptedArchive.OpenAsync(path, passphrase.AsMemory(), cancellationToken: ct);
foreach (var entry in archive.Entries) Console.WriteLine(entry.Name);
```

## .NET library conventions worth following

| Topic | Convention |
|---|---|
| Async | Suffix `Async`. `CancellationToken cancellationToken = default` as the **last** parameter. Return `Task`/`ValueTask`. Use `ConfigureAwait(false)` inside ([[Concurrency Models - .NET, TypeScript, Python and Luau]]) |
| Nullability | Enable nullable and annotate every public member. Callers depend on it |
| Options | Use an options object instead of growing parameter lists, so you can add a property without a breaking overload |
| Errors | Document which exceptions each method throws. Use `TryX` or result types for expected failures ([[Error Handling Result Types and Resilience]]) |
| Collections | Accept `IEnumerable<T>`/`IReadOnlyList<T>`, return `IReadOnlyList<T>`. Never return a mutable internal list |
| Inheritance | `sealed` by default. Unsealing later is non-breaking, but sealing later is breaking |
| Third-party types | Don't expose them in public signatures (Newtonsoft `JObject`, vendor SDK types), or your dependency becomes theirs |
| Extensibility | Prefer abstract classes when *you* will add members later. Interfaces are fine when consumers only call them, but risky when consumers *implement* them |
| AOT and trimming | Avoid reflection-heavy APIs. Set `<IsAotCompatible>true</IsAotCompatible>` to get analyzer warnings |
| Docs | XML docs on every public member, a README in the package, and runnable samples |
| DI integration | Offer `services.AddMyLibrary(o => ...)` extension in a separate `MyLib.Extensions.DependencyInjection` package, or in the main one if it only needs abstractions |
| Logging | Accept `ILogger<T>` (abstractions package only); never log secrets; default to `NullLogger` |
| Time & randomness | Accept `TimeProvider` (default `TimeProvider.System`) so consumers can test |

### Options object vs parameter creep

Not run — check before use.
```csharp
// ❌ v1.0 → v1.1 adds a parameter → binary breaking change for compiled callers
public static Task<EncryptedArchive> OpenAsync(string path, string passphrase, bool readOnly);
public static Task<EncryptedArchive> OpenAsync(string path, string passphrase, bool readOnly, TimeSpan closeAfter); // overload pile-up

// ✅ options type: new knobs are new properties (non-breaking)
public sealed class ArchiveOpenOptions
{
    public bool ReadOnly { get; init; }
    public TimeSpan? AutoCloseAfter { get; init; }
    public IProgress<double>? KdfProgress { get; init; }   // added in 1.2, nobody broke
}

public static Task<EncryptedArchive> OpenAsync(string path, ReadOnlyMemory<char> passphrase,
    ArchiveOpenOptions? options = null, CancellationToken cancellationToken = default);
```

Use a `sealed class` with `init` properties, not a `record` with a positional constructor: adding a positional parameter to a record is itself a binary break.

### What counts as a breaking change (binary or source)

Not exhaustive:
- removing or renaming a public type or member,
- changing parameter types, return types or default values (defaults are compiled into callers),
- **adding a parameter**, even an optional one, because it's a binary break,
- **adding a member to an interface** that consumers implement, unless it has a default implementation,
- changing a `class` to a `struct` or the reverse, sealing a class, or making a public member virtual or non-virtual,
- throwing a new exception type from an existing method (behavioural break),
- changing the **meaning** of a value, even with the same signature.

| Change | Binary break | Source break | Safe alternative |
|---|---|---|---|
| Add optional parameter | Yes | No | New overload, or options property |
| Add interface member (no default) | Yes, for implementers | Yes | Default interface method, or `IThing2 : IThing` |
| Add abstract member to public abstract class | Yes | Yes | Virtual member with default behaviour |
| Change default value of a parameter | Silent (old value baked in callers) | No | New overload; never change defaults |
| Rename a parameter | No | Yes (named args) | Don't |
| Add enum member | No | Maybe (exhaustive switches) | Document "may grow"; callers keep a default arm |
| Make a type `sealed` | Yes | Yes | Seal from v1.0 |
| Add a new overload | No | Possibly ambiguous calls (`null` literals) | Check overload resolution with `null` |
| Change return `List<T>` → `IReadOnlyList<T>` | Yes | Maybe | Return the interface from v1.0 |

### Let the tooling catch breaks

**Package validation** compares your package against a previous release when you pack it:

Not run — check before use.
```xml
<PropertyGroup>
  <EnablePackageValidation>true</EnablePackageValidation>
  <PackageValidationBaselineVersion>1.2.0</PackageValidationBaselineVersion>
</PropertyGroup>
```

It flags breaking changes and dropped target frameworks. For a deliberate break, you record a suppression in `CompatibilitySuppressions.xml`, commit it, and reset the baseline after the next major release. The `Microsoft.DotNet.ApiCompat.Tool` global tool runs the same comparison outside MSBuild.

**Public API analyzers** (`Microsoft.CodeAnalysis.PublicApiAnalyzers`) keep `PublicAPI.Shipped.txt` and `PublicAPI.Unshipped.txt` files. Every change to the public surface shows up as a diff in code review. I'm confident the analyzer exists but didn't check its current setup steps.

**Snapshot the public API** as an alternative: generate a text dump of the public surface (for example with the PublicApiGenerator package) and assert it with Verify in a unit test ([[Snapshot Testing with Verify]]). Any surface change becomes a reviewed snapshot diff.

### Deprecating properly

Not run — check before use.
```csharp
[Obsolete("Use OpenAsync(string, ReadOnlyMemory<char>, ArchiveOpenOptions?, CancellationToken). Will be removed in 2.0.",
          DiagnosticId = "MYAPP0001", UrlFormat = "https://docs.example.com/diag/{0}")]
public static Task<EncryptedArchive> OpenAsync(string path, string passphrase) => OpenAsync(path, passphrase.AsMemory());
```

The `DiagnosticId` lets consumers suppress that one deprecation without hiding all obsolete warnings. Hide old members from IntelliSense with `[EditorBrowsable(EditorBrowsableState.Never)]` once a replacement is well established.

For APIs that aren't ready to promise, mark them `[Experimental("MYAPP9001")]` (.NET 8+): callers get an error-level diagnostic unless they opt in, which makes "this may change" explicit.

## Versioning

- Use **SemVer**: MAJOR for breaks, MINOR for additions, PATCH for fixes. Keep the assembly version stable within a major if consumers load plugins against it (*a common convention; check what binding behaviour you need*).
- **Plugin contracts:** the host advertises `ApiVersion`, plugins declare a minimum, and the host supports at least the previous major for a transition period.
- **Changelog** per release with "Breaking", "Added", "Fixed" and "Deprecated" sections. It doubles as your [[Post-Launch Updates and Pricing Changes]] communication.
- **Pre-release tags** (`1.3.0-beta.2`) for anything you might still change; NuGet hides them unless consumers opt in.

| Package | Version source | Note |
|---|---|---|
| NuGet | `<Version>` or MinVer/Nerdbank.GitVersioning from git tags | One version per release, tag in git |
| npm | `package.json` `version` | `npm version minor` creates the tag |
| Cargo | `Cargo.toml` `version` | `cargo-semver-checks` before publishing |

## HTTP APIs (licence server, sync, local automation API)

| Concern | Recommendation |
|---|---|
| Versioning | Put the version in the path (`/v1/licenses/activate`). Add fields freely and never repurpose them. Clients must ignore unknown fields |
| Errors | `application/problem+json` (RFC 9457, which replaced RFC 7807) with a stable `type` URI and a machine-readable code |
| Idempotency | An `Idempotency-Key` header on POSTs that create things (activation, purchase), so clients can safely retry ([[Error Handling Result Types and Resilience]]) |
| Pagination | Cursor-based (`?after=opaque`), not page numbers, for lists that change |
| Time | ISO 8601 UTC everywhere |
| Auth | Short-lived tokens. Never long-lived secrets in the desktop client ([[Backend Services and Auth]], [[Auth Protocols OAuth OIDC JWT and Passkeys]]) |
| Rate limits | Return `429` with `Retry-After` |
| Local automation API | Bind to `127.0.0.1` only. Require a per-install token. Validate the `Origin` header so browsers can't drive it (DNS-rebinding and CSRF risk). Prefer named pipes ([[IPC and Background Workers]]) |
| IDs | Opaque strings (`lic_01J...`), never sequential integers that leak counts |
| Enums | Strings, not numbers; clients must handle unknown values |

Example error body:

Not run — check before use.
```json
{
  "type": "https://api.example.com/problems/license-seat-limit",
  "title": "Seat limit reached",
  "status": 409,
  "detail": "This license is active on 3 of 3 devices.",
  "code": "license.seat_limit",
  "devices": 3
}
```

### Server side: problem details and idempotency in ASP.NET Core

Not run — check before use.
```csharp
builder.Services.AddProblemDetails();   // RFC 9457 bodies for unhandled errors and status codes

app.MapPost("/v1/licenses/activate", async (ActivateRequest req, HttpRequest http, IIdempotencyStore idem, LicenseService svc, CancellationToken ct) =>
{
    if (!http.Headers.TryGetValue("Idempotency-Key", out var key) || string.IsNullOrWhiteSpace(key))
        return Results.Problem(statusCode: 400, title: "Missing Idempotency-Key", type: "https://api.example.com/problems/idempotency-key");

    // Same key + same body = return the stored response; never activate twice
    if (await idem.TryGetAsync(key!, ct) is { } cached) return Results.Json(cached.Body, statusCode: cached.Status);

    var result = await svc.ActivateAsync(req, ct);
    var response = result.IsSuccess
        ? new StoredResponse(200, result.Value)
        : new StoredResponse(409, new { type = "https://api.example.com/problems/license-seat-limit", title = "Seat limit reached", status = 409, code = result.Error!.Code });
    await idem.SaveAsync(key!, response, TimeSpan.FromHours(24), ct);
    return Results.Json(response.Body, statusCode: response.Status);
});
```

Full backend setup is in [[ASP.NET Core Minimal API Zero to Deployed]].

### Client side: typed errors

Not run — check before use.
```csharp
public sealed record ProblemDetailsDto(string? Type, string? Title, int? Status, string? Detail, string? Code);

public async Task<Result<Activation>> ActivateAsync(string key, CancellationToken ct)
{
    using var req = new HttpRequestMessage(HttpMethod.Post, "v1/licenses/activate") { Content = JsonContent.Create(new { key }) };
    req.Headers.Add("Idempotency-Key", Guid.NewGuid().ToString());      // generate once per user action, reuse on retry
    using var res = await http.SendAsync(req, ct);
    if (res.IsSuccessStatusCode) return (await res.Content.ReadFromJsonAsync<Activation>(ct))!;

    var problem = await res.Content.ReadFromJsonAsync<ProblemDetailsDto>(ct);
    return new Error(problem?.Code ?? $"http.{(int)res.StatusCode}", problem?.Detail ?? "The licence server returned an error.");
}
```

Generate the idempotency key **once per user action** and reuse it for retries; a new key per attempt defeats the purpose. In the sketch above it's per call, so put the retry *outside* this method or pass the key in.

## CLI as an API

Power users and scripts will depend on your CLI flags and output.
- Stable flag names. Use `--json` for machine-readable output, keep human output free to change, and make the JSON schema versioned and additive.
- Meaningful exit codes: 0 success, 1 generic failure, plus documented codes for specific failures (for example 3 = file in use by another process).
- Write errors to stderr and data to stdout.
- Respect `NO_COLOR`, and don't prompt when stdin isn't a terminal (`Console.IsInputRedirected`).
- `System.CommandLine` is the Microsoft library for .NET CLIs. **2.0.0 was published to NuGet on 2025-11-11**, alongside .NET 10 (confirmed from the NuGet API, 2026-11-28); the 2.x line reached **2.0.15**. **3.0.0 was published on 2026-11-10**, alongside .NET 11, after previews and release candidates through 2026. The 2.0 API differs a lot from the old betas (`IConsole` removed, `Hosting` and `NamingConventionBinder` packages discontinued, from third-party sources).
- The 2.0-style API below matches the current Microsoft Learn tutorial and "parse and invoke" pages (checked 2026-11-28): options and arguments take a name in the constructor plus `Description`, `DefaultValueFactory`, `CustomParser`, `Required` and `Recursive` properties; commands use `Options.Add`, `Arguments.Add`, `Subcommands.Add` or collection initialisers; `SetAction` accepts `ParseResult => int` or `(ParseResult, CancellationToken) => Task<int>`; run with `Parse(args).Invoke()` or `Parse(args).InvokeAsync()`. Don't mix sync and async actions in one app. `InvocationConfiguration.ProcessTerminationTimeout` (default 2 seconds) turns Ctrl+C into a cancelled token for async actions. What changed between 2.x and 3.0 is **unverified**: read the 3.0 release notes before upgrading.

Not run — check before use.
```csharp
// System.CommandLine 2.0.x API (matches Learn docs, 2026-11-28); check the 3.0 release notes if you install 3.x
using System.CommandLine;

var presetArg = new Argument<string>("preset") { Description = "Preset id to start" };
var jsonOpt = new Option<bool>("--json") { Description = "Machine-readable output" };

var start = new Command("start", "Start a focus session") { presetArg, jsonOpt };
start.SetAction(async (parseResult, ct) =>
{
    var id = parseResult.GetValue(presetArg)!;
    var result = await useCase.HandleAsync(new StartSessionRequest(id), ct);
    if (parseResult.GetValue(jsonOpt))
        Console.WriteLine(JsonSerializer.Serialize(new { v = 1, ok = result.IsSuccess, code = result.Error?.Code }));
    else if (!result.IsSuccess)
        Console.Error.WriteLine(result.Error!.Message);
    return result.IsSuccess ? 0 : result.Error!.Code == "preset.not_found" ? 4 : 1;
});

var root = new RootCommand("Focus timer CLI") { start };
return await root.Parse(args).InvokeAsync();
```

Document exit codes in `--help` and the README, and never renumber them.

## TypeScript and Rust SDK notes

- **TypeScript:** ship types (`.d.ts`) and ESM, avoid default exports in libraries, use discriminated-union result types (`{ ok: true, value } | { ok: false, error }`), and mark experimental APIs with `@experimental` in the TSDoc. Use the `exports` field in `package.json` to control which paths are public; anything not exported is internal. API Extractor can produce an API report file similar to `PublicAPI.Shipped.txt` (*tool exists; setup not verified*).
- **Rust:** `#[non_exhaustive]` on public enums and structs lets you add variants or fields without a major bump. Use `cargo-semver-checks` to detect breaks (*tool exists, flags not verified*). Keep `unsafe` out of the public API. Re-export dependency types only if you're willing to bump major when they do.

Not run — check before use.
```typescript
// package.json "exports" keeps internals private
// {
//   "name": "@example/focus-sdk",
//   "type": "module",
//   "exports": { ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" } }
// }
export type StartResult = { ok: true; preset: string } | { ok: false; code: "preset.not_found" | "session.already_running" | (string & {}) };
```

The `(string & {})` trick keeps autocomplete for known codes while allowing new codes later without a breaking type change.

## Developer experience checklist

- [ ] A "hello world" in 10 lines or fewer is in the README.
- [ ] Samples compile in CI.
- [ ] A template exists (`dotnet new myapp-plugin`) for plugin SDKs.
- [ ] A test host or fakes package lets consumers unit-test against your API.
- [ ] Error messages say what to do next, not just what failed.
- [ ] Every public type has docs, and `GenerateDocumentationFile` is on.
- [ ] Package validation and public API files are enforced in CI.
- [ ] The deprecation policy is written down: N minor releases before removal.
- [ ] SourceLink and symbols (`.snupkg`) are published so consumers can debug into your code.

## Decision guide

| You want to… | Do this |
|---|---|
| Add a knob to an existing method | New property on its options object |
| Add a capability to an interface plugins implement | Default interface method, or `IPlugin2` |
| Remove a method | `[Obsolete(DiagnosticId=...)]` now, remove in next major |
| Ship something not yet stable | `[Experimental("ID")]` or a `-preview` package |
| Expose an error | Stable code + human message; HTTP: problem+json |
| Let scripts drive the desktop app | Named pipe or loopback HTTP with token + Origin check, or a CLI |
| Return a list | `IReadOnlyList<T>` (copy) |

## Worked example

### Example focus-timer tray app: a local automation API for Stream Deck and scripts, then evolving it

**Request.** Users want a Stream Deck button and an AutoHotkey script to start focus sessions from saved presets. The v0.8 prototype opened `http://+:5000/`, accepted `GET /start?preset=deepwork`, and returned `"OK"` or `"ERR"` as plain text.

**Problems in the prototype.**
- `http://+` listens on **all interfaces**: anyone on the LAN (or a web page via DNS rebinding) could start or stop sessions.
- `GET` with side effects: a browser prefetch or a link in a web page can trigger it.
- No version, no error shape, no auth. Changing anything later breaks every user script.

**Design from the sample first.** Before writing the server, write the client calls users will copy:

```powershell
$token = Get-Content "$env:LOCALAPPDATA\FocusTimer\api-token.txt"
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:47613/v1/sessions/active" `
  -Headers @{ Authorization = "Bearer $token" } `
  -ContentType "application/json" -Body '{ "presetId": "deep-work" }'
```

**After (server).**

Not run — check before use.
```csharp
var builder = WebApplication.CreateSlimBuilder();
builder.WebHost.UseKestrel(k => k.Listen(IPAddress.Loopback, 47613));     // loopback only
builder.Services.AddProblemDetails();

var app = builder.Build();
var token = LocalApiToken.LoadOrCreate();                                  // random 32 bytes, per install, user-only ACL

app.Use(async (ctx, next) =>
{
    if (ctx.Request.Headers.Origin.Count > 0)                              // browsers send Origin; scripts don't
    { ctx.Response.StatusCode = 403; return; }
    if (!LocalApiToken.Matches(ctx.Request.Headers.Authorization, token))  // constant-time compare
    { ctx.Response.StatusCode = 401; return; }
    await next();
});

var v1 = app.MapGroup("/v1");

v1.MapGet("/presets", (IPresetStore store) =>
    store.All().Select(p => new PresetDto(p.Id.Value, p.DisplayName)));

v1.MapPost("/sessions/active", async (StartSessionRequest req, StartSession useCase, CancellationToken ct) =>
{
    var result = await useCase.HandleAsync(new PresetId(req.PresetId), ct);
    return result.IsSuccess
        ? Results.NoContent()
        : Results.Problem(
            type: $"https://example.invalid/errors/{result.Error.Code}",   // stable code users can match on
            title: result.Error.Message,
            statusCode: result.Error.Code == "preset.not_found" ? 404 : 409);
});

app.Run();

public sealed record PresetDto(string Id, string Name);
public sealed record StartSessionRequest(string PresetId);
```

Every rule from this note shows up: version in the path, `POST` for a change, `problem+json` with stable codes, DTOs separate from domain types, loopback plus a per-install token plus an `Origin` check ([[API Security Hardening Checklist]]).

**Evolving it without breaking scripts (v1.1).** Users ask for "start a session of any length". The tempting change is to make `presetId` optional and add `minutes`; that changes meaning for existing callers. Instead, **add**, don't change:

| Change | Safe in v1? | Why |
|---|---|---|
| New endpoint `POST /v1/sessions/custom` with `{ minutes, breakMinutes }` | Yes | Additive |
| New optional field `muteNotifications` on `StartSessionRequest` | Yes | Old clients don't send it; default = current behaviour |
| Rename `presetId` → `id` | **No** | Every script breaks; needs `/v2` |
| Return `200` with a body instead of `204` | **No** for strict clients | Keep `204`; add a `GET` for state |

**The plugin contract follows the same rule.** The Stream Deck plugin uses a small `FocusTimer.Contracts` NuGet package. Adding a member to an interface plugins implement is a binary break, so new capability arrives as a new interface:

Not run — check before use.
```csharp
// v1.0 — shipped; never change
public interface IFocusClient
{
    Task<IReadOnlyList<PresetInfo>> GetPresetsAsync(CancellationToken ct = default);
    Task StartSessionAsync(string presetId, CancellationToken ct = default);
}

// v1.1 — additive: new interface, the implementation supports both
public interface IFocusClientV2 : IFocusClient
{
    Task StartCustomSessionAsync(TimeSpan length, CancellationToken ct = default);
}
```

`EnablePackageValidation` with `PackageValidationBaselineVersion` 1.0.0 fails the build if someone edits `IFocusClient` instead ([[Plugin and Extension Architectures]]).

### Roblox game: a ModuleScript API other scripts depend on

The same discipline applies to a shared module used across a team's places, for example a `Currency` module. Keep the public table small, validate inputs at the boundary, return `(ok, errCode)` pairs with stable codes, and add functions rather than changing argument meaning.

Not run — check before use.
```lua
--!strict
local Currency = {}
Currency.VERSION = "1.2.0"

export type ErrorCode = "invalid_amount" | "insufficient_funds" | "no_profile"

function Currency.spend(player: Player, amount: number, reason: string): (boolean, ErrorCode?)
	if typeof(amount) ~= "number" or amount <= 0 or amount ~= amount or amount % 1 ~= 0 then
		return false, "invalid_amount"
	end
	-- ...
	return true, nil
end

-- 1.2.0: added; spend() unchanged
function Currency.canAfford(player: Player, amount: number): boolean
	-- ...
	return false
end

return Currency
```

## Public surfaces in TypeScript and Python packages

The .NET rules ("start internal, keep the surface small, detect breaks automatically") translate directly.

**TypeScript / npm.** The `exports` field in `package.json` *is* the public surface: anything not listed cannot be imported by consumers (in Node and modern bundlers), which is the equivalent of `internal`.

```json
{
  "name": "@acme/levels-sdk",
  "version": "1.4.0",
  "type": "module",
  "exports": {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./testing": { "types": "./dist/testing.d.ts", "import": "./dist/testing.js" }
  },
  "files": ["dist"],
  "sideEffects": false
}
```

Not run — check before use.
```ts
// src/index.ts — the whole public API, named exports only (no `export *`)
export { createClient } from "./client.js";
export type { ClientOptions, LevelInfo, LeaderboardPage } from "./types.js";
export { LevelsApiError } from "./errors.js";

// src/types.ts — options objects that can grow without breaking callers
export interface ClientOptions {
  baseUrl?: string;                 // new optional fields are non-breaking
  apiKey: string;                   // placeholder in examples: "YOUR_API_KEY"
  timeoutMs?: number;
  fetch?: typeof fetch;             // injectable for tests and non-Node runtimes
}
```

Breaking changes in TypeScript SDKs include more than removed exports: **narrowing a parameter type, widening a return type, adding a required property to an options interface, adding a member to an interface consumers implement, and changing a union's members**. API Extractor (Microsoft) produces an API report file you commit; a diff in that file in a PR is the signal to bump the major or rethink (**check current setup steps**).

**Python / PyPI.** Public = what `__init__.py` exports and lists in `__all__`; everything in `_private` modules is internal by convention. Ship `py.typed` so type checkers see your annotations, keep keyword-only parameters for options (`def connect(url, *, timeout=10.0)`) so new options never shift positions, and deprecate with `warnings.warn(..., DeprecationWarning, stacklevel=2)` for at least one minor release.

Not run — check before use.
```python
# levels_sdk/__init__.py
"""Public API of levels_sdk. Anything not in __all__ may change without notice."""
from levels_sdk._client import Client, ClientOptions
from levels_sdk._errors import LevelsApiError, RateLimited

__all__ = ["Client", "ClientOptions", "LevelsApiError", "RateLimited"]
__version__ = "1.4.0"
```

Not run — check before use.
```python
# levels_sdk/_client.py (excerpt) — deprecating a parameter without breaking callers
import warnings

class Client:
    def top_players(self, guild_id: int, *, limit: int = 10, count: int | None = None) -> list[dict]:
        if count is not None:
            warnings.warn("top_players(count=) is deprecated; use limit=. Removed in 2.0.",
                          DeprecationWarning, stacklevel=2)
            limit = count
        return self._get(f"/v1/guilds/{guild_id}/top", params={"limit": limit})
```

## What great looks like

- [ ] The public surface is listed in one place (`PublicAPI.Shipped.txt`, an API Extractor report, `__all__`, the `exports` map, a Luau module's returned table) and every change to it shows up in review.
- [ ] Every public function takes an options object or keyword-only options, so adding features is non-breaking.
- [ ] Errors are typed and documented: stable codes for HTTP/CLI, exception or error classes for SDKs.
- [ ] Versioning follows SemVer, with a changelog entry for every public change and deprecations that live for at least one minor release.
- [ ] Sample code exists for the top three tasks and runs in CI against the current version.
- [ ] HTTP APIs: versioned path, problem+json, idempotency keys on creating POSTs, cursor pagination, timestamps in ISO 8601 UTC.

## Telling an AI agent to protect a public API

```markdown
## Public API rules (src/index.ts | __init__.py/__all__ | PublicAPI.*.txt | /v1 routes | CLI flags and --json output)
- Do not remove, rename or change the type/meaning of anything public without being asked for a major version.
- New capabilities: add optional fields to options objects, new overloads/functions, or new endpoints. Never add
  required parameters or interface members consumers implement.
- Update the API report / PublicAPI.Unshipped.txt / CHANGELOG in the same change.
- HTTP errors use problem+json with a stable code. CLI --json output keeps existing fields; add new ones only.
- Deprecate first (Obsolete attribute / DeprecationWarning / @deprecated JSDoc) with the replacement named.
```

### Common AI mistakes with public APIs

| Mistake | Who it breaks | Fix |
|---|---|---|
| Renames a function or JSON field "for consistency" | Every consumer and script | Add the new name, deprecate the old |
| Adds a required option or parameter | Every existing call site | Optional with a sensible default |
| `export *` from internal modules | Internals become public by accident | Named exports only |
| Changes CLI human output that scripts parse | Users' automation | Stable `--json` output; human output may change |
| Returns different error shapes per endpoint | Client error handling | One problem+json boundary |

## Pitfalls

- **Public by accident.** `public` on helpers "for tests". Use `InternalsVisibleTo` for the test project.
- **Exposing third-party types** so a dependency's major bump becomes yours.
- **Changing defaults** of optional parameters; old callers silently keep the old value.
- **Records as options types** with positional parameters.
- **Unversioned JSON output** in a CLI that scripts parse.
- **Local HTTP API without an Origin check**: any website the user visits can call it.
- **New idempotency key on every retry.**
- **Breaking changes in a minor** because nobody ran package validation.

## Quick reference

| Tool / attribute | Purpose |
|---|---|
| `EnablePackageValidation` + `PackageValidationBaselineVersion` | Break detection at pack time |
| `Microsoft.DotNet.ApiCompat.Tool` | Same, outside MSBuild |
| `Microsoft.CodeAnalysis.PublicApiAnalyzers` | `PublicAPI.Shipped/Unshipped.txt` |
| `[Obsolete(msg, DiagnosticId=, UrlFormat=)]` | Targeted deprecation |
| `[Experimental("ID")]` | Opt-in unstable APIs (.NET 8+) |
| `[EditorBrowsable(Never)]` | Hide from IntelliSense |
| `AddProblemDetails()` | RFC 9457 errors in ASP.NET Core |
| `IsAotCompatible` | Trim/AOT analyzers |

## FAQ

**Is adding an optional parameter to a public method safe?**
No for binary compatibility: callers compiled against the old signature fail with `MissingMethodException`. Add an overload, or use an options object from the start.

**How do I add a member to an interface plugins implement?**
Add a new interface that extends the old one (as in the worked example), or a default interface method if every target runtime supports it. Never edit a shipped interface in place.

**Do I need `PublicAPI.Shipped.txt` and package validation?**
Package validation with a baseline version catches binary breaks at pack time; the Public API analyzers catch accidental new public surface while coding. For a published SDK, use both.

**What's the minimum for a local HTTP API on Windows?**
Bind to `127.0.0.1` only, require a per-install random token, reject requests with an `Origin` header (or allow-list one), use `POST` for changes, and return `problem+json`. See [[API Security Hardening Checklist]].

**Should a CLI use System.CommandLine?**
It's the standard choice; 2.0 is stable and 3.0.0 shipped on 2026-11-10 with changes from 2.x that this note hasn't described yet (**unverified**). Pin a major and read the release notes before upgrading ([[CLI Tools Build Guide]]).

**How long should deprecated members stay?**
At least one minor release with `[Obsolete]` and a `DiagnosticId`, removed only in the next major. Say what to use instead in the message.

**URL versioning or header versioning for HTTP?**
Path versioning (`/v1/`) for small APIs: visible, easy to route and to test with curl. Stripe-style dated versions only make sense with many long-lived integrators ([[Architecture Case Studies - Web, Backend and SaaS]]).

**What's the Roblox equivalent of semantic versioning?**
Wally and pesde packages use semver; for in-place modules, keep a `VERSION` field and follow the same "add, don't change" rule.

## Unverified / changes fast

- System.CommandLine 3.0 (published 2026-11-10): breaking changes from 2.x not checked. The 2.0 GA date and the 2.0 API shown here were confirmed 2026-11-28.
- `PublicApiAnalyzers` setup steps; API Extractor and `cargo-semver-checks` flags.
- PublicApiGenerator package name.
- *(Added 2026-12-01)* package.json `exports` enforcement differs between Node, bundlers and TypeScript `moduleResolution` settings; API Extractor setup steps not re-checked.

## Real-world references

- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe's dated API versions and idempotency keys, the reference design for both.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 9457 problem details, HTTP semantics, ISO 8601, semver.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — GitHub CLI, ripgrep and Spectre.Console.Cli as CLI design references; the MCP C# SDK as a modern .NET SDK.
- [[Reference Repos - Backends and APIs]] — Keygen API (licensing) and ASP.NET Core samples.
- Microsoft, "Framework Design Guidelines" — https://learn.microsoft.com/dotnet/standard/design-guidelines/
- RFC 9457, "Problem Details for HTTP APIs" — https://www.rfc-editor.org/rfc/rfc9457
- Semantic Versioning 2.0.0 — https://semver.org/
- Command Line Interface Guidelines — https://clig.dev/

## Sources

- https://learn.microsoft.com/dotnet/fundamentals/package-validation/overview — package validation.
- https://learn.microsoft.com/dotnet/fundamentals/package-validation/baseline-version-validator — baseline validator.
- https://learn.microsoft.com/dotnet/fundamentals/apicompat/global-tool — ApiCompat tool.
- https://learn.microsoft.com/dotnet/standard/library-guidance/nuget-package-compatibility-rules — compatibility rules.
- https://devblogs.microsoft.com/dotnet/package-validation/ — announcement.
- https://www.nuget.org/packages/System.CommandLine — 2.0.x versions seen, checked 2026-11.
- https://www.github.com/dotnet/command-line-api/releases — release list (seen in search results, not opened).
- https://learn.microsoft.com/en-us/dotnet/standard/commandline/ — labelled preview when checked 2026-11-27.
- https://learn.microsoft.com/en-us/dotnet/standard/commandline/get-started-tutorial — `Option<T>` with `Description`, `DefaultValueFactory`, `CustomParser`, `Required`, `Recursive`; `SetAction`; `Parse(args).Invoke()`; page updated 2026-05-12, checked 2026-11-28.
- https://learn.microsoft.com/en-us/dotnet/standard/commandline/how-to-parse-and-invoke — async `SetAction((ParseResult, CancellationToken) => Task<int>)`, `InvokeAsync`, don't mix sync and async, `ProcessTerminationTimeout` default 2 s, checked 2026-11-28.
- https://api.nuget.org/v3-flatcontainer/system.commandline/index.json and the registration API — 2.0.0 published 2025-11-11, 2.0.15 latest 2.x, 3.0.0 published 2026-11-10, checked 2026-11-28.

## Related

- [[Plugin and Extension Architectures]] — plugin contracts
- [[CLI Tools Build Guide]] — building the CLI
- [[API Styles and Realtime]] · [[API Security Hardening Checklist]] · [[ASP.NET Core Minimal API Zero to Deployed]]
- [[Error Handling Result Types and Resilience]] — result types and retries
- [[Versioning, Changelogs and Release Notes]] — release communication
- [[Software Architecture MOC]]
- [[Authorization Architecture - Roles, Permissions and Policies]] — resource checks and 403 vs 404
- [[Code Generation - Source Generators, Schemas and API Clients]] — generating clients from your OpenAPI spec
