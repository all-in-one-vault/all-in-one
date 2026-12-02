---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, static-analysis, linting, nullable]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Set up static analysis as the base of the test suite: Directory.Build.props, .editorconfig, banned APIs, extra Roslyn analyzers, nullable discipline, NuGet audit and CodeQL for .NET, plus clippy, ESLint 10 flat config with strict tsc, ruff/mypy and Luau strict/Selene, all failing CI on warnings."
use-when: ["setting up a new repo's build rules and analyzers", "turning on nullable reference types in an old project", "making CI fail on warnings without slowing down local work", "enforcing seams like TimeProvider with a banned-API list", "linting Rust, TypeScript, Python or Luau code the same way"]
stack: [csharp, dotnet, roslyn, rust, clippy, typescript, eslint, python, luau]
level: intermediate
verified: 2026-11-28
---

# Static Analysis and Nullable Reference Types

> [!summary] TL;DR
> - Static analysis is the **base of the testing trophy**: free on every build, catches null dereferences, unobserved async exceptions, weak crypto, culture and disposal bugs. A second reviewer that never gets tired.
> - One **`Directory.Build.props`**: `Nullable` on, `AnalysisLevel=latest-recommended`, `EnforceCodeStyleInBuild`, nullable warnings as errors, **all warnings as errors in CI only**.
> - A **banned-API list** enforces your seams (`TimeProvider`, no `Task.Wait`, no `System.Random` for secrets).
> - Add VSTHRD analyzers for WPF/WinUI async bugs; make weak-crypto rules errors in any app that handles secrets. Turn on **NuGet audit** for vulnerable packages.
> - Same idea in every stack: `cargo clippy -D warnings`, **ESLint 10 (flat config only)** + typescript-eslint + `tsc --strict`, ruff + mypy/pyright, Luau `--!strict` + Selene.

## Use this note when

- You're setting up a repo or tightening an old one.
- You want CI to catch classes of bugs before tests do.
- You're migrating a project to nullable reference types.
- **Read instead:** reviewing changes → [[Code Review for a Solo Developer]]; Luau type checker details → [[Luau Strict Typing and the New Type Solver]]; TypeScript config basics → [[TypeScript Essentials for Apps]]; supply-chain checks → [[Secure Auto-Update and Supply-Chain Safety]].

This note sets up .NET, Rust, TypeScript, Python and Luau linting the same way: strict locally, and warnings fail CI.

## .NET: one `Directory.Build.props` for the whole repo

Not run — check before use.
```xml
<Project>
  <PropertyGroup>
    <LangVersion>latest</LangVersion>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>

    <!-- Built-in .NET analyzers: recommended set for the current SDK -->
    <AnalysisLevel>latest-recommended</AnalysisLevel>

    <!-- Run IDE code-style rules (IDExxxx) at build time, not only in the editor -->
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>

    <!-- IDE0005 (unused usings) only reports at build time when XML docs are generated -->
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);CS1591</NoWarn>  <!-- but don't demand XML docs on every public member -->

    <!-- Nullable warnings are always errors -->
    <WarningsAsErrors>$(WarningsAsErrors);nullable</WarningsAsErrors>

    <!-- Vulnerable package warnings on restore (NuGet audit), including transitive packages -->
    <NuGetAudit>true</NuGetAudit>
    <NuGetAuditMode>all</NuGetAuditMode>
    <NuGetAuditLevel>moderate</NuGetAuditLevel>

    <!-- Reproducible builds help crash-dump symbol matching -->
    <Deterministic>true</Deterministic>
  </PropertyGroup>

  <!-- All warnings fail the build in CI only, so local experiments stay quick -->
  <PropertyGroup Condition="'$(CI)' == 'true'">
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
    <ContinuousIntegrationBuild>true</ContinuousIntegrationBuild>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="Microsoft.VisualStudio.Threading.Analyzers" PrivateAssets="all" />
    <PackageReference Include="Microsoft.CodeAnalysis.BannedApiAnalyzers" PrivateAssets="all" />
    <AdditionalFiles Include="$(MSBuildThisFileDirectory)BannedSymbols.txt" />
  </ItemGroup>
</Project>
```

With central package management the versions for those two analyzer packages go in `Directory.Packages.props`. `NuGetAuditMode=all` (transitive packages too) and the audit properties exist from the .NET 8/9 SDKs as last read (**unverified** exact defaults; .NET 10 may already default to `all`).

Facts from the Microsoft docs:
- From .NET 6 you can use `AnalysisLevel` alone (for example `latest-recommended`) instead of a separate `AnalysisMode`. You can also **pin** a level such as `9.0` so a new SDK doesn't suddenly add warnings.
- `AnalysisMode<Category>` turns on every rule in one category (for example `<AnalysisModeSecurity>All</AnalysisModeSecurity>`).
- When `AnalysisMode`/`AnalysisLevel` enable rules in bulk, **bulk** `dotnet_analyzer_diagnostic` settings in `.editorconfig` are ignored. Per-rule settings still apply.
- Code-style (IDE) rules are **off on command-line builds** unless `EnforceCodeStyleInBuild` is set, and only some IDE rules run at build time.
- `-warnaserror` also turns analysis warnings into errors. `CodeAnalysisTreatWarningsAsErrors=false` keeps code-analysis warnings as warnings.

