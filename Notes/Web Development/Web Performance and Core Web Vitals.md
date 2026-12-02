---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, performance, core-web-vitals, lcp, inp, cls]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Make websites fast and pass Core Web Vitals (LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile): how to measure, and the concrete fixes for images, fonts, JavaScript, third-party scripts, caching and hydration."
use-when: ["a landing page feels slow or PageSpeed is red", "Search Console flags poor Core Web Vitals", "adding a hero video, big images or heavy animation", "choosing font loading and image formats", "a React page has slow interactions (INP)"]
stack: [html, css, javascript, react, nextjs, astro, lighthouse]
level: intermediate
verified: 2026-12-01
---

# Web Performance and Core Web Vitals

> [!summary] TL;DR
> - Targets (unchanged since INP replaced FID on 2024-03-12): **LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1**, measured at the **75th percentile of real users**, mobile and desktop separately.
> - **LCP**: make the hero image small (AVIF/WebP, right size), `fetchpriority="high"`, not lazy, served from a CDN; no client-side rendering of the hero.
> - **INP**: ship less JavaScript, break up long tasks (> 50 ms), use `startTransition`, defer third-party scripts, avoid giant hydration.
> - **CLS**: width/height on every image and embed, reserve space for banners, `font-display` with metric-matched fallbacks.
> - Measure **field data** (CrUX / PageSpeed Insights / your own `web-vitals` beacon), not just Lighthouse on your fast PC.

## Use this note when
- PageSpeed Insights or Search Console shows "Poor" or "Needs improvement".
- You are adding hero media, effects or scripts to a page that sells something.
- A React/Next.js page responds slowly to clicks.

Read instead: [[Performance and App Size]] for mobile/desktop apps, [[Animation and Cool Effects on the Web]] for keeping effects cheap, [[SEO and Metadata]] for ranking.

## The metrics

| Metric | Measures | Good | Needs improvement | Poor |
|---|---|---|---|---|
| **LCP** Largest Contentful Paint | When the main content (hero image/heading) appears | ≤ 2.5 s | ≤ 4.0 s | > 4.0 s |
| **INP** Interaction to Next Paint | Slowest typical delay from click/tap/key to the next frame | ≤ 200 ms | ≤ 500 ms | > 500 ms |
| **CLS** Cumulative Layout Shift | How much things jump around | ≤ 0.1 | ≤ 0.25 | > 0.25 |
| TTFB (diagnostic) | Server response time | ≤ 0.8 s | ≤ 1.8 s | > 1.8 s |
| FCP (diagnostic) | First text/image | ≤ 1.8 s | ≤ 3.0 s | > 3.0 s |

A page "passes" when all three core metrics are good at p75.

## Measure first

| Tool | Data type | Use |
|---|---|---|
| PageSpeed Insights | Field (CrUX, 28 days) + lab | First check of a live URL |
| Search Console → Core Web Vitals | Field, grouped URLs | Site-wide problems |
| Chrome DevTools → Performance panel | Lab + live local metrics | Finding the long task / LCP element |
| Lighthouse (DevTools, CI) | Lab | Regressions in CI |
| `web-vitals` library → your analytics | Field, your users | Real numbers from day one |
| WebPageTest | Lab, real devices/locations | Waterfalls, filmstrips |

Not run — check before use.

```ts
// src/lib/vitals.ts — send real-user metrics to your analytics endpoint
import { onCLS, onINP, onLCP, onTTFB, type Metric } from "web-vitals";

function send(metric: Metric) {
  const body = JSON.stringify({
    name: metric.name, value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
    rating: metric.rating, id: metric.id, page: location.pathname,
  });
  navigator.sendBeacon?.("/api/vitals", body) || fetch("/api/vitals", { body, method: "POST", keepalive: true });
}
onCLS(send); onINP(send); onLCP(send); onTTFB(send);
```
Next.js also has `useReportWebVitals` in `next/web-vitals`. PostHog and others can collect web vitals automatically (see [[Web Analytics, Privacy and Cookie Consent]]).

## Fixing LCP

1. **Find the LCP element** (DevTools Performance → LCP marker). Usually the hero image or the `<h1>`.
2. **Images**
   ```html
   <img src="/img/hero-1280.avif"
        srcset="/img/hero-640.avif 640w, /img/hero-1280.avif 1280w, /img/hero-1920.avif 1920w"
        sizes="(max-width: 768px) 100vw, 60vw"
        width="1280" height="720" alt="App main window showing today's tasks"
        fetchpriority="high" decoding="async">
   ```
   - Never `loading="lazy"` on the hero. Do lazy-load everything below the fold.
   - AVIF (best) or WebP; hero under ~150 KB on mobile.
   - Next.js `<Image preload />` (or `loading="eager" fetchPriority="high"`; the old `priority` prop is **deprecated since Next.js 16**) / Astro `<Image />` / `<Picture formats={["avif","webp"]} />` do this for you.
