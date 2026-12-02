---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, seo, metadata, open-graph, structured-data]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Technical SEO for a small site in 2026: titles, descriptions, canonical URLs, Open Graph and generated OG images, sitemap and robots, JSON-LD for software and games, Search Console/Bing setup, AI-search visibility, and how much Core Web Vitals really matter."
use-when: ["launching a landing page or blog and wanting it found", "adding social preview images for Discord, X, Reddit and Slack", "adding structured data for an app or game", "generating sitemap.xml and robots.txt in Astro or Next.js", "a page is not indexed"]
stack: [nextjs, astro, html, json-ld, google-search-console]
level: beginner
verified: 2026-11-28
---

# SEO and Metadata

> [!summary] TL;DR
> - SEO for a small site is 80% **content that answers a search** plus **clean technical basics**: unique `<title>` and description, one `<h1>`, canonical URL, server-rendered HTML, sitemap, fast pages.
> - **Open Graph + a 1200×630 image** on every page, so links in Discord, Reddit, X and Slack look good. Generate them automatically (`next/og` or Astro + Satori).
> - Add **JSON-LD** `SoftwareApplication` (or `VideoGame`) to your app's page, `Organization` on the home page, `BlogPosting` on posts. FAQ/HowTo rich results are mostly gone for normal sites.
> - Register in **Google Search Console** and **Bing Webmaster Tools** (Bing powers several AI/chat search products) and submit the sitemap.
> - **Core Web Vitals** are a real but small ranking signal; they matter more for conversion. Pass them anyway: [[Web Performance and Core Web Vitals]].

## Use this note when
- A site is about to launch and you want it indexed and shareable.
- Link previews show the wrong image or none.
- You want your app to show price/rating info in search.

Read instead: [[Marketing a PC Utility]] for keyword strategy and launch channels, [[App Store Optimisation]] for store listings, [[Landing Pages That Sell an App]] for the page's content.

## The per-page basics

| Item | Rule |
|---|---|
| `<title>` | Unique, about 50–60 characters, main keyword first, brand last: `Per-App Audio Switcher for Windows – AudioTray` |
| Meta description | About 140–160 characters, a reason to click; Google may rewrite it |
| `<h1>` | One per page, matches the intent of the title |
| Canonical | `<link rel="canonical" href="https://example.com/page">` — absolute, one version per page |
| URL | Short, lowercase, hyphens: `/features/hotkeys` |
| `lang` | `<html lang="en-GB">` |
| Images | Descriptive `alt`, sized, modern format |
| Internal links | Every page reachable within 3 clicks; descriptive link text (not "click here") |
| `noindex` | On thank-you pages, previews, search results, account pages |

## Open Graph and social cards
```html
<meta property="og:type" content="website">
<meta property="og:site_name" content="AudioTray">
<meta property="og:title" content="AudioTray – The right speakers for every app">
<meta property="og:description" content="Per-game colour profiles with one hotkey. Free for Windows 10 and 11.">
<meta property="og:url" content="https://example.com/">
<meta property="og:image" content="https://example.com/og/home.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="AudioTray tray menu listing headset and speakers">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F172A">
```
- Image: **1200×630**, under ~5 MB (aim < 300 KB), PNG or JPG, absolute URL, text large enough to read at thumbnail size.
- Discord uses `theme-color` for the embed stripe.
- Test with each platform's card validator or by pasting the link in a private Discord channel. Caches can last days; add `?v=2` to force refresh.

## Next.js 16: Metadata API

Not run — check before use.

