---
created: 2026-11-28
updated: 2026-12-01
tags: [software, languages, testing, tooling, ci]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "One table-driven comparison of the test runners for .NET, TypeScript/JavaScript, Python, Rust, Go, Luau and C++: the command to run, filter, watch and measure coverage, where config lives, and a GitHub Actions job for each, with November 2026 versions."
use-when: ["setting up tests in a new repo in any of my languages", "remembering the filter, watch or coverage flag for a runner", "writing a CI job that runs tests for a mixed-language repo", "choosing between Vitest, Jest, node:test and bun test, or xUnit, MSTest, NUnit and TUnit", "fixing a runner that finds no tests"]
stack: [dotnet, csharp, typescript, python, rust, go, luau, cpp, github-actions]
level: intermediate
verified: 2026-11-28
---

# Test Runners per Language Compared

Every cheat sheet in this section has its own testing paragraph. This note puts them side by side so you can set up tests in any repo without reading seven notes. It is about **runners and commands**: how to run, filter, watch, measure coverage and wire into CI. What to test and how much is in [[Solo Developer Testing Strategy]]. .NET testing in depth is in [[Unit Testing in .NET]]. TS, Python and Rust test-writing patterns are in [[Testing TypeScript, Python and Rust Code]].

> [!summary] TL;DR
> - **Defaults per language:** .NET = **xUnit v3** on **Microsoft.Testing.Platform (MTP)**; TS/JS = **Vitest**; Python = **pytest 9** run with `uv run pytest`; Rust = `cargo test`, or **cargo-nextest** once the suite grows; Go = `go test ./...` with `-race`; Luau = **Lune** for pure modules and **Jest-Lua** inside Roblox; C++ = **GoogleTest** or **Catch2 v3** driven by **CTest**.
> - In **.NET 10**, `dotnet test` has two modes. VSTest is the default; MTP mode is turned on with a `test.runner` entry in `global.json`, and then **every** test project must be MTP. No mixing.
> - Watch mode: `dotnet watch test`, `vitest` (watch by default outside CI), `bacon test` or `watchexec` for Rust, `gotestsum --watch` for Go. Python and C++ need a generic watcher.
> - Coverage: Microsoft Code Coverage or coverlet (.NET), `@vitest/coverage-v8`, `pytest-cov`, `cargo-llvm-cov`, `go test -coverprofile`, OpenCppCoverage or `llvm-cov` (C++). Export **Cobertura or LCOV** so one CI step can read them all.
> - In CI, always run the **non-watch** form, fail on zero tests found, and upload the results file.

## Use this note when

- You're adding tests to a new project and want the exact commands and config file.
- You forgot the filter or coverage flag for a runner you use less often.
- You need one CI workflow for a repo with C#, TypeScript and Rust in it.
- **Read instead:** [[Solo Developer Testing Strategy]] for what to test; [[Mutation Testing and Code Coverage]] for how to read coverage; [[Property-Based Testing and Fuzzing]] for generated inputs; [[Snapshot Testing with Verify]] for snapshot tests in .NET; [[End-to-End Web Testing with Playwright]] for browser tests; [[Testing Roblox Games]] for Roblox-specific testing.

## The big table

| Language | Default runner (2026-11) | Run all | Filter | Watch | Coverage | Config lives in |
|---|---|---|---|---|---|---|
| C# / .NET | xUnit v3 (also MSTest, NUnit, TUnit) | `dotnet test` | VSTest: `--filter "FullyQualifiedName~Pricing"`; MTP + xUnit v3: `--filter-class` / `--filter-method` | `dotnet watch test` | MTP: `--coverage` (Microsoft.Testing.Extensions.CodeCoverage); VSTest: `--collect:"XPlat Code Coverage"` (coverlet) | `.csproj`, `global.json`, `xunit.runner.json`, `.runsettings` / `testconfig.json` |
| TypeScript / JS | Vitest 4.x | `vitest run` | `vitest run pricing -t "discount"` | `vitest` | `vitest run --coverage` + `@vitest/coverage-v8` | `vitest.config.ts` (or `test` in `vite.config.ts`) |
| JS alternatives | Jest 30, `node --test`, `bun test`, `deno test` | see below | `-t` / `--test-name-pattern` | `--watch` | `--coverage` / `--experimental-test-coverage` | `jest.config.ts`, `package.json` |
| Python | pytest 9.x | `uv run pytest` | `-k "discount and not slow"`, `path::test_name` | generic watcher (`watchexec`) | `pytest --cov=mypkg --cov-report=xml` (pytest-cov) | `pyproject.toml` |
| Rust | `cargo test`; cargo-nextest | `cargo test` / `cargo nextest run` | `cargo test pricing::` (substring) | `bacon test` or `watchexec -e rs cargo test` | `cargo llvm-cov --lcov --output-path lcov.info` | `Cargo.toml`, `.config/nextest.toml` |
| Go | `go test` | `go test ./...` | `-run 'TestPrice/discount'` (regex) | `gotestsum --watch` | `-coverprofile=cover.out` then `go tool cover -html=cover.out` | none needed; build tags and `testdata/` |
| Luau (outside Studio) | Lune script | `lune run test` | your own arg parsing | `watchexec -e luau lune run test` | none practical | `.lune/test.luau` |
| Luau (in Roblox) | Jest-Lua (TestEZ is legacy) | run-in-Studio or Open Cloud Luau execution | `testNamePattern` | none | none practical | `jest.config.luau` (**unverified** name) |
| C++ | GoogleTest / Catch2 v3 + CTest | `ctest --preset default` | `ctest -R Pricing`, or `--gtest_filter=Pricing.*` | generic watcher | OpenCppCoverage (Windows MSVC) or `llvm-cov` (clang) | `CMakeLists.txt`, `CMakePresets.json` |

