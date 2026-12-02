---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, frameworks, stack]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Decision table for picking a website stack in late 2026: plain HTML, Astro 7, Next.js 16, SvelteKit 3, React Router v7/v8, Nuxt 4 or a Vite + React SPA, with versions, hosting fit, starter commands, a scoring rubric and app-type recipes."
use-when: ["starting any new website or web app", "choosing between Astro and Next.js", "deciding if a site needs a server at all", "picking a front end for a SaaS dashboard", "upgrading an old Remix or Nuxt 3 project"]
stack: [astro, nextjs, sveltekit, react-router, nuxt, vite, react, typescript]
level: beginner
verified: 2026-12-01
---

# Choosing a Web Stack in 2026

> [!summary] TL;DR
> - **Version update (2026-11-28):** Astro **7.0 shipped on 2026-06-22** (npm `latest` 7.4.13). Where this note says Astro 6, Astro 7 is now current; 6.4.8 still works. Copy-paste setup: [[Template - Astro Marketing Site]].
> - **Mostly content (landing page, portfolio, blog, docs)?** Use **Astro 7** (Astro 6 for existing sites). It ships zero JavaScript by default, has content collections, a Fonts API and a stable CSP API, and deploys anywhere as static files.
> - **Logged-in app with a database (SaaS, dashboard, store)?** Use **Next.js 16** (App Router) if you want the biggest ecosystem, or **SvelteKit 3** (stable since 2026-10-01) if you want less code and smaller bundles.
> - **Pure client app behind a login with no SEO needs** (tool, editor, game UI, Tauri/Electron front end)? Use **Vite + React** (or Svelte) as a single-page app.
> - **One page and no build step?** Plain HTML + CSS is still a real choice and the fastest thing on the web.
> - Pick **one** stack per project, use **TypeScript**, and decide hosting at the same time: see [[Hosting and Deploying Websites]].

## Use this note when
- You are about to run `npm create ...` and are not sure which framework.
- You need to justify Astro vs Next.js for a site that sells one of your apps.
- You are reviving an old project on Remix 2, Nuxt 3 or Next.js 14 and need to know where it went.

Read instead: [[Web and Desktop Frameworks]] for desktop shells (Tauri, Electron) and the wider app view, [[Choosing an App Stack]] for mobile vs desktop vs web, [[Static Sites, Docs and Blogs]] if the whole job is documentation.

## The three questions that decide it

1. **Does the page change per user?** If every visitor sees the same HTML (marketing, blog, docs), it can be **static**: built once, served from a CDN, almost free to host. If pages depend on who is logged in, you need **server rendering or an API**.
2. **How much interactivity?** A pricing toggle and a mobile menu are "islands". A spreadsheet-like editor is an **app**. Islands fit Astro. Apps fit Next.js, SvelteKit or an SPA.
3. **Does Google need to read it?** If yes, the HTML must contain the content on first load (static or server-rendered). An SPA that renders everything in the browser is weak for SEO. See [[SEO and Metadata]].

## Rendering modes in one table

| Mode | What happens | Good for | Frameworks |
|---|---|---|---|
| **Static (SSG)** | HTML built at deploy time | Landing pages, blogs, docs | Astro (default), Next.js (`force-static`), SvelteKit (`prerender`), Nuxt (`nuxi generate`) |
| **Server-side rendering (SSR)** | HTML built per request on a server or edge function | Logged-in pages, personalised content | Next.js, SvelteKit, Nuxt, Astro (with an adapter), React Router framework mode |
| **Partial prerendering / Cache Components** | Static shell + streamed dynamic holes | Pages that are mostly static with a little per-user data | Next.js 16 (`"use cache"`, Cache Components) |
| **Islands** | Static HTML, JavaScript only for marked components | Content sites with a few interactive widgets | Astro (`client:load`, `client:visible`) |
| **Client-side SPA** | Empty HTML, JavaScript renders everything | Dashboards behind login, tools, games | Vite + React/Svelte/Vue, React Router data/declarative mode |

## The frameworks (versions checked 2026-11)

