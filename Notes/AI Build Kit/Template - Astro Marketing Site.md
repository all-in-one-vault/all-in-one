---
created: 2026-11-28
updated: 2026-12-02
verified: 2026-11-28
tags: [buildkit, template, astro, tailwindcss, seo, blog, docs, cloudflare]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "Complete copy-paste Astro marketing site: landing page, blog and docs from content collections, Tailwind v4, SEO head with Open Graph and JSON-LD, sitemap, RSS, robots.txt, opt-in privacy-friendly analytics, and Cloudflare deploy. Written for Astro 7.4 (current on npm), with the pins to stay on Astro 6.4."
use-when: ["building the website that sells one of your apps", "an AI needs every file for an Astro landing page + blog + docs", "adding SEO, sitemap, RSS and OG tags to an Astro site", "deploying a static Astro site to Cloudflare", "deciding between Astro 6 and Astro 7 for a new site"]
stack: [astro, typescript, tailwindcss, mdx, cloudflare-pages, cloudflare-workers, pnpm]
level: beginner
---

# Template - Astro Marketing Site

> [!summary] TL;DR
> - **Version note:** Astro **7.0 shipped on 2026-06-22**; npm `latest` on 2026-11-28 is **7.4.13** (Node `>=22.23.4`). The last 6.x is **6.4.8**. This template targets Astro 7; the same files work on 6.4 with the pins in [[#Staying on Astro 6]]. Vault notes that call Astro 6 "current" are out of date on this point.
> - **Shape:** one static Astro project: `/` landing page, `/blog` and `/docs` from two **content collections** (`src/content.config.ts`, `glob()` loader, Zod schemas), shared `BaseHead.astro` for all SEO tags.
> - **Styling:** Tailwind v4 through `@tailwindcss/vite` (no `tailwind.config.js`), `@tailwindcss/typography` for article bodies.
> - **SEO:** `site` set in config → canonical URLs, `@astrojs/sitemap`, `rss.xml`, `robots.txt`, OG/Twitter tags, JSON-LD. Analytics is opt-in by env var (Plausible or Cloudflare Web Analytics, no cookies).
> - **Deploy:** `pnpm build` → `dist/` → Cloudflare (Workers static assets with `wrangler deploy`, or Pages with `wrangler pages deploy dist`). No adapter needed while the site is static.

## Use this note when
- You need the marketing site, blog and docs for an app, fast, and want it to score well on Core Web Vitals.
- An AI is building the site: hand it this note and say "create these files exactly, then change the copy".

Read instead:
- Astro vs Next.js vs plain HTML → [[Choosing a Web Stack in 2026]].
- Writing the page copy, pricing table and CTA → [[Landing Pages That Sell an App]].
- Big docs site with search, versioning and i18n → [[Static Sites, Docs and Blogs]] (Starlight).
- SEO detail (titles, structured data, Search Console) → [[SEO and Metadata]].
- Analytics and consent law → [[Web Analytics, Privacy and Cookie Consent]].
- Full walkthrough from domain to launch → [[Build a Website Start to Finish]].
- The app itself → [[Template - Next.js SaaS App]] at `app.example.com`.

## File tree

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```text
my-site/
├─ .gitignore
├─ astro.config.mjs
├─ package.json
├─ pnpm-workspace.yaml          (pnpm 11+: which packages may run install scripts)
├─ tsconfig.json
├─ wrangler.jsonc
├─ public/
│  ├─ favicon.svg
│  ├─ og-default.png            (1200×630, make it in Figma/Canva)
│  └─ _headers                  (Cloudflare security + cache headers)
└─ src/
   ├─ content.config.ts
   ├─ consts.ts
   ├─ styles/global.css
   ├─ components/
   │  ├─ Analytics.astro
   │  ├─ BaseHead.astro
   │  ├─ Footer.astro
   │  ├─ Header.astro
   │  └─ PricingCard.astro
   ├─ layouts/
   │  ├─ BaseLayout.astro
   │  └─ ArticleLayout.astro
   ├─ content/
   │  ├─ blog/
   │  │  └─ launch-day.md
   │  └─ docs/
   │     ├─ getting-started.md
   │     └─ guides/
   │        └─ keyboard-shortcuts.mdx
   └─ pages/
      ├─ index.astro
      ├─ 404.astro
      ├─ privacy.astro
      ├─ rss.xml.ts
      ├─ robots.txt.ts
      ├─ blog/
      │  ├─ index.astro
      │  └─ [...slug].astro
      └─ docs/
         ├─ index.astro
         └─ [...slug].astro
```

## Create, run, test, deploy

Not run — check before use.

```powershell
# Node 22.23+ (or 24 LTS). Check: node -v
pnpm create astro@latest my-site -- --template minimal --typescript strict --install --git
cd my-site
pnpm astro add mdx sitemap --yes
pnpm add tailwindcss@^4.3.5 @tailwindcss/vite@^4.3.5 @astrojs/rss@^4.0.19
pnpm add -D @tailwindcss/typography@^0.5.20 @astrojs/check@^0.9.12 typescript@^6.0.3 wrangler@^4.169.0
pnpm approve-builds esbuild workerd   # pnpm 11+ blocks install scripts until approved (Astro 6 also needs sharp)

pnpm dev            # http://localhost:4321
pnpm check          # astro check: types + content schema errors
pnpm build          # static output in dist/
pnpm preview        # serve dist/ locally

# Deploy option A: Cloudflare Workers static assets (Cloudflare's current default)
pnpm wrangler login
pnpm wrangler deploy

# Deploy option B: Cloudflare Pages direct upload
pnpm wrangler pages project create my-site --production-branch main
pnpm wrangler pages deploy dist --project-name my-site

# Or connect the Git repo in the Cloudflare dashboard:
#   build command: pnpm build   output: dist   env: NODE_VERSION=24
```

## Root config files

### package.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "name": "my-site",
  "type": "module",
  "version": "0.1.0",
  "private": true,
  "engines": { "node": ">=22.23.4" },
  "scripts": {
    "dev": "astro dev",
    "build": "astro check && astro build",
    "preview": "astro preview",
    "check": "astro check",
    "deploy": "astro build && wrangler deploy",
    "deploy:pages": "astro build && wrangler pages deploy dist --project-name my-site"
  },
  "dependencies": {
    "@astrojs/mdx": "^8.1.6",
    "@astrojs/rss": "^4.0.19",
    "@astrojs/sitemap": "^3.7.6",
    "@tailwindcss/vite": "^4.3.5",
    "astro": "^7.4.13",
    "tailwindcss": "^4.3.5"
  },
  "devDependencies": {
    "@astrojs/check": "^0.9.12",
    "@tailwindcss/typography": "^0.5.20",
    "typescript": "^6.0.3",
    "wrangler": "^4.169.0"
  }
}
```

`@astrojs/mdx` 8.x lists `@astrojs/markdown-remark` and `@astrojs/markdown-satteri` as peers; `astro` 7 already depends on satteri, and the remark peer is marked **optional** (checked 2026-11-28: the build passes without it). Add `@astrojs/markdown-remark` only if you switch `markdown.processor` back to remark.

### pnpm-workspace.yaml

pnpm 11+ refuses to finish `pnpm install` (`ERR_PNPM_IGNORED_BUILDS`) until packages with install scripts are approved. `pnpm approve-builds esbuild workerd` writes this file for you; on Astro 6 add `sharp: true` too.

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```yaml
allowBuilds:
  esbuild: true
  workerd: true
```

pnpm may also add a `minimumReleaseAgeExclude:` list here when a pinned version is less than a day old (it did for `wrangler@4.169.0`); that is safe to keep or delete later.

### astro.config.mjs

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```js
// @ts-check
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";

export default defineConfig({
  site: "https://example.com", // REQUIRED for canonical URLs, sitemap and RSS
  trailingSlash: "ignore",
  build: { format: "directory" },
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  integrations: [
    mdx(),
    sitemap({
      // /docs/ is only a redirect page, so keep it out too
      filter: (page) => !page.endsWith("/404/") && !page.endsWith("/docs/") && !page.includes("/drafts/"),
    }),
  ],
  env: {
    schema: {
      PUBLIC_PLAUSIBLE_DOMAIN: envField.string({ context: "client", access: "public", optional: true }),
      PUBLIC_CF_BEACON_TOKEN: envField.string({ context: "client", access: "public", optional: true }),
      PUBLIC_APP_URL: envField.string({ context: "client", access: "public", default: "https://app.example.com" }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
```

### tsconfig.json

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"],
  "compilerOptions": {
    "noUncheckedIndexedAccess": true,
    "paths": { "@/*": ["./src/*"] }
  }
}
```

### wrangler.jsonc (Workers static assets)

Built with Node 26 on 2026-11-28 (accepted by `wrangler deploy --dry-run`, not deployed).

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "my-site",
  "compatibility_date": "2026-11-01",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "404-page",
    "html_handling": "auto-trailing-slash"
  }
}
```

Not needed for option B (Pages direct upload).

### public/_headers

Cloudflare reads this file for both Pages and Workers static assets.

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```text
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

### .gitignore

Not run — check before use.

```text
node_modules/
dist/
.astro/
.wrangler/
.env
.env.*
!.env.example
```

### public/favicon.svg

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#4f46e5"/><path d="M9 22 16 8l7 14h-4l-3-6-3 6z" fill="#fff"/></svg>
```

## Source files

### src/consts.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
export const SITE = {
  name: "MyApp",
  tagline: "The fastest way to do the one thing.",
  description: "MyApp is a small Windows tool that does the one thing in seconds.",
  author: "Your Name",
  twitter: "@yourhandle",
  locale: "en_GB",
  ogImage: "/og-default.png",
} as const;

export const NAV = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
  { href: "/blog", label: "Blog" },
] as const;
```

### src/content.config.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      title: z.string().max(70),
      description: z.string().max(160),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      heroImage: image().optional(),
      tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false),
    }),
});

