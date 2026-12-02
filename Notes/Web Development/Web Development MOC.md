---
created: 2026-11-28
updated: 2026-12-01
tags: [web-development, moc]
source: claude-chat
cssclasses: [sec-webdev]
type: moc
summary: "Map of the Web Development section: every note with a one-line summary, a start-here order, and read-in-this-order paths for a portfolio, an app landing page, a SaaS dashboard, a blog/docs site and a web game."
use-when: ["starting any website, web app or web game", "finding the right web note fast", "planning which notes to read before a web build"]
stack: [web, astro, nextjs, react, typescript, tailwindcss]
level: beginner
verified: 2026-12-01
---

# Web Development MOC

> [!summary] TL;DR
> - **Default for sites that sell your apps**: Astro 7 (6.4 still fine; notes written for 6, each note now has Astro 7 notes) + Tailwind v4.3, static, on Cloudflare or Netlify → [[Build a Website Start to Finish]].
> - **Default for logged-in web apps**: Next.js 16.4 (or SvelteKit 3, stable since 2026-10-01) + Better Auth or Clerk + Zod 4 + Tailwind v4/shadcn → [[Choosing a Web Stack in 2026]], then the app track in [[Build a Website Start to Finish]].
> - Every site must pass the basics: [[Web Accessibility WCAG 2.2 AA]], [[Web Security - OWASP Top 10 2025, CSP and Headers]], [[Web Performance and Core Web Vitals]], [[SEO and Metadata]].
> - Every note has a **"What great looks like"** acceptance checklist and a **Common AI mistakes** table; check output against both.
> - Facts verified 2026-11-27/28, versions re-checked 2026-12-01 (Tailwind 4.3.5, React 19.3.1, Next.js 16.4 with 16.5 at RC, Astro 7.4, SvelteKit 3.4, Better Auth 1.7.29, Node 26 LTS); prices and browser support change — check each note's "Unverified / changes fast" list.

## Start here
1. [[Choosing a Web Stack in 2026]] — pick the framework and rendering mode.
2. [[Build a Website Start to Finish]] — the ordered build from empty folder to live domain.
3. [[Landing Pages That Sell an App]] — what goes on the page.
4. [[Hosting and Deploying Websites]] — where it lives and what it costs.
5. Then the quality notes: accessibility, security, performance, SEO.

## All notes

### Foundations
| Note | One line |
|---|---|
| [[Choosing a Web Stack in 2026]] | Decision table for plain HTML, Astro 7, Next.js 16.4, **SvelteKit 3** (stable 2026-10-01), React Router v7/v8, Nuxt 4 and Vite SPAs; scoring rubric for close calls, stack recipes per project type (SaaS, Discord bot dashboard, Roblox fan site, extension site, shop, AI app, web game), backend defaults; AI writing-assistant SaaS example |
| [[Modern HTML and CSS Features]] | Container queries, `:has()`, nesting, layers, OKLCH/`light-dark()`, popover, dialog, view transitions, anchor positioning, scroll-driven animations; Baseline status and feature detection; modern base layer and an intrinsic **layout recipe library** (stack, cluster, sidebar, switcher, auto grid, full-bleed, cover, reel, app shell); customizable select; app-like CSS for a Tauri desktop tool |
| [[Tailwind CSS v4 and Component Libraries]] | CSS-first Tailwind v4.3 (4.3.5 latest) setup, full shadcn-compatible token set, brand themes, fluid type, typed `cva` variants, standalone `cn`, six Tailwind layout recipes (app shell, bento, article breakout and more), v3 to v4 codemod; pricing card and Discord bot dashboard examples |
| [[TypeScript and React Patterns for Websites]] | React 19.3 + TS 7 patterns: Server vs Client Components, typed props, Suspense, form hooks, React Compiler (Vite 8 change), one `authedAction` wrapper, controlled/uncontrolled components, component tests, Svelte 5 runes equivalents; download page and browser-extension popup (WXT) examples |

