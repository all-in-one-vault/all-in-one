---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, errors, typescript, node, react, nextjs, vite, troubleshooting]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "Searchable catalogue of ~140 TypeScript, Node and web build errors (TS codes, ESM vs CommonJS, module resolution, npm/pnpm installs, node-gyp, Vite, Next.js, hydration, React hooks, CORS, CSP, env vars, Tailwind) with meaning, ranked causes, fix and prevention."
use-when: ["tsc or the editor shows a TS error code", "Node throws ERR_REQUIRE_ESM, ERR_MODULE_NOT_FOUND or 'Cannot use import statement outside a module'", "npm install fails with ERESOLVE, EPERM or node-gyp errors", "a Vite or Next.js build or dev server errors, or hydration fails", "the browser console shows CORS, CSP or mixed-content errors", "Tailwind classes or env vars don't work"]
stack: [typescript, node, npm, pnpm, vite, nextjs, react, tailwind]
level: intermediate
---

# Errors and Fixes - TypeScript, Node and Web Builds

> [!summary] TL;DR: the five you will hit most
> - **TS2322 / TS2345 "Type 'X' is not assignable to type 'Y'"**: read the *last* line of the message (the innermost mismatch). Fix the data shape or narrow the type. Don't cast with `as` to silence it.
> - **ESM vs CommonJS** ("Cannot use import statement outside a module", `ERR_REQUIRE_ESM`, "require is not defined in ES module scope"): pick one. For new Node code set `"type": "module"`, `"module": "NodeNext"` in tsconfig, and write `.js` extensions in relative imports.
> - **npm `ERESOLVE unable to resolve dependency tree`**: a peer dependency doesn't match (usually React or ESLint majors). Upgrade the plugin or pin the host package. `--legacy-peer-deps` is the last resort.
> - **Hydration mismatch** in Next/React: the server and client rendered different HTML. Move `Date`, `Math.random`, `window` and `localStorage` reads into `useEffect`, and fix invalid nesting like `<div>` inside `<p>`.
> - **CORS "No 'Access-Control-Allow-Origin' header"**: the *server* must send CORS headers. You can't fix it in the browser. Set it on the API, or proxy through your own origin.

## Use this note when
- You have a TS error code, a Node error code, an npm/pnpm failure, a Vite/Next build failure, or a browser console error.
- For language basics read [[TypeScript Essentials for Apps]]. For React patterns read [[TypeScript and React Patterns for Websites]]. For runtimes read [[JavaScript Runtimes - Node, Bun and Deno]].
- Security headers and CSP design are in [[Web Security - OWASP Top 10 2025, CSP and Headers]]. Deployment issues are in [[Hosting and Deploying Websites]].

