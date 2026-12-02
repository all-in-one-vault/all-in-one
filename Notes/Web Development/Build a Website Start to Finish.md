---
created: 2026-11-28
updated: 2026-12-02
tags: [web-development, walkthrough, astro, starlight, deploy, cloudflare]
source: claude-chat
cssclasses: [sec-webdev]
type: walkthrough
summary: "Step-by-step: build and launch a website for an app with Astro 6 (landing page + blog + Starlight docs), Tailwind v4, SEO, cookieless analytics and security headers, deployed to Cloudflare with a custom domain and HTTPS, plus when to switch the plan to Next.js."
use-when: ["building the first website for an app, tool or game", "you want one ordered plan from empty folder to live domain", "handing an AI assistant a full website build", "checking nothing is missing before launch"]
stack: [astro, starlight, tailwindcss, typescript, cloudflare, umami, github-actions]
level: beginner
verified: 2026-11-28
---

# Build a Website Start to Finish

> [!summary] TL;DR
> - **Version update (2026-11-28):** Astro 7 has been current since 2026-06-22 (7.4.14 on npm, checked 2026-12-02). These steps were written for Astro 6 and still work on 6.4.8; for Astro 7 file-by-file, use [[Template - Astro Marketing Site]].
> - Stack: **Astro 6 + Tailwind v4 + Starlight (docs at `/docs`) + content collections (blog)**, TypeScript, deployed as **static files to Cloudflare** with a custom domain.
> - Order: plan → scaffold → design tokens → layout + SEO component → landing page → download page → blog → docs → legal pages → analytics → headers → deploy → domain/HTTPS → Search Console → launch checks.
> - Expected cost: domain (about $10–15 / £8–12 a year) + $0 hosting + $0 analytics (Umami Hobby) for a typical indie launch.
> - Every step links to the deep note; this note is the order and the glue.
> - **Worked, tested example:** the Orbitask landing page + waitlist in [[Examples Gallery]] was built from this note on Astro 7.4.14 (2026-12-02).
> - If the site needs accounts or a dashboard, keep this Astro site for marketing and build the app separately in Next.js (step 16).

## Use this note when
- You (or an AI assistant) are building a site from zero for an app, tool or game.
- You want a definitive order and checklist.

Read instead: [[Choosing a Web Stack in 2026]] if Astro isn't the right fit, [[Landing Pages That Sell an App]] for content of the landing page, [[Full-stack Starter Template for a Solo Dev]] for a full SaaS monorepo.

## Step 0 — Plan (30 minutes)
Write down, in a `PLAN.md` in the repo:
- **Goal**: e.g. "Visitors download AudioTray free; 5% buy Pro."
- **Pages**: `/` (landing), `/download`, `/pricing` (or a section), `/blog`, `/docs`, `/changelog`, `/privacy`, `/terms`, `/refunds`, `/press`, `/404`.
- **Domain**: `example.com` (apex canonical), `www` redirects.
- **Brand**: name, one accent colour, font, logo SVG, OG image style.
- **Launch date** and channels (see [[Launch Plan Template]]).

## Step 1 — Scaffold

Not run — check before use.

```bash
# Node 22+ required for Astro 6
node --version
npm create astro@latest audiotray-site -- --template minimal --typescript strict --git --install
cd audiotray-site
npx astro add tailwind sitemap mdx starlight
npm i @astrojs/rss
npm i -D prettier prettier-plugin-astro prettier-plugin-tailwindcss
```
Folder layout:
```text
audiotray-site/
├─ astro.config.mjs
├─ src/
│  ├─ assets/            logo.svg, screenshots (optimised by Astro)
│  ├─ components/        SEO.astro, Header.astro, Footer.astro, DownloadButton.astro, Pricing.astro, FAQ.astro
│  ├─ content/
│  │  ├─ blog/           first-post.md
│  │  ├─ docs/           docs/getting-started/install.md  (Starlight)
│  │  └─ releases/       1.4.2.md
│  ├─ content.config.ts
│  ├─ layouts/Base.astro
│  ├─ pages/             index.astro, download.astro, changelog.astro, privacy.md, terms.md, refunds.md, 404.astro, blog/…, rss.xml.ts
│  └─ styles/global.css
├─ public/               favicon.svg, og/, _headers, _redirects, robots.txt, .well-known/security.txt
└─ wrangler.jsonc
```