```tsx
// app/layout.tsx
import type { Metadata } from "next";

export const metadata: Metadata = {
  metadataBase: new URL("https://example.com"),
  title: { default: "AudioTray – The right speakers for every app", template: "%s – AudioTray" },
  description: "Per-game colour profiles with one hotkey. Free for Windows 10 and 11.",
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "AudioTray", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};
```
```tsx
// app/blog/[slug]/page.tsx
import type { Metadata } from "next";
import { getPost } from "@/lib/posts";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: { type: "article", publishedTime: post.date, authors: ["Your Name"] },
  };
}
```
```tsx
// app/blog/[slug]/opengraph-image.tsx — auto-generated OG image per post
import { ImageResponse } from "next/og";
import { getPost } from "@/lib/posts";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OG({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        padding: 64, background: "linear-gradient(135deg, #0F172A, #1E293B)", color: "white", fontSize: 64, fontWeight: 800 }}>
        <div style={{ fontSize: 28, color: "#22C55E" }}>AudioTray blog</div>
        <div style={{ lineHeight: 1.1 }}>{post.title}</div>
        <div style={{ fontSize: 28, opacity: 0.7 }}>example.com</div>
      </div>
    ),
    size,
  );
}
```
```ts
// app/sitemap.ts
import type { MetadataRoute } from "next";
import { getAllPosts } from "@/lib/posts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://example.com";
  const posts = await getAllPosts();
  return [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${base}/pricing`, lastModified: new Date() },
    { url: `${base}/download`, lastModified: new Date() },
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: new Date(p.updated ?? p.date) })),
  ];
}
```
```ts
// app/robots.ts
import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/api/"] }],
    sitemap: "https://example.com/sitemap.xml",
  };
}
```

## Astro: head component + sitemap
```bash
npx astro add sitemap
```
```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
export default defineConfig({ site: "https://example.com", integrations: [sitemap()] });
```
```astro
---
// src/components/SEO.astro
interface Props { title: string; description: string; image?: string; type?: "website" | "article"; noindex?: boolean }
const { title, description, image = "/og/default.png", type = "website", noindex = false } = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site);
const ogImage = new URL(image, Astro.site);
---
<title>{title}</title>
<meta name="description" content={description} />
<link rel="canonical" href={canonical} />
{noindex && <meta name="robots" content="noindex, nofollow" />}
<meta property="og:type" content={type} />
<meta property="og:title" content={title} />
<meta property="og:description" content={description} />
<meta property="og:url" content={canonical} />
<meta property="og:image" content={ogImage} />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="sitemap" href="/sitemap-index.xml" />
```
`public/robots.txt`:
```text
User-agent: *
Allow: /
Sitemap: https://example.com/sitemap-index.xml
```
For generated OG images in Astro, use `satori` + `@resvg/resvg-js` in an endpoint (`src/pages/og/[slug].png.ts`), or a community package such as `astro-og-canvas`.

## Structured data (JSON-LD)
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "AudioTray",
  "operatingSystem": "Windows 10, Windows 11",
  "applicationCategory": "UtilitiesApplication",
  "description": "Per-app audio device switching with hotkeys.",
  "url": "https://example.com/",
  "downloadUrl": "https://example.com/download",
  "softwareVersion": "1.4.2",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
  "screenshot": "https://example.com/img/screenshot-1.png"
}
</script>
```
- Google's software app rich result needs `name`, `offers.price`, and either `aggregateRating` or `review`. **Only include ratings that are real and shown on the page** — fake reviews break Google's policies and consumer law (UK DMCC Act, EU Unfair Commercial Practices Directive, US FTC fake-review rule).
- For a game: `@type: "VideoGame"` with `gamePlatform`, `genre`.
- Home page: `Organization` with `name`, `url`, `logo`, `sameAs` (Discord, YouTube, GitHub).
- Blog posts: `BlogPosting` with `headline`, `datePublished`, `dateModified`, `author`, `image`.
- Docs: `BreadcrumbList`.
- Validate with Google's Rich Results Test and the Schema.org validator.
- FAQ rich results are limited to well-known government/health sites (since 2023) and HowTo results were removed; FAQ markup is harmless but won't show for you.

## Getting indexed
1. Deploy with the final domain; make sure production is not `noindex`.
2. **Google Search Console**: verify with a DNS TXT record (covers all subdomains), submit `sitemap.xml`, use "URL inspection → Request indexing" for key pages.
3. **Bing Webmaster Tools**: import from Search Console in one click; supports **IndexNow** for instant updates.
4. Get a few real links: your GitHub README, Discord server, Reddit launch post, Product Hunt, directories relevant to your niche.
5. Wait days to weeks. New domains are slow.