## Contents
1. [TypeScript compiler errors](#1-typescript-compiler-errors)
2. [tsconfig and module settings errors](#2-tsconfig-and-module-settings-errors)
3. [Node ESM vs CommonJS and module resolution](#3-node-esm-vs-commonjs-and-module-resolution)
4. [Node runtime errors](#4-node-runtime-errors)
5. [npm, pnpm and node-gyp](#5-npm-pnpm-and-node-gyp)
6. [Vite](#6-vite)
7. [Next.js and React Server Components](#7-nextjs-and-react-server-components)
8. [React runtime and hooks](#8-react-runtime-and-hooks)
9. [Browser: CORS, CSP, mixed content, loading](#9-browser-cors-csp-mixed-content-loading)
10. [Env vars and Tailwind](#10-env-vars-and-tailwind)
11. [More errors (added 2026-11-28)](#11-more-errors-added-2026-11-28): TS 6/7 deprecations (TS5101/TS5102), TS1479, TS2742, TS1294, Node type-stripping errors, ERR_HTTP_HEADERS_SENT, TLS certificate errors, `ERR_PNPM_IGNORED_BUILDS`, npm E404 for hallucinated packages, "Element type is invalid", `ERR_BLOCKED_BY_CLIENT`

---

## 1. TypeScript compiler errors

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **TS2322** "Type 'string \| undefined' is not assignable to type 'string'." | Value doesn't fit the target type. | 1. Optional value into a required field. 2. Object literal missing/extra props. 3. Union not narrowed. 4. API response typed loosely. | Narrow (`if (!x) throw …`), default (`x ?? ""`), or change the target to accept it. Read the deepest line of the error. | Validate external data at the edge with Zod; types follow. See [[Forms and Validation with React Hook Form and Zod]]. |
| **TS2345** "Argument of type 'X' is not assignable to parameter of type 'Y'." | Same, for a function argument. | 1. `string` passed where a union of literals is wanted (`"sm" \| "lg"`). 2. `null` from `useState(null)` without a type. | Use `as const` on literal objects; type state: `useState<User \| null>(null)`. | Type `useState` when the initial value isn't the full type. |
| **TS2339** "Property 'x' does not exist on type 'Y'." | Accessing an unknown property. | 1. Union not narrowed (property exists on only one member). 2. `{}` or `object` type. 3. DOM element typed as `Element` not `HTMLInputElement`. 4. Typo. | Narrow with `in`, discriminant (`if (r.kind === "ok")`), or `instanceof`; `document.querySelector<HTMLInputElement>("#name")`. | Discriminated unions with a `kind`/`type` field. |
| **TS18047 / TS18048** "'x' is possibly 'null'." / "'x' is possibly 'undefined'." (older: **TS2531/TS2532** "Object is possibly 'null'/'undefined'.") | Strict null checks. | 1. `querySelector`, `find`, `Map.get`, array index with `noUncheckedIndexedAccess`. 2. `useRef(null).current`. | Check first, use `?.`, or `!` only when you've just proven it. | Keep `strict: true`. |
| **TS18046** "'err' is of type 'unknown'." | `catch (err)` is `unknown` under `useUnknownInCatchVariables` (part of `strict`). | Using `err.message` directly. | `err instanceof Error ? err.message : String(err)`. | Helper `toError(e: unknown): Error`. |
| **TS7006** "Parameter 'x' implicitly has an 'any' type." | `noImplicitAny` and no type info. | 1. Callback not contextually typed (`arr.map(function (x) …)` where arr is `any`). 2. Standalone function param. | Annotate; fix the `any` upstream. | `strict: true`; avoid `any` sources. |
| **TS7016** "Could not find a declaration file for module 'x'. '/node_modules/x/index.js' implicitly has an 'any' type. Try `npm i --save-dev @types/x` if it exists or add a new declaration (.d.ts) file containing `declare module 'x';`" | JS package without types. | 1. Package ships no types and `@types/x` not installed. 2. Package has types but `exports` map hides them for your `moduleResolution`. | `npm i -D @types/x`; else add `src/types/x.d.ts` with `declare module "x";` (or proper typings). | Prefer packages with built-in types. |
| **TS7053** "Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '{ a: number; b: number; }'." | Indexing an object with an arbitrary string. | `obj[key]` where `key: string`. | Type the key as `keyof typeof obj`, or the object as `Record<string, number>`. | Use `Map` for dynamic keys. |
| **TS2307** "Cannot find module './x' or its corresponding type declarations." | Import path doesn't resolve for the compiler. | 1. Wrong relative path or case (Linux CI is case-sensitive). 2. Path alias (`@/x`) not in `tsconfig` `paths`. 3. Importing `.css`/`.svg` without a declaration (`declare module "*.svg"`). 4. Package not installed. | Fix the path; add `"paths": { "@/*": ["./src/*"] }`; add `vite-env.d.ts` (`/// <reference types="vite/client" />`). | Match file name case exactly. |
| **TS2304** "Cannot find name 'x'." / **TS2580** "Cannot find name 'process'. Do you need to install type definitions for node? Try `npm i --save-dev @types/node`." | Global not declared. | 1. Missing `@types/node`. 2. `lib` lacks `"DOM"` (`window`, `document`). 3. `types` array in tsconfig limits globals. | Install `@types/node`; add `"lib": ["ES2023", "DOM", "DOM.Iterable"]`; add to `"types"`. | Separate tsconfigs for browser and Node code. |
| **TS2305** "Module '"x"' has no exported member 'Y'." / **TS2614** "Module '"x"' has no exported member 'Y'. Did you mean to use 'import Y from "x"' instead?" | Named vs default export mismatch. | 1. Package changed exports in a major. 2. Default vs named confusion. | Match the export style; check the package's `.d.ts`. | Prefer named exports in your own code. |
| **TS1192** "Module '"x"' has no default export." / **TS1259** "Module '"x"' can only be default-imported using the 'esModuleInterop' flag" | CommonJS module imported with default syntax. | `import express from "express"` without interop. | Set `"esModuleInterop": true` (or use `import * as x`). | Keep `esModuleInterop` on. |
| **TS2554** "Expected 2 arguments, but got 1." | Arity mismatch. | Library signature changed; optional param not marked `?`. | Pass the argument or mark it optional. | None. |
| **TS2741** "Property 'id' is missing in type '{ name: string; }' but required in type 'User'." | Object lacks a required property. | Creating objects before all fields are known. | Add it, or use a separate `NewUser` type (`Omit<User, "id">`). | Separate input and stored types. |
| **TS2353** "Object literal may only specify known properties, and 'colour' does not exist in type 'Props'." | Excess property check (typo guard). | Typo (`colour` vs `color`), or the prop really isn't allowed. | Fix the name or extend the type. | Keep this check; it catches real bugs. |
| **TS2564** "Property 'x' has no initializer and is not definitely assigned in the constructor." | `strictPropertyInitialization`. | Class field set later (DI, lifecycle). | Initialise, make it optional, or `x!: T` if a framework sets it. | Prefer constructor parameters. |
| **TS2769** "No overload matches this call." | None of the overloads fit; the error shows the *last* overload tried. | 1. Wrong event type in `addEventListener`. 2. React component props mismatch. 3. Mixed library versions. | Scroll the message for "Overload 1 of 2" details; fix the argument types. | Hover the function to see overloads. |
| **TS2786** "'X' cannot be used as a JSX component. Its return type 'ReactNode' is not a valid JSX element." | Two different `@types/react` versions in the tree, or an old component type. | 1. Duplicate `@types/react` (monorepo, library pins old types). 2. React 18 types vs React 19 types mix. | `npm ls @types/react`; dedupe with `overrides` (npm) / `pnpm.overrides`; align versions. | One React types version per repo. |
| **TS2367** "This comparison appears to be unintentional because the types '"a"' and '"b"' have no overlap." | Comparison can never be true. | Typo in literal; narrowed earlier. | Fix the literal or logic. | None. |
| **TS2802 / TS2550** "Type 'Set<string>' can only be iterated through when using the '--downlevelIteration' flag or with a '--target' of 'es2015' or higher." / "Property 'at' does not exist on type 'string[]'. Do you need to change your target library? Try changing the 'lib' compiler option to 'es2022' or later." | Target/lib too old. | Old `target: "es5"`. | `"target": "ES2022"`, `"lib": ["ES2023", "DOM"]`. | Modern target; bundler handles older browsers. |
| **TS6133** "'x' is declared but its value is never read." | `noUnusedLocals`/`noUnusedParameters`. | Leftover code. | Remove it, or prefix params with `_`. | Lint auto-fix. |
| **TS1484** "'User' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled." | Type imported as a value. | `import { User } from "./types"`. | `import type { User } from "./types"` or `import { type User }`. | ESLint `consistent-type-imports` auto-fix. |
| **TS2590** "Expression produces a union type that is too complex to represent." / **TS2589** "Type instantiation is excessively deep and possibly infinite." | Type computation blew up. | Huge template literal unions, deep recursive types, some ORM/zod chains. | Simplify the type, add explicit annotations at boundaries, split schemas. | Annotate return types of complex generics. |

---

## 2. tsconfig and module settings errors

| Code / text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **TS2835** "Relative import paths need explicit file extensions in ECMAScript imports when '--moduleResolution' is 'node16' or 'nodenext'. Did you mean './utils.js'?" | Node ESM requires real file extensions. | Writing `import "./utils"` in NodeNext mode. | Write `./utils.js` (yes, `.js` even though the file is `.ts`). Or set `"rewriteRelativeImportExtensions": true` (TS 5.7+) and write `.ts`. | Pick NodeNext for Node, Bundler for Vite/Next. |
| **TS5110** "Option 'module' must be set to 'NodeNext' when option 'moduleResolution' is set to 'NodeNext'." | Mismatched pair. | Copied half a config. | Set both to `NodeNext` (Node) or `"module": "ESNext", "moduleResolution": "Bundler"` (bundlers). | Use the configs below. |
| **TS1378** "Top-level 'await' expressions are only allowed when the 'module' option is set to 'es2022', 'esnext', 'system', 'node16', 'nodenext', or 'preserve', and the 'target' option is set to 'es2017' or higher." | TLA needs modern module output. | `module: "commonjs"`. | Switch to ESM settings. | Same. |
| **TS1343** "The 'import.meta' meta-property is only allowed when the '--module' option is 'es2020', 'es2022', 'esnext', 'system', 'node16', 'node18', or 'nodenext'." | Same family. | CJS output. | Same. | Same. |
| **TS5097** (code **unverified**) "An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled." | `.ts` in import paths. | Following Deno/Bun style. | Enable `allowImportingTsExtensions` (needs `noEmit` or `emitDeclarationOnly`) or `rewriteRelativeImportExtensions`. | Choose one convention. |
| Path alias `@/x` works in the editor, fails at runtime: "Cannot find module '@/lib/db'" | `paths` is types-only. TypeScript doesn't rewrite imports. | Running `tsc` output with Node directly. | Use Node subpath imports (`"imports": { "#lib/*": "./dist/lib/*" }` in package.json, write `#lib/db.js`), or a bundler/tsx that reads `paths`. | Prefer `#` subpath imports for Node packages. |
| `tsc` emits nothing / emits into `src` | Config confusion. | `noEmit: true` (Vite templates) or no `outDir`. | Vite/Next don't need `tsc` to emit; run `tsc --noEmit` for type checks only. | Separate `typecheck` script. |

Not run — check before use.
```jsonc
// tsconfig for a Node 22+ ESM app/CLI (package.json has "type": "module")
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "verbatimModuleSyntax": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "dist",
    "rootDir": "src",
    "types": ["node"]
  }
}
// For Vite/Next (bundler does resolution): "module": "ESNext", "moduleResolution": "Bundler", "noEmit": true, "jsx": "react-jsx" (Vite) / "preserve" (Next)
```

---

## 3. Node ESM vs CommonJS and module resolution

How Node decides: `.mjs` = ESM, `.cjs` = CJS, `.js` = whatever the nearest `package.json` `"type"` says (default CommonJS). See [[JavaScript Runtimes - Node, Bun and Deno]] and [[Package Managers and Build Tools]].

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **SyntaxError: Cannot use import statement outside a module** | Node (or Jest) treated an ESM file as CommonJS. | 1. No `"type": "module"` in package.json. 2. Running `.ts` through a CJS loader. 3. Jest with ESM-only dependency. | Add `"type": "module"` or rename to `.mjs`; use `tsx` to run TS; for tests use Vitest (ESM-native) or configure Jest `transformIgnorePatterns`. | New projects: ESM + Vitest. |
| **Error [ERR_REQUIRE_ESM]: require() of ES Module /x/node_modules/pkg/index.js from /x/app.js not supported.** | CommonJS `require` of an ESM-only package. | 1. Old Node (before 20.19 / 22.12). 2. Package went ESM-only in a major (chalk 5, node-fetch 3, nanoid 4, execa 6…). | Upgrade to Node 22.12+ (where `require(esm)` works for ESM without top-level await); or `const { default: pkg } = await import("pkg")`; or switch your app to ESM; or pin the last CJS major. | Write new code as ESM. |
| **Error [ERR_REQUIRE_ASYNC_MODULE]: require() cannot be used on an ESM graph with top-level await. Use import() instead.** | `require(esm)` works, but not when the module uses top-level await. | ESM dependency with TLA. | Use `await import()`. | Same. |
| **ReferenceError: require is not defined in ES module scope, you can use import instead** | Using `require` in an ESM file. | Old snippets. | `import x from "x"`; for JSON or dynamic needs use `createRequire(import.meta.url)`. | Same. |
| **ReferenceError: __dirname is not defined in ES module scope** | CJS globals don't exist in ESM. | Old path code. | `import.meta.dirname` and `import.meta.filename` (Node 20.11+), or `path.dirname(fileURLToPath(import.meta.url))`. | Same. |
| **Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/app/dist/utils' imported from /app/dist/index.js** | ESM needs the full file path. | 1. Missing `.js` extension in compiled output. 2. Directory import (`./lib` meaning `./lib/index.js`). | Write `./utils.js` and `./lib/index.js` in source (NodeNext enforces this). | `moduleResolution: NodeNext`. |
| **Error [ERR_UNSUPPORTED_DIR_IMPORT]: Directory import '/x/lib' is not supported resolving ES modules** | Same, directory form. | `import "./lib"`. | Import the file. | Same. |
| **Error [ERR_PACKAGE_PATH_NOT_EXPORTED]: Package subpath './lib/x' is not defined by "exports" in /x/node_modules/pkg/package.json** | The package's `exports` map hides that deep path. | 1. Deep import from internals. 2. Old tutorial for a previous version. | Import from the public entry (`"pkg"` or a listed subpath). | Never deep-import package internals. |
| **SyntaxError: The requested module 'pkg' does not provide an export named 'x'** | Named import from a CommonJS module Node can't statically analyse. | CJS package with dynamic `module.exports`. | `import pkg from "pkg"; const { x } = pkg;`. | Same. |
| **TypeError [ERR_IMPORT_ATTRIBUTE_MISSING]: Module "file:///x/data.json" needs an import attribute of "type: json"** | JSON imports need an attribute in ESM. | `import data from "./data.json"`. | `import data from "./data.json" with { type: "json" };` | Or read with `fs` and `JSON.parse`. |
| **TypeError [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension ".ts" for /x/src/index.ts** | Node can't run that TS. | 1. Node too old for built-in type stripping. 2. TS uses features stripping can't handle (`enum`, `namespace`, parameter properties) without `--experimental-transform-types`. | Use `tsx src/index.ts`, or Node 22.18+/23.6+ with erasable-only syntax (**unverified** exact versions), or compile with `tsc` first. | Prefer `erasableSyntaxOnly: true` (TS 5.8+) if you want to run TS natively. |
| **Error: Cannot find module 'x'** (code `MODULE_NOT_FOUND`, CJS) | `require` can't resolve. | 1. Not installed / wrong folder. 2. pnpm strict layout: dependency not declared in *this* package. 3. Case mismatch on Linux. | Install it in the package that uses it; `pnpm add x --filter app`. | Never rely on hoisted phantom dependencies. |

---

## 4. Node runtime errors

| Error text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **Error: listen EADDRINUSE: address already in use :::3000** | Port taken. | 1. Old dev server still running. 2. Another app. | Windows: `Get-NetTCPConnection -LocalPort 3000 \| Select OwningProcess` then `Stop-Process -Id <pid>`; or change port. | Kill dev servers on exit; use `--port` flags. |
| **Error: connect ECONNREFUSED ::1:5432** (or `127.0.0.1`) | Nothing listening at that address. | 1. Service not running. 2. `localhost` resolved to IPv6 `::1` (Node 17+ default order) but the server only listens on IPv4. | Start the service; use `127.0.0.1` explicitly, or make the server listen on both. | Use explicit `127.0.0.1` in dev configs. |
| **TypeError: fetch failed** (cause: `ECONNREFUSED`, `ENOTFOUND`, `UND_ERR_CONNECT_TIMEOUT`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`) | Node's built-in fetch (undici) wraps the real error in `cause`. | Same network causes; corporate proxy; self-signed cert. | Log `err.cause`. For corporate CAs, `NODE_EXTRA_CA_CERTS=path\to\ca.pem`. Never set `NODE_TLS_REJECT_UNAUTHORIZED=0` in production. | Always log `cause`. |
| **FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory** | V8 heap full. | 1. Big build (Next/TS type-check). 2. Leak in a long-running process. 3. Loading a huge JSON. | `NODE_OPTIONS=--max-old-space-size=4096` (MB) for builds; stream data; profile with `--inspect` heap snapshots. | Split builds; watch memory in CI. |
| **Error: error:0308010C:digital envelope routines::unsupported** (`ERR_OSSL_EVP_UNSUPPORTED`) | Old webpack 4 hashing (MD4) on Node 17+ OpenSSL 3. | Old CRA/webpack 4 project. | Upgrade webpack/react-scripts, or migrate to Vite. `NODE_OPTIONS=--openssl-legacy-provider` as a stopgap. | Don't start new CRA projects. |
| **[UnhandledPromiseRejection: This error originated either by throwing inside of an async function without a catch block, or by rejecting a promise which was not handled with .catch().]** then exit | Node 15+ crashes on unhandled rejections. | Missing `await` or `.catch`. | Add `await`/try-catch; add a top-level `process.on("unhandledRejection", …)` logger. | ESLint `@typescript-eslint/no-floating-promises`. |
| **Error: EMFILE: too many open files** | File descriptor limit. | File watchers on huge folders; opening files in a loop without closing. | Limit watch globs; use `graceful-fs`; close handles. | Exclude `node_modules` from watchers. |
| **Error: ENOENT: no such file or directory, open 'x'** | Path wrong at runtime. | Relative path resolved from `process.cwd()`, not the script. | Resolve from `import.meta.dirname`. | Same. |

---

## 5. npm, pnpm and node-gyp

See [[Package Managers and Build Tools]].

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **npm error code ERESOLVE** "ERESOLVE unable to resolve dependency tree … Could not resolve dependency: peer react@"^18" from some-lib@2.1.0" | A package's `peerDependencies` range excludes the version you have. | 1. React 19 with libraries that declare `^18`. 2. ESLint 9 with plugins declaring `^8`. 3. Mixed majors after a partial upgrade. | Upgrade the library to a version that supports your host version; or pin the host; or add `"overrides": { "some-lib": { "react": "$react" } }`. `npm install --legacy-peer-deps` only if you've checked it works. | Upgrade framework majors together; check peer ranges before upgrading. |
| **npm warn ERESOLVE overriding peer dependency** | Same, non-fatal. | Same. | Same, when it matters. | Same. |
| **npm warn EBADENGINE Unsupported engine { package: 'x', required: { node: '>=20' }, current: { node: 'v18…' } }** | Your Node is outside the package's `engines`. | Old Node. | Upgrade Node (use fnm/nvm-windows/Volta); set `"engines"` and `.nvmrc`/`.node-version` in your repo. | `engine-strict=true` in `.npmrc` for apps. |
| **npm error code EPERM** "operation not permitted, rename/unlink 'C:\…\node_modules\…'" | Windows file lock. | 1. Editor/dev server/AV holding files. 2. OneDrive syncing the project folder. 3. Path too long. | Stop dev servers, close the editor, retry; move the repo out of OneDrive (e.g. `C:\dev\`); `git config --system core.longpaths true`. | Keep repos outside synced folders. |
| **npm error code EINTEGRITY** "sha512-… integrity checksum failed when using sha512" | Downloaded tarball doesn't match the lockfile hash. | Corrupt cache; lockfile from a different registry. | `npm cache verify` (or `npm cache clean --force`), delete `node_modules`, `npm ci`. | Same registry for everyone. |
| **npm error code ETARGET** "No matching version found for x@^9.9.9." | Version doesn't exist. | Typo; private registry behind. | Fix version; check `npm view x versions`. | None. |
| **npm error code E401 / E403 / ENEEDAUTH** | Registry auth failed. | Expired token in `.npmrc`; private scope without login. | `npm login --scope=@org`; token via env var `${NPM_TOKEN}` in `.npmrc`. | Never commit tokens. |
| **npm ci** "`npm ci` can only install packages when your package.json and package-lock.json … are in sync." | Lockfile out of date. | Edited `package.json` without reinstalling. | Run `npm install` locally and commit the lockfile. | CI uses `npm ci`; humans run `npm install`. |
| **npm error ERESOLVE** "Could not resolve dependency: peer typescript@">=4.8.4 <6.1.0" from typescript-eslint@8.74.0" | typescript-eslint doesn't accept TypeScript 7. | `npm i -D typescript` now installs 7.x (7.0.2 on 2026-12-01). | `npm i -D typescript@6`, or alias: `"typescript": "npm:@typescript/typescript6@^6.0.2"` + `"@typescript/native": "npm:typescript@^7.0.2"` ([[TypeScript Essentials for Apps]]). Don't use `--legacy-peer-deps`: ESLint then fails with the next row's error. | Pin the TypeScript major in `package.json`. |
| **typescript-eslint does not support TS 7.0.** (ESLint crashes with "Oops! Something went wrong!") | typescript-eslint found TypeScript 7 under the name `typescript`. | Peer check bypassed (`--legacy-peer-deps`, pnpm peer warnings ignored), or TS upgraded after install. | Same fix as above; reproduced on 2026-12-01 with typescript-eslint 8.74.0 and TypeScript 7.0.2. | Same. |
| **ERR_PNPM_PEER_DEP_ISSUES** "Unmet peer dependencies" | pnpm's strict peer check. | Same as ERESOLVE. | Same fixes; `pnpm.peerDependencyRules.allowedVersions` in package.json. | Same. |
| **ERR_PNPM_OUTDATED_LOCKFILE** "Cannot install with "frozen-lockfile" because pnpm-lock.yaml is not up to date with package.json" | CI frozen install. | Lockfile not committed. | `pnpm install` locally, commit. | Same. |
| **pnpm: "Cannot find module 'x'" only under pnpm** | Phantom dependency: code imports a package it didn't declare. | Worked under npm's hoisting. | Add it to that package's dependencies. | Lint `import/no-extraneous-dependencies`. |
| **gyp ERR! find VS** "Could not find any Visual Studio installation to use" | node-gyp needs a C++ toolchain to build a native addon. | No VS Build Tools with C++. | Install **Visual Studio Build Tools** with "Desktop development with C++" (`winget install Microsoft.VisualStudio.2022.BuildTools` then add the workload). | Prefer packages with prebuilt binaries (e.g. `better-sqlite3` publishes prebuilds for common Node versions). |
| **gyp ERR! find Python** / "ModuleNotFoundError: No module named 'distutils'" | node-gyp can't find Python, or an old node-gyp on Python 3.12+ (distutils removed). | Old node-gyp bundled with old npm. | Install Python 3; upgrade npm/node-gyp (node-gyp 10+ doesn't need distutils). | Keep Node/npm current. |
| **gyp ERR! build error / "MSB8036: The Windows SDK version X was not found"** | C++ toolchain present, SDK missing. | Build Tools without a Windows SDK. | Add a Windows 10/11 SDK component in the VS Installer. | Same. |
| **"Module did not self-register" / "was compiled against a different Node.js version using NODE_MODULE_VERSION 115. This version of Node.js requires NODE_MODULE_VERSION 127."** | Native addon built for another Node/Electron ABI. | Switched Node versions; Electron vs Node ABI. | `npm rebuild`; for Electron use `@electron/rebuild`. | Pin Node with `.node-version`. |

---

## 6. Vite

| Error text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **[vite] Internal server error: Failed to resolve import "./Foo" from "src/App.tsx". Does the file exist?** | Dev server can't find the file. | 1. Case mismatch (`foo.tsx` vs `Foo`). 2. Alias not in `vite.config` `resolve.alias` (tsconfig `paths` isn't read by Vite unless you add `vite-tsconfig-paths`). | Fix the case; add the alias or the plugin. | Same as TS2307. |
| **[vite]: Rollup failed to resolve import "x" from "src/y.ts". This is most likely unintended because it can break your application at runtime.** | Build can't resolve a bare import. | 1. Package not installed (works in dev from cache). 2. Node-only package in browser code. | Install it; move Node code to the server. | `npm ci` before builds. |
| **504 (Outdated Optimize Dep)** in the browser, or "The file does not exist at … node_modules/.vite/deps/x.js" | Pre-bundled deps cache is stale. | Dependency changed while the server ran; branch switch. | Stop server, delete `node_modules/.vite`, restart (or `vite --force`). | Restart dev server after installs. |
| **Uncaught ReferenceError: process is not defined** (browser) | `process.env` doesn't exist in the browser. | Code or library reads `process.env.X`. | Use `import.meta.env.VITE_X`; for libraries, `define: { "process.env.NODE_ENV": JSON.stringify(mode) }`. | Client env only via `VITE_` vars. |
| **"(!) Some chunks are larger than 500 kB after minification."** | Warning, not an error. | Large dependencies in one bundle. | Lazy-load routes (`React.lazy`), `build.rollupOptions.output.manualChunks`. | Check with `rollup-plugin-visualizer`. See [[Web Performance and Core Web Vitals]]. |
| **[plugin:vite:css] [postcss] It looks like you're trying to use `tailwindcss` directly as a PostCSS plugin.** | Tailwind v4 moved the PostCSS plugin. | v3-style `postcss.config` with v4. | Use `@tailwindcss/vite` plugin in Vite (preferred) or `@tailwindcss/postcss`. See §10. | Follow the v4 install guide. |
| **"The CJS build of Vite's Node API is deprecated."** | Vite config loaded as CJS (Vite 5 warning). | `vite.config.js` in a CJS package. | Rename to `vite.config.mts` or set `"type": "module"`. Newer Vite versions dropped the CJS API (**unverified** which version). | ESM everywhere. |
| Blank page after deploy, console: **"Failed to load module script: Expected a JavaScript module script but the server responded with a MIME type of "text/html"."** | The JS file URL returned your `index.html`. | 1. Wrong `base` for a subfolder deploy (GitHub Pages `/repo/`). 2. SPA fallback rewrites `/assets/*` too. | Set `base: "/repo/"`; exclude assets from the SPA rewrite. | Preview with `vite preview` before deploying. |

---

## 7. Next.js and React Server Components

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **Hydration failed because the server rendered HTML didn't match the client.** (React 19) / "Text content does not match server-rendered HTML." (React 18) / "A tree hydrated but some attributes of the server rendered HTML didn't match the client properties." | Server HTML ≠ first client render. | 1. Non-deterministic values in render: `Date.now()`, `new Date().toLocaleString()`, `Math.random()`, `crypto.randomUUID()`. 2. `typeof window !== "undefined"` branches in render. 3. Reading `localStorage`/theme during render. 4. Invalid HTML nesting (`<div>` in `<p>`, `<a>` in `<a>`, `<tr>` without `<tbody>`). 5. Browser extensions editing the DOM (Grammarly, translators). 6. Server/client locale or time-zone difference. | Move client-only values into `useEffect`/`useState` after mount; use `useId()` for ids; fix nesting; for unavoidable differences (timestamps) use `suppressHydrationWarning` on that element only; for client-only widgets use `dynamic(() => import("./X"), { ssr: false })` in a Client Component. | Render-pure components. Test in a private window without extensions. |
| **"You're importing a component that needs `useState`. This React Hook only works in a Client Component. To fix, mark the file (or its parent) with the `"use client"` directive."** | Hooks used in a Server Component (App Router default). | New file without `"use client"`. | Add `"use client"` at the top of the interactive component, keep pages as Server Components. | Push `"use client"` down to leaf components. |
| **"Event handlers cannot be passed to Client Component props."** / "Functions cannot be passed directly to Client Components unless you explicitly expose it by marking it with "use server"." | Server Component passing `onClick` or a function. | Interactive code in a server file. | Move the handler into a Client Component; for mutations use Server Actions (`"use server"`). | Same. |
| **"Only plain objects, and a few built-ins, can be passed to Client Components from Server Components. Classes or null prototypes are not supported."** | Props must be serialisable. | Passing class instances (ORM models, `Decimal`, `Map`). | Map to plain objects/DTOs first. | DTO layer between DB and UI. |
| **"Module not found: Can't resolve 'fs'"** (or `child_process`, `net`) | Node-only module ended up in a client bundle. | Server utility imported from a Client Component. | Keep server code in server-only files; add `import "server-only";` at the top of them so mistakes fail the build. | `server-only` package on every DB/secret module. |
| **"Dynamic server usage: Route /x couldn't be rendered statically because it used `cookies`."** | Next tried to prerender a route that reads request data. | `cookies()`/`headers()`/`searchParams` in a page Next assumed was static. | `export const dynamic = "force-dynamic"`, or move request reads into a Suspense-wrapped part. | Decide static vs dynamic per route. |
| **"useSearchParams() should be wrapped in a suspense boundary at page "/x"."** | Build-time bailout warning/error for client-side search params. | `useSearchParams` in a statically rendered page. | Wrap that component in `<Suspense fallback={…}>`. | Same. |
| **"Route "/x/[id]" used `params.id`. `params` should be awaited before using its properties."** | Next 15+: `params`, `searchParams`, `cookies()`, `headers()` are async. | Next 14 code on 15/16. | `const { id } = await params;` (run the Next codemod `npx @next/codemod@latest next-async-request-api`). | Follow upgrade guides per major. |
| **"Invalid src prop (https://cdn.x.com/a.png) on `next/image`, hostname "cdn.x.com" is not configured under images in your `next.config.js`"** | Remote images must be allow-listed. | New image host. | Add `images.remotePatterns: [{ protocol: "https", hostname: "cdn.x.com" }]`. | Keep the list tight. |
| **"Error: NEXT_REDIRECT"** caught in your try/catch | `redirect()` works by throwing. | Wrapping `redirect()` in try/catch. | Call `redirect()` outside try/catch, or rethrow it. | Same. |
| **Build OK locally, fails on Vercel/CI: "Type error: …"** | `next build` type-checks; local `next dev` doesn't block on types. | Ignored editor errors. | Run `tsc --noEmit` in CI and before pushing. | Pre-push type-check. |

---

## 8. React runtime and hooks

| Error text | Means | Usual causes | Fix | Prevent |
|---|---|---|---|---|
| **"Invalid hook call. Hooks can only be called inside of the body of a function component."** | A hook ran outside a component, or React is duplicated. | 1. Hook in a normal function or class. 2. Two copies of React (linked library, monorepo). 3. Mismatched `react` and `react-dom` versions. | Call hooks only in components/custom hooks; `npm ls react` and dedupe; align versions. | One React per bundle. |
| **"Rendered more hooks than during the previous render."** / "Rendered fewer hooks than expected. This may be caused by an accidental early return statement." | Hook order changed between renders. | Hook after an early `return` or inside `if`/loop. | Move all hooks to the top, before any return. | ESLint `react-hooks/rules-of-hooks` as an error. |
| **ESLint "React Hook "useX" is called conditionally. React Hooks must be called in the exact same order in every component render."** | Same, caught by lint. | Same. | Same. | Same. |
| **ESLint react-hooks/exhaustive-deps "React Hook useEffect has a missing dependency: 'x'."** | Effect reads a value not in its deps (stale closure risk). | Omitted deps to avoid re-running. | Add the dep; if that loops, move the function inside the effect, memoise with `useCallback`, or rethink whether it's an effect at all. | Most "sync state" effects should be derived values instead. |
| **"Too many re-renders. React limits the number of renders to prevent an infinite loop."** | `setState` during render. | `onClick={setOpen(true)}` instead of `onClick={() => setOpen(true)}`. | Pass a function. | Same. |
| **"Maximum update depth exceeded. This can happen when a component calls setState inside useEffect, but useEffect either doesn't have a dependency array, or one of the dependencies changes on every render."** | Effect → setState → effect loop. | Object/array dependency recreated each render. | Memoise the dependency, compare before setting, or compute without an effect. | Avoid object literals in deps. |
| **"Warning: Each child in a list should have a unique "key" prop."** | Missing or duplicate keys. | `map` without `key`, or `key={index}` with reordering. | Stable ids: `key={item.id}`. | Always give items ids. |
| **"Cannot update a component (`Parent`) while rendering a different component (`Child`)."** | Child calls parent's setState during render. | Callback prop invoked in render body. | Call it in an event or effect. | Same. |
| **"A component is changing an uncontrolled input to be controlled."** | `value` went from `undefined` to a string. | Initial state `undefined`. | Initialise with `""`. | Type state as `string`. |
| **"Objects are not valid as a React child (found: object with keys {id, name})."** | Rendering an object directly. | `{user}` instead of `{user.name}`; rendering a `Date`. | Render a field or `String(x)`. | None. |
| Effect runs twice in development | Not an error: StrictMode double-invokes effects to find missing cleanup. | Expected behaviour (dev only). | Write cleanup functions; don't remove StrictMode. | Same. |

---

## 9. Browser: CORS, CSP, mixed content, loading

See [[Web Security - OWASP Top 10 2025, CSP and Headers]] and [[Node and TypeScript APIs with Hono and Fastify]].

| Console text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"Access to fetch at 'https://api.x.com/data' from origin 'http://localhost:5173' has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present on the requested resource."** | The API didn't allow your origin. | 1. API has no CORS config. 2. API errored (500/404) and the error response lacks CORS headers. 3. Wrong URL hits a different server. | Configure CORS on the server (allow exact origins); in dev, proxy via Vite `server.proxy` or Next rewrites so the browser sees same-origin. | Same origin in prod (API under `/api`), CORS only for real third parties. |
| **"Response to preflight request doesn't pass access control check: It does not have HTTP ok status."** | The `OPTIONS` preflight failed. | 1. Server/router doesn't handle `OPTIONS`. 2. Auth middleware rejects `OPTIONS` (no token on preflight). | Handle `OPTIONS` before auth, return 204 with CORS headers. | Use the framework's CORS middleware first in the pipeline. |
| **"The value of the 'Access-Control-Allow-Origin' header in the response must not be the wildcard '*' when the request's credentials mode is 'include'."** | Cookies need an exact origin. | `credentials: "include"` + `*`. | Echo the specific allowed origin, add `Access-Control-Allow-Credentials: true`, and `Vary: Origin`. | Allow-list origins. |
| **"Request header field authorization is not allowed by Access-Control-Allow-Headers in preflight response."** | Custom header not allowed. | `Authorization`/`Content-Type: application/json` not listed. | Add them to `Access-Control-Allow-Headers`. | Same. |
| **"Refused to execute inline script because it violates the following Content Security Policy directive: "script-src 'self'". Either the 'unsafe-inline' keyword, a hash ('sha256-…'), or a nonce ('nonce-…') is required to enable inline execution."** | CSP blocked inline JS. | 1. Inline `<script>` or `onclick=""`. 2. Analytics snippet. 3. Framework inline bootstrap without nonce. | Move to files, or use nonces (Next middleware can set them) or the hash the message prints. Don't add `'unsafe-inline'`. | Build CSP from day one; start with `Content-Security-Policy-Report-Only`. |
| **"Refused to load the script 'https://cdn.x.com/a.js' because it violates the following Content Security Policy directive: "script-src 'self'"."** / "Refused to connect to 'https://api.x.com' because it violates … "connect-src 'self'"" / "Refused to load the image …" | Source not allow-listed for that directive. | New CDN/API/image host. | Add the exact origin to the right directive (`script-src`, `connect-src`, `img-src`, `font-src`, `frame-src`). | Keep a commented list of third parties. |
| **"Refused to evaluate a string as JavaScript because 'unsafe-eval' is not an allowed source of script…"** | `eval`/`new Function` blocked. | Dev builds (source maps/HMR) or old libraries. | Allow only in dev CSP; replace the library in prod. | Separate dev/prod CSP. |
| **"Mixed Content: The page at 'https://x.com/' was loaded over HTTPS, but requested an insecure resource 'http://api.x.com/'. This request has been blocked; the content must be served over HTTPS."** | HTTP request from an HTTPS page. | Hard-coded `http://` URL in env/config. | Use `https://` or relative URLs. | `upgrade-insecure-requests` CSP directive. |
| **"Uncaught SyntaxError: Unexpected token '<'"** / **"SyntaxError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON"** | Got HTML where JS/JSON was expected. | 1. Fetch URL wrong, server returned the SPA `index.html` or an error page. 2. Base path wrong. | Check the Network tab response; fix the URL; return JSON errors from APIs. | Check `res.ok` and `content-type` before `res.json()`. |
| **404 on refresh of `/settings`** on a static host | SPA route isn't a real file. | No history fallback. | Add a rewrite to `index.html` (Netlify `_redirects`, Vercel `rewrites`, Cloudflare Pages SPA mode). | See [[Hosting and Deploying Websites]]. |
| **"ResizeObserver loop completed with undelivered notifications."** | Usually harmless. | Layout changes inside a ResizeObserver callback. | Ignore in error trackers, or defer work with `requestAnimationFrame`. | Filter it in Sentry. |
| Old version still showing after deploy | Cached assets or service worker. | 1. PWA service worker serving old cache. 2. `index.html` cached by CDN. | Short cache on `index.html`, long cache on hashed assets; SW update flow (`skipWaiting` + prompt). | [[PWAs and Installable Web Apps]]. |

Not run — check before use.
```ts
// vite.config.ts: dev proxy so the browser talks to the same origin (no CORS in dev)
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: true },
    },
  },
});
```

---

## 10. Env vars and Tailwind

| Symptom / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **`import.meta.env.API_URL` is `undefined`** (Vite) | Only `VITE_`-prefixed vars reach client code. | 1. Missing prefix. 2. `.env` file in the wrong folder (must be next to `vite.config` or set `envDir`). 3. Server not restarted after editing `.env`. | Rename to `VITE_API_URL`; restart. Add types in `vite-env.d.ts` (`interface ImportMetaEnv { readonly VITE_API_URL: string }`). | Validate env at startup with Zod. |
| **`process.env.API_URL` is `undefined` in the browser** (Next) | Only `NEXT_PUBLIC_` vars are inlined into client bundles, at build time. | 1. Missing prefix. 2. Var set in the host *after* the build (it's baked in at build). 3. Dynamic access `process.env[name]` isn't replaced. | Use `NEXT_PUBLIC_API_URL`, rebuild after changing; access it literally. Server-only secrets stay unprefixed. | Never put secrets in `NEXT_PUBLIC_`/`VITE_` vars; they ship to every visitor. See [[Secure Coding Quick Checks by Stack]]. |
| Env works locally, empty on the host | Host doesn't read your `.env` file (it's git-ignored). | Not set in the host's dashboard for that environment (Preview vs Production). | Add vars in the host settings, then redeploy. | Keep a committed `.env.example` with placeholders like `YOUR_API_KEY`. |
| **Tailwind classes have no effect** (v4) | CSS for those classes wasn't generated, or the stylesheet isn't loaded. | 1. CSS entry lacks `@import "tailwindcss";` (v3's `@tailwind base/components/utilities` lines are gone). 2. Using `tailwind.config.js` options without `@config "./tailwind.config.js";` (v4 is CSS-first, uses `@theme`). 3. Dynamic class names: `` `bg-${color}-500` `` can't be detected. 4. Classes in files outside auto-detection (packages in `node_modules`, a sibling workspace). 5. The CSS file isn't imported in your entry/layout. | Fix the import; move theme to `@theme { --color-brand: … }`; map dynamic values to full class names (`const bg = { red: "bg-red-500", … }`); add `@source "../packages/ui";`; import `./index.css` in `main.tsx`/`layout.tsx`. | See [[Tailwind CSS v4 and Component Libraries]]. |
| **Class present in DOM, style overridden** | Specificity/cascade-layer conflict. | 1. Unlayered global CSS beats Tailwind's `@layer utilities`. 2. Component library styles. | Put your global CSS in `@layer base`/`components`; use the `!` important modifier sparingly (v4 syntax: `bg-red-500!`). | Avoid unlayered global CSS. |
| **"Unknown at rule @tailwind / @theme / @apply"** (editor warning) | VS Code's CSS linter doesn't know Tailwind. | Plain CSS language mode. | Install the Tailwind CSS IntelliSense extension and set files to "Tailwind CSS" language mode. | Same. |
| **Dark mode classes (`dark:`) never apply** | v4 default `dark:` uses `prefers-color-scheme`. | You toggle a `.dark` class instead. | Add `@custom-variant dark (&:where(.dark, .dark *));`. | Decide media vs class strategy up front. |

Not run — check before use.
```css
/* src/index.css: Tailwind v4 */
@import "tailwindcss";
@source "../../packages/ui/src";            /* scan a sibling workspace */
@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --color-brand: oklch(0.72 0.19 150);      /* use as bg-brand, text-brand */
  --font-display: "Inter", sans-serif;
}
```

## 11. More errors (added 2026-11-28)

Same format as above. Written from knowledge on 2026-11-28 (pnpm 12 entry confirmed by the template build checks); search by code, since wording drifts between versions.

### TypeScript compiler and config

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **TS5101** "Option 'baseUrl' is deprecated and will stop functioning in TypeScript 7.0. Specify compilerOption '"ignoreDeprecations": "6.0"' to silence this error." | TS 6.0 deprecated an option that TS 7 removes. | 1. `baseUrl` used only for `paths`. 2. `"moduleResolution": "node"` (node10). 3. `"target": "ES5"`, `outFile`, `"module": "AMD"/"UMD"/"System"`. | Drop `baseUrl` (`paths` works without it, relative to the tsconfig), use `"moduleResolution": "NodeNext"` or `"Bundler"`, target ES2022+. `ignoreDeprecations` only buys time on 6.x. | Re-check tsconfig on every TS major; copy from [[Cookbook - TypeScript and Node Everyday Tasks]]. |
| **TS5102** "Option 'X' has been removed. Please remove it from your configuration." | The option is gone in this TS version (7.x for the 6.0 deprecations). | Same as TS5101 after upgrading to TS 7. | Remove or replace the option as above. | Pin `typescript` exactly (`-E`) and upgrade on purpose. |
| **TS1479** "The current file is a CommonJS module whose imports will produce 'require' calls; however, the referenced file is an ECMAScript module and cannot be imported with 'require'. Consider writing a dynamic 'import("pkg")' call instead." | Under `NodeNext`, this file is CJS (no `"type": "module"`, or `.cts`) and imports an ESM-only package. | 1. Missing `"type": "module"` in `package.json`. 2. File named `.cts`. | Add `"type": "module"` (or rename to `.mts`); or `await import("pkg")`. Node 22.12+/20.19+ can `require()` sync ESM, but TS still flags it unless `module` is `node20`/`nodenext` with a recent TS (**unverified**). | Start every Node package as ESM. |
| **TS2742** "The inferred type of 'router' cannot be named without a reference to '.pnpm/@trpc+server@11.x/node_modules/@trpc/server'. This is likely not portable. A type annotation is necessary." | `declaration: true` needs to write a type that lives in a transitive dependency. | 1. Library or monorepo package exporting an inferred type from a dependency it doesn't list directly. 2. pnpm's strict `node_modules`. | Add an explicit return/type annotation, or add the package to the exporting package's own `dependencies`. | Annotate exported functions in packages built with `declaration`. |
| **TS1294** "This syntax is not allowed when 'erasableSyntaxOnly' is enabled." | You used TS-only runtime syntax (`enum`, `namespace`, parameter properties, `import x = require`) in a project meant to run with Node type stripping. | 1. `enum Plan { Pro }`. 2. `constructor(private readonly db: Db)`. | Use `as const` objects + union types instead of `enum`; write fields out explicitly. | Keep `erasableSyntaxOnly: true` in Node projects run with `node file.ts`. |
| **TS2774** "This condition will always return true since this function is always defined. Did you mean to call it instead?" | `if (isReady)` where `isReady` is a function. | 1. Forgot `()`. 2. Checking an optional callback that isn't typed optional. | Call it (`if (isReady())`) or type it as optional (`onDone?: () => void`). | Name booleans `isX`, functions `checkX`/`getX`. |
| **TS2448** "Block-scoped variable 'config' used before its declaration." | A `const`/`let` is read before the line that declares it (temporal dead zone). | 1. Circular imports. 2. Function hoisting order in a module. | Move the declaration up, or break the import cycle. | Avoid barrel files inside apps (cycles). |

### Node runtime

| Code / text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode** | `node file.ts` strips types only; it can't transform `enum`, `namespace` or parameter properties. | 1. `enum` in a file run directly. 2. AI-written code using parameter properties. | Replace with erasable syntax (see TS1294), or run with `tsx`, or build with `tsc` first. | Turn on `erasableSyntaxOnly`. |
| **Error [ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING]: Stripping types is currently unsupported for files under node_modules** | A dependency ships `.ts` source and Node won't strip it. | 1. Workspace package linked into `node_modules` with `"main": "src/index.ts"`. | Build the package to `.js` (`tsc -b`), or point `exports` at built files; in monorepos, run through `tsx` or a bundler. | Packages publish JavaScript plus `.d.ts`, never raw `.ts`. |
| **Error [ERR_HTTP_HEADERS_SENT]: Cannot set headers after they are sent to the client** | A handler responded twice. | 1. Missing `return` after `res.end()`/`send()`. 2. Async error handler responds after a response already went out. | `return send(res, …)` everywhere; check `res.headersSent` in error handlers. | One exit path per handler; frameworks (Hono, Fastify) make this harder to get wrong. |
| **TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument must be of type string. Received undefined** | A Node API got `undefined`. | 1. Missing env var (`process.env.DATA_DIR`). 2. Wrong destructuring of options. | Parse env with Zod at start-up so it fails with a clear message. | Never pass `process.env.X` straight into APIs. |
| **Error: socket hang up** (`code: 'ECONNRESET'`) | The other side closed the connection mid-request. | 1. Server timeout or crash. 2. Keep-alive socket reused after the server closed it. 3. Proxy/firewall cut it. | Retry idempotent requests with backoff; check the server's logs and timeouts. | Use the retry recipe; set server `keepAliveTimeout` above the load balancer's idle timeout. |
| **Error: self-signed certificate in certificate chain** (`SELF_SIGNED_CERT_IN_CHAIN`) / **unable to get local issuer certificate** (`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`) | TLS can't verify the server's certificate chain. | 1. Corporate proxy or antivirus doing HTTPS inspection. 2. Dev server with a self-signed cert. | Point Node at the extra CA: `NODE_EXTRA_CA_CERTS=C:\certs\corp-root.pem`, or `node --use-system-ca` (Node 23.8+/22.15+, **unverified**). Never `NODE_TLS_REJECT_UNAUTHORIZED=0` in anything you ship. | Document the CA setup in the README for work machines. |

### npm, pnpm and package installs

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **ERR_PNPM_IGNORED_BUILDS** (pnpm 12; pnpm 10–11 printed "Ignored build scripts: esbuild. Run "pnpm approve-builds" to pick which dependencies should be allowed to run scripts.") | pnpm blocks dependency install scripts unless you allow them. | 1. `esbuild`, `sharp`, `workerd`, `@swc/core`, `better-sqlite3` need postinstall scripts. | List them in `pnpm-workspace.yaml`: `allowBuilds:` then `esbuild: true` etc. (pnpm 10–11 used `onlyBuiltDependencies`). Confirmed in the [[Template - Astro Marketing Site]] and [[Template - Discord Bot]] build checks. | Keep the allow-list short and reviewed; it's a supply-chain control ([[Dependency and Supply-Chain Hygiene]]). |
| **npm error code E404** "404 Not Found - GET https://registry.npmjs.org/react-hooks-toolkit-pro - Not found" | The package doesn't exist. | 1. **An AI invented the package name** (hallucination). 2. Typo. 3. Private package without auth. | Search npmjs.com for the real package; if it's an AI suggestion, assume it's fake until proven. | Never `npm install` a name you haven't looked up — attackers register hallucinated names ("slopsquatting"). See [[Reviewing AI-Generated Code Checklist]]. |
| **ERR_PNPM_BAD_PM_VERSION** "This project is configured to use 11.x of pnpm. Your current pnpm is v12.x" | `packageManager` in `package.json` pins a different pnpm. | 1. Upgraded pnpm globally. 2. Teammate/CI on another version. | Update `"packageManager": "pnpm@12.x.y"` deliberately, or install the pinned version. | Pin `packageManager` and use the same pnpm in CI (`pnpm/action-setup` reads it). |
| **"corepack: command not found"** or `packageManager` ignored | Node 25+ no longer bundles Corepack (**unverified** exact version). | 1. Fresh Node 26 install following an old guide that says `corepack enable`. | `npm install -g corepack` then `corepack enable`, or install pnpm directly (`npm i -g pnpm`, winget `pnpm.pnpm`). | Note the pnpm install method in the README. |
| **npm error code EACCES** "permission denied, mkdir '/usr/local/lib/node_modules/x'" | Global install into a root-owned folder (macOS/Linux). | 1. Node installed from a system package. | Use a version manager (fnm, nvm, Volta) so globals live in your home folder; don't `sudo npm`. | Prefer `npx`/`pnpm dlx` over global installs. |

### React, Next.js and the browser

| Error text | Means | Usual causes (ranked) | Fix | Prevent |
|---|---|---|---|---|
| **"Element type is invalid: expected a string (for built-in components) or a class/function (for composite components) but got: undefined."** | You rendered something that was imported as `undefined`. | 1. Default vs named import mix-up (`import Button from` vs `import { Button } from`). 2. Circular import. 3. Icon name that doesn't exist in the icon library version. | Check the export in the source file; fix the import style. | Named exports only (see [[Coding Conventions - CSharp, TypeScript and Luau]]). |
| **"TypeError: Cannot read properties of undefined (reading 'map')"** | Code assumed an array that isn't there yet. | 1. Data still loading. 2. API returned `{ items: [...] }` not `[...]`. 3. Optional field. | Validate the response with Zod; render a loading state; default `data?.items ?? []`. | Type API results from a schema, never `any`. |
| **"It is not allowed to define inline "use server" annotated Server Actions in Client Components."** | Next.js: a Server Action was written inside a `"use client"` file. | 1. AI put the action inline in the component. | Move it to `app/actions.ts` with `"use server"` at the top and import it. | Keep server actions in their own files. |
| **next/font: "Failed to fetch font `Inter`. URL: https://fonts.googleapis.com/..."** | The build couldn't download Google Fonts. | 1. Offline or locked-down CI. 2. Corporate proxy. | Retry with network, or self-host with `next/font/local`. | Self-host fonts for reproducible builds. |
| **net::ERR_BLOCKED_BY_CLIENT** (browser console) | A browser extension (ad blocker) blocked the request. | 1. Analytics, "ads", "track" or "banner" in the URL. | Not your bug for analytics; for your own API, avoid blocked words in paths and handle the failure gracefully. | Never make the page depend on an analytics script loading. |

---

## Worked example

**Situation:** after an AI agent "upgraded dependencies" in an example licence-check website (Vite + React front end, Node API), CI fails. Fix it without guessing.

1. **Read the first failure only.** CI log: `ERR_PNPM_IGNORED_BUILDS esbuild`. pnpm 12 blocks esbuild's postinstall. Add `allowBuilds:` / `esbuild: true` to `pnpm-workspace.yaml` (see §11). Re-run.
2. **Next failure:** `tsc` prints `TS5102: Option 'baseUrl' has been removed.` — TypeScript jumped to 7.x. Remove `baseUrl`, keep `paths`, and switch `"moduleResolution": "node"` to `"Bundler"` in the web app and `"NodeNext"` in the API.
3. **Next:** `npm error code E404 … react-hooks-toolkit-pro`. The agent added a package that doesn't exist. Revert that line from `package.json`; ask the agent which hook it wanted and write the 10-line hook instead.
4. **API start-up:** `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]: TypeScript enum is not supported in strip-only mode`. Replace `enum Plan` with:
   Not run — check before use.
   ```ts
   export const Plan = { Pro: "pro", Lifetime: "lifetime" } as const;
   export type Plan = (typeof Plan)[keyof typeof Plan];
   ```
   and add `"erasableSyntaxOnly": true` to the API's tsconfig so it can't come back.
5. **Browser:** the licence page shows "Cannot read properties of undefined (reading 'map')". The API now returns `{ items }`. Parse the reply with a Zod schema in the fetch helper so shape changes fail loudly in one place.
6. **Prove it.** `pnpm install --frozen-lockfile`, `pnpm -r exec tsc --noEmit`, `pnpm -r test`, `pnpm -C web build`, then load the built site with `pnpm -C web preview`.
7. **Record** any message not already here with [[#How to add a new error]], and add "never add a package you haven't looked up on npmjs.com" to the repo's `CLAUDE.md`.

## What great looks like
Added 2026-12-01.

- [ ] The first error in the output was matched (TS codes like `TS2307` are searchable here), not the cascade after it.
- [ ] Fixes keep strict mode on; no `// @ts-ignore`, `any` or `skipLibCheck` added just to pass, unless the entry says it is the correct fix and why.
- [ ] Module-format fixes are consistent with the project (`"type": "module"`, `moduleResolution: "bundler"` or `"nodenext"`), not mixed.
- [ ] Peer-dependency fixes pin versions (for example `typescript@6` with typescript-eslint) instead of `--legacy-peer-deps` / `--force`.
- [ ] The fix is verified with the same command CI runs (`tsc --noEmit`, `pnpm build`), from a clean install (`rm -rf node_modules` and the lockfile untouched).
- [ ] New errors are added here with the exact message, cause, fix and prevention.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `--legacy-peer-deps` / `--force` to get past ERESOLVE | Broken tools later (ESLint crash) | Align versions; pin the TypeScript major |
| Adding `"type": "module"` without fixing imports | `ERR_REQUIRE_ESM` / missing extensions | Consistent ESM with `.js` extensions or a bundler resolution |
| `@ts-ignore` on a real type error | Runtime crash later | Fix the type or narrow it |
| Deleting the lockfile to fix install errors | Unreviewed upgrades of everything | Targeted `pnpm update <pkg>` |
| Copying CORS fixes that allow `*` with credentials | Fails or opens the API | Explicit origins |
| Turning CSP off to fix a blocked script | Removes XSS protection | Add the specific source, nonce or hash |
| Upgrading Node majors to fix one error without checking engines | New breakages | Use the Node version CI uses (`.nvmrc` / `engines`) |

## Pitfalls
- **Silencing TS errors with `as` or `any`.** The error moves to runtime. Narrow or validate instead.
- **Mixing ESM and CJS by accident.** Decide per package: `"type": "module"` + NodeNext for Node, Bundler resolution for Vite/Next. Don't half-migrate.
- **Reaching for `--legacy-peer-deps` or `--force` first.** It installs a tree that may break at runtime. Read which package wants which peer range.
- **Fixing CORS in the browser.** Extensions and `mode: "no-cors"` don't fix it. `no-cors` gives you an opaque response you can't read.
- **Using `suppressHydrationWarning` everywhere.** It only silences one element's text/attributes and hides real bugs.
- **Putting secrets in `VITE_`/`NEXT_PUBLIC_` vars.** They end up in public JS bundles.
- **Building class names with template strings in Tailwind.** The scanner only sees complete class strings in source.
- **Projects inside OneDrive.** EPERM errors, slow installs and corrupted `node_modules`. Use `C:\dev\`.
- **Trusting `next dev`.** It doesn't type-check or prerender like `next build`. Run a real build before pushing.
- **Installing whatever an AI names.** Look up every new package on npmjs.com first (downloads, repo, age); hallucinated names get squatted.

## How to add a new error

Add an entry only **after the fix worked**. Use the row format of the matching section:

```text
| **CODE or exact message** "full text as printed, with your names/paths replaced" | What it means. | 1. Most common cause. 2. Next. | The exact fix (setting, command, code). | How to stop it recurring (config, lint rule, CI step). |
```

- **Where:** TS codes → §1 (or §11 for config deprecations), tsconfig → §2, ESM/CJS → §3, Node runtime → §4, installs → §5, Vite → §6, Next/RSC → §7, React → §8, browser → §9, env/Tailwind → §10.
- Search for the code first (`TS2742`, `ERR_PNPM_…`) and extend an existing row rather than duplicating.
- Note the versions where it happened (TS 7.0.2, Node 26.13, pnpm 12) — many of these are version-specific.
- Unconfirmed fixes go under [[#Unverified / changes fast]]. Bump the count in `summary` and in [[AI Build Kit MOC]].

## FAQ

**Which error should I fix first?** The first one printed. Install and config errors (pnpm, tsconfig) cause cascades of type errors further down.

**Is `// @ts-expect-error` OK?** Only with a comment saying why, and only where a library's types are wrong. It's better than `@ts-ignore` because it errors once the problem is fixed.

**How do I read a huge TS2322 message?** Read the last, most indented line — that's the actual mismatch. The lines above are the path to it.

**ESM or CommonJS for a new Node project?** ESM: `"type": "module"`, `"module": "NodeNext"`, `.js` extensions in relative imports. See §3.

**Why does it work locally but fail in CI?** Different Node/pnpm/TS versions, a missing env var, or case-sensitive paths on Linux (`./Button` vs `./button`). Pin versions (`engines`, `packageManager`, `.nvmrc`) and run `next build`/`vite build` locally before pushing.

**Should I use `--legacy-peer-deps` or `--force`?** Only as a last resort after reading which package wants which peer range; prefer upgrading the plugin or using `overrides`/`pnpm.overrides`.

**What's the safest fix for TLS certificate errors at work?** `NODE_EXTRA_CA_CERTS` pointing at the company root certificate. Disabling TLS verification hides real attacks.

**How do I know if a package an AI suggested is real?** Look it up on npmjs.com: real packages have a repository link, a history of versions and downloads. A brand-new package with the exact name the AI invented is a red flag.

## Unverified / changes fast
- Node versions for unflagged `require(esm)` (20.19 / 22.12) and default type stripping (22.18 / 23.6) are from memory and **unverified**.
- Exact React 19 hydration message wording varies by minor release (**unverified** for 19.2+).
- Next.js async request APIs and error texts are for Next 15/16; later majors may change them.
- Vite's removal of the CJS Node API (which major) is **unverified**.
- Tailwind v4 directive names (`@custom-variant`, `@source`, `@theme`) are current as of v4.1 (**unverified** for later 4.x).
- TS 5.7 `rewriteRelativeImportExtensions` and TS 5.8 `erasableSyntaxOnly` versions are **unverified**.
- §11 entries were written from knowledge on 2026-11-28; `ERR_PNPM_IGNORED_BUILDS` and `allowBuilds` are confirmed by the template build checks. The Node version that stopped bundling Corepack, `--use-system-ca`, and the exact TS 6/7 option list are **unverified**.

## Real-world references
- [[Postmortems - Supply Chain and Update Failures]] — event-stream, ua-parser-js and other npm incidents behind the install-script and hallucinated-package rules.
- [[Reference Repos - Websites and Web Apps]] — working tsconfig/Vite/Next setups to compare against.
- [[Official Documentation Directory]] — TypeScript, Node, Vite, Next.js and pnpm doc roots.
- TypeScript issue tracker (search the TS code) — https://github.com/microsoft/TypeScript/issues
- Node.js errors reference — https://nodejs.org/api/errors.html
- pnpm settings (`pnpm-workspace.yaml`) — https://pnpm.io/settings
- Next.js error messages index — https://nextjs.org/docs/messages

## Sources
- TypeScript compiler options and error behaviour: https://www.typescriptlang.org/tsconfig and https://www.typescriptlang.org/docs/handbook/modules/reference.html (reference; not fetched this session, 2026-11).
- Node.js ESM docs and errors list: https://nodejs.org/api/esm.html and https://nodejs.org/api/errors.html (reference; not fetched, 2026-11).
- npm CLI docs (ERESOLVE, overrides): https://docs.npmjs.com/cli/configuring-npm/package-json#overrides (reference; not fetched, 2026-11).
- node-gyp Windows setup: https://github.com/nodejs/node-gyp#on-windows (reference; not fetched, 2026-11).
- Next.js error pages: https://nextjs.org/docs/messages (reference; not fetched, 2026-11).
- React hydration errors: https://react.dev/reference/react-dom/client/hydrateRoot (reference; not fetched, 2026-11).
- MDN CORS errors: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS/Errors (reference; not fetched, 2026-11).
- Tailwind v4 docs: https://tailwindcss.com/docs/installation (reference; not fetched, 2026-11).

## Related
- [[Errors and Fixes - .NET Build and Runtime]] · [[Errors and Fixes - Git, CI and Windows Packaging]]
- [[TypeScript Essentials for Apps]] · [[TypeScript and React Patterns for Websites]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
- [[JavaScript Runtimes - Node, Bun and Deno]] · [[Package Managers and Build Tools]]
- [[Choosing a Web Stack in 2026]] · [[Build a Website Start to Finish]] · [[Hosting and Deploying Websites]]
- [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Secure Coding Quick Checks by Stack]]
- [[Tailwind CSS v4 and Component Libraries]] · [[Data Fetching and State on the Web]] · [[Web Performance and Core Web Vitals]]
- [[Testing TypeScript, Python and Rust Code]] · [[End-to-End Web Testing with Playwright]] · [[Debugging Techniques]]
