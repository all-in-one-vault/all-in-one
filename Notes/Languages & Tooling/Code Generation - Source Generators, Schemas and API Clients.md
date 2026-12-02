---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, codegen, source-generators, openapi, protobuf, json-schema, roslyn, tooling]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "When and how to generate code instead of writing it: C# incremental source generators, OpenAPI-to-client generators (openapi-typescript, Hey API, Kiota, NSwag), JSON Schema and Protobuf/buf, SQL-first generators (sqlc, SQLDelight), Rust macros and build scripts, and Roblox networking IDLs (Zap, Blink); with rules for determinism, committing vs generating in CI, drift checks and keeping AI agents from editing generated files."
use-when: ["the same types or API calls are written by hand in two or more languages", "a client keeps breaking because the server API changed", "writing a C# source generator to remove reflection or boilerplate (and keep native AOT working)", "choosing an OpenAPI, Protobuf or JSON Schema generator for TypeScript, C#, Python or Kotlin", "deciding whether generated code is committed to git or built in CI", "making Roblox remotes typed and compact with an IDL"]
stack: [csharp, roslyn, typescript, openapi, python, pydantic, protobuf, rust, kotlin, luau, roblox]
level: intermediate
---

# Code Generation - Source Generators, Schemas and API Clients

> [!summary] TL;DR
> - **Generate code from a single source of truth** when the same shape must exist in several places (server + web + mobile + CLI), when hand-written glue keeps drifting, or when reflection blocks trimming/native AOT. Do not generate code to avoid writing ten lines once.
> - **Three families:** (1) **compile-time generators** inside the language (C# incremental source generators, Rust derive/proc macros, Kotlin KSP, Swift macros); (2) **schema-first generators** (OpenAPI → clients, Protobuf → messages and gRPC, JSON Schema → models, GraphQL → typed operations); (3) **query/IDL-first generators** (sqlc, SQLDelight, Prisma, Roblox Zap/Blink).
> - **For HTTP APIs you own:** make the server emit OpenAPI (ASP.NET Core 9+ `Microsoft.AspNetCore.OpenApi`, FastAPI, Hono/zod-openapi), commit the spec, and generate clients: **openapi-typescript** (types only, 7.x) + **openapi-fetch** for lean TS; **Hey API** (`@hey-api/openapi-ts`, pre-1.0, 0.9x in 2026) for a full SDK; **Kiota** or **NSwag** for .NET; `openapi-python-client` for Python.
> - **Generated code is deterministic, marked, never hand-edited, and checked for drift in CI** (`regenerate && git diff --exit-code`). Commit it when consumers must build without the generator; otherwise generate in the build and git-ignore it. Pin generator versions.
> - **C# source generators must be incremental** (`IIncrementalGenerator` with `ForAttributeWithMetadataName`), target `netstandard2.0`, and never do IO. The old `ISourceGenerator` API is deprecated for new work.
> - Tell AI agents which folders are generated and how to regenerate; otherwise they "fix" generated files and the fix disappears on the next build.

## Use this note when

- A web app, mobile app and CLI each define their own `User`/`Order` types for the same API.
- A field rename on the server broke a client in production.
- Startup is slow or native AOT fails because of reflection (`System.Text.Json` without a context, DI scanning, mapping libraries).
- A Roblox game's remotes send loose tables and the team wants typed, validated, compact networking.
- **Read instead:** [[Designing APIs and SDKs]] for API design itself, [[Contract Testing Between App and Your Own API]] for verifying contracts, [[Data Formats and Serialisation Cheat Sheet]] for choosing JSON/Protobuf/MessagePack, [[Native Interop - P-Invoke, C++ and Native AOT]] for `LibraryImport` (itself a source generator), [[Package Managers and Build Tools]] for wiring tools into builds, [[Remotes and Networking Patterns]] for Roblox networking basics.

## Generate, hand-write, or reflect?

| Situation | Hand-write | Reflect at runtime | Generate |
|---|---|---|---|
| One client, one small API (< 10 endpoints) | ✔ | | |
| Same types in 2+ languages | | | ✔ (schema-first) |
| API changes weekly, several clients | | | ✔ |
| Serialization in a trimmed/AOT app | | ✘ (breaks trimming) | ✔ (`JsonSerializerContext`) |
| Boilerplate per class (INotifyPropertyChanged, mappers, logging) | Tolerable for a few | Slow startup | ✔ (CommunityToolkit.Mvvm, Mapperly, `LoggerMessage`) |
| Plugin discovery | | ✔ (acceptable at startup) | ✔ if AOT |
| SQL queries with typed results | Possible | ORM | ✔ (sqlc, SQLDelight) |
| Roblox remotes with many events | Possible with discipline | | ✔ (Zap/Blink) for bandwidth and validation |

## Family 1: compile-time generators

| Language | Mechanism | Common uses | Built-in or popular examples |
|---|---|---|---|
| C# | **Incremental source generators** (Roslyn `IIncrementalGenerator`) | Serialization, DI registration, MVVM, regex, P/Invoke, logging, mapping, enum helpers | `System.Text.Json` source gen, `[GeneratedRegex]`, `[LibraryImport]`, `[LoggerMessage]`, CommunityToolkit.Mvvm `[ObservableProperty]`, Mapperly |
| Rust | `#[derive]` and procedural macros; `build.rs` build scripts | Serialization (`serde`), CLI parsing (`clap`), Protobuf (`prost-build` in `build.rs`), bindings (`bindgen`) | serde, clap, prost, sqlx `query!` |
| Kotlin | KSP (Kotlin Symbol Processing), compiler plugins | Room, Moshi, Koin annotations, kotlinx.serialization (compiler plugin) | kotlinx.serialization, Room |
| Swift | Macros (Swift 5.9+), plugins | `@Observable`, `#Preview`, Codable synthesis | Observation, SwiftData `@Model` |
| TypeScript | **None in the language.** Use build-time scripts (ts-morph, plain templates) or type-level programming | Route types (TanStack Router, Next.js typed routes), schema-derived types (`z.infer`) | TanStack Router codegen, Prisma client |
| Python | None at compile time; runtime metaprogramming (dataclasses, Pydantic) or codegen scripts | Models from schemas | datamodel-code-generator, Pydantic |
| Go | `go generate` + templates | Enums (`stringer`), mocks, SQL (sqlc), Protobuf | stringer, sqlc, mockgen |
| Luau | None; external IDL compilers emit Luau | Networking, typed data | Zap, Blink |

### C# incremental generator: a complete example

A generator that turns `[FastEnum]` enums into allocation-free `ToDisplayName()`/`TryParseName()` helpers. Not run — check before use.

Project layout:

```text
src/MyApp.Generators/MyApp.Generators.csproj   # the generator (netstandard2.0)
src/MyApp/MyApp.csproj                         # consumes it as an analyzer
tests/MyApp.Generators.Tests/                  # snapshot tests of the output
```

```xml
<!-- src/MyApp.Generators/MyApp.Generators.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>netstandard2.0</TargetFramework>     <!-- required: the compiler host loads netstandard2.0 -->
    <LangVersion>latest</LangVersion>
    <Nullable>enable</Nullable>
    <IsRoslynComponent>true</IsRoslynComponent>
    <EnforceExtendedAnalyzerRules>true</EnforceExtendedAnalyzerRules>
    <IncludeBuildOutput>false</IncludeBuildOutput>
  </PropertyGroup>
  <ItemGroup>
    <!-- Version must not be newer than the Roslyn in the oldest SDK/IDE you support. -->
    <PackageReference Include="Microsoft.CodeAnalysis.CSharp" Version="4.14.0" PrivateAssets="all" />
  </ItemGroup>
</Project>
```

```xml
<!-- src/MyApp/MyApp.csproj (excerpt) -->
<ItemGroup>
  <ProjectReference Include="..\MyApp.Generators\MyApp.Generators.csproj"
                    OutputItemType="Analyzer" ReferenceOutputAssembly="false" />
</ItemGroup>
<PropertyGroup>
  <!-- Write generated files to obj/ so you can read them; do not commit them. -->
  <EmitCompilerGeneratedFiles>true</EmitCompilerGeneratedFiles>
</PropertyGroup>
```

```csharp
// src/MyApp.Generators/FastEnumGenerator.cs
using System.Collections.Immutable;
using System.Linq;
using System.Text;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.Text;

namespace MyApp.Generators;

[Generator(LanguageNames.CSharp)]
public sealed class FastEnumGenerator : IIncrementalGenerator
{
    private const string AttributeName = "MyApp.FastEnumAttribute";

    private const string AttributeSource = """
        // <auto-generated/>
        namespace MyApp
        {
            [global::System.AttributeUsage(global::System.AttributeTargets.Enum)]
            internal sealed class FastEnumAttribute : global::System.Attribute { }

            [global::System.AttributeUsage(global::System.AttributeTargets.Field)]
            internal sealed class DisplayAttribute : global::System.Attribute
            {
                public DisplayAttribute(string name) => Name = name;
                public string Name { get; }
            }
        }
        """;

    public void Initialize(IncrementalGeneratorInitializationContext context)
    {
        context.RegisterPostInitializationOutput(ctx =>
            ctx.AddSource("FastEnumAttribute.g.cs", SourceText.From(AttributeSource, Encoding.UTF8)));

        // Fast path: only symbols with the attribute are ever looked at.
        var enums = context.SyntaxProvider.ForAttributeWithMetadataName(
            AttributeName,
            predicate: static (node, _) => node is Microsoft.CodeAnalysis.CSharp.Syntax.EnumDeclarationSyntax,
            transform: static (ctx, _) => ToModel((INamedTypeSymbol)ctx.TargetSymbol))
            .Where(static m => m is not null)!;

        context.RegisterSourceOutput(enums, static (spc, model) => spc.AddSource($"{model!.FullName}.FastEnum.g.cs",
            SourceText.From(Render(model), Encoding.UTF8)));
    }

    // Models must be equatable value types/records with no symbols inside, or caching breaks.
    private sealed record EnumModel(string Namespace, string Name, string FullName, string Accessibility,
        EquatableArray<(string Member, string Display)> Members);

    private static EnumModel? ToModel(INamedTypeSymbol symbol)
    {
        var members = symbol.GetMembers().OfType<IFieldSymbol>()
            .Where(f => f.IsConst)
            .Select(f =>
            {
                var display = f.GetAttributes()
                    .FirstOrDefault(a => a.AttributeClass?.ToDisplayString() == "MyApp.DisplayAttribute")?
                    .ConstructorArguments.FirstOrDefault().Value as string;
                return (f.Name, display ?? f.Name);
            })
            .ToImmutableArray();

        var ns = symbol.ContainingNamespace.IsGlobalNamespace ? "" : symbol.ContainingNamespace.ToDisplayString();
        var access = symbol.DeclaredAccessibility == Accessibility.Public ? "public" : "internal";
        return new EnumModel(ns, symbol.Name, symbol.ToDisplayString().Replace('.', '_'), access, new(members));
    }

    private static string Render(EnumModel m)
    {
        var sb = new StringBuilder();
        sb.AppendLine("// <auto-generated/>").AppendLine("#nullable enable");
        if (m.Namespace.Length > 0) sb.AppendLine($"namespace {m.Namespace};");
        sb.AppendLine($"{m.Accessibility} static class {m.Name}Extensions").AppendLine("{");
        sb.AppendLine($"    public static string ToDisplayName(this {m.Name} value) => value switch").AppendLine("    {");
        foreach (var (member, display) in m.Members)
            sb.AppendLine($"        {m.Name}.{member} => \"{Escape(display)}\",");
        sb.AppendLine("        _ => value.ToString(),").AppendLine("    };").AppendLine();
        sb.AppendLine($"    public static bool TryParseName(string? text, out {m.Name} value)").AppendLine("    {");
        sb.AppendLine("        switch (text)").AppendLine("        {");
        foreach (var (member, _) in m.Members)
            sb.AppendLine($"            case \"{member}\": value = {m.Name}.{member}; return true;");
        sb.AppendLine("            default: value = default; return false;").AppendLine("        }").AppendLine("    }");
        sb.AppendLine("}");
        return sb.ToString();
    }

    private static string Escape(string s) => s.Replace("\\", "\\\\").Replace("\"", "\\\"");
}

/// <summary>Value-equality wrapper so the incremental pipeline can cache models.</summary>
public readonly struct EquatableArray<T>(ImmutableArray<T> items) : System.IEquatable<EquatableArray<T>>
{
    private readonly ImmutableArray<T> _items = items;
    public ImmutableArray<T> AsImmutableArray() => _items.IsDefault ? ImmutableArray<T>.Empty : _items;
    public bool Equals(EquatableArray<T> other) => AsImmutableArray().SequenceEqual(other.AsImmutableArray());
    public override bool Equals(object? obj) => obj is EquatableArray<T> o && Equals(o);
    public override int GetHashCode() => AsImmutableArray().Aggregate(17, (h, x) => h * 31 + (x?.GetHashCode() ?? 0));
    public System.Collections.Generic.IEnumerator<T> GetEnumerator() => ((System.Collections.Generic.IEnumerable<T>)AsImmutableArray()).GetEnumerator();
}
```

Usage:

```csharp
using MyApp;

[FastEnum]
public enum Theme
{
    [Display("Match Windows")] System,
    Light,
    Dark,
}

// Generated: Theme.System.ToDisplayName() == "Match Windows"; ThemeExtensions.TryParseName("Dark", out var t)
```

Rules that keep generators fast and correct:
- **`IIncrementalGenerator` only.** `ISourceGenerator` re-runs on every keystroke in the IDE and is deprecated for new generators.
- **`ForAttributeWithMetadataName`** for attribute-driven generators: much faster than scanning all syntax.
- **Models are equatable and symbol-free** (records of strings, `EquatableArray`). Holding `ISymbol` or `Compilation` in models defeats caching and slows the IDE.
- **No IO, no network, no `DateTime.Now`** inside generators. Extra inputs come through `AdditionalTextsProvider` (for example a JSON file listed as `<AdditionalFiles>`).
- **Report diagnostics** (`spc.ReportDiagnostic`) for misuse instead of generating broken code.
- **Test with snapshots**: run the generator with `CSharpGeneratorDriver` in a unit test and verify output with Verify.SourceGenerators ([[Snapshot Testing with Verify]]).
- `Microsoft.CodeAnalysis.CSharp` version: pick one that the oldest supported SDK/Visual Studio ships (4.14.0 above is illustrative, **unverified** which Roslyn ships with each .NET 10/11 SDK band).

Built-in generators to prefer before writing your own (all compatible with trimming/AOT):

| Need | Use |
|---|---|
| JSON without reflection | `[JsonSerializable(typeof(T))] partial class AppJsonContext : JsonSerializerContext` |
| Regex | `[GeneratedRegex("...")] private static partial Regex MyRegex();` |
| P/Invoke | `[LibraryImport("user32.dll")]` |
| High-performance logging | `[LoggerMessage(Level = LogLevel.Information, Message = "...")]` |
| Config binding without reflection | `EnableConfigurationBindingGenerator` (.NET 8+) |
| MVVM properties and commands | CommunityToolkit.Mvvm `[ObservableProperty]`, `[RelayCommand]` ([[MVVM and Dependency Injection]]) |
| Object mapping | Mapperly (source-generated, no reflection) |

## Family 2: schema-first generators

### OpenAPI → clients

Flow for an API you own:

```text
server code ──(build)──▶ openapi.json (committed) ──▶ generators ──▶ TS client · .NET client · Python client · Kotlin client
                                   │
                                   └──▶ contract tests, docs, mock servers
```

| Producer | How to emit OpenAPI |
|---|---|
| ASP.NET Core 9+ | `builder.Services.AddOpenApi(); app.MapOpenApi();` plus build-time generation with `Microsoft.Extensions.ApiDescription.Server` (**unverified** exact MSBuild property names) ([[ASP.NET Core Minimal API Zero to Deployed]]) |
| FastAPI | Built in: `app.openapi()`; dump to file in CI ([[Python FastAPI Backend Zero to Deployed]]) |
| Hono | `@hono/zod-openapi` routes ([[Node and TypeScript APIs with Hono and Fastify]]) |
| Go | `huma`, `ogen` (spec-first), or swag annotations ([[Go API Backend Zero to Deployed]]) |

| Consumer | Generator | Output | Notes (2026-12) |
|---|---|---|---|
| TypeScript (lean) | **openapi-typescript** 7.x + **openapi-fetch** | Types only + tiny typed `fetch` wrapper | No runtime per endpoint; great for web apps and extensions |
| TypeScript (full SDK) | **@hey-api/openapi-ts** | SDK functions per operation, clients, optional Zod/Valibot validators, TanStack Query plugins | Pre-1.0: breaking changes between 0.x minors; pin exactly |
| TypeScript (React Query focus) | orval, Kubb | Hooks + mocks (MSW) | Check maintenance before adopting |
| .NET | **Kiota** (Microsoft), **NSwag**, Refitter (Refit interfaces) | Typed clients | Kiota generates a fluent request-builder API; NSwag classic clients |
| Python | `openapi-python-client` | httpx-based client + attrs models | |
| Kotlin (KMP) | OpenAPI Generator `kotlin` with Ktor, or hand-written Ktor + generated DTOs | | [[Kotlin Multiplatform Shared Modules in Practice]] |
| Swift | Apple `swift-openapi-generator` | SwiftPM build plugin | |

TypeScript example with openapi-typescript + openapi-fetch. Not run — check before use.

```json
// package.json (excerpt)
{
  "scripts": {
    "gen:api": "openapi-typescript ../api/openapi.json -o src/api/schema.gen.ts",
    "gen:check": "npm run gen:api && git diff --exit-code -- src/api/schema.gen.ts"
  },
  "devDependencies": {
    "openapi-typescript": "7.13.0"
  },
  "dependencies": {
    "openapi-fetch": "0.15.0"
  }
}
```

(Versions illustrative; openapi-typescript 7.13.0 was cited in a 2026 comparison, openapi-fetch version **unverified**. Pin exact versions either way.)

```ts
// src/api/client.ts
import createClient, { type Middleware } from "openapi-fetch";
import type { paths, components } from "./schema.gen";

export type Session = components["schemas"]["Session"];

const auth: Middleware = {
  async onRequest({ request }) {
    const token = await getAccessToken();          // never hard-code tokens
    if (token) request.headers.set("Authorization", `Bearer ${token}`);
    return request;
  },
};

export const api = createClient<paths>({ baseUrl: import.meta.env.VITE_API_URL });
api.use(auth);

export async function recentSessions(limit = 20): Promise<Session[]> {
  const { data, error, response } = await api.GET("/v1/sessions", { params: { query: { limit } } });
  if (error) throw new ApiError(response.status, error);
  return data;                                       // typed from the spec
}

declare function getAccessToken(): Promise<string | null>;
class ApiError extends Error { constructor(public status: number, public body: unknown) { super(`API ${status}`); } }
```

A renamed field in the spec now fails `tsc` in every consumer instead of failing at runtime.

### JSON Schema → models

Useful for config files, plugin manifests, webhooks you receive, and LLM structured outputs ([[Structured Outputs and Tool Use]]).

```bash
# Python: JSON Schema -> Pydantic v2 models. Not run — check before use.
uvx --from datamodel-code-generator datamodel-codegen \
  --input schemas/plugin-manifest.schema.json --input-file-type jsonschema \
  --output src/myapp/manifest_models.py \
  --output-model-type pydantic_v2.BaseModel \
  --use-annotated --field-constraints --target-python-version 3.13 \
  --disable-timestamp                     # deterministic output: no generation date in the header
```

```bash
# TypeScript and C# from the same schema with quicktype. Not run — check before use.
npx quicktype --src-lang schema schemas/plugin-manifest.schema.json --lang typescript -o src/manifest.gen.ts --just-types
npx quicktype --src-lang schema schemas/plugin-manifest.schema.json --lang csharp --namespace MyApp.Manifest \
  --framework SystemTextJson -o src/Manifest.gen.cs
```

Alternatively, make **Zod** (TS) or **Pydantic** (Python) the source of truth and *export* JSON Schema from it (`z.toJSONSchema` in Zod 4, `Model.model_json_schema()` in Pydantic, **unverified** Zod API name).

### Protobuf and gRPC with buf

Pick Protobuf when you need compact binary messages, streaming RPC, or strict field-number-based evolution (device ↔ desktop sync, game server ↔ admin tools).

```yaml
# buf.gen.yaml — Not run — check before use. Plugin names/versions are examples.
version: v2
plugins:
  - remote: buf.build/protocolbuffers/csharp
    out: gen/csharp
  - remote: buf.build/grpc/csharp
    out: gen/csharp
  - remote: buf.build/bufbuild/es           # TypeScript (protobuf-es)
    out: gen/ts
  - remote: buf.build/protocolbuffers/python
    out: gen/python
```

`buf lint` and `buf breaking --against '.git#branch=main'` in CI catch removed fields and reused numbers before they ship. In .NET, `Grpc.Tools` generates C# at build time from `<Protobuf Include="..."/>` items, so you often do not commit C# output.

### GraphQL

GraphQL Code Generator (`@graphql-codegen/cli`) or gql.tada generate typed operations from the schema and your queries. Same rules: pin, drift-check, never edit output.

## Family 3: SQL- and IDL-first generators

| Tool | Write | Get | Languages |
|---|---|---|---|
| **sqlc** | SQL queries + schema | Typed functions per query | Go, Kotlin, Python, TypeScript (plugins) |
| **SQLDelight** | `.sq` files | Typed Kotlin APIs (KMP) | Kotlin |
| Prisma | `schema.prisma` | Typed client | TS |
| Drizzle | TS schema | Types inferred (no generation step) + migration SQL generated | TS |
| EF Core scaffolding | Existing DB | Entity classes + `DbContext` | C# |
| sqlx (`query!`) | SQL in Rust | Compile-time checked queries against a DB or offline metadata | Rust |
| **Zap** / **Blink** (Roblox) | Networking IDL file | Luau server + client modules with typed, validated, buffer-packed events | Luau |

### Roblox networking IDL (Zap)

Zap (red-blox, MIT) and Blink (1Axen) compile a small IDL into Luau modules that serialise event data into buffers, validate types and sizes on receipt, and give typed `Fire`/`On` functions on both sides. Zap's `0.6.x` line is maintained while a rewrite is in progress (repo README, checked 2026-12-01); Blink was at 0.18.x on its DevForum thread.

Not run — check before use. Syntax is illustrative; **check the current Zap docs**, as the rewrite may change it.

```text
-- net.zap
opt server_output = "src/server/net.luau"
opt client_output = "src/client/net.luau"
opt casing = "PascalCase"

event EquipPet = {
    from: Client,
    type: Reliable,
    call: SingleAsync,
    data: string(1..36),
}

event CoinsChanged = {
    from: Server,
    type: Reliable,
    call: SingleAsync,
    data: u32,
}

event Footstep = {
    from: Client,
    type: Unreliable,
    call: SingleAsync,
    data: struct {
        position: vector(f32),
        material: u8,
    },
}
```

```lua
--!strict
-- Server usage of the generated module (names follow the IDL). Not run — check before use.
local Net = require(game.ServerScriptService.net)

Net.EquipPet.SetCallback(function(player: Player, petId: string)
	-- Type and length already validated by generated code; ownership is still your job.
	local data = Profiles.get(player)
	if data and data.Pets[petId] then
		Pets.equip(player, petId)
	end
end)

Net.CoinsChanged.Fire(somePlayer, 1250)
```

Why it helps: invalid payloads from exploit clients are rejected before your handler runs, payloads are smaller than table-based remotes, and renaming an event updates both sides. It does **not** replace server-side authorization ([[Authorization Architecture - Roles, Permissions and Policies]]) or rate limits ([[Pipelines and Middleware Architecture]]). Run the generator from your Rojo workflow ([[Template - Roblox Rojo Project]]) and commit or ignore output consistently.

## Rules for any generated code

| Rule | Why | How |
|---|---|---|
| **One source of truth** | Two specs drift | Spec emitted by the server build, or schema files in one folder |
| **Deterministic output** | Noisy diffs, false drift alarms | Disable timestamps, sort members, pin generator version |
| **Marked as generated** | Humans and AIs leave it alone; linters skip it | `// <auto-generated/>`, `.gen.ts` suffix, `generated/` folder, `linguist-generated` in `.gitattributes` |
| **Never hand-edited** | Edits vanish on regeneration | Extend with partial classes, wrapper modules, or generator options |
| **Drift check in CI** | Spec changed, clients not regenerated | `gen && git diff --exit-code` |
| **Pinned generator versions** | Silent output changes | Exact versions in lockfiles or tool manifests (`dotnet tool` manifest, `uvx --from pkg==x.y.z`) |
| **Breaking-change gate** | Clients in the wild break | `oasdiff breaking`, `buf breaking` against main ([[Contract Testing Between App and Your Own API]]) |
| **Excluded from coverage and lint** | Noise | Coverage filters, `.eslintignore`/`ignores`, `[ExcludeFromCodeCoverage]`, `# ruff: noqa` file headers |

### Commit generated code or not?

| Commit it when | Generate in the build when |
|---|---|
| Consumers should build without the generator (iOS devs, plugin authors) | The generator runs as part of the normal build (C# source generators, `Grpc.Tools`, Rust `build.rs`) |
| Reviewing diffs of generated clients helps spot API changes | Output is large and churns |
| The generator needs network (remote buf plugins) | The generator is fast and offline |
| Published SDK packages | Internal app code |

`.gitattributes` to collapse generated diffs on GitHub:

```gitattributes
src/api/*.gen.ts      linguist-generated=true
gen/**                linguist-generated=true
*.g.cs                linguist-generated=true
```

## Decision guide

| Situation | Choose |
|---|---|
| Web app + your own HTTP API | Server emits OpenAPI → openapi-typescript + openapi-fetch |
| Need a full TS SDK with validators and React Query hooks | Hey API (pin exactly, pre-1.0) |
| .NET client for your API | Kiota or NSwag; Refitter if you like Refit |
| Many languages, binary, streaming | Protobuf + buf (+ gRPC or Connect) |
| Config/manifests/webhooks shared across languages | JSON Schema + quicktype / datamodel-code-generator |
| C# boilerplate or reflection in AOT apps | Built-in generators first; custom incremental generator if none fits |
| Typed SQL in Go/Kotlin | sqlc / SQLDelight |
| Roblox game with many remotes | Zap or Blink IDL |
| One small API, one client | Hand-write; add generation when a second client appears |

## What great looks like

- [ ] Each shared shape has exactly one source of truth, named in the README.
- [ ] Regeneration is one command (`npm run gen`, `dotnet build`, `buf generate`, `zap net.zap`).
- [ ] CI fails on drift and on breaking spec changes.
- [ ] Generated files are marked, excluded from lint/coverage and collapsed in diffs.
- [ ] Generator versions are pinned; upgrades are separate PRs with reviewed output diffs.
- [ ] Custom C# generators are incremental, symbol-free in models, snapshot-tested, and report diagnostics.
- [ ] AI agent instructions list generated paths and the regenerate command.

## Worked example

### SaaS with a web app, a mobile app and a CLI sharing one API

**Context.** A small SaaS for game-server admins ([[Game Server Admin Panels and Dedicated Server Tools Build Guide]]) has an ASP.NET Core API, a React web app, an Expo mobile app and a .NET CLI for scripting. Each client had hand-written types. A rename from `maxPlayers` to `playerLimit` shipped on the server and broke the mobile app for users who had not updated.

**Changes.**
1. **Source of truth:** the API project emits `openapi.json` at build time; CI commits nothing automatically but fails if the committed `api/openapi.json` differs from the build output.
2. **Breaking-change gate:** `oasdiff breaking main-openapi.json api/openapi.json --fail-on ERR` (**unverified** exact flags) in CI. Renames became "add new field, deprecate old, remove two releases later", following [[Versioning, Changelogs and Release Notes]].
3. **Web and mobile:** a shared `packages/api-client` in the TypeScript monorepo ([[Template - TypeScript Monorepo]]) with openapi-typescript types and an openapi-fetch client plus auth middleware. Both apps import it.
4. **CLI:** Kiota-generated C# client in `src/Cli/ApiClient/` (committed, since the CLI is open source and contributors should not need the generator).
5. **Contract tests:** a handful of consumer tests per client ([[Contract Testing Between App and Your Own API]]).
6. **Agent rules:** `CLAUDE.md` lists `packages/api-client/src/schema.gen.ts` and `src/Cli/ApiClient/**` as generated, with the regenerate commands.

**Result.** The next field change produced a compile error in two clients in the same PR; the developer fixed both before merging. Old mobile versions kept working because the breaking-change gate forced the deprecation path.

### Roblox game: from ad-hoc remotes to an IDL

**Context.** A tycoon game ([[Roblox Genre Playbooks - Obby, Tycoon and Tower Defense]]) had 47 RemoteEvents, each with its own argument checks of varying quality. Exploiters sent tables where strings were expected and crashed handlers; bandwidth from frequent position updates was high on mobile.

**Changes.**
1. All client→server and server→client events described in `net.zap` (or `.blink`), grouped by feature.
2. Generated modules replaced `ReplicatedStorage.Remotes`. Strings got length limits, numbers integer types and ranges, enums real enum types.
3. Unreliable events for cosmetic high-frequency updates (footsteps, emotes).
4. Server handlers now only contain authorization and game logic; type checks disappeared from 47 handlers.
5. The generator runs in the Rojo build script; output is git-ignored and regenerated in CI before `selene` and tests ([[Testing Roblox Games]]).

**Result.** Handler crash logs from malformed payloads went to zero; network receive on mobile dropped noticeably in the developer console (**not benchmarked precisely**). The team kept rate limiting and ownership checks, because typed payloads are not permission checks.

### Also applies to: a Discord bot's slash command definitions

Define commands once (a TypeScript `commands.ts` with discord.js builders, or a JSON file) and generate both the registration payload and typed option accessors for handlers, so a renamed option fails type-checking instead of returning `null` at runtime. The same drift check applies: registration JSON is regenerated and compared in CI before deploy ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

## Telling an AI agent

```markdown
## Generated code
- Never edit generated files: **/*.gen.ts, **/*.g.cs, gen/**, src/Cli/ApiClient/**, src/*/net.luau.
  Change the source (api/openapi.json, schemas/*.json, proto/*.proto, net.zap, generator code) and run:
  `npm run gen` / `buf generate` / `zap net.zap` / `dotnet build`.
- When an API change is needed, change the server, rebuild the spec, regenerate clients, fix compile errors
  in all clients in the same PR.
- C# generators: IIncrementalGenerator only, ForAttributeWithMetadataName, equatable symbol-free models,
  no IO; add a snapshot test for new output.
- Prefer built-in generators (JsonSerializerContext, GeneratedRegex, LibraryImport, LoggerMessage) over
  reflection in trimmed/AOT apps.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| Edits `schema.gen.ts` to "fix" a type | Change lost on next generation | Fix the spec/server |
| Hand-writes a second `User` type next to the generated one | Drift returns | Import the generated type |
| `ISourceGenerator` with `SyntaxReceiver` | Slow IDE, deprecated | `IIncrementalGenerator` |
| Stores `ISymbol` in the incremental pipeline | No caching, slow typing | Equatable model records |
| Generator targets `net10.0` | Not loaded by the compiler | `netstandard2.0` |
| Unpinned `npx openapi-typescript` | Output changes silently | Pin in devDependencies |
| Timestamps in generated headers | Every run shows a diff | Disable timestamps |
| Treats Zap/Blink validation as authorization | Exploits via valid-but-unowned IDs | Ownership checks remain |
| Regenerates clients but not the committed spec | CI drift failures | Regenerate spec first |

## FAQ

**Source generator or T4 templates?**
Source generators for anything that depends on your code (attributes, types). T4 is legacy and runs outside the compiler; avoid for new work.

**How do I debug a C# source generator?**
Set `EmitCompilerGeneratedFiles` to read output under `obj/`, write snapshot tests with `CSharpGeneratorDriver`, and attach a debugger via `<IsRoslynComponent>` launch profiles in Visual Studio (**unverified** current debugging UX in VS 2026).

**Should the server or the clients own the OpenAPI spec?**
Code-first (server emits) is simplest for solo developers. Spec-first (hand-edited YAML, server generated or validated against it) helps when several teams negotiate an API. Either way, one file is the truth.

**Do I still need validation if the client is generated?**
Yes. Generated clients type your own calls; the server must validate every input because other clients exist ([[API Security Hardening Checklist]]).

**Generated code and licences?**
Output is usually yours, but check the generator's licence for runtime libraries it adds (some clients depend on runtime packages with their own licences) ([[Open Source, Closed Source and Licences]]).

**Can AI generate the client instead of a generator?**
An AI can write a first client, but it will not regenerate deterministically after every API change. Use generators for anything that must track a changing contract.

## Pitfalls

- **Two sources of truth.**
- **Hand edits to generated files.**
- **Unpinned generators** and timestamped output.
- **No drift or breaking-change checks.**
- **Non-incremental or symbol-holding C# generators** slowing every keystroke.
- **Generating for one tiny client** where hand-written code is clearer.
- **Confusing typed payloads with authorization** (Roblox IDLs, generated DTOs).
- **Committing generated code inconsistently** (some packages yes, some no) without a rule.

## Checklist

- [ ] Source of truth named; one regenerate command.
- [ ] Generator versions pinned; deterministic output.
- [ ] Generated files marked, excluded from lint/coverage, `linguist-generated`.
- [ ] CI: drift check + breaking-change gate.
- [ ] C# generators incremental with snapshot tests.
- [ ] Agent instructions list generated paths.

## Quick reference

| Task | Command |
|---|---|
| TS types from OpenAPI | `openapi-typescript openapi.json -o src/api/schema.gen.ts` |
| Hey API SDK | `npx @hey-api/openapi-ts -i openapi.json -o src/client` (pin exact version) |
| .NET client (Kiota) | `kiota generate -l CSharp -d openapi.json -o src/ApiClient -n MyApp.ApiClient` (**unverified** flags) |
| Python client | `openapi-python-client generate --path openapi.json` |
| JSON Schema → Pydantic | `datamodel-codegen --input x.schema.json --output-model-type pydantic_v2.BaseModel` |
| Protobuf | `buf generate`, `buf lint`, `buf breaking --against '.git#branch=main'` |
| Drift check | `<gen> && git diff --exit-code` |
| See C# generator output | `<EmitCompilerGeneratedFiles>true</EmitCompilerGeneratedFiles>` → `obj/**/generated/` |
| Roblox IDL | `zap net.zap` / `blink net.blink` |

## Unverified / changes fast

- openapi-typescript 7.13.0 and Hey API 0.96–0.98 versions come from a 2026 comparison article and a mirror listing; Hey API is pre-1.0 with breaking 0.x releases. openapi-fetch version not checked.
- Zap is mid-rewrite (0.6.x maintained); the IDL syntax shown may differ in the rewrite. Blink 0.18.x from its DevForum thread title.
- Kiota CLI flags, oasdiff flags, ASP.NET Core build-time OpenAPI MSBuild properties, Zod 4 JSON Schema export name, buf remote plugin names, `Microsoft.CodeAnalysis.CSharp` version per SDK band: from memory.
- Kiota was not covered by the 2026-12-01 search results.

## Real-world references

- [[Reference Repos - Backends and APIs]]: APIs that publish OpenAPI and generated SDKs.
- [[Reference Repos - Roblox and Luau]]: networking libraries and IDL tools.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: tools built on code generation.
- [[Standards, RFCs and Specs Every App Developer Meets]]: OpenAPI, JSON Schema, Protobuf specs.
- Roslyn incremental generators cookbook: https://github.com/dotnet/roslyn/blob/main/docs/features/incremental-generators.cookbook.md
- openapi-typescript: https://openapi-ts.dev/ · Hey API: https://heyapi.dev/
- Zap: https://github.com/red-blox/zap · Blink: https://github.com/1Axen/blink

## Sources

- https://github.com/red-blox/zap: Zap purpose, MIT, rewrite branch, 0.6.x maintained (search result summary), checked 2026-12-01.
- https://devforum.roblox.com/t/blink-an-idl-compiler-written-in-luau-for-roblox-buffer-networking-0185/2959671: Blink 0.18.5 (thread title), checked 2026-12-01.
- https://dev.to/nyaomaru/which-openapi-codegen-should-you-choose-openapi-typescript-vs-hey-api-vs-orval-vs-kubb-100p: openapi-typescript 7.13.0 vs Hey API 0.96.1 comparison (search result summary), checked 2026-12-01.
- https://npmjs.com/package/@hey-api/openapi-ts: pre-1.0 status (search result summary), checked 2026-12-01.
- https://github.com/dotnet/roslyn/blob/main/docs/features/incremental-generators.md: incremental generator guidance, from memory.
- https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/source-generation: JSON source generation, from memory.

## Related

- [[Designing APIs and SDKs]] · [[Contract Testing Between App and Your Own API]]
- [[Data Formats and Serialisation Cheat Sheet]] · [[Structured Outputs and Tool Use]]
- [[Native Interop - P-Invoke, C++ and Native AOT]]: `LibraryImport` and AOT
- [[Package Managers and Build Tools]] · [[Template - TypeScript Monorepo]]
- [[Kotlin Multiplatform Shared Modules in Practice]]: sharing contracts with KMP clients
- [[Remotes and Networking Patterns]] · [[Template - Roblox Rojo Project]]
- [[Languages & Tooling MOC]]