| Framework | State on 2026-11-27 | Strengths | Weak spots |
|---|---|---|---|
| **Plain HTML/CSS/JS** | Always current | No build, no dependencies, instant | Copy-pasted headers and footers across pages, no components |
| **Astro 6** | Stable since 2026-03-10. Needs Node 22+. Cloudflare acquired the Astro team in 2026-01, still MIT | Zero JS by default, content collections, Markdown/MDX, use React/Svelte/Vue components as islands, built-in Fonts API and CSP API, Live Content Collections | Not built for big logged-in apps; heavy app state across pages is awkward |
| **Next.js 16** | 16.0 on 2025-10-21; **16.4** on 2026-10-06. Monthly scheduled security releases | Biggest ecosystem, React Server Components, Server Actions, Cache Components, Vercel integration, `proxy.ts` (renamed from middleware) | Most complex mental model; React Server Components have had several critical advisories; self-hosting needs care |
| **SvelteKit 3** | **3.0 stable on 2026-10-01**; 3.4.1 on 2026-11-25. Needs Node 22.17+, TypeScript 6, Vite 8.0.12, Svelte 5.57.1. Config moved from `svelte.config.js` into the `sveltekit()` Vite plugin; remote functions still experimental. SvelteKit 2 remains fine for existing apps | Less code, small bundles, form actions, very high developer satisfaction | Smaller ecosystem than React; component libraries are fewer |
| **React Router v7 / v8** (framework mode) | Remix 2 merged into React Router v7. React Router v8 announced 2026-06-17 | Web-standard loaders/actions, nested routes, good for teams leaving Remix | Fewer batteries than Next.js; v7 → v8 migration in progress |
| **Remix 3** | Rewrite away from React onto web platform primitives. RC on 2026-08-31, stable planned for 2026-10-02 (**unverified** that it shipped) | Very light | Not React; young; don't pick it for a first project |
| **Nuxt 4** | 4.x stable (4.5 on 2026-07-18 on Vite 8; 4.6.4 security release 2026-11-02). Nuxt 3 end of life 2026-07-31 | Vue's full-stack framework, auto-imports, Nitro server | Vue ecosystem; Nuxt 5 (Nitro v3) coming |
| **Vite + React SPA** | Vite 8 era | Simplest React setup, fastest dev loop, perfect for Tauri/Electron and dashboards | No SSR; SEO weak; you add a router (React Router or TanStack Router) |

## Decision guide

| If you are building... | Use | Why |
|---|---|---|
| A one-page site for a game or tool, no blog | Plain HTML or Astro | One file is fine; Astro if you want components |
| Landing page + blog + docs for your app | **Astro 6** + Starlight for docs | Static, fast, cheap, great SEO. See [[Build a Website Start to Finish]] |
| Portfolio | Astro | Content-first; add a React island for one fancy effect |
| SaaS with accounts, billing, dashboard | **Next.js 16** or **SvelteKit 3** | Server rendering, auth, Server Actions/form actions |
| Marketing site **and** SaaS app | Astro for the marketing site at `example.com`, Next.js/SvelteKit/SPA for the app at `app.example.com` | Each part uses the best tool; marketing stays fast even if the app is heavy |
| Online store | Next.js + a hosted commerce/payments provider, or a hosted shop | Don't build cart/checkout/tax yourself. See [[Monetisation and Payments]] |
| Web game or interactive toy | Vite + plain TypeScript (or Phaser/Three.js) | A framework only adds weight. See [[Animation and Cool Effects on the Web]] and [[Game Engine Picker]] |
| Installable offline tool | Vite + React + PWA plugin | See [[PWAs and Installable Web Apps]] |
| Front end for a Tauri/Electron app | Vite + React | Same as [[Web and Desktop Frameworks]] |
| Existing Remix 2 app | Upgrade to React Router v7 framework mode | Official continuation |
| Existing Nuxt 3 app | Upgrade to Nuxt 4 | Nuxt 3 is end of life |

## Starter commands

Not run — check before use.

```bash
# Astro 6 (Node 22+). Pick the "minimal" or "blog" template when asked.
npm create astro@latest my-site
cd my-site && npx astro add tailwind sitemap mdx

# Next.js 16 (Node 20.9+). --yes accepts the recommended defaults:
# TypeScript, Tailwind, ESLint, App Router, Turbopack, @/* alias, AGENTS.md
npx create-next-app@latest my-app --yes

# SvelteKit 3 (Node 22.17+). Existing 2.x app: update to the latest 2.x, then `npx sv migrate sveltekit-3`
npx sv create my-app

# React Router v7 framework mode
npx create-react-router@latest my-app

# Nuxt 4
npm create nuxt@latest my-app

# Vite + React + TypeScript SPA
npm create vite@latest my-app -- --template react-ts
```

## A sensible default toolchain for any of them

