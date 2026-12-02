---
created: 2026-11-27
updated: 2026-12-01
tags: [software, languages, typescript]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "TypeScript 7 (Go compiler) facts, tsconfig files for each kind of app, a big syntax and type cheat sheet, common compiler errors with fixes, and the test, lint and publish setup for browser extensions, Tauri/Electron UIs and Node CLIs."
use-when: ["starting a TypeScript browser extension, Vite app or Node CLI", "upgrading a project from TypeScript 5.x/6.0 to 7.0", "fixing a TSxxxx compiler error", "choosing lint, format, test and validation libraries for TS", "publishing a small npm package"]
stack: [typescript, javascript, node, vite]
level: intermediate
verified: 2026-11-28
---

# TypeScript Essentials for Apps

TypeScript is your second language. You need it for **browser extensions** (tab managers, reading lists; see [[Browser Extensions Build Guide]]), **Tauri/Electron frontends** ([[Web and Desktop Frameworks]]), landing pages, and small Node CLIs. This note covers the language and the 2026 tooling changes. Which runtime runs your code (Node, Bun or Deno) is in [[JavaScript Runtimes - Node, Bun and Deno]].

> [!summary] TL;DR
> - **TypeScript 7.0 went stable on 2026-07-08.** The compiler is rewritten in Go and is about 10x faster. It still installs as `typescript` and runs as `tsc`. There's no stable compiler API until 7.1, so lint tools keep using the 6.0 API via `tsc6` / `@typescript/typescript6`.
> - 7.0 turns `strict` on by default, defaults `types` to `[]`, and removes `target: es5`, `baseUrl` and the old `node`/`classic` module resolution. Get clean on 6.0 first, then switch.
> - Use `moduleResolution: "bundler"` for Vite/extension code and `"nodenext"` for Node CLIs and libraries. Always set `types` and `rootDir` explicitly.
> - Model state and messages as **discriminated unions** with an exhaustive `never` check. Treat everything from outside as `unknown` and validate it (Zod or Valibot, or a type guard).
> - Default tool kit: pnpm, Vite 8, Vitest, typescript-eslint (or Biome/oxlint for speed), Prettier or Biome for formatting.
> - **As of 2026-11-28:** `npm view typescript dist-tags` shows `latest` = **7.0.2**, `beta` = **7.1.0-beta** (announced 2026-10-20, with the new split compiler API) and nightly `next` builds. pnpm `latest` is **12.23.0** and Biome is **2.6.9**.

## Use this note when

- You're writing TS for a browser extension, a Tauri/Electron UI, a landing page or a Node script/CLI.
- You're moving a project to TypeScript 7 or setting up a new `tsconfig.json`.
- A `tsc` error code needs explaining.

Read something else when: you need the runtime choice (Node vs Bun vs Deno) → [[JavaScript Runtimes - Node, Bun and Deno]]; backend APIs → [[Node and TypeScript APIs with Hono and Fastify]]; calling Claude from TS → [[Claude API from TypeScript]]; package manager details → [[Package Managers and Build Tools]].

## TypeScript 7 in one minute (verified)

| Fact | Detail |
|---|---|
| Release | **7.0 stable on 8 Jul 2026** (beta 21 Apr 2026, RC 18 Jun 2026). The compiler has been rewritten in Go and the team describes it as about 10x faster. Press reports 8x to 12x on full builds |
| Install | Same as before: `npm install -D typescript`, then `npx tsc` |
| Running 6 and 7 side by side | `@typescript/typescript6` provides a `tsc6` executable and re-exports the 6.0 API. Tools that import `typescript` (typescript-eslint) only see it through an **npm alias** (`"typescript": "npm:@typescript/typescript6@^6.0.2"`); installing it next to `typescript@7` is not enough (checked 2026-12-01, see "typescript-eslint flat config") |
| No compiler API yet | 7.0 ships **without** a programmatic API, and a new API is expected in 7.1. Tools such as typescript-eslint use the 6.0 API through `@typescript/typescript6` for now |
| Editor | A new LSP-based language server. VS Code has a dedicated TS 7 extension, and Visual Studio enables TS 7 based on the workspace |
| Not yet supported | Vue, Svelte, Astro and MDX editor tooling, plus Angular template checking. Keep 6.0 for editor support there |
| Migration path | Get the code clean on **6.0** first. Code that compiles with 6.0 (with `stableTypeOrdering` on and no `ignoreDeprecations`) should compile identically on 7.0 |
| Current npm tags (checked 2026-11-28 with `npm view typescript dist-tags`) | `latest` 7.0.2, `rc` 7.0.1-rc, `beta` 7.1.0-beta, `next` 7.1.0-dev nightlies. A plain `npm i -D typescript` now gets 7.x |
| 7.1 (beta 2026-10-20) | Adds the **programmatic API**, split into entry points `typescript/sync`, `typescript/async`, `typescript/fs` and `typescript/ast`. That is what typescript-eslint, Volar (Vue), the Svelte language service and Angular tooling need to move off 6.0. Also `es2026` as a stable `target`/`lib`, and import attributes in ambient module declarations. Stable was planned for late November 2026 (**unverified** whether it has shipped) |
| 7.1 breaking risk | Reports say distributive conditional types are stricter in the 7.1 beta, so code clean on 7.0 can gain a few errors (secondary source, **unverified**). Try the beta in a branch: `pnpm add -D typescript@beta` |

### New defaults and removals in 7.0