### Building features
| Note | One line |
|---|---|
| [[Data Fetching and State on the Web]] | Four state buckets, Cache Components and revalidation, `error.tsx`/`loading.tsx`, `useOptimistic`, TanStack Query (SSR hydration, infinite lists), SSE, live-data transport table, SvelteKit 3 load/actions/remote functions, nuqs, Zustand 5; licence portal and Roblox live-leaderboard examples |
| [[Forms and Validation with React Hook Form and Zod]] | One Zod 4 schema client + server, Server/Astro Actions, RHF and shadcn Field components, `autocomplete` cheat sheet, async validation, wizards, presigned uploads with progress, money/date inputs, Turnstile and time traps; support form and SaaS onboarding wizard examples |
| [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] | Sessions vs JWT, cookie flags, Better Auth 1.7 (Next.js, Astro, SvelteKit 3), Clerk, passkeys, magic links, authorisation/RBAC helpers, sign-in UX, minimal OAuth scopes (Discord Manage Server check); desktop device-code linking and shared web + Expo mobile account examples |
| [[PWAs and Installable Web Apps]] | Manifest, caching strategies, vite-plugin-pwa/Serwist/@vite-pwa/astro, native-feel phone CSS, offline outbox with idempotent replay, full web push, update strategies, SvelteKit 3 service-worker changes, Store packaging; game Level Lab and phone-first team organiser examples |
| [[Animation and Cool Effects on the Web]] | CSS, Motion, GSAP and Three.js picker, motion tokens, recipe library (dialog enter/exit, auto-height accordion, skeleton, count-up, tilt, list reorder, view transitions, SvelteKit `onNavigate`), effect budget, reduced motion; game hero and Roblox live-event page examples |
| [[Data Tables, Filters and Dashboards in React]] | Plain table vs TanStack Table v9 (`useTable` + `tableFeatures`) vs data grids, URL state with nuqs, server-side sort/filter, keyset pagination in Postgres, row selection and bulk actions, TanStack Virtual for big lists, accessible sortable headers, KPI cards, exports; licence-keys admin and Roblox live-ops dashboard examples |
| [[Rich Text and Markdown Editors on the Web]] | Textarea + Markdown vs CodeMirror 6 vs Tiptap 3 vs Lexical/BlockNote/Plate, JSON vs HTML vs Markdown storage, server-side allow-list validation and sanitising, image paste uploads, autosave with version checks, mentions and slash menus, Yjs collaboration, safe read-only rendering; help-desk tickets and Discord embed builder examples |
| [[Internationalisation for Websites and Web Apps]] | URL-per-locale strategy, detection order, ICU plurals, `Intl` formatting for dates/money/lists, Astro 7 i18n, next-intl 4 (Next.js 16), Paraglide JS 2 (SvelteKit/Vite), hreflang + sitemaps, RTL CSS, translation workflow and CI checks; Windows-utility site and Discord bot dashboard examples |
| [[Browser Games with Phaser 4 and HTML5 Canvas]] | Engine picker (Phaser 4, PixiJS 8, Kaplay, Three.js, Godot web), Phaser 4 + Vite + TS project with scenes, arcade physics, coyote time, touch controls, scaling/DPR, audio unlock, saves, fixed-timestep canvas loop, performance budget, publishing to itch.io, portals, PWA or Discord Activity; jam platformer and Discord trivia examples |
| [[Drag and Drop, Sortable Lists and Kanban Boards on the Web]] | Library picker (dnd-kit new API 0.5, Pragmatic drag and drop 4, SortableJS, native DnD), sortable lists and multi-column Kanban, file drop zones, fractional-index ordering in Postgres with a one-row move endpoint, optimistic moves with 409 rollback, WCAG 2.2 SC 2.5.7 single-pointer alternatives, Playwright drag tests; team Kanban SaaS and extension new-tab examples |
| [[Embeddable Widgets and Script Snippets for Other Websites]] | iframe vs loader script vs Web Component vs SVG badge vs oEmbed, ~2 kB queue-stub loader, safe postMessage, auto-resize, publishable keys + allowed origins + per-customer `frame-ancestors`, identity HMAC/JWT, third-party cookie and partitioned storage realities, consent, performance budget; helpdesk widget and Discord server card examples |
| [[Maps and Location on the Web with MapLibre and Leaflet]] | MapLibre GL JS 6 vs Leaflet 1.9 (2.0 beta) vs Google/Mapbox, tile sources (OpenFreeMap, OSM tile policies, self-hosted PMTiles on R2), clustering, react-map-gl 8, PostGIS radius/bbox endpoints, geocoding rules, Geolocation API and privacy, list fallback, game-world maps with `CRS.Simple`; event finder and game wiki map examples |
| [[Dates, Times, Calendars and Booking UI on the Web]] | Four kinds of time and how to store them, Temporal (with polyfill for iOS Safari) vs date-fns 4, `Intl` formatting, react-day-picker 10 / React Aria pickers, FullCalendar 7 / Schedule-X 4, DST-safe slot engine, Postgres exclusion constraint against double booking, holds, .ics invites, reminders, time tests; tutoring booking and Discord game-night examples |

