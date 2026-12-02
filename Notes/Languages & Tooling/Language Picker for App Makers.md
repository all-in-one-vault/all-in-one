---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, language-choice]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Which programming language to use for each kind of app, tool, game or service a Windows-first app maker builds (C# first), with November 2026 versions, selling concerns and a learning order."
use-when: ["starting a new app, tool, game or service and picking its language", "deciding whether a feature justifies adding C++, Rust, Go or Python to a C# project", "checking current language and runtime versions before writing a spec", "weighing decompilation, antivirus and download size for a paid app"]
stack: [csharp, dotnet, typescript, rust, python, cpp, go, kotlin, luau, powershell]
level: beginner
verified: 2026-11-28
---

# Language Picker for App Makers

> [!summary] TL;DR
> - **Default: C# 14 on .NET 10 LTS** for anything that runs on Windows (tray apps, gaming utilities, productivity and security tools, servers). Add another language only when it clearly earns its place.
> - **Pick by where the code runs:** a browser or web UI means TypeScript, Roblox means Luau, frame-timed overlays and hooks mean C++, a hardened crypto core or tiny CLI can be Rust, small cross-platform servers and CLIs can be Go.
> - **Python is a sidekick, not the product.** It is great for build scripts and asset pipelines but painful to ship as a paid Windows app (packaging, antivirus flags).
> - **.NET 11 / C# 15 shipped on 2026-11-10 as an STS release.** Keep paid apps on .NET 10 LTS unless a C# 15 feature (union types) is worth a shorter support window.
> - For selling, weigh three things: how easily the binary decompiles, how often antivirus flags it, and download size.

## Use this note when

- You are starting a project and need to choose the main language and any helper languages.
- You are tempted to add a second language to an existing C# app and want to sanity-check it.
- You need a current version snapshot (November 2026) to put in a spec or `CLAUDE.md`.

Read something else when:

- You need a **UI framework** (WPF, WinUI 3, Avalonia, Tauri, Electron): see [[Windows Desktop Stack Picks]] and [[Choosing an App Stack]].
- You are picking a **game engine**: see [[Game Engine Picker]].
- You need Luau details: [[Luau Language Essentials]], [[Luau Strict Typing and the New Type Solver]] and, outside Roblox, [[Luau Beyond Roblox - Lune and Standalone Tooling]].
- You already know the language and need syntax: go to its cheat sheet in [[Languages & Tooling MOC]].

## Where each language stands (checked November 2026)

| Language / runtime | Current state | Support / cadence | Source checked |
|---|---|---|---|
| **C# / .NET** | **C# 14 ships with .NET 10 (LTS)**. **.NET 11 (STS) with C# 15 GA on 2026-11-10** (released at .NET Conf) | .NET 10 LTS is the long-support line. .NET 11 STS gets 24 months (to about 2028-11). **.NET 8 and .NET 9 reached end of support on 2026-11-10** | Microsoft Learn C# 14 page, InfoQ .NET 11 article |
| C# 15 headline features | **Union types** (`union` keyword, exhaustive `switch`), closed hierarchies, extension indexers, collection expression arguments, labelled `break`/`continue`, a first preview of an updated unsafe model | STS | devblogs "C# 15 union types", InfoQ |
| **TypeScript** | **7.0 stable since 2026-07-08**. The compiler is now written in Go, about 10x faster, still installs as the `typescript` npm package. No stable programmatic API until 7.1. **7.0 is npm `latest`. 7.1 beta announced 2026-10-20** with the new split API (`typescript/sync`, `typescript/async`, `typescript/fs`, `typescript/ast`); 7.1 stable was planned for late November 2026 (not confirmed on 2026-11-28) | Roughly quarterly minors | TypeScript dev blog, InfoWorld, InfoQ (2026-11-28) |
| **Node.js** | **Node 26** released 2026-05-05, promoted to **LTS in October 2026** (end of life April 2029). From Node 27 there is one major a year and every release becomes LTS. Active LTS start reported as **2026-10-28** with 26.13.0, codename "Lithium" (secondary sources, **unverified** on nodejs.org) | Yearly from 2027 | nodejs.org v26.0.0 post, linuxcompatible.org (2026-11-28) |
| Bun / Deno | Bun 1.4.x (Bun is now owned by Anthropic, per its release page). Deno 2.9 (June 2026); the Deno team announced joining Cloudflare on 2026-10-09. **Both unverified** on the official sites. Update 2026-11-28: **Bun 1.4 shipped 2026-08-20** as the first release with its core rewritten from Zig to Rust (point releases up to 1.4.3 seen) and **Deno 2.9** is on deno.com with an experimental `deno desktop` and `deno install` reading npm, pnpm, yarn and Bun lockfiles; both from the official blogs. The Cloudflare and Anthropic ownership claims are still **unverified** | Fast | tech-insider.org (secondary), bun.com/blog/bun-v1.4, deno.com/blog/v2.9 (2026-11-28) |
| **Rust** | **2024 edition** stable since Rust 1.85 (2025-02-20). Rust 1.96 confirmed on 2026-05-28. Phoronix reports **Rust 1.100 on 2026-11-12** with the never type (`!`) stable (**unverified** on the official blog). Several more secondary write-ups on 2026-11-28 agree on the date and add core Allocator API parts and Cargo reporting unused dependencies | New stable every 6 weeks | Rust blog, Phoronix |
| **Python** | **3.15.0 released 2026-10-09**: lazy imports (PEP 810), `frozendict` (PEP 814), the Tachyon sampling profiler (PEP 799), UTF-8 default encoding (PEP 686). 3.14 (2025-10-07) brought t-strings and an officially supported free-threaded build | Yearly, each October | python.org, docs.python.org What's New |
| **Go** | **Go 1.27 released 2026-08-19**: generic methods, `encoding/json/v2` in the standard library, a `uuid` package, experimental SIMD | Every 6 months (Feb/Aug) | go.dev/blog/go1.27 |
| **C++** | **C++26 approved in March 2026** (reflection, contracts, `std::execution`). GCC leads; MSVC support is partial (**unverified** detail). CMake 4.4.1 released July 2026 | Standard every 3 years | Herb Sutter trip report, The Register, Kitware |
| **PowerShell** | **7.6 LTS** (GA 2026-03-18, built on .NET 10, supported to 2028-11-14). 7.4 LTS ended 2026-11-10 | LTS every 2 years | PowerShell blog |
| Kotlin (desktop) | Compose Multiplatform desktop stable since 1.5. **1.12.0** came out in Aug 2026 | | JetBrains blog |
| Go desktop (Wails) | Wails **v2 is the stable line and v3 is in beta**. One mirror lists a v3.0.0 release, which is **unverified** | | Wails docs |
| Luau | Evolving continuously with Roblox releases; the new type solver is rolling out. Standalone runtimes: Lune, and Roblox's own Lute | Weekly-ish | luau.org recap |
| Swift, Kotlin language versions | Not checked for this note. Section snapshot (2026-11-28): Kotlin 2.4.20 (2026-09-07), 2.5.0-RC (2026-11-11); Swift 6.4 with Xcode 27. Detail in [[Kotlin and Swift for Companion Apps]] | - | - |
| Python tooling (uv) | uv **0.13.7** reported on 2026-11-03 (secondary, **unverified**); Astral reported joining OpenAI (2026-07-25, Simon Willison's blog) | Very fast | newreleases.io, simonwillison.net (2026-11-28) |
| Git | **2.56** (late September 2026) is the newest release found: `git add --resolved`, `git branch --delete-merged`. No 2.57 found on 2026-11-28 | About every 12 weeks | github.blog Git 2.56 highlights (2026-11-28) |

## The big table

| Language | Real strengths | Ecosystem / package manager | Windows desktop UI options | What to build with it | Avoid it for |
|---|---|---|---|---|---|
| **C#** | Fast enough for almost anything, excellent tooling, async/await, huge standard library, native AOT for small CLIs | NuGet, `dotnet` CLI, MSBuild | WPF, WinUI 3, WinForms, Avalonia | Gaming utilities, tray apps, productivity tools, security tools (2FA, file encryption), internal tools, backends | Tiny overlays that need predictable frame timing (use C++), browser extensions |
| **TypeScript** | Runs everywhere, typed JavaScript, the largest UI ecosystem | npm / pnpm, Vite | Electron or Tauri frontend, WebView2 inside a C# app | Browser extensions (tab managers, reading lists), web dashboards, landing pages, Electron/Tauri UIs, Node CLIs, Discord bots | CPU-heavy native work, always-on tray tools in Electron (RAM use) |
| **Rust** | Memory safety without a GC, small fast binaries, great CLI and crypto crates | cargo, crates.io | Tauri 2 (web UI), egui, Slint | Security-critical cores (encryption, parsers), CLIs, Tauri apps, native DLLs called from C# | Quick CRUD utilities. The learning curve costs weeks |
| **Python** | Fastest way to automate, huge data/ML/scripting libraries | uv (recommended), pip, PyPI | Qt (PySide), Tkinter (dated look) | Build/release scripts, asset pipelines, data analysis, prototypes, local AI tooling | Paid desktop apps: packaging is fragile and antivirus false positives are common, see [[Python for Tools and Automation]] |
| **C++** | Maximum control and performance, direct access to Win32/DirectX | vcpkg, CMake, MSBuild | Win32, Dear ImGui, Qt | Overlays, FPS counters, hooks, DirectX/GPU work, performance-critical DLLs, vendor SDK wrappers | Anything where crashes or memory bugs are expensive and speed isn't the bottleneck |
| **Go** | Simple language, fast compiles, single static binaries, good networking, easy cross-compiling | Go modules | Wails (web UI), Fyne | Small servers, licence/update servers, CLIs, sync services | Native-looking Windows UI |
| **Kotlin** | Modern JVM language, Android first-class | Gradle, Maven Central | Compose Multiplatform desktop | Android companion apps, a cross-platform desktop app shared with Android | A Windows-only utility (the JVM adds startup cost and size) |
| **Swift** | Best language for Apple platforms | SwiftPM | Windows toolchain exists, but its maturity wasn't checked here | iOS/macOS companion apps | Windows-first products |
| **Luau** | The only option on Roblox, gradual typing, fast VM | Wally, Rojo, pesde; Lune for scripts | Roblox UI only | Roblox games and plugins, Roblox build scripts via Lune | Anything outside the Roblox ecosystem that has to ship to users |
| **PowerShell** | Glue for Windows: objects in the pipeline, every .NET API available | PSResourceGet / PowerShell Gallery | Not for UI | Release scripts, machine setup, CI steps | Anything with real logic over ~300 lines (move it to C#) |

## Decision guide

| If you are building… | Main language | Helpers | Why / read next |
|---|---|---|---|
| Tray or gaming utility (clipboard history, audio switcher, per-app settings, hotkeys) | C# (WPF or WinUI 3) | C++ only for hooks or overlays | Win32 interop through `LibraryImport`/CsWin32 covers about 95% of cases. See [[Native Interop - P-Invoke, C++ and Native AOT]] and [[Tray Startup Single Instance and Hotkeys]] |
| In-game overlay / FPS counter | C++ (Dear ImGui + DirectX), or C# with Direct3D wrappers | C# settings UI | Frame timing and anti-cheat friendliness. See [[C++ for Apps - CMake, vcpkg and When to Use It]] and [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| Security tool (2FA authenticator, file encryptor) | C# desktop, **or** a Rust core + C#/Tauri UI | - | Use vetted crypto libraries either way. See [[Crypto Libraries - Don't Roll Your Own]] |
| Browser extension (tab manager, reading list) | TypeScript | - | See [[TypeScript Essentials for Apps]] and [[Browser Extensions Build Guide]] |
| Productivity tool (notes, timers, launcher) | C# | Python or a C# file-based app for build scripts | Fastest path to a polished Windows app |
| Small distributable CLI (instant start, one exe) | C# native AOT, Go or Rust | - | See [[CLI Tools Build Guide]] and [[Go for Tools and CLIs]] |
| Roblox game | Luau | Lune for build scripts, Python for asset batch jobs, TypeScript only with roblox-ts | See [[Roblox Development MOC]] |
| Licence / update server | C# (ASP.NET Core) or Go | - | Small, cheap to host. See [[ASP.NET Core Minimal API Zero to Deployed]] |
| API for a web or mobile app | C# (ASP.NET Core) or TypeScript (Hono/Fastify) | - | See [[Node and TypeScript APIs with Hono and Fastify]] |
| Landing page + store | TypeScript | - | See [[Selling Apps MOC]] and [[Web Apps and PWAs Build Guide]] |
| Discord bot | TypeScript or C# | - | See [[Discord Bots Build Guide]] |
| Android companion | Kotlin | - | See [[Cross-platform Companion Apps]] and [[Kotlin and Swift for Companion Apps]] |
| Cross-platform mobile companion | .NET MAUI (C#) or React Native (TS) | - | See [[Mobile Frameworks]] |
| Indie PC game | C# (Unity, Godot) or GDScript; C++ (Unreal) | - | See [[Game Engine Picker]] |
| Local AI experiment | Python | C# for the shipped feature | See [[Local and On-Device Models on Windows]] |
| VS Code or Obsidian plugin | TypeScript | - | See [[VS Code and Obsidian Plugins Build Guide]] |
| Stream Deck / OBS plugin | TypeScript (Stream Deck SDK), C/C++ (OBS) | - | See [[Stream Deck and OBS Plugins Build Guide]] |

### "Should I add a second language?" test

Add one only if **all** of these are true:

1. A concrete feature can't be done well in C# (measured, not assumed). Profiling counts as evidence, see [[Profiling CPU and Memory]].
2. The boundary is small and C-shaped (a handful of flat functions), see [[Native Interop - P-Invoke, C++ and Native AOT]].
3. You can build, test and sign it in the same CI pipeline, see [[Git and GitHub Workflow for a Solo Dev]].
4. You are willing to maintain it for the life of the product.

If any answer is "no", keep it in C#.

## Language-by-language: when it wins, when it hurts

| Language | It wins when | It hurts when | Typical cost of adding it to a C# repo |
|---|---|---|---|
| C++ | You need DirectX hooks, an overlay, a vendor SDK that only ships C++ headers, or sub-millisecond deterministic timing | Memory bugs, slower builds, CRT redistribution, harder crash triage | A second build system (CMake/vcpkg), a C ABI wrapper, PDB archiving |
| Rust | A parser or crypto core must not have memory bugs, or you want a 1–5 MB CLI | Borrow checker learning curve (2–6 weeks estimate), async complexity | cargo in CI, a `cdylib` boundary, `cargo audit` |
| TypeScript | It runs in a browser, an extension, Electron/Tauri, or a Node CLI | Runtime types vanish, so you validate everything at the boundary | npm/pnpm, a lockfile, a bundler |
| Go | A tiny server or CLI that cross-compiles for Linux/macOS/Windows from one machine | No native Windows UI, error handling is verbose | Go toolchain in CI, single-binary deploys |
| Python | Automation, data, ML experiments | Shipping to users (PyInstaller, AV flags, size) | uv + `pyproject.toml` in a tools folder |
| PowerShell | Release scripts, machine setup | Large programs, testing (Pester exists but is clunky) | Nothing (pwsh 7.6 on CI runners) |

## Things that matter when you **sell** the app

| Concern | C# | Rust / C++ / Go | Python | TypeScript (Electron) |
|---|---|---|---|---|
| Ease of reverse engineering | IL is easy to decompile (ILSpy). Native AOT or obfuscation makes it harder | Native machine code is harder to read | Bytecode is easy to extract from bundles | Source ships inside `app.asar` |
| Runtime install for the user | None if self-contained or AOT | None | Bundled interpreter | Bundled Chromium |
| Antivirus false positives | Low once signed | Low once signed (Go binaries get flagged more often than average, **unverified** anecdote) | **High** with PyInstaller | Low to medium |
| Download size | Small (framework-dependent) to medium (self-contained) | Small | Medium | Large |
| Startup time | Good; native AOT is excellent | Excellent | Slow with onefile | Slow-ish |
| Idle RAM for a tray app | 30–80 MB typical (estimate) | 2–20 MB (estimate) | 30–60 MB (estimate) | 100 MB+ (estimate) |
| Store options | MSIX, Microsoft Store, direct download | Same | Same, but signing is essential | Same |

Licence keys and anti-tamper are covered in [[Licensing and Anti-Piracy]] and [[Selling Apps MOC]]. Code signing is covered in [[Code Signing and SmartScreen]]. False positives in [[Antivirus False Positives]]. Size budgets in [[Performance and App Size]].

## Quick reference: "hello world" project setup per language

Not run — check before use.

```powershell
# C# (.NET 10 SDK)
dotnet new console -n Hello ; dotnet run --project Hello
dotnet run hello.cs                      # file-based app, no project

# TypeScript (Node 26)
npm init -y ; npm i -D typescript ; npx tsc --init
node hello.ts                            # Node strips erasable TS types natively

# Rust
cargo new hello ; cargo run

# Python (uv)
uv init hello ; cd hello ; uv run main.py

# Go
go mod init example.com/hello ; go run .

# C++ (CMake + Ninja, from a Developer PowerShell for VS)
cmake --preset win-release ; cmake --build --preset win-release

# Luau outside Roblox (Lune)
lune run hello.luau
```

## Suggested learning order for a Windows-first app maker

1. **C# deeply**: async, spans, source generators, interop, profiling. See [[Modern CSharp Cheat Sheet]] and [[Concurrency Models - .NET, TypeScript, Python and Luau]].
2. **TypeScript**, enough for a browser extension and a landing page. See [[TypeScript Essentials for Apps]] and [[JavaScript Runtimes - Node, Bun and Deno]].
3. **PowerShell + Git**: release automation. See [[Terminal and PowerShell Productivity]] and [[Git and GitHub Workflow for a Solo Dev]].
4. **Luau properly** (strict typing, Lune for tooling) if you build Roblox games. See [[Luau Beyond Roblox - Lune and Standalone Tooling]].
5. **Rust**, when a security tool or parser needs a hardened core. See [[Rust for App Developers]].
6. **Python** as a scripting sidekick, not a shipping language.
7. **C++** only when a concrete feature needs it (overlay, hooks). See [[C++ for Apps - CMake, vcpkg and When to Use It]].
8. **Go** only if you want a tiny cross-platform server or CLI. See [[Go for Tools and CLIs]].

## Checklist before committing to a language

- [ ] Where does the code run (Windows desktop, browser, Roblox, server, phone)?
- [ ] Does the UI framework you want support it (see [[Windows Desktop Stack Picks]])?
- [ ] Is there a mature library for the hardest part (crypto, GPU, display APIs)?
- [ ] Can it be signed, packaged and auto-updated (see [[Packaging and Installers]], [[Auto-Update Options]])?
- [ ] What is the decompilation risk for a paid product?
- [ ] Is the version you plan on LTS or supported for the product's first two years?
- [ ] Can your AI assistant build and test it in this repo (commands in `CLAUDE.md`)?

## Boundary costs between languages

Every second language adds a boundary. The cost depends on the kind of boundary more than the language.

| Boundary | Example in this vault | Per-call cost (rough) | What breaks |
|---|---|---|---|
| In-process C ABI (P/Invoke) | C# → C++ vendor SDK shim, C# → Rust encryption core | Tens of nanoseconds with blittable types; more if strings or arrays are marshalled (estimate) | Calling convention, string encoding, who frees memory. See [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Out-of-process (named pipe, stdio JSON) | C# tray app ↔ Python helper, Tauri UI ↔ Rust sidecar | Tens to hundreds of microseconds per message (estimate) | Process lifetime, versioning the message schema. See [[IPC and Background Workers]] |
| Network (HTTP/JSON or gRPC) | Kotlin/Swift companion ↔ ASP.NET Core licence server | Milliseconds | Auth, offline mode, schema drift. Generate clients from OpenAPI |
| Build-time only | Python or Lune scripts that generate C# or Luau files | Zero at runtime | Generated files drifting from the generator. Check them in CI |
| Wasm sandbox | Rust compiled to Wasm inside a web tool or .NET plugin host | Microseconds per call plus copying | Memory copies, missing host APIs. See [[WebAssembly for App Developers]] |

Rule of thumb: prefer build-time and network boundaries (easy to test, easy to replace) over in-process ones unless the feature needs the speed.

## Tooling matrix: set up each language right the first time

One row per language: the tools a new repo should have on day one. Details live in each language's note.

| Language | Version pin | Package manager + lockfile | Formatter | Linter / analyzer | Type check | Tests | Debugger | Profiler |
|---|---|---|---|---|---|---|---|---|
| **C#** | `global.json` | NuGet + CPM (`Directory.Packages.props`), `packages.lock.json` | `dotnet format` | Roslyn analyzers (`AnalysisLevel`), warnings as errors | compiler + nullable | xUnit v3 on MTP | VS / Rider / VS Code | dotnet-counters, dotnet-trace, VS profiler |
| **TypeScript** | `.node-version`, `engines`, `packageManager` | pnpm, `pnpm-lock.yaml` | Prettier or Biome | typescript-eslint (pinned per [[TypeScript Essentials for Apps]]) or Biome/oxlint | `tsc --noEmit` | Vitest / `node --test` | DevTools, VS Code | `--cpu-prof`, DevTools |
| **Python** | `.python-version`, `requires-python` | uv, `uv.lock` | `ruff format` | `ruff check` | pyright / mypy / ty | pytest | `breakpoint()`, debugpy | `profiling.sampling` (3.15), py-spy |
| **Rust** | `rust-toolchain.toml` | cargo, `Cargo.lock` | `cargo fmt` | `cargo clippy -D warnings` | compiler | `cargo test` / nextest | VS (MSVC) / CodeLLDB | samply, WPA |
| **Go** | `go` + `toolchain` lines in `go.mod` | modules, `go.sum` | `gofmt`/`goimports` | `go vet`, staticcheck / golangci-lint | compiler | `go test -race` | Delve | pprof |
| **C++** | `CMakePresets.json`, vcpkg `builtin-baseline` | vcpkg manifest | clang-format | `/W4 /WX`, clang-tidy, `/analyze` | compiler | GoogleTest / Catch2 + CTest | VS, WinDbg | VS profiler, WPA |
| **Luau** | `rokit.toml` | Wally or pesde (+ lockfile) | StyLua | Selene | luau-lsp `--!strict` | Lune (pure), Jest-Lua (Studio) | Studio debugger | MicroProfiler |
| **Kotlin** | Gradle wrapper + `libs.versions.toml` | Gradle | ktlint / Spotless | detekt, Android Lint | compiler | JUnit 5 + `kotlinx-coroutines-test` | Android Studio | Android Studio Profiler, Perfetto |
| **Swift** | Xcode version + `Package.resolved` | SwiftPM | swift-format | SwiftLint | compiler (Swift 6 strict concurrency) | Swift Testing | Xcode / LLDB | Instruments |
| **GDScript** | Godot version in `project.godot` | Asset Library / addons folder | gdtoolkit `gdformat` | `gdlint`, editor warnings as errors | static typing (`var x: int`) | GUT / gdUnit4 | Godot debugger | Godot Profiler |
| **PowerShell** | `#requires -Version 7.4` | PSResourceGet | Invoke-Formatter (PSScriptAnalyzer) | PSScriptAnalyzer | none | Pester 5 | VS Code PowerShell | `Measure-Command`, `Trace-Command` |
| **SQL** | Engine major pinned (compose, host) | migrations tool | sqlfluff (optional) | `EXPLAIN` review | engine | integration tests on the real engine | query plans | `pg_stat_statements` |

## What great looks like

A language decision is good when it's written down and could survive a review:

- [ ] Each part of the product is listed with **where it runs** and its hard requirements (start-up, memory, size, platform APIs).
- [ ] The **default language** covers every part unless a specific requirement forces another, and that requirement is named.
- [ ] Each extra language passes the "second language" test above and has an owner, a build command and a test command in CI.
- [ ] Boundaries between languages are **narrow and versioned** (C ABI header, OpenAPI contract, WIT file, JSON schema), with tests on both sides.
- [ ] The decision, versions and commands are in `CLAUDE.md`/`AGENTS.md` so AI agents follow it.
- [ ] A review date is set (versions and ecosystems move every few months).

## Common AI mistakes when picking a language

| Mistake | Why it's wrong | Better |
|---|---|---|
| Electron for a small tray utility | 100+ MB download, high idle memory | C# (WPF/WinUI) or Tauri if the UI must be web |
| Python + PyInstaller for a paid desktop app | Slow start, antivirus flags, easy to decompile | C# or another compiled language; Python for build tooling |
| Rust "for performance" for a CRUD app | Slower to build, no measurable gain | The team's default language; Rust only for a proven hot or security-critical core |
| A different language per microservice | Multiplies tooling, CI and hiring cost | One backend language until there's a concrete reason |
| Choosing by a benchmark blog post | Benchmarks rarely match your workload | Prototype the hot path and measure |
| Proposing Kotlin Multiplatform/Flutter/React Native without checking the platform features needed | Widgets, Live Activities and background rules may force native code anyway | List the OS features first ([[Kotlin and Swift for Companion Apps]]) |
| Suggesting C++ for an overlay that could be a separate window | Anti-cheat risk, crash risk | Topmost transparent window in C# |
| Ignoring the runtime that's already mandated (Roblox = Luau, browser = JS/TS/Wasm, Unity = C#, Godot = GDScript/C#) | Fights the platform | Use the host's language |

## Worked example

**Brief:** a new paid Windows clip recorder ("save the last 30 seconds" on a hotkey, like an instant-replay tool), with a phone companion that starts and stops recording over the LAN, and a licence server for activations. One developer, Windows first.

### Step 1: list where each part runs

| Part | Runs on | Hard requirement |
|---|---|---|
| Tray app + settings UI | Windows 10/11 desktop | Under 1% idle CPU, under 80 MB RAM, signed exe |
| Capture and encoding | Inside the tray app | Windows.Graphics.Capture plus hardware encoding (Media Foundation, and a vendor SDK such as AMD AMF for extra encoder settings) |
| Auto-start rules | Inside the tray app | Watches the foreground process, no injection (anti-cheat safe when recording games) |
| Phone companion | Android, later iOS | LAN pairing, start/stop recording, browse saved clips |
| Licence server | Small Linux VPS | Activation, seat limits, signed licence files |
| Landing page + checkout | Browser | Fast, SEO, Paddle or Stripe checkout |
| Build/release scripts | Dev PC and GitHub Actions | Repeatable, fails loudly |

### Step 2: apply the decision guide and the "second language" test

| Part | Pick | Why | Second-language test result |
|---|---|---|---|
| Tray app + UI | C# 14, .NET 10 LTS, WPF | Default; LTS covers the first two sales years | n/a (main language) |
| Capture and encoding | C# via CsWin32 and Media Foundation; **C++ shim only for AMF** | AMF's SDK is built around C++ interfaces rather than a flat C API (**unverified** for the current SDK) | Passes: small C-shaped boundary (5 functions), same CI, measurable need |
| Auto-start rules | C# (`SetWinEventHook` + process names) | No native hooks needed | n/a |
| Phone companion | Kotlin + Compose first | Android is assumed to be the bigger share of the target users (**unverified** assumption, check your own analytics) | Separate repo, not a second language in the desktop repo |
| Licence server | C# ASP.NET Core minimal API | Reuses licence-file signing code and DTOs from the desktop app | Go was the alternative; rejected because shared C# code beats a smaller binary here |
| Landing page | TypeScript (Astro) | Static, fast, free hosting | Separate repo |
| Scripts | PowerShell 7.6 for release; C# file-based apps for anything over 300 lines | Same language as the product | n/a |

### Step 3: write the decision down where the AI will read it

Not run — check before use.

```markdown
<!-- CLAUDE.md (desktop repo) -->
## Languages
- Main: C# 14 on .NET 10 LTS (`net10.0-windows`). Do not retarget to net11.0 without asking.
- Native: `native/AmfShim` is C++20 built with CMake presets + vcpkg. It exports a flat C ABI only
  (see `native/AmfShim/include/amf_shim.h`). No C++ classes cross the boundary.
- No Python, Rust or Node in this repo. Build scripts are PowerShell 7.6 (`build/*.ps1`).

## Commands
- Build: `dotnet build -c Release` then `cmake --build --preset win-release` (native shim)
- Test: `dotnet test` (xUnit v3)
- Publish: `pwsh build/release.ps1 -Version x.y.z`
```

### Step 4: record the shim boundary as code, not prose

Not run — check before use.

```c
// native/AmfShim/include/amf_shim.h — the whole C ABI the C# app sees
#pragma once
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif
// Returns 0 on success, negative AMF-style error code on failure.
__declspec(dllexport) int32_t amf_shim_init(void);
__declspec(dllexport) int32_t amf_shim_encoder_count(int32_t* count);
// bitrate in kbit/s: 1000..100000
__declspec(dllexport) int32_t amf_shim_set_bitrate(int32_t encoderIndex, int32_t kbps);
__declspec(dllexport) int32_t amf_shim_get_bitrate(int32_t encoderIndex, int32_t* kbps);
__declspec(dllexport) void    amf_shim_shutdown(void);
#ifdef __cplusplus
}
#endif
```

```csharp
// src/ClipRecorder.Core/Native/AmfShim.cs
using System.Runtime.InteropServices;

internal static partial class AmfShim
{
    private const string Dll = "AmfShim.dll";

    [LibraryImport(Dll, EntryPoint = "amf_shim_init")]
    internal static partial int Init();

    [LibraryImport(Dll, EntryPoint = "amf_shim_encoder_count")]
    internal static partial int EncoderCount(out int count);

    [LibraryImport(Dll, EntryPoint = "amf_shim_set_bitrate")]
    internal static partial int SetBitrate(int encoderIndex, int kbps);

    [LibraryImport(Dll, EntryPoint = "amf_shim_get_bitrate")]
    internal static partial int GetBitrate(int encoderIndex, out int kbps);

    [LibraryImport(Dll, EntryPoint = "amf_shim_shutdown")]
    internal static partial void Shutdown();
}
```

All parameters are blittable `int32_t`, so there is no marshalling to get wrong. The rules for this kind of boundary are in [[Native Interop - P-Invoke, C++ and Native AOT]] and [[C++ for Apps - CMake, vcpkg and When to Use It]].

### Step 5: re-check in three months

Put a dated line in the project note: "Languages reviewed 2026-11-28. Next review when .NET 11 features are wanted or AMF ships a flat C API." If the C++ shim never grows past five functions, it was the right call. If it keeps growing, consider whether the feature belongs in C# after all.

## Second worked example - a Roblox game with a Discord community bot and a web dashboard

**Brief:** a Roblox simulator game, a Discord bot that links Roblox accounts and announces events, and a small web dashboard where moderators view reports. Two developers.

### Step 1: where each part runs

| Part | Runs on | Mandated language? |
|---|---|---|
| Game server and client | Roblox | **Luau** (no choice) |
| Build, lint and data tooling for the game | Dev machines + CI | Lune (Luau) or Python |
| Discord bot | Node host or container | No — TS (discord.js) or Python/C#/Go libraries all exist |
| Web dashboard | Browser + small API | Browser = **TypeScript**; API language free |
| Game → backend events (purchases, reports) | Roblox `HttpService` → API | API language free |

### Step 2: decide with the fewest languages

- **Luau** for the game, **Lune** for game tooling (it reads place files and shares Luau types; see [[Luau Beyond Roblox - Lune and Standalone Tooling]]).
- **TypeScript on Node 26** for the bot *and* the dashboard API *and* the dashboard UI: one language, one package manager, shared types for payloads (Zod schemas), and the strongest Discord library ecosystem ([[Discord Bots Build Guide]], [[JavaScript Runtimes - Node, Bun and Deno]]).
- **SQL** (Postgres or SQLite) for the bot's and dashboard's data ([[SQL as a Language Cheat Sheet]]).
- Rejected: Python for the bot (fine, but adds a third language and toolchain), Go for the API (good, but no shared types with the dashboard), C# (the team has no .NET code elsewhere in this product).

### Step 3: write the boundaries down

| Boundary | Contract | Test |
|---|---|---|
| Game → API (`HttpService` JSON) | Zod schema in `shared/events.ts`; mirrored Luau `export type` | Lune mock server validates payloads ([[Luau Beyond Roblox - Lune and Standalone Tooling]]); API tests reject bad shapes |
| Bot ↔ API | Same TS types imported from `shared/` | Type check + integration test |
| Roblox account link | OAuth 2.0 with Roblox's Open Cloud (scopes kept minimal) | Manual test + token storage review ([[Discord Bot Security, Permissions and Abuse Prevention]]) |

### Step 4: the agent file

```markdown
## Languages
- Game: Luau (--!strict), Rojo project in /game. Tools: rokit, stylua, selene, lune.
- Bot + API + dashboard: TypeScript on Node 26 LTS, pnpm 12 workspace in /apps and /shared.
- Database: Postgres 18 via compose for dev.
## Commands
- Game check: `./game/check.ps1`
- TS: `pnpm -r typecheck && pnpm -r test`
## Rules
- Event payloads change only in shared/events.ts and game/src/Shared/Events.luau together.
```

Result: three languages (Luau, TypeScript, SQL), each mandated by where the code runs, with a written contract at every boundary.

## Pitfalls

| Mistake | Fix |
|---|---|
| Choosing Electron for an always-on tray utility | Use C# (WPF/WinUI) or Tauri. Electron idles at 100 MB+ |
| Shipping a paid app built with PyInstaller onefile | Build it in C#, or ship onedir, signed, inside an installer |
| Moving a shipped app to an STS .NET just for one feature | Stay on .NET 10 LTS. Use STS for side projects or when the feature is worth the shorter window |
| Leaving apps on .NET 8 or 9 | Both went out of support on 2026-11-10. Move to .NET 10 LTS |
| Adding C++ "for speed" without profiling | Profile first. Spans, `ArrayPool` and native AOT usually close the gap |
| Writing C++ classes across a DLL boundary | Use a flat C ABI. See [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Picking Rust for a CRUD settings app | C# is several times faster to build for that |
| Trusting version numbers from an AI model | Re-check against official release pages. This note is a 2026-11 snapshot |
| Five half-known languages | One main language plus a scripting sidekick |
| Picking the licence server language for binary size | Shared code with the client (licence format, signing) usually matters more than a 10 MB smaller binary |
| Letting a helper language leak into the main repo "temporarily" | Give it its own folder, build preset and CI job on day one, or don't add it |
| Adding a language per component "because it's best for that job" | Each language costs a toolchain, CI job and context switch; justify each with a hard requirement |
| No contract at language boundaries | Shared schema/header/WIT file with tests on both sides |

## FAQ

**Should a new Windows utility start on .NET 10 or .NET 11?**
.NET 10 LTS, supported to November 2028. .NET 11 (STS, GA 2026-11-10) only makes sense if you need C# 15 union types now and will move to .NET 12 LTS within its support window. See [[Modern CSharp Cheat Sheet]].

**Is Rust worth it for a security tool such as a file encryptor or 2FA app?**
Only for the core (key derivation, encryption, file parser) where memory safety pays off, and only if you will keep it as a small flat C ABI or a Tauri backend. A C# version using vetted libraries is a valid first version. See [[Rust for App Developers]] and [[Crypto Libraries - Don't Roll Your Own]].

**Go or C# for the licence server?**
C# if the desktop app already has the licence-file and signing code, because you share it. Go if you want a single small static binary and the server shares nothing with the client. See [[Go for Tools and CLIs]] and [[Licence Server and Activation Backend]].

**Can I write the tray app in Electron or Tauri to reuse web skills?**
Not Electron for an always-on tray tool (100 MB+ idle). Tauri 2 is acceptable since it uses WebView2 and a Rust backend, but you lose direct C# interop with Windows and vendor SDKs. See [[Windows Desktop Stack Picks]].

**When is Python acceptable in a shipped product?**
As a build-time tool, a local AI experiment, or an optional helper process the user installs knowingly. Not as the main paid app, because of packaging and antivirus flags. See [[Python for Tools and Automation]].

**Which language for the phone companion?**
Kotlin + Compose for Android and Swift + SwiftUI for iOS if you want native feel; .NET MAUI or React Native if you want one codebase and accept the trade-offs. See [[Kotlin and Swift for Companion Apps]] and [[Mobile Frameworks]].

**Do I need C++ for an FPS overlay?**
For an in-game overlay with frame-accurate timing, usually yes, or a non-injecting window overlay in C#. Read the anti-cheat rules first in [[Overlays, FPS Counters and Anti-Cheat Safety]] and [[Crosshair Overlay Without Injection]].

**How do I stop an AI assistant mixing languages?**
State the allowed languages and folders in `CLAUDE.md` (see the worked example) and add a CI check that fails if unexpected manifests appear (`package.json`, `Cargo.toml`, `pyproject.toml`). See [[AI Coding Assistant Workflow]].
**What's the minimum tooling a new repo should have in any language?**
A version pin, a lockfile, a formatter, a linter, a test runner and one command that runs all of them, wired into CI and written in `CLAUDE.md`. The tooling matrix above lists the usual choice per language.

**Which language for a Discord bot that sits next to a Roblox game?**
TypeScript on Node LTS is the usual pick (largest Discord library ecosystem, shared types with a web dashboard). Python, C# and Go are fine if the team already uses them. See the second worked example and [[Discord Bots Build Guide]].

## Unverified / changes fast

- Rust 1.100 release on 2026-11-12 (Phoronix only, not seen on the official blog).
- Bun 1.4.x / Anthropic ownership and Deno 2.9 / Cloudflare move: secondary sources only.
- MSVC support level for C++26 reflection and contracts.
- Wails v3 stable release.
- Idle RAM and "Go binaries are flagged more" figures are rough estimates or anecdotes.
- Every version in the status table changes within months. Re-check before writing a store page or spec.
- Node 26 "Lithium" codename and the exact 2026-10-28 LTS date; uv 0.13.7; Astral joining OpenAI (all secondary, 2026-11-28).
- TypeScript 7.1 stable date (planned late November 2026).
- Boundary per-call costs and the Android-first assumption in the worked example are estimates.
- Update 2026-12-01: Rust 1.100 (2026-11-12) is now reported by many secondary outlets (Phoronix, Linuxiac, ostechnix and others) with the never type, core Allocator API parts, Cargo unused-dependency reporting and `wasm32-wasip3` at Tier 2; the official blog post still wasn't retrieved. Godot **4.8** was at beta 4 on 2026-11-18 with stable "Q4 2026 (estimate)" in the docs (secondary + official dev-snapshot posts); stable not confirmed. Python 3.15.0's final announcement on discuss.python.org is dated 2026-10-10.

## Real-world references

- [[Official Documentation Directory]]: the official doc entry points for every language in the table.
- [[Reference Repos - Windows Desktop Apps]]: PowerToys, EarTrumpet and Twinkle Tray show what C# and C++ each do inside real Windows utilities.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: ripgrep (Rust), gh (Go) and Spectre.Console (C#) as CLI references per language.
- [[Reading List - Books for App and Game Developers]]: books for the C#/.NET and architecture side of the decision.
- [[Template - .NET CLI Tool]] and [[Template - Tauri 2 Desktop App]]: ready repos for the two most common "second shape" choices.
- [[Coding Conventions - CSharp, TypeScript and Luau]]: the house style for the three main languages.
- .NET support policy: https://dotnet.microsoft.com/platform/support/policy/dotnet-core
- Node.js release schedule: https://nodejs.org/en/about/previous-releases

## Sources

- https://learn.microsoft.com/en-us/dotnet/csharp/whats-new/csharp-14 — C# 14 ships with .NET 10 (checked 2026-11)
- https://infoq.com/news/2026/11/dotnet-11-release — .NET 11 + C# 15 release, STS, .NET 8/9 end of support (checked 2026-11)
- https://devblogs.microsoft.com/dotnet/csharp-15-union-types/ — C# 15 union types (checked 2026-11)
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ — TS 7.0 on 2026-07-08 (checked 2026-11)
- https://www.infoworld.com/article/4196378/go-based-typescript-7-0-arrives.html — TS 7 speed-ups (checked 2026-11)
- https://nodejs.org/en/blog/release/v26.0.0 — Node 26 dates and LTS schedule (checked 2026-11)
- https://tech-insider.org/bun-vs-node-after-deno-cloudflare-exit-which-runtime-2026/ — Bun/Deno 2026 status, secondary (checked 2026-11)
- https://blog.rust-lang.org/2025/02/20/Rust-1.85.0/ — Rust 2024 edition (checked 2026-11)
- https://blog.rust-lang.org/2026/05/28/Rust-1.96.0/ — Rust 1.96 (checked 2026-11)
- https://phoronix.com/news/Rust-1.100-Released — Rust 1.100 report (checked 2026-11)
- https://python.org/downloads/release/python-3150/ — Python 3.15.0 on 2026-10-09 (checked 2026-11)
- https://docs.python.org/3/whatsnew/3.15.html — Python 3.15 features (checked 2026-11)
- https://go.dev/blog/go1.27 — Go 1.27 on 2026-08-19 (checked 2026-11)
- https://herbsutter.com/2026/03/ — C++26 finalised (checked 2026-11)
- https://www.kitware.com/cmake-4-4-1-available-for-download/ — CMake 4.4.1 (checked 2026-11)
- https://blog.jetbrains.com/kotlin/2026/08/compose-multiplatform-1-12-0/ — Compose Multiplatform 1.12 (checked 2026-11)
- https://docs-preview.wails.io/status/ — Wails status (checked 2026-11)
- https://devblogs.microsoft.com/powershell/announcing-powershell-7-6/ — PowerShell 7.6 LTS (checked 2026-11)
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/ and https://infoq.com/news/2026/11/typescript-7-1-beta — TS 7.1 beta and split API (checked 2026-11-28)
- https://bun.com/blog/bun-v1.4 — Bun 1.4, Rust rewrite, 2026-08-20 (search result, checked 2026-11-28)
- https://deno.com/blog/v2.9 — Deno 2.9 features (search result, checked 2026-11-28)
- https://www.linuxcompatible.org/story/nodejs-26130-lithium-reaches-lts-support-through-april-2029/ — Node 26.13.0 LTS report, secondary (checked 2026-11-28)
- https://github.blog/open-source/git/highlights-from-git-2-56/ — Git 2.56 highlights (search result, checked 2026-11-28)
- https://newreleases.io/project/pypi/uv/release/0.13.6 — uv 0.13.x dates, secondary (checked 2026-11-28)
- https://simonwillison.net/tags/astral/ — Astral joining OpenAI report (checked 2026-11-28)
- https://phoronix.com/news/Rust-1.100-Released and https://linuxiac.com/?p=223025 — Rust 1.100 on 2026-11-12 (secondary, search result 2026-12-01)
- https://godotengine.org/article/dev-snapshot-godot-4-8-beta-4/ — Godot 4.8 beta 4 (search result 2026-12-01)
- https://discuss.python.org/t/python-3-15-0-final-is-here/109415 — Python 3.15.0 final announcement (search result 2026-12-01)

## Related
- [[Java for Plugins, Mods and Services]]: when Java is the required language (Minecraft, JVM SDKs)
- [[Languages & Tooling MOC]]
- [[Modern CSharp Cheat Sheet]] · [[TypeScript Essentials for Apps]] · [[Rust for App Developers]] · [[Python for Tools and Automation]]
- [[C++ for Apps - CMake, vcpkg and When to Use It]] · [[Go for Tools and CLIs]] · [[JavaScript Runtimes - Node, Bun and Deno]] · [[Luau Beyond Roblox - Lune and Standalone Tooling]]
- [[Native Interop - P-Invoke, C++ and Native AOT]]
- [[Kotlin and Swift for Companion Apps]] · [[WebAssembly for App Developers]] · [[SQL as a Language Cheat Sheet]] · [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]]
- [[Windows Desktop Stack Picks]] · [[Choosing an App Stack]] · [[Game Engine Picker]]
- [[App Building Hub]]
- [[Discord Bots Build Guide]]
- [[Luau Beyond Roblox - Lune and Standalone Tooling]]
- [[Dart Essentials for Flutter Apps]] · [[Kotlin Multiplatform Shared Modules in Practice]] — the two main cross-platform mobile routes
- [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]] — when a feature needs the GPU