const docs = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/docs" }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(160),
    section: z.string().default("Getting started"),
    order: z.number().default(100),
  }),
});

export const collections = { blog, docs };
```

Entry `id`s come from the file path without extension: `getting-started`, `guides/keyboard-shortcuts`.

### src/styles/global.css

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```css
@import "tailwindcss";
@plugin "@tailwindcss/typography";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif;
  --color-brand-50: oklch(0.97 0.02 275);
  --color-brand-500: oklch(0.55 0.22 275);
  --color-brand-600: oklch(0.49 0.22 275);
  --color-brand-700: oklch(0.42 0.2 275);
}

@layer base {
  html {
    scroll-behavior: smooth;
  }
  body {
    @apply bg-white text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-100;
  }
  :focus-visible {
    @apply outline-2 outline-offset-2 outline-brand-500;
  }
}
```

Brand colour = `#4f46e5`-ish indigo; swap the `--color-brand-*` values. See [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

### src/components/BaseHead.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import "@/styles/global.css";
import { SITE } from "@/consts";

interface Props {
  title?: string;
  description?: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: Date;
  noindex?: boolean;
}

const {
  title,
  description = SITE.description,
  image = SITE.ogImage,
  type = "website",
  publishedTime,
  noindex = false,
} = Astro.props;

const fullTitle = title ? `${title} · ${SITE.name}` : `${SITE.name} — ${SITE.tagline}`;
const canonical = new URL(Astro.url.pathname, Astro.site);
const ogImage = new URL(image, Astro.site);

const jsonLd =
  type === "article"
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: title,
        description,
        image: ogImage.href,
        datePublished: publishedTime?.toISOString(),
        author: { "@type": "Person", name: SITE.author },
        mainEntityOfPage: canonical.href,
      }
    : {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: SITE.name,
        description,
        operatingSystem: "Windows 10, Windows 11",
        applicationCategory: "UtilitiesApplication",
        offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
      };
---

<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="sitemap" href="/sitemap-index.xml" />
<link rel="alternate" type="application/rss+xml" title={`${SITE.name} blog`} href={new URL("rss.xml", Astro.site)} />
<meta name="generator" content={Astro.generator} />

<title>{fullTitle}</title>
<meta name="description" content={description} />
<link rel="canonical" href={canonical} />
{noindex && <meta name="robots" content="noindex" />}

<meta property="og:type" content={type} />
<meta property="og:site_name" content={SITE.name} />
<meta property="og:locale" content={SITE.locale} />
<meta property="og:title" content={fullTitle} />
<meta property="og:description" content={description} />
<meta property="og:url" content={canonical} />
<meta property="og:image" content={ogImage} />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
{publishedTime && <meta property="article:published_time" content={publishedTime.toISOString()} />}

<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:site" content={SITE.twitter} />
<meta name="twitter:title" content={fullTitle} />
<meta name="twitter:description" content={description} />
<meta name="twitter:image" content={ogImage} />

<script type="application/ld+json" set:html={JSON.stringify(jsonLd)} />
```

### src/components/Analytics.astro

Renders nothing unless an env var is set. Both options are cookie-less; check your own consent needs in [[Web Analytics, Privacy and Cookie Consent]].

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { PUBLIC_CF_BEACON_TOKEN, PUBLIC_PLAUSIBLE_DOMAIN } from "astro:env/client";
const isProd = import.meta.env.PROD;
---

{isProd && PUBLIC_PLAUSIBLE_DOMAIN && (
  <script is:inline defer data-domain={PUBLIC_PLAUSIBLE_DOMAIN} src="https://plausible.io/js/script.js"></script>
)}
{isProd && PUBLIC_CF_BEACON_TOKEN && (
  <script
    is:inline
    defer
    src="https://static.cloudflareinsights.com/beacon.min.js"
    data-cf-beacon={JSON.stringify({ token: PUBLIC_CF_BEACON_TOKEN })}
  ></script>
)}
```

### src/components/Header.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { PUBLIC_APP_URL } from "astro:env/client";
import { NAV, SITE } from "@/consts";
const path = Astro.url.pathname;
---

