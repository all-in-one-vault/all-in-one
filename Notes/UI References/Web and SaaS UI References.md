---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [ui-reference, web-saas]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "17 landing page and dashboard references (2026 SaaS, dev-tool and AI products) with written specs: layout, hex palettes, type and how to rebuild each in HTML/CSS or Tailwind."
use-when: ["building a landing page for an app, tool or game", "designing a SaaS or admin dashboard", "making a pricing or download page for a desktop utility", "picking a hero style (screenshot, illustration or type-only)", "building a Roblox group or game website"]
level: intermediate
---

# Web and SaaS UI References

Landing pages and dashboards. They are useful for game websites, group pages, dev tools, desktop-app download pages and admin panels. Part of [[UI References MOC]]. Every saved image has a written spec under it (open the collapsed "Spec" callout) so an AI that cannot see images can still rebuild the look.

> [!summary] TL;DR
> - **2026 landing pages are calm:** warm off-white (`#FAF9F5`-ish) or near-black backgrounds, one accent colour, a centred 48–72px headline of 2 lines, a 1-line subhead and 1 primary + 1 ghost CTA.
> - **Show the real product early:** the product UI sits in or just under the hero (exe.dev terminal, Ardia browser, audienceful editor, Symmetry task card). Illustration is the backdrop, not the content.
> - **Proof comes second:** a logo strip or logo grid directly under the hero, then case-study cards, then feature blocks, testimonials and a final CTA repeat.
> - **Dashboards = KPI row + one big chart + one table.** Cards are white on a light grey canvas (`#F3F4F6`), 12–20px radius, no borders or a 1px `#E5E7EB` border, status shown as small coloured dot pills.
> - **One accent rule:** lime (`#B8F25C`), blue (`#2563EB`), yellow (`#FDE047`) or violet (`#8B5CF6`) is used only for the primary CTA, the active nav item and one hero metric.

## Use this note when
- You are building a landing, download or pricing page for a desktop utility, web app or game.
- You are designing an admin, analytics or moderation dashboard (web or desktop).
- You need hero, section-order and card styling to copy.
- Read instead: [[Mobile App UI References]] for phone screens, [[Desktop and Tray App UI References]] for native Windows tools, [[Dashboard and Settings Screen References]] for settings pages and desktop dashboards, [[UI Inspiration Galleries]] for where to find more.

## Landing pages: real sites (galleries)

