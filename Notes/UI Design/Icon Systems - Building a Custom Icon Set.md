---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [ui, icons, design-systems, svg, xaml, roblox]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to design and ship your own icon set: 16/20/24/32 px grids with keyline shapes, stroke and corner rules per size, optical balance tricks, naming and size tokens, and one export pipeline that produces SVG sprites, an icon font, WPF/WinUI geometries and a Roblox PNG atlas."
use-when: ["a library like Lucide or Fluent doesn't have the icons your app needs", "drawing app-specific icons (game profiles, capture modes, overlays) that must match an existing library", "deciding between SVG sprites, icon fonts, XAML PathIcon/FontIcon or PNG atlases", "setting up an icon build script for web, WPF/WinUI and Roblox from one source folder"]
stack: [svg, css, tailwind, react, wpf, winui, xaml, luau, roblox, figma]
level: intermediate
---

# Icon Systems - Building a Custom Icon Set

Most apps should start from a library ([[Icon Libraries]]). You build your own set when you need icons the library doesn't have (a "capture region" glyph, a "per-game profile" glyph, Roblox currency icons), or when the brand needs its own look. This note gives the grid, the rules and the pipeline so the new icons sit next to library icons without looking homemade.

> [!summary] TL;DR
> - **Draw on a pixel grid per size:** 16 (1 px padding), 20 (2 px), 24 (2 px), 32 (2–3 px). Use the four **keyline shapes** (circle, square, portrait, landscape) so round and square icons look the same size.
> - **Stroke scales with size:** 1 px at 16, 1.25–1.5 px at 20, 1.5 or 2 px at 24, 2 px at 32. One stroke width per size across the whole set, round caps and joins for a friendly look.
> - **Design 16 px as its own master**, don't just shrink the 24. Simplify details, snap to whole pixels.
> - **Source of truth = optimised SVGs** named `name-size-style.svg` (e.g. `gamepad-24-regular.svg`). One script builds: web SVG sprite, icon font (optional), WPF `Geometry` / WinUI path strings, Roblox white PNG atlas.
> - **Pick the delivery:** web = inline SVG components or a `<symbol>` sprite; WPF = `Path` with shared `Geometry`; WinUI = `PathIcon` or `FontIcon` with a custom font; Roblox = one atlas image + `ImageRectOffset`.
> - Icons that carry meaning need **3:1** contrast and an accessible name; tint them from colour tokens, never bake colour into the file.

## Use this note when
- You are drawing even one custom icon that must sit next to a library set.
- You need one icon source that works in a website, a WPF/WinUI tray app and a Roblox game.
- You are choosing between SVG sprites, icon fonts and native XAML icons.
- Read instead: [[Icon Libraries]] to pick and install a library; [[Visual Design Fundamentals]] (section 6) for quick icon sizing rules; [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] for general asset folders; [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] before you trace or modify someone else's icon.

## 1. Plan the set before drawing

1. **Inventory:** list every place an icon appears (nav, toolbar, tray menu, settings rows, buttons, status badges, Roblox HUD). Write the meaning, not the picture ("open per-game profile", not "gamepad").
2. **Reuse first:** match each meaning to the base library (Fluent System Icons for Windows apps, Lucide/Phosphor for web). Only the gaps become custom icons.
3. **Match the base library's DNA:** copy its stroke width, corner radius, cap style, perspective (flat front view) and fill style. A custom icon that is 2 px stroke next to 1.5 px Lucide icons looks wrong instantly.
4. **Styles you need:** usually `regular` (outline) and `filled` (selected nav state, pressed toggles). Add `color` only for app/brand icons, never for UI glyphs.
5. **Modifiers as separate parts:** plus, cross, check, warning dot, lock, sync. Draw them once at a fixed size and position so "profile + plus" and "game + plus" match.

## 2. Grid, padding and keyline shapes

The canvas is the full icon box. The live area is the canvas minus padding; artwork stays inside it (small protrusions such as a badge or a cursor tip may use the padding).

| Canvas | Padding | Live area | Circle (diameter) | Square | Portrait (w×h) | Landscape (w×h) | Typical use |
|---|---|---|---|---|---|---|---|
| 16 px | 1 px | 14 px | 14 | 12 × 12 | 10 × 14 | 14 × 10 | Menus, tray context menu, dense tables, title bar |
| 20 px | 2 px | 16 px | 16 | 14 × 14 | 12 × 16 | 16 × 12 | Windows 11 / Fluent default, desktop nav |
| 24 px | 2 px | 20 px | 20 | 18 × 18 | 16 × 20 | 20 × 16 | Web default, Material, mobile nav |
| 32 px | 2–3 px | 26–28 px | 28 | 24 × 24 | 20 × 28 | 28 × 20 | Touch toolbars, Roblox HUD at 1080p, large buttons |
| 48 px+ | 4 px | 40 px | 40 | 36 × 36 | 32 × 40 | 40 × 32 | Empty states, onboarding tiles (see [[Illustration and Empty-State Art Direction]]) |

The 24 px row follows Material's published system-icon grid (24 dp canvas, 20 dp live area, keyline shapes that make a circle slightly larger than a square). The other rows apply the same proportions and are this vault's recommendation (**unverified** as an official spec).

**Why keylines matter:** a circle drawn as big as a square looks smaller, because it covers less area. So the circle keyline is larger (20 vs 18 at 24 px). Tall objects (phone, bottle, document) use portrait; wide ones (monitor, gamepad, controller) use landscape.

