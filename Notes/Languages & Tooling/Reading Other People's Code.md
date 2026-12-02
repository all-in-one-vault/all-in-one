---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, code-reading]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "A repeatable 60-minute method for understanding an unfamiliar repo, entry points per language, navigation and history tools, reading async/generated/minified code, AI-assisted repo mapping, licence rules for a closed-source paid app, and repos worth studying."
use-when: ["opening an unfamiliar open-source repo to learn from it", "debugging inside a dependency", "deciding whether code from another project can go into a paid closed-source app", "mapping a codebase before asking an AI to change it", "contributing a fix upstream"]
stack: [csharp, dotnet, typescript, rust, python, go, luau, git]
level: intermediate
verified: 2026-11-27
---

# Reading Other People's Code

Most of your learning, and most of your debugging of dependencies, comes from reading code you didn't write. This note gives a repeatable method, the tools for it, how licences affect a **closed-source paid app**, and good repositories to study. Product-level teardowns (UX, pricing, features) are in [[App Teardowns MOC]]. This note is about the **source code** itself.

> [!summary] TL;DR
> - **Build it, run it, then trace one feature end to end with a debugger.** That beats reading files alphabetically.
> - Find the entry point first (`Program.cs`/`App.xaml.cs`, `main.rs`, `package.json` scripts, `main.go`, `default.project.json`). Everything hangs off it.
> - Tests, commit messages and PR threads explain *why*. Use `git log -S`, `git log -L` and `git blame -w -C`.
> - Permissive code (MIT, BSD, Apache-2.0) can go into a paid closed-source app **with attribution**. Treat GPL/AGPL as study-only. No LICENSE file means no permission.
> - AI repo maps are a fast first draft. Verify every claim against the code before you rely on it.
> - Write a **repo map note** as you read. It's the reusable output.

## Use this note when

- You've cloned a project to learn how it solves something (tray icons, hotkeys, file formats, Roblox tooling).
- A dependency behaves strangely and you need to read its source or its decompiled code.
- You want to reuse a snippet and need to know if the licence allows it in a paid app.
- You're about to point an AI agent at a codebase and want a map first.

Read instead: [[Refactoring Legacy Code Safely]] when you have to *change* old code, [[Code Review for a Solo Developer]] for reviewing your own diffs, [[Open Source, Closed Source and Licences]] for choosing *your* licence, and [[Working with AI Coding Assistants]] / [[AI Coding Assistant Workflow]] for day-to-day agent use.

## A 60-minute method for a new repo

| Minutes | Step | What you produce |
|---|---|---|
| 0–10 | Read the README, `CONTRIBUTING.md`, the LICENSE, and the folder tree (`tree /f` or `git ls-files \| head`) | A one-paragraph "what is this" |
| 10–20 | **Build and run it.** Run the tests | Proof it works, plus the commands |
| 20–30 | Find the **entry points**: `Program.cs` / `App.xaml.cs` (DI setup), `main.rs`, `package.json` scripts, `pyproject.toml` `[project.scripts]` | A list of startup steps |
| 30–50 | **Trace one feature end to end**: UI event → view model → service → OS/API call → back. Use go-to-definition and find-references, set breakpoints, step through | A call chain diagram (paste it into an Obsidian note) |
| 50–60 | Read the **tests** for that feature. They're the real spec | Edge cases the authors cared about |

Then read `git log` for the area you care about. The *why* is usually in commit messages and PR discussions, not in comments.

If the build fails in the first 20 minutes, don't fight it for an hour. Check the CI workflow file (`.github/workflows/*.yml`). It's the most accurate build recipe in the repo, because it has to work on a clean machine.

## Where the entry points are, per ecosystem

| Ecosystem | Start reading at | Then look at |
|---|---|---|
| C# console / service | `Program.cs` (top-level statements), `Host.CreateApplicationBuilder` | `builder.Services.Add...` calls = the dependency graph |
| WPF | `App.xaml` (`StartupUri` or `Startup` event), `App.xaml.cs` | `MainWindow.xaml` + its view model, resource dictionaries |
| WinUI 3 | `App.xaml.cs` `OnLaunched`, `Package.appxmanifest` | Navigation setup (`Frame.Navigate`) |
| ASP.NET Core | `Program.cs` `app.Map...` / controllers | Middleware order (`app.Use...`) |
| Node / TS | `package.json` → `"main"`, `"bin"`, `"scripts"` | `src/index.ts`, `vite.config.ts` |
| Browser extension | `manifest.json` → `background.service_worker`, `content_scripts`, `action.default_popup` | Message passing between them |
| Electron | `package.json` `"main"` (main process) | `preload` script, then the renderer |
| Tauri | `src-tauri/src/main.rs` / `lib.rs` (`tauri::Builder`) | `invoke_handler`, `capabilities/*.json`, frontend `src/` |
| Rust CLI / lib | `src/main.rs` / `src/lib.rs`, `Cargo.toml` `[[bin]]`, `[features]` | `mod` declarations = the module tree |
| Python | `pyproject.toml` `[project.scripts]`, `__main__.py` | `cli.py` / `app.py` |
| Go | `cmd/<name>/main.go`, `go.mod` | `internal/` packages |
| C++ | `CMakeLists.txt` (`add_executable`), `main.cpp` / `WinMain` | Targets and their `target_link_libraries` |
| Roblox (Rojo) | `default.project.json` (maps folders to services) | `ServerScriptService` / `StarterPlayerScripts` init scripts |
| Unity / Godot | Scenes, then scripts attached to root objects (`Awake`/`Start`, `_ready`) | Singletons / autoloads |
More entry points (added 2026-12-01):