## AI search and answer engines
- AI search (Google AI Overviews, ChatGPT search, Perplexity, Copilot) still mostly reads normal, crawlable HTML. The same basics apply: clear headings, direct answers near the top, comparison tables, up-to-date facts with dates.
- Check `robots.txt` doesn't block crawlers you want (e.g. `OAI-SearchBot`, `PerplexityBot`, `Bingbot`). Blocking training bots (`GPTBot`, `Google-Extended`, `CCBot`) is a separate choice.
- `llms.txt` (a Markdown index for LLMs) is a community proposal; Google says it doesn't use it. Cheap to add for docs, don't expect ranking gains (**unverified** impact).

## Decision guide
| Situation | Do |
|---|---|
| Page shows "Discovered – currently not indexed" | Improve internal links to it, make it more substantial, request indexing |
| Duplicate pages (`?ref=`, trailing slash, `www`) | Canonical + 301 redirects to one version |
| Multilingual site | `hreflang` alternates per language + self-reference |
| SPA with no SSR | Prerender marketing pages or move them to Astro |
| Want ranking for "best X for Y" | Write the honest comparison page yourself, with a table and dates |

## Checklist
- [ ] Unique title + description on every page
- [ ] Canonical on every page; one host (www or apex)
- [ ] OG tags + 1200×630 image on every page, tested in Discord
- [ ] `sitemap.xml` + `robots.txt` live and submitted
- [ ] JSON-LD for the app/game, organisation, posts — validated
- [ ] 404 returns status 404, not 200
- [ ] Search Console + Bing set up, verified by DNS
- [ ] Pages render meaningful HTML without JavaScript
- [ ] Core Web Vitals pass on mobile

## Quick reference
| Tool | Use |
|---|---|
| Google Search Console | Indexing, queries, CWV report |
| Bing Webmaster Tools | Bing/AI search indexing, IndexNow |
| PageSpeed Insights | Field + lab CWV |
| Rich Results Test | Structured data |
| `site:example.com` search | Rough check of what's indexed |

## Generated OG images in Astro 7 (Satori + resvg)
Not run — check before use.
```bash
pnpm add satori @resvg/resvg-js
# pnpm 12: @resvg/resvg-js ships native binaries — add it to allowBuilds if install warns
```
```ts
// src/pages/og/[slug].png.ts — one PNG per blog post, built at build time
import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { readFile } from "node:fs/promises";

export const getStaticPaths: GetStaticPaths = async () =>
  (await getCollection("blog")).map((post) => ({ params: { slug: post.id }, props: { title: post.data.title } }));

const font = await readFile("./src/assets/fonts/Inter-Bold.ttf"); // Satori needs TTF/OTF/WOFF, not WOFF2

export const GET: APIRoute = async ({ props }) => {
  const svg = await satori(
    {
      type: "div",
      props: {
        style: { width: 1200, height: 630, display: "flex", flexDirection: "column", justifyContent: "space-between",
                 padding: 64, background: "linear-gradient(135deg, #0F172A, #312E81)", color: "white", fontFamily: "Inter" },
        children: [
          { type: "div", props: { style: { fontSize: 28, color: "#A5B4FC" }, children: "Streakly blog" } },
          { type: "div", props: { style: { fontSize: 64, fontWeight: 700, lineHeight: 1.1 }, children: props.title } },
          { type: "div", props: { style: { fontSize: 28, opacity: 0.7 }, children: "streakly.example" } },
        ],
      },
    },
    { width: 1200, height: 630, fonts: [{ name: "Inter", data: font, weight: 700, style: "normal" }] },
  );
  const png = new Resvg(svg).render().asPng();
  return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" } });
};
```
The object syntax above is what Satori accepts without JSX; in a `.tsx` endpoint you can write JSX instead. In Next.js use `next/og` (shown earlier), which wraps the same engine.

