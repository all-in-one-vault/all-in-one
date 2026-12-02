---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, roblox]
source: claude-chat
cssclasses: [sec-tools]
type: guide
summary: "The professional Roblox toolchain (Rokit, Rojo, Wally/pesde, luau-lsp, Selene, StyLua, Lune, Darklua, Tarmac/Asphalt, testing, CI) plus key Studio plugins and the Studio MCP server, with a minimal setup, config files and a GitHub Actions check."
use-when: ["setting up a new Roblox project with VS Code and Git", "adding linting, formatting and type checking to Luau", "installing Luau packages", "uploading images in bulk", "running CI checks on a Roblox repo", "connecting an AI agent to Studio"]
stack: [roblox, luau, rojo, vscode, git, github-actions]
level: intermediate
verified: 2026-11-28
---

# Roblox Dev Tooling

The "professional" Roblox workflow: edit Luau in VS Code or Cursor, use Git for version control, sync to Studio, and lint, format and type-check everything. **None of these tools are made by Roblox** (Roblox's docs say so), but Roblox's own docs walk through using them.

> [!summary] TL;DR
> - **Install:** Rokit → (Rojo, Wally, Selene, StyLua, Lune) pinned in `rokit.toml`. Rokit replaced Aftman and Foreman.
> - **Editor:** VS Code/Cursor with **Luau Language Server**, **Rojo**, **Selene**, **StyLua** extensions; turn on the luau-lsp Studio companion plugin for live types.
> - **Packages:** Wally (main), pesde (newer). Common picks: ProfileStore, Promise, Signal, Janitor/Trove, Fusion/React-lua, Blink/Zap for networking.
> - **Assets:** Tarmac (classic) or **Asphalt** for bulk image/audio upload with generated ID modules.
> - **CI:** run `selene src` and `stylua --check src` on every push (GitHub Actions example below).
> - **AI:** Studio's built-in **MCP server** lets Claude Code/Cursor edit the open place — commit first, connect only trusted clients.
> - Roblox's own **Script Sync** (and planned native Luau file sync) can replace Rojo for script-only projects.

## Use this note when
- Starting a Roblox project you want under Git with an external editor.
- Adding quality tools or packages.
- Setting up CI or bulk asset upload.
- Wrong note? Studio-side workflow and testing are in [[Studio Workflow, Tooling and Testing]]; frameworks/libraries in depth in [[Frameworks and Libraries]]; typing in [[Luau Strict Typing and the New Type Solver]]; general Git in [[Git and GitHub Workflow for a Solo Dev]].

## Toolchain

| Name | What it's for | Free/Paid | Licence | Link |
|---|---|---|---|---|
| **Rokit** | Toolchain manager. Pins tool versions in `rokit.toml` so `rokit install` gives every machine the same setup. Roblox now recommends it over Aftman and Foreman, and it's drop-in compatible with both | Free | Open source (MIT) | https://github.com/rojo-rbx/rokit |
| **Rojo** | Syncs files on disk with Studio through a plugin. Files are the source of truth, with optional two-way sync. Lets you use Git, VS Code and external tools. Can also **build** `.rbxl`/`.rbxm` files from the project without Studio | Free | MPL-2.0 | https://github.com/rojo-rbx/rojo |
| Rojo VS Code extension | Starts and stops Rojo from VS Code and installs the Studio plugin | Free | MPL-2.0 (per index) | https://github.com/rojo-rbx/vscode-rojo |
| **Argon** | Alternative to Rojo with two-way sync focus and a VS Code extension | Free | Open source (**unverified** licence) | https://github.com/argon-rbx/argon |
| **Script Sync (built in)** | Roblox's native way to edit scripts in an external editor and keep them in version control, without full Rojo | Free | Roblox | https://create.roblox.com/docs/projects/external-tools |
| **Wally** | Package manager for community Luau libraries (`wally.toml`, then `wally install`). Add `Packages` to your Rojo project | Free | Open source (MPL-2.0) | https://github.com/UpliftGames/wally |
| **pesde** | Newer package manager for Luau and Roblox, an alternative to Wally; supports Lune and Luau targets too | Free | Open source | https://docs.rs/crate/pesde/0.4.7 |
| **Lune** | Standalone Luau runtime for build, deploy and automation scripts (outside Studio); can read/write place files | Free | Open source (MPL-2.0) | https://create.roblox.com/docs/projects/external-tools |
| **Darklua** | Luau code transformer: bundling, minifying, converting `require` paths, stripping types for other runtimes | Free | MIT | https://github.com/seaofvoices/darklua |
| **Tarmac** | Uploads images to Roblox and generates a module that maps file paths to asset IDs | Free | Open source | https://create.roblox.com/docs/projects/external-tools |
| **Asphalt** | Modern asset uploader (images, audio, models) via Open Cloud, generates Luau/TS ID modules; often used instead of Tarmac | Free | MIT (**unverified**) | https://github.com/jackTabsCode/asphalt |
| **rbx-merge** | Readable Git diffs and merges for place and model files | Free | Open source | https://create.roblox.com/docs/projects/external-tools |
| **rbxcloud / Open Cloud** | Publish places, manage DataStores, upload assets from CI via API keys | Free | Open source / Roblox API | https://create.roblox.com/docs/cloud |
| **roblox-ts** | Write Roblox games in TypeScript, compiled to Luau | Free | MIT | https://roblox-ts.com |

## Code quality and testing

| Name | What it's for | Free/Paid | Licence | Link |
|---|---|---|---|---|
| **Luau Language Server (luau-lsp)** | Autocomplete, type checking, go-to-definition and Roblox API types in VS Code. Uses Rojo sourcemaps, and a companion Studio plugin streams the live DataModel | Free | Open source (MIT) | https://github.com/JohnnyMorganz/luau-lsp/releases |
| **Selene** | Fast Lua/Luau linter in Rust with Roblox-specific lints and few false positives. Has a VS Code extension | Free | Open source (MPL-2.0) | https://github.com/Kampfkarren/selene |
| **StyLua** | Deterministic formatter for Lua and Luau. Fixes the formatting complaints Selene raises | Free | Open source (MPL-2.0) | https://raw.githubusercontent.com/JohnnyMorganz/StyLua/main/README.md |
| **Jest Lua (Roblox)** | Roblox's port of Jest for unit tests in Luau; replaces the older TestEZ | Free | MIT | https://github.com/Roblox/jest-roblox (**unverified** repo path) |
| **run-in-roblox / Open Cloud Luau Execution** | Run test scripts headless or in the cloud for CI (**unverified** current tool names) | Free | — | https://create.roblox.com/docs/cloud |
| **Luau docs** | Official language reference: syntax, gradual type system, type functions, playground | Free | n/a | https://luau.org |

## Common Wally packages (check versions at wally.run)

| Package | Use |
|---|---|
| **ProfileStore** (loleris) | Session-locked player data; successor to ProfileService. See [[DataStores, Session Locking and ProfileStore]] |
| **Promise** (evaera) | Async flow control |
| **Signal / GoodSignal** | Fast custom events |
| **Janitor / Trove / Maid** | Cleanup of connections and instances |
| **Fusion / React-lua / Vide** | Declarative UI |
| **Blink / Zap / ByteNet** | Typed, compact remote networking via IDL files (security still on you — see [[Client-Server Architecture and Remote Security]]) |
| **Knit** (legacy) | Service/controller framework — fine but no longer actively developed (**unverified**) |
| **Iris** | Immediate-mode debug UI |

## Studio plugins and helpers worth knowing

| Name | What it's for | Free/Paid | Notes | Link |
|---|---|---|---|---|
| Moon Animator 2 | Popular animation suite (cutscenes, rigs, camera, easing beyond the default editor) | Paid, about **$29.99 one-time** on the Creator Store (older posts quote Robux prices) | Free copies circulating online are unofficial and don't auto-update | https://thetoolstrunk.com/how-much-is-moon-animator/ |
| Roblox Blender plugin | Send meshes from Blender straight into Studio | Free | See [[3D Modelling & Blender for Roblox]] | https://create.roblox.com/docs/art/modeling/roblox-blender-plugin |
| Studio MCP server (built in) | Lets AI agents (Claude Code, Cursor) read and edit the open place: run Luau, inspect instances, search scripts, insert assets, play-test | Free | Only connect trusted clients. See [[AI Tools for Devs & Artists]] | https://create.roblox.com/docs/studio/mcp |
| RoUI3 | Plugin for complex UI animations | Check the listing | Community plugin | https://devforum.roblox.com/t/roui3-create-beautiful-complex-ui-animations/2077085 |
| Custom Font Module | Sprite-sheet fonts for lettering Roblox doesn't ship | Free | See [[Fonts & Typography]] | https://devforum.roblox.com/t/custom-fonts-module-cfm/2814574 |
| Archimedes, Building Tools, F3X-style builders | Precise building helpers | Free/paid | Check listing reviews | Creator Store |
| AutoScale Lite / UI scaling helpers | Convert Offset UI to Scale | Free/paid | Rebuild with `UIScale` instead for best results | Creator Store |
| Tag Editor (now built into Studio Properties) | CollectionService tags | Free | Built in since 2023 (**unverified**) | — |

**Plugin safety:** plugins run with broad Studio permissions (can edit scripts, make HTTP requests if allowed). Install only well-reviewed plugins from known creators; deny unexpected *HTTP* and *Script Injection* permission prompts.

## Minimal setup (new project)

1. Install Rokit, then add Rojo, Wally, Selene and StyLua to `rokit.toml` (for example Roblox's docs pin `rojo-rbx/rojo@7.6.1` and `upliftgames/wally@0.3.2`) and run `rokit install`.
2. Run `rojo init` and install the Rojo Studio plugin.
3. Add packages with `wally install` and map the `Packages` folder in `default.project.json`.
4. Install the VS Code extensions **Luau Language Server, Rojo, Selene and StyLua**, then turn on the luau-lsp Studio plugin for live instance types.
5. Commit to Git. Use rbx-merge if you also version `.rbxl` files.
6. Optional: connect an AI coding agent through the Studio MCP server.

### Config files (not run; versions are examples — check latest releases)

```toml
# rokit.toml
[tools]
rojo   = "rojo-rbx/rojo@7.6.1"
wally  = "upliftgames/wally@0.3.2"
selene = "kampfkarren/selene@0.28.0"
stylua = "johnnymorganz/stylua@2.0.2"
lune   = "lune-org/lune@0.9.0"
```

```toml
# wally.toml
[package]
name = "yourname/yourgame"
version = "0.1.0"
registry = "https://github.com/UpliftGames/wally-index"
realm = "shared"

[dependencies]
Promise = "evaera/promise@4.0.0"
```

```toml
# selene.toml
std = "roblox"
```

```toml
# stylua.toml
column_width = 120
indent_type = "Tabs"
quote_style = "AutoPreferDouble"
call_parentheses = "Always"
```

```json
// .vscode/settings.json
{
  "luau-lsp.sourcemap.enabled": true,
  "luau-lsp.types.roblox": true,
  "luau-lsp.plugin.enabled": true,
  "[luau]": { "editor.defaultFormatter": "JohnnyMorganz.stylua", "editor.formatOnSave": true }
}
```

### CI: lint and format check on every push (GitHub Actions, not run)

```yaml
name: luau-checks
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2   # community action; pin a version you trust
      - run: rokit install --no-trust-check
      - run: selene src
      - run: stylua --check src
```

Add `luau-lsp analyze --sourcemap=sourcemap.json src` once you generate a sourcemap with `rojo sourcemap -o sourcemap.json` (exact flags **unverified** — see luau-lsp README).

Roblox's 2026 roadmap lists **Studio Luau file sync** (mid-2026) as a native feature, which may cut down how much Rojo you need for script-only projects.

## Asset upload pipeline (Asphalt + Open Cloud)

### Open Cloud API key for uploads

Create the key in Creator Dashboard → Open Cloud → API Keys.

| Setting | Value |
|---|---|
| Access permissions | **Assets API** with `asset:read` and `asset:write` (scope names as remembered — **unverified** labels in the 2026 dashboard) |
| Owner | The **group** that owns the experience (assets must be owned by the same group/user as the experience to be used without permission prompts) |
| Accepted IP addresses | Your home IP or CI runner range; `0.0.0.0/0` only if you must, and then rotate often |
| Expiration | Set one (e.g. 90 days) |
| Storage | `ASPHALT_API_KEY` or similar in CI secrets / a local `.env` that is git-ignored — never in the repo |

### asphalt.toml example

Not run — check before use. Keys re-checked against the Asphalt README on 2026-12-01: `[creator]` (`type` = "user"/"group", `id`), `[codegen]` (`typescript`, `style` = "flat"/"nested", `strip_extensions`, `content`), and `[inputs.<name>]` (`path` glob, `output_path`, `output_basename`, `bleed`, `web` map of already-uploaded files). Asphalt is MIT-licensed; install with `rokit add jacktabscode/asphalt`. The README notes older versions stopped working after Roblox API changes, so pin a current release.

```toml
#:schema https://raw.githubusercontent.com/jackTabsCode/asphalt/refs/heads/main/schema.json
# asphalt.toml
[creator]
type = "group"
id = 1234567            # YOUR_GROUP_ID

[codegen]
typescript = false
style = "flat"          # or "nested"

[inputs.icons]
path = "assets/icons/**/*.png"
output_path = "src/shared/Assets"
bleed = true            # pads transparent edges to avoid dark fringes when scaled

[inputs.sfx]
path = "assets/sounds/**/*.ogg"
output_path = "src/shared/Sounds"
```

```text
# run (key from the environment, never on the command line in shared logs)
asphalt sync
```

Asphalt keeps a lockfile (`asphalt.lock.toml`) of file hashes → asset IDs, so unchanged files aren't re-uploaded. **Commit the lockfile** so CI and teammates don't duplicate uploads. Other targets: `asphalt sync studio` (local Studio content folder, no upload — good for iteration), `asphalt sync debug` (writes to `.asphalt-debug`), and `asphalt sync cloud --dry-run` (exits non-zero if any asset hash changed — use it in CI). `asphalt migrate-lockfile` upgrades old lockfiles. The key comes from `ASPHALT_API_KEY` or `--api-key`.

### Upload limits to plan around

| Asset | Limit / rule (2026-11) |
|---|---|
| Images | Effective max **1024×1024** (larger is downscaled; texture specs page re-checked 2026-11-28). PNG, JPG, TGA, BMP |
| Audio | **2,000 imports per 30 days** ID-verified, 100 unverified (from [[Free Game Assets & Licences]]) |
| Meshes | 20,000 triangles per mesh (see [[3D Modelling & Blender for Roblox]]) |
| Moderation | Every upload is moderated; IDs work only after approval. Rejections can lead to account warnings — dedupe and avoid brand/real-face imagery |

## Licences of the tools vs. what you ship

| Thing | Licence | Obligation for a paid game |
|---|---|---|
| Rojo, Selene, StyLua, Lune, Wally (the **tools**) | MPL-2.0 / MIT | None — tools aren't shipped in your game |
| Wally/pesde **packages** that run in the game (Promise, Signal, Fusion, ProfileStore) | Usually MIT or similar (check each `LICENSE`) | MIT asks that the copyright notice travels with copies of the code. Keep each package's `LICENSE` inside its folder in the place and list them in a Credits/Open-source panel — cheap compliance (**unverified** whether anyone expects more in Roblox) |
| GPL-licensed Luau modules | GPL | Avoid in a closed game unless you'd release your game's code |
| Creator Store models/plugins | Roblox Terms | Fine inside Roblox; can't be taken elsewhere |
| Moon Animator and other paid plugins | Seller's terms | Per-user licence; output (animations) is yours |

## Decision guide

| Project | Setup |
|---|---|
| First game, solo, learning | Studio only + Script Sync or just Studio; add Selene/StyLua later |
| Serious solo game you'll sell/monetise | Rokit + Rojo (scripts only, "partial Rojo") + Wally + luau-lsp + Selene + StyLua + Git |
| Team of 2–5 | Full Rojo, PR reviews, CI checks, Asphalt for assets, Open Cloud publish |
| TypeScript background | roblox-ts |
| AI-heavy workflow | Above + Studio MCP; keep everything in Git so agent edits are reviewable diffs |

## Worked example — shipping a 64-icon UI sheet and 30 SFX into a group-owned simulator

1. **Sources and licences** (see [[Icon Libraries]] and [[Sound Effects and Music Sources and Licences]]): icons are own work + game-icons.net (CC BY 3.0) + Kenney (CC0); sounds are Kenney (CC0) and two freesound clips under CC0. All logged in `CREDITS.md` with download dates (2026-11-28).
2. **Export.** Figma → one 1024×1024 PNG sheet, 128 px cells, white glyphs, transparent background. Sounds: WAV masters → OGG (`ffmpeg -c:a libvorbis -q:a 5`), peak-normalised, trimmed silence.
3. **Key.** Open Cloud API key owned by the **group**, Assets read/write, IP-restricted, 90-day expiry, stored in `.env` (git-ignored) and as a GitHub Actions secret.
4. **Pin tools.** `rokit add jacktabscode/asphalt` writes `asphalt = "jacktabscode/asphalt@<version>"` into `rokit.toml` (slug from the README, 2026-12-01).
5. **Sync.** `asphalt sync` uploads the sheet and 30 sounds, writes `src/shared/Assets.luau` and `src/shared/Sounds.luau`, and updates the lockfile. Commit both modules and the lockfile.
6. **Wait for moderation.** Check each ID in Studio; one SFX was rejected for a loud peak flagged as distorted (rare) — re-exported and re-synced.
7. **Use.** `ImageLabel.Image = Assets.icons_sheet1`, offsets from a generated table; `Sound.SoundId = Sounds.coin_pickup`.
8. **Credits.** In-game Credits panel: game-icons.net line + package licences (Promise, Signal) + "Sounds: Kenney (CC0)".
9. **CI.** The luau-checks workflow runs Selene and StyLua; a second job runs `asphalt sync cloud --dry-run` on PRs that touch `assets/` so a missing upload is caught (flag confirmed in the README 2026-12-01).

## What great looks like (acceptance checklist)

- [ ] `rokit install` on a clean machine gives every tool at the pinned version; `rokit.toml` is committed.
- [ ] `rojo serve` + the Studio plugin syncs with no warnings; `default.project.json` maps only what the repo owns (partial Rojo for games with Studio-built maps).
- [ ] `selene src`, `stylua --check src` and `luau-lsp analyze` pass locally **and** in CI on every PR.
- [ ] Every script starts with `--!strict` (or a documented reason for `--!nonstrict`), and the sourcemap is regenerated on file changes (`rojo sourcemap --watch`).
- [ ] Packages installed by `wally install` / `pesde install` from a committed lockfile; each runtime package's `LICENSE` ships inside the place.
- [ ] Assets uploaded by Asphalt with a committed `asphalt.lock.toml`; no hand-pasted `rbxassetid://` numbers in gameplay code.
- [ ] Tests run headless (Jest Lua via Open Cloud Luau Execution or run-in-roblox) before publish.
- [ ] Open Cloud keys: least scope, IP-restricted, expiring, stored only in secrets; group-owned when the experience is group-owned.
- [ ] Publishing to production is a deliberate, reviewable step (manual approval in CI), never automatic on every push.
- [ ] Only reviewed plugins installed; Studio MCP sessions run on a committed working tree.

## Partial Rojo project file (scripts only; maps stay in Studio)

Not run — check before use.

```json
{
  "name": "my-game",
  "tree": {
    "$className": "DataModel",
    "ReplicatedStorage": {
      "Shared": { "$path": "src/shared" },
      "Packages": { "$path": "Packages" }
    },
    "ServerScriptService": {
      "Server": { "$path": "src/server" }
    },
    "ServerStorage": {
      "ServerPackages": { "$path": "ServerPackages" }
    },
    "StarterPlayer": {
      "StarterPlayerScripts": {
        "Client": { "$path": "src/client" }
      }
    }
  }
}
```

Only the listed folders are owned by Rojo; `Workspace`, `Lighting` and UI built in Studio are left alone. Save the place file (`.rbxl`) separately — Team Create or a versioned copy — and keep it out of Git or use rbx-merge for diffs.

## Type checking in CI with luau-lsp (not run — check before use)

```yaml
  typecheck:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2
      - run: rokit install --no-trust-check
      - run: wally install
      - run: rojo sourcemap default.project.json --output sourcemap.json
      - run: curl -sSLo globalTypes.d.luau https://raw.githubusercontent.com/JohnnyMorganz/luau-lsp/main/scripts/globalTypes.d.luau
      - run: >
          luau-lsp analyze
          --definitions=globalTypes.d.luau
          --sourcemap=sourcemap.json
          --base-luaurc=.luaurc
          --ignore="Packages/**"
          src
```

`luau-lsp` must be in `rokit.toml` (`johnnymorganz/luau-lsp@<version>`). The definitions-file URL and flag names follow the luau-lsp README as remembered (**unverified** 2026-12); check the README of the pinned release. Ignore `Packages/**` so third-party code doesn't fail your build.

## Headless tests with Open Cloud Luau Execution

Roblox's Open Cloud **Luau Execution** API runs a Luau script inside a real server for a given place (and optionally a specific place version) — designed for CI tests, configuration and procedural generation.

| Fact (docs page last updated 2026-06, searched 2026-12-01) | Value |
|---|---|
| Endpoint | `POST /cloud/v2/universes/{universeId}/places/{placeId}[/versions/{versionId}]/luau-execution-session-tasks` |
| Scopes | `universe.place.luau-execution-session:write` (create) and `:read` (results/logs) |
| Limits | Script ≤ 4 MB, run time ≤ 5 minutes, 10 concurrent tasks per place; each task starts a fresh server |
| Results | Poll the task; unhandled errors end the task with error info; logs via a separate list-logs endpoint |
| Reference repo | `Roblox/place-ci-cd-demo` on GitHub |

### Lune script: upload a test place version, run Jest, fail CI on errors (not run — check before use)

```lua
-- scripts/run-tests.luau  (run with: lune run scripts/run-tests)
local net = require("@lune/net")
local process = require("@lune/process")
local serde = require("@lune/serde")
local task = require("@lune/task")

local KEY = assert(process.env.ROBLOX_API_KEY, "ROBLOX_API_KEY missing")
local UNIVERSE = assert(process.env.TEST_UNIVERSE_ID)
local PLACE = assert(process.env.TEST_PLACE_ID)

local script = [[
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local JestRunner = require(ReplicatedStorage.DevPackages.Jest)
local status, result = JestRunner.runCLI(ReplicatedStorage.Shared, { ci = true }, { ReplicatedStorage.Shared }):awaitStatus()
if status ~= "Resolved" or not result.results.success then
	error("Jest tests failed")
end
return "ok"
]]

local base = `https://apis.roblox.com/cloud/v2/universes/{UNIVERSE}/places/{PLACE}/luau-execution-session-tasks`
local created = net.request({
	url = base,
	method = "POST",
	headers = { ["x-api-key"] = KEY, ["content-type"] = "application/json" },
	body = serde.encode("json", { script = script }),
})
assert(created.ok, `Create failed: {created.statusCode} {created.body}`)
local taskPath = serde.decode("json", created.body).path

for _ = 1, 60 do
	task.wait(5)
	local res = net.request({
		url = `https://apis.roblox.com/cloud/v2/{taskPath}`,
		headers = { ["x-api-key"] = KEY },
	})
	local body = serde.decode("json", res.body)
	if body.state == "COMPLETE" then
		print("Tests finished:", serde.encode("json", body.output))
		process.exit(0)
	elseif body.state == "FAILED" or body.state == "CANCELLED" then
		warn("Tests failed:", serde.encode("json", body.error))
		process.exit(1)
	end
end
error("Timed out waiting for tests")
```

- Publish the test build to a **separate test place** first (Open Cloud place publishing with `rbxcloud` or a `POST` of the `.rbxl` built by `rojo build -o test.rbxl`), never to the live place.
- The Jest invocation and task-state names are from memory — **unverified**; match them to Jest Lua's docs and the Luau Execution reference.
- Pair with [[Studio Workflow, Tooling and Testing]] for in-Studio test habits and [[Errors and Fixes - Roblox and Luau]] for common failures.

## Publishing from CI with a manual gate (GitHub Actions, not run — check before use)

```yaml
  publish:
    needs: [check, typecheck]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production          # add required reviewers on this environment
    steps:
      - uses: actions/checkout@v7
      - uses: CompeyDev/setup-rokit@v0.1.2
      - run: rokit install --no-trust-check
      - run: wally install
      - run: rojo build default.project.json -o game.rbxl
      - run: rbxcloud experience publish --filename game.rbxl --place-id ${{ vars.PLACE_ID }} --universe-id ${{ vars.UNIVERSE_ID }} --version-type published --api-key ${{ secrets.ROBLOX_PUBLISH_KEY }}
```

Fully-managed Rojo only (the whole place built from files). For partial Rojo, publish from Studio after syncing, or keep a "base" `.rbxl` in LFS and let Rojo merge scripts into it (`rojo build` with a project that references the base place via `$path` — **unverified** pattern; test on a copy first). `rbxcloud` flag names **unverified** — check its README.

## Selling your own tooling on the Creator Store

Roblox lets creators sell **plugins and models for real money (USD)** on the Creator Store (docs searched 2026-12-01):

| Rule | Value |
|---|---|
| Seller setup | Seller account through a Stripe application; USD prices set in the Creator Dashboard (not in Studio) |
| Price range | Plugins **$4.99–$249.99**; models **$2.99–$249.99**; or free |
| Payout | Sale enters a **30-day escrow**; Roblox docs describe deductions as taxes and payment processing (another page says "up to 90%" for real-money sales — check current terms) |
| Buyers | Individual accounts only; groups can't buy plugins; age restrictions apply |

For building a plugin, see [[Figma, Blender and Roblox Studio Plugins Build Guide]]. For money comparisons with other stores, [[Selling Games and Roblox Items vs Selling Apps]].

## Second worked example — a 3-person team adds CI, tests and safe publishing to an existing tycoon

1. **Inventory.** The place is all-Studio. Scripts move to `src/` by exporting each `Script`/`ModuleScript` (Rojo's `rojo syncback` in Rojo 7.5+, or a Lune script that reads the `.rbxl` with `@lune/roblox` — **unverified** command availability in the pinned Rojo).
2. **Partial Rojo** with the project file above; builders keep working in Team Create on maps.
3. **Rokit + Wally** pinned; `ProfileStore`, `Signal`, `Trove` as dependencies; `DevPackages` holds Jest Lua.
4. **Lint baseline.** First Selene run reports 300 warnings — commit a `selene.toml` with temporary allow-lists, then fix by folder over two sprints. StyLua formats everything in one dedicated commit (so blame stays readable: add it to `.git-blame-ignore-revs`).
5. **Types.** New modules `--!strict`; old ones `--!nonstrict` until touched.
6. **Tests.** Pure modules (economy maths, upgrade costs, rebirth multipliers) get Jest specs first — they're where money bugs hide ([[Roblox Systems Cookbook - Pets, Eggs, Quests, Daily Rewards, Codes and Rebirths]]).
7. **CI.** lint → typecheck → tests against a private **test place** via Luau Execution. Main branch protected; one review required.
8. **Publish.** Weekly release: sync in Studio, publish to test place, smoke-test on phone and PC, publish live. Version tag in Git + a version `StringValue` in the place.
9. **Keys.** Three Open Cloud keys: Asphalt (assets read/write), tests (Luau execution on the test place only), publish (place publish on the live place) — each IP-restricted and expiring.

## Common AI mistakes with Roblox tooling

| Mistake | Fix |
|---|---|
| Suggesting Aftman or Foreman for a new project | Rokit (drop-in compatible, recommended by Roblox's docs) |
| Fully-managed Rojo for a builder-heavy game | Partial Rojo — sync scripts only |
| Hard-coding `rbxassetid://` numbers in scripts | Asphalt-generated module |
| Putting the Open Cloud key in `asphalt.toml` or a workflow file | `ASPHALT_API_KEY` env / CI secret |
| `luau-lsp analyze` without a sourcemap → hundreds of "unknown require" errors | Generate `sourcemap.json` first |
| Running TestEZ examples | Jest Lua is the maintained successor |
| Recommending a "free Moon Animator" link | Only the Creator Store listing |
| Letting an MCP agent edit the live place | Work on a copy or a test place; commit first |
| Using `wait()`/`spawn()` in generated code | `task.wait()`/`task.spawn()` ([[Luau Language Essentials]]) |

## Pitfalls
- **Fully-managed Rojo for builders' maps** — map edits in Studio get overwritten. Keep models/maps in Studio, sync only scripts (partial Rojo).
- **Unpinned tool versions** → teammate's StyLua formats differently. Pin in `rokit.toml`.
- **Committing `Packages/`** — regenerate with `wally install` instead (or commit deliberately for reproducibility; pick one).
- **Running untrusted plugins/free models** that hide `require(assetId)` backdoors. Search for `require(` with numeric IDs.
- **Uploading assets with an Open Cloud key in a public repo** — store keys in CI secrets, never in code. Use placeholders like `YOUR_API_KEY`.
- **Pirated Moon Animator** — no updates, possible malware.
- **Letting an MCP agent edit without Git** — no way to review or revert.
- **Uploading assets to your personal account for a group game** — they may not load or need permission; upload as the group.
- **Not committing the Asphalt lockfile** — every machine re-uploads, burning moderation queue and audio quotas.
- **Open Cloud keys with no IP restriction or expiry** — a leaked key can upload or overwrite assets.

## FAQ

**Do I need Rojo to sell a Roblox game?** No. Studio alone ships games. Rojo, Git and the linters make larger projects safer to change.

**Are Rojo, Wally and Selene free for commercial games?** Yes. They're open-source tools (MPL-2.0/MIT) that aren't shipped in your game.

**Do I need to credit MIT Wally packages?** MIT requires the copyright notice to accompany copies of the code. Keeping each package's `LICENSE` in its folder and listing packages in a credits panel is a simple way to comply.

**Tarmac or Asphalt?** Asphalt for new projects (Open Cloud, images + audio + models, lockfile); Tarmac still works for image-only legacy setups.

**Is the Studio MCP server safe?** It's as safe as the client you connect. Commit to Git first, connect only trusted agents, and review their diffs.

**Is Moon Animator worth $29.99?** For cutscenes and complex rigs, many devs say yes; the built-in Animation Editor covers simple loops. Never use cracked copies.

**Can CI publish my place?** Yes, through Open Cloud's place publishing API with a scoped key in CI secrets. Keep a manual approval step for production publishes.

**Can I run Roblox tests in GitHub Actions without Studio?** Yes: Open Cloud Luau Execution runs a script in a real server for a place/version (≤ 5 min, ≤ 4 MB script, 10 concurrent tasks per place). Use a dedicated test place.

**Can I sell a Studio plugin for real money?** Yes, through the Creator Store with a Stripe seller account; plugins $4.99–$249.99, models $2.99–$249.99, 30-day escrow.

**Wally or pesde in 2026?** Wally has the larger index and most Roblox libraries; pesde adds Lune/Luau targets and a newer resolver. Pick one per project — mixing two package managers complicates paths.

**Do I need `rojo sourcemap` if I use the luau-lsp Studio plugin?** Yes for files on disk (requires, script types); the plugin adds live instance types from the open place.

## Unverified / changes fast
- Tool version numbers in config examples; Argon licence; Jest Lua repo path and `runCLI` signature; CI action name. (Asphalt licence MIT, keys, lockfile name and `--dry-run` confirmed 2026-12-01.)
- luau-lsp `analyze` flag names and definitions-file URL; `rbxcloud` publish flags; `rojo syncback` availability in the pinned version; base-place merge pattern for partial Rojo publishing.
- Luau Execution task-state names (`COMPLETE`/`FAILED`) in the Lune script.
- Creator Store fee wording (taxes + processing vs "up to 90%").
- Native Luau file sync timing.
- Knit maintenance status; Tag Editor built-in date.

## Real-world references
- [[Reference Repos - Roblox and Luau]] — open-source Roblox games and libraries using this toolchain.
- [[Architecture Case Studies - Games and Roblox]] — how larger Roblox projects are structured.
- [[Postmortems - Supply Chain and Update Failures]] — why pinned tools, lockfiles and scoped keys matter.
- [[Official Documentation Directory]] — Creator Hub, Open Cloud and Luau docs.
- Roblox external tools guide: https://create.roblox.com/docs/projects/external-tools
- Open Cloud docs: https://create.roblox.com/docs/cloud
- Asphalt: https://github.com/jackTabsCode/asphalt
- Rokit: https://github.com/rojo-rbx/rokit

## Sources
- Roblox texture specifications (1024 cap), re-checked 2026-11-28: https://create.roblox.com/docs/art/modeling/texture-specifications
- Open Cloud key scopes and Asphalt config keys: from knowledge, **unverified**
- Roblox external tools guide: https://create.roblox.com/docs/projects/external-tools
- Roblox Rojo guide: https://create.roblox.com/docs/projects/rojo
- Rokit: https://github.com/rojo-rbx/rokit , https://github.com/LPGhatguy/aftman
- Rojo: https://github.com/rojo-rbx/rojo , https://github.com/rojo-rbx/vscode-rojo
- Wally: https://github.com/UpliftGames/wally
- pesde: https://docs.rs/crate/pesde/0.4.7
- luau-lsp: https://github.com/JohnnyMorganz/luau-lsp/releases
- Selene / StyLua: https://github.com/Kampfkarren/selene , https://kampfkarren.github.io/selene , https://raw.githubusercontent.com/JohnnyMorganz/StyLua/main/README.md , https://devforum.roblox.com/t/selene-stylua-and-roblox-lsp-what-they-do-why-you-should-use-them/1977666
- Luau: https://luau.org
- Moon Animator: https://thetoolstrunk.com/how-much-is-moon-animator/ , https://devforum.roblox.com/t/is-moon-animator-worth-it/2477738
- Roadmap: https://devforum.roblox.com/t/creator-roadmap-2026-spring-update/4625473
- Studio MCP: https://create.roblox.com/docs/studio/mcp
- Darklua, Argon, roblox-ts, Wally packages: from knowledge, not re-checked 2026-11
- Asphalt README (config keys, MIT, `asphalt.lock.toml`, `ASPHALT_API_KEY`, `sync studio/debug/cloud --dry-run`, `migrate-lockfile`, `rokit add jacktabscode/asphalt`), fetched 2026-12-01: https://github.com/jackTabsCode/asphalt
- Open Cloud Luau Execution (limits, scopes, endpoint), searched 2026-12-01: https://create.roblox.com/docs/cloud/reference/features/luau-execution , https://devforum.roblox.com/t/beta-open-cloud-engine-api-for-executing-luau/3172185 ; demo repo https://github.com/Roblox/place-ci-cd-demo
- Creator Store USD selling (price ranges, Stripe, escrow), searched 2026-12-01: https://create.roblox.com/docs/production/sell-on-creator-store , https://devforum.roblox.com/t/creator-store-buy-and-sell-plug-ins-with-real-world-currency/2923445

## Related
- [[Studio Workflow, Tooling and Testing]] · [[Frameworks and Libraries]] · [[Luau Language Essentials]] · [[Luau Strict Typing and the New Type Solver]]
- [[DataStores, Session Locking and ProfileStore]] · [[Client-Server Architecture and Remote Security]]
- [[AI Tools for Devs & Artists]] · [[3D Modelling & Blender for Roblox]] · [[Git and GitHub Workflow for a Solo Dev]]
- [[Roblox Development MOC]] · [[Tools & Assets MOC]]
