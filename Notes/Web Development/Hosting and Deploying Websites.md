---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, hosting, deploy, vercel, netlify, cloudflare, github-pages, dns]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Where to host a website in late 2026 and what it costs: Cloudflare Workers/Pages, Netlify (credit plans), Vercel (Hobby is non-commercial), GitHub Pages, Fly.io/Render/VPS, plus domains, DNS, HTTPS, preview deploys and config files."
use-when: ["deploying a static site, Astro site or Next.js app", "choosing a free host for a landing page that sells an app", "connecting a custom domain with HTTPS", "setting up CI deploys from GitHub", "checking free-tier limits before launch"]
stack: [cloudflare, netlify, vercel, github-pages, fly-io, github-actions, dns]
level: beginner
verified: 2026-11-28
---

# Hosting and Deploying Websites

> [!summary] TL;DR
> - **Static site that sells your app** (Astro/HTML): **Cloudflare** (Workers static assets: unlimited free static requests, 20,000 files, 25 MiB each) is the best free default. **Netlify Free** (300 credits/month) is the easiest.
> - **Next.js app with server features:** **Vercel Pro** ($20/month credit) is the smoothest. **Vercel Hobby is personal, non-commercial only**, so not for a site that sells something. Alternatives: Netlify, Cloudflare via OpenNext, or a container on Fly.io/Render/VPS.
> - **GitHub Pages** is free and fine for docs and portfolios; its terms bar sites mainly for commercial transactions or SaaS.
> - Buy the domain at an at-cost registrar (Cloudflare Registrar or similar), turn on **HTTPS-only + HSTS**, and get **preview deploys** for every pull request.
> - Free tiers change often. Re-check limits before launch day.

## Use this note when
- You have a working site locally and need it live on `yourapp.com`.
- You are comparing free tiers for a landing page, blog, docs or SaaS.
- A deploy fails or you need a config file for a host.

Read instead: [[Deploying Backends Docker PaaS and VPS]] for APIs, databases and Docker, [[File Storage and CDNs]] for hosting large downloads (installers, game builds) on R2/S3, [[Build a Website Start to Finish]] for the whole walkthrough.

## Host comparison (checked 2026-11)

| Host | Free tier | Paid entry | Commercial use on free? | Best for |
|---|---|---|---|---|
| **Cloudflare Workers (static assets) / Pages** | Static asset requests free and unlimited; Workers 100,000 requests/day, 10 ms CPU/request; 20,000 files/version, 25 MiB/file | Workers Paid about $5/month (**unverified** current price) | Yes | Static and Astro sites, edge functions, cheapest at scale |
| **Netlify** | Free: 300 credits/month; projects pause when credits run out | Personal $9/month (1,000 credits), Pro $20/month (3,000 credits since 2026-07, unlimited seats) | Yes | Easiest static + forms + functions; great for Astro |
| **Vercel** | Hobby: free, **personal non-commercial**; about 100 GB fast data transfer, 1M edge requests, 5,000 image transformations, 4 h Active CPU/month | Pro $20/month credit then usage (10M requests, 1 TB transfer included) | **No** | Next.js with every feature working on day one |
| **GitHub Pages** | Free; 1 GB site, about 100 GB/month soft bandwidth, about 10 builds/hour (**unverified** current numbers) | — | Not for commerce/SaaS per GitHub terms | Docs, portfolio, open-source project page |
| **Fly.io** | No free allowance for new orgs (**unverified**); pay as you go | ~$2–5/month small machine | Yes | Full Next.js/SvelteKit/Node server in a container near users |
| **Render / Railway** | Limited free (Render static sites free; services sleep) | ~$5–7/month | Yes | Simple Node servers + Postgres |
| **VPS + Caddy** (Hetzner etc.) | — | ~$5–7 / €4–6 a month | Yes | Many small sites and APIs on one box; full control |

Notes:
- Cloudflare now steers new projects to **Workers with static assets** rather than Pages; Pages still works. Pages Functions share the 100,000/day Workers quota.
- On Cloudflare free, a route using `run_worker_first` returns **429** after the daily quota instead of falling back to static files.
- Netlify "credits" pay for bandwidth, builds, function calls and form submissions together; read the credit rates table.

## Decision guide