## Moving or renaming URLs without losing rankings
1. Keep a spreadsheet: old URL → new URL, one row each.
2. Add **301** redirects for every row (`_redirects`, `netlify.toml`, or `redirects` in `astro.config.mjs`). Avoid chains (A → B → C).
3. Update internal links and the sitemap to the new URLs; canonicals point to the new URLs.
4. Keep redirects for at least a year (Google's guidance is "as long as possible").
5. In Search Console, watch Pages → "Page with redirect" and "Not found (404)" for two to four weeks.

## IndexNow (Bing, Yandex, Seznam, Naver)
Tell participating engines about changed URLs immediately. Google does not use IndexNow.
```ts
// scripts/indexnow.ts — run after deploy with the changed URLs. Not run — check before use.
const key = process.env.INDEXNOW_KEY!;            // also published as https://streakly.example/<key>.txt
const urls = process.argv.slice(2);
await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: "streakly.example", key, keyLocation: `https://streakly.example/${key}.txt`, urlList: urls }),
});
```
The key is not a secret (it is published), but keep it in an env var so it is set once per environment. Cloudflare can also send IndexNow automatically ("Crawler Hints").

## Video and image search
- The landing page's hero video can get a `VideoObject` JSON-LD block (`name`, `description`, `thumbnailUrl`, `uploadDate`, `contentUrl` or `embedUrl`, `duration` like `PT45S`). Google needs the video to be the main content of the page to show it as a video result, so this mostly helps a dedicated `/demo` or `/tour` page.
- Name screenshot files meaningfully (`streakly-weekly-streaks-iphone.avif`, not `img_0042.avif`), add real `alt` text, and include them in the page's HTML (not only in CSS backgrounds).

## Weekly 15-minute SEO routine
| Check | Where | Act on |
|---|---|---|
| Queries with impressions but CTR under 2% | Search Console → Performance | Rewrite title/description to match the query |
| Queries ranking 8–20 | Same | Add a section that answers that query; link to it internally |
| New "Not indexed" pages | Search Console → Pages | Fix noindex/canonical/thin content |
| Core Web Vitals regressions | Search Console → Core Web Vitals | See [[Web Performance and Core Web Vitals]] |
| Broken outbound links | A link checker in CI (`lychee`) | Fix or remove |

## Worked example
**Goal:** get the Astro site of Streakly, an example habit-tracker app (iPhone, Android and web), found for searches like "habit tracker app with streaks", "Habitica alternative without the game" and "Loop Habit Tracker for iPhone", with good previews when shared on Reddit and Discord.

Not run — check before use.

**Step 1 — map intents to pages.** One page per search intent, not one page for everything.

| Search intent | Page | Title (≤ 60 chars) |
|---|---|---|
| Brand | `/` | `Streakly – Simple habit tracker with streaks` |
| Category | `/habit-tracker-app` | `Habit Tracker App for iPhone, Android and Web – Streakly` |
| Comparison | `/compare/habitica` | `Streakly vs Habitica: Habits Without the Game Layer` |
| Comparison | `/compare/loop` | `Streakly vs Loop Habit Tracker: Same Idea, Every Device` |
| Trust | `/privacy` | `How Streakly Handles Your Data – Streakly` |
| Buying | `/pricing` | `Streakly Pricing – Free, or Pro Once a Year` |

Comparison pages must be honest and dated ("checked 2026-11-28"), list where the competitor is better, and avoid using competitors' logos as if endorsed. Comparative-advertising rules apply wherever you sell (UK CAP Code, EU Comparative Advertising Directive, US FTC guidance) ([[Legal and Ops for Indie Software]]).

**Step 2 — one SEO component** (the `SEO.astro` above) used by every page through the layout, with `title`, `description`, `image` and `noindex` props. Account, checkout-success and search pages pass `noindex`.

**Step 3 — JSON-LD for a paid app** on `/` and `/pricing`:
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Streakly",
  "operatingSystem": "iOS, Android, Web",
  "applicationCategory": "HealthApplication",
  "softwareVersion": "2.4.1",
  "offers": [
    { "@type": "Offer", "name": "Free", "price": "0", "priceCurrency": "USD" },
    { "@type": "Offer", "name": "Pro yearly", "price": "19.99", "priceCurrency": "USD" }
  ],
  "publisher": { "@type": "Organization", "name": "YOUR_COMPANY_NAME", "url": "https://streakly.example" }
}
</script>
```
`HealthApplication` is one of the `applicationCategory` values Google lists (others include `SecurityApplication`, `UtilitiesApplication`, `GameApplication`); use one `Offer` per currency or region if you price locally. Add `aggregateRating` only when you show real reviews on the page.