## .NET

### Which framework

| Framework | Pick when | Notes |
|---|---|---|
| **xUnit v3** | Default for new code | Packages `xunit.v3` + `xunit.runner.visualstudio` (VSTest) or MTP runner built in. Tests are executables in v3 |
| **MSTest** | Team or template already uses it; you want MTP and analyzers from Microsoft | MSTest 4 is the current major (**unverified** exact version) |
| **NUnit** | Existing NUnit suites | Mature, attribute-heavy |
| **TUnit** | You want source-generated, MTP-only, parallel-by-default tests | Newer; fine for side projects, check tooling support in Rider/VS first |

### VSTest vs Microsoft.Testing.Platform

`dotnet test` in the .NET 10 SDK runs in **VSTest mode** by default. **MTP mode** is enabled per repo in `global.json` and needs Microsoft.Testing.Platform 1.7.0 or later. Once it's on, any VSTest project in the solution is an error. The older "MTP behind VSTest" bridge (`TestingPlatformDotnetTestSupport`) is being phased out and goes away in MTP 2 with the .NET 10 SDK.

Not run — check before use.
```json
{
  "sdk": { "version": "10.0.100", "rollForward": "latestFeature" },
  "test": { "runner": "Microsoft.Testing.Platform" }
}
```

Not run — check before use. A minimal xUnit v3 test project on MTP (package versions are placeholders).
```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <OutputType>Exe</OutputType>
    <Nullable>enable</Nullable>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="xunit.v3" Version="x.y.z" />
    <PackageReference Include="Microsoft.Testing.Extensions.CodeCoverage" Version="x.y.z" />
    <PackageReference Include="Microsoft.Testing.Extensions.TrxReport" Version="x.y.z" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="..\..\src\MyApp.Core\MyApp.Core.csproj" />
  </ItemGroup>
</Project>
```

Not run — check before use. Command forms differ by mode; MTP option names are **unverified** per framework, so run `dotnet test --help` inside the repo.
```powershell
# VSTest mode
dotnet test --filter "FullyQualifiedName~Pricing&Category!=Slow"
dotnet test --collect:"XPlat Code Coverage" --results-directory TestResults
dotnet test --logger "trx;LogFileName=results.trx"

# MTP mode (global.json test.runner set)
dotnet test --filter-method "*Discount*"
dotnet test --coverage --coverage-output-format cobertura
dotnet test --report-trx

# both
dotnet watch test --project tests/MyApp.Tests
dotnet test -c Release --no-build      # after a separate dotnet build in CI
```

## TypeScript and JavaScript

### Which runner

| Runner | Pick when | Watch | Coverage |
|---|---|---|---|
| **Vitest 4.x** | Default for Vite, React, Tauri and Node TS projects | `vitest` | `--coverage` with `@vitest/coverage-v8` |
| Jest 30 | Existing Jest suite, React Native | `jest --watch` | `jest --coverage` |
| `node --test` | Zero-dependency library or small CLI on Node 24/26 | `node --test --watch` | `--experimental-test-coverage` |
| `bun test` | Repo already on Bun | `bun test --watch` | `bun test --coverage` |
| `deno test` | Repo already on Deno | `deno test --watch` | `deno test --coverage` |

Vitest 4.0 was announced 2025-10-22 (browser mode stable, visual regression testing), 4.1 on 2026-03-12. A Vitest 5.0 announcement dated 2026-09-03 appeared in the blog index but wasn't opened (**unverified**). See [[JavaScript Runtimes - Node, Bun and Deno]] for runtime choice.

Not run — check before use.
```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    environment: "node",          // "jsdom" or "happy-dom" for DOM code
    passWithNoTests: false,       // fail CI if the glob matches nothing
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov", "cobertura"],
      include: ["src/**"],
      thresholds: { lines: 70 },
    },
  },
});
```

Not run — check before use.
```ts
// src/pricing.test.ts
import { describe, expect, it } from "vitest";
import { finalPrice } from "./pricing";

describe("finalPrice", () => {
  it("applies a 10% discount", () => {
    expect(finalPrice(100, 0.1)).toBe(90);
  });
  it("never goes negative", () => {
    expect(finalPrice(10, 2)).toBe(0);
  });
});
```

`package.json` scripts: `"test": "vitest run"`, `"test:watch": "vitest"`, `"coverage": "vitest run --coverage"`. Vitest switches to run mode on its own when the `CI` environment variable is set, but writing `vitest run` makes it explicit.

## Python

pytest 9.0 added **native TOML configuration** (a `[tool.pytest]` table), built-in **subtests** and a strict mode. 9.1.0 (2026-06-13) added Python 3.15 support; 9.1.1 followed on 2026-06-19. The older `[tool.pytest.ini_options]` table still works.

Not run — check before use. The exact keys accepted under native `[tool.pytest]` are **unverified**; fall back to `ini_options` if pytest warns.
```toml
# pyproject.toml
[dependency-groups]
dev = ["pytest>=9.1", "pytest-cov", "pytest-xdist"]

[tool.pytest.ini_options]
testpaths = ["tests"]
addopts = "-ra --strict-markers"
markers = ["slow: takes more than a second"]
```

Not run — check before use.
```powershell
uv add --dev pytest pytest-cov pytest-xdist
uv run pytest                                  # all
uv run pytest tests/test_pricing.py::test_discount
uv run pytest -k "discount and not slow" -x    # stop at first failure
uv run pytest -n auto                          # parallel (pytest-xdist)
uv run pytest --cov=mypkg --cov-report=xml --cov-report=term-missing
watchexec -e py -- uv run pytest -x            # watch with a generic watcher
```

