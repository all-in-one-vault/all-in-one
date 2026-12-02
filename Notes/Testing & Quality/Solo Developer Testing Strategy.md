---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, strategy]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How one developer decides what to test across .NET desktop apps, web apps, Tauri and Roblox games: rank code by cost and silence of failure, pick the test shape, lay out the solution, wire CI and keep flaky tests out."
use-when: ["starting a new app and deciding what tests it needs", "deciding whether a test is worth writing", "setting up the test projects and CI for a solo repo", "a test suite has become slow or flaky", "an AI assistant is about to write tests and needs the house rules"]
stack: [csharp, dotnet, xunit, typescript, rust, luau, github-actions]
level: intermediate
verified: 2026-11-27
---

# Solo Developer Testing Strategy

> [!summary] TL;DR
> - Rank every area of code by **cost if it breaks × how silent the failure is**. Automate tests for expensive, silent failures (save formats, licence checks, migrations, parsers). Leave cheap, loud failures (layout, colours) to manual QA.
> - Shape: static analysis at the base, most automated tests at unit and integration level, **3–10 UI smoke tests**, then a manual pass and a beta every release.
> - Keep logic in a plain `net10.0` core library (no WPF/WinUI references) so tests are fast and run anywhere.
> - **Every bug fix gets a regression test** at the lowest layer that reproduces it. This single rule grows the right suite over time.
> - Default tools as of 2026-11: xUnit v3 (4.0.0; `xunit.v3` 4.0.3 is the build-checked pin) on Microsoft.Testing.Platform, Shouldly or AwesomeAssertions, NSubstitute, Verify, CsCheck, Playwright for web, Vitest for TypeScript, `cargo test` for Rust, Jest-Lua for Roblox.
> - Flaky tests are fixed or deleted within a week. Retries are allowed only for integration and UI tests, and every retry is logged.

## Use this note when

- You are starting a project and want to know which tests to write first.
- You are about to ask an AI assistant to write tests and need to tell it the rules (see the "House rules for AI-written tests" section).
- Your suite is slow, flaky or not catching the bugs users find.
- **Read instead:** the framework setup in [[Unit Testing in .NET]], the CI matrix and Sentry in [[Desktop Testing Crash Reporting and CI]], release steps in [[Desktop App Release Checklist]], and the language-specific runners in [[Testing TypeScript, Python and Rust Code]].

If you're one person with several products — for example a WPF/WinUI 3 tray tool, a Discord bot, a recipe web app, a habit-tracker mobile app, a Tauri app and a Roblox simulator — you can't test everything, so the job is to **spend test effort where a bug costs the most**. The other notes in [[Testing & Quality MOC]] cover each technique in depth.

## What to test first: rank by cost of failure

Ask two questions about each area of code:
1. **If this breaks, what does it cost?** Lost data, lost money, a security hole, a refund or a bad review.
2. **Would I notice it breaking?** A crash on launch is loud. A settings migration that quietly resets a hotkey is silent.

Write automated tests for code that is **expensive and silent**. Leave cheap, loud failures to manual QA.