**Step 4 — OG images.** Use the Satori endpoint for blog posts and hand-made 1200×630 cards for `/`, `/pricing` and each comparison page (product shot + one line of text).

**Step 5 — robots and AI crawlers.** Allow search crawlers including `OAI-SearchBot`, `PerplexityBot` and `Bingbot`; decide separately on training bots. Add `/llms.txt` listing the docs pages — cheap, impact **unverified**.

**Step 6 — submit.** Verify the domain in Search Console with a DNS TXT record, submit `sitemap-index.xml`, import into Bing Webmaster Tools, and run the IndexNow script on each deploy.

**Step 7 — earn the first links.** A launch post in relevant communities following their rules (e.g. r/productivity), Product Hunt, AlternativeTo listing, and a well-sourced article on how habits form that others want to cite.

**Step 8 — review in four weeks** with the weekly routine table.

## Pitfalls
- **Satori with a WOFF2 font** — it fails; use TTF/OTF/WOFF.
- **Comparison pages that misstate a competitor** — legal risk and lost trust. Date every claim.
- **Redirect chains after a redesign** — each hop wastes crawl budget and slows users. Point old URLs straight at the final URL.
- **Same title on every page** (often the framework default). Use a template with per-page titles.
- **`noindex` left on from staging.** Check `curl -I` and the HTML before launch.
- **OG image path relative** (`/og.png`) — some crawlers need absolute URLs. Set `metadataBase` / `Astro.site`.
- **Keyword stuffing and AI-generated filler pages** — Google's spam policies target "scaled content abuse".
- **Marking up content that isn't visible** (ratings, prices) — manual action risk.
- **Blocking CSS/JS in robots.txt** — Google can't render the page.

## FAQ
**How long until a new site ranks?** Expect weeks for branded searches and months for competitive terms. Links from your own channels (GitHub, Discord, YouTube descriptions) speed up discovery.

**Should I blog for SEO?** Only if the posts answer real searches your buyers make (how-tos, comparisons, release notes with substance). A changelog alone rarely ranks.

**Do meta keywords matter?** No. Google ignores the `keywords` meta tag. Spend the time on titles and content.

**Is an Astro static site better for SEO than Next.js?** Both are fine if HTML is server-rendered. Astro's lower JavaScript usually makes Core Web Vitals easier to pass.

**Can I get star ratings in search for my app?** Only with genuine reviews shown on the page plus `aggregateRating` markup, and Google decides whether to show them. Never invent ratings.

**What about subdomain vs subfolder for docs and blog?** Subfolders (`/docs`, `/blog`) keep authority on one host and are simpler. Use a subdomain only when a different platform must host it.

**Should I block AI crawlers?** Block training crawlers if you want; do not block AI search crawlers if you want to appear in AI answers. They are separate user agents.

**Does `hreflang` matter for a single-language, single-region site?** No. Add it only when you publish translated or region-specific pages ([[Localising the Store Page and Pricing]]).

## What great looks like
Technical SEO is done when an automated check and a quick manual pass both come back clean:
- [ ] `curl -s https://example.com/page | grep -E "<title>|canonical|og:image|application/ld\+json"` shows a unique title, an absolute self-canonical, an absolute OG image and valid JSON-LD **in the raw HTML** (no JavaScript needed).
- [ ] Every indexable URL returns **200**, is in the sitemap, has exactly one canonical pointing at itself, and is linked from at least one other page.
- [ ] Non-canonical variants (`http`, `www`/apex, trailing slash, `?utm_`) **301** to the canonical or declare it.
- [ ] Unknown URLs return a real **404 status** with a helpful page (search + top links), not a 200 "soft 404".
- [ ] Preview, staging and account pages are `noindex` (header or meta) and never in the sitemap.
- [ ] Rich Results Test passes for each JSON-LD type used; values match what is visible on the page.
- [ ] OG card renders correctly in at least Discord, Slack and one of X/Reddit/LinkedIn.
- [ ] Core Web Vitals "good" on mobile; headings form a logical outline (one `h1`, no skipped levels).
- [ ] Search Console and Bing Webmaster verified by DNS; sitemap submitted; no "Page indexing" errors on key URLs.

