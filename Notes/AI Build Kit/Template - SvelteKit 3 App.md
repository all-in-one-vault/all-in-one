---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [buildkit, template, sveltekit, svelte, typescript, vite, node, web]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "SvelteKit 3 + Svelte 5 runes full-stack template, build-checked on 2026-12-01: config in vite.config.ts, #lib subpath imports, validated src/env.ts variables, typed hooks with request IDs and a safe handleError, progressively enhanced form actions with Zod, an error page on $app/state, a JSON health endpoint, Vitest, adapter-node, plus what changed from SvelteKit 2 and the mistakes AIs make with it."
use-when: ["starting a SvelteKit web app or small SaaS in 2026", "an AI is writing SvelteKit code and keeps using SvelteKit 2 or Svelte 4 patterns", "migrating a SvelteKit 2 app to SvelteKit 3", "adding form actions, env validation or hooks to a SvelteKit app", "choosing between SvelteKit, Next.js and Astro"]
stack: [sveltekit, svelte, typescript, vite, vitest, zod, node]
level: intermediate
---

# Template - SvelteKit 3 App

> [!summary] TL;DR
> - **Versions (npm install, 2026-12-01):** `@sveltejs/kit` `3.4.1`, `svelte` `5.59.2`, `vite` `8.4.0`, `@sveltejs/vite-plugin-svelte` `7.3.2`, `@sveltejs/adapter-node` `6.0.6`, `@sveltejs/adapter-auto` `8.0.1`, `svelte-check` `4.7.9`, `typescript` `6.0.3`, `vitest` `5.1.2`, `zod` `4.6.7`. Scaffolded with `sv` CLI `1.7.1`. Node `>=22.17` (run on Node 26.13.1).
> - **Build check (2026-12-01):** `svelte-check` 0 errors / 0 warnings (313 files), `vitest` 2 passed, `vite build` with adapter-node succeeded, and the built server was run: `/api/health` 200 with `x-request-id`, `/todos` 200, a blank title returned a 400 action failure, a valid one succeeded, a cross-origin form POST got **403** (built-in CSRF check), an unknown route 404. Starting **without** `SESSION_SECRET` failed fast with `env_invalid`. No lint/format tooling was run.
> - **SvelteKit 3 (stable 2026-10-01) changes AIs get wrong:** config lives in **`vite.config.ts`** (`sveltekit({ adapter, compilerOptions })`), not `svelte.config.js`; **`#lib/...`** replaces `$lib`, and imports need the file name (`#lib/server/todos.ts`); `tsconfig` **extends `$app/tsconfig`**; env vars are **declared in `src/env.ts`** and imported from `$app/env/public` / `$app/env/private`; `$app/stores` is **gone** (use `$app/state`); shallow routing is `goto(url, { shallow: true })`; hook types import from **`@sveltejs/kit/hooks`**.
> - **Svelte 5 runes only:** `$props`, `$state`, `$derived`, `$effect`, `{@render children()}`; no `export let`, no `$:`.
> - **Migrate a v2 app:** `npx sv migrate sveltekit-3`, then work through its TODO list.

## Use this note when
- You want a full-stack TypeScript web app with less framework weight than Next.js and real server code (unlike a static Astro site).
- An AI is generating SvelteKit code: paste the "Common AI mistakes" table into its context first; most models were trained on SvelteKit 1/2 and Svelte 4.
- Read instead: React SaaS with auth and billing wiring → [[Template - Next.js SaaS App]]; content/marketing site → [[Template - Astro Marketing Site]]; client-only tool → [[Template - Vite React SPA]]; stack choice → [[Choosing a Web Stack in 2026]]; Python API behind it → [[Template - Python FastAPI Service]].

## Decision guide

| If… | Then |
|---|---|
| Forms and pages should work without JS, then enhance | SvelteKit form actions + `use:enhance` (this template) |
| Mostly content, few interactive islands | [[Template - Astro Marketing Site]] |
| Team already knows React, or needs React-only libraries | [[Template - Next.js SaaS App]] |
| Self-host on a VPS or container | `@sveltejs/adapter-node` (this template) |
| Vercel / Netlify / Cloudflare | Their adapter, or `adapter-auto` which detects the host |
| Fully static site | `@sveltejs/adapter-static` with `prerender = true` |
| Type-safe client-to-server calls without writing endpoints | Remote functions — still **experimental** in SvelteKit 3 at launch; use form actions and `+server.ts` until they are stable |

