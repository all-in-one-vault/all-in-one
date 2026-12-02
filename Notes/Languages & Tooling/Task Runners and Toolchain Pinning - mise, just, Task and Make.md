---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, tooling, task-runner, mise, just, taskfile, make, toolchain, reproducible-builds, ci]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Giving every repo one way to set up, build, test, lint and release, and pinning the exact tool versions it needs: mise for toolchain versions (Node, Python, .NET, Go, Rust, Java, CLIs) and env vars, just or Task (Taskfile) for project commands, when package-manager scripts or Make are enough, Windows/PowerShell compatibility, CI that runs the same commands, monorepo task graphs (Turborepo, Nx), and the command block AI agents need in AGENTS.md or CLAUDE.md."
use-when: ["setting up a new repo so anyone (or an AI agent) can build and test it with one command", "a project needs specific Node, Python, .NET, Go, Rust or Java versions and people keep using the wrong ones", "CI scripts and local commands drift apart", "choosing between just, Task, Make, npm scripts, mise tasks or a monorepo tool", "making project commands work on Windows, macOS and Linux"]
stack: [mise, just, taskfile, make, powershell, bash, nodejs, python, dotnet, go, rust, java, github-actions]
level: beginner
---

# Task Runners and Toolchain Pinning - mise, just, Task and Make

> [!summary] TL;DR
> - Every repo should answer two questions without a wiki: **"which tool versions?"** (pinned in files) and **"which commands?"** (`setup`, `dev`, `build`, `test`, `lint`, `fmt`, `release`) — the same commands locally, in CI and for AI agents.
> - **Pin toolchains with each ecosystem's own file first** (`global.json`, `.nvmrc`/`packageManager` + `engines`, `.python-version`/`requires-python`, `rust-toolchain.toml`, `go.mod` `toolchain`, Gradle toolchains). Add **mise** (`mise.toml`) when a repo spans several languages or needs CLIs (jq, shellcheck, stylua, terraform) pinned too.
> - **Pick one command runner:** single-ecosystem repo → its own scripts (`package.json` scripts, `dotnet` CLI, `cargo` aliases, `uv run`); multi-language repo → **just** (simple recipes, great on Windows with `pwsh`) or **Task** (YAML, file-based up-to-date checks, parallel deps); mise tasks if you already use mise. **Make** only if the team already knows it and Windows is not a target.
> - **CI calls the same entry points** (`just ci`, `task ci`, `mise run ci`) after installing pinned tools (`jdx/mise-action`, `extractions/setup-just`, `arduino/setup-task`). No logic lives only in YAML.
> - **Write the commands into `AGENTS.md`/`CLAUDE.md`** so agents run `just lint test` instead of guessing ([[CLAUDE.md and AGENTS.md Templates per Project Type]]).

## Use this note when

- Bootstrapping a new repo, or adopting an old one where "how do I build this?" has no written answer.
- Developers hit "works on my machine" because of Node 22 vs 26, Python 3.12 vs 3.14, .NET SDK 9 vs 10.
- A repo mixes a C# app, a TypeScript web part, Python scripts and a Roblox game.
- CI has 200 lines of shell that nobody can run locally.
- **Read instead:** [[Package Managers and Build Tools]] for dependency management and lockfiles, [[Docker and Dev Containers for Local Development]] for fully containerised environments, [[Bash and POSIX Shell Scripting for CI, Containers and Servers]] for writing the scripts the tasks call, [[Linters and Formatters Across Languages]] for what `lint` runs, [[Git and GitHub Workflow for a Solo Dev]] for CI and release workflows.

## Two layers, two problems

| Layer | Problem it solves | Tools |
|---|---|---|
| **Toolchain pinning** | "Which version of Node/Python/.NET/Go/Rust/Java/CLI tools?" | Ecosystem files, mise, asdf, proto, Volta (Node), rustup, uv, Gradle toolchains, Dev Containers, Nix |
| **Task running** | "Which commands, in which order, with which flags?" | just, Task, Make, mise tasks, npm/pnpm scripts, `dotnet` CLI, cargo aliases, Turborepo/Nx (monorepos) |