3. **Server/TTFB**: static or cached HTML on a CDN. Avoid a blocking DB call for the marketing page.
4. **Render-blocking resources**: inline critical CSS (frameworks do), `defer` scripts, no CSS `@import` chains.
5. **Preconnect / preload** only what the LCP needs:
   ```html
   <link rel="preload" as="image" href="/img/hero-1280.avif" imagesrcset="..." imagesizes="..." fetchpriority="high">
   <link rel="preconnect" href="https://cdn.example.com" crossorigin>
   ```
6. **Hero video**: use a poster image as the LCP, `preload="none"` or `metadata`, muted autoplay loop, under ~2–3 MB, or a Lottie/CSS animation instead.

## Fixing INP

INP is mostly a **JavaScript main-thread** problem.
- **Ship less JS**: Server Components, Astro islands (`client:visible`), remove unused libraries. Check with the bundle analyzer (`next experimental-analyze` / `npx vite-bundle-visualizer`).
- **Break long tasks**:
  ```ts
  // Yield to the browser so it can paint and handle input
  function yieldToMain(): Promise<void> {
    const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (s?.yield) return s.yield();
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  async function processRows<T>(rows: T[], handle: (row: T) => void) {
    for (let i = 0; i < rows.length; i++) {
      handle(rows[i]);
      if (i % 200 === 199) await yieldToMain();
    }
  }
  ```
- **React**: wrap heavy state updates in `startTransition`; use `useDeferredValue` for filtering big lists; virtualise long lists (TanStack Virtual); turn on the React Compiler.
- **Give instant feedback**: update the button state first, then do the work.
- **Third-party scripts** (chat widgets, tag managers, heatmaps): load after interaction or idle; in Next.js `next/script` with `strategy="lazyOnload"`; consider Partytown for some.
- **Avoid layout thrashing**: don't read layout (`offsetHeight`) then write styles in a loop.
- **Expensive CSS**: huge `backdrop-filter` blurs and box-shadows on scrolling elements hurt on low-end phones.

## Fixing CLS
- `width` and `height` (or `aspect-ratio`) on every `<img>`, `<video>`, `<iframe>`.
- Reserve space for cookie banners, ads, embeds (`min-height`) or overlay them (`position: fixed`).
- Don't insert content above existing content after load (e.g. "New version available" bar pushing the page down) — overlay it.
- Fonts: see below.
- Animate `transform`/`opacity`, never `top`/`height` for movement.

## Fonts
```css
@font-face {
  font-family: "Inter Variable";
  src: url("/fonts/InterVariable.woff2") format("woff2");
  font-weight: 100 900;
  font-display: swap;               /* text visible immediately */
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F; /* Latin subset */
}
/* Metric-matched fallback reduces the swap shift */
@font-face {
  font-family: "Inter Fallback";
  src: local("Arial");
  size-adjust: 107%; ascent-override: 90%; descent-override: 22%; line-gap-override: 0%;
}
body { font-family: "Inter Variable", "Inter Fallback", system-ui, sans-serif; }
```
- Self-host WOFF2, one variable font, subset to the characters you use, `preload` only the one used above the fold.
- `next/font` and **Astro 6's built-in Fonts API** generate fallbacks and preload automatically.

## Caching and delivery
| Resource | Header |
|---|---|
| Hashed assets (`/_astro/*`, `/_next/static/*`) | `Cache-Control: public, max-age=31536000, immutable` |
| HTML | `Cache-Control: public, max-age=0, must-revalidate` (CDN may cache with `s-maxage`) |
| Images without hashes | `max-age=86400` + revalidation |
- Brotli/gzip compression (hosts do it), HTTP/2 or HTTP/3 (hosts do it).
- **bfcache**: don't use `unload` handlers or `Cache-Control: no-store` on normal pages, so back/forward is instant.
- **Speculation Rules** (Chromium) prefetch/prerender likely next pages:
  ```html
  <script type="speculationrules">
  { "prerender": [{ "where": { "href_matches": "/*" }, "eagerness": "moderate" }] }
  </script>
  ```
  Astro has `prefetch` config; Next.js `<Link>` prefetches automatically.

## Performance budget for a landing page
| Item | Budget (mobile) |
|---|---|
| HTML | < 50 KB compressed |
| CSS | < 50 KB compressed |
| JS on first load | < 100 KB compressed (Astro static: often 0–20 KB) |
| Hero image | < 150 KB |
| Total page weight above the fold | < 500 KB |
| Third-party origins | ≤ 3 |
| Web fonts | 1 family, ≤ 2 files |