| Area | Cost if broken | Silent? | Test with |
|---|---|---|---|
| Encryption, KDF, file format (2FA authenticator, file encryptor) | Catastrophic | Yes | Unit + property-based round trips + fuzzing ([[Property-Based Testing and Fuzzing]]) |
| Licence check, purchase activation, trial expiry | Revenue and support load | Often | Unit tests with a fake clock ([[Test Doubles Mocking and OS Seams]]) |
| Settings load/save and migrations between versions | Users lose their setup | Yes | Snapshot tests ([[Snapshot Testing with Verify]]) + integration tests ([[Integration Tests with SQLite and Testcontainers]]) |
| Import/export parsers (CSV, JSON, other apps' formats) | Data loss, crashes on bad files | Yes | Property tests + fuzzing |
| View model logic: enable/disable, validation, commands | Confusing UI | Partly | Unit tests ([[Testing MVVM View Models]]) |
| Process detection, hotkeys, overlays, hardware polling | Feature "does nothing" | Yes | Fakes for unit tests, plus a short manual check on real hardware |
| System settings your app changes (volume, default audio device, power plan, display colour) | Setting stuck after exit | Yes, until the user notices | Fake device wrapper in unit tests + a manual "restore on exit/crash" check per release |
| XAML layout, colours, animations | Looks wrong | No, it's visible | Manual QA and screenshots ([[Beta Testing and Manual QA]]) |
| Updater, installer, first run | Users stuck on an old version | Yes | Automated smoke test + manual install check per release |
| Accessibility | Some users locked out | Yes, for you | Automated scan + a Narrator pass ([[Accessibility Testing for Windows Apps]]) |
| Web app sign-up, checkout, auth | Lost customers, security | Often | A few Playwright E2E flows ([[End-to-End Web Testing with Playwright]]) |
| Roblox DataStore saves, purchases (ProcessReceipt), remotes | Lost progress, paid-and-got-nothing, exploits | Yes | Jest-Lua unit tests on pure modules + Studio play tests ([[Testing Roblox Games]]) |
| AI features (prompts, tool calls) | Wrong or unsafe answers | Yes | An eval set, not unit tests ([[Evaluating AI Features - Evals and Golden Sets]]) |

### A quick scoring trick

Give each area a 1–3 score for **cost** and 1–3 for **silence**, multiply, and sort. Anything scoring 6 or 9 gets automated tests before the first sale. Anything at 1–2 gets a checklist line in manual QA and nothing else. This takes ten minutes and stops you writing tests for the settings window while the save format has none.

## Pyramid, trophy or something else?

- **Test pyramid** (Mike Cohn, later expanded by Martin Fowler): many fast unit tests at the bottom, fewer integration tests, very few end-to-end UI tests at the top.
- **Testing trophy** (Kent C. Dodds): adds **static analysis** as the base and puts **integration tests** in the widest band. The argument is that tests higher up give more confidence per test but cost more to write, run and maintain.
- Fowler later wrote about a **testing diamond** that also gives integration tests more weight.

Neither shape is universally right. A rough rule from the sources: if most of your bugs live in isolated logic, lean pyramid. If most live where components meet, lean trophy.

For a Windows desktop app the practical shape looks like this:

Not run — check before use.
```
          ▲  Manual exploratory pass + beta testers (every release)
         ▲▲  3–10 UI smoke tests (FlaUI / Playwright) — launch, main flow, settings
       ▲▲▲▲  Integration: real SQLite file, real temp folder, real named pipe, real HTTP to a test server
   ▲▲▲▲▲▲▲▲  Unit: view models, parsers, crypto wrappers, licence rules, migrations
████████████ Static: nullable reference types, Roslyn analyzers, clippy, ESLint, tsc --strict, Luau strict
```

The static base is the cheapest layer. It catches null bugs and async mistakes for free on every build. See [[Static Analysis and Nullable Reference Types]].

### Shape per product type

| Product | Lean towards | Why |
|---|---|---|
| WPF/WinUI utility | Pyramid | Most logic is view models, parsers and rules that unit-test well |
| Web app / SaaS (TypeScript, ASP.NET Core) | Trophy | Bugs live in the API, database and auth glue. Integration tests against a real database plus a few Playwright flows give the most confidence |
| Tauri app | Pyramid on each side | `cargo test` for Rust commands, Vitest for the frontend with IPC mocked, one or two real E2E flows |
| Roblox game | Diamond | Pure Luau modules unit-test well, but most bugs are server/client timing and data. Studio play tests matter more than in other stacks |
| AI feature | Evals | Output isn't deterministic. Score against a golden set instead of asserting exact strings |

## Structure the solution so testing is cheap

Most of the cost of testing desktop apps comes from logic that is tangled up with UI and OS calls. Split it out:

Not run — check before use.
```
MyApp.sln (or MyApp.slnx)
├─ global.json                ← SDK pin + "test": { "runner": "Microsoft.Testing.Platform" }
├─ Directory.Build.props      ← nullable, analyzers, warnings-as-errors in CI
├─ Directory.Packages.props   ← every package version in one place
├─ src/
│  ├─ MyApp.Core/            net10.0          ← logic, view models, interfaces. No WPF/WinUI refs
│  ├─ MyApp.Platform.Windows/ net10.0-windows  ← registry, hotkeys, P/Invoke, DPAPI behind interfaces
│  └─ MyApp.Wpf/             net10.0-windows  ← XAML, App.xaml.cs, DI composition only
├─ tests/
│  ├─ MyApp.Core.Tests/        ← fast, runs anywhere, every build
│  ├─ MyApp.Integration.Tests/ ← real files/SQLite, every build, a few seconds
│  └─ MyApp.UiTests/           ← FlaUI, separate CI job, can be marked explicit
├─ bench/MyApp.Benchmarks/     ← BenchmarkDotNet, run by hand
├─ fuzz/                       ← SharpFuzz targets + corpus
└─ qa/                         ← one Markdown QA log per release
```

Why `MyApp.Core` targets plain `net10.0`: tests start faster, they can run on a Linux CI runner, and the compiler stops you from accidentally reaching for `Dispatcher` or `MessageBox` inside a view model.

For Tauri apps the same idea applies. Keep Rust logic in a library crate or module that doesn't need a window, and keep frontend logic in plain TypeScript modules that can be tested without the Tauri runtime. For Roblox, keep game rules in ModuleScripts that take their dependencies as arguments, so Jest-Lua can test them without a live server ([[Testing Roblox Games]]).

## How much is enough?

- **Coverage is a flashlight, not a target.** Run it now and then to find untested *risky* code, not to reach a number. A 60% total can be fine if the save-format and licensing code is close to 100%. See [[Mutation Testing and Code Coverage]] for a better signal than line coverage.
- **Every bug fix gets a regression test** at the lowest layer that can reproduce it. This one rule builds the right suite over time, because it adds tests exactly where real bugs happened. See [[Bug Triage Repro and Crash Dumps]].
- **Test before refactoring.** If you're scared to change a file, add [[Snapshot Testing with Verify|characterisation tests]] first. See also [[Refactoring Legacy Code Safely]].
- **Stop when the next test wouldn't change a decision.** Testing a getter, a DI registration or a XAML binding path by hand rarely pays back.
- **Budget:** as a rough personal rule (not from a source), aim for test code to take about 20–30% of the time spent on a feature. Raise it for security code, lower it for UI polish.

Coverage commands. Which one you use depends on the runner mode:

Not run — check before use.
```powershell
# VSTest mode (older projects): coverlet collector
dotnet test --collect:"XPlat Code Coverage"

# Microsoft.Testing.Platform mode (.NET 10 default for new xUnit v3 / MSTest 4 projects)
dotnet add tests/MyApp.Core.Tests package Microsoft.Testing.Extensions.CodeCoverage
dotnet test --coverage --coverage-output-format cobertura

# HTML report for either (dotnet tool install -g dotnet-reportgenerator-globaltool)
reportgenerator -reports:"**/*.cobertura.xml" -targetdir:"coverage" -reporttypes:Html
```

The xUnit docs confirm the `--coverage --coverage-output-format cobertura` form with `Microsoft.Testing.Extensions.CodeCoverage`. `coverlet.collector` only works in VSTest mode. For MTP, coverlet ships a separate `coverlet.MTP` package. Details are in [[Mutation Testing and Code Coverage]].

## Rules that keep a solo suite healthy

1. **Fast by default.** The unit project should run in seconds. Anything slow goes in a separate project or uses a trait such as `[Trait("Category", "Slow")]`.
2. **No flaky tests.** A test that fails at random gets fixed or deleted within a week. Flaky tests teach you to ignore red builds. See the next section.
3. **No real secrets, accounts or user data in tests.** Generate test data and keys in the test. This matters most for apps that store secrets or personal data. Use placeholders like `YOUR_API_KEY` in fixtures.
4. **Deterministic time and randomness.** Inject `TimeProvider` and seeded random generators.
5. **One assertion idea per test** and names that read as sentences: `Streak_resets_after_a_missed_day`.
6. **Tests run in CI on every push.** The full pipeline is in [[Desktop Testing Crash Reporting and CI]]. A minimal test-focused workflow is below.
7. **Tests are isolated.** Each test makes its own temp folder, database and app process. Nothing depends on test order.
8. **The test must fail first.** For bug fixes, commit the failing test, watch it fail, then fix.

## Flaky tests: prevent, detect, quarantine

A flaky test passes and fails on the same code. For a solo dev it is worse than no test, because it trains you to click "re-run" without reading.

### Common causes and the fix

| Cause | Typical symptom | Fix |
|---|---|---|
| Real time (`DateTime.Now`, `Task.Delay`) | Fails near midnight, on slow CI, or across DST | Inject `TimeProvider`, use `FakeTimeProvider` ([[Test Doubles Mocking and OS Seams]]) |
| Fixed sleeps in UI tests | Fails on a slow runner | Wait for a condition (`Retry.WhileNull` in FlaUI, auto-waiting locators in Playwright) |
| Shared state between tests | Fails only when run with others, or in a different order | Fresh fixture per test; no static mutable state; per-test `IMessenger` |
| Parallel tests touching the same file, port or registry key | Random "file in use" or "address in use" | Unique temp folder and port per test. xUnit v3 4.0 parallelises test cases fully, so opt out where needed with `[assembly: Parallelization(...)]` |
| Unseeded randomness | Fails 1 run in 50 | Seed it and print the seed on failure |
| Real network / third-party APIs | Fails when the service is slow | Fake server in-process (WireMock.Net, ASP.NET Core minimal API) |
| Culture and locale | Fails on a de-DE machine | Set `CultureInfo` explicitly in tests that format numbers; add a de-DE test |
| Async not awaited | Assertion runs before the work finishes | `async Task` tests, never `async void`; analyzers catch most of these |

### Process

1. **Detect.** When CI goes red and a re-run goes green, that's a flake. Log it in `qa/flaky.md` with the test name, date and error.
2. **Quarantine.** Move it out of the gating run the same day: `[Trait("Category", "Quarantine")]` and filter it out (`--filter "Category!=Quarantine"` in VSTest mode; in MTP mode with xUnit v3 use `--filter-not-trait "Category=Quarantine"`, flag name **unverified**, check `dotnet test --help`).
3. **Fix or delete within a week.** If it's still quarantined after a week, delete it and write a better one.
4. **Retries only where the environment is the cause.** Microsoft.Testing.Platform has a retry extension (`Microsoft.Testing.Extensions.Retry`, flag `--retry-failed-tests 3`). Microsoft's docs describe it as meant for integration tests that depend on environment state. Use it for UI and integration projects only, never for unit tests, and keep the TRX per attempt so you can see what retried.

Not run — check before use.
```powershell
# UI / integration project only
dotnet add tests/MyApp.UiTests package Microsoft.Testing.Extensions.Retry
dotnet run --project tests/MyApp.UiTests -- --retry-failed-tests 3 --retry-failed-tests-max-tests 5
```

Equivalent knobs elsewhere: Playwright `retries` in `playwright.config.ts`, Vitest `retry`, pytest's `pytest-rerunfailures` plugin. In all of them, treat "passed on retry" as a bug report, not a pass.

## Minimal CI for tests (GitHub Actions)

The full desktop pipeline (signing, packaging, UI job on an interactive runner) is in [[Desktop Testing Crash Reporting and CI]]. This is the test-only core most repos start with.

Not run — check before use.
```yaml
# .github/workflows/tests.yml
name: tests
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  dotnet:
    runs-on: windows-latest          # net10.0-windows projects need Windows
    timeout-minutes: 20
    env:
      DOTNET_NOLOGO: true
      DOTNET_CLI_TELEMETRY_OPTOUT: true
    steps:
      - uses: actions/checkout@v7            # pin to a commit SHA for supply-chain safety
      - uses: actions/setup-dotnet@v6
        with:
          global-json-file: global.json      # SDK + MTP runner come from global.json
      - run: dotnet restore --locked-mode    # fails if packages.lock.json is out of date
      - run: dotnet build -c Release --no-restore -warnaserror
      - name: Unit + integration tests with coverage
        run: dotnet test -c Release --no-build --coverage --coverage-output-format cobertura
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: dotnet-test-results
          path: |
            **/TestResults/**
            **/*.cobertura.xml

  web:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    defaults:
      run:
        working-directory: web
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: web/package-lock.json
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npx vitest run --coverage
```

Notes on this file:
- Action major versions (`checkout@v5`, `setup-dotnet@v5`, `setup-node@v5`, `upload-artifact@v4`) are from memory and **unverified** for 2026-11. Check each action's README and pin to a full commit SHA, as [[Secure Auto-Update and Supply-Chain Safety]] recommends.
- In MTP mode, `dotnet test` in .NET 10 finds the solution in the current folder. If there are several, pass `--solution MyApp.slnx` (**unverified** flag spelling; check `dotnet test --help`).
- UI tests (FlaUI) don't belong in this job: hosted runners have no interactive desktop by default. See [[UI Automation for Desktop and Web]].

### CI shape per product type

Each pipeline has the same three tiers: **every push/PR** (fast, gating), **nightly** (slow, reported), **before release** (manual or tagged). Where the full YAML lives:

| Product | Every PR (gate, target under ~10 min) | Nightly / scheduled | Before release | Full YAML |
|---|---|---|---|---|
| Web app / SaaS | `tsc`, ESLint, Vitest, integration tests with a Postgres service container, Playwright on Chromium | All browsers + mobile project, Lighthouse CI, mutation on risky files | Staging smoke, k6 load smoke | [[End-to-End Web Testing with Playwright]], [[Load and Soak Testing for Backends]] |
| Windows desktop | Build `-warnaserror`, unit + integration on `windows-latest` | FlaUI UI job on a self-hosted interactive runner, Stryker | Clean-VM install, signed package, manual QA | [[Desktop Testing Crash Reporting and CI]], [[UI Automation for Desktop and Web]] |
| Discord bot | Typecheck/lint, unit tests, integration against a real DB, new-suppressions check | Dependency audit, soak of the worker in staging | Deploy to the beta bot, test-guild pass | [[Testing TypeScript, Python and Rust Code]] |
| Mobile app | Unit + widget/component tests | Maestro on an Android emulator (Linux + KVM); iOS simulator on macOS weekly | Real devices, store pre-launch report | [[Testing Mobile Companion Apps]] |
| Roblox game | Selene, StyLua, Lune tests | Jest-Lua via Open Cloud (if set up) | Studio Jest-Lua run, multi-client playtest in a test place | [[Testing Roblox Games]] |
| Godot / Unity game | Engine-free rules tests; Godot headless GUT/gdUnit4 | Unity play-mode tests via GameCI | Playtest build on target hardware | [[Testing in Game Engines]] |
| CLI tool | Unit + real-process tests on a Windows/Linux/macOS matrix | — | Install from the package registry in a clean container | [[Testing TypeScript, Python and Rust Code]] |
| Browser extension | Vitest, manifest-permissions test, Playwright in bundled Chromium, `web-ext lint` | Firefox WebdriverIO suite | Load unpacked in Chrome and Firefox by hand | [[Browser Extension End-to-End Testing]] |

### Finding flaky tests on purpose

Don't wait for flakes to appear in CI. Before merging a new slow test, run it many times:

Not run — check before use.
```powershell
npx playwright test e2e/checkout.spec.ts --repeat-each=30 --workers=4      # Playwright
npx vitest run src/search.test.ts --retry=0 --sequence.shuffle              # Vitest: random order exposes shared state
pytest tests/test_sync.py --count=30 -p no:randomly                         # needs pytest-repeat (unverified flag combo)
for ($i = 0; $i -lt 30; $i++) { dotnet test --filter-not-trait "Category=UI" | Select-String "failed:" }   # .NET loop
```

A test that fails once in 30 local runs will fail roughly weekly in CI. Fix it before merge, using the causes table above.

## House rules for AI-written tests

When an AI assistant writes tests in these repos, give it these rules (paste them into the prompt or the project's `CLAUDE.md`). See also [[AI Coding Assistant Workflow]].

Not run — check before use.
```text
Testing rules for this repo:
- Framework: xUnit v3 (4.x) on Microsoft.Testing.Platform. Assertions: Shouldly. Mocks: NSubstitute.
  Never add FluentAssertions 8+ (commercial licence) or Moq.
- Test names are sentences with underscores: Locks_after_five_idle_minutes.
- Use FakeTimeProvider for time, seeded randomness, fresh temp folders. No Thread.Sleep, no DateTime.Now.
- Prefer hand-written fakes for our own interfaces; NSubstitute only at boundaries.
- One behaviour per test. Arrange / Act / Assert separated by blank lines.
- Never put real secrets, licence keys or personal data in tests or fixtures.
- For a bug fix, write the failing test first and show me it fails.
- Don't test generated code (ObservableProperty), DI registrations or trivial getters.
- Don't change production code to make a test pass unless I ask; report the problem instead.
```

AI assistants tend to write many shallow tests that mirror the implementation. Review them like any other code ([[Code Review for a Solo Developer]]) and run [[Mutation Testing and Code Coverage|mutation testing]] on critical modules to see whether the tests actually catch bugs.

## Per-product emphasis

| Product | Heaviest testing | Lightest |
|---|---|---|
| Security app (2FA authenticator, file encryptor) | Crypto round trips, file format, import parsers, auto-lock timers, clipboard clearing. Also [[Secure Coding Quick Checks by Stack]] | Theming |
| Windows tray tool (audio switcher, clipboard history, focus timer) | Process detection, hotkey parsing, config profiles, restore-on-exit for system changes, low-allocation hot paths ([[Benchmarks and Performance Tests]]) | Settings window layout |
| Discord bot | Command parsing, permission checks, economy maths, rate-limit handling | Embed styling |
| Productivity tool | Data model, undo/redo, sync/merge, import/export | Animations |
| Tauri app | Rust commands (cargo test), frontend logic (Vitest), one or two E2E flows ([[UI Automation for Desktop and Web]]) | Pixel layout |
| Web app | API + database integration, auth, payments webhooks, 3–8 Playwright flows | Marketing pages |
| Roblox game | Data saving, purchase handling, server validation of remotes, economy maths | Cosmetic UI tweens |

## Test strategy per product type (what to test, with what, and what proves it)

The risk table tells you *where* to spend effort. This table tells an AI assistant *what a complete test setup looks like* for each kind of product, so it doesn't stop at "unit tests pass". Versions were checked against the npm, NuGet and PyPI registries and GitHub releases on 2026-12-01.

| Product | Must-have automated tests | Tooling (2026-12) | Manual / device checks each release | Evidence that the work is done |
|---|---|---|---|---|
| **Web app / SaaS** | API + DB integration (auth, tenant isolation, payments webhooks), 3–8 E2E flows, axe scan on key pages | Vitest 5.1.2, Playwright 1.65.1, `@axe-core/playwright` 4.14.1, MSW 3.0.8, Testcontainers | Real phone browser, slow-3G throttle, one real payment in test mode | Green CI run link, Playwright HTML report with traces for any retry, axe results with zero serious/critical |
| **Windows desktop (WPF / WinUI 3)** | View models, parsers, migrations, OS seams with fakes, 3–10 FlaUI smoke tests | xUnit v3 4.0.3 on MTP, NSubstitute 6.2.0, Verify.XunitV3 33.8.0, FlaUI 5.0.0, Axe.Windows 2.4.2 | Clean VM install, 150% DPI, high contrast, Narrator pass, restore-on-crash check | `dotnet test` summary, FlaUI screenshots on failure, installer log from a clean VM |
| **Mobile app** | Domain logic, offline queue, deep links, 3–6 Maestro flows on an emulator | Jest 30 / Vitest (Expo), `flutter test`, xUnit (MAUI), Maestro CLI 2.13.0 | One low-end Android and one iPhone, airplane-mode toggle, OS dark mode, large text | Maestro recordings or screenshots, crash-free session rate from the beta channel |
| **Discord bot** | Command logic (cooldowns, economy maths, permission checks) as pure functions, interaction handler with a fake interaction, rate-limit/backoff | Vitest 5 or pytest 9 (discord.py), discord.js 14.28.x types only in the adapter | Run in a private test guild: every slash command, every button after a restart, missing-permission paths | Test output plus a screenshot or log of each command in the test guild; no unhandled promise rejections in the log |
| **Roblox game** | DataStore save/load with a fake store and failure injection, `ProcessReceipt` decisions, remote validation with hostile input, economy maths | Jest-Lua 3.10.0, Lune 0.11.2 for pure logic, Selene, Luau `--!strict` | Studio multi-client test (2–3 players), phone emulator, a test place with real DataStores | Jest-Lua output from Studio or Open Cloud, console log with zero errors after a 10-minute playtest |
| **Godot game** | Rules, wave/loot tables, save codec and migrations, one scene-runner smoke test | GUT 9.6.1 or gdUnit4 6.2.3, Godot headless | Gamepad + keyboard, 30-minute play session, Steam Deck if targeted | `godot --headless` test exit code 0, JUnit XML in CI |
| **Unity game** | Edit-mode tests for pure C# rules, a few play-mode tests with `InputTestFixture` | Unity Test Framework (version tied to the editor), GameCI `unity-test-runner` v4.3.2 | Target-hardware frame-time check, controller, save across versions | Test result XML from batchmode, profiler capture for perf claims |
| **CLI tool** | Argument parsing, exit codes, stdout/stderr contract, file writes into a temp dir, golden-file output | pytest 9.2.0 (`capsys`, `tmp_path`), Vitest, `cargo test` + `assert_cmd`, xUnit | Run on Windows + Linux + macOS (matrix), a path with spaces and non-ASCII characters | Matrix CI green, snapshot files reviewed, `--help` output snapshot |
| **Browser extension** | Background/service-worker logic with a fake `chrome` API, content script on fixture pages, popup E2E in bundled Chromium | Vitest 5, Playwright persistent context, `web-ext lint` | Load unpacked in Chrome and Firefox, update from the previous version, permission prompt wording | Playwright report, `web-ext lint` with zero errors, screenshot of the popup |
| **Backend / licence server** | Contract tests per shipped client version, integration against real Postgres, load smoke | Testcontainers, Pact, k6 2.4.0 | Staging soak before a launch or big change | k6 summary with thresholds passed, Pact verification log |

The pattern in every row: **pure logic gets fast tests, the adapter to the platform (Discord, Roblox, the OS, the browser) gets a few slow tests, and a human or a device checks what automation can't see.**

## Make an AI agent prove its work

An AI assistant that says "done, all tests pass" has made a claim, not delivered evidence. These rules turn the claim into something checkable. Put the short version into the repo's `CLAUDE.md` / `AGENTS.md` ([[CLAUDE.md and AGENTS.md Templates per Project Type]]) and follow the loop in [[Agentic Coding Workflow - Plan, Build, Verify]].

### The verification loop

1. **Write or name the acceptance check first.** A failing test, a command whose output must change, or a checklist line. If there isn't one, the task isn't ready ([[AI Task Brief and Acceptance Criteria Templates]]).
2. **Show red.** Run the new test before the fix and paste the failure. A test that never failed proves nothing.
3. **Make the change, show green.** Paste the runner's own summary line (`Tests 5 passed (5)`, `total: 10 failed: 0`), not a paraphrase.
4. **Run the whole affected suite, not just the new test.** A fix that breaks three other tests is not done.
5. **Run the static gates.** Type check, lint, build with warnings as errors.
6. **Exercise the real thing once.** Start the app, call the endpoint, run the command in a test guild or Studio, and capture output or a screenshot. Unit tests can't see wiring mistakes.
7. **Try to break it.** Change one boundary in the fix (`<` to `<=`) and confirm a test goes red, then revert. This is a one-minute hand-made mutation test ([[Mutation Testing and Code Coverage]]).
8. **Report with evidence and gaps.** What ran, what it printed, what was not checked.

### What counts as evidence

| Strong evidence | Weak or no evidence |
|---|---|
| Runner output pasted verbatim, with counts and duration | "Tests should pass now" |
| The same test shown failing before and passing after | A new test that only ever ran green |
| CI run link with the commit SHA | "Works on my machine" with no output |
| Screenshot, trace or log from the running app | Reading the code and declaring it correct |
| A deliberate mutation turning a test red | Coverage percentage alone |
| Exit codes checked (`echo $?` / `$LASTEXITCODE`) | Output scrolled past with errors in it |
| Assertions on behaviour users see (reply text, saved file, HTTP status) | Assertions that a mock was called with whatever the code passes |

### A proof block to ask for at the end of every task

Not run — check before use.
```text
## Verification
- Acceptance check: <test name or command>
- Red before fix: <pasted failure line>
- Green after fix: <pasted summary line>  (command: <exact command>)
- Full suite: <summary line>   Static gates: <tsc / dotnet build -warnaserror / selene result>
- Ran the real app: <what was done, output or screenshot path>
- Mutation spot-check: changed <x> -> <y>, test <name> failed, reverted
- Not verified: <list, with why>
```

If any line says "not run", the task is reported as **unverified**, not done.

## What great looks like

A test setup an AI can check itself against before saying a project is ready:

- [ ] A risk table exists and every 6–9 area has automated tests that were seen failing at least once.
- [ ] Pure logic is separated from the platform adapter (UI framework, Discord client, Roblox services, browser APIs), and the logic tests need no network, no real clock and no real accounts.
- [ ] One command runs everything a contributor needs (`dotnet test`, `npm test`, `pytest`, `lune run tests`), documented in the README.
- [ ] CI runs on every push and PR, finishes in under ~10 minutes, uploads reports, and is required before merging.
- [ ] Static gates (types, lint, analyzers) fail the build on warnings.
- [ ] Every fixed bug has a regression test named after the behaviour, with the issue number in a comment.
- [ ] `qa/flaky.md` is empty or every entry is under a week old; no unlogged retries.
- [ ] A manual smoke checklist exists for what automation can't see, and the last run is recorded in `qa/`.
- [ ] Crash and error reporting is on in production builds ([[Desktop Testing Crash Reporting and CI]], [[Analytics Crash Reporting and Experiments]]).
- [ ] Test data contains no real secrets, tokens or personal data.

## Decision guide

| If… | Then… |
|---|---|
| The code handles money, secrets or user data | Unit + property tests, and review against the security checklist |
| The code talks to the OS or hardware | Put it behind an interface, unit-test the logic, contract-test the wrapper |
| The output is big and structured | Snapshot test it |
| The code parses files or network input | Property tests every build, fuzz before releases |
| The behaviour is mostly visual | Manual QA checklist line; maybe one screenshot comparison |
| A bug escaped to users | Regression test at the lowest layer, then ask why no test caught it |
| A test failed then passed on re-run | Quarantine today, fix or delete within a week |
| You're unsure whether a test is worth it | Would its failure change what you ship? If not, skip it |

## Worked example

**Target: a test plan for a small invoicing SaaS before its first paying customer.** One developer, a Next.js frontend, an ASP.NET Core API with Postgres, Stripe for subscriptions, PDF invoice generation, and email sending. Launch is in three weeks; there are currently 14 tests, all written for the date helper.

**Step 1 — the risk table (10 minutes).** Score cost 1–3 and silence 1–3, multiply, sort:

| Area | Cost | Silent | Score | Plan |
|---|---|---|---|---|
| Invoice totals, tax and rounding | 3 | 3 | 9 | Unit tests (table of cases incl. 0.005 rounding, multiple tax rates) + property test "sum of lines = total" ([[Property-Based Testing and Fuzzing]]) |
| Stripe webhooks → plan changes | 3 | 3 | 9 | Integration tests with recorded webhook payloads, signature check, idempotency on event ID |
| Tenant isolation (customer A sees B's invoices) | 3 | 3 | 9 | Integration tests through `WebApplicationFactory` for every list/detail endpoint with two tenants |
| Database migrations | 3 | 2 | 6 | Migration test from an empty DB and from a snapshot of the staging schema ([[Integration Tests with SQLite and Testcontainers]]) |
| PDF output layout | 2 | 3 | 6 | Snapshot of the generated invoice model (not pixels) ([[Snapshot Testing with Verify]]) |
| Sign-up, login, password reset | 3 | 1 | 3 | 2 Playwright flows ([[End-to-End Web Testing with Playwright]]) |
| Email sending | 2 | 2 | 4 | Fake transport in tests; one manual check on staging per release |
| Dashboard charts, marketing pages | 1 | 1 | 1 | Manual QA line only |

**Step 2 — order of work.** Static analysis first (nullable, analyzers, `tsc --strict`) because it's free; then the three 9s; then the 6s; then the two E2E flows. The date-helper tests stay — they're cheap — but nothing more goes there.

**Step 3 — the shape that results** (a trophy, as the table predicts for SaaS): ~60 unit tests (money maths, validation), ~40 integration tests (webhooks, tenant isolation, migrations, API), 2 Playwright flows, 1 snapshot per document type, a 30-minute manual smoke list.

**Step 4 — the one-line rules that keep it healthy,** pasted into the repo's `CLAUDE.md` with the AI house rules above: regression test first for every bug; tenant-isolation test required for every new endpoint (a PR checklist line, [[Code Review for a Solo Developer]]); no test may call Stripe or the real email provider.

**Step 5 — CI.** The minimal workflow above, plus a Postgres service container for the integration project and the Playwright job on `ubuntu-latest`. Total time target: under 8 minutes per PR. Anything slower gets split or moved to nightly.

**Step 6 — review after launch.** After the first month, read the bug list: if two bugs were in proration logic, proration gets property tests; if none were in the PDF, don't add more there. The suite follows the bugs.

The same ten-minute table works for any product: for a Roblox simulator the 9s are DataStore saves, `ProcessReceipt` and remote validation ([[Testing Roblox Games]]); for a CLI tool they're argument parsing and anything that writes files; for a mobile app, offline sync ([[Testing Mobile Companion Apps]]).

### Second worked example: a Discord bot's daily reward (ran 2026-12-01)

**Target:** a `/daily` command that pays 100 coins once every 24 hours. The bot uses discord.js, but the rule doesn't need it. Split the code into a pure function plus a tiny adapter, so the risky part (time maths, double payment) is tested in milliseconds and the Discord part is checked once in a test guild.

Ran on 2026-12-01 with Vitest 5.1.2 on Node 26.13.1: 5 tests passed in 186 ms. Changing `<` to `<=` in the cooldown made "pays again exactly 24h later" fail, then the change was reverted.

```ts
// src/daily.ts — pure logic, no discord.js import, so it tests in milliseconds
export interface Store {
  getLastClaim(userId: string): Promise<number | undefined>;
  setLastClaim(userId: string, at: number): Promise<void>;
  addCoins(userId: string, amount: number): Promise<number>;
}

export type Reply =
  | { kind: "claimed"; amount: number; balance: number }
  | { kind: "too_soon"; retryAtUnix: number };

const DAY_MS = 24 * 60 * 60 * 1000;

export async function claimDaily(
  store: Store,
  userId: string,
  now: () => number,
  amount = 100,
): Promise<Reply> {
  const last = await store.getLastClaim(userId);
  const t = now();
  if (last !== undefined && t - last < DAY_MS) {
    return { kind: "too_soon", retryAtUnix: Math.floor((last + DAY_MS) / 1000) };
  }
  await store.setLastClaim(userId, t);
  const balance = await store.addCoins(userId, amount);
  return { kind: "claimed", amount, balance };
}

// Thin adapter: the only code that knows about discord.js message shapes.
export function toMessage(r: Reply): { content: string; ephemeral: boolean } {
  return r.kind === "claimed"
    ? { content: `+${r.amount} coins (balance ${r.balance})`, ephemeral: false }
    : { content: `Come back <t:${r.retryAtUnix}:R>.`, ephemeral: true };
}
```

```ts
// test/daily.test.ts
import { describe, it, expect, beforeEach } from "vitest";
import { claimDaily, toMessage, type Store } from "../src/daily";

class FakeStore implements Store {
  last = new Map<string, number>();
  coins = new Map<string, number>();
  async getLastClaim(id: string) { return this.last.get(id); }
  async setLastClaim(id: string, at: number) { this.last.set(id, at); }
  async addCoins(id: string, n: number) {
    const v = (this.coins.get(id) ?? 0) + n;
    this.coins.set(id, v);
    return v;
  }
}

const H = 60 * 60 * 1000;
let store: FakeStore;
let clock: number;
const now = () => clock;

beforeEach(() => {
  store = new FakeStore();
  clock = Date.UTC(2026, 11, 1, 12, 0, 0);
});

describe("claimDaily", () => {
  it("pays on the first claim", async () => {
    const r = await claimDaily(store, "u1", now);
    expect(r).toEqual({ kind: "claimed", amount: 100, balance: 100 });
  });

  it("refuses a second claim 23h59m later and says when to retry", async () => {
    await claimDaily(store, "u1", now);
    clock += 24 * H - 60_000;
    const r = await claimDaily(store, "u1", now);
    expect(r.kind).toBe("too_soon");
    expect(store.coins.get("u1")).toBe(100);
  });

  it("pays again exactly 24h later", async () => {
    await claimDaily(store, "u1", now);
    clock += 24 * H;
    const r = await claimDaily(store, "u1", now);
    expect(r).toMatchObject({ kind: "claimed", balance: 200 });
  });

  it("keeps users independent", async () => {
    await claimDaily(store, "u1", now);
    const r = await claimDaily(store, "u2", now);
    expect(r.kind).toBe("claimed");
  });

  it("makes the cooldown reply ephemeral with a Discord relative timestamp", () => {
    const m = toMessage({ kind: "too_soon", retryAtUnix: 1_800_000_000 });
    expect(m).toEqual({ content: "Come back <t:1800000000:R>.", ephemeral: true });
  });
});
```

What the fake store does **not** cover: two `/daily` calls arriving at the same moment from two shards. In production the store must make "check and set" atomic (a SQL `UPDATE ... WHERE last_claim < ?` returning the row count, or a Redis `SET NX` with expiry). Add an integration test against the real database for that ([[Integration Tests with SQLite and Testcontainers]]), and see [[Discord Bot Architecture and Scaling]] for sharding. The manual part: run `/daily` twice in a private test guild, confirm the second reply is ephemeral and the relative timestamp renders, then restart the bot and press any persistent buttons to check they still work ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).

## Pitfalls

- **Chasing a coverage number.** You end up testing getters. Fix: coverage per risky module, plus mutation score on the critical ones.
- **UI tests for logic.** Slow and flaky. Fix: move the logic to a view model and unit-test it.
- **Mocking everything.** Tests pass but the app breaks. Fix: fakes for your own interfaces, real SQLite and temp folders for integration.
- **One giant test project.** Slow feedback. Fix: separate Core, Integration and UI projects.
- **Test data with real secrets.** A leak waiting to happen. Fix: generate in the test, placeholders in fixtures.
- **"I'll add tests later."** Later never comes for a solo dev. Fix: the regression-test rule, applied from the first bug.
- **Retrying everything in CI.** Hides real races. Fix: retries only on UI/integration projects, logged.

- **Testing through the platform SDK.** Constructing real discord.js `Client` objects, Roblox services or browser globals in unit tests makes them slow and brittle. Fix: pure function + thin adapter, as in the Discord example.
- **Fake stores that are more forgiving than the real one.** A `Map` never fails, never races and never hits a size limit. Fix: give fakes failure injection and add one integration test against the real store.
- **No test for the boundary.** Cooldowns, trial expiry and rate limits break at exactly the limit. Fix: test limit − 1, limit and limit + 1.
- **Declaring done from a partial run.** Running one test file and reporting "all green". Fix: the proof block above, with the full-suite line.

### Common AI mistakes in test strategy

| Mistake | How it shows up | Avoid it by |
|---|---|---|
| Writing tests after the code and only for the happy path | 20 tests, none for the error, empty or boundary case | Ask for a case list first (happy, empty, boundary, invalid, failure of each dependency) |
| Tests that restate the implementation | Mock returns X, assert function returns X | Assert on outcomes users see; run the one-line mutation check |
| Weakening an assertion to make it pass | `toEqual` becomes `toBeDefined`, expected value edited to match output | House rule: never change an expected value without explaining why the old one was wrong |
| Skipping or deleting failing tests | `.skip`, `[Fact(Skip=...)]`, `xit` appear in the diff | CI step that fails on new skip markers; review the diff for them ([[Code Review for a Solo Developer]]) |
| Using real time, network or accounts | Flaky tests, leaked tokens | Inject clocks and HTTP; placeholders like `YOUR_BOT_TOKEN` only |
| Claiming success without running anything | "This should work" | Require the proof block; treat missing output as unverified |
| Over-mocking the database | Tests pass, migration breaks production | One integration project against the real engine |

## Checklist

- [ ] Risk table filled in for this product (cost × silence)
- [ ] Core logic in a `net10.0` library with no UI references
- [ ] `global.json` pins the SDK and the test runner
- [ ] Unit, integration and UI tests in separate projects
- [ ] CI runs build + unit + integration on every push
- [ ] Coverage checked on the risky modules (not as a gate)
- [ ] `qa/flaky.md` exists and is empty or under a week old
- [ ] AI test-writing rules in the repo's `CLAUDE.md`

- [ ] Per-product row from "Test strategy per product type" covered (automated + manual + evidence)
- [ ] The repo's `CLAUDE.md` asks for the verification proof block on every task
- [ ] A mutation spot-check was done on the riskiest new test

## Quick reference

| Layer | .NET | TypeScript | Rust | Luau (Roblox) | Python |
|---|---|---|---|---|---|
| Static | Roslyn analyzers, nullable | `tsc --strict`, ESLint 10 | clippy | `--!strict`, Selene | mypy / pyright, ruff |
| Unit | xUnit v3 / MSTest 4 / NUnit / TUnit | Vitest 4, Jest 30 | `cargo test`, nextest | Jest-Lua | pytest 9 |
| Snapshot | Verify | Vitest snapshots | insta | Jest-Lua snapshots | syrupy (**unverified** status) |
| Property | CsCheck, FsCheck | fast-check | proptest | — | Hypothesis |
| E2E | FlaUI, Playwright .NET | Playwright | WebdriverIO for Tauri | Studio play tests | Playwright Python |
| Mutation | Stryker.NET | StrykerJS | cargo-mutants | — | mutmut |

Version update (2026-11-28): a fresh `npm i -D vitest` installs **Vitest 5.1.2** (needs Node 22.12+), so read "Vitest 4" in the table as "Vitest 4 or 5" ([[Testing TypeScript, Python and Rust Code]]).

## FAQ

**What should I test first in a new project?** Whatever scores highest on cost × silence: money, secrets, user data, migrations, parsers. Ten minutes with the risk table answers it.

**Pyramid or trophy?** Pyramid when bugs live in isolated logic (desktop utilities, libraries); trophy when they live where components meet (web apps, SaaS). Roblox games sit in between.

**What coverage should I aim for?** No overall number. High coverage and mutation score on the risky modules; trend-watching elsewhere ([[Mutation Testing and Code Coverage]]).

**How do I stop flaky tests eroding trust?** Quarantine the same day, fix or delete within a week, and allow retries only on UI/integration projects, logged.

**How do I keep slow tests out of the default run?** Separate projects and traits; in MTP mode, `dotnet test --filter-not-trait "Category=Quarantine"` works (ran 2026-11-28).

**Should an AI write my tests?** It can draft them; give it the house rules above and review for shallow, implementation-mirroring tests ([[Reviewing AI-Generated Code Checklist]]).

**How much time should testing take?** A rough rule: 20–30% of feature time, more for security and money code, less for visual polish.

**When is a test not worth writing?** When its failure wouldn't change what you ship: getters, DI registrations, generated code, XAML binding paths.

**Where do manual QA and betas fit?** On top of every release: a fixed smoke checklist, a charter on the riskiest change, and a focused beta for big changes ([[Beta Testing and Manual QA]]).

**How do I know an AI assistant really ran the tests?** Ask for the runner's summary line verbatim, the exact command, and (for bug fixes) the failing output from before the change. Cross-check against the CI run for the same commit. Missing output means unverified.

**What's the minimum test setup for a Discord bot?** Pure command logic with Vitest or pytest, a fake store with a fake clock, one integration test for the atomic "check and set" against the real database, and a manual pass in a private test guild after each deploy.

**What about CLIs?** Treat stdout, stderr and the exit code as the public API: snapshot `--help`, test every exit code, write into `tmp_path` / a temp dir, and run the matrix on Windows, Linux and macOS because path handling differs.

**Should a game have automated tests at all?** Yes for rules, economy, saves and migrations; no for "is it fun" and feel. Keep a short automated layer and a longer manual one ([[Testing in Game Engines]], [[Game Testing and QA]]).

**Is a hand-made mutation (flip `<` to `<=`) really worth it?** It takes a minute and shows whether the test pins the boundary. It's the cheapest way to catch tests that can't fail.

## Unverified / changes fast

- MTP filter flags (`--filter-not-trait`) and `--solution` spelling for .NET 10 `dotnet test` (`--filter-not-trait` confirmed through `dotnet test` on 2026-11-28; `--solution` still unverified here, documented in [[Template - .NET Solution Conventions]]).
- GitHub Actions major versions shown in the YAML.
- syrupy, cargo-mutants and mutmut current status were not re-checked on 2026-11-27.
- The 20–30% time budget is a personal rule of thumb, not from a source.

- Tool versions in "Test strategy per product type" were read from npm, NuGet, PyPI and GitHub releases on 2026-12-01; Unity Test Framework's package version was not checked (it follows the editor).
- `discord.js` 14.28.x was the latest on npm on 2026-12-01; a v15 line may change interaction types.

## Real-world references

- [[Template - .NET Solution Conventions]] — build-checked solution layout, `global.json` MTP runner and test props this strategy assumes.
- [[Definition of Done Checklists per App Type]] and [[Release Readiness Checklist - Any App]] — where tests sit in "done" and "ready to ship".
- [[Agentic Coding Workflow - Plan, Build, Verify]] — the verify step for AI-assisted work.
- [[Reviewing AI-Generated Code Checklist]] — judging AI-written tests.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — the expensive, silent failures the risk table is designed to catch.
- [[Reference Repos - Backends and APIs]] and [[Reference Repos - Windows Desktop Apps]] — real projects whose test layouts are worth copying.
- Martin Fowler, "The Practical Test Pyramid" — https://martinfowler.com/articles/practical-test-pyramid.html

## Sources

- https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications — trophy shape (checked 2026-11)
- https://kentcdodds.com/blog/write-tests — "write tests, not too many, mostly integration"
- https://web.dev/articles/ta-strategies — pyramid vs trophy vs other shapes
- https://www.smashingmagazine.com/2023/09/long-live-test-pyramid/ — case for the pyramid
- https://camoa.github.io/dev-guides/development/testing-strategy/test-pyramid-vs-trophy/ — when to lean each way
- https://learn.microsoft.com/dotnet/core/testing/unit-testing-with-dotnet-test — `global.json` `test.runner` for MTP in .NET 10; all projects must then use MTP (checked 2026-11)
- https://devblogs.microsoft.com/dotnet/dotnet-test-with-mtp/ — MTP mode in `dotnet test`, needs MTP 1.7+ (checked 2026-11)
- https://learn.microsoft.com/dotnet/core/testing/microsoft-testing-platform-retry — retry extension flags and intended use (checked 2026-11)
- https://xunit.net/docs/getting-started/v3/code-coverage-with-mtp — `--coverage --coverage-output-format cobertura` (checked 2026-11)
- https://xunit.net/releases/v3/4.0.0 — xUnit v3 4.0.0, 14 Aug 2026, full test-case parallelisation (checked 2026-11)

- https://registry.npmjs.org (vitest 5.1.2, @playwright/test 1.65.1, jest 30.5.2, @axe-core/playwright 4.14.1, msw 3.0.8, discord.js 14.28.1), https://api.nuget.org (xunit.v3 4.0.3, NSubstitute 6.2.0, Verify.XunitV3 33.8.0, FlaUI.UIA3 5.0.0, Axe.Windows 2.4.2), https://pypi.org (pytest 9.2.0) and GitHub releases (GUT v9.6.1, gdUnit4 v6.2.3, k6 v2.4.0, jest-lua v3.10.0, Lune v0.11.2, Maestro cli-2.13.0, unity-test-runner v4.3.2) — versions checked 2026-12-01
- Discord daily-reward example — run locally with Vitest 5.1.2 on Node 26.13.1, 2026-12-01

## Related

- [[Testing & Quality MOC]]
- [[Unit Testing in .NET]] · [[Test Doubles Mocking and OS Seams]] · [[Mutation Testing and Code Coverage]]
- [[Desktop Testing Crash Reporting and CI]] · [[Desktop App Release Checklist]]
- [[Testing TypeScript, Python and Rust Code]] · [[End-to-End Web Testing with Playwright]] · [[Testing Roblox Games]]
- [[Git and GitHub Workflow for a Solo Dev]] · [[AI Coding Assistant Workflow]]

- [[Discord Bots Build Guide]] · [[CLI Tools Build Guide]] · [[Browser Extensions Build Guide]] · [[Agentic Coding Workflow - Plan, Build, Verify]] · [[Test Runners per Language Compared]]
- [[Testing Discord Bots]] · [[DAST and Security Scanning of Your Own Web App]] · [[Fault Injection and Resilience Testing]] · [[Test Data - Builders, Factories, Fixtures and Seeding]] — added 2026-12-01
