---
created: 2026-11-28
updated: 2026-12-01
tags: [web-development, static-sites, docs, blog, astro, starlight, docusaurus, vitepress]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Build docs sites and blogs for your apps and games: Astro Starlight vs Docusaurus 3.10 vs VitePress vs Rspress vs hosted options, a full Astro blog with content collections, RSS and search, Starlight setup with Pagefind, changelogs, and where each should be hosted."
use-when: ["adding a docs or help site for an app", "starting a dev blog or devlog for a game", "choosing between Starlight, Docusaurus and VitePress", "adding RSS, search or comments to a static site", "publishing a changelog page"]
stack: [astro, starlight, docusaurus, vitepress, rspress, markdown, mdx, pagefind]
level: beginner
verified: 2026-11-28
---

# Static Sites, Docs and Blogs

> [!summary] TL;DR
> - **Docs**: **Astro Starlight** is the default for a new product docs site (fast, accessible, built-in Pagefind search, i18n, dark mode, works inside your Astro marketing site). **Docusaurus** if you need React-heavy docs or versioned docs today (3.10 is the last 3.x; v4 is in development). **VitePress** for Vue projects (1.6.x stable; 2.0 still alpha).
> - **Blog/devlog**: **Astro content collections** with Markdown/MDX, typed frontmatter (Zod), RSS and a sitemap.
> - All of these build to **static files**: host free on Cloudflare, Netlify or GitHub Pages ([[Hosting and Deploying Websites]]).
> - Write docs as **tasks** ("Resize a folder of photos"), not as a tour of menus. Keep a **changelog** page — it doubles as proof the app is alive.
> - Hosted docs (Mintlify, GitBook) are quicker but cost money and lock content in; Markdown in your repo is portable.
> - **Astro 7 (2026-06-22)** makes the Rust **Sätteri** processor the Markdown default: remark/rehype plugins no longer run unless you install `@astrojs/markdown-remark` and set `markdown.processor: unified()`. See "Astro 7 changes that hit docs and blogs" below.

## Use this note when
- Your app needs a help/docs site or FAQ beyond the landing page.
- You want a blog or devlog for SEO and building an audience.
- You're comparing docs frameworks.

Read instead: [[Documentation for Solo Products]] for what to write and how to structure help content, [[Versioning, Changelogs and Release Notes]] for changelog conventions, [[Choosing a Web Stack in 2026]] for full apps, [[SEO and Metadata]] for metadata.

## Framework comparison (checked 2026-11)

| Tool | State | Strengths | Weak spots | Pick when |
|---|---|---|---|---|
| **Astro Starlight** | Active, on Astro 6 (Node 22+) | Great defaults, Pagefind search built in, i18n, a11y, MDX, components in any framework, tiny JS | No built-in multi-version docs (community plugins) | New product docs; you already use Astro |
| **Docusaurus** | 3.10.x (2026-04) is the last 3.x line; v4 in development | Versioned docs, blog plugin, React MDX, Algolia DocSearch integration, huge user base | Heavier JS; React-only; v4 migration coming | Open-source projects needing versions; React teams |
| **VitePress** | 1.6.x stable; 2.0 alpha (2026-08) | Very fast, Vue-powered, simple config | Vue for custom components; 2.0 not stable | Vue/Vite ecosystem docs |
| **Rspress** | 2.0 (2026-03) | Rspack-fast builds, React | Smaller community | Big docs sites wanting fast builds |
| **Nextra** | Next.js-based | Docs inside a Next.js app | Tied to Next.js upgrades | Already all-in on Next.js |
| **MkDocs Material** | Python | Excellent search/UX | Python toolchain; check maintenance status (**unverified**) | Python projects |
| **Hugo / Eleventy 3** | Stable | Very fast static generation (Hugo), flexible templating (11ty) | No component islands; more DIY | Simple blogs; you like templates |
| **Mintlify / GitBook** | Hosted SaaS | AI search, editing UI, analytics | Monthly cost, lock-in | Team docs with non-dev editors |

## Starlight setup

Not run — check before use.