GitHub Actions sets the `CI=true` environment variable, and MSBuild can read environment variables as properties, which is what the `Condition` above relies on.

### Choosing an `AnalysisLevel`

| Value | Effect | When |
|---|---|---|
| `latest-minimum` | Few rules as warnings | Legacy code you're just starting to clean |
| `latest-recommended` | Sensible set | **Default for your repos** |
| `latest-all` | Every rule | Libraries you publish; expect noise |
| `9.0-recommended` (pinned) | Fixed rule set | When an SDK upgrade must not change warnings |

### `.editorconfig` (repo root)

Not run — check before use.
```ini
root = true

[*.cs]
indent_style = space
indent_size = 4
csharp_style_namespace_declarations = file_scoped:warning
csharp_prefer_braces = when_multiline:warning
dotnet_style_qualification_for_field = false:warning
csharp_style_var_for_built_in_types = true:suggestion

# Unused usings
dotnet_diagnostic.IDE0005.severity = warning

# Async: desktop apps have a UI SynchronizationContext, so ConfigureAwait(false) belongs in libraries only
dotnet_diagnostic.CA2007.severity = none

# Culture bugs: comma decimal separators break parsing (see Localisation note)
dotnet_diagnostic.CA1305.severity = warning   # IFormatProvider
dotnet_diagnostic.CA1307.severity = warning   # StringComparison
dotnet_diagnostic.CA1310.severity = warning

# Security (any app that stores secrets): weak crypto is an error
dotnet_diagnostic.CA5350.severity = error     # weak crypto algorithms (e.g. TripleDES, SHA1)
dotnet_diagnostic.CA5351.severity = error     # broken crypto algorithms (e.g. MD5, DES)
dotnet_diagnostic.CA5394.severity = error     # insecure randomness (System.Random) — check rule id

# Disposal
dotnet_diagnostic.CA2000.severity = warning

# Async void and fire-and-forget (VSTHRD)
dotnet_diagnostic.VSTHRD100.severity = error  # avoid async void
dotnet_diagnostic.VSTHRD110.severity = warning # observe the result of async calls

[tests/**.cs]
dotnet_diagnostic.CA1707.severity = none      # underscores in test names are fine
dotnet_diagnostic.CA2000.severity = suggestion
dotnet_diagnostic.CA5394.severity = none      # seeded Random is fine in tests
```

Rule IDs CA5394, VSTHRD100 and VSTHRD110 are from memory (**unverified** numbering): build once and check the IDs the build reports.

### Banned APIs

`BannedSymbols.txt` enforces your seams ([[Test Doubles Mocking and OS Seams]]):

Not run — check before use.
```text
P:System.DateTime.Now;Use TimeProvider
P:System.DateTime.UtcNow;Use TimeProvider
P:System.DateTimeOffset.Now;Use TimeProvider
P:System.DateTimeOffset.UtcNow;Use TimeProvider
T:System.Random;Use RandomNumberGenerator for secrets, or inject a seeded IRandomSource
M:System.Console.WriteLine(System.String);Use ILogger
M:System.Threading.Tasks.Task.Wait;Deadlocks on the UI thread, use await
P:System.Threading.Tasks.Task`1.Result;Deadlocks on the UI thread, use await
M:System.Threading.Thread.Sleep(System.Int32);Use await Task.Delay(..., TimeProvider)
M:System.Diagnostics.Process.Start(System.String);Use IProcessLauncher (testable, validates paths)
```

Exempt the one place that legitimately calls a banned API (the real `TimeProvider` wrapper, `Program.cs`) with `#pragma warning disable RS0030` and a comment. The banned-symbol syntax is the documentation-ID format (`T:`, `M:`, `P:`); generic types use a backtick and arity.

### Useful third-party analyzers

| Package | Catches |
|---|---|
| `Microsoft.VisualStudio.Threading.Analyzers` (VSTHRD) | `async void`, sync-over-async, missing awaits. These are big for WPF/WinUI |
| `Meziantou.Analyzer` | A large set of correctness and performance rules |
| `Roslynator.Analyzers` | Simplifications and refactorings |
| `SonarAnalyzer.CSharp` | Sonar's rules as a NuGet package, so they run in CI too |
| `IDisposableAnalyzers` (**unverified** status) | Disposal mistakes beyond CA2000 |
| Built in with libraries you already use | xUnit v3 analyzers (2.0.0 with xUnit 4.0), CommunityToolkit.Mvvm analyzers, BenchmarkDotNet.Analyzers, NSubstitute.Analyzers |

Add them one at a time. Fix or suppress the first wave of warnings with a justification, and **don't let warning counts creep up**.

Suppress narrowly, with a reason the next reader understands:

