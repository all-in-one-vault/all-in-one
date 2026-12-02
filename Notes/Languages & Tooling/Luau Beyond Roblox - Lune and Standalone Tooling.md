---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, luau, lune, tooling]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Running Luau outside Roblox Studio: Lune 0.11 scripts for builds and place-file edits, Lute, the luau CLI and analyzer, luau-lsp, StyLua, Selene, Darklua, Rokit, Wally and pesde, with commands checked against the docs on 2026-11-28, a sample build script and when to pick Lune over Python or PowerShell."
use-when: ["writing build or asset scripts for a Roblox project in Luau", "editing .rbxl/.rbxm files from a script", "testing pure Luau logic outside Studio", "setting up the Roblox toolchain (Rokit, Rojo, StyLua, Selene, luau-lsp)", "choosing between Lune, Python and PowerShell for a Roblox task"]
stack: [luau, lune, rojo, roblox]
level: intermediate
verified: 2026-11-28
---

# Luau Beyond Roblox - Lune and Standalone Tooling

Luau is Roblox's typed Lua dialect, but it also runs **outside** Studio. That matters for a Roblox developer who wants one language for game code, build scripts, data generation and tests. This note covers the standalone runtimes (**Lune**, **Lute**, the plain `luau` CLI) and the toolchain around them. The language itself is in [[Luau Language Essentials]] and [[Luau Strict Typing and the New Type Solver]]. Studio-side tooling and Rojo setup are in [[Roblox Dev Tooling]] and [[Studio Workflow, Tooling and Testing]].

> [!summary] TL;DR
> - **Lune** (latest **0.11.1**, 2026-10-21) is a standalone Luau runtime written in Rust with an async API and built-in libraries for files, network, processes, serialisation and **Roblox place/model files** (`@lune/roblox`). Use it for build scripts and place-file automation.
> - Run scripts with `lune run <name>` (searches the current folder, then `lune/` and `.lune/`), list them with `lune list`, write editor types and a `.luaurc` with `lune setup`, and pack a script into an executable with `lune build <file> -o <out>`.
> - Spawning programs is `process.exec` (blocking) or `process.create` (background). `process.spawn` was removed in Lune 0.9.0 (2025-04-25). Old examples using it are out of date.
> - Install tools per project with **Rokit** (`rokit.toml`), so everyone gets the same Rojo, Lune, StyLua, Selene and Wally versions.
> - **Lute** (luau-lang org) has a 1.0.0 release but its own README says it is not finished. Pure logic can be unit-tested with Lune; engine code still needs Studio.

## Use this note when

- You want automation for a Roblox project without leaving Luau.
- You need to read or patch a `.rbxl`, `.rbxlx`, `.rbxm` file from a script (bulk-rename parts, strip unused assets, inject generated data).
- You're setting up the command-line toolchain on a new PC or in CI.
- **Read instead:** [[Roblox Dev Tooling]] for Rojo project layout and Studio plugins; [[Python for Tools and Automation]] for image processing and general scripting; [[Terminal and PowerShell Productivity]] for Windows-wide automation; [[Test Runners per Language Compared]] for how Luau testing compares with other languages.

## The landscape

| Tool | What it is | Typical use | Status (checked 2026-11-28) |
|---|---|---|---|
| **Lune** (`lune-org/lune`) | Standalone Luau runtime in Rust, async, rich standard library including Roblox file formats | Build scripts, place-file edits, codegen, small CLIs, outside-Studio tests | Active. 0.11.1 released 2026-10-21 (HTTPS certificate security fix for `net.request`). 0.11.0 on 2026-10-11. docs.rs still showed 0.10.4 when checked |
| **Lute** (`luau-lang/lute`) | General-purpose Luau runtime from the Luau team's org, with a `std` library built with Roblox | Luau as a general scripting language | README mentions a 1.0.0 release as a stable base but says it is not a finished product. Latest version number and CLI commands **unverified** |
| **`luau` CLI** | The reference interpreter from `luau-lang/luau` | Run a script with only the standard library | Stable, ships with Luau releases |
| **`luau-analyze`** | The type checker / linter from the same repo | Type-check scripts in CI | Stable |
| **luau-lsp** | Language server (VS Code extension `JohnnyMorganz.luau-lsp`) with Roblox definitions and Rojo sourcemap support | Editor completion, type errors, `luau-lsp analyze` in CI | Active. Rojo 7.3.0+ needed for sourcemap features |
| **Rojo** | Syncs files ↔ Studio, builds place files | Git-friendly projects | Active ([[Roblox Dev Tooling]]) |
| **StyLua** | Formatter | `stylua src` | Active |
| **Selene** | Linter with a Roblox standard library | `selene src` | Active |
| **Darklua** | Code transformer: bundles requires, converts path requires to instance requires, strips or renames | Making require-by-string code work in Roblox, bundling for distribution | Active. docs.rs had 0.18.0; latest **unverified** |
| **Rokit** | Toolchain manager (successor to Aftman/Foreman) | Pin tool versions per project | Active |
| **Wally** | Package manager for Roblox (`wally.toml`) | Pulling community packages | Long-standing |
| **pesde** | Newer package manager supporting Roblox, Lune and Luau targets (`pesde.toml`) | Packages that work in Lune and Roblox | Active (**unverified** adoption level) |

## Installing the toolchain with Rokit

Rokit reads a `rokit.toml` at the repo root and installs pinned versions of GitHub-released tools. The commands below are from the Rokit README and the Lune install page (checked 2026-11-28). Run `rokit <command> --help` for flags.

