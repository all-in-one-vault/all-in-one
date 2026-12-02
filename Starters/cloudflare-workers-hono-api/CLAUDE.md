# feedback-api — Cloudflare Worker (Hono + D1)

## Commands
- `npm test` (Vitest in workerd, real D1) · `npm run typecheck` · `npm run dev`
- After editing wrangler.jsonc or .dev.vars: `npx wrangler types` and commit worker-configuration.d.ts
- New table/column: `npx wrangler d1 migrations create feedback <name>`; never edit applied migrations

## Rules
- Bindings come from the generated `Env`; never hand-write binding types.
- Validate every body and query with zod via `zValidator`; return 400 with field paths.
- D1: always `prepare(...).bind(...)`; never build SQL with template strings. Keyset pagination only.
- Secrets: `wrangler secret put NAME` (prod) and `.dev.vars` (local, git-ignored). Never in `vars`.
- Keep CPU low: rate-limit first, no heavy loops; Free plan is 10 ms CPU per request.
- Tests use `exports.default.fetch` from "cloudflare:workers"; add a test per route and per error path.
- Use `@cloudflare/vitest-plugin` (not the deprecated vitest-pool-workers).