## What changed from SvelteKit 2 (quick map)

| SvelteKit 2 | SvelteKit 3 |
|---|---|
| `svelte.config.js` with `kit: { adapter }` | `vite.config.ts`: `sveltekit({ adapter: adapter(), compilerOptions })` |
| `import x from '$lib/x'` | `import x from '#lib/x.ts'` (Node subpath imports in `package.json` `imports`) |
| `tsconfig` extends `./.svelte-kit/tsconfig.json` | `"extends": "$app/tsconfig"` |
| `$env/static/private`, `$env/dynamic/public`… | Declare in `src/env.ts` with `defineEnvVars`; import from `$app/env/private` or `$app/env/public` |
| `$app/environment` (`browser`, `dev`) | `$app/env` |
| `$app/stores` (`$page`) | `$app/state` (`page`) — removed in 3 |
| `pushState` / `replaceState` | `goto(url, { shallow: true })` |
| `$service-worker` | `$app/env`, `$app/paths`, `$app/manifest`; `self` typed from `$app/service-worker` |
| `error()` skipped `handleError` | All errors go through `handleError`, with a `kind` discriminant |
| Vite 5/6/7 | Vite 8 (Rolldown) required |

Sources: Svelte blog and Netlify changelog (2026-10), plus the generated project and `@sveltejs/kit` 3.4.1 type definitions read on 2026-12-01.

## File tree

Build-checked on 2026-12-01.

```text
app/
├── package.json
├── package-lock.json
├── vite.config.ts
├── tsconfig.json
├── .npmrc                     # engine-strict=true
├── .env                       # git-ignored; SESSION_SECRET for local runs
├── src/
│   ├── app.d.ts               # App.Error, App.Locals
│   ├── app.html
│   ├── env.ts                 # declared, validated env vars
│   ├── hooks.server.ts        # request id, headers, handleError
│   ├── lib/
│   │   ├── assets/favicon.svg
│   │   └── server/
│   │       ├── todos.ts       # server-only module (lib/server is never bundled to the client)
│   │       └── todos.test.ts
│   └── routes/
│       ├── +layout.svelte
│       ├── +page.svelte
│       ├── api/health/+server.ts
│       └── todos/
│           ├── +page.server.ts   # load + form actions
│           ├── +page.svelte
│           └── +error.svelte
└── static/robots.txt
```

## Create, run, test, build

Ran on 2026-12-01 (Node 26.13.1, npm).

```bash
npx sv@latest create app --template minimal --types ts --no-add-ons --install npm
cd app
npm i -D @sveltejs/adapter-node zod vitest
# copy the files below
npm run check     # svelte-kit sync && svelte-check
npm test          # vitest run
npm run build
PORT=3000 ORIGIN=http://localhost:3000 node --env-file=.env build
```

`adapter-node` does not read `.env` by itself; pass `--env-file` (Node 20.6+) or set real environment variables. Set `ORIGIN` to the public URL in production, or form actions fail the CSRF origin check behind a proxy.

## Files

### package.json

```json
{
	"name": "app",
	"version": "0.0.1",
	"private": true,
	"type": "module",
	"imports": {
		"#lib": "./src/lib/index.js",
		"#lib/*": "./src/lib/*"
	},
	"scripts": {
		"dev": "vite dev",
		"build": "vite build",
		"preview": "vite preview",
		"prepare": "svelte-kit sync || echo ''",
		"check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json",
		"check:watch": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json --watch",
		"test": "vitest run",
		"start": "node build"
	},
	"devDependencies": {
		"@sveltejs/adapter-auto": "^8.0.1",
		"@sveltejs/adapter-node": "^6.0.6",
		"@sveltejs/kit": "^3.2.0",
		"@sveltejs/vite-plugin-svelte": "^7.3.1",
		"svelte": "^5.57.3",
		"svelte-check": "^4.7.8",
		"typescript": "^6.0.3",
		"vite": "^8.3.8",
		"vitest": "^5.1.2",
		"zod": "^4.6.7"
	},
	"engines": {
		"node": ">=22.17"
	}
}
```