| Ecosystem | Start reading at | Then look at |
|---|---|---|
| Android (Kotlin) | `AndroidManifest.xml` (launcher `activity`, `application` class), `MainActivity` `setContent { }` | Navigation graph / `NavHost`, Hilt modules (`@Module`), `build.gradle.kts` + `libs.versions.toml` |
| iOS (Swift) | The `@main` `App` struct and its `WindowGroup` | Root view, `@Observable` models injected with `.environment`, `Package.swift` / Xcode targets |
| Godot | `project.godot` → `run/main_scene` and `[autoload]` | Autoload singletons (global state), signals connected in `_ready` |
| Unity | Build Settings scene list (first scene), `[RuntimeInitializeOnLoadMethod]` | Prefabs in the first scene, `ScriptableObject` config assets |
| Discord bot (discord.js / discord.py) | Client creation + `login`; command registration script | Command/cog folders, interaction handler, intents list |
| GitHub Action / CI | `.github/workflows/*.yml` | The scripts each `run:` step calls — often the real build recipe |

## Tools

| Tool | Use |
|---|---|
| `gh repo clone owner/repo` | Clone quickly |
| Visual Studio / Rider: Go to Definition, Find All References, Call Hierarchy, **Code Map** (VS Enterprise, from general knowledge) | Navigate C# |
| VS Code + language servers | Navigate TS/Rust/Python/Luau |
| `rg -n "RegisterHotKey" --type cs` | Find where something is used |
| `git log --oneline -- path/` · `git log -p -S "SetWindowDisplayAffinity"` | History of an area. `-S` finds the commit that added or removed a string |
| `git blame -w -C file.cs` | Who changed each line and in which commit (ignores whitespace, follows moved code) |
| GitHub code search, the PR and issue tabs | Design discussions, known bugs |
| **ILSpy** / dotPeek | Read compiled .NET assemblies **you're allowed to inspect** (your own builds, libraries whose licence permits it) |
| REA / Craft Anything (installed toolkits) | Deeper analysis of binaries you own or are permitted to examine. They don't bypass DRM, logins or anti-cheat |
| An AI assistant | "Map this repo: entry points, main modules, data flow for feature X", then verify against the code (see [[AI Coding Assistant Workflow]]) |

### More history and navigation commands

Not run — check before use.

```powershell
# Everything that ever touched one function (line-range history; works best with a function name)
git log -L :ApplyTheme:src/Core/ThemeService.cs

# Follow a file across renames
git log --follow --oneline -- src/Core/ThemeService.cs

# Commits whose diff matches a regex (broader than -S)
git log -G "RegisterHotKey\(" --oneline

# Who knows this area best
git shortlog -sn -- src/Core/

# Hot spots: most-changed files in the last year (often where the complexity is)
git log --since=2025-11-27 --name-only --pretty=format: | Where-Object { $_ } | Group-Object | Sort-Object Count -Descending | Select-Object -First 20 Count, Name

# The PR that introduced a commit (GitHub CLI)
gh pr list --search "<sha>" --state merged
gh pr view 1234 --comments

# Issues mentioning a symptom
gh issue list --search "tray icon blurry in:title,body" --state all
```

### GitHub code search syntax (useful filters)

| Filter | Example |
|---|---|
| Exact phrase | `"SetWindowDisplayAffinity"` |
| Language | `language:C# RegisterHotKey` |
| Repo / org | `repo:microsoft/PowerToys hotkey` · `org:tauri-apps capability` |
| Path | `path:*.csproj PublishAot` · `path:src/ manifest` |
| Symbol definition | `symbol:WndProc language:C#` |
| Regex | `/DwmSetWindowAttribute\(.*DWMWA_/` |
| Exclude | `NOT path:test` |

Filter names are from general knowledge of GitHub's code search (**unverified** for changes in 2026). Sourcegraph's public search has a similar syntax and searches beyond GitHub.

### Per-ecosystem helpers

| Ecosystem | Helper |
|---|---|
| .NET | Source Link + symbol servers let Visual Studio step into NuGet package source (Tools → Options → Debugging → enable Source Link, untick Just My Code). ILSpy for assemblies without source |
| JS/TS | Source maps (`*.map`) in the browser DevTools Sources panel. `npm explain <pkg>` / `pnpm why <pkg>` to see why a dependency is there |
| Rust | `cargo doc --open` documents every dependency locally. `cargo tree -i <crate>` shows who pulls a crate in. Source lives in `%USERPROFILE%\.cargo\registry\src` |
| Python | `python -c "import pkg, inspect; print(inspect.getsourcefile(pkg))"` finds the source. `uv tree` |
| Go | `go doc pkg.Symbol`, `go doc pkg@version` (Go 1.27+), module source in `%USERPROFILE%\go\pkg\mod` |
| C/C++ | `compile_commands.json` (CMake `-DCMAKE_EXPORT_COMPILE_COMMANDS=ON`) makes clangd navigation work. Universal Ctags for quick symbol indexes |
| Luau | luau-lsp with a Rojo sourcemap (`rojo sourcemap --watch`) for go-to-definition across scripts |

