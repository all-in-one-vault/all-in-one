---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, monorepo, pnpm, turborepo, typescript, biome, changesets]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste TypeScript monorepo: pnpm workspaces with a version catalog, Turborepo 2 task graph and caching, a shared tsconfig package, a compiled shared package (Zod schemas used by both API and web), a just-in-time React UI package with Tailwind v4, a Hono API and a Vite React app, Biome for lint/format (ESLint + Prettier alternative included), Changesets for versions and changelogs, and GitHub Actions CI."
use-when: ["putting a web app, API, bot or extension and shared code in one repo", "an AI needs every file for a pnpm + Turborepo workspace", "sharing Zod types between a Node API and a React front end", "setting up one lint/format config for many packages", "versioning internal or published packages with Changesets"]
stack: [pnpm, turborepo, typescript, biome, eslint, prettier, changesets, hono, vite, react, tailwindcss, vitest, github-actions]
level: intermediate
---

# Template - TypeScript Monorepo

> [!summary] TL;DR
> - **Versions (npm, 2026-11-28):** `turbo` `2.11.13`, `pnpm` `12.23.0` latest (this template pins via `packageManager`), `@biomejs/biome` `2.6.9`, `@changesets/cli` `3.1.0`, `typescript` `6.0.3`, `hono` `4.13.23` + `@hono/node-server` `2.1.11`, Vite `8.4.0`, React `19.3.1`, Zod `4.6.7`, Vitest `5.1.2`.
> - **Layout:** `apps/*` are things you deploy (web, api, bot); `packages/*` are things you import (`@repo/tsconfig`, `@repo/shared`, `@repo/ui`). Every internal dependency is `"workspace:*"`.
> - **Two package styles:** `@repo/shared` is **compiled** (`tsc` → `dist/`) because Node runs it; `@repo/ui` is **just-in-time** (exports `.tsx` source) because only Vite consumes it. Turbo's `"dependsOn": ["^build"]` builds dependencies first.
> - **One version per dependency:** pnpm **catalog** in `pnpm-workspace.yaml`; packages write `"react": "catalog:"`.
> - **Lint/format:** one root `biome.json`. **Versioning:** `pnpm changeset` per change → `changeset version` bumps versions and writes CHANGELOGs → `changeset publish` (only for packages you actually publish).

## Use this note when
- You have two or more TypeScript projects that share code (types, validation, UI) and you are tired of copy-pasting.
- An AI is adding a new app or package: point it at the "How to extend" steps so it wires workspace deps, tsconfig and Turbo tasks correctly.

Read instead:
- One app only → don't use a monorepo; start from [[Template - Vite React SPA]] or [[Template - Next.js SaaS App]].
- Package manager and build-tool background → [[Package Managers and Build Tools]].
- Mixed C# + TS repo → keep .NET under `dotnet/` with [[Template - .NET Solution Conventions]]; Turbo can call `dotnet build` via a package script.
- Git workflow and commit style → [[Git Conventions and Templates]] and [[Git and GitHub Workflow for a Solo Dev]].
- Dependency hygiene → [[Dependency and Supply-Chain Hygiene]].
- API design for the Hono app → [[Node and TypeScript APIs with Hono and Fastify]].

## File tree

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```text
my-monorepo/
├─ .changeset/
│  ├─ config.json
│  └─ README.md
├─ .github/workflows/ci.yml
├─ .gitignore
├─ biome.json
├─ package.json
├─ pnpm-workspace.yaml
├─ turbo.json
├─ apps/
│  ├─ api/
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  └─ src/
│  │     ├─ index.ts
│  │     ├─ app.ts
│  │     └─ app.test.ts
│  └─ web/
│     ├─ index.html
│     ├─ package.json
│     ├─ tsconfig.json
│     ├─ vite.config.ts
│     └─ src/
│        ├─ main.tsx
│        ├─ App.tsx
│        └─ index.css
└─ packages/
   ├─ tsconfig/
   │  ├─ package.json
   │  ├─ base.json
   │  ├─ node.json
   │  └─ react.json
   ├─ shared/
   │  ├─ package.json
   │  ├─ tsconfig.json
   │  └─ src/
   │     ├─ index.ts
   │     ├─ todo.ts
   │     └─ todo.test.ts
   └─ ui/
      ├─ package.json
      ├─ tsconfig.json
      └─ src/
         ├─ index.ts
         ├─ button.tsx
         └─ card.tsx
```

## Create, run, test, deploy

Not run — check before use.

```powershell
# Node 24 LTS + Corepack-managed pnpm (Node 25+ no longer bundles Corepack: npm i -g corepack first)
corepack enable
mkdir my-monorepo; cd my-monorepo
git init
# create the files below, then:
corepack use pnpm@latest        # writes "packageManager" into package.json
pnpm install

pnpm dev                        # turbo: builds @repo/shared, then runs api (8787) + web (5173) in parallel
pnpm build                      # everything, cached
pnpm test                       # vitest in every package that has tests
pnpm typecheck
pnpm check                      # biome lint + format check over the whole repo
pnpm fix                        # biome autofix

# Only one app and its deps
pnpm turbo run build --filter=web...
pnpm --filter api dev

# Add a dependency to one package
pnpm --filter web add @tanstack/react-query
pnpm --filter @repo/shared add -D @types/node

# Versioning
pnpm changeset                  # pick packages + bump type, write a summary
pnpm changeset version          # applies bumps, writes CHANGELOG.md files
pnpm release                    # builds and publishes non-private packages (npm login first)

# Remote cache (optional, Vercel account)
pnpm dlx turbo login; pnpm dlx turbo link
```

Deploy each app on its own: `apps/web/dist` to any static host ([[Hosting and Deploying Websites]]); `apps/api` as a Node container ([[Deploying Backends Docker PaaS and VPS]]) built with `pnpm turbo run build --filter=api...` then `pnpm --filter api deploy --prod out/api` to get a self-contained folder for the image.

## Root files

### package.json

Built with Node 26 on 2026-11-28 (pnpm 12.23.0 install, Biome check and `turbo run typecheck test build` passed).