## Rust

`cargo test` runs unit tests (in `#[cfg(test)]` modules), integration tests (`tests/*.rs`) and doc tests. **cargo-nextest** runs each test in its own process, in parallel, with better output and retries, but **does not run doc tests**, so keep `cargo test --doc` in CI.

Not run — check before use.
```powershell
cargo test                                  # everything, including doc tests
cargo test pricing:: -- --nocapture         # substring filter, show println!
cargo install cargo-nextest --locked
cargo nextest run                           # faster, isolated
cargo nextest run --profile ci              # profile from .config/nextest.toml
cargo test --doc                            # doc tests nextest skips
cargo install cargo-llvm-cov --locked
cargo llvm-cov --lcov --output-path lcov.info
cargo llvm-cov nextest --html               # coverage through nextest
bacon test                                  # watch (cargo-watch is no longer maintained, unverified)
```

Not run — check before use.
```toml
# .config/nextest.toml
[profile.ci]
retries = 1
fail-fast = false
failure-output = "immediate-final"

[profile.ci.junit]
path = "junit.xml"
```

## Go

Go's runner is built in. Test files end in `_test.go`, functions start with `Test`, benchmarks with `Benchmark`, fuzz targets with `Fuzz`. Table-driven tests with `t.Run` are the idiom ([[Go for Tools and CLIs]]).

Not run — check before use.
```powershell
go test ./...                                    # all packages
go test -race ./...                              # data race detector (needs cgo; on Windows needs a C toolchain, unverified)
go test -run 'TestPrice/discount' ./pricing      # regex on test/subtest names
go test -count=1 ./...                           # bypass the test cache
go test -coverprofile=cover.out ./... ; go tool cover -html=cover.out
go test -fuzz=FuzzParse -fuzztime=30s ./parser
go install gotest.tools/gotestsum@latest
gotestsum --junitfile junit.xml -- ./...
gotestsum --watch                                # watch mode
```

## Luau

Outside Studio, keep pure modules free of engine calls and test them with a Lune script ([[Luau Beyond Roblox - Lune and Standalone Tooling]] has a full runner). Inside Roblox, **Jest-Lua** (the Luau port of Jest, used by Roblox internally) is the current choice; **TestEZ** still works but is legacy. Running in-engine tests from CI goes through Studio automation or Open Cloud Luau execution ([[Testing Roblox Games]], [[Studio Workflow, Tooling and Testing]]).

Not run — check before use.
```luau
--!strict
--> Run all *.spec.luau files under src/shared
-- .lune/test.luau
local fs = require("@lune/fs")
local process = require("@lune/process")

local failed = 0
local function walk(dir: string)
	for _, name in fs.readDir(dir) do
		local path = `{dir}/{name}`
		if fs.isDir(path) then
			walk(path)
		elseif string.sub(name, -10) == ".spec.luau" then
			local ok, err = pcall(require, "../" .. string.sub(path, 1, -6))
			if not ok then
				failed += 1
				print(`FAIL {path}\n  {err}`)
			else
				print(`ok   {path}`)
			end
		end
	end
end

walk("src/shared")
if failed > 0 then process.exit(1) end
```

Each spec file is plain Luau that calls `error()` (or an `assert`) when something is wrong. The require path is relative to the test script; adjust it to your layout.

## C++

| Framework | Pick when | CTest hook |
|---|---|---|
| **GoogleTest** | Default; mocks via GoogleMock | `include(GoogleTest)` + `gtest_discover_tests(target)` |
| **Catch2 v3** | You prefer `TEST_CASE`/`SECTION` style and BDD names | `include(Catch)` + `catch_discover_tests(target)` |
| doctest | Header-only, fastest compile | add test manually or via its CMake script |

Not run — check before use.
```cmake
# tests/CMakeLists.txt  (vcpkg manifest lists "gtest")
find_package(GTest CONFIG REQUIRED)
add_executable(core_tests pricing_tests.cpp)
target_link_libraries(core_tests PRIVATE core GTest::gtest_main)
include(GoogleTest)
gtest_discover_tests(core_tests)
```

Not run — check before use.
```powershell
cmake --preset default ; cmake --build --preset default
ctest --preset default --output-on-failure
ctest --preset default -R Pricing -j 8
# coverage on Windows with MSVC (OpenCppCoverage, Windows only)
OpenCppCoverage --sources src --export_type cobertura:coverage.xml -- build\tests\Debug\core_tests.exe
```

With clang or clang-cl, build with `-fprofile-instr-generate -fcoverage-mapping`, run the tests, then `llvm-profdata merge` and `llvm-cov export -format=lcov`. Setup detail is in [[C++ for Apps - CMake, vcpkg and When to Use It]].

## Kotlin, Swift and GDScript

The big table covers the languages most notes use. Mobile companion apps and Godot games add three more:

| Language | Default runner | Run all | Filter | Coverage | Notes |
|---|---|---|---|---|---|
| **Kotlin (Android / JVM)** | JUnit 5 (Jupiter) via Gradle; `kotlin.test` assertions; **Kotest** as an alternative | `./gradlew test` (JVM unit tests), `./gradlew connectedAndroidTest` (device/emulator) | `./gradlew test --tests "*PricingTest*"` | Kover (`./gradlew koverHtmlReport`) or JaCoCo | Coroutines: `kotlinx-coroutines-test` `runTest {}`; Android local tests default to JUnit 4 unless you add the JUnit 5 Gradle plugin (**unverified** current default) |
| **Swift** | **Swift Testing** (`import Testing`, `@Test`, `#expect`) for new code; XCTest still supported | `swift test` (packages) or `xcodebuild test -scheme App -destination 'platform=iOS Simulator,name=iPhone 17'` | `swift test --filter PricingTests` | `swift test --enable-code-coverage`; Xcode's coverage report | Swift Testing runs tests in parallel by default and supports parameterised tests via `@Test(arguments:)` |
| **GDScript (Godot 4)** | **GUT** or **gdUnit4** (both community add-ons) | Headless: `godot --headless -s addons/gut/gut_cmdln.gd -gdir=res://test -gexit` | `-gselect=test_inventory.gd` | none practical | Put pure logic in scripts that don't need the scene tree so tests stay fast; command flags from memory (**unverified**) |

Not run — check before use.

```gdscript
# res://test/unit/test_inventory.gd — GUT
extends GutTest

var Inventory = preload("res://scripts/inventory.gd")

func test_adding_stacks_up_to_max():
	var inv = Inventory.new(10)          # max stack size 10
	inv.add("potion", 7)
	inv.add("potion", 7)
	assert_eq(inv.count("potion"), 14)
	assert_eq(inv.stacks("potion"), 2, "should split into two stacks")
```

## CI: one workflow for a mixed repo

Not run — check before use. Action major versions are placeholders to check on the GitHub Marketplace.
```yaml
# .github/workflows/test.yml
name: test
on: [push, pull_request]

jobs:
  dotnet:
    runs-on: windows-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: global.json }
      - run: dotnet restore --locked-mode
      - run: dotnet build -c Release --no-restore
      - run: dotnet test -c Release --no-build --coverage --coverage-output-format cobertura

  web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npx vitest run --coverage

  python:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7
      - run: uv sync --locked
      - run: uv run pytest --cov=mypkg --cov-report=xml

  rust:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: dtolnay/rust-toolchain@stable
      - uses: taiki-e/install-action@v2
        with: { tool: cargo-nextest }
      - run: cargo nextest run --locked --profile ci
      - run: cargo test --doc --locked

  go:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-go@v5
        with: { go-version-file: go.mod }
      - run: go test -race -coverprofile=cover.out ./...
```

Keep the .NET job on `windows-latest` if you test WPF/WinUI or P/Invoke code; pure libraries can run on Linux runners, which are faster. More on CI layout is in [[Git and GitHub Workflow for a Solo Dev]] and [[Desktop Testing Crash Reporting and CI]].

## Common errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| `dotnet test` says "No test is available" | Missing adapter (`xunit.runner.visualstudio`) in VSTest mode, or project not marked as a test project | Add the adapter, or switch the repo to MTP; check `IsTestProject` |
| `dotnet test` errors that a project uses VSTest | `global.json` sets MTP but one project still uses VSTest | Migrate every test project before turning MTP on |
| `Unknown option '--filter'` under MTP | MTP filter options are framework-specific | Use `--filter-method`/`--filter-class` (xUnit v3) or check `--help` |
| Vitest "No test files found" exits 1 | `include` glob wrong, or tests named `.spec` while config says `.test` | Fix the glob; keep `passWithNoTests: false` so CI catches it |
| Vitest hangs in CI | Ran `vitest` (watch) instead of `vitest run` | Use `vitest run` in scripts and CI |
| pytest `ModuleNotFoundError` for your package | Not installed in the venv, or `src/` layout not on the path | `uv sync` (installs the project), or set `pythonpath = ["src"]` in config |
| pytest `PytestUnknownMarkWarning` | Marker not registered | Add it under `markers`; `--strict-markers` turns it into an error |
| Rust doc tests pass locally, fail in CI | CI only ran `cargo nextest run` locally, or the reverse | Run both `cargo nextest run` and `cargo test --doc` |
| `go test` shows `(cached)` and doesn't re-run | Test cache | `-count=1` |
| `-race` fails on Windows with a cgo error | Race detector needs cgo and a C compiler | Run race tests on the Linux runner |
| CTest "No tests were found" | `enable_testing()` missing at the top level, or discovery not run | Add `enable_testing()` (or `include(CTest)`) before `add_subdirectory(tests)` |
| Coverage report is 0% | Collected from a Release build with no symbols, or wrong `--sources`/`include` filter | Use Debug or PDB-enabled builds; check the path filter |
| `node --test "test/**/*.test.js"` reports `tests 0` and exits 0 | Glob matched nothing (checked on Node 26.13.1, 2026-11-28) | Count test cases from the JUnit file and fail on zero (worked example below) |
| xUnit v3 project builds but `dotnet test` finds nothing, no error | `OutputType` isn't `Exe`, or an old `xunit` (v2) package is still referenced | Set `<OutputType>Exe</OutputType>` and reference `xunit.v3` only |
| GitHub annotations missing for test failures | Results file not uploaded or not in a format the reporter reads | Upload TRX/JUnit with `actions/upload-artifact` and use a test-report action, or print `::error` lines yourself |

## Worked example

**Goal:** one CI workflow for the Roblox game repo, which holds three things: the Rojo game (Luau, pure modules tested with Lune), a TypeScript Discord bot for the game's community, and a C# admin CLI that calls Open Cloud. Each part only runs when its files change, every job writes JUnit or TRX, and a final job fails the build if any suite ran **zero** tests.

### Step 1: layout and the shared rule

```text
game/            Rojo project: src/shared/*.luau, src/shared/*.spec.luau, .lune/test.luau
bot/             TypeScript Discord bot: src/, test/*.test.ts, package.json (pnpm)
admin/           C# CLI: Admin.Cli/, Admin.Tests/ (xUnit v3 on MTP), global.json
scripts/check-test-count.mjs
.github/workflows/test.yml
```