Not run — check before use.
```csharp
[SuppressMessage("Reliability", "CA2000:Dispose objects before losing scope",
    Justification = "Ownership passes to the tray icon, disposed in App.OnExit")]
private static NotifyIcon CreateTrayIcon() => new() { Visible = true };
```

### SonarQube for IDE

The Visual Studio extension formerly called **SonarLint for Visual Studio** is now **SonarQube for IDE: Visual Studio** (the docs note that older versions still show "SonarLint" in menus). It gives live hints in the editor. It doesn't replace CI analyzers, because only NuGet analyzers run in `dotnet build`.

### CodeQL and dependency scanning

- **CodeQL** (GitHub code scanning) finds data-flow security bugs that Roslyn rules don't (path traversal, injection). It's free for public repos; for private repos it needs GitHub's paid security product (**unverified** 2026 packaging and price). For a private commercial repo, Semgrep's free tier is an alternative (**unverified**).
- **Dependabot** alerts and version updates are free on GitHub. Review licence changes on every bump ([[Code Review for a Solo Developer]]).
- Command-line checks:

Not run — check before use.
```powershell
dotnet list package --vulnerable --include-transitive
dotnet list package --outdated
cargo audit                      # needs: cargo install cargo-audit
npm audit --omit=dev
```

### Formatting gate

Not run — check before use.
```powershell
dotnet format --verify-no-changes      # fails CI if formatting/style is off
dotnet format style --severity warn    # apply style fixes locally
dotnet format analyzers --diagnostics CA1305   # fix one analyzer rule across the repo
```

## Nullable reference types, done properly

Turning on `<Nullable>enable</Nullable>` is easy. Getting value from it takes discipline:

1. **New projects: enable everywhere from day one** and make nullable warnings errors (above).
2. **Old projects: migrate gradually.** Add `#nullable enable` at the top of files as you touch them, starting with Core and models, and turn the project setting on once most files are done. Or set `<Nullable>warnings</Nullable>` first to see warnings without annotation changes.
3. **Treat every `!` (null-forgiving operator) as a code smell.** Search for `!.` and `!;` before each release. Each one should have a comment explaining why it can't be null.
4. **Use attributes** so the compiler understands your helpers:

Not run — check before use.
```csharp
using System.Diagnostics.CodeAnalysis;

public bool TryGetProfile(string exe, [NotNullWhen(true)] out Profile? profile) { /* ... */ }

[MemberNotNull(nameof(_session))]
private void EnsureSignedIn() { if (_session is null) throw new NotSignedInException(); }

public static string Require([NotNull] string? value, [CallerArgumentExpression(nameof(value))] string? name = null)
    => value ?? throw new ArgumentNullException(name);

[return: NotNullIfNotNull(nameof(path))]
public static string? NormalisePath(string? path) => path?.Replace('/', '\\');
```

5. Use **`required` members** for DTOs and settings so a missing property is a compile error, not a runtime null.
6. At boundaries (JSON deserialisation, P/Invoke, registry reads), **validate once and convert to non-nullable types**. Nullable annotations aren't checked at runtime: `JsonSerializer` can still hand you a null in a "non-null" property.

Not run — check before use.
```csharp
public sealed record SettingsDto(string? Hotkey, int? Volume);        // what the file might contain
public sealed record Settings(string Hotkey, int Volume)              // what the app uses
{
    public static Settings From(SettingsDto? dto) => new(
        Hotkey:   string.IsNullOrWhiteSpace(dto?.Hotkey) ? Default.Hotkey : dto.Hotkey,
        Volume:   Math.Clamp(dto?.Volume ?? Default.Volume, 0, 100));
    public static Settings Default { get; } = new("Ctrl+Shift+F9", 50);
}
```

`System.Text.Json` in .NET 9+ can enforce nullable annotations on deserialisation (`RespectNullableAnnotations` option, **unverified** name). Turning it on makes "null in a non-null property" a deserialisation error instead of a later crash.

### Migration plan for an existing project

| Week | Step |
|---|---|
| 1 | `<Nullable>warnings</Nullable>`; count warnings; don't fix yet |
| 1 | Turn on for Core models and parsers (`#nullable enable` per file); fix |
| 2–3 | Services and view models, as you touch them |
| 4 | Project-wide `<Nullable>enable</Nullable>`, nullable warnings as errors |
| Then | Every release: search for new `!` and remove what you can |

## Rust (Tauri backend): clippy + rustfmt

`src-tauri/Cargo.toml`:

Not run — check before use.
```toml
[lints.rust]
unsafe_code = "warn"

[lints.clippy]
pedantic = { level = "warn", priority = -1 }   # the whole group, at lower priority than single rules
unwrap_used = "warn"                           # prefer ? and proper errors in commands
expect_used = "warn"
module_name_repetitions = "allow"              # pedantic noise
```

Not run — check before use.
```powershell
cargo fmt --all -- --check
cargo clippy --all-targets --all-features -- -D warnings
```

## TypeScript (Tauri/web frontend): ESLint 10 + strict tsc