![Questrade landing page](<https://cdn.land-book.com/image/0x0:2880x4320/600x0/filters:format(webp)/website/103384/66e905aed89d3a8c-screenshot-upload?signature=851e8cc80528b80b70895272b35f285327906e68c54ebe416e7ca7c71b67574e>)
Source: [Land-book: Questrade – "Tilt finance in your favour"](https://land-book.com/)
- A finance landing page from Land-book's current feed. Study how a short promise headline plus one CTA carries the hero.
- (External image, not saved locally, so no spec. Open the source to view.)

![Questrade landing page](<https://cdn.land-book.com/image/0x0:2880x4320/600x0/filters:format(webp)/website/103176/d85d96f2c1fff9c2-screenshot-upload?signature=7362b247ffc7dd2e7e323f9f5e13232830b7b75c07794bd26f2beee45bd8a2fb>)
Source: [Land-book: Brik – AI Design Tools Platform](https://land-book.com/)
- An AI tool landing page. Look at the "Build, Design, Share" three-verb structure used as section rhythm.
- (External image, not saved locally, so no spec.)

![Questrade landing page](<https://cdn.land-book.com/image/0x0:2880x4320/600x0/filters:format(webp)/website/103337/8682fd2fef7224a1-screenshot-upload?signature=4adbe2acd709be25d5a96d591a05671b83e60d483f798fb0b334de756f553bde>)
Source: [Land-book: Pylon – Agentic B2B Support](https://land-book.com/)
- A B2B SaaS page. The full-length screenshot shows the classic order: hero, logos, feature blocks, proof, CTA.
- (External image, not saved locally, so no spec.)

*(Screenshot `web-and-saas-ui-references-01-enclose-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.lapa.ninja/assets/images/1x/enclose-thumb.png -->
Source: [Lapa Ninja: Enclose](https://www.lapa.ninja/post/enclose/)

> [!example]- Spec: Enclose (AI CAD agent) landing page
> **What:** Product landing page for an AI CAD tool; the hero is a full screenshot of a dark desktop app.
> **Layout:** White page, small logo top-left, GitHub star count top-right. Hero = app window ~85% width: left project list (~18%), centre 3D viewport, right chat panel (~25%), thin icon toolbar between. Below, a thin dark-green divider band, then a centred 2-line headline and three equal feature cards (each a cropped app view + 1-line caption under it).
> **Palette:** `#FFFFFF` page, `#171717` app window, `#33333A` panel cards, `#A4B1C4` muted text, `#2F5D3A` divider band (est.), `#F59E0B` status "Working / Needs you" (est.), `#3B82F6` active tool (est.).
> **Type:** Neutral grotesk (Inter / SF style). Headline ~36px black, second line same size in grey `#8A8A8A`; captions 13px with the first phrase bold.
> **Components:** macOS traffic lights; project cards with time-ago on the right and an orange status word; chat bubbles right-aligned in `#2A2A2E`; prompt box pinned to the bottom of the chat panel.
> **Why it works:** No illustration: the real tool in use is the hero, which builds trust for a dev/pro audience. Two-tone headline (black claim, grey explanation) reads in one glance.
> **Rebuild:** `max-w-6xl mx-auto`, screenshot in `rounded-xl shadow-2xl`; headline `text-4xl font-semibold` + `<span class="text-neutral-400">`; features `grid grid-cols-3 gap-4`, each image `rounded-lg bg-neutral-900`.

*(Screenshot `web-and-saas-ui-references-02-ardia-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.lapa.ninja/assets/images/1x/ardia-thumb.png -->
Source: [Lapa Ninja: Ardia](https://www.lapa.ninja/post/ardia/)

> [!example]- Spec: Ardia (browser) landing page
> **What:** Landing page for a free open-source Chromium browser ("Touch grass.").
> **Layout:** Full-bleed painted landscape hero (~42% of page height) with a torn-paper bottom edge. Headline top-left, 2 lines, ~96px; 2-line subhead in a translucent cream box; two CTA buttons side by side. Below on cream, an interactive browser demo (~70% width, centred) labelled "NOT A SCREENSHOT. GO ON, CLICK A TAB", then a small "Customize it" pill.
> **Palette:** `#F1ECE3` cream page, `#8C985C` grass green, `#576943` dark green, `#FDFDFD` window, `#111111` primary button, `#F5C542` "Donate" pill / sun, `#E9D5DC` pink sidebar (est.).
> **Type:** Very heavy grotesk headline (Inter Display Black / Satoshi Black), tight leading 0.9; body 14px regular; nav 13px.
> **Components:** Black pill "Download for Mac" with a secondary grey suffix "Apple Silicon"; outlined split button "Nightly / Not paint"; painted texture behind the demo window; tiny black tooltip label pinned on the demo.
> **Why it works:** Personality (painted, playful copy) plus a live demo instead of a screenshot. The download CTA names the platform, so users know it fits their machine.
> **Rebuild:** Hero `background:url(painting.jpg) center/cover` + `mask-image` torn edge (SVG). Headline `font-size:clamp(56px,8vw,112px);font-weight:900;letter-spacing:-0.03em`. Good model for a free desktop utility download page.

*(Screenshot `web-and-saas-ui-references-03-exe-dev-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.lapa.ninja/assets/images/1x/exe-thumb.png -->
Source: [Lapa Ninja: exe.dev](https://www.lapa.ninja/post/exe-dev/)
- Three recent Lapa Ninja picks. exe.dev is a dev-tool page, a good model for a plugin or tool site. Thumbnails are saved locally; open the source for the full page.

> [!example]- Spec: exe.dev (VMs for agents) landing page
> **What:** Dev-tool landing page, editorial / print style, dark.
> **Layout:** Fixed left rail (~26% width) with logo, a vertical text nav (Product, Pricing, Blog, Docs, Uses, Log in), then a sticky "ssh exe.dev" + "Try free" block. Content column to the right: a teal hero block with a dotted "binder holes" left edge and a thin vertical rule; engraved wave illustrations between sections; taupe content blocks that overlap a black terminal panel.
> **Palette:** `#2C2A28` page, `#46707D` teal hero, `#7E7F7A` taupe blocks, `#111111` terminal, `#F5F1E8` light text, `#424240` rules.
> **Type:** Serif display (Tiempos / GT Sectra style) 48–56px light weight for headings; monospace (JetBrains Mono / IBM Plex Mono) 12px for all UI, buttons and terminal; body 12–13px mono.
> **Components:** Square, flat buttons with 1px borders; a terminal mock with a VM table (name, vCPU, ssh button) and a blinking cursor; copy-to-clipboard icon next to "ssh exe.dev".
> **Why it works:** Feels like a printed manual, not a SaaS template; it stands out in a sea of gradients. The CTA is the actual command, so the reader is one step from trying it.
> **Rebuild:** `display:grid;grid-template-columns:260px 1fr`; left `position:sticky;top:0;height:100vh`. Headings `font-family:"Newsreader",serif;font-weight:300`. Terminal `font-family:ui-monospace;background:#111;border:1px solid #333`. Good model for a CLI tool site.

*(Screenshot `web-and-saas-ui-references-04-telli-saas-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://saaslandingpage.com/wp-content/uploads/2026/11/telli-380x475.png -->
Source: [SaaS Landing Page: telli](https://saaslandingpage.com/telli/)

> [!example]- Spec: telli (AI voice agents) landing page
> **What:** Full-length B2B SaaS landing page (1440 x 7332 px).
> **Layout:** Sticky top nav (logo left, 5 dropdown items centre, "Try for free" ghost + "Book a demo" blue pill right). Centred hero: 2-line serif headline, 2-line subhead, a white pill CTA with a blue orb icon ("Experience telli in action"), text link under it; behind it a soft blurred sky-and-dune painting in an oval vignette. Then a 6 x 3 logo grid with 1px cell borders, 2 case-study video cards (60/40 split), tabbed feature section, testimonial row of 4, dark "We value your trust" band with certification badges, final CTA repeating the hero art, 5-column footer.
> **Palette:** `#FCFAF5` warm page, `#EDEDED` lines/cards, `#1D4ED8` primary blue (est.), `#85878E` muted text, `#F2A65A` sunset orange (est.), `#1A1A1A` dark band and text.
> **Type:** Serif headline (Tiempos / Editorial New) ~48px regular; body sans (Inter) 15px grey; small uppercase eyebrow labels ("BUILT WITH TELLI") 11px tracked.
> **Components:** Logo grid in greyscale; video cards with dark gradient and a "Watch video" pill; G2-style rating chips "4.8 stars"; rounded 12px cards.
> **Why it works:** The hero CTA is a live demo call, not a form. Proof (logos, ratings, case videos) is stacked right after the promise.
> **Rebuild:** Hero art as `radial-gradient` mask over an image: `mask-image:radial-gradient(ellipse at center,#000 55%,transparent 75%)`. Logo grid `grid-cols-6 divide-x divide-y border`.

*(Screenshot `web-and-saas-ui-references-05-symmetry-saas-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://saaslandingpage.com/wp-content/uploads/2026/11/symmetry-380x475.png -->
Source: [SaaS Landing Page: Symmetry](https://saaslandingpage.com/symmetry/)

> [!example]- Spec: Symmetry (personal work agent) landing page
> **What:** Full-length SaaS landing page (1440 x 10486 px), friendly geometric illustration style.
> **Layout:** Minimal nav (logo + 3 links left; "Book a demo" grey pill + "Get early access" white pill right). Centred 2-line headline ~56px, 2-line subhead, one dark pill CTA. Under it a product card (task: "Review Owen's PR...") floating over a cluster of grainy pastel cylinders/half-circles. Then a grey rounded panel "Meet Sym" with 4 geometric shapes on the right, a 2-column "Every task, from everywhere" section over an isometric grid of app icons.
> **Palette:** `#F7F6F5` page, `#ECEDEA` panels, `#FFFFFF` cards, `#6CB4DE` sky blue, `#3FA34D` green, `#F0B93A` yellow, `#2A2A2A` CTA and text.
> **Type:** Geometric grotesk (Google Sans / General Sans) 56px medium, tight tracking; body 15px grey `#6B6B6B`.
> **Components:** Task card 16px radius, soft shadow `0 20px 40px rgba(0,0,0,.08)`, stacked "deck" cards behind it; action chips with keyboard hints (Accept A, Remind me R, Delete D, Hand to Sym S); amber "Urgent" tag; noise/grain texture on shapes.
> **Why it works:** The hero card shows exactly what the product does in one item, with keyboard shortcuts that signal speed. The 4-colour logo shapes become the whole illustration system.
> **Rebuild:** Shapes as `div`s with `border-radius:50%` or `0 0 999px 999px` plus an SVG `feTurbulence` grain overlay. Chips: `rounded-full border px-3 py-1 text-sm` with `<kbd>` badges.

*(Screenshot `web-and-saas-ui-references-06-audienceful-saas-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://saaslandingpage.com/wp-content/uploads/2026/11/audienceful-380x475.png -->
Source: [SaaS Landing Page: Audienceful](https://saaslandingpage.com/audienceful/)

> [!example]- Spec: Audienceful (agentic email) landing page
> **What:** Full-length SaaS landing page (1440 x 13094 px) for an email platform.
> **Layout:** Nav (logo, 5 dropdowns centre, search, "Login" ghost, "Start free" blue pill). Hero: headline "Agentic Email." ~80px with a pixel-font first word, 2-line subhead, one blue pill CTA. Below, a fan of 5 tall email designs (portrait cards at staggered heights), overlapped by the product editor window (left block library, centre canvas, right properties panel) and a floating "Agent" chat card bottom-left.
> **Palette:** `#FDFDFD` page, `#F2F1EF` panels, `#2563EB` primary blue (est.), `#08090A` text, `#E4E3E2` borders, plus colourful email cards (orange `#F5832A`, navy `#0B1B4D`, est.).
> **Type:** Mixed: pixel/bitmap display face for one word + clean grotesk (Inter) for the rest; body 16px grey.
> **Components:** Editor window 12px radius with soft shadow; properties panel with segmented controls and number inputs; agent card with a draft preview and "Schedule" black pill + "Edit" ghost button.
> **Why it works:** The collage of customer emails proves output quality before any feature list. The floating agent card shows the AI doing a real task with a real number ("1,284 people").
> **Rebuild:** Hero fan: `flex items-end justify-center gap-4`, each card `w-40 rounded-xl shadow-lg` with `translate-y` offsets. Overlap the editor with `-mt-48 relative z-10`. Pixel font: "Silkscreen" or "Pixelify Sans".

*(Screenshot `web-and-saas-ui-references-07-fontsight-saas-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://saaslandingpage.com/wp-content/uploads/2026/11/fontsight-380x475.png -->
Source: [SaaS Landing Page: Fontsight](https://saaslandingpage.com/fontsight/)
- SaaS-only picks from November 2026. Compare hero styles: product screenshot, illustration or typography-only.

> [!example]- Spec: Fontsight (font finder extension) landing page
> **What:** Landing page for a Chrome extension, typography-only hero.
> **Layout:** Black hero (~50% of first screen): nav (logo left; 5 links; "Free alternatives" and "Add to Chrome" white pills right). Headline "What font is that?" ~110px in mixed fonts, with callout labels (font name + style) on thin leader lines pointing at letters; one letter in a dashed yellow selection box. Subhead 2 lines, white "Add to Chrome" pill with a yellow "Free" tag, then key-cap icons for the shortcut. A diagonal cut to an electric-blue section "Point. Click. Copy." with 3 numbered step pills and a browser mock of a magazine page.
> **Palette:** `#070709` hero, `#2F3BFF` electric blue (est.), `#FFE14D` yellow highlight (est.), `#EBEBE2` cream browser page, `#F49AC8` pink card (est.), `#FFFFFF` text.
> **Type:** Headline mixes Bricolage Grotesque ExtraBold, Instrument Serif Italic and DM Serif Display Italic (named on the page); UI text in a neutral grotesk 14–16px.
> **Components:** Dark label chips 999px radius with 1px `#333` border; key-cap buttons with bevel; step pills white with black numbered circle; tilted pink card with drop shadow.
> **Why it works:** The hero demonstrates the product (identifying fonts) instead of describing it. Showing the shortcut keys makes the extension feel instant.
> **Rebuild:** Diagonal cut `clip-path:polygon(0 8%,100% 0,100% 100%,0 100%)`. Leader lines: absolutely positioned 1px `div`s. Key caps: `border-radius:6px;box-shadow:inset 0 -2px 0 #0003`.

## Landing pages: concepts (Dribbble)

*(Screenshot `web-and-saas-ui-references-08-ai-saas-landing-page-for-automation-platform.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/44774321/file/cee645da3b8cb788d315ad3363b531ad.jpg -->
Source: [AI SaaS Landing Page for Automation Platform](https://dribbble.com/shots/26483512-AI-SaaS-Landing-Page-for-Automation-Platform-Saas-Website)

> [!example]- Spec: Optivize AI landing page concept
> **What:** Dribbble concept of an AI automation SaaS landing page, shown on a tablet mock-up.
> **Layout:** Nav: logo left, 5 links in a white pill centre, lime "Get Start" pill right. Centred eyebrow chip, 2-line headline, 2-line subhead, lime primary + outlined secondary button. Below a bento row: left column 2 stacked stat cards, centre bar-chart card ("Sales Analysis") with a stats strip under it, right column a dark-green feature card over a light stat card.
> **Palette:** `#EDFBE8` mint page, `#AFF48F` lime CTA, `#2F4A2A` dark green card/text (est.), `#FFFFFF` cards, `#5D594C` muted text, `#D5FAC5` chart hatching.
> **Type:** Grotesk (Plus Jakarta Sans / Manrope) headline ~40px semibold, dark green; numbers 22–26px bold; labels 11px grey.
> **Components:** Cards 16px radius, white, no border, very soft shadow; bar chart with hatched bars and one solid dark highlight bar; small green "+42%" delta badge.
> **Why it works:** The hero already looks like the dashboard, so the promise ("automation") has visible numbers. One green family keeps it calm.
> **Rebuild:** Bento: `grid grid-cols-[1fr_1.6fr_1fr] gap-3`. Hatched bars: `background:repeating-linear-gradient(45deg,#D5FAC5 0 4px,#fff 4px 8px)`.

*(Screenshot `web-and-saas-ui-references-09-saas-landing-page-product-analytics.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/47264529/file/156b33b66b177c39dc6709d118d37ae6.png -->
Source: [SaaS Landing Page Design | Product Analytics Platform](https://dribbble.com/shots/27243391-SaaS-Landing-Page-Design-Product-Analytics-Platform)

> [!example]- Spec: "redacted" product analytics landing page concept
> **What:** Dribbble concept: product analytics SaaS hero in a rounded browser frame.
> **Layout:** Frame on a pale blue-grey canvas. Hero: nav (logo left, 5 links centre, lime "Get started" pill right); centred 2-line headline ~48px, 2-line subhead, lime pill + black pill CTAs. A product screenshot (sidebar + "Influencers" table with filter chips) sits half-sunk into a painted rolling green-hills landscape; client logo row (5 logos, white) over the hills at the bottom.
> **Palette:** `#DBE3E8` canvas, `#C6D7D1` sky, `#68741D` hill green, `#B8F25C` lime CTA (est.), `#111111` black CTA and headline, `#FFFFFF` app and logos.
> **Type:** Grotesk (Inter Display / Geist) ~48px semibold, tight tracking; body 13px grey.
> **Components:** Screenshot with 12px radius and no shadow, partly masked by the hills (foreground layer in front of the app); tag chips green/grey.
> **Why it works:** The landscape gives a calm "clarity" mood and the app "sits in the world". Two CTAs: try (lime) and talk (black).
> **Rebuild:** Three layers: sky + far hills (`z-0`), app screenshot (`z-10`), near hills PNG with transparency (`z-20`) for the sinking effect.

*(Screenshot `web-and-saas-ui-references-10-zentra-compliance-landing-page.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/48928816/file/2d7721df8f72adc6ab69ba08b1157b8b.png -->
Source: [Zentra – Compliance Management Landing Page](https://dribbble.com/shots/27705906-Zentra-Compliance-Management-Landing-Page)
- These concepts are more polished than most live pages. Borrow section ideas from them, then check the result against real pages above.

> [!example]- Spec: Zentra compliance landing page concept
> **What:** Dribbble concept: compliance SaaS landing page, shown as two long page strips side by side.
> **Layout:** Yellow promo bar on top ("Limited Time: Get 30% off..."). Nav with yellow "Try Zentra free" pill. Centred trust chip (5 stars, "Trusted by 200+ Compliance Teams"), 2-line headline ~44px, subhead, white + yellow buttons. Below a full dashboard screenshot on a subtle cross-pattern background (KPI cards, yellow bar chart, breakdown bars). Right strip: 3-step "How Zentra keeps you audit-ready" cards, 3D yellow isometric tiles, then a dark bento section of 4 feature cards.
> **Palette:** `#FAF9F5` page, `#F0EDDC` panels, `#FDE047` primary yellow (est.), `#1C1C1A` dark bento and text, `#BDBCB5` lines, `#22C55E` positive delta (est.).
> **Type:** Light/regular grotesk headline (Satoshi / General Sans) ~44px weight 400; body 14px; numbers semibold.
> **Components:** Yellow pill buttons with dark text; dashboard cards 12px radius 1px border `#EAE8E0`; status pills yellow/grey; dark cards `#1C1C1A` with yellow tags.
> **Why it works:** A light-weight headline feels trustworthy for a "serious" product, and yellow keeps it friendly. The promo bar plus stars put urgency and proof above the fold.
> **Rebuild:** Cross pattern: `background-image:radial-gradient(#DDD 1px,transparent 1px);background-size:16px 16px`. Dark bento: `grid grid-cols-2 gap-4 bg-[#1C1C1A] text-white`.

## Dashboards

*(Screenshot `web-and-saas-ui-references-11-integrate-client-dashboard-for-saas.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/17860641/file/original-949862c2873e46c6397cd3e6af50493d.png -->
Source: [Integrate – Client Dashboard UI Design for SaaS](https://dribbble.com/shots/25284960-Integrate-Client-Dashboard-UI-Design-for-SaaS)
- A client dashboard: sidebar nav, KPI cards on top, detail tables below. This is the standard admin layout.
- (Checked against the image 2026-11-27: navigation is a top tab bar, not a sidebar; the left column is a filter panel and the detail area is a grid of order cards, not a table.)

> [!example]- Spec: Inntegrate restaurant orders dashboard
> **What:** Hotel/restaurant SaaS dashboard ("Restaurant" orders view), shown in a laptop mock.
> **Layout:** Dark navy header block (~30% height): logo left, pill tab nav centre (active tab filled), search/mail/bell/avatar circles right; page title; 4 KPI cards in a row (New orders 18, On progress 2, Ready to serve 7, Cancelled 3) each with a coloured icon chip. Below on light grey: left filter panel (~18%: checkboxes for status, radios for time, "Card view" toggle) and a 3-column grid of order cards; one card lifted with a stronger shadow (hover state).
> **Palette:** `#101216` header, `#1C1F27` KPI cards, `#F7F8F8` canvas, `#FFFFFF` cards, `#8B5CF6` toggle/logo violet (est.), `#F59E0B` "On progress" (est.), `#10B981` "Ready to serve" (est.), `#E11D48` cancelled (est.).
> **Type:** Rounded grotesk (Mulish / Nunito Sans); KPI numbers 28px bold white; card titles 14px semibold; meta 11px grey.
> **Components:** Order card: avatar + name + order id, status pill top-right (tinted bg + coloured text), 2 info tiles (room, total), item rows with food thumbnails and "1x", grey notes box, full-width "Order details" button (black on hover card, outlined otherwise). 16px card radius.
> **Why it works:** The dark header separates "summary" from "work"; KPI cards double as filters. Card view suits a small number of rich items better than a table.
> **Rebuild:** Header `bg-[#101216] rounded-2xl p-6`; KPIs `grid grid-cols-4 gap-3`; body `grid grid-cols-[220px_1fr]`; cards `grid grid-cols-3 gap-4`. WPF: `ItemsControl` + `UniformGrid Columns=3`, status pill = `Border CornerRadius=10`.

*(Screenshot `web-and-saas-ui-references-12-user-management-dashboard-light-mode.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/41522522/file/original-677b1bd8dd4a8941e25a97945537a6e8.png -->
Source: [User Management Dashboard (Light Mode)](https://dribbble.com/shots/25748126-User-Management-Dashboard-Light-Mode)
- A table-heavy admin screen. A good model for a Roblox moderation or admin panel (filters, row actions, status pills).

> [!example]- Spec: User management admin table (light)
> **What:** Admin dashboard screen, desktop-app style window (macOS traffic lights), user table.
> **Layout:** Left sidebar ~25%: workspace switcher, "Quick actions ⌘K" + search "/" row, grouped nav ("General", "Ventures") with outline icons, a count badge on Notifications, active item with grey fill. Main: breadcrumb, H1 "User management" + count badge "74", one-line description, view tabs (Table / Board / List) + search right, filter chips (Role, 2F Auth, + Add filter), then the table: checkbox, avatar + full name, email (underlined link), role, status pill, joined date.
> **Palette:** `#FFFFFF` main, `#FAFBFC` sidebar, `#F5F6F7` hover/active rows, `#D4D5D8` borders, `#111827` text, `#6B7280` secondary text, `#22C55E` active dot, `#EF4444` inactive dot.
> **Type:** Inter; H1 22px semibold; nav 14px medium; table 13px; header row 12px grey with icons.
> **Components:** Status pill = 1px border, white bg, 6px coloured dot + label; filter chips 999px radius with leading icon and chevron; keyboard hint boxes (⌘K, /); 1px row dividers, no zebra.
> **Why it works:** Quiet chrome, data first; the command palette and keyboard hints serve power users. Saved views (Table/Board/List) avoid building separate pages.
> **Rebuild:** `grid grid-cols-[260px_1fr]`; table `text-sm divide-y`; pill `inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5`. WPF: `DataGrid` with `GridLinesVisibility="Horizontal"`, `RowHeight=36`, `HeadersVisibility=Column`. Great base for a CRM contact list or a Roblox moderation panel.

*(Screenshot `web-and-saas-ui-references-13-finexy-finance-saas-dashboard.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/45548672/file/57523309480d90c9368925a69555bfab.png -->
Source: [Finexy - Finance SaaS Dashboard Design](https://dribbble.com/shots/26723736-Finexy-Finance-SaaS-Dashboard-Design)
- A chart-led dashboard. Study how a few accent colours stay readable across many charts.

> [!example]- Spec: Finexy finance dashboard
> **What:** Finance SaaS dashboard, light mode, card bento.
> **Layout:** Grey canvas in a rounded frame. Thin left icon rail (~6%: theme toggles, 7 nav icons, help/logout). Top: logo, pill tab nav (active = black pill), search/bell/info circles, user chip. Greeting H1 "Good morning, Oripio". Row 1: balance card (with Transfer lime + Request grey buttons and 3 wallet mini-cards), a 2x2 stat grid (one dark-green highlighted), "Total Income" stacked bar chart. Row 2: spending-limit progress card + "My Cards" with 2 card visuals; "Recent Activities" table with checkbox, icon, price, status dot, date, kebab.
> **Palette:** `#E7E9ED` canvas, `#F6F7F5` cards, `#FFFFFF` inner tiles, `#C6F432` lime accent (est.), `#1F5E2E` dark green highlight (est.), `#1A1A1A` black bars/active tab, `#879385` muted.
> **Type:** Grotesk (Inter / Satoshi); H1 28px medium; money 28px semibold; labels 13px grey; deltas 11px in tinted pills.
> **Components:** Cards 20px radius, no borders, no shadows (contrast from grey tones); delta pills "↑ 7%" green or red; stacked bars lime + black; progress bar dark green on hatched track.
> **Why it works:** Only 2 accents (lime + black) across all charts, so numbers stay readable. The one dark-green card draws the eye to the key metric.
> **Rebuild:** Surface ladder: canvas `#E7E9ED` > card `#F6F7F5` > tile `#FFFFFF`. `grid grid-cols-12 gap-4`, balance `col-span-4`, stats `col-span-4`, chart `col-span-4`. Charts: Recharts/Chart.js `stacked:true`, bar `borderRadius:6`.

*(Screenshot `web-and-saas-ui-references-14-synora-ai-dashboard.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://cdn.dribbble.com/userupload/47510343/file/a181f13404f9cff43b5db2e3cb8b9f33.jpg -->
Source: [AI Dashboard UI/UX Design for SaaS, Synora](https://dribbble.com/shots/27314683-AI-Dashboard-UI-UX-Design-for-SaaS-Synora)
- An AI product dashboard. Note how prompt and results areas are combined with regular analytics.
- (Checked against the image 2026-11-27: the shot is a brand presentation board for a team-wellbeing analytics product. It shows logo, line chart, plan cards, KPI tiles and a colour swatch strip; no prompt area is visible.)

> [!example]- Spec: Synora team wellbeing dashboard (presentation board)
> **What:** Dribbble presentation board: logo tile, "Team Wellbeing Trend" line chart, laptop shots of "Wellness Plans" and "Overview", 2x2 KPI tiles, and a 5-colour swatch strip.
> **Layout:** Bento of 6 rounded tiles on a purple gradient backdrop. App: left sidebar (~20%, logo, 8 nav items, active item violet tint), main with breadcrumb, H1, "Recommended for Your Team" row of 3 plan cards with gradient thumbnails and progress bars, a large "Most Active Plan" violet card; Overview shows "Company Health Score 78/100" with a violet bar mini-chart.
> **Palette (from the swatch strip):** `#F1F1F1` background, `#6B7079` slate text, `#9B7BEA` violet primary, `#EE9E73` peach accent, `#76EB86` green accent; plus `#150A3F` deep purple backdrop.
> **Type:** Grotesk (Inter / Plus Jakarta Sans); KPI numbers 28px regular; labels 12px grey; logo wordmark 48px semibold.
> **Components:** KPI tiles: small coloured outline icon top-left, big number, label; cards 16px radius white; segmented "Weekly / Monthly" toggle; line chart with 3 series (violet, green, orange) and dotted points; gradient (pastel) plan thumbnails.
> **Why it works:** A soft palette suits a wellbeing topic; each metric has its own colour used consistently in chart lines and icons.
> **Rebuild:** Tokens: `--bg:#F1F1F1;--primary:#9B7BEA;--peach:#EE9E73;--green:#76EB86;--muted:#6B7079`. Gradient thumbs: `conic-gradient` or `linear-gradient(135deg,#F9C6D9,#C9B8FF,#B6F0E0)`.

## More to browse
- [Dribbble: saas-dashboard](https://dribbble.com/search/saas-dashboard) · [saas-landing-page](https://dribbble.com/search/saas-landing-page)
- [SaaS Landing Page: pricing page examples](https://saaslandingpage.com/pricing/)
- [Awwwards](https://www.awwwards.com/) for experimental heroes. [Recent (ex-Godly)](https://recent.design/?ref=godly) for motion.

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Real product UI as the hero image | Enclose, Ardia, audienceful, Symmetry, redacted, Zentra | Any tool or app page; it proves the product exists and shows what it does |
| Warm off-white page (`#FAF9F5` to `#FCFAF5`) instead of pure white | telli, Zentra, Ardia, Symmetry | Calm, premium SaaS look; pair with near-black text `#1A1A1A` |
| One accent colour for CTAs only (lime, yellow, blue) | Optivize, redacted, Zentra, Finexy, telli | Always; a second accent dilutes the CTA |
| Logo strip / grid right under the hero | telli, redacted, Zentra | When you have users or press; for a new indie app use review stars or download counts |
| Interactive demo instead of a screenshot | Ardia ("not a screenshot"), Fontsight | Browser extensions, small utilities, anything demo-able in-page |
| Painted or textured backdrop (landscape, grain) | Ardia, telli, redacted, Symmetry | To add personality to an otherwise neutral SaaS layout |
| Two-tone headline (black claim + grey explanation) | Enclose | Feature section headings |
| Dark KPI header + light work area | Inntegrate | Operational dashboards where totals and work items differ |
| Surface ladder without borders or shadows | Finexy | Dense dashboards; separation from 3 grey tones only |
| Status pill = dot + label, tinted or outlined | User management, Inntegrate, Finexy | Every table or list with states |
| Keyboard hints in the UI (⌘K, single-letter shortcuts) | User management, Symmetry, Fontsight | Power-user tools and desktop utilities |

## Worked example
**Rebuild one reference: the Enclose landing page (image 01, "real product as the hero") as the download page for an example Windows screenshot tool, in a dark galaxy/neon style**, with Ardia's "name the platform on the button" CTA and Enclose's two-tone feature headline. Chosen because a utility's website mainly exists to get the app downloaded, and Enclose is the cleanest "show the real tool first" structure in this note.

**Layout grid (Tailwind, 1280px design width, mobile-first):**
- Container `max-w-6xl mx-auto px-4 md:px-8`.
- Nav 64px: logo left; Features, Pricing, Changelog centre (hidden under `md`); "Download" small pill right.
- Hero: eyebrow chip → H1 2 lines (`text-5xl md:text-7xl`, 1.0 leading) → 1-line subhead → CTA row (filled "Download for Windows" with a grey "x64 · 14 MB" suffix + ghost "See how it works") → small trust line ("Free · No account · Windows 10 and 11").
- Product screenshot directly under the hero: `rounded-2xl`, 1px border, cyan-to-violet glow behind it, ~85% of container width, overlapping into the next section by 96px.
- Two-tone feature heading (bright claim + muted explanation), then a 3-column card grid (1 column on mobile), each card = cropped app view + caption with bold first phrase.
- Proof strip: 3 stats (downloads, screenshots taken, rating) instead of a logo wall (new indie app).
- Final CTA repeats the hero button; footer with Privacy, Terms, Support, Changelog.

**Tokens:**

| Token | Value | Use |
|---|---|---|
| bg | `#07080F` | Page |
| surface | `#11131C` | Cards |
| border | `#232634` | 1px borders |
| text | `#E8EAF0` | Headings, body |
| muted | `#8A8F9C` | Second line of headings, captions |
| accent | `#00E5FF` | Primary CTA, active links |
| accent-2 | `#B26BFF` | Glow gradient end, eyebrow chip |
| cta-text | `#00141A` | Text on the cyan button |

**Components:** sticky nav, eyebrow chip, two-line H1, platform-named download button, ghost button, glowing screenshot frame, feature cards, stats strip, footer. One accent only for CTAs (pattern table above).

Not run — check before use.
```html
<body class="bg-[#07080F] text-[#E8EAF0] antialiased">
  <header class="sticky top-0 z-20 border-b border-[#232634] bg-[#07080F]/80 backdrop-blur">
    <nav class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
      <a href="/" class="font-semibold tracking-tight">AppName</a>
      <div class="hidden gap-8 text-sm text-[#8A8F9C] md:flex">
        <a href="#features" class="hover:text-white">Features</a>
        <a href="/pricing" class="hover:text-white">Pricing</a>
        <a href="/changelog" class="hover:text-white">Changelog</a>
      </div>
      <a href="/download" class="rounded-full bg-[#00E5FF] px-4 py-1.5 text-sm font-semibold text-[#00141A]">Download</a>
    </nav>
  </header>

  <main>
    <section class="mx-auto max-w-6xl px-4 pt-20 text-center md:px-8 md:pt-28">
      <span class="inline-block rounded-full border border-[#B26BFF]/40 bg-[#B26BFF]/10 px-3 py-1 text-xs font-medium text-[#D9B8FF]">
        New: scrolling capture
      </span>
      <h1 class="mx-auto mt-6 max-w-3xl text-5xl font-extrabold leading-none tracking-tight md:text-7xl">
        Capture anything.<br><span class="text-[#8A8F9C]">Share it in a second.</span>
      </h1>
      <p class="mx-auto mt-6 max-w-xl text-lg text-[#8A8F9C]">
        AppName grabs a region, a window or a whole scrolling page, and puts a shareable link on your clipboard.
      </p>
      <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <a href="/download" class="inline-flex items-center gap-2 rounded-full bg-[#00E5FF] px-6 py-3 font-semibold text-[#00141A]
                                    focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF]">
          Download for Windows <span class="font-normal text-[#00141A]/60">x64 · 14 MB</span>
        </a>
        <a href="#how" class="rounded-full border border-[#232634] px-6 py-3 font-medium hover:border-[#8A8F9C]">See how it works</a>
      </div>
      <p class="mt-4 text-sm text-[#8A8F9C]">Free · No account · Windows 10 and 11</p>

      <div class="relative mx-auto mt-16 max-w-5xl">
        <div aria-hidden="true" class="absolute -inset-6 rounded-[32px] bg-gradient-to-r from-[#00E5FF]/30 to-[#B26BFF]/30 blur-3xl"></div>
        <img src="/img/app-editor.png" width="1600" height="1000"
             alt="AppName editor with an annotated screenshot of a settings page"
             class="relative rounded-2xl border border-[#232634] shadow-2xl">
      </div>
    </section>

    <section id="features" class="mx-auto max-w-6xl px-4 py-24 md:px-8">
      <h2 class="max-w-2xl text-3xl font-semibold md:text-4xl">
        One hotkey. <span class="text-[#8A8F9C]">Every capture mode, annotation and share link behind it.</span>
      </h2>
      <div class="mt-10 grid gap-4 md:grid-cols-3">
        <article class="rounded-2xl border border-[#232634] bg-[#11131C] p-3">
          <img src="/img/feat-modes.png" alt="" class="aspect-[4/3] w-full rounded-xl object-cover">
          <p class="p-3 text-sm text-[#8A8F9C]"><b class="text-[#E8EAF0]">Every capture mode.</b> Region, window, full screen and scrolling.</p>
        </article>
        <article class="rounded-2xl border border-[#232634] bg-[#11131C] p-3">
          <img src="/img/feat-tray.png" alt="" class="aspect-[4/3] w-full rounded-xl object-cover">
          <p class="p-3 text-sm text-[#8A8F9C]"><b class="text-[#E8EAF0]">Lives in the tray.</b> One click to capture, no window to manage.</p>
        </article>
        <article class="rounded-2xl border border-[#232634] bg-[#11131C] p-3">
          <img src="/img/feat-private.png" alt="" class="aspect-[4/3] w-full rounded-xl object-cover">
          <p class="p-3 text-sm text-[#8A8F9C]"><b class="text-[#E8EAF0]">Private by default.</b> Shots stay on your PC until you share them.</p>
        </article>
      </div>
      <dl class="mt-16 grid grid-cols-3 gap-4 border-t border-[#232634] pt-8 text-center">
        <div><dt class="text-sm text-[#8A8F9C]">Downloads</dt><dd class="text-3xl font-semibold">YOUR_NUMBER</dd></div>
        <div><dt class="text-sm text-[#8A8F9C]">Screenshots taken</dt><dd class="text-3xl font-semibold">YOUR_NUMBER</dd></div>
        <div><dt class="text-sm text-[#8A8F9C]">Rating</dt><dd class="text-3xl font-semibold">YOUR_NUMBER</dd></div>
      </dl>
    </section>
  </main>
</body>
```

**Adapting it:** replace `YOUR_NUMBER` with real figures or drop the strip until you have them (pitfall: no fake proof). Keep the screenshot a real capture of the current build, and only claim "private by default" if nothing is uploaded without a user action (see [[Logging and Telemetry for Desktop Apps]]). Replace `AppName` with the product name. Pricing page structure is blueprint 5 in [[Screen Blueprints - Common App and Web Screens]].

## Pitfalls
- **Copying a Dribbble concept's density.** Concepts cram 6+ cards above the fold at 2x scale; real pages need larger type. Fix: test at 1366 x 768 and 390px mobile.
- **Illustration-only heroes.** A pretty landscape with no product leaves visitors guessing. Fix: always place the UI (or a demo) in the first screen.
- **Two primary buttons of equal weight.** Fix: one filled accent CTA, one ghost or text link.
- **Grey text too light on off-white.** `#A3A3A3` on `#FAF9F5` fails contrast. Fix: body text at least `#6B6B6B`; check with [[Accessibility Checklist]].
- **Colour-only status.** Red/green dots alone fail for colour-blind users. Fix: keep the text label in the pill.
- **Dashboard with every chart a different colour.** Fix: one series colour per metric, reused across charts (Finexy, Synora).
- **Logo walls you have no right to.** Only show logos of real customers or press.

## FAQ
**What should the first screen of a desktop app's website contain?**
A 2-line promise, a 1-line subhead, one filled "Download for Windows" button that names the platform and size, a ghost secondary link, and a real screenshot of the app right below. Everything else can scroll.

**Light or dark landing page?**
Either works in 2026; warm off-white (`#FAF9F5`) reads calm and premium, near-black suits gaming and dev tools. For gaming utilities, dark with one neon accent usually fits the product.

**I have no customer logos. What goes under the hero?**
Real numbers (downloads, ratings), a short quote from a real user, or a "featured on" line only if true. Never fake logos or counts.

**What is the standard dashboard layout?**
KPI row (3–5 cards) on top, one big chart, then one table or card grid. White cards on a light grey canvas or a surface ladder without borders (Finexy). Status as dot + label pills.

**Can I build these dashboards in WPF instead of the web?**
Yes: `Grid` with `UniformGrid` for KPI tiles, LiveCharts2 or ScottPlot for charts, `DataGrid` with horizontal gridlines for tables. The specs above include WPF hints where relevant.

**How do I keep a Dribbble-style page readable on real screens?**
Test at 1366 x 768 and 390px wide, keep body text at least 16px and `#6B6B6B` or darker on light backgrounds, and limit above-the-fold content to the hero and the product shot.

**Which reference suits a Roblox group or game website?**
Ardia's playful painted hero (swap in your game's key art), Fontsight's interactive demo idea (a playable or clickable teaser), and a dark page with one bright game-brand accent.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — blueprints 5 (pricing page), 6 (checkout success), 8 (dashboard overview), 11 (about, updates and changelog) and 13 (admin table).
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — data grid, pagination, tabs and empty-state rules for dashboards.
- [[Reference Repos - Websites and Web Apps]] — open-source websites and web apps to study in code.
- [[Web Apps and PWAs Build Guide]] — building and shipping the site.
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — CSS variables and Tailwind v4 tokens to drop these palettes into.
- Material Design 3 (layout, cards, data tables): https://m3.material.io/ (checked 2026-11-28).
- WCAG 2.2 target size minimum (24 x 24 CSS px): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html (checked 2026-11-28).

## Sources
- https://land-book.com/ — current landing-page feed (checked 2026-11)
- https://www.lapa.ninja/ — Enclose, Ardia, exe.dev thumbnails (checked 2026-11)
- https://saaslandingpage.com/ — telli, Symmetry, Audienceful, Fontsight full-page captures (checked 2026-11)
- https://dribbble.com/search/saas-dashboard — dashboard concepts (checked 2026-11)
- https://dribbble.com/search/saas-landing-page — landing concepts (checked 2026-11)
- Hex values were measured from the saved images (dominant colours) or estimated by eye where marked "est.".

## Related
- [[UI References MOC]] · [[UI Inspiration Galleries]]
- [[Mobile App UI References]] · [[Desktop and Tray App UI References]] · [[Dashboard and Settings Screen References]]
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Fonts & Typography]] · [[Colour & Palette Tools]]
- [[Web Apps and PWAs Build Guide]] · [[UI Trends 2025-2026]] · [[Accessibility Checklist]]
- [[E-commerce Storefront, Product Page and Checkout UI References]] · [[Documentation Site and Developer Portal UI References]] — shops, checkouts and docs sites