## Decision guide
| Symptom | Likely cause | Fix |
|---|---|---|
| LCP bad, TTFB bad | Server-rendered per request, far from user | Static/cached HTML on a CDN |
| LCP bad, TTFB good | Big or lazy hero image, client-rendered hero | Optimise image, `fetchpriority`, SSR |
| INP bad on mobile only | Too much JS / hydration | Islands/RSC, defer scripts, split code |
| INP bad on one button | Heavy handler | Yield, `startTransition`, web worker |
| CLS from fonts | Fallback metrics differ | `size-adjust` fallback / framework font tools |
| CLS from banner | Inserted at top | Fixed overlay or reserved space |

## Checklist
- [ ] Field data checked (PSI/CrUX) on mobile
- [ ] Hero image: right size, AVIF/WebP, `fetchpriority="high"`, not lazy
- [ ] All media has dimensions
- [ ] One self-hosted variable font with fallback metrics
- [ ] JS budget met; bundle analyzed
- [ ] Third-party scripts deferred or removed
- [ ] Long cache on hashed assets
- [ ] `web-vitals` (or analytics equivalent) reporting real users
- [ ] Lighthouse CI or similar guards against regressions

## Quick reference
| Attribute/API | Effect |
|---|---|
| `fetchpriority="high"` | Download sooner (hero) |
| `loading="lazy"` | Defer below-the-fold images/iframes |
| `decoding="async"` | Don't block on image decode |
| `<link rel="preconnect">` | Early connection to a needed origin |
| `content-visibility: auto` + `contain-intrinsic-size` | Skip rendering off-screen sections |
| `scheduler.yield()` | Yield to the browser mid-task (Chromium; fallback to `setTimeout`) |
| `requestIdleCallback` | Run low-priority work when idle |

## Finding the cause of a bad INP: attribution
Field INP numbers say *that* a page is slow, not *why*. Use the attribution build of `web-vitals`, which uses the **Long Animation Frames (LoAF)** API in Chromium to name the script that blocked the frame.

Not run — check before use.
```ts
// src/lib/vitals-attribution.ts
import { onINP, onLCP } from "web-vitals/attribution";

onINP(({ value, rating, attribution }) => {
  if (rating === "good") return;
  const loaf = attribution.longAnimationFrameEntries?.at(-1);
  const worst = loaf?.scripts?.sort((a, b) => b.duration - a.duration)[0];
  navigator.sendBeacon("/api/vitals", JSON.stringify({
    name: "INP", value: Math.round(value),
    target: attribution.interactionTarget,          // CSS selector of the clicked element
    type: attribution.interactionType,              // pointer | keyboard
    inputDelay: Math.round(attribution.inputDelay),
    processing: Math.round(attribution.processingDuration),
    presentation: Math.round(attribution.presentationDelay),
    script: worst?.sourceURL, fn: worst?.sourceFunctionName,
  }));
});

onLCP(({ value, attribution }) => {
  navigator.sendBeacon("/api/vitals", JSON.stringify({
    name: "LCP", value: Math.round(value),
    element: attribution.target, url: attribution.url,
    ttfb: Math.round(attribution.timeToFirstByte),
    loadDelay: Math.round(attribution.resourceLoadDelay),
    loadTime: Math.round(attribution.resourceLoadDuration),
    renderDelay: Math.round(attribution.elementRenderDelay),
  }));
});
```
How to read it:
- **Input delay high** → something else was running when the user clicked (hydration, a third-party script). Defer it.
- **Processing high** → your handler is slow. Yield or move work off the main thread.
- **Presentation delay high** → the resulting render/layout is big. Render less, use `content-visibility`.
- **LCP resource load delay high** → the browser found the hero late (CSS background, JS-rendered). Put it in the HTML with `fetchpriority="high"`.

## Lighthouse CI as a budget gate
```json
// lighthouserc.json — Not run — check before use.
{
  "ci": {
    "collect": { "staticDistDir": "./dist", "url": ["/", "/pricing", "/download"], "numberOfRuns": 3 },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-blocking-time": ["warn", { "maxNumericValue": 200 }],
        "resource-summary:script:size": ["error", { "maxNumericValue": 102400 }]
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```
Run with `npx @lhci/cli autorun` in CI after the build. Lab TBT is the closest lab proxy for INP. Uploading to temporary public storage makes reports public links — use `"target": "filesystem"` if the site is unreleased.