**ESLint v10** (released February 2026) removed the legacy `.eslintrc` system completely, so flat config (`eslint.config.*`) is the only option. The migration guide also says to update `jiti` to at least 2.2.0 if you write the config in TypeScript. A third-party guide says typescript-eslint v8 supports ESLint 10. Confirm that on typescript-eslint's own site (**unverified**).

`eslint.config.mjs`:

Not run — check before use.
```js
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(
  { ignores: ["dist/**", "src-tauri/target/**", "coverage/**"] },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",   // needs typed linting (projectService above)
      "@typescript-eslint/no-misused-promises": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
);
```

`projectService` and `recommendedTypeChecked` are typescript-eslint v8 names as last read (**unverified**). Typed linting is slower; it's worth it for the floating-promise rules.

`tsconfig.json` essentials: `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noImplicitOverride": true`, `"exactOptionalPropertyTypes": true` (strict but catches real bugs). Add `tsc --noEmit` to CI next to `eslint .`. Biome is a faster all-in-one alternative to ESLint + Prettier (**unverified** rule coverage for typed rules).

## Python (tools and scripts)

Not run — check before use.
```toml
# pyproject.toml
[tool.ruff]
line-length = 100
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP", "S"]   # pyflakes, isort, bugbear, pyupgrade, bandit-style security

[tool.mypy]
strict = true
```

Not run — check before use.
```powershell
ruff check . ; ruff format --check . ; mypy src
```

See [[Python for Tools and Automation]].

## Luau (Roblox)

- Put `--!strict` at the top of every ModuleScript; the type checker then catches nil access and wrong argument types. See [[Luau Strict Typing and the New Type Solver]].
- **Selene** is the common Luau linter (`selene.toml` with `std = "roblox"`), **StyLua** the formatter. Both run outside Studio on files synced with Rojo, so they fit CI ([[Testing Roblox Games]]).
- `luau-lsp analyze` can type-check a Rojo project from the command line (**unverified** flags).

Not run — check before use.
```powershell
selene src
stylua --check src
```

## Running it all in CI

Not run — check before use.
```yaml
# excerpt — full pipelines live in the Desktop Testing Crash Reporting and CI note
- run: dotnet build -c Release -warnaserror
- run: dotnet format --verify-no-changes
- run: dotnet list package --vulnerable --include-transitive
- run: cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
- run: npx eslint . && npx tsc --noEmit
- run: selene src && stylua --check src        # Roblox repos
```

Optional: a pre-commit hook (or `husky` / `lefthook` for JS repos) that runs `dotnet format --verify-no-changes` on staged files, so CI rarely fails on formatting.

## TypeScript 7 and typescript-eslint (found 2026-12-01)

A fresh `npm i -D typescript` installed **TypeScript 7.0.2** on 2026-12-01, and `npm i -D typescript-eslint` then failed with `ERESOLVE`: typescript-eslint **8.74.0** declares the peer range `typescript >=4.8.4 <6.1.0`. Until typescript-eslint supports 7.x, pin TypeScript 6 in repos that use typed linting:

Ran on 2026-12-01 (npm 11.20.0, Node 26.13.1): this combination installed cleanly.
```powershell
npm i -D typescript@6 eslint typescript-eslint     # gave typescript 6.0.3, eslint 10.16.0, typescript-eslint 8.74.0
```