mise covers both layers; many teams still pair **mise (tools) + just (commands)** because justfiles read nicely and work outside mise.

## Layer 1: pin the toolchain

### Ecosystem-native pins (always do these)

| Ecosystem | File | Example | Enforced by |
|---|---|---|---|
| .NET | `global.json` | `{ "sdk": { "version": "10.0.100", "rollForward": "latestFeature" } }` | `dotnet` CLI picks/complains |
| Node | `package.json` `"packageManager"` + `"engines"`; `.nvmrc` / `.node-version` | `"packageManager": "pnpm@12.23.0"`, `"engines": { "node": ">=26 <27" }` | Corepack (**check** Corepack's status in Node 26), pnpm `engine-strict`, version managers |
| Python | `.python-version`; `requires-python` in `pyproject.toml` | `3.14` | uv installs and uses it automatically |
| Rust | `rust-toolchain.toml` | `[toolchain] channel = "1.100" components = ["clippy","rustfmt"]` | rustup auto-installs |
| Go | `go.mod` `go` + `toolchain` lines | `go 1.27` / `toolchain go1.27.3` | Go downloads the toolchain (GOTOOLCHAIN) |
| Java/Kotlin | Gradle toolchains | `languageVersion = JavaLanguageVersion.of(25)` | Gradle (auto-provisioning optional) |
| Gradle itself | `gradle/wrapper/gradle-wrapper.properties` | `distributionUrl=...gradle-9.x-bin.zip` | `./gradlew` |
| Dart/Flutter | `pubspec.yaml` `environment.sdk`; FVM `.fvmrc` | `sdk: ^3.11.0` | `dart pub`, FVM |
| Roblox/Luau tools | `rokit.toml` (Aftman/Foreman successors) | `stylua = "JohnnyMorganz/StyLua@2.x"` | rokit |
| .NET local tools | `.config/dotnet-tools.json` | `csharpier`, `dotnet-ef` | `dotnet tool restore` |

These pins work even for people who never install mise. They are the source of truth for their ecosystem.

### mise for everything else (and for one install command)

mise (formerly rtx) is a polyglot version manager, env-var manager and task runner, written in Rust, with date-based versions (2026.11.x seen on 2026-12-01). It reads its own `mise.toml` and also "idiomatic" files like `.nvmrc`, `.python-version` and `.tool-versions` (asdf format).

```toml
# Not run — check before use. mise.toml at the repo root.
[tools]
node = "26"                 # resolves to latest 26.x; pin exact ("26.13.1") for strict reproducibility
pnpm = "12.23"
python = "3.14"
uv = "0.13"
dotnet = "10.0"             # mise's dotnet backend: check status/plugins on Windows
go = "1.27"
java = "temurin-25"
"aqua:koalaman/shellcheck" = "0.11.0"
"aqua:mvdan/sh" = "3.13.1"  # shfmt
"ubi:JohnnyMorganz/StyLua" = "2"
just = "1.58"

[env]
DOTNET_CLI_TELEMETRY_OPTOUT = "1"
PYTHONUTF8 = "1"
_.path = ["./node_modules/.bin"]
_.file = ".env.local"       # load untracked local env (never commit secrets)

[settings]
experimental = false
```

```powershell
# Not run — check before use. Windows install and first run.
winget install jdx.mise              # package ID: check
mise trust                           # mise refuses untrusted config files that set env/tasks: review then trust
mise install                         # installs every pinned tool
mise exec -- node --version          # or activate in your PowerShell profile:
# Add to $PROFILE:  (&mise activate pwsh) | Out-String | Invoke-Expression
```

**`mise.lock`**: mise can write a lockfile with exact versions and checksums (`mise lock`, **check** whether still experimental). Commit it when you want byte-for-byte reproducible tool installs.

### Alternatives

| Tool | Scope | Choose when |
|---|---|---|
| **mise** | All languages + CLIs + env + tasks | Default for multi-language repos |
| **asdf** | All languages via plugins (`.tool-versions`) | Team already uses it (asdf 0.16+ rewritten in Go) |
| **proto** (moonrepo) | Many languages, WASM plugins | Using moon as a monorepo tool |
| **Volta** | Node + package managers | Node-only teams (project in maintenance mode, **check**) |
| **fnm / nvm-windows** | Node only | Node-only, minimal |
| **uv** | Python + Python tools (`uv tool`) | Python-only; it already pins Python |
| **Dev Containers** | Whole OS image | Many system deps, or onboarding to Linux-only stacks ([[Docker and Dev Containers for Local Development]]) |
| **Nix / devenv / Flox** | Fully reproducible environments | You want hermetic builds and accept the learning curve |
| **WinGet configuration (`winget configure`)** | Machine setup on Windows (IDEs, SDKs) | Setting up dev boxes, not per-repo pins |

## Layer 2: the command runner

### Comparison

| | **npm/pnpm scripts** | **just** | **Task** (Taskfile) | **mise tasks** | **Make** |
|---|---|---|---|---|---|
| Config | `package.json` | `justfile` | `Taskfile.yml` | `mise.toml` / `mise-tasks/` files | `Makefile` |
| Syntax | JSON strings | Make-like recipes, shell per line or shebang recipes | YAML | TOML or executable scripts | Make (tabs!) |
| Windows | Works (cmd/pwsh) | Good: `set windows-shell := ["pwsh", "-c"]` | Good: built-in cross-platform shell interpreter (mvdan/sh) | Good | Poor without MSYS/WSL |
| Arguments | `pnpm run x -- --flag` | Named parameters, defaults, variadic | `CLI_ARGS`, vars | `usage` spec for args/flags | Variables only |
| Dependencies | Manual (`&&`), `npm-run-all` | Recipe deps (`build: fmt lint`) | `deps:` (parallel), `cmds:` | `depends`, parallel by default | Targets |
| Up-to-date checks | No | No (always runs) | **Yes**: `sources`/`generates` checksums or timestamps | Yes: `sources`/`outputs` | Yes: file timestamps |
| Listing | `pnpm run` | `just --list` with doc comments | `task --list` with `desc` | `mise tasks` | Ad hoc |
| Install | Comes with Node | Single binary (1.58 seen 2026-08) | Single binary (v3, **check** latest) | Comes with mise | Preinstalled on Linux/macOS |
| Best for | JS/TS-only repos | Readable multi-language command menus | Build steps that should skip when nothing changed | Repos already on mise | Unix C/C++ projects, existing Makefiles |

**Defaults:**

- **Single ecosystem** → use its native mechanism; do not add a runner just to wrap `pnpm test`.
- **Multi-language solo/small team repo** → **just** (+ mise for tools).
- **Codegen/build steps that are slow and file-driven** (protobuf, asset pipelines, shader compilation) → **Task** with `sources`/`generates`, or mise tasks with `sources`/`outputs`.
- **JS/TS monorepo with many packages** → pnpm workspaces + **Turborepo** or **Nx** for cached task graphs ([[Template - TypeScript Monorepo]]); a thin justfile on top is optional.

### The standard command menu

Use the same names in every repo so muscle memory (and agents) transfer:

| Command | Does | Must be |
|---|---|---|
| `setup` | Install tools and dependencies, restore local tools, create `.env.local` from example | Idempotent |
| `dev` | Run the app/bot/site locally with watch | — |
| `build` | Production build | Deterministic |
| `test` | Unit + fast integration tests | No network to prod |
| `lint` | Format check + linters + type checks | Same as CI |
| `fmt` | Apply formatters | — |
| `ci` | Exactly what CI runs (`lint` + `test` + `build`) | One command |
| `release` | Version, tag, package (often CI-only) | Guarded |
| `clean` | Remove build outputs | Safe |

## Code: justfile for a mixed repo

Not run — check before use. A Windows tray app (C#), a web dashboard (TypeScript), Python release scripts and a Roblox game (Luau).

```just
# Not run — check before use. justfile (just 1.5x).
set windows-shell := ["pwsh", "-NoLogo", "-NoProfile", "-Command"]
set shell := ["bash", "-euo", "pipefail", "-c"]
set dotenv-load := true          # loads .env if present (keep secrets out of git)

# List recipes
default:
    @just --list

# Install pinned tools and all dependencies
setup:
    mise install
    dotnet tool restore
    dotnet restore
    pnpm --dir web install --frozen-lockfile
    uv sync --project scripts
    rokit install

# Run the desktop app and the web dashboard (two terminals recommended)
dev-app:
    dotnet watch --project src/App

dev-web:
    pnpm --dir web dev

# Format everything
fmt:
    dotnet format
    pnpm --dir web exec biome check --write .
    uv run --project scripts ruff format .
    stylua game/src

# Lint and type-check everything (same as CI)
lint:
    dotnet format --verify-no-changes
    dotnet build -warnaserror --no-restore
    pnpm --dir web exec biome ci .
    pnpm --dir web exec tsc --noEmit
    uv run --project scripts ruff check .
    stylua --check game/src
    selene game/src

# Run tests (pass extra args: just test --filter Profile)
test *args:
    dotnet test --no-restore {{args}}
    pnpm --dir web exec vitest run
    uv run --project scripts pytest -q

build configuration="Release":
    dotnet publish src/App -c {{configuration}} -r win-x64 --self-contained -o artifacts/app
    pnpm --dir web build

ci: lint test build

# Create a release tag (CI builds and publishes on tag push)
release version:
    #!/usr/bin/env bash
    set -euo pipefail
    [[ "{{version}}" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "version must be X.Y.Z"; exit 2; }
    git diff --quiet || { echo "working tree not clean"; exit 1; }
    git tag -s "v{{version}}" -m "v{{version}}"
    git push origin "v{{version}}"

clean:
    dotnet clean
    pnpm --dir web exec rimraf dist
```

Notes:

- Shebang recipes (`#!/usr/bin/env bash`) run as one script; on Windows they need bash (Git Bash) available, so keep them for release/CI recipes or write a PowerShell variant (`[windows]` / `[unix]` recipe attributes, **check** syntax for your just version).
- `{{args}}` passes through extra arguments; quote carefully if paths may contain spaces.
- Doc comments above recipes appear in `just --list`.

## Code: Taskfile with up-to-date checks

Not run — check before use. A game project where asset processing and protobuf codegen are slow.

```yaml
# Not run — check before use. Taskfile.yml (Task v3).
version: '3'

vars:
  PROTO_OUT: src/generated

dotenv: ['.env.local']

tasks:
  default:
    cmds: [task --list]
    silent: true

  setup:
    desc: Install tools and dependencies
    cmds:
      - mise install
      - dotnet tool restore
      - dotnet restore

  proto:
    desc: Generate C# and TS code from .proto files (skips when unchanged)
    sources: ['proto/**/*.proto', 'buf.gen.yaml']
    generates: ['{{.PROTO_OUT}}/**/*.cs', 'web/src/generated/**/*.ts']
    cmds:
      - buf generate

  atlas:
    desc: Pack sprite atlases (skips when sprites unchanged)
    sources: ['art/sprites/**/*.png']
    generates: ['build/atlases/*.png', 'build/atlases/*.json']
    cmds:
      - uv run --project tools pack-atlases art/sprites build/atlases

  build:
    desc: Build the game
    deps: [proto, atlas]          # run in parallel
    cmds:
      - dotnet build -c Release --no-restore

  test:
    deps: [proto]
    cmds:
      - dotnet test --no-restore {{.CLI_ARGS}}

  lint:
    cmds:
      - dotnet format --verify-no-changes
      - dotnet build -warnaserror --no-restore

  ci:
    cmds:
      - task: lint
      - task: test
      - task: build
```

Task stores checksums in `.task/` (add it to `.gitignore`). Its built-in shell interpreter runs POSIX-style commands on Windows without bash, which is a real advantage for cross-platform teams. See [[Code Generation - Source Generators, Schemas and API Clients]] and [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].

## Code: mise tasks (when mise already manages tools)

Not run — check before use.

```toml
# Not run — check before use. mise.toml (tasks section).
[tasks.setup]
description = "Install dependencies"
run = ["pnpm install --frozen-lockfile", "uv sync"]

[tasks.lint]
description = "Lint everything"
run = ["pnpm exec biome ci .", "uv run ruff check ."]

[tasks.test]
description = "Run tests"
depends = ["setup"]
run = "pnpm exec vitest run"

[tasks.build]
description = "Build the extension"
sources = ["src/**/*.ts", "manifest.json", "vite.config.ts"]
outputs = ["dist/manifest.json"]
run = "pnpm exec vite build"

[tasks.ci]
depends = ["lint", "test", "build"]
```

Run with `mise run ci` (or `mise ci` shorthand, **check**). File tasks in `mise-tasks/` (executable scripts with `#MISE` comment headers for descriptions and args) suit longer scripts.

## Code: package.json scripts done well (single-ecosystem repo)

Not run — check before use. A Discord bot in TypeScript does not need just.

```jsonc
// Not run — check before use. package.json
{
  "packageManager": "pnpm@12.23.0",
  "engines": { "node": ">=26 <27" },
  "scripts": {
    "dev": "node --watch --env-file-if-exists=.env src/index.ts",   // Node 26 runs TS via type stripping: check flags
    "build": "tsc -p tsconfig.build.json",
    "lint": "biome ci . && tsc --noEmit",
    "fmt": "biome check --write .",
    "test": "vitest run",
    "ci": "pnpm lint && pnpm test && pnpm build",
    "deploy:commands": "node src/scripts/register-commands.ts"
  }
}
```

Keep scripts short; anything longer than a line belongs in `scripts/*.ts` (run with Node) or a shell script ([[Bash and POSIX Shell Scripting for CI, Containers and Servers]]).

## CI: install pinned tools, then call the entry point

```yaml
# Not run — check before use. .github/workflows/ci.yml
name: ci
on: [push, pull_request]
permissions: { contents: read }
jobs:
  ci:
    strategy:
      matrix:
        os: [windows-latest, ubuntu-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v5                 # check current major; pin by SHA in production
      - uses: jdx/mise-action@v2                  # installs everything in mise.toml, with caching (check major)
      - run: just setup
      - run: just ci
```

Alternatives: `extractions/setup-just`, `arduino/setup-task`, or ecosystem setup actions (`actions/setup-dotnet` reads `global.json`, `actions/setup-node` reads `.nvmrc`/`packageManager`, `astral-sh/setup-uv`). The principle stays: **CI YAML installs and calls; logic lives in the task file**, so a failing CI step can be reproduced with the same command locally.

## Windows specifics

| Issue | Fix |
|---|---|
| `make` missing | Do not depend on Make for Windows users; use just/Task |
| Recipes written in bash fail in PowerShell | `set windows-shell := ["pwsh", ...]` and PowerShell-compatible commands, or Task's built-in shell |
| `rm -rf`, `cp -r` in scripts | Use cross-platform tools (`rimraf`, `dotnet clean`), or PowerShell `Remove-Item -Recurse -Force` in Windows recipes |
| Env vars `FOO=bar cmd` syntax | just: `set dotenv-load` or `export FOO := "bar"`; Task: `env:`; mise: `[env]` |
| Path separators | Use forward slashes; most tools accept them on Windows |
| Execution policy blocks `mise activate` in profile | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` (a security trade-off; read it first) |
| Long paths in `node_modules` | Enable long paths (`git config core.longpaths true`, Windows LongPathsEnabled) |

See [[Terminal and PowerShell Productivity]] and [[Errors and Fixes - Git, CI and Windows Packaging]].

## Monorepo task graphs

When a JS/TS monorepo has 10+ packages, a plain runner re-runs everything. Task-graph tools add **dependency-aware ordering, affected-only runs and caching (local and remote)**.

| Tool | Strength | Note |
|---|---|---|
| **Turborepo** | Simple `turbo.json` pipelines, remote cache, fast | JS/TS-focused |
| **Nx** | Rich graph, generators, affected commands, plugins for many stacks | More concepts to learn |
| **moon** | Polyglot (Rust-based), pairs with proto | Smaller community |
| **pnpm `--filter`** | `pnpm -r --filter ...[origin/main] test` for affected packages | No caching |
| **Bazel / Pants / Buck2** | Hermetic, huge polyglot repos | Heavy; rarely worth it for small teams |
| **.NET** | `dotnet build` of a `.slnx` solution already orders projects; `--graph` builds (**check**) | Use `Directory.Build.props` + CPM |

See [[Template - TypeScript Monorepo]] and [[Modularity and Dependency Management]].

## What great looks like

- [ ] A fresh clone becomes runnable with two commands: install the version manager/runner, then `just setup` (or equivalent).
- [ ] Every toolchain version is pinned in a committed file; CI reads the same pins.
- [ ] The standard menu exists (`setup`, `dev`, `build`, `test`, `lint`, `fmt`, `ci`), listed with descriptions (`just --list`, `task --list`).
- [ ] CI runs `ci` and nothing else of substance; reproducing a CI failure locally is one command.
- [ ] Recipes work on Windows and Linux (CI matrix proves it) or are explicitly marked platform-specific.
- [ ] Slow generation steps skip when inputs are unchanged.
- [ ] No secrets in task files; `.env.local` is git-ignored and loaded explicitly.
- [ ] `AGENTS.md`/`CLAUDE.md` lists the commands and says which must pass before a task is done.

## Worked example

### Browser extension + API backend (TypeScript and Go)

**Before.** The README said "install Node and Go, then run some scripts". Contributors used Node 22 and Go 1.25; Vite failed with obscure errors on Node 22; the Go API used a 1.27 feature. CI had separate long YAML jobs whose commands nobody ran locally. An AI agent kept running `npm test` in a pnpm repo, creating a stray `package-lock.json`.

**After.**

- `mise.toml` pins `node = "26.13"`, `pnpm = "12.23"`, `go = "1.27"`, `golangci-lint = "2.15"`, `just = "1.58"`; `package.json` has `packageManager` and `engines`; `go.mod` has a `toolchain` line.
- A `justfile` with `setup`, `dev-ext` (Vite dev build with HMR), `dev-api` (`go run ./cmd/api` with `air` for reload), `lint`, `test`, `build` (zips the extension and builds the API binary), `ci`.
- CI: `jdx/mise-action` then `just ci` on ubuntu and windows.
- `AGENTS.md` gained a "Commands" section: "Use `just` recipes. Never run `npm`. `just lint test` must pass before you report done."

**Result.** Onboarding a contributor (or an agent) took one command; the stray lockfile problem stopped. See [[Browser Extensions Build Guide]] and [[Go for Tools and CLIs]].

### Roblox game with external tooling

**Before.** Rojo, Wally, StyLua, Selene and Lune versions differed per machine; a teammate's older Rojo silently dropped attributes on sync.

**After.** `rokit.toml` pins `rojo`, `wally`, `stylua`, `selene`, `lune`, `luau-lsp`; a `justfile` provides `setup` (`rokit install && wally install`), `serve` (`rojo serve`), `lint` (`stylua --check src && selene src`), `test` (`lune run test`), `build` (`rojo build -o game.rbxl`). CI installs rokit and runs `just lint test build`. Studio users still use the Rojo plugin, but its version is noted in the README next to the pinned CLI. See [[Roblox Dev Tooling]] and [[Luau Beyond Roblox - Lune and Standalone Tooling]].

### Also applies to: a Python CLI

`uv` already pins Python and dependencies; `pyproject.toml` `[project.scripts]` defines the CLI; a three-line `justfile` (`test: uv run pytest`, `lint: uv run ruff check . && uv run mypy src`, `ci: lint test`) is optional sugar. Do not add mise unless non-Python tools are needed. See [[Template - Python CLI Package]].

## Telling an AI agent

```markdown
## Commands (use these; do not invent others)
- Setup: `just setup`   (installs pinned tools via mise and all dependencies)
- Dev: `just dev-app` / `just dev-web`
- Format: `just fmt`
- Lint + typecheck: `just lint`
- Test: `just test` (extra args pass through, e.g. `just test --filter Profile`)
- Before saying a task is done: `just fmt && just lint && just test` must pass.
- Package manager is pnpm (see packageManager in package.json). Never run npm or yarn.
- Tool versions are pinned in mise.toml / global.json / rust-toolchain.toml. Do not change them without being asked.
```

### Common AI mistakes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Using `npm install` in a pnpm/yarn repo | Second lockfile, different resolution | Read `packageManager`; use the runner's `setup` |
| Writing bash-only recipes in a repo used on Windows | Fails for Windows devs | `windows-shell` + pwsh-compatible commands, or Task |
| Putting real logic in GitHub Actions YAML | Not reproducible locally | Move into tasks/scripts |
| Unpinned tools (`latest`) in `mise.toml` or CI | Builds change without code changes | Pin versions; update deliberately |
| Adding just/Task to a single-ecosystem repo with three scripts | Extra tool for nothing | Native scripts |
| Bumping `global.json`/`.nvmrc` as a side effect of a feature change | Surprise environment changes | Separate PR |
| `make` targets with spaces instead of tabs | "missing separator" errors | Tabs, or use just |
| Secrets in `mise.toml [env]` or `.env` committed | Leak | `.env.local` git-ignored; secret managers ([[Dependency and Supply-Chain Hygiene]]) |
| Ignoring `mise trust` prompts by trusting blindly | Untrusted configs can run code | Review `mise.toml` before trusting, especially in cloned third-party repos |

## FAQ

**mise or Dev Containers?**
mise pins language toolchains on the host (fast, native, works with Windows GUIs and IDEs). Dev Containers pin the whole OS (best when you need Linux system packages, databases or exact parity with production). Many repos use both: mise inside the container too.

**just or Task?**
just for readable command menus with arguments; Task when you want "skip if inputs unchanged" and parallel deps without writing them yourself, or YAML fits your team. Both are single binaries that work on Windows.

**Is Make still fine?**
On Linux/macOS-only C/C++ projects, yes. For everything else, Make's tab rules, phony targets, shell quoting and poor Windows story cost more than they give.

**Should `setup` install global tools like Docker or IDEs?**
No. `setup` installs project-level tools and dependencies. Machine setup (IDEs, Docker Desktop, WSL) belongs in a dev-box script (`winget configure`, see [[Terminal and PowerShell Productivity]]).

**How exact should pins be?**
Exact for CI-critical tools (formatters, linters, codegen, compilers) because versions change output; minor-version ranges are OK for runtimes if you have a lockfile mechanism (`mise.lock`) or accept patch drift.

**Where do I document commands for humans?**
`just --list`/`task --list` output plus a short "Development" section in the README. Keep the README pointing to the runner rather than duplicating commands that will drift.

## Pitfalls

- **Recipe drift from CI**: someone edits CI YAML directly. Make CI's only substantive step `just ci`.
- **Implicit dependencies**: `test` assumes `build` ran. Declare deps or make each recipe self-sufficient.
- **Shell differences** inside recipes (`&&` in old Windows PowerShell 5.1 does not exist). Use pwsh 7 or Task's interpreter.
- **Caching tasks with undeclared inputs** (Task/mise `sources` missing a config file) skip work that should run. List every input, including config files.
- **Global installs leaking** (`npm i -g`, `dotnet tool install -g`, `pip install --user`). Prefer local tools: `.config/dotnet-tools.json`, `pnpm exec`, `uv tool run`/`uvx`, mise.
- **Version manager shims slowing shells** in huge monorepos; use `mise activate` (PATH-based) rather than shims where startup time matters.
- **Corepack changes** in newer Node versions may stop bundling it (**check** Node 26 status); pin pnpm via mise or the pnpm installer if Corepack is unavailable.

## Checklist

- [ ] Ecosystem pin files committed
- [ ] mise.toml (if multi-language or CLI tools needed), optionally mise.lock
- [ ] Runner file with the standard menu and descriptions
- [ ] CI installs pins and runs `ci`
- [ ] Windows + Linux tested
- [ ] `.env.example` committed, `.env.local` ignored
- [ ] Agent instructions list commands

## Quick reference

| Need | just | Task | mise | Make |
|---|---|---|---|---|
| List | `just --list` | `task --list` | `mise tasks` | — |
| Run | `just test` | `task test` | `mise run test` | `make test` |
| Pass args | `just test --filter X` (with `*args`) | `task test -- --filter X` | `mise run test -- --filter X` | `make test ARGS="--filter X"` |
| Deps | `ci: lint test` | `deps: [lint, test]` | `depends = [...]` | `ci: lint test` |
| Skip when unchanged | — | `sources`/`generates` | `sources`/`outputs` | file targets |
| Env file | `set dotenv-load` | `dotenv: [...]` | `[env] _.file` | `include .env` (fragile) |
| Windows shell | `set windows-shell` | built-in interpreter | uses system shell (configurable) | needs MSYS/WSL |

## Unverified / changes fast

- mise latest seen v2026.11.2 (release page via search); `mise.lock` stability, `dotnet` backend on Windows, `mise ci` shorthand.
- just 1.58.0 (Arch package built 2026-08-03; secondary); recipe attribute syntax (`[windows]`, `[unix]`).
- Task v3 latest version not found in this check; Task v4 plans (**check**).
- Corepack status in Node 26; Volta maintenance status; asdf 0.16 Go rewrite details.
- GitHub Action names/majors (`jdx/mise-action@v2`, `extractions/setup-just@v3`, `arduino/setup-task`).
- Node 26 TypeScript type-stripping flags in the `dev` script.

## Real-world references

- [[Template - TypeScript Monorepo]]: Turborepo + pnpm workspace layout.
- [[CLAUDE.md and AGENTS.md Templates per Project Type]]: where the command block goes.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: repos with clean justfiles/Taskfiles.
- mise docs: https://mise.jdx.dev/
- just manual: https://just.systems/man/en/
- Task docs: https://taskfile.dev/
- Turborepo docs: https://turborepo.com/docs

## Sources

- https://newreleases.io/project/github/jdx/mise/release/v2026.11.2: mise v2026.11.2, checked via search 2026-12-01.
- https://archlinux.org/packages/extra/x86_64/just/: just 1.58.0 packaged 2026-08-03, checked via search 2026-12-01.
- https://mise.jdx.dev/tasks/: mise tasks, sources/outputs, from memory (not re-fetched).
- https://taskfile.dev/usage/: `sources`/`generates`, built-in shell interpreter, from memory.
- https://learn.microsoft.com/en-us/dotnet/core/tools/global-json: `global.json` rollForward, from memory.

## Related

- [[Package Managers and Build Tools]] · [[Linters and Formatters Across Languages]] · [[Test Runners per Language Compared]]
- [[Bash and POSIX Shell Scripting for CI, Containers and Servers]] · [[Terminal and PowerShell Productivity]]
- [[Docker and Dev Containers for Local Development]] · [[Git and GitHub Workflow for a Solo Dev]]
- [[AI Coding Assistant Workflow]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Languages & Tooling MOC]]