## Astro 7 specifics
- **Build speed, not page speed:** Astro 7's headline 15–61% faster builds (queued rendering default, Rust compiler, Sätteri Markdown) shorten CI, but the shipped HTML is much the same. Do not expect better Core Web Vitals from the upgrade alone.
- **`compressHTML` default changed to `'jsx'`** in Astro 7. It removes whitespace between inline elements, which can glue words together ("Downloadnow") in hand-written inline markup — a visual bug, not a perf one. Set `compressHTML: true` to restore the old behaviour, or add explicit spaces (`{" "}`).
- **Fonts API** (built in since Astro 6) self-hosts, subsets, preloads and generates metric-matched fallbacks:
```js
// astro.config.mjs (shape as in Astro 6 docs — check v7 docs). Not run — check before use.
import { defineConfig, fontProviders } from "astro/config";
export default defineConfig({
  fonts: [{ provider: fontProviders.fontsource(), name: "Inter", cssVariable: "--font-inter", weights: ["400 700"], subsets: ["latin"] }],
});
```
```astro
---
import { Font } from "astro:assets";
---
<Font cssVariable="--font-inter" preload />
```
- **Images:** `<Picture src={hero} formats={["avif", "webp"]} widths={[640, 1280, 1920]} sizes="(max-width: 768px) 100vw, 60vw" fetchpriority="high" loading="eager" alt="…" />` from `astro:assets` writes the `srcset`, dimensions and formats at build time. Set `loading="eager"` on the hero explicitly; Astro's default is lazy.
- **Islands:** `client:visible` for below-the-fold widgets, `client:idle` for non-urgent ones, `client:load` only for above-the-fold interactivity. Each island is its own small bundle.

## Images: format and size cheat sheet
| Use | Format | Typical target size |
|---|---|---|
| Hero screenshot (photographic game scene) | AVIF quality ~50–60, WebP fallback | 80–150 KB at 1280 px |
| UI screenshot with text | AVIF or WebP lossless-ish; PNG only if tiny | 60–200 KB |
| Logos, icons | SVG (optimised with SVGO) | < 5 KB |
| OG/social card | PNG or JPG (AVIF not supported by all scrapers) | < 300 KB |
| Animated demo | MP4/WebM video, not GIF | 1–3 MB for 10–15 s |

AVIF is Baseline (Safari 16.4+, 2023). JPEG XL is in Safari 17+ only and behind a flag elsewhere (Chrome added a decoder again in 2026 per reports — **unverified**), so do not rely on it.

## Worked example
**Goal:** the landing page of SkyHop, an example Godot platformer, scores red on mobile PageSpeed (LCP 4.1 s, INP 310 ms, CLS 0.18). Fix it in one afternoon. The numbers below are an illustrative target, not a measured case.

Not run — check before use.

**Step 1 — measure field and lab.** PageSpeed Insights on the live URL (field data if the site has traffic), then DevTools Performance with "Slow 4G" + 4× CPU throttle. Note the LCP element: the hero `<video>` poster loaded from CSS.

**Step 2 — fix LCP: make the hero an image in HTML.**
```astro
---
import { Picture } from "astro:assets";
import heroShot from "../assets/hero-skyhop-islands.png";
---
<div class="hero-media">
  <Picture src={heroShot} formats={["avif", "webp"]} widths={[640, 1024, 1440]}
           sizes="(max-width: 768px) 100vw, 55vw" loading="eager" fetchpriority="high"
           alt="SkyHop gameplay: a fox jumping between floating islands" />
  <video id="demo" muted loop playsinline preload="none" width="1440" height="810"
         aria-label="15-second gameplay trailer"></video>
</div>
<script>
  // Load the demo video only after the page is interactive, and only on decent connections
  const v = document.getElementById("demo") as HTMLVideoElement;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const ok = !conn?.saveData && conn?.effectiveType !== "2g" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (ok) requestIdleCallback?.(() => { v.src = "/media/demo-1440.mp4"; v.play().catch(() => {}); });
</script>
```
The still image is the LCP (~120 KB AVIF); the video fades in over it later.

**Step 3 — fix CLS.** The cookie-free analytics was fine, but a "Demo out now" bar was inserted above the header after load. Make it `position: fixed` at the bottom. The font swap shifted the headline: switch to the Fonts API so a metric-matched fallback is generated.

**Step 4 — fix INP.** The attribution beacon pointed at the wishlist/pricing toggle island hydrated with `client:load` and a chat widget. Change the island to `client:visible`, and load the chat widget only when someone clicks "Help" (a plain button that injects the script on first click).

**Step 5 — trim JavaScript.** `import * as Icons from "lucide-react"` in the features grid pulled 300 KB. Replace with per-icon imports, or better, inline SVG in an Astro component (zero JS).

**Step 6 — cache headers.** Confirm `/_astro/*` is `immutable` and HTML revalidates (see [[Hosting and Deploying Websites]]).

**Step 7 — guard it.** Add the Lighthouse CI config above to the deploy workflow so the next "quick change" cannot push LCP back over 2.5 s.

**Step 8 — wait for field data.** CrUX uses a 28-day window, so Search Console takes up to a month to turn green. Your own `web-vitals` beacon shows the change the same day.