| Concern | Default pick | Note |
|---|---|---|
| Language | TypeScript (TS 7 compiler is stable since 2026-07; see [[TypeScript Essentials for Apps]]) | Astro/Svelte/Vue editor tooling may still need TS 6 |
| Package manager | pnpm or npm | See [[Package Managers and Build Tools]] |
| Styling | Tailwind CSS v4 | See [[Tailwind CSS v4 and Component Libraries]] |
| Components | shadcn/ui (React), Starlight (docs), or your own | |
| Forms | React Hook Form + Zod 4, or native forms + Zod on the server | See [[Forms and Validation with React Hook Form and Zod]] |
| Data | Server Components / loaders first, TanStack Query for heavy client fetching | See [[Data Fetching and State on the Web]] |
| Auth | Better Auth (self-hosted) or Clerk/Supabase (hosted) | See [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| Lint/format | ESLint or Biome | Next.js 16 no longer runs lint in `next build` |
| Tests | Vitest + Playwright | See [[UI Automation for Desktop and Web]] |
| Hosting | Cloudflare / Netlify / Vercel | See [[Hosting and Deploying Websites]] |

## Example: the "marketing + app" split in practice

```text
example.com            → Astro 7, static, Cloudflare Pages/Workers static assets
example.com/blog       → same Astro project (content collections)
docs.example.com       → Astro Starlight
app.example.com        → Next.js 16 (or Vite SPA + API), with auth
api.example.com        → optional separate API (Hono/Fastify/ASP.NET) — see Backend & Data
```

Why it works: the marketing site never breaks when you deploy the app, it scores well on Core Web Vitals, and you can rebuild the app in a different stack later without touching SEO.

## Checklist
- [ ] Wrote down: static or dynamic? islands or app? does SEO matter?
- [ ] Picked one framework and one hosting target
- [ ] Node version matches the framework (Astro 6 → Node 22+, SvelteKit 3 → Node 22.17+, Next.js 16 → Node 20.9+); new projects: Node 24 or 26 LTS
- [ ] TypeScript strict on
- [ ] Lint runs in CI (not relying on the framework build)
- [ ] Budgeted monthly upgrades if on Next.js (security releases)

## Quick reference

| Need | Astro | Next.js | SvelteKit |
|---|---|---|---|
| Page file | `src/pages/about.astro` | `app/about/page.tsx` | `src/routes/about/+page.svelte` |
| Layout | `src/layouts/Base.astro` | `app/layout.tsx` | `src/routes/+layout.svelte` |
| Server code per page | frontmatter `---` block | Server Component / Server Action | `+page.server.ts` `load` / `actions` |
| API endpoint | `src/pages/api/x.ts` | `app/api/x/route.ts` | `src/routes/api/x/+server.ts` |
| Static build | default | `export const dynamic = "force-static"` | `export const prerender = true` |
| Request interception | middleware | `proxy.ts` (was `middleware.ts`) | `hooks.server.ts` |

## Astro 7 in detail (current since 2026-06-22)
Where the tables above say "Astro 6", read **Astro 7** for new projects. What changed and why it matters for choosing:

| Area | Astro 7 | Matters for |
|---|---|---|
| Build engine | **Vite 8** (Rolldown); queued rendering is the default; the `.astro` compiler is rewritten in **Rust** (stricter HTML) | Builds 15–61% faster in Astro's benchmarks; invalid templates now fail |
| Markdown | **Sätteri** (Rust) is the default; remark/rehype only with `@astrojs/markdown-remark` + `markdown.processor: unified()` | Blogs/docs with plugins — see [[Static Sites, Docs and Blogs]] |
| Routing | **Advanced Routing** via a reserved `src/fetch.ts` entrypoint to control the request pipeline; **route caching** stable with CDN providers for Netlify, Vercel, Cloudflare | Hybrid sites that cache on-demand pages at the edge |
| Dev tooling | `astro dev` detects AI coding agents and can run in the background: `astro dev stop`, `astro dev status`, `astro dev logs`; custom logger stable | Agentic workflows — the agent can start/stop the dev server cleanly |
| Removed | `@astrojs/db`; `astro:transitions` internal constants/helpers; experimental flags (`logger`, `queuedRendering`, `rustCompiler`, `advancedRouting`, `cache`) are now stable/default | Upgrades of older sites |
| Defaults changed | `compressHTML` is `'jsx'` (inline whitespace can disappear) | Visual regressions after upgrade |

Upgrade an Astro 6 site:
```bash
# Not run — check before use.
npx @astrojs/upgrade            # bumps astro + official integrations together
pnpm build                      # fix Rust-compiler HTML errors first
# then: check remark/rehype plugins, remove "experimental" flags that are now stable,
# move `cache` / `routeRules` out of experimental, rename any unrelated src/fetch.ts
```
Astro 7's minimum Node version is not stated in the upgrade guide (Astro 6 needed Node 22.12+); use Node 24 LTS to be safe — **unverified** exact floor.

## The 2026-11 default toolchain an AI should assume
| Tool | Version/setting (2026-11-28) | Note |
|---|---|---|
| Node | 24 LTS (26 available) | `.node-version` in every repo |
| Package manager | **pnpm 12** | Lifecycle/build scripts need opting in via **`allowBuilds`** in `pnpm-workspace.yaml`; `minimumReleaseAge` for supply-chain delay |
| TypeScript | **TS 7** (npm `latest`, native Go compiler) | Some editor plugins for `.astro`/`.svelte`/`.vue` may still bundle TS 6 — check the language server |
| Lint/format | **Biome 2.6** with `"preset": "recommended"` in `biome.json`, or ESLint 9 flat config | Next.js 16 no longer lints in `next build` |
| Content site | **Astro 7** + Tailwind v4.3 | |
| App | **Next.js 16.4** (React 19.3 features) or **SvelteKit 3.4** | Next.js 16.5 was at release candidate (rc.1, 2026-11-30) when checked 2026-12-01 |
| SPA | Vite 8 + React 19 + `@vitejs/plugin-react` 6 | React Compiler setup changed in plugin v6 — see [[TypeScript and React Patterns for Websites]] |
| Validation | Zod 4.x | |
| Tests | Vitest + Playwright | |

```jsonc
// biome.json — Biome 2.6 baseline. Not run — check before use.
{
  "$schema": "https://biomejs.dev/schemas/2.6.0/schema.json",
  "linter": { "enabled": true, "rules": { "preset": "recommended" } },
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2, "lineWidth": 110 },
  "javascript": { "formatter": { "quoteStyle": "double", "semicolons": "always" } },
  "files": { "includes": ["**", "!dist", "!.astro", "!.next", "!node_modules"] }
}
```
```yaml
# pnpm-workspace.yaml — pnpm 12. Not run — check before use.
packages: ["."]
allowBuilds:
  esbuild: true
  sharp: true
  "@tailwindcss/oxide": true
minimumReleaseAge: 4320   # 3 days, in minutes
```
Exact `allowBuilds` shape (map vs list) is **unverified**; if pnpm warns "ignored build scripts", run `pnpm approve-builds` and commit what it writes.

## Cost of each choice over a year (solo dev, small traffic)
| Stack | Hosting | Upgrade effort | Typical surprises |
|---|---|---|---|
| Astro static | $0 (Cloudflare/Netlify free) | 1 major/year, usually an afternoon | Markdown pipeline changes (v7), integration majors |
| Next.js on Vercel Pro | ~$240/year + usage | Monthly security releases; caching model changes between majors | RSC advisories, function/usage bills on spikes |
| Next.js self-hosted (Docker) | $5–10 (€5–10)/month VPS | Same as above plus server patching | Image optimisation and ISR need extra setup |
| SvelteKit on Cloudflare | $0–5/month | Moderate; SvelteKit 3 shipped 2026-10 (one migration done for you by `sv migrate`) | Smaller library choice |
| Vite SPA + API | $0 static + API cost | Low on the front end | SEO and link previews need a separate static site |

## Worked example
**Goal:** pick stacks for two example projects: SkyHop (a paid Godot platformer sold as a download, with a community level browser) and Streakly (a habit-tracker app with a free tier, paid sync and a web app for signed-in users).

Not run — check before use.

**Step 1 — answer the three questions per part.**

| Part | Changes per user? | Interactivity | SEO? | Decision |
|---|---|---|---|---|
| SkyHop landing, pricing, download | No | Islands (pricing toggle, download menu) | Yes | Astro 7 static |
| SkyHop docs, devlog, changelog | No | Search only | Yes | Same Astro project + Starlight |
| SkyHop Level Lab | No (favourites stored locally) | Medium | Some | `/lab/` pages in Astro + small islands, scoped PWA ([[PWAs and Installable Web Apps]]) |
| Streakly landing, privacy pages, help | No | Islands | Yes | Astro 7 static |
| Streakly web app (habits, account, billing) | Yes | Forms, lists, charts | No | Next.js 16 at `app.streakly.example`, or Astro on-demand pages if it stays small |
| Streakly sync API | Yes | — | No | Separate API ([[Offline-first and Sync]]) |

**Step 2 — keep the split clean.** Marketing sites are pure static Astro on Cloudflare. The signed-in web app is the only server-rendered part; it lives on its own subdomain so an outage there never takes down the landing or download page.

**Step 3 — scaffold.**
```bash
# Not run — check before use.
pnpm create astro@latest skyhop-site -- --template minimal --typescript strict
cd skyhop-site && pnpm astro add tailwind sitemap mdx starlight
pnpm create next-app@latest streakly-app --yes     # only when the signed-in web app is actually needed
```

**Step 4 — shared pieces.** Per product, one `@yourorg/brand` package with Tailwind `@theme` tokens and logos shared by its Astro site and (for Streakly) the Next.js app ([[Template - TypeScript Monorepo]]); one Zod schema package for the shapes both sides use (licences, habits, devices).

**Step 5 — write the decision down** as a short ADR in each repo (`docs/adr/0001-stack.md`): "Astro 7 static for marketing because content-only, zero JS, free hosting; revisit if we need logged-in features on the main domain."

**Step 6 — revisit yearly.** New majors (Astro 8, Next.js 17) are not a reason to switch; a change in what the site must do is.

## Pitfalls
- **Assuming Astro 6 instructions still apply unchanged** — Astro 7 changed the Markdown pipeline, the compiler and `compressHTML`. Check the upgrade guide.
- **Unrelated file called `src/fetch.ts`** in an Astro 7 project — it is now reserved for advanced routing; rename it or set `fetchFile`.
- **pnpm 12 skipping build scripts** for esbuild/sharp/Tailwind oxide — builds fail oddly in CI until `allowBuilds` is set.
- **Using Next.js for a five-page brochure site.** You pay in complexity and upgrades for nothing. Use Astro or HTML.
- **Building a logged-in app in Astro.** It can do it with SSR, but you will rebuild half of a framework. Use Next.js/SvelteKit/SPA for the app part.
- **SPA for a marketing site.** Google sees an empty `<div id="root">` first; social previews break. Prerender or use Astro.
- **Trusting `proxy.ts`/middleware for auth.** Check auth inside each Server Action and route handler too.
- **Starting on a pre-release major** (Remix 3, VitePress 2, Next.js release candidates) for a site you need to ship. Use the stable line.
- **Ignoring Node version floors.** Astro 6 refuses Node 20; CI images often lag.

## FAQ
**Astro 6 or Astro 7 for a new site today?** Astro 7. It is the current major since 2026-06-22, builds faster, and new integrations target it. Astro 6.4 still works for existing sites.

**Is Next.js overkill for a landing page?** Yes. A static Astro site is faster, free to host and needs far fewer upgrades. Use Next.js where there are accounts and per-user data.

**Can I use React components in Astro?** Yes, as islands (`pnpm astro add react`), hydrated with `client:visible` or similar. Keep them small.

**SvelteKit or Next.js for the customer portal?** Next.js if you want shadcn/ui, Better Auth and the largest pool of examples an AI has seen; SvelteKit if you prefer less code and smaller bundles. Both are fine.

**What should an AI assume if the user just says "make a website"?** Astro 7 + Tailwind v4 + TypeScript strict, static output, Cloudflare or Netlify hosting, pnpm 12, Biome 2.6 — unless the site needs logins.

**Do I need TypeScript for a small site?** It costs almost nothing in Astro and catches broken props and content schemas. Use it.

**Is Cloudflare owning the Astro team a risk?** Astro stays MIT-licensed and deploys anywhere (Netlify shipped day-one Astro 7 support). Keep the site adapter-free (static) and you can move hosts in an hour.

**When is plain HTML the right answer?** A single page with no blog, no docs and no shared header across pages. The moment you have three pages with the same nav, Astro saves time.

## What great looks like
A stack decision is good when it can be written down in five lines and defended:
- [ ] **Rendering mode per part of the product** (marketing static, app SSR or SPA, docs static) is stated, with the reason.
- [ ] **Every choice is the current stable major** (no release candidates for something that must ship), and the Node version is pinned to an LTS.
- [ ] **Hosting fits the runtime** (long-lived processes such as bots and WebSockets are not put on serverless).
- [ ] **Exit paths are known**: what would be painful to change later (auth provider, database, framework) and why that is acceptable.
- [ ] **The team (or the AI) already knows it** — familiarity beats a marginally better tool.
- [ ] **Cost at 10× traffic is estimated** and does not need a re-architecture.
- [ ] **One way to do each thing**: one styling system, one data library, one form approach, one auth library.

## Scoring rubric for close calls
Score 1–5 per row for each candidate; multiply by the weight. Use it when two stacks look equal.

| Criterion | Weight | What 5 looks like |
|---|---|---|
| Fit to rendering needs | 3 | Default mode matches the product (static for content, SSR/RSC for apps) |
| Team/AI familiarity | 3 | Many current examples; the builder has shipped with it |
| Ecosystem for the hard parts | 2 | Auth, payments, UI kit, testing all have maintained options |
| Performance by default | 2 | Small JS without effort; good Core Web Vitals out of the box |
| Hosting flexibility | 2 | Runs on 3+ hosts and self-hosted without heroics |
| Upgrade pain (last 2 years) | 1 | Majors with codemods; few breaking churns |
| Security track record | 1 | Few critical advisories; fast patch releases |

Example outcome for a logged-in SaaS: Next.js scores high on ecosystem and familiarity but lower on upgrade pain and security record (RSC advisories); SvelteKit scores high on performance and simplicity, lower on ecosystem. Either can win; the rubric makes the trade-off explicit.

## Recipes by kind of project
| Project | Recommended stack | Notes |
|---|---|---|
| Landing page / portfolio | Astro 7 + Tailwind v4, static on Cloudflare/Netlify | [[Build a Website Start to Finish]] |
| Docs for a product, API or CLI | Astro Starlight (in the main Astro site at `/docs`) | Generate reference pages from source ([[Static Sites, Docs and Blogs]]) |
| SaaS dashboard | Next.js 16 + Better Auth + Postgres (Drizzle/Prisma) + shadcn/ui, or SvelteKit 3 + Better Auth | Marketing site separate (Astro) |
| Discord bot + web dashboard | Bot on a long-running host; dashboard in Next.js or SvelteKit sharing the bot's database | [[Discord Bot Architecture and Scaling]] |
| Community/fan site for a Roblox experience (leaderboards, codes, updates) | Astro 7 with on-demand pages for live data, or Next.js if accounts are needed | Game servers push data to an API; never trust client data |
| Website + store links for a browser extension | Astro static | Browser-aware install button ([[SEO and Metadata]]) |
| Small online shop (merch, digital goods) | Astro or Next.js + a hosted checkout (Stripe Checkout, Paddle, Lemon Squeezy successors, Shopify Buy Button) | Do not build carts and tax logic yourself at small scale |
| Real-time collaborative tool | Next.js or SvelteKit + Yjs/Liveblocks/PartyKit (Durable Objects) | Offline and conflict handling: [[Offline-first and Sync]] |
| AI chat / assistant product | Next.js + the provider SDK with streaming (or Vercel AI SDK), Postgres for history | Rate limits and cost caps from day one ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]) |
| Browser game or interactive demo | Vite + TypeScript + Phaser/Three.js/PixiJS, or a Godot/Unity web export, static hosting | A light HTML shell for SEO, engine loaded on "Play" |
| Internal admin tool | Vite + React SPA (or Next.js) + TanStack Table + shadcn | SEO irrelevant; auth via the company IdP |
| Embedded app inside Discord | Vite SPA + Discord Embedded App SDK | [[Discord Activities, User Apps and the Embedded App SDK]] |
| Desktop app UI (Tauri/Electron) | Vite + React/Svelte SPA | [[Template - Tauri 2 Desktop App]], [[Template - Electron App]] |
| Mobile app + web companion | Expo for mobile, Next.js for web, one auth server and shared Zod schemas in a monorepo | [[Template - TypeScript Monorepo]] |