**Grid rules**
- Snap every anchor and straight edge to whole pixels (or to .5 for 1 px strokes, see below).
- Horizontal and vertical lines must land on the pixel grid at the master size; diagonals may be at 45° (cleanest) or 30°/60°.
- Keep a **minimum gap of 1 px at 16** and **1.5–2 px at 24** between separate shapes, or they blur together at 100 % scale.
- Use the same **corner radius** across the set: outer corners 1 px at 16, 1.5–2 px at 24, 2–3 px at 32. Inner corners of strokes are usually square or follow the stroke's round join.

## 3. Stroke rules

| Size | Regular stroke | Bold/heavy variant | Notes |
|---|---|---|---|
| 16 | 1 px | 1.5 px | 1 px strokes sit on half-pixel centres (x = 3.5) so they render crisp |
| 20 | 1.25–1.5 px | 2 px | Fluent's 20 px regular icons read close to 1.25–1.5 px (**unverified exact**) |
| 24 | 1.5 px (Lucide-like) or 2 px (Feather/Material-like) | 2.5 px | Pick one and keep it |
| 32 | 2 px | 3 px | Roblox HUD icons often use a 2–3 px dark outline as well |

- **Centre vs inside strokes:** design with centre strokes, then outline them on export only if the target needs fills (fonts, XAML `Fill`, PNG). Keep strokes live for web SVGs so `stroke-width` stays adjustable.
- **Odd widths need half-pixel positions:** a 1 px stroke on x = 4 smears over two pixels; on x = 4.5 it fills exactly one.
- **Caps and joins:** round caps + round joins for friendly UIs (Lucide, Fluent); square caps + miter joins for technical/sharp UIs. Never mix in one set.
- **Terminals:** open stroke ends should stop 1 px (16) or 1.5–2 px (24) short of another line, never touch it at a tangent.
- **Filled style:** same silhouette as regular, interior filled, inner details become 1–1.5 px knock-outs (cut-outs).
- **Scaling rule of thumb:** stroke ≈ canvas ÷ 16 (16→1, 24→1.5, 32→2).

## 4. Optical balance (what makes icons look "right")

| Problem | Fix |
|---|---|
| Circles, triangles and diamonds look smaller than squares | Use the circle keyline; let triangles and diamonds touch the live-area edge |
| Play triangle looks off-centre | Nudge it 0.5–1 px toward the point (right) at 16–24 px |
| Heavy filled shapes look bigger than outline ones | Shrink filled masses ~1 px or thin the stroke around them |
| Visual centre sits too low | Raise top-heavy shapes (bells, locks) 0.5 px |
| Icon looks lighter than its neighbours | Compare total "ink" in a row at 100 % zoom; add or remove a detail rather than changing stroke |
| Text-like details (letters, numbers) become noise | Drop them at 16; letters in icons also break [[Localisation Layout - RTL and Text Expansion]] |
| Perspective icons (3D boxes) clash with flat ones | Front or top view only for UI icons; isometric only for illustrations |

**Always review at 100 % on a 1× monitor and at 150 %**, plus on both a light and a dark surface. Retina zoom hides blur.

## 5. Modifiers and badges

- At 24 px: modifier lives in the bottom-right 10 × 10 px corner. Cut a **1.5 px gap** (knock-out) between the base icon and the modifier so they read as two shapes.
- At 16 px: modifier is 7–8 px with a 1 px gap. At 20 px: 8–9 px with a 1–1.5 px gap.
- Status dots (online, update available) are 6–8 px circles at top-right, filled with a status token (`success`, `warning`, `danger`), and must not be the only signal (pair with text or tooltip).
- Mirroring: directional modifiers (arrow, reply) need an RTL-mirrored variant or must be mirrored at runtime (see [[Localisation Layout - RTL and Text Expansion]]).

## 6. Naming, tokens and colour

**File naming:** `{name}-{size}-{style}.svg`, lowercase kebab-case, nouns before verbs: `profile-add-24-regular.svg`, `capture-region-20-filled.svg`. Fluent uses `ic_fluent_{name}_{size}_{style}`; if you extend Fluent, copy its style so names sort together.

**Semantic names, not pictures:** the code imports `IconProfileAdd`, not `IconGamepadPlus`. When you later redraw the picture, call sites don't change.

**Size tokens** (extend [[Design Tokens Starter Kit - CSS, Tailwind and XAML]]):

| Token | Value | Use |
|---|---|---|
| `icon-xs` | 12 px | Inline status, chips (draw on the 16 grid, scale down sparingly) |
| `icon-sm` | 16 px | Menus, dense rows, buttons 28–32 px tall |
| `icon-md` | 20 px | Default desktop, buttons 32–36 px tall |
| `icon-lg` | 24 px | Web/touch default, nav rails |
| `icon-xl` | 32 px | Touch toolbar, Roblox HUD |
| `icon-stroke` | 1.5 | Default stroke for live-stroke web SVG |

**Colour roles:** icons inherit text colour. Default `text-muted` (`#60636A` light / `#B4B7BE` dark), hover `text`, selected `primary` (`#3654CF` / `#99B5FE`), destructive `danger`. All of these pass 3:1 on the kit surfaces. Files use `currentColor` (web) or white artwork (Roblox, tinted at runtime), never baked hex values.

## 7. Delivery formats: decision guide