## Pitfalls
- **Expecting an Astro or Next.js upgrade to fix Core Web Vitals** — framework upgrades mostly speed up builds; the page's images, fonts and scripts decide the score.
- **Hero as a CSS `background-image`** — the browser discovers it late. Use an `<img>`/`<picture>` in the HTML.
- **Astro `<Image>` left at the default lazy loading on the hero.** Set `loading="eager"` and `fetchpriority="high"`.
- **Optimising Lighthouse on a desktop i9** and ignoring real mobile users.
- **Lazy-loading the LCP image** (common with image components' defaults).
- **A tag manager loading 12 scripts** — each one costs INP.
- **Autoplay 20 MB background video** on mobile data.
- **Huge client bundles from one icon import** (`import * as Icons`) — import icons individually.
- **Preloading everything** — preload competes for bandwidth; only the LCP resource and the main font.

## FAQ
**My Lighthouse score is 98 but Search Console says "Poor". Who is right?** Search Console, because it reports real users' p75 over 28 days. Lighthouse is one lab run on one device profile.

**Does a 0-JS Astro page automatically pass?** Usually LCP and INP, yes; CLS and LCP can still fail from images, fonts and late-inserted banners.

**Is a hero video worth it?** Yes if it shows the product working, but make a still image the LCP and lazy-load the video. Keep it under ~3 MB and respect Save-Data and reduced motion.

**What INP target should a landing page aim for?** Under 100 ms is easy with little JS. 200 ms is the "good" threshold; anything over that usually means hydration or third-party scripts.

**Do I need a CDN image service (Cloudinary, imgix)?** Not for a small site: Astro and Next.js generate responsive images at build or on demand. Use a service when users upload images.

**How many fonts can I use?** One variable family (two files at most) for most landing pages. Each extra family costs a request and a layout shift risk.

**Does Speculation Rules prerendering count against my analytics?** Prerendered pages can fire analytics before the user arrives. Good analytics scripts wait for `document.prerendering` to become false; check yours ([[Web Analytics, Privacy and Cookie Consent]]).

**Where do I store vitals beacons?** Your analytics tool (PostHog/Plausible custom events) or a tiny endpoint writing to a log; you need p75 per page per week, not every event forever.

## What great looks like
A page is production-grade on performance when all of these hold, measured on a mid-range Android phone profile (Moto G Power class, Slow 4G, 4× CPU throttle) and confirmed in field data once traffic exists:
- [ ] **p75 field LCP ≤ 2.0 s, INP ≤ 150 ms, CLS ≤ 0.05** — a margin under the "good" lines, so a bad week does not flip the page to "needs improvement".
- [ ] **LCP element is in the initial HTML**, has explicit dimensions, is eager-loaded with high fetch priority, and is the only preloaded image.
- [ ] **JavaScript on first load** is within the budget for the page type (table below) and every third-party script has a written reason to exist.
- [ ] **No long task over 200 ms** during load in the Performance panel; no interaction handler over 50 ms of processing.
- [ ] **Zero layout shift from fonts, images, embeds, banners or late content.**
- [ ] **Back/forward cache works** (DevTools → Application → Back/forward cache → "Test" passes).
- [ ] **Budgets are enforced in CI** (Lighthouse CI or bundle-size checks), so a regression fails a pull request rather than reaching users.
- [ ] **Real-user metrics are collected** per route with attribution, and someone looks at them weekly.

## Budgets by kind of site
Mobile, compressed sizes, first load. Use them as defaults when nobody has set a budget; tighten when the audience is on slow networks.

| Site type | JS first load | CSS | LCP target (p75) | Typical stack | Notes |
|---|---|---|---|---|---|
| Marketing / landing page | ≤ 50 KB (Astro often 0–20) | ≤ 30 KB | ≤ 2.0 s | Astro static | Hero image is the LCP; no client framework needed |
| Blog / docs | ≤ 70 KB (search island included) | ≤ 40 KB | ≤ 2.0 s | Astro + Starlight | Load search (Pagefind) only on focus |
| SaaS dashboard (behind login) | ≤ 250 KB shell, routes split | ≤ 60 KB | ≤ 2.5 s | Next.js / SvelteKit | SEO does not matter, INP does: virtualise and defer |
| Online shop / product page | ≤ 150 KB | ≤ 50 KB | ≤ 2.0 s | Next.js / Astro + islands | Product image LCP; payment scripts only on checkout |
| Web game / interactive demo | Loader ≤ 100 KB; engine streamed after first paint | small | ≤ 2.5 s (poster/loader) | Vite + Phaser/Three, Godot web export | Show a poster and "Play" button; load the engine on intent |
| Community/fan site for a game (e.g. a Roblox experience wiki) | ≤ 70 KB | ≤ 40 KB | ≤ 2.0 s | Astro | Many images: lazy-load all but the first, use AVIF thumbnails |

## Next.js 16 performance recipes
Not run — check before use.

**Hero image** — `priority` is deprecated since Next.js 16; use `preload` (adds a `<link rel="preload">`) or `loading="eager"` + `fetchPriority="high"`:
```tsx
import Image from "next/image";
import hero from "@/public/hero-dashboard.png";   // static import: hashed, immutable, width/height known

export function Hero() {
  return <Image src={hero} alt="Dashboard showing this week's uptime per region" preload
                sizes="(max-width: 768px) 100vw, 60vw" placeholder="blur" className="rounded-xl border" />;
}
```
```ts
// next.config.ts — since Next.js 16, `images.qualities` defaults to [75] and only listed qualities are served
import type { NextConfig } from "next";
export default {
  cacheComponents: true,
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75],
    remotePatterns: [{ protocol: "https", hostname: "cdn.example.com" }],
  },
} satisfies NextConfig;
```

**Heavy client component only when needed** (charts, editors, maps):
```tsx
"use client";
import dynamic from "next/dynamic";
const RevenueChart = dynamic(() => import("./revenue-chart"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-xl bg-muted" />,   // same height: no CLS
});
```

**Third-party scripts by priority:**
```tsx
import Script from "next/script";
// Needed before interaction (rare): strategy="beforeInteractive" (root layout only)
// Analytics: afterInteractive (default). Chat, heatmaps, social widgets: lazyOnload
<Script src="https://widget.example.com/chat.js" strategy="lazyOnload" />
```

**Static shell + streamed dynamic parts (Cache Components).** With `cacheComponents: true`, everything outside `<Suspense>` that does not read request data is prerendered into a static shell served from the CDN, and the dynamic holes stream in. Put the LCP content in the shell, never behind a Suspense boundary that waits for the database.

## SvelteKit 3 and Astro quick wins
- **SvelteKit:** prerender marketing routes (`export const prerender = true`), keep `data-sveltekit-preload-data="hover"` on links (the default template sets it on `<body>`), use `@sveltejs/enhanced-img` for build-time AVIF/WebP, and stream slow data by returning promises from `load` so the page renders first. SvelteKit 3 adds an `output.linkHeaderPreload` option for sending preload hints as HTTP `Link` headers (**unverified** exact behaviour; see the migration guide).
- **Astro:** islands with `client:visible` / `client:idle`, `<Picture>` with `loading="eager"` on the hero, `prefetch: { prefetchAll: false, defaultStrategy: "hover" }` and the Fonts API.

## Facades for heavy embeds
A YouTube embed loads around 1 MB of script before anyone presses play. Show a lightweight placeholder and swap in the iframe on click.

Not run — check before use.
```html
<!-- lite-youtube pattern without a library -->
<button class="yt-facade" data-id="VIDEO_ID" aria-label="Play video: 45-second product tour"
        style="aspect-ratio:16/9;width:100%;background:center/cover url('https://i.ytimg.com/vi/VIDEO_ID/hqdefault.jpg');border:0;cursor:pointer">
  <svg aria-hidden="true" width="68" height="48" viewBox="0 0 68 48"><rect width="68" height="48" rx="12" fill="#212121" fill-opacity=".8"/><path d="M27 14v20l18-10z" fill="#fff"/></svg>
</button>
<script type="module">
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".yt-facade"); if (!b) return;
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.id}?autoplay=1`;
    f.title = b.getAttribute("aria-label"); f.allow = "autoplay; encrypted-media; picture-in-picture"; f.allowFullscreen = true;
    f.style.cssText = "aspect-ratio:16/9;width:100%;border:0";
    b.replaceWith(f);
  });