## Data and backend defaults to pair with the framework
| Need | Default | Alternatives |
|---|---|---|
| Relational database | Postgres (Neon, Supabase, managed or self-hosted) | SQLite/libSQL (Turso, Cloudflare D1) for small or edge-first apps |
| ORM / query builder | Drizzle (SQL-like, light) | Prisma (mature tooling), Kysely (pure query builder) |
| Background jobs | The host's queues/cron (Cloudflare Queues, Vercel Cron) or a worker with BullMQ/pg-boss | Inngest, Trigger.dev for durable workflows |
| File storage | S3-compatible (Cloudflare R2, S3) with presigned uploads | UploadThing for a hosted wrapper |
| Email | Resend, Postmark or SES with SPF/DKIM/DMARC | — |
| Payments | Stripe (you are the merchant) or Paddle/Polar (merchant of record handles VAT/sales tax) | [[Payment Providers Compared - Fees Table]] |
| Search | Postgres full-text, Pagefind for static, Meilisearch/Typesense for bigger | Algolia (hosted) |
| Realtime | SSE for one-way; Durable Objects/PartyKit, Ably, Supabase Realtime for two-way | — |

## Second worked example: an AI writing-assistant SaaS
**Goal:** pick the stack for an example SaaS that rewrites product descriptions with an LLM: marketing site, sign-up with a free tier (20 rewrites/month), paid plans, a web app with streaming results and history. One developer, launch in six weeks.