## Step 2 — Config
```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";
import starlight from "@astrojs/starlight";

export default defineConfig({
  site: "https://example.com",
  trailingSlash: "ignore",
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },
  integrations: [
    starlight({
      title: "AudioTray Docs",
      // Starlight serves src/content/docs; put files under docs/ so URLs start with /docs/
      sidebar: [
        { label: "Start here", autogenerate: { directory: "docs/getting-started" } },
        { label: "Guides", autogenerate: { directory: "docs/guides" } },
        { label: "Troubleshooting", autogenerate: { directory: "docs/troubleshooting" } },
      ],
      customCss: ["./src/styles/docs.css"],
    }),
    mdx(),
    sitemap(),
  ],
  vite: { plugins: [tailwindcss()] },
});
```
```ts
// src/content.config.ts
import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  blog: defineCollection({
    loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
    schema: z.object({ title: z.string(), description: z.string(), pubDate: z.coerce.date(), draft: z.boolean().default(false) }),
  }),
  releases: defineCollection({
    loader: glob({ pattern: "*.md", base: "./src/content/releases" }),
    schema: z.object({ version: z.string(), date: z.coerce.date(), highlights: z.array(z.string()) }),
  }),
};
```
Running Starlight alongside your own pages is supported; check the Starlight docs for "add Starlight to an existing Astro project" if routes clash.

## Step 3 — Design tokens and base CSS
```css
/* src/styles/global.css */
@import "tailwindcss";
@plugin "@tailwindcss/typography";
@custom-variant dark (&:where(.dark, .dark *));

:root { --brand: oklch(68% 0.19 150); --bg: oklch(99% 0 0); --ink: oklch(21% 0.02 260); }
.dark { --bg: oklch(16% 0.02 260); --ink: oklch(96% 0.01 260); }

@theme inline { --color-brand: var(--brand); --color-bg: var(--bg); --color-ink: var(--ink); }
@theme { --font-sans: "Inter Variable", ui-sans-serif, system-ui, sans-serif; }

@layer base {
  html { scroll-padding-top: 5rem; }
  body { @apply bg-bg text-ink antialiased; }
  :focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
}
@layer components {
  .btn-primary { @apply inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 font-semibold text-slate-950 hover:brightness-110; }
  .btn-secondary { @apply inline-flex items-center justify-center gap-2 rounded-xl border border-current/20 px-6 py-3 font-semibold hover:bg-current/5; }
}
```
Install the font with `npm i @fontsource-variable/inter` and import it in `Base.astro`, or use **Astro 6's Fonts API** (`fonts` in `astro.config.mjs`) — see [[Web Performance and Core Web Vitals]]. Deeper theming: [[Tailwind CSS v4 and Component Libraries]].

## Step 4 — Layout + SEO
```astro
---
// src/layouts/Base.astro
import "@fontsource-variable/inter";
import "../styles/global.css";
import SEO from "../components/SEO.astro";
import Header from "../components/Header.astro";
import Footer from "../components/Footer.astro";
interface Props { title: string; description: string; image?: string; type?: "website" | "article"; noindex?: boolean }
const props = Astro.props;
---
<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <meta name="theme-color" content="#0F172A" />
    <SEO {...props} />
    <link rel="alternate" type="application/rss+xml" title="AudioTray Devlog" href="/rss.xml" />
    <script defer src="https://cloud.umami.is/script.js" data-website-id="YOUR_UMAMI_WEBSITE_ID" data-domains="example.com"></script>
  </head>
  <body>
    <a class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:p-2 focus:text-bg" href="#main">Skip to content</a>
    <Header />
    <main id="main" tabindex="-1"><slot /></main>
    <Footer />
  </body>
</html>
```
`SEO.astro` is in [[SEO and Metadata]]. Add the `SoftwareApplication` JSON-LD on the home page.

## Step 5 — Landing page
Sections and copy: [[Landing Pages That Sell an App]] (component code for `DownloadButton`, `Pricing`, `FAQ` is there).
```astro
---
// src/pages/index.astro
import Base from "../layouts/Base.astro";
import DownloadButton from "../components/DownloadButton.astro";
import Pricing from "../components/Pricing.astro";
import FAQ from "../components/FAQ.astro";
import { Image } from "astro:assets";
import shot from "../assets/screenshot-main.png";
const version = "1.4.2";
---
<Base title="AudioTray – The right speakers for every app" description="Per-app audio switching with one hotkey. Free for Windows 10 and 11.">
  <section class="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
    <div>
      <h1 class="text-5xl font-black tracking-tight text-balance md:text-6xl">Every app on the right speakers, automatically.</h1>
      <p class="mt-5 text-lg opacity-80">Per-app audio devices that switch when you open Discord, a game or Spotify.</p>
      <div class="mt-8"><DownloadButton version={version} sizeMb={6} /></div>
    </div>
    <video class="aspect-video w-full rounded-2xl shadow-2xl" autoplay muted loop playsinline preload="metadata"
      poster="/img/hero-poster.avif" width="1280" height="720" aria-label="AudioTray moving Discord to the headset when it opens">
      <source src="/video/hero.h264.mp4" type="video/mp4" />
    </video>
  </section>

  <section aria-labelledby="features" class="mx-auto max-w-6xl px-4 py-16">
    <h2 id="features" class="text-3xl font-bold">Set it once. Forget it.</h2>
    <!-- 3–5 feature rows with short clips or images -->
    <Image src={shot} alt="AudioTray rule list with Discord and Spotify rules" widths={[640, 1280]} sizes="(max-width: 768px) 100vw, 50vw" class="mt-8 rounded-xl" />
  </section>

  <Pricing />
  <FAQ />
</Base>
```