```json
{
  "name": "my-monorepo",
  "private": true,
  "packageManager": "pnpm@12.23.0",
  "engines": {
    "node": ">=22.12.0"
  },
  "scripts": {
    "dev": "turbo run dev",
    "build": "turbo run build",
    "test": "turbo run test",
    "typecheck": "turbo run typecheck",
    "check": "biome check .",
    "fix": "biome check --write .",
    "clean": "turbo run clean && rimraf node_modules",
    "changeset": "changeset",
    "version-packages": "changeset version",
    "release": "turbo run build --filter=./packages/* && changeset publish"
  },
  "devDependencies": {
    "@biomejs/biome": "catalog:",
    "@changesets/cli": "^3.1.0",
    "rimraf": "^6.0.1",
    "turbo": "^2.11.13",
    "typescript": "catalog:"
  }
}
```

Pinned to `pnpm@12.23.0` (what `corepack use pnpm@latest` writes on 2026-11-28). The older pin `pnpm@10.20.0` also installed and built, but it needs `onlyBuiltDependencies: [esbuild]` instead of `allowBuilds`. `catalog:` works in the root too.

### pnpm-workspace.yaml

Built with Node 26 on 2026-11-28 (pnpm 12.23.0 install and `--frozen-lockfile` from clean passed).

```yaml
packages:
  - "apps/*"
  - "packages/*"

# One version of each shared dependency for the whole repo.
catalog:
  "@biomejs/biome": ^2.6.9
  "@types/node": ^24.0.0
  "@types/react": ^19.3.3
  "@types/react-dom": ^19.3.0
  "@vitejs/plugin-react": ^6.3.0
  "@tailwindcss/vite": ^4.3.5
  react: ^19.3.1
  react-dom: ^19.3.1
  tailwindcss: ^4.3.5
  typescript: ^6.0.3
  vite: ^8.4.0
  vitest: ^5.1.2
  zod: ^4.6.7

# pnpm 11+ blocks dependency install scripts unless allowed (`pnpm approve-builds` writes this).
allowBuilds:
  esbuild: true

# pnpm 11+ reads settings here, not from .npmrc (keep .npmrc for registry auth only).
strictPeerDependencies: false
autoInstallPeers: true
linkWorkspacePackages: true
```

### .npmrc

Not needed. pnpm 11+ no longer reads `strict-peer-dependencies`, `auto-install-peers` or `link-workspace-packages` from `.npmrc`. `pnpm config list` on 12.23.0 left them out, and npm warns about them as unknown keys. They now live in `pnpm-workspace.yaml` (above). Add a `.npmrc` only for registry auth, and keep tokens out of git.

### turbo.json

Built with Node 26 on 2026-11-28 (turbo 2.11.13 ran typecheck, test and build in dependency order; a second run was 9/9 cached).

```json
{
  "$schema": "https://turborepo.com/schema.json",
  "ui": "tui",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "inputs": ["$TURBO_DEFAULT$", ".env*"],
      "outputs": ["dist/**"]
    },
    "dev": {
      "dependsOn": ["^build"],
      "cache": false,
      "persistent": true
    },
    "typecheck": {
      "dependsOn": ["^build"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    },
    "clean": {
      "cache": false
    }
  }
}
```

- `^build` = "build my dependencies first". `@repo/ui` has no `build` script, so Turbo skips it.
- Env vars that change build output must be listed (`"env": ["VITE_API_URL"]` on the task) or caches go stale.

### biome.json

Built with Node 26 on 2026-11-28 (Biome check passed).

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "files": { "includes": ["**", "!**/dist", "!**/.turbo", "!**/coverage"] },
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2, "lineWidth": 110 },
  "javascript": { "formatter": { "quoteStyle": "double" } },
  "css": { "parser": { "tailwindDirectives": true } },
  "linter": {
    "enabled": true,
    "rules": {
      "preset": "recommended",
      "suspicious": { "noExplicitAny": "error" },
      "style": { "noNonNullAssertion": "warn" }
    }
  },
  "assist": { "actions": { "source": { "organizeImports": "on" } } }
}
```

### .gitignore

Built with Node 26 on 2026-11-28 (used by Biome through `vcs.useIgnoreFile`, not run on its own).

```text
node_modules/
dist/
coverage/
.turbo/
.env
.env.*.local
*.tsbuildinfo
out/
```

### .changeset/config.json

Built with Node 26 on 2026-11-28 (ran locally: `changeset version` applied a test changeset; `changeset status` not run, it needs a commit on `main`).

```json
{
  "$schema": "https://unpkg.com/@changesets/config@4.1.0/schema.json",
  "changelog": "@changesets/cli/changelog",
  "commit": false,
  "fixed": [],
  "linked": [],
  "access": "restricted",
  "baseBranch": "main",
  "updateInternalDependencies": "patch",
  "ignore": [],
  "format": false,
  "privatePackages": { "version": true, "tag": false }
}
```

`privatePackages.version: true` still bumps versions and writes changelogs for private apps (handy for release notes) without publishing them. `"format": false` is needed with Biome. Changesets 3.x auto-detects `biome.json` and runs `pnpm exec @biomejs/biome format` on the CHANGELOGs, which fails under pnpm with `Command "@biomejs/biome" not found`, so `changeset version` stops. Biome doesn't format Markdown anyway. For GitHub-linked changelogs: `pnpm add -Dw @changesets/changelog-github` and `"changelog": ["@changesets/changelog-github", { "repo": "OWNER/REPO" }]`.

### .changeset/README.md

Not run — check before use.

```markdown
Run `pnpm changeset` for every user-visible change. Commit the generated file with your code.
```

### .github/workflows/ci.yml

Not run — check before use.

```yaml
name: ci
on:
  push:
    branches: [main]
  pull_request:

jobs:
  ci:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 2
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm check
      - run: pnpm turbo run typecheck test build
        env:
          TURBO_TOKEN: ${{ secrets.TURBO_TOKEN }}
          TURBO_TEAM: ${{ vars.TURBO_TEAM }}

  release:
    if: github.ref == 'refs/heads/main'
    needs: ci
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
      id-token: write
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - uses: changesets/action@v1
        with:
          version: pnpm version-packages
          publish: pnpm release
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

`changesets/action` opens a "Version Packages" PR when changesets exist; merging it publishes. Drop the `release` job if nothing is published to npm. npm now prefers trusted publishing (OIDC, `id-token: write`) over long-lived tokens; set it up on npmjs.com per package (**unverified** whether `changeset publish` uses OIDC without extra flags).

## packages/tsconfig

### packages/tsconfig/package.json

