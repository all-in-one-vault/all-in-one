---
created: 2026-12-02
updated: 2026-12-02
tags: [examples, web-development, astro]
source: claude-chat
cssclasses: [sec-buildkit]
type: example
summary: "Example project: Orbitask, a landing page with a working waitlist (Astro 7 + Tailwind v4 + one Node server route), built only from vault notes, with smoke, axe and screenshot checks."
use-when: ["you want a finished reference for a landing page or waitlist", "checking how the website notes turn into real code"]
---

# Orbitask — landing page + waitlist (example)

A one-page marketing site for a made-up task planner, with a **working waitlist**: email form → validation → JSON file store → inline success state. Dark and light themes, phone layout, no third-party scripts. Part of the [[Examples Gallery]].

![Desktop, dark](screenshots/example-landing-desktop.png)

| Phone (390 px) | Light theme | After joining |
|---|---|---|
| ![landing phone](screenshots/example-landing-phone.png) | ![landing desktop light](screenshots/example-landing-desktop-light.png) | ![landing success](screenshots/example-landing-success.png) |

Full page: `screenshots/example-landing-desktop-full.png` · error state: `screenshots/example-landing-error.png`.

## Vault notes it follows
- [[Build a Website Start to Finish]] — order of work, `site` in config, SEO head, 404, `_headers`, robots, "no invented numbers" rule.
- [[Template - Astro Marketing Site]] — file layout, `BaseHead`/`BaseLayout`, `astro/zod`, how-to-extend item 7 (one on-demand route for a waitlist, everything else static).
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — neutral ramp + one accent, dark tone ladder, 3 radii, 1 px borders, glass only on the sticky header, tight display tracking, tabular numbers, 150 ms motion.
- [[Premium UI Polish Pass - Checklist per Platform]] (web list) — tokens in `@theme`, `:focus-visible` rings, pending state that blocks double submit, inline errors tied with `aria-describedby`, theme follows the OS with a saved override, 320 px without horizontal scroll, styled 404.

## What's inside
```text
src/
  consts.ts                 site name, copy, nav
  styles/global.css         Tailwind v4 tokens (light + [data-theme=dark])
  components/               BaseHead (SEO + no-flash theme), Header (glass, theme toggle), Footer,
                            WaitlistForm (states: idle, pending, error, success, already joined),
                            AppPreview (HTML mock of the product, crisp in both themes)
  pages/                    index, privacy, thanks + join-error (no-JS fallbacks), 404
  pages/api/waitlist.ts     GET count / POST sign-up (prerender = false), honeypot, rate limit
  lib/validate.ts (+ test)  Zod email parse, fixed-window rate limiter
  lib/store.ts              JSON file store, serialised writes, atomic rename
scripts/screenshots.mjs     starts the built server, runs 10 checks, saves screenshots
```

## Run it
```bash
# Node 22.23+ (built with Node 26.13.1) and pnpm 12 (npx pnpm@12.23.0 works)
pnpm install
cp .env.example .env        # optional: WAITLIST_FILE, PORT
pnpm dev                    # http://localhost:4321
pnpm test                   # Vitest: validation + rate limiter
pnpm build                  # astro check + build (static pages + Node server for /api/waitlist)
pnpm preview                # node dist/server/entry.mjs
pnpm screenshots            # needs `pnpm build` first; Playwright Chromium must match playwright 1.64.1
```
Deploying to Cloudflare instead: swap `@astrojs/node` for `@astrojs/cloudflare` and replace `lib/store.ts` with KV or D1 (there is no writable disk on Workers).

## Tested on 2026-12-02
Windows 11, Node 26.13.1, pnpm 12.23.0, Astro 7.4.14, Tailwind 4.3.5, Playwright 1.64.1 (Chromium 1248).
- `pnpm test` — 4/4 passed. `pnpm build` — `astro check` 0 errors, 0 warnings; 5 pages prerendered + 1 server route.
- `pnpm screenshots` — **10/10 checks passed**: axe (WCAG 2 A/AA + 2.2 AA tags) clean in dark and light; no horizontal scroll at 320 px; empty and invalid submits show inline errors with `aria-invalid`; valid email shows the success state; duplicate email (different case) recognised; `GET /api/waitlist` count; no-JS invalid POST redirects 303 to `/join-error`; unknown URL returns 404.
- Found and fixed while testing: nav links at `#71717A` on the tinted glass header were 4.32:1 (axe fail) → switched to the secondary text token; the email input collapsed to 2 px tall on phones (`flex-1` in a column) → `w-full sm:flex-1`; `astro check` failed on `process`/`node:fs` in the server route until `@types/node` was added.
- **Not tested:** a real deploy, email sending, Lighthouse scores, real phones, Safari/Firefox.

## Limits (it's an example)
The store is a JSON file on one server and the rate limiter is in memory; use a database and an edge rate limit for real traffic. The copy says plainly that it's an example; replace it with real copy (the website notes ask for copy first).
