---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, editors]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Which IDE to use for C#, C++, TypeScript, Rust, Python and Luau on Windows (Visual Studio 2026, Rider, VS Code), licensing for paid apps, settings and shortcuts, extension lists, and ready launch.json/tasks.json/.editorconfig files."
use-when: ["setting up a new dev PC", "choosing between Visual Studio, Rider and VS Code for a paid app", "writing launch.json or tasks.json to debug .NET, Node, Rust or Python", "sharing editor settings and extension recommendations in a repo"]
stack: [visual-studio, rider, vscode, csharp, typescript, rust, python, luau, cpp]
level: beginner
verified: 2026-11-28
---

# Editors and IDE Setup

Three serious options for C# work on Windows, plus VS Code as the editor for everything else. Licensing matters as soon as the apps are **sold**.

> [!summary] TL;DR
> - **Visual Studio 2026 Community** (free for individuals) for C#, XAML designers, C++ and the profiler. **VS Code** for TypeScript, Rust, Python, Luau and Markdown.
> - **Rider's free non-commercial licence does not cover apps you sell.** Buy the commercial licence or don't use it for paid products.
> - Install the **Desktop development with C++** workload even as a C# developer, because native AOT needs the linker.
> - Commit `.editorconfig`, `.vscode/extensions.json`, `launch.json` and `tasks.json` so every machine (and every AI agent) builds, formats and debugs the same way.
> - Turn on "break when thrown" and learn Parallel Stacks: they solve most desktop async bugs.

## Use this note when

- You set up a new Windows dev machine.
- You're deciding whether a free IDE licence covers a product you plan to sell.
- You need a debug configuration for a language you use less often.
- A repo needs shared formatting and extension recommendations.

Read instead: [[Debugging Techniques]] for how to debug once the IDE is ready; [[Profiling CPU and Memory]] for the profilers; [[Roblox Dev Tooling]] for the Roblox-specific Rojo and Studio setup; [[AI Coding Assistant Workflow]] for Claude Code inside the editor.

## Which IDE for what

| Tool | Best for | Licensing for a solo seller | Notes |
|---|---|---|---|
| **Visual Studio 2026** (v18) | WPF/WinUI designers, the best .NET debugger and profiler, C++ | Community is free for individuals (licence terms not re-checked here) | GA 11 Nov 2025. The IDE is decoupled from build tools and updates monthly. Fully compatible with VS 2022 projects and extensions |
| **JetBrains Rider** | Fast refactoring, code inspections, cross-platform | **The free non-commercial licence doesn't cover products you sell or plan to sell.** Buy a commercial licence for paid apps | The non-commercial licence can't opt out of anonymous usage statistics and needs a JetBrains Account |
| **VS Code + C# Dev Kit** | Lightweight editing, TS/Rust/Python/Luau, remote | Dev Kit is free for individuals, academia and OSS (same terms as VS Community). Organisations need VS Pro/Enterprise or Codespaces. It requires a Microsoft account sign-in | The base C# extension is MIT. Dev Kit's own features are closed source |
| **Cursor / Windsurf / other VS Code forks** | AI-first editing | Subscription; check terms | Run most VS Code extensions, but **Microsoft's C# Dev Kit licence limits it to Microsoft's VS Code builds** (**unverified** current enforcement); they use open-source alternatives |
| **Zed** | Very fast native editor with AI and collaboration | Open source (GPL/AGPL editor; check) | Windows build available in 2025-2026 (**unverified** maturity); good for Rust/TS |
| **Neovim** | Keyboard-driven, any language via LSP | Free (Apache/Vim licence) | Optional; `lazy.nvim` + `nvim-lspconfig` + `roslyn.nvim` for C# (**unverified** plugin names current) |

Suggested setup: **Visual Studio 2026 Community** for C#/XAML/C++ and profiling, **VS Code** for TypeScript, Rust, Python, Luau and Markdown. Add Rider only if you'll pay for it.

### Licensing summary for selling apps

| Tool | Can a solo developer use the free tier to build a paid product? |
|---|---|
| Visual Studio 2026 Community | Yes for an individual, per the Community licence (re-read the terms if you form a company with more than 5 users or above the revenue threshold; **unverified** current limits) |
| VS Code | Yes (the editor licence is fine) |
| C# Dev Kit | Yes for individuals (same terms as VS Community) |
| Rider non-commercial | **No.** Commercial licence required |
| Cursor / Zed / Neovim | Check each; the editors themselves don't restrict commercial output (**unverified** for each plan) |

## Visual Studio 2026: settings and features to turn on

| Where | Setting / feature | Why |
|---|---|---|
| Tools → Options → Debugging | **Enable Just My Code** (on) for everyday work, off when stepping into libraries | Less noise |
| Tools → Options → Debugging → Symbols | Enable Microsoft Symbol Servers + NuGet.org symbol server; set a local cache folder | Step into framework and package code |
| Tools → Options → Debugging | **Enable Source Link support** | Download exact sources for packages that publish SourceLink |
| Debug → Windows → Exception Settings | Tick **Common Language Runtime Exceptions** to break when thrown | Catch swallowed exceptions |
| Debug → Windows | **Parallel Stacks**, **Tasks**, **Threads** | Async deadlocks |
| Debug → Performance Profiler (Alt+F2) | CPU Usage, .NET Object Allocation, Memory Usage | See [[Profiling CPU and Memory]] |
| Hot Reload | On save | XAML and C# tweaks without restarting |
| Code Cleanup on save | Configure a profile that applies `.editorconfig` | Consistent formatting |
| Text Editor → C# → Advanced | Enable full solution analysis (only on fast PCs) | See all warnings, not just open files |
| Environment → Preview Features | Leave defaults unless you want to test | Monthly updates bring changes |
| Installer workloads | **.NET desktop development**, **Desktop development with C++** (needed for native AOT), **WinUI application development** if you use WinUI | Native AOT needs the C++ toolchain |

