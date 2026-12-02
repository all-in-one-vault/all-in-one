---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, roblox, luau, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Checked open-source Roblox and Luau repos (Rojo, Wally, pesde, Rokit, luau-lsp, StyLua, selene, Lune, Nevermore, ProfileStore, RbxUtil, Promise, Fusion, React-Lua, Vide, Charm, Iris, Zap, Blink, ByteNet, jecs, Cmdr, t, roblox-ts, Roblox's own templates and a few open-source games) with licence, activity as of 2026-11, the exact folders worth studying, and which ones are archived."
use-when: ["picking a Roblox library and checking it is still maintained", "finding a real Luau codebase to learn a pattern from (data, networking, UI, cleanup, ECS)", "setting up a Rojo + Wally + luau-lsp toolchain", "checking whether an old tutorial's library (Knit, Roact, Red, TestEZ) is deprecated", "deciding if code from a Roblox repo can go into a paid game"]
stack: [roblox, luau, rojo, wally, roblox-ts]
level: intermediate
---

# Reference Repos - Roblox and Luau

> [!summary] TL;DR
> - **Archived — don't start new work on them:** Knit (archived 2024-07-31), Roact (2023-12-13), Red networking (2025-12-23), TestEZ (2024-09-14). They still teach good ideas; use the successors listed below.
> - **Core toolchain (all active in 2026-11):** Rojo (MPL-2.0) + Rokit (MIT) + Wally or pesde + luau-lsp (MIT) + StyLua and selene (MPL-2.0) + Lune (MPL-2.0) for scripts. Using a tool does not put its licence on your game.
> - **Best "study this" repos:** ProfileStore (session-locked data, one ModuleScript), Nevermore (`src/maid`, `src/servicebag`, `src/binder`, `src/rx`, `src/datastore`), RbxUtil (Trove, Signal, Comm, Component), Zap or Blink (typed buffer networking), Fusion and Vide (reactive UI), jecs (ECS), Iris (debug UI).
> - **Nearly everything here is MIT** (copy freely, keep the notice). Exceptions: ProfileStore, Roact and TestEZ are Apache-2.0 (also fine); UI Labs is GPL-3.0 (use the plugin, don't paste its code); TopbarPlus has a custom credit licence.
> - **Roblox's own sample games are Studio templates, not GitHub repos.** The 23 templates on the Creator Hub (Laser Tag, Platformer, Racing, Combat…) are uncopylocked places with no separate licence stated.
> - Suggested default stack (strict Luau, solo developer): Rojo + Wally + luau-lsp + StyLua + selene, ProfileStore, Trove + Signal, Zap or Blink for hot paths, plain Instances or Vide/Fusion for UI. See [[Frameworks and Libraries]].

## Use this note when

- You want a **real Luau codebase** to read before writing a system (data saving, remotes, UI state, cleanup, ECS, admin commands).
- You found a library in an old tutorial and need to know if it is **archived or replaced**.
- You are setting up a **Rojo project** and want the canonical tool repos.
- You want to know whether you can **copy code** from a repo into a paid Roblox game.

Read something else when:
- You need *how to use* a library, with code → [[Frameworks and Libraries]], [[DataStores, Session Locking and ProfileStore]], [[Remotes and Networking Patterns]], [[UI Development]].
- You need a project skeleton → [[Template - Roblox Rojo Project]].
- You want Godot/Unity/indie code → [[Reference Repos - Godot, Unity and Indie Games]]. Mobile → [[Reference Repos - Mobile Apps]]. Web → [[Reference Repos - Websites and Web Apps]].

## How an AI should use this note

- **Open it before adding a library, tool or framework to a Roblox project,** and before writing a system (data, networking, UI state, cleanup) that a well-known library already solves.
- **Check archive status first.** Knit, Roact, Red and TestEZ are archived; use the successors this note names. Every status line was checked on 2026-11-28; recheck on GitHub before adding a dependency.
- **Prefer the suggested default stack** in the TL;DR (Rojo + Wally + luau-lsp + StyLua + selene, ProfileStore, Trove + Signal, Zap or Blink, Vide/Fusion or plain Instances) unless the task gives a reason not to.
- **Licences:** nearly everything is MIT or Apache-2.0 (copy with the notice in a credits ModuleScript or the repo). UI Labs is GPL-3.0 (use the plugin, don't paste code); TopbarPlus has a custom credit licence.
- **Read the named folders** (Nevermore `src/maid`, `src/datastore`; RbxUtil modules) instead of whole monorepos, and match the library's Luau typing mode to the project's `--!strict`.
- **Cite like this:** "ProfileStore (MadStudioRoblox, Apache-2.0, checked 2026-11-28)". In a game, put licence texts in a `Licenses` ModuleScript.
- **Hand off for the how:** [[DataStores, Session Locking and ProfileStore]], [[Remotes and Networking Patterns]], [[Template - Roblox Rojo Project]].

## Quick-pick table

Activity = date of the latest commit on the default branch, checked 2026-11-28.

### Tooling and workflow

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `rojo-rbx/rojo` | Syncing files on disk into Studio | MPL-2.0 | Rust | 2026-10-31 |
| `rojo-rbx/rokit` | Pinning tool versions per project (replaces Aftman/Foreman) | MIT | Rust | 2026-09-27 |
| `UpliftGames/wally` | Package manager (most Roblox libraries publish here) | MPL-2.0 | Rust | 2026-10-12 |
| `pesde-pkg/pesde` | Newer package manager for Luau (Roblox, Lune, Luau) | MIT | Rust | 2026-11-24 |
| `JohnnyMorganz/luau-lsp` | Type checking, autocomplete in VS Code | MIT | C++ | 2026-11-17 |
| `JohnnyMorganz/StyLua` | Formatter | MPL-2.0 | Rust | 2026-10-11 |
| `Kampfkarren/selene` | Linter | MPL-2.0 | Rust | 2026-10-01 |
| `lune-org/lune` | Running Luau outside Roblox (build scripts, place-file edits, tests) | MPL-2.0 | Rust | 2026-10-21 |
| `luau-lang/luau` | The language itself: type checker, compiler, VM | MIT | C++ | 2026-11-23 |
| `roblox-ts/roblox-ts` | TypeScript → Luau compiler | MIT | TypeScript | 2026-10-01 |
| `Roblox/creator-docs` | The official docs source, incl. code samples | CC-BY-4.0 (docs) + MIT (code) | Markdown/YAML | 2026-11-25 |

### Data saving

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `MadStudioRoblox/ProfileStore` | Session-locked player data | Apache-2.0 | Luau | 2025-07-31 (stable) |
| `Quenty/NevermoreEngine` → `src/datastore` | A second, very different data design | MIT | Luau | 2026-11-25 |

### Networking

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `red-blox/zap` | IDL → generated, typed buffer remotes | MIT | Rust CLI, Luau output | 2026-06-23 |
| `1Axen/blink` | IDL → generated buffer remotes (written in Luau) | MIT | Luau | 2026-09-19 |
| `ffrostfall/ByteNet` (was `ffrostflame`) | Buffer networking as a runtime library, no codegen | MIT | Luau | 2025-08-01 |
| `red-blox/Red` | **Archived 2025-12-23.** Historic reference only | MIT | Luau | 2024-02-18 |
| `Sleitnick/RbxUtil` → `Comm`, `TypedRemote`, `Net` | Simple remote wrappers | MIT | Luau | 2026-11-21 |
| `osyrisrblx/t` | Runtime type checks on remote arguments | MIT | Luau | 2025-03-11 |

### UI and state

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `jsdotlua/react-lua` | React 17 port (hooks, components) | MIT | Luau | 2024-12-04 |
| `Roblox/roact` | **Archived 2023-12-13.** Old React-like UI | Apache-2.0 | Lua | 2023-12-13 |
| `dphfox/Fusion` | Reactive UI (scopes, Value, Computed, Spring) | MIT | Luau | 2026-02-02 |
| `centau/vide` | Small reactive UI library | MIT | Luau | 2026-10-26 |
| `littensy/charm` | Atom-based state management | MIT | Luau / roblox-ts | 2026-10-01 |
| `SirMallard/Iris` | Immediate-mode debug UI (Dear ImGui style) | MIT | Luau | 2026-10-19 |
| `PepeElToro41/ui-labs` | Storybook plugin for previewing UI | GPL-3.0 | Luau | 2026-08-13 |
| `1ForeverHD/TopbarPlus` | Topbar icons and menus | Custom (credit required) | Luau | 2026-11-15 |

### Architecture, cleanup, async, ECS

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `Sleitnick/RbxUtil` | Trove, Signal, Component, Timer, TableUtil, Loader… | MIT | Luau | 2026-11-21 |
| `Quenty/NevermoreEngine` | Huge library of reusable packages: Maid, ServiceBag, Binder, Rx, Brio | MIT | Luau | 2026-11-25 |
| `evaera/roblox-lua-promise` | Promises with cancellation | MIT | Luau | 2023-10-16 (stable) |
| `Ukendio/jecs` | Fast ECS for Luau | MIT | Luau | 2026-10-22 |
| `Sleitnick/Knit` | **Archived 2024-07-31.** Services/Controllers framework | MIT | Luau | 2024-07-31 |

### Testing and admin tooling

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| `jsdotlua/jest-lua` | Jest-style tests in Luau | MIT | Luau | 2024-12-23 |
| `Roblox/testez` | **Archived 2024-09-14.** Old BDD tests | Apache-2.0 | Lua | 2023-01-30 |
| `evaera/Cmdr` | Admin/debug command console with typed arguments | MIT | Luau | 2026-10-10 |

### Whole games and kits

| Source | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| Roblox Creator Hub templates (23) | Official starting places: blaster system, platformer movement, racing | Uncopylocked; no licence stated | Studio places | Maintained by Roblox |
| `thegamerbay/simple-roblox-game` | A small complete game laid out with Rojo, Wally, CI and tests | MIT | Luau + Rojo | 2026-03-13 |
| `littensy/slither` | A full casual multiplayer game in roblox-ts with Charm | MIT | roblox-ts | 2025-12-02 |
| `MayGo/maze-world` | Older Rojo-built game with Remodel/Tarmac asset pipeline | MIT | Luau | 2024-11-25 |

## Licences for a paid Roblox game

General guidance, not legal advice. "Paid game" here means a Roblox experience that earns Robux through passes, products or Premium payouts.

| Licence | Copy code into your game? | What you must do |
|---|---|---|
| MIT | Yes | Keep the copyright line and licence text. On Roblox the easy way is a `LICENSE`-style comment at the top of the copied ModuleScript (Wally packages already include it). |
| Apache-2.0 (ProfileStore, Roact, TestEZ) | Yes | Keep licence and any `NOTICE`; say if you changed the file. Adds a patent grant. |
| MPL-2.0 (Rojo, Wally, StyLua, selene, Lune) | These are tools — running them puts nothing on your game | Only matters if you fork and ship the tool itself: changed MPL files must stay MPL and be published. |
| GPL-3.0 (UI Labs) | **No.** Use the plugin in Studio; never paste its source into your place | GPL is copyleft: anything built from GPL code and given to others must be GPL. LocalScripts and ReplicatedStorage modules are sent to every player's device, so treat a published place as "distributed". |
| CC-BY-4.0 (Creator Docs text) | Text and images: yes, with credit | Code samples in Creator Docs are MIT (`LICENSE-CODE`), so copying a sample into your game is fine. |
| Custom (TopbarPlus) | Yes, if you follow it | Keep the in-game attribution or credit TopbarPlus in your experience description or a linked DevForum post. |
| No licence | No | "All rights reserved" by default. Free models and uncopylocked places without a licence fall here too — learn from them, rewrite. |
| Roblox templates | Yes, inside Roblox | They are offered by Roblox as starting points (uncopylocked). No separate licence text is given; using them on Roblox is the intended use. |

Asset licences are separate from code licences. A repo's MIT `LICENSE` usually covers scripts only; meshes, images and sounds in the same repo may have other terms or none. See [[Free Game Assets & Licences]].

---

## Tooling and workflow repos

### Rojo — `rojo-rbx/rojo`
- **URL:** https://github.com/rojo-rbx/rojo · docs https://rojo.space
- **Licence:** MPL-2.0 (tool; no effect on your game).
- **Stack:** Rust CLI + Studio plugin.
- **Activity:** last commit 2026-10-31. Rojo 7 is the stable line. Roblox's own Creator Hub has a Rojo page but calls it a community tool.
- **What to study:**
  - `default.project.json` format in the docs — how folders map to services (`ServerScriptService`, `ReplicatedStorage`). This is the single most useful thing to understand; it decides your whole project layout.
  - The naming rules: `Foo.server.luau` → Script, `Foo.client.luau` → LocalScript, `Foo.luau` → ModuleScript, `init.luau` turns a folder into a ModuleScript. Also `*.model.json`, `*.meta.json` for properties.
  - `rojo sourcemap` — produces `sourcemap.json`, which luau-lsp reads so `require(script.Parent.X)` type-checks. This is the glue of the modern toolchain.
  - The Rust source under `src/` (the "snapshot" code turns files into Instance trees) — only if you want to know how two-way sync works.
- **Deprecation:** none. Older "Rojo 0.5 / 6" tutorials use `.lua` and different project keys; use `.luau` files.
- **Don't copy:** nothing to copy — it is a tool. Don't sync huge binary assets through it; keep meshes in Studio or Asphalt-style upload tools.

### Rokit — `rojo-rbx/rokit`
- **URL:** https://github.com/rojo-rbx/rokit
- **Licence:** MIT. **Activity:** 2026-09-27.
- **What to study:** `rokit.toml` — pins exact versions of `rojo`, `wally`, `stylua`, `selene`, `lune` per project so every machine (and CI) runs the same tools. Replaces Aftman and Foreman; it can read their config files.
- **Don't copy:** nothing; just use it.

### Wally — `UpliftGames/wally`
- **URL:** https://github.com/UpliftGames/wally · registry https://wally.run
- **Licence:** MPL-2.0. **Activity:** 2026-10-12.
- **What to study:** `wally.toml` (`[dependencies]` for shared, `[server-dependencies]` for server-only), the `Packages/` and `ServerPackages/` output folders, and the lockfile. Pair with the community tool `wally-package-types` so luau-lsp sees types through Wally's thunk modules (**unverified** whether still needed with the newest luau-lsp — check its docs).
- **Pitfall:** Wally packages are code from strangers. Pin versions, read the source of anything that touches DataStores or remotes. See [[Dependency and Supply-Chain Hygiene]].

### pesde — `pesde-pkg/pesde`
- **URL:** https://github.com/pesde-pkg/pesde
- **Licence:** MIT. **Activity:** 2026-11-24 (very active).
- **What it is:** a newer package manager for Luau that targets Roblox, Lune and plain Luau, with its own registry and the ability to install Wally packages.
- **When to pick:** if you write Luau that runs both in Lune and Roblox. For a Roblox-only game, Wally still has the most packages. **Unverified:** how many popular libraries publish to pesde first.

### luau-lsp — `JohnnyMorganz/luau-lsp`
- **URL:** https://github.com/JohnnyMorganz/luau-lsp
- **Licence:** MIT. **Activity:** 2026-11-17.
- **What to study:** the README's settings for `.luaurc` (`"languageMode": "strict"`), Rojo sourcemap integration, and Roblox type definitions. This is what makes strict Luau practical outside Studio. Read with [[Luau Strict Typing and the New Type Solver]].
- **Tip for AI agents:** run `luau-lsp analyze` in CI with the sourcemap and definitions file; treat any type error as a failing build.

### StyLua — `JohnnyMorganz/StyLua` and selene — `Kampfkarren/selene`
- **URLs:** https://github.com/JohnnyMorganz/StyLua · https://github.com/Kampfkarren/selene
- **Licence:** both MPL-2.0. **Activity:** StyLua 2026-10-11, selene 2026-10-01.
- **What to study:** `stylua.toml` (indent, quote style, `syntax = "Luau"`), `selene.toml` with `std = "roblox"`, and selene's lint list (shadowing, unused variables, deprecated APIs). Run `stylua --check .` and `selene .` in CI.
- **Don't copy:** n/a. Do not let the formatter and linter fight — StyLua decides layout, selene decides correctness.

### Lune — `lune-org/lune`
- **URL:** https://github.com/lune-org/lune · docs https://lune-org.github.io/docs
- **Licence:** MPL-2.0. **Activity:** 2026-10-21.
- **What to study:** the built-in libraries (`@lune/fs`, `@lune/net`, `@lune/process`, `@lune/serde`, `@lune/roblox`). `@lune/roblox` can open and edit `.rbxl`/`.rbxm` files without Studio — useful for build scripts, asset audits and generating places in CI. Remodel (the old tool for this) is replaced by Lune.
- **Pattern:** write your build/automation scripts in Luau, not Python or Bash, so one language covers the whole repo.

### Luau — `luau-lang/luau`
- **URL:** https://github.com/luau-lang/luau · RFCs https://github.com/luau-lang/rfcs · site https://luau.org
- **Licence:** MIT (Roblox Corporation + Lua.org). **Activity:** 2026-11-23 (weekly releases).
- **What to study:**
  - `Analysis/` — the type checker, including the new type solver. Read the tests when a strict-mode error confuses you; they show exactly what the solver accepts.
  - `Compiler/` and `VM/` — how `--!native` and optimisation levels work, if you care about performance.
  - The RFCs repo — the source of truth for language features (type functions, `buffer`, generalized iteration, string interpolation). Better than blog posts.
- **Don't copy:** nothing to copy for game work. Use it as the reference for "is this valid Luau?".

### roblox-ts — `roblox-ts/roblox-ts`
- **URL:** https://github.com/roblox-ts/roblox-ts · https://roblox-ts.com
- **Licence:** MIT. **Activity:** 2026-10-01.
- **Why it's here:** a lot of high-quality Roblox open source (Charm, Slither, many `@rbxts/*` packages) is written in TypeScript and compiled to Luau. You need to read it even if you write strict Luau.
- **Pattern:** the compiled Luau output shows how TypeScript classes and imports map onto ModuleScripts — handy when reading `@rbxts` packages.

### Creator Docs — `Roblox/creator-docs`
- **URL:** https://github.com/Roblox/creator-docs
- **Licence:** `LICENSE` is CC-BY-4.0 (docs), `LICENSE-CODE` is MIT (code). **Activity:** 2026-11-25.
- **What to study:** the engine API reference YAML and the code samples. When an AI is unsure about an API signature, searching this repo is faster and more exact than the website. Pull requests show upcoming doc changes.

---

## Data saving repos

### ProfileStore — `MadStudioRoblox/ProfileStore`
- **URL:** https://github.com/MadStudioRoblox/ProfileStore · DevForum thread https://devforum.roblox.com/t/profilestore/3190543
- **Licence:** Apache-2.0 — copy freely, keep the notice.
- **Stack:** one ModuleScript in Luau. **Activity:** last commit 2025-07-31. It is finished software, not abandoned; check the DevForum thread for news.
- **What to study (read the whole module, it is one file):**
  - **Session locking** — how a server claims a profile, how another server asks it to release (prevents item duplication when a player rejoins fast or trades).
  - **Auto-save loop** — periodic saving spread across the save interval so DataStore budgets are not burst.
  - **`Reconcile()`** — filling in new template keys for old saves, the simplest form of schema migration.
  - **Shutdown handling** — `BindToClose` and ending sessions cleanly.
  - **Mock mode** — Studio testing without touching live data.
- **Deprecation:** replaces **ProfileService** (same author). Old tutorials using ProfileService or DataStore2 teach outdated APIs.
- **Don't copy:** don't fork it and "simplify" the locking — that is the part that stops duping. Don't store derived data (leaderboard rank, cached stats) in the profile. Full walkthrough in [[DataStores, Session Locking and ProfileStore]].

### Nevermore `datastore` package
- **URL:** https://github.com/Quenty/NevermoreEngine/tree/main/src/datastore
- **Licence:** MIT. Covered with Nevermore below.
- **Why compare:** it is built on Promises and Maids, with a different session-lock design. Reading two implementations side by side is the fastest way to understand what is essential (locking, retries, budgets) and what is style.

---

## Networking repos

### Zap — `red-blox/zap`
- **URL:** https://github.com/red-blox/zap · docs https://zap.redblox.dev (**unverified** current docs URL — check the README)
- **Licence:** MIT. **Activity:** 2026-06-23. Rust CLI that reads a `.zap` schema file and writes typed Luau client and server modules.
- **What to study:**
  - The **schema** — events declared once with direction (`from: Server` or `Client`), reliability (`Reliable` / `Unreliable`), call style and data types. The generated code serialises into `buffer`s, so you send fewer bytes than tables over plain RemoteEvents.
  - The **generated output** — open it. It shows exactly how buffer writes and reads work, how arrays and optionals are length-prefixed, and how the server validates incoming data against the schema.
- **Pattern:** "single source of truth for the network contract". The schema file is perfect AI context: an agent can read one file and know every remote.
- **Don't copy:** don't hand-edit the generated files; regenerate. Don't trust the schema to do game-logic validation — it checks types and sizes, not "can this player afford this". See [[Client-Server Architecture and Remote Security]].

### Blink — `1Axen/blink`
- **URL:** https://github.com/1Axen/blink
- **Licence:** MIT. **Activity:** 2026-09-19. Same idea as Zap (IDL → generated buffer networking) but the compiler is written in Luau, so it runs anywhere Luau runs.
- **When to pick:** Zap vs Blink is mostly taste. Pick one per project. Bandwidth-heavy games (shooters, many moving NPCs) benefit most; a simulator with a few remotes per second does not need either.

### ByteNet — `ffrostfall/ByteNet`
- **URL:** https://github.com/ffrostfall/ByteNet (the old `ffrostflame/ByteNet` link redirects here)
- **Licence:** MIT. **Activity:** 2025-08-01.
- **What it is:** buffer networking as a normal runtime library — you define packets and namespaces in Luau code, no codegen step.
- **What to study:** how it builds serialisers from type descriptors at runtime (`struct`, `uint8`, `string`, arrays). A good read if you want to write your own small buffer serialiser.
- **Trade-off:** packet-ID overhead and runtime type tables. Codegen tools (Zap, Blink) produce leaner code.

### Red — `red-blox/Red` (archived)
- **URL:** https://github.com/red-blox/Red — **archived 2025-12-23**, last code 2024-02-18.
- **Licence:** MIT.
- **Why it's still listed:** many 2023–2024 tutorials use it. The same org now ships Zap; use Zap (or Blink) instead.

### RbxUtil networking modules and `t`
- `Sleitnick/RbxUtil` → `Comm` (remote functions/signals grouped under a namespace), `TypedRemote` (typed wrappers), `Net` (tiny helpers). Good for small games that don't need buffers.
- `osyrisrblx/t` (MIT, 2025-03-11) — runtime type checking: `t.tuple(t.string, t.integer)` style validators for remote arguments. Study it as the model for "never trust the client's types". It is stable rather than abandoned.

---

## UI and state repos

### React-Lua — `jsdotlua/react-lua`
- **URL:** https://github.com/jsdotlua/react-lua · docs https://jsdotlua.github.io/react-lua/
- **Licence:** MIT. **Stack:** a translation of React 17 into Luau, with Luau type annotations. **Activity:** last commit on this public repo 2024-12-04.
- **Status note:** Roblox uses React-Lua internally for its own app UI, and the public `jsdotlua` org distributes it. The low public commit rate in 2025–2026 means the public repo is quiet; the API is stable because it mirrors React 17. **Unverified:** whether Roblox's internal copy is ahead of the public one.
- **What to study:** hooks (`useState`, `useEffect`, `useMemo`, `useBinding` for per-frame values without re-renders), `ReactRoblox.createRoot`, and how the reconciler maps elements to Instances. If you or your AI know web React, this is the fastest UI ramp.
- **Don't copy:** web React patterns that assume the DOM (CSS, `className`). On Roblox, layout is `UIListLayout`, `UIPadding`, `UIScale`.

### Roact — `Roblox/roact` (archived)
- **URL:** https://github.com/Roblox/roact — **archived 2023-12-13**, Apache-2.0.
- **Use:** only to understand old codebases. Migrate to React-Lua; the concepts carry over (elements, components, bindings).

### Fusion — `dphfox/Fusion`
- **URL:** https://github.com/dphfox/Fusion · docs https://elttob.uk/Fusion/0.3/
- **Licence:** MIT. **Activity:** 2026-02-02.
- **What to study:** **scopes** (every object belongs to a scope; `doCleanup(scope)` destroys everything — no leaks), `Value` / `Computed` / `Observer` (reactive graph), `Spring` and `Tween` for animated UI values, `Children` and `OnEvent` for building Instances. Reading the docs' "Fundamentals" pages plus the source of `Computed` is the best intro to reactive programming in Luau.
- **Version trap:** 0.2 → 0.3 changed almost every API (scopes were added). Tutorials before mid-2024 show 0.2 code; don't mix them.

### Vide — `centau/vide`
- **URL:** https://github.com/centau/vide
- **Licence:** MIT. **Activity:** 2026-10-26.
- **What to study:** a smaller, SolidJS-style reactive library: `source` (state), `effect`, `derive`, `root`, and creating Instances with plain function calls. Its small source size makes it the easiest UI library to read end to end.

### Charm — `littensy/charm`
- **URL:** https://github.com/littensy/charm
- **Licence:** MIT. **Activity:** 2026-10-01. Written in roblox-ts, published for Luau and TS.
- **What to study:** atoms (state cells), `computed`, `effect`/`subscribe`, and the **server → client state sync** module, which replicates atom changes as patches. This is a clean pattern for "server owns the state, clients mirror it".

### Iris — `SirMallard/Iris`
- **URL:** https://github.com/SirMallard/Iris
- **Licence:** MIT. **Activity:** 2026-10-19 (active — earlier vault notes listed its status as unverified; it is confirmed active now).
- **What to study:** immediate-mode UI — you call `Iris.Window`, `Iris.Button`, `Iris.Text` every frame inside `Iris:Connect(...)` and the library diffs the widgets. Its demo window shows every widget. Perfect for **debug panels**: live tuning of spring constants, AI states, economy values.
- **Don't copy:** don't build player-facing UI with it; it is for developers.

### UI Labs — `PepeElToro41/ui-labs`
- **URL:** https://github.com/PepeElToro41/ui-labs
- **Licence:** **GPL-3.0.** Use the Studio plugin freely; don't copy its source into your game.
- **What to study:** the "story" format — a ModuleScript that mounts one component with controls. Writing stories for each menu makes UI reviewable without playing the game. Works with React-Lua, Fusion, Vide and plain Instances.

### TopbarPlus — `1ForeverHD/TopbarPlus`
- **URL:** https://github.com/1ForeverHD/TopbarPlus
- **Licence:** custom credit licence (keep the attribution or credit it in your description). **Activity:** 2026-11-15.
- **What to study:** how it keeps custom icons aligned with Roblox's own topbar across devices and safe areas. Check it against Roblox's topbar changes before shipping — the platform's top bar has changed several times.

---

## Architecture, cleanup, async and ECS repos

### Nevermore — `Quenty/NevermoreEngine`
- **URL:** https://github.com/Quenty/NevermoreEngine · docs https://quenty.github.io/NevermoreEngine/
- **Licence:** MIT. **Activity:** 2026-11-25 (very active). Packages are published to npm as `@quenty/*` and installed with npm, not Wally.
- **What to study** (all of these folders exist under `src/`, checked 2026-11-28):
  - `maid` — the original cleanup object (`maid:GiveTask(connection)`, `maid:DoCleaning()`). Trove and Janitor descend from this idea.
  - `servicebag` — dependency injection for services: each service is created once per bag, with `Init`/`Start` order. The best answer to "how do I structure services without Knit".
  - `binder` — bind a Luau class to every Instance with a CollectionService tag, created and destroyed automatically. The cleanest tag-driven component pattern.
  - `rx` and `brio` — reactive observables over Instances and values; `Brio` is a value with a lifetime (dies when its owner dies). Heavy concepts, but they kill whole classes of "forgot to disconnect" bugs.
  - `blend` — Nevermore's declarative UI built on Rx.
  - `datastore`, `settings`, `permissionprovider`, `cmdrservice`, `ragdoll`, `ik`, `raycaster`, `spring`, `statestack`, `secrets`, `gameconfig` — production-grade systems for comparison.
- **Don't copy:** the whole framework into a small game — it is big and opinionated, and mixing its Rx style with plain code confuses AI assistants. Copy *one* idea (ServiceBag or Binder) and write it in your own style.

### RbxUtil — `Sleitnick/RbxUtil`
- **URL:** https://github.com/Sleitnick/RbxUtil · docs https://sleitnick.github.io/RbxUtil/
- **Licence:** MIT. **Activity:** 2026-11-21 (active even though Knit is archived).
- **What to study:**
  - `Trove` — cleanup: `trove:Add(obj)`, `trove:Connect(signal, fn)`, `trove:Clean()`. Read the source; it is short and shows how to handle Instances, connections, functions, threads and Promises uniformly.
  - `Signal` — a fast pure-Luau signal with connection lists and `Once`/`Wait`. A model for your own event objects.
  - `Component` — tag-based components with lifecycle (`Construct`, `Start`, `Stop`) and per-frame hooks; Sleitnick's version of the Binder idea.
  - `Comm`, `TypedRemote`, `Timer`, `TableUtil`, `Input`, `Loader` (a services/controllers loader — the usual "life after Knit" answer).
- **Don't copy:** Knit-era docs that still mention `Knit.CreateService`.

### Knit — `Sleitnick/Knit` (archived)
- **URL:** https://github.com/Sleitnick/Knit — **archived 2024-07-31**, MIT.
- **What it still teaches:** the Services (server) / Controllers (client) split with `KnitInit` then `KnitStart` lifecycle. That shape is still good. Use RbxUtil `Loader` or a 40-line loader of your own; see [[Client-Server Architecture and Remote Security]].
- **Don't copy:** Knit's automatic client exposure of service methods — it makes every method a remote, which is easy to abuse.

### Promise — `evaera/roblox-lua-promise`
- **URL:** https://github.com/evaera/roblox-lua-promise · docs https://eryn.io/roblox-lua-promise/
- **Licence:** MIT. **Activity:** 2023-10-16 — stable and finished, widely depended on (Nevermore, Cmdr, many Wally packages).
- **What to study:** `Promise.new`, `:andThen`, `:catch`, `:finally`, **cancellation** (`:cancel()` propagates down chains — the feature Roblox's own task library lacks), `Promise.retry`, `Promise.timeout`, `Promise.fromEvent`. The source is a good lesson in coroutine management and error tracebacks.
- **Decide:** promises are a style choice. Plain `task.spawn` + `pcall` is fine for many games.

### jecs — `Ukendio/jecs`
- **URL:** https://github.com/Ukendio/jecs
- **Licence:** MIT. **Activity:** 2026-10-22.
- **What to study:** archetype-based ECS in pure Luau — entities as numbers, components as IDs, queries iterate tightly packed columns. Relationships (pairs) let you model "ChildOf", "Targets", "Owns". Read it with [[Game Programming Patterns]] (Component, Data Locality).
- **When to use:** hundreds or thousands of similar things (projectiles, NPCs, crops). Overkill for a menu-heavy simulator.
- **Don't copy:** API examples from old versions — the constructor and query API changed between releases (**check the version you install**).

---

## Testing and admin tooling

### Jest Lua — `jsdotlua/jest-lua`
- **URL:** https://github.com/jsdotlua/jest-lua
- **Licence:** MIT. **Activity:** 2024-12-23 on the public repo (quiet; same situation as React-Lua).
- **What to study:** `describe`/`it`/`expect` matchers, snapshot tests, mocking. Run with `run-in-roblox` or Roblox's Open Cloud Luau execution. See [[Studio Workflow, Tooling and Testing]].

### TestEZ — `Roblox/testez` (archived)
- **Archived 2024-09-14**, Apache-2.0. Old BDD framework still found in templates (including `simple-roblox-game`). New projects should use Jest Lua.

### Cmdr — `evaera/Cmdr`
- **URL:** https://github.com/evaera/Cmdr
- **Licence:** MIT. **Activity:** 2026-10-10.
- **What to study:** typed command arguments (players, numbers, enums, custom types) with autocomplete, and **server-side validation** of every command through hooks (`BeforeRun`) — a model for any admin tool. See [[Admin, Moderation and Reporting Tools]].
- **Don't copy:** default permissions. Lock every command behind your own permission check on the server.

---

## Whole games, kits and templates

### Roblox Creator Hub templates
- **URL:** https://create.roblox.com/docs/resources/templates (23 templates listed, checked 2026-11-28).
- **Licence:** described as uncopylocked starting places; no separate licence text is stated. They are meant to be published as your own game on Roblox.
- **What to study:**
  - **Laser Tag** and **FPS System** — a full blaster system with client-side visuals and server-side hit validation, plus a simple round system. Best official example of "client predicts, server confirms". Pairs with [[Combat, Hitboxes and Server Authority]].
  - **Platformer** — double jump, dash, roll, long jump, moving and one-way platforms. Good game-feel reference for character controllers in Roblox.
  - **Racing** — a working car on modular track pieces; see [[Vehicles and Physics Constraints]].
  - **Combat**, **Capture the Flag**, **Team/FFA Arena** — round and team logic.
  - **Concert** (with Event Sequencer) — synchronised scheduled events; see [[Analytics, Live Ops and Events]].
  - **UGC Homestore** — selling your own UGC inside an experience.
  - Building kits (**Modern City**, **Village**, **Castle**, **Suburban**, **Pirate Island**) — modular asset layout.
- **Don't copy:** the code style uncritically — templates are not written in strict Luau and some predate current best practice (e.g. untyped modules). Port to strict mode when you adopt them.

### `thegamerbay/simple-roblox-game`
- **URL:** https://github.com/thegamerbay/simple-roblox-game
- **Licence:** MIT. **Activity:** 2026-03-13. Playable as "Super Coin World" on Roblox.
- **What to study:** a complete small game wired with Rojo, Wally, Aftman, GitHub Actions and TestEZ tests — modular services, CI that builds the place. A realistic "what does a full repo look like" example for [[Template - Roblox Rojo Project]].
- **Update when copying:** swap Aftman for Rokit and TestEZ for Jest Lua.

### `littensy/slither`
- **URL:** https://github.com/littensy/slither
- **Licence:** MIT. **Activity:** 2025-12-02. A casual multiplayer snake game in roblox-ts.
- **What to study:** server-authoritative state with Charm atoms synced to clients, a clean store/selector layout, many moving entities. The best open-source example of a *finished* modern Roblox game.
- **Don't copy:** if you write strict Luau, translate the patterns, not the files (the compiled output is not meant to be edited by hand).

### `MayGo/maze-world`
- **URL:** https://github.com/MayGo/maze-world
- **Licence:** MIT. **Activity:** 2024-11-25 (old).
- **What to study:** a generated-maze game built with Rojo; shows an older asset pipeline (Remodel, Tarmac). Interesting for procedural layout ideas; the tooling is dated.

---

## How an AI should use these repos

1. **Start from the vault note, then open the repo.** E.g. for data: [[DataStores, Session Locking and ProfileStore]] → ProfileStore source → Nevermore `datastore` for comparison.
2. **Read one feature end to end** (see [[Reading Other People's Code]]): find where a remote is declared, follow it to the server handler, then to the data change.
3. **Copy patterns, not files**, unless the licence is MIT/Apache and you keep the notice.
4. **Port to strict Luau.** Add `--!strict`, explicit types on public functions, and run luau-lsp. See [[Coding Conventions - CSharp, TypeScript and Luau]].
5. **Prefer Wally/pesde installs over pasted copies** so you can update.

## Worked example

**Task:** choose and wire the data + networking stack for a new strict-Luau simulator (collect, upgrade, rebirth), built solo with Rojo.

1. **Toolchain (Tooling section):** Rokit pins Rojo, Wally, StyLua, selene and Lune versions in `rokit.toml`. luau-lsp in VS Code for strict typing. Start from [[Template - Roblox Rojo Project]].
2. **Data (Data saving section):** ProfileStore, one ModuleScript, session-locked. Read its source top to bottom once (session lock, auto-save, `EndSession` on leave). Design the profile template with a `Version` field for migrations. Follow [[DataStores, Session Locking and ProfileStore]].
3. **Networking (Networking section):** Zap or Blink for hot paths (click-to-collect fires many times a second), with a typed schema file compiled to Luau. Plain RemoteEvents are fine for rare actions such as rebirth, with server-side checks. Do not pick Red: it is archived (2025-12-23).
4. **Cleanup and signals:** RbxUtil Trove + Signal per player session; clean the Trove on `PlayerRemoving`.
5. **UI:** plain Instances, or Vide if the shop has many reactive counters. Debug panels with Iris during development only.
6. **Testing:** Lune scripts for pure logic (upgrade cost curves, rebirth maths) outside Studio, and Studio playtests for remotes ([[Testing Roblox Games]]).
7. **Credits:** add MIT/Apache notices for ProfileStore, Zap/Blink, Trove and Signal to a `Licenses` ModuleScript.

Result: every choice traces to an active, permissively licensed repo, and no archived framework (Knit) sneaks in from an old tutorial.

---

## How to use these references (quality bar)

Added 2026-12-01. Roblox libraries churn fast and many tutorials still teach archived frameworks, so check every borrowed pattern:

- [ ] **Library alive** (not archived, recent commits or a stated "finished" status) and the **owner current** (ByteNet moved owners; Knit, Roact, TestEZ, ProfileService are archived or replaced).
- [ ] **Engine APIs current**: `task.wait` / `task.spawn` / `task.defer`, `Animator:LoadAnimation`, `UIStroke`/`UICorner`, `TextChatService`, new constraint movers. Check against the Creator Hub engine reference, not memory.
- [ ] **Server authority kept**: any networking library is transport only; ownership, cooldown and price checks stay on the server ([[Client-Server Architecture and Remote Security]]).
- [ ] **Licence and credit conditions followed** (TopbarPlus attribution; MPL-2.0 for tools like Moonwave if you modify them; no GPL or unlicensed free-model code).
- [ ] **Strict types and lint pass** (`--!strict`, luau-lsp, selene, StyLua) on anything copied.
- [ ] **Measured in a live server**: network bandwidth (Zap/Blink), memory, and DataStore budgets under a realistic player count ([[DataStores, Session Locking and ProfileStore]]).

What great looks like: a Rojo project where every package in `wally.toml` is active and credited, no archived framework appears, every remote validates on the server, data saves through one session-locked store with a version field, and the UI matches a named style reference ([[Sleek Game and Roblox UI References]]).

## More references (added 2026-12-01)

Checked 2026-12-01 via repo pages, commits feeds and `LICENSE` files.

| Repo | Best for | Licence | Last commit |
|---|---|---|---|
| `nezuo/lapis` | A DataStore library with session locking, migrations and validation — an alternative to ProfileStore | MIT | 2025-02-12 (quiet; read issues before adopting) |
| `MaximumADHD/Roblox-Client-Tracker` | Automatic dumps of the Roblox API (classes, members, deprecations) per client version — the fastest way to see what changed or was deprecated | No `LICENSE` file found (read only) | 2026-12-01 |
| `evaera/moonwave` | Documentation generator for Luau libraries from doc comments (used by many Roblox libraries) | MPL-2.0 | 2026-06-02 |

- **lapis:** read it next to ProfileStore to compare designs: both lock sessions; lapis adds explicit migrations and a validation hook per save. Pick one per game; never mix two session-lock schemes on one key.
- **Roblox-Client-Tracker:** when an AI suggests an API, search the tracker's API dump for its current status (deprecated members are flagged). Read-only reference — it mirrors Roblox data.
- **Moonwave:** if you publish a Wally package, Moonwave doc comments give it a docs site like the libraries in this note have.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| `wait()`, `spawn()`, `delay()` from old scripts | `task.wait()`, `task.spawn()`, `task.delay()` |
| `Humanoid:LoadAnimation()` | `Animator:LoadAnimation()` on the Humanoid's `Animator` |
| Knit + Roact + ProfileService + TestEZ "starter stack" from 2021–2023 tutorials | RbxUtil (or own loader), React-Lua/Fusion/Vide, ProfileStore or lapis, Jest Lua |
| Trusting client-sent prices, damage or positions because a networking library typed them | Re-validate on the server every time |
| Legacy body movers (`BodyVelocity`, `BodyGyro`) | `LinearVelocity`, `AlignOrientation` and other constraint movers |
| Legacy chat (`Chat` service, `Players.Chatted` hacks) | `TextChatService` |
| Pasting free-model scripts with no licence | Rewrite; check for backdoors (`require(id)`, `getfenv`, obfuscated strings) |
| Assuming a quiet repo is abandoned (React-Lua, Jest Lua, lapis) | Check issues and whether it still works on current Studio; "finished" is not "broken" |

## Second worked example: a small round-based obby with a Discord announcement bot

**Task:** a timed obby with rounds, a global leaderboard, a cosmetic shop, and a Discord bot that posts "new record" messages.

1. **Toolchain:** Rokit + Rojo + Wally + StyLua + selene ([[Template - Roblox Rojo Project]]).
2. **Data:** ProfileStore or lapis for player data (one only); OrderedDataStore for the global best-times board, written only by the server after it validates the run time against server-side timestamps.
3. **Networking:** plain RemoteEvents (rounds are low-traffic); server checks checkpoint order and minimum plausible times to stop teleport exploits ([[Combat, Hitboxes and Server Authority]] for the authority mindset).
4. **UI:** Vide or Fusion for the round timer and shop; TopbarPlus for the top-bar buttons (keep its credit); style after [[Sleek Game and Roblox UI References]].
5. **Discord bridge:** the game server sends a record event to the developer's own backend with `HttpService:PostAsync` (never a Discord webhook URL embedded where clients could see it, and never a bot token in the place); the backend validates and the bot posts it ([[Discord Bots Build Guide]], [[Reference Repos - Backends and APIs]]).
6. **Quality bar:** API names checked against Roblox-Client-Tracker dumps, Lune tests for timing maths, credits ModuleScript with all MIT/Apache notices.

## Pitfalls

- **Following a 2023 tutorial** that uses Knit + Roact + ProfileService + TestEZ → every one of those is archived or replaced. Use RbxUtil Loader (or your own), React-Lua/Fusion/Vide, ProfileStore, Jest Lua.
- **Assuming "Roblox-maintained" means "active on GitHub"** → React-Lua and Jest Lua public repos have been quiet since December 2024. Fine to use; don't wait for new features.
- **Mixing Fusion 0.2 and 0.3 code** → pick 0.3 docs only.
- **Using Zap/Blink for everything** → adds a build step. Only worth it when bandwidth matters; RemoteEvents with validation are fine for small games.
- **Trusting generated network validation as security** → type checks are not permission checks; always re-check ownership, cooldowns and prices on the server.
- **Pasting GPL code (UI Labs) or unlicensed free-model code into a game** → licence problem. Rewrite.
- **Forgetting TopbarPlus's credit condition** → keep the attribution.
- **Copying Nevermore wholesale** → huge dependency surface, unfamiliar Rx style; adopt single packages.
- **Using `ffrostflame` URLs** → ByteNet moved to `ffrostfall`; redirects work today but may not forever.

## FAQ

**Is Knit still OK for a new game?**
It works but was archived on 2024-07-31, so it gets no fixes. Use plain modules with a small service loader, or Nevermore's `servicebag`.

**ProfileStore or raw DataStoreService?**
ProfileStore for player data. It handles session locking and auto-save, which is where most data-loss bugs come from. Use raw DataStores only for simple global data.

**Do I need Zap or Blink, or are RemoteEvents enough?**
RemoteEvents are enough for rare events. Use Zap or Blink when something fires many times a second or carries a lot of data, because buffer serialisation cuts bandwidth.

**Fusion, Vide or React-Lua?**
Vide or Fusion for a solo strict-Luau project; React-Lua if you already think in React or use roblox-ts. Plain Instances are fine for simple menus.

**Does using Rojo or Wally put a licence on my game?**
No. Using a tool does not license your game. Only code you copy or bundle carries its licence.

**Can I use Roblox's template places in a game I sell items in?**
They are uncopylocked places on the Creator Hub with no separate licence stated. Treat them as learning material and check the Creator Hub terms before shipping their assets.

**How do I check a Roblox library is still maintained?**
Look at its last commit, last release and whether the README points to a successor. Several popular ones moved or were archived in 2023–2025.

**Wally or pesde?**
Wally is the established default. pesde is the newer option; this note covers both. Pick one per project.

## Unverified / changes fast

- Activity dates are last default-branch commits seen on 2026-11-28 (additions: 2026-12-01); they change weekly.
- `MaximumADHD/Roblox-Client-Tracker` had no `LICENSE`, `LICENSE.md` or `LICENSE.txt` at the repo root on 2026-12-01; treat as read only.
- lapis's last commit (2025-02-12) may mean "finished" or "paused" — not confirmed.
- Zap docs URL (`zap.redblox.dev`) and Blink docs location — check each README.
- Whether `wally-package-types` is still needed with current luau-lsp.
- How much of the ecosystem publishes to pesde vs Wally in 2026.
- Whether Roblox's internal React-Lua and Jest Lua are ahead of the public `jsdotlua` repos.
- jecs and Charm minor API changes between versions.
- The Creator Hub template list (23 on 2026-11-28) and whether any template has added an explicit licence.
- ProfileStore: no commits since 2025-07-31; assumed stable, check the DevForum thread for any successor.

## Sources

Checked 2026-11-28 by loading each GitHub repo page (licence detection, archive banner) and its commits feed (latest commit date), plus licence files where GitHub showed "Other":
- https://github.com/rojo-rbx/rojo — MPL-2.0, active.
- https://github.com/rojo-rbx/rokit — MIT, active.
- https://github.com/UpliftGames/wally — MPL-2.0, active.
- https://github.com/pesde-pkg/pesde — MIT, active.
- https://github.com/JohnnyMorganz/luau-lsp — MIT, active.
- https://github.com/JohnnyMorganz/StyLua — MPL-2.0. https://github.com/Kampfkarren/selene — MPL-2.0.
- https://github.com/lune-org/lune — MPL-2.0.
- https://github.com/luau-lang/luau — `LICENSE.txt` MIT (Roblox + Lua.org).
- https://github.com/roblox-ts/roblox-ts — MIT.
- https://github.com/Roblox/creator-docs — `LICENSE` CC-BY-4.0, `LICENSE-CODE` MIT.
- https://github.com/MadStudioRoblox/ProfileStore — Apache-2.0; README describes session locking and anti-duping.
- https://github.com/Quenty/NevermoreEngine — MIT; `src/` folder list checked for maid, servicebag, binder, rx, brio, blend, datastore and others.
- https://github.com/red-blox/zap — MIT, active. https://github.com/red-blox/Red — archived 2025-12-23.
- https://github.com/1Axen/blink — MIT. https://github.com/ffrostfall/ByteNet — MIT (redirect from ffrostflame).
- https://github.com/Sleitnick/RbxUtil — MIT, active. https://github.com/Sleitnick/Knit — archived 2024-07-31.
- https://github.com/evaera/roblox-lua-promise — MIT, last commit 2023-10-16.
- https://github.com/jsdotlua/react-lua — MIT, React 17 translation. https://github.com/Roblox/roact — archived 2023-12-13.
- https://github.com/dphfox/Fusion — MIT. https://github.com/centau/vide — MIT. https://github.com/littensy/charm — MIT.
- https://github.com/SirMallard/Iris — MIT, active.
- https://github.com/PepeElToro41/ui-labs — GPL-3.0.
- https://github.com/1ForeverHD/TopbarPlus — custom credit licence (read `LICENSE`).
- https://github.com/Ukendio/jecs — MIT. https://github.com/osyrisrblx/t — MIT.
- https://github.com/jsdotlua/jest-lua — MIT. https://github.com/Roblox/testez — archived 2024-09-14.
- https://github.com/evaera/Cmdr — MIT, active.
- https://create.roblox.com/docs/resources/templates — 23 uncopylocked templates, no licence text stated.
- https://github.com/thegamerbay/simple-roblox-game, https://github.com/littensy/slither, https://github.com/MayGo/maze-world — all MIT.
- https://create.roblox.com/docs/projects/rojo — Roblox describes Rojo as a community tool.

Added 2026-12-01: repo pages, commits feeds and `LICENSE` files for nezuo/lapis (MIT), MaximumADHD/Roblox-Client-Tracker (no licence file found), evaera/moonwave (MPL-2.0).

## Related

- [[Frameworks and Libraries]] — how to use the libraries listed here, with code
- [[Remotes and Networking Patterns]] · [[Client-Server Architecture and Remote Security]]
- [[DataStores, Session Locking and ProfileStore]]
- [[UI Development]] · [[Roblox UI References]]
- [[Studio Workflow, Tooling and Testing]] · [[Template - Roblox Rojo Project]]
- [[Luau Strict Typing and the New Type Solver]] · [[Luau Language Essentials]]
- [[Cookbook - Luau and Roblox Recipes]] · [[Errors and Fixes - Roblox and Luau]]
- [[Admin, Moderation and Reporting Tools]] · [[Combat, Hitboxes and Server Authority]]
- [[Learning Resources]] · [[Roblox Development MOC]]
- [[Reference Repos - Godot, Unity and Indie Games]] · [[Reference Repos - Mobile Apps]]
- [[Dependency and Supply-Chain Hygiene]] · [[Free Game Assets & Licences]]
- [[Sleek Game and Roblox UI References]] · [[Discord Bots Build Guide]] · [[Reference Repos - Backends and APIs]]