## Reading tactics that save time

- **Read top-down, skim bottom-up.** Understand the module boundaries before reading any function line by line.
- **Follow the data.** Find the core types (`Order`, `Invoice`, `Customer`) and see who creates, changes and stores them.
- **Ignore the plumbing on the first pass**: DI registration, logging, localisation files, generated code (`*.g.cs`, `obj/`).
- **Run with breakpoints instead of guessing.** A debugger shows the actual path through the code.
- **Write while you read.** A note with the call chains and "surprises" turns one reading session into lasting knowledge.
- **Change something small** (a log line, a colour) and rebuild. Being able to change the code means you understand it.
- **Read the interfaces before the implementations.** `IDisplayService`, a Rust trait or a TS type file tells you the shape of the system faster than the code behind it.
- **Look for the "god file".** The biggest, most-changed file is usually where the real logic and the bugs live.

### Reading async and event-driven code

The call stack doesn't show you the story in async code, because the caller has already returned.

| Language | What to follow | Debugger help |
|---|---|---|
| C# | `await` chains, `Task.Run`, `async void` event handlers, `IHostedService.StartAsync` | Parallel Stacks (Tasks view), "Async call stack" in VS |
| JS/TS | Promise chains, `addEventListener`, `chrome.runtime.onMessage` | DevTools "Async" stack traces, event listener breakpoints |
| Rust | `async fn` + the runtime (`tokio::spawn`), channels (`mpsc`) | `tokio-console` (**unverified** current status) |
| Go | `go func()`, channels, `select` | Delve `goroutines` command |
| Luau | `task.spawn`, `task.defer`, `RBXScriptSignal:Connect` | Studio breakpoints, `debug.traceback()` |

Tip: search for **where events are raised**, not only where they're handled. `rg "PropertyChanged\?\.Invoke|RaisePropertyChanged|emit\("` finds the senders.

### Reading generated code

Generated code is real code at runtime, even if you never read it:

| Generator | Where the output lives |
|---|---|
| C# source generators (`[GeneratedRegex]`, `LibraryImport`, CommunityToolkit.Mvvm `[ObservableProperty]`, `JsonSerializerContext`) | Solution Explorer → Dependencies → Analyzers → the generator, or set `<EmitCompilerGeneratedFiles>true</EmitCompilerGeneratedFiles>` to write them under `obj/` |
| XAML | `obj/**/*.g.cs` (`InitializeComponent`) |
| Rust macros (`#[derive]`, `tauri::generate_handler!`) | `cargo expand` (install `cargo-expand`) |
| protobuf / gRPC / OpenAPI clients | Usually `Generated/` or `obj/`. Read the `.proto`/OpenAPI file instead |
| Bundled JS | `dist/`. Read the source and source maps instead |

### Reading minified or bundled JavaScript

For web apps and Electron apps **you own or are allowed to examine**:

1. Look for a source map: a `//# sourceMappingURL=` comment at the end of the bundle, or `*.js.map` files next to it. DevTools uses it automatically.
2. Pretty-print in DevTools (the `{}` button) to get readable code without source maps.
3. Electron apps keep their code in `resources/app.asar`, which `npx @electron/asar extract app.asar out` unpacks.
4. The installed toolkits can help: **REA**'s `recover_javascript_sources` / `analyze_web_bundle`, and **Craft Anything**'s `javascript` toolset. Use them on software you own or may examine. They don't bypass DRM, logins or anti-cheat.

### Reading decompiled .NET

ILSpy and dotPeek turn IL back into C#. Expect compiler-generated state machines for `async` methods (`<ScanAsync>d__12`), display classes for lambdas, and lost local variable names unless the PDB is present. Obfuscated or native AOT builds won't decompile to readable C#. Only decompile what you're allowed to (your own builds, permissively licensed libraries, or vendor SDKs whose licence permits inspection).

## Using an AI to map a repo (with verification)

AI agents are good at a first-pass map and bad at noticing what they didn't read. Ask for a map with **file references**, then spot-check.

Not run — check before use.

```text
Map this repository for me. No edits.
1. Entry points (file:line) and the startup sequence.
2. Main modules/projects and what each owns (one line each).
3. Data flow for <feature X>: UI event → ... → OS/API call, with file:line for each hop.
4. Where state is persisted and in what format.
5. Anything surprising or risky (global state, threading, reflection, P/Invoke).
Mark anything you inferred rather than read as "inferred".
```

Then verify: open three of the file:line references at random. If any is wrong, ask it to re-check that section, and treat the rest with suspicion. Put the corrected map in a repo map note (template below). For agent setup (CLAUDE.md, subagents for read-heavy exploration), see [[AI Coding Assistant Workflow]].

## Repo map note template

Not run — check before use.

