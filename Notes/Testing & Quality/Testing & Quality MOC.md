---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, moc]
source: claude-chat
cssclasses: [sec-testing]
type: moc
summary: "Map of the Testing & Quality section: how one developer tests .NET desktop apps, web apps, Discord bots, CLIs, Tauri/Electron, Python/Rust tools, mobile apps, browser and VS Code extensions, backends, Unity/Godot and Roblox games, from strategy and unit tests to UI automation, fuzzing, mutation testing, crash reporting, betas and accessibility, plus how an AI agent proves its work."
use-when: ["starting to test any new app, website, bot, tool or game", "an AI assistant needs to know which testing note to read first", "choosing test tools and versions as of 2026-12", "planning a release QA pass", "deciding what evidence an AI agent must show before calling work done"]
stack: [csharp, dotnet, xunit, typescript, playwright, rust, python, luau, k6, pact, maestro, unity, godot]
level: beginner
verified: 2026-12-01
---

# Testing & Quality MOC

> [!summary] TL;DR
> - Start with [[Solo Developer Testing Strategy]]: rank code by **cost × silence of failure**, automate the expensive silent parts, keep UI tests few, regression test for every bug.
> - .NET defaults (2026-11): **xUnit v3 4.x** (`xunit.v3` 4.0.3) on **Microsoft.Testing.Platform v2**, **Shouldly** or **AwesomeAssertions** (not FluentAssertions 8+, which needs a paid licence), **NSubstitute**, **Verify**, **CsCheck**, **BenchmarkDotNet 0.15.8**, **Stryker.NET 5.1**.
> - Every note now has a **Worked example** (varied: tray utility, notes parser, website form, Roblox remote, Discord bot, Expo app, Godot game, Steam beta, SaaS), an **FAQ** and **Real-world references** into the AI Build Kit and Reference Library.
> - Web: **Playwright 1.65** for E2E, **Vitest 5** for units (5.1.2 is the current install; older projects may still be on 4). Python: **pytest 9**. Rust: **cargo test**. Roblox: **Jest-Lua** (TestEZ is legacy) + **Lune** for pure logic.
> - Desktop UI: **FlaUI**; **WinAppDriver is unmaintained** (use Appium + NovaWindows if you need WebDriver).
> - Every release: smoke checklist + exploratory charter + accessibility pass ([[Beta Testing and Manual QA]]).
> - **AI agents must prove their work** with pasted runner output, a test seen failing before the fix, a run of the real app, and a "not verified" list: see "Make an AI agent prove its work" in [[Solo Developer Testing Strategy]]. Added 2026-12-01: per-product test strategy (web, desktop, mobile, Discord bots, Roblox, Godot/Unity, CLIs, extensions) and a second worked example in every note, 10 of them actually run on 2026-12-01.
> - **Added 2026-12-01:** [[Testing Discord Bots]] (fake interactions, registration validator; discord.js and discord.py examples ran), [[DAST and Security Scanning of Your Own Web App]] (ZAP 2.17.1, authz matrix + route inventory; pytest example ran), [[Fault Injection and Resilience Testing]] (Polly 8.9 chaos, MSW, Toxiproxy; .NET and TS examples ran) and [[Test Data - Builders, Factories, Fixtures and Seeding]] (builders, Bogus/fishery/factory_boy, Respawn, seed personas; examples ran).

> - **Added 2026-12-01 (second batch):** [[Visual Regression Testing Across Web, Desktop and Games]] (Playwright `toHaveScreenshot`, Storybook + Chromatic/Argos, WPF/Flutter/Compose goldens, Godot/Unity captures), [[Unreal Engine Automation Testing]] (CQTest, Automation Spec, Functional Tests, Gauntlet, headless CI), [[Testing Tauri Apps on Desktop and Mobile]] (tauri::test mock runtime, mockIPC, capability tests, WebdriverIO on all desktop OSes, Maestro on mobile) and [[Testing Realtime, WebSockets and Multiplayer Code]] (pure reducers, seeded fake network, multi-client WebSocket tests, Toxiproxy, engine multi-client). Code in these four was not run.

## Use this note when

- You're about to build or test something and need the right note.
- **Read instead:** CI pipelines, test matrix and Sentry live in [[Desktop Testing Crash Reporting and CI]]; release-day steps in [[Desktop App Release Checklist]]; per-stack security checks in [[Secure Coding Quick Checks by Stack]]; AI output quality in [[Evaluating AI Features - Evals and Golden Sets]].