Vitest 5.1.2 ran fine with TypeScript 7.0.2 installed (it transforms TS itself and doesn't need `tsc`), so the clash shows up only when ESLint with type information is added. Check the peer range again before upgrading (`npm view typescript-eslint peerDependencies`).

To use the TypeScript 7 compiler and typed linting together, alias the package names (the setup the TypeScript 7.0 announcement recommends). Ran on 2026-12-01: this installed cleanly, `npx tsc --version` printed 7.0.2, `npx tsc6 --version` printed 6.0.3, and typed ESLint worked. Installing `@typescript/typescript6` next to a real `typescript@7` failed with `ERESOLVE`; forcing it with `--legacy-peer-deps` made ESLint stop with "typescript-eslint does not support TS 7.0".
```powershell
npm i -D "@typescript/native@npm:typescript@^7.0.2" "typescript@npm:@typescript/typescript6@^6.0.2" eslint typescript-eslint
```
Details: [[TypeScript Essentials for Apps]].

## Gate new suppressions, not just warnings

Warnings-as-errors only works if nobody silences the warning. AI assistants in particular reach for `// eslint-disable-next-line`, `@ts-ignore`, `#pragma warning disable`, `# type: ignore` or `--!nocheck` to get a build green. A small CI step that fails when a PR **adds** a suppression makes each one a visible, explained decision.

Not run — check before use.
```bash
#!/usr/bin/env bash
# tools/check-new-suppressions.sh — run in CI on pull requests: bash tools/check-new-suppressions.sh origin/main
set -euo pipefail
base="${1:-origin/main}"
pattern='eslint-disable|@ts-ignore|@ts-nocheck|#pragma warning disable|SuppressMessage\(|# type: ignore|# noqa|#\[allow\(|--!nocheck|--!nonstrict|selene: *allow|\.skip\(|\bxit\(|Skip *='
added=$(git diff --unified=0 "$base"...HEAD -- . ':!**/*.md' | grep -E '^\+[^+]' | grep -E "$pattern" || true)
if [[ -n "$added" ]]; then
  echo "::error::This PR adds suppressions or skipped tests. Justify each in the PR description or remove it:"
  echo "$added"
  exit 1
fi
echo "No new suppressions."
```

Allow an override with a PR label (for example `allow-suppression`) checked in the workflow, so a justified suppression can still merge. The same script also catches newly skipped tests.

## Static checks for the other stacks in this vault

| Stack | Add to CI | Catches |
|---|---|---|
| Godot (GDScript) | Project Settings → Debug → GDScript: raise `untyped_declaration`, `unsafe_property_access`, `unsafe_method_access` to Error; run `godot --headless --check-only --script res://path.gd` per script or rely on the test run's parse errors (**unverified** that `--check-only` covers every case) | Untyped code paths, typos in property names |
| Unity (C#) | The same Roslyn analyzers through a `Directory.Build.props` doesn't apply inside Unity; add analyzers as `.dll` with the `RoslynAnalyzer` asset label and a `csc.rsp`/`.editorconfig` (**unverified** details per Unity version) | Null bugs, Unity-specific mistakes (Microsoft.Unity.Analyzers) |
| Discord bot (TypeScript) | typed ESLint with `no-floating-promises` and `no-misused-promises` (worked example below) | Unhandled rejections from `interaction.reply`, async handlers passed to void callbacks |
| Discord bot (Python) | ruff + mypy `--strict`, or pyright | Missing `await` on coroutines (ruff/pyright report un-awaited coroutines; check the rule names) |
| Browser extension | `web-ext lint` (Firefox) and ESLint with `globals.webextensions`; a manifest JSON-schema check | Disallowed APIs, missing permissions, remote code |
| Any repo | Secret scanning (GitHub secret scanning or gitleaks in CI) | Tokens committed by accident |

## Decision guide

| Problem | Static fix |
|---|---|
| Null crashes | Nullable enabled + nullable warnings as errors + boundary validation |
| UI deadlocks, `async void` crashes | VSTHRD analyzers + banned `Task.Wait`/`.Result` |
| Tests depend on real time | Banned `DateTime.Now` |
| Comma-decimal parsing bugs | CA1305/CA1307 as warnings |
| Weak crypto sneaking in | CA5350/CA5351 as errors |
| Vulnerable dependencies | NuGet audit, `cargo audit`, `npm audit`, Dependabot |
| Floating promises in TS | typed linting `no-floating-promises` |
| Nil errors in Roblox | `--!strict` + Selene |

## Worked example

**Target: the vault parser's metadata reader** — it deserialises each note's frontmatter (converted to JSON) into a `NoteMeta` record. Every note in the vault should have a title; a `null` title would crash the graph builder much later, far from the cause. Goal: make the analyzers and the JSON options catch the classes of bug before any test does, and prove the seams are enforced.

**Step 1 — the build rules.** Nullable on with nullable warnings as errors, `AnalysisLevel=latest-recommended`, code style in build (which needs `GenerateDocumentationFile=true` for IDE0005), the banned-API analyzer with a two-line list, and CA5394 raised to a warning.

**Step 2 — code with two deliberate violations and one boundary check.**

Ran with .NET SDK 10.0.404 on 2026-11-28 (built with the warnings shown below; tests passed: 2 of 2; xunit.v3 4.0.3, Microsoft.CodeAnalysis.BannedApiAnalyzers 4.14.0).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <OutputType>Exe</OutputType>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);CS1591</NoWarn>
    <WarningsAsErrors>$(WarningsAsErrors);nullable</WarningsAsErrors>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="xunit.v3" Version="4.0.3" />
    <PackageReference Include="Microsoft.CodeAnalysis.BannedApiAnalyzers" Version="4.14.0" PrivateAssets="all" />
    <AdditionalFiles Include="BannedSymbols.txt" />
    <Using Include="Xunit" />
  </ItemGroup>
</Project>
```

`BannedSymbols.txt`: `P:System.DateTime.Now;Use TimeProvider` and `T:System.Random;Use RandomNumberGenerator or an injected IRandomSource`. `.editorconfig`: `dotnet_diagnostic.CA5394.severity = warning`.

Ran with .NET SDK 10.0.404 on 2026-11-28 (built with the warnings shown below; tests passed: 2 of 2).
```csharp
using System.Text.Json;

namespace VaultTools.Core;

public sealed record NoteMeta(string Title, string[] Tags, string? Summary);

public static class MetaReader
{
    private static readonly JsonSerializerOptions Strict = new() { RespectNullableAnnotations = true, PropertyNameCaseInsensitive = true };
    public static NoteMeta Read(string json) => JsonSerializer.Deserialize<NoteMeta>(json, Strict) ?? throw new JsonException("empty");
    public static string Stamp() => DateTime.Now.ToString("O");          // banned
    public static int Pick() => new Random().Next(3);                     // banned + CA5394
}

public class MetaReaderTests
{
    [Fact]
    public void Null_title_is_rejected_at_the_boundary() =>
        Assert.Throws<JsonException>(() => MetaReader.Read("""{ "title": null, "tags": [], "summary": null }"""));

    [Fact]
    public void Missing_summary_is_fine() =>
        Assert.Equal("Home", MetaReader.Read("""{ "title": "Home", "tags": ["moc"] }""").Title);
}
```

**Step 3 — what `dotnet build` reported** (trimmed):

```text
Tests.cs(11,37): warning RS0030: The symbol 'DateTime.Now' is banned in this project: Use TimeProvider
Tests.cs(12,33): warning RS0030: The symbol 'Random' is banned in this project: Use RandomNumberGenerator or an injected IRandomSource
Tests.cs(12,33): warning CA5394: Random is an insecure random number generator. ...
Tests.cs(18,17): warning CA1707: Remove the underscores from member name ...Null_title_is_rejected_at_the_boundary()
```

What this settles:
- **CA5394** is the right rule ID for insecure `System.Random` (the `.editorconfig` comment above said "check rule id").
- The banned-API analyzer reports **RS0030** with your message text, so the reason travels with the warning.
- `JsonSerializerOptions.RespectNullableAnnotations` **exists and works** on .NET 10: a `null` for the non-nullable `Title` throws `JsonException` at deserialisation, while the nullable `Summary` may be missing. That's the "validate once at the boundary" rule enforced by the serializer.
- CA1707 fires on test names with underscores — that's why the solution conventions add `CA1707` to `NoWarn` in `tests/Directory.Build.props` ([[Template - .NET Solution Conventions]]).

**Step 4 — fix, don't suppress.** Inject `TimeProvider` into whatever needs `Stamp()`, replace `Random` with an injected `IRandomSource` ([[Test Doubles Mocking and OS Seams]]), and leave `RespectNullableAnnotations` on for every reader of vault or settings files. In CI (`CI=true`) the same warnings become errors via `TreatWarningsAsErrors`.

**Step 5 — keep it from regressing.** Track the warning count in the PR summary (`dotnet build -warnaserror` fails anyway in CI), and add a review rule: no new `#pragma warning disable RS0030` without a comment naming the one wrapper that's allowed to call the banned API ([[Code Review for a Solo Developer]]).

### Second worked example: typed linting in a Discord bot (ran 2026-12-01)

**Target:** a discord.js bot written in TypeScript. The most common production bug in these bots is an un-awaited `interaction.reply()` or `deferReply()`: the promise rejects (expired interaction, missing permission), nothing catches it, and Node logs an unhandled rejection or exits. `tsc --strict` doesn't flag it, because ignoring a promise is legal TypeScript.

Ran on 2026-12-01 with ESLint 10.16.0, typescript-eslint 8.74.0 and TypeScript 6.0.3: `tsc -p .` exited 0, and `npx eslint src` reported the two errors shown below.

```js
// eslint.config.mjs — flat config, typed linting
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "*.config.*"] },
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-expect-error": "allow-with-description" }],
    },
  },
);
```

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2023", "module": "NodeNext", "moduleResolution": "NodeNext",
    "strict": true, "noUncheckedIndexedAccess": true, "noEmit": true, "skipLibCheck": true
  },
  "include": ["src", "test"]
}
```

```ts
// src/handler.ts — two bugs a type checker alone won't flag
import { claimDaily, toMessage, type Store } from "./daily";

