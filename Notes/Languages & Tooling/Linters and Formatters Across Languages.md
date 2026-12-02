---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, tooling, linting, formatting, ci, pre-commit, code-quality]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "One comparison of formatters and linters for every language in the vault (C#/.NET analyzers and dotnet format, Biome 2 vs ESLint 10 + Prettier 3 for TypeScript, Ruff for Python, rustfmt + Clippy, gofmt + golangci-lint v2, clang-format + clang-tidy, ktlint/detekt, SwiftFormat/SwiftLint, StyLua + Selene for Luau, gdtoolkit for GDScript, ShellCheck + shfmt, sqlfluff, markdownlint), with ready config files, a pre-commit and CI setup for mixed repos, rollout on legacy code, and rules that keep AI-written code clean."
use-when: ["setting up formatting and linting in a new repo of any language", "a repo mixes languages (C# app + TS web + Python scripts + Luau game) and needs one lint command", "picking between Biome and ESLint + Prettier, or Ruff and the older Python tools", "adding lint checks to CI or pre-commit without slowing everyone down", "rolling out a linter on an existing codebase with thousands of warnings", "making AI agents produce code that passes the house style first time"]
stack: [csharp, dotnet, typescript, javascript, python, rust, go, cpp, kotlin, swift, luau, gdscript, bash, sql]
level: beginner
---

# Linters and Formatters Across Languages

> [!summary] TL;DR
> - **Formatter ≠ linter.** A formatter rewrites layout (never argue about it again); a linter finds bugs and smells. Run the formatter on save and in CI as a check; run the linter in the editor, in pre-commit (changed files only) and in CI (whole repo).
> - **Defaults per language (2026-12-01):** C# → `dotnet format` + built-in .NET analyzers (`AnalysisLevel` latest, `TreatWarningsAsErrors` in CI); TypeScript → **Biome 2** for both (or ESLint 10 flat config + Prettier 3.9 when you need typed lint rules from typescript-eslint or framework plugins); Python → **Ruff** (format + lint, replaces Black, isort, Flake8, pyupgrade) + a type checker; Rust → rustfmt + Clippy; Go → gofmt + golangci-lint v2; C++ → clang-format + clang-tidy; Kotlin → ktlint (+ detekt, 2.0 still alpha); Swift → swift-format or SwiftFormat + SwiftLint; Luau → StyLua + Selene + luau-lsp analysis; GDScript → gdtoolkit; shell → shfmt + ShellCheck.
> - **Pin tool versions** (lockfile, `dotnet-tools.json`, `pyproject` dev group, `rust-toolchain.toml`, mise) so local and CI agree. Formatter version bumps reformat files; do them in a separate commit.
> - **One entry point for mixed repos:** a `lint` task (just/mise/npm script) that runs each language's tools, a `.editorconfig` at the root, and a single CI job. Pre-commit runs only on staged files.
> - **Legacy rollout:** format everything in one commit (add it to `.git-blame-ignore-revs`), then enable lint rules as errors only for new/changed code (baselines: Biome/ESLint suppressions, Ruff `--add-noqa`, detekt baseline, `.editorconfig` severities).

## Use this note when

- Creating a repo and setting up quality tooling on day one.
- An AI agent keeps producing code with unused imports, `any`, bare `except:`, `unwrap()`, `async void` or inconsistent formatting.
- A mixed-language repo needs one `lint` command and one CI job.
- **Read instead:** [[Static Analysis and Nullable Reference Types]] for C# analyzers and nullable in depth, [[Coding Conventions - CSharp, TypeScript and Luau]] for the house style and ready `.editorconfig`/`biome.json`/`stylua.toml` files, [[Editors and IDE Setup]] for format-on-save in each editor, [[Test Runners per Language Compared]] for the test side of CI, [[DAST and Security Scanning of Your Own Web App]] for security scanners.

## The big table