| Change | What to do |
|---|---|
| `strict` is now `true` by default | Good. Fix the errors instead of turning it off |
| `module` defaults to `esnext`. `target` defaults to the latest stable ES version | Set them explicitly anyway |
| `types` defaults to `[]` | Add `"types": ["node"]` (or what you need) or global types disappear |
| `rootDir` defaults to `./` | Set `rootDir: "src"` if you emit |
| `target: es5`, `downlevelIteration` **removed** | Target modern runtimes |
| `moduleResolution: node`/`node10`/`classic` **removed** | Use `bundler` (Vite and other bundlers) or `nodenext` (Node) |
| `baseUrl` **removed** | Write `paths` relative to the project root |
| `esModuleInterop`, `allowSyntheticDefaultImports` and `alwaysStrict` can't be `false` | Remove those lines |
| Import `asserts` syntax is an error | Use `with { type: "json" }` |

### Migration steps 5.x/6.0 → 7.0

1. Upgrade to `typescript@6` first and run `npx tsc --noEmit`. Fix every deprecation warning. Remove any `ignoreDeprecations` line.
2. Turn on `stableTypeOrdering` in 6.0 and fix anything that changes (usually nothing).
3. Replace `baseUrl` with root-relative `paths`, change `moduleResolution` to `bundler` or `nodenext`, and add explicit `types`.
4. Install 7. Without typescript-eslint: `pnpm add -D typescript@7`. With typescript-eslint, use the alias pair instead (`pnpm add -D "@typescript/native@npm:typescript@^7.0.2" "typescript@npm:@typescript/typescript6@^6.0.2"`), because typescript-eslint 8.74.0 refuses a package named `typescript` at 7.x (checked with npm on 2026-12-01; the pnpm form of the command was not run).
5. Run `npx tsc --noEmit` on 7. Compare timings and error counts in CI with both compilers for a week if the project is big.
6. Switch the editor to the TS 7 language server (VS Code extension). Keep 6.0 for Vue/Svelte/Astro projects.

## tsconfig files per target

### Vite frontend or Tauri UI

Not run — check before use.

```jsonc
{
  "compilerOptions": {
    "target": "es2022",
    "module": "esnext",
    "moduleResolution": "bundler",
    "lib": ["es2023", "dom", "dom.iterable"],
    "types": [],                      // add "chrome" for an extension, "node" for scripts
    "strict": true,
    "noUncheckedIndexedAccess": true, // arr[i] becomes T | undefined
    "exactOptionalPropertyTypes": true,
    "noImplicitOverride": true,
    "verbatimModuleSyntax": true,     // forces `import type`
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true                    // the bundler emits; tsc only type-checks
  },
  "include": ["src"]
}
```

Check types in CI with `npx tsc --noEmit` (or `-p .`).

### Node CLI or script (run by Node directly or built with tsc)

Not run — check before use.

```jsonc
{
  "compilerOptions": {
    "target": "es2023",
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "types": ["node"],
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,       // safe to run with Node's built-in type stripping
    "rewriteRelativeImportExtensions": true, // write ./x.ts in imports, emitted as ./x.js
    "skipLibCheck": true,
    "sourceMap": true
  },
  "include": ["src"]
}
```

Add `"type": "module"` to `package.json`. With `nodenext`, relative imports need a file extension (`./util.js`, or `./util.ts` with `rewriteRelativeImportExtensions`).

### Browser extension (Manifest V3, bundled with Vite)

Use the Vite config above and add `"types": ["chrome"]` (install `@types/chrome`). Keep `lib` with `dom` for content scripts and popup pages. Service workers have no DOM `window`, so keep that code free of `document` access and consider a separate tsconfig with `"lib": ["es2023", "webworker"]` for the background script.

### Library you publish

Same as the Node config plus `"declaration": true`, `"declarationMap": true`, and `"isolatedDeclarations": true` (forces explicit return types so declaration files can be generated fast by other tools).

## The language features that matter

| Feature | Example | Why |
|---|---|---|
| Union + narrowing | `function f(x: string \| number) { if (typeof x === "string") x.toUpperCase(); }` | Models "one of" without classes |
| **Discriminated unions** | see below | The best way to model app state and messages |
| `unknown` instead of `any` | `const data: unknown = JSON.parse(text);` | Forces validation before use |
| `satisfies` | `const routes = { home: "/" } satisfies Record<string, string>;` | Checks against a type while keeping the literal types |
| `as const` | `const LEVELS = ["low", "high"] as const; type Level = typeof LEVELS[number];` | Turns an array into a literal union type |
| Generics with constraints | `function byId<T extends { id: string }>(xs: T[], id: string) { … }` | Reusable helpers |
| Utility types | `Partial<T>`, `Required<T>`, `Pick<T,K>`, `Omit<T,K>`, `Record<K,V>`, `ReturnType<F>`, `Awaited<P>` | Derive types instead of copying them |
| Template literal types | ``type Evt = `on${Capitalize<"save" \| "load">}`;`` | Typed event names |
| `import type` | `import type { ReadingList } from "./reading-list";` | Removed at build time, needed with `verbatimModuleSyntax` |

### Narrowing cheat sheet

| Check | Narrows to | Notes |
|---|---|---|
| `typeof x === "string"` | primitive types | `"object"` also matches `null` |
| `x instanceof Error` | class instances | Doesn't work across iframes/realms |
| `"kind" in x` | union members with that key | Good for untagged unions |
| `x.kind === "save"` | discriminated union member | The cleanest |
| `Array.isArray(x)` | `any[]` | Then validate the elements |
| `x != null` | removes `null` and `undefined` | One of the few good uses of `!=` |
| `function isEntry(x): x is Entry` | user-defined type guard | You promise it's correct, so test it |
| `function assert(x): asserts x is T` | assertion function | Throws if false, narrows after the call |

### Type-level cheat sheet