Built with Node 26 on 2026-11-28 (type-checked and built, extended by every package).

```json
{
  "name": "@repo/tsconfig",
  "version": "0.0.0",
  "private": true,
  "files": [
    "base.json",
    "node.json",
    "react.json"
  ]
}
```

### packages/tsconfig/base.json

Built with Node 26 on 2026-11-28 (type-checked and built, extended by every package).

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "types": []
  }
}
```

### packages/tsconfig/node.json

Built with Node 26 on 2026-11-28 (type-checked and built, used by shared and api).

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./base.json",
  "compilerOptions": {
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "types": ["node"]
  }
}
```

### packages/tsconfig/react.json

Built with Node 26 on 2026-11-28 (type-checked and built, used by ui and web).

```json
{
  "$schema": "https://json.schemastore.org/tsconfig",
  "extends": "./base.json",
  "compilerOptions": {
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "noEmit": true,
    "declaration": false,
    "declarationMap": false,
    "allowImportingTsExtensions": true,
    "types": ["vite/client"]
  }
}
```

## packages/shared (compiled)

### packages/shared/package.json

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```json
{
  "name": "@repo/shared",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  },
  "files": [
    "dist"
  ],
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsc -p tsconfig.json --watch --preserveWatchOutput",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "vitest run",
    "clean": "rimraf dist"
  },
  "dependencies": {
    "zod": "catalog:"
  },
  "devDependencies": {
    "@repo/tsconfig": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

To publish it: rename to your npm scope (`@yourname/shared`), remove `"private": true`, add `"publishConfig": { "access": "public" }`.

### packages/shared/tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```json
{
  "extends": "@repo/tsconfig/node.json",
  "compilerOptions": {
    "outDir": "dist",
    "rootDir": "src",
    "tsBuildInfoFile": "dist/.tsbuildinfo"
  },
  "include": ["src"],
  "exclude": ["src/**/*.test.ts"]
}
```

### packages/shared/src/todo.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
import { z } from "zod";

export const Todo = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(200),
  done: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type Todo = z.infer<typeof Todo>;

export const CreateTodo = Todo.pick({ title: true });
export type CreateTodo = z.infer<typeof CreateTodo>;

export const UpdateTodo = Todo.pick({ title: true, done: true }).partial();
export type UpdateTodo = z.infer<typeof UpdateTodo>;

export function summarise(todos: readonly Todo[]): { total: number; done: number; open: number } {
  const done = todos.filter((t) => t.done).length;
  return { total: todos.length, done, open: todos.length - done };
}
```

### packages/shared/src/index.ts

NodeNext needs `.js` on relative imports even in TypeScript source.

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
export * from "./todo.js";
```

### packages/shared/src/todo.test.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
import { describe, expect, it } from "vitest";
import { CreateTodo, summarise, type Todo } from "./todo.js";

describe("shared todo schema", () => {
  it("trims and validates titles", () => {
    expect(CreateTodo.parse({ title: "  Buy milk  " })).toEqual({ title: "Buy milk" });
    expect(CreateTodo.safeParse({ title: "   " }).success).toBe(false);
  });

  it("summarises", () => {
    const base = { createdAt: "2026-11-28T00:00:00.000Z" };
    const todos: Todo[] = [
      { id: "6f1c1f3e-4a8b-4c3e-9a51-1b9f2f0f6a10", title: "a", done: true, ...base },
      { id: "0c8d6f2b-7f3a-4d0e-8b8e-2f6a1c9d3b21", title: "b", done: false, ...base },
    ];
    expect(summarise(todos)).toEqual({ total: 2, done: 1, open: 1 });
  });
});
```

## packages/ui (just-in-time)

### packages/ui/package.json

Built with Node 26 on 2026-11-28 (type-checked; bundled into web, not run in a browser).

```json
{
  "name": "@repo/ui",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": {
    ".": "./src/index.ts",
    "./button": "./src/button.tsx",
    "./card": "./src/card.tsx"
  },
  "scripts": {
    "typecheck": "tsc --noEmit"
  },
  "peerDependencies": {
    "react": "^19.0.0"
  },
  "devDependencies": {
    "@repo/tsconfig": "workspace:*",
    "@types/react": "catalog:",
    "react": "catalog:",
    "typescript": "catalog:"
  }
}
```

No `build` script: the consuming app's bundler compiles these files. That is why Node apps must **not** import `@repo/ui`.

### packages/ui/tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked).

```json
{
  "extends": "@repo/tsconfig/react.json",
  "compilerOptions": { "types": [] },
  "include": ["src"]
}
```

### packages/ui/src/button.tsx

Built with Node 26 on 2026-11-28 (type-checked; bundled into web, not run in a browser).

```tsx
import type { ComponentProps } from "react";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700",
  secondary: "border border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900",
  ghost: "hover:bg-slate-100 dark:hover:bg-slate-800",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
```

### packages/ui/src/card.tsx

Built with Node 26 on 2026-11-28 (type-checked; bundled into web, not run in a browser).

```tsx
import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={`rounded-xl border border-slate-200 p-6 shadow-sm dark:border-slate-800 ${className}`}
      {...props}
    />
  );
}
```

### packages/ui/src/index.ts

Built with Node 26 on 2026-11-28 (type-checked; bundled into web, not run in a browser).

```ts
export { Button } from "./button.tsx";
export { Card } from "./card.tsx";
```

## apps/api (Hono on Node)

### apps/api/package.json

Built with Node 26 on 2026-11-28 (type-checked, built, tests passed and ran locally).

```json
{
  "name": "api",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/index.js",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "vitest run",
    "clean": "rimraf dist"
  },
  "dependencies": {
    "@hono/node-server": "^2.1.11",
    "@repo/shared": "workspace:*",
    "hono": "^4.13.23",
    "zod": "catalog:"
  },
  "devDependencies": {
    "@repo/tsconfig": "workspace:*",
    "@types/node": "catalog:",
    "tsx": "^4.23.15",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```

### apps/api/tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```json
{
  "extends": "@repo/tsconfig/node.json",
  "compilerOptions": { "outDir": "dist", "rootDir": "src", "declaration": false, "declarationMap": false },
  "include": ["src"],
  "exclude": ["src/**/*.test.ts"]
}
```

### apps/api/src/app.ts

The app is built separately from `serve()` so tests can call `app.request()` without opening a port.

Built with Node 26 on 2026-11-28 (type-checked, built, tests passed and ran locally).

```ts
import { CreateTodo, summarise, type Todo, UpdateTodo } from "@repo/shared";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";