```bash
npm create astro@latest -- --template starlight docs
cd docs && npm run dev
```
```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

export default defineConfig({
  site: "https://docs.example.com",
  integrations: [
    starlight({
      title: "Shrinkr Docs",
      logo: { src: "./src/assets/logo.svg", replacesTitle: false },
      social: [
        { icon: "discord", label: "Discord", href: "https://discord.gg/YOUR_INVITE" },
        { icon: "github", label: "GitHub", href: "https://github.com/YOUR_USER/shrinkr" },
      ],
      editLink: { baseUrl: "https://github.com/YOUR_USER/shrinkr-docs/edit/main/" },
      lastUpdated: true,
      customCss: ["./src/styles/docs.css"],
      sidebar: [
        { label: "Start here", items: [{ slug: "getting-started/install" }, { slug: "getting-started/first-resize" }] },
        { label: "Guides", autogenerate: { directory: "guides" } },
        { label: "Troubleshooting", autogenerate: { directory: "troubleshooting" } },
        { label: "Reference", autogenerate: { directory: "reference" } },
      ],
    }),
  ],
});
```
The `social` option became an array of objects in Starlight 0.33+; older tutorials show an object map. **Check the version you install.**

```md
<!-- src/content/docs/getting-started/install.md -->
---
title: Install Shrinkr
description: Download, verify and install the Shrinkr image-resizer CLI on Windows 10 or 11.
sidebar:
  order: 1
---

1. Download the installer from [example.com/download](https://example.com/download).
2. (Optional) Verify the SHA-256 hash shown on the download page:

   ```powershell
   Get-FileHash .\Shrinkr-Setup-1.4.2.exe -Algorithm SHA256
   ```

3. Run the installer. If Windows SmartScreen appears, check the publisher reads **Your Name Ltd**.

:::tip
Use `winget install YourPublisher.Shrinkr` to install and update from the command line.
:::
```
Brand it via CSS variables in `src/styles/docs.css` (`--sl-color-accent`, `--sl-color-accent-high`, `--sl-font`). Search (Pagefind) works after `npm run build`.

## Docusaurus setup (if you need versioned docs)
```bash
npx create-docusaurus@latest docs classic --typescript
cd docs
npm run docusaurus docs:version 1.0   # snapshot current docs as v1.0
```
Key config: `docusaurus.config.ts` → `presets: [["classic", { docs: { sidebarPath: "./sidebars.ts", editUrl: "..." }, blog: { showReadingTime: true } }]]`. Use Algolia DocSearch (free for open-source docs) or a local search plugin.

## Astro blog with content collections
```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";          // Astro 6+: Zod 4 from astro/zod (see "Zod in content collections")

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) => z.object({
    title: z.string().max(70),
    description: z.string().max(160),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    cover: image().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});
export const collections = { blog };
```
Astro bundles its own Zod (Zod 4 since Astro 6); import `z` from `astro/zod` rather than the deprecated `astro:content` re-export, so collection schemas use the same Zod 4 syntax as the rest of the app.

```astro
---
// src/pages/blog/index.astro
import { getCollection } from "astro:content";
import Base from "../../layouts/Base.astro";
const posts = (await getCollection("blog", ({ data }) => import.meta.env.PROD ? !data.draft : true))
  .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
---
<Base title="Devlog – Shrinkr" description="Updates, guides and behind-the-scenes from Shrinkr.">
  <h1>Devlog</h1>
  <ul>
    {posts.map((p) => (
      <li>
        <a href={`/blog/${p.id}/`}>{p.data.title}</a>
        <time datetime={p.data.pubDate.toISOString()}>{p.data.pubDate.toLocaleDateString("en-GB", { dateStyle: "medium" })}</time>
      </li>
    ))}
  </ul>
</Base>
```
```astro
---
// src/pages/blog/[...id].astro
import { getCollection, render } from "astro:content";
import Base from "../../layouts/Base.astro";
export async function getStaticPaths() {
  const posts = await getCollection("blog");
  return posts.map((post) => ({ params: { id: post.id }, props: { post } }));
}
const { post } = Astro.props;
const { Content } = await render(post);
---
<Base title={`${post.data.title} – Shrinkr`} description={post.data.description} type="article">
  <article class="prose mx-auto">
    <h1>{post.data.title}</h1>
    <Content />
  </article>
</Base>
```
```ts
// src/pages/rss.xml.ts
import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import type { APIContext } from "astro";

export async function GET(context: APIContext) {
  const posts = (await getCollection("blog", ({ data }) => !data.draft));
  return rss({
    title: "Shrinkr Devlog",
    description: "Updates from Shrinkr",
    site: context.site!,
    items: posts.map((p) => ({ title: p.data.title, description: p.data.description, pubDate: p.data.pubDate, link: `/blog/${p.id}/` })),
  });
}
```
Install: `npx astro add mdx sitemap` and `npm i @astrojs/rss`. Add `<link rel="alternate" type="application/rss+xml" href="/rss.xml" title="Shrinkr Devlog">` to the head. `prose` classes come from `@tailwindcss/typography` (`@plugin "@tailwindcss/typography";`).