### Shipping and quality
| Note | One line |
|---|---|
| [[Hosting and Deploying Websites]] | Cloudflare, Netlify, Vercel (Hobby non-commercial), GitHub Pages, Fly.io/VPS; config files, Node 24/26 LTS, SvelteKit 3 adapters, Next.js on Cloudflare (OpenNext), Caddy + Compose VPS, env validation, preview protection, release strategies; Astro on Cloudflare and Discord bot + dashboard VPS examples |
| [[Web Performance and Core Web Vitals]] | LCP/INP/CLS targets and a stricter quality bar, budgets per site type, attribution with LoAF, Next.js 16 image (`preload`; `priority` deprecated) and script recipes, facades, Web Workers, p75 SQL, Lighthouse CI; landing-page fix-up and SaaS dashboard INP examples |
| [[Web Accessibility WCAG 2.2 AA]] | Page checklist, 2.2 additions, ARIA rules, keyboard patterns, app patterns (sortable tables, SPA route focus, toasts, charts), forced colours and reduced motion CSS, ARIA snapshot tests, cognitive accessibility, legal context; app-site audit and browser-game menus examples |
| [[Web Security - OWASP Top 10 2025, CSP and Headers]] | OWASP Top 10:2025 fixes, headers and CSP (static, nonce, Astro), CSRF, XSS, CORS, webhooks, serverless rate limiting, SSRF guard, safe redirects, SvelteKit 3 settings, upload isolation, AI abuse paths, supply chain, DNS; authenticator site and CLI-tool API token examples |
| [[SEO and Metadata]] | Titles, canonicals, OG images (next/og, Satori), sitemap/robots in Next.js, Astro and SvelteKit 3, JSON-LD (+ escaping helper), hreflang, pagination/filter rules, soft 404s, IndexNow, AI search, quality bar; habit-tracker keyword plan and browser-extension site examples |

### Growth and content
| Note | One line |
|---|---|
| [[Landing Pages That Sell an App]] | Section order, copy formulas, hero media spec, sleek Astro + Tailwind recipes (hero, marquee, feature rows, testimonial wall, sticky mobile CTA), type and spacing rhythm, SaaS differences, checkout overlay, trust signals; desktop-tool and mobile-app (store badges, QR, attribution) examples |
| [[Web Analytics, Privacy and Cookie Consent]] | Umami/Plausible/PostHog, UK DUAA exemption, EU consent, US state laws and GPC, tracking plan template, typed `track()` wrapper, SPA page views, Google Consent Mode v2, versioned consent storage, weekly dashboard; privacy-first app and indie game to Steam wishlist funnel examples |
| [[Static Sites, Docs and Blogs]] | Starlight vs Docusaurus vs VitePress, Astro blog (pagination, tags, TOC scroll-spy, related posts, typography), docs page template, Astro 7 Sätteri Markdown, GitHub Releases loader, docs generated from source; CLI docs and Discord bot command-reference examples |
| [[Build a Website Start to Finish]] | End-to-end Astro walkthrough with a whole-site definition of done, QA matrix, Astro 7 delta table, AI-agent brief, release-day routine and first-30-days plan, plus a **condensed web-app track** (A1-A14) with a health endpoint; indie-game site and SvelteKit 3 team SaaS examples |