Install or change workloads from the command line (handy for a fresh PC):

Not run — check before use.

```powershell
winget install --id Microsoft.VisualStudio.Community --override "--wait --quiet --add Microsoft.VisualStudio.Workload.ManagedDesktop --add Microsoft.VisualStudio.Workload.NativeDesktop --includeRecommended"
# The winget ID for VS 2026 may differ from VS 2022's (e.g. a version suffix); confirm with: winget search "Visual Studio Community"
```

Export your settings once (Tools → Import and Export Settings) and keep the `.vssettings` file with your dotfiles. A `.vsconfig` file at the repo root lists required workloads; VS prompts to install missing ones when the solution opens.

Not run — check before use.

```json
{
  "version": "1.0",
  "components": [
    "Microsoft.VisualStudio.Workload.ManagedDesktop",
    "Microsoft.VisualStudio.Workload.NativeDesktop"
  ]
}
```

### Shortcuts worth memorising (default C# profile)

| Shortcut | Action |
|---|---|
| `F5` / `Ctrl+F5` | Debug / run without debugger |
| `Shift+F5` / `Ctrl+Shift+F5` | Stop / restart debugging |
| `F9` | Toggle breakpoint |
| `F10` / `F11` / `Shift+F11` | Step over / into / out |
| `Ctrl+Shift+F10` | Set next statement (Run to Cursor is `Ctrl+F10`) |
| `F12` / `Alt+F12` | Go to definition / peek definition |
| `Shift+F12` | Find all references |
| `Ctrl+F12` | Go to implementation |
| `Ctrl+T` | Go to anything (files, types, members) |
| `Ctrl+.` | Quick actions and refactorings |
| `Ctrl+R, Ctrl+R` | Rename |
| `Ctrl+K, Ctrl+D` | Format document |
| `Ctrl+K, Ctrl+C` / `Ctrl+K, Ctrl+U` | Comment / uncomment |
| `Ctrl+-` / `Ctrl+Shift+-` | Navigate back / forward |
| `Ctrl+Q` | Feature search (find any menu item or setting) |
| `Alt+F2` | Performance Profiler |
| `Ctrl+Alt+P` | Attach to process |

## Rider (if you buy it)

Search Everywhere (`Double Shift`), `Alt+Enter` quick-fix, and solution-wide analysis are the main reasons to use it. It reads the same `.editorconfig` and supports WPF/WinUI XAML, though the designers are better in Visual Studio. When you activate it, choose the **commercial** licence for paid products. JetBrains itself recommends commercial if you plan to earn money from the work now or later.

Other Rider strengths: built-in decompiler (dotPeek engine) for stepping into packages without sources, a good database tool, dotTrace/dotMemory integration in the Ultimate pack (**unverified** current bundling), and the same keymap on Windows, macOS and Linux.

## VS Code: must-have extensions

Extension IDs are from general knowledge, so search the marketplace by name if one doesn't resolve.

| Area | Extension | ID |
|---|---|---|
| C# | C# Dev Kit (pulls in C#) | `ms-dotnettools.csdevkit` |
| TypeScript 7 | The dedicated TS 7 extension mentioned in the TS 7 announcement (built-in support "coming") | check the marketplace |
| Lint / format JS | ESLint, Prettier (or Biome) | `dbaeumer.vscode-eslint`, `esbenp.prettier-vscode`, `biomejs.biome` |
| Tests (JS) | Vitest | `vitest.explorer` |
| Rust | rust-analyzer, CodeLLDB (debugger), Even Better TOML | `rust-lang.rust-analyzer`, `vadimcn.vscode-lldb`, `tamasfe.even-better-toml` |
| Python | Python + Pylance, Ruff, Python Debugger | `ms-python.python`, `charliermarsh.ruff`, `ms-python.debugpy` |
| Luau / Roblox | Luau Language Server, Rojo, Selene, StyLua | `JohnnyMorganz.luau-lsp`, `evaera.vscode-rojo`, `Kampfkarren.selene-vscode`, `JohnnyMorganz.stylua` |
| C++ | C/C++, CMake Tools | `ms-vscode.cpptools`, `ms-vscode.cmake-tools` |
| Go | Go | `golang.go` |
| PowerShell | PowerShell (includes PSScriptAnalyzer, debugger) | `ms-vscode.powershell` |
| Git | GitLens (optional), GitHub Pull Requests, GitHub Actions | `eamodio.gitlens`, `GitHub.vscode-pull-request-github`, `github.vscode-github-actions` |
| Data | YAML, XML | `redhat.vscode-yaml`, `redhat.vscode-xml` |
| Quality of life | EditorConfig, Error Lens, Markdown All in One, Code Spell Checker | `EditorConfig.EditorConfig`, `usernamehw.errorlens`, `yzhang.markdown-all-in-one`, `streetsidesoftware.code-spell-checker` |
| AI | Claude Code extension (see [[AI Coding Assistant Workflow]]) | - |

Roblox-specific setup is covered in [[Roblox Dev Tooling]] and standalone Luau tooling in [[Luau Beyond Roblox - Lune and Standalone Tooling]]. This table only lists the extensions.