- The bare `#lib` entry points at `src/lib/index.js`; the scaffold creates `src/lib/index.ts`. This template deleted it and imports `#lib/...` paths only. Recreate it if you import bare `#lib`.
- `adapter-auto` is left from the scaffold; remove it once `adapter-node` is in use.
- Keep `typescript` on `^6.0.3` if you add ESLint with typescript-eslint (8.74.0 accepts only `typescript <6.1.0`, checked 2026-12-01). See [[TypeScript Essentials for Apps]].

### vite.config.ts

```ts
/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter()
		})
	],
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
```

Without the `vitest/config` reference, `svelte-check` reports "'test' does not exist in type 'UserConfigExport'".

### tsconfig.json

```json
{
	"extends": "$app/tsconfig",
	"compilerOptions": {
		"strict": true
	},
	"include": ["src", "vite.config.ts"]
}
```

### src/env.ts

```ts
import { defineEnvVars } from '@sveltejs/kit/env';
import { z } from 'zod';

export const variables = defineEnvVars({
	PUBLIC_APP_NAME: {
		public: true,
		static: true,
		schema: (value) => value ?? 'Todo Kit',
		description: 'Display name, inlined at build time'
	},
	SESSION_SECRET: {
		schema: z.string().min(32),
		description: 'Server-only secret, read when the app starts'
	},
	LOG_LEVEL: {
		schema: (value) => z.enum(['debug', 'info', 'warn', 'error']).parse(value ?? 'info')
	}
});
```

- `public: true` → importable from `$app/env/public` (and visible to browsers). Default is private (`$app/env/private`, server-only).
- `static: true` → inlined at build time; default is read when the app starts.
- `schema` accepts any Standard Schema (Zod 4, Valibot) or a function. The server refuses to boot with invalid values (seen in the build check).

### src/app.d.ts

```ts
declare global {
	namespace App {
		interface Error {
			message: string;
			errorId?: string;
		}
		interface Locals {
			requestId: string;
		}
	}
}

export {};
```

### src/hooks.server.ts

```ts
import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.requestId = crypto.randomUUID();
	const response = await resolve(event);
	response.headers.set('x-request-id', event.locals.requestId);
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	response.headers.set('x-content-type-options', 'nosniff');
	return response;
};

export const handleError: HandleServerError = ({ kind, error, event }) => {
	if (kind === 'unknown') {
		const errorId = event.locals.requestId ?? crypto.randomUUID();
		console.error(
			JSON.stringify({ level: 'error', errorId, path: event.url.pathname, error: String(error) })
		);
		return { message: 'Something went wrong', errorId };
	}
};
```

In SvelteKit 3 every error reaches `handleError` with `kind`: `'app'` (from `error()`), `'framework'` (404 and similar), `'validation'` (remote function arguments) or `'unknown'`. Returning nothing keeps the default message, so only unknown errors are rewritten here.

### src/lib/server/todos.ts

```ts
import { z } from 'zod';

export const TodoInput = z.object({
	title: z.string().trim().min(1, 'Title is required').max(120, 'Keep it under 120 characters')
});

export type Todo = { id: string; title: string; done: boolean; createdAt: string };

export function createStore() {
	const items = new Map<string, Todo>();
	return {
		list(): Todo[] {
			return [...items.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
		},
		add(title: string): Todo {
			const todo: Todo = {
				id: crypto.randomUUID(),
				title,
				done: false,
				createdAt: new Date().toISOString()
			};
			items.set(todo.id, todo);
			return todo;
		},
		toggle(id: string): boolean {
			const todo = items.get(id);
			if (!todo) return false;
			todo.done = !todo.done;
			return true;
		},
		remove(id: string): boolean {
			return items.delete(id);
		}
	};
}

export const store = createStore();
```

The in-memory store is shared by every visitor: it stands in for a database. Replace it with a per-user query before real use (see the worked example).

### src/lib/server/todos.test.ts

