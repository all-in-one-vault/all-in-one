---
created: 2026-12-01
updated: 2026-11-30
tags: [ui-reference, docs, documentation, developer-portal, api-reference, starlight, docusaurus, sphinx, mkdocs]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "31 documentation-site and developer-portal references with images and written specs (Cloudflare, Netlify, Biome, Knip, Aspire, PaperMC, SST, Style Dictionary, sharp, OpenAI Agents SDK, Kinde, Jest, Redux, Home Assistant, Ionic, Novu, LiveKit, Hasura, Furo, PyData, Material for MkDocs, Fumadocs, Redoc, Outline), covering docs home pages, three-column article layouts, sidebars, on-this-page TOCs, callouts, code blocks, SDK pickers and API reference pages, with Starlight/Docusaurus/Tailwind rebuild hints."
use-when: ["building a documentation site, developer portal or help centre", "choosing between Starlight, Docusaurus, Fumadocs, Nextra, VitePress, MkDocs Material and Sphinx themes", "designing a docs home page, sidebar, table of contents, callouts or code blocks", "laying out an API reference (endpoints, parameters, request/response samples)", "writing a command reference for a CLI tool or Discord bot"]
stack: [astro, starlight, docusaurus, react, mdx, tailwind, python, sphinx, mkdocs, openapi]
level: intermediate
verified: 2026-12-01
---

# Documentation Site and Developer Portal UI References

Screens from real documentation sites, each with a written spec. Docs are a product surface: most developers decide whether a tool is serious by its docs, and most support tickets are docs failures. The layouts below are remarkably consistent, which is good news — users already know how to read them, so the job is to execute the standard layout well rather than invent a new one. How to write and organise the content is in [[Documentation for Solo Products]]; how to host and build docs sites is in [[Static Sites, Docs and Blogs]]. Part of [[UI References MOC]].

> [!summary] TL;DR
> - **The standard article layout is three columns:** left sidebar navigation (240–300 px), centred article (max ~70–75 characters per line, about 720–800 px), right "On this page" TOC (180–240 px) that highlights the current heading. Collapse to one column with a menu button under ~1024 px.
> - **Top bar = logo + product name, search (with a ⌘K/Ctrl K hint), a few top-level sections, theme toggle, GitHub/Discord icons.** Search is the most-used control on any docs site.
> - **Docs home pages are card grids:** a short hero ("Welcome to …", one sentence) then 3–6 entry cards (Get started, Guides, API reference, Changelog) or product cards (Cloudflare, PaperMC, STACKIT, Netlify).
> - **Callouts (note/tip/caution/danger) and code blocks with copy buttons, filename titles and package-manager tabs** are the core components; get them right and most pages look professional.
> - **API reference = two panes:** parameters and descriptions on the left, request/response samples on the right in a dark panel (Redoc, Stripe-style). HTTP methods get coloured badges (GET green, POST blue, DELETE red).
> - **2025–2026 additions:** "Copy Markdown" / "Open in ChatGPT/Claude" buttons and `llms.txt` for AI readers (Fumadocs, Mintlify-style sites), SDK picker grids (Kinde), version switchers and "Edit this page" links.

## Use this note when
- You are building a docs site, developer portal, knowledge base, help centre or the "Docs" section of a product website.
- You need concrete references for the docs home, the article page, the sidebar, the TOC, callouts, code blocks or an API reference.
- You are choosing a docs framework and want to see what each looks like out of the box.
- Read instead: [[Documentation for Solo Products]] for what to write and how to structure it (Diátaxis); [[Static Sites, Docs and Blogs]] for framework set-up and hosting; [[Sleek Landing Page and Marketing Site References]] for the marketing site that links to the docs; [[Search UX - Search Boxes, Results and Filters]] for search box and results design; [[Navigation and Information Architecture]] for organising a large sidebar.

All images were checked to load on 2026-12-01. Starlight images come from the Starlight showcase assets in the `withastro/starlight` repo; Docusaurus images from the showcase data in `facebook/docusaurus` (some showcase captures are several years old and show an older design of that site — the layout lesson still holds). Hex values were measured from each image (6-colour quantise); accents read by eye are marked "(est.)". The showcase thumbnails are 800×450 or 640×320, so small text in specs is read at low resolution.

## Docs home pages and portals

