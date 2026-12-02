---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, icons]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Lucide, Phosphor, Fluent System Icons, Material Symbols, Heroicons, Tabler, Iconify, game-icons.net and Kenney compared: style, size, licence, packages, and how to get each into WPF, WinUI, Electron, web, Roblox, Godot and Unity."
use-when: ["picking an icon set for a desktop, web or mobile app", "choosing icons for a Roblox or Godot game HUD", "checking whether an icon set needs attribution", "getting SVG icons into WPF or WinUI", "making icons match a Fluent or Material look"]
stack: [wpf, winui, electron, react, web, roblox, godot, unity, figma]
level: beginner
verified: 2026-11-28
---

# Icon Libraries

Free icon sets for app UI and game HUDs, what each licence asks of you, and how to get them into your stack. All of the main sets are free. The differences are **style, coverage, file formats** and **attribution/notice** rules.

> [!summary] TL;DR
> - **Windows app (WPF/WinUI):** use **Fluent System Icons** (MIT) so you match Windows 11, or the built-in **Segoe Fluent Icons** font (use, don't bundle). Second choice: Phosphor.
> - **Web / Electron / React app:** **Lucide** (ISC, the shadcn/ui default) or **Phosphor** (MIT, six weights). Tabler if you need the biggest outline set.
> - **Android / Material look:** **Material Symbols** (Apache 2.0, variable font with fill/weight/grade/optical-size axes).
> - **Games / Roblox HUD:** **game-icons.net** (thousands of themed icons, **CC BY 3.0 — credit required**) or **Kenney** (CC0, no strings).
> - Never mix two outline sets with different stroke widths on one screen. Pick one set, one stroke (usually 1.5 or 2 px at 24 px), one corner style.
> - **Iconify** is a search hub, not a licence: every set inside keeps its own licence.

## Use this note when
- Starting UI for a new app or game and you need a consistent icon language.
- Checking licence obligations before shipping (see also [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]).
- Converting icons into XAML, a React component, a Roblox image asset or a Godot texture.
- Wrong note? For designing your own app icon or store icon, see [[Mockup, Screenshot and Trailer Tools]] and [[App Dev Tools & Store Assets]]. For icon placement and sizing rules, see [[Visual Design Fundamentals]] and [[Game UI Types and HUD Design]].

## Comparison

| Name | Style and size | Count (approx.) | Licence | Attribution? | Best for | Link |
|---|---|---|---|---|---|---|
| **Lucide** | Clean outline, 24×24 grid, 2 px stroke (adjustable), round caps. Community fork of Feather | ~1,700–1,900 (**unverified** exact; Lucide 1.0, mid-2026, removed all brand icons) | ISC, with Feather-derived parts under MIT | Not visible in the app; keep the ISC and Feather MIT notices if you redistribute the icon source | Web apps, Electron, shadcn/ui, Tailwind projects | https://lucide.dev/license |
| **Phosphor** | Six weights: thin, light, regular, bold, fill, duotone. 256-unit grid, scales well | ~1,500 base icons × 6 weights (**unverified**: sources quote 7,000–9,000 variants) | MIT | Keep the licence notice in redistributed source | Apps that need filled + outline states, playful-but-clean UI, desktop and web | https://github.com/phosphor-icons/homepage |
| **Fluent System Icons** (Microsoft) | Windows 11 / Fluent 2 style. Regular, Filled, Color and Light styles; multiple sizes (often 16, 20, 24, 28, 32, 48 — sizes listed per icon in `metadata.json`) | Several thousand (**unverified** exact) | MIT | Keep the notice | WPF/WinUI apps that should look native on Windows 11; also Fluent web/React apps | https://github.com/microsoft/fluentui-system-icons |
| **Segoe Fluent Icons** (font) | The glyph font Windows 11 uses for its own UI. Accessed by code point | ~1,400+ glyphs (**unverified**) | Microsoft font, ships with Windows 11 | n/a | WinUI 3 `FontIcon`/`SymbolIcon` on Windows 11 only. **Don't bundle the TTF** in cross-platform apps | https://learn.microsoft.com/en-us/windows/apps/design/style/segoe-fluent-icons-font |
| **Material Symbols** | Google's variable icon font: Outlined, Rounded, Sharp styles; axes FILL 0–1, wght 100–700, GRAD (negative to 200), opsz 20–48. Replaces old Material Icons | 2,500+ (Google docs); 3,000+ (third parties) | Apache 2.0 | Optional (Google says welcome but not required) | Android, Flutter, Material web apps | https://developers.google.com/fonts/docs/material_symbols |
| **Heroicons** | Tailwind Labs' set: 24 px outline, solid at 24/20/16 px | ~300 (**unverified**) | MIT | Keep the notice in source | Tailwind sites, marketing pages, small apps | https://github.com/tailwindlabs/heroicons |
| **Tabler Icons** | 24 px outline, 2 px stroke, plus filled variants. SVG, PNG, PDF, EPS, webfont, sprite and framework components | ~6,000+ (5,500+ outline, ~1,000 filled) | MIT | Keep the notice in source | Dashboards and admin UIs that need rare icons | https://github.com/tabler/tabler-icons |
| **Bootstrap Icons** | Outline and fill, 16 px design grid | ~2,000 (**unverified**) | MIT | Keep the notice | Bootstrap sites, quick prototypes | https://icons.getbootstrap.com |
| **Remix Icon** | Neutral outline + fill pairs | ~3,000 (**unverified**) | Changed from Apache 2.0 to its own "Remix Icon License" in v4 (**unverified**: re-read before use) | Check | General UI | https://remixicon.com |
| **Font Awesome Free** | Solid, regular (limited), brands. **Font Awesome 7** released 2025-07 (7.3.x by mid-2026); v6 moved to LTS (critical fixes only) | ~2,000 free (**unverified**) | Icons CC BY 4.0 (SVG/JS), fonts OFL, code MIT (README re-checked via search 2026-12-01) | Attribution is embedded in the files — don't strip it | Legacy web projects; projects already on FA | https://fontawesome.com/license/free |
| **Iconify** | One hub and API over 200+ open-source sets (including all of the above) | 200,000+ icons (**unverified**) | Iconify code MIT. **Each icon set keeps its own licence**, and some need attribution | Depends on the set — check the set's page | Searching across sets; Figma plugin; `unplugin-icons` | https://icon-sets.iconify.design/ |
| **game-icons.net** | Thousands of game-themed icons (weapons, skills, items, creatures). Delapouite and Lorc alone made about 3,400. Single-colour SVG, easy to recolour | 4,000+ | CC BY 3.0 | **Yes, required.** Credit the artists and link to game-icons.net | Roblox ability bars, inventories, RPG skill trees | https://game-icons.net/about.html |
| **Kenney Game Icons** | Gamepad, controller and interface icons (105 base + 60 expansion). Also Board Game Icons (250) and Input Prompts (1,500) | ~1,900 across packs | CC0 (public domain) | No | Controller prompts, settings menus, casual game HUDs | https://kenney.nl/assets/game-icons |
| **Simple Icons** | Brand logos (Discord, Steam, GitHub…) as SVG | 3,000+ (**unverified**) | CC0 for the drawings, but **logos are trademarks** | n/a, but follow each brand's guidelines | "Connect to Discord/Steam" buttons | https://simpleicons.org |

Paid or freemium alternatives worth knowing: **Streamline** (huge, free tier needs credit), **Icons8** (free with link), **Flaticon** (free with attribution; Premium removes it), **Noun Project** (CC BY or paid royalty-free), **Central Icon System**, **Untitled UI Icons** (free Figma set, paid pro). For a polished paid app, a paid set is fine but an MIT set is usually just as good. Prices, seats and licence traps for the paid sets and UI kits: [[Paid Icon and UI Kits]].

**Font Awesome Pro price check (2026-11-28):** search results (Wikipedia summary of Font Awesome's 2025 increase) give **Pro Lite $60, Pro $120, Pro Max $600 per year**, plus **Pro+ tiers at $75 / $150 / $750** introduced with Font Awesome 7. Older aggregator pages still say $99. Font Awesome says subscribing grants a **perpetual licence** to the Pro icons you have; cancelling stops updates and hosted kits. The official pricing page wasn't fetched, so treat the figures as **unverified** until checkout. For most of the example projects a free MIT/ISC set makes Pro unnecessary.

## Notice text to ship (copy pattern)

`THIRD-PARTY-NOTICES.txt` entries look like this — the copyright line comes from each project's own `LICENSE` file, so copy it from there rather than retyping:

```text
Lucide Icons — ISC License
Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT).
All other copyright (c) for Lucide are held by Lucide Contributors 2022.
[full ISC and MIT licence text from https://lucide.dev/license]

Fluent UI System Icons — MIT License
Copyright (c) Microsoft Corporation.
[full MIT licence text from the repo's LICENSE file]

game-icons.net — CC BY 3.0 (credit shown in the in-game Credits screen)
Icons by Lorc, Delapouite and contributors — https://game-icons.net — https://creativecommons.org/licenses/by/3.0/
```

The Lucide copyright wording above is as remembered from its licence page (**unverified** exact text — copy the live file).

## Turning flat icons into chunky Roblox icons

Most free sets are thin and flat; simulator UI wants thick, outlined, gradient icons. A repeatable Figma recipe:

1. Insert the SVG (Iconify plugin), set the frame to 256×256, icon ~200 px.
2. For stroke icons, *Outline stroke*, then *Union*. Now it's one filled shape.
3. Fill with a vertical gradient (e.g. `#FFE066` top → `#FFA41B` bottom for coins; `#7CF0FF` → `#2B8CFF` for gems).
4. Add an **outside stroke** of 14–18 px in near-black `#1B1B2F` — this is the outline that keeps it readable on any world background.
5. Add a soft inner highlight: duplicate the shape, white, 30% opacity, mask to the top third.
6. Optional drop shadow: 0, 6, blur 0, `#00000066` for the "sticker" look.
7. Export PNG at 256×256 (displayed at 64–128 px = 2–4×), or pack into a 1024 sheet.

CC BY icons stay CC BY after restyling — you've made an adaptation, which CC BY allows, but the credit still applies. CC0 and MIT icons need nothing extra.

## Practical licence rules
- **MIT/ISC/Apache sets (Lucide, Phosphor, Heroicons, Tabler, Fluent, Material, Bootstrap):** you can ship them in commercial apps and games. Keep the licence file when you bundle the source or SVG package. A credits screen isn't required; a `THIRD-PARTY-NOTICES.txt` is good practice.
- **CC BY (game-icons.net):** add a credit line such as "Icons by Lorc, Delapouite and contributors, game-icons.net, CC BY 3.0" in your game description or credits.
- **CC0 (Kenney):** do anything you like. Credit is a nice gesture but not required.
- **Iconify:** the hub's licence doesn't cover the icons. Look up each set's licence before you ship.
- **Segoe Fluent Icons / Segoe MDL2 Assets:** use them on Windows through the system font; don't copy the font into an installer for macOS/Linux/web.
- **Brand icons:** CC0 drawing + trademark rules. Never use another brand's logo as your app icon.

## Getting icons into each stack

| Stack | Best format | How |
|---|---|---|
| **WPF** | XAML `Path` geometry or an icon font | Convert SVG `d` attribute to `<Geometry>` resources (copy the path data). Libraries: `MahApps.Metro.IconPacks` (includes Fluent, Material, Phosphor, Lucide packs — **unverified** which packs in 2026), `SharpVectors` for full SVG rendering. Or embed a TTF icon font and use `TextBlock` with the glyph |
| **WinUI 3** | `FontIcon` (Segoe Fluent Icons), `PathIcon`, `ImageIcon` with `SvgImageSource` | Windows 11 style: `<FontIcon Glyph="&#xE713;"/>` (Settings gear). For custom SVGs use `PathIcon Data="..."` so they inherit `Foreground` and theme |
| **Electron / React** | Tree-shakeable components | `npm i lucide-react` / `@phosphor-icons/react` / `@fluentui/react-icons`. Import only what you use; avoid importing the whole set |
| **Plain web** | Inline SVG or an SVG sprite | Copy SVG into markup so `currentColor` inherits text colour; or build a `<symbol>` sprite. Icon fonts are fine for Material Symbols but cause flashes before load |
| **Flutter** | Packages | `lucide_icons`, `phosphor_flutter`, `fluentui_system_icons`, Material built in |
| **Roblox** | PNG uploaded as Image asset | Export at **2× display size** (for a 48 px button, export 96–128 px), white on transparent so you can tint with `ImageColor3`. Upload via Asset Manager, Tarmac or Asphalt; uploads are moderated. Pack many icons into a sprite sheet and use `ImageRectOffset`/`ImageRectSize` to cut uploads and draw calls |
| **Godot 4** | SVG (rasterised on import) | Drop SVGs into the project; in the Import dock set **Scale** (e.g. 2.0) for crispness. For editor-like crisp scaling at any size, use high-res import or an icon font via `FontFile` |
| **Unity 6** | PNG sprites or SVG via Vector Graphics package | Import PNGs as `Sprite (2D and UI)`; for SVG install `com.unity.vectorgraphics` (**unverified** status in Unity 6.x). UI Toolkit can use vector images (**unverified**) |
| **Figma** | Plugins | Iconify, Lucide, Phosphor, Fluent and Material all have Figma community plugins or files |

More detail on build pipelines: [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]].

### Code: SVG icon as a WPF/WinUI path (not compiled)

```xml
<!-- WPF: put shared geometries in a ResourceDictionary -->
<Geometry x:Key="IconShield">M12 2 L20 5 V11 C20 16 16.5 20 12 22 C7.5 20 4 16 4 11 V5 Z</Geometry>

<Path Data="{StaticResource IconShield}"
      Stroke="{DynamicResource TextBrush}" StrokeThickness="2"
      StrokeLineJoin="Round" Width="20" Height="20" Stretch="Uniform"/>

<!-- WinUI 3: themable icon from path data -->
<PathIcon Data="M12 2 L20 5 V11 C20 16 16.5 20 12 22 C7.5 20 4 16 4 11 V5 Z"/>
```

Note: outline icon sets are drawn as **strokes**. `PathIcon` fills geometry, so stroke-based SVGs look wrong. Either convert strokes to outlines first (Figma: *Outline stroke*; Inkscape: *Stroke to Path*) or use the filled variant.

### Code: tree-shaken icons in React (not compiled)

```tsx
import { Shield, Eye, EyeOff } from "lucide-react";

export function RevealButton({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  const Icon = shown ? EyeOff : Eye;
  return (
    <button aria-label={shown ? "Hide password" : "Show password"} onClick={onToggle}>
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
```

## Decision guide

| If you are building… | Use | Why |
|---|---|---|
| A Windows 11 tray utility (clipboard history, screenshot tool) | Fluent System Icons (or Segoe Fluent Icons via `FontIcon`) | Looks native next to Windows Settings; see [[Modern Windows Look and Fluent Design]] |
| A reading-list app (desktop + browser extension) | Phosphor or Lucide across all surfaces | Same icons in WPF, extension and website; MIT/ISC; Phosphor's fill weight gives clear on/off states |
| A React/Electron dashboard | Lucide (with shadcn/ui) or Tabler | Default in most component libraries; huge coverage |
| An Android or Material web app | Material Symbols | Native look, variable axes |
| A Roblox simulator HUD | game-icons.net (credit) or Kenney (CC0), then style them (thick outline, gradient fill) in Figma/Photopea | Themed coverage; chunky look needs restyling anyway |
| A Godot/Unity indie game | Kenney first, game-icons.net for depth | CC0 is the least paperwork |
| You need 1 rare icon | Search Iconify, then check *that set's* licence | Saves hunting through sites |

## Style rules that keep icons looking pro
- One set per product. If you must mix, match stroke width, corner radius and optical size.
- Use icons at their design size (16/20/24) or exact multiples; odd sizes blur strokes.
- Pair every ambiguous icon with a label or tooltip (gear = settings is safe; most others aren't). See [[Laws of UX]].
- Filled = selected/active, outline = idle is a common, readable pattern (Phosphor and Fluent make this easy).
- Contrast: icons that carry meaning need **3:1** against the background (WCAG non-text contrast). See [[Colour & Palette Tools]].
- Recolour icons to fit your palette: see [[Colour & Palette Tools]].
- Roblox: add a dark `UIStroke`-like outline baked into the PNG for readability on bright game worlds.

## Worked example — HUD and shop icons for a Roblox pet simulator

Needed: 24 icons (coins, gems, rebirth, pets, eggs, shop, codes, settings, daily reward, trade, inventory, quests, boosts ×6, rarity badges ×6).

1. **Source by licence, cheapest first.**
   - Kenney Game Icons (CC0): settings, close, arrows, lock — no credit.
   - game-icons.net (CC BY 3.0): egg, paw, crystal, potion, scroll, chest, swap arrows — credit required.
   - Own drawings: coin, gem and rebirth symbol, because these are the game's identity and should be ownable.
   - Rejected: a "free" Flaticon pack (free tier requires a visible credit link; Roblox descriptions don't carry clickable outside links), and icons screenshotted from a top simulator (copyright).
2. **Restyle** all 24 with the chunky recipe above so Kenney, game-icons and own icons look like one set: same 16 px outline, same gradient direction, same highlight.
3. **Export** 256×256 PNGs, then pack into a 1024×1024 sheet. At 256 px cells a sheet holds only 16 (4×4), so 24 icons would need two sheets. Icons display at 64 px or less, so use **128 px cells** instead: 8×8 = 64 slots, one sheet holds all 24 with room for 40 more.
4. **Upload** the sheet once via Asphalt; it writes `Assets.icons.sheet1 = "rbxassetid://..."` plus a generated offset table.
5. **Use in Luau:** `ImageLabel.Image = Assets.icons.sheet1`, `ImageRectOffset = Vector2.new(128 * col, 128 * row)`, `ImageRectSize = Vector2.new(128, 128)`, `ScaleType = Fit`.
6. **Check** on the phone emulator at the smallest HUD size (about 36 px): outline still visible, gradient not muddy, rarity badges also carry text ("Epic").
7. **Credit:** Settings → Credits: "Icons by Lorc, Delapouite and contributors — game-icons.net — CC BY 3.0. UI icons by Kenney (CC0)." Same line in the experience description.

## What great looks like (acceptance checklist)

- [ ] **One set, one stroke, one corner style** across the product (and its website/store art); exceptions documented.
- [ ] **Icons at design sizes** (16/20/24/32 or exact multiples) — no 17 px or 22 px icons blurring strokes.
- [ ] **Every icon-only control has an accessible name** (`aria-label`, `AutomationProperties.Name`, tooltip) and a visible tooltip on desktop.
- [ ] **Meaning is conventional** (see the semantics table) or labelled; no "creative" icons for standard actions.
- [ ] **State pairs exist** where needed: outline/filled for selected, muted for disabled, and the change is not colour-only.
- [ ] **3:1 contrast** for icons that carry meaning (WCAG 1.4.11).
- [ ] **Tree-shaken or sprited:** only used icons ship; bundle diff checked.
- [ ] **Licences shipped:** `THIRD-PARTY-NOTICES.txt` for MIT/ISC/Apache sets; visible credit for CC BY sets.
- [ ] **Platform icons complete:** app icon, favicon, tray, store, extension and notification sizes all produced (see sizes table).

## Icon semantics that users already know

| Meaning | Conventional icon | Avoid |
|---|---|---|
| Settings | Gear (cog) | Wrench (reads as "tools/repair") unless both exist |
| Search | Magnifier | Binoculars |
| Delete | Trash bin | X (reads as close/clear) |
| Close / dismiss | X | Minus |
| Clear input | Small X inside the field | Trash |
| Edit | Pencil | Pen nib (design tools only) |
| Share (web/Android) | Three connected dots or arrow-out-of-box (iOS/macOS) | Mixing platform conventions in one product |
| More actions | Three dots (horizontal on desktop/web, vertical on Android) | Hamburger (that's navigation) |
| Navigation menu | Hamburger | Three dots |
| Download / export | Arrow down into tray | Cloud (implies sync) |
| Upload / import | Arrow up out of tray | — |
| Sync | Two circular arrows | Single refresh arrow if it also means reload |
| Notifications | Bell | Envelope (messages) |
| Favourite | Star or heart (pick one meaning per product) | Using both for different things without labels |
| Lock / private | Padlock | Shield (security status, not privacy) |
| Warning | Triangle with ! | Circle with ! (info/error in some systems) |

## Required icon sizes by surface (2026-12, check each platform's docs)

| Surface | Sizes |
|---|---|
| Windows `.ico` (app, tray) | 16, 20, 24, 32, 48, 256 (+40, 64 optional) |
| MSIX logos | See [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] |
| macOS `.icns` | 16–1024 (@1x/@2x) |
| Web favicon set | SVG favicon, 32×32 `.ico`, 180×180 `apple-touch-icon`, manifest 192 and 512 (+ maskable 512) |
| Chrome/Edge extension | 16, 32, 48, 128 PNG in `manifest.json` `icons`; toolbar `action.default_icon` 16/32 ([[Browser Extensions Build Guide]]) |
| iOS app | One 1024×1024 master (Xcode generates the rest; dark/tinted variants since iOS 18) |
| Android app | Adaptive icon: 108×108 dp foreground/background layers, safe zone 66 dp; monochrome layer for themed icons |
| Roblox experience icon | 512×512 |
| Discord bot avatar | Square, at least 512×512 recommended (**unverified** exact minimum); bots can also own **application emojis** for custom icons in messages (count limit **unverified**) |
| Steam | Client icon 32×32 `.ico`, library and capsule art from [[App Dev Tools & Store Assets]] |

## Accessible icon buttons (code patterns, not run — check before use)

```tsx
// React: icon-only button with tooltip and accessible name
import { Trash2 } from "lucide-react";
export const DeleteButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" aria-label="Delete habit" title="Delete habit" onClick={onClick}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md focus-visible:ring-2">
    <Trash2 size={18} aria-hidden="true" />
  </button>
);
```

```xml
<!-- WinUI 3: icon button with automation name and tooltip -->
<Button AutomationProperties.Name="Delete capture" ToolTipService.ToolTip="Delete capture">
  <FontIcon Glyph="&#xE74D;" FontSize="16"/>
</Button>
```

```lua
-- Roblox: icon button that also shows a text label on hover/selection for gamepad and touch users
local button = script.Parent :: ImageButton
local label = button:WaitForChild("Label") :: TextLabel
label.Visible = false
button.MouseEnter:Connect(function() label.Visible = true end)
button.MouseLeave:Connect(function() label.Visible = false end)
button.SelectionGained:Connect(function() label.Visible = true end)   -- gamepad focus
button.SelectionLost:Connect(function() label.Visible = false end)
```

## Building an SVG sprite from chosen icons (Node, not run — check before use)

```js
// tools/build-sprite.mjs — node tools/build-sprite.mjs settings search trash-2
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const dir = require.resolve("lucide-static/package.json").replace("package.json", "icons/");

const names = process.argv.slice(2);
const symbols = await Promise.all(names.map(async (n) => {
  const svg = await readFile(`${dir}${n}.svg`, "utf8");
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return `<symbol id="i-${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</symbol>`;
}));
await writeFile("public/icons.svg", `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">${symbols.join("")}</svg>`);
```

Use: `<svg class="icon" aria-hidden="true"><use href="/icons.svg#i-settings"/></svg>`. Ship Lucide's licence text with the sprite.

## Second worked example — icons for a Chrome MV3 reading-list extension

1. **Set:** Lucide (ISC) for popup and options UI — same set as the companion website.
2. **Toolbar icon:** own mark (a bookmark ribbon with a check) drawn on a 16 px grid by hand, plus 32/48/128 versions; dark and light variants, switched via `chrome.action.setIcon` when the toolbar theme changes (detecting the browser theme is limited — **unverified** reliable approach; a mid-tone icon that reads on both is the safe default).
3. **Badge:** use `chrome.action.setBadgeText` for unread counts instead of drawing numbers into the icon.
4. **Popup:** icon buttons (Save, Archive, Delete, Open settings) all with `aria-label` and `title`; filled bookmark = saved, outline = not saved, plus the word "Saved".
5. **Store listing:** 128×128 icon with ~16 px transparent padding (Chrome Web Store guidance), 1280×800 screenshots ([[Mockup, Screenshot and Trailer Tools]]).
6. **Licences:** `THIRD-PARTY-NOTICES.txt` inside the extension package with the Lucide ISC text.
7. Template: [[Template - Chrome MV3 Extension]].

## Common AI mistakes with icons

| Mistake | Fix |
|---|---|
| Importing `* as Icons` from an icon package | Named imports |
| Mixing Lucide (2 px) and Heroicons (1.5 px) on one screen | One set, or match stroke widths |
| Icon-only buttons with no accessible name | `aria-label`/`AutomationProperties.Name` + tooltip |
| Using brand icons from Lucide after 1.0 | Simple Icons, following brand guidelines |
| Bundling Segoe Fluent Icons into Electron/web | Fluent System Icons (MIT) |
| Calling game-icons.net "free, no credit" | CC BY 3.0 — credit required |
| Downscaling a 256 px app icon to 16 px automatically | Hand-tune small sizes |
| Inventing Segoe glyph code points | Look them up on the Segoe Fluent Icons page |

## Pitfalls
- **Copying icons from another app's UI** (or from a game). Those are copyrighted; use a licensed set.
- **Assuming Iconify icons share one licence.** They don't.
- **Material Symbols licence confusion:** one Google glossary page says CC BY-SA, but the developer docs and repo say **Apache 2.0**. Go with Apache.
- **Shipping a 1 MB icon font for 12 icons.** Subset the font or use inline SVG/components.
- **Stroke icons in `PathIcon`/filled contexts** render as blobs — outline the strokes first.
- **Roblox uploads at 1× size** look blurry on phones with high DPI; export at 2×.
- **Removing Font Awesome's embedded licence comment** removes your attribution.
- **Lucide brand icons disappeared in 1.0** — if you relied on `Github` or `Twitter` icons, switch to Simple Icons.
- **Restyled CC BY icons shipped without credit** — the restyle is an adaptation; credit still applies.
- **Two sprite sheets for icons shown together** — splits batches; group icons by which screen shows them.

## FAQ

**Do I need to credit Lucide, Phosphor or Fluent icons in my app?** No on-screen credit. Keep their licence text in a notices file shipped with the app (and in the source repo).

**Which icon set looks most like Windows 11?** Fluent System Icons (MIT) or the built-in Segoe Fluent Icons font via `FontIcon` — use the font only on Windows, never bundle it.

**Can I use game-icons.net in a Roblox game with game passes?** Yes, CC BY 3.0 allows commercial use. Credit the artists and game-icons.net in the game's credits and description.

**Can I make my app icon from a Lucide or Phosphor glyph?** Licence-wise yes (ISC/MIT). Brand-wise it's weak — thousands of apps use the same glyphs, and you can't stop others. Draw your own mark.

**Is Font Awesome Pro worth it?** Only if you need its specific styles. Prices are about $120/year for Pro (**unverified**); free MIT sets cover nearly every app need.

**Are Iconify icons all free to use?** Iconify is a hub; each set keeps its own licence. Some need attribution and a few are non-commercial — check the set page.

**What size should Roblox icon PNGs be?** About 2× the largest on-screen size, white or full-colour on transparent, and never over 1024×1024 (Roblox downsizes larger uploads).

**Can I use brand logos (Discord, Steam) as buttons?** Yes for "Connect with…" style buttons following each brand's guidelines; never as your own icon or in a way that implies endorsement.

**Should I upgrade from Font Awesome 6 to 7?** v6 is now LTS (critical fixes only), so new projects should start on 7 or on an MIT/ISC set. Existing v6 projects can stay until a redesign.

**Icon font or SVG?** SVG (inline, sprite or components) for almost everything: no flash of missing glyphs, better accessibility, per-icon tree-shaking. Variable icon fonts (Material Symbols) are the exception when you want axis animation.

**How do I make my own icons match a library?** Draw on the same grid (24 px), same stroke (e.g. 2 px), same caps/joins and corner radius, and the same optical padding (2 px live area inset). See [[Icon Systems - Building a Custom Icon Set]].

## Unverified / changes fast
- Exact icon counts for every set (they grow monthly).
- Discord bot avatar minimum size and application-emoji limits; Chrome toolbar theme detection; Android adaptive icon dp values (long-standing, not re-checked).
- Lucide 1.0 brand removal (InfoQ, 2026-06) — confirm on the changelog if you depend on brand icons.
- Remix Icon licence change and Font Awesome attribution wording.
- MahApps IconPacks contents and Unity vector-graphics package status in Unity 6.x.
- Segoe Fluent Icons glyph count.

## Real-world references
- [[Roblox UI References]] and [[Game HUD References]] — how successful games style and size HUD icons.
- [[Desktop and Tray App UI References]] — native-looking icon use in Windows utilities.
- [[Reference Repos - Websites and Web Apps]] — open web apps using Lucide/Phosphor/Tabler.
- Lucide licence: https://lucide.dev/license
- Fluent System Icons repo: https://github.com/microsoft/fluentui-system-icons
- game-icons.net about and licence: https://game-icons.net/about.html
- Font Awesome licence: https://fontawesome.com/license

## Sources
- Font Awesome Pro tiers re-checked 2026-11-28 via search (Wikipedia summary; official pricing page not reached): https://en.wikipedia.org/wiki/Font_Awesome , https://blog.fontawesome.com/font-awesome-pros-price-is-going-up/
- Lucide licence: https://lucide.dev/license , https://github.com/lucide-icons/lucide/discussions/4236 (2026-11)
- Lucide 1.0 brand-icon removal: https://infoq.com/news/2026/06/lucide-v1-icons (2026-11)
- Phosphor: https://github.com/phosphor-icons/homepage , https://raw.githubusercontent.com/phosphor-icons/core/main/README.md (MIT, six weights; 2026-11)
- Fluent System Icons (MIT; Regular/Filled/Color/Light; npm, Maven, CocoaPods, Flutter): https://github.com/microsoft/fluentui-system-icons (fetched 2026-11)
- Segoe Fluent Icons: https://learn.microsoft.com/en-us/windows/apps/design/style/segoe-fluent-icons-font (2026-11, not re-fetched)
- Heroicons: https://github.com/tailwindlabs/heroicons
- Material Symbols (2,500+ icons, Apache 2.0, axes): https://developers.google.com/fonts/docs/material_symbols , https://raw.githubusercontent.com/google/material-design-icons/master/README.md (2026-11)
- Tabler: https://github.com/tabler/tabler-icons
- Iconify: https://iconify.design/docs/icons/icon-set-basics.html , https://icon-sets.iconify.design/
- game-icons.net: https://game-icons.net/about.html , https://icon-sets.iconify.design/game-icons/
- Kenney: https://kenney.nl/assets/game-icons , https://kenney.nl/assets/game-icons-expansion , https://kenney.nl/assets/board-game-icons , https://kenney.nl/assets/input-prompts , https://kenney.nl/support
- Comparison roundups: https://dev.to/svgicons/lucide-vs-tabler-vs-phosphor-which-free-icon-set-fits-your-ui-4ocl , https://allsvgicons.com/compare/tabler-vs-lucide/ (2026-11)
- Font Awesome 7 release (2025-07), v6 LTS, free licence split (CC BY 4.0 / OFL / MIT), searched 2026-12-01: https://github.com/FortAwesome/Font-Awesome/blob/7.x/README.md , https://en.wikipedia.org/wiki/Font_Awesome
- Chrome extension icon sizes: https://developer.chrome.com/docs/extensions/reference/manifest/icons ; Android adaptive icons: https://developer.android.com/develop/ui/views/launch/icon_design_adaptive (from knowledge, 2026-12)

## Related
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]
- [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]
- [[Modern Windows Look and Fluent Design]] · [[Platform Design Languages]] · [[Design Systems and Tokens]]
- [[Game UI Types and HUD Design]] · [[Roblox UI References]] · [[UI Development]]
- [[Colour & Palette Tools]] · [[Design & Prototyping Tools]] · [[Tools & Assets MOC]]
- [[Icon Systems - Building a Custom Icon Set]] · [[Browser Extensions Build Guide]] · [[Template - Chrome MV3 Extension]] · [[Paid Icon and UI Kits]]