## Step 6 — Download page
`/download`: big button, all versions, system requirements, SHA-256 hashes, VirusTotal links, signing info, SmartScreen explanation, winget command, uninstall instructions. Host installers on R2 or GitHub Releases; `public/_redirects` maps `/download/latest` → current file ([[Hosting and Deploying Websites]], [[Code Signing and SmartScreen]]).

## Step 7 — Blog and changelog
Use the blog index, post page and RSS endpoint from [[Static Sites, Docs and Blogs]]. Write 2–3 posts before launch: "Why I built X", "How X works (and why it's anti-cheat safe)", "X vs the driver control panel".

## Step 8 — Docs
Create `src/content/docs/docs/getting-started/install.md` etc. Minimum: Install, First profile, Hotkeys, Troubleshooting (top 5 issues), Uninstall, FAQ link. Brand Starlight via `--sl-color-accent` in `src/styles/docs.css`.

## Step 9 — Legal and trust pages
| Page | Must say | See |
|---|---|---|
| `/privacy` | What you collect (analytics, purchases, crash reports), why, processors, retention, rights, contact, analytics opt-out | [[GDPR and Data Protection for Small Apps]], [[Web Analytics, Privacy and Cookie Consent]] |
| `/terms` (+ EULA) | Licence terms, acceptable use, liability | [[Legal and Ops for Indie Software]] |
| `/refunds` | Refund window and how | [[Customer Support and Refunds Playbook]] |
| Footer | Trading name, contact email, company number/address if a company | [[Legal and Ops for Indie Software]] |
| `/.well-known/security.txt` | Security contact | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |

## Step 10 — Analytics and events
Umami snippet is in the layout. Add `data-umami-event="download_click"` / `checkout_start` attributes to CTAs; add UTM tags to links you post. Cookieless first-party stats with a notice and opt-out usually need no banner (UK, US, and in the EU when nothing is stored on or read from the device); re-check if you add anything with cookies ([[Web Analytics, Privacy and Cookie Consent]]).

## Step 11 — Headers, redirects, robots, 404
```text
# public/_headers
/*
  Strict-Transport-Security: max-age=63072000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy-Report-Only: default-src 'self'; script-src 'self' https://cloud.umami.is; connect-src 'self' https://cloud.umami.is https://api-gateway.umami.dev; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self'; frame-ancestors 'none'; base-uri 'self'
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```
Start CSP in report-only, check the console on every page, then switch to enforcing. (The Umami connect host above is an example — **use the hosts Umami's docs list**.) Astro 6's CSP API can generate hashes for its own inline scripts.

```text
# public/_redirects
/download/latest   https://downloads.example.com/AudioTray-Setup-1.4.2.exe   302
/discord           https://discord.gg/YOUR_INVITE                           302
```
`src/pages/404.astro` with a search link and the main CTA. `public/robots.txt` pointing to `/sitemap-index.xml`.

## Step 12 — Quality gates
```json
// package.json (scripts)
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "format": "prettier --write .",
    "test:e2e": "playwright test",
    "deploy": "npm run build && wrangler deploy"
  }
}
```
- `astro check` type-checks `.astro` files.
- Playwright smoke + axe accessibility tests: [[Web Accessibility WCAG 2.2 AA]].
- Lighthouse on mobile for `/`, `/download`, a blog post, a docs page: [[Web Performance and Core Web Vitals]].

## Step 13 — Deploy to Cloudflare
```jsonc
// wrangler.jsonc
{
  "name": "audiotray-site",
  "compatibility_date": "2026-11-01",
  "assets": { "directory": "./dist", "not_found_handling": "404-page" }
}
```
```bash
npx wrangler login        # opens the browser; you sign in yourself
npm run deploy
```
Or connect the GitHub repo in the Cloudflare dashboard (Workers & Pages → Create → Import a repository) for automatic deploys and preview URLs per branch. Netlify works the same way with `netlify.toml` ([[Hosting and Deploying Websites]]).

CI alternative (deploy on push to `main`):
```yaml
# .github/workflows/deploy.yml
name: Deploy
on: { push: { branches: [main] } }
permissions: { contents: read }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run build
      - run: npx wrangler deploy
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```
Create a scoped API token (Workers edit only) and store it as a GitHub secret. Pin actions to SHAs once it works ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

## Step 14 — Domain and HTTPS
1. Buy the domain (Cloudflare Registrar sells at cost); turn on registrar lock + 2FA + auto-renew.
2. In the Worker's settings → Domains & Routes → add `example.com` and `www.example.com` as custom domains. Certificates issue automatically.
3. Add a redirect rule `www.example.com/*` → `https://example.com/$1` (301).
4. SSL/TLS: "Always use HTTPS" on; minimum TLS 1.2.
5. If you send email from the domain, add SPF, DKIM and DMARC records.
6. Docs at `/docs` need nothing extra; if you prefer `docs.example.com`, deploy Starlight as a separate project.

## Step 15 — Get found
- Google Search Console: verify via DNS TXT, submit `https://example.com/sitemap-index.xml`, request indexing for `/`, `/download`, the docs start page.
- Bing Webmaster Tools: import from Search Console.
- Test the OG card by pasting the URL in a private Discord channel.
- Add the site link to your GitHub README, Steam page, Discord server, store listings.

## Step 16 — When the site needs accounts
Keep this Astro site as `example.com`. Build `app.example.com` with Next.js 16 (or SvelteKit) using [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]], [[Data Fetching and State on the Web]] and [[Forms and Validation with React Hook Form and Zod]]; host it on Vercel Pro, Netlify or Cloudflare. Marketing pages stay fast and independent.