| Construct | Example | Meaning |
|---|---|---|
| Mapped type | `type ReadonlyAll<T> = { readonly [K in keyof T]: T[K] }` | Transform every property |
| Key remapping | ``type Getters<T> = { [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] }`` | Rename keys |
| Conditional type | `type Unwrap<T> = T extends Promise<infer U> ? U : T` | Type-level if/else |
| `infer` | `type Arg<F> = F extends (a: infer A) => any ? A : never` | Pull a type out of another |
| Indexed access | `type Url = Entry["url"]` | Type of one property |
| `keyof` | `type EntryKey = keyof Entry` | Union of property names |
| `typeof` value | `type Cfg = typeof defaultConfig` | Type from a value |
| `NoInfer<T>` | `function pick<T>(xs: T[], fallback: NoInfer<T>)` | Stops a parameter from widening inference |
| Branded type | `type EntryId = string & { readonly __brand: "EntryId" }` | Stops mixing up IDs of the same base type |
| `const` type parameter | `function tuple<const T extends readonly unknown[]>(x: T) { return x; }` | Infers literal types like `as const` |

### More utility types

| Type | Gives |
|---|---|
| `Readonly<T>` / `ReadonlyArray<T>` | No writes |
| `Exclude<U, X>` / `Extract<U, X>` | Remove or keep union members |
| `NonNullable<T>` | Removes `null \| undefined` |
| `Parameters<F>` | Tuple of argument types |
| `InstanceType<C>` | Instance type of a class |
| `Uppercase` / `Lowercase` / `Capitalize` / `Uncapitalize` | String literal transforms |

### Enums vs unions

| Option | Runtime code? | Works with Node type stripping / `erasableSyntaxOnly`? | Use |
|---|---|---|---|
| `type Level = "low" \| "high"` | No | Yes | **Default choice** |
| `const LEVEL = { Low: "low", High: "high" } as const` + `type Level = typeof LEVEL[keyof typeof LEVEL]` | Yes (plain object) | Yes | When you want both names and values |
| `enum Level { Low, High }` | Yes | **No** | Avoid in new code |
| `const enum` | Inlined | No, and breaks with `isolatedModules` | Avoid |

### `using` and explicit resource management

Not run — check before use.

```ts
class TempDir implements Disposable {
  constructor(readonly path: string) {}
  [Symbol.dispose]() { rmSync(this.path, { recursive: true, force: true }); }
}

function build() {
  using tmp = new TempDir(mkdtempSync("build-"));   // disposed at end of scope, even on throw
  // ...
}

async function withDb() {
  await using conn = await openConnection();          // needs [Symbol.asyncDispose]
}
```

This is the TS/JS version of C# `using`. It needs `lib` to include `esnext.disposable` (or a recent `es20xx`) and a runtime that has `Symbol.dispose` (recent Node and browsers; check your target).

### Discriminated union for extension messages

Not run — check before use.

```ts
type Msg =
  | { kind: "save"; tabId: number; url: string }
  | { kind: "clear" }
  | { kind: "status"; reply: (s: ListStatus) => void };

function handle(msg: Msg) {
  switch (msg.kind) {
    case "save":   return save(msg.tabId, msg.url);
    case "clear":  return clearList();
    case "status": return msg.reply(getStatus());
    default: {
      const never: never = msg;        // compile error if a case is missing
      throw new Error(`unhandled ${JSON.stringify(never)}`);
    }
  }
}
```

### Validate at the boundary

Types disappear at runtime. Anything from `fetch`, `postMessage`, storage or native messaging is `unknown` until you validate it, with a schema library or a hand-written type guard:

Not run — check before use.

```ts
function isEntry(x: unknown): x is Entry {
  return typeof x === "object" && x !== null
      && typeof (x as Entry).id === "string"
      && typeof (x as Entry).url === "string";
}
```

With a schema library you write the schema once and get the type from it:

Not run — check before use.

```ts
import * as z from "zod";

const EntrySchema = z.object({
  id: z.string().min(1),
  url: z.url(),
  username: z.string(),
});
type Entry = z.infer<typeof EntrySchema>;

const parsed = EntrySchema.safeParse(await res.json());
if (!parsed.success) throw new Error("bad entry from server");
use(parsed.data);
```

| Library | Strength | Note |
|---|---|---|
| **Zod** (v4) | Most popular, good errors, JSON Schema export | Bigger bundle. `z.url()` style top-level formats are the v4 API (from memory, check docs) |
| **Valibot** | Tiny, tree-shakeable, good for extensions | Slightly more verbose pipe style |
| ArkType | Very fast, TS-like syntax strings | Smaller community |
| Hand-written guards | No dependency | Fine for 2–3 shapes, test them |

## Async and errors

- Always `await` or `return` promises. Turn on typescript-eslint's `no-floating-promises` rule.
- Use `AbortController` for cancellation: `fetch(url, { signal })`. `AbortSignal.timeout(5000)` gives a timeout signal in one call.
- Use `Promise.allSettled` when one failure shouldn't stop the rest.
- With `useUnknownInCatchVariables` (part of `strict`), `catch (e)` gives `unknown`, so narrow it with `e instanceof Error`.
- Use `Error` with a `cause`: `throw new Error("sync failed", { cause: e })`, so the original error survives.
- `Promise.withResolvers()` replaces the "store resolve in a variable" pattern for event-to-promise bridges.

## Common compiler errors and fixes