## Changelog page from GitHub Releases or a content file
```ts
// src/content.config.ts (add)
const releases = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/releases" }),
  schema: z.object({ version: z.string(), date: z.coerce.date(), highlights: z.array(z.string()) }),
});
```
One file per release (`1.4.2.md`), rendered newest-first on `/changelog`, plus an RSS feed so power users can follow updates. The desktop app can link to `/changelog#v1-4-2` from its "What's new" dialog.

## Extras
| Need | Use |
|---|---|
| Search on any static site | **Pagefind** (`npx pagefind --site dist`) — built into Starlight |
| Search for big OSS docs | Algolia DocSearch (free for open source) |
| Comments on a devlog | **giscus** (GitHub Discussions) — no tracking DB to run |
| Newsletter | Buttondown, Kit, Beehiiv, or Resend audiences — double opt-in |
| Diagrams | Mermaid via a remark/rehype plugin, or pre-rendered SVG |
| Code blocks | Expressive Code (built into Starlight) / Shiki (Astro default) |
| Images | Astro `<Image />` from `src/assets` (optimised at build) |
| Docs screenshots | Keep them in the repo next to the page; regenerate per release |

## Decision guide
| Situation | Pick |
|---|---|
| Docs for a desktop utility or game tool | Starlight on `docs.example.com` or `/docs` in the Astro site |
| Open-source library with v1/v2 docs | Docusaurus (versioning) |
| Vue project | VitePress 1.6 |
| Devlog for a Roblox/indie game | Astro blog (or the Steam news hub + a mirrored blog for SEO) |
| Non-technical co-writers | Hosted (GitBook/Mintlify) or a Git-based CMS (Decap, Keystatic, TinaCMS) |
| One FAQ page | Just a page with `<details>` on the main site |

## Checklist
- [ ] "Start here" page: install → first success in under 5 minutes
- [ ] Troubleshooting section for the top 5 support questions
- [ ] Search works (build + test)
- [ ] Edit-this-page links and "last updated" on
- [ ] Every page has title + description; sitemap + RSS generated
- [ ] Code blocks have copy buttons and language labels
- [ ] Images have alt text; contrast passes in both themes
- [ ] Changelog page and feed live
- [ ] Docs link in the app's Help menu and in error messages

## Quick reference
| Command | Does |
|---|---|
| `npm create astro@latest -- --template starlight` | New Starlight site |
| `npx astro add mdx sitemap` | MDX + sitemap |
| `npx pagefind --site dist` | Build a search index for any static site |
| `npx create-docusaurus@latest site classic --typescript` | New Docusaurus site |
| `npx vitepress init` | New VitePress site |

## Astro 7 changes that hit docs and blogs (2026-06-22)
This note was written for Astro 6. Astro 7 is current; these are the changes that matter for Markdown-heavy sites.