</script>
```
The same idea works for chat widgets ("Help" button injects the script), maps (static image until click) and Discord server widgets (an invite link instead of the iframe). The `youtube-nocookie.com` domain also helps the consent story ([[Web Analytics, Privacy and Cookie Consent]]); CSP must allow it in `frame-src`.

## Moving work off the main thread
For CPU-heavy work in the browser (parsing a big CSV, image processing, search indexing), use a Web Worker. Comlink makes it feel like a normal async call.

Not run — check before use.
```ts
// src/workers/csv.worker.ts
import * as Comlink from "comlink";
const api = {
  parse(text: string) {
    const rows = text.split("\n").map((line) => line.split(","));
    return { count: rows.length, header: rows[0] };
  },
};
Comlink.expose(api);
export type CsvApi = typeof api;
```
```ts
// usage (Vite/Next/Astro all bundle `new URL(..., import.meta.url)` workers)
import * as Comlink from "comlink";
import type { CsvApi } from "./workers/csv.worker";
const worker = new Worker(new URL("./workers/csv.worker.ts", import.meta.url), { type: "module" });
const csv = Comlink.wrap<CsvApi>(worker);
const result = await csv.parse(await file.text());   // main thread stays free for input
```

## Computing p75 from your own beacons
If vitals beacons land in Postgres (or any SQL store), the weekly number per route is one query:
```sql
-- Not run — check before use.
select page, name,
       percentile_cont(0.75) within group (order by value) as p75,
       count(*) as samples