## SvelteKit 3: head, sitemap and robots
Not run — check before use.
```svelte
<!-- src/lib/Seo.svelte -->
<script lang="ts">
  import { page } from "$app/state";              // SvelteKit 3: $app/stores is removed
  let { title, description, image = "/og/default.png", noindex = false }:
    { title: string; description: string; image?: string; noindex?: boolean } = $props();
  const origin = "https://example.com";
  const canonical = $derived(new URL(page.url.pathname, origin).href);
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonical} />
  {#if noindex}<meta name="robots" content="noindex" />{/if}
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonical} />
  <meta property="og:image" content={new URL(image, origin).href} />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>
```
```ts
// src/routes/sitemap.xml/+server.ts — prerendered at build
export const prerender = true;
const origin = "https://example.com";
const pages = ["", "pricing", "features", "blog"];   // plus dynamic slugs from your content source

export function GET() {
  const urls = pages.map((p) => `<url><loc>${origin}/${p}</loc></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { "content-type": "application/xml" } });
}
```
SvelteKit 3 deprecates the `json`/`text` helpers in favour of plain `Response`, as above. Put `robots.txt` in `static/`.

## Multilingual sites: hreflang done right
Each language version lists **all** versions including itself, plus `x-default`. Missing return links make Google ignore the set.
```tsx
// Next.js 16: app/[lang]/pricing/page.tsx — Not run — check before use.
import type { Metadata } from "next";
const langs = ["en", "de", "fr"] as const;