| Change | Effect on a blog/docs site | What to do |
|---|---|---|
| **Sätteri** (Rust) is the default Markdown/MDX processor; first shipped opt-in in Astro 6.4 | Much faster Markdown builds. **remark/rehype plugins do not run** under Sätteri, and `@astrojs/markdown-remark` is no longer installed by default | Check every entry in `markdown.remarkPlugins` / `rehypePlugins`. GFM, frontmatter, math and directives are built in to Sätteri, so some plugins can simply be deleted |
| Rust `.astro` compiler | Stricter: unclosed tags now **error**, invalid HTML is no longer auto-corrected | Fix the template; MDX with raw HTML is the usual culprit |
| `compressHTML` default is `'jsx'` | Whitespace between inline elements can vanish ("Readthe docs") | Set `compressHTML: true` or add `{" "}` |
| `@astrojs/db` removed | Comment/like counters built on Astro DB stop building | Move to `node:sqlite`, Drizzle + Turso/D1, or giscus |
| Faster builds (15–61% in Astro's benchmarks) | Big docs sites build noticeably faster | Nothing — just upgrade |

### Keeping remark/rehype plugins on Astro 7
Not run — check before use.
```bash
pnpm add @astrojs/markdown-remark
```
```js
// astro.config.mjs — opt back into the unified (remark/rehype) pipeline
import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";   // import path as per the "unified()" API reference — check it
import remarkToc from "remark-toc";
import rehypeAutolinkHeadings from "rehype-autolink-headings";

export default defineConfig({
  markdown: {
    processor: unified(),
    remarkPlugins: [[remarkToc, { heading: "contents" }]],
    rehypePlugins: [rehypeAutolinkHeadings],
  },
});
```
Or port: a community `satteri-plugins` repo has Sätteri versions of popular plugins (autolink headings, KaTeX), while `rehype-sanitize`, `rehype-mathjax`, `rehype-highlight` and `remark-validate-links` were not yet ported when checked (2026-11-28). `astro-mermaid` 2.x hooks into Sätteri directly on Astro 7 (list it **before** Starlight in `integrations`).

**Known gotcha:** a 2026 write-up reports Astro 7 rendering `$$ … $$` display maths as a code block without warning when the maths plugin was a remark plugin. If your docs use maths, look at the built page, not just the build log.

**Starlight on Astro 7:** Starlight's asides (`:::tip`), Expressive Code and its own plugins were built on remark. Upgrade Starlight together with Astro (`npx @astrojs/upgrade`) and check its changelog for Sätteri support; if asides render as plain text, switch to `unified()` until Starlight catches up — **unverified** current behaviour.

### Zod in content collections
Astro 6 moved to Zod 4. Import `z` from `astro/zod` (re-exporting from `astro:content` was deprecated) — so `z.email()`, `z.url()` and `{ error }` work in collection schemas just like the app code in [[Forms and Validation with React Hook Form and Zod]]. **Unverified** whether the `astro:content` re-export is fully removed in v7.

## Live and remote content
- **Content Layer loaders** pull from anywhere at build: `glob()`/`file()` for local files, or a custom loader for GitHub Releases, a headless CMS or Notion.
- **Live collections** (Astro 6+) fetch at request time on on-demand pages — useful for a status or "latest version" page that must never be stale.
```ts
// src/content.config.ts — a build-time loader for GitHub Releases. Not run — check before use.
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

const ghReleases = defineCollection({
  loader: async () => {
    const r = await fetch("https://api.github.com/repos/YOUR_USER/shrinkr/releases?per_page=30", {
      headers: { accept: "application/vnd.github+json", ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
    });
    const list = (await r.json()) as { tag_name: string; name: string; published_at: string; body: string; draft: boolean }[];
    return list.filter((x) => !x.draft).map((x) => ({ id: x.tag_name, title: x.name, date: x.published_at, body: x.body }));
  },
  schema: z.object({ title: z.string(), date: z.coerce.date(), body: z.string() }),
});
export const collections = { ghReleases };
```
Render `body` (GitHub Markdown) with the collection's `render()` only if your loader stores it as rendered content; otherwise convert at build with a Markdown library — and never inject untrusted HTML without sanitising ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

## Writing docs AI assistants and search can use
- One task per page, the answer in the first paragraph, exact UI labels in **bold**, and version-specific notes dated.
- Publish `/llms.txt` (an index of doc pages) and optionally `/llms-full.txt`; Starlight has a community plugin (`starlight-llms-txt`) — impact **unverified**, cost near zero.
- Error messages in the app should link to a specific docs anchor (`/docs/troubleshooting/codec-not-found`), and that page should repeat the error text so users who search the message land on it.

## Worked example
**Goal:** Shrinkr, an example image-resizer CLI tool, gets `/docs` (Starlight), `/blog` (devlog) and `/changelog` inside one Astro 7 project, so there is one deploy, one design and one domain.

Not run — check before use.

**Step 1 — project.** Start from the Astro marketing site and add Starlight mounted under `/docs`:
```bash
npx astro add starlight mdx sitemap
pnpm add @astrojs/rss
```
Put docs content in `src/content/docs/docs/…` so URLs become `/docs/...` (Starlight uses the folder path), and keep marketing pages in `src/pages`.

**Step 2 — docs structure (tasks, not menus).**
```text
docs/
  getting-started/install.md            Install and verify the download
  getting-started/first-resize.md       Resize your first folder of images
  guides/presets.md                     Save sizes and formats as presets
  guides/watch-folder.md                Resize new files automatically
  troubleshooting/heic.md               "Can it open iPhone (HEIC) photos?"
  troubleshooting/codec-not-found.md    Error: image codec not found
  reference/cli-flags.md                Every flag, default and range
```
The HEIC page answers the number-one pre-sale question; link it from the landing page FAQ.

**Step 3 — check Markdown under Sätteri.** Run `pnpm build`, open three docs pages and one blog post, and look for: asides rendering, code-block titles, tables, heading anchors. If any remark plugin was in use, decide: delete (built in now), port, or `unified()`.

**Step 4 — devlog collection** with the schema shown above (import `z` from `astro/zod`), posts in `src/content/blog/`, RSS at `/rss.xml`, generated OG images ([[SEO and Metadata]]).

**Step 5 — changelog.** Either one Markdown file per release (simple, reviewable in PRs) or the GitHub Releases loader above (single source of truth). Render on `/changelog` with an anchor per version, and link the app's "What's new" dialog to `/changelog#v1-6-0`.

**Step 6 — search.** Starlight's Pagefind index covers `/docs`. To include blog posts, add `data-pagefind-body` to the blog article element and run Pagefind over the whole `dist/` (check Starlight's Pagefind options so the indexes do not conflict).

