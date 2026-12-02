---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, moc]
source: claude-chat
cssclasses: [sec-languages]
type: moc
summary: "Map of the Languages & Tooling section: which language to use, cheat sheets for C#, TypeScript, Rust, Python, Go, C++, Java, Kotlin/Swift (plus Kotlin Multiplatform), Dart, SQL, bash, shader languages, GPU compute and standalone Luau, and the tooling around them (package managers, task runners and toolchain pinning, linters and formatters, test runners, Docker and dev containers, WebAssembly, code generation, Git, IDEs, PowerShell, AI agents, debugging, profiling, regex, code reading)."
use-when: ["choosing a language for a new app, tool, game or service", "starting a project and needing setup commands for a language", "looking for the right debugging or profiling tool", "setting up a repo for Claude Code or another AI agent", "finding which note covers a build, release or scripting task"]
stack: [csharp, dotnet, typescript, rust, python, go, cpp, java, luau, kotlin, swift, sql, hlsl, wgsl, docker, powershell, bash, git]
level: beginner
verified: 2026-11-28
---

# Languages & Tooling MOC

The languages, toolchains and daily habits behind every app in this vault. As of 2026-11-28, every note in the section has a `## Worked example` applied to a rotating set of example projects (Windows tray tools such as a clipboard history, focus timer or audio switcher, a reading-list browser extension, a 2FA authenticator and file encryptor, licence servers, Roblox and Godot game tooling), a `## FAQ` and a `## Real-world references` list pointing into the [[Reference Library MOC]] and the [[AI Build Kit MOC]]. **C# 14 on .NET 10 LTS comes first.** TypeScript, Rust, Python, Go, C++ and Luau follow, along with the tools around them: package managers, Git, IDEs, PowerShell, AI agents, debuggers, profilers and regex. Version facts were checked on 2026-11-27; the Kotlin/Swift, SQL, WebAssembly, shader, test-runner, Docker and Lune rows on 2026-11-28. Anything marked **unverified** in a note still needs checking against the official source. **Update 2026-12-01:** 23 of the 26 notes gained a "What great looks like" quality bar, an "Idiomatic vs AI-typical" comparison and/or "Common AI mistakes" table, and (for 22 of them) a second worked example in a different kind of project (Discord bot, SaaS API, mobile app, indie game, browser extension, CLI, Roblox tooling). [[Rust for App Developers]] and [[AI Coding Assistant Workflow]] were not expanded in that pass (already the longest notes).

> [!summary] TL;DR
> - Start with [[Language Picker for App Makers]]. The default is C# on .NET 10 LTS for anything that ships on Windows. Other languages only join when they earn their place.
> - Every language has a cheat sheet that covers setup commands, an idiom table, common compiler errors with fixes, testing, and packaging or publishing.
> - Your release pipeline is [[Package Managers and Build Tools]], [[Git and GitHub Workflow for a Solo Dev]] and [[Terminal and PowerShell Productivity]].
> - When something breaks, use [[Debugging Techniques]]. When something is slow, use [[Profiling CPU and Memory]]. Measure first, then fix.
> - Before an AI agent touches a repo, read [[AI Coding Assistant Workflow]]. It covers CLAUDE.md, rules, skills, hooks, subagents and the review habits.

## Use this note when

- You need to find which note in this section answers a question about a language or a tool.
- You are starting a new build and want a reading order.
- For UI framework choice (WPF, WinUI 3, Avalonia, Tauri, Electron), go to [[Windows Desktop Stack Picks]] and [[Choosing an App Stack]] instead. For Roblox-specific Luau, go to [[Roblox Development MOC]].

## Start here

1. [[Language Picker for App Makers]]: pick the language from where the code runs.
2. The cheat sheet for that language: [[Modern CSharp Cheat Sheet]], [[TypeScript Essentials for Apps]], [[Rust for App Developers]], [[Python for Tools and Automation]], [[Go for Tools and CLIs]] or [[C++ for Apps - CMake, vcpkg and When to Use It]].
3. [[Editors and IDE Setup]]: get the IDE, extensions and `.editorconfig` right once.
4. [[Git and GitHub Workflow for a Solo Dev]] and [[Package Managers and Build Tools]]: repo, lockfiles, CI and releases.
5. [[AI Coding Assistant Workflow]]: set up the repo for agents before the first big AI change.
6. Keep [[Debugging Techniques]] and [[Profiling CPU and Memory]] open while you build.

## All notes in this section

### Choosing and learning languages

