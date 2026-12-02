---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, template, vite, react, typescript, tanstack, zustand, vitest, spa]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste Vite 8 + React 19 + strict TypeScript single-page app with TanStack Router (file-based, type-safe), TanStack Query for server state, Zustand for UI state, Tailwind v4, Zod-checked env, Vitest + Testing Library tests, Biome lint/format and static-host deploy configs. Also the front end the Tauri and Electron templates reuse."
use-when: ["building a dashboard, tool or editor that lives behind a login and needs no SEO", "an AI needs every file for a Vite + React + TanStack Router + Query project", "setting up Vitest with React Testing Library", "deciding where state goes (URL, server cache, client store)", "deploying an SPA with a history fallback"]
stack: [vite, react, typescript, tanstack-router, tanstack-query, zustand, tailwindcss, vitest, testing-library, biome, pnpm]
level: intermediate
---

# Template - Vite React SPA

> [!summary] TL;DR
> - **Versions (npm, 2026-11-28):** Vite `8.4.0`, `@vitejs/plugin-react` `6.3.0`, React `19.3.1`, TanStack Router `1.170.46` + router-plugin `1.169.0`, TanStack Query `5.108.4`, Zustand `5.1.0`, Vitest `5.1.2`, Testing Library React `16.3.3`, Tailwind `4.3.5`, Biome `2.6.9`, TypeScript `6.0.3`.
> - **State rule:** URL state (filters, tabs, ids) → **router search params**. Server data → **TanStack Query**. Purely client UI state (theme, sidebar, drafts) → **Zustand**. Nothing else.
> - **Routing:** files in `src/routes/` → `@tanstack/router-plugin` generates `src/routeTree.gen.ts` (`tsr generate` from `@tanstack/router-cli` does the same before `tsc` in `build`). Loaders call `queryClient.ensureQueryData(...)` so data starts loading before the component renders.
> - **API layer:** one file per resource exporting `queryOptions` factories and plain async functions. Components never call `fetch` directly.
> - **Deploy:** `pnpm build` → `dist/`. Every host needs a **history fallback** to `index.html` (configs included).

## Use this note when
- The app is a tool, dashboard, editor or game UI behind a login, or the front end of a Tauri/Electron app.
- An AI is scaffolding the project: give it this note and the API it should talk to.

Read instead:
- Need SEO or server rendering → [[Template - Next.js SaaS App]] or [[Template - Astro Marketing Site]]; decision in [[Choosing a Web Stack in 2026]].
- Deeper patterns for queries, caching and optimistic updates → [[Data Fetching and State on the Web]].
- Forms with validation → [[Forms and Validation with React Hook Form and Zod]].
- Installable/offline → [[PWAs and Installable Web Apps]] and [[Web Apps and PWAs Build Guide]].
- Test strategy beyond this sample → [[Testing TypeScript, Python and Rust Code]].

## File tree

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```text
my-spa/
├─ .env.example
├─ .gitignore
├─ biome.json
├─ index.html
├─ package.json
├─ tsconfig.json
├─ tsconfig.app.json
├─ tsconfig.node.json
├─ vite.config.ts
├─ public/
│  ├─ _redirects            (Netlify / Cloudflare Pages SPA fallback)
│  └─ favicon.svg
├─ vercel.json              (only if deploying to Vercel)
└─ src/
   ├─ main.tsx
   ├─ router.tsx
   ├─ env.ts
   ├─ index.css
   ├─ vite-env.d.ts
   ├─ routeTree.gen.ts      (generated, do not edit, commit it)
   ├─ api/
   │  ├─ client.ts
   │  └─ todos.ts
   ├─ stores/
   │  └─ ui-store.ts
   ├─ components/
   │  ├─ TodoList.tsx
   │  └─ AddTodoForm.tsx
   ├─ routes/
   │  ├─ __root.tsx
   │  ├─ index.tsx
   │  ├─ todos.index.tsx
   │  └─ todos.$todoId.tsx
   └─ test/
      ├─ setup.ts
      ├─ render.tsx
      ├─ ui-store.test.ts
      └─ TodoList.test.tsx
```

## Create, run, test, deploy

Not run — check before use.

```powershell
pnpm create vite@latest my-spa --template react-ts
cd my-spa
pnpm add @tanstack/react-router@^1.170.46 @tanstack/react-query@^5.108.4 zustand@^5.1.0 zod@^4.6.7
pnpm add -D @tanstack/router-plugin@^1.169.0 @tanstack/router-cli@^1.168.0 @tanstack/react-router-devtools@^1.167.4 @tanstack/react-query-devtools@^5.108.4 tailwindcss@^4.3.5 @tailwindcss/vite@^4.3.5 vitest@^5.1.2 jsdom@^31.0.1 @testing-library/react@^16.3.3 @testing-library/user-event@^14.6.13 @testing-library/jest-dom@^6.9.1 @biomejs/biome@^2.6.9
pnpm remove eslint @eslint/js eslint-plugin-react-hooks eslint-plugin-react-refresh typescript-eslint globals   # using Biome instead

pnpm dev          # http://localhost:5173
pnpm test         # vitest watch
pnpm test:run     # single run (CI)
pnpm check        # biome lint + format check
pnpm routes       # tsr generate → src/routeTree.gen.ts (build and typecheck run it too)
pnpm typecheck    # tsr generate && tsc -b --noEmit
pnpm build        # tsr generate && tsc -b && vite build → dist/
pnpm preview      # serve dist/

# Deploy (pick one)
pnpm dlx wrangler pages deploy dist --project-name my-spa
pnpm dlx netlify deploy --prod --dir dist
pnpm dlx vercel --prod
```

## Root config files

