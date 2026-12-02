---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, conventions, style, csharp, typescript, luau]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "A house style for projects built in C#/.NET, TypeScript and Luau: naming, folder layout, async, errors, logging, nullability, immutability, comments, test names, formatters and linters, with ready .editorconfig, Directory.Build.props, biome.json, stylua.toml, selene.toml and .luaurc files."
use-when: ["starting a new C#, TypeScript or Roblox repo and need the config files", "an AI assistant is about to write code and needs the house style", "naming a type, file, test or folder", "deciding how to handle errors, nulls or async in a new module", "setting up format-on-save and lint gates in CI"]
stack: [csharp, dotnet, typescript, node, luau, roblox, biome, csharpier, stylua, selene]
level: intermediate
---

# Coding Conventions - CSharp, TypeScript and Luau

One house style for C#, TypeScript and Luau projects. An AI writing code in a repo that uses this vault should follow this note unless the repo already has its own config files, in which case **the repo wins**. Deeper material lives elsewhere: analyzers and nullable migration in [[Static Analysis and Nullable Reference Types]], language features in [[Modern CSharp Cheat Sheet]], [[TypeScript Essentials for Apps]] and [[Luau Language Essentials]], error design in [[Error Handling Result Types and Resilience]].

> [!summary] TL;DR
> - **Formatters decide layout, not people:** CSharpier (or `dotnet format`) for C#, Biome for TS/JS/JSON, StyLua for Luau. Format on save, check in CI, never argue about spaces.
> - **Strict everywhere:** `<Nullable>enable</Nullable>` + `TreatWarningsAsErrors` in C#; `"strict": true` + `noUncheckedIndexedAccess` in TS; `--!strict` at the top of every Luau file.
> - **Naming:** C# `PascalCase` types/members, `_camelCase` private fields, `Async` suffix; TS `camelCase` values, `PascalCase` types, `kebab-case.ts` files; Luau `PascalCase` modules/types, `camelCase` locals and functions, `SCREAMING_SNAKE` constants.
> - **Errors:** throw for bugs and truly unexpected failures; return a result (`Result<T>`, discriminated union, `(ok, value)`) for expected failures the caller must handle. Never swallow an exception silently.
> - **Async:** async all the way down, pass `CancellationToken`/`AbortSignal`, no `.Result`/`.Wait()`, no floating promises; in Luau use `task.*`, never `wait()`/`spawn()`.
> - Tests are named `Method_State_ExpectedResult` (C#) or as a plain sentence (TS/Luau `it("returns 0 for an empty cart")`).

## Use this note when

- You are starting a repo and want the config files to paste in (scroll to **Config files**).
- You are an AI assistant about to generate code and need to know how it should look.
- You are unsure how to name something, where a file goes, or how to report an error.

Read instead: [[Static Analysis and Nullable Reference Types]] for analyzer packages, CodeQL and banned APIs; [[Git Conventions and Templates]] for commit and branch names; [[SOLID and Clean Code in CSharp]] for design rules rather than style; [[Luau Strict Typing and the New Type Solver]] for type-level Luau.

## Naming

| Thing | C# | TypeScript | Luau |
|---|---|---|---|
| Type / class / record | `PascalCase` (`PlayerProfile`) | `PascalCase` (`PlayerProfile`) | `PascalCase` (`type PlayerProfile = {...}`) |
| Interface | `IPascalCase` (`IClock`) | `PascalCase`, no `I` (`Clock`) | `PascalCase` type |
| Method / function | `PascalCase` (`LoadAsync`) | `camelCase` (`loadProfile`) | `camelCase` for local functions, `PascalCase` for module methods called with `:` (`Inventory:AddItem`) |
| Local / parameter | `camelCase` | `camelCase` | `camelCase` |
| Private field | `_camelCase` | `#field` (true private) or `private field` | `self._field` (leading underscore = private by convention) |
| Constant | `PascalCase` (`MaxRetries`) | `SCREAMING_SNAKE` for module-level literals, `camelCase` otherwise | `SCREAMING_SNAKE` (`MAX_RETRIES`) |
| Enum and members | `PascalCase` / `PascalCase` | Prefer union of string literals: `type Tier = "free" \| "pro"` | Table of string constants or a union type |
| Boolean | `IsEnabled`, `HasItems`, `CanSave` | `isEnabled`, `hasItems` | `isEnabled` |
| Async | Suffix `Async` (`SaveAsync`) | No suffix; return type says `Promise<T>` | Functions that yield: suffix `Async` to match Roblox APIs (`loadDataAsync`) |
| Event | `PascalCase` noun/past tense (`ProfileSaved`) | `onProfileSaved` handler, `profileSaved` event name | Signal `ProfileSaved`, RemoteEvent instance `ProfileSaved` |
| Generic type parameter | `T`, `TKey`, `TResult` | `T`, `TKey` | `T` |
| File | One public type per file, file = type name (`PlayerProfile.cs`) | `kebab-case.ts`, React components `PascalCase.tsx` | ModuleScript `PascalCase.luau` (`DataService.luau`), scripts `*.server.luau` / `*.client.luau` with Rojo |
| Folder / namespace | `Company.Product.Feature` matches folder path | `kebab-case` folders | `PascalCase` folders under `src/` |
| Test file | `PlayerProfileTests.cs` in `Product.Tests` | `player-profile.test.ts` next to source | `PlayerProfile.spec.luau` (TestEZ / Jest-Lua convention) |

Rules that apply to all three:

- **Name by meaning, not type:** `retryDelay` not `intValue`, `customerIds` not `list`.
- **Units in the name** when the type doesn't carry them: `timeoutMs`, `sizeBytes`, `angleDegrees`. In C# prefer `TimeSpan` so the name doesn't need it.
- **Acronyms:** two letters stay upper (`IOStream`, `UIRoot`), three or more become word case (`HttpClient`, `JsonParser`, `apiUrl`). Same in TS (`parseHtml`, `userId`).
- No Hungarian prefixes (`strName`), no `Manager`/`Helper`/`Util` when a real noun exists (`ProfileStore` beats `ProfileManager`).

## File and folder layout

### C# / .NET solution

Not run — check before use.
```text
MyApp/
├─ .editorconfig
├─ .gitattributes / .gitignore
├─ Directory.Build.props        # shared MSBuild settings (nullable, warnings, LangVersion)
├─ Directory.Packages.props     # central package versions (ManagePackageVersionsCentrally)
├─ global.json                  # pins the SDK
├─ MyApp.slnx                   # new XML solution format (.sln still fine)
├─ src/
│  ├─ MyApp/                    # entry point (WPF/WinUI/console/web)
│  ├─ MyApp.Core/               # domain + application logic, no UI or IO references
│  └─ MyApp.Infrastructure/     # file system, HTTP, database, OS APIs
└─ tests/
   ├─ MyApp.Core.Tests/
   └─ MyApp.Infrastructure.Tests/
```

- One project per deployable plus `Core` and `Infrastructure`. Do not split further until a folder hurts ([[Modularity and Dependency Management]]).
- Folders by **feature** inside a project (`Profiles/`, `Billing/`), not by kind (`Models/`, `Services/`) once there are more than ~15 files.
- File-scoped namespaces (`namespace MyApp.Core.Profiles;`), one public type per file, `internal` by default, `sealed` by default for classes not designed for inheritance.

### TypeScript app or package

Not run — check before use.
```text
my-app/
├─ biome.json
├─ tsconfig.json
├─ package.json                 # "type": "module", "packageManager": "pnpm@x.y.z"
├─ src/
│  ├─ index.ts                  # entry; exports only
│  ├─ features/
│  │  └─ profile/
│  │     ├─ profile-service.ts
│  │     ├─ profile-service.test.ts
│  │     └─ profile-schema.ts   # Zod schemas live next to the code that uses them
│  └─ lib/                      # small shared helpers, no feature logic
└─ tests/e2e/                   # Playwright, if any
```

- ES modules only. Named exports, no default exports (renames stay consistent, tree-shaking is clearer). Next.js pages/layouts are the exception because the framework requires `export default`.
- No barrel files (`index.ts` re-exporting a folder) inside an app: they slow builds and cause import cycles. One barrel at a package's public entry is fine.

### Luau / Roblox with Rojo

Not run — check before use.
```text
my-game/
├─ default.project.json         # Rojo tree
├─ wally.toml / rokit.toml      # packages / toolchain pins
├─ stylua.toml  selene.toml  .luaurc
└─ src/
   ├─ server/                   # ServerScriptService
   │  ├─ init.server.luau       # bootstrapper: requires services, calls :Init() then :Start()
   │  └─ Services/DataService.luau
   ├─ client/                   # StarterPlayerScripts
   │  ├─ init.client.luau
   │  └─ Controllers/UiController.luau
   └─ shared/                   # ReplicatedStorage
      ├─ Types.luau
      ├─ Config/Items.luau
      └─ Net/Remotes.luau
```

- One `Script` and one `LocalScript` as entry points; everything else is a `ModuleScript`. See [[Frameworks and Libraries]] and [[Studio Workflow, Tooling and Testing]].
- Secrets and authority stay in `server/`. Anything in `shared/` is visible to exploiters ([[Client-Server Architecture and Remote Security]]).

## Async rules

| Rule | C# | TypeScript | Luau |
|---|---|---|---|
| Don't block on async | Never `.Result`, `.Wait()`, `.GetAwaiter().GetResult()` in app code | Never sync XHR, never busy-wait | Never `while not done do end`; use `task.wait()` or a signal |
| Cancellation | Last parameter `CancellationToken cancellationToken = default`, pass it down | Accept `{ signal }: { signal?: AbortSignal }`, pass to `fetch` | Track a `cancelled` flag or use a Promise library's `cancel` |
| Fire-and-forget | Only via a helper that logs exceptions; never `async void` except event handlers | Lint-ban floating promises; use `void promise.catch(log)` when intentional | `task.spawn(fn)` and wrap the body in `pcall` so errors are logged |
| Library code | `ConfigureAwait(false)` in libraries, not needed in apps (UI or ASP.NET Core) | n/a | n/a |
| Parallel work | `Task.WhenAll`, `Parallel.ForEachAsync` with `MaxDegreeOfParallelism` | `Promise.all` / `Promise.allSettled`, limit with `p-limit` | `task.spawn` per item + counter, or a Promise library's `Promise.all` |
| Timeouts | `CancellationTokenSource.CancelAfter`, `Task.WaitAsync(TimeSpan)` | `AbortSignal.timeout(ms)` | `task.delay(seconds, cancel)` |
| Old APIs | No `Thread.Sleep` in async code (`await Task.Delay`) | No callback APIs when a promise version exists (`node:fs/promises`) | Never `wait`, `spawn`, `delay` (deprecated) - use `task.wait`, `task.spawn`, `task.delay` |

More detail: [[Concurrency Models - .NET, TypeScript, Python and Luau]].

## Error handling

| Situation | Do this |
|---|---|
| Bug / broken invariant (null where impossible, bad enum) | Throw (`InvalidOperationException`, `ArgumentException`; TS `throw new Error`; Luau `error()`). Crash loudly in debug. |
| Expected failure the caller must handle (file missing, validation failed, not found, network down) | Return a result: C# `Result<T>`/`OneOf` or `bool TryX(out T)`; TS discriminated union `{ ok: true, value } \| { ok: false, error }`; Luau `return false, "reason"` or a typed result table. |
| Calling Roblox APIs that can fail (DataStore, HttpService, MarketplaceService, Teleport) | Always `pcall`/`xpcall` with retries and backoff ([[DataStores, Session Locking and ProfileStore]]). |
| Catch blocks | Catch the **narrowest** type, add context, rethrow with `throw;` (never `throw ex;` - loses the stack). Catch-all only at boundaries (UI command, request handler, top-level `task.spawn`). |
| User-facing messages | Map error codes to friendly text at the UI edge; never show stack traces or raw exception messages to users. |
| HTTP APIs | RFC 9457 Problem Details (`application/problem+json`) from ASP.NET Core `Results.Problem` / Hono `c.json(problem, status)`. |

Never:
- Empty `catch {}` / `catch (e) {}` / `pcall(fn)` with the result ignored.
- Using exceptions for normal control flow in hot loops.
- Returning `null` to mean "error" - return a result type so the reason travels with it.

## Logging

| Rule | C# | TypeScript | Luau |
|---|---|---|---|
| Library | `Microsoft.Extensions.Logging` abstraction + Serilog sink, or source-generated `[LoggerMessage]` | `pino` (server), `console` wrapper in the browser | Small `Log` module wrapping `print`/`warn` with a level and a tag |
| Structured | Message templates: `logger.LogInformation("Saved {ProfileId} in {ElapsedMs}", id, ms)` - never string interpolation | `log.info({ profileId, elapsedMs }, "saved profile")` | `Log.info("Data", "saved profile", { userId = id })` |
| Levels | Trace (dev only), Debug, Information (state changes), Warning (recovered problems), Error (failed operation), Critical (app can't continue) | same names | `debug` stripped in live servers; `warn` and `error` always on |
| Never log | Passwords, tokens, API keys, full card numbers, session cookies, raw request bodies with personal data | same | Player chat or personal data beyond the `UserId` |
| Where | Rolling file in `%LOCALAPPDATA%\MyApp\logs` for desktop ([[Logging and Telemetry for Desktop Apps]]) | stdout as JSON on servers ([[Observability Logs Metrics Traces and Uptime]]) | Output window; analytics events for anything you need to aggregate ([[Analytics, Live Ops and Events]]) |

## Nullability and missing values

- **C#:** `<Nullable>enable</Nullable>` in every project. `string?` means "may be null"; anything else must not be. Validate at the edge with `ArgumentNullException.ThrowIfNull(x)`. Avoid the `!` null-forgiving operator except in tests; each use needs a comment. Use `required` members for DTOs.
- **TypeScript:** `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`. Prefer `undefined` over `null` in your own code; accept both at boundaries (JSON gives `null`). Use `?.` and `??`, never `||` for defaults when `0` or `""` is valid.
- **Luau:** `nil` is the only empty value and a table with `nil` holes breaks `#`. Type optional fields as `field: T?` and narrow with `if x then` before use. Never send arrays with `nil` gaps over remotes.

## Immutability

| Language | Default | How |
|---|---|---|
| C# | Immutable data, mutable services | `record` / `record struct` with `init` properties, `readonly` fields, `IReadOnlyList<T>` in public signatures, `ImmutableArray<T>` / `FrozenDictionary` for lookup tables built once |
| TypeScript | `const` always, `let` only when reassigned, never `var` | `readonly` properties, `ReadonlyArray<T>`, `as const` for literal tables, `Object.freeze` for exported config; spread to update (`{ ...p, name }`) |
| Luau | Config tables frozen | `table.freeze(Config)` for shared config modules (shallow - freeze nested tables too); copy with `table.clone` before mutating a received table |

## Comments and docs

- Comments say **why**, not what. If a comment explains what, rename things instead.
- Public APIs: C# `/// <summary>` XML docs on public types in libraries (turn on `GenerateDocumentationFile`, which also enables the "missing XML comment" warning - suppress `CS1591` in apps). TS: TSDoc `/** ... */` on exported functions. Luau: `--[=[ ... ]=]` Moonwave-style doc blocks on module functions.
- `TODO(owner): text` and `FIXME:` only with a tracked issue; CI can grep them.
- File headers with licence text only if the licence requires it. No author/date banners - Git has that.
- Big decisions go in an ADR, not a comment ([[Architecture Decision Records]]).

## Test naming

| Language | Pattern | Example |
|---|---|---|
| C# (xUnit v3 / MSTest / NUnit) | `Method_StateUnderTest_ExpectedBehaviour` in class `<TypeUnderTest>Tests` | `Apply_ExpiredCoupon_ReturnsOriginalPrice` |
| TypeScript (Vitest) | `describe("<unit>")` + `it("<does something> when <condition>")` | `it("returns the original price when the coupon has expired")` |
| Luau (TestEZ / Jest-Lua) | `describe` + `it` sentence, same as TS | `it("rejects a purchase when the player has too few coins")` |

Arrange / Act / Assert with blank lines between, one behaviour per test, no logic (loops, `if`) in tests. See [[Unit Testing in .NET]], [[Test Runners per Language Compared]] and [[Testing Roblox Games]].

## Formatting and lint tools

| Language | Formatter | Linter / analyzer | Type check | CI command |
|---|---|---|---|---|
| C# | **CSharpier** (opinionated, fast) - or `dotnet format` if you want only `.editorconfig` rules | Roslyn analyzers (`AnalysisLevel` = `latest-recommended`), `Meziantou.Analyzer`, `Roslynator.Analyzers` | compiler, `Nullable` | `dotnet csharpier check .` then `dotnet build -warnaserror` |
| TS / JS / JSON / CSS | **Biome** (format + lint in one Rust binary) - Prettier only if a framework plugin needs it | Biome rules; add `typescript-eslint` only for type-aware rules Biome lacks (it needs `typescript@6` or the TS 6 alias until it supports TS 7, see [[TypeScript Essentials for Apps]]) | `tsc --noEmit` | `biome ci .` then `tsc --noEmit` |
| Luau | **StyLua** | **selene** (`std = "roblox"`) plus `luau-lsp analyze` for type errors | `--!strict`, luau-lsp | `stylua --check src` then `selene src` |
| Markdown | Biome does not format Markdown yet (**unverified**, check release notes); use Prettier or leave it | markdownlint (optional) | n/a | |

Pick **one** formatter per language. Running CSharpier and `dotnet format whitespace` together makes them fight; if you use CSharpier, run `dotnet format` only for `style` and `analyzers` fixes.

## Config files

### `.editorconfig` (repo root, all languages)

Not run — check before use.
```ini
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 2

[*.{cs,csx}]
indent_size = 4
max_line_length = 120

[*.{luau,lua}]
indent_style = tab
indent_size = 4

[*.{sln,ps1,psm1,bat,cmd}]
end_of_line = crlf

[*.{md,markdown}]
trim_trailing_whitespace = false

[*.{xml,csproj,props,targets,slnx,xaml,axaml,resx}]
indent_size = 2

#### C# style ####
[*.cs]
# Usings and namespaces
dotnet_sort_system_directives_first = true
csharp_using_directive_placement = outside_namespace:warning
csharp_style_namespace_declarations = file_scoped:warning

# var and expression style
csharp_style_var_for_built_in_types = true:suggestion
csharp_style_var_when_type_is_apparent = true:suggestion
csharp_style_var_elsewhere = true:suggestion
csharp_style_expression_bodied_methods = when_on_single_line:suggestion
csharp_style_expression_bodied_properties = true:suggestion
csharp_prefer_braces = true:warning
csharp_style_prefer_primary_constructors = true:suggestion
csharp_style_prefer_collection_expression = when_types_loosely_match:suggestion
dotnet_style_prefer_conditional_expression_over_return = false:silent

# Null checks
csharp_style_conditional_delegate_call = true:suggestion
dotnet_style_coalesce_expression = true:warning
dotnet_style_null_propagation = true:warning
csharp_style_prefer_null_check_over_type_check = true:warning

# Modifiers
dotnet_style_require_accessibility_modifiers = for_non_interface_members:warning
dotnet_style_readonly_field = true:warning
csharp_prefer_static_local_function = true:suggestion

# Naming: interfaces start with I
dotnet_naming_rule.interfaces_start_with_i.severity = warning
dotnet_naming_rule.interfaces_start_with_i.symbols = interfaces
dotnet_naming_rule.interfaces_start_with_i.style = prefix_i
dotnet_naming_symbols.interfaces.applicable_kinds = interface
dotnet_naming_style.prefix_i.required_prefix = I
dotnet_naming_style.prefix_i.capitalization = pascal_case

# Naming: types and non-field members PascalCase
dotnet_naming_rule.types_pascal.severity = warning
dotnet_naming_rule.types_pascal.symbols = types_and_members
dotnet_naming_rule.types_pascal.style = pascal
dotnet_naming_symbols.types_and_members.applicable_kinds = class, struct, enum, delegate, method, property, event, namespace
dotnet_naming_style.pascal.capitalization = pascal_case

# Naming: private fields _camelCase
dotnet_naming_rule.private_fields_underscore.severity = warning
dotnet_naming_rule.private_fields_underscore.symbols = private_fields
dotnet_naming_rule.private_fields_underscore.style = underscore_camel
dotnet_naming_symbols.private_fields.applicable_kinds = field
dotnet_naming_symbols.private_fields.applicable_accessibilities = private, private_protected
dotnet_naming_style.underscore_camel.required_prefix = _
dotnet_naming_style.underscore_camel.capitalization = camel_case

# Naming: constants PascalCase (must come before the private field rule wins - order by specificity)
dotnet_naming_rule.constants_pascal.severity = warning
dotnet_naming_rule.constants_pascal.symbols = constants
dotnet_naming_rule.constants_pascal.style = pascal
dotnet_naming_symbols.constants.applicable_kinds = field, local
dotnet_naming_symbols.constants.required_modifiers = const

# Naming: async methods end in Async
dotnet_naming_rule.async_suffix.severity = suggestion
dotnet_naming_rule.async_suffix.symbols = async_methods
dotnet_naming_rule.async_suffix.style = async_suffix
dotnet_naming_symbols.async_methods.applicable_kinds = method
dotnet_naming_symbols.async_methods.required_modifiers = async
dotnet_naming_style.async_suffix.required_suffix = Async
dotnet_naming_style.async_suffix.capitalization = pascal_case

# Analyzer severities worth raising
dotnet_diagnostic.CA2007.severity = none          # ConfigureAwait: not needed in apps
dotnet_diagnostic.CA1848.severity = suggestion    # use LoggerMessage delegates
dotnet_diagnostic.CA2016.severity = warning       # forward CancellationToken
dotnet_diagnostic.CA1062.severity = none          # nullable annotations cover this
dotnet_diagnostic.IDE0005.severity = warning      # unused usings (needs GenerateDocumentationFile or EnforceCodeStyleInBuild)
dotnet_diagnostic.CS1591.severity = none          # missing XML docs in apps

[tests/**.cs]
dotnet_diagnostic.CA1707.severity = none          # allow underscores in test method names
dotnet_diagnostic.CA2007.severity = none
```

The `####` lines are INI comments, not Markdown headings or tags, because they sit inside a code block.

### `Directory.Build.props`

Not run — check before use.
```xml
<Project>
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <LangVersion>latest</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <Deterministic>true</Deterministic>
    <ContinuousIntegrationBuild Condition="'$(CI)' == 'true'">true</ContinuousIntegrationBuild>
    <InvariantGlobalization>false</InvariantGlobalization>
  </PropertyGroup>
</Project>
```

`net10.0` is the LTS released 2025-11; switch to the current LTS when you start a project. Keep `InvariantGlobalization` false for desktop apps that show dates and numbers to users ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).

### CSharpier config (`.csharpierrc.json`)

Not run — check before use.
```json
{
  "printWidth": 120,
  "useTabs": false,
  "indentSize": 4,
  "endOfLine": "lf"
}
```

Install as a local tool so CI and every machine use the same version: `dotnet tool install csharpier` (creates `.config/dotnet-tools.json`), then `dotnet csharpier format .` and `dotnet csharpier check .`. CSharpier 1.x also reads these options from `.editorconfig` (**unverified** for every option - check its docs).

### `tsconfig.json` (app)

Not run — check before use.
```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "noEmit": true
  },
  "include": ["src", "tests"]
}
```

For Vite/React apps use `"module": "ESNext"`, `"moduleResolution": "Bundler"` and add `"jsx": "react-jsx"` and `"lib": ["ES2023", "DOM", "DOM.Iterable"]`.

### `biome.json` (Biome 2.x)

Not run — check before use.
```json
{
  "$schema": "https://biomejs.dev/schemas/2.3.0/schema.json",
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "files": {
    "includes": ["**", "!**/dist", "!**/coverage", "!**/*.gen.ts"]
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100,
    "lineEnding": "lf"
  },
  "javascript": {
    "formatter": {
      "quoteStyle": "double",
      "semicolons": "always",
      "trailingCommas": "all",
      "arrowParentheses": "always"
    }
  },
  "assist": {
    "actions": { "source": { "organizeImports": "on" } }
  },
  "linter": {
    "enabled": true,
    "rules": {
      "preset": "recommended",
      "correctness": {
        "noUnusedVariables": "error",
        "noUnusedImports": "error",
        "useExhaustiveDependencies": "warn"
      },
      "style": {
        "noDefaultExport": "error",
        "useConst": "error",
        "useImportType": "error",
        "noNonNullAssertion": "warn",
        "useNamingConvention": "off"
      },
      "suspicious": {
        "noExplicitAny": "error",
        "noConsole": { "level": "warn", "options": { "allow": ["warn", "error"] } }
      },
      "complexity": {
        "noForEach": "off"
      },
      "nursery": {
        "noFloatingPromises": "error"
      }
    }
  },
  "overrides": [
    {
      "includes": ["**/app/**/page.tsx", "**/app/**/layout.tsx", "*.config.ts"],
      "linter": { "rules": { "style": { "noDefaultExport": "off" } } }
    }
  ]
}
```

> [!note] Build-check finding (2026-11-28)
> The template build checks ([[Template - Vite React SPA]], [[Template - TypeScript Monorepo]]) found that Biome 2.6 deprecates `"recommended": true` in favour of `"preset": "recommended"` inside `linter.rules` (that's what `biome migrate --write` produces), and Tailwind 4 CSS needs `"css": { "parser": { "tailwindDirectives": true } }`. If the block above uses the old key, run `pnpm biome migrate --write` after pasting it.

Set the `$schema` version to the Biome you installed (`pnpm biome --version`); run `pnpm biome migrate --write` after upgrading. `noFloatingPromises` sat in the `nursery` group in Biome 2.x and may have moved or been renamed (**unverified** - if Biome rejects it, delete the line and use `typescript-eslint`'s `no-floating-promises`).

### `stylua.toml`

Not run — check before use.
```toml
syntax = "Luau"
column_width = 120
line_endings = "Unix"
indent_type = "Tabs"
indent_width = 4
quote_style = "AutoPreferDouble"
call_parentheses = "Always"
collapse_simple_statement = "Never"

[sort_requires]
enabled = true
```

### `selene.toml`

Not run — check before use.
```toml
std = "roblox"

[lints]
global_usage = "deny"
shadowing = "warn"
unused_variable = "warn"
deprecated = "warn"
incorrect_standard_library_use = "deny"
mixed_table = "warn"
multiple_statements = "warn"
roblox_incorrect_color3_new_bounds = "deny"
```

Selene's Luau type-syntax support lags behind the language; if it chokes on new syntax, rely on `luau-lsp analyze` for those files and add them to `exclude` (**unverified** for the current selene version). Generate the Roblox standard library with `selene generate-roblox-std` if the bundled one is out of date.

### `.luaurc`

Not run — check before use.
```json
{
  "languageMode": "strict",
  "lint": { "*": true, "LocalShadow": false },
  "lintErrors": false,
  "typeErrors": true,
  "aliases": {
    "shared": "src/shared",
    "server": "src/server",
    "client": "src/client",
    "pkg": "Packages"
  }
}
```

Still put `--!strict` on line 1 of each file: Studio's script editor does not read `.luaurc`.

### Code shapes to copy

Not run — check before use.
```csharp
namespace MyApp.Core.Profiles;

public sealed record PlayerProfile(Guid Id, string DisplayName, int Coins);

public interface IProfileStore
{
    Task<PlayerProfile?> FindAsync(Guid id, CancellationToken cancellationToken = default);
}

public sealed class ProfileService(IProfileStore store, ILogger<ProfileService> logger)
{
    public async Task<Result<PlayerProfile>> AddCoinsAsync(Guid id, int amount, CancellationToken cancellationToken = default)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(amount);

        var profile = await store.FindAsync(id, cancellationToken);
        if (profile is null)
        {
            return Result<PlayerProfile>.Fail("profile.not_found");
        }

        var updated = profile with { Coins = checked(profile.Coins + amount) };
        logger.LogInformation("Added {Amount} coins to {ProfileId}", amount, id);
        return Result<PlayerProfile>.Ok(updated);
    }
}
```

Not run — check before use.
```ts
import { z } from "zod";

export const playerProfileSchema = z.object({
  id: z.uuid(),
  displayName: z.string().min(1).max(32),
  coins: z.number().int().nonnegative(),
});
export type PlayerProfile = z.infer<typeof playerProfileSchema>;

export type Result<T, E extends string = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

export async function loadProfile(
  id: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<Result<PlayerProfile, "not_found" | "invalid" | "network">> {
  let response: Response;
  try {
    response = await fetch(`/api/profiles/${encodeURIComponent(id)}`, { signal });
  } catch {
    return { ok: false, error: "network" };
  }
  if (response.status === 404) return { ok: false, error: "not_found" };
  const parsed = playerProfileSchema.safeParse(await response.json());
  return parsed.success ? { ok: true, value: parsed.data } : { ok: false, error: "invalid" };
}
```

Not run — check before use.
```lua
--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Types = require(ReplicatedStorage.Shared.Types)

local MAX_COINS = 1_000_000_000

local ProfileService = {}

export type AddResult = { ok: true, coins: number } | { ok: false, reason: string }

function ProfileService.addCoins(profile: Types.Profile, amount: number): AddResult
	if amount ~= amount or amount < 0 or amount % 1 ~= 0 then
		return { ok = false, reason = "invalid_amount" }
	end
	local newTotal = math.min(profile.coins + amount, MAX_COINS)
	profile.coins = newTotal
	return { ok = true, coins = newTotal }
end

return table.freeze(ProfileService)
```

(`amount ~= amount` catches NaN, which a client can send through a remote.)

## Python conventions (added 2026-12-01)

Python now appears in this kit's templates ([[Template - Python FastAPI Service]], [[Template - discord.py Bot]], [[Cookbook - Python Automation Recipes]]). Same principles: a formatter decides layout, strict types, explicit errors.

| Topic | Rule |
|---|---|
| Tooling | **uv** for environments and locks; **ruff** for format and lint; **mypy --strict** (or pyright strict) for types; **pytest** + pytest-asyncio for tests |
| Naming | `snake_case` functions, variables, modules; `PascalCase` classes; `SCREAMING_SNAKE` constants; `_leading_underscore` for private |
| Types | Annotate every function; built-in generics (`list[str]`, `dict[str, int]`, `X \| None`); no `Any` at boundaries; Pydantic models for external data |
| Errors | Raise specific exceptions (subclass a domain error); never bare `except:`; `raise ... from exc` to keep the cause |
| Async | `async def` all the way; never call blocking I/O (`requests`, `time.sleep`, sync DB drivers) inside it; `asyncio.to_thread` for unavoidable sync work |
| Paths and text | `pathlib.Path`; always `encoding="utf-8"` |
| Time | `datetime.now(UTC)`; `zoneinfo` + the `tzdata` package on Windows |
| Logging | `logging.getLogger(__name__)`; no `print` in apps; never log secrets |
| Tests | `test_<behaviour>()` sentence-style names: `test_delete_needs_owner_or_mod` |

The ruff and mypy settings below are the ones used in the 2026-12-01 template build checks (ruff 0.17.6, mypy 2.4.1), where they passed on the template code.

```toml
[tool.ruff]
line-length = 100
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "ASYNC", "S", "RUF"]
per-file-ignores = { "tests/*" = ["S101"] }

[tool.mypy]
strict = true
plugins = ["pydantic.mypy"]   # only when the project uses Pydantic
files = ["app"]               # or ["src/<package>"]
```

CI command: `uv run ruff format --check . && uv run ruff check . && uv run mypy && uv run pytest -q`.

## Svelte and GDScript in brief

| Language | Formatter / linter | House rules |
|---|---|---|
| Svelte 5 (SvelteKit 3) | Prettier with `prettier-plugin-svelte` (Biome's Svelte support is partial; **unverified** for 2026-12), `svelte-check` for types | Runes only (`$props`, `$state`, `$derived`); `PascalCase.svelte` components; server code in `src/lib/server/` or `*.server.ts`; see [[Template - SvelteKit 3 App]] |
| GDScript (Godot 4) | Built-in editor formatter is limited; `gdtoolkit` (`gdformat`, `gdlint`) is the common community choice (**unverified** for Godot 4.7) | Static types everywhere; `snake_case` functions and variables, `PascalCase` classes and nodes, `SCREAMING_SNAKE` constants; signals named in past tense (`coin_collected`); see [[Template - Godot 4 Project]] |

## Decision guide

| Situation | Do this |
|---|---|
| Repo already has `.editorconfig`, `biome.json`, `stylua.toml` | **The repo wins.** Follow its config; propose changes in a separate PR, never mixed with a feature. |
| New repo, one language | Paste the matching config files from this note, run the formatter once over everything, commit as `chore: add formatting config`. |
| Existing repo with no formatter | Add the formatter in one commit that only reformats (`style: format with CSharpier`), then add the commit hash to `.git-blame-ignore-revs` so `git blame` skips it. |
| C# naming rule fights an external API (P/Invoke structs, JSON DTOs with snake_case) | Keep the native names in an `Interop/` folder and silence the rule there with a folder-level `.editorconfig` (`[Interop/**.cs]`), or map names with `[JsonPropertyName]`. |
| TS rule fights a framework (Next.js default exports, Astro frontmatter) | Override per glob in `biome.json` `overrides`, not by turning the rule off globally. |
| Luau code shared with a non-Rojo place | Keep `--!strict` and StyLua; selene's `std = "roblox"` still applies. |
| An AI agent keeps breaking the style | Put the CI commands from [[#Quick reference]] into the repo's `CLAUDE.md`/`AGENTS.md` and tell it to run them before saying "done" ([[CLAUDE.md and AGENTS.md Templates per Project Type]]). |

## Quick reference

| Job | C# | TypeScript | Luau |
|---|---|---|---|
| Format everything | `dotnet csharpier format .` | `pnpm biome format --write .` | `stylua src` |
| Check formatting (CI) | `dotnet csharpier check .` | `pnpm biome ci .` | `stylua --check src` |
| Lint | `dotnet build -warnaserror` (analysers run in the build) | `pnpm biome lint .` | `selene src` |
| Type check | the build | `pnpm tsc --noEmit` | `luau-lsp analyze --definitions=globalTypes.d.luau src` |
| Fix what can be fixed | `dotnet format style` / `dotnet format analyzers` | `pnpm biome check --write .` | `stylua src` (selene has no auto-fix) |
| Pre-commit (optional) | Husky.Net or a `pre-commit` hook running the check commands | `lefthook` or `simple-git-hooks` running `biome check --staged` | same hook running `stylua --check` |

## Worked example

**Goal:** apply the house style to a new repo for an example .NET CLI tool (C#, a backup/sync command) that ships with a small TypeScript Discord bot for status messages, and make CI fail on style drift.

1. **Create the root files.** Paste `.editorconfig`, `Directory.Build.props` and `.csharpierrc.json` at the repo root; `biome.json` and `tsconfig.json` in `bot/`.
2. **Pin the tools.** `dotnet new tool-manifest` then `dotnet tool install csharpier` (writes `.config/dotnet-tools.json`); in `bot/`, `pnpm add -D -E @biomejs/biome typescript`.
3. **Format once, separately.** `dotnet csharpier format .` and `pnpm biome check --write .`, commit as `style: apply formatters`, then add that hash to `.git-blame-ignore-revs`.
4. **Fix the warnings the props file turns on.** Expect CS8618/CS8602 (nullable) and IDE0005 (unused usings). Fix nullable properly (`required`, `?`, null checks) — see [[Errors and Fixes - .NET Build and Runtime]].
5. **Name things by the table.** `SnapshotStore` (not `SnapshotManager`), `CreateSnapshotAsync(string sourcePath, CancellationToken cancellationToken)`, private `_fileSystem`, test `Prune_MoreThanLimit_KeepsNewest`. On the bot side, `post-status.ts` exports `postStatus()` returning `{ ok: true, messageId } | { ok: false, error: "rate-limited" | "no-channel" }`.
6. **Add CI.** One job that fails on any drift:
   Not run — check before use.
   ```yaml
   # .github/workflows/style.yml
   name: style
   on: [push, pull_request]
   jobs:
     check:
       runs-on: windows-latest
       steps:
         - uses: actions/checkout@v7
         - uses: actions/setup-dotnet@v6
           with: { global-json-file: global.json }
         - run: dotnet tool restore
         - run: dotnet csharpier check .
         - run: dotnet build -c Release -warnaserror
         - uses: pnpm/action-setup@v4
         - run: pnpm install --frozen-lockfile
           working-directory: bot
         - run: pnpm biome ci . && pnpm tsc --noEmit
           working-directory: bot
   ```
7. **Tell the AI.** Add to `CLAUDE.md`: "Run `dotnet csharpier check .`, `dotnet build -warnaserror` and `pnpm -C bot biome ci .` before finishing; never disable a rule to make a check pass."

Pin action versions to the ones in [[Template - GitHub Actions Release Pipeline for a Windows App]] if they differ.

## Second worked example: a Python discord.py bot joining a C# + TS repo

**Goal:** add the bot from [[Template - discord.py Bot]] under `bot-py/` in the repo from the first example, with the same "CI fails on drift" rule.

1. **Config:** the `pyproject.toml` from the template (ruff + mypy strict); `.editorconfig` gets a `[*.py]` section with `indent_size = 4` and `max_line_length = 100` so editors match ruff.
2. **Format once:** `uv run ruff format .`, commit as `style(bot-py): apply ruff format`, add the hash to `.git-blame-ignore-revs`.
3. **Name by the table:** module `tags.py`, class `TagModal`, function `normalise_tag_name`, constant `TAG_NAME`, test `test_duplicate_rejected`.
4. **Errors:** domain error `TagError(ValueError)` raised in `db.py`, turned into an ephemeral reply in one place (the `CommandTree.on_error`), never `except Exception: pass`.
5. **CI:** a third job with `astral-sh/setup-uv` and the CI command above, `working-directory: bot-py`.
6. **Tell the AI:** add to `CLAUDE.md`: "Python: run `uv run ruff format --check . && uv run ruff check . && uv run mypy && uv run pytest -q` in `bot-py/`; no `# type: ignore` without an error code and a reason."

## What great looks like
- [ ] One formatter per language runs on save and in CI; the repo has a single "style" commit and a `.git-blame-ignore-revs`.
- [ ] Strict type checking on for every language in the repo (C# nullable + warnings as errors, TS strict, Luau `--!strict`, mypy strict).
- [ ] Names follow the per-language table; no mixed conventions inside one language.
- [ ] Errors: exceptions for bugs, results for expected failures, no silent catches anywhere.
- [ ] Async rules followed: cancellation passed, no blocking calls in async code, no floating promises.
- [ ] Config files come from this note (or the repo's own), and CI fails on any drift.
- [ ] `CLAUDE.md` lists the exact style and type-check commands for each language.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Reformatting whole files while making a small change | Noisy diffs, hidden logic changes | Formatter already ran; touch only needed lines |
| Disabling a lint rule or adding `#pragma warning disable` / `// biome-ignore` / `# noqa` to pass | Real issues hidden | Fix the code; suppress narrowly with a reason if truly needed |
| Mixing naming styles (`getUser` in C#, `GetUser` in TS) | Inconsistent codebase | Follow the language's table |
| `I` prefix on TS interfaces, `Hungarian` names | Not the language's convention | Per-language rules above |
| Adding Prettier and ESLint to a Biome repo (or vice versa) | Two tools fight | One formatter/linter per language |
| Python without type hints "for speed" | mypy strict fails; bugs at runtime | Annotate everything; Pydantic at boundaries |
| `any`/`object`/`dynamic` at module boundaries | Type safety lost where it matters most | Precise types or schema validation |
| Comments that restate code | Noise that goes stale | Comment the why; let names say the what |

## Pitfalls

| Mistake | Fix |
|---|---|
| Two formatters on one language (CSharpier + `dotnet format whitespace`, Biome + Prettier on the same files) | One formatter per file type; list the other tool's files in its ignore list |
| `.editorconfig` rules show in the IDE but not in CI | Set `EnforceCodeStyleInBuild=true`; IDE0005 also needs `GenerateDocumentationFile=true` |
| `TreatWarningsAsErrors` turned on in an old repo gives 400 errors | Turn it on per project, or use `WarningsAsErrors` with a list (`nullable` first) |
| `async void` methods crash the process on exceptions | Only for event handlers; everything else returns `Task` |
| TS `catch (e)` assumes `e` is an `Error` | It is `unknown`; check `e instanceof Error` before reading `.message` |
| Biome config copied from v1 (`files.ignore`, top-level `organizeImports`) | Run `biome migrate --write`; v2 uses `files.includes` with `!` negation and `assist.actions` |
| Luau `#t` on an array with `nil` holes returns a wrong length | Never store `nil` in arrays; use `table.remove` or a sentinel value |
| StyLua config ignored | File must be named `stylua.toml` or `.stylua.toml` at the project root, and `syntax = "Luau"` so type annotations parse |
| Selene reports `undefined variable` for `game` or `task` | `std = "roblox"` missing or the std file is old - regenerate it |
| Naming rules in `.editorconfig` don't apply | Rules need all three parts (rule, symbols, style) and a `severity`; check the order - more specific symbols first |
| Reformatting the whole repo inside a feature PR | Separate `style:` commit, then `.git-blame-ignore-revs` |
| Turning a lint rule off globally because one file needs it | Per-file or per-folder override (`[Interop/**.cs]` in `.editorconfig`, `overrides` in `biome.json`, `-- selene: allow(rule)` in Luau) |

## FAQ

**Which wins: this note or the repo's own config?** The repo's config. This note is the default for new repos and for anything the repo doesn't decide.

**CSharpier or `dotnet format`?** CSharpier for layout (fast, no options to argue about); `dotnet format style`/`analyzers` for `.editorconfig` rule fixes. Never both for whitespace.

**Why no `I` prefix on TypeScript interfaces when C# has one?** Each language follows its own community convention: .NET's design guidelines require `I`, while the TypeScript handbook and most TS codebases don't use it. Matching each ecosystem makes AI-generated code and library code look the same.

**Why `kebab-case.ts` files but `PascalCase.tsx` components?** Kebab-case avoids case-sensitivity bugs between Windows (case-insensitive) and Linux CI (case-sensitive); React components keep the component's name so imports read naturally. Pick one per repo and let the linter enforce it (Biome `useFilenamingConvention`).

**Should Luau modules return a table or a class?** A table of functions for services (`DataService.load(player)`), a metatable "class" only when you need many instances with state (`Inventory.new()`). See [[Luau Language Essentials]].

**Is `TreatWarningsAsErrors` too strict for a solo dev?** No for new projects — warnings you ignore today are the bugs you ship. In an old repo, start with `<WarningsAsErrors>nullable</WarningsAsErrors>` and widen later.

**How long can a line be?** 100 characters for C# (CSharpier `printWidth`), TS (Biome `lineWidth`) and Luau (StyLua `column_width`). The formatter enforces it; don't hand-wrap.

**Do I comment every public method?** Only in libraries other code consumes. In apps, good names plus "why" comments beat XML docs that repeat the method name.
**What about Python?** See "Python conventions": uv, ruff (format + lint), mypy strict, pytest; the config shown passed in the 2026-12-01 template build checks.

**Biome or Prettier for Svelte files?** Prettier with the Svelte plugin is the safe choice today; check Biome's current Svelte support before switching.

## Unverified / changes fast

- Biome 2.x schema version (2.3.0 used as a placeholder), whether `noFloatingPromises` is still in `nursery`, and Markdown formatting support - check biomejs.dev before pinning.
- CSharpier CLI shape (`dotnet csharpier format` vs `csharpier format`) changed in 1.0; check the version you install.
- Selene support for the newest Luau syntax (type functions, `read`/`write` properties).
- `.slnx` solution format: supported by Visual Studio 2022 17.13+ and the .NET 9.0.200+ SDK; default for new solutions in .NET 10 (**unverified**).
- Zod 4 top-level `z.uuid()` (Zod 3 used `z.string().uuid()`).
- Biome `"preset": "recommended"` replacing `"recommended": true` is confirmed by the 2026-11-28 template build checks with Biome 2.6; the config block above was not re-run.
- GitHub Actions major versions in the worked example (`checkout@v7`, `setup-dotnet@v6`, `pnpm/action-setup@v4`) follow [[Template - GitHub Actions Release Pipeline for a Windows App]] (aligned 2026-12-01); `pnpm/action-setup` may have a newer major.

The web lookup limit was reached while writing this note, so nothing here was re-fetched on 2026-11-28; it is written from knowledge up to mid-2026.
- Biome's Svelte support level and `gdtoolkit`'s Godot 4.7 compatibility were not checked on 2026-12-01.

## Real-world references

- [[Reference Repos - Windows Desktop Apps]] — see how mature .NET repos set up `.editorconfig` and `Directory.Build.props`.
- [[Reference Repos - Websites and Web Apps]] — TS repos using Biome or ESLint/Prettier at scale.
- [[Reference Repos - Roblox and Luau]] — Rojo projects with StyLua, selene and `--!strict`.
- [[Reading List - Books for App and Game Developers]] — style and clean-code books behind these rules.
- .NET framework design guidelines (naming) — https://learn.microsoft.com/en-us/dotnet/standard/design-guidelines/naming-guidelines
- Roblox Lua style guide — https://roblox.github.io/lua-style-guide/
- Google TypeScript style guide — https://google.github.io/styleguide/tsguide.html
- dotnet/runtime `.editorconfig` (a large real-world example) — https://github.com/dotnet/runtime/blob/main/.editorconfig

## Sources

- https://learn.microsoft.com/dotnet/fundamentals/code-analysis/code-style-rule-options - `.editorconfig` style rule syntax (knowledge, not fetched 2026-11).
- https://learn.microsoft.com/dotnet/fundamentals/code-analysis/style-rules/naming-rules - naming rule triples and ordering.
- https://learn.microsoft.com/dotnet/csharp/fundamentals/coding-style/coding-conventions - Microsoft C# conventions this style is based on.
- https://csharpier.com/docs/Configuration - CSharpier options.
- https://biomejs.dev/reference/configuration/ and https://biomejs.dev/guides/upgrade-to-biome-v2/ - Biome 2 config shape.
- https://github.com/JohnnyMorganz/StyLua - StyLua options.
- https://kampfkarren.github.io/selene/ - selene lints and `std = "roblox"`.
- https://luau.org/ and https://github.com/JohnnyMorganz/luau-lsp - `.luaurc` and type checking.
- https://www.typescriptlang.org/tsconfig - strict flags.
- Template build checks on 2026-12-01 ([[Template - Python FastAPI Service]], [[Template - discord.py Bot]]) for the ruff and mypy settings.
- https://docs.astral.sh/ruff/ and https://mypy.readthedocs.io/ - rule codes and strict mode (knowledge).

## Related

- [[Static Analysis and Nullable Reference Types]] - analyzers, CodeQL, nullable migration
- [[Git Conventions and Templates]] - branches, commits, PR and issue templates
- [[Software Development Glossary]] - terms used here
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] - correctness rules that go with this style
- [[Modern CSharp Cheat Sheet]] · [[TypeScript Essentials for Apps]] · [[Luau Language Essentials]]
- [[Error Handling Result Types and Resilience]] · [[Concurrency Models - .NET, TypeScript, Python and Luau]]
- [[Editors and IDE Setup]] · [[Package Managers and Build Tools]] · [[Code Review for a Solo Developer]]