```ts
import { describe, expect, it } from 'vitest';
import { createStore, TodoInput } from './todos.ts';

describe('todo store', () => {
	it('adds, toggles and removes', () => {
		const s = createStore();
		const t = s.add('Write tests');
		expect(s.list()).toHaveLength(1);
		expect(s.toggle(t.id)).toBe(true);
		expect(s.list()[0]?.done).toBe(true);
		expect(s.remove(t.id)).toBe(true);
		expect(s.list()).toHaveLength(0);
	});

	it('rejects blank and long titles, trims the rest', () => {
		expect(TodoInput.safeParse({ title: '   ' }).success).toBe(false);
		expect(TodoInput.safeParse({ title: 'x'.repeat(121) }).success).toBe(false);
		expect(TodoInput.safeParse({ title: ' ok ' }).data?.title).toBe('ok');
	});
});
```

### src/routes/+layout.svelte

```svelte
<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import { PUBLIC_APP_NAME } from '$app/env/public';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{PUBLIC_APP_NAME}</title>
</svelte:head>

<header><a href="/">{PUBLIC_APP_NAME}</a> · <a href="/todos">Todos</a></header>
<main>{@render children()}</main>
```

### src/routes/+page.svelte

```svelte
<h1>Welcome</h1>
<p><a href="/todos">Open your todos</a></p>
```

### src/routes/todos/+page.server.ts

```ts
import { fail } from '@sveltejs/kit';
import { store, TodoInput } from '#lib/server/todos.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ todos: store.list() });

export const actions: Actions = {
	create: async ({ request }) => {
		const form = await request.formData();
		const parsed = TodoInput.safeParse({ title: form.get('title') });
		if (!parsed.success) {
			return fail(400, {
				title: String(form.get('title') ?? ''),
				error: parsed.error.issues[0]?.message ?? 'Invalid input'
			});
		}
		store.add(parsed.data.title);
		return { ok: true };
	},
	toggle: async ({ request }) => {
		const id = String((await request.formData()).get('id') ?? '');
		if (!store.toggle(id)) return fail(404, { error: 'Not found' });
	},
	remove: async ({ request }) => {
		const id = String((await request.formData()).get('id') ?? '');
		if (!store.remove(id)) return fail(404, { error: 'Not found' });
	}
};
```

### src/routes/todos/+page.svelte

```svelte
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let pending = $state(false);
	const remaining = $derived(data.todos.filter((t) => !t.done).length);
</script>

<h1>Todos <small>({remaining} left)</small></h1>

<form
	method="POST"
	action="?/create"
	use:enhance={() => {
		pending = true;
		return async ({ update }) => {
			await update();
			pending = false;
		};
	}}
>
	<label for="title">New todo</label>
	<input
		id="title"
		name="title"
		value={form && 'title' in form ? form.title : ''}
		aria-invalid={form?.error ? 'true' : undefined}
		aria-describedby="title-error"
		required
		maxlength="120"
	/>
	<button disabled={pending}>{pending ? 'Adding…' : 'Add'}</button>
	{#if form?.error}<p id="title-error" role="alert">{form.error}</p>{/if}
</form>

{#if data.todos.length === 0}
	<p>Nothing yet. Add your first todo above.</p>
{:else}
	<ul>
		{#each data.todos as todo (todo.id)}
			<li>
				<form method="POST" action="?/toggle" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button aria-pressed={todo.done} aria-label="Toggle {todo.title}">
						{todo.done ? 'Done' : 'Open'}
					</button>
				</form>
				<span class:done={todo.done}>{todo.title}</span>
				<form method="POST" action="?/remove" use:enhance>
					<input type="hidden" name="id" value={todo.id} />
					<button aria-label="Delete {todo.title}">Delete</button>
				</form>
			</li>
		{/each}
	</ul>
{/if}

<style>
	li {
		display: flex;
		gap: 0.5rem;
		align-items: center;
	}
	.done {
		text-decoration: line-through;
		opacity: 0.6;
	}
</style>
```

Every form works with JavaScript disabled (plain POST + redirect back); `use:enhance` upgrades it to a fetch without a full reload. The `form && 'title' in form` guard is needed because `form` is a union of every action's return shape.

### src/routes/todos/+error.svelte

```svelte
<script lang="ts">
	import { page } from '$app/state';
</script>

<h1>{page.status}</h1>
<p>{page.error?.message}</p>
{#if page.error?.errorId}<p>Reference: <code>{page.error.errorId}</code></p>{/if}
```