### package.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "name": "my-spa",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "engines": {
    "node": ">=22.12.0"
  },
  "scripts": {
    "dev": "vite",
    "routes": "tsr generate",
    "build": "tsr generate && tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:run": "vitest run",
    "coverage": "vitest run --coverage",
    "check": "biome check .",
    "fix": "biome check --write .",
    "typecheck": "tsr generate && tsc -b --noEmit"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.108.4",
    "@tanstack/react-router": "^1.170.46",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "zod": "^4.6.7",
    "zustand": "^5.1.0"
  },
  "devDependencies": {
    "@biomejs/biome": "^2.6.9",
    "@tailwindcss/vite": "^4.3.5",
    "@tanstack/react-query-devtools": "^5.108.4",
    "@tanstack/react-router-devtools": "^1.167.4",
    "@tanstack/router-cli": "^1.168.0",
    "@tanstack/router-plugin": "^1.169.0",
    "@testing-library/jest-dom": "^6.9.1",
    "@testing-library/react": "^16.3.3",
    "@testing-library/user-event": "^14.6.13",
    "@types/node": "^24.0.0",
    "@types/react": "^19.3.3",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.0",
    "jsdom": "^31.0.1",
    "tailwindcss": "^4.3.5",
    "typescript": "^6.0.3",
    "vite": "^8.4.0",
    "vitest": "^5.1.2"
  }
}
```

Keep `typescript` on `^6.0.3` (the version the 2026-11-28 build check used) if the project keeps create-vite's ESLint setup: typescript-eslint 8.74.0 accepts only `typescript <6.1.0`, so `pnpm add -D typescript@latest` (7.0.2 on 2026-12-01) breaks linting. This note was added on 2026-12-01, after the build check; the build check itself didn't change. Dual-compiler setup: [[TypeScript Essentials for Apps]].

`@testing-library/jest-dom` 6.10.0 is **deprecated** on npm ("Incorrect minor release with breaking changes", it needs Node >=22 and a `@testing-library/dom` peer), so this template pins `^6.9.1`, the good 6.x line. 8.0.0 (published 2026-11-19) peers on `vitest >=5 <6` and `@testing-library/dom >=10 <11`; moving to it means also adding `@testing-library/dom` (not tried here).

`@tanstack/router-cli` (`tsr generate`) writes `src/routeTree.gen.ts` with the same generator as the Vite plugin (output was byte-identical in the build check), so `tsc -b` works on a fresh clone before Vite has ever run.

### vite.config.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```ts
/// <reference types="vitest/config" />

import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // Must come before react()
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: { port: 5173, strictPort: true },
  build: { sourcemap: true, target: "es2022" },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    restoreMocks: true,
  },
});
```

### tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "files": [],
  "references": [{ "path": "./tsconfig.app.json" }, { "path": "./tsconfig.node.json" }]
}
```

### tsconfig.app.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "ES2022",
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "types": ["vite/client", "@testing-library/jest-dom"],
    "jsx": "react-jsx",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "skipLibCheck": true,
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "erasableSyntaxOnly": true,
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["src"]
}
```

### tsconfig.node.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "types": ["node"],
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "noEmit": true,
    "skipLibCheck": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

### biome.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
  "vcs": { "enabled": true, "clientKind": "git", "useIgnoreFile": true },
  "files": { "includes": ["**", "!**/routeTree.gen.ts", "!**/dist"] },
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2, "lineWidth": 110 },
  "javascript": { "formatter": { "quoteStyle": "double", "semicolons": "always" } },
  "css": { "parser": { "tailwindDirectives": true } },
  "linter": {
    "enabled": true,
    "rules": {
      "preset": "recommended",
      "correctness": { "useExhaustiveDependencies": "warn" },
      "style": { "noNonNullAssertion": "error" }
    }
  },
  "assist": { "actions": { "source": { "organizeImports": "on" } } }
}
```

### index.html

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```html
<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>My SPA</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### .env.example

Not run — check before use.

```bash
# Leave empty to use the in-memory mock API
VITE_API_URL=
VITE_APP_NAME=My SPA
```

Everything prefixed `VITE_` ends up **in the public bundle**. Never put secrets here.

### .gitignore

Not run — check before use.

```text
node_modules/
dist/
coverage/
*.local
.env
.env.*.local
node_modules/.tmp/
.tanstack/
```

`.tanstack/` is a temp folder that `tsr generate` creates.

### public/_redirects

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```text
/*    /index.html   200
```

### vercel.json

Not run — check before use.

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### public/favicon.svg

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><title>My SPA</title><rect width="32" height="32" rx="8" fill="#0ea5e9"/><circle cx="16" cy="16" r="7" fill="#fff"/></svg>
```

## Source files

### src/vite-env.d.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_APP_NAME?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

### src/env.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```ts
import { z } from "zod";

const schema = z.object({
  VITE_API_URL: z.union([z.url(), z.literal("")]).default(""),
  VITE_APP_NAME: z.string().default("My SPA"),
  MODE: z.string(),
  DEV: z.boolean(),
});

const parsed = schema.safeParse(import.meta.env);
if (!parsed.success) {
  throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
}

export const env = parsed.data;
```

### src/index.css

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --font-sans: "Segoe UI Variable", "Segoe UI", system-ui, sans-serif;
  --color-accent: oklch(0.68 0.15 237);
}

@layer base {
  body {
    @apply bg-white text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100;
  }
}
```

### src/api/client.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```ts
import { env } from "@/env";

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Thin fetch wrapper: JSON in/out, throws ApiError on non-2xx, supports AbortSignal from Query. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${env.VITE_API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
    credentials: "include",
  });
  if (!res.ok) throw new ApiError(res.status, (await res.text()) || res.statusText);
  return (res.status === 204 ? undefined : await res.json()) as T;
}
```

### src/api/todos.ts (sample feature)

Uses a real API when `VITE_API_URL` is set, else an in-memory mock so the template runs offline.

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```ts
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { env } from "@/env";
import { api } from "./client";

export const Todo = z.object({
  id: z.string(),
  title: z.string().min(1).max(200),
  done: z.boolean(),
  createdAt: z.string(),
});
export type Todo = z.infer<typeof Todo>;

// ---------- mock backend ----------
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
let mockDb: Todo[] = [
  { id: "1", title: "Read the template", done: true, createdAt: new Date(0).toISOString() },
  { id: "2", title: "Build the feature", done: false, createdAt: new Date(0).toISOString() },
];
export function __resetMock(data: Todo[]) {
  mockDb = structuredClone(data);
}
const isMockApi = () => env.VITE_API_URL === "";

// ---------- API functions ----------
export async function fetchTodos(signal?: AbortSignal): Promise<Todo[]> {
  if (isMockApi()) {
    await delay(150);
    return structuredClone(mockDb);
  }
  return z.array(Todo).parse(await api<unknown>("/todos", { signal }));
}

export async function fetchTodo(id: string, signal?: AbortSignal): Promise<Todo> {
  if (isMockApi()) {
    await delay(100);
    const t = mockDb.find((x) => x.id === id);
    if (!t) throw new Error(`Todo ${id} not found`);
    return structuredClone(t);
  }
  return Todo.parse(await api<unknown>(`/todos/${encodeURIComponent(id)}`, { signal }));
}

export async function createTodo(title: string): Promise<Todo> {
  if (isMockApi()) {
    await delay(100);
    const t: Todo = { id: crypto.randomUUID(), title, done: false, createdAt: new Date().toISOString() };
    mockDb.push(t);
    return t;
  }
  return Todo.parse(await api<unknown>("/todos", { method: "POST", body: JSON.stringify({ title }) }));
}

export async function toggleTodo(id: string, done: boolean): Promise<Todo> {
  if (isMockApi()) {
    await delay(80);
    const t = mockDb.find((x) => x.id === id);
    if (!t) throw new Error(`Todo ${id} not found`);
    t.done = done;
    return structuredClone(t);
  }
  return Todo.parse(
    await api<unknown>(`/todos/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ done }),
    }),
  );
}

// ---------- query keys + options ----------
export const todoKeys = {
  all: ["todos"] as const,
  detail: (id: string) => ["todos", id] as const,
};

export const todosQuery = () =>
  queryOptions({ queryKey: todoKeys.all, queryFn: ({ signal }) => fetchTodos(signal) });

export const todoQuery = (id: string) =>
  queryOptions({ queryKey: todoKeys.detail(id), queryFn: ({ signal }) => fetchTodo(id, signal) });
```

### src/stores/ui-store.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```ts
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type Theme = "light" | "dark" | "system";

type UiState = {
  theme: Theme;
  sidebarOpen: boolean;
  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "system",
      sidebarOpen: true,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    }),
    {
      name: "my-spa-ui",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ theme: s.theme, sidebarOpen: s.sidebarOpen }),
    },
  ),
);

/** Apply the theme class to <html>. Call once at startup and subscribe for changes. */
export function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}
```

### src/router.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: true },
  },
});

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: "intent",
  defaultPreloadStaleTime: 0, // let Query decide freshness
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
```