**Step 7 — deploy** as one static site ([[Hosting and Deploying Websites]]); docs URLs never move again — redirects for any that do.

## Pitfalls
- **Upgrading to Astro 7 and assuming remark plugins still run** — under Sätteri they are silently skipped unless you opt into `unified()`. Check built pages.
- **Unclosed HTML in MDX** — the Astro 7 Rust compiler now fails the build instead of fixing it.
- **Pinning to the GitHub API without a token in CI** — 60 requests/hour unauthenticated; use `GITHUB_TOKEN`.
- **Docs that describe the UI instead of tasks** — users search for goals.
- **Screenshots that go stale every release** — prefer short text steps; date screenshots.
- **Separate repo nobody updates** — keep docs in the app repo or update them in the release checklist.
- **Draft posts shipping to production** — filter `draft` in `getCollection` for production builds.
- **Breaking URLs when reorganising** — add redirects; old links live in Reddit threads and videos forever.
- **Picking a pre-release major** (VitePress 2 alpha, Docusaurus 4 dev) for something you need to maintain.

## FAQ
**Starlight inside the marketing site, or a separate `docs.` subdomain?** Inside (`/docs`) for one deploy, shared design and SEO on one host. Separate only if docs need a different framework or team.

**Does Astro 7 break my blog?** Plain Markdown and MDX keep working, faster. What breaks is remark/rehype plugins (skipped under Sätteri), unclosed HTML (now an error) and inline whitespace (`compressHTML: 'jsx'`).

**Should I use a CMS?** Not while you are the only writer. Markdown in Git gives versioning and reviews for free. Add Keystatic or Decap later if someone non-technical writes posts.

**How do I do versioned docs in Starlight?** Use a community versioning plugin, or keep "current" docs only and put version-specific notes inline ("Since 1.6"). For a desktop utility, current-only plus a changelog is usually enough.

**What should the first five docs pages be?** Install, first success (one resize, one habit, one level), the top pre-sale question ("is it safe with anti-cheat?" for a game tool; "where is my data stored?" for a privacy product; "does it open my file format?" for a file tool), the most common error, and a settings reference.

**RSS still worth it?** Yes: it costs nothing, power users and aggregators use it, and it feeds newsletter tools.

**Comments on a devlog?** giscus (GitHub Discussions) if your audience has GitHub accounts; otherwise point to Discord. Avoid running a comment database yourself.

**Can the desktop app show docs offline?** Ship a small offline help page or link out; do not embed the whole docs site in the app.

## What great looks like
A docs site or blog is production-grade when:
- [ ] **A new user reaches a first success in under five minutes** from the docs home ("Start here" → install → first task).
- [ ] **Every page answers one task or question**, states it in the title, and puts the answer in the first paragraph.
- [ ] **Search finds error messages verbatim** (troubleshooting pages repeat the exact error text).
- [ ] **Navigation shows where you are**: sidebar highlight, breadcrumbs, on-page table of contents for pages longer than ~3 screens, prev/next links.
- [ ] **Code blocks** have a language label, copy button, file name where relevant, and are tested or at least dated.
- [ ] **Reading comfort**: 60–75 characters per line, 1.6–1.75 line height for body text, clear heading scale, both themes pass contrast.
- [ ] **Zero client JS beyond search** (and maybe a theme toggle) on content pages; LCP under 2 s on mobile.
- [ ] **Feeds and metadata**: RSS, sitemap, per-page title/description/OG image, `dateModified` shown and in JSON-LD.
- [ ] **URLs are permanent**; any move ships a redirect in the same commit.
- [ ] **Docs are updated in the same pull request as the feature** (a checklist item in the PR template).