| Language | Formatter | Linter(s) | Type/semantic checker | Config file | Notes |
|---|---|---|---|---|---|
| **C# / .NET 10** | `dotnet format` (whitespace, style, analyzers) or CSharpier | Built-in Roslyn analyzers (CA*, IDE*), optional Roslynator, Meziantou.Analyzer, SonarAnalyzer | Compiler + nullable reference types | `.editorconfig`, `Directory.Build.props` | CSharpier is opinionated (Prettier-like); `dotnet format` follows `.editorconfig` |
| **TypeScript / JS** | **Biome 2** or Prettier 3.9 | **Biome 2** or ESLint 10 + typescript-eslint | `tsc --noEmit` (TS 7) | `biome.json` / `eslint.config.ts` + `.prettierrc` | ESLint 10 removed eslintrc entirely; flat config only |
| **Python 3.14/3.15** | **Ruff format** | **Ruff** (800+ rules incl. Flake8 plugins, isort, pyupgrade, bugbear, bandit subset) | mypy, pyright/basedpyright, or ty (Astral, **check status**) | `pyproject.toml` `[tool.ruff]` | Ruff 0.16.x seen 2026-08; Ruff replaces Black + isort + Flake8 |
| **Rust** | rustfmt | Clippy | Compiler | `rustfmt.toml`, `clippy.toml`, `[lints]` in `Cargo.toml` | `[workspace.lints]` shares settings across crates |
| **Go 1.27** | gofmt / goimports (gofumpt stricter) | `go vet`, golangci-lint v2 (staticcheck, errcheck, revive, gosec, …) | Compiler | `.golangci.yml` (v2 format) | v2 changed the config schema; `golangci-lint migrate` converts v1 |
| **C++** | clang-format | clang-tidy, MSVC `/analyze`, cppcheck | Compiler warnings (`/W4`, `-Wall -Wextra`) | `.clang-format`, `.clang-tidy` | Needs `compile_commands.json` for clang-tidy (CMake `CMAKE_EXPORT_COMPILE_COMMANDS`) |
| **Kotlin** | ktlint (or ktfmt) | detekt (2.0 alpha), Android Lint | Compiler | `.editorconfig` (ktlint), `detekt.yml` | ktlint 1.8.x bundled in detekt alphas |
| **Swift 6.x** | swift-format (Apple, in toolchain) or SwiftFormat (Nick Lockwood) | SwiftLint (0.63.x early 2026) | Compiler + strict concurrency | `.swift-format`, `.swiftformat`, `.swiftlint.yml` | Pick one formatter; SwiftLint handles lint |
| **Dart** | `dart format` | `dart analyze` + `analysis_options.yaml` (lints / flutter_lints / very_good_analysis) | Analyzer | `analysis_options.yaml` | See [[Dart Essentials for Flutter Apps]] |
| **Luau** | StyLua | Selene; luau-lsp / `luau-analyze` for types | Luau type checker (`--!strict`) | `stylua.toml`, `selene.toml`, `.luaurc` | Roblox std library for Selene via `std = "roblox"` |
| **GDScript** | `gdformat` (gdtoolkit) | `gdlint` (gdtoolkit) | Godot's static typing warnings | `gdlintrc` | gdtoolkit 4.x for Godot 4 (**check version**) |
| **Shell (bash/sh)** | shfmt 3.13 | ShellCheck 0.11 | — | `.editorconfig` (shfmt reads it), `.shellcheckrc` | See [[Bash and POSIX Shell Scripting for CI, Containers and Servers]] |
| **PowerShell** | Invoke-Formatter (PSScriptAnalyzer) | PSScriptAnalyzer | — | `PSScriptAnalyzerSettings.psd1` | See [[Terminal and PowerShell Productivity]] |
| **SQL** | sqlfluff fix / pgFormatter | sqlfluff lint, squawk (Postgres migrations) | — | `.sqlfluff` | squawk flags locking migrations |
| **Java** | google-java-format / Spotless / palantir-java-format | Error Prone, Checkstyle, PMD, SpotBugs | Compiler + NullAway | `build.gradle.kts` plugins | See [[Java for Plugins, Mods and Services]] |
| **Markdown** | Prettier / Biome (Markdown support in 2.x, **check maturity**) | markdownlint-cli2 | — | `.markdownlint.jsonc` | Docs and READMEs |
| **YAML / JSON / TOML** | Prettier / Biome (JSON), taplo (TOML) | yamllint, actionlint (GitHub Actions) | JSON Schema validation | `.yamllint`, `taplo.toml` | actionlint catches workflow mistakes early |
| **Dockerfile** | — | hadolint | — | `.hadolint.yaml` | Pins, `apt-get` cleanup, user |
| **HLSL/GLSL/WGSL** | clang-format (HLSL partly) | DXC/glslang/naga validation | — | — | See [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] |

