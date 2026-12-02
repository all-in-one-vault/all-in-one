---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, open-source, web, saas, repos]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Real, checked open-source website and web-app repos (Cal.diy, Excalidraw, tldraw, shadcn/ui, Next.js examples, Astro and Starlight, Umami, Plausible, Documenso, Formbricks, Dub, Twenty, Outline, AppFlowy Web, OpenStatus, React Router examples, plus sleek UI codebases added 2026-12-01: Radix Primitives, Mantine, HeroUI, Magic UI, Sonner, cmdk, Vaul, next-forge, vercel/shop, Midday, Plane) with licence, stack, activity and the exact folders worth studying."
use-when: ["looking for a real codebase to copy a SaaS pattern from (auth, billing, teams, plugins)", "deciding whether code from an open-source web app can go into a paid closed-source product", "studying how a big Next.js or React app is laid out before starting one", "finding a reference for realtime canvas or collaborative editing", "picking a starter or example app for a marketing site, docs site or dashboard"]
stack: [typescript, react, nextjs, astro, tailwind, prisma, trpc, postgres, elixir]
level: intermediate
---

# Reference Repos - Websites and Web Apps

> [!summary] TL;DR
> - **Safe to copy code from (MIT):** shadcn/ui, Next.js examples, `nextjs/saas-starter`, Astro and Starlight, Umami, Excalidraw, React Router examples, and (new in 2026) Cal.diy. Keep the licence notice.
> - **Study only, do not paste into a closed-source paid app:** Plausible, Documenso, AppFlowy Web, OpenStatus (AGPL-3.0); Dub, Formbricks, Twenty (AGPL plus a commercial "ee" area); Outline (BSL 1.1); tldraw (own licence, needs a paid key in production).
> - **Best single repo per question:** plugin/integration system → Cal.diy `packages/app-store`; SaaS billing + workspaces → Dub `apps/web/lib`; multi-tenant CRM with custom objects → Twenty `packages/twenty-server`; realtime canvas → tldraw `packages/sync-core` and Excalidraw `excalidraw-app/collab`; analytics ingest → Umami `src/tracker` and Plausible `lib/plausible/ingestion`; component registry → shadcn/ui `apps/v4/registry`.
> - **Big change in 2026:** Cal.com went closed source on 2026-04-15. `github.com/calcom/cal.com` now redirects to `calcom/cal.diy`, an MIT "community edition" without Teams, Orgs, SSO, Workflows, Routing Forms or Insights.
> - Read code the way [[Reading Other People's Code]] says: start at the route or entry file, follow one feature end to end, then copy the *pattern* into your own code. Copy files only from MIT/Apache repos.

## Use this note when

- You are about to build a website, SaaS dashboard or web app and want a real, working codebase to learn the layout from.
- An AI assistant needs "how does a production app do X?" with a folder to open, not a blog post.
- You want to know if you are allowed to copy a file from one of these repos into a product you sell.

Read something else when:
- You need backend or API reference repos (eShop, Clean Architecture, Supabase, Keygen, Lago) → [[Reference Repos - Backends and APIs]].
- You need editors, CLIs, MCP servers or AI chat apps → [[Reference Repos - Developer Tools, Editors and AI Apps]].
- You need the "how" rather than an example: [[Choosing a Web Stack in 2026]], [[Build a Website Start to Finish]], [[Web Development MOC]].

## How an AI should use this note

- **Open it when building a marketing site, docs site, SaaS dashboard, realtime canvas or analytics feature,** to find a project that already shipped the pattern. The step-by-step copying workflow is in "How an AI should use these repos" further down.
- **Check for renames and licence changes before trusting a path.** Cal.com went closed source on 2026-04-15 (now `calcom/cal.diy`), and Dub and others moved repos. Open the README banner on the day you use it; dates here are from 2026-11-28.
- **Watch mixed-licence monorepos.** Dub, Formbricks, Twenty and Documenso have AGPL plus `ee` areas; check the file path, not only the root licence.
- **tldraw needs a paid licence key in production** even though the source is public; flag it before suggesting it for a paid app.
- **Pick one repo per question** using the TL;DR's "best single repo" line and the Study paths table, not three similar starters.
- **Cite like this:** "Pricing-table pattern from shadcn/ui `apps/v4/registry` (MIT, checked 2026-11-28)".

## Licence key for a paid, closed-source app

This is the rule an AI should apply before copying any code from the repos below. It is general guidance, not legal advice.

| Licence | Can you copy code into a closed-source paid app? | What you must do |
|---|---|---|
| MIT, BSD, 0BSD, ISC, Unlicense | Yes | Keep the copyright and licence text (an `OSS-NOTICES.txt` or "Open-source licences" screen). 0BSD and Unlicense need no notice, but keeping one is harmless. |
| Apache-2.0 | Yes | Keep licence + `NOTICE` file; mark files you changed; no use of their trademarks. |
| GPL-2.0 / GPL-3.0 | No, unless the whole app is released under GPL | Study only. Re-write the idea yourself from scratch. |
| AGPL-3.0 | No. Also triggers on network use: a SaaS using it must offer its source to users | Study only. Never paste into a hosted product. |
| BSL 1.1 (Business Source) | No, until the "Change Date", and only within the "Additional Use Grant" | Study only. |
| "ee" / Enterprise folders | No. Commercial licence, often needs a paid key even to self-host | Do not read with the aim of copying; do not ship. |
| Custom (tldraw licence, Open WebUI licence) | Read the actual terms; usually no | tldraw: free in development, needs a licence key in production. |
| No licence file at all | No. "All rights reserved" by default | Study only, or ask the author. |

Ideas, architecture and folder layouts are not copyrighted. Re-implementing a pattern you learned from AGPL code in your own words is fine. Pasting their files, or "translating" them line by line, is not.

## Quick pick

Activity = date of the latest commit on the default branch, checked 2026-11-28. Stars are rounded GitHub numbers on the same day.

| Repo | Best for | Licence | Stack | Activity |
|---|---|---|---|---|
| [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | Component patterns, registry, docs site | MIT | Next.js, React, Tailwind, Radix | 2026-11-27, ~129k stars |
| [vercel/next.js `examples/`](https://github.com/vercel/next.js/tree/canary/examples) | Small focused Next.js recipes | MIT | Next.js, React | 2026-11-28, ~144k |
| [nextjs/saas-starter](https://github.com/nextjs/saas-starter) | Minimal SaaS: auth, Stripe, teams | MIT | Next.js, Drizzle, Postgres, Stripe, shadcn | last push 2025-12-11 (slow) |
| [remix-run/react-router-examples](https://github.com/remix-run/react-router-examples) | Routing, data loaders, SSR, auth guards | MIT | React Router | 2026-06-17 |
| [withastro/astro `examples/`](https://github.com/withastro/astro/tree/main/examples) | Marketing sites, blogs, portfolios | MIT | Astro | 2026-11-28, ~64k |
| [withastro/starlight](https://github.com/withastro/starlight) | Docs sites, plugin API | MIT | Astro | 2026-11-27, ~9.7k |
| [calcom/cal.diy](https://github.com/calcom/cal.diy) (was cal.com) | App-store plugin system, embeds, monorepo | MIT (since 2026-04) | Next.js, tRPC, Prisma, Kysely, Turborepo | 2026-11-13, ~50k |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | Canvas editor, collab, embeddable React package | MIT | React, TypeScript, Vite | 2026-11-28, ~136k |
| [tldraw/tldraw](https://github.com/tldraw/tldraw) | Canvas SDK, reactive store, sync engine | tldraw licence (key for production) | React, TypeScript, Cloudflare | 2026-11-27, ~52k |
| [umami-software/umami](https://github.com/umami-software/umami) | Privacy analytics, tracker script, dashboards | MIT | Next.js, Prisma, Postgres | 2026-11-28, ~40k |
| [plausible/analytics](https://github.com/plausible/analytics) | Analytics ingest at scale, billing, teams | AGPL-3.0 | Elixir/Phoenix, ClickHouse, React | 2026-11-27, ~30k |
| [documenso/documenso](https://github.com/documenso/documenso) | Document signing, PDF, audit trail | AGPL-3.0 (+ `packages/ee`) | Remix/React Router, tRPC, Prisma | 2026-11-27, ~16k |
| [formbricks/formbricks](https://github.com/formbricks/formbricks) | Surveys, embeddable SDK, entitlements | AGPL-3.0 + ee; SDK packages MIT | Next.js, Prisma | 2026-11-28, ~13k |
| [dubinc/dub.link](https://github.com/dubinc/dub.link) (was dubinc/dub) | Workspaces, plans, Stripe, webhooks, edge redirects | AGPL-3.0 + ee folders | Next.js, Prisma/PlanetScale, Upstash, Tinybird | 2026-10-26, ~25k |
| [twentyhq/twenty](https://github.com/twentyhq/twenty) | Multi-tenant CRM, custom objects, app SDK | AGPL-3.0 + Enterprise files + some MIT packages | NestJS, React, Postgres, GraphQL | 2026-11-28, ~62k |
| [outline/outline](https://github.com/outline/outline) | Knowledge base, realtime docs, policies | BSL 1.1 (Change Date 2030-11-15) | Node/Koa, React, ProseMirror, Y.js | 2026-11-28, ~41k |
| [AppFlowy-IO/AppFlowy-Web](https://github.com/AppFlowy-IO/AppFlowy-Web) | Notion-style web editor | AGPL-3.0 | React, Vite, Slate | 2026-11-28, ~360 |
| [openstatusHQ/openstatus](https://github.com/openstatusHQ/openstatus) | Status pages, uptime checkers | AGPL-3.0 | Next.js, Go checkers, Turso | 2026-11-28, ~9.3k |

---

## 1. Components, design systems and docs

### shadcn/ui
- **URL:** https://github.com/shadcn-ui/ui
- **Licence:** MIT. Copying components is the intended use.
- **Stack:** Next.js app (`apps/v4`), React, Tailwind CSS v4, Radix / Base UI primitives, a CLI.
- **Activity:** very active (commit 2026-11-27).
- **What to study:**
  - `apps/v4/registry/` and `apps/v4/registry.json` — the **registry pattern**: components are JSON-described "items" that a CLI copies into the user's project, instead of an npm package. Use this if you want your own internal component library you can pull into every SaaS.
  - `components.json` (root of `apps/v4`) — how a project tells the CLI its paths, style and aliases.
  - `apps/v4/content/docs/` — MDX docs per component; a clean model for a docs page that shows preview + code + props.
  - `apps/v4/examples/` — full screens (dashboards, auth forms, settings) built only from the primitives. Good to copy straight into a new admin panel.
  - `apps/v4/AGENTS.md` and `CLAUDE.md` — how a big repo briefs AI agents; compare with [[CLAUDE.md and AGENTS.md Templates per Project Type]].
- **Don't copy:** the docs site's own build scripts in `apps/v4/scripts/` unless you need a registry; they are tied to their pipeline.

### Astro and its examples
- **URL:** https://github.com/withastro/astro (examples in `examples/`)
- **Licence:** MIT (GitHub shows "Other" only because several licence files exist; the root `LICENSE` is MIT).
- **Stack:** Astro, Vite, any UI framework as islands.
- **Activity:** very active (2026-11-28).
- **What to study:**
  - `examples/blog`, `examples/portfolio`, `examples/starlog` — content collections, RSS, image handling. Starting points for [[Template - Astro Marketing Site]].
  - `examples/with-tailwindcss`, `examples/with-mdx`, `examples/with-markdoc` — wiring common integrations.
  - `examples/framework-react` / `framework-multiple` — islands architecture: static HTML with small interactive parts.
  - `examples/ssr` and `examples/vite-plugin-astro-hono` — server routes, and pairing Astro with a Hono API.
  - `examples/toolbar-app` — writing a Dev Toolbar app (Astro's plugin surface inside the browser).
- **Themes:** the official gallery is https://astro.build/themes. Each theme has its own licence; many are MIT but check each one.
- **Don't copy:** the framework's `packages/` internals; you will never need them in an app.

### Starlight (Astro docs framework)
- **URL:** https://github.com/withastro/starlight
- **Licence:** MIT.
- **Stack:** Astro, Pagefind search.
- **Activity:** active (2026-11-27).
- **What to study:**
  - `packages/starlight/` — how a docs theme exposes **component overrides** (replace the header, sidebar, footer by pointing config at your own component). Same idea works for any themable product.
  - `packages/docsearch/`, `packages/tailwind/`, `packages/markdoc/` — small, readable **plugin packages**: each adds one capability via a documented hook. A clean model for a first plugin API.
- Use it as the docs site for any app you sell; see [[Static Sites, Docs and Blogs]] and [[Documentation for Solo Products]].

---

## 2. Frameworks, starters and examples

### Next.js examples
- **URL:** https://github.com/vercel/next.js/tree/canary/examples
- **Licence:** MIT.
- **Stack:** Next.js (App Router in most newer examples; some older ones are Pages Router).
- **Activity:** framework commits daily; individual examples vary a lot.
- **What to study:** pick the one example that matches your problem, copy it, run it.
  - `examples/auth` — auth wiring; compare with [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].
  - `examples/blog-starter` — Markdown blog with static generation.
  - `examples/api-routes-rest`, `examples/api-routes-cors` — route handlers.
  - `examples/cache-handler-redis` — custom cache handler for self-hosting on several servers.
  - `examples/cloudflare-turnstile` — bot protection on forms.
  - `examples/cms-*` (Sanity, Payload, Strapi, Contentful and many more) — headless CMS wiring.
- **Don't copy:** examples that still use the Pages Router or `getServerSideProps` into a new App Router app; check the `app/` folder exists first.

### nextjs/saas-starter
- **URL:** https://github.com/nextjs/saas-starter
- **Licence:** MIT.
- **Stack:** Next.js, Postgres, Drizzle ORM, Stripe, shadcn/ui.
- **Activity:** last push 2025-12-11. Treat as a slow-moving reference; check package versions before copying.
- **What to study:**
  - `lib/auth/` — simple cookie session auth with hashed passwords and middleware-protected routes. Small enough to read in one sitting.
  - `lib/payments/` — Stripe Checkout + Customer Portal + webhook handler updating a team's subscription row. The smallest correct "SaaS billing" loop you will find; pair with [[Payments Backend Deep Dive - Stripe Paddle and Polar]].
  - `lib/db/` — Drizzle schema with users, teams, team members, activity log, invitations: a minimal **team accounts** model (see [[Multi-Tenant and Team Accounts]]).
- **Don't copy:** hand-rolled auth into an app that needs passkeys, OAuth or MFA; use a library then. Compare with [[Template - Next.js SaaS App]].

### React Router examples
- **URL:** https://github.com/remix-run/react-router-examples (the `examples/` folder in `remix-run/react-router` now only holds a README pointing here)
- **Licence:** MIT.
- **Stack:** React Router (data routers, SSR).
- **Activity:** 2026-06-17.
- **What to study:** `auth/` and `auth-router-provider/` (route guards and redirects), `data-router/` and `basic-data-router/` (loaders and actions), `lazy-loading/` (code splitting per route), `navigation-blocking/` (unsaved-changes prompts), `modal-route-with-outlet/` (URL-addressable modals), `scroll-restoration/`, `ssr/` and `ssr-data-router/`, `view-transitions/`.
- Pairs well with [[Template - Vite React SPA]] and [[Data Fetching and State on the Web]].

---

## 3. Canvas, whiteboards and realtime collaboration

### Excalidraw
- **URL:** https://github.com/excalidraw/excalidraw
- **Licence:** MIT.
- **Stack:** React, TypeScript, Vite, Jotai; canvas rendering; end-to-end encrypted collaboration on the hosted app.
- **Activity:** very active (2026-11-28), ~136k stars.
- **What to study:**
  - `packages/excalidraw/` — how a whole app is shipped as an **embeddable React component** (`@excalidraw/excalidraw` on npm) with a props/API surface. Use this pattern if you want customers to embed your editor.
  - `packages/element/` — the element model (shapes, bindings, text) separate from rendering. Clean **model vs view** split.
  - `packages/math/` — small geometry library; a good example of pulling pure maths out so it can be unit tested.
  - `packages/fractional-indexing/` — ordering items without renumbering (also useful for drag-and-drop lists and kanban boards).
  - `excalidraw-app/collab/` and `excalidraw-app/data/` — realtime collaboration, sharing links and encrypted scene storage: the key is in the URL fragment, so the server never sees content.
  - `excalidraw-app/app-language/` — i18n with lazy-loaded languages.
- **Don't copy:** the Excalidraw+ specific bits (`ExcalidrawPlusIframeExport.tsx`) or their branding and hand-drawn font licensing assumptions; check font licences separately.

### tldraw
- **URL:** https://github.com/tldraw/tldraw
- **Licence:** **tldraw licence** (custom). Free to use in development environments; a production deployment needs a licence key from tldraw (they offer commercial and some free/non-commercial terms). Treat as "study only" unless you buy a licence.
- **Stack:** React, TypeScript; sync server templates for Cloudflare Durable Objects, Socket.IO and plain Node.
- **Activity:** very active (2026-11-27).
- **What to study:**
  - `packages/store/` and `packages/state/` — a **reactive record store with signals** (atoms, computed values, history, migrations). One of the best open examples of a typed client-side database with undo/redo.
  - `packages/tlschema/` and `packages/validate/` — versioned schemas and **migrations for client data**, so old documents still open in new versions.
  - `packages/sync-core/` and `packages/sync/` — the realtime **sync protocol** (server-authoritative, rebasing local changes).
  - `templates/sync-cloudflare/` — sync backend on Durable Objects; `templates/socketio-server-example/`, `templates/simple-server-example/` — the same on Node.
  - `templates/agent/`, `templates/chat/`, `templates/workflow/`, `templates/branching-chat/` — AI-on-canvas patterns: an agent that reads and edits shapes.
- **Don't copy:** any code into a product without a licence key. Copy ideas, not files.

### Outline (realtime part)
See the full entry under section 5. Its `server/collaboration/` folder is the reference for **Y.js + Hocuspocus-style document collaboration** with persistence and auth on the socket.

---

## 4. SaaS products: auth, billing, teams, plugins

### Cal.diy (formerly the Cal.com repo)
- **URL:** https://github.com/calcom/cal.diy (old URL `github.com/calcom/cal.com` redirects here)
- **Licence:** **MIT** since the relaunch on 2026-04-15 (was AGPL-3.0). The commercial Cal.com product is now closed source and not in this repo.
- **Stack:** Turborepo + Yarn monorepo; Next.js `apps/web`, an `apps/api`, tRPC, Prisma with Kysely, Biome, Playwright, Vitest.
- **Activity:** community-maintained; latest commit 2026-11-13. The README says it is "strictly recommended for personal, non-production use".
- **Missing vs Cal.com:** Teams, Organizations, SAML SSO, SCIM, Workflows, Routing Forms and Insights (per the It's FOSS review of the relaunch).
- **What to study:**
  - `packages/app-store/` — the best open **plugin / integration marketplace** pattern in a web app: each integration (calendar, video, payment, CRM) is a folder with metadata, config schema, API handlers and UI, loaded by a registry. Copy this layout for any "connect your X" feature.
  - `packages/app-store-cli/` — a CLI that scaffolds a new integration from a template. Great model for making contributors (or yourself, or an AI) add plugins consistently.
  - `packages/embeds/` — how to ship an **embeddable widget** (inline, pop-up, floating button) that runs on customers' sites.
  - `packages/platform/` — APIs and atoms for "use our product inside your app".
  - `packages/emails/` — React email templates; `packages/i18n/` — translation files at scale.
  - `packages/features/` — feature-folder organisation (bookings, availability, schedules) in a monorepo.
  - `AGENTS.md`, `.claude/`, `.cursor/`, `agents/` at the root — how a large OSS repo instructs AI coding agents.
- **Don't copy:** time-zone maths without understanding it (see [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]); the old enterprise code (not present any more, and was never MIT).

### Dub
- **URL:** https://github.com/dubinc/dub.link (the repo was renamed from `dubinc/dub`; old links redirect)
- **Licence:** AGPL-3.0 for most code; folders `apps/web/app/(ee)` and `apps/web/app/app.dub.co/(dashboard)/[slug]/(ee)` are under a separate commercial licence (`ee/LICENSE.md`). **Study only.**
- **Stack:** Next.js, Prisma (PlanetScale-style MySQL), Upstash Redis and QStash, Tinybird for analytics, Stripe, NextAuth, Vercel Edge Config.
- **Activity:** latest commit 2026-10-26; ~25k stars.
- **What to study** (all under `apps/web/lib/`):
  - `plan-capabilities.ts` and `workspace-roles.ts` — **plan gating and role permissions** in one place. The cleanest example of "what can this workspace on this plan do?".
  - `stripe/` — checkout, plan changes and webhook handling for workspaces.
  - `webhook/` — **outgoing webhooks** to customers with signing and retries (see [[Webhooks Receiving and Sending Reliably]]).
  - `api/` and `openapi/` + `zod/schemas/` — a public REST API with Zod-validated input and generated OpenAPI docs.
  - `middleware/` — edge middleware doing custom-domain routing and link redirects (multi-domain SaaS).
  - `tinybird/` and `analytics/` — event analytics offloaded to a columnar store.
  - `upstash/`, `cron/`, `jobs/` — rate limits, scheduled jobs and queues on serverless.
  - `encryption.ts`, `domain-connect/` — encrypting stored secrets; automating DNS setup for custom domains.
- **Don't copy:** anything; AGPL. Re-implement the patterns.

### Formbricks
- **URL:** https://github.com/formbricks/formbricks
- **Licence:** AGPL-3.0 for the app; `apps/web/modules/ee/` is enterprise-licensed; the SDK packages `packages/js`, `packages/android`, `packages/ios`, `packages/api`, `packages/surveys`, `packages/survey-ui` are **MIT** (per the root `LICENSE`). So the embeddable SDK code is copyable; the server app is not.
- **Stack:** Next.js monorepo, Prisma, Postgres.
- **Activity:** very active (2026-11-28).
- **What to study:**
  - `packages/js/` and `packages/surveys/` (MIT) — a tiny **embeddable in-app SDK** that loads a widget into customer pages and talks to your API.
  - `apps/web/modules/entitlements/` and `apps/web/modules/billing/` — feature entitlements per plan.
  - `apps/web/modules/core/rate-limit/` — rate limiting in a Next.js app.
  - `apps/web/modules/integrations/webhooks/` — webhook integration.
  - `apps/web/modules/mcp/` — an MCP endpoint inside a SaaS (see [[Building an MCP Server for Your App]]).
  - `apps/web/modules/organization/` and `workspaces/` — org → workspace hierarchy.
- **Don't copy:** server code (AGPL) or `ee/`.

### Documenso
- **URL:** https://github.com/documenso/documenso
- **Licence:** AGPL-3.0, plus `packages/ee`. **Study only.**
- **Stack:** React Router (formerly Remix) app, tRPC, Prisma, Postgres; PDF processing.
- **Activity:** very active (2026-11-27).
- **What to study:**
  - `packages/signing/` — cryptographic **PDF signing** and certificates.
  - `packages/auth/` — auth package shared by apps (passkeys, OAuth, 2FA).
  - `packages/api/` + `packages/trpc/` — public REST API next to an internal tRPC API: a common two-API split.
  - `packages/email/` — transactional emails as React components.
  - `packages/app-tests/` — Playwright end-to-end tests for a document workflow.
- **Don't copy:** code (AGPL). Use the audit-trail idea (who signed what, when, from where) in your own way.

### Twenty
- **URL:** https://github.com/twentyhq/twenty
- **Licence:** AGPL-3.0 with a "Twenty Application Exception" (section 7) for apps built on it; files marked `/* @license Enterprise */` are commercial; some packages (like the app SDK) are MIT per their own `package.json`/`LICENSE`. Check each package before copying.
- **Stack:** Nx monorepo; NestJS server, React front end, GraphQL, Postgres, Redis, BullMQ.
- **Activity:** very active (2026-11-28), ~62k stars.
- **What to study:**
  - `packages/twenty-server/` — **multi-tenant metadata engine**: each workspace can add custom objects and fields at runtime, and the GraphQL schema is generated per workspace. The reference for "user-defined fields" features.
  - `packages/twenty-front/` — a big React app with a record table, kanban and command menu.
  - `packages/twenty-ui/` and `packages/twenty-shared/` — shared UI kit and shared types between server and client.
  - `packages/twenty-sdk/`, `packages/twenty-cli/`, `packages/create-twenty-app/`, `packages/twenty-apps/` — an **app/extension platform**: scaffold, build and install apps into a workspace.
  - `packages/twenty-zapier/` — a Zapier integration package.
  - `packages/twenty-claude-skills/` and `packages/twenty-agent-skills/` — how a product ships AI-agent skills for its own platform.
- **Don't copy:** AGPL and Enterprise files.

---

## 5. Knowledge bases and editors

### Outline
- **URL:** https://github.com/outline/outline
- **Licence:** **Business Source License 1.1**. You may use it, but not to run a commercial "Document Service" for third parties; each version converts to an open licence on its Change Date (2030-11-15 for the current version, per the `LICENSE` file). **Study only** for a paid product.
- **Stack:** Node with Koa, Sequelize, Postgres, Redis; React, ProseMirror editor, Y.js collaboration.
- **Activity:** very active (2026-11-28), ~41k stars.
- **What to study** (under `server/`):
  - `policies/` — **authorisation policies** per model ("can this user update this document?"), kept out of route handlers. One of the clearest examples of policy-based access control in Node.
  - `presenters/` — turning models into API JSON in one place (a DTO layer).
  - `collaboration/` — realtime editing server with auth and persistence.
  - `queues/` — background processors and tasks for emails, exports, search indexing (compare [[Background Jobs and Queues]]).
  - `commands/` — "command" objects for multi-step writes inside transactions.
  - `routes/` — API routes; `migrations/` — schema changes over years of releases.
  - `mcp/` — an MCP server built into a knowledge base.
- **Don't copy:** code into anything you sell.

### AppFlowy Web
- **URL:** https://github.com/AppFlowy-IO/AppFlowy-Web
- **Licence:** AGPL-3.0. **Study only.**
- **Stack:** React, Vite, Slate editor, protobuf for the wire format, talking to AppFlowy Cloud (Rust).
- **Activity:** active (2026-11-28) but small (~360 stars; the main AppFlowy desktop repo is much bigger).
- **What to study:** `src/components/` (block editor UI, database views), `src/proto/` (typed binary protocol shared with a Rust backend), `src/application/` (service layer between UI and sync).
- **Don't copy:** code.

---

## 6. Analytics, status pages and monitoring

### Umami
- **URL:** https://github.com/umami-software/umami
- **Licence:** MIT. Safe to learn from and copy with notice.
- **Stack:** Next.js, Prisma, Postgres (ClickHouse optional for scale).
- **Activity:** very active (2026-11-28), ~40k stars.
- **What to study** (under `src/`):
  - `tracker/` — a **tiny, cookie-free tracking script** (page views + custom events) that you could adapt for your own app's product analytics. See [[Web Analytics, Privacy and Cookie Consent]] for the consent rules.
  - `queries/` — reporting SQL kept in one place, with switches for Postgres vs ClickHouse.
  - `permissions/` — who can see which website/team.
  - `openapi/` — public API documentation.
  - `recorder/` — session recording (newer feature).
  - `i18n/` — many languages, community translated.
- **Don't copy:** assume their schema fits your app; product analytics needs user-level events, Umami is site-level.

### Plausible Analytics
- **URL:** https://github.com/plausible/analytics
- **Licence:** AGPL-3.0. **Study only.**
- **Stack:** Elixir/Phoenix, Postgres for app data, ClickHouse for events, React dashboard.
- **Activity:** very active (2026-11-27), ~30k stars.
- **What to study** (under `lib/plausible/`): `ingestion/` (high-volume event intake and buffering), `session/` (sessionising events without cookies), `shield/` (blocking IPs/countries/pages), `billing/` and `teams/` (subscriptions and team seats in a real paid SaaS), `stats/`, `goals/`, `funnel/` (query building for reports), `imported/` (importing Google Analytics data), and `ingest_repo.ex` / `clickhouse_*.ex` (splitting the OLTP and analytics databases).
- **Don't copy:** code. Do copy the architecture idea of two databases: Postgres for accounts, ClickHouse for events (see [[Search and Analytics at Scale]]).

### OpenStatus
- **URL:** https://github.com/openstatusHQ/openstatus
- **Licence:** AGPL-3.0. **Study only.**
- **Stack:** Next.js dashboard and status page, Go checker services, Turso/libSQL.
- **Activity:** very active (2026-11-28).
- **What to study** (under `apps/`): `checker/` (multi-region HTTP/TCP checks), `private-location/` (customer-run probe agent), `status-page/` (public status pages with custom domains), `workflows/` (scheduled jobs and alerting), `ssh-server/` (an SSH interface to a SaaS).
- **Don't copy:** code. Pair with [[Observability Logs Metrics Traces and Uptime]].

---

## Study paths by topic

| I want to learn... | Open first | Then |
|---|---|---|
| Auth (sessions, OAuth, passkeys) | `nextjs/saas-starter` `lib/auth/` (simple) | Documenso `packages/auth/` (full) |
| Billing and plan gating | `nextjs/saas-starter` `lib/payments/` | Dub `apps/web/lib/plan-capabilities.ts` + `stripe/`, Plausible `lib/plausible/billing/` |
| Teams / multi-tenant | `nextjs/saas-starter` `lib/db/` | Twenty `packages/twenty-server/` (per-workspace metadata), Formbricks `modules/organization/` |
| Roles and permissions | Outline `server/policies/` | Dub `workspace-roles.ts`, Umami `src/permissions/` |
| Plugin / integration systems | Cal.diy `packages/app-store/` + `app-store-cli/` | Starlight plugin packages, Twenty `twenty-sdk` + `twenty-apps` |
| Realtime collaboration | Excalidraw `excalidraw-app/collab/` | tldraw `packages/sync-core/`, Outline `server/collaboration/` |
| Embeddable widget / SDK | Formbricks `packages/js/` (MIT) | Cal.diy `packages/embeds/`, Excalidraw `packages/excalidraw/` |
| Public API + OpenAPI | Dub `lib/api/` + `lib/openapi/` | Umami `src/openapi/`, Documenso `packages/api/` |
| Outgoing webhooks | Dub `lib/webhook/` | Formbricks `modules/integrations/webhooks/` |
| Analytics ingest | Umami `src/tracker/` | Plausible `lib/plausible/ingestion/` |
| Component library | shadcn/ui `apps/v4/registry/` | Twenty `packages/twenty-ui/` |
| Docs site | Starlight | Astro `examples/` |
| MCP inside a SaaS | Formbricks `modules/mcp/` | Outline `server/mcp/` |

## How an AI should use these repos

1. Name the pattern you need (for example "plan gating") and pick the repo from the study paths table.
2. Check the licence column. If not MIT/Apache/BSD, you may read and summarise but must write fresh code.
3. Open the exact folder listed, find the entry point (route, handler, exported function), and trace one request end to end.
4. Write down the pattern in plain words (inputs, data model, where checks happen), then implement it in the user's stack (often .NET or a TypeScript stack from [[Template - Next.js SaaS App]]).
5. If you copied any MIT/Apache file, add it to the app's third-party notices file in the same commit.

## Worked example

**Task:** build the website for a Discord moderation bot with a paid premium tier: landing page, pricing, checkout, changelog and docs, plus privacy-friendly analytics.

1. **Marketing + docs:** Astro and its examples for the landing page (static, fast), Starlight for docs and the changelog. Both MIT, so copy layouts freely with the notice. Start from [[Template - Astro Marketing Site]].
2. **Components:** shadcn/ui `apps/v4/registry` for the pricing cards, FAQ accordion and buttons, copied into the project (that is how shadcn is meant to be used).
3. **Checkout and account:** `nextjs/saas-starter` (MIT) shows a Stripe checkout and customer-portal flow end to end. For the premium subscription, read `lib/payments/` (checkout and webhook handling) and note its last push was 2025-12-11, so check Stripe API changes against Stripe's docs; then implement the same flow in the bot's own backend so the webhook marks the buyer's Discord server as premium ([[Payments Backend Deep Dive - Stripe Paddle and Polar]], [[Discord Bots Build Guide]]).
4. **Analytics:** Umami (MIT) `src/tracker` as the model for a cookieless tracker, or self-host Umami itself. Plausible is AGPL, so read it but do not paste it ([[Web Analytics, Privacy and Cookie Consent]]).
5. **Skip:** Dub, Twenty and Cal.diy are overkill for a single-product site.
6. **Record:** THIRD-PARTY-NOTICES for Astro, Starlight, shadcn and saas-starter snippets; check pages against [[Landing Pages That Sell an App]].

---

## How to use these references (quality bar)

- [ ] **Health checked today**: exists, owner not changed, not archived. On 2026-12-01 three web repos had moved or closed since they were commonly cited: `pacocoursey/cmdk` → `dip/cmdk`, `haydenbleasel/next-forge` → `vercel/next-forge`, and `vercel/commerce` archived (moved to `vercel/shop`). Use `repo_health.py` from [[Reference Repos - Backends and APIs]].
- [ ] **Licence read from the file**, and for AGPL SaaS repos (Midday, Plane, Plausible) nothing pasted, even into a "private" hosted app — AGPL's network clause applies to hosted use.
- [ ] **Framework generation matches**: App Router vs Pages Router, React 19 server components vs client-only, Tailwind v4 (CSS-first `@theme`) vs v3 (`tailwind.config.js`). A v3 component pasted into a v4 project breaks silently.
- [ ] **Accessibility carried over**: if the reference uses Radix or React Aria primitives, keep them. Rebuilding a dialog from `div`s loses focus trapping, `Escape` handling and screen-reader roles.
- [ ] **Motion respects `prefers-reduced-motion`**: Magic UI style effects must have a reduced-motion path.
- [ ] **Performance budget kept**: an animated hero copied from a showcase must still meet LCP under 2.5 s and INP under 200 ms on a mid-range phone ([[Web Performance and Core Web Vitals]]).
- [ ] **Citation and notice** in the commit that copies anything.

What great looks like: a site whose primitives come from one accessible library, whose look comes from one token set, whose few showpiece effects come from a named, permissive source, and which passes axe and Lighthouse checks without exceptions.

## More references: sleek UI codebases (added 2026-12-01)

All checked on 2026-12-01 (GitHub API or repo page, commits feed and `LICENSE`; npm versions from the registry). Read with [[Sleek SaaS and Web App UI References]], [[Sleek Landing Page and Marketing Site References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]].

| Repo | Best for | Licence | npm (2026-12-01) | Last push |
|---|---|---|---|---|
| `radix-ui/primitives` | Unstyled accessible primitives that shadcn/ui is built on | MIT | `radix-ui` 1.8.1 | 2026-10-14 |
| `mantinedev/mantine` | Full styled component library + hooks, forms, dates, charts, spotlight | MIT | `@mantine/core` 9.8.3 | 2026-11-28 |
| `heroui-inc/heroui` (was NextUI) | Polished Tailwind-based components with motion | Apache-2.0 | `@heroui/react` 3.2.8 | 2026-11-30 |
| `magicuidesign/magicui` | Copy-in animated components for landing pages (shadcn registry style) | MIT | registry, not a package | 2026-11-30 |
| `emilkowalski/sonner` | The toast component most modern apps copy | MIT | `sonner` 2.0.8 | 2026-08-10 |
| `dip/cmdk` (was `pacocoursey/cmdk`) | ⌘K command menu primitive | MIT | `cmdk` 1.1.1 | 2025-10-29 |
| `emilkowalski/vaul` | Mobile-style drawer for the web | MIT | `vaul` 1.1.2 | 2025-10-03 — **README says unmaintained** |
| `vercel/next-forge` (was `haydenbleasel/next-forge`) | Production Turborepo SaaS starter | MIT | template | 2026-05-28 |
| `vercel/shop` | Vercel's Shopify storefront (successor of `vercel/commerce`) | MIT | template | 2026-11-24 |
| `vercel/commerce` | **Archived** — template deprecated, moved to `vercel/shop` | MIT | — | archived |
| `midday-ai/midday` | Sleek business app: dashboard, API, worker, desktop, website in one monorepo | **AGPL-3.0** (read only) | — | 2026-06-13 |
| `makeplane/plane` | Linear/Jira-style project tool with a refined, dense UI | **AGPL-3.0** (read only) | — | 2026-11-30 |

### Radix Primitives — `radix-ui/primitives`
- **Folders:** `packages/react/` has one package per primitive: `dialog`, `dropdown-menu`, `popover`, `select`, `tooltip`, `navigation-menu`, `scroll-area`, `toast`, plus the plumbing (`focus-scope`, `dismissable-layer`, `roving-focus`, `presence`, `portal`, `popper`). Newer ones include `one-time-password-field` and `password-toggle-field`.
- **Learn:** the plumbing packages are the real lesson — how focus is trapped and restored, how outside clicks and `Escape` dismiss layers in the right order, how `presence` lets exit animations finish before unmount. Read these before hand-writing any overlay ([[UI Component Behaviour Specs - Navigation, Overlays and Data]]).
- **Watch:** last push 2026-10-14 is slower than shadcn; the single `radix-ui` package is now the recommended import.

### Mantine — `mantinedev/mantine`
- **Folders:** `packages/@mantine/` (`core`, `hooks`, `form`, `dates`, `charts`, `spotlight`, `notifications`, `modals`, `dropzone`, `tiptap`, `schedule`, and an `mcp-server` package), `apps/`. Repo has `AGENTS.md` and `CLAUDE.md`.
- **Learn:** `@mantine/hooks` is a compact catalogue of well-tested UI hooks (`useDisclosure`, `useHotkeys`, `useIntersection`, `useMediaQuery`); `@mantine/form` shows validation without a heavy dependency. A good alternative to shadcn when a team wants a styled library rather than copied components.

### HeroUI — `heroui-inc/heroui`
- Formerly NextUI. Apache-2.0. `packages/components/` (one folder per component), `packages/core/` (theme). Learn how Tailwind variants and motion are combined into a coherent default look. Keep its `NOTICE` duties (Apache-2.0) in mind if copying source.

### Magic UI — `magicuidesign/magicui`
- `apps/www/registry/magicui/` holds the components (animated beams, marquees, number tickers, shimmer buttons); `registry/example/` has usage demos. Same copy-in model as shadcn (`components.json`, `registry.json`).
- **Use sparingly:** one or two effects on a landing page. Check each for `prefers-reduced-motion` and bundle size before shipping.

### Sonner, cmdk and Vaul
- **Sonner `src/`:** five files (`index.tsx`, `state.ts`, `hooks.tsx`, `types.ts`, `styles.css`). The best small codebase for learning stacked, swipe-to-dismiss toasts with an observer store outside React.
- **cmdk:** the command-palette primitive behind many ⌘K menus. Learn filtering, keyboard navigation and grouping; then wire it to real actions ([[UI Component Behaviour Specs - Navigation, Overlays and Data]]).
- **Vaul:** the drawer is good, but the README states it is unmaintained (checked 2026-12-01). Fine to read; for a new project prefer a maintained drawer (shadcn's drawer currently wraps Vaul — check before relying on it).

### next-forge and vercel/shop
- **next-forge `packages/`:** `auth`, `payments`, `database`, `design-system`, `email`, `analytics`, `observability`, `feature-flags`, `rate-limit`, `security`, `webhooks`, `internationalization`, `seo`, `storage`, `ai`. Each concern isolated behind a package so apps import `@repo/payments` rather than the vendor SDK — a clean pattern for swapping providers.
- **vercel/shop:** the current official Next.js commerce storefront. Use it instead of the archived `vercel/commerce`.

### Midday and Plane (read only)
- **Midday `apps/`:** `dashboard`, `api`, `worker`, `desktop`, `website`. A rare example of one small team shipping a polished dashboard, desktop app and marketing site from one monorepo. AGPL-3.0: study layout, empty states, data tables and motion; write your own code.
- **Plane `apps/`:** `web`, `admin`, `space` (public views), `live` (realtime collaboration server), `api`, `proxy`. Study dense, keyboard-first list and board UIs and the split between the realtime server and the main API. AGPL-3.0, read only.

## Common AI mistakes when copying from reference code

| Mistake | Fix |
|---|---|
| Linking or cloning `vercel/commerce`, `pacocoursey/cmdk`, `haydenbleasel/next-forge` | Use `vercel/shop`, `dip/cmdk`, `vercel/next-forge` (moves found 2026-12-01) |
| Pasting a Tailwind v3 component (`tailwind.config.js` theme extension) into a v4 project | Move tokens to CSS `@theme`; check class names that changed in v4 |
| Pages Router code (`getServerSideProps`, `_app.tsx`) in an App Router project | Server components, route handlers, `generateMetadata` |
| Rebuilding a dialog or menu from `div`s because the reference "looks simple" | Use Radix, React Aria or the library the reference uses; keep focus and `Escape` behaviour |
| Copying an AGPL dashboard component (Midday, Plane) into a SaaS | AGPL covers network use; read, then write fresh |
| Installing an unmaintained package (Vaul) as a new core dependency without noting it | Check the README and last push; record the risk in an ADR or pick a maintained alternative |
| Shipping Magic UI style animations with no reduced-motion fallback | Wrap in `motion-safe:` or a `prefers-reduced-motion` check |
| Copying the reference's exact versions | Use the current stable versions and the project's lockfile |
| Treating a demo site as production code | Demo apps skip auth edge cases, rate limits, error states and i18n |

## Code: a ⌘K command menu with cmdk and Radix Dialog

Not run — check before use. Uses `cmdk` 1.1.1 (npm, 2026-12-01), React 19 and Tailwind. `Command.Dialog` renders a Radix Dialog internally, so focus trapping and `Escape` work.

```tsx
"use client";
import { Command } from "cmdk";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const actions = [
  { id: "new-project", label: "Create project", href: "/projects/new", group: "Actions" },
  { id: "billing", label: "Open billing", href: "/settings/billing", group: "Settings" },
  { id: "docs", label: "Search docs", href: "/docs", group: "Help" },
];

export function CommandMenu() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const groups = [...new Set(actions.map((a) => a.group))];

  return (
    <Command.Dialog open={open} onOpenChange={setOpen} label="Command menu"
      className="fixed left-1/2 top-[20%] w-[min(560px,92vw)] -translate-x-1/2 rounded-xl border bg-white shadow-2xl dark:bg-neutral-900">
      <Command.Input placeholder="Type a command or search…" className="w-full border-b bg-transparent px-4 py-3 outline-none" />
      <Command.List className="max-h-80 overflow-y-auto p-2">
        <Command.Empty className="px-3 py-6 text-center text-sm text-neutral-500">No results.</Command.Empty>
        {groups.map((g) => (
          <Command.Group key={g} heading={g} className="text-xs text-neutral-500">
            {actions.filter((a) => a.group === g).map((a) => (
              <Command.Item key={a.id} value={a.label}
                onSelect={() => { setOpen(false); router.push(a.href); }}
                className="cursor-pointer rounded-md px-3 py-2 text-sm text-neutral-900 data-[selected=true]:bg-neutral-100 dark:text-neutral-100 dark:data-[selected=true]:bg-neutral-800">
                {a.label}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}
```

Quality checks: the shortcut is shown somewhere in the UI (a "⌘K" hint), `Ctrl+K` works on Windows and Linux, every item is reachable by keyboard, and actions that change data ask for confirmation.

## Second worked example: a browser extension's companion website

**Task:** a site for a tab-manager browser extension: landing page, docs, a small web dashboard where signed-in users see synced tab groups, and a changelog.

1. **Landing:** Astro + a couple of Magic UI effects (MIT) for the hero; reduced-motion fallback; Lighthouse 95+ on mobile ([[Template - Astro Marketing Site]]).
2. **Dashboard primitives:** shadcn/ui (on Radix) for dialogs, menus, tables; Sonner for toasts ("Tab group restored — Undo"); cmdk for a ⌘K palette ("Open group…").
3. **App shell:** next-forge's `packages/` idea — keep `auth`, `database` and `payments` behind internal packages so the vendor can change later. Do not adopt the whole Turborepo if the dashboard is three pages.
4. **Design reference:** look at Plane and Midday for dense lists and empty states, but write the components yourself (AGPL).
5. **Docs and changelog:** Starlight, as in the first worked example.
6. **Quality bar:** axe clean, keyboard-only walkthrough recorded, every copied file in THIRD-PARTY-NOTICES, and the extension's own store listing rules checked ([[Browser Extensions Build Guide]]).

## Pitfalls

- **Copying AGPL code into a SaaS.** AGPL's network clause means even a hosted app must offer source to users. Fix: only copy from MIT/Apache/BSD repos; for the rest, read then re-write from your own notes.
- **Missing the "ee" folder.** Dub, Formbricks, Twenty and Documenso mix licences inside one repo. Fix: before copying, check the file path against the root `LICENSE` and look for `ee`, `(ee)` or `@license Enterprise` markers.
- **Trusting old URLs.** `calcom/cal.com` and `dubinc/dub` now redirect to renamed repos with different scope. Fix: open the repo page and read the README banner before relying on a folder path.
- **Treating Cal.diy as Cal.com.** Team scheduling, SSO, Workflows and Routing Forms are not in Cal.diy. Fix: don't look there for those features.
- **Using a stale starter.** `nextjs/saas-starter` had no push after 2025-12-11. Fix: bump Next.js, Drizzle and Stripe SDK versions and check breaking changes before you build on it.
- **tldraw in production without a key.** The SDK is free in development only. Fix: buy a licence, or use Excalidraw (MIT) instead.
- **Reading the whole monorepo.** These repos are huge. Fix: one feature, one folder, one request path. Use code search on GitHub for the function name.
- **Copying their branding.** Even MIT repos don't license names and logos. Fix: rename, re-theme, use your own assets.

## FAQ

**Which component library is the safest base for a sleek web app?**
shadcn/ui on Radix Primitives (both MIT) for copy-in components, or Mantine (MIT) for a styled package. Both keep accessibility behaviour that hand-made components usually lose.

**Is `vercel/commerce` still the Next.js commerce template?**
No. It was archived by 2026-12-01 and its README points to `vercel/shop` (MIT).

**Can I copy a component from Midday or Plane?**
No for closed or hosted products: both are AGPL-3.0. Study the layout and interaction, then build your own.

**Which starter should I use for a paid SaaS?**
`nextjs/saas-starter` (MIT) for Stripe + auth + teams basics, or [[Template - Next.js SaaS App]]. Avoid starting from a large AGPL product.

**Can I copy Plausible's code into my site?**
No. It is AGPL-3.0, and its network clause applies even to hosted apps. Self-host it unmodified, or read it and write your own.

**What happened to Cal.com?**
It went closed source on 2026-04-15. The old URL redirects to `calcom/cal.diy`, an MIT community edition without Teams, Orgs, SSO and other paid features.

**Is tldraw free for a commercial product?**
The source is public, but production use needs a licence key under tldraw's own licence. Excalidraw (MIT) is the free alternative.

**How do I copy shadcn/ui components legally?**
They are MIT and designed to be copied into your project. Keep the licence notice in your third-party notices.

**Which repo shows realtime collaboration best?**
tldraw `packages/sync-core` (study only unless licensed) and Excalidraw `excalidraw-app/collab` (MIT).

**How do I spot the paid "ee" code in a repo?**
Look for `ee` folders, `(ee)` route groups or `@license Enterprise` headers, and compare the path with the root LICENSE.

## Unverified / changes fast

- Repo moves found on 2026-12-01 (cmdk → `dip/cmdk`, next-forge → `vercel/next-forge`, commerce archived → `vercel/shop`) may be followed by more; GitHub redirects old URLs but forks and docs keep the old names.
- Whether shadcn/ui's drawer still wraps Vaul after Vaul was marked unmaintained — check the shadcn registry source before relying on it.
- npm versions in the sleek-UI table are from 2026-12-01 and change weekly.
- Star counts and commit dates change daily; numbers are from the GitHub API and commit feeds on 2026-11-28.
- Cal.diy feature gaps are from secondary coverage (It's FOSS, AlternativeTo) of the 2026-04-15 change, not checked folder by folder.
- tldraw licence terms (free tiers, pricing, what counts as production) are set by tldraw and can change; read the current `LICENSE.md` and https://tldraw.dev before deciding.
- Outline's BSL Change Date (2030-11-15) applies to the version in the `LICENSE` file on 2026-11-28; each release moves it.
- Formbricks MIT package list and Twenty's MIT packages come from the root licence files; confirm per package.
- Folder paths were listed from GitHub tree pages on 2026-11-28. Large repos move folders; if a path 404s, search the repo for the feature name.
- Next.js example names are from the `examples/` listing on 2026-11-28; individual examples get removed or renamed.

## Sources

- GitHub REST API repo metadata (licence, language, stars, last push, archive flag) for each repo above — checked 2026-11-28.
- GitHub `commits.atom` feeds for latest commit dates — 2026-11-28.
- Root `LICENSE` / `LICENSE.md` files read raw for Dub, Formbricks, Twenty, Outline, tldraw, Astro — 2026-11-28.
- Cal.diy README (raw) and the Cal.com blog post https://cal.com/blog/cal-diy-open-source-to-closed-source, plus https://itsfoss.com/news/cal-com-goes-proprietary/ and https://alternativeto.net/news/2026/4/cal-com-is-going-closed-source-with-a-major-shift-in-its-license-strategy/ — licence change and scope, checked 2026-11-28.
- `remix-run/react-router` `examples/README.md` — confirmed move to `react-router-examples`, 2026-11-28.
- GitHub tree pages for each folder named in "What to study" — 2026-11-28.

Added 2026-12-01:
- GitHub API (licence, archived, last push) for radix-ui/primitives, mantine, heroui, magicui, sonner, vaul, vercel/commerce, midday, plane; repo pages, commits feeds and `LICENSE` files for dip/cmdk, vercel/next-forge, vercel/shop.
- Tree pages for the folders named (`packages/react`, `packages/@mantine`, `apps/www/registry`, next-forge `packages/`, Midday and Plane `apps/`, Sonner `src/`).
- READMEs: vaul (unmaintained note), vercel/commerce (archived, moved to vercel/shop).
- npm registry versions: radix-ui 1.8.1, @mantine/core 9.8.3, @heroui/react 3.2.8, sonner 2.0.8, cmdk 1.1.1, vaul 1.1.2.

## Related

- [[Reference Repos - Backends and APIs]] — the server-side companion to this note
- [[Reference Repos - Developer Tools, Editors and AI Apps]]
- [[Web Development MOC]] · [[Choosing a Web Stack in 2026]] · [[Build a Website Start to Finish]]
- [[Template - Next.js SaaS App]] · [[Template - Astro Marketing Site]] · [[Template - Vite React SPA]] · [[Template - TypeScript Monorepo]]
- [[Tailwind CSS v4 and Component Libraries]] · [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] · [[Web Analytics, Privacy and Cookie Consent]]
- [[Multi-Tenant and Team Accounts]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Webhooks Receiving and Sending Reliably]]
- [[Web Apps and PWAs Build Guide]] · [[Web and SaaS UI References]] · [[Reading Other People's Code]]
- [[Sleek SaaS and Web App UI References]] · [[Sleek Landing Page and Marketing Site References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] · [[Web Performance and Core Web Vitals]] · [[Browser Extensions Build Guide]]
- [[Reference Repos - Browser Extensions]] — 22 extension repos and frameworks with licences (added 2026-12-01)
- [[Reference Repos - SaaS Starters and Boilerplates]] — starters with auth, teams and billing to begin from