### Workspace recommendations (commit this)

Not run — check before use.

```jsonc
// .vscode/extensions.json — VS Code offers to install these when the folder opens
{
  "recommendations": [
    "ms-dotnettools.csdevkit",
    "EditorConfig.EditorConfig",
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "rust-lang.rust-analyzer"
  ],
  "unwantedRecommendations": ["ms-vscode.vscode-typescript-tslint-plugin"]
}
```

### Profiles and Settings Sync

- **Profiles** (gear → Profiles) keep separate extension sets and settings: e.g. "Roblox" (luau-lsp, Rojo, StyLua), "Web" (ESLint, Prettier, Vitest), "Writing" (Markdown only). Fewer extensions means a faster editor and fewer conflicts.
- **Settings Sync** (sign in with GitHub or Microsoft) syncs settings, keybindings, snippets, extensions and profiles across PCs.
- Export a profile (`.code-profile`) to share or back it up.

### `settings.json` starter

Not run — check before use.

```jsonc
{
  "editor.formatOnSave": true,
  "editor.rulers": [120],
  "editor.minimap.enabled": false,
  "editor.stickyScroll.enabled": true,
  "editor.inlayHints.enabled": "onUnlessPressed",
  "editor.bracketPairColorization.enabled": true,
  "editor.guides.bracketPairs": "active",
  "files.trimTrailingWhitespace": true,
  "files.insertFinalNewline": true,
  "files.exclude": { "**/bin": true, "**/obj": true, "**/target": true },
  "search.exclude": { "**/node_modules": true, "**/dist": true },
  "terminal.integrated.defaultProfile.windows": "PowerShell",
  "git.autofetch": true,
  "explorer.fileNesting.enabled": true,
  "explorer.fileNesting.patterns": { "*.cs": "${capture}.*.cs", "package.json": "package-lock.json, pnpm-lock.yaml, .npmrc" },
  "[typescript]": { "editor.defaultFormatter": "esbenp.prettier-vscode" },
  "[python]": { "editor.defaultFormatter": "charliermarsh.ruff" },
  "[rust]": { "editor.defaultFormatter": "rust-lang.rust-analyzer" },
  "[luau]": { "editor.defaultFormatter": "JohnnyMorganz.stylua" }
}
```

"PowerShell" as the default terminal profile means PowerShell 7 (`pwsh`) when it's installed; see [[Terminal and PowerShell Productivity]].

### VS Code shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Shift+P` | Command palette |
| `Ctrl+P` | Open file (type `@` for symbols, `:` for a line) |
| `Ctrl+Shift+F` | Search across files |
| `F12` / `Alt+F12` | Definition / peek |
| `Shift+F12` | References |
| `F2` | Rename |
| `` Ctrl+` `` | Terminal |
| `Ctrl+D` | Add next match to selection |
| `Alt+Click` / `Ctrl+Alt+Up/Down` | Multi-cursor |
| `Alt+Up/Down` | Move line |
| `Shift+Alt+F` | Format document |
| `Ctrl+.` | Quick fix |
| `F5` / `Shift+F5` / `F9` | Debug / stop / breakpoint |
| `Ctrl+K Z` | Zen mode |

## Debug and build configs

### `.vscode/launch.json` for several languages

Not run — check before use.

```jsonc
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": ".NET: launch console app",
      "type": "coreclr",
      "request": "launch",
      "preLaunchTask": "dotnet: build",
      "program": "${workspaceFolder}/src/MyTool/bin/Debug/net10.0/MyTool.dll",
      "args": ["--profile", "test"],
      "cwd": "${workspaceFolder}",
      "console": "integratedTerminal",
      "stopAtEntry": false
    },
    {
      "name": ".NET: attach",
      "type": "coreclr",
      "request": "attach",
      "processId": "${command:pickProcess}"
    },
    {
      "name": "Node: run current TS file",
      "type": "node",
      "request": "launch",
      "program": "${file}",
      "runtimeArgs": [],
      "skipFiles": ["<node_internals>/**"]
    },
    {
      "name": "Rust: debug binary",
      "type": "lldb",
      "request": "launch",
      "cargo": { "args": ["build", "--bin=img-resize"] },
      "args": []
    },
    {
      "name": "Python: current file (uv venv)",
      "type": "debugpy",
      "request": "launch",
      "program": "${file}",
      "console": "integratedTerminal",
      "justMyCode": true
    }
  ]
}
```

Notes: Node 22.18+/23.6+ strips TypeScript types natively, so a plain `node` launch can run erasable-only `.ts` files (see [[TypeScript Essentials for Apps]] and [[JavaScript Runtimes - Node, Bun and Deno]]). With C# Dev Kit you can often skip `launch.json` and use the Solution Explorer's Debug command. The Rust config needs CodeLLDB; on Windows MSVC builds you can also use `"type": "cppvsdbg"` from the C/C++ extension. Point Python at the uv venv with "Python: Select Interpreter" → `.venv\Scripts\python.exe`.

### `.vscode/tasks.json`

Not run — check before use.

```jsonc
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "dotnet: build",
      "type": "process",
      "command": "dotnet",
      "args": ["build", "${workspaceFolder}/MyApp.slnx", "-c", "Debug"],
      "problemMatcher": "$msCompile",
      "group": { "kind": "build", "isDefault": true }
    },
    {
      "label": "dotnet: test",
      "type": "process",
      "command": "dotnet",
      "args": ["test"],
      "problemMatcher": "$msCompile",
      "group": "test"
    },
    {
      "label": "pnpm: dev",
      "type": "shell",
      "command": "pnpm dev",
      "isBackground": true,
      "problemMatcher": []
    },
    {
      "label": "cargo: clippy",
      "type": "shell",
      "command": "cargo clippy -- -D warnings",
      "problemMatcher": "$rustc"
    }
  ]
}
```

`Ctrl+Shift+B` runs the default build task. Problem matchers turn compiler output into clickable errors.

## `.editorconfig`: works in all three IDEs

Not run — check before use.

```ini
root = true