| Note | What it gives you |
|---|---|
| [[Language Picker for App Makers]] | Which language for each kind of app, tool, game or service (C# first), with November 2026 versions, selling concerns, a cost-of-crossing-languages table, a learning order, and a worked pick for an example clip recorder + companion app + licence server; plus a per-language tooling matrix (pin, package manager, formatter, linter, tests, debugger, profiler incl. Kotlin, Swift and GDScript), common AI mistakes in language choice, and a second pick for a Roblox game + Discord bot + web dashboard |
| [[Modern CSharp Cheat Sheet]] | C# 14 / .NET 10 LTS language and SDK cheat sheet: features with examples, C# 15 (STS) preview, project setup, packages, compiler errors and fixes, async rules, testing and publishing; worked example: a per-app profile store for a tray audio switcher (run on SDK 10.0.404); plus an idiomatic-vs-AI-typical C# table, common AI mistakes, and a .NET 10 minimal-API SaaS endpoint (TypedResults, ProblemDetails, rate limiting) |
| [[TypeScript Essentials for Apps]] | TypeScript 7 (Go compiler, 7.0.2 is npm `latest`, 7.1 beta with the split API), a tsconfig for each kind of app, a syntax and type cheat sheet, compiler errors with fixes, test, lint (Biome 2.6) and publish setup; plus a quality bar, idiomatic-vs-AI-typical TS and the TS 7 + typescript-eslint install traps |
| [[JavaScript Runtimes - Node, Bun and Deno]] | Which JS runtime for each job in 2026 (Node 26.13 LTS "Lithium", Bun 1.4 Rust rewrite, Deno 2.9), version pinning on Windows, TS support, test runners, single-executable builds (`--build-sea`); plus idiomatic Node 26 vs outdated patterns, AI mistakes, and a production Discord-bot process (config validation, graceful SIGTERM shutdown, health check, Dockerfile) |
| [[Rust for App Developers]] | Rust for a C# developer: when it's worth it, Windows toolchain, 2024 edition, Rust 1.100 notes, ownership and idiom tables, compiler errors, testing, Tauri 2, egui, calling Rust from C#; worked example: a file-encryptor core parser with Argon2id and XChaCha20 behind a C ABI |
| [[Python for Tools and Automation]] | Python 3.14/3.15 as the scripting sidekick: uv 0.13, typing and idioms, ruff/pytest, Windows errors, packaging; worked example: a release script (SHA256SUMS, manifest, CSV to Luau) with passing pytest tests; plus idiomatic-vs-AI-typical Python, debugging recipes, and an async uptime checker (httpx, TaskGroup, respx tests) |
| [[Go for Tools and CLIs]] | Go 1.27 for licence servers, CLIs and small services: setup, a syntax cheat sheet against C#, concurrency, the standard library, testing, cross-compiling; worked example: seat-limited activation with a signed licence token; plus idiomatic-vs-AI-typical Go and a cross-platform download CLI with signal-aware shutdown and GoReleaser |
| [[C++ for Apps - CMake, vcpkg and When to Use It]] | When to reach for C++ (overlays, hooks, DirectX, vendor SDKs, hot DLLs) and how: MSVC or clang-cl, CMake presets, vcpkg, modern idioms, WIL/ComPtr, a C ABI DLL, sanitizers, tests; worked example: an NVIDIA GPU-temperature wrapper DLL with GoogleTest and C# bindings; plus a quality bar, idiomatic C++23 vs 'C with classes', CMake mistakes, debugging recipes and a cross-platform CLI with ASan presets and a CI matrix |
| [[Luau Beyond Roblox - Lune and Standalone Tooling]] | Luau outside Studio: Lune 0.11 scripts, Lute, the luau CLI and analyzer, luau-lsp, StyLua, Selene, Darklua, Rokit, Wally and pesde, a common-errors table and a `lune run check` script that validates a Rojo project; plus idiomatic Luau vs Lua 5.1 habits and a Lune mock server for testing a game's HttpService calls |
| [[Kotlin and Swift for Companion Apps]] | Kotlin + Jetpack Compose and Swift + SwiftUI for a C# dev: syntax tables, Android Studio/Xcode setup, a screen in each, OpenAPI clients for an ASP.NET Core backend, LAN pairing, common errors; worked example: an audio-switcher phone remote sharing one contract across C#, Kotlin and Swift; plus idiomatic-vs-AI-typical Kotlin/Swift (Compose/StateFlow, @Observable, Swift 6) and a Ktor webhook receiver with constant-time HMAC checks |
| [[Kotlin Multiplatform Shared Modules in Practice]] | KMP in late 2026 (Kotlin 2.4, Compose Multiplatform 1.10, Swift export still Alpha): what to share, source-set layout, Gradle catalog, Ktor + kotlinx.serialization + SQLDelight, interfaces vs expect/actual, Swift interop with SKIE, shipping via direct integration or XCFramework Swift packages, tests and macOS CI; worked examples: a gaming companion app sharing its API client, and an offline habit tracker on Compose MP *(new 2026-12-01)* |
| [[Dart Essentials for Flutter Apps]] | Dart 3.11–3.14 for Flutter and CLIs: null safety without `!`, records and patterns, sealed classes and class modifiers, extension types, primary constructors (stable in 3.13), async/Streams/isolates, JSON by patterns vs codegen, strict analysis options, a C#/TS/Kotlin translation table; worked examples: typed sealed state in a companion app and a release-notes CLI *(new 2026-12-01)* |
| [[SQL as a Language Cheat Sheet]] | Joins and anti-joins, CTEs, window functions, upserts and MERGE, JSON columns, index-aware queries, keyset pagination, job-queue locking, Postgres 19 vs SQLite; worked example: licence-server seat-limit activation SQL (run on SQLite 3.53.4); plus a query review checklist, MySQL/SQL Server syntax traps, slow-query recipes, and Discord-bot XP, leaderboard (RANK) and streak (gaps-and-islands) SQL |
| [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] | HLSL, GLSL, WGSL and Godot shaders side by side: translation table, the same effect in each, binding and layout rules, DXC/glslang/SPIRV-Cross/naga/Slang, RenderDoc and PIX; worked example: a colour-boost filter shader ported to three languages with fixed expected values; plus Godot 3→4 and URP syntax traps and a Unity URP dissolve shader for a mobile game |
| [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]] | When GPU compute pays off and how: ComputeSharp (C# → DX12), WebGPU and wgpu (WGSL), CUDA 13 with cuda.core and CuPy, Windows ML/ONNX Runtime (DirectML now legacy), Godot and Unity compute; execution model, transfer costs, CPU fallbacks, vendor test matrix; worked examples: a screenshot-tool GPU blur and a 200k-particle WebGPU browser game *(new 2026-12-01)* |
| [[WebAssembly for App Developers]] | When Wasm is worth it; Rust → Wasm with wasm-bindgen/wasm-pack, C# → Wasm with Blazor, JSExport and componentize-dotnet, WASI 0.2/0.3 components with WIT, Wasm plugin hosts in .NET; plus a quality bar, chatty-boundary anti-patterns and one Rust rules crate shared by a Discord Activity client and its Node server |
| [[Native Interop - P-Invoke, C++ and Native AOT]] | Calling Win32, COM, C/C++ and Rust from C# safely (LibraryImport, CsWin32, SafeHandle, callbacks), native AOT publishing (incl. the `vswhere.exe` MSB3073 fix), and a gamma-ramp probe that detects when the API isn't available; plus idiomatic LibraryImport vs DllImport habits, cross-platform type traps (`CLong`, UTF-8) and a .NET CLI shipping a Rust library per RID |
| [[Java for Plugins, Mods and Services]] | Modern Java (JDK 25 LTS, Java 26) where it is required or best: Minecraft Paper plugins and Fabric/NeoForge mods (Minecraft 26.1+ needs Java 25), game-server tooling, small JVM services; Gradle 9 toolchains, a C#/TS/Kotlin translation table, records, sealed types, pattern matching, virtual threads, JSpecify + NullAway, JUnit, jlink/jpackage, main-thread rules for plugins; worked examples: a non-blocking Discord bridge plugin and a jpackage'd log analyser *(new 2026-12-01)* |

### Building and shipping

| Note | What it gives you |
|---|---|
| [[Package Managers and Build Tools]] | Every package manager and build tool side by side: manifests, lockfiles, equivalent commands, CI caching, publishing and supply-chain settings (pnpm 12 `allowBuilds`, minimum release age); plus Gradle/SwiftPM/Godot/Unity rows, common AI install mistakes, and a locked-down Android Gradle build (version catalog, verification metadata, Renovate cool-down) |
| [[Code Generation - Source Generators, Schemas and API Clients]] | C# incremental source generators (complete example), OpenAPI → TS/.NET/Python clients (openapi-typescript, Hey API, Kiota, NSwag), JSON Schema, Protobuf/buf, sqlc/SQLDelight, Roblox Zap/Blink IDLs; determinism, commit-or-generate rules, drift and breaking-change checks; worked examples: one OpenAPI contract for web, mobile and CLI, and a Roblox game moving to an IDL *(new 2026-12-01)* |
| [[Linters and Formatters Across Languages]] | One table of formatter + linter + type checker for every language (dotnet format/analyzers, Biome 2 vs ESLint 10 + Prettier 3.9, Ruff, rustfmt/Clippy, golangci-lint v2, clang-tidy, ktlint/detekt, SwiftLint, StyLua/Selene, gdtoolkit, ShellCheck/shfmt, sqlfluff), copy-paste configs, a mixed-repo justfile, pre-commit and CI, legacy baselines and ratchets, rules that catch AI-written code *(new 2026-12-01)* |
| [[Task Runners and Toolchain Pinning - mise, just, Task and Make]] | Pin toolchains with ecosystem files + mise, give every repo the same `setup/dev/build/test/lint/fmt/ci` menu with just, Task, mise tasks or native scripts, Windows-safe recipes, CI that calls the same entry point, Turborepo/Nx for monorepos, and the commands block for AGENTS.md/CLAUDE.md; worked examples: an extension + Go API repo and a Roblox Rokit/Rojo toolchain *(new 2026-12-01)* |
| [[Git and GitHub Workflow for a Solo Dev]] | Solo Git and GitHub setup: config, `.gitattributes`, trunk branching with self-PRs, signed commits, rulesets, CI and release workflows, LFS, worktrees, undo cheat sheet, Git 2.56 additions, and a tag-to-release worked example; plus idiomatic vs AI-typical Git, dangerous AI suggestions, and a two-person Godot repo with LFS file locking |
| [[Test Runners per Language Compared]] | Run, filter, watch and coverage commands for .NET (VSTest vs MTP), Vitest, pytest, cargo/nextest, Go, Luau and C++/CTest, one GitHub Actions workflow for a mixed repo, and a guard that fails CI when zero tests ran; plus Kotlin, Swift Testing and GDScript (GUT) runners, idiomatic vs AI-typical tests, and shared JSON test cases run on Kotlin and Swift |
| [[Docker and Dev Containers for Local Development]] | Docker Desktop vs Podman/Rancher/WSL2 Docker on Windows, `.wslconfig`, a compose.yaml for Postgres, Valkey and Mailpit, devcontainer.json for VS Code and Rider, Windows errors and fixes; plus current Compose idioms (no `version:`, healthy `depends_on`), AI mistakes, and a SaaS repo with Compose Watch and a debuggable containerised API |

### Daily environment

| Note | What it gives you |
|---|---|
| [[Editors and IDE Setup]] | Visual Studio 2026, Rider and VS Code per language, licensing for paid apps, shortcuts, extensions, launch.json/tasks.json/.editorconfig files; plus editor/LSP rows for Go, Kotlin, Swift, GDScript, SQL and shaders, AI-assistant rule files (CLAUDE.md, AGENTS.md, Copilot, Cursor), and a Godot GDScript + C# VS Code setup |
| [[Terminal and PowerShell Productivity]] | PowerShell 7.6 LTS scripting: profile, modules, script structure, error handling, Pester 5 (not the inbox 3.4), parallelism, dev-box setup with winget, bash-to-PowerShell table, a release script that fails loudly; plus idiomatic vs AI-typical PowerShell, safe bash for CI (`set -euo pipefail`, shellcheck), and a Roblox repo check script run on Windows and Linux CI |
| [[Bash and POSIX Shell Scripting for CI, Containers and Servers]] | When bash is the right tool and when to switch; strict-mode template with ERR/EXIT traps, `set -e` holes, quoting and arrays, POSIX sh vs bash vs zsh vs BusyBox, retries/locks/atomic writes, complete Docker entrypoint, VPS deploy-with-rollback and Postgres backup + systemd timer scripts, GitHub Actions injection, GNU vs BSD and Git Bash traps, ShellCheck/shfmt/bats *(new 2026-12-01)* |
| [[AI Coding Assistant Workflow]] | Setting up a repo for Claude Code and similar agents (CLAUDE.md, rules, skills, subagents, hooks, settings, MCP, plugins, worktrees), the review habits that keep AI-written code safe to sell, and a tested hook that blocks edits to crypto and licensing folders |

### Finding and fixing problems

| Note | What it gives you |
|---|---|
| [[Debugging Techniques]] | Breakpoints, logging, dumps with dotnet-dump, WinDbg and Time Travel Debugging, ProcMon, debugging Node/TS, Rust, Python and Luau, and a worked hang-in-the-tray-app investigation; plus Go (Delve), Android/iOS, GDScript and MV3 extension recipes, common AI debugging mistakes, and a worked MV3 service-worker state-loss bug |
| [[Profiling CPU and Memory]] | dotnet-counters, dotnet-trace, VS profiler, PerfView, WPR/WPA, PresentMon, profilers for other languages (incl. Python 3.15's sampling profiler), GC settings, idle budgets for tray apps, a measured polling-vs-events allocation example, a report template; plus Go pprof, Android/iOS and Godot profilers, common AI performance mistakes, and a Node API memory leak found with heap-snapshot comparison |
| [[Regex and Text Processing Cheat Sheet]] | Regex syntax, flavour differences (Python 3.15 rejects `(?<name>)`), ReDoS defences, reusable patterns, replacement syntax per tool, a terminal text toolbox, Lua/Luau patterns; plus idiomatic vs AI-typical regex (giant email patterns, JS `/g` state) and a tested log-redaction filter for a Node service |

### Learning from others

| Note | What it gives you |
|---|---|
| [[Reading Other People's Code]] | A 60-minute method for an unfamiliar repo, entry points per language, history tools, reading generated or minified code, AI-assisted repo maps, licence rules for paid apps, repos to study, and a worked reading plan for an open-source tray app; plus entry points for Android, iOS, Godot, Unity and Discord bots, signals of unreviewed AI-generated code, and a worked read of a Godot game's save/migration system |

## Build Kit and Reference Library pointers

Use these alongside the language notes; each language note's `## Real-world references` lists the specific ones for that topic.

| Need | AI Build Kit | Reference Library |
|---|---|---|
| Everyday code recipes | [[Cookbook - CSharp Everyday Tasks]], [[Cookbook - TypeScript and Node Everyday Tasks]], [[Cookbook - Python Automation Recipes]], [[Cookbook - Luau and Roblox Recipes]], [[Cookbook - Win32 and P-Invoke for Desktop Apps]] | [[Official Documentation Directory]] (primary docs per language and tool) |
| Starting a project | [[Template - .NET CLI Tool]], [[Template - WPF Tray Utility]], [[Template - TypeScript Monorepo]], [[Template - Tauri 2 Desktop App]], [[Template - Roblox Rojo Project]], [[Template - ASP.NET Core API]] | [[Reference Repos - Windows Desktop Apps]], [[Reference Repos - Developer Tools, Editors and AI Apps]] |
| Build and runtime errors | [[Errors and Fixes - .NET Build and Runtime]], [[Errors and Fixes - TypeScript, Node and Web Builds]], [[Errors and Fixes - Git, CI and Windows Packaging]], [[Errors and Fixes - Roblox and Luau]] | [[Postmortems - Supply Chain and Update Failures]] |
| Conventions and supply chain | [[Coding Conventions - CSharp, TypeScript and Luau]], [[Git Conventions and Templates]], [[Dependency and Supply-Chain Hygiene]], [[Secure Coding Quick Checks by Stack]] | [[Standards, RFCs and Specs Every App Developer Meets]] |
| Working with AI agents | [[CLAUDE.md and AGENTS.md Templates per Project Type]], [[Agentic Coding Workflow - Plan, Build, Verify]], [[Reviewing AI-Generated Code Checklist]], [[Giving AI the Right Context]] | [[Reference Repos - Developer Tools, Editors and AI Apps]] |
| Learning further | [[Software Development Glossary]], [[Numbers Every Developer Should Know]] | [[Reading List - Books for App and Game Developers]], [[Talks, Courses and Channels Worth Your Time]], [[Reference Repos - Roblox and Luau]] |

## If you are building X, read A → B → C

| Building | Reading path |
|---|---|
| A Windows tray or gaming utility (clipboard history, audio switcher, focus timer, hotkeys) | [[Language Picker for App Makers]] → [[Modern CSharp Cheat Sheet]] → [[Native Interop - P-Invoke, C++ and Native AOT]] → [[Profiling CPU and Memory]] (idle budget) → [[Git and GitHub Workflow for a Solo Dev]] |
| An overlay, FPS counter or hook DLL | [[C++ for Apps - CMake, vcpkg and When to Use It]] → [[Native Interop - P-Invoke, C++ and Native AOT]] → [[Debugging Techniques]] (WinDbg, native dumps) → [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| A security app (2FA authenticator or file encryptor: desktop + crypto core) | [[Modern CSharp Cheat Sheet]] → [[Rust for App Developers]] (if a Rust core) → [[Native Interop - P-Invoke, C++ and Native AOT]] → [[AI Coding Assistant Workflow]] (keep crypto human-owned) → [[Package Managers and Build Tools]] (supply chain) |
| A browser extension (tab manager, reading list) | [[TypeScript Essentials for Apps]] → [[JavaScript Runtimes - Node, Bun and Deno]] (tooling) → [[Regex and Text Processing Cheat Sheet]] (URL matching) → [[Browser Extensions Build Guide]] |
| A Tauri app | [[Rust for App Developers]] → [[TypeScript Essentials for Apps]] → [[Package Managers and Build Tools]] → [[Editors and IDE Setup]] |
| A CLI tool to sell or give away | [[Language Picker for App Makers]] → [[Go for Tools and CLIs]] or [[Modern CSharp Cheat Sheet]] (native AOT) or [[Rust for App Developers]] → [[Package Managers and Build Tools]] → [[CLI Tools Build Guide]] |
| A licence, update or sync server | [[Go for Tools and CLIs]] or [[Modern CSharp Cheat Sheet]] → [[Git and GitHub Workflow for a Solo Dev]] (CI) → [[Profiling CPU and Memory]] → [[Choosing a Backend as a Solo Dev]] |
| A Discord bot or Node service | [[JavaScript Runtimes - Node, Bun and Deno]] → [[TypeScript Essentials for Apps]] → [[Debugging Techniques]] → [[Discord Bots Build Guide]] |
| A Minecraft server plugin or mod | [[Java for Plugins, Mods and Services]] → [[Game Mods and Modding Tools Build Guide]] → [[Linters and Formatters Across Languages]] (Spotless, Error Prone) → [[Game Server Admin Panels and Dedicated Server Tools Build Guide]] |
| A deploy, backup or CI script for a VPS-hosted bot or API | [[Bash and POSIX Shell Scripting for CI, Containers and Servers]] → [[Docker and Dev Containers for Local Development]] → [[Deploying Backends Docker PaaS and VPS]] → [[Backups and Disaster Recovery]] |
| Any multi-language repo (or one an AI agent works in) | [[Task Runners and Toolchain Pinning - mise, just, Task and Make]] → [[Linters and Formatters Across Languages]] → [[Test Runners per Language Compared]] → [[AI Coding Assistant Workflow]] |
| A Roblox game with outside-Studio tooling | [[Luau Language Essentials]] → [[Luau Beyond Roblox - Lune and Standalone Tooling]] → [[Regex and Text Processing Cheat Sheet]] (Lua patterns) → [[Roblox Dev Tooling]] |
| Build, release and asset scripts | [[Terminal and PowerShell Productivity]] → [[Python for Tools and Automation]] → [[Luau Beyond Roblox - Lune and Standalone Tooling]] (Roblox assets) → [[Git and GitHub Workflow for a Solo Dev]] |
| Any project with an AI agent doing the coding | [[AI Coding Assistant Workflow]] → [[Git and GitHub Workflow for a Solo Dev]] (branches, worktrees) → [[Reading Other People's Code]] (verify what it wrote) → [[Working with AI Coding Assistants]] |
| Fixing a slow or crashing shipped app | [[Debugging Techniques]] → [[Profiling CPU and Memory]] → [[Bug Triage Repro and Crash Dumps]] |
| A phone companion to a desktop app | [[Kotlin and Swift for Companion Apps]] → [[Mobile Frameworks]] (native or not) → [[Push Notifications and Deep Links]] → [[Shipping to the App Stores]] · shared logic: [[Kotlin Multiplatform Shared Modules in Practice]] or [[Dart Essentials for Flutter Apps]] |
| A backend with a real database | [[Docker and Dev Containers for Local Development]] → [[SQL as a Language Cheat Sheet]] → [[Schema Design Indexes and Migrations]] → [[Test Runners per Language Compared]] |
| A fast web tool (image, parsing, simulation) | [[WebAssembly for App Developers]] → [[Rust for App Developers]] → [[TypeScript Essentials for Apps]] → [[Web Performance and Core Web Vitals]] · GPU: [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]] |
| A shader for an overlay, WebGPU tool or Godot game | [[Shaders and VFX Basics]] → [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] → [[Game Maths Essentials]] → [[Performance and Profiling in Engines]] |
| An indie game in Godot or Unity (code, shaders, team repo) | [[Language Picker for App Makers]] → [[Editors and IDE Setup]] (Godot + VS Code) → [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] → [[Git and GitHub Workflow for a Solo Dev]] (LFS locking) → [[Test Runners per Language Compared]] (GUT) |
| A SaaS web backend | [[Modern CSharp Cheat Sheet]] (minimal API) or [[JavaScript Runtimes - Node, Bun and Deno]] → [[Docker and Dev Containers for Local Development]] (Compose Watch) → [[SQL as a Language Cheat Sheet]] → [[Profiling CPU and Memory]] (leaks) → [[Regex and Text Processing Cheat Sheet]] (log redaction) · clients: [[Code Generation - Source Generators, Schemas and API Clients]] |
| A Flutter app | [[Dart Essentials for Flutter Apps]] → [[Template - Flutter App]] → [[Mobile App Build Walkthrough with Flutter]] → [[Code Generation - Source Generators, Schemas and API Clients]] (API client) |
| Android + iOS apps sharing Kotlin logic | [[Kotlin and Swift for Companion Apps]] → [[Kotlin Multiplatform Shared Modules in Practice]] → [[Test Runners per Language Compared]] → [[Testing Mobile Companion Apps]] |
| A GPU-accelerated image, simulation or ML feature | [[Profiling CPU and Memory]] (prove the bottleneck) → [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]] → [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] → [[Local and On-Device Models on Windows]] (models) |

## Decision guide

| If you need… | Read |
|---|---|
| "Which language?" | [[Language Picker for App Makers]] |
| A command to add a package, lock dependencies or publish | [[Package Managers and Build Tools]] |
| A C# syntax reminder or a compiler error fix | [[Modern CSharp Cheat Sheet]] |
| To call a Win32 or vendor DLL from C# | [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Node vs Bun vs Deno | [[JavaScript Runtimes - Node, Bun and Deno]] |
| A one-off script | [[Terminal and PowerShell Productivity]], [[Python for Tools and Automation]], or C# file-based apps in [[Modern CSharp Cheat Sheet]] |
| A hang, crash or leak | [[Debugging Techniques]] |
| High idle CPU or memory growth | [[Profiling CPU and Memory]] |
| To match or replace text | [[Regex and Text Processing Cheat Sheet]] |
| To understand a dependency or an open-source app | [[Reading Other People's Code]] |
| The test, watch or coverage command for a language | [[Test Runners per Language Compared]] |
| Local Postgres/Redis, or a reproducible dev environment | [[Docker and Dev Containers for Local Development]] |
| A formatter or linter for a language, or one lint command for a mixed repo | [[Linters and Formatters Across Languages]] |
| Pinned tool versions and one `setup`/`test`/`lint` command per repo | [[Task Runners and Toolchain Pinning - mise, just, Task and Make]] |
| A bash script that must not break (entrypoint, deploy, backup, CI step) | [[Bash and POSIX Shell Scripting for CI, Containers and Servers]] |
| Java for a Minecraft plugin/mod or a JVM codebase | [[Java for Plugins, Mods and Services]] |
| A query with window functions, upserts or JSON | [[SQL as a Language Cheat Sheet]] |
| Kotlin or Swift syntax as a C# dev | [[Kotlin and Swift for Companion Apps]] |
| Rust or C# in the browser, or sandboxed plugins | [[WebAssembly for App Developers]] |
| To port a shader between HLSL, GLSL, WGSL and Godot | [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] |

## Versions snapshot (checked 2026-11-27)

| Thing | State | Detail in |
|---|---|---|
| C# / .NET | C# 14 on .NET 10 LTS. .NET 11 + C# 15 (STS) GA 2026-11-10. .NET 8 and 9 reached end of support 2026-11-10 | [[Modern CSharp Cheat Sheet]] |
| TypeScript | 7.0 (Go-based compiler) stable since 2026-07-08. No stable compiler API until 7.1 | [[TypeScript Essentials for Apps]] |
| Node.js | 26 released 2026-05-05, LTS from October 2026. From 27, one major per year | [[JavaScript Runtimes - Node, Bun and Deno]] |
| Rust | 2024 edition. 1.96 confirmed (2026-05-28). 1.100 reported 2026-11-12 (**unverified** on the official blog) | [[Rust for App Developers]] |
| Python | 3.15.0 released 2026-10-09 (python.org forum announcement dated 2026-10-10). 3.14 since 2025-10-07 | [[Python for Tools and Automation]] |
| Go | 1.27 released 2026-08-19 (generic methods, encoding/json/v2) | [[Go for Tools and CLIs]] |
| C++ | C++26 approved March 2026. MSVC support partial (**unverified**) | [[C++ for Apps - CMake, vcpkg and When to Use It]] |
| PowerShell | 7.6 LTS (GA 2026-03-18, on .NET 10) | [[Terminal and PowerShell Productivity]] |
| Git | 2.55 (2026-06-29) and 2.56 (around end of September 2026). A 2.98 / 2.99 numbering plan before 3.0 was reported (**unverified**) | [[Git and GitHub Workflow for a Solo Dev]] |
| Kotlin / Swift | Kotlin 2.4.20 (2026-09-07), 2.5.0-RC (2026-11-11). Swift 6.4 with Xcode 27 (2026-09-14/15) | [[Kotlin and Swift for Companion Apps]] |
| PostgreSQL | 19 released 2026-11-19 (`GROUP BY ALL`, SQL/PGQ) | [[SQL as a Language Cheat Sheet]] |
| WASI | 0.3.0 ratified 2026-06-11 (native async), 0.3.1 on 2026-08-06 | [[WebAssembly for App Developers]] |
| Lune | 0.11.1 (2026-10-21, HTTPS security fix) | [[Luau Beyond Roblox - Lune and Standalone Tooling]] |
| Shaders | Shader Model 6.9 current; SM 7 (SPIR-V) not shipped as of 2026-02 | [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] |

Updates checked 2026-11-28:

| Thing | State | Detail in |
|---|---|---|
| TypeScript | 7.0.2 is npm `latest`; 7.1 beta (announced 2026-10-20) adds the stable split compiler API; 7.1 stable expected late November (**unverified**) | [[TypeScript Essentials for Apps]] |
| Node.js | 26.13.x is Active LTS ("Lithium") since 2026-10-28 | [[JavaScript Runtimes - Node, Bun and Deno]] |
| Bun / Deno | Bun 1.4 (2026-08-20, core rewritten in Rust); Deno 2.9 (`deno desktop` experimental) | [[JavaScript Runtimes - Node, Bun and Deno]] |
| pnpm / Biome | pnpm 12.23.0 (`allowBuilds`); Biome 2.6.9 (`"preset": "recommended"`, Markdown/YAML/SCSS) | [[Package Managers and Build Tools]] |
| Rust | 1.100.0 on 2026-11-12 (never type `!` stable), from secondary sources (**unverified** on the official blog) | [[Rust for App Developers]] |
| uv | 0.13.7 (2026-11-03, secondary source); Astral reported joining OpenAI (2026-07) | [[Python for Tools and Automation]] |
| Git | 2.56 is newest (late September 2026: `git add --resolved`, `git branch --delete-merged`); no 2.57 found | [[Git and GitHub Workflow for a Solo Dev]] |
| Visual Studio | 2026 version 18.12.0 on 2026-11-10 (secondary source, **unverified**) | [[Editors and IDE Setup]] |

Updates checked 2026-12-01:

| Thing | State | Detail in |
|---|---|---|
| Rust | 1.100 (2026-11-12) now reported by many secondary outlets; adds `wasm32-wasip3` at Tier 2 per the same reports (official post still not retrieved, **unverified**) | [[Rust for App Developers]], [[WebAssembly for App Developers]] |
| Godot | 4.8 beta 4 on 2026-11-18; stable estimated Q4 2026 (not confirmed on 2026-12-01) | [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] |

## Remaining gaps

The 2026-11-27 gap list (Kotlin/Swift, test runners, Docker, WebAssembly, SQL, shader languages, Lune re-check) was filled on 2026-11-28. Still open:

- ~~Kotlin Multiplatform in depth~~ and ~~GPU compute~~: filled on 2026-12-01 by [[Kotlin Multiplatform Shared Modules in Practice]] and [[GPU Compute for App Features - Compute Shaders, CUDA and Windows ML]]. Re-check Swift export status (Alpha in Kotlin 2.4) and WebGPU platform coverage when revisiting.
- Also added 2026-12-01: [[Dart Essentials for Flutter Apps]] (Dart had no language note) and [[Code Generation - Source Generators, Schemas and API Clients]] (no note covered source generators or API client generation). All four have **Not run** code.
- ~~Linters and formatters per language~~: filled on 2026-12-01 by [[Linters and Formatters Across Languages]]. Also added the same day: [[Task Runners and Toolchain Pinning - mise, just, Task and Make]], [[Bash and POSIX Shell Scripting for CI, Containers and Servers]] and [[Java for Plugins, Mods and Services]] (Java had no note). All four have **Not run** code; several tool versions came from secondary sources and are marked **unverified** in each note.
- Still open: **Lua 5.4 / LuaJIT for embedding and modding** (LÖVE, Defold, game mod scripting outside Roblox), **API reference documentation generators** (DocFX, TypeDoc, rustdoc, Sphinx/mkdocstrings), and **Swift on the server / Swift for Windows** status.
- **Lute** as a Luau runtime, once its CLI settles. [[Luau Beyond Roblox - Lune and Standalone Tooling]] only notes its 1.0.0 status.

## Related sections

- [[Desktop App Engineering MOC]]: architecture, packaging, signing, updates, CI for desktop apps
- [[Windows Desktop Stack Picks]]: which UI framework to use
- [[Roblox Development MOC]]: Luau and Roblox-specific tooling
- [[Tools & Assets MOC]]: design, AI and asset tools
- [[Testing & Quality MOC]]: test strategy, unit and UI tests
- [[Software Architecture MOC]]: patterns and structure once the language is picked
- [[AI-Powered Apps MOC]]: AI features inside your apps (this section covers AI for writing code)

## Pitfalls

- **Learning five languages halfway.** One main language (C#) plus a scripting sidekick beats five half-known ones. The picker gives a learning order.
- **Trusting version numbers in old tutorials or AI answers.** Check the "Unverified / changes fast" section of the note, then the official release page.
- **Skipping lockfiles and locked restores in CI.** Every ecosystem has them. See [[Package Managers and Build Tools]].
- **Guessing at performance fixes.** Profile Release builds first.

## Unverified / changes fast

- All version numbers in the snapshot table change on release cadences of six weeks (Rust) to twelve months (.NET, Node). Re-check before writing them on a store page or in a README.
- Each linked note lists its own unverified claims.

## Sources

- Each linked note lists its own sources with the month checked. The main ones behind the snapshot table (all checked 2026-11):
- https://infoq.com/news/2026/11/dotnet-11-release: .NET 11 and C# 15 GA, .NET 8 and 9 end of support
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/: TypeScript 7.0 stable on 2026-07-08
- https://nodejs.org/en/blog/release/v26.0.0: Node 26 release and LTS schedule
- https://blog.rust-lang.org/2026/05/28/Rust-1.96.0/: Rust 1.96
- https://phoronix.com/news/Rust-1.100-Released: Rust 1.100 report (secondary source)
- https://python.org/downloads/release/python-3150/: Python 3.15.0
- https://go.dev/blog/go1.27: Go 1.27
- https://herbsutter.com/2026/03/: C++26 finalised
- https://devblogs.microsoft.com/powershell/announcing-powershell-7-6/: PowerShell 7.6 LTS
- https://phoronix.com/news/Git-2.55-Released: Git 2.55
- https://lwn.net/Articles/1094575/: the reported Git numbering plan (secondary source)
- https://blog.jetbrains.com/kotlin/2026/09/kotlin-2-4-20-released/ and https://swift.org/blog/: Kotlin 2.4.20, Swift 6.3/6.4 (search results 2026-11-28)
- https://postgresql.org/about/news/postgresql-19-released-3449: Postgres 19 (search result 2026-11-28)
- https://wasi.dev/releases: WASI 0.3.0 and 0.3.1 (search result 2026-11-28)
- https://raw.githubusercontent.com/lune-org/lune/main/CHANGELOG.md: Lune 0.9 to 0.11.1 (read 2026-11-28)
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/: TypeScript 7.1 beta (checked 2026-11-28)
- https://bun.com/blog/bun-v1.4 and https://deno.com/blog/v2.9: Bun 1.4 and Deno 2.9 (checked 2026-11-28)
- https://github.blog/open-source/git/highlights-from-git-2-56/: Git 2.56 highlights (checked 2026-11-28)
- https://phoronix.com/news/Rust-1.100-Released: Rust 1.100 details (secondary, checked 2026-11-28)

## Related

- [[Home]]
- [[App Building Hub]]
- [[Note Standard - AI Reference Format]]
- [[Working with AI Coding Assistants]]