from web_vitals
where received_at > now() - interval '7 days'
group by page, name
having count(*) >= 50                      -- ignore routes with too few samples
order by name, p75 desc;
```
Treat routes with fewer than ~50 samples a week as noise. CLS values above were stored ×1000 by the beacon in "Measure first".

## Second worked example: a SaaS dashboard with bad INP
**Goal:** the "Incidents" page of an example uptime-monitoring SaaS (Next.js 16) lists up to 5,000 incidents with a search box and filters. Field INP is 480 ms on typing in search; the page hydrates a 420 KB bundle. Fix it without a rewrite. Figures are illustrative.

Not run — check before use.

**Step 1 — attribute.** The `web-vitals/attribution` beacon shows `interactionTarget: "input#incident-search"`, processing ≈ 300 ms, presentation ≈ 150 ms. Every keystroke filters and re-renders 5,000 rows.

**Step 2 — make typing urgent and filtering not.**
```tsx
"use client";
import { useDeferredValue, useMemo, useState } from "react";
export function IncidentsTable({ incidents }: { incidents: Incident[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);                 // input updates first, list catches up
  const visible = useMemo(() => {
    const q = deferred.toLowerCase();
    return q ? incidents.filter((i) => i.title.toLowerCase().includes(q)) : incidents;
  }, [incidents, deferred]);
  return (
    <>
      <input id="incident-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)}
             aria-controls="incident-rows" placeholder="Search incidents" />
      <VirtualRows id="incident-rows" rows={visible} stale={query !== deferred} />
    </>
  );
}
```

**Step 3 — render only what is visible** with TanStack Virtual (about 30 DOM rows instead of 5,000):
```tsx
"use client";
import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
export function VirtualRows({ id, rows, stale }: { id: string; rows: Incident[]; stale: boolean }) {
  const parent = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({ count: rows.length, getScrollElement: () => parent.current, estimateSize: () => 44, overscan: 8 });
  return (
    <div id={id} ref={parent} role="list" aria-busy={stale} className="h-[70dvh] overflow-auto" style={{ opacity: stale ? 0.7 : 1 }}>
      <div style={{ height: v.getTotalSize(), position: "relative" }}>
        {v.getVirtualItems().map((item) => (
          <div key={rows[item.index].id} role="listitem" className="absolute inset-x-0 flex h-11 items-center border-b px-3"
               style={{ transform: `translateY(${item.start}px)` }}>{rows[item.index].title}</div>
        ))}
      </div>
    </div>
  );
}
```
Virtualised lists break the browser's find-in-page and can confuse screen readers; keep a "Show all / export CSV" option and announce result counts in a live region ([[Web Accessibility WCAG 2.2 AA]]).

**Step 4 — paginate on the server for the first view.** The Server Component sends the newest 200 incidents and a total count; "Load more" or search hits the server for the rest. 5,000 rows were never needed on first paint.

**Step 5 — shrink the bundle.** The analyzer shows a date library with every locale and a charting library on a page with no chart. Replace with `Intl.DateTimeFormat` and `next/dynamic` for the chart on the overview page only.

**Step 6 — result.** The target is processing under 50 ms per keystroke and a first-load bundle under 250 KB. Confirm with the attribution beacon for a week; lab TBT should fall too.

## Common AI mistakes
| Mistake | Why it hurts | Do instead |
|---|---|---|
| `loading="lazy"` on every image including the hero | Delays LCP | Eager + high priority for the LCP image only |
| `<Image priority>` in Next.js 16 code | Deprecated prop | `preload` or `loading="eager"` + `fetchPriority="high"` |
| `useEffect` + `fetch` to load above-the-fold content | Content appears after hydration; worse LCP | Fetch on the server (RSC, `load`, Astro frontmatter) |
| Preloading five fonts and three images | Competes with the LCP resource | Preload the LCP image and at most one font file |
| Importing whole icon/utility libraries | Bundle bloat | Per-icon imports or inline SVG; `lodash-es` per function or native methods |
| Animating `box-shadow`, `filter: blur()` on scroll | Jank on low-end phones | Animate `transform`/`opacity`; pre-render glows |
| "Optimising" by adding a service worker to a marketing site | Adds stale-content risk, rarely helps LCP | CDN caching and immutable assets |
| Reporting a Lighthouse score as "the" performance | Lab only | Report field p75 per metric |
| `content-visibility: auto` without `contain-intrinsic-size` | Scrollbar jumps (CLS-like) | Always pair with an intrinsic size |

## More FAQ
**What is a reasonable INP target for a dashboard?** Aim for under 200 ms on the slowest common interaction (search, filter, open a row). Dashboards often have a few genuinely heavy actions (export, bulk edit); show progress immediately and do the work in a worker or on the server.

**Do edge functions make my site faster?** Only if the work is cheap and the data is near the edge. An edge function that calls a database in one region adds a round trip; render next to the database, cache the result at the edge.

**Should I inline all CSS?** Frameworks inline critical CSS for you when it is small. Inlining 60 KB of CSS into every HTML response defeats caching; keep large CSS external and hashed.

**How do I stop a cookie banner hurting CLS and LCP?** Render it `position: fixed` at the bottom, keep it text-only (no image), and do not make it the largest element on mobile — a full-screen banner can become the LCP element.

**Is HTTP/3 worth turning on?** It is on by default at Cloudflare, Netlify and Vercel. It helps most on lossy mobile networks; nothing to configure.

**My LCP is a text block, not an image. What helps?** TTFB and font loading: static HTML from a CDN, `font-display: swap` with a metric-matched fallback, and no client-side rendering of that text.

## Unverified / changes fast
- `web-vitals` attribution field names (`longAnimationFrameEntries`, `interactionTarget`, `resourceLoadDelay`): from v4/v5 docs as remembered — **unverified** for the current major.
- Astro 7 Fonts API config shape: copied from the Astro 6 API; **unverified** for v7.
- JPEG XL decoder status in Chrome 2026: **unverified**.
- Claims that Google tightened thresholds or changed INP measurement in 2026 appeared only in secondary blogs; Google's documented thresholds are unchanged (**unverified** whether any 2026 measurement tweak happened).
- `scheduler.yield()` browser support beyond Chromium: **unverified**.
- Speculation Rules support outside Chromium: limited.
- SvelteKit 3 `output.linkHeaderPreload` option behaviour: named in the official migration guide 2026-12-01; details **unverified**.
- Budget table values are recommended defaults, not standards; adjust to your audience.

## Real-world references
- [[Performance Budgets and Measurement Recipes]] — Build Kit budgets and measurement scripts across app types.
- [[Numbers Every Developer Should Know]] — latency and size numbers behind these budgets.
- [[Reference Repos - Websites and Web Apps]] — fast open-source sites to compare against.
- [[Template - Astro Marketing Site]] — starter with `<Picture>`, Fonts API and Lighthouse CI.
- [[Cookbook - React and Frontend Recipes]] — `startTransition`, virtualised lists and lazy-loading recipes.
- web.dev Core Web Vitals: https://web.dev/articles/vitals — thresholds and guides.
- Chrome DevTools Performance panel docs: https://developer.chrome.com/docs/devtools/performance — live metrics and LoAF.
- Lighthouse CI: https://github.com/GoogleChrome/lighthouse-ci — config and assertions.
- [[Discord Activities, User Apps and the Embedded App SDK]] — performance constraints when a web app runs inside Discord's iframe.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — `compressHTML` default now `'jsx'` (checked 2026-11-28)
- https://astro.build/blog/astro-7/ — 15–61% faster builds, queued rendering default (checked 2026-11-28 via search)
- https://web.dev/articles/vitals — metric definitions and thresholds (checked 2026-11)
- https://web.dev/articles/inp — INP guidance (checked 2026-11)
- https://web.dev/articles/optimize-lcp — LCP fixes (checked 2026-11)
- https://github.com/GoogleChrome/web-vitals — `web-vitals` library
- https://www.metadigital.co.nz/core-web-vitals-in-2026-what-they-measure-and-whats-actually-worth-fixing/ — no new metrics in 2026 (checked 2026-11)
- https://astro.build/blog/astro-6 — built-in Fonts API (checked 2026-11)
- https://nextjs.org/docs/app/api-reference/components/image — `priority` deprecated in v16, `preload` prop added, `qualities` default `[75]` and required allowlist (doc last updated 2026-11-18, checked 2026-12-01)
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — new `output.linkHeaderPreload` option (checked 2026-12-01)
- https://tanstack.com/virtual/latest — `useVirtualizer` API (checked from memory, **unverified** for current major)
- https://github.com/GoogleChromeLabs/comlink — Comlink worker wrapper

## Related
- [[Web Development MOC]] · [[SEO and Metadata]] · [[Animation and Cool Effects on the Web]] · [[Modern HTML and CSS Features]]
- [[Performance and App Size]] · [[Profiling CPU and Memory]] · [[Fonts & Typography]]