## Launch checklist
- [ ] All pages render; no broken links (`npx linkinator dist` or similar)
- [ ] Title, description, canonical, OG image on every page; JSON-LD valid
- [ ] Mobile: CTA above the fold; nav works with keyboard and touch
- [ ] Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95; axe tests pass
- [ ] Download link works; hashes match; installer signed
- [ ] Privacy/terms/refunds live and linked in the footer
- [ ] Analytics receiving events; your own visits excluded
- [ ] Headers present (Mozilla Observatory); CSP enforced or report-only with no violations
- [ ] HTTPS forced; `www` redirect; HSTS
- [ ] 404 page returns 404
- [ ] Sitemap submitted; robots allows crawling
- [ ] Registrar lock, 2FA everywhere (registrar, host, GitHub, email)
- [ ] Uptime monitor on `/` and `/download/latest` ([[Observability Logs Metrics Traces and Uptime]])
- [ ] Backup: repo on GitHub; content is Markdown in the repo

## Quick reference
| Task | Command / place |
|---|---|
| Dev server | `npm run dev` → http://localhost:4321 |
| Build + type-check | `npm run build` |
| Preview build | `npm run preview` |
| Deploy | `npm run deploy` |
| Add integration | `npx astro add <name>` |
| Upgrade Astro | `npx @astrojs/upgrade` |

## Running these steps on Astro 7 (2026-11-28)
The steps above work on Astro 6.4. For a new site on **Astro 7**, change these things and nothing else:

| Step | Astro 6 text above | On Astro 7 |
|---|---|---|
| 1 Scaffold | "Node 22+", `npm` | Use Node 24 LTS (`.node-version`), and pnpm 12 if you prefer it: `pnpm create astro@latest`; add `allowBuilds` for `esbuild`, `sharp`, `@tailwindcss/oxide` in `pnpm-workspace.yaml` |
| 1 Scaffold | `prettier` + plugins | Or Biome 2.6 (`"preset": "recommended"`); keep `prettier-plugin-astro` only if Biome's Astro support doesn't cover your files — **unverified** current Biome `.astro` coverage |
| 2 Config | `defineCollection, z` from `astro:content` | Import `z` from `astro/zod` (Zod 4) |
| 2 Config | Markdown with no plugins | Works as-is under Sätteri; if you add remark/rehype plugins you also need `@astrojs/markdown-remark` + `markdown.processor: unified()` ([[Static Sites, Docs and Blogs]]) |
| 3 Tokens | Astro 6 Fonts API | Same API in v7 (check docs) |
| 4 Layout | Inline elements in templates | `compressHTML` now `'jsx'`: check spacing in nav links and microcopy (`v1.4.2 · Signed`) |
| 11 Headers | "Astro 6's CSP API" | Same `security.csp`; `frame-ancestors` still needs the `_headers` file |
| 12 Quality gates | `astro check` | Same; the Rust compiler now fails the build on unclosed tags — good |
| 13 Deploy | Node 22 in CI | `node-version-file: .node-version` |
| Dev loop | `npm run dev` | `astro dev` can run in the background for AI agents: `astro dev status`, `astro dev logs`, `astro dev stop` |
| Upgrading later | — | `npx @astrojs/upgrade` |

## Handing this build to an AI agent
A brief that gets a good first result (see [[AI Task Brief and Acceptance Criteria Templates]] and [[Agentic Coding Workflow - Plan, Build, Verify]]):
```markdown
# Task: build the marketing site for <APP_NAME>
Stack: Astro 7, Tailwind v4.3, TypeScript strict, pnpm 12, static output, Cloudflare Workers static assets.
Follow: Notes/Web Development/Build a Website Start to Finish.md (steps 0–15) and its "Running these steps on Astro 7" table.
Pages: /, /pricing, /download, /blog, /docs (Starlight), /changelog, /privacy, /terms, /refunds, /404.
Copy: use docs/COPY.md verbatim; do not invent testimonials, numbers or features.
Constraints: no client framework unless needed (islands only); no third-party scripts except Umami and the checkout overlay; no secrets in the repo.
Acceptance:
- pnpm build passes with no warnings from astro check
- Lighthouse mobile ≥ 90 performance, ≥ 95 accessibility on /, /pricing, /download
- axe Playwright test passes on every page
- every page has unique title/description/canonical/OG image
- /download/latest redirects to the current installer; SHA-256 shown matches the file
Stop and ask before: buying anything, creating accounts, changing DNS.
```