The shared rule: a test job is only green if it produced a results file **with test cases in it**. Several runners exit 0 when nothing matched. `node --test` with a glob that matches no files printed `tests 0` and exited 0 on Node 26.13.1 when checked on 2026-11-28.

### Step 2: the economy logic, tested with `node:test`

The bot shares the rebirth price formula with the game so its `/price` command matches what players see. A quick `node:test` version, kept here because it ran cleanly:

Ran with Node 26.13.1 on 2026-11-28 (`node --test --test-reporter=spec "test/**/*.test.js"`: 3 pass, exit 0).

```js
// src/economy.js
export function rebirthCost(rebirths, base = 1000, growth = 1.5) {
  if (!Number.isInteger(rebirths) || rebirths < 0) throw new RangeError("rebirths must be a non-negative integer");
  return Math.round(base * growth ** rebirths);
}
```

Ran with Node 26.13.1 on 2026-11-28 (same run as above).

```js
// test/economy.test.js   (package.json has "type": "module")
import { test } from "node:test";
import assert from "node:assert/strict";
import { rebirthCost } from "../src/economy.js";

test("first rebirth costs the base", () => {
  assert.equal(rebirthCost(0), 1000);
});
test("cost grows by 1.5x per rebirth", () => {
  assert.equal(rebirthCost(2), 2250);
});
test("rejects negative counts", () => {
  assert.throws(() => rebirthCost(-1), RangeError);
});
```

`node --test --test-reporter=junit --test-reporter-destination=junit.xml "test/**/*.test.js"` wrote a JUnit file with three `<testcase>` entries in the same run. In the real bot, Vitest does the same job with `--reporter=junit --outputFile=junit.xml`.

### Step 3: the zero-tests guard

Ran with Node 26.13.1 on 2026-11-28 (3 cases → exit 0; an empty `<testsuites>` file → `::error` line and exit 1).

```js
// scripts/check-test-count.mjs  usage: node scripts/check-test-count.mjs junit.xml [more.xml ...]
import { readFileSync } from "node:fs";

let total = 0;
for (const file of process.argv.slice(2)) {
  const xml = readFileSync(file, "utf8");
  const cases = (xml.match(/<testcase\b/g) ?? []).length;
  console.log(`${file}: ${cases} test cases`);
  if (cases === 0) {
    console.error(`::error file=${file}::no test cases found`);
    process.exitCode = 1;
  }
  total += cases;
}
console.log(`total: ${total}`);
```

It counts `<testcase` tags, so it works for JUnit from Vitest, `node:test`, pytest, nextest and gotestsum. TRX from .NET uses `<UnitTestResult`; add that pattern if you feed it TRX files.

### Step 4: the Lune runner emits JUnit too

Extend the `.lune/test.luau` runner from the Luau section so it records each spec and writes a minimal JUnit file the guard can read.

Not run — check before use.

```luau
--!strict
-- end of .lune/test.luau, after walk("src/shared")
local results: { { name: string, err: string? } } = {}   -- fill this inside walk(): table.insert(results, { name = path, err = if ok then nil else tostring(err) })

local function xmlEscape(s: string): string
	return (s:gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

local lines = { `<testsuites><testsuite name="luau" tests="{#results}" failures="{failed}">` }
for _, r in results do
	if r.err then
		table.insert(lines, `<testcase name="{xmlEscape(r.name)}"><failure message="{xmlEscape(r.err)}"/></testcase>`)
	else
		table.insert(lines, `<testcase name="{xmlEscape(r.name)}"/>`)
	end
end
table.insert(lines, "</testsuite></testsuites>")
fs.writeFile("junit-luau.xml", table.concat(lines, "\n"))
if failed > 0 then process.exit(1) end
```

### Step 5: the workflow

Not run — check before use. Action majors are examples; check each on the Marketplace, and pin to SHAs for a repo that holds Open Cloud keys.

```yaml
# .github/workflows/test.yml
name: test
on: [pull_request, push]
permissions: { contents: read }

jobs:
  changes:
    runs-on: ubuntu-latest
    outputs:
      game: ${{ steps.f.outputs.game }}
      bot: ${{ steps.f.outputs.bot }}
      admin: ${{ steps.f.outputs.admin }}
    steps:
      - uses: actions/checkout@v7
      - id: f
        uses: dorny/paths-filter@v3
        with:
          filters: |
            game:  ['game/**']
            bot:   ['bot/**', 'game/src/shared/Economy.luau']
            admin: ['admin/**']

  game:
    needs: changes
    if: needs.changes.outputs.game == 'true'
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: game } }
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2        # installs tools pinned in rokit.toml (check current action name)
      - run: lune run test
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: junit-game, path: game/junit-luau.xml }

  bot:
    needs: changes
    if: needs.changes.outputs.bot == 'true'
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: bot } }
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version: 26, cache: pnpm, cache-dependency-path: bot/pnpm-lock.yaml }
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec vitest run --reporter=default --reporter=junit --outputFile=junit.xml
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: junit-bot, path: bot/junit.xml }

  admin:
    needs: changes
    if: needs.changes.outputs.admin == 'true'
    runs-on: ubuntu-latest                       # pure CLI: Linux is fine and faster
    defaults: { run: { working-directory: admin } }
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-dotnet@v6
        with: { global-json-file: admin/global.json }
      - run: dotnet test -c Release --report-trx --results-directory TestResults
      - uses: actions/upload-artifact@v4
        if: always()
        with: { name: trx-admin, path: admin/TestResults/*.trx }

  guard:
    needs: [game, bot, admin]
    if: always() && !cancelled()
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/download-artifact@v4
        with: { path: results }
      - name: Fail on zero tests
        run: |
          files=$(find results -name '*.xml')
          if [ -z "$files" ]; then echo "No JUnit files (all jobs skipped?)"; exit 0; fi
          node scripts/check-test-count.mjs $files
```