### src/routes/api/health/+server.ts

```ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => json({ status: 'ok', time: new Date().toISOString() });
```

## Adding more (not run)

### Auth guard in hooks

Not run — check before use. Session lookup itself: use your auth library or the session design in [[Auth Protocols OAuth OIDC JWT and Passkeys]].

```ts
import { redirect } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import type { Handle } from '@sveltejs/kit/hooks';

const auth: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get('session');
	event.locals.user = token ? await findUserBySessionToken(token) : null; // add `user` to App.Locals
	if (event.url.pathname.startsWith('/app') && !event.locals.user) {
		redirect(303, `/login?next=${encodeURIComponent(event.url.pathname)}`);
	}
	return resolve(event);
};

export const handle = sequence(requestIdHandle, auth);
```

Guarding in `hooks.server.ts` protects every route under `/app`, including `+server.ts` endpoints. A guard only in `+layout.server.ts` does not protect sibling endpoints or parallel loads.

### Strict CSP

Not run — check before use. SvelteKit generates nonces or hashes for its own inline scripts when `csp` is configured.

```ts
sveltekit({
	adapter: adapter(),
	csp: {
		mode: 'auto',
		directives: {
			'default-src': ['self'],
			'script-src': ['self'],
			'img-src': ['self', 'data:'],
			'object-src': ['none'],
			'base-uri': ['self']
		}
	}
});
```

That the `csp` option sits directly in the `sveltekit({...})` plugin options in v3 is **unverified**: confirm against the v3 config reference.

### Dockerfile

Not run — check before use.

```dockerfile
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
USER node
EXPOSE 3000
CMD ["node", "build"]
```

adapter-node bundles what is in `devDependencies` into `build/`; anything you move to `dependencies` must exist in `node_modules` at runtime, which the copy above covers. Pass `ORIGIN` and secrets at `docker run`.

### CI workflow

Not run — check before use.

```yaml
name: ci
on: [push, pull_request]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run check
      - run: npm test
      - run: npm run build
        env:
          SESSION_SECRET: ci-only-placeholder-value-0123456789abcdef
```

## Worked example: habit tracker SaaS (per-user data)