| Your site | Host |
|---|---|
| Landing page + blog for your paid app (Astro static) | Cloudflare or Netlify |
| Open-source docs / portfolio | GitHub Pages, Cloudflare or Netlify |
| Next.js SaaS, small team, want zero ops | Vercel Pro |
| Next.js SaaS, cost-sensitive | Cloudflare (OpenNext adapter) or Netlify, or Docker on Fly.io/VPS |
| SvelteKit / Nuxt / Astro SSR | Cloudflare, Netlify or Vercel (all have adapters) |
| Large downloads (installers, game builds) | Cloudflare R2 behind a custom domain — no egress fees (see [[File Storage and CDNs]]) |
| Needs long-running jobs, WebSockets, a database next to it | Fly.io / Render / VPS (see [[Deploying Backends Docker PaaS and VPS]]) |

## Config files

Not run — check before use.

### Cloudflare Workers with static assets (Astro static build in `dist/`)
```jsonc
// wrangler.jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "example-site",
  "compatibility_date": "2026-11-01",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page",      // serve dist/404.html
    "html_handling": "auto-trailing-slash"
  }
}
```
```bash
npm run build && npx wrangler deploy
```
Security headers for static assets go in `dist/_headers` (copy from `public/_headers`):
```text
/*
  Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```
Redirects go in `public/_redirects`:
```text
/download   /downloads/Example-Setup-1.4.2.exe   302
/discord    https://discord.gg/YOUR_INVITE         302
/docs/*     https://docs.example.com/:splat        301
```

### Netlify
```toml
# netlify.toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "22"

[[redirects]]
  from = "/download"
  to = "/downloads/Example-Setup-1.4.2.exe"
  status = 302

[[headers]]
  for = "/*"
  [headers.values]
    Strict-Transport-Security = "max-age=63072000; includeSubDomains; preload"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"
```

### Vercel
Usually no config. For headers/redirects in a non-Next project:
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "redirects": [{ "source": "/download", "destination": "/downloads/latest.exe", "permanent": false }],
  "headers": [{ "source": "/(.*)", "headers": [{ "key": "X-Content-Type-Options", "value": "nosniff" }] }]
}
```
In Next.js, put headers in `next.config.ts` `headers()` (see [[Web Security - OWASP Top 10 2025, CSP and Headers]]).

### GitHub Pages via Actions (any static build)
```yaml
# .github/workflows/pages.yml
name: Deploy to GitHub Pages
on:
  push: { branches: [main] }
  workflow_dispatch:
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with: { path: dist }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: "${{ steps.deployment.outputs.page_url }}" }
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```
Astro on a project page (`user.github.io/repo`) needs `site` and `base: "/repo"` in `astro.config.mjs`. Action major versions change; check the marketplace pages.

### Dockerfile for a self-hosted Next.js 16 app
```dockerfile
# next.config.ts must set: output: "standalone"
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

## Domains, DNS and HTTPS
1. **Buy the domain** at an at-cost or low-markup registrar (Cloudflare Registrar, Porkbun, Namecheap). `.com` is about $10–11/year at cost (**unverified** 2026 price). Avoid first-year teaser pricing with high renewals.
2. **Turn on registrar lock and 2FA** on the registrar account. Losing the domain = losing the business.
3. **DNS records**:
   | Record | Name | Value | For |
   |---|---|---|---|
   | `CNAME` (or flattened at apex) | `@` / `www` | host's target | The site |
   | `CNAME` | `docs` | docs host | Docs subdomain |
   | `MX` | `@` | email provider | Receiving email |
   | `TXT` | `@` | `v=spf1 include:... -all` | Email SPF |
   | `TXT` | `resend._domainkey` etc. | DKIM key | Sending email |
   | `TXT` | `_dmarc` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@example.com` | DMARC |
   | `CAA` | `@` | `0 issue "letsencrypt.org"` | Limit who can issue certs (add your host's CA) |
4. **HTTPS**: every host above issues certificates automatically. Force HTTPS redirects and add **HSTS**; submit to the preload list only when every subdomain is HTTPS.
5. **Pick one canonical host** (`example.com` or `www.example.com`) and 301 the other.

## Deploy workflow
- **Git push → preview URL per branch/PR** (all of Cloudflare, Netlify, Vercel). Review on the preview, merge to `main` → production.
- Keep **environment variables** per environment in the host dashboard; never in the repo. Prefix rules: only `PUBLIC_`/`NEXT_PUBLIC_`/`VITE_` vars reach the browser — never put secrets there.
- **Rollbacks**: every host keeps old deploys; know where the "promote previous deploy" button is before launch.
- Block search engines on previews (`X-Robots-Tag: noindex` on preview domains — most hosts do this by default).

## Launch checklist
- [ ] Custom domain on, HTTPS forced, HSTS header
- [ ] `www` ↔ apex redirect decided
- [ ] 404 page works; old URLs redirected
- [ ] Security headers present (check securityheaders.com or Mozilla Observatory)
- [ ] Long cache headers on hashed assets; short on HTML
- [ ] Env vars set for production; none secret with a public prefix
- [ ] Analytics and uptime monitor on (see [[Web Analytics, Privacy and Cookie Consent]], [[Observability Logs Metrics Traces and Uptime]])
- [ ] Registrar lock + 2FA; domain auto-renew on
- [ ] Email SPF/DKIM/DMARC set if you send mail from the domain
- [ ] Commercial-use terms of the free tier checked

## Quick reference
| Command | Does |
|---|---|
| `npx wrangler deploy` | Deploy to Cloudflare Workers |
| `npx wrangler pages deploy dist` | Deploy to Cloudflare Pages |
| `npx netlify deploy --prod --dir dist` | Deploy to Netlify |
| `npx vercel --prod` | Deploy to Vercel |
| `dig example.com +short` / `nslookup example.com` | Check DNS |
| `curl -I https://example.com` | See response headers |