interface Interaction {
  user: { id: string };
  reply(msg: { content: string; ephemeral: boolean }): Promise<void>;
}

export async function onDaily(i: Interaction, store: Store): Promise<void> {
  const r = await claimDaily(store, i.user.id, Date.now);
  i.reply(toMessage(r));                       // bug 1: not awaited, rejection is lost
}

export function register(on: (name: string, fn: () => void) => void, i: Interaction, store: Store) {
  on("daily", async () => { await onDaily(i, store); });   // bug 2: async fn where void callback expected
}
```

ESLint output (trimmed):

```text
src/handler.ts
  11:3   error  Promises must be awaited, end with a call to .catch, end with a call to .then with a rejection handler or be explicitly marked as ignored with the `void` operator  @typescript-eslint/no-floating-promises
  15:15  error  Promise returned in function argument where a void return was expected  @typescript-eslint/no-misused-promises

✖ 2 problems (2 errors, 0 warnings)
```

The fixes: `await i.reply(...)`, and wrap async listeners so errors are caught and logged (`on("daily", () => { onDaily(i, store).catch(logError); })`). The `daily.ts` module is the pure function from the Discord example in [[Solo Developer Testing Strategy]]. `tseslint.config(...)` worked in this run; newer typescript-eslint docs may show `defineConfig` from `eslint/config` instead (**unverified** whether `tseslint.config` is deprecated).

## Pitfalls

- **Turning everything on at once** in an old repo. Thousands of warnings, ignored forever. Fix: one analyzer at a time, count must go down.
- **`TreatWarningsAsErrors` locally.** Slows experiments. Fix: CI only.
- **Blanket `NoWarn`.** Hides real bugs. Fix: per-rule severity in `.editorconfig`, `SuppressMessage` with justification.
- **`!` everywhere** to silence nullable warnings. Fix: attributes, validation at boundaries.
- **Unpinned `AnalysisLevel=latest`** surprising you after an SDK update. Fix: pin a level if that hurts; update deliberately.
- **Trusting nullable annotations at runtime.** JSON can still produce nulls. Fix: DTO → validated model.

- **Installing the newest TypeScript next to typescript-eslint.** TypeScript 7.0.2 broke the peer range on 2026-12-01. Fix: pin `typescript@6` until typescript-eslint supports 7.
- **Suppressions added to get green.** Fix: the new-suppressions CI check above, with a label-based override.
- **Typed linting without `projectService` / a tsconfig that includes tests.** Rules that need types silently don't run on excluded files. Fix: include test folders in the tsconfig the linter uses.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Adding `!` (null-forgiving) or `as any` to silence a type error | Narrow with a check, or change the type; `as any` is banned by `no-explicit-any` |
| Wrapping a line in `#pragma warning disable` instead of fixing it | The suppression gate; fix or justify |
| Turning off a rule in the config "because it's noisy" | Rule changes go in their own PR with a reason |
| Using `void promise` everywhere to satisfy `no-floating-promises` | `void` is for deliberate fire-and-forget only, with a `.catch` that logs |
| Running `eslint --fix` and committing unrelated churn | Format/lint fixes in a separate commit |