Two details that bite: skipped jobs make `needs` results `skipped`, so the guard uses `always() && !cancelled()` and treats "no files at all" as fine; and the path filter for `bot` includes the shared Luau economy module, because a formula change there must re-run the bot's price tests too.

### Step 6: run the same thing locally

Not run — check before use.

```powershell
Push-Location game;  lune run test; Pop-Location
Push-Location bot;   pnpm exec vitest run; Pop-Location
Push-Location admin; dotnet test; Pop-Location
```

Put those three lines in `build/test-all.ps1` so you and an agent run exactly what CI runs ([[AI Coding Assistant Workflow]]).

## What great looks like

A test suite is production-grade when:

- [ ] **One command** runs it locally and in CI, and that command is written in `README`/`CLAUDE.md`.
- [ ] Tests are **deterministic**: no real clock (inject `TimeProvider`/a clock), no real randomness without a fixed seed, no network, no `sleep` used for synchronisation, no order dependence.
- [ ] Each test checks **behaviour through a public API** with a name that states the rule (`rejects_expired_licence`, `Discount_never_exceeds_price`), not the method name.
- [ ] The fast suite (unit) finishes in **seconds**; slow suites (integration, UI, device) are tagged and run in a separate job.
- [ ] CI **fails on zero tests**, uploads JUnit/TRX results and coverage in a shared format (Cobertura/LCOV).
- [ ] Every bug fix lands with a **regression test** that failed before the fix.
- [ ] Money, licence, crypto and data-migration code has the highest coverage and, ideally, property or mutation tests ([[Mutation Testing and Code Coverage]]).

## Idiomatic vs AI-typical tests

| AI-typical | Idiomatic | Why |
|---|---|---|
| `Thread.Sleep(500)` / `await sleep(500)` to "wait for" async work | Await the operation, or poll a condition with a timeout (`vi.waitFor`, Awaitility, `eventually`) | Sleeps are slow and flaky |
| Mocking every dependency, including the class under test's own helpers | Mock only I/O boundaries (HTTP, clock, file system); use real in-memory implementations elsewhere | Over-mocked tests pass while the real code is broken |
| Asserting that a private method was called N times | Assert the observable result | Implementation-coupled tests break on every refactor |
| One test with ten unrelated asserts | One behaviour per test; parameterise variations (`[Theory]`, `test.each`, `@pytest.mark.parametrize`, table tests, `@Test(arguments:)`) | Failures point at one rule |
| `expect(result).toBeTruthy()` | `expect(result).toEqual({ total: 1999, currency: "GBP" })` | Weak assertions pass on wrong values |
| Snapshot tests of large objects or whole HTML pages | Targeted assertions; small inline snapshots for genuinely structural output | Big snapshots get blindly updated |
| `DateTime.Now` / `new Date()` inside the code under test | Inject `TimeProvider` (.NET 8+), a clock parameter, or `vi.useFakeTimers()` | Tests that fail at midnight or month-end |
| Tests that only cover the happy path | Add boundary values, empty input, invalid input and error paths | Most production bugs live at the edges |
| `try { ...; Assert.Fail() } catch { }` | `Assert.Throws<T>(...)`, `expect(() => ...).toThrow(...)`, `pytest.raises` | Clearer, and can't accidentally swallow the assert |

## Common AI mistakes with test runners

| Mistake | Fix |
|---|---|
| xUnit v2 package names (`xunit`, `xunit.runner.visualstudio`) in a new project | xUnit v3 packages (`xunit.v3`) with the MTP runner; check [[Unit Testing in .NET]] |
| Mixing VSTest and MTP projects after turning on MTP in `global.json` | All projects on MTP, or none |
| Jest config (`jest.config.js`, `ts-jest`) in a Vite project | Vitest reads `vite.config.ts`; no transformer needed |
| `unittest` boilerplate in a pytest project | Plain functions with `assert`; fixtures instead of `setUp` |
| Forgetting `-race` in Go CI | `go test -race ./...` (needs CGO and a C toolchain on Windows) |
| Android instrumented tests for pure Kotlin logic | Put logic in a plain Kotlin module and use JVM unit tests; they run in seconds without an emulator |
| XCTest `XCTAssertEqual` in brand-new Swift code | Swift Testing's `#expect(a == b)` gives better failure messages; XCTest remains fine for UI tests |
| Watch-mode commands in CI scripts | `vitest run`, not `vitest` |

## Second worked example - shared rules tested on both mobile platforms

**Goal:** a mobile companion app (Kotlin Android + Swift iOS, see [[Kotlin and Swift for Companion Apps]] and [[Mobile Companion Apps Build Guide]]) shows a "trial days left" badge. The rule must match the server exactly: trial is 14 days from first launch, counted in whole UTC days, never negative, and "0 days" on the final day shows "Ends today". Both platforms get the same table of cases, and the cases live in one JSON file the server's tests also read, so the three implementations can't drift.

```json
// shared/trial-cases.json — single source of truth for all three test suites
[
  { "start": "2026-11-01T09:00:00Z", "now": "2026-11-01T23:59:00Z", "daysLeft": 14, "label": "14 days left" },
  { "start": "2026-11-01T09:00:00Z", "now": "2026-11-14T00:00:00Z", "daysLeft": 1,  "label": "1 day left" },
  { "start": "2026-11-01T09:00:00Z", "now": "2026-11-15T08:00:00Z", "daysLeft": 0,  "label": "Ends today" },
  { "start": "2026-11-01T09:00:00Z", "now": "2026-12-01T00:00:00Z", "daysLeft": 0,  "label": "Trial ended" }
]
```

