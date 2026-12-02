---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [tools, assets, photos, illustrations, licences]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Free stock photo and illustration libraries (Unsplash, Pexels, Pixabay, unDraw, Storyset, Open Peeps, Humaaans, Blush) with their 2026 licence terms, what you can and can't do in a paid app, store page or Roblox game, attribution rules and how to get the files into each stack."
use-when: ["picking hero images or empty-state illustrations for an app or website", "checking whether a stock photo can go on a store page, box art or paid app", "deciding if an illustration pack needs a credit line", "adding illustrations to WPF, WinUI, web, Roblox, Godot or Unity", "avoiding AI-training and redistribution traps in illustration licences"]
stack: [wpf, winui, electron, web, roblox, godot, unity, figma]
level: beginner
---

# Photo and Illustration Libraries

Where to get free photos and flat illustrations for landing pages, onboarding screens, empty states, store pages and in-game posters, and exactly what each licence lets you do when you are selling the thing they appear in.

> [!summary] TL;DR
> - **Safest for anything you sell:** **Open Peeps** and **Humaaans** (both **CC0**), then **unDraw** (own licence, free commercial use, no credit). Checked 2026-11-28.
> - **Photos:** **Unsplash**, **Pexels**, **Pixabay** are all free for commercial use with **no credit required**, but none lets you **sell the image unaltered**, **rebuild a stock site** from them, or (Pexels/Pixabay) use them as a **trademark or logo**.
> - **Storyset** (Freepik group) needs **a visible credit** unless you have an active **Flaticon Premium** subscription when you download. **Blush** is free commercial use with no credit, but **no merch** and no redistribution.
> - **Never** use a recognisable person from a stock photo on your **app icon, box art, capsule or as a "testimonial"**: implied endorsement is banned by Pexels and risky everywhere.
> - **unDraw forbids AI training and automated scraping**, and says illustrations should not be the **core feature** of a product (for example a sticker pack app).
> - Log every image in `CREDITS.md` (URL, author, licence, download date) even when no credit is needed. Licence pages change and stock sites remove images.