## Checklist

- [ ] `Directory.Build.props` with nullable, analysis level, code style in build, CI warnings-as-errors
- [ ] `.editorconfig` with culture, crypto, disposal and async rules
- [ ] `BannedSymbols.txt` covers time, randomness, blocking waits
- [ ] NuGet audit on; `cargo audit` / `npm audit` in CI where relevant
- [ ] Warning count tracked monthly and not rising
- [ ] No unexplained `!` in Core
- [ ] TypeScript: typed linting + `tsc --noEmit`; Rust: clippy `-D warnings`; Luau: `--!strict` + Selene
- [ ] `RespectNullableAnnotations = true` on every `JsonSerializerOptions` that reads user or vault files

- [ ] CI fails on newly added suppressions or skipped tests (with a documented override)
- [ ] TypeScript version compatible with the installed typescript-eslint peer range
- [ ] Secret scanning on for the repo

### What great looks like

- `dotnet build -warnaserror`, `tsc --noEmit`, ESLint, clippy, ruff/mypy and Selene all pass with **zero** warnings on main.
- Every suppression in the codebase has a comment with the reason, and the count goes down over time.
- Analyzer and lint config changes arrive in their own PRs.
- New code compiles with nullable / strict mode on; no `#nullable disable` in new files.

## Quick reference

| Diagnostic | Meaning | Confirmed |
|---|---|---|
| `RS0030` | Banned API used (message from `BannedSymbols.txt`) | Ran 2026-11-28 |
| `CA5394` | Insecure randomness (`System.Random`) | Ran 2026-11-28 |
| `CA1707` | Underscores in member names (noisy in tests) | Ran 2026-11-28 |
| `IDE0005` | Unused `using`; needs `GenerateDocumentationFile=true` to report in build | [[Template - .NET Solution Conventions]] |
| `EnableGenerateDocumentationFile` | Build error when IDE0005 is enforced but XML docs are off | [[Template - .NET Solution Conventions]] |
| `xUnit1051` | Pass `TestContext.Current.CancellationToken` | [[Template - .NET Solution Conventions]] |
| `CA1305` / `CA1307` / `CA1310` | Culture and string-comparison bugs | From docs |
| `CA5350` / `CA5351` | Weak / broken crypto | From docs |

## FAQ

**Why does my test project suddenly fail with `EnableGenerateDocumentationFile`?** IDE0005 is enforced in build but the project turned XML docs off. Keep `GenerateDocumentationFile=true` and suppress `CS1591` instead ([[Errors and Fixes - .NET Build and Runtime]]).

**Should warnings be errors locally?** No; CI only (`Condition="'$(CI)' == 'true'"`). Nullable warnings can be errors everywhere because they're cheap to fix as you go.

**How do I stop `DateTime.Now` coming back?** The banned-API analyzer: one line in `BannedSymbols.txt`, and RS0030 names the replacement.

**Do nullable annotations protect me from JSON nulls?** Only if you set `RespectNullableAnnotations = true`; otherwise `System.Text.Json` will happily put `null` in a non-nullable property.

**Which extra analyzer gives the most value for WPF/WinUI?** `Microsoft.VisualStudio.Threading.Analyzers` for `async void` and sync-over-async; then Meziantou.Analyzer.

**What's the TypeScript equivalent of all this?** `tsc --strict --noEmit` plus ESLint 10 flat config with typed linting for floating promises; see [[Testing TypeScript, Python and Rust Code]].