export function createApp(store: Map<string, Todo> = new Map()) {
  const app = new Hono();

  app.use("/api/*", cors({ origin: ["http://localhost:5173"], credentials: true }));

  app.get("/health", (c) => c.json({ ok: true }));

  app.get("/api/todos", (c) => {
    const todos = [...store.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return c.json({ todos, summary: summarise(todos) });
  });

  app.post("/api/todos", async (c) => {
    const parsed = CreateTodo.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: z.prettifyError(parsed.error) }, 400);
    const todo: Todo = {
      id: crypto.randomUUID(),
      title: parsed.data.title,
      done: false,
      createdAt: new Date().toISOString(),
    };
    store.set(todo.id, todo);
    return c.json(todo, 201);
  });

  app.patch("/api/todos/:id", async (c) => {
    const id = c.req.param("id");
    const existing = store.get(id);
    if (!existing) return c.json({ error: "Not found" }, 404);
    const parsed = UpdateTodo.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: z.prettifyError(parsed.error) }, 400);
    const updated = { ...existing, ...parsed.data };
    store.set(id, updated);
    return c.json(updated);
  });

  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: "Internal error" }, 500);
  });

  return app;
}

export type AppType = ReturnType<typeof createApp>;
```

### apps/api/src/index.ts

Built with Node 26 on 2026-11-28 (ran locally: `/health` and `/api/todos` answered on a test port; SIGINT/SIGTERM shutdown not checked).

```ts
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 8787);
const app = createApp();

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`api listening on http://localhost:${info.port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
```

### apps/api/src/app.test.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed).

```ts
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("api", () => {
  it("creates and lists todos", async () => {
    const app = createApp();
    const created = await app.request("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Ship it" }),
    });
    expect(created.status).toBe(201);

    const list = await app.request("/api/todos");
    const body = (await list.json()) as { summary: { total: number } };
    expect(body.summary.total).toBe(1);
  });

  it("rejects an empty title", async () => {
    const res = await createApp().request("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "  " }),
    });
    expect(res.status).toBe(400);
  });
});
```

## apps/web (Vite + React)

### apps/web/package.json

Built with Node 26 on 2026-11-28 (type-checked and built with Vite, not run in a browser).

```json
{
  "name": "web",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "clean": "rimraf dist"
  },
  "dependencies": {
    "@repo/shared": "workspace:*",
    "@repo/ui": "workspace:*",
    "react": "catalog:",
    "react-dom": "catalog:"
  },
  "devDependencies": {
    "@repo/tsconfig": "workspace:*",
    "@tailwindcss/vite": "catalog:",
    "@types/react": "catalog:",
    "@types/react-dom": "catalog:",
    "@vitejs/plugin-react": "catalog:",
    "tailwindcss": "catalog:",
    "typescript": "catalog:",
    "vite": "catalog:"
  }
}
```

### apps/web/tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked and built with Vite, not run in a browser).

```json
{
  "extends": "@repo/tsconfig/react.json",
  "include": ["src", "vite.config.ts"]
}
```

### apps/web/vite.config.ts

Built with Node 26 on 2026-11-28 (type-checked and built with Vite, not run in a browser).

```ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:8787" }, // same-origin in dev, no CORS fuss
  },
});
```

### apps/web/index.html

Built with Node 26 on 2026-11-28 (type-checked and built with Vite, not run in a browser).

```html
<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Monorepo web</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### apps/web/src/index.css

`@source` tells Tailwind v4 to scan the UI package, which lives outside this app's folder.

Built with Node 26 on 2026-11-28 (built; classes used only in `@repo/ui`, such as `bg-indigo-600`, are in the output CSS).

```css
@import "tailwindcss";
@source "../../../packages/ui/src";

body {
  @apply bg-white text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100;
}
```

### apps/web/src/main.tsx

Built with Node 26 on 2026-11-28 (type-checked and built with Vite, not run in a browser).

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

const root = document.getElementById("root");
if (!root) throw new Error("#root missing");
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

### apps/web/src/App.tsx

Built with Node 26 on 2026-11-28 (type-checked and built with Vite, not run in a browser).

```tsx
import { CreateTodo, type Todo } from "@repo/shared";
import { Button, Card } from "@repo/ui";
import { useEffect, useState } from "react";

type ListResponse = { todos: Todo[]; summary: { total: number; done: number; open: number } };