## A docs page template that works
```md
---
title: Resize a folder of photos
description: Shrink every image in a folder to a maximum width in one command, keeping the originals.
sidebar: { order: 2 }
---

Run `shrinkr resize ./photos --max-width 1600` to create resized copies in `./photos/resized`. Originals are not changed.

## Before you start
- Shrinkr 1.4 or later (`shrinkr --version`)

## Steps
1. …
2. …

## Check it worked
You should see `Resized 42 images (118 MB → 21 MB)`.

## If something goes wrong
- **Error: image codec not found** → [Install the HEIC codec](/docs/troubleshooting/codec-not-found/)

## Related
- [[Internationalisation for Websites and Web Apps]] (added 2026-12-01)
- [Save sizes as presets](/docs/guides/presets/)
```
The order — answer, prerequisites, steps, check, troubleshooting, related — matches how people scan and how AI assistants quote docs.

## Blog polish recipes (Astro)
Not run — check before use.

**Paginated index** (`src/pages/blog/[...page].astro`):
```astro
---
import { getCollection } from "astro:content";
import type { GetStaticPaths } from "astro";
export const getStaticPaths = (async ({ paginate }) => {
  const posts = (await getCollection("blog", ({ data }) => !data.draft))
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
  return paginate(posts, { pageSize: 12 });
}) satisfies GetStaticPaths;
const { page } = Astro.props;
---
<ul>{page.data.map((p) => <li><a href={`/blog/${p.id}/`}>{p.data.title}</a></li>)}</ul>
<nav aria-label="Blog pages" class="flex justify-between">
  {page.url.prev ? <a href={page.url.prev} rel="prev">Newer posts</a> : <span />}
  {page.url.next ? <a href={page.url.next} rel="next">Older posts</a> : <span />}
</nav>
```

**Tag pages** (`src/pages/blog/tags/[tag].astro`):
```astro
---
import { getCollection } from "astro:content";
export async function getStaticPaths() {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  const tags = [...new Set(posts.flatMap((p) => p.data.tags))];
  return tags.map((tag) => ({ params: { tag }, props: { posts: posts.filter((p) => p.data.tags.includes(tag)) } }));
}
const { tag } = Astro.params; const { posts } = Astro.props;
---
<h1>Posts tagged “{tag}”</h1>
```
Keep tags few and meaningful (5–15 total); dozens of one-post tag pages are thin content.

**Reading time and table of contents** from the rendered headings:
```astro
---
const { Content, headings } = await render(post);
const words = post.body?.split(/\s+/).length ?? 0;
const minutes = Math.max(1, Math.round(words / 230));
const toc = headings.filter((h) => h.depth === 2 || h.depth === 3);
---
<p class="text-sm text-muted-foreground">{minutes} min read</p>
{toc.length > 2 && (
  <nav aria-label="On this page" class="toc">
    <ol>{toc.map((h) => <li class={h.depth === 3 ? "ml-4" : ""}><a href={`#${h.slug}`}>{h.text}</a></li>)}</ol>
  </nav>
)}
<Content />
<script>
  // Highlight the current section in the TOC (scroll-spy); progressive enhancement only
  const links = new Map([...document.querySelectorAll<HTMLAnchorElement>(".toc a")].map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      links.forEach((a) => a.removeAttribute("aria-current"));
      links.get(e.target.id)?.setAttribute("aria-current", "true");
    }
  }, { rootMargin: "0px 0px -70% 0px" });
  links.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
</script>
```
Style `.toc a[aria-current]` with a left border and bolder weight. Put the TOC in a sticky right column on wide screens (`lg:sticky lg:top-24`) and collapse it into a `<details>` above the article on phones.

**Related posts** by shared tags, computed at build time:
```ts
const related = (await getCollection("blog", ({ data }) => !data.draft))
  .filter((p) => p.id !== post.id)
  .map((p) => ({ p, score: p.data.tags.filter((t) => post.data.tags.includes(t)).length }))
  .filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.p);
```

**Article typography** with Tailwind Typography and your tokens:
```html
<article class="prose prose-lg dark:prose-invert mx-auto max-w-[68ch]
                prose-headings:scroll-mt-24 prose-a:text-primary prose-img:rounded-xl prose-pre:border">