### src/main.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { queryClient, router } from "./router";
import { applyTheme, useUiStore } from "./stores/ui-store";

applyTheme(useUiStore.getState().theme);
useUiStore.subscribe((s) => applyTheme(s.theme));

const root = document.getElementById("root");
if (!root) throw new Error("#root missing in index.html");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
```

### src/routes/__root.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createRootRouteWithContext, Link, Outlet } from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { env } from "@/env";
import { type Theme, useUiStore } from "@/stores/ui-store";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
  notFoundComponent: () => <p className="p-8">Page not found.</p>,
  errorComponent: ({ error }) => (
    <div role="alert" className="p-8 text-red-600">
      Something went wrong: {error instanceof Error ? error.message : String(error)}
    </div>
  ),
});

function RootLayout() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);

  return (
    <div className="min-h-dvh">
      <header className="flex items-center justify-between border-b border-slate-200 px-6 py-3 dark:border-slate-800">
        <nav className="flex gap-4 text-sm font-medium">
          <Link to="/" activeProps={{ className: "text-accent" }} activeOptions={{ exact: true }}>
            {env.VITE_APP_NAME}
          </Link>
          <Link to="/todos" search={{ filter: "all" }} activeProps={{ className: "text-accent" }}>
            Todos
          </Link>
        </nav>
        <label className="text-sm">
          Theme{" "}
          <select
            className="rounded border border-slate-300 bg-transparent px-2 py-1 dark:border-slate-700"
            value={theme}
            onChange={(e) => setTheme(e.target.value as Theme)}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">
        <Outlet />
      </main>
      {env.DEV && (
        <>
          <TanStackRouterDevtools position="bottom-right" />
          <ReactQueryDevtools buttonPosition="bottom-left" />
        </>
      )}
    </div>
  );
}
```

### src/routes/index.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: () => (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Welcome</h1>
      <p className="text-slate-600 dark:text-slate-400">Vite + React + TanStack Router + Query + Zustand.</p>
      <Link
        to="/todos"
        search={{ filter: "all" }}
        className="inline-block rounded bg-accent px-4 py-2 text-white"
      >
        Open todos
      </Link>
    </section>
  ),
});
```

### src/routes/todos.index.tsx

The filter lives in the URL (`/todos?filter=open`), validated with Zod.

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { todosQuery } from "@/api/todos";
import { AddTodoForm } from "@/components/AddTodoForm";
import { TodoList } from "@/components/TodoList";

const searchSchema = z.object({
  filter: z.enum(["all", "open", "done"]).catch("all"),
});

export const Route = createFileRoute("/todos/")({
  validateSearch: searchSchema,
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(todosQuery()),
  pendingComponent: () => <p>Loading…</p>,
  component: TodosPage,
});

function TodosPage() {
  const { filter } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Todos</h1>
      <AddTodoForm />
      <fieldset className="flex gap-2" aria-label="Filter">
        {(["all", "open", "done"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => navigate({ search: { filter: f } })}
            className="rounded border px-3 py-1 text-sm aria-pressed:bg-accent aria-pressed:text-white"
          >
            {f}
          </button>
        ))}
      </fieldset>
      <TodoList filter={filter} />
    </section>
  );
}
```

### src/routes/todos.$todoId.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { todoQuery } from "@/api/todos";

export const Route = createFileRoute("/todos/$todoId")({
  loader: ({ context: { queryClient }, params }) => queryClient.ensureQueryData(todoQuery(params.todoId)),
  component: TodoDetail,
});

function TodoDetail() {
  const { todoId } = Route.useParams();
  const { data: todo } = useSuspenseQuery(todoQuery(todoId));
  return (
    <article className="space-y-3">
      <Link to="/todos" search={{ filter: "all" }} className="text-sm text-accent">
        ← All todos
      </Link>
      <h1 className="text-2xl font-semibold">{todo.title}</h1>
      <p>Status: {todo.done ? "Done" : "Open"}</p>
    </article>
  );
}
```

### src/components/TodoList.tsx

Optimistic toggle: update the cache first, roll back on error, refetch after.

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```tsx
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type Todo, todoKeys, todosQuery, toggleTodo } from "@/api/todos";