export default function App() {
  const [data, setData] = useState<ListResponse | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    fetch("/api/todos")
      .then((r) => r.json() as Promise<ListResponse>)
      .then(setData)
      .catch(() => setError("API not reachable. Is `pnpm dev` running?"));

  useEffect(() => {
    void load();
  }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const parsed = CreateTodo.safeParse({ title }); // same schema as the API
    if (!parsed.success) return setError("Title is required (max 200 characters).");
    setError(null);
    await fetch("/api/todos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    setTitle("");
    await load();
  }

  return (
    <main className="mx-auto max-w-xl space-y-6 p-8">
      <h1 className="text-2xl font-bold">Todos</h1>
      <Card>
        <form onSubmit={add} className="flex gap-2">
          <input
            aria-label="New todo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-700"
          />
          <Button type="submit">Add</Button>
        </form>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </Card>
      {data && (
        <>
          <p className="text-sm text-slate-500">
            {data.summary.open} open · {data.summary.done} done
          </p>
          <ul className="space-y-2">
            {data.todos.map((t) => (
              <li key={t.id} className="rounded-lg border border-slate-200 px-4 py-2 dark:border-slate-800">
                {t.title}
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
```

## ESLint + Prettier instead of Biome
Use this if you need ESLint plugins Biome lacks (for example `eslint-plugin-react-hooks` rules exactly, Next.js rules, or type-aware rules). Remove `biome.json` and `@biomejs/biome`, then:

Not run — check before use.

```powershell
pnpm add -Dw eslint@^9.39.0 @eslint/js typescript-eslint@^8.74.0 eslint-plugin-react-hooks prettier@^3.10.1 eslint-config-prettier
```

Keep the catalog's `typescript: ^6.0.3` while typescript-eslint is installed: typescript-eslint 8.74.0 accepts only `typescript <6.1.0`, and TypeScript 7.0.2 (npm `latest` on 2026-12-01) makes `npm` fail with `ERESOLVE` and makes ESLint stop with "typescript-eslint does not support TS 7.0". To use the TS 7 compiler anyway, set the catalog to `typescript: npm:@typescript/typescript6@^6.0.2` and add `"@typescript/native": "npm:typescript@^7.0.2"` ([[TypeScript Essentials for Apps]]; the alias pair was checked with npm, not pnpm, on 2026-12-01).

Not run — check before use.

```js
// eslint.config.mjs (repo root)
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["**/dist/**", "**/.turbo/**", "**/coverage/**"]),
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["apps/web/**/*.{ts,tsx}", "packages/ui/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  prettier,
]);
```

Not run — check before use.

```json
{
  "printWidth": 110,
  "singleQuote": false,
  "trailingComma": "all"
}
```

Save the last block as `.prettierrc.json`, then set root scripts `"check": "eslint . && prettier --check ."` and `"fix": "eslint . --fix && prettier --write ."`. ESLint 10 (`10.16.0`) is out; plugin support for it is **unverified**, so this pins 9.

## How to extend

1. **New app** (e.g. the [[Template - Discord Bot]]): create `apps/bot/` with its own `package.json` (`"name": "bot"`, `dev`/`build`/`test` scripts), `tsconfig.json` extending `@repo/tsconfig/node.json`, add `"@repo/shared": "workspace:*"`, run `pnpm install`. Turbo picks it up automatically.
2. **New shared package:** `packages/<name>/` → decide **compiled** (anything Node runs: copy `packages/shared`) or **just-in-time** (only bundlers: copy `packages/ui`). Name it `@repo/<name>`.
3. **New shared dependency version:** add it to `catalog:` in `pnpm-workspace.yaml`, then `"dep": "catalog:"` in each package.
4. **Env vars affecting a build:** add to the task's `"env"` array in `turbo.json` (or `globalEnv` for all tasks).
5. **Type-safe API client:** Hono RPC: export `AppType` (done) and in web `hc<AppType>("/")` from `hono/client` (add `api` as a dev dependency of web for types only).
6. **Next.js or Astro app:** drop [[Template - Next.js SaaS App]] or [[Template - Astro Marketing Site]] into `apps/`; Next.js needs `transpilePackages: ["@repo/ui"]` for JIT packages.
7. **Code generators:** `pnpm dlx @turbo/gen workspace` scaffolds a new package from an existing one.
8. **Docker for one app:** `pnpm dlx turbo prune api --docker` produces a trimmed workspace for a small image.

## Checklist
- [ ] Root `package.json` is `"private": true` with `packageManager` pinned
- [ ] Every internal dep uses `"workspace:*"`; shared third-party versions use `catalog:`
- [ ] Node-run packages are compiled; JIT packages are only imported by bundlers
- [ ] `turbo.json` outputs list every build folder (`dist/**`, `.next/**` if Next)
- [ ] Build-affecting env vars declared in `turbo.json`
- [ ] `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build` green from a clean clone
- [ ] A changeset added for each user-visible change; CHANGELOGs reviewed before release
- [ ] CI uses `--frozen-lockfile`; lockfile committed

## Build check (2026-11-28)
- **Tools:** Node 26.13.1, npm 11.20.0, pnpm 12.23.0 (`npx pnpm@12.23.0`; the original pin 10.20.0 was tried first), turbo 2.11.13, TypeScript 6.0.3, Biome 2.6.9, @changesets/cli 3.1.0, Vitest 5.1.2, Vite 8.4.0, React 19.3.1, Tailwind 4.3.5, hono 4.13.23, @hono/node-server 2.1.11, zod 4.6.7.
- **Commands:** `git init` (no commits), then `pnpm install` and `pnpm install --frozen-lockfile` from a clean folder. Then `pnpm check`, `pnpm turbo run typecheck test build` (run twice), `pnpm list -r --depth 0`, `changeset status`, and `changeset version` on a throwaway changeset (reverted afterwards). The built API ran with `node apps/api/dist/index.js` on a test port and was stopped.
- **Results:**
  - Install, Biome check and all 9 Turbo tasks pass: shared and api 2 of 2 tests each, Vite build about 300 kB JS. The second Turbo run was 9 of 9 cached.
  - Every `workspace:*` dependency links to its package folder, and every package's `tsconfig` extends `@repo/tsconfig` without errors.
  - Tailwind classes that only `@repo/ui` uses are in the web CSS, so `@source` works.
  - The API answered `/health`, `POST /api/todos` (trimmed title) and `GET /api/todos`.
  - `changeset status` fails with `Failed to find where HEAD diverged from "main"` because the test repo has no commit (none made, by rule). `changeset version` worked after the fix below.
  - Turbo warns "no output files found" for `test`, because `coverage/**` exists only with `--coverage`. This is harmless.
- **Changes:**
  - `packageManager` changed from `pnpm@10.20.0` to `pnpm@12.23.0`, as the note itself advised. 10.20.0 also passed install and build.
  - `onlyBuiltDependencies` replaced with `allowBuilds: { esbuild: true }`. pnpm 12 ignores the old key and stops with `ERR_PNPM_IGNORED_BUILDS`.
  - The three `.npmrc` settings moved into `pnpm-workspace.yaml`, because pnpm 12 does not read them from `.npmrc`. The `.npmrc` file was dropped.
  - `biome.json`: changed `"recommended": true` to `"preset": "recommended"` (deprecated in 2.6.9). Added `css.parser.tailwindDirectives: true`, because without it Biome fails to parse `@source` and `@apply`.
  - Reformatted lines over 110 characters in `app.ts`, `App.tsx`, `button.tsx`, `card.tsx` and three `package.json` files to match `biome check`. The logic is unchanged.
  - `.changeset/config.json`: added `"format": false` (see the note under that file).
- **Notes:** a fresh install without a lockfile on pnpm 12 added 13 `@changesets/*` entries to `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`, because 3.1.0 was published on 2026-11-27. Those entries aren't part of the template, and the committed lockfile avoids them.
- **Still unverified:** `pnpm dev` (watch and persistent tasks), the web app in a browser, the API's SIGINT/SIGTERM shutdown, `changeset status` and `changeset publish`, the CI workflow, remote cache, `turbo prune`/`pnpm deploy`, and the ESLint + Prettier option.

## Worked example
**Extend this template with a real feature: a shared `@repo/licence` package used by both the API and the web app.** The licence-key format, normalisation and the activation request/response shapes live in **one** compiled package. The API validates with it; the web "Activate" form validates with the same schema before sending; and the web calls the API through a typed Hono RPC client, so renaming a field breaks the build instead of production. This is the "shared validation" reason to have a monorepo at all.

Files added or touched:

| File | Change |
|---|---|
| `packages/licence/` (`package.json`, `tsconfig.json`, `src/index.ts`, `src/licence.ts`, `src/licence.test.ts`) | new compiled package |
| `apps/api/package.json`, `apps/api/src/licences.ts`, `apps/api/src/app.ts` | depend on it, new chained route group |
| `apps/web/package.json`, `apps/web/src/ActivateForm.tsx` | depend on it + `api` (types only) |

**Step 1 — the package (copy of `packages/shared`'s shape, because Node runs it).**

Not run — check before use.
```json
{
  "name": "@repo/licence",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "exports": { ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" } },
  "files": ["dist"],
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsc -p tsconfig.json --watch --preserveWatchOutput",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "test": "vitest run",
    "clean": "rimraf dist"
  },
  "dependencies": { "zod": "catalog:" },
  "devDependencies": {
    "@repo/tsconfig": "workspace:*",
    "@types/node": "catalog:",
    "typescript": "catalog:",
    "vitest": "catalog:"
  }
}
```
`tsconfig.json` is identical to `packages/shared/tsconfig.json`; `src/index.ts` is `export * from "./licence.js";`.

Not run — check before use.
```ts
// packages/licence/src/licence.ts
import { z } from "zod";

/** Crockford Base32 groups after a product prefix: MYTRAY-7K2QD-0X9VM-RT4PH-N8C3W */
const KEY_BODY = /^[0-9A-HJKMNP-TV-Z]{20}$/;

/** Forgiving input: case, spaces, dashes, and O/I/L typos. Returns the canonical form or null. */
export function normaliseKey(input: string, prefix = "MYTRAY"): string | null {
  const raw = input.toUpperCase().replace(/[\s-]/g, "");
  const body = (raw.startsWith(prefix) ? raw.slice(prefix.length) : raw).replace(/O/g, "0").replace(/[IL]/g, "1");
  if (!KEY_BODY.test(body)) return null;
  return `${prefix}-${body.match(/.{5}/g)?.join("-")}`;
}

export const LicenceKey = z
  .string()
  .max(64)
  .transform((s, ctx) => {
    const k = normaliseKey(s);
    if (!k) {
      ctx.addIssue({ code: "custom", message: "That doesn't look like a licence key (MYTRAY-XXXXX-XXXXX-XXXXX-XXXXX)." });
      return z.NEVER;
    }
    return k;
  });

export const ActivateRequest = z.object({
  key: LicenceKey,
  machineHash: z.string().regex(/^[0-9a-f]{64}$/, "machineHash must be 64 hex characters"),
  product: z.literal("mytray"),
});
export type ActivateRequest = z.infer<typeof ActivateRequest>;   // output type: key already normalised

export const ActivateResponse = z.discriminatedUnion("status", [
  z.object({ status: z.literal("active"), expiresAt: z.iso.datetime().nullable(), seatsUsed: z.number().int(), seatsTotal: z.number().int() }),
  z.object({ status: z.literal("invalid") }),
  z.object({ status: z.literal("no-seats"), seatsTotal: z.number().int() }),
]);
export type ActivateResponse = z.infer<typeof ActivateResponse>;
```

Not run — check before use.
```ts
// packages/licence/src/licence.test.ts
import { describe, expect, it } from "vitest";
import { ActivateRequest, normaliseKey } from "./licence.js";

describe("licence keys", () => {
  it.each([
    ["mytray-7k2qd-0x9vm-rt4ph-n8c3w", "MYTRAY-7K2QD-0X9VM-RT4PH-N8C3W"],
    ["7K2QD 0X9VM RT4PH N8C3W", "MYTRAY-7K2QD-0X9VM-RT4PH-N8C3W"],
    ["MYTRAY-7K2QD-OX9VM-RT4PH-N8C3W", "MYTRAY-7K2QD-0X9VM-RT4PH-N8C3W"],   // letter O typed for zero
  ])("normalises %s", (input, expected) => expect(normaliseKey(input)).toBe(expected));

  it("rejects wrong length and the letter U", () => {
    expect(normaliseKey("MYTRAY-7K2QD")).toBeNull();
    expect(normaliseKey("MYTRAY-UUUUU-UUUUU-UUUUU-UUUUU")).toBeNull();
  });

  it("parses a request and returns the canonical key", () => {
    const r = ActivateRequest.parse({ key: "7k2qd0x9vmrt4phn8c3w", machineHash: "a".repeat(64), product: "mytray" });
    expect(r.key).toBe("MYTRAY-7K2QD-0X9VM-RT4PH-N8C3W");
  });
});
```

**Step 2 — the API route, chained so Hono RPC can infer it.** The existing `createApp()` registers routes as separate statements, which loses route types in `AppType`; Hono RPC only sees routes registered in one **chained** expression. So the new feature is its own chained sub-app.

Not run — check before use.
```ts
// apps/api/src/licences.ts
import { ActivateRequest, type ActivateResponse } from "@repo/licence";
import { Hono } from "hono";
import { z } from "zod";

export type LicenceStore = {
  find(key: string): { seatsTotal: number; machines: Set<string>; expiresAt: string | null } | undefined;
};

export function licenceRoutes(store: LicenceStore) {
  return new Hono().post("/activate", async (c) => {
    const parsed = ActivateRequest.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: z.prettifyError(parsed.error) }, 400);

    const { key, machineHash } = parsed.data;
    const lic = store.find(key);
    if (!lic) return c.json({ status: "invalid" } satisfies ActivateResponse, 403);
    if (!lic.machines.has(machineHash) && lic.machines.size >= lic.seatsTotal) {
      return c.json({ status: "no-seats", seatsTotal: lic.seatsTotal } satisfies ActivateResponse, 409);
    }
    lic.machines.add(machineHash);
    return c.json({
      status: "active", expiresAt: lic.expiresAt, seatsUsed: lic.machines.size, seatsTotal: lic.seatsTotal,
    } satisfies ActivateResponse, 200);
  });
}
export type LicenceRoutes = ReturnType<typeof licenceRoutes>;

// apps/api/src/app.ts — inside createApp, before `return app;`:
//   app.route("/api/licences", licenceRoutes(licenceStore));
// with a licenceStore parameter (in-memory Map for now; the real one calls your DB or
// the licence API from [[Template - ASP.NET Core API]]).
```
Add `"@repo/licence": "workspace:*"` to `apps/api/package.json` dependencies and run `pnpm install`. Turbo's `^build` now builds `@repo/licence` before `api`, with no `turbo.json` change. Add a rate limit before going live (e.g. `hono-rate-limiter`, or at the proxy): an anonymous activation endpoint invites key guessing.

**Step 3 — the web form, using the same schema and a typed client.**

Not run — check before use.
```tsx
// apps/web/src/ActivateForm.tsx
import { ActivateRequest, type ActivateResponse } from "@repo/licence";
import { Button, Card } from "@repo/ui";
import type { LicenceRoutes } from "api/src/licences";   // types only: erased at build time
import { hc } from "hono/client";
import { useState } from "react";

const client = hc<LicenceRoutes>("/api/licences");

export function ActivateForm({ machineHash }: { machineHash: string }) {
  const [key, setKey] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = ActivateRequest.safeParse({ key, machineHash, product: "mytray" });
    if (!parsed.success) return setMessage(parsed.error.issues[0]?.message ?? "Check the key.");
    setKey(parsed.data.key);   // show the user the cleaned-up key

    const res = await client.activate.$post({ json: { key: parsed.data.key, machineHash, product: "mytray" } });
    const body = (await res.json()) as ActivateResponse | { error: string };
    if ("error" in body) return setMessage(body.error);
    setMessage(
      body.status === "active" ? `Activated: ${body.seatsUsed} of ${body.seatsTotal} PCs in use.`
      : body.status === "no-seats" ? `All ${body.seatsTotal} seats are in use. Free one in your account.`
      : "That key isn't valid.",
    );
  }

  return (
    <Card>
      <form onSubmit={submit} className="flex gap-2">
        <input aria-label="Licence key" value={key} onChange={(e) => setKey(e.target.value)}
          placeholder="MYTRAY-XXXXX-XXXXX-XXXXX-XXXXX"
          className="flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-2 font-mono dark:border-slate-700" />
        <Button type="submit">Activate</Button>
      </form>
      {message && <p role="status" className="mt-2 text-sm">{message}</p>}
    </Card>
  );
}
```
In `apps/web/package.json` add `"@repo/licence": "workspace:*"` and `"hono": "^4.13.23"` to dependencies and `"api": "workspace:*"` to devDependencies (types only, so the API's code never lands in the browser bundle). If `api/src/licences` doesn't resolve, add `"./licences": "./src/licences.ts"` to the API's `exports` for type resolution, or use a `paths` entry in `apps/web/tsconfig.json`. Because `ActivateRequest` applies a transform, the RPC input type is the schema's **input**; sending the already-normalised key keeps both sides happy.

**Step 4 — run it.** `pnpm install` → `pnpm turbo run typecheck test build`: Turbo now shows `@repo/licence#build` before `api#build` and `web#build`, and the new tests run in their own package. Change a field name in `ActivateResponse` and `pnpm typecheck` fails in both apps — that's the point.

**Step 5 — reuse elsewhere.** The [[Template - Discord Bot]] `/redeem` command can import `normaliseKey` from `@repo/licence` once the bot lives in `apps/bot` (How to extend item 1); a C# desktop app can't import it, so mirror the rules in C# and keep both sets of test vectors identical.

## What great looks like
Added 2026-12-01.

- [ ] One command at the root (`pnpm turbo run check`) lints, type-checks, tests and builds every package, with remote or local caching hits on unchanged packages.
- [ ] Package boundaries are explicit: each package has `exports`, no deep imports into another package's `src`.
- [ ] Shared schemas (Zod) are the single source of truth for API and web types; no duplicated interfaces.
- [ ] The version catalog pins every shared dependency once; `pnpm -r outdated` reviewed on a schedule.
- [ ] `typescript` stays on `^6.0.3` while typescript-eslint is installed (see the note above).
- [ ] Changesets used for every user-visible change; CHANGELOGs generated, not hand-written.
- [ ] CI runs only affected packages on PRs (`--filter=...[origin/main]`) and everything on main.
- [ ] New package checklist: tsconfig extends the shared base, scripts named the same as siblings, added to turbo pipeline.
- [ ] Circular dependencies blocked (Turborepo graph or a lint rule).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Relative imports across packages (`../../packages/ui/src/...`) | Bypasses builds and exports, breaks caching | `import { Button } from "@acme/ui"` via `workspace:*` |
| Installing a dependency in the root `package.json` for one package | Phantom dependencies | `pnpm add --filter @acme/web <pkg>` |
| `npm` or `yarn` commands in a pnpm repo | Second lockfile, broken workspace links | pnpm only; `packageManager` field set |
| Turbo `outputs` missing | Cache hits restore nothing; stale builds | List every build output directory |
| One giant tsconfig with `paths` to every package | Slow, hides boundary violations | Per-package tsconfig extending the shared one |
| `typescript@latest` (7.x) with typescript-eslint | ERESOLVE / lint crash | Pin `^6.0.3` or use the alias pair |
| Publishing internal JIT packages | Consumers get raw TS | Mark internal packages `private: true` |

## Pitfalls
| Problem | Fix |
|---|---|
| `ERR_PNPM_IGNORED_BUILDS` on install (pnpm 11+) | Use `allowBuilds: { esbuild: true }` in `pnpm-workspace.yaml`; `onlyBuiltDependencies` is ignored (done). |
| `changeset version` fails: `Command "@biomejs/biome" not found` | Changesets 3.x auto-formats with Biome through `pnpm exec`; set `"format": false` in `.changeset/config.json` (done). |
| Biome `parse` error on `@source` / `@apply` | Set `"css": { "parser": { "tailwindDirectives": true } }` in `biome.json` (done). |
| `Cannot find module '@repo/shared'` at runtime in the API | `@repo/shared` not built yet. Run via Turbo (`pnpm dev`), which builds `^build` first; check `exports` points at `dist`. |
| `ERR_UNKNOWN_FILE_EXTENSION ".tsx"` in Node | A Node app imported a JIT package (`@repo/ui`). Only bundlers can consume `.ts/.tsx` exports. |
| `Relative import paths need explicit file extensions` | NodeNext packages need `./todo.js` in imports. |
| Tailwind classes from `@repo/ui` missing | Add `@source "../../../packages/ui/src";` in the app's CSS. |
| Turbo says cache hit but output is stale | Missing `inputs`/`env` entries, or outputs folder not listed. `turbo run build --force` to confirm. |
| `pnpm dev` exits immediately | A `dev` task depends on a `persistent` task; persistent tasks can't be dependencies. Depend on `^build` instead (done). |
| Two copies of React ("Invalid hook call") | UI package lists React in `dependencies`; keep it a `peerDependency` (+ devDependency) and use the catalog. |
| `catalog:` not recognised | pnpm too old (catalogs arrived in pnpm 9.5); `corepack use pnpm@latest`. |
| `changeset publish` tries to publish apps | Apps must be `"private": true`. |
| Biome and editor fight over formatting | Install the Biome VS Code extension and set it as default formatter; remove Prettier extension settings for this repo. |

## FAQ
**Do I need a monorepo?**
Only when two or more deployable things share code (a web app and an API sharing schemas, a bot and an API sharing licence rules). One app → a single-project template is simpler.

**Turborepo or Nx?**
Turborepo for a small TS repo: one `turbo.json`, caching, `^build` ordering, nothing else to learn. Nx adds generators, project graphs and plugins — useful for big teams and mixed stacks, heavier for a one-person project.

**Compiled or just-in-time package?**
Compiled (`tsc` → `dist/`) if Node will run it (APIs, bots, scripts); just-in-time (export `.ts` source) if only Vite/Next will import it. Getting this wrong gives `ERR_UNKNOWN_FILE_EXTENSION ".tsx"` in Node.

**Why pnpm catalogs?**
So `react`, `zod`, `typescript` etc. have one version across every package. Bumping means editing one line in `pnpm-workspace.yaml`.

**Can I put the .NET app in the same repo?**
Yes, under `dotnet/` with its own `.slnx` and [[Template - .NET Solution Conventions]] files; add a `package.json` script that runs `dotnet build` if you want Turbo to order it. Shared rules (like licence-key format) must be mirrored in C# with shared test vectors, as noted in the [[#Worked example]].

**How do I deploy only one app?**
Build it with `pnpm turbo run build --filter=api...` (the app plus its dependencies), then `pnpm deploy --filter=api --prod out/` or `turbo prune api --docker` for a small Docker image. Each app deploys on its own.

**Do I need Changesets?**
Only if you publish packages or want per-package changelogs. For private apps, a root `CHANGELOG.md` and Git tags are enough ([[Versioning, Changelogs and Release Notes]]).

**Why is Turbo's cache wrong after I change an env var?**
Env vars that change output must be declared in the task's `env` array (or `globalEnv`). Otherwise Turbo replays the old build.

## Unverified / changes fast
- `changeset status` / `changeset publish` with `@changesets/cli` 3.1.0: **unverified** (status needs a commit on `main`; the config keys load and `changeset version` works).
- `@hono/node-server` 2.x: `serve()` type-checks and serves requests; the returned server's `close()` on SIGINT/SIGTERM is **unverified**.
- Turborepo schema URL `https://turborepo.com/schema.json`: turbo 2.11.13 accepts the file, but the URL itself was not fetched (**unverified**).
- `npm view typescript` returned 7.0.2 as `latest` during the build check. The catalog's `^6.0.3` stays on 6.0.3; TypeScript 7 is **untested** here.
- npm trusted publishing with Changesets: **unverified**.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — large TypeScript monorepos (pnpm + Turbo or Nx) worth reading for layout and task setup.
- [[Reference Repos - Websites and Web Apps]] — app monorepos that share UI and schemas between web and API.
- [[Architecture Case Studies - Web, Backend and SaaS]] — when shared packages help and when they slow teams down.
- [[Postmortems - Supply Chain and Update Failures]] — npm supply-chain incidents behind `allowBuilds` and lockfile rules.
- https://github.com/vercel/turborepo/tree/main/examples — official Turborepo examples (basic, with-vite, with-docker).
- https://pnpm.io/workspaces — workspace protocol and filtering.
- https://hono.dev/docs/guides/rpc — Hono RPC (`hc`), including why routes must be chained for types.
- https://zod.dev/ — Zod 4 docs (transforms, discriminated unions used in the worked example).

## Sources
- `npm view` on 2026-11-28 — turbo 2.11.13, pnpm 12.23.0, @biomejs/biome 2.6.9, @changesets/cli 3.1.0 (depends on @changesets/config ^4.1.0), @changesets/changelog-github 2.0.0, hono 4.13.23, @hono/node-server 2.1.11, typescript 6.0.3, vite 8.4.0, vitest 5.1.2, zod 4.6.7, typescript-eslint 8.74.0, prettier 3.10.1, eslint 10.16.0
- https://turborepo.com/docs/crafting-your-repository/configuring-tasks — `tasks`, `dependsOn: ["^build"]`, `persistent` (from knowledge, **unverified** this month)
- https://pnpm.io/catalogs — `catalog:` protocol (from knowledge)
- https://github.com/changesets/changesets/blob/main/docs/config-file-options.md — config options incl. `privatePackages` (from knowledge)
- https://hono.dev/docs/getting-started/nodejs — `@hono/node-server` `serve` (from knowledge)

## Related
- [[Package Managers and Build Tools]] · [[TypeScript Essentials for Apps]] · [[JavaScript Runtimes - Node, Bun and Deno]]
- [[Node and TypeScript APIs with Hono and Fastify]] · [[Deploying Backends Docker PaaS and VPS]] · [[Hosting and Deploying Websites]]
- [[Git Conventions and Templates]] · [[Versioning, Changelogs and Release Notes]] · [[Dependency and Supply-Chain Hygiene]]
- [[Coding Conventions - CSharp, TypeScript and Luau]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Template - Vite React SPA]] · [[Template - Next.js SaaS App]] · [[Template - Discord Bot]] · [[Template - .NET Solution Conventions]]
