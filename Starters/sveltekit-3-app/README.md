# SvelteKit 3 App starter

SvelteKit 3 app with adapter-node, declared and validated env vars, hooks (request id, headers, errors), a todos route with form actions, and Vitest.

- **Template note:** [[Template - SvelteKit 3 App]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** sveltekit, svelte, typescript, vite, vitest, zod, node
- **Check status:** Build-checked (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- Node 20.6+ (26 used for the check) and npm

## Start here

This folder is not a complete project on its own. Follow **SETUP.md** first: it runs the scaffold command and then copies these files over the generated project.

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Create, run, test, build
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

## Build status

**This folder:** Build-checked 2026-12-02: scaffolded with the note's `npx sv@latest create` command in a scratch folder, `adapter-node`, `zod`, `vitest` added, these files copied over; `npm run check` 0 errors / 0 warnings (314 files), `npm test` 2 passed, `npm run build` passed once a `.env` with a 48-char `SESSION_SECRET` existed (without it the build stops with `env_invalid`, as designed). Built server not started.

**The note's own check:** Build check 2026-12-01: svelte-check 0 errors, 2 tests, adapter-node build, and the built server was smoke-tested (health, form actions, CSRF 403, 404).

Details of the note's build check (dates, versions, what changed) are in [[Template - SvelteKit 3 App]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `SETUP.md`: the scaffold commands from the note and how to copy these files over the generated project.
- `.env.example` with empty placeholders (copy to `.env`, never commit `.env`).
- `.gitignore` (the note does not give one).

## Not included

- Scaffold files from `sv create` (`src/app.html`, `.npmrc`, `src/lib/assets/favicon.svg`, `static/robots.txt`), see SETUP.md

## Files

```text
.env.example
.gitignore
README.md
SETUP.md
package.json
src/app.d.ts
src/env.ts
src/hooks.server.ts
src/lib/server/todos.test.ts
src/lib/server/todos.ts
src/routes/+layout.svelte
src/routes/+page.svelte
src/routes/api/health/+server.ts
src/routes/todos/+error.svelte
src/routes/todos/+page.server.ts
src/routes/todos/+page.svelte
tsconfig.json
vite.config.ts
```
