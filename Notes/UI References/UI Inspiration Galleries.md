---
created: 2026-11-27
updated: 2026-11-30
verified: 2026-11-27
tags: [ui-reference, inspiration-galleries]
source: claude-chat
cssclasses: [sec-uiref]
type: reference
summary: "Where to find UI references in 2026 (Mobbin, Refero, Page Flows, ScreensDesign, Land-book, Lapa Ninja, Game UI Database, Interface In Game, DevForum, Figma Community): what each is best for, free vs paid, how to search, and how to turn a find into a written spec."
use-when: ["looking for more references before designing a screen", "finding real shipped paywalls, onboarding or settings screens", "finding game HUD, shop or menu screenshots", "finding Roblox UI examples or Figma kits", "turning a found image into a spec an AI can rebuild"]
level: beginner
---

# UI Inspiration Galleries

A list of the best places to find UI references, checked on 2026-11-27. For each one: what it is best for, what is free or paid, and how to search it. Part of [[UI References MOC]]. The saved images here are the galleries' own share images (brand cards), so their specs describe each site's look, which is also a quick reference for marketing-card style.

> [!summary] TL;DR
> - **Real shipped app screens and flows:** Mobbin, Refero, Page Flows, ScreensDesign (paywalls and onboarding are their strongest areas).
> - **Landing pages:** Land-book, Lapa Ninja, SaaS Landing Page, Awwwards, Recent (ex-Godly).
> - **Game UI:** Game UI Database (filters by UI element, style and colour) and Interface In Game (named screen sets per game).
> - **Roblox:** DevForum "Show off your UI designs" thread, Figma Community Roblox kits, Pinterest boards.
> - **Treat Dribbble/Behance/ArtStation as concepts**, not proof that a pattern works; check against a shipped screen.
> - Status changes (2026-11-27): Screenlane → Page Flows, UI Sources → ScreensDesign, Godly → Recent, UI Garage closing.

> [!tip] Quick pick
> - **Real shipped app screens and flows:** Mobbin, Refero, Page Flows, ScreensDesign
> - **Landing pages:** Land-book, Lapa Ninja, SaaS Landing Page, Awwwards, Recent (ex-Godly)
> - **Concepts and visual style:** Dribbble, Behance, ArtStation, Pinterest
> - **Game UI:** Game UI Database, Interface In Game, ArtStation
> - **Roblox:** DevForum showcase threads, Figma Community Roblox kits, Pinterest "roblox ui" boards
> - **Editable kits:** Figma Community

## Use this note when
- The saved references in this section are not enough and you need more examples of one screen type.
- You need a shipped (not concept) example of a paywall, onboarding, settings page or shop.
- Read instead: the reference notes themselves ([[Mobile App UI References]], [[Web and SaaS UI References]], [[Game HUD References]], [[Game Menus Shops and Inventory References]], [[Mobile Game UI References]], [[Roblox UI References]], [[Desktop and Tray App UI References]], [[Dashboard and Settings Screen References]]) when you just need a ready spec.

## Decision guide

| You need | Go to | Search for |
|---|---|---|
| A paywall or subscription screen | Mobbin, ScreensDesign | "paywall", flow "subscribing" |
| Onboarding flow, step by step | ScreensDesign, Page Flows | app name, flow "onboarding" |
| Desktop / web app settings, tables, dashboards | Refero (Web apps tab), Mobbin web | page type "settings", "dashboard" |
| A landing or download page | Lapa Ninja, SaaS Landing Page, Land-book | category "dev tools", "SaaS", "pricing" |
| Game HUD, shop, battle pass, inventory | Interface In Game, Game UI Database | element "Store", "Inventory"; style "Cartoon" |
| Roblox simulator / tycoon UI | DevForum thread, Pinterest boards, Figma Community | "simulator ui", "roblox ui kit" |
| Experimental hero or scroll effect | Awwwards, Recent | Site of the Day, Websites tab |

## App and product UI (real shipped screens)