Not run — check before use.

**Step 1 — answer the three questions.** Content pages: yes (marketing, pricing, blog) → static. Interactivity: an app with streaming text, history list, settings → app framework. SEO: marketing only; the app is `noindex`.

**Step 2 — choose.**
| Part | Choice | Why |
|---|---|---|
| Marketing + blog | Astro 7 on Cloudflare | Fast, cheap, separate deploys from the app |
| App | Next.js 16.4 (App Router, Cache Components) | Streaming with React Suspense and route handlers, biggest pool of examples for LLM SDK integration |
| Auth | Better Auth with email OTP + Google | Own the users table; no per-user bill |
| Database | Postgres on a managed host, Drizzle | History, usage counters, subscriptions |
| Payments | Paddle or Polar (merchant of record) | VAT/sales-tax handled across UK, EU and US |
| LLM | One provider SDK behind a small `lib/llm.ts` interface | Swap models without touching UI ([[Choosing Models and Providers]]) |
| Hosting (app) | Vercel Pro or Cloudflare via OpenNext | Streaming responses supported; set spend limits |

**Step 3 — streaming route.** A route handler checks the session and the user's monthly quota (atomic increment in Postgres), calls the model with streaming, and pipes the stream to the browser; the client renders tokens as they arrive and saves the final text with a Server Action. If the user cancels, the handler aborts the upstream request so tokens are not paid for.

