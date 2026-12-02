---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, javascript, node, bun, deno]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Which JavaScript runtime to use for each job in 2026 (Node 24/26 LTS, Bun 1.4, Deno 2.9), how to install and pin versions on Windows, TypeScript support, test runners, single-executable builds and Windows gotchas."
use-when: ["choosing a runtime for a CLI, Discord bot, small server or build script", "installing and pinning Node versions on Windows", "running TypeScript files directly without a build step", "building a single-file executable from JavaScript or TypeScript", "deciding between node:test, bun test, deno test and Vitest"]
stack: [javascript, typescript, node, bun, deno]
level: intermediate
verified: 2026-11-28
---

# JavaScript Runtimes - Node, Bun and Deno

The language is the same (see [[TypeScript Essentials for Apps]]). The runtime decides how you install packages, run TypeScript, test, and ship. This note picks one per job for the common app-maker mix: browser extensions, Tauri/Electron UIs, Discord bots, CLIs and small APIs, with Windows specifics called out.

> [!summary] TL;DR
> - **Default: Node.js LTS** (24 now, 26 once it's LTS from October 2026). Everything supports it: Electron, Vite, typescript-eslint, Discord libraries, hosting platforms.
> - Node runs **erasable TypeScript directly** (type stripping on by default since v22.18/v23.6, stable since v24.12/v25.2). No `tsx` or build step for scripts, as long as you avoid enums and namespaces.
> - **Bun** (1.4.x, now part of Anthropic per its release notes) is the fast all-in-one: runtime, package manager, test runner, bundler and `bun build --compile` single-file exes. Good for scripts, CLIs and bots where its Node compatibility is enough.
> - **Deno** (2.9) is the secure-by-default option with permissions, built-in formatter/linter/test and `deno compile`. Its team announced joining Cloudflare on 2026-10-09 (**unverified**, secondary source), so check its direction before betting a product on it.
> - Pin the version per repo (`.node-version` / `engines`, `packageManager`) and use a version manager (fnm or Volta) on Windows.
> - **Checked locally 2026-11-28:** Node **26.13.1** reports `process.release.lts` = `"Lithium"`, so 26 is now the Active LTS. It ships npm 11.20.0, **no `corepack` command**, and has a one-step `node --build-sea sea-config.json` single-exe build (about 96 MB for a tiny script).

## Use this note when

- You're starting a JS/TS project that runs outside the browser.
- You need to choose between Node, Bun and Deno, or a version manager.
- You want one `.exe` from a JS/TS tool.

Read instead: TS language and tsconfig → [[TypeScript Essentials for Apps]]; HTTP API frameworks → [[Node and TypeScript APIs with Hono and Fastify]]; Discord bots → [[Discord Bots Build Guide]]; CLIs in general → [[CLI Tools Build Guide]]; package managers → [[Package Managers and Build Tools]].

## Where each runtime stands (checked 2026-11)

| Runtime | Version facts | Source quality |
|---|---|---|
| **Node.js** | **26.0.0 released 2026-05-05**, enters LTS **October 2026** (one article says 2026-10-28, **unverified**), maintenance from October 2027, end of life **April 2029**. 24 is the previous LTS. From **Node 27**, one major release per year (April) and **every release becomes LTS** (no more odd/even split) | Official release post and schedule announcement |
| **Bun** | **1.4.4 on 2026-10-22** per a secondary source; the Bun release page reportedly says Bun is now part of Anthropic | Partially **unverified** |
| **Deno** | **2.9 on 2026-06-25** ("deno desktop", lockfile installs) and the team joining Cloudflare on 2026-10-09 | Secondary source, **unverified** |
| **Node.js (update 2026-11-28)** | 26.x moved to **Active LTS** on 2026-10-28 with codename **Lithium** (26.13.0). Confirmed locally: `node -p process.release.lts` on 26.13.1 prints `Lithium`. Support runs to **2029-04-30** | Local check + secondary reports |
| **Bun (update 2026-11-28)** | **1.4.0 shipped 2026-08-20**: the first release with the core rewritten from Zig to **Rust**, 15 more built-in modules so it needs no external dependencies, and about 1,500 more passing Node test-suite files. Point releases followed (1.4.1 on 2026-09-04, at least to 1.4.3/1.4.4). 1.4 tightened TOML parsing and TLS verification, so some 1.3 setups now error | Official blog https://bun.com/blog/bun-v1.4 plus secondary reports |
| **Deno (update 2026-11-28)** | 2.9's headline is **`deno desktop`** (build native desktop apps from the web stack, still **experimental**). `deno install` now reads **npm, pnpm, Yarn and Bun lockfiles** directly. Deno's own figures: cold start 17.3 ms vs 34.2 ms on 2.8 | Official blog https://deno.com/blog/v2.9. The Cloudflare news is still one secondary source (**unverified**) |

## Decision guide

| Job | Pick | Why |
|---|---|---|
| Electron app | **Node** (bundled with Electron) | Electron ships its own Node; you don't choose |
| Tauri / Vite frontend tooling | **Node** (or Bun as package manager) | Vite, Tauri CLI and ESLint are tested on Node first |
| Release/build scripts in TS | **Node** with type stripping, or Bun | Zero build step; Node is already on the CI runner |
| Discord bot | Node LTS (safest) or Bun | discord.js targets Node; Bun usually works but test voice/native deps |
| Small API / licence server | Node + Hono/Fastify, or Bun + Hono | See [[Node and TypeScript APIs with Hono and Fastify]] |
| CLI distributed as one exe | **Bun** (`bun build --compile`) or **Deno** (`deno compile`) | Simplest single-file builds. Node SEA works but is fiddlier |
| Running untrusted or third-party scripts | **Deno** | Permissions (`--allow-read=./data`) limit what the script can touch |
| Serverless/edge (Cloudflare Workers etc.) | Platform runtime + Hono | Web-standard APIs, not Node-specific |
| Anything you'll hand to others to maintain | Node | Most documentation, most answers |

## Install and pin versions on Windows

Not run — check before use.

```powershell
# Version manager (pick one). fnm is fast and reads .node-version / .nvmrc
winget install --id Schniz.fnm                      # IDs from memory, confirm with winget search
fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression   # add to $PROFILE
fnm install 24; fnm default 24
fnm install 26

# Or Volta (pins per project in package.json "volta" field)
winget install --id Volta.Volta

# Bun and Deno
winget install --id Oven-sh.Bun
winget install --id DenoLand.Deno
bun --version; deno --version; node --version
```

| Tool | Pins via | Notes |
|---|---|---|
| **fnm** | `.node-version`, `.nvmrc` | Fast, cross-platform; needs the `$PROFILE` line |
| **Volta** | `package.json` `"volta": { "node": "24.x" }` | Also pins npm/pnpm/yarn per project |
| nvm-windows | manual `nvm use` | Separate project from Unix nvm; switches a global symlink |
| Corepack / `packageManager` field | `"packageManager": "pnpm@11.x.y"` | Corepack status changed in recent Node releases; pnpm can manage itself (**unverified** details) |
| Update 2026-11-28 | `"packageManager": "pnpm@12.23.0"` | Node 26.13.1 on this machine has **no `corepack` command** (confirmed by running it). Install pnpm with `npm i -g pnpm@12` or `winget install pnpm.pnpm` (ID **unverified**), or `npm i -g corepack` if you still want Corepack |

Always add `"engines": { "node": ">=24" }` to `package.json` so mismatches are obvious.

## Package managers per runtime

| Runtime | Default | Lockfile | Notes |
|---|---|---|---|
| Node | npm (bundled); **pnpm 11** recommended | `package-lock.json` / `pnpm-lock.yaml` | pnpm 11 needs Node 22+, blocks packages published less than 1 day ago by default. **pnpm 12** is now npm `latest` (12.23.0 on 2026-11-28) and needs `allowBuilds` for packages with install scripts; see [[Package Managers and Build Tools]] |
| Bun | `bun install` | `bun.lock` (text) | Very fast; reads `package.json`; can be used as the installer for Node projects |
| Deno | `deno add npm:zod` / `jsr:@std/path` | `deno.lock` | `npm:` specifiers and JSR registry; can also use `package.json` + `node_modules`. From 2.9, `deno install` reads an existing `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock` or `bun.lock` |

## TypeScript support

| Runtime | How TS runs | Limits |
|---|---|---|
| Node | Built-in **type stripping**: `node app.ts`. Default since v23.6.0 / v22.18.0, stable since v25.2.0 / v24.12.0. Disable with `--no-strip-types` | Only **erasable** syntax: no `enum`, no namespaces with runtime code, no parameter properties, no `import x = require()` aliases. No type checking (run `tsc --noEmit` separately). `--experimental-transform-types` was removed in v26 per a nightly changelog (**unverified**) |
| Bun | Transpiles TS and JSX natively | No type checking |
| Deno | Native TS, and `deno check` type-checks | Uses its own bundled TS version |

For Node, use TypeScript 5.8+ settings `erasableSyntaxOnly: true` and `verbatimModuleSyntax: true` so the compiler warns about anything Node can't strip. Write `import { x } from "./util.ts"` with the extension (and `rewriteRelativeImportExtensions` if you also compile).

Not run — check before use.

```ts
// scripts/hash-release.ts   →   node scripts/hash-release.ts artifacts/1.4.0
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const dir = process.argv[2] ?? "artifacts";
const lines: string[] = [];
for (const name of await readdir(dir)) {
  if (name === "SHA256SUMS.txt") continue;
  const hash = createHash("sha256").update(await readFile(join(dir, name))).digest("hex");
  lines.push(`${hash}  ${name}`);
}
await writeFile(join(dir, "SHA256SUMS.txt"), lines.join("\n") + "\n");
console.log(`hashed ${lines.length} files`);
```

## Test runners

| Runner | Command | Use when |
|---|---|---|
| **Vitest** | `vitest run` | Vite projects, frontends, extensions; best ecosystem |
| **node:test** | `node --test` (finds `*.test.ts` with type stripping) | Zero-dependency CLIs and scripts |
| **bun test** | `bun test` | Bun projects; Jest-compatible API, very fast |
| **deno test** | `deno test --allow-read` | Deno projects; permissions apply in tests too |

Not run — check before use.

```ts
// src/version.test.ts   →   node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import { bump } from "./version.ts";

test("bumps patch", () => {
  assert.equal(bump("1.4.0", "patch"), "1.4.1");
});
```

## Single-executable builds

| Runtime | Command | Output | Notes |
|---|---|---|---|
| **Bun** | `bun build ./src/cli.ts --compile --outfile img-resize.exe` | One exe with the Bun runtime embedded | Cross-compile with `--target=bun-windows-x64` (flag from memory). Tens of MB |
| **Deno** | `deno compile --allow-read --allow-net --output img-resize.exe src/cli.ts` | One exe; permissions baked in at compile time | `--target x86_64-pc-windows-msvc` for cross builds |
| **Node SEA** | Bundle to one JS file, write `sea-config.json`, generate the blob, inject it into a copy of `node.exe` with `postject` | One exe | Most steps; newer Node versions add a simpler `--build-sea` style flow (**unverified**) |
| **Node SEA, one step (Node 26)** | `node --build-sea sea-config.json` with `"main"` and `"output"` in the config | One exe | Confirmed 2026-11-28 on Node 26.13.1: it copies the running `node.exe`, injects the blob and writes the exe in one command, no `postject`. Output was 95.6 MB. `main` must be one CommonJS file, so bundle first (esbuild/Rolldown) if you have imports. See the worked example |

All three produce large unsigned exes that antivirus may flag. **Sign them** ([[Code Signing and SmartScreen]]) and see [[Antivirus False Positives]]. If start-up time and size matter, a Go, Rust or C# native AOT CLI is smaller ([[Go for Tools and CLIs]], [[Rust for App Developers]]).

## Deno permissions in one table

| Flag | Allows |
|---|---|
| `--allow-read=./data` | Read only that folder |
| `--allow-write=./out` | Write only that folder |
| `--allow-net=api.github.com` | Network to that host only |
| `--allow-env=GITHUB_TOKEN` | Read only that env var |
| `--allow-run=git` | Spawn only `git` |
| `-A` / `--allow-all` | Everything (avoid outside quick experiments) |

Node also has a **permission model** (`node --permission --allow-fs-read=./data app.js`), stable in recent versions (exact flag names and status **unverified**). It's a safety net, not a sandbox for hostile code.

Update 2026-11-28: `node --help` on 26.13.1 lists `--permission`, `--permission-audit` (log violations without blocking, useful to discover what a script touches), `--allow-fs-read=...`, `--allow-fs-write=...`, `--allow-child-process`, `--allow-worker`, `--allow-wasi`, `--allow-addons`, `--allow-ffi`, `--allow-fs-vfs`, `--allow-inspector`, `--allow-openssl-store` and `--allow-net`. A good first run for a third-party build script:

Not run — check before use.

```powershell
node --permission-audit scripts/gen-icons.ts     # see what it reads/writes
node --permission --allow-fs-read=./assets --allow-fs-write=./dist scripts/gen-icons.ts
```

Node 26's `--allow-net` is all-or-nothing in the help text (no host list like Deno's `--allow-net=api.github.com`; per-host support **unverified**). Use Deno when you need a per-host network limit.