## Time budget (first site, realistic)
| Steps | Time | Notes |
|---|---|---|
| 0 Plan + copy | 2–4 h | The most valuable hours; write the hero and FAQ first |
| 1–4 Scaffold, config, tokens, layout | 2–3 h | Faster from [[Template - Astro Marketing Site]] |
| 5–6 Landing + download | 4–6 h | Mostly media: screenshots, the 10 s demo video |
| 7–8 Blog + docs | 3–5 h | 2 posts + 6 docs pages |
| 9 Legal pages | 1–2 h | Adapt templates; get advice for anything unusual |
| 10–13 Analytics, headers, quality gates, deploy | 2–3 h | |
| 14–15 Domain + search | 1 h + waiting | DNS propagation, Search Console verification |
| **Total** | **~2–3 focused days** | |

## Release-day routine (every app update)
1. CI builds and signs the installer; uploads to R2 under `/<version>/` ([[Template - GitHub Actions Release Pipeline for a Windows App]]).
2. Add `src/content/releases/<version>.md` with highlights.
3. Update `_redirects` (`/download/latest`), the update manifest JSON, version and size on `/download`, and `softwareVersion` in JSON-LD — ideally all from one `src/data/release.json` imported everywhere.
4. Open a PR → preview deploy → check `/download` and the hash → merge.
5. Post the changelog link to Discord/Reddit with UTM tags; run IndexNow ([[SEO and Metadata]]).

## Worked example
**Goal:** run this whole walkthrough for **SkyHop**, an example Godot platformer sold on Steam and itch.io with a free demo, on Astro 7, highlighting where a game site differs from a utility site.

Not run — check before use.

**Step 0 — plan.** Goal: "Visitors wishlist SkyHop on Steam; 10% download the free demo." Extra pages: `/press` (press kit: fact sheet, logos, trailer, screenshots), `/levels` (community Level Lab, see [[PWAs and Installable Web Apps]]), `/devlog`.

**Step 1 — scaffold on Astro 7.**
```bash
pnpm create astro@latest skyhop-site -- --template minimal --typescript strict --git --install
cd skyhop-site
echo 24 > .node-version
pnpm astro add tailwind sitemap mdx starlight
pnpm add @astrojs/rss
```

**Step 2 — single source of release data.**
```json
// src/data/release.json
{ "version": "0.9.2", "date": "2026-11-28", "sizeMb": 310,
  "x64": { "url": "https://dl.skyhop.example/0.9.2/SkyHopDemo-x64.zip", "sha256": "REPLACE_WITH_REAL_HASH" } }
```
```astro
---
// used by index, download, press kit, JSON-LD and the demo's update check
import release from "../data/release.json";
---
<p class="text-sm">Free demo · Windows 10/11 · {release.sizeMb} MB · v{release.version} · No account needed</p>
```
```ts
// src/pages/api/latest.json.ts — prerendered at build, so it is a static file
import release from "../../data/release.json";
export const prerender = true;
export const GET = () => Response.json({ version: release.version, url: release.x64.url, sha256: release.x64.sha256 });
```

**Step 3 — tokens.** Take the palette from the game's art (sky blue, sunset orange, a dark outline colour) and check text contrast on it; light mode default. Token setup: [[Tailwind CSS v4 and Component Libraries]].

**Step 4–5 — landing page** led by the trailer and the Steam wishlist widget (the "Game" row of the decision guide in [[Landing Pages That Sell an App]]), then 3–4 feature GIFs, the Discord link and a demo download.

**Step 6 — download page** adds: system requirements, controller and Steam Deck notes, the hash, and "Official downloads are only here, on Steam and on itch.io". Store links go to the official listings only.

**Step 7–8 — devlog and docs.** First posts: "How the double jump got its feel", "Inside the level editor", "Demo roadmap". Docs: Controls, Level editor, Sharing levels, Troubleshooting (controllers, Steam Deck, crashes).

**Step 9 — legal.** Privacy page states the site collects no personal data beyond cookieless stats (sales happen on Steam and itch.io); the game's own privacy section is separate and says crash reports are opt-in.

**Step 10 — analytics.** Umami with a `wishlist_click` event on every Steam link and UTM tags per channel ([[Web Analytics, Privacy and Cookie Consent]]).

**Step 11 — headers.** CSP that allows the Steam widget iframe (`frame-src https://store.steampowered.com`) and the trailer host, nothing else third-party; HSTS once stable; `security.txt` ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

**Step 12–15 — gates, deploy, domain, search** exactly as above, with `VideoGame` JSON-LD instead of `SoftwareApplication` ([[SEO and Metadata]]).