export function TodoList({ filter }: { filter: "all" | "open" | "done" }) {
  const qc = useQueryClient();
  const { data: todos } = useSuspenseQuery(todosQuery());

  const toggle = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => toggleTodo(id, done),
    onMutate: async ({ id, done }) => {
      await qc.cancelQueries({ queryKey: todoKeys.all });
      const previous = qc.getQueryData<Todo[]>(todoKeys.all);
      qc.setQueryData<Todo[]>(todoKeys.all, (old) => old?.map((t) => (t.id === id ? { ...t, done } : t)));
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(todoKeys.all, ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: todoKeys.all }),
  });

  const visible = todos.filter((t) => (filter === "all" ? true : filter === "done" ? t.done : !t.done));

  if (visible.length === 0) return <p className="text-slate-500">Nothing here.</p>;

  return (
    <ul
      className="divide-y divide-slate-200 rounded border border-slate-200 dark:divide-slate-800 dark:border-slate-800"
      aria-label="Todos"
    >
      {visible.map((t) => (
        <li key={t.id} className="flex items-center gap-3 px-4 py-2">
          <input
            type="checkbox"
            checked={t.done}
            aria-label={`Mark "${t.title}" as ${t.done ? "open" : "done"}`}
            onChange={() => toggle.mutate({ id: t.id, done: !t.done })}
          />
          <Link
            to="/todos/$todoId"
            params={{ todoId: t.id }}
            className={t.done ? "line-through opacity-60" : ""}
          >
            {t.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
```

### src/components/AddTodoForm.tsx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```tsx
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createTodo, todoKeys } from "@/api/todos";

export function AddTodoForm() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const add = useMutation({
    mutationFn: createTodo,
    onSuccess: () => {
      setTitle("");
      return qc.invalidateQueries({ queryKey: todoKeys.all });
    },
  });

  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const trimmed = title.trim();
        if (trimmed) add.mutate(trimmed);
      }}
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="What needs doing?"
        aria-label="New todo"
        maxLength={200}
        className="flex-1 rounded border border-slate-300 bg-transparent px-3 py-2 dark:border-slate-700"
      />
      <button
        type="submit"
        disabled={add.isPending}
        className="rounded bg-accent px-4 py-2 text-white disabled:opacity-50"
      >
        {add.isPending ? "Adding…" : "Add"}
      </button>
      {add.isError && (
        <p role="alert" className="text-sm text-red-600">
          {add.error.message}
        </p>
      )}
    </form>
  );
}
```

### src/test/setup.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```ts
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
  localStorage.clear();
});
```

### src/test/render.tsx

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { type ReactElement, Suspense } from "react";

/** Render with a fresh QueryClient (no retries) so tests never share cache. */
export function renderWithQuery(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <Suspense fallback={<p>Loading…</p>}>{ui}</Suspense>
      </QueryClientProvider>,
    ),
  };
}
```

### src/test/ui-store.test.ts

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```ts
import { beforeEach, describe, expect, it } from "vitest";
import { useUiStore } from "@/stores/ui-store";

describe("ui store", () => {
  beforeEach(() => useUiStore.setState({ theme: "system", sidebarOpen: true }));

  it("sets the theme", () => {
    useUiStore.getState().setTheme("dark");
    expect(useUiStore.getState().theme).toBe("dark");
  });

  it("toggles the sidebar", () => {
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });
});
```

### src/test/TodoList.test.tsx

`TodoList` renders `<Link>`, which needs a router. The test mocks `Link` as a plain anchor to keep the unit test small; full navigation belongs in a Playwright test.

Built with Node 26 on 2026-11-28 (type-checked, built and tests passed, not run).

```tsx
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { __resetMock } from "@/api/todos";
import { TodoList } from "@/components/TodoList";
import { renderWithQuery } from "./render";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, className }: { children: ReactNode; className?: string }) => (
    <a href="/" className={className}>
      {children}
    </a>
  ),
}));

describe("TodoList", () => {
  beforeEach(() =>
    __resetMock([
      { id: "a", title: "Open task", done: false, createdAt: "2026-11-28T00:00:00.000Z" },
      { id: "b", title: "Done task", done: true, createdAt: "2026-11-28T00:00:00.000Z" },
    ]),
  );

  it("filters to open todos", async () => {
    renderWithQuery(<TodoList filter="open" />);
    expect(await screen.findByText("Open task")).toBeInTheDocument();
    expect(screen.queryByText("Done task")).not.toBeInTheDocument();
  });

  it("toggles a todo optimistically", async () => {
    renderWithQuery(<TodoList filter="all" />);
    const box = await screen.findByRole("checkbox", { name: /Open task/ });
    await userEvent.click(box);
    await waitFor(() => expect(box).toBeChecked());
  });
});
```

## How to extend

1. **New page:** add `src/routes/settings.tsx` exporting `export const Route = createFileRoute("/settings")({ component })`. Save; the plugin updates `routeTree.gen.ts`. Link with `<Link to="/settings">` (type-checked).
2. **Nested layout:** `src/routes/app.tsx` (renders `<Outlet />`) + `src/routes/app.index.tsx`, `src/routes/app.billing.tsx`.
3. **Auth guard:** add `auth` to the router context and use `beforeLoad: ({ context }) => { if (!context.auth.user) throw redirect({ to: "/login" }) }` on a pathless layout route `src/routes/_authed.tsx`; protected pages go in `src/routes/_authed/`.
4. **New resource:** copy `src/api/todos.ts`: Zod schema → API functions → `xKeys` → `xQuery()` factories. Prefetch in route `loader`, read with `useSuspenseQuery`.
5. **Forms:** React Hook Form + Zod resolver ([[Forms and Validation with React Hook Form and Zod]]).
6. **Components:** shadcn/ui works with Vite (`pnpm dlx shadcn@latest init`); set the `@` alias first (done).
7. **E2E tests:** add Playwright with `webServer: { command: "pnpm preview", url: "http://localhost:4173" }` ([[UI Automation for Desktop and Web]]).
8. **Use as a desktop front end:** this exact `src/` drops into [[Template - Tauri 2 Desktop App]] or [[Template - Electron App]]; replace `api/client.ts` with IPC calls.