## Node version for builds (2026-11)
- The configs above pin **Node 22**, which still works but is in **maintenance** LTS (security fixes until about 2027-04). For new projects pin **Node 24** ("Krypton", LTS) or **Node 26** ("Lithium", first released 2026-05-05 and listed as **LTS** on nodejs.org, checked 2026-12-01). Node 27 is in a new "Alpha" phase (released 2026-10-29): from v27 Node moves to one major a year, and it is not for production.
- Set it the same way everywhere: `"engines": { "node": ">=24" }` in `package.json`, a `.nvmrc` / `.node-version` file with `24`, `NODE_VERSION = "24"` in `netlify.toml`, and `node-version: 24` in Actions. Cloudflare's build image reads `.node-version`.
- Astro 7 and Next.js 16 both require a modern Node (Astro 6 needed 22.12+; Astro 7's minimum is not stated in its upgrade guide — **unverified**).

## Astro 7 on each host
- **Static output** (`output: "static"`, no adapter) deploys anywhere: upload `dist/`.
- **On-demand pages** need an adapter: `npx astro add cloudflare`, `npx astro add netlify`, `npx astro add vercel` or `npx astro add node`. Netlify announced day-one Astro 7 support on 2026-06-22.
- **Route caching** (stable in Astro 7) ships CDN cache providers for Netlify, Vercel and Cloudflare, so on-demand pages can be cached at the edge — see [[Data Fetching and State on the Web]].
- Upgrade with `npx @astrojs/upgrade` so the adapter major matches Astro's.

## Deploying from GitHub Actions to Cloudflare
Use Actions (rather than the dashboard's Git integration) when you want tests, link checks or Lighthouse to gate a deploy.

Not run — check before use.
```yaml
# .github/workflows/deploy.yml
name: Deploy site
on:
  push: { branches: [main] }
  pull_request:
permissions: { contents: read, deployments: write, pull-requests: write }
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v7
        with: { node-version-file: .node-version, cache: pnpm }
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      - run: pnpm test --if-present
      - name: Deploy (production on main, preview version on PRs)
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: ${{ github.event_name == 'push' && 'deploy' || 'versions upload' }}
```
- Create the API token with only **"Workers Scripts: Edit"** (plus R2 if you upload downloads) for the one account. Store it as a GitHub Actions secret, never in `wrangler.jsonc`.
- `wrangler versions upload` creates a preview version with its own URL without shifting production traffic (Workers "preview URLs" must be enabled in the Worker's settings) — **unverified** exact flag behaviour in the current Wrangler 4.x.
- With pnpm 12, add any package with a required build step (e.g. `esbuild`, `sharp`, `workerd`) to `allowBuilds` in `pnpm-workspace.yaml`, or CI installs will skip them and the build fails oddly.

## Big downloads on R2 (installers, portable zips)
```bash
# One-off bucket + upload. Not run — check before use.
npx wrangler r2 bucket create downloads
npx wrangler r2 object put downloads/clipkeep/1.6.0/ClipKeepSetup-x64.exe \
  --file ./artifacts/ClipKeepSetup-x64.exe \
  --content-type application/vnd.microsoft.portable-executable \
  --cache-control "public, max-age=31536000, immutable"
```
- Connect a **custom domain** (`dl.example.com`) to the bucket in the dashboard; the `r2.dev` URL is rate-limited and meant for testing.
- Use **versioned paths** (`/1.6.0/…`) with immutable caching, and point a short redirect (`/download/latest` → current version, 302) at them. Old links never break, and caches never serve a stale installer under a new name.
- R2 has no egress fees; you pay storage and operations (Class A writes, Class B reads), with a free monthly allowance — check current numbers on the R2 pricing page.
- Publish the SHA-256 of each file next to the link ([[Secure Auto-Update and Supply-Chain Safety]]).

## What a launch spike costs
Back-of-envelope for a Reddit/YouTube spike of **50,000 visitors in a day** on a 1.5 MB landing page:

| Item | Volume | Cloudflare static | Netlify Free | Vercel Pro |
|---|---|---|---|---|
| Page transfer | ~75 GB | Free (static assets) | Uses credits fast; may pause the project | Within 1 TB included |
| Requests (~40 per visit) | ~2M | Free (static) | Credits | Within 10M |
| 5,000 downloads × 80 MB | ~400 GB | Free egress from R2 | Do not host here | Do not host here |

The lesson: keep the page light ([[Web Performance and Core Web Vitals]]) and keep binaries on R2 or GitHub Releases. Figures are estimates — **unverified** against current price sheets.

## Monitoring after deploy
- An uptime check on `/` and on the download URL every 1–5 minutes (Better Stack, UptimeRobot, or a Cloudflare Worker cron hitting both).
- Alert on certificate expiry and DNS changes (registrar email alerts on).
- Watch 404s in the host's analytics after any URL change; add redirects for anything with traffic.
See [[Observability Logs Metrics Traces and Uptime]].

## Worked example
**Goal:** put the Astro 7 site for ClipKeep, an example Windows clipboard-history app, live on `clipkeep.example` (placeholder domain) with Cloudflare Workers static assets, downloads on R2, preview deploys per PR, and a five-minute-cached update manifest for the desktop app.

Not run — check before use.

**Step 1 — domain.** Buy the domain at Cloudflare Registrar (DNS is then already on Cloudflare). Enable registrar lock, 2FA with a hardware key or TOTP, and auto-renew.

**Step 2 — project files.**
```text
site/
  .node-version            → 24
  astro.config.mjs         → site: "https://clipkeep.example", output: "static"
  wrangler.jsonc           → assets.directory "./dist", not_found_handling "404-page"
  public/_headers          → security + cache headers (template above)
  public/_redirects        → /download/latest  https://dl.clipkeep.example/1.6.0/ClipKeepSetup-x64.exe  302
  public/api/latest.json   → { "version": "1.6.0", "url": "...", "sha256": "..." }
```
`public/api/latest.json` is a static file; add a short cache rule for it in `_headers`:
```text
/api/latest.json
  Cache-Control: public, max-age=300
  Access-Control-Allow-Origin: *
```

**Step 3 — first deploy by hand** to check the config: `pnpm build && npx wrangler deploy`. Open the `*.workers.dev` URL, check `/download/latest` redirects and `curl -I` shows the headers.

**Step 4 — custom domain.** In the Worker's settings add `clipkeep.example` and `www.clipkeep.example` as custom domains; add a redirect rule `www` → apex (301). HTTPS certificates are issued automatically.

**Step 5 — downloads.** Create the R2 bucket, connect `dl.clipkeep.example`, upload the installer with the immutable cache header, and test the download in Edge (SmartScreen behaviour depends on signing — [[Code Signing and SmartScreen]]).

**Step 6 — CI.** Add the Actions workflow above with the scoped API token. Every PR now gets a preview version; merging to `main` deploys production.

**Step 7 — release day routine.** Upload the new installer to `/1.7.0/`, update `_redirects` and `latest.json` in one commit, merge. The desktop app sees the new version within five minutes; old version links keep working.

**Step 8 — checks.** securityheaders.com grade A, Mozilla Observatory, PageSpeed Insights mobile, and an uptime monitor on `/` and `/download/latest`.

## Pitfalls
- **Pinning Node 22 forever** — it leaves maintenance LTS in 2027-04; bump to 24/26 with `.node-version`.
- **Overwriting an installer at the same URL** with `immutable` caching — some users keep getting the old file for a year. Version the path.
- **An over-scoped Cloudflare API token** (Global API Key) in CI — if the repo leaks, the whole account goes. Scope to one Worker/bucket.
- **Commercial site on Vercel Hobby.** Against the terms; upgrade to Pro or use another host.
- **Serving 200 MB installers from the site host.** Burns bandwidth credits. Use R2/S3 or GitHub Releases.
- **Free tier pausing your site** (Netlify credits, Vercel limits) on launch day when a Reddit post takes off. Know the limits, set alerts, keep a paid plan ready.
- **DNS proxied twice** (Cloudflare proxy in front of Netlify/Vercel) causing redirect loops or cert errors. Use DNS-only (grey cloud) for those hosts unless documented.
- **Trailing-slash mismatches** creating duplicate URLs. Pick one and configure the host.
- **Forgetting `base` on GitHub project pages** — all assets 404.

## FAQ
**Cloudflare or Netlify for my Astro landing page?** Cloudflare if you want the cheapest at scale and R2 next to it; Netlify if you want the easiest dashboard, forms and deploy previews with no config. Both are free to start and allow commercial use.

**Can I put my app-selling site on Vercel Hobby "just for launch"?** No. Hobby is non-commercial by its terms; a site that sells software is commercial. Use Pro or another host.

**Where should installers live?** Cloudflare R2 on a custom subdomain, or GitHub Releases for open-source apps. Never on the site host's bandwidth plan.

**Do I need a CDN in front of Netlify or Vercel?** No, they are CDNs already. Putting Cloudflare's proxy in front causes double caching and redirect loops; use DNS-only records.

**How do I roll back a bad deploy?** Every host keeps previous deploys: Cloudflare (`wrangler rollback` or the dashboard versions list), Netlify ("Publish deploy" on an older one), Vercel ("Promote to Production" / instant rollback). Practise once before launch.

**Apex or `www`?** Either; pick one canonical host and 301 the other. Apex is shorter for a product; `www` is easier with some DNS providers.

**What should my update-check endpoint be?** A static JSON file with a short cache (five minutes), served from the CDN. No server needed until you want staged rollouts.

**How long should HSTS be?** Start with `max-age=300` for a day while you confirm every subdomain is HTTPS, then raise to two years (`63072000`). Only add `preload` when you are sure.

## What great looks like
A deployment setup is production-grade when:
- [ ] **Every push builds the same way in CI as locally**: pinned Node (`.node-version`), lockfile install (`npm ci` / `pnpm install --frozen-lockfile`), no "works on my machine" env vars.
- [ ] **Every pull request gets a preview URL** that is `noindex`, uses non-production secrets and (for apps with data) a separate database or branch.
- [ ] **Production deploys are gated** by build, type-check, tests and at least one smoke check (home page 200, key route 200, health endpoint).
- [ ] **Rollback is one click or one command** and has been practised.
- [ ] **Secrets live only in the host's environment settings or a secret manager**, scoped per environment; the build fails fast if one is missing.
- [ ] **HTTPS everywhere, one canonical host, HSTS, security headers**, and long-lived caching on hashed assets.
- [ ] **Monitoring exists**: uptime checks, error tracking (Sentry or similar), and an alert channel someone reads.
- [ ] **Costs are bounded**: spend limits or alerts on usage-billed hosts, large files off the site host.
- [ ] **The domain is safe**: registrar lock, 2FA, auto-renew, DNSSEC where the registrar supports it.

## SvelteKit 3 adapters (since 2026-10)
| Host | Adapter | SvelteKit 3 notes (official migration guide) |
|---|---|---|
| Cloudflare Workers | `@sveltejs/adapter-cloudflare` | `env` and `ctx` come from `cloudflare:workers`; `cf` is on the `Request`; needs `wrangler` ^4.67.0 |
| Netlify | `@sveltejs/adapter-netlify` | Uses Netlify's Frameworks API; needs `netlify-cli` 17.31.0+; publish directory is an adapter option |
| Vercel | `@sveltejs/adapter-vercel` | The `edge` runtime is no longer supported; use Node functions |
| Node / Docker / VPS | `@sveltejs/adapter-node` | Bundles with Rolldown; serves only files recorded at build time; only GET/HEAD serve static assets |
| Static | `@sveltejs/adapter-static` | Everything prerendered; deploy the output folder anywhere |

Config moved from `svelte.config.js` (no longer supported) into the `sveltekit()` Vite plugin:
```js
// vite.config.js — SvelteKit 3. Not run — check before use.
import adapter from "@sveltejs/adapter-cloudflare";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],
});
```
Minimums: Node 22.17, TypeScript 6, Vite 8.0.12, Svelte 5.57.1. Migrate with `npx sv migrate sveltekit-3` after updating to the latest 2.x.

## Next.js on Cloudflare with OpenNext
Cloudflare runs full Next.js (App Router, Server Actions, ISR/Cache Components with a cache binding) through the `@opennextjs/cloudflare` adapter.

Not run — check before use.
```bash
npm i -D @opennextjs/cloudflare wrangler
```
```jsonc
// wrangler.jsonc
{
  "name": "example-app",
  "main": ".open-next/worker.js",
  "compatibility_date": "2026-11-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" }
}
```
```json
// package.json scripts
{ "preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview",
  "deploy": "opennextjs-cloudflare build && opennextjs-cloudflare deploy" }
```
- Configure the incremental cache (R2 or KV) in `open-next.config.ts` if you use ISR or `"use cache"`; without it, cached pages are rebuilt per isolate.
- The Workers paid plan's CPU and size limits matter for big apps; check the bundle stays under the Worker size limit.
- Image optimisation needs a loader (Cloudflare Images) or `unoptimized`.
- Exact config file names and cache options change between adapter releases — read the OpenNext Cloudflare docs before copying (**unverified** for the current version).

## A VPS done properly (Caddy + Docker Compose)
For several sites and a bot or API on one €5–10/month server. Caddy fetches and renews certificates automatically.

Not run — check before use.
```yaml
# compose.yaml
services:
  web:
    image: ghcr.io/example/app-web:${WEB_TAG:-latest}    # built in CI, pushed to a registry
    restart: unless-stopped
    env_file: ./web.env                                  # chmod 600, not in git
    expose: ["3000"]
    healthcheck: { test: ["CMD", "wget", "-qO-", "http://localhost:3000/api/health"], interval: 30s, retries: 3 }
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]           # udp for HTTP/3
    volumes: ["./Caddyfile:/etc/caddy/Caddyfile:ro", "caddy_data:/data", "caddy_config:/config", "./static-site:/srv/site:ro"]
volumes: { caddy_data: {}, caddy_config: {} }
```
```caddyfile
# Caddyfile
example.com {
  root * /srv/site
  encode zstd gzip
  header {
    Strict-Transport-Security "max-age=63072000; includeSubDomains"
    X-Content-Type-Options "nosniff"
    Referrer-Policy "strict-origin-when-cross-origin"
  }
  @hashed path /_astro/*
  header @hashed Cache-Control "public, max-age=31536000, immutable"
  try_files {path} {path}/ /404.html
  file_server
}
www.example.com {
  redir https://example.com{uri} permanent
}
app.example.com {
  reverse_proxy web:3000
}
```
- **Deploy:** CI builds and pushes an image tagged with the commit SHA, then SSHes in (a deploy key limited to one command, or a pull-based tool) and runs `WEB_TAG=<sha> docker compose up -d web`. Rolling back is the same command with the previous SHA.
- **Harden the box:** SSH keys only, no root login, a firewall allowing 22/80/443, unattended security upgrades, and backups of volumes and databases to off-site storage ([[Deploying Backends Docker PaaS and VPS]]).

## Fail the build on missing configuration
Not run — check before use.
```ts
// src/env.ts — imported by the server entry and the build
import { z } from "zod";
const Env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  DATABASE_URL: z.url(),
  AUTH_SECRET: z.string().min(32),
  PUBLIC_SITE_URL: z.url(),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
});
export const env = Env.parse(process.env);   // throws with a list of missing/invalid vars at startup
```
A clear crash at deploy time beats a 500 on the first checkout.

## Protecting previews
- Previews can expose unreleased pricing, admin pages and test data. Turn on the host's protection: Vercel Deployment Protection, Netlify password protection / site protection, Cloudflare Access in front of `*.workers.dev` preview URLs.
- Previews should never point at the production database. Use a seeded preview database or a database branch (Neon, PlanetScale, Supabase branching).
- Webhooks (Stripe, Paddle, Discord interactions) should target a stable staging URL, not changing preview URLs.

## Release strategies beyond "push to main"
| Strategy | How on common hosts | Use when |
|---|---|---|
| Instant rollback | Promote a previous deploy (all hosts), `wrangler rollback` | Always know where it is |
| Gradual rollout | Cloudflare Workers versions with percentage traffic split; Vercel Rolling Releases (**unverified** plan availability) | Risky backend changes |
| Feature flags | PostHog, Unleash, GrowthBook, or a JSON flag file | Ship code dark, turn on per user |
| Maintenance page | A static `maintenance.html` and a redirect rule toggled by an env var | Database migrations that need a pause |
| Scheduled deploy | GitHub Actions `workflow_dispatch` + environment approval | Launch day at a set time |

## Second worked example: a Discord bot and its dashboard on one VPS
**Goal:** an example community Discord bot (Node, discord.js) plus its Next.js 16 settings dashboard and Postgres, on one small VPS, with HTTPS, zero secrets in git and a rollback path. Architecture choices for the bot itself are in [[Discord Bot Architecture and Scaling]]; token handling in [[Discord Bot Security, Permissions and Abuse Prevention]].

Not run — check before use.

**Step 1 — why a VPS.** The bot needs a long-lived WebSocket connection to the Discord gateway, which serverless hosts do not offer. Putting the dashboard on the same box keeps database access private (no public Postgres port).

**Step 2 — services.** `bot` (no ports exposed), `web` (Next.js standalone, port 3000 internal), `db` (Postgres with a named volume), `caddy` (80/443). Only Caddy is reachable from the internet.

**Step 3 — secrets.** `DISCORD_TOKEN`, `DISCORD_CLIENT_SECRET`, `DATABASE_URL` and `AUTH_SECRET` sit in `bot.env` / `web.env` on the server with `chmod 600`, or in a secret manager. The repo contains `*.env.example` with placeholders only. Both services validate env with Zod at start-up.

**Step 4 — deploy.** GitHub Actions builds two images tagged with the commit SHA, pushes them to GitHub Container Registry, then runs `docker compose pull && docker compose up -d` over SSH with a deploy key restricted by `command=` in `authorized_keys`. Database migrations run as a one-off `docker compose run --rm web npm run migrate` **before** switching the web container.

**Step 5 — rollback.** Keep the last five image tags. A bad release is `BOT_TAG=<previous> WEB_TAG=<previous> docker compose up -d`. Migrations are written to be backward compatible for one release (add columns first, remove later) so a rollback never meets an incompatible schema.

**Step 6 — interactions endpoint.** If the bot uses HTTP interactions instead of the gateway, Caddy routes `bot.example.com/interactions` to the bot and Discord's signature check runs before anything else.

**Step 7 — backups and monitoring.** Nightly `pg_dump` to object storage with 14-day retention and a monthly restore test; an uptime check on the dashboard and a heartbeat ping from the bot every minute to a monitor that alerts when it stops.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Suggesting Vercel Hobby for a site that sells something | Hobby is non-commercial; use Pro or another host |
| Putting a Discord bot (gateway) on serverless functions | Gateway bots need a long-running process: VPS, Fly.io, Railway, Render background worker |
| `NEXT_PUBLIC_`/`PUBLIC_`/`VITE_` prefix on a secret | Only non-secret values get the public prefix |
| Copying SvelteKit 2 `svelte.config.js` into a SvelteKit 3 project | Config goes in the `sveltekit()` Vite plugin |
| `adapter-vercel` with `runtime: "edge"` on SvelteKit 3 | Edge runtime removed; use Node functions |
| Running database migrations after the new code is live | Migrate first with backward-compatible changes |
| Exposing Postgres on `0.0.0.0:5432` on a VPS | Keep it on the internal Docker network |
| A `latest` image tag as the only version | Tag by commit SHA so rollbacks are exact |
| HSTS `preload` on day one | Short max-age first, raise later, preload last |

## More FAQ
**Static export or server for a Next.js marketing site?** `output: "export"` produces plain files for any static host, but you lose Server Actions, middleware/proxy, ISR and on-demand image optimisation. Fine for a brochure site; use a server runtime for anything with forms or auth.

**How do I host a web game build (Godot, Unity WebGL)?** Any static host works. Set the right MIME types (`.wasm` → `application/wasm`), enable Brotli for `.wasm`/`.pck`/`.data`, and if the engine needs `SharedArrayBuffer` (Godot 4 threads), send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. itch.io handles this for you.

**What uptime do free tiers give?** None are guaranteed. Static sites on Cloudflare, Netlify and Vercel are very reliable in practice; the risk is your project being paused for exceeding limits, not outages.

**Can I host the API and site on the same domain?** Yes: `example.com/api/*` routed to the API avoids CORS and third-party cookie issues. A separate `api.example.com` is cleaner at scale but needs CORS and careful cookie settings.

**Which region should the server run in?** Next to the database, and both near most users. For a global audience, cache HTML at the edge rather than moving the database.

## Unverified / changes fast
- Node 26 is LTS (confirmed 2026-12-01 on nodejs.org); Astro 7 minimum Node: **unverified**. SvelteKit 3 needs Node 22.17+ (official migration guide).
- Wrangler `versions upload` preview behaviour and `wrangler rollback` command names in Wrangler 4.x: **unverified**.
- Launch-spike cost table: estimates only.
- All prices and limits above (Vercel, Netlify credits, Cloudflare Workers Paid price, GitHub Pages limits, Fly.io free allowance) — **re-check on launch day**.
- Netlify Pro credits (3,000 since 2026-07) came from a changelog summary; **unverified** on the live page.
- `.com` at-cost price for 2026: **unverified**.
- OpenNext Cloudflare config shape (`main: ".open-next/worker.js"`, assets binding, cache options): from memory of the adapter docs, **unverified** for the current release.
- Vercel Rolling Releases plan availability: **unverified**.
- Caddyfile and Compose examples are not run; check Caddy 2 syntax for `header` matchers.

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — real deploy failures and what would have prevented them.
- [[Postmortems - Supply Chain and Update Failures]] — why versioned, hashed downloads matter.
- [[Template - Astro Marketing Site]] — Build Kit starter with `wrangler.jsonc`, `_headers` and `_redirects`.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — builds and uploads the installers this site links to.
- [[Release Readiness Checklist - Any App]] — launch-day checks across app and site.
- Cloudflare Workers static assets docs: https://developers.cloudflare.com/workers/static-assets/ — config and limits.
- Astro deploy guides: https://docs.astro.build/en/guides/deploy/ — per-host instructions.
- Node.js release schedule: https://nodejs.org/en/about/previous-releases — LTS dates.
- [[Discord Bot Architecture and Scaling]] — gateway vs HTTP interactions and why bots need a long-running host.
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] — the bot side of the VPS example.

## Sources
- https://www.netlify.com/changelog/2026-06-22-astro-7/ — Astro 7 day-one support on Netlify (checked 2026-11-28 via search)
- https://docs.astro.build/en/guides/upgrade-to/v7/ — adapters, route caching stable (checked 2026-11-28)
- https://developers.cloudflare.com/workers/platform/limits — 100,000 requests/day, CPU limits (checked 2026-11)
- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations — free unlimited static requests, file limits, 429 note (checked 2026-11)
- https://www.netlify.com/pricing/ and https://www.netlify.com/changelog/2026-04-14-pricing-updates-april-2026/ — credit plans (checked 2026-11)
- https://vercel.com/docs/plans/hobby — Hobby non-commercial, limits (checked 2026-11)
- https://vercel.com/docs/plans/pro — $20 credit (checked 2026-11)
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits — Pages limits and prohibited uses (checked 2026-11, figures **unverified**)
- https://nodejs.org/en/about/previous-releases — Node 26 "Lithium" first released 2026-05-05, LTS; Node 27 alpha 2026-10-29, annual majors from v27 (checked 2026-12-01)
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — adapter changes, config in `vite.config.js`, minimum versions (checked 2026-12-01)
- https://www.netlify.com/changelog/2026-10-01-sveltekit-3/ — SvelteKit 3 day-one support on Netlify, 2026-10-01 (checked 2026-12-01 via search)
- https://opennext.js.org/cloudflare — OpenNext adapter for Cloudflare (checked from memory, **unverified**)
- https://caddyserver.com/docs/caddyfile — Caddyfile directives (checked from memory)

## Related
- [[Web Development MOC]] · [[Build a Website Start to Finish]] · [[Deploying Backends Docker PaaS and VPS]] · [[File Storage and CDNs]]
- [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Git and GitHub Workflow for a Solo Dev]] · [[Legal and Ops for Indie Software]]