**Step 16 — accounts only when level uploads ship.** Player accounts and uploads become `levels.skyhop.example` on Next.js 16 with Better Auth ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]); the marketing site stays static.

## Pitfalls
- **Hard-coding the version and hash in several pages** — they drift apart on release day. Import one `release.json` everywhere.
- **Following the Astro 6 steps literally on Astro 7** without checking Markdown plugins and inline spacing — see the Astro 7 table above.
- **Starting with a heavy template** full of animation libraries — begin minimal and add.
- **Writing copy last** — write the hero, features and FAQ first; design around the words.
- **Installers in `public/`** — bloats deploys and bandwidth; use R2/Releases.
- **Forgetting `site` in `astro.config.mjs`** — canonical URLs, sitemap and RSS break.
- **Launching on a `*.workers.dev`/`*.netlify.app` URL** and switching later — you lose early links and SEO. Use the real domain from day one.
- **No preview checks** — always open the preview URL on a real phone before merging.

## FAQ
**How long does the whole walkthrough take?** About two to three focused days for a first site, less from the Build Kit template. The copy and media take longer than the code.

**Can I skip the blog and docs at launch?** You can skip the blog; do not skip a minimal docs page set (install, first success, top question, troubleshooting) — it cuts support email from day one.

**Do I need a company to launch the site?** No; a sole trader can sell. Show a trading name and contact email, and check what your merchant of record requires and your own country's tax rules (for the UK, see [[UK Tax and Business Basics for Selling Software]]).

**Cloudflare Git integration or GitHub Actions?** Dashboard Git integration is fastest to set up; Actions when you want tests, Lighthouse and link checks to gate deploys.

**Where do screenshots come from?** Real app captures at 1× and 2×, same window size and theme, with demo data. Re-shoot on major UI changes; date them in docs.

**Should docs be at `/docs` or `docs.example.com`?** `/docs` in the same Astro project unless you have a reason to separate them.

**What if the domain I want is taken?** Prefer a clear `getappname.com` or `appname.app` over a hyphenated or obscure TLD; check trademark conflicts first.

**What is the first thing to check after launch?** That `/download/latest` works and the hash matches, then Search Console coverage and the analytics events firing.

## What great looks like (definition of done for the whole site)
Tick every line before announcing the launch. Each links to the note that explains how.
- [ ] **Content**: every page has a purpose, a unique title/description, real copy (no lorem ipsum, invented testimonials or placeholder prices) and a clear next action ([[Landing Pages That Sell an App]]).
- [ ] **Design**: one token set, both themes checked, consistent spacing and type scale, real product imagery ([[Tailwind CSS v4 and Component Libraries]]).
- [ ] **Performance**: mobile LCP ≤ 2.0 s and CLS ≤ 0.05 in lab, JS budget met, hero eager/high priority ([[Web Performance and Core Web Vitals]]).
- [ ] **Accessibility**: axe passes on every page and key states, keyboard pass done, statement published ([[Web Accessibility WCAG 2.2 AA]]).
- [ ] **SEO**: sitemap, robots, canonical, OG cards tested in Discord/Slack, JSON-LD validated, Search Console + Bing verified ([[SEO and Metadata]]).
- [ ] **Security**: headers A+, CSP enforced, no secrets in the bundle, downloads hashed and signed, accounts at registrar/host/GitHub on hardware-key 2FA ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).
- [ ] **Privacy and legal**: privacy notice matches the tools actually loaded; terms, refunds and company/contact details present ([[Web Analytics, Privacy and Cookie Consent]]).
- [ ] **Operations**: preview deploys, one-click rollback practised, uptime monitor, error tracking for any server code ([[Hosting and Deploying Websites]]).
- [ ] **Release routine** documented and driven from one `release.json`.

## Cross-browser and device QA matrix
| Check | Devices / browsers | What to look for |
|---|---|---|
| Layout and reflow | iPhone Safari (small and large), Android Chrome (mid-range), desktop Chrome, Firefox, Safari, Edge | No horizontal scroll, CTA in first screen, sticky elements not covering focus |
| Themes | Light, dark, Windows contrast theme | Contrast, invisible borders, logo variants |
| Input | Keyboard only, touch, trackpad, screen reader (NVDA or VoiceOver) | Focus order, menus, dialogs, forms |
| Network | Slow 4G, offline (for PWAs), ad blocker on | Page still works with analytics/checkout scripts blocked (fallback text and links) |
| Zoom/text | 200% zoom, OS large text, 320 px wide | Nothing clipped or overlapping |
| Sharing | Paste URLs into Discord, Slack, X, LinkedIn, iMessage | Correct OG title, description and image |
| Downloads | Edge and Chrome on Windows, Safari on macOS | File names, SmartScreen/Gatekeeper messages, hash matches |

## Building a web app instead: the condensed track
When the product itself is a web app (SaaS, dashboard, tool), keep the marketing site above and build the app as a second project. The order that avoids rework:

| Step | Do | Deep note |
|---|---|---|
| A1 Plan | Users, roles, the 3 core jobs, data model sketch, what is free vs paid | [[Choosing a Web Stack in 2026]] |
| A2 Scaffold | `npx create-next-app@latest app --yes` or `npx sv create app` (SvelteKit 3); TypeScript strict; Tailwind v4; shadcn (React) | [[TypeScript and React Patterns for Websites]] |
| A3 Env + config | Zod-validated env module; `.env.example`; per-environment secrets in the host | [[Hosting and Deploying Websites]] |
| A4 Database | Postgres + Drizzle/Prisma; migrations in CI; seed script; `organization` + `membership` tables from day one if teams are likely | [[Data Fetching and State on the Web]] |
| A5 Auth | Better Auth (or Clerk); sign-in page, account security page, `requireUser()` and authorisation helpers | [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| A6 App shell | Sidebar + header layout, empty states, loading skeletons, error boundaries, toasts | [[Tailwind CSS v4 and Component Libraries]] |
| A7 Core features | Server-rendered reads, Server Actions / form actions with one `authedAction` wrapper, URL state for filters | [[Forms and Validation with React Hook Form and Zod]] |
| A8 Payments | Hosted checkout + verified, idempotent webhooks; entitlements table; customer portal link | [[Payments Backend Deep Dive - Stripe Paddle and Polar]] |
| A9 Email | Transactional sender with SPF/DKIM/DMARC; templates for verify, reset, receipts, security alerts | — |
| A10 Quality | Vitest for logic, Playwright for sign-up → core job → upgrade, axe on key pages | [[End-to-End Web Testing with Playwright]] |
| A11 Observability | Error tracking (Sentry or similar) with release tags, structured logs, uptime check on `/api/health` | [[Observability Logs Metrics Traces and Uptime]] |
| A12 Security pass | Headers, CSP, rate limits, IDOR tests, dependency audit | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| A13 Deploy | Preview per PR with a preview database; production with migrations first | [[Hosting and Deploying Websites]] |
| A14 Launch | Onboarding checklist in-app, docs, status page, support inbox | [[Release Readiness Checklist - Any App]] |

A health endpoint worth having from day one:
```ts
// app/api/health/route.ts — Not run — check before use.
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET() {
  const started = Date.now();
  try {
    await db.execute("select 1");
    return Response.json({ ok: true, db: "up", ms: Date.now() - started, version: process.env.APP_VERSION ?? "dev" });
  } catch {
    return Response.json({ ok: false, db: "down" }, { status: 503 });
  }
}
```
Keep it free of secrets and internal details; the uptime monitor only needs the status code.

## Second worked example: a small team SaaS on SvelteKit 3
**Goal:** an example "retro board" app for small teams (create a board, add cards in columns, vote, export) with a free plan (3 boards) and a paid plan, built on **SvelteKit 3** to show the app track with a non-React stack. Marketing site: Astro, as in the main walkthrough.

Not run — check before use.

**A1 — plan.** Roles: owner, member. Core jobs: run a retro in under 30 minutes, vote, export actions. Data: `organization`, `membership`, `board`, `column`, `card`, `vote`, `subscription`.

**A2 — scaffold.**
```bash
npx sv create retro-app          # SvelteKit 3 template, TypeScript, Tailwind, Playwright, Vitest add-ons
cd retro-app && echo 24 > .node-version
npx sv add drizzle better-auth   # community/official add-ons where available — check `npx sv add --help`
```
Config lives in `vite.config.ts` inside `sveltekit({ adapter: ... })` — there is no `svelte.config.js` in SvelteKit 3.

**A4–A5 — data and auth.** Drizzle schema with `orgId` on every tenant table; Better Auth in `hooks.server.ts` putting `user` on `locals` ([[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]). A `requireMember(locals, orgId)` helper is called in every `load` and form action.

**A7 — real-time-ish board.** Cards are added with form actions (`use:enhance` for no-reload updates); other participants see changes through a 3-second poll of a tiny JSON endpoint while the board tab is visible, upgraded later to SSE if needed ([[Data Fetching and State on the Web]]). Voting is idempotent per user per card (unique index).

**A8 — plans.** Free plan limit (3 boards) enforced in the create-board action, not the UI. Paddle or Polar checkout for the paid plan; the webhook updates `subscription`; a nightly job reconciles with the provider's API.

**A10 — tests.** Playwright: sign up → create board → add card → vote → export; second browser context as another user confirms they cannot open the board without membership (returns 404).

**A13 — deploy.** `@sveltejs/adapter-node` in Docker on a small VPS with Caddy, or `@sveltejs/adapter-cloudflare` with D1/Hyperdrive — remember SvelteKit 3 reads Cloudflare `env`/`ctx` from `cloudflare:workers` and needs Wrangler ^4.67 ([[Hosting and Deploying Websites]]).

**A14 — launch.** In-app empty state "Create your first board" with a sample board, a 5-page docs set, status page, and the marketing site's pricing table pointing at the app's sign-up.

## The first 30 days after launch
| When | Do |
|---|---|
| Day 1 | Watch errors, uptime, sign-ups/downloads hourly; fix anything blocking the main action first |
| Week 1 | Read every support email and failed docs search; add FAQ entries; fix the top two friction points |
| Week 2 | Search Console: indexing errors, first queries; request indexing for key pages |
| Week 3 | Field Core Web Vitals; compare conversion by traffic source; drop channels that send no conversions |
| Week 4 | Write the first "what we learned / what's next" devlog post; plan the next release |

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Starting from a heavy "SaaS template" with five libraries per concern | Start minimal; add per need |
| Building the app inside the marketing site (or the reverse) | Separate projects; shared tokens |
| Writing code before copy | Copy first; design around words |
| Skipping the 404 page, favicon set, OG images and `site` config | They are part of "done" |
| Pinning versions from old tutorials (Astro 4, Next 14, SvelteKit 2 config) | Current majors: Astro 7, Next.js 16, SvelteKit 3 |
| No preview deploy review on a real phone | Always open the preview on a phone before merging |
| Launching on a temporary `*.pages.dev`/`*.vercel.app` URL | Real domain from day one |
| Treating Lighthouse 100 as "done" | Run the whole definition-of-done list |

## More FAQ
**Should an AI agent build the whole site in one go?** Better in passes with checks between: (1) plan and copy, (2) scaffold + tokens + layout, (3) pages, (4) quality gates, (5) deploy. Each pass ends with build, lint and tests green ([[Agentic Coding Workflow - Plan, Build, Verify]]).

**How do I keep the marketing site and the app consistent?** Shared token CSS and logo assets in a small package or copied once with a version comment; the same font; matching buttons. The components can differ.

**When should a status page exist?** As soon as paying users depend on the app. A hosted status page (or a static page updated from the uptime monitor) linked in the footer and in error states.

**What should the 404 page contain?** A plain sentence, a search box (or links to Docs, Pricing, Download), and a link home — and it must return HTTP 404.

## Unverified / changes fast
- Biome 2.6 support for `.astro` files: **unverified**.
- `astro dev` background commands (`status`, `logs`, `stop`) exact names: from Astro 7 release coverage 2026-11-28; check `astro dev --help`.
- Time budget: estimate.
- Starlight inside an existing Astro site with docs under `/docs` (directory naming and `docsLoader` setup): **unverified** — follow the current Starlight "manual setup" guide.
- Umami script/collector hostnames for CSP: **unverified**.
- Cloudflare dashboard menu names change often.
- Domain prices: **unverified** for 2026.
- `npx sv add drizzle better-auth` add-on names for SvelteKit 3: **unverified** — check `npx sv add --help`.
- QA matrix device list is a recommendation, not a standard.

## Real-world references
- [[Template - Astro Marketing Site]] — the Build Kit file-by-file version of this walkthrough for Astro 7.
- [[Release Readiness Checklist - Any App]] and [[Definition of Done Checklists per App Type]] — launch gates.
- [[AI Task Brief and Acceptance Criteria Templates]] — the brief format used above.
- [[Reference Repos - Websites and Web Apps]] — real Astro sites to compare structure with.
- [[Indie Desktop App Case Studies]] — how other indie Windows apps run their sites.
- Astro docs: https://docs.astro.build — install, integrations, deploy guides.
- Starlight manual setup: https://starlight.astro.build/manual-setup/ — adding docs to an existing Astro site.
- Cloudflare Workers static assets: https://developers.cloudflare.com/workers/static-assets/ — deploy target used here.
- [[End-to-End Web Testing with Playwright]] — the test suite behind steps 12 and A10.
- [[Sleek Landing Page and Marketing Site References]] and [[Sleek SaaS and Web App UI References]] — visual targets for the marketing site and the app.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — Astro 7 changes used in the delta table (checked 2026-11-28)
- https://astro.build/blog/astro-7/ — `astro dev` agent/background commands (checked 2026-11-28 via search)
- https://docs.astro.build — Astro 6 setup, content collections, integrations (checked 2026-11)
- https://starlight.astro.build/manual-setup/ — adding Starlight to an existing project (checked 2026-11)
- https://developers.cloudflare.com/workers/static-assets/ — static assets, custom domains (checked 2026-11)
- https://developers.cloudflare.com/workers/ci-cd/ — GitHub deploys (checked 2026-11)
- https://umami.is/docs — tracker script and events (checked 2026-11)
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — SvelteKit 3 config in `vite.config`, adapter requirements (checked 2026-12-01)
- https://github.com/withastro/astro/releases — astro 7.4.13 latest (2026-11-18) (checked 2026-12-01)

## Related
- [[Web Development MOC]] · [[Choosing a Web Stack in 2026]] · [[Landing Pages That Sell an App]] · [[Static Sites, Docs and Blogs]]
- [[Hosting and Deploying Websites]] · [[SEO and Metadata]] · [[Web Analytics, Privacy and Cookie Consent]] · [[Launch Plan Template]]