```markdown
---
created: 2026-11-27
tags: [repo-map]
source: claude-chat
---
# Repo map — owner/repo @ <commit sha>

**What it is:** one paragraph.
**Licence:** MIT / GPL-3.0 / ... → can I copy code? yes/no/with attribution
**Build:** `dotnet build -c Release` · **Test:** `dotnet test` · **Run:** ...

## Entry points
- `src/App/App.xaml.cs:42` — DI setup, starts TrayService

## Modules
| Module | Owns | Depends on |
|---|---|---|

## Feature trace: <feature>
1. `MainWindow.xaml:88` button → `MainViewModel.ApplyCommand`
2. ...

## Surprises / gotchas
-

## Ideas to reuse (in my own words)
-
```

## Licences: what you can reuse in a paid closed-source app

| Licence family | Examples | Can you copy code into your closed-source paid app? | Obligations |
|---|---|---|---|
| **Permissive** | MIT, BSD-2/3, Apache-2.0, zlib | **Yes** | Keep the copyright and licence text (a `THIRD-PARTY-NOTICES.txt` in the installer). Apache-2.0 adds NOTICE and patent terms |
| **Weak copyleft** | LGPL, MPL-2.0 | Usually as a **separate library** (dynamic link for LGPL, file-level for MPL) | Changes to that library/file must be shared. Users must be able to replace an LGPL library |
| **Strong copyleft** | GPL-2.0/3.0 | **No**, unless your whole app becomes GPL | The whole combined program is under the GPL |
| **Network copyleft** | AGPL-3.0 | **No** for closed products, including server-side use | Source must be offered to network users too |
| **Source-available / no licence** | BSL, "all rights reserved", no LICENSE file | **No** | No licence means no permission |

This is general knowledge, not legal advice. Check the actual LICENSE file and, for anything commercial and unclear, ask a lawyer. **Learning from** GPL code (reading it, understanding the approach) is different from **copying** it. Re-implement the ideas in your own words and structure. Patterns for your own licence keys are in [[Selling Apps MOC]].

### Finer points (general knowledge, check for your case)

| Topic | Detail |
|---|---|
| Apache-2.0 + GPL-2.0-only | Generally considered **incompatible** (the FSF says Apache-2.0 is compatible with GPL-3.0 but not GPL-2.0). Matters only if you're mixing them in a GPL project |
| LGPL and static linking | Static linking (or native AOT / single-file bundling that merges the library) makes the "user can replace the library" obligation harder. You'd need to provide object files or relinking means. Keep LGPL libraries as separate DLLs |
| MPL-2.0 | Copyleft applies **per file**. You can combine MPL files with closed code, but changes to the MPL files themselves must be published |
| "Dual licensed" | You pick one of the offered licences, often GPL or a paid commercial licence |
| Code from Stack Overflow | Contributions are licensed CC BY-SA (version depends on the date posted). Attribution is required and share-alike is debated, so rewrite small snippets in your own words |
| AI-generated code | It may reproduce licensed code. For security-critical or large chunks, ask where it came from and search for distinctive lines |
| Fonts, icons, images | Separate licences again. See [[Free Game Assets & Licences]] and [[Icon Libraries]] |
| Transitive dependencies | Your app ships their licences too. Generate a notices file from your lockfile |

### Attribution file template

Not run — check before use.

```text
THIRD-PARTY-NOTICES.txt

This product includes software developed by third parties.

----------------------------------------------------------------
Package: Serilog 4.x (https://github.com/serilog/serilog)
License: Apache-2.0
Copyright 2013-2026 Serilog Contributors
<full Apache-2.0 licence text, plus the project's NOTICE file if it has one>
----------------------------------------------------------------
Package: CommunityToolkit.Mvvm (https://github.com/CommunityToolkit/dotnet)
License: MIT
Copyright (c) .NET Foundation and Contributors
<full MIT licence text>
----------------------------------------------------------------
```

Tools can generate this from your dependency graph (for .NET, search NuGet for a licence report tool; for npm, `license-checker`; for Rust, `cargo-about`; package names from general knowledge). Licence choice for *your* product is in [[Open Source, Closed Source and Licences]].

## Repos worth studying

Licences are from general knowledge, so **check each LICENSE file** before reusing anything.

| Repo | Language | Why read it |
|---|---|---|
| Microsoft PowerToys | C#, C++ | Windows utilities done at scale: hotkeys, tray, settings UI, interop, installers. Believed to be MIT |
| Files (files-community) | C# / WinUI | A modern WinUI 3 app's architecture |
| Bitwarden clients | TypeScript | Browser extension, web and desktop apps sharing one TypeScript monorepo. **GPL-3.0, so study it, don't copy it** |
| KeePassXC | C++ / Qt | Encrypted file format, auto-type, browser integration in a large Qt app. **GPL, so study it, don't copy it** |
| Rojo | Rust | Tooling that syncs files with Roblox Studio. See [[Roblox Dev Tooling]] |
| Tauri examples / plugins | Rust + TS | How official plugins structure commands and permissions |
| dotnet/runtime tests | C# | The most authoritative examples of API behaviour |
| ripgrep (BurntSushi) | Rust | A fast, well-documented CLI: argument parsing, parallel directory walking, Windows path handling. Believed MIT/Unlicense |
| uv (astral-sh) | Rust | A big, modern Rust CLI with Windows support, caching, lockfiles. Believed MIT/Apache-2.0 |
| Lune (lune-org) | Rust + Luau | Embedding Luau in a Rust runtime. See [[Luau Beyond Roblox - Lune and Standalone Tooling]] |
| Wails | Go + TS | A Go desktop framework with a web UI. See [[Go for Tools and CLIs]] |
| WinUI Gallery / Windows App SDK samples | C# | Official examples of every WinUI control and Fluent patterns. See [[Modern Windows Look and Fluent Design]] |
| CommunityToolkit (dotnet, Windows) | C# | Source generators and MVVM helpers you probably already use |
| Avalonia samples | C# | Cross-platform XAML app structure |
| Ruff (astral-sh) | Rust | A linter with a clean rule architecture |