## Checklist
- [ ] `pnpm check`, `pnpm test:run`, `pnpm build` green
- [ ] `routeTree.gen.ts` committed and ignored by the linter
- [ ] No secrets in any `VITE_*` variable
- [ ] Host has the history fallback (`_redirects`, `vercel.json` or `not_found_handling: "single-page-application"`)
- [ ] Error and not-found components set on the root route
- [ ] Devtools only render in dev (`env.DEV`)
- [ ] `<title>` and `lang` set; keyboard and screen-reader check done ([[Web Accessibility WCAG 2.2 AA]])

## Build check (2026-11-28)
- **Tools:** Node 26.13.1, npm 11.20.0, pnpm 12.23.0 (`npx pnpm@latest`), Windows 11. Installed: vite 8.4.0, @vitejs/plugin-react 6.3.0, react / react-dom 19.3.1, @tanstack/react-router 1.170.46, router-plugin 1.169.0, router-cli 1.168.0, react-query 5.108.4, zustand 5.1.0, zod 4.6.7, vitest 5.1.2, jsdom 31.0.1, Testing Library react 16.3.3 / user-event 14.6.13 / jest-dom 6.9.1, Biome 2.6.9, TypeScript 6.0.3, @types/node 24.19.4. Every other pin in the note exists on npm.
- **Commands** (with no `routeTree.gen.ts`, like a fresh project): `pnpm install` → `pnpm check` → `pnpm typecheck` → `pnpm test:run` → `pnpm build`.
- **Result:** Biome checks 27 files with no errors; `tsc -b` clean; Vitest 2 files / 4 tests passed; `vite build` made `dist/` (main chunk 411 kB, 129 kB gzip; the todos routes split into their own chunks; devtools are not in the production bundle) and copied `_redirects`. `tsr generate` and the Vite plugin wrote the same `routeTree.gen.ts`. Harmless output: a Node "circular dependency" warning from `tsr`, and a Rolldown `SOURCEMAP_BROKEN` warning about `@tailwindcss/vite`.
- **Changes and why:**
  1. `src/api/client.ts`: `public readonly status` parameter property → a normal field set in the constructor. `erasableSyntaxOnly` rejects parameter properties (TS1294).
  2. `src/routes/__root.tsx`: `error` in `errorComponent` is `unknown` in this router version (TS18046), so the message is read only when it is an `Error`.
  3. Added `@tanstack/router-cli` and `tsr generate` in front of `build` and `typecheck` (plus a `routes` script). Before, `tsc -b` ran before Vite and failed with "Cannot find module './routeTree.gen'", and the route types fell apart with it.
  4. `@testing-library/jest-dom` `^6.10.0` → `^6.9.1`: 6.10.0 is deprecated on npm.
  5. `biome.json`: `"recommended": true` → `"preset": "recommended"` (what `biome migrate` writes for 2.6), and `css.parser.tailwindDirectives: true` so Biome can parse `@theme`, `@custom-variant` and `@apply` in `index.css`.
  6. Biome lint fixes: `useMock` → `isMockApi` in `todos.ts` (a `use*` name trips `useHookAtTopLevel`); the filter buttons sit in a `<fieldset>` instead of `<div role="group">` (`useSemanticElements`); the test mock `Link` uses `href="/"` instead of `"#"` (`useValidAnchor`); `favicon.svg` gets a `<title>` (Biome 2.6 also lints SVG files).
  7. Formatting by `biome check --write` (lines over 110 characters, import order in `vite.config.ts`, the `engines` object in `package.json`) is copied into the blocks above, so `pnpm check` passes as pasted.
  8. `.gitignore`: added `.tanstack/`.
- **Still unverified:** `pnpm create vite` and the `pnpm add` / `pnpm remove` steps (files were written by hand from this note), `pnpm dev` and `pnpm preview`, the app in a browser (routing, theme switch, devtools), a real `VITE_API_URL` backend, coverage (`@vitest/coverage-v8` is not installed), Playwright e2e, and every deploy command and host fallback.

## Worked example
**Extend this template with a real feature: an account page with server-saved preferences and licence seats.** It's the page a buyer of a paid desktop app opens on the web: change preferences (saved to the API, applied instantly with an optimistic update) and see which PCs use their licence, with a "Deactivate" button to free a seat. It uses every rule of the template: the tab lives in the URL, server data in TanStack Query, nothing in Zustand except UI-only state. The backend endpoints match the licence API in [[Template - ASP.NET Core API]]'s worked example (plus a `GET/PATCH /v1/me/preferences` pair and a `DELETE` for activations).

Files added:

| File | What |
|---|---|
| `src/api/account.ts` | Zod schemas, API functions with offline mock, query keys and options |
| `src/routes/account.tsx` | the page; `?tab=preferences|devices` |
| `src/components/PreferencesForm.tsx` | optimistic save |
| `src/components/DeviceList.tsx` | list + deactivate with confirm |
| `src/test/account.test.tsx` | tests |
| `src/routes/__root.tsx` | one more `<Link>` (small edit) |

**Step 1 — the API module (same shape as `todos.ts`).**