## Use this note when
- You need a hero photo, a background, onboarding art or an empty-state illustration.
- You are making store art (Steam capsule, Microsoft Store hero, Roblox thumbnail) and want to use stock imagery.
- You need to know whether a credit line is required and where to put it.
- Wrong note? Icons are in [[Icon Libraries]] and [[Paid Icon and UI Kits]]. Game sprites and textures are in [[Free Game Assets & Licences]]. AI-generated images are in [[AI Tools for Devs & Artists]]. The general rulebook is [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

## Comparison table — photos

| Library | Price | Licence (2026-11) | Use in a paid app / site / game? | Store page / ads? | Credit required? | Main restrictions |
|---|---|---|---|---|---|---|
| **Unsplash** | Free (Unsplash+ paid tier exists) | Unsplash License: irrevocable, non-exclusive, worldwide copyright licence | Yes | Yes | **No** (encouraged: "Photo by X on Unsplash") | Can't **sell images without significant modification**; can't **compile images to build a similar or competing service**. Unsplash+ images have their own licence (**unverified** terms) |
| **Pexels** | Free | Pexels License | Yes (incl. templates you sell) | Yes | **No** | Can't sell unaltered copies (prints, posters, physical goods); identifiable people can't appear in a bad light; **no implied endorsement** by people or brands shown; can't use in a **trademark, logo or business name**; can't redistribute on other stock/wallpaper platforms |
| **Pixabay** | Free | Pixabay Content License | Yes, with care | Yes, with care | **No** (appreciated) | No **standalone** sale or distribution "where no creative effort has been applied"; content showing **trademarks, logos or brands** can't be used commercially on goods/services; no trademark/business-name use; some items carry third-party rights you must clear |

## Comparison table — illustrations

| Library | Price | Licence (2026-11) | Paid app / game? | Credit? | Redistribution / other limits | Style |
|---|---|---|---|---|---|---|
| **Open Peeps** (Pablo Stanley) | Free | **CC0** | Yes | No | None (public domain). Don't claim you drew it | Hand-drawn mix-and-match people, 584k+ combinations |
| **Humaaans** (Pablo Stanley) | Free | **CC0** | Yes | No | None | Flat, mix-and-match people with scenes |
| **unDraw** (Katerina Limpitsouni) | Free | unDraw License (own terms) | Yes, as decoration | No | **No packs**, no competing service, **no AI/ML training, fine-tuning or datasets**, **no automated scraping/embedding** without permission; brand logos only to represent that brand; their rule of thumb: don't make the illustrations the **core** of what you sell | Flat SVG, recolour with one accent colour on the site |
| **Storyset** (Freepik Company) | Free with credit; credit-free via **Flaticon Premium** | Storyset Terms | Yes, with limits | **Yes, unless Premium** at download time | No resale, sublicensing or adding to stock libraries; can't be used in a logo/trademark unless substantially modified; "editorial" items can't be used to advertise or sell; strict rules on third-party use | Flat scenes in 5 styles; online editor recolours and **animates** (export SVG/PNG/GIF/MP4/Lottie) |
| **Blush** | Free; Pro plan for more (**unverified** price) | Blush License | Yes ("End Product") | No (appreciated) | No **merchandise** (e.g. printing on a T-shirt), no resale or redistribution, no competing service; artists keep ownership | Many artist collections, customisable in browser and Figma plugin |

### Other sources worth knowing (not re-checked 2026-11, **unverified**)
| Source | Licence summary |
|---|---|
| **Open Doodles** (Pablo Stanley) | CC0 sketchy doodles |
| **DrawKit** | Free packs with own licence; paid packs |
| **ManyPixels gallery** | Free illustrations, own licence, no credit |
| **IRA Design** (Creative Tim) | Free gradient illustrations, own licence |
| **Wikimedia Commons** | Per-file licence (often CC BY-SA, some public domain). Check each file |
| **Rawpixel public domain** | CC0 subset of old artworks; rest needs membership |
| **NASA images** | Generally not copyrighted, but **NASA logos and identifiable astronauts** have rules |

### Paid libraries (when free isn't enough)

| Library | Price signal (re-checked via search 2026-11-28) | Licence model | Watch out for |
|---|---|---|---|
| **Envato Elements** | Plans restructured **2026-02-24** into **Core, Plus and Ultimate** (monthly or annual). Core about $39/month or $198/year; Plus about $468/year (third-party, **unverified**); Ultimate price not confirmed | Subscription; each item licensed **per registered project** | Register the project before shipping; new projects after cancelling aren't covered |
| **Freepik Premium** (reported rebrand to Magnific 2026-04-28, **unverified**) | About $14.50/month annual (secondary source) | Subscription; Premium items need no attribution | Free tier is **personal use with attribution**; re-downloading as a free user puts an item back under Free terms |
| **Adobe Stock** | Credit packs or subscription (**unverified** 2026 prices) | Standard licence covers apps and web; **Extended** licence needed for items for resale (templates, merch) and high print runs | "Editorial use only" items can't be used commercially |
| **Unsplash+** | Paid tier (**unverified** price) | Unsplash+ licence (**unverified** terms) | Different from the free Unsplash License |

For a solo dev, free CC0 illustrations plus a commissioned or self-made hero image usually beat a stock subscription.

### Image optimisation in one step

Not run — check before use.

```bash
# sharp-cli (Apache-2.0): resize stock photos to the sizes the site actually shows, as AVIF + WebP
npx sharp-cli -i hero-original.jpg -o dist/hero-1600.avif resize 1600 -- --format avif --quality 55
npx sharp-cli -i hero-original.jpg -o dist/hero-1600.webp resize 1600 -- --format webp --quality 75
npx sharp-cli -i hero-original.jpg -o dist/hero-800.webp  resize 800  -- --format webp --quality 75

# svgo (MIT): strip metadata from illustrations, keep viewBox
npx svgo --multipass -i art/undraw-empty.svg -o dist/empty.svg
```

The exact `sharp-cli` argument order varies by version (**unverified**); run `npx sharp-cli --help` first.

## What "can I use it here?" means in practice

| Where it goes | Unsplash | Pexels | Pixabay | Open Peeps / Humaaans | unDraw | Storyset (free) | Blush |
|---|---|---|---|---|---|---|---|
| Landing page hero | Yes | Yes | Yes | Yes | Yes | Yes + credit | Yes |
| Inside a paid desktop app (onboarding, empty state) | Yes | Yes | Yes | Yes | Yes | Yes + credit in About | Yes |
| Store screenshots / Steam capsule background | Yes, but **don't let it be the main art** (looks generic, and stores dislike stock) | Yes, no endorsement | Yes, no brands | Yes | Yes | Yes + credit in description | Yes |
| App icon / logo | **Avoid** | **No** (trademark ban) | **No** (trademark ban) | Yes (but you can't stop others using the same art) | Avoid (not distinctive) | **No** unless substantially modified | Avoid |
| Roblox decal / in-game poster | Yes | Yes | Yes | Yes | Yes | Yes + credit in description | Yes |
| T-shirt / Roblox Classic Clothing you sell | Only with significant modification | Only if modified | Only with creative effort, no brands | Yes | **Risky** (core of product) | Risky | **No** (merch ban) |
| Wallpaper app or sticker pack where the images *are* the product | **No** (competing service) | **No** | **No** (standalone) | Yes | **No** | **No** | **No** |
| Training or fine-tuning an image model | Not addressed (**unverified**) | Not addressed | Not addressed | Yes (CC0) | **No** | Not addressed | Not addressed |

## Getting the files into each stack

| Stack | Format to download | How |
|---|---|---|
| **Web / Electron** | Photos: download the largest JPG, then make AVIF + WebP at 2–3 widths. Illustrations: SVG | `<picture>` with `srcset`; inline small SVGs so CSS `currentColor` or `--accent` can recolour; run `svgo` to strip metadata. For Next.js use `next/image`. Lazy-load anything below the fold (`loading="lazy"`) |
| **WPF** | SVG → XAML vector, or PNG at 1×/1.5×/2× | Convert SVG to `DrawingImage` with **SvgToXaml** or `SharpVectors` (`svgc:SvgViewbox`). For photos use `BitmapImage` with `DecodePixelWidth` to save memory. Mark files `Resource` and load with `pack://application:,,,/Assets/hero.png` |
| **WinUI 3** | SVG or PNG scale variants | `<Image Source="ms-appx:///Assets/empty.svg"/>` (WinUI renders SVG via `SvgImageSource`). For PNG, ship `name.scale-100.png`, `.scale-150`, `.scale-200` and reference `name.png` |
| **Roblox** | PNG, max 1024×1024 on upload (larger is downscaled; re-checked 2026-11-28 against the texture specifications page, which still says 1024 for texture maps) | Upload through Asset Manager or **Asphalt**/Open Cloud ([[Roblox Dev Tooling]]). Use `ImageLabel.Image = "rbxassetid://ID"`. Decals and images go through moderation; photos of real people get rejected more often |
| **Godot 4** | PNG or SVG (SVG is rasterised at import) | Drop into `res://`, set SVG import **scale** for crisp UI, use `TextureRect` with `expand_mode` |
| **Unity 6** | PNG | Texture Type **Sprite (2D and UI)**, set Max Size and compression per platform; use **Vector Graphics** package only if you need runtime SVG |

Detailed import settings for every stack: [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].

### Recolouring illustrations to match your palette
- **unDraw:** pick your accent colour on the site before downloading; the SVG comes out recoloured.
- **Storyset / Blush:** use the online editor or Figma plugin to change colours and remove parts.
- **Open Peeps / Humaaans:** open the Figma/Sketch source, swap fills with your tokens from [[Colour & Palette Tools]].
- In code, replace the one accent hex (e.g. `#6C63FF` in unDraw defaults) with `currentColor` and set colour from CSS or a XAML brush.

## Attribution templates
Even where credit is optional, a credits page costs nothing and helps if a claim arrives.

```text
Photo by Jane Doe on Unsplash — https://unsplash.com/photos/PHOTO_ID
Photo by John Doe from Pexels — https://www.pexels.com/photo/PHOTO_ID/
Image by AUTHOR from Pixabay — https://pixabay.com/...
Illustrations by Storyset — https://storyset.com   (required on the free plan; link the word "Storyset")
Illustrations: Open Peeps and Humaaans by Pablo Stanley (CC0)
Illustrations: unDraw by Katerina Limpitsouni (unDraw License)
```

The exact Storyset wording is "as specified from time to time" by Storyset; copy the current snippet shown next to the download button.

## Decision guide

| If you need… | Use |
|---|---|
| People illustrations for a paid app, zero obligations | **Open Peeps** or **Humaaans** (CC0) |
| Clean flat scenes recoloured to your brand, no credit | **unDraw** |
| Animated onboarding illustrations | **Storyset** (credit, or Flaticon Premium) or make Lottie in **Rive/LottieFiles** ([[Design & Prototyping Tools]]) |
| Real photo for a website hero | **Unsplash** first (best quality), Pexels second |
| Photo that shows a product or brand | Take your own. Pixabay bans commercial use of brand-bearing content on goods |
| Store page key art | **Commission or make it yourself.** Stock looks generic and you can't stop competitors using the same image |
| Images that *are* the product (wallpapers, stickers, print-on-demand) | Licensed artwork you commission with written rights, or CC0 only |

## Worked example — illustrations for a habit-tracker app's website

Pages: home (hero), features (3 spot illustrations), pricing, an empty "no habits yet" state inside the app, and a 404 page.

1. **Hero:** not stock. A Blender render of a CC0 scene (Poly Haven HDRI + own streak-calendar geometry), so the key image is distinctive and nobody else can use it. Same render, without text, becomes the background of the store feature graphic.
2. **Spot illustrations:** **unDraw**, recoloured on the site to the brand accent `#7C4DFF` before download.
   - Licence check (unDraw License, checked 2026-11-28): free commercial use, no credit; no packs, no AI training, no scraping; illustrations not the core of the product. A habit app's website uses them as decoration → allowed.
   - Download by hand (no scripts — automated access is banned). Commit the SVGs to `public/illustrations/`.
3. **In-app empty state:** a **Humaaans** figure (CC0) recoloured in Figma, exported to SVG and rendered with `react-native-svg` in the Expo app. (In a WPF/WinUI app you would convert it to a XAML `DrawingImage` with SvgToXaml, or use `SvgImageSource` directly in WinUI.)
4. **404 page:** Open Peeps character (CC0).
5. **Rejected:** a Storyset animated scene (needs a visible credit on the free plan; fine, but the footer is already busy), and a Pexels photo of someone wearing a smartwatch with a visible brand logo (brand content + implied endorsement risk).
6. **Optimise:** `svgo` on every SVG; the hero render exported to AVIF/WebP at 800/1600 widths.
7. **Record** in `CREDITS.md` (even though none of these require credit): unDraw (licence + date), Humaaans and Open Peeps (CC0), Poly Haven HDRI (CC0).
8. **Credits page** `/credits` lists them anyway — it's good practice and helps if anyone asks.

## What great looks like (acceptance checklist)

- [ ] **One illustration style per product** (same line weight, palette, perspective, character proportions); mixed libraries recoloured to the brand tokens or not used.
- [ ] **Images earn their place:** each one explains, guides or shows the product; no decorative stock that could sit on any website ([[Illustration and Empty-State Art Direction]]).
- [ ] **Key art is original** (own render, commission, or carefully licensed AI art) — stock never carries the store capsule, icon or logo.
- [ ] **Alt text written** for meaningful images; decorative ones `alt=""` / `aria-hidden` ([[Web Accessibility WCAG 2.2 AA]]).
- [ ] **Responsive and light:** AVIF/WebP at 2–3 widths, explicit width/height, LCP image preloaded/`fetchpriority="high"`, others lazy.
- [ ] **Dark-mode variants** for illustrations with white backgrounds or dark outlines.
- [ ] **No people, brands or artworks** that create endorsement, trademark or property-rights issues in marketing.
- [ ] **Licence trail:** source URL, author, licence, date and plan for every image; credit lines present where required (Storyset free, CC BY).

## Picking the right image type

| Purpose | Best choice | Why |
|---|---|---|
| Explain a feature | Real product screenshot or annotated UI crop | Truthful, converts better than abstract art |
| Empty state | Small, on-brand spot illustration + one action | Guides the next step |
| Onboarding | 3 consistent illustrations or short Lottie/Rive animations | Friendly, light |
| Hero on a landing page | Product in context (screenshot in a frame, 3D render) | Shows what it is |
| Blog/article covers | Stock photo or illustration | Fine — low stakes |
| Error/404 | Light-hearted illustration + search/home links | Reduces frustration |
| Testimonials | Real customers with written consent, or no photo | Avoid fake endorsement |
| Game/Roblox posters and decals | Own art or CC0 | Moderation and originality |

## Theme-aware SVG illustrations (web, not run — check before use)

```html
<!-- Replace the illustration's accent hex with a CSS variable once, at import time -->
<svg viewBox="0 0 400 300" role="img" aria-labelledby="t1" class="illo">
  <title id="t1">Empty inbox: no habits yet</title>
  <path d="…" fill="var(--illo-accent)"/>
  <path d="…" fill="var(--illo-ink)"/>
  <path d="…" fill="var(--illo-paper)"/>
</svg>
```

```css
:root { --illo-accent: #7C4DFF; --illo-ink: #1F2937; --illo-paper: #F3F4F6; }
@media (prefers-color-scheme: dark) {
  :root { --illo-accent: #A78BFA; --illo-ink: #E5E7EB; --illo-paper: #1F2230; }
}
```

```js
// tools/themeify-svg.mjs — swap known hexes for CSS variables (run once per new illustration)
import { readFile, writeFile } from "node:fs/promises";
const map = { "#6c63ff": "var(--illo-accent)", "#3f3d56": "var(--illo-ink)", "#f2f2f2": "var(--illo-paper)" };
for (const file of process.argv.slice(2)) {
  let svg = await readFile(file, "utf8");
  for (const [hex, v] of Object.entries(map)) svg = svg.replaceAll(new RegExp(hex, "gi"), v);
  await writeFile(file, svg);
}
```

The hex values in the map are unDraw's common defaults (accent `#6C63FF`, ink `#3F3D56`) — check each file, since sets vary. This is manual processing of files downloaded by hand, not automated scraping.

## Mobile apps: shipping illustrations efficiently

| Platform | Format | Notes |
|---|---|---|
| Expo / React Native | SVG via `react-native-svg` + `react-native-svg-transformer`, or PNG @1x/@2x/@3x | SVG keeps the bundle small and themeable |
| Flutter | `flutter_svg` or `vector_graphics` (precompiled) | Precompile for faster first paint (**unverified** current recommendation) |
| iOS native | Asset catalog with PDF/SVG "Preserve Vector Data" | Supports dark-appearance variants |
| Android native | VectorDrawable (convert SVG in Android Studio) | Night variants in `drawable-night` |

See [[Mobile App Build Walkthrough with Expo]] and [[Mobile App Build Walkthrough with Flutter]].

## AI images vs stock vs commission (decision table)

| Factor | Stock (free) | AI-generated | Commission |
|---|---|---|---|
| Cost | Free | Low (paid plan needed for commercial rights on most tools) | Highest |
| Uniqueness | Low — competitors can use the same image | Medium — similar prompts give similar results | High, with exclusivity clause |
| Copyright protection of your result | None (you don't own it) | Often weak — purely AI output may not be copyrightable (US Copyright Office position; UK has a computer-generated-works provision; EU requires human authorship) | Strong with written assignment |
| Legal risk | Low if licence followed | Depends on tool's indemnity and training data | Low with a good contract |
| Store/platform disclosure | None | Steam requires AI disclosure; others vary | None |
| Best for | Blog images, backgrounds | Concept, backgrounds, moodboards, quick variants | Key art, mascots, logos, icons |

Details and tool-by-tool terms: [[AI Tools for Devs & Artists]] and [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

## Second worked example — Discord bot website and embed images

1. **Need:** a landing page, a "features" grid, an avatar and banner, and images shown in the bot's embeds (e.g. a welcome card).
2. **Avatar/banner:** commissioned (rights assigned in writing) — a bot's avatar is its logo, so stock and unrestricted AI output are poor choices (no exclusivity, weak protection).
3. **Features grid:** real screenshots of Discord embeds and slash-command menus taken in a test server with fake usernames; crop and frame. Discord's own brand assets only per Discord's brand guidelines (no implying partnership).
4. **Welcome card backgrounds:** five Unsplash landscapes, each modified (blur, gradient overlay, text) when rendered — allowed as part of the product, not sold standalone. Users can't upload arbitrary images through the bot without moderation ([[Discord Bot Security, Permissions and Abuse Prevention]]).
5. **Hosting:** generated cards cached; images resized to 1024×300 WebP/PNG before sending.
6. **Credits:** `/credits` page lists Unsplash photographers (optional but kept) and the commissioned artist.
7. **Design references:** [[Discord Bot Dashboard and Website UI References]] and [[Sleek Landing Page and Marketing Site References]].

## Common AI mistakes with photos and illustrations

| Mistake | Fix |
|---|---|
| Using a stock photo of a person as a "happy customer" | Real customers with consent, or none |
| Hot-linking Unsplash images in production | Download, resize, self-host (or use the official API with its guidelines) |
| Writing scripts that bulk-download unDraw | Banned; download by hand |
| Leaving 4–6 MB originals on a page | Resize to display size; AVIF/WebP |
| Mixing unDraw, Storyset and Humaaans on one site | One style per product |
| Missing alt text, or alt text "image" | Describe purpose; empty alt for decoration |
| Claiming AI images are "copyright-free and owned" | Check tool terms; protection may be weak |

## Pitfalls
- **Stock person as your "customer testimonial" or app icon.** Implied endorsement. Pexels bans it outright; other sites can't give you a model release you can rely on. Use illustrations or real customers with written consent.
- **Assuming "no credit needed" means "no rules".** All three photo sites ban unaltered resale and competing collections.
- **Downloading Storyset on the free plan, then removing the credit after buying Premium.** The no-credit right applies to items downloaded **while** the subscription is active. Re-download them under Premium.
- **Scraping unDraw into your build script.** Automated downloading and embedding need permission. Download by hand and commit the SVGs.
- **Feeding stock or unDraw images into an AI model** to make "your own" style. unDraw bans it; the others don't address it, so treat it as unsafe.
- **Logos and trademarks inside photos** (a laptop with an Apple logo, a branded shoe). Blur or crop them on store pages and ads.
- **Photos of private property, artworks or buildings** in a few countries carry extra rights. For marketing, pick images without recognisable artworks.
- **Heavy JPGs in an installer or Electron app.** A 6 MB Unsplash original multiplied by ten screens bloats the download. Resize to the display size and compress (see [[Performance and App Size]]).
- **Roblox moderation.** Real photos of faces and anything resembling a brand get rejected or earn a warning. Prefer illustrations in Roblox UI.
- **Image removed from the site later.** Your licence usually survives (Unsplash's is irrevocable), but keep the download record and URL as proof.

## Checklist
- [ ] Each image has a row in `CREDITS.md`: file, source URL, author, licence, download date.
- [ ] Storyset assets are credited (or were downloaded during an active Flaticon Premium subscription).
- [ ] No stock person appears in the icon, logo, testimonial or endorsement-style marketing.
- [ ] No brand logos are visible in commercial images.
- [ ] Images are resized and compressed (AVIF/WebP on web, scale variants on WinUI).
- [ ] Nothing from these libraries is the main thing being sold (wallpapers, stickers, merch).

## FAQ

**Do I have to credit Unsplash photos?** No, credit is appreciated but not required. You can't sell the photo unaltered or build a competing stock site.

**Can I use a Pexels photo on my Steam capsule?** Yes in principle, but no implied endorsement by people shown, no trademarks visible, and it will look generic. Stores and players reward original key art.

**Is unDraw OK in a paid app?** Yes, as decoration (onboarding, empty states, marketing). Not as the core of the product, not in packs, and not for AI training.

**Can I sell Roblox clothing using stock art?** Only with significant modification for Unsplash/Pexels/Pixabay, never with Blush (merch ban), and safest with CC0 or your own art.

**Can I train an AI style model on stock images?** unDraw bans it; the others don't address it, so treat it as unsafe. CC0 sets like Open Peeps are fine.

**What happens if a stock site deletes the image I used?** Your licence usually continues (Unsplash's is irrevocable). Keep the URL, author and download date as proof.

**Envato or Freepik for a solo dev?** Only if you need many assets across many projects; remember Envato licenses per registered project and Freepik's free tier needs attribution. See [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

**Can I hot-link Unsplash images?** The Unsplash API guidelines actually require hot-linking for API-based apps (so views are counted); for a normal website, downloading and self-hosting resized copies under the Unsplash License is common and faster. Follow the API guidelines if you use the API (**unverified** current wording).

**Do illustrations need alt text?** If they convey meaning, yes (describe the purpose); purely decorative ones get `alt=""` or `aria-hidden="true"`.

**Is AI art safer than stock?** Not automatically: stock has clear licences; AI output depends on the tool's terms and may not be protectable as your own work. Use AI for backgrounds and concepts; commission or make key art.

## Unverified / changes fast
- Copyright status of AI output by jurisdiction (US Copyright Office guidance, UK CDPA s.9(3), EU human-authorship requirement) — summarised from knowledge, check current law before relying on it.
- Unsplash API hot-linking guideline wording; `vector_graphics` recommendation for Flutter.
- **Unsplash+** licence details and price; whether Unsplash License now addresses AI training (page did not mention it, 2026-11-28).
- **Blush Pro** price and what Pro unlocks (licence page links to pricing without detail).
- Storyset's exact attribution wording and whether Flaticon Premium is still the subscription that removes it.
- The "other sources" table (Open Doodles, DrawKit, ManyPixels, IRA Design) was written from memory.
- Roblox image upload maximum (1024×1024) is from memory; check the current asset upload docs.

## Real-world references
- [[UI Inspiration Galleries]] — how good sites use (and avoid) stock imagery.
- [[Landing Pages That Sell an App]] — where hero images earn their place.
- [[Web and SaaS UI References]] — illustration styles in shipped SaaS products.
- Unsplash License: https://unsplash.com/license
- Pexels License: https://www.pexels.com/license/
- unDraw License: https://undraw.co/license
- Envato Elements licence terms: https://help.elements.envato.com/hc/en-us/articles/360000628966-License-Terms

## Sources
- Envato Elements plan change (2026-02-24, Core/Plus/Ultimate) and Freepik plan attribution rules: re-checked via search 2026-11-28 — https://elements.envato.com/llm-info , https://www.freepik.com/pricing
- Adobe Stock licence types, Unsplash+ and sharp-cli syntax: from knowledge, **unverified**
- Unsplash License: https://unsplash.com/license — free commercial use, no permission or credit, bans selling without significant modification and competing services (checked 2026-11-28)
- Pexels License: https://www.pexels.com/license/ — no credit, no unaltered resale, no endorsement, no trademark use, no redistribution on stock platforms (2026-11-28)
- Pixabay Content License summary: https://pixabay.com/service/license-summary/ — no credit, no standalone sale, brand-bearing content restrictions (2026-11-28)
- unDraw License: https://undraw.co/license — free commercial use, no credit, no packs, no AI/ML use, no automated access (2026-11-28)
- Storyset Terms: https://storyset.com/terms — credit required unless Flaticon Premium, no resale or sublicensing (2026-11-28)
- Open Peeps: https://www.openpeeps.com/ — CC0 (2026-11-28)
- Humaaans: https://www.humaaans.com/ — CC0 (2026-11-28)
- Blush License: https://blush.design/license — free, no credit, no merch, no redistribution (2026-11-28)
- US Copyright Office AI guidance: https://www.copyright.gov/ai/ ; Unsplash API guidelines: https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines (from knowledge, 2026-12)

## Related
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] · [[Icon Libraries]] · [[Paid Icon and UI Kits]]
- [[Design & Prototyping Tools]] · [[Colour & Palette Tools]] · [[Mockup, Screenshot and Trailer Tools]]
- [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] · [[App Dev Tools & Store Assets]]
- [[Landing Pages That Sell an App]] · [[Onboarding Patterns That Work]] · [[Tools & Assets MOC]]
- [[Illustration and Empty-State Art Direction]] · [[Web Accessibility WCAG 2.2 AA]] · [[Sleek Landing Page and Marketing Site References]] · [[Discord Bot Dashboard and Website UI References]]