## Contributing back (it also builds your reputation)

1. Read `CONTRIBUTING.md` and look for issues labelled "good first issue".
2. Comment on the issue before starting big work.
3. Keep PRs small, with tests, following the repo's style (their `.editorconfig`).
4. Be patient. Maintainers are often volunteers.

### Fork and upstream workflow

Not run — check before use.

```powershell
gh repo fork owner/repo --clone          # creates your fork, clones it, adds "upstream" remote
cd repo
git switch -c fix/tray-dpi
# ...change, test, commit...
git fetch upstream
git rebase upstream/main                 # stay current before opening the PR
git push -u origin HEAD
gh pr create --repo owner/repo --fill    # opens the PR against the original repo

# Later: keep your fork's main in sync
git switch main; git fetch upstream; git reset --hard upstream/main; git push --force-with-lease origin main
```

Some projects require a CLA or DCO sign-off (`git commit -s`). Read the PR template, since it usually says which. Branching and commit style for your own repos are in [[Git and GitHub Workflow for a Solo Dev]].

## Decision guide

| Situation | Do this |
|---|---|
| Want to learn how X is done | 60-minute method on one repo, then write a repo map note |
| Dependency misbehaves | Step into it with Source Link / source maps before reading randomly |
| Want to copy a function | Check the licence first. Permissive → copy with attribution. Copyleft → re-implement from understanding |
| Huge repo, little time | AI map with file:line references, verify three of them, then trace one feature yourself |
| Only a binary | ILSpy (.NET) or REA/Craft Anything, only if you own it or are allowed to examine it |
| Found a bug in their code | Issue first, small PR second |

## Checklist

- [ ] LICENSE read and noted in the repo map
- [ ] Builds and tests run locally (CI file used as the recipe)
- [ ] Entry point and startup sequence written down
- [ ] One feature traced with breakpoints, file:line for each hop
- [ ] Tests for that feature read
- [ ] `git log` / PR history checked for the "why"
- [ ] Anything reused is permissive and recorded in `THIRD-PARTY-NOTICES.txt`

## Common problems while reading, and fixes

| Problem | Fix |
|---|---|
| `git clone` of a big repo takes ages | `git clone --filter=blob:none <url>` (partial clone) or `gh repo clone owner/repo -- --depth 1` for a quick look; deepen later with `git fetch --unshallow` |
| `git log -L :Func:file` prints nothing useful | The function regex didn't match (C# attributes or generics). Use a line range: `git log -L 120,180:file.cs` |
| Go to Definition lands in metadata, not source | Turn on Source Link and untick Just My Code; or decompile with ILSpy if the licence allows |
| `rg` finds nothing on Windows but the code is there | The file is UTF-16 (common in older `.rc` and some `.reg` files): `rg -E utf-16le`, or check `.gitattributes` |
| Electron app's `npm install` fails on native modules | Native helpers need Visual Studio Build Tools and the right Python; use the CI file's Node version (`.nvmrc`), see [[JavaScript Runtimes - Node, Bun and Deno]] |
| Line endings make every line show as changed in blame | `git blame -w` and `git config core.autocrlf` matching the repo's `.gitattributes` |
| Hot-spot command returns nothing | The repo is a shallow clone; history is missing. Unshallow first |

## Worked example

**Goal:** before building your own tray flyout with per-monitor settings (a brightness tool, a night-light, anything that targets one screen at a time), study **Twinkle Tray** (`xanderfrangos/twinkle-tray`, MIT, Electron + React) to learn how a shipped app matches DDC/CI handles to displays, stores monitor quirks and positions a tray flyout. Output: a repo map note and a list of ideas rewritten for WPF. Folder names below come from [[Reference Repos - Windows Desktop Apps]] (checked 2026-11); confirm them in your clone.

### Step 1 (0–10 min): clone, licence, tree

Not run — check before use.
```powershell
gh repo clone xanderfrangos/twinkle-tray -- --filter=blob:none
cd twinkle-tray
git rev-parse --short HEAD              # write this sha in the repo map title
Get-Content LICENSE -TotalCount 5        # expect MIT; record it
git ls-files | Measure-Object            # size of the job
git ls-files src | Select-Object -First 60
```

Record in the map: "MIT, copy allowed with the licence text in THIRD-PARTY-NOTICES. Plan: copy no code, re-implement ideas in C#." Even with MIT, a JS-to-C# rewrite means little or nothing is literally copied, but keep the attribution if any data file (such as a quirk list) is reused.

### Step 2 (10–20 min): build recipe from CI, not from memory