*(Screenshot `documentation-site-and-developer-portal-ui-referen-01-cloudflare-docs-dark-home-with-hero-illustration-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/developers.cloudflare.com.png -->

> [!example]- Spec: Cloudflare Docs — portal home (Starlight)
> **What:** developers.cloudflare.com home, dark theme.
> **Layout:** Top bar: orange cloud logo + "Cloudflare Docs", search field with an "ask AI" icon, links (Product directory, Learning paths, Status, Support, Log in), GitHub/X/YouTube icons, "Dark" theme select. Hero: a row of underlined utility links (Products, Subscriptions and billing, API, Changelog, Glossary, Architectures), 40 px "Welcome to Cloudflare", one-line sub, isometric illustration right. Then four bordered cards in a row: Featured, Developer Products, AI Products, Zero Trust, each a list of links with → arrows.
> **Palette:** `#181818` background, `#3C3737` borders/dividers, `#1A1828` illustration shadows, orange `#F6821F` (est., brand) links/arrows and logo, white text.
> **Type:** Inter-like; hero 40 px bold; card titles 16 px semibold; links 13 px.
> **Components:** Link-list cards with chevrons, utility link row, theme select (Light/Dark/Auto).
> **Why it works:** A huge product catalogue is reduced to four obvious doors, each with its top 5 tasks ("Add web analytics", "Troubleshoot errors"), so most visitors are one click from an answer.
> **Rebuild:** Starlight custom `index.mdx` with `template: splash` and `<CardGrid>`; card = `<Card title="Developer Products">` + `<LinkCard>` list. Tailwind: `grid gap-4 md:grid-cols-4 [&>*]:border [&>*]:border-white/10 [&>*]:rounded-lg [&>*]:p-5`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [Cloudflare Docs](https://developers.cloudflare.com/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-02-netlify-docs-light-home-with-three-entry-cards.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/docs.netlify.com.png -->

> [!example]- Spec: Netlify Docs — light home with entry cards
> **What:** docs.netlify.com home, light.
> **Layout:** Top bar: teal "netlify docs" wordmark, mega-menu sections (Start, Build, Deploy, Manage, Extend, Reference, Resources each with ▾), search icon, theme toggle, avatar. Hero: 36 px "Netlify Documentation" + one line. Three equal cards (Start with AI, Start with a framework, What's new), each icon top-left, bold title, 2-line description, ↗ in the bottom-right corner. "FEATURES" eyebrow label below.
> **Palette:** `#FEFEFE` background, `#DCDDDE` card borders, `#0F172A` (est.) text, teal `#32E6E2`/`#05BDBA` (est.) brand mark, blue `#2563EB` (est.) eyebrow.
> **Type:** Pangea/Mulish-like geometric sans; hero 36 px bold; card title 17 px semibold; body 14 px grey.
> **Components:** Mega-menu top nav (no left sidebar on the home), entry cards with corner arrows, eyebrow labels.
> **Why it works:** The home drops the sidebar entirely and asks "how do you want to start?" — AI, framework or news — matching three real visitor intents.
> **Rebuild:** `grid md:grid-cols-3 gap-6`; card `relative rounded-lg border p-6 hover:border-slate-400` with `<span class="absolute bottom-4 right-4">↗</span>`; whole card is one `<a>`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [Netlify Docs](https://docs.netlify.com/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-03-biome-dark-home-with-announcement-banner-hero-and-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/biomejs.dev.png -->

> [!example]- Spec: Biome — tool home with announcement bar
> **What:** biomejs.dev home (a JS toolchain) built on Starlight.
> **Layout:** Top bar: logo, Docs / Enterprise / Playground, search with ⌘K, many social icons, Blog, theme select, language select ("English"), version select ("v2.x"). Full-width blue announcement bar ("Biome v2.3 is out with support for Vue, Svelte, and Astro."). Hero on a navy gradient: 32 px two-line headline, one-line sub, primary "Get started →" (filled blue) and "View on GitHub ↗" (outlined). Logo lockup right. Below: centred feature section "Format code like Prettier, save time".
> **Palette:** `#16171A` base, `#151A2F` navy gradient, `#445E7D` mid-blue, blue `#60A5FA` (est.) primary button and links, announcement bar `#4F8EF7` (est.).
> **Type:** Inter; headline 32 px bold.
> **Components:** Announcement bar with inline link, version switcher, language switcher, two-button hero.
> **Why it works:** Version and language selectors are visible in the top bar, not buried, which matters for a tool with breaking major versions.
> **Rebuild:** Starlight `banner` frontmatter for the announcement; version select via a custom `SiteTitle` or `Header` component override.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [Biome](https://biomejs.dev/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-04-knip-dark-home-with-orange-logo-tile-and-getting-s.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/knip.dev.png -->

> [!example]- Spec: Knip — single-tool docs home
> **What:** knip.dev home (find unused files/deps).
> **Layout:** Slim top bar (logo, search, GitHub/Discord/X, theme). Hero: 64 px "Knip" wordmark-style title, two-line value statement, orange pill "Let's Get Started →", outlined pill "NEW: Announcing Knip v3 canary", text link "View on GitHub ↗". Huge orange rounded-square app icon (scissors) right. Below: dark cards with small orange icon squares: Getting Started, Why Use Knip?, Troubleshooting.
> **Palette:** `#2A2A2A` background, `#1C1B1B` cards, orange `#F28C28` (est.; measured `#AF7A4B` incl. anti-aliasing) brand, `#3D2A1C` shadow tint, light grey text.
> **Type:** Large humanist sans for title; 15 px body.
> **Components:** News pill as a secondary CTA, icon-square cards.
> **Why it works:** One brand colour on near-black gives instant identity; the "NEW" pill turns release news into a CTA without a banner.
> **Rebuild:** Pill `rounded-full border border-white/30 px-4 h-9 text-sm`; icon square `size-6 rounded-md bg-orange-500 grid place-items-center`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [Knip](https://knip.dev/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-05-aspire-violet-docs-home-with-3d-logo-and-purple-ca.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/aspire.dev.png -->

> [!example]- Spec: Aspire — branded violet docs home
> **What:** aspire.dev home (Microsoft's .NET Aspire), dark violet theme.
> **Layout:** Top bar of icons only (RSS, social, theme, language). Hero: eyebrow "Aspire" in lilac, 40 px two-line headline "Your stack, streamlined.", 3-line sub, filled violet "Get Aspire" and outlined "Explore Docs" pills. A 3D stacked-layers logo right. Below: a full-width violet card "Free and open source" with a bold title and a paragraph.
> **Palette:** `#201E33` background, `#6D5DA6` violet (measured) card and button, `#2E1E62` deep violet, white text, `#B8A8F0` (est.) eyebrow.
> **Type:** Segoe/Inter; headline 40 px bold.
> **Components:** Eyebrow + headline + sub, pill pair, full-width colour card.
> **Why it works:** A tinted background (violet-black, not pure black) carries the brand through every page; the full-width colour card breaks the page rhythm for one key message.
> **Rebuild:** Starlight custom CSS: `:root[data-theme="dark"] { --sl-color-black: #201E33; --sl-color-accent: #6D5DA6; --sl-color-accent-high: #D8D0FF; }`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [Aspire](https://aspire.dev/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-06-papermc-docs-dark-home-with-project-cards-for-pape.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/docs.papermc.io.png -->

> [!example]- Spec: PaperMC Docs — multi-project portal
> **What:** docs.papermc.io (Minecraft server software) portal home.
> **Layout:** Top bar: logo, centred search with "Ctrl K", icons, theme. Hero: 32 px "PaperMC Docs", one-line scope ("all projects under the PaperMC umbrella, including Paper, Velocity and Folia"), paper-plane logo over a stack of coloured cards right. 2-column grid of project cards: coloured square icon + name + description (Paper, Velocity, Folia, Waterfall with a red ⚠ "discontinued", Adventure, Miscellaneous).
> **Palette:** `#111111` background, `#131112` cards, `#313130` borders, per-project icon colours (orange, purple, green, red) (est.), white text.
> **Type:** 18 px card titles, 12 px descriptions.
> **Components:** Project cards with status warning icon.
> **Why it works:** Each project keeps its own colour, used later in its sidebar section, so users always know which product's docs they are reading; deprecated items are still listed but flagged.
> **Rebuild:** Card `grid grid-cols-[auto_1fr] gap-x-3`, icon `size-5 rounded bg-[var(--project)]`; warning icon `aria-label="Discontinued"`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [PaperMC Docs](https://docs.papermc.io/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-07-stackit-docs-home-with-teal-glass-illustration-and.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/docs.stackit.cloud.png -->

> [!example]- Spec: STACKIT Docs — cloud portal with illustrated hero
> **What:** STACKIT (cloud provider) docs home.
> **Layout:** Top bar with Products / Platform / Developer Tools / More, search "Search the Docs ⌘K", language, theme and a teal "Portal" button. Large hero with a teal 3D glass-slab illustration filling the right half; "Welcome to the STACKIT Docs" + 3-line sub on the left. "Discover" heading, four glassy cards (Getting started, Products, Platform, Developer Tools) with outline icons and 3-line descriptions. "Products" section follows.
> **Palette:** `#0A1A26`/`#0B1E2D` deep teal-navy, `#173C49` card fill, teal `#4097A7` (measured) highlights, white text.
> **Type:** 24 px headline, 14 px card titles.
> **Components:** Product console button in the docs header, glass cards.
> **Why it works:** A "Portal" button in the docs header connects reading to doing; the colour scheme matches the console so the two feel like one product.
> **Rebuild:** Cards `bg-white/5 backdrop-blur border border-white/10 rounded-xl p-5`; keep the illustration `aria-hidden="true"`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-08-kinde-docs-light-sdk-picker-grid-with-filter-tabs.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/kinde.com.png -->

> [!example]- Spec: Kinde Docs — SDK picker
> **What:** Kinde (auth provider) docs page "We're here to help" with an SDK grid.
> **Layout:** Top bar: "Kinde Docs", SDKs, API, Website, Sign in, GitHub, theme, search. Centred heading + one line. Tabs: All SDKs (active, underlined), Back end, Front end, Native. Grid of compact pills, each with a logo + name (.NET, Android, Angular "(Community)", Apollo GraphQL, Elixir, Expo, Express, Flutter, iOS, Java, JavaScript, Next.js, Node.js, Nuxt, PHP, Python, React, React Native, Remix, Ruby, SvelteKit, TypeScript). Footer: "Can't find what you need?" with "Start without an SDK" and "Request other SDK ↗". Floating "Help" pill bottom-right.
> **Palette:** `#FFFFFF` page, `#F7F7F7` pills, `#B6B6B6` borders, `#000000` text.
> **Type:** 28 px heading, 13 px pill labels; "(Community)" in smaller grey.
> **Components:** Filter tabs, logo pills, community label, fallback links.
> **Why it works:** The first question for any SDK product is "does it support my stack?"; the grid answers it in one glance and labels community-maintained ones honestly.
> **Rebuild:** `flex flex-wrap gap-2`; pill `inline-flex items-center gap-2 rounded-md border px-3 h-9`; tabs filter by a `data-kind` attribute.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [Kinde Docs](https://docs.kinde.com/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-09-netlify-style-light-tool-home-lychee-broken-link-c.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/lychee.cli.rs.png -->

> [!example]- Spec: lychee — CLI tool docs home (light)
> **What:** lychee.cli.rs (Rust link checker) home.
> **Layout:** Top bar: logo, search with ⌘K, GitHub and theme. Hero: mascot + script wordmark, 36 px "Catch Broken Links in Seconds", one-line sub, pink "Get started →" and outlined "View on GitHub ↗". Below: feature cards (Async…) with small emoji icon tiles.
> **Palette:** `#FFFFFF` background, `#F7F8F9` cards, pink `#E83E8C` (est.; measured `#C99EB7` with anti-aliasing) brand and button, `#111827` (est.) headline.
> **Type:** Headline 36 px extra-bold; body 15 px.
> **Components:** Mascot + wordmark, pill pair, feature cards.
> **Why it works:** For a CLI, the docs *are* the website; one bold promise and a get-started path is all the marketing needed.
> **Rebuild:** Starlight `template: splash` with `hero: { title, tagline, actions: [{ text: "Get started", link: "/guides/", icon: "right-arrow" }] }`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [lychee](https://lychee.cli.rs/)

## Article pages (sidebar + content + TOC)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-10-sst-ion-docs-three-column-page-with-monospace-head.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/ion.sst.dev.png -->

> [!example]- Spec: SST — three-column article with monospace headings
> **What:** SST docs "What is Ion", dark.
> **Layout:** Top bar: logo, Docs / Console, X/Discord/GitHub, "AI" and "Search" buttons. Left sidebar: active page "What is Ion" in orange, uppercase group labels (GET STARTED, CONCEPTS, COMPONENTS) with collapse chevrons and indented items. Centre: 32 px monospace H1, grey lead sentence, body paragraphs with inline links, a navy "NOTE" callout with an ⓘ icon. Right: "ON THIS PAGE" in small caps, list of headings with nested items indented, current one highlighted.
> **Palette:** `#19192C` background, `#30324A` borders and callout fill, `#18192E` sidebar, orange `#F97316` (est.) active link, blue `#7AA2F7` (est.) inline links, `#E5E7EB` body text.
> **Type:** Monospace (IBM Plex Mono-like) for H1/H2 and labels; sans 15 px body.
> **Components:** Grouped collapsible sidebar, note callout, nested TOC.
> **Why it works:** Monospace headings signal "developer tool" brand without hurting body readability (body stays sans).
> **Rebuild:** Starlight overrides: `--sl-font: "Inter"; h1, h2 { font-family: var(--sl-font-mono); }`; callout via `:::note` (Starlight asides).

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [SST](https://sst.dev/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-11-sharp-docs-page-with-green-active-sidebar-item-and.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/sharp.pixelplumbing.com.png -->

> [!example]- Spec: sharp — library docs article
> **What:** sharp (Node.js image library) docs, dark green theme.
> **Layout:** Top bar: logo, tagline "High performance Node.js image processing" beside it, search ⌘K, GitHub, theme. Sidebar: "Home" as a filled light-green pill (active), Installation, API group (Constructor, Input metadata, Output options, Resizing images, Compositing images, Image operations, Colour manipulation, Channel manipulation, Global properties), Performance, Changelog. Centre: 32 px H1, paragraphs with a green hash logo floated right. Right: "On this page" (Overview, Formats, Fast, Optimal, Contributing, Licensing).
> **Palette:** `#141913` background, `#1A2118` sidebar, `#384532` borders, active pill `#9BD47A` (est.) with dark text, white body.
> **Type:** 15 px body, 16 px line-height 1.7.
> **Components:** Pill-style active item (stronger than a text colour), flat API section list.
> **Why it works:** API docs grouped by task (Resizing, Compositing) rather than by class make the sidebar a table of capabilities.
> **Rebuild:** Starlight `sidebar: [{ label: "API", items: [...] }]`; active style `--sl-color-text-accent` + custom CSS `[aria-current="page"] { background: #9BD47A; color: #0D120C; border-radius: 6px; }`.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [sharp](https://sharp.pixelplumbing.com/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-12-openai-agents-sdk-docs-with-quickstart-card-contai.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/openai.github.io.png -->

> [!example]- Spec: OpenAI Agents SDK (JS) — overview with code hero
> **What:** openai.github.io/openai-agents-js overview page.
> **Layout:** Top bar: "OpenAI Agents SDK", wide search with ⌘K, "Python SDK" cross-link, theme, language. Sidebar: Overview (active, blue), Quickstart, Guides ▾ (Agents, Running Agents, Results, Tools, Orchestrating multiple agents, Handoffs, Context management, Models, Guardrails, Streaming, Human-in-the-loop, MCP, Tracing, Configuring the SDK, Troubleshooting, Release process). Centre top: a dark rounded card split in two: left "Quickstart / Build your first agent in minutes. / Let's build ›" (white pill), right a code sample with tabs "Text Agent | Voice Agent" and a copy icon. Then "Overview 🔗" H2 and paragraphs with links and a bullet list of bold terms.
> **Palette:** `#1F2023` background, `#17181A` code card, `#474A4D` borders, blue `#5B9CF6` (est.) links and active item, syntax colours (purple keywords, green strings) (est.).
> **Type:** 15 px body; 26 px H2; code 13 px mono.
> **Components:** Code hero card with tabs, anchor-link icon on headings, cross-SDK link in the header.
> **Why it works:** The first thing on the page is runnable code; the "Python SDK" link catches users who landed on the wrong language.
> **Rebuild:** Starlight `<Tabs>` + `<TabItem label="Text Agent">` inside a custom `<CodeHero>` component; Expressive Code provides copy buttons and frames.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [OpenAI Agents SDK (JS)](https://openai.github.io/openai-agents-js/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-13-astronvim-docs-with-monospace-sidebar-purple-tip-c.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/docs.astronvim.com.png -->

> [!example]- Spec: AstroNvim — terminal-flavoured docs
> **What:** AstroNvim (Neovim config) documentation "Getting Started".
> **Layout:** Everything in monospace. Sidebar items each prefixed with a small coloured emoji/icon (rocket, mappings, configuration ›, recipes ›, reference ›, FAQ). Centre: H1 with rocket icon, a purple "Tip" callout with a link, a large editor screenshot, intro paragraph. Right TOC with icon prefixes too.
> **Palette:** `#1A1D23` background, `#1F1E25` sidebar, `#45434E` borders, purple `#6A3F8F` (est.) tip callout, blue `#61AFEF` (est.) title/links.
> **Type:** Monospace throughout (≈14 px).
> **Components:** Icon-prefixed nav, tip callout, screenshot in content.
> **Why it works:** The docs look like the product (a terminal editor), building trust with the exact audience; icons make a monospace sidebar scannable.
> **Rebuild:** `--sl-font: var(--sl-font-mono)`; sidebar icons via `badge` or a custom `Sidebar` override. Keep body text at ≥ 15 px when using mono.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [AstroNvim Docs](https://docs.astronvim.com/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-14-style-dictionary-docs-home-with-teal-chameleon-log.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/styledictionary.com.png -->

> [!example]- Spec: Style Dictionary — docs home with live demo
> **What:** styledictionary.com home (design token tool).
> **Layout:** Top bar: chameleon logo + name in teal, search, GitHub, Slack, theme. Hero: 40 px title, 3-line description with an underlined spec link, buttons: teal filled "Documentation →", outlined "Migration to Version 4 ⌃", text "GitHub ↗". Chameleon illustration right. "Live Demo" section below ("Below is a showcase of how a set of DTCG tokens would be exported to CSS").
> **Palette:** `#16181B` background, teal `#7FD8D0` (est.; measured `#436265` blended) brand and button, white text.
> **Type:** 40 px bold title, 16 px body.
> **Components:** Migration CTA in the hero, embedded live demo.
> **Why it works:** A tool with a breaking major version puts the migration guide next to "Documentation" — returning users are a big share of traffic.
> **Rebuild:** Hero actions array with a `variant: "minimal"` third link; live demo as an island component (`client:visible`). Related: [[Design Tokens Starter Kit - CSS, Tailwind and XAML]].

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [Style Dictionary](https://styledictionary.com/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-15-tutorialkit-docs-home-with-centred-headline-and-em.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/withastro/starlight/HEAD/docs/src/assets/showcase/tutorialkit.dev.png -->

> [!example]- Spec: TutorialKit — interactive tutorial docs
> **What:** tutorialkit.dev home (StackBlitz interactive tutorials).
> **Layout:** Top bar (logo, search, GitHub/X/Discord, theme). Centred 40 px two-line headline, two-line sub, blue pill "Get Started" and grey pill "Try Demo". Below: a screenshot of a tutorial UI split into lesson text (left, light), file tree + code editor (right, dark) with Reset/Solve buttons.
> **Palette:** `#16181B` background, `#131417` panels, `#71757A` secondary text, blue `#3B82F6` (est.) primary.
> **Type:** Centred headline 40 px bold.
> **Components:** Lesson/editor split preview, Reset and Solve actions.
> **Why it works:** Shows the end product (a lesson beside a live editor) instead of describing it.
> **Rebuild:** For your own interactive docs, embed StackBlitz WebContainers or a Sandpack (`@codesandbox/sandpack-react`) block per lesson.

Source: [Starlight showcase](https://starlight.astro.build/resources/showcase/) · [TutorialKit](https://tutorialkit.dev/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-16-furo-sphinx-theme-customisation-page-split-light-a.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://github.com/pradyunsg/furo/raw/main/docs/_static/demo.png -->

> [!example]- Spec: Furo (Sphinx) — light/dark article
> **What:** Furo theme demo page "Customisation", split diagonally light/dark.
> **Layout:** Left sidebar: project name, search field, nav with blue links (Quickstart, Customisation expanded and bold, children indented: Adding a logo, Changing landing page, Changing colors, Changing fonts, Hiding Contents sidebar), Reference, a "DEVELOPMENT" label, Contributing, Changelog, License, GitHub Repository ↗. Centre: H1 32 px light weight, H2s, inline code in tinted chips, a code block with a Python dict, a "Caution" admonition with an orange left border and icon. Right: "CONTENTS" TOC with nested monospace items.
> **Palette:** Light: `#FFFFFF`/`#F9F9FB` sidebar, `#DBDBDF` borders, blue `#2962FF` (est.) links. Dark: `#131416` background, `#262423` code block, orange `#F09D38` (est.) caution border.
> **Type:** System sans 15–16 px; H1 light weight; code in monospace with a tinted background.
> **Components:** Admonition with coloured left border + header strip, nested collapsible nav, light/dark auto.
> **Why it works:** Furo is the reference for clean Python docs: generous whitespace, light headings and quiet colour, so code and admonitions stand out.
> **Rebuild:** `pip install furo`, `html_theme = "furo"`, override via `html_theme_options = {"light_css_variables": {"color-brand-primary": "#2962FF"}}`.

Source: [GitHub: pradyunsg/furo](https://github.com/pradyunsg/furo)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-17-pydata-sphinx-theme-page-with-top-navbar-version-s.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/pydata/pydata-sphinx-theme/HEAD/docs/_static/theme-demo-screenshot.png -->

> [!example]- Spec: PyData Sphinx Theme — top-nav docs
> **What:** pydata-sphinx-theme docs page "Configure the search field position", split light/dark.
> **Layout:** Top navbar: logo + "PyData Theme", version dropdown ("latest ▾"), top sections (User Guide active and underlined, Contributor Guide, Examples, Changelog ↗, More ▾), search button with "Ctrl + K", theme toggle, GitHub and PyPI icons. Left sidebar shows only the current section's pages under group headings (User Interface, Content and features, Theming and Style, Miscellaneous). Right: "On this page", "Edit on GitHub", "Show Source". Content: H1, paragraphs with inline code chips, code blocks, an orange "Warning" admonition.
> **Palette:** Light `#FFFFFF` + `#D9DADC` borders; dark `#161A23` + `#3F4044`; teal `#0A7D91`/`#4FB2C8` (est.) links and active nav; warning `#C35F00` (est.) header strip.
> **Type:** Open Sans-like 15 px; H1 30 px.
> **Components:** Version switcher, top-level section tabs + per-section sidebar, keyboard hint in search, edit/source links.
> **Why it works:** Splitting navigation into top tabs (sections) and a sidebar (pages in the section) keeps very large docs (NumPy, pandas) navigable.
> **Rebuild:** Docusaurus: `navbar.items` with `type: "docSidebar"` per section; Starlight: separate sidebars via `starlight-sidebar-topics` plugin (**unverified** plugin name; check the Starlight plugin list).

Source: [GitHub: pydata/pydata-sphinx-theme](https://github.com/pydata/pydata-sphinx-theme)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-18-material-for-mkdocs-getting-started-page-with-indi.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/squidfunk/mkdocs-material/master/.github/assets/screenshot.png -->

> [!example]- Spec: Material for MkDocs — getting started
> **What:** Material for MkDocs default theme in a device frame.
> **Layout:** Indigo header: logo, title, theme toggle, search field (white text on a translucent bar), repo info with stars/forks. Second row: navigation tabs (Home, Getting started active, Setup, Reference, Insiders, Blog). Body: left nav (Getting started bold, Installation in blue), centre article (H1 light grey "Getting started", H2 "Installation", "with pip recommended", content tabs "Latest | 8.x" over a code block), right "Table of contents".
> **Palette:** Indigo `#4051B5` (Material default primary), `#FFFFFF` body, `#EBEBEC` code bg, `#6978A6` muted, `#090C17` text.
> **Type:** Roboto 16 px; H1 light 32 px; code Roboto Mono.
> **Components:** Coloured header with integrated search, navigation tabs, content tabs above code, repo stats in header.
> **Why it works:** Content tabs (Latest / 8.x, pip / docker / git) let one page serve several setups without repeating prose.
> **Rebuild:** `theme: { name: material, features: [navigation.tabs, content.tabs.link, content.code.copy] }` plus `pymdownx.tabbed: { alternate_style: true }`. Check the project's status first (see Unverified).

Source: [GitHub: squidfunk/mkdocs-material](https://github.com/squidfunk/mkdocs-material)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-19-fumadocs-banner-with-dark-docs-ui-showing-quick-st.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/fuma-nama/fumadocs/HEAD/apps/docs/public/banner.png -->

> [!example]- Spec: Fumadocs — Next.js docs UI with "Copy Markdown"
> **What:** Fumadocs project banner showing its default docs UI.
> **Layout:** Headline art at the top ("The React.js Documentation Framework") with an orange halftone sphere. Below, the UI: sidebar (logo, collapse icon, search with ⌘K, a "Framework" section switcher dropdown, Introduction group with Quick Start active in a tinted pill, What is Fumadocs, Comparisons, Deploying); content: "Quick Start" H1, sub, buttons "Copy Markdown" and "Open ▾"; right "On this page" with a vertical line indicator and nested items.
> **Palette:** `#000000`/`#100E0D` background, `#1C1712` panels, orange/brown `#6F513E` (measured) tint, active pill `#3A2E1C` (est.), amber `#F0B13B` (est.) active TOC item.
> **Type:** Geist-like sans 14 px; H1 28 px semibold.
> **Components:** Section switcher at the top of the sidebar, "Copy Markdown" for pasting into AI chats, "Open in…" menu, TOC with a moving indicator line.
> **Why it works:** Readers increasingly paste docs into AI assistants; one-click Markdown copy and `llms.txt` serve them without scraping.
> **Rebuild:** `npm create fumadocs-app`; enable the LLM page actions per the Fumadocs docs; publish `/llms.txt` and `/llms-full.txt`.

Source: [GitHub: fuma-nama/fumadocs](https://github.com/fuma-nama/fumadocs)

## Classic Docusaurus layouts

*(Screenshot `documentation-site-and-developer-portal-ui-referen-20-jest-docs-home-with-playing-card-hero-and-feature-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/jest.png -->

> [!example]- Spec: Jest — playful docs home (Docusaurus)
> **What:** jestjs.io home (showcase capture).
> **Layout:** Top navbar: version "29.x ▾", Docs, API, Help, Blog, language, theme toggle, search with key hints. Dark hero with an illustration of fanned playing cards (PASS/FAIL), red buttons GET STARTED / DOCS / CONFIG / GET HELP on the cards. Below: monospace tagline and "It works with projects using: Babel, TypeScript, Node, React, Angular, Vue" (green links). Four feature columns (zero config, snapshots, isolated, great api) with lowercase titles.
> **Palette:** `#212122`/`#171819` background, `#8E9089` muted text, green `#99D07A` (est.) links, red `#C21325` (est.) brand buttons.
> **Type:** Monospace tagline; sans 13 px features.
> **Components:** Version dropdown in navbar, illustrated hero with action buttons.
> **Why it works:** The pass/fail card metaphor explains the product before reading a word.
> **Rebuild:** Docusaurus `src/pages/index.tsx` custom hero; `navbar.items: [{type: "docsVersionDropdown"}]`.

Source: [Docusaurus showcase](https://docusaurus.io/showcase) · [Jest](https://jestjs.io/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-21-redux-docs-home-with-purple-hero-band-and-four-fea.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/redux.png -->

> [!example]- Spec: Redux — classic Docusaurus home
> **What:** redux.js.org home (showcase capture).
> **Layout:** White navbar (Getting Started, Tutorial, Usage Guide, API, FAQ, Best Practices, GitHub, Need help?, theme toggle, search). Purple hero band: title "Redux", tagline, white "Get Started" button. Four feature columns with black line icons: Predictable, Centralized, Debuggable, Flexible, each with a short paragraph and bold key phrases. "Other Libraries from the Redux Team" below.
> **Palette:** `#764ABC` (Redux purple, measured), `#FFFFFF`, `#C4BCD2` light purple text.
> **Type:** 13 px features with bold phrases.
> **Components:** Hero band, 4-up features, related-libraries section.
> **Why it works:** The four adjectives are the whole pitch; bolded phrases make the paragraphs skimmable.
> **Rebuild:** Docusaurus classic preset default home with `--ifm-color-primary: #764ABC;` and the `HomepageFeatures` component.

Source: [Docusaurus showcase](https://docusaurus.io/showcase) · [Redux](https://redux.js.org/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-22-home-assistant-developer-docs-home-with-blue-hero-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/home-assistant.png -->

> [!example]- Spec: Home Assistant Developer Docs — link-column home
> **What:** developers.home-assistant.io home (showcase capture).
> **Layout:** Navbar with dropdowns (Home Assistant, Documenting, Translations, API, Misc, Blog), theme, search. Bright blue hero with the house logo, "Home Assistant Developer Docs", "All you need to start developing", and a small "Not a developer? Go to the normal website" link. Four columns: Document Structure (bold links + one-line explanations), Popular Topics, Recent Blog Posts, Upcoming Events (embedded calendar). Dark footer.
> **Palette:** `#00A9F4` (measured) hero blue, `#FFFFFF`, `#2E6788` dark blue text, `#DEEFF7` light tint.
> **Type:** 13 px links.
> **Components:** "Wrong site?" escape link, link columns with descriptions, embedded events calendar.
> **Why it works:** The escape link catches end users who land on developer docs from search — a cheap fix for a common support problem.
> **Rebuild:** Docusaurus custom page; columns `grid md:grid-cols-4 gap-8`.

Source: [Docusaurus showcase](https://docusaurus.io/showcase) · [Home Assistant Developer Docs](https://developers.home-assistant.io/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-23-react-navigation-docs-home-with-illustrated-phone-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/react-navigation.png -->

> [!example]- Spec: React Navigation — illustrated concept hero
> **What:** reactnavigation.org home (showcase capture).
> **Layout:** Navbar (Docs, Blog, Help, version "6.x ▾", GitHub, theme, search). A lavender page with a central bordered title card "React Navigation" + sub + "Read Docs" (outlined) and "Try It" (filled navy). Around it, line illustrations of phones labelled Stack, Tabs, Modal, Drawer, Deep linking. A migration notice at the bottom ("Coming from v4? Check out our v4 to v5 migration guide").
> **Palette:** `#DEDEF7`/`#F6F6FE` lavender, `#9EA0BF` illustration strokes, navy `#2B2D5C` (est.) button and text.
> **Type:** 32 px bold title; handwriting-style italic labels.
> **Components:** Concept diagram labels, migration notice.
> **Why it works:** Labelled diagrams teach the core vocabulary (stack, tabs, modal, drawer) before the user opens the docs.
> **Rebuild:** SVG illustration with `<text>` labels; keep labels as real text for search and translation.

Source: [Docusaurus showcase](https://docusaurus.io/showcase) · [React Navigation](https://reactnavigation.org/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-24-pnpm-docs-home-with-orange-hero-star-count-and-ill.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/pnpm.png -->

> [!example]- Spec: pnpm — orange hero with social proof
> **What:** pnpm.io home (showcase capture).
> **Layout:** Navbar (Docs, Blog, FAQ, version, language, Sponsor Us, GitHub, theme, search). Orange hero: "pnpm", tagline "Fast, disk space efficient package manager", "Get Started" button and a GitHub star badge. Four illustrated features (Fast, Efficient, Supports monorepos, Strict). "Who's Using This?" logo section.
> **Palette:** `#DA8834`/`#F0A044` (measured) orange, `#FFFFFF`, `#F6F7F7` light grey.
> **Type:** 13 px features; 24 px hero title.
> **Components:** Star badge as proof, illustrated features, users section.
> **Why it works:** The star count and "who's using this" answer "is it safe to adopt?" on the docs home.
> **Rebuild:** Docusaurus classic home; star count from a build-time fetch, not a live client call (rate limits).

Source: [Docusaurus showcase](https://docusaurus.io/showcase) · [pnpm](https://pnpm.io/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-25-ionic-docs-introduction-with-phone-preview-of-comp.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/ionic.png -->

> [!example]- Spec: Ionic — intro page with live phone preview
> **What:** ionicframework.com/docs introduction (showcase capture).
> **Layout:** Navbar: Guide (active), Components, CLI, Native, an upgrade-guide pill, version, search. Left sidebar with grouped sections (Getting Started, Developing, Layout, Theming). Content: H1 "Introduction to Ionic", paragraph, 2×2 cards (Installation Guide, UI Components, Native Functionality, Theming) with icons. Right: an iPhone frame showing a live "Ionic Framework" component list with an iOS/Android toggle above it.
> **Palette:** `#FFFFFF`, `#F6F7F9` cards, `#B2B8C3` borders, blue `#3880FF` (Ionic blue, est.) icons and links.
> **Type:** 28 px H1, 12–13 px sidebar.
> **Components:** Device preview with platform toggle, entry cards.
> **Why it works:** For a UI kit, a live preview next to the text proves the components look native on both platforms.
> **Rebuild:** Right column `sticky top-20` iframe of a demo app; platform toggle swaps `?ionic:mode=ios|md`.

Source: [Docusaurus showcase](https://docusaurus.io/showcase) · [Ionic Docs](https://ionicframework.com/docs)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-26-novu-dark-documentation-overview-with-illustrated-.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/novu-docs.png -->

> [!example]- Spec: Novu — dark overview with step cards
> **What:** Novu (notification infrastructure) docs overview (showcase capture).
> **Layout:** Top bar: logo, centred search with key hints, GitHub, Community, theme. Left sidebar groups (Overview, Platform, Notification Center, Channels). Content: "Documentation" H1, sub, "What is Novu?" H2, three illustrated step cards (Create template, Connect providers, Add trigger), "Discover Novu" section with an icon row. Right: "CONTENTS" TOC.
> **Palette:** `#0D0D0D` background, `#121212` cards, `#383736` borders, pink-red `#E8366B` (est.) logo, amber `#F5C518` (est.) highlights in the illustrations.
> **Type:** 26 px H1, 13 px body.
> **Components:** Step cards that double as a mental model.
> **Why it works:** Three cards = the three steps of the integration; readers know the shape of the work before starting.
> **Rebuild:** `grid md:grid-cols-3` of cards each with an SVG and caption; link each card to its step page.

Source: [Docusaurus showcase](https://docusaurus.io/showcase)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-27-livekit-black-docs-page-with-sidebar-features-list.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/livekit.png -->

> [!example]- Spec: LiveKit — black three-column docs
> **What:** LiveKit docs home (showcase capture).
> **Layout:** Black navbar (logo + "docs", Home, GitHub, Playground). Left sidebar: Home (active, filled dark-blue pill), Guides ▾ (Getting Started, Room Basics ›, Access Tokens, Server APIs, Deployment ›), References ▾ (Client SDKs, Server SDKs), Internals ›. Content: H1 "LiveKit", intro, "Features" bullet list with blue links, "Playground" section. Right TOC.
> **Palette:** `#000000` background, `#202226` borders, `#090D13` active pill tint, blue `#3B82F6` (est.) links.
> **Type:** 30 px H1, 14 px body.
> **Components:** Pill active state, nested chevrons.
> **Why it works:** Pure black suits a real-time video product; the playground link is in the top bar, promoting "try it" over "read it".
> **Rebuild:** Docusaurus theme `--ifm-background-color: #000; --ifm-menu-color-background-active: #0B1A33;`.

Source: [Docusaurus showcase](https://docusaurus.io/showcase)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-28-remotion-light-docs-home-with-large-headline-and-n.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/remotion.png -->

> [!example]- Spec: Remotion — command-first hero
> **What:** remotion.dev home (showcase capture).
> **Layout:** Navbar (Docs, Blog, Showcase, Licensing, Discord, GitHub, theme, search). Hero: 40 px two-line headline "Write videos in React.", 3-line sub, a black command chip `$ npm init video`, "Docs" and "GitHub 7914" buttons. Video preview card right. Below: a code/preview toggle and the line "If you know React you can make videos." with "React" in cyan.
> **Palette:** `#FFFFFF`, `#7C8187` grey text, `#000000` command chip, cyan `#0B84F3` (est.) accent.
> **Type:** 40 px extra-bold headline.
> **Components:** Copyable command chip as the primary CTA, licensing link in the navbar.
> **Why it works:** The first CTA is the install command itself; "Licensing" in the navbar answers a key adoption question for a source-available tool.
> **Rebuild:** `<button onClick={() => navigator.clipboard.writeText("npm init video")}>` styled as a chip with a ✓ state for 1.5 s.

Source: [Docusaurus showcase](https://docusaurus.io/showcase) · [Remotion](https://www.remotion.dev/)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-29-hasura-graphql-engine-dark-documentation-index-wit.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/facebook/docusaurus/main/website/src/data/showcase/hasura.png -->

> [!example]- Spec: Hasura — versioned docs index
> **What:** Hasura GraphQL Engine docs index (showcase capture).
> **Layout:** Navbar: Docs ▾, Product, Blog, Tutorials, version "v2.x ▾", search, GitHub, Pricing, Login, blue "Get Started". Left: product tabs (Hasura Core | Hasura Cloud) above a long collapsible tree. Content: breadcrumb, a "Version: v2.x" badge, H1, intro, then six link groups in a 3-column grid (BASICS, BUSINESS LOGIC, AUTH, CI/CD & DEPLOYMENTS, REFERENCE, LEARN), "Edit this page" link.
> **Palette:** `#141C21` background, `#25323C` sidebar/borders, blue `#1EB4D4`/`#3970FD` (est.) links and CTA.
> **Type:** 13 px links in groups; uppercase 11 px group titles.
> **Components:** Product tabs in sidebar, version badge on the page, grouped link index, edit link.
> **Why it works:** The version badge on the page itself stops users following v1 instructions on v2 — the top docs complaint for versioned products.
> **Rebuild:** Docusaurus versioning (`docs:version`) shows a version banner automatically for non-current versions; add `<span class="badge">Version: v2.x</span>` to the doc item.

Source: [Docusaurus showcase](https://docusaurus.io/showcase)

## API references and knowledge bases

*(Screenshot `documentation-site-and-developer-portal-ui-referen-30-redoc-three-panel-api-reference-with-endpoint-list.gif` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://raw.githubusercontent.com/Redocly/redoc/HEAD/images/redoc-layouts.gif -->

> [!example]- Spec: Redoc — three-panel API reference
> **What:** Redoc (OpenAPI renderer) "Create order" operation; animated GIF cycling layouts.
> **Layout:** Left nav: search, API name, tag groups (Authorization, Products, Orders expanded), operations listed with **method badges right-aligned** (GET green, POST blue, PATCH orange, DELETE red), Webhooks group. Middle: operation title, "Request" with "Collapse all", description, Security box (OAuth2 scopes), "Body application/json required", parameters as a tree: name (bold mono), type and constraints, "required" in red, description, defaults; nested arrays expand with a ⊖ toggle. Right: dark-on-light payload panel "POST /orders" with a JSON example and expand/copy icons. Footer: "API docs by Redocly", theme and layout toggles.
> **Palette:** `#FFFFFF` panels, `#FCFCFD`/`#F9FBFD` nav, `#E4E4E7` borders, method colours GET `#2E7D32`, POST `#1565C0`, PATCH `#E65100`, DELETE `#C62828` (est.), required `#D32F2F` (est.).
> **Type:** Roboto/Inter 13–14 px; parameter names monospace.
> **Components:** Method badges, schema tree with constraints, required markers, sample payload panel, collapse-all.
> **Why it works:** Constraints (length, regex, ranges) are shown inline with each field, so integrators don't guess; the payload is always visible beside the schema.
> **Rebuild:** `npx @redocly/cli build-docs openapi.yaml`, or Scalar / Stoplight Elements for a "try it" console. For a custom build: `grid grid-cols-[260px_1fr_420px]`, right panel `sticky top-0 h-dvh overflow-auto`.

Source: [GitHub: Redocly/redoc](https://github.com/Redocly/redoc)

*(Screenshot `documentation-site-and-developer-portal-ui-referen-31-outline-knowledge-base-with-collections-sidebar-do.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://user-images.githubusercontent.com/380914/110356468-26374600-7fef-11eb-9f6a-f2cc2c8c6590.png -->

> [!example]- Spec: Outline — team knowledge base
> **What:** Outline (open-source team wiki) showing an internal "Webhooks" doc.
> **Layout:** Left sidebar: workspace switcher ("Acme, Inc"), Home, Search, Starred, Templates, Drafts (count badge); "COLLECTIONS" with coloured icons (Brand Design, Design, Engineering expanded → Core Concepts, Backend, Frontend, Documentation active, Integrations & API, Marketing, Research, Support, New collection…); Archive, Trash, Settings, Invite people. Top bar: breadcrumb (Engineering / Documentation), collaborator avatars, Share, Edit, New doc, ⋯. Content: a small "CONTENTS" outline at the left of the article, H1 "Webhooks ★", "You updated 12 minutes ago · Viewed by 6 people", article text with links and inline code.
> **Palette:** `#FFFFFF` content, `#F2F5F8` sidebar, `#A6A8A9` meta text, `#090909` headings, collection colours (orange, green, blue, purple) (est.).
> **Type:** Inter 15–16 px; H1 28 px bold.
> **Components:** Collections with colours, presence avatars, freshness line ("updated … viewed by …"), inline contents.
> **Why it works:** "Updated 12 minutes ago · viewed by 6 people" tells the reader whether to trust the page — the main problem with internal docs.
> **Rebuild:** Show `updatedAt` relative time and an "outdated?" flag after N days; collection colours as tokens.

Source: [GitHub: outline/outline](https://github.com/outline/outline)

## Patterns across these references

| Pattern | Seen in | Rule to copy |
|---|---|---|
| Three-column article | SST, sharp, OpenAI SDK, Furo, PyData, Material, LiveKit | Sidebar 240–300 px, content max ~75 ch, TOC 180–240 px; TOC hidden < 1280 px, sidebar → drawer < 1024 px |
| Search with shortcut hint | Almost all | Visible field (not just an icon) with `⌘K`/`Ctrl K`; results grouped by page with heading context |
| Card-grid docs home | Cloudflare, Netlify, PaperMC, STACKIT, Novu, Hasura | 3–6 entry cards by intent or product; each card is one link |
| Active item as a pill | sharp, LiveKit, Fumadocs | Filled pill for the current page (stronger than colour alone) |
| Callouts with icon + label | SST, Furo, PyData, AstroNvim | 4 kinds max (note, tip, caution, danger); icon + word + colour; left border or tinted box |
| Code blocks | OpenAI SDK, Material, Furo | Copy button, filename/title, language tabs or package-manager tabs, line highlights |
| Version + language switchers | Biome, Jest, Hasura, PyData | In the top bar; non-current versions show a banner |
| "Edit this page" + freshness | PyData, Hasura, Outline | Edit link and last-updated date at the bottom (or top for wikis) |
| API reference two/three panes | Redoc | Schema left, samples right (dark), method badges coloured and labelled |
| AI-reader affordances | Fumadocs, Cloudflare (AI search icon) | Copy Markdown, `llms.txt`, AI search — as additions, never replacing normal search |

## What great looks like (acceptance checklist)
- [ ] Body text 16 px (15 px minimum), line-height 1.6–1.75, line length ≤ 75 characters; headings have anchor links.
- [ ] Search is visible on every page, opens with ⌘K/Ctrl K and `/`, and searches headings and body (Pagefind, Algolia DocSearch or built-in).
- [ ] Sidebar shows where the reader is (active pill + expanded parent) and scrolls independently; the active item is scrolled into view on load.
- [ ] "On this page" TOC highlights the heading in view and is hidden on narrow screens.
- [ ] Every code block has a copy button, a language label or filename, and wraps or scrolls horizontally without breaking the layout; commands have tabs for npm/pnpm/yarn/bun or OS variants.
- [ ] Callouts are limited to four types and use icon + label + colour (not colour alone); contrast ≥ 4.5:1 in both themes.
- [ ] Light and dark themes both tested, including syntax highlighting.
- [ ] Each page ends with previous/next links and "Edit this page"; versioned docs show a banner on old versions.
- [ ] API pages show method badges with text, required fields marked with a word ("required"), and copyable samples in at least two languages.
- [ ] Pages have unique `<title>` and meta descriptions; `llms.txt` and a Markdown export exist if AI tools are a target audience.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Building a custom docs framework from scratch | Weeks of work to reach what Starlight/Docusaurus give on day one (search, i18n, versioning, a11y) | Start from a framework; customise with CSS variables and component overrides |
| Full-width article text on wide screens | 150-character lines are hard to read | `max-width: 72ch` on the article |
| Search as an icon only | Hides the most-used feature | Visible field with shortcut hint |
| Sidebar with 60 top-level items | No scent; users scroll and give up | Group into 5–8 sections; collapse others; use top tabs for big products |
| Code blocks without copy buttons, or copying the `$ ` prompt | Friction and broken commands | Copy button; render the prompt with CSS `user-select: none` |
| Callouts for every paragraph | Nothing stands out | At most one or two per page |
| Only a dark theme | Many readers print, project or prefer light | Ship both, follow `prefers-color-scheme`, allow override |
| API docs listing fields without types/constraints | Integrators guess and file tickets | Generate from OpenAPI; show type, format, range, default, required |
| Method shown by colour only (green/blue/red) | Fails for colour-blind users | Badge text "GET"/"POST" plus colour |
| No "last updated" or version info | Readers follow stale instructions | Git-based last-updated date; version banner |

## Worked example — docs site for a CLI tool with Starlight

**Goal:** documentation for an example CLI ("shrinkpng", an image optimiser) with a splash home, three-column guides, package-manager tabs, callouts and a command reference. Pattern sources: lychee (CLI home), sharp (task-grouped sidebar), OpenAI SDK (code hero), Biome (version in header).

**Tokens:** dark bg `#14161A`, surface `#1B1E24`, border `#2A2F38`, text `#E6E8EB`, accent `#34D399` (emerald; contrast on `#14161A` ≈ 9.9:1, computed), light-theme accent `#047857`.

Not run — check before use. Starlight version checked on npm 2026-12-01: `@astrojs/starlight` 0.43.2 (Astro 7.x).

```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

export default defineConfig({
  site: "https://docs.example.dev",
  integrations: [
    starlight({
      title: "shrinkpng",
      logo: { src: "./src/assets/logo.svg" },
      social: [
        { icon: "github", label: "GitHub", href: "https://github.com/example/shrinkpng" },
      ],
      editLink: { baseUrl: "https://github.com/example/shrinkpng/edit/main/docs/" },
      lastUpdated: true,
      customCss: ["./src/styles/theme.css"],
      sidebar: [
        { label: "Start here", items: ["getting-started", "installation"] },
        { label: "Guides", autogenerate: { directory: "guides" } },          // task-based: "Batch a folder", "Use in CI"
        { label: "Reference", items: ["reference/cli", "reference/config-file", "reference/exit-codes"] },
        { label: "Changelog", link: "https://github.com/example/shrinkpng/releases", attrs: { target: "_blank" } },
      ],
    }),
  ],
});
```

```css
/* src/styles/theme.css */
:root[data-theme="dark"] {
  --sl-color-accent-low: #0b3b2c;
  --sl-color-accent: #34d399;
  --sl-color-accent-high: #d1fae5;
  --sl-color-black: #14161a;
  --sl-color-gray-6: #1b1e24;
  --sl-color-gray-5: #2a2f38;
}
:root[data-theme="light"] {
  --sl-color-accent-low: #d1fae5;
  --sl-color-accent: #047857;
  --sl-color-accent-high: #064e3b;
}
/* sharp-style active pill */
.sidebar-content a[aria-current="page"] {
  background: var(--sl-color-accent);
  color: var(--sl-color-black);
  border-radius: 6px;
  font-weight: 600;
}
/* keep line length readable */
.sl-markdown-content { max-width: 72ch; }
```

```mdx
---
# src/content/docs/index.mdx — splash home (lychee/Knip pattern)
title: shrinkpng
description: Lossless PNG and WebP shrinking from the command line.
template: splash
hero:
  tagline: Shrink images 40–70% without visible loss. One binary, no config.
  actions:
    - text: Get started
      link: /getting-started/
      icon: right-arrow
    - text: View on GitHub
      link: https://github.com/example/shrinkpng
      icon: external
      variant: minimal
---
import { Card, CardGrid, LinkCard } from "@astrojs/starlight/components";

<CardGrid>
  <LinkCard title="Install" description="npm, Homebrew, winget or a single binary." href="/installation/" />
  <LinkCard title="Batch a folder" description="Shrink every image in a directory tree." href="/guides/batch-a-folder/" />
  <LinkCard title="Use in CI" description="Fail the build when images grow." href="/guides/use-in-ci/" />
  <LinkCard title="CLI reference" description="Every flag, default and exit code." href="/reference/cli/" />
</CardGrid>
```

````mdx
---
# src/content/docs/installation.mdx — package-manager tabs + callouts
title: Installation
description: Install shrinkpng on Windows, macOS or Linux.
---
import { Tabs, TabItem } from "@astrojs/starlight/components";

<Tabs syncKey="pkg">
  <TabItem label="npm">

  ```sh
  npm install --global shrinkpng
  ```

  </TabItem>
  <TabItem label="pnpm">

  ```sh
  pnpm add --global shrinkpng
  ```

  </TabItem>
  <TabItem label="Homebrew">

  ```sh
  brew install shrinkpng
  ```

  </TabItem>
  <TabItem label="winget">

  ```powershell
  winget install Example.Shrinkpng
  ```

  </TabItem>
</Tabs>

:::tip
Run `shrinkpng --version` to check the install. You should see `shrinkpng 2.x`.
:::

:::caution[Windows SmartScreen]
Unsigned preview builds may show a SmartScreen warning. Release builds are signed.
:::
````

The CLI reference page should be generated from the CLI's own definition (e.g. a script that runs `shrinkpng --help --json` and writes `reference/cli.mdx`) so it never drifts. Add Pagefind search (built in to Starlight), and publish `llms.txt` listing the main pages if AI assistants are a target audience.

## Second worked example — a Discord bot's command reference page (React + Tailwind)

**Goal:** a Discord bot website (example: "Quartermaster", an inventory/economy bot) needs a searchable command reference, generated from the same command definitions the bot registers. Pattern sources: Kinde (filter tabs), Redoc (parameter rows with required markers), Material (content tabs), Discord's own slash-command look. See [[Discord Bot Dashboard and Website UI References]] for the rest of the site.

**Layout:** left category tabs (All, Economy, Inventory, Moderation, Utility); search field with `/` shortcut; each command a card: `/command` in mono, description, permission badge, options table (name, type, required, description), an example in a Discord-style message preview.

Not run — check before use.

```tsx
// commands.ts — shared with the bot (the bot registers these with Discord)
export type Opt = { name: string; type: "string" | "integer" | "user" | "boolean"; required?: boolean; description: string };
export type Cmd = { name: string; category: "Economy" | "Inventory" | "Moderation" | "Utility"; description: string; perms?: string; options: Opt[]; example: string };

export const COMMANDS: Cmd[] = [
  { name: "give", category: "Inventory", description: "Give an item from your inventory to another member.",
    options: [
      { name: "member", type: "user", required: true, description: "Who receives the item" },
      { name: "item", type: "string", required: true, description: "Item name (autocompletes)" },
      { name: "amount", type: "integer", description: "How many (default 1)" },
    ], example: "/give member:@Rin item:Iron Sword amount:1" },
  { name: "balance", category: "Economy", description: "Show your coin balance or another member's.",
    options: [{ name: "member", type: "user", description: "Whose balance to show" }], example: "/balance" },
  { name: "setshop", category: "Moderation", description: "Configure the server shop channel.", perms: "Manage Server",
    options: [{ name: "channel", type: "string", required: true, description: "Channel for the shop panel" }], example: "/setshop channel:#shop" },
];
```

```tsx
// CommandReference.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { COMMANDS, type Cmd } from "./commands";

const CATS = ["All", "Economy", "Inventory", "Moderation", "Utility"] as const;

export function CommandReference() {
  const [cat, setCat] = useState<(typeof CATS)[number]>("All");
  const [q, setQ] = useState("");
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") { e.preventDefault(); search.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const list = useMemo(() => COMMANDS.filter(c =>
    (cat === "All" || c.category === cat) &&
    (c.name + " " + c.description).toLowerCase().includes(q.trim().toLowerCase())), [cat, q]);

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 text-[#DBDEE1]">
      <h1 className="text-3xl font-bold text-white">Commands</h1>
      <p className="mt-1 text-[#949BA4]">{COMMANDS.length} slash commands. Press <kbd className="rounded border border-[#3F4147] px-1">/</kbd> to search.</p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Category" className="flex flex-wrap gap-1">
          {CATS.map(c => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
              className={`h-8 rounded-md px-3 text-sm ${cat === c ? "bg-[#5865F2] text-white" : "bg-[#2B2D31] hover:bg-[#35373C]"}`}>{c}</button>
          ))}
        </div>
        <input ref={search} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search commands"
          aria-label="Search commands" className="ml-auto h-9 w-full rounded-md border border-[#3F4147] bg-[#1E1F22] px-3 text-sm sm:w-64" />
      </div>

      <p className="sr-only" role="status">{list.length} commands shown</p>
      <ul className="mt-6 space-y-4">{list.map(c => <CommandCard key={c.name} c={c} />)}</ul>
      {list.length === 0 && <p className="mt-10 text-center text-[#949BA4]">No commands match “{q}”.</p>}
    </section>
  );
}

function CommandCard({ c }: { c: Cmd }) {
  return (
    <li id={c.name} className="rounded-lg border border-[#3F4147] bg-[#2B2D31] p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-mono text-lg font-semibold text-white"><a href={`#${c.name}`}>/{c.name}</a></h2>
        <span className="rounded bg-[#1E1F22] px-2 py-0.5 text-xs">{c.category}</span>
        {c.perms && <span className="rounded bg-[#F0B232]/15 px-2 py-0.5 text-xs text-[#F0B232]">Requires {c.perms}</span>}
      </div>
      <p className="mt-1 text-sm">{c.description}</p>
      {c.options.length > 0 && (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-[#949BA4]"><tr><th className="py-1">Option</th><th>Type</th><th>Description</th></tr></thead>
          <tbody>{c.options.map(o => (
            <tr key={o.name} className="border-t border-[#3F4147]">
              <td className="py-2 font-mono text-white">{o.name}{o.required && <span className="ml-2 text-xs text-[#F23F42]">required</span>}</td>
              <td className="font-mono text-[#949BA4]">{o.type}</td>
              <td>{o.description}</td>
            </tr>))}
          </tbody>
        </table>
      )}
      <div className="mt-4 flex items-center justify-between rounded-md bg-[#313338] px-3 py-2 font-mono text-sm">
        <code>{c.example}</code>
        <button onClick={() => navigator.clipboard.writeText(c.example)} className="text-xs text-[#949BA4] hover:text-white" aria-label={`Copy example for /${c.name}`}>Copy</button>
      </div>
    </li>
  );
}
```

Colours follow Discord's dark palette (`#313338` chat, `#2B2D31` sidebar, `#1E1F22` deepest, blurple `#5865F2`) so the page feels like the bot's home. Each card has an anchor (`#give`) so support staff can link one command.

## FAQ

**Which framework should I pick?** Content-heavy docs with little custom UI: **Starlight** (Astro, fast, Pagefind search built in) or **VitePress** (Vue). React-heavy sites or docs inside a Next.js app: **Fumadocs** or **Nextra**. Versioned docs with blog and i18n in one: **Docusaurus**. Python projects: **Sphinx** (Furo, PyData) or **MkDocs** (check the status note below). Hosted with no build: Mintlify, GitBook, ReadMe (paid; check pricing).

**Do I need a right-hand TOC?** On pages longer than ~2 screens, yes; hide it on short pages and narrow screens.

**Where should search results go?** A modal palette (⌘K) with results grouped by page and showing the matching heading is now standard (DocSearch, Pagefind UI). See [[Search UX - Search Boxes, Results and Filters]].

**How many callout types?** Four: note/info, tip, caution/warning, danger. More types dilute meaning.

**Should API docs have a "Try it" console?** Useful for public REST APIs (Scalar, Stoplight Elements, Swagger UI provide one); make sure it never sends the reader's production key to a third party and defaults to a sandbox.

**What is `llms.txt`?** A proposed convention: a Markdown file at `/llms.txt` listing the site's key pages for AI tools, often with `/llms-full.txt` containing the full text. It is a convention, not a standard (**unverified** adoption level); cheap to add.

**Light or dark by default?** Follow the OS (`prefers-color-scheme`) and remember the reader's choice.

**How do I keep reference pages accurate?** Generate them: CLI help → MDX, OpenAPI → API reference, TypeScript → TypeDoc, command definitions → bot command list (worked example above).

## Pitfalls
- **Copying a showcase site's brand assets** (logos, illustrations) — copy the layout, not the art.
- **Hiding the sidebar on desktop** for "clean" design: readers lose their place.
- **Sticky headers that eat the viewport** on small laptops; keep the top bar ≤ 64 px and set `scroll-margin-top` on headings so anchors are not hidden.
- **Code blocks with horizontal page overflow** on mobile: wrap the block in `overflow-x: auto`, never the page.
- **Search that only matches titles**: index headings and body.
- **Version drift**: instructions that mention a removed flag. Generate reference pages and run docs examples in CI where possible.
- **Unlabelled icons in the header** (GitHub, Discord): give each an `aria-label`.
- **Old showcase captures**: some Docusaurus showcase images are years old; check the live site before copying a detail.

## Unverified / changes fast
- Framework versions (npm, checked 2026-12-01): `@astrojs/starlight` 0.43.2, `astro` 7.4.14, `@docusaurus/core` 3.10.2, `fumadocs-ui` 16.19.8, `nextra` 4.6.1, `vitepress` 1.6.4, `rspress` 1.47.2; PyPI: `mkdocs-material` 9.8.2, `furo` 2025.12.19. Starlight config option names (`social` as an array, `lastUpdated`, `editLink`) are from the Starlight docs as remembered — **check against the installed version**.
- Material for MkDocs: its maintainers announced a successor project (Zensical) and a maintenance-mode plan in late 2025 — **unverified** current status; check the repo README before starting a new site on it.
- `starlight-sidebar-topics` plugin name and API — **unverified**.
- Fumadocs "Copy Markdown"/"Open in" page actions — visible in the banner image; the exact component names change between majors.
- `llms.txt` is a community proposal (llmstxt.org), not a W3C/IETF standard; adoption is uneven.
- Hex accents marked "(est.)" are by eye from small thumbnails.

## Real-world references
- [[Reference Repos - Websites and Web Apps]] — more open-source sites to study, including docs frameworks.
- [[Official Documentation Directory]] — links to the official docs of major platforms (good examples of large-scale docs IA).
- [[Documentation for Solo Products]] — Diátaxis (tutorials, how-to guides, reference, explanation) applied to small products.
- Starlight showcase, Docusaurus showcase, Mintlify customer gallery, Diátaxis (diataxis.fr).

## Sources
- [Starlight showcase assets](https://github.com/withastro/starlight/tree/main/docs/src/assets/showcase) — 15 images used, loaded and measured 2026-12-01.
- [Docusaurus showcase data](https://github.com/facebook/docusaurus/tree/main/website/src/data/showcase) — 10 images used, 2026-12-01 (captures of varying age).
- GitHub READMEs: pradyunsg/furo, pydata/pydata-sphinx-theme, squidfunk/mkdocs-material, fuma-nama/fumadocs, Redocly/redoc, outline/outline — images loaded 2026-12-01.
- npm registry (`registry.npmjs.org/<pkg>/latest`) and PyPI JSON API — versions listed above, 2026-12-01.

## Related
- [[UI References MOC]] · [[Sleek Landing Page and Marketing Site References]] · [[Sleek SaaS and Web App UI References]] · [[Web and SaaS UI References]]
- [[Discord Bot Dashboard and Website UI References]] · [[Terminal and TUI App UI References]]
- [[Documentation for Solo Products]] · [[Static Sites, Docs and Blogs]] · [[Template - Astro Marketing Site]]
- [[Search UX - Search Boxes, Results and Filters]] · [[Navigation and Information Architecture]] · [[Visual Design Fundamentals]] · [[Accessibility Checklist]]