### Mobbin — status: live
*(Screenshot `ui-inspiration-galleries-01-mobbin-share-image.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://mobbin.com/mobbin-marketing-pages/images/og/mobbin.png -->
Source: [Mobbin — UI & UX design inspiration](https://mobbin.com/)
- **Best for:** Real iOS, Android and web app screens, plus full flows such as onboarding, checkout and subscribing. It is the default first stop for paywalls, settings and empty states.
- **Free vs paid:** A free account gives limited access. Pro unlocks the full library, search, flows, animations and an MCP server. Team adds collaboration, a REST API and "Finance+". There is also an Enterprise plan.
- **How to search:** Search by app, screen, flow, UI element (dialog, paywall, table, empty state…) or text on screen. Website sections such as hero, pricing and footer are searchable too.

> [!example]- Spec: Mobbin share card
> **What:** 1200 x 630 Open Graph image for Mobbin.
> **Layout:** Left 45%: black "M" logo mark top, 4-line headline "Where teams and agents find designs that work." bottom-left. Right 55%: a masonry wall of cropped phone/web screenshots in light grey rounded tiles (Duolingo, Shop, ChatGPT, Airbnb, Dropbox), each with its app icon overlapping the tile corner.
> **Palette:** `#FFFFFF` bg, `#F5F5F4` tiles, `#111111` headline, plus brand accents in the screenshots (`#58CC02` Duolingo green, `#FF385C` Airbnb).
> **Type:** Heavy grotesk ~64px, tight leading, black.
> **Why it works / rebuild:** Real app logos prove the library's breadth. Copy for your own OG image: big claim left, product grid right, tiles `border-radius:24px`.
> **Detail from the image (2026-11-28):** logo mark ~105 x 48px at x 56, y 55; headline starts at y ~265, ~72px cap size, line-height ~1.05, left edge x 56 (same as the logo). The collage is two columns (x ~708–918 and ~934–1144), each tile cropped by the canvas top and bottom so it reads as an endless scroll; app icons ~48px with ~12px radius overlap each tile's top-left corner by ~16px. Tiles show real moments (Duolingo "Flawless", Airbnb "4.96 Guest favorite"), not empty screens.
> **Components:** no buttons or URL on the card; the claim and the evidence do all the work.
> **Rebuild idea:** an example recipe web app OG card = claim "Dinner, decided in a minute." left, two tilted columns of in-app screens (recipe page, shopping list) right on `#0F1115`, cyan `#00E5FF` app icon overlapping each tile.

### Refero — status: live
*(Screenshot `ui-inspiration-galleries-02-refero-share-image.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://refero.design/open-graph-5-1200x630.png -->
Source: [Refero — UI/UX Design Inspiration](https://refero.design/)
- **Best for:** Web app and iOS screens grouped by page type (dashboard, paywall and subscription, profile, 404…), by flow (sign-up and onboarding, subscribing, resetting a password…), by UX pattern and by UI element. It also has a "Styles" section and a new "research mode", where you describe a task and get references back.
- **Free vs paid:** Free sign-up with a Pro tier. A Black Friday 40% off Pro offer was showing. It has an MCP server and a Figma plugin.
- **How to search:** Use the Web apps / iOS apps tabs, then filter by Page Types, Flows, UX Patterns or UI Elements. Research mode takes plain-language questions.

> [!example]- Spec: Refero share card
> **What:** 1200 x 630 OG image showing Refero's AI research prompt box.
> **Layout:** White card inset from the top-left, over a vivid abstract painted border (blue/orange/pink) and a black dot-grid corner. Serif headline "Design research for the AI era" 2 lines; under it a large rounded prompt input (placeholder question) with a row of chips: camera icon, "Research Mode" (red binoculars), "Web apps", "iOS apps", mic button and a black circular send button.
> **Palette:** `#FFFFFF` card, `#252534` text, `#9E9498` placeholder grey, `#E8452C` research red (est.), `#2F6BFF` / `#F59E0B` painted border (est.).
> **Type:** Serif display (GT Super / Tiempos style) ~72px regular; UI chips in a grotesk 18px.
> **Rebuild:** Prompt box `border:1px solid #E5E5E5;border-radius:28px;padding:24px`; chips `rounded-full border`; send `w-12 h-12 rounded-full bg-black`. A good pattern for an AI search box in your own app.

### Page Flows (Screenlane now redirects here) — status: live
- **Best for:** Screen recordings of user flows with step-by-step notes, covering iOS, Android, web and email. Good when you need to see *how a flow moves*, not only a still screen.
- **Free vs paid:** Paid. A 3-day trial costs $2.95. After that it is about $13/user/month billed quarterly, $99/year, or $199/year for a team.
- **How to search:** Browse by platform, product, flow, screen, UI element or category (finance, travel…). Screens can be filtered by colour.
- **Note:** `screenlane.com` now 301-redirects to `pageflows.com`, so Screenlane is merged into Page Flows.
- Source: [Page Flows](https://pageflows.com/)

### ScreensDesign (UI Sources now redirects here) — status: live
*(Screenshot `ui-inspiration-galleries-03-screensdesign-preview.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://screensdesign.com/img/sd_preview_v3.jpg?v=3 -->
Source: [ScreensDesign: App Design Library](https://screensdesign.com/)
- **Best for:** Full recordings of 2,900+ apps "from first screen to after the purchase". This makes it very strong for **onboarding, paywalls and pricing**. It also has App Store screenshots and web onboardings.
- **Free vs paid:** Mostly paid. Pro was listed at $129/year in a Black Friday promotion.
- **How to search:** Ask in plain language, or browse categories, apps and guides. It also has an MCP server.
- **Note:** `uisources.com` now redirects to `screensdesign.com`.

> [!example]- Spec: ScreensDesign preview card
> **What:** OG/preview image; note it says "2,800+ Leading Apps" (the site text says 2,900+, so the image is older).
> **Layout:** Left 45%: logo (violet gradient square + wordmark), 3-line headline "Design & Marketing Secrets from 2,800+ Leading Apps" with the number in violet, a violet gradient pill CTA "Explore the library →". Right: 6 tilted phone screenshots in 2 rows (app lock, language-learning path, calorie tracker, food scan, period tracker, streak screen), 24px radius.
> **Palette:** `#F5F4FE` lavender bg, `#EAE8FE` grid lines, `#0F161A` headline, `#5B4CF5` violet accent / CTA (est.), `#FFFFFF` CTA text.
> **Type:** Heavy grotesk (Inter Black / SF Pro Display Heavy) ~56px; CTA 20px semibold.
> **Rebuild:** CTA `background:linear-gradient(90deg,#4F46E5,#7C3AED);border-radius:14px;box-shadow:0 8px 24px #5B4CF555`. Faint grid bg: `background-image:linear-gradient(#EAE8FE 1px,transparent 1px),linear-gradient(90deg,#EAE8FE 1px,transparent 1px);background-size:40px 40px`.

### UI Garage — status: closing down
- The site says it is closing and has not been updated for a while. The author has moved on to another product. Don't rely on it.
- Source: [UI Garage](https://www.uigarage.net/)

## Websites and landing pages

### Land-book — status: live
- **Best for:** Big, current gallery of full-page website screenshots, tagged by type (landing, portfolio, e-commerce, template). Separate tabs cover Sections, Mobile, Motion, OG Images and Headlines.
- **Free vs paid:** Browsing is free. Some extras need a paid plan, but I could not confirm pricing because the pricing URL 404'd.
- **How to search:** Use the category tabs and tag filters. Each site shows its full long screenshot.
- Source: [Land-book](https://land-book.com/)

### Lapa Ninja — status: live
- **Best for:** 7,500+ landing pages with very fine categories: SaaS (690+), AI, fintech, dev tools, portfolio, 3D websites, Bento Grid, Game (small)…
- **Free vs paid:** Browsing is free. The site also sells resources and books.
- **How to search:** Pick a category from the menu or use the "Search websites" box.
- Source: [Lapa Ninja](https://www.lapa.ninja/)

### SaaS Landing Page — status: live
*(Screenshot `ui-inspiration-galleries-04-saas-landing-page-share-image.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://saaslandingpage.com/wp-content/uploads/2023/12/Link-Share-Img@2x.png -->
Source: [SaaS Landing Page](https://saaslandingpage.com/)
- **Best for:** SaaS-only landing pages, plus focused collections such as "64 best pricing pages". Its sister site, SaaS Interface, covers in-app screens.
- **Free vs paid:** Browsing is free. There are paid extras such as templates.
- **How to search:** Use the category pages (Pricing, Features, Testimonials, FAQ, About…) and filters.

> [!example]- Spec: SaaS Landing Page share card
> **What:** 2400 x 1260 share image.
> **Layout:** Dark canvas; centred small serif logo "slp." and a bold title "SaaS landing page examples". Below, a staggered collage of 6+ landing page thumbnails (gradient backlog-tool hero, Framer "The internet is your canvas", Steep analytics, Stripe "Start. Scale. Grow.", Vercel "What will you ship?"), cropped by the frame edges.
> **Palette:** `#27272A` bg, `#F7F8F9` title, `#131622` dark thumbnails, `#7A93BA` / `#3B82F6` blue accents in thumbs.
> **Type:** Geometric sans (Futura / Jost style) bold ~64px.
> **Rebuild:** A dark grid collage is the standard OG style for a gallery or template product: `display:grid;grid-template-columns:repeat(3,1fr);gap:24px;transform:translateY(...)` per column.

### Godly → Recent — status: Godly redirects
*(Screenshot `ui-inspiration-galleries-05-recent-share-image.png` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://recent.design/og.png -->
Source: [Recent — Design Inspiration](https://recent.design/?ref=godly)
- `godly.website` now redirects to **recent.design** with a `?ref=godly` tag. Recent covers websites, launch videos, OG images, app screenshots and app icons. It shows motion-heavy work (posters and videos), which is what Godly was known for.
- **Free vs paid:** Free to browse. It has sponsors and a jobs board.
- **How to search:** Use the category tabs (Design, Launch Videos, Websites, OG Images, App Screenshots, App Icons). I saw no search box.

> [!example]- Spec: Recent share card
> **What:** OG image: a big black geometric "R" mark centred on white, surrounded by scattered, partly blurred thumbnails of featured work (blue event poster, orange-pink clock widget, line-art pattern, chat-bubble poster, glitch strip).
> **Palette:** `#FFFFFF` bg, `#000000` logo, `#1F4FD8` poster blue (est.), `#B3CADF` soft blue, `#FF6B3D` warm gradient (est.).
> **Why it works / rebuild:** Depth-of-field blur on outer items keeps focus on the logo. CSS: thumbnails absolutely positioned with `filter:blur(4px);opacity:.6` for far items.
> **Layout (from the image, 2026-11-28):** 1200 x 630. "R" mark ~200 x 200px dead centre (x 500–700, y 215–415), built from a quarter-round bowl and a rectangle with a notch. 8 thumbnails float around it at three depths: sharp (Nike x Dropcity poster at left, EOD Corporation email-tag collage at right), soft blur (light-blue app window top-right, desert painting bottom-right) and heavy blur (dark website screenshot bottom-centre-left). Several thumbs are cropped by the canvas edges (top, left, bottom), so the composition feels larger than the frame.
> **Type:** only the mark; no words on the card.
> **Components:** no frames, no shadows, no radius on thumbnails; depth comes only from blur and opacity.
> **Rebuild for a game or app showcase screen:** centre logo, 6–8 screenshots at `blur(0)`, `blur(3px)` and `blur(8px)` with opacity 1 / 0.8 / 0.5; in Roblox, fake depth with `ImageTransparency` steps and slower drift tweens on the far items.

### Awwwards — status: live
*(Screenshot `ui-inspiration-galleries-06-awwwards-image.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://assets.awwwards.com/assets/images/pages/about-certificates/awwwards.jpg -->
Source: [Awwwards](https://www.awwwards.com/)
- **Best for:** Award-winning, experimental, motion-rich websites ("Site of the Day"). Great for hero sections and scroll effects. It is less useful for everyday product UI.
- **Free vs paid:** Browsing is free. Submitting and pro membership cost money.
- **How to search:** Use the Websites gallery with filters (category, tag, colour, technology), or the "Collections" made by users.

> [!example]- Spec: Awwwards certificate render
> **What:** Square 3D render (1200 x 1200) of the Awwwards trophy: a white block with "WWW" letters (black, one gold) inside a gold wireframe gem, with floating low-poly stones (white, red, yellow, teal).
> **Palette:** `#F0F1F5` studio bg, `#C1BCC1` shadows, `#C9A44C` gold (est.), `#C0141C` red stone (est.), `#F2D94E` yellow (est.), `#1FB5A8` teal (est.).
> **Why it works:** Soft studio light + one metallic accent = "premium award". Useful mood reference for an achievement or trophy screen.
> **Rebuild:** Roblox: neutral grey `Lighting.Ambient`, gold `Material.Foil` or Metal, low-poly gems with `Neon` off; web: a render as PNG with a soft radial shadow.

## Concepts and visual style

### Dribbble — status: live
- **Best for:** Quick visual ideas and polished concept "shots" for every kind of screen (onboarding, paywall, HUD, game shop, Roblox UI). Treat them as concepts: many were never shipped.
- **Free vs paid:** Free to browse. Pro is for designers who want to sell or get hired.
- **How to search:** `dribbble.com/search/<terms-with-dashes>`, for example `/search/mobile-app-paywall`, `/search/game-shop-ui`, `/search/roblox-ui`. Filter by colour and timeframe.
- Source: [Dribbble search: roblox ui](https://dribbble.com/search/roblox-ui)

### Behance — status: live
- **Best for:** Full case studies (many screens per project), including mobile game UI/UX projects such as Brawl Stars redesigns and farm or dungeon games.
- **Free vs paid:** Free to browse. Adobe account is optional.
- **How to search:** `behance.net/search/projects/<terms>` with filters for tools, colour and location.
- Source: [Behance: mobile game ui](https://www.behance.net/search/projects/mobile%20game%20ui)

### ArtStation — status: live
- **Best for:** Professional **game UI** from studio artists, such as Playrix mobile UI, dark-fantasy UI kits and sci-fi HUD (FUI). This is where game UI artists post portfolios.
- **Free vs paid:** Free to browse. ArtStation Pro and the Marketplace cost money.
- **How to search:** `artstation.com/search?query=game%20ui`. Also try "HUD", "FUI", "mobile game ui" and "casual game ui".
- Source: [ArtStation search: game ui](https://www.artstation.com/search?sort_by=relevance&query=game%20ui)

### Pinterest boards — status: live
- **Best for:** Saving mood boards. Many public "Roblox UI" boards exist, some updated within the last week (as of 2026-11-27).
- **Free vs paid:** Free with an account.
- **How to search:** Search *Boards* (not Pins) for "roblox ui", "game ui", "simulator ui". Follow the good boards, and use "More ideas" on a strong pin.
- Source: [Pinterest board search: roblox ui](https://www.pinterest.com/search/boards/?q=roblox%20ui)

## Game UI specific

### Game UI Database — status: live (v2.0)
*(Screenshot `ui-inspiration-galleries-07-game-ui-database-share-image.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://www.gameuidatabase.com/metaimg.jpg -->
Source: [Game UI Database 2.0](https://www.gameuidatabase.com/)
- **Best for:** The deepest game UI screenshot archive. It has very powerful filters: platform (including Mobile & Tablet), genre (Casual/Puzzle, Free to Play, Match 3, Management…), theme (Cartoon, Wholesome, Fantasy…), aesthetic, camera, **UI elements** (radial menu, tile menu, tabs, tooltip), **UI style** (flat, skeuomorphic, hand-painted, pixel…), **colour**, and even transitions and videos.
- **Built-in tools:** Hex-colour search, grid overlays (12/18/24-column, mobile portrait, rule of thirds) and colour-blindness filters you can lay over any screenshot.
- **Free vs paid:** Browsing is free. The site is supported by its community.
- **How to search:** Open "Screens & Videos", then stack filters. For example: Mobile & Tablet + Cartoon + Shop, or Free to Play + Tile Menu.

> [!example]- Spec: Game UI Database share card
> **What:** 1039 x 698 logo card: three stacked rounded-square outlines (pink to violet gradient strokes) left of a 2-line wordmark "GAME UI / DATABASE".
> **Palette:** `#120023` darkest corner, `#3A174F` / `#5E2873` purple gradient bg, `#E04BD8` pink stroke (est.), `#8B5CF6` violet stroke (est.), `#FFFFFF` text.
> **Type:** "GAME UI" heavy geometric sans ~80px; "DATABASE" same family, thin weight. Faint dashed heart and diagonal stripes in the background.
> **Rebuild:** `background:linear-gradient(135deg,#120023,#5E2873 70%,#A23CB5)`; logo strokes `stroke:url(#grad);stroke-width:8;rx:18`. Heavy/thin pairing of one family is an easy title treatment for a game logo.

### Interface In Game — status: live
*(Screenshot `ui-inspiration-galleries-08-interface-in-game-share-image.jpg` not included in the shared vault — the written spec below describes it; the original link is in this note's source comment.)*
<!-- original: https://interfaceingame.com/wp-content/uploads/share_twitter_interfaceingame.jpg -->
Source: [Interface In Game](https://interfaceingame.com/)
- **Best for:** Clean, named screenshot sets per game (main menu, HUD, inventory, store, battle pass, map, game over…) and videos. Mobile hits like Clash Royale, Brawl Stars and Genshin Impact Mobile are included. Most of the images in [[Game HUD References]], [[Game Menus Shops and Inventory References]] and [[Mobile Game UI References]] come from here.
- **Free vs paid:** Free to browse. It sells a separate wireframe mockup product.
- **How to search:** Use "Search game", or filter screenshots by interface element (Menu, Inventory, Settings, Skill tree, Map, Game over…), genre or theme.

> [!example]- Spec: Interface In Game share card
> **What:** 1600 x 800 card: centred white logo mark (an X and a circle above a solid bar, like controller buttons) on a near-black, desaturated fantasy battle painting.
> **Palette:** `#030303` to `#121212` background, `#FFFFFF` logo.
> **Why it works / rebuild:** A dimmed (about 10% brightness) artwork behind a pure white mark gives a cinematic title card. CSS: `background:linear-gradient(#000c,#000c),url(art.jpg) center/cover`. Roblox: ImageLabel with `ImageTransparency` 0.85 over a black Frame.
> **Layout (from the image, 2026-11-28):** 1600 x 800 (2:1). Mark ~165 x 165px centred (x 718–882, y 318–482): top row an "X" made of two ~10px strokes and a filled circle ~72px, bottom a solid bar ~165 x 50px. Exactly centred both ways; nothing else on the card.
> **Texture:** the art behind (horned warriors in battle) is desaturated to grey and overlaid with a grain/scratch texture, so it reads as mood, not content; the top-left and bottom corners are darkest (vignette).
> **Type:** none; the mark replaces a wordmark.
> **Rebuild for a Roblox loading or title screen:** full-screen `ImageLabel` with your key art, `ImageColor3` grey-ish, `ImageTransparency` 0.85 on a `#030303` Frame, a grain `ImageLabel` tiled at 0.9 transparency, then the logo centred at about 20% of screen height.

## Roblox specific

### Roblox DevForum showcase threads — status: live
- **Best for:** Real Roblox simulator, tycoon and obby UI (shops, rebirth, codes, daily rewards, HUD buttons) with honest peer feedback underneath.
- **Free vs paid:** Free.
- **How to search:** The main thread is [Show off your UI designs](https://devforum.roblox.com/t/show-off-your-ui-designs/311776) (2,700+ posts). Also search DevForum for "simulator ui", "shop ui", "daily reward", "gamepass shop" and read the *Creations Feedback* threads. Portfolio threads (search "UI portfolio") show designers' full sets.
- See [[Roblox UI References]].

### Figma Community UI kits — status: live
- **Best for:** Editable kits you can pull apart: Brawl Stars-style game kits, mobile game kits, game UI wireframe kits, and a "Roblox Game UI Tool Kit".
- **Free vs paid:** Many kits are free. Some are paid; use the price filter.
- **How to search:** `figma.com/community/search?query=game%20ui%20kit`, then filter Files and price.
- Source: [Figma Community search: game ui kit](https://www.figma.com/community/search?resource_type=mixed&sort_by=relevancy&query=game%20ui%20kit)

## How to turn a found reference into a spec
When you save a new reference to this section, write the same spec block the other notes use, so AIs that cannot see images can still use it:
1. **What:** product, platform, screen type, aspect ratio.
2. **Layout:** regions with rough percentages, columns, alignment, what sits in each corner.
3. **Palette:** 5–8 hex codes in backticks with roles (bg, surface, primary, accent, text). Game UI Database has hex search; a colour picker or PIL median-cut gives the big areas, estimate small accents and mark them "est.".
4. **Type:** family guess, sizes, weights, case, stroke or shadow.
5. **Components:** radius, borders, shadows, blur, icons, badges and states.
6. **Why it works** and **Rebuild** (CSS/Tailwind, WPF/WinUI or Roblox UI hints).

## Patterns across these references

| Pattern | Seen in | When to use |
|---|---|---|
| Big claim left, product collage right | Mobbin, ScreensDesign, SaaS Landing Page | OG images, store banners and hero sections for your own apps |
| The prompt box as the hero | Refero | Any AI-powered search or assistant feature |
| Heavy + thin weight of one family | Game UI Database | Game logos and title screens |
| Dimmed artwork + white mark | Interface In Game | Loading and title screens, game website headers |
| Blurred satellites around a sharp centre | Recent | Showcase or "featured" screens |
| Gold accent on neutral studio light | Awwwards | Achievement, trophy and reward screens |

## Worked example
**Rebuild one reference: the Mobbin share card (image 01) as the Open Graph image for an example recipe web app**, rendered from HTML/CSS (for example with a headless browser screenshot or `@vercel/og`-style rendering). Chosen because every product with a website needs a share card, and Mobbin's "claim left, real screens right" layout is the strongest structure among the saved gallery images.

**Layout grid (1200 x 630 canvas):**
- 56px outer margin on the left; left column x 56–600, right column x 680–1200 (bleeds off the right edge).
- Logo mark top-left at y 56, 48px tall.
- Headline bottom-left, baseline ~574px, 68px, line-height 1.05, max 4 lines.
- Right: two columns of 210px-wide tiles, 16px gap, rotated 0° (flat like Mobbin), column 2 offset 40px down; tiles 24px radius, cropped by the top and bottom edges.
- App icon 48px, 12px radius, overlapping each tile's top-left by 16px.

**Tokens (an example brand, dark variant):**

| Token | Value | Use |
|---|---|---|
| bg | `#0F1115` | Canvas |
| tile | `#1B1D24` | Screenshot tile frame |
| text | `#E8EAF0` | Headline |
| accent | `#00E5FF` | Highlighted word, icon bg |
| accent-2 | `#B26BFF` | Gradient end |
| muted | `#8A8F9C` | URL line |

**Components:** logo mark, headline with one gradient word, URL line, 4–5 screenshot tiles with overlapping icons. No buttons (OG images are not clickable), no small text under 20px (it is unreadable in chat previews).

Not run — check before use.
```html
<div class="og">
  <div class="left">
    <img class="logo" src="/brand/mark.svg" alt="">
    <h1>Dinner, decided in <span>a minute.</span></h1>
    <p class="url">recipes-app.example</p>
  </div>
  <div class="col c1">
    <figure class="tile"><img class="icon" src="/og/icon.png" alt=""><img src="/og/recipe.png" alt=""></figure>
    <figure class="tile"><img class="icon" src="/og/icon.png" alt=""><img src="/og/shopping-list.png" alt=""></figure>
  </div>
  <div class="col c2">
    <figure class="tile"><img class="icon" src="/og/icon.png" alt=""><img src="/og/meal-plan.png" alt=""></figure>
    <figure class="tile"><img class="icon" src="/og/icon.png" alt=""><img src="/og/cook-mode.png" alt=""></figure>
  </div>
</div>
<style>
  .og{position:relative;width:1200px;height:630px;overflow:hidden;background:#0F1115;
      font-family:Inter,"Segoe UI Variable",system-ui,sans-serif;color:#E8EAF0}
  .left{position:absolute;left:56px;top:56px;bottom:56px;width:560px;display:flex;flex-direction:column}
  .logo{height:48px;width:auto;align-self:flex-start}
  h1{margin:auto 0 0;font-size:68px;line-height:1.05;font-weight:800;letter-spacing:-0.02em}
  h1 span{background:linear-gradient(90deg,#00E5FF,#B26BFF);-webkit-background-clip:text;background-clip:text;color:transparent}
  .url{margin:16px 0 0;font-size:22px;color:#8A8F9C}
  .col{position:absolute;width:210px;display:flex;flex-direction:column;gap:16px}
  .c1{left:700px;top:-40px}
  .c2{left:926px;top:0}
  .tile{position:relative;margin:0;height:300px;border-radius:24px;background:#1B1D24;overflow:visible}
  .tile > img:last-child{width:100%;height:100%;object-fit:cover;border-radius:24px}
  .icon{position:absolute;left:-16px;top:-16px;width:48px;height:48px;border-radius:12px;
        background:#00E5FF;box-shadow:0 6px 16px #00000066}
</style>
```

**Adapting it:** the domain is a placeholder; export at exactly 1200 x 630 and keep the file under about 1 MB. For a Roblox game, the same layout works as a group/website banner with the game logo instead of the headline and gameplay shots as tiles.

## Pitfalls
- **Copying from Dribbble as if it shipped.** Fix: find the same screen type on Mobbin, ScreensDesign or Interface In Game first.
- **Trusting old counts and prices.** ScreensDesign's image says 2,800+ apps while the site says 2,900+; prices were Black Friday offers. Fix: re-check before quoting (see Unverified below).
- **Saving references without a spec.** Image-only notes are useless to text-only AIs. Fix: write the spec block when you save.
- **Hotlinking gallery images.** CDN URLs expire (Land-book URLs are signed). Fix: save locally to `Attachments/UI References/` and keep the original URL in a hidden comment.
- **Licensing.** Gallery screenshots are for study. Do not ship them, or traced copies of them, in your product.

## FAQ
**Which gallery should I open first?**
For a shipped app screen: Mobbin (or ScreensDesign for onboarding and paywalls). For a landing page: Lapa Ninja or SaaS Landing Page. For game UI: Game UI Database, then Interface In Game. For Roblox: the DevForum "Show off your UI designs" thread.

**Are the paid galleries worth it for a solo dev?**
Use the free tiers first. Pay for one month of Mobbin or ScreensDesign when you are designing a paywall or onboarding flow, since those are their strongest areas, then cancel.

**Can I use screenshots from these sites in an app or store page?**
No. They are for study. Rebuild the structure with your own art, text and brand colours.

**How do I find Windows desktop app references?**
These galleries are weak on Windows. Use Refero's web-app tab for patterns, Microsoft's WinUI 3 Gallery app and Fluent 2 site for native controls, and the written specs in [[Desktop and Tray App UI References]].

**How do I save a new reference to this vault?**
Save the image locally in `Attachments/UI References/`, embed it, keep the original URL in a hidden comment, and write the spec block (What, Layout, Palette, Type, Components, Why it works, Rebuild) described above.

**Is Dribbble useful at all?**
Yes for visual style and polish, but treat shots as concepts. Confirm the pattern on a shipped screen before copying behaviour.

**What replaced Godly, Screenlane and UI Sources?**
Godly redirects to Recent (recent.design), Screenlane to Page Flows, and UI Sources to ScreensDesign (as of 2026-11-27). UI Garage is closing.

## Unverified / changes fast
- All prices and plan names above (Mobbin, Refero, Page Flows, ScreensDesign) change often; last seen 2026-11-27.
- Land-book pricing could not be confirmed (pricing URL returned 404 on 2026-11-27).
- UI Garage "closing down" status as of 2026-11-27.

## Real-world references
- [[Screen Blueprints - Common App and Web Screens]] — 18 written screen blueprints to compare gallery finds against before building.
- [[UI Component Behaviour Specs - Inputs and Selection]] and [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — behaviour rules a screenshot cannot show (focus, keyboard, states).
- [[Reference Repos - Websites and Web Apps]] — open-source sites whose real code you can study, unlike gallery images.
- [[UI Trends 2025-2026]] — what is current versus dated when picking references.
- [[Platform Design Languages]] — Fluent, Material and Apple HIG summaries to check finds against.
- Fluent 2 design system (native Windows references the galleries lack): https://fluent2.microsoft.design/ (checked 2026-11-28).
- Apple Human Interface Guidelines: https://developer.apple.com/design/human-interface-guidelines/ (checked 2026-11-28).
- Material Design 3: https://m3.material.io/ (checked 2026-11-28).

## Sources
- https://mobbin.com/ (checked 2026-11)
- https://refero.design/ (checked 2026-11)
- https://pageflows.com/ (and the screenlane.com redirect) (checked 2026-11)
- https://screensdesign.com/ (and the uisources.com redirect) (checked 2026-11)
- https://www.uigarage.net/ (checked 2026-11)
- https://land-book.com/ (checked 2026-11)
- https://www.lapa.ninja/ (checked 2026-11)
- https://saaslandingpage.com/ and https://saaslandingpage.com/pricing/ (checked 2026-11)
- https://recent.design/?ref=godly (redirect from godly.website) (checked 2026-11)
- https://www.awwwards.com/ (checked 2026-11)
- https://dribbble.com/search/roblox-ui
- https://www.behance.net/search/projects/mobile%20game%20ui
- https://www.artstation.com/search?sort_by=relevance&query=game%20ui
- https://www.pinterest.com/search/boards/?q=roblox%20ui
- https://www.gameuidatabase.com/ (checked 2026-11)
- https://interfaceingame.com/ (checked 2026-11)
- https://devforum.roblox.com/t/show-off-your-ui-designs/311776
- https://www.figma.com/community/search?resource_type=mixed&sort_by=relevancy&query=game%20ui%20kit

## Related
- [[UI References MOC]]
- [[Mobile App UI References]] · [[Web and SaaS UI References]] · [[Game HUD References]] · [[Game Menus Shops and Inventory References]] · [[Roblox UI References]] · [[Mobile Game UI References]]
- [[Desktop and Tray App UI References]] · [[Dashboard and Settings Screen References]]
- [[Design & Prototyping Tools]] · [[Colour & Palette Tools]] · [[Fonts & Typography]] · [[UI Design MOC]]