## Windows gotchas

| Gotcha | Fix |
|---|---|
| `npm` scripts use `cmd.exe` by default | Keep scripts cross-platform (`rimraf`, `cross-env`), or set `script-shell` to pwsh deliberately |
| `rm -rf` in scripts | Use `node -e "fs.rmSync('dist',{recursive:true,force:true})"` or a package |
| Native addons (`node-gyp`) fail to build | Install the VS C++ workload and Python; prefer packages with prebuilt binaries |
| Long `node_modules` paths | pnpm's layout is shorter; enable long paths only if you choose to (system setting) |
| Line endings in shell scripts | `.gitattributes` with `*.sh text eol=lf` (see [[Git and GitHub Workflow for a Solo Dev]]) |
| Path separators | Use `node:path` `join`, never string concatenation with `/` or `\` |
| `process.env.HOME` empty | Use `os.homedir()`; app data via `process.env.LOCALAPPDATA` |
| Bun on Windows rough edges | Test the exact feature (child processes, file watching) before committing |
| `'corepack' is not recognized` after upgrading to Node 26 | Corepack isn't bundled any more. `npm i -g pnpm@12` (or `npm i -g corepack`) |
| `ERR_UNKNOWN_FILE_EXTENSION ".ts"` | You're on an old Node (< 22.18) or passed `--no-strip-types`. Upgrade to 24/26 LTS |
| `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` | The file uses an enum, namespace or parameter property. Rewrite as a union / plain field (see [[TypeScript Essentials for Apps]]) |
| `ERR_ACCESS_DENIED` | You ran with `--permission` and the script touched something not allowed. Re-run with `--permission-audit` to see what |
| SEA exe throws `Cannot find module` | SEA `main` is a single CommonJS file; `require` of other local files fails. Bundle to one file first |
| Corporate/antivirus slowing installs | Exclude caches only if you decide to; try pnpm's store or Bun's cache |

## Performance notes

- Start-up: Bun is fastest to start, then Deno, then Node (general observation, not measured here). Node's start-up improves with `node --snapshot-blob` and compile cache (`module.enableCompileCache()`, from memory).
- Install speed: Bun ≥ pnpm > npm in most reports. pnpm also saves disk.
- Long-running servers: all three are fine for a licence/update server. Database and network dominate.
- Use `--watch` for dev loops: `node --watch app.ts`, `bun --watch`, `deno run --watch`.

## Quick reference

| Task | Node | Bun | Deno |
|---|---|---|---|
| Run TS | `node app.ts` | `bun app.ts` | `deno run app.ts` |
| Install deps | `pnpm install` | `bun install` | `deno install` |
| Add dep | `pnpm add zod` | `bun add zod` | `deno add npm:zod` |
| Run script from package.json | `pnpm run build` | `bun run build` | `deno task build` |
| One-shot tool | `pnpm dlx x` / `npx x` | `bunx x` | `deno run -A npm:x` |
| Test | `node --test` / `vitest` | `bun test` | `deno test` |
| Format / lint | Prettier/Biome, ESLint | (use Biome) | `deno fmt`, `deno lint` |
| Single exe | Node SEA | `bun build --compile` | `deno compile` |
| Watch | `node --watch` | `bun --watch` | `deno run --watch` |

## Checklist

- [ ] Runtime version pinned (`.node-version` or Volta) and `engines` set.
- [ ] `packageManager` field set; lockfile committed; CI uses frozen installs.
- [ ] TS run directly uses only erasable syntax; `tsc --noEmit` in CI.
- [ ] Single-file exes signed before release.
- [ ] Deno scripts run with the narrowest permissions.

## Worked example

**Goal:** ship a tiny `hashsum.exe` with every release of a Windows desktop app (say, a screenshot tool), so support can ask a user "run this and paste the output" to check their install isn't corrupted or tampered with. It must run on a PC with no Node installed. We build it three ways and pick by size and effort.

### Step 1: the script (plain CommonJS so Node SEA can embed it)

Ran with Node 26.13.1 (`node --build-sea`) on Windows 11 on 2026-11-28.

```js
// hashsum.js
const { createHash } = require("node:crypto");
const { readdirSync, readFileSync, statSync } = require("node:fs");
const { join } = require("node:path");
const dir = process.argv[2] ?? ".";
let n = 0;
for (const name of readdirSync(dir)) {
  const p = join(dir, name);
  if (!statSync(p).isFile()) continue;
  console.log(createHash("sha256").update(readFileSync(p)).digest("hex") + "  " + name);
  n++;
}
console.error(`hashed ${n} files`);
```

### Step 2: build the exe with Node 26's one-step SEA

Ran with Node 26.13.1 on 2026-11-28 with earlier example names; only names changed since, so re-run before use.

```json
{ "main": "hashsum.js", "output": "hashsum.exe", "disableExperimentalSEAWarning": true }
```

```powershell
node --build-sea sea-config.json
# Generated single executable C:\Program Files\nodejs\node.exe + sea-config.json -> hashsum.exe
.\hashsum.exe "C:\Program Files\ScreenSnip"
```

Result: a working 95.6 MB exe. It prints `sha256  filename` lines (the same format as `sha256sum`, so you can diff against the `SHA256SUMS.txt` your release script writes) and `hashed N files` on stderr.

### Step 3: the alternatives

Not run — check before use (Bun and Deno weren't installed on this machine).

```powershell
bun build ./hashsum.js --compile --outfile hashsum-bun.exe
deno compile --allow-read --output hashsum-deno.exe hashsum.js
```

| Build | Steps | Size | Notes |
|---|---|---|---|
| Node 26 `--build-sea` | 1 command | 95.6 MB (measured) | Exact same runtime as your CI; CommonJS single file only |
| Bun `--compile` | 1 command | tens of MB (not measured) | Bundles imports for you; Bun 1.4 runtime |
| Deno `compile` | 1 command | tens of MB (not measured) | Read-only permission baked in, which suits a checker |
| C# native AOT or Go | project + build | a few MB | Best if size matters; see [[Native Interop - P-Invoke, C++ and Native AOT]] and [[Go for Tools and CLIs]] |

### Step 4: sign and ship

Sign the exe with the same certificate as the app (`signtool sign /fd SHA256 /tr <timestamp-url> /td SHA256 hashsum.exe`), otherwise SmartScreen and antivirus will flag a 96 MB unsigned binary. See [[Code Signing and SmartScreen]] and [[Antivirus False Positives]]. Note the injected exe's hash differs from `node.exe`, so publish its own hash in the release notes.

**Verdict for this job:** Node SEA is fine for an internal support tool. For something users download separately, a 3–5 MB C# AOT or Go binary is kinder.

## What great looks like

A JS/TS project outside the browser is "done right" when an AI (or a reviewer) can tick every line below without running anything special.

- [ ] **One runtime, one package manager, one lockfile.** `engines.node`, `packageManager` and `.node-version` agree; there is exactly one of `package-lock.json`, `pnpm-lock.yaml`, `bun.lock`, `deno.lock`.
- [ ] **ESM everywhere.** `"type": "module"` in `package.json`, `node:` prefixes on built-ins (`node:fs/promises`, not `fs`), relative imports with the real extension (`./db.ts`).
- [ ] **Config from the environment, validated at start-up.** `node --env-file=.env` (or `process.loadEnvFile()`) in development, real environment variables in production, and a schema check (Zod/Valibot) that fails fast with a readable message. No secrets in the repo; `.env` is in `.gitignore`, `.env.example` is committed.
- [ ] **Graceful shutdown.** `SIGINT`/`SIGTERM` close servers, database pools and bot gateways, then exit with a code. Unhandled rejections are logged and crash the process (the Node default since v15) rather than being swallowed.
- [ ] **Type checking in CI** (`tsc --noEmit`, or `deno check`), even though the runtime strips types.
- [ ] **Tests run with the runtime's own runner or Vitest**, and one test exercises the real entry point (spawn the CLI, hit the server's `/health`).
- [ ] **Structured logs** (`pino` on Node, or `console` with JSON lines for small tools), never `console.log` of whole request objects containing tokens.
- [ ] **Release artefacts signed and hashed** when anything is shipped as an exe.

## Idiomatic vs AI-typical runtime code

AI assistants trained on ten years of Node answers drift towards 2016-era patterns. The right column is what current Node 24/26 code looks like.

| AI-typical (outdated) | Idiomatic in 2026 | Why |
|---|---|---|
| `const fs = require('fs')` in a new project | `import { readFile } from "node:fs/promises"` | ESM is the default for new code; `node:` makes built-ins unambiguous |
| `require('dotenv').config()` | `node --env-file=.env app.ts` or `process.loadEnvFile()` | Built into Node since 20.6 / 21.7; one less dependency |
| `npm i -D ts-node typescript` then `ts-node app.ts` | `node app.ts` (type stripping) + `tsc --noEmit` in CI | Node runs erasable TS directly |
| `axios` / `node-fetch` for simple HTTP | global `fetch` with `AbortSignal.timeout(10_000)` | `fetch` is built in and stable |
| `fs.readFileSync` inside request handlers | `await readFile(...)` | Sync I/O blocks every other request |
| Callback APIs wrapped in `new Promise` by hand | `node:fs/promises`, `node:timers/promises`, `util.promisify` | Promise versions already exist |
| `nodemon app.js` | `node --watch app.ts` | Built-in watch mode |
| `jest` + `ts-jest` + babel config for a CLI | `node --test` or Vitest | Zero config; TS works out of the box |
| `process.on('uncaughtException', () => {})` to "keep it alive" | Log, then exit non-zero and let the supervisor (systemd, Docker, pm2, the host) restart | A swallowed exception leaves the process in an unknown state |
| `__dirname` in ESM via a `fileURLToPath` dance | `import.meta.dirname` / `import.meta.filename` | Available since Node 20.11 |
| `uuid` package | `crypto.randomUUID()` | Built in |
| `chalk` for one coloured word | `util.styleText("red", "error")` | Built in since Node 20.12 / 21.7 (**unverified** exact version) |

Not run — check before use.

```ts
// src/config.ts — idiomatic Node 26 config loading
import { z } from "zod";

