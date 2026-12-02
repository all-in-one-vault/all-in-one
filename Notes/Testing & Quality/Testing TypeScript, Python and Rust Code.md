---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, typescript, vitest, jest, python, pytest, rust, cargo]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Unit and integration testing outside .NET as of 2026-11: Vitest 4 (or Jest 30) for TypeScript with fake timers, module mocks and MSW; pytest 9 for Python tools with fixtures, parametrize and tmp_path; cargo test (and nextest) for Rust and Tauri commands; plus a combined GitHub Actions job."
use-when: ["writing tests for a TypeScript frontend, Node API, browser extension or Tauri UI", "choosing between Vitest and Jest", "testing a Python automation script or tool", "testing Rust code behind Tauri commands", "setting up CI for a repo with TypeScript, Python or Rust"]
stack: [typescript, vitest, jest, nodejs, python, pytest, rust, cargo, tauri, github-actions]
level: intermediate
verified: 2026-11-28
---

# Testing TypeScript, Python and Rust Code

> [!summary] TL;DR
> - **TypeScript:** **Vitest 4** for anything Vite-based or new (4.0 on 22 Oct 2025 made Browser Mode stable; 4.1 shipped in 2026). **Jest 30** (4 Jun 2025) is fine for existing Jest repos and React Native. Use `vi.useFakeTimers()`, `vi.mock`, and MSW for HTTP.
> - **Python:** **pytest 9** (9.0.0 on 5 Nov 2025 added subtests and native TOML config under `[tool.pytest]`; 9.1.x seen June 2026). Use fixtures, `parametrize`, `tmp_path`, `monkeypatch`.
> - **Rust:** built-in `cargo test` (unit tests in `#[cfg(test)]` modules, integration tests in `tests/`, doc tests). `cargo nextest` is a faster runner. Keep Tauri commands as thin wrappers over plain functions.
> - Same rules as .NET: deterministic time and randomness, real temp folders, fakes at the edges, regression test for every bug.
> - **Update 2026-11-28:** a fresh `npm i -D vitest msw` installed **Vitest 5.1.2** and **MSW 3.0.8** (Node 26.13.1); the examples' `vi.*` and MSW `http`/`HttpResponse` APIs still ran. Vitest 5.0 (3 Sep 2026, per third-party summaries) needs Node 22.12+ and Vite 6.4+. See [[#Vitest 5 changes (2026-11)]].

## Use this note when

- You're testing a web frontend, Node backend, browser extension, Tauri app, Python tool or Rust crate.
- You're picking a runner for a new TypeScript project.
- **Read instead:** browser E2E → [[End-to-End Web Testing with Playwright]]; Tauri E2E and `mockIPC` → [[UI Automation for Desktop and Web]]; snapshots → [[Snapshot Testing with Verify]]; property tests (fast-check, Hypothesis, proptest) → [[Property-Based Testing and Fuzzing]]; coverage and mutation → [[Mutation Testing and Code Coverage]]; language basics → [[TypeScript Essentials for Apps]], [[Python for Tools and Automation]], [[Rust for App Developers]].

## TypeScript

### Vitest or Jest?

| If… | Pick |
|---|---|
| Vite, Vue, Svelte, Tauri frontend, new project | **Vitest 4** |
| Need tests in a real browser (DOM APIs, extensions) | **Vitest Browser Mode** (stable since 4.0) or Playwright |
| Existing Jest suite that works | Stay on **Jest 30** |
| React Native | Jest (the RN default; **unverified** whether that changed) |
| Tiny Node script, no dependencies wanted | Node's built-in `node:test` |

Vitest 4 is a breaking major; read its migration guide when upgrading from 3. Jest 30 dropped Node 14, 16, 19 and 21.

### Vitest 5 changes (2026-11)