Versions seen on 2026-12-01 (secondary sources where noted in Sources): Ruff 0.16.x, ESLint 10.x (10.0.0 released 2026-02), Prettier 3.9.x, Biome 2.6.x, golangci-lint v2.15, ShellCheck 0.11.0, shfmt 3.13.1, SwiftLint 0.63.x, detekt 2.0.0-alpha.

## Formatter vs linter vs type checker

| | Formatter | Linter | Type checker |
|---|---|---|---|
| Changes code? | Yes, automatically | Sometimes (`--fix` for safe rules) | No |
| Configurable? | Barely (that's the point) | Heavily | Strictness levels |
| Run when | On save; CI `--check` | Editor, pre-commit, CI | Editor, CI |
| Fails CI on | Any diff | Errors (warnings tracked) | Errors |
| Speed | Fast | Fast (Ruff/Biome/Clippy) to slow (typed ESLint, detekt) | Medium |

**Do not** use a linter's stylistic rules to enforce formatting (ESLint deprecated its formatting rules for this reason). Let the formatter own layout and turn off overlapping lint rules (`eslint-config-prettier` when mixing ESLint + Prettier).

## Per-language setup, copy-paste

### C# / .NET 10

```xml
<!-- Not run — check before use. Directory.Build.props at the repo root. -->
<Project>
  <PropertyGroup>
    <Nullable>enable</Nullable>
    <AnalysisLevel>latest-recommended</AnalysisLevel>
    <EnforceCodeStyleInBuild>true</EnforceCodeStyleInBuild>
    <GenerateDocumentationFile>true</GenerateDocumentationFile>
    <NoWarn>$(NoWarn);CS1591</NoWarn> <!-- missing XML docs: enable for public libraries only -->
  </PropertyGroup>
  <PropertyGroup Condition="'$(CI)' == 'true'">
    <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  </PropertyGroup>
</Project>
```

```ini
# Not run — check before use. .editorconfig excerpt (full house style in Coding Conventions note).
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
indent_style = space
indent_size = 4

[*.{json,yml,yaml,ts,tsx,js,css,html,lua,luau}]
indent_size = 2

[*.cs]
dotnet_sort_system_directives_first = true
csharp_style_namespace_declarations = file_scoped:warning
csharp_style_var_for_built_in_types = true:suggestion
dotnet_diagnostic.CA2007.severity = none          # ConfigureAwait: not needed in app code
dotnet_diagnostic.CA1848.severity = warning       # use LoggerMessage delegates
dotnet_diagnostic.CA2016.severity = error         # forward CancellationToken
dotnet_diagnostic.VSTHRD100.severity = error      # async void (needs Microsoft.VisualStudio.Threading.Analyzers)
dotnet_diagnostic.IDE0005.severity = warning      # unnecessary usings (needs GenerateDocumentationFile=true)
```

Commands:

```powershell
# Not run — check before use.
dotnet format --verify-no-changes          # CI: fail if formatting/style differs
dotnet format                              # fix whitespace + style + fixable analyzer diagnostics
dotnet build -warnaserror                  # analyzers as errors
# CSharpier alternative (pinned as a local tool):
dotnet tool install csharpier --create-manifest-if-needed
dotnet csharpier check .                   # command names changed across CSharpier 0.x→1.x: check docs
```

Details: [[Static Analysis and Nullable Reference Types]].

### TypeScript: Biome 2 (default)

```json
// Not run — check before use. biome.json (Biome 2.6.x). "$schema" path matches the installed version.
{
  "$schema": "./node_modules/@biomejs/biome/configuration_schema.json",
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "files": { "includes": ["**", "!**/dist", "!**/generated"] },
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2, "lineWidth": 100 },
  "javascript": { "formatter": { "quoteStyle": "double", "semicolons": "always" } },
  "assist": { "actions": { "source": { "organizeImports": "on" } } },
  "linter": {
    "enabled": true,
    "rules": {
      "recommended": true,
      "suspicious": { "noExplicitAny": "error", "noConsole": { "level": "warn", "options": { "allow": ["error", "warn"] } } },
      "correctness": { "noUnusedImports": "error", "noUnusedVariables": "error" },
      "complexity": { "noForEach": "off" },
      "nursery": { "noFloatingPromises": "error" }
    }
  }
}
```

```jsonc
// Not run — check before use. package.json scripts
{
  "scripts": {
    "lint": "biome check .",
    "lint:fix": "biome check --write .",
    "typecheck": "tsc --noEmit",
    "ci:lint": "biome ci ."
  }
}
```

`biome ci` is the CI-mode command (no writes, annotations for GitHub). Rule names and the nursery promotion of `noFloatingPromises` change between minor versions; **check** the rules page for the installed version. The vault's TypeScript note uses `"preset": "recommended"` wording for Biome 2.6; confirm against the schema.

### TypeScript: ESLint 10 + typescript-eslint + Prettier 3.9 (when you need typed rules or framework plugins)

```ts
// Not run — check before use. eslint.config.ts — ESLint 10 flat config (eslintrc no longer supported).
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";

export default tseslint.config(
  { ignores: ["dist/**", "generated/**", "coverage/**"] },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    plugins: { "react-hooks": reactHooks },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  prettier, // last: turns off rules that conflict with Prettier
);
```

ESLint 10 looks up the config from each linted file's directory upward (not from the working directory) and needs Node ≥ 20.19 (per migration guide summaries; **verify**). typescript-eslint support for the TypeScript 7 (Go) compiler API is a known friction point; see [[TypeScript Essentials for Apps]] for the install traps.

**Biome or ESLint?**

| Choose Biome when | Choose ESLint (+ Prettier) when |
|---|---|
| New project, speed matters, few plugins | You need type-aware rules beyond Biome's coverage (`strictTypeChecked`) |
| One tool for format + lint + import sorting | Framework plugins are essential (Next.js, Vue, Svelte, Angular, eslint-plugin-react-compiler) |
| Monorepo with many packages (fast) | Custom lint rules for your codebase |
| Extension, Discord bot, small SaaS | Large existing ESLint config you are not ready to port |

You can also run Biome for formatting + most rules and a slim ESLint config for the few typed/plugin rules.

### Python: Ruff (+ type checker)

```toml
# Not run — check before use. pyproject.toml
[dependency-groups]
dev = ["ruff>=0.16,<0.17", "mypy>=1.18", "pytest>=8"]

[tool.ruff]
line-length = 100
target-version = "py314"
extend-exclude = ["generated"]

[tool.ruff.lint]
select = [
  "E", "W", "F",     # pycodestyle, pyflakes
  "I",               # isort
  "UP",              # pyupgrade
  "B",               # bugbear
  "SIM",             # simplify
  "C4",              # comprehensions
  "RUF",             # ruff-specific
  "S",               # bandit subset (security)
  "ASYNC",           # async pitfalls
  "PTH",             # pathlib over os.path
  "T20",             # print statements
  "BLE",             # blind except
  "ANN",             # annotations on public functions
]
ignore = ["ANN401"]  # allow Any where truly needed
[tool.ruff.lint.per-file-ignores]
"tests/**" = ["S101", "ANN"]   # assert and missing annotations fine in tests
"scripts/**" = ["T20"]         # print OK in scripts

[tool.ruff.format]
quote-style = "double"
docstring-code-format = true

[tool.mypy]
strict = true
python_version = "3.14"
```

```bash
# Not run — check before use.
uv run ruff format --check .
uv run ruff check .
uv run ruff check --fix .        # safe fixes only; --unsafe-fixes is opt-in
uv run mypy src
```

Type checkers: mypy (most established), pyright/basedpyright (fast, editor-friendly), and Astral's **ty** (Rust-based; **check** whether it is stable as of your date). Pick one for CI. See [[Python for Tools and Automation]].

### Rust: rustfmt + Clippy

```toml
# Not run — check before use. Cargo.toml (workspace root)
[workspace.lints.rust]
unsafe_code = "forbid"
unused_must_use = "deny"

[workspace.lints.clippy]
all = { level = "warn", priority = -1 }
pedantic = { level = "warn", priority = -1 }
unwrap_used = "warn"
expect_used = "warn"
module_name_repetitions = "allow"
missing_errors_doc = "allow"

# In each member crate:
# [lints]
# workspace = true
```

```bash
# Not run — check before use.
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --all-features -- -D warnings
```

### Go: gofmt + golangci-lint v2

```yaml
# Not run — check before use. .golangci.yml, golangci-lint v2 schema.
version: "2"
run:
  timeout: 5m
linters:
  default: standard        # errcheck, govet, ineffassign, staticcheck, unused
  enable:
    - gosec
    - revive
    - bodyclose
    - contextcheck
    - errorlint
    - nilerr
    - noctx
    - sqlclosecheck
  settings:
    revive:
      rules:
        - name: exported
          disabled: true
formatters:
  enable:
    - gofumpt
    - goimports
```

```bash
# Not run — check before use.
golangci-lint fmt --diff     # v2 has a separate fmt command
golangci-lint run ./...
golangci-lint migrate        # convert a v1 config
```

### C++: clang-format + clang-tidy

```yaml
# Not run — check before use. .clang-tidy
Checks: >
  -*,
  bugprone-*,
  cppcoreguidelines-*,
  modernize-*,
  performance-*,
  readability-*,
  -modernize-use-trailing-return-type,
  -readability-magic-numbers,
  -cppcoreguidelines-avoid-magic-numbers
WarningsAsErrors: 'bugprone-*'
HeaderFilterRegex: '^(src|include)/'
FormatStyle: file
```

```bash
# Not run — check before use. Requires build/compile_commands.json (cmake -DCMAKE_EXPORT_COMPILE_COMMANDS=ON).
clang-format --dry-run --Werror $(git ls-files '*.cpp' '*.h')
run-clang-tidy -p build -quiet
```

MSVC users: `/analyze` and the C++ Core Guidelines checker in Visual Studio. See [[C++ for Apps - CMake, vcpkg and When to Use It]].

### Kotlin and Swift

```bash
# Not run — check before use.
./gradlew ktlintCheck detekt            # via org.jlleitschuh.gradle.ktlint and dev.detekt plugins (detekt 2.0 plugin ID changed: check)
swift format lint --recursive Sources   # Apple swift-format (bundled with recent toolchains)
swiftlint --strict
```

detekt 2.0 changed plugin IDs and config keys; a baseline file (`detekt-baseline.xml`) lets you adopt it on existing code. See [[Kotlin and Swift for Companion Apps]] and [[Kotlin Multiplatform Shared Modules in Practice]].

### Luau (Roblox and Lune)

```toml
# Not run — check before use. stylua.toml
column_width = 120
line_endings = "Unix"
indent_type = "Tabs"
indent_width = 4
quote_style = "AutoPreferDouble"
call_parentheses = "Always"
[sort_requires]
enabled = true
```

```toml
# Not run — check before use. selene.toml
std = "roblox"
[rules]
global_usage = "deny"
shadowing = "warn"
unused_variable = "deny"
incorrect_standard_library_use = "deny"
```

```bash
# Not run — check before use. Tools pinned in rokit.toml.
stylua --check src
selene src
luau-lsp analyze --definitions=globalTypes.d.luau --sourcemap=sourcemap.json src   # flags vary by version: check
```

See [[Luau Beyond Roblox - Lune and Standalone Tooling]] and [[Roblox Dev Tooling]].

### GDScript

```bash
# Not run — check before use. gdtoolkit for Godot 4 (pip install "gdtoolkit==4.*").
gdformat --check .
gdlint .
```

Also enable Godot's typed-GDScript warnings as errors in Project Settings (`debug/gdscript/warnings/untyped_declaration` etc.). See [[Godot 4 Crash Course]].

## Mixed-language repos: one command, one CI job

Example layout: a C# desktop app, a TypeScript web dashboard, Python release scripts and a Roblox Luau game in one repo.

```just
# Not run — check before use. justfile at the repo root (see Task Runners note).
set windows-shell := ["pwsh", "-NoLogo", "-Command"]

default: lint

fmt:
    dotnet format
    pnpm --dir web exec biome check --write .
    uv run ruff format scripts
    stylua game/src

lint:
    dotnet format --verify-no-changes
    dotnet build -warnaserror --no-restore
    pnpm --dir web exec biome ci .
    pnpm --dir web exec tsc --noEmit
    uv run ruff format --check scripts
    uv run ruff check scripts
    stylua --check game/src
    selene game/src
```

### pre-commit (fast, staged files only)

```yaml
# Not run — check before use. .pre-commit-config.yaml (pre-commit or the Rust rewrite "prek" read the same file; check).
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.16.4            # pin; bump in its own PR
    hooks:
      - id: ruff-check
        args: [--fix]
      - id: ruff-format
  - repo: https://github.com/biomejs/pre-commit
    rev: v2.6.9             # check tag naming for the hook repo
    hooks:
      - id: biome-check
        additional_dependencies: ["@biomejs/biome@2.6.9"]
  - repo: https://github.com/JohnnyMorganz/StyLua
    rev: v2.3.0             # check latest
    hooks:
      - id: stylua-github
  - repo: https://github.com/shellcheck-py/shellcheck-py
    rev: v0.11.0.1
    hooks:
      - id: shellcheck
  - repo: local
    hooks:
      - id: dotnet-format
        name: dotnet format (staged C#)
        entry: dotnet format --include
        language: system
        types: [c#]
        pass_filenames: true
```

Pre-commit must stay under ~5 seconds or people bypass it. Leave slow checks (typed ESLint, Clippy on the whole workspace, detekt, `tsc`) to CI.

### GitHub Actions

```yaml
# Not run — check before use. .github/workflows/lint.yml
name: lint
on: [push, pull_request]
permissions: { contents: read }
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5          # check current major
      - uses: actions/setup-dotnet@v5
        with: { dotnet-version: "10.0.x" }
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v5
        with: { node-version: 26, cache: pnpm, cache-dependency-path: web/pnpm-lock.yaml }
      - uses: astral-sh/setup-uv@v6
      - uses: extractions/setup-just@v3
      - run: pnpm --dir web install --frozen-lockfile
      - run: dotnet restore
      - run: cargo install stylua selene --locked   # or a rokit/mise install step; cache it
      - run: just lint
        env: { CI: "true" }
```

Action major versions change; pin by SHA for supply-chain safety ([[Dependency and Supply-Chain Hygiene]], [[Git and GitHub Workflow for a Solo Dev]]).

## Rolling out on a legacy codebase

1. **Pin the tool** and agree on config in a PR with no code changes.
2. **Format everything in one commit** with a clear message (`style: apply formatter`). Add its hash to `.git-blame-ignore-revs` and run `git config blame.ignoreRevsFile .git-blame-ignore-revs` (GitHub honours the file automatically).
3. **Baseline lint findings** so CI fails only on new ones:

| Tool | Baseline mechanism |
|---|---|
| Ruff | `ruff check --add-noqa` (inserts `# noqa` per line), then remove gradually |
| ESLint 10 | Bulk suppressions file (`--suppress-all`, added in 9.24; **check** flag names) |
| Biome | `biome lint --suppress` with a reason (**check** availability) or per-rule `"warn"` |
| detekt | `detekt-baseline.xml` |
| .NET analyzers | Start rules at `suggestion`/`warning`; raise severity folder by folder via nested `.editorconfig` |
| Clippy | `#![allow(...)]` at crate root, removed one lint at a time |
| golangci-lint | `issues.new-from-rev` / `new-from-merge-base` |
| SwiftLint | `swiftlint --write-baseline` (**check** flag) |

4. **Ratchet:** track the suppression count in CI and fail if it grows.
5. **Turn on "fix on save"** in editors ([[Editors and IDE Setup]]).

## Rules that catch AI-generated code

| AI habit | Rule that catches it |
|---|---|
| Unused imports/variables left after edits | Biome `noUnusedImports`, Ruff `F401`/`F841`, `IDE0005`, Clippy `unused_*` |
| Floating promises / fire-and-forget async | `no-floating-promises` (Biome/typescript-eslint), CA2012, VSTHRD110, Ruff `RUF006` |
| `any` / `dynamic` / `object` everywhere | `noExplicitAny`, Ruff `ANN401`, mypy strict |
| Bare `except:` / `catch (Exception) {}` | Ruff `BLE001`/`E722`, CA1031 |
| `async void` | VSTHRD100 / CA... (async void analyzers) |
| `.unwrap()` in library code | Clippy `unwrap_used` |
| `print`/`console.log` debugging left in | Ruff `T20`, Biome `noConsole` |
| String-built SQL | Ruff `S608`, CA2100, gosec G201/G202 |
| Missing `CancellationToken` forwarding | CA2016 |
| Old syntax (`%` formatting, `typing.List`) | Ruff `UP` |
| Global variables in Luau | Selene `global_usage` |
| Shell scripts without quoting | ShellCheck SC2086 |

Tell the agent to run the lint command and fix findings before finishing ([[AI Coding Assistant Workflow]], [[Agentic Coding Workflow - Plan, Build, Verify]]). A hook that runs the formatter after edits removes most style churn from AI diffs.

## What great looks like

- [ ] Every language in the repo has a formatter and a linter, pinned, configured in a committed file.
- [ ] One command (`just lint` / `mise run lint` / `npm run lint`) runs all checks; CI calls the same command.
- [ ] Formatters run on save; CI uses check mode and fails on any diff.
- [ ] Pre-commit is fast (< 5 s) and only touches staged files; slow checks are CI-only.
- [ ] Warnings are errors in CI for new code; legacy findings are baselined and shrinking.
- [ ] The big formatting commit is in `.git-blame-ignore-revs`.
- [ ] Tool version bumps happen in their own PRs, with the reformat in a separate commit.
- [ ] The agent instructions file names the lint command and the "must pass before done" rule.

## Worked example

### Mixed repo: tray app (C#), web dashboard (TS), release scripts (Python)

**Before.** Three developers and an AI agent produced three formatting styles; PR diffs were 40 % whitespace; CI ran only `dotnet build`. The dashboard had 37 floating promises and the scripts had bare `except:` blocks that hid a failing upload.

**After.**

1. `.editorconfig` at the root, `Directory.Build.props` with `EnforceCodeStyleInBuild` and CI-only `TreatWarningsAsErrors`.
2. `web/biome.json` with `noFloatingPromises` and `noExplicitAny` as errors; `tsc --noEmit` in CI.
3. `pyproject.toml` with Ruff (`BLE`, `S`, `T20`) and mypy strict for `scripts/`.
4. One commit formatting all three trees, listed in `.git-blame-ignore-revs`.
5. `justfile` `lint` and `fmt` recipes; GitHub Actions runs `just lint`; pre-commit runs Ruff, Biome and `dotnet format --include` on staged files.
6. `CLAUDE.md` gained: "Run `just fmt` then `just lint` before reporting a task done."

**Result.** PR diffs shrank to real changes; the floating-promise rule surfaced two lost error toasts; the blind-except rule exposed the silent upload failure.

### Roblox game with a Lune toolchain

**Before.** Luau code from several contributors and Studio's own formatting; a global variable typo (`Playres`) caused a nil error only on live servers.

**After.** `rokit.toml` pins StyLua, Selene and luau-lsp; `selene.toml` sets `std = "roblox"` and `global_usage = "deny"`; `--!strict` on all new modules; a GitHub Actions job runs `stylua --check`, `selene` and `luau-lsp analyze` on every PR; Studio users run StyLua through the Rojo/VS Code workflow. The `Playres` class of bug now fails CI. See [[Roblox Dev Tooling]] and [[Luau Strict Typing and the New Type Solver]].

## FAQ

**CSharpier or `dotnet format`?**
`dotnet format` respects `.editorconfig` and also applies analyzer fixes; CSharpier gives Prettier-style "no options" formatting. Many teams use CSharpier for layout and `dotnet format` for analyzer/style fixes. Pick one layout owner.

**Do I still need isort/Black with Ruff?**
No. `ruff format` is Black-compatible for the vast majority of code, and the `I` rules sort imports.

**Should lint warnings fail local builds?**
No — fail CI, not the inner loop. Local warnings-as-errors slows experimentation; CI enforces.

**What about Oxlint?**
Oxlint (from the Oxc project) is a very fast Rust linter with many ESLint-compatible rules and growing type-aware support (**check status**). Some teams run it before ESLint to catch most issues quickly.

**How do I lint generated code?**
Exclude it (generated folders, `// <auto-generated>` header in C#, `# ruff: noqa` file headers). Lint the generator's templates instead ([[Code Generation - Source Generators, Schemas and API Clients]]).

**Line length?**
100–120 is common. The number matters less than having one, enforced by the formatter.

## Pitfalls

- **Unpinned formatter in CI** (`npx prettier` latest) reformats files when a new version ships. Pin.
- **Two formatters on the same files** (Prettier and Biome, CSharpier and VS's own) fight each other. One owner per file type.
- **Lint config per package drifting** in monorepos. Extend a root config.
- **Pre-commit that runs the full test suite**: people use `--no-verify`. Keep it fast.
- **Auto-fix in CI pushing commits** hides problems and loops with branch protection. CI checks; humans or bots open fix PRs.
- **Windows line endings** making formatters report every line. `.gitattributes` with `* text=auto eol=lf` ([[Git and GitHub Workflow for a Solo Dev]]).
- **Suppressions without reasons.** Require a justification comment (`// biome-ignore lint/...: reason`, `#[expect(clippy::..., reason = "...")]`).

## Checklist

- [ ] Formatter + linter per language, pinned
- [ ] Root `.editorconfig` and `.gitattributes`
- [ ] `lint` and `fmt` entry points
- [ ] Pre-commit (fast) + CI (full)
- [ ] Baseline for legacy; ratchet
- [ ] `.git-blame-ignore-revs`
- [ ] Agent instructions reference the commands

## Quick reference

| Language | Format check | Lint |
|---|---|---|
| C# | `dotnet format --verify-no-changes` | `dotnet build -warnaserror` |
| TS (Biome) | `biome format .` | `biome ci .` |
| TS (ESLint+Prettier) | `prettier --check .` | `eslint .` |
| Python | `ruff format --check .` | `ruff check .` |
| Rust | `cargo fmt --check` | `cargo clippy -- -D warnings` |
| Go | `golangci-lint fmt --diff` | `golangci-lint run ./...` |
| C++ | `clang-format --dry-run --Werror` | `run-clang-tidy -p build` |
| Kotlin | `ktlint` | `detekt` |
| Swift | `swift format lint -r .` | `swiftlint --strict` |
| Luau | `stylua --check .` | `selene .` |
| GDScript | `gdformat --check .` | `gdlint .` |
| Shell | `shfmt -d .` | `shellcheck **/*.sh` |
| SQL | `sqlfluff format --check` (**check**) | `sqlfluff lint` |

## Unverified / changes fast

- Versions: Ruff 0.16.4 (2026-08-20, GitHub releases via search), golangci-lint v2.15.0 (2026-10-16, via a dependency-update MR), Prettier 3.9.6 (via a dependency PR), detekt 2.0.0-alpha.5/6, SwiftLint 0.63.2 (Feb 2026 note), StyLua and gdtoolkit not checked.
- Biome rule names (`noFloatingPromises` group), `biome lint --suppress`, Markdown support maturity.
- ESLint bulk suppression flag names; ESLint 10 Node minimum (20.19) from a secondary migration summary.
- ty (Astral type checker) stability; Oxlint type-aware status; `prek` compatibility with pre-commit configs.
- CSharpier 1.x command names; detekt 2.0 Gradle plugin ID.
- GitHub Action major versions in the workflow.

## Real-world references

- [[Coding Conventions - CSharp, TypeScript and Luau]]: the house style these tools enforce.
- [[Static Analysis and Nullable Reference Types]]: deeper C# analyzer guidance.
- [[Reviewing AI-Generated Code Checklist]]: what lint cannot catch.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: repos with exemplary lint setups.
- Ruff rules: https://docs.astral.sh/ruff/rules/
- Biome rules: https://biomejs.dev/linter/rules/
- ESLint v10 migration guide: https://eslint.org/docs/latest/use/migrate-to-10.0.0
- golangci-lint v2 config: https://golangci-lint.run/docs/

## Sources

- https://github.com/astral-sh/ruff/releases: Ruff 0.16.0 (2026-07-23) and 0.16.4 (2026-08-20), via search 2026-12-01.
- https://eslint.org/blog/2026/02/eslint-v10.0.0-released/: ESLint 10 release, eslintrc removal, config lookup change, checked via search 2026-12-01.
- https://prettier.io/blog/2026/06/27/3.9.0.html: Prettier 3.9.0 (2026-06-27), checked via search 2026-12-01.
- https://golangci-lint.run/docs/product/changelog/: v2 line; v2.15.0 date from a GitLab MR (secondary), 2026-12-01.
- https://hackage.haskell.org/package/ShellCheck-0.11.0/changelog: ShellCheck 0.11.0 (2025-08-03), checked 2026-12-01.
- https://pkg.go.dev/github.com/mvdan/sh/v3: shfmt v3.13.1 (2026-04-06), checked 2026-12-01.
- https://detekt.dev/changelog-2.0.0/: detekt 2.0.0-alpha.5 (2026-06-17), ktlint 1.8.0 bundled, checked 2026-12-01.
- https://docs.codacy.com/release-notes/cloud/cloud-2026-02/: SwiftLint 0.63.2 mention (secondary), 2026-12-01.

## Related

- [[Task Runners and Toolchain Pinning - mise, just, Task and Make]]: the `lint` entry point and tool pinning
- [[Bash and POSIX Shell Scripting for CI, Containers and Servers]]: ShellCheck and shfmt in depth
- [[Editors and IDE Setup]] · [[Package Managers and Build Tools]] · [[Git and GitHub Workflow for a Solo Dev]]
- [[Test Runners per Language Compared]] · [[AI Coding Assistant Workflow]]
- [[Languages & Tooling MOC]]