## If you are building X, read A → B → C

| Building | Read in this order |
|---|---|
| **Portfolio** | [[Choosing a Web Stack in 2026]] → [[Modern HTML and CSS Features]] → [[Animation and Cool Effects on the Web]] → [[Web Performance and Core Web Vitals]] → [[Web Accessibility WCAG 2.2 AA]] → [[Hosting and Deploying Websites]] |
| **Landing page for an app** (PC utility, security app, game tool) | [[Build a Website Start to Finish]] → [[Landing Pages That Sell an App]] → [[Marketing a PC Utility]] → [[SEO and Metadata]] → [[Web Analytics, Privacy and Cookie Consent]] → [[Where to Sell Desktop Software]] → [[Code Signing and SmartScreen]] |
| **SaaS dashboard / web app with accounts** | [[Build a Website Start to Finish]] (app track A1-A14) → [[Choosing a Web Stack in 2026]] → [[TypeScript and React Patterns for Websites]] → [[Tailwind CSS v4 and Component Libraries]] → [[Data Fetching and State on the Web]] → [[Forms and Validation with React Hook Form and Zod]] → [[Data Tables, Filters and Dashboards in React]] → [[Drag and Drop, Sortable Lists and Kanban Boards on the Web]] (boards, reordering) → [[Rich Text and Markdown Editors on the Web]] (if users write content) → [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] → [[Web Security - OWASP Top 10 2025, CSP and Headers]] → [[Hosting and Deploying Websites]] → [[Full-stack Starter Template for a Solo Dev]] |
| **Multilingual site or app** | [[Internationalisation for Websites and Web Apps]] → [[SEO and Metadata]] (hreflang) → [[Localisation Layout - RTL and Text Expansion]] → [[Localisation and Translation Tools]] → [[Localising the Store Page and Pricing]] |
| **Blog, devlog or docs site** | [[Static Sites, Docs and Blogs]] → [[SEO and Metadata]] → [[Documentation for Solo Products]] → [[Hosting and Deploying Websites]] → [[Web Analytics, Privacy and Cookie Consent]] |
| **Web game or interactive toy** | [[Browser Games with Phaser 4 and HTML5 Canvas]] → [[Choosing a Web Stack in 2026]] (Vite + TS) → [[Animation and Cool Effects on the Web]] → [[PWAs and Installable Web Apps]] → [[Web Performance and Core Web Vitals]] → [[Game Engine Picker]] → [[Shaders and VFX Basics]] |
| **Discord bot dashboard** | [[Discord Bot Architecture and Scaling]] → [[Tailwind CSS v4 and Component Libraries]] (dashboard example) → [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] (OAuth scopes) → [[Hosting and Deploying Websites]] (bot + dashboard VPS) → [[Static Sites, Docs and Blogs]] (command docs) |
| **Site for a mobile app** | [[Landing Pages That Sell an App]] (mobile example) → [[SEO and Metadata]] → [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] (shared web + Expo account) → [[PWAs and Installable Web Apps]] |
| **Installable offline tool** | [[PWAs and Installable Web Apps]] → [[Web Apps and PWAs Build Guide]] → [[Offline-first and Sync]] → [[Data Fetching and State on the Web]] |
| **Booking, appointments or event scheduling** | [[Dates, Times, Calendars and Booking UI on the Web]] → [[Forms and Validation with React Hook Form and Zod]] → [[Background Jobs and Queues]] (holds, reminders) → [[Transactional Email for Apps]] (.ics invites) → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] (paid bookings) |
| **Widget, badge or snippet other sites embed** | [[Embeddable Widgets and Script Snippets for Other Websites]] → [[Web Security - OWASP Top 10 2025, CSP and Headers]] → [[API Keys, Personal Access Tokens and Usage Quotas]] (publishable keys, limits) → [[Web Performance and Core Web Vitals]] → [[Web Analytics, Privacy and Cookie Consent]] |
| **Store/event locator or game-world map** | [[Maps and Location on the Web with MapLibre and Leaflet]] → [[Web Performance and Core Web Vitals]] (lazy maps) → [[Databases SQL Engines and NoSQL]] (PostGIS) → [[Location, Maps and Geofencing in Mobile Apps]] (app side) |
| **Site for a security/privacy product** (2FA authenticator, encryptor, password manager) | [[Landing Pages That Sell an App]] → [[Web Security - OWASP Top 10 2025, CSP and Headers]] → [[Web Analytics, Privacy and Cookie Consent]] → [[Selling a Security App]] → [[Web Accessibility WCAG 2.2 AA]] |