const Env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.string().url(),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof Env>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Env {
  const parsed = Env.safeParse(env);
  if (!parsed.success) {
    // Print which keys are wrong, never their values (they may be secrets)
    const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    console.error(`Invalid configuration: ${keys}`);
    process.exit(1);
  }
  return parsed.data;
}
```

## Common AI mistakes with runtimes

| Mistake | How to spot it | Fix |
|---|---|---|
| Mixing CJS and ESM (`require` in a `"type": "module"` package) | `ReferenceError: require is not defined in ES module scope` | Use `import`; for JSON use `import data from "./x.json" with { type: "json" }` |
| Importing `./util` without an extension under Node ESM | `ERR_MODULE_NOT_FOUND` | Write `./util.ts` (type stripping) or `./util.js` (compiled output) |
| Writing an `enum` in a file Node runs directly | `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` | String-literal union + `as const` object |
| Suggesting Bun-only APIs (`Bun.serve`, `Bun.file`) in a Node project | Runtime `ReferenceError: Bun is not defined` | Stick to `node:` or web-standard APIs unless the repo is Bun-first |
| Adding Corepack steps to CI on Node 26 | `corepack: command not found` | `pnpm/action-setup` or `npm i -g pnpm@12` |
| Recommending Node 25 / odd lines | Short support window | 24 or 26 LTS |
| Using `deno run -A` "to make it work" | Permissions disappear | Run once without flags, add only the prompts Deno asks for |
| Long-running bot with no shutdown handler | Duplicate bots after redeploy, half-written files | Add the `SIGTERM` handler shown below |

## Second worked example - a Discord bot process that behaves in production

**Goal:** a Discord bot written in TypeScript that runs with plain `node` (no build step), loads config safely, shuts down cleanly when the host sends `SIGTERM` (Docker, systemd, Railway, Fly.io all do this on redeploy) and exposes a health endpoint the host can probe. The Discord parts are kept minimal; see [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] for commands and features and [[Discord Bot Architecture and Scaling]] for sharding.

Not run — check before use.

```jsonc
// package.json
{
  "name": "community-bot",
  "type": "module",
  "private": true,
  "engines": { "node": ">=24.12" },
  "packageManager": "pnpm@12.23.0",
  "scripts": {
    "dev": "node --watch --env-file=.env src/main.ts",
    "start": "node src/main.ts",
    "typecheck": "tsc --noEmit",
    "test": "node --test"
  },
  "dependencies": { "discord.js": "^14", "pino": "^10", "zod": "^4" },
  "devDependencies": { "typescript": "^7", "@types/node": "^26" }
}
```

Version ranges above are from memory (pino and zod majors, `@types/node` 26) — check `npm view <pkg> version` before copying.

```ts
// src/main.ts
import { createServer } from "node:http";
import { Client, Events, GatewayIntentBits } from "discord.js";
import pino from "pino";
import { loadConfig } from "./config.ts";

