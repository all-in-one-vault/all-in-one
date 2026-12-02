---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, design]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Figma (seats, prices, AI credits, must-have plugins, MCP), Penpot, Framer, Rive, Lottie, Spline, Photopea, Canva, Affinity, Krita, GIMP and Inkscape compared, with prices as of 2026-11 and how each design hands off to WPF, WinUI, web, Roblox and game engines."
use-when: ["choosing a UI design tool", "mocking up a Roblox menu before building it", "picking Figma seats or checking AI credit limits", "adding animation (Rive or Lottie) to an app", "editing images or making store art without Photoshop", "letting an AI agent read a Figma file"]
stack: [figma, penpot, rive, lottie, wpf, winui, web, roblox]
level: beginner
verified: 2026-11-28
---

# Design & Prototyping Tools

UI design, prototyping, motion and quick image-editing tools for app screens, Roblox menu mock-ups and store art. Prices change a lot, so check each pricing page before paying. Last checked November 2026.

> [!summary] TL;DR
> - **Default:** **Figma Starter** (free) for solo design. Upgrade to a **Professional Full seat ($16/mo annual, $20 monthly)** only when you need unlimited files, team libraries or more AI credits. A **Dev seat ($12/$15)** is enough for code handoff.
> - **Open-source / no lock-in:** **Penpot** (MPL-2.0; free Professional plan, native W3C design tokens; Unlimited $7/user/mo).
> - **Animation:** **Rive** for interactive state machines (buttons, mascots), **Lottie** for simple looped animations.
> - **Image editing for free:** **Photopea** (browser, opens PSD), **Krita** (painting), **GIMP 3**, **Inkscape** (SVG), **Affinity** (free with a Canva account since 2025-10-30; AI features need Canva premium).
> - **Marketing art:** Canva templates — check Canva's content licence before using stock elements in something you sell.
> - **AI handoff:** Figma's official MCP server lets Claude Code/Cursor read frames, variables and screenshots for design-to-code.

## Use this note when
- Picking a design tool for a new app, website or game UI.
- Budgeting seats or AI credits.
- Choosing an animation format your stack can play.
- Wrong note? For design *principles* see [[Visual Design Fundamentals]], [[Design Systems and Tokens]] and [[UI Design MOC]]. For screenshot and trailer tools see [[Mockup, Screenshot and Trailer Tools]]. For icons and fonts see [[Icon Libraries]] and [[Fonts & Typography]].

## UI design and prototyping

| Name | What it's for | Free/Paid (2026-11) | Licence / terms | Link |
|---|---|---|---|---|
| **Figma** | The usual tool for UI design, components, variables (tokens), prototypes and dev handoff. Good for mocking up Roblox menus before building them in Studio | **Starter** free (3 design files, unlimited personal drafts — **unverified** current file limit). **Professional:** Full $16/mo annual ($20 monthly), Dev $12 ($15), Collab $3 ($5). **Organization** (annual only): Full $55, Dev $25, Collab $5. **Enterprise:** Full $90, Dev $35, Collab $5 | Proprietary SaaS. AI use is metered in credits (see below) | https://www.figma.com/pricing/ |
| **Figma Make** | Prompt-to-app: describe a screen or flow and it builds a working, interactive prototype or web app. You can attach existing Figma frames and components | You can try it on Starter. Heavy use needs a Full seat | Uses AI credits. Starter gets 150/day (up to 500/month). Full seats get 3,000 (Pro), 3,500 (Org) or 4,250 (Enterprise) a month. Dev, Collab and View seats are capped at 500. Limits enforced from 18 March 2026 | https://www.figma.com/solutions/prompt-to-app/ |
| **Figma Dev Mode + MCP server** | Inspect specs, variables, export assets; the MCP server lets AI agents read designs (`get_design_context`, screenshots, variables) and push code back to Figma | Dev Mode needs a Dev or Full seat; MCP available to paid seats (remote server — **unverified** free-tier access) | Figma terms | Figma Help Center, search "MCP server" (exact URL **unverified**) |
| **Penpot** | Open-source alternative to Figma. Runs in the browser or can be self-hosted, and works with SVG/CSS natively. Flex and Grid layout map directly to CSS. **Native W3C design tokens** | **Professional** free (unlimited files, up to 8 team members, 10 GB). **Unlimited** $7/user/mo (capped around $175/mo per team). **Enterprise** ~$950/mo. Self-host free | MPL-2.0 open source (made by Kaleidos) | https://penpot.app/pricing |
| **Framer** | Visual website builder with AI features. Handy for landing pages and press kits for a game or app | Free plan (Framer subdomain, 1 GB bandwidth, 500 AI credits, meant for non-commercial use). Paid Basic about $10 and Pro about $30 per site/month, billed yearly | Proprietary. You need a paid plan for a custom domain | https://www.framer.com/pricing |
| **Excalidraw / tldraw** | Quick hand-drawn wireframes, flow diagrams | Free (Excalidraw+ paid) | Excalidraw MIT; tldraw SDK has its own licence | https://excalidraw.com |
| **Uizard, Visily, v0, Bolt, Lovable** | AI wireframe-to-UI and prompt-to-app | Freemium | Proprietary; check code ownership terms | — |