[*]
indent_style = space
indent_size = 4
end_of_line = crlf
insert_final_newline = true
trim_trailing_whitespace = true
charset = utf-8

[*.{json,yml,yaml,ts,tsx,js,lua,luau}]
indent_size = 2

[*.{sh,tscn,tres,gd}]
end_of_line = lf

[*.md]
trim_trailing_whitespace = false

[*.cs]
csharp_style_namespace_declarations = file_scoped:warning
csharp_style_var_for_built_in_types = true:suggestion
dotnet_style_prefer_collection_expression = true:suggestion
csharp_prefer_primary_constructors = true:suggestion
dotnet_sort_system_directives_first = true
dotnet_diagnostic.CA2007.severity = none        # ConfigureAwait: off for app code
dotnet_diagnostic.IDE0005.severity = warning    # unused usings
dotnet_diagnostic.CA1848.severity = suggestion  # LoggerMessage delegates for hot paths
```

`IDE0005` only reports at build time if `<GenerateDocumentationFile>true</GenerateDocumentationFile>` is set (a long-standing quirk; **unverified** that it still applies in .NET 10). Enforce formatting in CI with `dotnet format --verify-no-changes`.

## Decision guide

| If... | Then... |
|---|---|
| WPF or WinUI with designers, or C++ | Visual Studio 2026 |
| You want Rider's refactoring and will pay | Rider commercial |
| TypeScript, Rust, Python, Luau, Markdown | VS Code with a per-stack profile |
| An AI-first editor appeals | Try Cursor or Zed on TS/Rust; keep VS for C# debugging |
| A slow, low-RAM laptop | VS Code + C# Dev Kit; turn off full solution analysis |
| Debugging a native crash in your C++/Rust DLL | Visual Studio (mixed-mode) or WinDbg, see [[Debugging Techniques]] |

## Quick reference

| File | Purpose | Commit? |
|---|---|---|
| `.editorconfig` | Formatting and analyzer severities | Yes |
| `.vsconfig` | Required VS workloads | Yes |
| `.vscode/extensions.json` | Recommended extensions | Yes |
| `.vscode/launch.json`, `tasks.json` | Debug and build | Yes (no secrets, no personal paths) |
| `.vscode/settings.json` | Workspace settings | Yes, if shared; personal settings go in user settings |
| `.vs/`, `.idea/workspace.xml` | Local IDE state | No |

## Checklist

- [ ] VS 2026 with .NET desktop + C++ workloads (and WinUI if used).
- [ ] Symbol servers and Source Link enabled.
- [ ] "Break when thrown" for CLR exceptions ready to tick.
- [ ] VS Code profiles per stack; Settings Sync on.
- [ ] Repo has `.editorconfig`, `.vsconfig`, `.vscode/extensions.json`, `launch.json`, `tasks.json`.
- [ ] Rider (if used) on a commercial licence for paid products.
- [ ] `vswhere.exe` reachable (Installer folder on `PATH`, or use a Developer PowerShell) so native AOT publishes work from any terminal.
- [ ] PowerShell 7 installed if `tasks.json` or scripts use `pwsh`; Windows PowerShell 5.1 alone can't run 7-only syntax (`??`, ternary).

## Worked example

**Goal:** one repo, `tycoon-tools/`, holds a WPF level editor (C#) for a Roblox tycoon game, a native AOT helper, a Python asset/build script and the game's own Luau code. It should open, build, format and debug the same way in Visual Studio 2026, VS Code and any AI agent. It also needs a read-only script that tells you what's missing on a new PC before you lose an hour to a linker error.

**Step 1 — check the PC.** This script asks `vswhere` which Visual Studio instances exist and whether the MSVC x64 tools (the native AOT linker) are installed. It also checks whether `vswhere` is on `PATH` and which CLIs are present. It changes nothing.

Ran with Windows PowerShell 5.1 (`powershell -NoProfile -ExecutionPolicy Bypass -File check-devbox.ps1`) on 2026-11-28. It reported Visual Studio Build Tools 2022 17.14.45 and **Build Tools 2026 18.11.0**, MSVC x64 tools present under `...\Microsoft Visual Studio\18\BuildTools`, `vswhere` **not** on `PATH`, `pwsh` and `rokit` not installed, and dotnet, node, python, git and code found. The missing `vswhere` on `PATH` is exactly what broke a native AOT publish on the same PC (see the worked example in [[Native Interop - P-Invoke, C++ and Native AOT]]).

```powershell
# check-devbox.ps1 - report what a repo needs vs what this PC has. Read-only.
# Works in Windows PowerShell 5.1 and PowerShell 7.
$ErrorActionPreference = 'Stop'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$rows = New-Object System.Collections.Generic.List[object]
function Add-Row($name, $ok, $detail) { $rows.Add([pscustomobject]@{ Check = $name; OK = $ok; Detail = $detail }) }

