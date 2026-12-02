# Setup: SvelteKit 3 App

This starter holds only the files written out in [[Template - SvelteKit 3 App]]. The rest of the project comes from the scaffold tool.

Run the scaffold commands below. After `npm i -D ...`, copy every file from this starter over the generated project (keep the folder layout), copy `.env.example` to `.env` and set `SESSION_SECRET` (32+ characters; the build stops without it).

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