| Code | Message (short) | Usual cause | Fix |
|---|---|---|---|
| TS2322 | Type 'X' is not assignable to type 'Y' | Wrong shape or a too-wide type | Fix the value, or narrow first. Don't cast with `as` unless you've validated |
| TS2339 | Property 'p' does not exist on type 'T' | Accessing a member on a union or `{}` | Narrow (`"p" in x`, discriminant), or fix the type |
| TS2345 | Argument of type 'X' is not assignable to parameter of type 'Y' | Same as 2322, at a call | Check the function signature and generic inference |
| TS18048 / TS2532 | 'x' is possibly 'undefined' | `noUncheckedIndexedAccess`, optional props | `if (!x) return;`, `??`, `?.`. Avoid `!` unless truly guaranteed |
| TS18046 | 'e' is of type 'unknown' | `catch (e)` or `JSON.parse` result | Narrow with `instanceof` or validate |
| TS7006 | Parameter 'x' implicitly has an 'any' type | Strict mode, untyped callback | Annotate, or let context type it (`arr.map((x) => …)` on a typed array) |
| TS7053 | Element implicitly has an 'any' type because expression can't index | `obj[key]` with `key: string` | Type the key as `keyof typeof obj`, or use `Record<string, V>` / `Map` |
| TS2307 | Cannot find module 'x' or its type declarations | Missing package or `@types/x`, wrong resolution, or `types: []` | Install `@types/x`, fix `moduleResolution`, add to `types` |
| TS2304 | Cannot find name 'chrome' / 'process' | Global types not included (7.0 defaults `types` to `[]`) | `"types": ["chrome"]` or `["node"]` |
| TS1484 | 'X' is a type and must be imported using a type-only import | `verbatimModuleSyntax` on | `import type { X }` or `import { type X }` |
| TS2835 | Relative import paths need explicit file extensions | `nodenext` resolution | Add `.js` (or `.ts` with `rewriteRelativeImportExtensions`) |
| TS1294 | This syntax is not allowed when 'erasableSyntaxOnly' is enabled | Enum, namespace, parameter property | Replace with union, module, or explicit field |
| TS2366 | Function lacks ending return statement | A path returns nothing | Add the missing return or an exhaustive `never` default |
| TS2589 | Type instantiation is excessively deep | Recursive conditional types | Simplify the type; add a depth limit |
| TS5101 / TS5107 | Option is deprecated / removed | Old tsconfig on 6.0/7.0 | Follow the removal table above |

## Tooling around TypeScript

| Need | Use | Notes |
|---|---|---|
| Package manager | pnpm or npm | pnpm 11 needs Node 22+, uses a SQLite store index and blocks packages younger than 1 day by default (supply-chain protection). See [[Package Managers and Build Tools]]. **pnpm 12** is npm `latest` (12.23.0 on 2026-11-28): it only reads `allowBuilds` in `pnpm-workspace.yaml` for packages allowed to run install scripts, and stops with `ERR_PNPM_IGNORED_BUILDS` if you still use `onlyBuiltDependencies` |
| Dev server / bundler | **Vite 8** | Stable since 12 Mar 2026. It replaced esbuild + Rollup with **Rolldown** (Rust bundler, 1.0 since 7 May 2026). Vite 8.1 shipped 23 Jun 2026. Tauri's templates use Vite |
| Lint | ESLint + typescript-eslint | Runs on the TS 6 API until TS 7.1 (see above) |
| Fast lint | **oxlint** or Biome lint | Much faster, fewer type-aware rules. Can run before ESLint in CI |
| Format | Prettier or Biome | Pick one and format on save |
| Biome 2.6 (2.6.9 on npm, 2026-11-28) | `pnpm add -D -E @biomejs/biome` then `pnpm biome init` | `biome init` on 2.6.9 writes `"linter": { "rules": { "preset": "recommended" } }` (checked by running it). 2.6 also formats/lints Markdown, YAML and SCSS and is reported to respect `.gitignore` automatically inside a Git repo, so a 2.5 → 2.6 upgrade can suddenly check `README.md` and workflow YAML (secondary source, **unverified**). Use `pnpm biome check --write .` |
| Tests | **Vitest** | Fits Vite projects. Jest-compatible API |
| Run a `.ts` script directly | Node strips types natively: on by default since **v23.6.0 / v22.18.0**, stable since **v25.2.0 / v24.12.0**. Or use `tsx`, `bun` or `deno` | Only "erasable" syntax: no enums, no runtime namespaces, no parameter properties. See [[JavaScript Runtimes - Node, Bun and Deno]] |
| Build a library | `tsc` (simple), **tsdown** (Rolldown-based bundler for libraries), tsup (older, esbuild-based) | tsdown details from memory, check docs |
| Browser extension framework | WXT or plain Vite + a manifest plugin | Names from general knowledge, check current status |

### Vitest setup

Not run — check before use.

```powershell
pnpm add -D vitest
# package.json scripts: "test": "vitest", "test:ci": "vitest run --coverage"
```

Not run — check before use.

```ts
// src/reading-time.test.ts  (200 words per minute, rounded up)
import { describe, expect, it } from "vitest";
import { readingTime } from "./reading-time";

describe("readingTime", () => {
  it("rounds a short text up to one minute", () => {
    expect(readingTime("just a few words")).toBe(1);
  });
  it.each([[400, 2], [1000, 5]])("%i words take %i minutes", (words, minutes) => {
    expect(readingTime("word ".repeat(words))).toBe(minutes);
  });
});
```

Use `environment: "happy-dom"` or `"jsdom"` in `vitest.config.ts` for DOM code. Mock `chrome.*` APIs with a small hand-written fake instead of a big library. For end-to-end extension tests, Playwright can load an unpacked extension in Chromium (see [[UI Automation for Desktop and Web]]).

### typescript-eslint flat config

**TypeScript 7 clash (2026-12-01).** Checked on 2026-12-01 with npm 11.20.0 and Node 26.13.1: a plain `npm i -D typescript@7 @typescript/typescript6 eslint typescript-eslint` fails with `ERESOLVE` (typescript-eslint 8.74.0 declares the peer `typescript >=4.8.4 <6.1.0`). Forcing it with `--legacy-peer-deps` installs, but `eslint` then stops with "typescript-eslint does not support TS 7.0", because typescript-eslint imports the package named `typescript`. Two setups worked:

Ran on 2026-12-01: both setups installed cleanly and typed ESLint reported the expected `no-floating-promises` errors.
```powershell
# A: stay on TypeScript 6 (simplest)
npm i -D typescript@6 eslint typescript-eslint                 # typescript 6.0.3, eslint 10.16.0, typescript-eslint 8.74.0

# B: TypeScript 7 for tsc, TypeScript 6 API for typescript-eslint (npm aliases, as the TypeScript 7.0 announcement recommends)
npm i -D "@typescript/native@npm:typescript@^7.0.2" "typescript@npm:@typescript/typescript6@^6.0.2" eslint typescript-eslint
npx tsc --version      # Version 7.0.2 (from @typescript/native)
npx tsc6 --version     # Version 6.0.3
```

With B, `package.json` holds `"@typescript/native": "npm:typescript@^7.0.2"` and `"typescript": "npm:@typescript/typescript6@^6.0.2"`. Drop both aliases once a typescript-eslint release supports TypeScript 7.1's API (tracked in typescript-eslint issue #10940).

Not run — check before use.

```js
// eslint.config.js
import tseslint from "typescript-eslint";

export default tseslint.config(
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
    },
  },
);
```

## Publishing a small npm package

1. `package.json` with `"type": "module"`, a `name` you own (scoped like `@you/tool` avoids clashes), `"files": ["dist"]`, and an **exports map**:

Not run — check before use.

```json
{
  "name": "@you/reading-list-format",
  "version": "1.0.0",
  "type": "module",
  "exports": {
    ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" }
  },
  "files": ["dist"],
  "scripts": { "build": "tsc -p tsconfig.build.json", "prepublishOnly": "pnpm build && pnpm test" },
  "engines": { "node": ">=22" }
}
```