| If you are building… | Use | Why | Avoid |
|---|---|---|---|
| React/Vue/Svelte site or Electron app | Inline SVG components (generated, tree-shaken) | Per-icon import, `currentColor`, CSS-animatable | Shipping all icons in one JS bundle |
| Static site, HTML templates, many repeated icons | SVG `<symbol>` sprite + `<use href>` | One cached file, tiny markup | Cross-origin sprite files (`<use>` won't load them) |
| Legacy CSS framework, email-like constraints | Icon font | Works with text styling | New projects: fonts fail on load, hurt a11y, are mono-colour only |
| WPF (.NET 8–10) | `Path` + shared `Geometry` resources, or a custom icon font with `TextBlock` | Vector, theme brushes via `DynamicResource` | PNG icons (blurry at 125/150 %) |
| WinUI 3 | `PathIcon` for a few icons; `FontIcon` with a custom `.ttf` for many; `ImageIcon` for colour SVGs | Native `IconElement` slots (`AppBarButton.Icon`, `NavigationViewItem.Icon`) | Sharing one `Geometry` object across many elements (see Pitfalls) |
| Windows tray icon | `.ico` with 16, 20, 24, 32, 48, 256 frames | Shell picks the frame per DPI | A single 32 px PNG |
| Roblox | One PNG atlas (white on transparent) + `ImageRectOffset`/`ImageRectSize`, tinted with `ImageColor3` | One upload, one moderation check, instant swaps | One asset per icon (slow to load, many uploads) |
| Godot/Unity | SVG imported as texture at 2× or an atlas | Engine-native | Runtime SVG parsing |

## 8. Export pipeline (one source, every target)

Not run — check before use.
```text
icons/src/*.svg (from Figma/Inkscape, strokes live)
   │ svgo (clean, keep viewBox, currentColor)
   ├─► web/sprite.svg + React components      (strokes kept)
   ├─► outlined/*.svg (strokes → fills)       (Inkscape/Figma "outline stroke", or picosvg)
   │      ├─► font/AppIcons.ttf + codepoints.json   (fantasticon)
   │      └─► xaml/Icons.xaml (Geometry / path strings)
   └─► roblox/atlas@2x.png + atlas.json      (resvg/Inkscape CLI → packer)
```

**Export settings from the design tool:** frame exactly the canvas size (24 × 24), export as SVG, "outline text" on, "include id" off, no clip-path, no transforms on groups (flatten). One icon per file.

### SVGO config

Not run — check before use.
```js
// svgo.config.mjs — keeps viewBox, swaps colours for currentColor, strips editor junk
export default {
  multipass: true,
  plugins: [
    { name: 'preset-default', params: { overrides: { removeViewBox: false } } },
    'removeDimensions',             // size comes from CSS / tokens
    'sortAttrs',
    { name: 'convertColors', params: { currentColor: true } },
    { name: 'removeAttrs', params: { attrs: ['data-name', 'class', 'style'] } },
    { name: 'addAttributesToSVGElement', params: { attributes: [{ 'aria-hidden': 'true' }, { focusable: 'false' }] } },
  ],
};
```

### Build a sprite and a manifest (Node 22+)

Not run — check before use.
```js
// scripts/build-icons.mjs — icons/src/*.svg → public/icons.svg sprite + icons.json list
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { optimize } from 'svgo';
import config from '../svgo.config.mjs';

const SRC = 'icons/src', OUT = 'public';
const files = (await readdir(SRC)).filter(f => f.endsWith('.svg')).sort();
const symbols = [], names = [];

for (const file of files) {
  const raw = await readFile(`${SRC}/${file}`, 'utf8');
  const { data } = optimize(raw, { path: file, ...config });
  const viewBox = data.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 24 24';
  const inner = data.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  const id = file.replace(/\.svg$/, '');          // e.g. profile-add-24-regular
  symbols.push(`<symbol id="${id}" viewBox="${viewBox}">${inner}</symbol>`);
  names.push(id);
}

await mkdir(OUT, { recursive: true });
await writeFile(`${OUT}/icons.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" style="display:none">${symbols.join('')}</svg>`);
await writeFile(`${OUT}/icons.json`, JSON.stringify(names, null, 2));
console.log(`Built ${names.length} icons`);
```

### Use the sprite in HTML/CSS and Tailwind

Not run — check before use.
```html
<!-- Sprite must be same-origin. Icon inherits text colour. -->
<button class="icon-btn" aria-label="Add game profile" title="Add game profile (Ctrl+N)">
  <svg class="icon icon-md"><use href="/icons.svg#profile-add-20-regular"></use></svg>
</button>

<style>
  .icon { display:inline-block; flex:none; fill:none; stroke:currentColor;
          stroke-width:var(--icon-stroke, 1.5); stroke-linecap:round; stroke-linejoin:round; }
  .icon-sm { width:16px; height:16px; } .icon-md { width:20px; height:20px; }
  .icon-lg { width:24px; height:24px; } .icon-xl { width:32px; height:32px; }
  .icon-btn { inline-size:32px; block-size:32px; display:grid; place-items:center;
              border-radius:var(--radius-sm); color:var(--color-text-muted); }
  .icon-btn:hover { color:var(--color-text); background:var(--color-surface-2); }
  .icon-btn[aria-pressed="true"] { color:var(--color-primary); }
  [dir="rtl"] .icon-directional { transform:scaleX(-1); }   /* back/forward/reply only */
</style>

<!-- Tailwind v4 equivalent -->
<button aria-label="Settings" class="grid size-8 place-items-center rounded-sm text-muted hover:bg-surface-2 hover:text-fg">
  <svg class="size-5 fill-none stroke-current [stroke-width:1.5]"><use href="/icons.svg#settings-20-regular"/></svg>
</button>
```
Note: `<use>` content can't be styled per-path from outside; for duotone icons use two `<use>` layers or inline components. Filled-style symbols need `fill:currentColor; stroke:none` instead.

### WPF: shared geometries

Outline strokes first (WPF `Path` with `Fill` is simplest). WPF `Geometry` resources are freezable and safe to share.

Not run — check before use.
```xml
<!-- Themes/Icons.xaml — generated from outlined/*.svg (paths are 24x24 viewBox) -->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Geometry x:Key="Icon.ProfileAdd">M12 2a5 5 0 1 1 0 10a5 5 0 0 1 0-10Z M4 20c0-3.3 3.6-6 8-6 M18 14v6 M15 17h6</Geometry>
  <Geometry x:Key="Icon.ThemeToggle">M12 3a9 9 0 1 0 0 18V3Z</Geometry>

  <!-- Reusable icon style: 20 px box, artwork scaled from the 24 grid -->
  <Style x:Key="IconPath" TargetType="Path">
    <Setter Property="Width" Value="20"/>
    <Setter Property="Height" Value="20"/>
    <Setter Property="Stretch" Value="Uniform"/>
    <Setter Property="Fill" Value="{DynamicResource TextMutedBrush}"/>
    <Setter Property="SnapsToDevicePixels" Value="True"/>
    <Setter Property="UseLayoutRounding" Value="True"/>
  </Style>
</ResourceDictionary>
```
Use: `<Path Style="{StaticResource IconPath}" Data="{StaticResource Icon.ProfileAdd}"/>`. The sample `d` strings above are placeholders with open strokes; real generated data must be the **outlined** fill paths. `Stretch="Uniform"` scales to the path's bounds, not the 24 px viewBox, so keep the padding by wrapping the path in a 24-unit `Viewbox` + `Canvas`, or add an invisible 24×24 rectangle to each geometry (`M0 0h24v24H0Z` with `FillRule` care) — test which your generator does.

### WinUI 3: PathIcon and a custom icon font

Not run — check before use.
```xml
<!-- A few icons: PathIcon with inline data (each element gets its own Geometry) -->
<AppBarButton Label="Add profile">
  <AppBarButton.Icon>
    <PathIcon Data="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7Z"/>
  </AppBarButton.Icon>
</AppBarButton>

<!-- Many icons: custom font built by fantasticon, codepoints from codepoints.json -->
<Page.Resources>
  <FontFamily x:Key="AppIconFont">ms-appx:///Assets/Fonts/AppIcons.ttf#AppIcons</FontFamily>
</Page.Resources>
<NavigationViewItem Content="Profiles">
  <NavigationViewItem.Icon>
    <FontIcon FontFamily="{StaticResource AppIconFont}" Glyph="&#xF101;" FontSize="20"/>
  </NavigationViewItem.Icon>
</NavigationViewItem>
```
- Microsoft's own `Segoe Fluent Icons` font recommends sizes **16, 20, 24, 32, 40, 48, 64** for crisp rendering; use the same set for your font. Its glyphs share a fixed width and origin so they can be **layered** (an outline glyph over a coloured fill glyph) — copy that convention so your font supports duotone layering.
- Put custom glyphs in the Private Use Area starting at `U+F101` (fantasticon's default start; **unverified** for your version) and never renumber them; append new icons.
- WPF equivalent: `FontFamily="pack://application:,,,/Assets/Fonts/#AppIcons"` on a `TextBlock` with `Text="&#xF101;"`.

### Roblox: atlas + tint

Export each icon as **white** artwork on transparent at 2× the largest display size (64 px for 32 px HUD icons), pack into a grid atlas with **2 px transparent gutters** (prevents bleeding when scaled), upload once. Roblox image uploads are limited to 1024 × 1024 (larger is downscaled; **unverified for 2026**), so a 1024 atlas holds 15 × 15 = 225 icons at 64 px + gutters.

Not run — check before use.
```lua
--!strict
-- ReplicatedStorage/Shared/Icons.lua — atlas lookup; tint with ImageColor3 from the Theme module
local Theme = require(script.Parent.Theme)

local ATLAS = "rbxassetid://0000000000" -- replace with your uploaded atlas id
local CELL, GUTTER, COLS = 64, 2, 15

local index: { [string]: number } = {
	coins = 0, gems = 1, shop = 2, pets = 3, settings = 4, close = 5, rebirth = 6, quests = 7,
}

local Icons = {}

function Icons.apply(label: ImageLabel | ImageButton, name: string, color: Color3?)
	local i = index[name]
	assert(i ~= nil, "Unknown icon: " .. name)
	local col, row = i % COLS, i // COLS
	label.Image = ATLAS
	label.ImageRectOffset = Vector2.new(col * (CELL + GUTTER) + GUTTER, row * (CELL + GUTTER) + GUTTER)
	label.ImageRectSize = Vector2.new(CELL, CELL)
	label.ScaleType = Enum.ScaleType.Fit
	label.ImageColor3 = color or Theme.Color.Text
	label.BackgroundTransparency = 1
end

function Icons.new(name: string, size: number, color: Color3?): ImageLabel
	local img = Instance.new("ImageLabel")
	img.Size = UDim2.fromOffset(size, size)
	Icons.apply(img, name, color)
	return img
end

return table.freeze(Icons)
```
Coloured "cartoon" HUD icons (coins, gems) are an exception to the white-artwork rule: export them in full colour, keep tint at white `Color3.new(1, 1, 1)`. Keep icons that carry meaning readable at 32 px on phones and add a text label where space allows (see [[Game UI Types and HUD Design]]).

## 9. Accessibility rules for icons
- Icon-only buttons: `aria-label` (web), `AutomationProperties.Name` (WPF/WinUI) and a desktop tooltip with the shortcut. Decorative icons get `aria-hidden="true"`.
- Meaningful icons need **3:1** against their background (WCAG 1.4.11); test both themes and hover surfaces.
- Don't rely on an icon alone for unfamiliar actions; pair with a text label in nav and primary actions.
- Windows high contrast: icons that use `currentColor` / theme brushes follow it automatically; baked colours don't.
- Touch: the icon can be 20–24 px, the hit area must be 44 pt / 48 dp.

## Worked example

**A screenshot tool's custom icons — 6 glyphs that sit next to Fluent System Icons in WinUI/WPF, plus the landing-page sprite.**

Base library: Fluent System Icons (Regular for rest, Filled for selected). Custom glyphs needed because Fluent has no direct match:

| Name (semantic) | Picture | Sizes | Styles | Keyline |
|---|---|---|---|---|
| `capture-region` | Four corner marks around an empty frame | 16, 20, 24 | regular, filled | square (18 × 18 on 24) |
| `capture-window` | Window outline with a dashed selection border | 20, 24 | regular, filled | landscape (20 × 16 on 24) |
| `capture-window-add` | `capture-window` + 10 px plus modifier bottom-right, 1.5 px cut-out | 20, 24 | regular | landscape |
| `capture-delay` | Frame with a small clock in the corner (no digits) | 16, 20 | regular | landscape |
| `hotkey` | Keycap with lightning | 20 | regular | square (18 × 18) |
| `tray-pin` | Pin over the taskbar line | 16, 20 | regular | portrait |

Drawing rules applied (from sections 2–4): 24 grid with 2 px padding, 1.5 px stroke, round caps/joins, 2 px outer corner radius; 20 px masters redrawn at 1.25–1.5 px stroke; 16 px masters at 1 px with interior detail removed (the `capture-delay` clock loses its hands). Reviewed at 100 % and 150 % on `#0F1217` and on white.

Colour in the app (never baked into files):

| State | Dark | Contrast vs `#0F1217` |
|---|---|---|
| Rest | `#B4B7BE` (text-muted) | 9.3:1 |
| Hover | `#FAFAFB` | ≈ 18:1 |
| Selected nav item | Filled style + cyan `#03EDF7` | ≈ 12:1 |
| Disabled | `#60636A` | exempt |
| Danger (delete capture) | `#FF958E` | ≈ 9:1 |

Delivery:
- **WinUI 3:** the 6 outlined SVGs go into `AppIcons.ttf` (fantasticon), codepoints from `U+F101` (same PUA start as section 8; keep one start value project-wide); used via `<FontIcon FontFamily="ms-appx:///Assets/Fonts/AppIcons.ttf#AppIcons" Glyph="&#xF101;"/>` in `NavigationViewItem.Icon`. Fluent glyphs keep coming from Segoe Fluent Icons, so both fonts render at the same 16/20 px optical size.
- **WPF:** `Icons.xaml` holds one `Geometry` per icon (`x:Key="IconCaptureRegion20"`), drawn in a `Path` with `Fill="{DynamicResource TextMutedBrush}"`, `Stretch="Uniform"`, `Width/Height="20"`, `SnapsToDevicePixels="True"`.
- **Tray:** `capture.ico` with 16/20/24/32/48/256 frames, white glyph for dark taskbar + dark glyph variant for light taskbar, switched on `AppsUseLightTheme`.
- **Landing page:** sprite with the 24 px regular icons; feature bento cards show them at 32 px in cyan on `#0F1217` cards.

Not run — check before use.
```xml
<!-- WPF: Icons.xaml entry and usage (path data shortened — paste the real outlined path) -->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
  <Geometry x:Key="IconCaptureRegion20">M2,6 L2,2 L6,2 M14,2 L18,2 L18,6 M18,14 L18,18 L14,18 ...</Geometry>
</ResourceDictionary>

<!-- In a nav item template -->
<Path Data="{StaticResource IconCaptureRegion20}" Width="20" Height="20" Stretch="Uniform"
      Fill="{DynamicResource TextMutedBrush}" SnapsToDevicePixels="True"
      AutomationProperties.AccessibilityView="Raw"/>
```

Not run — check before use.
```html
<!-- Landing page: icon in a feature card, decorative because the heading names the feature -->
<article class="card">
  <svg class="icon" width="32" height="32" aria-hidden="true" focusable="false"><use href="/icons/sprite.svg#capture-region-24-regular"/></svg>
  <h3>Region capture</h3>
  <p>Drag a box, and the shot is on your clipboard before you let go.</p>
</article>
<style>
  .card .icon { color: #03EDF7; stroke-width: 1.5; }
  .card h3 { color: #FAFAFB; font-size: 20px; margin-block: 16px 8px; }
  .card p  { color: #B4B7BE; font-size: 16px; }
</style>
```

## What great looks like (icon set acceptance)

- [ ] **One base library + ≤ ~20 % custom glyphs**, all with identical stroke, cap/join, corner radius and perspective — a row of mixed base and custom icons is indistinguishable at 100 % zoom.
- [ ] **Sizes used are only 16/20/24/32** (plus 48+ for empty states), each drawn as its own master for 16 and 20.
- [ ] **Colour comes from tokens at runtime** (currentColor, theme brushes, `ImageColor3`, SF Symbol rendering modes) — no hex in any icon file except intentional brand/app icons.
- [ ] **Every meaningful icon has a text label or accessible name**, and ≥ 3:1 contrast on every surface it appears on, in light, dark and high contrast.
- [ ] **One pipeline** regenerates every target (web components/sprite, XAML, font, Roblox atlas) from `icons/src` with one command, and CI fails if outputs are stale.
- [ ] **Selected/filled pairs exist** for every nav icon; directional icons have an RTL plan.
- [ ] Icon density matches the sleek rules in [[What Makes a UI Feel Sleek - Patterns and Recipes]]: 16 px in dense UI, 20 px default, 24 px nav/touch, one stroke weight (1.5 px at 16–20 for Lucide/Heroicons-style sets).

## Native mobile: SF Symbols and Compose vectors

**iOS/macOS (SF Symbols):** prefer system symbols; they scale with Dynamic Type, match text weight automatically and support rendering modes (monochrome, hierarchical, palette, multicolour) and symbol effects. For gaps, export a **custom symbol template** from the SF Symbols app, draw on its guides (Ultralight → Black weights, small/medium/large scales; at minimum Regular-M plus Ultralight and Black so the others interpolate), import into the asset catalog as a Symbol Image Set.

Not run — check before use.
```swift
Label("Capture region", image: "capture.region")      // custom symbol in Assets.xcassets
    .symbolRenderingMode(.hierarchical)
    .foregroundStyle(.tint)
    .font(.body)                                         // icon weight/size follow the text style

Image(systemName: "checkmark.circle.fill")
    .symbolEffect(.bounce, value: savedCount)            // iOS 17+; respect Reduce Motion automatically
    .accessibilityLabel("Saved")
```

**Android (Compose):** Material Symbols are a variable font/vector set with axes FILL, wght, GRAD, opsz; import the needed glyphs as `ImageVector`s (Android Studio Vector Asset or the `material-icons-extended` replacement — **check** current recommendation, as the extended icons artifact has been de-emphasised). For custom icons, convert SVG to VectorDrawable and keep 24 dp viewports.

Not run — check before use.
```kotlin
Icon(
    imageVector = if (selected) AppIcons.CaptureRegionFilled else AppIcons.CaptureRegion,
    contentDescription = null,                // label is in the adjacent Text
    tint = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
    modifier = Modifier.size(24.dp),
)
// Directional icons: Icons.AutoMirrored.Filled.ArrowBack mirrors in RTL automatically.
```

## React: generated icon components (SVGR)

Not run — check before use (`npm i -D @svgr/cli`).
```bash
npx @svgr/cli --typescript --icon --replace-attr-values "#000=currentColor" \
  --svgo-config svgo.config.mjs --out-dir src/icons icons/src
```
```tsx
// usage: tree-shaken per icon, inherits colour and size from CSS
import CaptureRegion20 from "@/icons/CaptureRegion20Regular";
<button aria-label="Capture region" className="grid size-8 place-items-center rounded-md text-muted hover:text-fg">
  <CaptureRegion20 className="size-5" aria-hidden />
</button>
```
`--icon` sets `width/height="1em"` so icons follow font size; prefer explicit `size-4/5/6` classes for crisp 16/20/24 px rendering.

## Godot and Unity import settings

| Engine | Import | Settings that matter |
|---|---|---|
| Godot 4 | SVG imported as texture | Set import **Scale** so the texture is 2× display size (e.g. 2.0 for 24 px SVG shown at 24 px on 2× screens); filter on; mipmaps off for UI; tint with `modulate`/`self_modulate` using white artwork |
| Godot 4 | `Theme` icons | Assign per control type (`checked`, `unchecked`, `arrow`) so icons theme with the UI |
| Unity uGUI | Sprite atlas from 2× PNGs | Sprite Mode Single/Multiple, Mesh Type Full Rect, compression off or high quality for UI, white art tinted with `Image.color` |
| Unity UI Toolkit | Vector images (SVG via the Vector Graphics package) or textures | `-unity-background-image-tint-color` for tinting; check SVG import support in your Unity version |

## Discord: icons inside bot messages

- Buttons and select options can show an **emoji** (Unicode or custom). Custom application emojis are uploaded to the bot's application (128 × 128 PNG/GIF/WebP is the common recommendation; **check** current limits).
- Draw bot emojis on the same grid rules as UI icons, but heavier: a 2–3 px stroke at 128 px reads at Discord's ~20–22 px display size; simple silhouettes, no text.
- Emoji names are read by screen readers (":warning:", ":check_shield:") — name them meaningfully.
- Embeds have a small author/footer icon and a thumbnail; keep the bot avatar recognisable at 32 px.
- Never rely on an emoji alone for meaning in buttons; always include a text label. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Animated icons (state changes, not decoration)

| Use | Technique | Timing | Rule |
|---|---|---|---|
| Hamburger ↔ close, play ↔ pause, expand chevron | Morph or rotate (CSS transform on paths; SwiftUI `contentTransition(.symbolEffect(.replace))`; WinUI `AnimatedIcon`) | 150–250 ms ease-out | Only between two states of the same control |
| Copy → check confirmation | Cross-fade/scale swap | 150 ms in, hold 1.5 s, 150 ms back | Pair with "Copied" live-region text |
| Loading | Spinner or symbol "pulse" | 0.7–1 s loop | Stop when done; no spinner under 300 ms waits |
| Attention (new notification) | One-shot bounce/wiggle | ≤ 400 ms, once | Never loop; off under reduced motion |
| Stroke draw (success check) | `stroke-dasharray`/`stroke-dashoffset` animation | 250–400 ms | Final frame must be a normal static icon |

Not run — check before use.
```css
.check path { stroke-dasharray: 24; stroke-dashoffset: 24; }
.saved .check path { animation: draw 300ms cubic-bezier(0, 0, 0, 1) forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
.chevron { transition: transform 200ms cubic-bezier(0, 0, 0, 1); }
[aria-expanded="true"] .chevron { transform: rotate(180deg); }
@media (prefers-reduced-motion: reduce) {
  .saved .check path { animation: none; stroke-dashoffset: 0; }
  .chevron { transition: none; }
}
```
WinUI 3 ships `AnimatedIcon` with Lottie-based sources for common controls; WPF needs a storyboard or a Lottie player library. Roblox: swap atlas cells and tween `Rotation`/`UIScale`, gated by your reduce-motion setting.

## Icon review checklist (paste into a PR)
- [ ] Viewed at 100 % on a 1× display and at 150 %, on light, dark and hover surfaces.
- [ ] Side by side with 5 base-library icons in the same row: stroke, size and "ink weight" match.
- [ ] Filled variant has the same silhouette as regular.
- [ ] Names are semantic; no hex colours inside the SVG; `viewBox` intact.
- [ ] Generated outputs rebuilt and committed (sprite, XAML, font codepoints appended only, atlas).

## Second worked example: a habit-tracker iOS + Android app's custom icons

| Need | iOS | Android | Rule |
|---|---|---|---|
| Tab icons (Today, Habits, Stats, Settings) | System SF Symbols: `sun.max`, `checklist`, `chart.bar`, `gearshape`; filled variants when selected (system does this in tab bars) | Material Symbols outlined/filled pairs | No custom drawing needed |
| "Streak flame with ring" (brand-specific) | Custom SF Symbol `streak.flame` drawn from the template, Regular-M + Ultralight + Black; hierarchical rendering (ring secondary) | VectorDrawable 24 dp, 2 dp stroke to match Material Symbols weight 400 | Same silhouette both platforms |
| Habit category icons (water, run, read, sleep, code) | SF Symbols where available (`drop`, `figure.run`, `book`, `bed.double`, `chevron.left.forwardslash.chevron.right`) | Material Symbols equivalents | Pick by meaning per platform; don't force identical pictures |
| Achievement badges (48–96 pt) | Illustrations, not icons ([[Illustration and Empty-State Art Direction]]) | Same | Separate art spec |
| App icon | Icon Composer layers (iOS 26+), light/dark/tinted variants | Adaptive icon with monochrome layer for themed icons | Platform requirements differ |

Acceptance: custom `streak.flame` sits next to system symbols in a list at body size without looking heavier; Dynamic Type at the largest size scales it with the text; Android themed icon shows the monochrome layer correctly. References: [[Sleek Mobile App UI References]].

## Common AI mistakes with icons

| AI tends to… | Fix |
|---|---|
| Mix Lucide, Heroicons and Font Awesome in one UI | One set; custom glyphs drawn to its rules |
| Use emoji as functional icons in apps | Icon set glyphs + labels |
| Hard-code `fill="#6B7280"` in SVGs | `currentColor` |
| Ship icon-only buttons without `aria-label` | Label + tooltip with shortcut |
| Use 18 px or 22 px icon sizes | 16/20/24/32 only |
| Scale 24 px icons to 14 px in dense tables | Use the 16 px master |
| Draw custom SF Symbol-like icons as PNGs on iOS | Custom symbol template so weights/scales work |
| Upload one Roblox decal per icon | Atlas + `ImageRectOffset` |

## Pitfalls

| Mistake | Fix |
|---|---|
| Scaling the 24 px master down to 16 | Draw a 16 px master with fewer details and 1 px strokes |
| Strokes at whole-pixel positions with 1 px width | Centre 1 px (and 3 px) strokes on .5 coordinates |
| Mixed stroke widths or cap styles in one toolbar | One stroke per size and one cap/join style for the set |
| Colours baked into SVGs | `currentColor` on web, white artwork + `ImageColor3` on Roblox, theme brushes in XAML |
| Icon font used as the main web delivery | Use SVG components or a sprite; fonts flash as boxes on load and screen readers may read the PUA character |
| Sprite on a CDN subdomain | `<use>` blocks cross-origin; serve the sprite same-origin or inline it |
| Same `Geometry` resource reused across many WinUI elements | Store path strings and create geometry per element, or use `PathIcon` inline / an icon font (**unverified** whether current Windows App SDK still has this limitation) |
| PNG icons in WPF/WinUI | Vector `Path`/font; PNG blurs at 125/150 % |
| One Roblox asset per icon | One atlas, `ImageRectOffset`, 2 px gutters |
| Renumbering font codepoints when icons are added | Append only; keep `codepoints.json` committed |
| Letters or numbers inside icons | Avoid; they don't translate and blur at 16 px |
| Copying a paid icon's shape "with changes" | Draw from your own sketch; check [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] |

## Checklist
- [ ] Each custom icon has a semantic name and exists in every size/style the UI uses.
- [ ] Drawn on the right grid with keyline shapes; reviewed at 100 % and 150 % on light and dark.
- [ ] Stroke width, caps, joins and corner radius match the base library.
- [ ] SVGs optimised, `viewBox` kept, colours replaced by `currentColor`.
- [ ] Build script produces sprite/components, XAML resources and the Roblox atlas from the same sources.
- [ ] Directional icons have an RTL plan.
- [ ] Icon-only buttons have accessible names and tooltips; contrast ≥ 3:1.
- [ ] Tray `.ico` contains 16/20/24/32/48/256 frames.

## Quick reference

| Size | Padding | Stroke | Gap | Outer radius | Modifier |
|---|---|---|---|---|---|
| 16 | 1 | 1 | 1 | 1 | 7–8 px, 1 px gap |
| 20 | 2 | 1.25–1.5 | 1–1.5 | 1.5 | 8–9 px, 1–1.5 px gap |
| 24 | 2 | 1.5 or 2 | 1.5–2 | 2 | 10 px, 1.5 px gap |
| 32 | 2–3 | 2 | 2 | 2–3 | 12–14 px, 2 px gap |

## FAQ

**Should I draw my own icon set at all?**
Only for icons your base library lacks, or when the brand truly needs it. Start from Fluent System Icons (Windows) or Lucide (web) and add a handful of matching custom glyphs. See [[Icon Libraries]].

**Can I scale my 24 px icons down to 16 px?**
Not well. Redraw a 16 px master with a 1 px stroke and less detail; scaled-down 24s look blurry and heavy at 100 % scale.

**Icon font or SVG on the web?**
SVG (inline components or a sprite). Icon fonts fail silently on load, are mono-colour and are worse for accessibility.

**How do I mix custom icons with Segoe Fluent Icons in WinUI?**
Put the custom glyphs in your own `.ttf` and use `FontIcon` with your font family; draw them on the same grid and stroke so they match at 16/20 px.

**What sizes does a Windows tray icon need?**
An `.ico` with 16, 20, 24, 32, 48 and 256 px frames, with light- and dark-taskbar variants. A single PNG blurs at 125/150 %.

**How do I tint Roblox icons?**
Upload white artwork on transparency as one atlas, then set `ImageColor3` per state and `ImageRectOffset`/`ImageRectSize` per icon.

**Does a decorative icon need an accessible name?**
No — hide it (`aria-hidden="true"`, `AccessibilityView="Raw"`). Icon-only buttons do need a name and a tooltip.
**Should mobile apps use the same custom icons on iOS and Android?**
Use system symbols per platform for common meanings (they match platform text and conventions) and share only brand-specific glyphs, drawn twice to each platform's weight.

**What size should Discord bot emojis be drawn at?**
Upload at 128 px (check current limits) but design for legibility at ~20 px: bold silhouette, thick strokes, no fine detail or text.

## Unverified / changes fast
- Custom-font `FontIcon` URI syntax (`ms-appx:///...ttf#Family`) in the worked example should be checked for unpackaged WinUI apps.
- Grid paddings and keylines for 16, 20 and 32 px are scaled from Material's 24 dp spec, not an official Fluent spec (Fluent 2's iconography page didn't expose numbers when checked 2026-11).
- Fluent 20 px regular stroke weight (about 1.25–1.5 px) is an estimate.
- Roblox maximum image upload size (1024 × 1024) and downscaling behaviour.
- fantasticon's default PUA start codepoint and CLI flags; check its README for your version.
- Whether WinUI 3 still fails when one `Geometry` resource is set on several elements.
- Material Icons extended artifact status for Compose and the recommended replacement path — check current Android docs.
- Discord application emoji size/format limits.
- Unity Vector Graphics package support for UI Toolkit in your Unity version.

## Real-world references
- [[Icon Libraries]] — Fluent, Lucide, Phosphor, Material Symbols and their licences.
- [[Desktop and Tray App UI References]] — how Windows 11, PowerToys and Raycast use icon sizes.
- [[Reference Repos - Windows Desktop Apps]] — PowerToys and Files icon resources in XAML.
- [[UI Component Behaviour Specs - Inputs and Selection]] — icon buttons and toggle buttons behaviour.
- Fluent UI System Icons — https://github.com/microsoft/fluentui-system-icons
- Fluent 2, Iconography — https://fluent2.microsoft.design/iconography
- Material Symbols / Material 3 — https://m3.material.io/
- WinUI Gallery (Iconography page and `FontIcon` samples) — https://github.com/microsoft/WinUI-Gallery
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] — icon size and stroke defaults (section 12).
- [[Sleek Desktop App UI References]] — Fluent icons in Files, DevToys, WinUI Gallery.
- [[Sleek Mobile App UI References]] — SF Symbols and Material Symbols in shipped apps.
- [[Sleek Game and Roblox UI References]] — consistent icon styles in game HUDs and Roblox menus.

## Sources
- Microsoft Learn – Segoe Fluent Icons font (recommended sizes 16–64, fixed-width layering, `FontIcon`/`SymbolIcon` usage, mirrored glyphs; checked 2026-11): https://learn.microsoft.com/en-us/windows/apps/design/style/segoe-fluent-icons-font
- Microsoft Learn – Iconography in Windows apps: https://learn.microsoft.com/en-us/windows/apps/design/style/iconography/overview
- Fluent 2 – Iconography (system, product and file icon collections; checked 2026-11): https://fluent2.microsoft.design/iconography
- Material Design – System icons (24 dp grid, keyline shapes, 2 dp corners; checked via search 2026-11): https://m2.material.io/design/iconography/system-icons.html
- IBM Design Language – UI icon design (grid and stroke practice): https://www.ibm.com/design/language/iconography/ui-icons/design/
- SVGO: https://github.com/svg/svgo · fantasticon: https://github.com/tancredi/fantasticon
- Roblox Creator Docs – ImageLabel (`ImageRectOffset`, `ImageRectSize`, `ImageColor3`): https://create.roblox.com/docs/reference/engine/classes/ImageLabel
- Apple Developer – Creating custom symbol images: https://developer.apple.com/documentation/uikit/creating-custom-symbol-images-for-your-app
- Apple HIG – SF Symbols: https://developer.apple.com/design/human-interface-guidelines/sf-symbols
- Google Fonts – Material Symbols guide: https://developers.google.com/fonts/docs/material_symbols
- SVGR – CLI docs: https://react-svgr.com/docs/cli/
- Godot – Importing images (SVG scale): https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_images.html

## Related
- [[Icon Libraries]] — pick the base set first
- [[Visual Design Fundamentals]] — icon sizing basics, contrast
- [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] — colour roles icons inherit
- [[Component State Matrix]] — icon buttons per state
- [[Illustration and Empty-State Art Direction]] — when an icon grows into an illustration
- [[Localisation Layout - RTL and Text Expansion]] — mirroring directional icons
- [[Modern Windows Look and Fluent Design]] · [[UI Development]] · [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]
- [[UI Design MOC]]
- [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Sleek Mobile App UI References]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]