Not run — check before use.
```powershell
# one-time: install Rokit itself (official PowerShell installer from the Rokit README)
Invoke-RestMethod https://raw.githubusercontent.com/rojo-rbx/rokit/main/scripts/install.ps1 | Invoke-Expression
# or download rokit.exe from the releases page and run: rokit.exe self-install

# in the repo:
rokit init                      # creates rokit.toml in the current folder
rokit add lune                  # short form shown on the Lune install page
rokit add rojo-rbx/rojo         # owner/repo form for other tools
rokit add JohnnyMorganz/StyLua
rokit add Kampfkarren/selene
rokit add UpliftGames/wally
rokit install                   # on a fresh clone or CI runner
rokit update lune               # move a tool to its latest version
rokit list                      # what is installed
rokit self-update               # update Rokit itself
lune --version
```

Add `--global` to `rokit add` or `rokit update` to install a tool for your user rather than the project (from the Lune install page).

Not run — check before use. The file layout is the Aftman-style `[tools]` table; exact format **unverified** against the Rokit docs.
```toml
# rokit.toml (versions are placeholders; pin real ones)
[tools]
rojo   = "rojo-rbx/rojo@x.y.z"
lune   = "lune-org/lune@0.11.1"
stylua = "JohnnyMorganz/StyLua@x.y.z"
selene = "Kampfkarren/selene@x.y.z"
wally  = "UpliftGames/wally@x.y.z"
```

Other install routes from the Lune docs: GitHub release binaries (also work with Foreman and Aftman), `scoop bucket add lune https://github.com/CompeyDev/lune-packaging.git` then `scoop install lune` (community-maintained), `cargo install lune --locked` (needs the latest Rust), or `cargo binstall lune`.

## Lune basics

| Command | Does (confirmed in the Lune docs or source, 2026-11-28) |
|---|---|
| `lune run build` | Runs `build.luau`. Search order: current folder, `./lune/`, `./.lune/`, `~/lune/`, `~/.lune/`. `.lua` also works but `.luau` is recommended |
| `lune run path/to/script.luau arg1 arg2` | Runs a file with arguments (`process.args`). An absolute path skips the search |
| `lune run -` | Runs a script piped in on stdin: `echo "print 'hi'" \| lune run -` |
| `lune run some-folder` | Runs a folder that contains `init.luau` (regression fixed in 0.10.1) |
| `lune list` | Lists scripts in `lune/` or `.lune/`, with the description taken from a top comment starting `-->` |
| `lune setup` | Generates type definition files and creates or updates a standard `.luaurc` (since 0.9.4; before that it wrote VS Code settings). Restart the editor afterwards |
| `lune build script.luau -o tool.exe -t windows-x86_64` | Packs a script into a standalone executable. `-o/--output` defaults to the input name with an executable extension. `-t/--target` takes `os-arch` and defaults to the current system (exact target names **unverified**) |
| `lune` with no arguments | Opens a REPL in recent versions (**unverified**, not on the docs page checked) |

Since 0.9.0, `lune run` no longer eats flags: everything after the script name goes to `process.args`, including a literal `--`.

### Standard libraries

Names checked against the API reference where noted; others are from the changelog.