const cfg = loadConfig();
const log = pino({ level: cfg.LOG_LEVEL });

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
let ready = false;

client.once(Events.ClientReady, (c) => {
  ready = true;
  log.info({ user: c.user.tag, guilds: c.guilds.cache.size }, "bot ready");
});

client.on(Events.InteractionCreate, async (i) => {
  if (!i.isChatInputCommand()) return;
  try {
    if (i.commandName === "ping") await i.reply({ content: `pong (${client.ws.ping} ms)`, ephemeral: true });
  } catch (err) {
    log.error({ err, command: i.commandName }, "command failed");
    if (!i.replied) await i.reply({ content: "Something went wrong.", ephemeral: true }).catch(() => {});
  }
});

// Health endpoint for the host's probe (Docker HEALTHCHECK, Fly, Railway)
const health = createServer((req, res) => {
  const ok = req.url === "/health" && ready;
  res.writeHead(ok ? 200 : 503, { "content-type": "text/plain" }).end(ok ? "ok" : "starting");
}).listen(cfg.PORT);

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  log.info({ signal }, "shutting down");
  const force = setTimeout(() => process.exit(1), 10_000).unref(); // never hang a redeploy
  await client.destroy();
  await new Promise<void>((r) => health.close(() => r()));
  clearTimeout(force);
  process.exit(0);
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", (err) => {
  log.fatal({ err }, "unhandled rejection");
  process.exit(1); // let the supervisor restart a clean process
});