Not run — check before use.

```kotlin
// shared/src/test/kotlin/TrialRulesTest.kt — JUnit 5 parameterised test (JVM module, no emulator)
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.MethodSource
import java.io.File
import java.time.Instant
import kotlin.test.assertEquals

@Serializable data class TrialCase(val start: String, val now: String, val daysLeft: Int, val label: String)

class TrialRulesTest {
    companion object {
        @JvmStatic fun cases(): List<TrialCase> =
            Json.decodeFromString(File("../shared/trial-cases.json").readText())
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("cases")
    fun `trial badge matches the shared table`(c: TrialCase) {
        val info = TrialRules.compute(Instant.parse(c.start), Instant.parse(c.now))
        assertEquals(c.daysLeft, info.daysLeft)
        assertEquals(c.label, info.label)
    }
}
```

```swift
// Tests/TrialRulesTests/TrialRulesTests.swift — Swift Testing, parameterised
import Foundation
import Testing
@testable import TrialRules

struct TrialCase: Decodable, CustomTestStringConvertible {
    let start: Date, now: Date, daysLeft: Int, label: String
    var testDescription: String { label }
}

let cases: [TrialCase] = {
    let url = Bundle.module.url(forResource: "trial-cases", withExtension: "json")!
    let decoder = JSONDecoder(); decoder.dateDecodingStrategy = .iso8601
    return try! decoder.decode([TrialCase].self, from: Data(contentsOf: url))
}()

@Test("Trial badge matches the shared table", arguments: cases)
func trialBadge(c: TrialCase) {
    let info = TrialRules.compute(start: c.start, now: c.now)
    #expect(info.daysLeft == c.daysLeft)
    #expect(info.label == c.label)
}
```

The Swift package copies the JSON in as a test resource (`resources: [.copy("trial-cases.json")]` in `Package.swift`, via a symlink or a build step). CI runs `./gradlew :shared:test` on Linux and `swift test` on a macOS runner; both upload JUnit XML (`swift test --xunit-output` — flag name **unverified**). The server (any language) loads the same file in its own table test.

Why this is the right shape: the rule is pure (start + now in, result out), so no emulator, simulator, clock mocking or UI is needed; cases are data, so adding an edge case (leap day, DST change — irrelevant in UTC, which is the point) is one JSON line that all three suites pick up.

## Pitfalls

- **Watch commands in CI.** They never exit. CI always uses the run-once form.
- **Different runners locally and in CI.** If CI uses nextest or MTP, use it locally too, or the "works on my machine" bugs come back.
- **Trusting a green build with zero tests.** Every runner can pass with nothing run. Use `passWithNoTests: false`, check the test count in the log, or fail when the results file is empty.
- **Coverage as a target.** A number is a hint about untested code, not proof of quality. Read [[Mutation Testing and Code Coverage]].
- **Slow tests mixed with fast ones.** Tag them (`Category`, pytest markers, `#[ignore]`, Go build tags) and run the slow set in a separate job.
- **Integration tests hitting a real shared database.** Use a throwaway container or SQLite file per run ([[Integration Tests with SQLite and Testcontainers]], [[Docker and Dev Containers for Local Development]]).
- **Luau tests that `require` engine services.** They can't run in Lune. Split pure logic into its own module.
- **Sleeping in tests to wait for async work.** Await it or poll with a timeout.
- **Testing pure Kotlin logic with instrumented Android tests.** Move it to a JVM module; it runs in seconds.
- **Duplicated test cases per platform.** Share a data file so client and server rules can't drift.

## Quick reference: one-liners

| Need | .NET | Vitest | pytest | Rust | Go |
|---|---|---|---|---|---|
| Stop at first failure | MTP `--maximum-failed-tests 1` (**unverified**) | `--bail 1` | `-x` | Default in both (`--no-fail-fast` turns it off) | `-failfast` |
| Show output | `--logger "console;verbosity=detailed"` | `--reporter verbose` | `-s -v` | `-- --nocapture` | `-v` |
| Run in parallel | default per assembly | default | `-n auto` | default | `-p N` (packages) |
| Re-run failed | MTP retry extension | `--retry 2` | `--lf` | nextest `retries` | none built in |
| JUnit XML | `--logger junit` (extra package) | `--reporter junit` | `--junitxml=junit.xml` | nextest `[profile.ci.junit]` | `gotestsum --junitfile` |

## FAQ

**Which .NET framework should a new test project use?**
xUnit v3. Turn on MTP mode in `global.json` only when every test project in the repo is on an MTP-capable framework, because .NET 10's `dotnet test` won't mix modes. See [[Unit Testing in .NET]].

**Vitest or `node --test` for a small Node tool?**
`node --test` when you want zero dependencies and the code is plain JS or uses Node's type stripping. Vitest once you need mocks, snapshots, watch with good output, coverage thresholds or a Vite project. Both can write JUnit for CI.

**How do I stop CI passing when no tests ran?**
Make the runner fail where it can (`passWithNoTests: false` in Vitest) and add a guard that counts test cases in the results file, like the worked example's `check-test-count.mjs`. Don't trust exit codes alone: `node --test` with an empty glob exited 0 on Node 26.13.1.

**Why does nextest pass but `cargo test` fail?**
nextest doesn't run doc tests. Keep `cargo test --doc` as a separate CI step.