```
`scroll-mt-24` stops anchored headings hiding under a sticky header.

## Docs generated from the source of truth
Hand-written reference pages drift. Generate them at build time from the same data the product uses: CLI `--help` JSON, an OpenAPI file, a Discord bot's command definitions, a config schema (`z.toJSONSchema()`), or a settings registry. Write guides by hand; generate references.

## Second worked example: docs for a Discord bot
**Goal:** a docs site for an example community Discord bot with ~40 slash commands, where the command reference never goes stale. Starlight on Astro 7, deployed as static files. Command design itself is covered in [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

Not run — check before use.

**Step 1 — export the command definitions.** The bot already registers commands from typed definitions (name, description, options, default member permissions). Add a script in the bot repo that writes them to `commands.json` during CI and publishes it as a build artifact, or commit it to the docs repo.

**Step 2 — a content loader turns JSON into pages.**
```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { z } from "astro/zod";

const Option = z.object({ name: z.string(), description: z.string(), type: z.string(), required: z.boolean().default(false) });
const commands = defineCollection({
  loader: file("src/data/commands.json"),          // array of objects, each with an "id"
  schema: z.object({
    name: z.string(), description: z.string(), category: z.enum(["moderation", "levels", "fun", "utility", "admin"]),
    options: z.array(Option).default([]), permissions: z.array(z.string()).default([]), cooldownSec: z.number().optional(),
  }),
});
export const collections = { commands };
```
```astro
---
// src/pages/docs/commands/[id].astro — one page per command, inside the Starlight layout
import StarlightPage from "@astrojs/starlight/components/StarlightPage.astro";
import { getCollection } from "astro:content";
export async function getStaticPaths() {
  return (await getCollection("commands")).map((c) => ({ params: { id: c.id }, props: { c } }));
}
const { c } = Astro.props;
---
<StarlightPage frontmatter={{ title: `/${c.data.name}`, description: c.data.description }}>
  <p>{c.data.description}</p>
  {c.data.permissions.length > 0 && <p><strong>Needs:</strong> {c.data.permissions.join(", ")}</p>}
  <table>
    <thead><tr><th>Option</th><th>Type</th><th>Required</th><th>What it does</th></tr></thead>
    <tbody>{c.data.options.map((o) => <tr><td><code>{o.name}</code></td><td>{o.type}</td><td>{o.required ? "Yes" : "No"}</td><td>{o.description}</td></tr>)}</tbody>
  </table>