## Every note has (since 2026-12-01)
- A **"What great looks like"** checklist to verify output against, and a **Common AI mistakes** table.
- **Two worked examples** in different project types (Windows tools, indie and Roblox games, Discord bots, browser extensions, CLIs, mobile apps, SaaS), an **FAQ** plus **More FAQ**, and **Real-world references**.
- Astro 7, Next.js 16 and SvelteKit 3 changes called out per note.

## Build Kit pointers
| Need | Build Kit note |
|---|---|
| Copy-paste Astro site (Astro 7) | [[Template - Astro Marketing Site]] |
| Next.js app with auth | [[Template - Next.js SaaS App]] |
| Vite SPA / PWA base | [[Template - Vite React SPA]] |
| Shared tokens and schemas | [[Template - TypeScript Monorepo]] |
| React and TS snippets | [[Cookbook - React and Frontend Recipes]] · [[Cookbook - TypeScript and Node Everyday Tasks]] |
| Build and type errors | [[Errors and Fixes - TypeScript, Node and Web Builds]] |
| Budgets, security, done | [[Performance Budgets and Measurement Recipes]] · [[Secure Coding Quick Checks by Stack]] · [[Definition of Done Checklists per App Type]] · [[Release Readiness Checklist - Any App]] |
| Briefing an AI | [[AI Task Brief and Acceptance Criteria Templates]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]] |

## Reference Library pointers
| Need | Reference Library note |
|---|---|
| Real web codebases (shadcn/ui, Excalidraw, Plausible, Starlight) | [[Reference Repos - Websites and Web Apps]] |
| How real SaaS sites are built | [[Architecture Case Studies - Web, Backend and SaaS]] |
| Page layouts (landing, pricing, login, settings) | [[Screen Blueprints - Common App and Web Screens]] |
| Component behaviour (inputs, menus, dialogs) | [[UI Component Behaviour Specs - Inputs and Selection]] · [[UI Component Behaviour Specs - Navigation, Overlays and Data]] |
| Standards (WCAG, CSP, OAuth, robots.txt, security.txt) | [[Standards, RFCs and Specs Every App Developer Meets]] |
| Docs links for every framework | [[Official Documentation Directory]] |
| What went wrong elsewhere | [[Postmortems - Outages, Data Loss and Bad Deploys]] · [[Postmortems - Supply Chain and Update Failures]] · [[Postmortems - Security Breaches in Password Managers and Auth]] |
| Policies (Google, ICO, stores) | [[Platform Policies and Guidelines Directory]] |

## Related sections
- [[App Development MOC]] — [[Web and Desktop Frameworks]], [[Choosing an App Stack]], [[Backend Services and Auth]]
- [[Backend & Data MOC]] — APIs, databases, [[Deploying Backends Docker PaaS and VPS]], [[File Storage and CDNs]], [[GDPR and Data Protection for Small Apps]]
- [[UI Design MOC]] — [[Design Systems and Tokens]], [[Motion and Micro-interactions]], [[Accessibility Checklist]]
- [[UI References MOC]] — [[Web and SaaS UI References]], [[Sleek Landing Page and Marketing Site References]], [[Sleek SaaS and Web App UI References]]
- [[Selling Apps MOC]] — pricing, checkout, launch
- [[App Types Playbook MOC]] — [[Web Apps and PWAs Build Guide]], [[Browser Extensions Build Guide]]
- [[App Building Hub]] · [[Note Standard - AI Reference Format]]