await client.login(process.env.DISCORD_TOKEN);
```

Notes on the choices:

- `DISCORD_TOKEN` is read straight from the environment and never logged. Add it to the Zod schema as `z.string().min(50)` if you want a start-up check (the length is a guess — **unverified**). See [[Discord Bot Security, Permissions and Abuse Prevention]].
- Newer discord.js versions prefer `flags: MessageFlags.Ephemeral` over `ephemeral: true` (deprecation details **unverified**; check the discord.js guide for the current major).
- On Windows, `SIGTERM` is not delivered the way it is on Linux; Ctrl+C sends `SIGINT`, which the handler also covers. Production hosts are Linux containers, so test shutdown there (`docker stop` sends `SIGTERM`, then `SIGKILL` after 10 seconds by default).
- Running under Bun instead: `bun src/main.ts` works for this file in principle, but run the full test suite and a voice test before switching (see FAQ).

Dockerfile for the same bot (Not run — check before use):

```dockerfile
FROM node:26-slim
WORKDIR /app
RUN npm i -g pnpm@12
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod
COPY src ./src
USER node
ENV NODE_ENV=production PORT=3000
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://127.0.0.1:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/main.ts"]
```

`CMD` uses the exec form so `node` is PID 1's direct child and receives `SIGTERM`; the shell form (`CMD node src/main.ts`) wraps it in `/bin/sh` and the signal may never arrive.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Using an odd-numbered Node (25) in production | Use LTS lines (24, 26). From Node 27 every release becomes LTS |
| Assuming Node type stripping also type-checks | It doesn't; run `tsc --noEmit` |
| Mixing lockfiles (`package-lock.json` and `pnpm-lock.yaml`) | One package manager per repo; delete the other lockfile |
| Choosing Bun for an Electron or heavy native-addon project | Stay on Node there |
| `-A` everywhere in Deno | Defeats the point; list permissions |
| Shipping a 90 MB exe for a 200-line tool | Consider Go/Rust/C# AOT for tiny distributables |
| Relying on Corepack in CI after a Node 26 upgrade | Install pnpm explicitly in the workflow (`pnpm/action-setup` or `npm i -g pnpm@12`) |
| Upgrading Bun 1.3 → 1.4 without testing | 1.4 is a Rust rewrite with stricter TOML and TLS checks; run the full test suite first |
| `CMD node app.ts` (shell form) in Docker | Use exec form `CMD ["node", "app.ts"]` so signals reach Node |
| No timeout in `shutdown()` | A hung `close()` blocks redeploys; add a forced `process.exit(1)` after ~10 s |
| `fetch` with no timeout | Pass `signal: AbortSignal.timeout(ms)`; a stuck upstream otherwise holds the request forever |
| `.env` committed "just for dev" | Commit `.env.example` with placeholder values only |
| `import.meta.dirname` used on Node < 20.11 | Pin `engines` to the versions you test on |

## FAQ

**Which Node version should a new project target in November 2026?**
Node 26 (Active LTS "Lithium" since 2026-10-28), with `"engines": { "node": ">=24" }` if you still need to support 24. Avoid 25 and other odd lines in production.

**Do I still need `tsx` or `ts-node`?**
Not for scripts with erasable syntax: `node script.ts` works on 24/26. Keep `tsx` only if you depend on enums, decorators that emit code, or path aliases at runtime.

**Is Bun safe to use for the Discord bot?**
Usually, but discord.js and voice libraries are tested on Node first. Run the bot's tests and a real voice session on Bun before switching, and remember 1.4 is a fresh Rust rewrite. See [[Discord Bots Build Guide]].

**What happened to Corepack?**
It's no longer bundled with Node: `corepack` wasn't found on Node 26.13.1 here. Install the package manager directly and keep the `packageManager` field so tools and CI know which version to use.

**Can Deno run my existing pnpm project?**
From 2.9, `deno install` reads `pnpm-lock.yaml` (and npm, Yarn and Bun lockfiles), so many projects install as-is. Test `deno task` with your scripts; Node-specific native addons may still fail.

**What's the smallest way to ship a JS tool as one exe?**
All three runtimes embed a whole runtime, so expect tens of MB (Node SEA measured 95.6 MB). If size matters, write that tool in Go, Rust or C# native AOT instead.

**Does the Node permission model make it safe to run untrusted npm scripts?**
No. It limits file, child-process and worker access for code that cooperates, but it is not a security sandbox. Use a container or a VM for hostile code ([[Docker and Dev Containers for Local Development]]).

**Should a licence server run on Bun for speed?**
Speed rarely matters there; the database dominates. Pick Node LTS for the widest hosting support unless you already know Bun works with every dependency. See [[Licence Server and Activation Backend]].
**Should `.env` loading use the `dotenv` package?**
Not on Node 24/26. Use `node --env-file=.env` (or `--env-file-if-exists` for optional files, **unverified** flag name) in development and real environment variables in production. Bun and Deno also read `.env` (Bun automatically, Deno with `--env-file`).

**How do I make a Node process restart on crash without pm2?**
Let the platform do it: Docker `restart: unless-stopped`, a systemd `Restart=on-failure` unit, or the PaaS default. pm2 is still fine on a plain VPS, but don't add it inside containers.

**What's the right way to read a JSON file next to the script in ESM?**
`JSON.parse(await readFile(new URL("./data.json", import.meta.url), "utf8"))`, or an import attribute `import data from "./data.json" with { type: "json" }` for static data.

## Unverified / changes fast

- Bun 1.4.4 date and "part of Anthropic" wording come from a secondary source plus a search snippet of the release page (**partially unverified**).
- Deno 2.9 features and the Cloudflare announcement (**unverified**).
- Exact Node 26 LTS date (2026-10-28 per DevX, **unverified**) and the removal of `--experimental-transform-types` in v26 (nightly changelog).
- Node permission model flags, simplified SEA build flag, Corepack status, winget IDs (**unverified**).
- Update 2026-11-28: the Node 26 LTS codename (Lithium), `--build-sea`, the permission flags and missing `corepack` were confirmed on a local Node 26.13.1; the `--experimental-transform-types` flag no longer appears in `node --help`. winget IDs and whether Node's `--allow-net` accepts a host list are still **unverified**.
- Bun 1.4's exact latest point release and Deno's Cloudflare news change or remain single-sourced (**unverified**).
- Added 2026-12-01: `util.styleText` minimum version, the `--env-file-if-exists` flag name, discord.js's current preference for `MessageFlags.Ephemeral`, and the pino/zod/`@types/node` major versions in the second example are from memory (**unverified**). `process.loadEnvFile`, `--env-file` and `import.meta.dirname` are long-standing Node features.

## Real-world references

- [[Cookbook - TypeScript and Node Everyday Tasks]]: Node scripts for files, processes, HTTP and CLI args that pair with this note.
- [[Template - Discord Bot]]: a bot skeleton with the runtime and package-manager pinning described here.
- [[Errors and Fixes - TypeScript, Node and Web Builds]]: more `ERR_*` codes and their fixes.
- [[Reference Repos - Developer Tools, Editors and AI Apps]]: CLI UX references (gh, ripgrep, Charm) worth copying for any JS CLI.
- [[Official Documentation Directory]]: Node, Bun and Deno doc homes and their llms.txt status.
- Node.js docs (official): https://nodejs.org/api/ (single executable applications, permissions, TypeScript pages)
- Bun docs (official): https://bun.com/docs
- Deno docs (official): https://docs.deno.com/

## Sources

- https://nodejs.org/en/blog/release/v26.0.0 — Node 26.0.0 release, LTS in October 2026, schedule (checked 2026-11)
- https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule — one major per year from Node 27, all LTS (checked 2026-11)
- https://www.devx.com/coding/nodejs-26-lts-new-features-release-date/ — 2026-10-28 LTS date claim (secondary, checked 2026-11)
- https://nodejs.org/api/typescript.html — type stripping history, erasable syntax, `--no-strip-types`, recommended tsconfig (checked 2026-11)
- https://tech-insider.org/bun-vs-node-after-deno-cloudflare-exit-which-runtime-2026/ — Bun 1.4.4, Deno 2.9, Cloudflare news (secondary, checked 2026-11)
- https://bun.com/1.3 — Bun 1.3 release page for feature context (checked 2026-11)
- https://pnpm.io/blog/releases/11.0 — pnpm 11 Node 22+ requirement and defaults (checked 2026-11)
- Local run on Node 26.13.1: `process.release.lts` = Lithium, `node --help` permission/SEA flags, `node --build-sea` producing a 95.6 MB exe, no `corepack` (run 2026-11-28)
- https://bun.com/blog/bun-v1.4 — Bun 1.4.0 on 2026-08-20, Rust rewrite, built-in modules (search result checked 2026-11-28)
- https://deno.com/blog/v2.9 — `deno desktop` (experimental), lockfile reading in `deno install`, cold-start numbers (search result checked 2026-11-28)
- https://www.linuxcompatible.org/story/nodejs-26130-lithium-reaches-lts-support-through-april-2029/ — 26.13.0 Lithium LTS, support to 2029-04-30 (secondary, checked 2026-11-28)
- https://nodejs.org/api/cli.html — `--env-file`, `--watch`, `--test` flags (doc home, not re-fetched 2026-12-01)
- https://nodejs.org/api/process.html#signal-events — signal handling and Windows differences for `SIGTERM` (doc home, not re-fetched 2026-12-01)
- https://docs.docker.com/reference/dockerfile/#cmd — exec vs shell form and signal delivery (doc home, not re-fetched 2026-12-01)

## Related

- [[Languages & Tooling MOC]]
- [[TypeScript Essentials for Apps]]
- [[Node and TypeScript APIs with Hono and Fastify]]
- [[Discord Bots Build Guide]]
- [[CLI Tools Build Guide]]
- [[Package Managers and Build Tools]]
- [[Go for Tools and CLIs]]
- [[Code Signing and SmartScreen]]
- [[Web and Desktop Frameworks]]
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]
- [[Discord Bot Architecture and Scaling]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Docker and Dev Containers for Local Development]]