if (Test-Path $vswhere) {
    $all = & $vswhere -all -prerelease -products * -format json | ConvertFrom-Json
    foreach ($i in $all) { Add-Row 'VS instance' $true ("{0} {1}" -f $i.displayName, $i.catalog.productDisplayVersion) }
    $cpp = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
    if ($cpp) { Add-Row 'MSVC x64 tools (native AOT linker)' $true $cpp }
    else      { Add-Row 'MSVC x64 tools (native AOT linker)' $false 'missing: add Desktop development with C++' }
} else { Add-Row 'vswhere.exe' $false 'No Visual Studio Installer found' }

$onPath = [bool](Get-Command vswhere.exe -ErrorAction SilentlyContinue)
Add-Row 'vswhere on PATH (AOT publish outside a Dev shell)' $onPath $(if ($onPath) { 'ok' } else { 'add the Installer folder to PATH' })

foreach ($tool in 'dotnet','pwsh','node','python','git','code','rokit') {
    $cmd = Get-Command $tool -ErrorAction SilentlyContinue
    Add-Row $tool ([bool]$cmd) $(if ($cmd) { $cmd.Source } else { 'not found' })
}
$rows | Format-Table -AutoSize
```

A first version of this script used PowerShell 7 operators (`??` and `cond ? a : b`). It couldn't run because only Windows PowerShell 5.1 was installed, so the committed version sticks to 5.1 syntax. Either keep repo scripts 5.1-compatible, or install PowerShell 7 (`winget install Microsoft.PowerShell`) and call `pwsh` explicitly in `tasks.json`.

**Step 2 — fix what's missing.**

Not run — check before use.

```powershell
winget install Microsoft.PowerShell                       # pwsh 7.6 LTS
# Add the VS Installer folder to the user PATH so vswhere is found by ILCompiler targets
$inst = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer"
[Environment]::SetEnvironmentVariable('PATH', "$inst;" + [Environment]::GetEnvironmentVariable('PATH','User'), 'User')
# Rokit for the Luau tools (see Luau Beyond Roblox note), then in the repo:
rokit install
```

**Step 3 — commit the shared editor files.** Use a VS Code workspace file so each part of the repo gets the right formatter, plus a `.vsconfig` so Visual Studio prompts for the C++ workload.

Not run — check before use.

```jsonc
// tycoon-tools.code-workspace
{
  "folders": [
    { "path": "src", "name": "editor (C#)" },
    { "path": "tools", "name": "build scripts (Python)" },
    { "path": "roblox", "name": "game (Luau)" }
  ],
  "settings": {
    "dotnet.defaultSolution": "TycoonEditor.slnx",
    "python.defaultInterpreterPath": "${workspaceFolder:build scripts (Python)}/.venv/Scripts/python.exe",
    "[luau]": { "editor.defaultFormatter": "JohnnyMorganz.stylua" },
    "[python]": { "editor.defaultFormatter": "charliermarsh.ruff" },
    "terminal.integrated.defaultProfile.windows": "PowerShell"
  },
  "extensions": {
    "recommendations": [
      "ms-dotnettools.csdevkit", "charliermarsh.ruff", "ms-python.python",
      "JohnnyMorganz.luau-lsp", "JohnnyMorganz.stylua", "evaera.vscode-rojo",
      "EditorConfig.EditorConfig"
    ]
  }
}
```

```jsonc
// .vscode/tasks.json entry: publish the AOT helper with vswhere guaranteed on PATH
{
  "label": "publish: helper (AOT)",
  "type": "process",
  "command": "dotnet",
  "args": ["publish", "src/TycoonEditor.Helper", "-c", "Release", "-r", "win-x64"],
  "options": { "env": { "PATH": "C:\\Program Files (x86)\\Microsoft Visual Studio\\Installer;${env:PATH}" } },
  "problemMatcher": "$msCompile"
}
```

The second block is also Not run — check before use. `${env:PATH}` expansion inside `options.env` is standard VS Code variable syntax.

**Step 4 — tell the agent.** Add one line to the repo's `CLAUDE.md`: "Build: `dotnet build TycoonEditor.slnx`; format: `dotnet format`, `ruff format tools`, `stylua roblox`; run `tools/check-devbox.ps1` if a publish fails." See [[CLAUDE.md and AGENTS.md Templates per Project Type]].

## What great looks like

An editor setup is "right first time" when a fresh clone on a new machine (or a fresh AI agent session) can build, test, format and debug with no tribal knowledge:

- [ ] `.editorconfig` at the repo root with `root = true`, line endings, indentation and analyzer severities. `dotnet format --verify-no-changes`, Prettier/Biome `--check`, `ruff format --check`, `cargo fmt --check`, `gofmt -l` and `stylua --check` agree with it and run in CI.
- [ ] `.gitattributes` sets `* text=auto` and forces LF for shell scripts, so editors on Windows don't introduce CRLF noise.
- [ ] `.vscode/extensions.json` recommends the exact extensions; `.vsconfig` lists Visual Studio workloads; `rokit.toml`, `global.json`, `.node-version`, `rust-toolchain.toml` or `.python-version` pin toolchains.
- [ ] `launch.json` and `tasks.json` contain no personal absolute paths (`${workspaceFolder}` only) and every configuration actually starts.
- [ ] **Format on save** is on, using the project formatter, not the editor's built-in default.
- [ ] **Agent instructions** exist (`CLAUDE.md`, `AGENTS.md` and/or `.github/copilot-instructions.md`) naming the build, test, lint and run commands, the folder map and the rules the code must follow.
- [ ] Secrets never live in workspace settings; `.vscode/settings.json` is safe to commit.

## Editor support for the rest of the stack

The main tables cover C#, C++, TypeScript, Rust, Python and Luau. For the other languages in this section:

| Language | Best editor | Language server / extension | Formatter / linter | Debugger |
|---|---|---|---|---|
| **Go** | VS Code or GoLand | `golang.go` (uses `gopls`) | `gofmt`/`goimports`, `staticcheck`, `golangci-lint` | Delve (`dlv`), installed by the extension |
| **Kotlin (Android)** | Android Studio | Built in (K2 mode by default in recent versions, **unverified** default) | ktlint or Spotless, detekt | Built in |
| **Kotlin (server/CLI)** | IntelliJ IDEA (Community is free) | Built in; JetBrains' official Kotlin LSP for VS Code is still pre-release (**unverified** status) | ktlint, detekt | Built in |
| **Swift** | Xcode (required for iOS signing and simulators) | VS Code: `swiftlang.swift-vscode` with SourceKit-LSP | `swift-format` (bundled with recent toolchains) or SwiftLint | LLDB |
| **GDScript** | Godot editor, or VS Code via `geequlim.godot-tools` | Godot's built-in LSP (port 6005 by default) | `gdformat`/`gdlint` from gdtoolkit (community) | Godot debug adapter (port 6006 by default) |
| **SQL** | DataGrip, VS Code + database extension, or `psql`/`sqlite3` | `sqls` or vendor extensions | `sqlfluff` | Query plans (`EXPLAIN`) rather than a debugger |
| **Shaders** | VS Code | HLSL Tools, Shader languages support, WGSL extensions | `clang-format` for HLSL/GLSL | RenderDoc, PIX |

Port numbers and the Android Studio default are from memory — check the current docs.

## AI assistant setup in the editor

| Assistant | Where it reads project rules | Notes |
|---|---|---|
| Claude Code (terminal + IDE extensions for VS Code and JetBrains) | `CLAUDE.md` (repo root and subfolders), `.claude/settings.json` for permissions and hooks, `.mcp.json` for project MCP servers | Deny reads of `.env` and key files in settings; see [[AI Coding Assistant Workflow]] |
| GitHub Copilot (VS Code, Visual Studio, JetBrains) | `.github/copilot-instructions.md`, `*.instructions.md` files, `AGENTS.md` (support **unverified** per IDE) | Agent mode can run terminal commands; review its tool approvals |
| Cursor | `.cursor/rules/*.mdc` (older `.cursorrules` is legacy), `AGENTS.md` | VS Code fork: Microsoft's C# Dev Kit is not available |
| Other agents (Codex CLI, Gemini CLI, Zed agents) | `AGENTS.md` (widely adopted cross-tool file) | Keep one source of truth and point the others at it |

Practical rule: write the rules once in `AGENTS.md` or `CLAUDE.md`, and make the other files one line that says "Follow AGENTS.md". Duplicated rule files drift apart within weeks.

Not run — check before use.

```markdown
<!-- AGENTS.md (or CLAUDE.md) — keep it short and factual -->
# Project rules for coding agents

## Commands
- Build: `dotnet build -c Debug` (solution: `src/App.slnx`)
- Test: `dotnet test --no-build`
- Format check: `dotnet format --verify-no-changes`
- Web UI: `pnpm --dir web dev` / `pnpm --dir web test`

## Layout
- `src/App.Core` pure logic, no UI references
- `src/App.Wpf` views and view models only
- `tests/` mirrors `src/`

## Rules
- C# 14 on .NET 10, nullable on, warnings are errors. No `async void` except event handlers.
- Never read or print `.env`, `*.pfx`, `secrets.json`.
- Add or update a test with every behaviour change.
```

## Common AI mistakes with editor config

| Mistake | Fix |
|---|---|
| Hard-coding `C:\Users\<name>\...` in `launch.json` or `settings.json` | Use `${workspaceFolder}`, `${env:USERPROFILE}` or tool discovery |
| Recommending deprecated extensions (the old `ms-vscode.csharp` ID, TSLint, Python "linting" settings that moved to separate Ruff/Pylint extensions) | Check the Marketplace page date; prefer the publisher's current extension |
| Setting `"editor.defaultFormatter"` globally to Prettier, then formatting C# or Python with nothing | Scope formatters per language: `"[csharp]": { ... }`, `"[python]": { "editor.defaultFormatter": "charliermarsh.ruff" }` |
| Both ESLint and Prettier (or Biome and Prettier) fixing on save | One formatter per language; ESLint for rules only |
| `.editorconfig` without `root = true` | Settings from a parent folder leak in |
| Turning off analyzers to "fix" warnings | Fix the code or downgrade one rule with a justified `.editorconfig` entry |
| Writing rules for an agent in five different files | One `AGENTS.md`/`CLAUDE.md`; others point to it |

## Second worked example - a Godot indie game with GDScript and C# in VS Code

**Goal:** a small Godot 4 game where gameplay is in GDScript, a performance-sensitive pathfinding module is in C#, and both are edited and debugged from VS Code while the Godot editor stays open for scenes. This rotates away from the desktop-app example above; engine choice is covered in [[Game Engine Picker]].

Steps (Not run — check before use; setting names are from memory of Godot 4.x):

1. **Godot editor → Editor Settings → Text Editor → External**: tick *Use External Editor*, set *Exec Path* to the `code` executable, *Exec Flags* to `{project} --goto {file}:{line}:{col}`.
2. **Editor Settings → Network → Language Server**: keep the default port (6005) and leave *Enable Smart Resolve* on.
3. Install VS Code extensions: `geequlim.godot-tools` (GDScript LSP client + debugger) and `ms-dotnettools.csharp` (C# Dev Kit is optional for a Godot C# project).
4. Commit the files below.

```jsonc
// .vscode/extensions.json
{ "recommendations": ["geequlim.godot-tools", "ms-dotnettools.csharp", "editorconfig.editorconfig"] }
```

```jsonc
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "GDScript: launch main scene",
      "type": "godot",
      "request": "launch",
      "project": "${workspaceFolder}",
      "port": 6007,              // debugger port; from memory, check the extension README
      "address": "127.0.0.1",
      "launch_game_instance": true
    },
    {
      "name": "C#: launch Godot with debugger",
      "type": "coreclr",
      "request": "launch",
      "program": "${env:GODOT4}", // path to the Godot .NET editor exe, set per machine
      "args": ["--path", "${workspaceFolder}"],
      "cwd": "${workspaceFolder}",
      "stopAtEntry": false
    }
  ]
}
```

```ini
# .editorconfig additions for a Godot repo
[*.gd]
indent_style = tab        # Godot's GDScript style guide uses tabs
indent_size = 4

[*.{tscn,tres,godot,import}]
# Godot writes these itself; don't let editors reformat them
indent_style = unset
end_of_line = lf
```

```gitattributes
# .gitattributes
* text=auto eol=lf
*.png binary
*.ogg binary
*.import text eol=lf
```

Checks before calling it done:

- Ctrl+Click a function in a `.gd` file jumps to its definition (LSP connected). If not, the Godot editor must be open on the same project.
- A breakpoint in `player.gd` stops the game launched from VS Code; a breakpoint in `Pathfinder.cs` stops under the `coreclr` configuration.
- `gdformat --check .` and `dotnet format --verify-no-changes` pass in CI.
- `.godot/` (the import cache) is in `.gitignore`; `*.import` files are committed.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Rider non-commercial licence used for a paid app | Switch to commercial before you ship |
| C# Dev Kit missing in a VS Code fork | Use the fork's open-source C# extension, or Microsoft's VS Code for C# |
| `launch.json` points at `net8.0` after upgrading | Update `program` to the new TFM folder, or use the Dev Kit debug command |
| Formatting fights between Prettier and ESLint | Use `eslint-config-prettier`, or Biome for both |
| VS Code slow with many extensions | Profiles; `Developer: Show Running Extensions` to find the slow one |
| Native AOT publish fails with linker errors | Install the C++ workload; open "Developer PowerShell for VS" |
| Breakpoints not hit in Release | Use Debug, or disable "Just My Code" and ensure PDBs are present |
| AOT publish works in VS but fails in a plain terminal (`'vswhere.exe' is not recognized`, MSB3073) | Put the VS Installer folder on `PATH` or use Developer PowerShell; see the worked example |
| Repo scripts written for `pwsh` run under Windows PowerShell 5.1 | Call `pwsh` explicitly, or keep scripts 5.1-compatible (no `??`, ternary, `&&`) |
| Two VS installs (2022 Build Tools + 2026) picking the wrong MSBuild | Pin the SDK with `global.json`; check `vswhere -all` and use the 2026 Developer shell |
| GDScript LSP "couldn't connect" in VS Code | The Godot editor must be running on the same project; check the LSP port in Editor Settings matches the extension |
| Agent rules duplicated in `CLAUDE.md`, `.cursorrules` and `copilot-instructions.md` | Keep one file and point the others at it |
| Personal paths in committed `launch.json` | Use `${workspaceFolder}` and environment variables such as `${env:GODOT4}` |

## FAQ

**Do I need the full Visual Studio 2026 IDE, or are Build Tools enough?**
Build Tools (with the C++ and .NET workloads) are enough to build, test and AOT-publish from the CLI or CI. You need the IDE for the WPF/WinUI designers, the profiler UI, Parallel Stacks and mixed-mode debugging.

**Is VS Code with C# Dev Kit enough for the WPF app?**
For editing and simple debugging, yes. For XAML designer work, Hot Reload polish and profiling, Visual Studio is still much better. Many solo devs edit in VS Code and debug or profile in VS.

**Can I use Cursor or another fork for C#?**
You can, but Microsoft's C# Dev Kit licence targets Microsoft's VS Code builds, so forks use open-source C# extensions instead. Keep Visual Studio or VS Code for debugging C# (**unverified** current enforcement).

**What should I commit for an AI agent's sake?**
`.editorconfig`, `.vsconfig`, `.vscode/extensions.json`, `tasks.json`/`launch.json` without personal paths, and a `CLAUDE.md` that names the build, test and format commands. Agents follow the same files as humans. See [[Giving AI the Right Context]].

**How do I keep Roblox, web and C# extensions from slowing each other down?**
Use VS Code profiles per stack (Roblox, Web, C#) or a multi-root workspace with recommendations. Check `Developer: Show Running Extensions` when the editor gets slow.

**Which Visual Studio version am I actually running?**
Run `vswhere -all -prerelease -format json` (it lists every instance with `catalog.productDisplayVersion`), or use Help → About. A Build Tools 2026 18.11.0 install was seen on 2026-11-28, and 18.12.0 was reported released on 2026-11-10 (secondary source).

**Is Rider worth paying for as a solo dev?**
Only if you'll use its refactoring and inspections daily. You must buy the commercial licence for paid apps. Visual Studio Community plus VS Code covers everything else for free.

**Where do I set analyzer severities so every IDE agrees?**
In `.editorconfig` (`dotnet_diagnostic.<ID>.severity`). All three IDEs and `dotnet build` read it. Combine it with `TreatWarningsAsErrors` in `Directory.Build.props`. See [[Static Analysis and Nullable Reference Types]].
**Which file should hold instructions for AI coding agents?**
`AGENTS.md` is read by the widest range of tools; Claude Code reads `CLAUDE.md`, Copilot reads `.github/copilot-instructions.md`, Cursor reads `.cursor/rules/`. Write the content once and have the others reference it. See [[Giving AI the Right Context]].

**What's the best editor for Swift if most work happens on Windows?**
Xcode on a Mac (or a cloud Mac) is required for iOS builds, signing and simulators. VS Code with the Swift extension is fine for editing shared Swift packages and server-side Swift. See [[Kotlin and Swift for Companion Apps]].

**Can VS Code edit GDScript well?**
Yes, through `godot-tools`, which talks to the Godot editor's language server. The Godot editor must be open on the project for completions and go-to-definition to work.

## Unverified / changes fast

- VS Community licence thresholds for companies; winget ID for VS 2026.
- Cursor/Windsurf/Zed plan terms and Windows maturity; C# Dev Kit restriction in forks.
- Rider bundling of dotTrace/dotMemory.
- Neovim C# plugin names.
- TS 7 VS Code extension name (built-in support was "coming" at the 7.0 announcement).
- Extension IDs listed from general knowledge.
- Visual Studio 2026 18.12.0 was reported released on 2026-11-10 (Elevenforum summary, not Microsoft's page). Monthly updates move menu items and defaults.
- Build Tools 2026 18.11.0 and MSVC 14.51 were seen installed via `vswhere` on 2026-11-28. Treat these as one machine's state, not the latest release.
- Added 2026-12-01: Godot LSP/debugger default ports (6005/6006/6007), the `godot-tools` launch configuration keys, the Kotlin LSP for VS Code status, Android Studio's K2 default, Copilot's `AGENTS.md` support per IDE and the Cursor rules file format are from memory (**unverified**).

## Real-world references

- [[Template - .NET Solution Conventions]]: solution layout, `Directory.Build.props` and `.editorconfig` defaults that fit these IDE files.
- [[Coding Conventions - CSharp, TypeScript and Luau]]: the style rules the `.editorconfig` above enforces.
- [[Template - VS Code Extension]] and [[VS Code and Obsidian Plugins Build Guide]]: if you build editor tooling yourself.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: VS Code (Code - OSS) and Zed source, to see how editors are built.
- [[Official Documentation Directory]]: where Visual Studio, VS Code and JetBrains docs live.
- Visual Studio 2026 release notes: https://learn.microsoft.com/en-us/visualstudio/releases/2026/release-notes
- VS Code docs: https://code.visualstudio.com/docs
- vswhere: https://github.com/microsoft/vswhere

## Sources

- https://devblogs.microsoft.com/visualstudio/visual-studio-2026-is-here-faster-smarter-and-a-hit-with-early-adopters — VS 2026 GA and compatibility (checked 2026-11)
- https://learn.microsoft.com/en-us/visualstudio/releases/2026/release-notes — monthly update model (checked 2026-11)
- https://blog.jetbrains.com/blog/2024/10/24/webstorm-and-rider-are-now-free-for-non-commercial-use/ — non-commercial licence terms (checked 2026-11)
- https://www.jetbrains.com/help/rider/2026.2/Register.html — licence activation, telemetry note (checked 2026-11)
- https://learn.microsoft.com/visualstudio/subscriptions/vs-c-sharp-dev-kit — C# Dev Kit licensing (checked 2026-11)
- https://code.visualstudio.com/docs/csharp/cs-dev-kit-faq — Dev Kit sign-in and licence FAQ (checked 2026-11)
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ — TS 7 language service and editor support (checked 2026-11)
- https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/ — C++ workload prerequisite (checked 2026-11)
- https://nodejs.org/api/typescript.html — Node type stripping default versions (checked 2026-11)
- https://www.elevenforum.com/t/visual-studio-2026-version-18-12-0-released.50763/ — VS 2026 18.12.0 on 2026-11-10 (secondary, checked 2026-11-28)
- Local run on 2026-11-28: `check-devbox.ps1` under Windows PowerShell 5.1 (vswhere output, missing pwsh/rokit, vswhere not on PATH)
- https://docs.godotengine.org/en/stable/tutorials/editor/external_editor.html — external editor exec flags (doc home, not re-fetched 2026-12-01)
- https://agents.md — the cross-tool `AGENTS.md` convention (not re-fetched 2026-12-01)
- https://code.visualstudio.com/docs/copilot/copilot-customization — Copilot custom instructions files (doc home, not re-fetched 2026-12-01)

## Related
- [[Linters and Formatters Across Languages]]: which formatter/linter each editor should run on save
- [[Languages & Tooling MOC]]
- [[Debugging Techniques]]
- [[Profiling CPU and Memory]]
- [[AI Coding Assistant Workflow]]
- [[Terminal and PowerShell Productivity]]
- [[Roblox Dev Tooling]]
- [[Luau Beyond Roblox - Lune and Standalone Tooling]]
- [[Modern CSharp Cheat Sheet]]
- [[TypeScript Essentials for Apps]]
- [[Rust for App Developers]]
- [[Python for Tools and Automation]]
- [[Static Analysis and Nullable Reference Types]]
- [[Game Engine Picker]]
- [[Kotlin and Swift for Companion Apps]]
- [[Go for Tools and CLIs]]