Not run — check before use.
```ts
// src/api/account.ts
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { env } from "@/env";
import { api } from "./client";

export const Preferences = z.object({
  emailUpdates: z.boolean(),
  betaChannel: z.boolean(),
  displayName: z.string().trim().min(1).max(50),
});
export type Preferences = z.infer<typeof Preferences>;

export const Device = z.object({
  id: z.string(),
  name: z.string(),            // "Gaming PC" — set by the app, from the machine name
  lastSeenAt: z.string(),
});
export type Device = z.infer<typeof Device>;

export const DevicesResponse = z.object({ seatsTotal: z.number().int(), devices: z.array(Device) });
export type DevicesResponse = z.infer<typeof DevicesResponse>;

// ---------- mock backend (VITE_API_URL empty) ----------
const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
let mockPrefs: Preferences = { emailUpdates: true, betaChannel: false, displayName: "Player One" };
let mockDevices: DevicesResponse = {
  seatsTotal: 3,
  devices: [
    { id: "d1", name: "Gaming PC", lastSeenAt: "2026-11-27T20:00:00.000Z" },
    { id: "d2", name: "Laptop", lastSeenAt: "2026-10-02T09:30:00.000Z" },
  ],
};
export function __resetAccountMock(p: Preferences, d: DevicesResponse, failNextSave = false) {
  mockPrefs = structuredClone(p);
  mockDevices = structuredClone(d);
  failSave = failNextSave;
}
let failSave = false;
const isMockApi = () => env.VITE_API_URL === "";

export async function fetchPreferences(signal?: AbortSignal): Promise<Preferences> {
  if (isMockApi()) { await delay(80); return structuredClone(mockPrefs); }
  return Preferences.parse(await api<unknown>("/v1/me/preferences", { signal }));
}

export async function savePreferences(patch: Partial<Preferences>): Promise<Preferences> {
  if (isMockApi()) {
    await delay(120);
    if (failSave) { failSave = false; throw new Error("Server said no"); }
    mockPrefs = Preferences.parse({ ...mockPrefs, ...patch });
    return structuredClone(mockPrefs);
  }
  return Preferences.parse(await api<unknown>("/v1/me/preferences", { method: "PATCH", body: JSON.stringify(patch) }));
}

export async function fetchDevices(signal?: AbortSignal): Promise<DevicesResponse> {
  if (isMockApi()) { await delay(80); return structuredClone(mockDevices); }
  return DevicesResponse.parse(await api<unknown>("/v1/me/licence/devices", { signal }));
}

export async function deactivateDevice(id: string): Promise<void> {
  if (isMockApi()) { await delay(100); mockDevices.devices = mockDevices.devices.filter((d) => d.id !== id); return; }
  await api<void>(`/v1/me/licence/devices/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export const accountKeys = {
  prefs: ["account", "preferences"] as const,
  devices: ["account", "devices"] as const,
};
export const preferencesQuery = () =>
  queryOptions({ queryKey: accountKeys.prefs, queryFn: ({ signal }) => fetchPreferences(signal) });
export const devicesQuery = () =>
  queryOptions({ queryKey: accountKeys.devices, queryFn: ({ signal }) => fetchDevices(signal) });
```

**Step 2 — the route, with the tab in the URL.** A refresh or a shared link opens the same tab; the loader prefetches both queries in parallel.

Not run — check before use.
```tsx
// src/routes/account.tsx
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { devicesQuery, preferencesQuery } from "@/api/account";
import { DeviceList } from "@/components/DeviceList";
import { PreferencesForm } from "@/components/PreferencesForm";

const tabs = ["preferences", "devices"] as const;

export const Route = createFileRoute("/account")({
  validateSearch: z.object({ tab: z.enum(tabs).catch("preferences") }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([queryClient.ensureQueryData(preferencesQuery()), queryClient.ensureQueryData(devicesQuery())]),
  pendingComponent: () => <p>Loading…</p>,
  component: AccountPage,
});

function AccountPage() {
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Account</h1>
      <div role="tablist" aria-label="Account sections" className="flex gap-2 border-b border-slate-200 dark:border-slate-800">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            onClick={() => navigate({ search: { tab: t }, replace: true })}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm capitalize aria-selected:border-accent aria-selected:text-accent"
          >
            {t}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "preferences" ? <PreferencesForm /> : <DeviceList />}
      </div>
    </section>
  );
}
```
`replace: true` keeps tab clicks out of the back-button history. Keyboard arrow-key movement between tabs is part of the WAI-ARIA tabs pattern; add it or use a headless tabs component ([[UI Component Behaviour Specs - Navigation, Overlays and Data]]). Biome may ask for `<button role="tab">` to be a semantic element — keep the role, it's the correct ARIA pattern, and suppress `useSemanticElements` on that line with a comment.

**Step 3 — optimistic preference toggles.** Same pattern as the todo toggle: patch the cache, roll back on error, refetch after.

Not run — check before use.
```tsx
// src/components/PreferencesForm.tsx
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { accountKeys, type Preferences, preferencesQuery, savePreferences } from "@/api/account";

export function PreferencesForm() {
  const qc = useQueryClient();
  const { data: prefs } = useSuspenseQuery(preferencesQuery());
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: savePreferences,
    onMutate: async (patch) => {
      setError(null);
      await qc.cancelQueries({ queryKey: accountKeys.prefs });
      const previous = qc.getQueryData<Preferences>(accountKeys.prefs);
      qc.setQueryData<Preferences>(accountKeys.prefs, (old) => (old ? { ...old, ...patch } : old));
      return { previous };
    },
    onError: (e, _patch, ctx) => {
      if (ctx?.previous) qc.setQueryData(accountKeys.prefs, ctx.previous);
      setError(e instanceof Error ? e.message : "Could not save");
    },
    onSettled: () => qc.invalidateQueries({ queryKey: accountKeys.prefs }),
  });

  const toggle = (key: "emailUpdates" | "betaChannel", label: string, hint: string) => (
    <label className="flex items-start justify-between gap-4 rounded border border-slate-200 p-4 dark:border-slate-800">
      <span>
        <span className="font-medium">{label}</span>
        <span className="block text-sm text-slate-500">{hint}</span>
      </span>
      <input type="checkbox" checked={prefs[key]} onChange={(e) => save.mutate({ [key]: e.target.checked })} />
    </label>
  );

  return (
    <div className="space-y-3">
      {toggle("emailUpdates", "Product emails", "New versions and occasional offers. No spam.")}
      {toggle("betaChannel", "Beta updates", "Get beta builds in the desktop app. They may have bugs.")}
      {error && <p role="alert" className="text-sm text-red-600">{error} — your change was undone.</p>}
    </div>
  );
}
```

**Step 4 — devices with a confirm step.** Destructive, so no optimistic removal: wait for the server, then refetch.

Not run — check before use.
```tsx
// src/components/DeviceList.tsx
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { accountKeys, deactivateDevice, devicesQuery } from "@/api/account";

const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