</StarlightPage>
```

**Step 3 — hand-written guides** for tasks: "Set up levelling roles", "Send welcome messages", "Give moderators access to logs". Each guide links to the generated command pages it uses.

**Step 4 — permission clarity.** A "Permissions the bot asks for and why" page listing every OAuth2 scope and bot permission, matching the invite link. Server owners read this before inviting ([[Discord Bot Security, Permissions and Abuse Prevention]]).

**Step 5 — search tuned for commands.** Users search `/warn` or "warn" — make sure the command page title includes the slash form and the description includes the plain word.

**Step 6 — changelog with command diffs.** CI compares the new `commands.json` with the previous one and drafts changelog lines ("Added `/remind`", "`/ban` gained `delete_days`"). A person edits the wording before release.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| `import { z } from "astro:content"` in new Astro 6/7 code | `import { z } from "astro/zod"` |
| Using `post.slug` (Astro 4 legacy collections) | Content Layer entries use `post.id` |
| `Astro.glob()` for posts | Removed; use content collections |
| Expecting remark/rehype plugins to run on Astro 7 by default | Sätteri default; opt into `unified()` or port |
| Hand-writing a reference table that duplicates code | Generate it from the source of truth |
| One giant "Documentation" page | One task per page with a sidebar |
| Tag cloud with 80 tags of one post each | 5–15 curated tags |
| Draft posts visible in production | Filter `draft` in every `getCollection` call (index, RSS, sitemap, tag pages) |
| Dates rendered with the build machine's locale and time zone | Fixed locale and `timeZone: "UTC"` in `toLocaleDateString` |

## More FAQ
**How long should a blog post be?** As long as the task needs. A how-to that solves the problem in 600 words beats a padded 2,000-word one. Comparisons and deep guides naturally run longer.

**Can a docs site and the app share components?** Starlight accepts components from React, Svelte or Vue islands, so a live demo widget from the app can be embedded. Keep it lazy (`client:visible`) and keep the static text useful without it.

**How do I show different docs for different app versions without full versioning?** Inline badges ("New in 2.3"), a version selector only on the changelog, and a "You are on an older version?" callout that links to the archived PDF or a Git tag of the docs.

**Should docs have a feedback widget?** A simple "Was this page helpful? Yes/No" that sends an analytics event is enough; read the "No" pages monthly and rewrite them.

**Is MDX necessary?** Only when pages need components (tabs, live demos, generated tables). Plain Markdown is faster to write, easier for non-developers, and safer under the Astro 7 compiler.

## Unverified / changes fast
- Starlight behaviour under Sätteri on Astro 7 (asides, Expressive Code): **unverified**.
- `unified` import path from `@astrojs/markdown-remark` and exact option name `markdown.processor`: from the v7 upgrade guide summary and API reference title; **verify before use**.
- `astro/zod` vs `astro:content` `z` deprecation status in v7: **unverified**.
- Display-maths-as-code-block bug: single community report, **unverified**.
- Starlight's current version and `social` config shape: **unverified** — check the Starlight changelog.
- Docusaurus v4 timeline and VitePress 2 stable: **unverified**.
- Astro 6 bundled Zod major: **unverified**.
- MkDocs Material maintenance status: **unverified**.
- Astro `file()` loader requiring an `id` on each JSON entry and the `StarlightPage` component import path: as in Starlight/Astro 5–6 docs; **unverified** on Astro 7.
- Words-per-minute for reading time (230) is a convention, not a standard.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — Starlight, Docusaurus and blog repos to copy structure from.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — dev-tool docs sites that are good models.
- [[Template - Astro Marketing Site]] — Build Kit starter that this docs/blog setup extends.
- [[Documentation for Solo Products]] — what to write, not just how to host it.
- [[Blogs, Newsletters and Communities]] — where to syndicate devlog posts.
- Astro 7 upgrade guide: https://docs.astro.build/en/guides/upgrade-to/v7/ — Sätteri, compiler, `compressHTML`.
- Astro `unified()` processor reference: https://docs.astro.build/en/reference/markdown-processors/unified/ — keeping remark/rehype.
- Starlight docs: https://starlight.astro.build — config, sidebar, plugins.
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] — where the command definitions in the second example come from.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — Sätteri default, `@astrojs/markdown-remark` optional, Rust compiler strictness, `compressHTML: 'jsx'`, `@astrojs/db` removed (checked 2026-11-28)
- https://www.netlify.com/changelog/2026-06-22-astro-7/ — remark/rehype pipeline no longer included by default (checked 2026-11-28 via search)
- https://astro.build/blog/astro-640/ — Sätteri opt-in in 6.4, unified plugins need `unified()` or porting (checked 2026-11-28 via search)
- https://cdn.jsdelivr.net/npm/astro-mermaid@2.1.0/README.md — Sätteri mdast plugin on Astro 7, order before Starlight (checked 2026-11-28 via search)
- https://dev.to/ashish-codejourney/astro-7-renders-your-display-maths-as-a-code-block-and-wont-tell-you-cp0 — display maths gotcha (checked 2026-11-28 via search, single source)
- https://starlight.astro.build — Starlight setup, sidebar, Pagefind (checked 2026-11)
- https://docusaurus.io/blog/releases/3.10 — 3.10 is the last 3.x, prepares for v4 (checked 2026-11)
- https://github.com/facebook/docusaurus/releases — 3.10.2 (2026-04-30) (checked 2026-11)
- https://www.pkgpulse.com/guides/docusaurus-vs-vitepress-vs-nextra-vs-starlight-2026 — VitePress 1.6.4 stable / 2.0 alpha (checked 2026-11, secondary)
- https://infoq.com/news/2026/03/rspress-docs-2-release — Rspress 2.0 (checked 2026-11)
- https://docs.astro.build/en/guides/content-collections/ — content collections, loaders (checked 2026-11)
- https://pagefind.app — static search
- https://docs.astro.build/en/guides/routing/#pagination — `paginate()` and `page.url.prev/next` (checked from memory 2026-12-01)
- https://starlight.astro.build/guides/pages/#custom-pages — `StarlightPage` for custom routes (checked from memory, **unverified**)
- https://github.com/tailwindlabs/tailwindcss-typography — `prose` modifiers (checked from memory)

## Related
- [[Maps and Location on the Web with MapLibre and Leaflet]] (game-world maps for wikis) (added 2026-12-01)
- [[Web Development MOC]] · [[Documentation for Solo Products]] · [[Versioning, Changelogs and Release Notes]]
- [[Build a Website Start to Finish]] · [[SEO and Metadata]] · [[Hosting and Deploying Websites]] · [[Building an Audience Before Launch]]