**How do I lint Luau in CI?** Selene and StyLua on the Rojo-synced files, plus `--!strict` in every module ([[Testing Roblox Games]], [[Errors and Fixes - Roblox and Luau]]).

**Is CodeQL worth it for a private solo repo?** Only if your plan includes it; otherwise analyzers + Dependabot + NuGet audit cover the common cases cheaply.

**Why does `npm i -D typescript-eslint` fail with ERESOLVE?** On 2026-12-01 the newest TypeScript (7.0.2) was outside typescript-eslint 8.74.0's peer range (`<6.1.0`). Install `typescript@6` (6.0.3 worked).

**Does `tsc --strict` catch un-awaited promises?** No. Use typed ESLint with `@typescript-eslint/no-floating-promises` and `no-misused-promises` (shown failing on real code in the Discord example).

**How do I stop an AI from silencing warnings?** Fail CI when a PR adds suppression comments or skipped tests, and require a reason in the PR for any override.

## Unverified / changes fast

- NuGet audit property defaults in the .NET 10 SDK; rule IDs CA5394, VSTHRD100, VSTHRD110 (CA5394 confirmed by a build on 2026-11-28; VSTHRD IDs still unverified).
- `RespectNullableAnnotations` confirmed working on .NET 10 (2026-11-28).
- typescript-eslint v8 + ESLint 10 support and option names (`projectService`, `recommendedTypeChecked`).
- `RespectNullableAnnotations` option name; CodeQL pricing for private repos; Semgrep free tier; luau-lsp CLI flags.

- typescript-eslint support for TypeScript 7 (not supported in 8.74.0 on 2026-12-01; recheck the peer range).
- GDScript warning-setting names and `--check-only`; Unity analyzer wiring per editor version.

## Real-world references

- [[Template - .NET Solution Conventions]] — build-checked `Directory.Build.props`, `.editorconfig`, `BannedSymbols.txt` and analyzer pins (BannedApiAnalyzers 4.14.0, Meziantou 2.0.250).
- [[Coding Conventions - CSharp, TypeScript and Luau]] — the style rules these analyzers enforce.
- [[Secure Coding Quick Checks by Stack]] — security rules worth raising to errors.
- [[Errors and Fixes - .NET Build and Runtime]] and [[Errors and Fixes - TypeScript, Node and Web Builds]] — analyzer and lint errors with fixes.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — repos with strict analyzer setups to copy from.
- Banned API analyzer docs — https://github.com/dotnet/roslyn/blob/main/src/RoslynAnalyzers/Microsoft.CodeAnalysis.BannedApiAnalyzers/BannedApiAnalyzers.Help.md
- Code quality rules index — https://learn.microsoft.com/dotnet/fundamentals/code-analysis/quality-rules/

## Sources

- Local build 2026-11-28 (.NET SDK 10.0.404): RS0030, CA5394 and CA1707 reported as shown; `RespectNullableAnnotations` rejected a null title.
- https://learn.microsoft.com/dotnet/fundamentals/code-analysis/overview — AnalysisLevel, EnforceCodeStyleInBuild
- https://learn.microsoft.com/en-us/dotnet/fundamentals/code-analysis/configuration-options — bulk vs per-rule configuration
- https://learn.microsoft.com/en-us/dotnet/fundamentals/productivity/code-analysis
- https://github.com/stewartadam/dotnet5-editorconfig-codeanalysis
- https://docs.sonarsource.com/sonarqube-for-visual-studio/resources/previous-versions — SonarLint rename
- https://community.sonarsource.com/t/retirement-notice-sonarlint-for-visual-studio-2017-and-2019/188916
- https://eslint.org/blog/2026/02/eslint-v10.0.0-released/ — ESLint 10, flat config only
- https://eslint.org/docs/head/use/migrate-to-10.0.0 — jiti 2.2.0 note
- https://infoq.com/news/2026/04/eslint-10-release
- https://dev.to/pockit_tools/eslint-10-migration-guide-everything-you-need-to-know-about-the-biggest-update-yet-55hk

- Discord typed-linting example — run locally with ESLint 10.16.0, typescript-eslint 8.74.0, TypeScript 6.0.3 on Node 26.13.1, 2026-12-01
- https://registry.npmjs.org/typescript-eslint/latest — 8.74.0, peer `typescript >=4.8.4 <6.1.0`; `npm i -D typescript` resolved 7.0.2 (checked 2026-12-01)
- https://typescript-eslint.io/rules/no-floating-promises — rule behaviour (message text confirmed by the local run, 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Solo Developer Testing Strategy]] · [[Code Review for a Solo Developer]]
- [[Test Doubles Mocking and OS Seams]] · [[Localisation for Desktop Apps]]
- [[Luau Strict Typing and the New Type Solver]] · [[TypeScript Essentials for Apps]] · [[Rust for App Developers]]
- [[Secure Auto-Update and Supply-Chain Safety]] · [[Python for Tools and Automation]]

- [[Discord Bots Build Guide]] · [[Template - Discord Bot]] · [[Dependency and Supply-Chain Hygiene]]