**Can I test Roblox code without Studio?**
Yes for pure modules (maths, economy formulas, parsers): run them in Lune. Anything that touches `game`, `Players` or instances needs Jest-Lua inside Studio or Open Cloud Luau execution. See [[Testing Roblox Games]] and [[Cookbook - Luau and Roblox Recipes]].

**Do I need coverage numbers?**
Use them to find untested branches in money, licence and crypto code, not as a target. Export Cobertura or LCOV so one tool can read every language. See [[Mutation Testing and Code Coverage]].

**Should .NET tests run on Windows or Linux runners?**
Linux for pure libraries and CLIs (faster, cheaper). Windows for anything touching WPF, WinUI, the registry, P/Invoke or DPI behaviour.

**What should an AI agent run before it says "done"?**
The exact same commands CI runs, ideally one script (`build/test-all.ps1`). Put that command in `CLAUDE.md` so the agent finds it. See [[Agentic Coding Workflow - Plan, Build, Verify]].
**Swift Testing or XCTest for a new iOS project?**
Swift Testing for unit tests (`@Test`, `#expect`, parameterised arguments, parallel by default). Keep XCTest for UI tests (`XCUITest`) and performance tests, which Swift Testing doesn't replace. Both can live in one target.

**How do I test GDScript without opening the editor?**
Install GUT or gdUnit4 as an add-on and run Godot headless from CI with the add-on's command-line script. Keep game rules in plain scripts (no `get_node`) so most tests don't need a scene.

**How do I keep client and server rules in sync?**
Share the test cases as data (JSON/CSV) that every implementation's tests load, as in the second worked example, or share the implementation itself (one Rust/Wasm crate, see [[WebAssembly for App Developers]]).

## Unverified / changes fast

- Vitest 5.0 (blog index entry dated 2026-09-03, not opened); latest Jest major beyond 30.
- MSTest 4 version, exact MTP option names per framework (`--filter-method`, `--coverage-output-format`, `--maximum-failed-tests`).
- pytest native `[tool.pytest]` keys.
- cargo-watch maintenance status; `-race` on Windows needing a C toolchain.
- Jest-Lua config file name and the current recommended way to run it from CI.
- GitHub Action major versions in the workflow.
- `CompeyDev/setup-rokit` action name and version, `dorny/paths-filter` major, and Vitest's `--outputFile` with multiple reporters (**unverified**; check each project's README).
- `node --test` exiting 0 on an empty glob was observed on Node 26.13.1 only; later Node versions may change it.
- Added 2026-12-01: GUT command-line flags, Android's default local-test JUnit version, Kover task names, `swift test --xunit-output` and the simulator device name are from memory (**unverified**).

## Real-world references

- [[Definition of Done Checklists per App Type]]: what "tests pass" must mean before a feature counts as done.
- [[Agentic Coding Workflow - Plan, Build, Verify]]: how to hand an agent a test command it must run.
- [[Errors and Fixes - .NET Build and Runtime]] and [[Errors and Fixes - TypeScript, Node and Web Builds]]: runner and build errors with fixes.
- [[Reference Repos - Roblox and Luau]]: Jest-Lua, TestEZ and Lune repos with their own test setups.
- [[Template - TypeScript Monorepo]]: a Vitest-based layout for multi-package TS repos.
- Node test runner docs: https://nodejs.org/api/test.html
- .NET testing docs: https://learn.microsoft.com/dotnet/core/testing/

## Sources

- https://devblogs.microsoft.com/dotnet/dotnet-test-with-mtp/ — MTP mode for `dotnet test` in .NET 10 via `global.json` (search result 2026-11)
- https://learn.microsoft.com/dotnet/core/testing/unit-testing-with-dotnet-test — VSTest default, MTP all-or-nothing, MTP 1.7.0+ requirement, bridge removal in MTP 2 (search result 2026-11)
- https://voidzero.dev/posts/announcing-vitest-4 — Vitest 4 (2025-10-22) (search result 2026-11)
- https://main.vitest.dev/blog/vitest-4-1 — Vitest 4.1 (2026-03-12) (search result 2026-11)
- https://docs.pytest.org/en/9.0.x/announce/release-9.0.0.html — pytest 9.0 subtests, native TOML, strict mode (search result 2026-11)
- https://github.com/pytest-dev/pytest/releases — pytest 9.1.0 and 9.1.1 dates (search result 2026-11)
- https://nexte.st — cargo-nextest docs; doc tests not supported (from knowledge, **unverified** this month)
- https://pkg.go.dev/cmd/go#hdr-Test_packages — `go test` flags (from knowledge)
- Local run, Node 26.13.1 on 2026-11-28 — `node --test` spec and JUnit reporters, empty-glob exit code 0, the zero-tests guard script (checked 2026-11-28)
- https://developer.apple.com/documentation/testing — Swift Testing (`@Test`, `#expect`, arguments) (doc home, not re-fetched 2026-12-01)
- https://junit.org/junit5/docs/current/user-guide/#writing-tests-parameterized-tests — JUnit parameterised tests (doc home, not re-fetched 2026-12-01)
- https://github.com/bitwes/Gut — GUT for Godot (not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Solo Developer Testing Strategy]]
- [[Unit Testing in .NET]]
- [[Testing TypeScript, Python and Rust Code]]
- [[Testing Roblox Games]]
- [[Mutation Testing and Code Coverage]]
- [[Property-Based Testing and Fuzzing]]
- [[Integration Tests with SQLite and Testcontainers]]
- [[Package Managers and Build Tools]]
- [[Git and GitHub Workflow for a Solo Dev]]
- [[Docker and Dev Containers for Local Development]]
- [[Kotlin and Swift for Companion Apps]]
- [[Mobile Companion Apps Build Guide]]