This section covers how a solo developer of Windows apps (C#/.NET 10 with WPF/WinUI 3), web apps (TypeScript), Tauri apps (Rust + TypeScript), Python tools and Roblox games (Luau) decides what to test, builds a fast and trustworthy test suite, reviews their own code, and runs betas and manual QA before selling a release.

## Baseline versions (checked 2026-11-27/28, refreshed 2026-12-01)

| Tool | Version / status | Note |
|---|---|---|
| xUnit.net v3 | 4.0.0 (14 Aug 2026), MTP v2 default, full test-case parallelisation; `xunit.v3` **4.0.3** (2026-11-09) is the build-checked pin in [[Template - .NET Solution Conventions]] | [[Unit Testing in .NET]] |
| Test project conventions | `OutputType=Exe`, keep `GenerateDocumentationFile=true` (else `EnableGenerateDocumentationFile` error with IDE0005 in build), analyzer `xUnit1051` wants `TestContext.Current.CancellationToken`; `dotnet new xunit3` needs `dotnet new install xunit.v3.templates` | [[Template - .NET Solution Conventions]] |
| MSTest | 4.x (`MSTest.Sdk` 4.4.0, adapter 4.5.x) | [[Unit Testing in .NET]] |
| NUnit | 5.0.0 (27 Sep 2026), breaking changes | [[Unit Testing in .NET]] |
| TUnit | 1.x | [[Unit Testing in .NET]] |
| `dotnet test` + MTP | `global.json` → `"test": { "runner": "Microsoft.Testing.Platform" }`; all projects must be MTP | [[Unit Testing in .NET]] |
| FluentAssertions | 8+ commercial licence (Xceed); use AwesomeAssertions 9.x (Apache 2.0, keeps the namespace) or Shouldly 4.3.0 | [[Unit Testing in .NET]] |
| NSubstitute | 5.3.0 pinned in the templates; 6.2.0 newest on NuGet (2026-12-01) | [[Test Doubles Mocking and OS Seams]] |
| Verify.XunitV3 | 33.8.0 newest (2026-12-01; 33.7.3 was newest on 2026-11-28); **33.x fails the build with `SponsorCheck error SC021`** until a sponsorship/exemption MSBuild property is set; 32.0.1 builds without it (both ran with xunit.v3 4.0.3, 2026-11-28) | [[Snapshot Testing with Verify]] |
| CommunityToolkit.Mvvm / NSubstitute / CsCheck / FsCheck.Xunit.v3 | 8.4.2 / 6.2.0 / 5.0.1 / 3.6.0 — all ran with xunit.v3 4.0.3 on 2026-11-28 | [[Testing MVVM View Models]] · [[Property-Based Testing and Fuzzing]] |
| CsCheck / FsCheck.Xunit.v3 / SharpFuzz | 5.0.1 / 3.3–3.4 / 2.3.0 | [[Property-Based Testing and Fuzzing]] |
| Testcontainers.PostgreSql | 4.16.0 | [[Integration Tests with SQLite and Testcontainers]] |
| BenchmarkDotNet | 0.15.8 stable (0.16.0 previews on NuGet 2026-12-01) | [[Benchmarks and Performance Tests]] |
| Coverage | MS CodeCoverage 18.10.0 in the docs, 18.12.0 newest on 2026-12-01 (`--coverage`), coverlet.MTP 8.0.1; coverlet.collector is VSTest-only | [[Mutation Testing and Code Coverage]] |
| Stryker.NET | 5.1.0 (10 Nov 2026), 5.2.0 newest on 2026-12-01; MTP runner preview since 4.13. StrykerJS 10.1.1, mutmut 3.9.0, cargo-mutants 27.1.0 | [[Mutation Testing and Code Coverage]] |
| Playwright | 1.65.0 (5 Nov 2026); 1.65.2 on npm 2026-12-01; `@axe-core/playwright` 4.14.1 | [[End-to-End Web Testing with Playwright]] |
| Vitest / Jest / pytest | **5.1.2** installs by default (2026-11-28; 5.0 needs Node 22.12+, bench API rewritten) — 4.x in older notes / 30 / 9.x; MSW 3.0.8 | [[Testing TypeScript, Python and Rust Code]] |
| FlaUI / WinAppDriver / Axe.Windows | FlaUI.UIA3 5.0.0 / unmaintained / 2.4.2 (NuGet, 2026-12-01) | [[UI Automation for Desktop and Web]] |
| ESLint | 10, flat config only | [[Static Analysis and Nullable Reference Types]] |
| Jest-Lua / Lune | 3.10.0 (runs only inside Roblox) / 0.11.2 (GitHub releases, 2026-12-01) | [[Testing Roblox Games]] |
| k6 / NBomber | 2.x (2.0 GA 2026-05-12, v2.4.0 latest release 2026-12-01) / 6.7.1 stable, 6.8.0 beta seen; free for personal use only | [[Load and Soak Testing for Backends]] |
| PactNet | 5.0.1, Pact spec V4, real TCP provider needed | [[Contract Testing Between App and Your Own API]] |
| Maestro / Detox / Appium | CLI 2.13.0 (2026-12-01) / 20.51.x / 3.x (Node 20.19+) | [[Testing Mobile Companion Apps]] |
| gdUnit4 / GUT / Unity Test Framework | v6.2.3, repo moved to `godot-gdunit-labs` / v9.6.1 / core package tied to the Unity 6 Editor; Godot 4.7.2-stable; GameCI unity-test-runner v4.3.2 (all 2026-12-01) | [[Testing in Game Engines]] |
| web-ext | 10.2.0 (2026-05-21); Playwright loads extensions in bundled Chromium only | [[Browser Extension End-to-End Testing]] |
| TypeScript / typescript-eslint | `npm i -D typescript` gives **7.0.2**, but typescript-eslint 8.74.0 needs `<6.1.0`: pin `typescript@6` (6.0.3 ran) for typed linting (2026-12-01) | [[Static Analysis and Nullable Reference Types]] |
| pytest / pytest-asyncio / syrupy / Hypothesis / fast-check | 9.2.0 / 1.5.0 / 7.0.3 / 6.170.x / 4.11.0 (ran or seen 2026-12-01) | [[Testing TypeScript, Python and Rust Code]] · [[Property-Based Testing and Fuzzing]] |
| .NET | 11.0.0 (STS) released; 10.0.15 newest LTS patch; this section targets `net10.0` (examples ran on SDK 10.0.404) | [[Unit Testing in .NET]] |
| Visual regression | `@playwright/test` 1.65.2, `storybook` 11.0.0, `@argos-ci/playwright` 8.0.0, `pixelmatch` 8.0.0, Verify.ImageSharp.Compare 3.1.0 (2026-12-01) | [[Visual Regression Testing Across Web, Desktop and Games]] |
| Tauri testing | `tauri` / `@tauri-apps/api` 2.13.0, `@wdio/tauri-service` 1.5.1, WebdriverIO 10.2.0, tauri-driver 2.2.0 (2026-12-01) | [[Testing Tauri Apps on Desktop and Mobile]] |
| Unreal | UE 5.8 (June 2026); CQTest docs labelled 5.9 (2026-12-01) | [[Unreal Engine Automation Testing]] |
| Realtime | `ws` 8.23.1, `socket.io` 4.8.4, Toxiproxy 2.13.0 (2026-12-01) | [[Testing Realtime, WebSockets and Multiplayer Code]] |
| Crash reporting | `@sentry/node` 11.21.0 (2026-12-01) | [[Beta Testing and Manual QA]] · [[Bug Triage Repro and Crash Dumps]] |

## Start here

1. [[Solo Developer Testing Strategy]] — what to test, test shape, per-product strategy table, CI shape per product, flaky tests, house rules for AI-written tests, and the verification loop an AI agent must follow.
2. The framework note for your stack: [[Unit Testing in .NET]], [[Testing TypeScript, Python and Rust Code]] or [[Testing Roblox Games]].
3. [[Test Doubles Mocking and OS Seams]] — how to make OS-, hardware- and network-bound code testable.
4. [[Static Analysis and Nullable Reference Types]] — the free base layer.
5. Before the first release: [[Beta Testing and Manual QA]] and [[Accessibility Testing for Windows Apps]].

## All notes

**Strategy**
- [[Solo Developer Testing Strategy]] – rank code by cost and silence of failure, pyramid vs trophy per product type, solution layout, coverage commands, flaky-test process, GitHub Actions test workflow, AI test-writing rules. Worked example: risk-scored test plan for an invoicing SaaS. **Added 2026-12-01:** strategy per product type (web, desktop, mobile, Discord bot, Roblox, Godot, Unity, CLI, extension, backend) with tools and evidence; "Make an AI agent prove its work" (verification loop, evidence table, proof block); CI shape per product; finding flakes with repeat runs; second worked example (ran): Discord `/daily` cooldown with Vitest 5.1.2 and a mutation spot-check.

**Write tests**
- [[Unit Testing in .NET]] – xUnit v3 4.0 / MSTest 4 / NUnit 5 / TUnit, MTP and `global.json`, fixtures and 4.0 parallelism, the FluentAssertions licence change and alternatives, migration notes, build-checked facts (xunit.v3 4.0.3, `--filter-not-trait`, `GenerateDocumentationFile`). Worked example (ran with earlier names): audio-switcher per-app profile rules table. **Added 2026-12-01:** NuGet versions table, .NET 11 note, `<Using Include="Xunit" />` gotcha; second worked example (ran, xunit.v3 4.0.3): Discord bot rate limiter with `FakeTimeProvider`.
- [[Test Doubles Mocking and OS Seams]] – fakes vs mocks, NSubstitute vs Moq vs FakeItEasy, seams for time, timers, files, HTTP, registry, processes, audio devices, hotkeys, sensors, DPAPI and clipboard, contract tests. Worked example (ran with earlier names, NSubstitute 6.2.0): focus-timer volume restore across devices and idle-revert timer. **Added 2026-12-01:** doubles in TS/Python/Rust/Luau/GDScript, "fake the port, not the SDK"; second worked example: TypeScript fake kept honest by a shared contract suite.
- [[Testing MVVM View Models]] – CommunityToolkit.Mvvm 8.4 view models: CanExecute, async commands, cancellation, validation, messenger, debounce with a fake clock, dispatcher fakes. Worked example (ran with earlier names, 8.4.2): debounced per-app profile switching; cancellation and partial-property validation confirmed. **Added 2026-12-01:** the same pattern in React, Flutter, Godot, Unity, Roblox and bots; second worked example (ran, React 19.3.1): debounced search hook with a stale-response guard.
- [[Snapshot Testing with Verify]] – approval tests for migrations, exports and view-model state, repo hygiene, scrubbing, CI rules, insta/Vitest/Jest-Lua equivalents, Verify 33 SC021 sponsorship check. Worked example (ran with earlier names): audio-switcher settings migration snapshots across versions. **Added 2026-12-01:** snapshot rules for AI agents, what to snapshot; second worked example (ran, pytest 9.2.0 + syrupy 7.0.3): CLI golden output.
- [[Property-Based Testing and Fuzzing]] – CsCheck/FsCheck properties (round trip, tamper, oracle, model-based), SharpFuzz + libFuzzer on Windows, fast-check, Hypothesis, proptest, CsCheck 5.0.1 API corrections. Worked example (ran): Markdown vault parser properties that found a line-ending bug. **Added 2026-12-01:** properties per product type, Unicode generators; second worked example (ran, fast-check 4.11.0): Discord message truncation that split emoji.
- [[Integration Tests with SQLite and Testcontainers]] – real SQLite, migration tests across shipped versions, files/pipes/HTTP, `WebApplicationFactory`, Testcontainers 4.x Postgres. Worked example (ran, EF Core 10.0.15): atomic SQLite index-cache migrations and `HasPendingModelChanges`. **Added 2026-12-01:** other stacks, CI service containers, concurrency races; second worked example (ran): Discord daily claim racing in SQLite (racy version paid 8-9 times).
- [[Testing TypeScript, Python and Rust Code]] – Vitest 4 vs Jest 30, fake timers and MSW, pytest 9 fixtures and subtests, cargo test and Tauri commands, polyglot CI, Vitest 5 changes. Worked example (ran, Vitest 5.1.2 + MSW 3.0.8): website contact form logic. **Added 2026-12-01:** version/compat table (TypeScript 7 vs typescript-eslint), CLI testing per language; second worked example (ran, pytest-asyncio 1.5.0): discord.py `/remind` command.
- [[Testing Roblox Games]] – testable modules, Jest-Lua specs with a fake DataStore, ProcessReceipt and remote-validation tests, Lune, Studio MCP and Open Cloud runners, playtest and exploit checklists. Worked example: rate-limited `ClaimDailyReward` remote with midnight and spam specs. **Added 2026-12-01:** agent-friendly `TEST_SUMMARY` output and evidence table, odds testing; second worked example: egg hatch odds matching the shop display.
- [[Testing in Game Engines]] – Unity Test Framework edit/play mode with `InputTestFixture`, GUT vs gdUnit4 v6 for Godot 4.5+, seeded and fixed-step deterministic tests, headless runs, GameCI and Godot CI YAML. Worked example: Godot survivors-style wave director and save migration with GUT. **Added 2026-12-01:** versions (Godot 4.7.2, GUT 9.6.1, gdUnit4 moved to godot-gdunit-labs), agent evidence for games, script-error CI step; second worked example: Unity deck-builder rules with an owned PRNG.
- [[Contract Testing Between App and Your Own API]] – OpenAPI snapshot + `oasdiff breaking`, response snapshots, Pact (PactNet 5, Pact JS V4) verified for every supported client version, tolerant readers, `Deprecation`/`Sunset` versioning. Worked example: renaming a field in a habit-tracker API across live mobile versions. **Added 2026-12-01:** client lifetimes table, shared Zod schemas per released client; second worked example: tolerant Luau reader for a Roblox game calling your API.
- [[Test Data - Builders, Factories, Fixtures and Seeding]] – test data builders and object mothers, Bogus 35 / fishery + Faker.js 10 / factory_boy / polyfactory, seeds and sequences, nasty-values catalogue, DB isolation (rollback, Respawn 7, template DBs, containers), persona seed scripts, no production data. Worked examples: Roblox profile builder (Luau), mobile-backend persona seed (TypeScript); C#, TS and Python examples ran 2026-12-01.
- [[Testing Discord Bots]] – thin handlers, fake interactions in discord.js 14.28 (Vitest) and discord.py 2.7 (pytest), registration JSON validator against Discord limits, defer-before-I/O, concurrency, staging bot + test guild + smoke checklist, no self-bots. Worked examples: TypeScript moderation bot, Python economy bot; both test sets ran 2026-12-01.

- [[Testing Realtime, WebSockets and Multiplayer Code]] – deterministic reducers with time as a parameter, fast-check ordering properties, seeded fake network (latency, jitter, loss, duplication, partitions), real multi-client `ws`/Socket.IO tests on port 0, reconnect/resume and backpressure tests, Playwright `routeWebSocket`, Toxiproxy/netem/clumsy, WebSocket load and reconnect storms, Godot/Unity/Unreal/Roblox multi-client. Worked examples: collaborative task board with presence (Socket.IO), Roblox round + trading window (Jest-Lua).
- [[Unreal Engine Automation Testing]] – framework chooser (CQTest, Automation Spec, simple tests, Functional Tests, Gauntlet, Low-Level Tests), test module layout, pure-logic and actor tests, latent steps, PIE replication tests, headless `Automation RunTests` command line, Gauntlet boot tests, self-hosted CI with report parsing, agent evidence. Worked examples: C++ co-op action game, Blueprint-only puzzle game.

**Drive the real UI**
- [[Testing Tauri Apps on Desktop and Mobile]] – pyramid for Tauri 2: Rust command logic, `tauri::test` mock runtime IPC tests, Vitest + `mockIPC`, capability/CSP tests, WebdriverIO embedded provider (Windows/Linux/macOS) vs tauri-driver (Windows/Linux), mobile with Maestro/Appium, updater and installer checks, CI matrix. Worked examples: snippet manager tray app, field-inspection app on Android/iOS.
- [[Visual Regression Testing Across Web, Desktop and Games]] – determinism rules, Playwright `toHaveScreenshot` config and CI container, Storybook with Chromatic/Argos/Percy/OSS options, WPF off-screen render + Verify, Flutter/Compose/iOS goldens, Godot capture under Xvfb, Unity Graphics Test Framework, pixelmatch compare script, baseline review and agent rules. Worked examples: SaaS design-token refresh, Godot menus/HUD at four resolutions.
- [[UI Automation for Desktop and Web]] – FlaUI page objects, AutomationIds, WinAppDriver status, Appium NovaWindows, Playwright over WebView2 CDP, Tauri testing, UI tests in CI. Worked example: notes editor save-on-close and restart flow with FlaUI. **Added 2026-12-01:** Electron via Playwright `_electron`, desktop visual checks, self-hosted interactive runner; second worked example: Electron clipboard manager.
- [[End-to-End Web Testing with Playwright]] – Playwright 1.65 config, role locators, login state, API seeding, mocking, visual and axe checks, traces, sharded CI with merged reports, `failOnFlakyTests`, Playwright .NET. Worked example: marketing-site contact form (validation, honeypot, 429). **Added 2026-12-01:** visual regression in the pinned Docker image, Lighthouse CI budgets, test-only sign-in instead of real OAuth; second worked example: Discord bot web dashboard.
- [[Browser Extension End-to-End Testing]] – MV3 extension in Playwright's bundled Chromium (persistent context), popup/options/content-script/service-worker tests and restarts, Vitest fakes, Firefox via web-ext lint and WebdriverIO. Worked example: MV3 focus-session site blocker (DNR rules, alarms, worker restart). **Added 2026-12-01:** manifest-permissions test, update-path tests, popup axe scan, Safari; second worked example: VS Code extension with `@vscode/test-cli`.
- [[Testing Mobile Companion Apps]] – MAUI/Expo/Flutter unit and component tests, Maestro vs Detox vs Appium 3 vs Patrol, fake desktop server, emulators vs devices vs farms, Android emulator and EAS CI. Worked example: offline outbox in an Expo workout tracker. **Added 2026-12-01:** agent evidence for mobile (Maestro screenshots), store pre-launch reports, permission flows; second worked example: Flutter in-app purchase outcomes.
- [[Accessibility Testing for Windows Apps]] – FastPass, Axe.Windows and FlaUI checks, axe-core for web, keyboard/Narrator/NVDA/contrast script, XAML fixes, game and Roblox checks, confirmed Axe.Windows `ScanAsync` API. Worked example: tray utility settings window and live-region status. **Added 2026-12-01:** checks per product type (web, extension, Flutter, React Native, Android, iOS, Discord, Roblox, games), axe "no new violations" baseline; second worked example: Flutter `meetsGuideline` tests.

**Measure quality**
- [[Benchmarks and Performance Tests]] – BenchmarkDotNet, zero-allocation targets, KDF calibration, CI-safe allocation/complexity/leak/startup checks, soak tests, criterion, Vitest bench, Roblox timing. Worked example: allocation-free game-detection poll and the event-hook redesign. **Added 2026-12-01:** budgets per product type, Unity Performance Testing, relative gating; second worked example (ran, Node 26): Discord bot event-loop stalls (blocking 613-675 ms vs chunked at most 29 ms), and `monitorEventLoopDelay` under-reporting.
- [[Load and Soak Testing for Backends]] – k6 2.x scenarios and thresholds (arrival-rate model, `dropped_iterations`), NBomber 6 and its licence, smoke/load/stress/spike/soak, reading p95/p99, safe staging rules, CI job. Worked example: spike-testing a Discord bot's interactions endpoint. **Added 2026-12-01:** checkable result summaries, other tools (Locust, Artillery), what can't be load-tested; second worked example: HTTP backend behind a Roblox game with an event spike.
- [[Fault Injection and Resilience Testing]] – fault catalogue (latency, timeouts, 5xx/429, offline, disk full, crash mid-write, duplicates), what to assert, Polly 8.9 chaos strategies, Toxiproxy 2.13, MSW 3, Playwright offline, crash-consistency kill loop, Roblox DataStore fault wrapper. Worked examples: desktop licence check + updater, SaaS checkout and webhooks; .NET and TS examples ran 2026-12-01.
- [[DAST and Security Scanning of Your Own Web App]] – SCA/secrets/SAST/DAST layers, ZAP 2.17.1 baseline/full/API scans in Docker and GitHub Actions, rules files, authenticated scans, triage table, nuclei/testssl, authorization matrix + route inventory tests. Worked examples: Next.js SaaS pipeline, FastAPI API scan + authz tests (ran).
- [[Mutation Testing and Code Coverage]] – coverage under VSTest vs MTP, ReportGenerator, Stryker.NET 5 (MTP runner), StrykerJS, cargo-mutants, mutmut, thresholds and CI, changed-lines script, Stryker `since` on PRs. Worked example: killing survivors in a wikilink extractor. **Added 2026-12-01:** versions, mutation testing as the check on AI-written tests, a 50-line mini mutation tester (ran: 21 mutants, 3 real survivors); second worked example: Roblox economy module.
- [[Static Analysis and Nullable Reference Types]] – Directory.Build.props, .editorconfig, banned APIs, analyzers, NuGet audit, nullable discipline, clippy, ESLint 10, ruff/mypy, Luau strict + Selene. Worked example (ran): RS0030 banned APIs, CA5394 and `RespectNullableAnnotations` on a metadata reader. **Added 2026-12-01:** TypeScript 7 vs typescript-eslint peer clash, new-suppressions CI gate, static checks for Godot/Unity/bots/extensions; second worked example (ran, ESLint 10.16.0): floating promises in a Discord bot.

**Review and users**
- [[Code Review for a Solo Developer]] – PRs to yourself, template and branch rules, self-review checklist (desktop, web, Roblox), dependency review, reviewing AI-written code, AI review prompts, PR guard workflow. Worked example: reviewing an AI-written parser PR that silenced a licence check. **Added 2026-12-01:** reviewing an agent's evidence (revert-the-fix check), Verification PR section, product-specific review lines; second worked example: Roblox trading PR.
- [[Bug Triage Repro and Crash Dumps]] – intake form, redacted diagnostics bundle code, severity triage, reproduction ladder and git bisect, global exception handlers, WER LocalDumps, dotnet-dump/SOS, WinDbg. Worked example: memory leak in a containerised Discord bot found with gcdumps. **Added 2026-12-01:** crash reporting per product type, user-facing error IDs, debugging rules for AI agents; second worked example: Android crash with R8 mapping and exact-alarm permission.
- [[Beta Testing and Manual QA]] – recruiting testers, Store flights, beta channels, Roblox test places, feedback, smoke checklists (desktop, web, Roblox), exploratory charters, QA log, RC loop. Worked example: Steam beta branch for a roguelike balance update. **Added 2026-12-01:** beta channels for mobile, Discord bots, extensions, games and CLIs; crash reporting in betas; trustworthy AI-run QA passes; second worked example: Discord bot economy beta.

## If you are building X, read A → B → C

| Building | Path |
|---|---|
| **Security app** (2FA authenticator, file encryptor) | [[Solo Developer Testing Strategy]] → [[Property-Based Testing and Fuzzing]] (round trip, tamper, fuzz importers) → [[Test Doubles Mocking and OS Seams]] (DPAPI, clipboard, time) → [[Integration Tests with SQLite and Testcontainers]] → [[Mutation Testing and Code Coverage]] → [[Security Code Review Checklist - Apps That Hold Secrets]] → [[Accessibility Testing for Windows Apps]] |
| **Windows tray tool** (audio switcher, focus timer, clipboard history) or gaming overlay | [[Solo Developer Testing Strategy]] → [[Test Doubles Mocking and OS Seams]] (processes, restore-on-exit, hotkeys, sensors) → [[Testing MVVM View Models]] → [[Benchmarks and Performance Tests]] (zero alloc, soak, frame time) → [[UI Automation for Desktop and Web]] → [[Beta Testing and Manual QA]] |
| **Discord bot** | [[Testing Discord Bots]] → [[Solo Developer Testing Strategy]] (Discord example) → [[Testing TypeScript, Python and Rust Code]] (discord.py example) or [[Unit Testing in .NET]] (rate limiter) → [[Integration Tests with SQLite and Testcontainers]] (concurrent claims) → [[Static Analysis and Nullable Reference Types]] (floating promises) → [[Benchmarks and Performance Tests]] (event-loop stalls) → [[Load and Soak Testing for Backends]] → [[Beta Testing and Manual QA]] (beta bot) → [[Bug Triage Repro and Crash Dumps]] (error IDs) |
| **Productivity desktop app** | [[Unit Testing in .NET]] → [[Testing MVVM View Models]] → [[Snapshot Testing with Verify]] → [[Integration Tests with SQLite and Testcontainers]] → [[Property-Based Testing and Fuzzing]] (undo/redo model test) |
| **Web app / SaaS** | [[Solo Developer Testing Strategy]] → [[Testing TypeScript, Python and Rust Code]] → [[Integration Tests with SQLite and Testcontainers]] (`WebApplicationFactory`, Testcontainers) → [[End-to-End Web Testing with Playwright]] → [[Accessibility Testing for Windows Apps]] (axe section) |
| **Tauri app** | [[Testing Tauri Apps on Desktop and Mobile]] → [[Testing TypeScript, Python and Rust Code]] → [[UI Automation for Desktop and Web]] (mockIPC, WebdriverIO) → [[Snapshot Testing with Verify]] (insta) → [[Static Analysis and Nullable Reference Types]] (clippy, ESLint) |
| **Roblox game** | [[Testing Roblox Games]] → [[Static Analysis and Nullable Reference Types]] (Luau strict, Selene) → [[Benchmarks and Performance Tests]] (Roblox timing) → [[Beta Testing and Manual QA]] (test place, Roblox smoke list) |
| **Mobile companion app** | [[Testing MVVM View Models]] → [[Testing Mobile Companion Apps]] → [[Contract Testing Between App and Your Own API]] → [[Beta Testing and Manual QA]] |
| **Backend / licence server** | [[Integration Tests with SQLite and Testcontainers]] → [[Test Data - Builders, Factories, Fixtures and Seeding]] → [[Contract Testing Between App and Your Own API]] → [[Fault Injection and Resilience Testing]] → [[DAST and Security Scanning of Your Own Web App]] → [[Load and Soak Testing for Backends]] |
| **Browser extension** | [[Testing TypeScript, Python and Rust Code]] → [[Browser Extension End-to-End Testing]] → [[Contract Testing Between App and Your Own API]] (native messaging schema) |
| **Unity or Godot game** | [[Testing in Game Engines]] → [[Property-Based Testing and Fuzzing]] → [[Snapshot Testing with Verify]] (save formats) → [[Visual Regression Testing Across Web, Desktop and Games]] (menus/HUD) → [[Beta Testing and Manual QA]] |
| **Unreal game** | [[Unreal Engine Automation Testing]] → [[Game Testing and QA]] → [[Testing Realtime, WebSockets and Multiplayer Code]] (multiplayer) → [[Visual Regression Testing Across Web, Desktop and Games]] |
| **Realtime web app or multiplayer server** (chat, presence, collaboration, game rooms) | [[Testing Realtime, WebSockets and Multiplayer Code]] → [[Fault Injection and Resilience Testing]] → [[Load and Soak Testing for Backends]] → [[End-to-End Web Testing with Playwright]] |
| **Design system or UI-heavy app** | [[Visual Regression Testing Across Web, Desktop and Games]] → [[End-to-End Web Testing with Playwright]] → [[Accessibility Testing for Windows Apps]] (axe) |
| **CLI or Python tool** | [[Testing TypeScript, Python and Rust Code]] (CLI testing per language) → [[Snapshot Testing with Verify]] (CLI golden output, ran) → [[Property-Based Testing and Fuzzing]] → [[Beta Testing and Manual QA]] (prerelease tags) |
| **VS Code or Obsidian plugin** | [[Browser Extension End-to-End Testing]] (VS Code worked example) → [[Testing TypeScript, Python and Rust Code]] → [[Static Analysis and Nullable Reference Types]] |
| **Electron app** | [[UI Automation for Desktop and Web]] (Electron section) → [[Testing TypeScript, Python and Rust Code]] → [[Bug Triage Repro and Crash Dumps]] |
| **Checking an AI agent's work** | [[Solo Developer Testing Strategy]] (verification loop, proof block) → [[Code Review for a Solo Developer]] (review the evidence) → [[Mutation Testing and Code Coverage]] (mini mutation tester) → [[Static Analysis and Nullable Reference Types]] (suppression gate) |
| **Security testing a web app or API** | [[DAST and Security Scanning of Your Own Web App]] → [[Web Security - OWASP Top 10 2025, CSP and Headers]] → [[API Security Hardening Checklist]] → [[Security Code Review Checklist - Apps That Hold Secrets]] |
| **Offline, flaky networks, retries** | [[Fault Injection and Resilience Testing]] → [[Error Handling Result Types and Resilience]] → [[Offline-first and Sync]] → [[Testing Mobile Companion Apps]] |
| **Getting a release out** | [[Code Review for a Solo Developer]] → [[Beta Testing and Manual QA]] → [[Accessibility Testing for Windows Apps]] → [[Desktop App Release Checklist]] → [[Bug Triage Repro and Crash Dumps]] (after launch) |
| **Inheriting or refactoring old code** | [[Snapshot Testing with Verify]] (characterisation) → [[Mutation Testing and Code Coverage]] → [[Static Analysis and Nullable Reference Types]] → [[Refactoring Legacy Code Safely]] |

## Build Kit and Reference Library pointers

Use these alongside this section (each note's **Real-world references** lists the specific ones):

- **Start from a template:** [[Template - .NET Solution Conventions]] (build-checked test props, xunit.v3 4.0.3, MTP `global.json`), [[Template - ASP.NET Core API]], [[Template - WPF Tray Utility]], [[Template - WinUI 3 App]], [[Template - Vite React SPA]], [[Template - Next.js SaaS App]], [[Template - Chrome MV3 Extension]], [[Template - Expo Mobile App]], [[Template - Discord Bot]], [[Template - Godot 4 Project]], [[Template - Unity 6 Project]], [[Template - Roblox Rojo Project]].
- **When a build or test run fails:** [[Errors and Fixes - .NET Build and Runtime]], [[Errors and Fixes - TypeScript, Node and Web Builds]], [[Errors and Fixes - WPF and WinUI]], [[Errors and Fixes - Roblox and Luau]], [[Errors and Fixes - Git, CI and Windows Packaging]].
- **Before calling it done:** [[Definition of Done Checklists per App Type]], [[Release Readiness Checklist - Any App]], [[Reviewing AI-Generated Code Checklist]], [[Performance Budgets and Measurement Recipes]].
- **Real examples:** [[Reference Repos - Windows Desktop Apps]], [[Reference Repos - Websites and Web Apps]], [[Reference Repos - Backends and APIs]], [[Reference Repos - Mobile Apps]], [[Reference Repos - Roblox and Luau]], [[Reference Repos - Godot, Unity and Indie Games]], [[Reference Repos - Gaming Utilities and Hardware Tools]].
- **What goes wrong in the wild:** [[Postmortems - Outages, Data Loss and Bad Deploys]], [[Postmortems - Supply Chain and Update Failures]], [[Postmortems - Security Breaches in Password Managers and Auth]].
- **Hubs:** [[AI Build Kit MOC]] · [[Reference Library MOC]] · [[Official Documentation Directory]].

## Related notes elsewhere

- [[Desktop Testing Crash Reporting and CI]] – test matrix, clean VMs on Windows 11 Home, FlaUI smoke test, Sentry, GitHub Actions.
- [[Desktop App Release Checklist]] – the release-day steps.
- [[Security Code Review Checklist - Apps That Hold Secrets]] – deep security review for any app that stores secrets.
- [[Studio Workflow, Tooling and Testing]] – Roblox toolchain (Rojo, Wally, Rokit, Studio MCP).
- [[Evaluating AI Features - Evals and Golden Sets]] – testing AI features.
- [[MVVM and Dependency Injection]] · [[Accessibility Checklist]] · [[Performance and App Size]] · [[Customer Support and Refunds Playbook]] · [[Analytics Crash Reporting and Experiments]] · [[Profiling CPU and Memory]] · [[Debugging Techniques]]

## Remaining gaps

- Added 2026-12-01: Discord bots now have [[Testing Discord Bots]]; DAST/ZAP is covered by [[DAST and Security Scanning of Your Own Web App]]; resilience and test data have their own notes. CLIs, Electron and VS Code extensions remain covered inside existing notes.

- None of the five gaps listed on 2026-11-27 remain open (filled 2026-11-28). Those three (Unreal automation, Tauri desktop + mobile, visual regression) were added later on 2026-12-01, together with realtime/multiplayer testing. Possible next notes: testing payments, subscriptions and in-app purchases end to end (Stripe test clocks, StoreKit and Play test tracks; now spread across Backend and App Development notes); testing email, push and SMS notifications; testing database migrations and zero-downtime deploys.

## Unverified items to recheck

- Added 2026-12-01: typescript-eslint support for TypeScript 7; Play closed-testing rule for new accounts; discord.js `ephemeral` vs `flags`; fast-check default string unit; Zod 4 loose-object naming; Roblox HttpService per-server limit; why `monitorEventLoopDelay` under-reported on Node 26 Windows.

- MTP filter flag names (`--filter-trait`, `--filter-not-trait`) and `dotnet test --solution`.
- Whether `xunit.v3` remains the metapackage name in 4.0, and Verify/FsCheck/Testcontainers compatibility with xUnit v3 4.0.
- Stryker.NET MTP runner still preview in 5.x; Playwright 1.65 breaking-change details (third-party summaries).
- Axe.Windows scanner API shape; WinUI/WPF live-region details; FlaUI current version.
- Jest-Lua package names on Wally, `runCLI` signature, and the third-party Open Cloud test runners.
- GitHub Actions major versions used in YAML examples across the section.
- NBomber licence for sole traders; NBomber 6 threshold/stats API names; k6 websockets module path in 2.x.
- PactNet 5 `WithDirectorySource`/matcher names; Pact JS current major; `oasdiff` flags.
- Maestro on Windows; Appium C# client version; GameCI Personal licence activation; GUT/gdUnit4 CLI flags; Godot CI image tags.
- Whether Playwright exposes `chrome.action.openPopup()` popups as pages; CDP `ServiceWorker.stopAllWorkers` via Playwright.

## Sources

Each note lists its own sources with the date checked. The 2026-12-01 refresh read versions directly from the npm, NuGet, PyPI and crates.io registries, GitHub releases and the .NET release index, and ran 10 examples locally (Vitest 5.1.2, ESLint 10.16.0, pytest 9.2.0, xunit.v3 4.0.3 on .NET SDK 10.0.404, Node 26.13.1). Version facts in the baseline table were checked on 2026-11-27 and 2026-11-28 against xunit.net, Microsoft Learn, NuGet, stryker-mutator.io, playwright.dev release-note summaries, vitest.dev, jestjs.io, docs.pytest.org and the jsdotlua/jest-lua README.

## Related

- [[Home]] · [[App Building Hub]] · [[Note Standard - AI Reference Format]]
- [[Desktop App Engineering MOC]] · [[Roblox Development MOC]] · [[Languages & Tooling MOC]] · [[Software Architecture MOC]]