Not run — check before use.
```powershell
Get-ChildItem .github\workflows                       # find the build workflow
Select-String -Path .github\workflows\*.yml -Pattern 'node-version|npm|yarn|pnpm|run:'
Get-Content package.json | Select-String '"(main|scripts|build|start)"' -Context 0,8
```

Use exactly the Node version and install command the workflow uses. If native modules fail to build, don't spend more than ten minutes: reading and tracing can continue without a running build, and the debugger can come later.

### Step 3 (20–30 min): entry points

From `package.json` `"main"` you reach `src/electron.js` (main process: tray icon, flyout window, hotkeys, idle dimming). The renderer UI is `src/panel.js` plus `src/components`. Monitor logic is `src/Monitors.js`. Map those three as the "startup sequence".

Not run — check before use.
```powershell
rg -n "new Tray\(|setContextMenu|globalShortcut|BrowserWindow\(" src/electron.js
rg -n "ipcMain\.(on|handle)|ipcRenderer\.(send|invoke)" src     # the main <-> UI contract
```

The IPC list is the app's internal API. Write each channel name and its payload in the map; it shows what the UI can ask the backend to do.

### Step 4 (30–50 min): trace one feature, "user drags a brightness slider"

Not run — check before use.
```powershell
rg -n "brightness" src/components | Select-Object -First 20    # the slider's handler
rg -n "updateBrightness|setBrightness" src                       # follow the call into main
rg -n "0x10|VCP|vcp" src/Monitors.js src/vcp-codes.js            # VCP 0x10 = luminance in MCCS
```

Write the chain with file:line for each hop, for example: slider `onChange` → IPC send → main-process handler → `Monitors.js` lookup by monitor id → native DDC/CI call with VCP `0x10` → result back to the UI. Then answer the questions that matter for your own app:

| Question | Where to look | What to note |
|---|---|---|
| How is a DDC/CI handle matched to a display name? | `src/Monitors.js` | The keys used (device path, EDID, WMI instance) and the fallbacks |
| How are slow monitors handled? | Search for `timeout`, `retry`, `debounce` | Debounce interval and retry count; DDC/CI is slow (tens of ms per write, estimate) |
| How are monitor quirks stored? | `src/monitor-rules.json` | Data file keyed by model; updatable without a code change |
| Where does the flyout appear? | `src/electron.js` window positioning | Taskbar edge detection and DPI handling |

### Step 5 (50–60 min): tests, history, issues

Not run — check before use.
```powershell
git ls-files | Select-String -Pattern 'test|spec'                 # may be few or none
git log --oneline -- src/Monitors.js | Select-Object -First 30
git log -S "monitor-rules" --oneline                               # when quirks became data
gh issue list -R xanderfrangos/twinkle-tray --search "DDC in:title" --state all --limit 30
```

If a repo has few tests, the issue tracker is the spec of edge cases: "brightness resets after sleep", "monitor not detected over DisplayPort hub", "laptop panel and external screen swapped". Copy those as test cases for your own app, in your own words.

### Step 6: the repo map note

Not run — check before use. Fill in the real sha and line numbers from your clone.
```markdown
# Repo map — xanderfrangos/twinkle-tray @ <sha>

**What it is:** Electron tray app that sets monitor brightness over DDC/CI and WMI, with a slider flyout.
**Licence:** MIT → copying allowed with notice. Plan: re-implement in C#, copy nothing.
**Build:** from `.github/workflows/<file>.yml` (Node <version>, `<install command>`)

## Entry points
- `src/electron.js` — tray, flyout window, hotkeys, IPC handlers
- `src/panel.js` + `src/components` — slider UI

## Feature trace: brightness slider
1. `src/components/<file>:<line>` slider change → IPC `<channel>`
2. `src/electron.js:<line>` handler → `Monitors.js`
3. `src/Monitors.js:<line>` monitor lookup → DDC/CI write VCP 0x10

## Surprises / gotchas
- Monitors are matched by <key>, with fallback <key>
- Writes are debounced (<n> ms) because DDC/CI is slow

## Ideas to reuse (in my own words)
- Quirks as a JSON data file shipped separately from the exe
- Debounce slider writes; apply the last value on release
- Re-apply settings after resume from sleep and display change events
```

### Step 7: turn ideas into your own design

| Idea from the repo | Your WPF/C# version | Vault note |
|---|---|---|
| Monitor matching via several identifiers | `MonitorId` record built from the device interface path plus EDID serial, with a fallback to the friendly name | [[DDC-CI Monitor Control from CSharp]] |
| Quirk rules in JSON | `monitor-quirks.json` loaded with `System.Text.Json` source generation; updatable via the app's update channel | [[Local Data Storage and Encryption]] |
| Debounced slider writes | `Channel<int>` consumer that keeps only the newest value | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Re-apply after sleep | `SystemEvents.PowerModeChanged` and `WM_DISPLAYCHANGE` handling | [[Tray Startup Single Instance and Hotkeys]] |
| Tray flyout next to the taskbar | WPF UI tray + a borderless window placed from `SHAppBarMessage` taskbar data | [[Template - WPF Tray Utility]] |

Spend the saved time on what Twinkle Tray doesn't do (the features that make your app different), not on re-reading it.

## What great looks like

A code-reading session was worth it when:

- [ ] You wrote down **one question** before starting and the answer at the end, with file:line references.
- [ ] The project **built and ran locally** (or you recorded exactly why not), using the CI steps as the recipe.
- [ ] One feature was **traced end to end** in a debugger or with logging, from input to side effect.
- [ ] A **repo map note** exists (entry points, modules, feature trace, surprises, ideas in your own words).
- [ ] The **licence** was checked before any idea moved into your code, and reused permissive code carries attribution.
- [ ] Every AI-produced claim used in the note was **spot-checked** against the source.

## Spotting AI-generated or low-quality code in a dependency or PR

When you review a third-party package or a pull request (including your own agent's), these signals suggest code that was generated and not reviewed. None proves it; together they say "read more carefully".

| Signal | Why it matters |
|---|---|
| Comments that narrate each line (`// increment the counter`) or apologise/hedge (`// this should work`) | Explanation without understanding; often hides wrong logic |
| APIs that don't exist in the stated version (deprecated or invented methods) | Won't compile, or compiles against an old version with known bugs |
| Broad `try/catch` that logs and continues; `catch (Exception) { }` | Failures disappear |
| Several near-duplicate helpers doing the same thing | Generated in separate sessions without reading existing code |
| Outdated idioms for the language (see the "Idiomatic vs AI-typical" tables in [[Modern CSharp Cheat Sheet]], [[Python for Tools and Automation]], [[Go for Tools and CLIs]], [[Luau Beyond Roblox - Lune and Standalone Tooling]], [[Kotlin and Swift for Companion Apps]]) | Trained on old answers; often insecure defaults too |
| Tests that assert mocks were called rather than results; tests with no assertions | Coverage without verification |
| Hard-coded secrets, URLs, or "TODO: add validation" on input paths | Security gaps |
| Huge single commits with vague messages ("implement feature") | No reviewable history |

For your own agent's PRs, use [[Reviewing AI-Generated Code Checklist]].

## Second worked example - reading an open-source Godot game to learn its save system

**Question written first:** "How does this game save and load player progress, and how does it handle old save files after an update?" Context: building an indie game in Godot and wanting a proven pattern, not the whole architecture. This rotates away from the desktop-utility example above.

1. **Licence (2 min).** `LICENSE` is MIT for code; `assets/LICENSE` is CC BY-NC for art. Code ideas (and code with attribution) are reusable in a paid game; art is not ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).
2. **Run it (10 min).** Open in the Godot version named in `project.godot` (`config/features=PackedStringArray("4.x", ...)`). A newer minor usually opens fine but may rewrite `.tscn` files — work on a throwaway copy.
3. **Entry points (5 min).** `project.godot` → `run/main_scene="res://scenes/boot.tscn"` and `[autoload]` lists `SaveManager="*res://autoload/save_manager.gd"`. Autoloads are global singletons, so the save system lives there.
4. **Trace (20 min).** Put a breakpoint in `SaveManager.save_game()`, play until an autosave, inspect the stack. Findings: the game serialises a `Dictionary` with a `"version": 3` key to `user://save_1.json` via `FileAccess`, writing to `save_1.json.tmp` then renaming (atomic save). On load, `_migrate(data)` runs `if data.version < 2: …` and `if data.version < 3: …` steps in order.
5. **History (10 min).** `git log -S "_migrate" --oneline` shows the migration chain was added after a bug report ("progress lost after 1.2 update") — the issue thread explains that players with v1 saves crashed on a missing key. That's the reason the pattern exists.
6. **Repo map note (10 min).** Entry: `boot.tscn` → autoloads. Save: `autoload/save_manager.gd` (`save_game`, `load_game`, `_migrate`). Surprises: saves are JSON, not `ResourceSaver` (they say `.tres` files can execute embedded scripts if loaded from untrusted sources — a known Godot caution, **unverified** wording). Ideas in my own words: versioned save dictionary, ordered migrations, temp-file-then-rename, never load `Resource` files from user-writable folders shared online.
7. **Design your own.** Write your save format and migration tests first; reuse the ideas, not the file.

## Pitfalls

| Mistake | Fix |
|---|---|
| Reading files in alphabetical order | Start from the entry point and trace one feature |
| Fighting a broken local build for hours | Copy the CI workflow steps exactly, including SDK versions from `global.json` |
| Trusting comments over code | Comments go stale. Tests and the debugger don't lie |
| Copying "just a small helper" from a GPL project | Re-implement it in your own structure, or find a permissive alternative |
| Forgetting transitive licences | Generate notices from the lockfile for every release |
| Believing an AI repo summary without checking | Ask for file:line references and spot-check them |
| Reading generated or bundled output instead of the source | Find the generator input, the original source or the source map |
| Missing the `async void` handler that swallows errors | Search for `async void` and event subscriptions early |
| Decompiling software you're not allowed to | Only inspect your own builds or code whose licence permits it |
| Studying a repo with no question in mind | Write the one question first ("how do they match DDC/CI handles?") and stop when it's answered |
| Treating an Electron or web repo's structure as a template for a WPF app | Take behaviour and edge cases, not architecture; your stack has its own patterns ([[MVVM and Dependency Injection]]) |
| Trusting a dependency because it has many stars | Check for the AI-generated/low-quality signals above, recent maintenance and open security issues |
| Opening a game project in a newer engine version and committing the upgraded files | Work on a throwaway copy; engines rewrite scene/project files on open |