export async function generateMetadata({ params }: { params: Promise<{ lang: (typeof langs)[number] }> }): Promise<Metadata> {
  const { lang } = await params;
  return {
    alternates: {
      canonical: `/${lang}/pricing`,
      languages: { ...Object.fromEntries(langs.map((l) => [l, `/${l}/pricing`])), "x-default": "/en/pricing" },
    },
  };
}
```
- Use language (`de`) or language-region (`en-GB`, `en-US`) codes only when the content really differs (prices, spelling, legal text).
- Never auto-redirect by IP or `Accept-Language` without a visible switcher; Googlebot crawls mostly from the US and would only ever see one language.
- Translate titles, descriptions, OG images and slugs where sensible; see [[Localisation Layout - RTL and Text Expansion]].

## Pagination, filters and search pages
| Page kind | Index? | Canonical | Notes |
|---|---|---|---|
| Paginated list `/blog?page=2` | Yes | Self (page 2 → page 2), not page 1 | Plain `<a href>` links between pages; `rel=prev/next` is no longer used by Google |
| Sort order `?sort=price` | No | Unsorted URL | Or block crawl of the parameter via robots.txt if it explodes |
| Useful filter landing `/servers/minecraft` | Yes | Self | Give it unique intro text and a title; it is a real page |
| Combinatorial filters `?tag=a&tag=b&os=mac` | No | Base list | `noindex, follow` or link with `rel="nofollow"` to save crawl budget |
| Internal site search `/search?q=` | No | — | `noindex`; never put it in the sitemap |
| Infinite scroll | Only if paginated URLs exist behind it | Self per page | Load "page 2" at a real URL so crawlers can reach it |

## Breadcrumbs and FAQ markup generators
Not run — check before use.
```ts
// lib/jsonld.ts — build JSON-LD from data you already render
export function breadcrumbs(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
  };
}
export function jsonLdScript(data: object) {
  // Escape "<" so a value containing "</script>" cannot break out of the tag (XSS)
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
// <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbs([...]))} />
```
The `<` escape matters whenever any value comes from users or a CMS.

## JavaScript-heavy apps and indexing
- Google renders JavaScript, but in a second wave that can lag; other crawlers (many AI and social bots) often do not run JavaScript at all. Anything that must be found — titles, OG tags, main copy, links — belongs in the server HTML.
- **Soft 404s:** a client-rendered "Not found" message on a 200 response gets reported as a soft 404. Return real 404 status from the server (`notFound()` in Next.js, `error(404, "Not found")` in SvelteKit 3, `return new Response(null, { status: 404 })` or `Astro.rewrite("/404")` in Astro).
- **Links must be `<a href>`**. `onClick={() => router.push()}` on a `div` is invisible to crawlers and to keyboard users.
- **Lazy content behind tabs and accordions** is fine if it is in the HTML; content fetched only after a click is not indexed.

## Second worked example: a browser extension's website
**Goal:** the site for an example Chrome/Firefox/Edge extension that saves and groups tabs. Most installs come from the Chrome Web Store, so the website's job is to rank for problem searches ("too many tabs chrome", "save tab groups firefox"), send people to the right store, and host docs and the privacy policy the stores require. Build and store rules are in [[Browser Extensions Build Guide]].

Not run — check before use.

**Step 1 — intent map.**
| Intent | Page | Title |
|---|---|---|
| Problem | `/guides/too-many-tabs` | `Too Many Tabs Open? 5 Ways to Tame Chrome (2026)` |
| Feature | `/features/tab-groups-sync` | `Sync Tab Groups Between Chrome and Firefox – TabNest` |
| Store bridge | `/install` | `Install TabNest for Chrome, Firefox or Edge` |
| Trust (required by stores) | `/privacy` | `TabNest Privacy Policy – What the Extension Can See` |

**Step 2 — browser-aware install button** (same idea as the OS-aware download button in [[Landing Pages That Sell an App]]): detect Firefox and Edge from `navigator.userAgentData?.brands` with a user-agent fallback, link to the matching store listing, and always show the other two as text links.

**Step 3 — structured data.** `BrowserApplication` is one of Google's documented `applicationCategory` values:
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "TabNest",
  "applicationCategory": "BrowserApplication",
  "operatingSystem": "Chrome, Firefox, Edge",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
  "installUrl": "https://example.com/install"
}
```
Do not copy the store's star rating into `aggregateRating` unless the reviews are shown on your page.

**Step 4 — the privacy page is an SEO asset.** Searches like "is TabNest safe" land there. List each permission the extension requests, why, and what never leaves the device; keep it consistent with the store's data-disclosure form.

**Step 5 — link both ways.** Store listings link to the site (support URL, privacy URL, homepage); the site links to each store. Use UTM parameters on site → store links (`?utm_source=site`) so store analytics can separate them, and keep the canonical clean.

**Step 6 — content cadence.** One genuinely useful guide a month aimed at a problem search, each linking to the relevant feature page. Measure in Search Console which guides earn store clicks.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Same `<title>` and description on every page from the root layout | Template title + per-page `generateMetadata` / props |
| Relative `og:image` and canonical URLs | Absolute URLs (`metadataBase`, `Astro.site`, an `origin` constant) |
| Canonical on page 2 of a list pointing to page 1 | Self-canonical on each page |
| `aggregateRating` with invented numbers "for the rich result" | Only real reviews visible on the page; fake ratings break Google policy and consumer law |
| Generating hundreds of near-identical location or "X vs Y" pages | Scaled content abuse; write fewer, genuinely useful pages |
| `robots.txt` `Disallow: /` copied from staging | Separate config per environment; check production after deploy |
| Hiding text from users but showing it to crawlers | Cloaking — manual action risk |
| JSON-LD injected without escaping `<` | Escape as in the helper above |
| Using `noindex` and `Disallow` on the same URL | A disallowed URL's `noindex` is never seen; allow the crawl and use `noindex` |

## More FAQ
**Trailing slash or not?** Either, consistently. Configure the framework (`trailingSlash` in Next.js and Astro) and the host to match, and 301 the other form.

**Does page speed beat content?** No. Relevant, useful content wins; speed is a tie-breaker and a conversion factor. Fix both, content first.

**Should I disavow spammy links?** Rarely. Google ignores most spam links. Use the disavow tool only after a manual action for unnatural links.

**How do I get site links or a search box under my result?** You cannot request them; clear navigation and a strong home page help. The sitelinks search box was retired by Google in 2024.

**My SPA dashboard is behind a login. Does it need SEO?** No — `noindex` the app, keep the marketing pages on a separate, server-rendered site or route group.

**How do I check what Google actually rendered?** Search Console → URL Inspection → "View crawled page" (HTML and screenshot) and "Test live URL".

## Unverified / changes fast
- Satori font format support (no WOFF2) and the object syntax: as of Satori 0.1x, **unverified** for the latest version.
- IndexNow endpoint and Cloudflare Crawler Hints behaviour: **unverified** 2026-11-28.
- `SecurityApplication` showing as a rich-result category: schema.org value is valid; Google display **unverified**.
- Google's handling of AI-generated content and AI Overviews traffic effects change often.
- `llms.txt` usefulness: **unverified**.
- Crawler user-agent names for AI products change; check each vendor's docs.
- Rich result eligibility rules: check Google Search Central before relying on them.
- Google retiring the sitelinks search box (2024) and ignoring `rel=prev/next`: from memory of Search Central announcements, **unverified** 2026-12-01.
- `BrowserApplication` as a Google-recognised `applicationCategory`: listed in Google's software-app docs as remembered, **unverified**.
- SvelteKit 3 `error(404, "Not found")` string-argument requirement: from the migration guide 2026-12-01.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — Google spam policies, ad and review rules.
- [[Standards, RFCs and Specs Every App Developer Meets]] — Open Graph, schema.org, robots.txt (RFC 9309).
- [[Template - Astro Marketing Site]] — Build Kit starter with the SEO component and sitemap wired.
- [[Template - Next.js SaaS App]] — Metadata API and `opengraph-image` setup.
- [[Blogs, Newsletters and Communities]] — where to post launches for first links.
- Google Search Central docs: https://developers.google.com/search/docs — indexing, structured data, spam policies.
- schema.org SoftwareApplication: https://schema.org/SoftwareApplication — property list.
- IndexNow: https://www.indexnow.org — protocol and participating engines.
- [[Browser Extensions Build Guide]] — store listing rules that the extension site must match.
- [[Sleek Landing Page and Marketing Site References]] — how ranking marketing sites structure headings and copy.

## Sources
- https://www.indexnow.org — protocol, Google not participating (checked from memory 2026-11-28, **unverified**)
- https://developers.google.com/search/docs/fundamentals/seo-starter-guide — basics (checked 2026-11)
- https://developers.google.com/search/docs/appearance/structured-data/software-app — SoftwareApplication requirements (checked 2026-11)
- https://developers.google.com/search/blog/2023/08/howto-faq-changes — FAQ/HowTo rich result limits
- https://nextjs.org/docs/app/getting-started/metadata-and-og-images — Metadata API, `next/og` (checked 2026-11)
- https://docs.astro.build/en/guides/integrations-guide/sitemap/ — Astro sitemap (checked 2026-11)
- https://ogp.me — Open Graph protocol
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — `$app/state` replaces `$app/stores`; `json`/`text` helpers deprecated; `error()` needs a string message (checked 2026-12-01)
- https://developers.google.com/search/docs/specialty/international/localized-versions — hreflang rules and `x-default` (checked from memory 2026-12-01, **unverified**)
- https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading — pagination guidance (checked from memory, **unverified**)

## Related
- [[Internationalisation for Websites and Web Apps]] (added 2026-12-01)
- [[Web Development MOC]] · [[Web Performance and Core Web Vitals]] · [[Landing Pages That Sell an App]]
- [[Marketing a PC Utility]] · [[Building an Audience Before Launch]] · [[Static Sites, Docs and Blogs]]