**Step 4 — guard costs before launch.** Per-user and global rate limits, max input length, max output tokens, provider-side monthly budget, and an alert at 50% and 80% of budget ([[Observability and Usage-Cost Reporting for AI Calls]]).

**Step 5 — what was deliberately not chosen.** No separate API service (route handlers suffice), no Redis until rate limiting needs it (start with Postgres counters), no vector database (no retrieval feature yet), no microservices.

**Step 6 — exit paths.** Auth and data are in Postgres (portable); the LLM sits behind one interface; the marketing site is independent. The riskiest lock-in is the payment provider's subscription data — export it monthly.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Recommending Next.js for a five-page brochure site | Astro static |
| Recommending Astro for a complex logged-in app | Next.js / SvelteKit / SPA for the app part |
| Generating SvelteKit 2 config (`svelte.config.js`, `$app/stores`) for a new SvelteKit 3 project | Config in the `sveltekit()` Vite plugin; `$app/state` |
| `pages/` directory Next.js code for a new project | App Router (`app/`) |
| `middleware.ts` in Next.js 16 | Renamed to `proxy.ts` |
| Mixing two styling systems or two data libraries "for flexibility" | One of each |
| Putting a gateway bot or WebSocket server on serverless | Long-running host |
| Picking a release candidate (Next.js 16.5 RC, Remix 3) for production | Latest stable |
| Ignoring Node floors (Astro 6 needs 22+, SvelteKit 3 needs 22.17+) | Pin Node 24/26 LTS everywhere |
| Microservices, Kubernetes and a message bus for a solo SaaS | One app + one database + a job runner |