2. Build with `tsc` (declarations come out next to the JS) or tsdown. Ship ESM only unless a real user needs CommonJS.
3. Check the package with `npx publint` and `npx @arethetypeswrong/cli --pack` (tool names from general knowledge).
4. Publish from CI with **npm trusted publishing / provenance** (OIDC from GitHub Actions, no long-lived token): `npm publish --provenance --access public`. Never put an npm token in the repo.
5. For a CLI, add `"bin": { "rl-tool": "./dist/cli.js" }` and a `#!/usr/bin/env node` shebang as the first line of `cli.ts` (inside the file, not in this note's prose).

## Performance tips

- Type-checking: TS 7 is the big win. Also use `skipLibCheck`, `incremental: true` with `tsBuildInfoFile`, and project references (`composite: true`) to split big monorepos.
- Avoid huge recursive conditional types in hot code paths of the type system. They slow the editor more than `tsc`.
- Runtime: TypeScript adds nothing at runtime. Performance is the JS engine's. Avoid megamorphic object shapes in hot loops (create objects with the same property order), prefer `Map` for dynamic keys, and use typed arrays for binary data.
- Bundle size (extensions and landing pages): import functions, not whole libraries; check with Vite's build output and `rollup-plugin-visualizer`-style tools.

## TypeScript next to C#

| C# | TypeScript |
|---|---|
| `record Profile(string Name)` | `type Profile = { readonly name: string }` |
| `enum` | A union of string literals (usually better than TS `enum`) |
| `Task<T>` | `Promise<T>` |
| `IEnumerable<T>` + LINQ | arrays + `map`/`filter`/`reduce`, iterators. Iterator helpers (`.map` on iterators) exist in modern engines |
| Nominal typing | **Structural** typing. Same shape means same type (use branded types to fake nominal) |
| `null` | both `null` and `undefined`. Prefer `undefined` and `?:` |
| `using var x = …` | `using x = …` (explicit resource management) |
| `CancellationToken` | `AbortSignal` |
| `switch` expression with exhaustiveness | `switch` + `never` check, or `ts-pattern` |
| Source generators | No equivalent in the compiler. Use codegen scripts |
| `dynamic` | `any` (avoid) |

## Decision guide

| If you're building… | Module resolution | Runtime / bundler | Test |
|---|---|---|---|
| Browser extension (tab manager, reading list) | `bundler` | Vite 8 (+ WXT if you like) | Vitest + Playwright |
| Tauri or Electron UI | `bundler` | Vite 8 | Vitest |
| Landing page / store | `bundler` | Vite or a static site framework | Playwright smoke test |
| Node CLI or release script | `nodenext` | Node 24/26 LTS with type stripping | `node:test` or Vitest |
| Discord bot / small API | `nodenext` | Node LTS or Bun | Vitest |
| npm library | `nodenext` + `isolatedDeclarations` | tsc or tsdown | Vitest |

## Quick reference

| Command | Does |
|---|---|
| `npx tsc --noEmit` | Type-check only |
| `npx tsc -b` | Build with project references |
| `npx tsc --init` | Create a tsconfig |
| `npx tsc --showConfig` | Show the effective config (after `extends`) |
| `npx tsc --listFiles` / `--explainFiles` | Why a file is included |
| `npx tsc6 --noEmit` | Same check with TS 6 (side by side) |
| `pnpm vitest run` | Tests once |
| `npx eslint . --max-warnings 0` | Lint, fail on warnings |
| `node --no-strip-types app.js` | Turn off Node's type stripping |

## Checklist

- [ ] `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` on.
- [ ] `types`, `rootDir`, `moduleResolution` set explicitly.
- [ ] No `enum`, no `any` in public APIs, no non-null `!` without a comment.
- [ ] All external input validated (Zod/Valibot/guards).
- [ ] `no-floating-promises` on; CI runs `tsc --noEmit`, lint and tests.
- [ ] Lockfile committed; installs use `--frozen-lockfile` in CI.

## Worked example

**Goal:** a reading-list browser extension needs one typed, validated message protocol between the content script (runs inside untrusted web pages) and the service worker (holds the saved list). The aim is: every message arrives as `unknown`, is parsed into a discriminated union, and the handler is exhaustive, so adding a new message kind without handling it is a compile error.

### Step 1: set up a scratch project

Not run as a whole — check before use (the individual commands are standard).

```powershell
mkdir ext-protocol; cd ext-protocol
pnpm init
pnpm pkg set type=module
pnpm add -D typescript@7 @types/chrome vitest
pnpm add -D -E @biomejs/biome
pnpm biome init
```

### Step 2: the protocol module

Type-checked with `tsc` 7.0.2 (`strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `module: nodenext`) and ran with Node 26.13.1 using built-in type stripping (`node messages.ts`) on 2026-11-28, with earlier example names; only names changed since, so re-check and re-run before use.

```ts
// messages.ts: typed, validated messages between a content script and the
// reading-list extension's service worker.

export type ItemId = string & { readonly __brand: "ItemId" };

export type Msg =
  | { kind: "highlight"; tabId: number; itemId: ItemId }
  | { kind: "pause" }
  | { kind: "status" };

export type Reply =
  | { ok: true; kind: "highlighted" | "paused" }
  | { ok: true; kind: "status"; paused: boolean; items: number }
  | { ok: false; error: string };

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

export function parseMsg(x: unknown): Msg | undefined {
  if (!isObject(x)) return undefined;
  switch (x.kind) {
    case "pause":
    case "status":
      return { kind: x.kind };
    case "highlight":
      if (typeof x.tabId === "number" && Number.isInteger(x.tabId) &&
          typeof x.itemId === "string" && /^[a-z0-9-]{8,64}$/.test(x.itemId)) {
        return { kind: "highlight", tabId: x.tabId, itemId: x.itemId as ItemId };
      }
      return undefined;
    default:
      return undefined;
  }
}

type List = { paused: boolean; items: Map<ItemId, { url: string }> };

export function handle(list: List, raw: unknown): Reply {
  const msg = parseMsg(raw);
  if (!msg) return { ok: false, error: "bad message" };
  switch (msg.kind) {
    case "pause":
      list.paused = true;
      return { ok: true, kind: "paused" };
    case "status":
      return { ok: true, kind: "status", paused: list.paused, items: list.items.size };
    case "highlight":
      if (list.paused) return { ok: false, error: "list paused" };
      if (!list.items.has(msg.itemId)) return { ok: false, error: "no such item" };
      return { ok: true, kind: "highlighted" };
    default: {
      const never: never = msg;
      throw new Error(`unhandled ${JSON.stringify(never)}`);
    }
  }
}

// Quick self-test: `node messages.ts`
const list: List = { paused: false, items: new Map([["item-0001" as ItemId, { url: "https://example.com" }]]) };
console.log(handle(list, { kind: "status" }));
console.log(handle(list, { kind: "highlight", tabId: 3, itemId: "item-0001" }));
console.log(handle(list, { kind: "highlight", tabId: "3", itemId: "item-0001" }));
console.log(handle(list, JSON.parse('{"kind":"pause"}')));
console.log(handle(list, { kind: "highlight", tabId: 3, itemId: "item-0001" }));
```

Output on 2026-11-28 with earlier example names (only names changed since; re-run before use):

```text
{ ok: true, kind: 'status', paused: false, items: 1 }
{ ok: true, kind: 'highlighted' }
{ ok: false, error: 'bad message' }
{ ok: true, kind: 'paused' }
{ ok: false, error: 'list paused' }
```

The third call shows the point of validating: `tabId: "3"` (a string from a page) is rejected instead of being trusted.

### Step 3: wire it into the extension

Not run — check before use.

```ts
// background.ts (service worker). Only accept messages from our own extension pages/scripts.
import { handle } from "./messages.js";

chrome.runtime.onMessage.addListener((raw, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;      // ignore other extensions
  sendResponse(handle(getList(), raw));
  return false;                                            // replied synchronously
});
```

### Step 4: prove the exhaustiveness check works

Add `| { kind: "resume" }` to `Msg` and run `npx tsc --noEmit`. The `const never: never = msg` line now fails with TS2322 (`Type '{ kind: "resume"; }' is not assignable to type 'never'`). That error is the feature: the compiler lists every switch you forgot.

### Step 5: test the parser, not the cast

Not run — check before use.

```ts
// messages.test.ts
import { describe, expect, it } from "vitest";
import { parseMsg } from "./messages.js";

describe("parseMsg", () => {
  it.each([null, 42, [], { kind: "highlight" }, { kind: "highlight", tabId: 1.5, itemId: "item-0001" },
           { kind: "highlight", tabId: 1, itemId: "<script>" }, { kind: "nope" }])
    ("rejects %j", (x) => expect(parseMsg(x)).toBeUndefined());
  it("accepts a good highlight", () =>
    expect(parseMsg({ kind: "highlight", tabId: 1, itemId: "item-0001" })).toEqual(
      { kind: "highlight", tabId: 1, itemId: "item-0001" }));
});
```

Run `pnpm vitest run`, then `pnpm biome check --write .` and `npx tsc --noEmit` in CI. The same pattern (union + parser + exhaustive handler) works for a Discord bot's slash-command payloads and a Tauri/Electron app's IPC messages.

## What great looks like

A TypeScript codebase meets the bar when:

- [ ] `strict` is on (the 7.0 default) plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` where practical, `verbatimModuleSyntax`, and `erasableSyntaxOnly` for code Node runs directly.
- [ ] `tsc --noEmit` (or `tsc -b`) and typed linting pass in CI with **zero** `any` outside a documented boundary file, and no `@ts-ignore` (use `@ts-expect-error` with a reason when unavoidable).
- [ ] Everything from outside the process (HTTP, `postMessage`, storage, files, env) enters as `unknown` and is **validated** with a schema before use.
- [ ] State and messages are **discriminated unions** with exhaustive `switch` + `never` checks.
- [ ] Promises are always awaited, returned or explicitly `void`-ed (`no-floating-promises` on).
- [ ] The linter setup matches the TypeScript major actually installed — on TS 7.0, typescript-eslint runs on the TS 6 API via the npm-alias setup in "typescript-eslint flat config" above.
- [ ] Public functions have explicit return types; internal code relies on inference.

## Idiomatic vs AI-typical TypeScript

| AI-typical | Idiomatic | Why |
|---|---|---|
| `const data: any = await res.json()` | `const data: unknown = await res.json(); const user = User.parse(data);` | `any` turns off checking exactly where bad data enters |
| `enum Status { Active, Inactive }` | `const Status = { Active: "active", Inactive: "inactive" } as const; type Status = typeof Status[keyof typeof Status];` | Erasable (Node type stripping), no reverse-mapping surprises |
| `interface Props { onClick?: Function }` | `onClick?: (event: MouseEvent) => void` | `Function` accepts anything |
| `user!.name` | Narrow with `if (!user) return` or model the state | `!` is an unchecked assertion |
| `as User` casts on parsed JSON | Schema validation or a type guard | Casts lie at runtime |
| Optional booleans for state (`isLoading`, `isError`, `data?`) | `type State = { kind: "loading" } | { kind: "error"; error: string } | { kind: "ok"; data: T }` | Impossible states become unrepresentable |
| `namespace Utils { … }` | ES modules | Namespaces aren't erasable and are legacy |
| `Promise.all` over user-sized lists | Bounded concurrency (`p-limit` or a small pool) | Avoids thousands of simultaneous requests |
| `try { … } catch (e) { console.log(e.message) }` | `catch (e: unknown) { const msg = e instanceof Error ? e.message : String(e); … }` | `e` is `unknown` under strict |
| `import { Foo } from "./types"` for a type-only import under `verbatimModuleSyntax` | `import type { Foo } from "./types.ts"` | Otherwise the import survives into JS and fails |
| `Object.keys(obj).forEach(k => obj[k])` with index errors patched by `as any` | `for (const [k, v] of Object.entries(obj))` or a typed `Map` | Keeps types without casts |

## Common AI mistakes with TypeScript tooling

| Mistake | Symptom | Fix |
|---|---|---|
| `npm i -D typescript@7 typescript-eslint` in one go | `ERESOLVE` peer conflict; with `--legacy-peer-deps`, ESLint later fails "does not support TS 7.0" | Use setup A (TS 6) or setup B (npm aliases) from "typescript-eslint flat config"; never `--legacy-peer-deps` |
| `"moduleResolution": "node"` or `"target": "es5"` in a new tsconfig | Removed/deprecated in 7.0 | `bundler` (Vite) or `nodenext` (Node), modern `target` |
| `baseUrl` + `paths` aliases with no bundler support | Runtime `Cannot find module` | Use package `imports` (`#src/*`) or relative paths; `baseUrl` is removed in 7.0 |
| Relying on implicit `types` inclusion | Missing `node`/`vite/client` globals in 7.0 (`types` defaults to `[]`) | List `types` explicitly |
| `ts-node`/`tsx` added to run scripts on Node 24/26 | Extra dependency | `node script.ts` with erasable syntax |
| Old `.eslintrc.json` config | ESLint 9/10 ignores it | Flat config `eslint.config.js` |
| Jest + `ts-jest` for a Vite project | Two transform pipelines | Vitest |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Upgrading straight from 5.x to 7.0 | Go through 6.0 and clear deprecations first |
| Global types vanish after the 7.0 upgrade | `types` now defaults to `[]`; list what you need |
| `as Entry` casts on API responses | Validate instead. A cast is a lie the compiler believes |
| Using `enum` in code Node runs directly | Node's type stripping rejects it; use unions |
| typescript-eslint breaks on TS 7 (`ERESOLVE` on install, or "typescript-eslint does not support TS 7.0" when linting) | Pin `typescript@6`, or alias: `"typescript": "npm:@typescript/typescript6@^6.0.2"` plus `"@typescript/native": "npm:typescript@^7.0.2"`. Installing `@typescript/typescript6` alongside `typescript@7` does not work |
| Floating promises in event handlers | Lint rule + `void promise.catch(log)` when you mean fire-and-forget |
| `JSON.parse` result treated as typed | It's `any`; assign to `unknown` and validate |
| Content scripts trusting page data | The page is hostile. Validate every `postMessage` and check `event.origin` |
| Default exports + renames | Prefer named exports for refactor safety |
| `npm i -D typescript` in an old repo silently jumps to 7.x | Pin the major: `typescript@~6.0` or `typescript@^7`, and commit the lockfile |
| Biome 2.6 upgrade floods CI with Markdown/YAML findings | Pin Biome exactly (`-E`), and scope `files.includes` before upgrading |
| Using `any` or `as` casts at data boundaries | `unknown` + schema validation |
| Installing TypeScript 7 next to typescript-eslint without the alias setup | Follow the pinned setups in "typescript-eslint flat config" |

## FAQ

**Is TypeScript 7 the default now?**
Yes. `npm view typescript dist-tags` showed `latest` = 7.0.2 on 2026-11-28, so a fresh install gets the Go compiler. Old repos stay on whatever their lockfile says until someone runs an update.

**Can typescript-eslint use TypeScript 7 yet?**
Not through 7.0, which has no compiler API; typescript-eslint 8.74.0's peer range is `<6.1.0` (2026-12-01). Either pin `typescript@6`, or alias the package name `typescript` to `@typescript/typescript6` and install 7 under another name (`@typescript/native`), as in the typescript-eslint flat config section. Simply installing `@typescript/typescript6` next to `typescript@7` fails. 7.1 (beta 2026-10-20) adds the API, and typescript-eslint needs a release built on it before you can drop the 6.0 package.

**Should I use `bundler` or `nodenext` module resolution?**
`bundler` for anything Vite or another bundler builds (extension, Tauri/Electron UI, website). `nodenext` for code Node runs or that you publish as a library. See the tsconfig section above.

**Can Node run my `.ts` files without a build step?**
Yes for erasable syntax: Node 26 strips types by default (`node app.ts`). Enums, runtime namespaces and constructor parameter properties fail, so turn on `erasableSyntaxOnly` to catch them in the editor. See [[JavaScript Runtimes - Node, Bun and Deno]].

**Zod or Valibot for an extension?**
Valibot when bundle size matters (content scripts load on every page). Zod when you want JSON Schema export or the bigger ecosystem. For two or three shapes, a hand-written parser like the worked example is enough.

**Biome or ESLint + Prettier?**
Biome for speed and one config file; ESLint + typescript-eslint when you need type-aware rules like `no-floating-promises`. Many repos run both: Biome for format and fast lint, ESLint only for the type-aware rules.

**Why did my global `chrome` or `process` types vanish?**
TS 7 defaults `types` to `[]`. Add `"types": ["chrome"]` or `["node"]` to the tsconfig that needs them.

**How do I share types with the C# backend?**
Generate them from the backend's OpenAPI document (ASP.NET Core can emit one) with a generator, rather than writing them twice. Validate responses at runtime anyway, because the server can still change under you. See [[Designing APIs and SDKs]].
**How do I stop an AI assistant writing loose TypeScript?**
Put the rules in `CLAUDE.md`/`AGENTS.md` ("no `any`, no `as` on external data, unions over enums, validate with Zod at boundaries, `import type` for types") and keep `strictTypeChecked` typed linting in CI so violations fail. The idiomatic-vs-AI-typical table above doubles as a review checklist.

## Unverified / changes fast

- TS 7.1 release date and the shape of its new compiler API: not announced as of 2026-11-27 (**unverified**).
- Update 2026-11-28: the 7.1 beta was announced on 2026-10-20 and is on npm as `7.1.0-beta`; whether 7.1 stable shipped by the end of November 2026 is **unverified**.
- The 7.1 stricter distributive conditional types report and the NestJS speed numbers come from secondary write-ups (**unverified**).
- Biome 2.6's Markdown/YAML/SCSS support and automatic `.gitignore` handling come from a secondary source (**unverified**); the `preset` key itself was checked by running `biome init` on 2.6.9.
- Editor support for Vue/Svelte/Astro on TS 7 may have landed after the 7.0 announcement (**unverified**).
- Zod v4 API details, tsdown and WXT status are from memory (**unverified**).
- Vite, Rolldown and pnpm move fast; check minor versions before writing them in docs.
- Added 2026-12-01: the idiom and AI-mistake tables restate facts already in this note (7.0 removals, the typescript-eslint pin) plus long-standing language behaviour; whether TypeScript 7.1 stable and a TS-7-compatible typescript-eslint have shipped after 2026-12-01 is **unverified** — re-check before dropping the aliases.

## Real-world references

- [[Cookbook - TypeScript and Node Everyday Tasks]]: copy-ready TS snippets (fetch with timeouts, file IO, CLI args) that follow this note's tsconfig rules.
- [[Errors and Fixes - TypeScript, Node and Web Builds]]: longer list of TSxxxx, Vite and Node errors with fixes.
- [[Template - Chrome MV3 Extension]]: a full extension skeleton to drop the worked example's protocol into.
- [[Template - TypeScript Monorepo]]: project references, shared tsconfig bases and pnpm workspaces.
- [[Reference Repos - Websites and Web Apps]]: real TS codebases to read for structure.
- [[Official Documentation Directory]]: where the TypeScript, Node and Vite docs live, plus llms.txt/MCP status for feeding them to an AI.
- TypeScript handbook and tsconfig reference (official): https://www.typescriptlang.org/docs/ and https://www.typescriptlang.org/tsconfig/
- typescript-eslint docs (official): https://typescript-eslint.io/

## Sources

- https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ — 7.0 stable 2026-07-08, Go compiler, `tsc6`, no API until 7.1, defaults and removals (checked 2026-11)
- https://devblogs.microsoft.com/TypeScript/announcing-TypeScript-7-0-beta/ — beta 2026-04-21, side-by-side install (checked 2026-11)
- https://www.infoworld.com/article/4196378/go-based-typescript-7-0-arrives.html — RC 2026-06-18, 8x–12x speedups (checked 2026-11)
- https://infoq.com/news/2026/08/typescript-7-released/ — missing API affects typescript-eslint (checked 2026-11)
- https://nodejs.org/api/typescript.html — type stripping default since v23.6.0/v22.18.0, stable v25.2.0/v24.12.0, erasable syntax rules (checked 2026-11)
- https://vite.dev/blog/announcing-vite8 — Vite 8 stable with Rolldown (checked 2026-11)
- https://voidzero.dev/posts/announcing-rolldown-1-0 — Rolldown 1.0 (checked 2026-11)
- https://pnpm.io/blog/releases/11.0 — pnpm 11 requirements and supply-chain defaults (checked 2026-11)
- `npm view typescript dist-tags`, `npm view pnpm dist-tags.latest`, `npm view @biomejs/biome dist-tags.latest` — 7.0.2 / 7.1.0-beta, pnpm 12.23.0, Biome 2.6.9 (run 2026-11-28)
- https://devblogs.microsoft.com/typescript/announcing-typescript-7-1-beta/ and https://infoq.com/news/2026/11/typescript-7-1-beta — 7.1 beta 2026-10-20, split API entry points, es2026 target (search results checked 2026-11-28)
- `biome init` on @biomejs/biome 2.6.9 — writes `linter.rules.preset: "recommended"` (run 2026-11-28)

## Related

- [[Languages & Tooling MOC]]
- [[JavaScript Runtimes - Node, Bun and Deno]]
- [[Browser Extensions Build Guide]]
- [[Web and Desktop Frameworks]]
- [[Node and TypeScript APIs with Hono and Fastify]]
- [[Claude API from TypeScript]]
- [[Package Managers and Build Tools]]
- [[Modern CSharp Cheat Sheet]]
- [[Rust for App Developers]]