### Figma plugins worth installing (all free or freemium; **unverified** individual pricing)

| Plugin | Use |
|---|---|
| **Iconify** | Insert any icon from 200+ sets (check each set's licence) |
| **Lucide / Phosphor / Fluent Icons / Material Symbols** | Official or community icon plugins |
| **Tokens Studio** | Design tokens synced to GitHub as JSON (before or alongside native Figma Variables) |
| **Stark / Contrast** | WCAG contrast checks, colour-blindness simulation (Stark freemium) |
| **Coolors** | Palettes in Figma |
| **Unsplash / Pexels** | Stock photo fill |
| **Content Reel** | Realistic text, avatars, data for mock-ups |
| **Autoflow** | Draw flow arrows between frames |
| **html.to.design** | Import a live website into Figma (great for redesigns) |
| **Builder.io Visual Copilot, Anima, Locofy** | Figma to React/HTML code (review output; often messy) |
| **LottieFiles** | Export/preview Lottie animations |
| **Remove BG** | Background removal |
| **Figma to Roblox / UI exporters** | Community plugins that export frames as Roblox UI (**unverified** reliability; often easier to rebuild with UIScale/UIAspectRatioConstraint) |

## Motion, 3D-for-web and animation

| Name | What it's for | Free/Paid | Licence / terms | Runtimes | Link |
|---|---|---|---|---|---|
| **Rive** | Interactive vector animation with state machines (buttons, characters, loading screens) | Free editor (limited files; exports show a Rive splash). Cadet plan from about $9/user/month | The runtimes are MIT open source. The editor is proprietary | Web (JS/WASM, React), iOS, Android, Flutter, React Native, Unity, Unreal, C++; **WPF/WinUI via community or C++ runtime (unverified)** | https://rive.app/pricing |
| **Lottie / LottieFiles** | JSON vector animations (often exported from After Effects) for app UI, onboarding and empty states. **dotLottie** (`.lottie`) is the compressed format | Free library plus paid Premium animations | Free animations use the Lottie Simple License: commercial use is OK and credit isn't required, but you can't rebuild a competing library from them. Some older uploads carry creator-specific terms, so check each animation page | `lottie-web`/`@lottiefiles/dotlottie-web`, Android/iOS, **LottieGen for WinUI/UWP** (generates Composition code), Avalonia, Godot plugins | https://help.lottiefiles.com/animation-licensing-basics- |
| **Spline** | Browser-based 3D design for interactive web scenes, hero images and 3D UI | Free forever tier. Paid from about $12–15 per editor/month | Proprietary. Watermark removal and some exports are paid features (sources disagree, so check) | Web embed, React, exports GLTF | https://spline.design/pricing |
| **Jitter** | Motion design for social/product videos | Freemium | Proprietary | Video/GIF/Lottie export | https://jitter.video |

## Image editing, illustration and marketing art

| Name | What it's for | Free/Paid | Licence / terms | Link |
|---|---|---|---|---|
| **Photopea** | Photoshop-like editor in the browser. Opens PSD, XCF, Sketch and Figma files. Good for thumbnails, icon cleanup and texture edits | Free with ads. Premium about $5/month removes ads and adds more history and storage | Proprietary. Free tier is ad-supported | https://www.photopea.com/api/accounts |
| **Canva** | Templates for social posts, YouTube thumbnails, store graphics and pitch decks | Free plan. Pro about $15–18/month (varies by region) | Proprietary. Premium template elements need Pro. Canva's content licence lets you use elements in designs, including commercial ones, but **not** as trademarks/logos or resold as standalone files (**unverified** 2026 wording) | https://www.canva.com/en/pricing/ |
| **Affinity (by Canva)** | Photo, vector and layout in one app (Designer/Photo/Publisher merged) | **Free** since 2025-10-30 (Canva's founder: free "forever"); Canva AI features inside Affinity need a Canva premium plan | Proprietary; use is tied to a Canva account under the **Affinity Additional Terms** (version 2025-10-30, updated 2026-03-12). No separate commercial-use ban found in search excerpts — read the terms, and the AI Product Terms if using AI features | https://www.affinity.studio |
| **Krita** | Digital painting, textures, concept art, pixel brushes | Free | GPL | https://krita.org |
| **GIMP 3** | Raster editing (3.0 released 2025 with non-destructive filters) | Free | GPL | https://www.gimp.org |
| **Inkscape** | SVG editing — clean up icons, convert strokes to paths for XAML `PathIcon` | Free | GPL | https://inkscape.org |
| **Aseprite / LibreSprite / Pixelorama** | Pixel art and sprite animation | Aseprite ~$20 one-time (source-available); LibreSprite/Pixelorama free | Mixed | https://www.aseprite.org |
| **Adobe Photoshop / Illustrator** | Industry standard | Creative Cloud subscription | Proprietary | https://www.adobe.com |

## Figma prices re-checked (2026-11-28)

Third-party round-ups agree with the table above: Professional **Full $16** (annual) / **$20** (monthly), **Dev $12** annual, **Collab $3** annual / **$5** monthly; Organization $55/$25/$5 and Enterprise $90/$35/$5, annual only. One aggregator (Vendr) still lists $12/$15 per editor, which matches the pre-2025 model and should be ignored. Full seats include about 3,000 AI credits/month on Professional; Dev and Collab about 500. The official pricing page wasn't fetched directly, so confirm at checkout.

**Cheapest sensible set-up for a solo dev:** Starter (free) until you hit the file limit, then **one Professional Full seat at $16/month annual (about $192/year)**. You don't need a separate Dev seat for yourself — a Full seat includes Dev Mode.

## Export settings per target (Figma / Penpot)

| Target | Export | Settings |
|---|---|---|
| WPF/WinUI vector icons | SVG | *Outline stroke* first, flatten, "Include id attribute" off, "Simplify stroke" on. Then copy the `d` path into `StreamGeometry` / `PathIcon` |
| WinUI raster/MSIX logos | PNG | 1× from a 1024 frame, then Visual Studio Asset Generator |
| Web | SVG for icons, WebP/AVIF (via build step) for images | Export PNG 2× and let the pipeline convert; keep SVG `viewBox` intact |
| Roblox UI | PNG | **2×** of on-screen size, transparent background, white glyphs for tinting; ≤ 1024×1024 per file (Roblox downsizes larger) |
| Roblox sprite sheet | PNG | One 1024×1024 frame with a fixed grid, export at 1× |
| Store screenshots | PNG | Frames at exact store sizes (1920×1080 for Microsoft Store/Steam); export 1× |
| Godot | SVG (import Scale 2–4) or PNG 2× | Godot rasterises SVG at import |
| Unity | PNG | Power-of-two not required for UI sprites; pack with Sprite Atlas |

## Who owns what you download from design communities

| Source | Default licence (2026-11) | Paid product OK? |
|---|---|---|
| **Figma Community files** | Published under **CC BY 4.0** by default unless the creator states otherwise (**unverified** — check the file's licence line on its Community page) | Yes, with credit to the creator, unless the file says different |
| Figma Community *paid* resources | Creator's licence; Figma takes a cut | Per listing |
| Penpot libraries | Per library (many MIT or CC0) | Check each |
| Microsoft Windows UI kit for Figma | Microsoft's terms, meant for designing Windows apps | Yes for designing your own Windows app UI |
| Apple/Google UI kits | Apple/Google terms, for designing apps on their platforms | Yes for that purpose only |
| LottieFiles free animations | Lottie Simple License | Yes, no credit required |
| Canva elements | Canva Content License | In designs yes; not as logos/trademarks, not resold standalone |

## How designs hand off to each stack

| Target | Handoff approach |
|---|---|
| **WPF / WinUI** | Rebuild in XAML; export colours/spacing as tokens → `ResourceDictionary`. Icons as path data (see [[Icon Libraries]]). Use Windows design kit for Figma (Microsoft's official Fluent 2 / Windows UI kit) to match native controls. See [[Modern Windows Look and Fluent Design]] |
| **Web / Electron** | Figma Variables or Tokens Studio → JSON → Style Dictionary → CSS variables / Tailwind theme. Dev Mode for specs; MCP for AI-assisted implementation |
| **Roblox** | Mock at 1920×1080 *and* a phone frame (e.g. 844×390 landscape). Export icons/panels as PNG at 2×. Rebuild with `UIScale`, `UIAspectRatioConstraint`, `UIStroke`, `UICorner`, `UIGradient`. See [[UI Development]] and [[Roblox UI References]] |
| **Godot / Unity** | Export 9-slice panels and icons; rebuild as Theme (Godot) or UI Toolkit USS (Unity). See [[Game UI Implementation in Engines]] |
| **Mobile** | Use the official iOS/Android UI kits in Figma; export assets at @1x/@2x/@3x or vectors |

## Decision guide

| Situation | Pick |
|---|---|
| Solo Roblox dev mocking up UI | Figma Starter or Penpot, then rebuild in Studio. See [[Roblox Dev Tooling]] |
| Windows desktop app that should look native | Figma + Microsoft's Windows UI kit; or skip mock-ups and design in XAML with the WinUI Gallery open |
| Team of 2–3 on a budget | Penpot (free up to 8 members) or Figma Professional with 1 Full + Collab/Dev seats |
| You want AI to build from your designs | Figma (MCP server + Dev Mode) |
| Animated app UI | Rive for interactive states, Lottie for simple looped animations |
| Store or marketing art | Photopea plus Canva. See [[Mockup, Screenshot and Trailer Tools]] |
| Landing page this weekend | Framer, or a template in your own stack (see [[Web Apps and PWAs Build Guide]]) |
| Choosing colours and fonts | See [[Colour & Palette Tools]] and [[Fonts & Typography]] |

## Worked example — mocking and shipping a Roblox shop menu with Figma

Goal: a cartoon simulator **Shop** window (tabs, item grid, buy buttons, close button) designed once, exported as icons, and rebuilt in Studio.

1. **Frames.** In Figma Starter, two frames: `PC 1920×1080` and `Phone 844×390`. Build the shop at phone size first; the PC frame is the same layout scaled.
2. **Sources and licences.**
   - Item icons: own drawings plus 20 from game-icons.net (CC BY 3.0) inserted via the Iconify plugin. Iconify shows each set's licence in the plugin — write the set name and licence into `CREDITS.md` at insert time.
   - Fonts: design with a Roblox built-in face (e.g. *Fredoka One* or *Gotham*-style built-ins available in Studio's font picker) so the mock matches; custom fonts can't be uploaded to Roblox. Use the same family from Google Fonts in Figma only where it exists there under OFL.
   - A Figma Community "simulator UI kit" was considered; its page said CC BY 4.0, so either credit the author or don't use it. Decision: used for layout reference only, nothing copied.
3. **Components.** `Button/Buy` with variants Claim, Owned, Locked, Price; `Card/Item` with rarity frame variants; `Tab` with on/off. Auto layout everywhere so text changes don't break it.
4. **Export.** Select every icon layer → export PNG **2×**, white glyph versions where they'll be tinted. Panels with chunky borders → exported as 9-slice PNGs with known corner size (e.g. 24 px), noted in the layer name `panel_slice24`.
5. **Pack and upload.** Pack icons into a 1024×1024 sheet (see [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]), upload with Asphalt so IDs land in a Luau module.
6. **Rebuild in Studio.** `ScreenGui` → `Frame` with `UIAspectRatioConstraint`, `UIScale` driven by viewport size, `UIStroke` and `UICorner` for the cartoon look, `ImageLabel` with `ScaleType = Slice` and `SliceCenter = Rect.new(24, 24, 40, 40)` for panels.
7. **Check.** Studio device emulator at phone, tablet and 1080p; button hit areas at least 44×44 points on phone.
8. **Credits.** In-game Credits panel lists game-icons.net authors (CC BY 3.0).

The Figma file stays the source of truth; when a new item is added, it is drawn in the same component and exported with the same settings.

## What great looks like (acceptance checklist for a design file)

- [ ] **Variables/tokens** for colour, spacing, radius and type — no raw hex values on layers ([[Design Systems and Tokens]]).
- [ ] **Components with variants for every state:** default, hover, pressed, focused, disabled, loading, error, empty ([[Component State Matrix]]).
- [ ] **Auto layout everywhere**, tested with long text (+40% for translations) and very short text.
- [ ] **Real content**, not lorem ipsum: realistic names, numbers, long words, zero/one/many items.
- [ ] **Breakpoints/devices drawn:** phone first for games and mobile; desktop at 1280 and 1920; Roblox phone landscape (e.g. 844×390) and 1920×1080.
- [ ] **Accessibility annotated:** contrast checked, focus order, touch targets ≥ 44 pt / 48 dp, text sizes.
- [ ] **Prototype covers the critical flow** (first-run → core action → success), not every screen.
- [ ] **Handoff ready:** layer names meaningful, exportable assets marked, Dev Mode "Ready for dev" status, redlines only where the system doesn't already define them.
- [ ] **Licences tracked** for every Community file, icon set, font and image in the file (a `Credits` page in the Figma file mirrors `CREDITS.md`).

## File structure that scales (Figma or Penpot)

```text
📄 Cover            — name, status, owner, last updated, links to repo and tickets
📄 Foundations      — colour, type, spacing, radius, elevation, icons (variables)
📄 Components       — one section per component, all variants and states
📄 Patterns         — forms, tables, empty states, navigation
📄 Screens / Flows  — numbered flows: 01 Onboarding, 02 Core loop, 03 Settings…
📄 Exports          — frames set up for store screenshots, icons, sprite sheets
📄 Archive          — old explorations (never delete; never link from Screens)
📄 Credits          — third-party assets with licence and source
```

## AI-assisted design in 2026 — what each tool is good for

| Tool | Good for | Not good for | Notes |
|---|---|---|---|
| **Figma Make** | Interactive prototypes from prompts and existing frames | Production code | Uses AI credits; check credit caps per seat |
| **Figma MCP server** | Letting Claude Code/Cursor read frames, variables and screenshots to write code | Pixel-perfect output without review | Treat generated code as a reference; map to existing components |
| **v0 / Bolt / Lovable** | Quick web UI starting points (React + Tailwind) | Native desktop, Roblox | Check code-ownership terms and export to your repo early |
| **Penpot + plugins** | Open-source, self-hostable design with tokens | AI-heavy workflows | Good for privacy-sensitive teams |
| **Image models (Firefly, others)** | Illustrations, backgrounds, store key art | UI screens for store listings (must be real) | See [[AI Tools for Devs & Artists]] |

A reliable AI design-to-code loop: (1) components and tokens exist in code first; (2) the AI reads the Figma frame via MCP; (3) it maps layers onto **existing** components; (4) screenshot comparison at the same viewport; (5) a human checks states and accessibility. See [[Agentic Coding Workflow - Plan, Build, Verify]].

## Figma Variables → CSS (REST API script, not run — check before use)

```ts
// tools/figma-vars.ts — needs a personal access token in FIGMA_TOKEN and the file key.
// Note: the Variables REST endpoints have historically required an Enterprise plan (unverified for 2026).
import { writeFile } from "node:fs/promises";

const FILE = process.env.FIGMA_FILE_KEY!;
const res = await fetch(`https://api.figma.com/v1/files/${FILE}/variables/local`, {
  headers: { "X-Figma-Token": process.env.FIGMA_TOKEN! },
});
if (!res.ok) throw new Error(`Figma API ${res.status}`);
const { meta } = await res.json();

const toHex = ({ r, g, b }: { r: number; g: number; b: number }) =>
  "#" + [r, g, b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");

const lines: string[] = [];
for (const v of Object.values<any>(meta.variables)) {
  if (v.resolvedType !== "COLOR") continue;
  const modeId = Object.keys(v.valuesByMode)[0];
  const val = v.valuesByMode[modeId];
  if (val?.type === "VARIABLE_ALIAS") continue;       // resolve aliases in a second pass if needed
  lines.push(`  --${v.name.replace(/\//g, "-").toLowerCase()}: ${toHex(val)};`);
}
await writeFile("generated/figma-tokens.css", `:root {\n${lines.join("\n")}\n}\n`);
```

If the Variables API isn't available on the plan, use **Tokens Studio** (syncs JSON to GitHub) or export variables with a plugin, then generate platform files as in [[Colour & Palette Tools]].

## Rive in practice (web, not run — check before use)

```ts
// npm i @rive-app/canvas
import { Rive } from "@rive-app/canvas";

const r = new Rive({
  src: "/anim/like_button.riv",
  canvas: document.getElementById("like") as HTMLCanvasElement,
  stateMachines: "Like",
  autoplay: true,
  onLoad: () => r.resizeDrawingSurfaceToCanvas(),
});

// Drive an input named "isLiked" defined in the Rive state machine
export function setLiked(on: boolean) {
  const input = r.stateMachineInputs("Like").find((i) => i.name === "isLiked");
  if (input) input.value = on;
}
```

- Respect `prefers-reduced-motion`: pause or switch to a static state.
- Keep `.riv` files small (vector, no big embedded images); lazy-load below the fold.

## Second worked example — designing a Discord bot's web dashboard in Penpot

1. **Why Penpot:** a two-person open-source bot project wants free collaboration and self-hosting; no AI handoff needed.
2. **Foundations:** tokens (W3C format) for colour, spacing and radius — exported as JSON straight into the dashboard repo.
3. **Screens:** server picker, overview (stats cards), moderation settings (toggles, role pickers), logs table, billing (if premium). Layout patterns from [[Discord Bot Dashboard and Website UI References]] and [[App Layout Patterns - Dashboards, Settings and Tray Popups]].
4. **Components:** server card, toggle row with description, role chip, channel select, data table with empty/loading/error states.
5. **Real content:** server names of varying length, 0 and 5,000 members, long role names, RTL text sample.
6. **Handoff:** Penpot's Flex/Grid layouts map to CSS; developers inspect CSS directly. Icons from Lucide (ISC) via its Penpot/Figma plugin; `CREDITS.md` updated.
7. **Review:** contrast checked in Penpot plugins or exported PNGs with WebAIM; keyboard focus states drawn for every interactive component.
8. **Build:** shadcn/ui + Tailwind v4 in the dashboard repo, mapped to the same tokens ([[Tailwind CSS v4 and Component Libraries]]).

## Common AI mistakes with design tools

| Mistake | Fix |
|---|---|
| Generating UI without states (only the happy path) | Draw/implement every state from [[Component State Matrix]] |
| Treating Figma-to-code plugin output as production code | Rebuild with the project's components |
| Using fonts in mock-ups that the target can't load (Roblox) | Mock with the target's font list |
| Quoting old Figma pricing ($12/$15 editor model) | Current Professional Full $16/$20, Dev $12/$15, Collab $3/$5 |
| Assuming Figma Community files are always free to use commercially | Read the licence line per file |
| Designing desktop-only for mobile-first audiences (Roblox, mobile apps) | Phone frame first |
| Exporting icons as JPG | SVG or PNG with transparency |

## Pitfalls
- **Buying Full seats for everyone.** Developers usually only need Dev seats; reviewers need Collab or View.
- **Running out of AI credits mid-sprint** on Starter (150/day). Do bulk AI work on a Full seat month.
- **Designing only at desktop size** for a Roblox game where most players are on phones.
- **Pixel-perfect mock-ups that ignore the real control library** (WinUI controls have fixed paddings and focus visuals). Use the official kit.
- **Rive free-tier splash** ending up in a shipped app. Check export settings/plan.
- **Lottie files with huge embedded PNGs** — defeats the point; keep them vector.
- **Assuming code-export plugins give production code.** Treat as a starting point.
- **Canva stock in your logo** — not allowed as a trademark.
- **Copying a Figma Community kit into a paid game without reading its licence line** — many are CC BY 4.0 and need credit; some forbid commercial use.
- **Designing Roblox UI with fonts Roblox doesn't have** — the rebuild looks different; mock with the built-in faces.

## FAQ

**Is Figma's free plan enough to design and sell an app?** Yes. Starter has no commercial-use restriction; the limits are file counts, AI credits and team features.

**Do I need Photoshop?** No. Photopea (browser, opens PSD), Krita, GIMP 3 and Affinity cover store art, thumbnails and texture edits.

**Can I use Figma Community files in my paid game?** Check the licence line on the file's page. The default is CC BY 4.0 (credit the creator) — **unverified** for every file; some creators set their own terms.

**Rive or Lottie for my WinUI app?** Lottie, because LottieGen turns it into native Composition code. Rive's .NET desktop runtime status is **unverified**; Rive is the better pick for web, Unity and mobile.

**Can I sell a design made with Canva free elements?** In a design you sell (a poster, a store graphic), generally yes. You can't use Canva elements as your logo/trademark or resell them as standalone files.

**Penpot or Figma?** Figma for the MCP/AI handoff and plugin ecosystem; Penpot for zero cost, self-hosting and native W3C tokens. Both export SVG/PNG fine.

**What's the cheapest paid Figma setup?** One Professional Full seat at $16/month (annual). A Full seat already includes Dev Mode for yourself.

**Is Affinity really free for commercial work?** Affinity has been free since 2025-10-30 with use tied to a Canva account; the Affinity Additional Terms (updated 2026-03-12) govern use, and AI features follow Canva's AI Product Terms. No commercial-use ban was found in the excerpts checked, but read the terms before relying on it.

**Should a solo developer design at all, or go straight to code?** For small apps with an existing component library, sketch flows on paper or Excalidraw and design in code. Use Figma/Penpot when there's a brand, a game UI with custom art, store art, or more than one person.

**How do I hand a design to an AI coding agent?** Via Figma's MCP server (frames, variables, screenshots) or exported screenshots plus token JSON; always tell it which existing components to use.

## Unverified / changes fast
- Figma Starter file limits; MCP access per plan; plugin pricing; Figma Variables REST API plan requirement.
- Affinity terms detail (free status confirmed via search 2026-12-01; commercial-use wording not read in full).
- Rive desktop (.NET) runtimes; Rive and Spline plan prices.
- Canva content licence wording.
- Penpot Enterprise price (sources range widely).

## Real-world references
- [[UI Inspiration Galleries]] — where to look before opening a blank frame.
- [[Roblox UI References]] and [[Game Menus Shops and Inventory References]] — shop and menu layouts to mock against.
- [[Screen Blueprints - Common App and Web Screens]] — standard screen structures to start a Figma file from.
- [[Talks, Courses and Channels Worth Your Time]] — design-tool tutorials.
- Figma pricing: https://www.figma.com/pricing/
- Figma seat and billing changes (help centre): https://help.figma.com/hc/en-us/articles/27468498501527
- Penpot pricing: https://penpot.app/pricing
- LottieFiles licensing basics: https://help.lottiefiles.com/animation-licensing-basics-

## Sources
- Figma seat prices re-checked 2026-11-28 via search (round-ups agree on $16/$20 Full, $12 Dev, $3/$5 Collab): https://www.activepieces.com/blog/figma-pricing-2026-plans-seats-and-billing-costs , https://help.figma.com/hc/en-us/articles/27468498501527
- Figma Community default CC BY 4.0 licence: from knowledge, not re-checked
- Figma pricing (Professional $16/$12/$3 annual; Org $55/$25/$5; Enterprise $90/$35/$5): https://www.figma.com/pricing/ , https://help.figma.com/hc/en-us/articles/27468498501527 , https://www.activepieces.com/blog/figma-pricing-2026-plans-seats-and-billing-costs.md , https://www.banani.co/blog/figma-pricing-and-credits (2026-11)
- Figma AI credits: https://www.figma.com/blog/updates-to-ai-credits-in-figma/
- Figma Make: https://www.figma.com/solutions/prompt-to-app/ , https://help.figma.com/hc/en-us/articles/31722591905559-Figma-Make-FAQs , https://www.figma.com/blog/figma-make-general-availability/
- Penpot (plans, tokens): https://penpot.app/pricing , https://penpot.app/penpot-enterprise , https://github.com/penpot/penpot , https://www.digitalpublicgoods.net/r/penpot (2026-11)
- Framer: https://www.framer.com/pricing , https://siter.io/framer-pricing
- Rive: https://rive.app/pricing , https://rive.app/docs/account-admin/pricing.md
- LottieFiles: https://help.lottiefiles.com/animation-licensing-basics- , https://docs.lottiefiles.com/en/integrations/after-effects/02_explore/premium-animations
- Spline: https://spline.design/pricing , https://docs.spline.design/account/pricing
- Photopea: https://www.photopea.com/api/accounts , https://blog.photopea.com/photopea-premium.html
- Canva: https://www.canva.com/en/pricing/
- Krita, GIMP, Inkscape, Aseprite, Excalidraw, Figma plugins: from knowledge, not re-checked 2026-11
- Affinity free status and terms (Affinity Additional Terms 2025-10-30, current version updated 2026-03-12), searched 2026-12-01: https://www.canva.com/policies/affinity-additional-terms/ , https://www.canva.com/policies/affinity-additional-terms-2025-10-30/ , https://tech.yahoo.com/apps/articles/theres-no-catch-canva-founder-151434175.html
- Rive web runtime: https://rive.app/docs/runtimes/web ; Figma Variables REST API: https://www.figma.com/developers/api#variables (from knowledge, 2026-12)

## Related
- [[Visual Design Fundamentals]] · [[Design Systems and Tokens]] · [[Motion and Micro-interactions]] · [[UI Design MOC]]
- [[Modern Windows Look and Fluent Design]] · [[Platform Design Languages]] · [[UI Inspiration Galleries]]
- [[Icon Libraries]] · [[Fonts & Typography]] · [[Colour & Palette Tools]] · [[Mockup, Screenshot and Trailer Tools]]
- [[UI Development]] · [[Game UI Implementation in Engines]] · [[Tools & Assets MOC]]
- [[Component State Matrix]] · [[Discord Bot Dashboard and Website UI References]] · [[Sleek SaaS and Web App UI References]] · [[Agentic Coding Workflow - Plan, Build, Verify]]
- [[Diagram and Whiteboard Tools - Mermaid, Excalidraw, draw.io, D2 and tldraw]] — architecture and flow diagrams as code, whiteboards and embeddable canvases (added 2026-12-01)