## More FAQ
**Is it worth learning SvelteKit when Next.js has more jobs and examples?** For your own products, yes if smaller bundles and less boilerplate matter to you; SvelteKit 3 is stable and well supported by hosts. For hiring or handing work to others, Next.js is the safer default.

**Remix 3?** Remix 3 is a different, non-React framework from the Remix team, at release-candidate stage when last checked. For React apps that used Remix 2, the path is React Router v7 framework mode.

**When does an SPA beat SSR?** Behind a login, with no SEO needs, heavy client interaction and an existing API — dashboards, editors, internal tools, desktop/embedded UIs. It is simpler to host (static files) and reason about.

**Should a solo developer use a monorepo?** Once there are two apps sharing code (marketing + app, web + mobile), yes: pnpm workspaces with a shared `packages/ui` and `packages/schemas`. Before that, one repo per app is simpler.

**How often should the stack be revisited?** At each major release of the framework (roughly yearly) and when a requirement changes the rendering need (e.g. adding real-time collaboration). Do not switch frameworks mid-build for marginal gains.

## Unverified / changes fast
- Astro 7 minimum Node version: **unverified**.
- pnpm 12 `allowBuilds` exact syntax: **unverified**.
- Biome 2.6 `files.includes` negation syntax: **unverified**; Biome 2.x uses `includes` with `!` patterns as remembered.
- Yearly cost table: estimates.
- Remix 3 stable release on 2026-10-02 was announced but **unverified**.
- SvelteKit 3 stable since 2026-10-01 (confirmed 2026-12-01 via GitHub releases and Netlify changelog); React Router v8 stable timeline **unverified**.
- Exact latest patch numbers (Next.js 16.4.x, Nuxt 4.6.x, SvelteKit 3.4.x) change weekly.
- Next.js 17 making Cache Components the default is a stated plan, **unverified** date.
- Remix 3 stage (release candidate) as of 2026-12-01: carried from the existing source list, **unverified** this pass.
- Next.js 16.5 release candidate status: from GitHub releases 2026-12-01 (rc.1 on 2026-11-30); stable date **unverified**.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — how real products split marketing, app and API.
- [[Reference Repos - Websites and Web Apps]] — reference codebases per framework.
- [[Template - Astro Marketing Site]], [[Template - Next.js SaaS App]] and [[Template - Vite React SPA]] — the three Build Kit starters matching the three main choices.
- [[Template - TypeScript Monorepo]] — sharing tokens and schemas across sites.
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] — what to tell an AI about the chosen stack.
- [[Official Documentation Directory]] — links to every framework's docs.
- Astro 7 announcement: https://astro.build/blog/astro-7/ — what shipped on 2026-06-22.
- Next.js blog: https://nextjs.org/blog — 16.x release notes (16.4 newest found 2026-11-28).
- [[Architecture Case Studies - Web, Backend and SaaS]] — how real products split marketing, app and API.
- [[Sleek SaaS and Web App UI References]] — what the app part should look like once the stack is chosen.