## FAQ

**How long should I spend on one repo?**
One focused 60-minute session per question, then write the map. If the question isn't answered, pick a narrower question or a smaller repo instead of reading for a whole day.

**Can I copy code from an MIT repo into my paid app?**
Yes, with the copyright and licence text kept (for example in `THIRD-PARTY-NOTICES.txt` in the installer). Check the actual LICENSE file, since some "MIT" licences are modified, like EarTrumpet's ([[Reference Repos - Windows Desktop Apps]]).

**Is reading GPL code and then writing my own version allowed?**
Learning ideas is generally fine; copying expression is not. Close the GPL file, write from your notes in your own structure, and don't paste. This is general knowledge, not legal advice ([[Open Source, Closed Source and Licences]]).

**What if the repo won't build?**
Use the CI workflow as the build recipe, including tool versions. If it still fails after a short try, keep reading statically and trace with `rg` and history; a running build is helpful, not required.

**Should I let an AI read the repo for me?**
Use it for a first map with file:line references, then verify three references at random. Put the verified map in a note so the next session (human or AI) starts from it ([[Giving AI the Right Context]]).

**How do I read a huge monorepo like PowerToys?**
Pick one module folder (for example the runner or one utility), find its own entry point and project file, and ignore the rest. Use `git shortlog -sn -- path/` to find who owns that area and read their PRs.

**How do I find why a weird line exists?**
`git blame -w -C` on the line, open the commit, then find the PR with `gh pr list --search "<sha>" --state merged` and read the discussion.

**Where should repo map notes live in the vault?**
In the project note's folder or `Notes/` with the `repo-map` tag, linked from the project that uses the ideas, so they're found next time instead of re-read.
**How do I tell if a library's code was AI-generated and unreviewed?**
You usually can't prove it, and it doesn't matter by itself. Look for the quality signals in the table above (invented APIs, swallowed exceptions, narrating comments, assertion-free tests) and judge the code on those.

**Where do I start reading a Godot or Unity project?**
Godot: `project.godot` (`run/main_scene` and `[autoload]`). Unity: the first scene in Build Settings and any `[RuntimeInitializeOnLoadMethod]`. Then trace one feature with the engine's debugger.

## Unverified / changes fast

- The licence of each listed repo is from general knowledge. Open the LICENSE file before copying anything.
- GitHub code search filter names (`symbol:`, `path:`, regex support) are from general knowledge.
- Licence-compatibility details (Apache-2.0 vs GPL-2.0, LGPL and static linking, Stack Overflow CC BY-SA versions) are general knowledge, not legal advice.
- Tool names for notices generation (`license-checker`, `cargo-about`) and `tokio-console` status weren't checked.
- `go doc pkg@version` is from the Go 1.27 release notes (see [[Go for Tools and CLIs]]).
- No web search was possible for this rewrite on 2026-11-27 (session search limit).
- Twinkle Tray folder names and licence in the worked example come from [[Reference Repos - Windows Desktop Apps]] (checked there 2026-11); the `rg` patterns and channel names are guesses to confirm in a clone.
- `rg -E utf-16le` encoding flag and partial-clone behaviour with `gh repo clone -- --filter=blob:none` are from general knowledge.
- Added 2026-12-01: the Godot caution about loading `Resource` (`.tres`/`.res`) files from untrusted sources is from general knowledge of community advisories (**unverified** wording in current docs).

## Real-world references

- [[Reference Repos - Windows Desktop Apps]]: licence-checked Windows repos with the exact folders worth reading.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: ripgrep, gh and other CLI repos to study.
- [[Reference Repos - Roblox and Luau]]: Roblox tooling and game repos with licence notes.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]]: how large desktop apps are structured, as a reading guide.
- [[Giving AI the Right Context]]: how to hand a verified repo map to an agent.
- Choose a License (licence summaries): https://choosealicense.com
- GitHub code search syntax: https://docs.github.com/en/search-github/github-code-search/understanding-github-code-search-syntax

## Sources

- No web page was checked specifically for this note. The method and licence summaries are general knowledge (licence details are unverified).
- https://cli.github.com/manual/gh_release_create — `gh` CLI manual entry point (checked for the original note, 2026-11)
- https://go.dev/doc/go1.27 — `go doc` package@version queries (checked 2026-11 via search results)
- https://www.gnu.org/licenses/license-list.html — FSF licence compatibility list (general knowledge, not re-opened 2026-11)

## Related

- [[Languages & Tooling MOC]]
- [[AI Coding Assistant Workflow]] — mapping a repo with an agent
- [[Working with AI Coding Assistants]]
- [[Refactoring Legacy Code Safely]] — when reading turns into changing
- [[Open Source, Closed Source and Licences]] — picking your own licence
- [[Git and GitHub Workflow for a Solo Dev]] — history commands and PR flow
- [[Debugging Techniques]] — breakpoints for tracing a feature
- [[Code Review for a Solo Developer]]
- [[App Teardowns MOC]] — product-level teardowns
- [[Roblox Dev Tooling]] — Rojo sourcemaps for navigation
- [[Reviewing AI-Generated Code Checklist]]
- [[Game Engine Picker]]