The note was written against Vitest 4; Vitest **5** is now the default install (5.1.2 installed 2026-11-28). Changes reported for 5.0 (from release summaries and third-party write-ups, **unverified** against the official migration guide at https://main.vitest.dev/guide/migration):

| Change | What to do |
|---|---|
| Needs **Node 22.12+** and **Vite 6.4+** | Bump CI `node-version` to 22/24; upgrade Vite first |
| `clearMocks` defaults to **true** (call history wiped before each test; implementations kept) | Delete manual `vi.clearAllMocks()` in `beforeEach`; tests that relied on call counts leaking between tests will now (correctly) fail |
| Un-awaited `expect(...).resolves` / `.rejects` now **fail** the test | Always `await expect(p).rejects...` (the examples here already do) |
| `vi.mock` used outside the file's top level throws | Keep `vi.mock` calls at top level |
| `toThrow("")` matches any error | Use a real pattern: `toThrow(/try again/i)` |
| `expect.poll` fails on timeout | Fine; it used to pass silently in some cases |
| Bench API rewritten: `bench` comes from the test context, not a top-level import | Update `*.bench.ts` files ([[Benchmarks and Performance Tests]]) |
| Reporter output under `.vitest/` (attachments in `.vitest/attachments/`) | Add `.vitest/` to `.gitignore`; update CI artefact paths |
| Assertion diffs use `pretty-format` instead of `loupe` | Inline snapshots of error messages may change once |

Pin the major in `package.json` (`"vitest": "^5.1.2"`) so a future 6.0 doesn't arrive through `npm i`.

### Vitest setup

Not run — check before use.
```powershell
npm i -D vitest @vitest/coverage-v8 jsdom msw
```

Not run — check before use.
```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",              // per-file override: // @vitest-environment jsdom
    include: ["src/**/*.test.ts"],
    restoreMocks: true,               // undo vi.spyOn between tests
    setupFiles: ["./test/setup.ts"],
    coverage: { provider: "v8", reporter: ["text", "html"] },
  },
});
```

`package.json` scripts:

Not run — check before use.
```json
{
  "scripts": {
    "test": "vitest",
    "test:ci": "vitest run --coverage",
    "typecheck": "tsc --noEmit"
  }
}
```

### A real test file

Not run — check before use.
```ts
// src/trial.ts
export function daysLeft(trialStart: Date, now: Date, lengthDays = 14): number {
  const ms = trialStart.getTime() + lengthDays * 86_400_000 - now.getTime();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}
```

Not run — check before use.
```ts
// src/trial.test.ts
import { describe, expect, it } from "vitest";
import { daysLeft } from "./trial";

describe("daysLeft", () => {
  const start = new Date("2026-11-01T00:00:00Z");

  it.each([
    ["same day", "2026-11-01T10:00:00Z", 14],
    ["one week in", "2026-11-08T00:00:00Z", 7],
    ["last hour", "2026-11-14T23:00:00Z", 1],
    ["expired", "2026-11-20T00:00:00Z", 0],
  ])("%s", (_name, now, expected) => {
    expect(daysLeft(start, new Date(now))).toBe(expected);
  });
});
```

### Time, timers and debounce

Not run — check before use.
```ts
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createAutoLock } from "./autoLock";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-28T10:00:00Z"));
});
afterEach(() => vi.useRealTimers());

it("locks after five idle minutes", () => {
  const lock = vi.fn();
  const auto = createAutoLock({ idleMs: 5 * 60_000, onLock: lock });
  auto.touch();
  vi.advanceTimersByTime(4 * 60_000);
  expect(lock).not.toHaveBeenCalled();
  vi.advanceTimersByTime(60_000);
  expect(lock).toHaveBeenCalledOnce();
});
```

### Mocking modules and HTTP

Prefer passing dependencies in (like .NET constructor injection). When you can't, `vi.mock`:

Not run — check before use.
```ts
import { expect, it, vi } from "vitest";

vi.mock("./storage", () => ({
  loadSettings: vi.fn(async () => ({ hotkey: "Ctrl+F9" })),
}));

import { loadSettings } from "./storage";
import { initApp } from "./app";

it("uses saved hotkey", async () => {
  const app = await initApp();
  expect(app.hotkey).toBe("Ctrl+F9");
  expect(loadSettings).toHaveBeenCalledOnce();
});
```

For `fetch`, **MSW** (Mock Service Worker) intercepts at the network level, so the code under test is unchanged:

Not run — check before use.
```ts
// test/setup.ts
import { afterAll, afterEach, beforeAll } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";

export const server = setupServer(
  http.post("https://licence.example.test/v1/validate", () => HttpResponse.json({ status: "valid" })),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));   // unknown requests fail the test
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

Not run — check before use.
```ts
import { http, HttpResponse } from "msw";
import { expect, it } from "vitest";
import { server } from "../test/setup";
import { validateLicence } from "./licence";

it("maps 503 to a retryable error", async () => {
  server.use(http.post("https://licence.example.test/v1/validate", () => new HttpResponse(null, { status: 503 })));
  await expect(validateLicence("TEST-KEY")).rejects.toThrow(/try again/i);
});
```

MSW 2.x API (`http`, `HttpResponse`) as last read (**unverified** for the current major).

### Components and the DOM

- jsdom (or happy-dom) for fast component tests: `// @vitest-environment jsdom` at the top of the file, plus Testing Library (`@testing-library/react`, `/vue`, `/svelte`) and query by role, like Playwright.
- Vitest Browser Mode runs the same tests in a real browser through Playwright or WebdriverIO providers; use it when jsdom's fake DOM isn't enough (layout, real events, extension APIs).

### Node APIs

For Hono or Fastify APIs ([[Node and TypeScript APIs with Hono and Fastify]]), call the app in-process instead of opening a port:

Not run — check before use.
```ts
import { expect, it } from "vitest";
import { app } from "./app";   // a Hono app

it("rejects activation without a key", async () => {
  const res = await app.request("/v1/activate", { method: "POST", body: JSON.stringify({}) });
  expect(res.status).toBe(400);
});
```

Fastify has `app.inject({ method, url, payload })` for the same purpose. Real database tests use Testcontainers for Node ([[Integration Tests with SQLite and Testcontainers]]).

### Jest 30 equivalents

| Vitest | Jest |
|---|---|
| `vi.fn()` | `jest.fn()` |
| `vi.mock("./x")` | `jest.mock("./x")` |
| `vi.useFakeTimers()` / `vi.advanceTimersByTime` | `jest.useFakeTimers()` / `jest.advanceTimersByTime` |
| `toMatchSnapshot()` | same |
| `vitest run` | `jest --ci` |

Jest with TypeScript needs `ts-jest` or a Babel/SWC transform; Vitest handles TS natively through Vite.

## Python

### pytest 9 setup

`pyproject.toml` (pytest 9 can read native TOML config under `[tool.pytest]`; the older `[tool.pytest.ini_options]` table still works as last read, **unverified**):

Not run — check before use.
```toml
[project]
name = "mytool"
requires-python = ">=3.12"

[dependency-groups]
dev = ["pytest>=9", "pytest-cov", "hypothesis"]

[tool.pytest]
testpaths = ["tests"]
addopts = ["-ra", "--strict-markers"]
markers = ["slow: takes more than a second"]
```

Not run — check before use.
```powershell
uv sync --group dev          # or: python -m pip install -e ".[dev]"
uv run pytest
uv run pytest -m "not slow" -x --lf     # skip slow, stop on first failure, rerun last failures
```

`uv` and `[dependency-groups]` are the modern packaging route (**unverified** your installed version supports dependency groups).

### Fixtures, parametrize, tmp_path, monkeypatch

Not run — check before use.
```python
# tests/test_renamer.py
import pytest
from mytool.renamer import plan_renames, apply_renames

@pytest.fixture
def screenshots(tmp_path):
    for name in ["Screenshot 1.png", "Screenshot 2.png", "notes.txt"]:
        (tmp_path / name).write_text("x")
    return tmp_path

@pytest.mark.parametrize("pattern, expected", [
    ("game-{n:03}.png", ["game-001.png", "game-002.png"]),
    ("{n}.png", ["1.png", "2.png"]),
])
def test_plan_only_touches_png(screenshots, pattern, expected):
    plan = plan_renames(screenshots, pattern)
    assert sorted(p.new.name for p in plan) == expected

def test_apply_refuses_to_overwrite(screenshots):
    (screenshots / "game-001.png").write_text("existing")
    plan = plan_renames(screenshots, "game-{n:03}.png")
    with pytest.raises(FileExistsError):
        apply_renames(plan)

def test_uses_config_dir_from_env(monkeypatch, tmp_path):
    monkeypatch.setenv("MYTOOL_CONFIG_DIR", str(tmp_path))
    from mytool.config import config_dir
    assert config_dir() == tmp_path
```

### Subtests (pytest 9)

pytest 9.0 added built-in subtests support: several independent checks inside one test that each report separately. The fixture is `subtests` (as in the earlier `pytest-subtests` plugin, **unverified** that the API is identical):

Not run — check before use.
```python
def test_all_presets_valid(subtests):
    from mytool.presets import PRESETS, validate
    for name, preset in PRESETS.items():
        with subtests.test(msg=name):
            assert validate(preset) == []
```

### Mocking HTTP and time

- HTTP: `respx` for httpx, `responses` for requests, or inject a client. Avoid patching deep internals.
- Time: inject a clock function, or use `freezegun` / `time-machine` (**unverified** current status).
- `unittest.mock.patch` works, but patch where the name is *used*, not where it's defined.

## Rust

### Unit, integration and doc tests

Not run — check before use.
```rust
// src/hotkey.rs
#[derive(Debug, PartialEq, Eq)]
pub struct Hotkey { pub ctrl: bool, pub shift: bool, pub key: String }

/// Parses "Ctrl+Shift+F9".
///
/// ```
/// let h = my_crate::hotkey::parse("Ctrl+F9").unwrap();
/// assert!(h.ctrl);
/// ```
pub fn parse(s: &str) -> Result<Hotkey, String> {
    let mut h = Hotkey { ctrl: false, shift: false, key: String::new() };
    for part in s.split('+').map(str::trim) {
        match part.to_ascii_lowercase().as_str() {
            "ctrl" => h.ctrl = true,
            "shift" => h.shift = true,
            "" => return Err("empty part".into()),
            other if h.key.is_empty() => h.key = other.to_ascii_uppercase(),
            _ => return Err(format!("two keys in {s}")),
        }
    }
    if h.key.is_empty() { Err("no key".into()) } else { Ok(h) }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_modifiers_case_insensitively() {
        assert_eq!(parse("ctrl+SHIFT+f9").unwrap(), Hotkey { ctrl: true, shift: true, key: "F9".into() });
    }

    #[test]
    fn rejects_two_keys() {
        assert!(parse("Ctrl+A+B").is_err());
    }

    #[test]
    fn rejects_empty_and_trailing_plus() {
        assert!(parse("").is_err());
        assert!(parse("Ctrl+").is_err());
    }
}
```

Integration tests live in `tests/*.rs` and see only the crate's public API. Doc tests in `///` comments run with `cargo test` and keep examples honest.

### Tauri commands

Keep the command a thin wrapper so the logic is a plain function:

Not run — check before use.
```rust
// src-tauri/src/profiles.rs
pub fn list_profiles_from(dir: &std::path::Path) -> std::io::Result<Vec<String>> {
    let mut names: Vec<String> = std::fs::read_dir(dir)?
        .filter_map(|e| e.ok())
        .filter(|e| e.path().extension().is_some_and(|x| x == "json"))
        .filter_map(|e| e.path().file_stem().map(|s| s.to_string_lossy().into_owned()))
        .collect();
    names.sort();
    Ok(names)
}

#[tauri::command]
pub fn list_profiles(app: tauri::AppHandle) -> Result<Vec<String>, String> {
    use tauri::Manager;
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?.join("profiles");
    list_profiles_from(&dir).map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    #[test]
    fn lists_only_json_profiles_sorted() {
        let dir = tempfile::tempdir().unwrap();           // tempfile in [dev-dependencies]
        for f in ["b.json", "a.json", "readme.txt"] {
            std::fs::write(dir.path().join(f), "{}").unwrap();
        }
        assert_eq!(super::list_profiles_from(dir.path()).unwrap(), vec!["a", "b"]);
    }
}
```

`app.path().app_config_dir()` is the Tauri v2 path API as last read (**unverified**). Tauri also has a `tauri::test` module with mock runtimes for testing commands with app state (**unverified** stability).

### Async and mocks

- Async tests: `#[tokio::test]` (needs tokio's `macros` and `rt` features).
- Mocks: prefer trait objects or generics with a hand-written fake; `mockall` exists for generated mocks (**unverified** current version).

### Running

Not run — check before use.
```powershell
cargo test                         # unit + integration + doc tests
cargo test hotkey::tests           # filter by path
cargo test -- --nocapture          # show println! output
cargo install cargo-nextest --locked
cargo nextest run                  # faster, per-test processes, better output (doc tests not included)
```

## One CI workflow for a mixed repo

Not run — check before use.
```yaml
# .github/workflows/polyglot-tests.yml
name: polyglot-tests
on: [push, pull_request]

jobs:
  ts:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7          # major versions unverified; pin to SHAs
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npx eslint .
      - run: npx vitest run --coverage

  py:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v7        # action version unverified
      - run: uv sync --group dev
      - run: uv run ruff check .
      - run: uv run pytest --cov=mytool

  rust:
    runs-on: windows-latest               # Tauri backends often use Windows-only APIs
    steps:
      - uses: actions/checkout@v7
      - uses: dtolnay/rust-toolchain@stable
        with: { components: clippy, rustfmt }
      - uses: Swatinem/rust-cache@v2
        with: { workspaces: src-tauri }
      - run: cargo fmt --all --manifest-path src-tauri/Cargo.toml -- --check
      - run: cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
      - run: cargo test --manifest-path src-tauri/Cargo.toml
```

## Versions and compatibility checked 2026-12-01

| Tool | Latest seen | Note |
|---|---|---|
| Vitest | 5.1.2 | Unchanged since 2026-11-28 |
| Jest | 30.5.2 | |
| MSW | 3.0.8 | |
| fast-check | 4.11.0 | [[Property-Based Testing and Fuzzing]] |
| TypeScript | **7.0.2** is what `npm i -D typescript` installs | typescript-eslint 8.74.0 only accepts `<6.1.0`; pin `typescript@6` if you use typed linting, or alias `typescript` to `@typescript/typescript6` and install 7 as `@typescript/native` (both ran 2026-12-01, [[Static Analysis and Nullable Reference Types]]). Vitest itself ran with TS 7 installed |
| pytest | 9.2.0 | pytest-asyncio 1.5.0 installed alongside and ran (worked example below) |
| Hypothesis | 6.170.x | |
| pytest-rerunfailures | 16.7 | Only for integration/UI suites, logged |
| syrupy | 7.0.3 | [[Snapshot Testing with Verify]] |

## Testing CLIs in each language

A CLI's contract is its arguments, stdout, stderr, exit code and the files it writes. Test the parsing and logic in-process (fast), and keep a few tests that run the real binary (catches packaging and entry-point bugs).

| Language | In-process | Real process |
|---|---|---|
| Python | Call `main(argv)` and use `capsys` for output, `tmp_path` for files ([[Snapshot Testing with Verify]] has a run example) | `subprocess.run([sys.executable, "-m", "mytool", ...], capture_output=True, text=True)` and assert `returncode` |
| TypeScript / Node | Export `run(argv, { stdout, stderr })` that returns an exit code; pass string collectors | `execa` or `node:child_process` `spawnSync(process.execPath, ["dist/cli.js", ...])` |
| Rust | Unit-test the `clap` parser with `Cli::try_parse_from([...])` | `assert_cmd::Command::cargo_bin("mytool")` with `predicates` on stdout and exit code |
| .NET | `System.CommandLine` invocation with a test console | `dotnet run --project` or the published exe in a separate test project ([[Template - .NET CLI Tool]]) |

Run the CLI test job on Windows, Linux and macOS: path separators, line endings, case sensitivity and the default encoding of the console differ, and those are the bugs users of CLIs report most.

## Zero-dependency runners

For a small script or library you don't want to add Vitest or pytest to, the built-in runners are enough: Node's `node --test` (with `node:test` and `node:assert/strict`, mocks and fake timers built in) and Python's `unittest`. Switch to Vitest or pytest when you need snapshots, MSW-style HTTP mocking, fixtures or parallelism.

## Decision guide

| Code | Runner | Notes |
|---|---|---|
| Frontend logic (Vite/Tauri) | Vitest | Mock Tauri IPC with `mockIPC` |
| Components | Vitest + Testing Library (jsdom) or Browser Mode | Query by role |
| Node API | Vitest + `app.request` / `inject` | Real DB via Testcontainers |
| Browser extension | Vitest for logic; Playwright for the options page | [[Browser Extensions Build Guide]] |
| Python script/tool | pytest | `tmp_path`, `monkeypatch`, Hypothesis |
| Rust crate / Tauri backend | `cargo test` / nextest | Thin commands, plain functions |

## Worked example

**Target: the client-side logic of an example website contact form** — field validation, the honeypot, the submit call, and debounced validation while typing. The browser E2E side of the same form is in [[End-to-End Web Testing with Playwright]]; this is the fast layer underneath, which should catch most bugs in milliseconds.

**Step 1 — keep the logic out of the component.** `validateContact`, `submitContact` and `debounce` are plain functions in `src/contact.ts`. The Astro/React component only wires them to inputs. That makes every rule testable without a DOM.

**Step 2 — the code.**

Ran with Node 26.13.1, Vitest 5.1.2 and MSW 3.0.8 on 2026-11-28 (tests passed: 9 of 9).
```ts
// src/contact.ts — the website contact form's client-side logic
export type ContactInput = { name: string; email: string; message: string; website?: string };
export type FieldErrors = Partial<Record<keyof ContactInput, string>>;

export function validateContact(input: ContactInput): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name.trim()) errors.name = "Enter your name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.email = "Enter a valid email address";
  if (input.message.trim().length < 10) errors.message = "Message must be at least 10 characters";
  return errors;
}

export async function submitContact(input: ContactInput, endpoint = "https://site.example.test/api/contact"): Promise<"sent" | "bot" | "rate-limited"> {
  if (input.website) return "bot";                       // honeypot filled: pretend success, send nothing
  const res = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
  if (res.status === 429) return "rate-limited";
  if (!res.ok) throw new Error(`Couldn't send (HTTP ${res.status}). Please try again.`);
  return "sent";
}

export function debounce<T extends unknown[]>(fn: (...a: T) => void, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: T) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}
```

**Step 3 — the tests:** a table for validation, MSW for the network (unknown requests are errors), fake timers for the debounce.

Ran with Node 26.13.1, Vitest 5.1.2 and MSW 3.0.8 on 2026-11-28 (tests passed: 9 of 9).
```ts
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { debounce, submitContact, validateContact } from "./contact";

const sent: unknown[] = [];
const server = setupServer(
  http.post("https://site.example.test/api/contact", async ({ request }) => {
    sent.push(await request.json());
    return HttpResponse.json({ ok: true });
  }),
);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => { server.resetHandlers(); sent.length = 0; vi.useRealTimers(); });
afterAll(() => server.close());

const good = { name: "Test Visitor", email: "visitor@example.test", message: "Does it run on Windows 11 Home?" };

describe("validateContact", () => {
  it.each([
    ["empty name", { ...good, name: "  " }, "name"],
    ["bad email", { ...good, email: "not-an-email" }, "email"],
    ["short message", { ...good, message: "hi" }, "message"],
  ])("%s", (_label, input, field) => {
    expect(Object.keys(validateContact(input))).toEqual([field]);
  });

  it("accepts a good message", () => expect(validateContact(good)).toEqual({}));
});

describe("submitContact", () => {
  it("posts the form", async () => {
    await expect(submitContact(good)).resolves.toBe("sent");
    expect(sent).toEqual([good]);
  });

  it("drops bots silently", async () => {
    await expect(submitContact({ ...good, website: "http://spam.example" })).resolves.toBe("bot");
    expect(sent).toEqual([]);
  });

  it("maps 429 to rate-limited", async () => {
    server.use(http.post("https://site.example.test/api/contact", () => new HttpResponse(null, { status: 429 })));
    await expect(submitContact(good)).resolves.toBe("rate-limited");
  });

  it("maps 500 to a retryable error", async () => {
    server.use(http.post("https://site.example.test/api/contact", () => new HttpResponse(null, { status: 500 })));
    await expect(submitContact(good)).rejects.toThrow(/try again/i);
  });
});

describe("debounce", () => {
  it("validates once after typing stops", () => {
    vi.useFakeTimers();
    const spy = vi.fn();
    const onType = debounce(spy, 300);
    onType("v"); onType("vi"); onType("vis");
    vi.advanceTimersByTime(299);
    expect(spy).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(spy).toHaveBeenCalledExactlyOnceWith("vis");
  });
});
```

`package.json` was just `{ "type": "module", "scripts": { "test": "vitest run" } }` plus `npm i -D vitest msw`; no config file was needed because Vitest finds `*.test.ts` and handles TypeScript itself.

**Step 4 — what the run confirmed:** the MSW 2-style API in this note (`setupServer` from `msw/node`, `http.post`, `HttpResponse.json`, `new HttpResponse(null, { status })`) works unchanged on **MSW 3.0.8**; `toHaveBeenCalledExactlyOnceWith` exists in Vitest 5; the whole file ran in about 0.4 s.

**Step 5 — the same contract on the server.** The server must repeat every validation rule (clients can be bypassed). Share `validateContact` between the browser bundle and the API handler if both are TypeScript, and add one server test that posts an invalid body and expects `400` — via `app.request` for Hono, as shown above.

**Step 6 — CI.** The `ts` job in the polyglot workflow runs it; bump `node-version` to 24 for Vitest 5.

### Second worked example: a discord.py command tested without Discord (ran 2026-12-01)

**Target:** a `/remind` slash command for a Python bot: parse "2h" / "1d12h", reject nonsense with a helpful private reply, store the reminder, and confirm with a Discord timestamp. The command logic takes its dependencies (store, clock, a `send` callable) as arguments, so tests need neither `discord.py` nor a network. The thin discord.py adapter (not shown) maps `interaction.response.send_message(content, ephemeral=...)` onto `Responder.send`.

Ran on 2026-12-01 on Windows with Python 3.15.0, pytest 9.2.0 and pytest-asyncio 1.5.0 (`asyncio_mode = auto`): 11 tests passed in 0.04 s.

```python
# remind.py — /remind command logic for a discord.py bot, kept free of discord imports
from __future__ import annotations
import re
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Callable, Protocol

MAX_DELAY = timedelta(days=30)

def parse_delay(text: str) -> timedelta:
    """'90m', '2h', '1d12h' -> timedelta. Raises ValueError with a user-facing message."""
    parts = re.fullmatch(r"(?:(\d+)d)?(?:(\d+)h)?(?:(\d+)m)?", text.strip().lower())
    if not parts or not any(parts.groups()):
        raise ValueError("Use a time like 30m, 2h or 1d12h.")
    d, h, m = (int(g or 0) for g in parts.groups())
    delay = timedelta(days=d, hours=h, minutes=m)
    if delay < timedelta(minutes=1):
        raise ValueError("Reminders must be at least 1 minute away.")
    if delay > MAX_DELAY:
        raise ValueError("Reminders can be at most 30 days away.")
    return delay

class Responder(Protocol):
    async def send(self, content: str, *, ephemeral: bool) -> None: ...

class ReminderStore(Protocol):
    async def add(self, user_id: int, due: datetime, text: str) -> int: ...

@dataclass
class RemindCommand:
    store: ReminderStore
    now: Callable[[], datetime]          # injected clock, timezone-aware

    async def run(self, user_id: int, when: str, text: str, reply: Responder) -> None:
        try:
            delay = parse_delay(when)
        except ValueError as e:
            await reply.send(str(e), ephemeral=True)
            return
        text = text.strip()[:200] or "(no text)"
        due = self.now() + delay
        rid = await self.store.add(user_id, due, text)
        await reply.send(f"Reminder #{rid} set for <t:{int(due.timestamp())}:f>.", ephemeral=True)
```

```ini
# pytest.ini
[pytest]
pythonpath = .
asyncio_mode = auto
```

```python
# tests/test_remind.py
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock
import pytest
from remind import RemindCommand, parse_delay

NOW = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)

@pytest.mark.parametrize("text, expected", [
    ("30m", timedelta(minutes=30)),
    ("2h", timedelta(hours=2)),
    ("1d12h", timedelta(days=1, hours=12)),
    (" 1H30M ", timedelta(hours=1, minutes=30)),
])
def test_parse_delay_accepts(text, expected):
    assert parse_delay(text) == expected

@pytest.mark.parametrize("text, message", [
    ("", "Use a time like"),
    ("soon", "Use a time like"),
    ("0m", "at least 1 minute"),
    ("31d", "at most 30 days"),
])
def test_parse_delay_rejects_with_a_helpful_message(text, message):
    with pytest.raises(ValueError, match=message):
        parse_delay(text)

@pytest.fixture
def store():
    s = AsyncMock()
    s.add.return_value = 7
    return s

async def test_valid_reminder_is_stored_and_confirmed_privately(store):
    reply = AsyncMock()
    cmd = RemindCommand(store=store, now=lambda: NOW)
    await cmd.run(user_id=1, when="2h", text="stretch", reply=reply)
    store.add.assert_awaited_once_with(1, NOW + timedelta(hours=2), "stretch")
    reply.send.assert_awaited_once()
    content = reply.send.await_args.args[0]
    assert content.startswith("Reminder #7 set for <t:")
    assert reply.send.await_args.kwargs == {"ephemeral": True}

async def test_bad_time_is_explained_and_nothing_is_stored(store):
    reply = AsyncMock()
    await RemindCommand(store=store, now=lambda: NOW).run(1, "tomorrow", "x", reply)
    store.add.assert_not_awaited()
    reply.send.assert_awaited_once_with("Use a time like 30m, 2h or 1d12h.", ephemeral=True)

async def test_long_text_is_truncated_to_200_chars(store):
    await RemindCommand(store=store, now=lambda: NOW).run(1, "1h", "a" * 500, AsyncMock())
    assert len(store.add.await_args.args[2]) == 200
```

Notes: `AsyncMock` is fine here because the store and responder are boundaries; the reminder store itself gets an integration test against SQLite ([[Integration Tests with SQLite and Testcontainers]] has a Discord-bot SQLite example). Use `assert_awaited_*`, not `assert_called_*`, on async mocks: a coroutine that was called but never awaited is exactly the bug you want to catch. The TypeScript twin of this example (discord.js, Vitest) is in [[Solo Developer Testing Strategy]].

## Pitfalls

- **Real timers in tests.** Slow and flaky. Fix: `vi.useFakeTimers`, injected clocks.
- **Unhandled network calls.** Tests depend on the internet. Fix: MSW `onUnhandledRequest: "error"`.
- **`vi.mock` everywhere.** Brittle coupling. Fix: inject dependencies; mock only edges.
- **pytest patching the wrong name.** Patch has no effect. Fix: patch where it's imported.
- **Logic inside `#[tauri::command]`.** Untestable without the runtime. Fix: plain functions.
- **Forgetting doc tests with nextest.** Fix: also run `cargo test --doc`.
- **Writing to the real home/config folder.** Pollutes your machine. Fix: `tmp_path`, `tempfile`, env overrides.

- **`npm i -D typescript` pulling TypeScript 7 into a typed-lint repo.** Install fails with ERESOLVE. Fix: pin `typescript@6` until typescript-eslint supports 7.
- **`assert_called_once` on an `AsyncMock`.** Passes even if the coroutine was never awaited. Fix: `assert_awaited_once_with`.
- **Async tests silently skipped.** Without pytest-asyncio (or `asyncio_mode = auto`), `async def` tests may not run as intended. Fix: set the mode in config and check the passed count matches the number of tests.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Importing `discord`/`discord.js` into the logic under test and mocking half the library | Pure logic module + thin adapter |
| `time.sleep` / `setTimeout` waits in tests | Injected clocks, fake timers |
| `vi.mock` of a module the test then also imports for real values | Mock at the boundary only; prefer dependency injection |
| Tests that print instead of assert | Every test ends with an assertion on an outcome |
| Using `datetime.now()` without a timezone | Timezone-aware clocks, injected |

## Checklist

- [ ] TypeScript: Vitest (or Jest) + `tsc --noEmit` + ESLint in CI
- [ ] Fake timers and MSW set up in the test setup file
- [ ] Python: pytest config in `pyproject.toml`, ruff in CI
- [ ] Rust: unit tests next to code, integration tests in `tests/`, clippy `-D warnings`
- [ ] No test touches the real network, home folder or registry

- [ ] CLI tools: in-process tests plus a few real-process tests, on a Windows/Linux/macOS matrix
- [ ] Async Python tests run under pytest-asyncio with `assert_awaited_*` on async mocks
- [ ] TypeScript version compatible with the lint toolchain's peer range

### What great looks like

- `npm test` / `pytest` / `cargo test` runs everything a contributor needs in under a minute, with no network.
- Bot, CLI and app logic is importable without the platform SDK.
- Unhandled requests fail tests (MSW `onUnhandledRequest: "error"`, no real sockets in unit tests).
- CI runs the same commands as developers, plus the OS matrix for CLIs.

## Quick reference

| Task | Vitest | pytest | cargo |
|---|---|---|---|
| Run all | `vitest run` | `pytest` | `cargo test` |
| Watch | `vitest` | `pytest-watch` (plugin) | `cargo watch -x test` (tool) |
| Filter | `vitest run trial` | `pytest -k trial` | `cargo test trial` |
| Only failed last time | `vitest --changed` (git-based) | `pytest --lf` | — |
| Coverage | `--coverage` | `--cov` | `cargo llvm-cov` |
| Table tests | `it.each` | `@pytest.mark.parametrize` | loop or `rstest` crate |

## FAQ

**Vitest 4 or 5 for a new project?** Vitest 5 (5.1.2 is what `npm i` installed on 2026-11-28). Use Node 22.12+ and Vite 6.4+; read the migration table above if you're upgrading an existing suite.

**Is MSW 3 a breaking upgrade from MSW 2?** The common API in this note (`http`, `HttpResponse`, `setupServer`) ran unchanged on 3.0.8; other breaking changes weren't checked (**unverified**).

**Should I use jsdom or Vitest Browser Mode for components?** jsdom for fast logic-heavy components; Browser Mode (Playwright provider) when you need real layout, events or extension APIs.

**Jest or Vitest for React Native?** Jest is still the usual React Native default (**unverified** for 2026); see [[Testing Mobile Companion Apps]].

**How do I stop a test hitting the real internet?** MSW with `onUnhandledRequest: "error"` in the setup file; any unmocked request fails the test.

**Where do pytest settings go in pytest 9?** `pyproject.toml`, under the native `[tool.pytest]` table (new in 9.0); `[tool.pytest.ini_options]` is the older form.

**How do I test a Tauri command?** Keep logic in a plain function and test that with `cargo test`; mock IPC on the frontend with `mockIPC` ([[UI Automation for Desktop and Web]]).

**Does `cargo nextest` run doc tests?** No. Run `cargo test --doc` as a separate CI step.

**Can I share test patterns with my C# code?** Yes: inject clocks and clients, use real temp folders, fake only the edges — the same rules as [[Test Doubles Mocking and OS Seams]].

**How do I test a discord.py command?** Keep the logic in a plain async function or class that takes a store, a clock and a `send` callable; test it with pytest-asyncio and `AsyncMock` (worked example, ran 2026-12-01). The discord.py adapter stays tiny and is checked in a test guild.

**Which TypeScript version should a new repo use?** TypeScript 7 installs by default (7.0.2 on 2026-12-01), but typescript-eslint 8.74.0 doesn't accept it yet; pin 6.x if you use typed linting.

**How do I test a CLI's exit codes?** In-process by returning the code from `main(argv)`, plus one or two real-process tests that check `returncode` / `status` from a subprocess.

## Unverified / changes fast

- Vitest 5.0 breaking-change list (from third-party summaries and beta release notes, 2026-11-28); exact 5.0 release date (3 Sep 2026 reported).

- Vitest 4.1 details; whether a Vitest 5 has shipped (a `v5` docs subdomain was seen); Jest still default for React Native.
- pytest `[tool.pytest]` vs `[tool.pytest.ini_options]` coexistence; subtests fixture API.
- MSW, freezegun/time-machine, mockall, rstest, cargo-nextest current versions; Tauri v2 path and test APIs.
- GitHub Actions versions (`setup-uv@v6`, `rust-cache@v2`).

- Versions in "Versions and compatibility checked 2026-12-01" came from npm/PyPI installs and registry lookups that day; TypeScript 7 support in typescript-eslint is expected to change.
- Node's built-in test runner feature set (mocks, fake timers) per Node version.

## Real-world references

- [[Template - Vite React SPA]], [[Template - Next.js SaaS App]] and [[Template - TypeScript Monorepo]] — where these Vitest settings live in a real project.
- [[Template - Tauri 2 Desktop App]] — the Rust + TypeScript layout the Tauri examples assume.
- [[Cookbook - TypeScript and Node Everyday Tasks]] and [[Cookbook - Python Automation Recipes]] — the kind of code these tests cover.
- [[Errors and Fixes - TypeScript, Node and Web Builds]] — Node/ESM/test-runner errors.
- [[Coding Conventions - CSharp, TypeScript and Luau]] — test naming per language.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — TypeScript/Rust projects with large, well-organised suites.
- Vitest migration guide — https://main.vitest.dev/guide/migration
- MSW docs — https://mswjs.io/docs/

## Sources

- Local run 2026-11-28: `npm i -D vitest msw` installed Vitest 5.1.2 and MSW 3.0.8 on Node 26.13.1; worked example 9/9 passed.
- https://blog.openreplay.com/vitest-5-changes/ and https://newreleases.io/project/npm/vitest/release/5.0.0-rc.1 — Vitest 5 breaking changes (third-party/beta summaries, checked 2026-11-28)
- https://main.vitest.dev/blog/vitest-4 — Vitest 4.0, 22 Oct 2025, Browser Mode stable (checked 2026-11)
- https://voidzero.dev/posts/announcing-vitest-4 — Vitest 4 announcement
- https://www.infoq.com/news/2026/05/vitest-4-1-ai-agents/ — Vitest 4.1, Vite 8 support (checked 2026-11)
- https://main.vitest.dev/guide/migration — migration guide
- https://jestjs.io/blog/2025/06/04/jest-30 — Jest 30, 4 Jun 2025, dropped Node 14/16/19/21 (checked 2026-11)
- https://docs.pytest.org/en/9.0.x/announce/release-9.0.0.html — pytest 9.0.0, 5 Nov 2025, subtests, TOML config (checked 2026-11)
- https://docs.pytest.org/en/9.0.x/announce/release-9.0.3.html — 9.0.3, 7 Apr 2026
- https://github.com/pytest-dev/pytest/releases — 9.1.x in June 2026
- https://doc.rust-lang.org/book/ch11-00-testing.html — Rust testing chapter (from memory, not re-fetched 2026-11)
- https://v2.tauri.app/develop/tests/ — Tauri testing overview (from memory)

- discord.py-style command example — run locally with Python 3.15.0, pytest 9.2.0, pytest-asyncio 1.5.0, 2026-12-01
- https://registry.npmjs.org (vitest 5.1.2, jest 30.5.2, msw 3.0.8, fast-check 4.11.0, typescript-eslint 8.74.0 peer range) and https://pypi.org (pytest 9.2.0, hypothesis 6.170.27, pytest-rerunfailures 16.7) — checked 2026-12-01
- https://docs.python.org/3/library/unittest.mock.html#unittest.mock.AsyncMock — `assert_awaited_*` (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[End-to-End Web Testing with Playwright]] · [[UI Automation for Desktop and Web]]
- [[Property-Based Testing and Fuzzing]] · [[Mutation Testing and Code Coverage]] · [[Snapshot Testing with Verify]]
- [[TypeScript Essentials for Apps]] · [[Python for Tools and Automation]] · [[Rust for App Developers]]
- [[Node and TypeScript APIs with Hono and Fastify]] · [[Browser Extensions Build Guide]]

- [[Discord Bots Build Guide]] · [[CLI Tools Build Guide]] · [[Test Runners per Language Compared]] · [[Cookbook - TypeScript and Node Everyday Tasks]]