export function DeviceList() {
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(devicesQuery());
  const [confirming, setConfirming] = useState<string | null>(null);
  const remove = useMutation({
    mutationFn: deactivateDevice,
    onSuccess: () => qc.invalidateQueries({ queryKey: accountKeys.devices }),
    onSettled: () => setConfirming(null),
  });

  return (
    <div className="space-y-3">
      <p className="text-sm">{data.devices.length} of {data.seatsTotal} PCs in use.</p>
      <ul className="space-y-2" aria-label="Activated PCs">
        {data.devices.map((d) => (
          <li key={d.id} className="flex items-center justify-between rounded border border-slate-200 px-4 py-3 dark:border-slate-800">
            <span>{d.name} <span className="text-sm text-slate-500">· last seen {fmt.format(new Date(d.lastSeenAt))}</span></span>
            {confirming === d.id ? (
              <span className="flex gap-2">
                <button type="button" className="text-sm text-red-600" disabled={remove.isPending} onClick={() => remove.mutate(d.id)}>
                  {remove.isPending ? "Removing…" : "Yes, deactivate"}
                </button>
                <button type="button" className="text-sm" onClick={() => setConfirming(null)}>Cancel</button>
              </span>
            ) : (
              <button type="button" className="text-sm" onClick={() => setConfirming(d.id)}>Deactivate</button>
            )}
          </li>
        ))}
      </ul>
      {remove.isError && <p role="alert" className="text-sm text-red-600">Couldn't deactivate. Try again.</p>}
    </div>
  );
}
```
Then add `<Link to="/account" search={{ tab: "preferences" }} activeProps={{ className: "text-accent" }}>Account</Link>` to the nav in `__root.tsx`, and protect the route with the `_authed` layout from "How to extend" item 3 once real auth exists.

**Step 5 — tests.**

Not run — check before use.
```tsx
// src/test/account.test.tsx
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { __resetAccountMock } from "@/api/account";
import { DeviceList } from "@/components/DeviceList";
import { PreferencesForm } from "@/components/PreferencesForm";
import { renderWithQuery } from "./render";

const prefs = { emailUpdates: true, betaChannel: false, displayName: "P1" };
const devices = { seatsTotal: 3, devices: [{ id: "d1", name: "Gaming PC", lastSeenAt: "2026-11-27T20:00:00.000Z" }] };

describe("account", () => {
  beforeEach(() => __resetAccountMock(prefs, devices));

  it("rolls a preference back when the save fails", async () => {
    __resetAccountMock(prefs, devices, true);
    renderWithQuery(<PreferencesForm />);
    const beta = await screen.findByRole("checkbox", { name: /Beta updates/ });
    await userEvent.click(beta);
    expect(await screen.findByRole("alert")).toHaveTextContent(/undone/);
    await waitFor(() => expect(beta).not.toBeChecked());
  });

  it("deactivates a device only after confirming", async () => {
    renderWithQuery(<DeviceList />);
    await userEvent.click(await screen.findByRole("button", { name: "Deactivate" }));
    await userEvent.click(screen.getByRole("button", { name: "Yes, deactivate" }));
    await waitFor(() => expect(screen.queryByText("Gaming PC")).not.toBeInTheDocument());
    expect(screen.getByText("0 of 3 PCs in use.")).toBeInTheDocument();
  });
});
```

**Watch for:** `credentials: "include"` in `api/client.ts` means the API needs CORS with `Access-Control-Allow-Credentials: true` and an explicit origin (not `*`); cookies across sites also need `SameSite=None; Secure`. Easier: serve the SPA and API from the same site (`app.example.com` + `app.example.com/api`).

## What great looks like
Added 2026-12-01.

- [ ] `pnpm typecheck`, `biome ci .`, `pnpm test` and `pnpm build` pass; bundle size recorded and budgeted (initial JS < ~200 KB gzip for a tool app).
- [ ] Server state only in TanStack Query (with sensible `staleTime`), UI state only in Zustand or local state; no data copied between them.
- [ ] Routes are type-safe; search params validated with Zod and used for filters/sort/page so links are shareable.
- [ ] Every query renders loading, empty, error-with-retry and success states; mutations show pending and roll back optimistic changes on error.
- [ ] Error boundary per route with a "Try again" action and an error id.
- [ ] Env vars validated at startup; nothing secret in `VITE_*` (it ships to the browser).
- [ ] Accessible: focus management on route change, labelled controls, keyboard-only flows tested.
- [ ] Static host config includes SPA fallback, caching headers for hashed assets and security headers.
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], web section). For a full-stack alternative see [[Template - SvelteKit 3 App]].

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `useEffect` + `fetch` + `useState` for server data | Races, no caching, duplicate requests | TanStack Query |
| Putting fetched data into Zustand | Two sources of truth | Query cache is the source; select from it |
| Secrets in `VITE_` env vars | Public in the bundle | Keep secrets on a backend |
| React Router examples in a TanStack Router app | Mixed APIs, wrong types | TanStack Router's `createFileRoute` and `Link` |
| `key={index}` on dynamic lists | Wrong item state after reorder | Stable ids |
| Missing SPA fallback on the host | Deep links 404 on refresh | Host rewrite to `index.html` |
| `typescript@latest` with ESLint kept | typescript-eslint rejects TS 7 | Keep `^6.0.3` (see above) |
| Global CSS overrides fighting Tailwind | Inconsistent styles | Tokens in `@theme`, utilities in components |

## Pitfalls
| Problem | Fix |
|---|---|
| `Cannot find module './routeTree.gen'` on first build | Run `pnpm routes` (`tsr generate`). The `build` and `typecheck` scripts run it first. Keep `tanstackRouter()` **before** `react()` in `vite.config.ts`. |
| TS1294 "This syntax is not allowed when 'erasableSyntaxOnly' is enabled" | No constructor parameter properties, enums or namespaces. Declare the field and assign it in the constructor. |
| `'error' is of type 'unknown'` in `errorComponent` | Narrow it: `error instanceof Error ? error.message : String(error)`. |
| Biome parse errors on `@theme` / `@apply` in CSS | Set `"css": { "parser": { "tailwindDirectives": true } }` in `biome.json`. |
| Biome `useHookAtTopLevel` on a plain helper | Any function named `use*` is treated as a hook. Rename it (`isMockApi`). |
| Route file ignored | File must export `Route` created with `createFileRoute("<exact path>")`; the plugin rewrites the path string on save if it is wrong. |
| Refresh on `/todos/2` gives 404 in production | Add the SPA fallback for your host. |
| Data fetched twice (loader + component) | Use the same `queryOptions` factory in both; `ensureQueryData` fills the cache the component reads. |
| Stale UI after a mutation | `invalidateQueries({ queryKey: todoKeys.all })` in `onSuccess`/`onSettled`; keys must match exactly. |
| Zustand component re-renders on every store change | Select single fields: `useUiStore((s) => s.theme)`, not `useUiStore()`. |
| Persisted store breaks after you rename a field | Bump `version` and add `migrate` in `persist` options. |
| `toBeInTheDocument` is not a function | `import "@testing-library/jest-dom/vitest"` in `setup.ts` and list `setupFiles` in the Vite `test` block. |
| `document is not defined` in tests | `environment: "jsdom"` missing, or the file runs under a different Vitest project. |
| `import.meta.env.VITE_X` undefined | Var must start with `VITE_`, and the dev server needs a restart after editing `.env`. |
| Biome formats `routeTree.gen.ts` and the plugin rewrites it in a loop | Keep it in `files.includes` as `!**/routeTree.gen.ts`. |

## FAQ
**SPA or Next.js?**
SPA (this template) for tools, dashboards and app UIs behind a login, where SEO doesn't matter and a static host is enough. Next.js when pages must be indexed, or you want server code next to the UI. See [[Choosing a Web Stack in 2026]].

**Why TanStack Router and not React Router?**
Type-safe links, params and search params checked by TypeScript, plus loaders that work with TanStack Query. React Router 7 is a fine choice too; the state rules in this note don't change.

**Where does this piece of state go?**
In the URL if it should survive a refresh or be shareable (filters, tabs, ids); in TanStack Query if it comes from the server; in Zustand only for UI-only state (theme, sidebar). The [[#Worked example]] puts the tab in the URL and preferences in Query.

**Can I put an API key in `VITE_*`?**
No. Everything with a `VITE_` prefix is baked into the public JS bundle. Call your own backend, which holds the secret.

**Why do I get a 404 when I refresh a deep link in production?**
The host doesn't know about client routes. Add the history fallback (`public/_redirects`, `vercel.json`, or the host's single-page-app setting).

**How do I add login?**
Put the user in router context and guard a pathless `_authed` layout with `beforeLoad` (How to extend item 3). The session itself should be an httpOnly cookie set by your backend, not a token in `localStorage` ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]).

**Can this front end run inside Tauri or Electron?**
Yes, unchanged: swap `api/client.ts` for IPC calls ([[Template - Tauri 2 Desktop App]], [[Template - Electron App]]).

**How big is the bundle?**
About 411 kB raw / 129 kB gzip for the main chunk in the 2026-11-28 build, with routes split into their own chunks. Check yours with `pnpm build` and keep the main chunk under ~200 kB gzip for fast first loads.

## Unverified / changes fast
- Moving to `@testing-library/jest-dom` 7 or 8 (needs `@testing-library/dom`): not tried.
- Runtime behaviour in a real browser (navigation, preloading on hover, theme switch, devtools in dev): not run; only the unit tests ran (in jsdom).
- Deploy commands for Cloudflare Pages, Netlify and Vercel and their SPA fallbacks: not tested.
- Proven by the 2026-11-28 build and removed from this list: Vitest 5 config keys, `@vitejs/plugin-react` 6 peers (`oxc-transform-react`, `@rolldown/plugin-babel` and `babel-plugin-react-compiler` are marked optional), the Biome 2.6 `files.includes` negation (`routeTree.gen.ts` is skipped), the `tanstackRouter` import name, and TypeScript 6 `erasableSyntaxOnly` + explicit `types`.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — open-source React apps and dashboards to compare structure and state handling with.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — tabs, dialogs and data-table behaviour (keyboard, focus) for pages like the worked example.
- [[UI Component Behaviour Specs - Inputs and Selection]] — toggles, checkboxes and selects.
- [[Screen Blueprints - Common App and Web Screens]] — account, settings and device-management screen layouts.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — stale-while-revalidate and optimistic update reasoning behind TanStack Query.
- https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates — the optimistic pattern used in `TodoList` and the worked example.
- https://www.w3.org/WAI/ARIA/apg/patterns/tabs/ — WAI-ARIA tabs pattern (roles, arrow keys).
- https://vite.dev/guide/ — Vite docs (env variables, build, static deploy).

## Sources
- `npm view` on 2026-11-28 — every version in the TL;DR, plus peers: vitest 5.1.2 peer `vite ^6.4 || ^7 || ^8`, Node `^22.12 || ^24 || >=26`; @vitejs/plugin-react 6.3.0 peer `vite ^8`; @tanstack/router-plugin 1.169.0 peer `vite >=6`
- Local build check on 2026-11-28 (see "Build check (2026-11-28)" above): Biome, `tsr generate`, `tsc -b`, Vitest and `vite build`; `npm view @testing-library/jest-dom@6.10.0 deprecated`
- https://registry.npmjs.org/vite/latest — Vite 8.4.0, Node `^20.19.0 || >=22.12.0` (checked 2026-11)
- https://tanstack.com/router/latest/docs/framework/react/quick-start — file-based routing and plugin order (from knowledge, **unverified** this month)
- https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates — optimistic update pattern (from knowledge)
- https://zustand.docs.pmnd.rs/integrations/persisting-store-data — `persist`, `partialize`, `version` (from knowledge)

## Related
- [[Choosing a Web Stack in 2026]] · [[Data Fetching and State on the Web]] · [[TypeScript and React Patterns for Websites]]
- [[Forms and Validation with React Hook Form and Zod]] · [[Tailwind CSS v4 and Component Libraries]] · [[PWAs and Installable Web Apps]]
- [[Testing TypeScript, Python and Rust Code]] · [[UI Automation for Desktop and Web]] · [[Hosting and Deploying Websites]]
- [[Template - Tauri 2 Desktop App]] · [[Template - Electron App]] · [[Template - TypeScript Monorepo]]
- [[Cookbook - TypeScript and Node Everyday Tasks]] · [[Coding Conventions - CSharp, TypeScript and Luau]]