| Require | Gives you |
|---|---|
| `@lune/fs` | `readFile`, `writeFile`, `readDir`, `writeDir`, `isFile`, `isDir`, `removeFile`, `removeDir`, `copy`, `move`, `metadata` (`size` field added in 0.11.0) |
| `@lune/process` | Properties `os`, `arch`, `endianness`, `args`, `cwd`, `env`. Functions `exit(code)`, `exec(program, params, options)` (waits, returns `{ ok, code, stdout, stderr }`), `create(program, params, options)` (background, returns readers and writers). Options: `cwd`, `env`, `shell`, `stdio`. **No `spawn`** since 0.9.0 |
| `@lune/net` | `net.request` (HTTP client), `net.serve` (HTTP/WebSocket server; the handle's stop is `handle:stop()` since 0.11.0). Since 0.10.0 also submodules `net.http`, `net.tcp` (`net.tcp.connect`) and `net.ws`. `net.jsonEncode/jsonDecode` were removed in 0.9.0 |
| `@lune/serde` | `serde.encode/decode` for `"json"`, `"jsonc"` (0.10.4), `"yaml"`, `"toml"`; `compress/decompress` including zstd (0.10.2) |
| `@lune/stdio` | Coloured output, prompts (`stdio.prompt`), `stdio.write`, `stdio.ewrite` |
| `@lune/task` | `task.spawn`, `task.defer`, `task.delay`, `task.wait` (same names as Roblox) |
| `@lune/datetime` | Dates and formatting |
| `@lune/luau` | Compile and load Luau source at runtime |
| `@lune/regex` | Real regular expressions (unlike Lua patterns, see [[Regex and Text Processing Cheat Sheet]]) |
| `@lune/roblox` | Read and write Roblox place/model files and work with an Instance tree outside Studio |

### Editing place and model files with `@lune/roblox`

`@lune/roblox` deserialises a place into a `DataModel`-like tree, lets you walk and modify instances with familiar APIs (`GetChildren`, `FindFirstChild`, properties), and serialises it back. It is not the engine: no physics, no running scripts, and some properties or newer classes may not be supported. Always work on a copy and open the result in Studio before publishing.

Functions confirmed on the API reference page (2026-11-28):

| Function | Notes |
|---|---|
| `deserializePlace(contents: string) -> DataModel` | Takes file **contents**, not a path. Use `fs.readFile` first |
| `deserializeModel(contents: string) -> { Instance }` | Returns an array of instances |
| `serializePlace(game, xml: boolean?) -> string` | Binary by default; pass `true` for `.rbxlx` XML |
| `serializeModel(instances, xml: boolean?) -> string` | Same `xml` flag |
| `getReflectionDatabase()` | Bundled class, property and enum data |
| `implementProperty(className, propertyName, getter, setter?)` / `implementMethod(className, methodName, callback)` | Add behaviour the engine would normally provide |
| `getAuthCookie(raw: boolean?) -> string?` | Reads the local Studio login cookie. Only for official Roblox endpoints; never log or commit it |
| `studioApplicationPath()`, `studioContentPath()`, `studioPluginPath()`, `studioBuiltinPluginPath()` | Paths to a local Studio install (files may not exist) |

0.10.5 (2026-07-02) added `registerClass` and `registerService` and allowed several independent DOMs (exact use **unverified**).

Not run — check before use.
```luau
--!strict
--> Prefix every Part under Workspace.Map with "Map_"
-- .lune/rename-parts.luau
local fs = require("@lune/fs")
local roblox = require("@lune/roblox")
local process = require("@lune/process")

local input = process.args[1] or "build/game.rbxl"
local output = process.args[2] or "build/game.patched.rbxl"

local game = roblox.deserializePlace(fs.readFile(input))
local map = game:GetService("Workspace"):FindFirstChild("Map")
if not map then
	print("No Workspace.Map found")
	process.exit(1)
end

local count = 0
for _, inst in map:GetDescendants() do
	if inst:IsA("BasePart") and string.sub(inst.Name, 1, 4) ~= "Map_" then
		inst.Name = "Map_" .. inst.Name
		count += 1
	end
end

fs.writeFile(output, roblox.serializePlace(game))
print(`Renamed {count} parts -> {output}`)
```

Run with `lune run rename-parts build/game.rbxl build/out.rbxl`. The `-->` line is what `lune list` shows as the description.

## A sample build script

Generates a Luau data module from a CSV of shop items, then formats, lints and builds the place with Rojo. One language from data to place file.

Not run — check before use. Uses `process.exec`, the current name since Lune 0.9.0.
```luau
--!strict
--> Generate data modules, format, lint and build the place
-- .lune/build.luau
local fs = require("@lune/fs")
local process = require("@lune/process")

local function run(program: string, args: { string })
	local result = process.exec(program, args)
	if not result.ok then
		print(`{program} failed (exit {result.code}):\n{result.stderr}`)
		process.exit(1)
	end
	print(result.stdout)
end

-- 1. CSV -> Luau table
local csv = fs.readFile("data/shop.csv")
local lines = string.split(csv, "\n")
local out = { "-- generated by .lune/build.luau, do not edit", "return {" }
for i, line in lines do
	if i == 1 or line == "" then continue end            -- skip header and blank lines
	local id, name, price = string.match(line, "^([^,]+),([^,]+),(%d+)")
	if id and name and price then
		table.insert(out, `\t["{id}"] = \{ name = "{name}", price = {price} },`)
	end
end
table.insert(out, "}")
fs.writeFile("src/shared/Generated/ShopItems.luau", table.concat(out, "\n"))

-- 2. Format, lint, build
run("stylua", { "src" })
run("selene", { "src" })
run("rojo", { "build", "default.project.json", "-o", "build/game.rbxl" })
print("Build OK")
```

The CSV parser above breaks on quoted commas. For real data, use `@lune/serde` with JSON, or validate the CSV first. On Windows, if a tool is a `.cmd` shim rather than an `.exe`, pass `{ shell = true }` as the third argument to `process.exec`. Never put prices that matter only on the client; the server must own them ([[Monetisation Policy, Safety and Age Rules]], [[Client-Server Architecture and Remote Security]]).

## Testing Luau outside Studio

| What | How |
|---|---|
| Pure modules (maths, pricing, inventory rules, data validation) | Keep them free of `game:GetService` calls; `require` them from a Lune test script and assert results |
| Test framework | A small hand-written `expect` helper, or a Lune-compatible test library from pesde (choice **unverified**); TestEZ and Jest-Lua run inside Roblox |
| Engine-dependent code | Run in Studio (Run mode / a test place) or Open Cloud Luau execution; see [[Studio Workflow, Tooling and Testing]] and [[Testing Roblox Games]] |
| Type checks | `luau-lsp analyze` with Roblox definitions and a Rojo sourcemap, in CI |
| CI | Rokit install → `stylua --check src` → `selene src` → `luau-lsp analyze` → `lune run test` |

Not run — check before use.
```luau
--!strict
--> Minimal test runner for pure modules
-- .lune/test.luau
local Pricing = require("../src/shared/Pricing")   -- relative to this file (require-by-string since Lune 0.10.0)

local failed = 0
local function expectEq(name: string, got: any, want: any)
	if got ~= want then
		failed += 1
		print(`FAIL {name}: got {got}, want {want}`)
	else
		print(`ok   {name}`)
	end
end

expectEq("no discount", Pricing.final(100, 0), 100)
expectEq("10% off", Pricing.final(100, 0.1), 90)
expectEq("never negative", Pricing.final(10, 2), 0)

if failed > 0 then
	require("@lune/process").exit(1)
end
```

## Require paths and Darklua

Luau **require-by-string** uses `/` separators, and relative paths must start with `./` or `../`. Aliases come from `.luaurc` (for example `@shared/Pricing`). Inside an `init.luau`, use `@self/Child` to reach sibling files (Lune 0.9.0+). Lune 0.9.0 dropped bare-name requires like `require("foo")`; they must be paths. Lune 0.10.0 moved to Luau's own require-by-string APIs, so relative non-`@self` requires from `init.luau` may behave differently from older versions.

Roblox introduced require-by-string in the engine in January 2025 (DevForum "Introducing Require-by-String", release 647), and added a `@game` alias for the DataModel root in January 2026. Instance names containing `/` can't be reached by string paths, and `init` handling can differ from Rojo. When Roblox doesn't resolve a form you use, **Darklua** rewrites path requires into instance requires as a build step, guided by the Rojo sourcemap. Keep one require style across the project.

Not run — check before use. `lune setup` now writes its own `.luaurc` entries, so merge rather than overwrite.
```json
{
  "languageMode": "strict",
  "aliases": {
    "shared": "src/shared",
    "server": "src/server"
  }
}
```

### Darklua

Darklua looks for `.darklua.json` or `.darklua.json5` in the folder where you run it; otherwise pass `-c/--config <path>`. The Roblox require mode takes a `rojo_sourcemap` path; without one, requires become `script:FindFirstChild(...)`-style chains. `indexing_style` can be `"find_first_child"` (default), `"wait_for_child"` or `"property"`.

Not run — check before use. Shape from darklua.com/docs/roblox-require-mode.
```json
{
  "rules": [
    {
      "rule": "convert_require",
      "current": "path",
      "target": {
        "name": "roblox",
        "rojo_sourcemap": "./sourcemap.json",
        "indexing_style": "find_first_child"
      }
    }
  ]
}
```

Not run — check before use.
```powershell
rojo sourcemap default.project.json -o sourcemap.json
darklua process src dist                    # uses ./.darklua.json
darklua process src dist -c build/darklua.json
darklua process src dist --watch            # watch flag inferred from the source tree (unverified)
```

## luau-lsp in CI

The standalone analyser is `luau-lsp analyze`; run `luau-lsp --help` for its options. Definitions are added with `--definitions:@name=PATH` (the name must be unique). Roblox definition files are on the Cloudflare CDN, which avoids GitHub rate limits.

Not run — check before use. The `--sourcemap` flag is **unverified**; check `luau-lsp analyze --help`.
```powershell
curl.exe -o globalTypes.d.luau https://luau-lsp.pages.dev/type-definitions/globalTypes.None.d.luau
rojo sourcemap default.project.json -o sourcemap.json
luau-lsp analyze --definitions:@roblox=globalTypes.d.luau --sourcemap=sourcemap.json src
```

Other definition files on the same CDN: `globalTypes.PluginSecurity.d.luau`, `globalTypes.LocalUserSecurity.d.luau`, `globalTypes.RobloxScriptSecurity.d.luau`. Use `None` for game code.

## Packages: Wally vs pesde

| | Wally | pesde |
|---|---|---|
| Manifest | `wally.toml` | `pesde.toml` |
| Targets | Roblox | Roblox, Lune, plain Luau |
| Ecosystem | Largest Roblox package index | Newer, growing |
| Use when | Your packages are Roblox-only and on Wally | You want the same package in Lune scripts and the game |

Commit the lockfile, review package code before adding it (it runs inside your game), and prefer few dependencies. See [[Package Managers and Build Tools]].

## Decision guide: Lune vs Python vs PowerShell

| Task | Pick | Why |
|---|---|---|
| Patch or inspect `.rbxl`/`.rbxm` files | **Lune** | `@lune/roblox` understands the format |
| Generate Luau data modules from CSV/JSON | **Lune** (or Python) | Same language as the output; can reuse game types |
| Share validation code between game and tooling | **Lune** | Require the same module in both |
| Image work (thumbnails, icon sheets, texture resizing) | **Python** (Pillow) | Mature libraries ([[Python for Tools and Automation]]) |
| Windows tasks (registry, services, signing, file shares) | **PowerShell** | Native OS access ([[Terminal and PowerShell Productivity]]) |
| Calling Open Cloud APIs from CI | Lune or Python | Both fine; Lune keeps it in Luau, Python has more examples. Upgrade Lune to 0.11.1+ first (HTTPS fix) |
| A one-off rename of local files | PowerShell | Fastest to write |
| Blender model export pipeline | Python | Blender's API is Python ([[3D Modelling & Blender for Roblox]]) |
| A small tool to hand to a teammate | Lune + `lune build` | One `.exe`, no runtime install |

## Quick reference

| Command | Does |
|---|---|
| `rokit install` | Install pinned tools |
| `lune run <name>` | Run `<name>.luau` from the current folder, `lune/` or `.lune/` |
| `lune list` | List project scripts with their `-->` descriptions |
| `lune setup` | Type definitions and `.luaurc` for Lune libraries |
| `lune build app.luau -o app.exe` | Standalone executable |
| `luau script.luau` | Run with the plain interpreter |
| `luau-analyze src` | Type-check with the reference analyzer |
| `luau-lsp analyze --definitions:@roblox=globalTypes.d.luau src` | Roblox-aware type check |
| `rojo sourcemap default.project.json -o sourcemap.json` | Sourcemap for luau-lsp / Darklua |
| `stylua --check src` | Format check for CI |
| `selene src` | Lint |
| `darklua process src dist` | Transform code with `.darklua.json` rules |
| `wally install` / `pesde install` | Install packages |

## Checklist: a Luau repo with standalone tooling

- [ ] `rokit.toml` with pinned versions (Lune 0.11.1 or later), committed
- [ ] `.luaurc` with `strict` mode and aliases (merged with what `lune setup` writes)
- [ ] `.lune/` folder with `build`, `test` and any codegen scripts, each with a `-->` description
- [ ] Generated files marked "do not edit" and git-ignored or committed consistently
- [ ] CI runs format check, lint, type check and Lune tests
- [ ] Place-file patch scripts write to a new file, never over the source
- [ ] Packages reviewed and lockfile committed

## Common errors and fixes

| Error or symptom | Cause | Fix |
|---|---|---|
| `attempt to call a nil value (field 'spawn')` | Script written for Lune before 0.9.0 | `process.exec` (wait) or `process.create` (background) |
| `module not found` / `could not resolve require` for `require("Pricing")` | Bare-name requires were dropped in 0.9.0 | `require("./Pricing")`, `require("../src/shared/Pricing")` or an alias like `require("@shared/Pricing")` |
| Editor shows `Unknown global 'game'` in a Lune script | luau-lsp is using Roblox definitions for the `.lune/` folder, or none at all | Run `lune setup`, restart the editor; keep Lune scripts and game code in separate folders |
| `program not found` when `process.exec("npm", ...)` or `("rojo", ...)` | `.cmd` shim, or the tool isn't on `PATH` in that shell | `{ shell = true }`, or run `rokit install` and open a new terminal |
| Place opens in Studio with missing properties | `@lune/roblox` doesn't know a newer class or property | Upgrade Lune; check the reflection database; patch only the properties you need |
| Rojo `build` warns about duplicate names | Two files map to the same instance name in one folder | Rename one; the validator in the worked example catches it before Rojo does |
| `luau-lsp analyze` reports hundreds of `Unknown require` errors | No sourcemap | `rojo sourcemap default.project.json -o sourcemap.json` before analysing |
| TLS or certificate errors from `net.request` after upgrading | 0.11.1 tightened HTTPS certificate checks | Fix the endpoint's certificate or URL; don't downgrade |

## Worked example

**Goal:** one command, `lune run check`, that a Roblox Rojo project runs before every build and in CI. It validates the project file, the source tree and the generated shop data, then builds the place and checks the built file contains what the game needs. Layout assumed: `default.project.json`, `src/server`, `src/client`, `src/shared`, `data/shop.json`, `build/`.

### Step 1: pin the tools

Not run — check before use. Versions other than Lune are placeholders.
```toml
# rokit.toml
[tools]
rojo   = "rojo-rbx/rojo@x.y.z"
lune   = "lune-org/lune@0.11.1"
stylua = "JohnnyMorganz/StyLua@x.y.z"
selene = "Kampfkarren/selene@x.y.z"
```

### Step 2: the check script

Not run — check before use. Uses only `@lune/fs`, `@lune/serde`, `@lune/process` and `@lune/roblox` functions listed in the tables above.
```luau
--!strict
--> Validate the Rojo project, source tree and shop data, then build and inspect the place
-- .lune/check.luau
local fs = require("@lune/fs")
local serde = require("@lune/serde")
local process = require("@lune/process")
local roblox = require("@lune/roblox")

local problems: { string } = {}
local function problem(msg: string)
	table.insert(problems, msg)
end

-- 1. Every "$path" in the project file must exist
local project = serde.decode("json", fs.readFile("default.project.json"))

local function walkTree(node: any, where: string)
	if typeof(node) ~= "table" then
		return
	end
	local path = node["$path"]
	if typeof(path) == "string" and not (fs.isFile(path) or fs.isDir(path)) then
		problem(`{where}: $path "{path}" does not exist`)
	end
	for key, child in node do
		if typeof(key) == "string" and string.sub(key, 1, 1) ~= "$" then
			walkTree(child, `{where}.{key}`)
		end
	end
end
walkTree(project.tree, "tree")

-- 2. Every .luau file is strict, and no two files in a folder map to the same instance name
local function instanceName(file: string): string
	local name = string.gsub(file, "%.server%.luau$", "")
	name = string.gsub(name, "%.client%.luau$", "")
	name = string.gsub(name, "%.luau$", "")
	return name
end

local function walkSrc(dir: string)
	local seen: { [string]: string } = {}
	for _, entry in fs.readDir(dir) do
		local full = `{dir}/{entry}`
		local name = if fs.isDir(full) then entry else instanceName(entry)
		if seen[name] then
			problem(`{full}: same instance name as {seen[name]}`)
		end
		seen[name] = full
		if fs.isDir(full) then
			walkSrc(full)
		elseif string.match(entry, "%.luau$") then
			local source = fs.readFile(full)
			if not string.find(source, "--!strict", 1, true) then
				problem(`{full}: missing --!strict`)
			end
		end
	end
end
walkSrc("src")

-- 3. Shop data: unique ids, positive whole prices, names present
type Item = { id: string, name: string, price: number }
local items = serde.decode("json", fs.readFile("data/shop.json")) :: { Item }
local ids: { [string]: boolean } = {}
for i, item in items do
	if ids[item.id] then
		problem(`shop.json item {i}: duplicate id "{item.id}"`)
	end
	ids[item.id] = true
	if typeof(item.price) ~= "number" or item.price <= 0 or item.price % 1 ~= 0 then
		problem(`shop.json item {i} ({item.id}): price must be a positive whole number`)
	end
	if typeof(item.name) ~= "string" or item.name == "" then
		problem(`shop.json item {i} ({item.id}): empty name`)
	end
end

if #problems > 0 then
	for _, p in problems do
		print(`FAIL {p}`)
	end
	print(`{#problems} problem(s); not building`)
	process.exit(1)
end

-- 4. Build with Rojo, then open the built place and check the expected instances
local result = process.exec("rojo", { "build", "default.project.json", "-o", "build/check.rbxl" })
if not result.ok then
	print(`rojo build failed (exit {result.code}):\n{result.stderr}`)
	process.exit(1)
end

local game = roblox.deserializePlace(fs.readFile("build/check.rbxl"))
local replicated = game:GetService("ReplicatedStorage")
local required = { "Shared", "Remotes" }
for _, childName in required do
	if not replicated:FindFirstChild(childName) then
		print(`FAIL built place: ReplicatedStorage.{childName} missing`)
		process.exit(1)
	end
end

print(`OK: {#items} shop items, place built at build/check.rbxl`)
```

What each step protects against:

| Step | Bug it catches before Studio does |
|---|---|
| `$path` walk | A renamed folder that silently drops a whole service from the build |
| Duplicate instance names | `Shop.luau` and a `Shop/` folder fighting for one name |
| `--!strict` check | New files that skip the type checker ([[Luau Strict Typing and the New Type Solver]]) |
| Shop data | Duplicate product ids and fractional or zero prices reaching the server price table |
| Built-place inspection | Project-file mistakes that only show up as `nil` at runtime |

### Step 3: run it locally and in CI

Not run — check before use.
```powershell
rokit install
lune run check            # finds .lune/check.luau
lune list                 # shows "Validate the Rojo project, ..." from the --> line
```

Not run — check before use. The Rokit setup action name is **unverified**; installing Rokit with its script is the fallback.
```yaml
# .github/workflows/check.yml
name: check
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2   # unverified action and version; pin a SHA once confirmed
      - run: rokit install
      - run: stylua --check src
      - run: selene src
      - run: lune run check
```

### Step 4: keep it honest

- The validator reads data the server trusts (prices), so keep it in the repo and review changes like game code.
- Server price checks still run in game; this script only catches mistakes early ([[Client-Server Architecture and Remote Security]]).
- When the project grows, split the checks into `.lune/checks/*.luau` modules and require them from `check.luau` with `./checks/...` paths.

## What great looks like

A Luau codebase (game or tooling) meets the bar when:

- [ ] Every file starts with **`--!strict`** (or `--!nonstrict` only with a written reason) and `luau-lsp analyze` reports zero errors in CI.
- [ ] Public module functions have **type annotations** for parameters and returns; shared shapes are exported types (`export type Item = { id: string, price: number }`).
- [ ] **Modern task library** only: `task.wait`, `task.spawn`, `task.defer`, `task.delay`; no `wait`, `spawn`, `delay`.
- [ ] Services via `game:GetService("Players")`, never `game.Players`; connections stored and disconnected (or tied to instance lifetime) to avoid leaks.
- [ ] StyLua formatting and Selene linting pass with committed configs; tool versions pinned in `rokit.toml`.
- [ ] Pure logic lives in modules with no engine access, tested in Lune; engine-facing code is thin.
- [ ] Constants and lookup tables are frozen (`table.freeze`) so accidental writes error instead of silently changing behaviour.
- [ ] No secrets or Open Cloud keys in scripts or place files.

## Idiomatic vs AI-typical Luau

Models often write Lua 5.1 or pre-2021 Roblox code. Compare:

Not run — check before use.

```lua
-- AI-typical (Lua 5.1 / legacy Roblox habits)
local Players = game.Players
function giveCoins(player, amount)
	local stats = player:FindFirstChild("leaderstats")
	stats.Coins.Value = stats.Coins.Value + amount   -- errors if leaderstats is missing
end
spawn(function()
	while true do
		wait(1)
		for i, p in pairs(Players:GetPlayers()) do giveCoins(p, 1) end
	end
end)
```

```lua
--!strict
-- Idiomatic Luau
local Players = game:GetService("Players")

local PAYOUT_PER_TICK = 1
local TICK_SECONDS = 1

local function giveCoins(player: Player, amount: number): boolean
	local leaderstats = player:FindFirstChild("leaderstats")
	local coins = leaderstats and leaderstats:FindFirstChild("Coins")
	if not coins or not coins:IsA("IntValue") then
		return false
	end
	coins.Value += amount                                    -- compound assignment
	return true
end

task.spawn(function()
	while true do
		task.wait(TICK_SECONDS)
		for _, player in Players:GetPlayers() do               -- generalised iteration, no pairs/ipairs needed
			giveCoins(player, PAYOUT_PER_TICK)
		end
	end
end)
```

| AI-typical | Idiomatic Luau | Why |
|---|---|---|
| `wait()`, `spawn()`, `delay()` | `task.wait()`, `task.spawn()`, `task.delay()` | Legacy functions are throttled and deprecated |
| `game.Players`, `game.Workspace` | `game:GetService("Players")`, `workspace` | Robust to renamed or not-yet-created services |
| `for i, v in pairs(t)` / `ipairs(t)` | `for i, v in t do` | Generalised iteration (works for arrays and dictionaries) |
| `x = x + 1` | `x += 1` | Compound assignment |
| `table.getn(t)`, `#dict` | `#array`; count dictionaries explicitly | `#` is only defined for arrays |
| String building with `..` in a loop | `table.concat(parts)` or the `buffer` library for bytes | Quadratic copying |
| `math.floor(x + 0.5)` | `math.round(x)` | Built in |
| `Instance.new("Part", parent)` | Create, set properties, then set `.Parent` last | Fewer replication/property-change events |
| `:connect`, `:wait` lowercase | `:Connect`, `:Wait` | Lowercase forms are deprecated |
| Untyped modules | `--!strict` + annotations + `export type` | Catch nil and typo bugs in the editor |
| `if x ~= nil then return x else return y end` | `if x ~= nil then x else y` (if-expression) or `x or y` when `false` isn't valid | Shorter, expression form |
| Global functions (`function foo()`) | `local function foo()` | Globals are slow and leak between scripts |
| `string.format("%s", tostring(x))` everywhere | String interpolation `` `Coins: {coins}` `` | Luau supports backtick interpolation |

## Common AI mistakes with Luau tooling

| Mistake | Fix |
|---|---|
| Recommending Aftman or Foreman for new projects | Rokit (reads `aftman.toml`/`foreman.toml` too for migration) |
| `require(script.Parent.Module)` in a Lune script | Lune uses string path requires: `require("./module")` or aliases from `.luaurc` |
| Roblox globals (`game`, `workspace`, `Instance`) in Lune scripts | Only exist via `@lune/roblox` data model APIs, not the engine |
| TestEZ for new test suites | Jest-Lua in Roblox; Lune scripts for pure modules |
| Assuming `luau-lsp` knows Roblox types without definitions | Pass `--defs` with the Roblox definitions file and a Rojo sourcemap |
| Writing `type` checks with `typeof(x) == "table"` for class instances | `x:IsA("BasePart")` for instances; refine custom types with tagged unions |

## Second worked example - a Lune mock server for testing a game's web calls

**Goal:** a Roblox game posts match results to a web backend (leaderboards site, Discord webhook relay) through `HttpService`. Before pointing Studio at the real backend, run a **local mock** with Lune that validates the payload shape, logs it, and can simulate failures (429, 500, slow responses) so the game's retry logic gets exercised. This uses Lune as a small web service rather than a build tool.

Not run — check before use. `net.serve` request/response field names and `handle:stop()` are from memory of Lune 0.11 (see Pitfalls above for the 0.11 `stop` change); check `lune setup` type definitions.

```lua
--!strict
-- .lune/mock-backend.luau   →   lune run mock-backend -- 8085
local net = require("@lune/net")
local serde = require("@lune/serde")
local process = require("@lune/process")
local task = require("@lune/task")

local port = tonumber(process.args[1]) or 8085
local mode = process.env.MOCK_MODE or "ok"       -- ok | ratelimit | error | slow
local received = 0

type MatchResult = { matchId: string, placeId: number, winners: { number }, durationSeconds: number }

local function validate(body: any): (boolean, string?)
	if typeof(body) ~= "table" then return false, "body must be a JSON object" end
	if typeof(body.matchId) ~= "string" or #body.matchId == 0 then return false, "matchId missing" end
	if typeof(body.placeId) ~= "number" then return false, "placeId must be a number" end
	if typeof(body.winners) ~= "table" then return false, "winners must be an array" end
	if typeof(body.durationSeconds) ~= "number" or body.durationSeconds < 0 then
		return false, "durationSeconds must be >= 0"
	end
	return true, nil
end

local function json(status: number, value: any)
	return { status = status, headers = { ["content-type"] = "application/json" }, body = serde.encode("json", value) }
end

local handle = net.serve(port, function(request)
	if request.method ~= "POST" or request.path ~= "/v1/matches" then
		return json(404, { error = "not found" })
	end
	received += 1

	if mode == "ratelimit" and received % 2 == 1 then
		return { status = 429, headers = { ["retry-after"] = "2" }, body = "" }
	elseif mode == "error" then
		return json(500, { error = "simulated failure" })
	elseif mode == "slow" then
		task.wait(12)                                   -- longer than the game's timeout
	end

	local ok, decoded = pcall(serde.decode, "json", request.body)
	if not ok then return json(400, { error = "invalid JSON" }) end
	local valid, why = validate(decoded)
	if not valid then return json(422, { error = why }) end

	local result = decoded :: MatchResult
	print(`[{received}] match {result.matchId}: {#result.winners} winner(s), {result.durationSeconds}s`)
	return json(201, { stored = true })
end)

print(`mock backend on http://127.0.0.1:{port}/v1/matches (mode={mode}); Ctrl+C to stop`)
```

Using it:

- Run `lune run mock-backend -- 8085`, then in Studio (Game Settings → Security → *Allow HTTP Requests*, for the test place only) point the game's backend URL at the mock. Studio's `HttpService` can reach `localhost` from a Studio session (live servers cannot), which is exactly why this is a dev-only tool (**unverified** for current Studio — check if requests are blocked).
- `MOCK_MODE=ratelimit` proves the game honours `Retry-After`; `MOCK_MODE=slow` proves the request times out and is queued for retry rather than freezing a server script; `MOCK_MODE=error` checks the game logs and gives up after N attempts.
- The `validate` function doubles as the contract: copy the same rules into the real backend's tests so both sides agree on the payload.

Game-side rules this exposes: wrap `HttpService:RequestAsync` in `pcall`, keep calls well under the per-server HTTP request budget, never send player data the backend doesn't need, and keep backend URLs and keys in server-only storage — see [[Roblox Dev Tooling]] and [[Testing Roblox Games]].

## Pitfalls

| Pitfall | Fix |
|---|---|
| Copying pre-0.9 Lune examples (`process.spawn`, `net.jsonEncode`, bare `require("foo")`) | Use `process.exec`/`process.create`, `serde.encode("json", ...)` and path requires |
| `handle.stop()` on a `net.serve` handle errors after upgrading | Lune 0.11.0 changed it to `handle:stop()` |
| Staying on Lune 0.11.0 or older while calling HTTPS APIs with dynamic URLs | Upgrade to 0.11.1 (security fix, advisory RUSTSEC-2026-0382) |
| Passing a file path to `deserializePlace` | It takes contents: `roblox.deserializePlace(fs.readFile(path))` |
| Expecting `@lune/roblox` to run game logic | It edits data; behaviour still needs Studio |
| Overwriting the only copy of a place file | Always write to a new path; keep the place in git via Rojo |
| Lua patterns used where real regex is needed | `@lune/regex`, or keep patterns simple |
| Modules that call `game:GetService` at the top level can't be tested in Lune | Pass services in, or split pure logic into its own module |
| Different tool versions on each PC | Rokit pins them |
| Generated code edited by hand, then overwritten | Header comment and a separate `Generated/` folder |
| `process.exec("npm", ...)` fails on Windows | `npm` is a `.cmd` shim; pass `{ shell = true }` |
| Lune scripts and game code sharing one luau-lsp config | Game code wants Roblox definitions, Lune scripts want Lune's; keep `.lune/` outside `src/` |
| Lua 5.1 / legacy Roblox idioms from an AI (`wait`, `spawn`, `pairs`, `game.Players`) | Use the idiomatic Luau table above; Selene flags many of them |
| Missing `--!strict` in new files | Add it at the top of every module; fix the errors rather than downgrading |

## FAQ

**Lune or Lute for build scripts in 2026-11?**
Lune. It has the Roblox file-format library, a documented CLI and a changelog with dates. Lute's own README still says it is not finished; revisit it later ([[Languages & Tooling MOC]] lists it as a gap).

**Can Lune run my server scripts to test them?**
Only the pure parts. `@lune/roblox` gives you an instance tree, not the engine, so `Players`, physics, remotes and DataStores don't run. Split pure logic into modules and test those; test the rest in Studio ([[Testing Roblox Games]]).

**Is `getAuthCookie` safe to use for uploads?**
Prefer an Open Cloud API key stored as a CI secret (`YOUR_API_KEY` placeholder in docs). The Studio cookie is your whole account session; never log, print or commit it.

**Why does a script work with `lune run` but not after `lune build`?**
Relative paths in the script are resolved against the current working directory, not the exe. Pass paths as arguments or build them from `process.cwd`.

**Wally or pesde for a new project?**
Wally if every package you need is on Wally and only runs in Roblox. pesde if you want one package to work in both Lune scripts and the game. Commit the lockfile either way ([[Package Managers and Build Tools]]).

**How do I give an AI agent this toolchain?**
List the commands (`rokit install`, `lune run check`, `stylua --check src`, `selene src`) in `CLAUDE.md` and tell it never to edit `Generated/` files. See [[Template - Roblox Rojo Project]] and [[AI Coding Assistant Workflow]].

**Can I write the validator in Python instead?**
Yes for steps 1 to 3, but step 4 (reading the built `.rbxl`) needs a Roblox file parser; Lune has one built in, which is why it wins here ([[Python for Tools and Automation]]).

**Where do Lune's types come from in VS Code?**
`lune setup` writes definition files and `.luaurc` entries; restart the editor afterwards. If completion still shows Roblox globals, the folder is picking up the game's luau-lsp settings.
**Can Lune act as a small web server?**
Yes, `@lune/net` has `net.serve`. It's handy for local mocks of a game's backend (see the second worked example) and simple webhook receivers, but use a mainstream runtime for anything public-facing.

**What does idiomatic modern Luau look like compared with plain Lua?**
`--!strict` type annotations, `task.*` scheduling, generalised `for k, v in t do` iteration, compound assignment (`+=`), if-expressions, string interpolation with backticks, `table.freeze` for constants and the `buffer` type for binary data. See the comparison table.

## Unverified / changes fast

- `lune` with no arguments opening a REPL; exact `lune build --target` names.
- Rokit's `rokit.toml` format (assumed Aftman-style) and whether `rokit trust` still exists (not in the README checked).
- Darklua's `--watch` flag and latest version; luau-lsp's `--sourcemap` flag for `analyze` and latest version.
- Lute's latest version number and CLI commands.
- pesde adoption, and which test library to use with Lune.
- `registerClass` / `registerService` usage in `@lune/roblox` 0.10.5.
- The `setup-rokit` GitHub Action name and version in the worked example; whether `serde.decode("json", …)` returns arrays with 1-based indexes in all cases (expected, not tested here).
- Rojo's exact handling of `.server.luau` / `.client.luau` names in the duplicate-name check (the helper mirrors Rojo's documented conventions but wasn't run).
- Added 2026-12-01: `net.serve` request/response field names in Lune 0.11.x, whether Studio's `HttpService` may call `localhost`, and Rokit reading Aftman/Foreman manifests are from memory (**unverified**). Luau language features in the idiom table (generalised iteration, compound assignment, if-expressions, interpolation, `buffer`) are long-standing.

## Real-world references

- [[Reference Repos - Roblox and Luau]]: Rojo, Rokit, Wally, pesde, luau-lsp, StyLua, selene and Lune repos with what to read in each.
- [[Template - Roblox Rojo Project]]: a starting repo layout that the check script above fits into.
- [[Cookbook - Luau and Roblox Recipes]]: in-game recipes for the code these scripts validate.
- [[Errors and Fixes - Roblox and Luau]]: Studio-side errors that a pre-build check can't catch.
- [[Official Documentation Directory]]: Roblox Creator Docs and Luau doc entry points.
- Luau language site: https://luau.org
- Lune docs: https://lune-org.github.io/docs

## Sources

- https://lune-org.github.io/docs/getting-started/1-installation — Rokit, Scoop, Cargo and Binstall install commands (checked 2026-11)
- https://lune-org.github.io/docs/getting-started/2-command-line-usage — `lune run`, `lune run -`, `lune list`, script search order (checked 2026-11)
- https://lune-org.github.io/docs/getting-started/3-editor-setup — `lune setup` writes type definitions and `.luaurc` (checked 2026-11)
- https://lune-org.github.io/docs/api-reference/process — `exec`, `create`, `ExecResult` fields, no `spawn` (checked 2026-11)
- https://lune-org.github.io/docs/api-reference/roblox — `@lune/roblox` function list and signatures (checked 2026-11)
- https://raw.githubusercontent.com/lune-org/lune/main/CHANGELOG.md — 0.9.0 to 0.11.1 changes with dates (checked 2026-11)
- https://raw.githubusercontent.com/lune-org/lune/main/crates/lune/src/cli/build/mod.rs — `lune build` arguments (checked 2026-11)
- https://github.com/lune-org/lune/releases — 0.11.1 security fix notes (checked 2026-11)
- https://github.com/rojo-rbx/rokit — Rokit install and commands (checked 2026-11)
- https://darklua.com/docs/roblox-require-mode — `convert_require` config shape (checked 2026-11); config file discovery and `-c` from search results on darklua.com/docs/config
- https://github.com/JohnnyMorganz/luau-lsp and its `editors/README.md` — `luau-lsp analyze` entry point, definitions CDN URLs (checked 2026-11)
- https://github.com/luau-lang/lute — Lute description and 1.0.0 status (checked 2026-11)
- https://devforum.roblox.com/t/introducing-require-by-string/3405078 — Roblox require-by-string (January 2025); `@game` alias from the 2026-01-05 to 09 weekly recap (search result 2026-11)
- https://luau.org/syntax — Luau syntax: compound assignment, if-expressions, string interpolation, generalised iteration (doc home, not re-fetched 2026-12-01)
- https://lune-org.github.io/docs — Lune API docs incl. `@lune/net` (doc home, not re-fetched 2026-12-01)
- https://create.roblox.com/docs/reference/engine/libraries/task — `task` library (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[Luau Language Essentials]]
- [[Luau Strict Typing and the New Type Solver]]
- [[Roblox Dev Tooling]]
- [[Studio Workflow, Tooling and Testing]]
- [[Testing Roblox Games]]
- [[Test Runners per Language Compared]]
- [[Regex and Text Processing Cheat Sheet]]
- [[Package Managers and Build Tools]]
- [[Python for Tools and Automation]]
- [[Terminal and PowerShell Productivity]]
- [[AI Coding Assistant Workflow]]
- [[Roblox Dev Tooling]]
- [[Testing Roblox Games]]