1. Copy the template. Add Postgres with Drizzle or Kysely in `src/lib/server/db.ts` (server-only folder).
2. Add the auth guard above; `App.Locals.user` gets `{ id, email }`.
3. Replace the shared store with queries that always include `where user_id = locals.user.id`. Actions read `locals.user` and return `fail(401)` if missing, even though the hook redirects: endpoints can be called directly.
4. `/app/habits/[id]/+page.server.ts` loads one habit by `id` **and** `user_id`; not found → `error(404)`.
5. Streak maths (dates in the user's time zone) lives in a pure module with Vitest tests for DST changes ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).
6. Playwright e2e: sign up, create a habit with JS disabled (progressive enhancement holds), check it off, reload, streak shows 1 ([[End-to-End Web Testing with Playwright]]).
7. Polish: skeleton states via `{#await}` for streamed data, focus moved to the new item after create, toast on success ([[Premium UI Polish Pass - Checklist per Platform]]).

## What great looks like
- [ ] `npm run check` (svelte-check) 0 errors and 0 warnings; tests and build pass in CI.
- [ ] Only SvelteKit 3 / Svelte 5 APIs: no `$app/stores`, `$lib`, `export let`, `$:`, `svelte.config.js` kit config.
- [ ] Every env var declared in `src/env.ts` with a schema; secrets never `public: true`.
- [ ] Server-only code lives in `src/lib/server/` or `*.server.ts`; nothing secret imported by a `.svelte` file.
- [ ] Every form works without JavaScript and is enhanced with `use:enhance`; pending and error states are visible and announced (`role="alert"`, `aria-invalid`).
- [ ] Every action and endpoint checks the user itself and filters data by owner.
- [ ] `handleError` returns a safe message plus an error ID; logs carry the same ID.
- [ ] `ORIGIN` set in production; CSRF check left on.
- [ ] Lighthouse/Web Vitals budgets met ([[Performance Budgets and Measurement Recipes]]).

## Common AI mistakes

| Mistake | Symptom | Fix |
|---|---|---|
| Putting `kit: { adapter }` in `svelte.config.js` | Adapter ignored or config error | `sveltekit({ adapter })` in `vite.config.ts` |
| `import ... from '$lib/foo'` | Module not found | `#lib/foo.ts` (explicit file) |
| `import { page } from '$app/stores'` / `$page` | Removed in 3 | `import { page } from '$app/state'`; use `page.url`, no `$` |
| `import { env } from '$env/dynamic/private'` | Old API | Declare in `src/env.ts`; import from `$app/env/private` |
| `import type { Handle } from '@sveltejs/kit'` | "has no exported member 'Handle'" (seen in the build check) | Import hook types from `@sveltejs/kit/hooks` |
| `export let data` / `$:` reactive statements | Runes-mode compile error | `let { data } = $props()`, `$derived`, `$effect` |
| `<slot />` in layouts | Deprecated in Svelte 5 | `{@render children()}` |
| `on:click` | Old event syntax | `onclick={...}` |
| `pushState` / `replaceState` for modals | Removed | `goto(url, { shallow: true, state })` |
| Remote functions in production code | Experimental flag, API may change | Form actions or `+server.ts` |
| Secrets in a universal `+page.ts` load | Runs in the browser too | `+page.server.ts` |
| Trusting the layout guard for endpoints | Data leak via direct API call | Guard in `hooks.server.ts` and check in each action |
| Shared module-level state for per-user data | One user's data visible to others (SSR runs on one server) | Per-request data via `locals` and the DB |

## Pitfalls
- **`node build` without env vars** fails with `env_invalid`. Good: it fails fast. Pass `--env-file` locally.
- **Form action 403 behind a proxy:** `ORIGIN` not set or `X-Forwarded-*` not configured.
- **`fail()` return types are unions.** Guard with `'field' in form` before reading a field only some actions return.
- **Directory imports do not resolve** with `#lib`; write `#lib/foo/index.ts`.
- **`$effect` for derived values** causes loops; use `$derived`.
- **`adapter-auto` in a Docker image** cannot detect a platform; use `adapter-node`.

## FAQ
**Is SvelteKit 3 stable?** Yes, released 2026-10-01 per the Netlify changelog and press coverage; npm `latest` was 3.4.1 on 2026-12-01.

**How hard is the v2 → v3 migration?** `npx sv migrate sveltekit-3` moves config and rewrites imports; it leaves a TODO list for env vars, service workers and shallow routing.

**Do I still need `svelte.config.js`?** Not for SvelteKit options. The v3 scaffold does not create one.

**Where do Tailwind and ESLint come from?** `npx sv add tailwindcss eslint prettier` (not run here). If ESLint pulls in typescript-eslint, keep `typescript@6`.

## Unverified / changes fast
- Remote functions were experimental at the 3.0 launch; check the current status before relying on them.
- Exact placement of `csp`, `paths` and other former `kit.*` options inside `sveltekit({...})`.
- `actions/setup-node` majors after v6.
- Hosted adapters' support for v3 features (sourcemapped stack traces, tracing).

## Sources
- Svelte blog, "SvelteKit 3 release candidate" (read 2026-12-01): config to Vite, `#lib`, `$app/tsconfig`, env vars, `handleError`, shallow routing, Vite 8, remote functions experimental.
- Netlify changelog 2026-10-01 "SvelteKit 3": stable release, migration command, `$service-worker` replacement.
- Generated project from `sv` 1.7.1 and `@sveltejs/kit` 3.4.1 `types/index.d.ts` (`defineEnvVars`, `EnvVarConfig`, `HandleServerError`, `CaughtError`), read 2026-12-01.
- Build check run on 2026-12-01 as described in the TL;DR.

## Related
- [[Template - Next.js SaaS App]] · [[Template - Astro Marketing Site]] · [[Template - Vite React SPA]] · [[Choosing a Web Stack in 2026]]
- [[Premium UI Polish Pass - Checklist per Platform]] · [[Cookbook - React and Frontend Recipes]] · [[Errors and Fixes - TypeScript, Node and Web Builds]]
- [[End-to-End Web Testing with Playwright]] · [[Secure Coding Quick Checks by Stack]] · [[AI Build Kit MOC]]