<header class="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
  <nav class="mx-auto flex max-w-6xl items-center justify-between px-6 py-3" aria-label="Main">
    <a href="/" class="flex items-center gap-2 font-semibold">
      <img src="/favicon.svg" alt="" width="24" height="24" />
      {SITE.name}
    </a>
    <ul class="hidden items-center gap-6 text-sm md:flex">
      {NAV.map((item) => (
        <li>
          <a
            href={item.href}
            class:list={["hover:text-brand-600", path.startsWith(item.href) && "text-brand-600"]}
            aria-current={path.startsWith(item.href) ? "page" : undefined}
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
    <a href={PUBLIC_APP_URL} class="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
      Download
    </a>
  </nav>
</header>
```

### src/components/Footer.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { SITE } from "@/consts";
const year = new Date().getFullYear();
---

<footer class="border-t border-slate-200 py-10 text-sm text-slate-500 dark:border-slate-800">
  <div class="mx-auto flex max-w-6xl flex-col gap-4 px-6 sm:flex-row sm:justify-between">
    <p>© {year} {SITE.name}.</p>
    <ul class="flex gap-6">
      <li><a href="/docs" class="hover:text-slate-900 dark:hover:text-white">Docs</a></li>
      <li><a href="/blog" class="hover:text-slate-900 dark:hover:text-white">Blog</a></li>
      <li><a href="/privacy" class="hover:text-slate-900 dark:hover:text-white">Privacy</a></li>
      <li><a href="/rss.xml" class="hover:text-slate-900 dark:hover:text-white">RSS</a></li>
    </ul>
  </div>
</footer>
```

### src/components/PricingCard.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
interface Props {
  name: string;
  price: string;
  period?: string;
  features: string[];
  cta: { label: string; href: string };
  highlighted?: boolean;
}
const { name, price, period = "", features, cta, highlighted = false } = Astro.props;
---

<div
  class:list={[
    "flex flex-col rounded-2xl border p-8",
    highlighted ? "border-brand-500 shadow-lg ring-1 ring-brand-500" : "border-slate-200 dark:border-slate-800",
  ]}
>
  <h3 class="text-lg font-semibold">{name}</h3>
  <p class="mt-4">
    <span class="text-4xl font-bold">{price}</span>
    {period && <span class="text-slate-500"> {period}</span>}
  </p>
  <ul class="mt-6 flex-1 space-y-2 text-sm">
    {features.map((f) => <li class="flex gap-2"><span aria-hidden="true">✓</span>{f}</li>)}
  </ul>
  <a
    href={cta.href}
    class:list={[
      "mt-8 rounded-lg px-4 py-2 text-center font-medium",
      highlighted ? "bg-brand-600 text-white hover:bg-brand-700" : "border border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900",
    ]}
  >
    {cta.label}
  </a>
</div>
```

### src/layouts/BaseLayout.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import Analytics from "@/components/Analytics.astro";
import BaseHead from "@/components/BaseHead.astro";
import Footer from "@/components/Footer.astro";
import Header from "@/components/Header.astro";

type Props = {
  title?: string;
  description?: string;
  image?: string;
  type?: "website" | "article";
  publishedTime?: Date;
  noindex?: boolean;
};
const props = Astro.props;
---

<!doctype html>
<html lang="en-GB">
  <head>
    <BaseHead {...props} />
    <Analytics />
  </head>
  <body class="flex min-h-dvh flex-col">
    <a href="#main" class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4">Skip to content</a>
    <Header />
    <main id="main" class="flex-1">
      <slot />
    </main>
    <Footer />
  </body>
</html>
```

### src/layouts/ArticleLayout.astro

Used by both blog posts and docs pages. `headings` come from `render(entry)`.

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import type { MarkdownHeading } from "astro";
import BaseLayout from "./BaseLayout.astro";

interface Props {
  title: string;
  description: string;
  headings: MarkdownHeading[];
  publishedTime?: Date;
  image?: string;
  type?: "website" | "article";
}
const { title, description, headings, publishedTime, image, type = "article" } = Astro.props;
const toc = headings.filter((h) => h.depth === 2 || h.depth === 3);
---

<BaseLayout title={title} description={description} image={image} type={type} publishedTime={publishedTime}>
  <div class="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[14rem_1fr_12rem]">
    <aside class="hidden lg:block">
      <slot name="sidebar" />
    </aside>
    <article class="prose prose-slate max-w-none dark:prose-invert">
      <h1>{title}</h1>
      {publishedTime && (
        <p class="text-sm text-slate-500">
          <time datetime={publishedTime.toISOString()}>
            {publishedTime.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          </time>
        </p>
      )}
      <slot />
    </article>
    {toc.length > 0 && (
      <nav aria-label="On this page" class="hidden text-sm lg:block">
        <p class="mb-2 font-semibold">On this page</p>
        <ul class="space-y-1">
          {toc.map((h) => (
            <li class:list={[h.depth === 3 && "pl-3"]}>
              <a href={`#${h.slug}`} class="text-slate-500 hover:text-brand-600">{h.text}</a>
            </li>
          ))}
        </ul>
      </nav>
    )}
  </div>
</BaseLayout>
```

### src/pages/index.astro (landing page)

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { PUBLIC_APP_URL } from "astro:env/client";
import PricingCard from "@/components/PricingCard.astro";
import { SITE } from "@/consts";
import BaseLayout from "@/layouts/BaseLayout.astro";

const features = [
  { title: "Instant", body: "Starts in under 200 ms and stays out of your way in the tray." },
  { title: "Private", body: "Everything runs locally. No account, no tracking." },
  { title: "Keyboard first", body: "Every action has a shortcut you can change." },
  { title: "Tiny", body: "One small signed installer. Updates itself quietly." },
];

const faqs = [
  { q: "Does it work on Windows 10?", a: "Yes, Windows 10 22H2 and Windows 11." },
  { q: "Is there a free version?", a: "Yes. Pro unlocks the extras and supports development." },
  { q: "Can I get a refund?", a: "Yes, within 14 days, no questions asked." },
];
---

<BaseLayout>
  <section class="mx-auto max-w-6xl px-6 pb-20 pt-24 text-center">
    <h1 class="mx-auto max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">{SITE.tagline}</h1>
    <p class="mx-auto mt-6 max-w-2xl text-pretty text-lg text-slate-600 dark:text-slate-400">{SITE.description}</p>
    <div class="mt-10 flex flex-wrap justify-center gap-4">
      <a href={PUBLIC_APP_URL} class="rounded-lg bg-brand-600 px-6 py-3 font-medium text-white hover:bg-brand-700">
        Download free
      </a>
      <a href="/docs" class="rounded-lg border border-slate-300 px-6 py-3 font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900">
        Read the docs
      </a>
    </div>
  </section>

  <section id="features" class="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
    <h2 class="text-center text-3xl font-bold">Why people switch</h2>
    <div class="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {features.map((f) => (
        <div class="rounded-2xl border border-slate-200 p-6 dark:border-slate-800">
          <h3 class="font-semibold">{f.title}</h3>
          <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">{f.body}</p>
        </div>
      ))}
    </div>
  </section>

  <section id="pricing" class="mx-auto max-w-4xl scroll-mt-20 px-6 py-20">
    <h2 class="text-center text-3xl font-bold">Simple pricing</h2>
    <div class="mt-12 grid gap-6 md:grid-cols-2">
      <PricingCard
        name="Free"
        price="£0"
        features={["All core features", "Automatic updates", "Community support"]}
        cta={{ label: "Download", href: PUBLIC_APP_URL }}
      />
      <PricingCard
        name="Pro"
        price="£19"
        period="one-time"
        highlighted
        features={["Everything in Free", "Pro features", "Priority email support", "Use on 3 PCs"]}
        cta={{ label: "Buy Pro", href: `${PUBLIC_APP_URL}/buy` }}
      />
    </div>
    <p class="mt-4 text-center text-sm text-slate-500">Prices include VAT where applicable.</p>
  </section>

  <section class="mx-auto max-w-3xl px-6 py-20">
    <h2 class="text-center text-3xl font-bold">Questions</h2>
    <div class="mt-10 divide-y divide-slate-200 dark:divide-slate-800">
      {faqs.map((f) => (
        <details class="group py-4">
          <summary class="cursor-pointer font-medium">{f.q}</summary>
          <p class="mt-2 text-slate-600 dark:text-slate-400">{f.a}</p>
        </details>
      ))}
    </div>
  </section>
</BaseLayout>
```

### src/pages/blog/index.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "@/layouts/BaseLayout.astro";

const posts = (await getCollection("blog", ({ data }) => import.meta.env.DEV || !data.draft)).sort(
  (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
);
---

<BaseLayout title="Blog" description="News, release notes and how-tos.">
  <div class="mx-auto max-w-3xl px-6 py-16">
    <h1 class="text-4xl font-bold">Blog</h1>
    <ul class="mt-10 space-y-8">
      {posts.map((post) => (
        <li>
          <a href={`/blog/${post.id}`} class="group block">
            <h2 class="text-xl font-semibold group-hover:text-brand-600">{post.data.title}</h2>
            <p class="mt-1 text-slate-600 dark:text-slate-400">{post.data.description}</p>
            <time class="mt-1 block text-sm text-slate-500" datetime={post.data.pubDate.toISOString()}>
              {post.data.pubDate.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </time>
          </a>
        </li>
      ))}
    </ul>
  </div>
</BaseLayout>
```

### src/pages/blog/[...slug].astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { getCollection, render } from "astro:content";
import type { GetStaticPaths } from "astro";
import ArticleLayout from "@/layouts/ArticleLayout.astro";

export const getStaticPaths = (async () => {
  const posts = await getCollection("blog", ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

const { post } = Astro.props;
const { Content, headings } = await render(post);
---

<ArticleLayout
  title={post.data.title}
  description={post.data.description}
  headings={headings}
  publishedTime={post.data.pubDate}
  image={post.data.heroImage?.src}
>
  <Content />
</ArticleLayout>
```

### src/pages/docs/index.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { getCollection } from "astro:content";

const docs = (await getCollection("docs")).sort((a, b) => a.data.order - b.data.order);
const first = docs[0];
if (!first) throw new Error("Add at least one page to src/content/docs");
return Astro.redirect(`/docs/${first.id}`);
---
```

In static output this writes a small meta-refresh page; fine for a docs root.

### src/pages/docs/[...slug].astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { getCollection, render } from "astro:content";
import type { GetStaticPaths } from "astro";
import ArticleLayout from "@/layouts/ArticleLayout.astro";

export const getStaticPaths = (async () => {
  const docs = (await getCollection("docs")).sort((a, b) => a.data.order - b.data.order);
  return docs.map((doc) => ({ params: { slug: doc.id }, props: { doc, all: docs } }));
}) satisfies GetStaticPaths;

const { doc, all } = Astro.props;
const { Content, headings } = await render(doc);

const sections = Map.groupBy(all, (d) => d.data.section);
---

<ArticleLayout title={doc.data.title} description={doc.data.description} headings={headings} type="website">
  <nav slot="sidebar" aria-label="Docs" class="space-y-6 text-sm">
    {[...sections].map(([section, pages]) => (
      <div>
        <p class="mb-2 font-semibold">{section}</p>
        <ul class="space-y-1">
          {pages.map((p) => (
            <li>
              <a
                href={`/docs/${p.id}`}
                aria-current={p.id === doc.id ? "page" : undefined}
                class:list={["block hover:text-brand-600", p.id === doc.id ? "font-medium text-brand-600" : "text-slate-600 dark:text-slate-400"]}
              >
                {p.data.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    ))}
  </nav>
  <Content />
</ArticleLayout>
```

`Map.groupBy` needs Node 21+ (fine on the Node 22.23+ that Astro 7 requires).

### src/pages/rss.xml.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getCollection } from "astro:content";
import { SITE } from "@/consts";

export async function GET(context: APIContext) {
  const posts = (await getCollection("blog", ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
  return rss({
    title: `${SITE.name} blog`,
    description: SITE.description,
    site: context.site ?? "https://example.com",
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.pubDate,
      link: `/blog/${post.id}/`,
    })),
    customData: "<language>en-gb</language>",
  });
}
```

### src/pages/robots.txt.ts

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```ts
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL("sitemap-index.xml", site);
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap.href}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
```

### src/pages/404.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import BaseLayout from "@/layouts/BaseLayout.astro";
---

<BaseLayout title="Page not found" noindex>
  <div class="mx-auto max-w-xl px-6 py-32 text-center">
    <p class="text-sm font-semibold text-brand-600">404</p>
    <h1 class="mt-2 text-3xl font-bold">That page is not here</h1>
    <p class="mt-4 text-slate-600 dark:text-slate-400">It may have moved. Try the docs or go home.</p>
    <div class="mt-8 flex justify-center gap-4">
      <a href="/" class="rounded-lg bg-brand-600 px-4 py-2 text-white">Home</a>
      <a href="/docs" class="rounded-lg border border-slate-300 px-4 py-2 dark:border-slate-700">Docs</a>
    </div>
  </div>
</BaseLayout>
```

### src/pages/privacy.astro

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```astro
---
import { SITE } from "@/consts";
import BaseLayout from "@/layouts/BaseLayout.astro";
---

<BaseLayout title="Privacy" description={`How ${SITE.name} handles your data.`}>
  <article class="prose prose-slate mx-auto max-w-3xl px-6 py-16 dark:prose-invert">
    <h1>Privacy</h1>
    <p>Last updated: 2026-11-28.</p>
    <p>This website uses cookie-free, aggregate analytics. No personal data is sold or shared for advertising.</p>
    <p>The app runs locally. Purchases are handled by our payment provider, which acts as merchant of record.</p>
    <p>Questions: privacy@example.com.</p>
  </article>
</BaseLayout>
```

Replace with a real policy; see [[GDPR and Data Protection for Small Apps]] and [[Legal and Ops for Indie Software]].

### src/content/blog/launch-day.md

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```markdown
---
title: "MyApp 1.0 is out"
description: "What is in the first release, what is next, and how to get it."
pubDate: 2026-11-28
tags: [release]
---

## What is in 1.0

The first stable release does the one thing, fast.

## What is next

Sync, themes and a portable build. Follow the [RSS feed](/rss.xml) for updates.
```

### src/content/docs/getting-started.md

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```markdown
---
title: Getting started
description: Install MyApp and do the one thing in under a minute.
section: Getting started
order: 1
---

## Install

1. Download the installer from the home page.
2. Run it. Windows may show SmartScreen for new releases; choose **More info → Run anyway**.

## First run

Press `Ctrl+Shift+Space` to open MyApp from anywhere.
```

### src/content/docs/guides/keyboard-shortcuts.mdx

Built with Node 26 on 2026-11-28 (type-checked and built, not run).

```mdx
---
title: Keyboard shortcuts
description: Every shortcut in MyApp and how to change them.
section: Guides
order: 10
---

export const shortcuts = [
  ["Ctrl+Shift+Space", "Open MyApp"],
  ["Esc", "Hide"],
  ["Ctrl+,", "Settings"],
];

## Default shortcuts

<table>
  <thead><tr><th>Keys</th><th>Action</th></tr></thead>
  <tbody>
    {shortcuts.map(([keys, action]) => (
      <tr><td><kbd>{keys}</kbd></td><td>{action}</td></tr>
    ))}
  </tbody>
</table>

## Change a shortcut

Open **Settings → Shortcuts** and press the new combination.
```

## Staying on Astro 6
Use these pins if a plugin or host is not ready for Astro 7 (Vite 8/Rolldown, Rust compiler, Sätteri Markdown).

| Package | Astro 7 (this template) | Astro 6 |
|---|---|---|
| `astro` | `^7.4.13` | `6.4.8` |
| `@astrojs/mdx` | `^8.1.6` | `^6.0.3` (peer `astro ^6.4.0`) |
| `@astrojs/cloudflare` (only if you add SSR) | `^14.4.9` | `^13.7.0` |
| `@astrojs/starlight` (if used) | `^0.43.2` | `0.38.x` (peer `astro ^6.0.0`) |
| Node | `>=22.23.4` | `>=22.12.0` |
| Vite (bundled) | 8 | 7 |
| `pnpm-workspace.yaml` `allowBuilds` | `esbuild`, `workerd` | `esbuild`, `sharp`, `workerd` |

Every file above uses APIs that exist in both (content layer `glob()`, `astro/zod`, `render()`, `astro:env`). Built on 2026-11-28 with the `astro` and `@astrojs/mdx` pins swapped and nothing else changed: `astro check` and `astro build` pass on 6.4.8 too (only harmless Rollup warnings about comments inside `zod`). Upgrade later with `npx @astrojs/upgrade` and read https://docs.astro.build/en/guides/upgrade-to/v7/.

## How to extend

1. **New page:** `src/pages/<name>.astro` wrapping `<BaseLayout title description>`; add it to `NAV` in `consts.ts`. It appears in the sitemap automatically.
2. **New blog post / doc:** drop a `.md` or `.mdx` file into `src/content/blog` or `src/content/docs` with the frontmatter the schema demands. `pnpm check` tells you what is missing.
3. **Interactive island** (pricing toggle, screenshot carousel): `pnpm astro add react`, write `src/components/Toggle.tsx`, use `<Toggle client:visible />`. Keep islands few. Patterns → [[TypeScript and React Patterns for Websites]].
4. **Fonts:** self-host via Astro's Fonts API (`fonts: [...]` in config + `<Font />` from `astro:assets`, stable since Astro 6, **unverified** exact option names) or `@fontsource-variable/inter`. See [[Fonts & Typography]].
5. **Per-post OG images:** add a static endpoint `src/pages/og/[...slug].png.ts` that renders with `satori` + `@resvg/resvg-js`, and pass `image={`/og/${post.id}.png`}`.
6. **Big docs site:** move docs to Starlight in a separate `docs.example.com` project; see [[Static Sites, Docs and Blogs]].
7. **Forms or server routes** (waitlist signup): `pnpm astro add cloudflare`, then mark that one page/endpoint `export const prerender = false`. Everything else stays static. Two things learned building [[Examples Gallery|the waitlist example]] (2026-12-02, Astro 7.4.14): Workers have **no writable disk**, so store sign-ups in KV/D1 (or use `@astrojs/node` `mode: "standalone"` for a local or VPS build, which ran fine); and a route that imports `node:*` or reads `process.env` fails `astro check` with ts(2591) until you `pnpm add -D @types/node@^24`. Give the form a no-JS fallback: a plain POST that redirects (303) to a static thanks/error page.
8. **Changelog page:** a `changelog` collection fed by your release notes; see [[Versioning, Changelogs and Release Notes]].
9. **CSP:** Astro 6+ has a stable CSP option (`security.csp`) that hashes inline scripts; turn it on after analytics is final ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

## Checklist
- [ ] `site` in `astro.config.mjs` is the real production URL (https, no trailing path)
- [ ] `public/og-default.png` exists at 1200×630 and looks right in a share preview
- [ ] Every page has a unique `title` (≤ 60 chars) and `description` (≤ 160 chars)
- [ ] `pnpm build` passes with `astro check` (content schema errors fail the build)
- [ ] `/sitemap-index.xml`, `/rss.xml` and `/robots.txt` load on the deployed site
- [ ] Sitemap submitted in Google Search Console and Bing Webmaster Tools
- [ ] Lighthouse: Performance, Accessibility, SEO ≥ 95 on mobile ([[Web Performance and Core Web Vitals]], [[Web Accessibility WCAG 2.2 AA]])
- [ ] Analytics env var set only in production; privacy page matches what you actually collect
- [ ] Custom domain added in Cloudflare and `www` → apex redirect set

## Build check (2026-11-28)
- **Tools:** Node 26.13.1, npm 11.20.0, pnpm 12.23.0 (`npx pnpm@latest`), Windows 11. Installed exactly the versions in `package.json` above (astro 7.4.13, @astrojs/mdx 8.1.6, @astrojs/sitemap 3.7.6, @astrojs/rss 4.0.19, tailwindcss + @tailwindcss/vite 4.3.5, @tailwindcss/typography 0.5.20, @astrojs/check 0.9.12, typescript 6.0.3, wrangler 4.169.0). Every pinned version exists on npm.
- **Commands:** `pnpm install` → `pnpm approve-builds esbuild workerd` → `pnpm check` → `pnpm build` (`astro check && astro build`) → `pnpm exec wrangler deploy --dry-run` (reads config and `dist/`, uploads nothing).
- **Result:** `astro check` 0 errors / 0 warnings / 0 hints on 20 files; build wrote 8 pages plus `rss.xml`, `robots.txt`, `sitemap-index.xml` + `sitemap-0.xml` and copied `_headers` and `favicon.svg`. Checked by hand: canonical and OG URLs use `https://example.com`, BlogPosting JSON-LD is filled in, RSS has the post with `<language>en-gb</language>`, `robots.txt` points at the sitemap, the MDX table renders its `<kbd>` rows, heading IDs and the "On this page" links match, `prose` and `brand-*` classes are in the CSS, and `/docs/` is a meta-refresh page to `/docs/getting-started`. The wrangler dry run accepted `wrangler.jsonc` with no warnings.
- **Astro 6 path:** same files with `astro` 6.4.8 and `@astrojs/mdx` ^6.0.3 also check and build clean (needs `sharp` in `allowBuilds`).
- **Changes and why:**
  1. `Header.astro`: removed `&& item.href !== "/"`. Every `NAV` href is a literal that is never `"/"`, so strict TypeScript fails `astro check` with ts(2367) "This comparison appears to be unintentional".
  2. `astro.config.mjs`: sitemap `filter` also drops `/docs/`. That page is only a `noindex` redirect, and redirect URLs in a sitemap get flagged in Search Console.
  3. Added `pnpm-workspace.yaml` (`allowBuilds`): pnpm 12 stops `pnpm install` with `ERR_PNPM_IGNORED_BUILDS` for esbuild and workerd otherwise.
- **Still unverified:** `pnpm create astro` / `pnpm astro add` steps (the files were written by hand from this note), `pnpm dev` and `pnpm preview`, the real Cloudflare deploy, analytics scripts (env vars not set), the site in a browser (layout, dark mode, Lighthouse). `public/og-default.png` is not part of the template; make your own.

## Worked example
**Extend this template with a real feature: a Download page and a Changelog driven by one `releases` collection.** Every version of your Windows app (here an example tray utility) gets one Markdown file; from it the site builds the "Download v1.4.0" button (always the newest stable release), the x64/Arm64 links with SHA-256 checksums, a full changelog page, a changelog RSS feed, and `SoftwareApplication` structured data. Releasing then means: tag in Git ([[Template - GitHub Actions Release Pipeline for a Windows App]]) → add one file here → deploy.

Files added:

| File | What |
|---|---|
| `src/content.config.ts` | add a `releases` collection (new block below) |
| `src/content/releases/1.4.0.md`, `1.3.2.md` | one file per version |
| `src/lib/releases.ts` | sort by SemVer, pick latest stable |
| `src/pages/download.astro` | download page |
| `src/pages/changelog.astro`, `src/pages/changelog.xml.ts` | changelog + feed |
| `src/consts.ts` | add `{ href: "/download", label: "Download" }` to `NAV` |

**Step 1 — the collection.** Add to `content.config.ts` and include it in `collections`.

Not run — check before use.
```ts
// src/content.config.ts — add
const releases = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/releases" }),
  schema: z.object({
    version: z.string().regex(/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/, "SemVer, e.g. 1.4.0 or 1.5.0-beta.1"),
    date: z.coerce.date(),
    summary: z.string().max(160),
    minWindows: z.string().default("Windows 10 22H2"),
    downloads: z.object({
      x64: z.object({ url: z.url(), sha256: z.string().regex(/^[0-9a-f]{64}$/), sizeMb: z.number() }),
      arm64: z.object({ url: z.url(), sha256: z.string().regex(/^[0-9a-f]{64}$/), sizeMb: z.number() }).optional(),
    }),
  }),
});

export const collections = { blog, docs, releases };   // replaces the old export line
```

Not run — check before use.
```markdown
---
version: "1.4.0"
date: 2026-11-28
summary: "Rebindable hotkey, and the tray icon no longer stays behind after Quit."
downloads:
  x64:
    url: "https://github.com/YOUR_GITHUB_USER/MyTray/releases/download/v1.4.0/YourCompany.MyTray-win-Setup.exe"
    sha256: "0000000000000000000000000000000000000000000000000000000000000000"
    sizeMb: 38.2
  arm64:
    url: "https://github.com/YOUR_GITHUB_USER/MyTray/releases/download/v1.4.0/YourCompany.MyTray-win-arm64-Setup.exe"
    sha256: "0000000000000000000000000000000000000000000000000000000000000000"
    sizeMb: 39.0
---

### Added
- Global hotkey can now be rebound from Settings.

### Fixed
- Tray icon no longer stays behind after Quit.
```
Paste the body from the same `## [1.4.0]` section of `docs/CHANGELOG.md` the release workflow reads, and the hashes from the release's `SHA256SUMS.txt`, so the site and the release can't disagree. (Automate later: a workflow step that writes this file and opens a PR on the site repo.)

**Step 2 — SemVer sorting.** String sort puts `1.10.0` before `1.9.0`; prereleases sort below their release.

Not run — check before use.
```ts
// src/lib/releases.ts
import { type CollectionEntry, getCollection } from "astro:content";

type Release = CollectionEntry<"releases">;

export function compareSemver(a: string, b: string): number {
  const [coreA = "", preA] = a.split("-", 2);
  const [coreB = "", preB] = b.split("-", 2);
  const na = coreA.split(".").map(Number);
  const nb = coreB.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (na[i] ?? 0) - (nb[i] ?? 0);
    if (d !== 0) return d;
  }
  if (preA === preB) return 0;
  if (!preA) return 1;    // 1.5.0 > 1.5.0-beta.1
  if (!preB) return -1;
  return preA.localeCompare(preB, "en", { numeric: true });
}

export async function getReleases(): Promise<Release[]> {
  return (await getCollection("releases")).sort((a, b) => compareSemver(b.data.version, a.data.version));
}

export async function getLatestStable(): Promise<Release> {
  const latest = (await getReleases()).find((r) => !r.data.version.includes("-"));
  if (!latest) throw new Error("No stable release in src/content/releases");   // fails the build, on purpose
  return latest;
}
```

**Step 3 — the download page.** It shows the newest stable build, its checksum with a copy-paste PowerShell check, and structured data so search engines know it's software.

Not run — check before use.
```astro
---
// src/pages/download.astro
import { SITE } from "@/consts";
import BaseLayout from "@/layouts/BaseLayout.astro";
import { getLatestStable } from "@/lib/releases";

const latest = await getLatestStable();
const { version, date, downloads, minWindows, summary } = latest.data;
const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" });

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE.name,
  operatingSystem: `${minWindows} or later`,
  applicationCategory: "UtilitiesApplication",
  softwareVersion: version,
  datePublished: date.toISOString().slice(0, 10),
  downloadUrl: downloads.x64.url,
  offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
};
---

<BaseLayout title={`Download ${SITE.name} ${version}`} description={`Free download for Windows. ${summary}`}>
  <section class="mx-auto max-w-3xl px-6 py-20">
    <h1 class="text-4xl font-bold">Download {SITE.name}</h1>
    <p class="mt-3 text-slate-600 dark:text-slate-400">
      Version {version} · released {fmt.format(date)} · {minWindows} or later
    </p>

    <div class="mt-10 grid gap-4 sm:grid-cols-2">
      <a href={downloads.x64.url} class="rounded-2xl bg-brand-600 p-6 text-white hover:bg-brand-700">
        <span class="block text-lg font-semibold">Windows (x64)</span>
        <span class="text-sm opacity-90">Most PCs · {downloads.x64.sizeMb} MB</span>
      </a>
      {downloads.arm64 && (
        <a href={downloads.arm64.url} class="rounded-2xl border border-slate-300 p-6 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900">
          <span class="block text-lg font-semibold">Windows on Arm</span>
          <span class="text-sm text-slate-500">Snapdragon laptops · {downloads.arm64.sizeMb} MB</span>
        </a>
      )}
    </div>

    <details class="mt-8">
      <summary class="cursor-pointer font-medium">Check the download (SHA-256)</summary>
      <p class="mt-2 text-sm">In PowerShell, run this in your Downloads folder and compare with the hash below:</p>
      <pre class="mt-2 overflow-x-auto rounded bg-slate-100 p-3 text-xs dark:bg-slate-900"><code>Get-FileHash .\{downloads.x64.url.split("/").pop()} -Algorithm SHA256</code></pre>
      <p class="mt-2 break-all font-mono text-xs">x64: {downloads.x64.sha256}</p>
      {downloads.arm64 && <p class="break-all font-mono text-xs">Arm64: {downloads.arm64.sha256}</p>}
    </details>

    <p class="mt-8 text-sm text-slate-500">
      Signed by {SITE.author}. Updates install automatically. <a href="/changelog" class="underline">What's new</a>
    </p>
  </section>
  <script type="application/ld+json" set:html={JSON.stringify(jsonLd)} />
</BaseLayout>
```
`set:html` is safe here because the object is built from your own content, not user input. Point the landing page's "Download free" button at `/download` instead of `PUBLIC_APP_URL` once this page exists.

**Step 4 — changelog page and feed.**

Not run — check before use.
```astro
---
// src/pages/changelog.astro
import { render } from "astro:content";
import { SITE } from "@/consts";
import BaseLayout from "@/layouts/BaseLayout.astro";
import { getReleases } from "@/lib/releases";

const releases = await Promise.all(
  (await getReleases()).map(async (r) => ({ r, Content: (await render(r)).Content })),
);
const fmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });
---

<BaseLayout title={`${SITE.name} changelog`} description={`Every ${SITE.name} release and what changed.`}>
  <section class="mx-auto max-w-3xl px-6 py-20">
    <h1 class="text-4xl font-bold">Changelog</h1>
    <p class="mt-2 text-sm"><a href="/changelog.xml" class="underline">Subscribe via RSS</a></p>
    {releases.map(({ r, Content }) => (
      <article id={`v${r.data.version}`} class="mt-12 scroll-mt-20">
        <h2 class="text-2xl font-semibold">
          <a href={`#v${r.data.version}`}>{r.data.version}</a>
          {r.data.version.includes("-") && <span class="ml-2 rounded bg-amber-100 px-2 text-sm text-amber-900">beta</span>}
        </h2>
        <p class="text-sm text-slate-500">{fmt.format(r.data.date)}</p>
        <div class="prose mt-4 dark:prose-invert"><Content /></div>
      </article>
    ))}
  </section>
</BaseLayout>
```

Not run — check before use.
```ts
// src/pages/changelog.xml.ts
import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { SITE } from "@/consts";
import { getReleases } from "@/lib/releases";

export async function GET(context: APIContext) {
  const releases = await getReleases();
  return rss({
    title: `${SITE.name} releases`,
    description: `New versions of ${SITE.name}`,
    site: context.site ?? "https://example.com",
    items: releases.map((r) => ({
      title: `${SITE.name} ${r.data.version}`,
      description: r.data.summary,
      pubDate: r.data.date,
      link: `/changelog/#v${r.data.version}`,
    })),
    customData: "<language>en-gb</language>",
  });
}
```

**Step 5 — check it.** `pnpm check` fails if any release file has a bad version, URL or hash — that's the safety net. `pnpm build`, then open `dist/download/index.html`; paste the page URL into Google's Rich Results Test after deploying; and confirm the newest file wins by adding a fake `1.10.0.md` locally.

**Watch for:** never link to a "latest" URL you don't control (the GitHub `releases/latest/download/...` pattern is fine, but then the checksum on the page can go stale — pin exact versions as above); and a download page is where SmartScreen trust shows first, so sign every build ([[Code Signing and SmartScreen]]).

## What great looks like
Added 2026-12-01.

- [ ] Lighthouse 95+ on all four categories on mobile; LCP < 2.5 s, CLS < 0.1, near-zero JS on content pages.
- [ ] Every page has a unique `<title>`, meta description, canonical URL, Open Graph image and JSON-LD where relevant.
- [ ] Content collections have schemas; a build fails on a missing field or bad date.
- [ ] Images through `astro:assets` with width/height (no layout shift) and modern formats.
- [ ] Sitemap, RSS, `robots.txt` and a styled 404 page present.
- [ ] Analytics opt-in or cookieless, with the consent and privacy page matching what is collected (UK/EU consent rules and US state laws both considered).
- [ ] Forms (waitlist, contact) have spam protection and a visible success state.
- [ ] Accessible: landmarks, skip link, heading order, focus rings, alt text.
- [ ] Hero, pricing and CTA sections reviewed against [[Sleek Landing Page and Marketing Site References]] and [[Landing Pages That Sell an App]].

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Making every component a React island (`client:load`) | Ships JS the page does not need | `.astro` components; `client:visible` only for real interactivity |
| `<img>` tags with remote URLs and no dimensions | Layout shift, no optimisation | `<Image />` from `astro:assets` |
| Mixing Astro major versions' APIs (old `getStaticPaths` content APIs, `Astro.glob`) | Build errors | Content collections with loaders, as in this template |
| Hard-coding the site URL in components | Broken canonical and OG links on previews | `site` in config and `Astro.site` |
| Analytics scripts loaded before consent | Legal risk in UK/EU | Load after opt-in or use cookieless analytics |
| Blog dates as strings | Wrong sort and time-zone shifts | `z.coerce.date()` in the collection schema |
| Huge hero videos autoplaying | LCP and data cost | Poster image, lazy video, reduced-motion respect |

## Pitfalls
| Problem | Fix |
|---|---|
| Canonical/OG URLs show `localhost` or sitemap is empty | `site` is missing in `astro.config.mjs`. |
| `astro: Node.js v22.x is not supported` | Astro 7 needs Node `>=22.23.4`. Set `NODE_VERSION=24` in Cloudflare build settings and CI. |
| `The collection "blog" does not exist` / entries missing | Config must be `src/content.config.ts` (not `src/content/config.ts`), each collection needs a `loader`, and `base` paths are relative to the project root. |
| `z` import error or deprecation warning | Import `z` from `astro/zod`, not from `astro:content`. |
| Old `post.slug` / `post.render()` code breaks | Content layer uses `post.id` and `render(post)` from `astro:content`. |
| Tailwind classes not applied | `global.css` must be imported (it is, in `BaseHead.astro`) and `@tailwindcss/vite` added under `vite.plugins`. Remove any leftover `@astrojs/tailwind`. |
| Prose styles missing | `@plugin "@tailwindcss/typography";` in `global.css` and the `prose` class on the article. |
| Astro 7 build error on markup that used to work | The Rust compiler no longer auto-fixes HTML: close every tag, quote attributes; use `{' '}` where whitespace between inline elements matters. |
| remark/rehype plugins ignored on Astro 7 | Default Markdown is now Sätteri. Use `unified()` from `@astrojs/markdown-remark` as `markdown.processor`, or use Sätteri's built-in features (GFM, heading IDs, math). |
| Cloudflare serves `/docs/getting-started` as 404 | `build.format: "directory"` + `html_handling: "auto-trailing-slash"`; don't mix in `trailingSlash: "always"` without updating links. |
| `Astro.redirect` in `docs/index.astro` errors in static mode | It works in static builds by writing a meta-refresh page (checked on 7.4.13 and 6.4.8); if your version refuses, use `redirects: { "/docs": "/docs/getting-started" }` in config. |
| `ERR_PNPM_IGNORED_BUILDS` at the end of `pnpm install` | pnpm 11+ blocks install scripts. Run `pnpm approve-builds esbuild workerd` (plus `sharp` on Astro 6), or copy the `pnpm-workspace.yaml` above. |
| `astro check` ts(2591) "Cannot find name 'process'" / "Cannot find name 'node:fs/promises'" in a server route | Add `@types/node` as a dev dependency (seen 2026-12-02 on Astro 7.4.14 with a waitlist endpoint). |
| `astro check` ts(2367) "comparison appears to be unintentional" | `NAV` is `as const`, so comparing an href with a value it can never be is a type error. Drop the comparison. |

## FAQ
**Astro 7 or stay on Astro 6?**
Start new sites on Astro 7 (npm `latest`, 7.4.13 on 2026-11-28). Use the [[#Staying on Astro 6]] pins only if a plugin or host isn't ready for Vite 8, the Rust compiler or Sätteri Markdown.

**Why Astro and not Next.js for the marketing site?**
A marketing site is mostly static content: Astro ships almost no JavaScript by default, so it loads fast and scores well on Core Web Vitals. Keep the logged-in app in [[Template - Next.js SaaS App]] at `app.example.com`.

**Do I need a cookie banner?**
Not for Plausible or Cloudflare Web Analytics as configured here (no cookies, no personal data). You do if you add Google Analytics, ad pixels or embeds that set cookies. UK rules: [[Web Analytics, Privacy and Cookie Consent]].

**How do I add a waitlist or contact form?**
Add the Cloudflare adapter and make that one endpoint `prerender = false` (How to extend item 7), or post to a form service. Keep the rest static.

**Cloudflare Workers or Pages?**
Both serve `dist/` the same way. Workers static assets is Cloudflare's current default for new projects **(unverified this month)**; Pages direct upload is simpler if you only ever upload files.

**How do I make social share images?**
One `public/og-default.png` at 1200×630 for every page, then per-post images with `satori` (How to extend item 5). Test with the platforms' share debuggers.

**Where do I put the download links for my app?**
On a `/download` page built from a releases collection — see the [[#Worked example]] — so version, links and checksums come from one file per release.

**How do I get it indexed?**
Set the real `site` URL, deploy, then submit `/sitemap-index.xml` in Google Search Console and Bing Webmaster Tools. Details: [[SEO and Metadata]].

## Unverified / changes fast
- Astro 7 facts (Vite 8/Rolldown, Rust compiler, Sätteri Markdown, `src/fetch.ts`, route caching) come from the Astro 7 release post. The content-collection APIs used here (`glob()`, `astro/zod`, `render()`, `astro:env`) build fine on 7.4.13 (2026-11-28); other v7 changes are not checked against the upgrade guide.
- Fonts API and `security.csp` option names: **unverified**.
- Cloudflare's preference for Workers static assets over Pages: from knowledge, **unverified** this month. The `wrangler.jsonc` `assets` keys pass a wrangler 4.169.0 dry run; a real deploy is not tested.
- Plausible script URL and Cloudflare beacon attributes: stable for years, **unverified** this month.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — open-source Astro and product sites to study for layout, docs and blog setups.
- [[Screen Blueprints - Common App and Web Screens]] — landing, pricing, download and changelog page layouts.
- [[Standards, RFCs and Specs Every App Developer Meets]] — SemVer (used to sort releases), RSS, sitemaps.
- [[Platform Policies and Guidelines Directory]] — Google Search guidelines and structured-data policies.
- https://docs.astro.build/ — Astro docs (content collections, `astro:env`, deploy guides).
- https://github.com/withastro/astro — Astro source and the `examples/` folder (blog, portfolio, starlog changelog example).
- https://schema.org/SoftwareApplication — the structured-data type used on the download page.
- https://semver.org/ — precedence rules implemented by `compareSemver`.

## Sources
- https://astro.build/blog/astro-7/ — Astro 7 released 2026-06-22; Vite 8 + Rolldown; Rust compiler HTML strictness; Sätteri Markdown default; `npx @astrojs/upgrade` (checked 2026-11)
- `npm view` on 2026-11-28 — astro 7.4.13 (Node `>=22.23.4`), astro 6.4.8, @astrojs/mdx 8.1.6 / 6.0.3, @astrojs/sitemap 3.7.6, @astrojs/rss 4.0.19, @astrojs/cloudflare 14.4.9 / 13.7.0, @astrojs/starlight 0.43.2, @astrojs/check 0.9.12, tailwindcss 4.3.5, @tailwindcss/typography 0.5.20, wrangler 4.169.0
- Local build check on 2026-11-28 (see "Build check (2026-11-28)" above): `astro check`, `astro build` and `wrangler deploy --dry-run` on Astro 7.4.13 and 6.4.8
- https://docs.astro.build/en/guides/content-collections/ — content layer, `glob()` loader, `render()` (from knowledge; the APIs build on 7.4.13)
- https://docs.astro.build/en/guides/integrations-guide/sitemap/ — `site` requirement and `filter` (from knowledge)
- https://tailwindcss.com/docs/installation/framework-guides/astro — `@tailwindcss/vite` setup (from knowledge)

## Related
- [[Choosing a Web Stack in 2026]] · [[Build a Website Start to Finish]] · [[Static Sites, Docs and Blogs]]
- [[Landing Pages That Sell an App]] · [[SEO and Metadata]] · [[Web Analytics, Privacy and Cookie Consent]]
- [[Hosting and Deploying Websites]] · [[Web Performance and Core Web Vitals]] · [[Web Accessibility WCAG 2.2 AA]]
- [[Tailwind CSS v4 and Component Libraries]] · [[Modern HTML and CSS Features]] · [[Animation and Cool Effects on the Web]]
- [[Template - Next.js SaaS App]] · [[Template - Vite React SPA]] · [[Template - TypeScript Monorepo]]