## Sources
- https://astro.build/blog/astro-7/ — Astro 7 features (checked 2026-11-28 via search)
- https://docs.astro.build/en/guides/upgrade-to/v7/ — breaking changes, removed APIs, `src/fetch.ts`, `compressHTML` (checked 2026-11-28)
- https://alternativeto.net/news/2026/6/astro-7-0-brings-vite-8-performance-boost-advanced-routing-route-caching-and-ai-features/ — release summary (checked 2026-11-28 via search)
- https://nextjs.org/blog/next-16-4 — newest Next.js minor found (checked 2026-11-28 via search)
- https://astro.build/blog/astro-6 — Astro 6 features; Node 22 floor (checked 2026-11)
- https://netlify.com/changelog/2026-03-10-astro-6/ — Astro 6 stable date 2026-03-10 (checked 2026-11)
- https://nextjs.org/blog/next-16-4 — Next.js 16.4, Cache Components recommended (checked 2026-11)
- https://nextjs.org/docs/app/api-reference/file-conventions/proxy — `middleware` renamed to `proxy` (checked 2026-11)
- https://remix.run/blog/react-router-v8 and https://remix.run/blog/remix-3-release-candidate — React Router v8, Remix 3 RC (checked 2026-11)
- https://nuxt.com/blog/v4-5 and https://nuxt.com/changelog — Nuxt 4.5, 4.6.4, Nuxt 3 EOL (checked 2026-11)
- https://releases.sh/collections/frontend-frameworks — SvelteKit 2.x / 3 pre-release (checked 2026-11)
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — SvelteKit 3 requirements and breaking changes (checked 2026-12-01)
- https://github.com/sveltejs/kit/releases — @sveltejs/kit 3.4.1 (2026-11-25), 3.4.0 (2026-11-18) (checked 2026-12-01)
- https://www.netlify.com/changelog/2026-10-01-sveltekit-3/ — SvelteKit 3 release day 2026-10-01 (checked 2026-12-01 via search)
- https://github.com/vercel/next.js/releases — 16.5.0-rc.1 on 2026-11-30 (checked 2026-12-01)
- https://github.com/withastro/astro/releases — astro 7.4.13 (2026-11-18) (checked 2026-12-01)

## Related
- [[Browser Games with Phaser 4 and HTML5 Canvas]] (added 2026-12-01)
- [[Web Development MOC]]
- [[Web and Desktop Frameworks]] · [[Choosing an App Stack]] · [[Full-stack Starter Template for a Solo Dev]]
- [[Build a Website Start to Finish]] · [[Hosting and Deploying Websites]] · [[Static Sites, Docs and Blogs]]
- [[TypeScript and React Patterns for Websites]]
